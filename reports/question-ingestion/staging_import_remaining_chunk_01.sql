-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 1 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G1-CRE-Q01', 'grade-1', 'substrand-cre-g1-creation-01', 'MULTIPLE_CHOICE',
  'According to the Bible, who created you special and unique?', 'Kulingana na Biblia, ni nani aliyekuumba ukiwa maalum na wa kipekee?', NULL, NULL,
  'EASY', '[{"id":"a","text":"God"},{"id":"b","text":"A matatu"},{"id":"c","text":"A tree"},{"id":"d","text":"A book"}]'::jsonb, 'a', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Genesis 1:27 teaches that God created every boy and girl in His own image, making each child special and loved.', 'Mwanzo 1:27 inafundisha kwamba Mungu alimuumba kila mvulana na msichana kwa mfano wake, akiwapenda wote.', 'Think about who made the whole world and all people.', 'Fikiria ni nani aliyeumba ulimwengu wote na watu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)', '{"track":"v2","batch_id":"JIF-G1-CRE-CREATION-BATCH-001","learning_area":"Christian Religious Education","strand":"1.0 Creation","sub_strand":"1.1 Self-Awareness","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G1-CRE-Q02', 'grade-1', 'substrand-cre-g1-creation-01', 'MULTIPLE_CHOICE',
  'What does Isaiah 43:1 tell us that God knows about every child?', 'Isaya 43:1 inatuambia Mungu anajua nini kumhusu kila mtoto?', NULL, NULL,
  'EASY', '[{"id":"a","text":"Only their shoe size"},{"id":"b","text":"Their name"},{"id":"c","text":"Only their bag colour"},{"id":"d","text":"Nothing at all"}]'::jsonb, 'b', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Isaiah 43:1 reminds us that God knows every child personally and calls each one by name with love.', 'Isaya 43:1 inatukumbusha kuwa Mungu anamjua kila mtoto na kumwita kwa jina lake kwa upendo.', 'Think of the special word people use when greeting you.', 'Fikiria neno watu hutumia wanapokusalimia.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)', '{"track":"v2","batch_id":"JIF-G1-CRE-CREATION-BATCH-001","learning_area":"Christian Religious Education","strand":"1.0 Creation","sub_strand":"1.1 Self-Awareness","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G1-CRE-Q03', 'grade-1', 'substrand-cre-g1-creation-02', 'MULTIPLE_CHOICE',
  'Which group shows people who belong to a family?', 'Ni kundi lipi linaonyesha watu wa familia?', NULL, NULL,
  'EASY', '[{"id":"a","text":"Chairs, cups, and spoons"},{"id":"b","text":"Stones, grass, and sticks"},{"id":"c","text":"Mother, father, and children"},{"id":"d","text":"Books, pens, and bags"}]'::jsonb, 'c', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'A family is made of loving people—such as mother, father, guardians, grandparents, and children—who care for each other.', 'Familia ni watu wanaopendana na kutunzana kama mama, baba, walezi, babu, nyanya, na watoto.', 'Choose the answer that names real people who live together.', 'Chagua jibu linalotaja watu halisi wanaoishi pamoja.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)', '{"track":"v2","batch_id":"JIF-G1-CRE-CREATION-BATCH-001","learning_area":"Christian Religious Education","strand":"1.0 Creation","sub_strand":"1.2 My Family","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G1-CRE-Q04', 'grade-1', 'substrand-cre-g1-creation-02', 'MULTIPLE_CHOICE',
  'Why do families pray together at home?', 'Kwa nini familia husali pamoja nyumbani?', NULL, NULL,
  'MEDIUM', '[{"id":"a","text":"To make loud noise"},{"id":"b","text":"To break plates"},{"id":"c","text":"To skip bedtime"},{"id":"d","text":"To thank God and grow in unity"}]'::jsonb, 'd', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Praying together lets families thank God, ask for peace, and build strong love and unity inside the home.', 'Kusali pamoja huwezesha familia kumshukuru Mungu, kuomba amani, na kujenga umoja nyumbani.', 'Think about what brings peace and togetherness at home.', 'Fikiria kinacholeta amani na umoja nyumbani.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)', '{"track":"v2","batch_id":"JIF-G1-CRE-CREATION-BATCH-001","learning_area":"Christian Religious Education","strand":"1.0 Creation","sub_strand":"1.2 My Family","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G1-CRE-Q05', 'grade-1', 'substrand-cre-g1-creation-03', 'MULTIPLE_CHOICE',
  'Which of these is a plant created by God?', 'Ni kipi kati ya hivi ni mmea ulioumbwa na Mungu?', NULL, NULL,
  'MEDIUM', '[{"id":"a","text":"Goat"},{"id":"b","text":"Mango tree"},{"id":"c","text":"Chicken"},{"id":"d","text":"Cow"}]'::jsonb, 'b', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'A mango tree grows in the soil with green leaves and gives us sweet fruit. Goats, chickens, and cows are animals.', 'Mwembe hukua udongoni na majani mabichi na kutupa maembe matamu. Mbuzi, kuku, na ng''ombe ni wanyama.', 'Pick the living thing that grows in soil and gives fruit.', 'Chagua kiumbe kinachokua udongoni na kutoa matunda.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)', '{"track":"v2","batch_id":"JIF-G1-CRE-CREATION-BATCH-001","learning_area":"Christian Religious Education","strand":"1.0 Creation","sub_strand":"1.3 Creation of Plants and Animals","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G1-CRE-Q06', 'grade-1', 'substrand-cre-g1-creation-03', 'MULTIPLE_CHOICE',
  'Which action shows that a child cares for God''s creation at home?', 'Ni kitendo kipi kinaonyesha mtoto anajali uumbaji wa Mungu nyumbani?', NULL, NULL,
  'MEDIUM', '[{"id":"a","text":"Throwing wrappers on the grass"},{"id":"b","text":"Chasing chickens with stones"},{"id":"c","text":"Watering a young plant gently"},{"id":"d","text":"Breaking small tree branches"}]'::jsonb, 'c', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Watering plants gently helps them stay green and healthy, showing love and care for God''s creation.', 'Kumwagilia mmea mdogo kwa upole kunausaidia kukua vyema na kuonyesha upendo kwa uumbaji wa Mungu.', 'Look for the kind action that helps a living thing grow.', 'Tafuta kitendo chema kinachosaidia kiumbe kukua.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)', '{"track":"v2","batch_id":"JIF-G1-CRE-CREATION-BATCH-001","learning_area":"Christian Religious Education","strand":"1.0 Creation","sub_strand":"1.3 Creation of Plants and Animals","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G1-CRE-Q07', 'grade-1', 'substrand-cre-g1-creation-01', 'SCENARIO',
  'What is the kindest thing to do?', 'Ni jambo lipi jema zaidi la kufanya?', 'At break time in Eldoret, some children give a new boy a mean nickname instead of using his real name, Kiprop.', 'Wakati wa mapumziko huko Eldoret, watoto fulani wanampa mvulana mpya jina la kejeli badala ya kutumia jina lake halisi, Kiprop.',
  'EASY', '[{"id":"a","text":"Call him kindly by his real name, Kiprop"},{"id":"b","text":"Laugh at the mean nickname"},{"id":"c","text":"Refuse to play with him"},{"id":"d","text":"Hide his drawing book"}]'::jsonb, 'a', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'God knows Kiprop by his real name. Using a friend''s name kindly shows love, respect, and helps everyone feel welcome.', 'Mungu anamjua Kiprop kwa jina lake halisi. Kumwita rafiki kwa jina lake kwa upole huonyesha heshima na upendo.', 'Remember that God knows every child by their real name.', 'Kumbuka Mungu anamjua kila mtoto kwa jina lake halisi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)', '{"track":"v2","batch_id":"JIF-G1-CRE-CREATION-BATCH-001","learning_area":"Christian Religious Education","strand":"1.0 Creation","sub_strand":"1.1 Self-Awareness","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G1-CRE-Q08', 'grade-1', 'substrand-cre-g1-creation-02', 'SCENARIO',
  'Which choice best shows family unity and thankfulness before eating?', 'Ni chaguo lipi linaonyesha vyema umoja wa familia na shukrani kabla ya kula?', 'Evening falls in Kisumu. Mother sets warm chapatis and beans on the table for the family. Everyone is hungry and ready to eat.', 'Jioni imefika huko Kisumu. Mama anaweka chapati za moto na maharagwe mezani kwa ajili ya familia. Kila mtu ana njaa.',
  'HARD', '[{"id":"a","text":"Grab the biggest chapati and run away"},{"id":"b","text":"Start fighting over the cups"},{"id":"c","text":"Say a short thank-you prayer together and share the food kindly"},{"id":"d","text":"Hide the beans from little brother"}]'::jsonb, 'c', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Praying together to thank God and sharing the meal kindly shows love, unity, and gratitude in the family.', 'Kusali pamoja kumshukuru Mungu na kushiriki chakula kwa upole huonyesha upendo na umoja katika familia.', 'Choose the loving action that brings the whole family together.', 'Chagua kitendo cha upendo kinacholeta familia pamoja.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)', '{"track":"v2","batch_id":"JIF-G1-CRE-CREATION-BATCH-001","learning_area":"Christian Religious Education","strand":"1.0 Creation","sub_strand":"1.2 My Family","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G1-CRE-Q09', 'grade-1', 'substrand-cre-g1-creation-03', 'SCENARIO',
  'Which two kind steps help care for God''s creation right away?', 'Ni hatua zipi mbili njema zinazosaidia kutunza uumbaji wa Mungu mara moja?', 'After eating a sweet mango at home, Talia sees a paper wrapper on the compound grass and a dry little flower next to the door.', 'Baada ya kula embe tamu nyumbani, Talia anaona karatasi juu ya nyasi na ua dogo kavu karibu na mlango.',
  'HARD', '[{"id":"a","text":"Throw more paper on the grass and kick the flower"},{"id":"b","text":"Put the wrapper in a bin and water the flower gently with a grown-up"},{"id":"c","text":"Leave everything dirty and pull off the leaves"},{"id":"d","text":"Step on the little flower pot"}]'::jsonb, 'b', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Putting litter in a bin keeps the home clean, and gently watering the flower helps God''s plant grow strong.', 'Kuweka takataka kwenye pipa huweka nyumba safi, na kumwagilia ua kwa upole kunasaidia mmea kukua.', 'Think how to make the compound clean and help the flower live.', 'Fikiria jinsi ya kusafisha uwanja na kusaidia ua kukua.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)', '{"track":"v2","batch_id":"JIF-G1-CRE-CREATION-BATCH-001","learning_area":"Christian Religious Education","strand":"1.0 Creation","sub_strand":"1.3 Creation of Plants and Animals","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G1-CRE-Q10', 'grade-1', 'substrand-cre-g1-creation-01', 'FILL_BLANK',
  'In Genesis 1:27, God created human beings as boys and ___.', 'Katika Mwanzo 1:27, Mungu aliumba binadamu wakiwa wavulana na ___.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["girls","Girls"]'::jsonb, 'In Genesis 1:27, God created human beings as boys and ___.',
  'Genesis 1:27 teaches that God created both male and female—boys and girls—in His own image.', 'Mwanzo 1:27 inafundisha kwamba Mungu aliumba wavulana na wasichana wote kwa mfano wake.', 'Who goes together with boys in your class?', 'Nani wanakuwa pamoja na wavulana darasani?',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)', '{"track":"v2","batch_id":"JIF-G1-CRE-CREATION-BATCH-001","learning_area":"Christian Religious Education","strand":"1.0 Creation","sub_strand":"1.1 Self-Awareness","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G1-CRE-Q11', 'grade-1', 'substrand-cre-g1-creation-02', 'FILL_BLANK',
  'Talking to God to say thank you or ask for help is called ___.', 'Kuzungumza na Mungu kumshukuru au kuomba msaada kunaitwa ___.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["prayer","Prayer","praying"]'::jsonb, 'Talking to God to say thank you or ask for help is called ___.',
  'Prayer is how we talk to God every day, alone or together with our loving family.', 'Maombi ni njia ya kuzungumza na Mungu kila siku, peke yetu au pamoja na familia yetu.', 'Starts with ''p'' and families do it before meals or sleep.', 'Kwa Kiingereza huanza na herufi ''p''.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)', '{"track":"v2","batch_id":"JIF-G1-CRE-CREATION-BATCH-001","learning_area":"Christian Religious Education","strand":"1.0 Creation","sub_strand":"1.2 My Family","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G1-CRE-Q12', 'grade-1', 'substrand-cre-g1-creation-01', 'TRUE_FALSE',
  'True or False: God knows every child by their name.', 'Kweli au Si kweli: Mungu anamjua kila mtoto kwa jina lake.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'True. Isaiah 43:1 teaches that God calls each of us personally by name because we are special to Him.', 'Kweli. Isaya 43:1 inafundisha kuwa Mungu humwita kila mmoja wetu kwa jina lake kwa sababu sisi ni maalum.', 'Remember the Bible verse in Isaiah 43:1 from Lesson 1.', 'Kumbuka mstari wa Biblia wa Isaya 43:1 kutoka Somo la 1.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)', '{"track":"v2","batch_id":"JIF-G1-CRE-CREATION-BATCH-001","learning_area":"Christian Religious Education","strand":"1.0 Creation","sub_strand":"1.1 Self-Awareness","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G1-CRE-Q13', 'grade-1', 'substrand-cre-g1-creation-02', 'TRUE_FALSE',
  'True or False: Sharing food and toys at home causes fights inside a family.', 'Kweli au Si kweli: Kushiriki chakula na vichezeo nyumbani husababisha ugomvi katika familia.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'False. Sharing food, books, and toys kindly builds peace, love, and unity inside the family.', 'Si kweli. Kushiriki chakula, vitabu, na vichezeo kwa upole hujenga amani, upendo, na umoja katika familia.', 'Think how your family feels when you share happily.', 'Fikiria jinsi familia inavyohisi mnaposhiriki kwa furaha.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)', '{"track":"v2","batch_id":"JIF-G1-CRE-CREATION-BATCH-001","learning_area":"Christian Religious Education","strand":"1.0 Creation","sub_strand":"1.2 My Family","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G1-CRE-Q14', 'grade-1', 'substrand-cre-g1-creation-03', 'MATCHING',
  'Match each item from God''s creation to the right group or use.', 'Oanisha kila kitu cha uumbaji wa Mungu na kundi au kazi yake sahihi.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"Maize plant","rightId":"r1","rightText":"Plant that gives us food"},{"id":"pair-2","leftId":"l2","leftText":"Cow","rightId":"r2","rightText":"Animal that gives us milk"},{"id":"pair-3","leftId":"l3","leftText":"Litter bin","rightId":"r3","rightText":"Helps keep our home clean"},{"id":"pair-4","leftId":"l4","leftText":"Family prayer","rightId":"r4","rightText":"Brings unity and thanks God"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Maize gives food, cows give milk, bins keep our compound clean, and prayer unites our family before God.', 'Mahindi hutupa chakula, ng''ombe hutupa maziwa, pipa huweka nyumba safi, na maombi huunganisha familia.', 'Pair each plant, animal, bin, and prayer with what it does.', 'Oanisha kila mmea, mnyama, pipa, na maombi na kazi yake.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)', '{"track":"v2","batch_id":"JIF-G1-CRE-CREATION-BATCH-001","learning_area":"Christian Religious Education","strand":"1.0 Creation","sub_strand":"1.3 Creation of Plants and Animals","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G1-CRE-Q15', 'grade-1', 'substrand-cre-g1-creation-03', 'ORDERING',
  'Put these steps for caring for a small home plant in the right order from first to last.', 'Panga hatua hizi za kutunza mmea mdogo nyumbani kwa mpangilio sahihi kuanzia ya kwanza hadi ya mwisho.', NULL, NULL,
  'HARD', '[{"id":"step_3","text":"Water the plant gently with a small cup"},{"id":"step_1","text":"Find the dry little plant with a grown-up"},{"id":"step_4","text":"Wash your hands with soap and clean water"},{"id":"step_2","text":"Fill a small cup with clean water"}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["step_1","step_2","step_3","step_4"]'::jsonb, '[]'::jsonb, NULL,
  'First find the plant with an adult, fill a cup, water gently, and always finish by washing hands with soap and water.', 'Kwanza muone mmea na mtu mzima, jaza kikombe maji, mwagilia kwa upole, na maliza kwa kunawa mikono.', 'Start by spotting the plant, and finish with clean hands.', 'Anza kwa kuona mmea na maliza kwa mikono safi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2017/10/Volume-3-curriculum-designs-September-2017.pdf (cross-checked with 2024 rationalized mirror: https://teachersupdates.co.ke/curriculum-designs/grade-1/christian-religious-education)', '{"track":"v2","batch_id":"JIF-G1-CRE-CREATION-BATCH-001","learning_area":"Christian Religious Education","strand":"1.0 Creation","sub_strand":"1.3 Creation of Plants and Animals","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;