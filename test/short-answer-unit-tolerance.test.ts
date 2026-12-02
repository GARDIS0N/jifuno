import assert from 'node:assert/strict';
import {
  evaluatePublishedLessonAnswer,
  isFreeTextWordAnswerMatch,
  isShortAnswerUnitTolerantMatch
} from '../server/learnerPublishedContentService.js';
import { ContentReviewItem } from '../src/types/contentReview.js';

interface TestCase {
  label: string;
  submitted: string;
  canonical: string;
  expected: boolean;
}

const cases: TestCase[] = [
  // Decorative unit omitted / added
  { label: 'Bare number for counted noun ("48" -> "48 trees")', submitted: '48', canonical: '48 trees', expected: true },
  { label: 'Currency added to bare number ("KES 48" -> "48")', submitted: 'KES 48', canonical: '48', expected: true },
  { label: 'Bare number for currency ("48" -> "KES 48")', submitted: '48', canonical: 'KES 48', expected: true },
  { label: 'Counted noun added to bare number ("48 trees" -> "48")', submitted: '48 trees', canonical: '48', expected: true },
  { label: 'Currency synonym ("Ksh. 1,500" -> "KES 1,500")', submitted: 'Ksh. 1,500', canonical: 'KES 1,500', expected: true },
  { label: 'Bare number + thousands separator ("1500" -> "KES 1,500")', submitted: '1500', canonical: 'KES 1,500', expected: true },
  { label: 'Space thousands + currency ("kes   1 500" -> "1,500")', submitted: 'kes   1 500', canonical: '1,500', expected: true },
  { label: 'Mixed case + extra spaces ("  48   TREES  " -> "48 trees")', submitted: '  48   TREES  ', canonical: '48 trees', expected: true },
  { label: 'Decimal value with omitted unit ("10.75" -> "10.75 kg")', submitted: '10.75', canonical: '10.75 kg', expected: true },
  { label: 'Shillings suffix synonym ("48 shillings" -> "KES 48")', submitted: '48 shillings', canonical: 'KES 48', expected: true },

  // Safety rejections (must NOT accept wrong numbers or conflicting units)
  { label: 'Reject wrong number ("49" -> "48 trees")', submitted: '49', canonical: '48 trees', expected: false },
  { label: 'Reject wrong currency amount ("KES 50" -> "48")', submitted: 'KES 50', canonical: '48', expected: false },
  { label: 'Reject conflicting length units ("48 cm" -> "48 m")', submitted: '48 cm', canonical: '48 m', expected: false },
  { label: 'Reject conflicting noun units ("48 apples" -> "48 trees")', submitted: '48 apples', canonical: '48 trees', expected: false },
  { label: 'Reject currency vs non-currency unit ("KES 48" -> "48 trees")', submitted: 'KES 48', canonical: '48 trees', expected: false },
  { label: 'Reject comma list collapsed to number ("234" -> "2, 3, 4")', submitted: '234', canonical: '2, 3, 4', expected: false },
  { label: 'Reject algebraic expression stripped ("3" -> "3x + 40")', submitted: '3', canonical: '3x + 40', expected: false }
];

let passed = 0;
for (const tc of cases) {
  const actual = isShortAnswerUnitTolerantMatch(tc.submitted, tc.canonical);
  assert.equal(actual, tc.expected, `Failed: ${tc.label} (expected ${tc.expected}, got ${actual})`);
  passed++;
  console.log(`PASS [${actual ? 'ACCEPT' : 'REJECT'}] ${tc.label}`);
}

