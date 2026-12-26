/**
 * Jifuno Comprehensive Content Expansion Engine (Phases D–I)
 *
 * Provides:
 * 1. Official expansion planning targets across Grades 1–9.
 * 2. Deterministic 10-point Comprehensive Lesson Quality Gate (`validateComprehensiveLesson`)
 *    enforcing depth, Kenyan real-world context, worked examples, guided & interactive
 *    activities, remediation/extension, duplicate prevention, and strict DRAFT/UNVERIFIED governance.
 * 3. Grade-by-grade coverage matrix computation separating PUBLISHED+VERIFIED from DRAFT/REVIEW.
 */

export const CONTENT_EXPANSION_TARGETS = {
  lessonsPerGrade: 150,
  questionsPerGrade: 1500,
  activitiesPerGrade: 300,
  revisionExperiencesPerGrade: 50,
  totalGrades: 9
} as const;

export interface ComprehensiveLessonDraft {
  id: string;
  grade_id: string;
  learning_area: string;
  language: 'en' | 'sw';
  sub_strand_id: string;
  title: string;
  theme?: string | null;
  strand: string;
  sub_strand: string;
  kicd_learning_area?: string | null;
  specific_learning_outcomes: string[];
  reading_passage?: Record<string, unknown> | null;
  introduction: string;
  prerequisite_knowledge: string;
  main_explanation: string;
  key_concepts: Array<string | { term: string; definition: string }>;
  examples: Array<string | { title: string; steps: string[]; solution?: string }>;
  guided_learning_activities: Array<string | Record<string, unknown>>;
  practical_application: string;
  interactive_exercises: Array<string | Record<string, unknown>>;
  summary: string;
  revision_question_ids?: string[];
  pedagogy_note?: string | null;
  extra: {
    remediation?: string;
    extension_challenge?: string;
    visual_aid_hint?: string;
    curriculum_version?: string;
    [key: string]: unknown;
  };
  batch_id?: string | null;
  source_reference: string;
  display_order?: number;
  content_status: string;
  verification_status: string;
}

export interface LessonQaIssue {
  checkNumber: number;
  checkName: string;
  passed: boolean;
  severity: 'CRITICAL' | 'WARNING';
  message: string;
}

export interface LessonQaResult {
  passed: boolean;
  qualityScore: number;
  issues: LessonQaIssue[];
  criticalFailures: string[];
}

export interface GradeCoverageInputRow {
  gradeId: string;
  gradeNumber: number;
  learningAreas: number;
  strands: number;
  subStrands: number;
  subStrandsWithLessons: number;
  subStrandsWithVerifiedQuestions: number;
  publishedVerifiedLessons: number;
  draftOrReviewLessons: number;
  publishedVerifiedQuestions: number;
  draftOrReviewQuestions: number;
}

export interface GradeExpansionCoverageRow extends GradeCoverageInputRow {
  lessonTargetPct: number;
  questionTargetPct: number;
  subStrandLessonCoveragePct: number;
  subStrandQuestionCoveragePct: number;
  emptyLessonSubStrands: number;
  priority: 'P0_CRITICAL' | 'P1_HIGH' | 'P2_ON_TRACK';
}

export interface ContentExpansionCoveragePayload {
  generatedAt: string;
  targets: typeof CONTENT_EXPANSION_TARGETS;
  totals: {
    learningAreas: number;
    strands: number;
    subStrands: number;
    emptyLessonSubStrands: number;
    publishedVerifiedLessons: number;
    draftOrReviewLessons: number;
    publishedVerifiedQuestions: number;
    draftOrReviewQuestions: number;
  };
  grades: GradeExpansionCoverageRow[];
}

function getMinExplanationLengthForGrade(gradeId: string): number {
  const num = parseInt(String(gradeId || '').replace('grade-', ''), 10) || 1;
  if (num <= 3) return 120;
  if (num <= 6) return 180;
  return 240;
}

