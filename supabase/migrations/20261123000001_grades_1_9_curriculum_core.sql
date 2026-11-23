-- =============================================================================
-- Migration: 20261123000001_grades_1_9_curriculum_core.sql
-- Purpose:   Additive, configurable relational curriculum model for Jifuno
--            supporting Kenyan CBC/CBE Grades 1-9 and any future Grade 10+
--            or curriculum framework via data records only (no hardcoded caps).
-- Status:    PROPOSAL ONLY — DO NOT APPLY WITHOUT EXPLICIT APPROVAL.
-- Rollback:  supabase/migrations/rollbacks/20261123_grades_1_9_rollback.sql
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Curriculum Frameworks (e.g., KICD CBC/CBE)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.curriculum_frameworks (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  version TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE'
    CHECK (status IN ('DRAFT', 'ACTIVE', 'DEPRECATED', 'ARCHIVED')),
  effective_from DATE,
  effective_to DATE,
  source_citations JSONB NOT NULL DEFAULT '[]'::jsonb,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 2. Education Stages (Lower Primary, Upper Primary, Junior School, future...)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.education_stages (
  id TEXT PRIMARY KEY,
  framework_id TEXT NOT NULL REFERENCES public.curriculum_frameworks(id) ON DELETE RESTRICT,
  key TEXT NOT NULL,
  name TEXT NOT NULL,
  name_sw TEXT,
  display_order INTEGER NOT NULL CHECK (display_order >= 1),
  min_age_hint INTEGER CHECK (min_age_hint IS NULL OR min_age_hint >= 3),
  max_age_hint INTEGER CHECK (max_age_hint IS NULL OR max_age_hint >= 3),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (framework_id, key)
);

-- -----------------------------------------------------------------------------
-- 3. Grades (Configurable — NO upper cap; preserves existing 'grade-3'..'grade-6' IDs)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.grades (
  id TEXT PRIMARY KEY,
  framework_id TEXT NOT NULL REFERENCES public.curriculum_frameworks(id) ON DELETE RESTRICT,
  stage_id TEXT NOT NULL REFERENCES public.education_stages(id) ON DELETE RESTRICT,
  grade_number INTEGER NOT NULL CHECK (grade_number >= 1),
  label TEXT NOT NULL,
  label_sw TEXT,
  display_order INTEGER NOT NULL CHECK (display_order >= 1),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  min_age_hint INTEGER CHECK (min_age_hint IS NULL OR min_age_hint >= 3),
  max_age_hint INTEGER CHECK (max_age_hint IS NULL OR max_age_hint >= 3),
  theme_key TEXT NOT NULL,
  mascot_key TEXT,
  is_terminal_of_stage BOOLEAN NOT NULL DEFAULT FALSE,
  questions_per_lesson INTEGER NOT NULL DEFAULT 6 CHECK (questions_per_lesson >= 1 AND questions_per_lesson <= 50),
  feature_flags JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (framework_id, grade_number)
);

-- -----------------------------------------------------------------------------
-- 4. Learning Areas & Per-Grade Availability Join Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_areas (
  id TEXT PRIMARY KEY,
  framework_id TEXT NOT NULL REFERENCES public.curriculum_frameworks(id) ON DELETE RESTRICT,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  name_sw TEXT,
  description TEXT,
  icon_key TEXT NOT NULL DEFAULT 'BookOpen',
  color_token TEXT,
  is_optional BOOLEAN NOT NULL DEFAULT FALSE,
  religious_stream TEXT CHECK (religious_stream IS NULL OR religious_stream IN ('CRE', 'IRE', 'HRE')),
  source_reference TEXT,
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED'
    CHECK (verification_status IN ('UNVERIFIED', 'VERIFIED', 'NEEDS_REVIEW')),
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (framework_id, code)
);

CREATE TABLE IF NOT EXISTS public.grade_learning_areas (
  id TEXT PRIMARY KEY,
  grade_id TEXT NOT NULL REFERENCES public.grades(id) ON DELETE RESTRICT,
  learning_area_id TEXT NOT NULL REFERENCES public.learning_areas(id) ON DELETE RESTRICT,
  display_order INTEGER NOT NULL DEFAULT 1 CHECK (display_order >= 1),
  is_compulsory BOOLEAN NOT NULL DEFAULT TRUE,
  weekly_lessons_hint INTEGER CHECK (weekly_lessons_hint IS NULL OR weekly_lessons_hint >= 1),
  source_reference TEXT,
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED'
    CHECK (verification_status IN ('UNVERIFIED', 'VERIFIED', 'NEEDS_REVIEW')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (grade_id, learning_area_id)
);

-- -----------------------------------------------------------------------------
-- 5. Strands, Sub-Strands, Learning Outcomes (Citation & Verification Enforced)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.strands (
  id TEXT PRIMARY KEY,
  grade_learning_area_id TEXT NOT NULL REFERENCES public.grade_learning_areas(id) ON DELETE RESTRICT,
  grade_id TEXT NOT NULL REFERENCES public.grades(id) ON DELETE RESTRICT,
  learning_area_id TEXT NOT NULL REFERENCES public.learning_areas(id) ON DELETE RESTRICT,
  code TEXT,
  kicd_code TEXT,
  title TEXT NOT NULL,
  title_sw TEXT,
  display_order INTEGER NOT NULL DEFAULT 1 CHECK (display_order >= 1),
  source_reference TEXT,
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED'
    CHECK (verification_status IN ('UNVERIFIED', 'VERIFIED', 'NEEDS_REVIEW')),
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  content_status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (content_status IN ('DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_strand_published_requires_verified
    CHECK (content_status <> 'PUBLISHED' OR (verification_status = 'VERIFIED' AND source_reference IS NOT NULL AND LENGTH(TRIM(source_reference)) > 0))
);

CREATE TABLE IF NOT EXISTS public.sub_strands (
  id TEXT PRIMARY KEY,
  strand_id TEXT NOT NULL REFERENCES public.strands(id) ON DELETE RESTRICT,
  code TEXT,
  kicd_code TEXT,
  title TEXT NOT NULL,
  title_sw TEXT,
  description TEXT,
  display_order INTEGER NOT NULL DEFAULT 1 CHECK (display_order >= 1),
  source_reference TEXT,
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED'
    CHECK (verification_status IN ('UNVERIFIED', 'VERIFIED', 'NEEDS_REVIEW')),
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  content_status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (content_status IN ('DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_sub_strand_published_requires_verified
    CHECK (content_status <> 'PUBLISHED' OR (verification_status = 'VERIFIED' AND source_reference IS NOT NULL AND LENGTH(TRIM(source_reference)) > 0))
);

CREATE TABLE IF NOT EXISTS public.learning_outcomes (
  id TEXT PRIMARY KEY,
  sub_strand_id TEXT NOT NULL REFERENCES public.sub_strands(id) ON DELETE RESTRICT,
  code TEXT,
  kicd_code TEXT,
  description TEXT NOT NULL,
  description_sw TEXT,
  display_order INTEGER NOT NULL DEFAULT 1 CHECK (display_order >= 1),
  source_reference TEXT,
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED'
    CHECK (verification_status IN ('UNVERIFIED', 'VERIFIED', 'NEEDS_REVIEW')),
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  content_status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (content_status IN ('DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_outcome_published_requires_verified
    CHECK (content_status <> 'PUBLISHED' OR (verification_status = 'VERIFIED' AND source_reference IS NOT NULL AND LENGTH(TRIM(source_reference)) > 0))
);

-- -----------------------------------------------------------------------------
-- 6. Competencies (Core Competencies, Values, PCIs) & Outcome Mapping
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.competencies (
  id TEXT PRIMARY KEY,
  framework_id TEXT NOT NULL REFERENCES public.curriculum_frameworks(id) ON DELETE RESTRICT,
  category TEXT NOT NULL CHECK (category IN ('CORE_COMPETENCY', 'VALUE', 'PCI')),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  name_sw TEXT,
  description TEXT,
  source_reference TEXT,
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED'
    CHECK (verification_status IN ('UNVERIFIED', 'VERIFIED', 'NEEDS_REVIEW')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (framework_id, category, code)
);

CREATE TABLE IF NOT EXISTS public.outcome_competencies (
  learning_outcome_id TEXT NOT NULL REFERENCES public.learning_outcomes(id) ON DELETE CASCADE,
  competency_id TEXT NOT NULL REFERENCES public.competencies(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (learning_outcome_id, competency_id)
);

-- -----------------------------------------------------------------------------
-- 7. Progression Rules (Configurable N -> N+1 Rollover)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.progression_rules (
  id TEXT PRIMARY KEY,
  framework_id TEXT NOT NULL REFERENCES public.curriculum_frameworks(id) ON DELETE RESTRICT,
  from_grade_id TEXT NOT NULL REFERENCES public.grades(id) ON DELETE RESTRICT,
  to_grade_id TEXT REFERENCES public.grades(id) ON DELETE RESTRICT,
  rollover_mode TEXT NOT NULL DEFAULT 'PARENT_CONFIRMED'
    CHECK (rollover_mode IN ('PARENT_CONFIRMED', 'AUTO_YEAR_END', 'ADMIN_ONLY')),
  conditions JSONB NOT NULL DEFAULT '{}'::jsonb,
  preserves_history BOOLEAN NOT NULL DEFAULT TRUE,
  is_stage_transition BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (framework_id, from_grade_id)
);

-- -----------------------------------------------------------------------------
-- 8. Hot-Path Indexes
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_education_stages_fw_order
  ON public.education_stages (framework_id, active, display_order);

CREATE INDEX IF NOT EXISTS idx_grades_stage_order
  ON public.grades (stage_id, active, display_order);

CREATE INDEX IF NOT EXISTS idx_grades_fw_active_order
  ON public.grades (framework_id, active, display_order);

CREATE INDEX IF NOT EXISTS idx_grade_learning_areas_grade_order
  ON public.grade_learning_areas (grade_id, active, display_order);

CREATE INDEX IF NOT EXISTS idx_strands_gla_status
  ON public.strands (grade_learning_area_id, content_status, display_order);

CREATE INDEX IF NOT EXISTS idx_strands_grade_status
  ON public.strands (grade_id, content_status, verification_status);

CREATE INDEX IF NOT EXISTS idx_sub_strands_strand_status
  ON public.sub_strands (strand_id, content_status, display_order);

CREATE INDEX IF NOT EXISTS idx_learning_outcomes_ss_status
  ON public.learning_outcomes (sub_strand_id, content_status, verification_status);

CREATE INDEX IF NOT EXISTS idx_progression_rules_from
  ON public.progression_rules (from_grade_id, active);

-- -----------------------------------------------------------------------------
-- 9. Row Level Security (RLS)
-- -----------------------------------------------------------------------------
ALTER TABLE public.curriculum_frameworks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grade_learning_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sub_strands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_outcomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outcome_competencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progression_rules ENABLE ROW LEVEL SECURITY;

-- Reference tables: public/authenticated read active records; admin manage all
DROP POLICY IF EXISTS "curriculum_frameworks_public_read" ON public.curriculum_frameworks;
CREATE POLICY "curriculum_frameworks_public_read" ON public.curriculum_frameworks
  FOR SELECT USING (status = 'ACTIVE' OR public.is_admin());

DROP POLICY IF EXISTS "curriculum_frameworks_admin_write" ON public.curriculum_frameworks;
CREATE POLICY "curriculum_frameworks_admin_write" ON public.curriculum_frameworks
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'content_editor']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'content_editor']));

DROP POLICY IF EXISTS "education_stages_public_read" ON public.education_stages;
CREATE POLICY "education_stages_public_read" ON public.education_stages
  FOR SELECT USING (active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "education_stages_admin_write" ON public.education_stages;
CREATE POLICY "education_stages_admin_write" ON public.education_stages
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'content_editor']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'content_editor']));

DROP POLICY IF EXISTS "grades_public_read" ON public.grades;
CREATE POLICY "grades_public_read" ON public.grades
  FOR SELECT USING (active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "grades_admin_write" ON public.grades;
CREATE POLICY "grades_admin_write" ON public.grades
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'content_editor']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'content_editor']));

