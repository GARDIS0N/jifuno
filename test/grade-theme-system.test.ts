/**
 * Automated Verification Suite for Jifuno Grade-Based UI Colour System
 *
 * Verifies:
 * 1. Palette completeness and accuracy across Grades 3, 4, 5, and 6
 * 2. Fallback to Grade 3 on missing, invalid, or null grade
 * 3. Kiswahili teal identity preservation across all files and grades
 * 4. WCAG 2.2 AA colour contrast compliance (dark text on light/yellow/teal/pink)
 * 5. CSS custom properties and Tailwind v4 theme mappings
 * 6. Developer preview mode isolation (does not modify student profile or database)
 */

import fs from 'fs';
import path from 'path';
import assert from 'assert';
import {
  normalizeGrade,
  applyGradeTheme,
  resetGradeTheme,
  getCurrentGradeTheme,
  DEFAULT_GRADE_THEME
} from '../src/utils/themeManager.js';

console.log('===========================================================');
console.log('🎨 JIFUNO GRADE-BASED UI COLOUR SYSTEM VERIFICATION');
console.log('===========================================================\n');

let passedTests = 0;
let totalTests = 0;

function runTest(name: string, fn: () => void) {
  totalTests++;
  try {
    fn();
    console.log(`  ✅ [PASS] ${name}`);
    passedTests++;
  } catch (err: any) {
    console.error(`  ❌ [FAIL] ${name}: ${err.message}`);
    throw err;
  }
}

// --------------------------------------------------------------------------
// SUITE 1: CSS Custom Properties & Palette Integrity
// --------------------------------------------------------------------------
console.log('--- 1. CSS Custom Properties & Approved Palettes ---');

const cssContent = fs.readFileSync(path.resolve('src/index.css'), 'utf8');

runTest('Grade 3 palette matches approved specifications', () => {
  assert(cssContent.includes('--primary: #5B2EFF;'), 'Grade 3 primary must be #5B2EFF');
  assert(cssContent.includes('--primary-dark: #3A14C9;'), 'Grade 3 primary-dark must be #3A14C9');
  assert(cssContent.includes('--secondary: #FF6A00;'), 'Grade 3 secondary must be #FF6A00');
  assert(cssContent.includes('--accent: #FF6A00;'), 'Grade 3 accent must be #FF6A00');
  assert(cssContent.includes('--reward: #FFB800;'), 'Grade 3 reward must be #FFB800');
  assert(cssContent.includes('--success: #00A84F;'), 'Grade 3 success must be #00A84F');
  assert(cssContent.includes('--error: #E0143C;'), 'Grade 3 error must be #E0143C');
  assert(cssContent.includes('--background: #FFD84D;'), 'Grade 3 background must be #FFD84D');
  assert(cssContent.includes('--surface: #FFC21A;'), 'Grade 3 surface must be #FFC21A');
  assert(cssContent.includes('--card: #FFFFFF;'), 'Grade 3 card must be #FFFFFF');
  assert(cssContent.includes('--text: #1A1A2E;'), 'Grade 3 text must be #1A1A2E');
  assert(cssContent.includes('--text-muted: #3D3D5C;'), 'Grade 3 text-muted must be #3D3D5C');
  assert(cssContent.includes('--on-background: #1A1A2E;'), 'Grade 3 on-background must be #1A1A2E');
  assert(cssContent.includes('--cta: #5B2EFF;'), 'Grade 3 cta must be #5B2EFF');
  assert(cssContent.includes('--on-cta: #FFFFFF;'), 'Grade 3 on-cta must be #FFFFFF');
  assert(cssContent.includes('--tile-1: #FF3D81;'), 'Grade 3 Tile 1 must be #FF3D81');
  assert(cssContent.includes('--tile-2: #00C2A0;'), 'Grade 3 Tile 2 must be #00C2A0');
  assert(cssContent.includes('--tile-3: #FF8A00;'), 'Grade 3 Tile 3 must be #FF8A00');
  assert(cssContent.includes('--tile-4: #9B7BFF;'), 'Grade 3 Tile 4 must be #9B7BFF');
  assert(cssContent.includes('--tile-5: #FF4B4B;'), 'Grade 3 Tile 5 must be #FF4B4B');
});

