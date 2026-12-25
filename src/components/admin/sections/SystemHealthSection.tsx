import React, { useEffect, useState } from 'react';
import { Activity, Database, Globe, RefreshCw, Server } from 'lucide-react';
import {
  adminService,
  AdminServiceError,
  MaintenanceLogItem
} from '../../../services/adminService.js';
import {
  AdminCard,
  AdminDataTable,
  ErrorState,
  StatTile,
  StatusBadge,
  toneForStatus
} from '../ui/AdminPrimitives.js';

const SystemHealthSection: React.FC = () => {
  const [dbHealth, setDbHealth] = useState<{ status: 'HEALTHY' | 'DEGRADED' | 'DOWN'; latencyMs: number }>({
    status: 'HEALTHY',
    latencyMs: 0
  });
  const [apiHealth, setApiHealth] = useState<{ status: 'HEALTHY' | 'DEGRADED' | 'DOWN'; latencyMs: number; detail?: string }>({
    status: 'HEALTHY',
    latencyMs: 0
  });
  const [logs, setLogs] = useState<MaintenanceLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AdminServiceError | null>(null);

  const checkHealth = async () => {
    setLoading(true);
    setError(null);

    const apiStart = Date.now();
    const apiPromise = fetch('/api/health')
      .then(async res => ({
        status: (res.ok ? 'HEALTHY' : 'DEGRADED') as 'HEALTHY' | 'DEGRADED' | 'DOWN',
        latencyMs: Date.now() - apiStart,
        detail: `HTTP ${res.status}`
      }))
      .catch(() => ({
        status: 'DEGRADED' as const,
        latencyMs: Date.now() - apiStart,
        detail: 'API endpoint unreachable in current host'
      }));

    const [dbRes, apiRes, logRes] = await Promise.all([
      adminService.getSystemHealth(),
      apiPromise,
      adminService.getMaintenanceLogs()
    ]);

    if (dbRes.error) setError(dbRes.error);
    setDbHealth({ status: dbRes.status, latencyMs: dbRes.latencyMs });
    setApiHealth(apiRes);
    setLogs(logRes.logs || []);
    setLoading(false);
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            System Health
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Live Supabase database health, Vercel/Express API responsiveness, and scheduled maintenance logs.
          </p>
        </div>
        <button
          type="button"
          onClick={checkHealth}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Re-check
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatTile
          label="Supabase Database"
          value={dbHealth.status}
          subtext={`RPC round-trip: ${dbHealth.latencyMs} ms`}
          icon={<Database className="w-5 h-5" />}
          tone={dbHealth.status === 'HEALTHY' ? 'green' : dbHealth.status === 'DEGRADED' ? 'gold' : 'red'}
        />
        <StatTile
          label="Vercel / API Runtime"
          value={apiHealth.status}
          subtext={`${apiHealth.detail || 'Checked'} • ${apiHealth.latencyMs} ms`}
          icon={<Globe className="w-5 h-5" />}
          tone={apiHealth.status === 'HEALTHY' ? 'green' : 'gold'}
        />
        <StatTile
          label="Maintenance Jobs Logged"
          value={logs.length}
          subtext={logs[0] ? `Last run: ${new Date(logs[0].executed_at).toLocaleDateString()}` : 'No jobs logged yet'}
          icon={<Server className="w-5 h-5" />}
          tone="neutral"
        />
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={error.isAccessDenied ? undefined : checkHealth} />
      ) : (
        <AdminCard
          title="Recent Maintenance & Error Logs"
          subtitle="From public.maintenance_logs"
          actions={
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <Activity className="w-3.5 h-3.5" />
              Live telemetry
            </span>
          }
        >
          <AdminDataTable
            rows={logs}
            loading={loading}
            emptyTitle="No maintenance logs recorded yet"
            emptyDescription="Scheduled nightly maintenance and weekly summary runs will appear here."
            columns={[
              {
                key: 'job',
                header: 'Job / Service',
                sortable: true,
                sortValue: l => l.job_name,
                render: l => <span className="text-xs font-bold">{l.job_name}</span>
              },
              {
                key: 'status',
                header: 'Status',
                sortable: true,
                sortValue: l => l.status,
                render: l => <StatusBadge label={l.status} tone={toneForStatus(l.status)} />
              },
              {
                key: 'details',
                header: 'Details',
                render: l => <p className="text-xs text-slate-700 dark:text-slate-300 max-w-md break-words">{l.details || '—'}</p>
              },
              {
                key: 'time',
                header: 'Executed At',
                sortable: true,
                sortValue: l => l.executed_at,
                render: l => <span className="text-xs text-slate-600 dark:text-slate-400">{new Date(l.executed_at).toLocaleString()}</span>
              }
            ]}
          />
        </AdminCard>
      )}
    </div>
  );
};

export default SystemHealthSection;
