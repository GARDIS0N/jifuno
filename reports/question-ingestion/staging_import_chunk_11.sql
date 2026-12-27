-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 11 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ISCI-Q01', 'grade-8', 'substrand-int-sci-g8-matter-chemistry-01', 'MULTIPLE_CHOICE',
  'Which statement BEST describes a chemical compound?', 'Ni kauli ipi inayoelezea VIZURI ZAIDI kampaundi ya kikemia?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Two or more elements chemically joined together"},{"id":"B","text":"A single type of atom that cannot be broken down"},{"id":"C","text":"Any solid object larger than a grain of sand"},{"id":"D","text":"Sand and iron filings stirred together loosely"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'A compound forms when atoms of two or more different elements bond chemically, such as hydrogen and oxygen forming water.', 'Kampaundi huundwa wakati atomi za elementi mbili au zaidi tofauti zinapoungana kikemia, kama hidrojeni na oksijeni kuunda maji.', 'Contrast a pure element (one atom type) with a compound (two or more joined chemically).', 'Linganisha elementi (aina moja ya atomi) na kampaundi (mbili au zaidi zilizoungana kikemia).',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-798-0): https://freeexams.co.ke/wp-content/uploads/2024/11/Integrated-Science-Grade-8-Curriculum-Designs.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-integrated-science/)', '{"track":"v2","batch_id":"JIF-G8-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.1 Elements and Compounds","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ISCI-Q02', 'grade-8', 'substrand-int-sci-g8-matter-chemistry-01', 'MULTIPLE_CHOICE',
  'What is the correct chemical symbol for the element Sodium?', 'Ni ipi alama sahihi ya kikemia ya elementi ya Sodiamu?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Na"},{"id":"B","text":"So"},{"id":"C","text":"Sd"},{"id":"D","text":"S"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Sodium takes its symbol Na from its Latin name Natrium (always capital N followed by lowercase a).', 'Sodiamu huchukua alama yake Na kutoka jina lake la Kilatini Natrium (herufi kubwa N ikifuatiwa na ndogo a).', 'Remember Sodium''s Latin name, Natrium — not its English spelling.', 'Kumbuka jina la Kilatini la Sodiamu, Natrium — si herufi za Kiingereza.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-798-0): https://freeexams.co.ke/wp-content/uploads/2024/11/Integrated-Science-Grade-8-Curriculum-Designs.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-integrated-science/)', '{"track":"v2","batch_id":"JIF-G8-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.1 Elements and Compounds","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ISCI-Q03', 'grade-8', 'substrand-int-sci-g8-matter-chemistry-01', 'MULTIPLE_CHOICE',
  'In which state of matter are particles packed tightly in fixed positions and only vibrate?', 'Ni hali ipi ya maada ambamo chembe zimebanana kwa karibu na hutetemeka mahali pamoja tu?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Solid"},{"id":"B","text":"Liquid"},{"id":"C","text":"Gas"},{"id":"D","text":"Vapour"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'In solids, strong forces hold particles tightly in fixed arrangements where they vibrate in place, giving solids a definite shape.', 'Katika yabisi (solid), nguvu kubwa huzishika chembe kwa uthabiti na huzifanya kutetemeka mahali pamoja, zikitoa umbo kamili.', 'Pick the state of matter that keeps its exact shape without a container.', 'Chagua hali ya maada inayohifadhi umbo lake bila chombo.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-798-0): https://freeexams.co.ke/wp-content/uploads/2024/11/Integrated-Science-Grade-8-Curriculum-Designs.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-integrated-science/)', '{"track":"v2","batch_id":"JIF-G8-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.2 Physical and chemical changes","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ISCI-Q04', 'grade-8', 'substrand-int-sci-g8-matter-chemistry-01', 'MULTIPLE_CHOICE',
  'Which of the following is an example of a CHEMICAL change?', 'Ni lipi kati ya haya ni mfano wa mabadiliko ya KIKEMIA?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Burning dry firewood to ash and smoke"},{"id":"B","text":"Melting an ice cube into liquid water"},{"id":"C","text":"Dissolving table salt in warm water"},{"id":"D","text":"Cutting a piece of cardboard in half"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Burning firewood creates new substances (ash, smoke, gases) irreversibly, making it a classic chemical change.', 'Kuunguza kuni huunda vitu vipya kabisa (majivu, moshi, gesi) na hakiwezi kurudishwa nyuma, hivyo ni badiliko la kikemia.', 'Choose the change that produces completely new substances and cannot be reversed.', 'Chagua badiliko linalounda dutu mpya kabisa na haliwezi kurudishwa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-798-0): https://freeexams.co.ke/wp-content/uploads/2024/11/Integrated-Science-Grade-8-Curriculum-Designs.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-integrated-science/)', '{"track":"v2","batch_id":"JIF-G8-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.2 Physical and chemical changes","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ISCI-Q05', 'grade-8', 'substrand-int-sci-g8-matter-chemistry-01', 'MULTIPLE_CHOICE',
  'Which THREE components form the fire triangle?', 'Ni vipengele vipi VITATU vinavyounda pembe tatu ya moto?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Fuel, heat, and oxygen"},{"id":"B","text":"Water, smoke, and ash"},{"id":"C","text":"Sand, soil, and carbon dioxide"},{"id":"D","text":"Wood, water, and wind"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Every fire needs fuel to burn, heat to ignite, and oxygen to keep combustion going. Removing any one side stops the fire.', 'Kila moto unahitaji nishati (fuel), joto (heat), na oksijeni (oxygen). Kuondoa kimoja tu huzima moto.', 'Think of the three essentials you must have together for a flame to burn.', 'Fikiria mahitaji matatu ya lazima ili mwali wa moto uwake.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-798-0): https://freeexams.co.ke/wp-content/uploads/2024/11/Integrated-Science-Grade-8-Curriculum-Designs.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-integrated-science/)', '{"track":"v2","batch_id":"JIF-G8-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.3 Classes of fire","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ISCI-Q06', 'grade-8', 'substrand-int-sci-g8-matter-chemistry-01', 'MULTIPLE_CHOICE',
  'Which material is safest for cooling a small Class A fire involving dry paper or wood?', 'Ni nyenzo ipi iliyo salama zaidi kupoza moto mdogo wa Daraja A (karatasi kavu au kuni)?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Clean water"},{"id":"B","text":"Cooking oil"},{"id":"C","text":"Paraffin (kerosene)"},{"id":"D","text":"Dry grass"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Water safely cools Class A solid fuels like wood and paper below their ignition temperature, breaking the heat side of the triangle.', 'Maji hupoza moto wa Daraja A kama kuni na karatasi kwa usalama, yakiondoa joto kwenye pembe tatu ya moto.', 'Select the liquid that removes heat from burning wood or paper.', 'Chagua kimiminika kinachoondoa joto kwenye kuni au karatasi zinazowaka.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-798-0): https://freeexams.co.ke/wp-content/uploads/2024/11/Integrated-Science-Grade-8-Curriculum-Designs.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-integrated-science/)', '{"track":"v2","batch_id":"JIF-G8-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.3 Classes of fire","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ISCI-Q07', 'grade-8', 'substrand-int-sci-g8-matter-chemistry-01', 'SCENARIO',
  'Which word equation accurately represents this chemical reaction?', 'Ni mlingano upi wa maneno unaowakilisha mmenyuko huu kwa usahihi?', 'In a laboratory demonstration, Grade 8 learners heat shiny sodium metal carefully in chlorine gas inside a fume chamber. A white crystalline solid forms that tastes salty when safely produced as food-grade salt.', 'Katika maonyesho ya maabara, wanafunzi wa Gredi ya 8 huona sodiamu ikiunguzwa kwa uangalifu ndani ya gesi ya klorini. Chumvi nyeupe ya fuwele huundwa ambayo ni chumvi ya kawaida ya chakula.',
  'MEDIUM', '[{"id":"A","text":"Sodium + Chlorine → Sodium chloride"},{"id":"B","text":"Sodium chloride → Water + Oxygen"},{"id":"C","text":"Carbon + Oxygen → Sodium chloride"},{"id":"D","text":"Sodium + Water → Carbon dioxide"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Reactants sit on the left (Sodium + Chlorine) and the compound product sits on the right (Sodium chloride).', 'Viitikio hukaa kushoto (Sodiamu + Klorini) na zao la kampaundi hukaa kulia (Sodiamu kloridi).', 'Put the two starting elements before the arrow and the compound after it.', 'Weka elementi mbili za mwanzo kabla ya mshale na kampaundi baada ya mshale.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-798-0): https://freeexams.co.ke/wp-content/uploads/2024/11/Integrated-Science-Grade-8-Curriculum-Designs.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-integrated-science/)', '{"track":"v2","batch_id":"JIF-G8-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.1 Elements and Compounds","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ISCI-Q08', 'grade-8', 'substrand-int-sci-g8-matter-chemistry-01', 'SCENARIO',
  'What boiling point reading should Mercy expect for the salty water in Beaker 2?', 'Mercy anapaswa kutarajia kipimo kipi cha kiwango cha mchemko kwa maji yenye chumvi katika Bika ya 2?', 'Mercy boiled two beakers of water at sea level. Beaker 1 contained pure distilled water and boiled sharply at 100°C. Beaker 2 had two spoons of salt dissolved in it.', 'Mercy alichemsha bika mbili za maji usawa wa bahari. Bika ya 1 ilikuwa na maji safi yaliyochemka haswa kwa 100°C. Bika ya 2 ilikuwa na vijiko viwili vya chumvi iliyoyeyushwa.',
  'MEDIUM', '[{"id":"A","text":"A temperature range ABOVE 100°C"},{"id":"B","text":"A sharp temperature BELOW 90°C"},{"id":"C","text":"Exactly 0°C"},{"id":"D","text":"It will stop being able to boil forever"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Dissolved salt acts as an impurity, raising the boiling point of water above 100°C over a temperature range.', 'Chumvi iliyoyeyuka hufanya kama uchafu (impurity), ikipandisha kiwango cha mchemko cha maji juu ya 100°C.', 'Remember what impurities do to the boiling point of a pure liquid.', 'Kumbuka kile uchafu (impurities) hufanya kwa kiwango cha mchemko cha maji safi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-798-0): https://freeexams.co.ke/wp-content/uploads/2024/11/Integrated-Science-Grade-8-Curriculum-Designs.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-integrated-science/)', '{"track":"v2","batch_id":"JIF-G8-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.2 Physical and chemical changes","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ISCI-Q09', 'grade-8', 'substrand-int-sci-g8-matter-chemistry-01', 'SCENARIO',
  'Which action is SAFEST to control this burning cooking-oil fire?', 'Ni hatua ipi iliyo SALAMA ZAIDI kudhibiti moto huu wa mafuta ya kupikia?', 'A small fire starts inside a frying pan containing hot cooking oil on an electric cooker in a kitchen. An adult stands nearby ready to shut off power and stop the small flame safely.', 'Moto mdogo unawaka ndani ya kikaango chenye mafuta moto ya kupikia kwenye jiko la umeme jikoni. Mtu mzima yuko karibu tayari kuzima umeme na kuuzima moto huo mdogo kwa usalama.',
  'HARD', '[{"id":"A","text":"Switch off heat and smother with a flat metal lid or fire blanket"},{"id":"B","text":"Pour a full bucket of cold water directly into the hot oil"},{"id":"C","text":"Fan the flames strongly with a cardboard sheet"},{"id":"D","text":"Splash paraffin onto the frying pan"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Water causes burning oil to splatter and explode outward. Cutting power and smothering with a metal lid removes oxygen safely.', 'Maji hufanya mafuta yanayowaka kuruka na kusambaa. Kuzima moto na kufunika kwa mfuniko wa chuma huondoa oksijeni kwa usalama.', 'Never use water on burning oil — choose the action that cuts off oxygen.', 'Usitumie maji kwenye mafuta yanayowaka — chagua kitendo kinachokata oksijeni.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-798-0): https://freeexams.co.ke/wp-content/uploads/2024/11/Integrated-Science-Grade-8-Curriculum-Designs.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-integrated-science/)', '{"track":"v2","batch_id":"JIF-G8-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.3 Classes of fire","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ISCI-Q10', 'grade-8', 'substrand-int-sci-g8-matter-chemistry-01', 'FILL_BLANK',
  'The chemical symbol Fe stands for the element ______ (from its Latin name Ferrum).', 'Alama ya kikemia Fe inawakilisha elementi ya ______ (kutoka jina la Kilatini Ferrum).', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["iron","Iron","IRON"]'::jsonb, 'The chemical symbol Fe stands for the element ______ (from its Latin name Ferrum).',
  'The Latin name Ferrum gives Iron its universal symbol Fe, commonly used in construction steel and red blood cells.', 'Jina la Kilatini Ferrum linaipa chuma (iron) alama yake ya kimataifa Fe.', 'Think of the common metal that rusts in air and water and starts with ''i''.', 'Fikiria metali ya kawaida inayoshika kutu ikiwa kwenye hewa na maji.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-798-0): https://freeexams.co.ke/wp-content/uploads/2024/11/Integrated-Science-Grade-8-Curriculum-Designs.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-integrated-science/)', '{"track":"v2","batch_id":"JIF-G8-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.1 Elements and Compounds","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ISCI-Q11', 'grade-8', 'substrand-int-sci-g8-matter-chemistry-01', 'FILL_BLANK',
  'Melting ice back and forth into liquid water is a ______ change because no new substance is formed.', 'Kuyeyusha barafu kuwa maji ni badiliko la ______ kwa sababu hakuna dutu mpya inayoundwa.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["physical","Physical","PHYSICAL"]'::jsonb, 'Melting ice back and forth into liquid water is a ______ change because no new substance is formed.',
  'A physical change alters shape or state without creating a new chemical substance and is usually easy to reverse.', 'Badiliko la kimaumbile (physical) hubadilisha umbo au hali bila kuunda dutu mpya ya kikemia.', 'Opposite of a chemical change; starts with ''p''.', 'Kinyume cha badiliko la kikemia (kimaumbile / physical).',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-798-0): https://freeexams.co.ke/wp-content/uploads/2024/11/Integrated-Science-Grade-8-Curriculum-Designs.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-integrated-science/)', '{"track":"v2","batch_id":"JIF-G8-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.2 Physical and chemical changes","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ISCI-Q12', 'grade-8', 'substrand-int-sci-g8-matter-chemistry-01', 'TRUE_FALSE',
  'True or False: Pouring water onto a live electrical fire is dangerous because water can conduct electricity.', 'Kweli au Si kweli: Kumwaga maji kwenye moto wa umeme ni hatari kwa sababu maji hupitisha umeme.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'True. Ordinary tap water conducts electricity and creates a severe electrocution hazard; use CO₂ or dry powder after switching power off.', 'Kweli. Maji ya kawaida hupitisha umeme na yanaweza kusababisha mshtuko wa umeme; tumia CO₂ au poda kavu baada ya kuzima umeme.', 'Think about whether tap water carries electric current safely or dangerously.', 'Fikiria ikiwa maji ya mfereji hupitisha mkondo wa umeme.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-798-0): https://freeexams.co.ke/wp-content/uploads/2024/11/Integrated-Science-Grade-8-Curriculum-Designs.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-integrated-science/)', '{"track":"v2","batch_id":"JIF-G8-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.3 Classes of fire","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ISCI-Q13', 'grade-8', 'substrand-int-sci-g8-matter-chemistry-01', 'TRUE_FALSE',
  'True or False: Removing oxygen alone cannot put out a fire if fuel and heat are still present.', 'Kweli au Si kweli: Kuondoa oksijeni pekee hakuwezi kuzima moto ikiwa nishati na joto bado vipo.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'False. All three sides of the fire triangle are required; removing ANY single side (fuel, heat, or oxygen) extinguishes the fire.', 'Si kweli. Pande zote tatu za pembe tatu ya moto zinahitajika; kuondoa upande MMOJA tu huzima moto.', 'Recall whether a candle keeps burning when covered tightly by a jar.', 'Kumbuka kinachotokea kwa mshumaa ukifunikwa kabisa na glasi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-798-0): https://freeexams.co.ke/wp-content/uploads/2024/11/Integrated-Science-Grade-8-Curriculum-Designs.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-integrated-science/)', '{"track":"v2","batch_id":"JIF-G8-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.3 Classes of fire","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ISCI-Q14', 'grade-8', 'substrand-int-sci-g8-matter-chemistry-01', 'MATCHING',
  'Match each Latin-derived chemical symbol to its exact English element name.', 'Oanisha kila alama ya kikemia ya Kilatini na jina sahihi la elementi.', NULL, NULL,
  'HARD', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"Na","rightId":"r1","rightText":"Sodium (Natrium)"},{"id":"pair-2","leftId":"l2","leftText":"Fe","rightId":"r2","rightText":"Iron (Ferrum)"},{"id":"pair-3","leftId":"l3","leftText":"Cu","rightId":"r3","rightText":"Copper (Cuprum)"},{"id":"pair-4","leftId":"l4","leftText":"Au","rightId":"r4","rightText":"Gold (Aurum)"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'All four symbols come from Latin: Na = Sodium, Fe = Iron, Cu = Copper, and Au = Gold.', 'Alama zote nne zinatoka Kilatini: Na = Sodiamu, Fe = Chuma (Iron), Cu = Shaba (Copper), na Au = Dhahabu (Gold).', 'Recall Natrium, Ferrum, Cuprum, and Aurum from Lesson 1.1.', 'Kumbuka Natrium, Ferrum, Cuprum, na Aurum kutoka Somo 1.1.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-798-0): https://freeexams.co.ke/wp-content/uploads/2024/11/Integrated-Science-Grade-8-Curriculum-Designs.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-integrated-science/)', '{"track":"v2","batch_id":"JIF-G8-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.1 Elements and Compounds","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G8-ISCI-Q15', 'grade-8', 'substrand-int-sci-g8-matter-chemistry-01', 'ORDERING',
  'Arrange the heating process of ice from coldest to hottest state in ASCENDING particle speed.', 'Panga hatua za kupasha moto barafu kutoka hali baridi zaidi hadi moto zaidi kwa mwendo wa chembe.', NULL, NULL,
  'HARD', '[{"id":"M1","text":"Solid ice (particles vibrate in fixed spots)"},{"id":"M2","text":"Melting point (ice turning into water at 0°C)"},{"id":"M3","text":"Liquid water (particles slide past each other)"},{"id":"M4","text":"Water vapour / steam (particles move freely & rapidly)"}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["M1","M2","M3","M4"]'::jsonb, '[]'::jsonb, NULL,
  'As heat increases, solid ice reaches its melting point (0°C), becomes liquid water, and finally boils into fast-moving steam.', 'Joto linapoongezeka, barafu hufikia kiwango cha kuyeyuka (0°C), huwa maji, kisha huchemka kuwa mvuke wenye kasi kubwa.', 'Begin with coldest solid ice and end with the fastest-moving gas particles.', 'Anza na barafu baridi na umalizie na mvuke unaosonga kwa kasi zaidi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD JUNIOR SCHOOL INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/) + REVISED 2024 MIRRORS (ISBN 978-9914-43-798-0): https://freeexams.co.ke/wp-content/uploads/2024/11/Integrated-Science-Grade-8-Curriculum-Designs.pdf and https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-8-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE2024-TEACHER.CO_.KE_.pdf (cross-checked with https://teachme.co.ke/tools/scheme-of-work/grade-8-integrated-science/)', '{"track":"v2","batch_id":"JIF-G8-ISCI-MIXTURES-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Mixtures, Elements and Compounds","sub_strand":"1.2 Physical and chemical changes","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;