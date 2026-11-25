# Grades 3–6 Curriculum Validation & Promotion Readiness Report

- **Generated**: 2026-11-25T07:45:20.978813+00:00
- **Source Audited**: `cbe_database.json` (cross-checked against live Supabase `jifuno`)
- **Validation Passed (0 Failures)**: `NO`
- **Rows Ready for Immediate Promotion**: **0** outcomes *(0 until placeholder citations are replaced with official KICD PDF page citations)*

## 1. Counts by Grade

| Grade | Learning Areas | Strands | Sub-Strands | Learning Outcomes |
|---|---:|---:|---:|---:|
| `grade-3` | 8 | 27 | 62 | 124 |
| `grade-4` | 10 | 37 | 94 | 268 |
| `grade-5` | 10 | 39 | 102 | 186 |
| `grade-6` | 10 | 39 | 102 | 0 |
| **TOTAL** | **38** | **142** | **360** | **578** |

## 2. Failure Summary by Cause

| Failure Cause | Failing Rows | Blocks Promotion? |
|---|---:|---|
| `NAMING_CONVENTION_DRIFT` | **1** | REVIEW |
| `STRAND_WITHOUT_SUB_STRANDS` | **4** | YES |
| `SUB_STRAND_WITHOUT_OUTCOMES` | **144** | YES |
| `UNVERIFIED_PLACEHOLDER_CITATION` | **1080** | YES |

## 3. Failing Rows Grouped by Cause

### `NAMING_CONVENTION_DRIFT` (1 rows)

| Table | Grade | Row ID | Details |
|---|---|---|---|
| `learning_areas` | `grade-4` | `la-creative-g4` | Upper Primary naming drift: 'Creative Activities' in grade-4 vs 'Creative Arts and Sports' in Grades 5-6 |

### `STRAND_WITHOUT_SUB_STRANDS` (4 rows)

| Table | Grade | Row ID | Details |
|---|---|---|---|
| `strands` | `grade-4` | `strand-kisw-kusoma` | la-kiswahili-g4 — 'Kusoma na Kuelewa' has 0 sub-strands |
| `strands` | `grade-4` | `strand-eng-reading` | la-english-g4 — 'Reading & Comprehension' has 0 sub-strands |
| `strands` | `grade-4` | `strand-g4-eng-listening` | la-english-g4 — 'Listening and Speaking' has 0 sub-strands |
| `strands` | `grade-4` | `strand-g4-kisw-kusikiliza` | la-kiswahili-g4 — 'Kusikiliza na Kuzungumza' has 0 sub-strands |

### `SUB_STRAND_WITHOUT_OUTCOMES` (144 rows)

