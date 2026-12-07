-- =============================================================================
-- Migration: 20261206000011_command_center_ops_tables_prod.sql
-- Description: Production-safe, strictly additive schema for Jifuno Command Center:
--   1. Prerequisite guard requiring public.is_admin() and public.has_admin_role(text[]).
--   2. Exact CHECK constraint lookup (containing 'super_admin') on public.admin_roles,
--      aborting if 0 or >1 constraints match.
--   3. Creates public.ops_approval_proposals with immutability + dual-control trigger.
--   4. Creates public.ops_alerts with strict RLS.
--   5. Creates public.ops_incidents with separate SELECT, INSERT, UPDATE policies
--      (no DELETE policy).
--   6. Revokes all anon privileges on all three ops_* tables.
--   (Audit view intentionally omitted; /api/ops/audit-logs falls back to admin_audit_log.)
-- =============================================================================

-- 0. Prerequisite Guard: require public.is_admin() and public.has_admin_role(text[])
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'is_admin'
      AND p.pronargs = 0
  ) THEN
    RAISE EXCEPTION 'Prerequisite missing: function public.is_admin() does not exist. Aborting migration.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'has_admin_role'
      AND pg_get_function_identity_arguments(p.oid) ILIKE '%text[]%'
  ) THEN
    RAISE EXCEPTION 'Prerequisite missing: function public.has_admin_role(text[]) does not exist. Aborting migration.';
  END IF;
END $$;

-- 1. Widen public.admin_roles CHECK constraint using exact 'super_admin' match
DO $$
DECLARE
  v_match_count INTEGER;
  v_constraint_name TEXT;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'admin_roles'
  ) THEN
    RAISE EXCEPTION 'Prerequisite missing: table public.admin_roles does not exist. Aborting migration.';
  END IF;

  SELECT COUNT(*), MIN(conname)
  INTO v_match_count, v_constraint_name
  FROM pg_constraint
  WHERE conrelid = 'public.admin_roles'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) LIKE '%super_admin%';

  IF v_match_count <> 1 THEN
    RAISE EXCEPTION
      'Expected exactly 1 CHECK constraint containing ''super_admin'' on public.admin_roles, found %. Aborting migration.',
      v_match_count;
  END IF;

  EXECUTE format('ALTER TABLE public.admin_roles DROP CONSTRAINT %I', v_constraint_name);

  ALTER TABLE public.admin_roles
    ADD CONSTRAINT admin_roles_role_check
    CHECK (role = ANY (ARRAY[
      'super_admin', 'admin', 'content_admin', 'read_only_admin',
      'developer', 'content_editor', 'support', 'finance', 'analyst', 'viewer'
    ]));
END $$;

-- 2. Human-in-the-Loop Operational Approval Proposals
CREATE TABLE IF NOT EXISTS public.ops_approval_proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposed_action TEXT NOT NULL CHECK (length(trim(proposed_action)) BETWEEN 3 AND 160),
  reason TEXT NOT NULL CHECK (length(trim(reason)) BETWEEN 5 AND 1000),
  affected_service TEXT NOT NULL CHECK (length(trim(affected_service)) BETWEEN 2 AND 100),
  risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  initiating_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  initiating_user_email TEXT NOT NULL,
  approval_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (approval_status IN ('pending', 'approved', 'rejected', 'expired', 'executed')),
  approving_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approving_user_email TEXT,
  decision_note TEXT,
  executed_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  executed_by_email TEXT,
  executed_at TIMESTAMPTZ,
  execution_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  expires_at TIMESTAMPTZ NOT NULL,
  decided_at TIMESTAMPTZ,
  CHECK (expires_at > created_at)
);

CREATE INDEX IF NOT EXISTS idx_ops_approvals_status_created
  ON public.ops_approval_proposals (approval_status, created_at DESC);

-- Immutability, state-machine & dual-control trigger on ops_approval_proposals
CREATE OR REPLACE FUNCTION public.ops_approval_proposals_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = 'public', 'pg_temp'
AS $$
DECLARE
  v_uid UUID := (SELECT auth.uid());
BEGIN
  -- d. Core proposal fields are immutable after insert
  IF NEW.proposed_action IS DISTINCT FROM OLD.proposed_action
     OR NEW.reason IS DISTINCT FROM OLD.reason
     OR NEW.affected_service IS DISTINCT FROM OLD.affected_service
     OR NEW.risk_level IS DISTINCT FROM OLD.risk_level
     OR NEW.initiating_user_id IS DISTINCT FROM OLD.initiating_user_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Immutable columns on ops_approval_proposals cannot be modified after insert.'
      USING ERRCODE = '42501';
  END IF;

  -- c. Once a proposal leaves pending status, decision fields are frozen
  IF OLD.approval_status <> 'pending' THEN
    IF NEW.approving_user_id IS DISTINCT FROM OLD.approving_user_id
       OR NEW.approving_user_email IS DISTINCT FROM OLD.approving_user_email
       OR NEW.decided_at IS DISTINCT FROM OLD.decided_at
       OR NEW.decision_note IS DISTINCT FROM OLD.decision_note THEN
      RAISE EXCEPTION 'Decision fields (approving_user_id, approving_user_email, decided_at, decision_note) cannot be modified after leaving pending status.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  -- b. Only 'approved' proposals may transition to 'executed' (blocks pending -> executed)
  IF NEW.approval_status = 'executed' AND OLD.approval_status <> 'approved' THEN
    RAISE EXCEPTION 'Proposals can only transition to executed from approved status (current status: %).', OLD.approval_status
      USING ERRCODE = '42501';
  END IF;

  -- a. Transition to 'approved' (from pending) requires caller identity match and dual control for high/critical risk
  IF NEW.approval_status = 'approved' AND OLD.approval_status IS DISTINCT FROM 'approved' THEN
    IF OLD.approval_status <> 'pending' THEN
      RAISE EXCEPTION 'Only pending proposals can be approved (current status: %).', OLD.approval_status
        USING ERRCODE = '42501';
    END IF;

    IF v_uid IS NULL
       OR NEW.approving_user_id IS DISTINCT FROM v_uid
       OR NEW.approving_user_email IS NULL
       OR length(trim(NEW.approving_user_email)) = 0 THEN
      RAISE EXCEPTION 'Approval requires approving_user_id = auth.uid() and a non-empty approving_user_email.'
        USING ERRCODE = '42501';
    END IF;

    IF OLD.risk_level IN ('high', 'critical')
       AND v_uid = OLD.initiating_user_id THEN
      RAISE EXCEPTION 'Self-approval is prohibited for high and critical risk proposals (dual control required).'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.ops_approval_proposals_guard() FROM anon;

