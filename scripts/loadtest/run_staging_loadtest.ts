/**
 * Jifuno Staging Load, Concurrency & Resilience Benchmark Runner
 *
 * Executes real concurrent HTTP requests against an isolated local Jifuno Express server:
 *   1. Stage 1: 25 concurrent learners (session check + curriculum + answer check)
 *   2. Stage 2: 50 concurrent learners (session check + curriculum + answer check)
 *   3. Stage 3: 100 concurrent learners (session check + curriculum + answer check)
 *   4. Resilience Check A: Duplicate quiz/session submission idempotency under concurrency
 *   5. Resilience Check B: Rate-limit enforcement under burst traffic (429 Too Many Requests)
 *
 * Outputs structured p50, p95, p99 latencies, throughput (req/s), and error rates.
 */

import express from 'express';
import http from 'node:http';
import { apiRouter } from '../../server/apiRouter.js';
import { runBackup } from '../backup_db.js';
import { runRestore } from '../restore_db.js';

interface StageMetrics {
  concurrency: number;
  totalRequests: number;
  succeeded: number;
  failed: number;
  errorRatePct: number;
  durationMs: number;
  requestsPerSec: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  maxMs: number;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Math.round(sorted[idx] * 100) / 100;
}

async function timedRequest(url: string, init?: RequestInit): Promise<{ status: number; ms: number; body?: any }> {
  const start = performance.now();
  const res = await fetch(url, init);
  const ms = performance.now() - start;
  let body: any = null;
  try {
    body = await res.json();
  } catch {
    // ignore non-json
  }
  return { status: res.status, ms, body };
}

async function runLearnerFlow(baseUrl: string, vuId: number): Promise<{ latencies: number[]; errors: number }> {
  const latencies: number[] = [];
  let errors = 0;
  const headers = {
    'Content-Type': 'application/json',
    'x-learner-id': `load-vu-${vuId}`,
    'x-forwarded-for': `10.20.${Math.floor(vuId / 250)}.${(vuId % 250) + 1}`
  };

  // 1. GET /api/auth/me
  const r1 = await timedRequest(`${baseUrl}/api/auth/me`, { headers });
  latencies.push(r1.ms);
  if (r1.status !== 200) errors++;

  // 2. GET /api/curriculum/grades
  const r2 = await timedRequest(`${baseUrl}/api/curriculum/grades`, { headers });
  latencies.push(r2.ms);
  if (r2.status !== 200) errors++;

  // 3. POST /api/check-answer
  const r3 = await timedRequest(`${baseUrl}/api/check-answer`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      questionId: 'q-curr-01',
      selectedAnswer: 'opt-2',
      learnerId: `load-vu-${vuId}`,
      timeMs: 3200
    })
  });
  latencies.push(r3.ms);
  if (r3.status !== 200) errors++;

  return { latencies, errors };
}

async function runStage(baseUrl: string, concurrency: number): Promise<StageMetrics> {
  const stageStart = performance.now();
  const promises = Array.from({ length: concurrency }, (_, i) => runLearnerFlow(baseUrl, i + 1));
  const results = await Promise.all(promises);
  const durationMs = Math.round(performance.now() - stageStart);

  const allLatencies: number[] = [];
  let failed = 0;
  for (const r of results) {
    allLatencies.push(...r.latencies);
    failed += r.errors;
  }
  allLatencies.sort((a, b) => a - b);

  const totalRequests = allLatencies.length;
  const succeeded = totalRequests - failed;
  const errorRatePct = Math.round((failed / Math.max(1, totalRequests)) * 10000) / 100;
  const requestsPerSec = Math.round((totalRequests / Math.max(1, durationMs / 1000)) * 10) / 10;

  return {
    concurrency,
    totalRequests,
    succeeded,
    failed,
    errorRatePct,
    durationMs,
    requestsPerSec,
    p50Ms: percentile(allLatencies, 50),
    p95Ms: percentile(allLatencies, 95),
    p99Ms: percentile(allLatencies, 99),
    maxMs: percentile(allLatencies, 100)
  };
}

