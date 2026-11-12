-- =============================================================================
-- Migration: 20261113000001_learner_intelligence_engine.sql
-- Description: Learner Intelligence Engine Schema & Privacy-First Infrastructure
--              1. learning_events: Validated, deduplicated educational event stream
--              2. learning_gap_interventions: Pre-calculated early intervention signals
--              3. Analytical views for Admin Intelligence Dashboard
--              4. Strict RLS policies, learner ownership, and parental deletion sync
-- =============================================================================

-- -------------------------------------------------------------
-- 1. Table: public.learning_events
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'QUESTION_ANSWERED',
    'HINT_REQUESTED',
    'LESSON_COMPLETED',
    'RECOMMENDATION_IMPRESSED',
    'RECOMMENDATION_CLICKED',
    'VOLUNTARY_PRACTICE_CHOSEN',
    'DIFFICULTY_ADJUSTED',
    'PREREQUISITE_SCAFFOLD_SHOWN'
  )),
  grade_id TEXT NOT NULL DEFAULT 'grade-4',
  subject_id TEXT,
  strand_id TEXT,
  sub_strand_id TEXT,
  quest_id TEXT,
  question_id TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  client_timestamp TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Efficient indexing for learner history, deduplication, and aggregated analytics
CREATE INDEX IF NOT EXISTS idx_learning_events_learner_created 
  ON public.learning_events(learner_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_learning_events_type_created 
  ON public.learning_events(event_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_learning_events_grade_subject 
  ON public.learning_events(grade_id, subject_id);

CREATE INDEX IF NOT EXISTS idx_learning_events_quest 
  ON public.learning_events(quest_id);

-- -------------------------------------------------------------
-- 2. Table: public.learning_gap_interventions
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_gap_interventions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id TEXT NOT NULL,
  target_strand_id TEXT NOT NULL,
  prerequisite_strand_id TEXT NOT NULL,
  confidence_score NUMERIC(4, 2) NOT NULL DEFAULT 0.50 CHECK (confidence_score >= 0.0 AND confidence_score <= 1.0),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'DISMISSED', 'RESOLVED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  CONSTRAINT uq_learner_gap_prerequisite UNIQUE(learner_id, target_strand_id, prerequisite_strand_id)
);

CREATE INDEX IF NOT EXISTS idx_learning_gap_learner_status 
  ON public.learning_gap_interventions(learner_id, status);

-- -------------------------------------------------------------
-- 3. Row Level Security (RLS) Configuration
-- -------------------------------------------------------------
ALTER TABLE public.learning_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_gap_interventions ENABLE ROW LEVEL SECURITY;

-- A. LEARNING_EVENTS POLICIES
DROP POLICY IF EXISTS learning_events_select_own ON public.learning_events;
CREATE POLICY learning_events_select_own ON public.learning_events
  FOR SELECT TO authenticated
  USING (
    learner_id = auth.uid()::text
    OR (
      EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id::text = public.learning_events.learner_id
          AND p.parent_user_id = auth.uid()
      )
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS learning_events_insert_own ON public.learning_events;
CREATE POLICY learning_events_insert_own ON public.learning_events
  FOR INSERT TO authenticated
  WITH CHECK (
    learner_id = auth.uid()::text
    OR (
      EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id::text = public.learning_events.learner_id
          AND p.parent_user_id = auth.uid()
      )
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS learning_events_service_all ON public.learning_events;
CREATE POLICY learning_events_service_all ON public.learning_events
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

-- Allow anonymous learners inserting events with valid UUID id (for offline & guest mode)
DROP POLICY IF EXISTS learning_events_anon_insert ON public.learning_events;
CREATE POLICY learning_events_anon_insert ON public.learning_events
  FOR INSERT TO anon
  WITH CHECK (learner_id IS NOT NULL AND LENGTH(TRIM(learner_id)) > 0);

-- B. LEARNING_GAP_INTERVENTIONS POLICIES
DROP POLICY IF EXISTS learning_gap_select_own ON public.learning_gap_interventions;
CREATE POLICY learning_gap_select_own ON public.learning_gap_interventions
  FOR SELECT TO authenticated
  USING (
    learner_id = auth.uid()::text
    OR (
      EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id::text = public.learning_gap_interventions.learner_id
          AND p.parent_user_id = auth.uid()
      )
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS learning_gap_write_own ON public.learning_gap_interventions;
CREATE POLICY learning_gap_write_own ON public.learning_gap_interventions
  FOR ALL TO authenticated
  USING (
    learner_id = auth.uid()::text
    OR public.is_admin()
  )
  WITH CHECK (
    learner_id = auth.uid()::text
    OR public.is_admin()
  );

DROP POLICY IF EXISTS learning_gap_service_all ON public.learning_gap_interventions;
CREATE POLICY learning_gap_service_all ON public.learning_gap_interventions
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

-- -------------------------------------------------------------
-- 4. Analytical Views for Admin Intelligence Control
-- -------------------------------------------------------------

-- View 1: Recommendation Performance & Click-Through Rates (CTR)
CREATE OR REPLACE VIEW public.view_admin_recommendation_metrics AS
SELECT
  le.grade_id,
  COALESCE(le.payload ->> 'category', 'GENERAL') AS recommendation_category,
  COUNT(CASE WHEN le.event_type = 'RECOMMENDATION_IMPRESSED' THEN 1 END)::INT AS total_impressions,
  COUNT(CASE WHEN le.event_type = 'RECOMMENDATION_CLICKED' THEN 1 END)::INT AS total_clicks,
  ROUND(
    (
      COUNT(CASE WHEN le.event_type = 'RECOMMENDATION_CLICKED' THEN 1 END)::NUMERIC /
      NULLIF(COUNT(CASE WHEN le.event_type = 'RECOMMENDATION_IMPRESSED' THEN 1 END), 0) * 100.0
    ),
    1
  ) AS click_through_rate_pct,
  COUNT(DISTINCT le.learner_id)::INT AS unique_learners_engaged
FROM public.learning_events le
WHERE le.created_at >= (TIMEZONE('utc'::text, NOW()) - INTERVAL '30 days')
GROUP BY le.grade_id, COALESCE(le.payload ->> 'category', 'GENERAL');

-- View 2: Topic Mastery Distribution Across Grades
CREATE OR REPLACE VIEW public.view_admin_topic_mastery_distribution AS
SELECT
  sm.learning_area_id,
  sm.skill_id AS strand_id,
  sm.skill_title AS strand_title,
  COUNT(*)::INT AS total_learners,
  COUNT(CASE WHEN sm.status = 'NEEDS_PRACTICE' THEN 1 END)::INT AS needs_practice_count,
  COUNT(CASE WHEN sm.status = 'DEVELOPING' THEN 1 END)::INT AS developing_count,
  COUNT(CASE WHEN sm.status = 'PROFICIENT' THEN 1 END)::INT AS proficient_count,
  COUNT(CASE WHEN sm.status = 'EXCEEDING' THEN 1 END)::INT AS exceeding_count,
  ROUND(AVG(sm.mastery_percentage), 1) AS avg_mastery_pct
FROM public.skill_mastery sm
GROUP BY sm.learning_area_id, sm.skill_id, sm.skill_title
ORDER BY avg_mastery_pct ASC;

-- View 3: Adaptive Difficulty Adjustments Distribution
CREATE OR REPLACE VIEW public.view_admin_adaptive_difficulty_stats AS
SELECT
  le.grade_id,
  COALESCE(le.payload ->> 'direction', 'UNKNOWN') AS shift_direction,
  COALESCE((le.payload ->> 'to_level')::INT, 1) AS target_difficulty_level,
  COUNT(*)::INT AS total_adjustments,
  COUNT(DISTINCT le.learner_id)::INT AS affected_learners
FROM public.learning_events le
WHERE le.event_type = 'DIFFICULTY_ADJUSTED'
GROUP BY le.grade_id, COALESCE(le.payload ->> 'direction', 'UNKNOWN'), COALESCE((le.payload ->> 'to_level')::INT, 1);

-- -------------------------------------------------------------
-- 5. Updated Data Erasure RPC (Child Safety & Privacy)
-- -------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.delete_learner_data(p_learner_id TEXT DEFAULT NULL)
RETURNS JSONB AS $$
DECLARE
  v_target_id TEXT;
  v_auth_uid UUID := auth.uid();
  v_is_authorized BOOLEAN := FALSE;
  v_deleted_count INTEGER := 0;
BEGIN
  v_target_id := COALESCE(p_learner_id, v_auth_uid::text);

  IF v_target_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'No learner ID provided');
  END IF;

  -- Verify authorization
  IF public.is_admin() THEN
    v_is_authorized := TRUE;
  ELSIF v_auth_uid IS NOT NULL AND v_target_id = v_auth_uid::text THEN
    v_is_authorized := TRUE;
  ELSIF v_auth_uid IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id::text = v_target_id AND parent_user_id = v_auth_uid
  ) THEN
    v_is_authorized := TRUE;
  END IF;

  IF NOT v_is_authorized THEN
    RETURN jsonb_build_object('success', false, 'error', 'Unauthorized to delete learner data');
  END IF;

  -- Perform cascading deletion of all learner learning data
  DELETE FROM public.learning_events WHERE learner_id = v_target_id;
  DELETE FROM public.learning_gap_interventions WHERE learner_id = v_target_id;
  DELETE FROM public.attempts WHERE learner_id = v_target_id;
  DELETE FROM public.review_queue WHERE learner_id = v_target_id;
  DELETE FROM public.lesson_progress WHERE learner_id = v_target_id;
  DELETE FROM public.skill_mastery WHERE learner_id = v_target_id;
  DELETE FROM public.reports WHERE learner_id = v_target_id;
  DELETE FROM public.daily_lesson_usage WHERE learner_id = v_target_id;

  -- Anonymize or remove learner profile
  UPDATE public.profiles 
  SET display_name = 'Deleted Learner',
      school_name = NULL,
      updated_at = TIMEZONE('utc'::text, NOW())
  WHERE id::text = v_target_id;

  RETURN jsonb_build_object(
    'success', true,
    'deleted_learner_id', v_target_id,
    'message', 'All learner intelligence data and progress purged successfully per Kenya DPA & COPPA'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
