process.env.NODE_ENV = 'test';
process.env.PARENT_SESSION_SECRET = 'test-audit-hardening-secret-0123456789abcdef';

import express from 'express';
import fs from 'fs';
import path from 'path';
import { AddressInfo } from 'net';
import { apiRouter } from '../server/apiRouter.js';
import { friendlyAuthError } from '../src/utils/authMessages.js';

let passed = 0;
let failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { console.log(`  ✅ [PASS] ${msg}`); passed++; }
  else { console.error(`  ❌ [FAIL] ${msg}`); failed++; }
}
const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

console.log('===========================================================');
console.log('AUDIT HARDENING TEST SUITE');
console.log('===========================================================');

const app = express();
app.use(express.json());
app.use('/api', apiRouter);
const server = app.listen(0);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
let ipCounter = 0;
async function call(method: string, urlPath: string, body?: any) {
  ipCounter++;
  const res = await fetch(`${base}${urlPath}`, {
    method,
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.77.${ipCounter}.1` },
    body: body ? JSON.stringify(body) : undefined
  });
  let json: any = {};
  try { json = await res.json(); } catch {}
  return { status: res.status, json };
}
const signup = (n: number, role: string) => ({
  name: `Audit User ${n}`,
  email: `audit-${n}-${Date.now()}@example.com`,
  role,
  consentAgreedAt: new Date().toISOString()
});

async function run() {
  console.log('\n--- 1. Public sign-up can never create an administrator ---');
  for (const mode of ['test', 'production']) {
    process.env.NODE_ENV = mode;
    delete process.env.ALLOW_DEMO_ACCOUNTS;
    const admin = await call('POST', '/auth/register', signup(1, 'ADMIN'));
    assert(admin.status === 400, `${mode}: role ADMIN is rejected with 400`);
    const lower = await call('POST', '/auth/register', signup(2, 'admin'));
    assert(lower.status === 400, `${mode}: role "admin" (lower case) is rejected`);
    const junk = await call('POST', '/auth/register', signup(3, 'SUPER_ADMIN'));
    assert(junk.status === 400, `${mode}: unknown role SUPER_ADMIN is rejected`);
    const student = await call('POST', '/auth/register', signup(4, 'STUDENT'));
    assert(student.status === 200 && student.json.user?.role === 'STUDENT', `${mode}: STUDENT sign-up still works`);
    const parent = await call('POST', '/auth/register', signup(5, 'PARENT'));
    assert(parent.status === 200 && parent.json.user?.role === 'PARENT', `${mode}: PARENT sign-up still works`);
  }

  console.log('\n--- 2. Teacher access is not self-service in production ---');
  process.env.NODE_ENV = 'production';
  delete process.env.ALLOW_DEMO_ACCOUNTS;
  const teacherProd = await call('POST', '/auth/register', signup(6, 'TEACHER'));
  assert(teacherProd.status === 400, 'production: TEACHER sign-up is rejected');
  process.env.NODE_ENV = 'test';
  const teacherDemo = await call('POST', '/auth/register', signup(7, 'TEACHER'));
  assert(teacherDemo.status === 200, 'demo mode: TEACHER sign-up is still available for demos');

  console.log('\n--- 3. /teacher/assign requires a signed-in teacher or admin ---');
  process.env.NODE_ENV = 'production';
  delete process.env.ALLOW_DEMO_ACCOUNTS;
  const anonAssign = await call('POST', '/teacher/assign', { classId: 'c1', missionId: 'm1' });
  assert(anonAssign.status === 401, 'production: anonymous assign returns 401');
  process.env.NODE_ENV = 'test';
  const demoAssign = await call('POST', '/teacher/assign', { classId: 'c1', missionId: 'm1' });
  assert(demoAssign.status !== 401 && demoAssign.status !== 403, 'demo mode: assign is not blocked');

  console.log('\n--- 4. Server errors never echo raw messages ---');
  const routerSrc = read('server/apiRouter.ts');
  const leaky = routerSrc.match(/status\(500\)\.json\(\{\s*error:\s*(err|error)\.message/g) || [];
  assert(leaky.length === 0, 'no 500 response in apiRouter returns err.message');
  assert(!/error:\s*err\.message \|\| 'STK Push initiation failed'/.test(routerSrc), 'STK push failures do not echo provider errors');
  const bundle = read('api/_vercelApp.cjs');
  assert(bundle.includes('isAllowedSignupRole') && bundle.includes('sendServerError'), 'deployed API bundle contains the hardening (run npm run build:api if not)');

  console.log('\n--- 5. Public screens do not expose internals ---');
  const adminPage = read('src/components/auth/AdminLoginPage.tsx');
  assert(!/Version\s*\d|1\.2\.0/.test(adminPage), 'admin login shows no version number');
  // Comments never reach the browser, and whole-word matching avoids hits inside identifiers such as URLSearchParams.
  const adminPageVisible = adminPage
    .split('\n')
    .filter(line => !/^\s*(\/\/|\{\/\*|\*)/.test(line))
    .join('\n');
  assert(!/\b(Postgres|RLS|Supabase)\b/.test(adminPageVisible), 'admin login names no database or provider');
  assert(adminPage.includes('Administrator access is restricted. To request access, contact the Jifuno Super Administrator.'), 'admin login shows the required access message');
  assert(!/\/admin\/register|signUp/i.test(adminPage), 'admin login has no registration path');
  assert(!/This sign-in attempt has been logged|does not have verified administrative privileges/.test(adminPage), 'admin login does not reveal that credentials were valid but not authorised');
  const loginPage = read('src/components/auth/LoginPage.tsx');
  assert(!/Supabase authentication/.test(loginPage), 'login page does not name the auth provider in messages');
  assert(!/placeholder="e\.g\. amina@jifuno\.ke"/.test(loginPage), 'login placeholder is not a demo account');
  assert(/\{DEMO_MODE_ENABLED && \(\s*<div className="flex items-center gap-2 text-\[11px\]/.test(loginPage), 'demo account shortcuts are shown only in demo mode');
  assert(!/100% Kid Safe/.test(loginPage), 'login page makes no unverifiable 100% claim');
  const modal = read('src/components/auth/AuthModal.tsx');
  assert(modal.includes("DEMO_MODE_ENABLED && mode === 'QUICK_SWITCH'"), 'role quick-switch (including Admin) is demo-only');

  console.log('\n--- 6. Auth messages are neutral ---');
  const dup = friendlyAuthError({ message: 'User already registered' }, 'signup');
  assert(!/already registered/i.test(dup), 'sign-up does not confirm an email is already registered');
  const bad = friendlyAuthError({ message: 'Invalid login credentials' }, 'signin');
  const unknown = friendlyAuthError({ message: 'User not found' }, 'signin');
  assert(bad === unknown, 'unknown account and wrong password produce the same sign-in message');
  assert(/wait/i.test(friendlyAuthError({ message: 'Email rate limit exceeded' }, 'signin')), 'rate limits tell the user to wait');
  assert(!/supabase|postgres|jwt|token/i.test(friendlyAuthError({ message: 'Supabase JWT token invalid' }, 'signin')), 'provider wording is never passed through');
}

run()
  .catch(err => { console.error('Test run crashed:', err); failed++; })
  .finally(async () => {
    await new Promise<void>((resolve) => {
      server.closeAllConnections?.();
      server.close(() => resolve());
    });
    console.log(`\nRESULTS: ${passed} PASSED, ${failed} FAILED`);
    if (failed > 0) {
      process.exitCode = 1;
      return;
    }
    console.log('AUDIT HARDENING TESTS PASSED');
    process.exitCode = 0;
  });
