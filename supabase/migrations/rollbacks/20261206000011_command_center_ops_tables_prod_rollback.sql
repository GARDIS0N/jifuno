-- =============================================================================
-- Rollback: 20261206000011_command_center_ops_tables_prod_rollback.sql
-- Reverts 20261206000011_command_center_ops_tables_prod.sql:
--   1. Drops trigger trg_ops_approval_proposals_guard and function ops_approval_proposals_guard().
--   2. Drops all RLS policies on ops_approval_proposals, ops_alerts, ops_incidents.
--   3. Drops ops_approval_proposals, ops_alerts, ops_incidents.
--   4. Restores original admin_roles_role_check ('super_admin', 'content_editor', 'support')
--      ONLY if no rows in public.admin_roles use roles outside that set.
-- =============================================================================

BEGIN;

-- 1. Drop trigger & guard function
DROP TRIGGER IF EXISTS trg_ops_approval_proposals_guard ON public.ops_approval_proposals;
DROP FUNCTION IF EXISTS public.ops_approval_proposals_guard();

-- 2. Drop RLS policies (guarded by table existence)
DO $$
BEGIN
  IF to_regclass('public.ops_approval_proposals') IS NOT NULL THEN
    DROP POLICY IF EXISTS ops_approvals_select_team ON public.ops_approval_proposals;
    DROP POLICY IF EXISTS ops_approvals_insert_team ON public.ops_approval_proposals;
    DROP POLICY IF EXISTS ops_approvals_update_approvers ON public.ops_approval_proposals;
  END IF;

  IF to_regclass('public.ops_alerts') IS NOT NULL THEN
    DROP POLICY IF EXISTS ops_alerts_select_team ON public.ops_alerts;
    DROP POLICY IF EXISTS ops_alerts_update_team ON public.ops_alerts;
  END IF;

  IF to_regclass('public.ops_incidents') IS NOT NULL THEN
    DROP POLICY IF EXISTS ops_incidents_write_team ON public.ops_incidents;
    DROP POLICY IF EXISTS ops_incidents_select_team ON public.ops_incidents;
    DROP POLICY IF EXISTS ops_incidents_insert_team ON public.ops_incidents;
    DROP POLICY IF EXISTS ops_incidents_update_team ON public.ops_incidents;
  END IF;
END $$;

-- 3. Drop ops tables
DROP TABLE IF EXISTS public.ops_approval_proposals;
DROP TABLE IF EXISTS public.ops_alerts;
DROP TABLE IF EXISTS public.ops_incidents;

-- 4. Restore original admin_roles_role_check ONLY if no rows use the expanded roles
DO $$
DECLARE
  v_extra_role_count INTEGER;
BEGIN
  IF to_regclass('public.admin_roles') IS NULL THEN
    RETURN;
  END IF;

  SELECT COUNT(*)
  INTO v_extra_role_count
  FROM public.admin_roles
  WHERE role NOT IN ('super_admin', 'content_editor', 'support');

  IF v_extra_role_count = 0 THEN
    ALTER TABLE public.admin_roles DROP CONSTRAINT IF EXISTS admin_roles_role_check;
    ALTER TABLE public.admin_roles
      ADD CONSTRAINT admin_roles_role_check
      CHECK (role = ANY (ARRAY['super_admin', 'content_editor', 'support']));
  ELSE
    RAISE NOTICE 'Skipping narrowing of admin_roles_role_check: % existing row(s) use roles outside (super_admin, content_editor, support).', v_extra_role_count;
  END IF;
END $$;

COMMIT;
