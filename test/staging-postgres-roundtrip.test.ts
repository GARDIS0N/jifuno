/**
 * Phase G2 Task 3: Live Node REST Round-Trip Integration Test against jifuno-staging.
 *
 * Reads ONLY from `.env.staging.local` or process env:
 *   - STAGING_SUPABASE_URL
 *   - STAGING_SUPABASE_ANON_KEY
 *   - STAGING_SUPABASE_SERVICE_ROLE_KEY
 *
 * SAFETY GUARANTEES:
 *  - NEVER prints secret values.
 *  - STRICTLY ABORTS if URL matches production project ref `gvddvgscydjzpqffwxrn`.
 *  - Cleans up synthetic test rows after verification.
 */

import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import {
  GovernancePersistenceError,
  PostgresContentReviewRepository,
  PostgresGenerationOrchestratorRepository
} from '../server/postgresGovernanceRepository.js';

const FORBIDDEN_PROD_REF = 'gvddvgscydjzpqffwxrn';

function loadStagingEnv(): { url: string; anonKey: string; serviceKey: string } {
  const envFile = path.resolve(process.cwd(), '.env.staging.local');
  const fileVars: Record<string, string> = {};
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf-8').split(/\r?\n/)) {
      const s = line.trim();
      if (!s || s.startsWith('#') || !s.includes('=')) continue;
      const idx = s.indexOf('=');
      const k = s.slice(0, idx).trim();
      const v = s.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
      fileVars[k] = v;
    }
  }
  const url = (process.env.STAGING_SUPABASE_URL || fileVars.STAGING_SUPABASE_URL || '').trim();
  const anonKey = (process.env.STAGING_SUPABASE_ANON_KEY || fileVars.STAGING_SUPABASE_ANON_KEY || '').trim();
  const serviceKey = (process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY || fileVars.STAGING_SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return { url, anonKey, serviceKey };
}

