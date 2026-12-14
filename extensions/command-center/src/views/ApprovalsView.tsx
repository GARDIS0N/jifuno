import React, { useState } from 'react';
import { Check, Plus, ShieldAlert, X } from 'lucide-react';
import type {
  ApprovalRiskLevel,
  OpsApprovalsResponse,
  OpsPermissions,
  OpsSessionUser,
} from '../types/ops';
import {
  ErrorBanner,
  LoadingSkeleton,
  SectionHeader,
  StatusPill,
  UnavailableBanner,
} from '../components/StatusPrimitives';

interface ApprovalsViewProps {
  user: OpsSessionUser;
  permissions: OpsPermissions;
  data: OpsApprovalsResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onCreateProposal: (input: {
    proposedAction: string;
    reason: string;
    affectedService: string;
    riskLevel: ApprovalRiskLevel;
    expiresInMinutes: number;
  }) => Promise<void>;
  onDecideProposal: (
    proposalId: string,
    decision: 'approved' | 'rejected',
    note?: string
  ) => Promise<void>;
  onExecuteProposal?: (
    proposalId: string,
    dryRun: boolean
  ) => Promise<{ dryRun: boolean; summary: string }>;
}

const RISK_STYLES: Record<ApprovalRiskLevel, string> = {
  low: 'bg-slate-800 text-slate-300 border-slate-700',
  medium: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  high: 'bg-yellow-400/15 text-yellow-300 border-yellow-400/40',
  critical: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
};

