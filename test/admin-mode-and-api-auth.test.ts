import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import http from 'node:http';
import { apiRouter } from '../server/apiRouter.js';
import { createContentReviewRouter } from '../server/contentReviewRouter.js';
import { createGenerationOrchestratorRouter } from '../server/generationOrchestratorRouter.js';
import { resolveContentReviewActor } from '../server/contentReviewAuth.js';
import { isDemoAuthEnabled } from '../server/demoMode.js';
import { getInitialRoleOverride } from '../src/App.js';

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`  [FAIL] ${name}:`, err?.message || err);
    failed++;
  }
}

function requestJson(
  server: http.Server,
  method: string,
  urlPath: string,
  headers: Record<string, string> = {}
): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    if (!addr || typeof addr === 'string') {
      return reject(new Error('Invalid server address'));
    }
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path: urlPath,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers
        }
      },
      res => {
        let raw = '';
        res.on('data', chunk => {
          raw += chunk;
        });
        res.on('end', () => {
          let parsed: any = raw;
          try {
            parsed = raw ? JSON.parse(raw) : {};
          } catch {
            // keep raw string
          }
          resolve({ status: res.statusCode || 0, body: parsed });
        });
      }
    );
    req.on('error', reject);
    if (method === 'POST' || method === 'PUT') {
      req.write('{}');
    }
    req.end();
  });
}

