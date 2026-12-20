/**
 * Quick Placement / Level Check Questions Service (Grades 1–9)
 * Curates grade-aware Kenyan CBC/CBE onboarding diagnostic questions
 * tailored to each grade from Grade 1 through Grade 9.
 *
 * Security note:
 * In browser production builds, `scripts/viteStripAnswerKeysPlugin.ts` strips
 * `correctOptionId` and `explanation` from this module so zero answer keys are
 * shipped to the browser. On the server (`POST /api/onboarding/check-answer`)
 * and in Node tests, full answer keys remain intact for authoritative grading.
 */

import { Question } from '../types/cbe.js';
import { ALL_CURRICULUM_GRADES, normalizeContentQuestion, hasUsableAnswerKey } from '../data/curriculum/index.js';

export type CanonicalGradeId =
  | 'grade-1'
  | 'grade-2'
  | 'grade-3'
  | 'grade-4'
  | 'grade-5'
  | 'grade-6'
  | 'grade-7'
  | 'grade-8'
  | 'grade-9';

export function normalizeOnboardingGradeId(gradeId?: string): CanonicalGradeId {
  const raw = String(gradeId || '').trim().toLowerCase().replace(/_/g, '-');
  const match = raw.match(/([1-9])/);
  if (match) {
    return `grade-${match[1]}` as CanonicalGradeId;
  }
  return 'grade-3';
}

function matchesInterest(subjectId: string, subjectTitle: string, interestId?: string): boolean {
  if (!interestId) return true;
  const sId = subjectId.toLowerCase();
  const sTitle = subjectTitle.toLowerCase();
  const key = interestId.toLowerCase();

  if (key === 'math') {
    return sId.includes('math') || sTitle.includes('math') || sTitle.includes('hisabati');
  }
  if (key === 'english') {
    return sId.includes('eng') || sTitle.includes('english') || sTitle.includes('kiingereza');
  }
  if (key === 'kiswahili') {
    return sId.includes('kisw') || sTitle.includes('kiswahili');
  }
  if (key === 'science') {
    return sId.includes('sci') || sId.includes('env') || sTitle.includes('science') || sTitle.includes('sayansi') || sTitle.includes('mazingira');
  }
  if (key === 'social') {
    return sId.includes('soc') || sId.includes('agri') || sTitle.includes('social') || sTitle.includes('jamii') || sTitle.includes('kilimo');
  }

  return sId.includes(key) || sTitle.includes(key);
}

/**
 * Dedicated Kenyan CBC/CBE Quick Check question bank for Grades 1–9.
 * Every grade has 3 distinct, age-calibrated questions (Mathematics, English, Kiswahili)
 * progressing from Lower Primary (G1–3) to Upper Primary (G4–6) to Junior School (G7–9).
 */
