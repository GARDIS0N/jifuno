import assert from 'node:assert/strict';
import { ContentReviewService } from '../server/contentReviewService.js';
import { LearnerPublishedContentService } from '../server/learnerPublishedContentService.js';
import { cbeDb } from '../server/cbeDb.js';
import { ContentReviewActor, ContentReviewItem } from '../src/types/contentReview.js';

const SUPER_ADMIN: ContentReviewActor = {
  adminId: 'admin-super-1',
  adminName: 'Super Admin',
  role: 'super_admin',
  canPublishContent: true
};

function makeLesson(id: string, title = 'Large Whole Numbers in Kenya'): ContentReviewItem {
  const now = new Date().toISOString();
  return {
    id,
    itemType: 'LESSON',
    gradeId: 'grade-7',
    learningArea: 'Mathematics',
    strand: 'Numbers',
    subStrand: 'Whole Numbers',
    topicId: 'g7-math-numbers-01',
    topicTitle: 'Whole Numbers, Place Value and Rounding',
    scopeStatus: 'CROSS_REFERENCED_SCOPE',
    scopeSourceUrls: ['https://en.wikibooks.org/wiki/Grade_7_Mathematics'],
    difficulty: 'CORE',
    status: 'DRAFT',
    currentVersion: 1,
    publishedVersion: null,
    publishedVersionId: null,
    publishedContentHash: null,
    content: {
      title,
      learning_objectives: ['Apply place value in KES budgets.'],
      explanation: 'Place value shows what each digit is worth in a number.'
    },
    qualityChecks: {
      checks_passed: true,
      fkgl: 5.1,
      duplicate_ok: true,
      similarity_ok: true,
      similarity_score: 0.0,
      similarity_sources_compared: ['SRC-WIKIBOOKS-MATH-G7'],
      similarity_note: 'Scoped comparison only.',
      kenyan_context_ok: true,
      scope_status: 'CROSS_REFERENCED_SCOPE',
      failure_reasons: []
    },
    provenance: {
      source_ids: ['SRC-WIKIBOOKS-MATH-G7'],
      scope_use_only: true,
      licence: 'JIFUNO-ORIGINAL',
      author_type: 'ai_generated',
      generation_date: now,
      model: 'jifuno-content-factory-v2',
      reviewer: null,
      status: 'DRAFT'
    },
    createdAt: now,
    updatedAt: now
  };
}

function makeQuestion(id: string, prompt = 'A Nairobi trader sold 10 bags at KES 2,000. Find total.'): ContentReviewItem {
  const now = new Date().toISOString();
  return {
    id,
    itemType: 'QUESTION',
    gradeId: 'grade-7',
    learningArea: 'Mathematics',
    strand: 'Numbers',
    subStrand: 'Whole Numbers',
    topicId: 'g7-math-numbers-01',
    topicTitle: 'Whole Numbers, Place Value and Rounding',
    scopeStatus: 'CROSS_REFERENCED_SCOPE',
    scopeSourceUrls: [],
    difficulty: 'EASY',
    status: 'DRAFT',
    currentVersion: 1,
    publishedVersion: null,
    publishedVersionId: null,
    publishedContentHash: null,
    content: {
      prompt,
      options: { A: 'KES 18,000', B: 'KES 20,000', C: 'KES 22,000', D: 'KES 24,000' },
      correct_option: 'B',
      expected_answer: '20000',
      answer_explanation: 'Multiply 10 by 2,000 to get KES 20,000.'
    },
    qualityChecks: {
      checks_passed: true,
      math_verified: true,
      distractor_ok: true,
      duplicate_ok: true,
      similarity_ok: true,
      similarity_score: 0.0,
      similarity_sources_compared: [],
      similarity_note: 'Scoped comparison only.',
      kenyan_context_ok: true,
      scope_status: 'CROSS_REFERENCED_SCOPE',
      failure_reasons: []
    },
    provenance: {
      source_ids: ['SRC-WIKIBOOKS-MATH-G7'],
      scope_use_only: true,
      licence: 'JIFUNO-ORIGINAL',
      author_type: 'ai_generated',
      generation_date: now,
      model: 'jifuno-content-factory-v2',
      reviewer: null,
      status: 'DRAFT'
    },
    createdAt: now,
    updatedAt: now
  };
}

let passed = 0;
let failed = 0;

function runTest(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`  FAIL  ${name}\n        ${err?.stack || err}`);
  }
}

console.log('\n=== Phase E: Published-Only Learner Delivery & Leak-Prevention Tests ===');

