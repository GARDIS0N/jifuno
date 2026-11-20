import { Question } from '../types/cbe.js';
import { GradeTheme, normalizeGrade } from './themeManager.js';

export interface LessonMachineState {
  grade: GradeTheme;
  queue: Question[];
  initialQuestionCount: number;
  retriedQuestionIds: string[];
  selectedAnswer: unknown;
  isAnswerSubmitted: boolean;
  isCurrentCorrect: boolean | null;
  correctCount: number;
  firstTryCorrectCount: number;
  wrongCount: number;
  buddyEnergy: number;
  maxBuddyEnergy: number;
  needsEnergyRefill: boolean;
  xpEarned: number;
  shilingiEarned: number;
  baseShilingiReward: number;
  isComplete: boolean;
  accuracyPercent: number;
  stars: 1 | 2 | 3;
}

export const DEFAULT_MAX_BUDDY_ENERGY = 5;
export const XP_PER_CORRECT_ANSWER = 10;
export const XP_PERFECT_LESSON_BONUS = 5;

/**
 * Returns the standard number of questions per lesson for a grade (Prompt 10).
 * Grade 3 -> 5, Grade 4 -> 6, Grade 5 -> 8, Grade 6 -> 10.
 */
export function getQuestionCountForGrade(grade: GradeTheme | string | null | undefined): number {
  const g = normalizeGrade(grade);
  switch (g) {
    case '3':
      return 5;
    case '4':
      return 6;
    case '5':
      return 8;
    case '6':
    default:
      return 10;
  }
}

export function createLessonState(
  questions: Question[],
  grade: GradeTheme | string | null | undefined,
  opts?: {
    initialEnergy?: number;
    maxQuestionsOverride?: number;
    baseShilingiReward?: number;
  }
): LessonMachineState {
  const normalizedGrade = normalizeGrade(grade);
  const limit =
    opts?.maxQuestionsOverride && opts.maxQuestionsOverride > 0
      ? opts.maxQuestionsOverride
      : getQuestionCountForGrade(normalizedGrade);

  const sliced = questions.slice(0, Math.max(1, limit));
  const initialEnergy = Math.max(0, Math.min(DEFAULT_MAX_BUDDY_ENERGY, opts?.initialEnergy ?? DEFAULT_MAX_BUDDY_ENERGY));

  return {
    grade: normalizedGrade,
    queue: sliced,
    initialQuestionCount: sliced.length,
    retriedQuestionIds: [],
    selectedAnswer: null,
    isAnswerSubmitted: false,
    isCurrentCorrect: null,
    correctCount: 0,
    firstTryCorrectCount: 0,
    wrongCount: 0,
    buddyEnergy: initialEnergy,
    maxBuddyEnergy: DEFAULT_MAX_BUDDY_ENERGY,
    needsEnergyRefill: initialEnergy === 0,
    xpEarned: 0,
    shilingiEarned: 0,
    baseShilingiReward: opts?.baseShilingiReward ?? 10,
    isComplete: sliced.length === 0,
    accuracyPercent: 100,
    stars: 3
  };
}

export function selectLessonAnswer(state: LessonMachineState, answer: unknown): LessonMachineState {
  if (state.isAnswerSubmitted || state.isComplete) {
    return state;
  }
  return {
    ...state,
    selectedAnswer: answer
  };
}

export function checkLessonAnswer(state: LessonMachineState, isCorrect: boolean): LessonMachineState {
  const currentQ = state.queue[0];
  if (!currentQ || state.isAnswerSubmitted || state.isComplete) {
    return state;
  }

  if (isCorrect) {
    const isFirstTry = !state.retriedQuestionIds.includes(currentQ.id);
    return {
      ...state,
      isAnswerSubmitted: true,
      isCurrentCorrect: true,
      correctCount: state.correctCount + 1,
      firstTryCorrectCount: isFirstTry ? state.firstTryCorrectCount + 1 : state.firstTryCorrectCount,
      xpEarned: state.xpEarned + XP_PER_CORRECT_ANSWER
    };
  }

  const nextEnergy = Math.max(0, state.buddyEnergy - 1);
  return {
    ...state,
    isAnswerSubmitted: true,
    isCurrentCorrect: false,
    wrongCount: state.wrongCount + 1,
    buddyEnergy: nextEnergy,
    needsEnergyRefill: nextEnergy === 0
  };
}

export function advanceLessonStep(state: LessonMachineState): LessonMachineState {
  const currentQ = state.queue[0];
  if (!currentQ || !state.isAnswerSubmitted || state.isComplete) {
    return state;
  }

  const remaining = state.queue.slice(1);
  let nextQueue = remaining;
  let nextRetriedIds = state.retriedQuestionIds;

  // Wrong answer returns AT MOST ONCE at the end of the lesson so every child finishes cleanly
  if (state.isCurrentCorrect === false && !state.retriedQuestionIds.includes(currentQ.id)) {
    nextQueue = [...remaining, currentQ];
    nextRetriedIds = [...state.retriedQuestionIds, currentQ.id];
  }

  if (nextQueue.length === 0) {
    const perfectBonus = state.wrongCount === 0 ? XP_PERFECT_LESSON_BONUS : 0;
    const accuracyPercent = Math.max(
      0,
      Math.min(100, Math.round((state.firstTryCorrectCount / Math.max(1, state.initialQuestionCount)) * 100))
    );
    const stars: 1 | 2 | 3 = accuracyPercent >= 90 ? 3 : accuracyPercent >= 65 ? 2 : 1;
    const shilingiEarned = state.baseShilingiReward + (state.wrongCount === 0 ? 2 : 0);

    return {
      ...state,
      queue: [],
      retriedQuestionIds: nextRetriedIds,
      selectedAnswer: null,
      isAnswerSubmitted: false,
      isCurrentCorrect: null,
      xpEarned: state.xpEarned + perfectBonus,
      shilingiEarned,
      accuracyPercent,
      stars,
      isComplete: true
    };
  }

  return {
    ...state,
    queue: nextQueue,
    retriedQuestionIds: nextRetriedIds,
    selectedAnswer: null,
    isAnswerSubmitted: false,
    isCurrentCorrect: null
  };
}

export function spendHintShilingi(balance: number, cost = 1): { allowed: boolean; nextBalance: number } {
  if (balance < cost) {
    return { allowed: false, nextBalance: balance };
  }
  return { allowed: true, nextBalance: balance - cost };
}

export function refillBuddyEnergy(state: LessonMachineState): LessonMachineState {
  return {
    ...state,
    buddyEnergy: state.maxBuddyEnergy,
    needsEnergyRefill: false
  };
}