runTest('Grade 4 palette matches approved specifications', () => {
  assert(cssContent.includes('html[data-grade="4"]'), 'Grade 4 selector must exist');
  assert(cssContent.includes('--primary: #6A4DFF;'), 'Grade 4 primary must be #6A4DFF');
  assert(cssContent.includes('--primary-dark: #4429C7;'), 'Grade 4 primary-dark must be #4429C7');
  assert(cssContent.includes('--secondary: #00B89C;'), 'Grade 4 secondary must be #00B89C');
  assert(cssContent.includes('--background: #3A27B0;'), 'Grade 4 background must be #3A27B0');
  assert(cssContent.includes('--surface: #4F3CD0;'), 'Grade 4 surface must be #4F3CD0');
  assert(cssContent.includes('--on-background: #FFFFFF;'), 'Grade 4 on-background must be #FFFFFF');
  assert(cssContent.includes('--cta: #FFC400;'), 'Grade 4 cta must be #FFC400');
  assert(cssContent.includes('--on-cta: #1A1A2E;'), 'Grade 4 on-cta must be #1A1A2E');
  assert(cssContent.includes('--tile-1: #FF5C7A;'), 'Grade 4 Tile 1 must be #FF5C7A');
  assert(cssContent.includes('--tile-2: #00B89C;'), 'Grade 4 Tile 2 must be #00B89C');
  assert(cssContent.includes('--tile-3: #FF9A1F;'), 'Grade 4 Tile 3 must be #FF9A1F');
  assert(cssContent.includes('--tile-4: #8F7BFF;'), 'Grade 4 Tile 4 must be #8F7BFF');
  assert(cssContent.includes('--tile-5: #F2455E;'), 'Grade 4 Tile 5 must be #F2455E');
});

runTest('Grade 5 palette matches approved specifications', () => {
  assert(cssContent.includes('html[data-grade="5"]'), 'Grade 5 selector must exist');
  assert(cssContent.includes('--primary: #6B4DFF;'), 'Grade 5 primary must be #6B4DFF');
  assert(cssContent.includes('--secondary: #0D0D0D;'), 'Grade 5 secondary must be #0D0D0D');
  assert(cssContent.includes('--accent: #FF3B1F;'), 'Grade 5 accent must be #FF3B1F');
  assert(cssContent.includes('--reward: #FFD60A;'), 'Grade 5 reward must be #FFD60A');
  assert(cssContent.includes('--success: #00B24C;'), 'Grade 5 success must be #00B24C');
  assert(cssContent.includes('--error: #FF3B1F;'), 'Grade 5 error must be #FF3B1F');
  assert(cssContent.includes('--background: #14123A;'), 'Grade 5 background must be #14123A');
  assert(cssContent.includes('--surface: #26225E;'), 'Grade 5 surface must be #26225E');
  assert(cssContent.includes('--text: #1A1A1A;'), 'Grade 5 text must be #1A1A1A');
  assert(cssContent.includes('--text-muted: #3A3A3A;'), 'Grade 5 text-muted must be #3A3A3A');
  assert(cssContent.includes('--on-background: #FFFFFF;'), 'Grade 5 on-background must be #FFFFFF');
  assert(cssContent.includes('--cta: #FFD60A;'), 'Grade 5 cta must be #FFD60A');
  assert(cssContent.includes('--on-cta: #0D0D0D;'), 'Grade 5 on-cta must be #0D0D0D');
  assert(cssContent.includes('--line: #0D0D0D;'), 'Grade 5 line must be #0D0D0D');
  assert(cssContent.includes('--tile-1: #FF3B1F;'), 'Grade 5 Tile 1 must be #FF3B1F');
  assert(cssContent.includes('--tile-2: #FFD60A;'), 'Grade 5 Tile 2 must be #FFD60A');
  assert(cssContent.includes('--tile-3: #1FB6FF;'), 'Grade 5 Tile 3 must be #1FB6FF');
  assert(cssContent.includes('--tile-4: #8A5CFF;'), 'Grade 5 Tile 4 must be #8A5CFF');
  assert(cssContent.includes('--tile-5: #00D1A0;'), 'Grade 5 Tile 5 must be #00D1A0');
});

