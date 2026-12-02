/**
 * Generates structured KICD-aligned Strand -> Sub-Strand -> Topic/Lesson blueprints
 * for Grades 1-2 (Lower Primary) and Grades 7-9 (Junior School) learning areas
 * whose official KICD PDFs are owner-restricted on the KICD portal.
 *
 * STRICT SOURCE INTEGRITY:
 *  - Every generated record is tagged `OER_SCOPE_ONLY` (NEVER `KICD_VERIFIED`).
 *  - `specific_learning_outcome` is strictly `null` so AI/draft wording is NEVER
 *    presented as official KICD learning outcome text.
 *  - Official Grade 7 Mathematics is NOT generated here — it is ingested directly
 *    from `docs/curriculum/kicd/grade-7/extracted/math-regular-browser-reader.json`
 *    as `KICD_VERIFIED` (5 strands, 18 sub-strands, 115 official KICD outcomes).
 */

import fs from 'fs';
import path from 'path';

const OUT_PATH = path.resolve(process.cwd(), 'scripts/curriculum/kicd_scope_blueprints.json');

const LOWER_PRIMARY_BASE = {
  MATH: {
    'grade-1': [
      { code: '1.0', title: 'Numbers', subStrands: [
        ['1.1', 'Pre-Number Activities', 'Sorting, matching, and ordering everyday objects'],
        ['1.2', 'Whole Numbers (1–50)', 'Counting, reading, and writing numbers up to 50'],
        ['1.3', 'Addition', 'Adding whole numbers with sums up to 50'],
        ['1.4', 'Subtraction', 'Subtracting whole numbers within 50']
      ]},
      { code: '2.0', title: 'Measurement', subStrands: [
        ['2.1', 'Length', 'Comparing and measuring length with non-standard units'],
        ['2.2', 'Mass', 'Comparing heavy and light classroom objects'],
        ['2.3', 'Capacity', 'Comparing containers that hold more or less'],
        ['2.4', 'Time', 'Daily routines and days of the week'],
        ['2.5', 'Money', 'Identifying Kenyan coins and notes up to KES 50']
      ]},
      { code: '3.0', title: 'Geometry', subStrands: [
        ['3.1', 'Lines', 'Identifying straight and curved lines'],
        ['3.2', 'Shapes', 'Recognizing rectangles, circles, and triangles']
      ]}
    ],
    'grade-2': [
      { code: '1.0', title: 'Numbers', subStrands: [
        ['1.1', 'Number Concept', 'Ordering and comparing numbers up to 100'],
        ['1.2', 'Whole Numbers (1–100)', 'Place value (ones and tens) and number patterns up to 100'],
        ['1.3', 'Fractions', 'Identifying halves and quarters of whole objects'],
        ['1.4', 'Addition', 'Adding 2-digit numbers with and without regrouping up to 100'],
        ['1.5', 'Subtraction', 'Subtracting 2-digit numbers within 100'],
        ['1.6', 'Multiplication', 'Repeated addition and multiplication facts up to 5 × 5'],
        ['1.7', 'Division', 'Equal sharing and grouping up to 25']
      ]},
      { code: '2.0', title: 'Measurement', subStrands: [
        ['2.1', 'Length', 'Measuring length in metres using metre sticks'],
        ['2.2', 'Mass', 'Measuring mass in kilograms'],
        ['2.3', 'Capacity', 'Measuring capacity in litres'],
        ['2.4', 'Time', 'Months of the year and telling time to the hour'],
        ['2.5', 'Money', 'Kenyan currency up to KES 100 and simple shopping']
      ]},
      { code: '3.0', title: 'Geometry', subStrands: [
        ['3.1', 'Lines', 'Drawing straight and curved lines'],
        ['3.2', 'Shapes', 'Rectangles, squares, triangles, circles, and ovals']
      ]}
    ]
  },
  ENG: {
    'grade-1': [
      { code: '1.0', title: 'Listening and Speaking', subStrands: [
        ['1.1', 'Attentive Listening & Greetings', 'Polite greetings, instructions, and classroom etiquette'],
        ['1.2', 'Pronunciation and Vocabulary', 'Letter sounds, rhymes, and everyday home/school words']
      ]},
      { code: '2.0', title: 'Reading', subStrands: [
        ['2.1', 'Pre-Reading & Print Awareness', 'Book handling, left-to-right tracking, and picture reading'],
        ['2.2', 'Phonics & Word Reading', 'Blending letter sounds to read CVC words and sight words'],
        ['2.3', 'Simple Comprehension', 'Reading short illustrated sentences and answering who/what questions']
      ]},
      { code: '3.0', title: 'Language Use (Grammar)', subStrands: [
        ['3.1', 'Nouns & Pronouns', 'Naming people, animals, and things; using I, you, he, she, it'],
        ['3.2', 'Action Words (Verbs)', 'Using simple present action words in short sentences']
      ]},
      { code: '4.0', title: 'Writing', subStrands: [
        ['4.1', 'Pre-Writing & Handwriting', 'Pencil grip, letter formation, and spacing'],
        ['4.2', 'Guided Word & Sentence Writing', 'Copying and writing simple 3-4 word sentences']
      ]}
    ],
    'grade-2': [
      { code: '1.0', title: 'Listening and Speaking', subStrands: [
        ['1.1', 'Pronunciation & Fluency', 'Consonant blends, digraphs, and polite conversations'],
        ['1.2', 'Storytelling & Oral Comprehension', 'Retelling short Kenyan stories in sequence']
      ]},
      { code: '2.0', title: 'Reading', subStrands: [
        ['2.1', 'Phonics & Decoding', 'Reading multi-syllable words and common diagraphs'],
        ['2.2', 'Reading Fluency & Comprehension', 'Reading short paragraphs and answering comprehension questions']
      ]},
      { code: '3.0', title: 'Language Use (Grammar)', subStrands: [
        ['3.1', 'Singular, Plural & Adjectives', 'Adding -s/-es and describing objects clearly'],
        ['3.2', 'Tenses & Prepositions', 'Simple past tense and position words (in, on, under, near)']
      ]},
      { code: '4.0', title: 'Writing', subStrands: [
        ['4.1', 'Handwriting & Punctuation', 'Capital letters, full stops, and question marks'],
        ['4.2', 'Guided Short Composition', 'Writing 3-5 connected sentences about a familiar topic']
      ]}
    ]
  },
  KIS: {
    'grade-1': [
      { code: '1.0', title: 'Kusikiliza na Kuzungumza', subStrands: [
        ['1.1', 'Maamkuzi na Adabu', 'Maamkuzi ya nyumbani na shuleni (Shikamoo, Habari)'],
        ['1.2', 'Sauti za Herufi na Silabi', 'Kutamka irabu (a, e, i, o, u) na konsonanti']
      ]},
      { code: '2.0', title: 'Kusoma', subStrands: [
        ['2.1', 'Utambuzi wa Herufi na Silabi', 'Kuunganisha silabi kusoma maneno sahili'],
        ['2.2', 'Kusoma Sentensi Fupi', 'Kusoma na kuelewa sentensi fupi za picha']
      ]},
      { code: '3.0', title: 'Kuandika', subStrands: [
        ['3.1', 'Mwandiko Bora', 'Kushika kalamu na kuandika herufi kwa usahihi'],
        ['3.2', 'Kuandika Maneno Sahili', 'Kuandika silabi na maneno ya kila siku']
      ]},
      { code: '4.0', title: 'Sarufi', subStrands: [
        ['4.1', 'Nomino na Vitenzi Sahili', 'Kutambua majina ya vitu na matendo ya kila siku']
      ]}
    ],
    'grade-2': [
      { code: '1.0', title: 'Kusikiliza na Kuzungumza', subStrands: [
        ['1.1', 'Mazungumzo na Masimulizi', 'Kusikiliza na kusimulia hadithi fupi kwa mtiririko'],
        ['1.2', 'Sauti Ambatanishi', 'Kutamka maneno yenye sauti mwambatano (ch, sh, ny, ng)']
      ]},
      { code: '2.0', title: 'Kusoma', subStrands: [
        ['2.1', 'Kusoma kwa Ufasaha', 'Kusoma vifungu vifupi kwa sauti na matamshi bora'],
        ['2.2', 'Ufahamu', 'Kujibu maswali ya ufahamu kutokana na kifungu']
      ]},
      { code: '3.0', title: 'Kuandika', subStrands: [
        ['3.1', 'Uakifishaji Sahili', 'Kutumia herufi kubwa, nukta, na alama ya swali'],
        ['3.2', 'Kuandika Sentensi na Aya Fupi', 'Kuandika sentensi tatu hadi tano kuhusu mada']
      ]},
      { code: '4.0', title: 'Sarufi', subStrands: [
        ['4.1', 'Ngeli za Kwanza (A-WA, KI-VI)', 'Kutumia umoja na wingi katika sentensi sahili'],
        ['4.2', 'Nyakati Sahili', 'Wakati uliopo, uliopita, na ujao']
      ]}
    ]
  },
  ENV: {
    'grade-1': [
      { code: '1.0', title: 'Social Environment', subStrands: [
        ['1.1', 'My Home and Family', 'Family members, roles, and caring for our home'],
        ['1.2', 'Our School Community', 'School buildings, rules, and safe routes to school']
      ]},
      { code: '2.0', title: 'Natural Environment', subStrands: [
        ['2.1', 'Weather and the Sky', 'Observing sunny, rainy, windy, and cloudy weather'],
        ['2.2', 'Water Sources and Uses', 'Safe water sources and everyday uses of water'],
        ['2.3', 'Plants and Animals Around Us', 'Common local plants, domestic animals, and basic care']
      ]},
      { code: '3.0', title: 'Resources & Care for the Environment', subStrands: [
        ['3.1', 'Personal Hygiene & Cleanliness', 'Handwashing, dental care, and keeping surroundings clean'],
        ['3.2', 'Safe Waste Disposal', 'Sorting litter and keeping home and school tidy']
      ]}
    ],
    'grade-2': [
      { code: '1.0', title: 'Social Environment', subStrands: [
        ['1.1', 'Our Neighbourhood & Community', 'Community helpers, markets, and peaceful coexistence'],
        ['1.2', 'Safety at Home and School', 'Avoiding common hazards and road safety basics']
      ]},
      { code: '2.0', title: 'Natural Environment', subStrands: [
        ['2.1', 'Soil Types and Uses', 'Exploring clay, loam, and sand soils in our locality'],
        ['2.2', 'Plants, Animals & Habitats', 'Parts of a plant and how local animals are cared for'],
        ['2.3', 'Light, Heat & Weather Safety', 'Using natural light safely and dressing for weather']
      ]},
      { code: '3.0', title: 'Resources & Health Practices', subStrands: [
        ['3.1', 'Healthy Foods & Nutrition', 'Energy-giving, body-building, and protective foods'],
        ['3.2', 'Water & Tree Conservation', 'Saving water and planting trees in school/home']
      ]}
    ]
  },
  CAS: {
    'grade-1': [
      { code: '1.0', title: 'Creating and Executing (Art & Craft)', subStrands: [
        ['1.1', 'Drawing and Colouring', 'Freehand drawing of familiar objects using lines and shapes'],
        ['1.2', 'Modelling and Paper Craft', 'Pinch clay modelling and simple paper folding']
      ]},
      { code: '2.0', title: 'Performing and Displaying (Music & Movement)', subStrands: [
        ['2.1', 'Singing & Action Songs', 'Singing Kenyan folk songs, lullabies, and the National Anthem'],
        ['2.2', 'Locomotor & Movement Skills', 'Walking, hopping, skipping, and balancing safely']
      ]},
      { code: '3.0', title: 'Appreciation', subStrands: [
        ['3.1', 'Displaying & Appreciating Artwork', 'Sharing artworks and praising classmates’ performances']
      ]}
    ],
    'grade-2': [
      { code: '1.0', title: 'Creating and Executing (Art & Craft)', subStrands: [
        ['1.1', 'Painting, Collage & Mosaic', 'Creating textured pictures using local natural materials'],
        ['1.2', 'Weaving and Ornament Making', 'Simple paper weaving and bead threading']
      ]},
      { code: '2.0', title: 'Performing and Displaying (Music & Movement)', subStrands: [
        ['2.1', 'Rhythm & Percussion Instruments', 'Clapping rhythms and playing shakers or drums'],
        ['2.2', 'Games, Gymnastics & Dance', 'Ball handling, simple rolls, and traditional dances']
      ]},
      { code: '3.0', title: 'Appreciation', subStrands: [
        ['3.1', 'Cultural & Creative Appreciation', 'Identifying Kenyan songs, dances, and crafts']
      ]}
    ]
  },
  CRE: {
    'grade-1': [
      { code: '1.0', title: 'Creation', subStrands: [
        ['1.1', 'Self-Awareness & God’s Creation', 'Being wonderfully made and thanking God for family and nature']
      ]},
      { code: '2.0', title: 'The Holy Bible', subStrands: [
        ['2.1', 'Handling the Bible & Early Stories', 'Respecting the Bible; David and Goliath, Joseph’s coat']
      ]},
      { code: '3.0', title: 'The Early Life of Jesus Christ', subStrands: [
        ['3.1', 'Birth and Childhood of Jesus', 'Birth of Jesus in Bethlehem and obedience to parents']
      ]},
      { code: '4.0', title: 'Christian Values & The Church', subStrands: [
        ['4.1', 'Sharing, Obedience & Honesty', 'Practising kindness and honesty at home and school'],
        ['4.2', 'Prayer and Worship', 'Talking to God in prayer and participating in church']
      ]}
    ],
    'grade-2': [
      { code: '1.0', title: 'Creation', subStrands: [
        ['1.1', 'Caring for God’s Creation', 'Stewardship of plants, animals, and the environment']
      ]},
      { code: '2.0', title: 'The Holy Bible', subStrands: [
        ['2.1', 'Divisions of the Bible & Call of Samuel', 'Old and New Testaments; listening and obeying God']
      ]},
      { code: '3.0', title: 'The Early Life of Jesus Christ', subStrands: [
        ['3.1', 'Kindness and Miracles of Jesus', 'Jesus calming the storm and helping those in need']
      ]},
      { code: '4.0', title: 'Christian Values & The Church', subStrands: [
        ['4.1', 'Thankfulness, Forgiveness & Responsibility', 'Living peacefully with classmates and neighbours'],
        ['4.2', 'The Lord’s Prayer & Fellowship', 'Reciting the Lord’s Prayer and serving others']
      ]}
    ]
  },
  IRE: {
    'grade-1': [
      { code: '1.0', title: 'Qur’an', subStrands: [
        ['1.1', 'Arabic Alphabet & Surah Al-Fatiha', 'Recognizing Arabic letters and reciting Surah Al-Fatiha']
      ]},
      { code: '2.0', title: 'Pillars of Iman & Devotional Acts', subStrands: [
        ['2.1', 'Belief in Allah & Shahadah', 'Recognizing Allah as Creator and reciting the Shahadah'],
        ['2.2', 'Cleanliness (Taharah) & Wudhu Basics', 'Basic cleanliness before prayer']
      ]},
      { code: '3.0', title: 'Akhlaq (Moral Values) & Siirah', subStrands: [
        ['3.1', 'Islamic Greetings & Respect for Parents', 'Using Assalamu Alaikum and showing kindness at home'],
        ['3.2', 'Birth of Prophet Muhammad (PBUH)', 'Early life and honesty of the Prophet (PBUH)']
      ]}
    ],
    'grade-2': [
      { code: '1.0', title: 'Qur’an', subStrands: [
        ['1.1', 'Short Surahs (Al-Ikhlas, Al-Falaq, An-Nas)', 'Recitation and basic meanings of short Surahs']
      ]},
      { code: '2.0', title: 'Pillars of Iman & Devotional Acts', subStrands: [
        ['2.1', 'Pillars of Islam & Five Daily Prayers', 'Naming the five daily Swalah times'],
        ['2.2', 'Performing Wudhu', 'Correct sequence of ablution (Wudhu)']
      ]},
      { code: '3.0', title: 'Akhlaq (Moral Values) & Siirah', subStrands: [
        ['3.1', 'Truthfulness, Sharing & Caring for Creation', 'Practising Islamic manners with family and neighbours'],
        ['3.2', 'Childhood of Prophet Muhammad (PBUH)', 'Lessons from the Prophet’s childhood and trustworthiness']
      ]}
    ]
  },
  HRE: {
    'grade-1': [
      { code: '1.0', title: 'Creation & Manifestations of Paramatma', subStrands: [
        ['1.1', 'Paramatma as Creator', 'Appreciating nature, self, and family as creation']
      ]},
      { code: '2.0', title: 'Scriptures & Worship', subStrands: [
        ['2.1', 'Sacred Symbols & Simple Prayers', 'Recognizing Om and chanting simple morning prayers']
      ]},
      { code: '3.0', title: 'Saddachaar (Moral Values) & Utsav', subStrands: [
        ['3.1', 'Respect, Truthfulness & Ahimsa', 'Being kind to living beings and respecting elders'],
        ['3.2', 'Festivals (Diwali & Holi)', 'Celebrating Hindu festivals with family and community']
      ]}
    ],
    'grade-2': [
      { code: '1.0', title: 'Creation & Manifestations of Paramatma', subStrands: [
        ['1.1', 'Caring for Nature & Living Beings', 'Practising compassion and environmental care']
      ]},
      { code: '2.0', title: 'Scriptures & Worship', subStrands: [
        ['2.1', 'Stories from Ramayana & Mahabharata', 'Moral lessons from sacred stories and temple etiquette']
      ]},
      { code: '3.0', title: 'Saddachaar (Moral Values) & Utsav', subStrands: [
        ['3.1', 'Sharing, Obedience & Cleanliness', 'Practising good conduct at home and school'],
        ['3.2', 'Community Festivals & Seva', 'Selfless service and celebrating cultural festivals']
      ]}
    ]
  },
  INDIG: {
    'grade-1': [
      { code: '1.0', title: 'Listening and Speaking', subStrands: [
        ['1.1', 'Greetings, Songs & Oral Heritage', 'Everyday greetings, rhymes, and family vocabulary in mother tongue']
      ]},
      { code: '2.0', title: 'Reading & Writing Readiness', subStrands: [
        ['2.1', 'Letter Sounds & Simple Words', 'Recognizing sounds and writing familiar home words']
      ]}
    ],
    'grade-2': [
      { code: '1.0', title: 'Listening and Speaking', subStrands: [
        ['1.1', 'Folktales, Riddles & Polite Expression', 'Listening to and retelling local stories and riddles']
      ]},
      { code: '2.0', title: 'Reading & Guided Writing', subStrands: [
        ['2.1', 'Short Stories & Simple Sentences', 'Reading short mother-tongue texts and writing simple sentences']
      ]}
    ]
  }
};

