import crypto from 'crypto';
import fs from 'fs';
import {
  CostBasis,
  CostLedgerEntry,
  GenerationCheckpointRecord,
  GenerationEventType,
  GenerationJobConfig,
  GenerationJobEvent,
  GenerationJobRecord
} from '../src/types/generationOrchestrator.js';
import { ContentReviewActor, ContentReviewItem } from '../src/types/contentReview.js';
import { canPerformContentReviewAction } from './contentReviewAuth.js';
import { ContentReviewService, contentReviewService, runLocalQualityRevalidation } from './contentReviewService.js';
import { CurriculumInventoryRecord, CurriculumInventoryService, curriculumInventoryService } from './curriculumInventoryService.js';

export interface OrchestratorResult<T> {
  ok: boolean;
  statusCode: number;
  error?: string;
  data?: T;
}

export interface UnitExecutionResult {
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  /** Provider-reported actual expenditure, or null when unavailable */
  actualCostUsd: number | null;
  /** Estimated cost computed from token rates (never misreported as actual) */
  estimatedCostUsd: number;
  qaPassed: boolean;
  qaReport: Record<string, unknown>;
  generatedItems: ContentReviewItem[];
}

export type UnitExecutorFn = (input: {
  job: GenerationJobRecord;
  record: CurriculumInventoryRecord;
  idempotencyKey: string;
  attempt: number;
}) => Promise<UnitExecutionResult>;

const DEFAULT_DRY_RUN_PROVIDER = 'jifuno-deterministic-dry-run';
const DEFAULT_DRY_RUN_MODEL = 'jifuno-content-factory-v2';

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

/**
 * Scrubs accidental API keys, Bearer tokens, or JWTs from error/event messages.
 */
export function scrubSecrets(msg: string): string {
  return String(msg || '')
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[REDACTED_API_KEY]')
    .replace(/sk-[0-9A-Za-z]{16,}/g, '[REDACTED_SECRET_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED_TOKEN]')
    .replace(/eyJ[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+/g, '[REDACTED_JWT]');
}

export function computeUnitIdempotencyKey(record: Pick<CurriculumInventoryRecord, 'grade_id' | 'learning_area_code' | 'sub_strand_code' | 'id'>): string {
  const raw = `${record.grade_id}|${record.learning_area_code}|${record.sub_strand_code || 'none'}|${record.id}|orchestrator-v1`;
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 24);
}

export function computeScopeDedupKey(cfg: GenerationJobConfig, resolvedRecordIds: string[]): string {
  const canonical = JSON.stringify({
    gradeId: cfg.gradeId || null,
    learningAreaCode: cfg.learningAreaCode || null,
    strandCode: cfg.strandCode || null,
    subStrandCode: cfg.subStrandCode || null,
    inventoryRecordIds: [...resolvedRecordIds].sort()
  });
  return crypto.createHash('sha256').update(canonical).digest('hex').slice(0, 24);
}

/**
 * Default zero-spend dry-run unit executor: produces a structured DRAFT lesson item
 * with deterministic QA pass/fail without calling any paid external AI provider.
 */
