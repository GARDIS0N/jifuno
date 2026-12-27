-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 13 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-MATH-Q01', 'grade-8', 'substrand-math-g8-numbers-01', 'MULTIPLE_CHOICE',
  'Evaluate: −7 + 12', 'Kokotoa: −7 + 12', NULL, NULL,
  'EASY', '[{"id":"A","text":"5"},{"id":"B","text":"−5"},{"id":"C","text":"19"},{"id":"D","text":"−19"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Starting at −7 on the number line and moving 12 units to the right crosses 0 (7 units) and lands 5 units past 0, giving +5.', 'Ukianzia −7 kwenye mstari wa nambari na kusonga hatua 12 kulia, unavuka 0 (hatua 7) na kutua kwenye +5.', 'Start at −7 on the number line and jump 12 steps to the right.', 'Anzia −7 kwenye mstari wa nambari kisha ruka hatua 12 kwenda kulia.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-793-5): https://schoolsnetkenya.com/e-resources/2026/junior-secondary/grade-8/Mathematics-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-MATHEMATICS2024-TEACHER.CO_.KE_.pdf', '{"track":"v2","batch_id":"JIF-G8-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Integers","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-MATH-Q02', 'grade-8', 'substrand-math-g8-numbers-01', 'MULTIPLE_CHOICE',
  'Work out: −15 − (−9)', 'Kokotoa: −15 − (−9)', NULL, NULL,
  'EASY', '[{"id":"A","text":"−6"},{"id":"B","text":"−24"},{"id":"C","text":"6"},{"id":"D","text":"24"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Subtracting a negative number is the same as adding its positive opposite: −15 − (−9) = −15 + 9 = −6.', 'Kutoa nambari hasi ni sawa na kujumlisha kinyume chake chanya: −15 − (−9) = −15 + 9 = −6.', 'Change the double negative −(−9) into +9 before computing.', 'Badilisha alama mbili hasi −(−9) kuwa +9 kabla ya kukokotoa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-793-5): https://schoolsnetkenya.com/e-resources/2026/junior-secondary/grade-8/Mathematics-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-MATHEMATICS2024-TEACHER.CO_.KE_.pdf', '{"track":"v2","batch_id":"JIF-G8-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Integers","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-MATH-Q03', 'grade-8', 'substrand-math-g8-numbers-01', 'MULTIPLE_CHOICE',
  'Find the sum: 2/3 + 1/6', 'Tafuta jumla: 2/3 + 1/6', NULL, NULL,
  'EASY', '[{"id":"A","text":"5/6"},{"id":"B","text":"3/9"},{"id":"C","text":"3/6"},{"id":"D","text":"1/3"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Convert 2/3 to an equivalent fraction with denominator 6: 2/3 = 4/6. Adding 4/6 + 1/6 gives 5/6.', 'Badilisha 2/3 kuwa sehemu yenye asili 6: 2/3 = 4/6. Kisha jumlisha 4/6 + 1/6 kupata 5/6.', 'Use 6 as the common denominator by rewriting 2/3 as 4/6.', 'Tumia 6 kama kigawo cha pamoja kwa kuandika 2/3 kama 4/6.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-793-5): https://schoolsnetkenya.com/e-resources/2026/junior-secondary/grade-8/Mathematics-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-MATHEMATICS2024-TEACHER.CO_.KE_.pdf', '{"track":"v2","batch_id":"JIF-G8-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Fractions","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-MATH-Q04', 'grade-8', 'substrand-math-g8-numbers-01', 'MULTIPLE_CHOICE',
  'Evaluate: 3/4 ÷ 3/8', 'Kokotoa: 3/4 ÷ 3/8', NULL, NULL,
  'EASY', '[{"id":"A","text":"2"},{"id":"B","text":"9/32"},{"id":"C","text":"1/2"},{"id":"D","text":"4"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Keep the first fraction, change ÷ to ×, and flip the second fraction: 3/4 × 8/3 = 24/12 = 2.', 'Bakisha sehemu ya kwanza, badilisha ÷ kuwa ×, na pindua sehemu ya pili: 3/4 × 8/3 = 24/12 = 2.', 'Multiply 3/4 by the reciprocal of 3/8, which is 8/3.', 'Zidisha 3/4 kwa kinyume cha 3/8 ambacho ni 8/3.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-793-5): https://schoolsnetkenya.com/e-resources/2026/junior-secondary/grade-8/Mathematics-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-MATHEMATICS2024-TEACHER.CO_.KE_.pdf', '{"track":"v2","batch_id":"JIF-G8-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Fractions","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-MATH-Q05', 'grade-8', 'substrand-math-g8-numbers-01', 'MULTIPLE_CHOICE',
  'Multiply: 4.5 × 0.2', 'Zidisha: 4.5 × 0.2', NULL, NULL,
  'EASY', '[{"id":"A","text":"0.9"},{"id":"B","text":"9.0"},{"id":"C","text":"0.09"},{"id":"D","text":"4.7"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Multiply the whole numbers: 45 × 2 = 90. Because there are 2 total decimal places, placing the point gives 0.90 = 0.9.', 'Zidisha nambari nzima: 45 × 2 = 90. Kwa kuwa kuna nafasi 2 za desimali, jibu ni 0.90 = 0.9.', 'Compute 45 × 2 first, then count 2 decimal places from the right.', 'Kokotoa 45 × 2 kwanza, kisha hesabu nafasi 2 za desimali kutoka kulia.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-793-5): https://schoolsnetkenya.com/e-resources/2026/junior-secondary/grade-8/Mathematics-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-MATHEMATICS2024-TEACHER.CO_.KE_.pdf', '{"track":"v2","batch_id":"JIF-G8-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Decimals","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-MATH-Q06', 'grade-8', 'substrand-math-g8-numbers-01', 'NUMBER_ENTRY',
  'Evaluate: (−8) × (−6) + (−10). Enter the exact integer.', 'Kokotoa: (−8) × (−6) + (−10). Andika nambari kamili.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["38"]'::jsonb, 'Evaluate: (−8) × (−6) + (−10). Enter the exact integer.',
  'Multiply first (BODMAS): (−8) × (−6) = +48 because both signs are negative. Then add −10: 48 − 10 = 38.', 'Zidisha kwanza (BODMAS): (−8) × (−6) = +48 kwa sababu alama zote ni hasi. Kisha jumlisha −10: 48 − 10 = 38.', 'Work out (−8) × (−6) first (same signs make positive), then subtract 10.', 'Kokotoa (−8) × (−6) kwanza (alama zinazofanana huleta chanya), kisha toa 10.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-793-5): https://schoolsnetkenya.com/e-resources/2026/junior-secondary/grade-8/Mathematics-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-MATHEMATICS2024-TEACHER.CO_.KE_.pdf', '{"track":"v2","batch_id":"JIF-G8-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Integers","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","numericAnswer":{"value":38,"tolerance":0,"unit":""},"ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-MATH-Q07', 'grade-8', 'substrand-math-g8-numbers-01', 'NUMBER_ENTRY',
  'Evaluate: (5/6 − 1/3) × 12. Enter the exact number.', 'Kokotoa: (5/6 − 1/3) × 12. Andika nambari kamili.', NULL, NULL,
  'HARD', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["6"]'::jsonb, 'Evaluate: (5/6 − 1/3) × 12. Enter the exact number.',
  'Solve brackets first: 5/6 − 1/3 = 5/6 − 2/6 = 3/6 = 1/2. Then multiply by 12: (1/2) × 12 = 6.', 'Anza na mabano: 5/6 − 1/3 = 5/6 − 2/6 = 3/6 = 1/2. Kisha zidisha kwa 12: (1/2) × 12 = 6.', 'Rewrite 1/3 as 2/6 inside the brackets first, then multiply by 12.', 'Andika 1/3 kama 2/6 ndani ya mabano kwanza, kisha zidisha kwa 12.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-793-5): https://schoolsnetkenya.com/e-resources/2026/junior-secondary/grade-8/Mathematics-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-MATHEMATICS2024-TEACHER.CO_.KE_.pdf', '{"track":"v2","batch_id":"JIF-G8-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Fractions","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","numericAnswer":{"value":6,"tolerance":0,"unit":""},"ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-MATH-Q08', 'grade-8', 'substrand-math-g8-numbers-01', 'NUMBER_ENTRY',
  'Divide: 12.6 ÷ 0.3. Enter the exact quotient.', 'Gawanya: 12.6 ÷ 0.3. Andika jibu kamili.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["42"]'::jsonb, 'Divide: 12.6 ÷ 0.3. Enter the exact quotient.',
  'Multiply both numbers by 10 to clear decimals: 12.6 ÷ 0.3 = 126 ÷ 3 = 42. Check: 42 × 0.3 = 12.6.', 'Zidisha nambari zote mbili kwa 10 kuondoa desimali: 12.6 ÷ 0.3 = 126 ÷ 3 = 42.', 'Shift both decimal points one place right to solve 126 ÷ 3.', 'Sogeza nukta za desimali nafasi moja kulia ili ukokotoe 126 ÷ 3.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-793-5): https://schoolsnetkenya.com/e-resources/2026/junior-secondary/grade-8/Mathematics-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-MATHEMATICS2024-TEACHER.CO_.KE_.pdf', '{"track":"v2","batch_id":"JIF-G8-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Decimals","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","numericAnswer":{"value":42,"tolerance":0,"unit":""},"ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-MATH-Q09', 'grade-8', 'substrand-math-g8-numbers-01', 'SCENARIO',
  'What is the final temperature inside the cold storage unit?', 'Ni lipi joto la mwisho ndani ya chumba hicho cha baridi?', 'In a cold storage unit in Eldoret, the temperature starts at 18°C. After the cooling switch is turned on, it drops by 23°C. Later, the door opens briefly and it rises by 9°C.', 'Katika chumba cha baridi huko Eldoret, joto linaanza kwenye 18°C. Baada ya kuwasha mtambo wa kupozea, linashuka kwa 23°C. Baadaye mlango unafunguliwa kidogo na linapanda kwa 9°C.',
  'MEDIUM', '[{"id":"A","text":"4°C"},{"id":"B","text":"−4°C"},{"id":"C","text":"−14°C"},{"id":"D","text":"14°C"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Write the changes as integers: 18 − 23 + 9. First 18 − 23 = −5°C; then −5 + 9 = +4°C.', 'Andika mabadiliko kama nambari kamili: 18 − 23 + 9. Kwanza 18 − 23 = −5°C; kisha −5 + 9 = +4°C.', 'Compute 18 − 23 first to get a negative temperature, then add 9.', 'Kokotoa 18 − 23 kwanza kupata joto hasi, kisha jumlisha 9.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-793-5): https://schoolsnetkenya.com/e-resources/2026/junior-secondary/grade-8/Mathematics-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-MATHEMATICS2024-TEACHER.CO_.KE_.pdf', '{"track":"v2","batch_id":"JIF-G8-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Integers","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-MATH-Q10', 'grade-8', 'substrand-math-g8-numbers-01', 'SCENARIO',
  'How much maize flour remained unused?', 'Ni kiasi gani cha unga wa mahindi kilichobaki bila kutumika?', 'A catering group bought 2½ kg of maize flour. They used ¾ kg for the morning lesson and ½ kg for the afternoon demonstration.', 'Kikundi cha upishi kilinunua kilo 2½ za unga wa mahindi. Kilitumia kilo ¾ kwa somo la asubuhi na kilo ½ kwa maonyesho ya mchana.',
  'HARD', '[{"id":"A","text":"1¼ kg"},{"id":"B","text":"1¾ kg"},{"id":"C","text":"¾ kg"},{"id":"D","text":"2 kg"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Convert to quarters: 2½ = 10/4, ¾ = 3/4, ½ = 2/4. Remaining: 10/4 − 3/4 − 2/4 = 5/4 = 1¼ kg.', 'Badilisha kuwa robo: 2½ = 10/4, ¾ = 3/4, ½ = 2/4. Uliobaki: 10/4 − 3/4 − 2/4 = 5/4 = 1¼ kg.', 'Rewrite all weights as quarters: 10/4 − 3/4 − 2/4.', 'Andika uzani wote kama robo: 10/4 − 3/4 − 2/4.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-793-5): https://schoolsnetkenya.com/e-resources/2026/junior-secondary/grade-8/Mathematics-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-MATHEMATICS2024-TEACHER.CO_.KE_.pdf', '{"track":"v2","batch_id":"JIF-G8-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Fractions","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-MATH-Q11', 'grade-8', 'substrand-math-g8-numbers-01', 'FILL_BLANK',
  'To divide one fraction by another, keep the first fraction and multiply by the ______ of the second fraction.', 'Ili kugawanya sehemu moja kwa nyingine, bakisha ya kwanza kisha zidisha kwa ______ ya sehemu ya pili.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["reciprocal","Reciprocal","RECIPROCAL"]'::jsonb, 'To divide one fraction by another, keep the first fraction and multiply by the ______ of the second fraction.',
  'Flipping the numerator and denominator of the second fraction produces its reciprocal, turning division into multiplication.', 'Kupindua kiasili na asili ya sehemu ya pili kunatoa kinyume chake, na kubadilisha mgawanyo kuwa uzidishaji.', 'This math word means ''flipped fraction'', such as 8/3 for 3/8.', 'Hili ni neno la hisabati linalomaanisha sehemu iliyopinduliwa juu chini.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-793-5): https://schoolsnetkenya.com/e-resources/2026/junior-secondary/grade-8/Mathematics-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-MATHEMATICS2024-TEACHER.CO_.KE_.pdf', '{"track":"v2","batch_id":"JIF-G8-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Fractions","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-MATH-Q12', 'grade-8', 'substrand-math-g8-numbers-01', 'TRUE_FALSE',
  'True or False: The sum −4 + (−9) is equal to +13.', 'Kweli au Si kweli: Jumla ya −4 + (−9) ni sawa na +13.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'False. Adding two negative numbers moves further left on the number line, so −4 + (−9) = −13, not +13.', 'Si kweli. Kujumlisha nambari mbili hasi husonga zaidi kushoto, hivyo −4 + (−9) = −13, siyo +13.', 'Does moving 9 steps left from −4 cross into positive numbers?', 'Je, kusonga hatua 9 kushoto kutoka −4 kunaleta nambari chanya?',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-793-5): https://schoolsnetkenya.com/e-resources/2026/junior-secondary/grade-8/Mathematics-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-MATHEMATICS2024-TEACHER.CO_.KE_.pdf', '{"track":"v2","batch_id":"JIF-G8-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Integers","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-MATH-Q13', 'grade-8', 'substrand-math-g8-numbers-01', 'FILL_BLANK',
  'In the decimal 0.0456, leading zeros before the 4 do NOT count as ______ figures.', 'Katika desimali 0.0456, sifuri za mwanzo kabla ya 4 hazihesabiwi kama tarakimu ______.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["significant","Significant","SIGNIFICANT"]'::jsonb, 'In the decimal 0.0456, leading zeros before the 4 do NOT count as ______ figures.',
  'Significant figures start counting at the first non-zero digit (4), so 0.0456 has exactly 3 significant figures.', 'Tarakimu muhimu huanza kuhesabiwa kutoka tarakimu ya kwanza isiyo sifuri (4), hivyo 0.0456 ina tarakimu muhimu 3.', 'Starts with ''s'' — abbreviated as s.f. in Grade 8 rounding.', 'Neno hili la Kiswahili humaanisha ''zenye maana'' au ''muhimu'' (s.f.).',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-793-5): https://schoolsnetkenya.com/e-resources/2026/junior-secondary/grade-8/Mathematics-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-MATHEMATICS2024-TEACHER.CO_.KE_.pdf', '{"track":"v2","batch_id":"JIF-G8-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Decimals","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-MATH-Q14', 'grade-8', 'substrand-math-g8-numbers-01', 'MATCHING',
  'Match each Grade 8 Numbers expression or concept to its exact value.', 'Oanisha kila hesabu au dhana ya Nambari ya Gredi ya 8 na thamani yake kamili.', NULL, NULL,
  'HARD', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"(−6) × 4","rightId":"r1","rightText":"−24"},{"id":"pair-2","leftId":"l2","leftText":"(−18) ÷ (−3)","rightId":"r2","rightText":"6"},{"id":"pair-3","leftId":"l3","leftText":"1/2 + 1/4","rightId":"r3","rightText":"3/4"},{"id":"pair-4","leftId":"l4","leftText":"Number of s.f. in 0.0456","rightId":"r4","rightText":"3"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '(−6)×4 = −24 (unlike signs), (−18)÷(−3) = 6 (like signs), 1/2+1/4 = 3/4, and 0.0456 has 3 significant figures (4, 5, 6).', '(−6)×4 = −24, (−18)÷(−3) = 6, 1/2+1/4 = 3/4, na 0.0456 ina tarakimu muhimu 3 (4, 5, 6).', 'Check sign rules for integers, LCM for fractions, and first non-zero digit for s.f.', 'Angalia kanuni za alama, kigawo cha pamoja, na tarakimu ya kwanza isiyo sifuri.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-793-5): https://schoolsnetkenya.com/e-resources/2026/junior-secondary/grade-8/Mathematics-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-MATHEMATICS2024-TEACHER.CO_.KE_.pdf', '{"track":"v2","batch_id":"JIF-G8-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Decimals","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-MATH-Q15', 'grade-8', 'substrand-math-g8-numbers-01', 'ORDERING',
  'Arrange these integers in ASCENDING order (from smallest to largest).', 'Panga nambari hizi kamili kwa mpangilio wa KUPANDA (kutoka ndogo hadi kubwa).', NULL, NULL,
  'MEDIUM', '[{"id":"N1","text":"−12"},{"id":"N2","text":"−3"},{"id":"N3","text":"0"},{"id":"N4","text":"4"}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["N1","N2","N3","N4"]'::jsonb, '[]'::jsonb, NULL,
  'On the number line from left to right, −12 is furthest left (smallest), followed by −3, then 0, and 4 is largest.', 'Kwenye mstari wa nambari kutoka kushoto kwenda kulia, −12 ni ndogo zaidi, ikifuatiwa na −3, kisha 0, na 4 ni kubwa zaidi.', 'Think left-to-right on a number line: deeper negatives are smaller.', 'Fikiria kushoto kwenda kulia kwenye mstari wa nambari: hasi kubwa zaidi ni ndogo.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-793-5): https://schoolsnetkenya.com/e-resources/2026/junior-secondary/grade-8/Mathematics-Design.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-MATHEMATICS2024-TEACHER.CO_.KE_.pdf', '{"track":"v2","batch_id":"JIF-G8-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Integers","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;