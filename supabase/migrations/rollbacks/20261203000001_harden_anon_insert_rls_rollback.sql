-- Rollback: 20261203000001_harden_anon_insert_rls_rollback.sql
-- Reverts 20261203000001_harden_anon_insert_rls.sql to the exact prior production policies & function.

BEGIN;

CREATE OR REPLACE FUNCTION public.is_parent_of_learner(p_learner_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id::text = p_learner_id
      AND parent_user_id = auth.uid()
  );
$$;

-- 1. attempts
DROP POLICY IF EXISTS attempts_select ON public.attempts;
CREATE POLICY attempts_select
  ON public.attempts
  FOR SELECT
  TO public
  USING (
    (learner_id = ((SELECT auth.uid())::text))
    OR public.is_admin()
  );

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

-- 2. lesson_progress
DROP POLICY IF EXISTS lesson_progress_select ON public.lesson_progress;
CREATE POLICY lesson_progress_select
  ON public.lesson_progress
  FOR SELECT
  TO public
  USING (
    (learner_id = ((SELECT auth.uid())::text))
    OR public.is_parent_of_learner(learner_id)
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

DROP POLICY IF EXISTS lesson_progress_update ON public.lesson_progress;
CREATE POLICY lesson_progress_update
  ON public.lesson_progress
  FOR UPDATE
  TO public
  USING (
    (learner_id = ((SELECT auth.uid())::text))
    OR public.is_admin()
  );

-- 3. review_queue
DROP POLICY IF EXISTS review_queue_select ON public.review_queue;
CREATE POLICY review_queue_select
  ON public.review_queue
  FOR SELECT
  TO public
  USING (
    (learner_id = ((SELECT auth.uid())::text))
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

DROP POLICY IF EXISTS review_queue_update ON public.review_queue;
CREATE POLICY review_queue_update
  ON public.review_queue
  FOR UPDATE
  TO public
  USING (
    (learner_id = ((SELECT auth.uid())::text))
    OR public.is_admin()
  );

-- 4. skill_mastery
DROP POLICY IF EXISTS skill_mastery_select ON public.skill_mastery;
CREATE POLICY skill_mastery_select
  ON public.skill_mastery
  FOR SELECT
  TO public
  USING (
    (learner_id = ((SELECT auth.uid())::text))
    OR public.is_parent_of_learner(learner_id)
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

DROP POLICY IF EXISTS skill_mastery_update ON public.skill_mastery;
CREATE POLICY skill_mastery_update
  ON public.skill_mastery
  FOR UPDATE
  TO public
  USING (
    (learner_id = ((SELECT auth.uid())::text))
    OR public.is_admin()
  );

-- 5. reports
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
