-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 16 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ENG-Q01', 'grade-9', 'substrand-english-g9-writing-communication-01', 'MULTIPLE_CHOICE',
  'Which phrase is a polite EUPHEMISM for ''died''?', 'Ni usemi upi ulio TASFIDA (euphemism) ya heshima badala ya kusema ''alikufa''?', NULL, NULL,
  'EASY', '[{"id":"A","text":"passed away"},{"id":"B","text":"ran quickly"},{"id":"C","text":"spoke loudly"},{"id":"D","text":"arrived early"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Passed away'' is a gentle euphemism used instead of the blunt word ''died'' to show kindness, sympathy, and respect to grieving family and friends.', '''Passed away'' (alifariki au aliaga dunia) ni tasfida ya upole inayotumika kuonyesha huruma, heshima, na faraja kwa familia yenye msiba.', 'Choose the phrase people commonly use gently during funerals or condolences.', 'Chagua usemi laini unaotumiwa kwa heshima wakati wa kutoa pole.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820324281/GRADE-9-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://www.scribd.com/document/812620722/English-Grade-9, https://mwalimufocus.co.ke/curriculum-designs/7056/grade-9-rationalized-english-curriculum-design/, https://opiq.co.ke/Kit/Details/167, and https://ifixafrika.co.ke/library/grade-9/english/)', '{"track":"v2","batch_id":"JIF-G9-ENG-CITIZENSHIP-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"1.1.1 Polite Language: Euphemism","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ENG-Q02', 'grade-9', 'substrand-english-g9-writing-communication-01', 'MULTIPLE_CHOICE',
  'Which sentence demonstrates polite disagreement during a formal class debate?', 'Ni sentensi ipi inayoonyesha kutokubaliana kwa ADABU wakati wa mjadala rasmi darasani?', NULL, NULL,
  'EASY', '[{"id":"A","text":"That idea is totally silly and useless!"},{"id":"B","text":"Shut up and sit down so I can talk."},{"id":"C","text":"I respect the previous speaker''s view, however the evidence points differently."},{"id":"D","text":"Nobody should listen to your weak speech."}]'::jsonb, 'C', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Respectful debate acknowledges the opposing speaker''s right to speak before introducing counter-evidence calmly, keeping dialogue constructive and fair.', 'Mjadala wenye heshima hukubali kwanza haki ya mzungumzaji mwingine kutoa maoni kabla ya kuleta ushahidi tofauti kwa utulivu na bila matusi.', 'Look for the response that attacks the argument with evidence instead of the person.', 'Tafuta jibu linalomheshimu mzungumzaji na kutumia hoja badala ya dharau.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820324281/GRADE-9-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://www.scribd.com/document/812620722/English-Grade-9, https://mwalimufocus.co.ke/curriculum-designs/7056/grade-9-rationalized-english-curriculum-design/, https://opiq.co.ke/Kit/Details/167, and https://ifixafrika.co.ke/library/grade-9/english/)', '{"track":"v2","batch_id":"JIF-G9-ENG-CITIZENSHIP-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"1.1.1 Polite Language: Euphemism","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ENG-Q03', 'grade-9', 'substrand-english-g9-reading-01', 'MULTIPLE_CHOICE',
  'Which item is MOST useful to include in a structured reading log besides the book title and author?', 'Ni jambo lipi MUHIMU zaidi kuweka kwenye daftari la usomaji mbali na kichwa cha kitabu na mwandishi?', NULL, NULL,
  'EASY', '[{"id":"A","text":"A short summary, new vocabulary, and personal reflection"},{"id":"B","text":"The price of every shop on your street"},{"id":"C","text":"A list of classmates who did not read the book"},{"id":"D","text":"Only the number of colours on the cover"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Recording a brief summary, new words with meanings, and a real-life reflection turns a reading log into an active tool for comprehension and growth.', 'Kuandika muhtasari mfupi, msamiati mpya, na tafakari binafsi kunageuza daftari la usomaji kuwa zana bora ya kuimarisha uelewa na kujifunza.', 'Pick the option that shows you actually understood and learned from the text.', 'Chagua chaguo linaloonyesha kweli umeelewa na kufaidika na ulichosoma.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820324281/GRADE-9-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://www.scribd.com/document/812620722/English-Grade-9, https://mwalimufocus.co.ke/curriculum-designs/7056/grade-9-rationalized-english-curriculum-design/, https://opiq.co.ke/Kit/Details/167, and https://ifixafrika.co.ke/library/grade-9/english/)', '{"track":"v2","batch_id":"JIF-G9-ENG-CITIZENSHIP-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"1.2.1 Independent Reading: Grade Appropriate Text","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ENG-Q04', 'grade-9', 'substrand-english-g9-grammar-01', 'MULTIPLE_CHOICE',
  'What is the BEST gender-neutral replacement for the word ''fireman''?', 'Ni neno lipi BORA lisilobagua kijinsia la kuchukua nafasi ya ''fireman''?', NULL, NULL,
  'EASY', '[{"id":"A","text":"firefighter"},{"id":"B","text":"fireboy"},{"id":"C","text":"firegentleman"},{"id":"D","text":"firelady"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Firefighter'' accurately describes anyone—male or female—trained to put out fires, removing the unnecessary gender assumption in ''fireman''.', '''Firefighter'' (mzimamoto) linamfaa mtu yeyote—mwanamume au mwanamke—aliyesoma kazi ya kuzima moto bila kubagua jinsia yoyote.', 'Choose the modern job title that fits both men and women equally.', 'Chagua jina la kisasa la kazi linalowafaa wanaume na wanawake wote.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820324281/GRADE-9-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://www.scribd.com/document/812620722/English-Grade-9, https://mwalimufocus.co.ke/curriculum-designs/7056/grade-9-rationalized-english-curriculum-design/, https://opiq.co.ke/Kit/Details/167, and https://ifixafrika.co.ke/library/grade-9/english/)', '{"track":"v2","batch_id":"JIF-G9-ENG-CITIZENSHIP-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"1.3.1 Gender Neutral Language","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ENG-Q05', 'grade-9', 'substrand-english-g9-grammar-01', 'MULTIPLE_CHOICE',
  'Which sentence uses gender-neutral language MOST effectively?', 'Ni sentensi ipi inayotumia lugha isiyobagua kijinsia kwa UFANISI zaidi?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"Every citizen should guard his ballot carefully."},{"id":"B","text":"The spokesman and stewardess greeted the chairman."},{"id":"C","text":"All citizens should guard their ballots carefully."},{"id":"D","text":"A good policeman serves all mankind bravely."}]'::jsonb, 'C', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Shifting to the plural ''All citizens... their ballots'' includes every gender naturally and avoids gendered titles such as ''spokesman'', ''policeman'', or ''mankind''.', 'Kutumia wingi ''All citizens... their ballots'' kunamjumlisha kila raia bila ubaguzi wa kijinsia na kuepuka maneno kama ''spokesman'' au ''mankind''.', 'Look for the sentence with zero gendered titles or one-gender pronouns.', 'Tafuta sentensi isiyo na neno wala kiwakilishi kinachoelekeza jinsia moja.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820324281/GRADE-9-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://www.scribd.com/document/812620722/English-Grade-9, https://mwalimufocus.co.ke/curriculum-designs/7056/grade-9-rationalized-english-curriculum-design/, https://opiq.co.ke/Kit/Details/167, and https://ifixafrika.co.ke/library/grade-9/english/)', '{"track":"v2","batch_id":"JIF-G9-ENG-CITIZENSHIP-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"1.3.1 Gender Neutral Language","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ENG-Q06', 'grade-9', 'substrand-english-g9-writing-communication-01', 'MULTIPLE_CHOICE',
  'When should a speaker AVOID hiding behind a euphemism?', 'Ni wakati upi mzungumzaji hapaswi kujificha nyuma ya tasfida (euphemism)?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"When comforting a friend whose grandparent has died"},{"id":"B","text":"When reporting an urgent safety hazard or serious wrongdoing that needs clear facts"},{"id":"C","text":"When asking politely where the restroom is"},{"id":"D","text":"When introducing senior citizens at a community hall"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Euphemisms exist for kindness and tact, not to obscure danger or dishonesty. In urgent safety or accountability reports, plain and accurate language is essential.', 'Tasfida hutumika kwa upole na heshima, si kuficha hatari au makosa makubwa. Katika ripoti za dharura au uwajibikaji, lugha wazi na ya moja kwa moja ni lazima.', 'Think about when clarity matters more than softening harsh words.', 'Fikiria hali ambayo uwazi wa haraka ni muhimu zaidi kuliko kulainisha maneno.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820324281/GRADE-9-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://www.scribd.com/document/812620722/English-Grade-9, https://mwalimufocus.co.ke/curriculum-designs/7056/grade-9-rationalized-english-curriculum-design/, https://opiq.co.ke/Kit/Details/167, and https://ifixafrika.co.ke/library/grade-9/english/)', '{"track":"v2","batch_id":"JIF-G9-ENG-CITIZENSHIP-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"1.1.1 Polite Language: Euphemism","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ENG-Q07', 'grade-9', 'substrand-english-g9-reading-01', 'SCENARIO',
  'Based on the passage, why were Kipchoge''s two choices grade-appropriate?', 'Kulingana na kifungu, kwa nini chaguo la vitabu vya Kipchoge lililingana na daraja lake?', 'During independent reading week in Grade 9, Kipchoge wanted to understand how Kenyan counties fund clean-water projects. Instead of borrowing a primary-level picture story, he selected a current-affairs magazine article and a concise civic guide written for teenagers. Before checking them out, he scanned the headings, read one sample paragraph, and noted only two unfamiliar terms that he could look up easily.', 'Katika wiki ya usomaji huru Darasa la 9, Kipchoge alitaka kuelewa jinsi kaunti za Kenya zinavyofadhili miradi ya maji safi. Badala ya kuazima kitabu cha picha cha madarasa ya chini, alichagua makala ya jarida la habari za sasa na mwongozo mfupi wa uraia ulioandikwa kwa vijana. Kabla ya kuvichukua, alipitia vichwa vidogo, akasoma aya moja ya mfano, na akaona maneno mawili tu mageni anayoweza kuyatafuta kwa urahisi.',
  'MEDIUM', '[{"id":"A","text":"They matched his topic goal, maturity level, and reading ability with manageable new words."},{"id":"B","text":"They had no words at all, only large colourful drawings."},{"id":"C","text":"Every single sentence required a dictionary to understand."},{"id":"D","text":"He chose them without looking at the headings or any paragraph."}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Kipchoge matched both texts to his inquiry topic, age maturity, and comprehension level—only two unfamiliar words per sample—making them ideal for Grade 9 growth.', 'Kipchoge alioanisha matini zote na mada yake, umri, na uwezo wake wa uelewa—maneno mawili tu mageni—hivyo zinafaa kabisa kwa mwanafunzi wa Darasa la 9.', 'Check how Kipchoge previewed both texts and judged their difficulty.', 'Kagua jinsi Kipchoge alivyovihakiki vitabu hivyo kabla ya kuviazima.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820324281/GRADE-9-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://www.scribd.com/document/812620722/English-Grade-9, https://mwalimufocus.co.ke/curriculum-designs/7056/grade-9-rationalized-english-curriculum-design/, https://opiq.co.ke/Kit/Details/167, and https://ifixafrika.co.ke/library/grade-9/english/)', '{"track":"v2","batch_id":"JIF-G9-ENG-CITIZENSHIP-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"1.2.1 Independent Reading: Grade Appropriate Text","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ENG-Q08', 'grade-9', 'substrand-english-g9-reading-01', 'SCENARIO',
  'Which lesson about independent reading is BEST supported by the comparison between Naliaka and Juma?', 'Ni funzo lipi kuhusu usomaji huru linaloungwa mkono zaidi na ulinganisho kati ya Naliaka na Juma?', 'Over two months, Naliaka read exclusively adventure novels from one single author. Although she read quickly, when her teacher asked the class to prepare a civic presentation on environmental laws, Naliaka struggled to find factual vocabulary or structured arguments. Her friend Juma, who rotated between novels, plays, science features, and biographies while keeping a reading log, contributed clear facts, varied vocabulary, and confident examples.', 'Kwa miezi miwili, Naliaka alisoma riwaya za matukio kutoka kwa mwandishi mmoja pekee. Ingawa alisoma haraka, mwalimu alipoliomba darasa liandae wasilisho la uraia kuhusu sheria za mazingira, Naliaka alipata ugumu kupata msamiati wa kitaalamu na hoja zilizopangwa. Rafiki yake Juma, aliyebadilisha kati ya riwaya, tamthilia, makala za sayansi, na tawasifu huku akitunza daftari la usomaji, alitoa ukweli ulio wazi, msamiati mpana, na mifano yenye ujasiri.',
  'HARD', '[{"id":"A","text":"Reading widely across varied genres and logging takeaways builds richer knowledge and vocabulary."},{"id":"B","text":"Fast reading of one single author is the best preparation for every subject."},{"id":"C","text":"Plays and biographies should never be read by Junior School learners."},{"id":"D","text":"Keeping a reading log slows down learning and reduces confidence."}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Juma''s varied genre choices and reading log equipped him with factual vocabulary and structured evidence for civic topics, unlike Naliaka''s narrow reading pattern.', 'Usomaji mpana wa Juma katika tanzu mbalimbali na daftari lake la usomaji ulimpa msamiati na ushahidi thabiti, tofauti na mwelekeo finyu wa Naliaka.', 'Compare what Juma read differently from Naliaka and how that affected the presentation.', 'Linganisha tofauti ya vitabu walivyosoma na matokeo yake kwenye wasilisho.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820324281/GRADE-9-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://www.scribd.com/document/812620722/English-Grade-9, https://mwalimufocus.co.ke/curriculum-designs/7056/grade-9-rationalized-english-curriculum-design/, https://opiq.co.ke/Kit/Details/167, and https://ifixafrika.co.ke/library/grade-9/english/)', '{"track":"v2","batch_id":"JIF-G9-ENG-CITIZENSHIP-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"1.2.1 Independent Reading: Grade Appropriate Text","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ENG-Q09', 'grade-9', 'substrand-english-g9-grammar-01', 'SCENARIO',
  'Which revision makes the ENTIRE announcement gender-neutral without changing its core meaning?', 'Ni marekebisho yapi yanayolifanya tangazo LOTE liwe bila ubaguzi wa kijinsia bila kubadilisha maana yake kuu?', 'Read this short draft announcement written by a student committee:
