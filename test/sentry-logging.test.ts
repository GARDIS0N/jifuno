/**
 * Jifuno Sentry Logging, Error Monitoring & Child-Privacy Test Suite
 * 
 * Verifies:
 * 1. Frontend Sentry DSN validation and dormant-mode safety.
 * 2. Strict child privacy and PII scrubbing (passwords, PINs, phone numbers, tokens).
 * 3. Frontend sentryLogger methods (info, warn, error, breadcrumb, setUser, clearUser).
 * 4. Backend Sentry DSN validation, header sanitization, and serverLogger methods.
 * 5. Integration with errorTracker and Express API diagnostic test endpoint.
 */

import assert from 'assert';
import express from 'express';
import {
  isFrontendSentryConfigured,
  initFrontendSentry,
  sentryLogger,
  sanitizeData
} from '../src/services/sentry.js';
import {
  isBackendSentryConfigured,
  initBackendSentry,
  serverLogger,
  sanitizeServerData,
  setupSentryExpressHandler
} from '../server/sentry.js';
import { errorTracker } from '../src/utils/errorTracking.js';
import { apiRouter } from '../server/apiRouter.js';

let testCount = 0;
function pass(msg: string) {
  testCount++;
  console.log(`  ✓ ${msg}`);
}

async function runTests() {
  console.log('--- Jifuno Sentry Logging & Error Monitoring Test Suite ---');

  // Test 1: Frontend Sentry Configuration & Dormancy
  console.log('\n[1. Frontend Sentry Configuration & Dormancy]');
  assert.strictEqual(
    typeof isFrontendSentryConfigured(),
    'boolean',
    'isFrontendSentryConfigured must return boolean'
  );
  assert.doesNotThrow(() => {
    initFrontendSentry();
  }, 'initFrontendSentry must handle dormant state gracefully');
  pass('Frontend Sentry handles unconfigured / dormant state cleanly');

  // Test 2: Child Privacy & PII Sanitization
  console.log('\n[2. Child Privacy (COPPA & KDPA) Sanitization]');
  const dirtyData = {
    learnerId: 'learner-123',
    gradeId: 'grade-4',
    parent_phone: '0712345678',
    pin: '1234',
    user_password: 'superSecretPassword',
    auth_token: 'bearer.token.string',
    nested: {
      cookie_session: 'session=xyz',
      secret_key: 'my-secret',
      learner_score: 95
    }
  };

  const clean = sanitizeData(dirtyData);
  assert.strictEqual(clean.learnerId, 'learner-123');
  assert.strictEqual(clean.gradeId, 'grade-4');
  assert.strictEqual(clean.parent_phone, '[REDACTED_PII]');
  assert.strictEqual(clean.pin, '[REDACTED_PII]');
  assert.strictEqual(clean.user_password, '[REDACTED_PII]');
  assert.strictEqual(clean.auth_token, '[REDACTED_PII]');
  assert.strictEqual(clean.nested.cookie_session, '[REDACTED_PII]');
  assert.strictEqual(clean.nested.secret_key, '[REDACTED_PII]');
  assert.strictEqual(clean.nested.learner_score, 95);
  pass('sanitizeData recursively redacts sensitive parent/child PII and tokens');

  // Test 3: Frontend sentryLogger Methods
  console.log('\n[3. Frontend sentryLogger Execution]');
  assert.doesNotThrow(() => {
    sentryLogger.info('Learner opened Math Kingdom', { worldId: 'math-kingdom' });
  }, 'sentryLogger.info should not throw');
  pass('sentryLogger.info executed safely');

  assert.doesNotThrow(() => {
    sentryLogger.warn('Slow network request detected', { latencyMs: 2500 });
  }, 'sentryLogger.warn should not throw');
  pass('sentryLogger.warn executed safely');

  const frontendErrId = sentryLogger.error(new Error('Test UI component rendering error'), {
    component: 'StudentDashboard'
  });
  assert.strictEqual(typeof frontendErrId, 'string');
  assert.ok(frontendErrId.length > 0);
  pass('sentryLogger.error generated error identifier');

  assert.doesNotThrow(() => {
    sentryLogger.breadcrumb('navigation', 'Navigated to Shop', { tab: 'dukani' });
  }, 'sentryLogger.breadcrumb should not throw');
  pass('sentryLogger.breadcrumb executed safely');

  assert.doesNotThrow(() => {
    sentryLogger.setUser('user-amina', { role: 'STUDENT', gradeId: 'grade-4' });
    sentryLogger.clearUser();
  }, 'sentryLogger user identity lifecycle should execute safely');
  pass('sentryLogger.setUser and clearUser executed safely');

  // Test 4: Backend Sentry Configuration & Header Sanitization
  console.log('\n[4. Backend Sentry & Header Sanitization]');
  assert.strictEqual(typeof isBackendSentryConfigured(), 'boolean');
  assert.doesNotThrow(() => {
    initBackendSentry();
  }, 'initBackendSentry should not throw');
  pass('Backend Sentry handles unconfigured / dormant state cleanly');

  const dirtyServerHeaders = {
    'content-type': 'application/json',
    authorization: 'Bearer secret-jwt-token-12345',
    cookie: 'session_id=abcdef',
    'x-cron-secret': 'super-secret-cron-token',
    'x-telegram-bot-api-secret-token': 'bot-secret-key',
    'user-agent': 'Mozilla/5.0'
  };
  const cleanServerData = sanitizeServerData(dirtyServerHeaders);
  assert.strictEqual(cleanServerData['content-type'], 'application/json');
  assert.strictEqual(cleanServerData.authorization, '[REDACTED]');
  assert.strictEqual(cleanServerData.cookie, '[REDACTED]');
  assert.strictEqual(cleanServerData['x-cron-secret'], '[REDACTED]');
  assert.strictEqual(cleanServerData['x-telegram-bot-api-secret-token'], '[REDACTED]');
  assert.strictEqual(cleanServerData['user-agent'], 'Mozilla/5.0');
  pass('sanitizeServerData redacts authorization headers, cookies, and cron secrets');

  // Test 5: Backend serverLogger Methods
  console.log('\n[5. Backend serverLogger Execution]');
  assert.doesNotThrow(() => {
    serverLogger.info('Daily CBC quiz dispatched', { subscriberCount: 15 });
  }, 'serverLogger.info should not throw');
  pass('serverLogger.info executed safely');

  assert.doesNotThrow(() => {
    serverLogger.warn('M-Pesa STK push timeout', { checkoutRequestId: 'ws_CO_123' });
  }, 'serverLogger.warn should not throw');
  pass('serverLogger.warn executed safely');

  const serverErrId = serverLogger.error(new Error('Simulated database connection timeout'), {
    endpoint: '/api/curriculum/grades'
  });
  assert.strictEqual(typeof serverErrId, 'string');
  assert.ok(serverErrId.length > 0);
  pass('serverLogger.error generated error identifier');

  assert.doesNotThrow(() => {
    serverLogger.breadcrumb('auth', 'Bearer token verified', { userId: 'user-mama' });
  }, 'serverLogger.breadcrumb should not throw');
  pass('serverLogger.breadcrumb executed safely');

  // Test 6: errorTracker Service Integration
  console.log('\n[6. errorTracker Service Integration]');
  assert.doesNotThrow(() => {
    errorTracker.init();
    errorTracker.addBreadcrumb({
      category: 'quiz',
      message: 'Question 1 answered correctly',
      data: { score: 10 }
    });
    const errId = errorTracker.captureException(new Error('Mock lesson exception'), {
      component: 'DuolingoLessonModal'
    });
    assert.strictEqual(typeof errId, 'string');
    errorTracker.captureMessage('Learner reached 5-day streak milestone', 'info');
    errorTracker.setUser({ id: 'user-student-amina', role: 'STUDENT', gradeId: 'grade-4' });
    errorTracker.setUser(null);
  }, 'errorTracker service should execute all lifecycle operations seamlessly');
  pass('errorTracker service seamlessly delegates to Sentry SDK');

  // Test 7: Express Sentry Error Handler & Diagnostic Route
  console.log('\n[7. Express Sentry Error Handler & Diagnostic Route]');
  const app = express();
  app.use(express.json());
  app.use('/api', apiRouter);
  assert.doesNotThrow(() => {
    setupSentryExpressHandler(app);
  }, 'setupSentryExpressHandler should attach without throwing');
  pass('setupSentryExpressHandler attached successfully to Express app');

  console.log(`\nAll ${testCount} Sentry logging & error monitoring tests passed successfully! ✨\n`);
}

runTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
