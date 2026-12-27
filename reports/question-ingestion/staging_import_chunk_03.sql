-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 3 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-ENG-Q01', 'grade-5', 'substrand-g5-eng-u3', 'MULTIPLE_CHOICE',
  'What does the simile ''as busy as a bee'' mean in the sentence: ''The Grade 5 learners were as busy as bees preparing the hall''?', 'Tashbihi ''as busy as a bee'' inamaanisha nini katika sentensi: ''The Grade 5 learners were as busy as bees preparing the hall''?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Working very hard and actively"},{"id":"B","text":"Buzzing loudly while sleeping"},{"id":"C","text":"Refusing to help classmates"},{"id":"D","text":"Making honey in the classroom"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Bees work constantly gathering nectar, so the simile ''as busy as a bee'' describes someone working energetically and without wasting time.', 'Nyuki hufanya kazi bila kuchoka kutafuta nekta, hivyo tashbihi ''as busy as a bee'' humaanisha kufanya kazi kwa bidii na nguvu nyingi.', 'Think about how bees move around flowers all day long.', 'Fikiria jinsi nyuki wanavyozunguka maua kwa bidii mchana kutwa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with Grade 5 English design mirrors: https://www.scribd.com/document/659480802/Grade-5-Curriculum-Designs-English and https://mwalimufocus.co.ke/curriculum-designs/7017/grade-5-rationalized-english-curriculum-design/)', '{"track":"v2","batch_id":"JIF-G5-ENG-READING-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"Pronunciation and Vocabulary","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-ENG-Q02', 'grade-5', 'substrand-g5-eng-u3', 'MULTIPLE_CHOICE',
  'Which word names a basic right that protects children from rain, cold, and danger?', 'Ni neno lipi linalotaja haki ya msingi inayowalinda watoto dhidi ya mvua, baridi, na hatari?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Shelter"},{"id":"B","text":"Punishment"},{"id":"C","text":"Harm"},{"id":"D","text":"Violence"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Shelter means a safe home or roof that protects children from bad weather and danger — one of the core basic rights and needs of every child.', 'Shelter (makazi) ni nyumba au paa salama linalowalinda watoto dhidi ya hali mbaya ya hewa na hatari — mojawapo ya haki za msingi.', 'Choose the word that means a safe place to live and sleep.', 'Chagua neno linalomaanisha mahali salama pa kuishi na kulala.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with Grade 5 English design mirrors: https://www.scribd.com/document/659480802/Grade-5-Curriculum-Designs-English and https://mwalimufocus.co.ke/curriculum-designs/7017/grade-5-rationalized-english-curriculum-design/)', '{"track":"v2","batch_id":"JIF-G5-ENG-READING-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"Pronunciation and Vocabulary","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-ENG-Q03', 'grade-5', 'substrand-g5-eng-u5', 'MULTIPLE_CHOICE',
  'In reading comprehension, which term tells you WHERE and WHEN a story takes place?', 'Katika ufahamu wa kusoma, ni neno gani linalokuambia MAHALI na WAKATI hadithi inapotokea?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Setting"},{"id":"B","text":"Character"},{"id":"C","text":"Pronoun"},{"id":"D","text":"Adjective"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'The setting describes both the place and the time of a story (for example, Machakos on a Saturday morning).', 'Mandhari (setting) huelezea mahali na wakati wa hadithi (kwa mfano, Machakos Jumamosi asubuhi).', 'This story element answers the two questions ''Where?'' and ''When?''.', 'Kipengele hiki cha hadithi hujibu maswali mawili: ''Wapi?'' na ''Lini?''.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with Grade 5 English design mirrors: https://www.scribd.com/document/659480802/Grade-5-Curriculum-Designs-English and https://mwalimufocus.co.ke/curriculum-designs/7017/grade-5-rationalized-english-curriculum-design/)', '{"track":"v2","batch_id":"JIF-G5-ENG-READING-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"Intensive Reading: Reading Comprehension","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-ENG-Q04', 'grade-5', 'substrand-g5-eng-u1', 'MULTIPLE_CHOICE',
  'Complete the sentence: ''________ pencil in my hand has a sharp tip.''', 'Kamilisha sentensi: ''________ pencil in my hand has a sharp tip.''', NULL, NULL,
  'EASY', '[{"id":"A","text":"This"},{"id":"B","text":"These"},{"id":"C","text":"Those"},{"id":"D","text":"They"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Pencil'' is singular (one) and ''in my hand'' means it is near the speaker. The correct singular-near demonstrative determiner is ''This''.', '''Pencil'' ni umoja (moja) na ''in my hand'' inamaanisha iko karibu. Kibainishi sahihi cha umoja-karibu ni ''This''.', 'Check how many pencils there are (one) and where it is (right in your hand).', 'Angalia idadi ya penseli (moja) na mahali ilipo (mkononi mwako).',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with Grade 5 English design mirrors: https://www.scribd.com/document/659480802/Grade-5-Curriculum-Designs-English and https://mwalimufocus.co.ke/curriculum-designs/7017/grade-5-rationalized-english-curriculum-design/)', '{"track":"v2","batch_id":"JIF-G5-ENG-READING-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"Word Classes: Demonstrative Determiners","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-ENG-Q05', 'grade-5', 'substrand-g5-eng-u1', 'MULTIPLE_CHOICE',
  'Complete the sentence: ''Look at ________ tall acacia trees far across the valley.''', 'Kamilisha sentensi: ''Look at ________ tall acacia trees far across the valley.''', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"this"},{"id":"B","text":"that"},{"id":"C","text":"these"},{"id":"D","text":"those"}]'::jsonb, 'D', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Trees'' is plural (more than one) and ''far across the valley'' tells us they are far away, so ''those'' is the exact demonstrative determiner.', '''Trees'' ni wingi (zaidi ya mmoja) na ''far across the valley'' inaonyesha viko mbali, hivyo ''those'' ndilo jibu sahihi.', 'Is ''trees'' singular or plural? Are they near or far away?', 'Je, ''trees'' ni umoja au wingi? Je, iko karibu au mbali?',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with Grade 5 English design mirrors: https://www.scribd.com/document/659480802/Grade-5-Curriculum-Designs-English and https://mwalimufocus.co.ke/curriculum-designs/7017/grade-5-rationalized-english-curriculum-design/)', '{"track":"v2","batch_id":"JIF-G5-ENG-READING-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"Word Classes: Demonstrative Determiners","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-ENG-Q06', 'grade-5', 'substrand-g5-eng-u1', 'MULTIPLE_CHOICE',
  'Which sentence uses a demonstrative determiner INCORRECTLY?', 'Ni sentensi ipi inayotumia kibainishi (demonstrative determiner) VIBAYA?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"These mangoes in my basket are sweet."},{"id":"B","text":"That blue gate across the road is closed."},{"id":"C","text":"This books on my desk belong to the library."},{"id":"D","text":"Those birds flying over the hill are egrets."}]'::jsonb, 'C', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Books'' is a plural noun, so it cannot follow the singular determiner ''This''. The correct sentence is: ''These books on my desk belong to the library.''', '''Books'' ni nomino ya wingi, hivyo haiwezi kufuata ''This'' (umoja). Sentensi sahihi ni: ''These books on my desk belong to the library.''', 'Check each sentence to see where a singular word sits beside a plural noun.', 'Angalia sentensi ambayo neno la umoja limewekwa mbele ya nomino ya wingi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with Grade 5 English design mirrors: https://www.scribd.com/document/659480802/Grade-5-Curriculum-Designs-English and https://mwalimufocus.co.ke/curriculum-designs/7017/grade-5-rationalized-english-curriculum-design/)', '{"track":"v2","batch_id":"JIF-G5-ENG-READING-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"Word Classes: Demonstrative Determiners","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-ENG-Q07', 'grade-5', 'substrand-g5-eng-u5', 'SCENARIO',
  'According to the passage, why was Tom crying near the borehole?', 'Kulingana na kifungu, kwa nini Tom alikuwa akilia karibu na kisima?', 'Read the passage: On Saturday in Machakos, Wema found her young neighbour Tom crying near the borehole because he had missed school all week to herd goats. Wema walked him home and invited her aunt, a retired teacher, to speak kindly with Tom''s guardian. They created a fair timetable so Tom could attend school every weekday.', 'Soma kifungu: Jumamosi huko Machakos, Wema alimkuta jirani yake mdogo Tom akilia karibu na kisima kwa sababu alikosa shule wiki nzima akichunga mbuzi. Wema alimpeleka nyumbani na kumwalika shangazi yake, mwalimu mstaafu, kuzungumza na mlezi wa Tom. Waliweka ratiba ya haki ili Tom ahudhurie shule kila siku za wiki.',
  'MEDIUM', '[{"id":"A","text":"He had missed school all week to herd goats"},{"id":"B","text":"He lost his new bicycle at the market"},{"id":"C","text":"He wanted to move to another county"},{"id":"D","text":"He forgot his homework inside the bus"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'The passage states directly that Tom was crying because he had missed school all week to herd goats — a clear literal comprehension detail.', 'Kifungu kinasema wazi kuwa Tom alikuwa akilia kwa sababu alikosa shule wiki nzima akichunga mbuzi — maelezo halisi yaliyomo kwenye hadithi.', 'Re-read the very first sentence of the passage to find the exact reason.', 'Soma tena sentensi ya kwanza ya kifungu kupata sababu kamili.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with Grade 5 English design mirrors: https://www.scribd.com/document/659480802/Grade-5-Curriculum-Designs-English and https://mwalimufocus.co.ke/curriculum-designs/7017/grade-5-rationalized-english-curriculum-design/)', '{"track":"v2","batch_id":"JIF-G5-ENG-READING-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"Intensive Reading: Reading Comprehension","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-ENG-Q08', 'grade-5', 'substrand-g5-eng-u5', 'SCENARIO',
  'What can you INFER about Wema''s character from the passage?', 'Ni sifa gani unayoweza KUKISIA kumhusu Wema kutokana na kifungu hiki?', 'Read the passage: Even though Wema felt sad seeing Tom miss school, she stayed calm, listened carefully to his problem, and fetched a trusted adult instead of shouting at anyone. By Monday, Tom returned to class smiling proudly with his satchel.', 'Soma kifungu: Ingawa Wema alihuzunika kuona Tom akikosa shule, alitulia, akasikiliza tatizo lake kwa makini, na akamwita mtu mzima anayeaminika badala ya kupiga kelele. Kufikia Jumatatu, Tom alirejea darasani akitabasamu kwa furaha akiwa na mkoba wake.',
  'HARD', '[{"id":"A","text":"She is caring, respectful, and solves problems wisely"},{"id":"B","text":"She ignores her neighbours when they need help"},{"id":"C","text":"She prefers shouting instead of finding fair solutions"},{"id":"D","text":"She does not believe children belong in school"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Staying calm, listening carefully, and involving a trusted adult show that Wema is empathetic, respectful, and thoughtful in solving a child-rights problem.', 'Kutulia, kusikiliza kwa makini, na kumshirikisha mtu mzima anayeaminika kunaonyesha Wema ni mwenye huruma, heshima, na busara.', 'Look at HOW Wema acted (calm, listening, fetching a trusted adult) to judge her character.', 'Angalia JINSI Wema alivyotenda ili kutambua tabia yake.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with Grade 5 English design mirrors: https://www.scribd.com/document/659480802/Grade-5-Curriculum-Designs-English and https://mwalimufocus.co.ke/curriculum-designs/7017/grade-5-rationalized-english-curriculum-design/)', '{"track":"v2","batch_id":"JIF-G5-ENG-READING-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"Intensive Reading: Reading Comprehension","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-ENG-Q09', 'grade-5', 'substrand-g5-eng-u5', 'SCENARIO',
  'Which sentence best summarizes the MAIN IDEA of the passage?', 'Ni sentensi ipi inayofupisha vyema WAZO KUU la kifungu hiki?', 'Read the passage: During Jamhuri Day celebrations at Kisumu Stadium, citizens waved flags and sang the national anthem together. The scouts helped elderly guests find shaded seats, and local choirs performed songs celebrating unity, peace, and hard work.', 'Soma kifungu: Wakati wa sherehe za Siku ya Jamhuri katika Uwanja wa Kisumu, wananchi walipunga bendera na kuimba wimbo wa taifa pamoja. Skauti waliwasaidia wageni wazee kupata viti vyenye kivuli, na kwaya za mtaa ziliimba nyimbo za umoja, amani, na bidii.',
  'HARD', '[{"id":"A","text":"Citizens celebrated Jamhuri Day together through unity, respect, and service"},{"id":"B","text":"Only scouts were allowed to enter Kisumu Stadium"},{"id":"C","text":"The stadium ran out of shaded seats before noon"},{"id":"D","text":"Local choirs forgot the words of the national anthem"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Every detail — singing together, helping elderly guests, and songs about peace — supports the central idea of citizens celebrating Jamhuri Day in unity and respect.', 'Kila maelezo — kuimba pamoja, kusaidia wazee, na nyimbo za amani — yanaunga mkono wazo kuu la wananchi kusherehekea kwa umoja na heshima.', 'Pick the broad sentence that covers singing, helping guests, and unity together.', 'Chagua sentensi pana inayojumuisha kuimba, kusaidia wageni, na umoja kwa pamoja.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with Grade 5 English design mirrors: https://www.scribd.com/document/659480802/Grade-5-Curriculum-Designs-English and https://mwalimufocus.co.ke/curriculum-designs/7017/grade-5-rationalized-english-curriculum-design/)', '{"track":"v2","batch_id":"JIF-G5-ENG-READING-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"Intensive Reading: Reading Comprehension","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-ENG-Q10', 'grade-5', 'substrand-g5-eng-u3', 'FILL_BLANK',
  'Complete the well-known proverb: ''Actions speak louder than ________.''', 'Kamilisha methali hii maarufu ya Kiingereza: ''Actions speak louder than ________.''', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["words","Words","WORDS"]'::jsonb, 'Complete the well-known proverb: ''Actions speak louder than ________.''',
  'The proverb ''Actions speak louder than words'' teaches that what people actually do reveals more about their character than what they simply promise.', 'Methali ''Actions speak louder than words'' hufundisha kuwa matendo halisi huonyesha tabia ya mtu zaidi ya ahadi za maneno tu.', 'What do you speak aloud that can sometimes differ from what you do?', 'Unasema nini kwa sauti ambacho wakati mwingine hutofautiana na matendo yako?',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with Grade 5 English design mirrors: https://www.scribd.com/document/659480802/Grade-5-Curriculum-Designs-English and https://mwalimufocus.co.ke/curriculum-designs/7017/grade-5-rationalized-english-curriculum-design/)', '{"track":"v2","batch_id":"JIF-G5-ENG-READING-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"Pronunciation and Vocabulary","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-ENG-Q11', 'grade-5', 'substrand-g5-eng-u1', 'FILL_BLANK',
  'Fill in the correct plural-near demonstrative determiner: ''________ notebooks right here on my table belong to me.''', 'Jaza kibainishi sahihi cha wingi-karibu: ''________ notebooks right here on my table belong to me.''', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["These","these","THESE"]'::jsonb, 'Fill in the correct plural-near demonstrative determiner: ''________ notebooks right here on my table belong to me.''',
  '''Notebooks'' is plural and ''right here on my table'' tells us they are near the speaker, so the correct word is ''These''.', '''Notebooks'' ni wingi na ''right here on my table'' inaonyesha viko karibu na mzungumzaji, hivyo neno sahihi ni ''These''.', 'Choose the demonstrative word for MORE THAN ONE item that is NEAR you.', 'Chagua neno la Kiingereza linaloashiria vitu ZAIDI YA KIMOJA vilivyo KARIBU nawe.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with Grade 5 English design mirrors: https://www.scribd.com/document/659480802/Grade-5-Curriculum-Designs-English and https://mwalimufocus.co.ke/curriculum-designs/7017/grade-5-rationalized-english-curriculum-design/)', '{"track":"v2","batch_id":"JIF-G5-ENG-READING-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"Word Classes: Demonstrative Determiners","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-ENG-Q12', 'grade-5', 'substrand-g5-eng-u1', 'TRUE_FALSE',
  'True or False: The demonstrative determiner ''that'' is used for a singular noun that is far from the speaker.', 'Kweli au Si kweli: Kibainishi ''that'' hutumika kwa nomino ya umoja iliyo mbali na mzungumzaji.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'True. ''That'' points to one (singular) item located at a distance (far), while ''this'' points to one item nearby.', 'Kweli. ''That'' huashiria kitu kimoja (umoja) kilicho mbali, ilhali ''this'' huashiria kitu kimoja kilicho karibu.', 'Compare ''this cup here'' with ''that cup across the room''.', 'Linganisha ''this cup here'' na ''that cup across the room''.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with Grade 5 English design mirrors: https://www.scribd.com/document/659480802/Grade-5-Curriculum-Designs-English and https://mwalimufocus.co.ke/curriculum-designs/7017/grade-5-rationalized-english-curriculum-design/)', '{"track":"v2","batch_id":"JIF-G5-ENG-READING-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"Word Classes: Demonstrative Determiners","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-ENG-Q13', 'grade-5', 'substrand-g5-eng-u1', 'TRUE_FALSE',
  'True or False: The word ''this'' is pronounced the exact same way and means the same plural count as ''these''.', 'Kweli au Si kweli: Neno ''this'' hutamkwa sawasawa na lina maana ya wingi sawa na ''these''.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'False. ''This'' refers to ONE near item (short vowel), whereas ''these'' refers to TWO OR MORE near items (long vowel).', 'Si kweli. ''This'' inamaanisha kitu KIMOJA kilicho karibu (irabu fupi), ilhali ''these'' inamaanisha vitu VIWILI AU ZAIDI (irabu ndefu).', 'Check both the number of items and the vowel length of each word.', 'Angalia idadi ya vitu na urefu wa irabu ya kila neno.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with Grade 5 English design mirrors: https://www.scribd.com/document/659480802/Grade-5-Curriculum-Designs-English and https://mwalimufocus.co.ke/curriculum-designs/7017/grade-5-rationalized-english-curriculum-design/)', '{"track":"v2","batch_id":"JIF-G5-ENG-READING-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"Word Classes: Demonstrative Determiners","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-ENG-Q14', 'grade-5', 'substrand-g5-eng-u3', 'MATCHING',
  'Match each English expression on the left with its correct meaning on the right.', 'Oanisha kila msemo wa Kiingereza kushoto na maana yake sahihi kulia.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"In safe hands","rightId":"r1","rightText":"Well protected and cared for"},{"id":"pair-2","leftId":"l2","leftText":"As busy as a bee","rightId":"r2","rightText":"Working energetically without stopping"},{"id":"pair-3","leftId":"l3","leftText":"Care for","rightId":"r3","rightText":"Look after someone kindly"},{"id":"pair-4","leftId":"l4","leftText":"Duties","rightId":"r4","rightText":"Helpful tasks we are expected to do"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Recognizing idioms (in safe hands), similes (as busy as a bee), phrasal verbs (care for), and theme vocabulary (duties) strengthens comprehension and expression.', 'Kutambua nahau (in safe hands), tashbihi (as busy as a bee), vitenzi vyenye vihusishi (care for), na msamiati (duties) huimarisha ufahamu.', 'Pair each phrase with the plain-English meaning it represents.', 'Linganisha kila kirai na maana yake rahisi kwa Kiingereza.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with Grade 5 English design mirrors: https://www.scribd.com/document/659480802/Grade-5-Curriculum-Designs-English and https://mwalimufocus.co.ke/curriculum-designs/7017/grade-5-rationalized-english-curriculum-design/)', '{"track":"v2","batch_id":"JIF-G5-ENG-READING-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"Pronunciation and Vocabulary","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G5-ENG-Q15', 'grade-5', 'substrand-g5-eng-u5', 'ORDERING',
  'Arrange the events from Wema and Tom''s story in the correct order from first to last.', 'Panga matukio ya hadithi ya Wema na Tom kwa mpangilio sahihi kuanzia la kwanza hadi la mwisho.', NULL, NULL,
  'HARD', '[{"id":"ev_return","text":"Tom returned to school smiling proudly on Monday morning."},{"id":"ev_found","text":"Wema found Tom crying near the borehole on Saturday morning."},{"id":"ev_plan","text":"Wema''s aunt helped set a fair timetable for school and chores."},{"id":"ev_walk","text":"Wema walked Tom home and invited her aunt to help."}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["ev_found","ev_walk","ev_plan","ev_return"]'::jsonb, '[]'::jsonb, NULL,
  'The story flows naturally: Wema finds Tom → walks him home and gets her aunt → they make a fair timetable → Tom returns smiling on Monday.', 'Hadithi inaendelea hivi: Wema anamkuta Tom → anampeleka nyumbani na kumwita shangazi → wanaweka ratiba ya haki → Tom anarudi shuleni Jumatatu.', 'Start with Saturday morning near the borehole and end with Monday at the school gate.', 'Anza na Jumamosi asubuhi karibu na kisima na maliza na Jumatatu langoni pa shule.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/ (cross-checked with Grade 5 English design mirrors: https://www.scribd.com/document/659480802/Grade-5-Curriculum-Designs-English and https://mwalimufocus.co.ke/curriculum-designs/7017/grade-5-rationalized-english-curriculum-design/)', '{"track":"v2","batch_id":"JIF-G5-ENG-READING-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"Intensive Reading: Reading Comprehension","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;