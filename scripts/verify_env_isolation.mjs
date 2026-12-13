/**
 * Phase 20 — Pre-Deployment Environment Isolation Guard
 *
 * Verifies strict separation between Jifuno STAGING (hmbpethyexejjvvizqpo)
 * and PRODUCTION (gvddvgscydjzpqffwxrn) before any frontend or Edge Function deploy.
 *
 * Usage:
 *   DEPLOY_TARGET=staging node scripts/verify_env_isolation.mjs
 *   DEPLOY_TARGET=production node scripts/verify_env_isolation.mjs
 *   node scripts/verify_env_isolation.mjs --self-test
 *
 * Security: Never prints secret values or API keys to stdout/stderr.
 */

import fs from 'node:fs';
import path from 'node:path';

export const STAGING_PROJECT_REF = 'hmbpethyexejjvvizqpo';
export const PROD_PROJECT_REF = 'gvddvgscydjzpqffwxrn';
export const DEFAULT_STAGING_ORIGIN = 'https://staging.jifuno.com';
export const PROD_ORIGINS = new Set(['https://jifuno.com', 'https://www.jifuno.com']);

function decodeJwtRef(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return typeof payload?.ref === 'string' ? payload.ref : null;
  } catch {
    return null;
  }
}

export function verifyEnvironmentIsolation(opts) {
  const target = (opts.target || '').toLowerCase();
  const env = opts.env || {};
  const edgeFnSource = opts.edgeFnSource ?? '';
  const vercelProjectConfig = opts.vercelProjectConfig ?? null;
  const errors = [];

  if (target !== 'staging' && target !== 'production') {
    errors.push(`DEPLOY_TARGET must be 'staging' or 'production' (got '${target || 'unset'}').`);
    return { ok: false, errors };
  }

  const expectedRef = target === 'staging' ? STAGING_PROJECT_REF : PROD_PROJECT_REF;
  const forbiddenRef = target === 'staging' ? PROD_PROJECT_REF : STAGING_PROJECT_REF;

  // 1. Check Supabase URLs
  for (const key of ['VITE_SUPABASE_URL', 'SUPABASE_URL', 'DATABASE_URL']) {
    const val = String(env[key] || '').trim();
    if (!val) {
      if (key !== 'DATABASE_URL') errors.push(`Missing required ${key} for ${target}.`);
      continue;
    }
    if (val.includes(forbiddenRef)) {
      errors.push(`ISOLATION VIOLATION: ${key} references ${target === 'staging' ? 'PRODUCTION' : 'STAGING'} Supabase ref.`);
    }
    if (!val.includes(expectedRef)) {
      errors.push(`${key} does not reference expected ${target} Supabase ref (${expectedRef}).`);
    }
  }

  // 2. Check JWT ref inside anon/service keys (without ever printing key values)
  for (const key of ['VITE_SUPABASE_ANON_KEY', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY']) {
    const val = String(env[key] || '').trim();
    if (!val) continue;
    const ref = decodeJwtRef(val);
    if (ref && ref === forbiddenRef) {
      errors.push(`ISOLATION VIOLATION: ${key} JWT belongs to ${target === 'staging' ? 'PRODUCTION' : 'STAGING'} project.`);
    }
    if (ref && ref !== expectedRef) {
      errors.push(`${key} JWT ref does not match expected ${target} project.`);
    }
  }

  // 3. Staging-specific guards: APP_URL, MPESA_ENV, Vercel project separation, CORS allowlist
  const appUrl = String(env.VITE_APP_URL || env.APP_URL || '').trim().replace(/\/+$/, '');
  if (target === 'staging') {
    if (!appUrl) {
      errors.push('Missing VITE_APP_URL / APP_URL for staging (expected https://staging.jifuno.com).');
    } else {
      if (PROD_ORIGINS.has(appUrl)) {
        errors.push(`ISOLATION VIOLATION: Staging APP_URL cannot be production origin (${appUrl}).`);
      }
      if (appUrl.includes('.vercel.app')) {
        errors.push('Staging APP_URL must not be a *.vercel.app URL (rejected by buildAppUrl in production mode).');
      }
      if (edgeFnSource && !edgeFnSource.includes(`'${appUrl}'`) && !edgeFnSource.includes(`"${appUrl}"`)) {
        errors.push(`Edge Function ALLOWED_ORIGINS does not include staging origin (${appUrl}).`);
      }
    }

    if (String(env.MPESA_ENV || '').toLowerCase() === 'production') {
      errors.push('ISOLATION VIOLATION: Staging must never use MPESA_ENV=production.');
    }

    if (String(env.ENABLE_STAGING_CRONS || '').toLowerCase() === 'true' && String(env.STAGING_CRONS_AUTHORIZED || '').toLowerCase() !== 'true') {
      errors.push('ISOLATION VIOLATION: Staging scheduled cron jobs (ENABLE_STAGING_CRONS=true) are enabled without explicit authorization.');
    }

    if (env.PROD_VERCEL_PROJECT_ID && env.VERCEL_PROJECT_ID && env.PROD_VERCEL_PROJECT_ID === env.VERCEL_PROJECT_ID) {
      errors.push('ISOLATION VIOLATION: Staging VERCEL_PROJECT_ID matches PROD_VERCEL_PROJECT_ID.');
    }
    if (vercelProjectConfig && env.PROD_VERCEL_PROJECT_ID && vercelProjectConfig.projectId === env.PROD_VERCEL_PROJECT_ID) {
      errors.push('ISOLATION VIOLATION: Local .vercel/project.json points to the production Vercel project.');
    }
  }

  return { ok: errors.length === 0, errors };
}

function makeTestJwt(ref) {
  const h = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const p = Buffer.from(JSON.stringify({ iss: 'supabase', ref, role: 'anon' })).toString('base64url');
  return `${h}.${p}.sig`;
}

if (process.argv.includes('--self-test')) {
  const edgeWithStaging = `const ALLOWED_ORIGINS = new Set(['https://jifuno.com', 'https://staging.jifuno.com']);`;
  const edgeWithoutStaging = `const ALLOWED_ORIGINS = new Set(['https://jifuno.com']);`;

  const cases = [
    {
      name: '1. Blocks staging pointing to production Supabase URL',
      res: verifyEnvironmentIsolation({
        target: 'staging',
        env: {
          VITE_SUPABASE_URL: `https://${PROD_PROJECT_REF}.supabase.co`,
          SUPABASE_URL: `https://${STAGING_PROJECT_REF}.supabase.co`,
          VITE_APP_URL: DEFAULT_STAGING_ORIGIN,
        },
        edgeFnSource: edgeWithStaging,
      }),
      expectOk: false,
    },
    {
      name: '2. Blocks production pointing to staging Supabase URL',
      res: verifyEnvironmentIsolation({
        target: 'production',
        env: {
          VITE_SUPABASE_URL: `https://${STAGING_PROJECT_REF}.supabase.co`,
          SUPABASE_URL: `https://${PROD_PROJECT_REF}.supabase.co`,
        },
        edgeFnSource: edgeWithStaging,
      }),
      expectOk: false,
    },
    {
      name: '3. Blocks staging using production JWT credentials',
      res: verifyEnvironmentIsolation({
        target: 'staging',
        env: {
          VITE_SUPABASE_URL: `https://${STAGING_PROJECT_REF}.supabase.co`,
          SUPABASE_URL: `https://${STAGING_PROJECT_REF}.supabase.co`,
          VITE_SUPABASE_ANON_KEY: makeTestJwt(PROD_PROJECT_REF),
          VITE_APP_URL: DEFAULT_STAGING_ORIGIN,
        },
        edgeFnSource: edgeWithStaging,
      }),
      expectOk: false,
    },
    {
      name: '4. Blocks staging linked to production Vercel project ID',
      res: verifyEnvironmentIsolation({
        target: 'staging',
        env: {
          VITE_SUPABASE_URL: `https://${STAGING_PROJECT_REF}.supabase.co`,
          SUPABASE_URL: `https://${STAGING_PROJECT_REF}.supabase.co`,
          VITE_APP_URL: DEFAULT_STAGING_ORIGIN,
          PROD_VERCEL_PROJECT_ID: 'prj_prod_123',
          VERCEL_PROJECT_ID: 'prj_prod_123',
        },
        edgeFnSource: edgeWithStaging,
      }),
      expectOk: false,
    },
    {
      name: '5. Blocks staging when origin is missing from Edge Function ALLOWED_ORIGINS',
      res: verifyEnvironmentIsolation({
        target: 'staging',
        env: {
          VITE_SUPABASE_URL: `https://${STAGING_PROJECT_REF}.supabase.co`,
          SUPABASE_URL: `https://${STAGING_PROJECT_REF}.supabase.co`,
          VITE_APP_URL: DEFAULT_STAGING_ORIGIN,
        },
        edgeFnSource: edgeWithoutStaging,
      }),
      expectOk: false,
    },
    {
      name: '6. Blocks staging when ENABLE_STAGING_CRONS=true without authorization',
      res: verifyEnvironmentIsolation({
        target: 'staging',
        env: {
          VITE_SUPABASE_URL: `https://${STAGING_PROJECT_REF}.supabase.co`,
          SUPABASE_URL: `https://${STAGING_PROJECT_REF}.supabase.co`,
          VITE_SUPABASE_ANON_KEY: makeTestJwt(STAGING_PROJECT_REF),
          VITE_APP_URL: DEFAULT_STAGING_ORIGIN,
          ENABLE_STAGING_CRONS: 'true',
        },
        edgeFnSource: edgeWithStaging,
      }),
      expectOk: false,
    },
    {
      name: '7. Passes valid isolated staging configuration',
      res: verifyEnvironmentIsolation({
        target: 'staging',
        env: {
          VITE_SUPABASE_URL: `https://${STAGING_PROJECT_REF}.supabase.co`,
          SUPABASE_URL: `https://${STAGING_PROJECT_REF}.supabase.co`,
          VITE_SUPABASE_ANON_KEY: makeTestJwt(STAGING_PROJECT_REF),
          VITE_APP_URL: DEFAULT_STAGING_ORIGIN,
          MPESA_ENV: 'sandbox',
          PROD_VERCEL_PROJECT_ID: 'prj_prod_123',
          VERCEL_PROJECT_ID: 'prj_staging_456',
        },
        edgeFnSource: edgeWithStaging,
      }),
      expectOk: true,
    },
  ];

  let passed = 0;
  let failed = 0;
  for (const c of cases) {
    if (c.res.ok === c.expectOk) {
      console.log(`  PASS  ${c.name}`);
      passed++;
    } else {
      console.error(`  FAIL  ${c.name}: expected ok=${c.expectOk}, got ${JSON.stringify(c.res)}`);
      failed++;
    }
  }
  console.log(`\nSelf-Test Summary: ${passed} passed, ${failed} failed, ${passed + failed} total`);
  process.exit(failed > 0 ? 1 : 0);
} else if (process.argv[1]?.endsWith('verify_env_isolation.mjs')) {
  const edgePath = path.resolve(process.cwd(), 'supabase/functions/check-answer/index.ts');
  const edgeFnSource = fs.existsSync(edgePath) ? fs.readFileSync(edgePath, 'utf8') : '';
  const vercelPath = path.resolve(process.cwd(), '.vercel/project.json');
  const vercelProjectConfig = fs.existsSync(vercelPath) ? JSON.parse(fs.readFileSync(vercelPath, 'utf8')) : null;
  const result = verifyEnvironmentIsolation({
    target: process.env.DEPLOY_TARGET,
    env: process.env,
    edgeFnSource,
    vercelProjectConfig,
  });
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.ok ? 0 : 1);
}
