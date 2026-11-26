import { ContentReviewItem } from '../src/types/contentReview.js';
import { ContentReviewService, contentReviewService } from './contentReviewService.js';

export interface LearnerPublishedLesson {
  id: string;
  gradeId: string;
  learningArea: string;
  strand: string;
  subStrandId: string;
  subStrand: string;
  title: string;
  learningObjectives: string[];
  explanation: string;
  workedExample?: {
    problem: string;
    steps: string[];
    answer: string;
  };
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

function toLearnerLesson(item: ContentReviewItem): LearnerPublishedLesson {
  return {
    id: item.id,
    gradeId: item.gradeId,
    learningArea: item.learningArea,
    strand: item.strand,
    subStrandId: item.topicId,
    subStrand: item.subStrand,
    title: item.content.title || item.topicTitle,
    learningObjectives: item.content.learning_objectives || [],
    explanation: item.content.explanation || '',
    workedExample: item.content.worked_example,
    publishedVersionId: item.publishedVersionId!,
    publishedVersion: item.publishedVersion!,
    publishedAt: item.publishedAt || item.updatedAt,
    isSupplementary: item.scopeStatus === 'UNVERIFIED',
    governanceOrigin: 'ADMIN_PUBLISHED_GOVERNED'
  };
}

function toLearnerQuestion(item: ContentReviewItem): LearnerPublishedQuestion {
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

export class LearnerPublishedContentService {
  constructor(private readonly reviewService: ContentReviewService = contentReviewService) {}

  public getPublicationEpoch(): number {
    return this.reviewService.getPublicationEpoch();
  }

  public isGovernanceManagedId(id: string): boolean {
    return this.reviewService.getItemDetail(id) !== null;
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
