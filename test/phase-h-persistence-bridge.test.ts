/**
 * Phase H Task 4: Fail-Closed PostgreSQL Persistence Bridge Verification.
 */

import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import { createContentReviewRouter } from '../server/contentReviewRouter.js';
import { createGenerationOrchestratorRouter } from '../server/generationOrchestratorRouter.js';
import { resetGovernanceRepositoriesCache } from '../server/governancePersistenceBridge.js';

async function main() {
  console.log('\n=== Phase H Task 4: Governance PostgreSQL Persistence Bridge Tests ===');

  const app = express();
  app.use(express.json());
  app.use('/api/admin/content-review', createContentReviewRouter());
  app.use('/api/admin/generation-jobs', createGenerationOrchestratorRouter());

  const server = http.createServer(app);
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${port}`;

  const prevEnv = {
    NODE_ENV: process.env.NODE_ENV,
    SUPABASE_URL: process.env.SUPABASE_URL,
    VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
    VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY
  };

  try {
    // 1. In NODE_ENV=production without Postgres config, BOTH routers MUST fail closed with 503
    resetGovernanceRepositoriesCache();
    process.env.NODE_ENV = 'production';
    delete process.env.SUPABASE_URL;
    delete process.env.VITE_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.SUPABASE_ANON_KEY;
    delete process.env.VITE_SUPABASE_ANON_KEY;

    const r1 = await fetch(`${baseUrl}/api/admin/content-review/overview`);
    const b1 = await r1.json();
    assert.equal(r1.status, 503);
    assert.equal(b1.code, 'POSTGRES_REQUIRED_IN_PRODUCTION');
    console.log('  PASS  1. ContentReviewRouter fails closed (503) in production without Postgres');

    const r2 = await fetch(`${baseUrl}/api/admin/generation-jobs`);
    const b2 = await r2.json();
    assert.equal(r2.status, 503);
    assert.equal(b2.code, 'POSTGRES_REQUIRED_IN_PRODUCTION');
    console.log('  PASS  2. GenerationOrchestratorRouter fails closed (503) in production without Postgres');

    // 2. In NODE_ENV=test, routers remain operational and emit X-Jifuno-Governance-Persistence header
    resetGovernanceRepositoriesCache();
    process.env.NODE_ENV = 'test';
    const r3 = await fetch(`${baseUrl}/api/admin/content-review/overview`);
    assert.equal(r3.headers.get('x-jifuno-governance-persistence'), 'IN_MEMORY_NON_PROD');
    assert.ok(r3.status === 401 || r3.status === 403, `Expected 401/403, got ${r3.status}`);
    console.log('  PASS  3. Non-prod test mode emits X-Jifuno-Governance-Persistence=IN_MEMORY_NON_PROD and enforces auth');

    console.log('\nResult: 3 passed, 0 failed');
  } finally {
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    resetGovernanceRepositoriesCache();
    server.close();
  }
}

main().catch(err => {
  console.error('PERSISTENCE BRIDGE TEST FAILED:', err);
  process.exit(1);
});
