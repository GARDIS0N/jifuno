-- =============================================================================
-- Migration: 20261119000004_problem_reports.sql
-- Description: Creates the public.problem_reports table with Row Level Security.
--              Anyone signed in can insert a problem report; learners can read only
--              their own rows; only admins can read, update, or delete all of them.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.problem_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id TEXT NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL,
  note TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'INVESTIGATING', 'RESOLVED', 'DISMISSED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_problem_reports_question_id
  ON public.problem_reports (question_id);

CREATE INDEX IF NOT EXISTS idx_problem_reports_learner_id
  ON public.problem_reports (learner_id);

CREATE INDEX IF NOT EXISTS idx_problem_reports_status
  ON public.problem_reports (status);

CREATE INDEX IF NOT EXISTS idx_problem_reports_created_at
  ON public.problem_reports (created_at DESC);

ALTER TABLE public.problem_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS problem_reports_insert_authenticated ON public.problem_reports;
CREATE POLICY problem_reports_insert_authenticated ON public.problem_reports
  FOR INSERT
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND (learner_id = (SELECT auth.uid())::text OR public.is_admin())
  );

DROP POLICY IF EXISTS problem_reports_select ON public.problem_reports;
CREATE POLICY problem_reports_select ON public.problem_reports
  FOR SELECT
  USING (
    learner_id = (SELECT auth.uid())::text
    OR public.is_admin()
  );

DROP POLICY IF EXISTS problem_reports_update_admin ON public.problem_reports;
CREATE POLICY problem_reports_update_admin ON public.problem_reports
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS problem_reports_delete_admin ON public.problem_reports;
CREATE POLICY problem_reports_delete_admin ON public.problem_reports
  FOR DELETE
  USING (public.is_admin());
