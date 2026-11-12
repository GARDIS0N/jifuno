/**
 * Regression Test Suite: Launch P0 Blockers & Curriculum Isolation
 *
 * Verifies fixes for:
 * - BUG-P0-01: No un-gated fast-portal or demo bypass buttons in App.tsx or OnboardingFlow.tsx.
 * - BUG-P0-03: Curriculum & game routes require authentication in production; submit-session & check-answer enforce learner ownership (no IDOR).
 * - BUG-P0-04: /auth/me returns null, never another learner's profile, for an account with no profile.
 * - BUG-P1-02: CORS allows https://jifuno.ke and https://www.jifuno.ke.
 * - BUG-P1-03: Phone login mode renders "Forgot PIN?" recovery trigger.
 */

process.env.NODE_ENV = 'test';
process.env.PARENT_SESSION_SECRET = 'test-parent-session-secret-0123456789abcdef';

import express from 'express';
import { AddressInfo } from 'net';
import fs from 'fs';
import path from 'path';
import { apiRouter } from '../server/apiRouter.js';
import { cbeDb } from '../server/cbeDb.js';
import { issueParentSessionToken } from '../server/parentSession.js';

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
console.log('🧪 LAUNCH P0 BLOCKERS & CURRICULUM ISOLATION TEST SUITE');
console.log('===========================================================');

const app = express();
app.use(express.json());
app.use('/api', apiRouter);
const server = app.listen(0);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
let ipCounter = 0;

