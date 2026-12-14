process.env.NODE_ENV = 'test';
process.env.PARENT_SESSION_SECRET = 'test-p2-security-secret-0123456789abcdef-xyz';

import express from 'express';
import { AddressInfo } from 'net';
import { apiRouter, setPostgresParentLinkCheckerForTests } from '../server/apiRouter.js';
import { isOriginAllowed } from '../server/corsMiddleware.js';
import { issueParentSessionToken } from '../server/parentSession.js';
import { cbeDb } from '../server/cbeDb.js';
import { gameEngine } from '../server/gameEngine.js';

let passed = 0;
let failed = 0;

function assert(cond: boolean, msg: string) {
  if (cond) {
    console.log(`  ✅ [PASS] ${msg}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${msg}`);
    failed++;
  }
}

console.log('===========================================================');
console.log('🛡️  P2 SECURITY HARDENING, IDOR, CORS, CRON & HEARTS SUITE');
console.log('===========================================================');

// 1. CORS allowlist check
console.log('\n--- 1. CORS explicit allowlist (no wildcard vercel.app) ---');
{
  const prevEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  assert(isOriginAllowed('https://jifuno.com') === true, 'allows https://jifuno.com');
  assert(isOriginAllowed('https://www.jifuno.com') === true, 'allows https://www.jifuno.com');
  assert(isOriginAllowed('https://jifuno.vercel.app') === true, 'allows exact https://jifuno.vercel.app');
  assert(isOriginAllowed('https://jifuno-evil.vercel.app') === false, 'rejects third-party https://jifuno-evil.vercel.app');
  assert(isOriginAllowed('http://localhost:9999') === false, 'rejects arbitrary localhost port in production');
  process.env.NODE_ENV = prevEnv;
}

const app = express();
app.use(express.json());
app.use('/api', apiRouter);
const server = app.listen(0);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
let ipCounter = 0;

