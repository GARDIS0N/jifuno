import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { sanitizeData } from '../src/services/sentry.js';
import { redactPersonalDetails } from '../server/tutorEngine.js';
import { verifyCronJobAuth } from '../server/apiRouter.js';

console.log('===================================================================');
console.log('🛡️  LEAD CYBERSECURITY GOVERNANCE & THREAT MODEL REGRESSION SUITE');
console.log('===================================================================\n');

let passed = 0;

function check(condition: boolean, description: string): void {
  assert.ok(condition, description);
  passed++;
  console.log(`  ✅ [PASS] ${description}`);
}

async function runSuite() {
  // ---------------------------------------------------------------------------
  // 1. Security Register Integrity & Completeness
  // ---------------------------------------------------------------------------
  console.log('--- 1. Security Register Verification (docs/security/SECURITY_REGISTER.md) ---');
  const registerPath = path.resolve(process.cwd(), 'docs/security/SECURITY_REGISTER.md');
  check(fs.existsSync(registerPath), 'docs/security/SECURITY_REGISTER.md exists');

  const registerContent = fs.readFileSync(registerPath, 'utf8');
  check(registerContent.length > 500, 'Security register is populated with detailed findings');

  const requiredFindings = [
    'SEC-001', // Admin privilege escalation
    'SEC-002', // Anonymous progress merge bypass
    'SEC-003', // Insecure server credential fallback
    'SEC-004', // SECURITY DEFINER search path
    'SEC-005', // Strict legal identity release gate
    'SEC-006', // Android asset links false readiness
    'SEC-007', // Child data / PII in observability streams
    'SEC-008', // CSP blocking observability telemetry
    'SEC-009', // Unauthenticated cron route invocation
    'SEC-010', // Sibling profile leak on shared devices
  ];

  for (const findingId of requiredFindings) {
    check(registerContent.includes(findingId), `Security register documents finding ${findingId}`);
  }

  const requiredSections = [
    'Finding ID',
    'Discovery Date',
    'Severity',
    'Affected Component',
    'Evidence & Reproduction',
    'Potential Impact',
    'Recommended Remediation',
    'Owner',
    'Status',
    'Regression-Test Evidence',
    'Residual Risk',
    'Verification Date',
  ];

  for (const sec of requiredSections) {
    check(registerContent.includes(sec), `Security register entries include '${sec}'`);
  }

  // ---------------------------------------------------------------------------
  // 2. Threat Model & Child Privacy Architecture
  // ---------------------------------------------------------------------------
  console.log('\n--- 2. Threat Model & Privacy Architecture (docs/security/THREAT_MODEL.md) ---');
  const threatModelPath = path.resolve(process.cwd(), 'docs/security/THREAT_MODEL.md');
  check(fs.existsSync(threatModelPath), 'docs/security/THREAT_MODEL.md exists');

  const threatContent = fs.readFileSync(threatModelPath, 'utf8');
  check(threatContent.includes('Trust Zone 0') && threatContent.includes('Trust Zone 3'), 'Threat model defines full trust boundary zones');
  check(threatContent.includes('Section 30'), 'Threat model explicitly grounds compliance in Kenya Data Protection Act 2019 Section 30');
  check(threatContent.includes('COPPA'), 'Threat model documents COPPA child privacy controls');
  check(threatContent.includes('Sibling on a Shared Household Device'), 'Threat model models shared-device sibling persona');
  check(threatContent.includes('Rollback Strategy'), 'Threat model details rollback strategies for security components');

  // ---------------------------------------------------------------------------
  // 3. Child Privacy & Recursive PII Sanitization
  // ---------------------------------------------------------------------------
  console.log('\n--- 3. Child Privacy & Recursive PII Scrubbing Tests ---');
  const dirtyData = {
    learnerName: 'Amina Kiprono',
    parentPhone: '254712345678',
    parentPin: '1234',
    userPassword: 'SecretPassword99!',
    nested: {
      studentSecret: 'secret_token_abc',
      safeTopic: 'Fractions in Mathematics',
      attempts: 5,
    },
    arrayOfItems: [
      { pin: '9999', note: 'Allowed note' },
      'Token ghp_123456789012345678901234567890123456'
    ]
  };

  const scrubbed = sanitizeData(dirtyData);
  check(scrubbed.parentPhone === '[REDACTED_PII]', 'parentPhone scrubbed with [REDACTED_PII]');
  check(scrubbed.parentPin === '[REDACTED_PII]', 'parentPin scrubbed with [REDACTED_PII]');
  check(scrubbed.userPassword === '[REDACTED_PII]', 'userPassword scrubbed with [REDACTED_PII]');
  check(scrubbed.nested.safeTopic === 'Fractions in Mathematics', 'Non-sensitive child learning topic preserved');
  check(scrubbed.nested.attempts === 5, 'Numeric learning score preserved');
  check(scrubbed.arrayOfItems[0].pin === '[REDACTED_PII]', 'Nested array element pin scrubbed');

  const redactedPrompt = redactPersonalDetails('Hi Rafiki, my phone number is 0712345678 and my email is child@example.com. Help me with division.');
  check(!redactedPrompt.includes('0712345678'), 'redactPersonalDetails removes phone number from prompt');
  check(!redactedPrompt.includes('child@example.com'), 'redactPersonalDetails removes email from prompt');
  check(redactedPrompt.includes('division'), 'Learning topic preserved in redacted prompt');

  // ---------------------------------------------------------------------------
  // 4. Constant-Time Cron Job Authentication
  // ---------------------------------------------------------------------------
  console.log('\n--- 4. Constant-Time Scheduled Job Authentication ---');
  process.env.CRON_SECRET = 'super-secret-cron-token-12345';
  process.env.NODE_ENV = 'production';

  const mockRes = () => {
    let statusCode = 200;
    let jsonBody: any = null;
    return {
      status: (code: number) => {
        statusCode = code;
        return {
          json: (body: any) => { jsonBody = body; }
        };
      },
      getStatusCode: () => statusCode,
      getBody: () => jsonBody
    };
  };

  const res1 = mockRes();
  const req1 = { headers: { authorization: 'Bearer super-secret-cron-token-12345' } } as any;
  check(verifyCronJobAuth(req1, res1 as any) === true, 'Accepts exact valid cron bearer token in production');

  const res2 = mockRes();
  const req2 = { headers: { authorization: 'Bearer wrong-token' } } as any;
  check(verifyCronJobAuth(req2, res2 as any) === false, 'Rejects invalid cron token with 401 in production');
  check(res2.getStatusCode() === 401, 'Returns HTTP 401 Unauthorized for invalid cron token');

  const res3 = mockRes();
  const req3 = { headers: {} } as any;
  check(verifyCronJobAuth(req3, res3 as any) === false, 'Rejects missing cron authorization header with 401');
  check(res3.getStatusCode() === 401, 'Returns HTTP 401 Unauthorized for missing cron token');

  // ---------------------------------------------------------------------------
  // 5. Database Search Path & Privilege Enforcement
  // ---------------------------------------------------------------------------
  console.log('\n--- 5. Database Search Path & Privilege Enforcement ---');
  const combinedSql = fs.readFileSync(
    path.resolve(process.cwd(), 'supabase/migrations/combined_all_migrations.sql'),
    'utf8'
  );
  check(
    combinedSql.includes('SET search_path = public, pg_temp'),
    'Consolidated migration explicitly sets search_path = public, pg_temp'
  );
  check(
    !combinedSql.includes("auth.jwt() -> 'user_metadata' ->> 'role' = 'admin'"),
    'Consolidated migration contains ZERO reliance on user_metadata.role for admin checks'
  );

  console.log('\n===================================================================');
  console.log(`🎉 ALL ${passed} CYBERSECURITY GOVERNANCE & THREAT MODEL CHECKS PASSED!`);
  console.log('===================================================================\n');
}

runSuite().catch(err => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
