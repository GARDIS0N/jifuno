/**
 * Jifuno Learning Engine: Mastery, Spaced Repetition & Recommendation
 * 
 * Implements:
 * 1. recommendNextLesson: Based on Grade, CBC curriculum order, and completed lessons
 * 2. Spaced Repetition (+1, +3, +7 days interval calculation)
 * 3. Skill & Strand Mastery calculations
 */

import {
  ALL_CURRICULUM_GRADES,
  getCurriculumGrade,
  getAllGrades,
  getQuest,
  getSubStrand,
  CurriculumGrade,
  CurriculumSubject,
  CurriculumStrand,
  CurriculumSubStrand,
  CurriculumQuest,
  CurriculumQuestion
} from '../data/curriculum/index.js';
import type { MasteryStage, StrandMastery } from '../types/cbe.js';
import {
  detectLearnerState,
  predictSuccess,
  difficultyToRating,
  zoneDistance,
  RATING,
  TARGET_ZONE,
  type SkillRatingState
} from './adaptiveDifficulty.js';

export interface RecommendedLessonResult {
  questId: string;
  questTitle: { en: string; sw?: string };
  subjectId: string;
  subjectTitle: { en: string; sw: string };
  strandId: string;
  strandTitle: { en: string; sw?: string };
  subStrandId: string;
  reason: 'NEXT_IN_CURRICULUM_ORDER' | 'FIRST_IN_GRADE' | 'MASTERY_REINFORCEMENT' | 'PREREQUISITE_REINFORCEMENT' | 'DUE_FOR_REVIEW';
  characterName: string;
  characterAvatar: string;
  xpReward: number;
  coinReward: number;
}

export interface ReviewQueueItem {
  id?: string;
  learner_id: string;
  question_id: string;
  interval_days: number;
  next_review_at: string;
  times_reviewed: number;
  consecutive_correct: number;
  status: 'PENDING' | 'COMPLETED' | 'EXPIRED';
}

export interface MasteryAttemptInput {
  questionId: string;
  isCorrect: boolean;
  usedHint?: boolean;
  timeSpentSeconds?: number;
}

export interface ExplainableMasteryResult {
  masteryPercentage: number;
  masteryStage: MasteryStage;
  cbcStatus: StrandMastery['status'];
  totalAttempts: number;
  correctAttempts: number;
  uniqueQuestionsAttempted: number;
  uniqueQuestionsCorrect: number;
  attemptedQuestionIds: string[];
  correctQuestionIds: string[];
  recentAccuracy: number;
  hintUsageCount: number;
  explanation: string;
}

/**
 * Computes an explainable 5-stage mastery score that cannot be gamed by
 * answering the same 1-2 questions repeatedly.
 *
 * Stages:
 * - NOT_STARTED: 0 attempts
 * - LEARNING: <50% effective mastery or <2 unique questions attempted
 * - PRACTISING: 50-74% effective mastery
 * - NEARLY_MASTERED: 75-87% effective mastery, or >=88% raw accuracy without enough unique questions
 * - MASTERED: >=88% effective mastery across at least `minUniqueForMastery` distinct questions
 */