| Table | Grade | Row ID | Details |
|---|---|---|---|
| `sub_strands` | `grade-4` | `substrand-habitats` | la-science-g4 / strand-sci-living — 'Kenyan Wildlife & National Parks' has 0 learning outcomes |
| `sub_strands` | `grade-4` | `substrand-ngeli` | la-kiswahili-g4 / strand-kisw-sarufi — 'Ngeli za Nomino (A-WA & KI-VI)' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-cre-u1` | la-cre-g5 / strand-g5-cre-creation — 'Creation, Human Stewardship and Environmental Conservation' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-cre-u2` | la-cre-g5 / strand-g5-cre-bible — 'The Holy Bible: Structure, Divisions, Translations & Sacred Guidance' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-cre-u3` | la-cre-g5 / strand-g5-cre-bible — 'Faith and Obedience: Old Testament Heroes and Leaders' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-cre-u4` | la-cre-g5 / strand-g5-cre-jesus — 'The Early Life, Baptism, and Temptation of Jesus Christ' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-cre-u5` | la-cre-g5 / strand-g5-cre-jesus — 'Miracles and Parables of Jesus Christ' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-cre-u6` | la-cre-g5 / strand-g5-cre-jesus — 'The Passion, Death, Resurrection & Ascension of Jesus Christ' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-cre-u7` | la-cre-g5 / strand-g5-cre-living — 'The Holy Spirit, Spiritual Gifts & The Early Church Community' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-cre-u8` | la-cre-g5 / strand-g5-cre-living — 'Christian Living, Family Relationships, and Moral Values' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-cre-u9` | la-cre-g5 / strand-g5-cre-living — 'Compassion, Inclusion & Serving the Vulnerable in the Community' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-cre-u10` | la-cre-g5 / strand-g5-cre-living — 'Justice, Peace, Integrity & Nation Building in Kenya' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-ire-u1` | la-ire-g5 / strand-g5-ire-quran — 'Surah Al-Humazah and Surah Al-Asr: Speech Etiquette and Time Stewardship' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-ire-u2` | la-ire-g5 / strand-g5-ire-quran — 'Surah At-Takathur and Surah Al-Qari’ah: Material Rivalry and the Day of Judgment' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-ire-u3` | la-ire-g5 / strand-g5-ire-quran — 'Selected Hadith: Acts of Charity, Emotional Self-Control & Social Kindness' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-ire-u4` | la-ire-g5 / strand-g5-ire-sirah — 'The Call to Prophethood (Bi’thah) and Early Secret Da’wah in Makkah' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-ire-u5` | la-ire-g5 / strand-g5-ire-sirah — 'The Open Proclamation of Islam (Da’wah Jahriyyah) and Early Persecutions' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-ire-u6` | la-ire-g5 / strand-g5-ire-ibadah — 'Belief in Revealed Divine Scriptures (Kutub) and the Archangels (Mala’ikah)' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-ire-u7` | la-ire-g5 / strand-g5-ire-ibadah — 'Purification (Taharah: Najasaat & Tayammum) and Selected Sunnah Prayers' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-ire-u8` | la-ire-g5 / strand-g5-ire-ibadah — 'The Pillar of Sawm (Fasting in Ramadan) and Zakat (Charity & Economic Justice)' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-ire-u9` | la-ire-g5 / strand-g5-ire-akhlaq — 'Islamic Etiquette (Akhlaq), Modesty, and Honoring Family Ties' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-ire-u10` | la-ire-g5 / strand-g5-ire-akhlaq — 'Peaceful Coexistence, Environmental Stewardship, and Nation Building in Kenya' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-hre-u1` | la-hre-g5 / strand-g5-hre-paramatma — 'Attributes of Paramatma and the Cosmic Order (Rta)' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-hre-u2` | la-hre-g5 / strand-g5-hre-paramatma — 'Avatars of Preservation: Early Incarnations of Lord Vishnu' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-hre-u3` | la-hre-g5 / strand-g5-hre-paramatma — 'Lord Rama: The Embodiment of Dharma and Righteous Leadership' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-hre-u4` | la-hre-g5 / strand-g5-hre-paramatma — 'Lord Krishna: Joyful Leelas, Govardhan Hill, and Nature Stewardship' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-hre-u5` | la-hre-g5 / strand-g5-hre-scriptures — 'The Sacred Scriptures: The Four Vedas and Philosophical Wisdom of the Upanishads' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-hre-u6` | la-hre-g5 / strand-g5-hre-scriptures — 'Sacred Mantras: Divine Vibrations of Aum, Gayatri, and Shanti Mantras' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-hre-u7` | la-hre-g5 / strand-g5-hre-virtues — 'Sadachar: The Five Yamas (Moral Restraints for Character Building)' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-hre-u8` | la-hre-g5 / strand-g5-hre-virtues — 'Pancha Mahayajna: The Five Daily Sacred Duties of Gratitude and Interconnection' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-hre-u9` | la-hre-g5 / strand-g5-hre-virtues — 'Family Devotion, Guru Vandana, and Sewa (Selfless Community Service)' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-hre-u10` | la-hre-g5 / strand-g5-hre-festivals — 'Sacred Festivals, Cultural Heritage, and National Coexistence in Kenya' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-kisw-u1` | la-kiswahili-g5 / strand-g5-kisw-kusikiliza — 'Maamkizi, Adabu za Kijamii na Ngeli ya U-I' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-kisw-u2` | la-kiswahili-g5 / strand-g5-kisw-sarufi — 'Lishe Bora, Usafi wa Mazingira na Ngeli ya YA-YA / Vihusishi' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-kisw-u3` | la-kiswahili-g5 / strand-g5-kisw-sarufi — 'Shule Yetu, Masomo na Teknolojia ya Kidijitali (Ngeli ya I-ZI)' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-kisw-u4` | la-kiswahili-g5 / strand-g5-kisw-sarufi — 'Kilimo cha Kisasa, Uhifadhi wa Udongo na Hali ya Mazoea (-hu-)' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-kisw-u5` | la-kiswahili-g5 / strand-g5-kisw-sarufi — 'Usalama Barabarani na Vivumishi Visivyobadilika' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-kisw-u6` | la-kiswahili-g5 / strand-g5-kisw-kusoma — 'Wanyamapori Wetu, Misitu na Ngeli ya U-YA / U-ZI' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-kisw-u7` | la-kiswahili-g5 / strand-g5-kisw-sarufi — 'Sanaa za Kiasili, Utamaduni Wetu na Kauli za Vitenzi' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-kisw-u8` | la-kiswahili-g5 / strand-g5-kisw-kusoma — 'Ushairi, Fasihi Simulizi na Vinyume vya Maneno' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-kisw-u9` | la-kiswahili-g5 / strand-g5-kisw-sarufi — 'Biashara, Akiba, Ujasiriamali na Hali ya Masharti ("ki-")' has 0 learning outcomes |
| `sub_strands` | `grade-5` | `substrand-g5-kisw-u10` | la-kiswahili-g5 / strand-g5-kisw-kuandika — 'Haki za Mtoto, Uongozi na Uandishi wa Barua ya Kirafiki' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-math-u1` | la-math-g6 / strand-g6-math-numbers — 'Whole Numbers up to 1,000,000, Rounding & Roman Numerals' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-math-u2` | la-math-g6 / strand-g6-math-numbers — 'Multi-digit Operations & Order of Operations (BODMAS)' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-math-u3` | la-math-g6 / strand-g6-math-numbers — 'Divisibility Tests, Prime Factorisation, Squares & Square Roots' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-math-u4` | la-math-g6 / strand-g6-math-numbers — 'Fractions, Decimals, Percentages & Rate of Change' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-math-u5` | la-math-g6 / strand-g6-math-measurement — 'Length, Perimeter, Parts of Circles & Circumference' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-math-u6` | la-math-g6 / strand-g6-math-measurement — 'Area of Plane Figures (Triangles, Parallelograms, Trapezia & Circles)' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-math-u7` | la-math-g6 / strand-g6-math-measurement — 'Volume, Capacity, Mass & Density Conversions' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-math-u8` | la-math-g6 / strand-g6-math-measurement — 'Time, 24-Hour Clock, Speed, Distance & Travel Graphs' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-math-u9` | la-math-g6 / strand-g6-math-measurement — 'Financial Literacy, Bills, Profit & Loss, Simple Interest & Postal Rates' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-math-u10` | la-math-g6 / strand-g6-math-geometry — 'Angles, Parallel Lines, Transversals & Polygons' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-math-u11` | la-math-g6 / strand-g6-math-geometry — '3D Solids, Polyhedra Nets & Cartesian Coordinates' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-math-u12` | la-math-g6 / strand-g6-math-data — 'Data Handling, Probability & Linear Algebraic Equations' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-eng-u1` | la-english-g6 / strand-g6-eng-grammar — 'Digital Learning, Cyber Ethics & Language Structures' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-eng-u2` | la-english-g6 / strand-g6-eng-reading — 'Environmental Conservation, Tree Growing & Conditional Sentences' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-eng-u3` | la-english-g6 / strand-g6-eng-grammar — 'Health, Balanced Diet, Wellness & Modal Verbs of Obligation' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-eng-u4` | la-english-g6 / strand-g6-eng-reading — 'Tourism, Wildlife Conservation, National Parks & Order of Adjectives' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-eng-u5` | la-english-g6 / strand-g6-eng-grammar — 'Financial Literacy, Trade, Mobile Money & Advanced Conjunctions' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-eng-u6` | la-english-g6 / strand-g6-eng-listening — 'Transport, Road Safety, Highway Code & Prepositions of Movement' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-eng-u7` | la-english-g6 / strand-g6-eng-writing — 'Agriculture, Agro-Processing, Horticultural Exports & Active/Passive Voice' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-eng-u8` | la-english-g6 / strand-g6-eng-grammar — 'Governance, Child Rights (Kenyan Constitution 2010) & Reported Speech' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-eng-u9` | la-english-g6 / strand-g6-eng-listening — 'Sports, Talent Development, National Heroes & Adverbs' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-eng-u10` | la-english-g6 / strand-g6-eng-writing — 'Cultural Heritage, Poetry, Figurative Language & KPSEA Composition' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-kisw-u1` | la-kiswahili-g6 / strand-g6-kisw-sarufi — 'Usalama Mtandaoni, Mawasiliano ya Kidijitali & Ngeli za A-WA, KI-VI na LI-YA' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-kisw-u2` | la-kiswahili-g6 / strand-g6-kisw-kusoma — 'Uhifadhi wa Mazingira, Misitu ya Mau & Ngeli za U-I, U-YA, YA-YA na I-ZI' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-kisw-u3` | la-kiswahili-g6 / strand-g6-kisw-kusikiliza — 'Lishe Bora, Afya ya Jamii & Ngeli za Nomino (I-I, U-U, KU na PA-MU-KU)' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-kisw-u4` | la-kiswahili-g6 / strand-g6-kisw-sarufi — 'Utalii wa Ndani, Wanyamapori & Nyakati na Hali (LI, NA, TA, ME)' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-kisw-u5` | la-kiswahili-g6 / strand-g6-kisw-sarufi — 'Elimu ya Kifedha, Biashara, M-Pesa & Hali za Masharti (KI, NGE, NGALI)' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-kisw-u6` | la-kiswahili-g6 / strand-g6-kisw-sarufi — 'Usalama Barabarani, Usafiri wa SGR & Mnyambuliko wa Vitenzi' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-kisw-u7` | la-kiswahili-g6 / strand-g6-kisw-sarufi — 'Kilimo Biashara, Ufugaji Bora & Vitate, Vitateka, Visawe na Vinyume' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-kisw-u8` | la-kiswahili-g6 / strand-g6-kisw-sarufi — 'Utawala Bora, Haki za Watoto & Kauli Halisi na Kauli Taarifa' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-kisw-u9` | la-kiswahili-g6 / strand-g6-kisw-kusikiliza — 'Michezo, Talanta za Kitaifa, Ushujaa & Vielezi na Vihusishi' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-kisw-u10` | la-kiswahili-g6 / strand-g6-kisw-kuandika — 'Fasihi Simulizi, Ushairi & Utunzi wa Insha za KPSEA' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-sci-u1` | la-science-g6 / strand-g6-sci-living — 'Classification of Living Things: Vertebrates and Invertebrates' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-sci-u2` | la-science-g6 / strand-g6-sci-living — 'Reproduction in Plants: Flower Anatomy, Pollination & Seed Dispersal' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-sci-u3` | la-science-g6 / strand-g6-sci-human-body — 'The Human Circulatory System' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-sci-u4` | la-science-g6 / strand-g6-sci-human-body — 'The Human Excretory System' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-sci-u5` | la-science-g6 / strand-g6-sci-human-body — 'Nutrition, Deficiency Diseases & Food Hygiene' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-sci-u6` | la-science-g6 / strand-g6-sci-matter-energy — 'Matter: Properties, Changes of State & Mixtures' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-sci-u7` | la-science-g6 / strand-g6-sci-matter-energy — 'Energy: Light and Sound' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-sci-u8` | la-science-g6 / strand-g6-sci-matter-energy — 'Electricity and Simple Electrical Circuits' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-sci-u9` | la-science-g6 / strand-g6-sci-tech — 'Digital Technology: Spreadsheets, Coding & Cyber Safety' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-sci-u10` | la-science-g6 / strand-g6-sci-tech — 'Force, Friction and Simple Machines' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-agri-u1` | la-agri-g6 / strand-g6-agri-conservation — 'Soil Conservation: Strip Cropping, Grass Strips & Trash Lines' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-agri-u2` | la-agri-g6 / strand-g6-agri-conservation — 'Water Harvesting & Soil Moisture Conservation' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-agri-u3` | la-agri-g6 / strand-g6-agri-crop-production — 'Propagation & Management of Creepers and Climbing Crops' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-agri-u4` | la-agri-g6 / strand-g6-agri-crop-production — 'Indigenous African Leafy Vegetables & Organic Crop Protection' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-agri-u5` | la-agri-g6 / strand-g6-agri-crop-production — 'Innovative Kitchen and Container Gardening' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-agri-u6` | la-agri-g6 / strand-g6-agri-animal-production — 'Small Stock & Domestic Poultry Management' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-agri-u7` | la-agri-g6 / strand-g6-agri-animal-production — 'Animal Parasites & Livestock Health Management' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-agri-u8` | la-agri-g6 / strand-g6-agri-nutrition-hygiene — 'Meal Planning & Household Food Budgeting' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-agri-u9` | la-agri-g6 / strand-g6-agri-nutrition-hygiene — 'Traditional Kenyan Cooking Methods & Indigenous Dishes' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-agri-u10` | la-agri-g6 / strand-g6-agri-nutrition-hygiene — 'Food Hygiene, Kitchen Safety & Table Etiquette' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-soc-u1` | la-social-g6 / strand-g6-soc-environment — 'Physical Environment, Map Reading & Position of Eastern Africa' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-soc-u2` | la-social-g6 / strand-g6-soc-environment — 'Physical Features, Relief & Drainage Systems of Eastern Africa' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-soc-u3` | la-social-g6 / strand-g6-soc-environment — 'Weather Elements, Climatic Regions & Climate Change in Eastern Africa' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-soc-u4` | la-social-g6 / strand-g6-soc-environment — 'Vegetation Zones, Forest Conservation & Wildlife Habitats' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-soc-u5` | la-social-g6 / strand-g6-soc-people-culture — 'Language Groups, Historical Migrations & Population in Eastern Africa' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-soc-u6` | la-social-g6 / strand-g6-soc-people-culture — 'Cultural Heritage, Social Systems, Age Sets & Indigenous Ceremonies' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-soc-u7` | la-social-g6 / strand-g6-soc-resources — 'Agriculture, Cash Crops, Dairy Farming & Pastoralism in Eastern Africa' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-soc-u8` | la-social-g6 / strand-g6-soc-resources — 'Mining, Forestry, Fisheries, Transport & EAC Regional Trade' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-soc-u9` | la-social-g6 / strand-g6-soc-citizenship — 'Traditional Leadership, Early Contacts & The Struggle for Independence' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-soc-u10` | la-social-g6 / strand-g6-soc-citizenship — 'Citizenship, Democracy, Kenya Government & National Cohesion' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ca-u1` | la-creative-g6 / strand-g6-ca-art — 'Drawing, Linear Perspective, Proportion & Cross-Hatching' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ca-u2` | la-creative-g6 / strand-g6-ca-art — 'Painting, Colour Harmony, Monoprinting & Graphic Design' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ca-u3` | la-creative-g6 / strand-g6-ca-art — 'Clay Modeling, Pinch/Coil/Slab Ceramics, Firing & Sculpture' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ca-u4` | la-creative-g6 / strand-g6-ca-art — 'Indigenous African Crafts: Weaving, Leatherwork, Beadwork & Puppetry' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ca-u5` | la-creative-g6 / strand-g6-ca-music — 'Elements of Music, Staff Notation, Sol-fa Pitch & Patriotic Songs' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ca-u6` | la-creative-g6 / strand-g6-ca-music — 'Traditional Musical Instruments of Eastern Africa: Classification & Performance' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ca-u7` | la-creative-g6 / strand-g6-ca-music — 'East African Folk Songs, Creative Dance Choreography & Costumes' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ca-u8` | la-creative-g6 / strand-g6-ca-sports — 'Track Athletics: Sprints, Relay Baton Exchange & Middle Distance Running' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ca-u9` | la-creative-g6 / strand-g6-ca-sports — 'Field Events & Ball Games: Long Jump, Football, Netball & Volleyball' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ca-u10` | la-creative-g6 / strand-g6-ca-sports — 'Gymnastics, Rope Skipping, Water Safety & Sports First Aid' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-cre-u1` | la-cre-g6 / strand-g6-cre-creation — 'Human Responsibility in God’s Creation & Ecosystem Care' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-cre-u2` | la-cre-g6 / strand-g6-cre-creation — 'Stewardship of Personal Talents & Ethical Digital Living' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-cre-u3` | la-cre-g6 / strand-g6-cre-bible — 'The Bible as a Guide in Daily Life & Translations in Kenya' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-cre-u4` | la-cre-g6 / strand-g6-cre-bible — 'Old Testament Heroes of Faith, Courage & Servant Leadership' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-cre-u5` | la-cre-g6 / strand-g6-cre-jesus — 'Teachings of Jesus: The Beatitudes & Kingdom Righteousness' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-cre-u6` | la-cre-g6 / strand-g6-cre-jesus — 'Parables of Mercy, Forgiveness, Accountability & Kingdom Life' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-cre-u7` | la-cre-g6 / strand-g6-cre-jesus — 'The Holy Spirit & the Early Church’s Mission of Unity & Service' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-cre-u8` | la-cre-g6 / strand-g6-cre-living — 'Christian Family Values, Friendship, Self-Control & Mental Well-being' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-cre-u9` | la-cre-g6 / strand-g6-cre-living — 'Justice, Integrity & Fighting Corruption in Society' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-cre-u10` | la-cre-g6 / strand-g6-cre-living — 'Peace, National Cohesion & Inter-religious Harmony in Kenya' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ire-u1` | la-ire-g6 / strand-g6-ire-quran — 'Surah Al-Zalzalah & Surah Al-Adiyat: Accountability & Ingratitude' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ire-u2` | la-ire-g6 / strand-g6-ire-quran — 'Surah Al-Qadr & Surah Al-Tin: Divine Honor & Human Dignity' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ire-u3` | la-ire-g6 / strand-g6-ire-quran — 'Prophetic Hadith on Truthfulness, Guarding the Tongue & Sincere Advice' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ire-u4` | la-ire-g6 / strand-g6-ire-sirah — 'The Year of Sorrow, Ta’if Trials & The Miraculous Isra wal-Mi’raj' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ire-u5` | la-ire-g6 / strand-g6-ire-sirah — 'Pledges of Aqabah, Hijrah to Madinah & Constitution of Madinah' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ire-u6` | la-ire-g6 / strand-g6-ire-ibadah — 'Pillars of Iman: Yawm al-Qiyamah (The Last Day) & Divine Decree (Al-Qadar)' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ire-u7` | la-ire-g6 / strand-g6-ire-ibadah — 'Swalatul Musafir (Traveler’s Prayer) & Swalatul Janazah (Funeral Prayer)' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ire-u8` | la-ire-g6 / strand-g6-ire-ibadah — 'Hajj & Umrah: Pillars, Rites, Spiritual Dimensions & Global Brotherhood' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ire-u9` | la-ire-g6 / strand-g6-ire-akhlaq — 'Islamic Financial Ethics & Muamalat: Halal Earnings vs. Riba, Anti-Bribery & Fair Trade' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-ire-u10` | la-ire-g6 / strand-g6-ire-akhlaq — 'Environmental Ethics, Peaceful Coexistence & Nation Building in Kenya' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-hre-u1` | la-hre-g6 / strand-g6-hre-paramatma — 'Paramatma: Attributes, Omnipresence & The Trimurti (Brahma, Vishnu, Shiva)' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-hre-u2` | la-hre-g6 / strand-g6-hre-paramatma — 'The Law of Karma, Rebirth (Samsara) & Spiritual Liberation (Moksha)' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-hre-u3` | la-hre-g6 / strand-g6-hre-scriptures — 'The Bhagavad Gita: Kurukshetra, Nishkama Karma & Equanimity (Samatvam)' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-hre-u4` | la-hre-g6 / strand-g6-hre-scriptures — 'The Ramayana: Dharma, Loyalty, Servant Leadership & Triumph over Ego' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-hre-u5` | la-hre-g6 / strand-g6-hre-scriptures — 'Sacred Vedic Mantras & Prayers: Mahamrityunjaya, Pavamana & Shanti Mantras' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-hre-u6` | la-hre-g6 / strand-g6-hre-virtues — 'The Five Niyamas: Personal Observances for Character & Self-Purification' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-hre-u7` | la-hre-g6 / strand-g6-hre-virtues — 'Ashtanga Yoga Basics: Asanas, Pranayama & Mental Concentration (Dharana)' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-hre-u8` | la-hre-g6 / strand-g6-hre-virtues — 'Vasudhaiva Kutumbakam & Environmental Stewardship: Prakriti, Sacred Flora & Fauna' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-hre-u9` | la-hre-g6 / strand-g6-hre-festivals — 'Sacred Festivals: Diwali, Annakut, Holi, Navratri & Spiritual Symbolism' has 0 learning outcomes |
| `sub_strands` | `grade-6` | `substrand-g6-hre-u10` | la-hre-g6 / strand-g6-hre-festivals — 'Sewa (Selfless Service), Inter-religious Harmony & Kenyan Nation Building' has 0 learning outcomes |

