-- ============================================================================
-- JIFUNO STAGING-ONLY CURRICULUM SEEDING MIGRATION
-- Target: jifuno-staging (hmbpethyexejjvvizqpo) ONLY — DO NOT APPLY TO PRODUCTION
-- Purpose: Seed genuinely missing KICD curriculum hierarchy required to unblock
--          the 30 quarantined v2 questions:
--          1. Grade 1 CRE (1.0 Creation -> 1.1 Self-Awareness, 1.2 My Family,
--             1.3 Creation of Plants and Animals) [15 questions]
--          2. Grade 7 Social Studies (1.0 Personal Development ->
--             1.1 Self Exploration) [15 questions]
-- Governance: All seeded rows remain DRAFT / UNVERIFIED pending human review.
-- Idempotent: ON CONFLICT (id) DO NOTHING; preserves all existing records.
-- ============================================================================

BEGIN;

-- 1. Grade 1 Christian Religious Education learning area
INSERT INTO public.learning_areas (
  id,
  framework_id,
  code,
  name,
  name_sw,
  description,
  icon_key,
  is_optional,
  religious_stream,
  source_reference,
  verification_status,
  active
) VALUES (
  'la-cre-g1',
  'fw-kicd-cbc',
  'LA-CRE-G1',
  'Christian Religious Education',
  'Elimu ya Dini ya Kikristo',
  'Grade 1 KICD CBC Christian Religious Education learning area.',
  'church',
  true,
  'CRE',
  'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)',
  'UNVERIFIED',
  true
) ON CONFLICT (id) DO NOTHING;

-- 2. Grade 1 CRE grade_learning_area mapping (existing grade-1 orders are 1..5)
INSERT INTO public.grade_learning_areas (
  id,
  grade_id,
  learning_area_id,
  display_order,
  is_compulsory,
  source_reference,
  verification_status,
  active
) VALUES (
  'gla-la-cre-g1',
  'grade-1',
  'la-cre-g1',
  6,
  false,
  'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)',
  'UNVERIFIED',
  true
) ON CONFLICT (id) DO NOTHING;

-- 3. Grade 1 CRE Strand 1.0 Creation
INSERT INTO public.strands (
  id,
  grade_learning_area_id,
  grade_id,
  learning_area_id,
  code,
  kicd_code,
  title,
  title_sw,
  display_order,
  source_reference,
  verification_status,
  content_status
) VALUES (
  'strand-cre-g1-creation',
  'gla-la-cre-g1',
  'grade-1',
  'la-cre-g1',
  'CRE-G1-STR-01',
  '1.0',
  'Creation',
  'Uumbaji',
  1,
  'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)',
  'UNVERIFIED',
  'DRAFT'
) ON CONFLICT (id) DO NOTHING;

-- 4. Grade 1 CRE Sub-strands 1.1, 1.2, 1.3
INSERT INTO public.sub_strands (
  id,
  strand_id,
  code,
  kicd_code,
  title,
  title_sw,
  description,
  display_order,
  source_reference,
  verification_status,
  content_status
) VALUES
  (
    'substrand-cre-g1-creation-01',
    'strand-cre-g1-creation',
    'CRE-G1-CREAT-01',
    '1.1',
    'Self-Awareness',
    'Kujitambua',
    'Understanding oneself as uniquely created and loved by God (Genesis 1:27, Isaiah 43:1).',
    1,
    'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)',
    'UNVERIFIED',
    'DRAFT'
  ),
  (
    'substrand-cre-g1-creation-02',
    'strand-cre-g1-creation',
    'CRE-G1-CREAT-02',
    '1.2',
    'My Family',
    'Familia Yangu',
    'Appreciating nuclear and extended family members, love, respect, and harmony at home.',
    2,
    'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)',
    'UNVERIFIED',
    'DRAFT'
  ),
  (
    'substrand-cre-g1-creation-03',
    'strand-cre-g1-creation',
    'CRE-G1-CREAT-03',
    '1.3',
    'Creation of Plants and Animals',
    'Uumbaji wa Mimea na Wanyama',
    'Recognizing God as Creator of plants and animals and caring responsibly for creation.',
    3,
    'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)',
    'UNVERIFIED',
    'DRAFT'
  )
ON CONFLICT (id) DO NOTHING;

-- 5. Grade 7 Social Studies Strand 1.0 Personal Development
-- Preserves existing gla-la-social-g7 strands (display_order 1..3) untouched.
INSERT INTO public.strands (
  id,
  grade_learning_area_id,
  grade_id,
  learning_area_id,
  code,
  kicd_code,
  title,
  title_sw,
  display_order,
  source_reference,
  verification_status,
  content_status
) VALUES (
  'strand-social-g7-personal-development',
  'gla-la-social-g7',
  'grade-7',
  'la-social-g7',
  'SOC-G7-STR-04',
  '1.0',
  'Personal Development',
  'Maendeleo ya Kibinafsi',
  4,
  'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — 2024 rationalized curriculum mirror; pending official KICD PDF verification',
  'UNVERIFIED',
  'DRAFT'
) ON CONFLICT (id) DO NOTHING;

-- 6. Grade 7 Social Studies Sub-strand 1.1 Self Exploration
INSERT INTO public.sub_strands (
  id,
  strand_id,
  code,
  kicd_code,
  title,
  title_sw,
  description,
  display_order,
  source_reference,
  verification_status,
  content_status
) VALUES (
  'substrand-social-g7-personal-development-01',
  'strand-social-g7-personal-development',
  'SOC-G7-PERSO-01',
  '1.1',
  'Self Exploration',
  'Kujitambua',
  'Discovering personal strengths, talents, learned skills, interests, and values for career and personal growth.',
  1,
  'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — 2024 rationalized curriculum mirror; pending official KICD PDF verification',
  'UNVERIFIED',
  'DRAFT'
) ON CONFLICT (id) DO NOTHING;

COMMIT;
