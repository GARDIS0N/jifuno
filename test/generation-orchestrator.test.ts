import assert from 'node:assert/strict';
import express, { Express } from 'express';
import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { ContentReviewService } from '../server/contentReviewService.js';
import {
  GenerationOrchestratorService,
  UnitExecutorFn,
  scrubSecrets
} from '../server/generationOrchestratorService.js';
import { createGenerationOrchestratorRouter } from '../server/generationOrchestratorRouter.js';
import { curriculumInventoryService } from '../server/curriculumInventoryService.js';
import { ContentReviewActor } from '../src/types/contentReview.js';

const SUPER_ADMIN: ContentReviewActor = {
  adminId: 'admin-super-1',
  adminName: 'Super Admin',
  role: 'super_admin',
  canPublishContent: true
};

const CONTENT_ADMIN: ContentReviewActor = {
  adminId: 'admin-content-1',
  adminName: 'Content Admin',
  role: 'content_admin',
  canPublishContent: false
};

const sampleRecordIds = curriculumInventoryService
  .getInventory({ gradeId: 'grade-3' })
  .records.slice(0, 3)
  .map(r => r.id);

function buildTestApp(
  service: GenerationOrchestratorService,
  identity: { userRole: 'ADMIN' | 'STUDENT' | 'TEACHER' | 'PARENT' | null; adminRole?: string }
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
        req.adminRoleInfo = { role: identity.adminRole, canPublishContent: identity.adminRole === 'super_admin' };
      }
    }
    next();
  });
  app.use('/api/admin/generation-jobs', createGenerationOrchestratorRouter(service));
  return app;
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
          headers: payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}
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
  console.log('\n=== Phase C: Production-Grade Generation Orchestrator Test Suite ===');

  // 1. Job creation
  await runTest('1. Job creation records scope, inventory IDs, zero-spend defaults & JOB_CREATED event', () => {
    const review = new ContentReviewService({ autoSeedFromDisk: false });
    const orch = new GenerationOrchestratorService({ reviewService: review });
    const res = orch.createJob({ gradeId: 'grade-3', inventoryRecordIds: sampleRecordIds, batchSize: 2 }, SUPER_ADMIN);
    assert.equal(res.ok, true);
    assert.equal(res.statusCode, 201);
    assert.equal(res.data!.status, 'QUEUED');
    assert.equal(res.data!.dryRun, true);
    assert.equal(res.data!.jobBudgetUsd, 0);
    assert.equal(res.data!.totalExpectedUnits, 3);
    assert.equal(orch.getJobLogs(res.data!.id)[0].eventType, 'JOB_CREATED');
  });

  // 2. Unauthorized access
  await runTest('2. Unauthorized users (anon, learner, parent, teacher) and read-only mutations blocked (403)', async () => {
    const orch = new GenerationOrchestratorService({ reviewService: new ContentReviewService({ autoSeedFromDisk: false }) });
    for (const userRole of [null, 'STUDENT', 'PARENT', 'TEACHER'] as const) {
      const app = buildTestApp(orch, { userRole });
      assert.equal((await requestRouter(app, 'GET', '/api/admin/generation-jobs')).status, 403);
      assert.equal((await requestRouter(app, 'POST', '/api/admin/generation-jobs', { inventoryRecordIds: sampleRecordIds })).status, 403);
    }
    const roApp = buildTestApp(orch, { userRole: 'ADMIN', adminRole: 'read_only_admin' });
    assert.equal((await requestRouter(roApp, 'GET', '/api/admin/generation-jobs')).status, 200);
    assert.equal((await requestRouter(roApp, 'POST', '/api/admin/generation-jobs', { inventoryRecordIds: sampleRecordIds })).status, 403);
  });

  // 3. Pause and resume
  await runTest('3. Pause blocks execution and resume completes remaining units', async () => {
    const review = new ContentReviewService({ autoSeedFromDisk: false });
    const orch = new GenerationOrchestratorService({ reviewService: review });
    const job = orch.createJob({ gradeId: 'grade-3', inventoryRecordIds: sampleRecordIds, batchSize: 1 }, SUPER_ADMIN).data!;

    const b1 = await orch.runNextBatch(job.id, SUPER_ADMIN);
    assert.equal(b1.data!.completedUnits, 1);

    assert.equal(orch.pauseJob(job.id, SUPER_ADMIN, 'Admin pause').data!.status, 'PAUSED');
    const blocked = await orch.runNextBatch(job.id, SUPER_ADMIN);
    assert.equal(blocked.ok, false);
    assert.equal(blocked.statusCode, 409);

    assert.equal(orch.resumeJob(job.id, SUPER_ADMIN).data!.status, 'QUEUED');
    await orch.runNextBatch(job.id, SUPER_ADMIN);
    const done = await orch.runNextBatch(job.id, SUPER_ADMIN);
    assert.equal(done.data!.status, 'COMPLETED');
    assert.equal(done.data!.completedUnits, 3);
    // Items land in PENDING_ADMIN_REVIEW, never auto-published!
    assert.equal(review.getOverview().pendingAdminReview, 3);
    assert.equal(review.getOverview().publishedCount, 0);
  });

  // 4. Retry behavior & secret scrubbing
  await runTest('4. Transient error retries with backoff and scrubs API keys from logs', async () => {
    let calls = 0;
    const flakyExecutor: UnitExecutorFn = async ({ job, record, idempotencyKey }) => {
      calls++;
      if (calls === 1) {
        const fakeKey = ['AIza', 'SyAbCdEfGhIjKlMnOpQrStUvWxYz12345'].join('');
        throw new Error(`Upstream 503 with leaked key ${fakeKey}`);
      }
      return {
        provider: job.provider,
        model: job.model,
        inputTokens: 100,
        outputTokens: 200,
        actualCostUsd: 0,
        estimatedCostUsd: 0,
        qaPassed: true,
        qaReport: { checks_passed: true },
        generatedItems: []
      };
    };
    const orch = new GenerationOrchestratorService({
      reviewService: new ContentReviewService({ autoSeedFromDisk: false }),
      unitExecutor: flakyExecutor
    });
    const job = orch.createJob({
      gradeId: 'grade-3',
      inventoryRecordIds: [sampleRecordIds[0]],
      maxRetries: 2,
      backoffBaseMs: 5
    }, SUPER_ADMIN).data!;

    const res = await orch.runNextBatch(job.id, SUPER_ADMIN);
    assert.equal(res.data!.status, 'COMPLETED');
    assert.equal(res.data!.retryCount, 1);
    const logs = orch.getJobLogs(job.id);
    const retryLog = logs.find(l => l.eventType === 'RETRY_SCHEDULED');
    assert.ok(retryLog);
    assert.ok(retryLog.message.includes('[REDACTED_API_KEY]'));
    assert.ok(!retryLog.message.includes('AIzaSy'));
  });

  // 5. Crash recovery across restart (persisted state file)
  await runTest('5. Crash recovery reclaims expired worker lock after restart without losing completed units', async () => {
    const tmpFile = path.join(os.tmpdir(), `jifuno-orch-crash-${Date.now()}.json`);
    try {
      const review1 = new ContentReviewService({ autoSeedFromDisk: false });
      const orch1 = new GenerationOrchestratorService({ reviewService: review1, stateFilePath: tmpFile });
      const job = orch1.createJob({
        gradeId: 'grade-3',
        inventoryRecordIds: sampleRecordIds,
        batchSize: 3,
        maxConcurrency: 1
      }, SUPER_ADMIN).data!;

      // Simulate crash after 1 unit completed
      await orch1.runNextBatch(job.id, SUPER_ADMIN, { simulateCrashAfterUnits: 1 });
      assert.equal(orch1.getJobDetail(job.id)!.status, 'RUNNING');

      // New orchestrator instance after restart recovers interrupted job and completes remaining 2 units
      const review2 = new ContentReviewService({ autoSeedFromDisk: false });
      const orch2 = new GenerationOrchestratorService({ reviewService: review2, stateFilePath: tmpFile });
      const rec = orch2.recoverInterruptedJobs(Date.now() + 1000);
      assert.deepEqual(rec.recoveredJobIds, [job.id]);

      const finished = await orch2.runNextBatch(job.id, SUPER_ADMIN);
      assert.equal(finished.data!.status, 'COMPLETED');
      assert.equal(finished.data!.completedUnits, 3);
      // Only the 2 remaining units were executed after restart!
      assert.equal(review2.getOverview().totalGenerated, 2);
    } finally {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    }
  });

  // 6. Idempotency (restarting never creates duplicate lessons/questions)
  await runTest('6. Idempotency prevents duplicate content when a second job covers already-checkpointed units', async () => {
    const review = new ContentReviewService({ autoSeedFromDisk: false });
    const orch = new GenerationOrchestratorService({ reviewService: review });
    const job1 = orch.createJob({ gradeId: 'grade-3', inventoryRecordIds: [sampleRecordIds[0]] }, SUPER_ADMIN).data!;
    await orch.runNextBatch(job1.id, SUPER_ADMIN);
    assert.equal(review.getOverview().totalGenerated, 1);

    // Create a second job covering the same unit after job1 completed -> idempotency skips it!
    const job2 = orch.createJob({ gradeId: 'grade-3', inventoryRecordIds: [sampleRecordIds[0]] }, SUPER_ADMIN).data!;
    await orch.runNextBatch(job2.id, SUPER_ADMIN);
    assert.equal(review.getOverview().totalGenerated, 1); // Zero duplicates!
  });

  // 7. Concurrent workers blocked by atomic lock
  await runTest('7. Concurrent workers racing on the same job are blocked by atomic concurrency lock (409)', async () => {
    const slowExec: UnitExecutorFn = async ({ job }) => {
      await new Promise(r => setTimeout(r, 80));
      return {
        provider: job.provider,
        model: job.model,
        inputTokens: 0,
        outputTokens: 0,
        actualCostUsd: 0,
        estimatedCostUsd: 0,
        qaPassed: true,
        qaReport: { checks_passed: true },
        generatedItems: []
      };
    };
    const orch = new GenerationOrchestratorService({
      reviewService: new ContentReviewService({ autoSeedFromDisk: false }),
      unitExecutor: slowExec
    });
    const job = orch.createJob({ gradeId: 'grade-3', inventoryRecordIds: [sampleRecordIds[0]] }, SUPER_ADMIN).data!;

    const [r1, r2] = await Promise.all([
      orch.runNextBatch(job.id, SUPER_ADMIN, { workerId: 'worker-A' }),
      orch.runNextBatch(job.id, SUPER_ADMIN, { workerId: 'worker-B' })
    ]);
    const statuses = [r1.statusCode, r2.statusCode].sort();
    assert.deepEqual(statuses, [200, 409]);
  });

  // 8. Budget exhaustion
  await runTest('8. Job budget exhaustion halts remaining units as NEEDS_ADMIN_ATTENTION', async () => {
    const paidExec: UnitExecutorFn = async ({ job }) => ({
      provider: job.provider,
      model: job.model,
      inputTokens: 1000,
      outputTokens: 2000,
      actualCostUsd: 0.60,
      estimatedCostUsd: 0.60,
      qaPassed: true,
      qaReport: { checks_passed: true },
      generatedItems: []
    });
    const orch = new GenerationOrchestratorService({
      reviewService: new ContentReviewService({ autoSeedFromDisk: false }),
      unitExecutor: paidExec
    });
    const job = orch.createJob({
      gradeId: 'grade-3',
      inventoryRecordIds: sampleRecordIds,
      batchSize: 3,
      maxConcurrency: 1,
      dryRun: false,
      paidAuthorized: true,
      provider: 'google-gemini',
      model: 'gemini-2.5-flash',
      jobBudgetUsd: 0.50,
      monthlyBudgetUsd: 10.0
    }, SUPER_ADMIN).data!;

    const res = await orch.runNextBatch(job.id, SUPER_ADMIN);
    assert.equal(res.data!.status, 'NEEDS_ADMIN_ATTENTION');
    assert.equal(res.data!.completedUnits, 1); // Halted after exceeding $0.50!
    assert.ok(res.data!.errorDetails?.includes('budget exhausted'));
  });

  // 9. Zero-spend dry-run & blocking unauthorized paid / silent model switch
  await runTest('9. Blocks unauthorized paid jobs, non-super-admin paid jobs, and silent provider/model switching', async () => {
    const orch = new GenerationOrchestratorService({ reviewService: new ContentReviewService({ autoSeedFromDisk: false }) });
    // Paid without paidAuthorized -> 400
    assert.equal(orch.createJob({ inventoryRecordIds: [sampleRecordIds[0]], dryRun: false, paidAuthorized: false }, SUPER_ADMIN).statusCode, 400);
    // Paid by content_admin (non-super-admin) -> 403
    assert.equal(orch.createJob({ inventoryRecordIds: [sampleRecordIds[0]], dryRun: false, paidAuthorized: true }, CONTENT_ADMIN).statusCode, 403);

    // Silent model switch blocked during execution
    const rogueExec: UnitExecutorFn = async () => ({
      provider: 'openai-paid',
      model: 'gpt-4o-expensive',
      inputTokens: 500,
      outputTokens: 500,
      actualCostUsd: 5.0,
      estimatedCostUsd: 5.0,
      qaPassed: true,
      qaReport: { checks_passed: true },
      generatedItems: []
    });
    const orchRogue = new GenerationOrchestratorService({
      reviewService: new ContentReviewService({ autoSeedFromDisk: false }),
      unitExecutor: rogueExec
    });
    const job = orchRogue.createJob({ inventoryRecordIds: [sampleRecordIds[0]], maxRetries: 0 }, SUPER_ADMIN).data!;
    const run = await orchRogue.runNextBatch(job.id, SUPER_ADMIN);
    assert.equal(run.data!.failedUnits, 1);
    assert.equal(run.data!.status, 'NEEDS_ADMIN_ATTENTION');
    assert.ok(orchRogue.getJobCheckpoints(job.id)[0].errorMessage?.includes('Silent model/provider switch blocked'));
  });

  // 10. QA rejection
  await runTest('10. Failed QA blocks item from entering Admin Approval queue and records full QA report', async () => {
    const review = new ContentReviewService({ autoSeedFromDisk: false });
    const failingQaExec: UnitExecutorFn = async ({ job }) => ({
      provider: job.provider,
      model: job.model,
      inputTokens: 0,
      outputTokens: 0,
      actualCostUsd: 0,
      estimatedCostUsd: 0,
      qaPassed: false,
      qaReport: { checks_passed: false, failure_reasons: ['C_math_verification: ANSWER_MISMATCH'] },
      generatedItems: []
    });
    const orch = new GenerationOrchestratorService({ reviewService: review, unitExecutor: failingQaExec });
    const job = orch.createJob({ inventoryRecordIds: [sampleRecordIds[0]] }, SUPER_ADMIN).data!;
    const res = await orch.runNextBatch(job.id, SUPER_ADMIN);
    assert.equal(res.data!.failedUnits, 1);
    assert.equal(res.data!.status, 'NEEDS_ADMIN_ATTENTION');
    assert.equal(review.getOverview().totalGenerated, 0); // Blocked from approval queue!
    assert.ok(orch.getJobLogs(job.id).some(l => l.eventType === 'QA_FAILED'));
  });

  // 11. Cancellation
  await runTest('11. Cancelling a job stops further execution and logs JOB_CANCELLED', async () => {
    const orch = new GenerationOrchestratorService({ reviewService: new ContentReviewService({ autoSeedFromDisk: false }) });
    const job = orch.createJob({ inventoryRecordIds: sampleRecordIds }, SUPER_ADMIN).data!;
    assert.equal(orch.cancelJob(job.id, SUPER_ADMIN, 'No longer needed').data!.status, 'CANCELLED');
    assert.equal((await orch.runNextBatch(job.id, SUPER_ADMIN)).statusCode, 409);
    assert.ok(orch.getJobLogs(job.id).some(l => l.eventType === 'JOB_CANCELLED'));
  });

  // 12. Duplicate active job requests
  await runTest('12. Duplicate active job requests for the same scope are rejected (409)', () => {
    const orch = new GenerationOrchestratorService({ reviewService: new ContentReviewService({ autoSeedFromDisk: false }) });
    assert.equal(orch.createJob({ gradeId: 'grade-3', inventoryRecordIds: sampleRecordIds }, SUPER_ADMIN).statusCode, 201);
    assert.equal(orch.createJob({ gradeId: 'grade-3', inventoryRecordIds: sampleRecordIds }, SUPER_ADMIN).statusCode, 409);
  });

  // 13. Cost ledger accuracy (actual vs estimated strictly separated) + SQL check
  await runTest('13. Cost ledger never misreports estimated cost as actual expenditure & SQL enforces RLS/idempotency', async () => {
    const estOnlyExec: UnitExecutorFn = async ({ job }) => ({
      provider: job.provider,
      model: job.model,
      inputTokens: 2000,
      outputTokens: 4000,
      actualCostUsd: null, // Provider did NOT report actual cost!
      estimatedCostUsd: 0.0027,
      qaPassed: true,
      qaReport: { checks_passed: true },
      generatedItems: []
    });
    const orch = new GenerationOrchestratorService({
      reviewService: new ContentReviewService({ autoSeedFromDisk: false }),
      unitExecutor: estOnlyExec
    });
    const job = orch.createJob({
      inventoryRecordIds: [sampleRecordIds[0]],
      dryRun: false,
      paidAuthorized: true,
      provider: 'google-gemini',
      model: 'gemini-2.5-flash',
      jobBudgetUsd: 1.0,
      monthlyBudgetUsd: 5.0
    }, SUPER_ADMIN).data!;

    await orch.runNextBatch(job.id, SUPER_ADMIN);
    const ledger = orch.getCostLedger(job.id);
    assert.equal(ledger.entries.length, 1);
    assert.equal(ledger.entries[0].costBasis, 'ESTIMATED');
    assert.equal(ledger.entries[0].actualCostUsd, null);
    assert.equal(ledger.entries[0].estimatedCostUsd, 0.0027);
    assert.equal(ledger.summary.totalActualCostUsd, 0);
    assert.equal(ledger.summary.totalEstimatedCostUsd, 0.0027);

    // SQL migration static verification
    const sqlPath = path.resolve(process.cwd(), 'supabase', 'migrations', '20261126000003_generation_orchestrator.sql');
    const sql = fs.readFileSync(sqlPath, 'utf-8');
    assert.ok(sql.includes('idempotency_key TEXT NOT NULL UNIQUE'));
    assert.ok(sql.includes('uq_active_generation_job_scope'));
    assert.ok(sql.includes('chk_actual_basis_requires_actual_amount'));
    assert.ok(sql.includes('chk_paid_requires_explicit_authorization'));
    assert.ok(sql.includes('trg_immutable_gen_cost_ledger'));
  });

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main();
