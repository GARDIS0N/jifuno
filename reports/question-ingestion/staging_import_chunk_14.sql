-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 14 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-PTS-Q01', 'grade-8', 'substrand-pre-tech-g8-ict-business-01', 'MULTIPLE_CHOICE',
  'Which three elements make up the fire triangle needed for a fire to burn?', 'Ni mambo gani matatu yanayounda pembetatu ya moto ili moto uwake?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Fuel, heat, and oxygen"},{"id":"B","text":"Water, sand, and smoke"},{"id":"C","text":"Fuel, plastic, and water"},{"id":"D","text":"Heat, carbon dioxide, and wood"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'A fire needs fuel to burn, heat to ignite it, and oxygen from the air to keep burning. Removing any one side of this triangle prevents or stops the fire.', 'Moto unahitaji nishati (fuel), joto la kuuwasha, na oksijeni kutoka hewani ili uendelee kuwaka. Kuondoa kimoja kati ya hivyo huzima au huzuia moto.', 'Think of the three things required to light a jiko or campfire safely.', 'Fikiria mambo matatu yanayohitajika kuwasha jiko au moto wa kuni.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2024/01/GRADE.8.PRE-TECHNICAL.STUDIES.pdf (cross-checked with rationalized curriculum design mirrors: https://teachme.co.ke/tools/scheme-of-work/grade-8-pre-technical-studies/ and https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-8-Pretechnical-Studies-Curriculum-Design.pdf)', '{"track":"v2","batch_id":"JIF-G8-PTS-SAFETY-BATCH-001","learning_area":"Pre-Technical Studies","strand":"1.0 Foundations of Pre-Technical Studies","sub_strand":"1.1 Fire and Data Safety","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-PTS-Q02', 'grade-8', 'substrand-pre-tech-g8-ict-business-01', 'MULTIPLE_CHOICE',
  'Which of the following is the safest way to store flammable liquids such as varnish and methylated spirit?', 'Ni ipi njia salama zaidi ya kuhifadhi vimiminika vinavyoshika moto haraka kama vanishi na spiriti?', NULL, NULL,
  'EASY', '[{"id":"A","text":"In open tins near an electrical socket"},{"id":"B","text":"In sealed, labelled containers inside a ventilated cabinet"},{"id":"C","text":"Under a warm kitchen stove for quick access"},{"id":"D","text":"Inside a cardboard box beside dry sawdust"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Sealing and labelling flammable liquids in a ventilated cabinet prevents dangerous vapours from building up and keeps fuel safely away from sparks and heat sources.', 'Kufunga na kuweka lebo kwenye vyombo vya vimiminika hivi ndani ya kabati lenye hewa safi huzuia mvuke hatari kujikusanya na huviweka mbali na cheche na joto.', 'Flammable vapours catch fire easily, so keep containers closed and well-ventilated.', 'Mvuke unaoshika moto haraka lazima uwekwe kwenye vyombo vilivyofungwa penye hewa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2024/01/GRADE.8.PRE-TECHNICAL.STUDIES.pdf (cross-checked with rationalized curriculum design mirrors: https://teachme.co.ke/tools/scheme-of-work/grade-8-pre-technical-studies/ and https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-8-Pretechnical-Studies-Curriculum-Design.pdf)', '{"track":"v2","batch_id":"JIF-G8-PTS-SAFETY-BATCH-001","learning_area":"Pre-Technical Studies","strand":"1.0 Foundations of Pre-Technical Studies","sub_strand":"1.1 Fire and Data Safety","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-PTS-Q03', 'grade-8', 'substrand-pre-tech-g8-ict-business-01', 'MULTIPLE_CHOICE',
  'What is the main reason learners are advised to stay low to the ground when escaping a smoky room?', 'Ni ipi sababu kuu ya wanafunzi kushauriwa kutambaa chini wanapotoroka chumba chenye moshi?', NULL, NULL,
  'EASY', '[{"id":"A","text":"To find dropped textbooks easily"},{"id":"B","text":"To avoid inhaling rising toxic smoke"},{"id":"C","text":"To keep shoes clean during the drill"},{"id":"D","text":"To run faster than everyone else"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Hot smoke and toxic gases rise toward the ceiling, leaving cooler and cleaner air closer to the floor. Staying low reduces smoke inhalation during evacuation.', 'Moshi wa moto na gesi zenye sumu hupanda juu kuelekea darini, na kuacha hewa safi zaidi karibu na sakafu. Kukaa chini hupunguza kuvuta moshi hatari.', 'Remember which way hot smoke moves inside a closed room during a fire.', 'Kumbuka upande ambao moshi wa moto huelekea ndani ya chumba kilichofungwa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2024/01/GRADE.8.PRE-TECHNICAL.STUDIES.pdf (cross-checked with rationalized curriculum design mirrors: https://teachme.co.ke/tools/scheme-of-work/grade-8-pre-technical-studies/ and https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-8-Pretechnical-Studies-Curriculum-Design.pdf)', '{"track":"v2","batch_id":"JIF-G8-PTS-SAFETY-BATCH-001","learning_area":"Pre-Technical Studies","strand":"1.0 Foundations of Pre-Technical Studies","sub_strand":"1.1 Fire and Data Safety","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-PTS-Q04', 'grade-8', 'substrand-pre-tech-g8-ict-business-01', 'MULTIPLE_CHOICE',
  'Which firefighting technique works by cutting off the oxygen supply to a small fire?', 'Ni mbinu gani ya kuzima moto inayofanya kazi kwa kuzuia oksijeni kufikia moto mdogo?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"Cooling"},{"id":"B","text":"Smothering"},{"id":"C","text":"Ventilating"},{"id":"D","text":"Sparking"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Smothering covers a fire with sand, a fire blanket, foam, or CO2 so oxygen cannot reach the flames. Without oxygen, the fire triangle breaks and flames die out.', 'Kufunika (smothering) kwa mchanga, blanketi la moto au gesi ya CO2 huzuia oksijeni kufikia miali. Bila oksijeni, pembetatu ya moto huvunjika na moto huzimika.', 'Think of covering a small pan fire tightly with a fire blanket or dry sand.', 'Fikiria kufunika moto mdogo kwenye sufuria kwa blanketi la moto au mchanga mkavu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2024/01/GRADE.8.PRE-TECHNICAL.STUDIES.pdf (cross-checked with rationalized curriculum design mirrors: https://teachme.co.ke/tools/scheme-of-work/grade-8-pre-technical-studies/ and https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-8-Pretechnical-Studies-Curriculum-Design.pdf)', '{"track":"v2","batch_id":"JIF-G8-PTS-SAFETY-BATCH-001","learning_area":"Pre-Technical Studies","strand":"1.0 Foundations of Pre-Technical Studies","sub_strand":"1.1 Fire and Data Safety","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-PTS-Q05', 'grade-8', 'substrand-pre-tech-g8-ict-business-01', 'MULTIPLE_CHOICE',
  'Why is creating regular backups of important school files essential for data safety?', 'Kwa nini kuhifadhi nakala rudufu (backups) za faili muhimu za shule ni muhimu kwa usalama wa data?', NULL, NULL,
  'EASY', '[{"id":"A","text":"It makes the computer screen brighter"},{"id":"B","text":"It allows recovery if files are lost, corrupted, or stolen"},{"id":"C","text":"It replaces the need for antivirus software"},{"id":"D","text":"It lowers the monthly electricity bill"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'A backup stores an extra copy in another location, such as cloud storage or an external drive, so important work can be restored after hardware failure, malware, or theft.', 'Nakala rudufu huweka nakala nyingine mahali tofauti, kama wingu la mtandaoni au diski ya nje, ili kazi muhimu irejeshwe ikiwa kifaa kitaharibika au kuibiwa.', 'Consider what happens to your project if a laptop breaks before submission day.', 'Fikiria kitakachotokea kwa mradi wako ikiwa kompyuta itaharibika kabla ya siku ya kuwasilisha.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2024/01/GRADE.8.PRE-TECHNICAL.STUDIES.pdf (cross-checked with rationalized curriculum design mirrors: https://teachme.co.ke/tools/scheme-of-work/grade-8-pre-technical-studies/ and https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-8-Pretechnical-Studies-Curriculum-Design.pdf)', '{"track":"v2","batch_id":"JIF-G8-PTS-SAFETY-BATCH-001","learning_area":"Pre-Technical Studies","strand":"1.0 Foundations of Pre-Technical Studies","sub_strand":"1.1 Fire and Data Safety","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-PTS-Q06', 'grade-8', 'substrand-pre-tech-g8-ict-business-01', 'MULTIPLE_CHOICE',
  'Which of the following is the strongest password for a Grade 8 learner''s school portal account?', 'Ni lipi kati ya haya ndilo nenosiri imara zaidi kwa akaunti ya mwanafunzi wa Darasa la 8?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"12345678"},{"id":"B","text":"brian2012"},{"id":"C","text":"M@lima#26!Learn"},{"id":"D","text":"password"}]'::jsonb, 'C', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'A strong password mixes uppercase and lowercase letters, numbers, and special symbols and avoids easily guessed words, names, or simple number sequences.', 'Nenosiri imara huchanganya herufi kubwa, herufi ndogo, nambari, na alama maalum, na huepuka majina au mifuatano rahisi ya nambari inayoweza kukisiwa kwa urahisi.', 'Look for length plus a mix of capitals, small letters, digits, and symbols.', 'Tafuta nenosiri refu lenye mchanganyiko wa herufi kubwa, ndogo, nambari, na alama.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2024/01/GRADE.8.PRE-TECHNICAL.STUDIES.pdf (cross-checked with rationalized curriculum design mirrors: https://teachme.co.ke/tools/scheme-of-work/grade-8-pre-technical-studies/ and https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-8-Pretechnical-Studies-Curriculum-Design.pdf)', '{"track":"v2","batch_id":"JIF-G8-PTS-SAFETY-BATCH-001","learning_area":"Pre-Technical Studies","strand":"1.0 Foundations of Pre-Technical Studies","sub_strand":"1.1 Fire and Data Safety","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-PTS-Q07', 'grade-8', 'substrand-pre-tech-g8-ict-business-01', 'SCENARIO',
  'What is the safest FIRST action Kamau should take?', 'Ni hatua ipi ya KWANZA iliyo salama zaidi ambayo Kamau anapaswa kuchukua?', 'During a woodwork session, Kamau notices that a heavy sanding machine''s power cord has cracked insulation exposing bare copper wires right beside a pile of dry sawdust.', 'Wakati wa somo la useremala, Kamau anaona waya wa mashine ya kusugua mbao umechubuka na kuonyesha nyaya za shaba karibu na rundo la vumbi kavu la mbao.',
  'MEDIUM', '[{"id":"A","text":"Switch off power safely and immediately alert the teacher without touching bare wires"},{"id":"B","text":"Pour a bucket of water over the cord to keep it cool"},{"id":"C","text":"Wrap the bare copper wires loosely with masking tape and keep working"},{"id":"D","text":"Kick the sawdust closer to the machine to cushion the cable"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Exposing live wires next to dry sawdust combines an ignition hazard with combustible fuel. Reporting to the teacher after isolating power prevents both electric shock and fire.', 'Nyaya zilizo wazi karibu na vumbi la mbao huunganisha hatari ya cheche na fueli. Kumjulisha mwalimu baada ya kuzima umeme kwa usalama huzuia mshtuko na moto.', 'Never touch exposed live wires or pour water on electricity; get adult help fast.', 'Usiguse nyaya za umeme zilizo wazi wala kumwaga maji; omba msaada wa mwalimu haraka.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2024/01/GRADE.8.PRE-TECHNICAL.STUDIES.pdf (cross-checked with rationalized curriculum design mirrors: https://teachme.co.ke/tools/scheme-of-work/grade-8-pre-technical-studies/ and https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-8-Pretechnical-Studies-Curriculum-Design.pdf)', '{"track":"v2","batch_id":"JIF-G8-PTS-SAFETY-BATCH-001","learning_area":"Pre-Technical Studies","strand":"1.0 Foundations of Pre-Technical Studies","sub_strand":"1.1 Fire and Data Safety","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-PTS-Q08', 'grade-8', 'substrand-pre-tech-g8-ict-business-01', 'SCENARIO',
  'Why must the learner be stopped from pouring water, and which extinguisher type fits this fire?', 'Kwa nini mwanafunzi azuiwe kumwaga maji, na ni kizima-moto kipi kinafaa kwa moto huu?', 'A spark from a loose socket ignites a small fire inside a school computer lab power strip while the teacher grabs an extinguisher. A learner runs toward the sink holding a jug of water.', 'Cheche kutoka soketi iliyolegea inawasha moto mdogo kwenye waya wa kompyuta maabarani huku mwalimu akichukua kizima-moto. Mwanafunzi anakimbia bomba la maji kuchukua jagi la maji.',
  'HARD', '[{"id":"A","text":"Water conducts electricity causing shock; use a CO2 or dry powder extinguisher"},{"id":"B","text":"Water freezes computer screens; use a paper fan instead"},{"id":"C","text":"Water is too slow; pour cooking oil over the sparks"},{"id":"D","text":"Water removes oxygen too quickly; open all windows first"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Water conducts electricity and creates a deadly shock hazard on live equipment. Carbon dioxide (CO2) or dry powder extinguishers stop electrical fires safely without conducting current.', 'Maji hupitisha umeme na husababisha mshtuko hatari kwenye vifaa vyenye umeme. Kizima-moto cha CO2 au unga mkavu huzima moto wa umeme kwa usalama bila kupitisha mkondo.', 'Think about what happens when water meets live electric current and sockets.', 'Fikiria kinachotokea maji yanapokutana na mkondo wa umeme kwenye soketi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2024/01/GRADE.8.PRE-TECHNICAL.STUDIES.pdf (cross-checked with rationalized curriculum design mirrors: https://teachme.co.ke/tools/scheme-of-work/grade-8-pre-technical-studies/ and https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-8-Pretechnical-Studies-Curriculum-Design.pdf)', '{"track":"v2","batch_id":"JIF-G8-PTS-SAFETY-BATCH-001","learning_area":"Pre-Technical Studies","strand":"1.0 Foundations of Pre-Technical Studies","sub_strand":"1.1 Fire and Data Safety","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-PTS-Q09', 'grade-8', 'substrand-pre-tech-g8-ict-business-01', 'SCENARIO',
  'What two threats might Wanjiku be facing, and what is the best response?', 'Ni vitisho gani viwili ambavyo Wanjiku anaweza kuwa anakabili, na hatua ipi ni bora?', 'Wanjiku receives an SMS saying: ''Urgent! Your school cloud account will be deleted in 10 minutes. Click this link and enter your password now.'' Her computer also slows down with odd pop-ups.', 'Wanjiku anapokea ujumbe mfupi ukisema: ''Haraka! Akaunti yako ya shule itafutwa baada ya dakika 10. Bofya kiungo hiki na uweke nenosiri lako sasa.'' Kompyuta yake pia inapunguza kasi.',
  'HARD', '[{"id":"A","text":"Phishing and possible malware; ignore the link, disconnect, and run antivirus"},{"id":"B","text":"Full storage and low battery; share her password by SMS"},{"id":"C","text":"A normal school update; click immediately and turn off antivirus"},{"id":"D","text":"Screen brightness error; copy the link to her friends'' phones"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Urgent messages asking for passwords via suspicious links are phishing attempts, and sudden pop-ups suggest malware. Ignore the link, disconnect from the network, and run an antivirus scan.', 'Ujumbe wa dharura unaoomba nenosiri kupitia kiungo cha kutiliwa shaka ni hadaa (phishing), na madirisha ya ghafla huashiria programu hasidi. Puuza kiungo na fanya skani ya antivirus.', 'Spot the fake urgency in the SMS and remember the safe steps for pop-up threats.', 'Tambua uharaka wa uongo kwenye ujumbe na kumbuka hatua salama dhidi ya virusi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2024/01/GRADE.8.PRE-TECHNICAL.STUDIES.pdf (cross-checked with rationalized curriculum design mirrors: https://teachme.co.ke/tools/scheme-of-work/grade-8-pre-technical-studies/ and https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-8-Pretechnical-Studies-Curriculum-Design.pdf)', '{"track":"v2","batch_id":"JIF-G8-PTS-SAFETY-BATCH-001","learning_area":"Pre-Technical Studies","strand":"1.0 Foundations of Pre-Technical Studies","sub_strand":"1.1 Fire and Data Safety","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-PTS-Q10', 'grade-8', 'substrand-pre-tech-g8-ict-business-01', 'FILL_BLANK',
  'Unplugging electrical tools before maintenance helps prevent fire by eliminating an ________ source.', 'Kuchomoa vifaa vya umeme kabla ya matengenezo huzuia moto kwa kuondoa chanzo cha ________.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["ignition","Ignition"]'::jsonb, 'Unplugging electrical tools before maintenance helps prevent fire by eliminating an ________ source.',
  'Unplugging tools removes electricity and sparks that could act as an ignition (heat) source, breaking the fire triangle before any fuel can catch fire.', 'Kuchomoa vifaa huondoa umeme na cheche ambazo zingeweza kuwasha moto (ignition), hivyo kuvunja pembetatu ya moto kabla fueli yoyote haijashika moto.', 'This word names the heat or spark that starts a fire burning.', 'Neno hili la Kiingereza lina maana ya chanzo cha joto au cheche inayoanza moto.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2024/01/GRADE.8.PRE-TECHNICAL.STUDIES.pdf (cross-checked with rationalized curriculum design mirrors: https://teachme.co.ke/tools/scheme-of-work/grade-8-pre-technical-studies/ and https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-8-Pretechnical-Studies-Curriculum-Design.pdf)', '{"track":"v2","batch_id":"JIF-G8-PTS-SAFETY-BATCH-001","learning_area":"Pre-Technical Studies","strand":"1.0 Foundations of Pre-Technical Studies","sub_strand":"1.1 Fire and Data Safety","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-PTS-Q11', 'grade-8', 'substrand-pre-tech-g8-ict-business-01', 'FILL_BLANK',
  'In the PASS fire extinguisher technique, the letter ''A'' stands for ________ at the base of the fire.', 'Katika mbinu ya PASS ya kutumia kizima-moto, herufi ''A'' inasimamia ________ kwenye msingi wa moto.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["Aim","aim"]'::jsonb, 'In the PASS fire extinguisher technique, the letter ''A'' stands for ________ at the base of the fire.',
  'PASS stands for Pull the pin, Aim at the base of the fire, Squeeze the handle, and Sweep side to side. Aiming at the base attacks the fuel directly.', 'PASS maana yake ni Vuta pini (Pull), Lenga msingi wa moto (Aim), Bonyeza kipini (Squeeze), na Fagia pande zote (Sweep). Kulenga chini hushambulia fueli moja kwa moja.', 'Point the nozzle low where the flames meet the burning material.', 'Elekeza bomba chini mahali miali inapokutana na kitu kinachowaka.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2024/01/GRADE.8.PRE-TECHNICAL.STUDIES.pdf (cross-checked with rationalized curriculum design mirrors: https://teachme.co.ke/tools/scheme-of-work/grade-8-pre-technical-studies/ and https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-8-Pretechnical-Studies-Curriculum-Design.pdf)', '{"track":"v2","batch_id":"JIF-G8-PTS-SAFETY-BATCH-001","learning_area":"Pre-Technical Studies","strand":"1.0 Foundations of Pre-Technical Studies","sub_strand":"1.1 Fire and Data Safety","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-PTS-Q12', 'grade-8', 'substrand-pre-tech-g8-ict-business-01', 'TRUE_FALSE',
  'True or False: Keeping workshop exit doors unlocked and free from obstacles supports safe evacuation during a fire.', 'Kweli au Si kweli: Kuacha milango ya kutokea karakanani bila kufuli na bila vizuizi husaidia uokoaji salama moto ukitokea.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'True. Clear, unlocked exit pathways allow everyone to leave a burning or smoky room rapidly without tripping, crowding, or getting trapped inside.', 'Kweli. Njia zilizo wazi na milango isiyofungwa huruhusu kila mtu kutoka haraka chumba chenye moto au moshi bila kujikwaa wala kukwama ndani.', 'Think about what happens if desks block the only door during an alarm.', 'Fikiria kinachotokea ikiwa madawati yataziba mlango pekee wakati wa kengele ya hatari.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2024/01/GRADE.8.PRE-TECHNICAL.STUDIES.pdf (cross-checked with rationalized curriculum design mirrors: https://teachme.co.ke/tools/scheme-of-work/grade-8-pre-technical-studies/ and https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-8-Pretechnical-Studies-Curriculum-Design.pdf)', '{"track":"v2","batch_id":"JIF-G8-PTS-SAFETY-BATCH-001","learning_area":"Pre-Technical Studies","strand":"1.0 Foundations of Pre-Technical Studies","sub_strand":"1.1 Fire and Data Safety","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-PTS-Q13', 'grade-8', 'substrand-pre-tech-g8-ict-business-01', 'TRUE_FALSE',
  'True or False: Reusing the exact same simple password across every online account keeps your data safer.', 'Kweli au Si kweli: Kutumia nenosiri lilelile rahisi kwenye akaunti zako zote za mtandaoni huweka data yako salama zaidi.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'False. If someone guesses or steals one reused password, they immediately unlock all your other accounts. Always use strong, unique passwords for different services.', 'Si kweli. Mtu akijua nenosiri moja linalorudiwa, anaweza kufungua akaunti zako zote mara moja. Tumia manenosiri imara na tofauti kwa kila huduma.', 'Imagine one key opening every padlock at school and at home at once.', 'Fikiria ufunguo mmoja ukifungua kufuli zote shuleni na nyumbani kwa wakati mmoja.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2024/01/GRADE.8.PRE-TECHNICAL.STUDIES.pdf (cross-checked with rationalized curriculum design mirrors: https://teachme.co.ke/tools/scheme-of-work/grade-8-pre-technical-studies/ and https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-8-Pretechnical-Studies-Curriculum-Design.pdf)', '{"track":"v2","batch_id":"JIF-G8-PTS-SAFETY-BATCH-001","learning_area":"Pre-Technical Studies","strand":"1.0 Foundations of Pre-Technical Studies","sub_strand":"1.1 Fire and Data Safety","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-PTS-Q14', 'grade-8', 'substrand-pre-tech-g8-ict-business-01', 'MATCHING',
  'Match each data safety measure on the left with the main problem it prevents on the right.', 'Oanisha kila hatua ya usalama wa data kushoto na tatizo kuu inalolizuia kulia.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"Regular cloud backup","rightId":"r1","rightText":"Permanent data loss after theft or hard drive failure"},{"id":"pair-2","leftId":"l2","leftText":"Updated antivirus scan","rightId":"r2","rightText":"Viruses spreading from an infected USB drive"},{"id":"pair-3","leftId":"l3","leftText":"Strong unique password","rightId":"r3","rightText":"Unauthorized access to personal accounts"},{"id":"pair-4","leftId":"l4","leftText":"Ignoring suspicious SMS links","rightId":"r4","rightText":"Phishing attacks that steal private credentials"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Each security measure targets a distinct threat: backups recover lost files, antivirus catches malware, strong passwords block intruders, and caution stops phishing.', 'Kila hatua inalenga tishio maalum: nakala rudufu hurejesha faili, antivirus huondoa virusi, manenosiri imara huzuia wavamizi, na uangalifu huzuia hadaa (phishing).', 'Pair each digital habit with the specific risk it directly defends against.', 'Linganisha kila tabia ya kidijitali na hatari mahususi inayoizuia.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2024/01/GRADE.8.PRE-TECHNICAL.STUDIES.pdf (cross-checked with rationalized curriculum design mirrors: https://teachme.co.ke/tools/scheme-of-work/grade-8-pre-technical-studies/ and https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-8-Pretechnical-Studies-Curriculum-Design.pdf)', '{"track":"v2","batch_id":"JIF-G8-PTS-SAFETY-BATCH-001","learning_area":"Pre-Technical Studies","strand":"1.0 Foundations of Pre-Technical Studies","sub_strand":"1.1 Fire and Data Safety","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-PTS-Q15', 'grade-8', 'substrand-pre-tech-g8-ict-business-01', 'ORDERING',
  'Arrange the four PASS steps for operating a portable fire extinguisher in the correct order from first to last.', 'Panga hatua nne za PASS za kutumia kizima-moto kwa mpangilio sahihi kuanzia ya kwanza hadi ya mwisho.', NULL, NULL,
  'HARD', '[{"id":"step_squeeze","text":"Squeeze the handle gently to release the extinguishing agent"},{"id":"step_pull","text":"Pull the safety pin at the top of the extinguisher"},{"id":"step_sweep","text":"Sweep the nozzle slowly from side to side across the base"},{"id":"step_aim","text":"Aim the nozzle low at the base of the fire"}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["step_pull","step_aim","step_squeeze","step_sweep"]'::jsonb, '[]'::jsonb, NULL,
  'The correct PASS sequence is Pull the pin, Aim at the base, Squeeze the handle, and Sweep side to side so the agent extinguishes the burning fuel evenly.', 'Mpangilio sahihi wa PASS ni Vuta pini (Pull), Lenga msingi wa moto (Aim), Bonyeza kipini (Squeeze), na Fagia pande zote (Sweep) ili kuzima fueli inayowaka.', 'Follow the letters P-A-S-S in order: start by unlocking the safety pin.', 'Fuata herufi P-A-S-S kwa mpangilio: anza kwa kufungua pini ya usalama.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'OFFICIAL KICD: https://kicd.ac.ke/wp-content/uploads/2024/01/GRADE.8.PRE-TECHNICAL.STUDIES.pdf (cross-checked with rationalized curriculum design mirrors: https://teachme.co.ke/tools/scheme-of-work/grade-8-pre-technical-studies/ and https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-8-Pretechnical-Studies-Curriculum-Design.pdf)', '{"track":"v2","batch_id":"JIF-G8-PTS-SAFETY-BATCH-001","learning_area":"Pre-Technical Studies","strand":"1.0 Foundations of Pre-Technical Studies","sub_strand":"1.1 Fire and Data Safety","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;