function makeJsLanguageStrands(gradeNum, langName) {
  const levelLabel = gradeNum === 7 ? 'Introductory' : gradeNum === 8 ? 'Intermediate' : 'Consolidation';
  return [
    { code: '1.0', title: 'Listening and Speaking', subStrands: [
      ['1.1', `${levelLabel} Oral Communication & Pronunciation`, `Conversational fluency, etiquette, and oral comprehension in ${langName}`],
      ['1.2', 'Presentations & Interactive Dialogue', `Structured dialogues, interviews, and speeches in ${langName}`]
    ]},
    { code: '2.0', title: 'Reading', subStrands: [
      ['2.1', 'Intensive & Extensive Reading', `Comprehension passages, summary skills, and vocabulary in ${langName}`],
      ['2.2', 'Literary & Cultural Texts', `Reading short stories, poems, and cultural texts in ${langName}`]
    ]},
    { code: '3.0', title: 'Grammar in Use', subStrands: [
      ['3.1', 'Word Classes & Sentence Structures', `Nouns, verbs, adjectives, tenses, and clause structures in ${langName}`],
      ['3.2', 'Syntax, Punctuation & Idiomatic Usage', `Accurate sentence construction and figurative expressions in ${langName}`]
    ]},
    { code: '4.0', title: 'Writing', subStrands: [
      ['4.1', 'Functional Writing', `Formal/informal letters, reports, notices, and emails in ${langName}`],
      ['4.2', 'Creative & Descriptive Writing', `Structured compositions and essays in ${langName}`]
    ]}
  ];
}

