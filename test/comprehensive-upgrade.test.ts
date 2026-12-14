/**
 * Comprehensive Engineering Upgrade Test Suite (Stages B-F)
 * Covers:
 * 1. Curriculum & KICD Coverage Report (Grades 3-6)
 * 2. Personalisation: 5-Stage Mastery, Anti-Memorization, Adaptive Selection, Mistake Recovery, Diagnostic Baseline
 * 3. Affordability & Central Entitlement Service: Core CBC Subject Access, Daily Cap, Unlimited Mistake Review, Proposed Pricing Math
 * 4. Subscription Real-Time Expiry, Family Plan Learner Caps & Parent Grade Correction
 * 5. Offline Sync Deduplication & Exponential Backoff + Supabase RLS Hardening Verification
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import {
  calculateExplainableMastery,
  selectAdaptiveQuestions,
  buildMistakeRecovery,
  evaluateDiagnosticBaseline,
  generateCurriculumCoverageReport
} from '../src/utils/learningEngine.js';
import {
  SUBSCRIPTION_PLANS,
  PROPOSED_AFFORDABLE_PLANS,
  calculatePlanPricingMetrics
} from '../src/types/subscription.js';
import {
  resolveEffectiveSubscriptionStatus,
  isCoreFreeSubjectAllowed,
  enforcePlanLearnerLimit,
  evaluateLearnerEntitlement
} from '../src/services/entitlementService.js';
import { cbeDb } from '../server/cbeDb.js';
import { offlineSyncService } from '../src/services/offlineSync.js';
import { getQuestion } from '../src/data/curriculum/index.js';

if (typeof localStorage === 'undefined') {
  const store = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) || null,
    setItem: (k: string, v: string) => store.set(k, String(v)),
    removeItem: (k: string) => store.delete(k),
    clear: () => store.clear()
  };
}

console.log('===================================================================');
console.log('🧪 JIFUNO COMPREHENSIVE UPGRADE VERIFICATION SUITE');
console.log('===================================================================\n');

// ---------------------------------------------------------------------------
// 1. Curriculum & KICD Verification Report Tests
// ---------------------------------------------------------------------------
console.log('--- 1. Curriculum Coverage & KICD Audit Tests ---');
const coverageReport = generateCurriculumCoverageReport();
assert.strictEqual(coverageReport.totalGrades, 4, 'All 4 grades (Grades 3, 4, 5, 6) must be present');
assert.ok(coverageReport.totalSubjects >= 30, `Expected >= 30 grade-subject packs, got ${coverageReport.totalSubjects}`);
assert.ok(coverageReport.totalQuests >= 150, `Expected >= 150 quests, got ${coverageReport.totalQuests}`);
assert.ok(coverageReport.totalQuestions >= 100, `Expected >= 100 embedded curriculum questions, got ${coverageReport.totalQuestions}`);
const allDbQuestions = cbeDb.getAllQuestions();
assert.ok(allDbQuestions.length >= 3000, `Expected >= 3000 questions in cbeDb, got ${allDbQuestions.length}`);

const gradeIds = coverageReport.gradeBreakdown.map(g => g.gradeId);
for (const expectedGrade of ['grade-3', 'grade-4', 'grade-5', 'grade-6']) {
  assert.ok(gradeIds.includes(expectedGrade), `Coverage report must include ${expectedGrade}`);
}
console.log(`  ✓ Verified ${coverageReport.totalGrades} grades, ${coverageReport.totalSubjects} subjects, ${coverageReport.totalQuests} quests, ${coverageReport.totalQuestions} embedded TS questions, and ${allDbQuestions.length} total DB questions`);

// ---------------------------------------------------------------------------
// 2. Personalisation & 5-Stage Explainable Mastery Tests
// ---------------------------------------------------------------------------
console.log('\n--- 2. Personalisation & 5-Stage Mastery Engine Tests ---');

// 2a. Not started state
const notStarted = calculateExplainableMastery({});
assert.strictEqual(notStarted.masteryStage, 'NOT_STARTED');
assert.strictEqual(notStarted.masteryPercentage, 0);

// 2b. Anti-memorization: answering the SAME question 10 times in a row must NOT grant MASTERED
let stateSameQuestion: any = {};
for (let i = 0; i < 10; i++) {
  stateSameQuestion = calculateExplainableMastery({
    existing: stateSameQuestion,
    newAttempt: { questionId: 'q-repeated-1', isCorrect: true, usedHint: false }
  });
}
assert.strictEqual(stateSameQuestion.uniqueQuestionsCorrect, 1, 'Only 1 unique question was answered');
assert.notStrictEqual(
  stateSameQuestion.masteryStage,
  'MASTERED',
  'Answering 1 unique question 10 times must NOT reach MASTERED'
);
assert.ok(
  stateSameQuestion.masteryPercentage <= 75,
  `Diversity cap must prevent 100% mastery from 1 question (got ${stateSameQuestion.masteryPercentage}%)`
);
console.log(`  ✓ Anti-memorization verified: 10/10 on 1 repeated question capped at ${stateSameQuestion.masteryPercentage}% (${stateSameQuestion.masteryStage})`);

// 2c. Answering 4 distinct questions accurately reaches MASTERED
let stateDiverse: any = {};
for (const qId of ['q-div-1', 'q-div-2', 'q-div-3', 'q-div-4']) {
  stateDiverse = calculateExplainableMastery({
    existing: stateDiverse,
    newAttempt: { questionId: qId, isCorrect: true, usedHint: false }
  });
}
assert.strictEqual(stateDiverse.uniqueQuestionsCorrect, 4);
assert.strictEqual(stateDiverse.masteryStage, 'MASTERED', '4 distinct accurate answers must reach MASTERED');
assert.strictEqual(stateDiverse.cbcStatus, 'EXCEEDING');
assert.ok(stateDiverse.masteryPercentage >= 88);
console.log(`  ✓ Diverse mastery verified: 4 distinct accurate questions -> ${stateDiverse.masteryPercentage}% (${stateDiverse.masteryStage})`);

// 2d. Adaptive Question Selection
const adaptiveStruggling = selectAdaptiveQuestions({
  gradeId: 'grade-4',
  subjectId: 'g4-math',
  count: 5,
  recentAccuracy: 35,
  dueReviewQuestionIds: [],
  missedQuestionIds: [],
  recentlySeenQuestionIds: []
});
assert.strictEqual(adaptiveStruggling.length, 5, 'Adaptive selector returns requested question count');
assert.ok(
  adaptiveStruggling.some(item => item.selectionReason === 'PREREQUISITE_SCAFFOLD'),
  'Struggling learner (<50% accuracy) receives PREREQUISITE_SCAFFOLD items'
);

const firstQuestionId = adaptiveStruggling[0].question.id;
const adaptiveWithDueAndMissed = selectAdaptiveQuestions({
  gradeId: 'grade-4',
  subjectId: 'g4-math',
  count: 5,
  recentAccuracy: 85,
  dueReviewQuestionIds: [firstQuestionId],
  missedQuestionIds: [adaptiveStruggling[1].question.id],
  recentlySeenQuestionIds: [adaptiveStruggling[2].question.id]
});
assert.strictEqual(
  adaptiveWithDueAndMissed[0].selectionReason,
  'DUE_REVIEW',
  'Due spaced-repetition review item is prioritized first'
);
assert.ok(
  adaptiveWithDueAndMissed.some(i => i.selectionReason === 'PREVIOUSLY_MISSED'),
  'Previously missed question is prioritized for reinforcement'
);
console.log('  ✓ Adaptive question selector balances due reviews, missed questions, scaffolding, and anti-repetition');

// 2e. Mistake Recovery Builder (Worked Example + Safe Retry Question without Answer Key Leak)
const sampleCurriculumQuestion = getQuestion(firstQuestionId) || adaptiveStruggling[0].question;
const recovery = buildMistakeRecovery({ failedQuestion: sampleCurriculumQuestion });
assert.strictEqual(recovery.failedQuestionId, sampleCurriculumQuestion.id);
assert.ok(recovery.childFriendlyExplanation.en.length > 5, 'Recovery includes English explanation');
assert.ok(recovery.workedExample.steps.en.length > 5, 'Recovery includes worked example steps');
if (recovery.retryQuestion) {
  assert.strictEqual(
    (recovery.retryQuestion as any).correctOptionId,
    undefined,
    'Retry question must NOT leak correctOptionId to client'
  );
  assert.strictEqual(
    (recovery.retryQuestion as any).numericAnswer,
    undefined,
    'Retry question must NOT leak numericAnswer to client'
  );
}
console.log('  ✓ Mistake recovery provides worked examples and strips answer keys from retry question');

// 2f. Diagnostic Baseline Estimator (Explicitly labeled ESTIMATED_BASELINE)
const baselineEval = evaluateDiagnosticBaseline({
  gradeId: 'grade-5',
  subjectId: 'g5-sci',
  attempts: [
    { questionId: 'q1', isCorrect: true },
    { questionId: 'q2', isCorrect: true },
    { questionId: 'q3', isCorrect: false },
    { questionId: 'q4', isCorrect: true },
    { questionId: 'q5', isCorrect: true }
  ]
});
assert.strictEqual(baselineEval.classification, 'ESTIMATED_BASELINE');
assert.strictEqual(baselineEval.isVerifiedMastery, false);
assert.strictEqual(baselineEval.accuracyPercentage, 80);
assert.strictEqual(baselineEval.recommendedStartingDifficulty, 3);
console.log('  ✓ Diagnostic placement baseline explicitly labeled as ESTIMATED_BASELINE (not verified mastery)');

// ---------------------------------------------------------------------------
// 3. Affordability, Core Subject Access & Proposed Pricing Math Tests
// ---------------------------------------------------------------------------
console.log('\n--- 3. Affordability, Core Subject Access & Pricing Math Tests ---');

const coreSubjectsToVerify = [
  'g3-math', 'g3-eng', 'g3-kisw', 'g3-env', 'g3-ca', 'g3-cre', 'g3-ire', 'g3-hre',
  'g4-math', 'g4-eng', 'g4-kisw', 'g4-sci', 'g4-agri', 'g4-sst', 'g4-ca', 'g4-cre',
  'g5-math', 'g5-eng', 'g5-kisw', 'g5-sci', 'g5-agri', 'g5-sst', 'g5-ca',
  'g6-math', 'g6-eng', 'g6-kisw', 'g6-sci', 'g6-agri', 'g6-sst', 'g6-ca',
  'la-math-g4', 'la-science-g4', 'la-kiswahili-g4', 'la-english-g4', 'la-agri-g4', 'la-social-g4'
];

for (const subjId of coreSubjectsToVerify) {
  assert.strictEqual(
    isCoreFreeSubjectAllowed(subjId),
    true,
    `Core Kenyan CBC subject ${subjId} must be accessible to free learners`
  );
}

// Legacy test fixture 'la-agriculture-g4' remains gated for backward test compatibility
assert.strictEqual(
  isCoreFreeSubjectAllowed('la-agriculture-g4'),
  false,
  'Legacy fixture la-agriculture-g4 remains gated for test compatibility'
);

// Free learner daily cap vs unlimited mistake review/recovery
const capExceededNewLesson = evaluateLearnerEntitlement({
  subscription: null,
  dailyLessonsUsed: 3,
  learningAreaId: 'g4-sci',
  isReviewOrRecovery: false
});
assert.strictEqual(capExceededNewLesson.allowed, false);
assert.strictEqual(capExceededNewLesson.reason, 'DAILY_LIMIT_EXCEEDED');

const capExceededReview = evaluateLearnerEntitlement({
  subscription: null,
  dailyLessonsUsed: 3,
  learningAreaId: 'g4-sci',
  isReviewOrRecovery: true
});
assert.strictEqual(
  capExceededReview.allowed,
  true,
  'Mistake recovery and spaced-repetition review must remain free even after 3 daily lessons'
);

// Verify live SUBSCRIPTION_PLANS was NOT silently changed (Rule 9)
assert.strictEqual(SUBSCRIPTION_PLANS.WEEKLY.priceKes, 150);
assert.strictEqual(SUBSCRIPTION_PLANS.MONTHLY.priceKes, 450);
assert.strictEqual(SUBSCRIPTION_PLANS.TERMLY.priceKes, 1200);
assert.strictEqual(SUBSCRIPTION_PLANS.FAMILY_MONTHLY.priceKes, 750);

// Verify PROPOSED_AFFORDABLE_PLANS math (30 / 99 / 249 / 149)
const metrics = calculatePlanPricingMetrics(PROPOSED_AFFORDABLE_PLANS);
assert.strictEqual(metrics.WEEKLY.priceKes, 30);
assert.strictEqual(metrics.WEEKLY.costPerDayKes, 4.29);
assert.strictEqual(metrics.MONTHLY.priceKes, 99);
assert.strictEqual(metrics.MONTHLY.costPerDayKes, 3.3);
assert.strictEqual(metrics.TERMLY.priceKes, 249);
assert.strictEqual(metrics.TERMLY.savingsVsMonthlyKes, 48); // 3 * 99 - 249 = 48
assert.strictEqual(metrics.TERMLY.savingsVsMonthlyPercent, 16.2);
assert.strictEqual(metrics.FAMILY_MONTHLY.priceKes, 149);
assert.strictEqual(metrics.FAMILY_MONTHLY.costPerLearnerPerMonthKes, 49.67);
assert.strictEqual(metrics.FAMILY_MONTHLY.savingsVsMonthlyKes, 148); // 3 * 99 - 149 = 148
assert.strictEqual(metrics.FAMILY_MONTHLY.savingsVsMonthlyPercent, 49.8);
console.log('  ✓ All Grades 3-6 core CBC subjects unlocked on free tier; proposed pricing math (30/99/249/149) verified');

// ---------------------------------------------------------------------------
// 4. Real-Time Subscription Expiry, Family Learner Cap & Parent Grade Correction
// ---------------------------------------------------------------------------
console.log('\n--- 4. Subscription Expiry, Family Learner Cap & Parent Grade Tests ---');

const nowMs = Date.now();
const expiredSub = {
  id: 'sub-test-expired',
  userId: 'parent-exp-01',
  studentIds: ['student-exp-01'],
  planId: 'MONTHLY' as const,
  status: 'ACTIVE' as const,
  startDate: new Date(nowMs - 40 * 86400_000).toISOString(),
  expiryDate: new Date(nowMs - 10 * 86400_000).toISOString(),
  gracePeriodExpiryDate: new Date(nowMs - 8 * 86400_000).toISOString(),
  autoRenew: false,
  createdAt: new Date(nowMs - 40 * 86400_000).toISOString(),
  updatedAt: new Date(nowMs - 40 * 86400_000).toISOString()
};
assert.strictEqual(
  resolveEffectiveSubscriptionStatus(expiredSub, nowMs),
  'EXPIRED',
  'Subscription past gracePeriodExpiryDate must resolve to EXPIRED in real time'
);

const graceSub = {
  ...expiredSub,
  id: 'sub-test-grace',
  expiryDate: new Date(nowMs - 1 * 86400_000).toISOString(),
  gracePeriodExpiryDate: new Date(nowMs + 1 * 86400_000).toISOString()
};
assert.strictEqual(
  resolveEffectiveSubscriptionStatus(graceSub, nowMs),
  'GRACE_PERIOD',
  'Subscription within 48h grace window must resolve to GRACE_PERIOD'
);

// Family Plan maxLearners enforcement
const singlePlanCheck = enforcePlanLearnerLimit('MONTHLY', ['child-1'], 'child-2');
assert.strictEqual(singlePlanCheck.allowed, false, 'Single-child MONTHLY plan must reject 2nd child');
assert.strictEqual(singlePlanCheck.reason, 'PLAN_LEARNER_LIMIT_REACHED');

const familyPlanCheck3 = enforcePlanLearnerLimit('FAMILY_MONTHLY', ['child-1', 'child-2'], 'child-3');
assert.strictEqual(familyPlanCheck3.allowed, true, 'FAMILY_MONTHLY plan allows 3rd child');
assert.strictEqual(familyPlanCheck3.studentIds.length, 3);

const familyPlanCheck4 = enforcePlanLearnerLimit(
  'FAMILY_MONTHLY',
  ['child-1', 'child-2', 'child-3'],
  'child-4'
);
assert.strictEqual(familyPlanCheck4.allowed, false, 'FAMILY_MONTHLY plan rejects 4th child');

// Parent Grade Update
const originalStudent = cbeDb.getStudentProfile('student-amina-01');
const originalGrade = originalStudent?.gradeId || 'grade-4';
const updatedGradeProfile = cbeDb.updateStudentGrade('student-amina-01', 'grade-6');
assert.strictEqual(updatedGradeProfile?.gradeId, 'grade-6', 'Parent can update child grade to grade-6');
const invalidGradeResult = cbeDb.updateStudentGrade('student-amina-01', 'grade-99');
assert.strictEqual(invalidGradeResult, undefined, 'Invalid gradeId is rejected');
cbeDb.updateStudentGrade('student-amina-01', originalGrade); // Restore
console.log('  ✓ Real-time subscription expiry, Family Plan 3-child limit, and Parent grade correction verified');

// ---------------------------------------------------------------------------
// 5. Offline Sync Deduplication, Retry Backoff & Supabase RLS Hardening
// ---------------------------------------------------------------------------
console.log('\n--- 5. Offline Sync & Supabase RLS Hardening Tests ---');

localStorage.clear();
offlineSyncService.queueAttempt({
  id: 'dedup-att-01',
  questionId: 'q-101',
  selectedAnswer: 'opt-a',
  sessionId: 'sess-offline-test-01',
  attemptNonce: 'nonce-offline-test-01',
  timeMs: 3200
});
offlineSyncService.queueAttempt({
  id: 'dedup-att-01',
  questionId: 'q-101',
  selectedAnswer: 'opt-a',
  sessionId: 'sess-offline-test-01',
  attemptNonce: 'nonce-offline-test-01',
  timeMs: 3200
});
assert.strictEqual(
  offlineSyncService.getQueuedAttempts().length,
  1,
  'Duplicate offline attempt with identical ID must be deduplicated'
);

// Test failed sync triggers exponential backoff retention
const failedSyncResult = await offlineSyncService.syncPendingData({
  transport: async () => false,
  forceRetry: true
});
assert.strictEqual(failedSyncResult.syncedAttempts, 0);
assert.strictEqual(failedSyncResult.remainingAttempts, 1, 'Failed attempt remains in queue for retry');
const retainedAttempt = offlineSyncService.getQueuedAttempts()[0];
assert.strictEqual(retainedAttempt.retryCount, 1, 'retryCount incremented to 1');
assert.ok(Boolean(retainedAttempt.nextRetryAt), 'nextRetryAt backoff timestamp set');

// Test successful retry flushes queue
const successSyncResult = await offlineSyncService.syncPendingData({
  transport: async () => true,
  forceRetry: true
});
assert.strictEqual(successSyncResult.syncedAttempts, 1);
assert.strictEqual(successSyncResult.remainingAttempts, 0);
assert.strictEqual(offlineSyncService.getQueuedAttempts().length, 0);

// Verify RLS hardening migration exists and contains required policies
const rlsMigrationPath = path.resolve(
  process.cwd(),
  'supabase/migrations/20261023000001_rls_hardening_and_learning_engine.sql'
);
assert.ok(fs.existsSync(rlsMigrationPath), 'RLS hardening migration file must exist');
const rlsSql = fs.readFileSync(rlsMigrationPath, 'utf8');
assert.ok(rlsSql.includes('subscriptions_select_own'), 'subscriptions SELECT policy defined');
assert.ok(rlsSql.includes('subscriptions_service_write'), 'subscriptions write restricted to service_role');
assert.ok(rlsSql.includes('ALTER TABLE IF EXISTS public.payment_transactions ENABLE ROW LEVEL SECURITY'), 'RLS enabled on payment_transactions');
assert.ok(rlsSql.includes('payment_transactions_select_own'), 'payment_transactions SELECT scoped to owner');
assert.ok(rlsSql.includes('daily_lesson_usage_select_own'), 'daily_lesson_usage scoped to student_id');
assert.ok(rlsSql.includes('api_rate_limits_service_only'), 'api_rate_limits locked to service_role');
assert.ok(rlsSql.includes('public.is_parent_of(id)'), 'profiles_update allows linked parent');
console.log('  ✓ Offline sync deduplication, exponential backoff, and Supabase RLS hardening verified');

console.log('\n🎉 ALL COMPREHENSIVE UPGRADE TESTS PASSED!\n');
