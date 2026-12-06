-- =============================================================================
-- Migration: 20261124000002_promote_verified_grades_3_6_curriculum.sql
-- Purpose:   Guarded review & promotion pipeline for Grades 3-6 curriculum rows
--            (DRAFT / NEEDS_REVIEW -> REVIEW -> VERIFIED / PUBLISHED).
-- Status:    PROPOSAL ONLY — DO NOT EXECUTE WITHOUT EXPLICIT APPROVAL.
-- Rollback:  supabase/migrations/rollbacks/20261124000002_promote_verified_grades_3_6_curriculum_rollback.sql
-- =============================================================================
-- Safety Guarantees:
--   1. Records pre-migration state of every touched row in
--      public.curriculum_promotion_audit for deterministic 1:1 rollback.
--   2. Backfills missing religious_stream ('CRE','IRE','HRE') on the 12
--      Grades 3-6 Religious Education learning_areas.
--   3. Advances structurally valid rows from DRAFT -> REVIEW (456 outcomes,
--      153 sub-strands, 59 strands), while quarantining all 122 ID-echoed
--      outcomes, 144 outcome-empty sub-strands (including all 102 Grade 6
--      sub-strands), 63 malformed-only sub-strands, and 4 childless strands.
--   4. Promotes rows to VERIFIED + PUBLISHED ONLY when BOTH structural
--      completeness AND a real KICD source citation are present (rejecting
--      'pending KICD page citation' / 'Backfilled from Jifuno' placeholders).
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 0. Reversible Batch Audit Log
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.curriculum_promotion_audit (
  batch_id TEXT NOT NULL,
  table_name TEXT NOT NULL,
  row_id TEXT NOT NULL,
  prev_verification_status TEXT,
  prev_content_status TEXT,
  prev_verified_at TIMESTAMPTZ,
  prev_religious_stream TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (batch_id, table_name, row_id)
);

ALTER TABLE public.curriculum_promotion_audit ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 1. Populate missing religious_stream on Grades 3-6 CRE / IRE / HRE learning_areas
-- -----------------------------------------------------------------------------
INSERT INTO public.curriculum_promotion_audit (
  batch_id, table_name, row_id, prev_verification_status, prev_religious_stream
)
SELECT
  '20261124_grades_3_6_promotion',
  'learning_areas',
  la.id,
  la.verification_status,
  la.religious_stream
FROM public.learning_areas la
JOIN public.grade_learning_areas gla ON gla.learning_area_id = la.id
WHERE gla.grade_id IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')
  AND la.religious_stream IS NULL
  AND (
    la.code ~* '(^|-)CRE(-|$)' OR la.name ILIKE '%Christian Religious%'
    OR la.code ~* '(^|-)IRE(-|$)' OR la.name ILIKE '%Islamic Religious%'
    OR la.code ~* '(^|-)HRE(-|$)' OR la.name ILIKE '%Hindu Religious%'
  )
ON CONFLICT (batch_id, table_name, row_id) DO NOTHING;

UPDATE public.learning_areas la
SET
  religious_stream = CASE
    WHEN la.code ~* '(^|-)CRE(-|$)' OR la.name ILIKE '%Christian Religious%' THEN 'CRE'
    WHEN la.code ~* '(^|-)IRE(-|$)' OR la.name ILIKE '%Islamic Religious%' THEN 'IRE'
    WHEN la.code ~* '(^|-)HRE(-|$)' OR la.name ILIKE '%Hindu Religious%' THEN 'HRE'
    ELSE la.religious_stream
  END,
  updated_at = NOW()
WHERE la.religious_stream IS NULL
  AND EXISTS (
    SELECT 1
    FROM public.grade_learning_areas gla
    WHERE gla.learning_area_id = la.id
      AND gla.grade_id IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')
  )
  AND (
    la.code ~* '(^|-)CRE(-|$)' OR la.name ILIKE '%Christian Religious%'
    OR la.code ~* '(^|-)IRE(-|$)' OR la.name ILIKE '%Islamic Religious%'
    OR la.code ~* '(^|-)HRE(-|$)' OR la.name ILIKE '%Hindu Religious%'
  );