DROP POLICY IF EXISTS "learning_areas_public_read" ON public.learning_areas;
CREATE POLICY "learning_areas_public_read" ON public.learning_areas
  FOR SELECT USING (active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "learning_areas_admin_write" ON public.learning_areas;
CREATE POLICY "learning_areas_admin_write" ON public.learning_areas
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'content_editor']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'content_editor']));

DROP POLICY IF EXISTS "grade_learning_areas_public_read" ON public.grade_learning_areas;
CREATE POLICY "grade_learning_areas_public_read" ON public.grade_learning_areas
  FOR SELECT USING (active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "grade_learning_areas_admin_write" ON public.grade_learning_areas;
CREATE POLICY "grade_learning_areas_admin_write" ON public.grade_learning_areas
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'content_editor']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'content_editor']));

-- Content tables: learners/public read ONLY PUBLISHED rows; admins read/write all
DROP POLICY IF EXISTS "strands_published_read" ON public.strands;
CREATE POLICY "strands_published_read" ON public.strands
  FOR SELECT USING (content_status = 'PUBLISHED' OR public.is_admin());

DROP POLICY IF EXISTS "strands_admin_write" ON public.strands;
CREATE POLICY "strands_admin_write" ON public.strands
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'content_editor']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'content_editor']));

DROP POLICY IF EXISTS "sub_strands_published_read" ON public.sub_strands;
CREATE POLICY "sub_strands_published_read" ON public.sub_strands
  FOR SELECT USING (content_status = 'PUBLISHED' OR public.is_admin());

