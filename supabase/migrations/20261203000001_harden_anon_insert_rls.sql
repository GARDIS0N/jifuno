-- Migration: 20261203000001_harden_anon_insert_rls.sql
-- Purpose: Close anonymous arbitrary-learner_id INSERT RLS holes on attempts,
--          lesson_progress, review_queue, and reports.
-- Safety: Transactional, idempotent, zero DROP TABLE / TRUNCATE / DELETE.
-- Rollback: supabase/migrations/rollbacks/20261203000001_harden_anon_insert_rls_rollback.sql

BEGIN;

-- 1. attempts: only the authenticated learner themselves or an admin may insert attempts
DROP POLICY IF EXISTS attempts_insert ON public.attempts;
CREATE POLICY attempts_insert
  ON public.attempts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (learner_id = ((SELECT auth.uid())::text))
    OR public.is_admin()
  );

-- 2. lesson_progress: only the authenticated learner themselves or an admin may insert progress
DROP POLICY IF EXISTS lesson_progress_insert ON public.lesson_progress;
CREATE POLICY lesson_progress_insert
  ON public.lesson_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (learner_id = ((SELECT auth.uid())::text))
    OR public.is_admin()
  );

-- 3. review_queue: only the authenticated learner themselves or an admin may insert review items
DROP POLICY IF EXISTS review_queue_insert ON public.review_queue;
CREATE POLICY review_queue_insert
  ON public.review_queue
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (learner_id = ((SELECT auth.uid())::text))
    OR public.is_admin()
  );

-- 4. reports: authenticated learners can only report under their own ID;
--    anonymous callers can only report under 'anonymous-learner' or 'anon-*' IDs.
DROP POLICY IF EXISTS reports_insert_learner ON public.reports;
CREATE POLICY reports_insert_learner
  ON public.reports
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    (
      (SELECT auth.uid()) IS NOT NULL
      AND learner_id = ((SELECT auth.uid())::text)
    )
    OR (
      (SELECT auth.uid()) IS NULL
      AND (learner_id = 'anonymous-learner' OR learner_id LIKE 'anon-%')
    )
    OR public.is_admin()
  );

COMMIT;
