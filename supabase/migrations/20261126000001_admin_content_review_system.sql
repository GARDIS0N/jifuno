-- =============================================================================
-- Migration: 20261126000001_admin_content_review_system.sql
-- Description: Jifuno Admin-Led Content Review & Approval System.
--   1. Extends public.admin_roles with content_admin, read_only_admin, and
--      explicit can_publish_content authorization flag.
--   2. Creates public.content_review_items with 7-state lifecycle and
--      DB-enforced governance triggers (no AI self-approval, no DRAFT/REJECTED
--      publishing, duplicate-publish guard).
--   3. Creates append-only public.content_review_versions for full revision
--      history and deterministic rollback.
--   4. Creates immutable public.content_review_audit_logs with RLS and
--      BEFORE UPDATE/DELETE immutability trigger.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Extend public.admin_roles (non-breaking)
-- ---------------------------------------------------------------------------
ALTER TABLE public.admin_roles
  ADD COLUMN IF NOT EXISTS can_publish_content BOOLEAN NOT NULL DEFAULT false;

DO $$
DECLARE
  v_constraint_name TEXT;
BEGIN
  SELECT conname INTO v_constraint_name
  FROM pg_constraint
  WHERE conrelid = 'public.admin_roles'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%role%';

  IF v_constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.admin_roles DROP CONSTRAINT %I', v_constraint_name);
  END IF;
END $$;

ALTER TABLE public.admin_roles
  ADD CONSTRAINT admin_roles_role_check
  CHECK (role = ANY (ARRAY[
    'super_admin',
    'content_admin',
    'read_only_admin',
    'content_editor',
    'support',
    'finance',
    'analyst'
  ]));

-- Super admins always have publish capability; helper function enforces server/DB checks.
CREATE OR REPLACE FUNCTION public.can_publish_admin_content()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_roles ar
    WHERE ar.user_id = (SELECT auth.uid())
      AND (
        ar.role = 'super_admin'
        OR (ar.role IN ('content_admin', 'content_editor') AND ar.can_publish_content = true)
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_content_reviewer_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_roles ar
    WHERE ar.user_id = (SELECT auth.uid())
      AND ar.role IN ('super_admin', 'content_admin', 'content_editor')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_any_governance_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_roles ar
    WHERE ar.user_id = (SELECT auth.uid())
      AND ar.role IN ('super_admin', 'content_admin', 'content_editor', 'read_only_admin', 'analyst')
  );
$$;

-- ---------------------------------------------------------------------------
-- 2. Main Governance Table: public.content_review_items
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.content_review_items (
  id TEXT PRIMARY KEY,
  item_type TEXT NOT NULL CHECK (item_type IN ('LESSON', 'QUESTION')),
  grade_id TEXT NOT NULL,
  learning_area TEXT NOT NULL,
  strand TEXT NOT NULL,
  sub_strand TEXT,
  topic_id TEXT NOT NULL,
  topic_title TEXT NOT NULL,
  scope_status TEXT NOT NULL DEFAULT 'UNVERIFIED'
    CHECK (scope_status IN ('CROSS_REFERENCED_SCOPE', 'UNVERIFIED')),
  difficulty TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN (
      'DRAFT',
      'PENDING_ADMIN_REVIEW',
      'REVISION_REQUIRED',
      'REJECTED',
      'APPROVED',
      'PUBLISHED',
      'ARCHIVED'
    )),
  current_version INTEGER NOT NULL DEFAULT 1 CHECK (current_version >= 1),
  published_version INTEGER CHECK (published_version IS NULL OR published_version >= 1),
  published_version_id TEXT,
  published_content_hash TEXT,
  content_payload JSONB NOT NULL,
  quality_checks JSONB NOT NULL DEFAULT '{}'::jsonb,
  checks_passed BOOLEAN NOT NULL DEFAULT false,
  -- Provenance (strictly preserved from content pipeline)
  source_ids TEXT[] NOT NULL DEFAULT '{}'::text[],
  scope_use_only BOOLEAN NOT NULL DEFAULT true,
  licence TEXT NOT NULL DEFAULT 'ORIGINAL_JIFUNO_DRAFT',
  author_type TEXT NOT NULL DEFAULT 'ai_generated',
  generation_date TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  model TEXT NOT NULL,
  reviewer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  last_feedback TEXT,
  published_at TIMESTAMPTZ,
  unpublished_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_content_review_items_status
  ON public.content_review_items (status);
CREATE INDEX IF NOT EXISTS idx_content_review_items_grade_area
  ON public.content_review_items (grade_id, learning_area, strand);
CREATE INDEX IF NOT EXISTS idx_content_review_items_topic
  ON public.content_review_items (topic_id);

-- Prevent duplicate active publication of identical content payloads
CREATE UNIQUE INDEX IF NOT EXISTS uq_content_review_published_hash
  ON public.content_review_items (published_content_hash)
  WHERE status = 'PUBLISHED' AND published_content_hash IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_content_review_published_version_id
  ON public.content_review_items (published_version_id)
  WHERE published_version_id IS NOT NULL;

