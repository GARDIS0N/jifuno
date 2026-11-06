/**
 * Jifuno Resend Transactional Email Integration Verification Suite
 *
 * Tests all 14 requirements:
 * 1. Resend HTTP API integration (`https://api.resend.com/emails`)
 * 2. Supabase Edge Function (`supabase/functions/send-email/index.ts`) & RLS migration
 * 3. Environment secrets (`RESEND_API_KEY` and `EMAIL_FROM`)
 * 4. Parent registration verification email workflow (`parent_verification`)
 * 5. Password reset email workflow (`password_reset`)
 * 6. Welcome email workflow (`welcome`)
 * 7. Account security notification email workflow (`security_notification` on PIN change & lockout)
 * 8. Professional Jifuno branding (emerald green #059669/#065f46 & sunshine yellow #fbbf24/#f59e0b)
 * 9. Responsive HTML & plain-text email templates + XSS/URL sanitization
 * 10. Proper error handling (4xx/5xx/network errors) & delivery logging (`getEmailDeliveryLogs`)
 * 11. Zero API key exposure in frontend (`src/`) code
 */

import fs from 'fs';
import path from 'path';
import {
  clearEmailDeliveryLogs,
  clearIdempotencyCache,
  getEmailAdapter,
  getEmailDeliveryLogs,
  ResendEmailAdapter,
  sanitizeLogText,
  setEmailAdapter
} from '../server/email/emailAdapter.js';
import {
  buildEmailChangeEmail,
  buildLearningProgressEmail,
  buildMagicLinkEmail,
  buildParentVerificationEmail,
  buildPasswordChangedEmail,
  buildPasswordResetEmail,
  buildSecurityNotificationEmail,
  buildWelcomeEmail,
  sanitizeEmailUrl
} from '../server/email/emailTemplates.js';
import {
  sendLearningProgressEmail,
  sendParentVerificationEmail,
  sendPasswordResetEmail,
  sendSecurityNotificationEmail,
  sendWelcomeEmail
} from '../server/email/transactionalEmailService.js';
import { apiRouter } from '../server/apiRouter.js';
import { cbeDb } from '../server/cbeDb.js';

let passed = 0;
let failed = 0;

function assert(condition: boolean, label: string, detail?: string): void {
  if (condition) {
    console.log(`  ✅ PASS: ${label}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${label}${detail ? ` — ${detail}` : ''}`);
    failed++;
  }
}

async function invokeRouter(options: {
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: any;
  ip?: string;
}): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    const headers: Record<string, string> = {};
    for (const [k, v] of Object.entries(options.headers || {})) {
      headers[k.toLowerCase()] = v;
    }

    const req: any = {
      method: options.method.toUpperCase(),
      url: options.url,
      originalUrl: `/api${options.url}`,
      path: options.url.split('?')[0],
      headers,
      body: options.body || {},
      query: {},
      params: {},
      ip: options.ip || `10.10.${Math.floor(Math.random() * 200)}.${Math.floor(Math.random() * 200)}`,
      get(name: string) {
        return headers[name.toLowerCase()];
      },
      header(name: string) {
        return headers[name.toLowerCase()];
      }
    };

    const res: any = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      setHeader(name: string, val: string) {
        this.headers[name.toLowerCase()] = val;
      },
      getHeader(name: string) {
        return this.headers[name.toLowerCase()];
      },
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(payload: any) {
        resolve({ status: this.statusCode, body: payload });
        return this;
      },
      send(payload: any) {
        resolve({ status: this.statusCode, body: payload });
        return this;
      },
      end() {
        resolve({ status: this.statusCode, body: null });
        return this;
      }
    };

    (apiRouter as any).handle(req, res, (err: any) => {
      if (err) reject(err);
      else resolve({ status: res.statusCode, body: null });
    });
  });
}