DROP POLICY IF EXISTS "sub_strands_admin_write" ON public.sub_strands;
CREATE POLICY "sub_strands_admin_write" ON public.sub_strands
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'content_editor']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'content_editor']));

DROP POLICY IF EXISTS "learning_outcomes_published_read" ON public.learning_outcomes;
CREATE POLICY "learning_outcomes_published_read" ON public.learning_outcomes
  FOR SELECT USING (content_status = 'PUBLISHED' OR public.is_admin());

DROP POLICY IF EXISTS "learning_outcomes_admin_write" ON public.learning_outcomes;
CREATE POLICY "learning_outcomes_admin_write" ON public.learning_outcomes
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'content_editor']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'content_editor']));

DROP POLICY IF EXISTS "competencies_public_read" ON public.competencies;
CREATE POLICY "competencies_public_read" ON public.competencies
  FOR SELECT USING (active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "competencies_admin_write" ON public.competencies;
CREATE POLICY "competencies_admin_write" ON public.competencies
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'content_editor']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'content_editor']));

DROP POLICY IF EXISTS "outcome_competencies_public_read" ON public.outcome_competencies;
CREATE POLICY "outcome_competencies_public_read" ON public.outcome_competencies
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "outcome_competencies_admin_write" ON public.outcome_competencies;
CREATE POLICY "outcome_competencies_admin_write" ON public.outcome_competencies
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin', 'content_editor']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'content_editor']));

