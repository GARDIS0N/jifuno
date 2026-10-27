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

