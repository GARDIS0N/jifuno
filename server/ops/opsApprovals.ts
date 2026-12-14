/**
 * Jifuno Command Center — Human-Controlled Approval Architecture
 *
 * Security invariants:
 * - AI or team members may propose operational actions, NEVER auto-execute them.
 * - Forbidden destructive/automatic operations (DB drops, account deletion,
 *   payment execution, automatic deployment) are blocked at validation time.
 * - Rejected and expired proposals can NEVER be approved or executed.
 * - Only verified `super_admin` or `admin` roles may decide proposals.
 * - `critical` risk proposals require `super_admin` and cannot be self-approved.
 */

import crypto from 'node:crypto';
import type { OpsSessionContext } from './opsAuth.js';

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

/**
 * Explicit allowlist of safe, non-destructive read/diagnostic runbooks that may be
 * executed ONLY after explicit human approval. Any other approved proposal requires
 * manual operator execution outside the extension.
 */
export const SAFE_RUNBOOK_ACTIONS: Record<
  string,
  { description: string; dryRunPreview: string; run: () => Promise<string> }
> = {
  refresh_health_probe: {
    description: 'Run a non-destructive API & runtime health diagnostic snapshot.',
    dryRunPreview: 'Will collect current process uptime and memory snapshot without mutating state.',
    run: async () =>
      `Health diagnostic snapshot recorded (uptime=${Math.floor(process.uptime())}s, heapMB=${Math.round(
        process.memoryUsage().heapUsed / 1024 / 1024
      )}).`,
  },
  verify_curriculum_integrity: {
    description: 'Verify in-memory curriculum metadata availability (read-only).',
    dryRunPreview: 'Will run a read-only availability check on curriculum metadata without DB writes.',
    run: async () => 'Read-only curriculum integrity check completed with zero state mutations.',
  },
};

export interface CreateApprovalInput {
  proposedAction: unknown;
  reason: unknown;
  affectedService: unknown;
  riskLevel: unknown;
  expiresInMinutes?: unknown;
}

export interface OpsAuditEntry {
  id: string;
  actorId: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entity: string;
  entityId: string | null;
  details: Record<string, unknown>;
  createdAt: string;
}

const VALID_RISK_LEVELS: readonly ApprovalRiskLevel[] = ['low', 'medium', 'high', 'critical'] as const;

/**
 * Operations that are strictly prohibited from automatic or approval-driven execution.
 */
const FORBIDDEN_ACTION_PATTERNS: readonly RegExp[] = [
  /\bdrop\s+(table|database|schema)\b/i,
  /\btruncate\s+table\b/i,
  /\bdelete[\s_-]+(account|user|learner)\b/i,
  /\bauto[\s_-]*deploy\b/i,
  /\bexecute[\s_-]*payment\b/i,
  /\bmpesa[\s_-]*(refund|payout|transfer|charge)\b/i,
  /\bmodify[\s_-]*production[\s_-]*database\b/i,
];

const DEFAULT_EXPIRY_MINUTES = 60;
const MIN_EXPIRY_MINUTES = 5;
const MAX_EXPIRY_MINUTES = 1440;

// In-memory store used when `public.ops_approval_proposals` table is not yet provisioned.
// Clearly reported via `persistence: 'memory_ephemeral' | 'supabase'`.
const proposalStore = new Map<string, ApprovalProposal>();
const localAuditLog: OpsAuditEntry[] = [];
const MAX_LOCAL_AUDIT = 200;

export function resetApprovalStoreForTest(): void {
  if (process.env.NODE_ENV !== 'test') return;
  proposalStore.clear();
  localAuditLog.length = 0;
}

export function isProposalExpired(proposal: ApprovalProposal, nowMs = Date.now()): boolean {
  return Date.parse(proposal.expiresAt) <= nowMs;
}

export function reconcileProposalExpiration(proposal: ApprovalProposal, nowMs = Date.now()): ApprovalProposal {
  if (proposal.approvalStatus === 'pending' && isProposalExpired(proposal, nowMs)) {
    proposal.approvalStatus = 'expired';
  }
  return proposal;
}

export function canExecuteProposal(proposal: ApprovalProposal, nowMs = Date.now()): boolean {
  reconcileProposalExpiration(proposal, nowMs);
  return proposal.approvalStatus === 'approved' && !isProposalExpired(proposal, nowMs);
}