const JUNIOR_SCHOOL = {
  'grade-7': {
    // MATH omitted here — ingested directly from verified KICD math-regular-browser-reader.json!
    ENG: makeJsLanguageStrands(7, 'English'),
    KIS: [
      { code: '1.0', title: 'Kusikiliza na Kuzungumza', subStrands: [
        ['1.1', 'Kusikiliza kwa Makini na Mazungumzo', 'Adabu za mazungumzo, mahojiano, na matamshi bora'],
        ['1.2', 'Fasihi Simulizi', 'Nyimbo, hadithi, na vitendawili katika jamii']
      ]},
      { code: '2.0', title: 'Kusoma', subStrands: [
        ['2.1', 'Kusoma kwa Ufahamu na Ufupisho', 'Kuchambua ujumbe mkuu katika vifungu mbalimbali'],
        ['2.2', 'Kusoma kwa Kina (Novela na Ushairi)', 'Wahusika, maudhui, na mbinu za lugha']
      ]},
      { code: '3.0', title: 'Kuandika', subStrands: [
        ['3.1', 'Insha za Kiutendaji', 'Barua ya kirafiki, barua rasmi, na kumbukumbu'],
        ['3.2', 'Insha za Ubunifu', 'Insha za masimulizi na maelezo']
      ]},
      { code: '4.0', title: 'Sarufi', subStrands: [
        ['4.1', 'Aina za Maneno na Ngeli', 'Nomino, vitenzi, vivumishi, na upatanisho wa kisarufi'],
        ['4.2', 'Nyakati, Hali na Sentensi Sahili', 'Ukanushaji na uundaji wa sentensi sahihi']
      ]}
    ],
    INT_SCI: [
      { code: '1.0', title: 'Scientific Investigation', subStrands: [
        ['1.1', 'Introduction to Integrated Science', 'Importance of science, career pathways, and scientific method'],
        ['1.2', 'Laboratory Safety & Basic Apparatus', 'Hazard symbols, first aid, and measuring instruments (SI units)']
      ]},
      { code: '2.0', title: 'Mixtures, Elements and Compounds', subStrands: [
        ['2.1', 'Mixtures and Separation Methods', 'Filtration, evaporation, distillation, chromatography, and decanting'],
        ['2.2', 'Acids, Bases and Indicators', 'Using plant extracts and litmus to classify household substances']
      ]},
      { code: '3.0', title: 'Living Things and Their Environment', subStrands: [
        ['3.1', 'Human Reproductive & Excretory Systems', 'Puberty, adolescent health, skin and urinary system functions']
      ]},
      { code: '4.0', title: 'Force and Energy', subStrands: [
        ['4.1', 'Electrical Energy', 'Simple electric circuits, conductors, insulators, and electrical safety'],
        ['4.2', 'Magnetism', 'Properties of magnets, magnetic materials, and everyday uses']
      ]}
    ],
    SOC: [
      { code: '1.0', title: 'Social Studies & Personal Development', subStrands: [
        ['1.1', 'Self-Exploration & Career Opportunities', 'Personal abilities, values, and careers in Social Studies'],
        ['1.2', 'Community Service Learning', 'Identifying and solving a local Kenyan community problem']
      ]},
      { code: '2.0', title: 'People and Population', subStrands: [
        ['2.1', 'Human Origin & Early Civilisation', 'Scientific and traditional accounts; early African civilisations (Egypt, Great Zimbabwe)'],
        ['2.2', 'Slavery, Servitude & Diversity in Africa', 'Historical forms of servitude and promoting human dignity']
      ]},
      { code: '3.0', title: 'Natural and Historic Built Environments', subStrands: [
        ['3.1', 'Maps, Weather & Climate of Africa', 'Map reading, latitudes/longitudes, and African climatic regions'],
        ['3.2', 'Historical Sites and Monuments in Africa', 'Conservation of Kenyan and African heritage sites']
      ]},
      { code: '4.0', title: 'Political Developments and Governance', subStrands: [
        ['4.1', 'Constitution of Kenya & Democracy', 'National values, human rights, and African Union cooperation']
      ]}
    ],
    AGRI: [
      { code: '1.0', title: 'Conservation of Resources', subStrands: [
        ['1.1', 'Controlling Soil Pollution & Water Retention', 'Safe farming practices and water retention structures'],
        ['1.2', 'Conserving Food Nutrients & Growing Trees', 'Nutrient preservation in cooking and agroforestry']
      ]},
      { code: '2.0', title: 'Food Production Processes', subStrands: [
        ['2.1', 'Preparing Planting Sites & Crop Management', 'Tilth preparation, weeding, mulching, and organic gardening'],
        ['2.2', 'Animal Products & Hygiene', 'Preparing honey, eggs, and maintaining animal hygiene']
      ]},
      { code: '3.0', title: 'Hygiene Practices & Production Techniques', subStrands: [
        ['3.1', 'Laundry Work & Household Hygiene', 'Care of loose-coloured fabrics and safe cleaning'],
        ['3.2', 'Knitting & Framed Suspended Gardens', 'Basic knitting stitches and urban vertical gardening']
      ]}
    ],
    PRE_TECH: [
      { code: '1.0', title: 'Foundations of Pre-Technical Studies', subStrands: [
        ['1.1', 'Introduction & Safety in the Work Environment', 'Physical safety, fire safety, and online/data safety'],
        ['1.2', 'Computer Concepts', 'Classification of computers, hardware, software, and care']
      ]},
      { code: '2.0', title: 'Communication in Pre-Technical Studies', subStrands: [
        ['2.1', 'Fundamentals of Communication & Technical Drawing', 'Freehand sketching, lines, and basic geometric constructions']
      ]},
      { code: '3.0', title: 'Materials for Production', subStrands: [
        ['3.1', 'Economic Resources & Metallic/Non-Metallic Materials', 'Properties and everyday Kenyan uses of metals, plastics, and timber']
      ]},
      { code: '4.0', title: 'Tools, Production & Entrepreneurship', subStrands: [
        ['4.1', 'Measuring & Marking Out Tools', 'Safe selection, use, and maintenance of workshop tools'],
        ['4.2', 'Entrepreneurship & Financial Literacy', 'Setting financial goals, Kenyan currency security features, and business ideas']
      ]}
    ],
    CAS: [
      { code: '1.0', title: 'Foundations of Creative Arts and Sports', subStrands: [
        ['1.1', 'Introduction & Components of Creative Arts and Sports', 'Visual arts, performing arts, and sports career pathways']
      ]},
      { code: '2.0', title: 'Creating and Performing', subStrands: [
        ['2.1', 'Visual Arts (Drawing, Painting & Mosaic)', 'Elements and principles of art in Kenyan compositions'],
        ['2.2', 'Music & Dance (Rhythm, Melody & Kenyan Folk Songs)', 'Time signatures, descant recorder, and storytelling/drama'],
        ['2.3', 'Sports (Athletics, Handball & Swimming/Ball Games)', 'Javelin/middle-distance running, passing, shooting, and water safety']
      ]},
      { code: '3.0', title: 'Appreciation in Creative Arts and Sports', subStrands: [
        ['3.1', 'Critiquing Artworks, Performances & Sportsmanship', 'Fair play, cultural heritage, and constructive critique']
      ]}
    ],
    CRE: [
      { code: '1.0', title: 'Introduction to CRE & Creation', subStrands: [
        ['1.1', 'Importance of CRE & Biblical Accounts of Creation', 'Genesis 1–2, stewardship, and care for plants and animals']
      ]},
      { code: '2.0', title: 'The Bible', subStrands: [
        ['2.1', 'Functions, Divisions & Translations of the Bible', 'Old and New Testaments and Bible translation in Kenya'],
        ['2.2', 'Leadership in Israel (Moses)', 'Call of Moses, the Exodus, and leadership lessons']
      ]},
      { code: '3.0', title: 'The Early Life of Jesus Christ', subStrands: [
        ['3.1', 'Prophecies, Birth and Childhood of Jesus', 'Old Testament prophecies fulfilled and Jesus in the Temple']
      ]},
      { code: '4.0', title: 'The Church & Christian Living Today', subStrands: [
        ['4.1', 'Selected Forms of Worship & Role of the Church', 'Education, health, and social responsibility'],
        ['4.2', 'Human Sexuality, Marriage & Healthy Relationships', 'Christian values, drug-abuse prevention, and responsible social media use']
      ]}
    ],
    IRE: [
      { code: '1.0', title: 'Qur’an & Ulumul Qur’an', subStrands: [
        ['1.1', 'Revelation & Selected Surahs (Ad-Dhuha, Al-Balad)', 'Preservation of the Qur’an and moral lessons']
      ]},
      { code: '2.0', title: 'Hadith & Pillars of Iman', subStrands: [
        ['2.1', 'Hadith on Purity of Actions & Tawheed', 'Oneness of Allah (Tawheed) and avoiding Shirk']
      ]},
      { code: '3.0', title: 'Devotional Acts (Fiqh)', subStrands: [
        ['3.1', 'Swalah (Congregational & Voluntary) & Zakat', 'Conditions, benefits, and social solidarity of Zakat']
      ]},
      { code: '4.0', title: 'Akhlaq, Muamalat & Islamic History', subStrands: [
        ['4.1', 'Islamic Morality & Family Relations', 'Virtues of truthfulness, modesty, and lawful earnings'],
        ['4.2', 'Reforms Brought by Islam in Pre-Islamic Arabia', 'Social, economic, and spiritual reforms']
      ]}
    ],
    HRE: [
      { code: '1.0', title: 'Manifestations of Paramatma & Scriptures', subStrands: [
        ['1.1', 'Enlightened Beings & Sacred Texts', 'Teachings of the Vedas, Bhagavad Gita, and Guru Granth Sahib']
      ]},
      { code: '2.0', title: 'Principles of Dharma & Worship', subStrands: [
        ['2.1', 'Dharma, Karma & Yoga Practices', 'Righteous duty, selfless action, and pranayama/asana basics']
      ]},
      { code: '3.0', title: 'Saddachaar & Utsav', subStrands: [
        ['3.1', 'Moral Conduct, Seva & Cultural Festivals', 'Practising Ahimsa, Satya, and community service']
      ]}
    ],
    ARAB: makeJsLanguageStrands(7, 'Arabic'),
    FRE: makeJsLanguageStrands(7, 'French'),
    GER: makeJsLanguageStrands(7, 'German'),
    INDIG: makeJsLanguageStrands(7, 'Indigenous Language'),
    MAND: makeJsLanguageStrands(7, 'Mandarin')
  },
  'grade-8': {
    MATH: [
      { code: '1.0', title: 'Numbers', subStrands: [
        ['1.1', 'Integers', 'Operations on integers and combined operations'],
        ['1.2', 'Fractions & Decimals', 'Combined operations on fractions, decimals, and standard form'],
        ['1.3', 'Squares and Square Roots', 'Squares and square roots from tables and calculators'],
        ['1.4', 'Rates, Ratio, Proportions and Percentages', 'Compound proportions, percentage increase/decrease']
      ]},
      { code: '2.0', title: 'Algebra', subStrands: [
        ['2.1', 'Algebraic Expressions', 'Factorisation and simplification of algebraic fractions'],
        ['2.2', 'Linear Equations', 'Forming and solving simultaneous linear equations in two unknowns'],
        ['2.3', 'Linear Inequalities', 'Compound linear inequalities and graphical representation']
      ]},
      { code: '3.0', title: 'Measurements', subStrands: [
        ['3.1', 'Circles', 'Circumference, arc length, and area of circles and sectors'],
        ['3.2', 'Surface Area and Volume of Solids', 'Prisms, cylinders, and composite 3D solids'],
        ['3.3', 'Money (Commercial Arithmetic)', 'Discounts, commissions, simple and compound interest basics']
      ]},
      { code: '4.0', title: 'Geometry', subStrands: [
        ['4.1', 'Geometrical Constructions', 'Constructing polygons, bisectors, and scale drawings'],
        ['4.2', 'Coordinates and Graphs', 'Cartesian plane and plotting linear graphs']
      ]},
      { code: '5.0', title: 'Data Handling and Probability', subStrands: [
        ['5.1', 'Data Presentation & Interpretation', 'Grouped data, bar/line graphs, and pie charts'],
        ['5.2', 'Probability', 'Experimental probability and simple probability events']
      ]}
    ],
    ENG: makeJsLanguageStrands(8, 'English'),
    KIS: [
      { code: '1.0', title: 'Kusikiliza na Kuzungumza', subStrands: [
        ['1.1', 'Mjadala, Hotuba na Mahojiano', 'Kujieleza kwa mantiki na kusikiliza kwa uchambuzi'],
        ['1.2', 'Fasihi Simulizi (Semi na Ushairi)', 'Methali, nahau, na mashairi ya arudhi']
      ]},
      { code: '2.0', title: 'Kusoma', subStrands: [
        ['2.1', 'Ufahamu na Ufupisho wa Habari', 'Kuchambua hoja kuu na msimamo wa mwandishi'],
        ['2.2', 'Tamthilia na Hadithi Fupi', 'Muundo, dhamira, na wahusika']
      ]},
      { code: '3.0', title: 'Kuandika', subStrands: [
        ['3.1', 'Uandishi wa Kiutendaji', 'Ripoti, barua ya maombi, na tangazo'],
        ['3.2', 'Insha za Hoja na Masimulizi', 'Kupanga aya na kutumia tamathali za usemi']
      ]},
      { code: '4.0', title: 'Sarufi', subStrands: [
        ['4.1', 'Ngeli, Viambishi na Mnyambuliko wa Vitenzi', 'Kauli za vitenzi (kutenda, kutendwa, kutendea)'],
        ['4.2', 'Sentensi Ambatanishi na Changamano', 'Viunganishi na uchanganuzi wa sentensi']
      ]}
    ],
    INT_SCI: [
      { code: '1.0', title: 'Mixtures, Elements and Compounds', subStrands: [
        ['1.1', 'Elements, Compounds & Chemical Symbols', 'Common elements, symbols, and word equations'],
        ['1.2', 'Physical and Chemical Changes', 'Kinetic theory of matter, heating/cooling curves, and fire triangle']
      ]},
      { code: '2.0', title: 'Living Things and Their Environment', subStrands: [
        ['2.1', 'The Cell & Movement of Materials', 'Light microscope, plant/animal cells, diffusion, and osmosis'],
        ['2.2', 'Human Menstrual Cycle & Reproduction', 'Fertilization, implantation, and STI prevention']
      ]},
      { code: '3.0', title: 'Force and Energy', subStrands: [
        ['3.1', 'Transformation of Energy', 'Renewable/non-renewable energy and simple energy conversions'],
        ['3.2', 'Pressure', 'Pressure in solids and liquids and everyday applications']
      ]}
    ],
    SOC: [
      { code: '1.0', title: 'Social Studies & Personal Development', subStrands: [
        ['1.1', 'Self-Improvement & Healthy Self-Esteem', 'Emotional intelligence and resilience']
      ]},
      { code: '2.0', title: 'People and Relationships', subStrands: [
        ['2.1', 'Scientific Theory of Human Origin & Early Civilisations', 'Swahili civilisation along the East African coast'],
        ['2.2', 'Trans-Saharan & Indian Ocean Trade', 'Economic links, population growth, and socio-cultural diversity']
      ]},
      { code: '3.0', title: 'Natural and Historic Built Environments', subStrands: [
        ['3.1', 'Map Reading, Scale & Weather Instruments', 'Topographical maps, relief representation, and climate change'],
        ['3.2', 'Vegetation Zones of Africa', 'Equatorial, savannah, desert, and montane vegetation']
      ]},
      { code: '4.0', title: 'Political Developments and Governance', subStrands: [
        ['4.1', 'Constitution Making, Human Rights & Citizenship', 'Children’s rights, peaceful conflict resolution, and global citizenship']
      ]}
    ],
    AGRI: [
      { code: '1.0', title: 'Conservation of Resources', subStrands: [
        ['1.1', 'Soil Conservation Measures & Water Harvesting', 'Strip cropping, grassed waterways, and farm ponds'],
        ['1.2', 'Kitchen & Backyard Gardening', 'Establishing sustainable household food gardens']
      ]},
      { code: '2.0', title: 'Food Production Processes', subStrands: [
        ['2.1', 'Poultry Rearing & Crop Pest/Disease Control', 'Poultry fold management and integrated pest management'],
        ['2.2', 'Preserving Animal Products & Balanced Meals', 'Milk/meat preservation and meal planning for adolescents']
      ]},
      { code: '3.0', title: 'Hygiene Practices & Production Techniques', subStrands: [
        ['3.1', 'Cleaning the Kitchen & Constructing Seams', 'Plain/open seams and innovative value addition']
      ]}
    ],
    PRE_TECH: [
      { code: '1.0', title: 'Foundations of Pre-Technical Studies', subStrands: [
        ['1.1', 'Fire & Data Safety in the Work Environment', 'Firefighting methods, malware protection, and safe digital habits']
      ]},
      { code: '2.0', title: 'Communication & Technical Drawing', subStrands: [
        ['2.1', 'Plane Geometry & Dimensioning', 'Scale drawing, tangents, and orthographic sketching'],
        ['2.2', 'Visual Programming Basics', 'Creating simple interactive programs and algorithms']
      ]},
      { code: '3.0', title: 'Materials, Tools & Production', subStrands: [
        ['3.1', 'Composite Materials & Cutting/Holding Tools', 'Plywood, concrete, fibreglass, and workshop holding tools'],
        ['3.2', 'Production Unit, Marketing & Bookkeeping', 'Consumer protection, distribution channels, and simple cashbooks']
      ]}
    ],
    CAS: [
      { code: '1.0', title: 'Foundations of Creative Arts and Sports', subStrands: [
        ['1.1', 'Roles & Elements of Creative Arts and Sports', 'Design principles, rhythm, and physical fitness components']
      ]},
      { code: '2.0', title: 'Creating and Performing', subStrands: [
        ['2.1', 'Visual Arts (Fabric Decoration, Sculpture & Graphic Design)', 'Tie-and-dye, batik, and poster design'],
        ['2.2', 'Music & Dance (Composing Rhythms, Folk Dances & Playwriting)', 'Verse/chorus creation and Kenyan cultural dances'],
        ['2.3', 'Sports (Middle-Distance, Netball, Volleyball & Swimming)', 'Game tactics, officiating rules, and safety']
      ]},
      { code: '3.0', title: 'Appreciation in Creative Arts and Sports', subStrands: [
        ['3.1', 'Analysis of Kenyan Arts & Sports Events', 'Evaluating artistic quality and sports ethics']
      ]}
    ],
    CRE: [
      { code: '1.0', title: 'Creation & The Fall of Humankind', subStrands: [
        ['1.1', 'Origin and Consequences of Sin & God’s Plan of Redemption', 'Genesis 3 and God’s covenant with Abraham']
      ]},
      { code: '2.0', title: 'The Bible & Leadership in Israel', subStrands: [
        ['2.1', 'Leadership of Kings Saul and David', 'Faithfulness, repentance, and responsible leadership']
      ]},
      { code: '3.0', title: 'Miracles & Teachings of Jesus Christ', subStrands: [
        ['3.1', 'Healing Miracles, Parables & Sermon on the Mount', 'Compassion, faith, and kingdom values']
      ]},
      { code: '4.0', title: 'The Early Church & Christian Living Today', subStrands: [
        ['4.1', 'The Day of Pentecost & Work of the Holy Spirit', 'Gifts of the Spirit and Christian unity'],
        ['4.2', 'Sacredness of Life, Bullying & Responsible Leisure', 'Overcoming peer pressure and gambling/substance abuse']
      ]}
    ],
    IRE: [
      { code: '1.0', title: 'Qur’an', subStrands: [
        ['1.1', 'Selected Surahs (Al-Luqman) & Modes of Preservation', 'Wisdom of Luqman and compilation of the Qur’an']
      ]},
      { code: '2.0', title: 'Hadith & Pillars of Iman', subStrands: [
        ['2.1', 'Hadith on Accountability & Belief in Revealed Scriptures and Prophets', 'Ulul-Azm prophets and guidance']
      ]},
      { code: '3.0', title: 'Devotional Acts (Fiqh)', subStrands: [
        ['3.1', 'Saum (Fasting) & Hajj Basics', 'Types of fasting, exemptions, and spiritual discipline']
      ]},
      { code: '4.0', title: 'Akhlaq, Muamalat & Islamic History', subStrands: [
        ['4.1', 'Commanding Good, Forbidding Evil & Trade Ethics', 'Honesty in trade, avoiding riba, and social justice'],
        ['4.2', 'Rightly Guided Caliphs (Abu Bakr & Umar)', 'Administration and leadership lessons']
      ]}
    ],
    HRE: [
      { code: '1.0', title: 'Manifestations of Paramatma & Scriptures', subStrands: [
        ['1.1', 'Avatars, Saints & Philosophical Teachings', 'Key lessons from Hindu, Jain, Buddhist, and Sikh traditions']
      ]},
      { code: '2.0', title: 'Principles of Dharma & Worship', subStrands: [
        ['2.1', 'Four Ashramas, Purusharthas & Meditation', 'Balanced living and mindfulness practices']
      ]},
      { code: '3.0', title: 'Saddachaar & Utsav', subStrands: [
        ['3.1', 'Ethical Decision-Making & Environmental Stewardship', 'Community harmony and festival significance']
      ]}
    ],
    ARAB: makeJsLanguageStrands(8, 'Arabic'),
    FRE: makeJsLanguageStrands(8, 'French'),
    GER: makeJsLanguageStrands(8, 'German'),
    INDIG: makeJsLanguageStrands(8, 'Indigenous Language'),
    MAND: makeJsLanguageStrands(8, 'Mandarin')
  },
  'grade-9': {
    MATH: [
      { code: '1.0', title: 'Numbers', subStrands: [
        ['1.1', 'Integers & Cubes/Cube Roots', 'Cubes, cube roots, and real-life numerical applications'],
        ['1.2', 'Indices and Logarithms', 'Laws of indices and common logarithms basics'],
        ['1.3', 'Compound Proportions and Rates of Work', 'Proportional parts, mixtures, and work-rate problems']
      ]},
      { code: '2.0', title: 'Algebra', subStrands: [
        ['2.1', 'Matrices', 'Order of matrices, addition, subtraction, and scalar multiplication'],
        ['2.2', 'Equations of Straight Lines', 'Gradient, y-intercept, and parallel/perpendicular lines'],
        ['2.3', 'Linear Inequalities & Graphical Solutions', 'Solving systems of linear inequalities graphically']
      ]},
      { code: '3.0', title: 'Measurements', subStrands: [
        ['3.1', 'Area & Volume of Composite Solids', 'Cones, pyramids, spheres, and frustums'],
        ['3.2', 'Mass, Volume, Weight and Density', 'Density calculations and unit conversions'],
        ['3.3', 'Time, Distance, Speed & Money', 'Travel graphs, hire purchase, and foreign exchange']
      ]},
      { code: '4.0', title: 'Geometry', subStrands: [
        ['4.1', 'Coordinates, Similarity and Enlargement', 'Scale factor, similar triangles, and linear/area ratios'],
        ['4.2', 'Trigonometry', 'Sine, cosine, and tangent of acute angles in right triangles']
      ]},
      { code: '5.0', title: 'Data Handling and Probability', subStrands: [
        ['5.1', 'Measures of Central Tendency (Grouped Data)', 'Mean, median, and modal class of grouped data'],
        ['5.2', 'Probability', 'Combined events, tree diagrams, and mutually exclusive events']
      ]}
    ],
    ENG: makeJsLanguageStrands(9, 'English'),
    KIS: [
      { code: '1.0', title: 'Kusikiliza na Kuzungumza', subStrands: [
        ['1.1', 'Mjadala Rasmi na Hotuba za Kitaifa', 'Ushawishi, kusikiliza kwa tathmini, na adabu'],
        ['1.2', 'Fasihi Simulizi (Maigizo na Ushairi)', 'Uchambuzi wa nyimbo na ngonjera']
      ]},
      { code: '2.0', title: 'Kusoma', subStrands: [
        ['2.1', 'Ufahamu wa Kina na Ufupisho', 'Kuchambua matini za kisayansi, kijamii, na kiuchumi'],
        ['2.2', 'Uhakiki wa Fasihi Andishi', 'Riwaya, tamthilia, hadithi fupi, na ushairi']
      ]},
      { code: '3.0', title: 'Kuandika', subStrands: [
        ['3.1', 'Uandishi wa Kiutendaji', 'Wasifu (CV), kumbukumbu za mkutano, na hotuba'],
        ['3.2', 'Insha za Methali na Hoja', 'Uandishi wa kina kwa mtiririko bora']
      ]},
      { code: '4.0', title: 'Sarufi', subStrands: [
        ['4.1', 'Uundaji wa Maneno na Viambishi', 'Unyambuaji na matumizi ya ngeli zote'],
        ['4.2', 'Uchanganuzi wa Sentensi na Usemi Halisi/Taarifa', 'Kubadilisha usemi halisi kuwa usemi wa taarifa']
      ]}
    ],
    INT_SCI: [
      { code: '1.0', title: 'Mixtures, Elements and Compounds', subStrands: [
        ['1.1', 'Structure of the Atom & Metals/Alloys', 'Atomic number, mass number, electron arrangement, and rusting'],
        ['1.2', 'Water Hardness', 'Temporary and permanent hardness and softening methods']
      ]},
      { code: '2.0', title: 'Living Things and Their Environment', subStrands: [
        ['2.1', 'Nutrition in Plants & Animals', 'Photosynthesis, human digestive system, and dental care'],
        ['2.2', 'Reproduction in Plants & Interdependence of Life', 'Pollination, food chains/webs, and ecosystem conservation']
      ]},
      { code: '3.0', title: 'Force and Energy', subStrands: [
        ['3.1', 'Curved Mirrors & Waves', 'Concave/convex mirrors, sound waves, and everyday applications']
      ]}
    ],
    SOC: [
      { code: '1.0', title: 'Social Studies & Career Pathways', subStrands: [
        ['1.1', 'Senior School Career Pathways & Pre-Career Support', 'Exploring STEM, Social Sciences, and Arts & Sports pathways']
      ]},
      { code: '2.0', title: 'People and Relationships', subStrands: [
        ['2.1', 'Socio-Economic Practices of Early Humans & Indigenous Knowledge', 'African indigenous governance, medicine, and conservation'],
        ['2.2', 'Poverty Reduction & Population Structure', 'Demographic pyramids in Kenya and Germany/Africa']
      ]},
      { code: '3.0', title: 'Natural and Historic Built Environments', subStrands: [
        ['3.1', 'Topographical Maps & Internal Land-Forming Processes', 'Faulting, folding, volcanicity, and Rift Valley formation'],
        ['3.2', 'Multi-Purpose River Projects in Africa', 'Tana River, Aswan High Dam, and sustainable management']
      ]},
      { code: '4.0', title: 'Political Developments and Governance', subStrands: [
        ['4.1', 'The Constitution of Kenya, Arms of Government & Regional Integration', 'EAC, COMESA, AU, and peaceful civic participation']
      ]}
    ],
    AGRI: [
      { code: '1.0', title: 'Conservation of Resources', subStrands: [
        ['1.1', 'Conserving Animal Feed (Hay & Silage)', 'Forage conservation for dry-season livestock feeding'],
        ['1.2', 'Integrated Farming & Organic Gardening', 'Combining crops, livestock, and composting sustainably']
      ]},
      { code: '2.0', title: 'Food Production Processes', subStrands: [
        ['2.1', 'Organic Crop Management & Livestock Health', 'Bio-pesticides, disease prevention, and clean milk production'],
        ['2.2', 'Meal Presentation & Food Preservation', 'Hygienic table service and value-added food products']
      ]},
      { code: '3.0', title: 'Hygiene Practices & Production Techniques', subStrands: [
        ['3.1', 'Cleaning Waste Disposal Facilities & Disinfecting', 'Household sanitation and innovative agricultural projects']
      ]}
    ],
    PRE_TECH: [
      { code: '1.0', title: 'Foundations of Pre-Technical Studies', subStrands: [
        ['1.1', 'Safety on Raised Platforms & Handling Hazardous Substances', 'Workplace safety standards and personal protective equipment']
      ]},
      { code: '2.0', title: 'Communication & Technical Drawing', subStrands: [
        ['2.1', 'Oblique & Orthographic Projection', 'First-angle projection and sectional drawing basics'],
        ['2.2', 'Visual Programming & Digital Problem Solving', 'Designing structured visual applications']
      ]},
      { code: '3.0', title: 'Materials, Tools & Entrepreneurship', subStrands: [
        ['3.1', 'Wood, Ceramics & Holding/Driving Workshop Tools', 'Timber seasoning, ceramic uses, and precision tool care'],
        ['3.2', 'Financial Services, Taxation & Business Plans', 'Mobile banking, KRA basics, and preparing a simple business plan']
      ]}
    ],
    CAS: [
      { code: '1.0', title: 'Foundations of Creative Arts and Sports', subStrands: [
        ['1.1', 'Careers & Senior School Arts and Sports Pathways', 'Portfolio development and sports science fundamentals']
      ]},
      { code: '2.0', title: 'Creating and Performing', subStrands: [
        ['2.1', 'Visual Arts (Painting, Printmaking & 3D Sculpture)', 'Mixed-media compositions and exhibition curation'],
        ['2.2', 'Music & Theatre (Harmony, Kenyan Folk Music & Stagecraft)', 'Choral performance, play production, and choreography'],
        ['2.3', 'Sports (Triple Jump, Basketball, Rugby/Football & Aquatics)', 'Advanced skills, training plans, and refereeing']
      ]},
      { code: '3.0', title: 'Appreciation in Creative Arts and Sports', subStrands: [
        ['3.1', 'Critical Analysis & Cultural Preservation', 'Evaluating Kenyan arts, media, and sportsmanship']
      ]}
    ],
    // CRE in Grade 9 is explicitly flagged MISSING_FROM_KICD_G9_PORTAL, so we keep it UNVERIFIED placeholder!
    IRE: [
      { code: '1.0', title: 'Qur’an', subStrands: [
        ['1.1', 'Selected Surahs (Al-Hujurat) & Preservation', 'Social etiquette, brotherhood, and verifying news']
      ]},
      { code: '2.0', title: 'Hadith & Pillars of Iman', subStrands: [
        ['2.1', 'Hadith on Unity, Respect & Belief in Qadar and Last Day', 'Responsibility and accountability']
      ]},
      { code: '3.0', title: 'Devotional Acts (Fiqh)', subStrands: [
        ['3.1', 'Hajj, Umrah & Islamic Jurisprudence Sources', 'Qur’an, Sunnah, Ijma, and Qiyas']
      ]},
      { code: '4.0', title: 'Akhlaq, Muamalat & Islamic History', subStrands: [
        ['4.1', 'Marriage, Inheritance Basics & Human Rights in Islam', 'Family stability and lawful business'],
        ['4.2', 'Spread of Islam in East Africa', 'Coastal city-states and cultural contributions']
      ]}
    ],
    HRE: [
      { code: '1.0', title: 'Manifestations of Paramatma & Scriptures', subStrands: [
        ['1.1', 'Comparative Sacred Teachings & Spiritual Leaders', 'Universal brotherhood and scriptural wisdom']
      ]},
      { code: '2.0', title: 'Principles of Dharma & Yoga', subStrands: [
        ['2.1', 'Ashtanga Yoga, Ethical Living & Worship', 'Yamas, Niyamas, and holistic wellbeing']
      ]},
      { code: '3.0', title: 'Saddachaar & Global Citizenship', subStrands: [
        ['3.1', 'Seva, Interfaith Harmony & Senior School Pathways', 'Responsible citizenship in Kenya']
      ]}
    ],
    // ARAB in Grade 9 is explicitly flagged FAILED_HTTP_404 — keep UNVERIFIED placeholder!
    FRE: makeJsLanguageStrands(9, 'French'),
    GER: makeJsLanguageStrands(9, 'German'),
    INDIG: makeJsLanguageStrands(9, 'Indigenous Language'),
    MAND: makeJsLanguageStrands(9, 'Mandarin')
  }
};