export function calculateExplainableMastery(params: {
  existing?: Partial<StrandMastery>;
  newAttempt?: MasteryAttemptInput;
  minUniqueForMastery?: number;
}): ExplainableMasteryResult {
  const minUnique = params.minUniqueForMastery ?? 3;
  const prev = params.existing || {};

  const attemptedSet = new Set<string>(prev.attemptedQuestionIds || []);
  const correctSet = new Set<string>(prev.correctQuestionIds || []);

  let totalAttempts = prev.totalAttempts ?? 0;
  let correctAttempts = prev.correctAttempts ?? 0;
  let hintUsageCount = prev.hintUsageCount ?? 0;

  if (params.newAttempt) {
    totalAttempts += 1;
    if (params.newAttempt.isCorrect) {
      correctAttempts += 1;
      correctSet.add(params.newAttempt.questionId);
    }
    if (params.newAttempt.questionId) {
      attemptedSet.add(params.newAttempt.questionId);
    }
    if (params.newAttempt.usedHint) {
      hintUsageCount += 1;
    }
  }

  const uniqueQuestionsAttempted = Math.max(
    attemptedSet.size,
    prev.uniqueQuestionsAttempted ?? (totalAttempts > 0 ? 1 : 0)
  );
  const uniqueQuestionsCorrect = Math.max(
    correctSet.size,
    prev.uniqueQuestionsCorrect ?? (correctAttempts > 0 ? 1 : 0)
  );

  if (totalAttempts === 0) {
    return {
      masteryPercentage: 0,
      masteryStage: 'NOT_STARTED',
      cbcStatus: 'NEEDS_PRACTICE',
      totalAttempts: 0,
      correctAttempts: 0,
      uniqueQuestionsAttempted: 0,
      uniqueQuestionsCorrect: 0,
      attemptedQuestionIds: [],
      correctQuestionIds: [],
      recentAccuracy: 0,
      hintUsageCount: 0,
      explanation: 'Not started yet. Complete your first practice quest to begin building mastery.'
    };
  }

  const rawAccuracy = Math.round((correctAttempts / totalAttempts) * 100);
  const prevRecent = prev.recentAccuracy ?? rawAccuracy;
  const recentAccuracy = params.newAttempt
    ? Math.round(prevRecent * 0.65 + (params.newAttempt.isCorrect ? 100 : 0) * 0.35)
    : prevRecent;

  // Diversity factor prevents 100% mastery from answering just 1 question repeatedly
  const diversityFactor = Math.min(1, uniqueQuestionsCorrect / Math.max(1, minUnique));
  // Gentle hint discount (max 10 percentage points) so unassisted mastery is rewarded fairly
  const hintRate = Math.min(1, hintUsageCount / Math.max(1, totalAttempts));
  const hintAdjustment = Math.round(hintRate * 10);

  const blendedAccuracy = Math.round(rawAccuracy * 0.6 + recentAccuracy * 0.4);
  // Cap effective mastery if learner hasn't demonstrated breadth across distinct questions
  const maxAllowedByDiversity = Math.round(55 + 45 * diversityFactor);
  const masteryPercentage = Math.max(
    0,
    Math.min(100, Math.min(blendedAccuracy - hintAdjustment, maxAllowedByDiversity))
  );

  let masteryStage: MasteryStage = 'LEARNING';
  if (masteryPercentage >= 88 && uniqueQuestionsCorrect >= minUnique) {
    masteryStage = 'MASTERED';
  } else if (masteryPercentage >= 75 || (rawAccuracy >= 85 && uniqueQuestionsCorrect >= 2)) {
    masteryStage = 'NEARLY_MASTERED';
  } else if (masteryPercentage >= 50 && uniqueQuestionsAttempted >= 2) {
    masteryStage = 'PRACTISING';
  } else {
    masteryStage = 'LEARNING';
  }

  let cbcStatus: StrandMastery['status'] = 'NEEDS_PRACTICE';
  if (masteryStage === 'MASTERED') {
    cbcStatus = 'EXCEEDING';
  } else if (masteryStage === 'NEARLY_MASTERED') {
    cbcStatus = 'PROFICIENT';
  } else if (masteryStage === 'PRACTISING') {
    cbcStatus = 'DEVELOPING';
  } else {
    cbcStatus = 'NEEDS_PRACTICE';
  }

  let explanation = '';
  if (masteryStage === 'MASTERED') {
    explanation = `Mastered (${masteryPercentage}%) across ${uniqueQuestionsCorrect} unique questions.`;
  } else if (masteryStage === 'NEARLY_MASTERED') {
    const remainingUnique = Math.max(0, minUnique - uniqueQuestionsCorrect);
    explanation =
      remainingUnique > 0
        ? `Strong accuracy (${rawAccuracy}%), needs ${remainingUnique} more distinct practice question(s) to verify full mastery.`
        : `Nearly mastered (${masteryPercentage}%). One more accurate session will reach full mastery.`;
  } else if (masteryStage === 'PRACTISING') {
    explanation = `Practising (${masteryPercentage}% across ${uniqueQuestionsAttempted} unique questions). Keep going to build consistency.`;
  } else {
    explanation = `Learning foundational concepts (${masteryPercentage}%). Use worked examples and hints whenever needed.`;
  }

  return {
    masteryPercentage,
    masteryStage,
    cbcStatus,
    totalAttempts,
    correctAttempts,
    uniqueQuestionsAttempted,
    uniqueQuestionsCorrect,
    attemptedQuestionIds: Array.from(attemptedSet),
    correctQuestionIds: Array.from(correctSet),
    recentAccuracy,
    hintUsageCount,
    explanation
  };
}

