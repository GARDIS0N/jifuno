import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { validateBatchDirectory } from '../scripts/validate_batch_content.js';
import { mapSupabaseLessonToLearnerDto } from '../server/apiRouter.js';

const BATCH_001_RAW_DIR = path.resolve(
  process.cwd(),
  'content/batches/JIF-G7-ISCI-INVESTIGATION-BATCH-001/raw'
);

test('Batch 001 deterministic validator passes all 3 lessons and 15 questions with full audit log', () => {
  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'jifuno-b001-val-'));
  const result = validateBatchDirectory(BATCH_001_RAW_DIR, tmpOut);

  assert.equal(result.batchId, 'JIF-G7-ISCI-INVESTIGATION-BATCH-001');
  assert.equal(result.summary.totalLessons, 3);
  assert.equal(result.summary.passedLessons, 3);
  assert.equal(result.summary.failedLessons, 0);
  assert.equal(result.summary.totalQuestions, 15);
  assert.equal(result.summary.passedQuestions, 15);
  assert.equal(result.summary.failedQuestions, 0);
  assert.equal(result.summary.errorCount, 0);
  assert.equal(result.summary.status, 'READY_FOR_STAGING');
  assert.equal(result.corrections.length, 37);

  // Every normalized lesson and question must remain strictly DRAFT + UNVERIFIED
  for (const lesson of result.passed.lessons) {
    assert.equal(lesson.content_status, 'DRAFT');
    assert.equal(lesson.verification_status, 'UNVERIFIED');
    assert.equal(lesson.sub_strand_id, 'substrand-int-sci-g7-scientific-investigation-01');
  }
  for (const q of result.passed.questions) {
    assert.equal(q.content_status, 'DRAFT');
    assert.equal(q.verification_status, 'UNVERIFIED');
    assert.equal(q.review_status, 'REVIEW');
    assert.equal(q.sub_strand_id, 'substrand-int-sci-g7-scientific-investigation-01');
  }

  // Verify MATCHING camelCase pairs and ORDERING options + correct_order_ids
  const matchingQ = result.passed.questions.find(q => q.id === 'JIF-G7-ISCI-Q14');
  assert.ok(matchingQ);
  const pairs = matchingQ.matching_pairs as Array<Record<string, string>>;
  assert.equal(pairs.length, 4);
  assert.ok(pairs.every(p => p.leftText.length > 0 && p.rightText.length > 0));

  const orderingQ = result.passed.questions.find(q => q.id === 'JIF-G7-ISCI-Q15');
  assert.ok(orderingQ);
  assert.deepEqual(orderingQ.correct_order_ids, ['step_1', 'step_2', 'step_3', 'step_4']);
  assert.equal((orderingQ.options as Array<unknown>).length, 4);

  // Verify all 4 required validation artifacts were emitted
  for (const fname of [
    'batch_001_validation_report.json',
    'batch_001_validation_report.md',
    'batch_001_passed.json',
    'batch_001_failed.json'
  ]) {
    assert.ok(fs.existsSync(path.join(tmpOut, fname)), `Expected ${fname} to exist`);
  }

  fs.rmSync(tmpOut, { recursive: true, force: true });
});

test('mapSupabaseLessonToLearnerDto preserves rich Batch 001 lesson structure and governanceOrigin', () => {
  const passed = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'content/batches/JIF-G7-ISCI-INVESTIGATION-BATCH-001/validated/batch_001_passed.json'),
      'utf8'
    )
  );
  const dto = mapSupabaseLessonToLearnerDto({
    ...passed.lessons[0],
    updated_at: '2026-12-27T12:00:00Z'
  });

  assert.equal(dto.id, 'JIF-G7-ISCI-1.1-L01');
  assert.equal(dto.gradeId, 'grade-7');
  assert.equal(dto.learningArea, 'Integrated Science');
  assert.equal(dto.governanceOrigin, 'SUPABASE_VERIFIED_PUBLISHED');
  assert.ok(dto.mainExplanation.length > 500);
  assert.equal(dto.examples.length, 2);
  assert.equal(dto.guidedLearningActivities.length, 2);
  assert.equal(dto.learningObjectives.length, 3);
});

test('server/apiRouter.ts /curriculum/lessons and /curriculum/lesson/:id enforce PUBLISHED + VERIFIED filter on Supabase lessons', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'server/apiRouter.ts'), 'utf8');
  const lessonsRouteIdx = src.indexOf("apiRouter.get('/curriculum/lessons'");
  const lessonDetailIdx = src.indexOf("apiRouter.get('/curriculum/lesson/:id'");
  assert.ok(lessonsRouteIdx > -1);
  assert.ok(lessonDetailIdx > lessonsRouteIdx);

  const listBlock = src.slice(lessonsRouteIdx, lessonDetailIdx);
  const detailBlock = src.slice(lessonDetailIdx, lessonDetailIdx + 1400);

  assert.ok(listBlock.includes(".from('lessons')"));
  assert.ok(listBlock.includes(".eq('content_status', 'PUBLISHED')"));
  assert.ok(listBlock.includes(".eq('verification_status', 'VERIFIED')"));

  assert.ok(detailBlock.includes(".from('lessons')"));
  assert.ok(detailBlock.includes(".eq('content_status', 'PUBLISHED')"));
  assert.ok(detailBlock.includes(".eq('verification_status', 'VERIFIED')"));
});
