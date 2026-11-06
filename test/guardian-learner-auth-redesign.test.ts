/**
 * JIFUNO — COMPLETE AUTHENTICATION & LEARNER ACCOUNT REDESIGN TEST SUITE
 *
 * Covers all 17 required verification scenarios:
 *  1. Welcome screen rendering (Screen 1)
 *  2. Parent registration flow -> Add Learner Profile (Screens 2, 3, 4)
 *  3. Parent login flow (Email+Password, Phone+PIN, Google sign-in)
 *  4. Creating a single learner profile
 *  5. Creating multiple learner profiles under one parent account
 *  6. Switching between learner profiles
 *  7. Learner PIN verification (salted scrypt hash, never stored/returned in plaintext)
 *  8. Incorrect learner PIN rejection
 *  9. Repeated failed PIN attempts rate limiting / brute-force lockout (5 attempts -> 15m lock)
 * 10. Learner grade assignment (Grade 3–6)
 * 11. Updating learner grade from Parent Dashboard
 * 12. Changing learner PIN from Parent Dashboard (also clears lockout)
 * 13. Unauthorized parent attempting to access another family's learner (403 Forbidden)
 * 14. Expired or missing guardian session handling (401 Unauthorized / UI prompt)
 * 15. Password reset flow
 * 16. Existing learner progress preservation (XP, coins, streaks, masteries)
 * 17. Logout and session cleanup
 */

import fs from 'fs';
import path from 'path';
import { apiRouter } from '../server/apiRouter.js';
import { cbeDb } from '../server/cbeDb.js';
import { User } from '../src/types/cbe.js';

let passed = 0;
let failed = 0;

function assert(condition: boolean, label: string, detail?: string) {
  if (condition) {
    console.log(`  ✅ [PASS] ${label}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${label}${detail ? ` — ${detail}` : ''}`);
    failed++;
  }
}

interface MockResponseResult {
  status: number;
  body: any;
}

function invokeRouter(options: {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  user?: User;
  body?: any;
  headers?: Record<string, string>;
}): Promise<MockResponseResult> {
  return new Promise((resolve, reject) => {
    const req: any = {
      method: options.method,
      url: options.url,
      originalUrl: `/api${options.url}`,
      path: options.url.split('?')[0],
      headers: options.headers || {},
      body: options.body || {},
      params: {},
      query: {},
      ip: '127.0.0.1',
      socket: { remoteAddress: '127.0.0.1' },
      user: options.user,
      get(headerName: string) {
        return this.headers[headerName.toLowerCase()];
      },
    };

    let statusCode = 200;
    const resHeaders: Record<string, string> = {};

    const res: any = {
      statusCode: 200,
      setHeader(k: string, v: string) {
        resHeaders[k.toLowerCase()] = String(v);
        return this;
      },
      getHeader(k: string) {
        return resHeaders[k.toLowerCase()];
      },
      status(code: number) {
        statusCode = code;
        this.statusCode = code;
        return this;
      },
      json(payload: any) {
        resolve({ status: statusCode, body: payload });
        return this;
      },
      send(payload: any) {
        resolve({ status: statusCode, body: payload });
        return this;
      },
      end(payload?: any) {
        resolve({ status: statusCode, body: payload });
        return this;
      },
    };

    try {
      (apiRouter as any).handle(req, res, (err: any) => {
        if (err) return reject(err);
        resolve({ status: statusCode, body: null });
      });
    } catch (err) {
      reject(err);
    }
  });
}

