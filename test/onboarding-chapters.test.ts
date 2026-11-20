import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { validateChildNickname } from '../src/utils/nicknameFilter.js';
import {
  getOnboardingState,
  setOnboardingBuddyAccessory
} from '../src/services/onboardingStorage.js';
import { getOnboardingChapterNumber } from '../src/components/onboarding/GradeOnboardingHeader.js';
import { getQuickCheckQuestionsForGrade } from '../src/services/placementQuestions.js';
import { SaveProgressStep } from '../src/components/onboarding/steps/SaveProgressStep.js';
import { getGradeStyles } from '../src/utils/gradeStyles.js';
import { GradeTheme } from '../src/utils/themeManager.js';

// Provide a clean in-memory localStorage mock for Node test execution
const memStore: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => (k in memStore ? memStore[k] : null),
  setItem: (k: string, v: string) => {
    memStore[k] = String(v);
  },
  removeItem: (k: string) => {
    delete memStore[k];
  },
  clear: () => {
    for (const k of Object.keys(memStore)) delete memStore[k];
  }
};

let passed = 0;
function check(label: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${label}`);
}

console.log('=== Prompts 6-8: 5-Chapter Onboarding & Parent Sign-off Tests ===');

check('validateChildNickname filters unsafe words, full names, phones, and emails', () => {
  assert.equal(validateChildNickname('Amina').valid, true);
  assert.equal(validateChildNickname('Simba').valid, true);
  assert.equal(validateChildNickname('').valid, false);
  assert.equal(validateChildNickname('   ').valid, false);
  assert.equal(validateChildNickname('Amina Wanjiku').valid, false);
  assert.equal(validateChildNickname('0712345678').valid, false);
  assert.equal(validateChildNickname('+254712345678').valid, false);
  assert.equal(validateChildNickname('parent@example.com').valid, false);
  assert.equal(validateChildNickname('stupid').valid, false);
});

check('setOnboardingBuddyAccessory persists choice in guestProgress', () => {
  (globalThis as any).localStorage.clear();
  setOnboardingBuddyAccessory('scarf');
  const state = getOnboardingState();
  assert.equal(state.guestProgress?.buddyAccessory, 'scarf');
  setOnboardingBuddyAccessory('sunglasses');
  assert.equal(getOnboardingState().guestProgress?.buddyAccessory, 'sunglasses');
});

check('getOnboardingChapterNumber maps onboarding steps to Chapters 1-5 and 100% on final', () => {
  assert.equal(getOnboardingChapterNumber('WELCOME'), 1);
  assert.equal(getOnboardingChapterNumber('GRADE'), 1);
  assert.equal(getOnboardingChapterNumber('NAME'), 2);
  assert.equal(getOnboardingChapterNumber('INTERESTS'), 2);
  assert.equal(getOnboardingChapterNumber('LEVEL_CHECK'), 3);
  assert.equal(getOnboardingChapterNumber('FIRST_LESSON'), 4);
  assert.equal(getOnboardingChapterNumber('DAILY_GOAL'), 4);
  assert.equal(getOnboardingChapterNumber('SAVE_PROGRESS'), 5);
  assert.equal(getOnboardingChapterNumber('PARENT_STEP'), 5);
  assert.equal(getOnboardingChapterNumber('SAVE_PROGRESS') * 20, 100);
});

check('getQuickCheckQuestionsForGrade returns 3 easy Math/English/Kiswahili questions per grade', () => {
  for (const gradeId of ['grade-3', 'grade-4', 'grade-5', 'grade-6']) {
    const questions = getQuickCheckQuestionsForGrade(gradeId);
    assert.equal(questions.length, 3, `${gradeId} quick check must return 3 questions`);
    for (const q of questions) {
      assert.ok(q.prompt && q.prompt.length > 0, `${gradeId} question prompt must exist`);
      assert.ok(Array.isArray(q.options) && q.options.length >= 2, `${gradeId} question options must exist`);
    }
  }
});

check('SaveProgressStep renders Buddy SVG, 25 XP, 10 Shilingi, parent hint, and legal links across Grades 3-6', () => {
  for (const gradeNum of ['3', '4', '5', '6'] as GradeTheme[]) {
    const html = renderToStaticMarkup(
      React.createElement(SaveProgressStep, {
        gradeNum,
        styles: getGradeStyles(gradeNum),
        buddyAccessory: 'cap',
        language: 'en',
        onAcceptSave: () => {},
        onSkipSave: () => {},
        onNavigateLegal: () => {}
      })
    );
    assert.ok(html.includes('<svg'), `Grade ${gradeNum} SaveProgressStep must render Buddy/stat SVGs`);
    assert.ok(html.includes('25 XP'), `Grade ${gradeNum} SaveProgressStep must display 25 XP`);
    assert.ok(html.includes('10 Shilingi'), `Grade ${gradeNum} SaveProgressStep must display 10 Shilingi`);
    assert.ok(
      html.includes('A grown-up types a quick answer'),
      `Grade ${gradeNum} SaveProgressStep must include grown-up gate hint`
    );
    assert.ok(html.includes('Privacy'), `Grade ${gradeNum} SaveProgressStep must include Privacy link`);
    assert.ok(html.includes('Terms'), `Grade ${gradeNum} SaveProgressStep must include Terms link`);
  }
});

check('OnboardingFlow wraps ParentStep inside ParentGate and passes maxQuestions=5 on FirstLessonStep', () => {
  const flowSrc = fs.readFileSync(path.resolve('src/components/onboarding/OnboardingFlow.tsx'), 'utf8');
  const firstLessonSrc = fs.readFileSync(
    path.resolve('src/components/onboarding/steps/FirstLessonStep.tsx'),
    'utf8'
  );
  assert.ok(flowSrc.includes('<ParentGate') && flowSrc.includes('</ParentGate>'), 'ParentStep must be gated by ParentGate');
  assert.ok(firstLessonSrc.includes('maxQuestions={5}'), 'FirstLessonStep must enforce 5 questions');
});

console.log(`ALL ${passed} ONBOARDING CHAPTER CHECKS PASSED.`);
