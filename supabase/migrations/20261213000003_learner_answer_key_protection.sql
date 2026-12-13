-- ============================================================================
-- Migration: 20261213000003_learner_answer_key_protection.sql
-- Purpose:   Phase 15 — Eliminate direct learner/anon access to answer keys,
--            explanations, and internal review metadata on public.questions;
--            deliver published questions through a column-safe SECURITY DEFINER
--            RPC; and move answer validation + attempt recording to a trusted
--            server-side RPC with replay protection and anti-tampering on
--            public.attempts.
-- Safety:    Non-destructive. Preserves all 4,400 staging questions and
--            existing admin/parent/learner read access via controlled paths.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Lock down direct table access to public.questions for anon & learners
-- ----------------------------------------------------------------------------
-- Revoke all direct privileges from anon on public.questions (anon uses
-- learner_get_published_questions / learner_submit_answer instead).
REVOKE ALL ON TABLE public.questions FROM PUBLIC;
REVOKE ALL ON TABLE public.questions FROM anon;

-- Replace learner+admin SELECT policy with admin-only SELECT policy so
-- authenticated learners get 0 rows if they query /rest/v1/questions directly.
DROP POLICY IF EXISTS questions_select_published_or_admin ON public.questions;
DROP POLICY IF EXISTS questions_select_admin_only ON public.questions;
CREATE POLICY questions_select_admin_only
  ON public.questions
  FOR SELECT
  TO authenticated
  USING (
    public.is_any_governance_admin()
    OR public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- 2. Harden public.attempts against client score forging & replay attacks
-- ----------------------------------------------------------------------------
ALTER TABLE public.attempts
  ADD COLUMN IF NOT EXISTS session_id text,
  ADD COLUMN IF NOT EXISTS attempt_nonce text,
  ADD COLUMN IF NOT EXISTS points_awarded integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS graded_by text NOT NULL DEFAULT 'server';

-- Unique partial index to prevent replaying the same graded submission
CREATE UNIQUE INDEX IF NOT EXISTS idx_attempts_replay_guard
  ON public.attempts (learner_id, question_id, session_id, attempt_nonce)
  WHERE session_id IS NOT NULL AND attempt_nonce IS NOT NULL;

-- Revoke direct INSERT/UPDATE/DELETE/TRUNCATE on public.attempts from clients;
-- all new attempts MUST be created by the trusted server-side grading RPC.
REVOKE ALL ON TABLE public.attempts FROM PUBLIC;
REVOKE ALL ON TABLE public.attempts FROM anon;
REVOKE ALL ON TABLE public.attempts FROM authenticated;
GRANT SELECT ON TABLE public.attempts TO authenticated;

-- Drop direct client INSERT policy (no longer needed; RPC writes as definer)
DROP POLICY IF EXISTS attempts_insert ON public.attempts;

-- ----------------------------------------------------------------------------
-- 3. Learner-safe question delivery RPC (PUBLISHED only, ZERO answer keys)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.learner_get_published_questions(
  p_sub_strand_id text DEFAULT NULL,
  p_grade_id text DEFAULT NULL,
  p_question_ids text[] DEFAULT NULL,
  p_limit integer DEFAULT 20
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_limit integer := greatest(1, least(coalesce(p_limit, 20), 100));
  v_items jsonb;
BEGIN
  SELECT coalesce(jsonb_agg(item), '[]'::jsonb) INTO v_items
  FROM (
    SELECT jsonb_build_object(
      'id', q.id,
      'grade_id', q.grade_id,
      'sub_strand_id', q.sub_strand_id,
      'learning_outcome_id', q.learning_outcome_id,
      'type', q.type,
      'difficulty', q.difficulty,
      'points', q.points,
      'prompt', q.prompt,
      'swahili_prompt', q.swahili_prompt,
      'story_scenario', q.story_scenario,
      'swahili_story_scenario', q.swahili_story_scenario,
      'blank_template', q.blank_template,
      'hint', q.hint,
      'swahili_hint', q.swahili_hint,
      -- Strip any explanation / why_wrong / isCorrect keys from options;
      -- shuffle ORDERING options so array position never leaks correct_order_ids.
      'options', CASE
        WHEN q.type = 'ORDERING' AND jsonb_typeof(q.options) = 'array' THEN (
          SELECT coalesce(jsonb_agg(
            jsonb_build_object('id', opt ->> 'id', 'text', opt ->> 'text')
            ORDER BY md5(q.id || ':' || coalesce(opt ->> 'id', '') || ':' || random()::text)
          ), '[]'::jsonb)
          FROM jsonb_array_elements(q.options) opt
        )
        WHEN jsonb_typeof(q.options) = 'array' THEN (
          SELECT coalesce(jsonb_agg(
            jsonb_build_object('id', opt ->> 'id', 'text', opt ->> 'text')
          ), '[]'::jsonb)
          FROM jsonb_array_elements(q.options) opt
        )
        ELSE '[]'::jsonb
      END,
      -- For MATCHING, return left items and independently shuffled right items
      -- so leftId/rightId pairs are NEVER co-located in the response payload.
      'matching_left', CASE
        WHEN q.type = 'MATCHING' AND jsonb_typeof(q.matching_pairs) = 'array' THEN (
          SELECT coalesce(jsonb_agg(
            jsonb_build_object(
              'leftId', coalesce(mp ->> 'leftId', mp ->> 'left_id', mp ->> 'id'),
              'leftText', coalesce(mp ->> 'leftText', mp ->> 'left_text', mp ->> 'left')
            )
          ), '[]'::jsonb)
          FROM jsonb_array_elements(q.matching_pairs) mp
        )
        ELSE NULL
      END,
      'matching_right', CASE
        WHEN q.type = 'MATCHING' AND jsonb_typeof(q.matching_pairs) = 'array' THEN (
          SELECT coalesce(jsonb_agg(
            jsonb_build_object(
              'rightId', coalesce(mp ->> 'rightId', mp ->> 'right_id', mp ->> 'id'),
              'rightText', coalesce(mp ->> 'rightText', mp ->> 'right_text', mp ->> 'right')
            )
            ORDER BY md5(q.id || ':r:' || coalesce(mp ->> 'rightId', mp ->> 'id', '') || ':' || random()::text)
          ), '[]'::jsonb)
          FROM jsonb_array_elements(q.matching_pairs) mp
        )
        ELSE NULL
      END,
      -- Strictly allowlist non-sensitive UI metadata (strips numericAnswer, batch, internal QA, etc.)
      'metadata', jsonb_strip_nulls(jsonb_build_object(
        'unit', coalesce(q.metadata -> 'numericAnswer' ->> 'unit', q.metadata ->> 'unit'),
        'imageUrl', q.metadata ->> 'imageUrl',
        'audioUrl', q.metadata ->> 'audioUrl',
        'passage', q.metadata ->> 'passage',
        'imageLabelData', q.metadata -> 'imageLabelData'
      ))
    ) AS item
    FROM public.questions q
    WHERE q.content_status = 'PUBLISHED'
      AND (p_sub_strand_id IS NULL OR q.sub_strand_id = p_sub_strand_id)
      AND (p_grade_id IS NULL OR q.grade_id = p_grade_id)
      AND (p_question_ids IS NULL OR q.id = ANY(p_question_ids))
    ORDER BY q.id
    LIMIT v_limit
  ) sub;

  RETURN jsonb_build_object('items', v_items, 'count', jsonb_array_length(v_items));
END;
$$;

REVOKE ALL ON FUNCTION public.learner_get_published_questions(text, text, text[], integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.learner_get_published_questions(text, text, text[], integer) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. Server-side answer validation & attempt recording RPC
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.learner_submit_answer(
  p_question_id text,
  p_response jsonb,
  p_session_id text DEFAULT NULL,
  p_attempt_nonce text DEFAULT NULL,
  p_time_ms integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_q public.questions%ROWTYPE;
  v_uid uuid := (SELECT auth.uid());
  v_learner_id text := CASE WHEN v_uid IS NOT NULL THEN v_uid::text ELSE NULL END;
  v_session text := nullif(trim(coalesce(p_session_id, '')), '');
  v_nonce text := nullif(trim(coalesce(p_attempt_nonce, '')), '');
  v_time_ms integer := greatest(0, least(coalesce(p_time_ms, 0), 3600000));
  v_is_correct boolean := false;
  v_points integer := 0;
  v_is_replay boolean := false;
  v_resp_text text;
  v_resp_num numeric;
  v_expected_num numeric;
  v_tolerance numeric;
  v_resp_bool boolean;
  v_cleaned text;
  v_pair_count integer;
  v_matched_count integer;
  v_distinct_lefts integer;
  v_order_len integer;
BEGIN
  IF p_question_id IS NULL OR trim(p_question_id) = '' THEN
    RAISE EXCEPTION 'Question ID is required.' USING ERRCODE = '22023';
  END IF;

  -- Strictly load PUBLISHED questions only; never disclose existence of REVIEW/UNVERIFIED rows
  SELECT * INTO v_q
  FROM public.questions
  WHERE id = p_question_id
    AND content_status = 'PUBLISHED';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Published question not found.' USING ERRCODE = 'P0002';
  END IF;

  -- Replay protection for authenticated learners
  IF v_learner_id IS NOT NULL AND v_session IS NOT NULL AND v_nonce IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM public.attempts a
      WHERE a.learner_id = v_learner_id
        AND a.question_id = p_question_id
        AND a.session_id = v_session
        AND a.attempt_nonce = v_nonce
    ) THEN
      v_is_replay := true;
      SELECT a.is_correct INTO v_is_correct
      FROM public.attempts a
      WHERE a.learner_id = v_learner_id
        AND a.question_id = p_question_id
        AND a.session_id = v_session
        AND a.attempt_nonce = v_nonce
      LIMIT 1;

      RETURN jsonb_build_object(
        'question_id', v_q.id,
        'is_correct', v_is_correct,
        'points_awarded', 0,
        'is_replay', true,
        'explanation', v_q.explanation,
        'swahili_explanation', v_q.swahili_explanation,
        'hint', v_q.hint,
        'swahili_hint', v_q.swahili_hint
      );
    END IF;
  END IF;

  -- Private server-side grading for all supported question types
  IF v_q.type IN ('MULTIPLE_CHOICE', 'SCENARIO', 'IMAGE_LABEL', 'LISTEN_CHOOSE', 'READING_COMPREHENSION') THEN
    v_resp_text := lower(trim(coalesce(p_response #>> '{}', '')));
    v_is_correct := (
      v_q.correct_option_id IS NOT NULL
      AND v_resp_text <> ''
      AND v_resp_text = lower(trim(v_q.correct_option_id))
    );

  ELSIF v_q.type = 'TRUE_FALSE' THEN
    IF jsonb_typeof(p_response) = 'boolean' THEN
      v_resp_bool := (p_response #>> '{}')::boolean;
    ELSE
      v_resp_text := lower(trim(coalesce(p_response #>> '{}', '')));
      IF v_resp_text IN ('true', 'kweli', 'yes', 'ndiyo', 'opt-true') THEN
        v_resp_bool := true;
      ELSIF v_resp_text IN ('false', 'si kweli', 'no', 'hapana', 'opt-false') THEN
        v_resp_bool := false;
      ELSE
        v_resp_bool := NULL;
      END IF;
    END IF;
    v_is_correct := (v_q.correct_boolean IS NOT NULL AND v_resp_bool IS NOT NULL AND v_resp_bool = v_q.correct_boolean);

  ELSIF v_q.type IN ('FILL_BLANK', 'WORD_BUILDER') THEN
    v_resp_text := lower(trim(coalesce(p_response #>> '{}', '')));
    IF v_resp_text <> '' AND jsonb_typeof(v_q.fill_blank_answers) = 'array' THEN
      SELECT EXISTS (
        SELECT 1
        FROM jsonb_array_elements_text(v_q.fill_blank_answers) AS ans
        WHERE lower(trim(ans)) = v_resp_text
      ) INTO v_is_correct;
    END IF;

  ELSIF v_q.type IN ('NUMBER_ENTRY', 'KENYAN_MONEY') THEN
    v_resp_text := trim(coalesce(p_response #>> '{}', ''));
    v_cleaned := regexp_replace(
      regexp_replace(
        regexp_replace(v_resp_text, '^(?:kes|ksh)\.?\s*', '', 'i'),
        '[,\s]', '', 'g'
      ),
      '%$', ''
    );
    IF v_cleaned ~ '^[+-]?(?:\d+\.?\d*|\.\d+)$' THEN
      v_resp_num := v_cleaned::numeric;
    ELSE
      v_resp_num := NULL;
    END IF;

    IF v_q.metadata ? 'numericAnswer' AND (v_q.metadata -> 'numericAnswer' ? 'value') AND v_resp_num IS NOT NULL THEN
      v_expected_num := (v_q.metadata -> 'numericAnswer' ->> 'value')::numeric;
      v_tolerance := greatest(0::numeric, coalesce((v_q.metadata -> 'numericAnswer' ->> 'tolerance')::numeric, 0.000000001::numeric));
      v_is_correct := (abs(v_resp_num - v_expected_num) <= v_tolerance);
    ELSIF jsonb_typeof(v_q.fill_blank_answers) = 'array' THEN
      SELECT EXISTS (
        SELECT 1
        FROM jsonb_array_elements_text(v_q.fill_blank_answers) AS ans
        WHERE lower(trim(ans)) = lower(v_resp_text)
           OR (
             v_resp_num IS NOT NULL
             AND regexp_replace(regexp_replace(regexp_replace(trim(ans), '^(?:kes|ksh)\.?\s*', '', 'i'), '[,\s]', '', 'g'), '%$', '') ~ '^[+-]?(?:\d+\.?\d*|\.\d+)$'
             AND abs(v_resp_num - regexp_replace(regexp_replace(regexp_replace(trim(ans), '^(?:kes|ksh)\.?\s*', '', 'i'), '[,\s]', '', 'g'), '%$', '')::numeric) <= 0.000000001::numeric
           )
      ) INTO v_is_correct;
    END IF;

  ELSIF v_q.type = 'MATCHING' THEN
    IF jsonb_typeof(p_response) = 'array' AND jsonb_typeof(v_q.matching_pairs) = 'array' THEN
      v_pair_count := jsonb_array_length(v_q.matching_pairs);
      IF v_pair_count > 0 AND jsonb_array_length(p_response) = v_pair_count THEN
        -- Ensure unique leftIds (prevents repeating one valid pair N times)
        SELECT count(DISTINCT coalesce(r ->> 'leftId', r ->> 'left_id'))
        INTO v_distinct_lefts
        FROM jsonb_array_elements(p_response) r;

        SELECT count(*)
        INTO v_matched_count
        FROM jsonb_array_elements(p_response) r
        WHERE EXISTS (
          SELECT 1
          FROM jsonb_array_elements(v_q.matching_pairs) mp
          WHERE coalesce(r ->> 'leftId', r ->> 'left_id') = coalesce(mp ->> 'leftId', mp ->> 'left_id', mp ->> 'id')
            AND coalesce(r ->> 'rightId', r ->> 'right_id') = coalesce(mp ->> 'rightId', mp ->> 'right_id', mp ->> 'id')
        );

        v_is_correct := (v_distinct_lefts = v_pair_count AND v_matched_count = v_pair_count);
      END IF;
    END IF;

  ELSIF v_q.type = 'ORDERING' THEN
    IF jsonb_typeof(p_response) = 'array' AND jsonb_typeof(v_q.correct_order_ids) = 'array' THEN
      v_order_len := jsonb_array_length(v_q.correct_order_ids);
      IF v_order_len > 0 AND jsonb_array_length(p_response) = v_order_len THEN
        SELECT NOT EXISTS (
          SELECT 1
          FROM generate_series(0, v_order_len - 1) AS i
          WHERE coalesce(p_response ->> i, '') IS DISTINCT FROM coalesce(v_q.correct_order_ids ->> i, '')
        ) INTO v_is_correct;
      END IF;
    END IF;
  END IF;

  v_points := CASE WHEN v_is_correct THEN coalesce(v_q.points, 10) ELSE 0 END;

  -- Record attempt strictly under verified auth.uid()
  IF v_learner_id IS NOT NULL THEN
    INSERT INTO public.attempts (
      learner_id,
      question_id,
      is_correct,
      time_ms,
      session_id,
      attempt_nonce,
      points_awarded,
      graded_by
    ) VALUES (
      v_learner_id,
      v_q.id,
      v_is_correct,
      v_time_ms,
      v_session,
      v_nonce,
      v_points,
      'server_rpc'
    );
  END IF;

  RETURN jsonb_build_object(
    'question_id', v_q.id,
    'is_correct', v_is_correct,
    'points_awarded', v_points,
    'is_replay', false,
    'explanation', v_q.explanation,
    'swahili_explanation', v_q.swahili_explanation,
    'hint', v_q.hint,
    'swahili_hint', v_q.swahili_hint
  );
END;
$$;

REVOKE ALL ON FUNCTION public.learner_submit_answer(text, jsonb, text, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.learner_submit_answer(text, jsonb, text, text, integer) TO anon, authenticated;