runTest('Grade 6 palette matches approved specifications', () => {
  assert(cssContent.includes('html[data-grade="6"]'), 'Grade 6 selector must exist');
  assert(cssContent.includes('--primary: #4A34E0;'), 'Grade 6 primary must be #4A34E0');
  assert(cssContent.includes('--primary-dark: #2F1FB0;'), 'Grade 6 primary-dark must be #2F1FB0');
  assert(cssContent.includes('--secondary: #FF7A2F;'), 'Grade 6 secondary must be #FF7A2F');
  assert(cssContent.includes('--accent: #23A9F2;'), 'Grade 6 accent must be #23A9F2');
  assert(cssContent.includes('--reward: #FFB800;'), 'Grade 6 reward must be #FFB800');
  assert(cssContent.includes('--success: #0E9F4F;'), 'Grade 6 success must be #0E9F4F');
  assert(cssContent.includes('--error: #D61F3A;'), 'Grade 6 error must be #D61F3A');
  assert(cssContent.includes('--background: #E3DEFF;'), 'Grade 6 background must be #E3DEFF');
  assert(cssContent.includes('--surface: #CFC7FF;'), 'Grade 6 surface must be #CFC7FF');
  assert(cssContent.includes('--text: #161622;'), 'Grade 6 text must be #161622');
  assert(cssContent.includes('--text-muted: #3F3F5C;'), 'Grade 6 text-muted must be #3F3F5C');
  assert(cssContent.includes('--on-background: #161622;'), 'Grade 6 on-background must be #161622');
  assert(cssContent.includes('--cta: #4A34E0;'), 'Grade 6 cta must be #4A34E0');
  assert(cssContent.includes('--on-cta: #FFFFFF;'), 'Grade 6 on-cta must be #FFFFFF');
  assert(cssContent.includes('--line: #D6D6E2;'), 'Grade 6 line must be #D6D6E2');
  assert(cssContent.includes('--chart-1: #FF7A2F;'), 'Grade 6 Chart 1 must be #FF7A2F');
  assert(cssContent.includes('--chart-2: #8A5CFF;'), 'Grade 6 Chart 2 must be #8A5CFF');
  assert(cssContent.includes('--chart-3: #A3A3B5;'), 'Grade 6 Chart 3 must be #A3A3B5');
  assert(cssContent.includes('--tile-1: #A78BFF;'), 'Grade 6 Tile 1 must be #A78BFF');
  assert(cssContent.includes('--tile-2: #FF7A2F;'), 'Grade 6 Tile 2 must be #FF7A2F');
  assert(cssContent.includes('--tile-3: #23A9F2;'), 'Grade 6 Tile 3 must be #23A9F2');
  assert(cssContent.includes('--tile-4: #00B894;'), 'Grade 6 Tile 4 must be #00B894');
  assert(cssContent.includes('--tile-5: #B9B9C8;'), 'Grade 6 Tile 5 must be #B9B9C8');
});

runTest('Required semantic CSS variables are defined', () => {
  const requiredSemanticVars = [
    '--muted',
    '--muted-foreground',
    '--border',
    '--input',
    '--ring',
    '--surface',
    '--surface-hover',
    '--success-foreground',
    '--error-foreground',
    '--reward-foreground'
  ];
  for (const v of requiredSemanticVars) {
    assert(cssContent.includes(v + ':'), `Expected semantic variable ${v} in index.css`);
  }
});

runTest('Tailwind v4 @theme maps CSS custom properties', () => {
  assert(cssContent.includes('@theme {'), 'Tailwind @theme block must exist');
  assert(cssContent.includes('--color-primary: var(--primary);'), 'Must map --color-primary');
  assert(cssContent.includes('--color-background: var(--background);'), 'Must map --color-background');
  assert(cssContent.includes('--color-card: var(--card);'), 'Must map --color-card');
  assert(cssContent.includes('--color-reward: var(--reward);'), 'Must map --color-reward');
  assert(cssContent.includes('--color-tile-1: var(--tile-1);'), 'Must map --color-tile-1');
  assert(cssContent.includes('--color-tile-5: var(--tile-5);'), 'Must map --color-tile-5');
});

// --------------------------------------------------------------------------
// SUITE 2: Grade Normalization and Default Fallback
// --------------------------------------------------------------------------
console.log('\n--- 2. Grade Normalization & Fallback Logic ---');

runTest('DEFAULT_GRADE_THEME is strictly "3"', () => {
  assert.strictEqual(DEFAULT_GRADE_THEME, '3', 'Default theme must be Grade 3');
});

runTest('normalizeGrade maps all standard grade notations correctly', () => {
  assert.strictEqual(normalizeGrade('3'), '3');
  assert.strictEqual(normalizeGrade('4'), '4');
  assert.strictEqual(normalizeGrade('5'), '5');
  assert.strictEqual(normalizeGrade('6'), '6');
  assert.strictEqual(normalizeGrade('grade-3'), '3');
  assert.strictEqual(normalizeGrade('grade-4'), '4');
  assert.strictEqual(normalizeGrade('grade-5'), '5');
  assert.strictEqual(normalizeGrade('grade-6'), '6');
  assert.strictEqual(normalizeGrade('G3'), '3');
  assert.strictEqual(normalizeGrade('G4'), '4');
  assert.strictEqual(normalizeGrade('G5'), '5');
  assert.strictEqual(normalizeGrade('G6'), '6');
  assert.strictEqual(normalizeGrade('Grade 4'), '4');
});

