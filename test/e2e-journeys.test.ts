import assert from 'node:assert/strict';
import { getBuddyForGrade } from '../src/components/mascot/Buddy.js';
import { validateChildNickname } from '../src/utils/nicknameFilter.js';
import {
  getOnboardingState,
  setOnboardingBuddyAccessory,
  recordFirstLessonCompletion,
  markOnboardingCompleted
} from '../src/services/onboardingStorage.js';
import { getOnboardingChapterNumber } from '../src/components/onboarding/GradeOnboardingHeader.js';
import { getQuickCheckQuestionsForGrade } from '../src/services/placementQuestions.js';
import {
  createLessonState,
  selectLessonAnswer,
  checkLessonAnswer,
  advanceLessonStep
} from '../src/utils/lessonStateMachine.js';
import { evaluateDailyStreak } from '../src/services/rewardsEngine.js';
import { recordQuestProgress, getDailyQuestsState } from '../src/services/questsService.js';
import {
  generateParentMathChallenge,
  verifyParentMathAnswer,
  recordParentGateFailure,
  getParentGateLockoutRemainingMs,
  resetParentGateFailures,
  PARENT_GATE_LOCKOUT_MS
} from '../src/utils/parentGate.js';
import { Question } from '../src/types/cbe.js';

function createMemoryStorage() {
  const store: Record<string, string> = {};
  return {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => {
      store[k] = String(v);
    },
    removeItem: (k: string) => {
      delete store[k];
    },
    clear: () => {
      for (const k of Object.keys(store)) delete store[k];
    }
  };
}

(globalThis as any).localStorage = createMemoryStorage();
(globalThis as any).sessionStorage = createMemoryStorage();