### `UNVERIFIED_PLACEHOLDER_CITATION` (1080 rows)

Every backfilled Grades 3–6 row currently carries the placeholder `source_reference`: `"Backfilled from Jifuno Grades 3-6 registry (pending KICD page citation)"`.

| Table | Grade | Failing Count | Sample Row IDs |
|---|---|---:|---|
| `learning_outcomes` | `grade-3` | 124 | `lo-g3-math-u3-01`, `lo-g3-math-u3-02`, `lo-g3-math-u4-01`, `lo-g3-math-u4-02` … (+120 more) |
| `learning_outcomes` | `grade-4` | 268 | `lo-mult-01`, `lo-frac-01`, `lo-curr-01`, `lo-germ-01` … (+264 more) |
| `learning_outcomes` | `grade-5` | 186 | `lo-g5-math-u1-1`, `lo-g5-math-u1-2`, `lo-g5-math-u1-3`, `lo-g5-math-u2-1` … (+182 more) |
| `strands` | `grade-3` | 27 | `strand-g3-math-numbers`, `strand-g3-math-measurement`, `strand-g3-math-geometry`, `strand-g3-eng-listening` … (+23 more) |
| `strands` | `grade-4` | 37 | `strand-math-numbers`, `strand-math-money`, `strand-math-geometry`, `strand-sci-living` … (+33 more) |
| `strands` | `grade-5` | 39 | `strand-g5-math-numbers`, `strand-g5-math-measurement`, `strand-g5-math-geometry`, `strand-g5-math-data` … (+35 more) |
| `strands` | `grade-6` | 39 | `strand-g6-math-numbers`, `strand-g6-math-measurement`, `strand-g6-math-geometry`, `strand-g6-math-data` … (+35 more) |
| `sub_strands` | `grade-3` | 62 | `substrand-g3-math-u3`, `substrand-g3-math-u4`, `substrand-g3-math-u5`, `substrand-g3-math-u6` … (+58 more) |
| `sub_strands` | `grade-4` | 94 | `substrand-multiplication`, `substrand-fractions`, `substrand-currency`, `substrand-germination` … (+90 more) |
| `sub_strands` | `grade-5` | 102 | `substrand-g5-math-u1`, `substrand-g5-math-u2`, `substrand-g5-math-u3`, `substrand-g5-math-u4` … (+98 more) |
| `sub_strands` | `grade-6` | 102 | `substrand-g6-math-u1`, `substrand-g6-math-u2`, `substrand-g6-math-u3`, `substrand-g6-math-u4` … (+98 more) |
