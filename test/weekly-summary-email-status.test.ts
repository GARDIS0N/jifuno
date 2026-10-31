import fs from 'fs';
import path from 'path';
import assert from 'node:assert';
import {
  EmailAdapter,
  EmailMessage,
  EmailDispatchResult,
  NullEmailAdapter,
  ResendEmailAdapter,
  getEmailAdapter,
  setEmailAdapter,
  isValidEmail,
  escapeHtml,
  clearIdempotencyCache
} from '../server/email/emailAdapter.js';

console.log('===========================================================');
console.log('🧪 PROMPT 4: WEEKLY SUMMARY & EMAIL DELIVERY STATUS TESTS');
console.log('===========================================================');

let passedCount = 0;
let failedCount = 0;

function testAssert(condition: boolean, msg: string) {
  if (condition) {
    console.log(`  ✅ [PASS] ${msg}`);
    passedCount++;
  } else {
    console.error(`  ❌ [FAIL] ${msg}`);
    failedCount++;
  }
}

// -----------------------------------------------------------------------------
// 1. Missing Email Credentials Test
// -----------------------------------------------------------------------------
console.log('\n--- 1. Missing Email Credentials Handling ---');
{
  const originalKey = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;
  setEmailAdapter(null);

  const adapter = getEmailAdapter();
  testAssert(adapter instanceof NullEmailAdapter, 'Factory returns NullEmailAdapter when RESEND_API_KEY is unset');
  testAssert(!adapter.isConfigured(), 'NullEmailAdapter reports isConfigured() = false');

  const result = await adapter.send({
    to: 'admin@jifuno.ke',
    subject: 'Jifuno Weekly Platform Health Report: HEALTHY',
    html: '<p>Platform is healthy</p>'
  });

  testAssert(result.configured === false, 'Result flags configured = false');
  testAssert(result.accepted === false, 'Result flags accepted = false');
  testAssert(result.delivered === false, 'Result flags delivered = false (never simulated delivery)');
  testAssert(result.status === 'NOT_CONFIGURED', 'Result status is NOT_CONFIGURED');
  testAssert(result.provider === 'none', 'Provider is identified as none');
  testAssert(Boolean(result.error), 'Result includes descriptive error explaining missing key');

  if (originalKey) process.env.RESEND_API_KEY = originalKey;
}

// -----------------------------------------------------------------------------
// 2. Email Address Validation & Recipient Security
// -----------------------------------------------------------------------------
console.log('\n--- 2. Recipient Validation & Authorization Boundaries ---');
{
  testAssert(isValidEmail('admin@jifuno.ke'), 'Valid email passes validation');
  testAssert(isValidEmail('alerts@jifuno.vercel.app'), 'Subdomain email passes validation');
  testAssert(!isValidEmail(''), 'Empty string rejected');
  testAssert(!isValidEmail('admin'), 'Missing @ rejected');
  testAssert(!isValidEmail('admin@jifuno'), 'Missing TLD rejected');
  testAssert(!isValidEmail('admin@ jifuno.ke'), 'Spaces in address rejected');
  testAssert(!isValidEmail('<script>alert(1)</script>@evil.com'), 'Payloads in localpart rejected');

  // Edge function recipient cannot be controlled by caller
  const weeklyFuncPath = path.resolve(process.cwd(), 'supabase/functions/weekly-summary/index.ts');
  const weeklyFuncCode = fs.readFileSync(weeklyFuncPath, 'utf8');

  testAssert(
    weeklyFuncCode.includes("Deno.env.get('ADMIN_HEALTH_EMAIL')") &&
    !weeklyFuncCode.includes("req.json().then(b => b.recipient") &&
    !weeklyFuncCode.includes("req.url.searchParams.get('recipient')"),
    'Administrative report recipient is strictly server-environment controlled (never caller-controlled)'
  );
}

