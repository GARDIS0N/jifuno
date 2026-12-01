import { ContentReviewItem } from '../src/types/contentReview.js';
import { ContentReviewService, contentReviewService } from './contentReviewService.js';

export interface LearnerPublishedLessonQuestion {
  id: string;
  type: string;
  prompt: string;
  options: string[];
  difficulty: string;
}

export interface LearnerPublishedLesson {
  id: string;
  gradeId: string;
  learningArea: string;
  strand: string;
  subStrandId: string;
  subStrand: string;
  title: string;
  difficulty: string;
  learningObjectives: string[];
  outcomeMappings: Array<{ outcomeCode: string; summary: string }>;
  prerequisites: string[];
  kenyanContext?: string;
  explanation: string;
  workedExample?: {
    problem: string;
    steps: string[];
    answer: string;
  };
  workedExamples: Array<{
    problem: string;
    steps: string[];
    answer: string;
  }>;
  interactiveActivities: Array<{
    type: string;
    instructions: string;
    mobileFriendlyTip?: string;
  }>;
  /**
   * Learner-safe practice questions: `correctAnswer` and `explanation` are
   * intentionally stripped so learners cannot inspect answer keys before submitting.
   */
  practiceQuestions: LearnerPublishedLessonQuestion[];
  publishedVersionId: string;
  publishedVersion: number;
  publishedAt: string;
  isSupplementary: boolean;
  governanceOrigin: 'ADMIN_PUBLISHED_GOVERNED';
}

/**
 * Learner-facing published question DTO.
 * Answer keys (`correctOptionId`, `explanation`) are intentionally stripped
 * to prevent client-side answer inspection (matching /learning/adaptive-questions).
 */
export interface LearnerPublishedQuestion {
  id: string;
  gradeId: string;
  learningArea: string;
  strand: string;
  subStrandId: string;
  subStrand: string;
  topicId: string;
  difficulty: string;
  type: 'MULTIPLE_CHOICE';
  prompt: string;
  options: Array<{ id: string; text: string }>;
  publishedVersionId: string;
  publishedVersion: number;
  publishedAt: string;
  governanceOrigin: 'ADMIN_PUBLISHED_GOVERNED';
}

export interface PublishedAnswerEvaluation {
  questionId: string;
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
  difficulty: string;
}

export interface PublishedLessonGradingSummary {
  lessonId: string;
  correctCount: number;
  totalQuestions: number;
  scorePercentage: number;
  stars: number;
  xpEarned: number;
  questionResults: PublishedAnswerEvaluation[];
}

/**
 * Strict Published-Only Gate:
 * Returns true ONLY if the item is explicitly PUBLISHED with a valid version ID,
 * passing automated checks, and a recorded human admin reviewer.
 * DRAFT, PENDING_ADMIN_REVIEW, REVISION_REQUIRED, REJECTED, APPROVED (unpublished),
 * and ARCHIVED items ALWAYS return false.
 */
export function isStrictlyLearnerPublishable(item: ContentReviewItem): boolean {
  return (
    item.status === 'PUBLISHED' &&
    Boolean(item.publishedVersionId) &&
    item.publishedVersion !== null &&
    item.qualityChecks.checks_passed === true &&
    Boolean(item.provenance.reviewer)
  );
}

export function toLearnerLesson(item: ContentReviewItem): LearnerPublishedLesson {
  const objectives =
    item.content.learning_objectives && item.content.learning_objectives.length > 0
      ? item.content.learning_objectives
      : item.content.learningObjectives && item.content.learningObjectives.length > 0
        ? item.content.learningObjectives
        : item.content.learningObjective
          ? [item.content.learningObjective]
          : [];
  const workedExamples =
    item.content.workedExamples && item.content.workedExamples.length > 0
      ? item.content.workedExamples
      : item.content.worked_example
        ? [item.content.worked_example]
        : [];
  const practiceQuestions: LearnerPublishedLessonQuestion[] = (item.content.practiceQuestions || []).map(pq => ({
    id: pq.id,
    type: pq.type || 'MULTIPLE_CHOICE',
    prompt: pq.prompt,
    options: Array.isArray(pq.options) ? [...pq.options] : [],
    difficulty: pq.difficulty || 'CORE'
  }));

  return {
    id: item.id,
    gradeId: item.gradeId,
    learningArea: item.learningArea,
    strand: item.strand,
    subStrandId: item.topicId,
    subStrand: item.subStrand,
    title: item.content.title || item.topicTitle,
    difficulty: item.difficulty || 'CORE',
    learningObjectives: objectives,
    outcomeMappings: (item.content.outcomeMappings || []).map(om => ({
      outcomeCode: om.outcomeCode,
      summary: om.summary
    })),
    prerequisites: item.content.prerequisites || [],
    kenyanContext: item.content.kenyanContext,
    explanation: item.content.explanation || '',
    workedExample: workedExamples[0],
    workedExamples,
    interactiveActivities: item.content.interactiveActivities || [],
    practiceQuestions,
    publishedVersionId: item.publishedVersionId!,
    publishedVersion: item.publishedVersion!,
    publishedAt: item.publishedAt || item.updatedAt,
    isSupplementary: item.scopeStatus === 'UNVERIFIED',
    governanceOrigin: 'ADMIN_PUBLISHED_GOVERNED'
  };
}

