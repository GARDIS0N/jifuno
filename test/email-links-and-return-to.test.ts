import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildAppUrl,
  getCanonicalAppUrl,
  sanitizeReturnTo,
  isSafeReturnTo,
  parseDeepLinkTarget
} from '../src/utils/appUrl.js';
import {
  buildAppUrl as buildEdgeAppUrl,
  getEdgeCanonicalAppUrl
} from '../supabase/functions/_shared/appUrl.js';
import {
  renderWelcomeEmail,
  renderWeeklyParentSummaryEmail,
  renderAdminHealthReportEmail,
  renderLessonReminderEmail,
  renderPaymentReceiptEmail
} from '../src/services/emailTemplates.js';

console.log('=== Email Links & Deep-Link ReturnTo Test Suite ===');

const CANONICAL_ENV = { APP_URL: 'https://jifuno.com', NODE_ENV: 'production' };

// 1. Canonical URL helper: trailing slashes, duplicate slashes, query params
console.log('Test 1: buildAppUrl normalizes slashes and query parameters');
assert.equal(
  buildAppUrl('/learn', { source: 'welcome_email' }, { env: { APP_URL: 'https://jifuno.com///' }, isProd: true }),
  'https://jifuno.com/learn?source=welcome_email'
);
assert.equal(
  buildAppUrl('///parent///reports///', { learner: 'child-42', week: '2026-11-16', empty: '', nil: null }, { env: CANONICAL_ENV, isProd: true }),
  'https://jifuno.com/parent/reports?learner=child-42&week=2026-11-16'
);
assert.equal(
  buildAppUrl('/', undefined, { env: { APP_URL: 'https://jifuno.com/' }, isProd: true }),
  'https://jifuno.com'
);
assert.equal(
  buildEdgeAppUrl('//parent//reports', { learner: 'u-1', week: '2026-11-16' }, { baseUrl: 'https://jifuno.com/' }),
  'https://jifuno.com/parent/reports?learner=u-1&week=2026-11-16'
);
console.log('  ✓ Slash normalization and query serialization verified');

// 2. Missing env & vercel.app rejection in production
console.log('Test 2: Fails loudly in production when APP_URL is missing or vercel.app');
assert.throws(
  () => getCanonicalAppUrl({ env: {}, isProd: true }),
  /APP_URL.*must be configured in production/i
);
assert.throws(
  () => getCanonicalAppUrl({ env: { APP_URL: 'https://jifuno.vercel.app' }, isProd: true }),
  /canonical custom domain.*not "jifuno\.vercel\.app"/i
);
assert.throws(
  () => getEdgeCanonicalAppUrl({ baseUrl: '' }),
  /APP_URL secret is required/i
);
assert.throws(
  () => getEdgeCanonicalAppUrl({ baseUrl: 'https://jifuno.vercel.app' }),
  /canonical custom domain/i
);
// Non-production fallback works cleanly without throwing
const devUrl = buildAppUrl('/learn', { dev: 1 }, { env: {}, isProd: false });
assert.ok(devUrl.startsWith('https://') && !devUrl.includes('vercel.app'));
console.log('  ✓ Production fail-loud and non-prod fallback verified');

// 3. Dry-run URL generation for every email type (no real emails sent)
console.log('Test 3: Dry-run URL generation per email type');
const opts = { env: CANONICAL_ENV, isProd: true };

const welcome = renderWelcomeEmail({ parentName: 'Grace', childName: 'Amina' }, opts);
assert.equal(welcome.ctaUrl, 'https://jifuno.com/learn?source=welcome_email');
assert.ok(welcome.html.includes('href="https://jifuno.com/learn?source=welcome_email"'));
assert.ok(!welcome.html.includes('vercel.app'));

const weekly = renderWeeklyParentSummaryEmail(
  {
    parentName: 'Grace',
    childName: 'Amina',
    learnerId: 'student-amina-01',
    weekStartDate: '2026-11-16',
    weekRange: '16 Nov 2026 to 22 Nov 2026',
    lessons: 6,
    accuracy: 88,
    minutes: 45,
    streak: 5,
    unsubscribeUrl: 'https://gvddvgscydjzpqffwxrn.supabase.co/functions/v1/email-unsubscribe?u=uuid&t=sig'
  },
  opts
);
assert.equal(
  weekly.ctaUrl,
  'https://jifuno.com/parent/reports?learner=student-amina-01&week=2026-11-16&source=weekly_summary'
);
assert.ok(weekly.html.includes('learner=student-amina-01&amp;week=2026-11-16'));
assert.ok(!weekly.html.includes('vercel.app'));