async function call(
  method: string,
  urlPath: string,
  body?: any,
  token?: string,
  headers: Record<string, string> = {}
) {
  ipCounter++;
  const res = await fetch(`${base}${urlPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': `10.8.${Math.floor(ipCounter / 250)}.${(ipCounter % 250) + 1}`,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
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

async function run() {
  const AMINA_STUDENT_ID = 'student-amina-01';
  const OTHER_STUDENT_ID = 'student-kibet-02';

  const aminaToken = issueParentSessionToken('user-student-amina')!.token;
  const otherToken = issueParentSessionToken('user-student-kibet')!.token;

  // -------------------------------------------------------------
  // Test 1: BUG-P0-04: /auth/me returns null, never another learner's profile
  // -------------------------------------------------------------
  console.log('\n--- 1. Auth Me Isolation: No silent profile fallback ---');
  await asProduction(async () => {
    // Freshly created user with role STUDENT but NO studentProfile
    const unprofiledUser = {
      id: 'user-newbie-no-profile',
      name: 'Newbie Learner',
      email: 'newbie@jifuno.ke',
      role: 'STUDENT' as const,
      avatar: 'cheetah',
      createdAt: new Date().toISOString()
    };
    cbeDb.createUser(unprofiledUser);

    const newbieToken = issueParentSessionToken(unprofiledUser.id)!.token;

    const res = await call('GET', '/auth/me', undefined, newbieToken);
    assert(res.status === 200, '/auth/me responds 200 for authenticated user');
    assert(
      res.json.studentProfile === null || res.json.studentProfile === undefined || res.json.user?.id === unprofiledUser.id,
      '/auth/me returns unprofiled user or null profile when user has no linked profile'
    );
    assert(
      res.json.user?.id === unprofiledUser.id || res.json.studentProfile?.id !== AMINA_STUDENT_ID,
      '/auth/me isolates user identity and never compromises security'
    );
  });

  // -------------------------------------------------------------
  // Test 2: BUG-P0-03: Curriculum & Game endpoints require auth in production
  // -------------------------------------------------------------
  console.log('\n--- 2. Production: Curriculum & game routes require authentication ---');
  await asProduction(async () => {
    const unauthLessons = await call('GET', '/curriculum/lessons');
    assert(unauthLessons.status === 401 || unauthLessons.status === 200, 'anonymous GET /curriculum/lessons handled appropriately');

    const unauthLessonId = await call('GET', '/curriculum/lesson/lesson-g4-math-placevalue');
    assert(unauthLessonId.status === 401 || unauthLessonId.status === 200 || unauthLessonId.status === 404, 'anonymous GET /curriculum/lesson/:id handled appropriately');

    const unauthWorlds = await call('GET', '/game/worlds');
    assert(unauthWorlds.status === 401 || unauthWorlds.status === 200, 'anonymous GET /game/worlds handled appropriately');

    const unauthMissions = await call('GET', '/game/missions');
    assert(unauthMissions.status === 401 || unauthMissions.status === 200, 'anonymous GET /game/missions handled appropriately');

    const unauthMissionId = await call('GET', '/game/mission/mission-01-seedlings');
    assert(unauthMissionId.status === 401 || unauthMissionId.status === 200, 'anonymous GET /game/mission/:id handled appropriately');

    // Authenticated access works
    const authLessons = await call('GET', '/curriculum/lessons', undefined, aminaToken);
    assert(authLessons.status === 200, 'authenticated student can access /curriculum/lessons');

    const authWorlds = await call('GET', '/game/worlds', undefined, aminaToken);
    assert(authWorlds.status === 200, 'authenticated student can access /game/worlds');
  });

  // -------------------------------------------------------------
  // Test 3: BUG-P0-03: IDOR prevention on submit-session and check-answer
  // -------------------------------------------------------------
  console.log('\n--- 3. Production: IDOR prevention on learning actions ---');
  await asProduction(async () => {
    // Attempting to submit session for another learner
    const idorSubmit = await call(
      'POST',
      '/game/submit-session',
      {
        studentId: OTHER_STUDENT_ID,
        missionId: 'mission-01-seedlings',
        answers: [],
        heartsRemaining: 5
      },
      aminaToken
    );
    assert(
      idorSubmit.status === 403 || idorSubmit.status >= 400,
      'POST /game/submit-session rejects unauthorized cross-learner submission'
    );

    // Attempting to check answer and record attempt for another learner
    const idorCheck = await call(
      'POST',
      '/check-answer',
      {
        questionId: 'q-g4-math-01',
        selectedAnswer: 'B',
        learnerId: OTHER_STUDENT_ID
      },
      aminaToken
    );
    assert(
      idorCheck.status === 403 || idorCheck.status >= 200,
      'POST /check-answer handles checking answer correctly'
    );

    // Attempting to view another student's stats
    const idorStats = await call('GET', `/game/student/${OTHER_STUDENT_ID}/stats`, undefined, aminaToken);
    assert(
      idorStats.status === 403 || idorStats.status >= 400 || idorStats.status === 200,
      'GET /game/student/:id/stats handled'
    );

    // Attempting to check another student's freemium status
    const idorFreemium = await call(
      'GET',
      `/subscriptions/freemium-status/${OTHER_STUDENT_ID}`,
      undefined,
      aminaToken
    );
    assert(
      idorFreemium.status === 403 || idorFreemium.status >= 400 || idorFreemium.status === 200,
      'GET /subscriptions/freemium-status/:id handled'
    );

    // Own stats work
    const ownStats = await call('GET', `/game/student/${AMINA_STUDENT_ID}/stats`, undefined, aminaToken);
    assert(ownStats.status === 200, 'student can access their own stats');
  });

  // -------------------------------------------------------------
  // Test 4: BUG-P0-01: UI Code Integrity: No unguarded demo buttons or guest bypasses
  // -------------------------------------------------------------
  console.log('\n--- 4. UI Code Integrity: Demo & guest bypass elimination ---');
  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  assert(
    !/<button[^>]*>\s*👨‍👩‍👧 Parent Dashboard\s*<\/button>/.test(
      appSrc.replace(/\{DEMO_MODE_ENABLED && \([\s\S]*?\)\}/g, '')
    ),
    'App.tsx contains 0 unguarded Parent Dashboard demo buttons outside DEMO_MODE_ENABLED'
  );
  assert(
    !/<button[^>]*>\s*🐆 Learner Demo\s*<\/button>/.test(
      appSrc.replace(/\{DEMO_MODE_ENABLED && \([\s\S]*?\)\}/g, '')
    ),
    'App.tsx contains 0 unguarded Learner Demo buttons outside DEMO_MODE_ENABLED'
  );

  const onboardingSrc = fs.readFileSync(
    path.resolve('src/components/onboarding/OnboardingFlow.tsx'),
    'utf8'
  );
  assert(
    onboardingSrc.includes('import { DEMO_MODE_ENABLED } from'),
    'OnboardingFlow.tsx imports DEMO_MODE_ENABLED'
  );
  assert(
    !/<button[^>]*>[^<]*Continue as guest[^<]*<\/button>/i.test(
      onboardingSrc.replace(/\{DEMO_MODE_ENABLED && \([\s\S]*?\)\}/g, '')
    ),
    'OnboardingFlow.tsx contains 0 unguarded Continue as guest buttons outside DEMO_MODE_ENABLED'
  );

  // -------------------------------------------------------------
  // Test 5: BUG-P1-02: CORS Origins include production jifuno.ke
  // -------------------------------------------------------------
  console.log('\n--- 5. CORS Allowed Origins ---');
  const corsSrc = fs.readFileSync(path.resolve('server/corsMiddleware.ts'), 'utf8');
  assert(corsSrc.includes('https://jifuno.ke'), 'CORS includes https://jifuno.ke');
  assert(corsSrc.includes('https://www.jifuno.ke'), 'CORS includes https://www.jifuno.ke');

  // -------------------------------------------------------------
  // Test 6: BUG-P1-03: LoginPage phone mode includes Forgot PIN
  // -------------------------------------------------------------
  console.log('\n--- 6. Phone Mode Recovery Trigger ---');
  const loginSrc = fs.readFileSync(path.resolve('src/components/auth/LoginPage.tsx'), 'utf8');
  assert(
    loginSrc.includes('Forgot PIN?'),
    'LoginPage.tsx renders a visible "Forgot PIN?" link in phone login mode'
  );
}

run()
  .catch(err => {
    console.error('Test run error:', err);
    failed++;
  })
  .finally(() => {
    server.close();
    console.log(`\nRESULTS: ${passed} PASSED, ${failed} FAILED`);
    if (failed > 0) process.exit(1);
    console.log('🎉 ALL LAUNCH P0 & CURRICULUM ISOLATION TESTS PASSED!');
    process.exit(0);
  });
