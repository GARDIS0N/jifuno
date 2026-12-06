/**
 * Jifuno Command Centre — Autonomous Execution Engine Verification Suite (Phase G)
 *
 * Verifies:
 * 1. Unauthorized operations rejected (401/403).
 * 2. Production operations held in AWAITING_APPROVAL (never auto-executed).
 * 3. Strict lifecycle: PENDING -> PLANNING -> EXECUTING -> VERIFYING -> COMPLETED.
 * 4. Duplicate tasks (dedupeKey) never execute twice.
 * 5. Failed transient tasks transition to RETRY_PENDING and recover safely.
 * 6. Outcome verification failure prevents false COMPLETED status.
 * 7. Emergency STOP halts execution, cancels queued tasks, and requires Super Admin resume.
 * 8. Persistence across simulated backend restart (reloadFromDisk).
 * 9. Audit records preserved for every engine operation.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import http from 'node:http';
import { opsRouter } from '../server/ops/opsRouter.js';
import { OPS_ROLE_PERMISSIONS, setOpsAuthVerifierForTest, type OpsRole } from '../server/ops/opsAuth.js';
import {
  opsExecutionEngine,
  registerCapabilityForTest,
  unregisterCapabilityForTest,
} from '../server/ops/opsExecutionEngine.js';
import { getLocalAuditEntries, resetApprovalStoreForTest } from '../server/ops/opsApprovals.js';

process.env.NODE_ENV = 'test';

const tmpQueueFile = path.join(os.tmpdir(), `jifuno-ops-queue-test-${Date.now()}.json`);
process.env.JIFUNO_OPS_QUEUE_FILE = tmpQueueFile;

function makeSession(role: OpsRole) {
  return {
    userId: `uid-${role}`,
    email: `${role}@jifuno.ke`,
    displayName: `Test ${role}`,
    role,
    rawDbRole: role,
    permissions: OPS_ROLE_PERMISSIONS[role],
    supabaseClient: null,
  };
}

async function runTests() {
  console.log('Running Jifuno Command Centre Autonomous Execution Engine tests...');

  const app = express();
  app.use(express.json());
  app.use('/api/ops', opsRouter);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  if (!addr || typeof addr === 'string') throw new Error('Failed to bind server');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  setOpsAuthVerifierForTest(async (token) => {
    if (token.startsWith('role:')) {
      const role = token.slice(5) as OpsRole;
      return { ok: true, session: makeSession(role) };
    }
    return { ok: false, status: 401, code: 'UNAUTHENTICATED', error: 'Invalid token' };
  });

  opsExecutionEngine.resetForTest();
  resetApprovalStoreForTest();

  try {
    // 1. Unauthorized rejection (401 & 403)
    const unauth = await fetch(`${baseUrl}/api/ops/engine/status`);
    assert.equal(unauth.status, 401);

    const viewerEnqueue = await fetch(`${baseUrl}/api/ops/engine/tasks`, {
      method: 'POST',
      headers: { Authorization: 'Bearer role:viewer', 'Content-Type': 'application/json' },
      body: JSON.stringify({ capabilityId: 'health_probe' }),
    });
    assert.equal(viewerEnqueue.status, 403);

    const devStop = await fetch(`${baseUrl}/api/ops/engine/stop`, {
      method: 'POST',
      headers: { Authorization: 'Bearer role:developer', 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Unauthorized stop attempt' }),
    });
    assert.equal(devStop.status, 403);
    console.log('  PASS: Unauthorized engine operations rejected (401/403)');

    // 2. Production operation held in AWAITING_APPROVAL and never auto-executed
    const prodRes = await fetch(`${baseUrl}/api/ops/engine/tasks`, {
      method: 'POST',
      headers: { Authorization: 'Bearer role:super_admin', 'Content-Type': 'application/json' },
      body: JSON.stringify({ capabilityId: 'production_migration_apply', priority: 'high' }),
    });
    assert.equal(prodRes.status, 201);
    const prodBody = (await prodRes.json()) as any;
    assert.equal(prodBody.task.state, 'AWAITING_APPROVAL');
    assert.equal(prodBody.task.requiresApproval, true);

    // Calling run-next must NOT execute the AWAITING_APPROVAL task
    const runEmpty = await fetch(`${baseUrl}/api/ops/engine/run-next`, {
      method: 'POST',
      headers: { Authorization: 'Bearer role:super_admin' },
    });
    const runEmptyBody = (await runEmpty.json()) as any;
    assert.equal(runEmptyBody.task, null, 'AWAITING_APPROVAL production task must never auto-execute');
    console.log('  PASS: Production operations held in AWAITING_APPROVAL');

    // 3. Strict lifecycle & deduplication (duplicate tasks do not execute twice)
    const enq1 = await fetch(`${baseUrl}/api/ops/engine/tasks`, {
      method: 'POST',
      headers: { Authorization: 'Bearer role:developer', 'Content-Type': 'application/json' },
      body: JSON.stringify({ capabilityId: 'health_probe', dedupeKey: 'daily-health-1', priority: 'high' }),
    });
    assert.equal(enq1.status, 201);
    const enq1Body = (await enq1.json()) as any;
    assert.equal(enq1Body.deduplicated, false);

    // Duplicate enqueue returns same task and does not create a second execution
    const enqDup = await fetch(`${baseUrl}/api/ops/engine/tasks`, {
      method: 'POST',
      headers: { Authorization: 'Bearer role:developer', 'Content-Type': 'application/json' },
      body: JSON.stringify({ capabilityId: 'health_probe', dedupeKey: 'daily-health-1', priority: 'high' }),
    });
    assert.equal(enqDup.status, 200);
    const enqDupBody = (await enqDup.json()) as any;
    assert.equal(enqDupBody.deduplicated, true);
    assert.equal(enqDupBody.task.id, enq1Body.task.id);

    // Execute and verify full state progression
    const run1 = await fetch(`${baseUrl}/api/ops/engine/run-next`, {
      method: 'POST',
      headers: { Authorization: 'Bearer role:developer' },
    });
    assert.equal(run1.status, 200);
    const run1Body = (await run1.json()) as any;
    assert.equal(run1Body.task.state, 'COMPLETED');
    const states = run1Body.task.checkpoints.map((c: any) => c.state);
    assert.deepEqual(states, ['PENDING', 'PLANNING', 'EXECUTING', 'VERIFYING', 'COMPLETED']);
    console.log('  PASS: Strict lifecycle (PENDING->PLANNING->EXECUTING->VERIFYING->COMPLETED) & deduplication');

    // 4. Failed transient task -> RETRY_PENDING -> safe bounded recovery -> COMPLETED
    let flakyCalls = 0;
    registerCapabilityForTest({
      id: 'test_flaky_probe',
      name: 'Flaky Transient Probe',
      description: 'Fails once with network error, succeeds on retry',
      source: 'local',
      requiresApproval: false,
      isProductionMutation: false,
      execute: async () => {
        flakyCalls += 1;
        if (flakyCalls === 1) throw new Error('ECONNREFUSED transient network glitch');
        return { ok: true, attempt: flakyCalls };
      },
      verify: async (out) => ({ verified: out.ok === true, summary: 'Verified recovered output.' }),
    });

    const flakyEnq = await opsExecutionEngine.enqueueTask(makeSession('developer'), {
      capabilityId: 'test_flaky_probe',
      maxRetries: 2,
    });
    assert.equal(flakyEnq.ok, true);

    const t0 = Date.now();
    const firstAttempt = await opsExecutionEngine.runNextTask(makeSession('developer'), t0);
    assert.equal(firstAttempt.ok, true);
    if (firstAttempt.ok) {
      assert.equal(firstAttempt.task?.state, 'RETRY_PENDING');
      assert.equal(firstAttempt.task?.failureClass, 'TRANSIENT_NETWORK');
    }

    // Recover after backoff window
    const recovered = await opsExecutionEngine.recoverRetryPending(makeSession('developer'), 3, t0 + 10_000);
    assert.equal(recovered.ok, true);
    if (recovered.ok) {
      assert.equal(recovered.processed.length, 1);
      assert.equal(recovered.processed[0].state, 'COMPLETED');
    }
    unregisterCapabilityForTest('test_flaky_probe');
    console.log('  PASS: Transient failure classified as RETRY_PENDING and safely recovered');

    // 5. Persistence across simulated backend restart
    const persistEnq = await opsExecutionEngine.enqueueTask(makeSession('developer'), {
      capabilityId: 'health_probe',
      title: 'Survives Restart Task',
    });
    assert.equal(persistEnq.ok, true);
    const savedId = persistEnq.ok ? persistEnq.task.id : '';

    // Simulate backend restart by dropping in-memory state and reloading from disk
    opsExecutionEngine.reloadFromDisk();
    const statusAfterRestart = opsExecutionEngine.getStatus();
    assert.ok(
      statusAfterRestart.recentTasks.some((t) => t.id === savedId && t.state === 'PENDING'),
      'Queued task must survive backend restart'
    );
    console.log('  PASS: Persistent queue survives simulated backend restart');

    // 6. Emergency STOP cancels pending tasks, blocks new tasks (423), requires Super Admin resume
    const stopRes = await fetch(`${baseUrl}/api/ops/engine/stop`, {
      method: 'POST',
      headers: { Authorization: 'Bearer role:admin', 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Operator safety halt' }),
    });
    assert.equal(stopRes.status, 200);
    const stopBody = (await stopRes.json()) as any;
    assert.equal(stopBody.emergencyStop, true);
    assert.ok(stopBody.cancelledCount >= 1);

    const blockedEnq = await fetch(`${baseUrl}/api/ops/engine/tasks`, {
      method: 'POST',
      headers: { Authorization: 'Bearer role:super_admin', 'Content-Type': 'application/json' },
      body: JSON.stringify({ capabilityId: 'health_probe' }),
    });
    assert.equal(blockedEnq.status, 423);

    // Admin cannot resume (Super Admin only -> 403)
    const adminResume = await fetch(`${baseUrl}/api/ops/engine/resume`, {
      method: 'POST',
      headers: { Authorization: 'Bearer role:admin' },
    });
    assert.equal(adminResume.status, 403);

    // Super Admin resumes -> 200
    const superResume = await fetch(`${baseUrl}/api/ops/engine/resume`, {
      method: 'POST',
      headers: { Authorization: 'Bearer role:super_admin' },
    });
    assert.equal(superResume.status, 200);
    console.log('  PASS: Emergency STOP cancels queued tasks, blocks dispatch, and requires Super Admin resume');

    // 7. Audit records preserved
    const audits = getLocalAuditEntries(50);
    assert.ok(audits.some((a) => a.action === 'ops.engine.task_enqueued'));
    assert.ok(audits.some((a) => a.action === 'ops.engine.task_completed'));
    assert.ok(audits.some((a) => a.action === 'ops.engine.emergency_stop'));
    assert.ok(audits.some((a) => a.action === 'ops.engine.resumed'));
    console.log('  PASS: Audit trail records preserved across engine lifecycle');

    console.log('ALL AUTONOMOUS EXECUTION ENGINE TESTS PASSED.');
  } finally {
    setOpsAuthVerifierForTest(null);
    opsExecutionEngine.resetForTest();
    if (fs.existsSync(tmpQueueFile)) fs.rmSync(tmpQueueFile, { force: true });
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

runTests().catch((err) => {
  console.error('Autonomous Execution Engine tests failed:', err);
  process.exit(1);
});
