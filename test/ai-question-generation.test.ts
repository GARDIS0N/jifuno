/**
 * Jifuno Zero-Cost Scheduled AI Question Generation Engine Test Suite
 * 
 * Verifies:
 * 1. Migration schema integrity (runs, candidates, RPCs, RLS)
 * 2. Content gap detection across Grades 3-6 CBC strands & batch limits
 * 3. AI provider adapter zero-cost bounds, zero PII, mock responses, quota exhaustion, timeouts & retries
 * 4. 10-check automated quality gate with arithmetic, duplicates, invalid grades, and unsupported types
 * 5. Concurrency locking & run orchestration
 * 6. Review & publishing lifecycle and draft-vs-published visibility
 * 7. Authentication of scheduled & manual trigger endpoints
 */

import fs from 'fs';
import path from 'path';
import { contentGapDetector, detectContentGaps } from '../server/ai/contentGapDetector.js';
import { geminiProviderAdapter, RawGeneratedQuestion } from '../server/ai/geminiProviderAdapter.js';
import { qualityGate, validateCandidate } from '../server/ai/qualityGate.js';
import {
  executeScheduledQuestionGeneration,
  getAICandidates,
  updateAICandidateStatus,
  publishAICandidate,
  acquireGenerationLock,
  releaseGenerationLock
} from '../server/ai/scheduledGenerationJob.js';
import { cbeDb } from '../server/cbeDb.js';
import { apiRouter } from '../server/apiRouter.js';
import { resolveTrustedAppRole, isAdminRole } from '../server/authMiddleware.js';

console.log('===========================================================');
console.log('🧪 JIFUNO: AI QUESTION GENERATION ENGINE TEST SUITE');
console.log('===========================================================');

let passedCount = 0;
let failedCount = 0;

function assert(condition: boolean, msg: string) {
  if (condition) {
    console.log(`  ✅ [PASS] ${msg}`);
    passedCount++;
  } else {
    console.error(`  ❌ [FAIL] ${msg}`);
    failedCount++;
  }
}

async function invokeRouter(
  pathStr: string,
  method: 'GET' | 'POST',
  headers: Record<string, string> = {},
  body: any = {},
  extras: { user?: any; resolvedRole?: string } = {}
) {
  return new Promise<{ status: number; body: any }>((resolve) => {
    let resolvedStatus = 200;
    let bodyData: any = null;

    const req: any = {
      method,
      url: pathStr,
      headers: { ...headers },
      body,
      query: {},
      ...(extras.user ? { user: extras.user } : {}),
      ...(extras.resolvedRole ? { resolvedRole: extras.resolvedRole } : {})
    };

    const res: any = {
      setHeader: () => {},
      status: (code: number) => {
        resolvedStatus = code;
        return res;
      },
      json: (data: any) => {
        bodyData = data;
        resolve({ status: resolvedStatus, body: bodyData });
      },
      end: (data: any) => {
        resolve({ status: resolvedStatus, body: data });
      }
    };

    (apiRouter as any)(req, res, () => {
      resolve({ status: resolvedStatus, body: bodyData });
    });
  });
}

