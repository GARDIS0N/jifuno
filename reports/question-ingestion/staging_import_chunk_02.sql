-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 2 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-SCITECH-Q01', 'grade-4', 'substrand-g4-sci-u1', 'MULTIPLE_CHOICE',
  'Which external part of a plant anchors it firmly in the soil and absorbs water?', 'Ni sehemu ipi ya nje ya mmea inayoushikilia ardhini kwa uthabiti na kunyonya maji?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Roots"},{"id":"B","text":"Flowers"},{"id":"C","text":"Fruits"},{"id":"D","text":"Petals"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Roots grow down into the soil to hold the plant firmly in place and absorb water and mineral salts needed for growth.', 'Mizizi huota chini ardhini ili kuushikilia mmea kwa nguvu na kunyonya maji na chumvi za madini zinazohitajika kwa ukuaji.', 'Think of the part of a maize or bean plant that grows underground.', 'Fikiria sehemu ya mmea wa mahindi au maharagwe inayokua chini ya udongo.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD REVISED 2024 MIRRORS (ISBN 978-9914-43-020-2): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.4.SCIENCE.pdf and https://elimukitke.co.ke/schemes-of-work/grade-4/science-and-technology/ (cross-checked with https://mwalimufocus.co.ke/lesson-notes/1779/grade-4-science-and-technology-rationalized-notes-term-1-2-and-3/)', '{"track":"v2","batch_id":"JIF-G4-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.1 Plants","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-SCITECH-Q02', 'grade-4', 'substrand-g4-sci-u1', 'MULTIPLE_CHOICE',
  'Which external part of a plant makes food using sunlight, water, and air?', 'Ni sehemu ipi ya nje ya mmea inayotengeneza chakula kwa kutumia mwanga wa jua, maji, na hewa?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Leaves"},{"id":"B","text":"Roots"},{"id":"C","text":"Bark"},{"id":"D","text":"Seeds"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Green leaves act like tiny food factories, using sunlight, water from roots, and air to produce food for the whole plant.', 'Majani ya kijani hutumika kama kiwanda cha chakula, yakitumia jua, maji kutoka mizizini, na hewa kutengeneza chakula cha mmea.', 'Look for the flat green parts that catch sunlight every day.', 'Tafuta sehemu bapa za kijani zinazopokea mwanga wa jua kila siku.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD REVISED 2024 MIRRORS (ISBN 978-9914-43-020-2): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.4.SCIENCE.pdf and https://elimukitke.co.ke/schemes-of-work/grade-4/science-and-technology/ (cross-checked with https://mwalimufocus.co.ke/lesson-notes/1779/grade-4-science-and-technology-rationalized-notes-term-1-2-and-3/)', '{"track":"v2","batch_id":"JIF-G4-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.1 Plants","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-SCITECH-Q03', 'grade-4', 'substrand-g4-sci-u2', 'MULTIPLE_CHOICE',
  'Which of the following Kenyan animals is a VERTEBRATE (has a backbone)?', 'Ni mnyama yupi kati ya hawa wa Kenya aliye na uti wa mgongo (VERTEBRATE)?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Cow"},{"id":"B","text":"Snail"},{"id":"C","text":"Ant"},{"id":"D","text":"Butterfly"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'A cow has a strong internal backbone (spine), making it a vertebrate. Snails, ants, and butterflies lack backbones and are invertebrates.', 'Ng''ombe ana uti wa mgongo ndani ya mwili wake, hivyo ni vertebrate. Konokono, sisimizi, na kipepeo hawana uti wa mgongo.', 'Pick the large farm animal that has bones and a spine inside its body.', 'Chagua mnyama mkubwa wa nyumbani aliye na mifupa na uti wa mgongo.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD REVISED 2024 MIRRORS (ISBN 978-9914-43-020-2): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.4.SCIENCE.pdf and https://elimukitke.co.ke/schemes-of-work/grade-4/science-and-technology/ (cross-checked with https://mwalimufocus.co.ke/lesson-notes/1779/grade-4-science-and-technology-rationalized-notes-term-1-2-and-3/)', '{"track":"v2","batch_id":"JIF-G4-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.2 Animals","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-SCITECH-Q04', 'grade-4', 'substrand-g4-sci-u2', 'MULTIPLE_CHOICE',
  'Which of the following groups contains ONLY invertebrates (animals without a backbone)?', 'Ni kundi lipi kati ya haya lina wanyama wasio na uti wa mgongo (invertebrates) PEKEE?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"Grasshopper, earthworm, snail"},{"id":"B","text":"Tilapia, bee, ant"},{"id":"C","text":"Frog, lizard, spider"},{"id":"D","text":"Hen, butterfly, goat"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Grasshoppers, earthworms, and snails all lack a backbone. Tilapia, frogs, lizards, hens, and goats are vertebrates with backbones.', 'Panzi, nyungunyungu, na konokono wote hawana uti wa mgongo. Samaki, chura, mjusi, kuku, na mbuzi wana uti wa mgongo.', 'Eliminate any group that includes a fish, frog, bird, lizard, or mammal.', 'Ondoa kundi lolote lenye samaki, chura, ndege, mjusi, au mamalia.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD REVISED 2024 MIRRORS (ISBN 978-9914-43-020-2): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.4.SCIENCE.pdf and https://elimukitke.co.ke/schemes-of-work/grade-4/science-and-technology/ (cross-checked with https://mwalimufocus.co.ke/lesson-notes/1779/grade-4-science-and-technology-rationalized-notes-term-1-2-and-3/)', '{"track":"v2","batch_id":"JIF-G4-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.2 Animals","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-SCITECH-Q05', 'grade-4', 'substrand-g4-sci-u4', 'MULTIPLE_CHOICE',
  'In which part of the human digestive system are most nutrients absorbed into the blood?', 'Katika sehemu ipi ya mfumo wa mmeng''enyo wa chakula virutubisho vingi hufyonzwa kuingia kwenye damu?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Small intestine"},{"id":"B","text":"Mouth"},{"id":"C","text":"Gullet"},{"id":"D","text":"Anus"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'After food is chewed in the mouth and churned in the stomach, the small intestine finishes digestion and absorbs nutrients into the bloodstream.', 'Baada ya chakula kutafunwa mdomoni na kuchanganywa tumboni, utumbo mdogo hukamilisha mmeng''enyo na kufyonza virutubisho kwenye damu.', 'This long coiled tube comes right after the stomach.', 'Mrija huu mrefu uliokunjwa huja mara baada ya tumbo.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD REVISED 2024 MIRRORS (ISBN 978-9914-43-020-2): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.4.SCIENCE.pdf and https://elimukitke.co.ke/schemes-of-work/grade-4/science-and-technology/ (cross-checked with https://mwalimufocus.co.ke/lesson-notes/1779/grade-4-science-and-technology-rationalized-notes-term-1-2-and-3/)', '{"track":"v2","batch_id":"JIF-G4-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.3 Human Digestive System","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-SCITECH-Q06', 'grade-4', 'substrand-g4-sci-u4', 'MULTIPLE_CHOICE',
  'What is the main job of the large intestine during digestion?', 'Ni ipi kazi kuu ya utumbo mpana wakati wa mmeng''enyo wa chakula?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"Absorbing water from undigested food"},{"id":"B","text":"Chewing solid food with teeth"},{"id":"C","text":"Carrying food from mouth to stomach"},{"id":"D","text":"Producing saliva"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'The large intestine absorbs remaining water from undigested material before solid waste moves to the rectum and exits through the anus.', 'Utumbo mpana hufyonza maji yaliyobaki kutoka mabaki ya chakula kabla uchafu haujasogezwa kwenye puru na kutolewa nje.', 'Remember what the large intestine saves for the body before waste leaves.', 'Kumbuka kitu ambacho utumbo mpana huokoa kwa ajili ya mwili kabla uchafu haujatoka.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD REVISED 2024 MIRRORS (ISBN 978-9914-43-020-2): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.4.SCIENCE.pdf and https://elimukitke.co.ke/schemes-of-work/grade-4/science-and-technology/ (cross-checked with https://mwalimufocus.co.ke/lesson-notes/1779/grade-4-science-and-technology-rationalized-notes-term-1-2-and-3/)', '{"track":"v2","batch_id":"JIF-G4-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.3 Human Digestive System","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-SCITECH-Q07', 'grade-4', 'substrand-g4-sci-u1', 'SCENARIO',
  'What is the safest action Musa should take?', 'Ni hatua ipi salama zaidi ambayo Musa anapaswa kuchukua?', 'During a Grade 4 nature walk, Musa sees an unfamiliar wild shrub with bright red berries and thick white sap oozing from a snapped twig. His friend asks if they should taste a berry.', 'Wakati wa matembezi ya masomo, Musa anaona kichaka cha mwitu kisichojulikana chenye matunda mekundu na utomvu mweupe mzito. Rafiki yake anauliza kama waonje tunda moja.',
  'MEDIUM', '[{"id":"A","text":"Do not touch or taste it; warn his friend and alert the teacher"},{"id":"B","text":"Taste just one tiny berry to check if it is sweet"},{"id":"C","text":"Rub the white sap onto his arm to test it"},{"id":"D","text":"Break more twigs and put them inside his lunchbox"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Unfamiliar plants with milky sap or bright berries can be poisonous or irritate skin. Leaving them untouched and telling the teacher keeps everyone safe.', 'Mimea isiyojulikana yenye utomvu mweupe au matunda makali inaweza kuwa na sumu. Kuiacha bila kuigusa na kumjulisha mwalimu hulinda kila mtu.', 'Never taste or touch unknown wild plants or sap during a school walk.', 'Usionje wala kugusa mimea ya mwitu isiyojulikana wakati wa matembezi ya shule.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD REVISED 2024 MIRRORS (ISBN 978-9914-43-020-2): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.4.SCIENCE.pdf and https://elimukitke.co.ke/schemes-of-work/grade-4/science-and-technology/ (cross-checked with https://mwalimufocus.co.ke/lesson-notes/1779/grade-4-science-and-technology-rationalized-notes-term-1-2-and-3/)', '{"track":"v2","batch_id":"JIF-G4-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.1 Plants","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-SCITECH-Q08', 'grade-4', 'substrand-g4-sci-u2', 'SCENARIO',
  'How should the group politely correct this misconception?', 'Kundi linapaswa kusahihisha vipi dhana hii potofu kwa heshima?', 'On Uncle Juma''s farm in Nakuru, learners saw a tilapia in the fish pond, a lizard on a rock, and a snail under damp kale leaves. One learner says the fish is an invertebrate because it has no legs.', 'Shambani mwa Mjomba Juma huko Nakuru, wanafunzi waliona samaki wa tilapya bwawani, mjusi juu ya jiwe, na konokono chini ya majani. Mwanafunzi mmoja anasema samaki ni invertebrate kwa sababu hana miguu.',
  'HARD', '[{"id":"A","text":"Tilapia is a vertebrate because it has a backbone inside; legs do not decide the group"},{"id":"B","text":"Tilapia is an invertebrate because all water animals lack bones"},{"id":"C","text":"Lizard is an invertebrate because it crawls near rocks"},{"id":"D","text":"Snail is a vertebrate because it carries a hard shell outside"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Having a backbone — not legs — separates vertebrates from invertebrates. A tilapia has an internal backbone, so it is a vertebrate; a snail''s shell is not a spine.', 'Uti wa mgongo — si miguu — ndio hutofautisha vertebrate na invertebrate. Samaki wa tilapya ana uti wa mgongo ndani, hivyo ni vertebrate.', 'Check which animal actually has a backbone inside its body, regardless of legs.', 'Angalia ni mnyama yupi aliye na uti wa mgongo ndani ya mwili wake, bila kujali miguu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD REVISED 2024 MIRRORS (ISBN 978-9914-43-020-2): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.4.SCIENCE.pdf and https://elimukitke.co.ke/schemes-of-work/grade-4/science-and-technology/ (cross-checked with https://mwalimufocus.co.ke/lesson-notes/1779/grade-4-science-and-technology-rationalized-notes-term-1-2-and-3/)', '{"track":"v2","batch_id":"JIF-G4-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.2 Animals","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-SCITECH-Q09', 'grade-4', 'substrand-g4-sci-u4', 'SCENARIO',
  'Which pair of healthy habits will BEST improve Neema''s digestive health?', 'Ni jozi ipi ya tabia nzuri itakayoboresha ZAIDI afya ya mfumo wa mmeng''enyo wa Neema?', 'Neema eats only white bread and sweet soda every lunch, rarely drinks clean water, and sometimes skips washing her hands after playing football before eating.', 'Neema anakula mkate mweupe na soda tamu pekee kila mchana, hanywi maji safi mara nyingi, na wakati mwingine husahau kunawa mikono baada ya kucheza mpira kabla ya kula.',
  'HARD', '[{"id":"A","text":"Wash hands with soap, drink clean water, and eat fruits, vegetables, and fibre"},{"id":"B","text":"Skip lunch daily and chew sweet gum all afternoon"},{"id":"C","text":"Drink double soda so food washes down faster"},{"id":"D","text":"Swallow food whole without chewing to save time"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Handwashing stops harmful germs from entering the digestive tract, while clean water and fibre-rich fruits and vegetables keep bowel movements soft and healthy.', 'Kunawa mikono kwa sabuni huzuia vijidudu, ilhali maji safi na matunda au mboga zenye nyuzinyuzi (fibre) husaidia mmeng''enyo kufanya kazi vyema.', 'Choose the habit pair that stops germs AND helps food move smoothly through intestines.', 'Chagua tabia zinazozuia vijidudu NA kusaidia chakula kusonga kwa urahisi tumboni.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD REVISED 2024 MIRRORS (ISBN 978-9914-43-020-2): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.4.SCIENCE.pdf and https://elimukitke.co.ke/schemes-of-work/grade-4/science-and-technology/ (cross-checked with https://mwalimufocus.co.ke/lesson-notes/1779/grade-4-science-and-technology-rationalized-notes-term-1-2-and-3/)', '{"track":"v2","batch_id":"JIF-G4-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.3 Human Digestive System","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-SCITECH-Q10', 'grade-4', 'substrand-g4-sci-u1', 'FILL_BLANK',
  'The ________ supports a plant''s leaves and flowers and transports water upward from the roots.', '________ hushikilia majani na maua ya mmea na kusafirisha maji kutoka mizizini (andika kwa Kiingereza).', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["stem","Stem","STEM"]'::jsonb, 'The ________ supports a plant''s leaves and flowers and transports water upward from the roots.',
  'The stem holds leaves up toward sunlight and carries water and mineral salts from the roots to the rest of the plant.', 'Shina (stem) hushikilia majani kuelekea jua na kusafirisha maji na madini kutoka mizizini hadi sehemu nyingine za mmea.', 'This central upright part sits between the roots and the leaves.', 'Sehemu hii ya kati iko kati ya mizizi na majani.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD REVISED 2024 MIRRORS (ISBN 978-9914-43-020-2): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.4.SCIENCE.pdf and https://elimukitke.co.ke/schemes-of-work/grade-4/science-and-technology/ (cross-checked with https://mwalimufocus.co.ke/lesson-notes/1779/grade-4-science-and-technology-rationalized-notes-term-1-2-and-3/)', '{"track":"v2","batch_id":"JIF-G4-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.1 Plants","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-SCITECH-Q11', 'grade-4', 'substrand-g4-sci-u4', 'FILL_BLANK',
  'The muscular tube that carries chewed food from the mouth down into the stomach is called the ________.', 'Mrija unaopeleka chakula kilichotafunwa kutoka mdomoni hadi tumboni huitwa ________ (andika kwa Kiingereza).', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["gullet","Gullet","oesophagus","Oesophagus","esophagus"]'::jsonb, 'The muscular tube that carries chewed food from the mouth down into the stomach is called the ________.',
  'The gullet (also known as the oesophagus) pushes swallowed food smoothly from the mouth downward into the stomach.', 'Gullet (umio / oesophagus) husukuma chakula kilichomezwa kutoka mdomoni hadi tumboni kwa utaratibu.', 'This 6-letter tube word starts with ''g'' and connects mouth to stomach.', 'Neno hili la Kiingereza linaanza na ''g'' na huunganisha mdomo na tumbo.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD REVISED 2024 MIRRORS (ISBN 978-9914-43-020-2): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.4.SCIENCE.pdf and https://elimukitke.co.ke/schemes-of-work/grade-4/science-and-technology/ (cross-checked with https://mwalimufocus.co.ke/lesson-notes/1779/grade-4-science-and-technology-rationalized-notes-term-1-2-and-3/)', '{"track":"v2","batch_id":"JIF-G4-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.3 Human Digestive System","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-SCITECH-Q12', 'grade-4', 'substrand-g4-sci-u2', 'TRUE_FALSE',
  'True or False: Animals are living things because they feed, move, grow, breathe, reproduce, and eventually die.', 'Kweli au Si kweli: Wanyama ni viumbe hai kwa sababu hula, husogea, hukua, hupumua, huzaana, na hatimaye hufa.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'True. Animals display all the defining characteristics of living things including feeding, moving, growing, breathing, reproducing, and dying.', 'Kweli. Wanyama huonyesha sifa zote za viumbe hai ikiwa ni pamoja na kula, kusogea, kukua, kupumua, kuzaana, na kufa.', 'Check if a goat or bird eats, breathes, grows, and has young ones.', 'Angalia kama mbuzi au ndege hula, hupumua, hukua, na kuzaa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD REVISED 2024 MIRRORS (ISBN 978-9914-43-020-2): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.4.SCIENCE.pdf and https://elimukitke.co.ke/schemes-of-work/grade-4/science-and-technology/ (cross-checked with https://mwalimufocus.co.ke/lesson-notes/1779/grade-4-science-and-technology-rationalized-notes-term-1-2-and-3/)', '{"track":"v2","batch_id":"JIF-G4-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.2 Animals","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-SCITECH-Q13', 'grade-4', 'substrand-g4-sci-u2', 'TRUE_FALSE',
  'True or False: A snail is classified as a vertebrate because it has a hard outer shell.', 'Kweli au Si kweli: Konokono ni vertebrate kwa sababu ana gamba gumu la nje.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'False. A snail''s hard shell is an outer covering, NOT an internal backbone. Without a backbone, a snail is an invertebrate.', 'Si kweli. Gamba gumu la konokono ni kifuniko cha nje, SI uti wa mgongo wa ndani. Bila uti wa mgongo, konokono ni invertebrate.', 'Remember that a shell on the outside is not the same as a spine inside.', 'Kumbuka kuwa gamba la nje si sawa na uti wa mgongo wa ndani.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD REVISED 2024 MIRRORS (ISBN 978-9914-43-020-2): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.4.SCIENCE.pdf and https://elimukitke.co.ke/schemes-of-work/grade-4/science-and-technology/ (cross-checked with https://mwalimufocus.co.ke/lesson-notes/1779/grade-4-science-and-technology-rationalized-notes-term-1-2-and-3/)', '{"track":"v2","batch_id":"JIF-G4-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.2 Animals","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-SCITECH-Q14', 'grade-4', 'substrand-g4-sci-u1', 'MATCHING',
  'Match each external plant part on the left with its primary function on the right.', 'Oanisha kila sehemu ya nje ya mmea kushoto na kazi yake kuu kulia.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"Roots","rightId":"r1","rightText":"Anchor the plant and absorb water"},{"id":"pair-2","leftId":"l2","leftText":"Stem","rightId":"r2","rightText":"Support the plant and transport water"},{"id":"pair-3","leftId":"l3","leftText":"Leaves","rightId":"r3","rightText":"Make food using sunlight"},{"id":"pair-4","leftId":"l4","leftText":"Flowers","rightId":"r4","rightText":"Help form fruits and seeds"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Every external plant part performs a specialized role: roots absorb, stems transport, leaves make food, and flowers produce fruits and seeds.', 'Kila sehemu ya mmea ina kazi maalum: mizizi hunyonya maji, shina husafirisha, majani hutengeneza chakula, na maua huzaa matunda na mbegu.', 'Pair each plant part from the bottom up with its main daily job.', 'Linganisha kila sehemu kuanzia chini kwenda juu na kazi yake kuu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD REVISED 2024 MIRRORS (ISBN 978-9914-43-020-2): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.4.SCIENCE.pdf and https://elimukitke.co.ke/schemes-of-work/grade-4/science-and-technology/ (cross-checked with https://mwalimufocus.co.ke/lesson-notes/1779/grade-4-science-and-technology-rationalized-notes-term-1-2-and-3/)', '{"track":"v2","batch_id":"JIF-G4-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.1 Plants","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-SCITECH-Q15', 'grade-4', 'substrand-g4-sci-u4', 'ORDERING',
  'Arrange the main parts of the human digestive system in the exact order that food travels through them.', 'Panga sehemu kuu za mfumo wa mmeng''enyo wa chakula kwa mpangilio sahihi ambao chakula hupita.', NULL, NULL,
  'HARD', '[{"id":"d_small","text":"Small intestine (absorbs nutrients)"},{"id":"d_mouth","text":"Mouth (chews food with saliva)"},{"id":"d_large","text":"Large intestine (absorbs water)"},{"id":"d_stomach","text":"Stomach (churns food with juices)"}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["d_mouth","d_stomach","d_small","d_large"]'::jsonb, '[]'::jsonb, NULL,
  'Food moves along the digestive tract starting in the Mouth, then (via the gullet) into the Stomach, Small intestine, and Large intestine before leaving as waste.', 'Chakula hupita kuanzia Mdomoni, kisha (kupitia umio) hadi Tumboni, Utumbo mdogo, na Utumbo mpana kabla ya uchafu kutoka.', 'Start where teeth chew your lunch and end where water is absorbed from waste.', 'Anza mahali meno yanapotafuna chakula na maliza mahali maji yanapofyonzwa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD REVISED 2024 MIRRORS (ISBN 978-9914-43-020-2): https://cbcelimu.com/wp-content/uploads/2024/12/GRADE.4.SCIENCE.pdf and https://elimukitke.co.ke/schemes-of-work/grade-4/science-and-technology/ (cross-checked with https://mwalimufocus.co.ke/lesson-notes/1779/grade-4-science-and-technology-rationalized-notes-term-1-2-and-3/)', '{"track":"v2","batch_id":"JIF-G4-SCITECH-LIVING-BATCH-001","learning_area":"Science and Technology","strand":"1.0 Living Things and Their Environment","sub_strand":"1.3 Human Digestive System","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;