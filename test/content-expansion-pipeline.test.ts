/**
 * Automated Test Suite for Jifuno Content Expansion Pipeline
 * (Generation Schema, 12-Dimension QA, Math Recomputation Oracle,
 * Provenance Guard, Idempotent Staging Ingestion & Zero Learner Leaks)
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { ExpansionBatch } from '../scripts/content/expansion_types.js';
import { validateExpansionBatches } from '../scripts/content/qa_validate_expansion.js';
import { mapExpansionLessonToReviewItem } from '../scripts/content/ingest_expansion_to_staging.js';
import { PostgresLearnerPublishedRepository } from '../server/postgresGovernanceRepository.js';

const ROOT = process.cwd();
const BATCHES_DIR = path.join(ROOT, 'docs/content/expansion/batches');

let passed = 0;
let failed = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`  FAIL  ${name}\n        ${err?.message || err}`);
    failed++;
  }
}

function loadBatches(): ExpansionBatch[] {
  const files = fs
    .readdirSync(BATCHES_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort();
  return files.map((f) => JSON.parse(fs.readFileSync(path.join(BATCHES_DIR, f), 'utf-8')));
}

function loadStagingEnv(): { url: string; serviceKey: string } {
  const envFile = path.resolve(ROOT, '.env.staging.local');
  const vars: Record<string, string> = {};
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf-8').split(/\r?\n/)) {
      const s = line.trim();
      if (!s || s.startsWith('#') || !s.includes('=')) continue;
      const idx = s.indexOf('=');
      vars[s.slice(0, idx).trim()] = s.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
    }
  }
  return {
    url: (process.env.STAGING_SUPABASE_URL || vars.STAGING_SUPABASE_URL || '').trim(),
    serviceKey: (process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY || vars.STAGING_SUPABASE_SERVICE_ROLE_KEY || '').trim()
  };
}

console.log('\n=== Jifuno Content Expansion Pipeline & QA Tests ===');

await runTest('1. All expansion batches exist across Grades 3–7 and pass 12-dimension QA', () => {
  const batches = loadBatches();
  assert.ok(batches.length >= 5, `Expected >= 5 batches, found ${batches.length}`);
  const qa = validateExpansionBatches(batches);
  assert.equal(qa.verdict, 'PASS', `QA failed: ${JSON.stringify(qa.lessonResults.filter((r) => !r.passed))}`);
  assert.ok(qa.totalLessons >= 25, `Expected >= 25 lessons, found ${qa.totalLessons}`);
  assert.ok(qa.totalQuestions >= 250, `Expected >= 250 questions, found ${qa.totalQuestions}`);
  assert.ok(qa.mathOraclesChecked >= 90, `Expected >= 90 math oracles checked, found ${qa.mathOraclesChecked}`);
  assert.equal(qa.mathOraclesPassed, qa.mathOraclesChecked, 'All mathematical oracles must match 100%');
});

await runTest('2. Provenance guard blocks falsely labeling BACKFILLED lessons as KICD_VERIFIED', () => {
  const batches = loadBatches();
  const g4Batch = batches.find((b) => b.gradeIds.includes('grade-4'));
  assert.ok(g4Batch, 'Expected Grade 4 batch');
  const tampered: ExpansionBatch = JSON.parse(JSON.stringify(g4Batch));
  tampered.lessons[0].provenance.verificationStatus = 'KICD_VERIFIED';
  const qa = validateExpansionBatches([tampered]);
  assert.equal(qa.verdict, 'FAIL', 'Tampered provenance must fail QA');
  assert.ok(
    qa.lessonResults[0].failures.some((f) => f.includes('UNSUPPORTED CLAIM')),
    'Must report UNSUPPORTED CLAIM'
  );
});

await runTest('3. Duplicate prompt detector catches duplicate questions across lessons', () => {
  const batches = loadBatches();
  const cloned: ExpansionBatch = JSON.parse(JSON.stringify(batches[0]));
  cloned.lessons[0].practiceQuestions[1].prompt = cloned.lessons[0].practiceQuestions[0].prompt;
  const qa = validateExpansionBatches([cloned]);
  assert.equal(qa.verdict, 'FAIL', 'Duplicate prompt must fail QA');
  assert.ok(
    qa.lessonResults[0].failures.some((f) => f.includes('duplicate prompt')),
    'Must report duplicate prompt'
  );
});

await runTest('4. Review item mapping enforces PENDING_ADMIN_REVIEW and zero auto-publication', () => {
  const batches = loadBatches();
  for (const b of batches) {
    for (const l of b.lessons) {
      const item = mapExpansionLessonToReviewItem(l);
      assert.equal(item.status, 'PENDING_ADMIN_REVIEW');
      assert.equal(item.publishedVersion, null);
      assert.equal(item.provenance.reviewer, null);
      assert.ok((item.content as any).practiceQuestions.length >= 10);
    }
  }
});

await runTest('5. Persistent expansion manifest covers all 9 grades and tracks missing KICD blockers honestly', () => {
  const manifestPath = path.join(ROOT, 'docs/content/expansion/content-expansion-manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'Manifest JSON must exist');
  const m = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  const grades = new Set(m.entries.map((e: any) => e.gradeId));
  for (let g = 1; g <= 9; g++) {
    assert.ok(grades.has(`grade-${g}`), `Manifest missing grade-${g}`);
  }
  assert.ok(m.summary.blockedMissingKicdSubStrands > 0, 'Must honestly record missing KICD blockers');
  assert.ok(m.summary.acquisitionQueueItemsTracked >= 200, 'Must link acquisition queue');
});

await runTest('6. LIVE STAGING (hmbpethyexejjvvizqpo): all expansion lessons ingested as PENDING_ADMIN_REVIEW with 0 learner leaks', async () => {
  const { url, serviceKey } = loadStagingEnv();
  assert.ok(url.includes('hmbpethyexejjvvizqpo') && !url.includes('gvddvgscydjzpqffwxrn'), 'Must target staging only');
  const client = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const batches = loadBatches();
  const expectedIds = batches.flatMap((b) => b.lessons.map((l) => l.id));

  const { data: rows, error } = await client
    .from('content_review_items')
    .select('id,grade_id,status,published_version')
    .in('id', expectedIds);
  assert.ifError(error);
  assert.equal((rows || []).length, expectedIds.length, `Expected all ${expectedIds.length} expansion lessons in staging`);
  for (const r of rows || []) {
    assert.equal(r.status, 'PENDING_ADMIN_REVIEW', `Lesson ${r.id} must remain PENDING_ADMIN_REVIEW`);
    assert.equal(r.published_version, null, `Lesson ${r.id} must not be published`);
  }

  const learnerRepo = new PostgresLearnerPublishedRepository(client);
  for (const g of ['grade-3', 'grade-4', 'grade-5', 'grade-6', 'grade-7']) {
    const pub = await learnerRepo.listPublishedItems('LESSON', g);
    assert.equal(pub.length, 0, `Expected 0 published lessons visible to learners in ${g}`);
  }
});

console.log(`\nResult: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
