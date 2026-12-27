-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 4 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-KIS-Q01', 'grade-5', 'substrand-g5-kisw-u1', 'MULTIPLE_CHOICE',
  'Chagua neno sahihi la kukamilisha sentensi: ''Wananchi walipanga foleni kupiga ________ siku ya uchaguzi.''', 'Chagua neno sahihi la kukamilisha sentensi: ''Wananchi walipanga foleni kupiga ________ siku ya uchaguzi.''', NULL, NULL,
  'EASY', '[{"id":"A","text":"kura"},{"id":"B","text":"kula"},{"id":"C","text":"fua"},{"id":"D","text":"vua"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Kura'' (kwa sauti r) inamaanisha kuchagua kiongozi wakati wa uchaguzi, ilhali ''kula'' (kwa sauti l) inamaanisha kutumia chakula.', '''Kura'' (kwa sauti r) inamaanisha kuchagua kiongozi wakati wa uchaguzi, ilhali ''kula'' (kwa sauti l) inamaanisha kutumia chakula.', 'Tofautisha kati ya sauti ''r'' ya uchaguzi na sauti ''l'' ya chakula.', 'Tofautisha kati ya sauti ''r'' ya uchaguzi na sauti ''l'' ya chakula.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with rationalized Grade 5 Kiswahili mirrors: https://mwalimufocus.co.ke/schemes-of-work/11950/grade-5-kiswahili-rationalized-schemes-of-work-term-1-2027/ and https://simbicom.co.ke/grade-5-schemes-of-work)', '{"track":"v2","batch_id":"JIF-G5-KIS-UFAHAMU-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"Matamshi Bora","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-KIS-Q02', 'grade-5', 'substrand-g5-kisw-u1', 'MULTIPLE_CHOICE',
  'Ni jozi ipi ya herufi inayohusisha sauti isiyo na mtetemo na sauti yenye mtetemo kooni?', 'Ni jozi ipi ya herufi inayohusisha sauti isiyo na mtetemo na sauti yenye mtetemo kooni?', NULL, NULL,
  'EASY', '[{"id":"A","text":"f na v"},{"id":"B","text":"a na e"},{"id":"C","text":"m na n"},{"id":"D","text":"o na u"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Sauti ''f'' haina mtetemo kooni (k.m. fua), ilhali ''v'' hutamkwa mahali pamoja mdomoni ikiwa na mtetemo kooni (k.m. vua).', 'Sauti ''f'' haina mtetemo kooni (k.m. fua), ilhali ''v'' hutamkwa mahali pamoja mdomoni ikiwa na mtetemo kooni (k.m. vua).', 'Weka vidole kooni unaposema fua na vua; irabu haziko kwenye jozi hii.', 'Weka vidole kooni unaposema fua na vua; irabu haziko kwenye jozi hii.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with rationalized Grade 5 Kiswahili mirrors: https://mwalimufocus.co.ke/schemes-of-work/11950/grade-5-kiswahili-rationalized-schemes-of-work-term-1-2027/ and https://simbicom.co.ke/grade-5-schemes-of-work)', '{"track":"v2","batch_id":"JIF-G5-KIS-UFAHAMU-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"Matamshi Bora","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-KIS-Q03', 'grade-5', 'substrand-g5-kisw-u6', 'MULTIPLE_CHOICE',
  'Katika msamiati wa mapishi, ni kifaa kipi kinachotumika kukoroga ugali au mchuzi kwenye sufuria?', 'Katika msamiati wa mapishi, ni kifaa kipi kinachotumika kukoroga ugali au mchuzi kwenye sufuria?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Mwiko"},{"id":"B","text":"Kalamu"},{"id":"C","text":"Rula"},{"id":"D","text":"Kifutio"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Mwiko ni kifaa cha jikoni kinachotumika kukoroga vyakula kama ugali, uji, au mchuzi ndani ya sufuria wakati wa kupika.', 'Mwiko ni kifaa cha jikoni kinachotumika kukoroga vyakula kama ugali, uji, au mchuzi ndani ya sufuria wakati wa kupika.', 'Chagua kifaa pekee cha jikoni kinachopatikana kwenye orodha hii.', 'Chagua kifaa pekee cha jikoni kinachopatikana kwenye orodha hii.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with rationalized Grade 5 Kiswahili mirrors: https://mwalimufocus.co.ke/schemes-of-work/11950/grade-5-kiswahili-rationalized-schemes-of-work-term-1-2027/ and https://simbicom.co.ke/grade-5-schemes-of-work)', '{"track":"v2","batch_id":"JIF-G5-KIS-UFAHAMU-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"Kusoma kwa Ufahamu","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-KIS-Q04', 'grade-5', 'substrand-g5-kisw-u2', 'MULTIPLE_CHOICE',
  'Ni lipi kati ya maneno yafuatayo ni NOMINO YA PEKEE?', 'Ni lipi kati ya maneno yafuatayo ni NOMINO YA PEKEE?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Kisumu"},{"id":"B","text":"mji"},{"id":"C","text":"sahani"},{"id":"D","text":"kikapu"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Kisumu'' ni jina maalum la mji nchini Kenya, hivyo ni nomino ya pekee na daima huanza na herufi kubwa.', '''Kisumu'' ni jina maalum la mji nchini Kenya, hivyo ni nomino ya pekee na daima huanza na herufi kubwa.', 'Tafuta jina maalum la mahali linaloanza na herufi kubwa.', 'Tafuta jina maalum la mahali linaloanza na herufi kubwa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with rationalized Grade 5 Kiswahili mirrors: https://mwalimufocus.co.ke/schemes-of-work/11950/grade-5-kiswahili-rationalized-schemes-of-work-term-1-2027/ and https://simbicom.co.ke/grade-5-schemes-of-work)', '{"track":"v2","batch_id":"JIF-G5-KIS-UFAHAMU-BATCH-001","learning_area":"Kiswahili","strand":"1.4 Sarufi","sub_strand":"Aina za Nomino","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-KIS-Q05', 'grade-5', 'substrand-g5-kisw-u2', 'MULTIPLE_CHOICE',
  'Chagua sentensi iliyotumia herufi kubwa kwa USAHIHI katika nomino za pekee:', 'Chagua sentensi iliyotumia herufi kubwa kwa USAHIHI katika nomino za pekee:', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"Amina alisafiri kwenda Mombasa siku ya Jumamosi."},{"id":"B","text":"amina alisafiri kwenda mombasa siku ya jumamosi."},{"id":"C","text":"Amina Alisafiri Kwenda Mombasa Siku ya jumamosi."},{"id":"D","text":"amina alisafiri Kwenda Mombasa siku ya Jumamosi."}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Amina (jina la mtu), Mombasa (mji), na Jumamosi (siku ya wiki) ni nomino za pekee na zote zinaanza na herufi kubwa ipasavyo.', 'Amina (jina la mtu), Mombasa (mji), na Jumamosi (siku ya wiki) ni nomino za pekee na zote zinaanza na herufi kubwa ipasavyo.', 'Angalia majina yote matatu ya pekee: mtu, mji, na siku ya wiki.', 'Angalia majina yote matatu ya pekee: mtu, mji, na siku ya wiki.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with rationalized Grade 5 Kiswahili mirrors: https://mwalimufocus.co.ke/schemes-of-work/11950/grade-5-kiswahili-rationalized-schemes-of-work-term-1-2027/ and https://simbicom.co.ke/grade-5-schemes-of-work)', '{"track":"v2","batch_id":"JIF-G5-KIS-UFAHAMU-BATCH-001","learning_area":"Kiswahili","strand":"1.4 Sarufi","sub_strand":"Aina za Nomino","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-KIS-Q06', 'grade-5', 'substrand-g5-kisw-u2', 'MULTIPLE_CHOICE',
  'Katika sentensi ''Mwalimu Halima alinunua vitabu na kalamu dukani'', ni maneno gani ni NOMINO ZA KAWAIDA?', 'Katika sentensi ''Mwalimu Halima alinunua vitabu na kalamu dukani'', ni maneno gani ni NOMINO ZA KAWAIDA?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"vitabu na kalamu"},{"id":"B","text":"Halima na vitabu"},{"id":"C","text":"Halima pekee"},{"id":"D","text":"alinunua na dukani"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Vitabu'' na ''kalamu'' ni majina ya jumla ya vitu (nomino za kawaida), ilhali ''Halima'' ni jina maalum la mtu (nomino ya pekee).', '''Vitabu'' na ''kalamu'' ni majina ya jumla ya vitu (nomino za kawaida), ilhali ''Halima'' ni jina maalum la mtu (nomino ya pekee).', 'Tafuta majina ya jumla ya vitu visivyokuwa na herufi kubwa.', 'Tafuta majina ya jumla ya vitu visivyokuwa na herufi kubwa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with rationalized Grade 5 Kiswahili mirrors: https://mwalimufocus.co.ke/schemes-of-work/11950/grade-5-kiswahili-rationalized-schemes-of-work-term-1-2027/ and https://simbicom.co.ke/grade-5-schemes-of-work)', '{"track":"v2","batch_id":"JIF-G5-KIS-UFAHAMU-BATCH-001","learning_area":"Kiswahili","strand":"1.4 Sarufi","sub_strand":"Aina za Nomino","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-KIS-Q07', 'grade-5', 'substrand-g5-kisw-u6', 'SCENARIO',
  'Kulingana na kifungu, Zawadi na nyanya yake walipika chakula gani?', 'Kulingana na kifungu, Zawadi na nyanya yake walipika chakula gani?', 'Read the Kiswahili passage: Jumapili iliyopita, Zawadi alimsaidia nyanya yake kupika pilau tamu nyumbani Mombasa. Waliandaa viungo kama mdalasini, hiliki, na tangawizi, kisha wakatumia sufuria kubwa na mwiko safi.', 'Soma kifungu: Jumapili iliyopita, Zawadi alimsaidia nyanya yake kupika pilau tamu nyumbani Mombasa. Waliandaa viungo kama mdalasini, hiliki, na tangawizi, kisha wakatumia sufuria kubwa na mwiko safi.',
  'MEDIUM', '[{"id":"A","text":"Pilau"},{"id":"B","text":"Chapati"},{"id":"C","text":"Ugali"},{"id":"D","text":"Mandazi"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Sentensi ya kwanza ya kifungu inataja moja kwa moja kuwa Zawadi alimsaidia nyanya yake kupika pilau tamu nyumbani Mombasa.', 'Sentensi ya kwanza ya kifungu inataja moja kwa moja kuwa Zawadi alimsaidia nyanya yake kupika pilau tamu nyumbani Mombasa.', 'Soma tena sentensi ya kwanza ya kifungu kupata jina la chakula.', 'Soma tena sentensi ya kwanza ya kifungu kupata jina la chakula.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with rationalized Grade 5 Kiswahili mirrors: https://mwalimufocus.co.ke/schemes-of-work/11950/grade-5-kiswahili-rationalized-schemes-of-work-term-1-2027/ and https://simbicom.co.ke/grade-5-schemes-of-work)', '{"track":"v2","batch_id":"JIF-G5-KIS-UFAHAMU-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"Kusoma kwa Ufahamu","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-KIS-Q08', 'grade-5', 'substrand-g5-kisw-u6', 'SCENARIO',
  'Kwa nini walitumia moto mdogo baada ya kufunika sufuria?', 'Kwa nini walitumia moto mdogo baada ya kufunika sufuria?', 'Read the Kiswahili passage: Baada ya kuongeza viungo na maji yaliyopimwa, Zawadi na nyanya walifunika sufuria na kuacha moto mdogo uivishe chakula taratibu hadi harufu nzuri ikaenea nyumbani kote.', 'Soma kifungu: Baada ya kuongeza viungo na maji yaliyopimwa, Zawadi na nyanya walifunika sufuria na kuacha moto mdogo uivishe chakula taratibu hadi harufu nzuri ikaenea nyumbani kote.',
  'HARD', '[{"id":"A","text":"Ili chakula kiive taratibu vizuri bila kuungua"},{"id":"B","text":"Ili sufuria ipoe mara moja kabla ya kula"},{"id":"C","text":"Ili maji yasichemke kamwe siku nzima"},{"id":"D","text":"Ili viungo viondolewe nje ya sufuria"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kufunika sufuria na kutumia moto mdogo huruhusu mchele na viungo kuiva taratibu na sawasawa bila kuungua chini.', 'Kufunika sufuria na kutumia moto mdogo huruhusu mchele na viungo kuiva taratibu na sawasawa bila kuungua chini.', 'Fikiria kinachotokea kwa pilau ikiwa moto ni mkali mno maji yanapopungua.', 'Fikiria kinachotokea kwa pilau ikiwa moto ni mkali mno maji yanapopungua.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with rationalized Grade 5 Kiswahili mirrors: https://mwalimufocus.co.ke/schemes-of-work/11950/grade-5-kiswahili-rationalized-schemes-of-work-term-1-2027/ and https://simbicom.co.ke/grade-5-schemes-of-work)', '{"track":"v2","batch_id":"JIF-G5-KIS-UFAHAMU-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"Kusoma kwa Ufahamu","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-KIS-Q09', 'grade-5', 'substrand-g5-kisw-u6', 'SCENARIO',
  'Ni jumla ya NOMINO NGAPI ZA PEKEE zinazopatikana katika kifungu hiki?', 'Ni jumla ya NOMINO NGAPI ZA PEKEE zinazopatikana katika kifungu hiki?', 'Read the Kiswahili passage: Siku ya Jumamosi, Baraka na dada yake Amani walisafiri kutoka Nairobi hadi Nakuru. Walipofika, walimpa shangazi yao kikapu cha matunda, unga, na maziwa safi.', 'Soma kifungu: Siku ya Jumamosi, Baraka na dada yake Amani walisafiri kutoka Nairobi hadi Nakuru. Walipofika, walimpa shangazi yao kikapu cha matunda, unga, na maziwa safi.',
  'HARD', '[{"id":"A","text":"5 (Jumamosi, Baraka, Amani, Nairobi, Nakuru)"},{"id":"B","text":"2 (Nairobi, Nakuru pekee)"},{"id":"C","text":"3 (matunda, unga, maziwa)"},{"id":"D","text":"1 (Baraka pekee)"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kuna nomino tano za pekee: Jumamosi (siku), Baraka na Amani (watu), na Nairobi na Nakuru (miji). Matunda, unga, na maziwa ni za kawaida.', 'Kuna nomino tano za pekee: Jumamosi (siku), Baraka na Amani (watu), na Nairobi na Nakuru (miji). Matunda, unga, na maziwa ni za kawaida.', 'Hesabu majina yote maalum ya siku, watu, na miji katika kifungu hiki.', 'Hesabu majina yote maalum ya siku, watu, na miji katika kifungu hiki.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with rationalized Grade 5 Kiswahili mirrors: https://mwalimufocus.co.ke/schemes-of-work/11950/grade-5-kiswahili-rationalized-schemes-of-work-term-1-2027/ and https://simbicom.co.ke/grade-5-schemes-of-work)', '{"track":"v2","batch_id":"JIF-G5-KIS-UFAHAMU-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"Kusoma kwa Ufahamu","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-KIS-Q10', 'grade-5', 'substrand-g5-kisw-u1', 'FILL_BLANK',
  'Kamilisha kitanzi: ''Fatu alifua ________ la farasi vizuri.'' (chagua fazi au vazi)', 'Kamilisha kitanzi: ''Fatu alifua ________ la farasi vizuri.'' (chagua fazi au vazi)', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["vazi","Vazi","VAZI"]'::jsonb, 'Kamilisha kitanzi: ''Fatu alifua ________ la farasi vizuri.'' (chagua fazi au vazi)',
  'Neno sahihi ni ''vazi'' (lenye sauti yenye mtetemo ''v'') linalomaanisha nguo, na linafunza kutofautisha ''f'' katika ''alifua'' na ''v'' katika ''vazi''.', 'Neno sahihi ni ''vazi'' (lenye sauti yenye mtetemo ''v'') linalomaanisha nguo, na linafunza kutofautisha ''f'' katika ''alifua'' na ''v'' katika ''vazi''.', 'Neno la Kiswahili linalomaanisha nguo linaanza na herufi ''v''.', 'Neno la Kiswahili linalomaanisha nguo linaanza na herufi ''v''.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with rationalized Grade 5 Kiswahili mirrors: https://mwalimufocus.co.ke/schemes-of-work/11950/grade-5-kiswahili-rationalized-schemes-of-work-term-1-2027/ and https://simbicom.co.ke/grade-5-schemes-of-work)', '{"track":"v2","batch_id":"JIF-G5-KIS-UFAHAMU-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"Matamshi Bora","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-KIS-Q11', 'grade-5', 'substrand-g5-kisw-u2', 'FILL_BLANK',
  'Nomino za pekee daima huanza na herufi ________ hata zikiwa katikati ya sentensi.', 'Nomino za pekee daima huanza na herufi ________ hata zikiwa katikati ya sentensi.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["kubwa","Kubwa","KUBWA"]'::jsonb, 'Nomino za pekee daima huanza na herufi ________ hata zikiwa katikati ya sentensi.',
  'Majina maalum ya watu, miji, nchi, siku, na miezi (nomino za pekee) daima huandikwa kwa kuanza na herufi kubwa.', 'Majina maalum ya watu, miji, nchi, siku, na miezi (nomino za pekee) daima huandikwa kwa kuanza na herufi kubwa.', 'Tofauti kati ya ''nairobi'' (kosa) na ''Nairobi'' (sahihi) ni herufi ________.', 'Tofauti kati ya ''nairobi'' (kosa) na ''Nairobi'' (sahihi) ni herufi ________.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with rationalized Grade 5 Kiswahili mirrors: https://mwalimufocus.co.ke/schemes-of-work/11950/grade-5-kiswahili-rationalized-schemes-of-work-term-1-2027/ and https://simbicom.co.ke/grade-5-schemes-of-work)', '{"track":"v2","batch_id":"JIF-G5-KIS-UFAHAMU-BATCH-001","learning_area":"Kiswahili","strand":"1.4 Sarufi","sub_strand":"Aina za Nomino","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-KIS-Q12', 'grade-5', 'substrand-g5-kisw-u2', 'TRUE_FALSE',
  'Kweli au Si kweli: Neno ''Kenya'' ni nomino ya pekee.', 'Kweli au Si kweli: Neno ''Kenya'' ni nomino ya pekee.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kweli. ''Kenya'' ni jina maalum la nchi, hivyo ni nomino ya pekee na daima huanza na herufi kubwa.', 'Kweli. ''Kenya'' ni jina maalum la nchi, hivyo ni nomino ya pekee na daima huanza na herufi kubwa.', 'Je, ''Kenya'' ni jina la nchi maalum au jina la jumla la nchi yoyote?', 'Je, ''Kenya'' ni jina la nchi maalum au jina la jumla la nchi yoyote?',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with rationalized Grade 5 Kiswahili mirrors: https://mwalimufocus.co.ke/schemes-of-work/11950/grade-5-kiswahili-rationalized-schemes-of-work-term-1-2027/ and https://simbicom.co.ke/grade-5-schemes-of-work)', '{"track":"v2","batch_id":"JIF-G5-KIS-UFAHAMU-BATCH-001","learning_area":"Kiswahili","strand":"1.4 Sarufi","sub_strand":"Aina za Nomino","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-KIS-Q13', 'grade-5', 'substrand-g5-kisw-u2', 'TRUE_FALSE',
  'Kweli au Si kweli: Neno ''sufuria'' ni nomino ya pekee.', 'Kweli au Si kweli: Neno ''sufuria'' ni nomino ya pekee.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Si kweli. ''Sufuria'' ni jina la jumla la kifaa cha kupikia, hivyo ni nomino ya kawaida na huanza na herufi ndogo.', 'Si kweli. ''Sufuria'' ni jina la jumla la kifaa cha kupikia, hivyo ni nomino ya kawaida na huanza na herufi ndogo.', 'Fikiria ikiwa kuna sufuria nyingi zinazotumia jina hilohilo la jumla.', 'Fikiria ikiwa kuna sufuria nyingi zinazotumia jina hilohilo la jumla.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with rationalized Grade 5 Kiswahili mirrors: https://mwalimufocus.co.ke/schemes-of-work/11950/grade-5-kiswahili-rationalized-schemes-of-work-term-1-2027/ and https://simbicom.co.ke/grade-5-schemes-of-work)', '{"track":"v2","batch_id":"JIF-G5-KIS-UFAHAMU-BATCH-001","learning_area":"Kiswahili","strand":"1.4 Sarufi","sub_strand":"Aina za Nomino","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-KIS-Q14', 'grade-5', 'substrand-g5-kisw-u1', 'MATCHING',
  'Oanisha kila neno kushoto na maana yake sahihi kulia.', 'Oanisha kila neno kushoto na maana yake sahihi kulia.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"kula","rightId":"r1","rightText":"kutumia chakula"},{"id":"pair-2","leftId":"l2","leftText":"kura","rightId":"r2","rightText":"kuchagua kiongozi"},{"id":"pair-3","leftId":"l3","leftText":"fua","rightId":"r3","rightText":"kusafisha nguo"},{"id":"pair-4","leftId":"l4","leftText":"vua","rightId":"r4","rightText":"kuondoa nguo au kushika samaki"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Tofauti ndogo ya konsonanti (l/r au f/v) hubadilisha maana ya neno kabisa katika Kiswahili Sanifu.', 'Tofauti ndogo ya konsonanti (l/r au f/v) hubadilisha maana ya neno kabisa katika Kiswahili Sanifu.', 'Angalia herufi moja inayotofautiana katika kila jozi ya maneno.', 'Angalia herufi moja inayotofautiana katika kila jozi ya maneno.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with rationalized Grade 5 Kiswahili mirrors: https://mwalimufocus.co.ke/schemes-of-work/11950/grade-5-kiswahili-rationalized-schemes-of-work-term-1-2027/ and https://simbicom.co.ke/grade-5-schemes-of-work)', '{"track":"v2","batch_id":"JIF-G5-KIS-UFAHAMU-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"Matamshi Bora","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-KIS-Q15', 'grade-5', 'substrand-g5-kisw-u6', 'ORDERING',
  'Panga hatua za kupika pilau kutoka hadithi ya Zawadi kwa mpangilio sahihi kuanzia ya kwanza hadi ya mwisho.', 'Panga hatua za kupika pilau kutoka hadithi ya Zawadi kwa mpangilio sahihi kuanzia ya kwanza hadi ya mwisho.', NULL, NULL,
  'HARD', '[{"id":"h_funika","text":"Funika sufuria na uache moto mdogo uivishe chakula taratibu"},{"id":"h_andaa","text":"Andaa mchele safi, viungo na nyama laini"},{"id":"h_pakua","text":"Familia yote ifurahie mlo wa pamoja kwa shukrani"},{"id":"h_kaanga","text":"Kaanga vitunguu kwenye sufuria na mwiko safi"}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["h_andaa","h_kaanga","h_funika","h_pakua"]'::jsonb, '[]'::jsonb, NULL,
  'Mpangilio sahihi wa mapishi ni kuandaa viungo → kukaanga vitunguu → kufunika na kupika moto mdogo → kufurahia mlo.', 'Mpangilio sahihi wa mapishi ni kuandaa viungo → kukaanga vitunguu → kufunika na kupika moto mdogo → kufurahia mlo.', 'Anza na maandalizi ya viungo na umalizie na kula mlo pamoja.', 'Anza na maandalizi ya viungo na umalizie na kula mlo pamoja.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with rationalized Grade 5 Kiswahili mirrors: https://mwalimufocus.co.ke/schemes-of-work/11950/grade-5-kiswahili-rationalized-schemes-of-work-term-1-2027/ and https://simbicom.co.ke/grade-5-schemes-of-work)', '{"track":"v2","batch_id":"JIF-G5-KIS-UFAHAMU-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"Kusoma kwa Ufahamu","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;