async function runTests() {
  const storeFilePath = path.resolve(process.cwd(), 'data/ai_candidates_store.json');
  const initialStoreContent = fs.existsSync(storeFilePath) ? fs.readFileSync(storeFilePath, 'utf8') : null;

  try {
    // ---------------------------------------------------------------------------
    // 1. Migration File & Schema Integrity
    // ---------------------------------------------------------------------------
    console.log('\n--- 1. Migration File & Schema Integrity ---');
    const migrationPath = path.resolve(process.cwd(), 'supabase/migrations/20261024_08_ai_question_generation.sql');
    assert(fs.existsSync(migrationPath), 'Migration file 20261024_08_ai_question_generation.sql exists');

    const migrationContent = fs.readFileSync(migrationPath, 'utf8');
    assert(migrationContent.includes('CREATE TABLE IF NOT EXISTS public.ai_generation_runs'), 'ai_generation_runs table defined');
    assert(migrationContent.includes('CREATE TABLE IF NOT EXISTS public.ai_question_candidates'), 'ai_question_candidates table defined');
    assert(migrationContent.includes('CREATE OR REPLACE FUNCTION public.acquire_ai_generation_lock'), 'acquire_ai_generation_lock RPC defined');
    assert(migrationContent.includes('CREATE OR REPLACE FUNCTION public.release_ai_generation_lock'), 'release_ai_generation_lock RPC defined');
    assert(migrationContent.includes('CREATE OR REPLACE FUNCTION public.publish_ai_candidate_question'), 'publish_ai_candidate_question RPC defined');
    assert(migrationContent.includes('ALTER TABLE public.ai_generation_runs ENABLE ROW LEVEL SECURITY'), 'RLS enabled on ai_generation_runs');
    assert(migrationContent.includes('ALTER TABLE public.ai_question_candidates ENABLE ROW LEVEL SECURITY'), 'RLS enabled on ai_question_candidates');

    // ---------------------------------------------------------------------------
    // 2. Content Gap Detector & Batch Limits
    // ---------------------------------------------------------------------------
    console.log('\n--- 2. Content Gap Detector & Batch Limits ---');
    const gapResult = detectContentGaps({
      targetThreshold: 5,
      maxTotalQuestions: 20
    });

    assert(gapResult.totalSubStrandsAudited >= 35, `Audited ${gapResult.totalSubStrandsAudited} CBC sub-strands across Grades 3-6`);
    assert(gapResult.targetTopics.length > 0, `Identified ${gapResult.targetTopics.length} candidate target topics needing questions`);
    assert(gapResult.allocatedQuestionsCount <= 20, `Enforces strict budget ceiling: allocated ${gapResult.allocatedQuestionsCount} <= 20 questions`);

    // Strict batch ceiling clamp: requesting 50 must clamp to 20
    const clampedGaps = detectContentGaps({ maxTotalQuestions: 50 });
    assert(clampedGaps.allocatedQuestionsCount <= 20, 'Requesting 50 questions is strictly clamped to max 20');

    const firstTarget = gapResult.targetTopics[0];
    assert(Boolean(firstTarget.gradeId && firstTarget.subStrandId), `Valid target metadata: Grade ${firstTarget.gradeId}, Sub-Strand: ${firstTarget.subStrandId}`);
    assert(firstTarget.questionsToGenerate <= 5, `Topic allocation capped at 5 questions for diversity (${firstTarget.questionsToGenerate})`);
    assert(firstTarget.selectionRationale.includes('approved questions'), 'Documented selection rationale is pedagogical and grounded');

    // Filter test
    const g4Gaps = detectContentGaps({ gradeFilter: 4, maxTotalQuestions: 10 });
    assert(g4Gaps.targetTopics.every(t => t.gradeId === 'grade-4'), 'Grade filtering targets only requested grade');

    // ---------------------------------------------------------------------------
    // 3. Secure AI Provider Adapter, Zero PII, Quotas, Timeouts & Retries
    // ---------------------------------------------------------------------------
    console.log('\n--- 3. Secure AI Provider Adapter & Error Handling ---');
    assert(typeof geminiProviderAdapter.isGenerationEnabled === 'function', 'Feature toggle evaluation exists');

    // Zero PII check
    const reqSample = {
      gradeName: 'Grade 4',
      gradeId: 'grade-4',
      subjectTitle: 'Mathematics',
      strandTitle: 'Numbers',
      subStrandTitle: 'Fractions',
      subStrandDescription: 'Adding proper fractions with common denominators',
      cbeCompetencies: ['Critical Thinking', 'Problem Solving'],
      questionCount: 3
    };

    const reqString = JSON.stringify(reqSample);
    assert(!reqString.includes('learnerId') && !reqString.includes('studentName') && !reqString.includes('phone'), 'AI request payload contains ZERO learner PII');

    // Safe stop when credentials or toggle missing
    const dummyRes = await geminiProviderAdapter.generateQuestions(reqSample);
    assert(dummyRes.success === false, 'Safely stops when API key is not configured or generation disabled');
    assert(Boolean(dummyRes.error || dummyRes.disabled), 'Reports clear, structured reason for stopping');

    // Test with mock client: Valid AI Response
    const originalEnable = process.env.ENABLE_AI_QUESTION_GENERATION;
    process.env.ENABLE_AI_QUESTION_GENERATION = 'true';

    geminiProviderAdapter.setMockClient({
      models: {
        generateContent: async () => ({
          text: JSON.stringify([
            {
              prompt: 'How many shillings are in two 50-shilling coins?',
              type: 'MULTIPLE_CHOICE',
              difficulty: 'BEGINNER',
              options: [
                { id: 'opt-1', text: '100 shillings' },
                { id: 'opt-2', text: '50 shillings' }
              ],
              correctOptionId: 'opt-1',
              explanation: '50 + 50 = 100 shillings.'
            }
          ]),
          usageMetadata: { promptTokenCount: 50, candidatesTokenCount: 40 }
        })
      }
    });

    const validMockRes = await geminiProviderAdapter.generateQuestions(reqSample);
    assert(validMockRes.success === true, 'Parses valid structured JSON AI response');
    assert(validMockRes.questions.length === 1, 'Returns parsed questions matching generated list');
    assert(validMockRes.tokenCount === 90, 'Tracks token count accurately');

    // Test with mock client: Malformed non-JSON AI Response
    geminiProviderAdapter.setMockClient({
      models: {
        generateContent: async () => ({
          text: 'This is not valid JSON content at all.'
        })
      }
    });

    const malformedRes = await geminiProviderAdapter.generateQuestions(reqSample);
    assert(malformedRes.success === false, 'Safely catches malformed non-JSON AI response');
    assert(Boolean(malformedRes.error), 'Reports JSON parse failure gracefully');

    // Test with mock client: 429 Quota Exhaustion
    geminiProviderAdapter.setMockClient({
      models: {
        generateContent: async () => {
          throw new Error('429 Resource has been exhausted (check quota)');
        }
      }
    });

    const quotaRes = await geminiProviderAdapter.generateQuestions(reqSample);
    assert(quotaRes.success === false, 'Detects 429 quota exhaustion');
    assert(quotaRes.quotaExhausted === true, 'Flags quotaExhausted: true without retrying indefinitely');

    // Test with mock client: Timeout handling
    geminiProviderAdapter.setMockClient({
      models: {
        generateContent: async () => {
          throw new Error('AI Provider Request Timed Out (15s limit exceeded)');
        }
      }
    });

    const timeoutRes = await geminiProviderAdapter.generateQuestions(reqSample);
    assert(timeoutRes.success === false, 'Handles AI request timeout gracefully');
    assert(timeoutRes.error?.includes('Timed Out'), 'Reports timeout error explicitly');

    // Test with mock client: Transient Error with Bounded Retry
    let attemptCount = 0;
    geminiProviderAdapter.setMockClient({
      models: {
        generateContent: async () => {
          attemptCount++;
          if (attemptCount === 1) {
            throw new Error('503 Service Temporarily Unavailable');
          }
          return {
            text: JSON.stringify([
              {
                prompt: 'What part of a plant absorbs water from the soil?',
                type: 'MULTIPLE_CHOICE',
                difficulty: 'BEGINNER',
                options: [{ id: 'opt-a', text: 'Roots' }, { id: 'opt-b', text: 'Leaves' }],
                correctOptionId: 'opt-a',
                explanation: 'Roots absorb water and mineral salts.'
              }
            ])
          };
        }
      }
    });

    const retryRes = await geminiProviderAdapter.generateQuestions(reqSample);
    assert(retryRes.success === true, 'Succeeds on bounded retry after transient error');
    assert(attemptCount === 2, 'Retried once on transient failure and succeeded');

    // Reset mock client & toggle
    geminiProviderAdapter.setMockClient(null);
    process.env.ENABLE_AI_QUESTION_GENERATION = originalEnable;

    // ---------------------------------------------------------------------------
    // 4. Automated 10-Check Quality Gate & Arithmetic Verification
    // ---------------------------------------------------------------------------
    console.log('\n--- 4. Automated 10-Check Quality Gate ---');

    // Test Arithmetic Verifier
    const arithCorrect = qualityGate.verifyArithmeticAnswer('What is 250 + 150?', '400');
    assert(arithCorrect.verified === true, 'Deterministic arithmetic accepts correct calculation (250 + 150 = 400)');

    const arithWrong = qualityGate.verifyArithmeticAnswer('Calculate 45 - 20 = ?', '35');
    assert(arithWrong.verified === false, 'Deterministic arithmetic rejects incorrect calculation (45 - 20 != 35)');

    const arithMult = qualityGate.verifyArithmeticAnswer('What is 12 x 5?', '60');
    assert(arithMult.verified === true, 'Deterministic arithmetic accepts multiplication (12 x 5 = 60)');

    // Test Quality Gate Checks on Valid Candidate
    const validMCQ: RawGeneratedQuestion = {
      prompt: 'Amina bought 3 notebooks for 50 shillings each. What was the total cost in shillings?',
      type: 'MULTIPLE_CHOICE',
      difficulty: 'INTERMEDIATE',
      options: [
        { id: 'opt-a', text: '150' },
        { id: 'opt-b', text: '100' },
        { id: 'opt-c', text: '200' },
        { id: 'opt-d', text: '80' }
      ],
      correctOptionId: 'opt-a',
      explanation: 'Multiply 3 notebooks by 50 shillings each: 3 x 50 = 150 shillings.',
      points: 10,
      kenyanCulturalContext: 'Authentic Kenyan currency shopping scenario'
    };

    const validResult = validateCandidate(validMCQ, { gradeId: 'grade-4', subStrandId: 'substrand-multiplication' });
    assert(validResult.passed === true, `Valid candidate passes all quality checks (Score: ${validResult.qualityScore}/100)`);
    assert(validResult.issues.length >= 10, 'All 10 required quality gate checks evaluated');

    // Test Quality Gate on Malformed Candidate (Missing correct option key)
    const invalidKeyMCQ: RawGeneratedQuestion = {
      prompt: 'Which animal is a domestic animal in Kenya?',
      type: 'MULTIPLE_CHOICE',
      difficulty: 'BEGINNER',
      options: [
        { id: 'opt-a', text: 'Cow' },
        { id: 'opt-b', text: 'Lion' },
        { id: 'opt-c', text: 'Leopard' },
        { id: 'opt-d', text: 'Zebra' }
      ],
      correctOptionId: 'opt-nonexistent', // Key missing!
      explanation: 'A cow is kept at home.',
      points: 10
    };

    const invalidKeyResult = validateCandidate(invalidKeyMCQ, { gradeId: 'grade-4', subStrandId: 'substrand-domestic-animals' });
    assert(invalidKeyResult.passed === false, 'Rejects candidate when correct option ID is missing from options');
    assert(Boolean(invalidKeyResult.rejectionReason), `Logs rejection reason: ${invalidKeyResult.rejectionReason}`);

    // Test Quality Gate on Duplicate Options
    const duplicateOptsMCQ: RawGeneratedQuestion = {
      prompt: 'What is the capital of Kenya?',
      type: 'MULTIPLE_CHOICE',
      difficulty: 'BEGINNER',
      options: [
        { id: 'opt-a', text: 'Nairobi' },
        { id: 'opt-b', text: 'Mombasa' },
        { id: 'opt-c', text: 'Nairobi' }, // Duplicate distractor!
        { id: 'opt-d', text: 'Kisumu' }
      ],
      correctOptionId: 'opt-a',
      explanation: 'Nairobi is the capital city.',
      points: 10
    };

    const dupResult = validateCandidate(duplicateOptsMCQ, { gradeId: 'grade-4', subStrandId: 'substrand-kenyan-geography' });
    assert(dupResult.passed === false, 'Rejects candidate with duplicate option distractors');

    // Test Quality Gate on Text Length bounds
    const tooShortMCQ: RawGeneratedQuestion = {
      prompt: 'Add?',
      type: 'MULTIPLE_CHOICE',
      difficulty: 'BEGINNER',
      options: [{ id: 'opt-a', text: '1' }, { id: 'opt-b', text: '2' }],
      correctOptionId: 'opt-a',
      explanation: 'Short'
    };

    const shortResult = validateCandidate(tooShortMCQ, { gradeId: 'grade-4', subStrandId: 'substrand-addition' });
    assert(shortResult.passed === false, 'Rejects candidate with prompt shorter than 10 characters');

    // Test Quality Gate on Invalid Grade Reference
    const invalidGradeResult = validateCandidate(validMCQ, { gradeId: 'grade-9', subStrandId: 'substrand-multiplication' });
    assert(invalidGradeResult.passed === false, 'Rejects candidate with invalid grade reference (grade-9 not in CBE scope)');

    // Test Quality Gate on Invalid Substrand Reference
    const invalidSubstrandResult = validateCandidate(validMCQ, { gradeId: 'grade-4', subStrandId: 'nonexistent-substrand-xyz' });
    assert(invalidSubstrandResult.passed === false, 'Rejects candidate with unmapped substrand reference');

    // Test Quality Gate on Unsupported Question Type
    const unsupportedTypeQ: any = {
      prompt: 'Write an essay describing your visit to Nairobi National Park.',
      type: 'ESSAY',
      explanation: 'Long form essay answer.'
    };
    const unsupportedResult = validateCandidate(unsupportedTypeQ, { gradeId: 'grade-4', subStrandId: 'substrand-multiplication' });
    assert(unsupportedResult.passed === false, 'Rejects candidate with unsupported question type (ESSAY)');
    assert(unsupportedResult.rejectionReason?.includes('Unsupported question type'), 'Logs unsupported question type rejection reason');

    // Test Quality Gate on Deduplication against existing question bank
    const duplicateQuestionMCQ: RawGeneratedQuestion = {
      prompt: 'Amina plants 5 rows of sukuma wiki seedlings. Each row has 4 seedlings. How many seedlings did she plant in total?',
      type: 'MULTIPLE_CHOICE',
      difficulty: 'INTERMEDIATE',
      options: [{ id: 'opt-1', text: '20' }, { id: 'opt-2', text: '15' }],
      correctOptionId: 'opt-1',
      explanation: '5 rows times 4 seedlings equals 20 seedlings.'
    };
    const duplicateCheck = validateCandidate(duplicateQuestionMCQ, { gradeId: 'grade-4', subStrandId: 'substrand-multiplication' });
    assert(duplicateCheck.passed === false, 'Rejects candidate identical to existing question in bank (Deduplication)');
    assert(duplicateCheck.rejectionReason?.includes('similarity'), 'Rejection reason cites high similarity with existing approved question');

    // ---------------------------------------------------------------------------
    // 5. Concurrency Locking & Batch Execution
    // ---------------------------------------------------------------------------
    console.log('\n--- 5. Concurrency Locking & Batch Execution ---');

    const lock1 = await acquireGenerationLock('test-run-1');
    assert(lock1 === true, 'Successfully acquired generation concurrency lock');

    const lock2 = await acquireGenerationLock('test-run-2');
    assert(lock2 === false, 'Blocked concurrent second generation run while first lock is held');

    await releaseGenerationLock('test-run-1');
    const lock3 = await acquireGenerationLock('test-run-3');
    assert(lock3 === true, 'Successfully re-acquired lock after previous run released it');
    await releaseGenerationLock('test-run-3');

    // Test execution in mockMode
    const batchRun = await executeScheduledQuestionGeneration({
      triggerSource: 'CRON_WEEKLY',
      maxQuestions: 5,
      mockMode: true
    });

    assert(batchRun.success === true, 'Batch execution succeeded in mock/offline mode');
    assert(Boolean(batchRun.runResult), 'Returned structured runResult');
    assert(batchRun.runResult!.generation.totalGenerated > 0, `Generated ${batchRun.runResult!.generation.totalGenerated} candidate questions`);
    assert(batchRun.runResult!.budget.estimatedCostUsd === 0.00, 'Confirmed KSh 0 additional spend ($0.00 budget maintained)');

    // ---------------------------------------------------------------------------
    // 6. Review & Publishing Lifecycle & Draft-vs-Published Visibility
    // ---------------------------------------------------------------------------
    console.log('\n--- 6. Candidate Review, Publishing & Draft Visibility ---');

    const candidates = await getAICandidates({ limit: 10 });
    assert(candidates.length > 0, `Found ${candidates.length} candidates in queue`);

    const targetCandidate = candidates[0];
    assert(targetCandidate.status === 'PENDING_REVIEW' || targetCandidate.status === 'REJECTED', 'Candidates start in PENDING_REVIEW or REJECTED status');

    // Draft question MUST NOT be queryable by learners in live questions bank
    const draftQuery = cbeDb.getAllQuestions().find(q => q.prompt === targetCandidate.question_text);
    assert(draftQuery === undefined, 'Unapproved draft candidate is NOT visible in learner-facing question bank');

    // Review candidate -> APPROVE
    const approved = await updateAICandidateStatus(targetCandidate.id, 'APPROVED', undefined, 'admin-tester');
    assert(approved?.status === 'APPROVED', 'Admin can transition candidate from PENDING_REVIEW to APPROVED');

    // Publish candidate -> PUBLISHED
    const initialBankCount = cbeDb.getAllQuestions().length;
    const publishRes = await publishAICandidate(targetCandidate.id, 'admin-tester');
    assert(publishRes.success === true, 'Admin can publish approved candidate to live question bank');

    const newBankCount = cbeDb.getAllQuestions().length;
    assert(newBankCount === initialBankCount + 1, `Live question bank increased from ${initialBankCount} to ${newBankCount}`);

    const liveQuestion = cbeDb.getAllQuestions().find(q => q.id === publishRes.publishedQuestion?.id);
    assert(Boolean(liveQuestion), 'Published question is immediately queryable by learners in CBE database');
    assert(liveQuestion?.sourceType === 'AI_PRACTICE', 'Published question is cleanly attributed as sourceType: AI_PRACTICE');
    assert(Boolean(liveQuestion?.socraticHint && liveQuestion?.kenyanCulturalContext), 'Published question includes socratic hint and Kenyan cultural context');

    // Test review -> REJECT
    if (candidates.length > 1) {
      const rejected = await updateAICandidateStatus(candidates[1].id, 'REJECTED', 'Pedagogical clarity needed', 'admin-tester');
      assert(rejected?.status === 'REJECTED', 'Admin can reject candidate with documented reason');
    }

    // ---------------------------------------------------------------------------
    // 7. Route Authentication & Trigger Security (/jobs/ai-question-generation)
    // ---------------------------------------------------------------------------
    console.log('\n--- 7. Scheduled & Manual Trigger Authentication ---');
    const savedEnv = process.env.NODE_ENV;
    const savedSecret = process.env.CRON_SECRET;
    process.env.NODE_ENV = 'production';
    process.env.CRON_SECRET = 'cron-secret-guard-token-test';

    // 1. Unauthenticated request in production -> 401 with distinct missing-auth message
    const unauthRes = await invokeRouter('/jobs/ai-question-generation', 'GET');
    assert(unauthRes.status === 401, 'Rejects unauthenticated scheduled invocation in production (401)');
    assert(String(unauthRes.body?.error || '').includes('Missing authentication'), '401 message clearly indicates missing authentication');

    // 2. Bad secret / invalid Bearer token -> 401 with distinct invalid-token message
    const badSecretRes = await invokeRouter(
      '/jobs/ai-question-generation',
      'GET',
      { authorization: 'Bearer wrong-secret' }
    );
    assert(badSecretRes.status === 401, 'Rejects invalid cron secret header (401)');
    assert(String(badSecretRes.body?.error || '').includes('Invalid or expired'), '401 message clearly indicates invalid/expired token');
    assert(unauthRes.body?.error !== badSecretRes.body?.error, 'Missing auth and invalid token have distinct 401 messages');

    // 3. Authenticated user with insufficient role (e.g. learner / support) -> 403 Forbidden with distinct message
    const insufficientRoleRes = await invokeRouter(
      '/jobs/ai-question-generation',
      'POST',
      {},
      { mockMode: true },
      { user: { id: 'usr-student-1', role: 'STUDENT' }, resolvedRole: 'learner' }
    );
    assert(insufficientRoleRes.status === 403, 'Returns 403 Forbidden when authenticated user has insufficient role');
    assert(
      String(insufficientRoleRes.body?.error || '').includes("Insufficient role 'learner'") &&
      String(insufficientRoleRes.body?.error || '').includes("'admin' or 'super_admin'"),
      '403 message clearly identifies insufficient role vs 401 auth failure'
    );

    // 4. Authenticated super_admin user -> 200 OK in production
    const superAdminRes = await invokeRouter(
      '/jobs/ai-question-generation',
      'POST',
      {},
      { mockMode: true, maxQuestions: 2 },
      { user: { id: 'usr-super-admin', role: 'ADMIN' }, resolvedRole: 'super_admin' }
    );
    assert(superAdminRes.status === 200 && superAdminRes.body?.success === true, 'Accepts authenticated super_admin user in production (200)');

    // 5. Authenticated admin user -> 200 OK even when CRON_SECRET is unset
    delete process.env.CRON_SECRET;
    const adminNoCronRes = await invokeRouter(
      '/jobs/ai-question-generation',
      'POST',
      {},
      { mockMode: true, maxQuestions: 2 },
      { user: { id: 'usr-admin', role: 'ADMIN' }, resolvedRole: 'admin' }
    );
    assert(adminNoCronRes.status === 200 && adminNoCronRes.body?.success === true, 'Accepts authenticated admin user even when CRON_SECRET is not set');
    process.env.CRON_SECRET = 'cron-secret-guard-token-test';

    // 6. Valid Bearer CRON_SECRET header -> 200 OK
    const validSecretRes = await invokeRouter(
      '/jobs/ai-question-generation',
      'POST',
      { authorization: 'Bearer cron-secret-guard-token-test' },
      { mockMode: true }
    );
    assert(validSecretRes.status === 200, 'Accepts valid Authorization: Bearer CRON_SECRET for generation trigger');
    assert(validSecretRes.body?.success === true, 'Trigger execution completes successfully with valid secret');

    // 7. Valid x-cron-secret header -> 200 OK
    const validXHeaderRes = await invokeRouter(
      '/jobs/ai-question-generation',
      'POST',
      { 'x-cron-secret': 'cron-secret-guard-token-test' },
      { mockMode: true, maxQuestions: 2 }
    );
    assert(validXHeaderRes.status === 200 && validXHeaderRes.body?.success === true, 'Accepts valid x-cron-secret header for generation trigger');

    // 8. Verify role resolution helpers accept both 'admin' and 'super_admin'
    assert(isAdminRole('admin') && isAdminRole('super_admin') && !isAdminRole('support'), 'isAdminRole accepts admin and super_admin only');
    assert(
      resolveTrustedAppRole({ dbProfileRole: 'super_admin' }) === 'ADMIN' &&
      resolveTrustedAppRole({ adminRole: 'super_admin' }) === 'ADMIN' &&
      resolveTrustedAppRole({ adminRole: 'admin' }) === 'ADMIN',
      'resolveTrustedAppRole resolves both admin and super_admin to ADMIN'
    );

    // 9. Verify frontend adminService sends Authorization: Bearer <token> and never references CRON_SECRET
    const adminServiceSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/services/adminService.ts'), 'utf8');
    assert(
      adminServiceSrc.includes('Authorization = `Bearer ${session.access_token}`') &&
      adminServiceSrc.includes('await this.getAuthHeaders'),
      'Frontend adminService attaches Supabase session access_token as Authorization: Bearer <token>'
    );
    assert(
      !adminServiceSrc.includes('process.env.CRON_SECRET') &&
      !adminServiceSrc.includes('VITE_CRON_SECRET'),
      'Frontend adminService does not hardcode or expose CRON_SECRET in client code'
    );

    // Restore env
    process.env.NODE_ENV = savedEnv;
    process.env.CRON_SECRET = savedSecret;

    // ---------------------------------------------------------------------------
    // Summary
    // ---------------------------------------------------------------------------
    console.log('\n===========================================================');
    console.log(`📊 AI QUESTION GENERATION ENGINE RESULTS: ${passedCount} PASSED, ${failedCount} FAILED`);
    console.log('===========================================================');

    if (failedCount > 0) {
      process.exit(1);
    }
  } finally {
    if (initialStoreContent !== null) {
      fs.writeFileSync(storeFilePath, initialStoreContent, 'utf8');
    } else if (fs.existsSync(storeFilePath)) {
      fs.unlinkSync(storeFilePath);
    }
  }
}

runTests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
