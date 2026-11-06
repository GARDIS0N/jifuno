-- =============================================================
-- JIFUNO — GUARDIAN MULTI-LEARNER PROFILES & HASHED LEARNER PIN
-- Migration: 20261105000001_guardian_multi_learner_profiles.sql
--
-- Architecture:
--   1. One Parent/Guardian account (auth.users) owns multiple child learner profiles
--      in `public.learner_profiles` WITHOUT creating child email accounts.
--   2. Learner PINs are hashed with pgcrypto (`crypt(pin, gen_salt('bf', 10))`) and
--      never stored or returned in plaintext.
--   3. Brute-force protection locks PIN verification for 15 minutes after 5 failed attempts.
--   4. Strict Row Level Security ensures parents and learners under a guardian session
--      can only access their own family's learner profiles and progress records.
-- =============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -------------------------------------------------------------
-- 1. LEARNER PROFILES TABLE (No child email accounts required)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learner_profiles (
  id TEXT PRIMARY KEY DEFAULT ('student-' || replace(gen_random_uuid()::text, '-', '')),
  parent_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 80),
  grade_id TEXT NOT NULL DEFAULT 'grade-4' CHECK (grade_id IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')),
  avatar TEXT NOT NULL DEFAULT '🦁',
  school_name TEXT DEFAULT 'Kenya CBC Academy',
  county TEXT DEFAULT 'Nairobi',
  religious_stream TEXT CHECK (religious_stream IS NULL OR religious_stream IN ('CRE', 'IRE', 'HRE')),
  pin_hash TEXT,
  pin_failed_attempts INT NOT NULL DEFAULT 0,
  pin_locked_until TIMESTAMPTZ,
  level INT NOT NULL DEFAULT 1,
  xp INT NOT NULL DEFAULT 0,
  coins INT NOT NULL DEFAULT 50,
  hearts INT NOT NULL DEFAULT 5,
  max_hearts INT NOT NULL DEFAULT 5,
  streak_days INT NOT NULL DEFAULT 1,
  last_active_date DATE DEFAULT CURRENT_DATE,
  streak_frozen BOOLEAN NOT NULL DEFAULT false,
  unlocked_world_ids JSONB NOT NULL DEFAULT '["world-math-kingdom", "world-science-lab"]'::jsonb,
  completed_mission_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  badges JSONB NOT NULL DEFAULT '[]'::jsonb,
  equipped_title TEXT NOT NULL DEFAULT 'Safari Scout',
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_learner_profiles_parent_uid
  ON public.learner_profiles(parent_user_id, created_at ASC);

ALTER TABLE public.learner_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS learner_profiles_select_guardian ON public.learner_profiles;
CREATE POLICY learner_profiles_select_guardian ON public.learner_profiles
  FOR SELECT TO authenticated
  USING (
    parent_user_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS learner_profiles_insert_guardian ON public.learner_profiles;
CREATE POLICY learner_profiles_insert_guardian ON public.learner_profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    parent_user_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS learner_profiles_update_guardian ON public.learner_profiles;
CREATE POLICY learner_profiles_update_guardian ON public.learner_profiles
  FOR UPDATE TO authenticated
  USING (
    parent_user_id = auth.uid()
    OR public.is_admin()
  )
  WITH CHECK (
    parent_user_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS learner_profiles_delete_guardian ON public.learner_profiles;
CREATE POLICY learner_profiles_delete_guardian ON public.learner_profiles
  FOR DELETE TO authenticated
  USING (
    parent_user_id = auth.uid()
    OR public.is_admin()
  );

-- -------------------------------------------------------------
-- 2. GUARDIAN OWNERSHIP HELPER FUNCTION
-- -------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_guardian_of_learner(p_learner_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL OR p_learner_id IS NULL OR btrim(p_learner_id) = '' THEN
    RETURN FALSE;
  END IF;

  IF v_uid::text = p_learner_id OR ('student-' || v_uid::text) = p_learner_id THEN
    RETURN TRUE;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.learner_profiles lp
    WHERE lp.id = p_learner_id
      AND lp.parent_user_id = v_uid
  ) THEN
    RETURN TRUE;
  END IF;

  IF p_learner_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
     AND public.is_parent_of(p_learner_id::uuid)
  THEN
    RETURN TRUE;
  END IF;

  RETURN FALSE;
END;
$$;

REVOKE ALL ON FUNCTION public.is_guardian_of_learner(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_guardian_of_learner(TEXT) TO authenticated, service_role;

-- -------------------------------------------------------------
-- 3. EXTEND LEARNER PROGRESS RLS FOR GUARDIAN-LINKED PROFILES
-- -------------------------------------------------------------
DROP POLICY IF EXISTS attempts_select_own ON public.attempts;
CREATE POLICY attempts_select_own ON public.attempts
  FOR SELECT TO authenticated
  USING (
    learner_id = auth.uid()::text
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS attempts_insert_own ON public.attempts;
CREATE POLICY attempts_insert_own ON public.attempts
  FOR INSERT TO authenticated
  WITH CHECK (
    learner_id = auth.uid()::text
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS review_queue_select_own ON public.review_queue;
CREATE POLICY review_queue_select_own ON public.review_queue
  FOR SELECT TO authenticated
  USING (
    learner_id = auth.uid()::text
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS review_queue_write_own ON public.review_queue;
CREATE POLICY review_queue_write_own ON public.review_queue
  FOR ALL TO authenticated
  USING (
    learner_id = auth.uid()::text
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  )
  WITH CHECK (
    learner_id = auth.uid()::text
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS lesson_progress_select_own ON public.lesson_progress;
CREATE POLICY lesson_progress_select_own ON public.lesson_progress
  FOR SELECT TO authenticated
  USING (
    learner_id = auth.uid()::text
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS lesson_progress_write_own ON public.lesson_progress;
CREATE POLICY lesson_progress_write_own ON public.lesson_progress
  FOR ALL TO authenticated
  USING (
    learner_id = auth.uid()::text
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  )
  WITH CHECK (
    learner_id = auth.uid()::text
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS skill_mastery_select_own ON public.skill_mastery;
CREATE POLICY skill_mastery_select_own ON public.skill_mastery
  FOR SELECT TO authenticated
  USING (
    learner_id = auth.uid()::text
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS skill_mastery_write_own ON public.skill_mastery;
CREATE POLICY skill_mastery_write_own ON public.skill_mastery
  FOR ALL TO authenticated
  USING (
    learner_id = auth.uid()::text
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  )
  WITH CHECK (
    learner_id = auth.uid()::text
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS parent_controls_select ON public.parent_controls;
CREATE POLICY parent_controls_select ON public.parent_controls
  FOR SELECT TO authenticated
  USING (
    learner_id = auth.uid()::text
    OR parent_id = auth.uid()
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS parent_controls_write ON public.parent_controls;
CREATE POLICY parent_controls_write ON public.parent_controls
  FOR ALL TO authenticated
  USING (
    parent_id = auth.uid()
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  )
  WITH CHECK (
    parent_id = auth.uid()
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS family_rewards_select ON public.family_rewards;
CREATE POLICY family_rewards_select ON public.family_rewards
  FOR SELECT TO authenticated
  USING (
    learner_id = auth.uid()::text
    OR parent_id = auth.uid()
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS family_rewards_write ON public.family_rewards;
CREATE POLICY family_rewards_write ON public.family_rewards
  FOR ALL TO authenticated
  USING (
    learner_id = auth.uid()::text
    OR parent_id = auth.uid()
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  )
  WITH CHECK (
    learner_id = auth.uid()::text
    OR parent_id = auth.uid()
    OR public.is_guardian_of_learner(learner_id)
    OR public.is_admin()
  );

-- -------------------------------------------------------------
-- 4. GUARDIAN RPCs FOR LEARNER PROFILE & PIN MANAGEMENT
-- -------------------------------------------------------------

-- 4A) Create a child learner profile under the authenticated parent
CREATE OR REPLACE FUNCTION public.parent_create_learner_profile(
  p_display_name TEXT,
  p_grade_id TEXT DEFAULT 'grade-4',
  p_avatar TEXT DEFAULT '🦁',
  p_pin TEXT DEFAULT NULL,
  p_school_name TEXT DEFAULT 'Kenya CBC Academy'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_parent_uid UUID;
  v_clean_name TEXT;
  v_clean_grade TEXT;
  v_clean_pin TEXT;
  v_pin_hash TEXT := NULL;
  v_created public.learner_profiles;
BEGIN
  v_parent_uid := auth.uid();
  IF v_parent_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to create a learner profile.' USING ERRCODE = '42501';
  END IF;

  v_clean_name := BTRIM(COALESCE(p_display_name, ''));
  IF char_length(v_clean_name) < 1 OR char_length(v_clean_name) > 80 THEN
    RAISE EXCEPTION 'Learner name must be between 1 and 80 characters.';
  END IF;

  v_clean_grade := LOWER(BTRIM(COALESCE(p_grade_id, 'grade-4')));
  IF v_clean_grade NOT IN ('grade-3', 'grade-4', 'grade-5', 'grade-6') THEN
    RAISE EXCEPTION 'Invalid grade_id. Must be grade-3, grade-4, grade-5, or grade-6.';
  END IF;

  v_clean_pin := NULLIF(BTRIM(COALESCE(p_pin, '')), '');
  IF v_clean_pin IS NOT NULL THEN
    IF v_clean_pin !~ '^[0-9]{4}$' THEN
      RAISE EXCEPTION 'Learner PIN must be exactly 4 digits.';
    END IF;
    v_pin_hash := extensions.crypt(v_clean_pin, extensions.gen_salt('bf', 10));
  END IF;

  -- Ensure parent profile role is marked as parent in public.profiles if present
  UPDATE public.profiles
  SET role = CASE WHEN role IN ('admin', 'super_admin') THEN role ELSE 'parent' END,
      updated_at = TIMEZONE('utc'::text, NOW())
  WHERE id = v_parent_uid;

  INSERT INTO public.learner_profiles (
    parent_user_id,
    display_name,
    grade_id,
    avatar,
    school_name,
    pin_hash
  ) VALUES (
    v_parent_uid,
    v_clean_name,
    v_clean_grade,
    COALESCE(NULLIF(BTRIM(p_avatar), ''), '🦁'),
    COALESCE(NULLIF(BTRIM(p_school_name), ''), 'Kenya CBC Academy'),
    v_pin_hash
  )
  RETURNING * INTO v_created;

  RETURN jsonb_build_object(
    'id', v_created.id,
    'child_id', v_created.id,
    'learner_id', v_created.id,
    'parent_user_id', v_created.parent_user_id,
    'full_name', v_created.display_name,
    'grade_id', v_created.grade_id,
    'avatar', v_created.avatar,
    'school_name', v_created.school_name,
    'level', v_created.level,
    'xp', v_created.xp,
    'coins', v_created.coins,
    'hearts', v_created.hearts,
    'streak_days', v_created.streak_days,
    'has_learner_pin', (v_created.pin_hash IS NOT NULL)
  );
END;
$$;

-- 4B) Set or update a learner's 4-digit PIN (Guardian only)
CREATE OR REPLACE FUNCTION public.parent_set_learner_pin(
  p_learner_id TEXT,
  p_new_pin TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_parent_uid UUID;
  v_clean_pin TEXT;
  v_pin_hash TEXT;
BEGIN
  v_parent_uid := auth.uid();
  IF v_parent_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  IF NOT public.is_guardian_of_learner(p_learner_id) AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Only the linked parent/guardian may change this learner PIN.' USING ERRCODE = '42501';
  END IF;

  v_clean_pin := BTRIM(COALESCE(p_new_pin, ''));
  IF v_clean_pin !~ '^[0-9]{4}$' THEN
    RAISE EXCEPTION 'Learner PIN must be exactly 4 digits.';
  END IF;

  v_pin_hash := extensions.crypt(v_clean_pin, extensions.gen_salt('bf', 10));

  UPDATE public.learner_profiles
  SET pin_hash = v_pin_hash,
      pin_failed_attempts = 0,
      pin_locked_until = NULL,
      updated_at = TIMEZONE('utc'::text, NOW())
  WHERE id = p_learner_id;

  RETURN jsonb_build_object(
    'success', true,
    'learner_id', p_learner_id,
    'has_learner_pin', true
  );
END;
$$;

-- 4C) Verify a learner's 4-digit PIN within an active guardian session (with brute-force lockout)
CREATE OR REPLACE FUNCTION public.verify_learner_pin(
  p_learner_id TEXT,
  p_pin TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_parent_uid UUID;
  v_profile public.learner_profiles;
  v_now TIMESTAMPTZ := TIMEZONE('utc'::text, NOW());
  v_new_attempts INT;
BEGIN
  v_parent_uid := auth.uid();
  IF v_parent_uid IS NULL THEN
    RAISE EXCEPTION 'Guardian authentication required before selecting a learner profile.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_profile
  FROM public.learner_profiles
  WHERE id = p_learner_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Learner profile not found.' USING ERRCODE = 'P0002';
  END IF;

  IF v_profile.parent_user_id != v_parent_uid AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Learner profile belongs to another family.' USING ERRCODE = '42501';
  END IF;

  -- Check brute-force lockout
  IF v_profile.pin_locked_until IS NOT NULL AND v_profile.pin_locked_until > v_now THEN
    RETURN jsonb_build_object(
      'success', false,
      'locked', true,
      'locked_until', v_profile.pin_locked_until,
      'error', 'Too many incorrect PIN attempts. Profile is temporarily locked for 15 minutes or until reset by a parent.'
    );
  END IF;

  -- If no PIN is configured on this profile, allow immediate access under guardian session
  IF v_profile.pin_hash IS NULL THEN
    RETURN jsonb_build_object(
      'success', true,
      'learner_id', v_profile.id,
      'full_name', v_profile.display_name,
      'grade_id', v_profile.grade_id,
      'avatar', v_profile.avatar
    );
  END IF;

  IF p_pin IS NULL OR BTRIM(p_pin) !~ '^[0-9]{4}$' OR v_profile.pin_hash != extensions.crypt(BTRIM(p_pin), v_profile.pin_hash) THEN
    v_new_attempts := COALESCE(v_profile.pin_failed_attempts, 0) + 1;
    UPDATE public.learner_profiles
    SET pin_failed_attempts = v_new_attempts,
        pin_locked_until = CASE WHEN v_new_attempts >= 5 THEN v_now + INTERVAL '15 minutes' ELSE NULL END,
        updated_at = v_now
    WHERE id = v_profile.id;

    RETURN jsonb_build_object(
      'success', false,
      'locked', (v_new_attempts >= 5),
      'remaining_attempts', GREATEST(0, 5 - v_new_attempts),
      'error', CASE
        WHEN v_new_attempts >= 5 THEN 'Too many incorrect PIN attempts. Profile locked for 15 minutes.'
        ELSE 'Incorrect 4-digit Learner PIN.'
      END
    );
  END IF;

  -- Success: reset failed attempts counter
  UPDATE public.learner_profiles
  SET pin_failed_attempts = 0,
      pin_locked_until = NULL,
      last_active_date = CURRENT_DATE,
      updated_at = v_now
  WHERE id = v_profile.id;

  RETURN jsonb_build_object(
    'success', true,
    'learner_id', v_profile.id,
    'full_name', v_profile.display_name,
    'grade_id', v_profile.grade_id,
    'avatar', v_profile.avatar
  );
END;
$$;

-- 4D) Update parent_get_children_overview to return both learner_profiles and legacy linked profiles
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
    SELECT
      lp.id AS child_id,
      lp.id AS learner_id,
      lp.display_name AS full_name,
      lp.grade_id,
      lp.avatar,
      lp.level,
      lp.xp,
      lp.coins,
      lp.hearts,
      lp.streak_days,
      lp.school_name,
      (lp.pin_hash IS NOT NULL) AS has_learner_pin,
      COALESCE((
        SELECT ROUND(SUM(a.time_ms) / 60000.0)::INT
        FROM public.attempts a
        WHERE a.learner_id = lp.id
          AND a.created_at >= (NOW() - INTERVAL '7 days')
      ), 0) AS total_study_minutes
    FROM public.learner_profiles lp
    WHERE lp.parent_user_id = v_parent_uid

    UNION ALL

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
      false AS has_learner_pin,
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
    ORDER BY child_id
  ) child_row;

  RETURN v_children;
END;
$$;

REVOKE ALL ON FUNCTION public.parent_create_learner_profile(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.parent_create_learner_profile(TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.parent_set_learner_pin(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.parent_set_learner_pin(TEXT, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.verify_learner_pin(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verify_learner_pin(TEXT, TEXT) TO authenticated, service_role;
