-- =============================================================================
-- Migration: 20261126000003_generation_orchestrator.sql
-- Depends on:
--   - 20261126000001_admin_content_review_system.sql (admin helper fns & immutability trigger)
--   - 20261126000002_curriculum_inventory_and_acquisition_queue.sql (curriculum inventory)
-- Description: Phase C — Production-Grade Curriculum Generation Orchestrator.
--   1. public.content_generation_jobs (persistent jobs, concurrency locks,
--      duplicate active-job protection, zero-spend dry-run default).
--   2. public.content_generation_checkpoints (per-unit atomic checkpoints with
--      UNIQUE (idempotency_key) preventing duplicate content on restart).
--   3. public.content_generation_cost_ledger (immutable append-only ledger
--      strictly separating actual vs estimated cost).
--   4. public.content_generation_events (append-only structured observability).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Persistent Generation Jobs
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.content_generation_jobs (
  id TEXT PRIMARY KEY,
  scope_dedup_key TEXT NOT NULL,
  grade_id TEXT,
  learning_area_code TEXT,
  strand_code TEXT,
  sub_strand_code TEXT,
  inventory_record_ids TEXT[] NOT NULL DEFAULT '{}'::text[],
  status TEXT NOT NULL DEFAULT 'QUEUED'
    CHECK (status IN (
      'QUEUED',
      'RUNNING',
      'PAUSED',
      'COMPLETED',
      'FAILED',
      'CANCELLED',
      'NEEDS_ADMIN_ATTENTION'
    )),
  total_expected_units INTEGER NOT NULL DEFAULT 0 CHECK (total_expected_units >= 0),
  completed_units INTEGER NOT NULL DEFAULT 0 CHECK (completed_units >= 0),
  failed_units INTEGER NOT NULL DEFAULT 0 CHECK (failed_units >= 0),
  pending_units INTEGER NOT NULL DEFAULT 0 CHECK (pending_units >= 0),
  retry_count INTEGER NOT NULL DEFAULT 0 CHECK (retry_count >= 0),
  -- Safe batching & retry configuration
  batch_size INTEGER NOT NULL DEFAULT 5 CHECK (batch_size >= 1 AND batch_size <= 50),
  max_concurrency INTEGER NOT NULL DEFAULT 2 CHECK (max_concurrency >= 1 AND max_concurrency <= 10),
  max_retries INTEGER NOT NULL DEFAULT 3 CHECK (max_retries >= 0 AND max_retries <= 10),
  unit_timeout_ms INTEGER NOT NULL DEFAULT 30000 CHECK (unit_timeout_ms >= 1000),
  backoff_base_ms INTEGER NOT NULL DEFAULT 500 CHECK (backoff_base_ms >= 50),
  -- Zero-spend dry-run default & explicit budget controls
  dry_run BOOLEAN NOT NULL DEFAULT true,
  paid_authorized BOOLEAN NOT NULL DEFAULT false,
  provider TEXT NOT NULL DEFAULT 'jifuno-deterministic-dry-run',
  model TEXT NOT NULL DEFAULT 'jifuno-content-factory-v2',
  job_budget_usd NUMERIC(10, 4) NOT NULL DEFAULT 0.0000 CHECK (job_budget_usd >= 0),
  monthly_budget_usd NUMERIC(10, 4) NOT NULL DEFAULT 0.0000 CHECK (monthly_budget_usd >= 0),
  estimated_cost_usd NUMERIC(10, 6) NOT NULL DEFAULT 0.000000 CHECK (estimated_cost_usd >= 0),
  actual_cost_usd NUMERIC(10, 6) CHECK (actual_cost_usd IS NULL OR actual_cost_usd >= 0),
  -- Atomic worker concurrency lease for crash recovery
  worker_lock_id TEXT,
  lock_expires_at TIMESTAMPTZ,
  -- Ownership & observability
  created_by_admin_id TEXT NOT NULL,
  error_details TEXT,
  started_at TIMESTAMPTZ,
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  CONSTRAINT chk_paid_requires_explicit_authorization CHECK (
    dry_run = true OR paid_authorized = true
  )
);

CREATE INDEX IF NOT EXISTS idx_gen_jobs_status
  ON public.content_generation_jobs (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gen_jobs_scope
  ON public.content_generation_jobs (grade_id, learning_area_code);

-- Prevent duplicate active jobs for the exact same curriculum scope
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_generation_job_scope
  ON public.content_generation_jobs (scope_dedup_key)
  WHERE status IN ('QUEUED', 'RUNNING', 'PAUSED');

ALTER TABLE public.content_generation_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS gen_jobs_select_admin ON public.content_generation_jobs;
CREATE POLICY gen_jobs_select_admin ON public.content_generation_jobs
  FOR SELECT
  USING (public.is_any_governance_admin());

DROP POLICY IF EXISTS gen_jobs_write_admin ON public.content_generation_jobs;
CREATE POLICY gen_jobs_write_admin ON public.content_generation_jobs
  FOR ALL
  USING (public.is_content_reviewer_admin())
  WITH CHECK (public.is_content_reviewer_admin());

-- ---------------------------------------------------------------------------
-- 2. Atomic Per-Unit Checkpoints (DB-Level Idempotency)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.content_generation_checkpoints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id TEXT NOT NULL REFERENCES public.content_generation_jobs(id) ON DELETE CASCADE,
  inventory_record_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('LOCKED', 'COMPLETED', 'FAILED')),
  worker_lock_id TEXT,
  lock_expires_at TIMESTAMPTZ,
  retry_count INTEGER NOT NULL DEFAULT 0 CHECK (retry_count >= 0),
  qa_passed BOOLEAN,
  qa_report JSONB NOT NULL DEFAULT '{}'::jsonb,
  provenance JSONB NOT NULL DEFAULT '{}'::jsonb,
  curriculum_verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED',
  content_version INTEGER NOT NULL DEFAULT 1 CHECK (content_version >= 1),
  generated_item_ids TEXT[] NOT NULL DEFAULT '{}'::text[],
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_gen_checkpoints_job
  ON public.content_generation_checkpoints (job_id, status);