/**
 * Recommends the next lesson for a learner based on:
 * 1. Grade (Grade 3, 4, 5, or 6)
 * 2. Weak strands needing prerequisite reinforcement
 * 3. Authentic CBC curriculum sequence order (Strand -> SubStrand -> Quests)
 * 4. Completed lessons history
 */
export function recommendNextLesson(params: {
  gradeId?: string;
  completedLessonIds?: string[];
  preferredSubjectId?: string;
  strandMasteries?: Record<string, StrandMastery>;
}): RecommendedLessonResult {
  const gradeKey = params.gradeId || 'grade-4';
  const grade = getCurriculumGrade(gradeKey);
  if (!grade) {
    return {
      questId: '',
      questTitle: { en: 'Coming Soon', sw: 'Inakuja Hivi Karibuni' },
      subjectId: '',
      subjectTitle: { en: 'Curriculum Coming Soon', sw: 'Mtaala Unakuja' },
      strandId: '',
      strandTitle: { en: '', sw: '' },
      subStrandId: '',
      reason: 'NEXT_IN_CURRICULUM_ORDER',
      characterName: 'Rafiki',
      characterAvatar: 'owl',
      xpReward: 0,
      coinReward: 0
    };
  }
  const completed = new Set(params.completedLessonIds || []);

  const subjects = grade.subjects || [];

  // If a preferred subject is specified, inspect that subject first
  let orderedSubjects = [...subjects];
  if (params.preferredSubjectId) {
    const preferred = subjects.find(s => s.id === params.preferredSubjectId);
    if (preferred) {
      orderedSubjects = [preferred, ...subjects.filter(s => s.id !== params.preferredSubjectId)];
    }
  }

  // Check if any strand has low mastery (<50%) and an uncompleted or foundational quest
  if (params.strandMasteries) {
    for (const subject of orderedSubjects) {
      for (const strand of subject.strands || []) {
        const mastery = params.strandMasteries[strand.id];
        if (mastery && mastery.totalAttempts >= 2 && mastery.masteryPercentage < 50) {
          const firstSub = strand.subStrands?.[0];
          const remedialQuest = firstSub?.quests?.[0];
          if (remedialQuest) {
            return {
              questId: remedialQuest.id,
              questTitle: remedialQuest.title,
              subjectId: subject.id,
              subjectTitle: subject.title,
              strandId: strand.id,
              strandTitle: strand.title,
              subStrandId: firstSub.id,
              reason: 'PREREQUISITE_REINFORCEMENT',
              characterName: remedialQuest.characterName || 'Rafiki',
              characterAvatar: remedialQuest.characterAvatar || 'owl',
              xpReward: remedialQuest.xpReward || 25,
              coinReward: remedialQuest.coinReward || 10
            };
          }
        }
      }
    }
  }

  // Iterate in strict CBC curriculum sequence
  for (const subject of orderedSubjects) {
    for (const strand of subject.strands || []) {
      for (const subStrand of strand.subStrands || []) {
        for (const quest of subStrand.quests || []) {
          if (!completed.has(quest.id)) {
            return {
              questId: quest.id,
              questTitle: quest.title,
              subjectId: subject.id,
              subjectTitle: subject.title,
              strandId: strand.id,
              strandTitle: strand.title,
              subStrandId: subStrand.id,
              reason: 'NEXT_IN_CURRICULUM_ORDER',
              characterName: quest.characterName || 'Rafiki',
              characterAvatar: quest.characterAvatar || 'owl',
              xpReward: quest.xpReward || 25,
              coinReward: quest.coinReward || 10
            };
          }
        }
      }
    }
  }

  // If all completed, return first quest of first subject for review
  const firstSubj = subjects[0];
  const firstQuest = firstSubj?.strands[0]?.subStrands[0]?.quests[0];

  return {
    questId: firstQuest?.id || 'quest-g4-math-place-value',
    questTitle: firstQuest?.title || { en: 'Place Value Safari', sw: 'Thamani ya Nafasi' },
    subjectId: firstSubj?.id || 'g4-math',
    subjectTitle: firstSubj?.title || { en: 'Mathematics', sw: 'Hisabati' },
    strandId: firstSubj?.strands[0]?.id || 'strand-numbers',
    strandTitle: firstSubj?.strands[0]?.title || { en: 'Numbers & Operations' },
    subStrandId: firstSubj?.strands[0]?.subStrands[0]?.id || 'substrand-whole-numbers',
    reason: completed.size > 0 ? 'MASTERY_REINFORCEMENT' : 'FIRST_IN_GRADE',
    characterName: firstQuest?.characterName || 'Amina',
    characterAvatar: firstQuest?.characterAvatar || 'cheetah',
    xpReward: firstQuest?.xpReward || 25,
    coinReward: firstQuest?.coinReward || 10
  };
}

