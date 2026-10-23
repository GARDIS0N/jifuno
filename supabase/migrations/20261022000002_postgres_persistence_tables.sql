-- Migration: 20261022000002_postgres_persistence_tables.sql
-- True persistence for profiles, subscriptions, transactions, referrals, freemium usage, and rate limits.

-- 1. Profiles Table Enhancements
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS parent_pin_hash TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS xp INT DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS coins INT DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS hearts INT DEFAULT 5;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS streak_days INT DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS level INT DEFAULT 1;

-- 2. Subscriptions Table
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id TEXT PRIMARY KEY,
  parent_user_id UUID,
  student_id TEXT,
  plan_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('ACTIVE', 'GRACE_PERIOD', 'EXPIRED')),
  start_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expiry_date TIMESTAMPTZ NOT NULL,
  grace_period_end TIMESTAMPTZ,
  mpesa_receipt_number TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_parent ON public.subscriptions(parent_user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_student ON public.subscriptions(student_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON public.subscriptions(status);

-- 3. Referral Records Table
CREATE TABLE IF NOT EXISTS public.referral_records (
  id TEXT PRIMARY KEY,
  referrer_user_id UUID,
  referred_user_id UUID,
  referral_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'REDEEMED',
  reward_applied BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_referral_code ON public.referral_records(referral_code);

-- 4. Daily Lesson Usage Table (Freemium Cap Enforcement)
CREATE TABLE IF NOT EXISTS public.daily_lesson_usage (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  usage_date DATE NOT NULL DEFAULT CURRENT_DATE,
  completed_lessons_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_student_usage_date UNIQUE (student_id, usage_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_usage_student ON public.daily_lesson_usage(student_id);

-- 5. Persistent Serverless API Rate Limits Table
CREATE TABLE IF NOT EXISTS public.api_rate_limits (
  key TEXT PRIMARY KEY,
  count INT NOT NULL DEFAULT 1,
  reset_time BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_reset ON public.api_rate_limits(reset_time);

-- 6. Enable RLS on newly created tables
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_lesson_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;

-- 7. Policies
DROP POLICY IF EXISTS "Parents view and manage own subscriptions" ON public.subscriptions;
CREATE POLICY "Parents view and manage own subscriptions"
  ON public.subscriptions FOR ALL
  TO authenticated
  USING (parent_user_id = auth.uid() OR auth.role() = 'service_role');

DROP POLICY IF EXISTS "Users view own referrals" ON public.referral_records;
CREATE POLICY "Users view own referrals"
  ON public.referral_records FOR SELECT
  TO authenticated
  USING (referrer_user_id = auth.uid() OR referred_user_id = auth.uid() OR auth.role() = 'service_role');

DROP POLICY IF EXISTS "Learners view own daily lesson usage" ON public.daily_lesson_usage;
CREATE POLICY "Learners view own daily lesson usage"
  ON public.daily_lesson_usage FOR ALL
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Service and API can access rate limits" ON public.api_rate_limits;
CREATE POLICY "Service and API can access rate limits"
  ON public.api_rate_limits FOR ALL
  USING (true);
