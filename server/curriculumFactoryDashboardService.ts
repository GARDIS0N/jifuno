import { ContentReviewService, contentReviewService } from './contentReviewService.js';
import {
  CurriculumInventoryRecord,
  CurriculumInventoryService,
  curriculumInventoryService
} from './curriculumInventoryService.js';
import {
  GenerationOrchestratorService,
  generationOrchestratorService
} from './generationOrchestratorService.js';
import { ContentReviewItem } from '../src/types/contentReview.js';

export interface FactoryOverviewMetrics {
  totalLearningAreas: number;
  totalInventoryRecords: number;
  verifiedCurriculumOutcomes: number;
  unverifiedCurriculumOutcomes: number;
  missingCurriculumDocuments: number;
  totalLessonsGenerated: number;
  totalQuestionsGenerated: number;
  contentPassingQa: number;
  contentFailingQa: number;
  pendingAdminReviews: number;
  approvedContent: number;
  publishedContent: number;
  failedGenerationJobs: number;
  /** Calculated strictly from KICD_VERIFIED outcomes — unverified areas NEVER inflate this % */
  overallVerifiedCompletionPct: number;
}

export interface CompletenessRow {
  gradeId: string;
  stage: string;
  learningAreaCode: string;
  learningAreaName: string;
  verificationStatus: 'KICD_VERIFIED' | 'BACKFILLED_UNVERIFIED_CITATION' | 'OER_SCOPE_ONLY' | 'UNVERIFIED';
  expectedStrands: number;
  verifiedSubStrands: number;
  verifiedOutcomes: number;
  totalInventoryRecords: number;
  lessonsGenerated: number;
  questionsGenerated: number;
  passingQaCount: number;
  pendingAdminReviewCount: number;
  approvedCount: number;
  publishedCount: number;
  failedJobsCount: number;
  /** 6 separate progress indicators (0-100) */
  indicators: {
    curriculumCoveragePct: number;
    lessonGenerationCoveragePct: number;
    questionGenerationCoveragePct: number;
    qaCompletionPct: number;
    adminApprovalPct: number;
    publicationPct: number;
  };
}

export interface ExplorerGradeNode {
  gradeId: string;
  stage: string;
  learningAreas: Array<{
    code: string;
    name: string;
    verificationStatus: string;
    strands: Array<{
      code: string;
      title: string;
      subStrands: Array<{
        code: string;
        title: string;
        verificationStatus: string;
        isSupplementary: boolean;
        sourceTitle: string;
        sourceUrlOrDocId: string;
        sourcePageNumber?: string | null;
        sourceVersion?: string;
        acquisitionMethod?: string;
        suggestedLearningExperiences: string[];
        keyInquiryQuestions: string[];
        assessmentGuidance?: string | null;
        outcomes: Array<{ id: string; text: string | null; verificationStatus: string }>;
        lessons: Array<{ id: string; title: string; status: string; checksPassed: boolean }>;
        questions: Array<{ id: string; prompt: string; difficulty: string; status: string; checksPassed: boolean }>;
      }>;
    }>;
  }>;
}

export interface FactoryDashboardPayload {
  generatedAt: string;
  overview: FactoryOverviewMetrics;
  completenessByGradeArea: CompletenessRow[];
  unverifiedAreasCount: number;
  explorer: ExplorerGradeNode[];
}

function pct(num: number, denom: number): number {
  if (denom <= 0) return 0;
  return Math.min(100, Math.round((num / denom) * 1000) / 10);
}

export class CurriculumFactoryDashboardService {
  constructor(
    private readonly inventoryService: CurriculumInventoryService = curriculumInventoryService,
    private readonly reviewService: ContentReviewService = contentReviewService,
    private readonly orchestratorService: GenerationOrchestratorService = generationOrchestratorService
  ) {}

