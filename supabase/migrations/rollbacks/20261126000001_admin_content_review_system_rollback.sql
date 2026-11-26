-- =============================================================================
-- Rollback: 20261126000001_admin_content_review_system_rollback.sql
-- Description: Cleanly removes the Admin Content Review & Approval schema objects.
-- =============================================================================

DROP TABLE IF EXISTS public.content_review_audit_logs CASCADE;
DROP TABLE IF EXISTS public.content_review_versions CASCADE;
DROP TABLE IF EXISTS public.content_review_items CASCADE;

DROP FUNCTION IF EXISTS public.block_immutable_governance_mutation();
DROP FUNCTION IF EXISTS public.enforce_content_review_governance();
DROP FUNCTION IF EXISTS public.is_any_governance_admin();
DROP FUNCTION IF EXISTS public.is_content_reviewer_admin();
DROP FUNCTION IF EXISTS public.can_publish_admin_content();

ALTER TABLE public.admin_roles
  DROP COLUMN IF EXISTS can_publish_content;
