-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 5 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-MATH-Q01', 'grade-6', 'substrand-g6-math-u1', 'MULTIPLE_CHOICE',
  'What is the total value of the digit 8 in the number 482,750?', 'Je, thamani jumla (total value) ya tarakimu 8 katika nambari 482,750 ni ipi?', NULL, NULL,
  'EASY', '[{"id":"A","text":"8,000"},{"id":"B","text":"80,000"},{"id":"C","text":"800,000"},{"id":"D","text":"800"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'In 482,750, the digit 8 sits in the Ten Thousands place. Multiplying 8 × 10,000 gives a total value of 80,000.', 'Katika 482,750, tarakimu 8 iko kwenye nafasi ya makumi elfu. Kuzidisha 8 × 10,000 kunatoa thamani jumla ya 80,000.', 'Count the place values from the right: Ones, Tens, Hundreds, Thousands, then Ten Thousands.', 'Hesabu nafasi kutoka kulia: mamoja, makumi, mamia, maelfu, kisha makumi elfu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KEC: https://lms.kec.ac.ke/mod/book/view.php?id=718&chapterid=1173 (cross-checked with KICD Revised 2024 Grade 6 Mathematics Design ISBN 978-9914-724-87-5 mirror: https://www.scribd.com/document/820603964/GRADE-6-MATHEMATICS-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G6-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Whole Numbers","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-MATH-Q02', 'grade-6', 'substrand-g6-math-u2', 'MULTIPLE_CHOICE',
  'Which of the following is equal to 15² (15 squared)?', 'Ni ipi kati ya nambari zifuatazo iliyo sawa na 15² (15 mraba)?', NULL, NULL,
  'EASY', '[{"id":"A","text":"30"},{"id":"B","text":"125"},{"id":"C","text":"225"},{"id":"D","text":"215"}]'::jsonb, 'C', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Squaring a number means multiplying it by itself: 15² = 15 × 15 = 225. Note that 15 × 2 = 30 is doubling, not squaring.', 'Mraba wa nambari ni kuizidisha yenyewe kwa yenyewe: 15² = 15 × 15 = 225. Kumbuka 15 × 2 = 30 ni maradufu, si mraba.', 'Multiply 15 by itself (15 × 15), not by 2.', 'Zidisha 15 kwa 15 (15 × 15), si kwa 2.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KEC: https://lms.kec.ac.ke/mod/book/view.php?id=718&chapterid=1173 (cross-checked with KICD Revised 2024 Grade 6 Mathematics Design ISBN 978-9914-724-87-5 mirror: https://www.scribd.com/document/820603964/GRADE-6-MATHEMATICS-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G6-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Multiplication","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-MATH-Q03', 'grade-6', 'substrand-g6-math-u2', 'MULTIPLE_CHOICE',
  'Work out: 24 + 36 ÷ 6 × 2 using the correct order of operations (BODMAS).', 'Kokotoa: 24 + 36 ÷ 6 × 2 ukifuata mpangilio sahihi wa matendo (BODMAS).', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"36"},{"id":"B","text":"20"},{"id":"C","text":"27"},{"id":"D","text":"48"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Division and multiplication go left to right before addition: 36 ÷ 6 = 6, then 6 × 2 = 12, then 24 + 12 = 36.', 'Kugawanya na kuzidisha hufanywa kutoka kushoto kwenda kulia kabla ya kujumlisha: 36 ÷ 6 = 6, kisha 6 × 2 = 12, kisha 24 + 12 = 36.', 'Start with 36 ÷ 6, then multiply by 2, and add 24 last.', 'Anza na 36 ÷ 6, kisha zidisha kwa 2, halafu jumlisha 24 mwishoni.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KEC: https://lms.kec.ac.ke/mod/book/view.php?id=718&chapterid=1173 (cross-checked with KICD Revised 2024 Grade 6 Mathematics Design ISBN 978-9914-724-87-5 mirror: https://www.scribd.com/document/820603964/GRADE-6-MATHEMATICS-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G6-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Division","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-MATH-Q04', 'grade-6', 'substrand-g6-math-u2', 'MULTIPLE_CHOICE',
  'What is the best estimate for 135 × 24 obtained by rounding each number to the nearest ten?', 'Ni lipi kadirio bora zaidi la 135 × 24 kwa kukadiria kila nambari hadi kumi la karibu?', NULL, NULL,
  'EASY', '[{"id":"A","text":"2,800"},{"id":"B","text":"1,400"},{"id":"C","text":"3,900"},{"id":"D","text":"280"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Rounding to the nearest ten gives 135 → 140 and 24 → 20. Multiplying 140 × 20 gives the quick estimate 2,800.', 'Kukadiria hadi kumi la karibu kunatoa 135 → 140 na 24 → 20. Kuzidisha 140 × 20 kunatoa kadirio la haraka la 2,800.', 'Round 135 up to 140 and 24 down to 20, then multiply.', 'Kadiria 135 juu kuwa 140 na 24 chini kuwa 20, kisha zidisha.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KEC: https://lms.kec.ac.ke/mod/book/view.php?id=718&chapterid=1173 (cross-checked with KICD Revised 2024 Grade 6 Mathematics Design ISBN 978-9914-724-87-5 mirror: https://www.scribd.com/document/820603964/GRADE-6-MATHEMATICS-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G6-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Multiplication","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-MATH-Q05', 'grade-6', 'substrand-g6-math-u2', 'MULTIPLE_CHOICE',
  'Solve: 50 − (18 ÷ 3) × 4.', 'Tatua: 50 − (18 ÷ 3) × 4.', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"26"},{"id":"B","text":"176"},{"id":"C","text":"32"},{"id":"D","text":"14"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Evaluate brackets first: 18 ÷ 3 = 6. Multiply next: 6 × 4 = 24. Finally subtract: 50 − 24 = 26.', 'Anza na mabano: 18 ÷ 3 = 6. Kisha zidisha: 6 × 4 = 24. Mwisho toa: 50 − 24 = 26.', 'Always solve inside the brackets (18 ÷ 3) first before multiplying by 4.', 'Daima anza na hesabu iliyo ndani ya mabano (18 ÷ 3) kabla ya kuzidisha kwa 4.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KEC: https://lms.kec.ac.ke/mod/book/view.php?id=718&chapterid=1173 (cross-checked with KICD Revised 2024 Grade 6 Mathematics Design ISBN 978-9914-724-87-5 mirror: https://www.scribd.com/document/820603964/GRADE-6-MATHEMATICS-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G6-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Division","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-MATH-Q06', 'grade-6', 'substrand-g6-math-u1', 'NUMBER_ENTRY',
  'Round off 482,750 to the nearest thousand. Enter the exact number.', 'Kadiria 482,750 hadi elfu ya karibu. Andika nambari kamili.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["483000"]'::jsonb, 'Round off 482,750 to the nearest thousand. Enter the exact number.',
  'Look at the hundreds digit in 482,750, which is 7. Since 7 ≥ 5, round the thousands digit up from 2 to 3, giving 483,000.', 'Angalia tarakimu ya mamia katika 482,750 ambayo ni 7. Kwa kuwa 7 ≥ 5, tunapandisha tarakimu ya maelfu kutoka 2 hadi 3, kupata 483,000.', 'Check the hundreds digit (7); because it is 5 or more, round up.', 'Angalia tarakimu ya mamia (7); kwa kuwa ni 5 au zaidi, pandisha juu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KEC: https://lms.kec.ac.ke/mod/book/view.php?id=718&chapterid=1173 (cross-checked with KICD Revised 2024 Grade 6 Mathematics Design ISBN 978-9914-724-87-5 mirror: https://www.scribd.com/document/820603964/GRADE-6-MATHEMATICS-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G6-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Whole Numbers","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","numericAnswer":{"value":483000,"tolerance":0,"unit":""},"ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-MATH-Q07', 'grade-6', 'substrand-g6-math-u2', 'NUMBER_ENTRY',
  'Multiply 248 × 15. Enter the exact product.', 'Zidisha 248 × 15. Andika jibu kamili.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["3720"]'::jsonb, 'Multiply 248 × 15. Enter the exact product.',
  'Split 15 into 10 + 5: (248 × 10 = 2,480) plus (248 × 5 = 1,240). Adding both partial products gives 2,480 + 1,240 = 3,720.', 'Gawanya 15 kuwa 10 + 5: (248 × 10 = 2,480) jumlisha (248 × 5 = 1,240). Jumla ya zote mbili ni 2,480 + 1,240 = 3,720.', 'Compute 248 × 10 and 248 × 5 separately, then add them together.', 'Kokotoa 248 × 10 na 248 × 5 kando kando, kisha uzijumlishe.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KEC: https://lms.kec.ac.ke/mod/book/view.php?id=718&chapterid=1173 (cross-checked with KICD Revised 2024 Grade 6 Mathematics Design ISBN 978-9914-724-87-5 mirror: https://www.scribd.com/document/820603964/GRADE-6-MATHEMATICS-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G6-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Multiplication","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","numericAnswer":{"value":3720,"tolerance":0,"unit":""},"ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-MATH-Q08', 'grade-6', 'substrand-g6-math-u2', 'NUMBER_ENTRY',
  'Work out 1,456 ÷ 28. Enter the exact quotient.', 'Kokotoa 1,456 ÷ 28. Andika jibu kamili.', NULL, NULL,
  'HARD', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["52"]'::jsonb, 'Work out 1,456 ÷ 28. Enter the exact quotient.',
  '28 × 50 = 1,400, leaving 1,456 − 1,400 = 56. Next, 56 ÷ 28 = 2. Adding gives 50 + 2 = 52 (check: 52 × 28 = 1,456).', '28 × 50 = 1,400, baki 1,456 − 1,400 = 56. Kisha, 56 ÷ 28 = 2. Ukijumlisha unapata 50 + 2 = 52 (hakiki: 52 × 28 = 1,456).', 'First find how many times 28 goes into 145, then bring down the 6.', 'Kwanza tafuta 28 inaingia mara ngapi katika 145, kisha shusha tarakimu 6.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KEC: https://lms.kec.ac.ke/mod/book/view.php?id=718&chapterid=1173 (cross-checked with KICD Revised 2024 Grade 6 Mathematics Design ISBN 978-9914-724-87-5 mirror: https://www.scribd.com/document/820603964/GRADE-6-MATHEMATICS-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G6-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Division","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","numericAnswer":{"value":52,"tolerance":0,"unit":""},"ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-MATH-Q09', 'grade-6', 'substrand-g6-math-u2', 'SCENARIO',
  'What is the total mass of tea leaves collected?', 'Je, uzito jumla wa majani ya chai yaliyokusanywa ni upi?', 'A tea cooperative in Bomet collects 135 crates of green tea leaves. Each crate holds exactly 24 kg.', 'Chama cha ushirika cha chai huko Bomet kinakusanya kreti 135 za majani mabichi ya chai. Kila kreti ina kilo 24 kamili.',
  'MEDIUM', '[{"id":"A","text":"3,240 kg"},{"id":"B","text":"2,700 kg"},{"id":"C","text":"3,140 kg"},{"id":"D","text":"810 kg"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Multiply 135 × 24 using partial products: 135 × 4 = 540 and 135 × 20 = 2,700. Adding gives 540 + 2,700 = 3,240 kg.', 'Zidisha 135 × 24: 135 × 4 = 540 na 135 × 20 = 2,700. Ukijumlisha unapata 540 + 2,700 = kilo 3,240.', 'Split 24 into 20 and 4, multiply each by 135, then add the two answers.', 'Gawanya 24 kuwa 20 na 4, zidisha kila moja kwa 135, kisha jumlisha.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KEC: https://lms.kec.ac.ke/mod/book/view.php?id=718&chapterid=1173 (cross-checked with KICD Revised 2024 Grade 6 Mathematics Design ISBN 978-9914-724-87-5 mirror: https://www.scribd.com/document/820603964/GRADE-6-MATHEMATICS-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G6-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Multiplication","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-MATH-Q10', 'grade-6', 'substrand-g6-math-u2', 'SCENARIO',
  'How many FULL crates can be packed, and how many bottles will remain?', 'Je, ni kreti ngapi KAMILI zinaweza kujazwa, na ni chupa ngapi zitabaki?', 'A school event committee has 380 bottles of drinking water to pack into crates that hold 24 bottles each.', 'Kamati ya hafla ya shule ina chupa 380 za maji ya kunywa za kupakia katika kreti zinazobeba chupa 24 kila moja.',
  'HARD', '[{"id":"A","text":"15 full crates and 20 bottles remaining"},{"id":"B","text":"16 full crates and 0 bottles remaining"},{"id":"C","text":"14 full crates and 24 bottles remaining"},{"id":"D","text":"15 full crates and 12 bottles remaining"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Divide 380 ÷ 24: 15 × 24 = 360, leaving a remainder of 380 − 360 = 20 bottles. So 15 crates are full with 20 bottles left over.', 'Gawanya 380 ÷ 24: 15 × 24 = 360, na baki ni 380 − 360 = chupa 20. Hivyo kreti 15 zimejaa na chupa 20 zinabaki.', 'Check 15 × 24 first, then subtract that product from 380 to find the remainder.', 'Angalia 15 × 24 kwanza, kisha toa zao hilo kutoka 380 kupata baki.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KEC: https://lms.kec.ac.ke/mod/book/view.php?id=718&chapterid=1173 (cross-checked with KICD Revised 2024 Grade 6 Mathematics Design ISBN 978-9914-724-87-5 mirror: https://www.scribd.com/document/820603964/GRADE-6-MATHEMATICS-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G6-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Division","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-MATH-Q11', 'grade-6', 'substrand-g6-math-u1', 'FILL_BLANK',
  'In the number 738,412, the digit 3 is in the ________ thousands place.', 'Katika nambari 738,412, tarakimu 3 iko kwenye nafasi ya ________ elfu (andika kwa Kiingereza).', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["ten","Ten","TEN"]'::jsonb, 'In the number 738,412, the digit 3 is in the ________ thousands place.',
  'Counting from the right (Ones, Tens, Hundreds, Thousands, Ten Thousands), the digit 3 occupies the Ten Thousands position.', 'Ukihesabu kutoka kulia (Mamoja, Makumi, Mamia, Maelfu, Makumi Elfu), tarakimu 3 iko kwenye nafasi ya Ten Thousands.', 'Name the place value right between Thousands and Hundred Thousands.', 'Taja nafasi iliyo katikati ya Thousands na Hundred Thousands.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KEC: https://lms.kec.ac.ke/mod/book/view.php?id=718&chapterid=1173 (cross-checked with KICD Revised 2024 Grade 6 Mathematics Design ISBN 978-9914-724-87-5 mirror: https://www.scribd.com/document/820603964/GRADE-6-MATHEMATICS-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G6-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Whole Numbers","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-MATH-Q12', 'grade-6', 'substrand-g6-math-u2', 'FILL_BLANK',
  'When checking a division answer, (Quotient × Divisor) + Remainder must equal the ________.', 'Unapohakiki jibu la kugawanya, (Jibu × Kigawanyo) + Baki lazima iwe sawa na ________ (andika kwa Kiingereza).', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["dividend","Dividend","DIVIDEND"]'::jsonb, 'When checking a division answer, (Quotient × Divisor) + Remainder must equal the ________.',
  'The dividend is the original number being divided. Reversing division with (Quotient × Divisor) + Remainder always returns the dividend.', 'Dividend ni nambari ya awali inayogawanywa. Kugeuza kugawanya kwa (Quotient × Divisor) + Remainder hurejesha dividend.', 'This math word starts with ''d'' and names the big number you started dividing.', 'Neno hili la Kiingereza linaanza na ''d'' na hutaja nambari kubwa inayogawanywa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KEC: https://lms.kec.ac.ke/mod/book/view.php?id=718&chapterid=1173 (cross-checked with KICD Revised 2024 Grade 6 Mathematics Design ISBN 978-9914-724-87-5 mirror: https://www.scribd.com/document/820603964/GRADE-6-MATHEMATICS-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G6-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Division","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-MATH-Q13', 'grade-6', 'substrand-g6-math-u2', 'TRUE_FALSE',
  'True or False: In any exact or remainder division problem, the remainder must always be smaller than the divisor.', 'Kweli au Si kweli: Katika swali lolote la kugawanya, baki lazima iwe ndogo kuliko kigawanyo.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'True. If the remainder were equal to or larger than the divisor, you could still form at least one more complete group.', 'Kweli. Ikiwa baki ingekuwa sawa au kubwa kuliko kigawanyo, ungeweza kuunda angalau kundi moja zaidi kamili.', 'Think: if you are packing groups of 24, could you leave 25 bottles unpacked?', 'Fikiria: ukiwa unapakia mafungu ya 24, je, unaweza kuacha chupa 25 nje?',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KEC: https://lms.kec.ac.ke/mod/book/view.php?id=718&chapterid=1173 (cross-checked with KICD Revised 2024 Grade 6 Mathematics Design ISBN 978-9914-724-87-5 mirror: https://www.scribd.com/document/820603964/GRADE-6-MATHEMATICS-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G6-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.3 Division","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-MATH-Q14', 'grade-6', 'substrand-g6-math-u2', 'MATCHING',
  'Match each square expression on the left with its exact value on the right.', 'Oanisha kila nambari ya mraba kushoto na thamani yake kamili kulia.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"9²","rightId":"r1","rightText":"81"},{"id":"pair-2","leftId":"l2","leftText":"11²","rightId":"r2","rightText":"121"},{"id":"pair-3","leftId":"l3","leftText":"12²","rightId":"r3","rightText":"144"},{"id":"pair-4","leftId":"l4","leftText":"15²","rightId":"r4","rightText":"225"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Each square equals the number multiplied by itself: 9 × 9 = 81, 11 × 11 = 121, 12 × 12 = 144, and 15 × 15 = 225.', 'Kila mraba ni nambari kuzidishwa kwa yenyewe: 9 × 9 = 81, 11 × 11 = 121, 12 × 12 = 144, na 15 × 15 = 225.', 'Multiply each base number by itself to find the matching square value.', 'Zidisha kila nambari kwa yenyewe kupata thamani yake sahihi ya mraba.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KEC: https://lms.kec.ac.ke/mod/book/view.php?id=718&chapterid=1173 (cross-checked with KICD Revised 2024 Grade 6 Mathematics Design ISBN 978-9914-724-87-5 mirror: https://www.scribd.com/document/820603964/GRADE-6-MATHEMATICS-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G6-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.2 Multiplication","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-MATH-Q15', 'grade-6', 'substrand-g6-math-u1', 'ORDERING',
  'Arrange the following four numbers in ascending order (from smallest to largest).', 'Panga nambari zifuatazo nne kwa mpangilio wa kupanda (kutoka ndogo hadi kubwa).', NULL, NULL,
  'HARD', '[{"id":"n_149020","text":"149,020"},{"id":"n_142090","text":"142,090"},{"id":"n_149200","text":"149,200"},{"id":"n_142900","text":"142,900"}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["n_142090","n_142900","n_149020","n_149200"]'::jsonb, '[]'::jsonb, NULL,
  'Compare from the left: 142,090 < 142,900 (hundreds digit 0 vs 9), and 149,020 < 149,200 (hundreds digit 0 vs 2).', 'Linganisha kuanzia kushoto: 142,090 < 142,900 (mamia 0 dhidi ya 9), na 149,020 < 149,200 (mamia 0 dhidi ya 2).', 'Compare the thousands digits first (142 vs 149), then compare hundreds.', 'Linganisha tarakimu za maelfu kwanza (142 dhidi ya 149), kisha linganisha mamia.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KEC: https://lms.kec.ac.ke/mod/book/view.php?id=718&chapterid=1173 (cross-checked with KICD Revised 2024 Grade 6 Mathematics Design ISBN 978-9914-724-87-5 mirror: https://www.scribd.com/document/820603964/GRADE-6-MATHEMATICS-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G6-MATH-NUMBERS-BATCH-001","learning_area":"Mathematics","strand":"1.0 Numbers","sub_strand":"1.1 Whole Numbers","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;