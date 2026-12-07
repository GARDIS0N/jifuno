#!/usr/bin/env python3
"""
Build OER_SCOPE_ONLY core curriculum scope for Grades 1, 2, 7, 8, and 9.

- Explicitly tagged OER_SCOPE_ONLY (verification_status = 'UNVERIFIED', content_status = 'DRAFT').
- Covers core subjects only:
  - Grades 1 & 2: MATH, ENG, KIS, ENV, CAS
  - Grades 7, 8 & 9: MATH, ENG, KIS, INT_SCI, SOC, AGRI, PRE_TECH, CAS
- Preserves existing Grade 7 Mathematics Numbers strand (4 sub-strands, 16 outcomes).
- Emits:
  - docs/curriculum/scope/oer_core_scope_grades_1_2_7_8_9.json
  - docs/curriculum/scope/oer_core_scope_grades_1_2_7_8_9.sql (STAGING ONLY, idempotent)
"""

from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
SCOPE_DIR = ROOT / "docs" / "curriculum" / "scope"
OUT_JSON = SCOPE_DIR / "oer_core_scope_grades_1_2_7_8_9.json"
OUT_SQL = SCOPE_DIR / "oer_core_scope_grades_1_2_7_8_9.sql"

LA_META: dict[str, dict[str, Any]] = {
    "MATH": {"slug": "math", "name_lp": "Mathematical Activities", "name_js": "Mathematics", "name_sw": "Hisabati", "icon_key": "calculator"},
    "ENG": {"slug": "english", "name_lp": "English", "name_js": "English", "name_sw": "Kiingereza", "icon_key": "book-open"},
    "KIS": {"slug": "kiswahili", "name_lp": "Kiswahili", "name_js": "Kiswahili", "name_sw": "Kiswahili", "icon_key": "book-open"},
    "ENV": {"slug": "env", "name_lp": "Environmental Activities", "name_js": "Environmental Activities", "name_sw": "Mazingira", "icon_key": "globe"},
    "CAS": {"slug": "creative", "name_lp": "Creative Activities", "name_js": "Creative Arts and Sports", "name_sw": "Sanaa na Michezo", "icon_key": "palette"},
    "INT_SCI": {"slug": "int-sci", "name_lp": "Integrated Science", "name_js": "Integrated Science", "name_sw": "Sayansi Jumuishi", "icon_key": "microscope"},
    "SOC": {"slug": "social", "name_lp": "Social Studies", "name_js": "Social Studies", "name_sw": "Masomo ya Kijamii", "icon_key": "compass"},
    "AGRI": {"slug": "agri", "name_lp": "Agriculture", "name_js": "Agriculture", "name_sw": "Kilimo", "icon_key": "sprout"},
    "PRE_TECH": {"slug": "pre-tech", "name_lp": "Pre-Technical Studies", "name_js": "Pre-Technical Studies", "name_sw": "Masomo ya Kiufundi", "icon_key": "wrench"},
}

OER_SOURCE_BY_SUBJECT: dict[str, str] = {
    "MATH": "OER_SCOPE_ONLY | OpenStax / Siyavula / Wikibooks Mathematics OER (CC-BY / CC-BY-SA) — PENDING_KICD_PDF",
    "ENG": "OER_SCOPE_ONLY | African Storybook / Wikibooks English Grammar OER (CC-BY / CC-BY-SA) — PENDING_KICD_PDF",
    "KIS": "OER_SCOPE_ONLY | African Storybook Kiswahili / Wikibooks Kiswahili OER (CC-BY / CC-BY-SA) — PENDING_KICD_PDF",
    "ENV": "OER_SCOPE_ONLY | CK-12 Elementary Science / OER Commons Environmental Studies (CC-BY-NC / CC-BY) — PENDING_KICD_PDF",
    "CAS": "OER_SCOPE_ONLY | OER Commons Creative Arts, Music & Physical Education (CC-BY) — PENDING_KICD_PDF",
    "INT_SCI": "OER_SCOPE_ONLY | Siyavula Natural Sciences / OpenStax Science OER (CC-BY-3.0 / CC-BY-4.0) — PENDING_KICD_PDF",
    "SOC": "OER_SCOPE_ONLY | OpenStax / Wikibooks East African Geography, History & Civics OER (CC-BY-SA) — PENDING_KICD_PDF",
    "AGRI": "OER_SCOPE_ONLY | FAO Open Knowledge / OER Commons Sustainable Agriculture (CC-BY-NC-SA / CC-BY) — PENDING_KICD_PDF",
    "PRE_TECH": "OER_SCOPE_ONLY | Siyavula Technology / Wikibooks Technical Drawing & ICT OER (CC-BY / CC-BY-SA) — PENDING_KICD_PDF",
}

