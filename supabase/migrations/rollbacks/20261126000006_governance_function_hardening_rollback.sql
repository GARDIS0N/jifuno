-- =============================================================================
-- Rollback: 20261126000006_governance_function_hardening_rollback.sql
-- For disposable staging snapshots only.
-- =============================================================================

ALTER FUNCTION public.enforce_content_review_governance() RESET search_path;
ALTER FUNCTION public.block_immutable_governance_mutation() RESET search_path;
GRANT EXECUTE ON FUNCTION public.enforce_content_review_governance() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.block_immutable_governance_mutation() TO PUBLIC;

ALTER FUNCTION public.has_admin_role(text[]) SET search_path = public;
ALTER FUNCTION public.is_any_governance_admin() SET search_path = public;
ALTER FUNCTION public.is_content_reviewer_admin() SET search_path = public;
ALTER FUNCTION public.can_publish_admin_content() SET search_path = public;