const GRADE_QUICK_CHECK_BANKS: Record<CanonicalGradeId, Question[]> = {
  'grade-1': [
    {
      id: 'quick-check-grade-1-math',
      subStrandId: 'g1-math-numbers',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Amina has 3 mangoes. Her brother gives her 2 more. How many mangoes does she have now?',
      swahiliPrompt: 'Amina ana maembe 3. Kaka yake akampa mengine 2. Ana maembe mangapi sasa?',
      difficulty: 'BEGINNER',
      options: [
        { id: 'opt-g1-m-5', text: '5 mangoes' },
        { id: 'opt-g1-m-4', text: '4 mangoes' },
        { id: 'opt-g1-m-6', text: '6 mangoes' }
      ],
      correctOptionId: 'opt-g1-m-5',
      explanation: '3 mangoes plus 2 mangoes makes 5 mangoes.',
      swahiliExplanation: 'Maembe 3 kuongeza maembe 2 ni maembe 5.',
      socraticHint: 'Count 2 steps forward from 3: 4, 5.',
      kenyanCulturalContext: 'Mangoes are a favourite fruit in Kenyan homes and markets.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-1-eng',
      subStrandId: 'g1-eng-greetings',
      type: 'MULTIPLE_CHOICE',
      prompt: 'What do you say to your teacher when you arrive at school in the morning?',
      swahiliPrompt: 'Unamwambiaje mwalimu wako ukifika shuleni asubuhi?',
      difficulty: 'BEGINNER',
      options: [
        { id: 'opt-g1-e-gm', text: 'Good morning, teacher!' },
        { id: 'opt-g1-e-gn', text: 'Good night, teacher!' },
        { id: 'opt-g1-e-bye', text: 'Goodbye, desk!' }
      ],
      correctOptionId: 'opt-g1-e-gm',
      explanation: 'We say "Good morning" to greet politely in the morning.',
      swahiliExplanation: 'Tunasema "Good morning" kusalimia kwa heshima asubuhi.',
      socraticHint: 'Think about the polite greeting we use when the sun rises.',
      kenyanCulturalContext: 'Polite morning greetings start every primary school day in Kenya.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-1-kisw',
      subStrandId: 'g1-kisw-salamu',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Mwalimu akikuambia "Hujambo!", unajibu vipi?',
      swahiliPrompt: 'Mwalimu akikuambia "Hujambo!", unajibu vipi?',
      difficulty: 'BEGINNER',
      options: [
        { id: 'opt-g1-k-sijambo', text: 'Sijambo!' },
        { id: 'opt-g1-k-kwaheri', text: 'Kwaheri!' },
        { id: 'opt-g1-k-samahani', text: 'Samahani!' }
      ],
      correctOptionId: 'opt-g1-k-sijambo',
      explanation: 'Ukisalimiwa "Hujambo!", jibu sahihi ni "Sijambo!".',
      swahiliExplanation: 'Ukisalimiwa "Hujambo!", jibu sahihi ni "Sijambo!".',
      socraticHint: 'Ni jibu la heshima linalomaanisha uko salama.',
      kenyanCulturalContext: 'Salamu ya Hujambo na Sijambo hutumika kote nchini Kenya.',
      sourceType: 'CURRICULUM_ALIGNED'
    }
  ],
  'grade-2': [
    {
      id: 'quick-check-grade-2-math',
      subStrandId: 'g2-math-addition',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Baraka counts 14 red beads and 5 blue beads. How many beads are there altogether?',
      swahiliPrompt: 'Baraka anahesabu shanga 14 nyekundu na shanga 5 za buluu. Kuna shanga ngapi kwa jumla?',
      difficulty: 'BEGINNER',
      options: [
        { id: 'opt-g2-m-19', text: '19 beads' },
        { id: 'opt-g2-m-18', text: '18 beads' },
        { id: 'opt-g2-m-20', text: '20 beads' }
      ],
      correctOptionId: 'opt-g2-m-19',
      explanation: '14 + 5 = 19 beads altogether.',
      swahiliExplanation: '14 + 5 = shanga 19 kwa jumla.',
      socraticHint: 'Add 4 + 5 in the ones place, then keep the 1 ten.',
      kenyanCulturalContext: 'Colourful beads are used in Kenyan beadwork and counting games.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-2-eng',
      subStrandId: 'g2-eng-plurals',
      type: 'MULTIPLE_CHOICE',
      prompt: 'One book, two ____. Choose the correct word.',
      swahiliPrompt: 'Chagua neno sahihi la wingi: One book, two ____.',
      difficulty: 'BEGINNER',
      options: [
        { id: 'opt-g2-e-books', text: 'books' },
        { id: 'opt-g2-e-bookes', text: 'bookes' },
        { id: 'opt-g2-e-book', text: 'book' }
      ],
      correctOptionId: 'opt-g2-e-books',
      explanation: 'We add -s to "book" to make the plural "books".',
      swahiliExplanation: 'Tunaongeza -s kwenye "book" kupata wingi "books".',
      socraticHint: 'Most naming words add -s when there is more than one.',
      kenyanCulturalContext: 'Learners share storybooks in Kenyan Grade 2 reading corners.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-2-kisw',
      subStrandId: 'g2-kisw-msamiati',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Neno "kitabu" kwa wingi ni lipi?',
      swahiliPrompt: 'Neno "kitabu" kwa wingi ni lipi?',
      difficulty: 'BEGINNER',
      options: [
        { id: 'opt-g2-k-vitabu', text: 'vitabu' },
        { id: 'opt-g2-k-matabu', text: 'matabu' },
        { id: 'opt-g2-k-mitabu', text: 'mitabu' }
      ],
      correctOptionId: 'opt-g2-k-vitabu',
      explanation: 'Nomino za ngeli ya KI-VI hubadilika kutoka ki- kwenda vi-: kitabu → vitabu.',
      swahiliExplanation: 'Nomino za ngeli ya KI-VI hubadilika kutoka ki- kwenda vi-: kitabu → vitabu.',
      socraticHint: 'Badilisha silabi "ki-" iwe "vi-".',
      kenyanCulturalContext: 'Wanafunzi wa Gredi ya 2 hujifunza umoja na wingi wa vitu vya darasani.',
      sourceType: 'CURRICULUM_ALIGNED'
    }
  ],
  'grade-3': [
    {
      id: 'quick-check-grade-3-math',
      subStrandId: 'g3-math-money',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Wanjiku has KSh 50. She buys a pencil for KSh 20. How much change does she get?',
      swahiliPrompt: 'Wanjiku ana KSh 50. Ananunua penseli ya KSh 20. Atarudishiwa chenji ya pesa ngapi?',
      difficulty: 'EASY',
      options: [
        { id: 'opt-g3-m-30', text: 'KSh 30' },
        { id: 'opt-g3-m-25', text: 'KSh 25' },
        { id: 'opt-g3-m-70', text: 'KSh 70' }
      ],
      correctOptionId: 'opt-g3-m-30',
      explanation: 'KSh 50 minus KSh 20 leaves KSh 30 in change.',
      swahiliExplanation: 'KSh 50 kutoa KSh 20 inabaki KSh 30.',
      socraticHint: 'Subtract 20 from 50 to find the remaining shillings.',
      kenyanCulturalContext: 'Practising Kenyan shilling change prepares learners for everyday shopping.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-3-eng',
      subStrandId: 'g3-eng-verbs',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Which word is the action word (verb) in this sentence: "Otieno kicks the football."?',
      swahiliPrompt: 'Ni neno lipi ni kitendo (verb) katika sentensi: "Otieno kicks the football."?',
      difficulty: 'EASY',
      options: [
        { id: 'opt-g3-e-kicks', text: 'kicks' },
        { id: 'opt-g3-e-football', text: 'football' },
        { id: 'opt-g3-e-otieno', text: 'Otieno' }
      ],
      correctOptionId: 'opt-g3-e-kicks',
      explanation: '"Kicks" tells us the action Otieno is doing.',
      swahiliExplanation: '"Kicks" ni neno linaloonyesha kitendo anachofanya Otieno.',
      socraticHint: 'Ask yourself: what is Otieno doing?',
      kenyanCulturalContext: 'Football is a popular school game across Kenya.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-3-kisw',
      subStrandId: 'g3-kisw-adabu',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Rafiki yako akikupa zawadi, unapaswa kumwambia nini?',
      swahiliPrompt: 'Rafiki yako akikupa zawadi, unapaswa kumwambia nini?',
      difficulty: 'EASY',
      options: [
        { id: 'opt-g3-k-asante', text: 'Asante sana!' },
        { id: 'opt-g3-k-pole', text: 'Pole sana!' },
        { id: 'opt-g3-k-karibu', text: 'Kwaheri!' }
      ],
      correctOptionId: 'opt-g3-k-asante',
      explanation: 'Tunasema "Asante sana!" kuonyesha shukrani tunapopewa zawadi au msaada.',
      swahiliExplanation: 'Tunasema "Asante sana!" kuonyesha shukrani tunapopewa zawadi au msaada.',
      socraticHint: 'Ni neno la shukrani kwa Kiswahili.',
      kenyanCulturalContext: 'Maneno ya adabu hujenga heshima katika jamii ya Kenya.',
      sourceType: 'CURRICULUM_ALIGNED'
    }
  ],
  'grade-4': [
    {
      id: 'quick-check-grade-4-math',
      subStrandId: 'g4-math-multiplication',
      type: 'MULTIPLE_CHOICE',
      prompt: 'A Grade 4 classroom in Kisumu has 6 rows of desks with 4 desks in each row. How many desks are there in total?',
      swahiliPrompt: 'Darasa la Gredi ya 4 mjini Kisumu lina safu 6 za madawati na kila safu ina madawati 4. Kuna madawati mangapi kwa jumla?',
      difficulty: 'EASY',
      options: [
        { id: 'opt-g4-m-24', text: '24 desks' },
        { id: 'opt-g4-m-10', text: '10 desks' },
        { id: 'opt-g4-m-20', text: '20 desks' },
        { id: 'opt-g4-m-28', text: '28 desks' }
      ],
      correctOptionId: 'opt-g4-m-24',
      explanation: '6 rows × 4 desks per row = 24 desks in total.',
      swahiliExplanation: 'Safu 6 × madawati 4 = madawati 24 kwa jumla.',
      socraticHint: 'Multiply 6 by 4, or add 4 six times.',
      kenyanCulturalContext: 'Grade 4 CBC Mathematics builds fluency in multiplication arrays.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-4-eng',
      subStrandId: 'g4-eng-tenses',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Choose the correct past-tense verb: "Yesterday, Zawadi ____ her homework before dinner."',
      swahiliPrompt: 'Chagua kitenzi sahihi cha wakati uliopita: "Yesterday, Zawadi ____ her homework before dinner."',
      difficulty: 'EASY',
      options: [
        { id: 'opt-g4-e-finished', text: 'finished' },
        { id: 'opt-g4-e-finishes', text: 'finishes' },
        { id: 'opt-g4-e-finishing', text: 'finishing' },
        { id: 'opt-g4-e-finish', text: 'finish' }
      ],
      correctOptionId: 'opt-g4-e-finished',
      explanation: '"Yesterday" signals the simple past tense, so we use "finished".',
      swahiliExplanation: 'Neno "Yesterday" linaonyesha wakati uliopita, hivyo tunatumia "finished".',
      socraticHint: 'Look at the time word "Yesterday" at the start of the sentence.',
      kenyanCulturalContext: 'Upper Primary CBC English strengthens accurate tense use in daily writing.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-4-kisw',
      subStrandId: 'g4-kisw-ngeli',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Kamilisha sentensi hii kwa usahihi (Ngeli ya M-MI): "Mti mrefu ____ shambani."',
      swahiliPrompt: 'Kamilisha sentensi hii kwa usahihi (Ngeli ya M-MI): "Mti mrefu ____ shambani."',
      difficulty: 'EASY',
      options: [
        { id: 'opt-g4-k-umeota', text: 'umeota' },
        { id: 'opt-g4-k-imeota', text: 'imeota' },
        { id: 'opt-g4-k-kimeota', text: 'kimeota' },
        { id: 'opt-g4-k-limeota', text: 'limeota' }
      ],
      correctOptionId: 'opt-g4-k-umeota',
      explanation: 'Katika ngeli ya M-MI (umoja), kiambishi cha ngeli ni u-: "Mti mrefu umeota".',
      swahiliExplanation: 'Katika ngeli ya M-MI (umoja), kiambishi cha ngeli ni u-: "Mti mrefu umeota".',
      socraticHint: 'Mti mmoja huchukua kiambishi "u-".',
      kenyanCulturalContext: 'Upandaji wa miti ni sehemu muhimu ya utunzaji mazingira nchini Kenya.',
      sourceType: 'CURRICULUM_ALIGNED'
    }
  ],
  'grade-5': [
    {
      id: 'quick-check-grade-5-math',
      subStrandId: 'g5-math-fractions',
      type: 'MULTIPLE_CHOICE',
      prompt: 'A farmer in Machakos harvested 20 oranges and packed 3/4 of them for the market. How many oranges did she pack?',
      swahiliPrompt: 'Mkulima wa Machakos alivuna machungwa 20 na kufunga 3/4 yake kwa soko. Alifunga machungwa mangapi?',
      difficulty: 'MEDIUM',
      options: [
        { id: 'opt-g5-m-15', text: '15 oranges' },
        { id: 'opt-g5-m-12', text: '12 oranges' },
        { id: 'opt-g5-m-5', text: '5 oranges' },
        { id: 'opt-g5-m-16', text: '16 oranges' }
      ],
      correctOptionId: 'opt-g5-m-15',
      explanation: '1/4 of 20 is 5, so 3/4 of 20 is 3 × 5 = 15 oranges.',
      swahiliExplanation: '1/4 ya 20 ni 5, kwa hivyo 3/4 ya 20 ni 3 × 5 = machungwa 15.',
      socraticHint: 'First divide 20 by 4 to find one quarter, then multiply by 3.',
      kenyanCulturalContext: 'Machakos County is well known for fruit farming in Kenya.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-5-eng',
      subStrandId: 'g5-eng-conjunctions',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Choose the best conjunction: "We carried our umbrellas ____ dark rain clouds were gathering over the hills."',
      swahiliPrompt: 'Chagua kiunganishi bora: "We carried our umbrellas ____ dark rain clouds were gathering over the hills."',
      difficulty: 'MEDIUM',
      options: [
        { id: 'opt-g5-e-because', text: 'because' },
        { id: 'opt-g5-e-but', text: 'but' },
        { id: 'opt-g5-e-or', text: 'or' },
        { id: 'opt-g5-e-unless', text: 'unless' }
      ],
      correctOptionId: 'opt-g5-e-because',
      explanation: '"Because" connects an action to the reason why it happened.',
      swahiliExplanation: '"Because" huunganisha kitendo na sababu yake.',
      socraticHint: 'Does the second part give a reason or a contrast?',
      kenyanCulturalContext: 'Long rains (Masika) are a familiar seasonal pattern across Kenya.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-5-kisw',
      subStrandId: 'g5-kisw-methali',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Kamilisha methali hii ya Kiswahili: "Haraka haraka ____."',
      swahiliPrompt: 'Kamilisha methali hii ya Kiswahili: "Haraka haraka ____."',
      difficulty: 'MEDIUM',
      options: [
        { id: 'opt-g5-k-baraka', text: 'haina baraka' },
        { id: 'opt-g5-k-haraka', text: 'huleta faida' },
        { id: 'opt-g5-k-nguvu', text: 'ni nguvu' },
        { id: 'opt-g5-k-salamu', text: 'huleta amani' }
      ],
      correctOptionId: 'opt-g5-k-baraka',
      explanation: '"Haraka haraka haina baraka" hutufunza kufanya kazi kwa utulivu na umakini.',
      swahiliExplanation: '"Haraka haraka haina baraka" hutufunza kufanya kazi kwa utulivu na umakini.',
      socraticHint: 'Methali hii inahimiza utulivu badala ya pupa.',
      kenyanCulturalContext: 'Methali za Kiswahili huimarisha hekima na maadili katika mtaala wa CBC.',
      sourceType: 'CURRICULUM_ALIGNED'
    }
  ],
  'grade-6': [
    {
      id: 'quick-check-grade-6-math',
      subStrandId: 'g6-math-percentages',
      type: 'MULTIPLE_CHOICE',
      prompt: 'A school bookshop in Nakuru offers a 25% discount on a textbook priced at KSh 400. How much money do you save?',
      swahiliPrompt: 'Duka la vitabu mjini Nakuru linatoa punguzo la 25% kwa kitabu cha KSh 400. Unaokoa pesa ngapi?',
      difficulty: 'MEDIUM',
      options: [
        { id: 'opt-g6-m-100', text: 'KSh 100' },
        { id: 'opt-g6-m-75', text: 'KSh 75' },
        { id: 'opt-g6-m-25', text: 'KSh 25' },
        { id: 'opt-g6-m-300', text: 'KSh 300' }
      ],
      correctOptionId: 'opt-g6-m-100',
      explanation: '25% is 1/4, and 1/4 of KSh 400 is KSh 100 saved.',
      swahiliExplanation: '25% ni robo (1/4), na robo ya KSh 400 ni KSh 100.',
      socraticHint: 'Remember that 25% is the same as dividing by 4.',
      kenyanCulturalContext: 'Grade 6 KPSEA readiness includes percentages and everyday Kenyan currency.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-6-eng',
      subStrandId: 'g6-eng-vocabulary',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Choose the word closest in meaning to "conserve" in: "Kenyan communities work together to conserve water."',
      swahiliPrompt: 'Chagua neno lenye maana sawa na "conserve" katika: "Kenyan communities work together to conserve water."',
      difficulty: 'MEDIUM',
      options: [
        { id: 'opt-g6-e-protect', text: 'protect and save' },
        { id: 'opt-g6-e-waste', text: 'waste quickly' },
        { id: 'opt-g6-e-ignore', text: 'ignore completely' },
        { id: 'opt-g6-e-boil', text: 'boil repeatedly' }
      ],
      correctOptionId: 'opt-g6-e-protect',
      explanation: 'To conserve means to protect and use a resource carefully so it is not wasted.',
      swahiliExplanation: '"Conserve" inamaanisha kutunza na kuhifadhi rasilimali bila kupoteza.',
      socraticHint: 'Think about what communities do with water during a dry season.',
      kenyanCulturalContext: 'Water conservation is a core Grade 6 CBC citizenship and science theme.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-6-kisw',
      subStrandId: 'g6-kisw-nyakati',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Badilisha sentensi hii iwe katika wakati ujao: "Wanafunzi wanasoma vitabu."',
      swahiliPrompt: 'Badilisha sentensi hii iwe katika wakati ujao: "Wanafunzi wanasoma vitabu."',
      difficulty: 'MEDIUM',
      options: [
        { id: 'opt-g6-k-watasoma', text: 'Wanafunzi watasoma vitabu.' },
        { id: 'opt-g6-k-walisoma', text: 'Wanafunzi walisoma vitabu.' },
        { id: 'opt-g6-k-wamesoma', text: 'Wanafunzi wamesoma vitabu.' },
        { id: 'opt-g6-k-husoma', text: 'Wanafunzi husoma vitabu.' }
      ],
      correctOptionId: 'opt-g6-k-watasoma',
      explanation: 'Kiambishi "-ta-" huonyesha wakati ujao: "watasoma".',
      swahiliExplanation: 'Kiambishi "-ta-" huonyesha wakati ujao: "watasoma".',
      socraticHint: 'Ni kiambishi kipi cha wakati huonyesha jambo litakalofanyika baadaye?',
      kenyanCulturalContext: 'Matumizi sahihi ya nyakati ni nguzo kuu ya Kiswahili Gredi ya 6.',
      sourceType: 'CURRICULUM_ALIGNED'
    }
  ],
  'grade-7': [
    {
      id: 'quick-check-grade-7-math',
      subStrandId: 'g7-math-algebra',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Solve the linear equation for x: 3x + 4 = 19',
      swahiliPrompt: 'Tatua mlinganyo huu kutafuta thamani ya x: 3x + 4 = 19',
      difficulty: 'MEDIUM',
      options: [
        { id: 'opt-g7-m-5', text: 'x = 5' },
        { id: 'opt-g7-m-7', text: 'x = 7' },
        { id: 'opt-g7-m-15', text: 'x = 15' },
        { id: 'opt-g7-m-3', text: 'x = 3' }
      ],
      correctOptionId: 'opt-g7-m-5',
      explanation: 'Subtract 4 from both sides to get 3x = 15, then divide by 3 so x = 5.',
      swahiliExplanation: 'Toa 4 pande zote kupata 3x = 15, kisha gawanya kwa 3 kupata x = 5.',
      socraticHint: 'Undo +4 first, then undo multiplying by 3.',
      kenyanCulturalContext: 'Grade 7 Junior School Mathematics introduces linear algebraic equations.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-7-eng',
      subStrandId: 'g7-eng-clauses',
      type: 'MULTIPLE_CHOICE',
      prompt: 'In the sentence "Although the matatu was delayed by rain, the debate team arrived on time," what role does "Although" play?',
      swahiliPrompt: 'Katika sentensi "Although the matatu was delayed by rain, the debate team arrived on time," neno "Although" lina jukumu gani?',
      difficulty: 'MEDIUM',
      options: [
        { id: 'opt-g7-e-sub', text: 'Subordinating conjunction introducing a contrast' },
        { id: 'opt-g7-e-prep', text: 'Preposition showing physical location' },
        { id: 'opt-g7-e-noun', text: 'Collective noun naming the team' },
        { id: 'opt-g7-e-interj', text: 'Interjection showing sudden surprise' }
      ],
      correctOptionId: 'opt-g7-e-sub',
      explanation: '"Although" is a subordinating conjunction that links a contrasting dependent clause to the main clause.',
      swahiliExplanation: '"Although" ni kiunganishi kinachoonyesha tofauti kati ya vishazi viwili.',
      socraticHint: 'Notice how the two parts of the sentence contrast with each other.',
      kenyanCulturalContext: 'Junior School English focuses on complex sentences and clear argumentation.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-7-kisw',
      subStrandId: 'g7-kisw-methali',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Maana ya methali "Asiyefunzwa na mamaye hufunzwa na ulimwengu" ni ipi?',
      swahiliPrompt: 'Maana ya methali "Asiyefunzwa na mamaye hufunzwa na ulimwengu" ni ipi?',
      difficulty: 'MEDIUM',
      options: [
        { id: 'opt-g7-k-adabu', text: 'Mtu asiyesikia ushauri wa wazazi hujifunza kupitia matatizo ya maisha.' },
        { id: 'opt-g7-k-safari', text: 'Kila mwanafunzi anapaswa kusafiri nje ya nchi kusoma.' },
        { id: 'opt-g7-k-michezo', text: 'Michezo ni muhimu kuliko masomo ya darasani.' },
        { id: 'opt-g7-k-biashara', text: 'Wazazi hawapaswi kuwapa watoto wao ushauri.' }
      ],
      correctOptionId: 'opt-g7-k-adabu',
      explanation: 'Methali hii huonya kuwa anayepuuza malezi mema nyumbani atakumbana na mafunzo magumu maishani.',
      swahiliExplanation: 'Methali hii huonya kuwa anayepuuza malezi mema nyumbani atakumbana na mafunzo magumu maishani.',
      socraticHint: 'Fikiria kinachomtokea mtu anayepuuza ushauri mwema nyumbani.',
      kenyanCulturalContext: 'Uchambuzi wa methali ni sehemu muhimu ya Kiswahili Gredi ya 7.',
      sourceType: 'CURRICULUM_ALIGNED'
    }
  ],
  'grade-8': [
    {
      id: 'quick-check-grade-8-math',
      subStrandId: 'g8-math-scale-ratio',
      type: 'MULTIPLE_CHOICE',
      prompt: 'On a map of Nairobi County, 1 cm represents 5 km. What actual distance is represented by 3.5 cm?',
      swahiliPrompt: 'Kwenye ramani ya Kaunti ya Nairobi, sm 1 inawakilisha km 5. Umbali halisi wa sm 3.5 ni upi?',
      difficulty: 'ADVANCED',
      options: [
        { id: 'opt-g8-m-175', text: '17.5 km' },
        { id: 'opt-g8-m-85', text: '8.5 km' },
        { id: 'opt-g8-m-15', text: '15.0 km' },
        { id: 'opt-g8-m-35', text: '35.0 km' }
      ],
      correctOptionId: 'opt-g8-m-175',
      explanation: '3.5 × 5 km = 17.5 km.',
      swahiliExplanation: '3.5 × km 5 = km 17.5.',
      socraticHint: 'Multiply 3 × 5 = 15, then add half of 5 (2.5).',
      kenyanCulturalContext: 'Scale drawing and proportional reasoning connect Grade 8 Math and Social Studies.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-8-eng',
      subStrandId: 'g8-eng-register',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Which sentence uses the most appropriate formal tone for a Grade 8 Integrated Science lab report?',
      swahiliPrompt: 'Ni sentensi ipi ina toni rasmi inayofaa ripoti ya maabara ya Sayansi Jumuishi Gredi ya 8?',
      difficulty: 'ADVANCED',
      options: [
        { id: 'opt-g8-e-formal', text: 'The solution changed from blue to brick-red after heating for three minutes.' },
        { id: 'opt-g8-e-slang', text: 'Whoa, the liquid turned super red really fast when we warmed it up!' },
        { id: 'opt-g8-e-vague', text: 'Stuff happened to the colour and it looked kinda different.' },
        { id: 'opt-g8-e-chat', text: 'Tbh it went red lol after a bit.' }
      ],
      correctOptionId: 'opt-g8-e-formal',
      explanation: 'Formal scientific writing is objective, precise, and free of slang or vague wording.',
      swahiliExplanation: 'Uandishi rasmi wa kisayansi hutumia lugha sahihi, wazi, na isiyo na misimu.',
      socraticHint: 'Look for precise observations without exclamation marks or casual slang.',
      kenyanCulturalContext: 'Grade 8 CBC learners write structured lab reports in Integrated Science.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-8-kisw',
      subStrandId: 'g8-kisw-vinyume',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Chagua kinyume sahihi cha neno "ukarimu":',
      swahiliPrompt: 'Chagua kinyume sahihi cha neno "ukarimu":',
      difficulty: 'ADVANCED',
      options: [
        { id: 'opt-g8-k-ubakhili', text: 'ubakhili' },
        { id: 'opt-g8-k-upole', text: 'upole' },
        { id: 'opt-g8-k-ujasiri', text: 'ujasiri' },
        { id: 'opt-g8-k-uaminifu', text: 'uaminifu' }
      ],
      correctOptionId: 'opt-g8-k-ubakhili',
      explanation: 'Ukarimu ni moyo wa kutoa; kinyume chake ni ubakhili (uchoyo).',
      swahiliExplanation: 'Ukarimu ni moyo wa kutoa; kinyume chake ni ubakhili (uchoyo).',
      socraticHint: 'Fikiria sifa ya mtu asiyependa kusaidia au kushiriki alicho nacho.',
      kenyanCulturalContext: 'Msamiati wa vinyume huimarisha uelewa wa lugha katika Gredi ya 8.',
      sourceType: 'CURRICULUM_ALIGNED'
    }
  ],
  'grade-9': [
    {
      id: 'quick-check-grade-9-math',
      subStrandId: 'g9-math-linear-equations',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Solve for x: 2(x - 3) = x + 5',
      swahiliPrompt: 'Tafuta thamani ya x: 2(x - 3) = x + 5',
      difficulty: 'ADVANCED',
      options: [
        { id: 'opt-g9-m-11', text: 'x = 11' },
        { id: 'opt-g9-m-8', text: 'x = 8' },
        { id: 'opt-g9-m-2', text: 'x = 2' },
        { id: 'opt-g9-m-1', text: 'x = -1' }
      ],
      correctOptionId: 'opt-g9-m-11',
      explanation: 'Expand to 2x - 6 = x + 5, subtract x to get x - 6 = 5, then add 6 so x = 11.',
      swahiliExplanation: 'Panua kuwa 2x - 6 = x + 5, toa x kupata x - 6 = 5, kisha ongeza 6 kupata x = 11.',
      socraticHint: 'Expand the bracket first: 2 × x and 2 × (-3).',
      kenyanCulturalContext: 'Grade 9 KJSEA Mathematics tests multi-step linear equation solving.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-9-eng',
      subStrandId: 'g9-eng-critical-reading',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Which piece of evidence best strengthens a Grade 9 essay arguing for solar micro-grids in rural Kenya?',
      swahiliPrompt: 'Ni ushahidi upi unaimarisha zaidi insha ya Gredi ya 9 inayotetea umeme wa jua vijijini Kenya?',
      difficulty: 'ADVANCED',
      options: [
        { id: 'opt-g9-e-data', text: 'Verified county data showing solar micro-grids cut household lighting costs by 40% and extended evening study hours.' },
        { id: 'opt-g9-e-opinion', text: 'A brief note saying solar panels look modern on rooftops.' },
        { id: 'opt-g9-e-rumour', text: 'An unverified social media comment claiming electricity is always free.' },
        { id: 'opt-g9-e-offtopic', text: 'A list of football teams that play near power stations.' }
      ],
      correctOptionId: 'opt-g9-e-data',
      explanation: 'Strong persuasive arguments rely on verified, measurable evidence directly linked to the claim.',
      swahiliExplanation: 'Hoja yenye nguvu hutegemea takwimu zilizothibitishwa zinazohusiana moja kwa moja na mada.',
      socraticHint: 'Choose the option backed by measurable, relevant evidence.',
      kenyanCulturalContext: 'Renewable energy and evidence-based writing are key Grade 9 CBC competencies.',
      sourceType: 'CURRICULUM_ALIGNED'
    },
    {
      id: 'quick-check-grade-9-kisw',
      subStrandId: 'g9-kisw-tamathali',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Sentensi "Yeye ni simba uwanjani" ni mfano wa tamathali ipi ya usemi?',
      swahiliPrompt: 'Sentensi "Yeye ni simba uwanjani" ni mfano wa tamathali ipi ya usemi?',
      difficulty: 'ADVANCED',
      options: [
        { id: 'opt-g9-k-sitiari', text: 'Sitiari (Metaphor)' },
        { id: 'opt-g9-k-tashbihi', text: 'Tashbihi (Simile)' },
        { id: 'opt-g9-k-tashihisi', text: 'Tashihisi (Personification)' },
        { id: 'opt-g9-k-kinaya', text: 'Kinaya (Irony)' }
      ],
      correctOptionId: 'opt-g9-k-sitiari',
      explanation: 'Sitiari hulinganisha vitu viwili moja kwa moja bila kutumia viunganishi kama "kama" au "mithili ya".',
      swahiliExplanation: 'Sitiari hulinganisha vitu viwili moja kwa moja bila kutumia viunganishi kama "kama" au "mithili ya".',
      socraticHint: 'Angalia kuwa hakuna neno "kama" katika ulinganisho huu wa moja kwa moja.',
      kenyanCulturalContext: 'Uchambuzi wa tamathali za usemi ni sehemu muhimu ya fasihi katika Gredi ya 9.',
      sourceType: 'CURRICULUM_ALIGNED'
    }
  ]
};