# Structure: grade_num -> subject_code -> list of (strand_slug, strand_title, [(ss_title, [3 outcomes])])
CURRICULUM_SPEC: dict[int, dict[str, list[tuple[str, str, list[tuple[str, list[str]]]]]]] = {
    1: {
        "MATH": [
            ("numbers", "Numbers", [
                ("Counting and Number Recognition (1 to 100)", [
                    "Count concrete objects and read whole numbers from 1 to 100",
                    "Identify place value of tens and ones in two-digit numbers",
                    "Compare and order whole numbers up to 100 in daily Kenyan contexts",
                ]),
                ("Addition and Subtraction Within 100", [
                    "Add two whole numbers with sums up to 100 without and with regrouping",
                    "Subtract whole numbers within 100 in everyday story problems",
                    "Solve simple missing-number addition and subtraction sentences",
                ]),
            ]),
            ("measurement", "Measurement", [
                ("Length, Mass and Capacity Comparisons", [
                    "Compare length, mass, and capacity using non-standard units",
                    "Identify heavier/lighter, longer/shorter, and holds more/less",
                    "Solve practical home and classroom measurement comparisons",
                ]),
                ("Kenyan Money and Telling Time", [
                    "Identify Kenyan coins and notes up to KES 100",
                    "Calculate simple totals and change using Kenyan shillings",
                    "Relate daily activities to morning, afternoon, evening, and days of the week",
                ]),
            ]),
            ("geometry", "Geometry", [
                ("Basic 2D Shapes in Our Environment", [
                    "Identify circles, triangles, squares, and rectangles in everyday objects",
                    "Count sides and corners of basic flat shapes",
                    "Sort objects by shape and size in the classroom and home",
                ]),
                ("Lines and Simple Patterns", [
                    "Distinguish straight lines from curved lines",
                    "Continue simple repeating shape and number patterns",
                    "Create repeating patterns using local objects like beads and seeds",
                ]),
            ]),
        ],
        "ENG": [
            ("listening-speaking", "Listening and Speaking", [
                ("Greetings, Polite Requests and Everyday Vocabulary", [
                    "Use appropriate greetings for different times of day",
                    "Respond politely using please, thank you, sorry, and excuse me",
                    "Name common family, school, and market objects in English",
                ]),
                ("Phonics, Letter Sounds and Rhyming Words", [
                    "Identify initial and final consonant sounds in simple words",
                    "Match short vowel sounds to familiar three-letter CVC words",
                    "Recognise simple rhyming word pairs",
                ]),
            ]),
            ("reading", "Reading Comprehension", [
                ("Reading Short Sentences and Picture Stories", [
                    "Read short simple sentences about home and school life",
                    "Identify main characters and actions in a short story",
                    "Match simple sentences to their meaning",
                ]),
                ("Sight Words and Naming Words", [
                    "Recognise high-frequency Grade 1 sight words in context",
                    "Identify naming words (nouns) for people, animals, and places",
                    "Match singular and plural forms of familiar everyday nouns",
                ]),
            ]),
            ("grammar-writing", "Language Use and Writing", [
                ("Action Words and Simple Present Sentences", [
                    "Identify simple action words (verbs) in short sentences",
                    "Use is, am, and are correctly in basic sentences",
                    "Complete short sentences with the correct doing word",
                ]),
                ("Capital Letters, Full Stops and Sentence Order", [
                    "Use capital letters at the start of sentences and for names",
                    "End telling sentences with a full stop and questions with a question mark",
                    "Arrange jumbled words into a meaningful simple sentence",
                ]),
            ]),
        ],
        "KIS": [
            ("kusikiliza-kuzungumza", "Kusikiliza na Kuzungumza", [
                ("Maamkizi, Adabu na Msamiati wa Nyumbani", [
                    "Kutumia maamkizi sahihi kama Shikamoo, Habari, na Hujambo",
                    "Kutumia maneno ya adabu kama tafadhali, asante, na samahani",
                    "Kutaja majina ya watu wa familia na vitu vya nyumbani",
                ]),
                ("Sauti za Herufi na Silabi Rahisi", [
                    "Kutambua vokali a, e, i, o, u katika maneno rahisi",
                    "Kuunganisha silabi kuunda maneno ya kawaida ya Kiswahili",
                    "Kutofautisha sauti za mwanzo katika maneno ya kila siku",
                ]),
            ]),
            ("kusoma", "Kusoma", [
                ("Kusoma Maneno na Sentensi Fupi", [
                    "Kusoma sentensi fupi kuhusu shule na nyumbani",
                    "Kujibu maswali rahisi kutokana na hadithi fupi",
                    "Kuhusisha neno la Kiswahili na maana yake sahihi",
                ]),
                ("Majina ya Vitu, Wanyama na Rangi", [
                    "Kutaja wanyama wa nyumbani na porini kwa Kiswahili",
                    "Kutambua rangi za kawaida na sehemu za mwili",
                    "Kutumia umoja na wingi wa maneno rahisi kama mti/miti",
                ]),
            ]),
            ("sarufi-kuandika", "Sarufi na Kuandika", [
                ("Umoja na Wingi wa Majina Rahisi", [
                    "Kubadilisha majina rahisi kutoka umoja hadi wingi (ngeli ya A-WA, KI-VI)",
                    "Kutumia viwakilishi nafsi mimi, wewe, yeye katika sentensi fupi",
                    "Kukamilisha sentensi rahisi kwa neno sahihi",
                ]),
                ("Vitenzi Rahisi na Mpangilio wa Sentensi", [
                    "Kutambua vitendo vya kila siku (kula, kusoma, kucheza, kulala)",
                    "Kupanga maneno machache kuunda sentensi yenye maana",
                    "Kutumia herufi kubwa mwanzoni mwa sentensi na nukta mwishoni",
                ]),
            ]),
        ],
        "ENV": [
            ("social-environment", "Social Environment", [
                ("My Family, Home and School Safety", [
                    "Identify roles of family members at home",
                    "Follow basic safety rules at home, school, and along roads",
                    "Identify safe and unsafe objects in the immediate environment",
                ]),
                ("Personal Hygiene and Healthy Habits", [
                    "Describe daily personal hygiene practices like handwashing and brushing teeth",
                    "Identify healthy local Kenyan foods that help the body grow",
                    "Explain why clean water and clean surroundings prevent illness",
                ]),
            ]),
            ("natural-environment", "Natural Environment", [
                ("Weather, Soil and Water Sources", [
                    "Identify sunny, rainy, windy, and cloudy weather conditions",
                    "Name local sources of water such as rivers, rain, boreholes, and taps",
                    "Describe simple uses of water and soil at home",
                ]),
                ("Plants and Animals Around Us", [
                    "Name common domestic and wild animals found in Kenya",
                    "Identify basic parts of a plant (roots, stem, leaves, flower)",
                    "Explain how to care for plants and domestic animals",
                ]),
            ]),
            ("resources-care", "Care for the Environment", [
                ("Keeping Our Surroundings Clean", [
                    "Explain proper ways of disposing of litter at home and school",
                    "Identify items that can be reused instead of thrown away",
                    "Describe how planting trees helps our community",
                ]),
                ("Using Water and Energy Wisely", [
                    "Identify ways to avoid wasting water at home and school",
                    "Name common sources of light and heat used at home",
                    "Practise simple energy-saving habits like switching off lights",
                ]),
            ]),
        ],
        "CAS": [
            ("visual-arts", "Creating and Executing Visual Arts", [
                ("Drawing, Colouring and Basic Lines", [
                    "Identify primary colours (red, blue, yellow) in artwork",
                    "Use straight, wavy, and zigzag lines in simple drawings",
                    "Choose safe locally available materials for drawing and colouring",
                ]),
                ("Paper Craft, Clay Modelling and Patterns", [
                    "Identify simple modelling materials like clay and plasticine",
                    "Describe basic paper folding and collage steps",
                    "Create repeating decorative patterns for mats and cards",
                ]),
            ]),
            ("music-rhythm", "Music and Rhythm", [
                ("Singing Games and Kenyan Folk Songs", [
                    "Identify common Kenyan singing games and lullabies",
                    "Distinguish fast and slow tempo and loud and soft sounds",
                    "Match simple classroom percussion instruments like shakers and drums",
                ]),
                ("Clapping Beats and Body Percussion", [
                    "Recognise steady beats in simple songs",
                    "Identify ways to make rhythm using hands, feet, and local shakers",
                    "Relate songs to occasions like celebrations and storytelling",
                ]),
            ]),
            ("movement-games", "Movement and Physical Play", [
                ("Locomotor Skills and Balance", [
                    "Identify basic movements: walking, running, hopping, and jumping",
                    "Explain why warming up before play keeps the body safe",
                    "Describe simple balance activities in open play spaces",
                ]),
                ("Team Play, Fair Rules and Safety", [
                    "Follow fair-play rules and taking turns in group games",
                    "Identify safe play areas away from roads and sharp objects",
                    "Describe how drinking water and rest help after active play",
                ]),
            ]),
        ],
    },
    2: {
        "MATH": [
            ("numbers", "Numbers", [
                ("Place Value and Numbers up to 1,000", [
                    "Read, write, and identify place value of hundreds, tens, and ones up to 1,000",
                    "Compare and order three-digit numbers in ascending and descending order",
                    "Skip-count in 2s, 5s, 10s, and 100s up to 1,000",
                ]),
                ("Addition, Subtraction, Early Multiplication and Division", [
                    "Add and subtract whole numbers up to 1,000 with regrouping",
                    "Multiply single-digit numbers using repeated addition (tables 2 to 10)",
                    "Divide small quantities into equal groups and halves/quarters",
                ]),
            ]),
            ("measurement", "Measurement", [
                ("Length (Metres), Mass (Kilograms) and Capacity (Litres)", [
                    "Measure and compare lengths in metres and centimetres",
                    "Compare masses in kilograms and capacities in litres",
                    "Solve one-step measurement word problems in Kenyan settings",
                ]),
                ("Kenyan Money (up to KES 1,000) and Clock Time", [
                    "Add prices and calculate change using Kenyan shillings up to KES 1,000",
                    "Read time to the hour and half-hour on a clock face",
                    "Identify months of the year and number of days in a week",
                ]),
            ]),
            ("geometry", "Geometry", [
                ("2D Shapes, Symmetry and Properties", [
                    "Identify triangles, squares, rectangles, circles, and ovals by properties",
                    "Recognise simple lines of symmetry in everyday shapes",
                    "Sort shapes by number of sides and corners",
                ]),
                ("3D Objects and Growing Patterns", [
                    "Identify cubes, cuboids, cylinders, cones, and spheres in daily objects",
                    "Extend growing number and shape patterns",
                    "Match 3D objects to the flat shapes on their faces",
                ]),
            ]),
        ],
        "ENG": [
            ("listening-speaking", "Listening and Speaking", [
                ("Polite Conversations, Directions and Occupations", [
                    "Use polite phrases in school, shop, and home dialogues",
                    "Give and follow simple two-step directions",
                    "Identify community helpers and their occupations in English",
                ]),
                ("Blends, Digraphs and Vocabulary Building", [
                    "Identify consonant blends (bl, cr, st, tr) and digraphs (ch, sh, th)",
                    "Match common words with their opposites (antonyms) and similar meanings",
                    "Use context clues to understand new Grade 2 words",
                ]),
            ]),
            ("reading", "Reading Comprehension", [
                ("Short Passages and Key Details", [
                    "Answer who, what, where, and when questions from a short story",
                    "Identify the sequence of events (beginning, middle, end)",
                    "Draw a simple conclusion from a short Kenyan story",
                ]),
                ("Compound Words and Plurals", [
                    "Form and understand common compound words (classroom, football, sunlight)",
                    "Apply regular plural rules (-s, -es) and common irregular plurals",
                    "Use articles a, an, and the accurately",
                ]),
            ]),
            ("grammar-writing", "Language Use and Writing", [
                ("Past Tense, Pronouns and Describing Words", [
                    "Use simple past tense of common regular and irregular verbs",
                    "Replace naming words with subject pronouns (he, she, it, they, we)",
                    "Use describing words (adjectives) to make sentences clearer",
                ]),
                ("Prepositions, Conjunctions and Punctuation", [
                    "Use place prepositions (in, on, under, behind, between) correctly",
                    "Join short sentences using and, but, or because",
                    "Apply capital letters, commas in lists, and end punctuation correctly",
                ]),
            ]),
        ],
        "KIS": [
            ("kusikiliza-kuzungumza", "Kusikiliza na Kuzungumza", [
                ("Mazungumzo ya Heshima, Shuleni na Sokoni", [
                    "Kutumia maamkizi na maagano yanayofaa nyakati tofauti",
                    "Kutumia lugha ya heshima katika mazungumzo ya sokoni na darasani",
                    "Kutaja kazi mbalimbali za watu katika jamii kwa Kiswahili",
                ]),
                ("Msamiati wa Mazingira, Afya na Usafiri", [
                    "Kutaja vyombo vya usafiri na alama za barabarani kwa Kiswahili",
                    "Kutumia msamiati wa usafi na lishe bora",
                    "Kutaja vinyume vya maneno ya kawaida (kubwa/ndogo, ndefu/fupi)",
                ]),
            ]),
            ("kusoma", "Kusoma na Ufahamu", [
                ("Ufahamu wa Hadithi Fupi", [
                    "Kusoma kifungu kifupi na kujibu maswali ya ufahamu",
                    "Kutambua wahusika na funzo kuu la hadithi fupi",
                    "Kupanga matukio ya hadithi kwa mtiririko sahihi",
                ]),
                ("Methali Rahisi na Vitendawili", [
                    "Kutegua vitendawili rahisi vya Kiswahili",
                    "Kuelewa maana ya methali fupi za kawaida",
                    "Kutambua majina ya miezi, siku za wiki na nambari kwa Kiswahili",
                ]),
            ]),
            ("sarufi-kuandika", "Sarufi na Kuandika", [
                ("Ngeli Rahisi na Umoja/Wingi", [
                    "Kutumia umoja na wingi katika ngeli za A-WA, KI-VI na M-MI",
                    "Kutumia vivumishi rahisi kuelezea vitu (nzuri, kubwa, mpya)",
                    "Kutumia vihusishi vya mahali (juu ya, chini ya, ndani ya)",
                ]),
                ("Nyakati Rahisi (Uliopita, Uliopo, Ujao)", [
                    "Kutambua viambishi vya nyakati -li-, -na-, -ta- katika vitenzi",
                    "Kubadilisha sentensi fupi kati ya wakati uliopo na uliopita",
                    "Kuandika sentensi sahihi zenye alama za uakifishi",
                ]),
            ]),
        ],
        "ENV": [
            ("social-environment", "Social Environment", [
                ("Our Community, Leadership and Cultural Diversity", [
                    "Identify community facilities such as hospitals, markets, schools, and chiefs' offices",
                    "Respect cultural diversity and shared community rules",
                    "Explain how neighbours cooperate to keep the community safe",
                ]),
                ("Nutrition, Hygiene and Disease Prevention", [
                    "Group local foods into energy-giving, body-building, and protective foods",
                    "Explain how boiling or treating water makes it safe to drink",
                    "Identify habits that prevent common illnesses like diarrhoea and malaria",
                ]),
            ]),
            ("natural-environment", "Natural Environment", [
                ("Weather Changes, Shadows and Sky Objects", [
                    "Describe how weather affects dressing and farming activities",
                    "Observe how shadows change position as the sun moves",
                    "Identify the sun, moon, and stars and day/night cycles",
                ]),
                ("Plants, Animals and Habitats", [
                    "Classify animals by where they live (land, water, air) and what they eat",
                    "Explain basic needs of plants (sunlight, water, soil, air)",
                    "Identify useful Kenyan crops and livestock",
                ]),
            ]),
            ("resources-care", "Environmental Conservation", [
                ("Soil Types and Waste Management", [
                    "Distinguish sandy, clay, and loam soil by feel and water retention",
                    "Sort waste into biodegradable and non-biodegradable items",
                    "Practise the 3Rs (Reduce, Reuse, Recycle) at school and home",
                ]),
                ("Road Safety and Fire Safety Basics", [
                    "Recognise pedestrian crossings and safe ways to cross a road",
                    "Identify fire hazards at home and safe emergency responses",
                    "Explain why protecting trees and rivers matters to everyone",
                ]),
            ]),
        ],
        "CAS": [
            ("visual-arts", "Visual Arts and Craft", [
                ("Primary and Secondary Colours", [
                    "Identify how mixing primary colours creates secondary colours (green, orange, purple)",
                    "Use texture and shading in simple nature drawings",
                    "Identify traditional Kenyan craft items like baskets and beadwork",
                ]),
                ("Weaving, Mosaic and Printmaking", [
                    "Describe basic paper or sisal weaving techniques",
                    "Create simple leaf or potato prints in repeating patterns",
                    "Explain how to use scissors and glue safely in art projects",
                ]),
            ]),
            ("music-rhythm", "Music and Performing Arts", [
                ("Kenyan Folk Songs, Instruments and Pitch", [
                    "Classify simple Kenyan instruments (drums, shakers, flutes, stringed)",
                    "Distinguish high and low pitch in simple melodies",
                    "Identify occasions for patriotic, lullaby, and work songs",
                ]),
                ("Rhythm Patterns and Storytelling Drama", [
                    "Recognise short and long beats in rhythm patterns",
                    "Use voice expression and gestures in short classroom skits",
                    "Explain the message of simple folk tales performed in groups",
                ]),
            ]),
            ("movement-games", "Physical Education and Sports", [
                ("Throwing, Catching and Agility", [
                    "Describe safe underarm throwing and two-hand catching techniques",
                    "Explain how dodging and agility games build coordination",
                    "Identify proper footwear and hydration for sports",
                ]),
                ("Teamwork, Sportsmanship and First Aid Basics", [
                    "Demonstrate good sportsmanship in winning and losing",
                    "Explain what to do if a classmate gets a minor scrape during play",
                    "Describe how regular exercise keeps the heart and muscles strong",
                ]),
            ]),
        ],
    },
    7: {
        # Note: MATH strand 1 (Numbers, 4 sub-strands) ALREADY EXISTS on staging with 120 questions!
        # Here we add strands 2..5 for Grade 7 Mathematics + all 7 other core subjects.
        "MATH": [
            ("algebra", "Algebra", [
                ("Algebraic Expressions and Simplification", [
                    "Form algebraic expressions from real-world Kenyan word statements",
                    "Simplify algebraic expressions by collecting like terms",
                    "Evaluate algebraic expressions by substituting whole numbers and integers",
                ]),
                ("Linear Equations and Simple Inequalities", [
                    "Solve one-step and two-step linear equations in one unknown",
                    "Form and solve linear equations from age, money, and perimeter word problems",
                    "Represent and solve simple linear inequalities on a number line",
                ]),
            ]),
            ("measurements", "Measurements", [
                ("Perimeter, Area and Pythagoras Theorem", [
                    "Calculate perimeter and area of rectangles, triangles, parallelograms, trapeziums, and circles",
                    "Apply the Pythagorean theorem to find unknown sides of right-angled triangles",
                    "Solve composite area and land-plot fencing problems in metres and hectares",
                ]),
                ("Volume, Surface Area, Speed and Temperature", [
                    "Calculate volume and capacity of cubes, cuboids, and cylinders in cm3 and litres",
                    "Compute average speed, distance, and time (including km/h to m/s conversion)",
                    "Convert temperatures between Celsius and Kelvin and solve rate problems",
                ]),
            ]),
            ("geometry", "Geometry", [
                ("Angles, Parallel Lines and Polygons", [
                    "Calculate missing angles on a straight line, at a point, and in intersecting lines",
                    "Determine corresponding, alternate, and co-interior angles on parallel lines",
                    "Compute interior and exterior angle sums of triangles and polygons",
                ]),
                ("Geometrical Constructions and Scale Drawing", [
                    "Identify properties of perpendicular bisectors and angle bisectors",
                    "Interpret and apply map scales to find actual distances in kilometres",
                    "Classify triangles and quadrilaterals by sides and angle properties",
                ]),
            ]),
            ("data-handling", "Data Handling and Probability", [
                ("Data Collection, Frequency Tables and Charts", [
                    "Organise raw data into frequency distribution tables",
                    "Interpret bar graphs, pie charts, and line graphs from Kenyan contexts",
                    "Calculate angles for sectors of a pie chart",
                ]),
                ("Measures of Central Tendency and Basic Probability", [
                    "Calculate the mean, median, and mode of ungrouped data sets",
                    "Find a missing data value given the mean of a set",
                    "Calculate theoretical probability of simple single events as fractions or percentages",
                ]),
            ]),
        ],
        "ENG": [
            ("grammar", "Grammar in Use", [
                ("Parts of Speech: Nouns, Pronouns, Verbs and Adjectives", [
                    "Distinguish concrete, abstract, collective, and proper nouns in context",
                    "Apply subject-verb agreement rules with singular, plural, and compound subjects",
                    "Use comparative and superlative adjectives accurately",
                ]),
                ("Tenses, Prepositions and Sentence Structure", [
                    "Use simple, continuous, and perfect tenses accurately in narratives",
                    "Distinguish simple, compound, and complex sentences with correct conjunctions",
                    "Convert sentences between active and passive voice",
                ]),
            ]),
            ("reading", "Reading and Comprehension", [
                ("Comprehension, Inference and Vocabulary in Context", [
                    "Identify main ideas, supporting details, and implied meanings in passages",
                    "Deduce meanings of unfamiliar words using context clues, prefixes, and suffixes",
                    "Distinguish facts from opinions in short informational texts",
                ]),
                ("Introduction to Oral Literature and Poetry", [
                    "Identify features of Kenyan oral narratives, proverbs, and riddles",
                    "Recognise poetic devices including simile, metaphor, personification, and rhyme",
                    "Identify the tone and theme of a short poem or narrative",
                ]),
            ]),
            ("writing-communication", "Writing and Functional Communication", [
                ("Punctuation, Direct Speech and Editing", [
                    "Punctuate direct speech accurately with quotation marks and commas",
                    "Use apostrophes for possession and contractions without confusion",
                    "Edit sentences for spelling, run-on errors, and clarity",
                ]),
                ("Friendly Letters, Notices and Paragraph Writing", [
                    "Identify the layout and register of friendly letters and school notices",
                    "Write clear topic sentences and coherent supporting details",
                    "Choose appropriate formal vs informal register for an audience",
                ]),
            ]),
        ],
        "KIS": [
            ("sarufi", "Sarufi na Matumizi ya Lugha", [
                ("Aina za Maneno na Ngeli za Nomino", [
                    "Kutambua aina za maneno: nomino, vitenzi, vivumishi, vielezi na viwakilishi",
                    "Kutumia upatanisho wa kisarufi katika ngeli za A-WA, U-I, LI-YA, KI-VI na I-ZI",
                    "Kubadilisha sentensi kutoka umoja hadi wingi kwa usahihi",
                ]),
                ("Nyakati, Hali na Kauli za Vitenzi", [
                    "Kutumia nyakati na hali (-li-, -na-, -ta-, -me-, -ki-) na ukanushaji wake",
                    "Kubadilisha vitenzi katika kauli ya kutenda, kutendwa na kutendea",
                    "Kutumia viunganishi na vihusishi kuunganisha sentensi",
                ]),
            ]),
            ("ufahamu-fasihi", "Ufahamu na Fasihi Simulizi", [
                ("Ufahamu wa Kifungu na Msamiati", [
                    "Kujibu maswali ya ufahamu kutokana na kifungu kifupi cha Kiswahili",
                    "Kutambua visawe (maneno yenye maana sawa) na vinyume katika muktadha",
                    "Kutoa muhtasari wa hoja kuu katika habari fupi",
                ]),
                ("Tanzu za Fasihi Simulizi: Methali, Nahau na Hadithi", [
                    "Kueleza maana na matumizi ya methali na nahau za Kiswahili",
                    "Kutofautisha hekaya, hurafa, na ngano za kihistoria",
                    "Kutambua sifa za mtambaji bora wa hadithi simulizi",
                ]),
            ]),
            ("uandishi", "Kuandika na Mawasiliano", [
                ("Barua ya Kirafiki na Insha ya Masimulizi", [
                    "Kutambua vipengele muhimu vya barua ya kirafiki (anwani, tarehe, salamu, hitimisho)",
                    "Kupanga aya zenye mtiririko mzuri katika insha ya masimulizi",
                    "Kutumia alama za uakifishi na tahajia sahihi",
                ]),
                ("Usemi Halisi na Usemi wa Taarifa", [
                    "Kutofautisha usemi halisi na usemi wa taarifa",
                    "Kubadilisha sentensi rahisi kutoka usemi halisi hadi usemi wa taarifa",
                    "Kutumia lugha rasmi na isiyo rasmi kulingana na muktadha",
                ]),
            ]),
        ],
        "INT_SCI": [
            ("scientific-investigation", "Scientific Investigation", [
                ("Laboratory Safety, Apparatus and SI Units", [
                    "Identify common laboratory apparatus and their uses",
                    "Apply laboratory safety rules and interpret hazard symbols",
                    "Use SI units for length, mass, time, temperature, and volume",
                ]),
                ("Mixtures, Elements and Separation Techniques", [
                    "Distinguish homogeneous and heterogeneous mixtures",
                    "Select appropriate separation methods (filtration, evaporation, distillation, chromatography, magnetism)",
                    "Explain how separation techniques apply to Kenyan industries like salt mining",
                ]),
            ]),
            ("living-things", "Living Things and Their Environment", [
                ("Human Reproductive and Excretory Systems", [
                    "Identify organs and functions of the human excretory system (kidneys, skin, lungs)",
                    "Describe healthy habits that support kidney and skin health",
                    "Identify basic biological changes during adolescence",
                ]),
                ("Acids, Bases and Indicators", [
                    "Classify common household substances as acidic, basic, or neutral",
                    "Interpret litmus and plant-extract indicator colour changes",
                    "Describe practical uses of neutralisation in agriculture and daily life",
                ]),
            ]),
            ("force-energy", "Force and Energy", [
                ("Static Electricity and Simple Electric Circuits", [
                    "Explain charging by friction and attraction/repulsion of charges",
                    "Identify components of a simple circuit (cell, switch, bulb, conductor, insulator)",
                    "Apply electrical safety rules at home and school",
                ]),
                ("Magnetism and Everyday Applications", [
                    "Distinguish magnetic and non-magnetic materials",
                    "State the law of magnetism (like poles repel, unlike poles attract)",
                    "Describe practical uses of magnets in speakers, compasses, and sorting",
                ]),
            ]),
        ],
        "SOC": [
            ("people-population", "People and Population", [
                ("Human Origin and Early Civilisations in Africa", [
                    "Explain why East Africa is called the cradle of humankind (Koobi Fora, Olorgesailie)",
                    "Describe key achievements of ancient African civilisations (Egypt, Kush, Great Zimbabwe)",
                    "Trace early Indian Ocean trade along the Kenyan coast",
                ]),
                ("Kenyan Diversity, Peace and Conflict Resolution", [
                    "Describe the major language groups in Kenya and how they interacted",
                    "Explain peaceful methods of resolving conflicts in schools and communities",
                    "Promote national unity and respect for cultural heritage",
                ]),
            ]),
            ("geography-environment", "Natural and Historic Built Environments", [
                ("Maps, Latitudes, Longitudes and Time Zones", [
                    "Read map elements including title, key, scale, and compass direction",
                    "Distinguish latitudes (Equator) and longitudes (Prime Meridian)",
                    "Calculate simple local time differences using longitude",
                ]),
                ("Weather, Climate and Physical Features of Africa", [
                    "Identify major physical features of Kenya and Africa (Rift Valley, Mt Kenya, Lake Victoria)",
                    "Match weather instruments to the elements they measure",
                    "Explain how altitude and latitude influence climate in Kenya",
                ]),
            ]),
            ("citizenship-governance", "Political Developments and Governance", [
                ("The Constitution of Kenya and Human Rights", [
                    "Explain the importance of the Constitution of Kenya (2010)",
                    "Identify fundamental human rights and children's rights",
                    "Describe responsibilities of a good Kenyan citizen",
                ]),
                ("African Union and Regional Cooperation", [
                    "Identify goals of the East African Community (EAC) and African Union (AU)",
                    "Explain benefits of regional trade and peace cooperation for Kenya",
                    "Identify symbols of Kenyan national unity",
                ]),
            ]),
        ],
        "AGRI": [
            ("soil-water", "Conservation of Resources", [
                ("Soil Pollution Control and Water Conservation", [
                    "Identify causes of soil pollution and eco-friendly farming controls",
                    "Describe water retention structures (earth basins, retention ditches, mulching)",
                    "Explain why soil and water conservation boost crop yields in Kenya",
                ]),
                ("Agroforestry and Tree Nursery Management", [
                    "Explain benefits of growing trees alongside crops (agroforestry)",
                    "Describe steps in preparing and caring for a tree nursery",
                    "Identify suitable agroforestry trees in Kenya like Grevillea and Calliandra",
                ]),
            ]),
            ("food-production", "Food Production Processes", [
                ("Site Preparation, Planting and Crop Management", [
                    "Describe steps of preparing a tilth seedbed for different seed sizes",
                    "Explain weeding, thinning, gapping, and earthing up in crop care",
                    "Identify common pests and safe integrated pest control practices",
                ]),
                ("Value Addition and Honey/Egg Production", [
                    "Explain hygienic handling and grading of eggs and honey",
                    "Describe simple value addition methods like drying fruits and milling",
                    "Calculate basic farm input cost vs revenue for a small project",
                ]),
            ]),
            ("hygiene-nutrition", "Hygiene and Domestic Care", [
                ("Kitchen Hygiene and Food Preservation", [
                    "Apply safe food storage and preservation methods to prevent spoilage",
                    "Explain methods of cooking (steaming, boiling, roasting) that conserve nutrients",
                    "Maintain hygiene when preparing meals at home",
                ]),
                ("Laundering and Sewing Basics", [
                    "Identify care label symbols and steps for washing loose-coloured fabrics",
                    "Identify basic hand-sewing stitches used to repair clothes",
                    "Explain why repairing clothes supports household budgeting",
                ]),
            ]),
        ],
        "PRE_TECH": [
            ("foundations", "Foundations of Pre-Technical Studies", [
                ("Workshop Safety, Fire Safety and First Aid", [
                    "Identify safety hazards and personal protective equipment (PPE) in workshops",
                    "Classify fire types (Class A, B, C) and match appropriate extinguishers",
                    "Describe basic first aid for minor cuts and burns in a workshop",
                ]),
                ("Technical Drawing and Freehand Sketching", [
                    "Identify standard drawing instruments (T-square, set squares, compass)",
                    "Distinguish construction lines, outline lines, hidden detail lines, and centre lines",
                    "Interpret simple 2D dimensions and scales in sketches",
                ]),
            ]),
            ("materials-tools", "Materials, Tools and Production", [
                ("Metallic and Non-Metallic Materials", [
                    "Classify common materials into metals (ferrous/non-ferrous) and non-metals (wood, plastics, ceramics)",
                    "Match materials to everyday Kenyan uses based on strength, conductivity, and durability",
                    "Explain sustainable disposal and recycling of workshop materials",
                ]),
                ("Measuring, Marking Out and Hand Tools", [
                    "Match measuring and marking tools (steel rule, tape measure, try square, scriber) to tasks",
                    "Select safe holding and cutting tools for wood and sheet metal",
                    "Describe proper maintenance and storage of workshop tools",
                ]),
            ]),
            ("ict-entrepreneurship", "Computer Studies and Entrepreneurship", [
                ("Computer Hardware, Software and Online Safety", [
                    "Classify computer devices into input, processing, output, and storage",
                    "Distinguish system software from application software",
                    "Apply online safety practices including strong passwords and avoiding phishing",
                ]),
                ("Entrepreneurship, Money and Financial Goals", [
                    "Identify qualities of a successful Kenyan entrepreneur",
                    "Distinguish needs vs wants, income vs expenses, and profit vs loss",
                    "Create a simple budget for a small school or youth enterprise",
                ]),
            ]),
        ],
        "CAS": [
            ("visual-arts", "Visual Arts and Design", [
                ("Elements and Principles of Art", [
                    "Identify elements of art (line, shape, form, texture, value, colour)",
                    "Apply principles of balance, contrast, rhythm, and emphasis in composition",
                    "Identify complementary and analogous colours on the colour wheel",
                ]),
                ("Graphic Design, Montage and Craft", [
                    "Distinguish collage, montage, and mosaic techniques",
                    "Apply lettering and layout principles when designing a poster",
                    "Describe traditional Kenyan carving and basketry heritage",
                ]),
            ]),
            ("performing-arts", "Music, Dance and Drama", [
                ("Music Notation, Rhythm and Kenyan Folk Music", [
                    "Identify basic note values (semibreve, minim, crotchet, quaver) and rests",
                    "Interpret simple time signatures (2/4, 3/4, 4/4) and treble clef notes",
                    "Classify Kenyan traditional instruments (idiophones, membranophones, chordophones, aerophones)",
                ]),
                ("Verse, Storytelling and Theatre Elements", [
                    "Identify key elements of a play (plot, characters, setting, conflict, theme)",
                    "Explain stage directions and voice projection in performance",
                    "Appreciate the role of Kenyan folk dances in community celebrations",
                ]),
            ]),
            ("sports-fitness", "Sports and Physical Fitness", [
                ("Athletics: Sprints, Middle Distance and Field Events", [
                    "Identify phases of a sprint start and baton handover in relays",
                    "Describe key rules of long jump and javelin/shot put safety",
                    "Recognise Kenya's global heritage in middle- and long-distance running",
                ]),
                ("Ball Games, Rules and Sports Nutrition", [
                    "Identify basic rules and positions in football, netball, and volleyball",
                    "Explain aerobic vs muscular fitness and warm-up/cool-down routines",
                    "Describe balanced nutrition and hydration for young athletes",
                ]),
            ]),
        ],
    },
    8: {
        "MATH": [
            ("numbers", "Numbers", [
                ("Integers, Fractions, Decimals and Order of Operations", [
                    "Perform combined operations on integers, fractions, and decimals using BODMAS",
                    "Convert recurring decimals to simplified fractions",
                    "Solve multi-step Kenyan financial and measurement word problems",
                ]),
                ("Squares, Square Roots, Rates, Ratios and Proportions", [
                    "Calculate squares and square roots using prime factorisation and tables",
                    "Divide quantities in given ratios and solve direct/inverse proportion problems",
                    "Calculate percentage increase, decrease, profit, loss, and commission",
                ]),
            ]),
            ("algebra", "Algebra", [
                ("Algebraic Factorisation and Linear Equations", [
                    "Expand and factorise linear and common-factor algebraic expressions",
                    "Solve linear equations involving fractions and brackets",
                    "Form and solve equations from word problems",
                ]),
                ("Simultaneous Linear Equations and Graphs", [
                    "Solve simultaneous linear equations in two unknowns by substitution or elimination",
                    "Plot linear graphs on the Cartesian plane and read gradient and y-intercept",
                    "Interpret real-life travel and cost graphs",
                ]),
            ]),
            ("measurements", "Measurements", [
                ("Circles, Sectors, Surface Area and Volume", [
                    "Calculate circumference, arc length, and area of circles and sectors",
                    "Calculate total surface area and volume of cylinders and prisms",
                    "Solve real-world water tank and packaging capacity problems",
                ]),
                ("Money: Simple Interest, Hire Purchase and Bills", [
                    "Calculate simple interest, principal, rate, and time (I = PRT/100)",
                    "Compute total cost under hire purchase vs cash price",
                    "Prepare and check household utility and shopping bills in KES",
                ]),
            ]),
            ("geometry", "Geometry", [
                ("Properties of Polygons and Circle Geometry Basics", [
                    "Calculate interior and exterior angles of regular and irregular polygons",
                    "Identify parts of a circle (chord, tangent, arc, sector, segment)",
                    "Use angle properties in geometric proofs and calculations",
                ]),
                ("Scale Drawing, Bearings and Nets of Solids", [
                    "Determine three-figure compass bearings between two towns",
                    "Interpret scale drawings and calculate actual lengths and areas",
                    "Match 3D solids (prisms, pyramids, cylinders) to their 2D nets",
                ]),
            ]),
            ("data-handling", "Data Handling and Probability", [
                ("Grouped Data, Histograms and Frequency Polygons", [
                    "Organise data into grouped frequency tables and find class midpoints",
                    "Compute the mean of grouped data and identify the modal class",
                    "Interpret histograms and pie charts",
                ]),
                ("Experimental and Theoretical Probability", [
                    "Calculate probability of combined independent events using sample spaces",
                    "Distinguish complementary events (P(not A) = 1 - P(A))",
                    "Compare experimental frequency with theoretical probability",
                ]),
            ]),
        ],
        "ENG": [
            ("grammar", "Grammar in Use", [
                ("Clauses, Phrases and Complex Sentences", [
                    "Distinguish main clauses from subordinate clauses (noun, adjectival, adverbial)",
                    "Use relative pronouns (who, whom, whose, which, that) accurately",
                    "Correct dangling modifiers and subject-verb agreement errors",
                ]),
                ("Reported Speech, Passive Voice and Conditionals", [
                    "Transform direct speech into reported speech with proper tense backshift",
                    "Convert active sentences in multiple tenses into passive voice",
                    "Use zero, first, and second conditional sentences accurately",
                ]),
            ]),
            ("reading", "Reading and Literary Analysis", [
                ("Critical Reading, Tone and Inference", [
                    "Evaluate author's purpose, tone, and bias in non-fiction passages",
                    "Infer character motivation and cause-effect relationships",
                    "Interpret idiomatic expressions and figurative language in context",
                ]),
                ("Poetry, Short Stories and Oral Literature", [
                    "Analyse imagery, irony, alliteration, and rhythm in poems",
                    "Identify plot structure (exposition, climax, resolution) in short stories",
                    "Explain the social functions of Kenyan oral songs and proverbs",
                ]),
            ]),
            ("writing-communication", "Functional and Creative Writing", [
                ("Formal Letters, Minutes and Reports", [
                    "Apply standard format and tone for formal letters and school reports",
                    "Identify essential sections of meeting minutes and memos",
                    "Summarise key points concisely without copying verbatim",
                ]),
                ("Cohesion, Transitions and Descriptive Essays", [
                    "Use transitional devices (however, furthermore, consequently) effectively",
                    "Eliminate redundancy and wordiness in formal paragraphs",
                    "Use sensory details and varied sentence openings in descriptive writing",
                ]),
            ]),
        ],
        "KIS": [
            ("sarufi", "Sarufi na Matumizi ya Lugha", [
                ("Ngeli zote za Nomino na Vivumishi", [
                    "Kutumia upatanisho wa kisarufi katika ngeli za LI-YA, U-ZI, KU, na PA-KU-MU",
                    "Kutofautisha vivumishi vya sifa, idadi, vimilikishi na viashiria",
                    "Kutumia virejeshi (O-rejeshi na amba-) kwa usahihi",
                ]),
                ("Mnyambuliko wa Vitenzi na Sentensi Changamano", [
                    "Kunyambua vitenzi katika kauli ya kutendana, kutendesha na kutendeka",
                    "Kutofautisha sentensi sahili, ambatano na changamano",
                    "Kutumia vielezi vya namna, mahali na wakati katika sentensi",
                ]),
            ]),
            ("ufahamu-fasihi", "Ufahamu na Fasihi", [
                ("Ufahamu wa Habari na Ufupisho", [
                    "Kuchambua hoja kuu na maudhui katika vifungu vya kijamii",
                    "Kufupisha taarifa kwa maneno machache bila kupoteza maana",
                    "Kutumia msamiati wa mazingira, teknolojia na biashara",
                ]),
                ("Ushairi Rahisi na Tamathali za Usemi", [
                    "Kutambua vipengele vya shairi: ubeti, mshororo, vina na mizani",
                    "Kutambua tamathali za usemi (tashbihi, sitiari, chuku, tashihisi)",
                    "Kueleza dhamira na mafunzo ya methali za Kiswahili",
                ]),
            ]),
            ("uandishi", "Uandishi wa Kiutendaji", [
                ("Barua Rasmi na Hotuba Fupi", [
                    "Kutambua muundo sahihi wa barua rasmi (anwani mbili, mada, saini)",
                    "Kupanga hotuba fupi yenye utangulizi, kiini na hitimisho",
                    "Kutumia sajili sahihi katika mawasiliano rasmi",
                ]),
                ("Kumbukumbu za Mkutano na Tahajia", [
                    "Kutambua sehemu za kumbukumbu za mkutano (mahudhurio, ajenda, maazimio)",
                    "Kusahihisha makosa ya tahajia na uakifishi katika sentensi",
                    "Kutumia maneno ya kuunganisha aya kwa ufasaha",
                ]),
            ]),
        ],
        "INT_SCI": [
            ("matter-chemistry", "Mixtures, Elements and Compounds", [
                ("Elements, Compounds, Atoms and Chemical Symbols", [
                    "Distinguish elements, compounds, and mixtures using examples",
                    "Match common elements (H, O, C, N, Na, Cl, Fe, Cu, Ca) to their chemical symbols",
                    "Identify physical vs chemical changes in everyday processes",
                ]),
                ("Oxygen, Combustion and Fire Control", [
                    "Describe composition of air and properties of oxygen and carbon dioxide",
                    "Explain conditions necessary for combustion (fire triangle) and rusting",
                    "Describe methods of preventing rusting on Kenyan farm tools and roofs",
                ]),
            ]),
            ("biology", "Living Things and Cells", [
                ("Cell Structure, Microscope and Diffusion/Osmosis", [
                    "Compare plant and animal cell organelles and their functions",
                    "Explain diffusion and osmosis in living cells and root water uptake",
                    "Identify parts of a light microscope and compute total magnification",
                ]),
                ("Human Circulatory and Respiratory Systems", [
                    "Trace blood flow through the heart, arteries, veins, and capillaries",
                    "Explain gas exchange in the lungs and aerobic respiration",
                    "Identify lifestyle practices that prevent cardiovascular disease",
                ]),
            ]),
            ("physics-energy", "Force, Pressure and Optics", [
                ("Pressure in Solids and Liquids", [
                    "Calculate pressure using P = F / A in Pascals (N/m2)",
                    "Explain how liquid pressure increases with depth and applies in dams and water tanks",
                    "Describe everyday applications of high and low pressure (knives, tractor tyres)",
                ]),
                ("Reflection, Refraction and Curved Mirrors", [
                    "State laws of reflection and properties of images in plane mirrors",
                    "Distinguish concave and convex mirrors and their uses (car side mirrors, solar cookers)",
                    "Explain refraction of light and dispersion into a spectrum",
                ]),
            ]),
        ],
        "SOC": [
            ("history-trade", "People, Trade and Colonialism in Africa", [
                ("Trans-Saharan and Indian Ocean Trade Networks", [
                    "Identify commodities and routes of the Trans-Saharan and East African coastal trade",
                    "Explain the growth of Swahili city-states like Lamu, Mombasa, and Kilwa",
                    "Describe impacts of early trade on East African communities",
                ]),
                ("Scramble, Partition and Early African Responses", [
                    "Explain political and economic reasons for the European scramble for Africa",
                    "Describe Kenyan communities' responses to colonial rule (resistance and collaboration)",
                    "Explain how colonial boundaries affected African communities",
                ]),
            ]),
            ("geography-population", "Population, Climate and Resources", [
                ("Population Structure and Urbanisation in Kenya", [
                    "Interpret population distribution factors across Kenyan counties",
                    "Explain push and pull factors of rural-to-urban migration",
                    "Describe challenges and solutions of rapid urbanisation in Nairobi and Mombasa",
                ]),
                ("Climate Regions and Vegetation of Africa", [
                    "Identify major African climatic zones (Equatorial, Savanna, Desert, Mediterranean)",
                    "Match vegetation adaptations to climate zones",
                    "Explain causes and mitigation of climate change in East Africa",
                ]),
            ]),
            ("civics-governance", "Governance, Democracy and Human Rights", [
                ("Arms of Government and Devolution in Kenya", [
                    "Distinguish the roles of the Executive, Legislature, and Judiciary in Kenya",
                    "Explain functions of County Governments vs the National Government",
                    "Describe how citizens participate in democratic elections",
                ]),
                ("Peacebuilding, Ethics and Global Citizenship", [
                    "Explain the role of courts, mediation, and arbitration in justice",
                    "Identify ways to combat corruption and promote integrity",
                    "Explain the role of the United Nations (UN) in global peace",
                ]),
            ]),
        ],
        "AGRI": [
            ("soil-water", "Soil Conservation and Water Harvesting", [
                ("Soil Erosion Control and Organic Farming", [
                    "Identify types of soil erosion (sheet, rill, gulley) and contour/terrace controls",
                    "Explain composting and green manure for sustainable soil fertility",
                    "Compare organic vs inorganic fertilisers and safe application",
                ]),
                ("Water Harvesting and Drip Irrigation", [
                    "Describe roof catchment, farm ponds, and sunken beds for dryland farming",
                    "Explain why drip irrigation conserves water in arid and semi-arid lands (ASALs)",
                    "Calculate water storage needs for a school kitchen garden",
                ]),
            ]),
            ("crop-livestock", "Crop and Livestock Production", [
                ("Kitchen Gardening and Pest/Disease Control", [
                    "Select suitable vegetables (sukuma wiki, spinach, tomatoes) for container/vertical gardens",
                    "Identify symptoms of common crop pests and fungal diseases",
                    "Apply safe biological and cultural pest control methods",
                ]),
                ("Poultry and Ruminant Animal Care", [
                    "Describe housing, feeding, and vaccination routines for poultry",
                    "Identify signs of good health vs illness in farm animals",
                    "Explain hygienic milk handling and animal welfare practices",
                ]),
            ]),
            ("food-nutrition", "Food Processing and Household Economics", [
                ("Balanced Diets and Food Preservation", [
                    "Plan balanced meals for adolescents using affordable Kenyan foods",
                    "Explain solar drying, fermentation, and refrigeration in reducing post-harvest loss",
                    "Identify food safety risks like aflatoxin in poorly dried maize",
                ]),
                ("Farm Records and Agribusiness Planning", [
                    "Distinguish production records, inventory records, and financial records",
                    "Calculate gross margin and net profit for a small poultry or vegetable enterprise",
                    "Explain how cooperatives help Kenyan farmers access markets",
                ]),
            ]),
        ],
        "PRE_TECH": [
            ("technical-drawing", "Technical Drawing and CAD Basics", [
                ("Orthographic Projection and Dimensioning", [
                    "Distinguish first-angle and third-angle orthographic views (front, plan, side)",
                    "Apply standard dimensioning rules on technical sketches",
                    "Interpret simple isometric sketches of blocks and components",
                ]),
                ("Plane Geometry Constructions in Design", [
                    "Identify polygons, tangents, and scale ratios in workshop drawings",
                    "Choose appropriate scales (1:2, 1:5, 1:10) for drawing objects",
                    "Follow the engineering design process (problem, ideate, prototype, test)",
                ]),
            ]),
            ("materials-production", "Materials, Joining and Workshop Safety", [
                ("Composite Materials, Timber and Ceramics", [
                    "Identify properties and uses of timber, plywood, glass, and composite materials",
                    "Compare joining methods (nails, screws, bolts, rivets, adhesives, soldering)",
                    "Explain heat treatment and corrosion protection of metals",
                ]),
                ("Electrical Safety and Simple Electronic Components", [
                    "Identify resistors, LEDs, diodes, fuses, and switches in circuits",
                    "Explain the role of earthing, fuses, and circuit breakers in home safety",
                    "Calculate simple electrical power or resistance using V = IR",
                ]),
            ]),
            ("ict-business", "Computing and Business Studies", [
                ("Spreadsheets, Data Security and Visual Programming", [
                    "Use basic spreadsheet formulas (SUM, AVERAGE, MAX, MIN) for data tables",
                    "Identify cybersecurity threats (malware, phishing, social engineering) and defences",
                    "Trace basic programming logic (sequence, selection if/else, loops)",
                ]),
                ("Bookkeeping, Marketing and Consumer Rights", [
                    "Calculate cost price, selling price, markup, and profit margin",
                    "Identify the 4 Ps of marketing (Product, Price, Place, Promotion)",
                    "Explain consumer rights and responsibilities in Kenya (KEBS standards)",
                ]),
            ]),
        ],
        "CAS": [
            ("visual-arts", "Visual Arts and Applied Design", [
                ("Perspective Drawing, Shading and Value", [
                    "Distinguish one-point and two-point perspective in landscape drawing",
                    "Identify shading techniques (hatching, cross-hatching, stippling, smudging)",
                    "Analyse focal point and proportion in portrait and still-life art",
                ]),
                ("Textile Design, Tie-Dye and Sculpture", [
                    "Describe resist-dyeing techniques (tie-dye and batik) used in East Africa",
                    "Distinguish additive (modelling) and subtractive (carving) sculpture",
                    "Evaluate artwork using composition, craftsmanship, and meaning",
                ]),
            ]),
            ("performing-arts", "Music, Dance and Theatre", [
                ("Scales, Chords and Melody Composition", [
                    "Identify major scale intervals (T-T-S-T-T-T-S) in C and G major",
                    "Identify key signatures, tempo markings (Allegro, Andante), and dynamics (f, p)",
                    "Explain harmony and call-and-response in Kenyan choral music",
                ]),
                ("Playwriting, Stagecraft and Kenyan Folk Dance", [
                    "Explain the role of lighting, costumes, props, and blocking in theatre",
                    "Analyse character development and dialogue in a short play",
                    "Describe cultural significance of traditional Kenyan dances across communities",
                ]),
            ]),
            ("sports-fitness", "Sports Science and Team Games", [
                ("Tactics and Rules in Football, Basketball and Volleyball", [
                    "Apply offside, foul, and scoring rules in football and basketball",
                    "Explain defensive and offensive formations in team sports",
                    "Describe officiating signals and fair play",
                ]),
                ("Fitness Components, Injury Prevention and Anti-Doping", [
                    "Distinguish cardiovascular endurance, muscular strength, flexibility, and agility",
                    "Apply RICE (Rest, Ice, Compression, Elevation) for minor sprains",
                    "Explain why anti-doping rules protect athletes' health and fair competition",
                ]),
            ]),
        ],
    },
    9: {
        "MATH": [
            ("numbers", "Numbers", [
                ("Indices, Standard Form and Cubes/Cube Roots", [
                    "Apply laws of indices (multiplication, division, zero, negative powers)",
                    "Express very large and very small numbers in standard form (a x 10^n)",
                    "Calculate cubes and cube roots of numbers using prime factorisation",
                ]),
                ("Compound Interest, Appreciation and Depreciation", [
                    "Calculate compound interest step-by-step and with A = P(1 + r/100)^n",
                    "Solve appreciation and depreciation problems for Kenyan assets",
                    "Compute income tax (PAYE) bands and foreign currency exchange in KES",
                ]),
            ]),
            ("algebra", "Algebra", [
                ("Quadratic Expressions, Factorisation and Identities", [
                    "Expand and factorise quadratic expressions including difference of two squares",
                    "Solve quadratic equations by factorisation",
                    "Rearrange formulae to change the subject of a formula",
                ]),
                ("Matrices and Linear Inequalities in Two Variables", [
                    "Perform addition, subtraction, scalar multiplication, and 2x2 matrix multiplication",
                    "Calculate the determinant of a 2x2 matrix",
                    "Determine regions satisfying linear inequalities on the Cartesian plane",
                ]),
            ]),
            ("measurements", "Measurements", [
                ("Surface Area and Volume of Cones, Pyramids and Spheres", [
                    "Calculate surface area and volume of pyramids, cones, and spheres",
                    "Solve frustum and composite solid volume problems",
                    "Compute density, mass, and volume (Density = Mass / Volume)",
                ]),
                ("Trigonometry: Sine, Cosine and Tangent Ratios", [
                    "Calculate missing sides and angles in right-angled triangles using SOHCAHTOA",
                    "Solve angles of elevation and depression word problems",
                    "Use special angles (30, 45, 60 degrees) and Pythagoras together",
                ]),
            ]),
            ("geometry", "Geometry", [
                ("Similarity, Congruence and Enlargement", [
                    "Identify congruent triangles (SSS, SAS, ASA, RHS) and similar figures",
                    "Apply linear scale factor (k), area scale factor (k^2), and volume scale factor (k^3)",
                    "Determine image coordinates under translation, reflection, rotation, and enlargement",
                ]),
                ("Equation of a Straight Line and Circle Theorems", [
                    "Find the equation of a line y = mx + c from two points or gradient and a point",
                    "Identify gradients of parallel (m1 = m2) and perpendicular (m1 * m2 = -1) lines",
                    "Apply basic circle angle properties (angle in a semicircle = 90 deg)",
                ]),
            ]),
            ("data-handling", "Data Handling and Probability", [
                ("Cumulative Frequency, Quartiles and Range", [
                    "Compute range, median, lower quartile, upper quartile, and interquartile range",
                    "Interpret cumulative frequency curves (ogives) and box plots",
                    "Compare two data distributions using average and spread",
                ]),
                ("Tree Diagrams and Combined Probability", [
                    "Use probability tree diagrams for two-stage independent and dependent events",
                    "Apply the addition rule for mutually exclusive events and multiplication rule for independent events",
                    "Solve real-world probability problems with and without replacement",
                ]),
            ]),
        ],
        "ENG": [
            ("grammar", "Advanced Grammar and Syntax", [
                ("Synthesis, Clauses and Sentence Transformation", [
                    "Transform sentences using inversions, participial phrases, and correlative conjunctions",
                    "Identify and correct comma splices, fragments, and faulty parallelism",
                    "Use modal auxiliaries (must, might, ought to, should have) for nuance",
                ]),
                ("Direct/Indirect Speech, Question Tags and Phrasal Verbs", [
                    "Form accurate question tags across tenses and imperative sentences",
                    "Use common English phrasal verbs accurately in formal and informal contexts",
                    "Convert complex dialogue between direct and reported speech",
                ]),
            ]),
            ("reading", "Critical Reading and Literature", [
                ("Comprehension, Summary and Argument Evaluation", [
                    "Evaluate claims, evidence, and logical fallacies in persuasive texts",
                    "Write concise summaries adhering to word limits",
                    "Interpret subtle irony, satire, and symbolism in literary extracts",
                ]),
                ("Novels, Plays and Oral Literature Analysis", [
                    "Analyse character arcs, themes, and stylistic devices in Kenyan/African set texts",
                    "Compare dramatic irony, monologue, and dialogue in plays",
                    "Examine the relevance of oral literature genres in modern Kenya",
                ]),
            ]),
            ("writing-communication", "Functional and Persuasive Writing", [
                ("Application Letters, CVs and Formal Reports", [
                    "Structure a formal application letter, CV, and investigative report",
                    "Maintain objective, formal tone and accurate register",
                    "Cite sources and organise headings logically",
                ]),
                ("Argumentative Essays and Speech Writing", [
                    "Craft a clear thesis statement with counterarguments and rebuttals",
                    "Use rhetorical devices (rhetorical questions, rule of three, parallelism) in speeches",
                    "Proofread paragraphs for coherence and precise word choice",
                ]),
            ]),
        ],
        "KIS": [
            ("sarufi", "Sarufi ya Juu na Uchambuzi wa Sentensi", [
                ("Uchanganuzi wa Sentensi na Vishazi", [
                    "Kutofautisha kishazi huru na kishazi tegemezi katika sentensi",
                    "Kutambua kiima, kiarifa, yambwa na chagizo katika sentensi",
                    "Kutumia viambishi awali na tamati katika vitenzi kwa usahihi",
                ]),
                ("Mnyambuliko, Nyakati Changamano na Ukanushaji", [
                    "Kukanusha sentensi zenye hali ya -me-, -ki-, -nge- na -ngali-",
                    "Kutumia kauli za vitenzi (kutendewa, kutendeka, kutendesha) kwa ufasaha",
                    "Kutofautisha matumizi ya maneno yenye utata (k.m. kwa/na, ingawa/lakini)",
                ]),
            ]),
            ("ufahamu-fasihi", "Fasihi Andishi na Simulizi", [
                ("Uchambuzi wa Mashairi na Nyimbo", [
                    "Kuchambua arudhi za shairi (tarbia, tathlitha, mizani, vina, kibwagizo)",
                    "Kutofautisha mashairi ya arudhi na mashairi huru",
                    "Kutambua toni, nafsineni na maudhui katika shairi",
                ]),
                ("Hadithi Fupi, Tamthilia na Tamathali za Usemi", [
                    "Kuchambua wahusika, mandhari, migogoro na dhamira katika hadithi fupi",
                    "Kutambua mbinu za lugha (kinaya, majazi, taswira, kisengerenyuma)",
                    "Kueleza umuhimu wa fasihi simulizi katika kuhifadhi utamaduni wa Kenya",
                ]),
            ]),
            ("uandishi", "Uandishi Rasmi na Insha", [
                ("Barua ya Maombi, Wasifu Kazi na Ripoti", [
                    "Kutambua mpangilio wa barua ya maombi na wasifu kazi (CV)",
                    "Kuandika ripoti rasmi yenye kichwa, utangulizi, matokeo na mapendekezo",
                    "Kutumia sajili ya magazeti, mahakama na biashara kwa usahihi",
                ]),
                ("Insha za Hoja na Hotuba Rasmi", [
                    "Kujenga hoja zenye ushahidi na kukanusha hoja pinzani katika insha",
                    "Kutumia methali na nahau kwa ufanisi kuboresha insha",
                    "Kuzingatia uakifishi, mtiririko wa aya na usanifu wa lugha",
                ]),
            ]),
        ],
        "INT_SCI": [
            ("chemistry", "Atomic Structure, Periodic Table and Reactions", [
                ("Atomic Structure, Electron Configuration and Periodic Table", [
                    "Determine protons, neutrons, and electrons from atomic and mass numbers",
                    "Write electron configurations for the first 20 elements and identify groups/periods",
                    "Relate group number to valency and reactivity of metals and non-metals",
                ]),
                ("Chemical Equations, Acids, Salts and Water Hardness", [
                    "Balance simple word and symbol chemical equations",
                    "Describe neutralisation reactions producing salts and water",
                    "Distinguish temporary and permanent water hardness and methods of softening water",
                ]),
            ]),
            ("biology", "Nutrition, Genetics and Ecosystems", [
                ("Photosynthesis, Digestion and Human Nutrition", [
                    "State the word and symbol equation for photosynthesis and factors affecting its rate",
                    "Match digestive enzymes (amylase, protease, lipase) to substrates and products",
                    "Explain adaptations of the leaf and small intestine (villi) to their functions",
                ]),
                ("Ecosystems, Food Webs and Conservation", [
                    "Trace energy flow through food chains, food webs, and trophic levels",
                    "Explain abiotic and biotic factors affecting Kenyan savanna and wetland ecosystems",
                    "Describe human impacts on biodiversity and conservation strategies",
                ]),
            ]),
            ("physics", "Motion, Energy, Electricity and Waves", [
                ("Work, Power, Energy Conservation and Simple Machines", [
                    "Calculate work done (W = Fd), gravitational potential energy, and power (P = W/t)",
                    "Compute mechanical advantage, velocity ratio, and efficiency of levers and pulleys",
                    "Apply the law of conservation of energy in hydroelectric and solar systems",
                ]),
                ("Ohm's Law, Series/Parallel Circuits and Waves", [
                    "Apply Ohm's Law (V = IR) and compute total resistance in series and parallel circuits",
                    "Calculate electrical energy cost in kilowatt-hours (kWh)",
                    "Apply the wave equation (v = f * lambda) to sound and light waves",
                ]),
            ]),
        ],
        "SOC": [
            ("history-independence", "Struggle for Independence and Modern Kenya", [
                ("Nationalism and Kenya's Road to Independence", [
                    "Explain causes and impacts of the Mau Mau movement and constitutional conferences",
                    "Identify roles of key Kenyan independence leaders and women freedom fighters",
                    "Describe post-independence nation-building challenges and achievements",
                ]),
                ("African Liberation and Pan-Africanism", [
                    "Explain key principles of Pan-Africanism and the formation of OAU/AU",
                    "Compare decolonisation paths across East and Southern Africa",
                    "Analyse how regional integration strengthens African economies",
                ]),
            ]),
            ("geography-economy", "Economic Geography and Sustainable Development", [
                ("Agriculture, Industry and Energy in Kenya", [
                    "Analyse cash crop and horticultural farming regions in Kenya (tea, coffee, flowers)",
                    "Compare renewable energy sources in Kenya (geothermal at Olkaria, hydro, wind at Turkana)",
                    "Explain how transport corridors (SGR, ports, roads) drive regional trade",
                ]),
                ("Environmental Hazards, Climate Action and GIS Basics", [
                    "Explain causes and management of droughts, floods, and landslides in Kenya",
                    "Describe Sustainable Development Goals (SDGs) relevant to Kenya",
                    "Interpret thematic maps, contours, and basic remote sensing/GIS concepts",
                ]),
            ]),
            ("civics-global", "Constitutionalism, Law and Global Relations", [
                ("Rule of Law, Judiciary and Electoral Integrity", [
                    "Explain separation of powers, checks and balances, and judicial independence",
                    "Describe the mandate of independent commissions (IEBC, EACC, KNCHR)",
                    "Explain how bills become law in Kenya's Parliament",
                ]),
                ("International Relations, Trade and Peacekeeping", [
                    "Describe Kenya's role in EAC, IGAD, AU, Commonwealth, and UN peacekeeping",
                    "Explain balance of trade, exports, imports, and foreign exchange",
                    "Analyse ethical leadership and youth civic engagement",
                ]),
            ]),
        ],
        "AGRI": [
            ("sustainable-farming", "Sustainable Agriculture and Soil Science", [
                ("Soil pH, Fertility Management and Crop Rotation", [
                    "Explain how soil pH affects nutrient availability and how liming corrects acidity",
                    "Design a four-crop rotation plan using legumes to fix nitrogen",
                    "Interpret basic soil testing results for Kenyan smallholder farms",
                ]),
                ("Climate-Smart Agriculture and Greenhouse Farming", [
                    "Explain benefits of drought-tolerant crops, conservation tillage, and greenhouses",
                    "Describe integrated pest management (IPM) to reduce chemical overuse",
                    "Evaluate water-use efficiency across irrigation methods",
                ]),
            ]),
            ("livestock-health", "Livestock Production and Animal Health", [
                ("Dairy Cattle Management and Breeding", [
                    "Describe feeding, housing, and clean milking routines for dairy cattle",
                    "Compare artificial insemination (AI) and natural breeding benefits",
                    "Identify common livestock parasites (ticks, worms) and control measures",
                ]),
                ("Livestock Diseases, Biosecurity and Aquaculture", [
                    "Explain vaccination, quarantine, and farm biosecurity principles",
                    "Describe pond management for tilapia and catfish farming in Kenya",
                    "Calculate feed conversion ratio and daily ration requirements",
                ]),
            ]),
            ("agribusiness", "Agribusiness, Marketing and Value Chains", [
                ("Agricultural Value Chains and Post-Harvest Technology", [
                    "Trace a Kenyan agricultural value chain (e.g. dairy, tea, avocado) from farm to export",
                    "Explain cold-chain storage, grading, and packaging standards",
                    "Identify causes of post-harvest losses and practical mitigation",
                ]),
                ("Farm Budgeting, Credit and Digital Agribusiness", [
                    "Prepare a simple enterprise budget and calculate break-even output",
                    "Compare agricultural financing options (SACCOs, table banking, grants)",
                    "Describe how mobile apps and M-Pesa improve market access for Kenyan farmers",
                ]),
            ]),
        ],
        "PRE_TECH": [
            ("engineering-design", "Engineering Design and Technical Graphics", [
                ("Isometric, Oblique and Sectional Views", [
                    "Interpret isometric, oblique, and simple sectional engineering drawings",
                    "Apply tolerance, scale, and title-block conventions accurately",
                    "Evaluate design prototypes against cost, safety, and sustainability criteria",
                ]),
                ("Simple Mechanisms, Gears and Structures", [
                    "Identify types of motion (linear, rotary, reciprocating, oscillating)",
                    "Calculate gear ratios and pulley speed ratios in simple mechanisms",
                    "Compare structural strength of trusses, beams, arches, and triangulation",
                ]),
            ]),
            ("electronics-energy", "Applied Electricity, Electronics and Energy", [
                ("AC/DC Circuits, Semiconductors and Logic Gates", [
                    "Distinguish alternating current (AC) from direct current (DC) and their uses",
                    "Identify functions of diodes, transistors, capacitors, and relays",
                    "Evaluate truth tables for basic logic gates (AND, OR, NOT)",
                ]),
                ("Renewable Energy Systems and Workshop Automation", [
                    "Size a basic solar PV panel, charge controller, battery, and inverter setup",
                    "Explain energy efficiency and safe wiring colour codes (live, neutral, earth)",
                    "Describe how sensors and microcontrollers automate simple tasks",
                ]),
            ]),
            ("computing-enterprise", "Digital Literacy, Coding and Enterprise", [
                ("Algorithms, Flowcharts and Databases", [
                    "Interpret flowcharts and pseudocode with loops and conditionals",
                    "Identify database tables, primary keys, records, and fields",
                    "Apply data privacy principles under Kenya's Data Protection Act",
                ]),
                ("Business Plans, Financial Statements and Taxation", [
                    "Identify key sections of a business plan (market, operations, financials)",
                    "Compute gross profit, net profit, and simple balance sheet totals (Assets = Liabilities + Equity)",
                    "Explain VAT (16%), business permits, and ethical entrepreneurship in Kenya",
                ]),
            ]),
        ],
        "CAS": [
            ("visual-arts", "Visual Arts, Media and Cultural Heritage", [
                ("Composition, Printmaking and Digital Art", [
                    "Analyse rule of thirds, perspective, and colour harmony in visual media",
                    "Describe screen printing and linocut printmaking steps",
                    "Apply ethical copyright and attribution practices in digital design",
                ]),
                ("Kenyan Art History, Architecture and Sculpture", [
                    "Identify features of Swahili architecture, soapstone carving (Kisii), and beadwork",
                    "Evaluate functional vs decorative design in crafts",
                    "Plan a school art exhibition with curatorial labels",
                ]),
            ]),
            ("performing-arts", "Music Theory, Performance and Theatre", [
                ("Intervals, Triads, Cadences and World Music", [
                    "Identify tonic, subdominant, and dominant triads (I, IV, V) in major keys",
                    "Interpret compound time signatures (6/8) and musical form (AB, ABA, Rondo)",
                    "Compare Kenyan contemporary music genres (Benga, Taarab, Ohangla, Afropop)",
                ]),
                ("Directing, Script Analysis and Film Basics", [
                    "Identify key production roles (director, stage manager, lighting, sound)",
                    "Analyse dramatic tension, pacing, and subtext in a script",
                    "Identify basic camera shots (wide, medium, close-up) in storytelling",
                ]),
            ]),
            ("sports-fitness", "Sports Leadership, Physiology and Coaching", [
                ("Exercise Physiology and Training Principles", [
                    "Apply FITT (Frequency, Intensity, Time, Type) and progressive overload principles",
                    "Distinguish aerobic vs anaerobic energy systems in sprints vs marathons",
                    "Explain resting heart rate and recovery heart rate as fitness indicators",
                ]),
                ("Tournament Organisation, Officiating and Sports Careers", [
                    "Compare knockout and round-robin tournament formats and calculate fixture counts",
                    "Identify careers in sports science, coaching, physiotherapy, and officiating",
                    "Apply ethical leadership, inclusion, and concussion safety protocols",
                ]),
            ]),
        ],
    },
}


