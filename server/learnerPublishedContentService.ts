import { ContentReviewItem } from '../src/types/contentReview.js';
import { ContentReviewService, contentReviewService } from './contentReviewService.js';

export interface LearnerPublishedLessonQuestion {
  id: string;
  type: string;
  prompt: string;
  options: string[];
  difficulty: string;
  inputMode: 'OPTIONS' | 'TEXT' | 'MATCHING';
  matchingItems?: {
    left: Array<{ id: string; text: string }>;
    right: Array<{ id: string; text: string }>;
  };
}

export interface LearnerPublishedLesson {
  id: string;
  gradeId: string;
  learningArea: string;
  strand: string;
  subStrandId: string;
  subStrand: string;
  title: string;
  introduction?: string;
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
  keyTakeaways?: string[];
  estimatedDurationMinutes?: number;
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
  lessonId?: string;
  gradeId: string;
  learningArea: string;
  strand: string;
  subStrandId: string;
  subStrand: string;
  topicId: string;
  difficulty: string;
  type: string;
  prompt: string;
  options: Array<{ id: string; text: string }>;
  inputMode?: 'OPTIONS' | 'TEXT' | 'MATCHING';
  matchingItems?: {
    left: Array<{ id: string; text: string }>;
    right: Array<{ id: string; text: string }>;
  };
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

export interface ParsedMatchingPair {
  leftId: string;
  leftText: string;
  rightId: string;
  rightText: string;
}

/**
 * Parses expansion MATCHING answer strings like "A -> B; C -> D; E -> F"
 * into structured pairs so the learner UI can render interactive matching
 * without exposing the correct mapping in the learner payload.
 */
export function parseMatchingPairsFromAnswer(raw: string): ParsedMatchingPair[] {
  if (!raw || typeof raw !== 'string') return [];
  const segments = raw
    .split(/[;\n]+/)
    .map(s => s.trim())
    .filter(Boolean);
  const pairs: ParsedMatchingPair[] = [];
  for (let i = 0; i < segments.length; i++) {
    const parts = segments[i].split(/\s*(?:->|→|=>)\s*/);
    if (parts.length >= 2) {
      const leftText = parts[0].trim();
      const rightText = parts.slice(1).join(' -> ').trim();
      if (leftText && rightText) {
        pairs.push({
          leftId: `left-${i + 1}`,
          leftText,
          rightId: `right-${i + 1}`,
          rightText
        });
      }
    }
  }
  return pairs;
}

function buildLearnerMatchingItems(
  pairs: ParsedMatchingPair[]
): { left: Array<{ id: string; text: string }>; right: Array<{ id: string; text: string }> } | undefined {
  if (pairs.length === 0) return undefined;
  const left = pairs.map(p => ({ id: p.leftId, text: p.leftText }));
  // Deterministically rotate right items by 1 so left[i] never trivially aligns with right[i]
  const rotated = pairs.length > 1 ? [...pairs.slice(1), pairs[0]] : [...pairs];
  const right = rotated.map(p => ({ id: p.rightId, text: p.rightText }));
  return { left, right };
}

function toLearnerEmbeddedLessonQuestion(pq: {
  id: string;
  type?: string;
  prompt: string;
  options?: string[];
  difficulty?: string;
  correctAnswer?: string;
}): LearnerPublishedLessonQuestion {
  const qType = pq.type || 'MULTIPLE_CHOICE';
  const options = Array.isArray(pq.options) ? [...pq.options] : [];
  if (qType === 'MATCHING') {
    const pairs = parseMatchingPairsFromAnswer(pq.correctAnswer || '');
    const matchingItems = buildLearnerMatchingItems(pairs);
    return {
      id: pq.id,
      type: qType,
      prompt: pq.prompt,
      options: [],
      difficulty: pq.difficulty || 'CORE',
      inputMode: matchingItems ? 'MATCHING' : 'TEXT',
      ...(matchingItems ? { matchingItems } : {})
    };
  }
  return {
    id: pq.id,
    type: qType,
    prompt: pq.prompt,
    options,
    difficulty: pq.difficulty || 'CORE',
    inputMode: options.length > 0 ? 'OPTIONS' : 'TEXT'
  };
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
  const practiceQuestions: LearnerPublishedLessonQuestion[] = (item.content.practiceQuestions || []).map(
    toLearnerEmbeddedLessonQuestion
  );

  return {
    id: item.id,
    gradeId: item.gradeId,
    learningArea: item.learningArea,
    strand: item.strand,
    subStrandId: item.topicId,
    subStrand: item.subStrand,
    title: item.content.title || item.topicTitle,
    ...(item.content.introduction ? { introduction: item.content.introduction } : {}),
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
    ...(item.content.keyTakeaways ? { keyTakeaways: item.content.keyTakeaways } : {}),
    ...(item.content.estimatedDurationMinutes
      ? { estimatedDurationMinutes: item.content.estimatedDurationMinutes }
      : {}),
    interactiveActivities: item.content.interactiveActivities || [],
    practiceQuestions,
    publishedVersionId: item.publishedVersionId!,
    publishedVersion: item.publishedVersion!,
    publishedAt: item.publishedAt || item.updatedAt,
    isSupplementary: item.scopeStatus === 'UNVERIFIED',
    governanceOrigin: 'ADMIN_PUBLISHED_GOVERNED'
  };
}

/**
 * Extracts learner-safe published questions embedded inside a PUBLISHED LESSON item.
 * Strips correctAnswer and explanation completely.
 */
export function toLearnerEmbeddedQuestions(item: ContentReviewItem): LearnerPublishedQuestion[] {
  if (item.itemType !== 'LESSON' || !Array.isArray(item.content.practiceQuestions)) return [];
  return item.content.practiceQuestions.map(pq => {
    const mapped = toLearnerEmbeddedLessonQuestion(pq);
    return {
      id: mapped.id,
      lessonId: item.id,
      gradeId: item.gradeId,
      learningArea: item.learningArea,
      strand: item.strand,
      subStrandId: item.topicId,
      subStrand: item.subStrand,
      topicId: item.topicId,
      difficulty: mapped.difficulty,
      type: mapped.type,
      prompt: mapped.prompt,
      options: mapped.options.map((text, idx) => ({ id: `opt-${idx}`, text })),
      inputMode: mapped.inputMode,
      ...(mapped.matchingItems ? { matchingItems: mapped.matchingItems } : {}),
      publishedVersionId: item.publishedVersionId!,
      publishedVersion: item.publishedVersion!,
      publishedAt: item.publishedAt || item.updatedAt,
      governanceOrigin: 'ADMIN_PUBLISHED_GOVERNED'
    };
  });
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

export function normalizeNumericFriendly(val: unknown): string {
  // Tolerates case, extra spaces, and thousands separators (commas or spaces: "1,500", "1, 500", "1 500" -> "1500")
  // while preserving non-numeric words, units, and comma-separated lists like "2, 3, 4".
  const base = normalizeAnswer(val)
    // Collapse space after comma inside a thousands-grouped number, e.g. "1, 500" -> "1,500"
    .replace(/(\d),\s+(?=\d{3}(?:[,\s.]|\b|$))/g, '$1,');
  return base
    // Strip comma thousands separators: "1,500" / "1,000,000" -> "1500" / "1000000"
    .replace(/\b\d{1,3}(?:,\d{3})+\b/g, (m) => m.replace(/,/g, ''))
    // Strip space thousands separators: "1 500" / "1 000 000" -> "1500" / "1000000"
    .replace(/\b\d{1,3}(?: \d{3})+\b/g, (m) => m.replace(/ /g, ''));
}

function extractNumericWithDecorativeUnit(norm: string): { num: number; unit: string } | null {
  // 1. Bare number (e.g. "48", "1500", "10.75")
  const bare = norm.match(/^([+-]?\d+(?:\.\d+)?)$/);
  if (bare) {
    return { num: Number(bare[1]), unit: '' };
  }
  // 2. Leading Kenyan currency prefix + number (e.g. "kes 48", "ksh. 1500", "sh 48")
  const curPrefix = norm.match(/^(?:kes|ksh\.?|kshs\.?|sh\.?|shs\.?)\s*([+-]?\d+(?:\.\d+)?)$/);
  if (curPrefix) {
    return { num: Number(curPrefix[1]), unit: 'CURRENCY' };
  }
  // 3. Number + trailing decorative unit/noun (e.g. "48 trees", "48 shillings", "28 desks", "12 mangoes")
  const trailing = norm.match(/^([+-]?\d+(?:\.\d+)?)\s*([a-z°%²³]+(?:\s+[a-z]+)?)$/);
  if (trailing) {
    const rawUnit = trailing[2].trim();
    const canonicalUnit = /^(?:kes|ksh\.?|kshs\.?|sh\.?|shs\.?|shillings?|kenya shillings?)$/.test(rawUnit)
      ? 'CURRENCY'
      : rawUnit;
    return { num: Number(trailing[1]), unit: canonicalUnit };
  }
  return null;
}

export function isShortAnswerUnitTolerantMatch(submitted: unknown, canonicalCorrect: string): boolean {
  const subNorm = normalizeNumericFriendly(submitted);
  const canNorm = normalizeNumericFriendly(canonicalCorrect);
  if (subNorm === canNorm) return true;

  const subParsed = extractNumericWithDecorativeUnit(subNorm);
  const canParsed = extractNumericWithDecorativeUnit(canNorm);
  if (!subParsed || !canParsed) return false;
  if (!Number.isFinite(subParsed.num) || !Number.isFinite(canParsed.num)) return false;
  if (subParsed.num !== canParsed.num) return false;

  // Accept if both units match (e.g. "KES 48" vs "Ksh 48"), OR if one side has no unit (decorative unit omitted/added)
  if (subParsed.unit === canParsed.unit) return true;
  if (subParsed.unit === '' || canParsed.unit === '') return true;
  // Reject conflicting explicit units (e.g. "48 cm" vs "48 m", "48 apples" vs "48 trees")
  return false;
}

/**
 * Deterministic, non-fuzzy singularization for regular English plurals (words >= 4 chars).
 * Never uses edit distance or substring matching so wrong words (e.g. "tree" vs "three",
 * "noun" vs "pronoun", "root" vs "shoot") are NEVER accepted.
 */
function singularizeWordToken(word: string): string {
  if (word.length < 4) return word;
  // Irregular/invariant exclusions ending in -ss, -us, -is, -ous (e.g. class, grass, moss, bus, citrus, axis)
  if (/(?:ss|us|is|ous)$/.test(word)) return word;
  if (word.length >= 5 && /[^aeiou]ies$/.test(word)) {
    return `${word.slice(0, -3)}y`;
  }
  if (/(?:ch|sh|x|z)es$/.test(word) || /ses$/.test(word)) {
    // e.g. branches -> branch, dishes -> dish, boxes -> box, buses -> bus
    return word.slice(0, -2);
  }
  if (word.endsWith('s')) {
    return word.slice(0, -1);
  }
  return word;
}

function normalizeWordPhraseWithPlurals(val: unknown): string {
  const cleaned = normalizeNumericFriendly(val).replace(/[.]+$/, '').trim();
  if (!cleaned) return '';
  return cleaned
    .split(' ')
    .map(tok => (/^[a-z]+$/.test(tok) ? singularizeWordToken(tok) : tok))
    .join(' ');
}

export function isFreeTextWordAnswerMatch(
  submitted: unknown,
  canonicalCorrect: string,
  acceptedAnswers?: string[]
): boolean {
  const candidates = [
    canonicalCorrect,
    ...(Array.isArray(acceptedAnswers) ? acceptedAnswers : [])
  ].filter((c): c is string => typeof c === 'string' && c.trim().length > 0);

  for (const candidate of candidates) {
    if (normalizeNumericFriendly(submitted) === normalizeNumericFriendly(candidate)) {
      return true;
    }
    if (isShortAnswerUnitTolerantMatch(submitted, candidate)) {
      return true;
    }
    const subPlural = normalizeWordPhraseWithPlurals(submitted);
    const canPlural = normalizeWordPhraseWithPlurals(candidate);
    if (subPlural.length > 0 && subPlural === canPlural) {
      return true;
    }
  }
  return false;
}

function isMatchingAnswerCorrect(submitted: unknown, canonicalCorrect: string): boolean {
  const expectedPairs = parseMatchingPairsFromAnswer(canonicalCorrect);
  if (expectedPairs.length === 0) {
    return normalizeAnswer(submitted) === normalizeAnswer(canonicalCorrect);
  }

  const expectedByLeftId = new Map(expectedPairs.map(p => [p.leftId, p.rightId]));
  const expectedByLeftText = new Map(
    expectedPairs.map(p => [normalizeAnswer(p.leftText), normalizeAnswer(p.rightText)])
  );

  // Format 1: Array of { leftId, rightId } or { left, right } (from MatchingQuestion / Grade7MathHub)
  if (Array.isArray(submitted)) {
    if (submitted.length !== expectedPairs.length) return false;
    const seen = new Set<string>();
    for (const entry of submitted) {
      if (!entry || typeof entry !== 'object') return false;
      const e = entry as Record<string, unknown>;
      if (typeof e.leftId === 'string' && typeof e.rightId === 'string') {
        if (seen.has(e.leftId) || expectedByLeftId.get(e.leftId) !== e.rightId) return false;
        seen.add(e.leftId);
      } else if (typeof e.left === 'string' && typeof e.right === 'string') {
        const lk = normalizeAnswer(e.left);
        if (seen.has(lk) || expectedByLeftText.get(lk) !== normalizeAnswer(e.right)) return false;
        seen.add(lk);
      } else {
        return false;
      }
    }
    return seen.size === expectedPairs.length;
  }

  // Format 2: Object map { [leftIdOrText]: rightIdOrText }
  if (submitted && typeof submitted === 'object') {
    const entries = Object.entries(submitted as Record<string, unknown>);
    if (entries.length !== expectedPairs.length) return false;
    for (const [k, v] of entries) {
      if (expectedByLeftId.has(k)) {
        if (expectedByLeftId.get(k) !== String(v)) return false;
      } else {
        const lk = normalizeAnswer(k);
        if (expectedByLeftText.get(lk) !== normalizeAnswer(v)) return false;
      }
    }
    return true;
  }

  // Format 3: Canonical string "A -> B; C -> D; E -> F" (order-independent)
  if (typeof submitted === 'string') {
    const subPairs = parseMatchingPairsFromAnswer(submitted);
    if (subPairs.length !== expectedPairs.length) {
      return normalizeAnswer(submitted) === normalizeAnswer(canonicalCorrect);
    }
    const seen = new Set<string>();
    for (const sp of subPairs) {
      const lk = normalizeAnswer(sp.leftText);
      if (seen.has(lk) || expectedByLeftText.get(lk) !== normalizeAnswer(sp.rightText)) return false;
      seen.add(lk);
    }
    return seen.size === expectedPairs.length;
  }

  return false;
}

function isEmbeddedQuestionAnswerCorrect(
  pq: { type?: string; options?: string[]; correctAnswer: string; acceptedAnswers?: string[] },
  selectedAnswer: unknown
): boolean {
  if (selectedAnswer === undefined || selectedAnswer === null) return false;
  if (pq.type === 'MATCHING') {
    return isMatchingAnswerCorrect(selectedAnswer, pq.correctAnswer);
  }
  const canonical = normalizeNumericFriendly(pq.correctAnswer);
  if (normalizeNumericFriendly(selectedAnswer) === canonical) return true;

  const isFreeText =
    pq.type === 'SHORT_ANSWER' ||
    pq.type === 'FILL_BLANK' ||
    !Array.isArray(pq.options) ||
    pq.options.length === 0;
  if (isFreeText && isFreeTextWordAnswerMatch(selectedAnswer, pq.correctAnswer, pq.acceptedAnswers)) {
    return true;
  }

  // Support option index IDs like "opt-0" from embedded published-questions API
  if (typeof selectedAnswer === 'string' && Array.isArray(pq.options) && pq.options.length > 0) {
    const idxMatch = selectedAnswer.trim().match(/^opt-(\d+)$/i);
    if (idxMatch) {
      const optText = pq.options[Number(idxMatch[1])];
      if (optText !== undefined && normalizeNumericFriendly(optText) === canonical) return true;
    }
  }
  return false;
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

  const isCorrect = isEmbeddedQuestionAnswerCorrect(pq, selectedAnswer);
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
    const isCorrect = submitted !== undefined && isEmbeddedQuestionAnswerCorrect(pq, submitted);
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
    const standalone = this.reviewService
      .listItems({
        status: 'PUBLISHED',
        itemType: 'QUESTION',
        gradeId: filters?.gradeId,
        learningArea: filters?.learningArea
      })
      .filter(isStrictlyLearnerPublishable)
      .filter(item => (!filters?.subStrandId ? true : item.topicId === filters.subStrandId || item.subStrand === filters.subStrandId))
      .map(toLearnerQuestion);

    const embedded = this.reviewService
      .listItems({
        status: 'PUBLISHED',
        itemType: 'LESSON',
        gradeId: filters?.gradeId,
        learningArea: filters?.learningArea
      })
      .filter(isStrictlyLearnerPublishable)
      .filter(item => (!filters?.subStrandId ? true : item.topicId === filters.subStrandId || item.subStrand === filters.subStrandId))
      .flatMap(toLearnerEmbeddedQuestions);

    return [...standalone, ...embedded];
  }

  public getPublishedQuestionById(id: string): LearnerPublishedQuestion | null {
    const detail = this.reviewService.getItemDetail(id);
    if (detail && detail.item.itemType === 'QUESTION' && isStrictlyLearnerPublishable(detail.item)) {
      return toLearnerQuestion(detail.item);
    }
    const publishedLessons = this.reviewService
      .listItems({ status: 'PUBLISHED', itemType: 'LESSON' })
      .filter(isStrictlyLearnerPublishable);
    for (const lesson of publishedLessons) {
      const found = toLearnerEmbeddedQuestions(lesson).find(q => q.id === id);
      if (found) return found;
    }
    return null;
  }
}

export const learnerPublishedContentService = new LearnerPublishedContentService();
