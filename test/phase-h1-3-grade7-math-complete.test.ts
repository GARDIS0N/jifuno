/**
 * Phase H.1.3: Complete Grade 7 Mathematics Curriculum Completeness,
 * Duplicate Detection & Admin Review Governance Verification Test Suite.
 */

import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { ContentReviewService } from '../server/contentReviewService.js';
import { LearnerPublishedContentService } from '../server/learnerPublishedContentService.js';
import { ContentReviewActor } from '../src/types/contentReview.js';

async function main() {
  console.log('\n=== Phase H.1.3: Complete Grade 7 Mathematics Completeness & Governance Tests ===');

  const irPath = path.resolve(process.cwd(), 'docs/curriculum/kicd/grade-7/extracted/math-regular-browser-reader.json');
  const covPath = path.resolve(process.cwd(), 'docs/curriculum/kicd/grade-7/extracted/math-regular-coverage-report.json');
  const draftsPath = path.resolve(process.cwd(), 'docs/content/pilots/grade-7-math-all-substrands-drafts.json');

  const ir = JSON.parse(fs.readFileSync(irPath, 'utf-8'));
  const cov = JSON.parse(fs.readFileSync(covPath, 'utf-8'));
  const bundle = JSON.parse(fs.readFileSync(draftsPath, 'utf-8'));

  // 1. Provenance & Completeness against p. xii Table of Contents
  assert.equal(ir.provenance.accessMethod, 'BROWSER_READER');
  assert.equal(ir.provenance.sha256, null);
  assert.equal(ir.provenance.isbn, '978-9914-43-932-8');
  assert.equal(ir.provenance.commercialReuseStatus, 'UNCONFIRMED');
  assert.equal(ir.provenance.extractionCompleteness, 'COMPLETE_ALL_STRANDS');
  assert.equal(ir.strands.length, 5);
  assert.equal(cov.summary.expectedStrands, 5);
  assert.equal(cov.summary.extractedStrands, 5);
  assert.equal(cov.summary.expectedSubStrands, 18);
  assert.equal(cov.summary.extractedSubStrands, 18);
  assert.equal(cov.summary.expectedOutcomes, cov.summary.extractedOutcomes);
  assert.equal(cov.summary.expectedOutcomes, 115);
  assert.equal(cov.summary.completenessPercent, 100);
  console.log('  PASS  1. Complete Grade 7 Math IR & coverage report verified (5 strands, 18 sub-strands, 115 outcomes, 100%)');

  // 2. Duplicate detection & quality checks across all 18 lessons and 54 questions
  assert.equal(bundle.totalLessons, 18);
  assert.equal(bundle.totalQuestions, 54);
  const lessonIds = new Set<string>();
  const questionIds = new Set<string>();
  const prompts = new Set<string>();

  for (const d of bundle.drafts) {
    assert.equal(d.status, 'PENDING_ADMIN_REVIEW');
    assert.equal(d.provenance.reviewer, null);
    assert.equal(d.provenance.licence, 'JIFUNO-ORIGINAL');
    assert.equal(d.provenance.scope_use_only, true);
    assert.ok(!lessonIds.has(d.id), `Duplicate lesson id: ${d.id}`);
    lessonIds.add(d.id);

    assert.ok(d.lesson.workedExamples.length >= 1);
    assert.ok(d.lesson.interactiveActivities.length >= 1);
    assert.ok(d.lesson.outcomeMappings.length >= 3);
    assert.equal(d.lesson.practiceQuestions.length, 3);

    for (const q of d.lesson.practiceQuestions) {
      assert.ok(!questionIds.has(q.id), `Duplicate question id: ${q.id}`);
      questionIds.add(q.id);
      const normPrompt = q.prompt.trim().toLowerCase();
      assert.ok(!prompts.has(normPrompt), `Duplicate question prompt: ${q.prompt}`);
      prompts.add(normPrompt);
      assert.ok(q.options.includes(q.correctAnswer), `correctAnswer not in options for ${q.id}`);
      assert.ok(q.explanation.length > 10);
    }
  }
  console.log('  PASS  2. All 18 lessons & 54 questions passed duplicate detection and answer-key validation');

  // 3. Admin Review Workflow submission & strict learner gate
  const reviewService = new ContentReviewService({ autoSeedFromDisk: false });
  const learnerService = new LearnerPublishedContentService(reviewService);

  const contentAdmin: ContentReviewActor = {
    adminId: 'admin-reviewer-h13',
    adminName: 'Content Reviewer',
    role: 'content_admin',
    canPublishContent: false
  };
  const superAdmin: ContentReviewActor = {
    adminId: 'admin-publisher-h13',
    adminName: 'Super Admin Publisher',
    role: 'super_admin',
    canPublishContent: true
  };

  const now = new Date().toISOString();
  for (const d of bundle.drafts) {
    const submitted = reviewService.registerIngestedItem(
      {
        id: d.id,
        itemType: 'LESSON',
        gradeId: d.gradeId,
        learningArea: d.learningArea,
        strand: d.strand,
        subStrand: d.subStrand,
        topicId: d.topicId,
        topicTitle: d.topicTitle,
        scopeStatus: 'CROSS_REFERENCED_SCOPE',
        scopeSourceUrls: d.scopeSourceUrls,
        difficulty: 'CORE',
        status: 'DRAFT',
        currentVersion: 1,
        publishedVersion: null,
        publishedVersionId: null,
        publishedContentHash: null,
        content: d.lesson,
        qualityChecks: {
          checks_passed: true,
          duplicate_ok: true,
          similarity_ok: true,
          similarity_score: 0.03,
          similarity_sources_compared: d.provenance.source_ids,
          similarity_note: '100% original Jifuno content.',
          kenyan_context_ok: true,
          scope_status: 'CROSS_REFERENCED_SCOPE',
          failure_reasons: []
        },
        provenance: {
          source_ids: d.provenance.source_ids,
          scope_use_only: true,
          licence: 'JIFUNO-ORIGINAL',
          author_type: 'ai_generated',
          generation_date: now,
          model: d.provenance.model,
          reviewer: null,
          status: 'DRAFT'
        },
        createdAt: now,
        updatedAt: now
      },
      superAdmin,
      true
    );
    assert.equal(submitted.status, 'PENDING_ADMIN_REVIEW');
  }

  // Zero automatic learner publication
  assert.equal(learnerService.listPublishedLessons({ gradeId: 'grade-7' }).length, 0);
  console.log('  PASS  3. All 18 drafts submitted as PENDING_ADMIN_REVIEW; 0 leaked to learners');

  // 4. Role separation, publish gate & audit trail verification
  const firstId = bundle.drafts[0].id;
  assert.equal(reviewService.approveItem(firstId, contentAdmin, 'Verified against KICD G7 Math').ok, true);
  assert.equal(learnerService.listPublishedLessons({ gradeId: 'grade-7' }).length, 0, 'APPROVED-unpublished must remain hidden');

  const blockedPub = reviewService.publishItem(firstId, contentAdmin);
  assert.equal(blockedPub.ok, false);
  assert.equal(blockedPub.statusCode, 403);

  assert.equal(reviewService.publishItem(firstId, superAdmin).ok, true);
  const visible = learnerService.listPublishedLessons({ gradeId: 'grade-7' });
  assert.equal(visible.length, 1);
  assert.equal(visible[0].id, firstId);

  const logs = reviewService.getAllAuditLogs(100).filter(l => l.contentItemId === firstId);
  assert.ok(logs.some(l => l.action === 'APPROVE') && logs.some(l => l.action === 'PUBLISH'));
  console.log('  PASS  4. Admin approval, publish separation (403), super_admin publish & audit trail verified');

  console.log('\nResult: 4 passed, 0 failed');
}

main().catch(err => {
  console.error('PHASE H.1.3 TEST FAILED:', err);
  process.exit(1);
});
