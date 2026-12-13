-- ============================================================================
-- Rollback: 20261213000003_learner_answer_key_protection_rollback.sql
-- Purpose:  Safely revert Phase 15 learner answer-key protection migration
--           without modifying or deleting any rows in public.questions or
--           public.attempts.
-- ============================================================================

DROP FUNCTION IF EXISTS public.learner_submit_answer(text, jsonb, text, text, integer);
DROP FUNCTION IF EXISTS public.learner_get_published_questions(text, text, text[], integer);

DROP INDEX IF EXISTS public.idx_attempts_replay_guard;
ALTER TABLE public.attempts
  DROP COLUMN IF EXISTS graded_by,
  DROP COLUMN IF EXISTS points_awarded,
  DROP COLUMN IF EXISTS attempt_nonce,
  DROP COLUMN IF EXISTS session_id;

GRANT SELECT, INSERT ON TABLE public.attempts TO authenticated;
DROP POLICY IF EXISTS attempts_insert ON public.attempts;
CREATE POLICY attempts_insert
  ON public.attempts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (learner_id = ANY (ARRAY[((SELECT auth.uid()))::text, ('student-'::text || ((SELECT auth.uid()))::text)]))
    OR public.is_admin()
  );

GRANT SELECT ON TABLE public.questions TO anon;
DROP POLICY IF EXISTS questions_select_admin_only ON public.questions;
CREATE POLICY questions_select_published_or_admin
  ON public.questions
  FOR SELECT
  TO public
  USING (
    content_status = 'PUBLISHED'
    OR public.is_any_governance_admin()
    OR public.is_admin()
  );