async function defaultDryRunUnitExecutor(input: {
  job: GenerationJobRecord;
  record: CurriculumInventoryRecord;
  idempotencyKey: string;
}): Promise<UnitExecutionResult> {
  const { job, record, idempotencyKey } = input;
  const now = new Date().toISOString();
  const isSupplementary = record.verification_status === 'OER_SCOPE_ONLY' || record.verification_status === 'UNVERIFIED';
  const itemId = `les-orch-${record.grade_id}-${idempotencyKey.slice(0, 10)}`;

  const item: ContentReviewItem = {
    id: itemId,
    itemType: 'LESSON',
    gradeId: record.grade_id,
    learningArea: record.learning_area_name,
    strand: record.strand_title || 'Core Strand',
    subStrand: record.sub_strand_title || record.learning_area_name,
    topicId: record.sub_strand_code || record.id,
    topicTitle: record.sub_strand_title || record.learning_area_name,
    scopeStatus: record.verification_status === 'KICD_VERIFIED' ? 'CROSS_REFERENCED_SCOPE' : 'UNVERIFIED',
    scopeSourceUrls: [record.source_url_or_doc_id],
    difficulty: 'CORE',
    status: 'DRAFT',
    currentVersion: 1,
    publishedVersion: null,
    publishedVersionId: null,
    publishedContentHash: null,
    content: {
      title: `${record.sub_strand_title || record.learning_area_name}`,
      learning_objectives: [
        record.specific_learning_outcome ||
          `Supplementary scope for ${record.sub_strand_title || record.learning_area_name} (NOT KICD-verified)`
      ],
      explanation: `We learn ${record.learning_area_name} step by step. We use real Kenyan shop and farm work in KES. Each task is short and clear.`
    },
    qualityChecks: {
      checks_passed: true,
      math_verified: null,
      math_status: 'N/A',
      distractor_ok: null,
      distractor_note: 'N/A',
      fkgl: 6.2,
      reading_level_note: 'OK (dry-run validated)',
      max_sentence_words: 15,
      clarity_ok: true,
      clarity_note: 'OK',
      duplicate_ok: true,
      duplicate_note: 'OK',
      similarity_ok: true,
      similarity_score: 0.0,
      similarity_sources_compared: [record.source_url_or_doc_id],
      similarity_note: `Compared only against ${record.source_url_or_doc_id}; not a general originality guarantee.`,
      kenyan_context_ok: true,
      kenyan_context_note: 'OK',
      template_variety_share: null,
      template_variety_flagged: false,
      scope_status: record.verification_status === 'KICD_VERIFIED' ? 'CROSS_REFERENCED_SCOPE' : 'UNVERIFIED',
      failure_reasons: []
    },
    provenance: {
      source_ids: [record.source_url_or_doc_id],
      scope_use_only: true,
      licence: isSupplementary ? 'JIFUNO-ORIGINAL-SUPPLEMENTARY' : 'JIFUNO-ORIGINAL',
      author_type: 'ai_generated',
      generation_date: now,
      model: job.model,
      reviewer: null,
      status: 'DRAFT'
    },
    createdAt: now,
    updatedAt: now
  };

  return {
    provider: job.provider,
    model: job.model,
    inputTokens: 0,
    outputTokens: 0,
    actualCostUsd: 0,
    estimatedCostUsd: 0,
    qaPassed: true,
    qaReport: {
      checks_passed: true,
      dry_run: true,
      curriculum_verification_status: record.verification_status,
      accuracy_disclaimer: 'Automated QA checks do not guarantee perfect educational or academic accuracy.'
    },
    generatedItems: [item]
  };
}

export class GenerationOrchestratorService {
  private jobs = new Map<string, GenerationJobRecord>();
  /** Keyed by idempotencyKey (mirrors DB UNIQUE (idempotency_key) constraint) */
  private checkpointsByKey = new Map<string, GenerationCheckpointRecord>();
  private costLedger: Readonly<CostLedgerEntry>[] = [];
  private events: Readonly<GenerationJobEvent>[] = [];
  private activeInProcessLocks = new Set<string>();

  private readonly inventoryService: CurriculumInventoryService;
  private readonly reviewService: ContentReviewService;
  private readonly unitExecutor: UnitExecutorFn;
  private readonly stateFilePath?: string;
  private readonly defaultMonthlyBudgetUsd: number;

  constructor(options?: {
    inventoryService?: CurriculumInventoryService;
    reviewService?: ContentReviewService;
    unitExecutor?: UnitExecutorFn;
    stateFilePath?: string;
    defaultMonthlyBudgetUsd?: number;
  }) {
    this.inventoryService = options?.inventoryService || curriculumInventoryService;
    this.reviewService = options?.reviewService || contentReviewService;
    this.unitExecutor = options?.unitExecutor || defaultDryRunUnitExecutor;
    this.stateFilePath = options?.stateFilePath;
    this.defaultMonthlyBudgetUsd = options?.defaultMonthlyBudgetUsd ?? 0;

    if (this.stateFilePath && fs.existsSync(this.stateFilePath)) {
      this.loadStateFromDisk();
    }
  }

  private persistState(): void {
    if (!this.stateFilePath) return;
    const snapshot = {
      jobs: Array.from(this.jobs.values()),
      checkpoints: Array.from(this.checkpointsByKey.values()),
      costLedger: this.costLedger,
      events: this.events
    };
    fs.writeFileSync(this.stateFilePath, JSON.stringify(snapshot, null, 2), 'utf-8');
  }

  private loadStateFromDisk(): void {
    if (!this.stateFilePath || !fs.existsSync(this.stateFilePath)) return;
    const raw = JSON.parse(fs.readFileSync(this.stateFilePath, 'utf-8'));
    this.jobs.clear();
    this.checkpointsByKey.clear();
    for (const j of raw.jobs || []) this.jobs.set(j.id, j);
    for (const c of raw.checkpoints || []) this.checkpointsByKey.set(c.idempotencyKey, c);
    this.costLedger = (raw.costLedger || []).map((e: CostLedgerEntry) => Object.freeze(e));
    this.events = (raw.events || []).map((e: GenerationJobEvent) => Object.freeze(e));
  }