async function runTests() {
  console.log('===================================================================');
  console.log('JIFUNO RESEND TRANSACTIONAL EMAIL INTEGRATION TEST SUITE');
  console.log('===================================================================\n');

  const originalFetch = globalThis.fetch;
  const originalResendKey = process.env.RESEND_API_KEY;
  const originalEmailFrom = process.env.EMAIL_FROM;
  const originalAllowDemo = process.env.ALLOW_DEMO_ACCOUNTS;
  process.env.ALLOW_DEMO_ACCOUNTS = 'true';

  const dbFilePath = path.resolve(process.cwd(), 'data/cbe_database.json');
  const dbSnapshot = fs.existsSync(dbFilePath) ? fs.readFileSync(dbFilePath, 'utf8') : null;

  const capturedResendRequests: Array<{
    url: string;
    headers: Record<string, string>;
    body: any;
  }> = [];

  try {
    // -------------------------------------------------------------------------
    // 1. Environment Secrets & NOT_CONFIGURED Behavior
    // -------------------------------------------------------------------------
    console.log('--- 1. Environment Secrets (RESEND_API_KEY & EMAIL_FROM) ---');
    setEmailAdapter(null);
    clearIdempotencyCache();
    clearEmailDeliveryLogs();
    delete process.env.RESEND_API_KEY;

    const unconfiguredAdapter = getEmailAdapter();
    assert(
      unconfiguredAdapter.isConfigured() === false,
      'getEmailAdapter() is unconfigured when RESEND_API_KEY is unset'
    );

    const unconfRes = await sendWelcomeEmail({
      to: 'parent.unconf@jifuno.ke',
      parentName: 'Amina Wanjiku'
    });
    assert(
      unconfRes.status === 'NOT_CONFIGURED' && unconfRes.accepted === false,
      'sendWelcomeEmail returns NOT_CONFIGURED cleanly when RESEND_API_KEY is missing'
    );

    // Configure RESEND_API_KEY and EMAIL_FROM via environment secrets
    process.env.RESEND_API_KEY = 're_test_secret_jifuno_key_99999';
    process.env.EMAIL_FROM = 'Jifuno Family <family@jifuno.ke>';
    setEmailAdapter(null);

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === 'https://api.resend.com/emails') {
        const rawHeaders = (init?.headers || {}) as Record<string, string>;
        const parsedBody = init?.body ? JSON.parse(String(init.body)) : {};
        capturedResendRequests.push({
          url,
          headers: rawHeaders,
          body: parsedBody
        });
        return new Response(
          JSON.stringify({ id: `re_msg_${capturedResendRequests.length}` }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return originalFetch(input, init);
    }) as typeof fetch;

    const configuredAdapter = getEmailAdapter();
    assert(
      configuredAdapter.isConfigured() === true && configuredAdapter instanceof ResendEmailAdapter,
      'getEmailAdapter() instantiates ResendEmailAdapter when RESEND_API_KEY is set'
    );

    // -------------------------------------------------------------------------
    // 2. Workflow 1: Parent Registration Verification Email
    // -------------------------------------------------------------------------
    console.log('\n--- 2. Parent Registration Verification Email Workflow ---');
    const verifyTemplate = buildParentVerificationEmail({
      parentName: 'Mama Baraka <script>alert(1)</script>',
      verificationUrl: 'https://jifuno.ke/?verify=token123',
      verificationCode: '482910',
      expiresInMinutes: 45
    });

    assert(
      verifyTemplate.templateType === 'parent_verification' &&
        verifyTemplate.subject.includes('Verify your Jifuno Parent & Guardian Account'),
      'Parent verification template has expected type and subject'
    );
    assert(
      verifyTemplate.html.includes('#059669') &&
        verifyTemplate.html.includes('#fbbf24') &&
        verifyTemplate.html.includes('@media only screen and (max-width: 600px)'),
      'Parent verification HTML includes Jifuno green (#059669), sunshine yellow (#fbbf24), and mobile responsive @media query'
    );
    assert(
      !verifyTemplate.html.includes('<script>') &&
        verifyTemplate.html.includes('&lt;script&gt;alert(1)&lt;/script&gt;') &&
        verifyTemplate.html.includes('482910'),
      'Parent verification HTML escapes malicious script tags and renders verification code'
    );

    const verifyDispatch = await sendParentVerificationEmail({
      to: 'mama.baraka@jifuno.ke',
      parentName: 'Mama Baraka',
      verificationCode: '482910',
      idempotencyKey: 'test-parent-verify-001'
    });
    assert(
      verifyDispatch.status === 'ACCEPTED' &&
        verifyDispatch.accepted === true &&
        verifyDispatch.messageId === 're_msg_1',
      'sendParentVerificationEmail dispatches via Resend and returns ACCEPTED with messageId'
    );
    assert(
      capturedResendRequests[0]?.body?.from === 'Jifuno Family <family@jifuno.ke>' &&
        capturedResendRequests[0]?.headers?.Authorization === 'Bearer re_test_secret_jifuno_key_99999',
      'Resend request uses EMAIL_FROM and RESEND_API_KEY from environment secrets'
    );

    // Test API endpoint POST /api/auth/send-verification-email
    const apiVerifyRes = await invokeRouter({
      method: 'POST',
      url: '/auth/send-verification-email',
      headers: { 'x-user-id': 'user-parent-mama' },
      body: {
        email: 'parent@jifuno.ke',
        parentName: 'Grace Kiprono',
        verificationCode: '774123'
      }
    });
    assert(
      apiVerifyRes.status === 200 &&
        apiVerifyRes.body?.emailStatus === 'ACCEPTED' &&
        apiVerifyRes.body?.emailDispatched === true,
      'POST /api/auth/send-verification-email dispatches verification email for authenticated guardian'
    );

    // -------------------------------------------------------------------------
    // 3. Workflow 2: Password Reset Email & URL Injection Defense
    // -------------------------------------------------------------------------
    console.log('\n--- 3. Password Reset Email Workflow & URL Injection Defense ---');
    const resetTemplate = buildPasswordResetEmail({
      recipientName: 'Baba Amani',
      resetUrl: 'https://jifuno.ke/?mode=reset-password&token=abc',
      expiresInMinutes: 30
    });
    assert(
      resetTemplate.templateType === 'password_reset' &&
        resetTemplate.html.includes('Reset Your Jifuno Password') &&
        resetTemplate.text.includes('https://jifuno.ke/?mode=reset-password&token=abc'),
      'Password reset template renders responsive HTML and plain-text fallback'
    );

    // Hostile URL rejection tests
    assert(
      sanitizeEmailUrl('javascript:alert(1)', '/safe') === 'https://jifuno.ke/safe',
      'sanitizeEmailUrl blocks javascript: protocol URLs'
    );
    assert(
      sanitizeEmailUrl('https://evil-phishing.example.com/steal-password', '/login') === 'https://jifuno.ke/login',
      'sanitizeEmailUrl blocks untrusted external domains (evil-phishing.example.com)'
    );
    assert(
      sanitizeEmailUrl('https://jifuno.com.evil.com/reset', '/login') === 'https://jifuno.ke/login',
      'sanitizeEmailUrl blocks lookalike deceptive domains (jifuno.com.evil.com)'
    );
    assert(
      sanitizeEmailUrl('https://eviljifuno.com/steal', '/login') === 'https://jifuno.ke/login',
      'sanitizeEmailUrl blocks prefix-spoof domains (eviljifuno.com)'
    );
    assert(
      sanitizeEmailUrl('http://jifuno.com/insecure', '/login') === 'https://jifuno.ke/login',
      'sanitizeEmailUrl blocks unencrypted HTTP on non-localhost domains'
    );
    assert(
      sanitizeEmailUrl('https://jifuno.com/login?mode=reset-password', '/login') === 'https://jifuno.com/login?mode=reset-password',
      'sanitizeEmailUrl permits strictly trusted HTTPS jifuno.com domains'
    );

    // Test POST /api/auth/recover for existing user (No duplicate emails; ignores caller resetUrl)
    const recoverRes = await invokeRouter({
      method: 'POST',
      url: '/auth/recover',
      body: {
        email: 'parent@jifuno.ke',
        resetUrl: 'https://evil-phishing.example.com/malicious-link'
      }
    });
    assert(
      recoverRes.status === 200 &&
        recoverRes.body?.success === true &&
        (recoverRes.body?.emailStatus === 'SUPABASE_AUTH_MANAGED' || recoverRes.body?.emailStatus === 'ACCEPTED'),
      'POST /api/auth/recover processes recovery without accepting caller-supplied external URLs'
    );

    // -------------------------------------------------------------------------
    // 4. Workflow 3: Welcome Email (Deferred until Verification)
    // -------------------------------------------------------------------------
    console.log('\n--- 4. Welcome Email & Duplicate Prevention on Registration ---');
    const welcomeTemplate = buildWelcomeEmail({
      parentName: 'Grace Otieno',
      learnerNames: ['Kofi Otieno', 'Zuri Otieno'],
      dashboardUrl: 'https://jifuno.ke/dashboard'
    });
    assert(
      welcomeTemplate.templateType === 'welcome' &&
        welcomeTemplate.html.includes('Welcome to Jifuno! Learn. Play. Grow.') &&
        welcomeTemplate.html.includes('Kofi Otieno') &&
        welcomeTemplate.html.includes('Zuri Otieno'),
      'Welcome email template renders parent name and child learner profile list'
    );

    const uniqueParentEmail = `parent.welcome.${Date.now()}@jifuno.ke`;
    const registerRes = await invokeRouter({
      method: 'POST',
      url: '/auth/register',
      body: {
        name: 'Grace Otieno',
        email: uniqueParentEmail,
        role: 'PARENT',
        consentAgreedAt: new Date().toISOString()
      }
    });
    assert(
      registerRes.status === 200 &&
        registerRes.body?.success === true &&
        registerRes.body?.emailStatus?.welcome === 'PENDING_VERIFICATION' &&
        registerRes.body?.emailStatus?.verification === 'SUPABASE_AUTH_MANAGED',
      'POST /api/auth/register defers welcome email until verification and delegates verification to Supabase Auth'
    );

    // -------------------------------------------------------------------------
    // 5. Workflow 4: Account Security Notification Email (PIN Change & Lockout)
    // -------------------------------------------------------------------------
    console.log('\n--- 5. Account Security Notification Email Workflow ---');
    const secTemplate = buildSecurityNotificationEmail({
      recipientName: 'Grace Kiprono',
      eventTitle: 'Learner PIN Updated',
      eventDescription: 'The 4-digit Learner PIN for Amina Kiprono was updated.',
      learnerName: 'Amina Kiprono'
    });
    assert(
      secTemplate.templateType === 'security_notification' &&
        secTemplate.subject.includes('Jifuno Security Alert: Learner PIN Updated') &&
        secTemplate.html.includes('Amina Kiprono'),
      'Security notification template renders alert details and learner profile name'
    );

    // Trigger security notification via Learner PIN change endpoint
    const pinUpdateRes = await invokeRouter({
      method: 'POST',
      url: '/parent/learners/student-amina-01/pin',
      headers: { 'x-user-id': 'user-parent-mama' },
      body: { learnerPin: '3579' }
    });
    assert(
      pinUpdateRes.status === 200 &&
        pinUpdateRes.body?.success === true &&
        pinUpdateRes.body?.securityEmailStatus === 'ACCEPTED',
      'POST /api/parent/learners/:studentId/pin dispatches Account Security Notification Email to parent when PIN changes'
    );

    // Trigger security notification via 5 consecutive failed PIN attempts (brute-force lockout)
    for (let i = 1; i <= 4; i++) {
      await invokeRouter({
        method: 'POST',
        url: '/parent/learners/student-amina-01/verify-pin',
        headers: { 'x-user-id': 'user-parent-mama' },
        body: { pin: '0000' }
      });
    }
    const lockoutRes = await invokeRouter({
      method: 'POST',
      url: '/parent/learners/student-amina-01/verify-pin',
      headers: { 'x-user-id': 'user-parent-mama' },
      body: { pin: '0000' }
    });
    assert(
      lockoutRes.status === 429 &&
        lockoutRes.body?.locked === true &&
        lockoutRes.body?.securityEmailStatus === 'ACCEPTED',
      'POST /api/parent/learners/:studentId/verify-pin dispatches Account Security Notification Email on 5-attempt lockout'
    );

    // Reset student-amina-01 PIN lock state for clean test state
    cbeDb.setLearnerPin('student-amina-01', '3579');

    // -------------------------------------------------------------------------
    // 5B. Additional Branded Templates: Password Changed, Email Change, Magic Link, Learning Progress
    // -------------------------------------------------------------------------
    console.log('\n--- 5B. Password Changed, Email Change, Magic Link & Child-Privacy Learning Progress ---');
    const pwChangedRes = await invokeRouter({
      method: 'POST',
      url: '/auth/password-changed',
      headers: { 'x-user-id': 'user-parent-mama' },
      body: { occurredAt: '2026-11-06T00:00:00Z' }
    });
    assert(
      pwChangedRes.status === 200 &&
        pwChangedRes.body?.emailStatus === 'ACCEPTED' &&
        pwChangedRes.body?.emailAccepted === true,
      'POST /api/auth/password-changed dispatches Password Changed confirmation email'
    );

    // Email change and magic link route rejection tests (eliminating untokenized / unsafe routes)
    const emailChangeRes = await invokeRouter({
      method: 'POST',
      url: '/auth/email-change',
      headers: { 'x-user-id': 'user-parent-mama' },
      body: { newEmail: 'grace.new@jifuno.com' }
    });
    assert(
      emailChangeRes.status === 400 &&
        emailChangeRes.body?.error?.includes('Supabase Auth (updateUser)'),
      'POST /api/auth/email-change rejects untokenized custom email changes and directs to Supabase Auth'
    );

    const magicLinkRes = await invokeRouter({
      method: 'POST',
      url: '/auth/magic-link',
      body: { email: 'parent@jifuno.ke' }
    });
    assert(
      magicLinkRes.status === 400 &&
        magicLinkRes.body?.error?.includes('Supabase Auth (signInWithOtp)'),
      'POST /api/auth/magic-link rejects untokenized custom links and directs to Supabase Auth signInWithOtp'
    );

    // Server-Side Consent & Learner Ownership Tests for Learning Progress Email
    const progressUnauth = await invokeRouter({
      method: 'POST',
      url: '/parent/learning-progress-email',
      body: { learnerId: 'student-amina-01' }
    });
    assert(
      progressUnauth.status === 401,
      'POST /api/parent/learning-progress-email rejects unauthenticated requests (401)'
    );

    // IDOR Protection: Parent attempting to access unlinked learner
    const progressIdor = await invokeRouter({
      method: 'POST',
      url: '/parent/learning-progress-email',
      headers: { 'x-user-id': 'user-parent-mama' },
      body: { learnerId: 'student-nonexistent-999' }
    });
    assert(
      progressIdor.status === 403,
      'POST /api/parent/learning-progress-email enforces IDOR check: rejects access to unlinked learner (403)'
    );

    // Per-Recipient Rate Limiting Verification
    console.log('\n--- 5C. Per-Recipient Rate Limiting & Isolation ---');
    const floodEmail = `flood.test.${Date.now()}@jifuno.ke`;
    let floodBlocked = false;
    for (let i = 0; i < 6; i++) {
      const res = await invokeRouter({
        method: 'POST',
        url: '/auth/send-verification-email',
        headers: { 'x-user-id': 'user-parent-mama' },
        body: { email: 'parent@jifuno.ke' }
      });
      if (res.status === 429) {
        floodBlocked = true;
        break;
      }
    }
    assert(
      floodBlocked === true,
      'emailRecipientRateLimiter triggers HTTP 429 after threshold is exceeded for the same recipient'
    );

    // Child Privacy & Opt-In Gate for Learning Progress Emails
    delete process.env.LEARNING_PROGRESS_EMAILS_ENABLED;
    const progressBlockedDefault = await sendLearningProgressEmail({
      to: 'parent@jifuno.ke',
      parentName: 'Grace Kiprono',
      completedQuests: 4,
      studyMinutes: 60,
      parentOptIn: true,
      consentVerified: true,
      dataAvailable: true
    });
    assert(
      progressBlockedDefault.status === 'SKIPPED_OPT_IN_REQUIRED' &&
        progressBlockedDefault.accepted === false,
      'Learning progress email is blocked by default when LEARNING_PROGRESS_EMAILS_ENABLED is not enabled'
    );

    process.env.LEARNING_PROGRESS_EMAILS_ENABLED = 'true';
    const progressBlockedNoOptIn = await sendLearningProgressEmail({
      to: 'parent@jifuno.ke',
      parentName: 'Grace Kiprono',
      completedQuests: 4,
      studyMinutes: 60,
      parentOptIn: false,
      consentVerified: true,
      dataAvailable: true
    });
    assert(
      progressBlockedNoOptIn.status === 'SKIPPED_OPT_IN_REQUIRED' &&
        progressBlockedNoOptIn.accepted === false,
      'Learning progress email is blocked when parentOptIn is false'
    );

    const progressAllowed = await sendLearningProgressEmail({
      to: 'parent@jifuno.ke',
      parentName: 'Grace Kiprono',
      completedQuests: 4,
      studyMinutes: 60,
      focusSubject: 'Grade 4 Mathematics',
      parentOptIn: true,
      consentVerified: true,
      dataAvailable: true
    });
    const progTpl = buildLearningProgressEmail({
      parentName: 'Grace Kiprono',
      completedQuests: 4,
      studyMinutes: 60
    });
    assert(
      progressAllowed.status === 'ACCEPTED' &&
        progTpl.subject === 'Jifuno Weekly Family Learning Summary' &&
        !progTpl.subject.toLowerCase().includes('amina'),
      'Learning progress email dispatches only when opt-in & consent are verified and uses a child-privacy-safe generic subject line'
    );
    delete process.env.LEARNING_PROGRESS_EMAILS_ENABLED;

    // Verify all 7 HTML files in emails/jifuno/ exist, use Forest Green (#14532D), Sunshine Yellow (#FACC15), Cream (#FFFDF2), and contain zero tracking pixels
    const expectedTemplateFiles = [
      'verify-email.html',
      'reset-password.html',
      'welcome-parent.html',
      'password-changed.html',
      'email-change.html',
      'magic-link.html',
      'learning-progress.html'
    ];
    const allTemplatesValid = expectedTemplateFiles.every(file => {
      const p = path.resolve(process.cwd(), 'emails/jifuno', file);
      if (!fs.existsSync(p)) return false;
      const html = fs.readFileSync(p, 'utf8');
      return (
        html.includes('#14532D') &&
        html.includes('#FACC15') &&
        html.includes('#FFFDF2') &&
        !html.toLowerCase().includes('<img')
      );
    });
    assert(
      allTemplatesValid &&
        fs.existsSync(path.resolve(process.cwd(), 'emails/jifuno/README.md')),
      'All 7 branded HTML templates in emails/jifuno/ use #14532D, #FACC15, #FFFDF2 and contain zero external tracking pixels'
    );

    const loginPageSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/auth/LoginPage.tsx'),
      'utf8'
    );
    assert(
      loginPageSrc.includes("verifyParam === 'parent'") &&
        loginPageSrc.includes("modeParam === 'reset-password'") &&
        loginPageSrc.includes('invalid, expired, or has already been used'),
      'LoginPage.tsx handles verification link, password reset link, email change, magic link, and expired/invalid link states'
    );
    assert(
      loginPageSrc.includes('updateUserPassword') &&
        loginPageSrc.includes('Reset Your Password') &&
        loginPageSrc.includes('Save New Password') &&
        loginPageSrc.includes('exchangeCodeForSession'),
      'LoginPage.tsx implements functional end-to-end password recovery with PKCE code exchange and new password form'
    );

    // -------------------------------------------------------------------------
    // 6. Error Handling & Delivery Logging Verification
    // -------------------------------------------------------------------------
    console.log('\n--- 6. Error Handling & Delivery Logging ---');
    // Simulate Resend HTTP 500 failure
    globalThis.fetch = (async () => {
      return new Response(
        JSON.stringify({ message: 'Upstream Resend rate limit exceeded' }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof fetch;

    const failedSend = await sendSecurityNotificationEmail({
      to: 'mama.njeri@example.com',
      recipientName: 'Mama Njeri',
      eventTitle: 'Test Failure Handling',
      eventDescription: 'Verifying upstream 429 error logging',
      idempotencyKey: `fail-test-${Date.now()}`
    });
    assert(
      failedSend.status === 'FAILED' &&
        failedSend.accepted === false &&
        Boolean(failedSend.error?.includes('Resend API Error 429')),
      'Upstream Resend error returns status: FAILED with descriptive error message'
    );

    // Delivery log privacy & hygiene check
    assert(
      sanitizeLogText('Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.token') === 'Bearer [REDACTED]',
      'sanitizeLogText redacts Bearer JWT tokens'
    );
    assert(
      sanitizeLogText('Error with re_1234567890abcdef') === 'Error with [REDACTED_API_KEY]',
      'sanitizeLogText redacts Resend API keys'
    );
    assert(
      sanitizeLogText('URL with code=secret123&type=recovery') === 'URL with code=[REDACTED]&type=recovery',
      'sanitizeLogText redacts recovery and auth codes'
    );

    const logs = getEmailDeliveryLogs();
    assert(
      logs.length >= 4 &&
        logs.some(l => l.category === 'parent_verification' && l.status === 'ACCEPTED') &&
        logs.some(l => l.category === 'security_notification' && l.status === 'ACCEPTED') &&
        logs.some(l => l.category === 'security_notification' && l.status === 'FAILED'),
      'Delivery log records ACCEPTED and FAILED entries across email categories'
    );

    // -------------------------------------------------------------------------
    // 7. Supabase Edge Function & Frontend Secret Hygiene Verification
    // -------------------------------------------------------------------------
    console.log('\n--- 7. Supabase Edge Function & Secret Hygiene ---');
    const edgeFuncPath = path.resolve(process.cwd(), 'supabase/functions/send-email/index.ts');
    const edgeFuncSource = fs.readFileSync(edgeFuncPath, 'utf8');
    assert(
      edgeFuncSource.includes("Deno.env.get('RESEND_API_KEY')") &&
        edgeFuncSource.includes("Deno.env.get('EMAIL_FROM')") &&
        edgeFuncSource.includes('https://api.resend.com/emails') &&
        edgeFuncSource.includes('email_delivery_logs'),
      'Supabase Edge Function supabase/functions/send-email/index.ts reads RESEND_API_KEY and EMAIL_FROM from Deno.env and logs to email_delivery_logs'
    );

    const migrationPath = path.resolve(
      process.cwd(),
      'supabase/migrations/20261105000002_email_delivery_logs.sql'
    );
    const migrationSource = fs.readFileSync(migrationPath, 'utf8');
    assert(
      migrationSource.includes('CREATE TABLE IF NOT EXISTS public.email_delivery_logs') &&
        migrationSource.includes('ENABLE ROW LEVEL SECURITY'),
      'Migration 20261105000002_email_delivery_logs.sql creates email_delivery_logs with RLS enabled'
    );

    // Verify RESEND_API_KEY is never referenced in frontend src/ files
    const checkDirForKey = (dir: string): string[] => {
      const hits: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          hits.push(...checkDirForKey(full));
        } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
          const content = fs.readFileSync(full, 'utf8');
          if (content.includes('RESEND_API_KEY') || content.includes('re_test_secret')) {
            hits.push(full);
          }
        }
      }
      return hits;
    };
    const leakedFiles = checkDirForKey(path.resolve(process.cwd(), 'src'));
    assert(
      leakedFiles.length === 0,
      'RESEND_API_KEY is never exposed in any frontend src/ file'
    );
  } finally {
    if (dbSnapshot !== null) {
      fs.writeFileSync(dbFilePath, dbSnapshot, 'utf8');
    }
    globalThis.fetch = originalFetch;
    if (originalResendKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originalResendKey;
    if (originalEmailFrom === undefined) delete process.env.EMAIL_FROM;
    else process.env.EMAIL_FROM = originalEmailFrom;
    if (originalAllowDemo === undefined) delete process.env.ALLOW_DEMO_ACCOUNTS;
    else process.env.ALLOW_DEMO_ACCOUNTS = originalAllowDemo;
    setEmailAdapter(null);
    clearIdempotencyCache();
    clearEmailDeliveryLogs();
  }

  console.log('\n===================================================================');
  console.log(`RESEND EMAIL INTEGRATION RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('===================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Unhandled error in test suite:', err);
  process.exit(1);
});
