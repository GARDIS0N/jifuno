import assert from 'node:assert/strict';
import {
  runCurriculumImportPipeline,
  StagedOutcomeRecord
} from '../src/services/curriculumImportPipeline.js';
import { CurriculumReviewQueue } from '../src/services/curriculumReviewQueue.js';

let passed = 0;
function check(label: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${label}`);
}

console.log('=== Phase 2: KICD Curriculum Import Pipeline & Review Queue Tests ===');

const SAMPLE_CSV = [
  'frameworkCode,gradeNumber,learningAreaCode,learningAreaName,strandCode,strandTitle,subStrandCode,subStrandTitle,outcomeCode,outcomeDescription,kicdCode,sourceReference,verificationStatus',
  'KICD_CBC_CBE,9,MATH,Mathematics,S1,Numbers,SS1.1,Integers,LO1,"Apply integer operations in real-life contexts",G9-M-1.1,"KICD Grade 9 Rationalised Design (sample test fixture, p.12)",VERIFIED',
  'KICD_CBC_CBE,9,MATH,Mathematics,S1,Numbers,SS1.2,Cubes,LO2,"Determine cubes and cube roots of numbers",G9-M-1.2,"",UNVERIFIED'
].join('\n');

check('CSV import defaults to dryRun=true, stages strictly as DRAFT, and forces missing citation to UNVERIFIED', () => {
  const res = runCurriculumImportPipeline({
    sourceFileName: 'fixture-g9-math.csv',
    rawContent: SAMPLE_CSV,
    format: 'csv',
    allowedGradeIds: ['grade-1', 'grade-9', 'grade-10']
  });

  assert.equal(res.dryRun, true);
  assert.equal(res.valid, true);
  assert.equal(res.stagedRecords.length, 2);
  assert.ok(res.stagedRecords.every(r => r.contentStatus === 'DRAFT'), 'Imported items must always land as DRAFT');
  assert.equal(res.stagedRecords[0].verificationStatus, 'VERIFIED');
  assert.equal(res.stagedRecords[1].verificationStatus, 'UNVERIFIED');
  assert.equal(res.summary.addedCount, 2);
  assert.equal(res.summary.unverifiedCount, 1);
  assert.equal(res.summary.warningCount, 1);
  assert.ok(res.sourceChecksum.length === 64, 'SHA-256 checksum must be generated');
});

check('Pipeline accepts Grade 10+ (no hardcoded max grade) and rejects invalid grade < 1, duplicates, and missing parents', () => {
  const badJson = JSON.stringify([
    {
      frameworkCode: 'KICD_CBC_CBE',
      gradeNumber: 10,
      learningAreaCode: 'MATH',
      learningAreaName: 'Mathematics',
      strandCode: 'S1',
      strandTitle: 'Numbers',
      subStrandCode: 'SS1',
      subStrandTitle: 'Sets',
      outcomeCode: 'LO1',
      outcomeDescription: 'Test future grade 10 support',
      sourceReference: 'Fixture ref'
    },
    {
      frameworkCode: 'KICD_CBC_CBE',
      gradeNumber: 10,
      learningAreaCode: 'MATH',
      learningAreaName: 'Mathematics',
      strandCode: 'S1',
      strandTitle: 'Numbers',
      subStrandCode: 'SS1',
      subStrandTitle: 'Sets',
      outcomeCode: 'LO1',
      outcomeDescription: 'Duplicate outcome in same batch',
      sourceReference: 'Fixture ref'
    },
    {
      frameworkCode: 'KICD_CBC_CBE',
      gradeNumber: 0,
      learningAreaCode: 'MATH',
      learningAreaName: 'Mathematics',
      strandCode: 'S1',
      strandTitle: 'Numbers',
      subStrandCode: 'SS1',
      subStrandTitle: 'Sets',
      outcomeCode: 'LO2',
      outcomeDescription: 'Invalid grade zero'
    },
    {
      frameworkCode: 'KICD_CBC_CBE',
      gradeNumber: 9,
      learningAreaCode: '',
      learningAreaName: 'Orphan Strand',
      strandCode: 'S1',
      strandTitle: 'Numbers',
      subStrandCode: 'SS1',
      subStrandTitle: 'Sub',
      outcomeCode: 'LO3',
      outcomeDescription: 'Missing parent learningAreaCode'
    }
  ]);

  const res = runCurriculumImportPipeline({
    sourceFileName: 'bad-batch.json',
    rawContent: badJson,
    format: 'json'
  });

  assert.equal(res.valid, false);
  assert.equal(res.stagedRecords.length, 1, 'Valid Grade 10 row should stage without max-grade block');
  assert.equal(res.stagedRecords[0].gradeId, 'grade-10');
  assert.ok(res.issues.some(i => i.code === 'DUPLICATE_IN_BATCH'));
  assert.ok(res.issues.some(i => i.code === 'INVALID_GRADE'));
  assert.ok(res.issues.some(i => i.code === 'MISSING_PARENT'));
});

check('Reconciliation diff accurately detects added, changed, unchanged, and removed outcomes', () => {
  const existing: StagedOutcomeRecord[] = [
    {
      id: 'lo-g9-math-s1-ss1-1-lo1',
      gradeId: 'grade-9',
      gradeNumber: 9,
      learningAreaCode: 'MATH',
      learningAreaName: 'Mathematics',
      strandCode: 'S1',
      strandTitle: 'Numbers',
      subStrandCode: 'SS1.1',
      subStrandTitle: 'Integers',
      outcomeCode: 'LO1',
      outcomeDescription: 'Old wording for integer operations',
      sourceReference: 'Old KICD ref',
      verificationStatus: 'VERIFIED',
      contentStatus: 'DRAFT'
    },
    {
      id: 'lo-g9-math-s9-ss9-lo9',
      gradeId: 'grade-9',
      gradeNumber: 9,
      learningAreaCode: 'MATH',
      learningAreaName: 'Mathematics',
      strandCode: 'S9',
      strandTitle: 'Removed Strand',
      subStrandCode: 'SS9',
      subStrandTitle: 'Removed Sub',
      outcomeCode: 'LO9',
      outcomeDescription: 'Removed outcome',
      sourceReference: 'Old KICD ref',
      verificationStatus: 'VERIFIED',
      contentStatus: 'DRAFT'
    }
  ];

  const res = runCurriculumImportPipeline({
    sourceFileName: 'reconcile.csv',
    rawContent: SAMPLE_CSV,
    format: 'csv',
    existingRecords: existing
  });

  assert.equal(res.summary.changedCount, 1);
  assert.equal(res.summary.addedCount, 1);
  assert.equal(res.summary.removedCount, 1);
});

check('CurriculumReviewQueue blocks unverified publish and records full human audit trail', () => {
  const importRes = runCurriculumImportPipeline({
    sourceFileName: 'fixture-g9-math.csv',
    rawContent: SAMPLE_CSV,
    format: 'csv'
  });

  const queue = new CurriculumReviewQueue();
  queue.stageBatch(importRes.stagedRecords, 'admin-1');

  // Publishing blocked because 1 item is UNVERIFIED
  const blocked = queue.publishLearningArea({
    gradeId: 'grade-9',
    learningAreaCode: 'MATH',
    actorId: 'admin-1',
    approvalPhrase: 'APPROVED: publish grade-9 MATH'
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.blockedIds.length, 1);

  // Request changes & then verify with citation
  const unverifiedId = blocked.blockedIds[0];
  assert.equal(queue.requestChanges(unverifiedId, 'admin-1', 'Add KICD page citation').ok, true);
  assert.equal(queue.approveItem(unverifiedId, 'admin-1', '').ok, false, 'Empty citation must fail approval');
  assert.equal(
    queue.approveItem(unverifiedId, 'admin-1', 'KICD Grade 9 Rationalised Design (p.14)').ok,
    true
  );

  // Wrong approval phrase still blocked
  const wrongPhrase = queue.publishLearningArea({
    gradeId: 'grade-9',
    learningAreaCode: 'MATH',
    actorId: 'admin-1',
    approvalPhrase: 'publish it'
  });
  assert.equal(wrongPhrase.ok, false);

  // Exact approval phrase publishes verified items and appends audit trail
  const published = queue.publishLearningArea({
    gradeId: 'grade-9',
    learningAreaCode: 'MATH',
    actorId: 'admin-1',
    approvalPhrase: 'APPROVED: publish grade-9 MATH'
  });
  assert.equal(published.ok, true);
  assert.equal(published.publishedCount, 1);
  assert.ok(queue.getAuditLog().some(a => a.action === 'PUBLISHED'));
});

console.log(`ALL ${passed} PHASE 2 IMPORT & REVIEW QUEUE CHECKS PASSED.`);
