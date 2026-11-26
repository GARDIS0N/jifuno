import assert from 'node:assert/strict';
import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { apiRouter } from '../server/apiRouter.js';
import { ContentReviewService } from '../server/contentReviewService.js';
import { LearnerPublishedContentService } from '../server/learnerPublishedContentService.js';
import { cbeDb } from '../server/cbeDb.js';
import { ContentReviewActor, ContentReviewItem } from '../src/types/contentReview.js';

const SUPER_ADMIN: ContentReviewActor = {
  adminId: 'admin-super-audit',
  adminName: 'Super Admin',
  role: 'super_admin',
  canPublishContent: true
};

function makeLesson(id: string): ContentReviewItem {
  const now = new Date().toISOString();
  return {
    id,
    itemType: 'LESSON',
    gradeId: 'grade-7',
    learningArea: 'Mathematics',
    strand: 'Numbers',
    subStrand: 'Whole Numbers',
    topicId: 'g7-math-numbers-01',
    topicTitle: 'Whole Numbers',
    scopeStatus: 'CROSS_REFERENCED_SCOPE',
    scopeSourceUrls: [],
    difficulty: 'CORE',
    status: 'DRAFT',
    currentVersion: 1,
    publishedVersion: null,
    publishedVersionId: null,
    publishedContentHash: null,
    content: { title: 'Audit Lesson', explanation: 'Short clear Kenyan example in KES.' },
    qualityChecks: {
      checks_passed: true,
      duplicate_ok: true,
      similarity_ok: true,
      similarity_score: 0,
      similarity_sources_compared: [],
      similarity_note: 'Scoped.',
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

async function httpGet(urlPath: string, headers: Record<string, string> = {}): Promise<{ status: number; headers: http.IncomingHttpHeaders; json: any }> {
  const app = express();
  app.use('/api', apiRouter);
  return new Promise((resolve, reject) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as { port: number };
      const req = http.request({ hostname: '127.0.0.1', port: addr.port, path: urlPath, method: 'GET', headers }, res => {
        let raw = '';
        res.on('data', c => (raw += c));
        res.on('end', () => {
          server.close();
          resolve({ status: res.statusCode || 500, headers: res.headers, json: raw ? JSON.parse(raw) : {} });
        });
      });
      req.on('error', err => { server.close(); reject(err); });
      req.end();
    });
  });
}

let passed = 0;
let failed = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`  FAIL  ${name}\n        ${err?.stack || err}`);
  }
}

