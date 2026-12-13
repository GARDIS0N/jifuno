-- ============================================================================
-- Rollback: 20261213000001_admin_question_review_workflow_rollback.sql
-- Purpose: Safely rolls back 20261213000001_admin_question_review_workflow.sql
--          without deleting or altering any of the 4,400 existing questions.
-- ============================================================================

BEGIN;

DROP FUNCTION IF EXISTS public.admin_bulk_review_questions(text[], text, boolean, text, uuid);
DROP FUNCTION IF EXISTS public.admin_update_question_content(text, jsonb, text);
DROP FUNCTION IF EXISTS public.admin_transition_question_review(text, text, text, jsonb, uuid, boolean);
DROP FUNCTION IF EXISTS public.admin_get_review_question_detail(text);
DROP FUNCTION IF EXISTS public.admin_list_review_questions(text, text, text, text, text, text, text, text, text, text, text, boolean, text, text, text, integer, integer);
DROP FUNCTION IF EXISTS public.admin_get_question_review_summary();
DROP FUNCTION IF EXISTS public.compute_question_detected_errors(public.questions);

DROP TRIGGER IF EXISTS trg_guard_question_publication ON public.questions;
DROP FUNCTION IF EXISTS public.guard_question_publication();

DROP TABLE IF EXISTS public.question_review_events;

DROP INDEX IF EXISTS idx_questions_review_status;
DROP INDEX IF EXISTS idx_questions_grade_review_status;
DROP INDEX IF EXISTS idx_questions_content_verification;
DROP INDEX IF EXISTS idx_questions_sub_strand_id;
DROP INDEX IF EXISTS idx_questions_created_at;

ALTER TABLE public.questions
  DROP CONSTRAINT IF EXISTS questions_review_status_check,
  DROP COLUMN IF EXISTS curriculum_mapping_flagged,
  DROP COLUMN IF EXISTS review_checklist,
  DROP COLUMN IF EXISTS last_reviewed_at,
  DROP COLUMN IF EXISTS last_reviewed_by,
  DROP COLUMN IF EXISTS last_review_note,
  DROP COLUMN IF EXISTS assigned_reviewer_id,
  DROP COLUMN IF EXISTS review_status;

-- Restore prior staging RLS policies on public.questions
DROP POLICY IF EXISTS questions_select_published_or_admin ON public.questions;
CREATE POLICY questions_select_all
  ON public.questions
  FOR SELECT
  TO public
  USING (true);

DROP POLICY IF EXISTS questions_admin_insert ON public.questions;
CREATE POLICY questions_admin_insert
  ON public.questions
  FOR INSERT
  TO public
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS questions_admin_update ON public.questions;
CREATE POLICY questions_admin_update
  ON public.questions
  FOR UPDATE
  TO public
  USING (public.is_admin());

DROP POLICY IF EXISTS questions_admin_delete ON public.questions;
CREATE POLICY questions_admin_delete
  ON public.questions
  FOR DELETE
  TO public
  USING (public.is_admin());

COMMIT;
