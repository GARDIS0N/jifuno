-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 1 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-AGRI-Q01', 'grade-4', 'substrand-g4-agri-u1', 'MULTIPLE_CHOICE',
  'Which of the following materials is suitable for making compost manure?', 'Ni nyenzo ipi kati ya hizi inayofaa kutengeneza mbolea ya mboji?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Vegetable peelings and dry leaves"},{"id":"B","text":"Plastic bottle caps"},{"id":"C","text":"Broken glass pieces"},{"id":"D","text":"Rusty metal nails"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Organic plant and kitchen wastes like vegetable peelings and dry leaves decay naturally to form nutrient-rich compost manure.', 'Takataka za kikaboni kama maganda ya mboga na majani makavu huoza kwa urahisi na kutengeneza mbolea ya mboji yenye virutubisho.', 'Choose the natural material that once came from a living plant and can rot.', 'Chagua nyenzo ya asili iliyotoka kwenye mimea na inayoweza kuoza.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD UPPER PRIMARY INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/) + REVISED 2024 MIRRORS: https://www.eeducationgroup.com/wp-content/uploads/2024/01/GRADE-4-AGRICULTURE-NUTRITION.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-4-agriculture-and-nutrition/ (cross-checked with https://www.scribd.com/document/728031959/GRADE-4-RATIONALISED-AGRICULTURE-NUTRITION)', '{"track":"v2","batch_id":"JIF-G4-AGRI-CONSERVATION-BATCH-001","learning_area":"Agriculture and Nutrition","strand":"1.0 Conservation of Resources","sub_strand":"1.1 Soil Conservation","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-AGRI-Q02', 'grade-4', 'substrand-g4-agri-u1', 'MULTIPLE_CHOICE',
  'Why are dry twigs placed at the bottom of a compost heap?', 'Kwa nini vijiti vikavu huwekwa chini ya rundo la mboji?', NULL, NULL,
  'EASY', '[{"id":"A","text":"To allow air to circulate through the heap"},{"id":"B","text":"To keep the compost completely dry forever"},{"id":"C","text":"To stop helpful organisms from entering"},{"id":"D","text":"To make the heap heavier to carry"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Dry twigs create small gaps at the base so air flows upward through the heap, helping tiny decomposers break down the wastes.', 'Vijiti vikavu hutengeneza nafasi za hewa kupita chini ya rundo, kusaidia viumbe wadogo kuozesha takataka haraka.', 'Think about what tiny organisms inside the heap need in order to breathe.', 'Fikiria kile viumbe wadogo ndani ya rundo wanahitaji ili kupumua.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD UPPER PRIMARY INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/) + REVISED 2024 MIRRORS: https://www.eeducationgroup.com/wp-content/uploads/2024/01/GRADE-4-AGRICULTURE-NUTRITION.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-4-agriculture-and-nutrition/ (cross-checked with https://www.scribd.com/document/728031959/GRADE-4-RATIONALISED-AGRICULTURE-NUTRITION)', '{"track":"v2","batch_id":"JIF-G4-AGRI-CONSERVATION-BATCH-001","learning_area":"Agriculture and Nutrition","strand":"1.0 Conservation of Resources","sub_strand":"1.1 Soil Conservation","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-AGRI-Q03', 'grade-4', 'substrand-g4-agri-u2', 'MULTIPLE_CHOICE',
  'How does drip irrigation supply water to growing crops?', 'Umwagiliaji wa matone huwasilishaje maji kwa mimea inayokua?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Slowly, drop by drop, near the plant roots"},{"id":"B","text":"By spraying high into the air over leaves"},{"id":"C","text":"By flooding the whole garden path at once"},{"id":"D","text":"Only after the plants turn completely brown"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Drip irrigation releases water slowly right at the root zone, so almost every drop reaches the plant instead of running away.', 'Umwagiliaji wa matone hutoa maji polepole moja kwa moja kwenye mizizi ya mmea ili maji yasipotee ovyo.', 'The clue is in the word ''drip''—where do plants absorb water from?', 'Kidokezo kipo kwenye neno ''matone''—mimea hunyonya maji wapi?',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD UPPER PRIMARY INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/) + REVISED 2024 MIRRORS: https://www.eeducationgroup.com/wp-content/uploads/2024/01/GRADE-4-AGRICULTURE-NUTRITION.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-4-agriculture-and-nutrition/ (cross-checked with https://www.scribd.com/document/728031959/GRADE-4-RATIONALISED-AGRICULTURE-NUTRITION)', '{"track":"v2","batch_id":"JIF-G4-AGRI-CONSERVATION-BATCH-001","learning_area":"Agriculture and Nutrition","strand":"1.0 Conservation of Resources","sub_strand":"1.2 Water Conservation","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-AGRI-Q04', 'grade-4', 'substrand-g4-agri-u2', 'MULTIPLE_CHOICE',
  'Which recycled household item can be used to make a simple drip irrigation unit?', 'Ni kifaa kipi cha nyumbani kinachoweza kutumika tena kutengeneza umwagiliaji rahisi wa matone?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Clean plastic water bottle"},{"id":"B","text":"Cardboard shoe box"},{"id":"C","text":"Cotton bedsheet"},{"id":"D","text":"Paper envelope"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Clean plastic bottles hold water without tearing and can have tiny holes punched near the base to release water slowly at the roots.', 'Chupa safi za plastiki hushika maji bila kuraruka na zinaweza kutobolewa matundu madogo ili kutoa maji polepole mizizini.', 'Pick the strong waterproof container that holds water without getting soggy.', 'Chagua chombo imara kisicholowa au kuraruka kinaposhika maji.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD UPPER PRIMARY INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/) + REVISED 2024 MIRRORS: https://www.eeducationgroup.com/wp-content/uploads/2024/01/GRADE-4-AGRICULTURE-NUTRITION.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-4-agriculture-and-nutrition/ (cross-checked with https://www.scribd.com/document/728031959/GRADE-4-RATIONALISED-AGRICULTURE-NUTRITION)', '{"track":"v2","batch_id":"JIF-G4-AGRI-CONSERVATION-BATCH-001","learning_area":"Agriculture and Nutrition","strand":"1.0 Conservation of Resources","sub_strand":"1.2 Water Conservation","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-AGRI-Q05', 'grade-4', 'substrand-g4-agri-u1', 'MULTIPLE_CHOICE',
  'Which of these is a common cooking fuel used in Kenyan homes?', 'Ni ipi kati ya hizi ni nishati ya kawaida ya kupikia inayotumika katika nyumba za Kenya?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Charcoal"},{"id":"B","text":"Rainwater"},{"id":"C","text":"Garden soil"},{"id":"D","text":"Sandpaper"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Charcoal, along with firewood, cooking gas (LPG), and kerosene, is widely used to provide heat for cooking food in Kenyan homes.', 'Makaa, pamoja na kuni, gesi ya kupikia (LPG), na mafuta ya taa, hutumika sana kutoa joto la kupikia nyumbani.', 'Think of the black fuel commonly burned inside a metal or ceramic jiko.', 'Fikiria nishati nyeusi inayowashwa mara nyingi ndani ya jiko.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD UPPER PRIMARY INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/) + REVISED 2024 MIRRORS: https://www.eeducationgroup.com/wp-content/uploads/2024/01/GRADE-4-AGRICULTURE-NUTRITION.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-4-agriculture-and-nutrition/ (cross-checked with https://www.scribd.com/document/728031959/GRADE-4-RATIONALISED-AGRICULTURE-NUTRITION)', '{"track":"v2","batch_id":"JIF-G4-AGRI-CONSERVATION-BATCH-001","learning_area":"Agriculture and Nutrition","strand":"1.0 Conservation of Resources","sub_strand":"1.3 Fuel Conservation","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-AGRI-Q06', 'grade-4', 'substrand-g4-agri-u1', 'MULTIPLE_CHOICE',
  'Why should you cover a sufuria with a tight-fitting lid while boiling food?', 'Kwa nini sufuria inapaswa kufunikwa kwa mfuniko unaobana wakati wa kuchemsha chakula?', NULL, NULL,
  'EASY', '[{"id":"A","text":"To trap heat so food cooks faster using less fuel"},{"id":"B","text":"To make the fire burn out before water boils"},{"id":"C","text":"To let all the steam escape immediately"},{"id":"D","text":"To cool the food down while on the stove"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'A tight-fitting lid traps heat and steam inside the sufuria, reducing cooking time and conserving gas, charcoal, or firewood.', 'Mfuniko unaobana huhifadhi joto na mvuke ndani ya sufuria, na kufanya chakula kiive haraka kwa kutumia nishati kidogo.', 'Think about what happens to hot steam when a pot has no lid.', 'Fikiria kinachotokea kwa mvuke wa moto sufuria ikiwa haina mfuniko.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD UPPER PRIMARY INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/) + REVISED 2024 MIRRORS: https://www.eeducationgroup.com/wp-content/uploads/2024/01/GRADE-4-AGRICULTURE-NUTRITION.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-4-agriculture-and-nutrition/ (cross-checked with https://www.scribd.com/document/728031959/GRADE-4-RATIONALISED-AGRICULTURE-NUTRITION)', '{"track":"v2","batch_id":"JIF-G4-AGRI-CONSERVATION-BATCH-001","learning_area":"Agriculture and Nutrition","strand":"1.0 Conservation of Resources","sub_strand":"1.3 Fuel Conservation","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-AGRI-Q07', 'grade-4', 'substrand-g4-agri-u1', 'SCENARIO',
  'Which action should Amina take before adding the collected items to the compost heap?', 'Amina anapaswa kuchukua hatua ipi kabla ya kuweka vitu vilivyokusanywa kwenye rundo la mboji?', 'Amina''s class collected kitchen scraps, slashed grass, and a plastic juice wrapper from the school compound. She wants to build a compost heap that turns into safe, healthy manure for the vegetable garden.', 'Darasa la Amina lilikusanya mabaki ya jikoni, nyasi zilizokatwa, na karatasi ya plastiki ya juisi uwanjani. Anataka kutengeneza rundo la mboji litakalogeuka kuwa mbolea salama kwa bustani ya mboga.',
  'MEDIUM', '[{"id":"A","text":"Remove the plastic wrapper because it does not rot"},{"id":"B","text":"Bury the plastic wrapper at the very bottom"},{"id":"C","text":"Shred the plastic wrapper into tiny pieces and mix it in"},{"id":"D","text":"Throw away the vegetable scraps and keep only the plastic"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Plastic does not decompose naturally and pollutes the soil, so Amina must remove it before composting the organic scraps and grass.', 'Plastiki haiozi kiasili na huchafua udongo, kwa hivyo Amina lazima aiondoe kabla ya kuweka mabaki ya mboga na nyasi.', 'Ask yourself which item in Amina''s pile is non-biodegradable.', 'Jiulize ni kitu kipi katika rundo la Amina ambacho hakiozi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD UPPER PRIMARY INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/) + REVISED 2024 MIRRORS: https://www.eeducationgroup.com/wp-content/uploads/2024/01/GRADE-4-AGRICULTURE-NUTRITION.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-4-agriculture-and-nutrition/ (cross-checked with https://www.scribd.com/document/728031959/GRADE-4-RATIONALISED-AGRICULTURE-NUTRITION)', '{"track":"v2","batch_id":"JIF-G4-AGRI-CONSERVATION-BATCH-001","learning_area":"Agriculture and Nutrition","strand":"1.0 Conservation of Resources","sub_strand":"1.1 Soil Conservation","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-AGRI-Q08', 'grade-4', 'substrand-g4-agri-u2', 'SCENARIO',
  'Which change will BEST conserve water and reduce weeds in David''s garden?', 'Mabadiliko yapi yatahifadhi maji VIZURI ZAIDI na kupunguza magugu katika bustani ya David?', 'During a hot, dry month in Kitui, David waters his spinach beds every afternoon by splashing buckets of water all over the paths and leaves. Soon the tank runs low and many weeds grow between the rows.', 'Wakati wa mwezi wa joto na ukame huko Kitui, David humwagilia matuta ya spinachi kila mchana kwa kumwaga ndoo za maji kwenye njia na majani yote. Muda si mrefu tanki linapungua maji na magugu mengi yanaota katikati ya mistari.',
  'MEDIUM', '[{"id":"A","text":"Switch to bottle drip irrigation at the base of each plant"},{"id":"B","text":"Splash twice as much water every afternoon"},{"id":"C","text":"Water only the bare footpath between the rows"},{"id":"D","text":"Pour water directly on top of the tallest leaves"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Drip irrigation sends water directly to spinach roots, cutting evaporation and keeping bare paths dry so fewer weeds grow.', 'Umwagiliaji wa matone hupeleka maji moja kwa moja mizizini, ukipunguza uvukizi na kuzuia magugu kuota kwenye njia kavu.', 'Think of a watering method that feeds the roots without wetting the paths.', 'Fikiria njia ya kumwagilia inayolisha mizizi bila kulowesha njia.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD UPPER PRIMARY INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/) + REVISED 2024 MIRRORS: https://www.eeducationgroup.com/wp-content/uploads/2024/01/GRADE-4-AGRICULTURE-NUTRITION.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-4-agriculture-and-nutrition/ (cross-checked with https://www.scribd.com/document/728031959/GRADE-4-RATIONALISED-AGRICULTURE-NUTRITION)', '{"track":"v2","batch_id":"JIF-G4-AGRI-CONSERVATION-BATCH-001","learning_area":"Agriculture and Nutrition","strand":"1.0 Conservation of Resources","sub_strand":"1.2 Water Conservation","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-AGRI-Q09', 'grade-4', 'substrand-g4-agri-u1', 'SCENARIO',
  'Which combined set of actions will save the MOST charcoal during cooking?', 'Ni mchanganyiko upi wa hatua utakao-okoa makaa MENGI ZAIDI wakati wa kupika?', 'Faith''s family wants to cut their monthly charcoal cost. They usually light the jiko first, then go to pick vegetables from the garden, peel onions, and boil unsoaked dry beans with an uncovered sufuria.', 'Familia ya Faith inataka kupunguza gharama ya makaa kila mwezi. Kwa kawaida huwasha jiko kwanza, kisha huenda kuchuma mboga bustanini, kumenya vitunguu, na kuchemsha maharagwe makavu bila kuloweka na bila mfuniko.',
  'HARD', '[{"id":"A","text":"Soak beans early, prepare ingredients before lighting, and cover the sufuria"},{"id":"B","text":"Light the jiko earlier and keep the sufuria uncovered"},{"id":"C","text":"Leave the fire burning brightly after removing the food"},{"id":"D","text":"Use smaller pots without lids for dry beans"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Soaking dry beans shortens boiling time, preparing ingredients first avoids idle burning, and a lid traps heat to save charcoal.', 'Kuloweka maharagwe mapema hupunguza muda wa kuchemsha, kuandaa viungo kabla ya kuwasha huzuia upotevu, na mfuniko huhifadhi joto.', 'Combine the three habits that shorten total burning time on the jiko.', 'Unganisha tabia tatu zinazopunguza muda ambao jiko linawaka.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD UPPER PRIMARY INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/) + REVISED 2024 MIRRORS: https://www.eeducationgroup.com/wp-content/uploads/2024/01/GRADE-4-AGRICULTURE-NUTRITION.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-4-agriculture-and-nutrition/ (cross-checked with https://www.scribd.com/document/728031959/GRADE-4-RATIONALISED-AGRICULTURE-NUTRITION)', '{"track":"v2","batch_id":"JIF-G4-AGRI-CONSERVATION-BATCH-001","learning_area":"Agriculture and Nutrition","strand":"1.0 Conservation of Resources","sub_strand":"1.3 Fuel Conservation","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-AGRI-Q10', 'grade-4', 'substrand-g4-agri-u1', 'FILL_BLANK',
  'The decayed organic matter made from kitchen scraps and plant wastes to enrich soil is called ______ manure.', 'Viumbe hai vilivyooza kutoka mabaki ya jikoni na mimea vinavyorutubisha udongo huitwa mbolea ya ______.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["compost","Compost","COMPOST"]'::jsonb, 'The decayed organic matter made from kitchen scraps and plant wastes to enrich soil is called ______ manure.',
  'Compost manure forms when microorganisms break down moist and dry plant wastes into rich, dark soil conditioner.', 'Mbolea ya mboji huundwa vijidudu vinapoozesha mabaki ya mimea kuwa rutuba nyeusi kwa ajili ya udongo.', 'It starts with ''c'' and is prepared using the heap method.', 'Neno hili linaanza na herufi ''m'' na hutengenezwa kwa njia ya rundo.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD UPPER PRIMARY INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/) + REVISED 2024 MIRRORS: https://www.eeducationgroup.com/wp-content/uploads/2024/01/GRADE-4-AGRICULTURE-NUTRITION.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-4-agriculture-and-nutrition/ (cross-checked with https://www.scribd.com/document/728031959/GRADE-4-RATIONALISED-AGRICULTURE-NUTRITION)', '{"track":"v2","batch_id":"JIF-G4-AGRI-CONSERVATION-BATCH-001","learning_area":"Agriculture and Nutrition","strand":"1.0 Conservation of Resources","sub_strand":"1.1 Soil Conservation","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-AGRI-Q11', 'grade-4', 'substrand-g4-agri-u1', 'FILL_BLANK',
  'To avoid breathing dangerous smoke and fumes when using charcoal or kerosene, always cook in a well-______ room.', 'Ili kuepuka kuvuta moshi hatari unapotumia makaa au mafuta ya taa, pika kila wakati katika chumba chenye ______ ya kutosha.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["ventilated","Ventilated","VENTILATED"]'::jsonb, 'To avoid breathing dangerous smoke and fumes when using charcoal or kerosene, always cook in a well-______ room.',
  'Good ventilation lets fresh air enter and carries harmful smoke or gases safely out of the cooking area.', 'Hewa ya kutosha huruhusu hewa safi kuingia na kutoa moshi au gesi hatari nje ya jiko kwa usalama.', 'This word describes a room with open windows or air vents letting fresh air flow.', 'Hiki ni kitu tunachopumua kinachoingia kupitia madirisha yaliyo wazi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD UPPER PRIMARY INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/) + REVISED 2024 MIRRORS: https://www.eeducationgroup.com/wp-content/uploads/2024/01/GRADE-4-AGRICULTURE-NUTRITION.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-4-agriculture-and-nutrition/ (cross-checked with https://www.scribd.com/document/728031959/GRADE-4-RATIONALISED-AGRICULTURE-NUTRITION)', '{"track":"v2","batch_id":"JIF-G4-AGRI-CONSERVATION-BATCH-001","learning_area":"Agriculture and Nutrition","strand":"1.0 Conservation of Resources","sub_strand":"1.3 Fuel Conservation","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-AGRI-Q12', 'grade-4', 'substrand-g4-agri-u2', 'TRUE_FALSE',
  'True or False: Drip irrigation reduces water loss from evaporation because water enters the soil near plant roots.', 'Kweli au Si kweli: Umwagiliaji wa matone hupunguza upotevu wa maji kwa uvukizi kwa sababu maji huingia udongoni karibu na mizizi.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'True. Releasing water slowly beneath or right beside the base of plants prevents hot sunshine from evaporating it off wide surfaces.', 'Kweli. Kutoa maji polepole karibu na mizizi huzuia jua kali kuvukiza maji kutoka kwenye uso mpana wa ardhi.', 'Compare water hidden in cool soil with water sitting openly in the hot sun.', 'Linganisha maji yaliyofichwa kwenye udongo na yaliyo wazi juani.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD UPPER PRIMARY INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/) + REVISED 2024 MIRRORS: https://www.eeducationgroup.com/wp-content/uploads/2024/01/GRADE-4-AGRICULTURE-NUTRITION.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-4-agriculture-and-nutrition/ (cross-checked with https://www.scribd.com/document/728031959/GRADE-4-RATIONALISED-AGRICULTURE-NUTRITION)', '{"track":"v2","batch_id":"JIF-G4-AGRI-CONSERVATION-BATCH-001","learning_area":"Agriculture and Nutrition","strand":"1.0 Conservation of Resources","sub_strand":"1.2 Water Conservation","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-AGRI-Q13', 'grade-4', 'substrand-g4-agri-u1', 'TRUE_FALSE',
  'True or False: Leaving a cooking fire burning after food is ready is a good way to conserve firewood.', 'Kweli au Si kweli: Kuacha moto wa kupikia ukiwaka baada ya chakula kuiva ni njia nzuri ya kuhifadhi kuni.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'False. Letting a fire keep burning wastes firewood and increases burn or house-fire risks. Always put it out safely when done.', 'Si kweli. Kuacha moto ukiwaka hupoteza kuni na huongeza hatari ya moto. Zima moto kwa usalama mara tu baada ya kupika.', 'Does an empty stove burning firewood save fuel or waste it?', 'Je, jiko tupu linalowaka linaokoa kuni au linazipoteza?',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD UPPER PRIMARY INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/) + REVISED 2024 MIRRORS: https://www.eeducationgroup.com/wp-content/uploads/2024/01/GRADE-4-AGRICULTURE-NUTRITION.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-4-agriculture-and-nutrition/ (cross-checked with https://www.scribd.com/document/728031959/GRADE-4-RATIONALISED-AGRICULTURE-NUTRITION)', '{"track":"v2","batch_id":"JIF-G4-AGRI-CONSERVATION-BATCH-001","learning_area":"Agriculture and Nutrition","strand":"1.0 Conservation of Resources","sub_strand":"1.3 Fuel Conservation","mapping_method":"VERIFIED_EXPLICIT_KICD_MAP","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-AGRI-Q14', 'grade-4', 'substrand-g4-agri-u2', 'MATCHING',
  'Match each conservation practice with the exact resource it primarily helps conserve or protect.', 'Oanisha kila mbinu ya uhifadhi na rasilimali kuu inayosaidia kuihifadhi au kuilinda.', NULL, NULL,
  'HARD', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"Making compost manure","rightId":"r1","rightText":"Soil fertility"},{"id":"pair-2","leftId":"l2","leftText":"Bottle drip irrigation","rightId":"r2","rightText":"Water supply"},{"id":"pair-3","leftId":"l3","leftText":"Covering a boiling sufuria","rightId":"r3","rightText":"Cooking fuel"},{"id":"pair-4","leftId":"l4","leftText":"Removing plastics before composting","rightId":"r4","rightText":"Clean environment"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Compost enriches soil, drip irrigation saves water, pot lids conserve cooking fuel, and sorting out plastics keeps the environment clean.', 'Mboji hurutubisha udongo, umwagiliaji wa matone huokoa maji, mfuniko huhifadhi nishati, na kuondoa plastiki huweka mazingira safi.', 'Link each action directly to the resource (soil, water, fuel, or environment) it protects.', 'Unganisha kila kitendo na rasilimali yake (udongo, maji, nishati, au mazingira).',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD UPPER PRIMARY INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/) + REVISED 2024 MIRRORS: https://www.eeducationgroup.com/wp-content/uploads/2024/01/GRADE-4-AGRICULTURE-NUTRITION.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-4-agriculture-and-nutrition/ (cross-checked with https://www.scribd.com/document/728031959/GRADE-4-RATIONALISED-AGRICULTURE-NUTRITION)', '{"track":"v2","batch_id":"JIF-G4-AGRI-CONSERVATION-BATCH-001","learning_area":"Agriculture and Nutrition","strand":"1.0 Conservation of Resources","sub_strand":"1.2 Water Conservation","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G4-AGRI-Q15', 'grade-4', 'substrand-g4-agri-u1', 'ORDERING',
  'Arrange the steps for preparing compost manure using the heap method in the correct order from FIRST to LAST.', 'Panga hatua za kutengeneza mbolea ya mboji kwa njia ya rundo kuanzia ya KWANZA hadi ya MWISHO.', NULL, NULL,
  'HARD', '[{"id":"S1","text":"Lay dry twigs at the bottom of a shady spot for air flow"},{"id":"S2","text":"Add layers of kitchen wastes, dry leaves, and thin topsoil"},{"id":"S3","text":"Sprinkle water to keep the heap damp and turn it regularly"},{"id":"S4","text":"Harvest dark, crumbly compost manure for the garden"}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["S1","S2","S3","S4"]'::jsonb, '[]'::jsonb, NULL,
  'You start with dry twigs for air, layer wastes and soil, keep the heap damp and turned, and harvest mature dark compost last.', 'Unaanza na vijiti vikavu kwa hewa, unaweka tabaka za mabaki na udongo, unanyunyiza maji na kugeuza, kisha unavuna mboji.', 'Begin with the base layer for air and end when the manure is ready for the garden.', 'Anza na safu ya chini ya hewa na umalizie mbolea ikiwa tayari kwa bustani.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD UPPER PRIMARY INDEX (https://kicd.ac.ke/cbc-materials/curriculum-designs/upper-primary-designs/) + REVISED 2024 MIRRORS: https://www.eeducationgroup.com/wp-content/uploads/2024/01/GRADE-4-AGRICULTURE-NUTRITION.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-4-agriculture-and-nutrition/ (cross-checked with https://www.scribd.com/document/728031959/GRADE-4-RATIONALISED-AGRICULTURE-NUTRITION)', '{"track":"v2","batch_id":"JIF-G4-AGRI-CONSERVATION-BATCH-001","learning_area":"Agriculture and Nutrition","strand":"1.0 Conservation of Resources","sub_strand":"1.1 Soil Conservation","mapping_method":"EXACT_GRADE_SUBJECT_SUBSTRAND_TITLE","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;