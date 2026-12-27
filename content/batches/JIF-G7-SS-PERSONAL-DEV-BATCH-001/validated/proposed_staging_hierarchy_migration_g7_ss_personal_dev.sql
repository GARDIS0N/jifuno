-- ============================================================================
-- PROPOSED STAGING-ONLY HIERARCHY MIGRATION (NOT EXECUTED — AWAITING OWNER APPROVAL)
-- Target: Staging Supabase ONLY (hmbpethyexejjvvizqpo)
-- Purpose: Add KICD 2024 Rationalised Grade 7 Social Studies Strand 1.0 Personal Development
--          and Sub-strand 1.1 Self Exploration under existing gla-la-social-g7
--          so the 15 pedagogically valid Batch 001 questions can be imported without
--          fabricating foreign keys.
-- ============================================================================
BEGIN;

INSERT INTO public.strands (id, grade_learning_area_id, code, title, description, display_order)
VALUES (
  'strand-social-g7-personal-dev',
  'gla-la-social-g7',
  '1.0',
  'Personal Development',
  'KICD 2024 Rationalised Grade 7 Social Studies Strand 1.0: Self exploration, personal values, self-esteem, goal setting, and career pathways.',
  0
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.sub_strands (id, strand_id, code, title, description, display_order)
VALUES (
  'substrand-social-g7-personal-dev-01',
  'strand-social-g7-personal-dev',
  '1.1',
  'Self Exploration',
  'Understanding strengths, talents, interests, personal values, healthy self-esteem, goal setting, and career pathways.',
  1
) ON CONFLICT (id) DO NOTHING;

-- Optional backfill once approved:
-- UPDATE public.lessons
-- SET sub_strand_id = 'substrand-social-g7-personal-dev-01'
-- WHERE batch_id = 'JIF-G7-SS-PERSONAL-DEV-BATCH-001' AND sub_strand_id IS NULL;

COMMIT;
