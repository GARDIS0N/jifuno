/**
 * Jifuno Adaptive Difficulty: per-skill mastery proximity.
 *
 * Pure functions only (no I/O) so the same logic runs on the server, in tests
 * and, if ever needed, on the device.
 *
 * Design rules (deliberate, do not weaken):
 * - We adapt WHICH question a learner sees. We never change the odds of an
 *   outcome, fake a result, or alter what counts as a correct answer.
 * - Struggling learners get easier questions and more support, not a harder
 *   game that nudges a parent to pay. Nothing here is tied to pricing or ads.
 * - Rewards recognise effort and improvement, never how close a child is to
 *   quitting.
 *
 * Model: an Elo-style rating per learner per skill (a skill is a sub-strand).
 * Each question has a difficulty rating. The gap between them gives a predicted
 * chance of a correct answer, and we serve questions near a target success
 * rate that is hard enough to learn from and easy enough to stay motivated.
 */

export type DifficultyInput =
  | 1
  | 2
  | 3
  | 'BEGINNER'
  | 'EASY'
  | 'MEDIUM'
  | 'ADVANCED'
  | 'MASTERY'
  | undefined
  | null;

export const RATING = {
  DEFAULT: 1000,
  MIN: 400,
  MAX: 1600,
  /** Elo scale: a 400 point gap means roughly a 10:1 chance of success. */
  SCALE: 400
} as const;

/** Success rate we aim for: hard enough to learn from, easy enough to enjoy. */
export const TARGET_ZONE = { min: 0.7, max: 0.85 } as const;

/** Rating a learner must comfortably beat to count as secure in a skill. */
export const MASTERY_BAR_RATING = 1075;

/** Minimum answers in a skill before we show proximity to a parent. */
export const MIN_ATTEMPTS_FOR_PROXIMITY = 5;

const RECENT_WINDOW = 5;
const K_NEW_LEARNER = 40;
const K_ESTABLISHED = 24;
const NEW_LEARNER_ATTEMPTS = 10;
/** A correct answer that needed a hint still counts, just a little less. */
const HINTED_CORRECT_SCORE = 0.6;

export interface SkillRatingState {
  skillId: string;
  rating: number;
  attempts: number;
  /** Most recent outcomes, oldest first. A hinted correct answer counts as true. */
  recentOutcomes: boolean[];
  updatedAt: string;
}

export type LearnerState = 'STRUGGLING' | 'STEADY' | 'CRUISING';

export interface SupportPlan {
  state: LearnerState;
  /** Which way the next question should move relative to the current level. */
  difficultyBias: 'EASIER' | 'SAME' | 'HARDER';
  offerHint: boolean;
  showWorkedExample: boolean;
  /** Fewer answer choices on multiple choice questions. */
  reduceAnswerOptions: boolean;
  offerChallengeRound: boolean;
}

export type ProximityLabel = 'JUST_STARTING' | 'BUILDING' | 'CLOSE' | 'SECURE';

