import { Cpu, Database, Globe, Radar, Shield } from 'lucide-react';
import type { OpsHealthMonitorResponse, OpsHealthResponse } from '../types/ops';
import {
  ErrorBanner,
  LoadingSkeleton,
  SectionHeader,
  StatusPill,
  UnavailableBanner,
} from '../components/StatusPrimitives';

interface SystemHealthViewProps {
  data: OpsHealthResponse | null;
  monitor?: OpsHealthMonitorResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

export function SystemHealthView({ data, monitor, loading, error, onRefresh }: SystemHealthViewProps) {
  if (loading && !data) {
    return (
      <div className="space-y-4">
        <SectionHeader title="System Health" subtitle="Service diagnostics & runtime metrics" />
        <LoadingSkeleton rows={3} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="System Health"
        subtitle="API, database, authentication, and runtime telemetry"
        timestamp={data?.timestamp}
        onRefresh={onRefresh}
        refreshing={loading}
      />

      {error && <ErrorBanner message={error} onRetry={onRefresh} />}

      {!data && !error && (
        <UnavailableBanner
          title="Health Telemetry Unavailable"
          message="Unable to load /api/ops/health."
        />
      )}

      {data && (
        <div className="space-y-3">
          {/* Services List */}
          <div className="rounded-xl bg-[#111A2E] border border-slate-800 divide-y divide-slate-800/80">
            <div className="p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-emerald-400" />
                <div>
                  <div className="text-xs font-medium text-slate-100">Operations & Core API</div>
                  <div className="text-[11px] text-slate-400">
                    {data.services.api.requestsInWindow} reqs/5m · {data.services.api.avgLatencyMs}ms avg ·{' '}
                    {data.services.api.errorRatePct}% 5xx
                  </div>
                </div>
              </div>
              <StatusPill
                status={data.services.api.status === 'operational' ? 'operational' : 'degraded'}
              />
            </div>

            <div className="p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Database className="w-4 h-4 text-sky-400" />
                <div>
                  <div className="text-xs font-medium text-slate-100">Supabase PostgreSQL</div>
                  <div className="text-[11px] text-slate-400">
                    {data.services.database.latencyMs !== null
                      ? `Probe latency: ${data.services.database.latencyMs}ms`
                      : 'Database not connected'}
                  </div>
                </div>
              </div>
              <StatusPill
                status={
                  data.services.database.status === 'connected'
                    ? 'connected'
                    : data.services.database.status === 'degraded'
                      ? 'degraded'
                      : 'unavailable'
                }
              />
            </div>

            <div className="p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Shield className="w-4 h-4 text-yellow-400" />
                <div>
                  <div className="text-xs font-medium text-slate-100">Supabase Authentication</div>
                  <div className="text-[11px] text-slate-400">Provider: {data.services.authentication.provider}</div>
                </div>
              </div>
              <StatusPill
                status={
                  data.services.authentication.status === 'operational'
                    ? 'operational'
                    : 'unavailable'
                }
              />
            </div>
          </div>

          {/* Runtime Resource Card */}
          <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
              Backend Runtime
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-[#0B1120] border border-slate-800/80 p-2">
                <div className="text-[10px] uppercase text-slate-500">Env</div>
                <div className="text-xs font-semibold text-slate-200 mt-0.5">{data.runtime.nodeEnv}</div>
              </div>
              <div className="rounded-lg bg-[#0B1120] border border-slate-800/80 p-2">
                <div className="text-[10px] uppercase text-slate-500">Uptime</div>
                <div className="text-xs font-semibold text-slate-200 mt-0.5 tabular-nums">
                  {data.runtime.uptimeSeconds}s
                </div>
              </div>
              <div className="rounded-lg bg-[#0B1120] border border-slate-800/80 p-2">
                <div className="text-[10px] uppercase text-slate-500">Heap</div>
                <div className="text-xs font-semibold text-slate-200 mt-0.5 tabular-nums">
                  {data.runtime.memory ? `${data.runtime.memory.heapUsedMB} MB` : '—'}
                </div>
              </div>
            </div>
          </div>

          {/* Health & Drift Monitor Snapshot */}
          {monitor && (
            <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <Radar className="w-3.5 h-3.5 text-yellow-400" />
                  Health &amp; Drift Monitor
                </div>
                <StatusPill status={monitor.availability} />
              </div>
              <div className="text-[11px] text-slate-400">
                Workflow: <code className="text-slate-300">{monitor.workflow}</code>
                {monitor.knownGapsCount !== null ? ` · Tracked known gaps: ${monitor.knownGapsCount}` : ''}
              </div>
              {monitor.lastReportExcerpt && (
                <pre className="rounded-lg bg-[#0B1120] border border-slate-800/80 p-2.5 text-[10px] text-slate-300 overflow-x-auto whitespace-pre-wrap max-h-32">
                  {monitor.lastReportExcerpt}
                </pre>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