export function getPlacementQuestionsForGrade(gradeId: string, primaryInterestId?: string): Question[] {
  const normalizedGrade = normalizeOnboardingGradeId(gradeId);
  const grade = ALL_CURRICULUM_GRADES.find(g => g.id === normalizedGrade);

  // For grades not in the legacy G3–G6 static registry (Grades 1, 2, 7, 8, 9),
  // return their dedicated grade-specific CBC question bank directly.
  if (!grade) {
    return GRADE_QUICK_CHECK_BANKS[normalizedGrade].map(q => ({ ...q }));
  }

  const primaryCandidates: Question[] = [];
  const secondaryCandidates: Question[] = [];

  grade.subjects.forEach(subject => {
    const isPreferredSubject = matchesInterest(subject.id, subject.title?.en || '', primaryInterestId);

    subject.strands.forEach(strand => {
      strand.subStrands.forEach(subStrand => {
        subStrand.quests.forEach(quest => {
          quest.questions.forEach(rawQ => {
            const q = normalizeContentQuestion(rawQ, subStrand.id);
            const hasOptions = Array.isArray(q.options) && q.options.length >= 2;
            const isChoice = q.type === 'MULTIPLE_CHOICE' || q.type === 'TRUE_FALSE';
            // In server/Node environments, require usable answer key; in stripped browser builds,
            // allow option-bearing questions so grade specificity never collapses.
            const isUsable = isChoice && hasOptions && (typeof window !== 'undefined' || hasUsableAnswerKey(q));
            if (isUsable) {
              if (isPreferredSubject) {
                primaryCandidates.push(q);
              } else {
                secondaryCandidates.push(q);
              }
            }
          });
        });
      });
    });
  });

  // Sort candidates to prioritize beginner/easy questions for instant confidence
  const sortConfidence = (a: Question, b: Question) => {
    const diffRank = { BEGINNER: 0, EASY: 1, MEDIUM: 2, ADVANCED: 3, MASTERY: 4 };
    return (diffRank[a.difficulty] ?? 2) - (diffRank[b.difficulty] ?? 2);
  };

  primaryCandidates.sort(sortConfidence);
  secondaryCandidates.sort(sortConfidence);

  // Pick up to 4 questions from the child's top interest, padding with secondary if needed
  const selected: Question[] = [];
  for (const q of primaryCandidates) {
    if (selected.length >= 4) break;
    selected.push(q);
  }

  if (selected.length < 3) {
    for (const q of secondaryCandidates) {
      if (selected.length >= 4) break;
      selected.push(q);
    }
  }

  if (selected.length === 0) {
    return GRADE_QUICK_CHECK_BANKS[normalizedGrade].map(q => ({ ...q }));
  }

  return selected.slice(0, 4);
}

