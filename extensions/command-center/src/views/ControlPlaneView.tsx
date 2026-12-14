import { useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Cpu,
  History,
  OctagonX,
  Play,
  RotateCcw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import type { OpsControlPlaneResponse, OpsPermissions } from '../types/ops';
import {
  ErrorBanner,
  LoadingSkeleton,
  SectionHeader,
  StatusPill,
  UnavailableBanner,
} from '../components/StatusPrimitives';

interface ControlPlaneViewProps {
  permissions?: OpsPermissions;
  data: OpsControlPlaneResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onNavigateApprovals: () => void;
  onEmergencyStop?: (reason: string) => Promise<void>;
  onResumeEngine?: () => Promise<void>;
  onEnqueueDiagnostic?: (capabilityId: string) => Promise<void>;
  onRunNextTask?: () => Promise<void>;
  onRecoverFailed?: () => Promise<void>;
}

export function ControlPlaneView({
  permissions,
  data,
  loading,
  error,
  onRefresh,
  onNavigateApprovals,
  onEmergencyStop,
  onResumeEngine,
  onEnqueueDiagnostic,
  onRunNextTask,
  onRecoverFailed,
}: ControlPlaneViewProps) {
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const runAction = async (label: string, fn?: () => Promise<void>) => {
    if (!fn) return;
    setActionError(null);
    setBusyAction(label);
    try {
      await fn();
    } catch (err) {
      setActionError((err as Error).message || `${label} failed.`);
    } finally {
      setBusyAction(null);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <SectionHeader title="Control Plane" subtitle="Autonomous execution engine, capabilities & guardrails" />
        <LoadingSkeleton rows={3} />
      </div>
    );
  }

  const engine = data?.engine;
  const isStopped = Boolean(engine?.emergencyStop);
  const canOperateEngine = Boolean(permissions?.canViewAuditLogs);
  const canStop = Boolean(permissions?.canDecideApprovals);
  const canResume = Boolean(permissions?.canDecideCriticalApprovals);

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Control Plane"
        subtitle="Live autonomous agent status, task queue & Emergency STOP"
        timestamp={data?.timestamp}
        onRefresh={onRefresh}
        refreshing={loading}
      />

      {error && <ErrorBanner message={error} onRetry={onRefresh} />}
      {actionError && <ErrorBanner message={actionError} />}

      {!data && !error && (
        <UnavailableBanner
          title="Control Plane Unavailable"
          message="Could not retrieve /api/ops/control-plane."
        />
      )}

      {data && (
        <div className="space-y-3.5">
          {/* Live Agent Status & Emergency STOP Control */}
          <div
            className={`rounded-xl p-3.5 border space-y-2.5 ${
              isStopped
                ? 'bg-rose-950/40 border-rose-500/50'
                : 'bg-[#111A2E] border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  Autonomous Engine Status
                </div>
                <div className="text-sm font-semibold text-slate-50 mt-0.5 capitalize">
                  {isStopped
                    ? 'EMERGENCY STOP ACTIVE'
                    : engine?.agentStatus === 'executing'
                      ? `Executing: ${engine.activeTask?.title ?? 'Task'}`
                      : 'Ready (Idle)'}
                </div>
              </div>
              <StatusPill
                status={
                  isStopped
                    ? 'critical'
                    : engine?.agentStatus === 'executing'
                      ? 'pending'
                      : 'operational'
                }
                label={isStopped ? 'STOPPED' : engine?.agentStatus?.toUpperCase() || 'READY'}
              />
            </div>

            {isStopped && engine?.emergencyStopReason && (
              <div className="text-[11px] text-rose-200">
                Halted by {engine.emergencyStoppedBy}: {engine.emergencyStopReason}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {canStop && !isStopped && onEmergencyStop && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() =>
                    runAction('Emergency STOP', () =>
                      onEmergencyStop('Operator triggered Emergency STOP from Side Panel.')
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 disabled:opacity-50 text-xs font-bold text-white cursor-pointer"
                >
                  <OctagonX className="w-3.5 h-3.5" />
                  Emergency STOP
                </button>
              )}

              {canResume && isStopped && onResumeEngine && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => runAction('Resume Engine', onResumeEngine)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Resume Engine (Super Admin)
                </button>
              )}

              {canOperateEngine && !isStopped && onEnqueueDiagnostic && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() =>
                    runAction('Queue Health Probe', () => onEnqueueDiagnostic('health_probe'))
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-medium text-slate-200 cursor-pointer"
                >
                  + Queue Health Probe
                </button>
              )}

              {canOperateEngine && !isStopped && onRunNextTask && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => runAction('Run Next Task', onRunNextTask)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-700/80 hover:bg-emerald-600 text-[11px] font-semibold text-white cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  Run Next
                </button>
              )}

              {canOperateEngine &&
                !isStopped &&
                onRecoverFailed &&
                (engine?.counts.retryPending ?? 0) > 0 && (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => runAction('Recover Retryable', onRecoverFailed)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yellow-500/20 hover:bg-yellow-500/30 border border-yellow-400/40 text-[11px] font-semibold text-yellow-200 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Recover ({engine?.counts.retryPending})
                  </button>
                )}
            </div>
          </div>

          {/* Summary Strip */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onNavigateApprovals}
              className="rounded-xl bg-[#111A2E] hover:bg-[#162139] border border-yellow-500/30 p-3 text-left transition-colors cursor-pointer"
            >
              <div className="text-[10px] uppercase text-slate-400">Pending Approvals</div>
              <div className="text-lg font-semibold text-yellow-300 tabular-nums mt-0.5">
                {data.summary.pendingApprovalsCount + (engine?.counts.awaitingApproval ?? 0)}
              </div>
            </button>
            <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3">
              <div className="text-[10px] uppercase text-slate-400">Queued / Done</div>
              <div className="text-lg font-semibold text-emerald-300 tabular-nums mt-0.5">
                {engine ? `${engine.counts.pending} / ${engine.counts.completed}` : data.summary.executedRunbooksCount}
              </div>
            </div>
            <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3">
              <div className="text-[10px] uppercase text-slate-400">Failed / Retry</div>
              <div className="text-lg font-semibold text-rose-300 tabular-nums mt-0.5">
                {engine ? engine.counts.failed + engine.counts.retryPending : 0}
              </div>
            </div>
          </div>

          {/* Failed / Retryable Tasks */}
          {engine && engine.failedTasks.length > 0 && (
            <div className="rounded-xl bg-rose-950/30 border border-rose-500/35 p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-200">
                <AlertOctagon className="w-3.5 h-3.5 text-rose-400" />
                Failed &amp; Retry-Pending Tasks ({engine.failedTasks.length})
              </div>
              {engine.failedTasks.map((t) => (
                <div key={t.id} className="rounded-lg bg-[#0B1120] border border-rose-500/20 p-2 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-200 truncate">{t.title}</span>
                    <StatusPill status={t.state === 'RETRY_PENDING' ? 'pending' : 'rejected'} label={t.state} />
                  </div>
                  {t.failureReason && (
                    <div className="text-[10px] text-rose-300 mt-0.5">{t.failureClass}: {t.failureReason}</div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Connected Capabilities & MCP Tools */}
          <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
              Active Capabilities &amp; MCP Registry
            </div>
            <div className="divide-y divide-slate-800/80">
              {data.capabilities.map((cap) => (
                <div key={cap.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-200 truncate">{cap.name}</div>
                    <div className="text-[10px] text-slate-500">{cap.scope}</div>
                  </div>
                  <StatusPill
                    status={
                      cap.status === 'operational'
                        ? 'operational'
                        : cap.status === 'degraded'
                          ? 'degraded'
                          : cap.status === 'partial'
                            ? 'partial'
                            : 'unavailable'
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Safety Guardrails */}
          <div className="rounded-xl bg-emerald-950/25 border border-emerald-700/35 p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Enforced Production Guardrails
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10px] text-emerald-200/80">
              <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-400" /> No auto DB writes</span>
              <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-400" /> No auto payments</span>
              <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-400" /> No auto account delete</span>
              <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-400" /> No auto deploys</span>
            </div>
          </div>

          {/* Allowlisted Safe Runbooks */}
          <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <Terminal className="w-3.5 h-3.5 text-yellow-400" />
              Allowlisted Safe Runbooks (Post-Approval Only)
            </div>
            <div className="space-y-1.5">
              {data.summary.safeRunbooks.map((rb) => (
                <div key={rb.id} className="rounded-lg bg-[#0B1120] border border-slate-800/80 p-2">
                  <div className="font-mono text-[11px] text-emerald-300">{rb.id}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{rb.description}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Auditable Executions */}
          <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <History className="w-3.5 h-3.5 text-sky-400" />
              Recent Execution History ({data.recentExecutions.length})
            </div>
            {data.recentExecutions.length === 0 ? (
              <div className="text-xs text-slate-500">No in-process operations recorded yet.</div>
            ) : (
              <div className="space-y-1.5">
                {data.recentExecutions.slice(0, 8).map((ex) => (
                  <div
                    key={ex.id}
                    className="rounded-lg bg-[#0B1120] border border-slate-800/80 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10px]"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-emerald-300">{ex.action}</span>
                      <span className="text-slate-500"> · {ex.actor} ({ex.role})</span>
                    </div>
                    <span className="text-slate-500 shrink-0 tabular-nums">
                      {new Date(ex.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
