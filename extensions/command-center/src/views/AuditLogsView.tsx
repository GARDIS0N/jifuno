import { useState } from 'react';
import { FileText, Search } from 'lucide-react';
import type { OpsAuditLogsResponse, OpsPermissions } from '../types/ops';
import {
  AccessDeniedCard,
  ErrorBanner,
  LoadingSkeleton,
  SectionHeader,
  UnavailableBanner,
} from '../components/StatusPrimitives';

interface AuditLogsViewProps {
  permissions: OpsPermissions;
  data: OpsAuditLogsResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

export function AuditLogsView({
  permissions,
  data,
  loading,
  error,
  onRefresh,
}: AuditLogsViewProps) {
  const [filter, setFilter] = useState('');

  if (!permissions.canViewAuditLogs) {
    return (
      <div className="space-y-4">
        <SectionHeader title="Audit Logs" subtitle="Administrative action ledger" />
        <AccessDeniedCard requiredRoles="Super Admin, Admin, Developer" />
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <SectionHeader title="Audit Logs" subtitle="Administrative action ledger" />
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  const normalizedFilter = filter.trim().toLowerCase();
  const filteredItems = (data?.items ?? []).filter((item) => {
    if (!normalizedFilter) return true;
    return (
      item.action.toLowerCase().includes(normalizedFilter) ||
      (item.entity || '').toLowerCase().includes(normalizedFilter) ||
      (item.actorName || '').toLowerCase().includes(normalizedFilter)
    );
  });

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Audit Logs"
        subtitle="Immutable record of administrative & approval actions"
        timestamp={data?.timestamp}
        onRefresh={onRefresh}
        refreshing={loading}
      />

      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter by action, entity, or actor…"
          className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#111A2E] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
        />
      </div>

      {error && <ErrorBanner message={error} onRetry={onRefresh} />}

      {data && data.availability !== 'connected' && data.note && (
        <UnavailableBanner title="Audit Store Status" message={data.note} />
      )}

      {data && filteredItems.length === 0 && (
        <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-4 text-xs text-slate-400 flex items-center gap-2">
          <FileText className="w-4 h-4 text-slate-500" />
          <span>No matching audit log entries.</span>
        </div>
      )}

      {data && filteredItems.length > 0 && (
        <div className="space-y-2">
          {filteredItems.map((log) => (
            <div
              key={log.id}
              className="rounded-xl bg-[#111A2E] border border-slate-800 p-3 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold text-emerald-300">
                  {log.action}
                </span>
                <span className="text-[10px] text-slate-500 tabular-nums">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Actor: {log.actorName || log.actorId || 'System'}
                {log.entity ? ` · Entity: ${log.entity}` : ''}
                {log.entityId ? ` (${log.entityId})` : ''}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
