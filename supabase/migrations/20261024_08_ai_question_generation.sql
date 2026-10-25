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