const adminHealth = renderAdminHealthReportEmail(
  {
    systemHealth: 'HEALTHY',
    activeLearnersCount: 120,
    totalAttempts: 1840,
    averageAccuracyPct: 84,
    openProblemReports: 2
  },
  opts
);
assert.equal(adminHealth.ctaUrl, 'https://jifuno.com/admin?tab=health&source=weekly_health_email');

const reminder = renderLessonReminderEmail({ learnerName: 'Amina', missionId: 'mission-fractions-01' }, opts);
assert.equal(reminder.ctaUrl, 'https://jifuno.com/lesson/mission-fractions-01?source=daily_reminder');

const receipt = renderPaymentReceiptEmail(
  { parentName: 'Grace', amountKes: 499, receiptNumber: 'SJK81H29P0', planName: 'Family Monthly' },
  opts
);
assert.equal(receipt.ctaUrl, 'https://jifuno.com/billing?receipt=SJK81H29P0&source=payment_receipt');

const signupVerifyUrl = buildAppUrl('/learn', { verified: '1' }, opts);
const adminResetUrl = buildAppUrl('/admin/login', { mode: 'reset-password' }, opts);
const referralUrl = buildAppUrl('/learn', { ref: 'AMINA254' }, opts);

assert.equal(signupVerifyUrl, 'https://jifuno.com/learn?verified=1');
assert.equal(adminResetUrl, 'https://jifuno.com/admin/login?mode=reset-password');
assert.equal(referralUrl, 'https://jifuno.com/learn?ref=AMINA254');

// Verify Edge Function source files contain zero hardcoded jifuno.vercel.app
for (const rel of [
  'supabase/functions/send-welcome-email/index.ts',
  'supabase/functions/send-weekly-summaries/index.ts',
  'supabase/functions/weekly-summary/index.ts'
]) {
  const src = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
  assert.ok(!src.includes('jifuno.vercel.app'), `${rel} must not hardcode jifuno.vercel.app`);
  assert.ok(src.includes('buildAppUrl('), `${rel} must use shared buildAppUrl()`);
}
console.log('  ✓ All email templates & Edge Functions generate canonical deep links');

// 4. Open-redirect protection on returnTo
console.log('Test 4: sanitizeReturnTo blocks open redirects and preserves valid deep links');
const maliciousInputs = [
  'https://evil.com',
  'http://evil.com/phish',
  '//evil.com',
  '///evil.com/path',
  '/\\evil.com',
  '\\/evil.com',
  '/%2fevil.com',
  '/%5cevil.com',
  'javascript:alert(1)',
  'data:text/html,<script>alert(1)</script>',
  'evil.com/path',
  '/learn\r\nSet-Cookie: bad=1',
  '/login',
  '/admin/login',
  '/',
  ''
];
for (const bad of maliciousInputs) {
  assert.equal(sanitizeReturnTo(bad), null, `Must reject malicious/loop returnTo: ${JSON.stringify(bad)}`);
  assert.equal(isSafeReturnTo(bad), false);
}

assert.equal(
  sanitizeReturnTo('/parent/reports?learner=student-amina-01&week=2026-11-16'),
  '/parent/reports?learner=student-amina-01&week=2026-11-16'
);
assert.equal(
  sanitizeReturnTo('//learn' === '/learn' ? '/learn' : '/lesson//mission-01?source=daily_reminder'),
  '/lesson/mission-01?source=daily_reminder'
);

const parsedLesson = parseDeepLinkTarget('/lesson/mission-01?source=daily_reminder');
assert.equal(parsedLesson?.kind, 'LESSON');
assert.equal(parsedLesson?.missionId, 'mission-01');

const parsedReport = parseDeepLinkTarget('/parent/reports?learner=st-1&week=2026-11-16');
assert.equal(parsedReport?.kind, 'PARENT_REPORTS');
assert.equal(parsedReport?.learnerId, 'st-1');
assert.equal(parsedReport?.week, '2026-11-16');

const parsedBilling = parseDeepLinkTarget('/billing?receipt=SJK81H29P0');
assert.equal(parsedBilling?.kind, 'BILLING');

console.log('  ✓ Open-redirect defenses and deep-link parser verified');
console.log('\nSample generated canonical URLs:');
console.log('  Welcome:         ', welcome.ctaUrl);
console.log('  Weekly Summary:  ', weekly.ctaUrl);
console.log('  Admin Health:    ', adminHealth.ctaUrl);
console.log('  Lesson Reminder: ', reminder.ctaUrl);
console.log('  Payment Receipt: ', receipt.ctaUrl);
console.log('  Signup Verify:   ', signupVerifyUrl);
console.log('  Password Reset:  ', adminResetUrl);
console.log('  Referral Share:  ', referralUrl);
console.log('\nALL EMAIL LINK & RETURN-TO TESTS PASSED!');
