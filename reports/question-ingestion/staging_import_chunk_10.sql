-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 10 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ENG-Q01', 'grade-8', 'substrand-english-g8-writing-communication-01', 'MULTIPLE_CHOICE',
  'Which response is the MOST polite way to answer a school office telephone call in the morning?', 'Ni jibu lipi lililo na ADABU ZAIDI unapopokea simu ya ofisi ya shule asubuhi?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Yes, what do you want?"},{"id":"B","text":"Good morning, Kericho Junior School office. Amina speaking. How may I help you?"},{"id":"C","text":"Speak quickly, I am busy."},{"id":"D","text":"Hello? Who is calling me?"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Answering with a greeting, office name, your own name, and an offer to help sets a warm, professional, and respectful tone right from the start of the call.', 'Kujibu kwa salamu, jina la ofisi, jina lako, na ombi la kusaidia kunaleta heshima, uwazi, na mazingira mema mwanzoni mwa mazungumzo ya simu.', 'Look for the option that includes a greeting, identity, and an offer to help.', 'Tafuta chaguo lenye salamu, utambulisho, na nia ya kumsaidia mpigaji simu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 8 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820326188/GRADE-8-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-english/, https://opiq.co.ke/Kit/Details/128, and https://ifixafrika.co.ke/library/grade-8/english/)', '{"track":"v2","batch_id":"JIF-G8-ENG-HUMAN-RIGHTS-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"1.1.1 Polite Language: Telephone Etiquette","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ENG-Q02', 'grade-8', 'substrand-english-g8-writing-communication-01', 'MULTIPLE_CHOICE',
  'When taking a telephone message for a teacher who is in class, which detail is LEAST essential to write down?', 'Unapoandika ujumbe wa simu kwa ajili ya mwalimu aliye darasani, ni jambo lipi ambalo HALINA UMUHIMU?', NULL, NULL,
  'EASY', '[{"id":"A","text":"The caller''s full name"},{"id":"B","text":"The caller''s return phone number"},{"id":"C","text":"The colour of the caller''s shoes"},{"id":"D","text":"The time and reason for the call"}]'::jsonb, 'C', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'A useful message note needs the caller''s name, contact number, time, and reason for calling. The colour of their shoes is irrelevant over the telephone.', 'Ujumbe mzuri wa simu unahitaji jina la mpigaji, namba yake, muda, na sababu ya kupiga. Rangi ya viatu vyake haina umuhimu wowote kwenye simu.', 'Pick the detail that cannot help the teacher return the call properly.', 'Chagua maelezo ambayo hayamsaidii mwalimu kumjibu au kumpigia simu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 8 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820326188/GRADE-8-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-english/, https://opiq.co.ke/Kit/Details/128, and https://ifixafrika.co.ke/library/grade-8/english/)', '{"track":"v2","batch_id":"JIF-G8-ENG-HUMAN-RIGHTS-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"1.1.1 Polite Language: Telephone Etiquette","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ENG-Q03', 'grade-8', 'substrand-english-g8-reading-01', 'MULTIPLE_CHOICE',
  'Which of the following is an example of a NON-PRINT (digital) text?', 'Ni ipi kati ya hizi ni mfano wa MATINI YA KIDIJITALI (non-print text)?', NULL, NULL,
  'EASY', '[{"id":"A","text":"A printed newspaper"},{"id":"B","text":"A hardcover biography book"},{"id":"C","text":"An interactive ebook on a school tablet"},{"id":"D","text":"A paper brochure on human rights"}]'::jsonb, 'C', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Non-print texts are accessed electronically on screens or audio devices, such as ebooks, web articles, and podcasts, unlike paper newspapers or brochures.', 'Matini zisizo za kuchapishwa husomwa au kusikilizwa kwa vifaa vya kielektroniki kama vile vitabu vya kidijitali kwenye kompyuta kibao badala ya karatasi.', 'Look for the text that is read on an electronic device instead of paper.', 'Tafuta chaguo linalotumia kifaa cha kielektroniki badala ya karatasi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 8 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820326188/GRADE-8-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-english/, https://opiq.co.ke/Kit/Details/128, and https://ifixafrika.co.ke/library/grade-8/english/)', '{"track":"v2","batch_id":"JIF-G8-ENG-HUMAN-RIGHTS-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"1.2.1 Extensive Reading: Independent Reading","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ENG-Q04', 'grade-8', 'substrand-english-g8-grammar-01', 'MULTIPLE_CHOICE',
  'Which of the following is a CLOSED (one-word) compound noun?', 'Ni neno lipi kati ya yafuatayo ni NOMINO AMBATA ILIYOFUNGWA (neno moja)?', NULL, NULL,
  'EASY', '[{"id":"A","text":"bus stop"},{"id":"B","text":"bookshelf"},{"id":"C","text":"mother-in-law"},{"id":"D","text":"post office"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Bookshelf'' joins ''book'' and ''shelf'' into a single word with no space or hyphen, making it a closed compound noun. The others are open or hyphenated.', '''Bookshelf'' inaunganisha ''book'' na ''shelf'' kuwa neno moja bila nafasi wala kistari, hivyo ni nomino ambata iliyofungwa tofauti na zingine.', 'Choose the noun written as one single word with no space or hyphen.', 'Chagua neno lililoandikwa kama neno moja bila nafasi wala kistari.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 8 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820326188/GRADE-8-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-english/, https://opiq.co.ke/Kit/Details/128, and https://ifixafrika.co.ke/library/grade-8/english/)', '{"track":"v2","batch_id":"JIF-G8-ENG-HUMAN-RIGHTS-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"1.3.1 Word Classes: Compound Nouns","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ENG-Q05', 'grade-8', 'substrand-english-g8-grammar-01', 'MULTIPLE_CHOICE',
  'Which sentence uses the CORRECT plural form of the compound noun?', 'Ni sentensi ipi inayotumia WINGI SAHIHI wa nomino ambata?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"Two passer-bys helped clear the footpath."},{"id":"B","text":"Two passers-by helped clear the footpath."},{"id":"C","text":"Two passer-byes helped clear the footpath."},{"id":"D","text":"Two passers-bys helped clear the footpath."}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'In hyphenated compound nouns like ''passer-by'', you pluralise the main (head) noun ''passer'' to form ''passers-by'', leaving ''by'' unchanged.', 'Katika nomino ambata yenye kistari kama ''passer-by'', tunabadilisha neno kuu ''passer'' kuwa wingi na kupata ''passers-by'' huku ''by'' ikibaki vilevile.', 'Ask yourself which word is the main noun that actually counts the people.', 'Jiulize ni sehemu ipi ya neno inayowataja watu wanaopita njiani.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 8 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820326188/GRADE-8-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-english/, https://opiq.co.ke/Kit/Details/128, and https://ifixafrika.co.ke/library/grade-8/english/)', '{"track":"v2","batch_id":"JIF-G8-ENG-HUMAN-RIGHTS-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"1.3.1 Word Classes: Compound Nouns","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ENG-Q06', 'grade-8', 'substrand-english-g8-writing-communication-01', 'MULTIPLE_CHOICE',
  'Why is it good telephone etiquette to read back a caller''s phone number before ending the call?', 'Kwa nini ni adabu njema kusoma tena namba ya simu ya mpigaji kabla ya kukata simu?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"To make the call last much longer than necessary"},{"id":"B","text":"To confirm every digit is accurate so the message can be returned"},{"id":"C","text":"To test whether the caller remembers their own name"},{"id":"D","text":"To avoid thanking the caller at the end"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Reading back key details like phone numbers and times catches hearing errors immediately and ensures the recipient can return the call without delay.', 'Kurudia namba na muda kunasaidia kugundua makosa ya usikilizaji mara moja na kuhakikisha ujumbe unafika kwa usahihi ili simu irudishwe bila shida.', 'Think about what happens if one digit is written down wrongly over the phone.', 'Fikiria nini kitatokea ikiwa tarakimu moja itaandikwa kimakosa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 8 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820326188/GRADE-8-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-english/, https://opiq.co.ke/Kit/Details/128, and https://ifixafrika.co.ke/library/grade-8/english/)', '{"track":"v2","batch_id":"JIF-G8-ENG-HUMAN-RIGHTS-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"1.1.1 Polite Language: Telephone Etiquette","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ENG-Q07', 'grade-8', 'substrand-english-g8-reading-01', 'SCENARIO',
  'Based on the passage, what responsible reading habit did Baraka demonstrate?', 'Kulingana na kifungu, ni tabia ipi ya uwajibikaji katika usomaji aliyoionyesha Baraka?', 'While researching children''s right to clean water for a class display, Baraka opened an online post on a shared tablet. The post had no author name, no publication date, and several spelling mistakes, yet it made alarming claims about a nearby river. Baraka paused and instead searched the county water board website and a printed daily newspaper, where he found dated reports written by named engineers.', 'Wakati akitafiti kuhusu haki ya watoto ya kupata maji safi kwa maonesho ya darasa, Baraka alifungua chapisho la mtandaoni kwenye kompyuta kibao. Chapisho hilo halikuwa na jina la mwandishi wala tarehe, na lilikuwa na makosa mengi ya tahajia lakini lilitoa madai ya kutisha kuhusu mto wa karibu. Baraka alitulia na badala yake akatafuta tovuti rasmi ya bodi ya maji ya kaunti na gazeti la kila siku lenye ripoti zenye tarehe na majina ya wahandisi.',
  'MEDIUM', '[{"id":"A","text":"He checked source reliability by choosing dated, authored reports over an untrustworthy post."},{"id":"B","text":"He copied the alarming post directly onto his classroom poster."},{"id":"C","text":"He stopped reading any print or digital text altogether."},{"id":"D","text":"He only trusted posts that had spelling mistakes."}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Baraka evaluated the non-print source critically, noticing missing author and date details, and verified the facts using reliable official and print reports.', 'Baraka alichunguza uaminifu wa chanzo cha kidijitali, akagundua hakina mwandishi wala tarehe, kisha akathibitisha ukweli kupitia vyanzo rasmi vya kuaminika.', 'Look at the clues that made Baraka doubt the first online post.', 'Angalia dalili zilizomfanya Baraka atilie shaka chapisho la kwanza mtandaoni.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 8 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820326188/GRADE-8-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-english/, https://opiq.co.ke/Kit/Details/128, and https://ifixafrika.co.ke/library/grade-8/english/)', '{"track":"v2","batch_id":"JIF-G8-ENG-HUMAN-RIGHTS-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"1.2.1 Extensive Reading: Independent Reading","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ENG-Q08', 'grade-8', 'substrand-english-g8-reading-01', 'SCENARIO',
  'Which conclusion is BEST supported by Zawadi''s experience in the passage?', 'Ni hitimisho lipi linaloungwa mkono VIZURI zaidi na uzoefu wa Zawadi katika kifungu?', 'During Term One, Zawadi read three texts on human rights: a printed novel about a girl who insisted on attending school, a magazine interview with a youth paralegal in Kisumu, and a short audio podcast describing disability inclusion in sports. After each one, she wrote the title, text type, one main lesson, and one new word in her reading journal. When her class held a debate on equal opportunity, Zawadi gave strong, balanced examples drawn from all three sources.', 'Katika Muhula wa Kwanza, Zawadi alisoma matini tatu kuhusu haki za binadamu: riwaya iliyochapishwa kuhusu msichana aliyepigania elimu, mahojiano ya jarida na msaidizi wa kisheria mjini Kisumu, na podikasti fupi kuhusu ushirikishwaji wa watu wenye ulemavu michezoni. Baada ya kila moja, aliandika kichwa, aina ya matini, funzo kuu, na neno moja jipya kwenye daftari lake la usomaji. Wakati darasa lilipofanya mjadala kuhusu fursa sawa, Zawadi alitoa mifano thabiti kutoka vyanzo vyote vitatu.',
  'HARD', '[{"id":"A","text":"Combining print and non-print texts with brief journal notes strengthens understanding and speaking."},{"id":"B","text":"Reading only novels gives better evidence than mixing different text formats."},{"id":"C","text":"Audio podcasts cannot teach useful lessons about human rights."},{"id":"D","text":"Writing down new vocabulary stops learners from winning debates."}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Zawadi blended print (novel, magazine) and non-print (podcast) texts and logged reflections, which helped her present rich, balanced arguments during the debate.', 'Zawadi alichanganya matini za kuchapishwa na za kidijitali pamoja na daftari la usomaji, jambo lililompa hoja imara na zenye mizani kwenye mjadala.', 'Notice how the different text types worked together to prepare her for the debate.', 'Angalia jinsi aina tofauti za matini zilivyomsaidia kujiandaa kwa mjadala.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 8 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820326188/GRADE-8-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-english/, https://opiq.co.ke/Kit/Details/128, and https://ifixafrika.co.ke/library/grade-8/english/)', '{"track":"v2","batch_id":"JIF-G8-ENG-HUMAN-RIGHTS-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"1.2.1 Extensive Reading: Independent Reading","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ENG-Q09', 'grade-8', 'substrand-english-g8-grammar-01', 'SCENARIO',
  'Which correction fixes the compound noun error in the draft?', 'Ni marekebisho yapi yanayorekebisha kosa la nomino ambata katika rasimu hiyo?', 'Read this excerpt from a Grade 8 newsletter draft:
''Three editor-in-chief attended the regional human rights summit held beside the bus stop near our school. Each participant carried a notebook and greeted every passer-by with respect.''', 'Soma dondoo hili kutoka rasimu ya jarida la Darasa la 8:
''Three editor-in-chief attended the regional human rights summit held beside the bus stop near our school. Each participant carried a notebook and greeted every passer-by with respect.''',
  'HARD', '[{"id":"A","text":"Change ''editor-in-chief'' to ''editors-in-chief''."},{"id":"B","text":"Change ''editor-in-chief'' to ''editor-in-chiefs''."},{"id":"C","text":"Change ''notebook'' to ''notesbook''."},{"id":"D","text":"Change ''bus stop'' to ''buses stop''."}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'After ''Three'', the plural is needed. Because ''editor'' is the head noun in ''editor-in-chief'', the correct plural form is ''editors-in-chief''.', 'Baada ya neno ''Three'' tunahitaji wingi. Kwa kuwa neno kuu katika ''editor-in-chief'' ni ''editor'', wingi sahihi ni ''editors-in-chief''.', 'Look right after the number ''Three'' and pluralise the main noun.', 'Angalia neno linalofuata namba ''Three'' kisha uweke neno kuu katika wingi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 8 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820326188/GRADE-8-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-english/, https://opiq.co.ke/Kit/Details/128, and https://ifixafrika.co.ke/library/grade-8/english/)', '{"track":"v2","batch_id":"JIF-G8-ENG-HUMAN-RIGHTS-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"1.3.1 Word Classes: Compound Nouns","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ENG-Q10', 'grade-8', 'substrand-english-g8-grammar-01', 'FILL_BLANK',
  'Complete the sentence with the correct plural of ''classroom'': ''All six _____ were cleaned before assembly.''', 'Kamilisha sentensi kwa wingi sahihi wa ''classroom'': ''All six _____ were cleaned before assembly.''', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["classrooms","Classrooms"]'::jsonb, 'Complete the sentence with the correct plural of ''classroom'': ''All six _____ were cleaned before assembly.''',
  '''Classroom'' is a closed compound noun, so its plural is formed simply by adding ''-s'' at the end to give ''classrooms''.', '''Classroom'' ni nomino ambata iliyofungwa (neno moja), kwa hivyo wingi wake huundwa kwa kuongeza ''-s'' mwishoni na kupata ''classrooms''.', 'Add ''-s'' to the end of this closed one-word compound noun.', 'Ongeza herufi ''-s'' mwishoni mwa nomino hii ambata ya neno moja.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 8 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820326188/GRADE-8-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-english/, https://opiq.co.ke/Kit/Details/128, and https://ifixafrika.co.ke/library/grade-8/english/)', '{"track":"v2","batch_id":"JIF-G8-ENG-HUMAN-RIGHTS-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"1.3.1 Word Classes: Compound Nouns","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ENG-Q11', 'grade-8', 'substrand-english-g8-grammar-01', 'FILL_BLANK',
  'Write the correct plural form of the hyphenated compound noun ''mother-in-law''.', 'Andika wingi sahihi wa nomino ambata yenye kistari ''mother-in-law''.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["mothers-in-law","Mothers-in-law"]'::jsonb, 'Write the correct plural form of the hyphenated compound noun ''mother-in-law''.',
  'In ''mother-in-law'', the head noun is ''mother'', so we pluralise ''mother'' to get ''mothers-in-law'', not ''mother-in-laws''.', 'Katika ''mother-in-law'', nomino kuu ni ''mother'', hivyo tunaiweka kwenye wingi na kupata ''mothers-in-law'' huku tukiweka vistari vyake.', 'Pluralise the first word—the main person—and keep the hyphens.', 'Weka neno la kwanza kwenye wingi na ubakishe vistari vyote.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 8 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820326188/GRADE-8-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-english/, https://opiq.co.ke/Kit/Details/128, and https://ifixafrika.co.ke/library/grade-8/english/)', '{"track":"v2","batch_id":"JIF-G8-ENG-HUMAN-RIGHTS-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"1.3.1 Word Classes: Compound Nouns","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ENG-Q12', 'grade-8', 'substrand-english-g8-writing-communication-01', 'TRUE_FALSE',
  'True or False: When answering a telephone call, your tone of voice matters because the caller cannot see your facial expression.', 'Kweli au Si Kweli: Unapojibu simu, sauti na lafudhi yako ni muhimu kwa sababu mpigaji hawezi kuona uso wako.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Because callers cannot see smiles or hand gestures on a voice call, a calm, friendly, and clear tone carries your politeness and respect.', 'Kwa kuwa mpigaji haoni tabasamu wala ishara za mwili kwenye simu ya sauti, sauti tulivu, ya kirafiki, na iliyo wazi ndiyo inayoonyesha heshima yako.', 'Remember what is missing during a voice call compared to a face-to-face chat.', 'Kumbuka kile kisichoonekana wakati wa mazungumzo ya simu ya sauti.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 8 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820326188/GRADE-8-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-english/, https://opiq.co.ke/Kit/Details/128, and https://ifixafrika.co.ke/library/grade-8/english/)', '{"track":"v2","batch_id":"JIF-G8-ENG-HUMAN-RIGHTS-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"1.1.1 Polite Language: Telephone Etiquette","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ENG-Q13', 'grade-8', 'substrand-english-g8-reading-01', 'TRUE_FALSE',
  'True or False: Every article posted online can be trusted as accurate even if it has no author or date.', 'Kweli au Si Kweli: Kila makala inayochapishwa mtandaoni inaweza kuaminiwa kuwa sahihi hata kama haina mwandishi wala tarehe.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Online posts without an author, publisher, or date may be outdated or misleading. Responsible readers check source reliability before sharing facts.', 'Machapisho ya mtandaoni yasiyo na mwandishi, mchapishaji, wala tarehe yanaweza kupotosha au kupitwa na wakati. Msomaji makini huthibitisha chanzo kwanza.', 'Think about what clues help you trust a digital article before citing it.', 'Fikiria dalili zinazokufanya uamini makala ya kidijitali kabla ya kuinukuu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 8 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820326188/GRADE-8-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-english/, https://opiq.co.ke/Kit/Details/128, and https://ifixafrika.co.ke/library/grade-8/english/)', '{"track":"v2","batch_id":"JIF-G8-ENG-HUMAN-RIGHTS-BATCH-001","learning_area":"English","strand":"1.2 Reading","sub_strand":"1.2.1 Extensive Reading: Independent Reading","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ENG-Q14', 'grade-8', 'substrand-english-g8-grammar-01', 'MATCHING',
  'Match each compound noun on the left with its correct form or description on the right.', 'Oanisha kila nomino ambata upande wa kushoto na umbo au maelezo yake sahihi upande wa kulia.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"blackboard","rightId":"r1","rightText":"Closed compound noun (joined as one word)"},{"id":"pair-2","leftId":"l2","leftText":"bus stop","rightId":"r2","rightText":"Open compound noun (written with a space)"},{"id":"pair-3","leftId":"l3","leftText":"editor-in-chief","rightId":"r3","rightText":"Hyphenated compound noun (joined with hyphens)"},{"id":"pair-4","leftId":"l4","leftText":"bookshelves","rightId":"r4","rightText":"Plural form of the closed noun ''bookshelf''"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  '''Blackboard'' is one joined word (closed), ''bus stop'' uses a space (open), ''editor-in-chief'' uses hyphens, and ''bookshelves'' is the plural of ''bookshelf''.', '''Blackboard'' ni neno moja lililofungwa, ''bus stop'' ina nafasi (wazi), ''editor-in-chief'' ina vistari, na ''bookshelves'' ni wingi wa ''bookshelf''.', 'Look visually at spaces, hyphens, and the plural ending ''-ves''.', 'Angalia nafasi, vistari, na mwisho wa wingi ''-ves'' kwa kila neno.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 8 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820326188/GRADE-8-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-english/, https://opiq.co.ke/Kit/Details/128, and https://ifixafrika.co.ke/library/grade-8/english/)', '{"track":"v2","batch_id":"JIF-G8-ENG-HUMAN-RIGHTS-BATCH-001","learning_area":"English","strand":"1.3 Grammar in Use","sub_strand":"1.3.1 Word Classes: Compound Nouns","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ENG-Q15', 'grade-8', 'substrand-english-g8-writing-communication-01', 'ORDERING',
  'Arrange these four steps in the BEST order for handling a polite school-office telephone call when the teacher is unavailable.', 'Panga hatua hizi nne kwa MTIRIRIKO BORA zaidi wa kupokea simu ya ofisi ya shule kwa adabu wakati mwalimu hayupo.', NULL, NULL,
  'HARD', '[{"id":"S1","text":"Answer promptly with a greeting, the school name, your name, and an offer to help."},{"id":"S2","text":"Politely explain that the teacher is unavailable and offer to take a message."},{"id":"S3","text":"Write down the caller''s name, number, time, and reason for calling."},{"id":"S4","text":"Read back the message details to confirm accuracy, then thank the caller and say goodbye."}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["S1","S2","S3","S4"]'::jsonb, '[]'::jsonb, NULL,
  'A courteous call starts with a prompt greeting, explains availability politely, records accurate message details, and ends with a read-back confirmation and goodbye.', 'Simu yenye adabu huanza na salamu na utambulisho, kueleza kutokuwepo kwa mwalimu, kuandika ujumbe kamili, na kumaliza kwa kuthibitisha maelezo na kuaga.', 'Start with picking up the ringing phone and end with confirming details and saying goodbye.', 'Anza na kupokea simu inapolia na umalizie kwa kuthibitisha maelezo na kuaga.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 8 English Curriculum Design (2024 Rationalized): https://www.scribd.com/document/820326188/GRADE-8-ENGLISH-CURRICULUM-DESIGN-compressed (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-english/, https://opiq.co.ke/Kit/Details/128, and https://ifixafrika.co.ke/library/grade-8/english/)', '{"track":"v2","batch_id":"JIF-G8-ENG-HUMAN-RIGHTS-BATCH-001","learning_area":"English","strand":"1.1 Listening and Speaking","sub_strand":"1.1.1 Polite Language: Telephone Etiquette","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;