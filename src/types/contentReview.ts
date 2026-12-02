export type ContentReviewStatus =
  | 'DRAFT'
  | 'PENDING_ADMIN_REVIEW'
  | 'REVISION_REQUIRED'
  | 'REJECTED'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'ARCHIVED';

export type ContentItemType = 'LESSON' | 'QUESTION';

export type AdminGovernanceRole =
  | 'super_admin'
  | 'content_admin'
  | 'read_only_admin';

export type ContentReviewAuditAction =
  | 'INGEST'
  | 'SUBMIT_FOR_REVIEW'
  | 'EDIT'
  | 'APPROVE'
  | 'REJECT'
  | 'REQUEST_REVISION'
  | 'REVISION_GENERATED'
  | 'PUBLISH'
  | 'UNPUBLISH'
  | 'ROLLBACK'
  | 'ARCHIVE';

export interface ContentReviewActor {
  adminId: string;
  adminName?: string;
  role: AdminGovernanceRole;
  canPublishContent: boolean;
}

export interface ContentReviewProvenance {
  source_ids: string[];
  scope_use_only: boolean;
  licence: string;
  author_type: string;
  generation_date: string;
  model: string;
  reviewer: string | null;
  status: ContentReviewStatus;
}

export interface ContentReviewQualityChecks {
  checks_passed: boolean;
  math_verified?: boolean | null;
  math_status?: string;
  recomputed_answer?: string;
  math_oracles_checked?: number;
  math_oracles_passed?: number;
  distractor_ok?: boolean | null;
  distractor_note?: string;
  fkgl?: number | null;
  reading_level_note?: string;
  max_sentence_words?: number | null;
  clarity_ok?: boolean | null;
  clarity_note?: string;
  duplicate_ok: boolean;
  duplicate_note?: string;
  similarity_ok: boolean;
  similarity_score: number;
  similarity_sources_compared: string[];
  similarity_note: string;
  kenyan_context_ok: boolean;
  kenyan_context_note?: string;
  template_variety_share?: number | null;
  template_variety_flagged?: boolean;
  scope_status: 'CROSS_REFERENCED_SCOPE' | 'UNVERIFIED';
  failure_reasons: string[];
}

export interface WorkedExamplePayload {
  problem: string;
  steps: string[];
  answer: string;
}

export interface OutcomeMappingPayload {
  outcomeCode: string;
  summary: string;
  printedPages?: number[];
  viewerPages?: number[];
}

export interface InteractiveActivityPayload {
  type: string;
  instructions: string;
  mobileFriendlyTip?: string;
}

export interface LessonPracticeQuestionPayload {
  id: string;
  type: string;
  prompt: string;
  options: string[];
  difficulty: string;
  correctAnswer: string;
  acceptedAnswers?: string[];
  explanation: string;
}

export interface ContentPayload {
  // Lesson fields (legacy + Phase H Grade 7 KICD schema + Waves 1-9 Expansion schema)
  title?: string;
  introduction?: string;
  learningObjective?: string;
  learningObjectives?: string[];
  learning_objectives?: string[];
  prerequisites?: string[];
  kenyanContext?: string;
  outcomeMappings?: OutcomeMappingPayload[];
  explanation?: string;
  worked_example?: WorkedExamplePayload;
  workedExamples?: WorkedExamplePayload[];
  keyTakeaways?: string[];
  estimatedDurationMinutes?: number;
  interactiveActivities?: InteractiveActivityPayload[];
  practiceQuestions?: LessonPracticeQuestionPayload[];
  // Historical expansion provenance metadata
  wave?: number;
  batchId?: string;
  verificationStatus?: string;
  // Question fields
  prompt?: string;
  options?: Record<string, string>;
  correct_option?: string;
  expected_answer?: string;
  answer_explanation?: string;
  math_spec?: Record<string, unknown>;
}

export interface ContentReviewVersion {
  versionNumber: number;
  statusAtSnapshot: ContentReviewStatus;
  wasApproved: boolean;
  contentSnapshot: ContentPayload;
  qualityChecksSnapshot: ContentReviewQualityChecks;
  provenanceSnapshot: ContentReviewProvenance;
  createdBy: string;
  revisionFeedback?: string | null;
  createdAt: string;
}

export interface ContentReviewAuditEntry {
  id: string;
  contentItemId: string;
  versionNumber: number;
  adminId: string;
  adminRole: AdminGovernanceRole;
  action: ContentReviewAuditAction;
  previousStatus: ContentReviewStatus | null;
  newStatus: ContentReviewStatus;
  reason?: string | null;
  contentChanges: Record<string, unknown>;
  timestamp: string;
}

export interface ContentReviewItem {
  id: string;
  itemType: ContentItemType;
  gradeId: string;
  learningArea: string;
  strand: string;
  subStrand: string;
  topicId: string;
  topicTitle: string;
  scopeStatus: 'CROSS_REFERENCED_SCOPE' | 'UNVERIFIED';
  scopeSourceUrls: string[];
  difficulty: string;
  status: ContentReviewStatus;
  currentVersion: number;
  publishedVersion: number | null;
  publishedVersionId: string | null;
  publishedContentHash: string | null;
  content: ContentPayload;
  qualityChecks: ContentReviewQualityChecks;
  provenance: ContentReviewProvenance;
  lastFeedback?: string | null;
  publishedAt?: string | null;
  unpublishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContentReviewOverview {
  totalGenerated: number;
  draftCount: number;
  pendingAdminReview: number;
  revisionRequired: number;
  rejectedCount: number;
  approvedCount: number;
  publishedCount: number;
  archivedCount: number;
  unverifiedTopicsCount: number;
  unverifiedTopics: Array<{ topicId: string; topicTitle: string; gradeId: string; learningArea: string }>;
  facets: {
    grades: string[];
    learningAreas: string[];
    strands: string[];
    subStrands: string[];
    waves?: number[];
    batchIds?: string[];
  };
}
