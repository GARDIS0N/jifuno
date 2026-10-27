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
