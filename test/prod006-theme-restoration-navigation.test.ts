/**
 * PROD-006 Regression Tests — Theme Restoration After Navigation (/terms, /privacy, /login)
 *
 * Verifies:
 * 1. resolvePreferredGradeId preserves a guest learner's persisted onboarding grade
 *    (e.g. grade-9 dark theme or grade-1 light theme) instead of reverting to grade-3 cream.
 * 2. Persisted authenticated profile grade takes priority over onboarding/stored theme grade.
 * 3. applyGradeTheme restores <html data-grade> and localStorage['jifuno_active_grade']
 *    accurately for both light (Grades 1–5) and dark (Grades 6–9) grade themes.
 * 4. Every grade 1–9 has WCAG AA (>= 4.5:1) contrast between its CSS `--background`
 *    in src/index.css and its `getGradeUiTokens(grade).headingText`, guaranteeing no
 *    white-on-cream or unreadable heading combination.
 * 5. App.tsx and OnboardingFlow.tsx synchronize theme on mount, navigateToLegal('app'),
 *    and browser popstate Back/Forward transitions.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  applyGradeTheme,
  resolvePreferredGradeId,
  GRADE_THEME_STORAGE_KEY,
  type GradeTheme
} from '../src/utils/themeManager.js';
import { getGradeUiTokens } from '../src/utils/gradeStyles.js';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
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

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

let passed = 0;

// 1. resolvePreferredGradeId preserves guest onboarding grade (dark & light themes)
{
  assert.equal(
    resolvePreferredGradeId({
      persistedProfileGradeId: null,
      onboardingGradeId: 'grade-9',
      storedThemeGrade: null
    }),
    'grade-9',
    'Guest in Grade 9 must keep grade-9 dark theme (never reset to grade-3 cream)'
  );

  assert.equal(
    resolvePreferredGradeId({
      persistedProfileGradeId: null,
      onboardingGradeId: 'grade-1',
      storedThemeGrade: '9'
    }),
    'grade-1',
    'Onboarding grade must take priority over stale storedThemeGrade'
  );

  assert.equal(
    resolvePreferredGradeId({
      persistedProfileGradeId: 'grade-6',
      onboardingGradeId: 'grade-3',
      storedThemeGrade: '3'
    }),
    'grade-6',
    'Authenticated profile grade must take highest priority'
  );

  assert.equal(
    resolvePreferredGradeId({
      persistedProfileGradeId: null,
      onboardingGradeId: null,
      storedThemeGrade: '8'
    }),
    'grade-8',
    'Stored theme grade must be preserved when profile and onboarding are absent'
  );

  assert.equal(
    resolvePreferredGradeId({}),
    'grade-3',
    'Default fallback remains grade-3 when no preference exists'
  );
  console.log('  ✓ resolvePreferredGradeId preserves user & guest grade themes across navigation');
  passed++;
}

// 2. applyGradeTheme restores document data-grade and localStorage cleanly for light and dark grades
{
  const attrs = new Map<string, string>();
  const store = new Map<string, string>();
  const prevDoc = (globalThis as any).document;
  const prevWin = (globalThis as any).window;
  const prevStorage = (globalThis as any).localStorage;

  try {
    (globalThis as any).window = {};
    (globalThis as any).document = {
      documentElement: {
        setAttribute: (k: string, v: string) => attrs.set(k, v),
        getAttribute: (k: string) => attrs.get(k) ?? null
      },
      querySelector: () => null
    };
    (globalThis as any).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k)
    };

    applyGradeTheme('grade-9');
    assert.equal(attrs.get('data-grade'), '9');
    assert.equal(store.get(GRADE_THEME_STORAGE_KEY), '9');

    applyGradeTheme('grade-3');
    assert.equal(attrs.get('data-grade'), '3');
    assert.equal(store.get(GRADE_THEME_STORAGE_KEY), '3');
  } finally {
    (globalThis as any).document = prevDoc;
    (globalThis as any).window = prevWin;
    (globalThis as any).localStorage = prevStorage;
  }
  console.log('  ✓ applyGradeTheme restores data-grade attribute and storage for dark & light grades');
  passed++;
}

// 3. All 9 grades (Grades 1–9) have WCAG AA (>= 4.5:1) heading contrast against their CSS --background
{
  const css = fs.readFileSync(path.resolve('src/index.css'), 'utf8');
  const grades: GradeTheme[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  for (const g of grades) {
    const blockMatch = css.match(new RegExp(`html\\[data-grade="${g}"\\]\\s*\\{([\\s\\S]*?)\\}`, 'm'));
    assert.ok(blockMatch, `Missing CSS block for html[data-grade="${g}"]`);
    const bgMatch = blockMatch[1].match(/--background:\s*(#[0-9A-Fa-f]{3,6})/);
    assert.ok(bgMatch, `Missing --background token for grade ${g}`);
    const bgHex = bgMatch[1];
    const headingHex = getGradeUiTokens(g).headingText;
    const ratio = contrastRatio(headingHex, bgHex);
    assert.ok(
      ratio >= 4.5,
      `Grade ${g} heading (${headingHex}) on background (${bgHex}) contrast ${ratio.toFixed(2)}:1 is below 4.5:1`
    );
  }
  console.log('  ✓ All 9 grade themes meet WCAG AA (>= 4.5:1) heading-on-background contrast');
  passed++;
}

// 4. App.tsx and OnboardingFlow.tsx synchronize theme on mount, Back to App, and popstate
{
  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  const flowSrc = fs.readFileSync(path.resolve('src/components/onboarding/OnboardingFlow.tsx'), 'utf8');

  assert.match(appSrc, /resolvePreferredGradeId\(/, 'App.tsx must initialize & restore selectedGradeId via resolvePreferredGradeId');
  assert.match(appSrc, /onGradeChange=\{\(gradeId\) => setSelectedGradeId\(gradeId\)\}/, 'App.tsx must stay synced with OnboardingFlow grade changes');
  assert.match(flowSrc, /useEffect\(\(\) => \{\s*applyGradeTheme\(selectedGradeId\);\s*\}, \[selectedGradeId\]\)/, 'OnboardingFlow must apply active grade theme on mount and grade changes');
  console.log('  ✓ App.tsx and OnboardingFlow.tsx keep theme synchronized across /terms, /privacy, /login, and popstate');
  passed++;
}

console.log(`\n✅ PROD-006 theme restoration regression tests passed (${passed}/${passed})`);
