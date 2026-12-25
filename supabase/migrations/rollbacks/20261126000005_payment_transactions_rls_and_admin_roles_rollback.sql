-- =============================================================================
-- Rollback: 20261126000005_payment_transactions_rls_and_admin_roles_rollback.sql
-- WARNING: Do not disable RLS on payment_transactions in production.
--          This rollback restores prior policies/constraints only for
--          disposable staging snapshot verification.
-- =============================================================================

DROP POLICY IF EXISTS payment_transactions_select_admin ON public.payment_transactions;
DROP POLICY IF EXISTS payment_transactions_select_own ON public.payment_transactions;

ALTER TABLE public.admin_roles DROP CONSTRAINT IF EXISTS admin_roles_role_check;
ALTER TABLE public.admin_roles
  ADD CONSTRAINT admin_roles_role_check
  CHECK (role = ANY (ARRAY['super_admin', 'content_editor', 'support']));
