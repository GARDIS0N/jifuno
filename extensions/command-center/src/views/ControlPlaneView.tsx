import { CheckCircle2, Cpu, History, ShieldCheck, Terminal } from 'lucide-react';
import type { OpsControlPlaneResponse } from '../types/ops';
import {
  ErrorBanner,
  LoadingSkeleton,
  SectionHeader,
  StatusPill,
  UnavailableBanner,
} from '../components/StatusPrimitives';

interface ControlPlaneViewProps {
  data: OpsControlPlaneResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onNavigateApprovals: () => void;
}

export function ControlPlaneView({
  data,
  loading,
  error,
  onRefresh,
  onNavigateApprovals,
}: ControlPlaneViewProps) {
  if (loading && !data) {
    return (
      <div className="space-y-4">
        <SectionHeader title="Control Plane" subtitle="Autonomous operations, capabilities & execution history" />
        <LoadingSkeleton rows={3} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Control Plane"
        subtitle="Connected systems, guardrails & auditable execution ledger"
        timestamp={data?.timestamp}
        onRefresh={onRefresh}
        refreshing={loading}
      />

      {error && <ErrorBanner message={error} onRetry={onRefresh} />}

      {!data && !error && (
        <UnavailableBanner
          title="Control Plane Unavailable"
          message="Could not retrieve /api/ops/control-plane."
        />
      )}

      {data && (
        <div className="space-y-3.5">
          {/* Summary Strip */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onNavigateApprovals}
              className="rounded-xl bg-[#111A2E] hover:bg-[#162139] border border-yellow-500/30 p-3 text-left transition-colors cursor-pointer"
            >
              <div className="text-[10px] uppercase text-slate-400">Pending Approvals</div>
              <div className="text-lg font-semibold text-yellow-300 tabular-nums mt-0.5">
                {data.summary.pendingApprovalsCount}
              </div>
            </button>
            <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3">
              <div className="text-[10px] uppercase text-slate-400">Executed Runbooks</div>
              <div className="text-lg font-semibold text-sky-300 tabular-nums mt-0.5">
                {data.summary.executedRunbooksCount}
              </div>
            </div>
            <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3">
              <div className="text-[10px] uppercase text-slate-400">Active Incidents</div>
              <div className="text-lg font-semibold text-slate-100 tabular-nums mt-0.5">
                {data.summary.activeIncidentsCount}
              </div>
            </div>
          </div>

          {/* Connected Capabilities */}
          <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
              Active Capabilities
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
