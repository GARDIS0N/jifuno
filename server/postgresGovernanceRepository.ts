/**
 * Phase G: Production-Quality PostgreSQL / Supabase Repository Adapters
 * for Jifuno's Grades 1–9 Curriculum Governance & Generation Orchestrator.
 *
 * Security & Reliability Guarantees:
 *  - Parameterized Supabase query builders only (zero string-interpolated SQL).
 *  - Honors Postgres RLS when initialized with an admin-scoped JWT client.
 *  - Explicit error handling preserving Postgres SQLSTATE codes (42501, 23505, 23514).
 *  - FAIL-CLOSED in production: never silently falls back to in-memory/mock storage
 *    when NODE_ENV === 'production' and PostgreSQL credentials are absent.
 */

import { SupabaseClient } from '@supabase/supabase-js';
import {
  ContentReviewAuditEntry,
  ContentReviewItem,
  ContentReviewVersion
} from '../src/types/contentReview.js';
import {
  CostLedgerEntry,
  GenerationCheckpointRecord,
  GenerationJobEvent,
  GenerationJobRecord
} from '../src/types/generationOrchestrator.js';
import {
  AcquisitionQueueItem,
  CurriculumInventoryRecord
} from './curriculumInventoryService.js';

export class GovernancePersistenceError extends Error {
  public readonly code: string;
  public readonly httpStatus: number;

