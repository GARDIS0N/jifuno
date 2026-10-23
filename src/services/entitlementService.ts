/**
 * Central Entitlement & Freemium Access Service
 *
 * Single source of truth for:
 * 1. Real-time subscription status evaluation (ACTIVE -> GRACE_PERIOD -> EXPIRED)
 * 2. Family plan maxLearners enforcement
 * 3. Free-tier core CBC subject eligibility across Grades 3-6
 * 4. Daily free new-lesson allowance vs. unlimited mistake review/recovery
 */

import {
  FREE_TIER_ALLOWED_SUBJECTS,
  FREE_TIER_DAILY_LESSON_CAP,
  FreemiumAccessCheck,
  SUBSCRIPTION_PLANS,
  SubscriptionPlanId,
  SubscriptionRecord,
  SubscriptionStatus
} from '../types/subscription.js';

/**
 * Evaluates a subscription record against the authoritative server timestamp.
 * Automatically transitions expired ACTIVE subscriptions into GRACE_PERIOD or EXPIRED.
 */
export function resolveEffectiveSubscriptionStatus(
  sub: SubscriptionRecord | null | undefined,
  referenceNowMs: number = Date.now()
): SubscriptionStatus {
  if (!sub) return 'FREE';
  if (sub.status === 'EXPIRED' || sub.status === 'FREE') {
    return sub.status;
  }

  const expiryMs = new Date(sub.expiryDate).getTime();
  const graceMs = new Date(sub.gracePeriodExpiryDate).getTime();

  if (!Number.isNaN(expiryMs) && referenceNowMs <= expiryMs) {
    return 'ACTIVE';
  }

  if (!Number.isNaN(graceMs) && referenceNowMs <= graceMs) {
    return 'GRACE_PERIOD';
  }

  return 'EXPIRED';
}

/**
 * Checks whether a subject or learningAreaId is included in the free core CBC tier.
 * All Grades 3-6 core Kenyan CBC subjects are allowed; only explicit add-on/premium
 * identifiers (or legacy test fixture 'la-agriculture-g4') require premium.
 */
export function isCoreFreeSubjectAllowed(learningAreaId?: string): boolean {
  if (!learningAreaId) return true;
  const normalized = learningAreaId.toLowerCase();
  return FREE_TIER_ALLOWED_SUBJECTS.some(allowed =>
    normalized.includes(allowed.toLowerCase())
  );
}

/**
 * Enforces the maximum number of linked child learners allowed on a subscription plan.
 * Single-learner plans (WEEKLY, MONTHLY, TERMLY) allow 1 child;
 * FAMILY_MONTHLY allows up to 3 children.
 */
export function enforcePlanLearnerLimit(
  planId: SubscriptionPlanId,
  existingStudentIds: string[],
  newStudentId?: string
): {
  allowed: boolean;
  maxLearners: number;
  studentIds: string[];
  reason?: 'WITHIN_PLAN_LIMIT' | 'PLAN_LEARNER_LIMIT_REACHED';
} {
  const plan = SUBSCRIPTION_PLANS[planId];
  const maxLearners = plan?.maxLearners ?? 1;
  const uniqueIds = Array.from(new Set(existingStudentIds.filter(Boolean)));

  if (!newStudentId || uniqueIds.includes(newStudentId)) {
    return {
      allowed: uniqueIds.length <= maxLearners,
      maxLearners,
      studentIds: uniqueIds.slice(0, maxLearners),
      reason: 'WITHIN_PLAN_LIMIT'
    };
  }

  if (uniqueIds.length >= maxLearners) {
    return {
      allowed: false,
      maxLearners,
      studentIds: uniqueIds.slice(0, maxLearners),
      reason: 'PLAN_LEARNER_LIMIT_REACHED'
    };
  }

  return {
    allowed: true,
    maxLearners,
    studentIds: [...uniqueIds, newStudentId],
    reason: 'WITHIN_PLAN_LIMIT'
  };
}

/**
 * Central entitlement check for starting a lesson, adaptive practice, or review.
 * Note: Mistake recovery and spaced-repetition reviews (`isReviewOrRecovery: true`)
 * are ALWAYS allowed for free users and do not consume the daily new-lesson allowance.
 */
export function evaluateLearnerEntitlement(params: {
  subscription?: SubscriptionRecord | null;
  dailyLessonsUsed: number;
  learningAreaId?: string;
  isReviewOrRecovery?: boolean;
  referenceNowMs?: number;
}): FreemiumAccessCheck {
  const effectiveStatus = resolveEffectiveSubscriptionStatus(
    params.subscription,
    params.referenceNowMs
  );
  const isPremium =
    effectiveStatus === 'ACTIVE' || effectiveStatus === 'GRACE_PERIOD';

  const used = Math.max(0, params.dailyLessonsUsed || 0);
  const remaining = Math.max(0, FREE_TIER_DAILY_LESSON_CAP - used);

  if (isPremium) {
    return {
      allowed: true,
      reason: 'ACTIVE_SUBSCRIPTION',
      dailyLessonsRemaining: 999,
      dailyLessonsUsed: used,
      dailyFreeLimit: FREE_TIER_DAILY_LESSON_CAP,
      isPremium: true,
      subscriptionStatus: effectiveStatus,
      expiryDate: params.subscription?.expiryDate
    };
  }

  // Mistake review and spaced repetition recovery are always free and unlimited
  if (params.isReviewOrRecovery) {
    return {
      allowed: true,
      reason: 'WITHIN_DAILY_FREE_LIMIT',
      dailyLessonsRemaining: remaining,
      dailyLessonsUsed: used,
      dailyFreeLimit: FREE_TIER_DAILY_LESSON_CAP,
      isPremium: false,
      subscriptionStatus: effectiveStatus,
      expiryDate: params.subscription?.expiryDate
    };
  }

  // Check if subject is a core free CBC subject
  if (!isCoreFreeSubjectAllowed(params.learningAreaId)) {
    return {
      allowed: false,
      reason: 'SUBJECT_REQUIRES_PREMIUM',
      dailyLessonsRemaining: remaining,
      dailyLessonsUsed: used,
      dailyFreeLimit: FREE_TIER_DAILY_LESSON_CAP,
      isPremium: false,
      subscriptionStatus: effectiveStatus,
      expiryDate: params.subscription?.expiryDate
    };
  }

  if (used >= FREE_TIER_DAILY_LESSON_CAP) {
    return {
      allowed: false,
      reason: 'DAILY_LIMIT_EXCEEDED',
      dailyLessonsRemaining: 0,
      dailyLessonsUsed: used,
      dailyFreeLimit: FREE_TIER_DAILY_LESSON_CAP,
      isPremium: false,
      subscriptionStatus: effectiveStatus,
      expiryDate: params.subscription?.expiryDate
    };
  }

  return {
    allowed: true,
    reason: 'WITHIN_DAILY_FREE_LIMIT',
    dailyLessonsRemaining: remaining,
    dailyLessonsUsed: used,
    dailyFreeLimit: FREE_TIER_DAILY_LESSON_CAP,
    isPremium: false,
    subscriptionStatus: effectiveStatus,
    expiryDate: params.subscription?.expiryDate
  };
}
