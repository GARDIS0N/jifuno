-- =============================================================================
-- Rollback: 20261124000002_promote_verified_grades_3_6_curriculum_rollback.sql
-- Purpose:  Reverts all status and metadata updates made by batch
--           '20261124_grades_3_6_promotion' in
--           supabase/migrations/20261124000002_promote_verified_grades_3_6_curriculum.sql.
-- Status:   PROPOSAL ONLY — DO NOT EXECUTE WITHOUT EXPLICIT APPROVAL.
-- =============================================================================

BEGIN;

-- Revert outcomes first (bottom-up)
UPDATE public.learning_outcomes lo
SET
  verification_status = a.prev_verification_status,
  content_status = a.prev_content_status,
  verified_at = a.prev_verified_at,
  updated_at = NOW()
FROM public.curriculum_promotion_audit a
WHERE a.batch_id = '20261124_grades_3_6_promotion'
  AND a.table_name = 'learning_outcomes'
  AND a.row_id = lo.id;

-- Revert sub-strands
UPDATE public.sub_strands ss
SET
  verification_status = a.prev_verification_status,
  content_status = a.prev_content_status,
  verified_at = a.prev_verified_at,
  updated_at = NOW()
FROM public.curriculum_promotion_audit a
WHERE a.batch_id = '20261124_grades_3_6_promotion'
  AND a.table_name = 'sub_strands'
  AND a.row_id = ss.id;

-- Revert strands
UPDATE public.strands s
SET
  verification_status = a.prev_verification_status,
  content_status = a.prev_content_status,
  verified_at = a.prev_verified_at,
  updated_at = NOW()
FROM public.curriculum_promotion_audit a
WHERE a.batch_id = '20261124_grades_3_6_promotion'
  AND a.table_name = 'strands'
  AND a.row_id = s.id;

-- Revert learning_areas religious_stream & verification_status
UPDATE public.learning_areas la
SET
  verification_status = COALESCE(a.prev_verification_status, la.verification_status),
  religious_stream = a.prev_religious_stream,
  updated_at = NOW()
FROM public.curriculum_promotion_audit a
WHERE a.batch_id = '20261124_grades_3_6_promotion'
  AND a.table_name = 'learning_areas'
  AND a.row_id = la.id;

-- Clean up batch audit entries
DELETE FROM public.curriculum_promotion_audit
WHERE batch_id = '20261124_grades_3_6_promotion';

COMMIT;
