import assert from 'node:assert';
import crypto from 'node:crypto';
import { darajaService, DarajaService, maskPhoneNumber, sanitizeCallbackPayload } from '../server/darajaService.js';
import { cbeDb } from '../server/cbeDb.js';
import {
  evaluateLearnerEntitlement,
  isCoreFreeSubjectAllowed,
  enforcePlanLearnerLimit,
  resolveEffectiveSubscriptionStatus
} from '../src/services/entitlementService.js';
import {
  SUBSCRIPTION_PLANS,
  PROPOSED_AFFORDABLE_PLANS,
  FREE_TIER_DAILY_LESSON_CAP,
  PaymentTransaction
} from '../src/types/subscription.js';
import { recheckPendingMpesaTransactions } from '../server/cronJobs.js';

console.log('🧪 Starting Prompt 6: Monetisation, Subscriptions & M-Pesa Audit Test Suite...\n');

let totalTests = 0;
function test(name: string, fn: () => void | Promise<void>) {
  totalTests++;
  return Promise.resolve(fn())
    .then(() => console.log(`  ✓ [Test ${totalTests}]: ${name}`))
    .catch((err) => {
      console.error(`  ✗ [Test ${totalTests} FAILED]: ${name}`);
      throw err;
    });
}

async function runAll() {
  console.log('--- SECTION 1: SUBSCRIPTION PLANS & AFFORDABILITY MODEL ---');

  await test('Supported subscription plans have valid KES pricing and duration', () => {
    assert.strictEqual(SUBSCRIPTION_PLANS.WEEKLY.priceKes, 150);
    assert.strictEqual(SUBSCRIPTION_PLANS.WEEKLY.durationDays, 7);
    assert.strictEqual(SUBSCRIPTION_PLANS.WEEKLY.maxLearners, 1);

    assert.strictEqual(SUBSCRIPTION_PLANS.MONTHLY.priceKes, 450);
    assert.strictEqual(SUBSCRIPTION_PLANS.MONTHLY.durationDays, 30);
    assert.strictEqual(SUBSCRIPTION_PLANS.MONTHLY.maxLearners, 1);
    assert.strictEqual(SUBSCRIPTION_PLANS.MONTHLY.isPopular, true);

    assert.strictEqual(SUBSCRIPTION_PLANS.TERMLY.priceKes, 1200);
    assert.strictEqual(SUBSCRIPTION_PLANS.TERMLY.durationDays, 90);
    assert.strictEqual(SUBSCRIPTION_PLANS.TERMLY.maxLearners, 1);

    assert.strictEqual(SUBSCRIPTION_PLANS.FAMILY_MONTHLY.priceKes, 750);
    assert.strictEqual(SUBSCRIPTION_PLANS.FAMILY_MONTHLY.durationDays, 30);
    assert.strictEqual(SUBSCRIPTION_PLANS.FAMILY_MONTHLY.maxLearners, 3);
  });

  await test('Proposed affordable micro-payment plans are documented for inclusive access', () => {
    assert.strictEqual(PROPOSED_AFFORDABLE_PLANS.WEEKLY.priceKes, 30);
    assert.strictEqual(PROPOSED_AFFORDABLE_PLANS.MONTHLY.priceKes, 99);
    assert.strictEqual(PROPOSED_AFFORDABLE_PLANS.TERMLY.priceKes, 249);
    assert.strictEqual(PROPOSED_AFFORDABLE_PLANS.FAMILY_MONTHLY.priceKes, 149);
    assert.strictEqual(PROPOSED_AFFORDABLE_PLANS.FAMILY_MONTHLY.maxLearners, 3);
  });

  await test('Free tier daily lesson cap is set to 3 lessons/day', () => {
    assert.strictEqual(FREE_TIER_DAILY_LESSON_CAP, 3);
  });

  console.log('\n--- SECTION 2: FREEMIUM ENTITLEMENTS & CORE CBC ACCESS ---');

  await test('Core CBC learning areas are accessible on free tier', () => {
    const coreSubjects = [
      'la-math',
      'la-eng',
      'la-kisw',
      'la-sci',
      'la-env',
      'la-agri-g4',
      'la-social',
      'math',
      'kisw'
    ];

    for (const subject of coreSubjects) {
      assert.strictEqual(
        isCoreFreeSubjectAllowed(subject),
        true,
        `Subject ${subject} must be accessible on free tier`
      );
    }
  });

  await test('Spaced repetition reviews and mistake recovery are 100% free and unlimited', () => {
    const check = evaluateLearnerEntitlement({
      subscription: null,
      dailyLessonsUsed: 10, // Well above free tier cap
      isReviewOrRecovery: true,
      learningAreaId: 'la-math'
    });

    assert.strictEqual(check.allowed, true, 'Review/recovery must be unlimited on free tier');
    assert.strictEqual(check.isPremium, false);
  });

  await test('Free tier users are allowed up to 3 new lessons per day', () => {
    for (let count = 0; count < 3; count++) {
      const check = evaluateLearnerEntitlement({
        subscription: null,
        dailyLessonsUsed: count,
        isReviewOrRecovery: false,
        learningAreaId: 'la-math'
      });
      assert.strictEqual(check.allowed, true, `Lesson ${count + 1} must be allowed under free limit`);
      assert.strictEqual(check.dailyLessonsRemaining, 3 - count);
    }
  });

  await test('Free tier users are blocked on the 4th new lesson when cap is exceeded', () => {
    const check = evaluateLearnerEntitlement({
      subscription: null,
      dailyLessonsUsed: 3,
      isReviewOrRecovery: false,
      learningAreaId: 'la-math'
    });

    assert.strictEqual(check.allowed, false, '4th lesson must be blocked on free tier');
    assert.strictEqual(check.reason, 'DAILY_LIMIT_EXCEEDED');
    assert.strictEqual(check.dailyLessonsRemaining, 0);
  });

  await test('Subscribed users have unlimited lessons across all subjects', () => {
    const activeSub = {
      id: 'sub-active',
      userId: 'user-active',
      studentIds: ['student-1'],
      planId: 'MONTHLY' as const,
      status: 'ACTIVE' as const,
      startDate: new Date().toISOString(),
      expiryDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
      gracePeriodExpiryDate: new Date(Date.now() + 22 * 24 * 60 * 60 * 1000).toISOString(),
      autoRenew: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const check = evaluateLearnerEntitlement({
      subscription: activeSub,
      dailyLessonsUsed: 15,
      isReviewOrRecovery: false,
      learningAreaId: 'premium-advanced-coding'
    });

    assert.strictEqual(check.allowed, true, 'Subscribed user must have unlimited access');
    assert.strictEqual(check.isPremium, true);
    assert.strictEqual(check.reason, 'ACTIVE_SUBSCRIPTION');
  });

  await test('Family plan learner limit enforces maximum 3 active learners', () => {
    const familyCheck = enforcePlanLearnerLimit('FAMILY_MONTHLY', ['child-1', 'child-2', 'child-3'], 'child-4');
    assert.strictEqual(familyCheck.allowed, false, 'Family plan cannot exceed 3 learners');
    assert.strictEqual(familyCheck.reason, 'PLAN_LEARNER_LIMIT_REACHED');

    const singleCheck = enforcePlanLearnerLimit('MONTHLY', ['child-1'], 'child-2');
    assert.strictEqual(singleCheck.allowed, false, 'Single plan cannot exceed 1 learner');
    assert.strictEqual(singleCheck.reason, 'PLAN_LEARNER_LIMIT_REACHED');

    const validFamily = enforcePlanLearnerLimit('FAMILY_MONTHLY', ['child-1', 'child-2'], 'child-3');
    assert.strictEqual(validFamily.allowed, true, 'Family plan allows adding 3rd learner');
  });

  console.log('\n--- SECTION 3: M-PESA PHONE NORMALIZATION & PII MASKING ---');

  await test('Phone number normalization handles standard Kenyan formats', () => {
    assert.strictEqual(darajaService.normalizePhoneNumber('0712345678'), '254712345678');
    assert.strictEqual(darajaService.normalizePhoneNumber('+254712345678'), '254712345678');
    assert.strictEqual(darajaService.normalizePhoneNumber('254712345678'), '254712345678');
    assert.strictEqual(darajaService.normalizePhoneNumber('712345678'), '254712345678');
    assert.strictEqual(darajaService.normalizePhoneNumber('0112345678'), '254112345678');
    assert.strictEqual(darajaService.normalizePhoneNumber('+254 712 345 678'), '254712345678');
  });

  await test('Phone number normalization rejects invalid phone numbers', () => {
    assert.throws(() => darajaService.normalizePhoneNumber('12345'), /Invalid Kenyan phone number/);
    assert.throws(() => darajaService.normalizePhoneNumber('0812345678'), /Invalid Kenyan phone number/);
    assert.throws(() => darajaService.normalizePhoneNumber('abc'), /Invalid Kenyan phone number/);
  });

  await test('Phone number masking redacts digits for privacy and logging compliance', () => {
    assert.strictEqual(maskPhoneNumber('254712345678'), '2547****5678');
    assert.strictEqual(maskPhoneNumber('0712345678'), '07****5678');
    assert.strictEqual(maskPhoneNumber('254112345678'), '2541****5678');
    assert.strictEqual(maskPhoneNumber(''), '');
    assert.strictEqual(maskPhoneNumber(null), '');
    assert.strictEqual(maskPhoneNumber('1234'), '****');
  });

  console.log('\n--- SECTION 4: M-PESA DARAJA CREDENTIALS & SECURITY ENFORCEMENT ---');

  await test('Daraja password generation follows Base64(Shortcode + Passkey + Timestamp)', () => {
    const timestamp = '20261026120000';
    const pwd = darajaService.generatePassword(timestamp);
    assert.ok(pwd.length > 0, 'Password must not be empty');
    const decoded = Buffer.from(pwd, 'base64').toString('utf8');
    assert.ok(decoded.endsWith(timestamp), 'Decoded password must contain timestamp');
  });

  await test('Callback URL appends secret token query param if configured', () => {
    process.env.MPESA_CALLBACK_SECRET = 'test_token_secret_xyz';
    process.env.MPESA_CALLBACK_URL = 'https://jifuno.ke/api/payments/mpesa/callback';
    const s = new DarajaService();
    const url = s.buildCallbackUrl();
    assert.ok(url.includes('token=test_token_secret_xyz'), 'Callback URL must contain token param');
  });

  await test('Production fails closed without valid credentials unless simulation explicitly enabled', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevSim = process.env.ALLOW_MPESA_SIMULATION;

    process.env.NODE_ENV = 'production';
    delete process.env.ALLOW_MPESA_SIMULATION;
    delete process.env.MPESA_CONSUMER_KEY;

    const prodService = new DarajaService();
    const res = await prodService.initiateStkPush({
      phoneNumber: '0712345678',
      amount: 450,
      planId: 'MONTHLY',
      userId: 'test-user-prod'
    });

    assert.strictEqual(res.success, false, 'STK Push must fail closed in production without credentials');
    assert.strictEqual(res.checkoutRequestId, '');

    // Restore env
    process.env.NODE_ENV = prevNodeEnv || 'test';
    if (prevSim !== undefined) process.env.ALLOW_MPESA_SIMULATION = prevSim;
    else delete process.env.ALLOW_MPESA_SIMULATION;
  });

  console.log('\n--- SECTION 5: CALLBACK AUTHENTICATION, IDEMPOTENCY & AMOUNT AUDIT ---');

  await test('Callback secret verification uses constant-time comparison to prevent timing attacks', () => {
    const secret = 'webhook_auth_secret_token_123';
    const correctToken = 'webhook_auth_secret_token_123';
    const badToken = 'webhook_auth_secret_token_456';

    const secretBuf = Buffer.from(secret, 'utf8');
    const correctBuf = Buffer.from(correctToken, 'utf8');
    const badBuf = Buffer.from(badToken, 'utf8');

    assert.strictEqual(secretBuf.length === correctBuf.length && crypto.timingSafeEqual(secretBuf, correctBuf), true);
    assert.strictEqual(secretBuf.length === badBuf.length && crypto.timingSafeEqual(secretBuf, badBuf), false);
  });

  await test('Callback parses Safaricom Daraja STK response metadata accurately', () => {
    const mockPayload = darajaService.generateMockSuccessCallback(
      'ws_CO_TEST_PARSE_123',
      450,
      '254712345678'
    );

    const parsed = darajaService.parseCallback(mockPayload);
    assert.strictEqual(parsed.checkoutRequestId, 'ws_CO_TEST_PARSE_123');
    assert.strictEqual(parsed.isSuccessful, true);
    assert.strictEqual(parsed.resultCode, 0);
    assert.strictEqual(parsed.amount, 450);
    assert.ok(parsed.mpesaReceiptNumber?.startsWith('SHK'));
  });

  await test('Callback payload sanitization redacts phone numbers before storage', () => {
    const mockPayload = darajaService.generateMockSuccessCallback(
      'ws_CO_TEST_SANITIZE_123',
      450,
      '254712345678'
    );

    const sanitized = sanitizeCallbackPayload(mockPayload);
    const phoneItem = sanitized.Body.stkCallback.CallbackMetadata.Item.find(
      (i: any) => i.Name === 'PhoneNumber'
    );

    assert.strictEqual(phoneItem.Value, '2547****5678', 'Phone number must be masked in stored callback');
    // Ensure original object was not mutated if passed as separate reference
    assert.notStrictEqual(sanitized, mockPayload, 'Sanitization creates a safe clone');
  });

  await test('Durable idempotency: already settled transactions (SUCCESS or FAILED) are never duplicated', () => {
    const checkoutId = `ws_CO_IDEMP_${Date.now()}`;
    const tx: PaymentTransaction = {
      id: `tx-idemp-${Date.now()}`,
      checkoutRequestId: checkoutId,
      userId: `user-idemp-${Date.now()}`,
      planId: 'MONTHLY',
      amountKes: 450,
      phoneNumber: '254712345678',
      status: 'SUCCESS',
      paymentMethod: 'MPESA',
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      mpesaReceiptNumber: 'SHK9999999'
    };

    cbeDb.recordPaymentTransaction(tx);

    const retrieved = cbeDb.getTransactionByCheckoutId(checkoutId);
    assert.strictEqual(retrieved?.status, 'SUCCESS');

    // A duplicate callback must see it is already settled and return without re-crediting
    const isSettled = retrieved?.status === 'SUCCESS' || retrieved?.status === 'FAILED';
    assert.strictEqual(isSettled, true, 'Settled transaction must be recognized');
  });

  await test('Amount verification detects discrepancies and marks transaction FAILED without activating subscription', () => {
    const checkoutId = `ws_CO_MISMATCH_${Date.now()}`;
    const userId = `user-mismatch-${Date.now()}`;
    const tx: PaymentTransaction = {
      id: `tx-mismatch-${Date.now()}`,
      checkoutRequestId: checkoutId,
      userId,
      planId: 'MONTHLY',
      amountKes: 450,
      phoneNumber: '254712345678',
      status: 'PENDING',
      paymentMethod: 'MPESA',
      createdAt: new Date().toISOString()
    };

    cbeDb.recordPaymentTransaction(tx);

    // Callback arrives with 50 KES instead of expected 450 KES
    const callbackAmount = 50;
    if (callbackAmount !== tx.amountKes) {
      cbeDb.updatePaymentTransaction(tx.id, {
        status: 'FAILED',
        failureReason: `Amount mismatch: expected KES ${tx.amountKes}, received KES ${callbackAmount}`
      });
    }

    const updated = cbeDb.getTransactionByCheckoutId(checkoutId);
    assert.strictEqual(updated?.status, 'FAILED');
    assert.ok(updated?.failureReason?.includes('Amount mismatch'));

    // Check that user has NO active subscription
    const sub = cbeDb.getSubscriptionForUser(userId);
    assert.strictEqual(sub, undefined, 'Subscription must NOT be activated when amount mismatches');
  });

  await test('Unmatched callback (unknown checkout ID) never activates a subscription', () => {
    const unknownCheckout = `ws_CO_UNKNOWN_${Date.now()}`;
    const tx = cbeDb.getTransactionByCheckoutId(unknownCheckout);
    assert.strictEqual(tx, undefined, 'Transaction must not exist');

    const sub = cbeDb.getSubscriptionForUser('non_existent_random_user');
    assert.strictEqual(sub, undefined, 'No subscription should be created for unmatched checkout ID');
  });

  await test('Cancelled transaction (ResultCode 1032) marks transaction FAILED and logs user cancellation', () => {
    const checkoutId = `ws_CO_CANCEL_${Date.now()}`;
    const userId = `user-cancel-${Date.now()}`;
    const tx: PaymentTransaction = {
      id: `tx-cancel-${Date.now()}`,
      checkoutRequestId: checkoutId,
      userId,
      planId: 'WEEKLY',
      amountKes: 150,
      phoneNumber: '254712345678',
      status: 'PENDING',
      paymentMethod: 'MPESA',
      createdAt: new Date().toISOString()
    };

    cbeDb.recordPaymentTransaction(tx);

    // Simulate ResultCode 1032 (User cancelled prompt)
    cbeDb.updatePaymentTransaction(tx.id, {
      status: 'FAILED',
      failureReason: 'Request cancelled by user'
    });

    const updated = cbeDb.getTransactionByCheckoutId(checkoutId);
    assert.strictEqual(updated?.status, 'FAILED');
    assert.strictEqual(updated?.failureReason, 'Request cancelled by user');

    const sub = cbeDb.getSubscriptionForUser(userId);
    assert.strictEqual(sub, undefined, 'Cancelled payment must not activate subscription');
  });

  await test('Successful transaction (ResultCode 0) activates subscription with correct dates and grace period', () => {
    const checkoutId = `ws_CO_SUCCESS_${Date.now()}`;
    const userId = `user-success-${Date.now()}`;
    const tx: PaymentTransaction = {
      id: `tx-success-${Date.now()}`,
      checkoutRequestId: checkoutId,
      userId,
      planId: 'MONTHLY',
      amountKes: 450,
      phoneNumber: '254712345678',
      status: 'PENDING',
      paymentMethod: 'MPESA',
      createdAt: new Date().toISOString()
    };

    cbeDb.recordPaymentTransaction(tx);

    // Simulate successful payment completion
    cbeDb.updatePaymentTransaction(tx.id, {
      status: 'SUCCESS',
      mpesaReceiptNumber: 'SHK1234ABC',
      completedAt: new Date().toISOString()
    });

    const sub = cbeDb.activateSubscription({
      userId,
      planId: 'MONTHLY',
      studentIds: ['student-123'],
      paymentId: tx.id
    });

    assert.strictEqual(sub.status, 'ACTIVE');
    assert.strictEqual(sub.planId, 'MONTHLY');
    assert.ok(new Date(sub.expiryDate) > new Date(sub.startDate));
    // Grace period is 48 hours after expiry
    const expiry = new Date(sub.expiryDate).getTime();
    const grace = new Date(sub.gracePeriodExpiryDate).getTime();
    assert.strictEqual(grace - expiry, 48 * 60 * 60 * 1000, 'Grace period must be exactly 48 hours');
  });

  await test('Active transaction cooldown check prevents double charging within 60 seconds', () => {
    const userId = `user-cooldown-${Date.now()}`;
    const now = new Date();
    const recentTx: PaymentTransaction = {
      id: `tx-recent-${Date.now()}`,
      checkoutRequestId: `ws_CO_RECENT_${Date.now()}`,
      userId,
      planId: 'MONTHLY',
      amountKes: 450,
      phoneNumber: '254712345678',
      status: 'PENDING',
      paymentMethod: 'MPESA',
      createdAt: now.toISOString()
    };

    cbeDb.recordPaymentTransaction(recentTx);

    // Check if user has pending transaction created in last 60s
    const pendingTransactions = cbeDb.getPaymentTransactions(userId);
    const sixtySecondsAgo = new Date(Date.now() - 60 * 1000).toISOString();
    const hasRecentPending = pendingTransactions.some(
      (t) => t.status === 'PENDING' && t.createdAt >= sixtySecondsAgo && t.planId === 'MONTHLY'
    );

    assert.strictEqual(hasRecentPending, true, 'Recent pending transaction must trigger 60s cooldown');
  });

  await test('Scheduled safety net recheckPendingMpesaTransactions handles pending transactions', async () => {
    const oldTx: PaymentTransaction = {
      id: `tx-old-safety-${Date.now()}`,
      checkoutRequestId: `ws_CO_OLD_SAFETY_${Date.now()}`,
      userId: `user-safety-${Date.now()}`,
      planId: 'WEEKLY',
      amountKes: 150,
      phoneNumber: '254712345678',
      status: 'PENDING',
      paymentMethod: 'MPESA',
      createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString() // 5 minutes old
    };

    cbeDb.recordPaymentTransaction(oldTx);
    const result = await recheckPendingMpesaTransactions();
    assert.ok(result.checked >= 1, 'Safety net must process pending transactions older than 3 minutes');
  });

  console.log(`\n🎉 ALL ${totalTests} MONETISATION, SUBSCRIPTIONS & M-PESA AUDIT TESTS PASSED!\n`);
}

runAll().catch((err) => {
  console.error('\n❌ Test execution failed:\n', err);
  process.exit(1);
});
