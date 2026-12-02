-- =============================================================================
-- Phase G: Staging Migration & RLS Verification Script (READ-ONLY / SAFE CHECK)
-- Run ONLY against an isolated STAGING Supabase database after applying:
--   1. 20261126000001_admin_content_review_system.sql
--   2. 20261126000002_curriculum_inventory_and_acquisition_queue.sql
--   3. 20261126000003_generation_orchestrator.sql
--   4. 20261126000004_phase_f_governance_hardening.sql
-- =============================================================================

-- 1. Verify all 9 governance tables exist with RLS enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'admin_roles',
    'content_review_items',
    'content_review_versions',
    'content_review_audit_logs',
    'curriculum_inventory_records',
    'curriculum_acquisition_queue',
    'content_generation_jobs',
    'content_generation_checkpoints',
    'content_generation_cost_ledger',
    'content_generation_events'
  )
ORDER BY tablename;

-- 2. Verify immutability & governance triggers are attached
SELECT tgname, tgrelid::regclass AS table_name, tgenabled
FROM pg_trigger
WHERE NOT tgisinternal
  AND tgname IN (
    'trg_enforce_content_review_governance',
    'trg_immutable_content_review_versions',
    'trg_immutable_content_review_audit_logs',
    'trg_immutable_gen_cost_ledger',
    'trg_immutable_gen_events'
  )
ORDER BY tgname;

-- 3. Verify unique idempotency & duplicate-publish indexes exist
SELECT indexname, tablename
FROM pg_indexes
WHERE schemaname = 'public'
  AND indexname IN (
    'uq_content_review_published_hash',
    'uq_content_review_published_version_id',
    'uq_active_generation_job_scope'
  )
ORDER BY indexname;

-- 4. Verify zero UPDATE/DELETE RLS policies on immutable audit & cost tables
SELECT tablename, policyname, cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('content_review_audit_logs', 'content_generation_cost_ledger', 'content_generation_events')
  AND cmd IN ('UPDATE', 'DELETE');