export interface MasteryProximity {
  skillId: string;
  /** 0-100: predicted chance of answering a mastery-level question correctly. */
  percent: number;
  label: ProximityLabel;
  attempts: number;
  /** False until the learner has answered enough questions for this to mean much. */
  enoughData: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Maps either the numeric (1-3) or named difficulty to a question rating. */
export function difficultyToRating(difficulty: DifficultyInput): number {
  switch (difficulty) {
    case 1:
      return 850;
    case 2:
      return 1000;
    case 3:
      return 1150;
    case 'BEGINNER':
      return 800;
    case 'EASY':
      return 900;
    case 'MEDIUM':
      return 1000;
    case 'ADVANCED':
      return 1150;
    case 'MASTERY':
      return 1300;
    default:
      return RATING.DEFAULT;
  }
}

/** Probability (0-1) that a learner at `learnerRating` answers a question at `questionRating`. */
export function predictSuccess(learnerRating: number, questionRating: number): number {
  return 1 / (1 + Math.pow(10, (questionRating - learnerRating) / RATING.SCALE));
}

export function createSkillRating(skillId: string, now: Date = new Date()): SkillRatingState {
  return {
    skillId,
    rating: RATING.DEFAULT,
    attempts: 0,
    recentOutcomes: [],
    updatedAt: now.toISOString()
  };
}

export interface SkillAttempt {
  questionRating: number;
  isCorrect: boolean;
  usedHint?: boolean;
  now?: Date;
}

/**
 * Returns a new state after one answer. Learners move quickly while we are
 * still learning about them, then more slowly once the rating has settled.
 */
export function updateSkillRating(state: SkillRatingState, attempt: SkillAttempt): SkillRatingState {
  const expected = predictSuccess(state.rating, attempt.questionRating);
  const actual = attempt.isCorrect ? (attempt.usedHint ? HINTED_CORRECT_SCORE : 1) : 0;
  const k = state.attempts < NEW_LEARNER_ATTEMPTS ? K_NEW_LEARNER : K_ESTABLISHED;
  const nextRating = clamp(
    Math.round(state.rating + k * (actual - expected)),
    RATING.MIN,
    RATING.MAX
  );

  return {
    skillId: state.skillId,
    rating: nextRating,
    attempts: state.attempts + 1,
    recentOutcomes: [...state.recentOutcomes, attempt.isCorrect].slice(-RECENT_WINDOW),
    updatedAt: (attempt.now ?? new Date()).toISOString()
  };
}

/**
 * Struggling: two or more misses in the last three answers.
 * Cruising: the last four answers all correct.
 */
export function detectLearnerState(recentOutcomes: readonly boolean[]): LearnerState {
  const lastThree = recentOutcomes.slice(-3);
  if (lastThree.length === 3 && lastThree.filter(ok => !ok).length >= 2) {
    return 'STRUGGLING';
  }
  const lastFour = recentOutcomes.slice(-4);
  if (lastFour.length === 4 && lastFour.every(Boolean)) {
    return 'CRUISING';
  }
  return 'STEADY';
}

/**
 * The success rate to aim the next question at. Struggling learners get
 * easier questions, cruising learners get harder ones. The rules of the game
 * never change; only the question does.
 */
export function targetSuccessFor(state: LearnerState): number {
  switch (state) {
    case 'STRUGGLING':
      return TARGET_ZONE.max;
    case 'CRUISING':
      return TARGET_ZONE.min;
    default:
      return (TARGET_ZONE.min + TARGET_ZONE.max) / 2;
  }
}

export function buildSupportPlan(state: LearnerState): SupportPlan {
  switch (state) {
    case 'STRUGGLING':
      return {
        state,
        difficultyBias: 'EASIER',
        offerHint: true,
        showWorkedExample: true,
        reduceAnswerOptions: true,
        offerChallengeRound: false
      };
    case 'CRUISING':
      return {
        state,
        difficultyBias: 'HARDER',
        offerHint: false,
        showWorkedExample: false,
        reduceAnswerOptions: false,
        offerChallengeRound: true
      };
    default:
      return {
        state,
        difficultyBias: 'SAME',
        offerHint: false,
        showWorkedExample: false,
        reduceAnswerOptions: false,
        offerChallengeRound: false
      };
  }
}

/** How far a question's predicted success is from where we want this learner. */
export function zoneDistance(
  learner: Pick<SkillRatingState, 'rating' | 'recentOutcomes'> | undefined,
  difficulty: DifficultyInput
): number {
  const rating = learner?.rating ?? RATING.DEFAULT;
  const state = detectLearnerState(learner?.recentOutcomes ?? []);
  const predicted = predictSuccess(rating, difficultyToRating(difficulty));
  return Math.abs(predicted - targetSuccessFor(state));
}

export interface PickOptions {
  count: number;
  recentlySeenIds?: readonly string[];
}

/**
 * Orders candidates by how close each is to the learner's target zone and
 * returns the best `count`. Recently seen questions are used only if there
 * are not enough fresh ones. Ties break on id so results are repeatable.
 */
export function pickNextQuestions<T extends { id: string; difficulty?: DifficultyInput }>(
  candidates: readonly T[],
  learner: Pick<SkillRatingState, 'rating' | 'recentOutcomes'> | undefined,
  options: PickOptions
): T[] {
  const seen = new Set(options.recentlySeenIds ?? []);
  const rank = (a: T, b: T) => {
    const diff = zoneDistance(learner, a.difficulty) - zoneDistance(learner, b.difficulty);
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  };
  const fresh = candidates.filter(q => !seen.has(q.id)).sort(rank);
  const reused = candidates.filter(q => seen.has(q.id)).sort(rank);
  return [...fresh, ...reused].slice(0, Math.max(0, options.count));
}

export function labelForPercent(percent: number): ProximityLabel {
  if (percent >= 80) return 'SECURE';
  if (percent >= 60) return 'CLOSE';
  if (percent >= 40) return 'BUILDING';
  return 'JUST_STARTING';
}

/** Parent-facing: how close a learner is to mastering a skill. */
export function masteryProximity(state: SkillRatingState): MasteryProximity {
  const percent = Math.round(predictSuccess(state.rating, MASTERY_BAR_RATING) * 100);
  const enoughData = state.attempts >= MIN_ATTEMPTS_FOR_PROXIMITY;
  return {
    skillId: state.skillId,
    percent,
    label: enoughData ? labelForPercent(percent) : 'JUST_STARTING',
    attempts: state.attempts,
    enoughData
  };
}

export interface ComebackBonus {
  xp: number;
  coins: number;
}

/**
 * Recognises a learner who was struggling and came back with a passing
 * session. Pays for effort and improvement only.
 */
export function calculateComebackBonus(params: {
  hadStrugglingSkill: boolean;
  isPassing: boolean;
}): ComebackBonus {
  if (params.hadStrugglingSkill && params.isPassing) {
    return { xp: 5, coins: 2 };
  }
  return { xp: 0, coins: 0 };
}
