import { useState } from 'react';
import { Bell, CheckCircle2, Flag } from 'lucide-react';
import type { OpsAlertsResponse, OpsPermissions } from '../types/ops';
import {
  ErrorBanner,
  LoadingSkeleton,
  SectionHeader,
  StatusPill,
  UnavailableBanner,
} from '../components/StatusPrimitives';

interface AlertsViewProps {
  permissions?: OpsPermissions;
  data: OpsAlertsResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onAcknowledge?: (alertId: string) => Promise<void>;
}

export function AlertsView({
  permissions,
  data,
  loading,
  error,
  onRefresh,
  onAcknowledge,
}: AlertsViewProps) {
  const [ackError, setAckError] = useState<string | null>(null);
  const canAck = Boolean(permissions?.canProposeApprovals && onAcknowledge);

  const handleAck = async (id: string) => {
    if (!onAcknowledge) return;
    setAckError(null);
    try {
      await onAcknowledge(id);
    } catch (err) {
      setAckError((err as Error).message || 'Could not acknowledge alert.');
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <SectionHeader title="Alerts" subtitle="Active operational alerts & problem reports" />
        <LoadingSkeleton rows={3} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Alerts"
        subtitle="Runtime error spikes, persistent alerts, and open reports"
        timestamp={data?.timestamp}
        onRefresh={onRefresh}
        refreshing={loading}
      />

      {error && <ErrorBanner message={error} onRetry={onRefresh} />}
      {ackError && <ErrorBanner message={ackError} />}

      {data && data.availability !== 'connected' && data.note && (
        <UnavailableBanner title="Partial Alert Telemetry" message={data.note} />
      )}

      {data && (
        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-yellow-400" />
              Operational Alerts ({data.items.length})
            </h3>
            {data.items.length === 0 ? (
              <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-4 flex items-center gap-2.5 text-xs text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>No active operational alerts right now.</span>
              </div>
            ) : (
              data.items.map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">{alert.title}</span>
                    <StatusPill
                      status={
                        alert.status === 'acknowledged'
                          ? 'operational'
                          : alert.severity === 'critical' || alert.severity === 'error'
                            ? 'critical'
                            : 'degraded'
                      }
                      label={alert.status === 'acknowledged' ? 'ACK' : alert.severity.toUpperCase()}
                    />
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{alert.message}</p>
                  <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                    <span>
                      Service: {alert.service} · Source: {alert.source}
                      {alert.acknowledgedBy ? ` · Ack by ${alert.acknowledgedBy}` : ''}
                    </span>
                    {canAck && alert.status !== 'acknowledged' && (
                      <button
                        type="button"
                        onClick={() => handleAck(alert.id)}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium cursor-pointer"
                      >
                        Acknowledge
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Flag className="w-3.5 h-3.5 text-emerald-400" />
              Open Learner Problem Reports ({data.openProblemReports.length})
            </h3>
            {data.openProblemReports.length === 0 ? (
              <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 text-xs text-slate-400">
                No open problem reports returned.
              </div>
            ) : (
              data.openProblemReports.map((report) => (
                <div
                  key={report.reportId}
                  className="rounded-xl bg-[#111A2E] border border-slate-800 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-[11px] text-emerald-300">{report.questionId}</span>
                    <span className="text-[10px] text-slate-500">
                      {new Date(report.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{report.note}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
