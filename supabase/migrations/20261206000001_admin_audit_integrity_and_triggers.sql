-- Migration: 20261206000001_admin_audit_integrity_and_triggers.sql
-- Purpose:
--   1. Enforce server-guaranteed audit logging via AFTER INSERT/UPDATE/DELETE triggers
--      on public.game_settings and public.admin_roles.
--   2. Harden public.admin_audit_log as strictly append-only via SECURITY DEFINER RPC
--      public.admin_log_audit_event() (actor_id = auth.uid(), never client-supplied),
--      removing any direct authenticated INSERT/UPDATE/DELETE grants or policies.
--   3. Preserve production's super_admin-only SELECT policy (audit_select) and
--      production's game_settings_read policy (no unapproved changes).
-- Safety: Transactional, idempotent, zero DROP TABLE / TRUNCATE / DELETE.
-- Rollback: supabase/migrations/rollbacks/20261206000001_admin_audit_integrity_and_triggers_rollback.sql

BEGIN;

-- 1. Harden admin_audit_log grants & RLS (SELECT for super_admin only; NO direct INSERT/UPDATE/DELETE)
DROP POLICY IF EXISTS audit_insert ON public.admin_audit_log;
DROP POLICY IF EXISTS audit_update ON public.admin_audit_log;
DROP POLICY IF EXISTS audit_delete ON public.admin_audit_log;
DROP POLICY IF EXISTS audit_select ON public.admin_audit_log;

CREATE POLICY audit_select
  ON public.admin_audit_log
  FOR SELECT
  TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin'::text]));

REVOKE ALL ON public.admin_audit_log FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.admin_audit_log FROM authenticated;
GRANT SELECT ON public.admin_audit_log TO authenticated;

-- 2. SECURITY DEFINER RPC for server-verified admin audit logging (actor_id = auth.uid())
CREATE OR REPLACE FUNCTION public.admin_log_audit_event(
  p_action text,
  p_entity text,
  p_entity_id text DEFAULT NULL,
  p_details jsonb DEFAULT '{}'::jsonb
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_id bigint;
BEGIN
  IF NOT (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.admin_roles WHERE user_id = (SELECT auth.uid()))
  ) THEN
    RAISE EXCEPTION 'Access denied: Admin role required.' USING ERRCODE = '42501';
  END IF;

  IF p_action IS NULL OR length(trim(p_action)) = 0 THEN
    RAISE EXCEPTION 'Audit action is required.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.admin_audit_log (actor_id, action, entity, entity_id, details)
  VALUES (
    (SELECT auth.uid()),
    trim(p_action),
    NULLIF(trim(COALESCE(p_entity, '')), ''),
    p_entity_id,
    COALESCE(p_details, '{}'::jsonb)
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_log_audit_event(text, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_log_audit_event(text, text, text, jsonb) TO authenticated;

-- 3. Server-guaranteed audit triggers on public.game_settings and public.admin_roles
CREATE OR REPLACE FUNCTION public.audit_game_settings_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  INSERT INTO public.admin_audit_log (actor_id, action, entity, entity_id, details)
  VALUES (
    (SELECT auth.uid()),
    'game_settings.' || lower(TG_OP),
    'game_settings',
    COALESCE(NEW.key, OLD.key),
    jsonb_build_object(
      'op', TG_OP,
      'old', CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
      'new', CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END
    )
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_game_settings ON public.game_settings;
CREATE TRIGGER trg_audit_game_settings
  AFTER INSERT OR UPDATE OR DELETE ON public.game_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_game_settings_changes();

CREATE OR REPLACE FUNCTION public.audit_admin_roles_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  INSERT INTO public.admin_audit_log (actor_id, action, entity, entity_id, details)
  VALUES (
    (SELECT auth.uid()),
    'admin_roles.' || lower(TG_OP),
    'admin_roles',
    COALESCE(NEW.user_id, OLD.user_id)::text,
    jsonb_build_object(
      'op', TG_OP,
      'old', CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
      'new', CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END
    )
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_admin_roles ON public.admin_roles;
CREATE TRIGGER trg_audit_admin_roles
  AFTER INSERT OR UPDATE OR DELETE ON public.admin_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_admin_roles_changes();

COMMIT;