async function run() {
  console.log('===========================================================');
  console.log('ADMIN MODE SAFETY & /api/admin/* AUTH VERIFICATION SUITE');
  console.log('===========================================================\n');

  const rootDir = process.cwd();

  // 1. Production ?role=admin lockdown & Vite build verification
  await test('vite.config.ts compiles __JIFUNO_DEMO_MODE__ to false in production mode', () => {
    const viteCfg = fs.readFileSync(path.join(rootDir, 'vite.config.ts'), 'utf8');
    assert.ok(viteCfg.includes('__JIFUNO_DEMO_MODE__'), 'vite.config.ts must define __JIFUNO_DEMO_MODE__');
    assert.ok(
      viteCfg.includes("mode !== 'production'"),
      'vite.config.ts must disable demo mode by default when mode === production'
    );
    assert.ok(
      viteCfg.includes('__JIFUNO_DEMO_MODE__: JSON.stringify(isDemoEnabled)'),
      'vite.config.ts must statically inline __JIFUNO_DEMO_MODE__'
    );
  });

  await test('Production vite build dist/ strips ?role=admin demo bypass', () => {
    const distAssetsDir = path.join(rootDir, 'dist', 'assets');
    assert.ok(fs.existsSync(distAssetsDir), 'dist/assets must exist (run vite build before this test)');
    const jsFiles = fs.readdirSync(distAssetsDir).filter(f => f.endsWith('.js'));
    assert.ok(jsFiles.length > 0, 'dist/assets must contain compiled JS bundles');

    const bundleContent = jsFiles
      .map(f => fs.readFileSync(path.join(distAssetsDir, f), 'utf8'))
      .join('\n');

    // __JIFUNO_DEMO_MODE__ must not remain unreplaced
    assert.ok(
      !bundleContent.includes('__JIFUNO_DEMO_MODE__'),
      'Unreplaced __JIFUNO_DEMO_MODE__ token found in production bundle'
    );

    // Demo-only admin dashboard switcher button must be dead-code eliminated in prod build
    assert.ok(
      !bundleContent.includes('Open Admin Dashboard'),
      'Demo-only Open Admin Dashboard switcher should be tree-shaken out of production bundle'
    );
  });

  await test('getInitialRoleOverride(false) always returns null for ?role=admin', () => {
    const origWindow = (globalThis as any).window;
    (globalThis as any).window = {
      location: { search: '?role=admin', hash: '#admin', pathname: '/admin' }
    };
    try {
      assert.strictEqual(getInitialRoleOverride(false), null);
    } finally {
      (globalThis as any).window = origWindow;
    }
  });

  await test('Server isDemoAuthEnabled() returns false when NODE_ENV=production', () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevAllow = process.env.ALLOW_DEMO_ACCOUNTS;
    const prevVite = process.env.VITE_DEMO_MODE;
    try {
      process.env.NODE_ENV = 'production';
      delete process.env.ALLOW_DEMO_ACCOUNTS;
      delete process.env.VITE_DEMO_MODE;
      assert.strictEqual(isDemoAuthEnabled(), false);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      if (prevAllow !== undefined) process.env.ALLOW_DEMO_ACCOUNTS = prevAllow;
      if (prevVite !== undefined) process.env.VITE_DEMO_MODE = prevVite;
    }
  });

  // 2. authMiddleware JWT verification & anon-key scoping (no service role key)
  await test('server/authMiddleware.ts uses user-scoped anon key client and never trusts user_metadata', () => {
    const authSrc = fs.readFileSync(path.join(rootDir, 'server', 'authMiddleware.ts'), 'utf8');
    const sbClientSrc = fs.readFileSync(path.join(rootDir, 'src', 'services', 'supabaseClient.ts'), 'utf8');
    assert.ok(
      authSrc.includes('createScopedSupabaseClient(token)'),
      'authMiddleware must use createScopedSupabaseClient(token)'
    );
    assert.ok(
      authSrc.includes('client.auth.getUser(token)'),
      'authMiddleware must verify the caller JWT via client.auth.getUser(token)'
    );
    assert.ok(
      !authSrc.includes('SUPABASE_SERVICE_ROLE_KEY'),
      'authMiddleware must not rely on SUPABASE_SERVICE_ROLE_KEY for JWT/admin verification'
    );
    assert.ok(
      authSrc.includes('Authorization: `Bearer ${token}`') && authSrc.includes('getSupabaseAnonKey()'),
      'createScopedSupabaseClient must pass the caller Bearer JWT using the anon key'
    );
    assert.ok(
      authSrc.includes(".from('admin_roles')"),
      'authMiddleware must verify admin status against public.admin_roles'
    );
    assert.ok(
      !authSrc.includes('user_metadata?.role') && !authSrc.includes("user_metadata['role']"),
      'authMiddleware must never trust client-writable user_metadata for admin role'
    );
  });

  // 3. Static coverage: every /api/admin/* route in apiRouter, contentReviewRouter, generationOrchestratorRouter
  await test('Every /admin/* handler in server/apiRouter.ts invokes checkIsAdmin(req)', () => {
    const src = fs.readFileSync(path.join(rootDir, 'server', 'apiRouter.ts'), 'utf8');
    const routeRegex = /(?:apiRouter|router)\.(get|post|put|patch|delete)\(\s*['"`](\/admin\/[^'"`]+)['"`]/g;
    let match: RegExpExecArray | null;
    const routes: Array<{ method: string; route: string; idx: number }> = [];
    while ((match = routeRegex.exec(src)) !== null) {
      routes.push({ method: match[1].toUpperCase(), route: match[2], idx: match.index });
    }
    assert.ok(routes.length >= 15, `Expected >= 15 /admin/* routes in apiRouter.ts, found ${routes.length}`);
    for (const r of routes) {
      const snippet = src.slice(r.idx, r.idx + 450);
      assert.ok(
        snippet.includes('checkIsAdmin(req)'),
        `Route ${r.method} ${r.route} in server/apiRouter.ts is missing checkIsAdmin(req)`
      );
    }
  });

  await test('Every route in contentReviewRouter.ts & generationOrchestratorRouter.ts enforces requireContentReviewCapability', () => {
    for (const file of ['contentReviewRouter.ts', 'generationOrchestratorRouter.ts']) {
      const src = fs.readFileSync(path.join(rootDir, 'server', file), 'utf8');
      const routeRegex = /router\.(get|post|put|patch|delete)\(\s*['"`]([^'"`]+)['"`]/g;
      let match: RegExpExecArray | null;
      let count = 0;
      while ((match = routeRegex.exec(src)) !== null) {
        count++;
        const snippet = src.slice(match.index, match.index + 320);
        assert.ok(
          snippet.includes('requireContentReviewCapability(req, res,'),
          `Route ${match[1].toUpperCase()} ${match[2]} in ${file} is missing requireContentReviewCapability`
        );
      }
      assert.ok(count >= 10, `Expected >= 10 routes in ${file}, found ${count}`);
    }
  });

  // 4. Live Express HTTP tests on /api/admin/* routes in production mode
  const prevEnv = process.env.NODE_ENV;
  const prevAllowDemo = process.env.ALLOW_DEMO_ACCOUNTS;
  process.env.NODE_ENV = 'production';
  delete process.env.ALLOW_DEMO_ACCOUNTS;

  const app = express();
  app.use(express.json());
  app.use('/api', apiRouter);
  app.use('/api/admin/content-review', createContentReviewRouter());
  app.use('/api/admin/generation-jobs', createGenerationOrchestratorRouter());

  const server = await new Promise<http.Server>(resolve => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const endpoints: Array<[string, string]> = [
      ['GET', '/api/admin/reports'],
      ['GET', '/api/admin/failure-rates'],
      ['GET', '/api/admin/lesson-completion-rates'],
      ['GET', '/api/admin/daily-active-learners'],
      ['GET', '/api/admin/questions'],
      ['GET', '/api/admin/content-review/overview'],
      ['GET', '/api/admin/content-review/items'],
      ['POST', '/api/admin/content-review/ingest'],
      ['GET', '/api/admin/generation-jobs'],
      ['POST', '/api/admin/generation-jobs']
    ];

    await test('Unauthenticated callers get 403 on all /api/admin/* endpoints in production', async () => {
      for (const [method, ep] of endpoints) {
        const res = await requestJson(server, method, ep);
        assert.strictEqual(res.status, 403, `Expected 403 for unauthenticated ${method} ${ep}, got ${res.status}`);
      }
    });

    await test('Spoofed x-user-id: user-admin-cbe header gets 403 in production', async () => {
      for (const [method, ep] of endpoints) {
        const res = await requestJson(server, method, ep, { 'x-user-id': 'user-admin-cbe' });
        assert.strictEqual(res.status, 403, `Expected 403 for spoofed header on ${method} ${ep}, got ${res.status}`);
      }
    });

    await test('resolveContentReviewActor rejects non-ADMIN req.user even with spoofed headers', () => {
      const fakeReq: any = {
        user: { id: 'learner-1', name: 'Learner', role: 'STUDENT' },
        headers: { 'x-user-id': 'user-admin-cbe', 'x-admin-role': 'super_admin' }
      };
      assert.strictEqual(resolveContentReviewActor(fakeReq), null);
    });
  } finally {
    server.close();
    process.env.NODE_ENV = prevEnv;
    if (prevAllowDemo !== undefined) process.env.ALLOW_DEMO_ACCOUNTS = prevAllowDemo;
  }

  // 5. Audit RPC usage check in adminService.ts
  await test('adminService.ts writes audit entries exclusively via admin_log_audit_event RPC', () => {
    const src = fs.readFileSync(path.join(rootDir, 'src', 'services', 'adminService.ts'), 'utf8');
    assert.ok(
      src.includes("rpc('admin_log_audit_event'"),
      'adminService.ts must call supabase.rpc("admin_log_audit_event", ...)'
    );
    assert.ok(
      !src.includes(".from('admin_audit_log').insert("),
      'adminService.ts must not directly insert into admin_audit_log'
    );
  });

  console.log('\n===========================================================');
  console.log(`RESULTS: ${passed} passed, ${failed} failed, ${passed + failed} total`);
  console.log('===========================================================');
  if (failed > 0) process.exit(1);
}

run().catch(err => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
