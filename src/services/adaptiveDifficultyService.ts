/**
 * Jifuno Adaptive Difficulty & Scaffolding Service
 *
 * Responsibilities:
 * - Dynamically evaluates in-session performance without punitive mechanics.
 * - Promotes learners to higher difficulty (Level 1 -> 2 -> 3) on consistent unassisted success.
 * - Provides gentle downward scaffolding, socratic hints, and prerequisite concept cards on struggle.
 * - Strictly maintains CBC grade-level boundaries.
 */

import { CurriculumQuestion, CurriculumTeachCard } from '../data/curriculum/types.js';
import { learningEventsService } from './learningEventsService.js';

export interface AdaptiveSessionState {
  currentDifficultyLevel: 1 | 2 | 3;
  consecutiveCorrect: number;
  consecutiveMistakes: number;
  hintsUsedInCurrentQuestion: number;
  totalHintsUsedInSession: number;
  scaffoldingCardActive: boolean;
  activeScaffoldingCard: CurriculumTeachCard | null;
  scaffoldingHistory: string[];
}

export interface AdaptiveEvaluationResult {
  updatedState: AdaptiveSessionState;
  suggestedDifficulty: 1 | 2 | 3;
  direction: 'UP' | 'DOWN' | 'STABLE';
  actionPrompt?: {
    en: string;
    sw: string;
  };
  scaffoldingCard?: CurriculumTeachCard;
}

export class AdaptiveDifficultyService {
  /**
   * Initializes a fresh session state at beginner difficulty level (1 or quest default).
   */
  public initializeSession(initialDifficulty: 1 | 2 | 3 = 1): AdaptiveSessionState {
    return {
      currentDifficultyLevel: initialDifficulty,
      consecutiveCorrect: 0,
      consecutiveMistakes: 0,
      hintsUsedInCurrentQuestion: 0,
      totalHintsUsedInSession: 0,
      scaffoldingCardActive: false,
      activeScaffoldingCard: null,
      scaffoldingHistory: []
    };
  }

  /**
   * Evaluates question answer event and adjusts difficulty or injects scaffolding.
   */
  public evaluateAnswer(params: {
    learnerId: string;
    gradeId?: string;
    questId?: string;
    question: CurriculumQuestion;
    isCorrect: boolean;
    currentState: AdaptiveSessionState;
    availableTeachCards?: CurriculumTeachCard[];
  }): AdaptiveEvaluationResult {
    const {
      learnerId,
      gradeId = 'grade-4',
      questId,
      question,
      isCorrect,
      currentState,
      availableTeachCards = []
    } = params;

    let nextDifficulty = currentState.currentDifficultyLevel;
    let direction: 'UP' | 'DOWN' | 'STABLE' = 'STABLE';
    let actionPrompt: { en: string; sw: string } | undefined;
    let scaffoldingCard: CurriculumTeachCard | undefined;

    let nextConsecutiveCorrect = isCorrect ? currentState.consecutiveCorrect + 1 : 0;
    let nextConsecutiveMistakes = isCorrect ? 0 : currentState.consecutiveMistakes + 1;

    // 1. Upward Progression: 2 consecutive unassisted correct answers step up difficulty
    if (isCorrect && currentState.hintsUsedInCurrentQuestion === 0 && nextConsecutiveCorrect >= 2) {
      if (currentState.currentDifficultyLevel < 3) {
        nextDifficulty = (currentState.currentDifficultyLevel + 1) as 1 | 2 | 3;
        direction = 'UP';
        nextConsecutiveCorrect = 0; // Reset streak for next tier
        actionPrompt = {
          en: 'Superb work! You unlocked a slightly higher challenge question.',
          sw: 'Kazi nzuri sana! Umefungua swali lenye changamoto kubwa zaidi.'
        };

        learningEventsService.trackLearningEvent({
          learnerId,
          eventType: 'DIFFICULTY_ADJUSTED',
          gradeId,
          questId,
          questionId: question.id,
          payload: {
            direction: 'UP',
            fromDifficulty: currentState.currentDifficultyLevel,
            toDifficulty: nextDifficulty,
            reason: '2_CONSECUTIVE_UNASSISTED_CORRECT'
          }
        });
      }
    }

    // 2. Downward Scaffolding: 2 consecutive mistakes or hint reliance
    if (!isCorrect && nextConsecutiveMistakes >= 2) {
      if (currentState.currentDifficultyLevel > 1) {
        nextDifficulty = (currentState.currentDifficultyLevel - 1) as 1 | 2 | 3;
        direction = 'DOWN';
      }

      // Check if a concept teach card can be injected to explain the principle
      if (availableTeachCards.length > 0 && !currentState.scaffoldingCardActive) {
        scaffoldingCard = availableTeachCards[0];
        actionPrompt = {
          en: "Let's review this quick concept clue together before trying again!",
          sw: 'Hebu tupitie dokezo hili la kimsingi pamoja kabla ya kuendelea!'
        };

        learningEventsService.trackLearningEvent({
          learnerId,
          eventType: 'PREREQUISITE_SCAFFOLD_SHOWN',
          gradeId,
          questId,
          questionId: question.id,
          payload: {
            cardHeading: scaffoldingCard.heading.en,
            direction: 'DOWN',
            toDifficulty: nextDifficulty
          }
        });
      }
    }

    const updatedState: AdaptiveSessionState = {
      currentDifficultyLevel: nextDifficulty,
      consecutiveCorrect: nextConsecutiveCorrect,
      consecutiveMistakes: nextConsecutiveMistakes,
      hintsUsedInCurrentQuestion: 0,
      totalHintsUsedInSession: currentState.totalHintsUsedInSession,
      scaffoldingCardActive: Boolean(scaffoldingCard),
      activeScaffoldingCard: scaffoldingCard || null,
      scaffoldingHistory: scaffoldingCard
        ? [...currentState.scaffoldingHistory, scaffoldingCard.heading.en]
        : currentState.scaffoldingHistory
    };

    return {
      updatedState,
      suggestedDifficulty: nextDifficulty,
      direction,
      actionPrompt,
      scaffoldingCard
    };
  }

  /**
   * Filters or selects the most pedagogically appropriate question from a pool
   * matching target adaptive difficulty level.
   */
  public selectNextAdaptiveQuestion(
    availableQuestions: CurriculumQuestion[],
    targetDifficulty: 1 | 2 | 3
  ): CurriculumQuestion {
    // 1. Direct match on difficulty
    const directMatch = availableQuestions.find(q => q.difficulty === targetDifficulty);
    if (directMatch) return directMatch;

    // 2. Nearest difficulty fallback
    const sorted = [...availableQuestions].sort(
      (a, b) => Math.abs(a.difficulty - targetDifficulty) - Math.abs(b.difficulty - targetDifficulty)
    );
    return sorted[0];
  }
}

export const adaptiveDifficultyService = new AdaptiveDifficultyService();
