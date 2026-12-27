-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 18 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-KIS-Q01', 'grade-9', 'substrand-kiswahili-g9-uandishi-02', 'MULTIPLE_CHOICE',
  'Katika mjadala rasmi, ni nani anayeongoza zamu za wazungumzaji na kusimamia muda uliopangwa?', 'Katika mjadala rasmi, ni nani anayeongoza zamu za wazungumzaji na kusimamia muda uliopangwa?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Mwenyekiti"},{"id":"B","text":"Mtazamaji pekee"},{"id":"C","text":"Mpiga picha"},{"id":"D","text":"Mgeni asiyeshiriki"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Mwenyekiti huendesha mjadala rasmi kwa kutoa zamu za kuzungumza, kusimamia nidhamu ya muda, na kuhakikisha utaratibu unaheshimiwa.', 'Mwenyekiti huendesha mjadala rasmi kwa kutoa zamu za kuzungumza, kusimamia nidhamu ya muda, na kuhakikisha utaratibu unaheshimiwa.', 'Fikiria kiongozi anayeitwa ''Mheshimiwa...'' mwanzoni mwa hotuba ya mjadala.', 'Fikiria kiongozi anayeitwa ''Mheshimiwa...'' mwanzoni mwa hotuba ya mjadala.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 Kiswahili Curriculum Design (2024): https://teacherscentre.co.ke/wp-content/uploads/2025/05/Kiswahili-Grade-9.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-9/kiswahili, https://opiq.co.ke/Kit/Details/170, and https://www.scribd.com/document/820324806/GRADE-9-KISWAHILI-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-KIS-MAZINGIRA-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"1.1.1 Kusikiliza na Kujibu: Mjadala","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-KIS-Q02', 'grade-9', 'substrand-kiswahili-g9-uandishi-02', 'MULTIPLE_CHOICE',
  'Ni kauli ipi inayoonyesha kupinga hoja kwa ADABU wakati wa mjadala?', 'Ni kauli ipi inayoonyesha kupinga hoja kwa ADABU wakati wa mjadala?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Nawaheshimu wenzangu, lakini ushahidi unaonyesha tofauti."},{"id":"B","text":"Hoja yako haina akili hata kidogo!"},{"id":"C","text":"Kaa chini, hupaswi kuzungumza tena."},{"id":"D","text":"Wote wanaokuunga mkono wanakosea kabisa."}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kauli inayomheshimu mzungumzaji kwanza kabla ya kuleta ushahidi tofauti hudumisha adabu ya mjadala na huimarisha ushawishi wa hoja.', 'Kauli inayomheshimu mzungumzaji kwanza kabla ya kuleta ushahidi tofauti hudumisha adabu ya mjadala na huimarisha ushawishi wa hoja.', 'Tafuta chaguo linalojibu hoja kwa ushahidi badala ya kumshambulia mtu.', 'Tafuta chaguo linalojibu hoja kwa ushahidi badala ya kumshambulia mtu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 Kiswahili Curriculum Design (2024): https://teacherscentre.co.ke/wp-content/uploads/2025/05/Kiswahili-Grade-9.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-9/kiswahili, https://opiq.co.ke/Kit/Details/170, and https://www.scribd.com/document/820324806/GRADE-9-KISWAHILI-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-KIS-MAZINGIRA-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"1.1.1 Kusikiliza na Kujibu: Mjadala","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-KIS-Q03', 'grade-9', 'substrand-kiswahili-g9-ufahamu-fasihi-02', 'MULTIPLE_CHOICE',
  'Neno ''dhamira'' katika uchambuzi wa kifungu cha ufahamu linamaanisha nini?', 'Neno ''dhamira'' katika uchambuzi wa kifungu cha ufahamu linamaanisha nini?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Lengo au wazo kuu ambalo mwandishi anakusudia kufikisha"},{"id":"B","text":"Idadi ya aya zote kwenye ukurasa"},{"id":"C","text":"Rangi ya wino uliotumika kuchapisha"},{"id":"D","text":"Tarehe ya kuchapishwa kwa gazeti"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Dhamira ni lengo kuu au funzo ambalo mwandishi analenga kumfikishia msomaji kupitia matukio na wahusika wa kifungu.', 'Dhamira ni lengo kuu au funzo ambalo mwandishi analenga kumfikishia msomaji kupitia matukio na wahusika wa kifungu.', 'Jiulize: kwa nini mwandishi aliamua kuandika kifungu hiki?', 'Jiulize: kwa nini mwandishi aliamua kuandika kifungu hiki?',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 Kiswahili Curriculum Design (2024): https://teacherscentre.co.ke/wp-content/uploads/2025/05/Kiswahili-Grade-9.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-9/kiswahili, https://opiq.co.ke/Kit/Details/170, and https://www.scribd.com/document/820324806/GRADE-9-KISWAHILI-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-KIS-MAZINGIRA-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"1.2.1 Kusoma kwa Ufahamu: Kifungu cha Simulizi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-KIS-Q04', 'grade-9', 'substrand-kiswahili-g9-sarufi-01', 'MULTIPLE_CHOICE',
  'Ni chaguo lipi lenye KIHUSISHI CHA MAHALI?', 'Ni chaguo lipi lenye KIHUSISHI CHA MAHALI?', NULL, NULL,
  'EASY', '[{"id":"A","text":"nyuma ya"},{"id":"B","text":"kabla ya"},{"id":"C","text":"baada ya"},{"id":"D","text":"wakati wa"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Nyuma ya'' hujibu swali la ''wapi?'' na kuonyesha eneo au mkao, hivyo ni kihusishi cha mahali. Chaguo zingine zote ni za wakati.', '''Nyuma ya'' hujibu swali la ''wapi?'' na kuonyesha eneo au mkao, hivyo ni kihusishi cha mahali. Chaguo zingine zote ni za wakati.', 'Tumia jaribio la haraka: ni kipi kinachojibu swali la ''wapi?''', 'Tumia jaribio la haraka: ni kipi kinachojibu swali la ''wapi?''',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 Kiswahili Curriculum Design (2024): https://teacherscentre.co.ke/wp-content/uploads/2025/05/Kiswahili-Grade-9.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-9/kiswahili, https://opiq.co.ke/Kit/Details/170, and https://www.scribd.com/document/820324806/GRADE-9-KISWAHILI-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-KIS-MAZINGIRA-BATCH-001","learning_area":"Kiswahili","strand":"1.4 Sarufi","sub_strand":"1.4.1 Vihusishi vya Mahali na vya Wakati","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-KIS-Q05', 'grade-9', 'substrand-kiswahili-g9-sarufi-01', 'MULTIPLE_CHOICE',
  'Katika sentensi ''Kabla ya saa mbili asubuhi, wanafunzi walikusanyika mbele ya maabara'', ni vihusishi vipi vilivyotumika mtawalia?', 'Katika sentensi ''Kabla ya saa mbili asubuhi, wanafunzi walikusanyika mbele ya maabara'', ni vihusishi vipi vilivyotumika mtawalia?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"Cha wakati, kisha cha mahali"},{"id":"B","text":"Cha mahali, kisha cha wakati"},{"id":"C","text":"Vyote viwili ni vya wakati"},{"id":"D","text":"Vyote viwili ni vya mahali"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Kabla ya'' huonyesha muda (kihusishi cha wakati), na ''mbele ya'' huonyesha eneo (kihusishi cha mahali) walipokusanyika wanafunzi.', '''Kabla ya'' huonyesha muda (kihusishi cha wakati), na ''mbele ya'' huonyesha eneo (kihusishi cha mahali) walipokusanyika wanafunzi.', 'Tathmini kwanza ''kabla ya saa mbili'' (lini?), kisha ''mbele ya maabara'' (wapi?).', 'Tathmini kwanza ''kabla ya saa mbili'' (lini?), kisha ''mbele ya maabara'' (wapi?).',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 Kiswahili Curriculum Design (2024): https://teacherscentre.co.ke/wp-content/uploads/2025/05/Kiswahili-Grade-9.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-9/kiswahili, https://opiq.co.ke/Kit/Details/170, and https://www.scribd.com/document/820324806/GRADE-9-KISWAHILI-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-KIS-MAZINGIRA-BATCH-001","learning_area":"Kiswahili","strand":"1.4 Sarufi","sub_strand":"1.4.1 Vihusishi vya Mahali na vya Wakati","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-KIS-Q06', 'grade-9', 'substrand-kiswahili-g9-uandishi-02', 'MULTIPLE_CHOICE',
  'Kwa nini hoja zenye ushahidi wa kweli ni muhimu zaidi kuliko hisia pekee katika mjadala?', 'Kwa nini hoja zenye ushahidi wa kweli ni muhimu zaidi kuliko hisia pekee katika mjadala?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"Zinaongeza uaminifu na kuwashawishi waamuzi kwa mantiki"},{"id":"B","text":"Zinaruhusu msemaji kupiga kelele kwa muda mrefu"},{"id":"C","text":"Zinazuia upande pinzani usipewe nafasi"},{"id":"D","text":"Zinafanya mada ya mjadala ibadilike bila sababu"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Hoja zinazotegemea ushahidi halisi na mifano iliyo wazi hujenga uaminifu, hupunguza mabishano ya kihisia, na huwashawishi waamuzi kwa mantiki.', 'Hoja zinazotegemea ushahidi halisi na mifano iliyo wazi hujenga uaminifu, hupunguza mabishano ya kihisia, na huwashawishi waamuzi kwa mantiki.', 'Fikiria kile kinachomfanya mwamuzi aamini hoja yako kuwa thabiti.', 'Fikiria kile kinachomfanya mwamuzi aamini hoja yako kuwa thabiti.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 Kiswahili Curriculum Design (2024): https://teacherscentre.co.ke/wp-content/uploads/2025/05/Kiswahili-Grade-9.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-9/kiswahili, https://opiq.co.ke/Kit/Details/170, and https://www.scribd.com/document/820324806/GRADE-9-KISWAHILI-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-KIS-MAZINGIRA-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"1.1.1 Kusikiliza na Kujibu: Mjadala","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-KIS-Q07', 'grade-9', 'substrand-kiswahili-g9-ufahamu-fasihi-02', 'SCENARIO',
  'Kulingana na kifungu, ni sababu ipi iliyosababisha barabara kufurika wakati wa mvua?', 'Kulingana na kifungu, ni sababu ipi iliyosababisha barabara kufurika wakati wa mvua?', 'Katika mtaa wa Kitale, takataka za plastiki zilikuwa zikiziba mifereji ya maji ya mvua. Kila mvua kubwa iliponyesha, barabara zilifurika maji machafu na maduka yalifungwa. Mwishowe, klabu ya mazingira ya vijana ilipanga siku ya usafi kila Jumamosi ya mwisho wa mwezi na kuweka vizuizi vya wavu kukamata plastiki kabla ya kuingia kwenye mifereji.', 'Katika mtaa wa Kitale, takataka za plastiki zilikuwa zikiziba mifereji ya maji ya mvua. Kila mvua kubwa iliponyesha, barabara zilifurika maji machafu na maduka yalifungwa. Mwishowe, klabu ya mazingira ya vijana ilipanga siku ya usafi kila Jumamosi ya mwisho wa mwezi na kuweka vizuizi vya wavu kukamata plastiki kabla ya kuingia kwenye mifereji.',
  'MEDIUM', '[{"id":"A","text":"Takataka za plastiki ziliziba mifereji ya maji ya mvua"},{"id":"B","text":"Maduka yalifunguliwa mapema mno asubuhi"},{"id":"C","text":"Vizuizi vya wavu viliondoa mvua yote"},{"id":"D","text":"Vijana hawakupenda siku ya Jumamosi"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Sentensi ya kwanza na ya pili zinabainisha wazi kuwa plastiki iliyoziba mifereji ndiyo iliyosababisha mafuriko ya maji machafu barabarani.', 'Sentensi ya kwanza na ya pili zinabainisha wazi kuwa plastiki iliyoziba mifereji ndiyo iliyosababisha mafuriko ya maji machafu barabarani.', 'Soma sentensi mbili za mwanzo kutambua chanzo cha mafuriko.', 'Soma sentensi mbili za mwanzo kutambua chanzo cha mafuriko.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 Kiswahili Curriculum Design (2024): https://teacherscentre.co.ke/wp-content/uploads/2025/05/Kiswahili-Grade-9.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-9/kiswahili, https://opiq.co.ke/Kit/Details/170, and https://www.scribd.com/document/820324806/GRADE-9-KISWAHILI-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-KIS-MAZINGIRA-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"1.2.1 Kusoma kwa Ufahamu: Kifungu cha Simulizi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-KIS-Q08', 'grade-9', 'substrand-kiswahili-g9-ufahamu-fasihi-02', 'SCENARIO',
  'Ni hitimisho lipi BORA zaidi linalotokana na ulinganisho wa shule hizi mbili?', 'Ni hitimisho lipi BORA zaidi linalotokana na ulinganisho wa shule hizi mbili?', 'Shule mbili zilikuwa na tatizo la taka uwanjani. Shule ya kwanza ilitegemea walinzi pekee kusafisha kila jioni, hivyo wanafunzi waliendelea kutupa karatasi ovyo. Shule ya pili iliwashirikisha wanafunzi kupanga ratiba ya usafi, kuchakata karatasi kuwa mafaili, na kutoa tuzo kwa darasa nadhifu zaidi. Ndani ya muhula mmoja, shule ya pili ilikuwa safi kabisa.', 'Shule mbili zilikuwa na tatizo la taka uwanjani. Shule ya kwanza ilitegemea walinzi pekee kusafisha kila jioni, hivyo wanafunzi waliendelea kutupa karatasi ovyo. Shule ya pili iliwashirikisha wanafunzi kupanga ratiba ya usafi, kuchakata karatasi kuwa mafaili, na kutoa tuzo kwa darasa nadhifu zaidi. Ndani ya muhula mmoja, shule ya pili ilikuwa safi kabisa.',
  'HARD', '[{"id":"A","text":"Ushirikishaji wa wanafunzi, kuchakata taka na motisha huleta usafi wa kudumu"},{"id":"B","text":"Walinzi pekee wanaweza kubadili tabia za wanafunzi wote"},{"id":"C","text":"Kuchakata karatasi kunaongeza taka nyingi uwanjani"},{"id":"D","text":"Ratiba ya usafi haisaidii shule yoyote"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Shule ya pili ilipata usafi wa kudumu kwa sababu iliwashirikisha wanafunzi wenyewe, ikatumia mbinu ya kuchakata taka, na kutoa motisha ya tuzo.', 'Shule ya pili ilipata usafi wa kudumu kwa sababu iliwashirikisha wanafunzi wenyewe, ikatumia mbinu ya kuchakata taka, na kutoa motisha ya tuzo.', 'Linganisha matokeo ya shule iliyotegemea walinzi na ile iliyoshirikisha wanafunzi.', 'Linganisha matokeo ya shule iliyotegemea walinzi na ile iliyoshirikisha wanafunzi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 Kiswahili Curriculum Design (2024): https://teacherscentre.co.ke/wp-content/uploads/2025/05/Kiswahili-Grade-9.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-9/kiswahili, https://opiq.co.ke/Kit/Details/170, and https://www.scribd.com/document/820324806/GRADE-9-KISWAHILI-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-KIS-MAZINGIRA-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"1.2.1 Kusoma kwa Ufahamu: Kifungu cha Simulizi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-KIS-Q09', 'grade-9', 'substrand-kiswahili-g9-ufahamu-fasihi-02', 'SCENARIO',
  'Kulingana na muktadha wa kifungu, neno ''kutoweka'' lina maana gani?', 'Kulingana na muktadha wa kifungu, neno ''kutoweka'' lina maana gani?', 'Soma kifungu hiki: ''Baada ya maji machafu kumwagwa mtoni kwa miezi mingi, samaki walianza kutoweka na ndege wa majini wakahama eneo hilo. Hali hiyo ilionyesha hatari ya kutojali usafi wa vyanzo vya maji.''', 'Soma kifungu hiki: ''Baada ya maji machafu kumwagwa mtoni kwa miezi mingi, samaki walianza kutoweka na ndege wa majini wakahama eneo hilo. Hali hiyo ilionyesha hatari ya kutojali usafi wa vyanzo vya maji.''',
  'HARD', '[{"id":"A","text":"Kupotea kabisa kutoka eneo hilo"},{"id":"B","text":"Kuongezeka kwa wingi mkubwa"},{"id":"C","text":"Kuota mabawa mapya"},{"id":"D","text":"Kukaa kwenye mapipa ya taka"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Maji machafu yaliharibu makazi ya samaki na kusababisha ndege wahame, hivyo ''kutoweka'' linamaanisha kupotea kabisa kutoka mtoni.', 'Maji machafu yaliharibu makazi ya samaki na kusababisha ndege wahame, hivyo ''kutoweka'' linamaanisha kupotea kabisa kutoka mtoni.', 'Husisha hali ya maji machafu na kuondoka kwa ndege wa majini.', 'Husisha hali ya maji machafu na kuondoka kwa ndege wa majini.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 Kiswahili Curriculum Design (2024): https://teacherscentre.co.ke/wp-content/uploads/2025/05/Kiswahili-Grade-9.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-9/kiswahili, https://opiq.co.ke/Kit/Details/170, and https://www.scribd.com/document/820324806/GRADE-9-KISWAHILI-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-KIS-MAZINGIRA-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"1.2.1 Kusoma kwa Ufahamu: Kifungu cha Simulizi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-KIS-Q10', 'grade-9', 'substrand-kiswahili-g9-sarufi-01', 'FILL_BLANK',
  'Kamilisha sentensi kwa kihusishi cha wakati kinachoanza na ''b'': ''_____ ya mvua kunyesha, tulifagia majani yaliyokuwa uwanjani.''', 'Kamilisha sentensi kwa kihusishi cha wakati kinachoanza na ''b'': ''_____ ya mvua kunyesha, tulifagia majani yaliyokuwa uwanjani.''', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["Baada","baada"]'::jsonb, 'Kamilisha sentensi kwa kihusishi cha wakati kinachoanza na ''b'': ''_____ ya mvua kunyesha, tulifagia majani yaliyokuwa uwanjani.''',
  '''Baada ya'' ni kihusishi cha wakati kinachoonyesha tukio la kufagia lilitokea muda uliofuata mvua kunyesha.', '''Baada ya'' ni kihusishi cha wakati kinachoonyesha tukio la kufagia lilitokea muda uliofuata mvua kunyesha.', 'Fikiria kinyume cha kihusishi cha wakati ''kabla ya''.', 'Fikiria kinyume cha kihusishi cha wakati ''kabla ya''.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 Kiswahili Curriculum Design (2024): https://teacherscentre.co.ke/wp-content/uploads/2025/05/Kiswahili-Grade-9.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-9/kiswahili, https://opiq.co.ke/Kit/Details/170, and https://www.scribd.com/document/820324806/GRADE-9-KISWAHILI-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-KIS-MAZINGIRA-BATCH-001","learning_area":"Kiswahili","strand":"1.4 Sarufi","sub_strand":"1.4.1 Vihusishi vya Mahali na vya Wakati","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-KIS-Q11', 'grade-9', 'substrand-kiswahili-g9-sarufi-01', 'FILL_BLANK',
  'Kamilisha sentensi kwa kihusishi sahihi cha mahali (kinyume cha ''nje ya''): ''Tupa chupa za plastiki _____ ya pipa la buluu.''', 'Kamilisha sentensi kwa kihusishi sahihi cha mahali (kinyume cha ''nje ya''): ''Tupa chupa za plastiki _____ ya pipa la buluu.''', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["ndani","Ndani"]'::jsonb, 'Kamilisha sentensi kwa kihusishi sahihi cha mahali (kinyume cha ''nje ya''): ''Tupa chupa za plastiki _____ ya pipa la buluu.''',
  '''Ndani ya'' ni kihusishi cha mahali kinachoeleza kuweka taka katika nafasi iliyofungwa ya pipa la buluu.', '''Ndani ya'' ni kihusishi cha mahali kinachoeleza kuweka taka katika nafasi iliyofungwa ya pipa la buluu.', 'Andika neno moja la kinyume cha ''nje'' linalofuatwa na ''ya''.', 'Andika neno moja la kinyume cha ''nje'' linalofuatwa na ''ya''.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 Kiswahili Curriculum Design (2024): https://teacherscentre.co.ke/wp-content/uploads/2025/05/Kiswahili-Grade-9.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-9/kiswahili, https://opiq.co.ke/Kit/Details/170, and https://www.scribd.com/document/820324806/GRADE-9-KISWAHILI-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-KIS-MAZINGIRA-BATCH-001","learning_area":"Kiswahili","strand":"1.4 Sarufi","sub_strand":"1.4.1 Vihusishi vya Mahali na vya Wakati","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-KIS-Q12', 'grade-9', 'substrand-kiswahili-g9-uandishi-02', 'TRUE_FALSE',
  'Kweli au Si Kweli: Katika mjadala, mshiriki anapaswa kuheshimu maoni ya upande pinzani hata kama hakubaliani nayo.', 'Kweli au Si Kweli: Katika mjadala, mshiriki anapaswa kuheshimu maoni ya upande pinzani hata kama hakubaliani nayo.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kuheshimu maoni tofauti hujenga mazingira salama ya kujifunza na humruhusu mshiriki kujibu hoja kwa hoja bila kumkosea mtu heshima.', 'Kuheshimu maoni tofauti hujenga mazingira salama ya kujifunza na humruhusu mshiriki kujibu hoja kwa hoja bila kumkosea mtu heshima.', 'Kumbuka kanuni za adabu na umoja katika mjadala wa shule.', 'Kumbuka kanuni za adabu na umoja katika mjadala wa shule.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 Kiswahili Curriculum Design (2024): https://teacherscentre.co.ke/wp-content/uploads/2025/05/Kiswahili-Grade-9.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-9/kiswahili, https://opiq.co.ke/Kit/Details/170, and https://www.scribd.com/document/820324806/GRADE-9-KISWAHILI-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-KIS-MAZINGIRA-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"1.1.1 Kusikiliza na Kujibu: Mjadala","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-KIS-Q13', 'grade-9', 'substrand-kiswahili-g9-ufahamu-fasihi-02', 'TRUE_FALSE',
  'Kweli au Si Kweli: Kupanda miti na mianzi kando ya mto husaidia kulinda ukingo wa mto dhidi ya mmomonyoko na uchafuzi.', 'Kweli au Si Kweli: Kupanda miti na mianzi kando ya mto husaidia kulinda ukingo wa mto dhidi ya mmomonyoko na uchafuzi.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Mizizi ya miti na mianzi hushikilia udongo wa ukingo wa mto na kusaidia kuchuja uchafu mdogo unaotoka mashambani.', 'Mizizi ya miti na mianzi hushikilia udongo wa ukingo wa mto na kusaidia kuchuja uchafu mdogo unaotoka mashambani.', 'Fikiria jukumu la mizizi ya mimea kando ya kingo za mito.', 'Fikiria jukumu la mizizi ya mimea kando ya kingo za mito.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 Kiswahili Curriculum Design (2024): https://teacherscentre.co.ke/wp-content/uploads/2025/05/Kiswahili-Grade-9.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-9/kiswahili, https://opiq.co.ke/Kit/Details/170, and https://www.scribd.com/document/820324806/GRADE-9-KISWAHILI-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-KIS-MAZINGIRA-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"1.2.1 Kusoma kwa Ufahamu: Kifungu cha Simulizi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-KIS-Q14', 'grade-9', 'substrand-kiswahili-g9-sarufi-01', 'MATCHING',
  'Oanisha kila kihusishi upande wa kushoto na aina yake sahihi upande wa kulia.', 'Oanisha kila kihusishi upande wa kushoto na aina yake sahihi upande wa kulia.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"kando ya","rightId":"r1","rightText":"Kihusishi cha mahali (pembeni)"},{"id":"pair-2","leftId":"l2","leftText":"kabla ya","rightId":"r2","rightText":"Kihusishi cha wakati (muda uliotangulia)"},{"id":"pair-3","leftId":"l3","leftText":"chini ya","rightId":"r3","rightText":"Kihusishi cha mahali (upande wa chini)"},{"id":"pair-4","leftId":"l4","leftText":"hadi","rightId":"r4","rightText":"Kihusishi cha wakati (kikomo cha muda)"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Kando ya'' na ''chini ya'' hueleza mahali (wapi), ilhali ''kabla ya'' na ''hadi'' hueleza wakati na kikomo cha muda (lini).', '''Kando ya'' na ''chini ya'' hueleza mahali (wapi), ilhali ''kabla ya'' na ''hadi'' hueleza wakati na kikomo cha muda (lini).', 'Pima kila kihusishi kwa maswali mawili: ''wapi?'' au ''lini?''.', 'Pima kila kihusishi kwa maswali mawili: ''wapi?'' au ''lini?''.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 Kiswahili Curriculum Design (2024): https://teacherscentre.co.ke/wp-content/uploads/2025/05/Kiswahili-Grade-9.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-9/kiswahili, https://opiq.co.ke/Kit/Details/170, and https://www.scribd.com/document/820324806/GRADE-9-KISWAHILI-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-KIS-MAZINGIRA-BATCH-001","learning_area":"Kiswahili","strand":"1.4 Sarufi","sub_strand":"1.4.1 Vihusishi vya Mahali na vya Wakati","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-KIS-Q15', 'grade-9', 'substrand-kiswahili-g9-uandishi-02', 'ORDERING',
  'Panga hatua hizi nne kwa MTIRIRIKO BORA wa kutoa hoja ya heshima katika mjadala wa Gredi ya 9.', 'Panga hatua hizi nne kwa MTIRIRIKO BORA wa kutoa hoja ya heshima katika mjadala wa Gredi ya 9.', NULL, NULL,
  'HARD', '[{"id":"S1","text":"Msalimie mwenyekiti na washiriki wa mjadala kwa adabu."},{"id":"S2","text":"Rejelea kwa heshima hoja ya msemaji aliyetangulia."},{"id":"S3","text":"Wasilisha hoja yako kuu pamoja na ushahidi wa kweli."},{"id":"S4","text":"Hitimisha msimamo wako kwa ufupi ndani ya muda uliopangwa."}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["S1","S2","S3","S4"]'::jsonb, '[]'::jsonb, NULL,
  'Hotuba bora ya mjadala huanza na salamu kwa mwenyekiti, hurejelea hoja iliyotangulia, hutoa ushahidi thabiti, na kumaliza kwa hitimisho fupi.', 'Hotuba bora ya mjadala huanza na salamu kwa mwenyekiti, hurejelea hoja iliyotangulia, hutoa ushahidi thabiti, na kumaliza kwa hitimisho fupi.', 'Anza na salamu za ufunguzi na umalizie kwa hitimisho la msimamo wako.', 'Anza na salamu za ufunguzi na umalizie kwa hitimisho la msimamo wako.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 Kiswahili Curriculum Design (2024): https://teacherscentre.co.ke/wp-content/uploads/2025/05/Kiswahili-Grade-9.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-9/kiswahili, https://opiq.co.ke/Kit/Details/170, and https://www.scribd.com/document/820324806/GRADE-9-KISWAHILI-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-KIS-MAZINGIRA-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"1.1.1 Kusikiliza na Kujibu: Mjadala","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;