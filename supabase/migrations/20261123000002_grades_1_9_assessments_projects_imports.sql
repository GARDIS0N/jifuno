-- =============================================================================
-- Migration: 20261123000002_grades_1_9_assessments_projects_imports.sql
-- Purpose:   Additive tables for formative/summative assessments, Junior School
--            SBA projects, learner grade progression history, stage completion
--            records, and KICD curriculum import staging/audit logs.
-- Status:    PROPOSAL ONLY — DO NOT APPLY WITHOUT EXPLICIT APPROVAL.
-- Rollback:  supabase/migrations/rollbacks/20261123_grades_1_9_rollback.sql
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Assessments & Assessment Items (Formative, Revision, Summative Mock, SBA)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.assessments (
  id TEXT PRIMARY KEY,
  framework_id TEXT NOT NULL REFERENCES public.curriculum_frameworks(id) ON DELETE RESTRICT,
  grade_id TEXT NOT NULL REFERENCES public.grades(id) ON DELETE RESTRICT,
  learning_area_id TEXT NOT NULL REFERENCES public.learning_areas(id) ON DELETE RESTRICT,
  strand_id TEXT REFERENCES public.strands(id) ON DELETE SET NULL,
  sub_strand_id TEXT REFERENCES public.sub_strands(id) ON DELETE SET NULL,
  assessment_type TEXT NOT NULL
    CHECK (assessment_type IN ('FORMATIVE_QUIZ', 'END_OF_STRAND', 'END_OF_TERM', 'SUMMATIVE_MOCK', 'SBA')),
  title TEXT NOT NULL,
  title_sw TEXT,
  instructions TEXT,
  time_limit_seconds INTEGER CHECK (time_limit_seconds IS NULL OR time_limit_seconds >= 60),
  passing_score_pct INTEGER NOT NULL DEFAULT 60 CHECK (passing_score_pct >= 0 AND passing_score_pct <= 100),
  source_reference TEXT,
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED'
    CHECK (verification_status IN ('UNVERIFIED', 'VERIFIED', 'NEEDS_REVIEW')),
  content_status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (content_status IN ('DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.assessment_items (
  id TEXT PRIMARY KEY,
  assessment_id TEXT NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  learning_outcome_id TEXT REFERENCES public.learning_outcomes(id) ON DELETE SET NULL,
  display_order INTEGER NOT NULL DEFAULT 1 CHECK (display_order >= 1),
  weight NUMERIC(5,2) NOT NULL DEFAULT 1.0 CHECK (weight > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (assessment_id, question_id)
);

-- -----------------------------------------------------------------------------
-- 2. Projects & Practical Tasks (including Junior School SBA Projects)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.projects (
  id TEXT PRIMARY KEY,
  grade_id TEXT NOT NULL REFERENCES public.grades(id) ON DELETE RESTRICT,
  learning_area_id TEXT NOT NULL REFERENCES public.learning_areas(id) ON DELETE RESTRICT,
  strand_id TEXT REFERENCES public.strands(id) ON DELETE SET NULL,
  sub_strand_id TEXT REFERENCES public.sub_strands(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  title_sw TEXT,
  brief TEXT NOT NULL,
  rubric JSONB NOT NULL DEFAULT '[]'::jsonb,
  requires_evidence BOOLEAN NOT NULL DEFAULT FALSE,
  is_sba BOOLEAN NOT NULL DEFAULT TRUE,
  source_reference TEXT,
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED'
    CHECK (verification_status IN ('UNVERIFIED', 'VERIFIED', 'NEEDS_REVIEW')),
  content_status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (content_status IN ('DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.learner_project_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS'
    CHECK (status IN ('IN_PROGRESS', 'SUBMITTED', 'REVIEWED', 'COMPLETED')),
  rubric_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  learner_notes TEXT,
  evidence_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3. Learner Grade Progression History & Stage Completion Records
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learner_grade_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  grade_id TEXT NOT NULL REFERENCES public.grades(id) ON DELETE RESTRICT,
  academic_year INTEGER NOT NULL CHECK (academic_year >= 2020 AND academic_year <= 2100),
  status TEXT NOT NULL DEFAULT 'ACTIVE'
    CHECK (status IN ('ACTIVE', 'COMPLETED', 'REPEATED', 'SKIPPED', 'TRANSFERRED')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  rollover_rule_id TEXT REFERENCES public.progression_rules(id) ON DELETE SET NULL,
  confirmed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  summary_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.stage_completion_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stage_id TEXT NOT NULL REFERENCES public.education_stages(id) ON DELETE RESTRICT,
  terminal_grade_id TEXT NOT NULL REFERENCES public.grades(id) ON DELETE RESTRICT,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  competency_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  learning_area_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  project_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  transition_guidance_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_official_government_record BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (learner_id, stage_id)
);

-- -----------------------------------------------------------------------------
-- 4. Curriculum Import Batches & Audit Log (Dry-Run & Human Approval Trail)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.curriculum_import_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  framework_id TEXT NOT NULL REFERENCES public.curriculum_frameworks(id) ON DELETE RESTRICT,
  source_file_name TEXT NOT NULL,
  source_url TEXT,
  source_checksum TEXT NOT NULL,
  dry_run BOOLEAN NOT NULL DEFAULT TRUE,
  diff_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'STAGED'
    CHECK (status IN ('STAGED', 'VALIDATED', 'APPROVED', 'IMPORTED', 'FAILED', 'ROLLED_BACK')),
  imported_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.import_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES public.curriculum_import_batches(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL
    CHECK (action IN ('STAGED', 'VALIDATED', 'APPROVED', 'REJECTED', 'REQUESTED_CHANGES', 'PUBLISHED', 'ROLLED_BACK')),
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  payload_diff JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 5. Hot-Path Indexes
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_assessments_grade_la_status
  ON public.assessments (grade_id, learning_area_id, content_status);

CREATE INDEX IF NOT EXISTS idx_assessment_items_assessment_order
  ON public.assessment_items (assessment_id, display_order);

CREATE INDEX IF NOT EXISTS idx_projects_grade_la_status
  ON public.projects (grade_id, learning_area_id, content_status);

CREATE INDEX IF NOT EXISTS idx_learner_project_submissions_learner
  ON public.learner_project_submissions (learner_id, status);

CREATE INDEX IF NOT EXISTS idx_learner_grade_history_learner_year
  ON public.learner_grade_history (learner_id, academic_year DESC);

CREATE INDEX IF NOT EXISTS idx_stage_completion_records_learner
  ON public.stage_completion_records (learner_id, stage_id);

CREATE INDEX IF NOT EXISTS idx_import_batches_status_created
  ON public.curriculum_import_batches (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_import_audit_log_batch_created
  ON public.import_audit_log (batch_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 6. Row Level Security (RLS)
-- -----------------------------------------------------------------------------
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learner_project_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learner_grade_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stage_completion_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curriculum_import_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_audit_log ENABLE ROW LEVEL SECURITY;

-- Assessments & Projects: public/auth read PUBLISHED only; content admins manage all
DROP POLICY IF EXISTS "assessments_published_read" ON public.assessments;
CREATE POLICY "assessments_published_read" ON public.assessments
  FOR SELECT USING (content_status = 'PUBLISHED' OR public.is_admin());

DROP POLICY IF EXISTS "assessments_admin_write" ON public.assessments;
CREATE POLICY "assessments_admin_write" ON public.assessments
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'content_editor']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'content_editor']));

DROP POLICY IF EXISTS "assessment_items_read" ON public.assessment_items;
CREATE POLICY "assessment_items_read" ON public.assessment_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.assessments a
      WHERE a.id = assessment_id AND (a.content_status = 'PUBLISHED' OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "assessment_items_admin_write" ON public.assessment_items;
CREATE POLICY "assessment_items_admin_write" ON public.assessment_items
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'content_editor']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'content_editor']));

DROP POLICY IF EXISTS "projects_published_read" ON public.projects;
CREATE POLICY "projects_published_read" ON public.projects
  FOR SELECT USING (content_status = 'PUBLISHED' OR public.is_admin());

DROP POLICY IF EXISTS "projects_admin_write" ON public.projects;
CREATE POLICY "projects_admin_write" ON public.projects
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'content_editor']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'content_editor']));