  constructor(message: string, code = 'DB_ERROR', httpStatus = 500) {
    super(message);
    this.name = 'GovernancePersistenceError';
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export function mapPostgresError(err: any, context: string): GovernancePersistenceError {
  const pgCode = String(err?.code || 'DB_ERROR');
  const rawMsg = String(err?.message || 'Database operation failed');
  if (pgCode === '42501') {
    return new GovernancePersistenceError(`Access denied (${context}): ${rawMsg}`, '42501', 403);
  }
  if (pgCode === '23505') {
    return new GovernancePersistenceError(`Duplicate conflict (${context}): ${rawMsg}`, '23505', 409);
  }
  if (pgCode === '23514' || pgCode === '23503') {
    return new GovernancePersistenceError(`Governance constraint violation (${context}): ${rawMsg}`, pgCode, 400);
  }
  return new GovernancePersistenceError(`Database error (${context}): ${rawMsg}`, pgCode, 500);
}

/**
 * Enforces fail-closed persistence in production: never allows silent fallback
 * to in-memory or mock storage when NODE_ENV === 'production'.
 */
export function assertProductionPostgresConfigured(
  env: Record<string, string | undefined> = process.env
): { active: boolean; mode: 'POSTGRES' | 'IN_MEMORY_NON_PROD' } {
  const isProd = env.NODE_ENV === 'production';
  const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim();
  const key = (env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || '').trim();
  const configured = /^https?:\/\/[a-z0-9.-]+/i.test(url) && !url.includes('your-project') && key.length > 20;

  if (isProd && !configured) {
    throw new GovernancePersistenceError(
      'PostgreSQL persistence is mandatory in production (NODE_ENV=production). Refusing silent fallback to in-memory storage.',
      'POSTGRES_REQUIRED_IN_PRODUCTION',
      503
    );
  }

  return { active: configured && env.NODE_ENV !== 'test', mode: configured && env.NODE_ENV !== 'test' ? 'POSTGRES' : 'IN_MEMORY_NON_PROD' };
}

/**
 * 1. PostgreSQL Repository Adapter for ContentReviewService
 */
export class PostgresContentReviewRepository {
  constructor(private readonly client: SupabaseClient) {}

  public async listItems(filters?: {
    gradeId?: string;
    learningArea?: string;
    status?: string;
    itemType?: string;
  }): Promise<ContentReviewItem[]> {
    let query = this.client.from('content_review_items').select('*');
    if (filters?.gradeId && filters.gradeId !== 'ALL') query = query.eq('grade_id', filters.gradeId);
    if (filters?.learningArea && filters.learningArea !== 'ALL') query = query.eq('learning_area', filters.learningArea);
    if (filters?.status && filters.status !== 'ALL') query = query.eq('status', filters.status);
    if (filters?.itemType && filters.itemType !== 'ALL') query = query.eq('item_type', filters.itemType);

    const { data, error } = await query;
    if (error) throw mapPostgresError(error, 'content_review_items.select');
    return (data || []).map(mapDbRowToReviewItem);
  }

  public async getItemById(id: string): Promise<ContentReviewItem | null> {
    const { data, error } = await this.client
      .from('content_review_items')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw mapPostgresError(error, 'content_review_items.getById');
    return data ? mapDbRowToReviewItem(data) : null;
  }

  public async upsertItem(item: ContentReviewItem): Promise<ContentReviewItem> {
    const row = mapReviewItemToDbRow(item);
    const { data, error } = await this.client
      .from('content_review_items')
      .upsert(row, { onConflict: 'id' })
      .select('*')
      .single();
    if (error) throw mapPostgresError(error, 'content_review_items.upsert');
    return mapDbRowToReviewItem(data);
  }

  /**
   * Atomic compare-and-swap update guarding against concurrent state/version races.
   * Returns null if the row's status or current_version changed before this update ran.
   */
  public async updateItemOptimistic(
    item: ContentReviewItem,
    expectedStatus: string,
    expectedVersion: number
  ): Promise<ContentReviewItem | null> {
    const row = mapReviewItemToDbRow(item);
    delete row.id;
    const { data, error } = await this.client
      .from('content_review_items')
      .update(row)
      .eq('id', item.id)
      .eq('status', expectedStatus)
      .eq('current_version', expectedVersion)
      .select('*')
      .maybeSingle();
    if (error) throw mapPostgresError(error, 'content_review_items.updateOptimistic');
    return data ? mapDbRowToReviewItem(data) : null;
  }

  public async insertVersionSnapshot(itemId: string, version: ContentReviewVersion): Promise<void> {
    const { error } = await this.client.from('content_review_versions').insert({
      content_item_id: itemId,
      version_number: version.versionNumber,
      status_at_snapshot: version.statusAtSnapshot,
      content_snapshot: version.contentSnapshot,
      quality_checks_snapshot: version.qualityChecksSnapshot,
      provenance_snapshot: version.provenanceSnapshot,
      created_by: version.createdBy,
      revision_feedback: version.revisionFeedback ?? null
    });
    if (error) throw mapPostgresError(error, 'content_review_versions.insert');
  }

  public async insertAuditLog(entry: ContentReviewAuditEntry): Promise<void> {
    const { error } = await this.client.from('content_review_audit_logs').insert({
      content_item_id: entry.contentItemId,
      version_number: entry.versionNumber,
      admin_id: entry.adminId,
      admin_role: entry.adminRole,
      action: entry.action,
      previous_status: entry.previousStatus,
      new_status: entry.newStatus,
      reason: entry.reason ?? null,
      content_changes: entry.contentChanges
    });
    if (error) throw mapPostgresError(error, 'content_review_audit_logs.insert');
  }

  public async hasVersion(itemId: string, versionNumber: number): Promise<boolean> {
    const { data, error } = await this.client
      .from('content_review_versions')
      .select('id')
      .eq('content_item_id', itemId)
      .eq('version_number', versionNumber)
      .maybeSingle();
    if (error) throw mapPostgresError(error, 'content_review_versions.hasVersion');
    return Boolean(data);
  }

  public async listVersions(itemId: string): Promise<ContentReviewVersion[]> {
    const { data, error } = await this.client
      .from('content_review_versions')
      .select('*')
      .eq('content_item_id', itemId)
      .order('version_number', { ascending: true });
    if (error) throw mapPostgresError(error, 'content_review_versions.select');
    return (data || []).map((row: any): ContentReviewVersion => ({
      versionNumber: row.version_number,
      statusAtSnapshot: row.status_at_snapshot,
      wasApproved: row.status_at_snapshot === 'APPROVED' || row.status_at_snapshot === 'PUBLISHED',
      contentSnapshot: row.content_snapshot || {},
      qualityChecksSnapshot: row.quality_checks_snapshot || { checks_passed: false },
      provenanceSnapshot: row.provenance_snapshot || {},
      createdBy: row.created_by || 'system',
      revisionFeedback: row.revision_feedback ?? null,
      createdAt: row.created_at
    }));
  }

  public async listAuditLogs(options?: {
    itemId?: string;
    limit?: number;
  }): Promise<ContentReviewAuditEntry[]> {
    const limit = Math.min(500, Math.max(1, options?.limit ?? 200));
    let query = this.client
      .from('content_review_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (options?.itemId) {
      query = query.eq('content_item_id', options.itemId);
    }
    const { data, error } = await query;
    if (error) throw mapPostgresError(error, 'content_review_audit_logs.select');
    return (data || []).map((row: any): ContentReviewAuditEntry => ({
      id: row.id,
      contentItemId: row.content_item_id,
      versionNumber: row.version_number,
      adminId: row.admin_id,
      adminRole: row.admin_role,
      action: row.action,
      previousStatus: row.previous_status ?? null,
      newStatus: row.new_status,
      reason: row.reason ?? null,
      contentChanges: row.content_changes || {},
      timestamp: row.created_at
    }));
  }

  public async hasVerifiedApprovalAudit(
    itemId: string,
    versionNumber: number,
    reviewerId: string
  ): Promise<boolean> {
    const { data, error } = await this.client
      .from('content_review_audit_logs')
      .select('id')
      .eq('content_item_id', itemId)
      .eq('version_number', versionNumber)
      .eq('action', 'APPROVE')
      .eq('new_status', 'APPROVED')
      .eq('admin_id', reviewerId)
      .limit(1);
    if (error) throw mapPostgresError(error, 'content_review_audit_logs.verifyApproval');
    return Array.isArray(data) && data.length > 0;
  }

  public async findPublishedByContentHash(
    contentHash: string,
    excludeId: string
  ): Promise<string | null> {
    const { data, error } = await this.client
      .from('content_review_items')
      .select('id')
      .eq('status', 'PUBLISHED')
      .eq('published_content_hash', contentHash)
      .neq('id', excludeId)
      .limit(1);
    if (error) throw mapPostgresError(error, 'content_review_items.findDuplicateHash');
    return Array.isArray(data) && data.length > 0 ? data[0].id : null;
  }
}

/**
 * 2. PostgreSQL Repository Adapter for GenerationOrchestratorService
 */
export class PostgresGenerationOrchestratorRepository {
  constructor(private readonly client: SupabaseClient) {}

  public async createJob(job: GenerationJobRecord): Promise<GenerationJobRecord> {
    const { data, error } = await this.client
      .from('content_generation_jobs')
      .insert(mapJobToDbRow(job))
      .select('*')
      .single();
    if (error) throw mapPostgresError(error, 'content_generation_jobs.insert');
    return mapDbRowToJob(data);
  }

  public async claimJobLockAtomic(
    jobId: string,
    workerLockId: string,
    lockExpiresAtIso: string
  ): Promise<boolean> {
    const nowIso = new Date().toISOString();
    const { data, error } = await this.client
      .from('content_generation_jobs')
      .update({
        status: 'RUNNING',
        worker_lock_id: workerLockId,
        lock_expires_at: lockExpiresAtIso,
        last_activity_at: nowIso
      })
      .eq('id', jobId)
      .in('status', ['QUEUED', 'RUNNING'])
      .or(`worker_lock_id.is.null,lock_expires_at.lte.${nowIso}`)
      .select('id');
    if (error) throw mapPostgresError(error, 'content_generation_jobs.claimLock');
    return Array.isArray(data) && data.length === 1;
  }

  public async upsertCheckpointIdempotent(cp: GenerationCheckpointRecord): Promise<void> {
    const { error } = await this.client.from('content_generation_checkpoints').upsert(
      {
        job_id: cp.jobId,
        inventory_record_id: cp.inventoryRecordId,
        idempotency_key: cp.idempotencyKey,
        status: cp.status,
        worker_lock_id: cp.workerLockId,
        lock_expires_at: cp.lockExpiresAt,
        retry_count: cp.retryCount,
        qa_passed: cp.qaPassed,
        qa_report: cp.qaReport,
        provenance: cp.provenance,
        curriculum_verification_status: cp.curriculumVerificationStatus,
        content_version: cp.contentVersion,
        generated_item_ids: cp.generatedItemIds,
        error_message: cp.errorMessage
      },
      { onConflict: 'idempotency_key' }
    );
    if (error) throw mapPostgresError(error, 'content_generation_checkpoints.upsert');
  }

  public async insertCostLedgerEntry(entry: CostLedgerEntry): Promise<void> {
    const { error } = await this.client.from('content_generation_cost_ledger').insert({
      job_id: entry.jobId,
      generation_unit_key: entry.generationUnitKey,
      provider: entry.provider,
      model: entry.model,
      input_tokens: entry.inputTokens,
      output_tokens: entry.outputTokens,
      actual_cost_usd: entry.actualCostUsd,
      estimated_cost_usd: entry.estimatedCostUsd,
      cost_basis: entry.costBasis,
      currency: entry.currency
    });
    if (error) throw mapPostgresError(error, 'content_generation_cost_ledger.insert');
  }

  public async insertJobEvent(evt: GenerationJobEvent): Promise<void> {
    const { error } = await this.client.from('content_generation_events').insert({
      job_id: evt.jobId,
      unit_key: evt.unitKey,
      event_type: evt.eventType,
      actor_id: evt.actorId,
      message: evt.message,
      metadata: evt.metadata
    });
    if (error) throw mapPostgresError(error, 'content_generation_events.insert');
  }
}

/**
 * 3. PostgreSQL Repository Adapter for Curriculum Inventory & Acquisition Queue
 */
export class PostgresCurriculumInventoryRepository {
  constructor(private readonly client: SupabaseClient) {}

  public async upsertInventoryRecord(record: CurriculumInventoryRecord): Promise<void> {
    const { error } = await this.client
      .from('curriculum_inventory_records')
      .upsert(record, { onConflict: 'id' });
    if (error) throw mapPostgresError(error, 'curriculum_inventory_records.upsert');
  }

  public async listInventoryRecords(filters?: {
    gradeId?: string;
    learningAreaCode?: string;
    verificationStatus?: string;
    track?: string;
  }): Promise<CurriculumInventoryRecord[]> {
    const all: CurriculumInventoryRecord[] = [];
    const pageSize = 1000;
    let from = 0;
    while (true) {
      let query = this.client
        .from('curriculum_inventory_records')
        .select('*')
        .order('id', { ascending: true })
        .range(from, from + pageSize - 1);
      if (filters?.gradeId && filters.gradeId !== 'ALL') query = query.eq('grade_id', filters.gradeId);
      if (filters?.learningAreaCode && filters.learningAreaCode !== 'ALL') {
        query = query.eq('learning_area_code', filters.learningAreaCode);
      }
      if (filters?.verificationStatus && filters.verificationStatus !== 'ALL') {
        query = query.eq('verification_status', filters.verificationStatus);
      }
      if (filters?.track && filters.track !== 'ALL') query = query.eq('track', filters.track);

      const { data, error } = await query;
      if (error) throw mapPostgresError(error, 'curriculum_inventory_records.select');
      const batch = (data || []) as CurriculumInventoryRecord[];
      all.push(...batch);
      if (batch.length < pageSize) break;
      from += pageSize;
    }
    return all;
  }

  public async listAcquisitionQueue(gradeId?: string): Promise<AcquisitionQueueItem[]> {
    let query = this.client.from('curriculum_acquisition_queue').select('*');
    if (gradeId && gradeId !== 'ALL') query = query.eq('grade_id', gradeId);
    const { data, error } = await query;
    if (error) throw mapPostgresError(error, 'curriculum_acquisition_queue.select');
    return (data || []) as AcquisitionQueueItem[];
  }
}

/**
 * 4. Strictly PUBLISHED-Only PostgreSQL Repository Adapter for Learner Delivery
 */
export class PostgresLearnerPublishedRepository {
  constructor(private readonly client: SupabaseClient) {}

  public async listPublishedItems(itemType: 'LESSON' | 'QUESTION', gradeId?: string): Promise<ContentReviewItem[]> {
    let query = this.client
      .from('content_review_items')
      .select('*')
      .eq('status', 'PUBLISHED')
      .eq('item_type', itemType)
      .eq('checks_passed', true)
      .not('published_version_id', 'is', null)
      .not('reviewer_id', 'is', null);

    if (gradeId) query = query.eq('grade_id', gradeId);
    const { data, error } = await query;
    if (error) throw mapPostgresError(error, 'learner_published.select');
    return (data || []).map(mapDbRowToReviewItem);
  }
}

// --- Row Mappers ---

function mapReviewItemToDbRow(item: ContentReviewItem): Record<string, unknown> {
  return {
    id: item.id,
    item_type: item.itemType,
    grade_id: item.gradeId,
    learning_area: item.learningArea,
    strand: item.strand,
    sub_strand: item.subStrand,
    topic_id: item.topicId,
    topic_title: item.topicTitle,
    scope_status: item.scopeStatus,
    difficulty: item.difficulty,
    status: item.status,
    current_version: item.currentVersion,
    published_version: item.publishedVersion,
    published_version_id: item.publishedVersionId,
    published_content_hash: item.publishedContentHash,
    content_payload: item.content,
    quality_checks: item.qualityChecks,
    checks_passed: item.qualityChecks.checks_passed,
    source_ids: item.provenance.source_ids,
    scope_use_only: item.provenance.scope_use_only,
    licence: item.provenance.licence,
    author_type: item.provenance.author_type,
    generation_date: item.provenance.generation_date,
    model: item.provenance.model,
    reviewer_id: item.provenance.reviewer,
    last_feedback: item.lastFeedback ?? null,
    published_at: item.publishedAt ?? null,
    unpublished_at: item.unpublishedAt ?? null
  };
}

function mapDbRowToReviewItem(row: any): ContentReviewItem {
  return {
    id: row.id,
    itemType: row.item_type,
    gradeId: row.grade_id,
    learningArea: row.learning_area,
    strand: row.strand,
    subStrand: row.sub_strand || '',
    topicId: row.topic_id,
    topicTitle: row.topic_title,
    scopeStatus: row.scope_status,
    scopeSourceUrls: [],
    difficulty: row.difficulty || 'CORE',
    status: row.status,
    currentVersion: row.current_version,
    publishedVersion: row.published_version ?? null,
    publishedVersionId: row.published_version_id ?? null,
    publishedContentHash: row.published_content_hash ?? null,
    content: row.content_payload || {},
    qualityChecks: row.quality_checks || { checks_passed: Boolean(row.checks_passed) },
    provenance: {
      source_ids: row.source_ids || [],
      scope_use_only: row.scope_use_only !== false,
      licence: row.licence || 'JIFUNO-ORIGINAL',
      author_type: row.author_type || 'ai_generated',
      generation_date: row.generation_date,
      model: row.model,
      reviewer: row.reviewer_id ?? null,
      status: row.status
    },
    lastFeedback: row.last_feedback ?? null,
    publishedAt: row.published_at ?? null,
    unpublishedAt: row.unpublished_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapJobToDbRow(job: GenerationJobRecord): Record<string, unknown> {
  return {
    id: job.id,
    scope_dedup_key: job.scopeDedupKey,
    grade_id: job.gradeId,
    learning_area_code: job.learningAreaCode,
    strand_code: job.strandCode,
    sub_strand_code: job.subStrandCode,
    inventory_record_ids: job.inventoryRecordIds,
    status: job.status,
    total_expected_units: job.totalExpectedUnits,
    completed_units: job.completedUnits,
    failed_units: job.failedUnits,
    pending_units: job.pendingUnits,
    retry_count: job.retryCount,
    batch_size: job.batchSize,
    max_concurrency: job.maxConcurrency,
    max_retries: job.maxRetries,
    unit_timeout_ms: job.unitTimeoutMs,
    backoff_base_ms: job.backoffBaseMs,
    dry_run: job.dryRun,
    paid_authorized: job.paidAuthorized,
    provider: job.provider,
    model: job.model,
    job_budget_usd: job.jobBudgetUsd,
    monthly_budget_usd: job.monthlyBudgetUsd,
    estimated_cost_usd: job.estimatedCostUsd,
    actual_cost_usd: job.actualCostUsd,
    worker_lock_id: job.workerLockId,
    lock_expires_at: job.lockExpiresAt,
    created_by_admin_id: job.createdByAdminId,
    error_details: job.errorDetails,
    started_at: job.startedAt,
    last_activity_at: job.lastActivityAt,
    completed_at: job.completedAt
  };
}

function mapDbRowToJob(row: any): GenerationJobRecord {
  return {
    id: row.id,
    scopeDedupKey: row.scope_dedup_key,
    gradeId: row.grade_id ?? null,
    learningAreaCode: row.learning_area_code ?? null,
    strandCode: row.strand_code ?? null,
    subStrandCode: row.sub_strand_code ?? null,
    inventoryRecordIds: row.inventory_record_ids || [],
    status: row.status,
    totalExpectedUnits: row.total_expected_units,
    completedUnits: row.completed_units,
    failedUnits: row.failed_units,
    pendingUnits: row.pending_units,
    retryCount: row.retry_count,
    batchSize: row.batch_size,
    maxConcurrency: row.max_concurrency,
    maxRetries: row.max_retries,
    unitTimeoutMs: row.unit_timeout_ms,
    backoffBaseMs: row.backoff_base_ms,
    dryRun: Boolean(row.dry_run),
    paidAuthorized: Boolean(row.paid_authorized),
    provider: row.provider,
    model: row.model,
    jobBudgetUsd: Number(row.job_budget_usd || 0),
    monthlyBudgetUsd: Number(row.monthly_budget_usd || 0),
    estimatedCostUsd: Number(row.estimated_cost_usd || 0),
    actualCostUsd: row.actual_cost_usd === null || row.actual_cost_usd === undefined ? null : Number(row.actual_cost_usd),
    workerLockId: row.worker_lock_id ?? null,
    lockExpiresAt: row.lock_expires_at ?? null,
    createdByAdminId: row.created_by_admin_id,
    errorDetails: row.error_details ?? null,
    startedAt: row.started_at ?? null,
    lastActivityAt: row.last_activity_at,
    completedAt: row.completed_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
