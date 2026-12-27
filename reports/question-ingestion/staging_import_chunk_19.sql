-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 19 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-MATH-Q01', 'grade-9', 'substrand-math-g9-numbers-01', 'MULTIPLE_CHOICE',
  'Evaluate: −12 + 20 − (−4)', 'Kokotoa: −12 + 20 − (−4)', NULL, NULL,
  'EASY', '[{"id":"A","text":"12"},{"id":"B","text":"4"},{"id":"C","text":"−12"},{"id":"D","text":"−4"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Subtracting a negative turns −(−4) into +4. Working left to right: −12 + 20 = 8, then 8 + 4 = 12.', 'Badilisha −(−4) kuwa +4. Kuanzia kushoto: −12 + 20 = 8, kisha 8 + 4 = 12.', 'Change the double negative −(−4) to +4 before adding left to right.', 'Badilisha alama mbili hasi −(−4) kuwa +4 kabla ya kujumlisha.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-431-6): https://www.teacherspalace.co.ke/uploads/documents/mathematics-grade-9-july-2024-revised-unlocked-min-2024-12-02-wfeyWLXyFY.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-mathematics/ (cross-checked with https://www.scribd.com/document/813728273/Grade-9-Mathematics-July-2024-Revised-Unlocked)', '{"track":"v2","batch_id":"JIF-G9-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Integers","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-MATH-Q02', 'grade-9', 'substrand-math-g9-numbers-01', 'MULTIPLE_CHOICE',
  'Work out: (−36) ÷ 4 + 5', 'Kokotoa: (−36) ÷ 4 + 5', NULL, NULL,
  'EASY', '[{"id":"A","text":"−4"},{"id":"B","text":"4"},{"id":"C","text":"−14"},{"id":"D","text":"14"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Divide first (BODMAS): (−36) ÷ 4 = −9 because the signs differ. Then add 5: −9 + 5 = −4.', 'Gawanya kwanza (BODMAS): (−36) ÷ 4 = −9 kwa sababu alama zinatofautiana. Kisha jumlisha 5 kupata −4.', 'Evaluate (−36) ÷ 4 first to get a negative result, then add 5.', 'Gawanya (−36) ÷ 4 kwanza kupata hasi, kisha jumlisha 5.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-431-6): https://www.teacherspalace.co.ke/uploads/documents/mathematics-grade-9-july-2024-revised-unlocked-min-2024-12-02-wfeyWLXyFY.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-mathematics/ (cross-checked with https://www.scribd.com/document/813728273/Grade-9-Mathematics-July-2024-Revised-Unlocked)', '{"track":"v2","batch_id":"JIF-G9-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Integers","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-MATH-Q03', 'grade-9', 'substrand-math-g9-numbers-01', 'MULTIPLE_CHOICE',
  'What is the cube of 4 (4³)?', 'Je, mchemraba wa 4 (4³) ni upi?', NULL, NULL,
  'EASY', '[{"id":"A","text":"64"},{"id":"B","text":"12"},{"id":"C","text":"16"},{"id":"D","text":"48"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Cubing multiplies 4 by itself three times (4 × 4 × 4). First 4 × 4 = 16, and then 16 × 4 = 64.', 'Mchemraba huzidisha 4 mara tatu: 4 × 4 = 16, na 16 × 4 = 64.', 'Multiply 4 × 4 × 4 — do not multiply 4 × 3.', 'Zidisha 4 × 4 × 4 — usizidishe 4 × 3.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-431-6): https://www.teacherspalace.co.ke/uploads/documents/mathematics-grade-9-july-2024-revised-unlocked-min-2024-12-02-wfeyWLXyFY.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-mathematics/ (cross-checked with https://www.scribd.com/document/813728273/Grade-9-Mathematics-July-2024-Revised-Unlocked)', '{"track":"v2","batch_id":"JIF-G9-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Cubes and Cube Roots","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-MATH-Q04', 'grade-9', 'substrand-math-g9-numbers-01', 'MULTIPLE_CHOICE',
  'Find the cube root of 125 (∛125).', 'Tafuta kipeuo cha tatu (cube root) cha 125 (∛125).', NULL, NULL,
  'EASY', '[{"id":"A","text":"5"},{"id":"B","text":"15"},{"id":"C","text":"25"},{"id":"D","text":"3"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Factoring 125 gives 5 × 5 × 5 = 5³. Taking one factor from the triple gives ∛125 = 5.', 'Kugawa 125 katika vigawo kunatoa 5 × 5 × 5 = 5³. Kuchukua kimoja kunatoa ∛125 = 5.', 'Which whole number multiplied by itself three times equals 125?', 'Ni nambari ipi ikizidishwa mara tatu inaleta 125?',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-431-6): https://www.teacherspalace.co.ke/uploads/documents/mathematics-grade-9-july-2024-revised-unlocked-min-2024-12-02-wfeyWLXyFY.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-mathematics/ (cross-checked with https://www.scribd.com/document/813728273/Grade-9-Mathematics-July-2024-Revised-Unlocked)', '{"track":"v2","batch_id":"JIF-G9-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Cubes and Cube Roots","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-MATH-Q05', 'grade-9', 'substrand-math-g9-numbers-01', 'MULTIPLE_CHOICE',
  'Simplify using laws of indices: 2³ × 2²', 'Rahisisha kwa kutumia sheria za vipeo: 2³ × 2²', NULL, NULL,
  'EASY', '[{"id":"A","text":"2⁵ (which equals 32)"},{"id":"B","text":"2⁶ (which equals 64)"},{"id":"C","text":"4⁵ (which equals 1,024)"},{"id":"D","text":"2¹ (which equals 2)"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'When multiplying powers with the same base (2), keep the base and add the indices: 2³⁺² = 2⁵ = 32.', 'Unapozidisha nguvu zenye msingi sawa (2), jumlisha vipeo: 2³⁺² = 2⁵ = 32.', 'Keep the base 2 and ADD the two exponents (3 + 2).', 'Bakisha msingi 2 kisha JUMLISHA vipeo viwili (3 + 2).',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-431-6): https://www.teacherspalace.co.ke/uploads/documents/mathematics-grade-9-july-2024-revised-unlocked-min-2024-12-02-wfeyWLXyFY.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-mathematics/ (cross-checked with https://www.scribd.com/document/813728273/Grade-9-Mathematics-July-2024-Revised-Unlocked)', '{"track":"v2","batch_id":"JIF-G9-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Indices and Logarithms","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-MATH-Q06', 'grade-9', 'substrand-math-g9-numbers-01', 'NUMBER_ENTRY',
  'Evaluate: 3³ + (−5) × 4. Enter the exact integer.', 'Kokotoa: 3³ + (−5) × 4. Andika nambari kamili.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["7"]'::jsonb, 'Evaluate: 3³ + (−5) × 4. Enter the exact integer.',
  'Apply BODMAS: first 3³ = 27 and (−5) × 4 = −20. Adding them gives 27 + (−20) = 7.', 'Tumia BODMAS: kwanza 3³ = 27 na (−5) × 4 = −20. Kujumlisha kunatoa 27 + (−20) = 7.', 'Find 3³ (27) and (−5) × 4 (−20) separately, then add them.', 'Kokotoa 3³ (27) na (−5) × 4 (−20) kando kando, kisha jumlisha.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-431-6): https://www.teacherspalace.co.ke/uploads/documents/mathematics-grade-9-july-2024-revised-unlocked-min-2024-12-02-wfeyWLXyFY.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-mathematics/ (cross-checked with https://www.scribd.com/document/813728273/Grade-9-Mathematics-July-2024-Revised-Unlocked)', '{"track":"v2","batch_id":"JIF-G9-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Integers","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","numericAnswer":{"value":7,"tolerance":0,"unit":""},"ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-MATH-Q07', 'grade-9', 'substrand-math-g9-numbers-01', 'NUMBER_ENTRY',
  'Use the prime factor method to evaluate ∛216. Enter the exact whole number.', 'Tumia njia ya vigawo tasa kukokotoa ∛216. Andika nambari kamili.', NULL, NULL,
  'HARD', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["6"]'::jsonb, 'Use the prime factor method to evaluate ∛216. Enter the exact whole number.',
  'Prime factoring gives 216 = (2 × 2 × 2) × (3 × 3 × 3). Taking one factor per triple yields 2 × 3 = 6.', 'Vigawo tasa vya 216 ni (2×2×2) × (3×3×3). Kuchukua kimoja kwa kila tatu kunatoa 2 × 3 = 6.', 'Split 216 into 8 × 27, then take the cube root of each part.', 'Gawanya 216 kuwa 8 × 27, kisha chukua kipeuo cha tatu cha kila sehemu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-431-6): https://www.teacherspalace.co.ke/uploads/documents/mathematics-grade-9-july-2024-revised-unlocked-min-2024-12-02-wfeyWLXyFY.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-mathematics/ (cross-checked with https://www.scribd.com/document/813728273/Grade-9-Mathematics-July-2024-Revised-Unlocked)', '{"track":"v2","batch_id":"JIF-G9-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Cubes and Cube Roots","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","numericAnswer":{"value":6,"tolerance":0,"unit":""},"ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-MATH-Q08', 'grade-9', 'substrand-math-g9-numbers-01', 'NUMBER_ENTRY',
  'Find the value of the common logarithm log₁₀(10,000). Enter the exact number.', 'Tafuta thamani ya logarithmu ya kawaida log₁₀(10,000). Andika nambari kamili.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["4"]'::jsonb, 'Find the value of the common logarithm log₁₀(10,000). Enter the exact number.',
  'Because 10 × 10 × 10 × 10 = 10⁴ = 10,000, the common logarithm log₁₀(10,000) equals 4.', 'Kwa kuwa 10⁴ = 10,000, logarithmu ya kawaida log₁₀(10,000) ni sawa na 4.', 'Count how many zeros follow the 1 in 10,000 to find the power of 10.', 'Hesabu idadi ya sifuri baada ya 1 katika 10,000 ili kupata nguvu ya 10.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-431-6): https://www.teacherspalace.co.ke/uploads/documents/mathematics-grade-9-july-2024-revised-unlocked-min-2024-12-02-wfeyWLXyFY.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-mathematics/ (cross-checked with https://www.scribd.com/document/813728273/Grade-9-Mathematics-July-2024-Revised-Unlocked)', '{"track":"v2","batch_id":"JIF-G9-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Indices and Logarithms","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","numericAnswer":{"value":4,"tolerance":0,"unit":""},"ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-MATH-Q09', 'grade-9', 'substrand-math-g9-numbers-01', 'SCENARIO',
  'What is the volume of the cubic rainwater tank?', 'Ni upi ujazo wa tanki hilo la mchemraba la maji ya mvua?', 'A farmer in Nyeri builds a cubic concrete rainwater tank whose inner length, width, and height each measure 3 m. She wants to know the tank''s volume in cubic metres (m³).', 'Mkulima huko Nyeri anajenga tanki la mchemraba la maji ya mvua lenye urefu, upana, na kimo cha mita 3 kila upande. Anataka kujua ujazo wake kwa mita za ujazo (m³).',
  'MEDIUM', '[{"id":"A","text":"27 m³"},{"id":"B","text":"9 m³"},{"id":"C","text":"18 m³"},{"id":"D","text":"12 m³"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'The volume of a cubic tank equals side × side × side (side³). Substituting 3 m gives 3 × 3 × 3 = 27 m³.', 'Ujazo wa mchemraba ni upande³ = 3 × 3 × 3 = 27 m³.', 'Use the cube volume formula: length × width × height (3 × 3 × 3).', 'Zidisha urefu × upana × kimo: 3 × 3 × 3.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-431-6): https://www.teacherspalace.co.ke/uploads/documents/mathematics-grade-9-july-2024-revised-unlocked-min-2024-12-02-wfeyWLXyFY.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-mathematics/ (cross-checked with https://www.scribd.com/document/813728273/Grade-9-Mathematics-July-2024-Revised-Unlocked)', '{"track":"v2","batch_id":"JIF-G9-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Cubes and Cube Roots","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-MATH-Q10', 'grade-9', 'substrand-math-g9-numbers-01', 'SCENARIO',
  'What was the temperature at 6:00 p.m.?', 'Joto lilikuwa kiasi gani kufikia saa 12 jioni?', 'At 5:00 a.m. in Nyahururu, the temperature was −6°C. By 11:00 a.m. it rose by 14°C, and by 6:00 p.m. it dropped by 5°C.', 'Saa 11 alfajiri huko Nyahururu, joto lilikuwa −6°C. Kufikia saa 5 asubuhi lilipanda kwa 14°C, na kufikia saa 12 jioni likashuka kwa 5°C.',
  'MEDIUM', '[{"id":"A","text":"3°C"},{"id":"B","text":"−3°C"},{"id":"C","text":"13°C"},{"id":"D","text":"−15°C"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Model the temperature changes with signed integers: −6 + 14 − 5. First −6 + 14 = 8°C, then 8 − 5 = 3°C.', 'Andika mabadiliko kama −6 + 14 − 5. Kwanza −6 + 14 = 8°C; kisha 8 − 5 = 3°C.', 'Start at −6 on the thermometer, add 14°C, then subtract 5°C.', 'Kokotoa −6 + 14 kwanza, kisha toa 5.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-431-6): https://www.teacherspalace.co.ke/uploads/documents/mathematics-grade-9-july-2024-revised-unlocked-min-2024-12-02-wfeyWLXyFY.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-mathematics/ (cross-checked with https://www.scribd.com/document/813728273/Grade-9-Mathematics-July-2024-Revised-Unlocked)', '{"track":"v2","batch_id":"JIF-G9-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Integers","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-MATH-Q11', 'grade-9', 'substrand-math-g9-numbers-01', 'FILL_BLANK',
  'When dividing two powers with the same base, keep the base and ______ the indices.', 'Unapogawanya nguvu mbili zenye msingi sawa, bakisha msingi kisha ______ vipeo.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["subtract","Subtract","SUBTRACT"]'::jsonb, 'When dividing two powers with the same base, keep the base and ______ the indices.',
  'The division law of indices states aᵐ ÷ aⁿ = aᵐ⁻ⁿ, so you subtract the second exponent from the first.', 'Sheria ya mgawanyo ya vipeo ni aᵐ ÷ aⁿ = aᵐ⁻ⁿ, hivyo unatoa kipeo cha pili kutoka cha kwanza.', 'Multiplication adds indices; what opposite operation does division do?', 'Kuzidisha hujumlisha vipeo; kugawanya hufanya nini?',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-431-6): https://www.teacherspalace.co.ke/uploads/documents/mathematics-grade-9-july-2024-revised-unlocked-min-2024-12-02-wfeyWLXyFY.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-mathematics/ (cross-checked with https://www.scribd.com/document/813728273/Grade-9-Mathematics-July-2024-Revised-Unlocked)', '{"track":"v2","batch_id":"JIF-G9-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Indices and Logarithms","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-MATH-Q12', 'grade-9', 'substrand-math-g9-numbers-01', 'TRUE_FALSE',
  'True or False: By the zero-index law, 7⁰ is equal to 0.', 'Kweli au Si kweli: Kulingana na sheria ya kipeo sifuri, 7⁰ ni sawa na 0.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'False. Any non-zero base raised to the power 0 equals 1 (since 7³ ÷ 7³ = 7⁰ = 1), never 0.', 'Si kweli. Nambari yoyote isiyo sifuri ikiinuliwa kwa nguvu 0 ni sawa na 1 (7³ ÷ 7³ = 7⁰ = 1), si 0.', 'Use the division law of indices on 7³ ÷ 7³ to verify the value of 7⁰.', 'Angalia jibu la 7 ÷ 7 kwa kutumia sheria ya mgawanyo ya vipeo.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-431-6): https://www.teacherspalace.co.ke/uploads/documents/mathematics-grade-9-july-2024-revised-unlocked-min-2024-12-02-wfeyWLXyFY.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-mathematics/ (cross-checked with https://www.scribd.com/document/813728273/Grade-9-Mathematics-July-2024-Revised-Unlocked)', '{"track":"v2","batch_id":"JIF-G9-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Indices and Logarithms","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-MATH-Q13', 'grade-9', 'substrand-math-g9-numbers-01', 'FILL_BLANK',
  'In the power expression 5⁶, the number 5 is called the ______ and 6 is the index.', 'Katika 5⁶, nambari 5 huitwa ______ na 6 huitwa kipeo.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["base","Base","BASE"]'::jsonb, 'In the power expression 5⁶, the number 5 is called the ______ and 6 is the index.',
  'The base (5) is the number being repeatedly multiplied, while the index (6) shows how many times it appears.', 'Msingi (5) ni nambari inayozidishwa mara nyingi, ilhali kipeo (6) huonyesha mara ngapi inajirudia.', 'Look for the math term starting with ''b'' for the bottom number of a power.', 'Inaitwa nini sehemu ya chini inayobeba kipeo?',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-431-6): https://www.teacherspalace.co.ke/uploads/documents/mathematics-grade-9-july-2024-revised-unlocked-min-2024-12-02-wfeyWLXyFY.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-mathematics/ (cross-checked with https://www.scribd.com/document/813728273/Grade-9-Mathematics-July-2024-Revised-Unlocked)', '{"track":"v2","batch_id":"JIF-G9-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Indices and Logarithms","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-MATH-Q14', 'grade-9', 'substrand-math-g9-numbers-01', 'MATCHING',
  'Match each Grade 9 Numbers expression to its exact value.', 'Oanisha kila hesabu ya Nambari ya Gredi ya 9 na thamani yake kamili.', NULL, NULL,
  'HARD', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"2³","rightId":"r1","rightText":"8"},{"id":"pair-2","leftId":"l2","leftText":"∛64","rightId":"r2","rightText":"4"},{"id":"pair-3","leftId":"l3","leftText":"5⁶ ÷ 5⁴","rightId":"r3","rightText":"25"},{"id":"pair-4","leftId":"l4","leftText":"log₁₀(1,000)","rightId":"r4","rightText":"3"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Evaluating each item: 2³ = 8, ∛64 = 4 (since 4³ = 64), 5⁶ ÷ 5⁴ = 5² = 25, and log₁₀(1,000) = 3 (10³ = 1,000).', '2³ = 8, ∛64 = 4, 5⁶ ÷ 5⁴ = 5² = 25, na log₁₀(1,000) = 3 (10³ = 1,000).', 'Evaluate each cube, cube root, index quotient, and base-10 logarithm separately.', 'Kokotoa kila mchemraba, kipeuo cha tatu, mgawanyo wa vipeo, na logarithmu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-431-6): https://www.teacherspalace.co.ke/uploads/documents/mathematics-grade-9-july-2024-revised-unlocked-min-2024-12-02-wfeyWLXyFY.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-mathematics/ (cross-checked with https://www.scribd.com/document/813728273/Grade-9-Mathematics-July-2024-Revised-Unlocked)', '{"track":"v2","batch_id":"JIF-G9-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Indices and Logarithms","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-MATH-Q15', 'grade-9', 'substrand-math-g9-numbers-01', 'ORDERING',
  'Arrange these four powers in ASCENDING order of value (from smallest to largest).', 'Panga nguvu hizi nne kwa mpangilio wa KUPANDA wa thamani (ndogo hadi kubwa).', NULL, NULL,
  'HARD', '[{"id":"P1","text":"2³"},{"id":"P2","text":"3²"},{"id":"P3","text":"4²"},{"id":"P4","text":"3³"}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["P1","P2","P3","P4"]'::jsonb, '[]'::jsonb, NULL,
  'Evaluating each power gives 2³ = 8, 3² = 9, 4² = 16, and 3³ = 27. In ascending order: 8 < 9 < 16 < 27.', 'Kukokotoa kila nguvu kunatoa 2³ = 8, 3² = 9, 4² = 16, na 3³ = 27. Kwa kupanda: 8 < 9 < 16 < 27.', 'Calculate each value first (8, 9, 16, 27), then sort smallest to largest.', 'Kokotoa thamani ya kila moja kwanza (8, 9, 16, 27), kisha panga.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-431-6): https://www.teacherspalace.co.ke/uploads/documents/mathematics-grade-9-july-2024-revised-unlocked-min-2024-12-02-wfeyWLXyFY.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-mathematics/ (cross-checked with https://www.scribd.com/document/813728273/Grade-9-Mathematics-July-2024-Revised-Unlocked)', '{"track":"v2","batch_id":"JIF-G9-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Cubes and Cube Roots","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;