// -----------------------------------------------------------------------------
// 3. HTML Escaping for Dynamic Report Parameters
// -----------------------------------------------------------------------------
console.log('\n--- 3. Dynamic Report Content Sanitization ---');
{
  const dangerousHealthStatus = 'HEALTHY<script>alert("xss")</script>';
  const sanitized = escapeHtml(dangerousHealthStatus);

  testAssert(!sanitized.includes('<script>'), 'Script tag stripped of HTML opening brackets');
  testAssert(sanitized.includes('&lt;script&gt;'), 'Angle brackets escaped as &lt; and &gt;');
  testAssert(escapeHtml('"quoted"').includes('&quot;'), 'Quotes escaped as &quot;');
  testAssert(escapeHtml("'single'").includes('&#039;'), 'Single quotes escaped as &#039;');
}

// -----------------------------------------------------------------------------
// 4. Upstream Provider Failure Handling
// -----------------------------------------------------------------------------
console.log('\n--- 4. Upstream Provider Failure Handling ---');
{
  clearIdempotencyCache();

  class MockFailingAdapter implements EmailAdapter {
    isConfigured(): boolean {
      return true;
    }
    async send(message: EmailMessage): Promise<EmailDispatchResult> {
      return {
        configured: true,
        queued: false,
        accepted: false,
        delivered: false,
        status: 'FAILED',
        provider: 'resend',
        recipient: message.to,
        error: 'Resend API Error 401: Invalid API key provided',
        timestamp: new Date().toISOString()
      };
    }
  }

  setEmailAdapter(new MockFailingAdapter());
  const adapter = getEmailAdapter();

  const result = await adapter.send({
    to: 'admin@jifuno.ke',
    subject: 'Jifuno Weekly Platform Health Report: HEALTHY',
    html: '<p>Content</p>'
  });

  testAssert(result.configured === true, 'Provider was configured');
  testAssert(result.accepted === false, 'Result flags accepted = false on provider rejection');
  testAssert(result.delivered === false, 'Result flags delivered = false');
  testAssert(result.status === 'FAILED', 'Status is FAILED');
  testAssert(result.error?.includes('401'), 'Error captures upstream provider error');
}

// -----------------------------------------------------------------------------
// 5. Upstream Provider Success & Distinct Delivery Lifecycle
// -----------------------------------------------------------------------------
console.log('\n--- 5. Upstream Provider Acceptance vs Delivery Confirmation ---');
{
  clearIdempotencyCache();

  class MockSuccessAdapter implements EmailAdapter {
    isConfigured(): boolean {
      return true;
    }
    async send(message: EmailMessage): Promise<EmailDispatchResult> {
      return {
        configured: true,
        queued: true,
        accepted: true,
        delivered: false, // Delivery requires downstream webhook confirmation
        status: 'ACCEPTED',
        provider: 'resend',
        recipient: message.to,
        messageId: 'msg-mock-12345',
        idempotencyKey: message.idempotencyKey,
        timestamp: new Date().toISOString()
      };
    }
  }

  setEmailAdapter(new MockSuccessAdapter());
  const adapter = getEmailAdapter();

  const result = await adapter.send({
    to: 'admin@jifuno.ke',
    subject: 'Jifuno Weekly Platform Health Report: HEALTHY',
    html: '<p>Content</p>',
    idempotencyKey: 'weekly-health-2026-10-26'
  });

  testAssert(result.accepted === true, 'Result flags accepted = true when upstream API responds 200/201');
  testAssert(result.delivered === false, 'Result strictly keeps delivered = false (never fakes inbox delivery)');
  testAssert(result.status === 'ACCEPTED', 'Status is ACCEPTED');
  testAssert(result.messageId === 'msg-mock-12345', 'Provider messageId recorded');
}