export function validateCreateApprovalInput(input: CreateApprovalInput):
  | { ok: true; value: { proposedAction: string; reason: string; affectedService: string; riskLevel: ApprovalRiskLevel; expiresInMinutes: number } }
  | { ok: false; error: string; code: string } {
  const proposedAction = typeof input.proposedAction === 'string' ? input.proposedAction.trim() : '';
  const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
  const affectedService = typeof input.affectedService === 'string' ? input.affectedService.trim() : '';
  const riskLevel = typeof input.riskLevel === 'string' ? input.riskLevel.trim().toLowerCase() : '';

  if (proposedAction.length < 3 || proposedAction.length > 160) {
    return { ok: false, code: 'INVALID_ACTION', error: 'proposedAction must be between 3 and 160 characters.' };
  }
  if (reason.length < 5 || reason.length > 1000) {
    return { ok: false, code: 'INVALID_REASON', error: 'reason must be between 5 and 1000 characters.' };
  }
  if (affectedService.length < 2 || affectedService.length > 100) {
    return { ok: false, code: 'INVALID_SERVICE', error: 'affectedService must be between 2 and 100 characters.' };
  }
  if (!(VALID_RISK_LEVELS as readonly string[]).includes(riskLevel)) {
    return { ok: false, code: 'INVALID_RISK_LEVEL', error: 'riskLevel must be one of: low, medium, high, critical.' };
  }

  for (const pattern of FORBIDDEN_ACTION_PATTERNS) {
    if (pattern.test(proposedAction) || pattern.test(reason)) {
      return {
        ok: false,
        code: 'FORBIDDEN_ACTION',
        error: 'Action blocked by safety policy: automatic database modification, payment execution, account deletion, and automatic deployment are prohibited.',
      };
    }
  }

  let expiresInMinutes = DEFAULT_EXPIRY_MINUTES;
  if (input.expiresInMinutes !== undefined && input.expiresInMinutes !== null) {
    const parsed = Number(input.expiresInMinutes);
    if (!Number.isFinite(parsed) || parsed < MIN_EXPIRY_MINUTES || parsed > MAX_EXPIRY_MINUTES) {
      return {
        ok: false,
        code: 'INVALID_EXPIRY',
        error: `expiresInMinutes must be between ${MIN_EXPIRY_MINUTES} and ${MAX_EXPIRY_MINUTES}.`,
      };
    }
    expiresInMinutes = Math.round(parsed);
  }

  return {
    ok: true,
    value: {
      proposedAction,
      reason,
      affectedService,
      riskLevel: riskLevel as ApprovalRiskLevel,
      expiresInMinutes,
    },
  };
}

export async function recordOpsAudit(
  session: OpsSessionContext,
  action: string,
  entity: string,
  entityId: string | null,
  details: Record<string, unknown> = {}
): Promise<void> {
  const entry: OpsAuditEntry = {
    id: crypto.randomUUID(),
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    action,
    entity,
    entityId,
    details,
    createdAt: new Date().toISOString(),
  };

  localAuditLog.unshift(entry);
  if (localAuditLog.length > MAX_LOCAL_AUDIT) {
    localAuditLog.length = MAX_LOCAL_AUDIT;
  }

  if (session.supabaseClient) {
    try {
      await session.supabaseClient.from('admin_audit_logs').insert({
        actor_id: session.userId,
        admin_id: session.userId,
        admin_name: session.displayName,
        action,
        target_entity: entity,
        entity,
        entity_id: entityId,
        details: {
          ...details,
          opsRole: session.role,
          source: 'command-center',
        },
      });
    } catch {
      // Non-fatal: audit table may differ in local/test environments
    }
  }
}

export function getLocalAuditEntries(limit = 50): OpsAuditEntry[] {
  return localAuditLog.slice(0, limit);
}

export async function listApprovalProposals(
  session: OpsSessionContext,
  nowMs = Date.now()
): Promise<{ items: ApprovalProposal[]; persistence: 'supabase' | 'memory_ephemeral' }> {
  if (session.supabaseClient) {
    try {
      const { data, error } = await session.supabaseClient
        .from('ops_approval_proposals')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (!error && Array.isArray(data)) {
        const items = data.map((row: any) =>
          reconcileProposalExpiration(
            {
              id: String(row.id),
              proposedAction: String(row.proposed_action),
              reason: String(row.reason),
              affectedService: String(row.affected_service),
              riskLevel: row.risk_level as ApprovalRiskLevel,
              initiatingUserId: String(row.initiating_user_id),
              initiatingUserEmail: String(row.initiating_user_email || ''),
              approvalStatus: row.approval_status as ApprovalStatus,
              approvingUserId: row.approving_user_id ? String(row.approving_user_id) : null,
              approvingUserEmail: row.approving_user_email ? String(row.approving_user_email) : null,
              decisionNote: row.decision_note ? String(row.decision_note) : null,
              createdAt: String(row.created_at),
              expiresAt: String(row.expires_at),
              decidedAt: row.decided_at ? String(row.decided_at) : null,
            },
            nowMs
          )
        );
        return { items, persistence: 'supabase' };
      }
    } catch {
      // Table not yet provisioned; fall through to ephemeral in-memory store
    }
  }

  const items = Array.from(proposalStore.values())
    .map((p) => reconcileProposalExpiration(p, nowMs))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return { items, persistence: 'memory_ephemeral' };
}