runTest('normalizeGrade safely defaults to Grade 3 on missing or invalid input', () => {
  assert.strictEqual(normalizeGrade(null), '3');
  assert.strictEqual(normalizeGrade(undefined), '3');
  assert.strictEqual(normalizeGrade(''), '3');
  assert.strictEqual(normalizeGrade('invalid'), '3');
  assert.strictEqual(normalizeGrade('grade-99'), '3');
  assert.strictEqual(normalizeGrade({}), '3');
});

// --------------------------------------------------------------------------
// SUITE 3: Kiswahili Teal Identity Lockdown
// --------------------------------------------------------------------------
console.log('\n--- 3. Kiswahili Teal Identity Lockdown ---');

runTest('index.css declares dedicated Kiswahili teal identity variables', () => {
  assert(cssContent.includes('--subject-kiswahili: #0D9488;'), 'Kiswahili base teal must be #0D9488');
  assert(cssContent.includes('.subject-kiswahili'), '.subject-kiswahili utility class must exist');
});

runTest('Curriculum grade files preserve Kiswahili teal identity across Grades 3-6', () => {
  const g3 = fs.readFileSync(path.resolve('src/data/curriculum/grades/grade3.ts'), 'utf8');
  const g4 = fs.readFileSync(path.resolve('src/data/curriculum/grades/grade4.ts'), 'utf8');
  const g5 = fs.readFileSync(path.resolve('src/data/curriculum/grades/grade5.ts'), 'utf8');
  const g6 = fs.readFileSync(path.resolve('src/data/curriculum/grades/grade6.ts'), 'utf8');

  assert(g3.includes("id: 'kisw-act-g3'") && g3.includes("color: '#0D9488'"), 'Grade 3 Kiswahili must be #0D9488');
  assert(g4.includes("id: 'la-kisw-g4'") && g4.includes("color: '#0D9488'"), 'Grade 4 Kiswahili must be #0D9488');
  assert(g5.includes("id: 'la-kisw-g5'") && g5.includes("color: '#0D9488'"), 'Grade 5 Kiswahili must be #0D9488');
  assert(g6.includes("id: 'la-kisw-g6'") && g6.includes("color: '#0D9488'"), 'Grade 6 Kiswahili must be #0D9488');

  assert(g3.includes("from-teal-600 to-teal-800"), 'Grade 3 Kiswahili banner must be teal');
  assert(g4.includes("from-teal-600 to-teal-800"), 'Grade 4 Kiswahili banner must be teal');
});

runTest('Onboarding and fallback configs preserve Kiswahili teal identity', () => {
  const onboardingCfg = fs.readFileSync(path.resolve('src/config/onboardingConfig.ts'), 'utf8');
  assert(onboardingCfg.includes("id: 'kiswahili'"), 'Kiswahili must exist in onboarding config');
  assert(onboardingCfg.includes("text-teal-400"), 'Kiswahili onboarding must use text-teal-400');
  assert(onboardingCfg.includes("border-teal-500/40"), 'Kiswahili onboarding must use border-teal-500/40');

  const cbeFallback = fs.readFileSync(path.resolve('src/data/cbeFallback.ts'), 'utf8');
  assert(cbeFallback.includes("id: 'la-kisw-g4'"), 'la-kisw-g4 must exist in cbeFallback');
  assert(cbeFallback.includes("color: '#0D9488'"), 'la-kisw-g4 in cbeFallback must use color #0D9488');

  const chips = fs.readFileSync(path.resolve('src/components/welcome/SubjectChips.tsx'), 'utf8');
  assert(chips.includes("color: '#0D9488'"), 'SubjectChips Kiswahili chip must be #0D9488');
});

// --------------------------------------------------------------------------
// SUITE 4: Accessibility & WCAG 2.2 AA Contrast Compliance
// --------------------------------------------------------------------------
console.log('\n--- 4. Accessibility & Contrast Verification ---');

/**
 * Calculates the relative luminance of an sRGB hex colour.
 */
function getLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;

  const a = [r, g, b].map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

/**
 * Calculates WCAG contrast ratio between two hex colours.
 */
