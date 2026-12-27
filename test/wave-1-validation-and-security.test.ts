import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { validateAllV2Batches } from '../scripts/content-validation/validate_v2_batches.js';
import { buildWave1StagingImportPlan, ALLOWED_STAGING_PROJECT_REF } from '../scripts/content-validation/staging_import_pipeline.js';

test('Reusable v2 validator validates all 5 v2 batches (15 lessons, 75 questions) with 0 content errors and 0 duplicates', () => {
  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'jifuno-wave1-val-'));
  const results = validateAllV2Batches(path.resolve(process.cwd(), 'content/batches'), tmpOut);

  assert.equal(results.length, 5);
  const totalLessons = results.reduce((acc, r) => acc + r.totals.lessonsTotal, 0);
  const totalQuestions = results.reduce((acc, r) => acc + r.totals.questionsTotal, 0);
  const totalPedValid = results.reduce((acc, r) => acc + r.totals.questionsPedagogicallyValid, 0);
  const totalErrors = results.reduce((acc, r) => acc + r.totals.errors, 0);
  const totalEligibleQ = results.reduce((acc, r) => acc + r.totals.questionsEligibleForStaging, 0);
  const totalBlockedQ = results.reduce((acc, r) => acc + r.totals.questionsBlockedMapping, 0);

  assert.equal(totalLessons, 15);
  assert.equal(totalQuestions, 75);
  assert.equal(totalPedValid, 75);
  assert.equal(totalErrors, 0);
  assert.equal(totalEligibleQ, 15);
  assert.equal(totalBlockedQ, 60);

  fs.rmSync(tmpOut, { recursive: true, force: true });
});

test('Staging import pipeline strictly rejects Production project ref and defaults to dry-run', () => {
  assert.throws(
    () => buildWave1StagingImportPlan({ targetProjectRef: 'gvddvgscydjzpqffwxrn', apply: false }),
    /SAFETY ABORT/
  );

  const tmpVal = fs.mkdtempSync(path.join(os.tmpdir(), 'jifuno-wave1-dry-'));
  const summary = buildWave1StagingImportPlan({
    targetProjectRef: ALLOWED_STAGING_PROJECT_REF,
    apply: false,
    validationOutDir: tmpVal
  });
  assert.equal(summary.mode, 'DRY_RUN');
  assert.equal(summary.targetProjectRef, 'hmbpethyexejjvvizqpo');
  assert.equal(summary.totalEligibleLessons, 15);
  assert.equal(summary.totalEligibleQuestions, 15);
  assert.equal(summary.totalBlockedQuestions, 60);
  assert.equal(summary.sqlOutputPath, undefined);

  fs.rmSync(tmpVal, { recursive: true, force: true });
});
