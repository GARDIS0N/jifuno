-- ============================================================================
-- Rollback: 20261213000002_admin_question_review_adversarial_hardening_rollback.sql
-- Purpose:  Safely revert the Phase 14 hardening migration back to 20261213000001
--           without touching any rows in public.questions or question_review_events.
-- ============================================================================

DROP POLICY IF EXISTS questions_select_published_or_admin ON public.questions;
CREATE POLICY questions_select_published_or_admin
  ON public.questions
  FOR SELECT
  TO public
  USING (
    content_status IN ('PUBLISHED', 'APPROVED')
    OR public.is_any_governance_admin()
    OR public.is_admin()
  );

CREATE OR REPLACE FUNCTION public.guard_question_publication()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  IF (NEW.content_status = 'PUBLISHED' OR NEW.review_status = 'PUBLISHED') THEN
    IF NEW.verification_status IS DISTINCT FROM 'VERIFIED' THEN
      RAISE EXCEPTION 'Publication blocked: question % must have verification_status = VERIFIED before publishing (got %).',
        NEW.id, NEW.verification_status USING ERRCODE = '42501';
    END IF;
    IF NEW.review_status NOT IN ('APPROVED', 'VERIFIED', 'PUBLISHED') THEN
      RAISE EXCEPTION 'Publication blocked: question % must be APPROVED/VERIFIED before publishing (got review_status=%).',
        NEW.id, NEW.review_status USING ERRCODE = '42501';
    END IF;
    IF TG_OP = 'INSERT' THEN
      RAISE EXCEPTION 'Publication blocked: new questions cannot be inserted directly as PUBLISHED.' USING ERRCODE = '42501';
    END IF;
    IF current_user = 'authenticated' AND NOT (public.can_publish_admin_content() OR public.is_admin()) THEN
      RAISE EXCEPTION 'Publication blocked: caller lacks content publish permission.' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
