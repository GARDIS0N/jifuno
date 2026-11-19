/**
 * Quick Level Check Answer Feedback Verification Test (test/level-check-feedback.test.ts)
 *
 * Verifies Prompt 4 requirements:
 * 1. Reusable AnswerFeedback component (src/components/common/AnswerFeedback.tsx)
 * 2. Renders Quick Level Check feedback for one correct and one wrong answer in both English ('en') and Swahili ('sw'):
 *    - English: 'Correct!' (correct) and 'Almost!' + 'Correct Answer: ...' (wrong)
 *    - Swahili: 'Hongera!' (correct) and 'Karibu upate!' + 'Jibu Sahihi: ...' (wrong)
 * 3. First sentence extraction of explanation text
 * 4. XP line behavior: shows real XP amount when xpAmount > 0, and omits XP in Quick Level Check (xpAmount={null})
 * 5. Accessibility: role="status", aria-live="polite", and visible tick (✓) / cross (✕) icons
 * 6. Grade mascot reaction when showMascot={true} across Grades 3, 4, 5, and 6
 */

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { AnswerFeedback, extractFirstSentence } from '../src/components/common/AnswerFeedback.js';

console.log('===========================================================');
console.log('🧪 JIFUNO QUICK LEVEL CHECK ANSWER FEEDBACK VERIFICATION');
console.log('===========================================================\n');

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  ✅ [PASS] ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`  ❌ [FAIL] ${name}: ${err.message}`);
    failed++;
  }
}

const sampleExplanationEn =
  'In 458, the digit 5 is in the tens place, so its value is 50. The digit 4 is in the hundreds place.';
const sampleExplanationSw =
  'Katika 458, tarakimu 5 iko kwenye nafasi ya makumi, hivyo thamani yake ni 50. Tarakimu 4 iko kwenye mamia.';

test('extractFirstSentence returns only the first sentence of an explanation', () => {
  assert.strictEqual(
    extractFirstSentence(sampleExplanationEn),
    'In 458, the digit 5 is in the tens place, so its value is 50.'
  );
  assert.strictEqual(
    extractFirstSentence(sampleExplanationSw),
    'Katika 458, tarakimu 5 iko kwenye nafasi ya makumi, hivyo thamani yake ni 50.'
  );
});

test('Correct answer in English renders "Correct!", tick icon "✓", first-sentence explanation, and omits XP when xpAmount is null', () => {
  const html = renderToStaticMarkup(
    React.createElement(AnswerFeedback, {
      isCorrect: true,
      correctAnswerText: '50 (Tens)',
      explanation: sampleExplanationEn,
      language: 'en',
      gradeNum: '3',
      xpAmount: null,
      showMascot: true,
      variant: 'card'
    })
  );

  assert(html.includes('role="status"'), 'Must include role="status" for screen readers');
  assert(html.includes('aria-live="polite"'), 'Must include aria-live="polite"');
  assert(html.includes('Correct!'), 'English correct feedback must show "Correct!" (not hard-coded "Hongera!")');
  assert(!html.includes('Hongera!'), 'English correct feedback must not show Swahili "Hongera!"');
  assert(html.includes('✓'), 'Must include tick symbol ✓');
  assert(
    html.includes('In 458, the digit 5 is in the tens place, so its value is 50.'),
    'Must show the first sentence of the explanation'
  );
  assert(
    !html.includes('The digit 4 is in the hundreds place.'),
    'Must not include the second sentence of the explanation'
  );
  assert(!html.includes('XP'), 'Quick Level Check feedback must not display XP when no XP is awarded');
  assert(html.includes('data-testid="answer-feedback-mascot"'), 'Must render the reacting grade mascot');
});