/**
 * Adaptive Question Selector
 * Balances:
 * 1. Current grade & learning objective (subject/strand/sub-strand)
 * 2. Prerequisite concepts when learner struggles (recentAccuracy < 50%)
 * 3. Questions previously answered wrong (missedQuestionIds)
 * 4. Questions due for spaced repetition review (dueReviewQuestionIds)
 * 5. Variety of question types
 * 6. Anti-repetition of recently seen questions (recentlySeenQuestionIds)
 */
export interface AdaptiveQuestionSelectionParams {
  gradeId: string;
  subjectId?: string;
  strandId?: string;
  subStrandId?: string;
  count?: number;
  recentAccuracy?: number; // 0 - 100
  missedQuestionIds?: string[];
  dueReviewQuestionIds?: string[];
  recentlySeenQuestionIds?: string[];
  /**
   * Per-skill ratings keyed by sub-strand id. When provided, questions are
   * chosen to land in the learner's target success zone (see
   * adaptiveDifficulty.ts) instead of using the coarse accuracy bands.
   */
  skillRatings?: Record<string, SkillRatingState>;
}

export interface AdaptiveSelectedQuestion {
  question: CurriculumQuestion;
  selectionReason:
    | 'DUE_REVIEW'
    | 'PREVIOUSLY_MISSED'
    | 'PREREQUISITE_SCAFFOLD'
    | 'OBJECTIVE_PRACTICE'
    | 'CHALLENGE_PROGRESSION';
}