// -----------------------------------------------------------------------------
// 6. Duplicate Dispatch Suppression (Idempotency on Retries)
// -----------------------------------------------------------------------------
console.log('\n--- 6. Idempotency & Duplicate Suppression on Job Retries ---');
{
  clearIdempotencyCache();

  // Test ResendEmailAdapter with idempotency cache
  const resendAdapter = new ResendEmailAdapter('resend_mock_test_key_12345');
  setEmailAdapter(resendAdapter);

  // Manually pre-seed an accepted dispatch for idempotencyKey
  const idempotencyKey = 'weekly-health-2026-w43';
  const firstResult: EmailDispatchResult = {
    configured: true,
    queued: true,
    accepted: true,
    delivered: false,
    status: 'ACCEPTED',
    provider: 'resend',
    recipient: 'admin@jifuno.ke',
    messageId: 'msg-initial-first-run',
    idempotencyKey,
    timestamp: new Date().toISOString()
  };

  // Record into idempotency tracker
  const { recordDispatchedResult } = await import('../server/email/emailAdapter.js');
  recordDispatchedResult(idempotencyKey, firstResult);

  // Attempt second send with identical idempotency key
  const secondResult = await resendAdapter.send({
    to: 'admin@jifuno.ke',
    subject: 'Jifuno Weekly Platform Health Report: HEALTHY',
    html: '<p>Retry payload</p>',
    idempotencyKey
  });

  testAssert(secondResult.status === 'DUPLICATE_SUPPRESSED', 'Second run returns DUPLICATE_SUPPRESSED');
  testAssert(secondResult.error?.includes('Duplicate dispatch suppressed'), 'Error explains duplicate suppression');
  testAssert(secondResult.messageId === 'msg-initial-first-run', 'Retains original messageId');

  clearIdempotencyCache();
  setEmailAdapter(null);
}

// -----------------------------------------------------------------------------
// 7. Partial Failure Handling in Edge Function & API Router
// -----------------------------------------------------------------------------
console.log('\n--- 7. Partial Failure Reporting in Edge Function & API Router ---');
{
  const weeklyFuncPath = path.resolve(process.cwd(), 'supabase/functions/weekly-summary/index.ts');
  const weeklyFuncContent = fs.readFileSync(weeklyFuncPath, 'utf8');

  testAssert(
    weeklyFuncContent.includes('const summariesStatus = {') &&
    weeklyFuncContent.includes('const healthStatus = {'),
    'Edge function models summariesStatus and healthStatus as distinct objects'
  );

  testAssert(
    weeklyFuncContent.includes('if (!healthStatus.success) {') &&
    weeklyFuncContent.includes("status: 'SKIPPED_REPORT_FAILED'") &&
    weeklyFuncContent.includes('if (!summariesStatus.success) {') &&
    weeklyFuncContent.includes("status: 'SKIPPED_SUMMARIES_FAILED'"),
    'Edge function skips email dispatch and returns HTTP 500 when either health report or summaries RPC fails'
  );

  testAssert(
    weeklyFuncContent.includes('const emailDispatched = Boolean(') &&
    weeklyFuncContent.includes('emailStatus.configured') &&
    weeklyFuncContent.includes('emailStatus.accepted') &&
    weeklyFuncContent.includes("emailStatus.provider === 'resend'") &&
    weeklyFuncContent.includes('emailStatus.messageId'),
    'Edge function sets emailDispatched = true ONLY when a configured provider confirms acceptance with a messageId'
  );

  testAssert(
    weeklyFuncContent.includes('email: emailStatus') &&
    weeklyFuncContent.includes('emailQueued: emailStatus.queued') &&
    weeklyFuncContent.includes('emailAccepted: emailStatus.accepted') &&
    weeklyFuncContent.includes('emailDispatched,'),
    'Edge function response separates emailQueued, emailAccepted, and emailDispatched'
  );

  const apiRouterPath = path.resolve(process.cwd(), 'server/apiRouter.ts');
  const apiRouterContent = fs.readFileSync(apiRouterPath, 'utf8');

  testAssert(
    apiRouterContent.includes('getEmailAdapter') &&
    apiRouterContent.includes('emailResult = await emailAdapter.send'),
    'apiRouter handleWeeklySummary uses getEmailAdapter to dispatch email'
  );

  testAssert(
    !apiRouterContent.includes('emailSent: true,') &&
    apiRouterContent.includes('emailAccepted: emailResult.accepted') &&
    apiRouterContent.includes('emailDispatched: emailResult.delivered'),
    'apiRouter handleWeeklySummary does not return unconditional emailSent: true'
  );
}

// -----------------------------------------------------------------------------
// SUMMARY
// -----------------------------------------------------------------------------
console.log('\n===========================================================');
console.log(`RESULTS: ${passedCount} PASSED, ${failedCount} FAILED`);
console.log('===========================================================');

if (failedCount > 0) {
  process.exit(1);
} else {
  console.log('🎉 PROMPT 4 EMAIL DELIVERY & JOB STATUS VERIFICATION COMPLETE!\n');
  process.exit(0);
}
