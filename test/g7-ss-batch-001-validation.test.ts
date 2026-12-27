import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { runIndependentValidationG7SocialStudies } from '../scripts/validate_g7_ss_batch_001.js';

test('G7 Social Studies Batch 001 independent validation passes 3 lessons, quarantines 15 mapping-blocked questions, and emits all 5 required files', () => {
  const rawDir = path.resolve(process.cwd(), 'content/batches/JIF-G7-SS-PERSONAL-DEV-BATCH-001/raw');
  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'jifuno-g7ss-val-'));

  const report = runIndependentValidationG7SocialStudies(rawDir, tmpOut);

  assert.equal(report.batchId, 'JIF-G7-SS-PERSONAL-DEV-BATCH-001');
  assert.equal(report.totals.lessonsTotal, 3);
  assert.equal(report.totals.lessonsEligibleForStaging, 3);
  assert.equal(report.totals.questionsTotal, 15);
  assert.equal(report.totals.questionsPedagogicallyValid, 15);
  assert.equal(report.totals.questionsBlockedByMissingCurriculumMapping, 15);
  assert.equal(report.totals.practicalResourcesValid, 1);
  assert.equal(report.totals.visualBriefsValid, 3);
  assert.equal(report.totals.errorsCount, 0);

  for (const fname of [
    'batch_001_independent_validation_report.json',
    'batch_001_independent_validation_report.md',
    'batch_001_passed_records.json',
    'batch_001_failed_records.json',
    'batch_001_correction_log.json'
  ]) {
    assert.ok(fs.existsSync(path.join(tmpOut, fname)), `Missing required output file: ${fname}`);
  }

  // Ensure no fabricated sub_strand_id was invented for lessons
  const passed = JSON.parse(fs.readFileSync(path.join(tmpOut, 'batch_001_passed_records.json'), 'utf8'));
  for (const l of passed.lessons) {
    assert.equal(l.sub_strand_id, null);
    assert.equal(l.content_status, 'DRAFT');
    assert.equal(l.verification_status, 'UNVERIFIED');
  }

  fs.rmSync(tmpOut, { recursive: true, force: true });
});