export function ApprovalsView({
  user,
  permissions,
  data,
  loading,
  error,
  onRefresh,
  onCreateProposal,
  onDecideProposal,
  onExecuteProposal,
}: ApprovalsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [proposedAction, setProposedAction] = useState('');
  const [reason, setReason] = useState('');
  const [affectedService, setAffectedService] = useState('jifuno-api');
  const [riskLevel, setRiskLevel] = useState<ApprovalRiskLevel>('medium');
  const [expiresInMinutes, setExpiresInMinutes] = useState(60);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [runFeedback, setRunFeedback] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setSubmitting(true);
    try {
      await onCreateProposal({
        proposedAction,
        reason,
        affectedService,
        riskLevel,
        expiresInMinutes,
      });
      setProposedAction('');
      setReason('');
      setShowForm(false);
    } catch (err) {
      setActionError((err as Error).message || 'Could not submit proposal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecision = async (id: string, decision: 'approved' | 'rejected') => {
    setActionError(null);
    try {
      await onDecideProposal(id, decision);
    } catch (err) {
      setActionError((err as Error).message || 'Could not record decision.');
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <SectionHeader title="Approvals" subtitle="Human-in-the-loop operational authorization" />
        <LoadingSkeleton rows={3} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Approvals"
        subtitle="Explicit human authorization required before execution"
        timestamp={data?.timestamp}
        onRefresh={onRefresh}
        refreshing={loading}
      />

      {error && <ErrorBanner message={error} onRetry={onRefresh} />}
      {actionError && <ErrorBanner message={actionError} />}

      {/* Safety Policy Reminder */}
      <div className="rounded-xl bg-emerald-950/30 border border-emerald-700/35 p-3 flex items-start gap-2.5 text-[11px] text-emerald-200/90">
        <ShieldAlert className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
        <span>
          Rejected and expired proposals never execute. Automatic DB changes, payments, account
          deletions, and deployments are blocked by policy.
        </span>
      </div>

      {permissions.canProposeApprovals && (
        <div>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {showForm ? 'Cancel Proposal' : 'New Action Proposal'}
          </button>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-3"
        >
          <div className="space-y-1">
            <label htmlFor="prop-action" className="block text-[11px] text-slate-300 font-medium">
              Proposed Action
            </label>
            <input
              id="prop-action"
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={proposedAction}
              onChange={(e) => setProposedAction(e.target.value)}
              placeholder="e.g., Rotate API rate-limit threshold for /api/tutor/chat"
              className="w-full rounded-lg bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="prop-reason" className="block text-[11px] text-slate-300 font-medium">
              Reason
            </label>
            <textarea
              id="prop-reason"
              required
              minLength={5}
              maxLength={1000}
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain the operational justification and rollback plan…"
              className="w-full rounded-lg bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label htmlFor="prop-service" className="block text-[11px] text-slate-300">
                Service
              </label>
              <input
                id="prop-service"
                type="text"
                required
                value={affectedService}
                onChange={(e) => setAffectedService(e.target.value)}
                className="w-full rounded-lg bg-[#0B1120] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prop-risk" className="block text-[11px] text-slate-300">
                Risk Level
              </label>
              <select
                id="prop-risk"
                value={riskLevel}
                onChange={(e) => setRiskLevel(e.target.value as ApprovalRiskLevel)}
                className="w-full rounded-lg bg-[#0B1120] border border-slate-700 px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="prop-exp" className="block text-[11px] text-slate-300">
                Expires (min)
              </label>
              <input
                id="prop-exp"
                type="number"
                min={5}
                max={1440}
                value={expiresInMinutes}
                onChange={(e) => setExpiresInMinutes(Number(e.target.value))}
                className="w-full rounded-lg bg-[#0B1120] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            {submitting ? 'Submitting Proposal…' : 'Submit for Human Approval'}
          </button>
        </form>
      )}

      {data && data.persistence === 'memory_ephemeral' && (
        <UnavailableBanner
          title="Ephemeral Approval Queue Active"
          message={
            data.note ||
            'Proposals are currently stored in backend memory until public.ops_approval_proposals is applied in Supabase.'
          }
        />
      )}

      {/* Proposal List */}
      <div className="space-y-2.5">
        {data && data.items.length === 0 && (
          <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-4 text-xs text-slate-400">
            No operational approval proposals in queue.
          </div>
        )}

        {data?.items.map((proposal) => {
          const isPending = proposal.approvalStatus === 'pending';
          const isSelfHighRisk =
            (proposal.riskLevel === 'high' || proposal.riskLevel === 'critical') &&
            proposal.initiatingUserId === user.id;
          const needsSuperAdmin =
            proposal.riskLevel === 'critical' && !permissions.canDecideCriticalApprovals;
          const canApprove =
            isPending && permissions.canDecideApprovals && !isSelfHighRisk && !needsSuperAdmin;
          const canReject = isPending && permissions.canDecideApprovals;

          return (
            <div
              key={proposal.id}
              className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-semibold text-slate-100 leading-snug">
                  {proposal.proposedAction}
                </div>
                <StatusPill status={proposal.approvalStatus} />
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">{proposal.reason}</p>

              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                <span className={`px-2 py-0.5 rounded border font-semibold uppercase ${RISK_STYLES[proposal.riskLevel]}`}>
                  Risk: {proposal.riskLevel}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300">
                  Service: {proposal.affectedService}
                </span>
              </div>

              <div className="text-[10px] text-slate-500 space-y-0.5 pt-1 border-t border-slate-800/70">
                <div>Initiated by: {proposal.initiatingUserEmail}</div>
                <div>
                  Created: {new Date(proposal.createdAt).toLocaleString()} · Expires:{' '}
                  {new Date(proposal.expiresAt).toLocaleString()}
                </div>
                {proposal.approvingUserEmail && (
                  <div className="text-slate-400">
                    Decided by: {proposal.approvingUserEmail}
                    {proposal.decidedAt ? ` at ${new Date(proposal.decidedAt).toLocaleString()}` : ''}
                  </div>
                )}
              </div>

              {isPending && permissions.canDecideApprovals && (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!canApprove}
                    onClick={() => handleDecision(proposal.id, 'approved')}
                    title={
                      isSelfHighRisk
                        ? 'Dual control: cannot self-approve high/critical risk'
                        : needsSuperAdmin
                          ? 'Super Admin required for critical risk'
                          : 'Approve proposal'
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={!canReject}
                    onClick={() => handleDecision(proposal.id, 'rejected')}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-rose-900/60 hover:bg-rose-800/80 border border-rose-500/40 text-xs font-semibold text-rose-100 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              )}

              {proposal.approvalStatus === 'approved' &&
                permissions.canDecideApprovals &&
                onExecuteProposal && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          setActionError(null);
                          try {
                            const res = await onExecuteProposal(proposal.id, true);
                            setRunFeedback((prev) => ({ ...prev, [proposal.id]: res.summary }));
                          } catch (err) {
                            setActionError((err as Error).message);
                          }
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-medium text-slate-200 cursor-pointer"
                      >
                        Dry Run Preview
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          setActionError(null);
                          try {
                            const res = await onExecuteProposal(proposal.id, false);
                            setRunFeedback((prev) => ({ ...prev, [proposal.id]: res.summary }));
                          } catch (err) {
                            setActionError((err as Error).message);
                          }
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        Execute Safe Runbook
                      </button>
                    </div>
                    {runFeedback[proposal.id] && (
                      <div className="rounded-lg bg-slate-900/90 border border-slate-700 px-2.5 py-1.5 text-[11px] text-sky-200">
                        {runFeedback[proposal.id]}
                      </div>
                    )}
                  </div>
                )}

              {proposal.executionSummary && (
                <div className="rounded-lg bg-sky-950/40 border border-sky-500/30 px-2.5 py-1.5 text-[11px] text-sky-200">
                  {proposal.executionSummary}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
