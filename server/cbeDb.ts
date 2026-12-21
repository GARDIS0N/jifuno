import fs from 'fs';
import path from 'path';
import { getActiveGrades } from '../src/config/gradesConfig.js';
import {
  User,
  StudentProfile,
  ParentProfile,
  TeacherProfile,
  SchoolClass,
  Grade,
  LearningArea,
  Strand,
  SubStrand,
  LearningOutcome,
  Lesson,
  GameWorld,
  Mission,
  Question,
  Achievement,
  StrandMastery,
  LearningAnalyticsEvent,
  LearningSessionResult
} from '../src/types/cbe.js';
import {
  ReviewQueueItem,
  calculateNextReviewInterval,
  calculateExplainableMastery
} from '../src/utils/learningEngine.js';
import {
  SkillRatingState,
  createSkillRating,
  updateSkillRating,
  difficultyToRating,
  type DifficultyInput
} from '../src/utils/adaptiveDifficulty.js';
import {
  resolveEffectiveSubscriptionStatus,
  enforcePlanLearnerLimit,
  evaluateLearnerEntitlement
} from '../src/services/entitlementService.js';
import {
  SubscriptionPlanId,
  SubscriptionStatus,
  SubscriptionRecord,
  PaymentTransaction,
  ReferralRecord,
  DailyLessonUsage,
  FreemiumAccessCheck,
  SUBSCRIPTION_PLANS,
  FREE_TIER_DAILY_LESSON_CAP,
  FREE_TIER_ALLOWED_SUBJECTS
} from '../src/types/subscription.js';
import {
  isPostgresPersistenceActive,
  upsertSubscriptionToPostgres,
  insertPaymentTransactionToPostgres,
  updatePaymentTransactionInPostgres,
  incrementDailyLessonCountInPostgres,
  upsertReferralRecordToPostgres,
  upsertStudentProfileToPostgres,
  upsertUserToPostgres
} from './postgresStore.js';

// JIFUNO_DATA_DIR lets tests run against a throwaway copy of the database.
const DATA_DIR = process.env.JIFUNO_DATA_DIR
  ? path.resolve(process.env.JIFUNO_DATA_DIR)
  : path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'cbe_database.json');

export interface CbeDatabaseSchema {
  users: User[];
  students: StudentProfile[];
  parents: ParentProfile[];
  teachers: TeacherProfile[];
  classes: SchoolClass[];
  grades: Grade[];
  learningAreas: LearningArea[];
  strands: Strand[];
  subStrands: SubStrand[];
  learningOutcomes: LearningOutcome[];
  lessons: Lesson[];
  gameWorlds: GameWorld[];
  missions: Mission[];
  questions: Question[];
  achievements: Achievement[];
  masteries: Record<string, StrandMastery[]>; // studentId -> masteries
  sessionResults: LearningSessionResult[];
  analyticsEvents: LearningAnalyticsEvent[];
  xpTransactions: { id: string; studentId: string; amount: number; reason: string; timestamp: string }[];
  coinTransactions: { id: string; studentId: string; amount: number; reason: string; timestamp: string }[];
  reviewQueue?: ReviewQueueItem[];
  /** Per-learner adaptive difficulty ratings: studentId -> one rating per skill (sub-strand). */
  skillRatings?: Record<string, SkillRatingState[]>;
  subscriptions?: SubscriptionRecord[];
  paymentTransactions?: PaymentTransaction[];
  referralRecords?: ReferralRecord[];
  dailyUsage?: Record<string, DailyLessonUsage>;
}

function ensureDirectory() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // Expected on read-only serverless filesystems (e.g. Vercel Lambda)
  }
}

const GRADE_DESCRIPTIONS: Record<string, string> = {
  'grade-1': 'Early years literacy, numeracy, environmental activities and playful discovery.',
  'grade-2': 'Building foundational reading, writing, arithmetic and creative skills.',
  'grade-3': 'Foundational literacy, numeracy and environmental awareness.',
  'grade-4': 'Upper primary transition focusing on core CBE competencies and practical inquiry.',
  'grade-5': 'Intermediate problem-solving, science, technology, agriculture, and languages.',
  'grade-6': 'Preparation for Junior School assessment with advanced competency mastery.',
  'grade-7': 'Junior School transition introducing integrated sciences, pre-technical studies and deeper inquiry.',
  'grade-8': 'Developing analytical thinking, independent study habits and applied CBC competencies.',
  'grade-9': 'KJSEA readiness with comprehensive Junior School mastery and pathway preparation.'
};

function mapStageToLevelGroup(stageKey: string): Grade['levelGroup'] {
  if (stageKey === 'lower_primary') return 'LOWER_PRIMARY';
  if (stageKey === 'upper_primary') return 'UPPER_PRIMARY';
  if (stageKey === 'junior_school') return 'JUNIOR_SCHOOL';
  return stageKey.toUpperCase();
}

function buildCanonicalGrades(existingGrades: Grade[] = []): Grade[] {
  const existingById = new Map(existingGrades.map(g => [g.id, g]));
  const canonical: Grade[] = getActiveGrades().map(cfg => {
    const existing = existingById.get(cfg.id);
    if (existing) {
      return existing;
    }
    return {
      id: cfg.id,
      code: `G${cfg.gradeNumber}`,
      name: cfg.label,
      levelGroup: mapStageToLevelGroup(cfg.stageKey),
      description: GRADE_DESCRIPTIONS[cfg.id] || `${cfg.label} Kenyan CBC/CBE learning journey.`
    };
  });

  const canonicalIds = new Set(canonical.map(g => g.id));
  for (const extra of existingGrades) {
    if (!canonicalIds.has(extra.id)) {
      canonical.push(extra);
    }
  }
  return canonical;
}

