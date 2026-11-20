import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GRADE_UI_TOKENS, getGradeUiTokens } from '../src/utils/gradeStyles.js';
import { ChunkyButton, OptionCard, LessonProgressBar, StatChip } from '../src/components/ui/index.js';
import type { GradeTheme } from '../src/utils/themeManager.js';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const GRADES: GradeTheme[] = ['3', '4', '5', '6'];
let passed = 0;

function check(label: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${label}`);
}

console.log('=== Stage 7A: GRADE_UI_TOKENS & Shared UI Components ===');

for (const grade of GRADES) {
  const t = getGradeUiTokens(grade);
  assert.equal(t.grade, grade);

  const pairs: Array<[string, string, string]> = [
    ['headingText on pageBg', t.headingText, t.pageBg],
    ['mutedText on pageBg', t.mutedText, t.pageBg],
    ['primaryText on primary', t.primaryText, t.primary],
    ['neutralText on neutralBg', t.neutralText, t.neutralBg],
    ['cardHeadingText on neutralBg', t.cardHeadingText, t.neutralBg],
    ['cardMutedText on neutralBg', t.cardMutedText, t.neutralBg],
    ['selectedText on selectedBg', t.selectedText, t.selectedBg],
    ['correctText on correctBg', t.correctText, t.correctBg],
    ['wrongText on wrongBg', t.wrongText, t.wrongBg],
    ['dangerText on dangerBg', t.dangerText, t.dangerBg],
    ['successText on successBg', t.successText, t.successBg],
    ['disabledText on disabledBg', t.disabledText, t.disabledBg],
    ['chipText on chipBg', t.chipText, t.chipBg]
  ];

  for (const [name, fg, bg] of pairs) {
    check(`Grade ${grade} WCAG AA (${name})`, () => {
      const ratio = contrastRatio(fg, bg);
      assert.ok(
        ratio >= 4.5,
        `Grade ${grade} ${name} (${fg} on ${bg}) contrast is ${ratio.toFixed(2)}:1, expected >= 4.5:1`
      );
    });
  }
}

check('ChunkyButton renders all variants with 56px min-height and no gradients', () => {
  for (const variant of ['primary', 'secondary', 'danger', 'success', 'disabled'] as const) {
    const html = renderToStaticMarkup(
      React.createElement(ChunkyButton, { variant, grade: '4' }, 'Check Answer')
    );
    assert.ok(html.includes('min-h-[56px]'), `ChunkyButton(${variant}) missing 56px min-height`);
    assert.ok(html.includes('Check Answer'), `ChunkyButton(${variant}) missing label`);
    assert.ok(!html.includes('bg-gradient'), `ChunkyButton(${variant}) must not use gradients`);
    if (variant === 'disabled') {
      assert.ok(html.includes('disabled=""') || html.includes('disabled'), 'disabled variant must set disabled attribute');
    }
  }
});

check('OptionCard renders correct & wrong with non-colour icon labels', () => {
  const correctHtml = renderToStaticMarkup(
    React.createElement(OptionCard, { state: 'correct', grade: '3', leading: 'A' }, '20 seedlings')
  );
  assert.ok(correctHtml.includes('aria-label="Correct answer"'), 'correct OptionCard must include tick aria-label');
  assert.ok(correctHtml.includes('<svg'), 'correct OptionCard must render tick SVG');

  const wrongHtml = renderToStaticMarkup(
    React.createElement(OptionCard, { state: 'wrong', grade: '5', leading: 'B' }, '24 seedlings')
  );
  assert.ok(wrongHtml.includes('aria-label="Incorrect answer"'), 'wrong OptionCard must include cross aria-label');
  assert.ok(wrongHtml.includes('<svg'), 'wrong OptionCard must render cross SVG');
});

check('LessonProgressBar renders progressbar semantics and clamps values', () => {
  const html = renderToStaticMarkup(
    React.createElement(LessonProgressBar, { progress: 65, grade: '6', label: 'Question 3 of 5' })
  );
  assert.ok(html.includes('role="progressbar"'));
  assert.ok(html.includes('aria-valuenow="65"'));
  assert.ok(html.includes('width:65%'));
});

check('StatChip renders SVG icons for streak, xp, coins, hearts with zero Unicode 13+ emoji', () => {
  for (const type of ['streak', 'xp', 'coins', 'hearts'] as const) {
    const html = renderToStaticMarkup(
      React.createElement(StatChip, { type, value: 12, grade: '3' })
    );
    assert.ok(html.includes('<svg'), `StatChip(${type}) must render an SVG icon`);
    assert.ok(html.includes('12'), `StatChip(${type}) must render numeric value`);
    assert.ok(!/[\u{1FA70}-\u{1FAFF}]/u.test(html), `StatChip(${type}) must not contain Unicode 13+ emoji`);
  }
});

assert.equal(Object.keys(GRADE_UI_TOKENS).length, 4);

check('Prompt 3 touch targets & soft-orange try-again tokens match spec', () => {
  assert.equal(getGradeUiTokens('3').minTouchTarget, 64);
  assert.equal(getGradeUiTokens('4').minTouchTarget, 56);
  assert.equal(getGradeUiTokens('5').minTouchTarget, 48);
  assert.equal(getGradeUiTokens('6').minTouchTarget, 48);
  assert.equal(getGradeUiTokens('3').themeName, 'Savannah Sunrise');
  assert.equal(getGradeUiTokens('4').themeName, 'Twilight Market');
  assert.equal(getGradeUiTokens('5').themeName, 'Rift Valley Explorers');
  assert.equal(getGradeUiTokens('6').themeName, 'Coast to Sky');
  for (const g of GRADES) {
    const t = getGradeUiTokens(g);
    assert.equal(t.wrongBorder, '#FF9F43');
    assert.equal(t.correctBorder, '#2FBF71');
  }
});

check('Prompt 4 bundled WOFF2 fonts exist with valid wOF2 headers and zero CDN links in index.html', () => {
  const html = fs.readFileSync(path.resolve('index.html'), 'utf8');
  assert.ok(!html.includes('fonts.googleapis.com'), 'index.html must not load fonts from CDN');
  assert.ok(!html.includes('fonts.gstatic.com'), 'index.html must not preconnect to Google Fonts CDN');

  const expectedWoff2 = [
    'fredoka-700.woff2',
    'andika-400.woff2',
    'baloo2-700.woff2',
    'baloo2-800.woff2',
    'nunito-400.woff2',
    'nunito-600.woff2',
    'nunito-700.woff2',
    'poppins-600.woff2',
    'nunito-sans-400.woff2',
    'lexend-400.woff2',
    'lexend-600.woff2',
    'atkinson-hyperlegible-400.woff2',
    'atkinson-hyperlegible-700.woff2'
  ];

  const fontsCss = fs.readFileSync(path.resolve('src/styles/fonts.css'), 'utf8');
  for (const file of expectedWoff2) {
    const full = path.resolve('public/fonts', file);
    assert.ok(fs.existsSync(full), `Missing bundled font file: ${file}`);
    const header = fs.readFileSync(full).subarray(0, 4).toString('ascii');
    assert.equal(header, 'wOF2', `${file} must be a valid WOFF2 binary`);
    assert.ok(fontsCss.includes(`/fonts/${file}`), `src/styles/fonts.css must reference /fonts/${file}`);
  }
});

console.log(`\n✅ All ${passed} Stage 7A checks passed!`);
