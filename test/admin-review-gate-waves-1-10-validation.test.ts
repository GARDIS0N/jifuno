/**
 * JIFUNO — ADMIN REVIEW GATE VALIDATION (WAVES 1–10)
 * Live validation against jifuno-staging (hmbpethyexejjvvizqpo).
 *
 * Strictly read-only on all 268 historical curriculum items (250 expansion + 18 pilot)
 * and all 13 pre-existing audit fixtures. Workflow mutations run ONLY on isolated
 * labelled validation fixtures (`audit-gate-fixture-w10val-*`) and NEVER publish.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createClient } from '@supabase/supabase-js';
import { ExpansionBatch } from '../scripts/content/expansion_types.js';
import { mapExpansionLessonToReviewItem } from '../scripts/content/ingest_expansion_to_staging.js';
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
const evidence: Record<string, any> = {};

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
        name: identity.adminName || 'Test Actor',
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

const { url, anonKey, serviceKey } = loadStagingEnv();
assert.ok(url.includes('hmbpethyexejjvvizqpo') && !url.includes('gvddvgscydjzpqffwxrn'), 'MUST target staging only!');
const svcClient = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const anonClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
const reviewRepo = new PostgresContentReviewRepository(svcClient);
const learnerRepo = new PostgresLearnerPublishedRepository(svcClient);
const workflow = new PostgresContentReviewWorkflow(reviewRepo);

const { data: adminRows } = await svcClient.from('admin_roles').select('user_id, role, can_publish_content');
const contentAdminRow = (adminRows || []).find(a => a.role === 'content_admin') || (adminRows || [])[0];
assert.ok(contentAdminRow?.user_id, 'Expected staging admin_roles record');

const contentAdminApp = buildAdminApp(workflow, {
  userRole: 'ADMIN',
  adminId: contentAdminRow.user_id,
  adminName: 'Staging Content Admin',
  adminRole: 'content_admin',
  canPublishContent: false
});

const readOnlyAdminApp = buildAdminApp(workflow, {
  userRole: 'ADMIN',
  adminId: '00000000-0000-4000-8000-0000000000ro',
  adminName: 'Staging Read-Only Admin',
  adminRole: 'read_only_admin',
  canPublishContent: false
});

console.log('\n=== JIFUNO ADMIN REVIEW GATE VALIDATION (WAVES 1–10 LIVE STAGING) ===');

await runTest('1. All 268 curriculum items (250 Waves 1–10 + 18 Pilot) appear in review queue with complete facets', async () => {
  const ovRes = await reqJson(contentAdminApp, 'GET', '/api/admin/content-review/overview');
  assert.equal(ovRes.status, 200);
  const ov = ovRes.json.overview;
  assert.deepEqual(ov.facets.waves, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 'All 10 waves must be in overview facets');
  assert.equal(ov.facets.batchIds.length, 50, 'All 50 batches must be in overview facets');
  assert.equal(ov.publishedCount, 0, 'Zero items may be published');

  const listRes = await reqJson(contentAdminApp, 'GET', '/api/admin/content-review/items?status=PENDING_ADMIN_REVIEW');
  assert.equal(listRes.status, 200);
  const currItems = listRes.json.items.filter((i: any) => !String(i.id).startsWith('audit-gate-fixture-'));
  const expItems = currItems.filter((i: any) => String(i.id).startsWith('exp-'));
  const pilotItems = currItems.filter((i: any) => String(i.id).startsWith('pilot-'));
  assert.equal(expItems.length, 250);
  assert.equal(pilotItems.length, 18);
  assert.equal(currItems.length, 268);

  evidence.overview = {
    waves: ov.facets.waves,
    batchIdsCount: ov.facets.batchIds.length,
    grades: ov.facets.grades,
    learningAreasCount: ov.facets.learningAreas.length,
    curriculumPendingCount: currItems.length,
    expansionPendingCount: expItems.length,
    pilotPendingCount: pilotItems.length,
    publishedCount: ov.publishedCount
  };
});

await runTest('2. Filtering by grade, subject, strand, wave (1 & 10), batchId, status, and keyword search works accurately', async () => {
  const w1 = await reqJson(contentAdminApp, 'GET', '/api/admin/content-review/items?wave=1');
  const w10 = await reqJson(contentAdminApp, 'GET', '/api/admin/content-review/items?wave=10');
  const b49 = await reqJson(contentAdminApp, 'GET', '/api/admin/content-review/items?wave=10&batchId=batch-49-grade6-core-wave10-backfilled');
  const g6Math = await reqJson(contentAdminApp, 'GET', '/api/admin/content-review/items?gradeId=grade-6&learningArea=Mathematics');
  const searchBodmas = await reqJson(contentAdminApp, 'GET', '/api/admin/content-review/items?search=BODMAS');
  const searchAngles = await reqJson(contentAdminApp, 'GET', '/api/admin/content-review/items?search=Transversals');

  const noFix = (arr: any[]) => arr.filter(i => !String(i.id).startsWith('audit-gate-fixture-'));
  assert.equal(noFix(w1.json.items).length, 25);
  assert.equal(noFix(w10.json.items).length, 25);
  assert.equal(noFix(b49.json.items).length, 5);
  assert.ok(noFix(g6Math.json.items).length >= 10);
  assert.ok(noFix(searchBodmas.json.items).some((i: any) => i.id === 'exp-g6-math-u2'));
  assert.ok(noFix(searchAngles.json.items).some((i: any) => i.id === 'exp-g6-math-u10'));

  evidence.filtering = {
    wave1Count: noFix(w1.json.items).length,
    wave10Count: noFix(w10.json.items).length,
    batch49Count: noFix(b49.json.items).length,
    grade6MathCount: noFix(g6Math.json.items).length,
    searchBodmasHit: noFix(searchBodmas.json.items).map((i: any) => i.id),
    searchTransversalsHit: noFix(searchAngles.json.items).map((i: any) => i.id)
  };
});

await runTest('3. Lesson previews expose objectives, instructions, MCQ & non-MCQ expected answers, math formulas, and exact citation provenance', async () => {
  const { data: firstPilot } = await svcClient
    .from('content_review_items')
    .select('id')
    .like('id', 'pilot-g7-math-%')
    .order('id', { ascending: true })
    .limit(1);
  const pilotId = firstPilot?.[0]?.id;
  assert.ok(pilotId, 'Expected at least one pilot-g7-math-* item in staging');
  const sampleIds = ['exp-g7-math-1-1', 'exp-g6-math-u2', 'exp-g6-math-u10', 'exp-g3-cre-u5', pilotId];
  const previewEvidence: any[] = [];

  for (const id of sampleIds) {
    const res = await reqJson(contentAdminApp, 'GET', `/api/admin/content-review/items/${id}`);
    assert.equal(res.status, 200, `Failed to load ${id}`);
    const item = res.json.item;
    const cp = item.content;
    assert.ok(cp.title && cp.explanation, `Missing title/explanation on ${id}`);
    assert.ok((cp.learning_objectives?.length || cp.learningObjectives?.length || cp.learningObjective), `Missing objectives on ${id}`);
    assert.ok((cp.workedExamples?.length || 0) >= 1, `Missing workedExamples on ${id}`);
    assert.ok((cp.practiceQuestions?.length || 0) >= 3, `Missing practiceQuestions on ${id}`);
    for (const pq of cp.practiceQuestions) {
      assert.ok(pq.prompt && pq.correctAnswer && pq.explanation, `Incomplete question ${pq.id} on ${id}`);
    }
    if (id === 'exp-g7-math-1-1') {
      assert.equal(cp.verificationStatus, 'KICD_VERIFIED');
      assert.equal(item.scopeStatus, 'CROSS_REFERENCED_SCOPE');
      assert.equal(item.qualityChecks.math_oracles_passed, 10);
    }
    if (id === 'exp-g6-math-u10') {
      assert.equal(cp.verificationStatus, 'BACKFILLED_UNVERIFIED_CITATION');
      assert.equal(item.scopeStatus, 'UNVERIFIED');
      assert.equal(cp.wave, 10);
      assert.equal(item.qualityChecks.math_oracles_passed, 10);
      assert.ok(cp.practiceQuestions.some((q: any) => q.correctAnswer.includes('°')), 'Degree symbol formula must be preserved');
    }
    previewEvidence.push({
      id,
      wave: cp.wave ?? 'pilot',
      batchId: cp.batchId ?? 'pilot',
      scopeStatus: item.scopeStatus,
      verificationStatus: cp.verificationStatus ?? 'KICD_VERIFIED_PILOT',
      questions: cp.practiceQuestions.length,
      nonMcqWithExpectedAnswer: cp.practiceQuestions.filter((q: any) => (!q.options || q.options.length === 0) && Boolean(q.correctAnswer)).length,
      mathOraclesPassed: item.qualityChecks.math_oracles_passed ?? 'pilot'
    });
  }
  evidence.previews = previewEvidence;
});

await runTest('4. Admin UI source check: ContentReviewPanel renders Wave/Batch filters, provenance badges, non-MCQ Expected Answer, and workflow controls', () => {
  const uiSrc = fs.readFileSync(path.join(ROOT, 'src/components/admin/ContentReviewPanel.tsx'), 'utf-8');
  assert.ok(uiSrc.includes('aria-label="Filter by wave"'), 'Missing Wave filter dropdown');
  assert.ok(uiSrc.includes('aria-label="Filter by batch"'), 'Missing Batch filter dropdown');
  assert.ok(uiSrc.includes('Expected Answer:'), 'Missing non-MCQ Expected Answer renderer');
  assert.ok(uiSrc.includes('detail.item.content.verificationStatus'), 'Missing verificationStatus badge');
  assert.ok(uiSrc.includes('Request Correction'), 'Missing Request Correction button');
  assert.ok(uiSrc.includes('Resubmit for Review'), 'Missing Resubmit for Review button');
  assert.ok(uiSrc.includes('Publish Restricted (Super Admin Only)'), 'Missing publish lock indicator');
});

await runTest('5. Security & RBAC: Anon, Learner, Teacher, Parent, Read-Only Admin, and content_admin publish are strictly blocked', async () => {
  const blockedRoles: Array<{ label: string; id: any }> = [
    { label: 'Anonymous', id: null },
    { label: 'Learner', id: { userRole: 'STUDENT' } },
    { label: 'Teacher', id: { userRole: 'TEACHER' } },
    { label: 'Parent', id: { userRole: 'PARENT' } }
  ];
  const rbacMatrix: any[] = [];
  for (const r of blockedRoles) {
    const app = buildAdminApp(workflow, r.id);
    const viewRes = await reqJson(app, 'GET', '/api/admin/content-review/items');
    const appRes = await reqJson(app, 'POST', '/api/admin/content-review/items/exp-g7-math-1-1/approve', { note: 'Blocked' });
    assert.equal(viewRes.status, 403, `${r.label} must get 403 on GET items`);
    assert.equal(appRes.status, 403, `${r.label} must get 403 on approve`);
    rbacMatrix.push({ actor: r.label, listStatus: viewRes.status, approveStatus: appRes.status });
  }
  const roView = await reqJson(readOnlyAdminApp, 'GET', '/api/admin/content-review/overview');
  const roApprove = await reqJson(readOnlyAdminApp, 'POST', '/api/admin/content-review/items/exp-g7-math-1-1/approve');
  assert.equal(roView.status, 200);
  assert.equal(roApprove.status, 403);
  rbacMatrix.push({ actor: 'read_only_admin', overviewStatus: roView.status, approveStatus: roApprove.status });

  const anonItems = await anonClient.from('content_review_items').select('id').limit(5);
  const anonAudit = await anonClient.from('content_review_audit_logs').select('id').limit(5);
  assert.equal(anonItems.data?.length ?? 0, 0);
  assert.equal(anonAudit.data?.length ?? 0, 0);

  // Verify no DELETE/PUT audit log endpoint exists
  const delAuditApi = await reqJson(contentAdminApp, 'DELETE', '/api/admin/content-review/audit-logs');
  assert.equal(delAuditApi.status, 404, 'Audit log deletion endpoint must not exist');

  evidence.security = { rbacMatrix, anonItemsVisible: anonItems.data?.length ?? 0, anonAuditVisible: anonAudit.data?.length ?? 0, deleteAuditApiStatus: delAuditApi.status };
});

await runTest('6. Isolated Workflow Validation (Wave 10 fixture only; 0 historical items touched; 0 published; DB audit immutability verified)', async () => {
  const b49: ExpansionBatch = JSON.parse(
    fs.readFileSync(path.join(BATCHES_DIR, 'batch_49_grade6_core_wave10_backfilled.json'), 'utf-8')
  );
  const srcLesson = b49.lessons[0]; // exp-g6-math-u10
  const runTag = Date.now().toString(36);
  const fixApprove = `audit-gate-fixture-w10val-${runTag}-approve`;
  const fixReject = `audit-gate-fixture-w10val-${runTag}-reject`;
  const fixCorr = `audit-gate-fixture-w10val-${runTag}-corr`;

  const mk = (id: string): ContentReviewItem => {
    const base = mapExpansionLessonToReviewItem(srcLesson, { mathOraclesChecked: 10, mathOraclesPassed: 10 });
    return {
      ...base,
      id,
      topicTitle: `[TEST FIXTURE — NOT REAL REVIEW] ${srcLesson.title}`,
      content: {
        ...base.content,
        title: `[TEST FIXTURE — NOT REAL REVIEW] ${srcLesson.title}`,
        isTestFixture: true
      } as any,
      provenance: {
        ...base.provenance,
        model: 'test-fixture-isolated'
      }
    };
  };
  const createdFixtureIds = [fixApprove, fixReject, fixCorr];
  await reviewRepo.upsertItem(mk(fixApprove));
  await reviewRepo.upsertItem(mk(fixReject));
  await reviewRepo.upsertItem(mk(fixCorr));

  try {

  // 1) Approve without publishing + block content_admin publish (403)
  const a1 = await reqJson(contentAdminApp, 'POST', `/api/admin/content-review/items/${fixApprove}/approve`, {
    note: 'Validated Wave 10 Grade 6 Angles fixture without publishing'
  });
  assert.equal(a1.status, 200);
  assert.equal(a1.json.item.status, 'APPROVED');
  assert.equal(a1.json.item.publishedVersion, null);
  const pubBlock = await reqJson(contentAdminApp, 'POST', `/api/admin/content-review/items/${fixApprove}/publish`);
  assert.equal(pubBlock.status, 403);

  // 2) Reject with mandatory reason + block approve/publish from REJECTED
  const badRej = await reqJson(contentAdminApp, 'POST', `/api/admin/content-review/items/${fixReject}/reject`, { reason: 'no' });
  assert.equal(badRej.status, 400);
  const r1 = await reqJson(contentAdminApp, 'POST', `/api/admin/content-review/items/${fixReject}/reject`, {
    reason: 'Angles diagram explanation requires clearer transversal reference on fixture'
  });
  assert.equal(r1.status, 200);
  assert.equal(r1.json.item.status, 'REJECTED');
  const apprFromRej = await reqJson(contentAdminApp, 'POST', `/api/admin/content-review/items/${fixReject}/approve`);
  assert.equal(apprFromRej.status, 400);

  // 3) Request correction -> block direct approve -> Resubmit v2 -> Approve v2
  const c1 = await reqJson(contentAdminApp, 'POST', `/api/admin/content-review/items/${fixCorr}/request-correction`, {
    feedback: 'Clarify co-interior angles sum to 180 degrees along parallel SGR rails'
  });
  assert.equal(c1.status, 200);
  assert.equal(c1.json.item.status, 'REVISION_REQUIRED');
  const apprBlocked = await reqJson(contentAdminApp, 'POST', `/api/admin/content-review/items/${fixCorr}/approve`);
  assert.equal(apprBlocked.status, 400);

  const resub = await reqJson(contentAdminApp, 'POST', `/api/admin/content-review/items/${fixCorr}/resubmit`, {
    content: { explanation: `${srcLesson.explanation} Co-interior angles between parallel rails add up to 180°.` },
    note: 'Added explicit co-interior angle sum note for Kenyan Grade 6 learners'
  });
  assert.equal(resub.status, 200);
  assert.equal(resub.json.item.status, 'PENDING_ADMIN_REVIEW');
  assert.equal(resub.json.item.currentVersion, 2);

  const a2 = await reqJson(contentAdminApp, 'POST', `/api/admin/content-review/items/${fixCorr}/approve`, {
    note: 'Approved corrected v2 Wave 10 fixture'
  });
  assert.equal(a2.status, 200);
  assert.equal(a2.json.item.status, 'APPROVED');

  // Verify revision snapshots & immutable audit trail
  const det = await reqJson(contentAdminApp, 'GET', `/api/admin/content-review/items/${fixCorr}`);
  assert.equal(det.json.versions.length, 2);
  const auditId = det.json.auditLogs[0].id;
  const mutAudit = await svcClient.from('content_review_audit_logs').update({ reason: 'TAMPER' }).eq('id', auditId);
  const delAudit = await svcClient.from('content_review_audit_logs').delete().eq('id', auditId);
  assert.ok(mutAudit.error && delAudit.error, 'DB immutability triggers must block audit UPDATE/DELETE');

  evidence.workflow = {
    approveWithoutPublish: { status: a1.json.item.status, publishedVersion: a1.json.item.publishedVersion, contentAdminPublishHttp: pubBlock.status },
    rejectTransition: { shortReasonHttp: badRej.status, finalStatus: r1.json.item.status, approveFromRejectedHttp: apprFromRej.status },
    correctionResubmitApprove: { afterRequest: c1.json.item.status, blockedApproveHttp: apprBlocked.status, afterResubmitStatus: resub.json.item.status, afterResubmitVersion: resub.json.item.currentVersion, finalStatus: a2.json.item.status, versionSnapshots: det.json.versions.length, auditActions: det.json.auditLogs.map((x: any) => x.action), dbAuditUpdateBlocked: Boolean(mutAudit.error), dbAuditDeleteBlocked: Boolean(delAudit.error) }
  };
  } finally {
    // Attempt cleanup of own fixtures (note: DB trigger on content_review_versions ON DELETE RESTRICT
    // blocks deleting items that have immutable version snapshots unless purged via controlled SQL).
    const cleanupResults: Array<{ id: string; deleted: boolean; note?: string }> = [];
    for (const fid of createdFixtureIds) {
      const { error: delErr } = await svcClient.from('content_review_items').delete().eq('id', fid);
      cleanupResults.push({ id: fid, deleted: !delErr, ...(delErr ? { note: delErr.message } : {}) });
    }
    evidence.fixtureCleanup = cleanupResults;
  }
});

await runTest('7. Post-Validation Data Integrity: 268 curriculum items untouched PENDING, 0 published, 0 learner/anon leaks', async () => {
  const { data: rows, error } = await svcClient.from('content_review_items').select('id,status,content_payload,quality_checks');
  assert.ifError(error);
  const expRows = (rows || []).filter(r => r.id.startsWith('exp-'));
  const pilotRows = (rows || []).filter(r => r.id.startsWith('pilot-'));
  const published = (rows || []).filter(r => r.status === 'PUBLISHED');
  assert.equal(expRows.length, 250);
  assert.equal(pilotRows.length, 18);
  assert.equal(published.length, 0);
  for (const r of [...expRows, ...pilotRows]) {
    assert.equal(r.status, 'PENDING_ADMIN_REVIEW', `Historical item ${r.id} was altered!`);
  }
  const expQs = expRows.reduce((s, r) => s + ((r.content_payload?.practiceQuestions || []).length), 0);
  const mathSum = expRows.reduce((s, r) => s + Number(r.quality_checks?.math_oracles_passed || 0), 0);
  assert.equal(expQs, 2500);
  assert.equal(mathSum, 570);

  for (const g of ['grade-3', 'grade-4', 'grade-5', 'grade-6', 'grade-7']) {
    const pub = await learnerRepo.listPublishedItems('LESSON', g);
    assert.equal(pub.length, 0, `Learner leak detected in ${g}!`);
  }
  const { count: verCnt } = await svcClient.from('content_review_versions').select('*', { count: 'exact', head: true });
  const { count: audCnt } = await svcClient.from('content_review_audit_logs').select('*', { count: 'exact', head: true });
  evidence.postIntegrity = {
    totalRows: (rows || []).length,
    curriculumPending: expRows.length + pilotRows.length,
    expansionLessons: expRows.length,
    expansionQuestions: expQs,
    pilotLessons: pilotRows.length,
    mathOraclesPassedInDb: mathSum,
    publishedCount: published.length,
    versionsCount: verCnt,
    auditLogsCount: audCnt,
    learnerLeaks: 0
  };
});

fs.writeFileSync(
  path.join(ROOT, 'docs/content/expansion/admin-gate-w1-10-evidence.json'),
  JSON.stringify({ generatedAt: new Date().toISOString(), passed, failed, evidence }, null, 2)
);

console.log(`\nResult: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
