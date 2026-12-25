-- =============================================================================
-- Migration: 20261126000005_payment_transactions_rls_and_admin_roles.sql
-- Description: Phase G2 Staging Security Remediation:
--   Task 1: Least-privilege RLS & grants on public.payment_transactions.
--           - Revokes all grants from anon (zero unauthenticated access).
--           - Revokes INSERT/UPDATE/DELETE/TRUNCATE from authenticated
--             (users cannot spoof verified payments or alter status).
--           - Enables RLS with read-only SELECT policies for:
--               (a) owner (user_id = auth.uid())
--               (b) authorized admins (super_admin, finance, support).
--           - M-Pesa callbacks continue executing server-side via service_role.
--   Task 2: Widens public.admin_roles role CHECK constraint to include
--           content_admin, read_only_admin, finance, and analyst while
--           preserving every existing valid role.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Task 1: Least-Privilege Security on public.payment_transactions
-- ---------------------------------------------------------------------------
REVOKE ALL ON public.payment_transactions FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.payment_transactions FROM authenticated;
GRANT SELECT ON public.payment_transactions TO authenticated;

ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'payment_transactions' AND policyname = 'payment_transactions_select_own'
  ) THEN
    CREATE POLICY payment_transactions_select_own ON public.payment_transactions
      FOR SELECT TO authenticated
      USING (user_id IS NOT NULL AND user_id = (SELECT auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'payment_transactions' AND policyname = 'payment_transactions_select_admin'
  ) THEN
    CREATE POLICY payment_transactions_select_admin ON public.payment_transactions
      FOR SELECT TO authenticated
      USING (public.has_admin_role(ARRAY['super_admin', 'finance', 'support']));
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- Task 2: Widen public.admin_roles role CHECK constraint (preserving all roles)
-- ---------------------------------------------------------------------------
ALTER TABLE public.admin_roles DROP CONSTRAINT IF EXISTS admin_roles_role_check;
ALTER TABLE public.admin_roles
  ADD CONSTRAINT admin_roles_role_check
  CHECK (role = ANY (ARRAY[
    'super_admin',
    'content_admin',
    'read_only_admin',
    'content_editor',
    'support',
    'finance',
    'analyst'
  ]));