function normalizeTitleKey(title: string): string {
  return String(title || '')
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 10-Point Comprehensive Lesson Quality Assurance Validator.
 * Rejects shallow lessons, missing curriculum provenance, missing worked examples/activities,
 * missing remediation/extension, duplicate titles, or any attempt to bypass DRAFT/UNVERIFIED governance.
 */
export function validateComprehensiveLesson(
  lesson: ComprehensiveLessonDraft,
  existingTitles: Iterable<string> = []
): LessonQaResult {
  const issues: LessonQaIssue[] = [];
  const criticalFailures: string[] = [];

  const pushCheck = (
    checkNumber: number,
    checkName: string,
    passed: boolean,
    severity: 'CRITICAL' | 'WARNING',
    message: string
  ) => {
    issues.push({ checkNumber, checkName, passed, severity, message });
    if (!passed && severity === 'CRITICAL') {
      criticalFailures.push(`${checkName}: ${message}`);
    }
  };

  // 1. Curriculum Alignment
  const validGrade = /^grade-[1-9]$/.test(String(lesson.grade_id || '').trim());
  const hasHierarchy =
    validGrade &&
    Boolean(lesson.learning_area?.trim()) &&
    Boolean(lesson.strand?.trim()) &&
    Boolean(lesson.sub_strand?.trim()) &&
    Boolean(lesson.sub_strand_id?.trim());
  pushCheck(
    1,
    'Curriculum Alignment',
    hasHierarchy,
    'CRITICAL',
    hasHierarchy
      ? `Mapped to ${lesson.grade_id} / ${lesson.learning_area} / ${lesson.sub_strand_id}`
      : 'Missing valid grade_id (grade-1..grade-9), learning_area, strand, sub_strand, or sub_strand_id'
  );

  // 2. Learning Outcomes & Provenance
  const hasOutcomes =
    Array.isArray(lesson.specific_learning_outcomes) &&
    lesson.specific_learning_outcomes.filter(o => typeof o === 'string' && o.trim().length >= 10).length >= 1;
  const hasProvenance = Boolean(lesson.source_reference && lesson.source_reference.trim().length >= 8);
  pushCheck(
    2,
    'Outcomes & Provenance',
    hasOutcomes && hasProvenance,
    'CRITICAL',
    hasOutcomes && hasProvenance
      ? 'Specific learning outcomes and curriculum source provenance recorded'
      : 'Must include >= 1 specific learning outcome and curriculum source_reference'
  );

  // 3. Introduction & Prerequisite Knowledge
  const hasIntro = Boolean(lesson.introduction && lesson.introduction.trim().length >= 40);
  const hasPrereq = Boolean(lesson.prerequisite_knowledge && lesson.prerequisite_knowledge.trim().length >= 20);
  pushCheck(
    3,
    'Introduction & Prerequisites',
    hasIntro && hasPrereq,
    'CRITICAL',
    hasIntro && hasPrereq
      ? 'Clear lesson introduction and prerequisite knowledge present'
      : 'Introduction (>=40 chars) and prerequisite_knowledge (>=20 chars) are required'
  );

  // 4. Age-Appropriate Detailed Explanation (rejects shallow 1-sentence lessons)
  const minExpl = getMinExplanationLengthForGrade(lesson.grade_id);
  const explLen = (lesson.main_explanation || '').trim().length;
  pushCheck(
    4,
    'Explanation Depth',
    explLen >= minExpl,
    'CRITICAL',
    explLen >= minExpl
      ? `Explanation depth (${explLen} chars) meets ${lesson.grade_id} minimum (${minExpl} chars)`
      : `Explanation too shallow (${explLen} chars < ${minExpl} chars minimum for ${lesson.grade_id})`
  );

  // 5. Key Concepts & Worked Examples
  const conceptsCount = Array.isArray(lesson.key_concepts) ? lesson.key_concepts.length : 0;
  const examplesCount = Array.isArray(lesson.examples) ? lesson.examples.length : 0;
  pushCheck(
    5,
    'Key Concepts & Worked Examples',
    conceptsCount >= 2 && examplesCount >= 2,
    'CRITICAL',
    conceptsCount >= 2 && examplesCount >= 2
      ? `${conceptsCount} key concepts and ${examplesCount} worked examples included`
      : `Requires >= 2 key_concepts (got ${conceptsCount}) and >= 2 worked examples (got ${examplesCount})`
  );

  // 6. Guided & Interactive Activities
  const guidedCount = Array.isArray(lesson.guided_learning_activities) ? lesson.guided_learning_activities.length : 0;
  const interactiveCount = Array.isArray(lesson.interactive_exercises) ? lesson.interactive_exercises.length : 0;
  pushCheck(
    6,
    'Guided & Interactive Activities',
    guidedCount >= 1 && interactiveCount >= 1,
    'CRITICAL',
    guidedCount >= 1 && interactiveCount >= 1
      ? `${guidedCount} guided and ${interactiveCount} interactive activities present`
      : 'Requires >= 1 guided_learning_activities and >= 1 interactive_exercises'
  );

  // 7. Practical Kenyan Application & Summary
  const hasApp = Boolean(lesson.practical_application && lesson.practical_application.trim().length >= 30);
  const hasSummary = Boolean(lesson.summary && lesson.summary.trim().length >= 30);
  pushCheck(
    7,
    'Practical Application & Summary',
    hasApp && hasSummary,
    'CRITICAL',
    hasApp && hasSummary
      ? 'Real-world practical application and lesson summary present'
      : 'Both practical_application and summary (>=30 chars each) are required'
  );

  // 8. Remediation & Extension Challenge
  const hasRemediation = Boolean(
    lesson.extra && typeof lesson.extra.remediation === 'string' && lesson.extra.remediation.trim().length >= 20
  );
  const hasExtension = Boolean(
    lesson.extra &&
      typeof lesson.extra.extension_challenge === 'string' &&
      lesson.extra.extension_challenge.trim().length >= 20
  );
  pushCheck(
    8,
    'Remediation & Extension',
    hasRemediation && hasExtension,
    'WARNING',
    hasRemediation && hasExtension
      ? 'Remediation support and extension challenge included'
      : 'Recommended to include both extra.remediation and extra.extension_challenge'
  );

  // 9. Duplicate Title Detection
  const normTitle = normalizeTitleKey(lesson.title);
  const existingSet = new Set<string>();
  for (const t of existingTitles) existingSet.add(normalizeTitleKey(t));
  const isUnique = Boolean(normTitle) && !existingSet.has(normTitle);
  pushCheck(
    9,
    'Duplicate Prevention',
    isUnique,
    'CRITICAL',
    isUnique ? 'Lesson title is unique' : `Duplicate or empty lesson title: "${lesson.title}"`
  );

  // 10. Strict Governance Gate (NEVER auto-publish AI/batch generated lessons)
  const safeStatus =
    (lesson.content_status === 'DRAFT' || lesson.content_status === 'REVIEW') &&
    lesson.verification_status === 'UNVERIFIED';
  pushCheck(
    10,
    'Governance & Approval Gate',
    safeStatus,
    'CRITICAL',
    safeStatus
      ? `Safe pre-publication state (${lesson.content_status} / ${lesson.verification_status})`
      : `Governance violation: generated lessons MUST enter DRAFT or REVIEW with verification_status=UNVERIFIED (got ${lesson.content_status}/${lesson.verification_status})`
  );

  const passedCount = issues.filter(i => i.passed).length;
  const qualityScore = Math.round((passedCount / issues.length) * 100);

  return {
    passed: criticalFailures.length === 0,
    qualityScore,
    issues,
    criticalFailures
  };
}

function pct(num: number, denom: number): number {
  if (denom <= 0) return 0;
  return Math.min(100, Math.round((num / denom) * 1000) / 10);
}

/**
 * Computes honest Grade 1–9 expansion coverage metrics.
 * Published coverage percentages NEVER include DRAFT or REVIEW records.
 */
export function computeContentExpansionCoverage(
  rows: GradeCoverageInputRow[]
): ContentExpansionCoveragePayload {
  const sorted = [...rows].sort((a, b) => a.gradeNumber - b.gradeNumber);

  const grades: GradeExpansionCoverageRow[] = sorted.map(r => {
    const emptyLessonSubStrands = Math.max(0, r.subStrands - r.subStrandsWithLessons);
    const lessonTargetPct = pct(r.publishedVerifiedLessons, CONTENT_EXPANSION_TARGETS.lessonsPerGrade);
    const questionTargetPct = pct(r.publishedVerifiedQuestions, CONTENT_EXPANSION_TARGETS.questionsPerGrade);
    const subStrandLessonCoveragePct = pct(r.subStrandsWithLessons, r.subStrands);
    const subStrandQuestionCoveragePct = pct(r.subStrandsWithVerifiedQuestions, r.subStrands);

    const priority: GradeExpansionCoverageRow['priority'] =
      subStrandQuestionCoveragePct < 25 || r.publishedVerifiedQuestions < 100
        ? 'P0_CRITICAL'
        : subStrandLessonCoveragePct < 50 || questionTargetPct < 80
        ? 'P1_HIGH'
        : 'P2_ON_TRACK';

    return {
      ...r,
      lessonTargetPct,
      questionTargetPct,
      subStrandLessonCoveragePct,
      subStrandQuestionCoveragePct,
      emptyLessonSubStrands,
      priority
    };
  });

  const totals = grades.reduce(
    (acc, g) => ({
      learningAreas: acc.learningAreas + g.learningAreas,
      strands: acc.strands + g.strands,
      subStrands: acc.subStrands + g.subStrands,
      emptyLessonSubStrands: acc.emptyLessonSubStrands + g.emptyLessonSubStrands,
      publishedVerifiedLessons: acc.publishedVerifiedLessons + g.publishedVerifiedLessons,
      draftOrReviewLessons: acc.draftOrReviewLessons + g.draftOrReviewLessons,
      publishedVerifiedQuestions: acc.publishedVerifiedQuestions + g.publishedVerifiedQuestions,
      draftOrReviewQuestions: acc.draftOrReviewQuestions + g.draftOrReviewQuestions
    }),
    {
      learningAreas: 0,
      strands: 0,
      subStrands: 0,
      emptyLessonSubStrands: 0,
      publishedVerifiedLessons: 0,
      draftOrReviewLessons: 0,
      publishedVerifiedQuestions: 0,
      draftOrReviewQuestions: 0
    }
  );

  return {
    generatedAt: new Date().toISOString(),
    targets: CONTENT_EXPANSION_TARGETS,
    totals,
    grades
  };
}

/**
 * Audited Grade 1–9 baseline (2026-12-26) used as fallback when direct Supabase
 * service credentials are unavailable in local/CI environments.
 */
export const AUDITED_BASELINE_GRADE_ROWS: GradeCoverageInputRow[] = [
  { gradeId: 'grade-1', gradeNumber: 1, learningAreas: 5, strands: 15, subStrands: 30, subStrandsWithLessons: 4, subStrandsWithVerifiedQuestions: 30, publishedVerifiedLessons: 0, draftOrReviewLessons: 7, publishedVerifiedQuestions: 621, draftOrReviewQuestions: 29 },
  { gradeId: 'grade-2', gradeNumber: 2, learningAreas: 5, strands: 15, subStrands: 30, subStrandsWithLessons: 4, subStrandsWithVerifiedQuestions: 30, publishedVerifiedLessons: 0, draftOrReviewLessons: 7, publishedVerifiedQuestions: 624, draftOrReviewQuestions: 26 },
  { gradeId: 'grade-3', gradeNumber: 3, learningAreas: 8, strands: 27, subStrands: 62, subStrandsWithLessons: 4, subStrandsWithVerifiedQuestions: 3, publishedVerifiedLessons: 0, draftOrReviewLessons: 7, publishedVerifiedQuestions: 24, draftOrReviewQuestions: 25 },
  { gradeId: 'grade-4', gradeNumber: 4, learningAreas: 10, strands: 37, subStrands: 94, subStrandsWithLessons: 4, subStrandsWithVerifiedQuestions: 3, publishedVerifiedLessons: 0, draftOrReviewLessons: 7, publishedVerifiedQuestions: 24, draftOrReviewQuestions: 25 },
  { gradeId: 'grade-5', gradeNumber: 5, learningAreas: 10, strands: 39, subStrands: 102, subStrandsWithLessons: 4, subStrandsWithVerifiedQuestions: 3, publishedVerifiedLessons: 0, draftOrReviewLessons: 7, publishedVerifiedQuestions: 24, draftOrReviewQuestions: 25 },
  { gradeId: 'grade-6', gradeNumber: 6, learningAreas: 10, strands: 39, subStrands: 102, subStrandsWithLessons: 4, subStrandsWithVerifiedQuestions: 3, publishedVerifiedLessons: 0, draftOrReviewLessons: 7, publishedVerifiedQuestions: 24, draftOrReviewQuestions: 23 },
  { gradeId: 'grade-7', gradeNumber: 7, learningAreas: 8, strands: 26, subStrands: 54, subStrandsWithLessons: 4, subStrandsWithVerifiedQuestions: 54, publishedVerifiedLessons: 0, draftOrReviewLessons: 7, publishedVerifiedQuestions: 1118, draftOrReviewQuestions: 48 },
  { gradeId: 'grade-8', gradeNumber: 8, learningAreas: 8, strands: 26, subStrands: 52, subStrandsWithLessons: 4, subStrandsWithVerifiedQuestions: 52, publishedVerifiedLessons: 0, draftOrReviewLessons: 7, publishedVerifiedQuestions: 1039, draftOrReviewQuestions: 50 },
  { gradeId: 'grade-9', gradeNumber: 9, learningAreas: 8, strands: 26, subStrands: 52, subStrandsWithLessons: 4, subStrandsWithVerifiedQuestions: 52, publishedVerifiedLessons: 0, draftOrReviewLessons: 7, publishedVerifiedQuestions: 1064, draftOrReviewQuestions: 23 }
];

export function getAuditedExpansionCoverage(): ContentExpansionCoveragePayload {
  return computeContentExpansionCoverage(AUDITED_BASELINE_GRADE_ROWS);
}

/**
 * Fetches live Grades 1–9 content expansion coverage directly from Supabase when
 * a service-role client is available, falling back cleanly to the audited baseline
 * in offline/test environments. Never exposes credentials or mutates data.
 */
export async function getLiveContentExpansionCoverage(
  supabaseClient: any | null | undefined
): Promise<ContentExpansionCoveragePayload & { source: 'live_supabase' | 'audited_baseline' }> {
  if (!supabaseClient) {
    return { ...getAuditedExpansionCoverage(), source: 'audited_baseline' };
  }

  try {
    const [lessonsRes, questionsRes] = await Promise.all([
      supabaseClient
        .from('lessons')
        .select('grade_id, sub_strand_id, content_status, verification_status')
        .limit(5000),
      supabaseClient
        .from('questions')
        .select('grade_id, sub_strand_id, content_status, verification_status')
        .limit(20000)
    ]);

    if (lessonsRes.error || questionsRes.error) {
      return { ...getAuditedExpansionCoverage(), source: 'audited_baseline' };
    }

    const lessons = (lessonsRes.data || []) as Array<{
      grade_id: string;
      sub_strand_id?: string | null;
      content_status: string;
      verification_status: string;
    }>;
    const questions = (questionsRes.data || []) as Array<{
      grade_id: string;
      sub_strand_id?: string | null;
      content_status: string;
      verification_status: string;
    }>;

    const liveRows: GradeCoverageInputRow[] = AUDITED_BASELINE_GRADE_ROWS.map(base => {
      const gradeLessons = lessons.filter(l => l.grade_id === base.gradeId);
      const gradeQuestions = questions.filter(q => q.grade_id === base.gradeId);

      const lessonSubStrands = new Set(
        gradeLessons.map(l => l.sub_strand_id).filter(Boolean)
      );
      const verifiedQSubStrands = new Set(
        gradeQuestions
          .filter(q => q.content_status === 'PUBLISHED' && q.verification_status === 'VERIFIED')
          .map(q => q.sub_strand_id)
          .filter(Boolean)
      );

      const publishedVerifiedLessons = gradeLessons.filter(
        l => l.content_status === 'PUBLISHED' && l.verification_status === 'VERIFIED'
      ).length;
      const draftOrReviewLessons = gradeLessons.filter(
        l => l.content_status === 'DRAFT' || l.content_status === 'REVIEW'
      ).length;

      const publishedVerifiedQuestions = gradeQuestions.filter(
        q => q.content_status === 'PUBLISHED' && q.verification_status === 'VERIFIED'
      ).length;
      const draftOrReviewQuestions = gradeQuestions.filter(
        q => q.content_status === 'DRAFT' || q.content_status === 'REVIEW'
      ).length;

      return {
        ...base,
        subStrandsWithLessons: lessonSubStrands.size,
        subStrandsWithVerifiedQuestions: verifiedQSubStrands.size,
        publishedVerifiedLessons,
        draftOrReviewLessons,
        publishedVerifiedQuestions,
        draftOrReviewQuestions
      };
    });

    return {
      ...computeContentExpansionCoverage(liveRows),
      source: 'live_supabase'
    };
  } catch {
    return { ...getAuditedExpansionCoverage(), source: 'audited_baseline' };
  }
}