export function toLearnerQuestion(item: ContentReviewItem): LearnerPublishedQuestion {
  const opts = item.content.options || {};
  const mappedOptions = Object.entries(opts).map(([key, text]) => ({
    id: `opt-${key.toLowerCase()}`,
    text
  }));

  return {
    id: item.id,
    gradeId: item.gradeId,
    learningArea: item.learningArea,
    strand: item.strand,
    subStrandId: item.topicId,
    subStrand: item.subStrand,
    topicId: item.topicId,
    difficulty: item.difficulty,
    type: 'MULTIPLE_CHOICE',
    prompt: item.content.prompt || '',
    options: mappedOptions,
    publishedVersionId: item.publishedVersionId!,
    publishedVersion: item.publishedVersion!,
    publishedAt: item.publishedAt || item.updatedAt,
    governanceOrigin: 'ADMIN_PUBLISHED_GOVERNED'
  };
}

function normalizeAnswer(val: unknown): string {
  return String(val ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

/**
 * Server-authoritative single-question answer validation for PUBLISHED lessons.
 * Never trusts client-supplied correct answers or flags.
 */
export function evaluatePublishedLessonAnswer(
  item: ContentReviewItem,
  questionId: string,
  selectedAnswer: unknown
): PublishedAnswerEvaluation | null {
  if (!isStrictlyLearnerPublishable(item) || item.itemType !== 'LESSON') {
    return null;
  }
  const pq = (item.content.practiceQuestions || []).find(q => q.id === questionId);
  if (!pq) return null;

  const isCorrect = normalizeAnswer(selectedAnswer) === normalizeAnswer(pq.correctAnswer);
  return {
    questionId: pq.id,
    isCorrect,
    correctAnswer: pq.correctAnswer,
    explanation: pq.explanation,
    difficulty: pq.difficulty || 'CORE'
  };
}

/**
 * Server-authoritative full lesson grading for PUBLISHED lessons.
 * Re-validates every question against the canonical server-side answer key.
 */
export function gradePublishedLessonSubmission(
  item: ContentReviewItem,
  answers: Array<{ questionId: string; selectedAnswer: unknown }>
): PublishedLessonGradingSummary | null {
  if (!isStrictlyLearnerPublishable(item) || item.itemType !== 'LESSON') {
    return null;
  }

  const answerMap = new Map<string, unknown>();
  for (const ans of answers || []) {
    if (ans && typeof ans.questionId === 'string') {
      answerMap.set(ans.questionId, ans.selectedAnswer);
    }
  }

  const questions = item.content.practiceQuestions || [];
  const questionResults: PublishedAnswerEvaluation[] = questions.map(pq => {
    const submitted = answerMap.get(pq.id);
    const isCorrect = submitted !== undefined && normalizeAnswer(submitted) === normalizeAnswer(pq.correctAnswer);
    return {
      questionId: pq.id,
      isCorrect,
      correctAnswer: pq.correctAnswer,
      explanation: pq.explanation,
      difficulty: pq.difficulty || 'CORE'
    };
  });

  const totalQuestions = questions.length;
  const correctCount = questionResults.filter(r => r.isCorrect).length;
  const scorePercentage =
    totalQuestions === 0 ? 100 : Math.round((correctCount / totalQuestions) * 100);
  const stars = scorePercentage >= 90 ? 3 : scorePercentage >= 60 ? 2 : scorePercentage > 0 ? 1 : 0;
  const xpEarned = 10 + correctCount * 10;

  return {
    lessonId: item.id,
    correctCount,
    totalQuestions,
    scorePercentage,
    stars,
    xpEarned,
    questionResults
  };
}

export class LearnerPublishedContentService {
  constructor(private readonly reviewService: ContentReviewService = contentReviewService) {}

  public getPublicationEpoch(): number {
    return this.reviewService.getPublicationEpoch();
  }

  public isGovernanceManagedId(id: string): boolean {
    return this.reviewService.getItemDetail(id) !== null;
  }

  public getPublishedRawItemById(id: string): ContentReviewItem | null {
    const detail = this.reviewService.getItemDetail(id);
    if (!detail || !isStrictlyLearnerPublishable(detail.item)) return null;
    return detail.item;
  }

  public listPublishedLessons(filters?: {
    gradeId?: string;
    learningArea?: string;
    subStrandId?: string;
  }): LearnerPublishedLesson[] {
    return this.reviewService
      .listItems({
        status: 'PUBLISHED',
        itemType: 'LESSON',
        gradeId: filters?.gradeId,
        learningArea: filters?.learningArea
      })
      .filter(isStrictlyLearnerPublishable)
      .filter(item => (!filters?.subStrandId ? true : item.topicId === filters.subStrandId || item.subStrand === filters.subStrandId))
      .map(toLearnerLesson);
  }

  public getPublishedLessonById(id: string): LearnerPublishedLesson | null {
    const detail = this.reviewService.getItemDetail(id);
    if (!detail || detail.item.itemType !== 'LESSON') return null;
    if (!isStrictlyLearnerPublishable(detail.item)) return null;
    return toLearnerLesson(detail.item);
  }

  public listPublishedQuestions(filters?: {
    gradeId?: string;
    learningArea?: string;
    subStrandId?: string;
  }): LearnerPublishedQuestion[] {
    return this.reviewService
      .listItems({
        status: 'PUBLISHED',
        itemType: 'QUESTION',
        gradeId: filters?.gradeId,
        learningArea: filters?.learningArea
      })
      .filter(isStrictlyLearnerPublishable)
      .filter(item => (!filters?.subStrandId ? true : item.topicId === filters.subStrandId || item.subStrand === filters.subStrandId))
      .map(toLearnerQuestion);
  }

  public getPublishedQuestionById(id: string): LearnerPublishedQuestion | null {
    const detail = this.reviewService.getItemDetail(id);
    if (!detail || detail.item.itemType !== 'QUESTION') return null;
    if (!isStrictlyLearnerPublishable(detail.item)) return null;
    return toLearnerQuestion(detail.item);
  }
}

export const learnerPublishedContentService = new LearnerPublishedContentService();