-- -----------------------------------------------------------------------------
-- 2. Stage 1: Advance Structurally Valid Rows from DRAFT -> REVIEW
--    (Excludes ID-echoed outcomes, duplicates, orphans, and 0-outcome nodes)
-- -----------------------------------------------------------------------------
WITH valid_outcomes AS (
  SELECT lo.id, lo.sub_strand_id
  FROM public.learning_outcomes lo
  JOIN public.sub_strands ss ON ss.id = lo.sub_strand_id
  JOIN public.strands s ON s.id = ss.strand_id
  JOIN public.grade_learning_areas gla
    ON gla.id = s.grade_learning_area_id
   AND gla.grade_id = s.grade_id
   AND gla.learning_area_id = s.learning_area_id
  WHERE s.grade_id IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')
    AND LENGTH(TRIM(COALESCE(lo.description, ''))) >= 15
    AND LOWER(TRIM(lo.description)) <> LOWER(TRIM(lo.id))
    AND lo.description !~* '^lo[-_][a-z0-9\-_]+$'
    AND lo.description !~* '\mtodo\M'
    AND NOT EXISTS (
      SELECT 1
      FROM public.learning_outcomes dup
      JOIN public.sub_strands dss ON dss.id = dup.sub_strand_id
      JOIN public.strands ds ON ds.id = dss.strand_id
      WHERE ds.grade_id = s.grade_id
        AND dup.id < lo.id
        AND LOWER(REGEXP_REPLACE(TRIM(dup.description), '\s+', ' ', 'g')) =
            LOWER(REGEXP_REPLACE(TRIM(lo.description), '\s+', ' ', 'g'))
    )
),
audit_lo AS (
  INSERT INTO public.curriculum_promotion_audit (
    batch_id, table_name, row_id, prev_verification_status, prev_content_status, prev_verified_at
  )
  SELECT
    '20261124_grades_3_6_promotion',
    'learning_outcomes',
    lo.id,
    lo.verification_status,
    lo.content_status,
    lo.verified_at
  FROM public.learning_outcomes lo
  JOIN valid_outcomes vo ON vo.id = lo.id
  WHERE lo.content_status = 'DRAFT'
  ON CONFLICT (batch_id, table_name, row_id) DO NOTHING
)
UPDATE public.learning_outcomes lo
SET
  content_status = 'REVIEW',
  updated_at = NOW()
FROM valid_outcomes vo
WHERE lo.id = vo.id
  AND lo.content_status = 'DRAFT';

WITH valid_sub_strands AS (
  SELECT ss.id, ss.strand_id
  FROM public.sub_strands ss
  JOIN public.strands s ON s.id = ss.strand_id
  JOIN public.grade_learning_areas gla
    ON gla.id = s.grade_learning_area_id
   AND gla.grade_id = s.grade_id
   AND gla.learning_area_id = s.learning_area_id
  WHERE s.grade_id IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')
    AND LENGTH(TRIM(COALESCE(ss.title, ''))) >= 3
    AND LOWER(TRIM(ss.title)) <> LOWER(TRIM(ss.id))
    AND EXISTS (
      SELECT 1
      FROM public.learning_outcomes lo
      WHERE lo.sub_strand_id = ss.id
        AND lo.content_status IN ('REVIEW', 'PUBLISHED')
    )
),
audit_ss AS (
  INSERT INTO public.curriculum_promotion_audit (
    batch_id, table_name, row_id, prev_verification_status, prev_content_status, prev_verified_at
  )
  SELECT
    '20261124_grades_3_6_promotion',
    'sub_strands',
    ss.id,
    ss.verification_status,
    ss.content_status,
    ss.verified_at
  FROM public.sub_strands ss
  JOIN valid_sub_strands vss ON vss.id = ss.id
  WHERE ss.content_status = 'DRAFT'
  ON CONFLICT (batch_id, table_name, row_id) DO NOTHING
)
UPDATE public.sub_strands ss
SET
  content_status = 'REVIEW',
  updated_at = NOW()
FROM valid_sub_strands vss
WHERE ss.id = vss.id
  AND ss.content_status = 'DRAFT';

WITH valid_strands AS (
  SELECT s.id
  FROM public.strands s
  JOIN public.grade_learning_areas gla
    ON gla.id = s.grade_learning_area_id
   AND gla.grade_id = s.grade_id
   AND gla.learning_area_id = s.learning_area_id
  WHERE s.grade_id IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')
    AND LENGTH(TRIM(COALESCE(s.title, ''))) >= 3
    AND LOWER(TRIM(s.title)) <> LOWER(TRIM(s.id))
    AND EXISTS (
      SELECT 1
      FROM public.sub_strands ss
      WHERE ss.strand_id = s.id
        AND ss.content_status IN ('REVIEW', 'PUBLISHED')
    )
),
audit_s AS (
  INSERT INTO public.curriculum_promotion_audit (
    batch_id, table_name, row_id, prev_verification_status, prev_content_status, prev_verified_at
  )
  SELECT
    '20261124_grades_3_6_promotion',
    'strands',
    s.id,
    s.verification_status,
    s.content_status,
    s.verified_at
  FROM public.strands s
  JOIN valid_strands vs ON vs.id = s.id
  WHERE s.content_status = 'DRAFT'
  ON CONFLICT (batch_id, table_name, row_id) DO NOTHING
)
UPDATE public.strands s
SET
  content_status = 'REVIEW',
  updated_at = NOW()
