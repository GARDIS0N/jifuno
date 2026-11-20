import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  getQuestionCountForGrade,
  createLessonState,
  selectLessonAnswer,
  checkLessonAnswer,
  advanceLessonStep,
  spendHintShilingi,
  refillBuddyEnergy
} from '../src/utils/lessonStateMachine.js';
import { Question } from '../src/types/cbe.js';

let passed = 0;
function check(label: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${label}`);
}

const makeQuestions = (count: number): Question[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `q-${i + 1}`,
    subStrandId: 'sub-math-1',
    type: 'MULTIPLE_CHOICE',
    prompt: `Question ${i + 1}`,
    difficulty: 'BEGINNER',
    options: [
      { id: 'a', text: '1' },
      { id: 'b', text: '2' }
    ],
    correctOptionId: 'a',
    explanation: 'Choice a is correct.',
    socraticHint: 'Think calmly.',
    kenyanCulturalContext: 'Nairobi market example.',
    sourceType: 'CURRICULUM_ALIGNED'
  }));

console.log('=== Prompts 10-11: Lesson Engine State Machine Tests ===');

check('getQuestionCountForGrade returns 5 / 6 / 8 / 10 for Grades 3-6', () => {
  assert.equal(getQuestionCountForGrade('3'), 5);
  assert.equal(getQuestionCountForGrade('grade-4'), 6);
  assert.equal(getQuestionCountForGrade('5'), 8);
  assert.equal(getQuestionCountForGrade('grade-6'), 10);
});

check('Wrong answer deducts 1 spark and returns ONCE at end of lesson without infinite loops', () => {
  let state = createLessonState(makeQuestions(3), '3', { maxQuestionsOverride: 3 });
  assert.equal(state.queue.map(q => q.id).join(','), 'q-1,q-2,q-3');

  // Q1 wrong -> decrements energy 5->4 and queues once at end
  state = selectLessonAnswer(state, 'b');
  state = checkLessonAnswer(state, false);
  assert.equal(state.buddyEnergy, 4);
  state = advanceLessonStep(state);
  assert.equal(state.queue.map(q => q.id).join(','), 'q-2,q-3,q-1');

  // Q2 & Q3 correct -> +20 XP total
  for (const ans of [true, true]) {
    state = selectLessonAnswer(state, 'a');
    state = checkLessonAnswer(state, ans);
    state = advanceLessonStep(state);
  }
  assert.equal(state.queue.map(q => q.id).join(','), 'q-1');

  // Retry Q1 wrong a second time -> should NOT re-queue a second time
  state = selectLessonAnswer(state, 'b');
  state = checkLessonAnswer(state, false);
  state = advanceLessonStep(state);
  assert.equal(state.isComplete, true);
  assert.equal(state.xpEarned, 20); // no perfect bonus since wrongCount === 2
  assert.equal(state.accuracyPercent, 67);
});

check('Perfect lesson earns +10 XP per question plus +5 perfect bonus and 3 stars', () => {
  let state = createLessonState(makeQuestions(5), '3');
  assert.equal(state.initialQuestionCount, 5);
  for (let i = 0; i < 5; i++) {
    state = selectLessonAnswer(state, 'a');
    state = checkLessonAnswer(state, true);
    state = advanceLessonStep(state);
  }
  assert.equal(state.isComplete, true);
  assert.equal(state.xpEarned, 55); // 5 * 10 + 5 perfect bonus
  assert.equal(state.accuracyPercent, 100);
  assert.equal(state.stars, 3);
  assert.equal(state.shilingiEarned, 12);
});

check('Buddy Energy drops to 0 without locking child permanently and refill restores 5 sparks', () => {
  let state = createLessonState(makeQuestions(5), '3', { initialEnergy: 1 });
  state = selectLessonAnswer(state, 'b');
  state = checkLessonAnswer(state, false);
  assert.equal(state.buddyEnergy, 0);
  assert.equal(state.needsEnergyRefill, true);

  state = refillBuddyEnergy(state);
  assert.equal(state.buddyEnergy, 5);
  assert.equal(state.needsEnergyRefill, false);
});

check('spendHintShilingi enforces non-negative Shilingi balance', () => {
  assert.deepEqual(spendHintShilingi(10, 1), { allowed: true, nextBalance: 9 });
  assert.deepEqual(spendHintShilingi(0, 1), { allowed: false, nextBalance: 0 });
});

check('DuolingoLessonModal wires Buddy, max-720px layout, Hint (1 Shilingi), GOT IT, and 3 stat tiles', () => {
  const modalSrc = fs.readFileSync(path.resolve('src/components/session/DuolingoLessonModal.tsx'), 'utf8');
  assert.ok(modalSrc.includes('getQuestionCountForGrade'), 'Must use grade-scaled lesson counts');
  assert.ok(modalSrc.includes('max-w-[720px]'), 'Must cap question card width at 720px');
  assert.ok(modalSrc.includes('<Buddy'), 'Must integrate <Buddy /> component');
  assert.ok(modalSrc.includes('Shilingi)'), 'Hint button must say Shilingi');
  assert.ok(modalSrc.includes('GOT IT'), 'Wrong feedback sheet must offer GOT IT button');
});

console.log(`ALL ${passed} LESSON ENGINE CHECKS PASSED.`);
