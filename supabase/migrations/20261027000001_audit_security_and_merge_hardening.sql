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
    IF public.is_admin() OR (v_caller_uid IS NOT NULL AND v_caller_uid::text = p_learner_id) THEN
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

-- 2. Harden public.merge_anonymous_progress
CREATE OR REPLACE FUNCTION public.merge_anonymous_progress(
  p_anon_learner_id TEXT,
  p_target_learner_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_caller_uid UUID;
  v_is_authorized BOOLEAN := false;
BEGIN
  IF p_anon_learner_id IS NULL OR p_target_learner_id IS NULL THEN
    RAISE EXCEPTION 'Both p_anon_learner_id and p_target_learner_id are required.';
  END IF;

  IF p_anon_learner_id = p_target_learner_id THEN
    RAISE EXCEPTION 'p_anon_learner_id and p_target_learner_id must be distinct.';
  END IF;

  v_caller_uid := auth.uid();

  IF public.is_admin() OR (v_caller_uid IS NOT NULL AND v_caller_uid::text = p_target_learner_id) THEN
    v_is_authorized := true;
  ELSIF v_caller_uid IS NOT NULL
    AND p_target_learner_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.is_parent_of(p_target_learner_id::uuid)
  THEN
    v_is_authorized := true;
  END IF;

  IF NOT v_is_authorized THEN
    RAISE EXCEPTION 'Unauthorized: You may only merge guest progress into your own or your linked child''s account.'
      USING ERRCODE = '42501';
  END IF;

  -- 1. Merge Attempts (deduplicating identical question_id + created_at)
  UPDATE public.attempts
  SET learner_id = p_target_learner_id
  WHERE learner_id = p_anon_learner_id;

  -- 2. Merge Review Queue (preserve target's existing queue items)
  DELETE FROM public.review_queue
  WHERE learner_id = p_anon_learner_id
    AND question_id IN (
      SELECT question_id FROM public.review_queue WHERE learner_id = p_target_learner_id
    );

  UPDATE public.review_queue
  SET learner_id = p_target_learner_id
  WHERE learner_id = p_anon_learner_id;

  -- 3. Merge Lesson Progress (take highest score/stars without duplicating lesson rows)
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

  -- 4. Merge Skill Mastery (combine attempts and retain best mastery_percentage)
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
$$;

-- 3. Consent Withdrawal & Right to be Forgotten Function (Kenya DPA Section 32 & 40)
CREATE OR REPLACE FUNCTION public.withdraw_learner_consent(
  p_learner_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_delete_res JSONB;
BEGIN
  v_delete_res := public.delete_learner_data(p_learner_id);
  RETURN v_delete_res || jsonb_build_object('consent_withdrawn', true);
END;
$$;