export function selectAdaptiveQuestions(
  params: AdaptiveQuestionSelectionParams
): AdaptiveSelectedQuestion[] {
  const count = Math.max(1, Math.min(20, params.count ?? 5));
  const seedGrade =
    ALL_CURRICULUM_GRADES.find(g => g.id === params.gradeId) ||
    ALL_CURRICULUM_GRADES.find(g => g.id === 'grade-4') ||
    ALL_CURRICULUM_GRADES[0];
  const compGrade = getCurriculumGrade(params.gradeId) || seedGrade;
  const recentAccuracy = params.recentAccuracy ?? 65;
  const missedSet = new Set(params.missedQuestionIds || []);
  const dueSet = new Set(params.dueReviewQuestionIds || []);
  const recentSeenSet = new Set(params.recentlySeenQuestionIds || []);

  // Gather candidate pool from hydrated grade & comprehensive quests
  const allGradeQuestions: CurriculumQuestion[] = [];
  const objectiveQuestions: CurriculumQuestion[] = [];
  const prerequisiteQuestions: CurriculumQuestion[] = [];
  const seenPoolIds = new Set<string>();

  const collectFromGrade = (gradeObj: CurriculumGrade) => {
    for (const subj of gradeObj.subjects || []) {
      const subjMatch = !params.subjectId || subj.id === params.subjectId;
      for (const strand of subj.strands || []) {
        const strandMatch = !params.strandId || strand.id === params.strandId;
        for (const subStrand of strand.subStrands || []) {
          const subMatch = !params.subStrandId || subStrand.id === params.subStrandId;
          for (const rawQuest of subStrand.quests || []) {
            const quest = getQuest(rawQuest.id) || rawQuest;
            for (const q of quest.questions || []) {
              if (!seenPoolIds.has(q.id)) {
                seenPoolIds.add(q.id);
                allGradeQuestions.push(q);
              }
              if (subjMatch && strandMatch && subMatch) {
                objectiveQuestions.push(q);
              } else if (subjMatch && strandMatch && subStrand.order === 1) {
                prerequisiteQuestions.push(q);
              }
            }
          }
        }
      }
    }
  };

  if (seedGrade) collectFromGrade(seedGrade);
  if (compGrade && compGrade !== seedGrade) collectFromGrade(compGrade);

  const primaryPool = objectiveQuestions.length > 0 ? objectiveQuestions : allGradeQuestions;
  const selected: AdaptiveSelectedQuestion[] = [];
  const selectedIds = new Set<string>();
  const usedTypes = new Set<string>();

  const tryAdd = (
    q: CurriculumQuestion,
    reason: AdaptiveSelectedQuestion['selectionReason'],
    allowRecentSeen = false
  ): boolean => {
    if (selected.length >= count) return false;
    if (selectedIds.has(q.id)) return false;
    if (!allowRecentSeen && recentSeenSet.has(q.id) && reason === 'OBJECTIVE_PRACTICE') {
      return false;
    }
    selected.push({ question: q, selectionReason: reason });
    selectedIds.add(q.id);
    usedTypes.add(q.type);
    return true;
  };

  // 1. Due spaced-repetition review items first (up to 2)
  for (const q of allGradeQuestions) {
    if (dueSet.has(q.id)) {
      tryAdd(q, 'DUE_REVIEW', true);
      if (selected.filter(s => s.selectionReason === 'DUE_REVIEW').length >= 2) break;
    }
  }

  // 2. Previously missed questions (up to 2)
  for (const q of [...primaryPool, ...allGradeQuestions]) {
    if (missedSet.has(q.id)) {
      tryAdd(q, 'PREVIOUSLY_MISSED', true);
      if (selected.filter(s => s.selectionReason === 'PREVIOUSLY_MISSED').length >= 2) break;
    }
  }

  const skillRatings = params.skillRatings;
  const ratingFor = (q: CurriculumQuestion) => skillRatings?.[q.subStrandId];

  // 3. If learner is struggling, inject foundational/prerequisite difficulty-1 items.
  // With skill ratings, "struggling" means 2+ misses in the last 3 answers on a
  // skill in scope; otherwise we fall back to the older accuracy band (<50%).
  const isStruggling = skillRatings
    ? primaryPool.some(q => {
        const r = ratingFor(q);
        return r ? detectLearnerState(r.recentOutcomes) === 'STRUGGLING' : false;
      })
    : recentAccuracy < 50;
  if (isStruggling) {
    const scaffoldPool = [
      ...primaryPool.filter(q => q.difficulty === 1),
      ...prerequisiteQuestions.filter(q => q.difficulty === 1),
      ...primaryPool
    ];
    for (const q of scaffoldPool) {
      if (tryAdd(q, 'PREREQUISITE_SCAFFOLD')) {
        if (selected.filter(s => s.selectionReason === 'PREREQUISITE_SCAFFOLD').length >= 2) {
          break;
        }
      }
    }
  }

  // 4. Target difficulty based on learner accuracy
  const targetDifficulty: 1 | 2 | 3 =
    recentAccuracy >= 80 ? 3 : recentAccuracy >= 55 ? 2 : 1;

  // Order the pool. With skill ratings we aim each question at the learner's
  // target success zone; otherwise we use the older accuracy-band distance.
  const sortedPrimary = [...primaryPool].sort((a, b) => {
    if (skillRatings) {
      const diff = zoneDistance(ratingFor(a), a.difficulty) - zoneDistance(ratingFor(b), b.difficulty);
      return diff !== 0 ? diff : a.id.localeCompare(b.id);
    }
    const aDiffDist = Math.abs((a.difficulty || 1) - targetDifficulty);
    const bDiffDist = Math.abs((b.difficulty || 1) - targetDifficulty);
    return aDiffDist - bDiffDist;
  });

  // A question counts as a challenge when the learner is expected to find it
  // harder than the bottom of the target zone.
  const reasonFor = (q: CurriculumQuestion): AdaptiveSelectedQuestion['selectionReason'] => {
    if (skillRatings) {
      const learnerRating = ratingFor(q)?.rating ?? RATING.DEFAULT;
      const predicted = predictSuccess(learnerRating, difficultyToRating(q.difficulty));
      return predicted < TARGET_ZONE.min && q.difficulty >= 2
        ? 'CHALLENGE_PROGRESSION'
        : 'OBJECTIVE_PRACTICE';
    }
    return targetDifficulty === 3 && q.difficulty >= 2
      ? 'CHALLENGE_PROGRESSION'
      : 'OBJECTIVE_PRACTICE';
  };

  // Pass 1: unseen question types + not recently seen
  for (const q of sortedPrimary) {
    if (!usedTypes.has(q.type)) {
      tryAdd(q, reasonFor(q), false);
    }
  }

  // Pass 2: any type, not recently seen
  for (const q of sortedPrimary) {
    tryAdd(q, reasonFor(q), false);
  }

  // Pass 3: allow recently seen if pool is small so count is always satisfied
  for (const q of [...sortedPrimary, ...allGradeQuestions]) {
    tryAdd(q, 'OBJECTIVE_PRACTICE', true);
    if (selected.length >= count) break;
  }

  return selected;
}

