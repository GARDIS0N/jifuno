import { validateQuestion } from '../src/utils/questionValidator.js';
import { normalizeQuestion, evaluateAnswer, resolveCorrectAnswerText } from '../src/utils/answerValidation.js';
import { getShuffledOptions } from '../src/utils/optionShuffler.js';
import { auditArithmeticAndOptionsForQuestion } from '../scripts/audit_and_validate_questions.js';

let passed = 0;
let failed = 0;

function assert(cond: boolean, msg: string) {
  if (cond) {
    console.log(`  ✅ [PASS] ${msg}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${msg}`);
    failed++;
  }
}

console.log('===========================================================');
console.log('🔢 VARIABLE OPTION COUNTS TEST SUITE (2, 3, and 4 options)');
console.log('===========================================================');

// 1. 2-option question (real binary confusion: their vs there)
const q2: any = {
  id: 'q-var-2',
  subStrandId: 'ss-eng',
  type: 'MULTIPLE_CHOICE',
  prompt: 'Choose the correct word: "The pupils left ___ books on the desk."',
  options: [
    { id: 'opt-1', text: 'their' },
    { id: 'opt-2', text: 'there', why_wrong: '"There" refers to a place, not belonging to people.' }
  ],
  correctOptionId: 'opt-1',
  explanation: '"Their" shows ownership by the pupils.'
};

// 2. 3-option question (close learner mistakes: 405 vs 450 vs 4005)
const q3: any = {
  id: 'q-var-3',
  subStrandId: 'ss-math',
  type: 'MULTIPLE_CHOICE',
  prompt: 'Write four hundred and five in numerals.',
  options: [
    { id: 'opt-1', text: '450', why_wrong: '450 has 5 tens and 0 ones (four hundred and fifty).' },
    { id: 'opt-2', text: '405' },
    { id: 'opt-3', text: '4005', why_wrong: '4005 is four thousand and five.' }
  ],
  correctOptionId: 'opt-2',
  explanation: 'Four hundred and five has 4 hundreds, 0 tens, and 5 ones: 405.'
};

// 3. 4-option question (standard science processes)
const q4: any = {
  id: 'q-var-4',
  subStrandId: 'ss-sci',
  type: 'MULTIPLE_CHOICE',
  prompt: 'Which process turns liquid water into water vapour when heated?',
  options: [
    { id: 'opt-1', text: 'Condensation', why_wrong: 'Condensation changes vapour back into liquid water.' },
    { id: 'opt-2', text: 'Freezing', why_wrong: 'Freezing changes liquid water into solid ice.' },
    { id: 'opt-3', text: 'Evaporation' },
    { id: 'opt-4', text: 'Melting', why_wrong: 'Melting changes solid ice into liquid water.' }
  ],
  correctOptionId: 'opt-3',
  explanation: 'Heating liquid water causes evaporation into water vapour.'
};

// 4. 2-option READING_COMPREHENSION
const q2rc: any = {
  id: 'q-var-2rc',
  subStrandId: 'ss-eng',
  type: 'READING_COMPREHENSION',
  readingPassage: 'Wanjiku watered her seedlings every morning before school.',
  prompt: 'When did Wanjiku water her seedlings?',
  options: [
    { id: 'opt-1', text: 'Every morning' },
    { id: 'opt-2', text: 'Every evening', why_wrong: 'The passage says she watered them before school in the morning.' }
  ],
  correctOptionId: 'opt-1',
  explanation: 'She watered them every morning before school.'
};

for (const [label, rawQ, rightId, wrongId, expectedText] of [
  ['2-option MCQ', q2, 'opt-1', 'opt-2', 'their'],
  ['3-option MCQ', q3, 'opt-2', 'opt-1', '405'],
  ['4-option MCQ', q4, 'opt-3', 'opt-1', 'Evaporation'],
  ['2-option READING_COMPREHENSION', q2rc, 'opt-1', 'opt-2', 'Every morning']
] as const) {
  const norm = normalizeQuestion(rawQ);
  assert(validateQuestion(norm) === null, `${label}: validateQuestion accepts ${norm.options?.length} options`);
  assert(evaluateAnswer(norm, rightId) === true, `${label}: evaluateAnswer accepts correct option`);
  assert(evaluateAnswer(norm, wrongId) === false, `${label}: evaluateAnswer rejects wrong option`);
  assert(resolveCorrectAnswerText(norm) === expectedText, `${label}: resolveCorrectAnswerText returns "${expectedText}"`);
  assert(auditArithmeticAndOptionsForQuestion(norm, 'test').length === 0, `${label}: audit passes with 0 issues`);

  // Verify why_wrong normalized into option.explanation
  const wrongOpt = norm.options?.find(o => o.id === wrongId);
  assert(Boolean(wrongOpt?.explanation && wrongOpt.explanation.length > 0), `${label}: close distractor preserves whyWrong explanation`);
}

// 5. Verify 2-option shuffling mixes positions across different attempt seeds
const positions = new Set<number>();
for (let i = 0; i < 20; i++) {
  const shuffled = getShuffledOptions(q2.options, `att-seed-${i}_${q2.id}`, q2);
  positions.add(shuffled.findIndex(o => o.id === q2.correctOptionId));
}
assert(positions.has(0) && positions.has(1), '2-option shuffling mixes correct answer across both index 0 and index 1');

// 6. Reject 1-option question
const q1Invalid: any = { ...q2, id: 'q-var-1', options: [{ id: 'opt-1', text: 'Only one' }] };
assert(validateQuestion(q1Invalid) !== null, '1-option MCQ is properly rejected by validateQuestion');

console.log(`\n===========================================================`);
console.log(`Variable Option Counts: ${passed} passed, ${failed} failed`);
console.log(`===========================================================`);
process.exit(failed > 0 ? 1 : 0);