// End-to-end check through evaluatePublishedLessonAnswer for SHORT_ANSWER
const publishedFixture: ContentReviewItem = {
  id: 'fixture-unit-tolerance',
  itemType: 'LESSON',
  gradeId: 'grade-4',
  learningArea: 'Mathematics',
  strand: 'Numbers',
  subStrand: 'Multiplication',
  topicId: '4.1',
  topicTitle: 'Multiplication',
  scopeStatus: 'UNVERIFIED',
  scopeSourceUrls: [],
  difficulty: 'CORE',
  status: 'PUBLISHED',
  currentVersion: 1,
  publishedVersion: 1,
  publishedVersionId: 'fixture-unit-tolerance-v1',
  publishedContentHash: 'hash',
  content: {
    title: 'Multiplication',
    explanation: 'Multiply numbers.',
    practiceQuestions: [
      { id: 'q-trees', type: 'SHORT_ANSWER', prompt: 'How many trees?', options: [], correctAnswer: '48 trees', explanation: '4 x 12 = 48 trees', difficulty: 'CORE' },
      { id: 'q-bare', type: 'SHORT_ANSWER', prompt: 'Find 24 x 2.', options: [], correctAnswer: '48', explanation: '24 x 2 = 48', difficulty: 'CORE' }
    ]
  },
  qualityChecks: {
    checks_passed: true,
    duplicate_ok: true,
    similarity_ok: true,
    similarity_score: 0,
    similarity_sources_compared: [],
    similarity_note: '',
    kenyan_context_ok: true,
    scope_status: 'UNVERIFIED',
    failure_reasons: []
  },
  provenance: {
    source_ids: [],
    scope_use_only: true,
    licence: 'JIFUNO-ORIGINAL',
    author_type: 'ai_generated',
    generation_date: new Date().toISOString(),
    model: 'test',
    reviewer: 'admin-1',
    status: 'PUBLISHED'
  },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

assert.equal(evaluatePublishedLessonAnswer(publishedFixture, 'q-trees', '48')?.isCorrect, true);
assert.equal(evaluatePublishedLessonAnswer(publishedFixture, 'q-bare', 'KES 48')?.isCorrect, true);
assert.equal(evaluatePublishedLessonAnswer(publishedFixture, 'q-trees', '48 mangoes')?.isCorrect, false);
assert.equal(evaluatePublishedLessonAnswer(publishedFixture, 'q-trees', '49')?.isCorrect, false);

// Per-question acceptedAnswers list + strict plural & case tolerance (NO fuzzy matching)
interface WordTestCase {
  label: string;
  submitted: string;
  canonical: string;
  acceptedAnswers?: string[];
  expected: boolean;
}

const wordCases: WordTestCase[] = [
  // Accepted-answer list + case + plural tolerance
  { label: 'Per-question acceptedAnswer exact ("sprout" in acceptedAnswers for "germination")', submitted: 'sprout', canonical: 'germination', acceptedAnswers: ['sprouting', 'sprout', 'seed germination'], expected: true },
  { label: 'Per-question acceptedAnswer mixed case ("SEED GERMINATION")', submitted: 'SEED GERMINATION', canonical: 'germination', acceptedAnswers: ['sprouting', 'sprout', 'seed germination'], expected: true },
  { label: 'Regular plural -s ("roots" -> "root")', submitted: 'roots', canonical: 'root', expected: true },
  { label: 'Singular for plural canonical ("noun" -> "Proper nouns" via acceptedAnswers)', submitted: 'proper noun', canonical: 'proper nouns', expected: true },
  { label: 'Plural -es ("branches" -> "branch")', submitted: 'BRANCHES', canonical: 'branch', expected: true },
  { label: 'Plural -ies ("counties" -> "county")', submitted: 'Counties', canonical: 'county', expected: true },
  { label: 'Plural in acceptedAnswers ("warmths" / "water, warmth, air" -> "water, air and warmth")', submitted: 'WATER, WARMTH, AIR', canonical: 'water, air and warmth', acceptedAnswers: ['water, warmth, air', 'moisture, warmth and oxygen'], expected: true },
  { label: 'Trailing period ignored ("Mammals." -> "mammal")', submitted: 'Mammals.', canonical: 'mammal', expected: true },

  // Strict non-fuzzy rejections (must NEVER accept wrong/similar-looking words)
  { label: 'Reject edit-distance 1 wrong word ("three" -> "tree")', submitted: 'three', canonical: 'tree', expected: false },
  { label: 'Reject similar-sounding wrong science term ("shoot" -> "root")', submitted: 'shoot', canonical: 'root', expected: false },
  { label: 'Reject related-but-wrong grammar term ("pronoun" -> "noun")', submitted: 'pronoun', canonical: 'noun', expected: false },
  { label: 'Reject wrong biology term ("phototropism" -> "photosynthesis")', submitted: 'phototropism', canonical: 'photosynthesis', expected: false },
  { label: 'Reject misspelled word ("germinashun" -> "germination")', submitted: 'germinashun', canonical: 'germination', expected: false },
  { label: 'Reject -ss invariant stem mangling ("clas" -> "class")', submitted: 'clas', canonical: 'class', expected: false },
  { label: 'Reject unaccepted synonym ("rain" not in acceptedAnswers for "evaporation")', submitted: 'rain', canonical: 'evaporation', acceptedAnswers: ['vaporisation', 'vaporization'], expected: false }
];

let wordPassed = 0;
for (const tc of wordCases) {
  const actual = isFreeTextWordAnswerMatch(tc.submitted, tc.canonical, tc.acceptedAnswers);
  assert.equal(actual, tc.expected, `Failed: ${tc.label} (expected ${tc.expected}, got ${actual})`);
  wordPassed++;
  console.log(`PASS [${actual ? 'ACCEPT' : 'REJECT'}] ${tc.label}`);
}

console.log(`\nALL ${passed} unit-tolerance + ${wordPassed} word/plural/acceptedAnswers + 4 E2E assertions PASSED.`);
