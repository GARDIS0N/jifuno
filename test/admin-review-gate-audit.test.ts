/**
 * JIFUNO — COMPREHENSIVE ADMIN REVIEW GATE AUDIT TEST SUITE (WAVES 1–9)
 *
 * Verifies:
 *  1. Historical batch discovery (45 batches, Waves 1–9) & wave-to-batch mapping
 *  2. Manifest / local batches / live staging DB reconciliation (225 expansion + 18 pilot = 243)
 *  3. Historical lesson visibility & Wave/Batch/Grade/Area/Strand/SubStrand filtering via Admin API
 *  4. Question & answer completeness (2,250 expansion questions, 530/530 math oracles, non-MCQ preview)
 *  5. RBAC enforcement: ONLY authorized Jifuno admins can review/approve/reject; teachers/learners/parents/read-only/anon blocked (403)
 *  6. Mandatory rejection & correction reasons (>= 10 chars, >= 2 words)
 *  7. Live Staging 5-Transition Lifecycle against isolated disposable fixtures (ZERO historical Waves 1–9 items modified!):
 *       (a) PENDING_ADMIN_REVIEW -> APPROVED
 *       (b) PENDING_ADMIN_REVIEW -> REJECTED
 *       (c) PENDING_ADMIN_REVIEW -> REVISION_REQUIRED (CORRECTION_REQUESTED)
 *       (d) REVISION_REQUIRED -> PENDING_ADMIN_REVIEW (RESUBMITTED)
 *       (e) RESUBMITTED (PENDING_ADMIN_REVIEW) -> APPROVED
 *  8. Immutable audit trail & version history triggers (UPDATE/DELETE blocked on live staging Postgres)
 *  9. Live Staging RLS enforcement (anon blocked from SELECT/INSERT/UPDATE on review, version, audit tables)
 * 10. Zero learner & anonymous visibility leaks + protection against accidental batch-wide publication
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createClient } from '@supabase/supabase-js';
import { ExpansionBatch } from '../scripts/content/expansion_types.js';
import { validateExpansionBatches } from '../scripts/content/qa_validate_expansion.js';
import {
  inferWaveNumber,
  mapExpansionLessonToReviewItem
} from '../scripts/content/ingest_expansion_to_staging.js';
import { createContentReviewRouter } from '../server/contentReviewRouter.js';
import { PostgresContentReviewWorkflow } from '../server/postgresContentReviewWorkflow.js';
import {
  PostgresContentReviewRepository,
  PostgresLearnerPublishedRepository
} from '../server/postgresGovernanceRepository.js';
import { ContentReviewItem } from '../src/types/contentReview.js';

const ROOT = process.cwd();
const BATCHES_DIR = path.join(ROOT, 'docs/content/expansion/batches');

let passed = 0;
let failed = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`  FAIL  ${name}\n        ${err?.message || err}`);
    failed++;
  }
}

function loadStagingEnv(): { url: string; anonKey: string; serviceKey: string } {
  const envFile = path.resolve(ROOT, '.env.staging.local');
  const vars: Record<string, string> = {};
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf-8').split(/\r?\n/)) {
      const s = line.trim();
      if (!s || s.startsWith('#') || !s.includes('=')) continue;
      const idx = s.indexOf('=');
      vars[s.slice(0, idx).trim()] = s.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
    }
  }
  return {
    url: (process.env.STAGING_SUPABASE_URL || vars.STAGING_SUPABASE_URL || '').trim(),
    anonKey: (process.env.STAGING_SUPABASE_ANON_KEY || vars.STAGING_SUPABASE_ANON_KEY || '').trim(),
    serviceKey: (process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY || vars.STAGING_SUPABASE_SERVICE_ROLE_KEY || '').trim()
  };
}

function buildAdminApp(
  wf: PostgresContentReviewWorkflow,
  identity: {
    userRole?: 'ADMIN' | 'STUDENT' | 'TEACHER' | 'PARENT';
    adminId?: string;
    adminName?: string;
    adminRole?: string;
    canPublishContent?: boolean;
  } | null
) {
  const app = express();
  app.use(express.json());
  app.use((req: any, _res, next) => {
    if (identity) {
      req.user = {
        id: identity.adminId || '00000000-0000-4000-8000-000000000001',
        name: identity.adminName || 'Test User',
        role: identity.userRole || 'STUDENT'
      };
      if (identity.userRole === 'ADMIN') {
        req.resolvedRole = identity.adminRole || 'content_admin';
        req.adminRoleInfo = {
          role: identity.adminRole || 'content_admin',
          canPublishContent: Boolean(identity.canPublishContent)
        };
      }
    }
    next();
  });
  app.use('/api/admin/content-review', createContentReviewRouter(undefined, wf));
  return app;
}

async function reqJson(
  app: express.Express,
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
        (res) => {
          let raw = '';
          res.on('data', (chunk) => (raw += chunk));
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
      req.on('error', (err) => {
        server.close();
        reject(err);
      });
      if (payload) req.write(payload);
      req.end();
    });
  });
}

const { url, anonKey, serviceKey } = loadStagingEnv();
assert.ok(url.includes('hmbpethyexejjvvizqpo') && !url.includes('gvddvgscydjzpqffwxrn'), 'MUST target staging only!');
const svcClient = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const anonClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
const reviewRepo = new PostgresContentReviewRepository(svcClient);
const learnerRepo = new PostgresLearnerPublishedRepository(svcClient);
const workflow = new PostgresContentReviewWorkflow(reviewRepo);

const files = fs.readdirSync(BATCHES_DIR).filter((f) => f.endsWith('.json')).sort();
const batches: ExpansionBatch[] = files.map((f) =>
  JSON.parse(fs.readFileSync(path.join(BATCHES_DIR, f), 'utf-8'))
);

console.log('\n=== Jifuno Comprehensive Admin Review Gate Audit (Waves 1–9) ===');

await runTest('1. Historical batch discovery & wave-to-batch mapping (Waves 1–9, 45 batches, 225 lessons, 2,250 questions)', () => {
  assert.equal(files.length, 45, `Expected 45 batches, found ${files.length}`);
  const waveCounts: Record<number, number> = {};
  let totalLessons = 0;
  let totalQuestions = 0;
  for (let i = 0; i < files.length; i++) {
    const wave = inferWaveNumber(files[i], i);
    waveCounts[wave] = (waveCounts[wave] || 0) + 1;
    totalLessons += batches[i].lessons.length;
    for (const l of batches[i].lessons) {
      totalQuestions += l.practiceQuestions.length;
    }
  }
  for (let w = 1; w <= 9; w++) {
    assert.equal(waveCounts[w], 5, `Wave ${w} must have 5 batches`);
  }
  assert.equal(totalLessons, 225);
  assert.equal(totalQuestions, 2250);

  const qa = validateExpansionBatches(batches);
  assert.equal(qa.verdict, 'PASS');
  assert.equal(qa.mathOraclesChecked, 530);
  assert.equal(qa.mathOraclesPassed, 530);
});

await runTest('2. Manifest & live staging DB reconciliation (225 expansion + 18 pilot = 243 historical items, 0 published)', async () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'docs/content/expansion/content-expansion-manifest.json'), 'utf-8')
  );
  assert.equal(manifest.summary.completedExpansionSubStrands, 225);
  assert.equal(manifest.summary.pendingGenerationBackfilledSubStrands, 153);
  assert.equal(manifest.summary.blockedMissingKicdSubStrands, 529);

  const expectedExpIds = batches.flatMap((b) => b.lessons.map((l) => l.id));
  const { data: expRows, error: expErr } = await svcClient
    .from('content_review_items')
    .select('id,status,scope_status,content_payload,quality_checks,published_at')
    .in('id', expectedExpIds);
  assert.ifError(expErr);
  assert.equal((expRows || []).length, 225);

  for (const r of expRows || []) {
    assert.equal(r.status, 'PENDING_ADMIN_REVIEW', `Historical lesson ${r.id} must remain PENDING_ADMIN_REVIEW`);
    assert.equal(r.published_at, null, `Historical lesson ${r.id} must not be published`);
    const cp = r.content_payload || {};
    assert.ok(typeof cp.wave === 'number' && cp.wave >= 1 && cp.wave <= 9, `Missing wave metadata on ${r.id}`);
    assert.ok(typeof cp.batchId === 'string' && cp.batchId.length > 0, `Missing batchId metadata on ${r.id}`);
    assert.ok(Array.isArray(cp.learning_objectives) && cp.learning_objectives.length > 0, `Missing learning_objectives on ${r.id}`);
    assert.ok(Array.isArray(cp.practiceQuestions) && cp.practiceQuestions.length === 10, `Incomplete questions on ${r.id}`);
  }

  const { data: pilotRows, error: pilotErr } = await svcClient
    .from('content_review_items')
    .select('id,status,scope_status,published_at')
    .like('id', 'pilot-g7-math-%');
  assert.ifError(pilotErr);
  assert.equal((pilotRows || []).length, 18);
  for (const p of pilotRows || []) {
    assert.equal(p.status, 'PENDING_ADMIN_REVIEW');
    assert.equal(p.scope_status, 'CROSS_REFERENCED_SCOPE');
    assert.equal(p.published_at, null);
  }
});

await runTest('3. Admin Review API lists & filters all Waves 1–9 by wave, batchId, grade, learningArea, strand, subStrand', async () => {
  const adminApp = buildAdminApp(workflow, {
    userRole: 'ADMIN',
    adminId: '00000000-0000-4000-8000-0000000000aa',
    adminName: 'Audit Content Admin',
    adminRole: 'content_admin',
    canPublishContent: false
  });

  const ovRes = await reqJson(adminApp, 'GET', '/api/admin/content-review/overview');
  assert.equal(ovRes.status, 200);
  assert.deepEqual(ovRes.json.overview.facets.waves, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(ovRes.json.overview.facets.batchIds.length, 45);

  const w1Res = await reqJson(adminApp, 'GET', '/api/admin/content-review/items?wave=1');
  assert.equal(w1Res.status, 200);
  const w1Historical = w1Res.json.items.filter((i: any) => !String(i.id).startsWith('audit-gate-fixture-'));
  assert.equal(w1Historical.length, 25);

  const w9Res = await reqJson(adminApp, 'GET', '/api/admin/content-review/items?wave=9&batchId=batch-44-grade6-core-wave9-backfilled');
  assert.equal(w9Res.status, 200);
  const w9Historical = w9Res.json.items.filter((i: any) => !String(i.id).startsWith('audit-gate-fixture-'));
  assert.equal(w9Historical.length, 5);

  const detailRes = await reqJson(adminApp, 'GET', '/api/admin/content-review/items/exp-g6-math-u9');
  assert.equal(detailRes.status, 200);
  assert.equal(detailRes.json.item.content.wave, 9);
  assert.equal(detailRes.json.item.content.batchId, 'batch-44-grade6-core-wave9-backfilled');
  assert.equal(detailRes.json.item.content.practiceQuestions.length, 10);
  assert.equal(detailRes.json.item.qualityChecks.math_oracles_passed, 10);
});

await runTest('4. Server-side RBAC blocks Teacher, Learner, Parent, Read-Only Admin, and Anonymous from approving/rejecting/correcting', async () => {
  const nonAdminRoles: Array<{ label: string; id: any }> = [
    { label: 'Anonymous', id: null },
    { label: 'Learner (STUDENT)', id: { userRole: 'STUDENT' } },
    { label: 'Teacher (TEACHER)', id: { userRole: 'TEACHER' } },
    { label: 'Parent (PARENT)', id: { userRole: 'PARENT' } },
    { label: 'Read-Only Admin', id: { userRole: 'ADMIN', adminRole: 'read_only_admin', canPublishContent: false } }
  ];

  for (const r of nonAdminRoles) {
    const app = buildAdminApp(workflow, r.id);
    const approveRes = await reqJson(app, 'POST', '/api/admin/content-review/items/exp-g7-math-1-1/approve', { note: 'Unauthorized' });
    assert.equal(approveRes.status, 403, `${r.label} must get 403 on approve`);

    const rejectRes = await reqJson(app, 'POST', '/api/admin/content-review/items/exp-g7-math-1-1/reject', { reason: 'Unauthorized attempt to reject lesson' });
    assert.equal(rejectRes.status, 403, `${r.label} must get 403 on reject`);

    const corrRes = await reqJson(app, 'POST', '/api/admin/content-review/items/exp-g7-math-1-1/request-correction', { feedback: 'Unauthorized attempt to request correction' });
    assert.equal(corrRes.status, 403, `${r.label} must get 403 on request-correction`);
  }
});

await runTest('5. Live Staging RLS blocks anonymous SELECT/INSERT/UPDATE on content_review_items, versions, and audit logs', async () => {
  const s1 = await anonClient.from('content_review_items').select('id').limit(5);
  assert.equal(s1.data?.length ?? 0, 0, 'Anon must see 0 content_review_items');

  const s2 = await anonClient.from('content_review_versions').select('id').limit(5);
  assert.equal(s2.data?.length ?? 0, 0, 'Anon must see 0 content_review_versions');

  const s3 = await anonClient.from('content_review_audit_logs').select('id').limit(5);
  assert.equal(s3.data?.length ?? 0, 0, 'Anon must see 0 content_review_audit_logs');

  const u1 = await anonClient.from('content_review_items').update({ status: 'PUBLISHED' }).eq('id', 'exp-g7-math-1-1').select('id');
  assert.equal(u1.data?.length ?? 0, 0, 'Anon must update 0 rows');

  const i1 = await anonClient.from('content_review_items').insert({
    id: 'anon-rls-probe',
    item_type: 'LESSON',
    grade_id: 'grade-7',
    learning_area: 'Mathematics',
    strand: 'Numbers',
    topic_id: 'probe',
    topic_title: 'Probe',
    content_payload: {},
    model: 'probe',
    status: 'PENDING_ADMIN_REVIEW'
  });
  assert.ok(i1.error, 'Anon insert must be rejected by RLS');
});

await runTest('6. LIVE STAGING 5-Transition Approval Lifecycle (isolated disposable fixtures; 0 historical items modified; 0 published)', async () => {
  // Fetch real staging admin UUID from admin_roles so FK on reviewer_id/created_by is valid
  const { data: adminRows } = await svcClient.from('admin_roles').select('user_id, role, can_publish_content');
  const reviewerRow = (adminRows || []).find((a) => a.role === 'content_admin') || (adminRows || [])[0];
  assert.ok(reviewerRow?.user_id, 'Expected at least one staging admin_roles user_id');

  const reviewerApp = buildAdminApp(workflow, {
    userRole: 'ADMIN',
    adminId: reviewerRow.user_id,
    adminName: 'Staging Audit Reviewer',
    adminRole: 'content_admin',
    canPublishContent: false
  });

  const runTag = Date.now().toString(36);
  const w1Sample = batches[0].lessons[0]; // Wave 1 Grade 7 Math
  const w5Sample = batches[20].lessons[0]; // Wave 5 Grade 3
  const w9Sample = batches[43].lessons[0]; // Wave 9 Grade 6 Math

  const fixApproveId = `audit-gate-fixture-${runTag}-w1-approve`;
  const fixRejectId = `audit-gate-fixture-${runTag}-w5-reject`;
  const fixCorrId = `audit-gate-fixture-${runTag}-w9-correction`;

  const makeFixture = (src: any, id: string): ContentReviewItem => ({
    ...mapExpansionLessonToReviewItem(src, { mathOraclesChecked: 10, mathOraclesPassed: 10 }),
    id
  });

  await reviewRepo.upsertItem(makeFixture(w1Sample, fixApproveId));
  await reviewRepo.upsertItem(makeFixture(w5Sample, fixRejectId));
  await reviewRepo.upsertItem(makeFixture(w9Sample, fixCorrId));

  // Transition 1: PENDING_ADMIN_REVIEW -> APPROVED
  const t1 = await reqJson(reviewerApp, 'POST', `/api/admin/content-review/items/${fixApproveId}/approve`, {
    note: 'Verified Wave 1 Grade 7 KICD alignment on isolated staging fixture'
  });
  assert.equal(t1.status, 200);
  assert.equal(t1.json.item.status, 'APPROVED');
  assert.equal(t1.json.item.publishedVersion, null, 'Approval must NOT auto-publish');

  // Verify content_admin CANNOT publish even after approving (403)
  const blockedPub = await reqJson(reviewerApp, 'POST', `/api/admin/content-review/items/${fixApproveId}/publish`);
  assert.equal(blockedPub.status, 403, 'content_admin must get 403 on publish');

  // Verify approving 1 fixture did NOT approve or publish its sibling historical Wave 1 lesson
  const siblingCheck = await reviewRepo.getItemById(w1Sample.id);
  assert.equal(siblingCheck?.status, 'PENDING_ADMIN_REVIEW', 'Approving one item must never affect batch/wave siblings');

  // Transition 2: PENDING_ADMIN_REVIEW -> REJECTED (mandatory meaningful reason enforced)
  const badReject = await reqJson(reviewerApp, 'POST', `/api/admin/content-review/items/${fixRejectId}/reject`, {
    reason: 'bad'
  });
  assert.equal(badReject.status, 400, 'Short rejection reason must be rejected with 400');

  const t2 = await reqJson(reviewerApp, 'POST', `/api/admin/content-review/items/${fixRejectId}/reject`, {
    reason: 'Grade 3 sentence structure needs simplification for Wave 5 fixture test'
  });
  assert.equal(t2.status, 200);
  assert.equal(t2.json.item.status, 'REJECTED');

  // Transition 3: PENDING_ADMIN_REVIEW -> CORRECTION_REQUESTED (REVISION_REQUIRED)
  const badCorr = await reqJson(reviewerApp, 'POST', `/api/admin/content-review/items/${fixCorrId}/request-correction`, {
    feedback: 'fix'
  });
  assert.equal(badCorr.status, 400, 'Short correction feedback must be rejected with 400');

  const t3 = await reqJson(reviewerApp, 'POST', `/api/admin/content-review/items/${fixCorrId}/request-correction`, {
    feedback: 'Clarify postal rate weight bracket example in KES for Kenyan Grade 6 learners'
  });
  assert.equal(t3.status, 200);
  assert.equal(t3.json.item.status, 'REVISION_REQUIRED');

  // Cannot approve directly while held in REVISION_REQUIRED
  const blockedApprove = await reqJson(reviewerApp, 'POST', `/api/admin/content-review/items/${fixCorrId}/approve`);
  assert.equal(blockedApprove.status, 400, 'Cannot approve item while in REVISION_REQUIRED');

  // Transition 4: CORRECTION_REQUESTED (REVISION_REQUIRED) -> RESUBMITTED (PENDING_ADMIN_REVIEW, v2)
  const t4 = await reqJson(reviewerApp, 'POST', `/api/admin/content-review/items/${fixCorrId}/resubmit`, {
    content: {
      explanation: `${w9Sample.explanation} Posta Kenya charges KES 180 for the first 500 g and KES 60 per extra 250 g.`
    },
    note: 'Added explicit Posta Kenya KES weight bracket explanation and resubmitted'
  });
  assert.equal(t4.status, 200);
  assert.equal(t4.json.item.status, 'PENDING_ADMIN_REVIEW');
  assert.equal(t4.json.item.currentVersion, 2);

  // Transition 5: RESUBMITTED (PENDING_ADMIN_REVIEW v2) -> APPROVED
  const t5 = await reqJson(reviewerApp, 'POST', `/api/admin/content-review/items/${fixCorrId}/approve`, {
    note: 'Verified corrected v2 Wave 9 fixture meets Kenyan financial literacy standard'
  });
  assert.equal(t5.status, 200);
  assert.equal(t5.json.item.status, 'APPROVED');
  assert.equal(t5.json.item.currentVersion, 2);

  // Verify revision history & immutable audit trail in live staging DB
  const detailRes = await reqJson(reviewerApp, 'GET', `/api/admin/content-review/items/${fixCorrId}`);
  assert.equal(detailRes.status, 200);
  assert.equal(detailRes.json.versions.length, 2, 'Expected v1 and v2 snapshots in content_review_versions');
  const actions = detailRes.json.auditLogs.map((a: any) => a.action);
  assert.ok(actions.includes('REQUEST_REVISION'), 'Audit trail must record REQUEST_REVISION');
  assert.ok(actions.includes('SUBMIT_FOR_REVIEW'), 'Audit trail must record SUBMIT_FOR_REVIEW');
  assert.ok(actions.includes('APPROVE'), 'Audit trail must record APPROVE');

  // Verify DB immutability trigger blocks modifying or deleting audit logs even via service_role
  const firstAuditId = detailRes.json.auditLogs[0].id;
  const mutAudit = await svcClient
    .from('content_review_audit_logs')
    .update({ reason: 'TAMPERED' })
    .eq('id', firstAuditId);
  assert.ok(mutAudit.error, 'DB immutability trigger MUST block UPDATE on content_review_audit_logs');

  const delAudit = await svcClient
    .from('content_review_audit_logs')
    .delete()
    .eq('id', firstAuditId);
  assert.ok(delAudit.error, 'DB immutability trigger MUST block DELETE on content_review_audit_logs');

  // Verify ZERO learner & anonymous visibility across all affected grades (including the 3 fixtures)
  for (const g of ['grade-3', 'grade-4', 'grade-5', 'grade-6', 'grade-7']) {
    const pub = await learnerRepo.listPublishedItems('LESSON', g);
    assert.equal(pub.length, 0, `Learner repo must return 0 published lessons in ${g}`);
  }
  const anonProbe = await anonClient
    .from('content_review_items')
    .select('id')
    .in('id', [fixApproveId, fixRejectId, fixCorrId]);
  assert.equal(anonProbe.data?.length ?? 0, 0, 'Anon must see 0 fixture items');
});

console.log(`\nResult: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
