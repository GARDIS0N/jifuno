-- ============================================================================
-- Rollback: 20261213000005_rpc_rate_limit_and_payload_guard_rollback.sql
-- Purpose:  Safe non-destructive rollback of Phase 19 rate-limit index.
--           Keeps fail-closed authentication and replay guards intact.
-- ============================================================================

DROP INDEX IF EXISTS public.idx_attempts_learner_created_at;
