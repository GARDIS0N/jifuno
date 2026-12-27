import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const REPORTS_DIR = path.resolve('reports/question-ingestion');

const REQUIRED_DELIVERABLES = [
  'source_inventory.json',
  'source_inventory.md',
  'database_schema_mapping.md',
  'curriculum_uuid_mapping.json',
  'question_validation_report.json',
  'duplicate_detection_report.json',
  'dry_run_report.json',
  'staging_ingestion_report.json',
  'rejected_questions.json',
  'held_back_open_ended_questions.json',
  'security_and_rls_report.md',
  'learner_api_integration_report.md',
  'e2e_test_report.md',
  'FINAL_QUESTION_INGESTION_SUMMARY.md',
];

test('Master Question Ingestion: all 14 required deliverables exist and are non-empty', () => {
  for (const filename of REQUIRED_DELIVERABLES) {
    const fullPath = path.join(REPORTS_DIR, filename);
    assert.ok(fs.existsSync(fullPath), `Missing deliverable: ${filename}`);
    const stat = fs.statSync(fullPath);
    assert.ok(stat.size > 0, `Deliverable is empty: ${filename}`);
  }
});

test('Master Question Ingestion: reconciliation totals match 870 exactly and target Staging only', () => {
  const dryRun = JSON.parse(fs.readFileSync(path.join(REPORTS_DIR, 'dry_run_report.json'), 'utf8'));
  const stagingReport = JSON.parse(fs.readFileSync(path.join(REPORTS_DIR, 'staging_ingestion_report.json'), 'utf8'));
  const heldBack = JSON.parse(fs.readFileSync(path.join(REPORTS_DIR, 'held_back_open_ended_questions.json'), 'utf8'));
  const rejected = JSON.parse(fs.readFileSync(path.join(REPORTS_DIR, 'rejected_questions.json'), 'utf8'));

  assert.equal(dryRun.staging_project_ref, 'hmbpethyexejjvvizqpo');
  assert.equal(stagingReport.environment.target_project_ref, 'hmbpethyexejjvvizqpo');
  assert.equal(stagingReport.environment.production_modified, false);
  assert.equal(stagingReport.environment.production_ingested_by_this_run, 0);

  assert.equal(dryRun.source_batches_discovered, 28);
  assert.equal(dryRun.questions_read, 870);
  assert.equal(dryRun.open_ended_held_back, 122);
  assert.equal(dryRun.duplicates_already_in_staging_or_source, 433);
  assert.equal(dryRun.curriculum_mapped_eligible_for_insert, 285);
  assert.equal(dryRun.rejected_unmapped_curriculum, 30);
  assert.equal(
    dryRun.open_ended_held_back +
      dryRun.duplicates_already_in_staging_or_source +
      dryRun.curriculum_mapped_eligible_for_insert +
      dryRun.rejected_unmapped_curriculum,
    870,
  );

  const heldBackItems = Array.isArray(heldBack) ? heldBack : heldBack.items ?? heldBack.questions ?? heldBack.held_back ?? [];
  const rejectedItems = Array.isArray(rejected) ? rejected : rejected.rejected ?? rejected.items ?? rejected.questions ?? [];
  assert.equal(heldBackItems.length, 122);
  assert.equal(rejectedItems.length, 30);
});

test('Master Question Ingestion: SQL chunks enforce DRAFT/UNVERIFIED/REVIEW, Staging target, and NUMBER_ENTRY convention', () => {
  let totalInserts = 0;
  let numberEntryCount = 0;

  for (let i = 1; i <= 19; i++) {
    const chunkName = `staging_import_chunk_${String(i).padStart(2, '0')}.sql`;
    const sql = fs.readFileSync(path.join(REPORTS_DIR, chunkName), 'utf8');

    assert.match(sql, /STAGING ONLY \(hmbpethyexejjvvizqpo\)/, `${chunkName} must target Staging`);
    assert.doesNotMatch(sql, /gvddvgscydjzpqffwxrn/, `${chunkName} must never reference Production`);
    assert.doesNotMatch(sql, /'PUBLISHED'/, `${chunkName} must never auto-publish`);
    assert.doesNotMatch(sql, /'VERIFIED'/, `${chunkName} must never auto-verify`);

    const inserts = sql.match(/INSERT INTO public\.questions/g) ?? [];
    totalInserts += inserts.length;

    const numberEntries = sql.match(/'NUMBER_ENTRY'/g) ?? [];
    numberEntryCount += numberEntries.length;
    if (numberEntries.length > 0) {
      assert.match(sql, /"numericAnswer":\{"value":/, `${chunkName} NUMBER_ENTRY must include metadata.numericAnswer`);
    }
  }

  assert.equal(totalInserts, 285);
  assert.equal(numberEntryCount, 12);
});
