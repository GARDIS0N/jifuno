export const NAIROBI_TIMEZONE = 'Africa/Nairobi';
export const MAX_BUDDY_SPARKS = 5;
export const REFILL_MINI_LESSON_QUESTIONS = 3;

export interface StreakState {
  streakDays: number;
  lastActiveDateKey: string | null;
  streakFreezeAvailable: boolean;
  daysSinceFreezeGranted: number;
}

export interface StreakEvaluationResult extends StreakState {
  freezeUsed: boolean;
  incremented: boolean;
}

export interface ProgressTimestamps {
  xp: string;
  shilingi: string;
  streakDays: string;
  sparks: string;
  streakFreezeAvailable: string;
  lastActiveDateKey: string;
  completedLessonIds: string;
}

export interface ProgressRecord {
  studentId: string;
  xp: number;
  shilingi: number;
  streakDays: number;
  sparks: number;
  streakFreezeAvailable: boolean;
  lastActiveDateKey: string | null;
  completedLessonIds: string[];
  fieldTimestamps: ProgressTimestamps;
}

/**
 * Returns YYYY-MM-DD in Africa/Nairobi timezone by default.
 */
export function getNairobiDateKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: NAIROBI_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);

  const year = parts.find(p => p.type === 'year')?.value || '2026';
  const month = parts.find(p => p.type === 'month')?.value || '01';
  const day = parts.find(p => p.type === 'day')?.value || '01';
  return `${year}-${month}-${day}`;
}

/**
 * Returns integer hour (0..23) in Africa/Nairobi timezone.
 */
export function getNairobiHour(date: Date = new Date()): number {
  const formatted = new Intl.DateTimeFormat('en-GB', {
    timeZone: NAIROBI_TIMEZONE,
    hour: '2-digit',
    hour12: false
  }).format(date);
  const parsed = parseInt(formatted, 10);
  return Number.isFinite(parsed) ? parsed % 24 : 12;
}

function diffCalendarDays(prevKey: string, nextKey: string): number {
  const prevMs = Date.parse(`${prevKey}T00:00:00Z`);
  const nextMs = Date.parse(`${nextKey}T00:00:00Z`);
  if (!Number.isFinite(prevMs) || !Number.isFinite(nextMs)) return 999;
  return Math.round((nextMs - prevMs) / 86_400_000);
}

/**
 * Evaluates daily streak updates using Africa/Nairobi calendar days.
 * Grants a free Streak Freeze once every 7 consecutive days and auto-applies on 1 missed day.
 */
export function evaluateDailyStreak(
  state: StreakState,
  completedAt: Date = new Date()
): StreakEvaluationResult {
  const todayKey = getNairobiDateKey(completedAt);

  if (!state.lastActiveDateKey) {
    return {
      streakDays: Math.max(1, state.streakDays || 1),
      lastActiveDateKey: todayKey,
      streakFreezeAvailable: true,
      daysSinceFreezeGranted: 0,
      freezeUsed: false,
      incremented: true
    };
  }

  const dayDiff = diffCalendarDays(state.lastActiveDateKey, todayKey);

  // Same Nairobi calendar day (or earlier timestamp from clock skew): keep unchanged
  if (dayDiff <= 0) {
    return {
      ...state,
      freezeUsed: false,
      incremented: false
    };
  }

  // Consecutive day (+1)
  if (dayDiff === 1) {
    const nextStreak = state.streakDays + 1;
    const nextFreezeDays = state.daysSinceFreezeGranted + 1;
    const grantedWeeklyFreeze = nextFreezeDays >= 7;

    return {
      streakDays: nextStreak,
      lastActiveDateKey: todayKey,
      streakFreezeAvailable: grantedWeeklyFreeze ? true : state.streakFreezeAvailable,
      daysSinceFreezeGranted: grantedWeeklyFreeze ? 0 : nextFreezeDays,
      freezeUsed: false,
      incremented: true
    };
  }

  // Missed exactly 1 calendar day (+2 diff) with a free Streak Freeze available
  if (dayDiff === 2 && state.streakFreezeAvailable) {
    return {
      streakDays: Math.max(1, state.streakDays),
      lastActiveDateKey: todayKey,
      streakFreezeAvailable: false,
      daysSinceFreezeGranted: 0,
      freezeUsed: true,
      incremented: false
    };
  }

  // Missed more than 1 day or no freeze left -> fresh start at Day 1
  return {
    streakDays: 1,
    lastActiveDateKey: todayKey,
    streakFreezeAvailable: state.streakFreezeAvailable,
    daysSinceFreezeGranted: 0,
    freezeUsed: false,
    incremented: true
  };
}