/**
 * Mistake Recovery & Worked Example Builder
 * Triggered when a learner misses a question.
 * Returns:
 * - Child-friendly explanation (EN/SW)
 * - Step-by-step worked example from the sub-strand's teachCard or question scaffolding
 * - Simpler or related retry question from the same sub-strand (with answer key stripped)
 */
export interface MistakeRecoveryPackage {
  failedQuestionId: string;
  subStrandId: string;
  childFriendlyExplanation: { en: string; sw: string };
  socraticHint: { en: string; sw: string };
  workedExample: {
    heading: { en: string; sw: string };
    steps: { en: string; sw: string };
  };
  retryQuestion: Omit<
    CurriculumQuestion,
    'correctOptionId' | 'correctBoolean' | 'correctOrderIds' | 'fillBlankAnswers' | 'numericAnswer'
  > | null;
}

export function buildMistakeRecovery(params: {
  failedQuestion: CurriculumQuestion;
  subStrandId?: string;
}): MistakeRecoveryPackage {
  const { failedQuestion } = params;
  const subStrandId = params.subStrandId || failedQuestion.subStrandId;
  const subStrand = getSubStrand(subStrandId);

  let workedHeading = {
    en: 'Let us solve a similar example step by step',
    sw: 'Hebu tusuluhishe mfano unaofanana hatua kwa hatua'
  };
  let workedSteps = {
    en: `${failedQuestion.socraticHint?.en || 'Read the question carefully.'} -> ${failedQuestion.explanation?.en || ''}`.trim(),
    sw: `${failedQuestion.socraticHint?.sw || 'Soma swali kwa makini.'} -> ${failedQuestion.explanation?.sw || failedQuestion.explanation?.en || ''}`.trim()
  };

  let retryCandidate: CurriculumQuestion | null = null;

  const inspectSubStrandQuests = (quests: CurriculumQuest[]) => {
    for (const rawQuest of quests || []) {
      const quest = getQuest(rawQuest.id) || rawQuest;
      if (quest.teachCards && quest.teachCards.length > 0) {
        const card = quest.teachCards[0];
        workedHeading = card.heading;
        workedSteps = card.workedExample;
      }
      for (const q of quest.questions || []) {
        if (q.id !== failedQuestion.id) {
          if (
            !retryCandidate ||
            (q.difficulty || 1) < (retryCandidate.difficulty || 2)
          ) {
            retryCandidate = q;
          }
        }
      }
    }
  };

  if (subStrand) {
    inspectSubStrandQuests(subStrand.quests || []);
  }

  if (!retryCandidate) {
    for (const g of ALL_CURRICULUM_GRADES) {
      for (const s of g.subjects || []) {
        for (const st of s.strands || []) {
          for (const ss of st.subStrands || []) {
            if (ss.id === subStrandId) {
              inspectSubStrandQuests(ss.quests || []);
            }
          }
        }
      }
    }
  }

  let safeRetry: MistakeRecoveryPackage['retryQuestion'] = null;
  if (retryCandidate) {
    const {
      correctOptionId: _co,
      correctBoolean: _cb,
      correctOrderIds: _cor,
      fillBlankAnswers: _fb,
      numericAnswer: _na,
      ...rest
    } = retryCandidate as CurriculumQuestion;
    safeRetry = rest;
  }

  return {
    failedQuestionId: failedQuestion.id,
    subStrandId,
    childFriendlyExplanation: {
      en: failedQuestion.explanation?.en || 'Good try! Every mistake helps your brain grow stronger.',
      sw: failedQuestion.explanation?.sw || failedQuestion.explanation?.en || 'Jaribio zuri! Kila kosa linasaidia ubongo wako kukua.'
    },
    socraticHint: {
      en: failedQuestion.socraticHint?.en || 'Look closely at the clues in the question.',
      sw: failedQuestion.socraticHint?.sw || failedQuestion.socraticHint?.en || 'Angalia kwa makini vidokezo vilivyo kwenye swali.'
    },
    workedExample: {
      heading: workedHeading,
      steps: workedSteps
    },
    retryQuestion: safeRetry
  };
}

