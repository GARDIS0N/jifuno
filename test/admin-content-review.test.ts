import assert from 'node:assert/strict';
import express, { Express } from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { ContentReviewService } from '../server/contentReviewService.js';
import { createContentReviewRouter } from '../server/contentReviewRouter.js';
import { ContentReviewActor, ContentReviewItem } from '../src/types/contentReview.js';

const SUPER_ADMIN: ContentReviewActor = {
  adminId: 'admin-super-1',
  adminName: 'Super Admin',
  role: 'super_admin',
  canPublishContent: true
};

const CONTENT_ADMIN_NO_PUB: ContentReviewActor = {
  adminId: 'admin-content-1',
  adminName: 'Content Admin',
  role: 'content_admin',
  canPublishContent: false
};

const CONTENT_ADMIN_CAN_PUB: ContentReviewActor = {
  adminId: 'admin-content-pub-1',
  adminName: 'Publishing Content Admin',
  role: 'content_admin',
  canPublishContent: true
};

function makeSampleQuestion(overrides: Partial<ContentReviewItem> = {}): ContentReviewItem {
  const now = new Date().toISOString();
  return {
    id: overrides.id || 'q-g7-math-test-01',
    itemType: 'QUESTION',
    gradeId: 'grade-7',
    learningArea: 'Mathematics',
    strand: 'Numbers',
    subStrand: 'Whole Numbers',
    topicId: 'g7-math-numbers-01',
    topicTitle: 'Whole Numbers, Place Value and Rounding',
    scopeStatus: 'CROSS_REFERENCED_SCOPE',
    scopeSourceUrls: ['https://en.wikibooks.org/wiki/Grade_7_Mathematics'],
    difficulty: 'EASY',
    status: 'DRAFT',
    currentVersion: 1,
    publishedVersion: null,
    publishedVersionId: null,
    publishedContentHash: null,
    content: {
      prompt: 'A Nairobi trader sold 12 bags of maize at KES 3,000 each. Find the total sales.',
      options: { A: 'KES 32,000', B: 'KES 36,000', C: 'KES 38,000', D: 'KES 40,000' },
      correct_option: 'B',
      expected_answer: '36000',
      answer_explanation: 'Multiply 12 by 3,000 to get KES 36,000.',
      math_spec: { op: 'expr', expr: '12 * 3000' }
    },
    qualityChecks: {
      checks_passed: true,
      math_verified: true,
      math_status: 'VERIFIED',
      recomputed_answer: '36000',
      distractor_ok: true,
      distractor_note: 'OK',
      fkgl: null,
      reading_level_note: 'N/A (FKGL applied to lessons only)',
      max_sentence_words: 14,
      clarity_ok: true,
      clarity_note: 'OK',
      duplicate_ok: true,
      duplicate_note: 'OK',
      similarity_ok: true,
      similarity_score: 0.0,
      similarity_sources_compared: ['SRC-SIYAVULA-MATH-G7', 'SRC-WIKIBOOKS-MATH-G7'],
      similarity_note: 'Compared only against SRC-SIYAVULA-MATH-G7, SRC-WIKIBOOKS-MATH-G7.',
      kenyan_context_ok: true,
      kenyan_context_note: 'OK',
      template_variety_share: 0.11,
      template_variety_flagged: false,
      scope_status: 'CROSS_REFERENCED_SCOPE',
      failure_reasons: []
    },
    provenance: {
      source_ids: ['SRC-SIYAVULA-MATH-G7', 'SRC-WIKIBOOKS-MATH-G7'],
      scope_use_only: true,
      licence: 'ORIGINAL_JIFUNO_DRAFT',
      author_type: 'ai_generated',
      generation_date: now,
      model: 'jifuno-content-pipeline',
      reviewer: null,
      status: 'DRAFT'
    },
    createdAt: now,
    updatedAt: now,
    ...overrides
  };
}

function makeFreshService(): ContentReviewService {
  return new ContentReviewService({
    autoSeedFromDisk: false,
    revisionGenerator: async ({ item, feedback }) => ({
      revisedContent: {
        ...item.content,
        answer_explanation: `${item.content.answer_explanation} Revised: ${feedback}.`
      },
      qualityChecks: { ...item.qualityChecks, checks_passed: true },
      model: 'test-reviser-v1'
    })
  });
}

