-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 9 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-MATH-Q01', 'grade-7', 'substrand-math-g7-numbers-01', 'MULTIPLE_CHOICE',
  'What is the total value of the digit 7 in the number 47,258,190?', 'Ni ipi thamani kamili (total value) ya tarakimu 7 katika nambari 47,258,190?', NULL, NULL,
  'EASY', '[{"id":"A","text":"7,000,000"},{"id":"B","text":"700,000"},{"id":"C","text":"70,000,000"},{"id":"D","text":"70,000"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'The digit 7 sits in the Millions place value column. Multiplying 7 × 1,000,000 gives the total value 7,000,000.', 'Tarakimu 7 iko katika nafasi ya Mamilioni. Kuzidisha 7 × 1,000,000 kunatoa thamani kamili 7,000,000.', 'Count how many digits sit to the right of the 7 (there are 6 digits).', 'Hesabu tarakimu zilizoko kulia mwa 7 (ziko 6).',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-7-Mathematics-Curriculum-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-MATHEMATICS-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-7-mathematics/)', '{"track":"v2","batch_id":"JIF-G7-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Whole Numbers","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-MATH-Q02', 'grade-7', 'substrand-math-g7-numbers-01', 'MULTIPLE_CHOICE',
  'Round off 3,482,615 to the nearest thousand.', 'Kadiria 3,482,615 hadi elfu ya karibu.', NULL, NULL,
  'EASY', '[{"id":"A","text":"3,483,000"},{"id":"B","text":"3,482,000"},{"id":"C","text":"3,480,000"},{"id":"D","text":"3,490,000"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Check the hundreds digit in 3,482,615, which is 6. Since 6 ≥ 5, round the thousands digit up from 2 to 3, giving 3,483,000.', 'Angalia tarakimu ya mamia katika 3,482,615 ambayo ni 6. Kwa kuwa 6 ≥ 5, pandisha 2 kuwa 3, kupata 3,483,000.', 'Look at the hundreds digit (6); because it is 5 or more, round up.', 'Angalia tarakimu ya mamia (6); kwa kuwa ni 5 au zaidi, pandisha juu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-7-Mathematics-Curriculum-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-MATHEMATICS-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-7-mathematics/)', '{"track":"v2","batch_id":"JIF-G7-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Whole Numbers","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-MATH-Q03', 'grade-7', 'substrand-math-g7-numbers-02', 'MULTIPLE_CHOICE',
  'Which of the following numbers is divisible by 3?', 'Ni nambari ipi kati ya hizi inayogawanyika kwa 3 bila baki?', NULL, NULL,
  'EASY', '[{"id":"A","text":"126"},{"id":"B","text":"124"},{"id":"C","text":"125"},{"id":"D","text":"128"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Using the divisibility test for 3, add the digits of 126: 1 + 2 + 6 = 9. Since 9 is divisible by 3, so is 126.', 'Kwa kutumia jaribio la mgawanyo wa 3, jumlisha tarakimu za 126: 1 + 2 + 6 = 9, ambayo inagawanyika kwa 3.', 'Add the digits of each option and see which sum divides evenly by 3.', 'Jumlisha tarakimu za kila chaguo na uone ni ipi inayogawanyika kwa 3.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-7-Mathematics-Curriculum-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-MATHEMATICS-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-7-mathematics/)', '{"track":"v2","batch_id":"JIF-G7-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Factors","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-MATH-Q04', 'grade-7', 'substrand-math-g7-numbers-03', 'MULTIPLE_CHOICE',
  'Which fraction is LARGER between 3/4 and 2/3?', 'Ni sehemu ipi iliyo KUBWA zaidi kati ya 3/4 na 2/3?', NULL, NULL,
  'EASY', '[{"id":"A","text":"3/4 (equals 9/12)"},{"id":"B","text":"2/3 (equals 8/12)"},{"id":"C","text":"They are exactly equal"},{"id":"D","text":"Cannot be compared"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Using the common denominator 12: 3/4 = 9/12 and 2/3 = 8/12. Because 9/12 > 8/12, 3/4 is the larger fraction.', 'Kwa kutumia asili ya pamoja 12: 3/4 = 9/12 na 2/3 = 8/12. Kwa kuwa 9/12 > 8/12, basi 3/4 ni kubwa zaidi.', 'Convert both fractions to twelfths (common denominator 12) to compare.', 'Badilisha sehemu zote mbili kuwa asili ya 12 ili kulinganisha.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-7-Mathematics-Curriculum-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-MATHEMATICS-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-7-mathematics/)', '{"track":"v2","batch_id":"JIF-G7-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Fractions","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-MATH-Q05', 'grade-7', 'substrand-math-g7-numbers-03', 'MULTIPLE_CHOICE',
  'What is the reciprocal of the fraction 5/7?', 'Ni kipi kinyume (reciprocal) cha sehemu 5/7?', NULL, NULL,
  'EASY', '[{"id":"A","text":"7/5"},{"id":"B","text":"5/7"},{"id":"C","text":"1/5"},{"id":"D","text":"2/7"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Swap the numerator and denominator to find the reciprocal: 7/5. Check: (5/7) × (7/5) = 1.', 'Badilisha nafasi ya kiasili na asili kupata kinyume: 7/5. Hakiki: (5/7) × (7/5) = 1.', 'Flip the numerator (5) and denominator (7) to swap their positions.', 'Geuza nambari ya juu na ya chini ya 5/7.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-7-Mathematics-Curriculum-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-MATHEMATICS-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-7-mathematics/)', '{"track":"v2","batch_id":"JIF-G7-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Fractions","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-MATH-Q06', 'grade-7', 'substrand-math-g7-numbers-01', 'NUMBER_ENTRY',
  'Evaluate using BODMAS: 60 + 24 ÷ 6 × 5. Enter the exact whole number.', 'Kokotoa kwa kutumia BODMAS: 60 + 24 ÷ 6 × 5. Andika nambari kamili.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["80"]'::jsonb, 'Evaluate using BODMAS: 60 + 24 ÷ 6 × 5. Enter the exact whole number.',
  'Divide and multiply left to right first: 24 ÷ 6 = 4, then 4 × 5 = 20. Finally add: 60 + 20 = 80.', 'Gawanya na zidisha kwanza: 24 ÷ 6 = 4, kisha 4 × 5 = 20. Mwisho jumlisha: 60 + 20 = 80.', 'Compute 24 ÷ 6 first, multiply by 5, and add 60 last.', 'Kokotoa 24 ÷ 6 kwanza, zidisha kwa 5, kisha jumlisha 60.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-7-Mathematics-Curriculum-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-MATHEMATICS-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-7-mathematics/)', '{"track":"v2","batch_id":"JIF-G7-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Whole Numbers","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","numericAnswer":{"value":80,"tolerance":0,"unit":""},"ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-MATH-Q07', 'grade-7', 'substrand-math-g7-numbers-02', 'NUMBER_ENTRY',
  'Find the Greatest Common Divisor (GCD) of 24 and 36. Enter the exact number.', 'Tafuta Kigawo Kikubwa cha Pamoja (GCD) cha 24 na 36. Andika nambari kamili.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["12"]'::jsonb, 'Find the Greatest Common Divisor (GCD) of 24 and 36. Enter the exact number.',
  'Prime factors: 24 = 2³ × 3 and 36 = 2² × 3². Taking the lowest shared powers gives 2² × 3 = 12.', 'Vigawo tasa: 24 = 2³ × 3 na 36 = 2² × 3². Kuchukua nguvu ndogo za pamoja kunatoa 2² × 3 = 12.', 'List the largest number that divides both 24 and 36 evenly.', 'Tafuta nambari kubwa zaidi inayogawanya 24 na 36 bila baki.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-7-Mathematics-Curriculum-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-MATHEMATICS-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-7-mathematics/)', '{"track":"v2","batch_id":"JIF-G7-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Factors","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","numericAnswer":{"value":12,"tolerance":0,"unit":""},"ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-MATH-Q08', 'grade-7', 'substrand-math-g7-numbers-02', 'NUMBER_ENTRY',
  'Find the Least Common Multiple (LCM) of 6, 8, and 12. Enter the exact number.', 'Tafuta Kizidisho Kidogo cha Pamoja (LCM) cha 6, 8, na 12. Andika nambari kamili.', NULL, NULL,
  'HARD', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["24"]'::jsonb, 'Find the Least Common Multiple (LCM) of 6, 8, and 12. Enter the exact number.',
  'Prime factors: 6 = 2×3, 8 = 2³, 12 = 2²×3. Taking the highest power of each prime gives 2³ × 3 = 24.', 'Vigawo tasa: 6 = 2×3, 8 = 2³, 12 = 2²×3. Kuchukua nguvu kubwa zaidi kunatoa 2³ × 3 = 24.', 'Check the smallest multiple of 12 that is also divisible by 8 and 6.', 'Angalia kizidisho kidogo zaidi cha 12 kinachogawanyika pia kwa 8 na 6.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-7-Mathematics-Curriculum-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-MATHEMATICS-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-7-mathematics/)', '{"track":"v2","batch_id":"JIF-G7-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Factors","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","numericAnswer":{"value":24,"tolerance":0,"unit":""},"ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-MATH-Q09', 'grade-7', 'substrand-math-g7-numbers-02', 'SCENARIO',
  'After how many minutes will both bells ring together again?', 'Zitalia pamoja tena baada ya dakika ngapi?', 'At a school in Machakos, Bell A rings every 12 minutes and Bell B rings every 18 minutes. Both bells rang together at exactly 8:00 a.m.', 'Katika shule moja huko Machakos, Kengele A hulia kila baada ya dakika 12 na Kengele B kila baada ya dakika 18. Zote mbili zililia pamoja saa 2:00 asubuhi.',
  'HARD', '[{"id":"A","text":"36 minutes (8:36 a.m.)"},{"id":"B","text":"6 minutes (8:06 a.m.)"},{"id":"C","text":"30 minutes (8:30 a.m.)"},{"id":"D","text":"24 minutes (8:24 a.m.)"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Find the LCM of 12 and 18: multiples of 18 are 18, 36. Since 36 is divisible by 12, they ring together again after 36 minutes.', 'Tafuta LCM ya 12 na 18: vizidisho vya 18 ni 18, 36. Kwa kuwa 36 inagawanyika kwa 12, zitalia pamoja baada ya dakika 36.', 'List multiples of 12 (12, 24, 36) and 18 (18, 36) to find their first match.', 'Orodhesha vizidisho vya 12 (12, 24, 36) na 18 (18, 36) kupata cha kwanza kinachofanana.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-7-Mathematics-Curriculum-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-MATHEMATICS-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-7-mathematics/)', '{"track":"v2","batch_id":"JIF-G7-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Factors","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-MATH-Q10', 'grade-7', 'substrand-math-g7-numbers-03', 'SCENARIO',
  'How many learners participated in track races?', 'Ni wanafunzi wangapi walishiriki katika mbio?', 'During a school sports day, 400 learners attended. Exactly 3/5 of all learners participated in track races.', 'Wakati wa siku ya michezo shuleni, wanafunzi 400 walihudhuria. Sehemu ya 3/5 ya wanafunzi wote walishiriki katika mbio.',
  'MEDIUM', '[{"id":"A","text":"240 learners"},{"id":"B","text":"160 learners"},{"id":"C","text":"80 learners"},{"id":"D","text":"300 learners"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Multiply the fraction by the total: (3/5) × 400. Since 400 ÷ 5 = 80, multiplying 3 × 80 gives 240 learners.', 'Zidisha sehemu kwa jumla: (3/5) × 400. Kwa kuwa 400 ÷ 5 = 80, kuzidisha 3 × 80 kunatoa wanafunzi 240.', 'Find 1/5 of 400 first (80), then multiply by 3.', 'Tafuta 1/5 ya 400 kwanza (80), kisha zidisha kwa 3.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-7-Mathematics-Curriculum-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-MATHEMATICS-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-7-mathematics/)', '{"track":"v2","batch_id":"JIF-G7-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Fractions","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-MATH-Q11', 'grade-7', 'substrand-math-g7-numbers-02', 'FILL_BLANK',
  'A natural number with more than two factors (such as 12 or 18) is called a ______ number.', 'Nambari ya asili yenye vigawo zaidi ya viwili (kama 12 au 18) huitwa nambari ______.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["composite","Composite","COMPOSITE"]'::jsonb, 'A natural number with more than two factors (such as 12 or 18) is called a ______ number.',
  'Numbers with exactly two factors are prime, while numbers with more than two factors are composite numbers.', 'Nambari zenye vigawo viwili pekee ni tasa, ilhali zenye zaidi ya viwili ni nambari mchanganyiko (composite).', 'Opposite of a prime number; starts with ''c''.', 'Kinyume cha nambari tasa (composite / mchanganyiko).',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-7-Mathematics-Curriculum-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-MATHEMATICS-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-7-mathematics/)', '{"track":"v2","batch_id":"JIF-G7-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Factors","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-MATH-Q12', 'grade-7', 'substrand-math-g7-numbers-01', 'TRUE_FALSE',
  'True or False: The number 2 is the only even prime number.', 'Kweli au Si kweli: Nambari 2 ndiyo nambari tasa pekee iliyo shufwa (even).', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'True. The factors of 2 are only 1 and 2. Every other even number is divisible by 2, giving it more than two factors.', 'Kweli. Vigawo vya 2 ni 1 na 2 pekee. Nambari nyingine zote shufwa zinagawanyika kwa 2.', 'Check whether 4, 6, 8, or any larger even number can be prime.', 'Angalia ikiwa 4, 6, 8, au nambari nyingine shufwa inaweza kuwa tasa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-7-Mathematics-Curriculum-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-MATHEMATICS-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-7-mathematics/)', '{"track":"v2","batch_id":"JIF-G7-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Whole Numbers","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-MATH-Q13', 'grade-7', 'substrand-math-g7-numbers-03', 'FILL_BLANK',
  'The product of any non-zero fraction and its ______ is always equal to 1.', 'Zao la sehemu yoyote isiyo sifuri na ______ chake daima ni sawa na 1.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["reciprocal","Reciprocal","RECIPROCAL"]'::jsonb, 'The product of any non-zero fraction and its ______ is always equal to 1.',
  'Multiplying a fraction by its flipped partner (reciprocal), such as (5/7) × (7/5), cancels to 35/35 = 1.', 'Kuzidisha sehemu kwa kinyume chake (reciprocal), kama (5/7) × (7/5), kunatoa 35/35 = 1.', 'Starts with ''r'' — what you flip a fraction into (e.g., 7/5 for 5/7).', 'Neno la Kiswahili linalomaanisha sehemu iliyopinduliwa juu chini.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-7-Mathematics-Curriculum-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-MATHEMATICS-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-7-mathematics/)', '{"track":"v2","batch_id":"JIF-G7-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Fractions","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-MATH-Q14', 'grade-7', 'substrand-math-g7-numbers-03', 'MATCHING',
  'Match each Grade 7 Numbers expression to its exact result.', 'Oanisha kila hesabu ya Nambari ya Gredi ya 7 na jibu lake kamili.', NULL, NULL,
  'HARD', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"1/3 + 1/6","rightId":"r1","rightText":"1/2"},{"id":"pair-2","leftId":"l2","leftText":"2/5 × 15","rightId":"r2","rightText":"6"},{"id":"pair-3","leftId":"l3","leftText":"GCD(18, 24)","rightId":"r3","rightText":"6"},{"id":"pair-4","leftId":"l4","leftText":"LCM(4, 10)","rightId":"r4","rightText":"20"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Evaluating each item: 1/3 + 1/6 = 3/6 = 1/2, (2/5) × 15 = 6, GCD(18, 24) = 6, and LCM(4, 10) = 20.', '1/3+1/6 = 1/2, (2/5)×15 = 6, GCD(18, 24) = 6, na LCM(4, 10) = 20.', 'Compute each fraction sum/product, GCD, and LCM separately before pairing.', 'Kokotoa kila sehemu, GCD, na LCM kando kando kabla ya kuoanisha.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-7-Mathematics-Curriculum-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-MATHEMATICS-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-7-mathematics/)', '{"track":"v2","batch_id":"JIF-G7-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Fractions","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-MATH-Q15', 'grade-7', 'substrand-math-g7-numbers-03', 'ORDERING',
  'Arrange these four fractions in ASCENDING order (from smallest to largest).', 'Panga sehemu hizi nne kwa mpangilio wa KUPANDA (ndogo hadi kubwa).', NULL, NULL,
  'MEDIUM', '[{"id":"F1","text":"1/4"},{"id":"F2","text":"1/3"},{"id":"F3","text":"1/2"},{"id":"F4","text":"3/4"}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["F1","F2","F3","F4"]'::jsonb, '[]'::jsonb, NULL,
  'Using common denominator 12 gives 3/12 < 4/12 < 6/12 < 9/12, which is 1/4 < 1/3 < 1/2 < 3/4.', 'Kwa asili 12 tunapata 3/12 < 4/12 < 6/12 < 9/12, yaani 1/4 < 1/3 < 1/2 < 3/4.', 'Convert all four fractions to twelfths (3/12, 4/12, 6/12, 9/12).', 'Badilisha zote kuwa sehemu za kumi na mbili (3/12, 4/12, 6/12, 9/12).',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-7-Mathematics-Curriculum-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-MATHEMATICS-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-7-mathematics/)', '{"track":"v2","batch_id":"JIF-G7-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Fractions","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;