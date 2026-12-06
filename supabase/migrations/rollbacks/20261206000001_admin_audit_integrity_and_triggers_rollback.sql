-- Rollback: 20261206000001_admin_audit_integrity_and_triggers_rollback.sql
-- Reverts 20261206000001_admin_audit_integrity_and_triggers.sql to the exact prior production state.

BEGIN;

DROP TRIGGER IF EXISTS trg_audit_game_settings ON public.game_settings;
DROP FUNCTION IF EXISTS public.audit_game_settings_changes();

DROP TRIGGER IF EXISTS trg_audit_admin_roles ON public.admin_roles;
DROP FUNCTION IF EXISTS public.audit_admin_roles_changes();

DROP FUNCTION IF EXISTS public.admin_log_audit_event(text, text, text, jsonb);

-- Restore prior production grants & SELECT policy on admin_audit_log
DROP POLICY IF EXISTS audit_select ON public.admin_audit_log;
CREATE POLICY audit_select
  ON public.admin_audit_log
  FOR SELECT
  TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin'::text]));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_audit_log TO authenticated;

COMMIT;