''The chairman invites every pupil to bring his notebook. A policeman and a stewardess will speak about careers that serve all mankind.''', 'Soma rasimu hii fupi ya tangazo iliyoandikwa na kamati ya wanafunzi:
''The chairman invites every pupil to bring his notebook. A policeman and a stewardess will speak about careers that serve all mankind.''',
  'HARD', '[{"id":"A","text":"The chairperson invites all pupils to bring their notebooks. A police officer and a flight attendant will speak about careers that serve all humanity."},{"id":"B","text":"The chairman invites all pupils to bring her notebooks. A policewoman and a stewardess will speak about careers that serve all men."},{"id":"C","text":"The chairperson invites every pupil to bring his notebook. A policeman and a flight attendant will speak about careers for mankind."},{"id":"D","text":"The headmaster invites every boy to bring his notebook. A fireman and a stewardess will speak about careers that serve all mankind."}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Option A replaces every single biased term cleanly: ''chairperson'', ''all pupils... their'', ''police officer'', ''flight attendant'', and ''humanity''—making the whole notice inclusive.', 'Chaguo A linabadilisha maneno yote yenye upendeleo wa kijinsia: ''chairperson'', ''all pupils... their'', ''police officer'', ''flight attendant'', na ''humanity''.', 'Check that ALL five biased expressions are replaced—not just one or two.', 'Hakikisha maneno yote matano yenye upendeleo yamebadilishwa kwa usahihi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820324281/GRADE-9-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://www.scribd.com/document/812620722/English-Grade-9, https://mwalimufocus.co.ke/curriculum-designs/7056/grade-9-rationalized-english-curriculum-design/, https://opiq.co.ke/Kit/Details/167, and https://ifixafrika.co.ke/library/grade-9/english/)', '{"track":"v2","batch_id":"JIF-G9-ENG-CITIZENSHIP-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"1.3.1 Gender Neutral Language","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ENG-Q10', 'grade-9', 'substrand-english-g9-grammar-01', 'FILL_BLANK',
  'Replace the gendered title ''chairman'' with its standard one-word gender-neutral equivalent: ''The _____ opened the meeting on time.''', 'Badilisha cheo ''chairman'' kwa neno moja la Kiingereza lisilobagua kijinsia: ''The _____ opened the meeting on time.''', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["chairperson","Chairperson","chair","Chair"]'::jsonb, 'Replace the gendered title ''chairman'' with its standard one-word gender-neutral equivalent: ''The _____ opened the meeting on time.''',
  '''Chairperson'' (or ''chair'') names the leader of a meeting fairly regardless of whether the leader is a woman or a man.', '''Chairperson'' (au ''chair'') linamtaja kiongozi wa kikao kwa usawa bila kujali kama ni mwanamke au mwanamume anayeongoza mkutano huo.', 'Keep ''chair-'' and replace ''-man'' with a word that includes everyone.', 'Bakisha sehemu ya ''chair-'' na ubadilishe ''-man'' kwa neno linalowajumuisha wote.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820324281/GRADE-9-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://www.scribd.com/document/812620722/English-Grade-9, https://mwalimufocus.co.ke/curriculum-designs/7056/grade-9-rationalized-english-curriculum-design/, https://opiq.co.ke/Kit/Details/167, and https://ifixafrika.co.ke/library/grade-9/english/)', '{"track":"v2","batch_id":"JIF-G9-ENG-CITIZENSHIP-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"1.3.1 Gender Neutral Language","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ENG-Q11', 'grade-9', 'substrand-english-g9-grammar-01', 'FILL_BLANK',
  'Write the gender-neutral word for ''mankind'' that begins with ''h'': ''Clean air is vital for all _____.''', 'Andika neno la Kiingereza lisilobagua kijinsia lenye maana ya ''mankind'' linaloanza na ''h'': ''Clean air is vital for all _____.''', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["humanity","Humanity","humankind","Humankind"]'::jsonb, 'Write the gender-neutral word for ''mankind'' that begins with ''h'': ''Clean air is vital for all _____.''',
  '''Humanity'' or ''humankind'' includes every person on earth equally, replacing the older masculine-leaning noun ''mankind''.', '''Humanity'' au ''humankind'' (binadamu wote) linawajumuisha watu wote duniani kwa usawa badala ya neno la zamani la ''mankind'' lenye mwelekeo wa kiume.', 'Think of the inclusive noun starting with ''human-'' that means all people.', 'Fikiria nomino inayoanza na ''human-'' inayomaanisha watu wote duniani.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820324281/GRADE-9-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://www.scribd.com/document/812620722/English-Grade-9, https://mwalimufocus.co.ke/curriculum-designs/7056/grade-9-rationalized-english-curriculum-design/, https://opiq.co.ke/Kit/Details/167, and https://ifixafrika.co.ke/library/grade-9/english/)', '{"track":"v2","batch_id":"JIF-G9-ENG-CITIZENSHIP-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"1.3.1 Gender Neutral Language","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ENG-Q12', 'grade-9', 'substrand-english-g9-writing-communication-01', 'TRUE_FALSE',
  'True or False: Saying ''senior citizen'' instead of ''old person'' is an example of using a euphemism to show respect.', 'Kweli au Si Kweli: Kusema ''senior citizen'' badala ya ''old person'' ni mfano wa kutumia tasfida kuonyesha heshima.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Senior citizen'' expresses dignity and respect for older adults, replacing the blunter label ''old person'' with a polite euphemism.', 'Usemi ''senior citizen'' (mzee mstaafu/raia mwandamizi) unaonyesha heshima na utu kwa watu wazima badala ya kauli kali ya ''old person''.', 'Compare the tone of ''senior citizen'' with the tone of ''old person''.', 'Linganisha upole na heshima kati ya misemo hiyo miwili.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820324281/GRADE-9-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://www.scribd.com/document/812620722/English-Grade-9, https://mwalimufocus.co.ke/curriculum-designs/7056/grade-9-rationalized-english-curriculum-design/, https://opiq.co.ke/Kit/Details/167, and https://ifixafrika.co.ke/library/grade-9/english/)', '{"track":"v2","batch_id":"JIF-G9-ENG-CITIZENSHIP-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"1.1.1 Polite Language: Euphemism","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ENG-Q13', 'grade-9', 'substrand-english-g9-reading-01', 'TRUE_FALSE',
  'True or False: Grade 9 independent reading should only use fiction storybooks because non-fiction articles do not improve English.', 'Kweli au Si Kweli: Usomaji huru wa Darasa la 9 unapaswa kutumia hadithi za kubuni pekee kwa sababu makala za ukweli hazikuza Kiingereza.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Both fiction and non-fiction texts sharpen English. Biographies, science features, and civic articles build real-world vocabulary, comprehension, and reasoning.', 'Matini za kubuni na zisizo za kubuni zote hukuza Kiingereza. Tawasifu, makala za sayansi, na uraia hujenga msamiati mpana na uelewa wa ulimwengu halisi.', 'Recall the benefits of reading biographies, plays, and informational articles.', 'Kumbuka faida za kusoma tawasifu, tamthilia, na makala za habari.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820324281/GRADE-9-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://www.scribd.com/document/812620722/English-Grade-9, https://mwalimufocus.co.ke/curriculum-designs/7056/grade-9-rationalized-english-curriculum-design/, https://opiq.co.ke/Kit/Details/167, and https://ifixafrika.co.ke/library/grade-9/english/)', '{"track":"v2","batch_id":"JIF-G9-ENG-CITIZENSHIP-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"1.2.1 Independent Reading: Grade Appropriate Text","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ENG-Q14', 'grade-9', 'substrand-english-g9-writing-communication-01', 'MATCHING',
  'Match each blunt or direct expression on the left with its polite euphemism on the right.', 'Oanisha kila usemi wa moja kwa moja upande wa kushoto na tasfida yake ya adabu upande wa kulia.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"fired from a job","rightId":"r1","rightText":"let go"},{"id":"pair-2","leftId":"l2","leftText":"toilet","rightId":"r2","rightText":"restroom"},{"id":"pair-3","leftId":"l3","leftText":"died","rightId":"r3","rightText":"passed away"},{"id":"pair-4","leftId":"l4","leftText":"old person","rightId":"r4","rightText":"senior citizen"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Each right-hand phrase softens a blunt expression politely: ''let go'' (fired), ''restroom'' (toilet), ''passed away'' (died), and ''senior citizen'' (old person).', 'Kila usemi wa kulia hulainisha maneno makali: ''let go'' (kufutwa kazi), ''restroom'' (choo), ''passed away'' (kufa), na ''senior citizen'' (mzee).', 'Connect each direct term with the milder phrase used in formal settings.', 'Unganisha kila neno la moja kwa moja na usemi laini wa heshima.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820324281/GRADE-9-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://www.scribd.com/document/812620722/English-Grade-9, https://mwalimufocus.co.ke/curriculum-designs/7056/grade-9-rationalized-english-curriculum-design/, https://opiq.co.ke/Kit/Details/167, and https://ifixafrika.co.ke/library/grade-9/english/)', '{"track":"v2","batch_id":"JIF-G9-ENG-CITIZENSHIP-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"1.1.1 Polite Language: Euphemism","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ENG-Q15', 'grade-9', 'substrand-english-g9-reading-01', 'ORDERING',
  'Arrange these four steps in the BEST order for completing a Grade 9 independent reading cycle.', 'Panga hatua hizi nne kwa MTIRIRIKO BORA zaidi wa kukamilisha mzunguko wa usomaji huru wa Darasa la 9.', NULL, NULL,
  'HARD', '[{"id":"S1","text":"Choose a topic and select a grade-appropriate fiction or non-fiction text."},{"id":"S2","text":"Preview the headings, table of contents, and a sample paragraph for readability."},{"id":"S3","text":"Read steadily for comprehension while noting key ideas and new vocabulary."},{"id":"S4","text":"Update your reading log with a concise summary and personal real-life reflection."}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["S1","S2","S3","S4"]'::jsonb, '[]'::jsonb, NULL,
  'An effective independent reading cycle moves from selecting a text, previewing readability, reading actively for meaning, and finally logging your summary and reflection.', 'Mzunguko bora wa usomaji huru huanza na kuchagua matini, kuhakiki uelewekevu, kusoma kwa umakini, na kumaliza kwa kurekodi muhtasari na tafakari kwenye daftari.', 'Start with choosing the text and finish with recording your reflection in the log.', 'Anza na kuchagua matini na umalizie kwa kuandika tafakari kwenye daftari.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 9 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820324281/GRADE-9-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://www.scribd.com/document/812620722/English-Grade-9, https://mwalimufocus.co.ke/curriculum-designs/7056/grade-9-rationalized-english-curriculum-design/, https://opiq.co.ke/Kit/Details/167, and https://ifixafrika.co.ke/library/grade-9/english/)', '{"track":"v2","batch_id":"JIF-G9-ENG-CITIZENSHIP-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"1.2.1 Independent Reading: Grade Appropriate Text","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;