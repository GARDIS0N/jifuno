/**
 * Phase H.1.2: End-to-End Browser-Reader Verified Grade 7 Mathematics Pilot Test.
 *
 * Verifies:
 *  1. Browser-reader extraction JSON passes provenance validation (accessMethod=BROWSER_READER,
 *     sha256=null, ISBN=978-9914-43-932-8, commercialReuseStatus=UNCONFIRMED).
 *  2. Original pilot lesson enters ContentReviewService strictly as PENDING_ADMIN_REVIEW
 *     (never auto-approved or auto-published).
 *  3. LearnerPublishedContentService blocks delivery of the unapproved Grade 7 Math draft (0 rows).
 *  4. Admin approval + publish-separation (403) + authorized super_admin publication unlocks learner delivery.
 */

import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { ContentReviewService } from '../server/contentReviewService.js';
import { LearnerPublishedContentService } from '../server/learnerPublishedContentService.js';
import { ContentReviewActor } from '../src/types/contentReview.js';

async function main() {
  console.log('\n=== Phase H.1.2: Grade 7 Mathematics Browser-Reader Pilot Governance Tests ===');

  const extractionPath = path.resolve(
    process.cwd(),
    'docs/curriculum/kicd/grade-7/extracted/math-regular-browser-reader.json'
  );
  const pilotPath = path.resolve(
    process.cwd(),
    'docs/content/pilots/grade-7-math-whole-numbers-pilot-draft.json'
  );

  const extraction = JSON.parse(fs.readFileSync(extractionPath, 'utf-8'));
  const pilot = JSON.parse(fs.readFileSync(pilotPath, 'utf-8'));

  // 1. Provenance & copyright integrity checks
  assert.equal(extraction.provenance.accessMethod, 'BROWSER_READER');
  assert.equal(extraction.provenance.sha256, null, 'Must never fabricate PDF checksum for BROWSER_READER');
  assert.equal(extraction.provenance.isbn, '978-9914-43-932-8');
  assert.equal(extraction.provenance.commercialReuseStatus, 'UNCONFIRMED');
  assert.ok(extraction.provenance.pagesInspected.length >= 10);
  console.log('  PASS  1. Browser-reader extraction provenance verified (ISBN 978-9914-43-932-8, sha256=null, reuse=UNCONFIRMED)');

  // 2. Submit original pilot lesson into isolated ContentReviewService strictly as PENDING_ADMIN_REVIEW
  const reviewService = new ContentReviewService({ autoSeedFromDisk: false });
  const learnerService = new LearnerPublishedContentService(reviewService);

  const contentAdmin: ContentReviewActor = {
    adminId: 'admin-reviewer-1',
    adminName: 'Content Reviewer',
    role: 'content_admin',
    canPublishContent: false
  };
  const superAdmin: ContentReviewActor = {
    adminId: 'admin-publisher-1',
    adminName: 'Super Admin Publisher',
    role: 'super_admin',
    canPublishContent: true
  };

  const now = new Date().toISOString();
  const submitted = reviewService.registerIngestedItem(
    {
      id: pilot.id,
      itemType: 'LESSON',
      gradeId: pilot.gradeId,
      learningArea: pilot.learningArea,
      strand: pilot.strand,
      subStrand: pilot.subStrand,
      topicId: pilot.topicId,
      topicTitle: pilot.topicTitle,
      scopeStatus: 'CROSS_REFERENCED_SCOPE',
      scopeSourceUrls: pilot.scopeSourceUrls,
      difficulty: 'CORE',
      status: 'DRAFT',
      currentVersion: 1,
      publishedVersion: null,
      publishedVersionId: null,
      publishedContentHash: null,
      content: pilot.lesson,
      qualityChecks: {
        checks_passed: true,
        duplicate_ok: true,
        similarity_ok: true,
        similarity_score: 0.04,
        similarity_sources_compared: ['KICD-G7-MATH-2024-REV-ISBN-978-9914-43-932-8'],
        similarity_note: '100% original Jifuno instructional content aligned to verified KICD scope.',
        kenyan_context_ok: true,
        scope_status: 'CROSS_REFERENCED_SCOPE',
        failure_reasons: []
      },
      provenance: {
        source_ids: pilot.provenance.source_ids,
        scope_use_only: true,
        licence: 'JIFUNO-ORIGINAL',
        author_type: 'ai_generated',
        generation_date: now,
        model: pilot.provenance.model,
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
  assert.equal(submitted.provenance.reviewer, null);
  console.log('  PASS  2. Original Grade 7 Math pilot submitted to Admin Review as PENDING_ADMIN_REVIEW');

  // 3. Unapproved draft MUST NOT be delivered to learners
  const beforePublish = learnerService.listPublishedLessons({ gradeId: 'grade-7' });
  assert.equal(beforePublish.length, 0);
  assert.equal(learnerService.getPublishedLessonById(pilot.id), null);
  console.log('  PASS  3. Unapproved Grade 7 Math pilot is strictly blocked from learner delivery (0 rows)');

  // 4. Non-publisher content_admin approves, cannot publish; authorized super_admin publishes -> learner receives it
  const approveRes = reviewService.approveItem(pilot.id, contentAdmin, 'Verified against KICD G7 Math pp. 1-2.');
  assert.equal(approveRes.ok, true);
  assert.equal(learnerService.listPublishedLessons({ gradeId: 'grade-7' }).length, 0, 'APPROVED-unpublished must still be hidden');

  const blockedPub = reviewService.publishItem(pilot.id, contentAdmin);
  assert.equal(blockedPub.ok, false);
  assert.equal(blockedPub.statusCode, 403);

  const pubRes = reviewService.publishItem(pilot.id, superAdmin);
  assert.equal(pubRes.ok, true);

  const afterPublish = learnerService.listPublishedLessons({ gradeId: 'grade-7' });
  assert.equal(afterPublish.length, 1);
  assert.equal(afterPublish[0].id, pilot.id);
  console.log('  PASS  4. Admin approval -> publish-separation (403) -> super_admin publish -> learner delivery verified');

  console.log('\nResult: 4 passed, 0 failed');
}

main().catch(err => {
  console.error('PHASE H.1.2 PILOT TEST FAILED:', err);
  process.exit(1);
});