-- Learner submissions, grade history & stage completion: learner own, linked parent, or admin
DROP POLICY IF EXISTS "learner_project_submissions_select" ON public.learner_project_submissions;
CREATE POLICY "learner_project_submissions_select" ON public.learner_project_submissions
  FOR SELECT USING (
    learner_id = (SELECT auth.uid())
    OR public.is_parent_of(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "learner_project_submissions_insert" ON public.learner_project_submissions;
CREATE POLICY "learner_project_submissions_insert" ON public.learner_project_submissions
  FOR INSERT WITH CHECK (learner_id = (SELECT auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS "learner_project_submissions_update" ON public.learner_project_submissions;
CREATE POLICY "learner_project_submissions_update" ON public.learner_project_submissions
  FOR UPDATE USING (
    learner_id = (SELECT auth.uid())
    OR public.is_parent_of(learner_id)
    OR public.is_admin()
  )
  WITH CHECK (
    learner_id = (SELECT auth.uid())
    OR public.is_parent_of(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "learner_grade_history_select" ON public.learner_grade_history;
CREATE POLICY "learner_grade_history_select" ON public.learner_grade_history
  FOR SELECT USING (
    learner_id = (SELECT auth.uid())
    OR public.is_parent_of(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "learner_grade_history_write" ON public.learner_grade_history;
CREATE POLICY "learner_grade_history_write" ON public.learner_grade_history
  FOR ALL USING (public.is_parent_of(learner_id) OR public.is_admin())
  WITH CHECK (public.is_parent_of(learner_id) OR public.is_admin());

DROP POLICY IF EXISTS "stage_completion_records_select" ON public.stage_completion_records;
CREATE POLICY "stage_completion_records_select" ON public.stage_completion_records
  FOR SELECT USING (
    learner_id = (SELECT auth.uid())
    OR public.is_parent_of(learner_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "stage_completion_records_admin_write" ON public.stage_completion_records;
CREATE POLICY "stage_completion_records_admin_write" ON public.stage_completion_records
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Curriculum Import Batches & Audit Log: strictly admin-only
DROP POLICY IF EXISTS "curriculum_import_batches_admin_only" ON public.curriculum_import_batches;
CREATE POLICY "curriculum_import_batches_admin_only" ON public.curriculum_import_batches
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'content_editor']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'content_editor']));

DROP POLICY IF EXISTS "import_audit_log_admin_only" ON public.import_audit_log;
CREATE POLICY "import_audit_log_admin_only" ON public.import_audit_log
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'content_editor']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'content_editor']));

COMMIT;
