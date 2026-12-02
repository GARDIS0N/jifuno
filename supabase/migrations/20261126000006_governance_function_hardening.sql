-- =============================================================================
-- Migration: 20261126000006_governance_function_hardening.sql
-- Description: Phase G2.1 — Pin explicit safe search_path (public, pg_temp) on
--   Phase G governance trigger functions and SECURITY DEFINER admin helper
--   functions, and revoke direct PUBLIC/anon/authenticated RPC EXECUTE on
--   trigger-only functions.
--   Legacy baseline functions (2026-11-05) are intentionally NOT mass-modified
--   here pending dedicated dependency review.
-- =============================================================================

-- 1. Pin explicit search_path on Phase G governance trigger functions
ALTER FUNCTION public.enforce_content_review_governance()
  SET search_path = public, pg_temp;

ALTER FUNCTION public.block_immutable_governance_mutation()
  SET search_path = public, pg_temp;

-- 2. Revoke direct PostgREST RPC EXECUTE on trigger-only functions
REVOKE ALL ON FUNCTION public.enforce_content_review_governance() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.block_immutable_governance_mutation() FROM PUBLIC, anon, authenticated;

-- 3. Tighten search_path on Phase G SECURITY DEFINER governance helper functions
--    to explicitly include pg_temp last (preventing search_path hijacking).
--    Note: EXECUTE grants are preserved for authenticated/RLS policy evaluation.
ALTER FUNCTION public.has_admin_role(text[])
  SET search_path = public, pg_temp;

ALTER FUNCTION public.is_any_governance_admin()
  SET search_path = public, pg_temp;

ALTER FUNCTION public.is_content_reviewer_admin()
  SET search_path = public, pg_temp;

ALTER FUNCTION public.can_publish_admin_content()
  SET search_path = public, pg_temp;
