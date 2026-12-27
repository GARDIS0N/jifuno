-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 12 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-KIS-Q01', 'grade-8', 'substrand-kiswahili-g8-uandishi-01', 'MULTIPLE_CHOICE',
  'Katika mahojiano, mtu anayeongoza mazungumzo kwa kuuliza maswali huitwa nani?', 'Katika mahojiano, mtu anayeongoza mazungumzo kwa kuuliza maswali huitwa nani?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Mhoji"},{"id":"B","text":"Mhojiwa"},{"id":"C","text":"Mwandishi wa habari tu"},{"id":"D","text":"Mgeni rasmi"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Mhoji ndiye anayeongoza mahojiano kwa kuuliza maswali yaliyopangwa, ilhali mhojiwa ni yule anayesikiliza na kutoa majibu.', 'Mhoji ndiye anayeongoza mahojiano kwa kuuliza maswali yaliyopangwa, ilhali mhojiwa ni yule anayesikiliza na kutoa majibu.', 'Tofautisha kati ya anayeuliza maswali na anayetoa majibu kwenye mahojiano.', 'Tofautisha kati ya anayeuliza maswali na anayetoa majibu kwenye mahojiano.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Grade 8 Kiswahili Curriculum Design: https://kicd.ac.ke/wp-content/uploads/2023/03/Kiswahili-Grade-8-Curriculum-Design-1.pdf (cross-checked with 2024 Rationalized mirrors: https://www.scribd.com/document/820327201/GRADE-8-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7048/grade-8-rationalized-kiswahili-curriculum-design/, and https://elimu254.co.ke/catalog/grade-8-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G8-KIS-UMMA-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"1.1.1 Kusikiliza na Kujibu: Mahojiano","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-KIS-Q02', 'grade-8', 'substrand-kiswahili-g8-uandishi-01', 'MULTIPLE_CHOICE',
  'Ni sifa ipi kati ya hizi inafaa katika jibu la mhojiwa?', 'Ni sifa ipi kati ya hizi inafaa katika jibu la mhojiwa?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Sahihi, fupi kiasi, la heshima na linalohusiana na swali"},{"id":"B","text":"Refu mno na lisilohusiana na mada"},{"id":"C","text":"Lenye dharau na kubuni habari zisizo za kweli"},{"id":"D","text":"La kukatiza mhoji kabla hajamaliza kuuliza"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Jibu bora la mahojiano hujibu swali lililoulizwa moja kwa moja kwa usahihi, ufupi unaofaa, mifano halisi, na lugha ya heshima.', 'Jibu bora la mahojiano hujibu swali lililoulizwa moja kwa moja kwa usahihi, ufupi unaofaa, mifano halisi, na lugha ya heshima.', 'Chagua jibu linalomheshimu mhoji na kutoa ukweli wa moja kwa moja.', 'Chagua jibu linalomheshimu mhoji na kutoa ukweli wa moja kwa moja.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Grade 8 Kiswahili Curriculum Design: https://kicd.ac.ke/wp-content/uploads/2023/03/Kiswahili-Grade-8-Curriculum-Design-1.pdf (cross-checked with 2024 Rationalized mirrors: https://www.scribd.com/document/820327201/GRADE-8-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7048/grade-8-rationalized-kiswahili-curriculum-design/, and https://elimu254.co.ke/catalog/grade-8-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G8-KIS-UMMA-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"1.1.1 Kusikiliza na Kujibu: Mahojiano","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-KIS-Q03', 'grade-8', 'substrand-kiswahili-g8-ufahamu-fasihi-01', 'MULTIPLE_CHOICE',
  'Ni hatua ipi nzuri ya kutafuta maana ya neno geni unaposoma kifungu cha ufahamu?', 'Ni hatua ipi nzuri ya kutafuta maana ya neno geni unaposoma kifungu cha ufahamu?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Kuchunguza muktadha wa sentensi inayozunguka neno hilo"},{"id":"B","text":"Kuacha kusoma kifungu chote"},{"id":"C","text":"Kufumba macho na kubashiri"},{"id":"D","text":"Kuandika neno hilo mara kumi tu"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kuchunguza muktadha wa sentensi husaidia msomaji kugundua maana ya neno geni kwa kutumia maneno mengine yanayolizunguka.', 'Kuchunguza muktadha wa sentensi husaidia msomaji kugundua maana ya neno geni kwa kutumia maneno mengine yanayolizunguka.', 'Fikiria dalili zilizomo ndani ya sentensi yenyewe inayobeba neno hilo.', 'Fikiria dalili zilizomo ndani ya sentensi yenyewe inayobeba neno hilo.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Grade 8 Kiswahili Curriculum Design: https://kicd.ac.ke/wp-content/uploads/2023/03/Kiswahili-Grade-8-Curriculum-Design-1.pdf (cross-checked with 2024 Rationalized mirrors: https://www.scribd.com/document/820327201/GRADE-8-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7048/grade-8-rationalized-kiswahili-curriculum-design/, and https://elimu254.co.ke/catalog/grade-8-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G8-KIS-UMMA-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"1.2.1 Kusoma kwa Ufahamu: Kifungu cha Simulizi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-KIS-Q04', 'grade-8', 'substrand-kiswahili-g8-sarufi-01', 'MULTIPLE_CHOICE',
  'Ni neno lipi kati ya yafuatayo ni KIWAKILISHI CHA NAFSI?', 'Ni neno lipi kati ya yafuatayo ni KIWAKILISHI CHA NAFSI?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Sisi"},{"id":"B","text":"Wengi"},{"id":"C","text":"Hiki"},{"id":"D","text":"Sabuni"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Sisi'' ni kiwakilishi cha nafsi ya kwanza wingi kinachosimama badala ya watu wanaozungumza. ''Wengi'' ni idadi na ''hiki'' ni kionyeshi.', '''Sisi'' ni kiwakilishi cha nafsi ya kwanza wingi kinachosimama badala ya watu wanaozungumza. ''Wengi'' ni idadi na ''hiki'' ni kionyeshi.', 'Chagua neno linalotaja nafsi ya watu wanaozungumza pamoja.', 'Chagua neno linalotaja nafsi ya watu wanaozungumza pamoja.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Grade 8 Kiswahili Curriculum Design: https://kicd.ac.ke/wp-content/uploads/2023/03/Kiswahili-Grade-8-Curriculum-Design-1.pdf (cross-checked with 2024 Rationalized mirrors: https://www.scribd.com/document/820327201/GRADE-8-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7048/grade-8-rationalized-kiswahili-curriculum-design/, and https://elimu254.co.ke/catalog/grade-8-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G8-KIS-UMMA-BATCH-001","learning_area":"Kiswahili","strand":"1.3 Sarufi","sub_strand":"1.3.1 Viwakilishi: Nafsi, Vionyeshi na Idadi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-KIS-Q05', 'grade-8', 'substrand-kiswahili-g8-sarufi-01', 'MULTIPLE_CHOICE',
  'Katika sentensi ''Wengi walishiriki katika usafi wa bustani ya umma'', neno ''Wengi'' ni aina gani ya kiwakilishi?', 'Katika sentensi ''Wengi walishiriki katika usafi wa bustani ya umma'', neno ''Wengi'' ni aina gani ya kiwakilishi?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"Kiwakilishi cha idadi"},{"id":"B","text":"Kiwakilishi cha nafsi"},{"id":"C","text":"Kiwakilishi kionyeshi"},{"id":"D","text":"Nomino ya pekee"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Wengi'' kinasimama peke yake badala ya nomino ''wananchi/watu'' na kinataja kiasi kisichotajwa kwa tarakimu, hivyo ni kiwakilishi cha idadi.', '''Wengi'' kinasimama peke yake badala ya nomino ''wananchi/watu'' na kinataja kiasi kisichotajwa kwa tarakimu, hivyo ni kiwakilishi cha idadi.', 'Jiulize kama neno hilo linaonyesha mahali, nafsi, au kiasi cha watu.', 'Jiulize kama neno hilo linaonyesha mahali, nafsi, au kiasi cha watu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Grade 8 Kiswahili Curriculum Design: https://kicd.ac.ke/wp-content/uploads/2023/03/Kiswahili-Grade-8-Curriculum-Design-1.pdf (cross-checked with 2024 Rationalized mirrors: https://www.scribd.com/document/820327201/GRADE-8-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7048/grade-8-rationalized-kiswahili-curriculum-design/, and https://elimu254.co.ke/catalog/grade-8-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G8-KIS-UMMA-BATCH-001","learning_area":"Kiswahili","strand":"1.3 Sarufi","sub_strand":"1.3.1 Viwakilishi: Nafsi, Vionyeshi na Idadi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-KIS-Q06', 'grade-8', 'substrand-kiswahili-g8-uandishi-01', 'MULTIPLE_CHOICE',
  'Kwa nini mhojiwa anapaswa kusubiri swali likamilike kabla ya kuanza kujibu?', 'Kwa nini mhojiwa anapaswa kusubiri swali likamilike kabla ya kuanza kujibu?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"Ili kuelewa swali lote na kutoa jibu sahihi linalolingana na suala lengwa"},{"id":"B","text":"Ili kuonyesha hasira kwa mhoji"},{"id":"C","text":"Ili kuepuka kujibu swali lolote"},{"id":"D","text":"Ili kubadilisha mada ya mahojiano"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kusubiri swali likamilike huzuia kumkatiza mhoji na kumsaidia mhojiwa kubaini habari halisi inayotafutwa kabla ya kujibu.', 'Kusubiri swali likamilike huzuia kumkatiza mhoji na kumsaidia mhojiwa kubaini habari halisi inayotafutwa kabla ya kujibu.', 'Fikiria kosa linaloweza kutokea ukijibu kabla hujasikia nusu ya pili ya swali.', 'Fikiria kosa linaloweza kutokea ukijibu kabla hujasikia nusu ya pili ya swali.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Grade 8 Kiswahili Curriculum Design: https://kicd.ac.ke/wp-content/uploads/2023/03/Kiswahili-Grade-8-Curriculum-Design-1.pdf (cross-checked with 2024 Rationalized mirrors: https://www.scribd.com/document/820327201/GRADE-8-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7048/grade-8-rationalized-kiswahili-curriculum-design/, and https://elimu254.co.ke/catalog/grade-8-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G8-KIS-UMMA-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"1.1.1 Kusikiliza na Kujibu: Mahojiano","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-KIS-Q07', 'grade-8', 'substrand-kiswahili-g8-ufahamu-fasihi-01', 'SCENARIO',
  'Kulingana na kifungu hiki, ni hatua ipi iliyobadilisha hali ya kituo cha mabasi cha Kisii?', 'Kulingana na kifungu hiki, ni hatua ipi iliyobadilisha hali ya kituo cha mabasi cha Kisii?', 'Kituo cha mabasi cha Kisii kilikuwa na matatizo ya taka zilizotupwa na abiria nje ya mapipa. Siku moja, klabu ya mazingira ya shule ya jirani iliandaa kampeni ya usafi na kuweka mabango yenye ujumbe wa kuhimiza matumizi ya mapipa. Wauzaji na madereva walijiunga nao, wakasafisha mifereji, na ndani ya mwezi mmoja kituo kikawa safi na cha kuvutia.', 'Kituo cha mabasi cha Kisii kilikuwa na matatizo ya taka zilizotupwa na abiria nje ya mapipa. Siku moja, klabu ya mazingira ya shule ya jirani iliandaa kampeni ya usafi na kuweka mabango yenye ujumbe wa kuhimiza matumizi ya mapipa. Wauzaji na madereva walijiunga nao, wakasafisha mifereji, na ndani ya mwezi mmoja kituo kikawa safi na cha kuvutia.',
  'MEDIUM', '[{"id":"A","text":"Kampeni ya pamoja ya usafi, mabango ya uhamasishaji na kusafisha mifereji"},{"id":"B","text":"Kufunga kituo cha mabasi kwa mwaka mzima"},{"id":"C","text":"Kuwapiga abiria faini kubwa bila kuwaelimisha"},{"id":"D","text":"Kuondoa mapipa yote ya taka kituoni"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kifungu kinabainisha wazi kuwa kampeni ya klabu ya mazingira, mabango, na ushirikiano wa wauzaji na madereva vilibadilisha kituo kuwa safi.', 'Kifungu kinabainisha wazi kuwa kampeni ya klabu ya mazingira, mabango, na ushirikiano wa wauzaji na madereva vilibadilisha kituo kuwa safi.', 'Tafuta matendo yaliyofanywa na klabu ya mazingira, wauzaji na madereva.', 'Tafuta matendo yaliyofanywa na klabu ya mazingira, wauzaji na madereva.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Grade 8 Kiswahili Curriculum Design: https://kicd.ac.ke/wp-content/uploads/2023/03/Kiswahili-Grade-8-Curriculum-Design-1.pdf (cross-checked with 2024 Rationalized mirrors: https://www.scribd.com/document/820327201/GRADE-8-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7048/grade-8-rationalized-kiswahili-curriculum-design/, and https://elimu254.co.ke/catalog/grade-8-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G8-KIS-UMMA-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"1.2.1 Kusoma kwa Ufahamu: Kifungu cha Simulizi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-KIS-Q08', 'grade-8', 'substrand-kiswahili-g8-ufahamu-fasihi-01', 'SCENARIO',
  'Ni hitimisho lipi BORA zaidi linaloungwa mkono na kifungu hiki?', 'Ni hitimisho lipi BORA zaidi linaloungwa mkono na kifungu hiki?', 'Soma kifungu hiki: ''Katika soko la Machakos, mapipa ya rangi ya kijani hutumika kwa taka zinazooza kama maganda ya ndizi, ilhali mapipa ya rangi ya buluu hutumika kwa chupa za plastiki. Kutenganisha taka huko kumerahisisha utengenezaji wa mbolea na urejelezaji.'' Matokeo yake, kiasi cha taka zinazorundikwa dampo kimepungua sana.', 'Soma kifungu hiki: ''Katika soko la Machakos, mapipa ya rangi ya kijani hutumika kwa taka zinazooza kama maganda ya ndizi, ilhali mapipa ya rangi ya buluu hutumika kwa chupa za plastiki. Kutenganisha taka huko kumerahisisha utengenezaji wa mbolea na urejelezaji.'' Matokeo yake, kiasi cha taka zinazorundikwa dampo kimepungua sana.',
  'HARD', '[{"id":"A","text":"Kutenganisha taka kwenye chanzo hupunguza taka za dampo na kuwezesha mbolea na urejelezaji"},{"id":"B","text":"Maganda ya ndizi yanapaswa kuchanganywa na plastiki kila wakati"},{"id":"C","text":"Mapipa ya rangi ya buluu ni ya kuwekea vyakula vilivyoiva"},{"id":"D","text":"Urejelezaji huongeza taka zinazorundikwa sokoni"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kifungu kinaonyesha kuwa kutenganisha taka zinazooza (mbolea) na plastiki (urejelezaji) kumepunguza sana taka zinazopelekwa dampo.', 'Kifungu kinaonyesha kuwa kutenganisha taka zinazooza (mbolea) na plastiki (urejelezaji) kumepunguza sana taka zinazopelekwa dampo.', 'Unganisha kazi ya mapipa mawili na matokeo yaliyotajwa mwishoni mwa kifungu.', 'Unganisha kazi ya mapipa mawili na matokeo yaliyotajwa mwishoni mwa kifungu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Grade 8 Kiswahili Curriculum Design: https://kicd.ac.ke/wp-content/uploads/2023/03/Kiswahili-Grade-8-Curriculum-Design-1.pdf (cross-checked with 2024 Rationalized mirrors: https://www.scribd.com/document/820327201/GRADE-8-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7048/grade-8-rationalized-kiswahili-curriculum-design/, and https://elimu254.co.ke/catalog/grade-8-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G8-KIS-UMMA-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"1.2.1 Kusoma kwa Ufahamu: Kifungu cha Simulizi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-KIS-Q09', 'grade-8', 'substrand-kiswahili-g8-ufahamu-fasihi-01', 'SCENARIO',
  'Kulingana na muktadha wa kifungu, neno ''zikizagaa'' lina maana gani?', 'Kulingana na muktadha wa kifungu, neno ''zikizagaa'' lina maana gani?', 'Katika ufahamu wa soko: ''Kabla ya kampeni ya usafi, takataka zilikuwa zikizagaa barabarani na maji machafu yalikwama kwenye mifereji. Hali hiyo ilisababisha harufu mbaya iliyowakera wapita njia.''', 'Katika ufahamu wa soko: ''Kabla ya kampeni ya usafi, takataka zilikuwa zikizagaa barabarani na maji machafu yalikwama kwenye mifereji. Hali hiyo ilisababisha harufu mbaya iliyowakera wapita njia.''',
  'HARD', '[{"id":"A","text":"Zikiwa zimetapakaa ovyo bila mpangilio"},{"id":"B","text":"Zikiwa zimehifadhiwa vizuri ndani ya mifuko"},{"id":"C","text":"Zikiwa zimeuzwa kwa bei nafuu"},{"id":"D","text":"Zikiwa zimesafishwa kwa sabuni"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kwa kuwa takataka zilisababisha harufu mbaya barabarani kabla ya kampeni ya usafi, ''zikizagaa'' inamaanisha zikiwa zimetapakaa ovyo.', 'Kwa kuwa takataka zilisababisha harufu mbaya barabarani kabla ya kampeni ya usafi, ''zikizagaa'' inamaanisha zikiwa zimetapakaa ovyo.', 'Fikiria hali ya barabara iliyokuwa na taka kabla ya kampeni ya usafi.', 'Fikiria hali ya barabara iliyokuwa na taka kabla ya kampeni ya usafi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Grade 8 Kiswahili Curriculum Design: https://kicd.ac.ke/wp-content/uploads/2023/03/Kiswahili-Grade-8-Curriculum-Design-1.pdf (cross-checked with 2024 Rationalized mirrors: https://www.scribd.com/document/820327201/GRADE-8-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7048/grade-8-rationalized-kiswahili-curriculum-design/, and https://elimu254.co.ke/catalog/grade-8-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G8-KIS-UMMA-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"1.2.1 Kusoma kwa Ufahamu: Kifungu cha Simulizi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-KIS-Q10', 'grade-8', 'substrand-kiswahili-g8-sarufi-01', 'FILL_BLANK',
  'Kamilisha sentensi kwa kiwakilishi sahihi cha nafsi ya kwanza wingi: ''_____ tulisafisha uwanja wa michezo jana.''', 'Kamilisha sentensi kwa kiwakilishi sahihi cha nafsi ya kwanza wingi: ''_____ tulisafisha uwanja wa michezo jana.''', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["Sisi","sisi"]'::jsonb, 'Kamilisha sentensi kwa kiwakilishi sahihi cha nafsi ya kwanza wingi: ''_____ tulisafisha uwanja wa michezo jana.''',
  '''Sisi'' ni kiwakilishi cha nafsi ya kwanza wingi kinacholingana na kiambishi ''tu-'' kwenye kitenzi ''tulisafisha''.', '''Sisi'' ni kiwakilishi cha nafsi ya kwanza wingi kinacholingana na kiambishi ''tu-'' kwenye kitenzi ''tulisafisha''.', 'Angalia kiambishi ''tu-'' mwanzoni mwa neno ''tulisafisha''.', 'Angalia kiambishi ''tu-'' mwanzoni mwa neno ''tulisafisha''.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Grade 8 Kiswahili Curriculum Design: https://kicd.ac.ke/wp-content/uploads/2023/03/Kiswahili-Grade-8-Curriculum-Design-1.pdf (cross-checked with 2024 Rationalized mirrors: https://www.scribd.com/document/820327201/GRADE-8-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7048/grade-8-rationalized-kiswahili-curriculum-design/, and https://elimu254.co.ke/catalog/grade-8-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G8-KIS-UMMA-BATCH-001","learning_area":"Kiswahili","strand":"1.3 Sarufi","sub_strand":"1.3.1 Viwakilishi: Nafsi, Vionyeshi na Idadi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-KIS-Q11', 'grade-8', 'substrand-kiswahili-g8-sarufi-01', 'FILL_BLANK',
  'Katika sentensi ''Hiki ni safi kuliko kile'', neno ''Hiki'' ni kiwakilishi _____.', 'Katika sentensi ''Hiki ni safi kuliko kile'', neno ''Hiki'' ni kiwakilishi _____.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["kionyeshi","Kionyeshi"]'::jsonb, 'Katika sentensi ''Hiki ni safi kuliko kile'', neno ''Hiki'' ni kiwakilishi _____.',
  '''Hiki'' ni kiwakilishi kionyeshi kinachosimama badala ya nomino ya ngeli ya KI-VI na kuonyesha kitu kilicho karibu na mzungumzaji.', '''Hiki'' ni kiwakilishi kionyeshi kinachosimama badala ya nomino ya ngeli ya KI-VI na kuonyesha kitu kilicho karibu na mzungumzaji.', 'Fikiria aina ya kiwakilishi kinachoonyesha mahali kitu kilipo (karibu au mbali).', 'Fikiria aina ya kiwakilishi kinachoonyesha mahali kitu kilipo (karibu au mbali).',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Grade 8 Kiswahili Curriculum Design: https://kicd.ac.ke/wp-content/uploads/2023/03/Kiswahili-Grade-8-Curriculum-Design-1.pdf (cross-checked with 2024 Rationalized mirrors: https://www.scribd.com/document/820327201/GRADE-8-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7048/grade-8-rationalized-kiswahili-curriculum-design/, and https://elimu254.co.ke/catalog/grade-8-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G8-KIS-UMMA-BATCH-001","learning_area":"Kiswahili","strand":"1.3 Sarufi","sub_strand":"1.3.1 Viwakilishi: Nafsi, Vionyeshi na Idadi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-KIS-Q12', 'grade-8', 'substrand-kiswahili-g8-uandishi-01', 'TRUE_FALSE',
  'Kweli au Si Kweli: Katika mahojiano, mhojiwa anaweza kuomba swali lirudiwe kwa utulivu ikiwa hakulisikia vizuri.', 'Kweli au Si Kweli: Katika mahojiano, mhojiwa anaweza kuomba swali lirudiwe kwa utulivu ikiwa hakulisikia vizuri.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kuomba swali lirudiwe kwa heshima huhakikisha mhojiwa anaelewa kinachoulizwa na kutoa jibu sahihi badala ya kubahatisha.', 'Kuomba swali lirudiwe kwa heshima huhakikisha mhojiwa anaelewa kinachoulizwa na kutoa jibu sahihi badala ya kubahatisha.', 'Jiulize ni lipi bora: kubuni jibu au kuomba swali lirudiwe kwa adabu?', 'Jiulize ni lipi bora: kubuni jibu au kuomba swali lirudiwe kwa adabu?',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Grade 8 Kiswahili Curriculum Design: https://kicd.ac.ke/wp-content/uploads/2023/03/Kiswahili-Grade-8-Curriculum-Design-1.pdf (cross-checked with 2024 Rationalized mirrors: https://www.scribd.com/document/820327201/GRADE-8-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7048/grade-8-rationalized-kiswahili-curriculum-design/, and https://elimu254.co.ke/catalog/grade-8-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G8-KIS-UMMA-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"1.1.1 Kusikiliza na Kujibu: Mahojiano","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-KIS-Q13', 'grade-8', 'substrand-kiswahili-g8-ufahamu-fasihi-01', 'TRUE_FALSE',
  'Kweli au Si Kweli: Usafi wa sehemu za umma kama masoko na bustani ni jukumu la serikali pekee, si wananchi.', 'Kweli au Si Kweli: Usafi wa sehemu za umma kama masoko na bustani ni jukumu la serikali pekee, si wananchi.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kudumisha usafi wa sehemu za umma ni jukumu la pamoja la serikali, wauzaji, wanafunzi, na wananchi wote kwa kutumia mapipa na kuacha kutupa taka ovyo.', 'Kudumisha usafi wa sehemu za umma ni jukumu la pamoja la serikali, wauzaji, wanafunzi, na wananchi wote kwa kutumia mapipa na kuacha kutupa taka ovyo.', 'Fikiria nani anayetumia masoko, bustani na vituo vya mabasi kila siku.', 'Fikiria nani anayetumia masoko, bustani na vituo vya mabasi kila siku.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Grade 8 Kiswahili Curriculum Design: https://kicd.ac.ke/wp-content/uploads/2023/03/Kiswahili-Grade-8-Curriculum-Design-1.pdf (cross-checked with 2024 Rationalized mirrors: https://www.scribd.com/document/820327201/GRADE-8-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7048/grade-8-rationalized-kiswahili-curriculum-design/, and https://elimu254.co.ke/catalog/grade-8-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G8-KIS-UMMA-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"1.2.1 Kusoma kwa Ufahamu: Kifungu cha Simulizi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-KIS-Q14', 'grade-8', 'substrand-kiswahili-g8-sarufi-01', 'MATCHING',
  'Oanisha kila kiwakilishi upande wa kushoto na aina yake sahihi upande wa kulia.', 'Oanisha kila kiwakilishi upande wa kushoto na aina yake sahihi upande wa kulia.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"wao","rightId":"r1","rightText":"Kiwakilishi cha nafsi (nafsi ya tatu wingi)"},{"id":"pair-2","leftId":"l2","leftText":"kile","rightId":"r2","rightText":"Kiwakilishi kionyeshi (ngeli ya KI-VI mbali)"},{"id":"pair-3","leftId":"l3","leftText":"wachache","rightId":"r3","rightText":"Kiwakilishi cha idadi (kiasi kidogo)"},{"id":"pair-4","leftId":"l4","leftText":"mimi","rightId":"r4","rightText":"Kiwakilishi cha nafsi (nafsi ya kwanza umoja)"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Wao'' na ''mimi'' ni viwakilishi vya nafsi, ''kile'' ni kiwakilishi kionyeshi cha mbali, na ''wachache'' ni kiwakilishi cha idadi.', '''Wao'' na ''mimi'' ni viwakilishi vya nafsi, ''kile'' ni kiwakilishi kionyeshi cha mbali, na ''wachache'' ni kiwakilishi cha idadi.', 'Tambua kwanza maneno yanayotaja watu (nafsi) na lile linalotaja kiasi.', 'Tambua kwanza maneno yanayotaja watu (nafsi) na lile linalotaja kiasi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Grade 8 Kiswahili Curriculum Design: https://kicd.ac.ke/wp-content/uploads/2023/03/Kiswahili-Grade-8-Curriculum-Design-1.pdf (cross-checked with 2024 Rationalized mirrors: https://www.scribd.com/document/820327201/GRADE-8-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7048/grade-8-rationalized-kiswahili-curriculum-design/, and https://elimu254.co.ke/catalog/grade-8-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G8-KIS-UMMA-BATCH-001","learning_area":"Kiswahili","strand":"1.3 Sarufi","sub_strand":"1.3.1 Viwakilishi: Nafsi, Vionyeshi na Idadi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-KIS-Q15', 'grade-8', 'substrand-kiswahili-g8-uandishi-01', 'ORDERING',
  'Panga hatua hizi nne kwa MTIRIRIKO BORA wa kufanya mahojiano ya heshima kuhusu usafi wa soko.', 'Panga hatua hizi nne kwa MTIRIRIKO BORA wa kufanya mahojiano ya heshima kuhusu usafi wa soko.', NULL, NULL,
  'HARD', '[{"id":"S1","text":"Msalimie mhojiwa na utambulishe suala lengwa la mahojiano."},{"id":"S2","text":"Uliza swali wazi na umsikilize mhojiwa hadi amalize kujibu."},{"id":"S3","text":"Andika hoja muhimu na uombe ufafanuzi kwa adabu iwapo inahitajika."},{"id":"S4","text":"Mshukuru mhojiwa kwa muda wake na maelezo aliyotoa."}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["S1","S2","S3","S4"]'::jsonb, '[]'::jsonb, NULL,
  'Mahojiano yenye mpangilio huanza na salamu na mada, kuuliza na kusikiliza, kunakili hoja na ufafanuzi, na kumaliza kwa shukrani.', 'Mahojiano yenye mpangilio huanza na salamu na mada, kuuliza na kusikiliza, kunakili hoja na ufafanuzi, na kumaliza kwa shukrani.', 'Anza na salamu za ufunguzi na umalizie kwa shukrani za mwisho.', 'Anza na salamu za ufunguzi na umalizie kwa shukrani za mwisho.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Grade 8 Kiswahili Curriculum Design: https://kicd.ac.ke/wp-content/uploads/2023/03/Kiswahili-Grade-8-Curriculum-Design-1.pdf (cross-checked with 2024 Rationalized mirrors: https://www.scribd.com/document/820327201/GRADE-8-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7048/grade-8-rationalized-kiswahili-curriculum-design/, and https://elimu254.co.ke/catalog/grade-8-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G8-KIS-UMMA-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"1.1.1 Kusikiliza na Kujibu: Mahojiano","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;