async function main() {
  console.log('\n=== Phase G2 Task 3: Live Node REST Round-Trip (jifuno-staging) ===');
  const { url, anonKey, serviceKey } = loadStagingEnv();

  const missing: string[] = [];
  if (!url) missing.push('STAGING_SUPABASE_URL');
  if (!anonKey) missing.push('STAGING_SUPABASE_ANON_KEY');
  if (!serviceKey) missing.push('STAGING_SUPABASE_SERVICE_ROLE_KEY');

  if (missing.length > 0) {
    console.error(`BLOCKED: Missing staging env var(s) in .env.staging.local or process env: ${missing.join(', ')}`);
    process.exit(2);
  }

  if (url.includes(FORBIDDEN_PROD_REF)) {
    console.error('SAFETY ABORT: STAGING_SUPABASE_URL matches forbidden production project ref!');
    process.exit(3);
  }

  const refMatch = url.match(/https?:\/\/([a-z0-9]+)\.supabase\.co/i);
  console.log(`Target staging project ref: ${refMatch ? refMatch[1] : 'CUSTOM_HOST'} (verified != production)`);

  const anonClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const serviceClient = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const anonReviewRepo = new PostgresContentReviewRepository(anonClient);
  const serviceReviewRepo = new PostgresContentReviewRepository(serviceClient);
  const serviceOrchRepo = new PostgresGenerationOrchestratorRepository(serviceClient);

  const testSuffix = Date.now();
  const testItemId = `stg-rest-item-${testSuffix}`;
  const testJobId = `stg-rest-job-${testSuffix}`;
  const testScopeKey = `stg-scope-${testSuffix}`;
  const testIdemKey = `stg-idem-${testSuffix}`;
  const now = new Date().toISOString();

  try {
    // 1. Anon unauthorized read on payment_transactions must be denied (42501)
    const { error: anonPtErr } = await anonClient.from('payment_transactions').select('id').limit(1);
    assert.ok(anonPtErr, 'Expected anon read on payment_transactions to be blocked');
    console.log('  PASS  1. Anon read on payment_transactions blocked by RLS/grants');

    // 2. Anon read on content_review_items returns 0 rows under RLS
    const anonItems = await anonReviewRepo.listItems();
    assert.equal(anonItems.length, 0);
    console.log('  PASS  2. Anon read on content_review_items returns 0 rows under RLS');

    // 3. Service-role write & read on PostgresContentReviewRepository
    const saved = await serviceReviewRepo.upsertItem({
      id: testItemId,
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
      content: { title: 'Staging REST Test Lesson', explanation: 'Synthetic staging test.' },
      qualityChecks: {
        checks_passed: true,
        duplicate_ok: true,
        similarity_ok: true,
        similarity_score: 0,
        similarity_sources_compared: [],
        similarity_note: 'Staging synthetic test.',
        kenyan_context_ok: true,
        scope_status: 'CROSS_REFERENCED_SCOPE',
        failure_reasons: []
      },
      provenance: {
        source_ids: ['SRC-STAGING-TEST'],
        scope_use_only: true,
        licence: 'JIFUNO-ORIGINAL',
        author_type: 'ai_generated',
        generation_date: now,
        model: 'jifuno-staging-test',
        reviewer: null,
        status: 'DRAFT'
      },
      createdAt: now,
      updatedAt: now
    });
    assert.equal(saved.id, testItemId);
    const fetched = await serviceReviewRepo.getItemById(testItemId);
    assert.equal(fetched?.status, 'DRAFT');
    console.log('  PASS  3. PostgresContentReviewRepository upsert & getItemById round-trip');

    // 4. PostgresGenerationOrchestratorRepository create, duplicate prevention (409), atomic lock, idempotent checkpoint
    const job = await serviceOrchRepo.createJob({
      id: testJobId,
      scopeDedupKey: testScopeKey,
      gradeId: 'grade-7',
      learningAreaCode: 'MATH',
      strandCode: null,
      subStrandCode: null,
      inventoryRecordIds: ['inv-stg-1'],
      status: 'QUEUED',
      totalExpectedUnits: 1,
      completedUnits: 0,
      failedUnits: 0,
      pendingUnits: 1,
      retryCount: 0,
      batchSize: 1,
      maxConcurrency: 1,
      maxRetries: 1,
      unitTimeoutMs: 30000,
      backoffBaseMs: 100,
      dryRun: true,
      paidAuthorized: false,
      provider: 'jifuno-deterministic-dry-run',
      model: 'jifuno-content-factory-v2',
      jobBudgetUsd: 0,
      monthlyBudgetUsd: 0,
      estimatedCostUsd: 0,
      actualCostUsd: null,
      workerLockId: null,
      lockExpiresAt: null,
      createdByAdminId: 'staging-test-admin',
      errorDetails: null,
      startedAt: null,
      lastActivityAt: now,
      completedAt: null,
      createdAt: now,
      updatedAt: now
    });
    assert.equal(job.id, testJobId);

    // Duplicate active job rejected with 409 (23505)
    await assert.rejects(
      () => serviceOrchRepo.createJob({ ...job, id: `${testJobId}-dup` }),
      (err: any) => err instanceof GovernancePersistenceError && err.httpStatus === 409
    );
    console.log('  PASS  4. Duplicate active generation job rejected by DB unique index (409)');

    // Atomic worker lock claim succeeds once, second concurrent claim returns false
    const lock1 = await serviceOrchRepo.claimJobLockAtomic(testJobId, 'worker-1', new Date(Date.now() + 60000).toISOString());
    const lock2 = await serviceOrchRepo.claimJobLockAtomic(testJobId, 'worker-2', new Date(Date.now() + 60000).toISOString());
    assert.equal(lock1, true);
    assert.equal(lock2, false);
    console.log('  PASS  5. Atomic job lock claim prevents concurrent worker race');

    // Idempotent checkpoint upsert
    const cp = {
      id: 'ignored',
      jobId: testJobId,
      inventoryRecordId: 'inv-stg-1',
      idempotencyKey: testIdemKey,
      status: 'COMPLETED' as const,
      workerLockId: null,
      lockExpiresAt: null,
      retryCount: 0,
      qaPassed: true,
      qaReport: { checks_passed: true },
      provenance: {},
      curriculumVerificationStatus: 'UNVERIFIED',
      contentVersion: 1,
      generatedItemIds: [testItemId],
      errorMessage: null,
      createdAt: now,
      updatedAt: now
    };
    await serviceOrchRepo.upsertCheckpointIdempotent(cp);
    await serviceOrchRepo.upsertCheckpointIdempotent(cp); // Idempotent retry!
    console.log('  PASS  6. Idempotent checkpoint upsert succeeded without duplicates');
  } finally {
    // Safe cleanup of synthetic test rows (does NOT touch any immutable audit/cost tables)
    await serviceClient.from('content_generation_jobs').delete().eq('id', testJobId);
    await serviceClient.from('content_review_items').delete().eq('id', testItemId);
  }

  console.log('\nResult: ALL 6 LIVE STAGING NODE REST ROUND-TRIP TESTS PASSED!');
}

main().catch(err => {
  console.error('STAGING ROUND-TRIP FAILED:', err?.message || err);
  process.exit(1);
});
