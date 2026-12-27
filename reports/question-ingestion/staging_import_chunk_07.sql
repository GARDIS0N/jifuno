-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 7 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ENG-Q01', 'grade-7', 'substrand-english-g7-writing-communication-01', 'MULTIPLE_CHOICE',
  'Which expression is the MOST polite way to ask a classmate to repeat a sentence you did not hear clearly?', 'Ni usemi upi ulio na ADABU ZAIDI unapomwomba mwanafunzi mwenzako arudie sentensi ambayo hukuisikia vizuri?', NULL, NULL,
  'EASY', '[{"id":"A","text":"What? Say it again loudly!"},{"id":"B","text":"Pardon me, could you please repeat that?"},{"id":"C","text":"Why are you whispering?"},{"id":"D","text":"Stop talking so fast."}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Pardon me, could you please repeat that?'' politely asks for clarification while showing respect to the speaker and keeping the conversation calm and friendly.', 'Usemi ''Pardon me, could you please repeat that?'' unaomba ufafanuzi kwa heshima kubwa na kuonyesha adabu njema wakati wa mazungumzo na mzungumzaji.', 'Look for a sentence that uses polite words like ''pardon me'' and ''please''.', 'Tafuta chaguo linalotumia maneno ya heshima kama ''samahani'' na ''tafadhali''.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 7 English Curriculum Design (2024 Rationalized): https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-ENGLISH-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-7/english and https://www.scribd.com/document/954086434/Grade-7-English-Curriculum-Design)', '{"track":"v2","batch_id":"JIF-G7-ENG-RESPONSIBILITY-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"1.1.1 Conversational Skills: Polite Language","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ENG-Q02', 'grade-7', 'substrand-english-g7-writing-communication-01', 'MULTIPLE_CHOICE',
  'When introducing yourself formally to a new headteacher in the morning, which greeting is MOST appropriate?', 'Unapojitambulisha rasmi kwa mwalimu mkuu mpya asubuhi, ni salamu ipi iliyo SAHIHI zaidi?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Hey there, I''m in Grade 7."},{"id":"B","text":"What''s up, sir?"},{"id":"C","text":"Good morning, sir. My name is Otieno."},{"id":"D","text":"You know me from yesterday."}]'::jsonb, 'C', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Good morning, sir. My name is Otieno.'' uses a time-appropriate formal greeting, a respectful title, and a clear full introduction suited to a headteacher.', 'Salamu ''Good morning, sir. My name is Otieno.'' inatumia maamkizi rasmi ya asubuhi, heshima ya cheo, na utambulisho kamili unaomfaa mwalimu mkuu.', 'Choose the greeting that fits an elder or school leader in the morning.', 'Chagua salamu rasmi inayolingana na kumheshimu kiongozi wa shule asubuhi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 7 English Curriculum Design (2024 Rationalized): https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-ENGLISH-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-7/english and https://www.scribd.com/document/954086434/Grade-7-English-Curriculum-Design)', '{"track":"v2","batch_id":"JIF-G7-ENG-RESPONSIBILITY-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"1.1.1 Conversational Skills: Polite Language","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ENG-Q03', 'grade-7', 'substrand-english-g7-reading-01', 'MULTIPLE_CHOICE',
  'Where do you usually find a short summary called the ''blurb'' that helps you decide whether to borrow a book?', 'Ni wapi kwa kawaida utapata muhtasari mfupi uitwao ''blurb'' unaokusaidia kuamua kama utaazima kitabu?', NULL, NULL,
  'EASY', '[{"id":"A","text":"On the back cover of the book"},{"id":"B","text":"Inside the last blank page"},{"id":"C","text":"In the school attendance register"},{"id":"D","text":"On the spine price sticker"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'A blurb is printed on the back cover of a book to give readers a brief preview of its topic or storyline without revealing the entire ending.', 'Muhtasari wa ''blurb'' huchapishwa kwenye jalada la nyuma la kitabu ili kumpa msomaji picha fupi ya mada au hadithi bila kufichua mwisho wote.', 'Turn the book over and check where the short preview paragraph sits.', 'Geuza kitabu na ukague sehemu yenye maelezo mafupi ya utangulizi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 7 English Curriculum Design (2024 Rationalized): https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-ENGLISH-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-7/english and https://www.scribd.com/document/954086434/Grade-7-English-Curriculum-Design)', '{"track":"v2","batch_id":"JIF-G7-ENG-RESPONSIBILITY-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"1.2.1 Extensive Reading: Independent Reading","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ENG-Q04', 'grade-7', 'substrand-english-g7-grammar-01', 'MULTIPLE_CHOICE',
  'Which of the following words is a PROPER noun?', 'Ni neno lipi kati ya yafuatayo ni NOMINO YA PEKEE (proper noun)?', NULL, NULL,
  'EASY', '[{"id":"A","text":"library"},{"id":"B","text":"Tuesday"},{"id":"C","text":"honesty"},{"id":"D","text":"broom"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Tuesday'' is the specific name of a day of the week, so it is a proper noun and must always begin with a capital letter in English writing.', '''Tuesday'' (Jumanne) ni jina maalum la siku ya wiki, kwa hivyo ni nomino ya pekee inayopaswa kuanza kwa herufi kubwa kila wakati katika maandishi.', 'Proper nouns name specific people, places, days, or months and are capitalised.', 'Nomino za pekee hutaja majina maalum na huanza kwa herufi kubwa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 7 English Curriculum Design (2024 Rationalized): https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-ENGLISH-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-7/english and https://www.scribd.com/document/954086434/Grade-7-English-Curriculum-Design)', '{"track":"v2","batch_id":"JIF-G7-ENG-RESPONSIBILITY-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"1.3.1 Word Classes: Nouns","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ENG-Q05', 'grade-7', 'substrand-english-g7-grammar-01', 'MULTIPLE_CHOICE',
  'Which list contains ONLY abstract nouns?', 'Ni orodha ipi yenye NOMINO ZA DHAHANIA (abstract nouns) PEKEE?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"chalk, honesty, chair"},{"id":"B","text":"courage, kindness, trust"},{"id":"C","text":"desk, peace, uniform"},{"id":"D","text":"river, joy, notebook"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Courage, kindness, and trust are qualities or ideas that cannot be seen, heard, smelled, tasted, or touched, making all three abstract nouns.', 'Ujasiri (courage), wema (kindness), na uaminifu (trust) ni sifa ambazo haziwezi kuonwa wala kuguswa, hivyo zote ni nomino za dhahania.', 'Check each option to ensure NONE of the words can be touched or seen directly.', 'Hakikisha hakuna hata neno moja unaloweza kuligusa au kuliona kwa macho.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 7 English Curriculum Design (2024 Rationalized): https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-ENGLISH-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-7/english and https://www.scribd.com/document/954086434/Grade-7-English-Curriculum-Design)', '{"track":"v2","batch_id":"JIF-G7-ENG-RESPONSIBILITY-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"1.3.1 Word Classes: Nouns","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ENG-Q06', 'grade-7', 'substrand-english-g7-writing-communication-01', 'MULTIPLE_CHOICE',
  'In the sentence ''She answered politely without interrupting her elder'', what habit does ''without interrupting'' show?', 'Katika kauli ''Alijibu kwa adabu bila kumkatiza mkubwa wake'', tabia ya kutokatiza inaonyesha nini?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"Respectful turn-taking"},{"id":"B","text":"Speaking as fast as possible"},{"id":"C","text":"Avoiding eye contact completely"},{"id":"D","text":"Changing the topic suddenly"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Waiting until an elder finishes speaking before replying demonstrates respectful turn-taking, an essential part of polite communication and personal responsibility.', 'Kusubiri mkubwa amalize kuzungumza kabla ya kujibu kunaonyesha kuheshimu zamu ya mazungumzo, sehemu muhimu ya adabu na uwajibikaji wa kibinafsi.', 'Think about what good listeners do before they begin to speak.', 'Fikiria kile msikilizaji mzuri hufanya kabla hajaanza kuzungumza.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 7 English Curriculum Design (2024 Rationalized): https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-ENGLISH-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-7/english and https://www.scribd.com/document/954086434/Grade-7-English-Curriculum-Design)', '{"track":"v2","batch_id":"JIF-G7-ENG-RESPONSIBILITY-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"1.1.1 Conversational Skills: Polite Language","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ENG-Q07', 'grade-7', 'substrand-english-g7-reading-01', 'SCENARIO',
  'Based on the passage, why did Halima choose the second book instead of the first one?', 'Kulingana na kifungu, kwa nini Halima alichagua kitabu cha pili badala ya cha kwanza?', 'During independent reading hour at Makueni Junior School, Halima picked a science book about solar lamps. She opened to page 24 and read silently, lifting one finger every time she met a word she could not understand. By the bottom of page 24, Halima had raised five fingers. She paused, smiled, and placed the book gently back on the shelf before picking a slightly simpler illustrated book on the same topic that gave her only two raised fingers.', 'Wakati wa kipindi cha usomaji huru katika Shule ya Makueni Junior, Halima alichukua kitabu cha sayansi kuhusu taa za jua. Alifungua ukurasa wa 24 na kusoma kimyakimya, akinyanyua kidole kimoja kila alipokutana na neno asilolielewa. Alipofika mwisho wa ukurasa huo, alikuwa amenyanyua vidole vitano. Alitulia, akatabasamu, akarudisha kitabu taratibu rafuni kisha akachagua kitabu chenye picha cha mada hiyohiyo kilichompa vidole viwili tu.',
  'MEDIUM', '[{"id":"A","text":"The first book had too many unfamiliar words for comfortable solo reading."},{"id":"B","text":"She disliked reading about solar lamps entirely."},{"id":"C","text":"The first book had missing cover pages."},{"id":"D","text":"The librarian ordered her to leave immediately."}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Raising five fingers on one page showed the first book was too hard for independent reading. The second book had two unfamiliar words, which is just right for learning.', 'Kunyanyua vidole vitano kwenye ukurasa mmoja kulionyesha kitabu cha kwanza kilikuwa kigumu mno. Cha pili kilikuwa na maneno mawili tu mageni, kiwango kifaacho.', 'Recall what five raised fingers mean in the five-finger reading rule.', 'Kumbuka maana ya vidole vitano kwenye kanuni ya vidole vitano ya usomaji.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 7 English Curriculum Design (2024 Rationalized): https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-ENGLISH-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-7/english and https://www.scribd.com/document/954086434/Grade-7-English-Curriculum-Design)', '{"track":"v2","batch_id":"JIF-G7-ENG-RESPONSIBILITY-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"1.2.1 Extensive Reading: Independent Reading","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ENG-Q08', 'grade-7', 'substrand-english-g7-reading-01', 'SCENARIO',
  'Which statement BEST describes the personal responsibility shown in Brian''s actions?', 'Ni kauli ipi inayoelezea VIZURI zaidi uwajibikaji wa kibinafsi ulioonyeshwa na matendo ya Brian?', 'Brian borrowed ''Voices of the Savannah'' from the school library on Monday. The borrowing rule allowed learners to keep a book for five school days. Instead of folding page corners to mark where he stopped, Brian slipped a clean strip of cardboard between the pages. Each evening he read twelve pages and wrote the title, date, and one new vocabulary word in his reading log. On Thursday evening, his younger brother accidentally spilled tea near the table, but Brian had already stored the book inside a dry plastic sleeve in his bag.', 'Brian aliazima kitabu kiitwacho ''Voices of the Savannah'' kutoka maktaba ya shule siku ya Jumatatu. Kanuni ya uazimaji iliruhusu wanafunzi kukaa na kitabu kwa siku tano za shule. Badala ya kukunja pembe za kurasa alipokoma kusoma, Brian aliweka kipande safi cha kadibodi katikati ya kurasa. Kila jioni alisoma kurasa kumi na mbili na kuandika jina la kitabu, tarehe, na neno moja jipya kwenye daftari lake la usomaji. Alhamisi jioni, mdogo wake alimwaga chai mezani kwa bahati mbaya, lakini Brian alikuwa tayari amehifadhi kitabu ndani ya bahasha kavu ya plastiki mkobani.',
  'HARD', '[{"id":"A","text":"He protected the shared library book, used a bookmark, and tracked his own reading progress."},{"id":"B","text":"He read only when his teacher threatened to check his bag."},{"id":"C","text":"He kept the book longer than the allowed five school days."},{"id":"D","text":"He avoided writing down unfamiliar words so he could finish faster."}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Brian used a cardboard bookmark, kept the book safe inside a dry sleeve, and recorded daily progress in his reading log—all clear signs of responsible reading.', 'Brian alitumia alama ya ukurasa, akakilinda kitabu ndani ya bahasha kavu, na akarekodi maendeleo yake kwenye daftari la usomaji kama msomaji mwajibikaji.', 'Look closely at how Brian both cared for the book and organised his reading habit.', 'Zingatia jinsi Brian alivyokitunza kitabu na kufuatilia maendeleo yake.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 7 English Curriculum Design (2024 Rationalized): https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-ENGLISH-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-7/english and https://www.scribd.com/document/954086434/Grade-7-English-Curriculum-Design)', '{"track":"v2","batch_id":"JIF-G7-ENG-RESPONSIBILITY-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"1.2.1 Extensive Reading: Independent Reading","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ENG-Q09', 'grade-7', 'substrand-english-g7-grammar-01', 'SCENARIO',
  'Which group correctly classifies the underlined-style nouns ''Friday'', ''binoculars'', and ''discipline'' from the report?', 'Ni chaguo lipi linaloainisha kwa usahihi maneno ''Friday'', ''binoculars'', na ''discipline'' kutoka kwenye ripoti?', 'Read this short report written by a Grade 7 class captain:
''On Friday, our class visited Nakuru National Park. We carried binoculars and clean water bottles in our backpacks. The guide admired our discipline and teamwork during the morning walk along the shoreline.''', 'Soma ripoti hii fupi iliyoandikwa na kiongozi wa darasa la saba:
''Siku ya Ijumaa, darasa letu lilitembelea Hifadhi ya Taifa ya Nakuru. Tulibeba darubini na chupa safi za maji ndani ya mikoba yetu. Mwongozaji alipongeza nidhamu na ushirikiano wetu wakati wa matembezi ya asubuhi kando ya ufuo.''',
  'HARD', '[{"id":"A","text":"Friday = proper noun; binoculars = concrete noun; discipline = abstract noun"},{"id":"B","text":"Friday = abstract noun; binoculars = proper noun; discipline = concrete noun"},{"id":"C","text":"Friday = common noun; binoculars = abstract noun; discipline = proper noun"},{"id":"D","text":"Friday = concrete noun; binoculars = common noun; discipline = proper noun"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Friday'' names a specific day (proper), ''binoculars'' can be seen and touched (concrete), and ''discipline'' names a quality or value that cannot be touched (abstract).', '''Friday'' ni jina maalum la siku (nomino ya pekee), ''binoculars'' ni kifaa kinachoshikika (halisi), na ''discipline'' ni sifa ya kimaadili (dhahania).', 'Test each word: is it a specific capitalised name, a physical object, or a quality?', 'Pima kila neno: ni jina maalum, kifaa kinachoshikika, au sifa ya ndani?',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 7 English Curriculum Design (2024 Rationalized): https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-ENGLISH-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-7/english and https://www.scribd.com/document/954086434/Grade-7-English-Curriculum-Design)', '{"track":"v2","batch_id":"JIF-G7-ENG-RESPONSIBILITY-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"1.3.1 Word Classes: Nouns","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ENG-Q10', 'grade-7', 'substrand-english-g7-writing-communication-01', 'FILL_BLANK',
  'Complete the polite request with one word: ''Could you _____ lend me your ruler for a moment?''', 'Kamilisha ombi hili la adabu kwa neno moja la Kiingereza: ''Could you _____ lend me your ruler for a moment?''', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["please","Please"]'::jsonb, 'Complete the polite request with one word: ''Could you _____ lend me your ruler for a moment?''',
  'The word ''please'' softens a request and turns a direct demand into a courteous question that shows respect for the listener.', 'Neno ''please'' (tafadhali) hulainisha ombi na kuligeuza kuwa swali la heshima linaloonyesha kumthamini msikilizaji wako wakati wa mazungumzo.', 'This single polite word is often called a magic word when making a request.', 'Neno hili moja hutumiwa sana unapoomba kitu kwa heshima katika Kiingereza.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 7 English Curriculum Design (2024 Rationalized): https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-ENGLISH-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-7/english and https://www.scribd.com/document/954086434/Grade-7-English-Curriculum-Design)', '{"track":"v2","batch_id":"JIF-G7-ENG-RESPONSIBILITY-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"1.1.1 Conversational Skills: Polite Language","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ENG-Q11', 'grade-7', 'substrand-english-g7-grammar-01', 'FILL_BLANK',
  'Write the abstract noun formed from the adjective ''honest'': ''Good leaders always value _____.''', 'Andika nomino ya dhahania ya Kiingereza inayotokana na kivumishi ''honest'': ''Good leaders always value _____.''', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["honesty","Honesty"]'::jsonb, 'Write the abstract noun formed from the adjective ''honest'': ''Good leaders always value _____.''',
  '''Honesty'' is the abstract noun naming the quality of being truthful and trustworthy; it names a value rather than a physical object.', '''Honesty'' (uaminifu) ni nomino ya dhahania inayotaja sifa ya kusema ukweli na kuaminika; inataja thamani ya kimaadili badala ya kitu kinachoshikika.', 'Add the letter ''-y'' to the end of ''honest'' to name the quality.', 'Ongeza herufi ''-y'' mwishoni mwa neno ''honest'' ili kupata jina la sifa hiyo.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 7 English Curriculum Design (2024 Rationalized): https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-ENGLISH-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-7/english and https://www.scribd.com/document/954086434/Grade-7-English-Curriculum-Design)', '{"track":"v2","batch_id":"JIF-G7-ENG-RESPONSIBILITY-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"1.3.1 Word Classes: Nouns","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ENG-Q12', 'grade-7', 'substrand-english-g7-writing-communication-01', 'TRUE_FALSE',
  'True or False: If you must interrupt two adults who are speaking, it is polite to wait for a pause and say ''Excuse me'' first.', 'Kweli au Si Kweli: Ikiwa ni lazima uwakatishe watu wazima wawili wanaozungumza, ni adabu kusubiri watulie kisha useme ''Excuse me'' kwanza.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Waiting for a natural pause and starting with ''Excuse me'' shows patience and respect for the people who are already talking.', 'Kusubiri nafasi fupi na kuanza kwa kusema ''Excuse me'' (samahani) kunaonyesha subira na heshima kwa watu wanaoendelea na mazungumzo yao.', 'Think about what courteous speakers do before entering an ongoing talk.', 'Fikiria jinsi mzungumzaji mwenye adabu anavyoingia kwenye mazungumzo.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 7 English Curriculum Design (2024 Rationalized): https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-ENGLISH-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-7/english and https://www.scribd.com/document/954086434/Grade-7-English-Curriculum-Design)', '{"track":"v2","batch_id":"JIF-G7-ENG-RESPONSIBILITY-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"1.1.1 Conversational Skills: Polite Language","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ENG-Q13', 'grade-7', 'substrand-english-g7-reading-01', 'TRUE_FALSE',
  'True or False: During extensive reading for pleasure, you must stop and look up every single unfamiliar word in a dictionary before continuing.', 'Kweli au Si Kweli: Wakati wa usomaji wa kina kwa starehe, ni lazima usimame na kutafuta kila neno geni kwenye kamusi kabla ya kuendelea.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Extensive reading focuses on overall meaning, fluency, and enjoyment; stopping for every word breaks flow and makes independent reading tiring.', 'Usomaji wa kina unalenga uelewa wa jumla, ufasaha, na starehe; kusimama kwa kila neno kunakata mtiririko wa hadithi na kumchosha msomaji huru.', 'Remember the difference between reading widely for pleasure and close study.', 'Kumbuka tofauti kati ya kusoma kwa starehe na kuchambua kifungu darasani.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 7 English Curriculum Design (2024 Rationalized): https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-ENGLISH-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-7/english and https://www.scribd.com/document/954086434/Grade-7-English-Curriculum-Design)', '{"track":"v2","batch_id":"JIF-G7-ENG-RESPONSIBILITY-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"1.2.1 Extensive Reading: Independent Reading","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ENG-Q14', 'grade-7', 'substrand-english-g7-grammar-01', 'MATCHING',
  'Match each noun example on the left with its correct noun category on the right.', 'Oanisha kila mfano wa nomino upande wa kushoto na aina yake sahihi ya nomino upande wa kulia.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"Kisumu","rightId":"r1","rightText":"Proper noun (specific capitalised place)"},{"id":"pair-2","leftId":"l2","leftText":"courage","rightId":"r2","rightText":"Abstract noun (quality not touched by senses)"},{"id":"pair-3","leftId":"l3","leftText":"textbook","rightId":"r3","rightText":"Concrete noun (physical item seen and touched)"},{"id":"pair-4","leftId":"l4","leftText":"learner","rightId":"r4","rightText":"Common noun (general name for a person)"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Kisumu'' is a specific place (proper), ''courage'' is a quality (abstract), ''textbook'' is a physical object (concrete), and ''learner'' is a general role (common).', '''Kisumu'' ni jina maalum la mji, ''courage'' ni sifa ya kimaadili, ''textbook'' ni kitu kinachoshikika, na ''learner'' ni jina la kawaida la mtu.', 'Start with the easiest clue: the capitalised place name and the physical object.', 'Anza na nomino iliyoanza kwa herufi kubwa na kile unachoweza kukishika.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 7 English Curriculum Design (2024 Rationalized): https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-ENGLISH-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-7/english and https://www.scribd.com/document/954086434/Grade-7-English-Curriculum-Design)', '{"track":"v2","batch_id":"JIF-G7-ENG-RESPONSIBILITY-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"1.3.1 Word Classes: Nouns","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ENG-Q15', 'grade-7', 'substrand-english-g7-reading-01', 'ORDERING',
  'Arrange these four steps in the BEST order for responsibly selecting and borrowing an independent reading book.', 'Panga hatua hizi nne kwa MTIRIRIKO BORA zaidi wa kuchagua na kuazima kitabu cha usomaji huru kwa uwajibikaji.', NULL, NULL,
  'HARD', '[{"id":"S1","text":"Look at the front cover and title to check if the topic interests you."},{"id":"S2","text":"Read the back-cover blurb to preview what the book is about."},{"id":"S3","text":"Use the five-finger rule on a sample page to check the reading level."},{"id":"S4","text":"Record the book in the borrowing register and your personal reading log."}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["S1","S2","S3","S4"]'::jsonb, '[]'::jsonb, NULL,
  'Responsible book selection moves from interest (cover/title) to preview (blurb), level check (five-finger rule), and finally signing out and logging the book.', 'Uchaguzi mzuri huanza na kuvutiwa na jalada, kusoma muhtasari wa nyuma, kupima kiwango kwa vidole vitano, na mwisho kukirekodi kwenye daftari la uazimaji.', 'Start with what you see first on the shelf and finish with recording your loan.', 'Anza na kile unachoona kwanza rafuni na umalizie kwa kukiandika kwenye daftari.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 7 English Curriculum Design (2024 Rationalized): https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-ENGLISH-2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachersupdates.co.ke/curriculum-designs/grade-7/english and https://www.scribd.com/document/954086434/Grade-7-English-Curriculum-Design)', '{"track":"v2","batch_id":"JIF-G7-ENG-RESPONSIBILITY-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"1.2.1 Extensive Reading: Independent Reading","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;