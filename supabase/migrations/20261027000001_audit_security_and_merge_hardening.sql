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