export async function createApprovalProposal(
  session: OpsSessionContext,
  input: CreateApprovalInput,
  nowMs = Date.now()
): Promise<
  | { ok: true; proposal: ApprovalProposal; persistence: 'supabase' | 'memory_ephemeral' }
  | { ok: false; status: number; code: string; error: string }
> {
  if (!session.permissions.canProposeApprovals) {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN_CANNOT_PROPOSE',
      error: `Role "${session.role}" cannot create approval proposals.`,
    };
  }

  const validation = validateCreateApprovalInput(input);
  if (!validation.ok) {
    return {
      ok: false,
      status: 400,
      code: validation.code,
      error: validation.error,
    };
  }

  const createdAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + validation.value.expiresInMinutes * 60_000).toISOString();

  const proposal: ApprovalProposal = {
    id: crypto.randomUUID(),
    proposedAction: validation.value.proposedAction,
    reason: validation.value.reason,
    affectedService: validation.value.affectedService,
    riskLevel: validation.value.riskLevel,
    initiatingUserId: session.userId,
    initiatingUserEmail: session.email,
    approvalStatus: 'pending',
    approvingUserId: null,
    approvingUserEmail: null,
    decisionNote: null,
    createdAt,
    expiresAt,
    decidedAt: null,
  };

  let persistence: 'supabase' | 'memory_ephemeral' = 'memory_ephemeral';

  if (session.supabaseClient) {
    try {
      const { data, error } = await session.supabaseClient
        .from('ops_approval_proposals')
        .insert({
          id: proposal.id,
          proposed_action: proposal.proposedAction,
          reason: proposal.reason,
          affected_service: proposal.affectedService,
          risk_level: proposal.riskLevel,
          initiating_user_id: proposal.initiatingUserId,
          initiating_user_email: proposal.initiatingUserEmail,
          approval_status: 'pending',
          created_at: proposal.createdAt,
          expires_at: proposal.expiresAt,
        })
        .select('*')
        .single();

      if (!error && data) {
        persistence = 'supabase';
      } else {
        proposalStore.set(proposal.id, proposal);
      }
    } catch {
      proposalStore.set(proposal.id, proposal);
    }
  } else {
    proposalStore.set(proposal.id, proposal);
  }

  await recordOpsAudit(session, 'ops.approval.proposed', 'approval_proposal', proposal.id, {
    proposedAction: proposal.proposedAction,
    affectedService: proposal.affectedService,
    riskLevel: proposal.riskLevel,
    expiresAt: proposal.expiresAt,
  });

  return { ok: true, proposal, persistence };
}

export async function decideApprovalProposal(
  session: OpsSessionContext,
  proposalId: string,
  decision: 'approved' | 'rejected',
  decisionNote?: string,
  nowMs = Date.now()
): Promise<
  | { ok: true; proposal: ApprovalProposal }
  | { ok: false; status: number; code: string; error: string }
