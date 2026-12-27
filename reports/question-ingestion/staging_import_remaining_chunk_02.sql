-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 2 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-SS-Q01', 'grade-7', 'substrand-social-g7-personal-development-01', 'MULTIPLE_CHOICE',
  'What is the best definition of self exploration?', 'Ni ipi maana sahihi ya kujitambua (self exploration)?', NULL, NULL,
  'EASY', '[{"id":"a","text":"Honestly discovering your strengths, talents, interests, and values"},{"id":"b","text":"Copying every habit your closest friend has"},{"id":"c","text":"Avoiding new clubs and school activities"},{"id":"d","text":"Comparing yourself unfairly to strangers online"}]'::jsonb, 'a', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Self exploration is the thoughtful process of understanding your own talents, interests, values, and areas for growth.', 'Kujitambua ni mchakato wa kweli wa kugundua vipaji, mapendeleo, maadili, na maeneo unayotaka kuboresha.', 'Think about learning who you are from the inside out.', 'Fikiria kujijua mwenyewe kwa uaminifu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — PARTIALLY_VERIFIED third-party mirror; note edition variance across mirrors', '{"track":"v2","batch_id":"JIF-G7-SS-PERSONAL-DEV-BATCH-001","learning_area":"Social Studies","strand":"1.0 Personal Development","sub_strand":"1.1 Self Exploration","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-SS-Q02', 'grade-7', 'substrand-social-g7-personal-development-01', 'MULTIPLE_CHOICE',
  'Which item is the best example of a learned skill rather than a natural talent?', 'Ni kipi mfano bora wa ujuzi uliopatikana kwa kujifunza badala ya kipaji cha asili?', NULL, NULL,
  'EASY', '[{"id":"a","text":"Naturally humming tunes easily as a child"},{"id":"b","text":"Typing accurately after weeks of steady practice"},{"id":"c","text":"Feeling curious about Kenyan wildlife"},{"id":"d","text":"Enjoying weekend storytelling with grandparents"}]'::jsonb, 'b', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Learned skills are built deliberately through instruction, repetition, and practice—just like accurate keyboard typing.', 'Ujuzi wa kujifunza hujengwa kwa mafunzo na mazoezi ya mara kwa mara, kama kuchapa kwa usahihi kwenye kibodi.', 'Look for the option created through repeated training.', 'Tafuta jibu linalohusisha mazoezi ya wiki nyingi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — PARTIALLY_VERIFIED third-party mirror; note edition variance across mirrors', '{"track":"v2","batch_id":"JIF-G7-SS-PERSONAL-DEV-BATCH-001","learning_area":"Social Studies","strand":"1.0 Personal Development","sub_strand":"1.1 Self Exploration","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-SS-Q03', 'grade-7', 'substrand-social-g7-personal-development-01', 'MULTIPLE_CHOICE',
  'Which personal value means doing what is right even when nobody is watching you?', 'Ni thamani ipi binafsi inayomaanisha kutenda lililo sahihi hata wakati hakuna anayekuona?', NULL, NULL,
  'EASY', '[{"id":"a","text":"Arrogance"},{"id":"b","text":"Jealousy"},{"id":"c","text":"Integrity"},{"id":"d","text":"Carelessness"}]'::jsonb, 'c', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Integrity is steadfast honesty—making the right, fair choice whether someone is watching or not.', 'Uadilifu (integrity) ni uaminifu thabiti—kuchagua lililo sahihi hata ukiwa peke yako.', 'Think of the word closely linked with honesty and trust.', 'Fikiria neno linalohusiana na uaminifu na tabia njema.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — PARTIALLY_VERIFIED third-party mirror; note edition variance across mirrors', '{"track":"v2","batch_id":"JIF-G7-SS-PERSONAL-DEV-BATCH-001","learning_area":"Social Studies","strand":"1.0 Personal Development","sub_strand":"1.1 Self Exploration","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-SS-Q04', 'grade-7', 'substrand-social-g7-personal-development-01', 'MULTIPLE_CHOICE',
  'Which statement best describes healthy self-esteem?', 'Ni kauli ipi inayoeleza vyema kujiamini kwa afya (healthy self-esteem)?', NULL, NULL,
  'MEDIUM', '[{"id":"a","text":"Believing you are better than every classmate"},{"id":"b","text":"Refusing to listen to any teacher feedback"},{"id":"c","text":"Feeling ashamed whenever you make one mistake"},{"id":"d","text":"Valuing yourself fairly while respecting others and learning from feedback"}]'::jsonb, 'd', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Healthy self-esteem balances self-worth with humility, respect for peers, and openness to constructive feedback.', 'Kujiamini kwa afya huweka usawa kati ya kujithamini, kuwaheshimu wengine, na kupokea maoni ya kujenga.', 'Choose the balanced option that avoids both pride and shame.', 'Chagua jibu lenye usawa lisilo na majivuno wala aibu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — PARTIALLY_VERIFIED third-party mirror; note edition variance across mirrors', '{"track":"v2","batch_id":"JIF-G7-SS-PERSONAL-DEV-BATCH-001","learning_area":"Social Studies","strand":"1.0 Personal Development","sub_strand":"1.1 Self Exploration","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-SS-Q05', 'grade-7', 'substrand-social-g7-personal-development-01', 'MULTIPLE_CHOICE',
  'What is the main purpose of constructive feedback from a teacher or mentor?', 'Ni lipi lengo kuu la maoni ya kujenga kutoka kwa mwalimu au mshauri?', NULL, NULL,
  'MEDIUM', '[{"id":"a","text":"To embarrass learners in front of peers"},{"id":"b","text":"To give helpful advice that improves a skill or habit"},{"id":"c","text":"To stop students from trying new clubs"},{"id":"d","text":"To force everyone into the same career"}]'::jsonb, 'b', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Constructive feedback points out specific ways to improve respectfully rather than attacking a learner''s worth.', 'Maoni ya kujenga hutoa ushauri maalum wa kuboresha ujuzi kwa heshima badala ya kumkosoa mtu vibaya.', 'Notice the word ''constructive''—it means building up.', 'Neno ''kujenga'' linamaanisha kusaidia kukua.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — PARTIALLY_VERIFIED third-party mirror; note edition variance across mirrors', '{"track":"v2","batch_id":"JIF-G7-SS-PERSONAL-DEV-BATCH-001","learning_area":"Social Studies","strand":"1.0 Personal Development","sub_strand":"1.1 Self Exploration","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-SS-Q06', 'grade-7', 'substrand-social-g7-personal-development-01', 'MULTIPLE_CHOICE',
  'Who is the most suitable mentor for reviewing a Grade 7 personal development plan?', 'Nani anafaa zaidi kuwa mshauri wa kukagua mpango wako wa maendeleo binafsi darasa la 7?', NULL, NULL,
  'MEDIUM', '[{"id":"a","text":"An anonymous stranger in an online chat"},{"id":"b","text":"A friend who skips homework regularly"},{"id":"c","text":"A trusted parent, guardian, or teacher"},{"id":"d","text":"Nobody—growth plans must never be discussed"}]'::jsonb, 'c', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Trusted parents, guardians, and teachers offer safe, reliable guidance and encouragement tailored to your goals.', 'Mzazi, mlezi, au mwalimu anayeaminika hutoa mwongozo salama na wa kutia moyo unaoendana na malengo yako.', 'Pick the safe, experienced adult who knows you well.', 'Chagua mtu mzima salama na mwenye uzoefu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — PARTIALLY_VERIFIED third-party mirror; note edition variance across mirrors', '{"track":"v2","batch_id":"JIF-G7-SS-PERSONAL-DEV-BATCH-001","learning_area":"Social Studies","strand":"1.0 Personal Development","sub_strand":"1.1 Self Exploration","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-SS-Q07', 'grade-7', 'substrand-social-g7-personal-development-01', 'SCENARIO',
  'Which school club best matches Amani''s combination of interests and strengths?', 'Ni klabu ipi shuleni inayolingana vyema na mapendeleo na nguvu za Amani?', 'In Meru, Amani loves reading books about animals, easily remembers local tree names, and often organizes clean-up tasks during club meetings.', 'Huko Meru, Amani anapenda kusoma vitabu kuhusu wanyama, anakumbuka kwa urahisi majina ya miti ya kienyeji, na hupanga shughuli za usafi katika klabu.',
  'EASY', '[{"id":"a","text":"Environmental / Wildlife Club"},{"id":"b","text":"Indoor Chess Only Club"},{"id":"c","text":"Skipping Practice Club"},{"id":"d","text":"Silent Reading Alone"}]'::jsonb, 'a', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Loving animals, knowing local trees, and leading clean-ups fit the Environmental or Wildlife Club naturally.', 'Kupenda wanyama, kufahamu miti, na kuongoza usafi kunalingana vyema na Klabu ya Mazingira au Wanyamapori.', 'Match nature interest plus organizing leadership.', 'Oanisha upendo wa mazingira na uongozi wa vikundi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — PARTIALLY_VERIFIED third-party mirror; note edition variance across mirrors', '{"track":"v2","batch_id":"JIF-G7-SS-PERSONAL-DEV-BATCH-001","learning_area":"Social Studies","strand":"1.0 Personal Development","sub_strand":"1.1 Self Exploration","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-SS-Q08', 'grade-7', 'substrand-social-g7-personal-development-01', 'SCENARIO',
  'Which response best shows empathy and healthy respect for Brian''s self-esteem?', 'Ni jibu lipi linaloonyesha vyema huruma na heshima kwa kujiamini kwa Brian?', 'During a Grade 7 group presentation in Mombasa, Brian stutters nervously while reading his slide. A couple of classmates begin giggling softly at the back.', 'Wakati wa uwasilishaji wa kundi darasa la 7 huko Mombasa, Brian anapata woga na kusita akisoma slaidi yake. Wanafunzi wachache wanaanza kucheka kwa siri nyuma.',
  'HARD', '[{"id":"a","text":"Join the giggling so everyone relaxes"},{"id":"b","text":"Grab the paper out of Brian''s hands mid-sentence"},{"id":"c","text":"Listen calmly, stop peer teasing politely, and encourage Brian afterward"},{"id":"d","text":"Tell the teacher Brian should never present again"}]'::jsonb, 'c', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Listening respectfully, discouraging teasing, and offering kind encouragement protect Brian''s dignity and build confidence.', 'Kusikiliza kwa utulivu, kuzuia kejeli kwa heshima, na kumtia moyo Brian baadaye hulinda heshima na kujiamini kwake.', 'Think how you would wish to be treated if you felt nervous.', 'Fikiria jinsi ungependa kutendewa ukiwa na woga.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — PARTIALLY_VERIFIED third-party mirror; note edition variance across mirrors', '{"track":"v2","batch_id":"JIF-G7-SS-PERSONAL-DEV-BATCH-001","learning_area":"Social Studies","strand":"1.0 Personal Development","sub_strand":"1.1 Self Exploration","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-SS-Q09', 'grade-7', 'substrand-social-g7-personal-development-01', 'SCENARIO',
  'What is the wisest personal development step Faith should take?', 'Ni hatua ipi ya busara zaidi ambayo Faith anapaswa kuchukua?', 'Faith set a goal to read for 20 minutes every evening, but on Wednesday she got home late from helping her family and missed her reading time. On Thursday she wonders whether to quit completely.', 'Faith alijiwekea lengo la kusoma dakika 20 kila jioni, lakini Jumatano alichelewa kurudi nyumbani akisaidia familia yake na akakosa muda wa kusoma. Alhamisi anajiuliza kama aache kabisa.',
  'HARD', '[{"id":"a","text":"Throw away her goal card immediately"},{"id":"b","text":"Resume her 20-minute habit on Thursday and review her evening schedule flexibly"},{"id":"c","text":"Stay awake until midnight reading to punish herself"},{"id":"d","text":"Never set another study goal in Grade 7"}]'::jsonb, 'b', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'One missed day does not erase progress; resuming calmly and adjusting the schedule builds lasting resilience and consistency.', 'Kukosa siku moja hakufuti maendeleo; kuendelea Alhamisi na kurekebisha ratiba hujenga ustahimilivu na uthabiti.', 'Progress review means adjusting—not quitting after one bump.', 'Kukagua maendeleo ni kurekebisha, si kuacha kabisa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — PARTIALLY_VERIFIED third-party mirror; note edition variance across mirrors', '{"track":"v2","batch_id":"JIF-G7-SS-PERSONAL-DEV-BATCH-001","learning_area":"Social Studies","strand":"1.0 Personal Development","sub_strand":"1.1 Self Exploration","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-SS-Q10', 'grade-7', 'substrand-social-g7-personal-development-01', 'FILL_BLANK',
  'A natural aptitude that helps you pick up an activity quickly is called a ___.', 'Uwezo wa asili unaokusaidia kujifunza shughuli fulani haraka unaitwa ___.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["talent","Talent"]'::jsonb, 'A natural aptitude that helps you pick up an activity quickly is called a ___.',
  'A talent is an innate strength or aptitude that shines even brighter with steady practice and mentorship.', 'Kipaji (talent) ni uwezo wa asili ambao hung''aa zaidi kupitia mazoezi na ushauri mzuri.', 'Starts with ''t'' and differs from a purely learned skill.', 'Kwa Kiingereza huanza na herufi ''t''.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — PARTIALLY_VERIFIED third-party mirror; note edition variance across mirrors', '{"track":"v2","batch_id":"JIF-G7-SS-PERSONAL-DEV-BATCH-001","learning_area":"Social Studies","strand":"1.0 Personal Development","sub_strand":"1.1 Self Exploration","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-SS-Q11', 'grade-7', 'substrand-social-g7-personal-development-01', 'FILL_BLANK',
  'Understanding and caring about how another person feels is called ___.', 'Kuelewa na kujali jinsi mtu mwingine anavyohisi kunaitwa ___.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["empathy","Empathy"]'::jsonb, 'Understanding and caring about how another person feels is called ___.',
  'Empathy strengthens friendships and prevents bullying by helping us imagine another person''s perspective.', 'Huruma (empathy) huimarisha urafiki na kuzuia uonevu kwa kutusaidia kuelewa mtazamo wa wengine.', 'A 7-letter value starting with ''e'' about sharing feelings.', 'Neno la Kiingereza lenye herufi 7 linaloanza na ''e''.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — PARTIALLY_VERIFIED third-party mirror; note edition variance across mirrors', '{"track":"v2","batch_id":"JIF-G7-SS-PERSONAL-DEV-BATCH-001","learning_area":"Social Studies","strand":"1.0 Personal Development","sub_strand":"1.1 Self Exploration","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-SS-Q12', 'grade-7', 'substrand-social-g7-personal-development-01', 'TRUE_FALSE',
  'True or False: Healthy self-esteem means refusing to admit mistakes or ask for help.', 'Kweli au Si kweli: Kujiamini kwa afya kunamaanisha kukataa kukiri makosa au kuomba msaada.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'False. Healthy self-esteem stays humble—it welcomes honest feedback and sees mistakes as normal steps in learning.', 'Si kweli. Kujiamini kwa afya hupokea maoni ya kujenga na huona makosa kama sehemu ya kawaida ya kujifunza.', 'Think whether proud refusal helps someone learn faster.', 'Fikiria kama kiburi kinamsaidia mtu kujifunza.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — PARTIALLY_VERIFIED third-party mirror; note edition variance across mirrors', '{"track":"v2","batch_id":"JIF-G7-SS-PERSONAL-DEV-BATCH-001","learning_area":"Social Studies","strand":"1.0 Personal Development","sub_strand":"1.1 Self Exploration","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-SS-Q13', 'grade-7', 'substrand-social-g7-personal-development-01', 'TRUE_FALSE',
  'True or False: Personal values such as integrity and respect help guide responsible decisions in school.', 'Kweli au Si kweli: Maadili binafsi kama uadilifu na heshima husaidia kuongoza maamuzi ya uwajibikaji shuleni.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'True. Strong personal values anchor honest conduct, teamwork, and healthy peer relationships.', 'Kweli. Maadili imara huongoza uaminifu, ushirikiano, na uhusiano mzuri kati ya wanafunzi.', 'Consider how honesty and respect affect daily choices.', 'Fikiria jinsi uaminifu na heshima huathiri maamuzi ya kila siku.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — PARTIALLY_VERIFIED third-party mirror; note edition variance across mirrors', '{"track":"v2","batch_id":"JIF-G7-SS-PERSONAL-DEV-BATCH-001","learning_area":"Social Studies","strand":"1.0 Personal Development","sub_strand":"1.1 Self Exploration","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-SS-Q14', 'grade-7', 'substrand-social-g7-personal-development-01', 'MATCHING',
  'Match each personal development term with its correct description.', 'Oanisha kila dhana ya maendeleo binafsi na maelezo yake sahihi.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"Talent","rightId":"r1","rightText":"Natural ability picked up easily"},{"id":"pair-2","leftId":"l2","leftText":"Interest","rightId":"r2","rightText":"Topic or hobby you enjoy exploring"},{"id":"pair-3","leftId":"l3","leftText":"Integrity","rightId":"r3","rightText":"Doing what is right even when unwatched"},{"id":"pair-4","leftId":"l4","leftText":"Mentor","rightId":"r4","rightText":"Trusted adult who guides and encourages"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Each term describes a distinct pillar of personal development: aptitude, curiosity, honesty, and trusted guidance.', 'Kila dhana inaeleza nguzo maalum ya maendeleo binafsi: kipaji, mapendeleo, uadilifu, na mshauri.', 'Pair each key term with its exact everyday meaning.', 'Oanisha kila neno na maana yake ya kila siku.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — PARTIALLY_VERIFIED third-party mirror; note edition variance across mirrors', '{"track":"v2","batch_id":"JIF-G7-SS-PERSONAL-DEV-BATCH-001","learning_area":"Social Studies","strand":"1.0 Personal Development","sub_strand":"1.1 Self Exploration","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-SS-Q15', 'grade-7', 'substrand-social-g7-personal-development-01', 'ORDERING',
  'Arrange the four steps of turning self exploration into personal growth from first to last.', 'Panga hatua nne za kubadilisha kujitambua kuwa maendeleo binafsi kuanzia ya kwanza hadi ya mwisho.', NULL, NULL,
  'HARD', '[{"id":"step_3","text":"Set one realistic, measurable weekly goal"},{"id":"step_1","text":"Discover your honest talents, interests, and values"},{"id":"step_4","text":"Review progress with a mentor and adjust as needed"},{"id":"step_2","text":"Explore matching clubs, service roles, and career options"}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["step_1","step_2","step_3","step_4"]'::jsonb, '[]'::jsonb, NULL,
  'Self-awareness comes first, then exploring options, setting one realistic goal, and finally reviewing progress with a mentor.', 'Kujitambua huanza kwanza, kisha kuchunguza chaguo, kuweka lengo halisi, na mwisho kukagua maendeleo na mshauri.', 'Begin by knowing yourself, and finish by checking your progress.', 'Anza kwa kujijua na maliza kwa kukagua maendeleo.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-SS (https://mwalimuprime.co.ke/blog/grade-7-social-studies-scheme-of-work-three-terms/) — PARTIALLY_VERIFIED third-party mirror; note edition variance across mirrors', '{"track":"v2","batch_id":"JIF-G7-SS-PERSONAL-DEV-BATCH-001","learning_area":"Social Studies","strand":"1.0 Personal Development","sub_strand":"1.1 Self Exploration","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;