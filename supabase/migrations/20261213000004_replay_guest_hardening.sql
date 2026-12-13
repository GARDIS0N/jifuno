-- ============================================================================
-- Migration: 20261213000004_replay_guest_hardening.sql
-- Purpose:   Phase 17 — Close replay-protection and guest-grading gaps from
--            Phase 16:
--            1. Require authenticated auth.uid() for learner_submit_answer
--               (revoke anon EXECUTE so unauthenticated callers cannot
--               brute-force answers or harvest explanations).
--            2. Require non-null, min-8-char p_session_id and p_attempt_nonce
--               (rejects NULL/malformed replay identifiers with 22023).
--            3. Award points at most ONCE per (learner_id, question_id,
--               session_id) while still allowing legitimate pedagogical retries
--               on wrong answers.
--            4. Preserve all 12 CBE question types, including legacy opt-a..d
--               compatibility where needed, and non-revealing errors.
-- Safety:    Non-destructive. Preserves all 4,400 staging questions and all
--            existing attempts rows.
-- ============================================================================

-- Index to fast-check whether points were already awarded in this session
CREATE INDEX IF NOT EXISTS idx_attempts_learner_q_session_correct
  ON public.attempts (learner_id, question_id, session_id)
  WHERE is_correct = true AND points_awarded > 0;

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
  v_learner_id text;
  v_session text := nullif(trim(coalesce(p_session_id, '')), '');
  v_nonce text := nullif(trim(coalesce(p_attempt_nonce, '')), '');
  v_time_ms integer := greatest(0, least(coalesce(p_time_ms, 0), 3600000));
  v_is_correct boolean := false;
  v_points integer := 0;
  v_already_awarded boolean := false;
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
  -- 1. Strict authentication: reject anonymous / unauthenticated callers
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required for server-verified grading.'
      USING ERRCODE = '42501';
  END IF;
  v_learner_id := v_uid::text;

  -- 2. Strict input & replay identifier validation (reject NULL or short IDs)
  IF p_question_id IS NULL OR trim(p_question_id) = '' THEN
    RAISE EXCEPTION 'Question ID is required.' USING ERRCODE = '22023';
  END IF;

  IF v_session IS NULL OR char_length(v_session) < 8 OR char_length(v_session) > 128 THEN
    RAISE EXCEPTION 'Valid session_id (8-128 characters) is required.' USING ERRCODE = '22023';
  END IF;

  IF v_nonce IS NULL OR char_length(v_nonce) < 8 OR char_length(v_nonce) > 128 THEN
    RAISE EXCEPTION 'Valid attempt_nonce (8-128 characters) is required.' USING ERRCODE = '22023';
  END IF;

  -- 3. Strictly load PUBLISHED questions only (non-revealing error for unpublished/missing)
  SELECT * INTO v_q
  FROM public.questions
  WHERE id = p_question_id
    AND content_status = 'PUBLISHED';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Published question not found.' USING ERRCODE = 'P0002';
  END IF;

  -- 4. Replay protection: exact (learner, question, session, nonce) deduplication
  IF EXISTS (
    SELECT 1 FROM public.attempts a
    WHERE a.learner_id = v_learner_id
      AND a.question_id = p_question_id
      AND a.session_id = v_session
      AND a.attempt_nonce = v_nonce
  ) THEN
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

  -- 5. Private server-side grading across all 12 supported CBE question types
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

  -- 6. Award points at most ONCE per (learner_id, question_id, session_id)
  --    while still allowing retries on wrong answers.
  IF v_is_correct THEN
    SELECT EXISTS (
      SELECT 1 FROM public.attempts a
      WHERE a.learner_id = v_learner_id
        AND a.question_id = v_q.id
        AND a.session_id = v_session
        AND a.is_correct = true
        AND a.points_awarded > 0
    ) INTO v_already_awarded;
    v_points := CASE WHEN v_already_awarded THEN 0 ELSE coalesce(v_q.points, 10) END;
  ELSE
    v_points := 0;
  END IF;

  -- 7. Record authoritative attempt strictly under auth.uid()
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

-- Restrict server-authoritative grading strictly to authenticated users
REVOKE ALL ON FUNCTION public.learner_submit_answer(text, jsonb, text, text, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.learner_submit_answer(text, jsonb, text, text, integer) FROM anon;
GRANT EXECUTE ON FUNCTION public.learner_submit_answer(text, jsonb, text, text, integer) TO authenticated;