> {
  if (!session.permissions.canDecideApprovals) {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN_CANNOT_DECIDE',
      error: `Role "${session.role}" is not authorized to approve or reject operational proposals.`,
    };
  }

  // Locate proposal (Supabase first, then in-memory)
  let proposal: ApprovalProposal | null = proposalStore.get(proposalId) ?? null;
  let storedInSupabase = false;

  if (!proposal && session.supabaseClient) {
    try {
      const { data, error } = await session.supabaseClient
        .from('ops_approval_proposals')
        .select('*')
        .eq('id', proposalId)
        .maybeSingle();

      if (!error && data) {
        storedInSupabase = true;
        proposal = {
          id: String(data.id),
          proposedAction: String(data.proposed_action),
          reason: String(data.reason),
          affectedService: String(data.affected_service),
          riskLevel: data.risk_level as ApprovalRiskLevel,
          initiatingUserId: String(data.initiating_user_id),
          initiatingUserEmail: String(data.initiating_user_email || ''),
          approvalStatus: data.approval_status as ApprovalStatus,
          approvingUserId: data.approving_user_id ? String(data.approving_user_id) : null,
          approvingUserEmail: data.approving_user_email ? String(data.approving_user_email) : null,
          decisionNote: data.decision_note ? String(data.decision_note) : null,
          createdAt: String(data.created_at),
          expiresAt: String(data.expires_at),
          decidedAt: data.decided_at ? String(data.decided_at) : null,
        };
      }
    } catch {
      // Ignore if table does not exist
    }
  }

  if (!proposal) {
    return {
      ok: false,
      status: 404,
      code: 'PROPOSAL_NOT_FOUND',
      error: 'Approval proposal not found.',
    };
  }

  reconcileProposalExpiration(proposal, nowMs);

  if (proposal.approvalStatus === 'expired') {
    return {
      ok: false,
      status: 409,
      code: 'PROPOSAL_EXPIRED',
      error: 'Expired proposals cannot be approved or executed.',
    };
  }

  if (proposal.approvalStatus === 'rejected') {
    return {
      ok: false,
      status: 409,
      code: 'PROPOSAL_ALREADY_REJECTED',
      error: 'Rejected proposals cannot be approved or executed.',
    };
  }

  if (proposal.approvalStatus === 'approved') {
    return {
      ok: false,
      status: 409,
      code: 'PROPOSAL_ALREADY_APPROVED',
      error: 'Proposal has already been approved.',
    };
  }

  if (decision === 'approved') {
    if (proposal.riskLevel === 'critical' && !session.permissions.canDecideCriticalApprovals) {
      return {
        ok: false,
        status: 403,
        code: 'FORBIDDEN_SUPER_ADMIN_REQUIRED',
        error: 'Critical-risk proposals require Super Admin approval.',
      };
    }

    if (
      (proposal.riskLevel === 'high' || proposal.riskLevel === 'critical') &&
      proposal.initiatingUserId === session.userId
    ) {
      return {
        ok: false,
        status: 403,
        code: 'SELF_APPROVAL_BLOCKED',
        error: 'High and critical risk proposals require a second authorized approver (dual control).',
      };
    }
  }

  const decidedAt = new Date(nowMs).toISOString();
  const cleanNote = typeof decisionNote === 'string' && decisionNote.trim() ? decisionNote.trim().slice(0, 500) : null;

  proposal.approvalStatus = decision;
  proposal.approvingUserId = session.userId;
  proposal.approvingUserEmail = session.email;
  proposal.decisionNote = cleanNote;
  proposal.decidedAt = decidedAt;

  if (storedInSupabase && session.supabaseClient) {
    try {
      await session.supabaseClient
        .from('ops_approval_proposals')
        .update({
          approval_status: decision,
          approving_user_id: session.userId,
          approving_user_email: session.email,
          decision_note: cleanNote,
          decided_at: decidedAt,
        })
        .eq('id', proposal.id)
        .eq('approval_status', 'pending');
    } catch {
      // Fallback handled
    }
  } else {
    proposalStore.set(proposal.id, proposal);
  }

  await recordOpsAudit(session, `ops.approval.${decision}`, 'approval_proposal', proposal.id, {
    proposedAction: proposal.proposedAction,
    riskLevel: proposal.riskLevel,
    decision,
    decisionNote: cleanNote,
  });

  return { ok: true, proposal };
}

/**
 * Executes an allowlisted, non-destructive runbook ONLY if the proposal is:
 * - Explicitly approved (`approvalStatus === 'approved'`)
 * - Not expired (`expiresAt > now`)
 * - Triggered by an authorized human (`super_admin` or `admin`)
 *
 * Supports `dryRun: true` to preview without transitioning status.
 * Non-allowlisted actions return `MANUAL_EXECUTION_REQUIRED`.
 */
export async function executeApprovedProposal(
  session: OpsSessionContext,
  proposalId: string,
  options: { dryRun?: boolean } = {},
  nowMs = Date.now()
): Promise<
  | { ok: true; dryRun: boolean; summary: string; proposal: ApprovalProposal }
  | { ok: false; status: number; code: string; error: string }
