import assert from 'node:assert/strict';
import {
  assertProductionPostgresConfigured,
  GovernancePersistenceError,
  mapPostgresError,
  PostgresContentReviewRepository,
  PostgresGenerationOrchestratorRepository,
  PostgresLearnerPublishedRepository
} from '../server/postgresGovernanceRepository.js';
import { ContentReviewService } from '../server/contentReviewService.js';
import { GenerationOrchestratorService } from '../server/generationOrchestratorService.js';
import { LearnerPublishedContentService } from '../server/learnerPublishedContentService.js';
import { curriculumInventoryService } from '../server/curriculumInventoryService.js';
import { cbeDb } from '../server/cbeDb.js';
import { ContentReviewActor } from '../src/types/contentReview.js';

const STAGING_SUPER_ADMIN: ContentReviewActor = {
  adminId: 'staging-super-admin-01',
  adminName: 'Staging Super Admin',
  role: 'super_admin',
  canPublishContent: true
};

const STAGING_CONTENT_ADMIN: ContentReviewActor = {
  adminId: 'staging-content-admin-01',
  adminName: 'Staging Content Admin',
  role: 'content_admin',
  canPublishContent: false
};

const STAGING_PUBLISHER_ADMIN: ContentReviewActor = {
  adminId: 'staging-publisher-admin-01',
  adminName: 'Staging Publisher Admin',
  role: 'content_admin',
  canPublishContent: true
};

/**
 * Minimal query-capturing mock SupabaseClient to verify exact parameterized
 * filters, fail-closed error mapping, and atomic lock predicates without
 * touching any live or production database.
 */
