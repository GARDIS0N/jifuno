-- Migration: 20261203000001_harden_anon_insert_rls.sql
-- Purpose: Harden SELECT, INSERT, and UPDATE (including UPDATE WITH CHECK) RLS policies
--          on attempts, lesson_progress, review_queue, skill_mastery, and reports to accept
--          legitimate app learner_id formats (<auth.uid> and student-<auth.uid>) while
--          blocking anonymous arbitrary-learner_id writes. Also updates is_parent_of_learner()
--          to match both <child_uid> and student-<child_uid>.
-- Prerequisite: Verify SUPABASE_SERVICE_ROLE_KEY is configured on server/edge functions
--               BEFORE applying this migration so server-side writes bypass anon restrictions.
-- Safety: Transactional, idempotent, zero DROP TABLE / TRUNCATE / DELETE.
-- Rollback: supabase/migrations/rollbacks/20261203000001_harden_anon_insert_rls_rollback.sql

BEGIN;

-- 0. Helper: match linked parent against both <child_uid> and student-<child_uid>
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
    WHERE parent_user_id = (SELECT auth.uid())
      AND (
        id::text = p_learner_id
        OR ('student-' || id::text) = p_learner_id
      )
  );
$$;

-- 1. attempts (SELECT + INSERT; attempts are append-only, no UPDATE policy)
DROP POLICY IF EXISTS attempts_select ON public.attempts;
CREATE POLICY attempts_select
  ON public.attempts
  FOR SELECT
  TO authenticated
  USING (
    learner_id IN (
      ((SELECT auth.uid())::text),
      ('student-' || ((SELECT auth.uid())::text))
    )
    OR public.is_parent_of_learner(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS attempts_insert ON public.attempts;
CREATE POLICY attempts_insert
  ON public.attempts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    learner_id IN (
      ((SELECT auth.uid())::text),
      ('student-' || ((SELECT auth.uid())::text))
    )
    OR public.is_admin()
  );

-- 2. lesson_progress (SELECT + INSERT + UPDATE with WITH CHECK)
DROP POLICY IF EXISTS lesson_progress_select ON public.lesson_progress;
CREATE POLICY lesson_progress_select
  ON public.lesson_progress
  FOR SELECT
  TO authenticated
  USING (
    learner_id IN (
      ((SELECT auth.uid())::text),
      ('student-' || ((SELECT auth.uid())::text))
    )
    OR public.is_parent_of_learner(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS lesson_progress_insert ON public.lesson_progress;
CREATE POLICY lesson_progress_insert
  ON public.lesson_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (
    learner_id IN (
      ((SELECT auth.uid())::text),
      ('student-' || ((SELECT auth.uid())::text))
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS lesson_progress_update ON public.lesson_progress;
CREATE POLICY lesson_progress_update
  ON public.lesson_progress
  FOR UPDATE
  TO authenticated
  USING (
    learner_id IN (
      ((SELECT auth.uid())::text),
      ('student-' || ((SELECT auth.uid())::text))
    )
    OR public.is_admin()
  )
  WITH CHECK (
    learner_id IN (
      ((SELECT auth.uid())::text),
      ('student-' || ((SELECT auth.uid())::text))
    )
    OR public.is_admin()
  );

-- 3. review_queue (SELECT + INSERT + UPDATE with WITH CHECK — required by handle_attempt_review_queue ON CONFLICT DO UPDATE)
DROP POLICY IF EXISTS review_queue_select ON public.review_queue;
CREATE POLICY review_queue_select
  ON public.review_queue
  FOR SELECT
  TO authenticated
  USING (
    learner_id IN (
      ((SELECT auth.uid())::text),
      ('student-' || ((SELECT auth.uid())::text))
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS review_queue_insert ON public.review_queue;
CREATE POLICY review_queue_insert
  ON public.review_queue
  FOR INSERT
  TO authenticated
  WITH CHECK (
    learner_id IN (
      ((SELECT auth.uid())::text),
      ('student-' || ((SELECT auth.uid())::text))
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS review_queue_update ON public.review_queue;
CREATE POLICY review_queue_update
  ON public.review_queue
  FOR UPDATE
  TO authenticated
  USING (
    learner_id IN (
      ((SELECT auth.uid())::text),
      ('student-' || ((SELECT auth.uid())::text))
    )
    OR public.is_admin()
  )
  WITH CHECK (
    learner_id IN (
      ((SELECT auth.uid())::text),
      ('student-' || ((SELECT auth.uid())::text))
    )
    OR public.is_admin()
  );

-- 4. skill_mastery (SELECT + INSERT + UPDATE with WITH CHECK)
DROP POLICY IF EXISTS skill_mastery_select ON public.skill_mastery;
CREATE POLICY skill_mastery_select
  ON public.skill_mastery
  FOR SELECT
  TO authenticated
  USING (
    learner_id IN (
      ((SELECT auth.uid())::text),
      ('student-' || ((SELECT auth.uid())::text))
    )
    OR public.is_parent_of_learner(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS skill_mastery_insert ON public.skill_mastery;
CREATE POLICY skill_mastery_insert
  ON public.skill_mastery
  FOR INSERT
  TO authenticated
  WITH CHECK (
    learner_id IN (
      ((SELECT auth.uid())::text),
      ('student-' || ((SELECT auth.uid())::text))
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS skill_mastery_update ON public.skill_mastery;
CREATE POLICY skill_mastery_update
  ON public.skill_mastery
  FOR UPDATE
  TO authenticated
  USING (
    learner_id IN (
      ((SELECT auth.uid())::text),
      ('student-' || ((SELECT auth.uid())::text))
    )
    OR public.is_admin()
  )
  WITH CHECK (
    learner_id IN (
      ((SELECT auth.uid())::text),
      ('student-' || ((SELECT auth.uid())::text))
    )
    OR public.is_admin()
  );

-- 5. reports: authenticated learners can only report under their own ID (<uid> or student-<uid>);
--    anonymous callers can only report under 'anonymous-learner', 'anon-*', or 'guest-*' IDs.
DROP POLICY IF EXISTS reports_insert_learner ON public.reports;
CREATE POLICY reports_insert_learner
  ON public.reports
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    (
      (SELECT auth.uid()) IS NOT NULL
      AND learner_id IN (
        ((SELECT auth.uid())::text),
        ('student-' || ((SELECT auth.uid())::text))
      )
    )
    OR (
      (SELECT auth.uid()) IS NULL
      AND (
        learner_id = 'anonymous-learner'
        OR learner_id LIKE 'anon-%'
        OR learner_id LIKE 'guest-%'
      )
    )
    OR public.is_admin()
  );

COMMIT;
