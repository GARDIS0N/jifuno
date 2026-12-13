-- ============================================================================
-- Rollback: 20261213000004_replay_guest_hardening_rollback.sql
-- Purpose:  Revert Phase 17 replay/guest hardening index safely while keeping
--           server-authoritative grading fail-closed (never reverts to
--           client-trusted grading or deletes attempts/questions).
-- ============================================================================

DROP INDEX IF EXISTS public.idx_attempts_learner_q_session_correct;
-- Intentionally keeps anon EXECUTE revoked on learner_submit_answer to fail closed.