  public getDashboard(filters?: { gradeId?: string; learningAreaCode?: string }): FactoryDashboardPayload {
    const inv = this.inventoryService.getInventory({
      gradeId: filters?.gradeId,
      learningAreaCode: filters?.learningAreaCode,
      track: 'REGULAR'
    });
    const queue = this.inventoryService.getAcquisitionQueue({ gradeId: filters?.gradeId });
    const items = this.reviewService.listItems({ gradeId: filters?.gradeId });
    const jobs = this.orchestratorService.listJobs();
    return this.buildDashboardFromData(inv.records, queue.total_items, items, jobs);
  }

  public buildDashboardFromData(
    records: CurriculumInventoryRecord[],
    missingCurriculumDocuments: number,
    items: ContentReviewItem[],
    jobs: ReturnType<GenerationOrchestratorService['listJobs']> = this.orchestratorService.listJobs()
  ): FactoryDashboardPayload {
    const inv = { records };
    const queue = { total_items: missingCurriculumDocuments };

    // Group inventory by (grade_id, learning_area_code)
    const groupMap = new Map<string, CurriculumInventoryRecord[]>();
    const uniqueLAs = new Set<string>();
    let verifiedOutcomes = 0;
    let unverifiedOutcomes = 0;

    for (const r of inv.records) {
      const key = `${r.grade_id}::${r.learning_area_code}`;
      uniqueLAs.add(key);
      const list = groupMap.get(key) || [];
      list.push(r);
      groupMap.set(key, list);

      if (r.verification_status === 'KICD_VERIFIED' && r.specific_learning_outcome) {
        verifiedOutcomes++;
      } else if (r.specific_learning_outcome || r.verification_status !== 'KICD_VERIFIED') {
        unverifiedOutcomes++;
      }
    }

    // Group review items by (gradeId, learningArea normalized)
    const itemsByGradeArea = new Map<string, ContentReviewItem[]>();
    let totalLessons = 0;
    let totalQuestions = 0;
    let passingQa = 0;
    let failingQa = 0;
    let pendingReviews = 0;
    let approvedContent = 0;
    let publishedContent = 0;

    for (const item of items) {
      if (item.itemType === 'LESSON') totalLessons++;
      else totalQuestions++;
      if (item.qualityChecks.checks_passed) passingQa++;
      else failingQa++;
      if (item.status === 'PENDING_ADMIN_REVIEW') pendingReviews++;
      if (item.status === 'APPROVED') approvedContent++;
      if (item.status === 'PUBLISHED') publishedContent++;

      const areaKey = `${item.gradeId}::${item.learningArea.toLowerCase()}`;
      const list = itemsByGradeArea.get(areaKey) || [];
      list.push(item);
      itemsByGradeArea.set(areaKey, list);
    }

    const failedJobsCount = jobs.filter(j => j.status === 'FAILED' || j.status === 'NEEDS_ADMIN_ATTENTION').length;

    // Build completeness rows per (grade, learning area)
    const completenessRows: CompletenessRow[] = [];
    let unverifiedAreasCount = 0;

    for (const [, recs] of Array.from(groupMap.entries()).sort(([a], [b]) => a.localeCompare(b))) {
      const first = recs[0];
      const strands = new Set(recs.map(r => r.strand_code || r.strand_title).filter(Boolean));
      const verifiedSubStrands = new Set(
        recs
          .filter(r => r.verification_status === 'KICD_VERIFIED' && (r.sub_strand_code || r.sub_strand_title))
          .map(r => r.sub_strand_code || r.sub_strand_title)
      );
      const areaVerifiedOutcomes = recs.filter(
        r => r.verification_status === 'KICD_VERIFIED' && Boolean(r.specific_learning_outcome)
      ).length;

      const hasVerified = areaVerifiedOutcomes > 0;
      const hasOer = recs.some(r => r.verification_status === 'OER_SCOPE_ONLY');
      const hasBackfill = recs.some(r => r.verification_status === 'BACKFILLED_UNVERIFIED_CITATION');
      const areaVerStatus: CompletenessRow['verificationStatus'] = hasVerified
        ? 'KICD_VERIFIED'
        : hasBackfill
          ? 'BACKFILLED_UNVERIFIED_CITATION'
          : hasOer
            ? 'OER_SCOPE_ONLY'
            : 'UNVERIFIED';

      if (areaVerStatus !== 'KICD_VERIFIED') unverifiedAreasCount++;

      const matchingItems = itemsByGradeArea.get(`${first.grade_id}::${first.learning_area_name.toLowerCase()}`) || [];
      const areaLessons = matchingItems.filter(i => i.itemType === 'LESSON');
      const areaQuestions = matchingItems.filter(i => i.itemType === 'QUESTION');
      const areaPassing = matchingItems.filter(i => i.qualityChecks.checks_passed).length;
      const areaPending = matchingItems.filter(i => i.status === 'PENDING_ADMIN_REVIEW').length;
      const areaApproved = matchingItems.filter(i => i.status === 'APPROVED').length;
      const areaPublished = matchingItems.filter(i => i.status === 'PUBLISHED').length;
      const areaFailedJobs = jobs.filter(
        j =>
          j.gradeId === first.grade_id &&
          j.learningAreaCode === first.learning_area_code &&
          (j.status === 'FAILED' || j.status === 'NEEDS_ADMIN_ATTENTION')
      ).length;

      // Curriculum coverage strictly uses verified outcomes (never inflated by unverified rows!)
      const curriculumCoveragePct = pct(areaVerifiedOutcomes, recs.length);
      // Lesson/question generation coverage only counts against verified outcomes when verified > 0;
      // otherwise 0% so unverified areas never inflate verified curriculum completion!
      const lessonGenerationCoveragePct = areaVerifiedOutcomes > 0 ? pct(areaLessons.length, areaVerifiedOutcomes) : 0;
      const questionGenerationCoveragePct = areaVerifiedOutcomes > 0 ? pct(areaQuestions.length, areaVerifiedOutcomes * 7) : 0;
      const qaCompletionPct = pct(areaPassing, matchingItems.length);
      const adminApprovalPct = pct(areaApproved + areaPublished, matchingItems.length);
      const publicationPct = pct(areaPublished, matchingItems.length);

      completenessRows.push({
        gradeId: first.grade_id,
        stage: first.stage,
        learningAreaCode: first.learning_area_code,
        learningAreaName: first.learning_area_name,
        verificationStatus: areaVerStatus,
        expectedStrands: strands.size,
        verifiedSubStrands: verifiedSubStrands.size,
        verifiedOutcomes: areaVerifiedOutcomes,
        totalInventoryRecords: recs.length,
        lessonsGenerated: areaLessons.length,
        questionsGenerated: areaQuestions.length,
        passingQaCount: areaPassing,
        pendingAdminReviewCount: areaPending,
        approvedCount: areaApproved,
        publishedCount: areaPublished,
        failedJobsCount: areaFailedJobs,
        indicators: {
          curriculumCoveragePct,
          lessonGenerationCoveragePct,
          questionGenerationCoveragePct,
          qaCompletionPct,
          adminApprovalPct,
          publicationPct
        }
      });
    }

    // Build navigable Explorer hierarchy: Grade -> Learning Area -> Strand -> Sub-strand -> Outcomes -> Lessons -> Questions
    const explorer = this.buildExplorerTree(inv.records, items);

    const overallVerifiedCompletionPct = pct(verifiedOutcomes, inv.records.length);

    return {
      generatedAt: new Date().toISOString(),
      overview: {
        totalLearningAreas: uniqueLAs.size,
        totalInventoryRecords: inv.records.length,
        verifiedCurriculumOutcomes: verifiedOutcomes,
        unverifiedCurriculumOutcomes: unverifiedOutcomes,
        missingCurriculumDocuments: queue.total_items,
        totalLessonsGenerated: totalLessons,
        totalQuestionsGenerated: totalQuestions,
        contentPassingQa: passingQa,
        contentFailingQa: failingQa,
        pendingAdminReviews: pendingReviews,
        approvedContent,
        publishedContent,
        failedGenerationJobs: failedJobsCount,
        overallVerifiedCompletionPct
      },
      completenessByGradeArea: completenessRows,
      unverifiedAreasCount,
      explorer
    };
  }

