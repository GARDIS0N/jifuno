-- STAGING ONLY (hmbpethyexejjvvizqpo) — Chunk 15 (15 questions)
BEGIN;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-CAS-Q01', 'grade-9', 'substrand-creative-g9-sports-fitness-02', 'MULTIPLE_CHOICE',
  'Which of the following is a behind-the-scenes career in Performing Arts?', 'Ni ipi kati ya kazi zifuatazo ni kazi ya nyuma ya jukwaa katika Sanaa za Maonyesho?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Sound engineer"},{"id":"B","text":"Sculptor"},{"id":"C","text":"Football referee"},{"id":"D","text":"Textile weaver"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'A sound engineer manages microphones, mixing, and audio quality for concerts, plays, and recordings — a vital technical role in Performing Arts.', 'Mhandisi wa sauti hudhibiti vipaza sauti, uchanganyaji wa sauti, na ubora wa rekodi kwenye matamasha na michezo ya kuigiza — jukumu muhimu la kiufundi.', 'Look for the job that handles microphones and audio during shows or studio sessions.', 'Tafuta kazi inayohusiana na vipaza sauti na sauti wakati wa maonyesho au studio.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (sub-strand text cross-checked with rationalized Grade 9 design mirrors: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Creative-Arts-and-Sports-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-creative-arts-and-sports/)', '{"track":"v2","batch_id":"JIF-G9-CAS-FOUNDATIONS-BATCH-001","learning_area":"Creative Arts and Sports","strand":"1.0 Foundations of Creative Arts and Sports","sub_strand":"1.1 Careers in Creative Arts and Sports","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-CAS-Q02', 'grade-9', 'substrand-creative-g9-sports-fitness-02', 'MULTIPLE_CHOICE',
  'Which option best describes an entrepreneurial opportunity in Visual Arts for a young Kenyan creator?', 'Ni chaguo lipi linaloelezea vyema fursa ya ujasiriamali katika Sanaa za Kuona kwa kijana wa Kenya?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Copying another artist''s logo without permission"},{"id":"B","text":"Designing and selling custom branded T-shirts and posters"},{"id":"C","text":"Watching cartoons all weekend without practicing"},{"id":"D","text":"Refusing to share pricing with interested customers"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Designing and selling original custom T-shirts and posters turns Visual Arts skills into an ethical, income-generating micro-enterprise serving local clients.', 'Kubuni na kuuza fulana zenye nembo maalum na mabango asili hubadilisha ujuzi wa Sanaa za Kuona kuwa biashara halali inayotengeneza kipato.', 'Choose the activity that creates original visual products legally for paying customers.', 'Chagua shughuli inayotengeneza bidhaa asili za kuona kihalali kwa wateja wanaolipa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (sub-strand text cross-checked with rationalized Grade 9 design mirrors: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Creative-Arts-and-Sports-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-creative-arts-and-sports/)', '{"track":"v2","batch_id":"JIF-G9-CAS-FOUNDATIONS-BATCH-001","learning_area":"Creative Arts and Sports","strand":"1.0 Foundations of Creative Arts and Sports","sub_strand":"1.1 Careers in Creative Arts and Sports","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-CAS-Q03', 'grade-9', 'substrand-creative-g9-sports-fitness-02', 'MULTIPLE_CHOICE',
  'In a stage play, what term refers to the central message or moral idea the story communicates?', 'Katika mchezo wa kuigiza, ni neno gani linaashiria ujumbe mkuu au wazo la kimaadili linalowasilishwa?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Setting"},{"id":"B","text":"Theme"},{"id":"C","text":"Costume"},{"id":"D","text":"Tempo"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'The theme is the main idea or lesson behind a play — such as honesty, teamwork, or conserving the environment — while setting tells where and when events occur.', 'Dhamira (theme) ni wazo kuu au funzo nyuma ya mchezo — kama uaminifu au utunzaji wa mazingira — ilhali mandhari huonyesha mahali na wakati.', 'Think of the main lesson the audience remembers after leaving the theatre.', 'Fikiria funzo kuu ambalo watazamaji hukumbuka baada ya kutoka ukumbini.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (sub-strand text cross-checked with rationalized Grade 9 design mirrors: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Creative-Arts-and-Sports-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-creative-arts-and-sports/)', '{"track":"v2","batch_id":"JIF-G9-CAS-FOUNDATIONS-BATCH-001","learning_area":"Creative Arts and Sports","strand":"1.0 Foundations of Creative Arts and Sports","sub_strand":"1.2 Components of Creative Arts and Sports","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-CAS-Q04', 'grade-9', 'substrand-creative-g9-sports-fitness-02', 'MULTIPLE_CHOICE',
  'Which component of physical fitness is mainly trained by weaving quickly back and forth around closely spaced cones?', 'Ni kipengele kipi cha utimamu wa mwili kinachofunzwa zaidi kwa kukimbia na kupinduka haraka kuzunguka koni?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"Agility"},{"id":"B","text":"Resting heart rate"},{"id":"C","text":"Static flexibility"},{"id":"D","text":"Voice projection"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Agility is the ability to change body direction rapidly while keeping balance and control — the exact skill demanded when weaving sharply around cones.', 'Wepesi wa kubadilisha mwelekeo (agility) ni uwezo wa mwili kubadili uelekeo haraka kwa usawa na udhibiti — ujuzi unaotumika kuzunguka koni.', 'This fitness word means changing direction fast without losing your balance.', 'Kipengele hiki humaanisha kubadilisha mwelekeo haraka bila kupoteza usawa.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (sub-strand text cross-checked with rationalized Grade 9 design mirrors: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Creative-Arts-and-Sports-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-creative-arts-and-sports/)', '{"track":"v2","batch_id":"JIF-G9-CAS-FOUNDATIONS-BATCH-001","learning_area":"Creative Arts and Sports","strand":"1.0 Foundations of Creative Arts and Sports","sub_strand":"1.2 Components of Creative Arts and Sports","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-CAS-Q05', 'grade-9', 'substrand-creative-g9-sports-fitness-02', 'MULTIPLE_CHOICE',
  'Which note sits on the single ledger line directly between the treble clef staff and the bass clef staff on the grand stave?', 'Ni noti ipi iliyo kwenye mstari mfupi (ledger line) katikati ya klefu ya juu (treble) na klefu ya chini (bass)?', NULL, NULL,
  'EASY', '[{"id":"A","text":"Middle C"},{"id":"B","text":"High G"},{"id":"C","text":"Low F"},{"id":"D","text":"B flat"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Middle C bridges the treble (G) clef and bass (F) clef on the grand stave, appearing on the first ledger line below the treble staff or above the bass staff.', 'Middle C huunganisha klefu ya treble na bass kwenye grand stave, ikiwa kwenye mstari mfupi chini ya treble au juu ya bass.', 'Its very name tells you it lies right in the middle between the two staves.', 'Jina lake lenyewe linaonyesha kuwa iko katikati ya mistari miwili ya muziki.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (sub-strand text cross-checked with rationalized Grade 9 design mirrors: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Creative-Arts-and-Sports-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-creative-arts-and-sports/)', '{"track":"v2","batch_id":"JIF-G9-CAS-FOUNDATIONS-BATCH-001","learning_area":"Creative Arts and Sports","strand":"1.0 Foundations of Creative Arts and Sports","sub_strand":"1.2 Components of Creative Arts and Sports","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-CAS-Q06', 'grade-9', 'substrand-creative-g9-sports-fitness-02', 'MULTIPLE_CHOICE',
  'How many crotchet (quarter-note) beats does a dotted minim last in 4/4 time?', 'Katika muda wa 4/4, noti ya minim yenye nukta (dotted minim) hudumu kwa mipigo mingapi ya crotchet?', NULL, NULL,
  'MEDIUM', '[{"id":"A","text":"2 beats"},{"id":"B","text":"3 beats"},{"id":"C","text":"4 beats"},{"id":"D","text":"1.5 beats"}]'::jsonb, 'B', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'A minim lasts 2 beats. Adding a dot increases its value by half (1 beat), giving 2 + 1 = 3 crotchet beats in total.', 'Minim hudumu mipigo 2. Kuongeza nukta huongeza nusu ya thamani yake (mpigo 1), hivyo kufanya jumla ya mipigo 2 + 1 = 3.', 'Start with a minim (2 beats), then add half of 2 beats for the dot.', 'Anza na minim (mipigo 2), kisha ongeza nusu ya 2 kwa ajili ya nukta.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (sub-strand text cross-checked with rationalized Grade 9 design mirrors: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Creative-Arts-and-Sports-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-creative-arts-and-sports/)', '{"track":"v2","batch_id":"JIF-G9-CAS-FOUNDATIONS-BATCH-001","learning_area":"Creative Arts and Sports","strand":"1.0 Foundations of Creative Arts and Sports","sub_strand":"1.2 Components of Creative Arts and Sports","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-CAS-Q07', 'grade-9', 'substrand-creative-g9-sports-fitness-02', 'SCENARIO',
  'Which career in Creative Arts and Sports best matches Limo''s interests?', 'Ni taaluma ipi ya Sanaa za Ubunifu na Michezo inayolingana vyema na maslahi ya Limo?', 'Limo loves athletics and biology, wants to work with Kenyan runners in Iten, and enjoys helping injured teammates recover safely back to full training.', 'Limo anapenda riadha na biolojia, anataka kufanya kazi na wakimbiaji wa Kenya huko Iten, na hufurahia kusaidia wenzake waliojeruhiwa kupona salama.',
  'MEDIUM', '[{"id":"A","text":"Sports physiotherapist"},{"id":"B","text":"Stage lighting technician"},{"id":"C","text":"Fine art sculptor"},{"id":"D","text":"Choir conductor"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'A sports physiotherapist blends biology and athletics knowledge to prevent injuries, guide rehabilitation, and help runners return safely to training.', 'Mtaalamu wa tiba ya viungo vya michezo (physiotherapist) huchanganya biolojia na riadha kuzuia majeraha na kuwasaidia wakimbiaji kurejea uwanjani salama.', 'Look for the health-focused sports specialist who helps injured athletes recover.', 'Tafuta mtaalamu wa afya ya michezo anayesaidia wanariadha waliojeruhiwa kupona.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (sub-strand text cross-checked with rationalized Grade 9 design mirrors: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Creative-Arts-and-Sports-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-creative-arts-and-sports/)', '{"track":"v2","batch_id":"JIF-G9-CAS-FOUNDATIONS-BATCH-001","learning_area":"Creative Arts and Sports","strand":"1.0 Foundations of Creative Arts and Sports","sub_strand":"1.1 Careers in Creative Arts and Sports","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-CAS-Q08', 'grade-9', 'substrand-creative-g9-sports-fitness-02', 'SCENARIO',
  'What should the runner do, and why is avoiding performance enhancers important?', 'Mwanariadha anapaswa kufanya nini, na kwa nini ni muhimu kuepuka dawa za kuongeza nguvu?', 'Before a county cross-country race, a stranger offers a Grade 9 runner unmarked pills, claiming they guarantee a gold medal without extra training.', 'Kabla ya mbio za kaunti, mgeni anampa mwanariadha wa Darasa la 9 vidonge visivyo na lebo, akidai vitamhakikishia medali ya dhahabu bila mazoezi ya ziada.',
  'HARD', '[{"id":"A","text":"Refuse and report to the coach; doping harms health and violates fair play"},{"id":"B","text":"Accept half a pill to stay safe and test if it works"},{"id":"C","text":"Share the pills with teammates right after warm-up"},{"id":"D","text":"Keep them hidden for the next regional championship"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Performance-enhancing substances can cause severe organ damage, addiction, and disqualification. Refusing and alerting a trusted coach protects both health and integrity.', 'Dawa za kuongeza nguvu huleta madhara makubwa ya kiafya na husababisha kufungiwa mashindanoni. Kukataa na kumjulisha kocha hulinda afya na uadilifu.', 'Choose the action that protects both athlete health and honest sportsmanship.', 'Chagua hatua inayolinda afya ya mwanariadha na uchezaji wa haki.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (sub-strand text cross-checked with rationalized Grade 9 design mirrors: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Creative-Arts-and-Sports-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-creative-arts-and-sports/)', '{"track":"v2","batch_id":"JIF-G9-CAS-FOUNDATIONS-BATCH-001","learning_area":"Creative Arts and Sports","strand":"1.0 Foundations of Creative Arts and Sports","sub_strand":"1.2 Components of Creative Arts and Sports","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-CAS-Q09', 'grade-9', 'substrand-creative-g9-sports-fitness-02', 'SCENARIO',
  'How many crotchet beats are currently in her bar, and is the bar complete?', 'Je, kuna mipigo mingapi ya crotchet katika kipimo chake kwa sasa, na je, kimekamilika?', 'Njeri is writing a 4/4 rhythm bar on a treble staff. So far she has written 1 dotted minim and 2 quavers (eighth notes).', 'Njeri anaandika kipimo (bar) cha muziki katika muda wa 4/4. Tayari ameandika dotted minim 1 na quavers 2 (noti za nane).',
  'HARD', '[{"id":"A","text":"4 beats total; yes, the 4/4 bar is complete"},{"id":"B","text":"3 beats total; she still needs 1 crotchet"},{"id":"C","text":"5 beats total; she has 1 beat too many"},{"id":"D","text":"2.5 beats total; she still needs 1.5 beats"}]'::jsonb, 'A', NULL,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'A dotted minim equals 3 beats, and 2 quavers equal 0.5 + 0.5 = 1 beat. Together, 3 + 1 = 4 crotchet beats, which fills a 4/4 bar completely.', 'Dotted minim ni mipigo 3, na quavers 2 ni 0.5 + 0.5 = mpigo 1. Kwa pamoja, 3 + 1 = mipigo 4, hivyo kipimo cha 4/4 kimekamilika.', 'Add 3 beats for the dotted minim plus 0.5 + 0.5 beats for the two quavers.', 'Jumlisha mipigo 3 ya dotted minim na 0.5 + 0.5 za quavers mbili.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (sub-strand text cross-checked with rationalized Grade 9 design mirrors: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Creative-Arts-and-Sports-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-creative-arts-and-sports/)', '{"track":"v2","batch_id":"JIF-G9-CAS-FOUNDATIONS-BATCH-001","learning_area":"Creative Arts and Sports","strand":"1.0 Foundations of Creative Arts and Sports","sub_strand":"1.2 Components of Creative Arts and Sports","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-CAS-Q10', 'grade-9', 'substrand-creative-g9-sports-fitness-02', 'FILL_BLANK',
  'In a play, the spoken conversation between characters that moves the story forward is called ________.', 'Katika mchezo wa kuigiza, mazungumzo ya wahusika yanayosukuma hadithi mbele huitwa ________.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["dialogue","Dialogue"]'::jsonb, 'In a play, the spoken conversation between characters that moves the story forward is called ________.',
  'Dialogue consists of the spoken exchanges between characters, revealing feelings, conflict, and plot details directly to the audience.', 'Mazungumzo (dialogue) ni majibizano kati ya wahusika ambayo huonyesha hisia, migogoro, na maendeleo ya hadithi kwa watazamaji.', 'This theatre term starts with ''d'' and means characters speaking to one another.', 'Neno hili la Kiingereza linaanza na ''d'' na lina maana ya mazungumzo ya wahusika.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (sub-strand text cross-checked with rationalized Grade 9 design mirrors: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Creative-Arts-and-Sports-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-creative-arts-and-sports/)', '{"track":"v2","batch_id":"JIF-G9-CAS-FOUNDATIONS-BATCH-001","learning_area":"Creative Arts and Sports","strand":"1.0 Foundations of Creative Arts and Sports","sub_strand":"1.2 Components of Creative Arts and Sports","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-CAS-Q11', 'grade-9', 'substrand-creative-g9-sports-fitness-02', 'FILL_BLANK',
  'The scale of F major contains exactly one flat note in its key signature, which is B ________.', 'Skeli ya F major ina noti moja tu yenye alama ya chini katika sahihi yake ya ufunguo, nayo ni B ________.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[]'::jsonb, '[]'::jsonb, '["flat","Flat","♭"]'::jsonb, 'The scale of F major contains exactly one flat note in its key signature, which is B ________.',
  'Starting on F and following the major scale pattern T–T–S–T–T–T–S requires lowering B to B♭ (B flat) so there is a semitone step between A and B♭.', 'Kuanzia F na kufuata mpangilio T–T–S–T–T–T–S kunahitaji kushusha B kuwa B♭ (B flat) ili kupata nusu-toni kati ya A na B♭.', 'This accidental lowers a pitch by one semitone (symbol ♭).', 'Alama hii ya muziki hushusha sauti kwa nusu-toni moja (ishara ♭).',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (sub-strand text cross-checked with rationalized Grade 9 design mirrors: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Creative-Arts-and-Sports-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-creative-arts-and-sports/)', '{"track":"v2","batch_id":"JIF-G9-CAS-FOUNDATIONS-BATCH-001","learning_area":"Creative Arts and Sports","strand":"1.0 Foundations of Creative Arts and Sports","sub_strand":"1.2 Components of Creative Arts and Sports","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-CAS-Q12', 'grade-9', 'substrand-creative-g9-sports-fitness-02', 'TRUE_FALSE',
  'True or False: Careers in Sports are limited only to playing professionally on the field.', 'Kweli au Si kweli: Kazi katika sekta ya Michezo zinahusu wachezaji wa kulipwa uwanjani pekee.', NULL, NULL,
  'EASY', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'False. Beyond players and athletes, the sports industry employs coaches, referees, physiotherapists, journalists, nutritionists, and event managers.', 'Si kweli. Zaidi ya wachezaji, michezo huajiri makocha, waamuzi, wataalamu wa tiba ya viungo, wanahabari, wataalamu wa lishe, na wasimamizi wa matukio.', 'Think about all the adults helping run a major football match or athletics meet.', 'Fikiria watu wote wanaosaidia kuendesha mechi kubwa ya soka au riadha.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (sub-strand text cross-checked with rationalized Grade 9 design mirrors: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Creative-Arts-and-Sports-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-creative-arts-and-sports/)', '{"track":"v2","batch_id":"JIF-G9-CAS-FOUNDATIONS-BATCH-001","learning_area":"Creative Arts and Sports","strand":"1.0 Foundations of Creative Arts and Sports","sub_strand":"1.1 Careers in Creative Arts and Sports","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-CAS-Q13', 'grade-9', 'substrand-creative-g9-sports-fitness-02', 'TRUE_FALSE',
  'True or False: A music tie connects two notes of different pitches to create a harmony.', 'Kweli au Si kweli: Kiunganishi (tie) katika muziki huunganisha noti mbili zenye sauti tofauti kuunda upatanisho.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, FALSE,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'False. A tie joins two notes of the SAME pitch so their durations add together into one continuous sound; connecting different pitches is a slur.', 'Si kweli. Tie huunganisha noti mbili za SAUTI MOJA ili muda wao ujumlishwe kuwa sauti moja endelevu; kuunganisha sauti tofauti ni slur.', 'Remember the difference between joining identical pitches (tie) versus different ones.', 'Kumbuka tofauti kati ya kuunganisha noti zinazofanana (tie) na tofauti.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (sub-strand text cross-checked with rationalized Grade 9 design mirrors: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Creative-Arts-and-Sports-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-creative-arts-and-sports/)', '{"track":"v2","batch_id":"JIF-G9-CAS-FOUNDATIONS-BATCH-001","learning_area":"Creative Arts and Sports","strand":"1.0 Foundations of Creative Arts and Sports","sub_strand":"1.2 Components of Creative Arts and Sports","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-CAS-Q14', 'grade-9', 'substrand-creative-g9-sports-fitness-02', 'MATCHING',
  'Match each creative or sports career on the left with its primary field on the right.', 'Oanisha kila taaluma kushoto na nyanja yake kuu kulia.', NULL, NULL,
  'MEDIUM', '[]'::jsonb, NULL, NULL,
  '[{"id":"pair-1","leftId":"l1","leftText":"Graphic designer","rightId":"r1","rightText":"Visual Arts"},{"id":"pair-2","leftId":"l2","leftText":"Choreographer","rightId":"r2","rightText":"Performing Arts"},{"id":"pair-3","leftId":"l3","leftText":"Sports referee","rightId":"r3","rightText":"Sports officiating"},{"id":"pair-4","leftId":"l4","leftText":"Scriptwriter","rightId":"r4","rightText":"Drama and film storytelling"}]'::jsonb, '[]'::jsonb, '[]'::jsonb, NULL,
  'Each career sits inside a distinct pillar of Creative Arts and Sports: graphic design in Visual Arts, choreography in Performing Arts, refereeing in Sports, and scriptwriting in drama/film.', 'Kila taaluma iko katika nguzo yake: usanifu wa picha katika Sanaa za Kuona, choreography katika Sanaa za Maonyesho, uamuzi katika Michezo, na uandishi wa skripti katika tamthilia.', 'Pair each professional with the area where their daily work takes place.', 'Linganisha kila mtaalamu na uwanja ambao kazi yake ya kila siku hufanyika.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (sub-strand text cross-checked with rationalized Grade 9 design mirrors: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Creative-Arts-and-Sports-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-creative-arts-and-sports/)', '{"track":"v2","batch_id":"JIF-G9-CAS-FOUNDATIONS-BATCH-001","learning_area":"Creative Arts and Sports","strand":"1.0 Foundations of Creative Arts and Sports","sub_strand":"1.1 Careers in Creative Arts and Sports","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.questions (
  id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario,
  difficulty, options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids,
  fill_blank_answers, blank_template, explanation, swahili_explanation, hint, swahili_hint,
  points, content_status, verification_status, review_status, source_reference, metadata
) VALUES (
  'JIF-G9-CAS-Q15', 'grade-9', 'substrand-creative-g9-sports-fitness-02', 'ORDERING',
  'Arrange the ascending pitches of the F major scale from the lowest tonic note to the highest octave note.', 'Panga noti za skeli ya F major kwa mpangilio wa kupanda kuanzia toniki ya chini hadi oktava ya juu.', NULL, NULL,
  'HARD', '[{"id":"n_cdef","text":"C – D – E – F"},{"id":"n_f","text":"F (starting tonic)"},{"id":"n_ab","text":"A – B♭"},{"id":"n_g","text":"G"}]'::jsonb, NULL, NULL,
  '[]'::jsonb, '["n_f","n_g","n_ab","n_cdef"]'::jsonb, '[]'::jsonb, NULL,
  'Following the major scale pattern T–T–S–T–T–T–S from F gives the ascending order F, G, A, B♭, C, D, E, F.', 'Kufuata mpangilio wa skeli kuu T–T–S–T–T–T–S kuanzia F hutoa mpangilio wa kupanda: F, G, A, B♭, C, D, E, F.', 'Start at F and climb step by step using the T–T–S–T–T–T–S sequence.', 'Anza na F na panda hatua kwa hatua ukitumia mpangilio T–T–S–T–T–T–S.',
  10, 'DRAFT', 'UNVERIFIED', 'REVIEW', 'KICD INDEX: https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/ (sub-strand text cross-checked with rationalized Grade 9 design mirrors: https://doyenpublishers.com/wp-content/uploads/2025/04/Grade-9-Creative-Arts-and-Sports-Curriculum-Design.pdf and https://teachme.co.ke/tools/scheme-of-work/grade-9-creative-arts-and-sports/)', '{"track":"v2","batch_id":"JIF-G9-CAS-FOUNDATIONS-BATCH-001","learning_area":"Creative Arts and Sports","strand":"1.0 Foundations of Creative Arts and Sports","sub_strand":"1.2 Components of Creative Arts and Sports","mapping_method":"VERIFIED_GRADE_SUBJECT_STRAND_SUBSTRAND_MATCH","ingested_by":"scripts/question-ingestion/master_question_ingestion.ts"}'::jsonb
) ON CONFLICT (id) DO NOTHING;

COMMIT;