-- Rollback: 20261203000001_harden_anon_insert_rls_rollback.sql
-- Reverts 20261203000001_harden_anon_insert_rls.sql to the exact prior production policies.

BEGIN;

DROP POLICY IF EXISTS attempts_insert ON public.attempts;
CREATE POLICY attempts_insert
  ON public.attempts
  FOR INSERT
  TO public
  WITH CHECK (
    (learner_id = ((SELECT auth.uid())::text))
    OR ((SELECT auth.uid()) IS NULL)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS lesson_progress_insert ON public.lesson_progress;
CREATE POLICY lesson_progress_insert
  ON public.lesson_progress
  FOR INSERT
  TO public
  WITH CHECK (
    (learner_id = ((SELECT auth.uid())::text))
    OR ((SELECT auth.uid()) IS NULL)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS review_queue_insert ON public.review_queue;
CREATE POLICY review_queue_insert
  ON public.review_queue
  FOR INSERT
  TO public
  WITH CHECK (
    (learner_id = ((SELECT auth.uid())::text))
    OR ((SELECT auth.uid()) IS NULL)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS skill_mastery_insert ON public.skill_mastery;
CREATE POLICY skill_mastery_insert
  ON public.skill_mastery
  FOR INSERT
  TO public
  WITH CHECK (
    (learner_id = ((SELECT auth.uid())::text))
    OR ((SELECT auth.uid()) IS NULL)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS reports_insert_learner ON public.reports;
CREATE POLICY reports_insert_learner
  ON public.reports
  FOR INSERT
  TO public
  WITH CHECK (
    (learner_id = ((SELECT auth.uid())::text))
    OR ((SELECT auth.uid()) IS NULL)
  );

COMMIT;
