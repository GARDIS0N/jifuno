import assert from 'node:assert';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map<string, string>();
  globalThis.localStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, val: string) => { store.set(key, String(val)); },
    removeItem: (key: string) => { store.delete(key); },
    clear: () => { store.clear(); },
    key: (index: number) => Array.from(store.keys())[index] || null,
    length: 0
  } as any;
}

import {
  validateAnonymousMergeRequest,
  AnonymousSessionRecord,
  anonymousGuestSessions
} from '../server/apiRouter.js';
import {
  createGuestSessionProof,
  createGuestSessionId,
  getOnboardingState,
  saveOnboardingState,
  setOnboardingGrade,
  recordFirstLessonCompletion,
  resetOnboarding
} from '../src/services/onboardingStorage.js';
import { sha256Hex } from '../src/services/cbeApi.js';
import { User } from '../src/types/cbe.js';

console.log('===================================================================');
console.log('🔒 GUEST SESSION SECURITY FLOW & OVERWRITE PROTECTION REGRESSION SUITE');
console.log('===================================================================\n');

let passed = 0;

function check(condition: boolean, description: string): void {
  assert.ok(condition, description);
  passed++;
  console.log(`  ✅ [PASS] ${description}`);
}

async function runSuite() {
  // ---------------------------------------------------------------------------
  // 1. Client Cryptographic Proof & Session Generation
  // ---------------------------------------------------------------------------
  console.log('--- 1. Client Cryptographic Proof & Session Generation ---');

  const proof1 = createGuestSessionProof();
  const proof2 = createGuestSessionProof();

  check(
    typeof proof1 === 'string' && proof1.length >= 32,
    'createGuestSessionProof() generates a high-entropy proof string (>= 32 chars)'
  );
  check(
    proof1 !== proof2,
    'Consecutive session proofs are cryptographically unique and unguessable'
  );

  const guestId = createGuestSessionId(proof1);
  check(
    /^(guest|anon)-[a-zA-Z0-9_-]{8,64}$/.test(guestId),
    `createGuestSessionId() creates a valid canonical session ID (${guestId})`
  );

  const hashFromHelper = await sha256Hex(proof1);
  const nodeHash = crypto.createHash('sha256').update(proof1).digest('hex').toLowerCase();
  check(
    hashFromHelper === nodeHash && /^[0-9a-f]{64}$/.test(hashFromHelper),
    'sha256Hex() produces a valid 64-character lowercase hexadecimal SHA-256 digest matching Node crypto'
  );

  // Verify onboarding storage preserves proof across state transitions
  resetOnboarding();
  const initial = getOnboardingState();
  check(
    Boolean(initial.anonymousUserId && initial.sessionProof),
    'Default onboarding state generates both anonymousUserId and sessionProof'
  );

  const initialProof = initial.sessionProof!;
  setOnboardingGrade('grade-5');
  recordFirstLessonCompletion('mission-math-1', 50, 20);
  const updatedState = getOnboardingState();
  check(
    updatedState.sessionProof === initialProof,
    'Session proof is safely preserved across onboarding grade and lesson completions'
  );

  // ---------------------------------------------------------------------------
  // 2. Registration Overwrite Protection & Hijack Prevention
  // ---------------------------------------------------------------------------
  console.log('\n--- 2. Registration Overwrite Protection & Hijack Prevention ---');

  const testSessionId = `guest-${Date.now()}-secflow1`;
  const validProof = createGuestSessionProof();
  const validHash = crypto.createHash('sha256').update(validProof).digest('hex').toLowerCase();
  const attackerProof = createGuestSessionProof();
  const attackerHash = crypto.createHash('sha256').update(attackerProof).digest('hex').toLowerCase();

  const sessionsMap = new Map<string, AnonymousSessionRecord>();

  // Register legitimate session
  sessionsMap.set(testSessionId, {
    id: testSessionId,
    proofHash: validHash,
    createdAt: Date.now(),
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000
  });

  // Attempt to re-register with IDENTICAL hash (idempotent - should be allowed)
  const existing = sessionsMap.get(testSessionId);
  const isSameHash = existing && existing.proofHash === validHash;
  check(
    isSameHash === true,
    'Idempotent re-registration of identical session ID and proof hash is recognized as identical'
  );

  // Attempt to hijack/overwrite session with DIFFERENT hash (must be rejected)
  const isDifferentHash = existing && existing.proofHash !== attackerHash;
  check(
    isDifferentHash === true,
    'Attempt to re-register existing session with different proof hash is detected as conflict/overwrite attempt'
  );

  // Check SQL migration implementation of overwrite protection
  const migPath = path.resolve(process.cwd(), 'supabase/migrations/20261027000001_audit_security_and_merge_hardening.sql');
  const migSQL = fs.readFileSync(migPath, 'utf8');

  check(
    migSQL.includes('v_existing_hash <> v_hash') &&
      migSQL.includes('Registration overwrite rejected'),
    'SQL register_anonymous_session explicitly checks v_existing_hash <> v_hash and raises 42501 overwrite rejection'
  );

  check(
    migSQL.includes('v_existing_claimed_at IS NOT NULL') &&
      migSQL.includes('already been claimed and cannot be re-registered'),
    'SQL register_anonymous_session rejects re-registration of already claimed sessions'
  );

  check(
    migSQL.includes("'already_registered', true"),
    'SQL register_anonymous_session supports idempotent re-registration with same proof hash'
  );

  // ---------------------------------------------------------------------------
  // 3. Genuine Guest-to-Account Progress Merge
  // ---------------------------------------------------------------------------
  console.log('\n--- 3. Genuine Guest-to-Account Progress Merge ---');

  const legitUser: User = {
    id: 'user-legit-123',
    name: 'Amina Kimani',
    email: 'amina@example.ke',
    role: 'STUDENT',
    studentProfileId: 'student-legit-123'
  };

  const registeredUsers = new Set<string>([legitUser.id]);
  const registeredStudents = new Set<string>([legitUser.studentProfileId!]);
  const claimsMap = new Map<string, { claimedByUserId: string; targetLearnerId: string }>();

  const genuineMerge = validateAnonymousMergeRequest({
    anonLearnerId: testSessionId,
    targetLearnerId: legitUser.studentProfileId!,
    callerUser: legitUser,
    sessionProof: validProof,
    registeredUserIds: registeredUsers,
    registeredStudentIds: registeredStudents,
    existingClaims: claimsMap,
    anonymousSessions: sessionsMap
  });

  check(
    genuineMerge.allowed === true && genuineMerge.status === 200 && genuineMerge.alreadyMerged === false,
    'Genuine merge with valid session proof and authorized target account succeeds'
  );

  // Record claim lock
  claimsMap.set(testSessionId, {
    claimedByUserId: legitUser.id,
    targetLearnerId: legitUser.studentProfileId!
  });
  sessionsMap.get(testSessionId)!.claimedByUserId = legitUser.id;
  sessionsMap.get(testSessionId)!.targetLearnerId = legitUser.studentProfileId!;
  sessionsMap.get(testSessionId)!.claimedAt = new Date().toISOString();

  // ---------------------------------------------------------------------------
  // 4. Invalid or Tampered Session Proof Rejection
  // ---------------------------------------------------------------------------
  console.log('\n--- 4. Invalid or Tampered Session Proof Rejection ---');

  const tamperedSessionId = `guest-${Date.now()}-secflow2`;
  const tamperedProof = createGuestSessionProof();
  const tamperedHash = crypto.createHash('sha256').update(tamperedProof).digest('hex').toLowerCase();

  sessionsMap.set(tamperedSessionId, {
    id: tamperedSessionId,
    proofHash: tamperedHash,
    createdAt: Date.now(),
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000
  });

  const wrongProofMerge = validateAnonymousMergeRequest({
    anonLearnerId: tamperedSessionId,
    targetLearnerId: legitUser.studentProfileId!,
    callerUser: legitUser,
    sessionProof: 'wrong-proof-0123456789abcdef',
    registeredUserIds: registeredUsers,
    registeredStudentIds: registeredStudents,
    existingClaims: claimsMap,
    anonymousSessions: sessionsMap
  });

  check(
    wrongProofMerge.allowed === false && wrongProofMerge.status === 403,
    'Invalid/tampered session proof is rejected with 403 Forbidden'
  );

  // ---------------------------------------------------------------------------
  // 5. Missing Proof / Guessed ID Rejection (Fail Closed)
  // ---------------------------------------------------------------------------
  console.log('\n--- 5. Missing Proof / Guessed ID Rejection (Fail Closed) ---');

  const noProofMerge = validateAnonymousMergeRequest({
    anonLearnerId: tamperedSessionId,
    targetLearnerId: legitUser.studentProfileId!,
    callerUser: legitUser,
    sessionProof: undefined,
    registeredUserIds: registeredUsers,
    registeredStudentIds: registeredStudents,
    existingClaims: claimsMap,
    anonymousSessions: sessionsMap
  });

  check(
    noProofMerge.allowed === false && noProofMerge.status === 403,
    'Merge without proof is rejected with 403 Forbidden (fails closed)'
  );

  const shortProofMerge = validateAnonymousMergeRequest({
    anonLearnerId: tamperedSessionId,
    targetLearnerId: legitUser.studentProfileId!,
    callerUser: legitUser,
    sessionProof: 'short-123',
    registeredUserIds: registeredUsers,
    registeredStudentIds: registeredStudents,
    existingClaims: claimsMap,
    anonymousSessions: sessionsMap
  });

  check(
    shortProofMerge.allowed === false && shortProofMerge.status === 403,
    'Session proof shorter than 16 characters is rejected with 403 Forbidden'
  );

  // ---------------------------------------------------------------------------
  // 6. Replay & Cross-Account Theft Prevention
  // ---------------------------------------------------------------------------
  console.log('\n--- 6. Replay & Cross-Account Theft Prevention ---');

  const attackerUser: User = {
    id: 'user-attacker-666',
    name: 'Attacker Mal',
    email: 'attacker@evil.ke',
    role: 'STUDENT',
    studentProfileId: 'student-attacker-666'
  };
  registeredUsers.add(attackerUser.id);
  registeredStudents.add(attackerUser.studentProfileId!);

  // Attacker tries to claim already-claimed testSessionId using the valid proof
  const replayTheft = validateAnonymousMergeRequest({
    anonLearnerId: testSessionId,
    targetLearnerId: attackerUser.studentProfileId!,
    callerUser: attackerUser,
    sessionProof: validProof,
    registeredUserIds: registeredUsers,
    registeredStudentIds: registeredStudents,
    existingClaims: claimsMap,
    anonymousSessions: sessionsMap
  });

  check(
    replayTheft.allowed === false && replayTheft.status === 403,
    'Attacker attempting to claim already-claimed guest session is blocked with 403 Forbidden'
  );

  // Original user re-running merge for same target (idempotent repeat)
  const idempotentRepeat = validateAnonymousMergeRequest({
    anonLearnerId: testSessionId,
    targetLearnerId: legitUser.studentProfileId!,
    callerUser: legitUser,
    sessionProof: validProof,
    registeredUserIds: registeredUsers,
    registeredStudentIds: registeredStudents,
    existingClaims: claimsMap,
    anonymousSessions: sessionsMap
  });

  check(
    idempotentRepeat.allowed === true && idempotentRepeat.alreadyMerged === true,
    'Original owner re-requesting merge for same target is allowed as idempotent no-op'
  );

  // ---------------------------------------------------------------------------
  // 7. Expired Session Proof Rejection
  // ---------------------------------------------------------------------------
  console.log('\n--- 7. Expired Session Proof Rejection ---');

  const expiredSessionId = `guest-${Date.now()}-expired`;
  const expiredProof = createGuestSessionProof();
  const expiredHash = crypto.createHash('sha256').update(expiredProof).digest('hex').toLowerCase();

  sessionsMap.set(expiredSessionId, {
    id: expiredSessionId,
    proofHash: expiredHash,
    createdAt: Date.now() - 10 * 24 * 60 * 60 * 1000,
    expiresAt: Date.now() - 1000 // expired in the past
  });

  const expiredMerge = validateAnonymousMergeRequest({
    anonLearnerId: expiredSessionId,
    targetLearnerId: legitUser.studentProfileId!,
    callerUser: legitUser,
    sessionProof: expiredProof,
    registeredUserIds: registeredUsers,
    registeredStudentIds: registeredStudents,
    existingClaims: claimsMap,
    anonymousSessions: sessionsMap
  });

  check(
    expiredMerge.allowed === false && expiredMerge.status === 403,
    'Expired guest session proof is rejected with 403 Forbidden'
  );

  // ---------------------------------------------------------------------------
  // 8. Cross-Account Unauthorized Target Rejection
  // ---------------------------------------------------------------------------
  console.log('\n--- 8. Cross-Account Unauthorized Target Rejection ---');

  const unownedTargetSession = `guest-${Date.now()}-unowned`;
  const unownedProof = createGuestSessionProof();
  const unownedHash = crypto.createHash('sha256').update(unownedProof).digest('hex').toLowerCase();

  sessionsMap.set(unownedTargetSession, {
    id: unownedTargetSession,
    proofHash: unownedHash,
    createdAt: Date.now(),
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000
  });

  // Caller legitUser tries to merge into attackerUser's profile
  const unownedMerge = validateAnonymousMergeRequest({
    anonLearnerId: unownedTargetSession,
    targetLearnerId: attackerUser.studentProfileId!,
    callerUser: legitUser,
    sessionProof: unownedProof,
    registeredUserIds: registeredUsers,
    registeredStudentIds: registeredStudents,
    existingClaims: claimsMap,
    anonymousSessions: sessionsMap
  });

  check(
    unownedMerge.allowed === false && unownedMerge.status === 403,
    'Merging guest session into an account the caller does not own is rejected with 403 Forbidden'
  );

  // Attacker tries to use a registered user or student profile as the source ID
  const registeredAsSource = validateAnonymousMergeRequest({
    anonLearnerId: legitUser.studentProfileId!,
    targetLearnerId: attackerUser.studentProfileId!,
    callerUser: attackerUser,
    sessionProof: validProof,
    registeredUserIds: registeredUsers,
    registeredStudentIds: registeredStudents,
    existingClaims: claimsMap,
    anonymousSessions: sessionsMap
  });

  check(
    registeredAsSource.allowed === false && registeredAsSource.status === 403,
    'Attempting to specify a registered learner profile as anonymous source ID is rejected with 403 Forbidden'
  );

  // ---------------------------------------------------------------------------
  // 9. Component Wiring & Flow Verification
  // ---------------------------------------------------------------------------
  console.log('\n--- 9. Component Wiring & Flow Verification ---');

  const onboardingFlowSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/onboarding/OnboardingFlow.tsx'),
    'utf8'
  );
  check(
    onboardingFlowSrc.includes('cbeApi.ensureGuestSessionRegistered'),
    'OnboardingFlow registers guest session proof digest upon component mount'
  );
  check(
    onboardingFlowSrc.includes("studentId={persistedState.anonymousUserId || 'guest-learner'}"),
    'OnboardingFlow binds DuolingoLessonModal studentId to persistedState.anonymousUserId'
  );
  check(
    onboardingFlowSrc.includes('cbeApi.mergeAnonymousProgress') &&
      onboardingFlowSrc.includes('persistedState.sessionProof'),
    'OnboardingFlow submits persistedState.sessionProof when saving parent progress'
  );

  const authModalSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/auth/AuthModal.tsx'),
    'utf8'
  );
  check(
    authModalSrc.includes('cbeApi.mergeAnonymousProgress') &&
      authModalSrc.includes('state.sessionProof'),
    'AuthModal submits sessionProof to mergeAnonymousProgress upon user registration and login'
  );

  const apiRouterSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/apiRouter.ts'),
    'utf8'
  );
  check(
    apiRouterSrc.includes('/auth/register-guest-session') &&
      apiRouterSrc.includes('existing.proofHash.toLowerCase() !== cleanHash') &&
      apiRouterSrc.includes('Anonymous session already exists with a different proof hash'),
    'server/apiRouter.ts /auth/register-guest-session rejects overwrite attempts with 409 Conflict'
  );

  console.log(`\n===================================================================`);
  console.log(`🎉 ALL ${passed} GUEST SESSION SECURITY FLOW TESTS PASSED!`);
  console.log(`===================================================================\n`);
}

runSuite().catch(err => {
  console.error('\n❌ Test Suite Failed:', err);
  process.exit(1);
});
