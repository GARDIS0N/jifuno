export type OpsRole = 'super_admin' | 'admin' | 'developer' | 'support' | 'viewer';

export type NavSectionId =
  | 'overview'
  | 'control-plane'
  | 'health'
  | 'learners'
  | 'payments'
  | 'content'
  | 'alerts'
  | 'incidents'
  | 'approvals'
  | 'audit-logs'
  | 'settings';

export type AvailabilityState = 'connected' | 'partial' | 'unavailable';

export interface OpsPermissions {
  canViewOverview: boolean;
  canViewHealth: boolean;
  canViewAlerts: boolean;
  canViewIncidents: boolean;
  canSearchLearners: boolean;
  canViewPayments?: boolean;
  canTriageReports?: boolean;
  canViewAuditLogs: boolean;
  canProposeApprovals: boolean;
  canDecideApprovals: boolean;
  canDecideCriticalApprovals: boolean;
}

export interface OpsSessionUser {
  id: string;
  email: string;
  displayName: string;
  role: OpsRole;
  rawDbRole: string;
}

export interface OpsSessionResponse {
  authenticated: true;
  user: OpsSessionUser;
  permissions: OpsPermissions;
  serverTime: string;
}

export interface OpsOverviewResponse {
  timestamp: string;
  availability: AvailabilityState;
  platformStatus: 'operational' | 'degraded' | 'unavailable';
  authStatus: {
    status: string;
    provider: string;
    operatorRole: OpsRole;
  };
  databaseStatus: {
    status: 'connected' | 'degraded' | 'unavailable';
    latencyMs: number | null;
  };
  learners: {
    availability: 'connected' | 'unavailable';
    reason?: string;
    activeToday: number | null;
    active7d: number | null;
    active30d: number | null;
    totalRegistered: number | null;
    totalParents: number | null;
    d1RetentionPct: number | null;
    d7RetentionPct: number | null;
  };
  apiErrors: {
    availability: 'connected' | 'unavailable';
    windowSeconds: number;
    windowRequests: number;
    serverErrors5xx: number;
    errorRatePct: number;
    avgLatencyMs: number;
    lifetime4xx: number;
    lifetime5xx: number;
  };
  alerts: {
    criticalCount: number;
    openReports: number | null;
    failedPayments7d: number | null;
  };
  approvals: {
    pendingCount: number;
    totalCount: number;
    persistence: 'supabase' | 'memory_ephemeral';
  };
}

export interface OpsHealthResponse {
  timestamp: string;
  availability: AvailabilityState;
  service: string;
  runtime: {
    nodeEnv: string;
    uptimeSeconds: number;
    memory: { heapUsedMB: number; rssMB: number } | null;
  };
  services: {
    api: {
      status: string;
      avgLatencyMs: number;
      errorRatePct: number;
      requestsInWindow: number;
    };
    database: {
      status: string;
      latencyMs: number | null;
    };
    authentication: {
      status: string;
      provider: string;
    };
  };
  supabaseSystemHealth: Record<string, unknown> | null;
}

export interface OpsAlertItem {
  id: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  service: string;
  title: string;
  message: string;
  status: string;
  source: string;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  createdAt: string;
}

export interface OpsAlertsResponse {
  timestamp: string;
  availability: AvailabilityState;
  note?: string;
  items: OpsAlertItem[];
  openProblemReports: Array<{
    reportId: string;
    questionId: string;
    note: string;
    status: string;
    createdAt: string;
  }>;
}

export interface OpsIncidentItem {
  id: string;
  title: string;
  summary: string;
  severity: string;
  status: string;
  affectedService: string;
  startedAt: string;
  resolvedAt: string | null;
  updatedAt: string;
}

export interface OpsIncidentsResponse {
  timestamp: string;
  availability: AvailabilityState;
  note?: string;
  items: OpsIncidentItem[];
}

export interface OpsLearnerItem {
  userId: string;
  role: string;
  displayName: string;
  gradeId: string | null;
  hasParentLink: boolean;
  emailMasked: string;
  createdAt: string;
}

export interface OpsLearnersResponse {
  timestamp: string;
  availability: AvailabilityState;
  note?: string;
  query?: string;
  summary?: {
    totalLearners: number;
    totalParents: number;
    dau: number;
    wau: number;
    mau: number;
  };
  items: OpsLearnerItem[];
}

export type ApprovalRiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'expired' | 'executed';