const output = {
  schemaVersion: '1.0',
  sourcePolicy: 'OER_SCOPE_ONLY — structured KICD-aligned strand/sub-strand scope blueprints awaiting official KICD PDF wording verification. NEVER marked KICD_VERIFIED.',
  grades: {
    'grade-1': Object.fromEntries(Object.entries(LOWER_PRIMARY_BASE).map(([k, v]) => [k, v['grade-1']])),
    'grade-2': Object.fromEntries(Object.entries(LOWER_PRIMARY_BASE).map(([k, v]) => [k, v['grade-2']])),
    'grade-7': JUNIOR_SCHOOL['grade-7'],
    'grade-8': JUNIOR_SCHOOL['grade-8'],
    'grade-9': JUNIOR_SCHOOL['grade-9']
  }
};

fs.writeFileSync(OUT_PATH, JSON.stringify(output, null, 2) + '\n', 'utf-8');

let strandCount = 0;
let subStrandCount = 0;
for (const [g, areas] of Object.entries(output.grades)) {
  const laCount = Object.keys(areas).length;
  let gStrands = 0;
  let gSub = 0;
  for (const strands of Object.values(areas)) {
    gStrands += strands.length;
    for (const s of strands) gSub += s.subStrands.length;
  }
  strandCount += gStrands;
  subStrandCount += gSub;
  console.log(`${g}: ${laCount} learning areas, ${gStrands} strands, ${gSub} sub-strands`);
}
console.log(`TOTAL blueprints generated: ${strandCount} strands, ${subStrandCount} sub-strands -> ${OUT_PATH}`);
