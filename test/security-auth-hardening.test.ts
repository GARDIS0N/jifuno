process.env.NODE_ENV = 'test';
const SECRET = 'test-security-auth-secret-0123456789abcdef-xyz';
process.env.PARENT_SESSION_SECRET = SECRET;

import express from 'express';
import fs from 'fs';
import path from 'path';
import { AddressInfo } from 'net';
import { apiRouter } from '../server/apiRouter.js';
import { resolveTrustedRole } from '../server/authMiddleware.js';
import { issueParentSessionToken } from '../server/parentSession.js';
import { cbeDb } from '../server/cbeDb.js';

let passed = 0;
let failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { console.log(`  ✅ [PASS] ${msg}`); passed++; }
  else { console.error(`  ❌ [FAIL] ${msg}`); failed++; }
}

console.log('===========================================================');
console.log('🔒 API AUTH HARDENING TEST SUITE (role claims, admin routes, identity headers)');
console.log('===========================================================');

// -----------------------------------------------------------------------------
// 1. Roles can never come from user-controlled signup metadata
// -----------------------------------------------------------------------------
console.log('\n--- 1. resolveTrustedRole ---');
assert(resolveTrustedRole('admin', undefined) === 'ADMIN', 'profile role admin gives ADMIN');
assert(resolveTrustedRole('teacher', undefined) === 'TEACHER', 'profile role teacher gives TEACHER');
assert(resolveTrustedRole('parent', 'admin') === 'PARENT', 'the profile row wins over a claimed metadata role');
assert(resolveTrustedRole('learner', 'admin') === 'STUDENT', 'a learner profile cannot be upgraded by metadata');
assert(resolveTrustedRole(undefined, 'admin') === 'STUDENT', 'no profile + metadata "admin" gives STUDENT, not ADMIN');
assert(resolveTrustedRole(undefined, 'ADMIN') === 'STUDENT', 'no profile + metadata "ADMIN" gives STUDENT');
assert(resolveTrustedRole(null, ' Admin ') === 'STUDENT', 'no profile + padded metadata admin gives STUDENT');
assert(resolveTrustedRole(undefined, 'teacher') === 'STUDENT', 'no profile + metadata "teacher" gives STUDENT');
assert(resolveTrustedRole(undefined, 'parent') === 'PARENT', 'no profile + metadata "parent" still gives PARENT (allowed by the database)');
assert(resolveTrustedRole(undefined, undefined) === 'STUDENT', 'no profile and no metadata gives STUDENT');
assert(resolveTrustedRole(undefined, { role: 'admin' }) === 'STUDENT', 'non-string metadata gives STUDENT');