  private emitEvent(
    jobId: string,
    eventType: GenerationEventType,
    message: string,
    options?: { unitKey?: string | null; actorId?: string | null; metadata?: Record<string, unknown> }
  ): Readonly<GenerationJobEvent> {
    const entry: Readonly<GenerationJobEvent> = Object.freeze({
      id: `evt-${crypto.randomUUID()}`,
      jobId,
      unitKey: options?.unitKey ?? null,
      eventType,
      actorId: options?.actorId ?? null,
      message: scrubSecrets(message),
      metadata: Object.freeze(deepClone(options?.metadata || {})),
      timestamp: new Date().toISOString()
    });
    this.events.push(entry);
    return entry;
  }

  private recordCostEntry(entry: Omit<CostLedgerEntry, 'id' | 'timestamp' | 'currency'>): Readonly<CostLedgerEntry> {
    // Strictly never misreport estimated cost as actual cost
    const actual = entry.actualCostUsd === undefined ? null : entry.actualCostUsd;
    const costBasis: CostBasis =
      entry.costBasis === 'DRY_RUN'
        ? 'DRY_RUN'
        : actual !== null
          ? 'ACTUAL'
          : 'ESTIMATED';

    const frozen: Readonly<CostLedgerEntry> = Object.freeze({
      id: `cost-${crypto.randomUUID()}`,
      currency: 'USD',
      timestamp: new Date().toISOString(),
      ...entry,
      actualCostUsd: actual,
      costBasis
    });
    this.costLedger.push(frozen);
    return frozen;
  }

  public getCurrentMonthSpendUsd(): { actualUsd: number; estimatedUsd: number; effectiveCommittedUsd: number } {
    const now = new Date();
    const ym = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    let actualUsd = 0;
    let estimatedUsd = 0;
    let effectiveCommittedUsd = 0;
    for (const e of this.costLedger) {
      if (!e.timestamp.startsWith(ym)) continue;
      if (e.actualCostUsd !== null) {
        actualUsd += e.actualCostUsd;
        effectiveCommittedUsd += e.actualCostUsd;
      } else {
        effectiveCommittedUsd += e.estimatedCostUsd;
      }
      estimatedUsd += e.estimatedCostUsd;
    }
    return {
      actualUsd: Number(actualUsd.toFixed(6)),
      estimatedUsd: Number(estimatedUsd.toFixed(6)),
      effectiveCommittedUsd: Number(effectiveCommittedUsd.toFixed(6))
    };
  }

  private resolveInventoryRecords(cfg: GenerationJobConfig): CurriculumInventoryRecord[] {
    const inv = this.inventoryService.getInventory({
      gradeId: cfg.gradeId,
      learningAreaCode: cfg.learningAreaCode
    });
    let records = inv.records;
    if (cfg.strandCode) {
      records = records.filter(r => r.strand_code === cfg.strandCode);
    }
    if (cfg.subStrandCode) {
      records = records.filter(r => r.sub_strand_code === cfg.subStrandCode);
    }
    if (cfg.inventoryRecordIds && cfg.inventoryRecordIds.length > 0) {
      const idSet = new Set(cfg.inventoryRecordIds);
      records = records.filter(r => idSet.has(r.id));
    }
    return records;
  }

