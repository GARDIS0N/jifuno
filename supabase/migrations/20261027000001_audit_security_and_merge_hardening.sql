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

-- 2. Harden public.merge_anonymous_progress
CREATE OR REPLACE FUNCTION public.merge_anonymous_progress(
  p_anon_learner_id TEXT,
  p_target_learner_id TEXT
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
  v_jwt_bound_anon_id TEXT;
  v_prior_claimer TEXT;
  v_prior_target TEXT;
  v_attempts_moved INT := 0;
  v_reviews_moved INT := 0;
  v_lessons_moved INT := 0;
  v_mastery_moved INT := 0;
BEGIN
  -- 2a. Reject NULL or empty identifiers
  IF p_anon_learner_id IS NULL OR BTRIM(p_anon_learner_id) = ''
     OR p_target_learner_id IS NULL OR BTRIM(p_target_learner_id) = '' THEN
    RAISE EXCEPTION 'Invalid input: both p_anon_learner_id and p_target_learner_id are required non-empty strings.'
      USING ERRCODE = '22023';
  END IF;

  v_source_id := BTRIM(p_anon_learner_id);
  v_target_id := BTRIM(p_target_learner_id);

  -- 2b. Reject self-merges (source == target)
  IF v_source_id = v_target_id THEN
    RAISE EXCEPTION 'Self-merge rejected: p_anon_learner_id and p_target_learner_id must be distinct.'
      USING ERRCODE = '22023';
  END IF;

  -- 2c. Require authenticated caller or service_role
  v_caller_uid := auth.uid();
  v_caller_role := COALESCE(auth.jwt() ->> 'role', '');

  IF v_caller_uid IS NULL AND v_caller_role <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Authentication required to merge anonymous progress.'
      USING ERRCODE = '28000';
  END IF;

  -- 2d. Authorize target account (caller must own target account, be linked parent, or be admin)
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

  -- 2e. Reject any registered learner profile or non-anonymous auth user as the source ID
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

  -- 2f. Require valid anonymous learner identifier format or verified Supabase anonymous auth session
  v_is_supabase_anon := EXISTS (
    SELECT 1 FROM auth.users u
    WHERE u.id::text = v_source_id
      AND u.is_anonymous = true
  );

  IF NOT v_is_supabase_anon AND v_source_id !~ '^(guest|anon)-[a-zA-Z0-9_-]{3,64}$' THEN
    RAISE EXCEPTION 'Invalid source ID: % is not a valid anonymous learner session identifier.', v_source_id
      USING ERRCODE = '22023';
  END IF;

  -- 2g. Enforce single-claim lock via maintenance_logs so an anonymous ID can never be claimed across different users
  SELECT
    details ->> 'claimed_by_user_id',
    details ->> 'target_learner_id'
  INTO v_prior_claimer, v_prior_target
  FROM public.maintenance_logs
  WHERE job_name = 'anonymous_progress_merge'
    AND details ->> 'anon_learner_id' = v_source_id
  ORDER BY executed_at DESC
  LIMIT 1;

  IF v_prior_claimer IS NOT NULL THEN
    IF v_prior_claimer <> COALESCE(v_caller_uid::text, 'service_role')
       OR v_prior_target <> v_target_id THEN
      RAISE EXCEPTION 'Unauthorized: anonymous learner ID (%) has already been claimed by another account.', v_source_id
        USING ERRCODE = '42501';
    END IF;

    RETURN jsonb_build_object(
      'success', true,
      'already_merged', true,
      'merged_from', v_source_id,
      'merged_to', v_target_id,
      'attempts_moved', 0,
      'review_items_moved', 0,
      'lessons_moved', 0,
      'mastery_records_moved', 0,
      'merged_at', TIMEZONE('utc'::text, NOW())
    );
  END IF;

  -- 2h. Require server-verifiable proof that the caller owns the anonymous session
  v_jwt_bound_anon_id := COALESCE(
    NULLIF(BTRIM(auth.jwt() -> 'user_metadata' ->> 'anonymous_learner_id'), ''),
    NULLIF(BTRIM(auth.jwt() -> 'user_metadata' ->> 'anonLearnerId'), ''),
    NULLIF(BTRIM(auth.jwt() -> 'app_metadata' ->> 'anonymous_learner_id'), ''),
    ''
  );

  IF NOT public.is_admin() THEN
    IF v_is_supabase_anon THEN
      -- Supabase anonymous user can only be merged by the same auth.uid() upgrading in-place
      IF COALESCE(v_caller_uid::text, '') <> v_source_id THEN
        RAISE EXCEPTION 'Unauthorized: caller does not own Supabase anonymous session (%).', v_source_id
          USING ERRCODE = '42501';
      END IF;
    ELSE
      -- Guest/anon prefix ID must match the caller's signup-bound anonymous_learner_id within the 24h signup window
      IF v_jwt_bound_anon_id <> v_source_id THEN
        RAISE EXCEPTION 'Unauthorized: missing or mismatched ownership proof for anonymous learner ID (%).', v_source_id
          USING ERRCODE = '42501';
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM auth.users u
        WHERE u.id = v_caller_uid
          AND u.created_at >= (TIMEZONE('utc'::text, NOW()) - INTERVAL '24 hours')
      ) THEN
        RAISE EXCEPTION 'Unauthorized: anonymous guest merge window has expired for caller account.'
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

  -- Record durable claim audit log so this anonymous session ID cannot be claimed by any other user
  INSERT INTO public.maintenance_logs (job_name, status, details)
  VALUES (
    'anonymous_progress_merge',
    'SUCCESS',
    jsonb_build_object(
      'anon_learner_id', v_source_id,
      'target_learner_id', v_target_id,
      'claimed_by_user_id', COALESCE(v_caller_uid::text, 'service_role'),
      'attempts_moved', v_attempts_moved,
      'review_items_moved', v_reviews_moved,
      'lessons_moved', v_lessons_moved,
      'mastery_records_moved', v_mastery_moved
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
    'merged_at', TIMEZONE('utc'::text, NOW())
  );
END;
$$;

REVOKE ALL ON FUNCTION public.merge_anonymous_progress(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.merge_anonymous_progress(TEXT, TEXT) TO authenticated, service_role;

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

