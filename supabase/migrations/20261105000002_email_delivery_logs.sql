-- ==============================================================================
-- Migration: 20261105000002_email_delivery_logs.sql
-- Purpose:
--   1. Create `public.email_delivery_logs` table for auditing Resend transactional
--      email dispatch outcomes (`parent_verification`, `password_reset`, `welcome`,
--      `security_notification`, `administrative_report`, `learner_summary`).
--   2. Enforce strict Row Level Security (RLS) so only administrators (`public.is_admin()`)
--      and server-side `service_role` can inspect or insert email delivery logs.
--   3. Never store raw HTML bodies, verification tokens, or sensitive credentials.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.email_delivery_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_email TEXT NOT NULL,
  template_type TEXT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT NOT NULL CHECK (
    status IN (
      'NOT_CONFIGURED',
      'DUPLICATE_SUPPRESSED',
      'QUEUED',
      'ACCEPTED',
      'DELIVERED',
      'FAILED',
      'SKIPPED_REPORT_FAILED',
      'SKIPPED_OPT_IN_REQUIRED'
    )
  ),
  provider TEXT NOT NULL DEFAULT 'resend',
  provider_message_id TEXT,
  idempotency_key TEXT,
  error_message TEXT,
  dispatched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_email_delivery_logs_recipient
  ON public.email_delivery_logs(recipient_email);

CREATE INDEX IF NOT EXISTS idx_email_delivery_logs_template_status
  ON public.email_delivery_logs(template_type, status);

CREATE INDEX IF NOT EXISTS idx_email_delivery_logs_dispatched_at
  ON public.email_delivery_logs(dispatched_at DESC);

ALTER TABLE public.email_delivery_logs ENABLE ROW LEVEL SECURITY;

-- Ensure public.is_admin() helper exists before applying policies
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_roles
    WHERE user_id = auth.uid()
    AND role IN ('admin', 'super_admin')
  );
$$;

DROP POLICY IF EXISTS "Admins can view email delivery logs" ON public.email_delivery_logs;
CREATE POLICY "Admins can view email delivery logs"
  ON public.email_delivery_logs
  FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Service role and admins can insert email delivery logs" ON public.email_delivery_logs;
CREATE POLICY "Service role and admins can insert email delivery logs"
  ON public.email_delivery_logs
  FOR INSERT
  WITH CHECK (public.is_admin() OR auth.role() = 'service_role');
