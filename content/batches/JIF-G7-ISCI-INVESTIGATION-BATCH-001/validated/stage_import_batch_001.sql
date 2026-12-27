-- ============================================================================
-- JIFUNO STAGING-ONLY IDEMPOTENT IMPORT — JIF-G7-ISCI-INVESTIGATION-BATCH-001
-- Target Project: hmbpethyexejjvvizqpo (STAGING ONLY — NEVER RUN ON PRODUCTION)
-- Enforced Status: content_status = 'DRAFT', verification_status = 'UNVERIFIED'
-- ============================================================================
BEGIN;

INSERT INTO public.lessons (
  id, grade_id, learning_area, language, sub_strand_id, title, theme, strand, sub_strand,
  kicd_learning_area, specific_learning_outcomes, reading_passage, introduction,
  prerequisite_knowledge, main_explanation, key_concepts, examples,
  guided_learning_activities, practical_application, interactive_exercises, summary,
  revision_question_ids, pedagogy_note, extra, batch_id, source_reference,
  display_order, content_status, verification_status
) VALUES (
  'JIF-G7-ISCI-1.1-L01', 'grade-7', 'Integrated Science', 'en', 'substrand-int-sci-g7-scientific-investigation-01',
  'What Is Integrated Science? Components and Careers', 'Scientific Investigation', '1.0 Scientific Investigation', '1.1 Introduction to Integrated Science',
  'Integrated Science', '["Explain the meaning of Integrated Science and identify its three core branches.","Outline the importance of Integrated Science in everyday Kenyan life.","Relate scientific skills to careers in Kenya such as medicine, engineering, and conservation."]'::jsonb, NULL, 'Habari! Kasuku here. When a Kenyan farmer tests soil moisture, a doctor reads a thermometer, or an engineer wires a solar lantern, they are all using science. Integrated Science brings Biology, Chemistry, and Physics together to solve real everyday problems.',
  'Grade 6 Science and Technology understanding of living things, simple states of matter, and everyday tools used at home and school.', 'Integrated Science combines knowledge from three main scientific branches so learners see how natural ideas connect rather than studying them in isolation:
• Biology: the study of living things, including plants, animals, health, and ecosystems (for example, how maize plants make food or how malaria spreads).
• Chemistry: the study of matter, its composition, properties, and changes (for example, water purification, rusting iron sheets, or mixing food nutrients).
• Physics: the study of energy, forces, motion, light, heat, and electricity (for example, geothermal power in Olkaria, solar panels in off-grid homes, or bicycle gears).

Studying Integrated Science builds critical thinking, accurate observation, safe practical skills, and data recording. In Kenya, these foundations support careers across healthcare (nurses, medical laboratory scientists, doctors), agriculture (agronomists, veterinarians), engineering (civil, electrical, software), environmental conservation, and aviation.', '[{"term":"Integrated Science","definition":"A learning area combining Biology, Chemistry, and Physics to explain the natural world and solve practical problems."},{"term":"Biology","definition":"The branch of science that studies living organisms, their growth, health, and interactions with the environment."},{"term":"Chemistry","definition":"The branch of science that studies matter, its structure, properties, and chemical changes."},{"term":"Physics","definition":"The branch of science that studies energy, forces, motion, sound, light, and electricity."}]'::jsonb, '[{"problem":"A Kenyan dairy farmer installs a solar-powered milk cooler, checks milk cleanliness with a simple test, and treats a sick cow with help from a vet. Identify the branch of science used in each step.","method":"Match each activity to its core scientific domain: energy/electricity (Physics), substance testing (Chemistry), and living organisms/health (Biology).","steps":["1. Solar-powered milk cooler converts sunlight into electricity → Physics.","2. Testing milk cleanliness/acidity checks chemical properties of matter → Chemistry.","3. Checking a cow''s health involves living organisms → Biology."],"answer":"Solar cooler: Physics; milk test: Chemistry; cow health: Biology.","why_it_works":"Real-world Kenyan farming rarely uses just one branch; combining all three makes Integrated Science practical."},{"problem":"Nairobi engineers design an electric bus with rechargeable batteries and lightweight metal framing, while monitoring city air quality to protect lungs. Match two aspects to Chemistry and Biology.","method":"Separate substance/material reactions from human health effects.","steps":["1. Battery reactions and alloy metal properties involve matter and chemical changes → Chemistry.","2. Protecting human lungs from polluted air involves living body systems → Biology."],"answer":"Batteries & metals: Chemistry; lung health: Biology.","why_it_works":"Recognizing how matter and living systems interact explains why cleaner transport improves public health."}]'::jsonb,
  '[{"title":"Household Science Branch Hunt","materials":["Notebook","Pen","Everyday home observations"],"steps":["With a parent or guardian, identify three household items or chores (e.g., cooking ugali, boiling drinking water, watering sukuma wiki, using a torch).","Record each item in a table with two columns: ''Activity/Item'' and ''Branch of Science Involved''.","Explain briefly why one activity can involve more than one branch."],"safety_precautions":"Observe kitchen stoves, kettles, and electrical sockets from a safe distance under adult supervision. Do not touch hot surfaces or open sockets.","safe_alternative":"Complete the table using picture cards or memory of familiar home routines."},{"title":"Career Connection Interview / Research","materials":["Exercise book","Pen"],"steps":["Choose one science-related career found in your county (e.g., clinical officer, agricultural extension officer, electrician, wildlife ranger).","Write down which branch of Integrated Science it uses most and two ways it helps your community."],"safety_precautions":"Desk-based reflection or supervised conversation with a trusted family member.","safe_alternative":"Write about a career you have read about in class or seen in your neighbourhood."}]'::jsonb, 'Integrated Science guides everyday choices in Kenya: boiling or treating water prevents waterborne illness (Biology & Chemistry), wearing reflective vests at dusk improves road safety (Physics), and solar lighting cuts household kerosene costs and indoor smoke (Physics & Chemistry).', '["Classify: (a) Rusting iron sheet, (b) Digestion of beans, (c) Braking a matatu → Chemistry, Biology, Physics.","Name one Kenyan career that relies on both Biology and Chemistry."]'::jsonb, 'Integrated Science unites Biology (life), Chemistry (matter), and Physics (energy and forces). Together, they explain everyday Kenyan life and prepare learners for diverse STEM careers.',
  '["JIF-G7-ISCI-Q01","JIF-G7-ISCI-Q02","JIF-G7-ISCI-Q07","JIF-G7-ISCI-Q10","JIF-G7-ISCI-Q11","JIF-G7-ISCI-Q14"]'::jsonb, 'Common misconception: Learners often treat Integrated Science as purely memorizing lab terms separate from home life. Emphasize overlapping examples (e.g., cooking involves heat transfer, chemical change, and nutrition).', '{"kasuku_cue":"Kasuku says: Every time you ask ''How does that work?'', you are thinking like a Kenyan scientist!","remediation":"Use a 3-circle Venn diagram (Life / Matter / Energy) and sort 6 simple picture words before tackling career matching.","extension_challenge":"Research Kenya''s Olkaria geothermal power station and write 4 lines explaining how Physics, Chemistry, and Biology each connect to geothermal energy.","visual_aids":["VIS-G7-ISCI-001"],"curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","sub_strand_id_note":"Left null intentionally until Staging G7 sub_strands UUID/ID is confirmed from DB.","visual_asset_specs":[{"asset_id":"VIS-G7-ISCI-001","grade":"Grade 7","learning_area":"Integrated Science","lesson_id":"JIF-G7-ISCI-1.1-L01","type":"diagram","aspect_ratio":"16:9","description":"Clean 3-circle Venn diagram linking Biology (maize leaf & stethoscope), Chemistry (water filter & flask), and Physics (Olkaria solar/geothermal icon), with Kasuku gesturing warmly at the center overlap labeled ''Integrated Science''.","educational_purpose":"Visually reinforce how Biology, Chemistry, and Physics combine in real Kenyan contexts.","required_labels":["Biology","Chemistry","Physics","Integrated Science"]}],"original_kicd_sub_strand":"1.1 Introduction to Integrated Science"}'::jsonb, 'JIF-G7-ISCI-INVESTIGATION-BATCH-001', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror',
  1, 'DRAFT', 'UNVERIFIED'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.lessons (
  id, grade_id, learning_area, language, sub_strand_id, title, theme, strand, sub_strand,
  kicd_learning_area, specific_learning_outcomes, reading_passage, introduction,
  prerequisite_knowledge, main_explanation, key_concepts, examples,
  guided_learning_activities, practical_application, interactive_exercises, summary,
  revision_question_ids, pedagogy_note, extra, batch_id, source_reference,
  display_order, content_status, verification_status
) VALUES (
  'JIF-G7-ISCI-1.2-L01', 'grade-7', 'Integrated Science', 'en', 'substrand-int-sci-g7-scientific-investigation-01',
  'Laboratory Safety Rules, Hazard Symbols and Accidents', 'Scientific Investigation', '1.0 Scientific Investigation', '1.2 Laboratory Safety',
  'Integrated Science', '["Identify common laboratory hazards and interpret standard warning symbols.","State essential laboratory safety rules that prevent cuts, burns, and chemical injury.","Apply safe decision-making when encountering spilled liquids, broken glass, or unlabeled bottles."]'::jsonb, NULL, 'Before you touch a single beaker, Kasuku reminds you: great scientists protect themselves and their classmates first! A school laboratory is an exciting place to discover, as long as we recognize hazard symbols and follow clear safety rules every single time.',
  'Grade 7 Sub-strand 1.1 understanding of Integrated Science and basic home safety awareness around hot water, sharp items, and cleaning detergents.', 'A laboratory contains glassware, heating equipment, and chemical substances that can cause harm if handled carelessly. Common hazard symbols printed on chemical bottles include:
• Flammable (flame icon): catches fire easily — keep away from open flames and sparks.
• Corrosive (liquid damaging hand/surface icon): burns skin, eyes, and metal — wear gloves and goggles.
• Toxic (skull and crossbones icon): poisonous if swallowed, inhaled, or absorbed — never taste or smell directly.
• Irritant / Harmful (exclamation mark icon): can cause skin or eye irritation — wash off immediately with plenty of clean water.

Core laboratory safety rules:
1. Never enter or begin an experiment without teacher permission and supervision.
2. Never eat, drink, taste, or run inside the laboratory.
3. Wear closed shoes, tie back long hair, and put on safety goggles when directed.
4. Never smell a gas directly; waft gently only if instructed by the teacher.
5. Report every spill, broken test tube, burn, or eye splash to the teacher immediately.', '[{"term":"Hazard symbol","definition":"A standardized warning picture showing the specific danger posed by a substance or material."},{"term":"Corrosive","definition":"A substance that can burn or destroy skin, eyes, clothing, or surfaces on contact."},{"term":"Flammable","definition":"A material or liquid that ignites and burns very easily near heat or sparks."},{"term":"Toxic","definition":"A poisonous substance that can cause serious illness or death if swallowed, inhaled, or absorbed."}]'::jsonb, '[{"problem":"A bottle on the lab shelf shows a flame icon. A learner wants to light a Bunsen burner beside it to heat water faster. What should happen?","method":"Identify the hazard symbol meaning first, then select the safest preventative action.","steps":["1. Flame icon = Flammable substance (catches fire easily).","2. Bringing an open flame close creates an immediate fire risk.","3. Stop the activity and alert the teacher to store the flammable bottle safely away from heat."],"answer":"Do not light the burner near the bottle; alert the teacher to move the flammable chemical away from heat.","why_it_works":"Hazard symbols warn us before accidents happen so heat sources and flammables stay strictly separated."},{"problem":"During a group lesson, a glass beaker slips and shatters on the tiled floor. What is the safest response?","method":"Protect hands/feet and escalate cleanup to the supervising adult.","steps":["1. Step back immediately so no one walks on shards.","2. Warn classmates nearby and do NOT pick up glass with bare hands.","3. Report immediately to the teacher, who will sweep pieces safely into a sharps bin."],"answer":"Step back, warn classmates, avoid bare-handed touching, and inform the teacher immediately.","why_it_works":"Bare-handed glass pickup is a leading cause of preventable lab cuts; clear reporting keeps everyone safe."}]'::jsonb,
  '[{"title":"Hazard Symbol Flashcard Match","materials":["Plain paper cut into 8 small cards","Pencil and coloured pencils"],"steps":["Draw four hazard symbols on four cards: Flammable, Corrosive, Toxic, and Irritant.","Write one matching safety rule on each of the remaining four cards.","Mix the cards face down, then practise matching each symbol to its rule with a classmate or parent."],"safety_precautions":"Desk-based paper card activity. Handle scissors only under adult supervision or tear neatly along folded lines.","safe_alternative":"Draw the 4 symbols and write matching rules inside a neat two-column notebook table."},{"title":"Home Label Inspection (Safe Visual Check)","materials":["Notebook","Pen","Adult supervision"],"steps":["With a parent watching, inspect the warning labels on two sealed household cleaning bottles (such as bleach or paraffin) WITHOUT opening them.","Copy the warning words or symbol shapes into your notebook and list where they are stored safely out of younger children''s reach."],"safety_precautions":"NEVER open, mix, sniff, or taste household chemicals. Wash hands after inspecting containers. Strict adult supervision required.","safe_alternative":"Review printed warning symbols shown in your textbook or digital lesson instead of touching containers."}]'::jsonb, 'Hazard symbols are not just for school labs—they appear on household paraffin, methylated spirit, toilet cleaners, and agricultural storage containers across Kenya. Reading them protects the whole family.', '["Which symbol means a substance can burn skin and damage metal surfaces? → Corrosive.","Why are closed shoes required inside a school laboratory? → To protect feet from spills and falling objects."]'::jsonb, 'Hazard symbols warn us of flammable, corrosive, toxic, and irritant risks. Following lab rules—supervision, no eating, proper attire, and immediate reporting—keeps every learner safe.',
  '["JIF-G7-ISCI-Q03","JIF-G7-ISCI-Q04","JIF-G7-ISCI-Q05","JIF-G7-ISCI-Q08","JIF-G7-ISCI-Q09","JIF-G7-ISCI-Q12","JIF-G7-ISCI-Q13"]'::jsonb, 'Common misconception: Learners often assume clear, colourless liquids in a lab are water. Reinforce strictly that unknown liquids must NEVER be tasted, touched, or assumed harmless.', '{"kasuku_cue":"Kasuku says: When in doubt, stop and ask your teacher — never guess with mystery liquids!","remediation":"Focus first on pairing simple icon clues (flame = fire, hand drop = burns skin, skull = poison) with one-sentence safety actions.","extension_challenge":"Design a clean laboratory safety poster using Jifuno''s brand colours (forest green #14532D, yellow #FACC15, cream #FFFDF2) highlighting 4 key rules.","visual_aids":["VIS-G7-ISCI-002"],"curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","sub_strand_id_note":"Left null intentionally until Staging G7 sub_strands UUID/ID is confirmed from DB.","visual_asset_specs":[{"asset_id":"VIS-G7-ISCI-002","grade":"Grade 7","learning_area":"Integrated Science","lesson_id":"JIF-G7-ISCI-1.2-L01","type":"illustration","aspect_ratio":"4:3","description":"Four crisp GHS-style laboratory hazard warning cards arranged in a 2x2 grid on warm cream background (#FFFDF2): Flammable, Corrosive, Toxic, and Irritant.","educational_purpose":"Enable rapid visual recognition of core laboratory hazard symbols.","required_labels":["Flammable","Corrosive","Toxic","Irritant"]}],"original_kicd_sub_strand":"1.2 Laboratory Safety"}'::jsonb, 'JIF-G7-ISCI-INVESTIGATION-BATCH-001', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror',
  2, 'DRAFT', 'UNVERIFIED'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.lessons (
  id, grade_id, learning_area, language, sub_strand_id, title, theme, strand, sub_strand,
  kicd_learning_area, specific_learning_outcomes, reading_passage, introduction,
  prerequisite_knowledge, main_explanation, key_concepts, examples,
  guided_learning_activities, practical_application, interactive_exercises, summary,
  revision_question_ids, pedagogy_note, extra, batch_id, source_reference,
  display_order, content_status, verification_status
) VALUES (
  'JIF-G7-ISCI-1.2-L02', 'grade-7', 'Integrated Science', 'en', 'substrand-int-sci-g7-scientific-investigation-01',
  'First Aid Basics, Safe Apparatus Use and Scientific Inquiry', 'Scientific Investigation', '1.0 Scientific Investigation', '1.2 Laboratory Safety',
  'Integrated Science', '["Describe immediate first-aid steps for minor lab burns, cuts, and chemical splashes.","Sequence the basic steps of a safe scientific investigation.","Evaluate why accurate reporting and calm action reduce injury during laboratory incidents."]'::jsonb, NULL, 'Even careful scientists prepare for ''what if'' moments! Knowing basic first aid and following the scientific inquiry steps in order lets you investigate confidently, respond calmly if a minor accident happens, and protect everyone in the room.',
  'Grade 7 Lessons 1.1-L01 and 1.2-L01 covering Integrated Science branches, hazard symbols, and core laboratory safety rules.', 'When a minor accident occurs in a laboratory, alert the teacher immediately and follow calm, safe first-aid basics:
• Minor heat burn: cool the area gently under clean running water for 10 to 20 minutes. Do NOT apply toothpaste, butter, or oil, and do not pop blisters.
• Minor cut: wash gently with clean water, press softly with a clean gauze pad to stop bleeding, and ask the teacher to apply a clean sterile plaster (wearing disposable gloves when helping others).
• Chemical splash on skin or eye: flush immediately with plenty of clean running water and seek urgent medical review.

Safe scientific investigations also follow a clear logical order:
1. Ask a clear testable question.
2. Check safety requirements and gather approved materials.
3. Carry out the procedure carefully and record observations honestly.
4. Analyze results and draw a conclusion supported by evidence.', '[{"term":"First aid","definition":"Immediate, basic care given to an injured person before professional medical help arrives."},{"term":"Observation","definition":"Information gathered carefully using approved senses or measuring tools during an investigation."},{"term":"Conclusion","definition":"A final statement answering the investigation question based strictly on recorded evidence."},{"term":"Personal protective equipment (PPE)","definition":"Safety gear such as goggles, lab coats, and closed shoes worn to reduce injury risk."}]'::jsonb, '[{"problem":"A learner accidentally splashes dilute salt solution into a classmate''s eye during an approved experiment. What is the immediate first-aid step?","method":"Dilute and remove the substance right away using clean water while alerting an adult.","steps":["1. Tell the teacher immediately.","2. Guide the classmate calmly to the eye-wash station or clean running tap water.","3. Flush the eye gently with plenty of clean water for at least 10–15 minutes and seek medical attention if irritation continues."],"answer":"Report immediately and flush the eye thoroughly with clean running water.","why_it_works":"Immediate rinsing washes away and dilutes the liquid before deeper irritation can occur."},{"problem":"Put these 4 investigation steps in order: (A) Record observations, (B) Ask a question, (C) Draw a conclusion, (D) Check safety and follow the method.","method":"Sequence from planning through execution to evidence-based conclusion.","steps":["1. (B) Ask a clear question to know what you are testing.","2. (D) Check safety and follow the approved method.","3. (A) Record honest observations during the test.","4. (C) Draw a conclusion supported by the recorded observations."],"answer":"B → D → A → C","why_it_works":"Checking safety before acting protects learners, and recording evidence before concluding keeps science accurate."}]'::jsonb,
  '[{"title":"First-Aid Action Sequence Drill (Paper-Based)","materials":["Notebook","Pen"],"steps":["Write three mini-cards describing: (1) Minor burn on hand, (2) Paper cut on finger, (3) Liquid splash on arm.","Under each card, write the first TWO safe actions you would take and ONE unsafe myth to avoid (e.g., never apply toothpaste to burns)."],"safety_precautions":"Discussion and writing drill only. Do not stage real cuts, burns, or chemical splashes.","safe_alternative":"Walk through the scenarios orally with a parent or study partner."},{"title":"Safe Kitchen Observation Log","materials":["Two clear drinking cups","Clean cool water","1 teaspoon table salt","Notebook and pen"],"steps":["Ask a clear question: ''Does stirring help salt dissolve faster in cool water?''","Put equal clean cool water and 1/2 teaspoon salt in both cups. Stir Cup A gently; leave Cup B untouched.","Observe and record which cup clears first, then write a 1-sentence conclusion based strictly on your evidence."],"safety_precautions":"Use clean drinking water and edible table salt only under adult supervision. Do not taste laboratory materials.","safe_alternative":"Read a sample observation table and practice writing an evidence-based conclusion."}]'::jsonb, 'Knowing accurate first aid helps Kenyan families respond safely to everyday kitchen scalds and minor scrapes at home instead of relying on harmful myths like oil or toothpaste on burns.', '["Why should toothpaste NOT be applied to a minor burn? → It traps heat and raises infection risk.","Which step comes before drawing a conclusion in an investigation? → Recording honest observations."]'::jsonb, 'Calm first aid—running water for burns/splashes and clean pressure for minor cuts—reduces injury. Following ordered scientific inquiry steps keeps investigations both safe and accurate.',
  '["JIF-G7-ISCI-Q06","JIF-G7-ISCI-Q15"]'::jsonb, 'Common misconception: Many learners repeat household myths (toothpaste, cooking oil, or ash on burns). Explicitly contrast myths with clean cool running water.', '{"kasuku_cue":"Kasuku says: Calm minds and clean running water beat myths every time!","remediation":"Re-practice the 4-step sequence (Question → Safety & Method → Observe → Conclude) using one everyday example like testing which cloth dries faster.","extension_challenge":"Draft a 5-item classroom First Aid Box checklist and note why each item is included (no prescription medicines).","visual_aids":["VIS-G7-ISCI-003"],"curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","sub_strand_id_note":"Left null intentionally until Staging G7 sub_strands UUID/ID is confirmed from DB.","practical_resources":[{"resource_id":"PRAC-G7-ISCI-001","lesson_id":"JIF-G7-ISCI-1.2-L02","title":"Safe Kitchen Dissolving Investigation (Salt & Cool Water)","hypothesis":"Gentle stirring will make table salt dissolve faster than leaving the cup unstirred.","materials":["2 clear drinking cups","Equal volumes of clean cool drinking water","1 teaspoon edible table salt","Clean spoon","Timer or clock","Notebook"],"safety_precautions":"Adult supervision required. Use clean drinking water and edible salt only—never laboratory chemicals.","observation_table_headers":["Cup","Condition","Time to Dissolve","Appearance of Water"],"expected_result":"The stirred cup clears noticeably faster than the unstirred cup.","conclusion_prompt":"Write one sentence stating whether the recorded evidence supports your hypothesis."}],"visual_asset_specs":[{"asset_id":"VIS-G7-ISCI-003","grade":"Grade 7","learning_area":"Integrated Science","lesson_id":"JIF-G7-ISCI-1.2-L02","type":"diagram","aspect_ratio":"16:9","description":"Horizontal 4-step flowchart showing a safe scientific investigation: 1. Ask Question → 2. Check Safety & Method → 3. Record Observations → 4. Draw Conclusion.","educational_purpose":"Support learners with sequencing safe inquiry steps.","required_labels":["1. Ask Question","2. Check Safety & Method","3. Record Observations","4. Draw Conclusion"]}],"original_kicd_sub_strand":"1.2 Laboratory Safety"}'::jsonb, 'JIF-G7-ISCI-INVESTIGATION-BATCH-001', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror',
  3, 'DRAFT', 'UNVERIFIED'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ISCI-Q01', 'grade-7', 'substrand-int-sci-g7-scientific-investigation-01', 'MULTIPLE_CHOICE',
  'Which three branches of science are combined in Integrated Science?', 'Ni matawi gani matatu ya sayansi yanayounganishwa katika Sayansi Jumuishi?', NULL, NULL,
  'EASY', '[{"id":"a","text":"Biology, Chemistry, and Physics"},{"id":"b","text":"History, Geography, and Music"},{"id":"c","text":"Algebra, Geometry, and Civics"},{"id":"d","text":"Literature, Art, and Accounting"}]'::jsonb, 'a', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Integrated Science unites Biology (living things), Chemistry (matter), and Physics (energy and forces) to explain everyday life.', 'Sayansi Jumuishi huunganisha Biolojia (viumbe hai), Kemia (maada), na Fizikia (nishati na nguvu) kueleza maisha ya kila siku.', 'Think of the three core sciences covering life, matter, and energy.', 'Fikiria matawi matatu yanayohusu viumbe hai, maada, na nishati.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror', '{"batch_id":"JIF-G7-ISCI-INVESTIGATION-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Scientific Investigation","sub_strand":"1.1 Introduction to Integrated Science","curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","normalized_from_gemini_batch":true}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ISCI-Q02', 'grade-7', 'substrand-int-sci-g7-scientific-investigation-01', 'MULTIPLE_CHOICE',
  'Which branch of science focuses mainly on living organisms such as plants and animals?', 'Ni tawi lipi la sayansi linalochunguza hasa viumbe hai kama mimea na wanyama?', NULL, NULL,
  'EASY', '[{"id":"a","text":"Physics"},{"id":"b","text":"Biology"},{"id":"c","text":"Chemistry"},{"id":"d","text":"Astronomy"}]'::jsonb, 'b', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Biology studies living organisms, including their growth, body systems, health, and interactions with the environment.', 'Biolojia huchunguza viumbe hai, ukuaji wao, afya, na uhusiano wao na mazingira.', 'The prefix ''bio-'' means life or living things.', 'Kiambishi ''bio-'' kinamaanisha uhai.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror', '{"batch_id":"JIF-G7-ISCI-INVESTIGATION-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Scientific Investigation","sub_strand":"1.1 Introduction to Integrated Science","curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","normalized_from_gemini_batch":true}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ISCI-Q03', 'grade-7', 'substrand-int-sci-g7-scientific-investigation-01', 'MULTIPLE_CHOICE',
  'A chemical container shows a flame hazard symbol. What does this warn you about?', 'Chupa ya kemikali ina alama ya moto. Alama hii inakuonya kuhusu nini?', NULL, NULL,
  'EASY', '[{"id":"a","text":"The liquid is safe to drink"},{"id":"b","text":"The substance freezes quickly"},{"id":"c","text":"The substance catches fire easily"},{"id":"d","text":"The container is made of paper"}]'::jsonb, 'c', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'A flame symbol marks a flammable material that ignites easily, so it must stay strictly away from sparks and open flames.', 'Alama ya moto inaonyesha dutu inayoweza kushika moto kwa urahisi, hivyo inapaswa kuwekwa mbali na cheche na miali.', 'Look directly at the picture on the warning label.', 'Angalia picha iliyo kwenye lebo ya tahadhari.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror', '{"batch_id":"JIF-G7-ISCI-INVESTIGATION-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Scientific Investigation","sub_strand":"1.2 Laboratory Safety","curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","normalized_from_gemini_batch":true}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ISCI-Q04', 'grade-7', 'substrand-int-sci-g7-scientific-investigation-01', 'MULTIPLE_CHOICE',
  'Which warning symbol indicates a substance that can burn skin or destroy metal surfaces?', 'Ni alama ipi ya tahadhari inayoonyesha dutu inayoweza kuunguza ngozi au kuharibu chuma?', NULL, NULL,
  'MEDIUM', '[{"id":"a","text":"Flammable"},{"id":"b","text":"Magnetized"},{"id":"c","text":"Biodegradable"},{"id":"d","text":"Corrosive"}]'::jsonb, 'd', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Corrosive chemicals damage skin, eyes, clothing, and metal surfaces on contact, so protective gloves and goggles are essential.', 'Kemikali babuzi (corrosive) huharibu ngozi, macho, na chuma zinapogusana, hivyo glavu na miwani ni muhimu.', 'Think of a word describing a liquid that eats away surfaces.', 'Fikiria neno linaloeleza kioevu kinachomomonyoa uso wa kitu.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror', '{"batch_id":"JIF-G7-ISCI-INVESTIGATION-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Scientific Investigation","sub_strand":"1.2 Laboratory Safety","curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","normalized_from_gemini_batch":true}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ISCI-Q05', 'grade-7', 'substrand-int-sci-g7-scientific-investigation-01', 'MULTIPLE_CHOICE',
  'Why are closed shoes mandatory when working inside a school science laboratory?', 'Kwa nini viatu vilivyofunikwa ni lazima katika maabara ya sayansi shuleni?', NULL, NULL,
  'MEDIUM', '[{"id":"a","text":"To make learners run faster"},{"id":"b","text":"To protect feet from chemical spills and broken glass"},{"id":"c","text":"To keep the floor shining"},{"id":"d","text":"To replace safety goggles"}]'::jsonb, 'b', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Closed shoes shield feet against accidental chemical drips, hot liquids, dropped apparatus, and broken glassware shards.', 'Viatu vilivyofunikwa hulinda miguu dhidi ya kemikali zinazomwagika, vipande vya glasi, na vifaa vinavyoweza kuanguka.', 'Think about what could fall or spill onto the laboratory floor.', 'Fikiria vitu vinavyoweza kuanguka au kumwagika sakafuni.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror', '{"batch_id":"JIF-G7-ISCI-INVESTIGATION-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Scientific Investigation","sub_strand":"1.2 Laboratory Safety","curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","normalized_from_gemini_batch":true}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ISCI-Q06', 'grade-7', 'substrand-int-sci-g7-scientific-investigation-01', 'MULTIPLE_CHOICE',
  'What is the safest immediate first-aid action for a minor heat burn on the hand?', 'Ni hatua ipi salama ya huduma ya kwanza kwa jeraha dogo la kuungua mkononi?', NULL, NULL,
  'MEDIUM', '[{"id":"a","text":"Apply thick toothpaste immediately"},{"id":"b","text":"Rub cooking oil over the skin"},{"id":"c","text":"Cool gently under clean running water for 10–20 minutes"},{"id":"d","text":"Pop any blister with a pin"}]'::jsonb, 'c', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Clean cool running water removes heat safely and lowers tissue damage; oil, butter, and toothpaste trap heat and raise infection risk.', 'Maji safi ya baridi yanayotiririka huondoa joto kwa usalama; mafuta na dawa ya meno hufungia joto na kuongeza hatari ya maambukizi.', 'Avoid household myths; use something clean and cool that flows.', 'Epuka dhana potofu za nyumbani; tumia kitu safi kinachotiririka.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror', '{"batch_id":"JIF-G7-ISCI-INVESTIGATION-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Scientific Investigation","sub_strand":"1.2 Laboratory Safety","curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","normalized_from_gemini_batch":true}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ISCI-Q07', 'grade-7', 'substrand-int-sci-g7-scientific-investigation-01', 'SCENARIO',
  'Which two branches of Integrated Science are demonstrated by solar panels generating electricity and viewing onion cells?', 'Ni matawi gani mawili ya Sayansi Jumuishi yanaonekana katika paneli za jua na kutazama seli za kitunguu?', 'In Nakuru, a school installs solar panels on the roof to light the classroom and power a microscope used to view onion cells.', 'Huko Nakuru, shule imeweka paneli za jua juu ya paa ili kuwasha taa darasani na kuendesha darubini ya kutazama seli za kitunguu.',
  'EASY', '[{"id":"a","text":"Physics and Biology"},{"id":"b","text":"Only Chemistry"},{"id":"c","text":"History and Geography"},{"id":"d","text":"Business and Agriculture"}]'::jsonb, 'a', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Solar panels converting light energy into electricity apply Physics, while studying plant onion cells applies Biology.', 'Paneli za jua kubadili mwanga kuwa umeme ni Fizikia, na kuchunguza seli za mmea wa kitunguu ni Biolojia.', 'Separate electricity/energy from studying living plant cells.', 'Tenganisha nishati ya umeme na uchunguzi wa seli za mimea.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror', '{"batch_id":"JIF-G7-ISCI-INVESTIGATION-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Scientific Investigation","sub_strand":"1.1 Introduction to Integrated Science","curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","normalized_from_gemini_batch":true}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ISCI-Q08', 'grade-7', 'substrand-int-sci-g7-scientific-investigation-01', 'SCENARIO',
  'What is the safest and most responsible decision the group should make?', 'Ni uamuzi upi ulio salama na wa uwajibikaji zaidi ambao kundi linapaswa kuchukua?', 'During a Grade 7 lab lesson in Kisumu, a group finds an unlabeled glass bottle containing a clear colourless liquid beside their bench. One learner suggests tasting a tiny drop to check if it is water.', 'Wakati wa somo la maabara darasa la 7 huko Kisumu, kundi linapata chupa ya glasi isiyo na lebo yenye kioevu safi kisicho na rangi. Mwanafunzi mmoja anapendekeza kuonja tone dogo kuona kama ni maji.',
  'HARD', '[{"id":"a","text":"Taste just one tiny drop on the fingertip"},{"id":"b","text":"Sniff deeply directly over the open bottle"},{"id":"c","text":"Leave the bottle untouched and report it to the teacher immediately"},{"id":"d","text":"Pour it into the sink without telling anyone"}]'::jsonb, 'c', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Clear colourless liquids in a lab can be toxic or corrosive acids. Never taste, sniff directly, or dump unknown substances—report immediately.', 'Vioevu visivyo na rangi maabarani vinaweza kuwa sumu au babuzi. Usionje, usinuse moja kwa moja, wala usimwage—ripoti kwa mwalimu.', 'Remember Kasuku''s rule: clear does not always mean safe water.', 'Kumbuka: kioevu kisicho na rangi si lazima kiwe maji salama.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror', '{"batch_id":"JIF-G7-ISCI-INVESTIGATION-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Scientific Investigation","sub_strand":"1.2 Laboratory Safety","curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","normalized_from_gemini_batch":true}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ISCI-Q09', 'grade-7', 'substrand-int-sci-g7-scientific-investigation-01', 'SCENARIO',
  'Which immediate action best prevents further injury?', 'Ni hatua ipi ya haraka inayozuia majeraha zaidi?', 'A learner accidentally bumps a glass beaker off a stool in the science room and it shatters into sharp fragments across the walkway while other students are still standing.', 'Mwanafunzi anagonga bika ya glasi kwa bahati mbaya kutoka kwenye stuli na inavunjika vipande vikali kwenye njia ya kutembea.',
  'HARD', '[{"id":"a","text":"Quickly scoop up the sharp glass with bare hands"},{"id":"b","text":"Step back, warn classmates to keep clear, and notify the teacher"},{"id":"c","text":"Kick the fragments quietly under the table"},{"id":"d","text":"Continue walking across the glass to finish the task"}]'::jsonb, 'b', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Warning classmates and keeping everyone away until the teacher clears the glass safely prevents deep cuts and foot injuries.', 'Kuwaonya wanafunzi wenzako na kukaa mbali hadi mwalimu asafishe vipande kwa usalama huzuia kukatwa.', 'Prevent others from stepping on shards before safe cleanup begins.', 'Zuia wengine kukanyaga vipande vya glasi kabla ya usafi salama.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror', '{"batch_id":"JIF-G7-ISCI-INVESTIGATION-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Scientific Investigation","sub_strand":"1.2 Laboratory Safety","curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","normalized_from_gemini_batch":true}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ISCI-Q10', 'grade-7', 'substrand-int-sci-g7-scientific-investigation-01', 'FILL_BLANK',
  'The branch of Integrated Science that studies matter, its properties, and chemical changes is called ___.', 'Tawi la Sayansi Jumuishi linalochunguza maada, sifa zake, na mabadiliko ya kikemikali linaitwa ___.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["Chemistry","chemistry"]'::jsonb, 'The branch of Integrated Science that studies matter, its properties, and chemical changes is called ___.',
  'Chemistry studies what substances are made of, how they behave, and how they change into new substances.', 'Kemia huchunguza muundo wa vitu, sifa zake, na jinsi vinavyobadilika kuwa vitu vipya.', 'It shares its root word with ''chemical''.', 'Jina lake linafanana na neno ''kemikali''.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror', '{"batch_id":"JIF-G7-ISCI-INVESTIGATION-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Scientific Investigation","sub_strand":"1.1 Introduction to Integrated Science","curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","normalized_from_gemini_batch":true}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ISCI-Q11', 'grade-7', 'substrand-int-sci-g7-scientific-investigation-01', 'FILL_BLANK',
  'The branch of Integrated Science covering energy, forces, motion, and electricity is called ___.', 'Tawi la Sayansi Jumuishi linalohusu nishati, nguvu, mwendo, na umeme linaitwa ___.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["Physics","physics"]'::jsonb, 'The branch of Integrated Science covering energy, forces, motion, and electricity is called ___.',
  'Physics investigates how energy moves and how forces affect objects—from solar panels to bicycle brakes.', 'Fizikia huchunguza nishati na jinsi nguvu zinavyoathiri vitu—kuanzia paneli za jua hadi breki za baiskeli.', 'Think of the science behind light, sound, and motion.', 'Fikiria sayansi ya mwanga, sauti, na mwendo.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror', '{"batch_id":"JIF-G7-ISCI-INVESTIGATION-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Scientific Investigation","sub_strand":"1.1 Introduction to Integrated Science","curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","normalized_from_gemini_batch":true}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ISCI-Q12', 'grade-7', 'substrand-int-sci-g7-scientific-investigation-01', 'TRUE_FALSE',
  'True or False: Eating snacks or drinking juice inside the science laboratory is safe as long as you sit neatly.', 'Kweli au Si kweli: Kula vitafunwa au kunywa juisi ndani ya maabara ni salama ikiwa umekaa vizuri.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'False. Food and drinks can easily become contaminated with unseen chemical residues on laboratory benches.', 'Si kweli. Chakula na vinywaji vinaweza kuchafuliwa na mabaki ya kemikali yasiyoonekana kwenye meza za maabara.', 'Think about invisible chemical traces left on lab tables.', 'Fikiria mabaki ya kemikali yasiyoonekana mezani.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror', '{"batch_id":"JIF-G7-ISCI-INVESTIGATION-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Scientific Investigation","sub_strand":"1.2 Laboratory Safety","curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","normalized_from_gemini_batch":true}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ISCI-Q13', 'grade-7', 'substrand-int-sci-g7-scientific-investigation-01', 'TRUE_FALSE',
  'True or False: Every chemical spill, minor burn, or broken glass accident must be reported to the teacher immediately.', 'Kweli au Si kweli: Kila umwagikaji wa kemikali, kuungua kidogo, au kuvunjika kwa glasi lazima uripotiwe kwa mwalimu mara moja.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, TRUE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'True. Prompt reporting lets the supervising adult handle cleanup safely and provide timely first aid.', 'Kweli. Kuripoti haraka humwezesha mwalimu kusafisha kwa usalama na kutoa huduma ya kwanza kwa wakati.', 'Consider whether hiding a spill helps or hurts classmates.', 'Fikiria kama kuficha ajali kunasaidia au kunaumiza wengine.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror', '{"batch_id":"JIF-G7-ISCI-INVESTIGATION-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Scientific Investigation","sub_strand":"1.2 Laboratory Safety","curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","normalized_from_gemini_batch":true}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ISCI-Q14', 'grade-7', 'substrand-int-sci-g7-scientific-investigation-01', 'MATCHING',
  'Match each hazard symbol or science branch with its correct meaning.', 'Oanisha kila alama ya tahadhari au tawi la sayansi na maana yake sahihi.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"Flammable","rightId":"r1","rightText":"Catches fire easily near heat or sparks"},{"id":"pair-2","leftId":"l2","leftText":"Corrosive","rightId":"r2","rightText":"Can burn skin and damage metals"},{"id":"pair-3","leftId":"l3","leftText":"Toxic","rightId":"r3","rightText":"Poisonous if swallowed or inhaled"},{"id":"pair-4","leftId":"l4","leftText":"Biology","rightId":"r4","rightText":"Study of living plants, animals, and health"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Flammable warns of fire, Corrosive warns of skin/metal burns, Toxic warns of poison, and Biology studies living things.', 'Flammable huonya moto, Corrosive huonya kuunguza ngozi/chuma, Toxic huonya sumu, na Biolojia huchunguza viumbe hai.', 'Match each fire, burn, poison, and living-things clue to its exact term.', 'Oanisha vidokezo vya moto, kuungua, sumu, na viumbe hai.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror', '{"batch_id":"JIF-G7-ISCI-INVESTIGATION-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Scientific Investigation","sub_strand":"1.1 Introduction to Integrated Science","curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","normalized_from_gemini_batch":true}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G7-ISCI-Q15', 'grade-7', 'substrand-int-sci-g7-scientific-investigation-01', 'ORDERING',
  'Arrange the steps of a safe scientific investigation in the correct logical order from first to last.', 'Panga hatua za uchunguzi salama wa kisayansi kwa mpangilio sahihi kuanzia ya kwanza hadi ya mwisho.', NULL, NULL,
  'HARD', '[{"id":"step_3","text":"Record honest observations carefully during the test"},{"id":"step_1","text":"Ask a clear, testable scientific question"},{"id":"step_4","text":"Draw an evidence-based conclusion"},{"id":"step_2","text":"Check safety requirements and follow the approved procedure"}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["step_1","step_2","step_3","step_4"]'::jsonb, '[]'::jsonb, NULL,
  'A safe investigation starts with a question, checks safety and procedure next, records observations honestly, and concludes from evidence.', 'Uchunguzi salama huanza na swali, hukagua usalama na utaratibu, hurekodi uchunguzi kwa uaminifu, na huhitimisha kwa ushahidi.', 'Start with curiosity, confirm safety before acting, and end with your evidence.', 'Anza na swali, hakikisha usalama kabla ya kutenda, na maliza kwa ushahidi.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'SRC-G7-ISCI (https://teacher.co.ke/wp-content/uploads/2024/07/GRADE-7-CURRICULUM-DESIGNS-INTEGRATED-SCIENCE-2024-TEACHER.CO_.KE_.pdf) — PARTIALLY_VERIFIED mirror', '{"batch_id":"JIF-G7-ISCI-INVESTIGATION-BATCH-001","learning_area":"Integrated Science","strand":"1.0 Scientific Investigation","sub_strand":"1.2 Laboratory Safety","curriculum_mapping_flag":"PARTIALLY_VERIFIED_THIRD_PARTY_MIRROR","normalized_from_gemini_batch":true}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.curriculum_import_batches (
  framework_id, source_file_name, source_url, source_checksum, dry_run, diff_summary, status
) SELECT
  'fw-kicd-cbc',
  'jif_g7_isci_investigation_batch_001_import_manifest.json',
  'https://drive.google.com/drive/folders/1M62RBGnw72V2tPyUOGKpzwaEgiW1olmD',
  '0af11ebff5486cd5986f7540e067629406c487cc6914a5142b6894fc847469d2',
  FALSE,
  '{"batch_id":"JIF-G7-ISCI-INVESTIGATION-BATCH-001","target_project":"hmbpethyexejjvvizqpo","lessons_imported":3,"questions_imported":15,"content_status":"DRAFT","verification_status":"UNVERIFIED"}'::jsonb,
  'STAGED'
WHERE NOT EXISTS (
  SELECT 1 FROM public.curriculum_import_batches WHERE source_checksum = '0af11ebff5486cd5986f7540e067629406c487cc6914a5142b6894fc847469d2'
);

COMMIT;