/**
 * Evaluates a short 5-8 question diagnostic baseline check.
 * Explicitly labels results as ESTIMATED_BASELINE (never verified mastery).
 */
export interface DiagnosticBaselineEvaluation {
  gradeId: string;
  subjectId: string;
  totalQuestions: number;
  correctCount: number;
  accuracyPercentage: number;
  recommendedStartingDifficulty: 1 | 2 | 3;
  classification: 'ESTIMATED_BASELINE';
  isVerifiedMastery: false;
  summaryLabel: string;
}

export function evaluateDiagnosticBaseline(params: {
  gradeId: string;
  subjectId: string;
  attempts: { questionId: string; isCorrect: boolean }[];
}): DiagnosticBaselineEvaluation {
  const totalQuestions = params.attempts.length;
  const correctCount = params.attempts.filter(a => a.isCorrect).length;
  const accuracyPercentage =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const recommendedStartingDifficulty: 1 | 2 | 3 =
    accuracyPercentage >= 80 ? 3 : accuracyPercentage >= 50 ? 2 : 1;

  return {
    gradeId: params.gradeId,
    subjectId: params.subjectId,
    totalQuestions,
    correctCount,
    accuracyPercentage,
    recommendedStartingDifficulty,
    classification: 'ESTIMATED_BASELINE',
    isVerifiedMastery: false,
    summaryLabel: `Estimated baseline (${accuracyPercentage}% on ${totalQuestions} placement questions — not yet verified curriculum mastery)`
  };
}

/**
 * Generates an honest curriculum coverage and KICD verification report across Grades 3-6.
 */
export interface CurriculumCoverageReport {
  generatedAt: string;
  totalGrades: number;
  totalSubjects: number;
  totalStrands: number;
  totalSubStrands: number;
  totalQuests: number;
  totalQuestions: number;
  officialKicdQuests: number;
  pendingKicdVerificationQuests: number;
  questionTypesCount: Record<string, number>;
  gradeBreakdown: {
    gradeId: string;
    gradeTitle: string;
    subjectCount: number;
    strandCount: number;
    subStrandCount: number;
    questCount: number;
    questionCount: number;
    subjects: {
      subjectId: string;
      titleEn: string;
      titleSw: string;
      isOptional: boolean;
      strandCount: number;
      subStrandCount: number;
      questCount: number;
      questionCount: number;
      sourceStatus: string;
    }[];
  }[];
}

