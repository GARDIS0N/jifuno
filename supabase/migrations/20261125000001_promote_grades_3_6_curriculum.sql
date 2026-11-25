-- ============================================================================
-- DRAFT PROMOTION MIGRATION (DO NOT EXECUTE WITHOUT EXPLICIT APPROVAL)
-- Promotes ONLY validated, KICD-cited Grades 3-6 curriculum rows from
-- DRAFT / NEEDS_REVIEW -> PUBLISHED / VERIFIED.
--
-- SAFETY GUARANTEES:
-- 1. Wrapped in a single transaction (BEGIN / COMMIT).
-- 2. NEVER promotes rows with NULL, empty, or placeholder source_reference
--    (e.g. "pending KICD", "Backfilled", "TODO", "LEGACY").
-- 3. NEVER promotes strands with 0 sub-strands or sub-strands with 0 outcomes.
-- 4. NEVER promotes outcomes with empty/short (< 10 char) descriptions.
-- 5. Current live audit (2026-11-25): 0 rows qualify yet because all 1,080
--    backfilled rows still carry placeholder citations. Once KICD page
--    citations are attached and reviewed, this migration promotes only
--    verified rows safely.
--
-- Rollback companion:
--   supabase/migrations/rollbacks/20261125000001_promote_grades_3_6_curriculum_rollback.sql
-- ============================================================================

BEGIN;

-- 1. Promote verified, complete Grades 3-6 learning outcomes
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
  AND lo.content_status = 'DRAFT'
  AND lo.verification_status IN ('NEEDS_REVIEW', 'VERIFIED')
  AND LENGTH(TRIM(COALESCE(lo.description, ''))) >= 10
  AND TRIM(COALESCE(lo.source_reference, '')) <> ''
  AND lo.source_reference !~* '(pending\s+kicd|todo|backfilled|legacy|unverified|placeholder|tbd)'
  AND lo.source_reference ~* '(\bp\.\s*\d+\b|\bpage\s+\d+\b)';

-- 2. Promote verified Grades 3-6 sub-strands that have >= 1 PUBLISHED/VERIFIED outcome
UPDATE public.sub_strands ss
SET
  verification_status = 'VERIFIED',
  content_status = 'PUBLISHED',
  verified_at = COALESCE(ss.verified_at, NOW()),
  updated_at = NOW()
FROM public.strands s
WHERE ss.strand_id = s.id
  AND s.grade_id IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')
  AND ss.content_status = 'DRAFT'
  AND ss.verification_status IN ('NEEDS_REVIEW', 'VERIFIED')
  AND TRIM(COALESCE(ss.source_reference, '')) <> ''
  AND ss.source_reference !~* '(pending\s+kicd|todo|backfilled|legacy|unverified|placeholder|tbd)'
  AND ss.source_reference ~* '(\bp\.\s*\d+\b|\bpage\s+\d+\b)'
  AND EXISTS (
    SELECT 1
    FROM public.learning_outcomes lo
    WHERE lo.sub_strand_id = ss.id
      AND lo.content_status = 'PUBLISHED'
      AND lo.verification_status = 'VERIFIED'
  );

-- 3. Promote verified Grades 3-6 strands that have >= 1 PUBLISHED/VERIFIED sub-strand
UPDATE public.strands s
SET
  verification_status = 'VERIFIED',
  content_status = 'PUBLISHED',
  verified_at = COALESCE(s.verified_at, NOW()),
  updated_at = NOW()
WHERE s.grade_id IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')
  AND s.content_status = 'DRAFT'
  AND s.verification_status IN ('NEEDS_REVIEW', 'VERIFIED')
  AND TRIM(COALESCE(s.source_reference, '')) <> ''
  AND s.source_reference !~* '(pending\s+kicd|todo|backfilled|legacy|unverified|placeholder|tbd)'
  AND s.source_reference ~* '(\bp\.\s*\d+\b|\bpage\s+\d+\b)'
  AND EXISTS (
    SELECT 1
    FROM public.sub_strands ss
    WHERE ss.strand_id = s.id
      AND ss.content_status = 'PUBLISHED'
      AND ss.verification_status = 'VERIFIED'
  );

COMMIT;