let passed = 0;
function check(label: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${label}`);
}

const makeQuestions = (count: number): Question[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `e2e-q-${i + 1}`,
    subStrandId: 'sub-math-g4',
    type: 'MULTIPLE_CHOICE',
    prompt: `Market stall item ${i + 1}`,
    difficulty: 'BEGINNER',
    options: [
      { id: 'a', text: 'Correct choice' },
      { id: 'b', text: 'Other choice' }
    ],
    correctOptionId: 'a',
    explanation: 'Multiply or add carefully.',
    socraticHint: 'Break into tens and ones.',
    kenyanCulturalContext: 'Kisumu open market.',
    sourceType: 'CURRICULUM_ALIGNED'
  }));

console.log('=== Prompt 24: End-to-End Learner & Parent Journey Tests ===');

check('Journey 1: Grade 3 Duma onboarding Chapters 1-5, 5-question first lesson, and 100% completion', () => {
  (globalThis as any).localStorage.clear();
  (globalThis as any).sessionStorage.clear();

  // Chapter 1: Grade 3 assigns Duma buddy
  assert.equal(getOnboardingChapterNumber('WELCOME'), 1);
  assert.equal(getOnboardingChapterNumber('GRADE'), 1);
  assert.equal(getBuddyForGrade('3'), 'duma');

  // Chapter 2: Safe nickname validation & Buddy accessory customization
  assert.equal(getOnboardingChapterNumber('NAME'), 2);
  const nickResult = validateChildNickname('Amina');
  assert.equal(nickResult.valid, true);
  assert.equal(nickResult.cleaned, 'Amina');
  setOnboardingBuddyAccessory('scarf');
  assert.equal(getOnboardingState().guestProgress.buddyAccessory, 'scarf');

  // Chapter 3: Level check returns 3 quick-check questions for Grade 3
  assert.equal(getOnboardingChapterNumber('LEVEL_CHECK'), 3);
  const quickCheck = getQuickCheckQuestionsForGrade('grade-3');
  assert.equal(quickCheck.length, 3);

  // Chapter 4: 5-question Grade 3 onboarding first lesson completes cleanly
  assert.equal(getOnboardingChapterNumber('FIRST_LESSON'), 4);
  let lesson = createLessonState(makeQuestions(5), '3', { maxQuestionsOverride: 5 });
  assert.equal(lesson.queue.length, 5);
  for (let i = 0; i < 5; i++) {
    lesson = selectLessonAnswer(lesson, 'a');
    lesson = checkLessonAnswer(lesson, true);
    lesson = advanceLessonStep(lesson);
  }
  assert.equal(lesson.isComplete, true);
  assert.equal(lesson.accuracyPercent, 100);
  const savedAfterFirst = recordFirstLessonCompletion('lesson-g3-welcome', 25, 10);
  assert.equal(savedAfterFirst.guestProgress.xp, 25);
  assert.equal(savedAfterFirst.guestProgress.coins, 20);

  // Chapter 5: Save progress reaches 100% and completes onboarding
  const saveChapter = getOnboardingChapterNumber('SAVE_PROGRESS');
  assert.equal(saveChapter, 5);
  assert.equal(saveChapter * 20, 100);
  markOnboardingCompleted();
  const finalState = getOnboardingState();
  assert.equal(finalState.hasCompletedOnboarding, true);
  assert.equal(finalState.step, 'COMPLETED');
});

check('Journey 3: Grade 4 6-question lesson with 1 wrong answer retries once at end, preserves 4 Sparks, grants 60 XP & 10 Shilingi, increments Nairobi streak & quests', () => {
  (globalThis as any).localStorage.clear();
  (globalThis as any).sessionStorage.clear();

  let lesson = createLessonState(makeQuestions(6), '4');
  assert.equal(lesson.queue.length, 6);
  assert.equal(lesson.buddyEnergy, 5);

  // Question 1 wrong -> energy 5 -> 4, deferred once to end of queue
  lesson = selectLessonAnswer(lesson, 'b');
  lesson = checkLessonAnswer(lesson, false);
  assert.equal(lesson.buddyEnergy, 4);
  lesson = advanceLessonStep(lesson);
  assert.equal(lesson.queue.length, 6);
  assert.equal(lesson.queue[lesson.queue.length - 1].id, 'e2e-q-1');

  // Answer remaining 5 initial questions correctly
  for (let i = 0; i < 5; i++) {
    lesson = selectLessonAnswer(lesson, 'a');
    lesson = checkLessonAnswer(lesson, true);
    lesson = advanceLessonStep(lesson);
  }
  assert.equal(lesson.isComplete, false);
  assert.equal(lesson.queue.length, 1);
  assert.equal(lesson.queue[0].id, 'e2e-q-1');

  // Retry deferred Question 1 correctly -> finishes lesson cleanly
  lesson = selectLessonAnswer(lesson, 'a');
  lesson = checkLessonAnswer(lesson, true);
  lesson = advanceLessonStep(lesson);

  assert.equal(lesson.isComplete, true);
  assert.equal(lesson.wrongCount, 1);
  assert.equal(lesson.buddyEnergy, 4);
  assert.equal(lesson.xpEarned, 60);
  assert.equal(lesson.shilingiEarned, 10);

  // Nairobi streak increments cleanly on consecutive EAT day
  const streakResult = evaluateDailyStreak(
    {
      streakDays: 2,
      lastActiveDateKey: '2026-05-09',
      streakFreezeAvailable: true,
      daysSinceFreezeGranted: 2
    },
    new Date('2026-05-10T10:00:00Z')
  );
  assert.equal(streakResult.streakDays, 3);
  assert.equal(streakResult.incremented, true);

  // Daily quest progress records completed lesson & questions
  recordQuestProgress(
    's-e2e',
    {
      questionsAnswered: 6,
      lessonsCompleted: 1,
      isPerfect: false,
      hintsUsed: 0
    },
    '4',
    '2026-05-10'
  );
  const questsState = getDailyQuestsState('s-e2e', '4', '2026-05-10');
  assert.equal(questsState.quests.length, 3);
  assert.ok(questsState.quests.some(q => q.progress > 0), 'Quest progress should advance after completing a lesson');
});

check('Journey 5: Parent Gate triggers 60-second lockout after 3 wrong math answers and unlocks with exact answer after expiry', () => {
  (globalThis as any).localStorage.clear();
  (globalThis as any).sessionStorage.clear();

  resetParentGateFailures();
  const challenge = generateParentMathChallenge();
  assert.ok(challenge.expression.includes('×'));

  const t0 = 1_750_000_000_000;
  const attempt1 = recordParentGateFailure(t0);
  assert.equal(attempt1.failedAttempts, 1);
  assert.equal(attempt1.remainingMs, 0);

  const attempt2 = recordParentGateFailure(t0 + 1_000);
  assert.equal(attempt2.failedAttempts, 2);
  assert.equal(attempt2.remainingMs, 0);

  const attempt3 = recordParentGateFailure(t0 + 2_000);
  assert.equal(attempt3.failedAttempts, 3);
  assert.equal(attempt3.remainingMs, PARENT_GATE_LOCKOUT_MS);

  // Still locked mid-window (30s later)
  assert.ok(getParentGateLockoutRemainingMs(t0 + 30_000) > 0);
  // Unlocked after 60s window expires (62s later)
  assert.equal(getParentGateLockoutRemainingMs(t0 + 62_000), 0);

  // Wrong answer stays rejected, exact answer unlocks
  assert.equal(verifyParentMathAnswer(challenge.numericAnswer + 1, challenge), false);
  assert.equal(verifyParentMathAnswer(challenge.numericAnswer, challenge), true);
});

console.log(`ALL ${passed} E2E JOURNEY CHECKS PASSED.`);