async function call(method: string, urlPath: string, body?: any, token?: string) {
  ipCounter++;
  const res = await fetch(`${base}${urlPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': `10.77.${Math.floor(ipCounter / 250)}.${(ipCounter % 250) + 1}`,
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  let json: any = {};
  try {
    json = await res.json();
  } catch {}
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

const VICTIM_USER = 'user-p2-victim';
const VICTIM_STUDENT = 'student-p2-victim';
const LINKED_PARENT = 'user-p2-linked-parent';
const UNLINKED_PARENT = 'user-p2-unlinked-parent';
const ATTACKER_USER = 'user-p2-attacker';
const ATTACKER_STUDENT = 'student-p2-attacker';

const templateStudent = cbeDb.getStudentProfile('student-amina-01')!;
if (!cbeDb.findUserById(VICTIM_USER)) {
  cbeDb.createUser({
    id: VICTIM_USER,
    name: 'Victim Learner',
    email: 'p2-victim@example.com',
    role: 'STUDENT',
    avatar: 'cheetah',
    createdAt: new Date().toISOString(),
    studentProfileId: VICTIM_STUDENT
  } as any);
}
if (!cbeDb.getStudentProfile(VICTIM_STUDENT)) {
  cbeDb.createStudent({
    ...templateStudent,
    id: VICTIM_STUDENT,
    userId: VICTIM_USER,
    parentUserId: LINKED_PARENT,
    fullName: 'Victim Learner',
    xp: 250,
    coins: 90,
    hearts: 3,
    completedMissionIds: []
  });
}
if (!cbeDb.findUserById(LINKED_PARENT)) {
  cbeDb.createUser({
    id: LINKED_PARENT,
    name: 'Linked Parent',
    email: 'p2-linked-parent@example.com',
    role: 'PARENT',
    avatar: 'lion',
    createdAt: new Date().toISOString(),
    parentProfileId: 'parent-p2-linked'
  } as any);
}
if (!cbeDb.findUserById(UNLINKED_PARENT)) {
  cbeDb.createUser({
    id: UNLINKED_PARENT,
    name: 'Unlinked Parent',
    email: 'p2-unlinked-parent@example.com',
    role: 'PARENT',
    avatar: 'lion',
    createdAt: new Date().toISOString(),
    parentProfileId: 'parent-p2-unlinked'
  } as any);
}
if (!cbeDb.findUserById(ATTACKER_USER)) {
  cbeDb.createUser({
    id: ATTACKER_USER,
    name: 'Attacker Learner',
    email: 'p2-attacker@example.com',
    role: 'STUDENT',
    avatar: 'eagle',
    createdAt: new Date().toISOString(),
    studentProfileId: ATTACKER_STUDENT
  } as any);
}
if (!cbeDb.getStudentProfile(ATTACKER_STUDENT)) {
  cbeDb.createStudent({
    ...templateStudent,
    id: ATTACKER_STUDENT,
    userId: ATTACKER_USER,
    fullName: 'Attacker Learner',
    xp: 10,
    coins: 10,
    hearts: 5,
    completedMissionIds: []
  });
}

const victimToken = issueParentSessionToken(VICTIM_USER)!.token;
const linkedParentToken = issueParentSessionToken(LINKED_PARENT)!.token;
const unlinkedParentToken = issueParentSessionToken(UNLINKED_PARENT)!.token;
const attackerToken = issueParentSessionToken(ATTACKER_USER)!.token;

async function main() {
  await asProduction(async () => {
    // 2. /privacy/delete-data
    console.log('\n--- 2. POST /api/privacy/delete-data ---');
    const xpBefore = cbeDb.getStudentProfile(VICTIM_STUDENT)!.xp;
    let r = await call('POST', '/privacy/delete-data', { learnerId: VICTIM_STUDENT });
    assert(r.status === 401, 'unauthenticated /privacy/delete-data returns 401');
    r = await call('POST', '/privacy/delete-data', { learnerId: VICTIM_STUDENT }, attackerToken);
    assert(r.status === 403, 'unrelated student /privacy/delete-data returns 403');
    r = await call('POST', '/privacy/delete-data', { learnerId: VICTIM_STUDENT }, unlinkedParentToken);
    assert(r.status === 403, 'unlinked parent /privacy/delete-data returns 403');
    assert(cbeDb.getStudentProfile(VICTIM_STUDENT)!.xp === xpBefore, 'victim XP untouched after blocked delete attempts');
    r = await call('POST', '/privacy/delete-data', { learnerId: VICTIM_STUDENT }, linkedParentToken);
    assert(r.status === 200 && r.json.success === true, 'linked parent /privacy/delete-data succeeds');
    cbeDb.updateStudent(VICTIM_STUDENT, { xp: 250, coins: 90, hearts: 3 });

    // 3. /game/student/hearts cannot be increased directly by learner
    console.log('\n--- 3. POST /api/game/student/hearts (no direct increase) ---');
    r = await call('POST', '/game/student/hearts', { studentId: VICTIM_STUDENT, hearts: 5 }, victimToken);
    assert(r.status === 403, 'learner cannot directly increase hearts from 3 to 5');
    assert(cbeDb.getStudentProfile(VICTIM_STUDENT)!.hearts === 3, 'hearts unchanged after refused increase');
    r = await call('POST', '/game/student/hearts', { studentId: VICTIM_STUDENT, hearts: 2 }, victimToken);
    assert(r.status === 200 && cbeDb.getStudentProfile(VICTIM_STUDENT)!.hearts === 2, 'learner heart decrement (3 -> 2) allowed');

    // 4. /cron/maintenance fail-closed when CRON_SECRET unset
    console.log('\n--- 4. POST /api/cron/maintenance (fail-closed) ---');
    const prevCron = process.env.CRON_SECRET;
    delete process.env.CRON_SECRET;
    r = await call('POST', '/cron/maintenance', {});
    assert(r.status === 401 || r.status === 403, `unauthenticated /cron/maintenance fails closed when CRON_SECRET unset (got ${r.status})`);
    if (prevCron !== undefined) process.env.CRON_SECRET = prevCron;

    // 5. /game/submit-session auth + replay deduplication
    console.log('\n--- 5. POST /api/game/submit-session (auth + replay guard) ---');
    gameEngine.clearReplayCacheForTests();
    const mission = cbeDb.getMissions()[0];
    const missionQuestions = cbeDb.getQuestionsForMission(mission.id);
    const sampleAnswers = missionQuestions.slice(0, 2).map(q => ({
      questionId: q.id,
      selectedAnswer: q.correctOptionId ?? q.correctBoolean ?? 'opt-1',
      timeSpentSeconds: 5,
      usedHint: false
    }));

    r = await call('POST', '/game/submit-session', { studentId: VICTIM_STUDENT, missionId: mission.id, answers: sampleAnswers, sessionNonce: 'p2-n1' });
    assert(r.status === 401, 'unauthenticated submit-session returns 401');
    r = await call('POST', '/game/submit-session', { studentId: VICTIM_STUDENT, missionId: mission.id, answers: sampleAnswers, sessionNonce: 'p2-n1' }, attackerToken);
    assert(r.status === 403, 'unrelated student submit-session returns 403');

    const xp1 = cbeDb.getStudentProfile(VICTIM_STUDENT)!.xp;
    r = await call('POST', '/game/submit-session', { studentId: VICTIM_STUDENT, missionId: mission.id, answers: sampleAnswers, sessionNonce: 'p2-n1' }, victimToken);
    assert(r.status === 200 && !r.json.deduplicated, 'owner submit-session succeeds once');
    const xp2 = cbeDb.getStudentProfile(VICTIM_STUDENT)!.xp;
    assert(xp2 > xp1, 'first submission awards XP');

    r = await call('POST', '/game/submit-session', { studentId: VICTIM_STUDENT, missionId: mission.id, answers: sampleAnswers, sessionNonce: 'p2-n1' }, victimToken);
    assert(r.status === 200 && r.json.deduplicated === true && cbeDb.getStudentProfile(VICTIM_STUDENT)!.xp === xp2, 'replayed nonce awards 0 extra XP');

    // 6. /check-answer canonical lookup + learnerId auth
    console.log('\n--- 6. POST /api/check-answer ---');
    const mcq = cbeDb.getAllQuestions().find(q => q.type === 'MULTIPLE_CHOICE' && q.correctOptionId && q.options && q.options.length >= 2)!;
    const wrongOpt = mcq.options!.find(o => o.id !== mcq.correctOptionId)!.id;
    r = await call('POST', '/check-answer', { questionId: mcq.id, selectedAnswer: wrongOpt, questionData: { ...mcq, correctOptionId: wrongOpt } });
    assert(r.status === 200 && r.json.isCorrect === false, 'forged client questionData is ignored');
    r = await call('POST', '/check-answer', { questionId: mcq.id, selectedAnswer: mcq.correctOptionId, learnerId: VICTIM_STUDENT });
    assert(r.status === 401, 'unauthenticated /check-answer with learnerId returns 401');

    // 7. Protected Learner & Parent Routes Matrix
    console.log('\n--- 7. Protected Routes Ownership Matrix ---');
    const routes = [
      { method: 'POST', path: '/auth/merge-anonymous', body: { anonLearnerId: 'anon-1', targetLearnerId: VICTIM_STUDENT } },
      { method: 'GET', path: `/game/student/${VICTIM_STUDENT}/stats` },
      { method: 'GET', path: `/learning/review-queue?learnerId=${VICTIM_STUDENT}` },
      { method: 'POST', path: '/learning/process-review', body: { learnerId: VICTIM_STUDENT, questionId: mcq.id, isCorrect: true } },
      { method: 'POST', path: '/attempts/log', body: { learnerId: VICTIM_STUDENT, questionId: mcq.id, isCorrect: true, timeMs: 1000 } },
      { method: 'GET', path: `/parent/weekly-summary/${VICTIM_STUDENT}` }
    ];
    for (const rt of routes) {
      assert((await call(rt.method, rt.path, rt.body)).status === 401, `unauth ${rt.method} ${rt.path} -> 401`);
      assert((await call(rt.method, rt.path, rt.body, attackerToken)).status === 403, `attacker ${rt.method} ${rt.path} -> 403`);
      assert((await call(rt.method, rt.path, rt.body, unlinkedParentToken)).status === 403, `unlinked parent ${rt.method} ${rt.path} -> 403`);
      assert((await call(rt.method, rt.path, rt.body, victimToken)).status === 200, `owner ${rt.method} ${rt.path} -> 200`);
      assert((await call(rt.method, rt.path, rt.body, linkedParentToken)).status === 200, `linked parent ${rt.method} ${rt.path} -> 200`);
    }

    // 8. Cold-Start Server Restart Ownership Check (no student/parent link in in-memory cbeDb)
    console.log('\n--- 8. Cold-start ownership check (student-<uid> + Postgres parent fallback) ---');
    const COLD_CHILD_UID = '11111111-2222-4333-8444-555555555555';
    const COLD_CHILD_LEARNER_ID = `student-${COLD_CHILD_UID}`;
    const COLD_PARENT_UID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    const COLD_STRANGER_PARENT_UID = '99999999-8888-4777-8666-555555555555';

    if (!cbeDb.findUserById(COLD_CHILD_UID)) {
      cbeDb.createUser({
        id: COLD_CHILD_UID,
        name: 'Cold Start Child',
        email: 'cold-child@example.com',
        role: 'STUDENT',
        avatar: 'cheetah',
        createdAt: new Date().toISOString()
      } as any);
    }
    if (!cbeDb.findUserById(COLD_PARENT_UID)) {
      cbeDb.createUser({
        id: COLD_PARENT_UID,
        name: 'Cold Start Linked Parent',
        email: 'cold-parent@example.com',
        role: 'PARENT',
        avatar: 'lion',
        createdAt: new Date().toISOString()
      } as any);
    }
    if (!cbeDb.findUserById(COLD_STRANGER_PARENT_UID)) {
      cbeDb.createUser({
        id: COLD_STRANGER_PARENT_UID,
        name: 'Cold Start Stranger Parent',
        email: 'cold-stranger@example.com',
        role: 'PARENT',
        avatar: 'lion',
        createdAt: new Date().toISOString()
      } as any);
    }

    // Simulate Postgres profiles.parent_user_id having the link while in-memory cbeDb does NOT
    setPostgresParentLinkCheckerForTests(async (parentId, learnerId) => {
      return parentId === COLD_PARENT_UID && (learnerId === COLD_CHILD_UID || learnerId === COLD_CHILD_LEARNER_ID);
    });

    const coldChildToken = issueParentSessionToken(COLD_CHILD_UID)!.token;
    const coldParentToken = issueParentSessionToken(COLD_PARENT_UID)!.token;
    const coldStrangerToken = issueParentSessionToken(COLD_STRANGER_PARENT_UID)!.token;

    // Note: COLD_CHILD_LEARNER_ID is NOT in cbeDb.students and COLD_PARENT_UID is NOT in cbeDb.parents
    assert(
      (await call('GET', `/learning/review-queue?learnerId=${COLD_CHILD_LEARNER_ID}`, undefined, coldChildToken)).status === 200,
      'cold-start real child with student-<uid> gets 200 (not 401/403)'
    );
    assert(
      (await call('GET', `/parent/weekly-summary/${COLD_CHILD_LEARNER_ID}`, undefined, coldParentToken)).status === 200,
      'cold-start linked parent (link in Postgres only) gets 200 (not 401/403)'
    );
    assert(
      (await call('GET', `/parent/weekly-summary/${COLD_CHILD_LEARNER_ID}`, undefined, coldStrangerToken)).status === 403,
      'cold-start unlinked parent still gets 403'
    );

    // 9. POST /api/reports ownership & anonymous-ID guard
    console.log('\n--- 9. POST /api/reports ownership & anonymous ID guard ---');
    assert(
      (await call('POST', '/reports', { questionId: mcq.id, note: 'Typo in question' })).status === 200,
      'anonymous report with omitted learnerId succeeds (defaults to anonymous-learner)'
    );
    assert(
      (await call('POST', '/reports', { questionId: mcq.id, learnerId: 'guest-abc', note: 'Typo' })).status === 200,
      'anonymous report with guest-* ID succeeds'
    );
    assert(
      (await call('POST', '/reports', { questionId: mcq.id, learnerId: VICTIM_STUDENT, note: 'Forged' })).status === 401,
      'unauthenticated report under another learner ID returns 401'
    );
    assert(
      (await call('POST', '/reports', { questionId: mcq.id, learnerId: VICTIM_STUDENT, note: 'Forged' }, attackerToken)).status === 403,
      'authenticated attacker filing report under victim ID returns 403'
    );
    assert(
      (await call('POST', '/reports', { questionId: mcq.id, learnerId: VICTIM_STUDENT, note: 'Own report' }, victimToken)).status === 200,
      'authenticated owner filing report under own ID succeeds (200)'
    );
    assert(
      (await call('POST', '/reports', { questionId: mcq.id, learnerId: VICTIM_STUDENT, note: 'Parent report' }, linkedParentToken)).status === 200,
      'linked parent filing report under child ID succeeds (200)'
    );
  });

  server.close();
  console.log(`\n===========================================================`);
  console.log(`P2 Security Hardening: ${passed} passed, ${failed} failed`);
  console.log(`===========================================================`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(err => {
  console.error(err);
  server.close();
  process.exit(1);
});