def sql_str(v: str | None) -> str:
    if v is None:
        return "NULL"
    return "'" + v.replace("'", "''") + "'"


def main() -> None:
    SCOPE_DIR.mkdir(parents=True, exist_ok=True)
    sql_lines: list[str] = [
        "-- OER_SCOPE_ONLY Core Curriculum Scope for Grades 1, 2, 7, 8, and 9",
        f"-- Generated at: {datetime.now(timezone.utc).isoformat()}",
        "-- Target: jifuno-staging (hmbpethyexejjvvizqpo) ONLY. Do NOT apply to production.",
        "-- All rows are UNVERIFIED / DRAFT with OER_SCOPE_ONLY source_reference.",
        "BEGIN;",
        "",
    ]

    manifest: dict[str, Any] = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "scope_origin": "OER_SCOPE_ONLY",
        "verification_status": "UNVERIFIED",
        "grades": {},
        "totals": {"learning_areas": 0, "strands": 0, "sub_strands": 0, "learning_outcomes": 0},
    }

    for grade_num, subjects in CURRICULUM_SPEC.items():
        grade_id = f"grade-{grade_num}"
        is_lp = grade_num <= 2
        grade_entry: dict[str, Any] = {"grade_id": grade_id, "grade_number": grade_num, "learning_areas": []}

        for la_order, (subj_code, strands_spec) in enumerate(subjects.items(), start=1):
            meta = LA_META[subj_code]
            slug = meta["slug"]
            la_id = f"la-{slug}-g{grade_num}"
            gla_id = f"gla-{la_id}"
            la_code = f"LA-{slug.upper().replace('-', '_')}-G{grade_num}"
            la_name = meta["name_lp"] if is_lp else meta["name_js"]
            src_ref = OER_SOURCE_BY_SUBJECT[subj_code]

            sql_lines.append(
                f"INSERT INTO public.learning_areas (id, framework_id, code, name, name_sw, icon_key, is_optional, religious_stream) "
                f"VALUES ({sql_str(la_id)}, 'fw-kicd-cbc', {sql_str(la_code)}, {sql_str(la_name)}, {sql_str(meta['name_sw'])}, "
                f"{sql_str(meta['icon_key'])}, false, NULL) ON CONFLICT (id) DO NOTHING;"
            )
            sql_lines.append(
                f"INSERT INTO public.grade_learning_areas (id, grade_id, learning_area_id, is_compulsory, display_order) "
                f"VALUES ({sql_str(gla_id)}, {sql_str(grade_id)}, {sql_str(la_id)}, true, {la_order}) ON CONFLICT (id) DO NOTHING;"
            )
            manifest["totals"]["learning_areas"] += 1

            la_obj: dict[str, Any] = {
                "id": la_id,
                "grade_learning_area_id": gla_id,
                "code": subj_code,
                "slug": slug,
                "name": la_name,
                "source_reference": src_ref,
                "strands": [],
            }

            # For Grade 7 MATH, strand 1 (Numbers) already exists; start display_order at 2
            start_order = 2 if (grade_num == 7 and subj_code == "MATH") else 1
            for s_offset, (st_slug, st_title, ss_list) in enumerate(strands_spec):
                st_order = start_order + s_offset
                strand_id = f"strand-{slug}-g{grade_num}-{st_slug}"
                strand_code = f"{subj_code}-G{grade_num}-STR-{st_order:02d}"
                sql_lines.append(
                    f"INSERT INTO public.strands (id, grade_learning_area_id, grade_id, learning_area_id, code, title, display_order, content_status, verification_status, source_reference) "
                    f"VALUES ({sql_str(strand_id)}, {sql_str(gla_id)}, {sql_str(grade_id)}, {sql_str(la_id)}, {sql_str(strand_code)}, {sql_str(st_title)}, {st_order}, 'DRAFT', 'UNVERIFIED', {sql_str(src_ref)}) "
                    f"ON CONFLICT (id) DO NOTHING;"
                )
                manifest["totals"]["strands"] += 1

                st_obj: dict[str, Any] = {
                    "id": strand_id,
                    "code": strand_code,
                    "title": st_title,
                    "display_order": st_order,
                    "sub_strands": [],
                }

                for ss_idx, (ss_title, outcomes) in enumerate(ss_list, start=1):
                    ss_id = f"substrand-{slug}-g{grade_num}-{st_slug}-{ss_idx:02d}"
                    ss_code = f"{subj_code}-G{grade_num}-{st_slug.upper().replace('-', '_')[:6]}-{ss_idx:02d}"
                    ss_desc = f"OER core scope for Grade {grade_num} {la_name}: {ss_title} (UNVERIFIED; pending official KICD PDF)."
                    sql_lines.append(
                        f"INSERT INTO public.sub_strands (id, strand_id, code, title, description, display_order, content_status, verification_status, source_reference) "
                        f"VALUES ({sql_str(ss_id)}, {sql_str(strand_id)}, {sql_str(ss_code)}, {sql_str(ss_title)}, {sql_str(ss_desc)}, {ss_idx}, 'DRAFT', 'UNVERIFIED', {sql_str(src_ref)}) "
                        f"ON CONFLICT (id) DO NOTHING;"
                    )
                    manifest["totals"]["sub_strands"] += 1

                    lo_objs: list[dict[str, Any]] = []
                    for lo_idx, lo_desc in enumerate(outcomes, start=1):
                        lo_id = f"lo-{slug}-g{grade_num}-{st_slug}-{ss_idx:02d}-{lo_idx:02d}"
                        lo_code = f"{ss_code}-LO{lo_idx:02d}"
                        sql_lines.append(
                            f"INSERT INTO public.learning_outcomes (id, sub_strand_id, code, description, display_order, verification_status, source_reference) "
                            f"VALUES ({sql_str(lo_id)}, {sql_str(ss_id)}, {sql_str(lo_code)}, {sql_str(lo_desc)}, {lo_idx}, 'UNVERIFIED', {sql_str(src_ref)}) "
                            f"ON CONFLICT (id) DO NOTHING;"
                        )
                        manifest["totals"]["learning_outcomes"] += 1
                        lo_objs.append({"id": lo_id, "code": lo_code, "description": lo_desc})

                    st_obj["sub_strands"].append({
                        "id": ss_id,
                        "code": ss_code,
                        "title": ss_title,
                        "source_reference": src_ref,
                        "learning_outcomes": lo_objs,
                    })

                la_obj["strands"].append(st_obj)
            grade_entry["learning_areas"].append(la_obj)
        manifest["grades"][grade_id] = grade_entry

    sql_lines.append("")
    sql_lines.append("COMMIT;")
    OUT_JSON.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    OUT_SQL.write_text("\n".join(sql_lines) + "\n", encoding="utf-8")
    print(f"Built OER core scope: {manifest['totals']}")
    for gid, g in manifest["grades"].items():
        n_ss = sum(len(st["sub_strands"]) for la in g["learning_areas"] for st in la["strands"])
        print(f"  {gid}: {len(g['learning_areas'])} core LAs, {n_ss} new sub-strands -> {n_ss * 20} target questions")


if __name__ == "__main__":
    main()
