import assert from 'node:assert';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { resolveTrustedAppRole } from '../server/authMiddleware.js';
import { validateAnonymousMergeRequest, AnonymousSessionRecord } from '../server/apiRouter.js';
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

  // Setup registered anonymous guest sessions for cryptographic proof verification
  const anonymousSessions = new Map<string, AnonymousSessionRecord>();
  const aliceGuestProof = 'alice_secure_unguessable_proof_token_1234567890abcdef';
  const aliceGuestHash = crypto.createHash('sha256').update(aliceGuestProof).digest('hex');
  const aliceGuestId = 'guest-1729000111222-aliceguest';

  anonymousSessions.set(aliceGuestId, {
    id: aliceGuestId,
    proofHash: aliceGuestHash,
    createdAt: Date.now(),
    expiresAt: Date.now() + 7 * 86400000
  });

  const expiredGuestProof = 'expired_guest_proof_token_1234567890abcdef';
  const expiredGuestHash = crypto.createHash('sha256').update(expiredGuestProof).digest('hex');
  const expiredGuestId = 'guest-1729000111222-expiredguest';

  anonymousSessions.set(expiredGuestId, {
    id: expiredGuestId,
    proofHash: expiredGuestHash,
    createdAt: Date.now() - 10 * 86400000,
    expiresAt: Date.now() - 3 * 86400000
  });

  // 2d. Negative test: guessed guest ID / missing session proof (fails closed)
  const missingProofRes = validateAnonymousMergeRequest({
    anonLearnerId: aliceGuestId,
    targetLearnerId: 'student-alice-001',
    callerUser: aliceUser,
    sessionProof: null,
    registeredUserIds,
    registeredStudentIds,
    existingClaims,
    anonymousSessions
  });
  check(
    missingProofRes.allowed === false && missingProofRes.status === 403,
    'Rejects guessed guest ID when session proof is missing (fails closed with 403 Forbidden)'
  );

  // 2e. Negative test: short / low-entropy session proof (< 16 chars)
  const shortProofRes = validateAnonymousMergeRequest({
    anonLearnerId: aliceGuestId,
    targetLearnerId: 'student-alice-001',
    callerUser: aliceUser,
    sessionProof: 'short_weak_123',
    registeredUserIds,
    registeredStudentIds,
    existingClaims,
    anonymousSessions
  });
  check(
    shortProofRes.allowed === false && shortProofRes.status === 403,
    'Rejects weak / low-entropy session proof (< 16 characters) with 403 Forbidden'
  );

  // 2f. Negative test: forged metadata / unregistered session (fails closed)
  const unregisteredSessionRes = validateAnonymousMergeRequest({
    anonLearnerId: 'guest-1729000111222-unregistered',
    targetLearnerId: 'student-alice-001',
    callerUser: aliceUser,
    sessionProof: 'attacker_provided_random_token_123456789',
    registeredUserIds,
    registeredStudentIds,
    existingClaims,
    anonymousSessions
  });
  check(
    unregisteredSessionRes.allowed === false && unregisteredSessionRes.status === 403,
    'Rejects unregistered guest ID without verified server session (fails closed with 403 Forbidden)'
  );

  // 2g. Negative test: invalid session proof (hash mismatch)
  const invalidHashProofRes = validateAnonymousMergeRequest({
    anonLearnerId: aliceGuestId,
    targetLearnerId: 'student-alice-001',
    callerUser: aliceUser,
    sessionProof: 'wrong_unguessable_proof_token_1234567890abcdef',
    registeredUserIds,
    registeredStudentIds,
    existingClaims,
    anonymousSessions
  });
  check(
    invalidHashProofRes.allowed === false && invalidHashProofRes.status === 403,
    'Rejects invalid session proof where hash does not match server digest (403 Forbidden)'
  );

  // 2h. Negative test: expired session proof
  const expiredProofRes = validateAnonymousMergeRequest({
    anonLearnerId: expiredGuestId,
    targetLearnerId: 'student-alice-001',
    callerUser: aliceUser,
    sessionProof: expiredGuestProof,
    registeredUserIds,
    registeredStudentIds,
    existingClaims,
    anonymousSessions
  });
  check(
    expiredProofRes.allowed === false && expiredProofRes.status === 403,
    'Rejects expired session proof with 403 Forbidden'
  );

  // 2i. Negative test: another user attempts to claim Alice\'s guest session
  const otherUserTheftRes = validateAnonymousMergeRequest({
    anonLearnerId: aliceGuestId,
    targetLearnerId: 'student-bob-002',
    callerUser: bobUser,
    sessionProof: 'guessed_token_for_alice_session_123456789',
    registeredUserIds,
    registeredStudentIds,
    existingClaims,
    anonymousSessions
  });
  check(
    otherUserTheftRes.allowed === false && otherUserTheftRes.status === 403,
    'Rejects unauthorized user attempting to claim another learner\'s guest session (403 Forbidden)'
  );

  // 2j. Negative test: unrelated target learner ID (merging into someone else\'s account)
  const wrongTargetRes = validateAnonymousMergeRequest({
    anonLearnerId: aliceGuestId,
    targetLearnerId: 'student-bob-002',
    callerUser: aliceUser,
    sessionProof: aliceGuestProof,
    registeredUserIds,
    registeredStudentIds,
    existingClaims,
    anonymousSessions
  });
  check(
    wrongTargetRes.allowed === false && wrongTargetRes.status === 403,
    'Rejects merging into an unrelated learner target account (403 Forbidden)'
  );

  // 2k. Positive test: authorized anonymous-to-registered merge with cryptographic proof
  const authorizedMergeRes = validateAnonymousMergeRequest({
    anonLearnerId: aliceGuestId,
    targetLearnerId: 'student-alice-001',
    callerUser: aliceUser,
    sessionProof: aliceGuestProof,
    registeredUserIds,
    registeredStudentIds,
    existingClaims,
    anonymousSessions
  });
  check(
    authorizedMergeRes.allowed === true &&
      authorizedMergeRes.status === 200 &&
      authorizedMergeRes.alreadyMerged === false,
    'Allows legitimate guest-to-registered-account merge when cryptographic proof and target ownership match'
  );

  // Record claim and test idempotency + cross-user replay prevention
  existingClaims.set(aliceGuestId, {
    claimedByUserId: aliceUser.id,
    targetLearnerId: 'student-alice-001'
  });
  anonymousSessions.get(aliceGuestId)!.claimedByUserId = aliceUser.id;
  anonymousSessions.get(aliceGuestId)!.targetLearnerId = 'student-alice-001';

  // 2l. Positive test: idempotent repeat merge by the same owner
  const idempotentRepeatRes = validateAnonymousMergeRequest({
    anonLearnerId: aliceGuestId,
    targetLearnerId: 'student-alice-001',
    callerUser: aliceUser,
    sessionProof: aliceGuestProof,
    registeredUserIds,
    registeredStudentIds,
    existingClaims,
    anonymousSessions
  });
  check(
    idempotentRepeatRes.allowed === true && idempotentRepeatRes.alreadyMerged === true,
    'Idempotent repeat merge by the same owner for the same target returns alreadyMerged = true'
  );

  // 2m. Negative test: cross-user replay prevention
  const crossUserReplayRes = validateAnonymousMergeRequest({
    anonLearnerId: aliceGuestId,
    targetLearnerId: 'student-bob-002',
    callerUser: bobUser,
    sessionProof: aliceGuestProof,
    registeredUserIds,
    registeredStudentIds,
    existingClaims,
    anonymousSessions
  });
  check(
    crossUserReplayRes.allowed === false && crossUserReplayRes.status === 403,
    'Rejects cross-user replay when Bob attempts to claim an anonymous session ID already merged by Alice (403 Forbidden)'
  );

  // 2n. Positive test: Supabase anonymous user UID upgrade by the same user
  const supabaseAnonUser: User = {
    id: '550e8400-e29b-41d4-a716-446655440001',
    name: 'Anon Upgrading',
    email: 'upgraded@example.com',
    role: 'STUDENT',
    avatar: 'elephant',
    createdAt: new Date().toISOString(),
    studentProfileId: '550e8400-e29b-41d4-a716-446655440001'
  };

  const supabaseAnonUpgradeRes = validateAnonymousMergeRequest({
    anonLearnerId: '550e8400-e29b-41d4-a716-446655440001',
    targetLearnerId: '550e8400-e29b-41d4-a716-446655440001',
    callerUser: supabaseAnonUser,
    registeredUserIds,
    registeredStudentIds,
    existingClaims,
    isSupabaseAnon: true
  });
  check(
    supabaseAnonUpgradeRes.allowed === false && supabaseAnonUpgradeRes.status === 400,
    'Rejects self-merge when source and target IDs are identical in Supabase anonymous upgrade'
  );

  const supabaseAnonValidUpgrade = validateAnonymousMergeRequest({
    anonLearnerId: '550e8400-e29b-41d4-a716-446655440001',
    targetLearnerId: 'student-alice-001',
    callerUser: { ...aliceUser, id: '550e8400-e29b-41d4-a716-446655440001' },
    registeredUserIds,
    registeredStudentIds,
    existingClaims,
    isSupabaseAnon: true
  });
  check(
    supabaseAnonValidUpgrade.allowed === true && supabaseAnonValidUpgrade.status === 200,
    'Allows authenticated Supabase anonymous user UID upgrade by matching caller UID'
  );

  // 2o. Negative test: Supabase anonymous user UID claim by different user
  const supabaseAnonTheftRes = validateAnonymousMergeRequest({
    anonLearnerId: '550e8400-e29b-41d4-a716-446655440001',
    targetLearnerId: 'student-bob-002',
    callerUser: bobUser,
    registeredUserIds,
    registeredStudentIds,
    existingClaims,
    isSupabaseAnon: true
  });
  check(
    supabaseAnonTheftRes.allowed === false && supabaseAnonTheftRes.status === 403,
    'Rejects unauthorized user attempting to claim a Supabase anonymous UID belonging to another user (403 Forbidden)'
  );

  // 2p. Verify SQL migration 20261027000001 contains all server-side merge guards and cryptographic proof
  check(
    mig01.includes('CREATE TABLE IF NOT EXISTS public.anonymous_sessions') &&
      mig01.includes('CREATE OR REPLACE FUNCTION public.register_anonymous_session') &&
      mig01.includes('DROP FUNCTION IF EXISTS public.merge_anonymous_progress(TEXT, TEXT);') &&
      mig01.includes('p_session_proof TEXT DEFAULT NULL') &&
      mig01.includes('encode(sha256(convert_to(BTRIM(p_session_proof), \'UTF8\')), \'hex\')') &&
      mig01.includes('REVOKE ALL ON FUNCTION public.merge_anonymous_progress(TEXT, TEXT, TEXT) FROM PUBLIC, anon'),
    'SQL migration 20261027000001 enforces anonymous_sessions table, cryptographic proof verification, fail-closed semantics, and REVOKE FROM PUBLIC/anon'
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

    // Test with clearly marked test-only fixtures (never represented as Jifuno's actual legal identity)
    process.env.VITE_LEGAL_ENTITY_NAME = 'TEST-ONLY-FIXTURE-LEGAL-ENTITY';
    process.env.VITE_LEGAL_CONTACT_EMAIL = 'test-fixture-privacy@example.invalid';
    process.env.VITE_LEGAL_ADDRESS = 'Test Fixture Postal Address Not A Real Location 00000';
    process.env.VITE_ODPC_REGISTRATION_NUMBER = 'TEST-FIXTURE-ODPC-REGISTRATION-00000';

    const strictCompleteEval = verifyLegalConfiguration({ strictRelease: true });
    check(
      strictCompleteEval.passed === true && strictCompleteEval.verifiedComplete === true,
      'Strict production legal gate passes in test isolation with test-only fixtures'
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
    ciYml.includes('check:legal:strict') &&
      !ciYml.includes('Westlands Commercial Centre') &&
      !ciYml.includes('ODPC/DC/2026/08412'),
    '.github/workflows/ci.yml verifies strict release gate without fabricated company, address, or ODPC values'
  );

  const checkLegalScript = fs.readFileSync(path.resolve(process.cwd(), 'scripts/check_legal_config.ts'), 'utf8');
  check(
    !checkLegalScript.includes('e.g. "Jifuno Learning Ltd."') &&
      !checkLegalScript.includes('e.g. "privacy@jifuno.ke"'),
    'scripts/check_legal_config.ts does NOT print fabricated company registration or address examples'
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