// -----------------------------------------------------------------------------
// Harness: real router over HTTP, switchable between production and demo mode
// -----------------------------------------------------------------------------
const app = express();
app.use(express.json());
app.use('/api', apiRouter);
const server = app.listen(0);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
let ipCounter = 0;
async function call(method: string, urlPath: string, body?: any, token?: string, headers: Record<string, string> = {}) {
  ipCounter++;
  const res = await fetch(`${base}${urlPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': `10.9.${Math.floor(ipCounter / 250)}.${(ipCounter % 250) + 1}`,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
    },
    body: body ? JSON.stringify(body) : undefined
  });
  let json: any = {};
  try { json = await res.json(); } catch {}
  return { status: res.status, json };
}

async function asProduction<T>(fn: () => Promise<T>): Promise<T> {
  const prevEnv = process.env.NODE_ENV;
  const prevDemo = process.env.ALLOW_DEMO_ACCOUNTS;
  process.env.NODE_ENV = 'production';
  delete process.env.ALLOW_DEMO_ACCOUNTS;
  try {
    return await fn();
  } finally {
    process.env.NODE_ENV = prevEnv;
    if (prevDemo !== undefined) process.env.ALLOW_DEMO_ACCOUNTS = prevDemo;
  }
}

// Seeded accounts plus a second learner used for cross-account checks
const AMINA_USER = 'user-student-amina';
const AMINA = 'student-amina-01';
const PARENT_USER = 'user-parent-mama';
const OTHER_USER = 'user-student-other-sec';
const OTHER = 'student-other-sec-01';
if (!cbeDb.findUserById(OTHER_USER)) {
  cbeDb.createUser({
    id: OTHER_USER,
    name: 'Other Learner',
    email: 'other-sec@example.com',
    role: 'STUDENT',
    avatar: 'cheetah',
    createdAt: new Date().toISOString(),
    studentProfileId: OTHER
  } as any);
}
if (!cbeDb.getStudentProfile(OTHER)) {
  cbeDb.createStudent({ ...cbeDb.getStudentProfile(AMINA)!, id: OTHER, userId: OTHER_USER, fullName: 'Other Learner', coins: 100, hearts: 4 });
}
const aminaOriginal = { coins: cbeDb.getStudentProfile(AMINA)!.coins, hearts: cbeDb.getStudentProfile(AMINA)!.hearts };

const aminaToken = issueParentSessionToken(AMINA_USER)!.token;
const parentToken = issueParentSessionToken(PARENT_USER)!.token;
assert(Boolean(aminaToken) && Boolean(parentToken), 'test sessions for a student and a parent were issued');

async function main() {
  // ---------------------------------------------------------------------------
  // 2. Production: /admin/questions needs a real admin
  // ---------------------------------------------------------------------------
  console.log('\n--- 2. Production: /admin/questions is admin only ---');
  await asProduction(async () => {
    const before = cbeDb.getAllQuestions().length;
    const firstQ = cbeDb.getAllQuestions()[0];
    const firstStatus = firstQ.contentStatus;

    let r = await call('GET', '/admin/questions');
    assert(r.status === 403 && !r.json.questions, 'anonymous GET /admin/questions is refused and returns no questions');
    r = await call('POST', '/admin/questions', { prompt: 'Injected?', subStrandId: 'x' });
    assert(r.status === 403, 'anonymous POST /admin/questions is refused');
    assert(cbeDb.getAllQuestions().length === before, 'no question was added by the refused POST');
    r = await call('PUT', `/admin/questions/${encodeURIComponent(firstQ.id)}/status`, { status: 'DRAFT' });
    assert(r.status === 403, 'anonymous PUT /admin/questions/:id/status is refused');
    assert(cbeDb.getAllQuestions().find(q => q.id === firstQ.id)?.contentStatus === firstStatus,
      'question status was not changed by the refused PUT');

    r = await call('GET', '/admin/questions', undefined, aminaToken);
    assert(r.status === 403, 'a signed-in student cannot read /admin/questions');
    r = await call('GET', '/admin/questions', undefined, parentToken);
    assert(r.status === 403, 'a signed-in parent cannot read /admin/questions');
  });

  // ---------------------------------------------------------------------------
  // 3. Production: identity headers are ignored
  // ---------------------------------------------------------------------------
  console.log('\n--- 3. Production: x-user-id / x-learner-id are ignored ---');
  await asProduction(async () => {
    let r = await call('GET', '/admin/questions', undefined, undefined, { 'x-user-id': 'user-admin-cbe' });
    assert(r.status === 403, 'x-user-id of the seeded admin does not grant admin routes');
    r = await call('GET', '/auth/me', undefined, undefined, { 'x-user-id': PARENT_USER });
    assert(r.status === 401, 'x-user-id cannot impersonate the seeded parent on /auth/me');
    r = await call('GET', '/auth/me', undefined, undefined, { 'x-learner-id': AMINA_USER });
    assert(r.status === 401, 'x-learner-id cannot impersonate the seeded student on /auth/me');

    const heartsBefore = cbeDb.getStudentProfile(AMINA)!.hearts;
    r = await call('POST', '/game/student/hearts', { studentId: AMINA, hearts: 0 }, undefined, { 'x-user-id': AMINA_USER });
    assert(r.status === 401, 'header impersonation cannot change hearts');
    assert(cbeDb.getStudentProfile(AMINA)!.hearts === heartsBefore, 'hearts are unchanged after the refused request');
  });

  // ---------------------------------------------------------------------------
  // 4. Production: game and teacher routes need a signed-in caller
  // ---------------------------------------------------------------------------
  console.log('\n--- 4. Production: game and teacher routes need authentication ---');
  await asProduction(async () => {
    const coinsBefore = cbeDb.getStudentProfile(AMINA)!.coins;
    let r = await call('POST', '/game/shop/buy', { studentId: AMINA, item: 'HEARTS_REFILL' });
    assert(r.status === 401, 'anonymous shop purchase is refused');
    assert(cbeDb.getStudentProfile(AMINA)!.coins === coinsBefore, 'coins are unchanged after the refused purchase');
    r = await call('POST', '/game/student/hearts', { studentId: AMINA, hearts: 5 });
    assert(r.status === 401, 'anonymous hearts update is refused');

    const classesBefore = cbeDb.getAllClasses().length;
    r = await call('GET', '/teacher/classes');
    assert(r.status === 401 && !r.json.classes, 'anonymous GET /teacher/classes is refused and returns no classes');
    r = await call('POST', '/teacher/classes', { name: 'Intruder class' });
    assert(r.status === 401, 'anonymous POST /teacher/classes is refused');
    assert(cbeDb.getAllClasses().length === classesBefore, 'no class was created by the refused POST');

    r = await call('GET', '/teacher/classes', undefined, aminaToken);
    assert(r.status === 403, 'a signed-in student cannot list teacher classes');
    r = await call('POST', '/teacher/classes', { name: 'Student class' }, aminaToken);
    assert(r.status === 403, 'a signed-in student cannot create a class');
    r = await call('GET', '/teacher/classes', undefined, parentToken);
    assert(r.status === 403, 'a signed-in parent cannot list teacher classes');
  });

  // ---------------------------------------------------------------------------
  // 5. Production: a learner can only change their own state
  // ---------------------------------------------------------------------------
  console.log('\n--- 5. Production: learners can only change their own game state ---');
  await asProduction(async () => {
    const other = () => cbeDb.getStudentProfile(OTHER)!;
    const otherBefore = { coins: other().coins, hearts: other().hearts };

    let r = await call('POST', '/game/student/hearts', { studentId: OTHER, hearts: 0 }, aminaToken);
    assert(r.status === 403, "a student cannot set another learner's hearts");
    r = await call('POST', '/game/shop/buy', { studentId: OTHER, item: 'HEARTS_REFILL' }, aminaToken);
    assert(r.status === 403, "a student cannot spend another learner's coins");
    assert(other().coins === otherBefore.coins && other().hearts === otherBefore.hearts, "the other learner's coins and hearts are unchanged");

    r = await call('POST', '/game/student/hearts', { studentId: AMINA, hearts: 1 }, parentToken);
    assert(r.status === 403, "a parent session cannot set a learner's hearts");
    r = await call('POST', '/game/shop/buy', { studentId: AMINA, item: 'HEARTS_REFILL' }, parentToken);
    assert(r.status === 403, "a parent session cannot spend a learner's coins");

    // Own record still works, by profile id and by user id
    r = await call('POST', '/game/student/hearts', { studentId: AMINA, hearts: 2 }, aminaToken);
    assert(r.status === 200 && cbeDb.getStudentProfile(AMINA)!.hearts === 2, 'a student can set their own hearts (by profile id)');
    const coins = cbeDb.getStudentProfile(AMINA)!.coins;
    r = await call('POST', '/game/shop/buy', { studentId: AMINA_USER, item: 'HEARTS_REFILL' }, aminaToken);
    assert(r.status === 200 && r.json.success === true, 'a student can buy from the shop for themselves (by user id)');
    assert(cbeDb.getStudentProfile(AMINA)!.coins === coins - 40, 'the purchase cost 40 coins');
    assert(cbeDb.getStudentProfile(AMINA)!.hearts === cbeDb.getStudentProfile(AMINA)!.maxHearts, 'hearts were refilled');
  });

  // ---------------------------------------------------------------------------
  // 6. Demo and test mode keep working
  // ---------------------------------------------------------------------------
  console.log('\n--- 6. Demo mode keeps the unauthenticated demo flows ---');
  {
    let r = await call('POST', '/game/student/hearts', { studentId: AMINA, hearts: 3 });
    assert(r.status === 200, 'demo mode: hearts update works without a token');
    r = await call('GET', '/teacher/classes');
    assert(r.status === 200 && Array.isArray(r.json.classes), 'demo mode: teacher classes load without a token');
    r = await call('GET', '/auth/me', undefined, undefined, { 'x-user-id': PARENT_USER });
    assert(r.status === 200 && r.json.user?.id === PARENT_USER, 'demo mode: the x-user-id header still selects the demo user');
  }

  // ---------------------------------------------------------------------------
  // 7. Source and committed server bundle carry the fixes
  // ---------------------------------------------------------------------------
  console.log('\n--- 7. Source and deployed bundle ---');
  const root = process.cwd();
  const mwSrc = fs.readFileSync(path.join(root, 'server/authMiddleware.ts'), 'utf8');
  assert(!/toAppRole\(\s*dbProfile\?\.role\s*\|\|\s*meta\.role\s*\)/.test(mwSrc), 'authMiddleware no longer maps meta.role straight to the app role');
  assert(mwSrc.includes('resolveTrustedRole(dbProfile?.role, meta.role)'), 'authMiddleware resolves roles through resolveTrustedRole');
  // api/_vercelApp.cjs is what Vercel runs. If this fails, run: npm run build:api
  const bundle = fs.readFileSync(path.join(root, 'api/_vercelApp.cjs'), 'utf8');
  assert(bundle.includes('resolveTrustedRole'), 'deployed bundle contains resolveTrustedRole (run npm run build:api if not)');
  assert(bundle.includes('requireStudentAccess') && bundle.includes('requireRoleOrDemo'), 'deployed bundle contains the route guards (run npm run build:api if not)');
}

main()
  .catch((err) => {
    console.error('Unexpected test error:', err);
    failed++;
  })
  .finally(() => {
    // Leave the seeded learner as we found her
    cbeDb.updateStudent(AMINA, aminaOriginal);
    server.close();
    console.log(`\nRESULTS: ${passed} PASSED, ${failed} FAILED`);
    if (failed > 0) process.exit(1);
    console.log('🎉 API AUTH HARDENING TESTS PASSED');
  });
