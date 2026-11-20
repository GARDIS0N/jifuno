import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  tKey,
  formatKsh,
  formatNumber,
  formatPlural,
  getChildLanguage,
  saveChildLanguage
} from '../src/utils/i18n.js';
import {
  getReadAloudPolicy,
  hasKiswahiliVoice,
  SPEED_RATES
} from '../src/utils/readAloud.js';

let passed = 0;
function check(label: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${label}`);
}

console.log('=== Prompts 19-20: i18n Dictionaries & Read Aloud Tests ===');

check('tKey resolves English and Kiswahili strings with variable interpolation', () => {
  assert.equal(tKey('onboarding.chapterLabel', 'en', { x: 2 }), 'Chapter 2 of 5');
  assert.equal(tKey('onboarding.chapterLabel', 'sw', { x: 2 }), 'Sura 2 ya 5');
  assert.equal(tKey('lesson.hintCost', 'sw'), 'Dokezo (1 Shilingi)');
});

check('KSh money formatting, numbers, and plural rules format consistently', () => {
  assert.ok(formatKsh(1250, 'en').startsWith('KSh '));
  assert.ok(formatKsh(1250, 'sw').startsWith('KSh '));
  assert.ok(formatNumber(2500, 'en').includes('2'));
  assert.equal(formatPlural(1, 'common.minuteSingular', 'common.minutePlural', 'en'), '1 min');
  assert.equal(formatPlural(5, 'common.minuteSingular', 'common.minutePlural', 'en'), '5 mins');
  assert.equal(formatPlural(5, 'common.minuteSingular', 'common.minutePlural', 'sw'), '5 dakika');
});

check('Per-child language choice persists accurately per childId', () => {
  const store: Record<string, string> = {};
  (globalThis as any).localStorage = {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => { store[k] = String(v); }
  };
  saveChildLanguage('child-amina', 'sw');
  saveChildLanguage('child-kamau', 'en');
  assert.equal(getChildLanguage('child-amina'), 'sw');
  assert.equal(getChildLanguage('child-kamau'), 'en');
});

check('Read Aloud grade policies follow G3 auto/slow, G4-5 button, G6 Settings rule', () => {
  const g3 = getReadAloudPolicy('3');
  assert.equal(g3.autoPlay, true);
  assert.equal(g3.showButtonOnQuestion, true);
  assert.equal(g3.defaultSpeed, 'slow');

  const g4 = getReadAloudPolicy('4');
  assert.equal(g4.autoPlay, false);
  assert.equal(g4.showButtonOnQuestion, true);
  assert.equal(g4.defaultSpeed, 'normal');

  const g6Default = getReadAloudPolicy('6', false);
  assert.equal(g6Default.showButtonOnQuestion, false);
  assert.equal(g6Default.inSettings, true);
  assert.equal(getReadAloudPolicy('6', true).showButtonOnQuestion, true);

  assert.ok(SPEED_RATES.slow < SPEED_RATES.normal && SPEED_RATES.normal < SPEED_RATES.fast);
});

check('hasKiswahiliVoice detects installed sw voices accurately', () => {
  assert.equal(hasKiswahiliVoice([{ lang: 'en-KE' }, { lang: 'en-US' }]), false);
  assert.equal(hasKiswahiliVoice([{ lang: 'en-KE' }, { lang: 'sw-KE' }]), true);
});

check('Onboarding Chapter 1 includes EN/SW toggle and DuolingoLessonModal integrates readAloudController', () => {
  const obSrc = fs.readFileSync(path.resolve('src/components/onboarding/OnboardingFlow.tsx'), 'utf8');
  const modalSrc = fs.readFileSync(path.resolve('src/components/session/DuolingoLessonModal.tsx'), 'utf8');
  assert.ok(obSrc.includes('handleToggleChapter1Lang'), 'Onboarding Chapter 1 must expose EN/SW switch');
  assert.ok(modalSrc.includes('readAloudController'), 'Lesson modal must use readAloudController');
  assert.ok(modalSrc.includes('readSpeed'), 'Lesson modal must include speed controls');
});

console.log(`ALL ${passed} I18N & READ ALOUD CHECKS PASSED.`);