export function generateCurriculumCoverageReport(): CurriculumCoverageReport {
  const grades = getAllGrades();
  let totalSubjects = 0;
  let totalStrands = 0;
  let totalSubStrands = 0;
  let totalQuests = 0;
  let totalQuestions = 0;
  let officialKicdQuests = 0;
  let pendingKicdVerificationQuests = 0;
  const questionTypesCount: Record<string, number> = {};
  const countedQuestionIds = new Set<string>();

  const gradeBreakdown = grades.map(grade => {
    let gStrands = 0;
    let gSubStrands = 0;
    let gQuests = 0;
    let gQuestions = 0;
    const seedGrade = ALL_CURRICULUM_GRADES.find(g => g.id === grade.id);

    const subjects = (grade.subjects || []).map(subj => {
      let sStrands = 0;
      let sSubStrands = 0;
      let sQuests = 0;
      let sQuestions = 0;
      const seedSubj = seedGrade?.subjects.find(
        s => s.id === subj.id || s.code === subj.code
      );

      for (const strand of subj.strands || []) {
        sStrands += 1;
        for (const sub of strand.subStrands || []) {
          sSubStrands += 1;
          for (const rawQuest of sub.quests || []) {
            const quest = getQuest(rawQuest.id) || rawQuest;
            sQuests += 1;
            if (quest.sourceStatus === 'OFFICIAL_KICD') {
              officialKicdQuests += 1;
            } else {
              pendingKicdVerificationQuests += 1;
            }
            for (const q of quest.questions || []) {
              if (!countedQuestionIds.has(q.id)) {
                countedQuestionIds.add(q.id);
                sQuestions += 1;
                questionTypesCount[q.type] = (questionTypesCount[q.type] || 0) + 1;
              }
            }
          }
        }
      }

      // Also include any questions in seedSubj not already counted via quest ID match
      for (const st of seedSubj?.strands || []) {
        for (const ss of st.subStrands || []) {
          for (const qst of ss.quests || []) {
            for (const q of qst.questions || []) {
              if (!countedQuestionIds.has(q.id)) {
                countedQuestionIds.add(q.id);
                sQuestions += 1;
                questionTypesCount[q.type] = (questionTypesCount[q.type] || 0) + 1;
              }
            }
          }
        }
      }

      gStrands += sStrands;
      gSubStrands += sSubStrands;
      gQuests += sQuests;
      gQuestions += sQuestions;

      return {
        subjectId: subj.id,
        titleEn: subj.title.en,
        titleSw: subj.title.sw,
        isOptional: Boolean(subj.isOptional),
        strandCount: sStrands,
        subStrandCount: sSubStrands,
        questCount: sQuests,
        questionCount: sQuestions,
        sourceStatus: subj.sourceStatus
      };
    });

    totalSubjects += subjects.length;
    totalStrands += gStrands;
    totalSubStrands += gSubStrands;
    totalQuests += gQuests;
    totalQuestions += gQuestions;

    return {
      gradeId: grade.id,
      gradeTitle: grade.name.en,
      subjectCount: subjects.length,
      strandCount: gStrands,
      subStrandCount: gSubStrands,
      questCount: gQuests,
      questionCount: gQuestions,
      subjects
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    totalGrades: grades.length,
    totalSubjects,
    totalStrands,
    totalSubStrands,
    totalQuests,
    totalQuestions,
    officialKicdQuests,
    pendingKicdVerificationQuests,
    questionTypesCount,
    gradeBreakdown
  };
}

/**
 * Calculates the next spaced repetition interval for wrong answers.
 * Progression: 1 day -> 3 days -> 7 days -> Completed.
 * If answer is incorrect, interval resets to 1 day.
 */
export function calculateNextReviewInterval(currentInterval: number, isCorrect: boolean): {
  intervalDays: number;
  status: 'PENDING' | 'COMPLETED';
  nextReviewAt: string;
} {
  const now = new Date();

  if (!isCorrect) {
    const nextDate = new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000);
    return {
      intervalDays: 1,
      status: 'PENDING',
      nextReviewAt: nextDate.toISOString()
    };
  }

  let nextInterval = 3;
  let status: 'PENDING' | 'COMPLETED' = 'PENDING';

  if (currentInterval === 1) {
    nextInterval = 3;
  } else if (currentInterval === 3) {
    nextInterval = 7;
  } else {
    nextInterval = 7;
    status = 'COMPLETED';
  }

  const daysToAdd = status === 'COMPLETED' ? 30 : nextInterval;
  const nextDate = new Date(now.getTime() + daysToAdd * 24 * 60 * 60 * 1000);

  return {
    intervalDays: nextInterval,
    status,
    nextReviewAt: nextDate.toISOString()
  };
}

/**
 * Filters review items that are currently due for review
 */
export function getDueReviewItems<T extends { next_review_at: string; status?: string }>(
  items: T[],
  referenceTime = new Date()
): T[] {
  const refMs = referenceTime.getTime();
  return items.filter(item => {
    if (item.status && item.status !== 'PENDING') return false;
    const dueMs = new Date(item.next_review_at).getTime();
    return dueMs <= refMs;
  });
}