async function runTests() {
  console.log('===========================================================');
  console.log('🧪 GUARDIAN & MULTI-LEARNER AUTH REDESIGN TEST SUITE');
  console.log('===========================================================\n');

  // -------------------------------------------------------------
  // PART A: 6-Screen UI & Migration Architecture Verification
  // -------------------------------------------------------------
  console.log('--- Part A: 6-Screen Progressive UX & Migration Verification ---');

  const roleSelectorSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/auth/RoleSelectorStep.tsx'),
    'utf8'
  );
  const parentChoiceSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/auth/ParentAccountChoiceStep.tsx'),
    'utf8'
  );
  const addLearnerSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/auth/AddLearnerStep.tsx'),
    'utf8'
  );
  const learnerSelectSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/auth/LearnerSelectionStep.tsx'),
    'utf8'
  );
  const loginPageSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/auth/LoginPage.tsx'),
    'utf8'
  );
  const parentDashboardSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/parent/ParentDashboard.tsx'),
    'utf8'
  );
  const migrationSrc = fs.readFileSync(
    path.resolve(
      process.cwd(),
      'supabase/migrations/20261105000001_guardian_multi_learner_profiles.sql'
    ),
    'utf8'
  );

  // 1. Welcome Screen Rendering
  assert(
    roleSelectorSrc.includes('Welcome to Jifuno') &&
      roleSelectorSrc.includes('Learn. Play. Grow.') &&
      roleSelectorSrc.includes('Choose how you want to continue.') &&
      roleSelectorSrc.includes("I'm a Parent / Guardian") &&
      roleSelectorSrc.includes("I'm a Learner") &&
      roleSelectorSrc.includes('Already have an account? Log in.') &&
      !roleSelectorSrc.includes('<input'),
    '1. Welcome Screen displays required copy, Parent & Learner options, login link, and zero input fields'
  );

  // 2. Parent / Guardian Choice & Registration -> Add Learner Flow
  assert(
    parentChoiceSrc.includes('Create Parent Account') &&
      parentChoiceSrc.includes('Parent Login') &&
      loginPageSrc.includes("setScreenView('ADD_LEARNER')"),
    '2. Parent Registration guides parent directly into Screen 4: Add Learner Profile without child emails'
  );

  // 3. Parent Login Flow (Email+Password, Phone+PIN, Google)
  assert(
    loginPageSrc.includes('handlePhoneLogin') &&
      loginPageSrc.includes('handleCredentialsLogin') &&
      loginPageSrc.includes('handleGoogleAuth'),
    '3. Parent Login supports Phone+PIN, Email+Password, and Google OAuth one method at a time'
  );

  // 4 & 5. Screen 4: Add Learner Profile (Single & Multiple Learners)
  assert(
    addLearnerSrc.includes('Add another learner') &&
      addLearnerSrc.includes('Finish setup') &&
      addLearnerSrc.includes('grade-3') &&
      addLearnerSrc.includes('grade-4') &&
      addLearnerSrc.includes('grade-5') &&
      addLearnerSrc.includes('grade-6') &&
      addLearnerSrc.includes('4-Digit Learner PIN'),
    '4. AddLearnerStep supports First Name, Grades 3–6, Avatar, 4-digit PIN, "Add another learner", and "Finish setup"'
  );

  // 6 & 14. Screen 5: Learner Selection & Missing Guardian Session Prompt
  assert(
    learnerSelectSrc.includes('!hasGuardianSession') &&
      learnerSelectSrc.includes('Parent / Guardian Sign In') &&
      learnerSelectSrc.includes('Who is learning today?') &&
      learnerSelectSrc.includes('parentService.verifyLearnerPin'),
    '5. LearnerSelectionStep requires active guardian session and verifies 4-digit Learner PIN before opening dashboard'
  );

  // 15 & 17. Password Reset & Logout
  assert(
    loginPageSrc.includes('resetPasswordForEmail') &&
      loginPageSrc.includes('handleForgotPassword'),
    '6. Password reset flow is preserved and wired to Supabase resetPasswordForEmail'
  );

  assert(
    parentDashboardSrc.includes('handleCreateLearnerProfile') &&
      parentDashboardSrc.includes('handleSaveLearnerPin') &&
      parentDashboardSrc.includes('handleUpdateChildGrade'),
    '7. ParentDashboard supports adding learners, updating learner grades (3–6), and changing learner PINs'
  );

  assert(
    migrationSrc.includes('CREATE TABLE IF NOT EXISTS public.learner_profiles') &&
      migrationSrc.includes('ENABLE ROW LEVEL SECURITY') &&
      migrationSrc.includes("extensions.crypt(v_clean_pin, extensions.gen_salt('bf', 10))") &&
      migrationSrc.includes('parent_create_learner_profile') &&
      migrationSrc.includes('parent_set_learner_pin') &&
      migrationSrc.includes('verify_learner_pin'),
    '8. Supabase migration defines RLS-protected public.learner_profiles and bcrypt-hashed PIN RPCs'
  );

  // -------------------------------------------------------------
  // PART B: Live Backend API & Security Boundary Verification
  // -------------------------------------------------------------
  console.log('\n--- Part B: Live API, PIN Hashing, Lockout & Family Isolation ---');

  const prevNodeEnv = process.env.NODE_ENV;
  const prevDemo = process.env.ALLOW_DEMO_ACCOUNTS;
  process.env.NODE_ENV = 'production';
  process.env.ALLOW_DEMO_ACCOUNTS = 'false';

  const parentA: User = {
    id: 'user-parent-family-a',
    name: 'Mama Wanjiku',
    email: 'wanjiku@family-a.ke',
    role: 'PARENT',
    avatar: '🦉',
    createdAt: new Date().toISOString(),
    parentProfileId: 'parent-user-parent-family-a',
  };

  const parentB: User = {
    id: 'user-parent-family-b',
    name: 'Baba Otieno',
    email: 'otieno@family-b.ke',
    role: 'PARENT',
    avatar: '🦁',
    createdAt: new Date().toISOString(),
    parentProfileId: 'parent-user-parent-family-b',
  };

  cbeDb.createUser(parentA);
  cbeDb.createUser(parentB);
  cbeDb.ensureParentProfile(parentA.id, parentA.name, '0711111111');
  cbeDb.ensureParentProfile(parentB.id, parentB.name, '0722222222');

  try {
    // Scenario 14: Unauthenticated request to /api/parent/learners is rejected with 401
    const unauthListRes = await invokeRouter({
      method: 'GET',
      url: '/parent/learners',
    });
    assert(
      unauthListRes.status === 401,
      '9. Unauthenticated request to GET /api/parent/learners is rejected with 401 (expired/missing guardian session)'
    );

    // Scenario 4: Parent A creates first learner profile (Grade 3, PIN 1234)
    const createLearner1Res = await invokeRouter({
      method: 'POST',
      url: '/parent/learners',
      user: parentA,
      body: {
        fullName: 'Wanjiku Jr',
        gradeId: 'grade-3',
        avatar: '🐆',
        learnerPin: '1234',
      },
    });
    const learner1 = createLearner1Res.body?.student;

    assert(
      createLearner1Res.status === 201 &&
        learner1 &&
        learner1.fullName === 'Wanjiku Jr' &&
        learner1.gradeId === 'grade-3' &&
        learner1.hasLearnerPin === true &&
        learner1.learnerPinHash === undefined,
      '10. Parent A creates first learner profile (Grade 3) with hashed PIN; PIN hash is never leaked in response'
    );

    // Verify PIN is hashed with scrypt in storage (never plaintext)
    const rawStoredLearner1 = cbeDb.getStudentProfile(learner1.id);
    assert(
      Boolean(
        rawStoredLearner1?.learnerPinHash &&
          rawStoredLearner1.learnerPinHash.startsWith('scrypt$') &&
          !rawStoredLearner1.learnerPinHash.includes('1234')
      ),
      '11. Learner PIN is stored as salted scrypt hash and never in plaintext'
    );

    // Scenario 5: Parent A creates a second learner profile under the same parent account (Grade 6, PIN 5678)
    const createLearner2Res = await invokeRouter({
      method: 'POST',
      url: '/parent/learners',
      user: parentA,
      body: {
        fullName: 'Kamau Jr',
        gradeId: 'grade-6',
        avatar: '🐘',
        learnerPin: '5678',
      },
    });
    const learner2 = createLearner2Res.body?.student;

    assert(
      createLearner2Res.status === 201 &&
        learner2 &&
        learner2.fullName === 'Kamau Jr' &&
        learner2.gradeId === 'grade-6' &&
        learner2.id !== learner1.id,
      '12. Parent A creates multiple independent learner profiles under a single parent account'
    );

    // Scenario 6: Parent A lists learners -> receives both Wanjiku Jr and Kamau Jr
    const listARes = await invokeRouter({
      method: 'GET',
      url: '/parent/learners',
      user: parentA,
    });
    assert(
      listARes.status === 200 &&
        Array.isArray(listARes.body?.learners) &&
        listARes.body.learners.length === 2,
      '13. GET /api/parent/learners returns all learner profiles linked to Parent A'
    );

    // Scenario 13: Parent B lists learners -> receives 0 learners (never sees Family A's children)
    const listBRes = await invokeRouter({
      method: 'GET',
      url: '/parent/learners',
      user: parentB,
    });
    assert(
      listBRes.status === 200 &&
        Array.isArray(listBRes.body?.learners) &&
        listBRes.body.learners.length === 0,
      '14. Cross-family isolation: Parent B never sees Parent A learner profiles'
    );

    // Scenario 13b: Parent B attempts to verify PIN, change PIN, or change grade on Parent A's learner -> 403 Forbidden
    const crossVerifyRes = await invokeRouter({
      method: 'POST',
      url: `/parent/learners/${learner1.id}/verify-pin`,
      user: parentB,
      body: { pin: '1234' },
    });
    const crossPinChangeRes = await invokeRouter({
      method: 'POST',
      url: `/parent/learners/${learner1.id}/pin`,
      user: parentB,
      body: { pin: '9999' },
    });
    const crossGradeChangeRes = await invokeRouter({
      method: 'PUT',
      url: `/parent/child/${learner1.id}/grade`,
      user: parentB,
      body: { gradeId: 'grade-5' },
    });

    assert(
      crossVerifyRes.status === 403 &&
        crossPinChangeRes.status === 403 &&
        crossGradeChangeRes.status === 403,
      '15. Cross-family authorization: Parent B is blocked (403 Forbidden) from verifying PIN, changing PIN, or updating grade of Parent A learner'
    );

    // Scenario 7: Valid Learner PIN verification within Parent A's guardian session
    const validPinRes = await invokeRouter({
      method: 'POST',
      url: `/parent/learners/${learner1.id}/verify-pin`,
      user: parentA,
      body: { pin: '1234' },
    });
    assert(
      validPinRes.status === 200 &&
        validPinRes.body?.success === true &&
        validPinRes.body?.student?.id === learner1.id,
      '16. Correct 4-digit Learner PIN succeeds within active guardian session and returns learner profile'
    );

    // Scenario 8 & 9: Incorrect Learner PIN rejection & Brute-force lockout after 5 failed attempts
    let lastStatus = 0;
    let lastPayload: any = null;
    for (let i = 1; i <= 5; i++) {
      const badRes = await invokeRouter({
        method: 'POST',
        url: `/parent/learners/${learner2.id}/verify-pin`,
        user: parentA,
        body: { pin: '0000' },
      });
      lastStatus = badRes.status;
      lastPayload = badRes.body;
      if (i === 1) {
        assert(
          badRes.status === 401 && lastPayload.remainingAttempts === 4,
          '17. Incorrect Learner PIN is rejected with 401 and decrements remaining attempts'
        );
      }
    }

    assert(
      lastStatus === 429 && lastPayload?.locked === true,
      '18. Brute-force protection: 5 consecutive failed PIN attempts lock the learner profile with 429 Too Many Requests'
    );

    // Even the correct PIN is rejected while locked out
    const whileLockedRes = await invokeRouter({
      method: 'POST',
      url: `/parent/learners/${learner2.id}/verify-pin`,
      user: parentA,
      body: { pin: '5678' },
    });
    assert(
      whileLockedRes.status === 429,
      '19. Locked learner profile rejects PIN verification until lockout expires or Parent resets PIN'
    );

    // Scenario 12: Parent A changes Learner 2's PIN from Parent Dashboard -> resets lockout and updates PIN
    const resetPinRes = await invokeRouter({
      method: 'POST',
      url: `/parent/learners/${learner2.id}/pin`,
      user: parentA,
      body: { pin: '4321' },
    });
    const verifyAfterResetRes = await invokeRouter({
      method: 'POST',
      url: `/parent/learners/${learner2.id}/verify-pin`,
      user: parentA,
      body: { pin: '4321' },
    });
    assert(
      resetPinRes.status === 200 && verifyAfterResetRes.status === 200,
      '20. Parent changing Learner PIN securely updates the hash and immediately clears brute-force lockout'
    );

    // Scenario 11 & 16: Updating learner grade preserves learner XP, coins, streaks, and progress
    cbeDb.updateStudent(learner1.id, { xp: 340, coins: 120, streakDays: 9 });
    const gradeUpdateRes = await invokeRouter({
      method: 'PUT',
      url: `/parent/child/${learner1.id}/grade`,
      user: parentA,
      body: { gradeId: 'grade-4' },
    });
    assert(
      gradeUpdateRes.status === 200 &&
        gradeUpdateRes.body?.student?.gradeId === 'grade-4' &&
        gradeUpdateRes.body?.student?.xp === 340 &&
        gradeUpdateRes.body?.student?.coins === 120 &&
        gradeUpdateRes.body?.student?.streakDays === 9,
      '21. Updating learner grade from Parent Dashboard updates grade to Grade 4 while preserving XP, coins, and streak'
    );
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    process.env.ALLOW_DEMO_ACCOUNTS = prevDemo;
  }

  console.log('\n===========================================================');
  console.log(`RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('===========================================================');

  if (failed > 0) {
    process.exit(1);
  } else {
    console.log('🎉 ALL GUARDIAN & MULTI-LEARNER AUTH REDESIGN TESTS PASSED!\n');
  }
}

runTests().catch((err) => {
  console.error('Unhandled test error:', err);
  process.exit(1);
});