-- Enforce workflow transitions & AI anti-self-approval invariants at DB level
CREATE OR REPLACE FUNCTION public.enforce_content_review_governance()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- 1. Never allow AI-generated content to be inserted directly as APPROVED or PUBLISHED
  IF TG_OP = 'INSERT' AND NEW.status IN ('APPROVED', 'PUBLISHED') THEN
    RAISE EXCEPTION 'Governance violation: new content cannot start in % status.', NEW.status
      USING ERRCODE = '23514';
  END IF;

  -- 2. Approval and Publication require automated checks passed + human admin reviewer
  IF NEW.status IN ('APPROVED', 'PUBLISHED') THEN
    IF NEW.checks_passed IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'Governance violation: cannot set status % when automated checks have not passed.', NEW.status
        USING ERRCODE = '23514';
    END IF;
    IF NEW.reviewer_id IS NULL THEN
      RAISE EXCEPTION 'Governance violation: % requires an explicit human admin reviewer_id.', NEW.status
        USING ERRCODE = '23514';
    END IF;
  END IF;

  -- 3. Separate Approval & Publication: only APPROVED (or PUBLISHED during rollback) may become PUBLISHED
  IF TG_OP = 'UPDATE' AND NEW.status = 'PUBLISHED' THEN
    IF OLD.status NOT IN ('APPROVED', 'PUBLISHED') THEN
      RAISE EXCEPTION 'Governance violation: cannot publish from % status. Approval is required first.', OLD.status
        USING ERRCODE = '23514';
    END IF;
    IF NEW.published_version_id IS NULL OR length(trim(NEW.published_version_id)) = 0 THEN
      RAISE EXCEPTION 'Governance violation: PUBLISHED content requires a published_version_id.'
        USING ERRCODE = '23514';
    END IF;
    IF NEW.grade_id IS NULL OR length(trim(NEW.grade_id)) = 0
       OR NEW.learning_area IS NULL OR length(trim(NEW.learning_area)) = 0 THEN
      RAISE EXCEPTION 'Governance violation: PUBLISHED content requires valid grade_id and learning_area.'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  NEW.updated_at := TIMEZONE('utc'::text, NOW());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_content_review_governance ON public.content_review_items;
CREATE TRIGGER trg_enforce_content_review_governance
  BEFORE INSERT OR UPDATE ON public.content_review_items
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_content_review_governance();

ALTER TABLE public.content_review_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS content_review_items_select_admin ON public.content_review_items;
CREATE POLICY content_review_items_select_admin ON public.content_review_items
  FOR SELECT
  USING (public.is_any_governance_admin());

DROP POLICY IF EXISTS content_review_items_insert_super_admin ON public.content_review_items;
CREATE POLICY content_review_items_insert_super_admin ON public.content_review_items
  FOR INSERT
  WITH CHECK (public.has_admin_role(ARRAY['super_admin']));

DROP POLICY IF EXISTS content_review_items_update_reviewer ON public.content_review_items;
CREATE POLICY content_review_items_update_reviewer ON public.content_review_items
  FOR UPDATE
  USING (public.is_content_reviewer_admin())
  WITH CHECK (
    public.is_content_reviewer_admin()
    AND (status <> 'PUBLISHED' OR public.can_publish_admin_content())
  );

-- ---------------------------------------------------------------------------
-- 3. Append-Only Version History: public.content_review_versions
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.content_review_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_item_id TEXT NOT NULL REFERENCES public.content_review_items(id) ON DELETE RESTRICT,
  version_number INTEGER NOT NULL CHECK (version_number >= 1),
  status_at_snapshot TEXT NOT NULL,
  content_snapshot JSONB NOT NULL,
  quality_checks_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  provenance_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  revision_feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  UNIQUE (content_item_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_content_review_versions_item
  ON public.content_review_versions (content_item_id, version_number DESC);

CREATE OR REPLACE FUNCTION public.block_immutable_governance_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Governance immutability violation: % is forbidden on %.', TG_OP, TG_TABLE_NAME
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS trg_immutable_content_review_versions ON public.content_review_versions;
CREATE TRIGGER trg_immutable_content_review_versions
  BEFORE UPDATE OR DELETE ON public.content_review_versions
  FOR EACH ROW
  EXECUTE FUNCTION public.block_immutable_governance_mutation();

ALTER TABLE public.content_review_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS content_review_versions_select_admin ON public.content_review_versions;
CREATE POLICY content_review_versions_select_admin ON public.content_review_versions
  FOR SELECT
  USING (public.is_any_governance_admin());

DROP POLICY IF EXISTS content_review_versions_insert_reviewer ON public.content_review_versions;
CREATE POLICY content_review_versions_insert_reviewer ON public.content_review_versions
  FOR INSERT
  WITH CHECK (public.is_content_reviewer_admin());

-- ---------------------------------------------------------------------------
-- 4. Immutable Audit Trail: public.content_review_audit_logs
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.content_review_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_item_id TEXT NOT NULL,
  version_number INTEGER NOT NULL CHECK (version_number >= 1),
  admin_id TEXT NOT NULL,
  admin_role TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN (
    'INGEST',
    'SUBMIT_FOR_REVIEW',
    'EDIT',
    'APPROVE',
    'REJECT',
    'REQUEST_REVISION',
    'REVISION_GENERATED',
    'PUBLISH',
    'UNPUBLISH',
    'ROLLBACK',
    'ARCHIVE'
  )),
  previous_status TEXT,
  new_status TEXT NOT NULL,
  reason TEXT,
  content_changes JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_content_review_audit_item
  ON public.content_review_audit_logs (content_item_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_content_review_audit_admin
  ON public.content_review_audit_logs (admin_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_immutable_content_review_audit_logs ON public.content_review_audit_logs;
CREATE TRIGGER trg_immutable_content_review_audit_logs
  BEFORE UPDATE OR DELETE ON public.content_review_audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.block_immutable_governance_mutation();

ALTER TABLE public.content_review_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS content_review_audit_select_admin ON public.content_review_audit_logs;
CREATE POLICY content_review_audit_select_admin ON public.content_review_audit_logs
  FOR SELECT
  USING (public.is_any_governance_admin());

DROP POLICY IF EXISTS content_review_audit_insert_reviewer ON public.content_review_audit_logs;
CREATE POLICY content_review_audit_insert_reviewer ON public.content_review_audit_logs
  FOR INSERT
  WITH CHECK (public.is_content_reviewer_admin());
