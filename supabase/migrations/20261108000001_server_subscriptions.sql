-- server_subscriptions: durable storage for the Express server's subscriptions.
--
-- STATUS: NOT YET APPLIED to the live jifuno project. Review, then apply BEFORE deploying the
-- server change that writes to it (try it on a Supabase branch first).
--
-- Why a new table: the live public.subscriptions is the parent-dashboard table (PK parent_id, plan in
-- trial/weekly/monthly, current_period_end). The server needs a different shape (per-learner coverage,
-- plan ids such as TERMLY / FAMILY_MONTHLY, grace period), so every server write to public.subscriptions
-- failed and subscriptions only ever lived in one serverless instance's memory.
--
-- Additive only: public.subscriptions, start_trial() and has_active_subscription() are not changed.
-- A trigger mirrors active/expired state into public.subscriptions so the parent dashboard stays right.

CREATE TABLE IF NOT EXISTS public.server_subscriptions (
  id text PRIMARY KEY,
  parent_user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  student_ids text[] NOT NULL DEFAULT '{}',
  plan_id text NOT NULL,
  status text NOT NULL CHECK (status IN ('FREE', 'ACTIVE', 'GRACE_PERIOD', 'EXPIRED')),
  start_date timestamptz NOT NULL,
  expiry_date timestamptz NOT NULL,
  grace_period_end timestamptz,
  auto_renew boolean NOT NULL DEFAULT true,
  last_payment_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_server_subscriptions_student_ids
  ON public.server_subscriptions USING gin (student_ids);

-- Server-only, like payment_transactions: RLS on, no policies, no client grants.
ALTER TABLE public.server_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.server_subscriptions FROM anon, authenticated;

-- Mirror into the parent-dashboard table so has_active_subscription() reflects server payments.
-- The plan label there is coarse (WEEKLY -> weekly, everything else -> monthly) because its CHECK only
-- allows trial/weekly/monthly; current_period_end carries the real expiry, which is what access uses.
-- Never blocks the server write: a mirror failure only raises a warning.
CREATE OR REPLACE FUNCTION public.mirror_server_subscription()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
begin
  begin
    insert into public.subscriptions (parent_id, plan, status, current_period_end, mpesa_receipt, updated_at)
    values (
      new.parent_user_id,
      case when new.plan_id = 'WEEKLY' then 'weekly' else 'monthly' end,
      case when new.status in ('ACTIVE', 'GRACE_PERIOD') then 'active' else 'expired' end,
      new.expiry_date,
      (select pt.mpesa_receipt_number from public.payment_transactions pt where pt.id = new.last_payment_id),
      now()
    )
    on conflict (parent_id) do update set
      plan = excluded.plan,
      status = excluded.status,
      current_period_end = excluded.current_period_end,
      mpesa_receipt = coalesce(excluded.mpesa_receipt, public.subscriptions.mpesa_receipt),
      updated_at = now();
  exception when others then
    raise warning 'mirror_server_subscription failed for %: %', new.parent_user_id, sqlerrm;
  end;
  return new;
end;
$$;

REVOKE ALL ON FUNCTION public.mirror_server_subscription() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_mirror_server_subscription ON public.server_subscriptions;
CREATE TRIGGER trg_mirror_server_subscription
  AFTER INSERT OR UPDATE ON public.server_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.mirror_server_subscription();
