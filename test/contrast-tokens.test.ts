/**
 * WCAG 2.2 AA Contrast Token Verification Suite (test/contrast-tokens.test.ts)
 *
 * Parses src/index.css for every grade theme (Grade 3, Grade 4, Grade 5, Grade 6)
 * and verifies that all main text/background token pairs meet WCAG 2.2 AA
 * contrast requirements (>= 4.5:1 for normal text).
 *
 * Also checks key onboarding & quiz files to ensure no white-on-light fallback
 * branches or faint opacity-40 disabled text remain.
 */

import fs from 'fs';
import path from 'path';
import assert from 'assert';

console.log('===========================================================');
console.log('🔍 JIFUNO WCAG 2.2 AA CONTRAST TOKEN VERIFICATION');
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

/**
 * Calculate relative luminance of an sRGB hex color (#RRGGBB).
 */
function getRelativeLuminance(hex: string): number {
  const clean = hex.trim().replace(/^#/, '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map(c => c + c)
          .join('')
      : clean;
  assert.strictEqual(full.length, 6, `Invalid hex colour: "${hex}"`);

  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;

  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Calculate WCAG contrast ratio between two hex colors.
 */
function getContrastRatio(fgHex: string, bgHex: string): number {
  const lum1 = getRelativeLuminance(fgHex);
  const lum2 = getRelativeLuminance(bgHex);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
}

/**
 * Parse CSS custom properties per grade selector from src/index.css.
 */
function parseGradeTokensFromCss(css: string): Record<'3' | '4' | '5' | '6', Record<string, string>> {
  const extractBlock = (selectorPattern: RegExp): Record<string, string> => {
    const match = css.match(selectorPattern);
    assert(match && match[1], `Could not find CSS block matching ${selectorPattern}`);
    const body = match[1];
    const vars: Record<string, string> = {};
    const varRegex = /(--[a-zA-Z0-9-]+)\s*:\s*([^;]+);/g;
    let m: RegExpExecArray | null;
    while ((m = varRegex.exec(body)) !== null) {
      vars[m[1].trim()] = m[2].trim().replace(/\/\*[\s\S]*?\*\//g, '').trim();
    }
    return vars;
  };

  const g3 = extractBlock(/:root,\s*html\[data-grade="3"\]\s*\{([\s\S]*?)\n\}/);
  const g4Raw = extractBlock(/html\[data-grade="4"\]\s*\{([\s\S]*?)\n\}/);
  const g5Raw = extractBlock(/html\[data-grade="5"\]\s*\{([\s\S]*?)\n\}/);
  const g6Raw = extractBlock(/html\[data-grade="6"\]\s*\{([\s\S]*?)\n\}/);

  // Resolve inheritance from :root (Grade 3) for tokens not overridden in a grade block
  return {
    '3': { ...g3 },
    '4': { ...g3, ...g4Raw },
    '5': { ...g3, ...g5Raw },
    '6': { ...g3, ...g6Raw }
  };
}

const cssPath = path.resolve('src/index.css');
const cssContent = fs.readFileSync(cssPath, 'utf8');
const gradeTokens = parseGradeTokensFromCss(cssContent);

const REQUIRED_PAIR_CHECKS: Array<{
  label: string;
  fgToken: string;
  bgToken: string;
  minRatio: number;
}> = [
  { label: 'Body text (--text) on card (--card)', fgToken: '--text', bgToken: '--card', minRatio: 4.5 },
  { label: 'Foreground (--foreground) on card (--card)', fgToken: '--foreground', bgToken: '--card', minRatio: 4.5 },
  { label: 'Muted text (--text-muted) on card (--card)', fgToken: '--text-muted', bgToken: '--card', minRatio: 4.5 },
  { label: 'Muted foreground (--muted-foreground) on card (--card)', fgToken: '--muted-foreground', bgToken: '--card', minRatio: 4.5 },
  { label: 'Quiz primary text (--text-primary) on card (--card)', fgToken: '--text-primary', bgToken: '--card', minRatio: 4.5 },
  { label: 'Page heading/text (--on-background) on page background (--background)', fgToken: '--on-background', bgToken: '--background', minRatio: 4.5 },
  { label: 'Page heading/text (--on-background) on surface (--surface)', fgToken: '--on-background', bgToken: '--surface', minRatio: 4.5 },
  { label: 'Primary CTA label (--on-cta) on CTA button (--cta)', fgToken: '--on-cta', bgToken: '--cta', minRatio: 4.5 },
  { label: 'Reward badge text (--reward-foreground) on reward fill (--reward)', fgToken: '--reward-foreground', bgToken: '--reward', minRatio: 4.5 },
  { label: 'Hint text (--hint-text) on hint surface (--hint-bg)', fgToken: '--hint-text', bgToken: '--hint-bg', minRatio: 4.5 },
  { label: 'App neutral text (--app-text) on app card (--app-card)', fgToken: '--app-text', bgToken: '--app-card', minRatio: 4.5 },
  { label: 'App neutral muted text (--app-text-muted) on app card (--app-card)', fgToken: '--app-text-muted', bgToken: '--app-card', minRatio: 4.5 }
];

for (const grade of ['3', '4', '5', '6'] as const) {
  console.log(`--- Grade ${grade} Token Contrast Pairs ---`);
  const tokens = gradeTokens[grade];

  for (const pair of REQUIRED_PAIR_CHECKS) {
    test(`Grade ${grade}: ${pair.label} >= ${pair.minRatio}:1`, () => {
      const fg = tokens[pair.fgToken];
      const bg = tokens[pair.bgToken];
      assert(fg && fg.startsWith('#'), `Missing hex value for ${pair.fgToken} in Grade ${grade} (got "${fg}")`);
      assert(bg && bg.startsWith('#'), `Missing hex value for ${pair.bgToken} in Grade ${grade} (got "${bg}")`);

      const ratio = getContrastRatio(fg, bg);
      assert(
        ratio >= pair.minRatio,
        `Contrast for ${pair.fgToken} (${fg}) on ${pair.bgToken} (${bg}) in Grade ${grade} is ${ratio.toFixed(2)}:1 (must be >= ${pair.minRatio}:1)`
      );
    });
  }
}

console.log('\n--- Onboarding & Question Component Guardrails ---');

test('onboardingStorage.ts defaults gradeId to grade-3 (matching OnboardingFlow, App, and index.html)', () => {
  const storageSrc = fs.readFileSync(path.resolve('src/services/onboardingStorage.ts'), 'utf8');
  assert(
    storageSrc.includes("gradeId: 'grade-3'"),
    "onboardingStorage.ts DEFAULT_ONBOARDING_STATE must default gradeId to 'grade-3'"
  );
  assert(
    !storageSrc.includes("gradeId: 'grade-4'"),
    "onboardingStorage.ts must not default to 'grade-4'"
  );
});

test('OnboardingFlow.tsx normalizes gradeNum via normalizeGrade() and removes dark-slate fallback branches', () => {
  const onboardingSrc = fs.readFileSync(path.resolve('src/components/onboarding/OnboardingFlow.tsx'), 'utf8');
  assert(
    onboardingSrc.includes('normalizeGrade(selectedGradeId)'),
    'OnboardingFlow.tsx must derive gradeNum via normalizeGrade(selectedGradeId)'
  );
  assert(
    !onboardingSrc.includes('disabled:opacity-40'),
    'OnboardingFlow.tsx must not use faint disabled:opacity-40 on buttons'
  );
  assert(
    !onboardingSrc.includes('border-slate-900/80'),
    'OnboardingFlow.tsx footer must not use dark-mode border-slate-900/80'
  );
});

test('DuolingoLessonModal.tsx and GradeOnboardingHeader.tsx do not use faint opacity-40 for unlit stars', () => {
  const modalSrc = fs.readFileSync(path.resolve('src/components/session/DuolingoLessonModal.tsx'), 'utf8');
  const headerSrc = fs.readFileSync(path.resolve('src/components/onboarding/GradeOnboardingHeader.tsx'), 'utf8');
  assert(
    !modalSrc.includes('text-gray-400 opacity-40'),
    'DuolingoLessonModal.tsx star rating must not use faint text-gray-400 opacity-40'
  );
  assert(
    !headerSrc.includes('text-slate-700 opacity-40'),
    'GradeOnboardingHeader.tsx Grade 3 star progress must not use faint text-slate-700 opacity-40'
  );
});

console.log('\n===========================================================');
console.log(`RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log('===========================================================');

if (failed > 0) {
  process.exit(1);
}
