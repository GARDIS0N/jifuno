-- =============================================================================
-- Migration: 20261126000002_curriculum_inventory_and_acquisition_queue.sql
-- Description: Phase 1 — Complete Grades 1–9 Kenyan CBE Curriculum Inventory
--              and Missing/Blocked KICD Document Acquisition Queue.
--   - Preserves all 12 required authoritative provenance fields per record.
--   - Prevents unofficial sources from ever being marked KICD_VERIFIED.
--   - Tracks missing Grade 9 documents (CRE, Arabic 404) & BLOCKED_BY_OWNER PDFs.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.curriculum_inventory_records (
  id TEXT PRIMARY KEY,
  grade_id TEXT NOT NULL CHECK (grade_id ~ '^grade-[1-9]$'),
  stage TEXT NOT NULL CHECK (stage IN ('Lower Primary', 'Upper Primary', 'Junior School')),
  learning_area_code TEXT NOT NULL,
  learning_area_name TEXT NOT NULL,
  track TEXT NOT NULL DEFAULT 'REGULAR' CHECK (track IN ('REGULAR', 'SNE_VI', 'SNE_PI', 'SNE_HI')),
  strand_code TEXT,
  strand_title TEXT,
  sub_strand_code TEXT,
  sub_strand_title TEXT,
  specific_learning_outcome TEXT,
  suggested_learning_experiences JSONB NOT NULL DEFAULT '[]'::jsonb,
  key_inquiry_questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  assessment_guidance TEXT,
  -- Authoritative provenance & licensing fields
  source_title TEXT NOT NULL,
  source_url_or_doc_id TEXT NOT NULL,
  source_page_number TEXT,
  source_version TEXT NOT NULL DEFAULT 'UNKNOWN',
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED'
    CHECK (verification_status IN (
      'KICD_VERIFIED',
      'BACKFILLED_UNVERIFIED_CITATION',
      'OER_SCOPE_ONLY',
      'UNVERIFIED'
    )),
  acquisition_method TEXT NOT NULL,
  licensing_and_permitted_use TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  -- Never allow unofficial sources to be represented as officially KICD_VERIFIED
  CONSTRAINT chk_kicd_verified_requires_official_source CHECK (
    verification_status <> 'KICD_VERIFIED'
    OR (
      length(trim(source_url_or_doc_id)) > 0
      AND (
        source_url_or_doc_id ILIKE '%kicd.ac.ke%'
        OR source_url_or_doc_id ILIKE 'KICD-%'
        OR source_title ILIKE '%KICD%'
      )
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_curr_inv_grade_area
  ON public.curriculum_inventory_records (grade_id, learning_area_code);
CREATE INDEX IF NOT EXISTS idx_curr_inv_verification
  ON public.curriculum_inventory_records (verification_status);

ALTER TABLE public.curriculum_inventory_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS curr_inv_select_admin ON public.curriculum_inventory_records;
CREATE POLICY curr_inv_select_admin ON public.curriculum_inventory_records
  FOR SELECT
  USING (public.is_any_governance_admin());

DROP POLICY IF EXISTS curr_inv_write_admin ON public.curriculum_inventory_records;
CREATE POLICY curr_inv_write_admin ON public.curriculum_inventory_records
  FOR ALL
  USING (public.is_content_reviewer_admin())
  WITH CHECK (public.is_content_reviewer_admin());

-- ---------------------------------------------------------------------------
-- Missing / Blocked KICD Document Acquisition & Reconciliation Queue
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.curriculum_acquisition_queue (
  id TEXT PRIMARY KEY,
  grade_id TEXT NOT NULL CHECK (grade_id ~ '^grade-[1-9]$'),
  learning_area_code TEXT NOT NULL,
  learning_area_name TEXT NOT NULL,
  track TEXT NOT NULL DEFAULT 'REGULAR',
  priority TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
  blocker_status TEXT NOT NULL CHECK (blocker_status IN (
    'BLOCKED_BY_OWNER',
    'FAILED_HTTP_404',
    'MISSING_FROM_KICD_G9_PORTAL',
    'MISSING_OUTCOMES_RECONCILIATION',
    'MISSING_KICD_PAGE_CITATIONS',
    'ACQUIRED_PENDING_EXTRACTION',
    'RESOLVED'
  )),
  portal_url TEXT,
  document_url TEXT,
  recommended_action TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_curr_acq_grade_status
  ON public.curriculum_acquisition_queue (grade_id, blocker_status);

ALTER TABLE public.curriculum_acquisition_queue ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS curr_acq_select_admin ON public.curriculum_acquisition_queue;
CREATE POLICY curr_acq_select_admin ON public.curriculum_acquisition_queue
  FOR SELECT
  USING (public.is_any_governance_admin());

DROP POLICY IF EXISTS curr_acq_write_admin ON public.curriculum_acquisition_queue;
CREATE POLICY curr_acq_write_admin ON public.curriculum_acquisition_queue
  FOR ALL
  USING (public.is_content_reviewer_admin())
  WITH CHECK (public.is_content_reviewer_admin());
