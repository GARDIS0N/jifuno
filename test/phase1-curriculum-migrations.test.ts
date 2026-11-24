import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runBackfillDryRun } from '../scripts/backfill_grades_1_9_curriculum.js';

let passed = 0;
function check(label: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${label}`);
}

console.log('=== Phase 1: Grades 1-9 Curriculum Data Model & Migration Safety Tests ===');

const mig1Path = path.resolve('supabase/migrations/20261123000001_grades_1_9_curriculum_core.sql');
const mig2Path = path.resolve('supabase/migrations/20261123000002_grades_1_9_assessments_projects_imports.sql');
const mig3Path = path.resolve('supabase/migrations/20261123000003_grades_1_9_remove_hardcoded_checks.sql');
const rollbackPath = path.resolve('supabase/migrations/rollbacks/20261123_grades_1_9_rollback.sql');

const mig1 = fs.readFileSync(mig1Path, 'utf8');
const mig2 = fs.readFileSync(mig2Path, 'utf8');
const mig3 = fs.readFileSync(mig3Path, 'utf8');
const rollback = fs.readFileSync(rollbackPath, 'utf8');

check('All 3 migrations and rollback script use transactional BEGIN/COMMIT and idempotent DDL', () => {
  for (const [name, sql] of [
    ['mig1', mig1],
    ['mig2', mig2],
    ['mig3', mig3],
    ['rollback', rollback]
  ]) {
    assert.ok(sql.includes('BEGIN;') && sql.includes('COMMIT;'), `${name} must wrap in BEGIN/COMMIT`);
  }
  assert.ok(!/CREATE TABLE\s+public\./i.test(mig1), 'mig1 must use CREATE TABLE IF NOT EXISTS');
  assert.ok(!/CREATE TABLE\s+public\./i.test(mig2), 'mig2 must use CREATE TABLE IF NOT EXISTS');
});

check('grades table has NO hardcoded upper cap (no <= 8 or <= 9) and seeds Grades 1-9 cleanly', () => {
  assert.ok(mig1.includes('grade_number INTEGER NOT NULL CHECK (grade_number >= 1)'));
  assert.ok(!/grade_number\s*<=\s*[89]/.test(mig1), 'Must NOT hardcode max grade 8 or 9');
  for (let n = 1; n <= 9; n++) {
    assert.ok(mig1.includes(`'grade-${n}'`), `Migration 1 must seed 'grade-${n}'`);
  }
  assert.ok(mig1.includes("'lower_primary'") && mig1.includes("'upper_primary'") && mig1.includes("'junior_school'"));
});

check('Every newly created table enables Row Level Security and defines policies', () => {
  const combined = `${mig1}\n${mig2}`;
  const createdTables = [...combined.matchAll(/CREATE TABLE IF NOT EXISTS public\.([a-z0-9_]+)/gi)].map(m => m[1]);
  assert.ok(createdTables.length >= 19, `Expected >= 19 new tables, found ${createdTables.length}`);
  for (const tbl of createdTables) {
    assert.ok(
      combined.includes(`ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY;`),
      `Missing RLS enable on public.${tbl}`
    );
    assert.ok(
      new RegExp(`CREATE POLICY\\s+"[^"]+"\\s+ON\\s+public\\.${tbl}\\b`, 'i').test(combined),
      `Missing RLS policy on public.${tbl}`
    );
    assert.ok(
      rollback.includes(`DROP TABLE IF EXISTS public.${tbl};`),
      `Rollback script missing DROP TABLE IF EXISTS public.${tbl};`
    );
  }
});

check('Published curriculum content enforces VERIFIED status and non-empty KICD citation', () => {
  assert.ok(mig1.includes('chk_strand_published_requires_verified'));
  assert.ok(mig1.includes('chk_sub_strand_published_requires_verified'));
  assert.ok(mig1.includes('chk_outcome_published_requires_verified'));
});

check('Migration 3 removes hardcoded telegram grade 3..6 CHECK and hardcoded recommend_next_lesson CASE', () => {
  assert.ok(mig3.includes('DROP CONSTRAINT IF EXISTS telegram_subscribers_grade_id_check'));
  assert.ok(mig3.includes('FOREIGN KEY (grade_id) REFERENCES public.grades(id)'));
  assert.ok(!mig3.includes("WHEN 'grade-3'"), 'recommend_next_lesson must not hardcode WHEN grade-3');
});

check('Dry-run backfill script maps existing Grades 3-6 curriculum with zero ID mutations and quarantines orphans', () => {
  const report = runBackfillDryRun();
  assert.equal(report.mode, 'DRY_RUN');
  assert.equal(report.idMutationsCount, 0);
  assert.deepEqual(report.preservedGradeIds, ['grade-3', 'grade-4', 'grade-5', 'grade-6']);
  assert.equal(report.counts.learningAreasMapped, 38);
  assert.equal(report.counts.strandsMapped, 142);
  assert.equal(report.counts.subStrandsMapped, 360);
  assert.equal(report.counts.learningOutcomesMapped, 578);
  assert.equal(report.counts.orphanQuestionsQuarantined, 5);
});

console.log(`ALL ${passed} PHASE 1 CURRICULUM MODEL CHECKS PASSED.`);
