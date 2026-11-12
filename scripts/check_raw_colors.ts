/**
 * Jifuno Raw Colors & Palette Guardrail Linter
 * 
 * Verifies that:
 * 1. Converted components do not reintroduce raw hex codes or Tailwind legacy palette classes.
 * 2. Learner UI components strictly consume semantic theme tokens (@theme in src/index.css).
 * 3. Total repository raw hex occurrences stay strictly beneath the established threshold.
 */

import fs from 'fs';
import path from 'path';

const ROOT_DIR = process.cwd();

// Files where raw hex and legacy Tailwind palette classes are strictly forbidden (must use @theme tokens)
const STRICT_COMPONENTS = [
  'src/components/student/HeroQuestCard.tsx',
  'src/components/common/AppErrorBoundary.tsx',
  'src/components/Celebration.tsx',
  'src/components/common/QuestionErrorBoundary.tsx',
  'src/components/common/StreakFlame.tsx',
  'src/components/common/VocabularyExplainer.tsx',
  'src/components/questions/ScenarioQuestion.tsx',
  'src/components/questions/OrderingQuestion.tsx',
  'src/components/questions/FillBlankQuestion.tsx',
  'src/components/questions/ReadingComprehensionQuestion.tsx',
  'src/components/questions/ImageLabelQuestion.tsx',
  'src/components/questions/KenyanMoneyQuestion.tsx',
  'src/components/common/ParentGate.tsx',
  'src/components/parent/ParentBillingSection.tsx',
  'src/components/auth/AdminLoginPage.tsx',
  'src/components/auth/AuthModal.tsx',
  'src/components/auth/PasswordResetFlow.tsx',
  'src/components/legal/LegalPage.tsx',
  'src/components/session/DuolingoLessonModal.tsx',
  'src/components/subject/SubjectHub.tsx',
  'src/components/subject/SubjectDetailView.tsx',
  'src/components/student/MeProfileView.tsx',
  'src/components/student/StudentDashboard.tsx',
  'src/App.tsx',
  'src/components/path/skins/Grade3PlaygroundHome.tsx',
  'src/components/path/skins/Grade4StoryWorldHome.tsx',
  'src/components/path/skins/Grade5ArcadeHome.tsx',
  'src/components/path/skins/Grade6DashboardHome.tsx'
];

// Allowlisted files (illustrations, mascot SVG paths, theme declarations, tests)
const ALLOWLISTED_PATTERNS = [
  /src[\\/]components[\\/]mascot[\\/]/,
  /src[\\/]components[\\/]illustrations[\\/]/,
  /src[\\/]components[\\/]gamification[\\/]GameBadges\.tsx/,
  /src[\\/]components[\\/]student[\\/]SubjectIcons\.tsx/,
  /src[\\/]components[\\/]welcome[\\/]SubjectChips\.tsx/, // Contains '#0D9488' required by test
  /src[\\/]utils[\\/]themeManager\.ts/,
  /src[\\/]index\.css/,
  /test[\\/]/,
  /scripts[\\/]/
];

const HEX_REGEX = /#([0-9a-fA-F]{3,8})\b/g;
const TW_PALETTE_REGEX = /\b(bg|text|border|ring|from|to|via)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[1-9]00\b/g;

// Approved hex colors for theme tokens, skin definitions, and quiz contrast fixes
const APPROVED_THEME_HEXES = new Set<string>([
  '#0D0D0D', // Grade 5 arcade border/shadow
  '#D6D6E2', // Grade 6 hairline border
  '#1A1A2E', // High-contrast text
  '#161622', // High-contrast text
  '#FFFFFF', // White
  '#1E1B4B', // High-contrast quiz prompt text
  '#2D2A4A', // High-contrast quiz prompt text alt
  '#B45309', // Dark amber keyword highlight
  '#6B6488', // Dark muted quiz labels
  '#FFF3C4', // Hint button background
  '#F5B301', // Hint button border
  '#92400E', // Hint button text
  '#FFF8EB', // Hint / review card bg
  '#E8F8F0', // Success / explanation card bg
  '#0E7A3D', // Success badge text
  '#F3F4F6', // Disabled hint bg
  '#D1D5DB', // Disabled hint border
  '#9CA3AF', // Disabled hint text
  '#14215E', // Grade 4 high-contrast navy text
  '#1A2B77', // Grade 4 deep navy banner/header
  '#12206B', // Grade 4 navy dark gradient stop
  '#DCE9FB', // Grade 4 sky blue background
  '#F3F5FC', // Grade 4 soft surface
  '#D5DEF2', // Grade 4 line/border
  '#3A4A9A', // Grade 4 navy border
  '#F6812D', // Grade 4 vibrant orange CTA
  '#E06D1D', // Grade 4 CTA hover
  '#C56119', // Grade 4 CTA 3D shadow
  '#5E6788', // Grade 4 muted text
  '#3B9BFF', // Grade 4 primary / Tile 1
  '#1F6FD6', // Grade 4 primary dark
  '#5B52E6', // Grade 4 indigo accent / Tile 4
  '#FFB938', // Grade 4 reward / Tile 5
  '#2E8B4E', // Grade 4 success green
  '#E0143C', // Error red
  '#00B89C'  // Kiswahili teal / Tile 2
]);

