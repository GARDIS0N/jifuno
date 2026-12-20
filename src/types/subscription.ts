/**
 * Jifuno Kenya CBE Monetization & Subscription Types
 * Supports Safaricom Daraja M-Pesa STK Push, KES Pricing, and Freemium Gating.
 */

export type SubscriptionPlanId = 'WEEKLY' | 'MONTHLY' | 'TERMLY' | 'FAMILY_MONTHLY';

export type SubscriptionStatus = 'FREE' | 'ACTIVE' | 'GRACE_PERIOD' | 'EXPIRED';

export type PaymentMethod = 'MPESA' | 'CARD' | 'BANK_TRANSFER';

export type TransactionStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';

export interface SubscriptionPlan {
  id: SubscriptionPlanId;
  name: { en: string; sw: string };
  priceKes: number;
  durationDays: number;
  description: { en: string; sw: string };
  features: string[];
  isPopular?: boolean;
  maxLearners: number;
}

export interface SubscriptionRecord {
  id: string;
  userId: string; // Parent or User ID
  studentIds: string[];
  planId: SubscriptionPlanId;
  status: SubscriptionStatus;
  startDate: string;
  expiryDate: string;
  gracePeriodExpiryDate: string; // 48h after expiryDate
  autoRenew: boolean;
  referralCodeUsed?: string;
  lastPaymentId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentTransaction {
  id: string;
  checkoutRequestId: string;
  merchantRequestId?: string;
  userId: string;
  studentId?: string;
  planId: SubscriptionPlanId;
  amountKes: number;
  phoneNumber: string; // Normalized e.g. 2547XXXXXXXX
  mpesaReceiptNumber?: string;
  status: TransactionStatus;
  paymentMethod: PaymentMethod;
  failureReason?: string;
  createdAt: string;
  completedAt?: string;
  rawCallback?: any;
}

export interface ReferralRecord {
  code: string;
  ownerUserId: string;
  totalReferrals: number;
  bonusDaysEarned: number;
  redeemedBy: { userId: string; redeemedAt: string }[];
  createdAt: string;
}

export interface DailyLessonUsage {
  date: string; // YYYY-MM-DD
  lessonCount: number;
  questionsAnswered: number;
}

export interface FreemiumAccessCheck {
  allowed: boolean;
  reason?: 'ACTIVE_SUBSCRIPTION' | 'WITHIN_DAILY_FREE_LIMIT' | 'DAILY_LIMIT_EXCEEDED' | 'SUBJECT_REQUIRES_PREMIUM';
  dailyLessonsRemaining: number;
  dailyLessonsUsed: number;
  dailyFreeLimit: number;
  isPremium: boolean;
  subscriptionStatus: SubscriptionStatus;
  expiryDate?: string;
}

export const SUBSCRIPTION_PLANS: Record<SubscriptionPlanId, SubscriptionPlan> = {
  WEEKLY: {
    id: 'WEEKLY',
    name: { en: 'Weekly Sprint', sw: 'Kila Wiki' },
    priceKes: 150,
    durationDays: 7,
    description: {
      en: 'Perfect for exam prep and quick revision sprints.',
      sw: 'Inafaa kwa marudio ya mtihani ya haraka.'
    },
    features: [
      'Unlimited daily CBC lessons',
      'All subjects unlocked (Math, Sci, Eng, Swa, Agri)',
      'Unlimited hearts replenishment',
      'Parent weekly WhatsApp progress report'
    ],
    maxLearners: 1
  },
  MONTHLY: {
    id: 'MONTHLY',
    name: { en: 'Monthly Champion', sw: 'Kila Mwezi' },
    priceKes: 450,
    durationDays: 30,
    description: {
      en: 'Most popular! ~KES 15/day for continuous CBC mastery.',
      sw: 'Maarufu zaidi! Takriban KES 15 kwa siku kwa masomo yote.'
    },
    features: [
      'Unlimited daily CBC lessons',
      'All 8,700+ curriculum questions & quests',
      'Offline lesson caching enabled',
      'AI Socratic tutor guidance',
      'Parent analytics & mastery reports'
    ],
    isPopular: true,
    maxLearners: 1
  },
  TERMLY: {
    id: 'TERMLY',
    name: { en: 'Termly Scholar (3 Months)', sw: 'Muhula Mzima (Miezi 3)' },
    priceKes: 1200,
    durationDays: 90,
    description: {
      en: 'Save KES 150! Covers the entire 3-month school term.',
      sw: 'Okoa KES 150! Inatosheleza muhula mzima wa shule.'
    },
    features: [
      'Everything in Monthly Champion',
      'Full school term coverage (90 days)',
      'Priority customer & teacher support',
      'Printable CBE achievement certificates'
    ],
    maxLearners: 1
  },
  FAMILY_MONTHLY: {
    id: 'FAMILY_MONTHLY',
    name: { en: 'Family Bundle (Up to 3 Children)', sw: 'Kifurushi cha Familia (Watoto 3)' },
    priceKes: 750,
    durationDays: 30,
    description: {
      en: 'Covers up to 3 sibling learners under one parent account.',
      sw: 'Inashughulikia hadi watoto watatu kwenye akaunti moja ya mzazi.'
    },
    features: [
      'Up to 3 distinct student profiles',
      'Individual progress tracking for each child',
      'Unlimited lessons across all Grades 1–9',
      'Family weekly comparison dashboard'
    ],
    maxLearners: 3
  }
};

export const FREE_TIER_DAILY_LESSON_CAP = 3;

/**
 * All core Grades 3-6 Kenyan CBC subjects are accessible on the free tier
 * (subject to the daily new-lesson allowance of 3 lessons/day).
 * Mistake recovery and spaced-repetition reviews remain unlimited for free users.
 */
export const FREE_TIER_ALLOWED_SUBJECTS = [
  'la-math',
  'la-eng',
  'la-kisw',
  'la-sci',
  'la-env',
  'la-agri-',
  'la-social',
  'math',
  'eng',
  'kisw',
  'sci',
  'env',
  'g3-agri',
  'g4-agri',
  'g5-agri',
  'g6-agri',
  'sst',
  'social',
  'ca',
  'creative',
  'cre',
  'ire',
  'hre'
];

/**
 * Proposed Affordable Kenyan Pricing Model (Section 10 evaluation).
 * Prepared for clean configuration toggle without silently altering live SUBSCRIPTION_PLANS.
 * - Weekly Pass: KSh 30 / 7 days
 * - Monthly Plan: KSh 99 / 30 days
 * - Termly Plan: KSh 249 / 90 days (3 months)
 * - Family Plan: KSh 149 / 30 days (up to 3 children)
 */
export const PROPOSED_AFFORDABLE_PLANS: Record<SubscriptionPlanId, SubscriptionPlan> = {
  WEEKLY: {
    id: 'WEEKLY',
    name: { en: 'Weekly Pass', sw: 'Kifurushi cha Wiki' },
    priceKes: 30,
    durationDays: 7,
    description: {
      en: 'KSh 30 for 7 days (~KSh 4.29/day). Ideal for weekend revision and exam prep.',
      sw: 'KSh 30 kwa siku 7. Inafaa kwa marudio ya wikendi na maandalizi ya mtihani.'
    },
    features: [
      'Unlimited daily CBC lessons & practice',
      'All Grades 1–9 subjects unlocked',
      'Unlimited mistake recovery & worked examples',
      'Parent weekly progress summary'
    ],
    maxLearners: 1
  },
  MONTHLY: {
    id: 'MONTHLY',
    name: { en: 'Monthly Plan', sw: 'Mpango wa Mwezi' },
    priceKes: 99,
    durationDays: 30,
    description: {
      en: 'KSh 99 for 30 days (KSh 3.30/day — saves 23% vs Weekly Pass).',
      sw: 'KSh 99 kwa siku 30 (KSh 3.30 kwa siku — okoa 23% kuliko Kila Wiki).'
    },
    features: [
      'Unlimited daily CBC lessons across Grades 1–9',
      'Adaptive practice & spaced repetition',
      'Offline lesson & attempt sync',
      'Parent coaching tips & mastery breakdown'
    ],
    isPopular: true,
    maxLearners: 1
  },
  TERMLY: {
    id: 'TERMLY',
    name: { en: 'Termly Plan (3 Months)', sw: 'Mpango wa Muhula (Miezi 3)' },
    priceKes: 249,
    durationDays: 90,
    description: {
      en: 'KSh 249 for 90 days (KSh 2.77/day — saves KSh 48 / 16.2% vs 3 Monthly plans).',
      sw: 'KSh 249 kwa siku 90 (Okoa KSh 48 kwa muhula mzima wa shule).'
    },
    features: [
      'Everything in Monthly Plan for a full 90-day school term',
      'Lowest single-child daily cost (KSh 2.77/day)',
      'Single M-Pesa checkout for the whole term',
      'Termly mastery readiness report'
    ],
    maxLearners: 1
  },
  FAMILY_MONTHLY: {
    id: 'FAMILY_MONTHLY',
    name: { en: 'Family Plan (Up to 3 Children)', sw: 'Mpango wa Familia (Hadi Watoto 3)' },
    priceKes: 149,
    durationDays: 30,
    description: {
      en: 'KSh 149/month for up to 3 children (KSh 49.67/child/month — saves KSh 148 / 49.8% vs 3 Monthly plans).',
      sw: 'KSh 149 kwa mwezi kwa hadi watoto 3 (Okoa KSh 148 kwa familia).'
    },
    features: [
      'Up to 3 separate child learner profiles (Grades 1–9)',
      'Individual grade, streak & mastery tracking per child',
      'Unlimited daily lessons & offline sync for all 3 children',
      'Unified parent family dashboard'
    ],
    maxLearners: 3
  }
};

export interface PlanPricingMetrics {
  planId: SubscriptionPlanId;
  priceKes: number;
  durationDays: number;
  maxLearners: number;
  costPerDayKes: number;
  costPerLearnerPerMonthKes: number;
  savingsVsWeeklyPercent: number;
  savingsVsMonthlyKes: number;
  savingsVsMonthlyPercent: number;
  estimatedMpesaFeeOverheadNote: string;
}

/**
 * Verifies exact mathematical pricing metrics, daily rates, per-child rates,
 * and discount percentages for any plan table.
 */
export function calculatePlanPricingMetrics(
  plans: Record<SubscriptionPlanId, SubscriptionPlan> = PROPOSED_AFFORDABLE_PLANS
): Record<SubscriptionPlanId, PlanPricingMetrics> {
  const weeklyDailyRate = plans.WEEKLY.priceKes / plans.WEEKLY.durationDays;
  const monthlyPrice = plans.MONTHLY.priceKes;

  const computeForPlan = (plan: SubscriptionPlan): PlanPricingMetrics => {
    const costPerDayKes = Number((plan.priceKes / plan.durationDays).toFixed(2));
    const monthlyEquivalentTotal = (plan.priceKes / plan.durationDays) * 30;
    const costPerLearnerPerMonthKes = Number(
      (monthlyEquivalentTotal / Math.max(1, plan.maxLearners)).toFixed(2)
    );

    const savingsVsWeeklyPercent = Number(
      Math.max(0, ((weeklyDailyRate - plan.priceKes / plan.durationDays) / weeklyDailyRate) * 100).toFixed(1)
    );

    let baselineMonthlyCost = monthlyPrice;
    if (plan.id === 'TERMLY') {
      baselineMonthlyCost = monthlyPrice * 3;
    } else if (plan.id === 'FAMILY_MONTHLY') {
      baselineMonthlyCost = monthlyPrice * plan.maxLearners;
    } else if (plan.id === 'WEEKLY') {
      baselineMonthlyCost = plan.priceKes;
    }

    const savingsVsMonthlyKes = Math.max(0, baselineMonthlyCost - plan.priceKes);
    const savingsVsMonthlyPercent =
      baselineMonthlyCost > 0
        ? Number(Math.max(0, (savingsVsMonthlyKes / baselineMonthlyCost) * 100).toFixed(1))
        : 0;

    let estimatedMpesaFeeOverheadNote = 'Single monthly M-Pesa STK push minimizes transaction friction.';
    if (plan.id === 'WEEKLY') {
      estimatedMpesaFeeOverheadNote =
        '4 weekly M-Pesa payments/month cost KSh 120 total (21% more than KSh 99 Monthly) and incur 4x STK Push prompts.';
    } else if (plan.id === 'TERMLY') {
      estimatedMpesaFeeOverheadNote =
        '1 M-Pesa payment covers 90 days, eliminating 2 monthly renewal drop-offs.';
    } else if (plan.id === 'FAMILY_MONTHLY') {
      estimatedMpesaFeeOverheadNote =
        '1 M-Pesa payment covers up to 3 children at KSh 49.67/child/month.';
    }

    return {
      planId: plan.id,
      priceKes: plan.priceKes,
      durationDays: plan.durationDays,
      maxLearners: plan.maxLearners,
      costPerDayKes,
      costPerLearnerPerMonthKes,
      savingsVsWeeklyPercent,
      savingsVsMonthlyKes,
      savingsVsMonthlyPercent,
      estimatedMpesaFeeOverheadNote
    };
  };

  return {
    WEEKLY: computeForPlan(plans.WEEKLY),
    MONTHLY: computeForPlan(plans.MONTHLY),
    TERMLY: computeForPlan(plans.TERMLY),
    FAMILY_MONTHLY: computeForPlan(plans.FAMILY_MONTHLY)
  };
}