async function main() {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const dbPath = path.resolve(process.cwd(), 'data/cbe_database.json');
  const dbSnapshot = fs.existsSync(dbPath) ? fs.readFileSync(dbPath) : null;

  const app = express();
  app.use(express.json());
  app.use('/api', apiRouter);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    console.log(`🚀 Jifuno Load & Resilience Runner started on ${baseUrl}\n`);

    // Warm-up request
    await timedRequest(`${baseUrl}/api/auth/me`);

    const stage25 = await runStage(baseUrl, 25);
    const stage50 = await runStage(baseUrl, 50);
    const stage100 = await runStage(baseUrl, 100);

    console.log('=== Concurrency Stages ===');
    console.table([stage25, stage50, stage100]);

    // Resilience Check A: Duplicate Session Idempotency on POST /api/game/submit-session
    const meRes = await timedRequest(`${baseUrl}/api/auth/me`);
    const missionsRes = await timedRequest(`${baseUrl}/api/game/missions`);
    const realStudentId = meRes.body?.studentProfile?.id || 'student-amina';
    const realMissionId = missionsRes.body?.missions?.[0]?.id || 'mission-g4-math-01';

    const idemSessionId = `idem-session-${Date.now()}`;
    const idemPayload = {
      sessionId: idemSessionId,
      studentId: realStudentId,
      missionId: realMissionId,
      answers: [
        { questionId: 'q-curr-01', selectedOptionId: 'opt-2', timeSpentSeconds: 12 }
      ],
      heartsRemaining: 5
    };
    const idemHeaders = {
      'Content-Type': 'application/json',
      'x-forwarded-for': '10.99.0.1'
    };
    const firstSub = await timedRequest(`${baseUrl}/api/game/submit-session`, {
      method: 'POST',
      headers: idemHeaders,
      body: JSON.stringify(idemPayload)
    });
    const dupSub = await timedRequest(`${baseUrl}/api/game/submit-session`, {
      method: 'POST',
      headers: idemHeaders,
      body: JSON.stringify(idemPayload)
    });

    console.log('\n=== Resilience Check A: Idempotent Quiz Submission ===');
    console.log({
      firstStatus: firstSub.status,
      firstXp: firstSub.body?.student?.xp,
      duplicateStatus: dupSub.status,
      duplicateIdempotentFlag: Boolean(dupSub.body?.idempotent),
      xpUnchangedOnDuplicate: firstSub.body?.student?.xp === dupSub.body?.student?.xp
    });

    // Resilience Check B: Rate-limit burst on POST /api/auth/recover (authRateLimiter = 10 req/min/IP)
    const rlHeaders = {
      'Content-Type': 'application/json',
      'x-forwarded-for': '10.88.77.66'
    };
    const rlStatuses: number[] = [];
    for (let i = 0; i < 14; i++) {
      const r = await timedRequest(`${baseUrl}/api/auth/recover`, {
        method: 'POST',
        headers: rlHeaders,
        body: JSON.stringify({
          email: `parent-burst-${i}@jifuno.ke`
        })
      });
      rlStatuses.push(r.status);
    }
    const count200 = rlStatuses.filter(s => s === 200 || s === 201).length;
    const count429 = rlStatuses.filter(s => s === 429).length;
    console.log('\n=== Resilience Check B: Rate Limiting (/api/auth/recover) ===');
    console.log({ totalSent: rlStatuses.length, accepted2xx: count200, throttled429: count429 });

    // Backup & Restore Drill
    console.log('\n=== Phase 8: Backup & Restore Drill ===');
    const backupStart = performance.now();
    const backupRes = await runBackup();
    const backupDurationMs = Math.round(performance.now() - backupStart);

    const restoreStart = performance.now();
    const restoreRes = await runRestore(backupRes.filePath);
    const restoreDurationMs = Math.round(performance.now() - restoreStart);

    console.log({
      backupSuccess: backupRes.success,
      backupDurationMs,
      backupCounts: backupRes.recordCounts,
      restoreSuccess: restoreRes.success,
      restoreDurationMs,
      restoredCounts: restoreRes.recordsRestored
    });
  } finally {
    server.close();
    if (dbSnapshot) {
      fs.writeFileSync(dbPath, dbSnapshot);
    }
  }
}

main().catch((err) => {
  console.error('Load test failed:', err);
  process.exit(1);
});
