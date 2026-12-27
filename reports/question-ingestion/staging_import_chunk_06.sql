-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 6 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-SCITECH-Q01', 'grade-6', 'substrand-g6-sci-u1', 'MULTIPLE_CHOICE',
  'Which fungus is commonly used in baking to make bread and mandazi dough rise?', 'Ni kuvu ipi inayotumika mara nyingi katika kuoka ili kufanya unga wa mkate na mandazi uumuke?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Toadstool"},{"id":"B","text":"Yeast"},{"id":"C","text":"Bread mould"},{"id":"D","text":"Puffball"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Yeast is a single-celled fungus that ferments sugar in dough and releases carbon dioxide gas bubbles, causing bread and mandazi to rise softly.', 'Hamira (yeast) ni kuvu ya seli moja inayochachusha sukari kwenye unga na kutoa gesi ya kaboni dioksidi inayofanya mkate na mandazi uumuke vizuri.', 'Think of the tiny dry granules bakers mix into warm flour and water.', 'Fikiria punje ndogo ambazo waokaji huchanganya na unga na maji ya uvuguvugu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 6 Rationalized Science and Technology Curriculum Design (KICD): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.6.SCIENCE.pdf (cross-checked with https://www.scribd.com/document/820603958/GRADE-6-SCIENCE-TECH-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7030/grade-6-rationalized-science-and-technology-curriculum-design/, and https://masomo.africanaarticles.co.ke/grade6/grade6/science/integratedscience.html)', '{"track":"v2","batch_id":"JIF-G6-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.1 Fungi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-SCITECH-Q02', 'grade-6', 'substrand-g6-sci-u1', 'MULTIPLE_CHOICE',
  'Why can fungi NOT make their own food like green plants do?', 'Kwa nini kuvu HAZIWEZI kujitengenezea chakula chake kama mimea ya kijani?', NULL, NULL,
  'EASY', '[{"id":"A","text":"They lack chlorophyll needed for photosynthesis"},{"id":"B","text":"They can run away from sunlight"},{"id":"C","text":"They only grow inside solid rock"},{"id":"D","text":"They breathe only underwater"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Fungi have no green chlorophyll pigment, so they cannot perform photosynthesis; instead, they absorb nutrients from decaying or living matter.', 'Kuvu hazina umbijani (chlorophyll), hivyo haziwezi kufanya usanisinuru; badala yake hufyonza virutubisho kutoka vitu vilivyooza au vilivyo hai.', 'Remember the green pigment leaves use to trap sunlight energy.', 'Kumbuka rangi ya kijani inayotumiwa na majani kunasa mwanga wa jua.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 6 Rationalized Science and Technology Curriculum Design (KICD): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.6.SCIENCE.pdf (cross-checked with https://www.scribd.com/document/820603958/GRADE-6-SCIENCE-TECH-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7030/grade-6-rationalized-science-and-technology-curriculum-design/, and https://masomo.africanaarticles.co.ke/grade6/grade6/science/integratedscience.html)', '{"track":"v2","batch_id":"JIF-G6-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.1 Fungi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-SCITECH-Q03', 'grade-6', 'substrand-g6-sci-u1', 'MULTIPLE_CHOICE',
  'What feature do ALL invertebrates share?', 'Ni sifa ipi ambayo wanyama WOTE wasio na uti wa mgongo (invertebrates) wanafanana?', NULL, NULL,
  'EASY', '[{"id":"A","text":"They all have wings for flying"},{"id":"B","text":"They do not have a backbone"},{"id":"C","text":"They all have eight legs"},{"id":"D","text":"They all live strictly in the ocean"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'By definition, invertebrates are animals without a backbone (vertebral column), unlike vertebrates such as fish, birds, reptiles, and mammals.', 'Kwa ufafanuzi, wanyama hawa hawana uti wa mgongo, tofauti na wanyama wenye uti wa mgongo kama samaki, ndege, watambaazi, na mamalia.', 'Focus on the main bone structure running down the back of vertebrates.', 'Zingatia mfupa mkuu ulioko mgongoni mwa wanyama kama samaki na binadamu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 6 Rationalized Science and Technology Curriculum Design (KICD): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.6.SCIENCE.pdf (cross-checked with https://www.scribd.com/document/820603958/GRADE-6-SCIENCE-TECH-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7030/grade-6-rationalized-science-and-technology-curriculum-design/, and https://masomo.africanaarticles.co.ke/grade6/grade6/science/integratedscience.html)', '{"track":"v2","batch_id":"JIF-G6-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.2 Invertebrates","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-SCITECH-Q04', 'grade-6', 'substrand-g6-sci-u1', 'MULTIPLE_CHOICE',
  'How many legs does a typical INSECT such as a honeybee or housefly have?', 'MDUDU (insect) wa kawaida kama nyuki au nzi ana miguu mingapi?', NULL, NULL,
  'EASY', '[{"id":"A","text":"4 legs"},{"id":"B","text":"6 legs"},{"id":"C","text":"8 legs"},{"id":"D","text":"10 legs"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Insects have 6 legs (three pairs) and three main body parts: head, thorax, and abdomen. Spiders and ticks (arachnids) have 8 legs.', 'Wadudu wana miguu 6 (jozi tatu) na sehemu tatu kuu za mwili: kichwa, kifua, na tumbo. Buibui na kupe wana miguu 8.', 'Remember insects have three pairs of jointed legs—count them in twos.', 'Kumbuka wadudu wana jozi tatu za miguu—hesabu mbili mbili.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 6 Rationalized Science and Technology Curriculum Design (KICD): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.6.SCIENCE.pdf (cross-checked with https://www.scribd.com/document/820603958/GRADE-6-SCIENCE-TECH-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7030/grade-6-rationalized-science-and-technology-curriculum-design/, and https://masomo.africanaarticles.co.ke/grade6/grade6/science/integratedscience.html)', '{"track":"v2","batch_id":"JIF-G6-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.2 Invertebrates","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-SCITECH-Q05', 'grade-6', 'substrand-g6-sci-u3', 'MULTIPLE_CHOICE',
  'Which blood vessel type has thick walls, carries blood AWAY from the heart under high pressure, and has no valves?', 'Ni aina ipi ya mshipa wa damu yenye kuta nene, hubeba damu KUTOKA moyoni kwa shinikizo kubwa, na haina vali?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"Veins"},{"id":"B","text":"Capillaries"},{"id":"C","text":"Arteries"},{"id":"D","text":"Platelets"}]'::jsonb, 'C', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Arteries carry blood away from the heart under high pressure, so they have thick, muscular walls and narrow lumens without valves.', 'Ateri (arteries) hubeba damu kutoka moyoni kwa shinikizo kubwa, kwa hivyo zina kuta nene zenye misuli na hazina vali.', 'Link the letter ''A'' in this vessel''s name with the word ''Away''.', 'Husisha herufi ''A'' kwenye jina la mshipa huu na neno ''Away'' (kutoka).',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 6 Rationalized Science and Technology Curriculum Design (KICD): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.6.SCIENCE.pdf (cross-checked with https://www.scribd.com/document/820603958/GRADE-6-SCIENCE-TECH-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7030/grade-6-rationalized-science-and-technology-curriculum-design/, and https://masomo.africanaarticles.co.ke/grade6/grade6/science/integratedscience.html)', '{"track":"v2","batch_id":"JIF-G6-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.3 Human Circulatory System","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-SCITECH-Q06', 'grade-6', 'substrand-g6-sci-u3', 'MULTIPLE_CHOICE',
  'Which component of blood helps stop excessive bleeding by forming a clot after a skin cut?', 'Ni sehemu ipi ya damu inayosaidia kuzuia damu kutoka sana kwa kuigandisha baada ya jeraha?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"Red blood cells"},{"id":"B","text":"Platelets"},{"id":"C","text":"White blood cells"},{"id":"D","text":"Plasma"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Platelets clump together at the site of a wound to form a blood clot, sealing the opening and preventing excess blood loss.', 'Chembe sahani (platelets) hukusanyika mahali pa jeraha na kugandisha damu ili kufunga tundu na kuzuia upotevu mkubwa wa damu.', 'Red cells carry oxygen and white cells fight germs—pick the clotting helper.', 'Seli nyekundu hubeba oksijeni na nyeupe hupigana na vijidudu—chagua inayogandisha.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 6 Rationalized Science and Technology Curriculum Design (KICD): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.6.SCIENCE.pdf (cross-checked with https://www.scribd.com/document/820603958/GRADE-6-SCIENCE-TECH-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7030/grade-6-rationalized-science-and-technology-curriculum-design/, and https://masomo.africanaarticles.co.ke/grade6/grade6/science/integratedscience.html)', '{"track":"v2","batch_id":"JIF-G6-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.3 Human Circulatory System","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-SCITECH-Q07', 'grade-6', 'substrand-g6-sci-u1', 'SCENARIO',
  'Why was Kiprop''s reaction the safest scientific decision?', 'Kwa nini uamuzi wa Kiprop ulikuwa uamuzi salama zaidi wa kisayansi?', 'During a rainy weekend walk near a forest edge, Kiprop spotted brightly coloured umbrella-shaped growths under a fallen log. His younger sister wanted to pick and taste them because they looked like the mushrooms sold at the market. Kiprop stopped her immediately, took a photograph from a safe distance, and suggested showing it to their teacher on Monday.', 'Wakati wa matembezi ya wikendi yenye mvua karibu na ukingo wa msitu, Kiprop aliona mimea midogo ya kuvu yenye rangi angavu chini ya gogo lililoanguka. Dada yake mdogo alitaka kuichuma na kuionja kwa sababu ilifanana na uyoga unaouzwa sokoni. Kiprop alimzuia mara moja, akapiga picha kwa mbali salama, na kupendekeza wamwonyeshe mwalimu wao siku ya Jumatatu.',
  'MEDIUM', '[{"id":"A","text":"Wild toadstools can look like edible mushrooms yet contain dangerous poisons."},{"id":"B","text":"Taking a photograph destroys poisonous spores immediately."},{"id":"C","text":"All brightly coloured objects in a forest are safe to eat."},{"id":"D","text":"Mushrooms only grow on metal poles, never on logs."}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Many wild toadstools closely resemble edible mushrooms but are toxic. Observing from a safe distance without touching or tasting prevents poisoning.', 'Uyoga mwingi wa porini (toadstools) hufanana na uyoga unaoliwa lakini una sumu hatari. Kuangalia kwa mbali bila kugusa au kuonja huzuia sumu.', 'Remember the key safety rule comparing farmed mushrooms and wild toadstools.', 'Kumbuka kanuni kuu ya usalama kuhusu uyoga wa shambani dhidi ya wa porini.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 6 Rationalized Science and Technology Curriculum Design (KICD): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.6.SCIENCE.pdf (cross-checked with https://www.scribd.com/document/820603958/GRADE-6-SCIENCE-TECH-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7030/grade-6-rationalized-science-and-technology-curriculum-design/, and https://masomo.africanaarticles.co.ke/grade6/grade6/science/integratedscience.html)', '{"track":"v2","batch_id":"JIF-G6-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.1 Fungi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-SCITECH-Q08', 'grade-6', 'substrand-g6-sci-u1', 'SCENARIO',
  'Which statement BEST explains how invertebrates affect the farmer''s area based on the scenario?', 'Ni kauli ipi inayoelezea VIZURI zaidi jinsi wanyama wasio na uti wa mgongo wanavyoathiri eneo la mkulima?', 'A farmer in Nyandarua noticed two changes in her vegetable garden. First, earthworms were plentiful in the moist soil around her sukuma wiki, making the soil loose and crumbly. Second, a swarm of locusts landed on a neighbouring maize plot and chewed the leaves rapidly within an hour.', 'Mkulima mmoja huko Nyandarua aliona mabadiliko mawili katika bustani yake ya mboga. Kwanza, minyoo ya ardhi ilikuwa mingi kwenye udongo wenye unyevu karibu na sukuma wiki, na kuufanya udongo uwe mwepesi na wenye hewa. Pili, kundi la nzige lilitua kwenye shamba la mahindi la jirani na kutafuna majani haraka ndani ya saa moja.',
  'HARD', '[{"id":"A","text":"Some invertebrates help farms (earthworms aerate soil), while others act as destructive pests (locusts)."},{"id":"B","text":"All invertebrates destroy crops and should be eliminated completely."},{"id":"C","text":"Earthworms chew maize leaves faster than locusts."},{"id":"D","text":"Invertebrates have no effect on soil or crop growth."}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Earthworms improve soil aeration and fertility, benefiting crops, whereas locusts are crop pests that eat leaves rapidly—showing both positive and negative roles.', 'Minyoo huboresha hewa na rutuba ya udongo, ilhali nzige ni wadudu waharibifu wanaokula majani ya mazao—hivyo wana faida na madhara pia.', 'Compare what the earthworms did to the soil versus what the locusts did to the maize.', 'Linganisha kazi ya minyoo kwenye udongo na madhara ya nzige kwenye mahindi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 6 Rationalized Science and Technology Curriculum Design (KICD): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.6.SCIENCE.pdf (cross-checked with https://www.scribd.com/document/820603958/GRADE-6-SCIENCE-TECH-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7030/grade-6-rationalized-science-and-technology-curriculum-design/, and https://masomo.africanaarticles.co.ke/grade6/grade6/science/integratedscience.html)', '{"track":"v2","batch_id":"JIF-G6-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.2 Invertebrates","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-SCITECH-Q09', 'grade-6', 'substrand-g6-sci-u3', 'SCENARIO',
  'Why did Halima''s pulse rate increase by 44 beats per minute after skipping rope?', 'Kwa nini mapigo ya moyo ya Halima yaliongezeka kwa mapigo 44 kwa dakika baada ya kuruka kamba?', 'During a PE lesson, Halima measured her resting pulse as 72 beats per minute. After briskly skipping rope for two minutes, she measured her pulse again and recorded 116 beats per minute. She also noticed her breathing felt faster and her cheeks looked warm.', 'Wakati wa kipindi cha michezo, Halima alipima mapigo yake ya moyo akiwa ametulia na kupata mapigo 72 kwa dakika. Baada ya kuruka kamba kwa bidii kwa dakika mbili, alipima tena na kurekodi mapigo 116 kwa dakika. Pia aliona pumzi yake imekuwa ya haraka zaidi na mashavu yake yana joto.',
  'HARD', '[{"id":"A","text":"Her heart pumped faster to supply active muscles with extra oxygen and nutrients via the blood."},{"id":"B","text":"Her veins stopped returning blood to the heart during exercise."},{"id":"C","text":"Her platelets increased to clot her blood while skipping."},{"id":"D","text":"Exercise permanently slows down the left ventricle."}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Active muscles need more oxygen and energy during exercise, so the heart beats faster to circulate oxygenated blood quickly (116 − 72 = 44 bpm increase).', 'Misuli inayofanya kazi inahitaji oksijeni na virutubisho zaidi wakati wa mazoezi, hivyo moyo hupiga haraka zaidi kusambaza damu (116 − 72 = 44).', 'Think about what working leg muscles demand more of during fast exercise.', 'Fikiria kile misuli ya miguu inachohitaji kwa wingi wakati wa mazoezi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 6 Rationalized Science and Technology Curriculum Design (KICD): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.6.SCIENCE.pdf (cross-checked with https://www.scribd.com/document/820603958/GRADE-6-SCIENCE-TECH-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7030/grade-6-rationalized-science-and-technology-curriculum-design/, and https://masomo.africanaarticles.co.ke/grade6/grade6/science/integratedscience.html)', '{"track":"v2","batch_id":"JIF-G6-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.3 Human Circulatory System","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-SCITECH-Q10', 'grade-6', 'substrand-g6-sci-u1', 'FILL_BLANK',
  'The important antibiotic medicine produced from Penicillium mould is called _____.', 'Dawa muhimu ya kuua bakteria inayotengenezwa kutoka kwa kuvu ya Penicillium huitwa _____.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["penicillin","Penicillin"]'::jsonb, 'The important antibiotic medicine produced from Penicillium mould is called _____.',
  'Penicillin is a life-saving antibiotic derived from Penicillium mould that helps doctors treat many bacterial infections.', 'Penisilini (penicillin) ni dawa ya antibiotiki inayotokana na kuvu ya Penicillium na husaidia madaktari kutibu maambukizi ya bakteria.', 'Notice the clue in the mould''s scientific name: ''Penicillium''.', 'Angalia kidokezo ndani ya jina la kisayansi la kuvu hiyo: ''Penicillium''.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 6 Rationalized Science and Technology Curriculum Design (KICD): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.6.SCIENCE.pdf (cross-checked with https://www.scribd.com/document/820603958/GRADE-6-SCIENCE-TECH-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7030/grade-6-rationalized-science-and-technology-curriculum-design/, and https://masomo.africanaarticles.co.ke/grade6/grade6/science/integratedscience.html)', '{"track":"v2","batch_id":"JIF-G6-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.1 Fungi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-SCITECH-Q11', 'grade-6', 'substrand-g6-sci-u3', 'FILL_BLANK',
  'The red pigment inside red blood cells that combines with oxygen for transport is called _____.', 'Rangi nyekundu ndani ya seli nyekundu za damu inayochanganyika na oksijeni ili kuisafirisha huitwa _____.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["haemoglobin","Haemoglobin","hemoglobin","Hemoglobin"]'::jsonb, 'The red pigment inside red blood cells that combines with oxygen for transport is called _____.',
  'Haemoglobin gives red blood cells their colour and binds loosely with oxygen in the lungs so blood can deliver it to body tissues.', 'Hemoglobini (haemoglobin) huzipa seli nyekundu rangi yake na hushika oksijeni kwenye mapafu ili damu iisambaze kwa seli zote za mwili.', 'It starts with ''haemo-'' (meaning blood) and carries oxygen.', 'Huanza na ''haemo-'' (ikimaanisha damu) na husaidia kusafirisha oksijeni.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 6 Rationalized Science and Technology Curriculum Design (KICD): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.6.SCIENCE.pdf (cross-checked with https://www.scribd.com/document/820603958/GRADE-6-SCIENCE-TECH-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7030/grade-6-rationalized-science-and-technology-curriculum-design/, and https://masomo.africanaarticles.co.ke/grade6/grade6/science/integratedscience.html)', '{"track":"v2","batch_id":"JIF-G6-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.3 Human Circulatory System","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-SCITECH-Q12', 'grade-6', 'substrand-g6-sci-u1', 'TRUE_FALSE',
  'True or False: Keeping maize flour and bread in cool, dry, sealed containers helps prevent mould growth.', 'Kweli au Si Kweli: Kuhifadhi unga wa mahindi na mkate kwenye vyombo baridi, vikavu na vilivyofungwa husaidia kuzuia ukungu.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Moulds thrive in warm, damp conditions. Sealing food in cool, dry containers removes moisture and slows spoilage effectively.', 'Ukungu (moulds) hustawi katika hali ya joto na unyevu. Kufunga vyakula mahali pakavu na baridi huondoa unyevu na kupunguza kuharibika kwa chakula.', 'Think about whether moulds prefer dry air or warm, damp surfaces.', 'Fikiria kama ukungu hupenda sehemu kavu au sehemu yenye joto na unyevu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 6 Rationalized Science and Technology Curriculum Design (KICD): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.6.SCIENCE.pdf (cross-checked with https://www.scribd.com/document/820603958/GRADE-6-SCIENCE-TECH-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7030/grade-6-rationalized-science-and-technology-curriculum-design/, and https://masomo.africanaarticles.co.ke/grade6/grade6/science/integratedscience.html)', '{"track":"v2","batch_id":"JIF-G6-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.1 Fungi","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-SCITECH-Q13', 'grade-6', 'substrand-g6-sci-u1', 'TRUE_FALSE',
  'True or False: A spider is classified as an insect because it has six legs and three body parts.', 'Kweli au Si Kweli: Buibui huainishwa kama mdudu (insect) kwa sababu ana miguu sita na sehemu tatu za mwili.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Spiders are arachnids, NOT insects. They have 8 legs (four pairs) and 2 main body parts, whereas insects have 6 legs and 3 body parts.', 'Buibui ni wa kundi la araknidi (arachnids), si wadudu. Ana miguu 8 (jozi nne) na sehemu 2 za mwili, ilhali wadudu wana miguu 6 na sehemu 3.', 'Count the legs on a garden spider carefully—is it six or eight?', 'Hesabu miguu ya buibui kwa makini—je, ni sita au ni nane?',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 6 Rationalized Science and Technology Curriculum Design (KICD): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.6.SCIENCE.pdf (cross-checked with https://www.scribd.com/document/820603958/GRADE-6-SCIENCE-TECH-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7030/grade-6-rationalized-science-and-technology-curriculum-design/, and https://masomo.africanaarticles.co.ke/grade6/grade6/science/integratedscience.html)', '{"track":"v2","batch_id":"JIF-G6-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.2 Invertebrates","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-SCITECH-Q14', 'grade-6', 'substrand-g6-sci-u1', 'MATCHING',
  'Match each invertebrate on the left with its correct group or key feature on the right.', 'Oanisha kila mnyama asiye na uti wa mgongo upande wa kushoto na kundi au sifa yake sahihi upande wa kulia.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"Honeybee","rightId":"r1","rightText":"Insect (6 legs, important crop pollinator)"},{"id":"pair-2","leftId":"l2","leftText":"Tick","rightId":"r2","rightText":"Arachnid (8 legs, livestock parasite)"},{"id":"pair-3","leftId":"l3","leftText":"Earthworm","rightId":"r3","rightText":"Ringed worm (aerates and enriches soil)"},{"id":"pair-4","leftId":"l4","leftText":"Octopus","rightId":"r4","rightText":"Sea invertebrate (lives in ocean water)"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Bees are 6-legged insects, ticks are 8-legged arachnids, earthworms aerate soil, and octopuses are marine invertebrates.', 'Nyuki ni mdudu (miguu 6), kupe ni araknidi (miguu 8), mnyoo huboresha udongo, na pweza ni mnyama wa baharini asiye na uti wa mgongo.', 'Start with the sea creature and the 6-legged crop pollinator.', 'Anza na mnyama wa baharini na mdudu mwenye miguu sita anayechavusha mazao.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 6 Rationalized Science and Technology Curriculum Design (KICD): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.6.SCIENCE.pdf (cross-checked with https://www.scribd.com/document/820603958/GRADE-6-SCIENCE-TECH-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7030/grade-6-rationalized-science-and-technology-curriculum-design/, and https://masomo.africanaarticles.co.ke/grade6/grade6/science/integratedscience.html)', '{"track":"v2","batch_id":"JIF-G6-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.2 Invertebrates","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G6-SCITECH-Q15', 'grade-6', 'substrand-g6-sci-u3', 'ORDERING',
  'Arrange these four steps in the correct ORDER showing how blood returns to the heart and is pumped out to the body.', 'Panga hatua hizi nne kwa MTIRIRIKO SAHIHI kuonyesha jinsi damu yenye oksijeni inavyoingia moyoni na kusambazwa mwilini.', NULL, NULL,
  'HARD', '[{"id":"S1","text":"Oxygenated blood arrives from the lungs into the left auricle (atrium)."},{"id":"S2","text":"Blood flows downward into the muscular left ventricle."},{"id":"S3","text":"The left ventricle contracts to pump blood out through the aorta (main artery)."},{"id":"S4","text":"Tiny capillaries deliver oxygen and nutrients to body cells."}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["S1","S2","S3","S4"]'::jsonb, '[]'::jsonb, NULL,
  'Oxygen-rich blood enters the upper left auricle, moves to the lower left ventricle, exits through the aorta artery, and reaches cells via capillaries.', 'Damu yenye oksijeni huingia auriko ya kushoto, huteremka ventriko ya kushoto, husukumwa kupitia ateri kuu (aorta), na kufikia seli kupitia kapilari.', 'Remember blood enters the upper chamber (auricle) before moving to the lower pump.', 'Kumbuka damu huingia chumba cha juu kwanza kabla ya kwenda chumba cha chini.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'Grade 6 Rationalized Science and Technology Curriculum Design (KICD): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.6.SCIENCE.pdf (cross-checked with https://www.scribd.com/document/820603958/GRADE-6-SCIENCE-TECH-CURRICULUM-DESIGN-compressed, https://mwalimufocus.co.ke/curriculum-designs/7030/grade-6-rationalized-science-and-technology-curriculum-design/, and https://masomo.africanaarticles.co.ke/grade6/grade6/science/integratedscience.html)', '{"track":"v2","batch_id":"JIF-G6-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.3 Human Circulatory System","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;