-- ============================================================================
-- ROLLBACK FOR: 20261125000001_promote_grades_3_6_curriculum.sql
-- Reverts Grades 3-6 strands, sub_strands, and learning_outcomes back to
-- DRAFT / NEEDS_REVIEW without deleting any rows or mutating IDs.
-- ============================================================================

BEGIN;

UPDATE public.learning_outcomes lo
SET
  verification_status = 'NEEDS_REVIEW',
  content_status = 'DRAFT',
  verified_at = NULL,
  verified_by = NULL,
  updated_at = NOW()
FROM public.sub_strands ss
JOIN public.strands s ON s.id = ss.strand_id
WHERE lo.sub_strand_id = ss.id
  AND s.grade_id IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')
  AND lo.content_status = 'PUBLISHED';

UPDATE public.sub_strands ss
SET
  verification_status = 'NEEDS_REVIEW',
  content_status = 'DRAFT',
  verified_at = NULL,
  verified_by = NULL,
  updated_at = NOW()
FROM public.strands s
WHERE ss.strand_id = s.id
  AND s.grade_id IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')
  AND ss.content_status = 'PUBLISHED';

UPDATE public.strands s
SET
  verification_status = 'NEEDS_REVIEW',
  content_status = 'DRAFT',
  verified_at = NULL,
  verified_by = NULL,
  updated_at = NOW()
WHERE s.grade_id IN ('grade-3', 'grade-4', 'grade-5', 'grade-6')
  AND s.content_status = 'PUBLISHED';

COMMIT;