function getContrastRatio(hex1: string, hex2: string): number {
  const lum1 = getLuminance(hex1);
  const lum2 = getLuminance(hex2);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
}

runTest('Dark text on Reward Yellow (#FFC93C) exceeds WCAG AA (4.5:1)', () => {
  const darkText = '#1A1A2E';
  const rewardYellow = '#FFC93C';
  const ratio = getContrastRatio(darkText, rewardYellow);
  assert(ratio >= 4.5, `Contrast ratio ${ratio.toFixed(2)} must be >= 4.5:1`);
  assert(ratio > 9.0, `Contrast ratio ${ratio.toFixed(2)} provides excellent readability (> 9:1)`);
});

runTest('White text on Reward Yellow (#FFC93C) FAILS WCAG AA (Proving rule validity)', () => {
  const whiteText = '#FFFFFF';
  const rewardYellow = '#FFC93C';
  const ratio = getContrastRatio(whiteText, rewardYellow);
  assert(ratio < 4.5, `White text on #FFC93C gives only ${ratio.toFixed(2)}:1, which is inaccessible`);
});

runTest('Dark text on Tile 2 Teal (#3CCFA4) exceeds WCAG AA (4.5:1)', () => {
  const darkText = '#1A1A2E';
  const tileTeal = '#3CCFA4';
  const ratio = getContrastRatio(darkText, tileTeal);
  assert(ratio >= 4.5, `Contrast ratio ${ratio.toFixed(2)} must be >= 4.5:1`);
});

runTest('Grade Text on Backgrounds exceeds WCAG AA (4.5:1) for all 4 grades', () => {
  const g3Ratio = getContrastRatio('#1A1A2E', '#FFD84D');
  const g4Ratio = getContrastRatio('#FFFFFF', '#3A27B0');
  const g5Ratio = getContrastRatio('#FFFFFF', '#14123A');
  const g6Ratio = getContrastRatio('#161622', '#E3DEFF');

  assert(g3Ratio >= 4.5, `Grade 3 contrast ${g3Ratio.toFixed(2)} must be >= 4.5:1`);
  assert(g4Ratio >= 4.5, `Grade 4 contrast ${g4Ratio.toFixed(2)} must be >= 4.5:1`);
  assert(g5Ratio >= 4.5, `Grade 5 contrast ${g5Ratio.toFixed(2)} must be >= 4.5:1`);
  assert(g6Ratio >= 4.5, `Grade 6 contrast ${g6Ratio.toFixed(2)} must be >= 4.5:1`);
});

// --------------------------------------------------------------------------
// SUITE 5: Theme Anti-Flash & Root Attribute Binding
// --------------------------------------------------------------------------
console.log('\n--- 5. Anti-Flash & Root Attribute Binding ---');

runTest('index.html specifies default data-grade="3" on <html> element', () => {
  const htmlContent = fs.readFileSync(path.resolve('index.html'), 'utf8');
  assert(/<html[^>]*data-grade="3"/.test(htmlContent), 'index.html must have data-grade="3" default');
});

runTest('index.html contains inline zero-flash restoration script in <head>', () => {
  const htmlContent = fs.readFileSync(path.resolve('index.html'), 'utf8');
  assert(htmlContent.includes('localStorage.getItem(\'jifuno_active_grade\')'), 'Must check jifuno_active_grade');
  assert(htmlContent.includes('document.documentElement.setAttribute(\'data-grade\''), 'Must set data-grade before body paint');
});

runTest('App.tsx manages selectedGradeId and updates theme dynamically', () => {
  const appContent = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  assert(appContent.includes('applyGradeTheme(selectedGradeId)'), 'App.tsx must apply theme on grade change');
  assert(appContent.includes('resetGradeTheme()'), 'App.tsx must reset theme on logout');
});

runTest('OnboardingFlow.tsx updates theme immediately upon grade selection', () => {
  const onboardingContent = fs.readFileSync(path.resolve('src/components/onboarding/OnboardingFlow.tsx'), 'utf8');
  assert(onboardingContent.includes('applyGradeTheme(gradeId)'), 'OnboardingFlow must call applyGradeTheme when grade is selected');
});

// --------------------------------------------------------------------------
// SUITE 6: Developer Preview Methods
// --------------------------------------------------------------------------
console.log('\n--- 6. Developer Preview Mode ---');