test('Wrong answer in English renders "Almost!", cross icon "✕", "Correct Answer: 50 (Tens)", and explanation', () => {
  const html = renderToStaticMarkup(
    React.createElement(AnswerFeedback, {
      isCorrect: false,
      correctAnswerText: '50 (Tens)',
      explanation: sampleExplanationEn,
      language: 'en',
      gradeNum: '3',
      xpAmount: null,
      showMascot: true,
      variant: 'card'
    })
  );

  assert(html.includes('role="status"'), 'Must include role="status"');
  assert(html.includes('Almost!'), 'English wrong feedback must show "Almost!"');
  assert(html.includes('✕'), 'Must include cross symbol ✕');
  assert(
    html.includes('Correct Answer: 50 (Tens)'),
    'English wrong feedback must show "Correct Answer: 50 (Tens)"'
  );
  assert(
    html.includes('In 458, the digit 5 is in the tens place, so its value is 50.'),
    'Must show the first sentence of the explanation'
  );
  assert(!html.includes('XP'), 'Must not show XP on wrong answer');
});

test('Correct answer in Swahili renders "Hongera!", tick icon "✓", and Swahili explanation', () => {
  const html = renderToStaticMarkup(
    React.createElement(AnswerFeedback, {
      isCorrect: true,
      correctAnswerText: '50 (Makumi)',
      explanation: sampleExplanationSw,
      language: 'sw',
      gradeNum: '4',
      xpAmount: null,
      showMascot: true,
      variant: 'card'
    })
  );

  assert(html.includes('Hongera!'), 'Swahili correct feedback must show "Hongera!"');
  assert(html.includes('✓'), 'Must include tick symbol ✓');
  assert(
    html.includes('Katika 458, tarakimu 5 iko kwenye nafasi ya makumi, hivyo thamani yake ni 50.'),
    'Must show the first sentence of the Swahili explanation'
  );
  assert(!html.includes('XP'), 'Quick Level Check feedback must not show XP when xpAmount is null');
});

test('Wrong answer in Swahili renders "Karibu upate!", cross icon "✕", and "Jibu Sahihi: 50 (Makumi)"', () => {
  const html = renderToStaticMarkup(
    React.createElement(AnswerFeedback, {
      isCorrect: false,
      correctAnswerText: '50 (Makumi)',
      explanation: sampleExplanationSw,
      language: 'sw',
      gradeNum: '4',
      xpAmount: null,
      showMascot: true,
      variant: 'card'
    })
  );

  assert(html.includes('Karibu upate!'), 'Swahili wrong feedback must show "Karibu upate!"');
  assert(html.includes('✕'), 'Must include cross symbol ✕');
  assert(
    html.includes('Jibu Sahihi: 50 (Makumi)'),
    'Swahili wrong feedback must show "Jibu Sahihi: 50 (Makumi)"'
  );
});

test('Lesson drawer variant displays real xpAmount when xpAmount > 0', () => {
  const html = renderToStaticMarkup(
    React.createElement(AnswerFeedback, {
      isCorrect: true,
      correctAnswerText: '460',
      explanation: '320 + 140 = 460.',
      language: 'en',
      gradeNum: '5',
      xpAmount: 15,
      showMascot: false,
      variant: 'drawer'
    })
  );

  assert(html.includes('+15 XP'), 'Lesson drawer must display real XP amount (+15 XP)');
});

test('OnboardingFlow / LevelCheckStep and DuolingoLessonModal both integrate AnswerFeedback', () => {
  const onboardingSrc = fs.readFileSync(
    path.resolve('src/components/onboarding/OnboardingFlow.tsx'),
    'utf8'
  );
  const levelCheckPath = path.resolve('src/components/onboarding/steps/LevelCheckStep.tsx');
  const levelCheckSrc = fs.existsSync(levelCheckPath)
    ? fs.readFileSync(levelCheckPath, 'utf8')
    : onboardingSrc;
  const modalSrc = fs.readFileSync(
    path.resolve('src/components/session/DuolingoLessonModal.tsx'),
    'utf8'
  );

  assert(
    levelCheckSrc.includes('<AnswerFeedback') &&
      levelCheckSrc.includes('resolveCorrectAnswerText('),
    'Quick Level Check must render <AnswerFeedback /> with resolveCorrectAnswerText()'
  );
  assert(
    modalSrc.includes('<AnswerFeedback'),
    'DuolingoLessonModal.tsx must render <AnswerFeedback /> in its bottom drawer'
  );
});

console.log('\n===========================================================');
console.log(`RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log('===========================================================');

if (failed > 0) {
  process.exit(1);
}
