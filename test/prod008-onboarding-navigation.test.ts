/**
 * PROD-008 Regression Tests — Onboarding Navigation (Skip, Back, Change Grade)
 *
 * Verifies:
 * 1. Back from DAILY_GOAL skips FIRST_LESSON (DuolingoLessonModal) and returns LEVEL_CHECK,
 *    eliminating the DAILY_GOAL <-> DuolingoLessonModal navigation loop.
 * 2. Full backward navigation chain from PARENT_STEP reaches WELCOME with zero loops.
 * 3. Skip on PARENT_STEP in production (!demoMode) exits cleanly to SAVE_PROGRESS (never a no-op),
 *    and Skip on SAVE_PROGRESS opens Login cleanly; demo mode preserves guest finish.
 * 4. GradeOnboardingHeader renders an accessible "Change Grade" button on Chapters 2-5
 *    (NAME, INTERESTS, LEVEL_CHECK, DAILY_GOAL, SAVE_PROGRESS, PARENT_STEP) and omits it on WELCOME/GRADE.
 * 5. Returning to GRADE and changing grade preserves unrelated learner progress
 *    (learnerName, buddyAccessory, firstLessonCompleted, earned XP/coins) while resetting grade-dependent answers.
 * 6. OnboardingFlow wires resolvePrevOnboardingStep, resolveSkipOnboardingAction, and onChangeGrade.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  resolvePrevOnboardingStep,
  resolveSkipOnboardingAction,
  OnboardingStepId
} from '../src/config/onboardingConfig.js';
import { GradeOnboardingHeader } from '../src/components/onboarding/GradeOnboardingHeader.js';
import {
  getOnboardingState,
  resetOnboarding,
  setOnboardingGrade,
  setOnboardingLearnerName,
  setOnboardingBuddyAccessory,
  setOnboardingLearningPreference,
  recordPlacementResult,
  recordFirstLessonCompletion
} from '../src/services/onboardingStorage.js';

// Minimal localStorage shim for Node execution
const memoryStore = new Map<string, string>();
if (typeof (globalThis as any).localStorage === 'undefined') {
  (globalThis as any).localStorage = {
    getItem: (k: string) => (memoryStore.has(k) ? memoryStore.get(k)! : null),
    setItem: (k: string, v: string) => memoryStore.set(k, String(v)),
    removeItem: (k: string) => memoryStore.delete(k),
    clear: () => memoryStore.clear()
  };
}

let passed = 0;

// 1. Back from DAILY_GOAL skips FIRST_LESSON and reaches LEVEL_CHECK
{
  const prevFromDailyGoal = resolvePrevOnboardingStep('DAILY_GOAL');
  assert.equal(prevFromDailyGoal, 'LEVEL_CHECK', 'Back from DAILY_GOAL must skip FIRST_LESSON and go to LEVEL_CHECK');
  console.log('  ✓ Back from DAILY_GOAL skips FIRST_LESSON (DuolingoLessonModal) and returns LEVEL_CHECK');
  passed++;
}

// 2. Full backward navigation chain from PARENT_STEP reaches WELCOME with zero loops
{
  const visited: OnboardingStepId[] = [];
  let cursor: OnboardingStepId | null = 'PARENT_STEP';
  while (cursor) {
    assert.ok(!visited.includes(cursor), `Detected navigation loop at ${cursor}`);
    visited.push(cursor);
    cursor = resolvePrevOnboardingStep(cursor);
  }
  assert.deepEqual(visited, [
    'PARENT_STEP',
    'SAVE_PROGRESS',
    'DAILY_GOAL',
    'LEVEL_CHECK',
    'INTERESTS',
    'NAME',
    'GRADE',
    'WELCOME'
  ]);
  assert.ok(!visited.includes('FIRST_LESSON'), 'Back chain must never reopen FIRST_LESSON modal');
  console.log('  ✓ Full Back chain from PARENT_STEP to WELCOME is loop-free and never reopens FIRST_LESSON');
  passed++;
}

// 3. Skip action on PARENT_STEP & SAVE_PROGRESS is never a no-op
{
  const prodParentSkip = resolveSkipOnboardingAction('PARENT_STEP', false);
  assert.deepEqual(prodParentSkip, { type: 'GO_TO_STEP', targetStep: 'SAVE_PROGRESS' });

  const prodSaveSkip = resolveSkipOnboardingAction('SAVE_PROGRESS', false);
  assert.deepEqual(prodSaveSkip, { type: 'OPEN_LOGIN' });

  const demoParentSkip = resolveSkipOnboardingAction('PARENT_STEP', true);
  assert.deepEqual(demoParentSkip, { type: 'FINISH_GUEST' });

  const demoSaveSkip = resolveSkipOnboardingAction('SAVE_PROGRESS', true);
  assert.deepEqual(demoSaveSkip, { type: 'FINISH_GUEST' });

  const levelSkip = resolveSkipOnboardingAction('LEVEL_CHECK', false);
  assert.deepEqual(levelSkip, { type: 'LEVEL_CHECK_SKIP' });
  console.log('  ✓ Skip on PARENT_STEP and SAVE_PROGRESS resolves to safe, non-no-op actions');
  passed++;
}

// 4. GradeOnboardingHeader renders accessible Change Grade button on Chapters 2-5 and omits it on WELCOME/GRADE
{
  const stepsWithChangeGrade: OnboardingStepId[] = [
    'NAME',
    'INTERESTS',
    'LEVEL_CHECK',
    'DAILY_GOAL',
    'SAVE_PROGRESS',
    'PARENT_STEP'
  ];
  for (const step of stepsWithChangeGrade) {
    const htmlEn = renderToStaticMarkup(
      React.createElement(GradeOnboardingHeader, {
        currentStep: step,
        grade: '9',
        onBack: () => {},
        onSkip: () => {},
        onChangeGrade: () => {},
        language: 'en'
      })
    );
    assert.match(htmlEn, /Change Grade/, `Expected Change Grade button on ${step}`);
    assert.match(htmlEn, /aria-label="Change Grade \(Grade 9\)"/, `Expected accessible aria-label on ${step}`);
  }

  for (const step of ['WELCOME', 'GRADE'] as OnboardingStepId[]) {
    const html = renderToStaticMarkup(
      React.createElement(GradeOnboardingHeader, {
        currentStep: step,
        grade: '9',
        onBack: () => {},
        onSkip: () => {},
        onChangeGrade: () => {},
        language: 'en'
      })
    );
    assert.doesNotMatch(html, /Change Grade/, `Change Grade button should not appear on ${step}`);
  }

  const htmlSw = renderToStaticMarkup(
    React.createElement(GradeOnboardingHeader, {
      currentStep: 'DAILY_GOAL',
      grade: '3',
      onBack: () => {},
      onSkip: () => {},
      onChangeGrade: () => {},
      language: 'sw'
    })
  );
  assert.match(htmlSw, /Badili Gredi/, 'Swahili Change Grade label should render');
  console.log('  ✓ GradeOnboardingHeader renders accessible Change Grade control on Chapters 2–5 (EN & SW)');
  passed++;
}

// 5. Changing grade preserves learner identity & earned progress while resetting grade-dependent placement
{
  resetOnboarding();
  setOnboardingGrade('grade-9');
  setOnboardingLearnerName('Amina');
  setOnboardingBuddyAccessory('cap');
  setOnboardingLearningPreference('exam_prep', 'grade-9');
  recordPlacementResult(3);
  recordFirstLessonCompletion('mission-01-seedlings', 25, 10);

  const before = getOnboardingState();

  // Switch grade from Grade 9 to Grade 1
  setOnboardingGrade('grade-1');
  const after = getOnboardingState();
  assert.equal(after.gradeId, 'grade-1');
  assert.equal(after.guestProgress?.learnerName, 'Amina', 'Learner name must be preserved across grade change');
  assert.equal(after.guestProgress?.buddyAccessory, 'cap', 'Buddy accessory must be preserved');
  assert.equal(after.guestProgress?.firstLessonCompleted, true, 'Earned first lesson completion must be preserved');
  assert.equal(after.guestProgress?.xp, before.guestProgress?.xp, 'Earned XP must be preserved');
  assert.equal(after.guestProgress?.coins, before.guestProgress?.coins, 'Earned coins must be preserved');
  assert.equal(after.placementScore, undefined, 'Grade-specific placement score must reset on grade change');
  assert.equal(after.guestProgress?.learningPreference, undefined, 'Grade-specific learning preference must reset');
  console.log('  ✓ Grade change preserves learner identity & earned progress while resetting grade-dependent state');
  passed++;
}

// 6. OnboardingFlow wires resolvePrevOnboardingStep, resolveSkipOnboardingAction, and onChangeGrade
{
  const flowSrc = fs.readFileSync(path.resolve('src/components/onboarding/OnboardingFlow.tsx'), 'utf8');
  assert.match(flowSrc, /resolvePrevOnboardingStep\(/, 'OnboardingFlow must use resolvePrevOnboardingStep');
  assert.match(flowSrc, /resolveSkipOnboardingAction\(/, 'OnboardingFlow must use resolveSkipOnboardingAction');
  assert.match(flowSrc, /onChangeGrade=\{handleChangeGrade\}/, 'OnboardingFlow must pass onChangeGrade to GradeOnboardingHeader');
  console.log('  ✓ OnboardingFlow wires Back, Skip, and Change Grade handlers cleanly');
  passed++;
}

console.log(`\n✅ PROD-008 onboarding navigation regression tests passed (${passed}/${passed})`);