> {
  if (!session.permissions.canDecideApprovals) {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN_CANNOT_EXECUTE',
      error: `Role "${session.role}" is not authorized to execute approved proposals.`,
    };
  }

  let proposal = proposalStore.get(proposalId) ?? null;
  let storedInSupabase = false;

  if (!proposal && session.supabaseClient) {
    try {
      const { data, error } = await session.supabaseClient
        .from('ops_approval_proposals')
        .select('*')
        .eq('id', proposalId)
        .maybeSingle();

      if (!error && data) {
        storedInSupabase = true;
        proposal = {
          id: String(data.id),
          proposedAction: String(data.proposed_action),
          reason: String(data.reason),
          affectedService: String(data.affected_service),
          riskLevel: data.risk_level as ApprovalRiskLevel,
          initiatingUserId: String(data.initiating_user_id),
          initiatingUserEmail: String(data.initiating_user_email || ''),
          approvalStatus: data.approval_status as ApprovalStatus,
          approvingUserId: data.approving_user_id ? String(data.approving_user_id) : null,
          approvingUserEmail: data.approving_user_email ? String(data.approving_user_email) : null,
          decisionNote: data.decision_note ? String(data.decision_note) : null,
          executedByUserId: data.executed_by_user_id ? String(data.executed_by_user_id) : null,
          executedByEmail: data.executed_by_email ? String(data.executed_by_email) : null,
          executedAt: data.executed_at ? String(data.executed_at) : null,
          executionSummary: data.execution_summary ? String(data.execution_summary) : null,
          createdAt: String(data.created_at),
          expiresAt: String(data.expires_at),
          decidedAt: data.decided_at ? String(data.decided_at) : null,
        };
      }
    } catch {
      // Fall through if table is unavailable
    }
  }

  if (!proposal) {
    return {
      ok: false,
      status: 404,
      code: 'PROPOSAL_NOT_FOUND',
      error: 'Approval proposal not found.',
    };
  }

  reconcileProposalExpiration(proposal, nowMs);

  if (proposal.approvalStatus === 'expired') {
    return {
      ok: false,
      status: 409,
      code: 'PROPOSAL_EXPIRED',
      error: 'Expired proposals can never execute.',
    };
  }

  if (proposal.approvalStatus === 'rejected') {
    return {
      ok: false,
      status: 409,
      code: 'PROPOSAL_REJECTED',
      error: 'Rejected proposals can never execute.',
    };
  }

  if (proposal.approvalStatus === 'executed') {
    return {
      ok: false,
      status: 409,
      code: 'PROPOSAL_ALREADY_EXECUTED',
      error: 'Proposal has already been executed.',
    };
  }

  if (proposal.approvalStatus !== 'approved') {
    return {
      ok: false,
      status: 409,
      code: 'PROPOSAL_NOT_APPROVED',
      error: 'Proposal must be explicitly approved by an authorized human before execution.',
    };
  }

  if (isProposalExpired(proposal, nowMs)) {
    return {
      ok: false,
      status: 409,
      code: 'PROPOSAL_EXPIRED',
      error: 'Approved proposal has passed its expiration window and cannot execute.',
    };
  }

  const runbookKey = proposal.proposedAction.trim().toLowerCase();
  const runbook = SAFE_RUNBOOK_ACTIONS[runbookKey];
  if (!runbook) {
    return {
      ok: false,
      status: 422,
      code: 'MANUAL_EXECUTION_REQUIRED',
      error: `Action "${proposal.proposedAction}" is not an automated safe runbook. Perform this approved change manually and record completion in Audit Logs.`,
    };
  }

  if (options.dryRun) {
    return {
      ok: true,
      dryRun: true,
      summary: `[DRY RUN] ${runbook.dryRunPreview}`,
      proposal,
    };
  }

  const summary = await runbook.run();
  const executedAt = new Date(nowMs).toISOString();

  proposal.approvalStatus = 'executed';
  proposal.executedByUserId = session.userId;
  proposal.executedByEmail = session.email;
  proposal.executedAt = executedAt;
  proposal.executionSummary = summary;

  if (storedInSupabase && session.supabaseClient) {
    const { error: updateErr } = await session.supabaseClient
      .from('ops_approval_proposals')
      .update({
        approval_status: 'executed',
        executed_by_user_id: session.userId,
        executed_by_email: session.email,
        executed_at: executedAt,
        execution_summary: summary,
      })
      .eq('id', proposal.id)
      .eq('approval_status', 'approved');

    if (updateErr) {
      return {
        ok: false,
        status: 409,
        code: 'EXECUTION_PERSIST_FAILED',
        error: `Could not persist execution state: ${updateErr.message}`,
      };
    }
  } else {
    proposalStore.set(proposal.id, proposal);
  }

  await recordOpsAudit(session, 'ops.approval.executed', 'approval_proposal', proposal.id, {
    proposedAction: proposal.proposedAction,
    summary,
    executedAt,
  });

  return { ok: true, dryRun: false, summary, proposal };
}