function createRecordingMockClient(response: { data: any; error: any }) {
  const calls: Array<{ table: string; op: string; filters: Array<[string, ...any[]]> }> = [];
  const client: any = {
    from(table: string) {
      const record = { table, op: '', filters: [] as Array<[string, ...any[]]> };
      calls.push(record);
      const builder: any = {
        select(...args: any[]) { record.op = record.op || 'select'; record.filters.push(['select', ...args]); return builder; },
        insert(payload: any) { record.op = 'insert'; record.filters.push(['insert', payload]); return builder; },
        upsert(payload: any, opts?: any) { record.op = 'upsert'; record.filters.push(['upsert', payload, opts]); return builder; },
        update(payload: any) { record.op = 'update'; record.filters.push(['update', payload]); return builder; },
        eq(col: string, val: any) { record.filters.push(['eq', col, val]); return builder; },
        in(col: string, vals: any[]) { record.filters.push(['in', col, vals]); return builder; },
        not(col: string, op: string, val: any) { record.filters.push(['not', col, op, val]); return builder; },
        or(expr: string) { record.filters.push(['or', expr]); return builder; },
        single() { return Promise.resolve(response); },
        maybeSingle() { return Promise.resolve(response); },
        then(resolve: any) { return Promise.resolve(response).then(resolve); }
      };
      return builder;
    }
  };
  return { client, calls };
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
  console.log('\n=== Phase G: Staging PostgreSQL Adapters & 14-Step E2E Workflow Tests ===');

  await runTest('1. Fail-closed production check refuses silent in-memory fallback when Postgres is unconfigured', () => {
    assert.throws(
      () => assertProductionPostgresConfigured({ NODE_ENV: 'production' }),
      (err: any) => err instanceof GovernancePersistenceError && err.code === 'POSTGRES_REQUIRED_IN_PRODUCTION' && err.httpStatus === 503
    );
    const nonProd = assertProductionPostgresConfigured({ NODE_ENV: 'test' });
    assert.equal(nonProd.mode, 'IN_MEMORY_NON_PROD');
  });

  await runTest('2. Postgres error mapper preserves RLS (42501 -> 403), unique conflict (23505 -> 409), check (23514 -> 400)', () => {
    assert.equal(mapPostgresError({ code: '42501', message: 'permission denied' }, 'test').httpStatus, 403);
    assert.equal(mapPostgresError({ code: '23505', message: 'duplicate key' }, 'test').httpStatus, 409);
    assert.equal(mapPostgresError({ code: '23514', message: 'check failed' }, 'test').httpStatus, 400);
  });

  await runTest('3. PostgresLearnerPublishedRepository strictly filters PUBLISHED + checks_passed + version + reviewer', async () => {
    const { client, calls } = createRecordingMockClient({ data: [], error: null });
    const repo = new PostgresLearnerPublishedRepository(client);
    await repo.listPublishedItems('LESSON', 'grade-7');

    assert.equal(calls.length, 1);
    assert.equal(calls[0].table, 'content_review_items');
    const eqs = calls[0].filters.filter(f => f[0] === 'eq');
    const nots = calls[0].filters.filter(f => f[0] === 'not');
    assert.ok(eqs.some(f => f[1] === 'status' && f[2] === 'PUBLISHED'));
    assert.ok(eqs.some(f => f[1] === 'checks_passed' && f[2] === true));
    assert.ok(nots.some(f => f[1] === 'published_version_id' && f[2] === 'is' && f[3] === null));
    assert.ok(nots.some(f => f[1] === 'reviewer_id' && f[2] === 'is' && f[3] === null));
  });

  await runTest('4. PostgresGenerationOrchestratorRepository atomic job claim & RLS error propagation', async () => {
    const { client, calls } = createRecordingMockClient({ data: [{ id: 'job-1' }], error: null });
    const repo = new PostgresGenerationOrchestratorRepository(client);
    const claimed = await repo.claimJobLockAtomic('job-1', 'worker-1', new Date(Date.now() + 60000).toISOString());
    assert.equal(claimed, true);
    assert.equal(calls[0].table, 'content_generation_jobs');
    assert.ok(calls[0].filters.some(f => f[0] === 'or' && String(f[1]).includes('worker_lock_id.is.null')));

    // RLS denial propagates cleanly as 403 GovernancePersistenceError
    const rlsDenied = createRecordingMockClient({ data: null, error: { code: '42501', message: 'RLS denied' } });
    const reviewRepo = new PostgresContentReviewRepository(rlsDenied.client);
    await assert.rejects(
      () => reviewRepo.listItems(),
      (err: any) => err instanceof GovernancePersistenceError && err.httpStatus === 403
    );
  });

  await runTest('5. Complete 14-Step End-to-End Staging Workflow (Inventory -> Dry-Run -> QA -> Review -> Reject/Approve -> Publish -> Learner API -> Unpublish -> Progress Intact)', async () => {
    // Snapshot learner historical progress before workflow
    const learnerBefore = JSON.stringify(cbeDb.getStudentProfile('student-amina'));

    // Steps 1-2: Select 2 real curriculum inventory records & verify provenance/status
    const g3Records = curriculumInventoryService.getInventory({ gradeId: 'grade-3' }).records.slice(0, 2);
    assert.equal(g3Records.length, 2);
    for (const r of g3Records) {
      assert.equal(r.verification_status, 'BACKFILLED_UNVERIFIED_CITATION'); // Never falsely KICD_VERIFIED!
      assert.ok(r.source_url_or_doc_id);
    }

    // Steps 3-7: Create zero-cost dry-run job, run controlled batch, pass QA, queue for Admin Review
    const reviewSvc = new ContentReviewService({ autoSeedFromDisk: false });
    const orchSvc = new GenerationOrchestratorService({ reviewService: reviewSvc });
    const deliverySvc = new LearnerPublishedContentService(reviewSvc);

    const jobRes = orchSvc.createJob({
      gradeId: 'grade-3',
      inventoryRecordIds: g3Records.map(r => r.id),
      batchSize: 2,
      dryRun: true
    }, STAGING_SUPER_ADMIN);
    assert.equal(jobRes.ok, true);
    assert.equal(jobRes.data!.dryRun, true);
    assert.equal(jobRes.data!.jobBudgetUsd, 0);

    const batchRes = await orchSvc.runNextBatch(jobRes.data!.id, STAGING_SUPER_ADMIN);
    assert.equal(batchRes.ok, true);
    assert.equal(batchRes.data!.status, 'COMPLETED');
    assert.equal(batchRes.data!.completedUnits, 2);
    assert.equal(orchSvc.getCostLedger(jobRes.data!.id).summary.totalActualCostUsd, 0);

    const queuedItems = reviewSvc.listItems({ status: 'PENDING_ADMIN_REVIEW' });
    assert.equal(queuedItems.length, 2);
    assert.equal(deliverySvc.listPublishedLessons().length, 0); // Nothing leaked before publish!

    // Step 8: Reject sample item #1
    const rej = reviewSvc.rejectItem(queuedItems[0].id, STAGING_CONTENT_ADMIN, 'Synthetic staging rejection test');
    assert.equal(rej.ok, true);
    assert.equal(rej.data!.status, 'REJECTED');

    // Step 9: Approve sample item #2 using authenticated content_admin
    const app = reviewSvc.approveItem(queuedItems[1].id, STAGING_CONTENT_ADMIN, 'Staging approval test');
    assert.equal(app.ok, true);
    assert.equal(app.data!.status, 'APPROVED');

    // Unauthorized publish by non-publishing content_admin -> 403
    const unauthPub = reviewSvc.publishItem(queuedItems[1].id, STAGING_CONTENT_ADMIN);
    assert.equal(unauthPub.ok, false);
    assert.equal(unauthPub.statusCode, 403);

    // Step 10: Publish approved item using authorized publishing administrator
    const pub = reviewSvc.publishItem(queuedItems[1].id, STAGING_PUBLISHER_ADMIN);
    assert.equal(pub.ok, true);
    assert.equal(pub.data!.status, 'PUBLISHED');
    assert.ok(pub.data!.publishedVersionId);

    // Step 11: Retrieve published item through learner API service
    const learnerView = deliverySvc.getPublishedLessonById(queuedItems[1].id);
    assert.ok(learnerView);
    assert.equal(learnerView!.governanceOrigin, 'ADMIN_PUBLISHED_GOVERNED');
    assert.equal(deliverySvc.getPublishedLessonById(queuedItems[0].id), null); // Rejected item invisible!

    // Steps 12-13: Unpublish item & confirm learner API can no longer retrieve it
    const epochBefore = deliverySvc.getPublicationEpoch();
    const unpub = reviewSvc.unpublishItem(queuedItems[1].id, STAGING_PUBLISHER_ADMIN, 'Staging unpublish verification');
    assert.equal(unpub.ok, true);
    assert.equal(deliverySvc.getPublishedLessonById(queuedItems[1].id), null);
    assert.ok(deliverySvc.getPublicationEpoch() > epochBefore);

    // Step 14: Confirm learner's historical progress remains 100% intact
    assert.equal(JSON.stringify(cbeDb.getStudentProfile('student-amina')), learnerBefore);
  });

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main();
