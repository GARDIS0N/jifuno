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
  'missing_curriculum_hierarchy_investigation.md',
  'remaining_30_ingestion_report.json',
  'admin_review_workflow_report.md',
  'staging_curriculum_seed_rollback.sql',
];

test('Master Question Ingestion: all 18 deliverables (including post-ingestion completion reports) exist and are non-empty', () => {
  for (const filename of REQUIRED_DELIVERABLES) {
    const fullPath = path.join(REPORTS_DIR, filename);
    assert.ok(fs.existsSync(fullPath), `Missing deliverable: ${filename}`);
    const stat = fs.statSync(fullPath);
    assert.ok(stat.size > 0, `Deliverable is empty: ${filename}`);
  }
});

test('Master Question Ingestion: final reconciliation accounts for all 870 questions with 0 quarantined and Staging-only target', () => {
  const dryRun = JSON.parse(fs.readFileSync(path.join(REPORTS_DIR, 'dry_run_report.json'), 'utf8'));
  const remainingReport = JSON.parse(fs.readFileSync(path.join(REPORTS_DIR, 'remaining_30_ingestion_report.json'), 'utf8'));
  const heldBack = JSON.parse(fs.readFileSync(path.join(REPORTS_DIR, 'held_back_open_ended_questions.json'), 'utf8'));
  const rejected = JSON.parse(fs.readFileSync(path.join(REPORTS_DIR, 'rejected_questions.json'), 'utf8'));

  assert.equal(dryRun.staging_project_ref, 'hmbpethyexejjvvizqpo');
  assert.equal(remainingReport.environment.target_project_ref, 'hmbpethyexejjvvizqpo');
  assert.equal(remainingReport.environment.production_modified, false);
  assert.equal(remainingReport.environment.production_ingested_by_master_pipeline, 0);
  assert.equal(remainingReport.environment.production_seeded_sub_strands, 0);

  // Latest dry-run after Pass 1 + curriculum seeding shows exactly 30 remaining, 0 rejected
  assert.equal(dryRun.source_batches_discovered, 28);
  assert.equal(dryRun.questions_read, 870);
  assert.equal(dryRun.open_ended_held_back, 122);
  assert.equal(dryRun.duplicates_already_in_staging_or_source, 718);
  assert.equal(dryRun.curriculum_mapped_eligible_for_insert, 30);
  assert.equal(dryRun.rejected_total, 0);
  assert.equal(
    dryRun.open_ended_held_back +
      dryRun.duplicates_already_in_staging_or_source +
      dryRun.curriculum_mapped_eligible_for_insert +
      dryRun.rejected_total,
    870,
  );

  // Final cumulative reconciliation: 122 held-back + 433 pre-existing + 315 newly imported = 870
  const fin = remainingReport.final_complete_reconciliation;
  assert.equal(fin.open_ended_held_back + fin.pre_existing_duplicates_before_master_run + fin.cumulative_newly_imported_v2, 870);
  assert.equal(fin.cumulative_newly_imported_v2, 315);
  assert.equal(fin.v2_total_accounted_in_staging, 330);
  assert.equal(fin.staging_questions_final, 5202);
  assert.equal(fin.quarantined_remaining, 0);
  assert.equal(fin.auto_published_or_verified, 0);

  const heldBackItems = Array.isArray(heldBack) ? heldBack : heldBack.items ?? heldBack.questions ?? heldBack.held_back ?? [];
  const rejectedItems = Array.isArray(rejected) ? rejected : rejected.rejected ?? rejected.items ?? rejected.questions ?? [];
  assert.equal(heldBackItems.length, 122);
  assert.equal(rejectedItems.length, 0);
});

test('Master Question Ingestion: all 21 SQL chunks (285 + 30 = 315) enforce DRAFT/UNVERIFIED/REVIEW and Staging-only target', () => {
  const chunkFiles = [
    ...Array.from({ length: 19 }, (_, idx) => `staging_import_chunk_${String(idx + 1).padStart(2, '0')}.sql`),
    'staging_import_remaining_chunk_01.sql',
    'staging_import_remaining_chunk_02.sql',
  ];

  let totalInserts = 0;
  let numberEntryCount = 0;

  for (const chunkName of chunkFiles) {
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

  assert.equal(totalInserts, 315);
  assert.equal(numberEntryCount, 12);
});

test('Post-Ingestion: Staging curriculum migration & Admin Content Review batch/language/hint support exist', () => {
  const migrationPath = path.resolve('supabase/migrations/20261227195500_staging_seed_g1_cre_and_g7_ss_personal_dev.sql');
  assert.ok(fs.existsSync(migrationPath), 'Staging curriculum migration file must exist');
  const migSql = fs.readFileSync(migrationPath, 'utf8');
  assert.match(migSql, /hmbpethyexejjvvizqpo/);
  assert.match(migSql, /substrand-cre-g1-creation-01/);
  assert.match(migSql, /substrand-social-g7-personal-development-01/);
  assert.doesNotMatch(migSql, /'PUBLISHED'/);

  const panelSrc = fs.readFileSync(path.resolve('src/components/admin/ContentReviewPanel.tsx'), 'utf8');
  assert.match(panelSrc, /Filter by batch/);
  assert.match(panelSrc, /Filter by language/);
  assert.match(panelSrc, /Learner Hint/);
});