// -------------------------------------------------------------
// Seed Generator: Authentic Kenyan CBE Curriculum & Game Engine Data
// -------------------------------------------------------------
function generateInitialDatabase(): CbeDatabaseSchema {
  const grades: Grade[] = buildCanonicalGrades();

  const learningAreas: LearningArea[] = [
    {
      id: 'la-math-g4',
      gradeId: 'grade-4',
      name: 'Mathematics',
      swahiliName: 'Hisabati',
      icon: 'calculator',
      color: '#10B981',
      description: 'Numbers, fractions, Kenyan currency, measurements and practical problem solving.',
      strandsCount: 3
    },
    {
      id: 'la-science-g4',
      gradeId: 'grade-4',
      name: 'Science & Technology',
      swahiliName: 'Sayansi na Teknolojia',
      icon: 'microscope',
      color: '#3B82F6',
      description: 'Living things, Kenyan habitats, environmental conservation and digital devices.',
      strandsCount: 3
    },
    {
      id: 'la-kiswahili-g4',
      gradeId: 'grade-4',
      name: 'Kiswahili',
      swahiliName: 'Kiswahili Sanifu',
      icon: 'book-open',
      color: '#F59E0B',
      description: 'Kusoma, sarufi, msamiati na utamaduni wa jamii zetu nchini Kenya.',
      strandsCount: 2
    },
    {
      id: 'la-english-g4',
      gradeId: 'grade-4',
      name: 'English Language',
      swahiliName: 'Lugha ya Kiingereza',
      icon: 'feather',
      color: '#8B5CF6',
      description: 'Reading comprehension, grammar, creative storytelling and communication.',
      strandsCount: 2
    },
    {
      id: 'la-agri-g4',
      gradeId: 'grade-4',
      name: 'Agriculture & Nutrition',
      swahiliName: 'Kilimo na Lishe Bora',
      icon: 'sprout',
      color: '#14B8A6',
      description: 'Soil conservation, seedbed preparation, crop care and healthy traditional foods.',
      strandsCount: 2
    },
    {
      id: 'la-social-g4',
      gradeId: 'grade-4',
      name: 'Social Studies',
      swahiliName: 'Masomo ya Jamii',
      icon: 'compass',
      color: '#EC4899',
      description: 'Kenyan counties, physical features, communities, and citizenship.',
      strandsCount: 2
    }
  ];

  const strands: Strand[] = [
    // Math
    {
      id: 'strand-math-numbers',
      learningAreaId: 'la-math-g4',
      code: 'MATH-STR-01',
      title: 'Numbers & Operations',
      swahiliTitle: 'Nambari na Matendo Yake',
      description: 'Whole numbers, multiplication, division, and fractions with practical daily models.',
      icon: 'hash'
    },
    {
      id: 'strand-math-money',
      learningAreaId: 'la-math-g4',
      code: 'MATH-STR-02',
      title: 'Measurement & Kenyan Currency',
      swahiliTitle: 'Upimaji na Fedha za Kenya',
      description: 'Kenyan Shillings (KES), buying, selling, budgeting and practical market calculations.',
      icon: 'banknote'
    },
    {
      id: 'strand-math-geometry',
      learningAreaId: 'la-math-g4',
      code: 'MATH-STR-03',
      title: 'Geometry & Spatial Sense',
      swahiliTitle: 'Jiometria na Maumbo',
      description: '2D/3D shapes, perimeter of school gardens, and angles in the environment.',
      icon: 'shapes'
    },
    // Science
    {
      id: 'strand-sci-living',
      learningAreaId: 'la-science-g4',
      code: 'SCI-STR-01',
      title: 'Living Things & Environment',
      swahiliTitle: 'Viumbe Hai na Mazingira',
      description: 'Plant life cycles, seed germination, Kenyan wildlife and conservation.',
      icon: 'leaf'
    },
    {
      id: 'strand-sci-tech',
      learningAreaId: 'la-science-g4',
      code: 'SCI-STR-02',
      title: 'Digital Technology & Coding',
      swahiliTitle: 'Teknolojia ya Kidijitali',
      description: 'Input/output devices, algorithms, Internet safety and digital tools.',
      icon: 'cpu'
    },
    // Kiswahili
    {
      id: 'strand-kisw-sarufi',
      learningAreaId: 'la-kiswahili-g4',
      code: 'KISW-STR-01',
      title: 'Sarufi na Matumizi ya Lugha',
      swahiliTitle: 'Sarufi',
      description: 'Nomino (ngeli), vitendo, nyakati, na vihusishi katika lugha yetu.',
      icon: 'book'
    },
    {
      id: 'strand-kisw-kusoma',
      learningAreaId: 'la-kiswahili-g4',
      code: 'KISW-STR-02',
      title: 'Kusoma na Kuelewa',
      swahiliTitle: 'Ufahamu',
      description: 'Hadithi za kitamaduni, hekaya za Sungura na Fisi, na ufahamu wa kina.',
      icon: 'bookmark'
    },
    // English
    {
      id: 'strand-eng-reading',
      learningAreaId: 'la-english-g4',
      code: 'ENG-STR-01',
      title: 'Reading & Comprehension',
      swahiliTitle: 'Kusoma Kiingereza',
      description: 'Informational texts, Kenyan wildlife sanctuaries, and moral fables.',
      icon: 'align-left'
    },
    // Agriculture
    {
      id: 'strand-agri-crops',
      learningAreaId: 'la-agri-g4',
      code: 'AGRI-STR-01',
      title: 'Crop Production & Gardening',
      swahiliTitle: 'Kilimo cha Mazao',
      description: 'Nursery beds, sukuma wiki planting, organic composting and soil management.',
      icon: 'sun'
    }
  ];

  const subStrands: SubStrand[] = [
    {
      id: 'substrand-multiplication',
      strandId: 'strand-math-numbers',
      learningAreaId: 'la-math-g4',
      title: 'Multiplication & Rows',
      description: 'Multiplication as repeated addition and equal grouping in agriculture and markets.',
      cbeCompetency: 'Critical thinking, problem solving, and numeracy application',
      estimatedMinutes: 20
    },
    {
      id: 'substrand-fractions',
      strandId: 'strand-math-numbers',
      learningAreaId: 'la-math-g4',
      title: 'Fractions of a Whole (Chapatis & Fruit)',
      description: 'Halves, quarters, eighths using physical models like chapatis and oranges.',
      cbeCompetency: 'Spatial reasoning and fair resource sharing',
      estimatedMinutes: 25
    },
    {
      id: 'substrand-currency',
      strandId: 'strand-math-money',
      learningAreaId: 'la-math-g4',
      title: 'Kenyan Shillings & Market Change',
      description: 'Coins (KES 1, 5, 10, 20) and notes (KES 50, 100, 200, 500, 1000) in everyday shopping.',
      cbeCompetency: 'Financial literacy and practical decision making',
      estimatedMinutes: 25
    },
    {
      id: 'substrand-germination',
      strandId: 'strand-sci-living',
      learningAreaId: 'la-science-g4',
      title: 'Plant Germination & Conditions',
      description: 'Factors necessary for seeds to sprout: water, warmth, air and fertile soil.',
      cbeCompetency: 'Scientific inquiry and environmental stewardship',
      estimatedMinutes: 20
    },
    {
      id: 'substrand-habitats',
      strandId: 'strand-sci-living',
      learningAreaId: 'la-science-g4',
      title: 'Kenyan Wildlife & National Parks',
      description: 'Herbivores, carnivores and their habitats in Maasai Mara, Tsavo, and Lake Nakuru.',
      cbeCompetency: 'Environmental awareness and national pride',
      estimatedMinutes: 20
    },
    {
      id: 'substrand-ngeli',
      strandId: 'strand-kisw-sarufi',
      learningAreaId: 'la-kiswahili-g4',
      title: 'Ngeli za Nomino (A-WA & KI-VI)',
      description: 'Kutambua ngeli za viumbe hai na vitu visivyo na uhai katika sentensi.',
      cbeCompetency: 'Linguistic competence and cultural appreciation',
      estimatedMinutes: 20
    },
    {
      id: 'substrand-seedbeds',
      strandId: 'strand-agri-crops',
      learningAreaId: 'la-agri-g4',
      title: 'Nursery Beds & Seedling Transplanting',
      description: 'Preparing fertile seedbed soil, sowing sukuma wiki seeds, and caring for young seedlings.',
      cbeCompetency: 'Practical agricultural skills and self-reliance',
      estimatedMinutes: 25
    }
  ];

  const learningOutcomes: LearningOutcome[] = [
    {
      id: 'lo-mult-01',
      subStrandId: 'substrand-multiplication',
      outcomeText: 'Multiply 2-digit numbers by 1-digit numbers without regrouping using Kenyan agricultural arrays.',
      cbeValues: ['Patience', 'Hard work', 'Accuracy']
    },
    {
      id: 'lo-frac-01',
      subStrandId: 'substrand-fractions',
      outcomeText: 'Identify and represent fractions (1/2, 1/4, 3/4) by dividing whole foods such as chapatis and watermelons equally.',
      cbeValues: ['Fairness', 'Sharing', 'Integrity']
    },
    {
      id: 'lo-curr-01',
      subStrandId: 'substrand-currency',
      outcomeText: 'Calculate the total cost of goods and determine the correct balance in Kenyan Shillings when buying items at a local market.',
      cbeValues: ['Financial responsibility', 'Honesty']
    },
    {
      id: 'lo-germ-01',
      subStrandId: 'substrand-germination',
      outcomeText: 'Demonstrate through observation the key requirements for germination of bean and maize seeds in Kenya.',
      cbeValues: ['Respect for nature', 'Scientific curiosity']
    }
  ];

  const lessons: Lesson[] = [
    {
      id: 'lesson-mult-amina',
      subStrandId: 'substrand-multiplication',
      title: 'Planting Rows with Amina',
      conceptIntro: 'Amina is helping her grandfather Mzee Juma plant sukuma wiki in their family shamba in Nakuru. Instead of counting seedlings one by one, she organizes them in tidy equal rows. When you have 5 rows and each row has 4 seedlings, multiplying 5 × 4 gives you the total of 20 seedlings in seconds!',
      kenyanContextNote: 'Sukuma wiki (collard greens) is grown in shamba plots across all 47 Kenyan counties.',
      keyVocabulary: [
        { term: 'Factor', meaning: 'The numbers you multiply together', swahiliTerm: 'Kizidishi' },
        { term: 'Product', meaning: 'The result of multiplication', swahiliTerm: 'Zao' },
        { term: 'Row', meaning: 'A horizontal line of seedlings or items', swahiliTerm: 'Mstari wa mlalo' }
      ],
      didYouKnowKenyanFact: 'Nakuru County has some of the richest volcanic agricultural soils in the Great Rift Valley!',
      activitiesCount: 5
    },
    {
      id: 'lesson-frac-chapati',
      subStrandId: 'substrand-fractions',
      title: 'The Great Chapati Feast',
      conceptIntro: 'Imagine Mama Amina just cooked a hot, golden-brown chapati. Amina and her 3 cousins want an equal piece each. To be fair, Mama cuts the chapati straight across twice into 4 equal slices. Each slice is 1 out of 4 pieces, written as 1/4 (one quarter). If Juma eats 2 slices, he eats 2/4, which is the same as half (1/2) of the chapati!',
      kenyanContextNote: 'Sharing meals equally is an important Kenyan cultural value of Umoja and Undugu.',
      keyVocabulary: [
        { term: 'Numerator', meaning: 'The top number showing how many pieces you have', swahiliTerm: 'Kiasi cha juu' },
        { term: 'Denominator', meaning: 'The bottom number showing total equal parts', swahiliTerm: 'Kiasi cha chini' },
        { term: 'Equivalent', meaning: 'Fractions having the same value (like 2/4 and 1/2)', swahiliTerm: 'Sawa' }
      ],
      didYouKnowKenyanFact: 'Kenyan chapatis were influenced by maritime Indian Ocean trade and are celebrated during special gatherings!',
      activitiesCount: 5
    },
    {
      id: 'lesson-curr-market',
      subStrandId: 'substrand-currency',
      title: 'Smart Shopper at Kongowea Market',
      conceptIntro: 'Baraka visits Kongowea Market in Mombasa to buy fresh fruits. A bunch of sweet bananas costs KES 80 and a fresh mango costs KES 40. Baraka calculates 80 + 40 = 120 shillings. He gives the trader a 200 shilling note. To find his change, he subtracts: 200 - 120 = 80 shillings!',
      kenyanContextNote: 'The Central Bank of Kenya issues coins featuring national wildlife and values.',
      keyVocabulary: [
        { term: 'Shilling (KES)', meaning: 'The official currency of Kenya', swahiliTerm: 'Shilingi' },
        { term: 'Balance / Change', meaning: 'Money returned to you after paying more than the cost', swahiliTerm: 'Chenji' },
        { term: 'Budget', meaning: 'A plan of how you will spend your money wisely', swahiliTerm: 'Bajeti' }
      ],
      didYouKnowKenyanFact: 'Kongowea Market in Nyali, Mombasa is one of the largest open-air food markets in East Africa!',
      activitiesCount: 5
    },
    {
      id: 'lesson-sci-seeds',
      subStrandId: 'substrand-germination',
      title: 'The Miracle of the Maize Seed',
      conceptIntro: 'A dry maize seed looks sleeping, but inside is an embryo waiting to awaken. In our laboratory experiment, seeds kept without water never sprout. Seeds placed in a freezer without warmth stay dormant. But when seeds get clean water, fresh air, and warm sunlight, the radicle emerges downwards into the soil and the plumule reaches up towards the blue Kenyan sky!',
      kenyanContextNote: 'Maize is the staple food of Kenya, grown by millions of smallholder farmers.',
      keyVocabulary: [
        { term: 'Germination', meaning: 'The process of a seed beginning to grow into a plant', swahiliTerm: 'Kuota' },
        { term: 'Radicle', meaning: 'The first root that grows downwards', swahiliTerm: 'Mzizi wa kwanza' },
        { term: 'Cotyledon', meaning: 'The seed leaf storing food for the baby sprout', swahiliTerm: 'Bapa la mbegu' }
      ],
      didYouKnowKenyanFact: 'Kenya hosts the Kenya Agricultural and Livestock Research Organization (KALRO) developing climate-smart drought-resistant crops!',
      activitiesCount: 5
    }
  ];

  const gameWorlds: GameWorld[] = [
    {
      id: 'world-math-kingdom',
      title: 'Math Kingdom',
      swahiliTitle: 'Ufalme wa Hisabati',
      theme: 'castle',
      icon: 'calculator',
      description: 'Master numbers, multiplication challenges, and Kenyan shilling marketplace quests.',
      requiredLevel: 1,
      bannerGradient: 'from-emerald-600 via-teal-700 to-emerald-950',
      learningAreaIds: ['la-math-g4'],
      totalMissions: 5
    },
    {
      id: 'world-science-lab',
      title: 'Science Lab & Savanna',
      swahiliTitle: 'Maabara ya Sayansi',
      theme: 'lab',
      icon: 'microscope',
      description: 'Investigate seed germination, wildlife ecosystems, and clean green energy.',
      requiredLevel: 2,
      bannerGradient: 'from-blue-600 via-indigo-700 to-slate-950',
      learningAreaIds: ['la-science-g4'],
      totalMissions: 4
    },
    {
      id: 'world-word-quest',
      title: 'Word Quest & Kiswahili',
      swahiliTitle: 'Msafara wa Maneno',
      theme: 'city',
      icon: 'book-open',
      description: 'Sharpen your grammar, explore ngeli za Kiswahili, and solve reading mysteries.',
      requiredLevel: 2,
      bannerGradient: 'from-amber-600 via-orange-700 to-amber-950',
      learningAreaIds: ['la-kiswahili-g4', 'la-english-g4'],
      totalMissions: 4
    },
    {
      id: 'world-green-farm',
      title: 'Green Farm Shamba',
      swahiliTitle: 'Shamba Letu Bora',
      theme: 'farm',
      icon: 'sprout',
      description: 'Care for seedlings, organic compost, water conservation and healthy nutrition.',
      requiredLevel: 3,
      bannerGradient: 'from-lime-600 via-emerald-800 to-emerald-950',
      learningAreaIds: ['la-agri-g4'],
      totalMissions: 3
    },
    {
      id: 'world-kenya-explorer',
      title: 'Kenya Explorer 47',
      swahiliTitle: 'Gundua Kenya',
      theme: 'mountain',
      icon: 'compass',
      description: 'Trek across Mount Kenya, Lake Victoria, Rift Valley lakes, and the Indian Ocean coastline.',
      requiredLevel: 4,
      bannerGradient: 'from-rose-600 via-pink-800 to-rose-950',
      learningAreaIds: ['la-social-g4'],
      totalMissions: 4
    }
  ];

  const missions: Mission[] = [
    // World 1: Math Kingdom Missions
    {
      id: 'mission-01-seedlings',
      worldId: 'world-math-kingdom',
      subStrandId: 'substrand-multiplication',
      lessonId: 'lesson-mult-amina',
      order: 1,
      title: 'Help Amina Plant Seedlings',
      swahiliTitle: 'Msaidie Amina Kupanda Mimea',
      storyContext: 'Amina needs 20 sukuma wiki seedlings in her garden bed. Help her calculate rows and total counts quickly before the afternoon sun gets hot!',
      characterName: 'Amina',
      characterAvatar: 'cheetah',
      difficulty: 'BEGINNER',
      xpReward: 35,
      coinReward: 15,
      questionIds: ['q-mult-01', 'q-mult-02', 'q-mult-03', 'q-mult-tf-01'],
      badgeUnlockId: 'badge-seedling-starter'
    },
    {
      id: 'mission-02-market-shillings',
      worldId: 'world-math-kingdom',
      subStrandId: 'substrand-currency',
      lessonId: 'lesson-curr-market',
      order: 2,
      title: 'Baraka at Kongowea Market',
      swahiliTitle: 'Baraka Sokoni Kongowea',
      storyContext: 'Baraka is sent with Kenyan currency to buy fruits for his family. Calculate costs and balance to ensure he gets the right change!',
      characterName: 'Baraka',
      characterAvatar: 'lion',
      difficulty: 'EASY',
      xpReward: 45,
      coinReward: 20,
      questionIds: ['q-curr-01', 'q-curr-02', 'q-curr-fill-01', 'q-curr-order-01'],
      badgeUnlockId: 'badge-shilling-saver'
    },
    {
      id: 'mission-03-chapati-fractions',
      worldId: 'world-math-kingdom',
      subStrandId: 'substrand-fractions',
      lessonId: 'lesson-frac-chapati',
      order: 3,
      title: 'The Great Chapati Fraction Feast',
      swahiliTitle: 'Kushiriki Chapati kwa Haki',
      storyContext: 'Mama Amina baked round chapatis for the family. Divide them fairly among cousins and calculate equivalent fractions!',
      characterName: 'Mama Amina',
      characterAvatar: 'owl',
      difficulty: 'MEDIUM',
      xpReward: 55,
      coinReward: 25,
      questionIds: ['q-frac-01', 'q-frac-02', 'q-frac-match-01', 'q-frac-tf-01'],
      badgeUnlockId: 'badge-chapati-master'
    },
    {
      id: 'mission-04-matatu-math',
      worldId: 'world-math-kingdom',
      subStrandId: 'substrand-currency',
      lessonId: 'lesson-curr-market',
      order: 4,
      title: 'Matatu Fare Challenge',
      swahiliTitle: 'Hesabu za Nauli ya Matatu',
      storyContext: 'Passengers board a matatu from Nairobi CBD to Rongai. Help conductor Kip calculate fares for groups and give change accurately!',
      characterName: 'Kiprono',
      characterAvatar: 'eagle',
      difficulty: 'ADVANCED',
      xpReward: 70,
      coinReward: 30,
      questionIds: ['q-matatu-01', 'q-matatu-02', 'q-matatu-fill-01'],
      badgeUnlockId: 'badge-matatu-navigator'
    },
    {
      id: 'mission-05-math-boss',
      worldId: 'world-math-kingdom',
      subStrandId: 'substrand-multiplication',
      lessonId: 'lesson-mult-amina',
      order: 5,
      title: 'The Rift Valley Math Arena Challenge',
      swahiliTitle: 'Mshindani Mkuu wa Bonde la Ufa',
      storyContext: 'Put all your skills together! Combine multiplication arrays, Kenyan shillings, and fractions to defeat the Arena Guardian.',
      characterName: 'Mwalimu Ochieng',
      characterAvatar: 'elephant',
      difficulty: 'MASTERY',
      xpReward: 100,
      coinReward: 50,
      questionIds: ['q-mult-01', 'q-curr-01', 'q-frac-01', 'q-boss-01'],
      badgeUnlockId: 'badge-rift-valley-champion',
      isBossChallenge: true
    },

    // World 2: Science Lab Missions
    {
      id: 'mission-sci-01-seeds',
      worldId: 'world-science-lab',
      subStrandId: 'substrand-germination',
      lessonId: 'lesson-sci-seeds',
      order: 1,
      title: 'The Seed Sprout Mystery',
      swahiliTitle: 'Fumbo la Kuota kwa Mbegu',
      storyContext: 'Why did Wanjiku’s bean seed sprout while Mwangi’s stayed dry? Conduct controlled experiments in the science lab to unlock the secret of plant life!',
      characterName: 'Wanjiku',
      characterAvatar: 'gazelle',
      difficulty: 'EASY',
      xpReward: 40,
      coinReward: 20,
      questionIds: ['q-sci-germ-01', 'q-sci-germ-02', 'q-sci-germ-order-01', 'q-sci-germ-match-01'],
      badgeUnlockId: 'badge-science-detective'
    },
    {
      id: 'mission-sci-02-habitats',
      worldId: 'world-science-lab',
      subStrandId: 'substrand-habitats',
      lessonId: 'lesson-sci-seeds',
      order: 2,
      title: 'Wildlife Safari in Tsavo & Mara',
      swahiliTitle: 'Safari ya Wanyamapori',
      storyContext: 'Classify animals across Kenyan savannas, river basins, and forests. Learn how herbivores and carnivores thrive in our national parks!',
      characterName: 'Baraka',
      characterAvatar: 'lion',
      difficulty: 'MEDIUM',
      xpReward: 50,
      coinReward: 25,
      questionIds: ['q-sci-hab-01', 'q-sci-hab-match-01', 'q-sci-hab-tf-01']
    },

    // World 3: Kiswahili & Words
    {
      id: 'mission-kisw-01-ngeli',
      worldId: 'world-word-quest',
      subStrandId: 'substrand-ngeli',
      lessonId: 'lesson-mult-amina',
      order: 1,
      title: 'Bingwa wa Ngeli za Kiswahili',
      swahiliTitle: 'Safari ya Ngeli za Kiswahili',
      storyContext: 'Chunguza sentensi fasaha ukitumia ngeli ya A-WA na KI-VI. Jenga sentensi sahihi zinazompendeza Mwalimu!',
      characterName: 'Juma',
      characterAvatar: 'monkey',
      difficulty: 'EASY',
      xpReward: 40,
      coinReward: 20,
      questionIds: ['q-kisw-01', 'q-kisw-02', 'q-kisw-match-01', 'q-kisw-fill-01'],
      badgeUnlockId: 'badge-kiswahili-star'
    }
  ];

  const questions: Question[] = [
    // --- Multiplication Questions ---
    {
      id: 'q-mult-01',
      subStrandId: 'substrand-multiplication',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Amina plants 5 rows of sukuma wiki seedlings. Each row has 4 seedlings. How many seedlings did she plant in total?',
      storyScenario: 'Amina wants to know the total count of seedlings before recording it in her CBC agriculture project diary.',
      difficulty: 'BEGINNER',
      options: [
        { id: 'opt-1', text: '16 seedlings' },
        { id: 'opt-2', text: '20 seedlings' },
        { id: 'opt-3', text: '24 seedlings' },
        { id: 'opt-4', text: '9 seedlings' }
      ],
      correctOptionId: 'opt-2',
      explanation: '5 rows with 4 seedlings in each row means 5 groups of 4. We calculate: 5 × 4 = 20 seedlings!',
      socraticHint: 'Think of 5 groups with 4 items each. What do you get if you skip count by 4 five times? (4, 8, 12, 16...)',
      kenyanCulturalContext: 'Sukuma wiki is widely planted in school garden beds across Kenya.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-mult-02',
      subStrandId: 'substrand-multiplication',
      type: 'MULTIPLE_CHOICE',
      prompt: 'A farmer in Eldoret packs 6 bags of potatoes. Each bag weighs 8 kilograms. What is the total weight of the potato bags?',
      storyScenario: 'Farmer Kiprono is preparing to take his harvest to the local market cooperative.',
      difficulty: 'EASY',
      options: [
        { id: 'opt-1', text: '42 kg' },
        { id: 'opt-2', text: '48 kg' },
        { id: 'opt-3', text: '54 kg' },
        { id: 'opt-4', text: '14 kg' }
      ],
      correctOptionId: 'opt-2',
      explanation: '6 bags multiplied by 8 kg each equals 6 × 8 = 48 kg.',
      socraticHint: 'What is 6 multiplied by 8? You can also think of 6 × 4 = 24, and then double 24!',
      kenyanCulturalContext: 'Eldoret in Uasin Gishu County is one of Kenya’s major agricultural breadbaskets.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-mult-03',
      subStrandId: 'substrand-multiplication',
      type: 'MULTIPLE_CHOICE',
      prompt: 'During school sports day, the teacher arranges students into 7 teams of 6 runners. How many runners are there altogether?',
      storyScenario: 'Simba Primary School is preparing for the inter-county athletics relays.',
      difficulty: 'EASY',
      options: [
        { id: 'opt-1', text: '36 runners' },
        { id: 'opt-2', text: '42 runners' },
        { id: 'opt-3', text: '49 runners' },
        { id: 'opt-4', text: '13 runners' }
      ],
      correctOptionId: 'opt-2',
      explanation: '7 teams of 6 runners = 7 × 6 = 42 runners.',
      socraticHint: 'Can you multiply 7 by 6? Remember 7 × 5 = 35. Add one more 7 to 35!',
      kenyanCulturalContext: 'Kenyan school athletics events foster national unity and talent development.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-mult-tf-01',
      subStrandId: 'substrand-multiplication',
      type: 'TRUE_FALSE',
      prompt: 'Is 4 × 7 the exact same total as 7 × 4?',
      storyScenario: 'Amina wonders whether rotating her seedling nursery tray changes the number of plants.',
      difficulty: 'BEGINNER',
      correctBoolean: true,
      explanation: 'Yes! Multiplication has the commutative property. 4 groups of 7 equals 28, and 7 groups of 4 also equals 28.',
      socraticHint: 'Imagine turning a rectangle of seedlings sideways. Did any seedlings disappear or appear?',
      kenyanCulturalContext: 'Commutative arrays are taught in Grade 4 CBC mathematics.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },

    // --- Currency Questions ---
    {
      id: 'q-curr-01',
      subStrandId: 'substrand-currency',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Wanjiku buys a storybook for KES 140 and a pencil for KES 20 at a bookshop in Machakos. How much did she spend in total?',
      storyScenario: 'Wanjiku is budgeting her pocket money before school opens.',
      difficulty: 'BEGINNER',
      options: [
        { id: 'opt-1', text: 'KES 150' },
        { id: 'opt-2', text: 'KES 160' },
        { id: 'opt-3', text: 'KES 170' },
        { id: 'opt-4', text: 'KES 120' }
      ],
      correctOptionId: 'opt-2',
      explanation: 'KES 140 + KES 20 = KES 160. Wanjiku spent 160 Kenyan Shillings.',
      socraticHint: 'Add 20 shillings to 140 shillings. 14 tens plus 2 tens equals how many tens?',
      kenyanCulturalContext: 'Machakos town has bustling retail bookshops for school learners.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-curr-02',
      subStrandId: 'substrand-currency',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Juma hands a 500-shilling note to the shopkeeper to pay for groceries costing KES 340. How much change (chenji) should Juma receive?',
      storyScenario: 'Juma is sent to the local duka to buy milk and maize flour for evening tea.',
      difficulty: 'EASY',
      options: [
        { id: 'opt-1', text: 'KES 140' },
        { id: 'opt-2', text: 'KES 160' },
        { id: 'opt-3', text: 'KES 260' },
        { id: 'opt-4', text: 'KES 180' }
      ],
      correctOptionId: 'opt-2',
      explanation: '500 - 340 = 160 shillings. Juma should receive KES 160 as change.',
      socraticHint: 'Start at 340. How much do you need to reach 400? (+60). How much from 400 to 500? (+100). Add 100 + 60!',
      kenyanCulturalContext: 'Duka transactions with change calculation are common practical CBE life skills.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-curr-fill-01',
      subStrandId: 'substrand-currency',
      type: 'FILL_BLANK',
      prompt: 'If one samosa at the school canteen costs KES 25, then 4 samosas will cost exactly [BLANK] Kenyan Shillings.',
      storyScenario: 'The sports day canteen is selling fresh beef and vegetable samosas.',
      difficulty: 'EASY',
      fillBlankAnswers: ['100', '100 shillings', 'kes 100', '100 kes'],
      blankTemplate: '4 samosas cost [BLANK] Kenyan Shillings.',
      explanation: '4 × 25 = 100 shillings. Just like four 25-cent or 25-shilling coins make 100!',
      socraticHint: 'What is 25 + 25? That is 50. Now double 50 for 4 samosas!',
      kenyanCulturalContext: 'Samosas are a beloved school canteen and tea-time snack across Kenya.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-curr-order-01',
      subStrandId: 'substrand-currency',
      type: 'ORDERING',
      prompt: 'Order these Kenyan currency denominations from the LOWEST value to the HIGHEST value:',
      storyScenario: 'Help Baraka organize the coins and notes in his savings piggy bank.',
      difficulty: 'EASY',
      options: [
        { id: 'curr-10', text: 'KES 10 coin' },
        { id: 'curr-20', text: 'KES 20 coin' },
        { id: 'curr-50', text: 'KES 50 note' },
        { id: 'curr-200', text: 'KES 200 note' }
      ],
      correctOrderIds: ['curr-10', 'curr-20', 'curr-50', 'curr-200'],
      explanation: 'The order from smallest to greatest is: KES 10 < KES 20 < KES 50 < KES 200.',
      socraticHint: 'Look at the numerical value on each coin and note. Which one can buy the least items?',
      kenyanCulturalContext: 'Understanding currency values helps children build financial literacy.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },

    // --- Fraction Questions ---
    {
      id: 'q-frac-01',
      subStrandId: 'substrand-fractions',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Mama cuts a warm round chapati into 4 equal slices. If Amina eats 1 slice, what fraction of the whole chapati did she eat?',
      storyScenario: 'Mama insists that every child gets an equal share of the family meal.',
      difficulty: 'BEGINNER',
      options: [
        { id: 'opt-1', text: '1/2 (One half)' },
        { id: 'opt-2', text: '1/4 (One quarter)' },
        { id: 'opt-3', text: '3/4 (Three quarters)' },
        { id: 'opt-4', text: '4/1' }
      ],
      correctOptionId: 'opt-2',
      explanation: 'Because the chapati was divided into 4 equal parts, 1 part out of 4 is written as 1/4 (one quarter).',
      socraticHint: 'Remember: the bottom number (denominator) is the total number of equal slices (4). The top number is how many she ate (1).',
      kenyanCulturalContext: 'Sharing chapatis equally is a relatable household example for fraction concepts.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-frac-02',
      subStrandId: 'substrand-fractions',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Which fraction is equal (equivalent) to 2/4 of a ripe watermelon?',
      storyScenario: 'A fruit vendor in Kisumu cuts a sweet watermelon into 4 slices and sells 2 of them.',
      difficulty: 'EASY',
      options: [
        { id: 'opt-1', text: '1/3' },
        { id: 'opt-2', text: '1/2' },
        { id: 'opt-3', text: '3/4' },
        { id: 'opt-4', text: '2/8' }
      ],
      correctOptionId: 'opt-2',
      explanation: '2 out of 4 equal slices is exactly half of the watermelon, so 2/4 = 1/2.',
      socraticHint: 'If you take 2 slices out of 4, have you taken more than half, less than half, or exactly half?',
      kenyanCulturalContext: 'Watermelons grown around Lake Victoria and coastal areas are prized in Kenyan markets.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-frac-match-01',
      subStrandId: 'substrand-fractions',
      type: 'MATCHING',
      prompt: 'Match each fraction with its everyday Kenyan description:',
      storyScenario: 'Match the math term to how we describe it at home and at school.',
      difficulty: 'EASY',
      matchingPairs: [
        { leftId: 'm1', leftText: '1/2', rightId: 'r1', rightText: 'Nusu (Half a chapati)' },
        { leftId: 'm2', leftText: '1/4', rightId: 'r2', rightText: 'Robo (One quarter slice)' },
        { leftId: 'm3', leftText: '3/4', rightId: 'r3', rightText: 'Robo tatu (Three quarters)' }
      ],
      explanation: 'In Kenya and Kiswahili: 1/2 is nusu, 1/4 is robo, and 3/4 is robo tatu.',
      socraticHint: 'Think about when you buy milk or sugar: half a kilo is nusu, quarter kilo is robo!',
      kenyanCulturalContext: 'Nusu and robo are universally used terms in Kenyan dukas.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-frac-tf-01',
      subStrandId: 'substrand-fractions',
      type: 'TRUE_FALSE',
      prompt: 'Is 1/3 larger than 1/4 of the same sweet mango?',
      storyScenario: 'Two children compare their slices of sweet apple mango from Kitui.',
      difficulty: 'MEDIUM',
      correctBoolean: true,
      explanation: 'Yes! When you cut a mango into fewer pieces (3 pieces instead of 4), each piece is bigger. So 1/3 > 1/4.',
      socraticHint: 'Would you get a bigger slice if you shared with 2 friends (3 total) or 3 friends (4 total)?',
      kenyanCulturalContext: 'Kitui and Makueni counties are famous for sweet mango orchards.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },

    // --- Matatu & Word Problem Scenario ---
    {
      id: 'q-matatu-01',
      subStrandId: 'substrand-currency',
      type: 'SCENARIO',
      prompt: 'A matatu from Thika to Nairobi charges KES 80 per passenger. A mother boards with her 2 children. How much total fare must she pay?',
      storyScenario: 'The matatu conductor asks for fare as the vehicle approaches the Thika Superhighway.',
      difficulty: 'MEDIUM',
      options: [
        { id: 'opt-1', text: 'KES 160' },
        { id: 'opt-2', text: 'KES 240' },
        { id: 'opt-3', text: 'KES 320' },
        { id: 'opt-4', text: 'KES 200' }
      ],
      correctOptionId: 'opt-2',
      explanation: 'There are 3 passengers in total (1 mother + 2 children). 3 × KES 80 = KES 240.',
      socraticHint: 'How many total people are travelling? Remember to count the mother and both children!',
      kenyanCulturalContext: 'The Thika Superhighway is one of Kenya’s major transit corridors.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-matatu-02',
      subStrandId: 'substrand-currency',
      type: 'MULTIPLE_CHOICE',
      prompt: 'If the mother pays the conductor with a KES 500 note for the KES 240 fare, how much balance should she receive?',
      storyScenario: 'The conductor counts out coins and notes from his leather pouch.',
      difficulty: 'MEDIUM',
      options: [
        { id: 'opt-1', text: 'KES 240' },
        { id: 'opt-2', text: 'KES 260' },
        { id: 'opt-3', text: 'KES 360' },
        { id: 'opt-4', text: 'KES 160' }
      ],
      correctOptionId: 'opt-2',
      explanation: '500 - 240 = 260 shillings.',
      socraticHint: '500 minus 200 is 300. Now subtract 40 more from 300!',
      kenyanCulturalContext: 'Matatu conductors and passengers practice fast mental arithmetic every day.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-matatu-fill-01',
      subStrandId: 'substrand-currency',
      type: 'FILL_BLANK',
      prompt: 'If you have two KES 100 notes and three KES 20 coins, you have a total of [BLANK] Kenyan Shillings.',
      storyScenario: 'Count your coins and notes before paying the fare.',
      difficulty: 'EASY',
      fillBlankAnswers: ['260', '260 shillings', 'kes 260', '260 kes'],
      blankTemplate: 'Total money is [BLANK] Kenyan Shillings.',
      explanation: 'Two 100-shilling notes = 200. Three 20-shilling coins = 60. 200 + 60 = 260 KES.',
      socraticHint: 'Calculate the notes first (2 × 100), then the coins (3 × 20), then add them together.',
      kenyanCulturalContext: 'Kenyan coins come in 1, 5, 10, and 20 shilling denominations.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-boss-01',
      subStrandId: 'substrand-multiplication',
      type: 'SCENARIO',
      prompt: 'Grandmaster Challenge: Amina sells 6 packets of milk at KES 60 each, and 4 loaves of bread at KES 65 each. What is the grand total value of her sales?',
      storyScenario: 'The Rift Valley Arena Guardian tests your master competency across multiple operations!',
      difficulty: 'MASTERY',
      options: [
        { id: 'opt-1', text: 'KES 580' },
        { id: 'opt-2', text: 'KES 620' },
        { id: 'opt-3', text: 'KES 600' },
        { id: 'opt-4', text: 'KES 640' }
      ],
      correctOptionId: 'opt-2',
      explanation: 'Milk: 6 × 60 = 360 KES. Bread: 4 × 65 = 260 KES. Total: 360 + 260 = 620 Kenyan Shillings!',
      socraticHint: 'Break it into 2 steps: First calculate the cost of the milk. Then calculate the cost of the bread. Finally, add the two sums together!',
      kenyanCulturalContext: 'Kenyan dairy farmers and bakeries deliver fresh supplies to community kiosks daily.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },

    // --- Science & Germination Questions ---
    {
      id: 'q-sci-germ-01',
      subStrandId: 'substrand-germination',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Which of the following conditions is NOT essential for a bean seed to germinate in your school garden?',
      storyScenario: 'Grade 4 learners set up four petri dishes with different conditions in the science corner.',
      difficulty: 'EASY',
      options: [
        { id: 'opt-1', text: 'Water (Unyevu)' },
        { id: 'opt-2', text: 'Oxygen / Air (Hewa safi)' },
        { id: 'opt-3', text: 'Warmth (Joto la wastani)' },
        { id: 'opt-4', text: 'Artificial chemical fertilizer' }
      ],
      correctOptionId: 'opt-4',
      explanation: 'Seeds already contain stored food in their cotyledons. They need water, air, and warmth to germinate. Artificial fertilizer is not required for germination.',
      socraticHint: 'Think about what a tiny sleeping seed needs to awaken. Does a baby sprout need fertilizer before it even has roots?',
      kenyanCulturalContext: 'In Kenyan schools, learners carry out bean germination experiments using cotton wool or sawdust.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-sci-germ-02',
      subStrandId: 'substrand-germination',
      type: 'MULTIPLE_CHOICE',
      prompt: 'What is the very first plant part that emerges downwards from a germinating maize seed to absorb moisture?',
      storyScenario: 'Wanjiku observes her germinating maize seeds through a magnifying glass.',
      difficulty: 'EASY',
      options: [
        { id: 'opt-1', text: 'The flower' },
        { id: 'opt-2', text: 'The radicle (young root)' },
        { id: 'opt-3', text: 'The plumule (young shoot)' },
        { id: 'opt-4', text: 'The dry seed coat' }
      ],
      correctOptionId: 'opt-2',
      explanation: 'The radicle is the embryonic root that grows downward into the soil first to anchor the plant and absorb water.',
      socraticHint: 'Which part goes down into the soil first: the root or the leaf shoot?',
      kenyanCulturalContext: 'CBE Science and Technology emphasizes hands-on observation of nature.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-sci-germ-order-01',
      subStrandId: 'substrand-germination',
      type: 'ORDERING',
      prompt: 'Arrange the stages of bean seed germination in the correct chronological order:',
      storyScenario: 'Document the lifecycle for your CBC science portfolio.',
      difficulty: 'MEDIUM',
      options: [
        { id: 'germ-1', text: 'Seed absorbs water and swells up' },
        { id: 'germ-2', text: 'Seed coat splits open' },
        { id: 'germ-3', text: 'Radicle (root) grows downwards' },
        { id: 'germ-4', text: 'Plumule (shoot) grows upwards into sunlight' }
      ],
      correctOrderIds: ['germ-1', 'germ-2', 'germ-3', 'germ-4'],
      explanation: 'First the seed imbibes water and swells, the coat splits, the radicle emerges downwards, and finally the plumule shoots upwards.',
      socraticHint: 'What must happen first before a hard dry seed can break its outer coat?',
      kenyanCulturalContext: 'Kenyan agricultural projects start with seedbed preparation.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-sci-germ-match-01',
      subStrandId: 'substrand-germination',
      type: 'MATCHING',
      prompt: 'Match each seed part with its biological function:',
      storyScenario: 'Label the parts of a bean seed dissected in class.',
      difficulty: 'MEDIUM',
      matchingPairs: [
        { leftId: 'part1', leftText: 'Seed Coat (Testa)', rightId: 'func1', rightText: 'Protects the delicate seed inside' },
        { leftId: 'part2', leftText: 'Cotyledon', rightId: 'func2', rightText: 'Stores food for the baby plant' },
        { leftId: 'part3', leftText: 'Plumule', rightId: 'func3', rightText: 'Grows into the stem and green leaves' }
      ],
      explanation: 'The seed coat protects, cotyledon feeds the embryo, and plumule becomes the leafy shoot.',
      socraticHint: 'Think about why a bean seed is thick and plump—it stores nutritious food!',
      kenyanCulturalContext: 'Beans (maharagwe) are a staple protein food in Kenyan homes.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-sci-hab-01',
      subStrandId: 'substrand-habitats',
      type: 'MULTIPLE_CHOICE',
      prompt: 'In Maasai Mara National Reserve, which animal is a herbivore that feeds primarily on savanna grasses?',
      storyScenario: 'Grade 4 learners take a virtual safari excursion to learn about ecosystems.',
      difficulty: 'EASY',
      options: [
        { id: 'opt-1', text: 'Lion (Simba)' },
        { id: 'opt-2', text: 'Zebra (Pundamilia)' },
        { id: 'opt-3', text: 'Leopard (Chui)' },
        { id: 'opt-4', text: 'Crocodile (Mamba)' }
      ],
      correctOptionId: 'opt-2',
      explanation: 'Zebras are herbivores because they feed exclusively on grasses and vegetation in the savanna.',
      socraticHint: 'Which of these animals eats grass rather than hunting other animals?',
      kenyanCulturalContext: 'Maasai Mara hosts the Great Wildebeest and Zebra Migration every year.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-sci-hab-match-01',
      subStrandId: 'substrand-habitats',
      type: 'MATCHING',
      prompt: 'Match each Kenyan animal to its natural primary habitat:',
      storyScenario: 'Explore the different geographical zones of Kenya.',
      difficulty: 'EASY',
      matchingPairs: [
        { leftId: 'an1', leftText: 'Flamingo', rightId: 'hb1', rightText: 'Lake Nakuru alkaline water' },
        { leftId: 'an2', leftText: 'Bongo Antelope', rightId: 'hb2', rightText: 'Mount Kenya dense bamboo forest' },
        { leftId: 'an3', leftText: 'Camel (Ngamia)', rightId: 'hb3', rightText: 'Semi-arid plains of Garissa and Turkana' }
      ],
      explanation: 'Flamingos inhabit Lake Nakuru, Bongos live in high mountain forests, and camels thrive in northern semi-arid counties.',
      socraticHint: 'Which animal is built to survive for days without water in dry sandy areas?',
      kenyanCulturalContext: 'Kenya’s rich biodiversity spans Rift Valley lakes, mountain forests, and northern rangelands.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-sci-hab-tf-01',
      subStrandId: 'substrand-habitats',
      type: 'TRUE_FALSE',
      prompt: 'Are trees and vegetation essential for preventing fertile topsoil from being washed away during heavy rains in Kenya?',
      storyScenario: 'The agriculture teacher discusses soil erosion on hilly terrain in Murang’a and Kisii.',
      difficulty: 'EASY',
      correctBoolean: true,
      explanation: 'Yes! Tree roots bind the soil together, preventing soil erosion and conserving moisture.',
      socraticHint: 'What happens when steep hills are left bare without grass or tree roots when rain pours?',
      kenyanCulturalContext: 'Kenyan environmental icon Professor Wangari Maathai championed tree planting to protect soils and water towers.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },

    // --- Kiswahili Questions ---
    {
      id: 'q-kisw-01',
      subStrandId: 'substrand-ngeli',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Nomino "Mwalimu" na "Wanafunzi" ziko katika ngeli gani ya Kiswahili?',
      storyScenario: 'Juma anajibu maswali ya sarufi darasani kwa Mwalimu Ochieng.',
      difficulty: 'BEGINNER',
      options: [
        { id: 'opt-1', text: 'Ngeli ya KI - VI' },
        { id: 'opt-2', text: 'Ngeli ya A - WA' },
        { id: 'opt-3', text: 'Ngeli ya LI - YA' },
        { id: 'opt-4', text: 'Ngeli ya U - I' }
      ],
      correctOptionId: 'opt-2',
      explanation: 'Viumbe hai kama watu na wanyama huwekwa katika ngeli ya A-WA (umoja: A-, wingi: WA-). Mfano: Mwalimu anafundisha, Wanafunzi wanafunzwa.',
      socraticHint: 'Fikiria viumbe wenye uhai. Unaposema "Mwalimu ...somsha", unatumia kiambishi gani?',
      kenyanCulturalContext: 'Kiswahili ni lugha ya taifa na lugha rasmi nchini Kenya.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-kisw-02',
      subStrandId: 'substrand-ngeli',
      type: 'MULTIPLE_CHOICE',
      prompt: 'Chagua umoja sahihi wa sentensi hii: "Vitabu vizuri vimenunuliwa na mzazi."',
      storyScenario: 'Badilisha sentensi kutoka wingi kwenda umoja katika ngeli ya KI-VI.',
      difficulty: 'EASY',
      options: [
        { id: 'opt-1', text: 'Kitabu zuri limenunuliwa na mzazi.' },
        { id: 'opt-2', text: 'Kitabu kizuri kimenunuliwa na mzazi.' },
        { id: 'opt-3', text: 'Kitabu mzuri amenunuliwa na mzazi.' },
        { id: 'opt-4', text: 'Kitabu kizuri zimenunuliwa na mzazi.' }
      ],
      correctOptionId: 'opt-2',
      explanation: 'Katika ngeli ya KI-VI, umoja wa "Vitabu vizuri vimenunuliwa" ni "Kitabu kizuri kimenunuliwa". Viambishi vya upatanisho wa kisarufi ni KI-.',
      socraticHint: 'Angalia upatanisho wa kisarufi: Kitabu ki-zuri ki-menunuliwa.',
      kenyanCulturalContext: 'Kujifunza upatanisho wa kisarufi huwasaidia wanafunzi kuandika insha bora.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-kisw-match-01',
      subStrandId: 'substrand-ngeli',
      type: 'MATCHING',
      prompt: 'Oanisha maamkizi ya heshima na majibu yake sahihi katika utamaduni wetu:',
      storyScenario: 'Maamkizi ya heshima kati ya watoto na wazee katika jamii.',
      difficulty: 'BEGINNER',
      matchingPairs: [
        { leftId: 'k1', leftText: 'Shikamoo', rightId: 'j1', rightText: 'Marahaba' },
        { leftId: 'k2', leftText: 'Hujambo', rightId: 'j2', rightText: 'Sijambo' },
        { leftId: 'k3', leftText: 'Habari za asubuhi', rightId: 'j3', rightText: 'Nzuri sana' }
      ],
      explanation: 'Shikamoo hujibiwa Marahaba; Hujambo hujibiwa Sijambo; Habari za asubuhi hujibiwa Nzuri sana.',
      socraticHint: 'Ni jibu gani la heshima unalompa nyanya au babu anapokujibu shikamoo?',
      kenyanCulturalContext: 'Maamkizi na heshima ni nguzo muhimu katika maadili ya mtalaa wa CBC.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    },
    {
      id: 'q-kisw-fill-01',
      subStrandId: 'substrand-ngeli',
      type: 'FILL_BLANK',
      prompt: 'Kamilisha sentensi: Mtoto mtiifu [BLANK]wasaidia wazazi wake nyumbani kila jioni.',
      storyScenario: 'Jaza kiambishi sahihi cha ngeli ya A-WA katika wakati uliopo.',
      difficulty: 'EASY',
      fillBlankAnswers: ['a', 'ana'],
      blankTemplate: 'Mtoto mtiifu [BLANK]wasaidia wazazi wake nyumbani.',
      explanation: 'Katika ngeli ya A-WA, mtoto mmoja (umoja) huchukua kiambishi "a" (anawasaidia au awasaidia).',
      socraticHint: 'Katika umoja wa ngeli ya A-WA, tunatumia kiambishi gani cha kitenzi?',
      kenyanCulturalContext: 'Kuheshimu na kusaidia wazazi ni miongoni mwa maadili mema ya jamii.',
      sourceType: 'CURRICULUM_ALIGNED',
      contentStatus: 'PUBLISHED'
    }
  ];

  const achievements: Achievement[] = [
    {
      id: 'badge-seedling-starter',
      code: 'SEEDLING_STARTER',
      title: 'Green Thumb Sower',
      description: 'Completed your first agricultural multiplication mission with Amina!',
      icon: 'sprout',
      xpReward: 50,
      coinReward: 25,
      category: 'EXPLORATION'
    },
    {
      id: 'badge-shilling-saver',
      code: 'SHILLING_SAVER',
      title: 'Market Money Master',
      description: 'Calculated grocery totals and change without making a mistake at Kongowea Market!',
      icon: 'coins',
      xpReward: 60,
      coinReward: 30,
      category: 'MASTERY'
    },
    {
      id: 'badge-chapati-master',
      code: 'CHAPATI_MASTER',
      title: 'Chapati Fraction Guru',
      description: 'Divided chapatis fairly and mastered equivalent fractions!',
      icon: 'pie-chart',
      xpReward: 75,
      coinReward: 35,
      category: 'MASTERY'
    },
    {
      id: 'badge-matatu-navigator',
      code: 'MATATU_NAVIGATOR',
      title: 'Matatu Navigator',
      description: 'Solved real-world commuter fare calculations on the highway!',
      icon: 'truck',
      xpReward: 80,
      coinReward: 40,
      category: 'SPEED'
    },
    {
      id: 'badge-rift-valley-champion',
      code: 'RIFT_CHAMPION',
      title: 'Rift Valley Champion',
      description: 'Defeated the Grandmaster Boss Challenge in Math Kingdom!',
      icon: 'trophy',
      xpReward: 150,
      coinReward: 100,
      category: 'MASTERY'
    },
    {
      id: 'badge-science-detective',
      code: 'SCIENCE_DETECTIVE',
      title: 'Savanna Science Explorer',
      description: 'Completed seed germination experiments and investigated Kenyan wildlife!',
      icon: 'microscope',
      xpReward: 60,
      coinReward: 30,
      category: 'EXPLORATION'
    },
    {
      id: 'badge-kiswahili-star',
      code: 'KISWAHILI_STAR',
      title: 'Nyota wa Kiswahili',
      description: 'Umetatua mafumbo ya ngeli za Kiswahili na maamkizi ya adabu!',
      icon: 'star',
      xpReward: 60,
      coinReward: 30,
      category: 'MASTERY'
    },
    {
      id: 'badge-seven-day-streak',
      code: 'STREAK_7_DAYS',
      title: 'Simba 7-Day Streak',
      description: 'Kept the fire burning by learning every day for 7 consecutive days!',
      icon: 'flame',
      xpReward: 200,
      coinReward: 150,
      category: 'STREAK'
    }
  ];

  // Users: Student, Parent, Teacher, Admin
  const users: User[] = [
    {
      id: 'user-student-amina',
      name: 'Amina Kiprono',
      email: 'amina@jifuno.ke',
      role: 'STUDENT',
      avatar: 'cheetah',
      createdAt: '2026-09-01T08:00:00Z',
      studentProfileId: 'student-amina-01'
    },
    {
      id: 'user-parent-mama',
      name: 'Mama Amina (Grace Kiprono)',
      email: 'parent@jifuno.ke',
      role: 'PARENT',
      avatar: 'owl',
      createdAt: '2026-09-01T08:00:00Z',
      parentProfileId: 'parent-grace-01'
    },
    {
      id: 'user-teacher-ochieng',
      name: 'Mwalimu Ochieng',
      email: 'teacher@jifuno.ke',
      role: 'TEACHER',
      avatar: 'lion',
      createdAt: '2026-08-15T08:00:00Z',
      teacherProfileId: 'teacher-ochieng-01'
    },
    {
      id: 'user-admin-cbe',
      name: 'Wanjala Wafula (CBE Admin)',
      email: 'admin@jifuno.ke',
      role: 'ADMIN',
      avatar: 'eagle',
      createdAt: '2026-08-01T08:00:00Z'
    }
  ];

  const students: StudentProfile[] = [
    {
      id: 'student-amina-01',
      userId: 'user-student-amina',
      fullName: 'Amina Kiprono',
      gradeId: 'grade-4',
      schoolName: 'Simba Primary Academy',
      county: 'Nakuru',
      avatar: 'cheetah',
      level: 3,
      xp: 420,
      coins: 185,
      hearts: 5,
      maxHearts: 5,
      streakDays: 5,
      lastActiveDate: new Date().toISOString().split('T')[0],
      streakFrozen: false,
      unlockedWorldIds: ['world-math-kingdom', 'world-science-lab', 'world-word-quest'],
      completedMissionIds: ['mission-01-seedlings'],
      badges: ['badge-seedling-starter'],
      equippedTitle: 'Savanna Explorer',
      parentUserId: 'user-parent-mama',
      classId: 'class-g4-simba'
    }
  ];

  const parents: ParentProfile[] = [
    {
      id: 'parent-grace-01',
      userId: 'user-parent-mama',
      fullName: 'Grace Kiprono',
      phone: '+254712345678',
      childrenStudentIds: ['student-amina-01']
    }
  ];

  const teachers: TeacherProfile[] = [
    {
      id: 'teacher-ochieng-01',
      userId: 'user-teacher-ochieng',
      fullName: 'David Ochieng',
      schoolName: 'Simba Primary Academy',
      county: 'Nakuru',
      tscNumber: 'TSC/482910',
      classIds: ['class-g4-simba']
    }
  ];

  const classes: SchoolClass[] = [
    {
      id: 'class-g4-simba',
      name: 'Grade 4 Simba Champions',
      gradeId: 'grade-4',
      teacherId: 'teacher-ochieng-01',
      code: 'SIMBA4',
      studentIds: ['student-amina-01'],
      assignedMissionIds: ['mission-02-market-shillings', 'mission-03-chapati-fractions'],
      createdAt: '2026-09-05T08:00:00Z'
    }
  ];

  const initialMasteries: Record<string, StrandMastery[]> = {
    'student-amina-01': [
      {
        strandId: 'strand-math-numbers',
        strandTitle: 'Numbers & Operations',
        learningAreaName: 'Mathematics',
        masteryPercentage: 85,
        totalAttempts: 12,
        correctAttempts: 10,
        status: 'PROFICIENT',
        lastPracticedDate: new Date().toISOString().split('T')[0]
      },
      {
        strandId: 'strand-math-money',
        strandTitle: 'Measurement & Kenyan Currency',
        learningAreaName: 'Mathematics',
        masteryPercentage: 60,
        totalAttempts: 8,
        correctAttempts: 5,
        status: 'DEVELOPING',
        lastPracticedDate: new Date().toISOString().split('T')[0]
      },
      {
        strandId: 'strand-sci-living',
        strandTitle: 'Living Things & Environment',
        learningAreaName: 'Science & Technology',
        masteryPercentage: 90,
        totalAttempts: 10,
        correctAttempts: 9,
        status: 'EXCEEDING',
        lastPracticedDate: new Date().toISOString().split('T')[0]
      },
      {
        strandId: 'strand-kisw-sarufi',
        strandTitle: 'Sarufi na Matumizi ya Lugha',
        learningAreaName: 'Kiswahili',
        masteryPercentage: 45,
        totalAttempts: 6,
        correctAttempts: 3,
        status: 'NEEDS_PRACTICE',
        lastPracticedDate: new Date().toISOString().split('T')[0]
      }
    ]
  };

  return {
    users,
    students,
    parents,
    teachers,
    classes,
    grades,
    learningAreas,
    strands,
    subStrands,
    learningOutcomes,
    lessons,
    gameWorlds,
    missions,
    questions,
    achievements,
    masteries: initialMasteries,
    sessionResults: [],
    analyticsEvents: [],
    xpTransactions: [
      {
        id: 'xp-init-01',
        studentId: 'student-amina-01',
        amount: 420,
        reason: 'Welcome bonus & completed Mission 01',
        timestamp: new Date().toISOString()
      }
    ],
    coinTransactions: [
      {
        id: 'coin-init-01',
        studentId: 'student-amina-01',
        amount: 185,
        reason: 'Initial savings & Mission 01 reward',
        timestamp: new Date().toISOString()
      }
    ],
    reviewQueue: [],
    subscriptions: [
      {
        id: 'sub-demo-waweru-01',
        userId: 'user-parent-waweru',
        studentIds: ['student-amina-01'],
        planId: 'MONTHLY',
        status: 'ACTIVE',
        startDate: new Date(Date.now() - 3600000 * 24 * 5).toISOString(),
        expiryDate: new Date(Date.now() + 3600000 * 24 * 25).toISOString(),
        gracePeriodExpiryDate: new Date(Date.now() + 3600000 * 24 * 27).toISOString(),
        autoRenew: true,
        createdAt: new Date(Date.now() - 3600000 * 24 * 5).toISOString(),
        updatedAt: new Date().toISOString()
      }
    ],
    paymentTransactions: [
      {
        id: 'tx-seed-01',
        checkoutRequestId: 'ws_CO_seed_01',
        userId: 'user-parent-waweru',
        studentId: 'student-amina-01',
        planId: 'MONTHLY',
        amountKes: 450,
        phoneNumber: '254712345678',
        mpesaReceiptNumber: 'SHK1849204',
        status: 'SUCCESS',
        paymentMethod: 'MPESA',
        createdAt: new Date(Date.now() - 3600000 * 24 * 5).toISOString(),
        completedAt: new Date(Date.now() - 3600000 * 24 * 5).toISOString()
      }
    ],
    referralRecords: [
      {
        code: 'AMINA254',
        ownerUserId: 'user-parent-waweru',
        totalReferrals: 1,
        bonusDaysEarned: 7,
        redeemedBy: [
          { userId: 'user-parent-kamau', redeemedAt: new Date().toISOString() }
        ],
        createdAt: new Date().toISOString()
      }
    ],
    dailyUsage: {}
  };
}

// -------------------------------------------------------------
// Database Access Class
// -------------------------------------------------------------
export class CbeDatabase {
  private data: CbeDatabaseSchema;

  constructor() {
    ensureDirectory();
    this.data = this.load();
  }

  private load(): CbeDatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.questions)) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('[CbeDatabase] Error reading existing DB file, re-seeding:', e);
    }
    const initial = generateInitialDatabase();
    this.saveDirect(initial);
    return initial;
  }

  private saveDirect(dataToSave: CbeDatabaseSchema) {
    if (
      process.env.NODE_ENV === 'test' ||
      process.env.JIFUNO_READONLY_DB === 'true' ||
      process.argv.some(arg => arg.includes('test') || arg.includes('audit')) ||
      process.env.npm_lifecycle_event?.includes('test') ||
      process.env.npm_lifecycle_event?.includes('build') ||
      process.env.npm_lifecycle_event === 'lint'
    ) {
      return;
    }
    if (isPostgresPersistenceActive()) {
      try {
        ensureDirectory();
        fs.writeFileSync(DB_FILE, JSON.stringify(dataToSave, null, 2), 'utf8');
      } catch (e) {
        // Read-only filesystem is expected in serverless production environments (e.g. Vercel)
      }
      return;
    }
    try {
      ensureDirectory();
      fs.writeFileSync(DB_FILE, JSON.stringify(dataToSave, null, 2), 'utf8');
    } catch (e) {
      console.error('[CbeDatabase] Failed to write database:', e);
    }
  }

  public save() {
    this.saveDirect(this.data);
  }

  // --- User & Auth ---
  public getUsers(): User[] {
    return this.data.users;
  }

  public findUserById(id: string): User | undefined {
    return this.data.users.find(u => u.id === id);
  }

  public findUserByEmail(email: string): User | undefined {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  public createUser(user: User): User {
    this.data.users.push(user);
    this.save();
    if (isPostgresPersistenceActive()) {
      upsertUserToPostgres(user).catch(err => console.warn('[CbeDatabase] Postgres user upsert warning:', err));
    }
    return user;
  }

  // --- Students ---
  public getStudentProfile(id: string): StudentProfile | undefined {
    return this.data.students.find(s => s.id === id || s.userId === id);
  }

  public getAllStudents(): StudentProfile[] {
    return this.data.students;
  }

  public updateStudent(id: string, updates: Partial<StudentProfile>): StudentProfile | undefined {
    const student = this.data.students.find(s => s.id === id || s.userId === id);
    if (!student) return undefined;
    Object.assign(student, updates);
    this.save();
    if (isPostgresPersistenceActive()) {
      upsertStudentProfileToPostgres(student).catch(err => console.warn('[CbeDatabase] Postgres student upsert warning:', err));
    }
    return student;
  }

  public createStudent(profile: StudentProfile): StudentProfile {
    this.data.students.push(profile);
    this.save();
    if (isPostgresPersistenceActive()) {
      upsertStudentProfileToPostgres(profile).catch(err => console.warn('[CbeDatabase] Postgres student upsert warning:', err));
    }
    return profile;
  }

  // --- Parents & Teachers ---
  public getParentProfile(userId: string): ParentProfile | undefined {
    return this.data.parents.find(p => p.userId === userId || p.id === userId);
  }

  public getTeacherProfile(userId: string): TeacherProfile | undefined {
    return this.data.teachers.find(t => t.userId === userId || t.id === userId);
  }

  public getClassesByTeacher(teacherId: string): SchoolClass[] {
    return this.data.classes.filter(c => c.teacherId === teacherId);
  }

  public getAllClasses(): SchoolClass[] {
    return this.data.classes;
  }

  public createClass(cls: SchoolClass): SchoolClass {
    this.data.classes.push(cls);
    this.save();
    return cls;
  }

  public addStudentToClass(classId: string, studentId: string): boolean {
    const cls = this.data.classes.find(c => c.id === classId || c.code.toUpperCase() === classId.toUpperCase());
    if (!cls) return false;
    if (!cls.studentIds.includes(studentId)) {
      cls.studentIds.push(studentId);
    }
    const student = this.getStudentProfile(studentId);
    if (student) {
      student.classId = cls.id;
    }
    this.save();
    return true;
  }

  public assignMissionToClass(classId: string, missionId: string): boolean {
    const cls = this.data.classes.find(c => c.id === classId);
    if (!cls) return false;
    if (!cls.assignedMissionIds.includes(missionId)) {
      cls.assignedMissionIds.push(missionId);
      this.save();
    }
    return true;
  }

  // --- Curriculum Hierarchy ---
  public getGrades(): Grade[] {
    return buildCanonicalGrades(this.data.grades);
  }

  public getLearningAreas(gradeId?: string): LearningArea[] {
    if (!gradeId) return this.data.learningAreas;
    return this.data.learningAreas.filter(la => la.gradeId === gradeId);
  }

  public getStrands(learningAreaId?: string): Strand[] {
    if (!learningAreaId) return this.data.strands;
    return this.data.strands.filter(s => s.learningAreaId === learningAreaId);
  }

  public getSubStrands(strandId?: string): SubStrand[] {
    if (!strandId) return this.data.subStrands;
    return this.data.subStrands.filter(ss => ss.strandId === strandId);
  }

  private normalizeGradeId(gradeId?: string | null): string | undefined {
    if (!gradeId) return undefined;
    const cleaned = String(gradeId).trim().toLowerCase().replace('_', '-');
    if (/^grade-[1-9]\d*$/.test(cleaned)) return cleaned;
    const match = cleaned.match(/^(?:grade|g)?([1-9]\d*)$/);
    return match ? `grade-${match[1]}` : cleaned;
  }

  public resolveGradeIdForSubStrand(subStrandId?: string): string | undefined {
    if (!subStrandId) return undefined;
    const ss = this.data.subStrands.find(s => s.id === subStrandId);
    if (ss) {
      const strand = this.data.strands.find(st => st.id === ss.strandId);
      if (strand) {
        const la = this.data.learningAreas.find(l => l.id === strand.learningAreaId);
        if (la?.gradeId) return this.normalizeGradeId(la.gradeId);
      }
    }
    const prefixMatch = subStrandId.toLowerCase().match(/(?:^|[-_])g([1-9]\d*)[-_]/);
    return prefixMatch ? `grade-${prefixMatch[1]}` : undefined;
  }

  public getLessonGradeId(lesson: Lesson): string | undefined {
    const explicit = (lesson as Lesson & { gradeId?: string }).gradeId;
    return this.normalizeGradeId(explicit) || this.resolveGradeIdForSubStrand(lesson.subStrandId);
  }

  public getMissionGradeId(mission: Mission): string | undefined {
    const explicit = (mission as Mission & { gradeId?: string }).gradeId;
    return this.normalizeGradeId(explicit) || this.resolveGradeIdForSubStrand(mission.subStrandId);
  }

  public getLessons(subStrandId?: string, gradeId?: string): Lesson[] {
    let lessons = subStrandId
      ? this.data.lessons.filter(l => l.subStrandId === subStrandId)
      : this.data.lessons;
    const targetGrade = this.normalizeGradeId(gradeId);
    if (targetGrade) {
      lessons = lessons.filter(l => this.getLessonGradeId(l) === targetGrade);
    }
    return lessons;
  }

  public getLessonById(lessonId: string): Lesson | undefined {
    return this.data.lessons.find(l => l.id === lessonId);
  }

  // --- Game Worlds & Missions ---
  public getGameWorlds(): GameWorld[] {
    return this.data.gameWorlds;
  }

  public getMissions(worldId?: string, gradeId?: string): Mission[] {
    let missions = worldId
      ? this.data.missions.filter(m => m.worldId === worldId)
      : this.data.missions;
    const targetGrade = this.normalizeGradeId(gradeId);
    if (targetGrade) {
      missions = missions.filter(m => this.getMissionGradeId(m) === targetGrade);
    }
    return missions;
  }

  public getMissionById(missionId: string): Mission | undefined {
    return this.data.missions.find(m => m.id === missionId);
  }

  // --- Questions Engine ---
  public getQuestionsForMission(missionId: string, expectedGradeId?: string): Question[] {
    const mission = this.getMissionById(missionId);
    if (!mission) return [];

    const missionGrade = this.getMissionGradeId(mission);
    const targetGrade = this.normalizeGradeId(expectedGradeId);
    if (targetGrade && missionGrade && missionGrade !== targetGrade) {
      return [];
    }
    if (targetGrade && !missionGrade) {
      return [];
    }

    const effectiveGrade = targetGrade || missionGrade;
    return this.data.questions.filter(q => {
      if (!mission.questionIds.includes(q.id)) return false;
      if (!effectiveGrade) return true;
      const explicitQGrade = this.normalizeGradeId((q as Question & { gradeId?: string }).gradeId);
      const inferredQGrade = explicitQGrade || this.resolveGradeIdForSubStrand(q.subStrandId);
      return !inferredQGrade || inferredQGrade === effectiveGrade;
    });
  }

  public getAllQuestions(): Question[] {
    return this.data.questions;
  }

  public getQuestionById(id: string): Question | undefined {
    return this.data.questions.find(q => q.id === id);
  }

  public addQuestion(question: Question): Question {
    this.data.questions.push(question);
    this.save();
    return question;
  }

  public upsertQuestion(question: Question): Question {
    const existingIndex = this.data.questions.findIndex(q => q.id === question.id);
    if (existingIndex >= 0) {
      this.data.questions[existingIndex] = { ...this.data.questions[existingIndex], ...question };
      this.save();
      return this.data.questions[existingIndex];
    } else {
      this.data.questions.push(question);
      this.save();
      return question;
    }
  }

  public updateQuestion(id: string, updates: Partial<Question>): Question | undefined {
    const q = this.data.questions.find(item => item.id === id);
    if (!q) return undefined;
    Object.assign(q, updates);
    this.save();
    return q;
  }

  // --- Achievements & Badges ---
  public getAchievements(): Achievement[] {
    return this.data.achievements;
  }

  public getAchievementById(id: string): Achievement | undefined {
    return this.data.achievements.find(a => a.id === id || a.code === id);
  }

  // --- Progress & Mastery ---
  public getMasteriesForStudent(studentId: string): StrandMastery[] {
    return this.data.masteries[studentId] || [];
  }

  public updateStrandMastery(
    studentId: string,
    strandId: string,
    isCorrect: boolean,
    strandTitle: string,
    learningAreaName: string,
    options?: { questionId?: string; usedHint?: boolean }
  ) {
    if (!this.data.masteries[studentId]) {
      this.data.masteries[studentId] = [];
    }
    const list = this.data.masteries[studentId];
    let entry = list.find(m => m.strandId === strandId);
    const today = new Date().toISOString().split('T')[0];

    if (options?.questionId) {
      const explainable = calculateExplainableMastery({
        existing: entry,
        newAttempt: {
          questionId: options.questionId,
          isCorrect,
          usedHint: options.usedHint
        }
      });

      if (!entry) {
        entry = {
          strandId,
          strandTitle,
          learningAreaName,
          masteryPercentage: explainable.masteryPercentage,
          totalAttempts: explainable.totalAttempts,
          correctAttempts: explainable.correctAttempts,
          status: explainable.cbcStatus,
          masteryStage: explainable.masteryStage,
          uniqueQuestionsAttempted: explainable.uniqueQuestionsAttempted,
          uniqueQuestionsCorrect: explainable.uniqueQuestionsCorrect,
          attemptedQuestionIds: explainable.attemptedQuestionIds,
          correctQuestionIds: explainable.correctQuestionIds,
          recentAccuracy: explainable.recentAccuracy,
          hintUsageCount: explainable.hintUsageCount,
          lastPracticedDate: today
        };
        list.push(entry);
      } else {
        entry.totalAttempts = explainable.totalAttempts;
        entry.correctAttempts = explainable.correctAttempts;
        entry.masteryPercentage = explainable.masteryPercentage;
        entry.status = explainable.cbcStatus;
        entry.masteryStage = explainable.masteryStage;
        entry.uniqueQuestionsAttempted = explainable.uniqueQuestionsAttempted;
        entry.uniqueQuestionsCorrect = explainable.uniqueQuestionsCorrect;
        entry.attemptedQuestionIds = explainable.attemptedQuestionIds;
        entry.correctQuestionIds = explainable.correctQuestionIds;
        entry.recentAccuracy = explainable.recentAccuracy;
        entry.hintUsageCount = explainable.hintUsageCount;
        entry.lastPracticedDate = today;
      }
    } else if (!entry) {
      entry = {
        strandId,
        strandTitle,
        learningAreaName,
        masteryPercentage: isCorrect ? 100 : 0,
        totalAttempts: 1,
        correctAttempts: isCorrect ? 1 : 0,
        status: isCorrect ? 'DEVELOPING' : 'NEEDS_PRACTICE',
        masteryStage: 'LEARNING',
        uniqueQuestionsAttempted: 1,
        uniqueQuestionsCorrect: isCorrect ? 1 : 0,
        lastPracticedDate: today
      };
      list.push(entry);
    } else {
      entry.totalAttempts += 1;
      if (isCorrect) entry.correctAttempts += 1;
      entry.masteryPercentage = Math.round((entry.correctAttempts / entry.totalAttempts) * 100);
      if (entry.masteryPercentage >= 90) {
        entry.status = 'EXCEEDING';
        entry.masteryStage = entry.totalAttempts >= 3 ? 'MASTERED' : 'NEARLY_MASTERED';
      } else if (entry.masteryPercentage >= 75) {
        entry.status = 'PROFICIENT';
        entry.masteryStage = 'NEARLY_MASTERED';
      } else if (entry.masteryPercentage >= 50) {
        entry.status = 'DEVELOPING';
        entry.masteryStage = 'PRACTISING';
      } else {
        entry.status = 'NEEDS_PRACTICE';
        entry.masteryStage = 'LEARNING';
      }
      entry.lastPracticedDate = today;
    }
    this.save();
  }

  // --- Adaptive Difficulty: per-skill ratings ---
  public getSkillRatings(studentId: string): SkillRatingState[] {
    return this.data.skillRatings?.[studentId] ?? [];
  }

  /**
   * Records one answered question against the learner's rating for a skill
   * (a sub-strand). Returns the updated rating and the state before this
   * answer, so callers can tell whether the learner was struggling.
   */
  public recordSkillAttempt(
    studentId: string,
    skillId: string,
    difficulty: DifficultyInput,
    isCorrect: boolean,
    usedHint = false
  ): { before: SkillRatingState; after: SkillRatingState } {
    if (!this.data.skillRatings) this.data.skillRatings = {};
    if (!this.data.skillRatings[studentId]) this.data.skillRatings[studentId] = [];
    const list = this.data.skillRatings[studentId];

    const index = list.findIndex(r => r.skillId === skillId);
    const before = index >= 0 ? list[index] : createSkillRating(skillId);
    const after = updateSkillRating(before, {
      questionRating: difficultyToRating(difficulty),
      isCorrect,
      usedHint
    });

    if (index >= 0) {
      list[index] = after;
    } else {
      list.push(after);
    }
    this.save();
    return { before, after };
  }

  public updateStudentGrade(studentId: string, gradeId: string): StudentProfile | undefined {
    const normalized = gradeId.toLowerCase().trim();
    if (!getActiveGrades().some(g => g.id === normalized)) {
      return undefined;
    }
    return this.updateStudent(studentId, { gradeId: normalized });
  }

  // --- Progression, XP, Coins Transactions ---
  public recordXpTransaction(studentId: string, amount: number, reason: string) {
    this.data.xpTransactions.push({
      id: `xp-tx-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      studentId,
      amount,
      reason,
      timestamp: new Date().toISOString()
    });
    this.save();
  }

  public recordCoinTransaction(studentId: string, amount: number, reason: string) {
    this.data.coinTransactions.push({
      id: `coin-tx-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      studentId,
      amount,
      reason,
      timestamp: new Date().toISOString()
    });
    this.save();
  }

  public recordSessionResult(result: LearningSessionResult) {
    this.data.sessionResults.push(result);
    this.save();
  }

  public getSessionResultsForStudent(studentId: string): LearningSessionResult[] {
    return this.data.sessionResults.filter(s => s.studentId === studentId);
  }

  public getSessionResults(): LearningSessionResult[] {
    return this.data.sessionResults || [];
  }

  // --- Analytics & Telemetry ---
  public logAnalytics(event: LearningAnalyticsEvent) {
    this.data.analyticsEvents.push(event);
    if (this.data.analyticsEvents.length > 5000) {
      this.data.analyticsEvents.splice(0, 1000); // Ring buffer protection
    }
    this.save();
  }

  public getAnalyticsEvents(limit = 100): LearningAnalyticsEvent[] {
    return this.data.analyticsEvents.slice(-limit);
  }

  // --- Spaced Repetition Review Queue ---
  public getReviewQueue(learnerId?: string): ReviewQueueItem[] {
    if (!this.data.reviewQueue) this.data.reviewQueue = [];
    if (learnerId) {
      return this.data.reviewQueue.filter(item => item.learner_id === learnerId);
    }
    return this.data.reviewQueue;
  }

  public upsertReviewQueueItem(item: ReviewQueueItem): ReviewQueueItem {
    if (!this.data.reviewQueue) this.data.reviewQueue = [];
    const index = this.data.reviewQueue.findIndex(
      r => r.learner_id === item.learner_id && r.question_id === item.question_id
    );
    if (index >= 0) {
      this.data.reviewQueue[index] = { ...this.data.reviewQueue[index], ...item };
      this.save();
      return this.data.reviewQueue[index];
    } else {
      const newItem = {
        id: item.id || `rq-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        ...item
      };
      this.data.reviewQueue.push(newItem);
      this.save();
      return newItem;
    }
  }

  public processReviewResult(learnerId: string, questionId: string, isCorrect: boolean): ReviewQueueItem {
    if (!this.data.reviewQueue) this.data.reviewQueue = [];
    const existing = this.data.reviewQueue.find(
      r => r.learner_id === learnerId && r.question_id === questionId
    );
    const currentInterval = existing ? existing.interval_days : 1;
    const { intervalDays, status, nextReviewAt } = calculateNextReviewInterval(currentInterval, isCorrect);

    const updated: ReviewQueueItem = {
      id: existing?.id || `rq-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      learner_id: learnerId,
      question_id: questionId,
      interval_days: intervalDays,
      next_review_at: nextReviewAt,
      times_reviewed: (existing?.times_reviewed || 0) + 1,
      consecutive_correct: isCorrect ? (existing?.consecutive_correct || 0) + 1 : 0,
      status
    };

    return this.upsertReviewQueueItem(updated);
  }

  // --- Monetization & Subscriptions ---
  public getSubscriptions(userId?: string): SubscriptionRecord[] {
    if (!this.data.subscriptions) this.data.subscriptions = [];
    if (userId) {
      return this.data.subscriptions.filter(s => s.userId === userId || s.studentIds.includes(userId));
    }
    return this.data.subscriptions;
  }

  public getSubscriptionForUser(userId: string): SubscriptionRecord | undefined {
    if (!this.data.subscriptions) this.data.subscriptions = [];
    const nowMs = Date.now();
    for (const s of this.data.subscriptions) {
      if (s.userId === userId || s.studentIds.includes(userId)) {
        const effectiveStatus = resolveEffectiveSubscriptionStatus(s, nowMs);
        if (s.status !== effectiveStatus) {
          s.status = effectiveStatus;
          s.updatedAt = new Date(nowMs).toISOString();
        }
        if (effectiveStatus === 'ACTIVE' || effectiveStatus === 'GRACE_PERIOD') {
          return s;
        }
      }
    }
    return undefined;
  }

  // `persist: false` skips the fire-and-forget Postgres write so a caller can await it itself
  // (see activateSubscriptionDurable). Default behaviour is unchanged.
  public upsertSubscription(sub: SubscriptionRecord, opts?: { persist?: boolean }): SubscriptionRecord {
    if (!this.data.subscriptions) this.data.subscriptions = [];
    const persist = opts?.persist !== false;
    const index = this.data.subscriptions.findIndex(s => s.id === sub.id || s.userId === sub.userId);
    if (index >= 0) {
      this.data.subscriptions[index] = { ...this.data.subscriptions[index], ...sub, updatedAt: new Date().toISOString() };
      this.save();
      if (persist && isPostgresPersistenceActive()) {
        upsertSubscriptionToPostgres(this.data.subscriptions[index]).catch(err => console.warn('[CbeDatabase] Postgres subscription upsert warning:', err));
      }
      return this.data.subscriptions[index];
    } else {
      this.data.subscriptions.push(sub);
      this.save();
      if (persist && isPostgresPersistenceActive()) {
        upsertSubscriptionToPostgres(sub).catch(err => console.warn('[CbeDatabase] Postgres subscription upsert warning:', err));
      }
      return sub;
    }
  }

  public activateSubscription(params: {
    userId: string;
    planId: SubscriptionPlanId;
    studentIds: string[];
    referralBonusDays?: number;
    paymentId?: string;
  }, opts?: { persist?: boolean }): SubscriptionRecord {
    const plan = SUBSCRIPTION_PLANS[params.planId] || SUBSCRIPTION_PLANS.MONTHLY;
    const now = new Date();
    const durationDays = plan.durationDays + (params.referralBonusDays || 0);

    const expiryDate = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);
    const gracePeriodExpiryDate = new Date(expiryDate.getTime() + 48 * 60 * 60 * 1000);

    const rawStudents =
      params.studentIds && params.studentIds.length > 0
        ? params.studentIds
        : ['student-amina-01'];
    const { studentIds } = enforcePlanLearnerLimit(params.planId, rawStudents);

    const record: SubscriptionRecord = {
      id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: params.userId,
      studentIds,
      planId: params.planId,
      status: 'ACTIVE',
      startDate: now.toISOString(),
      expiryDate: expiryDate.toISOString(),
      gracePeriodExpiryDate: gracePeriodExpiryDate.toISOString(),
      autoRenew: true,
      lastPaymentId: params.paymentId,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    };

    return this.upsertSubscription(record, opts);
  }

  /**
   * Activate a subscription and WAIT for the Postgres write. On serverless hosts (Vercel) the
   * function can be frozen as soon as the response is sent, so a fire-and-forget write may never
   * land. `persisted` is false when Postgres is active but the write failed.
   */
  public async activateSubscriptionDurable(params: Parameters<CbeDatabase['activateSubscription']>[0]): Promise<{ record: SubscriptionRecord; persisted: boolean }> {
    const record = this.activateSubscription(params, { persist: false });
    if (!isPostgresPersistenceActive()) return { record, persisted: true };
    const persisted = await upsertSubscriptionToPostgres(record);
    return { record, persisted };
  }

  // --- Payment Transactions ---
  public getPaymentTransactions(userId?: string): PaymentTransaction[] {
    if (!this.data.paymentTransactions) this.data.paymentTransactions = [];
    if (userId) {
      return this.data.paymentTransactions.filter(t => t.userId === userId);
    }
    return this.data.paymentTransactions;
  }

  public getTransactionByCheckoutId(checkoutRequestId: string): PaymentTransaction | undefined {
    if (!this.data.paymentTransactions) this.data.paymentTransactions = [];
    return this.data.paymentTransactions.find(t => t.checkoutRequestId === checkoutRequestId);
  }

  public recordPaymentTransaction(tx: PaymentTransaction, opts?: { persist?: boolean }): PaymentTransaction {
    if (!this.data.paymentTransactions) this.data.paymentTransactions = [];
    const persist = opts?.persist !== false;
    const index = this.data.paymentTransactions.findIndex(
      t => t.id === tx.id || t.checkoutRequestId === tx.checkoutRequestId
    );
    if (index >= 0) {
      this.data.paymentTransactions[index] = { ...this.data.paymentTransactions[index], ...tx };
      this.save();
      if (persist && isPostgresPersistenceActive()) {
        insertPaymentTransactionToPostgres(this.data.paymentTransactions[index]).catch(err => console.warn('[CbeDatabase] Postgres payment upsert warning:', err));
      }
      return this.data.paymentTransactions[index];
    } else {
      this.data.paymentTransactions.push(tx);
      this.save();
      if (persist && isPostgresPersistenceActive()) {
        insertPaymentTransactionToPostgres(tx).catch(err => console.warn('[CbeDatabase] Postgres payment insert warning:', err));
      }
      return tx;
    }
  }

  public updatePaymentTransaction(id: string, updates: Partial<PaymentTransaction>, opts?: { persist?: boolean }): PaymentTransaction | undefined {
    if (!this.data.paymentTransactions) this.data.paymentTransactions = [];
    const tx = this.data.paymentTransactions.find(t => t.id === id || t.checkoutRequestId === id);
    if (!tx) return undefined;
    Object.assign(tx, updates);
    this.save();
    if (opts?.persist !== false && isPostgresPersistenceActive()) {
      updatePaymentTransactionInPostgres(id, updates).catch(err => console.warn('[CbeDatabase] Postgres payment update warning:', err));
    }
    return tx;
  }

  /** Record a payment and WAIT for the Postgres write (see activateSubscriptionDurable). */
  public async recordPaymentTransactionDurable(tx: PaymentTransaction): Promise<{ tx: PaymentTransaction; persisted: boolean }> {
    const saved = this.recordPaymentTransaction(tx, { persist: false });
    if (!isPostgresPersistenceActive()) return { tx: saved, persisted: true };
    const persisted = await insertPaymentTransactionToPostgres(saved);
    return { tx: saved, persisted };
  }

  /** Update a payment and WAIT for the Postgres write (see activateSubscriptionDurable). */
  public async updatePaymentTransactionDurable(id: string, updates: Partial<PaymentTransaction>): Promise<{ tx: PaymentTransaction | undefined; persisted: boolean }> {
    const tx = this.updatePaymentTransaction(id, updates, { persist: false });
    if (!tx || !isPostgresPersistenceActive()) return { tx, persisted: true };
    const persisted = await updatePaymentTransactionInPostgres(id, updates);
    return { tx, persisted };
  }

  /**
   * Merge a payment read from Postgres into this instance's memory (no write-back). Used because
   * the STK push and Safaricom's callback can be served by different serverless instances.
   */
  public hydratePaymentTransaction(stored: PaymentTransaction): PaymentTransaction {
    if (!this.data.paymentTransactions) this.data.paymentTransactions = [];
    const index = this.data.paymentTransactions.findIndex(
      t => t.id === stored.id || t.checkoutRequestId === stored.checkoutRequestId
    );
    if (index >= 0) {
      this.data.paymentTransactions[index] = { ...this.data.paymentTransactions[index], ...stored };
      return this.data.paymentTransactions[index];
    }
    this.data.paymentTransactions.push(stored);
    return stored;
  }

  // --- Freemium Access Control ---
  public checkFreemiumAccess(
    studentId: string,
    subjectId?: string,
    options?: { isReviewOrRecovery?: boolean }
  ): FreemiumAccessCheck {
    const sub = this.getSubscriptionForUser(studentId);
    const today = new Date().toISOString().split('T')[0];
    const usageKey = `${studentId}:${today}`;
    if (!this.data.dailyUsage) this.data.dailyUsage = {};
    const usage = this.data.dailyUsage[usageKey] || { date: today, lessonCount: 0, questionsAnswered: 0 };

    const check = evaluateLearnerEntitlement({
      subscription: sub,
      dailyLessonsUsed: usage.lessonCount,
      learningAreaId: subjectId,
      isReviewOrRecovery: options?.isReviewOrRecovery
    });

    if (check.isPremium) {
      return {
        ...check,
        dailyLessonsRemaining: Infinity,
        dailyLessonsUsed: 0
      };
    }

    return check;
  }

  public recordLessonAttemptForFreemium(studentId: string): void {
    const today = new Date().toISOString().split('T')[0];
    const usageKey = `${studentId}:${today}`;
    if (!this.data.dailyUsage) this.data.dailyUsage = {};
    if (!this.data.dailyUsage[usageKey]) {
      this.data.dailyUsage[usageKey] = { date: today, lessonCount: 0, questionsAnswered: 0 };
    }
    this.data.dailyUsage[usageKey].lessonCount += 1;
    this.save();
    if (isPostgresPersistenceActive()) {
      incrementDailyLessonCountInPostgres(studentId, today).catch(err => console.warn('[CbeDatabase] Postgres freemium count warning:', err));
    }
  }

  // --- Growth Loops & Referrals ---
  public getReferralRecord(userId: string): ReferralRecord {
    if (!this.data.referralRecords) this.data.referralRecords = [];
    let rec = this.data.referralRecords.find(r => r.ownerUserId === userId);
    if (!rec) {
      const code = `JIFUNO${userId.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase()}${Math.floor(10 + Math.random() * 89)}`;
      rec = {
        code,
        ownerUserId: userId,
        totalReferrals: 0,
        bonusDaysEarned: 0,
        redeemedBy: [],
        createdAt: new Date().toISOString()
      };
      this.data.referralRecords.push(rec);
      this.save();
      if (isPostgresPersistenceActive()) {
        upsertReferralRecordToPostgres(rec).catch(err => console.warn('[CbeDatabase] Postgres referral upsert warning:', err));
      }
    }
    return rec;
  }

  public applyReferralCode(redeemingUserId: string, referralCode: string): { success: boolean; message: string; bonusDays: number } {
    if (!this.data.referralRecords) this.data.referralRecords = [];
    const normalizedCode = referralCode.trim().toUpperCase();
    const rec = this.data.referralRecords.find(r => r.code === normalizedCode);

    if (!rec) {
      return { success: false, message: 'Referral code not found.', bonusDays: 0 };
    }

    if (rec.ownerUserId === redeemingUserId) {
      return { success: false, message: 'You cannot redeem your own referral code.', bonusDays: 0 };
    }

    const alreadyRedeemed = rec.redeemedBy.some(r => r.userId === redeemingUserId);
    if (alreadyRedeemed) {
      return { success: false, message: 'You have already redeemed this referral code.', bonusDays: 0 };
    }

    rec.totalReferrals += 1;
    rec.bonusDaysEarned += 7;
    rec.redeemedBy.push({ userId: redeemingUserId, redeemedAt: new Date().toISOString() });

    const inviterSub = this.getSubscriptionForUser(rec.ownerUserId);
    if (inviterSub) {
      const currentExp = new Date(inviterSub.expiryDate);
      const newExp = new Date(currentExp.getTime() + 7 * 24 * 60 * 60 * 1000);
      inviterSub.expiryDate = newExp.toISOString();
      inviterSub.gracePeriodExpiryDate = new Date(newExp.getTime() + 48 * 60 * 60 * 1000).toISOString();
      this.upsertSubscription(inviterSub);
    }

    this.save();
    if (isPostgresPersistenceActive()) {
      upsertReferralRecordToPostgres(rec).catch(err => console.warn('[CbeDatabase] Postgres referral update warning:', err));
    }
    return {
      success: true,
      message: 'Referral code applied! You and your referrer both earned +7 free days of Jifuno Premium! 🎁',
      bonusDays: 7
    };
  }
}

// Singleton database instance
export const cbeDb = new CbeDatabase();