DROP POLICY IF EXISTS "progression_rules_public_read" ON public.progression_rules;
CREATE POLICY "progression_rules_public_read" ON public.progression_rules
  FOR SELECT USING (active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "progression_rules_admin_write" ON public.progression_rules;
CREATE POLICY "progression_rules_admin_write" ON public.progression_rules
  FOR ALL USING (public.has_admin_role(ARRAY['super_admin']))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin']));

-- -----------------------------------------------------------------------------
-- 10. Structural Seed Data (Idempotent — NO unverified KICD outcomes seeded)
-- -----------------------------------------------------------------------------
INSERT INTO public.curriculum_frameworks (id, code, name, version, status, effective_from, source_citations)
VALUES (
  'fw-kicd-cbc',
  'KICD_CBC_CBE',
  'Kenya Competency Based Curriculum (CBC / CBE)',
  '2024-rationalized',
  'ACTIVE',
  '2024-01-01',
  '[{"title":"Kenya Institute of Curriculum Development (KICD) Basic Education Curriculum Framework","note":"Structural stages & grades only; learning areas and outcomes imported & verified in Phase 2"}]'::jsonb
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.education_stages (id, framework_id, key, name, name_sw, display_order, min_age_hint, max_age_hint, active)
VALUES
  ('stage-lower-primary', 'fw-kicd-cbc', 'lower_primary', 'Lower Primary', 'Msingi wa Chini', 1, 6, 9, TRUE),
  ('stage-upper-primary', 'fw-kicd-cbc', 'upper_primary', 'Upper Primary', 'Msingi wa Juu', 2, 9, 12, TRUE),
  ('stage-junior-school', 'fw-kicd-cbc', 'junior_school', 'Junior School', 'Shule ya Sekondari ya Msingi', 3, 12, 15, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.grades (
  id, framework_id, stage_id, grade_number, label, label_sw, display_order,
  active, min_age_hint, max_age_hint, theme_key, mascot_key,
  is_terminal_of_stage, questions_per_lesson, feature_flags
)
VALUES
  ('grade-1', 'fw-kicd-cbc', 'stage-lower-primary', 1, 'Grade 1', 'Gredi ya 1', 1, TRUE, 6, 7, '1', 'kasuku', FALSE, 5, '{"weeklyChallenges":false,"classLeague":false,"sbaProjects":false}'::jsonb),
  ('grade-2', 'fw-kicd-cbc', 'stage-lower-primary', 2, 'Grade 2', 'Gredi ya 2', 2, TRUE, 7, 8, '2', 'kasuku', FALSE, 5, '{"weeklyChallenges":false,"classLeague":false,"sbaProjects":false}'::jsonb),
  ('grade-3', 'fw-kicd-cbc', 'stage-lower-primary', 3, 'Grade 3', 'Gredi ya 3', 3, TRUE, 8, 9, '3', 'duma', TRUE, 5, '{"weeklyChallenges":false,"classLeague":false,"sbaProjects":false}'::jsonb),
  ('grade-4', 'fw-kicd-cbc', 'stage-upper-primary', 4, 'Grade 4', 'Gredi ya 4', 4, TRUE, 9, 10, '4', 'sungura', FALSE, 6, '{"weeklyChallenges":false,"classLeague":false,"sbaProjects":false}'::jsonb),
  ('grade-5', 'fw-kicd-cbc', 'stage-upper-primary', 5, 'Grade 5', 'Gredi ya 5', 5, TRUE, 10, 11, '5', 'twiga', FALSE, 8, '{"weeklyChallenges":true,"classLeague":true,"sbaProjects":false}'::jsonb),
  ('grade-6', 'fw-kicd-cbc', 'stage-upper-primary', 6, 'Grade 6', 'Gredi ya 6', 6, TRUE, 11, 12, '6', 'tai', TRUE, 10, '{"weeklyChallenges":true,"classLeague":true,"sbaProjects":false}'::jsonb),
  ('grade-7', 'fw-kicd-cbc', 'stage-junior-school', 7, 'Grade 7', 'Gredi ya 7', 7, TRUE, 12, 13, '7', 'tai', FALSE, 10, '{"weeklyChallenges":true,"classLeague":true,"sbaProjects":true,"focusMode":true}'::jsonb),
  ('grade-8', 'fw-kicd-cbc', 'stage-junior-school', 8, 'Grade 8', 'Gredi ya 8', 8, TRUE, 13, 14, '8', 'tai', FALSE, 10, '{"weeklyChallenges":true,"classLeague":true,"sbaProjects":true,"focusMode":true}'::jsonb),
  ('grade-9', 'fw-kicd-cbc', 'stage-junior-school', 9, 'Grade 9', 'Gredi ya 9', 9, TRUE, 14, 15, '9', 'tai', TRUE, 12, '{"weeklyChallenges":true,"classLeague":true,"sbaProjects":true,"focusMode":true,"stageTransitionReport":true}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.progression_rules (
  id, framework_id, from_grade_id, to_grade_id, rollover_mode, conditions, preserves_history, is_stage_transition, active
)
VALUES
  ('prog-g1-g2', 'fw-kicd-cbc', 'grade-1', 'grade-2', 'PARENT_CONFIRMED', '{"allowRepeat":true,"allowSkip":true}'::jsonb, TRUE, FALSE, TRUE),
  ('prog-g2-g3', 'fw-kicd-cbc', 'grade-2', 'grade-3', 'PARENT_CONFIRMED', '{"allowRepeat":true,"allowSkip":true}'::jsonb, TRUE, FALSE, TRUE),
  ('prog-g3-g4', 'fw-kicd-cbc', 'grade-3', 'grade-4', 'PARENT_CONFIRMED', '{"allowRepeat":true,"allowSkip":true,"generateStageSummary":true}'::jsonb, TRUE, TRUE, TRUE),
  ('prog-g4-g5', 'fw-kicd-cbc', 'grade-4', 'grade-5', 'PARENT_CONFIRMED', '{"allowRepeat":true,"allowSkip":true}'::jsonb, TRUE, FALSE, TRUE),
  ('prog-g5-g6', 'fw-kicd-cbc', 'grade-5', 'grade-6', 'PARENT_CONFIRMED', '{"allowRepeat":true,"allowSkip":true}'::jsonb, TRUE, FALSE, TRUE),
  ('prog-g6-g7', 'fw-kicd-cbc', 'grade-6', 'grade-7', 'PARENT_CONFIRMED', '{"allowRepeat":true,"allowSkip":true,"generateStageSummary":true}'::jsonb, TRUE, TRUE, TRUE),
  ('prog-g7-g8', 'fw-kicd-cbc', 'grade-7', 'grade-8', 'PARENT_CONFIRMED', '{"allowRepeat":true,"allowSkip":true}'::jsonb, TRUE, FALSE, TRUE),
  ('prog-g8-g9', 'fw-kicd-cbc', 'grade-8', 'grade-9', 'PARENT_CONFIRMED', '{"allowRepeat":true,"allowSkip":true}'::jsonb, TRUE, FALSE, TRUE),
  ('prog-g9-exit', 'fw-kicd-cbc', 'grade-9', NULL, 'PARENT_CONFIRMED', '{"generateStageSummary":true,"generateTransitionReport":true}'::jsonb, TRUE, TRUE, TRUE)
ON CONFLICT (id) DO NOTHING;

COMMIT;