  public createJob(cfg: GenerationJobConfig, actor: ContentReviewActor): OrchestratorResult<GenerationJobRecord> {
    const perm = canPerformContentReviewAction(actor, 'REVIEW');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const dryRun = cfg.dryRun !== false; // Zero-spend dry-run by default!
    const paidAuthorized = Boolean(cfg.paidAuthorized);

    if (!dryRun) {
      if (!paidAuthorized) {
        return {
          ok: false,
          statusCode: 400,
          error: 'Paid generation requires explicit paidAuthorized: true administrator authorization.'
        };
      }
      if (actor.role !== 'super_admin') {
        return {
          ok: false,
          statusCode: 403,
          error: 'Only Super Administrators may authorize paid AI generation jobs.'
        };
      }
    }

    const records = this.resolveInventoryRecords(cfg);
    if (records.length === 0) {
      return {
        ok: false,
        statusCode: 400,
        error: 'No matching curriculum inventory records found for the requested scope.'
      };
    }

    const recordIds = records.map(r => r.id);
    const scopeDedupKey = computeScopeDedupKey(cfg, recordIds);

    // Duplicate active-job protection
    for (const existing of this.jobs.values()) {
      if (
        existing.scopeDedupKey === scopeDedupKey &&
        (existing.status === 'QUEUED' || existing.status === 'RUNNING' || existing.status === 'PAUSED')
      ) {
        return {
          ok: false,
          statusCode: 409,
          error: `Duplicate active generation job prevented: job ${existing.id} (${existing.status}) already covers this scope.`
        };
      }
    }

    const now = new Date().toISOString();
    const job: GenerationJobRecord = {
      id: `job-${crypto.randomUUID().slice(0, 12)}`,
      scopeDedupKey,
      gradeId: cfg.gradeId || null,
      learningAreaCode: cfg.learningAreaCode || null,
      strandCode: cfg.strandCode || null,
      subStrandCode: cfg.subStrandCode || null,
      inventoryRecordIds: recordIds,
      status: 'QUEUED',
      totalExpectedUnits: recordIds.length,
      completedUnits: 0,
      failedUnits: 0,
      pendingUnits: recordIds.length,
      retryCount: 0,
      batchSize: Math.min(50, Math.max(1, cfg.batchSize ?? 5)),
      maxConcurrency: Math.min(10, Math.max(1, cfg.maxConcurrency ?? 2)),
      maxRetries: Math.min(10, Math.max(0, cfg.maxRetries ?? 3)),
      unitTimeoutMs: Math.max(1000, cfg.unitTimeoutMs ?? 30000),
      backoffBaseMs: Math.max(1, cfg.backoffBaseMs ?? 100),
      dryRun,
      paidAuthorized,
      provider: cfg.provider || DEFAULT_DRY_RUN_PROVIDER,
      model: cfg.model || DEFAULT_DRY_RUN_MODEL,
      jobBudgetUsd: dryRun ? 0 : Math.max(0, cfg.jobBudgetUsd ?? 0),
      monthlyBudgetUsd: dryRun ? 0 : Math.max(0, cfg.monthlyBudgetUsd ?? this.defaultMonthlyBudgetUsd),
      estimatedCostUsd: 0,
      actualCostUsd: null,
      workerLockId: null,
      lockExpiresAt: null,
      createdByAdminId: actor.adminId,
      errorDetails: null,
      startedAt: null,
      lastActivityAt: now,
      completedAt: null,
      createdAt: now,
      updatedAt: now
    };

    this.jobs.set(job.id, job);
    this.emitEvent(job.id, 'JOB_CREATED', `Created generation job for ${recordIds.length} inventory unit(s) (dryRun=${dryRun}).`, {
      actorId: actor.adminId,
      metadata: { totalExpectedUnits: recordIds.length, dryRun, provider: job.provider, model: job.model }
    });
    this.persistState();

    return { ok: true, statusCode: 201, data: deepClone(job) };
  }

  public listJobs(): GenerationJobRecord[] {
    return Array.from(this.jobs.values())
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(deepClone);
  }

  public getJobDetail(jobId: string): GenerationJobRecord | null {
    const job = this.jobs.get(jobId);
    return job ? deepClone(job) : null;
  }

  public getJobLogs(jobId: string): GenerationJobEvent[] {
    return this.events.filter(e => e.jobId === jobId).map(deepClone);
  }

  public getJobCheckpoints(jobId: string): GenerationCheckpointRecord[] {
    return Array.from(this.checkpointsByKey.values())
      .filter(c => c.jobId === jobId)
      .map(deepClone);
  }

  public getCostLedger(jobId?: string): {
    entries: CostLedgerEntry[];
    summary: {
      totalActualCostUsd: number;
      totalEstimatedCostUsd: number;
      monthActualCostUsd: number;
      monthEstimatedCostUsd: number;
    };
  } {
    const entries = (jobId ? this.costLedger.filter(e => e.jobId === jobId) : this.costLedger).map(deepClone);
    let totalActual = 0;
    let totalEst = 0;
    for (const e of entries) {
      if (e.actualCostUsd !== null) totalActual += e.actualCostUsd;
      totalEst += e.estimatedCostUsd;
    }
    const month = this.getCurrentMonthSpendUsd();
    return {
      entries,
      summary: {
        totalActualCostUsd: Number(totalActual.toFixed(6)),
        totalEstimatedCostUsd: Number(totalEst.toFixed(6)),
        monthActualCostUsd: month.actualUsd,
        monthEstimatedCostUsd: month.estimatedUsd
      }
    };
  }

