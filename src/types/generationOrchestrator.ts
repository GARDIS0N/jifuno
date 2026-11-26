export type GenerationJobStatus =
  | 'QUEUED'
  | 'RUNNING'
  | 'PAUSED'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'
  | 'NEEDS_ADMIN_ATTENTION';

export type GenerationEventType =
  | 'JOB_CREATED'
  | 'UNIT_STARTED'
  | 'UNIT_COMPLETED'
  | 'QA_PASSED'
  | 'QA_FAILED'
  | 'RETRY_SCHEDULED'
  | 'JOB_PAUSED'
  | 'JOB_RESUMED'
  | 'JOB_COMPLETED'
  | 'JOB_CANCELLED';

export type CostBasis = 'ACTUAL' | 'ESTIMATED' | 'DRY_RUN';

export interface GenerationJobConfig {
  gradeId?: string;
  learningAreaCode?: string;
  strandCode?: string;
  subStrandCode?: string;
  inventoryRecordIds?: string[];
  batchSize?: number;
  maxConcurrency?: number;
  maxRetries?: number;
  unitTimeoutMs?: number;
  backoffBaseMs?: number;
  dryRun?: boolean;
  paidAuthorized?: boolean;
  provider?: string;
  model?: string;
  jobBudgetUsd?: number;
  monthlyBudgetUsd?: number;
}

export interface GenerationJobRecord {
  id: string;
  scopeDedupKey: string;
  gradeId: string | null;
  learningAreaCode: string | null;
  strandCode: string | null;
  subStrandCode: string | null;
  inventoryRecordIds: string[];
  status: GenerationJobStatus;
  totalExpectedUnits: number;
  completedUnits: number;
  failedUnits: number;
  pendingUnits: number;
  retryCount: number;
  batchSize: number;
  maxConcurrency: number;
  maxRetries: number;
  unitTimeoutMs: number;
  backoffBaseMs: number;
  dryRun: boolean;
  paidAuthorized: boolean;
  provider: string;
  model: string;
  jobBudgetUsd: number;
  monthlyBudgetUsd: number;
  estimatedCostUsd: number;
  actualCostUsd: number | null;
  workerLockId: string | null;
  lockExpiresAt: string | null;
  createdByAdminId: string;
  errorDetails: string | null;
  startedAt: string | null;
  lastActivityAt: string;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GenerationCheckpointRecord {
  id: string;
  jobId: string;
  inventoryRecordId: string;
  idempotencyKey: string;
  status: 'LOCKED' | 'COMPLETED' | 'FAILED';
  workerLockId: string | null;
  lockExpiresAt: string | null;
  retryCount: number;
  qaPassed: boolean | null;
  qaReport: Record<string, unknown>;
  provenance: Record<string, unknown>;
  curriculumVerificationStatus: string;
  contentVersion: number;
  generatedItemIds: string[];
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CostLedgerEntry {
  id: string;
  jobId: string;
  generationUnitKey: string;
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  actualCostUsd: number | null;
  estimatedCostUsd: number;
  costBasis: CostBasis;
  currency: 'USD';
  timestamp: string;
}

export interface GenerationJobEvent {
  id: string;
  jobId: string;
  unitKey: string | null;
  eventType: GenerationEventType;
  actorId: string | null;
  message: string;
  metadata: Record<string, unknown>;
  timestamp: string;
}