runTest('themeManager exports preview and reset tools for developer testing', () => {
  const themeMgrContent = fs.readFileSync(path.resolve('src/utils/themeManager.ts'), 'utf8');
  assert(themeMgrContent.includes('__jifunoPreviewGrade'), 'Must expose window.__jifunoPreviewGrade');
  assert(themeMgrContent.includes('__jifunoResetGradeTheme'), 'Must expose window.__jifunoResetGradeTheme');
  assert(themeMgrContent.includes('__jifunoPreviewActive'), 'Must isolate preview mode from learner profile mutations');
});

// --------------------------------------------------------------------------
// SUITE 7: Onboarding Grade Personalities & Motion Transitions (Phase 3)
// --------------------------------------------------------------------------
console.log('\n--- 7. Onboarding Grade Personalities & Motion Transitions ---');

runTest('CircularColorWipe provides 600ms ripple transition and respects reduced motion', () => {
  const wipeContent = fs.readFileSync(path.resolve('src/components/onboarding/CircularColorWipe.tsx'), 'utf8');
  assert(wipeContent.includes('useReducedMotionPreference'), 'CircularColorWipe must check reduced motion preference');
  assert(wipeContent.includes('duration: 0.6'), 'CircularColorWipe animation must span 600ms');
});

runTest('GradeOnboardingHeader provides grade-specific progress indicators', () => {
  const headerContent = fs.readFileSync(path.resolve('src/components/onboarding/GradeOnboardingHeader.tsx'), 'utf8');
  assert(headerContent.includes('Grade 3 Star Progress'), 'Grade 3 must provide star progress');
  assert(headerContent.includes('Grade 4 Chapter Progress'), 'Grade 4 must provide chapter progress');
  assert(headerContent.includes('Grade 5 XP Progress'), 'Grade 5 must provide XP progress');
  assert(headerContent.includes('Grade 6 Assessment Progress'), 'Grade 6 must provide clean geometric progress');
});

runTest('Grade 6 provides interactive weekly schedule preview chart', () => {
  const chartContent = fs.readFileSync(path.resolve('src/components/onboarding/Grade6WeeklyChart.tsx'), 'utf8');
  assert(chartContent.includes('type="range"'), 'Grade 6 must provide clean minutes slider');
  assert(chartContent.includes('WEEK_DAYS'), 'Grade 6 must provide weekly CBC plan chart');
});

runTest('OnboardingFlow integrates Kasuku, Mbweha, and grade-tailored skins', () => {
  const onboardingContent = fs.readFileSync(path.resolve('src/components/onboarding/OnboardingFlow.tsx'), 'utf8');
  assert(onboardingContent.includes('Kasuku'), 'OnboardingFlow must integrate Kasuku mascot for Grade 3');
  assert(onboardingContent.includes('Mbweha'), 'OnboardingFlow must integrate Mbweha mascot for Grade 4');
  assert(onboardingContent.includes('CircularColorWipe'), 'OnboardingFlow must trigger CircularColorWipe on grade selection');
  assert(onboardingContent.includes('GradeOnboardingHeader'), 'OnboardingFlow must render GradeOnboardingHeader');
});

runTest('Parent step is strictly calm, neutral and trustworthy in all grades', () => {
  const onboardingContent = fs.readFileSync(path.resolve('src/components/onboarding/OnboardingFlow.tsx'), 'utf8');
  const parentStepPath = path.resolve('src/components/onboarding/steps/ParentStep.tsx');
  const combined = fs.existsSync(parentStepPath)
    ? onboardingContent + '\n' + fs.readFileSync(parentStepPath, 'utf8')
    : onboardingContent;
  assert(combined.includes('Parent / Guardian Zone'), 'Parent zone indicator must exist');
  assert(combined.includes('M-Pesa ready'), 'M-Pesa security text must exist');
  assert(combined.includes('PIN inalinda') || combined.includes('PIN protects'), 'PIN protection notice must exist');
  assert(combined.includes('min-h-[56px]'), 'Touch targets must be >= 48px');
});

runTest('Strict zero confetti enforcement for Grade 6 celebrations', () => {
  const motionContent = fs.readFileSync(path.resolve('src/motion/motionPresets.ts'), 'utf8');
  assert(motionContent.includes("reducedMotion || grade === '6'"), 'Grade 6 must strictly bypass confetti');
});

console.log('\n===========================================================');
console.log(`RESULTS: ${passedTests} PASSED, 0 FAILED (out of ${totalTests})`);
console.log('🎉 ALL GRADE-BASED UI COLOUR SYSTEM TESTS PASSED SUCCESSFULLY!');
console.log('===========================================================');
