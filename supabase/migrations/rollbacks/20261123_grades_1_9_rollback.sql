-- =============================================================================
-- Rollback Script: 20261123_grades_1_9_rollback.sql
-- Purpose:   Cleanly reverses migrations 20261123000003, 20261123000002, and
--            20261123000001 in reverse dependency order without deleting any
--            existing learner profiles, attempts, progress, XP, coins, or auth.
-- Status:    PROPOSAL ONLY — TEST ON DISPOSABLE BRANCH BEFORE PRODUCTION USE.
-- =============================================================================

BEGIN;

-- 1. Reverse 20261123000003 (drop added FKs & additive nullable columns)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'profiles') THEN
    ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_grade_id_fkey;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'questions') THEN
    ALTER TABLE public.questions
      DROP COLUMN IF EXISTS learning_outcome_id,
      DROP COLUMN IF EXISTS source_reference,
      DROP COLUMN IF EXISTS verification_status;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'telegram_subscribers') THEN
    ALTER TABLE public.telegram_subscribers DROP CONSTRAINT IF EXISTS telegram_subscribers_grade_id_fkey;
    -- Only restore legacy 3..6 CHECK if no rows exist outside grade-3..grade-6
    IF NOT EXISTS (
      SELECT 1 FROM public.telegram_subscribers
      WHERE grade_id NOT IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')
    ) THEN
      ALTER TABLE public.telegram_subscribers
        ADD CONSTRAINT telegram_subscribers_grade_id_check
        CHECK (grade_id = ANY (ARRAY['grade-3'::text, 'grade-4'::text, 'grade-5'::text, 'grade-6'::text]));
    END IF;
  END IF;
END $$;

-- 2. Reverse 20261123000002 (drop assessment, project, history & import tables)
DROP TABLE IF EXISTS public.import_audit_log;
DROP TABLE IF EXISTS public.curriculum_import_batches;
DROP TABLE IF EXISTS public.stage_completion_records;
DROP TABLE IF EXISTS public.learner_grade_history;
DROP TABLE IF EXISTS public.learner_project_submissions;
DROP TABLE IF EXISTS public.projects;
DROP TABLE IF EXISTS public.assessment_items;
DROP TABLE IF EXISTS public.assessments;

-- 3. Reverse 20261123000001 (drop core relational curriculum tables)
DROP TABLE IF EXISTS public.progression_rules;
DROP TABLE IF EXISTS public.outcome_competencies;
DROP TABLE IF EXISTS public.competencies;
DROP TABLE IF EXISTS public.learning_outcomes;
DROP TABLE IF EXISTS public.sub_strands;
DROP TABLE IF EXISTS public.strands;
DROP TABLE IF EXISTS public.grade_learning_areas;
DROP TABLE IF EXISTS public.learning_areas;
DROP TABLE IF EXISTS public.grades;
DROP TABLE IF EXISTS public.education_stages;
DROP TABLE IF EXISTS public.curriculum_frameworks;

COMMIT;