ALTER TABLE public.content_generation_checkpoints ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS gen_checkpoints_select_admin ON public.content_generation_checkpoints;
CREATE POLICY gen_checkpoints_select_admin ON public.content_generation_checkpoints
  FOR SELECT
  USING (public.is_any_governance_admin());

DROP POLICY IF EXISTS gen_checkpoints_write_admin ON public.content_generation_checkpoints;
CREATE POLICY gen_checkpoints_write_admin ON public.content_generation_checkpoints
  FOR ALL
  USING (public.is_content_reviewer_admin())
  WITH CHECK (public.is_content_reviewer_admin());

-- ---------------------------------------------------------------------------
-- 3. Immutable Cost Ledger (Actual vs Estimated Strictly Separated)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.content_generation_cost_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id TEXT NOT NULL REFERENCES public.content_generation_jobs(id) ON DELETE CASCADE,
  generation_unit_key TEXT NOT NULL,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  input_tokens INTEGER NOT NULL DEFAULT 0 CHECK (input_tokens >= 0),
  output_tokens INTEGER NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
  actual_cost_usd NUMERIC(10, 6) CHECK (actual_cost_usd IS NULL OR actual_cost_usd >= 0),
  estimated_cost_usd NUMERIC(10, 6) NOT NULL DEFAULT 0.000000 CHECK (estimated_cost_usd >= 0),
  cost_basis TEXT NOT NULL CHECK (cost_basis IN ('ACTUAL', 'ESTIMATED', 'DRY_RUN')),
  currency TEXT NOT NULL DEFAULT 'USD',
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  CONSTRAINT chk_actual_basis_requires_actual_amount CHECK (
    cost_basis <> 'ACTUAL' OR actual_cost_usd IS NOT NULL
  )
);

CREATE INDEX IF NOT EXISTS idx_gen_cost_ledger_job
  ON public.content_generation_cost_ledger (job_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gen_cost_ledger_month
  ON public.content_generation_cost_ledger (created_at DESC);

DROP TRIGGER IF EXISTS trg_immutable_gen_cost_ledger ON public.content_generation_cost_ledger;
CREATE TRIGGER trg_immutable_gen_cost_ledger
  BEFORE UPDATE OR DELETE ON public.content_generation_cost_ledger
  FOR EACH ROW
  EXECUTE FUNCTION public.block_immutable_governance_mutation();

ALTER TABLE public.content_generation_cost_ledger ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS gen_cost_ledger_select_admin ON public.content_generation_cost_ledger;
CREATE POLICY gen_cost_ledger_select_admin ON public.content_generation_cost_ledger
  FOR SELECT
  USING (public.is_any_governance_admin());

DROP POLICY IF EXISTS gen_cost_ledger_insert_admin ON public.content_generation_cost_ledger;
CREATE POLICY gen_cost_ledger_insert_admin ON public.content_generation_cost_ledger
  FOR INSERT
  WITH CHECK (public.is_content_reviewer_admin());

-- ---------------------------------------------------------------------------
-- 4. Append-Only Structured Job Observability Events
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.content_generation_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id TEXT NOT NULL REFERENCES public.content_generation_jobs(id) ON DELETE CASCADE,
  unit_key TEXT,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'JOB_CREATED',
    'UNIT_STARTED',
    'UNIT_COMPLETED',
    'QA_PASSED',
    'QA_FAILED',
    'RETRY_SCHEDULED',
    'JOB_PAUSED',
    'JOB_RESUMED',
    'JOB_COMPLETED',
    'JOB_CANCELLED'
  )),
  actor_id TEXT,
  message TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_gen_events_job
  ON public.content_generation_events (job_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_immutable_gen_events ON public.content_generation_events;
CREATE TRIGGER trg_immutable_gen_events
  BEFORE UPDATE OR DELETE ON public.content_generation_events
  FOR EACH ROW
  EXECUTE FUNCTION public.block_immutable_governance_mutation();

ALTER TABLE public.content_generation_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS gen_events_select_admin ON public.content_generation_events;
CREATE POLICY gen_events_select_admin ON public.content_generation_events
  FOR SELECT
  USING (public.is_any_governance_admin());

DROP POLICY IF EXISTS gen_events_insert_admin ON public.content_generation_events;
CREATE POLICY gen_events_insert_admin ON public.content_generation_events
  FOR INSERT
  WITH CHECK (public.is_content_reviewer_admin());
