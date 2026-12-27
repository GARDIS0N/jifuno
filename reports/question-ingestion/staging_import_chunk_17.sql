-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 17 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ISCI-Q01', 'grade-9', 'substrand-int-sci-g9-chemistry-01', 'MULTIPLE_CHOICE',
  'Which two sub-atomic particles are found inside the nucleus of an atom?', 'Ni chembe zipi mbili ndogo za atomi zinazopatikana ndani ya kiini (nyukliasi)?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Protons and neutrons"},{"id":"B","text":"Protons and electrons"},{"id":"C","text":"Neutrons and electrons"},{"id":"D","text":"Electrons and shells"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'The dense central nucleus holds positively charged protons and neutral neutrons, while electrons orbit outside in shells.', 'Kiini cha katikati cha atomi kina protoni zenye chaji chanya na nyutroni zisizo na chaji, huku elektroni zikizunguka nje.', 'Recall which particles stay tightly packed in the centre of an atom.', 'Kumbuka chembe zinazokaa katikati ya atomi wala si kwenye mizingo.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Integrated-Science-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-integrated-science/ (cross-checked with https://www.scribd.com/document/820325592/GRADE-9-INTEGRATED-SCIENCE-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.1 Structure of the atom","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ISCI-Q02', 'grade-9', 'substrand-int-sci-g9-chemistry-01', 'MULTIPLE_CHOICE',
  'A sodium atom has 11 protons and 12 neutrons. What is its mass number?', 'Atomi ya sodiamu ina protoni 11 na nyutroni 12. Nambari yake ya tungamo ni ipi?', NULL, NULL,
  'EASY', '[{"id":"A","text":"23"},{"id":"B","text":"11"},{"id":"C","text":"12"},{"id":"D","text":"1"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Mass number equals protons plus neutrons. For sodium, 11 protons + 12 neutrons = 23.', 'Nambari ya tungamo ni jumla ya protoni na nyutroni. Kwa sodiamu, 11 + 12 = 23.', 'Add the number of protons and the number of neutrons together.', 'Jumlisha idadi ya protoni na idadi ya nyutroni pamoja.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Integrated-Science-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-integrated-science/ (cross-checked with https://www.scribd.com/document/820325592/GRADE-9-INTEGRATED-SCIENCE-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.1 Structure of the atom","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ISCI-Q03', 'grade-9', 'substrand-int-sci-g9-chemistry-02', 'MULTIPLE_CHOICE',
  'Which property describes a metal that can be hammered into thin sheets without breaking?', 'Ni sifa ipi inayoelezea chuma kinachoweza kupigwa nyundo kuwa mabati membamba bila kuvunjika?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Malleability"},{"id":"B","text":"Ductility"},{"id":"C","text":"Brittleness"},{"id":"D","text":"Solubility"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Malleability allows metals to be flattened or hammered into thin sheets (like mabati), whereas ductility draws them into wires.', 'Unyumbufu wa bapa (malleability) huruhusu metali kutengenezwa kuwa mabati membamba, ilhali ductility hutengeneza nyaya.', 'Distinguish between flattening into sheets and stretching into wires.', 'Tofautisha kati ya kupiga kuwa bati na kuvuta kuwa waya.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Integrated-Science-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-integrated-science/ (cross-checked with https://www.scribd.com/document/820325592/GRADE-9-INTEGRATED-SCIENCE-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.2 Metals and Alloys","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ISCI-Q04', 'grade-9', 'substrand-int-sci-g9-chemistry-02', 'MULTIPLE_CHOICE',
  'Which two elements are combined to make the common alloy brass?', 'Ni elementi zipi mbili zinazochanganywa kutengeneza aloi ya shaba nyeupe (brass)?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Copper and zinc"},{"id":"B","text":"Iron and carbon"},{"id":"C","text":"Copper and tin"},{"id":"D","text":"Aluminium and lead"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Brass is an alloy of copper and zinc, prized for door handles and musical instruments because it resists corrosion.', 'Brass hutengenezwa kwa kuchanganya shaba (copper) na zinki (zinc), na hupendwa kwa vipini vya milango kwa sababu haishiki kutu.', 'Recall that iron + carbon makes steel, while copper + tin makes bronze.', 'Kumbuka chuma + kaboni ni feleji (steel), na shaba + bati ni shaba nyekundu (bronze).',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Integrated-Science-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-integrated-science/ (cross-checked with https://www.scribd.com/document/820325592/GRADE-9-INTEGRATED-SCIENCE-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.2 Metals and Alloys","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ISCI-Q05', 'grade-9', 'substrand-int-sci-g9-chemistry-02', 'MULTIPLE_CHOICE',
  'Which dissolved ions are responsible for making natural water hard?', 'Ni ioni zipi zilizoyeyuka zinazofanya maji ya asili kuwa magumu?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Calcium and magnesium"},{"id":"B","text":"Sodium and potassium"},{"id":"C","text":"Oxygen and nitrogen"},{"id":"D","text":"Hydrogen and helium"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Dissolved calcium (Ca²⁺) and magnesium (Mg²⁺) ions react with soap to form scum instead of rich lather, creating hard water.', 'Ioni za kalsiamu (Ca²⁺) na magnesiamu (Mg²⁺) zilizoyeyuka huunda povu gumu (scum) na sabuni, na kufanya maji kuwa magumu.', 'Think of the mineral that also helps build strong bones and teeth.', 'Fikiria madini ambayo pia husaidia kujenga mifupa na meno imara.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Integrated-Science-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-integrated-science/ (cross-checked with https://www.scribd.com/document/820325592/GRADE-9-INTEGRATED-SCIENCE-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.3 Water hardness","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ISCI-Q06', 'grade-9', 'substrand-int-sci-g9-chemistry-02', 'MULTIPLE_CHOICE',
  'Which natural water source is most likely to lather easily with soap (soft water)?', 'Ni chanzo kipi cha maji ya asili kinachotoa povu kwa urahisi na sabuni (maji laini)?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Clean rainwater"},{"id":"B","text":"Borehole water rich in calcium"},{"id":"C","text":"Hard spring water from limestone rock"},{"id":"D","text":"Water leaving white kettle scale"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Clean rainwater contains very few dissolved calcium or magnesium salts, so it is naturally soft and forms rich lather easily.', 'Maji safi ya mvua yana chumvi chache sana za kalsiamu au magnesiamu, hivyo ni laini kiasili na hutoa povu haraka.', 'Pick the water source that has not passed through mineral-rich limestone rocks.', 'Chagua maji ambayo hayajapita kwenye miamba yenye madini mengi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Integrated-Science-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-integrated-science/ (cross-checked with https://www.scribd.com/document/820325592/GRADE-9-INTEGRATED-SCIENCE-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.3 Water hardness","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ISCI-Q07', 'grade-9', 'substrand-int-sci-g9-chemistry-01', 'SCENARIO',
  'How should Brian correctly classify element X based on its electron arrangement 2.8.7?', 'Brian anapaswa kuainisha elementi X vipi kulingana na mpangilio wake wa 2.8.7?', 'During a periodic table activity, Brian examined an unknown neutral element X with atomic number 17. He wrote its electron arrangement as 2.8.7 and checked how many electrons sit in its outermost shell.', 'Wakati wa zoezi la jedwali la elementi, Brian alichunguza elementi X isiyo na chaji yenye nambari ya atomi 17. Aliandika mpangilio wake wa elektroni kuwa 2.8.7 na kuangalia idadi ya elektroni kwenye mzingo wa nje.',
  'MEDIUM', '[{"id":"A","text":"A non-metal because it has 7 outer electrons"},{"id":"B","text":"A metal because it has 3 shells"},{"id":"C","text":"A noble gas because all shells are full"},{"id":"D","text":"An alloy because it contains 17 protons"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Elements with 5, 6, or 7 electrons in the outermost energy level are non-metals (2.8.7 is chlorine, a classic non-metal).', 'Elementi zenye elektroni 5, 6, au 7 kwenye mzingo wa nje ni zisizo metali (2.8.7 ni klorini).', 'Check the last number (7): metals usually have 1, 2, or 3 outer electrons.', 'Angalia nambari ya mwisho (7): metali mara nyingi huwa na elektroni 1, 2, au 3 nje.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Integrated-Science-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-integrated-science/ (cross-checked with https://www.scribd.com/document/820325592/GRADE-9-INTEGRATED-SCIENCE-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.1 Structure of the atom","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ISCI-Q08', 'grade-9', 'substrand-int-sci-g9-chemistry-02', 'SCENARIO',
  'Which alloy did the engineer order for the stairs and roof trusses?', 'Ni aloi ipi ambayo mhandisi aliagiza kwa ajili ya ngazi na paa hilo?', 'A school contractor is building outdoor stairs and roof trusses that must carry heavy loads without bending. Pure iron is too soft for the job, so the engineer orders an alloy made from iron mixed with a small amount of carbon.', 'Mkandarasi wa shule anajenga ngazi za nje na vyuma vya paa vinavyopaswa kubeba uzito mkubwa bila kupinda. Chuma safi ni laini mno, hivyo mhandisi anaagiza aloi iliyotengenezwa kwa chuma kilichochanganywa na kaboni kidogo.',
  'MEDIUM', '[{"id":"A","text":"Steel"},{"id":"B","text":"Brass"},{"id":"C","text":"Bronze"},{"id":"D","text":"Pure copper"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Steel is formed by adding small amounts of carbon to iron, making it far stronger and harder than pure iron for construction.', 'Feleji (steel) huundwa kwa kuongeza kaboni kidogo kwenye chuma, na kuifanya kuwa imara zaidi kwa ujenzi.', 'Recall the iron + carbon alloy widely used for bridges and buildings.', 'Kumbuka aloi ya chuma + kaboni inayotumika kujenga madaraja na majengo.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Integrated-Science-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-integrated-science/ (cross-checked with https://www.scribd.com/document/820325592/GRADE-9-INTEGRATED-SCIENCE-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.2 Metals and Alloys","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ISCI-Q09', 'grade-9', 'substrand-int-sci-g9-chemistry-02', 'SCENARIO',
  'Which practical method will BEST soften this water for household laundry?', 'Ni njia ipi inayofaa ZAIDI kulainisha maji haya kwa ajili ya kufua nguo?', 'A household tested their borehole water and found it failed to lather even AFTER boiling it thoroughly and letting it cool. They now want a method that removes BOTH temporary and permanent water hardness for laundry.', 'Familia moja ilipima maji ya kisima chake na kugundua hayatoi povu hata BAADA ya kuchemshwa vizuri na kupoa. Sasa wanataka njia itakayoondoa ugumu wa muda mfupi na wa kudumu kwa ajili ya kufua.',
  'HARD', '[{"id":"A","text":"Adding washing soda (sodium carbonate)"},{"id":"B","text":"Filtering it through a clean cloth only"},{"id":"C","text":"Freezing the water into ice cubes"},{"id":"D","text":"Adding more cooking salt"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Since boiling did not soften the water, it has permanent hardness. Washing soda precipitates calcium/magnesium ions to soften it.', 'Kwa kuwa kuchemsha hakukulainisha maji, yana ugumu wa kudumu. Magadi ya kufulia (washing soda) huondoa ioni za kalsiamu/magnesiamu.', 'Boiling failed, so choose the chemical additive used for laundry softening.', 'Kuchemsha kumeshindwa, hivyo chagua kemikali ya kufulia inayolainisha maji.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Integrated-Science-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-integrated-science/ (cross-checked with https://www.scribd.com/document/820325592/GRADE-9-INTEGRATED-SCIENCE-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.3 Water hardness","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ISCI-Q10', 'grade-9', 'substrand-int-sci-g9-chemistry-01', 'FILL_BLANK',
  'In a neutral atom, the number of protons is always equal to the number of ______.', 'Katika atomi isiyo na chaji, idadi ya protoni daima ni sawa na idadi ya ______.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["electrons","Electrons","ELECTRONS"]'::jsonb, 'In a neutral atom, the number of protons is always equal to the number of ______.',
  'Positive protons (+1) cancel negative electrons (−1), so a neutral atom must contain equal counts of both particles.', 'Protoni chanya (+1) husawazisha elektroni hasi (−1), hivyo atomi isiyo na chaji ina idadi sawa ya zote mbili.', 'Name the negatively charged particles orbiting outside the nucleus.', 'Taja chembe zenye chaji hasi zinazozunguka nje ya kiini.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Integrated-Science-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-integrated-science/ (cross-checked with https://www.scribd.com/document/820325592/GRADE-9-INTEGRATED-SCIENCE-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.1 Structure of the atom","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ISCI-Q11', 'grade-9', 'substrand-int-sci-g9-chemistry-02', 'FILL_BLANK',
  'Coating iron roofing sheets (mabati) with a thin layer of zinc to prevent rusting is called ______.', 'Kupaka mabati ya chuma safu nyembamba ya zinki ili kuzuia kutu huitwa ______.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["galvanizing","galvanising","Galvanizing","Galvanising"]'::jsonb, 'Coating iron roofing sheets (mabati) with a thin layer of zinc to prevent rusting is called ______.',
  'Galvanizing coats iron or steel with zinc, blocking water and oxygen so the roofing sheet resists rusting for years.', 'Kugalvaniza (galvanizing) hufunika chuma kwa zinki, kuzuia maji na oksijeni ili mabati yasishike kutu haraka.', 'It starts with ''g'' and refers to protecting iron with a zinc coating.', 'Neno hili la Kiingereza linaanza na herufi ''g'' na hutumia madini ya zinki.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Integrated-Science-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-integrated-science/ (cross-checked with https://www.scribd.com/document/820325592/GRADE-9-INTEGRATED-SCIENCE-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.2 Metals and Alloys","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ISCI-Q12', 'grade-9', 'substrand-int-sci-g9-chemistry-02', 'TRUE_FALSE',
  'True or False: Iron can rust in completely dry air even when no water or moisture is present.', 'Kweli au Si kweli: Chuma kinaweza kushika kutu katika hewa kavu kabisa hata bila maji au unyevu.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'False. Rusting of iron requires BOTH oxygen (air) and water (moisture); removing either condition prevents rust.', 'Si kweli. Kutu ya chuma inahitaji vyote VIWILI: oksijeni (hewa) na maji (unyevu); kuondoa kimoja huzuia kutu.', 'Remember the two conditions needed together in the iron-nail rusting test.', 'Kumbuka masharti mawili yanayohitajika pamoja katika jaribio la msumari.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Integrated-Science-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-integrated-science/ (cross-checked with https://www.scribd.com/document/820325592/GRADE-9-INTEGRATED-SCIENCE-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.2 Metals and Alloys","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ISCI-Q13', 'grade-9', 'substrand-int-sci-g9-chemistry-02', 'TRUE_FALSE',
  'True or False: Hard water contains dissolved calcium that can help support strong bones and teeth when drunk.', 'Kweli au Si kweli: Maji magumu yana kalsiamu iliyoyeyuka inayosaidia kujenga mifupa na meno imara.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'True. Although hard water wastes soap and scales kettles, dissolved calcium is a beneficial mineral for bones and teeth.', 'Kweli. Ingawa maji magumu hupoteza sabuni na kuacha ukoko birikani, kalsiamu yake ni faida kwa mifupa na meno.', 'Think about one advantage of drinking hard water despite laundry drawbacks.', 'Fikiria faida moja ya kunywa maji magumu licha ya changamoto za kufulia.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Integrated-Science-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-integrated-science/ (cross-checked with https://www.scribd.com/document/820325592/GRADE-9-INTEGRATED-SCIENCE-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.3 Water hardness","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ISCI-Q14', 'grade-9', 'substrand-int-sci-g9-chemistry-01', 'MATCHING',
  'Match each Grade 9 chemistry item to its exact charge or composition.', 'Oanisha kila kipengele cha kemia ya Gredi ya 9 na chaji au muundo wake sahihi.', NULL, NULL,
  'HARD', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"Proton","rightId":"r1","rightText":"Relative charge +1 (in nucleus)"},{"id":"pair-2","leftId":"l2","leftText":"Neutron","rightId":"r2","rightText":"Relative charge 0 (in nucleus)"},{"id":"pair-3","leftId":"l3","leftText":"Electron","rightId":"r3","rightText":"Relative charge −1 (in shells)"},{"id":"pair-4","leftId":"l4","leftText":"Bronze alloy","rightId":"r4","rightText":"Copper + Tin"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Protons carry +1 in the nucleus, neutrons carry 0 in the nucleus, electrons carry −1 in shells, and bronze is copper plus tin.', 'Protoni ni +1 ndani ya kiini, nyutroni ni 0 ndani ya kiini, elektroni ni −1 kwenye mizingo, na bronze ni shaba + bati.', 'Remember positive protons, neutral neutrons, negative electrons, and bronze composition.', 'Kumbuka protoni chanya, nyutroni bila chaji, elektroni hasi, na muundo wa bronze.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Integrated-Science-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-integrated-science/ (cross-checked with https://www.scribd.com/document/820325592/GRADE-9-INTEGRATED-SCIENCE-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.1 Structure of the atom","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-ISCI-Q15', 'grade-9', 'substrand-int-sci-g9-chemistry-01', 'ORDERING',
  'Arrange these four elements in ASCENDING order of atomic number (from smallest Z to largest Z).', 'Panga elementi hizi nne kwa mpangilio wa KUPANDA wa nambari ya atomi (kutoka Z ndogo hadi kubwa).', NULL, NULL,
  'HARD', '[{"id":"E1","text":"Carbon (2.4)"},{"id":"E2","text":"Oxygen (2.6)"},{"id":"E3","text":"Sodium (2.8.1)"},{"id":"E4","text":"Chlorine (2.8.7)"}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["E1","E2","E3","E4"]'::jsonb, '[]'::jsonb, NULL,
  'Adding the electrons in each arrangement gives Carbon Z=6, Oxygen Z=8, Sodium Z=11, and Chlorine Z=17 (6 < 8 < 11 < 17).', 'Kujumlisha elektroni kunatoa Kaboni Z=6, Oksijeni Z=8, Sodiamu Z=11, na Klorini Z=17 (6 < 8 < 11 < 17).', 'Add the digits inside each electron arrangement to find its atomic number Z.', 'Jumlisha nambari ndani ya kila mpangilio wa elektroni kupata nambari ya atomi Z.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Integrated-Science-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-integrated-science/ (cross-checked with https://www.scribd.com/document/820325592/GRADE-9-INTEGRATED-SCIENCE-CURRICULUM-DESIGN-compressed)', '{"track":"v2","batch_id":"JIF-G9-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.1 Structure of the atom","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;