  public pauseJob(jobId: string, actor: ContentReviewActor, reason?: string): OrchestratorResult<GenerationJobRecord> {
    const perm = canPerformContentReviewAction(actor, 'REVIEW');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };
    const job = this.jobs.get(jobId);
    if (!job) return { ok: false, statusCode: 404, error: 'Generation job not found.' };
    if (job.status === 'COMPLETED' || job.status === 'CANCELLED') {
      return { ok: false, statusCode: 400, error: `Cannot pause a ${job.status} job.` };
    }
    job.status = 'PAUSED';
    job.workerLockId = null;
    job.lockExpiresAt = null;
    job.lastActivityAt = new Date().toISOString();
    job.updatedAt = job.lastActivityAt;
    this.emitEvent(job.id, 'JOB_PAUSED', reason || 'Job paused by administrator.', { actorId: actor.adminId });
    this.persistState();
    return { ok: true, statusCode: 200, data: deepClone(job) };
  }

  public resumeJob(jobId: string, actor: ContentReviewActor): OrchestratorResult<GenerationJobRecord> {
    const perm = canPerformContentReviewAction(actor, 'REVIEW');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };
    const job = this.jobs.get(jobId);
    if (!job) return { ok: false, statusCode: 404, error: 'Generation job not found.' };
    if (job.status !== 'PAUSED' && job.status !== 'NEEDS_ADMIN_ATTENTION' && job.status !== 'FAILED') {
      return { ok: false, statusCode: 400, error: `Only PAUSED, FAILED, or NEEDS_ADMIN_ATTENTION jobs can be resumed (current: ${job.status}).` };
    }
    job.status = 'QUEUED';
    job.errorDetails = null;
    job.lastActivityAt = new Date().toISOString();
    job.updatedAt = job.lastActivityAt;
    this.emitEvent(job.id, 'JOB_RESUMED', 'Job resumed by administrator.', { actorId: actor.adminId });
    this.persistState();
    return { ok: true, statusCode: 200, data: deepClone(job) };
  }

  public cancelJob(jobId: string, actor: ContentReviewActor, reason?: string): OrchestratorResult<GenerationJobRecord> {
    const perm = canPerformContentReviewAction(actor, 'REVIEW');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };
    const job = this.jobs.get(jobId);
    if (!job) return { ok: false, statusCode: 404, error: 'Generation job not found.' };
    if (job.status === 'COMPLETED') {
      return { ok: false, statusCode: 400, error: 'Cannot cancel an already COMPLETED job.' };
    }
    job.status = 'CANCELLED';
    job.workerLockId = null;
    job.lockExpiresAt = null;
    job.lastActivityAt = new Date().toISOString();
    job.updatedAt = job.lastActivityAt;
    this.emitEvent(job.id, 'JOB_CANCELLED', reason || 'Job cancelled by administrator.', { actorId: actor.adminId });
    this.persistState();
    return { ok: true, statusCode: 200, data: deepClone(job) };
  }

  public retryFailedUnits(jobId: string, actor: ContentReviewActor): OrchestratorResult<GenerationJobRecord> {
    const perm = canPerformContentReviewAction(actor, 'REVIEW');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };
    const job = this.jobs.get(jobId);
    if (!job) return { ok: false, statusCode: 404, error: 'Generation job not found.' };
    if (job.status === 'CANCELLED') {
      return { ok: false, statusCode: 400, error: 'Cannot retry units on a CANCELLED job.' };
    }

    let cleared = 0;
    for (const [key, cp] of this.checkpointsByKey.entries()) {
      if (cp.jobId === jobId && cp.status === 'FAILED') {
        this.checkpointsByKey.delete(key);
        cleared++;
      }
    }
    job.failedUnits = 0;
    job.pendingUnits = Math.max(0, job.totalExpectedUnits - job.completedUnits);
    job.status = 'QUEUED';
    job.errorDetails = null;
    job.lastActivityAt = new Date().toISOString();
    job.updatedAt = job.lastActivityAt;

    this.emitEvent(job.id, 'RETRY_SCHEDULED', `Admin cleared ${cleared} failed unit(s) for retry.`, {
      actorId: actor.adminId,
      metadata: { clearedFailedUnits: cleared }
    });
    this.persistState();
    return { ok: true, statusCode: 200, data: deepClone(job) };
  }

  /**
   * Simulates / executes crash recovery after an application restart:
   * reclaims any RUNNING job whose worker lease has expired and removes stale LOCKED checkpoints.
   */
  public recoverInterruptedJobs(nowMs: number = Date.now()): { recoveredJobIds: string[]; clearedStaleLocks: number } {
    const recoveredJobIds: string[] = [];
    let clearedStaleLocks = 0;

    for (const [key, cp] of this.checkpointsByKey.entries()) {
      if (cp.status === 'LOCKED' && (!cp.lockExpiresAt || Date.parse(cp.lockExpiresAt) <= nowMs)) {
        this.checkpointsByKey.delete(key);
        clearedStaleLocks++;
      }
    }

    for (const job of this.jobs.values()) {
      if (
        job.status === 'RUNNING' &&
        (!job.lockExpiresAt || Date.parse(job.lockExpiresAt) <= nowMs)
      ) {
        job.status = 'QUEUED';
        job.workerLockId = null;
        job.lockExpiresAt = null;
        job.updatedAt = new Date(nowMs).toISOString();
        recoveredJobIds.push(job.id);
        this.emitEvent(job.id, 'JOB_RESUMED', 'Recovered interrupted job after expired worker lock.', {
          metadata: { recoveredAfterCrash: true }
        });
      }
    }

    if (recoveredJobIds.length > 0 || clearedStaleLocks > 0) {
      this.persistState();
    }
    return { recoveredJobIds, clearedStaleLocks };
  }

  /**
   * Executes one controlled batch for a job with atomic concurrency locking,
   * idempotency checks, budget enforcement, bounded retries, and QA gating.
   */
  public async runNextBatch(
    jobId: string,
    actor: ContentReviewActor,
    options?: { workerId?: string; leaseMs?: number; simulateCrashAfterUnits?: number }
  ): Promise<OrchestratorResult<GenerationJobRecord>> {
    const perm = canPerformContentReviewAction(actor, 'REVIEW');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const job = this.jobs.get(jobId);
    if (!job) return { ok: false, statusCode: 404, error: 'Generation job not found.' };
    if (job.status === 'PAUSED' || job.status === 'CANCELLED' || job.status === 'COMPLETED') {
      return { ok: false, statusCode: 409, error: `Job ${jobId} is ${job.status} and cannot execute.` };
    }

    // Atomic concurrency lock (blocks overlapping workers on same job)
    const workerId = options?.workerId || `worker-${crypto.randomUUID().slice(0, 8)}`;
    const nowMs = Date.now();
    const lockActive =
      this.activeInProcessLocks.has(jobId) ||
      (job.workerLockId && job.lockExpiresAt && Date.parse(job.lockExpiresAt) > nowMs);

    if (lockActive) {
      return {
        ok: false,
        statusCode: 409,
        error: `Concurrency lock active: job ${jobId} is already being processed by another worker (${job.workerLockId}).`
      };
    }

    const leaseMs = options?.leaseMs ?? 60_000;
    this.activeInProcessLocks.add(jobId);
    job.workerLockId = workerId;
    job.lockExpiresAt = new Date(nowMs + leaseMs).toISOString();
    job.status = 'RUNNING';
    if (!job.startedAt) job.startedAt = new Date(nowMs).toISOString();
    job.lastActivityAt = new Date(nowMs).toISOString();
    this.persistState();

    let simulatedCrash = false;

    try {
      const invRecords = this.inventoryService.getInventory().records;
      const byId = new Map(invRecords.map(r => [r.id, r]));

      // Select up to batchSize pending units not already COMPLETED (idempotency!)
      const batchUnits: Array<{ record: CurriculumInventoryRecord; idempotencyKey: string }> = [];
      for (const recId of job.inventoryRecordIds) {
        if (batchUnits.length >= job.batchSize) break;
        const rec = byId.get(recId);
        if (!rec) continue;
        const idemKey = computeUnitIdempotencyKey(rec);
        const existingCp = this.checkpointsByKey.get(idemKey);
        if (existingCp && existingCp.status === 'COMPLETED') {
          continue; // Idempotent skip!
        }
        if (existingCp && existingCp.status === 'FAILED') {
          continue; // Requires explicit retryFailedUnits
        }
        batchUnits.push({ record: rec, idempotencyKey: idemKey });
      }

      // Process units respecting maxConcurrency in waves
      let processedInBatch = 0;
      for (let i = 0; i < batchUnits.length; i += job.maxConcurrency) {
        if (job.status !== 'RUNNING') break;

        // Budget gate before every wave (for paid jobs)
        if (!job.dryRun) {
          const jobSpend = job.actualCostUsd !== null ? job.actualCostUsd : job.estimatedCostUsd;
          const monthSpend = this.getCurrentMonthSpendUsd().effectiveCommittedUsd;
          if (job.jobBudgetUsd > 0 && jobSpend >= job.jobBudgetUsd) {
            job.status = 'NEEDS_ADMIN_ATTENTION';
            job.errorDetails = `Job budget exhausted ($${jobSpend.toFixed(4)} >= $${job.jobBudgetUsd.toFixed(4)}).`;
            this.emitEvent(job.id, 'JOB_PAUSED', job.errorDetails, { actorId: actor.adminId });
            break;
          }
          if (job.monthlyBudgetUsd > 0 && monthSpend >= job.monthlyBudgetUsd) {
            job.status = 'NEEDS_ADMIN_ATTENTION';
            job.errorDetails = `Monthly budget exhausted ($${monthSpend.toFixed(4)} >= $${job.monthlyBudgetUsd.toFixed(4)}).`;
            this.emitEvent(job.id, 'JOB_PAUSED', job.errorDetails, { actorId: actor.adminId });
            break;
          }
        }

        const wave = batchUnits.slice(i, i + job.maxConcurrency);
        await Promise.all(
          wave.map(async ({ record, idempotencyKey }) => {
            if (options?.simulateCrashAfterUnits !== undefined && processedInBatch >= options.simulateCrashAfterUnits) {
              simulatedCrash = true;
              return;
            }
            await this.processSingleUnit(job, record, idempotencyKey, workerId, actor);
            processedInBatch++;
          })
        );

        if (simulatedCrash) {
          // Intentionally leave job RUNNING with expired lock so crash recovery can be tested cleanly
          job.lockExpiresAt = new Date(Date.now() - 1000).toISOString();
          this.persistState();
          return { ok: true, statusCode: 200, data: deepClone(job) };
        }
      }

      // Recompute accurate counts from checkpoints
      this.recomputeJobCounters(job);

      if (job.status === 'RUNNING') {
        if (job.pendingUnits === 0) {
          if (job.failedUnits > 0) {
            job.status = 'NEEDS_ADMIN_ATTENTION';
            job.errorDetails = `${job.failedUnits} unit(s) failed QA or execution and require admin attention.`;
          } else {
            job.status = 'COMPLETED';
            job.completedAt = new Date().toISOString();
            this.emitEvent(job.id, 'JOB_COMPLETED', `Completed all ${job.completedUnits} unit(s).`, {
              actorId: actor.adminId
            });
          }
        } else {
          // Batch finished cleanly; ready for next controlled batch
          job.status = 'QUEUED';
        }
      }

      return { ok: true, statusCode: 200, data: deepClone(job) };
    } finally {
      this.activeInProcessLocks.delete(jobId);
      if (!simulatedCrash) {
        job.workerLockId = null;
        job.lockExpiresAt = null;
        job.lastActivityAt = new Date().toISOString();
        job.updatedAt = job.lastActivityAt;
        this.persistState();
      }
    }
  }

  private async processSingleUnit(
    job: GenerationJobRecord,
    record: CurriculumInventoryRecord,
    idempotencyKey: string,
    workerId: string,
    actor: ContentReviewActor
  ): Promise<void> {
    const now = new Date().toISOString();

    // Atomic unit-level lock check (idempotency guard)
    const existing = this.checkpointsByKey.get(idempotencyKey);
    if (existing && (existing.status === 'COMPLETED' || existing.status === 'LOCKED')) {
      return;
    }

    const cp: GenerationCheckpointRecord = {
      id: `cp-${crypto.randomUUID()}`,
      jobId: job.id,
      inventoryRecordId: record.id,
      idempotencyKey,
      status: 'LOCKED',
      workerLockId: workerId,
      lockExpiresAt: new Date(Date.now() + job.unitTimeoutMs).toISOString(),
      retryCount: 0,
      qaPassed: null,
      qaReport: {},
      provenance: {},
      curriculumVerificationStatus: record.verification_status,
      contentVersion: 1,
      generatedItemIds: [],
      errorMessage: null,
      createdAt: now,
      updatedAt: now
    };
    this.checkpointsByKey.set(idempotencyKey, cp);
    this.emitEvent(job.id, 'UNIT_STARTED', `Started unit ${record.id} (${record.grade_id}/${record.learning_area_code}).`, {
      unitKey: idempotencyKey,
      actorId: actor.adminId
    });

    let lastErr: string | null = null;
    for (let attempt = 0; attempt <= job.maxRetries; attempt++) {
      try {
        const res = await this.unitExecutor({ job, record, idempotencyKey, attempt });

        // Guard against silent provider/model switching
        if (res.provider !== job.provider || res.model !== job.model) {
          throw new Error(
            `Silent model/provider switch blocked: expected ${job.provider}/${job.model}, got ${res.provider}/${res.model}.`
          );
        }

        // Record cost ledger (strictly separating actual vs estimated)
        this.recordCostEntry({
          jobId: job.id,
          generationUnitKey: idempotencyKey,
          provider: res.provider,
          model: res.model,
          inputTokens: res.inputTokens,
          outputTokens: res.outputTokens,
          actualCostUsd: job.dryRun ? 0 : res.actualCostUsd,
          estimatedCostUsd: job.dryRun ? 0 : res.estimatedCostUsd,
          costBasis: job.dryRun ? 'DRY_RUN' : res.actualCostUsd !== null ? 'ACTUAL' : 'ESTIMATED'
        });

        job.estimatedCostUsd = Number((job.estimatedCostUsd + (job.dryRun ? 0 : res.estimatedCostUsd)).toFixed(6));
        if (!job.dryRun && res.actualCostUsd !== null) {
          job.actualCostUsd = Number(((job.actualCostUsd ?? 0) + res.actualCostUsd).toFixed(6));
        }

        // Hard readability gate (generate -> check -> regenerate):
        // Revalidate every generated LESSON against the per-grade readability limits + allowlist.
        const readabilityFailures: string[] = [];
        for (const item of res.generatedItems) {
          if (item.itemType === 'LESSON') {
            const revalidated = runLocalQualityRevalidation(item, item.content);
            item.qualityChecks = revalidated;
            const readErrs = revalidated.failure_reasons.filter(r =>
              /READING_LEVEL|SENTENCE_TOO_LONG/.test(r)
            );
            if (readErrs.length > 0) {
              readabilityFailures.push(`${item.id}: ${readErrs.join('; ')}`);
            }
          }
        }
        if (readabilityFailures.length > 0) {
          const reason = `READABILITY_GATE_FAILED: ${readabilityFailures.join(' | ')}`;
          cp.qaPassed = false;
          cp.qaReport = {
            ...res.qaReport,
            readability_gate_passed: false,
            readability_failures: readabilityFailures,
            attempt
          };
          if (attempt < job.maxRetries) {
            // Trigger automatic regenerate on next attempt
            throw new Error(reason);
          }
          cp.status = 'FAILED';
          cp.errorMessage = reason;
          cp.updatedAt = new Date().toISOString();
          this.emitEvent(job.id, 'QA_FAILED', `Readability gate failed after ${attempt + 1} attempt(s) for unit ${record.id}: ${reason}`, {
            unitKey: idempotencyKey,
            metadata: { qaReport: cp.qaReport }
          });
          this.persistState();
          return;
        }

        cp.qaPassed = res.qaPassed;
        cp.qaReport = { ...res.qaReport, readability_gate_passed: true };
        cp.provenance = res.generatedItems[0]?.provenance ? { ...res.generatedItems[0].provenance } : {};

        if (!res.qaPassed) {
          // QA gate failed: do NOT mark completed, do NOT allow into approval/publication
          cp.status = 'FAILED';
          cp.errorMessage = 'QA_GATE_FAILED: item blocked from admin approval queue.';
          cp.updatedAt = new Date().toISOString();
          this.emitEvent(job.id, 'QA_FAILED', `QA failed for unit ${record.id}; blocked from approval.`, {
            unitKey: idempotencyKey,
            metadata: { qaReport: res.qaReport }
          });
          this.persistState();
          return;
        }

        // Hand off passing items to ContentReviewService strictly as DRAFT -> PENDING_ADMIN_REVIEW
        const registeredIds: string[] = [];
        for (const item of res.generatedItems) {
          const registered = this.reviewService.registerIngestedItem(item, actor, true);
          registeredIds.push(registered.id);
        }

        cp.generatedItemIds = registeredIds;
        cp.status = 'COMPLETED';
        cp.workerLockId = null;
        cp.lockExpiresAt = null;
        cp.updatedAt = new Date().toISOString();

        this.emitEvent(job.id, 'QA_PASSED', `QA passed for unit ${record.id}; ${registeredIds.length} item(s) queued for Admin Review.`, {
          unitKey: idempotencyKey,
          metadata: { generatedItemIds: registeredIds }
        });
        this.emitEvent(job.id, 'UNIT_COMPLETED', `Completed unit ${record.id}.`, {
          unitKey: idempotencyKey
        });
        this.persistState();
        return;
      } catch (err: any) {
        lastErr = scrubSecrets(err?.message || String(err));
        const isSilentSwitch = lastErr.includes('Silent model/provider switch blocked');
        if (attempt < job.maxRetries && !isSilentSwitch) {
          cp.retryCount++;
          job.retryCount++;
          const delayMs = Math.min(200, job.backoffBaseMs * Math.pow(2, attempt));
          this.emitEvent(job.id, 'RETRY_SCHEDULED', `Retry #${cp.retryCount} scheduled for unit ${record.id}: ${lastErr}`, {
            unitKey: idempotencyKey,
            metadata: { attempt: cp.retryCount, delayMs }
          });
          await new Promise(r => setTimeout(r, delayMs));
        } else {
          cp.status = 'FAILED';
          cp.errorMessage = lastErr;
          cp.workerLockId = null;
          cp.lockExpiresAt = null;
          cp.updatedAt = new Date().toISOString();
          this.persistState();
          return;
        }
      }
    }
  }

  private recomputeJobCounters(job: GenerationJobRecord): void {
    let completed = 0;
    let failed = 0;
    for (const cp of this.checkpointsByKey.values()) {
      if (cp.jobId !== job.id) continue;
      if (cp.status === 'COMPLETED') completed++;
      else if (cp.status === 'FAILED') failed++;
    }
    job.completedUnits = completed;
    job.failedUnits = failed;
    job.pendingUnits = Math.max(0, job.totalExpectedUnits - completed - failed);
  }
}

export const generationOrchestratorService = new GenerationOrchestratorService();
