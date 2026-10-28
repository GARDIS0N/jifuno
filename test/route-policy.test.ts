/**
 * Route policy tests: every registered API route must be classified, and the
 * middleware must enforce each access level in production (demo mode off).
 */
process.env.NODE_ENV = 'production';
delete process.env.ALLOW_DEMO_ACCOUNTS;

import assert from 'node:assert/strict';
import { apiRouter } from '../server/apiRouter.js';
import { ROUTE_POLICIES, findRoutePolicy, enforceRoutePolicy } from '../server/routePolicy.js';

let passed = 0;
function ok(name: string, fn: () => void) {
  try { fn(); passed++; console.log(`  ✓ ${name}`); }
  catch (e: any) { console.error(`  ✗ ${name}\n    ${e.message}`); process.exitCode = 1; }
}

// ---- 1. Collect registered routes -------------------------------------------------
const registered: { method: string; path: string }[] = [];
for (const layer of (apiRouter as any).stack) {
  if (!layer.route) continue;
  const paths: string[] = Array.isArray(layer.route.path) ? layer.route.path : [layer.route.path];
  for (const path of paths) for (const m of Object.keys(layer.route.methods)) registered.push({ method: m.toUpperCase(), path });
}

console.log(`\n--- Route policy coverage (${registered.length} routes) ---`);

ok('every registered route has an explicit policy', () => {
  const missing = registered.filter(r => !ROUTE_POLICIES.some(p => p.method === r.method && p.path === r.path));
  assert.deepEqual(missing, [], `Unclassified routes - add them to server/routePolicy.ts:\n${missing.map(m => `${m.method} ${m.path}`).join('\n')}`);
});

ok('no stale policies for routes that no longer exist', () => {
  const stale = ROUTE_POLICIES.filter(p => !registered.some(r => r.method === p.method && r.path === p.path));
  assert.deepEqual(stale, [], `Stale policies:\n${stale.map(m => `${m.method} ${m.path}`).join('\n')}`);
});

ok('no duplicate policy entries', () => {
  const keys = ROUTE_POLICIES.map(p => `${p.method} ${p.path}`);
  assert.equal(new Set(keys).size, keys.length);
});

ok('sensitive prefixes are never public', () => {
  const bad = ROUTE_POLICIES.filter(p =>
    p.access === 'public' && /^\/(admin|teacher|parent|referrals|payments|privacy)\b/.test(p.path));
  assert.deepEqual(bad, []);
});

ok('all /admin routes require admin', () => {
  const bad = ROUTE_POLICIES.filter(p => p.path.startsWith('/admin') && p.access !== 'admin');
  assert.deepEqual(bad, []);
});

// ---- 2. Middleware behaviour in production ----------------------------------------
function run(method: string, path: string, user?: any) {
  const req: any = { method, path, user };
  let status = 200; let body: any = null; let nexted = false;
  const res: any = { status(c: number) { status = c; return res; }, json(b: any) { body = b; return res; } };
  enforceRoutePolicy(req, res, () => { nexted = true; });
  return { status, body, nexted };
}

console.log('\n--- Middleware enforcement (production, demo off) ---');
ok('unclassified route is denied', () => assert.equal(run('GET', '/totally/new').status, 403));
ok('public route passes without a user', () => assert.ok(run('GET', '/curriculum/grades').nexted));
ok('param route matches (public)', () => assert.ok(run('GET', '/curriculum/lesson/abc-123').nexted));
ok('user route rejects anonymous with 401', () => assert.equal(run('GET', '/payments/history').status, 401));
ok('user route allows signed-in user', () => assert.ok(run('GET', '/payments/history', { role: 'STUDENT' }).nexted));
ok('admin route rejects anonymous with 401', () => assert.equal(run('GET', '/admin/questions').status, 401));
ok('admin route rejects a student with 403', () => assert.equal(run('POST', '/admin/questions', { role: 'STUDENT' }).status, 403));
ok('admin route allows admin', () => assert.ok(run('PUT', '/admin/questions/q1/status', { role: 'ADMIN' }).nexted));
ok('teacher route rejects anonymous', () => assert.equal(run('GET', '/teacher/classes').status, 401));
ok('teacher route rejects parent', () => assert.equal(run('POST', '/teacher/assign', { role: 'PARENT' }).status, 403));
ok('teacher route allows teacher and admin', () => {
  assert.ok(run('GET', '/teacher/classes', { role: 'TEACHER' }).nexted);
  assert.ok(run('GET', '/teacher/classes', { role: 'ADMIN' }).nexted);
});
ok('secret routes pass through to handler-level secret check', () => assert.ok(run('POST', '/payments/mpesa/callback').nexted));
ok('HEAD is treated as GET', () => assert.ok(findRoutePolicy('HEAD', '/health')));
ok('OPTIONS preflight is not blocked', () => assert.ok(run('OPTIONS', '/admin/questions').nexted));
ok('trailing slash does not bypass policy', () => assert.equal(run('GET', '/admin/questions/').status, 401));
ok('path with regex chars cannot bypass policy', () => assert.equal(run('GET', '/admin/questionsX').status, 403));

console.log(`\n${process.exitCode ? '❌ ROUTE POLICY TESTS FAILED' : `🎉 ALL ${passed} ROUTE POLICY TESTS PASSED`}`);
process.exit(process.exitCode ?? 0);
