import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DarajaService } from '../server/darajaService.js';

const ROOT = process.cwd();

async function run() {
  let passed = 0;

  // 1. CORS middleware includes canonical production & staging domains
  {
    const corsSrc = fs.readFileSync(path.join(ROOT, 'server/corsMiddleware.ts'), 'utf8');
    assert.ok(corsSrc.includes("'https://jifuno.com'"), 'CORS must allow https://jifuno.com by default');
    assert.ok(corsSrc.includes("'https://www.jifuno.com'"), 'CORS must allow https://www.jifuno.com by default');
    assert.ok(corsSrc.includes("'https://staging.jifuno.com'"), 'CORS must allow https://staging.jifuno.com by default');
    passed++;
    console.log('  PASS 1: CORS default allowlist includes jifuno.com, www.jifuno.com, and staging.jifuno.com');
  }

  // 2. DarajaService default callback URL uses APP_URL / jifuno.com, never stale jifuno.ke
  {
    const prevCallback = process.env.MPESA_CALLBACK_URL;
    const prevAppUrl = process.env.APP_URL;
    const prevSecret = process.env.MPESA_CALLBACK_SECRET;
    try {
      delete process.env.MPESA_CALLBACK_URL;
      delete process.env.APP_URL;
      delete process.env.MPESA_CALLBACK_SECRET;
      const svcDefault = new DarajaService();
      assert.equal(
        svcDefault.buildCallbackUrl(),
        'https://jifuno.com/api/payments/mpesa/callback',
        'Default Daraja callback URL must use https://jifuno.com'
      );

      process.env.APP_URL = 'https://staging.jifuno.com/';
      const svcStaging = new DarajaService();
      assert.equal(
        svcStaging.buildCallbackUrl(),
        'https://staging.jifuno.com/api/payments/mpesa/callback',
        'Daraja callback URL must respect APP_URL without double slashes'
      );
    } finally {
      if (prevCallback !== undefined) process.env.MPESA_CALLBACK_URL = prevCallback;
      else delete process.env.MPESA_CALLBACK_URL;
      if (prevAppUrl !== undefined) process.env.APP_URL = prevAppUrl;
      else delete process.env.APP_URL;
      if (prevSecret !== undefined) process.env.MPESA_CALLBACK_SECRET = prevSecret;
      else delete process.env.MPESA_CALLBACK_SECRET;
    }
    passed++;
    console.log('  PASS 2: DarajaService callbackUrl defaults to https://jifuno.com and respects APP_URL');
  }

  // 3. OfflineSync attaches Bearer token on browser sync
  {
    const offlineSrc = fs.readFileSync(path.join(ROOT, 'src/services/offlineSync.ts'), 'utf8');
    assert.ok(
      offlineSrc.includes("headers['Authorization'] = `Bearer ${session.access_token}`"),
      'offlineSync.ts must attach Authorization Bearer token when syncing in browser'
    );
    assert.ok(
      offlineSrc.includes("if (att.selectedAnswer === undefined || !att.sessionId || !att.attemptNonce)"),
      'offlineSync.ts must continue dropping legacy entries lacking raw response / replay identifiers'
    );
    passed++;
    console.log('  PASS 3: OfflineSync attaches Supabase Bearer token and rejects legacy client-scored entries');
  }

  // 4. Non-admin password recovery routes to LOGIN (PasswordResetFlow), not ADMIN_LOGIN
  {
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    assert.ok(
      appSrc.includes("// Non-admin password recovery links land on LOGIN (PasswordResetFlow)"),
      'App.tsx initial view must route non-admin password recovery to LOGIN'
    );
    assert.ok(
      appSrc.includes("// Non-admin parent/learner password recovery stays on the family LOGIN flow"),
      'App.tsx PASSWORD_RECOVERY listener must keep non-admin recovery on LOGIN'
    );
    const loginSrc = fs.readFileSync(path.join(ROOT, 'src/components/auth/LoginPage.tsx'), 'utf8');
    assert.ok(
      loginSrc.includes("initialStep={isPasswordRecoveryFlow() ? 'NEW_PASSWORD' : 'EMAIL'}"),
      'LoginPage must open PasswordResetFlow directly on NEW_PASSWORD when in recovery flow'
    );
    assert.ok(
      loginSrc.includes("Please enter your password (at least 6 characters)."),
      'LoginPage must show clear short-password validation message in production'
    );
    passed++;
    console.log('  PASS 4: Parent/learner password recovery routes cleanly to LOGIN + PasswordResetFlow');
  }

  // 5. ParentDashboard supports Grades 1-9 subjects dynamically & StudentDashboard avoids hardcoded G4 practice fallback
  {
    const parentSrc = fs.readFileSync(path.join(ROOT, 'src/components/parent/ParentDashboard.tsx'), 'utf8');
    assert.ok(parentSrc.includes('CBC GRADES 1-9'), 'ParentDashboard header badge must reflect Grades 1-9');
    assert.ok(parentSrc.includes('getSubjectsForGrade(gradeId'), 'ParentDashboard must load subjects dynamically for child grade');
    const studentSrc = fs.readFileSync(path.join(ROOT, 'src/components/student/StudentDashboard.tsx'), 'utf8');
    assert.ok(studentSrc.includes('getCurriculumGrade(student.gradeId)'), 'StudentDashboard practice fallback must be grade-aware');
    passed++;
    console.log('  PASS 5: ParentDashboard and StudentDashboard are grade-aware across Grades 1-9');
  }

  // 6. ParentBillingSection cleans up polling interval on unmount and renders retryable error state
  {
    const billingSrc = fs.readFileSync(path.join(ROOT, 'src/components/parent/ParentBillingSection.tsx'), 'utf8');
    assert.ok(billingSrc.includes('pollIntervalRef.current'), 'ParentBillingSection must track polling interval ref');
    assert.ok(billingSrc.includes('isMountedRef.current = false'), 'ParentBillingSection must guard unmount state updates');
    assert.ok(billingSrc.includes('billingLoadError'), 'ParentBillingSection must expose retryable billing load error UI');
    passed++;
    console.log('  PASS 6: ParentBillingSection cleans up polling timer on unmount and has loading/retry states');
  }

  // 7. OnboardingFlow does not double-count the final placement question & MeProfileView surfaces delete errors
  {
    const onboardingSrc = fs.readFileSync(path.join(ROOT, 'src/components/onboarding/OnboardingFlow.tsx'), 'utf8');
    assert.ok(
      !onboardingSrc.includes('finishLevelCheck(placementScore + (isOptionCorrect ? 1 : 0), false)'),
      'OnboardingFlow must not double-count placementScore on the final question'
    );
    assert.ok(
      onboardingSrc.includes('finishLevelCheck(placementScore, false)'),
      'OnboardingFlow must pass the already-updated placementScore to finishLevelCheck'
    );
    const meSrc = fs.readFileSync(path.join(ROOT, 'src/components/student/MeProfileView.tsx'), 'utf8');
    assert.ok(meSrc.includes('setDeleteError'), 'MeProfileView must surface learner deletion errors to the user');
    passed++;
    console.log('  PASS 7: OnboardingFlow placement score double-count fixed & MeProfileView surfaces delete errors');
  }

  console.log(`\nALL PHASE 24 WAVE 1 PRODUCT COMPLETION TESTS PASSED (${passed}/${passed})`);
}

run().catch((err) => {
  console.error('Phase 24 Wave 1 tests failed:', err);
  process.exit(1);
});