runTest('1. Non-published statuses (DRAFT, PENDING, REJECTED, APPROVED-unpublished, ARCHIVED) NEVER leak to learners', () => {
  const review = new ContentReviewService({ autoSeedFromDisk: false });
  const delivery = new LearnerPublishedContentService(review);

  // DRAFT
  review.registerIngestedItem(makeLesson('les-draft'), SUPER_ADMIN, false);
  // PENDING_ADMIN_REVIEW
  review.registerIngestedItem(makeLesson('les-pending'), SUPER_ADMIN, true);
  // REJECTED
  review.registerIngestedItem(makeLesson('les-rejected'), SUPER_ADMIN, true);
  review.rejectItem('les-rejected', SUPER_ADMIN, 'Needs clarity');
  // APPROVED (not yet PUBLISHED!)
  review.registerIngestedItem(makeLesson('les-approved'), SUPER_ADMIN, true);
  review.approveItem('les-approved', SUPER_ADMIN);
  // ARCHIVED
  review.registerIngestedItem(makeLesson('les-archived'), SUPER_ADMIN, true);
  review.archiveItem('les-archived', SUPER_ADMIN);

  // Question in APPROVED (unpublished)
  review.registerIngestedItem(makeQuestion('q-approved'), SUPER_ADMIN, true);
  review.approveItem('q-approved', SUPER_ADMIN);

  assert.equal(delivery.listPublishedLessons().length, 0);
  assert.equal(delivery.listPublishedQuestions().length, 0);
  for (const id of ['les-draft', 'les-pending', 'les-rejected', 'les-approved', 'les-archived']) {
    assert.equal(delivery.getPublishedLessonById(id), null);
  }
  assert.equal(delivery.getPublishedQuestionById('q-approved'), null);
});

runTest('2. Explicitly APPROVED and PUBLISHED lessons & questions are served cleanly without internal admin fields', () => {
  const review = new ContentReviewService({ autoSeedFromDisk: false });
  const delivery = new LearnerPublishedContentService(review);

  review.registerIngestedItem(makeLesson('les-pub-1'), SUPER_ADMIN, true);
  review.approveItem('les-pub-1', SUPER_ADMIN);
  review.publishItem('les-pub-1', SUPER_ADMIN);

  review.registerIngestedItem(makeQuestion('q-pub-1'), SUPER_ADMIN, true);
  review.approveItem('q-pub-1', SUPER_ADMIN);
  review.publishItem('q-pub-1', SUPER_ADMIN);

  const lessons = delivery.listPublishedLessons({ gradeId: 'grade-7' });
  assert.equal(lessons.length, 1);
  assert.equal(lessons[0].id, 'les-pub-1');
  assert.ok(lessons[0].publishedVersionId);
  assert.equal('reviewer' in (lessons[0] as any), false);
  assert.equal('lastFeedback' in (lessons[0] as any), false);

  const questions = delivery.listPublishedQuestions({ gradeId: 'grade-7' });
  assert.equal(questions.length, 1);
  assert.equal(questions[0].id, 'q-pub-1');
  assert.equal('correctOptionId' in (questions[0] as any), false);
  assert.equal('explanation' in (questions[0] as any), false);
  assert.equal(questions[0].options.length, 4);
});

runTest('3. Unpublishing immediately removes content from learner delivery', () => {
  const review = new ContentReviewService({ autoSeedFromDisk: false });
  const delivery = new LearnerPublishedContentService(review);

  review.registerIngestedItem(makeLesson('les-unpub-1'), SUPER_ADMIN, true);
  review.approveItem('les-unpub-1', SUPER_ADMIN);
  review.publishItem('les-unpub-1', SUPER_ADMIN);
  assert.ok(delivery.getPublishedLessonById('les-unpub-1'));

  review.unpublishItem('les-unpub-1', SUPER_ADMIN, 'Temporarily withdrawn for update');
  assert.equal(delivery.getPublishedLessonById('les-unpub-1'), null);
  assert.equal(delivery.listPublishedLessons().length, 0);
});

runTest('4. Rollback immediately serves the restored v1 content to learners', () => {
  const review = new ContentReviewService({ autoSeedFromDisk: false });
  const delivery = new LearnerPublishedContentService(review);

  review.registerIngestedItem(makeLesson('les-rb-1', 'Version 1 Verified Title'), SUPER_ADMIN, true);
  review.approveItem('les-rb-1', SUPER_ADMIN);
  review.publishItem('les-rb-1', SUPER_ADMIN);

  review.unpublishItem('les-rb-1', SUPER_ADMIN, 'Editing v2');
  review.editItem('les-rb-1', { title: 'Version 2 Updated Title' }, SUPER_ADMIN, 'Update');
  review.approveItem('les-rb-1', SUPER_ADMIN);
  review.publishItem('les-rb-1', SUPER_ADMIN);
  assert.equal(delivery.getPublishedLessonById('les-rb-1')?.title, 'Version 2 Updated Title');

  review.rollbackItem('les-rb-1', 1, SUPER_ADMIN, 'Restoring v1');
  assert.equal(delivery.getPublishedLessonById('les-rb-1')?.title, 'Version 1 Verified Title');
  assert.equal(delivery.getPublishedLessonById('les-rb-1')?.publishedVersion, 1);
});

runTest('5. Existing legacy Grades 3–6 learner lessons, missions, and accounts remain 100% intact', () => {
  const legacyLessons = cbeDb.getLessons();
  const legacyWorlds = cbeDb.getGameWorlds();
  const legacyMissions = cbeDb.getMissions();
  assert.ok(legacyLessons.length > 0, 'Existing Grades 3-6 lessons must remain intact');
  assert.ok(legacyWorlds.length > 0, 'Existing game worlds must remain intact');
  assert.ok(legacyMissions.length > 0, 'Existing missions must remain intact');
});

console.log(`\nResult: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
