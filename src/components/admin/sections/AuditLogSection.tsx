import React, { useEffect, useMemo, useState } from 'react';
import { Download, Lock, RefreshCw, Search } from 'lucide-react';
import {
  adminService,
  AdminRoleInfo,
  AdminServiceError,
  AuditLogEntry
} from '../../../services/adminService.js';
import {
  AdminCard,
  AdminDataTable,
  ErrorState,
  StatusBadge
} from '../ui/AdminPrimitives.js';

interface AuditLogSectionProps {
  roleInfo?: AdminRoleInfo | null;
}

const AuditLogSection: React.FC<AuditLogSectionProps> = ({ roleInfo }) => {
  const isSuperAdmin = !roleInfo || roleInfo.role === 'super_admin';
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(isSuperAdmin);
  const [error, setError] = useState<AdminServiceError | null>(null);
  const [adminFilter, setAdminFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [page, setPage] = useState(1);

  const loadLogs = async (force: boolean = false) => {
    if (!isSuperAdmin) {
      setLogs([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const res = await adminService.getAuditLogs(force);
    if (res.error) setError(res.error);
    setLogs(res.logs || []);
    setLoading(false);
  };

  useEffect(() => {
    loadLogs();
  }, [isSuperAdmin]);

  const distinctActions = useMemo(
    () => Array.from(new Set(logs.map(l => l.action))).sort(),
    [logs]
  );

  const filteredLogs = useMemo(() => {
    const q = adminFilter.trim().toLowerCase();
    return logs.filter(l => {
      if (actionFilter !== 'ALL' && l.action !== actionFilter) return false;
      if (q && !l.admin_name.toLowerCase().includes(q) && !l.admin_id.toLowerCase().includes(q)) {
        return false;
      }
      if (dateFrom) {
        const ts = new Date(l.created_at).getTime();
        const fromTs = new Date(dateFrom).getTime();
        if (Number.isFinite(fromTs) && ts < fromTs) return false;
      }
      return true;
    });
  }, [logs, adminFilter, actionFilter, dateFrom]);

  const exportCsv = () => {
    const escape = (v: string) => `"${String(v || '').replace(/"/g, '""')}"`;
    const rows = [
      ['Timestamp', 'Admin ID', 'Admin', 'Action', 'Target', 'Details'].join(','),
      ...filteredLogs.map(l =>
        [l.created_at, l.admin_id, l.admin_name, l.action, l.target_entity, l.details].map(escape).join(',')
      )
    ].join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jifuno-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            Audit Log
            <StatusBadge label="Read-Only" tone="neutral" />
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Immutable record of administrative actions across review decisions, settings edits, reports, and role changes.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredLogs.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => loadLogs(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {!isSuperAdmin ? (
        <AdminCard
          title="Super Admin Access Required"
          subtitle="Enforced by Postgres RLS policy (audit_select)"
        >
          <div className="flex items-start gap-3 p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100">
            <Lock className="w-5 h-5 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
            <div className="space-y-1 text-xs leading-relaxed">
              <p className="font-bold">
                Your current role ({roleInfo?.role || 'unknown'}) cannot read the audit log.
              </p>
              <p className="text-amber-900/90 dark:text-amber-200/90">
                Viewing <code className="font-mono">admin_audit_log</code> is restricted to{' '}
                <code className="font-mono">super_admin</code> accounts at the database level. Your administrative
                actions are still recorded automatically by server triggers and the audit RPC.
              </p>
            </div>
          </div>
        </AdminCard>
      ) : error ? (
        <ErrorState
          message={
            error.isAccessDenied
              ? 'Audit log read access is restricted to super_admin accounts by database RLS.'
              : error.message
          }
          onRetry={error.isAccessDenied ? undefined : () => loadLogs(true)}
        />
      ) : (
        <AdminCard
          title={`Entries (${filteredLogs.length})`}
          subtitle="Protected against edits or deletions by database policies"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  aria-label="Filter by admin"
                  value={adminFilter}
                  onChange={e => {
                    setAdminFilter(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filter admin ID/name..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 w-52"
                />
              </div>
              <select
                aria-label="Filter by action"
                value={actionFilter}
                onChange={e => {
                  setActionFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Actions</option>
                {distinctActions.map(a => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
              <input
                type="date"
                aria-label="Filter from date"
                value={dateFrom}
                onChange={e => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200"
              />
            </div>
          }
        >
          <div className="mb-3 flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
            <Lock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>Audit logs are append-only. No edit or delete operations are permitted.</span>
          </div>
          <AdminDataTable
            rows={filteredLogs}
            loading={loading}
            page={page}
            pageSize={20}
            onPageChange={setPage}
            emptyTitle="No audit log entries match your filters"
            columns={[
              {
                key: 'time',
                header: 'When',
                sortable: true,
                sortValue: l => l.created_at,
                render: l => (
                  <span className="text-xs whitespace-nowrap text-slate-600 dark:text-slate-400">
                    {new Date(l.created_at).toLocaleString()}
                  </span>
                )
              },
              {
                key: 'admin',
                header: 'Actor',
                sortable: true,
                sortValue: l => l.admin_name,
                render: l => (
                  <div className="text-xs">
                    <div className="font-semibold">{l.admin_name}</div>
                    {l.admin_id && <div className="text-[11px] font-mono text-slate-500">{l.admin_id.slice(0, 12)}</div>}
                  </div>
                )
              },
              {
                key: 'action',
                header: 'Action',
                sortable: true,
                sortValue: l => l.action,
                render: l => <StatusBadge label={l.action} tone="gold" />
              },
              {
                key: 'target',
                header: 'Target',
                render: l => <span className="text-xs font-mono">{l.target_entity}</span>
              },
              {
                key: 'details',
                header: 'Details',
                render: l => (
                  <p className="text-xs text-slate-700 dark:text-slate-300 max-w-md break-words">
                    {l.details || '—'}
                  </p>
                )
              }
            ]}
          />
        </AdminCard>
      )}
    </div>
  );
};

export default AuditLogSection;
