-- =============================================================================
-- Rollback: 20261126000003_generation_orchestrator_rollback.sql
-- =============================================================================

DROP TABLE IF EXISTS public.content_generation_events CASCADE;
DROP TABLE IF EXISTS public.content_generation_cost_ledger CASCADE;
DROP TABLE IF EXISTS public.content_generation_checkpoints CASCADE;
DROP TABLE IF EXISTS public.content_generation_jobs CASCADE;