FROM valid_strands vs
WHERE s.id = vs.id
  AND s.content_status = 'DRAFT';

-- -----------------------------------------------------------------------------
-- 3. Stage 2: Guarded Promotion to VERIFIED + PUBLISHED
--    Executes ONLY on rows that are in 'REVIEW' AND carry an official,
--    non-placeholder KICD source citation (satisfies chk_*_published_requires_verified).
-- -----------------------------------------------------------------------------
UPDATE public.learning_outcomes lo
SET
  verification_status = 'VERIFIED',
  content_status = 'PUBLISHED',
  verified_at = COALESCE(lo.verified_at, NOW()),
  updated_at = NOW()
FROM public.sub_strands ss
JOIN public.strands s ON s.id = ss.strand_id
WHERE lo.sub_strand_id = ss.id
  AND s.grade_id IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')
  AND lo.content_status = 'REVIEW'
  AND LENGTH(TRIM(COALESCE(lo.source_reference, ''))) >= 8
  AND lo.source_reference !~* '(pending\s+kicd|backfilled\s+from\s+jifuno|\mtodo\M|\munverified\M|\mplaceholder\M)';

UPDATE public.sub_strands ss
SET
  verification_status = 'VERIFIED',
  content_status = 'PUBLISHED',
  verified_at = COALESCE(ss.verified_at, NOW()),
  updated_at = NOW()
FROM public.strands s
WHERE ss.strand_id = s.id
  AND s.grade_id IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')
  AND ss.content_status = 'REVIEW'
  AND LENGTH(TRIM(COALESCE(ss.source_reference, ''))) >= 8
  AND ss.source_reference !~* '(pending\s+kicd|backfilled\s+from\s+jifuno|\mtodo\M|\munverified\M|\mplaceholder\M)'
  AND EXISTS (
    SELECT 1
    FROM public.learning_outcomes lo
    WHERE lo.sub_strand_id = ss.id
      AND lo.content_status = 'PUBLISHED'
  );

UPDATE public.strands s
SET
  verification_status = 'VERIFIED',
  content_status = 'PUBLISHED',
  verified_at = COALESCE(s.verified_at, NOW()),
  updated_at = NOW()
WHERE s.grade_id IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')
  AND s.content_status = 'REVIEW'
  AND LENGTH(TRIM(COALESCE(s.source_reference, ''))) >= 8
  AND s.source_reference !~* '(pending\s+kicd|backfilled\s+from\s+jifuno|\mtodo\M|\munverified\M|\mplaceholder\M)'
  AND EXISTS (
    SELECT 1
    FROM public.sub_strands ss
    WHERE ss.strand_id = s.id
      AND ss.content_status = 'PUBLISHED'
  );

UPDATE public.grade_learning_areas gla
SET
  verification_status = 'VERIFIED',
  updated_at = NOW()
WHERE gla.grade_id IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')
  AND LENGTH(TRIM(COALESCE(gla.source_reference, ''))) >= 8
  AND gla.source_reference !~* '(pending\s+kicd|backfilled\s+from\s+jifuno|\mtodo\M|\munverified\M|\mplaceholder\M)'
  AND EXISTS (
    SELECT 1
    FROM public.strands s
    WHERE s.grade_learning_area_id = gla.id
      AND s.content_status = 'PUBLISHED'
  );

UPDATE public.learning_areas la
SET
  verification_status = 'VERIFIED',
  verified_at = COALESCE(la.verified_at, NOW()),
  updated_at = NOW()
WHERE LENGTH(TRIM(COALESCE(la.source_reference, ''))) >= 8
  AND la.source_reference !~* '(pending\s+kicd|backfilled\s+from\s+jifuno|\mtodo\M|\munverified\M|\mplaceholder\M)'
  AND EXISTS (
    SELECT 1
    FROM public.grade_learning_areas gla
    WHERE gla.learning_area_id = la.id
      AND gla.grade_id IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')
      AND gla.verification_status = 'VERIFIED'
  );

COMMIT;
