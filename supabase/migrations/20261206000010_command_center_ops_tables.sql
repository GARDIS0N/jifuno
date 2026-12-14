-- =============================================================================
-- Migration: 20261206000010_command_center_ops_tables.sql
-- Description: Additive, non-destructive schema for Jifuno Command Center:
--              1. Widens public.admin_roles CHECK constraint to support all 5
--                 Command Center roles (super_admin, admin, developer, support, viewer)
--                 while preserving content_editor.
--              2. Creates public.ops_approval_proposals with strict RLS.
--              3. Creates public.ops_alerts and public.ops_incidents with RLS.
--              4. Creates read-only public.view_unified_admin_audit_logs combining
--                 admin_audit_logs and admin_audit_log without altering either table.
-- =============================================================================

-- 1. Widen public.admin_roles CHECK constraint (idempotent)
DO $$
DECLARE
  v_constraint_name TEXT;
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'admin_roles'
  ) THEN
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
      CHECK (role = ANY (ARRAY[
        'super_admin', 'admin', 'content_admin', 'read_only_admin',
        'developer', 'content_editor', 'support', 'finance', 'analyst', 'viewer'
      ]));
  END IF;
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
  USING (public.has_admin_role(ARRAY['super_admin', 'admin']) AND approval_status IN ('pending', 'approved'))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'admin']) AND approval_status IN ('approved', 'rejected', 'expired', 'executed'));

-- 3. Operational Alerts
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
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS ops_alerts_update_team ON public.ops_alerts;
CREATE POLICY ops_alerts_update_team ON public.ops_alerts
  FOR UPDATE USING (public.has_admin_role(ARRAY['super_admin', 'admin', 'developer', 'support']));

-- 4. Operational Incidents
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

DROP POLICY IF EXISTS ops_incidents_select_team ON public.ops_incidents;
CREATE POLICY ops_incidents_select_team ON public.ops_incidents
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS ops_incidents_write_team ON public.ops_incidents;
CREATE POLICY ops_incidents_write_team ON public.ops_incidents
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'admin', 'developer']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'admin', 'developer']));

-- 5. Non-Destructive Unified Read View for Audit Logs (honors caller RLS via security_invoker)
CREATE OR REPLACE VIEW public.view_unified_admin_audit_logs
WITH (security_invoker = true) AS
SELECT
  id::TEXT AS id,
  actor_id,
  COALESCE(admin_name, actor_id::TEXT) AS actor_name,
  action,
  COALESCE(entity, target_entity) AS entity,
  entity_id,
  details,
  created_at,
  'admin_audit_logs'::TEXT AS source_table
FROM public.admin_audit_logs;
