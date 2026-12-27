-- ============================================================================
-- ROLLBACK SCRIPT — STAGING ONLY (hmbpethyexejjvvizqpo)
-- Reverses 20261227195500_staging_seed_g1_cre_and_g7_ss_personal_dev.sql
-- Note: Remove any DRAFT questions referencing these sub-strands first if
--       rolling back after the 30-question ingestion.
-- ============================================================================

BEGIN;

DELETE FROM public.questions
WHERE id LIKE 'JIF-G1-CRE-Q%'
   OR id LIKE 'JIF-G7-SS-Q%';

DELETE FROM public.sub_strands
WHERE id IN (
  'substrand-cre-g1-creation-01',
  'substrand-cre-g1-creation-02',
  'substrand-cre-g1-creation-03',
  'substrand-social-g7-personal-development-01'
);

DELETE FROM public.strands
WHERE id IN (
  'strand-cre-g1-creation',
  'strand-social-g7-personal-development'
);

DELETE FROM public.grade_learning_areas
WHERE id = 'gla-la-cre-g1';

DELETE FROM public.learning_areas
WHERE id = 'la-cre-g1';

COMMIT;
