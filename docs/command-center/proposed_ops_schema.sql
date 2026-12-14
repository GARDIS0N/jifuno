-- =============================================================================
-- Jifuno Command Center — Proposed Additive Database Schema (Phase 2 Review)
-- =============================================================================
-- NOTE: This file is a reviewable, additive, non-destructive SQL specification.
-- Do NOT auto-apply to production without Super Admin review and backup.
-- =============================================================================

-- 1. Widen public.admin_roles CHECK constraint to support all 5 Command Center roles
--    while preserving existing roles (super_admin, content_editor, support).
DO $$
DECLARE
  v_constraint_name TEXT;
BEGIN
  SELECT conname INTO v_constraint_name
  FROM pg_constraint
  WHERE conrelid = 'public.admin_roles'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%role%';

  IF v_constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.admin_roles DROP CONSTRAINT %I', v_constraint_name);
  END IF;

  ALTER TABLE public.admin_roles
    ADD CONSTRAINT admin_roles_role_check
    CHECK (role = ANY (ARRAY['super_admin', 'admin', 'developer', 'support', 'content_editor', 'viewer']));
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
    CHECK (approval_status IN ('pending', 'approved', 'rejected', 'expired')),
  approving_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approving_user_email TEXT,
  decision_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  expires_at TIMESTAMPTZ NOT NULL,
  decided_at TIMESTAMPTZ,
  CHECK (expires_at > created_at)
);

CREATE INDEX IF NOT EXISTS idx_ops_approvals_status_created
  ON public.ops_approval_proposals (approval_status, created_at DESC);

ALTER TABLE public.ops_approval_proposals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ops_approvals_select_team ON public.ops_approval_proposals;
CREATE POLICY ops_approvals_select_team ON public.ops_approval_proposals
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS ops_approvals_insert_team ON public.ops_approval_proposals;
CREATE POLICY ops_approvals_insert_team ON public.ops_approval_proposals
  FOR INSERT WITH CHECK (
    public.is_admin()
    AND initiating_user_id = (SELECT auth.uid())
    AND approval_status = 'pending'
  );

DROP POLICY IF EXISTS ops_approvals_update_approvers ON public.ops_approval_proposals;
CREATE POLICY ops_approvals_update_approvers ON public.ops_approval_proposals
  FOR UPDATE
  USING (public.has_admin_role(ARRAY['super_admin', 'admin']) AND approval_status = 'pending')
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'admin']) AND approval_status IN ('approved', 'rejected', 'expired'));

-- 3. Operational Alerts Table (for Phase 2 persistent alert history)
CREATE TABLE IF NOT EXISTS public.ops_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  service TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved')),
  source TEXT NOT NULL DEFAULT 'api',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_ops_alerts_status_created
  ON public.ops_alerts (status, created_at DESC);

ALTER TABLE public.ops_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ops_alerts_select_team ON public.ops_alerts;
CREATE POLICY ops_alerts_select_team ON public.ops_alerts
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS ops_alerts_update_team ON public.ops_alerts;
CREATE POLICY ops_alerts_update_team ON public.ops_alerts
  FOR UPDATE USING (public.has_admin_role(ARRAY['super_admin', 'admin', 'developer']));

-- 4. Operational Incidents Table (for Phase 2 incident management)
CREATE TABLE IF NOT EXISTS public.ops_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('sev1', 'sev2', 'sev3', 'sev4')),
  status TEXT NOT NULL DEFAULT 'investigating'
    CHECK (status IN ('investigating', 'identified', 'monitoring', 'resolved')),
  affected_service TEXT NOT NULL,
  commander_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  resolved_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_ops_incidents_status_started
  ON public.ops_incidents (status, started_at DESC);

ALTER TABLE public.ops_incidents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ops_incidents_select_team ON public.ops_incidents;
CREATE POLICY ops_incidents_select_team ON public.ops_incidents
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS ops_incidents_write_team ON public.ops_incidents;
CREATE POLICY ops_incidents_write_team ON public.ops_incidents
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'admin', 'developer']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'admin', 'developer']));
