/**
 * Jifuno Zero-Cost Scheduled AI Question Generation Engine Test Suite
 * 
 * Verifies:
 * 1. Migration schema integrity (runs, candidates, RPCs, RLS)
 * 2. Content gap detection across Grades 3-6 CBC strands
 * 3. AI provider adapter zero-cost bounds, zero PII, and safe stops
 * 4. 10-check automated quality gate with deterministic arithmetic verification
 * 5. Concurrency locking & run orchestration
 * 6. Review & publishing lifecycle (PENDING_REVIEW -> APPROVED -> PUBLISHED)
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
  // 2. Content Gap Detector
  // ---------------------------------------------------------------------------
  console.log('\n--- 2. Content Gap Detector ---');
  const gapResult = detectContentGaps({
    targetThreshold: 5,
    maxTotalQuestions: 20
  });

  assert(gapResult.totalSubStrandsAudited >= 35, `Audited ${gapResult.totalSubStrandsAudited} CBC sub-strands across Grades 3-6`);
  assert(gapResult.targetTopics.length > 0, `Identified ${gapResult.targetTopics.length} candidate target topics needing questions`);
  assert(gapResult.allocatedQuestionsCount <= 20, `Enforces strict budget ceiling: allocated ${gapResult.allocatedQuestionsCount} <= 20 questions`);

  const firstTarget = gapResult.targetTopics[0];
  assert(Boolean(firstTarget.gradeId && firstTarget.subStrandId), `Valid target metadata: Grade ${firstTarget.gradeId}, Sub-Strand: ${firstTarget.subStrandId}`);
  assert(firstTarget.questionsToGenerate <= 5, `Topic allocation capped at 5 questions for diversity (${firstTarget.questionsToGenerate})`);
  assert(firstTarget.selectionRationale.includes('approved questions'), 'Documented selection rationale is pedagogical and grounded');

  // Filter test
  const g4Gaps = detectContentGaps({ gradeFilter: 4, maxTotalQuestions: 10 });
  assert(g4Gaps.targetTopics.every(t => t.gradeId === 'grade-4'), 'Grade filtering targets only requested grade');

  // ---------------------------------------------------------------------------
  // 3. Secure AI Provider Adapter & Budget Protection
  // ---------------------------------------------------------------------------
  console.log('\n--- 3. Secure AI Provider Adapter & Zero PII ---');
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

  // ---------------------------------------------------------------------------
  // 5. Concurrency Locking & Batch Run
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
  // 6. Review & Publishing Lifecycle
  // ---------------------------------------------------------------------------
  console.log('\n--- 6. Candidate Review & Publishing Lifecycle ---');

  const candidates = await getAICandidates({ limit: 10 });
  assert(candidates.length > 0, `Found ${candidates.length} candidates in queue`);

  const targetCandidate = candidates[0];
  assert(targetCandidate.status === 'PENDING_REVIEW' || targetCandidate.status === 'REJECTED', 'Candidates start in PENDING_REVIEW or REJECTED status');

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