/**
 * True in the evening (18:00+ Africa/Nairobi) when the learner hasn't finished a lesson today.
 */
export function isStreakAtRiskNairobi(
  lastActiveDateKey: string | null | undefined,
  now: Date = new Date()
): boolean {
  const hour = getNairobiHour(now);
  if (hour < 18) return false;
  return lastActiveDateKey !== getNairobiDateKey(now);
}

export function calculateLessonRewards(input: {
  correctCount: number;
  wrongCount: number;
  baseShilingi?: number;
}): { xpEarned: number; shilingiEarned: number; perfectBonus: number } {
  const safeCorrect = Math.max(0, input.correctCount);
  const perfectBonus = input.wrongCount === 0 ? 5 : 0;
  const xpEarned = safeCorrect * 10 + perfectBonus;
  const shilingiEarned = (input.baseShilingi ?? 10) + (input.wrongCount === 0 ? 2 : 0);
  return { xpEarned, shilingiEarned, perfectBonus };
}

export function spendShilingi(
  currentBalance: number,
  cost: number
): { ok: boolean; balance: number } {
  if (cost <= 0 || currentBalance < cost) {
    return { ok: false, balance: currentBalance };
  }
  return { ok: true, balance: currentBalance - cost };
}

export function applyEnergyWrongAnswer(currentSparks: number): {
  sparks: number;
  needsRefill: boolean;
} {
  const next = Math.max(0, currentSparks - 1);
  return {
    sparks: next,
    needsRefill: next === 0
  };
}

export function completeEnergyRefillMiniLesson(
  questionsAnsweredCorrect: number
): { refilled: boolean; sparks: number; requiredQuestions: number } {
  if (questionsAnsweredCorrect >= REFILL_MINI_LESSON_QUESTIONS) {
    return {
      refilled: true,
      sparks: MAX_BUDDY_SPARKS,
      requiredQuestions: REFILL_MINI_LESSON_QUESTIONS
    };
  }
  return {
    refilled: false,
    sparks: 0,
    requiredQuestions: REFILL_MINI_LESSON_QUESTIONS
  };
}

function isRemoteNewer(localTs: string, remoteTs: string): boolean {
  const l = Date.parse(localTs);
  const r = Date.parse(remoteTs);
  if (!Number.isFinite(r)) return false;
  if (!Number.isFinite(l)) return true;
  return r > l;
}

/**
 * Last-write-wins per-field merge between offline local state and synced server progress.
 * Completed lesson IDs are merged as a union so finished work is never lost.
 */
export function mergeProgressRecords(local: ProgressRecord, remote: ProgressRecord): ProgressRecord {
  const lts = local.fieldTimestamps;
  const rts = remote.fieldTimestamps;

  const pick = <K extends keyof ProgressTimestamps>(field: K) =>
    isRemoteNewer(lts[field], rts[field]);

  const useRemoteXp = pick('xp');
  const useRemoteShilingi = pick('shilingi');
  const useRemoteStreak = pick('streakDays');
  const useRemoteSparks = pick('sparks');
  const useRemoteFreeze = pick('streakFreezeAvailable');
  const useRemoteLastActive = pick('lastActiveDateKey');
  const useRemoteCompletedTs = pick('completedLessonIds');

  return {
    studentId: local.studentId || remote.studentId,
    xp: useRemoteXp ? remote.xp : local.xp,
    shilingi: useRemoteShilingi ? remote.shilingi : local.shilingi,
    streakDays: useRemoteStreak ? remote.streakDays : local.streakDays,
    sparks: useRemoteSparks ? remote.sparks : local.sparks,
    streakFreezeAvailable: useRemoteFreeze
      ? remote.streakFreezeAvailable
      : local.streakFreezeAvailable,
    lastActiveDateKey: useRemoteLastActive ? remote.lastActiveDateKey : local.lastActiveDateKey,
    completedLessonIds: Array.from(
      new Set([...(local.completedLessonIds || []), ...(remote.completedLessonIds || [])])
    ),
    fieldTimestamps: {
      xp: useRemoteXp ? rts.xp : lts.xp,
      shilingi: useRemoteShilingi ? rts.shilingi : lts.shilingi,
      streakDays: useRemoteStreak ? rts.streakDays : lts.streakDays,
      sparks: useRemoteSparks ? rts.sparks : lts.sparks,
      streakFreezeAvailable: useRemoteFreeze
        ? rts.streakFreezeAvailable
        : lts.streakFreezeAvailable,
      lastActiveDateKey: useRemoteLastActive ? rts.lastActiveDateKey : lts.lastActiveDateKey,
      completedLessonIds: useRemoteCompletedTs ? rts.completedLessonIds : lts.completedLessonIds
    }
  };
}