DROP TRIGGER IF EXISTS trg_ops_approval_proposals_guard ON public.ops_approval_proposals;
CREATE TRIGGER trg_ops_approval_proposals_guard
  BEFORE UPDATE ON public.ops_approval_proposals
  FOR EACH ROW
  EXECUTE FUNCTION public.ops_approval_proposals_guard();

ALTER TABLE public.ops_approval_proposals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ops_approvals_select_team ON public.ops_approval_proposals;
CREATE POLICY ops_approvals_select_team ON public.ops_approval_proposals
  FOR SELECT USING (public.has_admin_role(ARRAY['super_admin', 'admin', 'developer', 'support', 'viewer']));

DROP POLICY IF EXISTS ops_approvals_insert_team ON public.ops_approval_proposals;
CREATE POLICY ops_approvals_insert_team ON public.ops_approval_proposals
  FOR INSERT WITH CHECK (
    public.has_admin_role(ARRAY['super_admin', 'admin', 'developer', 'support'])
    AND initiating_user_id = (SELECT auth.uid())
    AND approval_status = 'pending'
  );

DROP POLICY IF EXISTS ops_approvals_update_approvers ON public.ops_approval_proposals;
CREATE POLICY ops_approvals_update_approvers ON public.ops_approval_proposals
  FOR UPDATE
  USING (public.has_admin_role(ARRAY['super_admin', 'admin']) AND approval_status IN ('pending', 'approved'))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'admin']) AND approval_status IN ('approved', 'rejected', 'expired', 'executed'));

-- 3. Operational Alerts
-- NOTE: ops_alerts is intentionally read/acknowledge-only for authenticated team members
-- (no INSERT or DELETE policy). Alert rows are created exclusively by backend monitoring
-- jobs/webhooks using the service_role key (which bypasses RLS).
CREATE TABLE IF NOT EXISTS public.ops_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  service TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved')),
  source TEXT NOT NULL DEFAULT 'api',
  acknowledged_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  acknowledged_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_ops_alerts_status_created
  ON public.ops_alerts (status, created_at DESC);

ALTER TABLE public.ops_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ops_alerts_select_team ON public.ops_alerts;
CREATE POLICY ops_alerts_select_team ON public.ops_alerts
  FOR SELECT USING (public.has_admin_role(ARRAY['super_admin', 'admin', 'developer', 'support', 'viewer']));

DROP POLICY IF EXISTS ops_alerts_update_team ON public.ops_alerts;
CREATE POLICY ops_alerts_update_team ON public.ops_alerts
  FOR UPDATE
  USING (public.has_admin_role(ARRAY['super_admin', 'admin', 'developer', 'support']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'admin', 'developer', 'support']));

-- 4. Operational Incidents (separate SELECT, INSERT, UPDATE policies; NO DELETE policy)
CREATE TABLE IF NOT EXISTS public.ops_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 3 AND 160),
  summary TEXT NOT NULL CHECK (length(trim(summary)) BETWEEN 5 AND 2000),
  severity TEXT NOT NULL CHECK (severity IN ('sev1', 'sev2', 'sev3', 'sev4')),
  status TEXT NOT NULL DEFAULT 'investigating'
    CHECK (status IN ('investigating', 'identified', 'monitoring', 'resolved')),
  affected_service TEXT NOT NULL,
  commander_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  commander_email TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  resolved_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_ops_incidents_status_started
  ON public.ops_incidents (status, started_at DESC);

ALTER TABLE public.ops_incidents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ops_incidents_write_team ON public.ops_incidents;
DROP POLICY IF EXISTS ops_incidents_select_team ON public.ops_incidents;
DROP POLICY IF EXISTS ops_incidents_insert_team ON public.ops_incidents;
DROP POLICY IF EXISTS ops_incidents_update_team ON public.ops_incidents;

CREATE POLICY ops_incidents_select_team ON public.ops_incidents
  FOR SELECT USING (public.has_admin_role(ARRAY['super_admin', 'admin', 'developer', 'support', 'viewer']));

CREATE POLICY ops_incidents_insert_team ON public.ops_incidents
  FOR INSERT WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'admin', 'developer']));

CREATE POLICY ops_incidents_update_team ON public.ops_incidents
  FOR UPDATE
  USING (public.has_admin_role(ARRAY['super_admin', 'admin', 'developer']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'admin', 'developer']));

-- 5. Defense-in-Depth: revoke all anon table privileges on ops tables
REVOKE ALL ON public.ops_approval_proposals, public.ops_alerts, public.ops_incidents FROM anon;
