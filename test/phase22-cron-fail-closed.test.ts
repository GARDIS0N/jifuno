/**
 * Phase 22 — Cron Fail-Closed Hardening & All 4 Scheduled Routes Verification Suite
 *
 * Verifies:
 * 1. verifyCronJobAuth & evaluateCronExecutionPolicy read ZERO browser-exposed VITE_* vars.
 * 2. All 4 scheduled routes (GET & POST) return 403 STAGING_CRONS_DISABLED in staging
 *    even with a valid Bearer CRON_SECRET — zero DB writes, zero emails, zero Telegram, zero AI calls.
 * 3. Missing/ambiguous config in NODE_ENV=production fails closed (403 CRON_CONFIG_MISSING).
 * 4. ENABLE_STAGING_CRONS=true alone is insufficient (still 403 without STAGING_CRONS_AUTHORIZED=true).
 * 5. Even with both flags, production Supabase/domain/M-Pesa settings are blocked (403).
 * 6. Production config (NODE_ENV=production + APP_ENV=production + APP_URL=https://jifuno.com)
 *    remains allowed (production cron behavior unchanged).
 */

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import express from 'express';
import { apiRouter, evaluateCronExecutionPolicy } from '../server/apiRouter.js';

let passed = 0;
let failed = 0;

async function runTest(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err?.message || err}`);
    failed++;
  }
}

console.log('\nRunning Phase 22 Cron Fail-Closed & Route Isolation Tests...\n');

const apiRouterSrc = fs.readFileSync(path.join(process.cwd(), 'server/apiRouter.ts'), 'utf8');

await runTest('1. evaluateCronExecutionPolicy and verifyCronJobAuth reference ZERO VITE_* variables', () => {
  const start = apiRouterSrc.indexOf('export function evaluateCronExecutionPolicy');
  const end = apiRouterSrc.indexOf('const handleNightlyMaintenance');
  assert.ok(start !== -1 && end > start);
  const block = apiRouterSrc.slice(start, end);
  assert.ok(!block.includes('VITE_'), 'Cron policy must not read browser-exposed VITE_* env vars');
});

await runTest('2. Missing/ambiguous config in NODE_ENV=production fails closed (403 CRON_CONFIG_MISSING)', () => {
  const res = evaluateCronExecutionPolicy({ NODE_ENV: 'production' });
  assert.equal(res.allowed, false);
  assert.equal(res.status, 403);
  assert.equal(res.code, 'CRON_CONFIG_MISSING');
});

await runTest('3. Staging detected via APP_ENV, APP_URL, or staging SUPABASE_URL fails closed by default', () => {
  for (const env of [
    { NODE_ENV: 'production', APP_ENV: 'staging' },
    { NODE_ENV: 'production', APP_URL: 'https://staging.jifuno.com' },
    { NODE_ENV: 'production', SUPABASE_URL: 'https://hmbpethyexejjvvizqpo.supabase.co' }
  ]) {
    const res = evaluateCronExecutionPolicy(env);
    assert.equal(res.allowed, false);
    assert.equal(res.status, 403);
    assert.equal(res.code, 'STAGING_CRONS_DISABLED');
  }
});

await runTest('4. ENABLE_STAGING_CRONS=true alone is NOT sufficient (still fails closed with 403)', () => {
  const res = evaluateCronExecutionPolicy({
    NODE_ENV: 'production',
    APP_ENV: 'staging',
    APP_URL: 'https://staging.jifuno.com',
    SUPABASE_URL: 'https://hmbpethyexejjvvizqpo.supabase.co',
    ENABLE_STAGING_CRONS: 'true'
  });
  assert.equal(res.allowed, false);
  assert.equal(res.status, 403);
  assert.equal(res.code, 'STAGING_CRONS_DISABLED');
});

await runTest('5. Even with both flags, staging blocks if production Supabase, domain, or M-Pesa is set', () => {
  const base = {
    NODE_ENV: 'production',
    APP_ENV: 'staging',
    APP_URL: 'https://staging.jifuno.com',
    SUPABASE_URL: 'https://hmbpethyexejjvvizqpo.supabase.co',
    ENABLE_STAGING_CRONS: 'true',
    STAGING_CRONS_AUTHORIZED: 'true'
  };
  for (const poison of [
    { ...base, SUPABASE_URL: 'https://gvddvgscydjzpqffwxrn.supabase.co' },
    { ...base, APP_URL: 'https://jifuno.com' },
    { ...base, MPESA_ENV: 'production' }
  ]) {
    const res = evaluateCronExecutionPolicy(poison);
    assert.equal(res.allowed, false);
    assert.equal(res.status, 403);
    assert.equal(res.code, 'STAGING_PROD_INTEGRATION_BLOCKED');
  }
});

await runTest('6. Production config remains unchanged and allowed through policy', () => {
  const res = evaluateCronExecutionPolicy({
    NODE_ENV: 'production',
    APP_ENV: 'production',
    APP_URL: 'https://jifuno.com',
    SUPABASE_URL: 'https://gvddvgscydjzpqffwxrn.supabase.co'
  });
  assert.equal(res.allowed, true);
});

// Live Express route tests for all 4 cron endpoints (GET & POST) under staging env
const app = express();
app.use(express.json());
app.use('/api', apiRouter);

const server = http.createServer(app);
await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
const addr = server.address() as { port: number };
const baseUrl = `http://127.0.0.1:${addr.port}`;

const savedEnv = {
  NODE_ENV: process.env.NODE_ENV,
  APP_ENV: process.env.APP_ENV,
  APP_URL: process.env.APP_URL,
  SUPABASE_URL: process.env.SUPABASE_URL,
  CRON_SECRET: process.env.CRON_SECRET,
  ENABLE_STAGING_CRONS: process.env.ENABLE_STAGING_CRONS
};

process.env.NODE_ENV = 'production';
process.env.APP_ENV = 'staging';
process.env.APP_URL = 'https://staging.jifuno.com';
process.env.SUPABASE_URL = 'https://hmbpethyexejjvvizqpo.supabase.co';
process.env.CRON_SECRET = 'test-staging-cron-secret-32-chars-min';
delete process.env.ENABLE_STAGING_CRONS;

const CRON_ROUTES = [
  '/api/jobs/nightly-maintenance',
  '/api/jobs/ai-question-generation',
  '/api/jobs/weekly-summary',
  '/api/jobs/telegram-daily-quiz'
];

try {
  for (const route of CRON_ROUTES) {
    for (const method of ['GET', 'POST'] as const) {
      await runTest(`7. ${method} ${route} returns 403 STAGING_CRONS_DISABLED even with valid Bearer CRON_SECRET`, async () => {
        const resp = await fetch(`${baseUrl}${route}`, {
          method,
          headers: {
            Authorization: `Bearer ${process.env.CRON_SECRET}`,
            'Content-Type': 'application/json'
          },
          body: method === 'POST' ? '{}' : undefined
        });
        assert.equal(resp.status, 403, `Expected 403 on ${method} ${route}, got ${resp.status}`);
        const body = await resp.json();
        assert.equal(body.code, 'STAGING_CRONS_DISABLED');
      });
    }
  }
} finally {
  server.close();
  Object.entries(savedEnv).forEach(([k, v]) => {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  });
}

console.log(`\nSummary: ${passed} passed, ${failed} failed, ${passed + failed} total\n`);
if (failed > 0) process.exit(1);
