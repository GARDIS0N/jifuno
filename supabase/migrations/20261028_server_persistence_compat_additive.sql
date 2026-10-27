-- Applied to the live jifuno Supabase project on 2026-10-28 as "server_persistence_compat_additive".
-- Additive only. Lets the Express server's persistence layer work against the live schema.
-- Deliberately NOT included: subscriptions changes (live table differs from what the server expects),
-- profiles.parent_pin_hash, and the AI question generation tables.

-- 1. profiles: columns the server writes (consent, contact, progress)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS consent_agreed_at timestamptz,
  ADD COLUMN IF NOT EXISTS consent_version text DEFAULT '2026-10-12',
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS xp integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS coins integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS streak_days integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS level integer DEFAULT 1;
CREATE INDEX IF NOT EXISTS idx_profiles_consent_version ON public.profiles(consent_version);

-- 2. Server-only tables (RLS on, no policies: only the service role can use them)
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id text PRIMARY KEY,
  checkout_request_id text NOT NULL,
  merchant_request_id text,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  student_id text,
  plan_id text NOT NULL,
  amount_kes numeric(10,2) NOT NULL,
  phone_number text NOT NULL,
  status text NOT NULL CHECK (status IN ('PENDING','SUCCESS','FAILED')),
  payment_method text NOT NULL DEFAULT 'MPESA',
  mpesa_receipt_number text,
  failure_reason text,
  raw_callback jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_transactions_checkout_request_id ON public.payment_transactions(checkout_request_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_transactions_mpesa_receipt ON public.payment_transactions(mpesa_receipt_number) WHERE mpesa_receipt_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_payment_transactions_user_id ON public.payment_transactions(user_id);

CREATE TABLE IF NOT EXISTS public.referral_records (
  id text PRIMARY KEY,
  referrer_user_id uuid,
  referred_user_id uuid,
  referral_code text NOT NULL,
  status text NOT NULL DEFAULT 'REDEEMED',
  reward_applied boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_referral_code ON public.referral_records(referral_code);

CREATE TABLE IF NOT EXISTS public.daily_lesson_usage (
  id text PRIMARY KEY,
  student_id text NOT NULL,
  usage_date date NOT NULL DEFAULT CURRENT_DATE,
  completed_lessons_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT unique_student_usage_date UNIQUE (student_id, usage_date)
);
CREATE INDEX IF NOT EXISTS idx_daily_usage_student ON public.daily_lesson_usage(student_id);

CREATE TABLE IF NOT EXISTS public.api_rate_limits (
  key text PRIMARY KEY,
  count integer NOT NULL DEFAULT 1,
  reset_time bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rate_limits_reset ON public.api_rate_limits(reset_time);

ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_lesson_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.payment_transactions, public.referral_records, public.daily_lesson_usage, public.api_rate_limits FROM anon, authenticated;
