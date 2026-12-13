/**
 * Phase 18 — Final Client Answer-Key Elimination & Staging Readiness Test Suite
 *
 * Verifies:
 * 1. Production dist/ bundle contains ZERO literal answer keys across ALL 62
 *    generated JS chunks and public JSON assets (including curriculum-data-*.js and App-*.js).
 * 2. Production dist/ contains ZERO source maps (.map) and ZERO SUPABASE_SERVICE_ROLE_KEY references.
 * 3. vite.config.ts enforces sourcemap: false and registers stripLearnerAnswerKeysPlugin.
 * 4. Private server/audit source files remain intact on disk for audit:questions and server grading.
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
let passed = 0;
let failed = 0;

function runTest(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err?.message || err}`);
    failed++;
  }
}

console.log('\nRunning Phase 18 Client Bundle Security & Staging Readiness Tests...\n');

runTest('1. Strict production dist/ scan reports 0 answer keys, 0 source maps, and 0 service-role keys', () => {
  const out = execFileSync('node', [path.join(ROOT, 'scripts/scan_dist_for_answer_keys.mjs'), '--strict'], {
    encoding: 'utf8',
  });
  const report = JSON.parse(out);
  assert.ok(report.scannedFiles >= 50, `Expected >= 50 dist files scanned, got ${report.scannedFiles}`);
  assert.equal(report.sourceMapsFound, 0, 'Source maps must not be emitted in production dist/');
  assert.equal(report.totalSensitiveLiteralHits, 0, `Sensitive literals found in dist/: ${out}`);
});

runTest('2. vite.config.ts enforces sourcemap: false and registers stripLearnerAnswerKeysPlugin', () => {
  const cfg = fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf8');
  assert.ok(cfg.includes('sourcemap: false'));
  assert.ok(cfg.includes('stripLearnerAnswerKeysPlugin'));
});

runTest('3. Private server/audit data files remain intact on disk for server grading & audit:questions', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'data/cbe_database.json')));
  assert.ok(fs.existsSync(path.join(ROOT, 'src/data/curriculum/grades/grade3.ts')));
  assert.ok(fs.existsSync(path.join(ROOT, 'src/data/curriculum/grades/grade4.ts')));
  assert.ok(fs.existsSync(path.join(ROOT, 'src/data/curriculum/grades/grade5.ts')));
  assert.ok(fs.existsSync(path.join(ROOT, 'src/data/curriculum/grades/grade6.ts')));
});

runTest('4. Hardened check-answer Edge Function is ready for staging deployment (no service role, JWT + CORS + rate limit)', () => {
  const fn = fs.readFileSync(path.join(ROOT, 'supabase/functions/check-answer/index.ts'), 'utf8');
  assert.ok(fn.includes("rpc('learner_submit_answer'"));
  assert.ok(fn.includes('ALLOWED_ORIGINS'));
  assert.ok(fn.includes('isRateLimited'));
  assert.ok(fn.includes("authHeader.startsWith('Bearer ')"));
  assert.ok(!fn.includes('SUPABASE_SERVICE_ROLE_KEY'));
});

console.log(`\nSummary: ${passed} passed, ${failed} failed, ${passed + failed} total\n`);
if (failed > 0) process.exit(1);
