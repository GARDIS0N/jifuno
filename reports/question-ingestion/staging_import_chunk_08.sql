-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 8 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-KIS-Q01', 'grade-7', 'substrand-kiswahili-g7-uandishi-01', 'MULTIPLE_CHOICE',
  'Ni tabia ipi inayoonyesha USIKILIZAJI BORA wakati mwalimu anatoa maelezo kuhusu usafi wa kibinafsi?', 'Ni tabia ipi inayoonyesha USIKILIZAJI BORA wakati mwalimu anatoa maelezo kuhusu usafi wa kibinafsi?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Kuketi wima na kumwangalia mwalimu bila kumkatiza"},{"id":"B","text":"Kuendelea kupiga soga na rafiki yako"},{"id":"C","text":"Kumkatiza mwalimu katikati ya sentensi"},{"id":"D","text":"Kufunika masikio wakati wa somo"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kuketi wima na kumwangalia mzungumzaji bila kumkatiza kunaonyesha heshima, umakini, na utayari wa kuelewa ujumbe mkuu wa mazungumzo.', 'Kuketi wima na kumwangalia mzungumzaji bila kumkatiza kunaonyesha heshima, umakini, na utayari wa kuelewa ujumbe mkuu wa mazungumzo.', 'Chagua kitendo kinachoonyesha heshima na umakini kwa mzungumzaji.', 'Chagua kitendo kinachoonyesha heshima na umakini kwa mzungumzaji.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Junior School Designs Index: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (cross-checked with Grade 7 Kiswahili 2024 Rationalized mirrors: https://teachersupdates.co.ke/curriculum-designs/grade-7/kiswahili, https://www.scribd.com/document/820575913/GRADE-7-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/lesson-notes/16852/grade-7-kiswahili-strand-10-usafi-wa-kibinafsi-complete-notes/, and https://elimu254.co.ke/catalog/grade-7-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G7-KIS-USAFI-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"1.1.1 Kusikiliza na Kujibu Mazungumzo","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-KIS-Q02', 'grade-7', 'substrand-kiswahili-g7-uandishi-01', 'MULTIPLE_CHOICE',
  'Iwapo hukuelewa vizuri hatua ya kusafisha mswaki iliyotajwa kwenye mazungumzo, unapaswa kufanya nini?', 'Iwapo hukuelewa vizuri hatua ya kusafisha mswaki iliyotajwa kwenye mazungumzo, unapaswa kufanya nini?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Kubuni jibu lako mwenyewe kimyakimya"},{"id":"B","text":"Kuomba ufafanuzi kwa adabu baada ya mzungumzaji kumaliza"},{"id":"C","text":"Kumpigia kelele mzungumzaji"},{"id":"D","text":"Kutoka nje ya darasa mara moja"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kuomba ufafanuzi kwa adabu baada ya mzungumzaji kumaliza kunakusaidia kupata ujumbe sahihi huku ukiheshimu zamu ya mazungumzo.', 'Kuomba ufafanuzi kwa adabu baada ya mzungumzaji kumaliza kunakusaidia kupata ujumbe sahihi huku ukiheshimu zamu ya mazungumzo.', 'Fikiria njia ya heshima ya kujua ukweli pale ambapo hukusikia vizuri.', 'Fikiria njia ya heshima ya kujua ukweli pale ambapo hukusikia vizuri.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Junior School Designs Index: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (cross-checked with Grade 7 Kiswahili 2024 Rationalized mirrors: https://teachersupdates.co.ke/curriculum-designs/grade-7/kiswahili, https://www.scribd.com/document/820575913/GRADE-7-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/lesson-notes/16852/grade-7-kiswahili-strand-10-usafi-wa-kibinafsi-complete-notes/, and https://elimu254.co.ke/catalog/grade-7-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G7-KIS-USAFI-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"1.1.1 Kusikiliza na Kujibu Mazungumzo","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-KIS-Q03', 'grade-7', 'substrand-kiswahili-g7-ufahamu-fasihi-01', 'MULTIPLE_CHOICE',
  'Katika kusoma kwa ufahamu, neno ''muktadha'' linamaanisha nini?', 'Katika kusoma kwa ufahamu, neno ''muktadha'' linamaanisha nini?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Rangi ya jalada la kitabu"},{"id":"B","text":"Maneno au hali inayozunguka neno geni ili kusaidia kulielewa"},{"id":"C","text":"Idadi ya kurasa zote za daftari"},{"id":"D","text":"Jina la mchapishaji pekee"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Muktadha ni maneno au sentensi zinazozunguka neno geni ambazo humsaidia msomaji kutabiri maana yake sahihi bila haraka ya kamusi.', 'Muktadha ni maneno au sentensi zinazozunguka neno geni ambazo humsaidia msomaji kutabiri maana yake sahihi bila haraka ya kamusi.', 'Angalia kile kinachokusaidia kuelewa neno jipya ndani ya sentensi.', 'Angalia kile kinachokusaidia kuelewa neno jipya ndani ya sentensi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Junior School Designs Index: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (cross-checked with Grade 7 Kiswahili 2024 Rationalized mirrors: https://teachersupdates.co.ke/curriculum-designs/grade-7/kiswahili, https://www.scribd.com/document/820575913/GRADE-7-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/lesson-notes/16852/grade-7-kiswahili-strand-10-usafi-wa-kibinafsi-complete-notes/, and https://elimu254.co.ke/catalog/grade-7-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G7-KIS-USAFI-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"1.2.1 Kusoma kwa Ufahamu: Kifungu cha Simulizi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-KIS-Q04', 'grade-7', 'substrand-kiswahili-g7-sarufi-01', 'MULTIPLE_CHOICE',
  'Ni neno lipi kati ya yafuatayo ni NOMINO YA PEKEE?', 'Ni neno lipi kati ya yafuatayo ni NOMINO YA PEKEE?', NULL, NULL,
  'EASY', '[{"id":"A","text":"sabuni"},{"id":"B","text":"mswaki"},{"id":"C","text":"Eldoret"},{"id":"D","text":"taulo"}]'::jsonb, 'C', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Eldoret'' ni jina maalum la mji, kwa hivyo ni nomino ya pekee ambayo daima huanza kwa herufi kubwa katika uandishi wa Kiswahili.', '''Eldoret'' ni jina maalum la mji, kwa hivyo ni nomino ya pekee ambayo daima huanza kwa herufi kubwa katika uandishi wa Kiswahili.', 'Nomino ya pekee hutaja jina maalum na huanza kwa herufi kubwa.', 'Nomino ya pekee hutaja jina maalum na huanza kwa herufi kubwa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Junior School Designs Index: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (cross-checked with Grade 7 Kiswahili 2024 Rationalized mirrors: https://teachersupdates.co.ke/curriculum-designs/grade-7/kiswahili, https://www.scribd.com/document/820575913/GRADE-7-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/lesson-notes/16852/grade-7-kiswahili-strand-10-usafi-wa-kibinafsi-complete-notes/, and https://elimu254.co.ke/catalog/grade-7-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G7-KIS-USAFI-BATCH-001","learning_area":"Kiswahili","strand":"1.3 Sarufi","sub_strand":"1.3.1 Aina za Nomino: Za Pekee, Za Kawaida na Za Makundi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-KIS-Q05', 'grade-7', 'substrand-kiswahili-g7-sarufi-01', 'MULTIPLE_CHOICE',
  'Ni chaguo lipi lenye NOMINO YA MAKUNDI?', 'Ni chaguo lipi lenye NOMINO YA MAKUNDI?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"umati wa wanunuzi"},{"id":"B","text":"kitambaa safi"},{"id":"C","text":"siku ya Jumapili"},{"id":"D","text":"maji ya kunywa"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Umati wa wanunuzi'' hutaja mkusanyiko wa watu wengi pamoja, hivyo ni nomino ya makundi. Chaguo zingine ni za kawaida au za pekee.', '''Umati wa wanunuzi'' hutaja mkusanyiko wa watu wengi pamoja, hivyo ni nomino ya makundi. Chaguo zingine ni za kawaida au za pekee.', 'Tafuta neno linalotaja mkusanyiko wa watu au vitu pamoja.', 'Tafuta neno linalotaja mkusanyiko wa watu au vitu pamoja.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Junior School Designs Index: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (cross-checked with Grade 7 Kiswahili 2024 Rationalized mirrors: https://teachersupdates.co.ke/curriculum-designs/grade-7/kiswahili, https://www.scribd.com/document/820575913/GRADE-7-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/lesson-notes/16852/grade-7-kiswahili-strand-10-usafi-wa-kibinafsi-complete-notes/, and https://elimu254.co.ke/catalog/grade-7-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G7-KIS-USAFI-BATCH-001","learning_area":"Kiswahili","strand":"1.3 Sarufi","sub_strand":"1.3.1 Aina za Nomino: Za Pekee, Za Kawaida na Za Makundi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-KIS-Q06', 'grade-7', 'substrand-kiswahili-g7-uandishi-01', 'MULTIPLE_CHOICE',
  'Kwa nini msikilizaji hupendekezwa kurudia wazo kuu kwa ufupi baada ya maelezo muhimu?', 'Kwa nini msikilizaji hupendekezwa kurudia wazo kuu kwa ufupi baada ya maelezo muhimu?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"Ili kuthibitisha kuwa ameuelewa ujumbe kwa usahihi"},{"id":"B","text":"Ili kupoteza muda wa darasa"},{"id":"C","text":"Ili kumzuia mzungumzaji asiendelee"},{"id":"D","text":"Ili kubadilisha mada ya mazungumzo"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kurudia wazo kuu kwa ufupi humhakikishia mzungumzaji na msikilizaji kuwa maelekezo muhimu yamepokelewa na kueleweka bila upotoshaji.', 'Kurudia wazo kuu kwa ufupi humhakikishia mzungumzaji na msikilizaji kuwa maelekezo muhimu yamepokelewa na kueleweka bila upotoshaji.', 'Fikiria jinsi unavyothibitisha kuwa hujapoteza ujumbe muhimu.', 'Fikiria jinsi unavyothibitisha kuwa hujapoteza ujumbe muhimu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Junior School Designs Index: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (cross-checked with Grade 7 Kiswahili 2024 Rationalized mirrors: https://teachersupdates.co.ke/curriculum-designs/grade-7/kiswahili, https://www.scribd.com/document/820575913/GRADE-7-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/lesson-notes/16852/grade-7-kiswahili-strand-10-usafi-wa-kibinafsi-complete-notes/, and https://elimu254.co.ke/catalog/grade-7-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G7-KIS-USAFI-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"1.1.1 Kusikiliza na Kujibu Mazungumzo","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-KIS-Q07', 'grade-7', 'substrand-kiswahili-g7-ufahamu-fasihi-01', 'SCENARIO',
  'Kulingana na kifungu hiki cha ufahamu, ni nini kilichomsaidia Amina kuepuka magonjwa ya tumbo?', 'Kulingana na kifungu hiki cha ufahamu, ni nini kilichomsaidia Amina kuepuka magonjwa ya tumbo?', 'Amina aliishi na bibi yake katika kijiji cha Murang''a. Kila asubuhi kabla ya kwenda shuleni, alioga kwa maji safi, akapiga mswaki wake, akachana nywele zake, na kuvaa sare safi iliyopigwa pasi. Pia alihakikisha amenawa mikono kwa sabuni kabla ya kifungua kinywa. Kutokana na tabia hiyo njema, hakuwahi kuugua magonjwa ya tumbo wala kukosa vipindi darasani.', 'Amina aliishi na bibi yake katika kijiji cha Murang''a. Kila asubuhi kabla ya kwenda shuleni, alioga kwa maji safi, akapiga mswaki wake, akachana nywele zake, na kuvaa sare safi iliyopigwa pasi. Pia alihakikisha amenawa mikono kwa sabuni kabla ya kifungua kinywa. Kutokana na tabia hiyo njema, hakuwahi kuugua magonjwa ya tumbo wala kukosa vipindi darasani.',
  'MEDIUM', '[{"id":"A","text":"Tabia yake ya kudumisha usafi wa kibinafsi na kunawa mikono kwa sabuni"},{"id":"B","text":"Kukosa kwenda shuleni siku za mvua"},{"id":"C","text":"Kula chakula bila kunawa mikono"},{"id":"D","text":"Kucheza mpira mchana kutwa"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kifungu kinaeleza wazi kuwa usafi wa kila siku—kuoga, kupiga mswaki, na kunawa mikono kwa sabuni kabla ya kula—kulimlinda Amina dhidi ya magonjwa.', 'Kifungu kinaeleza wazi kuwa usafi wa kila siku—kuoga, kupiga mswaki, na kunawa mikono kwa sabuni kabla ya kula—kulimlinda Amina dhidi ya magonjwa.', 'Soma sentensi mbili za mwisho za kifungu kutafuta sababu ya afya njema.', 'Soma sentensi mbili za mwisho za kifungu kutafuta sababu ya afya njema.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Junior School Designs Index: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (cross-checked with Grade 7 Kiswahili 2024 Rationalized mirrors: https://teachersupdates.co.ke/curriculum-designs/grade-7/kiswahili, https://www.scribd.com/document/820575913/GRADE-7-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/lesson-notes/16852/grade-7-kiswahili-strand-10-usafi-wa-kibinafsi-complete-notes/, and https://elimu254.co.ke/catalog/grade-7-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G7-KIS-USAFI-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"1.2.1 Kusoma kwa Ufahamu: Kifungu cha Simulizi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-KIS-Q08', 'grade-7', 'substrand-kiswahili-g7-ufahamu-fasihi-01', 'SCENARIO',
  'Ni hitimisho lipi BORA zaidi linalotokana na kifungu hiki?', 'Ni hitimisho lipi BORA zaidi linalotokana na kifungu hiki?', 'Katika msimu wa mvua, wanafunzi wa Shule ya Kericho waligundua kuwa matope na takataka zilisababisha madimbwi karibu na darasa lao. Badala ya kulalamika tu, kiongozi wao Zawadi aliwakusanya wenzake wakachimba mifereji midogo, wakazoa taka zote, na wakapanda miti midogo kando ya uwanja. Baada ya siku chache, mazingira yalikuwa safi na nzi walipungua kabisa.', 'Katika msimu wa mvua, wanafunzi wa Shule ya Kericho waligundua kuwa matope na takataka zilisababisha madimbwi karibu na darasa lao. Badala ya kulalamika tu, kiongozi wao Zawadi aliwakusanya wenzake wakachimba mifereji midogo, wakazoa taka zote, na wakapanda miti midogo kando ya uwanja. Baada ya siku chache, mazingira yalikuwa safi na nzi walipungua kabisa.',
  'HARD', '[{"id":"A","text":"Ushirikiano na uwajibikaji huweza kutatua matatizo ya usafi wa mazingira"},{"id":"B","text":"Kulalamika pekee kunamaliza madimbwi na taka haraka"},{"id":"C","text":"Mvua husababisha nzi kupotea bila kazi yoyote"},{"id":"D","text":"Wanafunzi hawapaswi kushiriki katika usafi wa shule"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kifungu kinaonyesha kuwa Zawadi na wenzake walishirikiana kuchimba mifereji na kuzoa taka, jambo lililoboresha usafi na kupunguza nzi.', 'Kifungu kinaonyesha kuwa Zawadi na wenzake walishirikiana kuchimba mifereji na kuzoa taka, jambo lililoboresha usafi na kupunguza nzi.', 'Angalia tofauti kati ya kulalamika tu na kuchukua hatua ya pamoja.', 'Angalia tofauti kati ya kulalamika tu na kuchukua hatua ya pamoja.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Junior School Designs Index: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (cross-checked with Grade 7 Kiswahili 2024 Rationalized mirrors: https://teachersupdates.co.ke/curriculum-designs/grade-7/kiswahili, https://www.scribd.com/document/820575913/GRADE-7-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/lesson-notes/16852/grade-7-kiswahili-strand-10-usafi-wa-kibinafsi-complete-notes/, and https://elimu254.co.ke/catalog/grade-7-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G7-KIS-USAFI-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"1.2.1 Kusoma kwa Ufahamu: Kifungu cha Simulizi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-KIS-Q09', 'grade-7', 'substrand-kiswahili-g7-ufahamu-fasihi-01', 'SCENARIO',
  'Kulingana na muktadha wa kifungu, neno ''nadhifu'' lina maana gani?', 'Kulingana na muktadha wa kifungu, neno ''nadhifu'' lina maana gani?', 'Soma sentensi hii kutoka katika ufahamu: ''Kila mwanafunzi alibeba leso safi mfukoni ili aweze kufutia pua na uso bila kuchafua mikono yake.'' Mpaka jioni, madarasa yote yalibaki nadhifu na wanafunzi walijisikia huru na wenye furaha.', 'Soma sentensi hii kutoka katika ufahamu: ''Kila mwanafunzi alibeba leso safi mfukoni ili aweze kufutia pua na uso bila kuchafua mikono yake.'' Mpaka jioni, madarasa yote yalibaki nadhifu na wanafunzi walijisikia huru na wenye furaha.',
  'HARD', '[{"id":"A","text":"Safi na yenye mpangilio mzuri"},{"id":"B","text":"Yenye vumbi na fujo nyingi"},{"id":"C","text":"Ndogo na yenye giza"},{"id":"D","text":"Yenye kelele kubwa"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kwa kuwa wanafunzi walitumia leso safi na kujisikia furaha, muktadha unaonyesha wazi kuwa ''nadhifu'' linamaanisha safi na yenye mpangilio mzuri.', 'Kwa kuwa wanafunzi walitumia leso safi na kujisikia furaha, muktadha unaonyesha wazi kuwa ''nadhifu'' linamaanisha safi na yenye mpangilio mzuri.', 'Unganisha neno ''nadhifu'' na leso safi pamoja na furaha ya wanafunzi.', 'Unganisha neno ''nadhifu'' na leso safi pamoja na furaha ya wanafunzi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Junior School Designs Index: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (cross-checked with Grade 7 Kiswahili 2024 Rationalized mirrors: https://teachersupdates.co.ke/curriculum-designs/grade-7/kiswahili, https://www.scribd.com/document/820575913/GRADE-7-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/lesson-notes/16852/grade-7-kiswahili-strand-10-usafi-wa-kibinafsi-complete-notes/, and https://elimu254.co.ke/catalog/grade-7-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G7-KIS-USAFI-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"1.2.1 Kusoma kwa Ufahamu: Kifungu cha Simulizi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-KIS-Q10', 'grade-7', 'substrand-kiswahili-g7-sarufi-01', 'FILL_BLANK',
  'Kamilisha nomino hii ya makundi kwa neno moja sahihi: ''_____ la wanafunzi lilifagia uwanja wa shule.''', 'Kamilisha nomino hii ya makundi kwa neno moja sahihi: ''_____ la wanafunzi lilifagia uwanja wa shule.''', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["Kundi","kundi"]'::jsonb, 'Kamilisha nomino hii ya makundi kwa neno moja sahihi: ''_____ la wanafunzi lilifagia uwanja wa shule.''',
  '''Kundi la wanafunzi'' ni nomino ya makundi inayotaja mkusanyiko wa wanafunzi wanaofanya kazi pamoja kwa ushirikiano.', '''Kundi la wanafunzi'' ni nomino ya makundi inayotaja mkusanyiko wa wanafunzi wanaofanya kazi pamoja kwa ushirikiano.', 'Fikiria neno la makundi linalotumiwa na ngeli ya LI-YA (''___ la wanafunzi'').', 'Fikiria neno la makundi linalotumiwa na ngeli ya LI-YA (''___ la wanafunzi'').',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Junior School Designs Index: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (cross-checked with Grade 7 Kiswahili 2024 Rationalized mirrors: https://teachersupdates.co.ke/curriculum-designs/grade-7/kiswahili, https://www.scribd.com/document/820575913/GRADE-7-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/lesson-notes/16852/grade-7-kiswahili-strand-10-usafi-wa-kibinafsi-complete-notes/, and https://elimu254.co.ke/catalog/grade-7-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G7-KIS-USAFI-BATCH-001","learning_area":"Kiswahili","strand":"1.3 Sarufi","sub_strand":"1.3.1 Aina za Nomino: Za Pekee, Za Kawaida na Za Makundi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-KIS-Q11', 'grade-7', 'substrand-kiswahili-g7-sarufi-01', 'FILL_BLANK',
  'Nomino zinazotaja majina maalum ya watu, miji, siku na miezi na huanza kwa herufi kubwa huitwa nomino za _____.', 'Nomino zinazotaja majina maalum ya watu, miji, siku na miezi na huanza kwa herufi kubwa huitwa nomino za _____.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["pekee","Pekee"]'::jsonb, 'Nomino zinazotaja majina maalum ya watu, miji, siku na miezi na huanza kwa herufi kubwa huitwa nomino za _____.',
  'Nomino za pekee hutaja majina maalum (kama Nairobi, Ijumaa, Amina) na daima huandikwa zikianza kwa herufi kubwa.', 'Nomino za pekee hutaja majina maalum (kama Nairobi, Ijumaa, Amina) na daima huandikwa zikianza kwa herufi kubwa.', 'Chagua neno linalomaanisha ''maalum'' kati ya pekee, kawaida, na makundi.', 'Chagua neno linalomaanisha ''maalum'' kati ya pekee, kawaida, na makundi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Junior School Designs Index: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (cross-checked with Grade 7 Kiswahili 2024 Rationalized mirrors: https://teachersupdates.co.ke/curriculum-designs/grade-7/kiswahili, https://www.scribd.com/document/820575913/GRADE-7-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/lesson-notes/16852/grade-7-kiswahili-strand-10-usafi-wa-kibinafsi-complete-notes/, and https://elimu254.co.ke/catalog/grade-7-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G7-KIS-USAFI-BATCH-001","learning_area":"Kiswahili","strand":"1.3 Sarufi","sub_strand":"1.3.1 Aina za Nomino: Za Pekee, Za Kawaida na Za Makundi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-KIS-Q12', 'grade-7', 'substrand-kiswahili-g7-uandishi-01', 'TRUE_FALSE',
  'Kweli au Si Kweli: Ni adabu njema kumwacha mzungumzaji amalize kauli yake kabla ya kutoa maoni yako.', 'Kweli au Si Kweli: Ni adabu njema kumwacha mzungumzaji amalize kauli yake kabla ya kutoa maoni yako.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kumwacha mzungumzaji amalize kauli yake huonyesha heshima ya mabadilishano ya zamu na hufanya mazungumzo yaeleweke vizuri.', 'Kumwacha mzungumzaji amalize kauli yake huonyesha heshima ya mabadilishano ya zamu na hufanya mazungumzo yaeleweke vizuri.', 'Kumbuka kanuni kuu ya kuheshimu zamu katika mazungumzo.', 'Kumbuka kanuni kuu ya kuheshimu zamu katika mazungumzo.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Junior School Designs Index: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (cross-checked with Grade 7 Kiswahili 2024 Rationalized mirrors: https://teachersupdates.co.ke/curriculum-designs/grade-7/kiswahili, https://www.scribd.com/document/820575913/GRADE-7-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/lesson-notes/16852/grade-7-kiswahili-strand-10-usafi-wa-kibinafsi-complete-notes/, and https://elimu254.co.ke/catalog/grade-7-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G7-KIS-USAFI-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"1.1.1 Kusikiliza na Kujibu Mazungumzo","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-KIS-Q13', 'grade-7', 'substrand-kiswahili-g7-ufahamu-fasihi-01', 'TRUE_FALSE',
  'Kweli au Si Kweli: Katika mtihani wa ufahamu, msomaji anapaswa kujibu maswali kwa kubahatisha bila kutegemea kifungu alichosoma.', 'Kweli au Si Kweli: Katika mtihani wa ufahamu, msomaji anapaswa kujibu maswali kwa kubahatisha bila kutegemea kifungu alichosoma.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Majibu yote ya ufahamu yanapaswa kutokana na ushahidi au muktadha uliomo ndani ya kifungu, si kubahatisha bila ushahidi.', 'Majibu yote ya ufahamu yanapaswa kutokana na ushahidi au muktadha uliomo ndani ya kifungu, si kubahatisha bila ushahidi.', 'Jiulize chanzo cha majibu sahihi katika somo la ufahamu ni kipi.', 'Jiulize chanzo cha majibu sahihi katika somo la ufahamu ni kipi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Junior School Designs Index: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (cross-checked with Grade 7 Kiswahili 2024 Rationalized mirrors: https://teachersupdates.co.ke/curriculum-designs/grade-7/kiswahili, https://www.scribd.com/document/820575913/GRADE-7-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/lesson-notes/16852/grade-7-kiswahili-strand-10-usafi-wa-kibinafsi-complete-notes/, and https://elimu254.co.ke/catalog/grade-7-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G7-KIS-USAFI-BATCH-001","learning_area":"Kiswahili","strand":"1.2 Kusoma","sub_strand":"1.2.1 Kusoma kwa Ufahamu: Kifungu cha Simulizi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-KIS-Q14', 'grade-7', 'substrand-kiswahili-g7-sarufi-01', 'MATCHING',
  'Oanisha kila mfano wa nomino upande wa kushoto na aina yake sahihi upande wa kulia.', 'Oanisha kila mfano wa nomino upande wa kushoto na aina yake sahihi upande wa kulia.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"Mombasa","rightId":"r1","rightText":"Nomino ya pekee (jina maalum la mji)"},{"id":"pair-2","leftId":"l2","leftText":"kikosi cha wahudumu","rightId":"r2","rightText":"Nomino ya makundi (mkusanyiko)"},{"id":"pair-3","leftId":"l3","leftText":"sabuni","rightId":"r3","rightText":"Nomino ya kawaida (kitu cha jumla)"},{"id":"pair-4","leftId":"l4","leftText":"Jumamosi","rightId":"r4","rightText":"Nomino ya pekee (jina maalum la siku)"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Mombasa'' na ''Jumamosi'' ni nomino za pekee (herufi kubwa), ''kikosi cha wahudumu'' ni ya makundi, na ''sabuni'' ni nomino ya kawaida.', '''Mombasa'' na ''Jumamosi'' ni nomino za pekee (herufi kubwa), ''kikosi cha wahudumu'' ni ya makundi, na ''sabuni'' ni nomino ya kawaida.', 'Tambua kwanza maneno yenye herufi kubwa na lile linalotaja mkusanyiko.', 'Tambua kwanza maneno yenye herufi kubwa na lile linalotaja mkusanyiko.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Junior School Designs Index: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (cross-checked with Grade 7 Kiswahili 2024 Rationalized mirrors: https://teachersupdates.co.ke/curriculum-designs/grade-7/kiswahili, https://www.scribd.com/document/820575913/GRADE-7-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/lesson-notes/16852/grade-7-kiswahili-strand-10-usafi-wa-kibinafsi-complete-notes/, and https://elimu254.co.ke/catalog/grade-7-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G7-KIS-USAFI-BATCH-001","learning_area":"Kiswahili","strand":"1.3 Sarufi","sub_strand":"1.3.1 Aina za Nomino: Za Pekee, Za Kawaida na Za Makundi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-KIS-Q15', 'grade-7', 'substrand-kiswahili-g7-uandishi-01', 'ORDERING',
  'Panga hatua hizi nne kwa MTIRIRIKO BORA wa kusikiliza na kujibu mazungumzo kwa heshima.', 'Panga hatua hizi nne kwa MTIRIRIKO BORA wa kusikiliza na kujibu mazungumzo kwa heshima.', NULL, NULL,
  'HARD', '[{"id":"S1","text":"Punguza kelele na elekeza fikira zako zote kwa mzungumzaji."},{"id":"S2","text":"Msikilize hadi amalize kauli yake bila kumkatiza."},{"id":"S3","text":"Omba ufafanuzi kwa adabu iwapo kuna jambo lisiloeleweka."},{"id":"S4","text":"Jibu kwa uwazi na urudie ujumbe mkuu kwa ufupi kuthibitisha uelewa."}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["S1","S2","S3","S4"]'::jsonb, '[]'::jsonb, NULL,
  'Usikilizaji bora huanza na kuondoa vikwazo, kumwacha mzungumzaji amalize, kuomba ufafanuzi kwa adabu, na kumalizia kwa kujibu na kuthibitisha uelewa.', 'Usikilizaji bora huanza na kuondoa vikwazo, kumwacha mzungumzaji amalize, kuomba ufafanuzi kwa adabu, na kumalizia kwa kujibu na kuthibitisha uelewa.', 'Anza na kujiandaa kusikiliza na umalizie kwa kutoa jibu lako sahihi.', 'Anza na kujiandaa kusikiliza na umalizie kwa kutoa jibu lako sahihi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD Junior School Designs Index: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (cross-checked with Grade 7 Kiswahili 2024 Rationalized mirrors: https://teachersupdates.co.ke/curriculum-designs/grade-7/kiswahili, https://www.scribd.com/document/820575913/GRADE-7-KISWAHILI-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/lesson-notes/16852/grade-7-kiswahili-strand-10-usafi-wa-kibinafsi-complete-notes/, and https://elimu254.co.ke/catalog/grade-7-kiswahili-notes-terms-1-2-and-3)', '{"track":"v2","batch_id":"JIF-G7-KIS-USAFI-BATCH-001","learning_area":"Kiswahili","strand":"1.1 Kusikiliza na Kuzungumza","sub_strand":"1.1.1 Kusikiliza na Kujibu Mazungumzo","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;