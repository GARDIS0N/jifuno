-- =============================================================================
-- Migration: 20261126000004_phase_f_governance_hardening.sql
-- Depends on: 20261126000001_admin_content_review_system.sql
-- Description: Phase F Security Hardening — strengthens DB-level governance
--   trigger so APPROVED/PUBLISHED requires reviewer_id to belong to an actual
--   authorized reviewer in public.admin_roles (blocks forged UUIDs / AI IDs).
--   Non-destructive & idempotent. Zero impact on existing learner/parent data.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.enforce_content_review_governance()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- 1. Never allow new content to start in APPROVED or PUBLISHED status
  IF TG_OP = 'INSERT' AND NEW.status IN ('APPROVED', 'PUBLISHED') THEN
    RAISE EXCEPTION 'Governance violation: new content cannot start in % status.', NEW.status
      USING ERRCODE = '23514';
  END IF;

  -- 2. Approval & Publication require passing checks + verified human admin reviewer in admin_roles
  IF NEW.status IN ('APPROVED', 'PUBLISHED') THEN
    IF NEW.checks_passed IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'Governance violation: cannot set status % when automated checks have not passed.', NEW.status
        USING ERRCODE = '23514';
    END IF;
    IF NEW.reviewer_id IS NULL THEN
      RAISE EXCEPTION 'Governance violation: % requires an explicit human admin reviewer_id.', NEW.status
        USING ERRCODE = '23514';
    END IF;
    IF NOT EXISTS (
      SELECT 1
      FROM public.admin_roles ar
      WHERE ar.user_id = NEW.reviewer_id
        AND ar.role IN ('super_admin', 'content_admin', 'content_editor')
    ) THEN
      RAISE EXCEPTION 'Governance violation: reviewer_id % is not an authorized reviewing administrator in public.admin_roles.', NEW.reviewer_id
        USING ERRCODE = '42501';
    END IF;
    -- When called in an authenticated JWT session, reviewer_id must match auth.uid() on APPROVE
    IF TG_OP = 'UPDATE' AND NEW.status = 'APPROVED' AND OLD.status <> 'APPROVED'
       AND (SELECT auth.uid()) IS NOT NULL
       AND NEW.reviewer_id IS DISTINCT FROM (SELECT auth.uid()) THEN
      RAISE EXCEPTION 'Governance violation: reviewer_id must match authenticated admin session.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  -- 3. Separate Approval & Publication: only APPROVED (or PUBLISHED during rollback) may become PUBLISHED
  IF TG_OP = 'UPDATE' AND NEW.status = 'PUBLISHED' THEN
    IF OLD.status NOT IN ('APPROVED', 'PUBLISHED') THEN
      RAISE EXCEPTION 'Governance violation: cannot publish from % status. Approval is required first.', OLD.status
        USING ERRCODE = '23514';
    END IF;
    IF NEW.published_version_id IS NULL OR length(trim(NEW.published_version_id)) = 0 THEN
      RAISE EXCEPTION 'Governance violation: PUBLISHED content requires a published_version_id.'
        USING ERRCODE = '23514';
    END IF;
    IF NEW.grade_id IS NULL OR length(trim(NEW.grade_id)) = 0
       OR NEW.learning_area IS NULL OR length(trim(NEW.learning_area)) = 0 THEN
      RAISE EXCEPTION 'Governance violation: PUBLISHED content requires valid grade_id and learning_area.'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  NEW.updated_at := TIMEZONE('utc'::text, NOW());
  RETURN NEW;
END;
$$;
