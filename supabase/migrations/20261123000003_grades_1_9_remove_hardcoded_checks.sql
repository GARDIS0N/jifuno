-- =============================================================================
-- Migration: 20261123000003_grades_1_9_remove_hardcoded_checks.sql
-- Purpose:   Replace hardcoded grade-3..grade-6 SQL constraints and RPC switches
--            with configurable FK references to public.grades(id).
--            Zero data loss; preserves all existing learner/subscriber/question rows.
-- Status:    PROPOSAL ONLY — DO NOT APPLY WITHOUT EXPLICIT APPROVAL.
-- Rollback:  supabase/migrations/rollbacks/20261123_grades_1_9_rollback.sql
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Telegram Subscribers: replace hardcoded 3..6 CHECK with FK to public.grades
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'telegram_subscribers'
  ) THEN
    ALTER TABLE public.telegram_subscribers
      DROP CONSTRAINT IF EXISTS telegram_subscribers_grade_id_check;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints
      WHERE table_schema = 'public'
        AND table_name = 'telegram_subscribers'
        AND constraint_name = 'telegram_subscribers_grade_id_fkey'
    ) THEN
      ALTER TABLE public.telegram_subscribers
        ADD CONSTRAINT telegram_subscribers_grade_id_fkey
        FOREIGN KEY (grade_id) REFERENCES public.grades(id) ON UPDATE CASCADE NOT VALID;
    END IF;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 2. Questions: add optional relational links (nullable, additive) + full 12 types
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'questions'
  ) THEN
    ALTER TABLE public.questions
      ADD COLUMN IF NOT EXISTS learning_outcome_id TEXT REFERENCES public.learning_outcomes(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS source_reference TEXT,
      ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED'
        CHECK (verification_status IN ('UNVERIFIED', 'VERIFIED', 'NEEDS_REVIEW'));

    ALTER TABLE public.questions
      DROP CONSTRAINT IF EXISTS chk_valid_question_type;

    ALTER TABLE public.questions
      ADD CONSTRAINT chk_valid_question_type CHECK (
        type = ANY (ARRAY[
          'MULTIPLE_CHOICE'::text,
          'TRUE_FALSE'::text,
          'MATCHING'::text,
          'ORDERING'::text,
          'FILL_BLANK'::text,
          'IMAGE_LABEL'::text,
          'LISTEN_CHOOSE'::text,
          'SCENARIO'::text,
          'NUMBER_ENTRY'::text,
          'READING_COMPREHENSION'::text,
          'WORD_BUILDER'::text,
          'KENYAN_MONEY'::text
        ])
      ) NOT VALID;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 3. Profiles: add NOT VALID FK to public.grades(id) (preserves all existing rows)
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'profiles'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'grade_id'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints
      WHERE table_schema = 'public'
        AND table_name = 'profiles'
        AND constraint_name = 'profiles_grade_id_fkey'
    ) THEN
      ALTER TABLE public.profiles
        ADD CONSTRAINT profiles_grade_id_fkey
        FOREIGN KEY (grade_id) REFERENCES public.grades(id) ON UPDATE CASCADE NOT VALID;
    END IF;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 4. Data-driven recommend_next_lesson() (removes legacy hardcoded grade switch)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.recommend_next_lesson(
  p_learner_id TEXT,
  p_grade_id TEXT DEFAULT 'grade-4'
)
RETURNS TABLE(recommended_lesson_id TEXT, grade_id TEXT, reason TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_due_question TEXT;
  v_weak_lesson TEXT;
  v_first_published_sub_strand TEXT;
BEGIN
  -- Priority 1: Due spaced-repetition review item
  SELECT rq.question_id INTO v_due_question
  FROM public.review_queue rq
  WHERE rq.learner_id = p_learner_id
    AND rq.status = 'PENDING'
    AND rq.next_review_at <= NOW()
  ORDER BY rq.next_review_at ASC
  LIMIT 1;

  IF v_due_question IS NOT NULL THEN
    RETURN QUERY SELECT v_due_question, p_grade_id, 'SPACED_REVIEW_DUE'::TEXT;
    RETURN;
  END IF;

  -- Priority 2: Weakest mastery skill for this learner
  SELECT sm.skill_id INTO v_weak_lesson
  FROM public.skill_mastery sm
  WHERE sm.learner_id = p_learner_id
    AND sm.status IN ('NEEDS_PRACTICE', 'DEVELOPING')
  ORDER BY sm.mastery_percentage ASC, sm.last_practiced_at ASC
  LIMIT 1;

  IF v_weak_lesson IS NOT NULL THEN
    RETURN QUERY SELECT v_weak_lesson, p_grade_id, 'REINFORCE_WEAK_SKILL'::TEXT;
    RETURN;
  END IF;

  -- Priority 3: First published sub-strand for p_grade_id ordered dynamically
  SELECT ss.id INTO v_first_published_sub_strand
  FROM public.sub_strands ss
  JOIN public.strands s ON s.id = ss.strand_id
  WHERE s.grade_id = p_grade_id
    AND s.content_status = 'PUBLISHED'
    AND ss.content_status = 'PUBLISHED'
  ORDER BY s.display_order ASC, ss.display_order ASC
  LIMIT 1;

  IF v_first_published_sub_strand IS NOT NULL THEN
    RETURN QUERY SELECT v_first_published_sub_strand, p_grade_id, 'NEXT_CURRICULUM_SUB_STRAND'::TEXT;
    RETURN;
  END IF;

  -- Safe non-hardcoded fallback when grade has no published relational rows yet
  RETURN QUERY SELECT CONCAT('starter-', p_grade_id)::TEXT, p_grade_id, 'GRADE_STARTER_FALLBACK'::TEXT;
END;
$$;

COMMIT;