  private buildExplorerTree(
    records: CurriculumInventoryRecord[],
    items: ContentReviewItem[]
  ): ExplorerGradeNode[] {
    const gradeMap = new Map<string, ExplorerGradeNode>();

    for (const r of records) {
      let gNode = gradeMap.get(r.grade_id);
      if (!gNode) {
        gNode = { gradeId: r.grade_id, stage: r.stage, learningAreas: [] };
        gradeMap.set(r.grade_id, gNode);
      }

      let laNode = gNode.learningAreas.find(la => la.code === r.learning_area_code);
      if (!laNode) {
        laNode = {
          code: r.learning_area_code,
          name: r.learning_area_name,
          verificationStatus: r.verification_status,
          strands: []
        };
        gNode.learningAreas.push(laNode);
      }

      const strandCode = r.strand_code || 'UNEXTRACTED_STRAND';
      const strandTitle = r.strand_title || 'Awaiting KICD PDF Extraction';
      let stNode = laNode.strands.find(s => s.code === strandCode);
      if (!stNode) {
        stNode = { code: strandCode, title: strandTitle, subStrands: [] };
        laNode.strands.push(stNode);
      }

      const ssCode = r.sub_strand_code || r.id;
      const ssTitle = r.sub_strand_title || `${r.learning_area_name} (Unverified Scope)`;
      let ssNode = stNode.subStrands.find(ss => ss.code === ssCode);
      if (!ssNode) {
        const matchingItems = items.filter(
          i =>
            i.gradeId === r.grade_id &&
            (i.topicId === ssCode ||
              i.subStrand.toLowerCase() === ssTitle.toLowerCase() ||
              i.id.includes(`-${ssCode.replace('.', '-')}-`))
        );
        const standaloneQuestions = matchingItems
          .filter(i => i.itemType === 'QUESTION')
          .map(q => ({
            id: q.id,
            prompt: q.content.prompt || q.id,
            difficulty: q.difficulty,
            status: q.status,
            checksPassed: q.qualityChecks.checks_passed
          }));
        const embeddedLessonQuestions = matchingItems
          .filter(i => i.itemType === 'LESSON')
          .flatMap(l =>
            (l.content.practiceQuestions || []).map(pq => ({
              id: pq.id,
              prompt: pq.prompt,
              difficulty: pq.difficulty,
              status: l.status,
              checksPassed: l.qualityChecks.checks_passed
            }))
          );
        ssNode = {
          code: ssCode,
          title: ssTitle,
          verificationStatus: r.verification_status,
          isSupplementary: r.verification_status === 'OER_SCOPE_ONLY',
          sourceTitle: r.source_title,
          sourceUrlOrDocId: r.source_url_or_doc_id,
          sourcePageNumber: r.source_page_number,
          sourceVersion: r.source_version,
          acquisitionMethod: r.acquisition_method,
          suggestedLearningExperiences: r.suggested_learning_experiences || [],
          keyInquiryQuestions: r.key_inquiry_questions || [],
          assessmentGuidance: r.assessment_guidance,
          outcomes: [],
          lessons: matchingItems
            .filter(i => i.itemType === 'LESSON')
            .map(l => ({
              id: l.id,
              title: l.content.title || l.id,
              status: l.status,
              checksPassed: l.qualityChecks.checks_passed
            })),
          questions: [...standaloneQuestions, ...embeddedLessonQuestions]
        };
        stNode.subStrands.push(ssNode);
      }

      ssNode.outcomes.push({
        id: r.id,
        text: r.specific_learning_outcome,
        verificationStatus: r.verification_status
      });
    }

    return Array.from(gradeMap.values()).sort((a, b) => a.gradeId.localeCompare(b.gradeId));
  }
}

export const curriculumFactoryDashboardService = new CurriculumFactoryDashboardService();
