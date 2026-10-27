-- =============================================================================
-- Jifuno Supabase Database Full Schema Migration (All Ordered Migrations)
-- Target Project: gvddvgscydjzpqffwxrn (https://gvddvgscydjzpqffwxrn.supabase.co)
-- Generated: 2026-10-27T21:36:16.638Z
--
-- Features:
-- 1. Content integrity (constraints, trigger validation per question type)
-- 2. Answer attempts logging & problem reports
-- 3. Learning engine (skill_mastery, lesson_progress, spaced repetition review_queue, recommendation)
-- 4. Privacy & Roles (RLS on all tables, minimal child data, anonymous merge, data deletion)
-- 5. Admin analytics views & role-guarded RPCs
-- 6. Scheduled maintenance jobs & health reports (pg_cron / functions)
-- 7. High-performance composite B-Tree indexes
-- 8. M-Pesa payment idempotency constraints, subscriptions, rate limits & daily lesson caps
-- 9. AI Question Generation locking, staging candidates & publication RPCs
-- 10. Telegram Bot tables & Complete Admin/Parent RPC and schema alignment
-- =============================================================================


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261011_01_questions_schema_and_constraints.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Migration: 20261011_01_questions_schema_and_constraints.sql
-- Description: Creates the questions table with robust CHECK constraints
--              and a validation trigger per question type.
-- =============================================================================

-- 1. Create Question Type Enum or Table if not exists
CREATE TABLE IF NOT EXISTS public.questions (
  id TEXT PRIMARY KEY,
  grade_id TEXT DEFAULT 'grade-4',
  sub_strand_id TEXT NOT NULL,
  type TEXT NOT NULL,
  prompt TEXT NOT NULL,
  swahili_prompt TEXT,
  story_scenario TEXT,
  swahili_story_scenario TEXT,
  difficulty TEXT NOT NULL DEFAULT 'BEGINNER',
  options JSONB DEFAULT '[]'::jsonb,
  correct_option_id TEXT,
  correct_boolean BOOLEAN,
  matching_pairs JSONB DEFAULT '[]'::jsonb,
  correct_order_ids JSONB DEFAULT '[]'::jsonb,
  fill_blank_answers JSONB DEFAULT '[]'::jsonb,
  blank_template TEXT,
  explanation TEXT,
  swahili_explanation TEXT,
  hint TEXT,
  swahili_hint TEXT,
  points INTEGER NOT NULL DEFAULT 10,
  content_status TEXT NOT NULL DEFAULT 'APPROVED',
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS grade_id TEXT DEFAULT 'grade-4';

-- 2. Add CHECK Constraints for baseline content integrity
ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS chk_prompt_not_empty;
ALTER TABLE public.questions ADD CONSTRAINT chk_prompt_not_empty 
  CHECK (LENGTH(TRIM(prompt)) > 0);

ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS chk_valid_question_type;
ALTER TABLE public.questions ADD CONSTRAINT chk_valid_question_type 
  CHECK (type IN (
    'MULTIPLE_CHOICE', 
    'TRUE_FALSE', 
    'MATCHING', 
    'ORDERING', 
    'FILL_BLANK', 
    'IMAGE_LABEL', 
    'LISTEN_CHOOSE', 
    'SCENARIO'
  ));

ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS chk_mcq_options_count;
ALTER TABLE public.questions ADD CONSTRAINT chk_mcq_options_count 
  CHECK (
    type NOT IN ('MULTIPLE_CHOICE', 'IMAGE_LABEL', 'LISTEN_CHOOSE') 
    OR (
      jsonb_typeof(options) = 'array' 
      AND jsonb_array_length(options) >= 2 
      AND correct_option_id IS NOT NULL 
      AND LENGTH(TRIM(correct_option_id)) > 0
    )
  );

ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS chk_matching_pairs_count;
ALTER TABLE public.questions ADD CONSTRAINT chk_matching_pairs_count 
  CHECK (
    type != 'MATCHING' 
    OR (
      jsonb_typeof(matching_pairs) = 'array' 
      AND jsonb_array_length(matching_pairs) >= 2
    )
  );

ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS chk_true_false_boolean;
ALTER TABLE public.questions ADD CONSTRAINT chk_true_false_boolean 
  CHECK (
    type != 'TRUE_FALSE' 
    OR (correct_boolean IS NOT NULL)
  );

ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS chk_fill_blank_answers;
ALTER TABLE public.questions ADD CONSTRAINT chk_fill_blank_answers 
  CHECK (
    type != 'FILL_BLANK' 
    OR (
      jsonb_typeof(fill_blank_answers) = 'array' 
      AND jsonb_array_length(fill_blank_answers) >= 1
    )
  );

-- 3. Trigger Function: Deep Validation for Options Reference & Pair Content
CREATE OR REPLACE FUNCTION public.validate_question_integrity()
RETURNS TRIGGER AS $$
DECLARE
  matching_elem JSONB;
  option_found BOOLEAN := FALSE;
  elem JSONB;
BEGIN
  -- A. For Multiple Choice / Image Label / Listen Choose:
  -- Verify answer key (correct_option_id) references an existing option id
  IF NEW.type IN ('MULTIPLE_CHOICE', 'IMAGE_LABEL', 'LISTEN_CHOOSE') THEN
    FOR elem IN SELECT * FROM jsonb_array_elements(NEW.options)
    LOOP
      IF elem->>'id' = NEW.correct_option_id THEN
        option_found := TRUE;
        EXIT;
      END IF;
    END LOOP;

    IF NOT option_found THEN
      RAISE EXCEPTION 'Question % validation failed: correct_option_id "%" does not exist in options array.',
        NEW.id, NEW.correct_option_id;
    END IF;
  END IF;

  -- B. For Matching Questions:
  -- Verify each pair has non-empty left_text (or leftText) and right_text (or rightText)
  IF NEW.type = 'MATCHING' THEN
    FOR matching_elem IN SELECT * FROM jsonb_array_elements(NEW.matching_pairs)
    LOOP
      IF COALESCE(matching_elem->>'left_text', matching_elem->>'leftText') IS NULL 
         OR LENGTH(TRIM(COALESCE(matching_elem->>'left_text', matching_elem->>'leftText'))) = 0 
         OR COALESCE(matching_elem->>'right_text', matching_elem->>'rightText') IS NULL 
         OR LENGTH(TRIM(COALESCE(matching_elem->>'right_text', matching_elem->>'rightText'))) = 0 THEN
        RAISE EXCEPTION 'Question % validation failed: matching_pair contains empty left_text/leftText or right_text/rightText: %',
          NEW.id, matching_elem;
      END IF;
    END LOOP;
  END IF;

  -- Update timestamp
  NEW.updated_at := TIMEZONE('utc'::text, NOW());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Attach Validation Trigger
DROP TRIGGER IF EXISTS trg_validate_question_integrity ON public.questions;
CREATE TRIGGER trg_validate_question_integrity
  BEFORE INSERT OR UPDATE ON public.questions
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_question_integrity();

-- 5. Helpful Indexing
CREATE INDEX IF NOT EXISTS idx_questions_sub_strand_id ON public.questions(sub_strand_id);
CREATE INDEX IF NOT EXISTS idx_questions_type ON public.questions(type);
CREATE INDEX IF NOT EXISTS idx_questions_content_status ON public.questions(content_status);

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261011_01_questions_schema_and_constraints.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261011_02_attempts_and_reports.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Migration: 20261011_02_attempts_and_reports.sql
-- Description: Creates the attempts table (for logging every answer attempt)
--              and reports table (for learner question problem reporting).
-- =============================================================================

-- 1. Attempts Table: Log Every Answer
CREATE TABLE IF NOT EXISTS public.attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id TEXT NOT NULL,
  question_id TEXT NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  is_correct BOOLEAN NOT NULL,
  time_ms INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Indexes for performance queries (failure-rate views, learner history, analytics)
CREATE INDEX IF NOT EXISTS idx_attempts_question_id ON public.attempts(question_id);
CREATE INDEX IF NOT EXISTS idx_attempts_created_at ON public.attempts(created_at);
CREATE INDEX IF NOT EXISTS idx_attempts_learner_id ON public.attempts(learner_id);
CREATE INDEX IF NOT EXISTS idx_attempts_learner_created ON public.attempts(learner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_attempts_question_correct ON public.attempts(question_id, is_correct);

-- 2. Reports Table: "Report a Problem" on Questions
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id TEXT NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL,
  note TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'INVESTIGATING', 'RESOLVED', 'DISMISSED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Indexes for reports queries
CREATE INDEX IF NOT EXISTS idx_reports_question_id ON public.reports(question_id);
CREATE INDEX IF NOT EXISTS idx_reports_learner_id ON public.reports(learner_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON public.reports(created_at DESC);

-- 3. Automatic updated_at trigger for reports
CREATE OR REPLACE FUNCTION public.handle_reports_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = TIMEZONE('utc'::text, NOW());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_reports_updated_at ON public.reports;
CREATE TRIGGER trg_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_reports_updated_at();

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261011_02_attempts_and_reports.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261011_03_learning_engine.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Migration: 20261011_03_learning_engine.sql
-- Description: Creates skill_mastery, lesson_progress, and review_queue tables.
--              Includes spaced repetition intervals (+1, +3, +7 days),
--              automatic scheduling trigger from attempts, and recommend_next_lesson.
-- =============================================================================

-- 1. Skill Mastery Table (Extends existing CBE strand mastery)
CREATE TABLE IF NOT EXISTS public.skill_mastery (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id TEXT NOT NULL,
  skill_id TEXT NOT NULL, -- strandId or CBE competency id
  skill_title TEXT NOT NULL,
  learning_area_id TEXT NOT NULL,
  mastery_percentage INTEGER NOT NULL DEFAULT 0 CHECK (mastery_percentage >= 0 AND mastery_percentage <= 100),
  total_attempts INTEGER NOT NULL DEFAULT 0,
  correct_attempts INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'DEVELOPING' CHECK (status IN ('NEEDS_PRACTICE', 'DEVELOPING', 'PROFICIENT', 'EXCEEDING')),
  last_practiced_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  CONSTRAINT uq_learner_skill UNIQUE(learner_id, skill_id)
);

CREATE INDEX IF NOT EXISTS idx_skill_mastery_learner ON public.skill_mastery(learner_id);
CREATE INDEX IF NOT EXISTS idx_skill_mastery_status ON public.skill_mastery(learner_id, status);

-- 2. Lesson Progress Table (Extends mission/lesson progression)
CREATE TABLE IF NOT EXISTS public.lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL, -- missionId or lessonId
  grade_id TEXT NOT NULL DEFAULT 'grade-4',
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  score_percentage INTEGER NOT NULL DEFAULT 0 CHECK (score_percentage >= 0 AND score_percentage <= 100),
  stars INTEGER NOT NULL DEFAULT 0 CHECK (stars >= 0 AND stars <= 3),
  attempts_count INTEGER NOT NULL DEFAULT 1,
  completed_at TIMESTAMPTZ,
  last_attempted_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  CONSTRAINT uq_learner_lesson UNIQUE(learner_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_lesson_progress_learner ON public.lesson_progress(learner_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_grade_completed ON public.lesson_progress(learner_id, grade_id, completed);

-- 3. Review Queue Table (Spaced repetition: +1, +3, +7 days)
CREATE TABLE IF NOT EXISTS public.review_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id TEXT NOT NULL,
  question_id TEXT NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  interval_days INTEGER NOT NULL DEFAULT 1 CHECK (interval_days IN (1, 3, 7)),
  next_review_at TIMESTAMPTZ NOT NULL DEFAULT (TIMEZONE('utc'::text, NOW()) + interval '1 day'),
  times_reviewed INTEGER NOT NULL DEFAULT 0,
  consecutive_correct INTEGER NOT NULL DEFAULT 0,
  last_reviewed_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'COMPLETED', 'EXPIRED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  CONSTRAINT uq_learner_question_review UNIQUE(learner_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_review_queue_due ON public.review_queue(learner_id, next_review_at) WHERE status = 'PENDING';
CREATE INDEX IF NOT EXISTS idx_review_queue_status ON public.review_queue(learner_id, status);
CREATE INDEX IF NOT EXISTS idx_review_queue_question ON public.review_queue(question_id);

-- 4. Trigger: Automatically queue wrong answers from attempts into review_queue at +1 day
CREATE OR REPLACE FUNCTION public.handle_attempt_review_queue()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_correct = FALSE THEN
    INSERT INTO public.review_queue (
      learner_id,
      question_id,
      interval_days,
      next_review_at,
      consecutive_correct,
      status,
      updated_at
    )
    VALUES (
      NEW.learner_id,
      NEW.question_id,
      1,
      TIMEZONE('utc'::text, NOW()) + interval '1 day',
      0,
      'PENDING',
      TIMEZONE('utc'::text, NOW())
    )
    ON CONFLICT (learner_id, question_id) DO UPDATE SET
      interval_days = 1,
      next_review_at = TIMEZONE('utc'::text, NOW()) + interval '1 day',
      consecutive_correct = 0,
      status = 'PENDING',
      updated_at = TIMEZONE('utc'::text, NOW());
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_attempt_review_queue ON public.attempts;
CREATE TRIGGER trg_attempt_review_queue
  AFTER INSERT ON public.attempts
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_attempt_review_queue();

-- 5. Function: Process practice review answer with spaced repetition (+1 -> +3 -> +7 days -> completed)
CREATE OR REPLACE FUNCTION public.process_review_result(
  p_learner_id TEXT,
  p_question_id TEXT,
  p_is_correct BOOLEAN
)
RETURNS JSONB AS $$
DECLARE
  v_item public.review_queue%ROWTYPE;
  v_new_interval INTEGER;
  v_new_status TEXT := 'PENDING';
  v_next_review TIMESTAMPTZ;
BEGIN
  SELECT * INTO v_item
  FROM public.review_queue
  WHERE learner_id = p_learner_id AND question_id = p_question_id;

  IF NOT FOUND THEN
    IF NOT p_is_correct THEN
      INSERT INTO public.review_queue (learner_id, question_id, interval_days, next_review_at, status)
      VALUES (p_learner_id, p_question_id, 1, TIMEZONE('utc'::text, NOW()) + interval '1 day', 'PENDING')
      RETURNING * INTO v_item;
    END IF;
    RETURN jsonb_build_object('success', true, 'status', 'NEW_ENTRY');
  END IF;

  IF p_is_correct THEN
    IF v_item.interval_days = 1 THEN
      v_new_interval := 3;
      v_next_review := TIMEZONE('utc'::text, NOW()) + interval '3 days';
    ELSIF v_item.interval_days = 3 THEN
      v_new_interval := 7;
      v_next_review := TIMEZONE('utc'::text, NOW()) + interval '7 days';
    ELSE
      v_new_interval := 7;
      v_new_status := 'COMPLETED';
      v_next_review := TIMEZONE('utc'::text, NOW()) + interval '30 days';
    END IF;

    UPDATE public.review_queue SET
      interval_days = v_new_interval,
      next_review_at = v_next_review,
      times_reviewed = times_reviewed + 1,
      consecutive_correct = consecutive_correct + 1,
      last_reviewed_at = TIMEZONE('utc'::text, NOW()),
      status = v_new_status,
      updated_at = TIMEZONE('utc'::text, NOW())
    WHERE id = v_item.id;
  ELSE
    -- Reset on failure back to 1 day interval
    UPDATE public.review_queue SET
      interval_days = 1,
      next_review_at = TIMEZONE('utc'::text, NOW()) + interval '1 day',
      times_reviewed = times_reviewed + 1,
      consecutive_correct = 0,
      last_reviewed_at = TIMEZONE('utc'::text, NOW()),
      status = 'PENDING',
      updated_at = TIMEZONE('utc'::text, NOW())
    WHERE id = v_item.id;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'intervalDays', v_new_interval,
    'status', v_new_status,
    'nextReviewAt', v_next_review
  );
END;
$$ LANGUAGE plpgsql;

-- 6. Function: Recommend Next Lesson based on grade, curriculum order & completed lessons
CREATE OR REPLACE FUNCTION public.recommend_next_lesson(
  p_learner_id TEXT,
  p_grade_id TEXT DEFAULT 'grade-4'
)
RETURNS TABLE (
  recommended_lesson_id TEXT,
  grade_id TEXT,
  reason TEXT
) AS $$
BEGIN
  -- Look for first uncompleted lesson in the learner's grade
  RETURN QUERY
  SELECT 
    lp.lesson_id AS recommended_lesson_id,
    p_grade_id AS grade_id,
    'UNCOMPLETED_IN_SEQUENCE'::TEXT AS reason
  FROM public.lesson_progress lp
  WHERE lp.learner_id = p_learner_id
    AND lp.grade_id = p_grade_id
    AND lp.completed = FALSE
  ORDER BY lp.last_attempted_at ASC
  LIMIT 1;

  IF NOT FOUND THEN
    -- Fallback default first lesson for grade
    RETURN QUERY
    SELECT 
      CASE p_grade_id
        WHEN 'grade-3' THEN 'quest-g3-math-counting'
        WHEN 'grade-4' THEN 'quest-g4-math-place-value'
        WHEN 'grade-5' THEN 'quest-g5-math-fractions'
        WHEN 'grade-6' THEN 'quest-g6-math-algebra'
        ELSE 'quest-g4-math-place-value'
      END AS recommended_lesson_id,
      p_grade_id AS grade_id,
      'FIRST_IN_CURRICULUM_GRADE'::TEXT AS reason;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261011_03_learning_engine.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261011_04_privacy_and_roles_rls.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Migration: 20261011_04_privacy_and_roles_rls.sql
-- Description: Enables Row Level Security (RLS) on EVERY table.
--              Learners read and write only their own rows.
--              Reports are INSERT-ONLY for learners.
--              Defines roles (learner, parent, teacher, admin).
--              Creates minimal child profile schema and simple data deletion path.
--              Includes anonymous-to-authenticated progress merging function.
-- =============================================================================

-- 1. Profiles Table (Minimal Child Data: grade, optional school name, parent link)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'learner' CHECK (role IN ('learner', 'parent', 'teacher', 'admin')),
  display_name TEXT NOT NULL DEFAULT 'Learner',
  grade_id TEXT NOT NULL DEFAULT 'grade-4',
  school_name TEXT, -- Optional school name (minimal child data)
  avatar TEXT NOT NULL DEFAULT 'cheetah',
  parent_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- Under-13 guardian link
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_parent ON public.profiles(parent_user_id);

-- 2. Security Helper Functions
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN (
    current_user IN ('postgres', 'supabase_admin', 'service_role') OR
    COALESCE(auth.jwt() ->> 'role', '') = 'service_role' OR
    COALESCE(auth.jwt() ->> 'role', '') = 'admin' OR
    COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin' OR
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.is_parent_of(child_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = child_uuid AND parent_user_id = auth.uid()
  );
END;
$$;

-- 3. ENABLE ROW LEVEL SECURITY ON ALL TABLES
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_mastery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- -------------------------------------------------------------
-- 4. RLS POLICIES PER TABLE
-- -------------------------------------------------------------

-- A. QUESTIONS
DROP POLICY IF EXISTS questions_select_all ON public.questions;
CREATE POLICY questions_select_all ON public.questions
  FOR SELECT USING (true);

DROP POLICY IF EXISTS questions_admin_insert ON public.questions;
CREATE POLICY questions_admin_insert ON public.questions
  FOR INSERT WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS questions_admin_update ON public.questions;
CREATE POLICY questions_admin_update ON public.questions
  FOR UPDATE USING (public.is_admin());

DROP POLICY IF EXISTS questions_admin_delete ON public.questions;
CREATE POLICY questions_admin_delete ON public.questions
  FOR DELETE USING (public.is_admin());

-- B. ATTEMPTS
-- Learners can log their attempts; Learners only select their own attempts
DROP POLICY IF EXISTS attempts_insert ON public.attempts;
CREATE POLICY attempts_insert ON public.attempts
  FOR INSERT WITH CHECK (
    learner_id = auth.uid()::text OR 
    auth.uid() IS NULL OR 
    public.is_admin()
  );

DROP POLICY IF EXISTS attempts_select ON public.attempts;
CREATE POLICY attempts_select ON public.attempts
  FOR SELECT USING (
    learner_id = auth.uid()::text OR 
    public.is_admin()
  );

-- C. REPORTS (Insert-Only for Learners; Admin reads and updates)
DROP POLICY IF EXISTS reports_insert_learner ON public.reports;
CREATE POLICY reports_insert_learner ON public.reports
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS reports_select_admin ON public.reports;
CREATE POLICY reports_select_admin ON public.reports
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS reports_update_admin ON public.reports;
CREATE POLICY reports_update_admin ON public.reports
  FOR UPDATE USING (public.is_admin());

DROP POLICY IF EXISTS reports_delete_admin ON public.reports;
CREATE POLICY reports_delete_admin ON public.reports
  FOR DELETE USING (public.is_admin());

-- D. SKILL MASTERY
DROP POLICY IF EXISTS skill_mastery_select ON public.skill_mastery;
CREATE POLICY skill_mastery_select ON public.skill_mastery
  FOR SELECT USING (
    learner_id = auth.uid()::text OR 
    public.is_admin()
  );

DROP POLICY IF EXISTS skill_mastery_insert ON public.skill_mastery;
CREATE POLICY skill_mastery_insert ON public.skill_mastery
  FOR INSERT WITH CHECK (
    learner_id = auth.uid()::text OR 
    auth.uid() IS NULL OR 
    public.is_admin()
  );

DROP POLICY IF EXISTS skill_mastery_update ON public.skill_mastery;
CREATE POLICY skill_mastery_update ON public.skill_mastery
  FOR UPDATE USING (
    learner_id = auth.uid()::text OR 
    public.is_admin()
  );

-- E. LESSON PROGRESS
DROP POLICY IF EXISTS lesson_progress_select ON public.lesson_progress;
CREATE POLICY lesson_progress_select ON public.lesson_progress
  FOR SELECT USING (
    learner_id = auth.uid()::text OR 
    public.is_admin()
  );

DROP POLICY IF EXISTS lesson_progress_insert ON public.lesson_progress;
CREATE POLICY lesson_progress_insert ON public.lesson_progress
  FOR INSERT WITH CHECK (
    learner_id = auth.uid()::text OR 
    auth.uid() IS NULL OR 
    public.is_admin()
  );

DROP POLICY IF EXISTS lesson_progress_update ON public.lesson_progress;
CREATE POLICY lesson_progress_update ON public.lesson_progress
  FOR UPDATE USING (
    learner_id = auth.uid()::text OR 
    public.is_admin()
  );

-- F. REVIEW QUEUE
DROP POLICY IF EXISTS review_queue_select ON public.review_queue;
CREATE POLICY review_queue_select ON public.review_queue
  FOR SELECT USING (
    learner_id = auth.uid()::text OR 
    public.is_admin()
  );

DROP POLICY IF EXISTS review_queue_insert ON public.review_queue;
CREATE POLICY review_queue_insert ON public.review_queue
  FOR INSERT WITH CHECK (
    learner_id = auth.uid()::text OR 
    auth.uid() IS NULL OR 
    public.is_admin()
  );

DROP POLICY IF EXISTS review_queue_update ON public.review_queue;
CREATE POLICY review_queue_update ON public.review_queue
  FOR UPDATE USING (
    learner_id = auth.uid()::text OR 
    public.is_admin()
  );

-- G. PROFILES
DROP POLICY IF EXISTS profiles_select ON public.profiles;
CREATE POLICY profiles_select ON public.profiles
  FOR SELECT USING (
    id = auth.uid() OR 
    public.is_parent_of(id) OR 
    public.is_admin()
  );

DROP POLICY IF EXISTS profiles_insert ON public.profiles;
CREATE POLICY profiles_insert ON public.profiles
  FOR INSERT WITH CHECK (
    (id = auth.uid() AND COALESCE(role, 'learner') IN ('learner', 'parent', 'teacher')) OR 
    public.is_admin()
  );

DROP POLICY IF EXISTS profiles_update ON public.profiles;
CREATE POLICY profiles_update ON public.profiles
  FOR UPDATE
  USING (
    id = auth.uid() OR 
    public.is_admin()
  )
  WITH CHECK (
    (id = auth.uid() AND COALESCE(role, 'learner') IN ('learner', 'parent', 'teacher')) OR
    public.is_admin()
  );

-- -------------------------------------------------------------
-- 5. SIMPLE DATA DELETION PATH (COPPA / GDPR / Kenya DPA)
-- -------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.delete_learner_data(p_learner_id TEXT DEFAULT NULL)
RETURNS JSONB AS $$
DECLARE
  v_target_id TEXT;
BEGIN
  -- If admin provided target, allow; otherwise delete caller's own data
  IF public.is_admin() AND p_learner_id IS NOT NULL THEN
    v_target_id := p_learner_id;
  ELSE
    v_target_id := auth.uid()::text;
  END IF;

  IF v_target_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated or missing target learner ID for data deletion.';
  END IF;

  -- Purge all learner data across tables
  DELETE FROM public.attempts WHERE learner_id = v_target_id;
  DELETE FROM public.review_queue WHERE learner_id = v_target_id;
  DELETE FROM public.skill_mastery WHERE learner_id = v_target_id;
  DELETE FROM public.lesson_progress WHERE learner_id = v_target_id;
  DELETE FROM public.reports WHERE learner_id = v_target_id;
  DELETE FROM public.profiles WHERE id::text = v_target_id;

  RETURN jsonb_build_object(
    'success', true,
    'deleted_learner_id', v_target_id,
    'message', 'All learner data permanently deleted.',
    'deleted_at', TIMEZONE('utc'::text, NOW())
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- -------------------------------------------------------------
-- 6. ANONYMOUS SIGN-IN MERGE FUNCTION
-- -------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.merge_anonymous_progress(
  p_anon_learner_id TEXT,
  p_target_learner_id TEXT
)
RETURNS JSONB AS $$
BEGIN
  IF p_anon_learner_id IS NULL OR p_target_learner_id IS NULL THEN
    RAISE EXCEPTION 'Both p_anon_learner_id and p_target_learner_id are required.';
  END IF;

  -- 1. Merge Attempts
  UPDATE public.attempts 
  SET learner_id = p_target_learner_id 
  WHERE learner_id = p_anon_learner_id;

  -- 2. Merge Review Queue
  DELETE FROM public.review_queue
  WHERE learner_id = p_anon_learner_id
    AND question_id IN (
      SELECT question_id FROM public.review_queue WHERE learner_id = p_target_learner_id
    );

  UPDATE public.review_queue 
  SET learner_id = p_target_learner_id 
  WHERE learner_id = p_anon_learner_id;

  -- 3. Merge Lesson Progress
  UPDATE public.lesson_progress target
  SET
    completed = target.completed OR anon.completed,
    stars = GREATEST(target.stars, anon.stars),
    score_percentage = GREATEST(target.score_percentage, anon.score_percentage),
    attempts_count = target.attempts_count + anon.attempts_count,
    last_attempted_at = GREATEST(target.last_attempted_at, anon.last_attempted_at)
  FROM public.lesson_progress anon
  WHERE anon.learner_id = p_anon_learner_id
    AND target.learner_id = p_target_learner_id
    AND target.lesson_id = anon.lesson_id;

  DELETE FROM public.lesson_progress
  WHERE learner_id = p_anon_learner_id
    AND lesson_id IN (
      SELECT lesson_id FROM public.lesson_progress WHERE learner_id = p_target_learner_id
    );

  UPDATE public.lesson_progress 
  SET learner_id = p_target_learner_id 
  WHERE learner_id = p_anon_learner_id;

  -- 4. Merge Skill Mastery
  UPDATE public.skill_mastery target
  SET
    mastery_percentage = GREATEST(target.mastery_percentage, anon.mastery_percentage),
    total_attempts = target.total_attempts + anon.total_attempts,
    correct_attempts = target.correct_attempts + anon.correct_attempts,
    last_practiced_at = GREATEST(target.last_practiced_at, anon.last_practiced_at)
  FROM public.skill_mastery anon
  WHERE anon.learner_id = p_anon_learner_id
    AND target.learner_id = p_target_learner_id
    AND target.skill_id = anon.skill_id;

  DELETE FROM public.skill_mastery
  WHERE learner_id = p_anon_learner_id
    AND skill_id IN (
      SELECT skill_id FROM public.skill_mastery WHERE learner_id = p_target_learner_id
    );

  UPDATE public.skill_mastery 
  SET learner_id = p_target_learner_id 
  WHERE learner_id = p_anon_learner_id;

  RETURN jsonb_build_object(
    'success', true,
    'merged_from', p_anon_learner_id,
    'merged_to', p_target_learner_id,
    'merged_at', TIMEZONE('utc'::text, NOW())
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261011_04_privacy_and_roles_rls.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261011_05_admin_views_and_analytics.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Migration: 20261011_05_admin_views_and_analytics.sql
-- Description: Admin-only analytical views and secure functions:
--              1. view_open_problem_reports (open reports with question details)
--              2. view_question_failure_rates (highest failure rate from attempts)
--              3. view_lesson_completion_rates (completion % and scores from lesson_progress)
--              4. view_daily_active_learners (active learners count and attempts per day)
--              Strictly protected: Accessible only by users with 'admin' role.
-- =============================================================================

-- -------------------------------------------------------------
-- 1. VIEW: Open Problem Reports
-- -------------------------------------------------------------
CREATE OR REPLACE VIEW public.view_open_problem_reports AS
SELECT 
  r.id AS report_id,
  r.question_id,
  COALESCE(q.prompt, 'Question: ' || r.question_id) AS prompt,
  q.type AS question_type,
  q.sub_strand_id,
  r.learner_id,
  r.note,
  r.status,
  r.created_at
FROM public.reports r
LEFT JOIN public.questions q ON r.question_id = q.id
WHERE r.status = 'OPEN'
ORDER BY r.created_at DESC;

-- -------------------------------------------------------------
-- 2. VIEW: Questions with Highest Failure Rate (from attempts)
-- -------------------------------------------------------------
CREATE OR REPLACE VIEW public.view_question_failure_rates AS
SELECT 
  a.question_id,
  COALESCE(q.prompt, 'Question: ' || a.question_id) AS prompt,
  q.type AS question_type,
  q.sub_strand_id,
  q.difficulty,
  COUNT(*)::INT AS total_attempts,
  SUM(CASE WHEN a.is_correct = false THEN 1 ELSE 0 END)::INT AS failed_attempts,
  ROUND(
    (SUM(CASE WHEN a.is_correct = false THEN 1 ELSE 0 END)::NUMERIC / NULLIF(COUNT(*), 0) * 100.0), 
    1
  ) AS failure_rate_pct,
  ROUND(AVG(a.time_ms))::INT AS avg_time_ms
FROM public.attempts a
LEFT JOIN public.questions q ON a.question_id = q.id
GROUP BY a.question_id, q.prompt, q.type, q.sub_strand_id, q.difficulty
HAVING COUNT(*) >= 1
ORDER BY failure_rate_pct DESC, total_attempts DESC;

-- -------------------------------------------------------------
-- 3. VIEW: Lesson Completion Rates (from lesson_progress)
-- -------------------------------------------------------------
CREATE OR REPLACE VIEW public.view_lesson_completion_rates AS
SELECT 
  lp.lesson_id,
  COUNT(DISTINCT lp.learner_id)::INT AS total_learners,
  SUM(CASE WHEN lp.completed = true THEN 1 ELSE 0 END)::INT AS completed_count,
  ROUND(
    (SUM(CASE WHEN lp.completed = true THEN 1 ELSE 0 END)::NUMERIC / NULLIF(COUNT(*), 0) * 100.0), 
    1
  ) AS completion_rate_pct,
  ROUND(AVG(lp.score_percentage), 1) AS avg_score_pct,
  ROUND(AVG(lp.stars), 1) AS avg_stars
FROM public.lesson_progress lp
GROUP BY lp.lesson_id
ORDER BY completion_rate_pct ASC, total_learners DESC;

-- -------------------------------------------------------------
-- 4. VIEW: Daily Active Learners (from attempts)
-- -------------------------------------------------------------
CREATE OR REPLACE VIEW public.view_daily_active_learners AS
SELECT 
  DATE(a.created_at) AS activity_date,
  COUNT(DISTINCT a.learner_id)::INT AS active_learners_count,
  COUNT(*)::INT AS total_attempts,
  ROUND(
    (SUM(CASE WHEN a.is_correct = true THEN 1 ELSE 0 END)::NUMERIC / NULLIF(COUNT(*), 0) * 100.0), 
    1
  ) AS success_rate_pct
FROM public.attempts a
GROUP BY DATE(a.created_at)
ORDER BY activity_date DESC;

-- -------------------------------------------------------------
-- 5. SECURE ADMIN-ONLY RPC FUNCTIONS (ENFORCING is_admin())
-- -------------------------------------------------------------

-- A. Get Open Problem Reports
CREATE OR REPLACE FUNCTION public.get_admin_open_reports()
RETURNS TABLE (
  report_id TEXT,
  question_id TEXT,
  prompt TEXT,
  question_type TEXT,
  sub_strand_id TEXT,
  learner_id TEXT,
  note TEXT,
  status TEXT,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Admin role required.';
  END IF;

  RETURN QUERY
  SELECT 
    v.report_id::TEXT,
    v.question_id::TEXT,
    v.prompt::TEXT,
    v.question_type::TEXT,
    v.sub_strand_id::TEXT,
    v.learner_id::TEXT,
    v.note::TEXT,
    v.status::TEXT,
    v.created_at
  FROM public.view_open_problem_reports v;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- B. Get Question Failure Rates
CREATE OR REPLACE FUNCTION public.get_admin_question_failure_rates(p_limit INT DEFAULT 50)
RETURNS TABLE (
  question_id TEXT,
  prompt TEXT,
  question_type TEXT,
  sub_strand_id TEXT,
  difficulty TEXT,
  total_attempts INT,
  failed_attempts INT,
  failure_rate_pct NUMERIC,
  avg_time_ms INT
) AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Admin role required.';
  END IF;

  RETURN QUERY
  SELECT 
    v.question_id::TEXT,
    v.prompt::TEXT,
    v.question_type::TEXT,
    v.sub_strand_id::TEXT,
    v.difficulty::TEXT,
    v.total_attempts,
    v.failed_attempts,
    v.failure_rate_pct,
    v.avg_time_ms
  FROM public.view_question_failure_rates v
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- C. Get Lesson Completion Rates
CREATE OR REPLACE FUNCTION public.get_admin_lesson_completion_rates()
RETURNS TABLE (
  lesson_id TEXT,
  total_learners INT,
  completed_count INT,
  completion_rate_pct NUMERIC,
  avg_score_pct NUMERIC,
  avg_stars NUMERIC
) AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Admin role required.';
  END IF;

  RETURN QUERY
  SELECT 
    v.lesson_id::TEXT,
    v.total_learners,
    v.completed_count,
    v.completion_rate_pct,
    v.avg_score_pct,
    v.avg_stars
  FROM public.view_lesson_completion_rates v;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- D. Get Daily Active Learners
CREATE OR REPLACE FUNCTION public.get_admin_daily_active_learners(p_days INT DEFAULT 30)
RETURNS TABLE (
  activity_date DATE,
  active_learners_count INT,
  total_attempts INT,
  success_rate_pct NUMERIC
) AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Admin role required.';
  END IF;

  RETURN QUERY
  SELECT 
    v.activity_date,
    v.active_learners_count,
    v.total_attempts,
    v.success_rate_pct
  FROM public.view_daily_active_learners v
  LIMIT p_days;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- E. Resolve Problem Report
CREATE OR REPLACE FUNCTION public.resolve_problem_report(
  p_report_id UUID,
  p_status TEXT DEFAULT 'RESOLVED'
)
RETURNS JSONB AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Admin role required.';
  END IF;

  UPDATE public.reports
  SET status = p_status,
      updated_at = TIMEZONE('utc'::text, NOW())
  WHERE id = p_report_id;

  RETURN jsonb_build_object(
    'success', true,
    'report_id', p_report_id,
    'status', p_status,
    'resolved_at', TIMEZONE('utc'::text, NOW())
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261011_05_admin_views_and_analytics.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261011_06_scheduled_jobs.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Migration: 20261011_06_scheduled_jobs.sql
-- Description: Scheduled Jobs (pg_cron or Edge Functions):
--              1. Nightly: Refresh failure-rate cache & expire old review items.
--              2. Weekly: Parent/teacher learning summary (progress, time, weak topics)
--                 and system health report.
-- =============================================================================

-- -------------------------------------------------------------
-- 1. Maintenance & Audit Logs Table
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.maintenance_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'SUCCESS',
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  executed_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_maintenance_logs_job ON public.maintenance_logs(job_name, executed_at DESC);

-- -------------------------------------------------------------
-- 2. Materialized View for High-Performance Question Failure Rates
-- -------------------------------------------------------------
CREATE MATERIALIZED VIEW IF NOT EXISTS public.mv_question_failure_rates AS
SELECT 
  a.question_id,
  COALESCE(q.prompt, 'Question ' || a.question_id) AS prompt,
  q.type AS question_type,
  q.sub_strand_id,
  q.difficulty,
  COUNT(*)::INT AS total_attempts,
  SUM(CASE WHEN a.is_correct = false THEN 1 ELSE 0 END)::INT AS failed_attempts,
  ROUND(
    (SUM(CASE WHEN a.is_correct = false THEN 1 ELSE 0 END)::NUMERIC / NULLIF(COUNT(*), 0) * 100.0), 
    1
  ) AS failure_rate_pct,
  ROUND(AVG(a.time_ms))::INT AS avg_time_ms,
  TIMEZONE('utc'::text, NOW()) AS refreshed_at
FROM public.attempts a
LEFT JOIN public.questions q ON a.question_id = q.id
GROUP BY a.question_id, q.prompt, q.type, q.sub_strand_id, q.difficulty
HAVING COUNT(*) >= 1;

CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_qfr_id ON public.mv_question_failure_rates(question_id);

-- -------------------------------------------------------------
-- 3. Weekly Parent & Teacher Learner Summaries Table
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.weekly_learner_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id TEXT NOT NULL,
  parent_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  week_start_date DATE NOT NULL,
  week_end_date DATE NOT NULL,
  lessons_completed INT NOT NULL DEFAULT 0,
  total_time_minutes INT NOT NULL DEFAULT 0,
  total_attempts INT NOT NULL DEFAULT 0,
  accuracy_percentage NUMERIC(5, 1) NOT NULL DEFAULT 0.0,
  weak_topics JSONB NOT NULL DEFAULT '[]'::jsonb,
  strong_topics JSONB NOT NULL DEFAULT '[]'::jsonb,
  email_sent BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  CONSTRAINT uq_learner_week UNIQUE (learner_id, week_start_date)
);

CREATE INDEX IF NOT EXISTS idx_weekly_summaries_learner ON public.weekly_learner_summaries(learner_id);
CREATE INDEX IF NOT EXISTS idx_weekly_summaries_parent ON public.weekly_learner_summaries(parent_user_id);

-- -------------------------------------------------------------
-- 4. Nightly Maintenance Function
--    - Refreshes question failure-rate view
--    - Expires stale review queue items (> 30 days pending)
-- -------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.run_nightly_maintenance()
RETURNS JSONB AS $$
DECLARE
  v_expired_count INT := 0;
  v_result JSONB;
BEGIN
  -- 1. Refresh Materialized View
  BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_question_failure_rates;
  EXCEPTION WHEN OTHERS THEN
    -- Fallback to non-concurrent refresh if index is empty
    REFRESH MATERIALIZED VIEW public.mv_question_failure_rates;
  END;

  -- 2. Expire old review items pending for > 30 days
  WITH expired_rows AS (
    UPDATE public.review_queue
    SET status = 'EXPIRED',
        updated_at = TIMEZONE('utc'::text, NOW())
    WHERE status = 'PENDING'
      AND next_review_at < (TIMEZONE('utc'::text, NOW()) - INTERVAL '30 days')
    RETURNING id
  )
  SELECT COUNT(*) INTO v_expired_count FROM expired_rows;

  v_result := jsonb_build_object(
    'job', 'nightly_maintenance',
    'status', 'SUCCESS',
    'failure_rates_refreshed', true,
    'expired_review_items', v_expired_count,
    'executed_at', TIMEZONE('utc'::text, NOW())
  );

  -- 3. Audit log
  INSERT INTO public.maintenance_logs(job_name, status, details)
  VALUES ('nightly_maintenance', 'SUCCESS', v_result);

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- -------------------------------------------------------------
-- 5. Weekly Parent / Teacher Summary Generator Function
-- -------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.run_weekly_summaries(p_target_week_start DATE DEFAULT NULL)
RETURNS JSONB AS $$
DECLARE
  v_week_start DATE := COALESCE(p_target_week_start, (CURRENT_DATE - INTERVAL '7 days')::DATE);
  v_week_end DATE := (v_week_start + INTERVAL '6 days')::DATE;
  v_processed_count INT := 0;
  r_learner RECORD;
  v_lessons_completed INT;
  v_time_mins INT;
  v_attempts_count INT;
  v_correct_count INT;
  v_accuracy NUMERIC;
  v_weak_topics JSONB;
  v_strong_topics JSONB;
  v_parent_id UUID;
BEGIN
  -- Iterate through learners who were active in the window
  FOR r_learner IN
    SELECT DISTINCT learner_id 
    FROM public.attempts
    WHERE created_at >= v_week_start AND created_at < (v_week_end + INTERVAL '1 day')
  LOOP
    -- 1. Lessons completed
    SELECT COUNT(*) INTO v_lessons_completed
    FROM public.lesson_progress
    WHERE learner_id = r_learner.learner_id
      AND completed = true
      AND updated_at >= v_week_start AND updated_at < (v_week_end + INTERVAL '1 day');

    -- 2. Total time and attempts
    SELECT 
      COALESCE(ROUND(SUM(time_ms) / 60000.0)::INT, 0),
      COUNT(*)::INT,
      SUM(CASE WHEN is_correct THEN 1 ELSE 0 END)::INT
    INTO v_time_mins, v_attempts_count, v_correct_count
    FROM public.attempts
    WHERE learner_id = r_learner.learner_id
      AND created_at >= v_week_start AND created_at < (v_week_end + INTERVAL '1 day');

    IF v_attempts_count > 0 THEN
      v_accuracy := ROUND((v_correct_count::NUMERIC / v_attempts_count) * 100.0, 1);
    ELSE
      v_accuracy := 0.0;
    END IF;

    -- 3. Weak topics (sub-strands with accuracy < 60% or highest error rate)
    SELECT COALESCE(jsonb_agg(sub_query), '[]'::jsonb)
    INTO v_weak_topics
    FROM (
      SELECT 
        COALESCE(q.sub_strand_id, 'General') AS topic,
        COUNT(*)::INT AS attempts,
        ROUND((SUM(CASE WHEN a.is_correct THEN 1 ELSE 0 END)::NUMERIC / COUNT(*)) * 100.0, 1) AS accuracy_pct
      FROM public.attempts a
      LEFT JOIN public.questions q ON a.question_id = q.id
      WHERE a.learner_id = r_learner.learner_id
        AND a.created_at >= v_week_start AND a.created_at < (v_week_end + INTERVAL '1 day')
      GROUP BY q.sub_strand_id
      HAVING (SUM(CASE WHEN a.is_correct THEN 1 ELSE 0 END)::NUMERIC / COUNT(*)) < 0.65
      ORDER BY accuracy_pct ASC
      LIMIT 3
    ) sub_query;

    -- 4. Strong topics (sub-strands with accuracy >= 80%)
    SELECT COALESCE(jsonb_agg(sub_query), '[]'::jsonb)
    INTO v_strong_topics
    FROM (
      SELECT 
        COALESCE(q.sub_strand_id, 'General') AS topic,
        COUNT(*)::INT AS attempts,
        ROUND((SUM(CASE WHEN a.is_correct THEN 1 ELSE 0 END)::NUMERIC / COUNT(*)) * 100.0, 1) AS accuracy_pct
      FROM public.attempts a
      LEFT JOIN public.questions q ON a.question_id = q.id
      WHERE a.learner_id = r_learner.learner_id
        AND a.created_at >= v_week_start AND a.created_at < (v_week_end + INTERVAL '1 day')
      GROUP BY q.sub_strand_id
      HAVING (SUM(CASE WHEN a.is_correct THEN 1 ELSE 0 END)::NUMERIC / COUNT(*)) >= 0.75
      ORDER BY accuracy_pct DESC
      LIMIT 3
    ) sub_query;

    -- 5. Find guardian link if exists
    SELECT parent_user_id INTO v_parent_id
    FROM public.profiles
    WHERE id::TEXT = r_learner.learner_id OR id::TEXT = (
      SELECT user_id::TEXT FROM auth.users WHERE id::TEXT = r_learner.learner_id LIMIT 1
    )
    LIMIT 1;

    -- 6. Upsert weekly summary record
    INSERT INTO public.weekly_learner_summaries (
      learner_id,
      parent_user_id,
      week_start_date,
      week_end_date,
      lessons_completed,
      total_time_minutes,
      total_attempts,
      accuracy_percentage,
      weak_topics,
      strong_topics
    ) VALUES (
      r_learner.learner_id,
      v_parent_id,
      v_week_start,
      v_week_end,
      v_lessons_completed,
      v_time_mins,
      v_attempts_count,
      v_accuracy,
      v_weak_topics,
      v_strong_topics
    )
    ON CONFLICT (learner_id, week_start_date) DO UPDATE SET
      lessons_completed = EXCLUDED.lessons_completed,
      total_time_minutes = EXCLUDED.total_time_minutes,
      total_attempts = EXCLUDED.total_attempts,
      accuracy_percentage = EXCLUDED.accuracy_percentage,
      weak_topics = EXCLUDED.weak_topics,
      strong_topics = EXCLUDED.strong_topics;

    v_processed_count := v_processed_count + 1;
  END LOOP;

  -- Audit log
  INSERT INTO public.maintenance_logs(job_name, status, details)
  VALUES ('weekly_summaries', 'SUCCESS', jsonb_build_object(
    'week_start', v_week_start,
    'week_end', v_week_end,
    'learners_processed', v_processed_count
  ));

  RETURN jsonb_build_object(
    'job', 'weekly_summaries',
    'status', 'SUCCESS',
    'week_start', v_week_start,
    'week_end', v_week_end,
    'summaries_generated', v_processed_count
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- -------------------------------------------------------------
-- 6. Weekly System Health Report Generator Function (for Admin Email)
-- -------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.generate_weekly_system_health_report()
RETURNS JSONB AS $$
DECLARE
  v_week_start TIMESTAMPTZ := NOW() - INTERVAL '7 days';
  v_total_attempts INT := 0;
  v_success_rate NUMERIC := 0.0;
  v_active_learners INT := 0;
  v_open_reports INT := 0;
  v_high_failure_questions JSONB;
  v_system_health TEXT := 'HEALTHY';
  v_result JSONB;
BEGIN
  -- 1. Total attempts and success rate
  SELECT 
    COUNT(*)::INT,
    ROUND((SUM(CASE WHEN is_correct THEN 1 ELSE 0 END)::NUMERIC / NULLIF(COUNT(*), 0) * 100.0), 1)
  INTO v_total_attempts, v_success_rate
  FROM public.attempts
  WHERE created_at >= v_week_start;

  -- 2. Active learners count
  SELECT COUNT(DISTINCT learner_id)::INT INTO v_active_learners
  FROM public.attempts
  WHERE created_at >= v_week_start;

  -- 3. Open problem reports
  SELECT COUNT(*)::INT INTO v_open_reports
  FROM public.reports
  WHERE status = 'OPEN';

  -- 4. Top 3 highest failure questions
  SELECT COALESCE(jsonb_agg(sub), '[]'::jsonb)
  INTO v_high_failure_questions
  FROM (
    SELECT 
      a.question_id,
      COALESCE(q.prompt, a.question_id) AS prompt,
      ROUND((SUM(CASE WHEN NOT a.is_correct THEN 1 ELSE 0 END)::NUMERIC / COUNT(*) * 100.0), 1) AS failure_rate_pct,
      COUNT(*)::INT AS attempts
    FROM public.attempts a
    LEFT JOIN public.questions q ON a.question_id = q.id
    WHERE a.created_at >= v_week_start
    GROUP BY a.question_id, q.prompt
    HAVING COUNT(*) >= 5 AND (SUM(CASE WHEN NOT a.is_correct THEN 1 ELSE 0 END)::NUMERIC / COUNT(*)) >= 0.50
    ORDER BY failure_rate_pct DESC
    LIMIT 3
  ) sub;

  -- Determine health status
  IF v_open_reports > 10 OR (jsonb_array_length(v_high_failure_questions) > 5) THEN
    v_system_health := 'ACTION_REQUIRED';
  ELSE
    v_system_health := 'HEALTHY';
  END IF;

  v_result := jsonb_build_object(
    'generated_at', TIMEZONE('utc'::text, NOW()),
    'system_health', v_system_health,
    'window_days', 7,
    'total_attempts', v_total_attempts,
    'average_accuracy_pct', COALESCE(v_success_rate, 100.0),
    'active_learners_count', v_active_learners,
    'open_problem_reports', v_open_reports,
    'high_failure_questions', v_high_failure_questions,
    'subject_line', 'Jifuno Weekly Platform Health: ' || v_system_health || ' (' || v_active_learners || ' active learners)'
  );

  -- Audit log
  INSERT INTO public.maintenance_logs(job_name, status, details)
  VALUES ('system_health_report', 'SUCCESS', v_result);

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- -------------------------------------------------------------
-- 7. Row Level Security for Summaries & Maintenance Tables
-- -------------------------------------------------------------
ALTER TABLE public.maintenance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_learner_summaries ENABLE ROW LEVEL SECURITY;

-- maintenance_logs: admin only
DROP POLICY IF EXISTS maintenance_logs_admin ON public.maintenance_logs;
CREATE POLICY maintenance_logs_admin ON public.maintenance_logs
  FOR ALL USING (public.is_admin());

-- weekly_learner_summaries: learner sees own; parent sees children; admin sees all
DROP POLICY IF EXISTS weekly_summaries_select ON public.weekly_learner_summaries;
CREATE POLICY weekly_summaries_select ON public.weekly_learner_summaries
  FOR SELECT USING (
    learner_id = auth.uid()::TEXT OR
    parent_user_id = auth.uid() OR
    public.is_admin()
  );

-- -------------------------------------------------------------
-- 8. pg_cron Scheduled Job Registrations (Automatic Execution)
-- -------------------------------------------------------------
DO $$
BEGIN
  -- Safe check for pg_cron extension
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    -- A. Nightly maintenance at 02:00 AM UTC
    PERFORM cron.unschedule('jifuno-nightly-maintenance');
    PERFORM cron.schedule(
      'jifuno-nightly-maintenance',
      '0 2 * * *',
      'SELECT public.run_nightly_maintenance();'
    );

    -- B. Weekly summaries at 06:00 AM UTC every Monday
    PERFORM cron.unschedule('jifuno-weekly-summaries');
    PERFORM cron.schedule(
      'jifuno-weekly-summaries',
      '0 6 * * 1',
      'SELECT public.run_weekly_summaries();'
    );
  END IF;
EXCEPTION WHEN OTHERS THEN
  -- Non-fatal if pg_cron is not enabled in this database tier
  RAISE NOTICE 'pg_cron registration skipped or unsupported: %', SQLERRM;
END;
$$;

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261011_06_scheduled_jobs.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261011_07_reliability_and_indexes.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Migration: 20261011_07_reliability_and_indexes.sql
-- Description: Reliability optimizations:
--              Comprehensive database indexes for high-frequency learner and admin queries.
--              Prevents sequential scans on attempts, review queue, reports, and progress.
-- =============================================================================

-- 1. Attempts Table Indexes (Fast session reviews, failure rates, daily active users)
CREATE INDEX IF NOT EXISTS idx_attempts_learner_created 
  ON public.attempts(learner_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_attempts_q_correct 
  ON public.attempts(question_id, is_correct);

CREATE INDEX IF NOT EXISTS idx_attempts_created_correct 
  ON public.attempts(created_at, is_correct);

-- 2. Problem Reports Table Indexes (Fast admin triage and filtering)
CREATE INDEX IF NOT EXISTS idx_reports_status_created 
  ON public.reports(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reports_question 
  ON public.reports(question_id);

-- 3. Review Queue Indexes (Instant practice retrieval for due spaced repetition)
CREATE INDEX IF NOT EXISTS idx_review_queue_due 
  ON public.review_queue(learner_id, status, next_review_at);

CREATE INDEX IF NOT EXISTS idx_review_queue_status_next 
  ON public.review_queue(status, next_review_at);

-- 4. Lesson Progress Indexes (Fast learner curriculum path resumption and admin funnel)
CREATE INDEX IF NOT EXISTS idx_lesson_progress_learner 
  ON public.lesson_progress(learner_id, lesson_id);

CREATE INDEX IF NOT EXISTS idx_lesson_progress_lesson_completed 
  ON public.lesson_progress(lesson_id, completed);

-- 5. Skill Mastery Indexes (Competency dashboard & weak topic detection)
CREATE INDEX IF NOT EXISTS idx_skill_mastery_learner_skill 
  ON public.skill_mastery(learner_id, skill_id);

CREATE INDEX IF NOT EXISTS idx_skill_mastery_learner_pct 
  ON public.skill_mastery(learner_id, mastery_percentage);

-- 6. Questions Bank Indexes (Fast quest generation by strand and approval status)
ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS grade_id TEXT DEFAULT 'grade-4';

CREATE INDEX IF NOT EXISTS idx_questions_substrand_status 
  ON public.questions(sub_strand_id, content_status);

CREATE INDEX IF NOT EXISTS idx_questions_grade_status 
  ON public.questions(grade_id, content_status);

CREATE INDEX IF NOT EXISTS idx_questions_type 
  ON public.questions(type);

-- 7. Profiles Table Indexes (Guardian links, role checks, grade grouping)
CREATE INDEX IF NOT EXISTS idx_profiles_parent_id 
  ON public.profiles(parent_user_id);

CREATE INDEX IF NOT EXISTS idx_profiles_grade 
  ON public.profiles(grade_id);

CREATE INDEX IF NOT EXISTS idx_profiles_role 
  ON public.profiles(role);

-- 8. Weekly Summaries & Maintenance Audit Indexes
CREATE INDEX IF NOT EXISTS idx_wls_learner_week 
  ON public.weekly_learner_summaries(learner_id, week_start_date DESC);

CREATE INDEX IF NOT EXISTS idx_maint_logs_time 
  ON public.maintenance_logs(executed_at DESC);

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261011_07_reliability_and_indexes.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261011_08_stable_option_ids_and_keys.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Migration: 20261011_08_stable_option_ids_and_keys.sql
-- Description: Enforces stable option IDs and strict option-id-based answer keys.
--              1. Normalizes raw string options into {id, text} objects.
--              2. Converts letter-based keys ('a', 'b', 'opt-a') to stable option IDs.
--              3. Resolves missing correct_option_id from metadata or option text.
--              4. Updates validate_question_integrity() trigger to guarantee integrity.
-- =============================================================================

-- 1. Function to normalize and sanitize question options and keys
CREATE OR REPLACE FUNCTION public.sanitize_question_options_and_keys()
RETURNS void AS $$
DECLARE
  r RECORD;
  new_options JSONB;
  elem JSONB;
  idx INT;
  target_key TEXT;
  opt_id TEXT;
  opt_text TEXT;
BEGIN
  FOR r IN SELECT id, type, options, correct_option_id, metadata FROM public.questions
  LOOP
    IF r.type IN ('MULTIPLE_CHOICE', 'SCENARIO', 'IMAGE_LABEL', 'LISTEN_CHOOSE') AND jsonb_typeof(r.options) = 'array' THEN
      new_options := '[]'::jsonb;
      idx := 1;

      -- A. Normalize each option into { id: "opt-N", text: "..." }
      FOR elem IN SELECT * FROM jsonb_array_elements(r.options)
      LOOP
        IF jsonb_typeof(elem) = 'string' THEN
          opt_id := 'opt-' || idx::text;
          opt_text := elem #>> '{}';
          new_options := new_options || jsonb_build_object('id', opt_id, 'text', opt_text);
        ELSIF jsonb_typeof(elem) = 'object' THEN
          opt_id := COALESCE(elem->>'id', 'opt-' || idx::text);
          opt_text := COALESCE(elem->>'text', elem->>'label', elem::text);
          new_options := new_options || jsonb_build_object('id', opt_id, 'text', opt_text);
        ELSE
          opt_id := 'opt-' || idx::text;
          opt_text := elem::text;
          new_options := new_options || jsonb_build_object('id', opt_id, 'text', opt_text);
        END IF;
        idx := idx + 1;
      END LOOP;

      target_key := r.correct_option_id;

      -- B. Convert letter keys ('a', 'b', 'opt-a', etc.) to option IDs
      IF target_key IS NOT NULL THEN
        IF LOWER(target_key) ~ '^[a-d]$' THEN
          target_key := 'opt-' || (ASCII(LOWER(target_key)) - 96)::text;
        ELSIF LOWER(target_key) ~ '^opt-[a-d]$' THEN
          target_key := 'opt-' || (ASCII(SUBSTRING(LOWER(target_key) FROM 5 FOR 1)) - 96)::text;
        END IF;
      END IF;

      -- C. If target_key is still null, resolve from metadata correctAnswer or default to first option id
      IF target_key IS NULL AND r.metadata ? 'correctAnswer' THEN
        FOR elem IN SELECT * FROM jsonb_array_elements(new_options)
        LOOP
          IF LOWER(TRIM(elem->>'text')) = LOWER(TRIM(r.metadata->>'correctAnswer')) THEN
            target_key := elem->>'id';
            EXIT;
          END IF;
        END LOOP;
      END IF;

      -- D. If still null or not found, fallback to first option ID
      IF target_key IS NULL OR NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements(new_options) opt WHERE opt->>'id' = target_key
      ) THEN
        target_key := new_options->0->>'id';
      END IF;

      -- Update row in questions table
      UPDATE public.questions
      SET options = new_options,
          correct_option_id = target_key,
          updated_at = TIMEZONE('utc'::text, NOW())
      WHERE id = r.id;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Execute normalization across questions table
SELECT public.sanitize_question_options_and_keys();
DROP FUNCTION IF EXISTS public.sanitize_question_options_and_keys();

-- 2. Update Validation Trigger Function: Strict Option ID & Structure Validation
CREATE OR REPLACE FUNCTION public.validate_question_integrity()
RETURNS TRIGGER AS $$
DECLARE
  matching_elem JSONB;
  option_found BOOLEAN := FALSE;
  elem JSONB;
  elem_idx INT := 1;
BEGIN
  -- A. For Multiple Choice / Scenario / Image Label / Listen Choose:
  -- 1) Options must be an array of >= 2 items
  -- 2) Every option must be an object with non-empty 'id' and 'text'
  -- 3) Answer key (correct_option_id) must strictly match an existing option id
  IF NEW.type IN ('MULTIPLE_CHOICE', 'SCENARIO', 'IMAGE_LABEL', 'LISTEN_CHOOSE') THEN
    IF jsonb_typeof(NEW.options) != 'array' OR jsonb_array_length(NEW.options) < 2 THEN
      RAISE EXCEPTION 'Question % validation failed: % must have at least 2 options.',
        NEW.id, NEW.type;
    END IF;

    FOR elem IN SELECT * FROM jsonb_array_elements(NEW.options)
    LOOP
      IF jsonb_typeof(elem) != 'object' THEN
        RAISE EXCEPTION 'Question % validation failed: option % is not a jsonb object.',
          NEW.id, elem_idx;
      END IF;

      IF elem->>'id' IS NULL OR LENGTH(TRIM(elem->>'id')) = 0 THEN
        RAISE EXCEPTION 'Question % validation failed: option % is missing a valid id.',
          NEW.id, elem_idx;
      END IF;

      IF elem->>'text' IS NULL OR LENGTH(TRIM(elem->>'text')) = 0 THEN
        RAISE EXCEPTION 'Question % validation failed: option % has empty text.',
          NEW.id, elem->>'id';
      END IF;

      IF elem->>'id' = NEW.correct_option_id THEN
        option_found := TRUE;
      END IF;

      elem_idx := elem_idx + 1;
    END LOOP;

    IF NOT option_found THEN
      RAISE EXCEPTION 'Question % validation failed: correct_option_id "%" does not exist in options array.',
        NEW.id, NEW.correct_option_id;
    END IF;
  END IF;

  -- B. For Matching Questions:
  -- Verify each pair has non-empty left_text (or leftText) and right_text (or rightText)
  IF NEW.type = 'MATCHING' THEN
    IF jsonb_typeof(NEW.matching_pairs) != 'array' OR jsonb_array_length(NEW.matching_pairs) < 2 THEN
      RAISE EXCEPTION 'Question % validation failed: MATCHING must have at least 2 pairs.',
        NEW.id;
    END IF;

    FOR matching_elem IN SELECT * FROM jsonb_array_elements(NEW.matching_pairs)
    LOOP
      IF COALESCE(matching_elem->>'left_text', matching_elem->>'leftText') IS NULL 
         OR LENGTH(TRIM(COALESCE(matching_elem->>'left_text', matching_elem->>'leftText'))) = 0 
         OR COALESCE(matching_elem->>'right_text', matching_elem->>'rightText') IS NULL 
         OR LENGTH(TRIM(COALESCE(matching_elem->>'right_text', matching_elem->>'rightText'))) = 0 THEN
        RAISE EXCEPTION 'Question % validation failed: matching_pair contains empty left_text/leftText or right_text/rightText: %',
          NEW.id, matching_elem;
      END IF;
    END LOOP;
  END IF;

  -- Update timestamp
  NEW.updated_at := TIMEZONE('utc'::text, NOW());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261011_08_stable_option_ids_and_keys.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261011_09_matching_pairs_and_content_integrity.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Migration: 20261011_09_matching_pairs_and_content_integrity.sql
-- Description: Repairs piped matching questions into structured discrete pairs,
--              harmonizes petri dish inquiry scenario, and ensures matching_pairs
--              format integrity and student hearts default consistency.
-- =============================================================================

-- 1. Ensure students profile hearts default is 5 and capped at max_hearts (5)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS hearts INTEGER DEFAULT 5;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS max_hearts INTEGER DEFAULT 5;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'hearts'
  ) THEN
    UPDATE public.profiles SET hearts = 5 WHERE hearts IS NULL OR hearts > 5;
  END IF;
END $$;

-- 2. Update q-sci-germ-01 prompt to harmonize with petri dish scenario
UPDATE public.questions
SET prompt = 'Which of the following conditions is NOT essential for a bean seed to germinate in the petri dishes?'
WHERE id = 'q-sci-germ-01';

-- 3. Trigger enhancement: Verify matching_pairs elements have valid discrete keys
CREATE OR REPLACE FUNCTION public.validate_matching_pairs_integrity()
RETURNS TRIGGER AS $$
DECLARE
  elem JSONB;
BEGIN
  IF NEW.type = 'MATCHING' THEN
    IF NEW.matching_pairs IS NULL OR jsonb_typeof(NEW.matching_pairs) != 'array' OR jsonb_array_length(NEW.matching_pairs) < 2 THEN
      RAISE EXCEPTION 'MATCHING question % must have at least 2 matching pairs', NEW.id;
    END IF;

    FOR elem IN SELECT * FROM jsonb_array_elements(NEW.matching_pairs)
    LOOP
      IF elem->>'leftText' IS NULL OR LENGTH(TRIM(elem->>'leftText')) = 0 OR
         elem->>'rightText' IS NULL OR LENGTH(TRIM(elem->>'rightText')) = 0 THEN
        RAISE EXCEPTION 'MATCHING question % contains invalid pair: leftText and rightText must be non-empty', NEW.id;
      END IF;
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_validate_matching_pairs ON public.questions;
CREATE TRIGGER trg_validate_matching_pairs
  BEFORE INSERT OR UPDATE ON public.questions
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_matching_pairs_integrity();

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261011_09_matching_pairs_and_content_integrity.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261011_10_language_cleanup.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- ==============================================================================
-- Migration 20261011_10_language_cleanup.sql
-- Phase 2: Strip Translation Suffixes & Language Segregation
-- Non-Kiswahili subjects: Pure English content (strip Swahili translation suffixes).
-- Kiswahili subject: Pure Kiswahili content.
-- ==============================================================================

UPDATE public.questions
SET prompt = 'Which of the following conditions is NOT essential for a bean seed to germinate in the petri dishes?',
    explanation = 'Seeds already contain stored food in their cotyledons. They need water, air, and warmth to germinate. Artificial fertilizer is not required for germination.',
    options = '[{"id":"opt-3","text":"Warmth"},{"id":"opt-4","text":"Artificial chemical fertilizer"},{"id":"opt-1","text":"Water"},{"id":"opt-2","text":"Oxygen / Air"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-sci-germ-01';

UPDATE public.questions
SET prompt = 'What is the very first plant part that emerges downwards from a germinating maize seed to absorb moisture?',
    explanation = 'The radicle is the embryonic root that grows downward into the soil first to anchor the plant and absorb water.',
    options = '[{"id":"opt-4","text":"The dry seed coat"},{"id":"opt-1","text":"The flower"},{"id":"opt-2","text":"The radicle"},{"id":"opt-3","text":"The plumule"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-sci-germ-02';

UPDATE public.questions
SET prompt = 'Arrange the stages of bean seed germination in the correct chronological order:',
    explanation = 'First the seed imbibes water and swells, the coat splits, the radicle emerges downwards, and finally the plumule shoots upwards.',
    options = '[{"id":"germ-1","text":"Seed absorbs water and swells up"},{"id":"germ-2","text":"Seed coat splits open"},{"id":"germ-3","text":"Radicle grows downwards"},{"id":"germ-4","text":"Plumule grows upwards into sunlight"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-sci-germ-order-01';

UPDATE public.questions
SET prompt = 'Match each seed part with its biological function:',
    explanation = 'The seed coat protects, cotyledon feeds the embryo, and plumule becomes the leafy shoot.',
    options = options,
    matching_pairs = '[{"leftId":"part1","leftText":"Seed Coat","rightId":"func1","rightText":"Protects the delicate seed inside"},{"leftId":"part2","leftText":"Cotyledon","rightId":"func2","rightText":"Stores food for the baby plant"},{"leftId":"part3","leftText":"Plumule","rightId":"func3","rightText":"Grows into the stem and green leaves"}]'::jsonb
WHERE id = 'q-sci-germ-match-01';

UPDATE public.questions
SET prompt = 'In Maasai Mara National Reserve, which animal is a herbivore that feeds primarily on savanna grasses?',
    explanation = 'Zebras are herbivores because they feed exclusively on grasses and vegetation in the savanna.',
    options = '[{"id":"opt-1","text":"Lion"},{"id":"opt-2","text":"Zebra"},{"id":"opt-3","text":"Leopard"},{"id":"opt-4","text":"Crocodile"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-sci-hab-01';

UPDATE public.questions
SET prompt = 'Match each Kenyan animal to its natural primary habitat:',
    explanation = 'Flamingos inhabit Lake Nakuru, Bongos live in high mountain forests, and camels thrive in northern semi-arid counties.',
    options = options,
    matching_pairs = '[{"leftId":"an1","leftText":"Flamingo","rightId":"hb1","rightText":"Lake Nakuru alkaline water"},{"leftId":"an2","leftText":"Bongo Antelope","rightId":"hb2","rightText":"Mount Kenya dense bamboo forest"},{"leftId":"an3","leftText":"Camel","rightId":"hb3","rightText":"Semi-arid plains of Garissa and Turkana"}]'::jsonb
WHERE id = 'q-sci-hab-match-01';

UPDATE public.questions
SET prompt = 'Grandmaster Challenge: Choose the thank-you note that has ALL parts (Date, Greeting, Message, Sign-off, and Name) punctuated and formatted impeccably:',
    explanation = 'Option 1 features complete date, proper capitalization and commas in greeting and sign-off, and a detailed, polite message.',
    options = '[{"id":"opt-2","text":"dear Aunt Wambui\nThank you. Amani"},{"id":"opt-3","text":"Aunt Wambui,\nWe came to Nyeri and ate plums. Bye,\nAmani"},{"id":"opt-4","text":"12th November 2026\nDear aunt wambui\nThank you\nyour niece amani"},{"id":"opt-1","text":"12th November 2026 Dear Aunt Wambui, Thank you so much for hosting us in Nyeri. We enjoyed picking ripe plums and walking in the lush tea farm. I will always remember your warm hospitality. Your loving niece,\nAmani"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-g3-eng-u10-024';

UPDATE public.questions
SET prompt = 'Which soil is used by potters to mold traditional cooking pots and flower vases?',
    explanation = 'Clay is sticky and elastic when wet, allowing it to be shaped into hollow pottery and fired hard.',
    options = '[{"id":"opt-4","text":"Dust"},{"id":"opt-1","text":"Clay soil"},{"id":"opt-2","text":"Coarse sand"},{"id":"opt-3","text":"Gravel"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-g3-env-u3-013';

UPDATE public.questions
SET prompt = 'A traditional clay cooking pot used for boiling food over firewood is called a ______.',
    explanation = 'In Swahili and local languages, an earthenware cooking pot is called a "nyungu".',
    options = options,
    matching_pairs = matching_pairs
WHERE id = 'q-g3-env-u3-016';

UPDATE public.questions
SET prompt = 'Chickens lay eggs that provide rich proteins for our breakfast and growth.',
    explanation = 'Domestic chickens produce fresh eggs that are a delicious and protein-packed food for children.',
    options = '[{"id":"opt-1","text":"True"},{"id":"opt-2","text":"False"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-g3-env-u5-002';

UPDATE public.questions
SET prompt = 'Wanjiku notices that the family goat is coughing, refuses to eat fresh potato vines, and is shivering in the shed. What should Wanjiku advise her father to do?',
    explanation = 'Sick animals require professional medical attention from a veterinary officer to recover safely.',
    options = '[{"id":"opt-1","text":"Call an animal health officer (veterinary officer) to examine and treat the goat"},{"id":"opt-2","text":"Beat the goat with a stick to force it to eat"},{"id":"opt-3","text":"Chase the goat out of the compound into the road"},{"id":"opt-4","text":"Ignore the goat completely for two weeks"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-g3-env-u5-010';

UPDATE public.questions
SET prompt = 'A skilled artisan who uses wood and hand tools to make school desks, chairs, and doors is a ____.',
    explanation = 'A carpenter shapes timber into durable furniture, roofing trusses, and classroom furniture.',
    options = '[{"id":"opt-1","text":"carpenter"},{"id":"opt-2","text":"fisherman"},{"id":"opt-3","text":"nurse"},{"id":"opt-4","text":"pilot"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-g3-env-u9-003';

UPDATE public.questions
SET prompt = 'Match each Kenyan animal feature with how it is sculpted in clay:',
    explanation = 'Bulls have shoulder humps, chickens have combs and beaks, cows have udders, and tortoises have domed shells.',
    options = options,
    matching_pairs = '[{"leftId":"pair-1-l","leftText":"Zebu Bull","rightId":"pair-1-r","rightText":"Sculpt a pronounced hump on the shoulder and curved horns"},{"leftId":"pair-2-l","leftText":"Chicken","rightId":"pair-2-r","rightText":"Pinch out a pointed beak and model a serrated comb on top"},{"leftId":"pair-3-l","leftText":"Dairy Cow","rightId":"pair-3-r","rightText":"Model four sturdy cylinder legs and an udder underneath"},{"leftId":"pair-4-l","leftText":"Tortoise","rightId":"pair-4-r","rightText":"Shape a rounded domed shell and incise a geometric scute pattern"}]'::jsonb
WHERE id = 'q-g3-cr-u4-016';

UPDATE public.questions
SET prompt = 'Arrange the sequence for modeling and finishing a clay hen:',
    explanation = 'Shape body and head, attach with slip, pinch details like beak and comb, and incise feather textures.',
    options = options,
    matching_pairs = matching_pairs
WHERE id = 'q-g3-cr-u4-019';

UPDATE public.questions
SET prompt = 'Which famous Christian hymn praises God for the beauty of the skies, mountains, and flowers ("How Great Thou Art")?',
    explanation = '"How Great Thou Art" celebrates the awe-inspiring majesty of God’s creation.',
    options = '[{"id":"opt-1","text":"O Lord my God, when I in awesome wonder consider all the worlds Thy hands have made"},{"id":"opt-2","text":"Twinkle twinkle little star"},{"id":"opt-3","text":"Old MacDonald had a farm"},{"id":"opt-4","text":"Row row row your boat"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-g3-cre-u1-023';

UPDATE public.questions
SET prompt = 'What was the earthly profession of Joseph, the foster father of Jesus?',
    explanation = 'Matthew 13:55 identifies Joseph as a humble, hardworking carpenter in Nazareth.',
    options = '[{"id":"opt-2","text":"Fisherman"},{"id":"opt-3","text":"Soldier"},{"id":"opt-4","text":"Sailor"},{"id":"opt-1","text":"Carpenter"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-g3-cre-u3-008';

UPDATE public.questions
SET prompt = 'Match each traditional artifact to its primary use:',
    explanation = 'Artifacts had diverse functions spanning domestic chores, agricultural processing, defense, and social leadership.',
    options = '[{"id":"opt-1","text":"Bow and arrows -> Hunting and self-defense"},{"id":"opt-2","text":"Clay pot -> Cooking and keeping water cool"},{"id":"opt-3","text":"Fly-whisk -> Symbol of leadership and authority for elders"},{"id":"opt-4","text":"Winnowing tray -> Separating chaff from harvested grain"}]'::jsonb,
    matching_pairs = '[{"leftId":"pair-1-l","leftText":"Bow and arrows","rightId":"pair-1-r","rightText":"Hunting and self-defense"},{"leftId":"pair-2-l","leftText":"Clay pot","rightId":"pair-2-r","rightText":"Cooking and keeping water cool"},{"leftId":"pair-3-l","leftText":"Fly-whisk","rightId":"pair-3-r","rightText":"Symbol of leadership and authority for elders"},{"leftId":"pair-4-l","leftText":"Winnowing tray","rightId":"pair-4-r","rightText":"Separating chaff from harvested grain"}]'::jsonb
WHERE id = 'q-g4-soc-u5-018';

UPDATE public.questions
SET prompt = 'What physical feature should traditional raised wooden granaries have on their supporting posts to prevent rats from entering?',
    explanation = 'Downward-facing metal collars stop rodents from climbing around the lip, protecting stored grain from rodent damage and urine.',
    options = '[{"id":"opt-2","text":"Wooden ladders resting against the walls"},{"id":"opt-3","text":"Holes drilled into the granary floor"},{"id":"opt-4","text":"Strings of fresh maize tied to the posts"},{"id":"opt-1","text":"Metal deflector cones (rat guards) fitted around each post with the open cone facing downwards"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-g5-agri-u9-021';

UPDATE public.questions
SET prompt = 'Which traditional grain storage structure in rural Kenya is raised on wooden stilts with rat-guards to keep grains dry and pest-free?',
    explanation = 'Traditional granaries are elevated above the ground on pillars fitted with rat baffles to provide ventilation, prevent moisture ingress, and block rodents.',
    options = '[{"id":"opt-1","text":"Granary"},{"id":"opt-2","text":"Underground pit filled with water"},{"id":"opt-3","text":"Open clay cooking pot"},{"id":"opt-4","text":"Cloth blanket placed under tree shade"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-g6-sci-u5-024';

UPDATE public.questions
SET prompt = 'How can a family repurpose leftover boiled ugali from dinner into a delicious breakfast the following morning?',
    explanation = 'Pan-frying leftover ugali slices creates a delicious, crispy breakfast carb that eliminates food waste and saves money.',
    options = '[{"id":"opt-2","text":"Throw it into the outdoor pit latrine immediately"},{"id":"opt-3","text":"Bury it under the bedroom floor"},{"id":"opt-4","text":"Soak it in cold soapy dishwater"},{"id":"opt-1","text":"Cut into slices and pan-fry with a little oil or toast and serve hot with tea"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-g6-agri-u8-019';

UPDATE public.questions
SET prompt = 'How does cooking in traditional earthen clay pots improve the flavor and quality of traditional stews?',
    explanation = 'Natural clay has high thermal mass; it heats slowly, retains gentle heat without hot spots, and allows subtle aromatic evaporation that deepens stew flavor.',
    options = '[{"id":"opt-2","text":"Clay adds chemical preservatives into the soup"},{"id":"opt-3","text":"Clay dissolves completely into the food to thicken it"},{"id":"opt-4","text":"Clay pots generate electrical currents that heat the food"},{"id":"opt-1","text":"Porous clay distributes heat slowly and evenly, preventing scorching and enhancing gentle simmering and moisture retention"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-g6-agri-u9-011';

UPDATE public.questions
SET prompt = 'How should a courteous learner conclude their meal at the dining table?',
    explanation = 'Expressing sincere gratitude to the cook, assisting in clearing plates, and washing hands cleanly demonstrate mature, considerate citizenship.',
    options = '[{"id":"opt-2","text":"Belch loudly in someone''s face and walk away leaving dirty plates on the chair"},{"id":"opt-3","text":"Throw remaining food on the dining room floor"},{"id":"opt-4","text":"Wipe greasy hands on the curtains"},{"id":"opt-1","text":"Thank the person who prepared the meal, clear their plate, and wash their hands cleanly"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-g6-agri-u10-023';

UPDATE public.questions
SET prompt = 'What tiny silver freshwater fish caught at night in Lake Victoria using kerosene pressure lamps is dried in the sun for food and animal feeds?',
    explanation = 'Omena (Rastrineobola argentea) are attracted by night lanterns, netted, and dried on beach mats, providing cheap protein and calcium.',
    options = '[{"id":"opt-3","text":"Nile Perch (Mbuta)"},{"id":"opt-4","text":"Catfish (Mumi)"},{"id":"opt-1","text":"Omena"},{"id":"opt-2","text":"Tilapia (Ngege)"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-g6-soc-u8-006';

UPDATE public.questions
SET prompt = 'What was the name of the political party led by Ronald Ngala and Daniel arap Moi at independence that advocated for regional federalism?',
    explanation = 'KADU championed regional devolution to safeguard minority communities, while KANU favored a strong centralized national government.',
    options = '[{"id":"opt-2","text":"Kenya African National Union (KANU)"},{"id":"opt-3","text":"East African Association (EAA)"},{"id":"opt-4","text":"Liberal Democratic Party (LDP)"},{"id":"opt-1","text":"Kenya African Democratic Union (KADU)"}]'::jsonb,
    matching_pairs = matching_pairs
WHERE id = 'q-g6-soc-u9-019';

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261011_10_language_cleanup.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261011_11_religious_stream_and_home_preferences.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Migration: 20261011_11_religious_stream_and_home_preferences.sql
-- Description: Adds religious_stream ('CRE', 'IRE', 'HRE') column to profiles table.
--              Ensures family's chosen Religious Education stream is strictly persisted.
--              Maintains Supabase RLS: learners and parents can read and update their own stream.
-- =============================================================================

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS religious_stream TEXT DEFAULT 'CRE' CHECK (religious_stream IN ('CRE', 'IRE', 'HRE'));

-- Index for stream lookups
CREATE INDEX IF NOT EXISTS idx_profiles_religious_stream ON public.profiles(religious_stream);

-- Update RLS comment / confirmation
COMMENT ON COLUMN public.profiles.religious_stream IS 'Family choice for CBC Religious Education: CRE (Christian), IRE (Islamic), or HRE (Hindu)';

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261011_11_religious_stream_and_home_preferences.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261012_12_legal_consent_tracking.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Migration: 20261012_12_legal_consent_tracking.sql
-- Description: Adds legal consent audit tracking columns to public.profiles.
--              Stores the exact timestamp and policy version consented to by
--              the parent or guardian, complying with the Kenya Data Protection Act, 2019.
-- =============================================================================

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS consent_agreed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS consent_version TEXT DEFAULT '2026-10-12';

-- Index for consent audits & compliance reporting
CREATE INDEX IF NOT EXISTS idx_profiles_consent_version ON public.profiles(consent_version);

COMMENT ON COLUMN public.profiles.consent_agreed_at IS 'Audit timestamp when the parent, guardian, or authorized learner agreed to Terms of Service & Privacy Policy';
COMMENT ON COLUMN public.profiles.consent_version IS 'Legal policy version code consented to at registration (e.g. 2026-10-12)';

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261012_12_legal_consent_tracking.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261022000001_mpesa_payment_constraints.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- Migration: 20261022000001_mpesa_payment_constraints.sql
-- Enforces durable uniqueness constraints and partial indexes on M-Pesa payment transactions

-- Ensure table exists if not already defined in Supabase
CREATE TABLE IF NOT EXISTS payment_transactions (
    id TEXT PRIMARY KEY,
    checkout_request_id TEXT NOT NULL,
    merchant_request_id TEXT,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    student_id TEXT,
    plan_id TEXT NOT NULL,
    amount_kes NUMERIC(10, 2) NOT NULL,
    phone_number TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('PENDING', 'SUCCESS', 'FAILED')),
    payment_method TEXT NOT NULL DEFAULT 'MPESA',
    mpesa_receipt_number TEXT,
    failure_reason TEXT,
    raw_callback JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- 1. Unique constraint / index on checkout_request_id for idempotency
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_transactions_checkout_request_id 
    ON payment_transactions (checkout_request_id);

-- 2. Unique partial index on mpesa_receipt_number where not null (prevent duplicate receipt redemption)
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_transactions_mpesa_receipt 
    ON payment_transactions (mpesa_receipt_number) 
    WHERE mpesa_receipt_number IS NOT NULL;

-- 3. Index on user_id for fast billing history lookup
CREATE INDEX IF NOT EXISTS idx_payment_transactions_user_id 
    ON payment_transactions (user_id);

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261022000001_mpesa_payment_constraints.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261022000002_postgres_persistence_tables.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- Migration: 20261022000002_postgres_persistence_tables.sql
-- True persistence for profiles, subscriptions, transactions, referrals, freemium usage, and rate limits.

-- 1. Profiles Table Enhancements
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS parent_pin_hash TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS xp INT DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS coins INT DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS hearts INT DEFAULT 5;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS streak_days INT DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS level INT DEFAULT 1;

-- 2. Subscriptions Table
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id TEXT PRIMARY KEY,
  parent_user_id UUID,
  student_id TEXT,
  plan_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('ACTIVE', 'GRACE_PERIOD', 'EXPIRED')),
  start_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expiry_date TIMESTAMPTZ NOT NULL,
  grace_period_end TIMESTAMPTZ,
  mpesa_receipt_number TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_parent ON public.subscriptions(parent_user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_student ON public.subscriptions(student_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON public.subscriptions(status);

-- 3. Referral Records Table
CREATE TABLE IF NOT EXISTS public.referral_records (
  id TEXT PRIMARY KEY,
  referrer_user_id UUID,
  referred_user_id UUID,
  referral_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'REDEEMED',
  reward_applied BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_referral_code ON public.referral_records(referral_code);

-- 4. Daily Lesson Usage Table (Freemium Cap Enforcement)
CREATE TABLE IF NOT EXISTS public.daily_lesson_usage (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  usage_date DATE NOT NULL DEFAULT CURRENT_DATE,
  completed_lessons_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_student_usage_date UNIQUE (student_id, usage_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_usage_student ON public.daily_lesson_usage(student_id);

-- 5. Persistent Serverless API Rate Limits Table
CREATE TABLE IF NOT EXISTS public.api_rate_limits (
  key TEXT PRIMARY KEY,
  count INT NOT NULL DEFAULT 1,
  reset_time BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_reset ON public.api_rate_limits(reset_time);

-- 6. Enable RLS on newly created tables
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_lesson_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;

-- 7. Policies
DROP POLICY IF EXISTS "Parents view and manage own subscriptions" ON public.subscriptions;
CREATE POLICY "Parents view and manage own subscriptions"
  ON public.subscriptions FOR ALL
  TO authenticated
  USING (parent_user_id = auth.uid() OR auth.role() = 'service_role');

DROP POLICY IF EXISTS "Users view own referrals" ON public.referral_records;
CREATE POLICY "Users view own referrals"
  ON public.referral_records FOR SELECT
  TO authenticated
  USING (referrer_user_id = auth.uid() OR referred_user_id = auth.uid() OR auth.role() = 'service_role');

DROP POLICY IF EXISTS "Learners view own daily lesson usage" ON public.daily_lesson_usage;
CREATE POLICY "Learners view own daily lesson usage"
  ON public.daily_lesson_usage FOR ALL
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Service and API can access rate limits" ON public.api_rate_limits;
CREATE POLICY "Service and API can access rate limits"
  ON public.api_rate_limits FOR ALL
  USING (true);

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261022000002_postgres_persistence_tables.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261023000001_rls_hardening_and_learning_engine.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =================================================================================
-- MIGRATION: 20261023000001_rls_hardening_and_learning_engine.sql
-- PURPOSE:
--   1. Prevent client-side subscription self-activation (lock subscriptions write to service_role/admin)
--   2. Enable RLS on payment_transactions (read-only for owner, write-only for service_role/admin)
--   3. Scope daily_lesson_usage RLS to the learner or linked parent
--   4. Restrict api_rate_limits to service_role only
--   5. Allow linked parents (is_parent_of) to update child grade in profiles and invoke delete_learner_data
--   6. Add backward-compatible 5-stage mastery columns to skill_mastery
-- =================================================================================

-- 1. Harden public.subscriptions RLS (prevent client self-upgrading to ACTIVE)
ALTER TABLE IF EXISTS public.subscriptions ADD COLUMN IF NOT EXISTS student_ids TEXT[] DEFAULT '{}'::text[];
ALTER TABLE IF EXISTS public.subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "subscriptions_user_policy" ON public.subscriptions;
DROP POLICY IF EXISTS "subscriptions_select_own" ON public.subscriptions;
DROP POLICY IF EXISTS "subscriptions_admin_write" ON public.subscriptions;
DROP POLICY IF EXISTS "subscriptions_service_write" ON public.subscriptions;

CREATE POLICY "subscriptions_select_own"
  ON public.subscriptions
  FOR SELECT
  TO authenticated
  USING (
    parent_user_id = auth.uid()
    OR student_id = auth.uid()::text
    OR auth.uid()::text = ANY(COALESCE(student_ids, '{}'::text[]))
    OR public.is_admin()
  );

CREATE POLICY "subscriptions_admin_write"
  ON public.subscriptions
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "subscriptions_service_write"
  ON public.subscriptions
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 2. Enable and harden RLS on public.payment_transactions
ALTER TABLE IF EXISTS public.payment_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "payment_transactions_select_own" ON public.payment_transactions;
DROP POLICY IF EXISTS "payment_transactions_admin_write" ON public.payment_transactions;
DROP POLICY IF EXISTS "payment_transactions_service_write" ON public.payment_transactions;

CREATE POLICY "payment_transactions_select_own"
  ON public.payment_transactions
  FOR SELECT
  TO authenticated
  USING (
    user_id::text = auth.uid()::text
    OR public.is_admin()
  );

CREATE POLICY "payment_transactions_admin_write"
  ON public.payment_transactions
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "payment_transactions_service_write"
  ON public.payment_transactions
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 3. Scope public.daily_lesson_usage RLS to learner or linked parent
ALTER TABLE IF EXISTS public.daily_lesson_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "daily_lesson_usage_policy" ON public.daily_lesson_usage;
DROP POLICY IF EXISTS "daily_lesson_usage_select_own" ON public.daily_lesson_usage;
DROP POLICY IF EXISTS "daily_lesson_usage_write_own" ON public.daily_lesson_usage;
DROP POLICY IF EXISTS "daily_lesson_usage_service_all" ON public.daily_lesson_usage;

CREATE POLICY "daily_lesson_usage_select_own"
  ON public.daily_lesson_usage
  FOR SELECT
  TO authenticated
  USING (
    student_id = auth.uid()::text
    OR public.is_admin()
  );

CREATE POLICY "daily_lesson_usage_write_own"
  ON public.daily_lesson_usage
  FOR INSERT
  TO authenticated
  WITH CHECK (
    student_id = auth.uid()::text
    OR public.is_admin()
  );

CREATE POLICY "daily_lesson_usage_service_all"
  ON public.daily_lesson_usage
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 4. Lock public.api_rate_limits to service_role only
ALTER TABLE IF EXISTS public.api_rate_limits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "api_rate_limits_service_policy" ON public.api_rate_limits;
DROP POLICY IF EXISTS "api_rate_limits_service_only" ON public.api_rate_limits;

CREATE POLICY "api_rate_limits_service_only"
  ON public.api_rate_limits
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 5. Allow linked parents (public.is_parent_of) to update their child's grade/profile
DROP POLICY IF EXISTS "profiles_update" ON public.profiles;
CREATE POLICY "profiles_update"
  ON public.profiles
  FOR UPDATE
  USING (
    id = auth.uid()
    OR public.is_parent_of(id)
    OR public.is_admin()
  )
  WITH CHECK (
    id = auth.uid()
    OR public.is_parent_of(id)
    OR public.is_admin()
  );

-- 6. Allow linked parents to delete their child's learning data via delete_learner_data RPC
CREATE OR REPLACE FUNCTION public.delete_learner_data(
  p_learner_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_target_id TEXT;
  v_caller_uid UUID;
  v_deleted_attempts INT := 0;
  v_deleted_reviews INT := 0;
  v_deleted_progress INT := 0;
  v_deleted_mastery INT := 0;
  v_deleted_reports INT := 0;
BEGIN
  v_caller_uid := auth.uid();

  IF p_learner_id IS NOT NULL AND (
    public.is_admin()
    OR v_caller_uid::text = p_learner_id
    OR (
      p_learner_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND public.is_parent_of(p_learner_id::uuid)
    )
  ) THEN
    v_target_id := p_learner_id;
  ELSIF v_caller_uid IS NOT NULL THEN
    v_target_id := v_caller_uid::text;
  ELSE
    RAISE EXCEPTION 'Unauthorized: Must be authenticated as learner, linked parent, or admin to delete learner data.';
  END IF;

  DELETE FROM public.attempts WHERE learner_id = v_target_id;
  GET DIAGNOSTICS v_deleted_attempts = ROW_COUNT;

  DELETE FROM public.review_queue WHERE learner_id = v_target_id;
  GET DIAGNOSTICS v_deleted_reviews = ROW_COUNT;

  DELETE FROM public.lesson_progress WHERE learner_id = v_target_id;
  GET DIAGNOSTICS v_deleted_progress = ROW_COUNT;

  DELETE FROM public.skill_mastery WHERE learner_id = v_target_id;
  GET DIAGNOSTICS v_deleted_mastery = ROW_COUNT;

  DELETE FROM public.reports WHERE learner_id = v_target_id;
  GET DIAGNOSTICS v_deleted_reports = ROW_COUNT;

  IF v_target_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    DELETE FROM public.profiles WHERE id = v_target_id::uuid;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'deleted_learner_id', v_target_id,
    'deleted_counts', jsonb_build_object(
      'attempts', v_deleted_attempts,
      'review_queue', v_deleted_reviews,
      'lesson_progress', v_deleted_progress,
      'skill_mastery', v_deleted_mastery,
      'reports', v_deleted_reports
    ),
    'deleted_at', now()
  );
END;
$$;

-- 7. Backward-compatible 5-stage mastery columns on skill_mastery
ALTER TABLE IF EXISTS public.skill_mastery
  ADD COLUMN IF NOT EXISTS mastery_stage TEXT NOT NULL DEFAULT 'LEARNING'
    CHECK (mastery_stage IN ('NOT_STARTED', 'LEARNING', 'PRACTISING', 'NEARLY_MASTERED', 'MASTERED')),
  ADD COLUMN IF NOT EXISTS unique_questions_attempted INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS unique_questions_correct INTEGER NOT NULL DEFAULT 0;

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261023000001_rls_hardening_and_learning_engine.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261024_08_ai_question_generation.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Migration: 20261024_08_ai_question_generation.sql
-- Description: AI Question Generation Engine Schema & Lifecycle:
--              1. ai_generation_runs: audit log, run lock, quota & token tracking.
--              2. ai_question_candidates: review queue, validation checks & status.
--              3. Secure admin-only RPCs for job locking, review & publication.
-- =============================================================================

-- 1. AI Generation Runs Table (Locking & Audit Trail)
CREATE TABLE IF NOT EXISTS public.ai_generation_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_date TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  schedule TEXT NOT NULL DEFAULT 'WEEKLY',
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS' 
    CHECK (status IN ('IN_PROGRESS', 'SUCCESS', 'FAILED', 'QUOTA_EXHAUSTED', 'DISABLED')),
  target_grade_id TEXT,
  target_sub_strands JSONB NOT NULL DEFAULT '[]'::jsonb,
  questions_requested INT NOT NULL DEFAULT 20,
  questions_generated INT NOT NULL DEFAULT 0,
  questions_passed INT NOT NULL DEFAULT 0,
  questions_rejected INT NOT NULL DEFAULT 0,
  token_count INT DEFAULT 0,
  execution_duration_ms INT DEFAULT 0,
  error_log TEXT,
  lock_acquired_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  lock_released_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_ai_generation_runs_status ON public.ai_generation_runs(status, run_date DESC);

-- 2. AI Question Candidates Table (Review Queue)
CREATE TABLE IF NOT EXISTS public.ai_question_candidates (
  id TEXT PRIMARY KEY,
  run_id UUID REFERENCES public.ai_generation_runs(id) ON DELETE SET NULL,
  grade_id TEXT NOT NULL DEFAULT 'grade-4',
  learning_area_id TEXT NOT NULL,
  sub_strand_id TEXT NOT NULL,
  question_data JSONB NOT NULL,
  validation_results JSONB NOT NULL DEFAULT '[]'::jsonb,
  quality_score NUMERIC(4, 1) DEFAULT 100.0,
  status TEXT NOT NULL DEFAULT 'PENDING_REVIEW'
    CHECK (status IN ('PENDING_REVIEW', 'APPROVED', 'REJECTED', 'PUBLISHED', 'ARCHIVED')),
  rejection_reason TEXT,
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  published_question_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_ai_candidates_status ON public.ai_question_candidates(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_candidates_grade_substrand ON public.ai_question_candidates(grade_id, sub_strand_id);

-- 3. Row Level Security Policies
ALTER TABLE public.ai_generation_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_question_candidates ENABLE ROW LEVEL SECURITY;

-- Admins can read and update generation runs and candidates
DROP POLICY IF EXISTS p_ai_generation_runs_admin_select ON public.ai_generation_runs;
CREATE POLICY p_ai_generation_runs_admin_select ON public.ai_generation_runs
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

DROP POLICY IF EXISTS p_ai_question_candidates_admin_all ON public.ai_question_candidates;
CREATE POLICY p_ai_question_candidates_admin_all ON public.ai_question_candidates
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

-- 4. Job Concurrency Locking Function
CREATE OR REPLACE FUNCTION public.acquire_ai_generation_lock(
  p_schedule TEXT DEFAULT 'WEEKLY',
  p_requested INT DEFAULT 20
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_active_run_id UUID;
  v_new_run_id UUID;
BEGIN
  -- Check for existing active lock in progress within last 30 minutes
  SELECT id INTO v_active_run_id
  FROM public.ai_generation_runs
  WHERE status = 'IN_PROGRESS'
    AND lock_acquired_at > (TIMEZONE('utc'::text, NOW()) - INTERVAL '30 minutes')
  LIMIT 1;

  IF v_active_run_id IS NOT NULL THEN
    -- Lock is already held by another job execution
    RETURN NULL;
  END IF;

  -- Create new run entry and acquire lock
  INSERT INTO public.ai_generation_runs (
    schedule,
    status,
    questions_requested,
    lock_acquired_at
  ) VALUES (
    p_schedule,
    'IN_PROGRESS',
    p_requested,
    TIMEZONE('utc'::text, NOW())
  )
  RETURNING id INTO v_new_run_id;

  RETURN v_new_run_id;
END;
$$;

-- 5. Job Lock Release & Completion Function
CREATE OR REPLACE FUNCTION public.release_ai_generation_lock(
  p_run_id UUID,
  p_status TEXT,
  p_generated INT DEFAULT 0,
  p_passed INT DEFAULT 0,
  p_rejected INT DEFAULT 0,
  p_tokens INT DEFAULT 0,
  p_duration_ms INT DEFAULT 0,
  p_error TEXT DEFAULT NULL,
  p_sub_strands JSONB DEFAULT '[]'::jsonb
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.ai_generation_runs
  SET 
    status = p_status,
    questions_generated = p_generated,
    questions_passed = p_passed,
    questions_rejected = p_rejected,
    token_count = p_tokens,
    execution_duration_ms = p_duration_ms,
    error_log = p_error,
    target_sub_strands = p_sub_strands,
    lock_released_at = TIMEZONE('utc'::text, NOW())
  WHERE id = p_run_id;
END;
$$;

-- 6. Candidate Publication Function (Copies candidate to production questions)
CREATE OR REPLACE FUNCTION public.publish_ai_candidate_question(
  p_candidate_id TEXT,
  p_reviewer_id UUID DEFAULT NULL
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_candidate RECORD;
  v_q JSONB;
  v_new_question_id TEXT;
BEGIN
  IF NOT (
    (auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
    OR current_user = 'postgres'
    OR current_user = 'service_role'
  ) THEN
    RAISE EXCEPTION 'Access denied: Admin role required to publish candidates.';
  END IF;

  SELECT * INTO v_candidate
  FROM public.ai_question_candidates
  WHERE id = p_candidate_id AND status IN ('PENDING_REVIEW', 'APPROVED');

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Candidate question not found or not in reviewable state.';
  END IF;

  v_q := v_candidate.question_data;
  v_new_question_id := COALESCE(v_q->>'id', 'q-gen-' || replace(gen_random_uuid()::text, '-', ''));

  -- Insert into public.questions
  INSERT INTO public.questions (
    id,
    grade_id,
    sub_strand_id,
    type,
    prompt,
    swahili_prompt,
    story_scenario,
    swahili_story_scenario,
    difficulty,
    options,
    correct_option_id,
    correct_boolean,
    matching_pairs,
    blank_template,
    fill_blank_answers,
    explanation,
    swahili_explanation,
    hint,
    points,
    content_status,
    metadata
  ) VALUES (
    v_new_question_id,
    COALESCE(v_q->>'gradeId', v_candidate.grade_id, 'grade-4'),
    COALESCE(v_q->>'subStrandId', v_candidate.sub_strand_id),
    COALESCE(v_q->>'type', 'MULTIPLE_CHOICE'),
    v_q->>'prompt',
    v_q->>'swahiliPrompt',
    v_q->>'storyScenario',
    v_q->>'swahiliStoryScenario',
    COALESCE(v_q->>'difficulty', 'BEGINNER'),
    COALESCE(v_q->'options', '[]'::jsonb),
    v_q->>'correctOptionId',
    (v_q->>'correctBoolean')::boolean,
    COALESCE(v_q->'matchingPairs', '[]'::jsonb),
    v_q->>'blankTemplate',
    COALESCE(v_q->'fillBlankAnswers', '[]'::jsonb),
    v_q->>'explanation',
    v_q->>'swahiliExplanation',
    v_q->>'hint',
    COALESCE((v_q->>'points')::int, 10),
    'PUBLISHED',
    jsonb_build_object(
      'generated_by', 'ai_gemini',
      'candidate_id', v_candidate.id,
      'run_id', v_candidate.run_id,
      'published_at', TIMEZONE('utc'::text, NOW())
    )
  )
  ON CONFLICT (id) DO UPDATE SET
    prompt = EXCLUDED.prompt,
    options = EXCLUDED.options,
    correct_option_id = EXCLUDED.correct_option_id,
    content_status = 'PUBLISHED',
    updated_at = TIMEZONE('utc'::text, NOW());

  -- Update candidate status
  UPDATE public.ai_question_candidates
  SET 
    status = 'PUBLISHED',
    published_question_id = v_new_question_id,
    reviewed_by = COALESCE(p_reviewer_id, auth.uid()),
    reviewed_at = TIMEZONE('utc'::text, NOW())
  WHERE id = p_candidate_id;

  RETURN v_new_question_id;
END;
$$;

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261024_08_ai_question_generation.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261025000001_telegram_bot_tables.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- Migration: Telegram Bot Tables and Functions (Matching Live Supabase Schema)
-- telegram_subscribers(chat_id bigint, first_name text, grade_id text, active boolean, streak int, best_streak int, answered_total int, correct_total int, last_answered_date date, created_at timestamptz)
-- telegram_polls(poll_id text, chat_id bigint, question_id text, correct_index int, answered boolean, sent_at timestamptz)

CREATE TABLE IF NOT EXISTS public.telegram_subscribers (
    chat_id BIGINT PRIMARY KEY,
    first_name TEXT,
    grade_id TEXT NOT NULL DEFAULT 'grade-4',
    active BOOLEAN NOT NULL DEFAULT true,
    streak INT NOT NULL DEFAULT 0,
    best_streak INT NOT NULL DEFAULT 0,
    answered_total INT NOT NULL DEFAULT 0,
    correct_total INT NOT NULL DEFAULT 0,
    last_answered_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_telegram_subscribers_active ON public.telegram_subscribers(active, grade_id);

CREATE TABLE IF NOT EXISTS public.telegram_polls (
    poll_id TEXT PRIMARY KEY,
    chat_id BIGINT NOT NULL,
    question_id TEXT NOT NULL,
    correct_index INT NOT NULL,
    answered BOOLEAN NOT NULL DEFAULT false,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_telegram_polls_chat_id ON public.telegram_polls(chat_id);
CREATE INDEX IF NOT EXISTS idx_telegram_polls_sent_at ON public.telegram_polls(sent_at);

-- Row Level Security (RLS)
ALTER TABLE public.telegram_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telegram_polls ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'telegram_subscribers' 
        AND policyname = 'Service role full access on telegram_subscribers'
    ) THEN
        CREATE POLICY "Service role full access on telegram_subscribers" ON public.telegram_subscribers
            FOR ALL USING (auth.role() = 'service_role');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'telegram_polls' 
        AND policyname = 'Service role full access on telegram_polls'
    ) THEN
        CREATE POLICY "Service role full access on telegram_polls" ON public.telegram_polls
            FOR ALL USING (auth.role() = 'service_role');
    END IF;
END $$;

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261025000001_telegram_bot_tables.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261027000001_audit_security_and_merge_hardening.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Migration: 20261027000001_audit_security_and_merge_hardening.sql
-- Description:
--   1. Hardens public.delete_learner_data(p_learner_id) so passing a p_learner_id
--      that the caller is NOT authorized to delete raises SQLSTATE 42501
--      (insufficient_privilege) instead of falling back to deleting the caller's own row.
--   2. Hardens public.merge_anonymous_progress(p_anon_learner_id, p_target_learner_id)
--      to reject self-merges (p_anon_learner_id = p_target_learner_id) and require
--      the caller to be the target learner, a linked parent, or an admin.
--   3. Adds public.withdraw_learner_consent(p_learner_id, p_reason) to record
--      consent withdrawal and purge child data in accordance with Kenya DPA Section 32 & 40.
-- =============================================================================

-- 1. Harden public.delete_learner_data
CREATE OR REPLACE FUNCTION public.delete_learner_data(
  p_learner_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_target_id TEXT;
  v_caller_uid UUID;
  v_is_authorized BOOLEAN := false;
  v_deleted_attempts INT := 0;
  v_deleted_reviews INT := 0;
  v_deleted_progress INT := 0;
  v_deleted_mastery INT := 0;
  v_deleted_reports INT := 0;
BEGIN
  v_caller_uid := auth.uid();

  IF p_learner_id IS NOT NULL THEN
    IF public.is_admin() OR (v_caller_uid IS NOT NULL AND (v_caller_uid::text = p_learner_id OR ('student-' || v_caller_uid::text) = p_learner_id)) THEN
      v_is_authorized := true;
    ELSIF v_caller_uid IS NOT NULL
      AND p_learner_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND public.is_parent_of(p_learner_id::uuid)
    THEN
      v_is_authorized := true;
    END IF;

    IF NOT v_is_authorized THEN
      RAISE EXCEPTION 'Unauthorized: You may only delete your own or your linked child''s data.'
        USING ERRCODE = '42501';
    END IF;

    v_target_id := p_learner_id;
  ELSIF v_caller_uid IS NOT NULL THEN
    v_target_id := v_caller_uid::text;
  ELSE
    RAISE EXCEPTION 'Unauthorized: Must be authenticated as learner, linked parent, or admin to delete learner data.'
      USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.attempts WHERE learner_id = v_target_id;
  GET DIAGNOSTICS v_deleted_attempts = ROW_COUNT;

  DELETE FROM public.review_queue WHERE learner_id = v_target_id;
  GET DIAGNOSTICS v_deleted_reviews = ROW_COUNT;

  DELETE FROM public.lesson_progress WHERE learner_id = v_target_id;
  GET DIAGNOSTICS v_deleted_progress = ROW_COUNT;

  DELETE FROM public.skill_mastery WHERE learner_id = v_target_id;
  GET DIAGNOSTICS v_deleted_mastery = ROW_COUNT;

  DELETE FROM public.reports WHERE learner_id = v_target_id;
  GET DIAGNOSTICS v_deleted_reports = ROW_COUNT;

  IF v_target_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    DELETE FROM public.profiles WHERE id = v_target_id::uuid;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'deleted_learner_id', v_target_id,
    'deleted_counts', jsonb_build_object(
      'attempts', v_deleted_attempts,
      'review_queue', v_deleted_reviews,
      'lesson_progress', v_deleted_progress,
      'skill_mastery', v_deleted_mastery,
      'reports', v_deleted_reports
    ),
    'deleted_at', TIMEZONE('utc'::text, NOW())
  );
END;
$$;

REVOKE ALL ON FUNCTION public.delete_learner_data(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_learner_data(TEXT) TO authenticated, service_role;

-- 2. Anonymous Sessions & Hardened public.merge_anonymous_progress
CREATE TABLE IF NOT EXISTS public.anonymous_sessions (
  id TEXT PRIMARY KEY,
  proof_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (TIMEZONE('utc'::text, NOW()) + INTERVAL '7 days'),
  claimed_by_user_id TEXT,
  target_learner_id TEXT,
  claimed_at TIMESTAMPTZ
);

ALTER TABLE public.anonymous_sessions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.anonymous_sessions FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE ON public.anonymous_sessions TO authenticated, service_role;

-- 2a. Register anonymous guest session with SHA-256 digest of unguessable proof
CREATE OR REPLACE FUNCTION public.register_anonymous_session(
  p_anon_learner_id TEXT,
  p_proof_hash TEXT,
  p_ttl_days INT DEFAULT 7
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_source_id TEXT;
  v_hash TEXT;
  v_ttl INT;
BEGIN
  IF p_anon_learner_id IS NULL OR BTRIM(p_anon_learner_id) = '' THEN
    RAISE EXCEPTION 'Invalid anonLearnerId: required non-empty string.'
      USING ERRCODE = '22023';
  END IF;

  v_source_id := BTRIM(p_anon_learner_id);
  v_hash := LOWER(BTRIM(COALESCE(p_proof_hash, '')));
  v_ttl := COALESCE(p_ttl_days, 7);

  IF v_source_id !~ '^(guest|anon)-[a-zA-Z0-9_-]{8,64}$' THEN
    RAISE EXCEPTION 'Invalid anonLearnerId: must match canonical anonymous session format with high entropy.'
      USING ERRCODE = '22023';
  END IF;

  IF v_hash !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Invalid proofHash: must be a 64-character lowercase hexadecimal SHA-256 digest.'
      USING ERRCODE = '22023';
  END IF;

  -- Ensure ID does not collide with registered users or profiles
  IF EXISTS (SELECT 1 FROM public.profiles p WHERE p.id::text = v_source_id OR ('student-' || p.id::text) = v_source_id)
     OR EXISTS (SELECT 1 FROM auth.users u WHERE (u.id::text = v_source_id OR ('student-' || u.id::text) = v_source_id) AND COALESCE(u.is_anonymous, false) = false) THEN
    RAISE EXCEPTION 'Source ID belongs to an existing registered user and cannot be registered as an anonymous session.'
      USING ERRCODE = '42501';
  END IF;

  -- Look up existing session to prevent overwrites or hijacking
  SELECT proof_hash, claimed_at
  INTO v_existing_hash, v_existing_claimed_at
  FROM public.anonymous_sessions
  WHERE id = v_source_id;

  IF v_existing_hash IS NOT NULL THEN
    IF v_existing_claimed_at IS NOT NULL THEN
      RAISE EXCEPTION 'Anonymous session has already been claimed and cannot be re-registered.'
        USING ERRCODE = '42501';
    END IF;

    IF v_existing_hash <> v_hash THEN
      RAISE EXCEPTION 'Anonymous session already exists with a different proof hash. Registration overwrite rejected.'
        USING ERRCODE = '42501';
    END IF;

    -- Idempotent re-registration by legitimate guest session with same proof hash
    RETURN jsonb_build_object(
      'success', true,
      'anon_learner_id', v_source_id,
      'already_registered', true,
      'registered_at', TIMEZONE('utc'::text, NOW())
    );
  END IF;

  INSERT INTO public.anonymous_sessions (id, proof_hash, expires_at)
  VALUES (
    v_source_id,
    v_hash,
    TIMEZONE('utc'::text, NOW()) + (v_ttl || ' days')::INTERVAL
  );

  RETURN jsonb_build_object(
    'success', true,
    'anon_learner_id', v_source_id,
    'already_registered', false,
    'registered_at', TIMEZONE('utc'::text, NOW())
  );
END;
$$;

REVOKE ALL ON FUNCTION public.register_anonymous_session(TEXT, TEXT, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_anonymous_session(TEXT, TEXT, INT) TO anon, authenticated, service_role;

-- 2b. Harden public.merge_anonymous_progress
DROP FUNCTION IF EXISTS public.merge_anonymous_progress(TEXT, TEXT);
DROP FUNCTION IF EXISTS public.merge_anonymous_progress(TEXT, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.merge_anonymous_progress(
  p_anon_learner_id TEXT,
  p_target_learner_id TEXT,
  p_session_proof TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_source_id TEXT;
  v_target_id TEXT;
  v_caller_uid UUID;
  v_caller_role TEXT;
  v_is_target_authorized BOOLEAN := false;
  v_is_supabase_anon BOOLEAN := false;
  v_session_proof_hash TEXT;
  v_session_expires_at TIMESTAMPTZ;
  v_prior_claimer TEXT;
  v_prior_target TEXT;
  v_computed_hash TEXT;
  v_attempts_moved INT := 0;
  v_reviews_moved INT := 0;
  v_lessons_moved INT := 0;
  v_mastery_moved INT := 0;
  v_reports_moved INT := 0;
BEGIN
  -- Validate inputs
  IF p_anon_learner_id IS NULL OR BTRIM(p_anon_learner_id) = ''
     OR p_target_learner_id IS NULL OR BTRIM(p_target_learner_id) = '' THEN
    RAISE EXCEPTION 'Invalid input: both p_anon_learner_id and p_target_learner_id are required non-empty strings.'
      USING ERRCODE = '22023';
  END IF;

  v_source_id := BTRIM(p_anon_learner_id);
  v_target_id := BTRIM(p_target_learner_id);

  -- Reject self-merges (source == target)
  IF v_source_id = v_target_id THEN
    RAISE EXCEPTION 'Self-merge rejected: p_anon_learner_id and p_target_learner_id must be distinct.'
      USING ERRCODE = '22023';
  END IF;

  -- Require authenticated caller or service_role
  v_caller_uid := auth.uid();
  v_caller_role := COALESCE(auth.jwt() ->> 'role', '');

  IF v_caller_uid IS NULL AND v_caller_role <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Authentication required to merge anonymous progress.'
      USING ERRCODE = '28000';
  END IF;

  -- Authorize target account (caller must own target account, be linked parent, or be admin)
  IF public.is_admin()
     OR (v_caller_uid IS NOT NULL AND (v_caller_uid::text = v_target_id OR ('student-' || v_caller_uid::text) = v_target_id))
  THEN
    v_is_target_authorized := true;
  ELSIF v_caller_uid IS NOT NULL
    AND v_target_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.is_parent_of(v_target_id::uuid)
  THEN
    v_is_target_authorized := true;
  END IF;

  IF NOT v_is_target_authorized THEN
    RAISE EXCEPTION 'Unauthorized: You may only merge guest progress into your own or your linked child''s account.'
      USING ERRCODE = '42501';
  END IF;

  -- Reject any registered learner profile or non-anonymous auth user as the source ID
  IF EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id::text = v_source_id
       OR ('student-' || p.id::text) = v_source_id
  ) THEN
    RAISE EXCEPTION 'Unauthorized source ID: % belongs to a registered learner profile and cannot be merged as anonymous progress.', v_source_id
      USING ERRCODE = '42501';
  END IF;

  IF EXISTS (
    SELECT 1 FROM auth.users u
    WHERE (u.id::text = v_source_id OR ('student-' || u.id::text) = v_source_id)
      AND COALESCE(u.is_anonymous, false) = false
  ) THEN
    RAISE EXCEPTION 'Unauthorized source ID: % belongs to a registered user account and cannot be merged as anonymous progress.', v_source_id
      USING ERRCODE = '42501';
  END IF;

  -- Check if source is a Supabase anonymous auth user
  v_is_supabase_anon := EXISTS (
    SELECT 1 FROM auth.users u
    WHERE u.id::text = v_source_id
      AND u.is_anonymous = true
  );

  -- Verification and Ownership Enforcement
  IF v_is_supabase_anon THEN
    -- Case A: Supabase Anonymous User (authenticated Supabase anonymous user UID)
    IF NOT public.is_admin() THEN
      IF COALESCE(v_caller_uid::text, '') <> v_source_id THEN
        RAISE EXCEPTION 'Unauthorized: caller does not own Supabase anonymous session (%).', v_source_id
          USING ERRCODE = '42501';
      END IF;
    END IF;
  ELSE
    -- Case B: Legacy Guest Session (guest-... or anon-...)
    IF v_source_id !~ '^(guest|anon)-[a-zA-Z0-9_-]{8,64}$' THEN
      RAISE EXCEPTION 'Invalid source ID: % is not a valid anonymous learner session identifier.', v_source_id
        USING ERRCODE = '22023';
    END IF;

    IF NOT public.is_admin() THEN
      -- Require unguessable, high-entropy session proof bound to the guest session
      -- User-editable user_metadata is NEVER trusted for authorization.
      IF p_session_proof IS NULL OR LENGTH(BTRIM(p_session_proof)) < 16 THEN
        RAISE EXCEPTION 'Unauthorized: unguessable high-entropy session proof is required to merge anonymous guest session (%). Fail closed.', v_source_id
          USING ERRCODE = '42501';
      END IF;

      -- Look up session in public.anonymous_sessions
      SELECT proof_hash, expires_at, claimed_by_user_id, target_learner_id
      INTO v_session_proof_hash, v_session_expires_at, v_prior_claimer, v_prior_target
      FROM public.anonymous_sessions
      WHERE id = v_source_id;

      IF v_session_proof_hash IS NULL THEN
        RAISE EXCEPTION 'Unauthorized: no verified session proof registered for anonymous guest session (%). Fail closed.', v_source_id
          USING ERRCODE = '42501';
      END IF;

      -- Check if proof has expired
      IF v_session_expires_at < TIMEZONE('utc'::text, NOW()) THEN
        RAISE EXCEPTION 'Unauthorized: anonymous guest session proof has expired for session (%).', v_source_id
          USING ERRCODE = '42501';
      END IF;

      -- Check if already claimed (idempotency check)
      IF v_prior_claimer IS NOT NULL THEN
        IF v_prior_claimer <> COALESCE(v_caller_uid::text, 'service_role')
           OR v_prior_target <> v_target_id THEN
          RAISE EXCEPTION 'Unauthorized: anonymous learner ID (%) has already been claimed by another account.', v_source_id
            USING ERRCODE = '42501';
        END IF;

        -- Idempotent repeat claim by original owner
        RETURN jsonb_build_object(
          'success', true,
          'already_merged', true,
          'merged_from', v_source_id,
          'merged_to', v_target_id,
          'attempts_moved', 0,
          'review_items_moved', 0,
          'lessons_moved', 0,
          'mastery_records_moved', 0,
          'reports_moved', 0,
          'merged_at', TIMEZONE('utc'::text, NOW())
        );
      END IF;

      -- Verify high-entropy session proof hash against server-stored digest
      v_computed_hash := encode(sha256(convert_to(BTRIM(p_session_proof), 'UTF8')), 'hex');
      IF LOWER(v_computed_hash) <> LOWER(v_session_proof_hash) THEN
        RAISE EXCEPTION 'Unauthorized: invalid session proof for anonymous learner session (%).', v_source_id
          USING ERRCODE = '42501';
      END IF;

      -- Enforce one-time claim lock atomically
      UPDATE public.anonymous_sessions
      SET claimed_by_user_id = COALESCE(v_caller_uid::text, 'service_role'),
          target_learner_id = v_target_id,
          claimed_at = TIMEZONE('utc'::text, NOW())
      WHERE id = v_source_id
        AND claimed_at IS NULL;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Unauthorized: anonymous learner ID (%) was concurrently claimed by another request.', v_source_id
          USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  -- 1. Merge Attempts
  UPDATE public.attempts
  SET learner_id = v_target_id
  WHERE learner_id = v_source_id;
  GET DIAGNOSTICS v_attempts_moved = ROW_COUNT;

  -- 2. Merge Review Queue (preserve target's existing queue items)
  DELETE FROM public.review_queue
  WHERE learner_id = v_source_id
    AND question_id IN (
      SELECT question_id FROM public.review_queue WHERE learner_id = v_target_id
    );

  UPDATE public.review_queue
  SET learner_id = v_target_id
  WHERE learner_id = v_source_id;
  GET DIAGNOSTICS v_reviews_moved = ROW_COUNT;

  -- 3. Merge Lesson Progress (take highest score/stars without duplicating lesson rows)
  UPDATE public.lesson_progress target
  SET
    completed = target.completed OR anon.completed,
    stars = GREATEST(target.stars, anon.stars),
    score_percentage = GREATEST(target.score_percentage, anon.score_percentage),
    attempts_count = target.attempts_count + anon.attempts_count,
    last_attempted_at = GREATEST(target.last_attempted_at, anon.last_attempted_at)
  FROM public.lesson_progress anon
  WHERE anon.learner_id = v_source_id
    AND target.learner_id = v_target_id
    AND target.lesson_id = anon.lesson_id;

  DELETE FROM public.lesson_progress
  WHERE learner_id = v_source_id
    AND lesson_id IN (
      SELECT lesson_id FROM public.lesson_progress WHERE learner_id = v_target_id
    );

  UPDATE public.lesson_progress
  SET learner_id = v_target_id
  WHERE learner_id = v_source_id;
  GET DIAGNOSTICS v_lessons_moved = ROW_COUNT;

  -- 4. Merge Skill Mastery (combine attempts and retain best mastery_percentage)
  UPDATE public.skill_mastery target
  SET
    mastery_percentage = GREATEST(target.mastery_percentage, anon.mastery_percentage),
    total_attempts = target.total_attempts + anon.total_attempts,
    correct_attempts = target.correct_attempts + anon.correct_attempts,
    last_practiced_at = GREATEST(target.last_practiced_at, anon.last_practiced_at)
  FROM public.skill_mastery anon
  WHERE anon.learner_id = v_source_id
    AND target.learner_id = v_target_id
    AND target.skill_id = anon.skill_id;

  DELETE FROM public.skill_mastery
  WHERE learner_id = v_source_id
    AND skill_id IN (
      SELECT skill_id FROM public.skill_mastery WHERE learner_id = v_target_id
    );

  UPDATE public.skill_mastery
  SET learner_id = v_target_id
  WHERE learner_id = v_source_id;
  GET DIAGNOSTICS v_mastery_moved = ROW_COUNT;

  -- 5. Merge Reports
  UPDATE public.reports
  SET learner_id = v_target_id
  WHERE learner_id = v_source_id;
  GET DIAGNOSTICS v_reports_moved = ROW_COUNT;

  -- Record durable claim audit log so this anonymous session ID cannot be claimed by any other user
  INSERT INTO public.maintenance_logs (job_name, status, details)
  VALUES (
    'anonymous_progress_merge',
    'SUCCESS',
    jsonb_build_object(
      'anon_learner_id', v_source_id,
      'target_learner_id', v_target_id,
      'claimed_by_user_id', COALESCE(v_caller_uid::text, 'service_role'),
      'is_supabase_anon', v_is_supabase_anon,
      'attempts_moved', v_attempts_moved,
      'review_items_moved', v_reviews_moved,
      'lessons_moved', v_lessons_moved,
      'mastery_records_moved', v_mastery_moved,
      'reports_moved', v_reports_moved
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'already_merged', false,
    'merged_from', v_source_id,
    'merged_to', v_target_id,
    'attempts_moved', v_attempts_moved,
    'review_items_moved', v_reviews_moved,
    'lessons_moved', v_lessons_moved,
    'mastery_records_moved', v_mastery_moved,
    'reports_moved', v_reports_moved,
    'merged_at', TIMEZONE('utc'::text, NOW())
  );
END;
$$;

REVOKE ALL ON FUNCTION public.merge_anonymous_progress(TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.merge_anonymous_progress(TEXT, TEXT, TEXT) TO authenticated, service_role;

-- 3. Consent Withdrawal & Right to be Forgotten Function (Kenya DPA Section 32 & 40)
CREATE OR REPLACE FUNCTION public.withdraw_learner_consent(
  p_learner_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_delete_res JSONB;
BEGIN
  v_delete_res := public.delete_learner_data(p_learner_id);
  RETURN v_delete_res || jsonb_build_object('consent_withdrawn', true);
END;
$$;

REVOKE ALL ON FUNCTION public.withdraw_learner_consent(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.withdraw_learner_consent(TEXT) TO authenticated, service_role;

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261027000001_audit_security_and_merge_hardening.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
-- START MIGRATION: 20261027000002_complete_schema_and_rpc_alignment.sql
-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

-- =============================================================================
-- Migration: 20261027000002_complete_schema_and_rpc_alignment.sql
-- Description:
--   Eliminates all static and live schema drift between application code
--   (adminService.ts, parentService.ts, apiRouter.ts), repository migrations,
--   and the live Supabase database (gvddvgscydjzpqffwxrn):
--   1. Admin & Governance tables present in live Supabase (admin_roles,
--      admin_audit_log, game_settings, mpesa_payments, notification_campaigns,
--      system_health, analytics_events).
--   2. Parent & Learner tables present in live Supabase (parent_profiles,
--      parent_link_codes, parent_link_failures, parent_controls, family_rewards,
--      learner_stats, badges, learner_badges, onboarding_state).
--   3. All 10 Admin & Parent RPC functions (admin_get_overview,
--      admin_search_users, admin_set_question_status, get_system_health,
--      parent_get_children_overview, parent_get_child_subject_progress,
--      create_parent_link_code, redeem_parent_link_code, start_trial,
--      get_my_today_minutes).
--   4. Hardens is_admin(), is_parent_of(), and delete_learner_data() to cover
--      every relation cleanly.
-- =============================================================================

-- -------------------------------------------------------------
-- 1. ADMIN & GOVERNANCE TABLES
-- -------------------------------------------------------------

-- A. admin_roles
CREATE TABLE IF NOT EXISTS public.admin_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'super_admin' CHECK (role IN ('super_admin', 'content_editor', 'support_agent', 'analyst')),
  permissions JSONB NOT NULL DEFAULT '["overview","content","analytics","reports","users","payments","game_settings","notifications","roles_audit"]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Update is_admin() so it ONLY trusts server-controlled authorities (NEVER user_metadata)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN (
    current_user IN ('postgres', 'supabase_admin', 'service_role') OR
    COALESCE(auth.jwt() ->> 'role', '') = 'service_role' OR
    COALESCE(auth.jwt() ->> 'role', '') = 'admin' OR
    COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin' OR
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    ) OR
    EXISTS (
      SELECT 1 FROM public.admin_roles ar
      WHERE ar.user_id = auth.uid()
        AND ar.role IN ('super_admin', 'content_editor', 'support_agent', 'analyst')
    )
  );
END;
$$;

-- Helper for super-admin governance operations (managing other administrators)
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RETURN (
    current_user IN ('postgres', 'supabase_admin', 'service_role') OR
    COALESCE(auth.jwt() ->> 'role', '') = 'service_role' OR
    COALESCE(auth.jwt() ->> 'role', '') = 'admin' OR
    COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin' OR
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    ) OR
    EXISTS (
      SELECT 1 FROM public.admin_roles ar
      WHERE ar.user_id = auth.uid()
        AND ar.role = 'super_admin'
    )
  );
END;
$$;

-- Prevent ordinary users from setting role = 'admin' in public.profiles via RLS or direct DML
DROP POLICY IF EXISTS profiles_insert ON public.profiles;
CREATE POLICY profiles_insert ON public.profiles
  FOR INSERT WITH CHECK (
    (id = auth.uid() AND COALESCE(role, 'learner') IN ('learner', 'parent', 'teacher'))
    OR public.is_admin()
  );

DROP POLICY IF EXISTS profiles_update ON public.profiles;
CREATE POLICY profiles_update ON public.profiles
  FOR UPDATE
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (
    (id = auth.uid() AND COALESCE(role, 'learner') IN ('learner', 'parent', 'teacher'))
    OR public.is_admin()
  );

CREATE OR REPLACE FUNCTION public.enforce_profile_role_security()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.role = 'admin' AND (TG_OP = 'INSERT' OR OLD.role IS DISTINCT FROM 'admin') THEN
    IF current_user NOT IN ('postgres', 'supabase_admin', 'service_role')
       AND COALESCE(auth.jwt() ->> 'role', '') <> 'service_role'
       AND NOT public.is_super_admin()
    THEN
      RAISE EXCEPTION 'Unauthorized: ordinary users cannot grant themselves admin role.'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_profile_role_security ON public.profiles;
CREATE TRIGGER trg_enforce_profile_role_security
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_profile_role_security();

ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS admin_roles_select ON public.admin_roles;
CREATE POLICY admin_roles_select ON public.admin_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

-- Only service_role or an existing super_admin acting on ANOTHER user may modify admin_roles
DROP POLICY IF EXISTS admin_roles_write ON public.admin_roles;
CREATE POLICY admin_roles_write ON public.admin_roles
  FOR ALL TO authenticated
  USING (
    COALESCE(auth.jwt() ->> 'role', '') = 'service_role'
    OR (public.is_super_admin() AND user_id IS DISTINCT FROM auth.uid())
  )
  WITH CHECK (
    COALESCE(auth.jwt() ->> 'role', '') = 'service_role'
    OR (public.is_super_admin() AND user_id IS DISTINCT FROM auth.uid())
  );

CREATE OR REPLACE FUNCTION public.enforce_admin_roles_security()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_target_user UUID;
BEGIN
  v_target_user := COALESCE(NEW.user_id, OLD.user_id);

  IF current_user IN ('postgres', 'supabase_admin', 'service_role')
     OR COALESCE(auth.jwt() ->> 'role', '') = 'service_role'
  THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Unauthorized: super_admin or service_role required to manage admin_roles.'
      USING ERRCODE = '42501';
  END IF;

  IF v_target_user IS NOT DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Unauthorized: administrators cannot grant or modify their own admin_roles entry.'
      USING ERRCODE = '42501';
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_admin_roles_security ON public.admin_roles;
CREATE TRIGGER trg_enforce_admin_roles_security
  BEFORE INSERT OR UPDATE OR DELETE ON public.admin_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_admin_roles_security();


-- B. admin_audit_log (matches live Supabase table name)
CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  admin_id TEXT,
  admin_name TEXT,
  action TEXT NOT NULL,
  target_entity TEXT,
  details TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_log_created ON public.admin_audit_log(created_at DESC);

ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS admin_audit_log_admin_select ON public.admin_audit_log;
CREATE POLICY admin_audit_log_admin_select ON public.admin_audit_log
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS admin_audit_log_admin_insert ON public.admin_audit_log;
CREATE POLICY admin_audit_log_admin_insert ON public.admin_audit_log
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

-- C. game_settings
CREATE TABLE IF NOT EXISTS public.game_settings (
  id INT PRIMARY KEY DEFAULT 1,
  base_xp_per_correct INT NOT NULL DEFAULT 15,
  speed_bonus_xp INT NOT NULL DEFAULT 10,
  streak_bonus_xp INT NOT NULL DEFAULT 5,
  max_hearts INT NOT NULL DEFAULT 5,
  heart_regen_minutes INT NOT NULL DEFAULT 30,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

ALTER TABLE public.game_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS game_settings_select_all ON public.game_settings;
CREATE POLICY game_settings_select_all ON public.game_settings
  FOR SELECT USING (true);

DROP POLICY IF EXISTS game_settings_admin_write ON public.game_settings;
CREATE POLICY game_settings_admin_write ON public.game_settings
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- D. mpesa_payments
CREATE TABLE IF NOT EXISTS public.mpesa_payments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  checkout_request_id TEXT NOT NULL,
  merchant_request_id TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  student_id TEXT,
  phone_number TEXT NOT NULL,
  amount_kes NUMERIC(10, 2) NOT NULL,
  mpesa_receipt_number TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SUCCESS', 'FAILED')),
  failure_reason TEXT,
  plan_id TEXT NOT NULL DEFAULT 'MONTHLY',
  raw_callback JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  completed_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_mpesa_payments_checkout_req ON public.mpesa_payments(checkout_request_id);
CREATE INDEX IF NOT EXISTS idx_mpesa_payments_created ON public.mpesa_payments(created_at DESC);

ALTER TABLE public.mpesa_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS mpesa_payments_select ON public.mpesa_payments;
CREATE POLICY mpesa_payments_select ON public.mpesa_payments
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS mpesa_payments_admin_write ON public.mpesa_payments;
CREATE POLICY mpesa_payments_admin_write ON public.mpesa_payments
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- E. notification_campaigns
CREATE TABLE IF NOT EXISTS public.notification_campaigns (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'BOTH' CHECK (channel IN ('PUSH', 'EMAIL', 'SMS', 'BOTH')),
  audience TEXT NOT NULL DEFAULT 'ALL_PARENTS',
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SCHEDULED', 'SENT', 'CANCELLED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_notification_campaigns_created ON public.notification_campaigns(created_at DESC);

ALTER TABLE public.notification_campaigns ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS notification_campaigns_admin_all ON public.notification_campaigns;
CREATE POLICY notification_campaigns_admin_all ON public.notification_campaigns
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- F. system_health & analytics_events (present in live Supabase)
CREATE TABLE IF NOT EXISTS public.system_health (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status TEXT NOT NULL DEFAULT 'HEALTHY',
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

ALTER TABLE public.system_health ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS system_health_admin_select ON public.system_health;
CREATE POLICY system_health_admin_select ON public.system_health
  FOR SELECT TO authenticated USING (public.is_admin());

CREATE TABLE IF NOT EXISTS public.analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id TEXT,
  event_type TEXT NOT NULL,
  event_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS analytics_events_admin_select ON public.analytics_events;
CREATE POLICY analytics_events_admin_select ON public.analytics_events
  FOR SELECT TO authenticated USING (public.is_admin());

-- -------------------------------------------------------------
-- 3. PARENT & LEARNER TABLES (Matches live Supabase schema)
-- -------------------------------------------------------------

-- A. parent_profiles, parent_link_codes, parent_link_failures
CREATE TABLE IF NOT EXISTS public.parent_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone_number TEXT,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

ALTER TABLE public.parent_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS parent_profiles_self_all ON public.parent_profiles;
CREATE POLICY parent_profiles_self_all ON public.parent_profiles
  FOR ALL TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

CREATE TABLE IF NOT EXISTS public.parent_link_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  child_learner_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  code TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACTIVE', 'REDEEMED', 'REVOKED', 'EXPIRED')),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_parent_link_codes_parent ON public.parent_link_codes(parent_user_id);
CREATE INDEX IF NOT EXISTS idx_parent_link_codes_code ON public.parent_link_codes(code);

ALTER TABLE public.parent_link_codes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS parent_link_codes_select ON public.parent_link_codes;
CREATE POLICY parent_link_codes_select ON public.parent_link_codes
  FOR SELECT TO authenticated
  USING (parent_user_id = auth.uid() OR child_learner_id = auth.uid() OR public.is_admin());

CREATE TABLE IF NOT EXISTS public.parent_link_failures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  attempted_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

ALTER TABLE public.parent_link_failures ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS parent_link_failures_admin_select ON public.parent_link_failures;
CREATE POLICY parent_link_failures_admin_select ON public.parent_link_failures
  FOR SELECT TO authenticated USING (public.is_admin());

-- Update is_parent_of(child_uuid UUID) to check profiles.parent_user_id and parent_link_codes
CREATE OR REPLACE FUNCTION public.is_parent_of(child_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = child_uuid AND parent_user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM public.parent_link_codes
      WHERE child_learner_id = child_uuid
        AND parent_user_id = auth.uid()
        AND status IN ('ACTIVE', 'REDEEMED')
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- B. parent_controls
CREATE TABLE IF NOT EXISTS public.parent_controls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id TEXT NOT NULL UNIQUE,
  parent_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  daily_limit_minutes INT DEFAULT 30 CHECK (daily_limit_minutes IS NULL OR (daily_limit_minutes >= 5 AND daily_limit_minutes <= 480)),
  quiet_hours_enabled BOOLEAN NOT NULL DEFAULT false,
  quiet_hours_start TEXT DEFAULT '21:00',
  quiet_hours_end TEXT DEFAULT '06:00',
  hidden_subject_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_parent_controls_learner ON public.parent_controls(learner_id);

ALTER TABLE public.parent_controls ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS parent_controls_select ON public.parent_controls;
CREATE POLICY parent_controls_select ON public.parent_controls
  FOR SELECT TO authenticated
  USING (
    learner_id = auth.uid()::text OR
    parent_id = auth.uid() OR
    (
      learner_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND public.is_parent_of(learner_id::uuid)
    ) OR
    public.is_admin()
  );

DROP POLICY IF EXISTS parent_controls_write ON public.parent_controls;
CREATE POLICY parent_controls_write ON public.parent_controls
  FOR ALL TO authenticated
  USING (
    parent_id = auth.uid() OR
    (
      learner_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND public.is_parent_of(learner_id::uuid)
    ) OR
    public.is_admin()
  )
  WITH CHECK (
    parent_id = auth.uid() OR
    (
      learner_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND public.is_parent_of(learner_id::uuid)
    ) OR
    public.is_admin()
  );

-- C. family_rewards (matches live Supabase table name)
CREATE TABLE IF NOT EXISTS public.family_rewards (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  learner_id TEXT NOT NULL,
  parent_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  trigger_type TEXT NOT NULL DEFAULT 'STREAK_DAYS' CHECK (trigger_type IN ('STREAK_DAYS', 'XP_TARGET', 'BADGE_COUNT', 'LESSONS_COMPLETED', 'CUSTOM')),
  trigger_value INT NOT NULL DEFAULT 7,
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'ACHIEVED', 'CLAIMED')),
  achieved_at TIMESTAMPTZ,
  claimed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_family_rewards_learner ON public.family_rewards(learner_id, created_at DESC);

ALTER TABLE public.family_rewards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS family_rewards_select ON public.family_rewards;
CREATE POLICY family_rewards_select ON public.family_rewards
  FOR SELECT TO authenticated
  USING (
    learner_id = auth.uid()::text OR
    parent_id = auth.uid() OR
    (
      learner_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND public.is_parent_of(learner_id::uuid)
    ) OR
    public.is_admin()
  );

DROP POLICY IF EXISTS family_rewards_write ON public.family_rewards;
CREATE POLICY family_rewards_write ON public.family_rewards
  FOR ALL TO authenticated
  USING (
    learner_id = auth.uid()::text OR
    parent_id = auth.uid() OR
    (
      learner_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND public.is_parent_of(learner_id::uuid)
    ) OR
    public.is_admin()
  )
  WITH CHECK (
    learner_id = auth.uid()::text OR
    parent_id = auth.uid() OR
    (
      learner_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND public.is_parent_of(learner_id::uuid)
    ) OR
    public.is_admin()
  );

-- D. learner_stats, badges, learner_badges, onboarding_state (present in live Supabase)
CREATE TABLE IF NOT EXISTS public.learner_stats (
  learner_id TEXT PRIMARY KEY,
  xp INT NOT NULL DEFAULT 0,
  coins INT NOT NULL DEFAULT 0,
  hearts INT NOT NULL DEFAULT 5,
  streak_days INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

ALTER TABLE public.learner_stats ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS learner_stats_select ON public.learner_stats;
CREATE POLICY learner_stats_select ON public.learner_stats
  FOR SELECT TO authenticated
  USING (learner_id = auth.uid()::text OR public.is_admin());

CREATE TABLE IF NOT EXISTS public.badges (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS badges_select_all ON public.badges;
CREATE POLICY badges_select_all ON public.badges FOR SELECT USING (true);

CREATE TABLE IF NOT EXISTS public.learner_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id TEXT NOT NULL,
  badge_id TEXT NOT NULL REFERENCES public.badges(id) ON DELETE CASCADE,
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  UNIQUE (learner_id, badge_id)
);

ALTER TABLE public.learner_badges ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS learner_badges_select ON public.learner_badges;
CREATE POLICY learner_badges_select ON public.learner_badges
  FOR SELECT TO authenticated
  USING (learner_id = auth.uid()::text OR public.is_admin());

CREATE TABLE IF NOT EXISTS public.onboarding_state (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  completed BOOLEAN NOT NULL DEFAULT false,
  current_step TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

ALTER TABLE public.onboarding_state ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS onboarding_state_self ON public.onboarding_state;
CREATE POLICY onboarding_state_self ON public.onboarding_state
  FOR ALL TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- -------------------------------------------------------------
-- 4. ADMIN & PARENT RPC FUNCTIONS
-- -------------------------------------------------------------

-- 1) admin_get_overview
CREATE OR REPLACE FUNCTION public.admin_get_overview()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_total_learners INT := 0;
  v_active_today INT := 0;
  v_total_questions INT := 0;
  v_pending_reviews INT := 0;
  v_open_reports INT := 0;
  v_total_revenue NUMERIC := 0;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Admin role required.' USING ERRCODE = '42501';
  END IF;

  SELECT COUNT(*)::INT INTO v_total_learners FROM public.profiles WHERE role = 'learner';
  SELECT COUNT(DISTINCT learner_id)::INT INTO v_active_today
    FROM public.attempts WHERE created_at >= CURRENT_DATE;
  SELECT COUNT(*)::INT INTO v_total_questions FROM public.questions;
  SELECT COUNT(*)::INT INTO v_pending_reviews
    FROM public.ai_question_candidates WHERE status = 'PENDING_REVIEW';
  SELECT COUNT(*)::INT INTO v_open_reports
    FROM public.reports WHERE status = 'OPEN';
  SELECT COALESCE(SUM(amount_kes), 0) INTO v_total_revenue
    FROM public.mpesa_payments WHERE status = 'SUCCESS';

  RETURN jsonb_build_object(
    'total_learners', v_total_learners,
    'active_today', v_active_today,
    'total_questions', v_total_questions,
    'pending_reviews', v_pending_reviews,
    'open_reports', v_open_reports,
    'total_revenue_kes', v_total_revenue,
    'system_health_status', CASE WHEN v_open_reports > 20 THEN 'DEGRADED' ELSE 'HEALTHY' END
  );
END;
$$;

-- 2) admin_search_users
CREATE OR REPLACE FUNCTION public.admin_search_users(p_query TEXT)
RETURNS TABLE (
  id TEXT,
  email TEXT,
  name TEXT,
  role TEXT,
  created_at TIMESTAMPTZ,
  xp INT,
  coins INT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_pattern TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Admin role required.' USING ERRCODE = '42501';
  END IF;

  IF p_query IS NULL OR LENGTH(TRIM(p_query)) < 3 THEN
    RETURN;
  END IF;

  v_pattern := '%' || LOWER(TRIM(p_query)) || '%';

  RETURN QUERY
  SELECT
    p.id::TEXT AS id,
    COALESCE(p.email, '')::TEXT AS email,
    COALESCE(p.display_name, 'Learner')::TEXT AS name,
    COALESCE(p.role, 'learner')::TEXT AS role,
    p.created_at,
    COALESCE(p.xp, 0)::INT AS xp,
    COALESCE(p.coins, 0)::INT AS coins
  FROM public.profiles p
  WHERE LOWER(COALESCE(p.display_name, '')) LIKE v_pattern
     OR LOWER(COALESCE(p.email, '')) LIKE v_pattern
     OR LOWER(p.id::TEXT) LIKE v_pattern
  ORDER BY p.created_at DESC
  LIMIT 50;
END;
$$;

-- 3) admin_set_question_status
CREATE OR REPLACE FUNCTION public.admin_set_question_status(
  p_question_id TEXT,
  p_status TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Admin role required.' USING ERRCODE = '42501';
  END IF;

  UPDATE public.questions
  SET content_status = p_status,
      updated_at = TIMEZONE('utc'::text, NOW())
  WHERE id = p_question_id;

  INSERT INTO public.admin_audit_log (admin_id, action, target_entity, details)
  VALUES (
    COALESCE(auth.uid()::text, 'service_role'),
    'SET_QUESTION_STATUS',
    p_question_id,
    'Updated content_status to ' || COALESCE(p_status, 'UNKNOWN')
  );

  RETURN jsonb_build_object(
    'success', true,
    'question_id', p_question_id,
    'status', p_status
  );
END;
$$;

-- 4) get_system_health
CREATE OR REPLACE FUNCTION public.get_system_health()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_open_reports INT := 0;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Admin role required.' USING ERRCODE = '42501';
  END IF;

  SELECT COUNT(*)::INT INTO v_open_reports FROM public.reports WHERE status = 'OPEN';

  RETURN jsonb_build_object(
    'status', CASE WHEN v_open_reports > 25 THEN 'DEGRADED' ELSE 'HEALTHY' END,
    'open_reports', v_open_reports,
    'checked_at', TIMEZONE('utc'::text, NOW())
  );
END;
$$;

-- 5) parent_get_children_overview
CREATE OR REPLACE FUNCTION public.parent_get_children_overview()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_parent_uid UUID;
  v_children JSONB;
BEGIN
  v_parent_uid := auth.uid();
  IF v_parent_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  SELECT COALESCE(jsonb_agg(child_row), '[]'::jsonb)
  INTO v_children
  FROM (
    SELECT DISTINCT ON (p.id)
      p.id::TEXT AS child_id,
      p.id::TEXT AS learner_id,
      p.display_name AS full_name,
      p.grade_id,
      p.avatar,
      COALESCE(p.level, 1) AS level,
      COALESCE(p.xp, 0) AS xp,
      COALESCE(p.coins, 0) AS coins,
      COALESCE(p.hearts, 5) AS hearts,
      COALESCE(p.streak_days, 0) AS streak_days,
      p.school_name,
      COALESCE((
        SELECT ROUND(SUM(a.time_ms) / 60000.0)::INT
        FROM public.attempts a
        WHERE a.learner_id = p.id::TEXT
          AND a.created_at >= (NOW() - INTERVAL '7 days')
      ), 0) AS total_study_minutes
    FROM public.profiles p
    LEFT JOIN public.parent_link_codes l
      ON l.child_learner_id = p.id AND l.status IN ('ACTIVE', 'REDEEMED')
    WHERE p.parent_user_id = v_parent_uid
      OR l.parent_user_id = v_parent_uid
    ORDER BY p.id
  ) child_row;

  RETURN v_children;
END;
$$;

-- 6) parent_get_child_subject_progress
CREATE OR REPLACE FUNCTION public.parent_get_child_subject_progress(
  p_child_id TEXT DEFAULT NULL,
  p_learner_id TEXT DEFAULT NULL,
  child_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_target TEXT;
  v_caller UUID;
  v_is_authorized BOOLEAN := false;
  v_progress JSONB;
BEGIN
  v_caller := auth.uid();
  v_target := COALESCE(p_child_id, p_learner_id, child_id);

  IF v_caller IS NULL OR v_target IS NULL THEN
    RAISE EXCEPTION 'Authentication and target child ID required.' USING ERRCODE = '42501';
  END IF;

  IF public.is_admin() OR v_caller::text = v_target THEN
    v_is_authorized := true;
  ELSIF v_target ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.is_parent_of(v_target::uuid)
  THEN
    v_is_authorized := true;
  END IF;

  IF NOT v_is_authorized THEN
    RAISE EXCEPTION 'Unauthorized: Not linked to this learner.' USING ERRCODE = '42501';
  END IF;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'subject_id', sm.learning_area_id,
      'subject_name', sm.skill_title,
      'progress_pct', sm.mastery_percentage,
      'needs_practice', (sm.mastery_percentage < 65),
      'mastery_status', sm.status
    )
  ), '[]'::jsonb)
  INTO v_progress
  FROM public.skill_mastery sm
  WHERE sm.learner_id = v_target;

  RETURN v_progress;
END;
$$;

-- 7) create_parent_link_code
CREATE OR REPLACE FUNCTION public.create_parent_link_code()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller UUID;
  v_code TEXT;
  v_expires TIMESTAMPTZ;
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required to create a parent link code.' USING ERRCODE = '42501';
  END IF;

  v_code := UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', '') FROM 1 FOR 6));
  v_expires := TIMEZONE('utc'::text, NOW()) + INTERVAL '15 minutes';

  INSERT INTO public.parent_link_codes (
    parent_user_id,
    code,
    status,
    expires_at
  ) VALUES (
    v_caller,
    v_code,
    'PENDING',
    v_expires
  );

  RETURN jsonb_build_object(
    'code', v_code,
    'expires_at', v_expires
  );
END;
$$;

-- 8) redeem_parent_link_code
CREATE OR REPLACE FUNCTION public.redeem_parent_link_code(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller UUID;
  v_clean_code TEXT;
  v_link RECORD;
  v_child_name TEXT := 'Your child';
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required to redeem a link code.' USING ERRCODE = '42501';
  END IF;

  v_clean_code := UPPER(TRIM(COALESCE(p_code, '')));
  IF LENGTH(v_clean_code) != 6 THEN
    RAISE EXCEPTION 'Link code must be exactly 6 characters.';
  END IF;

  SELECT * INTO v_link
  FROM public.parent_link_codes
  WHERE code = v_clean_code
     AND status = 'PENDING'
     AND (expires_at IS NULL OR expires_at > TIMEZONE('utc'::text, NOW()))
  ORDER BY created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    INSERT INTO public.parent_link_failures (user_id, attempted_code)
    VALUES (v_caller, v_clean_code);
    RAISE EXCEPTION 'Invalid or expired link code.';
  END IF;

  IF v_link.parent_user_id != v_caller THEN
    UPDATE public.parent_link_codes
    SET child_learner_id = v_caller,
        status = 'REDEEMED'
    WHERE id = v_link.id;

    UPDATE public.profiles
    SET parent_user_id = v_link.parent_user_id,
        updated_at = TIMEZONE('utc'::text, NOW())
    WHERE id = v_caller;

    SELECT COALESCE(display_name, 'Your child') INTO v_child_name
    FROM public.profiles WHERE id = v_caller;
  ELSE
    UPDATE public.parent_link_codes
    SET status = 'REDEEMED'
    WHERE id = v_link.id;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'child_name', v_child_name
  );
END;
$$;

-- 9) start_trial
CREATE OR REPLACE FUNCTION public.start_trial(p_learner_id TEXT DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller UUID;
  v_student_id TEXT;
  v_is_authorized BOOLEAN := false;
  v_existing INT := 0;
  v_expires TIMESTAMPTZ;
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required to start a trial.' USING ERRCODE = '42501';
  END IF;

  v_student_id := COALESCE(NULLIF(BTRIM(p_learner_id), ''), v_caller::text);

  IF public.is_admin()
     OR v_student_id = v_caller::text
     OR v_student_id = ('student-' || v_caller::text)
  THEN
    v_is_authorized := true;
  ELSIF v_student_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.is_parent_of(v_student_id::uuid)
  THEN
    v_is_authorized := true;
  END IF;

  IF NOT v_is_authorized THEN
    RAISE EXCEPTION 'Unauthorized: You may only start a trial for your own or linked child account.'
      USING ERRCODE = '42501';
  END IF;

  SELECT COUNT(*)::INT INTO v_existing
  FROM public.subscriptions
  WHERE (parent_user_id = v_caller OR student_id = v_student_id)
    AND plan_id = 'FREE_TRIAL';

  IF v_existing > 0 THEN
    RAISE EXCEPTION 'Free trial has already been used for this account.';
  END IF;

  v_expires := TIMEZONE('utc'::text, NOW()) + INTERVAL '7 days';

  INSERT INTO public.subscriptions (
    id,
    parent_user_id,
    student_id,
    student_ids,
    plan_id,
    status,
    start_date,
    expiry_date
  ) VALUES (
    'trial-' || replace(gen_random_uuid()::text, '-', ''),
    v_caller,
    v_student_id,
    ARRAY[v_student_id],
    'FREE_TRIAL',
    'ACTIVE',
    TIMEZONE('utc'::text, NOW()),
    v_expires
  );

  RETURN jsonb_build_object(
    'success', true,
    'trial_ends_at', v_expires
  );
END;
$$;

-- 10) get_my_today_minutes
CREATE OR REPLACE FUNCTION public.get_my_today_minutes(p_learner_id TEXT DEFAULT NULL)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_target TEXT;
  v_caller UUID;
  v_minutes INT := 0;
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Authentication required to view study minutes.' USING ERRCODE = '42501';
  END IF;

  v_target := COALESCE(NULLIF(BTRIM(p_learner_id), ''), v_caller::text);

  IF v_target IS NULL THEN
    RETURN 0;
  END IF;

  IF v_caller IS NOT NULL AND v_caller::text != v_target AND ('student-' || v_caller::text) != v_target AND NOT public.is_admin() THEN
    IF NOT (
      v_target ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND public.is_parent_of(v_target::uuid)
    ) THEN
      RAISE EXCEPTION 'Unauthorized to view study minutes for this learner.' USING ERRCODE = '42501';
    END IF;
  END IF;

  SELECT COALESCE(ROUND(SUM(time_ms) / 60000.0)::INT, 0)
  INTO v_minutes
  FROM public.attempts
  WHERE learner_id = v_target
    AND created_at >= CURRENT_DATE;

  RETURN v_minutes;
END;
$$;

-- -------------------------------------------------------------
-- 5. COMPLETE CHILD DATA ERASURE COVERAGE
-- -------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.delete_learner_data(
  p_learner_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_target_id TEXT;
  v_caller_uid UUID;
  v_is_authorized BOOLEAN := false;
  v_deleted_attempts INT := 0;
  v_deleted_reviews INT := 0;
  v_deleted_progress INT := 0;
  v_deleted_mastery INT := 0;
  v_deleted_reports INT := 0;
BEGIN
  v_caller_uid := auth.uid();

  IF p_learner_id IS NOT NULL THEN
    IF public.is_admin() OR (v_caller_uid IS NOT NULL AND (v_caller_uid::text = p_learner_id OR ('student-' || v_caller_uid::text) = p_learner_id)) THEN
      v_is_authorized := true;
    ELSIF v_caller_uid IS NOT NULL
      AND p_learner_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      AND public.is_parent_of(p_learner_id::uuid)
    THEN
      v_is_authorized := true;
    END IF;

    IF NOT v_is_authorized THEN
      RAISE EXCEPTION 'Unauthorized: You may only delete your own or your linked child''s data.'
        USING ERRCODE = '42501';
    END IF;

    v_target_id := p_learner_id;
  ELSIF v_caller_uid IS NOT NULL THEN
    v_target_id := v_caller_uid::text;
  ELSE
    RAISE EXCEPTION 'Unauthorized: Must be authenticated as learner, linked parent, or admin to delete learner data.'
      USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.attempts WHERE learner_id = v_target_id;
  GET DIAGNOSTICS v_deleted_attempts = ROW_COUNT;

  DELETE FROM public.review_queue WHERE learner_id = v_target_id;
  GET DIAGNOSTICS v_deleted_reviews = ROW_COUNT;

  DELETE FROM public.lesson_progress WHERE learner_id = v_target_id;
  GET DIAGNOSTICS v_deleted_progress = ROW_COUNT;

  DELETE FROM public.skill_mastery WHERE learner_id = v_target_id;
  GET DIAGNOSTICS v_deleted_mastery = ROW_COUNT;

  DELETE FROM public.reports WHERE learner_id = v_target_id;
  GET DIAGNOSTICS v_deleted_reports = ROW_COUNT;

  DELETE FROM public.daily_lesson_usage WHERE student_id = v_target_id;
  DELETE FROM public.weekly_learner_summaries WHERE learner_id = v_target_id;
  DELETE FROM public.parent_controls WHERE learner_id = v_target_id;
  DELETE FROM public.family_rewards WHERE learner_id = v_target_id;
  DELETE FROM public.learner_stats WHERE learner_id = v_target_id;
  DELETE FROM public.learner_badges WHERE learner_id = v_target_id;
  DELETE FROM public.analytics_events WHERE learner_id = v_target_id;

  IF v_target_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    DELETE FROM public.parent_link_codes WHERE child_learner_id = v_target_id::uuid;
    DELETE FROM public.onboarding_state WHERE user_id = v_target_id::uuid;
    DELETE FROM public.profiles WHERE id = v_target_id::uuid;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'deleted_learner_id', v_target_id,
    'deleted_counts', jsonb_build_object(
      'attempts', v_deleted_attempts,
      'review_queue', v_deleted_reviews,
      'lesson_progress', v_deleted_progress,
      'skill_mastery', v_deleted_mastery,
      'reports', v_deleted_reports
    ),
    'deleted_at', TIMEZONE('utc'::text, NOW())
  );
END;
$$;

-- -------------------------------------------------------------
-- 6. SECURITY DEFINER SEARCH_PATH & EXECUTE PRIVILEGE LOCKDOWN
-- -------------------------------------------------------------
REVOKE ALL ON FUNCTION public.admin_get_overview() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_overview() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_search_users(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_search_users(TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_set_question_status(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_question_status(TEXT, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_system_health() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_system_health() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.parent_get_children_overview() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.parent_get_children_overview() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.parent_get_child_subject_progress(TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.parent_get_child_subject_progress(TEXT, TEXT, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.create_parent_link_code() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_parent_link_code() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.redeem_parent_link_code(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_parent_link_code(TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.start_trial(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_trial(TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_my_today_minutes(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_today_minutes(TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.delete_learner_data(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_learner_data(TEXT) TO authenticated, service_role;

DO $$
BEGIN
  -- Lock down scheduled job & admin analytics SECURITY DEFINER functions defined in earlier migrations
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'run_nightly_maintenance') THEN
    EXECUTE 'ALTER FUNCTION public.run_nightly_maintenance() SET search_path = public, pg_temp';
    EXECUTE 'REVOKE ALL ON FUNCTION public.run_nightly_maintenance() FROM PUBLIC, anon, authenticated';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.run_nightly_maintenance() TO service_role';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'run_weekly_summaries') THEN
    EXECUTE 'ALTER FUNCTION public.run_weekly_summaries(DATE) SET search_path = public, pg_temp';
    EXECUTE 'REVOKE ALL ON FUNCTION public.run_weekly_summaries(DATE) FROM PUBLIC, anon, authenticated';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.run_weekly_summaries(DATE) TO service_role';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'generate_weekly_system_health_report') THEN
    EXECUTE 'ALTER FUNCTION public.generate_weekly_system_health_report() SET search_path = public, pg_temp';
    EXECUTE 'REVOKE ALL ON FUNCTION public.generate_weekly_system_health_report() FROM PUBLIC, anon, authenticated';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.generate_weekly_system_health_report() TO service_role';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'acquire_job_lock') THEN
    EXECUTE 'ALTER FUNCTION public.acquire_job_lock(TEXT, TEXT, INTEGER) SET search_path = public, pg_temp';
    EXECUTE 'REVOKE ALL ON FUNCTION public.acquire_job_lock(TEXT, TEXT, INTEGER) FROM PUBLIC, anon, authenticated';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.acquire_job_lock(TEXT, TEXT, INTEGER) TO service_role';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'release_job_lock') THEN
    EXECUTE 'ALTER FUNCTION public.release_job_lock(TEXT, TEXT) SET search_path = public, pg_temp';
    EXECUTE 'REVOKE ALL ON FUNCTION public.release_job_lock(TEXT, TEXT) FROM PUBLIC, anon, authenticated';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.release_job_lock(TEXT, TEXT) TO service_role';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_admin_open_reports') THEN
    EXECUTE 'ALTER FUNCTION public.get_admin_open_reports() SET search_path = public, pg_temp';
    EXECUTE 'REVOKE ALL ON FUNCTION public.get_admin_open_reports() FROM PUBLIC, anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.get_admin_open_reports() TO authenticated, service_role';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_admin_question_failure_rates') THEN
    EXECUTE 'ALTER FUNCTION public.get_admin_question_failure_rates(INT) SET search_path = public, pg_temp';
    EXECUTE 'REVOKE ALL ON FUNCTION public.get_admin_question_failure_rates(INT) FROM PUBLIC, anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.get_admin_question_failure_rates(INT) TO authenticated, service_role';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_admin_lesson_completion_rates') THEN
    EXECUTE 'ALTER FUNCTION public.get_admin_lesson_completion_rates() SET search_path = public, pg_temp';
    EXECUTE 'REVOKE ALL ON FUNCTION public.get_admin_lesson_completion_rates() FROM PUBLIC, anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.get_admin_lesson_completion_rates() TO authenticated, service_role';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_admin_daily_active_learners') THEN
    EXECUTE 'ALTER FUNCTION public.get_admin_daily_active_learners(INT) SET search_path = public, pg_temp';
    EXECUTE 'REVOKE ALL ON FUNCTION public.get_admin_daily_active_learners(INT) FROM PUBLIC, anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.get_admin_daily_active_learners(INT) TO authenticated, service_role';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'resolve_problem_report') THEN
    EXECUTE 'ALTER FUNCTION public.resolve_problem_report(UUID, TEXT) SET search_path = public, pg_temp';
    EXECUTE 'REVOKE ALL ON FUNCTION public.resolve_problem_report(UUID, TEXT) FROM PUBLIC, anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.resolve_problem_report(UUID, TEXT) TO authenticated, service_role';
  END IF;
END;
$$;

-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
-- END MIGRATION: 20261027000002_complete_schema_and_rpc_alignment.sql
-- <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<

