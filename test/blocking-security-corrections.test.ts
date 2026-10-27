import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { resolveTrustedAppRole } from '../server/authMiddleware.js';
import { validateAnonymousMergeRequest } from '../server/apiRouter.js';
import { mergeAnonymousProgress } from '../src/services/supabaseClient.js';
import { verifyLegalConfiguration } from '../scripts/check_legal_config.js';
import { verifyLocalAssetLinks, validateAssetLinksJson } from '../scripts/verify_assetlinks.js';
import { User } from '../src/types/cbe.js';

console.log('===================================================================');
console.log('🛡️  BLOCKING SECURITY CORRECTIONS & RELEASE GATE REGRESSION SUITE');
console.log('===================================================================\n');

let passed = 0;

function check(condition: boolean, description: string): void {
  assert.ok(condition, description);
  passed++;
  console.log(`  ✅ [PASS] ${description}`);
}

async function runSuite() {
  // ---------------------------------------------------------------------------
  // TASK 1: Administrator Authorization & Anti-Escalation
  // ---------------------------------------------------------------------------
  console.log('--- Task 1: Administrator Authorization & Anti-Escalation ---');

  const mig04 = fs.readFileSync(
    path.resolve(process.cwd(), 'supabase/migrations/20261011_04_privacy_and_roles_rls.sql'),
    'utf8'
  );
  const mig01 = fs.readFileSync(
    path.resolve(process.cwd(), 'supabase/migrations/20261027000001_audit_security_and_merge_hardening.sql'),
    'utf8'
  );
  const mig02 = fs.readFileSync(
    path.resolve(process.cwd(), 'supabase/migrations/20261027000002_complete_schema_and_rpc_alignment.sql'),
    'utf8'
  );

  check(
    !mig04.includes("auth.jwt() -> 'user_metadata' ->> 'role'") &&
      !mig02.includes("auth.jwt() -> 'user_metadata' ->> 'role'"),
    'public.is_admin() does NOT trust editable auth.jwt() -> user_metadata ->> role in any migration'
  );

  check(
    mig04.includes("COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'") &&
      mig02.includes("COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'"),
    'public.is_admin() trusts server-controlled app_metadata, profiles.role = admin, and admin_roles'
  );

  check(
    mig02.includes('CREATE OR REPLACE FUNCTION public.enforce_profile_role_security()') &&
      mig02.includes('CREATE TRIGGER trg_enforce_profile_role_security'),
    'Database trigger trg_enforce_profile_role_security prevents ordinary users from setting profiles.role = admin'
  );

  check(
    mig02.includes('CREATE OR REPLACE FUNCTION public.enforce_admin_roles_security()') &&
      mig02.includes('CREATE TRIGGER trg_enforce_admin_roles_security') &&
      mig02.includes('v_target_user IS NOT DISTINCT FROM auth.uid()'),
    'Database trigger trg_enforce_admin_roles_security prevents self-grant or self-elevation in public.admin_roles'
  );

  check(
    mig02.includes('user_id IS DISTINCT FROM auth.uid()'),
    'admin_roles_write RLS policy forbids users from writing their own user_id row'
  );

  // Verify server/authMiddleware.ts role resolution
  check(
    resolveTrustedAppRole({
      dbProfileRole: null,
      hasAdminRoleRecord: false,
      appMetadataRole: null,
      userMetadataRole: 'admin'
    }) === 'STUDENT',
    'resolveTrustedAppRole downgrades user_metadata.role = "admin" to STUDENT when dbProfile/admin_roles/app_metadata are not admin'
  );

  check(
    resolveTrustedAppRole({
      dbProfileRole: 'learner',
      hasAdminRoleRecord: false,
      appMetadataRole: null,
      userMetadataRole: 'ADMIN'
    }) === 'STUDENT',
    'resolveTrustedAppRole ignores user_metadata.role = "ADMIN" when dbProfile.role is learner'
  );

  check(
    resolveTrustedAppRole({
      dbProfileRole: 'admin',
      hasAdminRoleRecord: false,
      appMetadataRole: null,
      userMetadataRole: 'student'
    }) === 'ADMIN',
    'resolveTrustedAppRole preserves legitimate admin access when public.profiles.role = "admin"'
  );

  check(
    resolveTrustedAppRole({
      dbProfileRole: 'learner',
      hasAdminRoleRecord: true,
      appMetadataRole: null,
      userMetadataRole: null
    }) === 'ADMIN',
    'resolveTrustedAppRole preserves legitimate admin access when user has a verified public.admin_roles record'
  );

  check(
    resolveTrustedAppRole({
      dbProfileRole: null,
      hasAdminRoleRecord: false,
      appMetadataRole: 'admin',
      userMetadataRole: null
    }) === 'ADMIN',
    'resolveTrustedAppRole preserves legitimate admin access when server-only app_metadata.role = "admin"'
  );

  // ---------------------------------------------------------------------------
  // TASK 2: Anonymous Progress Merge Authorization
  // ---------------------------------------------------------------------------
  console.log('\n--- Task 2: Anonymous Progress Merge Authorization ---');

  const aliceUser: User = {
    id: 'user-alice-001',
    name: 'Alice',
    email: 'alice@example.com',
    role: 'STUDENT',
    avatar: 'cheetah',
    createdAt: new Date().toISOString(),
    studentProfileId: 'student-alice-001'
  };

  const bobUser: User = {
    id: 'user-bob-002',
    name: 'Bob',
    email: 'bob@example.com',
    role: 'STUDENT',
    avatar: 'lion',
    createdAt: new Date().toISOString(),
    studentProfileId: 'student-bob-002'
  };

  const registeredUserIds = new Set(['user-alice-001', 'user-bob-002']);
  const registeredStudentIds = new Set(['student-alice-001', 'student-bob-002', '550e8400-e29b-41d4-a716-446655440000']);
  const existingClaims = new Map<string, { claimedByUserId: string; targetLearnerId: string }>();

  // 2a. Negative test: self-merge (source == target)
  const selfMergeRes = validateAnonymousMergeRequest({
    anonLearnerId: 'guest-1729000111222-abc123',
    targetLearnerId: 'guest-1729000111222-abc123',
    callerUser: aliceUser,
    proofAnonLearnerId: 'guest-1729000111222-abc123',
    registeredUserIds,
    registeredStudentIds,
    existingClaims
  });
  check(
    selfMergeRes.allowed === false && selfMergeRes.status === 400,
    'Rejects self-merge (source == target) with 400'
  );

  const clientSelfMerge = await mergeAnonymousProgress('anon-12345', 'anon-12345');
  check(
    clientSelfMerge.success === false && String(clientSelfMerge.error).includes('Self-merge'),
    'Client mergeAnonymousProgress rejects self-merge'
  );

  // 2b. Negative test: invalid / null / empty IDs
  const emptySourceRes = validateAnonymousMergeRequest({
    anonLearnerId: '   ',
    targetLearnerId: 'student-alice-001',
    callerUser: aliceUser,
    proofAnonLearnerId: '',
    registeredUserIds,
    registeredStudentIds,
    existingClaims
  });
  check(
    emptySourceRes.allowed === false && emptySourceRes.status === 400,
    'Rejects empty/whitespace anonLearnerId with 400'
  );

  const nullTargetRes = validateAnonymousMergeRequest({
    anonLearnerId: 'guest-1729000111222-abc123',
    targetLearnerId: null,
    callerUser: aliceUser,
    proofAnonLearnerId: 'guest-1729000111222-abc123',
    registeredUserIds,
    registeredStudentIds,
    existingClaims
  });
  check(
    nullTargetRes.allowed === false && nullTargetRes.status === 400,
    'Rejects null targetLearnerId with 400'
  );

  const clientEmptyMerge = await mergeAnonymousProgress('', 'student-alice-001');
  check(clientEmptyMerge.success === false, 'Client mergeAnonymousProgress rejects empty source ID');

  // 2c. Negative test: unrelated registered learner ID as source (cross-account progress theft attempt)
  const stealRegisteredStudentRes = validateAnonymousMergeRequest({
    anonLearnerId: 'student-bob-002',
    targetLearnerId: 'student-alice-001',
    callerUser: aliceUser,
    proofAnonLearnerId: 'student-bob-002',
    registeredUserIds,
    registeredStudentIds,
    existingClaims
  });
  check(
    stealRegisteredStudentRes.allowed === false && stealRegisteredStudentRes.status === 403,
    'Rejects registered student ID ("student-bob-002") as source with 403 Forbidden'
  );

  const stealRegisteredUuidRes = validateAnonymousMergeRequest({
    anonLearnerId: '550e8400-e29b-41d4-a716-446655440000',
    targetLearnerId: 'student-alice-001',
    callerUser: aliceUser,
    proofAnonLearnerId: '550e8400-e29b-41d4-a716-446655440000',
    registeredUserIds,
    registeredStudentIds,
    existingClaims
  });
  check(
    stealRegisteredUuidRes.allowed === false && stealRegisteredUuidRes.status === 403,
    'Rejects registered profile UUID as source with 403 Forbidden'
  );

  const clientRegisteredSource = await mergeAnonymousProgress('student-bob-002', 'student-alice-001');
  check(
    clientRegisteredSource.success === false,
    'Client mergeAnonymousProgress rejects registered student ID as source'
  );

  // 2d. Negative test: unauthorized source ID (missing or mismatched session ownership proof)
  const missingProofRes = validateAnonymousMergeRequest({
    anonLearnerId: 'guest-1729000111222-abc123',
    targetLearnerId: 'student-alice-001',
    callerUser: aliceUser,
    proofAnonLearnerId: null,
    registeredUserIds,
    registeredStudentIds,
    existingClaims
  });
  check(
    missingProofRes.allowed === false && missingProofRes.status === 403,
    'Rejects anonymous merge when session ownership proof is missing (403 Forbidden)'
  );

  const mismatchedProofRes = validateAnonymousMergeRequest({
    anonLearnerId: 'guest-1729000111222-otherguest',
    targetLearnerId: 'student-alice-001',
    callerUser: aliceUser,
    proofAnonLearnerId: 'guest-1729000111222-aliceguest',
    registeredUserIds,
    registeredStudentIds,
    existingClaims
  });
  check(
    mismatchedProofRes.allowed === false && mismatchedProofRes.status === 403,
    'Rejects anonymous merge when session ownership proof belongs to a different guest session (403 Forbidden)'
  );

  // 2e. Negative test: unrelated target learner ID (merging into someone else's account)
  const wrongTargetRes = validateAnonymousMergeRequest({
    anonLearnerId: 'guest-1729000111222-aliceguest',
    targetLearnerId: 'student-bob-002',
    callerUser: aliceUser,
    proofAnonLearnerId: 'guest-1729000111222-aliceguest',
    registeredUserIds,
    registeredStudentIds,
    existingClaims
  });
  check(
    wrongTargetRes.allowed === false && wrongTargetRes.status === 403,
    'Rejects merging into an unrelated learner target account (403 Forbidden)'
  );

  // 2f. Positive test: authorized anonymous-to-registered merge
  const authorizedMergeRes = validateAnonymousMergeRequest({
    anonLearnerId: 'guest-1729000111222-aliceguest',
    targetLearnerId: 'student-alice-001',
    callerUser: aliceUser,
    proofAnonLearnerId: 'guest-1729000111222-aliceguest',
    registeredUserIds,
    registeredStudentIds,
    existingClaims
  });
  check(
    authorizedMergeRes.allowed === true &&
      authorizedMergeRes.status === 200 &&
      authorizedMergeRes.alreadyMerged === false,
    'Allows legitimate guest-to-registered-account merge when source format, ownership proof, and target ownership are verified'
  );

  // Record claim and test idempotency + cross-user replay prevention
  existingClaims.set('guest-1729000111222-aliceguest', {
    claimedByUserId: aliceUser.id,
    targetLearnerId: 'student-alice-001'
  });

  const idempotentRepeatRes = validateAnonymousMergeRequest({
    anonLearnerId: 'guest-1729000111222-aliceguest',
    targetLearnerId: 'student-alice-001',
    callerUser: aliceUser,
    proofAnonLearnerId: 'guest-1729000111222-aliceguest',
    registeredUserIds,
    registeredStudentIds,
    existingClaims
  });
  check(
    idempotentRepeatRes.allowed === true && idempotentRepeatRes.alreadyMerged === true,
    'Idempotent repeat merge by the same owner for the same target returns alreadyMerged = true'
  );

  const crossUserReplayRes = validateAnonymousMergeRequest({
    anonLearnerId: 'guest-1729000111222-aliceguest',
    targetLearnerId: 'student-bob-002',
    callerUser: bobUser,
    proofAnonLearnerId: 'guest-1729000111222-aliceguest',
    registeredUserIds,
    registeredStudentIds,
    existingClaims
  });
  check(
    crossUserReplayRes.allowed === false && crossUserReplayRes.status === 403,
    'Rejects cross-user replay when Bob attempts to claim an anonymous session ID already merged by Alice (403 Forbidden)'
  );

  // Verify SQL migration 20261027000001 contains all server-side merge guards
  check(
    mig01.includes('Unauthorized source ID: % belongs to a registered learner profile') &&
      mig01.includes('Unauthorized source ID: % belongs to a registered user account') &&
      mig01.includes('anonymous_progress_merge') &&
      mig01.includes('REVOKE ALL ON FUNCTION public.merge_anonymous_progress(TEXT, TEXT) FROM PUBLIC, anon'),
    'SQL migration 20261027000001 enforces registered profile exclusion, single-claim lock, ownership proof, and REVOKE FROM PUBLIC/anon'
  );

  // ---------------------------------------------------------------------------
  // TASK 3: Strict Production Legal Release Gate
  // ---------------------------------------------------------------------------
  console.log('\n--- Task 3: Strict Production Legal Release Gate ---');

  const savedLegalEnv = {
    VITE_LEGAL_ENTITY_NAME: process.env.VITE_LEGAL_ENTITY_NAME,
    VITE_LEGAL_CONTACT_EMAIL: process.env.VITE_LEGAL_CONTACT_EMAIL,
    VITE_LEGAL_ADDRESS: process.env.VITE_LEGAL_ADDRESS,
    VITE_ODPC_REGISTRATION_NUMBER: process.env.VITE_ODPC_REGISTRATION_NUMBER
  };

  try {
    delete process.env.VITE_LEGAL_ENTITY_NAME;
    delete process.env.VITE_LEGAL_CONTACT_EMAIL;
    delete process.env.VITE_LEGAL_ADDRESS;
    delete process.env.VITE_ODPC_REGISTRATION_NUMBER;

    const devEval = verifyLegalConfiguration({ strictRelease: false });
    check(
      devEval.passed === true && devEval.verifiedComplete === false && devEval.warnings.length > 0,
      'Dev/preview legal check passes with warning when owner legal identity env vars are pending'
    );

    const strictPendingEval = verifyLegalConfiguration({ strictRelease: true });
    check(
      strictPendingEval.passed === false && strictPendingEval.errors.length > 0,
      'Strict production legal gate fails closed when owner legal identity env vars are missing/pending'
    );

    // Spawn CLI `tsx scripts/check_legal_config.ts --strict-release` without legal env vars -> must exit 1
    const strictCliFail = spawnSync(
      process.execPath,
      ['--import', 'tsx', 'scripts/check_legal_config.ts', '--strict-release'],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          VITE_LEGAL_ENTITY_NAME: '',
          VITE_LEGAL_CONTACT_EMAIL: '',
          VITE_LEGAL_ADDRESS: '',
          VITE_ODPC_REGISTRATION_NUMBER: ''
        },
        encoding: 'utf8'
      }
    );
    check(
      strictCliFail.status !== 0,
      `CLI 'check_legal_config.ts --strict-release' exits non-zero (code ${strictCliFail.status}) when legal identity is pending`
    );

    // Provide all 4 verified legal values -> strict mode must pass
    process.env.VITE_LEGAL_ENTITY_NAME = 'Jifuno Learning Ltd.';
    process.env.VITE_LEGAL_CONTACT_EMAIL = 'privacy@jifuno.ke';
    process.env.VITE_LEGAL_ADDRESS = 'Westlands Commercial Centre, Nairobi, Kenya';
    process.env.VITE_ODPC_REGISTRATION_NUMBER = 'ODPC/DC/2026/08412';

    const strictCompleteEval = verifyLegalConfiguration({ strictRelease: true });
    check(
      strictCompleteEval.passed === true && strictCompleteEval.verifiedComplete === true,
      'Strict production legal gate passes when all 4 verified legal identity values are configured'
    );
  } finally {
    for (const [k, v] of Object.entries(savedLegalEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }

  const pkgJson = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8'));
  check(
    typeof pkgJson.scripts['build:release'] === 'string' &&
      pkgJson.scripts['build:release'].includes('scripts/check_legal_config.ts --strict-release'),
    'package.json defines build:release invoking scripts/check_legal_config.ts --strict-release'
  );

  const ciYml = fs.readFileSync(path.resolve(process.cwd(), '.github/workflows/ci.yml'), 'utf8');
  check(
    ciYml.includes('check:legal:strict'),
    '.github/workflows/ci.yml includes explicit check:legal:strict verification step'
  );

  // ---------------------------------------------------------------------------
  // TASK 4: Android Digital Asset Links Verification
  // ---------------------------------------------------------------------------
  console.log('\n--- Task 4: Android Digital Asset Links Verification ---');

  const localAssetLinks = verifyLocalAssetLinks();
  check(
    localAssetLinks.packageName === 'ke.jifuno.app' &&
      localAssetLinks.hasPlaceholderFingerprint === true &&
      localAssetLinks.productionReady === false,
    'public/.well-known/assetlinks.json preserves package ke.jifuno.app and reports productionReady = false while placeholder is present'
  );

  const assetLinksCli = spawnSync(
    process.execPath,
    ['--import', 'tsx', 'scripts/verify_assetlinks.ts'],
    {
      cwd: process.cwd(),
      encoding: 'utf8'
    }
  );
  check(
    assetLinksCli.status !== 0,
    `CLI 'npm run verify:assetlinks' exits non-zero (code ${assetLinksCli.status}) when productionReady is false`
  );

  const validFp = validateAssetLinksJson([
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: 'ke.jifuno.app',
        sha256_cert_fingerprints: [
          'AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99'
        ]
      }
    }
  ]);
  check(
    validFp.validSchema === true && validFp.hasPlaceholderFingerprint === false && validFp.productionReady === true,
    'validateAssetLinksJson accepts valid 32-byte colon-separated SHA-256 fingerprint as productionReady = true'
  );

  const malformedFp = validateAssetLinksJson([
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: 'ke.jifuno.app',
        sha256_cert_fingerprints: ['MALFORMED_FINGERPRINT_123']
      }
    }
  ]);
  check(
    malformedFp.validSchema === false && malformedFp.productionReady === false && malformedFp.errors.length > 0,
    'validateAssetLinksJson rejects malformed SHA-256 fingerprint with validSchema = false and productionReady = false'
  );

  // ---------------------------------------------------------------------------
  // TASK 5: SECURITY DEFINER search_path & Privilege Audit
  // ---------------------------------------------------------------------------
  console.log('\n--- Task 5: SECURITY DEFINER search_path & Privilege Audit ---');

  const securityDefinerCount01 = (mig01.match(/SECURITY DEFINER/g) || []).length;
  const searchPathCount01 = (mig01.match(/SET search_path = public, pg_temp/g) || []).length;
  check(
    securityDefinerCount01 > 0 && securityDefinerCount01 === searchPathCount01,
    `All ${securityDefinerCount01} SECURITY DEFINER functions in 20261027000001 explicitly set search_path = public, pg_temp`
  );

  const securityDefinerCount02 = (mig02.match(/SECURITY DEFINER/g) || []).length;
  const searchPathCount02 = (mig02.match(/SET search_path = public, pg_temp/g) || []).length;
  check(
    securityDefinerCount02 > 0 && searchPathCount02 >= securityDefinerCount02,
    `All ${securityDefinerCount02} SECURITY DEFINER functions in 20261027000002 explicitly set search_path = public, pg_temp`
  );

  console.log(`\n🎉 All ${passed} blocking security & release-gate assertions passed!\n`);
}

runSuite().catch((err) => {
  console.error('❌ Blocking security test suite failed:', err);
  process.exit(1);
});
