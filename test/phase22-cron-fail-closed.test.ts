/**
 * Phase 22 & 23 — Cron Fail-Closed Hardening & 15-Case Adversarial Environment Matrix
 *
 * Covers all 15 adversarial environment combinations + all 4 live scheduled
 * Express routes (GET & POST) + zero VITE_* dependency check.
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

console.log('\nRunning Phase 22/23 Cron Fail-Closed & 15-Case Adversarial Matrix Tests...\n');

const apiRouterSrc = fs.readFileSync(path.join(process.cwd(), 'server/apiRouter.ts'), 'utf8');

await runTest('0. Policy & verifyCronJobAuth read ZERO browser-exposed VITE_* env vars', () => {
  const start = apiRouterSrc.indexOf('export function evaluateCronExecutionPolicy');
  const end = apiRouterSrc.indexOf('const handleNightlyMaintenance');
  assert.ok(start !== -1 && end > start);
  const block = apiRouterSrc.slice(start, end);
  assert.ok(!block.includes('VITE_'), 'Cron policy must never read VITE_* vars');
});

const STG_URL = 'https://staging.jifuno.com';
const PROD_URL = 'https://jifuno.com';
const STG_SB = 'https://hmbpethyexejjvvizqpo.supabase.co';
const PROD_SB = 'https://gvddvgscydjzpqffwxrn.supabase.co';

const MATRIX: Array<{
  name: string;
  env: NodeJS.ProcessEnv;
  expectAllowed: boolean;
  expectStatus?: number;
  expectCode?: string;
}> = [
  {
    name: 'M1. Valid staging config, no authorization flags -> 403 STAGING_CRONS_DISABLED',
    env: { NODE_ENV: 'production', APP_ENV: 'staging', APP_URL: STG_URL, SUPABASE_URL: STG_SB, MPESA_ENV: 'sandbox' },
    expectAllowed: false,
    expectStatus: 403,
    expectCode: 'STAGING_CRONS_DISABLED',
  },
  {
    name: 'M2. Valid staging config, only ENABLE_STAGING_CRONS=true -> 403 STAGING_CRONS_DISABLED',
    env: { NODE_ENV: 'production', APP_ENV: 'staging', APP_URL: STG_URL, SUPABASE_URL: STG_SB, ENABLE_STAGING_CRONS: 'true' },
    expectAllowed: false,
    expectStatus: 403,
    expectCode: 'STAGING_CRONS_DISABLED',
  },
  {
    name: 'M3. Valid staging config, both flags enabled (sandbox) -> allowed',
    env: { NODE_ENV: 'production', APP_ENV: 'staging', APP_URL: STG_URL, SUPABASE_URL: STG_SB, MPESA_ENV: 'sandbox', ENABLE_STAGING_CRONS: 'true', STAGING_CRONS_AUTHORIZED: 'true' },
    expectAllowed: true,
  },
  {
    name: 'M4. Staging APP_ENV with production SUPABASE_URL -> 403',
    env: { NODE_ENV: 'production', APP_ENV: 'staging', APP_URL: STG_URL, SUPABASE_URL: PROD_SB, ENABLE_STAGING_CRONS: 'true', STAGING_CRONS_AUTHORIZED: 'true' },
    expectAllowed: false,
    expectStatus: 403,
    expectCode: 'STAGING_PROD_INTEGRATION_BLOCKED',
  },
  {
    name: 'M5. Production APP_URL with staging SUPABASE_URL -> 403',
    env: { NODE_ENV: 'production', APP_URL: PROD_URL, SUPABASE_URL: STG_SB },
    expectAllowed: false,
    expectStatus: 403,
    expectCode: 'STAGING_CRONS_DISABLED',
  },
  {
    name: 'M6. Staging APP_URL with production MPESA_ENV -> 403',
    env: { NODE_ENV: 'production', APP_URL: STG_URL, SUPABASE_URL: STG_SB, MPESA_ENV: 'production', ENABLE_STAGING_CRONS: 'true', STAGING_CRONS_AUTHORIZED: 'true' },
    expectAllowed: false,
    expectStatus: 403,
    expectCode: 'STAGING_PROD_INTEGRATION_BLOCKED',
  },
  {
    name: 'M7. Production APP_ENV with staging SUPABASE_URL -> 403',
    env: { NODE_ENV: 'production', APP_ENV: 'production', APP_URL: PROD_URL, SUPABASE_URL: STG_SB },
    expectAllowed: false,
    expectStatus: 403,
    expectCode: 'STAGING_CRONS_DISABLED',
  },
  {
    name: 'M8. Missing APP_URL in NODE_ENV=production -> 403 CRON_CONFIG_MISSING',
    env: { NODE_ENV: 'production', APP_ENV: 'production', SUPABASE_URL: PROD_SB },
    expectAllowed: false,
    expectStatus: 403,
    expectCode: 'CRON_CONFIG_MISSING',
  },
  {
    name: 'M9. Missing APP_ENV and missing APP_URL in NODE_ENV=production -> 403 CRON_CONFIG_MISSING',
    env: { NODE_ENV: 'production', SUPABASE_URL: PROD_SB },
    expectAllowed: false,
    expectStatus: 403,
    expectCode: 'CRON_CONFIG_MISSING',
  },
  {
    name: 'M10. Missing SUPABASE_URL in NODE_ENV=production -> 403 CRON_CONFIG_MISSING',
    env: { NODE_ENV: 'production', APP_ENV: 'production', APP_URL: PROD_URL },
    expectAllowed: false,
    expectStatus: 403,
    expectCode: 'CRON_CONFIG_MISSING',
  },
  {
    name: 'M11. Unknown or malformed APP_URL -> 403 CRON_CONFIG_MISSING',
    env: { NODE_ENV: 'production', APP_ENV: 'production', APP_URL: 'not-a-valid-url', SUPABASE_URL: PROD_SB },
    expectAllowed: false,
    expectStatus: 403,
    expectCode: 'CRON_CONFIG_MISSING',
  },
  {
    name: 'M12. Production APP_ENV with canonical production APP_URL & SUPABASE_URL -> allowed',
    env: { NODE_ENV: 'production', APP_ENV: 'production', APP_URL: PROD_URL, SUPABASE_URL: PROD_SB },
    expectAllowed: true,
  },
  {
    name: 'M13. Production APP_ENV with non-production APP_URL (*.vercel.app) -> 403 CRON_CONFIG_MISSING',
    env: { NODE_ENV: 'production', APP_ENV: 'production', APP_URL: 'https://jifuno-preview-123.vercel.app', SUPABASE_URL: PROD_SB },
    expectAllowed: false,
    expectStatus: 403,
    expectCode: 'CRON_CONFIG_MISSING',
  },
  {
    name: 'M14. Production APP_URL & SUPABASE_URL with missing APP_ENV (legacy Vercel prod compat) -> allowed',
    env: { NODE_ENV: 'production', APP_URL: PROD_URL, SUPABASE_URL: PROD_SB },
    expectAllowed: true,
  },
  {
    name: 'M15. Staging authorization flags enabled alongside production identifiers -> 403 STAGING_PROD_INTEGRATION_BLOCKED',
    env: { NODE_ENV: 'production', APP_ENV: 'staging', APP_URL: PROD_URL, SUPABASE_URL: PROD_SB, MPESA_ENV: 'production', ENABLE_STAGING_CRONS: 'true', STAGING_CRONS_AUTHORIZED: 'true' },
    expectAllowed: false,
    expectStatus: 403,
    expectCode: 'STAGING_PROD_INTEGRATION_BLOCKED',
  },
];

for (const tc of MATRIX) {
  await runTest(tc.name, () => {
    const res = evaluateCronExecutionPolicy(tc.env);
    assert.equal(res.allowed, tc.expectAllowed, `Expected allowed=${tc.expectAllowed}, got ${JSON.stringify(res)}`);
    if (!tc.expectAllowed) {
      assert.equal(res.status, tc.expectStatus);
      assert.equal(res.code, tc.expectCode);
    }
  });
}

// Live Express route tests for all 4 scheduled routes (GET & POST) under staging env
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
  ENABLE_STAGING_CRONS: process.env.ENABLE_STAGING_CRONS,
  STAGING_CRONS_AUTHORIZED: process.env.STAGING_CRONS_AUTHORIZED
};

process.env.NODE_ENV = 'production';
process.env.APP_ENV = 'staging';
process.env.APP_URL = STG_URL;
process.env.SUPABASE_URL = STG_SB;
process.env.CRON_SECRET = 'ephemeral-test-token-do-not-log';
delete process.env.ENABLE_STAGING_CRONS;
delete process.env.STAGING_CRONS_AUTHORIZED;

const CRON_ROUTES = [
  '/api/jobs/nightly-maintenance',
  '/api/jobs/ai-question-generation',
  '/api/jobs/weekly-summary',
  '/api/jobs/telegram-daily-quiz'
];

try {
  for (const route of CRON_ROUTES) {
    for (const method of ['GET', 'POST'] as const) {
      await runTest(`Route ${method} ${route} returns 403 STAGING_CRONS_DISABLED`, async () => {
        const resp = await fetch(`${baseUrl}${route}`, {
          method,
          headers: {
            Authorization: `Bearer ${process.env.CRON_SECRET}`,
            'Content-Type': 'application/json'
          },
          body: method === 'POST' ? '{}' : undefined
        });
        assert.equal(resp.status, 403);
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