export interface ApprovalProposal {
  id: string;
  proposedAction: string;
  reason: string;
  affectedService: string;
  riskLevel: ApprovalRiskLevel;
  initiatingUserId: string;
  initiatingUserEmail: string;
  approvalStatus: ApprovalStatus;
  approvingUserId: string | null;
  approvingUserEmail: string | null;
  decisionNote: string | null;
  executedByUserId?: string | null;
  executedByEmail?: string | null;
  executedAt?: string | null;
  executionSummary?: string | null;
  createdAt: string;
  expiresAt: string;
  decidedAt: string | null;
}

export interface OpsApprovalsResponse {
  timestamp: string;
  availability: AvailabilityState;
  persistence: 'supabase' | 'memory_ephemeral';
  note?: string;
  items: ApprovalProposal[];
}

export interface OpsAuditLogItem {
  id: string;
  actorId: string | null;
  actorName: string | null;
  action: string;
  entity: string | null;
  entityId: string | null;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface OpsAuditLogsResponse {
  timestamp: string;
  availability: AvailabilityState;
  source: string;
  note?: string;
  items: OpsAuditLogItem[];
}

export interface OpsPaymentsResponse {
  timestamp: string;
  availability: AvailabilityState;
  note?: string;
  summary: {
    activeSubscriptions: number | null;
    trialingSubscriptions: number | null;
    revenue30dKes: number | null;
    failedPayments7d: number | null;
  };
  transactions: Array<{
    id: string;
    plan: string;
    amountKes: number;
    phoneMasked: string;
    status: string;
    receipt: string | null;
    resultDesc: string | null;
    createdAt: string;
  }>;
}

export interface OpsContentResponse {
  timestamp: string;
  availability: AvailabilityState;
  note?: string;
  hardestQuestions: Array<{
    questionId: string;
    prompt: string;
    difficulty: string;
    totalAttempts: number;
    failureRatePct: number;
  }>;
  lessonCompletion: Array<{
    lessonId: string;
    totalLearners: number;
    completionRatePct: number;
    avgScorePct: number;
  }>;
  openReports: Array<{
    reportId: string;
    questionId: string;
    prompt: string;
    note: string;
    status: string;
    createdAt: string;
  }>;
}

export interface OpsHealthMonitorResponse {
  timestamp: string;
  availability: AvailabilityState;
  workflow: string;
  knownGapsCount: number | null;
  lastReportExcerpt: string | null;
  supabaseHealth: Record<string, unknown> | null;
}

export interface AutonomousTaskItem {
  id: string;
  capabilityId: string;
  title: string;
  priority: 'critical' | 'high' | 'normal' | 'low';
  state:
    | 'PENDING'
    | 'PLANNING'
    | 'EXECUTING'
    | 'VERIFYING'
    | 'COMPLETED'
    | 'RETRY_PENDING'
    | 'FAILED'
    | 'AWAITING_APPROVAL'
    | 'CANCELLED';
  requiresApproval: boolean;
  attempts: number;
  maxRetries: number;
  failureClass: string | null;
  failureReason: string | null;
  verificationSummary: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OpsEngineStatus {
  agentStatus: 'idle' | 'executing' | 'stopped';
  emergencyStop: boolean;
  emergencyStopReason: string | null;
  emergencyStoppedBy: string | null;
  emergencyStoppedAt: string | null;
  activeTask: AutonomousTaskItem | null;
  counts: {
    total: number;
    pending: number;
    retryPending: number;
    awaitingApproval: number;
    completed: number;
    failed: number;
    cancelled: number;
  };
  capabilities: Array<{
    id: string;
    name: string;
    description: string;
    source: string;
    requiresApproval: boolean;
    isProductionMutation: boolean;
  }>;
  recentTasks: AutonomousTaskItem[];
  failedTasks: AutonomousTaskItem[];
}

export interface OpsControlPlaneResponse {
  timestamp: string;
  availability: AvailabilityState;
  operator: {
    role: OpsRole;
    canApprove: boolean;
    canExecuteSafeRunbooks: boolean;
  };
  capabilities: Array<{
    id: string;
    name: string;
    status: string;
    scope: string;
  }>;
  summary: {
    pendingApprovalsCount: number;
    executedRunbooksCount: number;
    activeIncidentsCount: number;
    safeRunbooks: Array<{ id: string; description: string }>;
  };
  recentExecutions: Array<{
    id: string;
    action: string;
    entity: string;
    actor: string;
    role: string;
    createdAt: string;
  }>;
  guardrails: {
    autoDbMutationsBlocked: boolean;
    autoPaymentsBlocked: boolean;
    autoAccountDeletionBlocked: boolean;
    autoDeployBlocked: boolean;
  };
  engine?: OpsEngineStatus;
}

export interface CommandCenterConfig {
  apiBaseUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  autoRefreshSec?: number;
}
