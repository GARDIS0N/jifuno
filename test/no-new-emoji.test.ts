/**
 * Unicode 13+ Missing-Glyph Emoji Guardrail Test (test/no-new-emoji.test.ts)
 *
 * Scans src/ for any characters in the Unicode Symbols and Pictographs Extended-A
 * block (U+1FA70 to U+1FAFF), such as U+1FA99 (coin emoji) and U+1FAD3 (flatbread),
 * which render as missing-glyph boxes (□) on older Windows and budget Android phones.
 *
 * Also verifies that src/components/common/CoinIcon.tsx exists and is used by
 * the Hint button in DuolingoLessonModal.tsx.
 */

import fs from 'fs';
import path from 'path';
import assert from 'assert';

console.log('===========================================================');
console.log('🪙 JIFUNO UNICODE 13+ EMOJI & COIN ICON VERIFICATION');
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

function collectSourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(fullPath, acc);
    } else if (/\.(ts|tsx|js|jsx|json|css)$/.test(entry.name)) {
      acc.push(fullPath);
    }
  }
  return acc;
}

const srcRoot = path.resolve('src');
const EXTENDED_A_EMOJI_REGEX = /[\u{1FA70}-\u{1FAFF}]/gu;

test('Zero characters in U+1FA70..U+1FAFF exist anywhere in src/', () => {
  const files = collectSourceFiles(srcRoot);
  const violations: string[] = [];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const matches = lines[i].match(EXTENDED_A_EMOJI_REGEX);
      if (matches) {
        const rel = path.relative(process.cwd(), file);
        const codes = matches
          .map(ch => `U+${ch.codePointAt(0)!.toString(16).toUpperCase()}`)
          .join(', ');
        violations.push(`${rel}:${i + 1} (${codes})`);
      }
    }
  }

  assert.strictEqual(
    violations.length,
    0,
    `Found unsupported Unicode 13+ emoji (U+1FA70..U+1FAFF) in src/:\n  - ${violations.join('\n  - ')}`
  );
});

test('src/components/common/CoinIcon.tsx exists, takes a size prop, and defines aria-label="coin"', () => {
  const coinIconPath = path.resolve('src/components/common/CoinIcon.tsx');
  assert(fs.existsSync(coinIconPath), 'src/components/common/CoinIcon.tsx must exist');
  const src = fs.readFileSync(coinIconPath, 'utf8');
  assert(src.includes('export const CoinIcon'), 'CoinIcon must be exported');
  assert(src.includes('size'), 'CoinIcon must accept a size prop');
  assert(src.includes("'coin'") || src.includes('"coin"'), 'CoinIcon must default aria-label to "coin"');
});

test('DuolingoLessonModal Hint button renders CoinIcon inside Hint (1 Shilingi)', () => {
  const modalSrc = fs.readFileSync(
    path.resolve('src/components/session/DuolingoLessonModal.tsx'),
    'utf8'
  );
  assert(
    modalSrc.includes('<CoinIcon'),
    'DuolingoLessonModal.tsx must render <CoinIcon />'
  );
  assert(
    modalSrc.includes('Hint (1') && modalSrc.includes('Shilingi)'),
    'DuolingoLessonModal.tsx Hint button must display CoinIcon inline inside "Hint (1 Shilingi)"'
  );
});

console.log('\n===========================================================');
console.log(`RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log('===========================================================');

if (failed > 0) {
  process.exit(1);
}
