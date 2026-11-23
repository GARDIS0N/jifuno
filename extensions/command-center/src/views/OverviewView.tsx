import {
  Activity,
  AlertOctagon,
  CheckSquare,
  Database,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import type { OpsOverviewResponse } from '../types/ops';
import {
  ErrorBanner,
  LoadingSkeleton,
  MetricCard,
  SectionHeader,
  StatusPill,
  UnavailableBanner,
  VerifiedFooterBadge,
} from '../components/StatusPrimitives';

interface OverviewViewProps {
  data: OpsOverviewResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onNavigateApprovals: () => void;
}

export function OverviewView({
  data,
  loading,
  error,
  onRefresh,
  onNavigateApprovals,
}: OverviewViewProps) {
  if (loading && !data) {
    return (
      <div className="space-y-4">
        <SectionHeader title="Overview" subtitle="Real-time operational snapshot" />
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Overview"
        subtitle="Platform operational status & key telemetry"
        timestamp={data?.timestamp}
        onRefresh={onRefresh}
        refreshing={loading}
      />

      {error && <ErrorBanner message={error} onRetry={onRefresh} />}

      {!data && !error && (
        <UnavailableBanner
          title="Overview Unavailable"
          message="No telemetry received from /api/ops/overview."
        />
      )}

      {data && (
        <>
          {/* Platform Operational Status Banner */}
          <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
                Platform Status
              </div>
              <div className="text-sm font-semibold text-slate-50 mt-0.5 capitalize">
                {data.platformStatus === 'operational'
                  ? 'All Core Systems Operational'
                  : data.platformStatus === 'degraded'
                    ? 'Degraded Service Detected'
                    : 'Telemetry Partially Connected'}
              </div>
            </div>
            <StatusPill status={data.platformStatus} />
          </div>

          {data.learners.availability === 'unavailable' && (
            <UnavailableBanner
              title="Database Telemetry Not Connected"
              message={
                data.learners.reason ||
                'Supabase admin_get_overview RPC is not connected. Metrics are shown as unavailable rather than mocked.'
              }
            />
          )}

          {/* Core KPI Grid */}
          <div className="grid grid-cols-2 gap-3">
            <MetricCard
              label="Active Learners (DAU)"
              value={data.learners.activeToday}
              unavailable={data.learners.availability === 'unavailable'}
              subtext={
                data.learners.availability === 'connected'
                  ? `WAU: ${data.learners.active7d ?? '—'} · MAU: ${data.learners.active30d ?? '—'}`
                  : 'Requires Supabase connection'
              }
              accent="green"
              icon={<Users className="w-3.5 h-3.5 text-emerald-400" />}
            />

            <MetricCard
              label="Registered Learners"
              value={data.learners.totalRegistered}
              unavailable={data.learners.availability === 'unavailable'}
              subtext={
                data.learners.availability === 'connected'
                  ? `Parents: ${data.learners.totalParents ?? 0}`
                  : 'Registration stats unavailable'
              }
              icon={<UserPlus className="w-3.5 h-3.5 text-sky-400" />}
            />

            <MetricCard
              label="API 5xx Errors (5m)"
              value={data.apiErrors.serverErrors5xx}
              subtext={`${data.apiErrors.errorRatePct}% error rate · ${data.apiErrors.avgLatencyMs}ms avg`}
              accent={data.apiErrors.serverErrors5xx > 0 ? 'red' : 'default'}
              icon={<Activity className="w-3.5 h-3.5 text-slate-400" />}
            />

            <MetricCard
              label="Critical Alerts"
              value={data.alerts.criticalCount}
              subtext={
                data.alerts.openReports !== null
                  ? `Open reports: ${data.alerts.openReports}`
                  : 'Open reports: not connected'
              }
              accent={data.alerts.criticalCount > 0 ? 'red' : 'default'}
              icon={<AlertOctagon className="w-3.5 h-3.5 text-rose-400" />}
            />
          </div>

          {/* API Reliability & Learner Engagement Telemetry Bars */}
          <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                API Reliability (5m Window)
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {data.apiErrors.windowRequests} reqs · {data.apiErrors.avgLatencyMs}ms avg
              </span>
            </div>
            {(() => {
              const total = Math.max(data.apiErrors.windowRequests, 1);
              const errPct = Math.min(100, Math.round((data.apiErrors.serverErrors5xx / total) * 100));
              const okPct = data.apiErrors.windowRequests === 0 ? 100 : 100 - errPct;
              return (
                <div className="space-y-1.5">
                  <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-500 transition-all"
                      style={{ width: `${okPct}%` }}
                      title={`Healthy responses: ${okPct}%`}
                    />
                    {errPct > 0 && (
                      <div
                        className="h-full bg-rose-500 transition-all"
                        style={{ width: `${errPct}%` }}
                        title={`5xx errors: ${errPct}%`}
                      />
                    )}
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400 tabular-nums">
                    <span>Success: {okPct}%</span>
                    <span>Lifetime 4xx: {data.apiErrors.lifetime4xx} · 5xx: {data.apiErrors.lifetime5xx}</span>
                  </div>
                </div>
              );
            })()}

            {data.learners.availability === 'connected' && data.learners.active30d !== null && (
              <div className="pt-2.5 border-t border-slate-800/80 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold uppercase tracking-wider text-slate-300">
                    Learner Stickiness (DAU / MAU)
                  </span>
                  <span className="text-emerald-300 font-semibold tabular-nums">
                    {data.learners.active30d > 0
                      ? `${Math.round(((data.learners.activeToday ?? 0) / data.learners.active30d) * 100)}%`
                      : '0%'}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full bg-yellow-400 transition-all"
                    style={{
                      width: `${
                        data.learners.active30d > 0
                          ? Math.min(100, Math.round(((data.learners.activeToday ?? 0) / data.learners.active30d) * 100))
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Auth, Database, Approvals Row */}
          <div className="space-y-2.5">
            <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <div>
                  <div className="text-xs font-medium text-slate-200">Authentication</div>
                  <div className="text-[11px] text-slate-400">
                    Supabase Auth · Role verified server-side
                  </div>
                </div>
              </div>
              <StatusPill status="verified" />
            </div>

            <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Database className="w-4 h-4 text-sky-400" />
                <div>
                  <div className="text-xs font-medium text-slate-200">PostgreSQL Database</div>
                  <div className="text-[11px] text-slate-400">
                    {data.databaseStatus.latencyMs !== null
                      ? `Latency: ${data.databaseStatus.latencyMs}ms`
                      : 'No active database ping'}
                  </div>
                </div>
              </div>
              <StatusPill status={data.databaseStatus.status} />
            </div>

            <button
              type="button"
              onClick={onNavigateApprovals}
              className="w-full text-left rounded-xl bg-[#111A2E] hover:bg-[#162139] border border-yellow-500/30 p-3 flex items-center justify-between transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <CheckSquare className="w-4 h-4 text-yellow-400" />
                <div>
                  <div className="text-xs font-medium text-slate-100">Pending Approvals</div>
                  <div className="text-[11px] text-slate-400">
                    Human authorization required before execution
                  </div>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-yellow-400/15 text-yellow-300 border border-yellow-400/35 text-xs font-semibold tabular-nums">
                {data.approvals.pendingCount}
              </span>
            </button>
          </div>

          <VerifiedFooterBadge />
        </>
      )}
    </div>
  );
}