async function requestRouter(
  app: Express,
  method: string,
  urlPath: string,
  body?: Record<string, unknown>
): Promise<{ status: number; json: any }> {
  return new Promise((resolve, reject) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as { port: number };
      const payload = body ? JSON.stringify(body) : undefined;
      const req = http.request(
        {
          hostname: '127.0.0.1',
          port: addr.port,
          path: urlPath,
          method,
          headers: payload
            ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
            : {}
        },
        res => {
          let raw = '';
          res.on('data', chunk => (raw += chunk));
          res.on('end', () => {
            server.close();
            try {
              resolve({ status: res.statusCode || 500, json: raw ? JSON.parse(raw) : {} });
            } catch {
              resolve({ status: res.statusCode || 500, json: { raw } });
            }
          });
        }
      );
      req.on('error', err => {
        server.close();
        reject(err);
      });
      if (payload) req.write(payload);
      req.end();
    });
  });
}

function buildTestApp(
  service: ContentReviewService,
  identity: { userRole: 'ADMIN' | 'STUDENT' | 'TEACHER' | 'PARENT' | null; adminRole?: string; canPublishContent?: boolean }
): Express {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    if (identity.userRole) {
      req.user = {
        id: `user-${identity.adminRole || identity.userRole.toLowerCase()}`,
        name: 'Test User',
        email: 'test@jifuno.co.ke',
        role: identity.userRole,
        createdAt: new Date().toISOString()
      };
      if (identity.userRole === 'ADMIN' && identity.adminRole) {
        req.resolvedRole = identity.adminRole;
        req.adminRoleInfo = {
          role: identity.adminRole,
          canPublishContent: Boolean(identity.canPublishContent)
        };
      }
    }
    next();
  });
  app.use('/api/admin/content-review', createContentReviewRouter(service));
  return app;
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
  console.log('\n=== Jifuno Admin-Led Content Review & Approval Security/Workflow Tests ===');

  await runTest('1. Unauthorized users (anon, learner, parent, teacher) cannot access review actions (403)', async () => {
    const service = makeFreshService();
    service.registerIngestedItem(makeSampleQuestion(), SUPER_ADMIN, true);

    for (const userRole of [null, 'STUDENT', 'PARENT', 'TEACHER'] as const) {
      const app = buildTestApp(service, { userRole });
      const ov = await requestRouter(app, 'GET', '/api/admin/content-review/overview');
      assert.equal(ov.status, 403);
      const approve = await requestRouter(app, 'POST', '/api/admin/content-review/items/q-g7-math-test-01/approve');
      assert.equal(approve.status, 403);
      const pub = await requestRouter(app, 'POST', '/api/admin/content-review/items/q-g7-math-test-01/publish');
      assert.equal(pub.status, 403);
    }
  });

  await runTest('2. Read-only admins can inspect overview but cannot approve, edit, reject, publish, or rollback (403)', async () => {
    const service = makeFreshService();
    service.registerIngestedItem(makeSampleQuestion(), SUPER_ADMIN, true);
    const app = buildTestApp(service, { userRole: 'ADMIN', adminRole: 'read_only_admin', canPublishContent: false });

    const ov = await requestRouter(app, 'GET', '/api/admin/content-review/overview');
    assert.equal(ov.status, 200);
    assert.equal(ov.json.overview.pendingAdminReview, 1);

    assert.equal((await requestRouter(app, 'POST', '/api/admin/content-review/items/q-g7-math-test-01/approve')).status, 403);
    assert.equal((await requestRouter(app, 'PUT', '/api/admin/content-review/items/q-g7-math-test-01', { content: { prompt: 'x' } })).status, 403);
    assert.equal((await requestRouter(app, 'POST', '/api/admin/content-review/items/q-g7-math-test-01/reject', { reason: 'no' })).status, 403);
    assert.equal((await requestRouter(app, 'POST', '/api/admin/content-review/items/q-g7-math-test-01/publish')).status, 403);
    assert.equal((await requestRouter(app, 'POST', '/api/admin/content-review/items/q-g7-math-test-01/rollback', { targetVersion: 1, reason: 'no' })).status, 403);
  });

  await runTest('3. Content admins cannot perform super-admin-only operations or publish without explicit authorization', async () => {
    const service = makeFreshService();
    service.registerIngestedItem(makeSampleQuestion(), SUPER_ADMIN, true);

    const appNoPub = buildTestApp(service, { userRole: 'ADMIN', adminRole: 'content_admin', canPublishContent: false });
    const approveRes = await requestRouter(appNoPub, 'POST', '/api/admin/content-review/items/q-g7-math-test-01/approve');
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.json.item.status, 'APPROVED');

    // Publish blocked without canPublishContent
    assert.equal((await requestRouter(appNoPub, 'POST', '/api/admin/content-review/items/q-g7-math-test-01/publish')).status, 403);

    // With explicit canPublishContent=true, publish succeeds, but super-admin-only rollback & ingest remain 403
    const appCanPub = buildTestApp(service, { userRole: 'ADMIN', adminRole: 'content_admin', canPublishContent: true });
    const pubAllowed = await requestRouter(appCanPub, 'POST', '/api/admin/content-review/items/q-g7-math-test-01/publish');
    assert.equal(pubAllowed.status, 200);
    assert.equal(pubAllowed.json.item.status, 'PUBLISHED');

    assert.equal((await requestRouter(appCanPub, 'POST', '/api/admin/content-review/items/q-g7-math-test-01/rollback', { targetVersion: 1, reason: 'test' })).status, 403);
    assert.equal((await requestRouter(appCanPub, 'POST', '/api/admin/content-review/ingest')).status, 403);
  });

  await runTest('4. Failed automated checks prevent approval and AI cannot self-approve', () => {
    const service = makeFreshService();
    const failedItem = makeSampleQuestion({
      id: 'q-failed-check',
      qualityChecks: {
        ...makeSampleQuestion().qualityChecks,
        checks_passed: false,
        math_verified: false,
        math_status: 'ANSWER_MISMATCH',
        failure_reasons: ['MATH_FAIL: ANSWER_MISMATCH']
      }
    });
    service.registerIngestedItem(failedItem, SUPER_ADMIN, true);
    assert.equal(service.getItemDetail('q-failed-check')!.item.status, 'DRAFT');

    const res = service.approveItem('q-failed-check', SUPER_ADMIN);
    assert.equal(res.ok, false);
    assert.equal(res.statusCode, 400);

    service.registerIngestedItem(makeSampleQuestion({ id: 'q-valid-ai' }), SUPER_ADMIN, true);
    const aiSelfApprove = service.approveItem('q-valid-ai', {
      adminId: 'ai-generator-bot',
      role: 'super_admin',
      canPublishContent: true
    });
    assert.equal(aiSelfApprove.ok, false);
    assert.equal(aiSelfApprove.statusCode, 403);
  });

  await runTest('5. DRAFT and REJECTED content cannot be published (and reject requires reason)', () => {
    const service = makeFreshService();
    service.registerIngestedItem(makeSampleQuestion({ id: 'q-draft' }), SUPER_ADMIN, false);
    const pubDraft = service.publishItem('q-draft', SUPER_ADMIN);
    assert.equal(pubDraft.ok, false);
    assert.equal(pubDraft.statusCode, 400);

    service.registerIngestedItem(makeSampleQuestion({ id: 'q-pending' }), SUPER_ADMIN, true);
    assert.equal(service.publishItem('q-pending', SUPER_ADMIN).ok, false);

    assert.equal(service.rejectItem('q-pending', CONTENT_ADMIN_NO_PUB, '   ').statusCode, 400);
    const rejected = service.rejectItem('q-pending', CONTENT_ADMIN_NO_PUB, 'Ambiguous wording');
    assert.equal(rejected.ok, true);
    assert.equal(rejected.data?.status, 'REJECTED');

    const pubRejected = service.publishItem('q-pending', SUPER_ADMIN);
    assert.equal(pubRejected.ok, false);
    assert.equal(pubRejected.statusCode, 400);
  });

  await runTest('6. Revision history is preserved, re-checked, returned to PENDING_ADMIN_REVIEW, and audited', async () => {
    const service = makeFreshService();
    service.registerIngestedItem(makeSampleQuestion({ id: 'q-rev-1' }), SUPER_ADMIN, true);

    assert.equal((await service.requestRevision('q-rev-1', CONTENT_ADMIN_NO_PUB, '')).statusCode, 400);

    const revRes = await service.requestRevision('q-rev-1', CONTENT_ADMIN_NO_PUB, 'Add step-by-step KES units');
    assert.equal(revRes.ok, true);
    assert.equal(revRes.data?.currentVersion, 2);
    assert.equal(revRes.data?.status, 'PENDING_ADMIN_REVIEW');
    assert.equal(revRes.data?.provenance.reviewer, null);

    const detail = service.getItemDetail('q-rev-1')!;
    assert.equal(detail.versions.length, 2);
    assert.equal(detail.versions[0].versionNumber, 1);
    assert.equal(detail.versions[0].contentSnapshot.answer_explanation, 'Multiply 12 by 3,000 to get KES 36,000.');
    assert.equal(detail.versions[1].versionNumber, 2);
    assert.equal(detail.versions[1].revisionFeedback, 'Add step-by-step KES units');
    assert.ok(detail.versions[1].contentSnapshot.answer_explanation?.includes('Revised: Add step-by-step KES units'));

    const actions = detail.auditLogs.map(a => a.action);
    assert.ok(actions.includes('INGEST'));
    assert.ok(actions.includes('SUBMIT_FOR_REVIEW'));
    assert.ok(actions.includes('REQUEST_REVISION'));
    assert.ok(actions.includes('REVISION_GENERATED'));
  });

  await runTest('7. Rollback restores the exact previously approved version and audits the rollback', () => {
    const service = makeFreshService();
    service.registerIngestedItem(makeSampleQuestion({ id: 'q-rb-1' }), SUPER_ADMIN, true);
    assert.equal(service.approveItem('q-rb-1', CONTENT_ADMIN_CAN_PUB).ok, true);
    const pubV1 = service.publishItem('q-rb-1', CONTENT_ADMIN_CAN_PUB);
    assert.equal(pubV1.ok, true);
    const v1Prompt = pubV1.data!.content.prompt;

    assert.equal(service.unpublishItem('q-rb-1', SUPER_ADMIN, 'Updating wording for v2').ok, true);
    const edited = service.editItem(
      'q-rb-1',
      { prompt: 'A Nakuru trader sold 12 bags of maize at KES 3,000 each. Find the total sales.' },
      SUPER_ADMIN,
      'Swapped city to Nakuru'
    );
    assert.equal(edited.ok, true);
    assert.equal(edited.data?.currentVersion, 2);
    assert.equal(service.approveItem('q-rb-1', SUPER_ADMIN).ok, true);
    assert.equal(service.publishItem('q-rb-1', SUPER_ADMIN).ok, true);

    const rb = service.rollbackItem('q-rb-1', 1, SUPER_ADMIN, 'Restoring verified Nairobi version v1');
    assert.equal(rb.ok, true);
    assert.equal(rb.data?.status, 'PUBLISHED');
    assert.equal(rb.data?.publishedVersion, 1);
    assert.equal(rb.data?.content.prompt, v1Prompt);
    assert.ok(rb.data?.publishedVersionId?.includes('-v1-rb-'));

    const detail = service.getItemDetail('q-rb-1')!;
    assert.equal(detail.auditLogs[0].action, 'ROLLBACK');
    assert.equal(detail.auditLogs[0].reason, 'Restoring verified Nairobi version v1');
  });

  await runTest('8. Duplicate publishing is prevented (409)', () => {
    const service = makeFreshService();
    service.registerIngestedItem(makeSampleQuestion({ id: 'q-dup-1' }), SUPER_ADMIN, true);
    assert.equal(service.approveItem('q-dup-1', SUPER_ADMIN).ok, true);
    assert.equal(service.publishItem('q-dup-1', SUPER_ADMIN).ok, true);

    const secondPub = service.publishItem('q-dup-1', SUPER_ADMIN);
    assert.equal(secondPub.ok, false);
    assert.equal(secondPub.statusCode, 409);

    service.registerIngestedItem(makeSampleQuestion({ id: 'q-dup-2' }), SUPER_ADMIN, true);
    assert.equal(service.approveItem('q-dup-2', SUPER_ADMIN).ok, true);
    const dupContentPub = service.publishItem('q-dup-2', SUPER_ADMIN);
    assert.equal(dupContentPub.ok, false);
    assert.equal(dupContentPub.statusCode, 409);
  });

  await runTest('9. Pipeline integration preserves all provenance fields & stays unapproved', () => {
    const seeded = new ContentReviewService({ autoSeedFromDisk: true });
    const overview = seeded.getOverview();
    assert.equal(overview.totalGenerated, 40);
    assert.equal(overview.approvedCount, 0);
    assert.equal(overview.publishedCount, 0);
    assert.equal(overview.pendingAdminReview, 40);
    assert.equal(overview.unverifiedTopicsCount, 1);

    const items = seeded.listItems({ gradeId: 'grade-7', learningArea: 'Mathematics', strand: 'Numbers' });
    assert.equal(items.length, 40);
    for (const item of items) {
      assert.equal(item.provenance.scope_use_only, true);
      assert.equal(item.provenance.author_type, 'ai_generated');
      assert.equal(item.provenance.reviewer, null);
      assert.ok(item.provenance.source_ids.length > 0);
    }
  });

  await runTest('10. SQL migration enforces 7 statuses, RLS, publish separation, and audit immutability', () => {
    const sqlPath = path.resolve(
      process.cwd(),
      'supabase',
      'migrations',
      '20261126000001_admin_content_review_system.sql'
    );
    const sql = fs.readFileSync(sqlPath, 'utf-8');
    for (const status of [
      'DRAFT',
      'PENDING_ADMIN_REVIEW',
      'REVISION_REQUIRED',
      'REJECTED',
      'APPROVED',
      'PUBLISHED',
      'ARCHIVED'
    ]) {
      assert.ok(sql.includes(`'${status}'`), `Missing status ${status}`);
    }
    assert.ok(sql.includes('can_publish_content'));
    assert.ok(sql.includes('enforce_content_review_governance'));
    assert.ok(sql.includes('block_immutable_governance_mutation'));
    assert.ok(sql.includes('ENABLE ROW LEVEL SECURITY'));
    assert.ok(!/CREATE POLICY .* ON public\.content_review_audit_logs\s+FOR (UPDATE|DELETE)/i.test(sql));
  });

  await runTest('11. Bulk approval requires explicit admin confirmation, blocks failed items, and never auto-publishes', async () => {
    const service = makeFreshService();
    service.registerIngestedItem(makeSampleQuestion({ id: 'q-bulk-1' }), SUPER_ADMIN, true);
    service.registerIngestedItem(
      makeSampleQuestion({
        id: 'q-bulk-failed',
        qualityChecks: { ...makeSampleQuestion().qualityChecks, checks_passed: false, failure_reasons: ['MATH_FAIL'] }
      }),
      SUPER_ADMIN,
      true
    );

    const appSuper = buildTestApp(service, { userRole: 'ADMIN', adminRole: 'super_admin', canPublishContent: true });
    const unconfirmed = await requestRouter(appSuper, 'POST', '/api/admin/content-review/bulk-approve', {
      itemIds: ['q-bulk-1'],
      confirmBulkApproval: false
    });
    assert.equal(unconfirmed.status, 400);

    const confirmed = await requestRouter(appSuper, 'POST', '/api/admin/content-review/bulk-approve', {
      itemIds: ['q-bulk-1', 'q-bulk-failed'],
      confirmBulkApproval: true
    });
    assert.equal(confirmed.status, 200);
    assert.deepEqual(confirmed.json.approvedIds, ['q-bulk-1']);
    assert.equal(confirmed.json.blocked.length, 1);
    assert.equal(confirmed.json.blocked[0].id, 'q-bulk-failed');
    assert.equal(service.getItemDetail('q-bulk-1')!.item.status, 'APPROVED');
  });

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main();