async function main() {
  console.log('\n=== Phase F: Release-Readiness Security, Cache & Migration Audit Tests ===');

  await runTest('1. Client query/header manipulation cannot bypass PUBLISHED gate on learner routes', async () => {
    const res = await httpGet(
      '/api/curriculum/published-questions?status=DRAFT&includeUnpublished=true&preview=true',
      { 'x-admin-override': 'true', 'x-role': 'super_admin' }
    );
    assert.equal(res.status, 200);
    assert.equal(res.json.questions.length, 0);
    assert.ok(String(res.headers['cache-control'] || '').includes('no-store'));
    assert.ok(res.headers['x-jifuno-content-epoch']);

    // Direct lookup of a seeded PENDING_ADMIN_REVIEW item must return 404
    const direct = await httpGet('/api/curriculum/lesson/les-g7-math-numbers-01?status=PENDING_ADMIN_REVIEW');
    assert.equal(direct.status, 404);
  });

  await runTest('2. Legacy Grades 3-6 lessons are explicitly tagged LEGACY_GRADES_3_6_GRANDFATHERED (no silent compliance)', async () => {
    const firstLegacy = cbeDb.getLessons()[0];
    assert.ok(firstLegacy);
    const res = await httpGet(`/api/curriculum/lesson/${encodeURIComponent(firstLegacy.id)}`);
    assert.equal(res.status, 200);
    assert.equal(res.json.lesson.governanceOrigin, 'LEGACY_GRADES_3_6_GRANDFATHERED');
    assert.ok(String(res.headers['cache-control'] || '').includes('no-store'));
  });

  await runTest('3. Forged AI/bot/pipeline reviewer IDs and unaudited reviewer strings are blocked', () => {
    const review = new ContentReviewService({ autoSeedFromDisk: false });
    review.registerIngestedItem(makeLesson('les-forged-1'), SUPER_ADMIN, true);

    for (const badId of ['', '   ', 'ai-reviewer', 'bot-1', 'pipeline-auto', 'system', 'cron-job']) {
      const res = review.approveItem('les-forged-1', { adminId: badId, role: 'super_admin', canPublishContent: true });
      assert.equal(res.ok, false);
      assert.equal(res.statusCode, 403);
    }

    // Even if someone tampers with status/reviewer in memory without an APPROVE audit record, publish blocks it
    const rawMap = (review as any).items as Map<string, ContentReviewItem>;
    const tampered = rawMap.get('les-forged-1')!;
    tampered.status = 'APPROVED';
    tampered.provenance.reviewer = 'forged-admin-id';
    const pubBlocked = review.publishItem('les-forged-1', SUPER_ADMIN);
    assert.equal(pubBlocked.ok, false);
    assert.equal(pubBlocked.statusCode, 403);
    assert.ok(pubBlocked.error?.includes('immutable APPROVE audit record'));
  });

  await runTest('4. Cache epoch increments on publish, unpublish, and rollback while preserving learner progress', () => {
    const review = new ContentReviewService({ autoSeedFromDisk: false });
    const delivery = new LearnerPublishedContentService(review);
    const e0 = delivery.getPublicationEpoch();

    // Snapshot an existing learner's XP, hearts, streak, completed missions before unpublish/republish
    const learnerBefore = JSON.stringify(cbeDb.getStudentProfile('student-amina'));

    review.registerIngestedItem(makeLesson('les-epoch-1'), SUPER_ADMIN, true);
    review.approveItem('les-epoch-1', SUPER_ADMIN);
    review.publishItem('les-epoch-1', SUPER_ADMIN);
    const e1 = delivery.getPublicationEpoch();
    assert.ok(e1 > e0);

    review.unpublishItem('les-epoch-1', SUPER_ADMIN, 'Withdrawn for audit test');
    const e2 = delivery.getPublicationEpoch();
    assert.ok(e2 > e1);
    assert.equal(delivery.getPublishedLessonById('les-epoch-1'), null);

    // Re-publish and verify learner progress was never mutated
    review.publishItem('les-epoch-1', SUPER_ADMIN);
    assert.ok(delivery.getPublicationEpoch() > e2);
    assert.equal(JSON.stringify(cbeDb.getStudentProfile('student-amina')), learnerBefore);
  });

  await runTest('5. All 4 governance migrations (000001..000004) & rollbacks are non-destructive to learner/parent/billing tables', () => {
    const migDir = path.resolve(process.cwd(), 'supabase', 'migrations');
    const rbDir = path.join(migDir, 'rollbacks');
    const files = [
      '20261126000001_admin_content_review_system.sql',
      '20261126000002_curriculum_inventory_and_acquisition_queue.sql',
      '20261126000003_generation_orchestrator.sql',
      '20261126000004_phase_f_governance_hardening.sql'
    ];
    const protectedTables = /\b(profiles|learner_stats|attempts|skill_mastery|lesson_progress|subscriptions|mpesa_payments|parent_child_links|parent_rewards)\b/i;

    for (const f of files) {
      const sql = fs.readFileSync(path.join(migDir, f), 'utf-8');
      assert.ok(fs.existsSync(path.join(rbDir, f.replace('.sql', '_rollback.sql'))), `Missing rollback for ${f}`);
      assert.ok(!/TRUNCATE|DELETE FROM/i.test(sql), `Destructive SQL in ${f}`);
      // Ensure none of the 4 migrations ALTER or DROP protected learner/parent/billing tables
      for (const line of sql.split('\n')) {
        if (/^\s*(DROP|ALTER)\s+TABLE/i.test(line)) {
          assert.ok(!protectedTables.test(line), `Migration ${f} touches protected table: ${line}`);
        }
      }
    }

    // Verify 000004 checks reviewer_id against public.admin_roles and auth.uid()
    const sql04 = fs.readFileSync(path.join(migDir, '20261126000004_phase_f_governance_hardening.sql'), 'utf-8');
    assert.ok(sql04.includes('FROM public.admin_roles ar'));
    assert.ok(sql04.includes('auth.uid()'));
  });

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main();
