import { evaluateAnswer, resolveCorrectAnswerText } from '../src/utils/answerValidation.js';
import { getNairobiDateString } from '../server/gameEngine.js';
import { cbeApi } from '../src/services/cbeApi.js';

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
console.log('🎯 P3 CORE LOOP: GRADING ALL 5 FIXED TYPES + EAT STREAKS');
console.log('===========================================================');

// 1. READING_COMPREHENSION
const rcQ: any = {
  id: 'q-rc-1',
  subStrandId: 'ss-eng',
  type: 'READING_COMPREHENSION',
  prompt: 'Why did Kamau plant trees?',
  options: [
    { id: 'opt-1', text: 'To prevent soil erosion' },
    { id: 'opt-2', text: 'To block the road' }
  ],
  correctOptionId: 'opt-1'
};
assert(evaluateAnswer(rcQ, 'opt-1') === true, 'READING_COMPREHENSION accepts correct option');
assert(evaluateAnswer(rcQ, 'opt-2') === false, 'READING_COMPREHENSION rejects wrong option');
assert(resolveCorrectAnswerText(rcQ) === 'To prevent soil erosion', 'READING_COMPREHENSION resolves correct text');

// 2. WORD_BUILDER
const wbQ: any = {
  id: 'q-wb-1',
  subStrandId: 'ss-eng',
  type: 'WORD_BUILDER',
  prompt: 'Build the sentence',
  wordBuilderTokens: {
    correctSentence: 'The farmer grows maize',
    scrambledTokens: ['maize', 'The', 'grows', 'farmer']
  }
};
assert(evaluateAnswer(wbQ, 'The farmer grows maize') === true, 'WORD_BUILDER accepts exact sentence');
assert(evaluateAnswer(wbQ, '  the   farmer grows maize ') === true, 'WORD_BUILDER normalizes whitespace & case');
assert(evaluateAnswer(wbQ, 'maize grows farmer The') === false, 'WORD_BUILDER rejects wrong order');
assert(resolveCorrectAnswerText(wbQ) === 'The farmer grows maize', 'WORD_BUILDER resolves correct sentence');

// 3. SHORT_ANSWER
const saQ: any = {
  id: 'q-sa-1',
  subStrandId: 'ss-sci',
  type: 'SHORT_ANSWER',
  prompt: 'Name the capital city of Kenya.',
  fillBlankAnswers: ['Nairobi']
};
assert(evaluateAnswer(saQ, 'nairobi') === true, 'SHORT_ANSWER accepts correct text');
assert(evaluateAnswer(saQ, 'Kisumu') === false, 'SHORT_ANSWER rejects wrong text');

// 4. PROBLEM_SOLVING (numeric)
const psQ: any = {
  id: 'q-ps-1',
  subStrandId: 'ss-math',
  type: 'PROBLEM_SOLVING',
  prompt: 'What is 12 + 8?',
  numericAnswer: { value: 20, tolerance: 0 }
};
assert(evaluateAnswer(psQ, '20') === true, 'PROBLEM_SOLVING accepts correct numeric value');
assert(evaluateAnswer(psQ, '19') === false, 'PROBLEM_SOLVING rejects wrong numeric value');

// 5. APPLICATION_REASONING
const arQ: any = {
  id: 'q-ar-1',
  subStrandId: 'ss-sci',
  type: 'APPLICATION_REASONING',
  prompt: 'Why should we boil drinking water?',
  options: [
    { id: 'opt-1', text: 'To kill harmful germs' },
    { id: 'opt-2', text: 'To make it salty' }
  ],
  correctOptionId: 'opt-1'
};
assert(evaluateAnswer(arQ, 'opt-1') === true, 'APPLICATION_REASONING accepts correct option');
assert(evaluateAnswer(arQ, 'opt-2') === false, 'APPLICATION_REASONING rejects wrong option');

// 6. Fail-closed unknown type
const unkQ: any = {
  id: 'q-unk-1',
  subStrandId: 'ss-gen',
  type: 'UNKNOWN_FUTURE_TYPE',
  prompt: 'Unknown',
  correctOptionId: 'opt-1'
};
assert(evaluateAnswer(unkQ, 'opt-1') === false, 'Unknown question type fails closed (false)');

// 7. Africa/Nairobi EAT date rollover (22:30 UTC on Dec 3 is 01:30 EAT on Dec 4!)
const lateUtc = new Date('2026-12-03T22:30:00.000Z');
assert(getNairobiDateString(lateUtc) === '2026-12-04', 'EAT streak date rolls over at midnight Africa/Nairobi (UTC+3)');

// 8. "The Rift Valley Math Arena Challenge" (mission-05-math-boss) never returns 0 questions
async function runAsyncChecks() {
  const details = await cbeApi.getMissionDetails('mission-05-math-boss');
  assert(
    details.mission.id === 'mission-05-math-boss' && details.questions.length > 0,
    `The Rift Valley Math Arena Challenge returns non-empty questions (found ${details.questions.length})`
  );

  console.log(`\n===========================================================`);
  console.log(`P3 Core Loop Grading: ${passed} passed, ${failed} failed`);
  console.log(`===========================================================`);
  process.exit(failed > 0 ? 1 : 0);
}

runAsyncChecks().catch(err => {
  console.error(err);
  process.exit(1);
});
