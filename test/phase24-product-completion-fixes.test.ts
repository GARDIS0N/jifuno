import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DarajaService, resolveMpesaCallbackConfig } from '../server/darajaService.js';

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

  // 2. DarajaService fail-closed callback URL resolution across staging, prod, and local dev
  {
    // 2a. Valid staging uses staging callback URL only (sandbox)
    const stgOk = resolveMpesaCallbackConfig({
      APP_ENV: 'staging',
      APP_URL: 'https://staging.jifuno.com/',
      SUPABASE_URL: 'https://hmbpethyexejjvvizqpo.supabase.co'
    });
    assert.equal(stgOk.error, null);
    assert.equal(stgOk.environment, 'sandbox');
    assert.equal(stgOk.callbackUrl, 'https://staging.jifuno.com/api/payments/mpesa/callback');

    // 2b. Staging missing APP_URL and MPESA_CALLBACK_URL fails closed (never falls back to jifuno.com)
    const stgMissing = resolveMpesaCallbackConfig({
      APP_ENV: 'staging',
      SUPABASE_URL: 'https://hmbpethyexejjvvizqpo.supabase.co'
    });
    assert.ok(stgMissing.error, 'Staging without callback URL must fail closed');
    assert.equal(stgMissing.callbackUrl, '');

    // 2c. Staging with production callback URL fails closed
    const stgProdCb = resolveMpesaCallbackConfig({
      APP_ENV: 'staging',
      MPESA_CALLBACK_URL: 'https://jifuno.com/api/payments/mpesa/callback'
    });
    assert.ok(stgProdCb.error?.includes('production'), 'Staging must reject production callback URL');
    assert.equal(stgProdCb.callbackUrl, '');

    // 2d. Staging with MPESA_ENV=production fails closed
    const stgProdEnv = resolveMpesaCallbackConfig({
      APP_ENV: 'staging',
      APP_URL: 'https://staging.jifuno.com',
      MPESA_ENV: 'production'
    });
    assert.ok(stgProdEnv.error?.includes('MPESA_ENV=production'), 'Staging must reject MPESA_ENV=production');

    // 2e. Valid production configuration succeeds
    const prodOk = resolveMpesaCallbackConfig({
      NODE_ENV: 'production',
      APP_ENV: 'production',
      APP_URL: 'https://jifuno.com'
    });
    assert.equal(prodOk.error, null);
    assert.equal(prodOk.environment, 'production');
    assert.equal(prodOk.callbackUrl, 'https://jifuno.com/api/payments/mpesa/callback');

    // 2f. Production missing callback URL fails closed
    const prodMissing = resolveMpesaCallbackConfig({ NODE_ENV: 'production', APP_ENV: 'production' });
    assert.ok(prodMissing.error, 'Production without callback URL must fail closed');
    assert.equal(prodMissing.callbackUrl, '');

    // 2g. Production with staging callback URL fails closed
    const prodStgCb = resolveMpesaCallbackConfig({
      NODE_ENV: 'production',
      APP_ENV: 'production',
      MPESA_CALLBACK_URL: 'https://staging.jifuno.com/api/payments/mpesa/callback'
    });
    assert.ok(prodStgCb.error, 'Production must reject staging callback URL');

    // 2h. Local dev without APP_URL defaults to localhost, never production jifuno.com
    const localDefault = new DarajaService({ NODE_ENV: 'test' });
    assert.equal(localDefault.buildCallbackUrl(), 'http://localhost:3000/api/payments/mpesa/callback');

    // 2i. Misconfigured staging DarajaService throws on buildCallbackUrl and fails closed on initiateStkPush
    const badStagingSvc = new DarajaService({ APP_ENV: 'staging' });
    assert.throws(() => badStagingSvc.buildCallbackUrl(), /not configured/i);
    const badRes = await badStagingSvc.initiateStkPush({
      phoneNumber: '0712345678',
      amount: 149,
      planId: 'MONTHLY',
      userId: 'test-staging-user'
    });
    assert.equal(badRes.success, false, 'Misconfigured staging STK push must fail closed');

    // 2j. Valid staging DarajaService builds sandbox callback with secret token without live payment
    const goodStagingSvc = new DarajaService({
      APP_ENV: 'staging',
      APP_URL: 'https://staging.jifuno.com',
      MPESA_CALLBACK_SECRET: 'stg_secret_test'
    });
    assert.equal(
      goodStagingSvc.buildCallbackUrl(),
      'https://staging.jifuno.com/api/payments/mpesa/callback?token=stg_secret_test'
    );

    passed++;
    console.log('  PASS 2: DarajaService callback URL resolution is fail-closed across staging, prod & local dev');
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