/**
 * Chapter 3 (Prompt 7): Quick Check returns 3 grade-calibrated Kenyan CBC questions
 * (1 Mathematics, 1 English, 1 Kiswahili) uniquely tailored to each grade (Grades 1–9).
 */
export function getQuickCheckQuestionsForGrade(gradeId: string): Question[] {
  const normalizedGrade = normalizeOnboardingGradeId(gradeId);
  return GRADE_QUICK_CHECK_BANKS[normalizedGrade].map(q => ({
    ...q,
    options: (q.options || []).map(opt => ({ ...opt }))
  }));
}

/**
 * Server-authoritative evaluator for onboarding Quick Check questions.
 * Used by POST /api/onboarding/check-answer so production browser bundles
 * never need embedded answer keys.
 */
export function evaluateQuickCheckAnswer(
  gradeId: string,
  questionId: string,
  selectedOptionId: string
): {
  found: boolean;
  isCorrect: boolean;
  correctOptionId: string | null;
  correctAnswerText: string;
  explanation: string;
  swahiliExplanation: string;
} {
  const normalizedGrade = normalizeOnboardingGradeId(gradeId);
  const bank = GRADE_QUICK_CHECK_BANKS[normalizedGrade] || [];
  const question = bank.find(q => q.id === questionId);

  if (!question) {
    return {
      found: false,
      isCorrect: false,
      correctOptionId: null,
      correctAnswerText: '',
      explanation: '',
      swahiliExplanation: ''
    };
  }

  const correctId = question.correctOptionId || null;
  const correctOpt = (question.options || []).find(opt => opt.id === correctId);
  return {
    found: true,
    isCorrect: Boolean(correctId && selectedOptionId === correctId),
    correctOptionId: correctId,
    correctAnswerText: correctOpt?.text || '',
    explanation: question.explanation || '',
    swahiliExplanation: question.swahiliExplanation || question.explanation || ''
  };
}