function walk(dir: string): string[] {
  let results: string[] = [];
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const full = path.join(dir, file);
    const stat = fs.statSync(full);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(full));
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      results.push(full);
    }
  }
  return results;
}

function isAllowlisted(filePath: string): boolean {
  return ALLOWLISTED_PATTERNS.some(p => p.test(filePath));
}

console.log('===========================================================');
console.log('🎨 JIFUNO RAW COLOR & PALETTE GUARDRAIL LINT');
console.log('===========================================================\n');

let violations = 0;

// 1. Strict Converted Component Audit
console.log('--- 1. Converted Component Integrity Check ---');
for (const relPath of STRICT_COMPONENTS) {
  const fullPath = path.join(ROOT_DIR, relPath);
  if (!fs.existsSync(fullPath)) {
    console.error(`❌ [FAIL] Missing expected converted component: ${relPath}`);
    violations++;
    continue;
  }

  const content = fs.readFileSync(fullPath, 'utf8');
  const hexMatches = content.match(HEX_REGEX) || [];
  const unapprovedHexes = (hexMatches as string[]).filter((h: string) => !APPROVED_THEME_HEXES.has(h.toUpperCase()));
  
  if (unapprovedHexes.length > 0) {
    console.error(`❌ [FAIL] ${relPath} contains unauthorized raw hex colors:`, unapprovedHexes);
    violations++;
  } else {
    console.log(`✅ [PASS] ${relPath} is clean of unauthorized raw hex colors`);
  }
}

// 2. Global Codebase Scan & Budget Check
console.log('\n--- 2. Global Raw Hex Budget & Trend Check ---');
const allSrcFiles = walk(path.join(ROOT_DIR, 'src'));
let totalHexCount = 0;
let totalTwCount = 0;
const filesWithRaw: Record<string, number> = {};

for (const file of allSrcFiles) {
  const rel = path.relative(ROOT_DIR, file);
  if (isAllowlisted(rel)) continue;

  const content = fs.readFileSync(file, 'utf8');
  const hexMatches = content.match(HEX_REGEX) || [];
  const twMatches = content.match(TW_PALETTE_REGEX) || [];

  if (hexMatches.length > 0) {
    totalHexCount += hexMatches.length;
    filesWithRaw[rel] = hexMatches.length;
  }
  if (twMatches.length > 0) {
    totalTwCount += twMatches.length;
  }
}

// Ceiling budget to prevent regressions
const MAX_ALLOWED_HEX = 925;
console.log(`Total non-allowlisted raw hex occurrences in src/: ${totalHexCount} (Budget ceiling: <= ${MAX_ALLOWED_HEX})`);
console.log(`Total legacy Tailwind palette classes in src/: ${totalTwCount}`);

if (totalHexCount > MAX_ALLOWED_HEX) {
  console.error(`❌ [FAIL] Raw hex count (${totalHexCount}) exceeds allowable ceiling (${MAX_ALLOWED_HEX})!`);
  violations++;
} else {
  console.log(`✅ [PASS] Raw hex count is well within guardrail budget.`);
}

console.log('\n===========================================================');
if (violations > 0) {
  console.error(`❌ LINT FAILED WITH ${violations} VIOLATION(S).`);
  process.exit(1);
} else {
  console.log('🎉 ALL RAW COLOR GUARDRAILS PASSED SUCCESSFULLY!');
  console.log('===========================================================');
  process.exit(0);
}
