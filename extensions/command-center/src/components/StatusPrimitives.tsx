import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, Info, ShieldAlert, WifiOff } from 'lucide-react';
import type { OpsRole } from '../types/ops';

export const ROLE_LABELS: Record<OpsRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  developer: 'Developer',
  support: 'Support',
  viewer: 'Viewer',
};

export function RoleBadge({ role }: { role: OpsRole }) {
  const styles: Record<OpsRole, string> = {
    super_admin: 'bg-yellow-400/15 text-yellow-300 border-yellow-400/40',
    admin: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    developer: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    support: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
    viewer: 'bg-slate-700/60 text-slate-300 border-slate-600/60',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold tracking-wide uppercase border ${styles[role]}`}
    >
      {ROLE_LABELS[role]}
    </span>
  );
}

export function StatusPill({
  status,
  label,
}: {
  status: 'operational' | 'connected' | 'verified' | 'degraded' | 'partial' | 'unavailable' | 'critical' | 'pending' | 'approved' | 'rejected' | 'expired' | 'executed';
  label?: string;
}) {
  const config: Record<string, { cls: string; dot: string; text: string }> = {
    operational: { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: 'bg-emerald-400', text: 'Operational' },
    connected: { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: 'bg-emerald-400', text: 'Connected' },
    verified: { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: 'bg-emerald-400', text: 'Verified' },
    approved: { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: 'bg-emerald-400', text: 'Approved' },
    executed: { cls: 'bg-sky-500/15 text-sky-300 border-sky-500/35', dot: 'bg-sky-400', text: 'Executed' },
    degraded: { cls: 'bg-yellow-400/15 text-yellow-300 border-yellow-400/35', dot: 'bg-yellow-400', text: 'Degraded' },
    partial: { cls: 'bg-yellow-400/15 text-yellow-300 border-yellow-400/35', dot: 'bg-yellow-400', text: 'Partial' },
    pending: { cls: 'bg-yellow-400/15 text-yellow-300 border-yellow-400/35', dot: 'bg-yellow-400', text: 'Pending' },
    unavailable: { cls: 'bg-slate-800 text-slate-400 border-slate-700', dot: 'bg-slate-500', text: 'Not Connected' },
    expired: { cls: 'bg-slate-800 text-slate-400 border-slate-700', dot: 'bg-slate-500', text: 'Expired' },
    critical: { cls: 'bg-rose-500/15 text-rose-300 border-rose-500/35', dot: 'bg-rose-400', text: 'Critical' },
    rejected: { cls: 'bg-rose-500/15 text-rose-300 border-rose-500/35', dot: 'bg-rose-400', text: 'Rejected' },
  };

  const c = config[status] ?? config.unavailable;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${c.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {label ?? c.text}
    </span>
  );
}

export function MetricCard({
  label,
  value,
  subtext,
  accent = 'default',
  unavailable = false,
  icon,
}: {
  label: string;
  value: string | number | null;
  subtext?: string;
  accent?: 'default' | 'green' | 'yellow' | 'red';
  unavailable?: boolean;
  icon?: React.ReactNode;
}) {
  const accentBorder = {
    default: 'border-slate-800/90',
    green: 'border-emerald-700/50',
    yellow: 'border-yellow-500/40',
    red: 'border-rose-500/40',
  }[accent];

  return (
    <div
      className={`rounded-xl bg-[#111A2E] border ${accentBorder} p-3.5 transition-colors hover:border-slate-700`}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          {label}
        </span>
        {icon && <span className="text-slate-400">{icon}</span>}
      </div>
      {unavailable || value === null ? (
        <div className="flex items-center gap-1.5 text-slate-400 text-sm font-medium mt-1">
          <WifiOff className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>Not connected</span>
        </div>
      ) : (
        <div className="text-xl font-semibold tracking-tight text-slate-50 tabular-nums">
          {value}
        </div>
      )}
      {subtext && (
        <p className="text-[11px] text-slate-400 mt-1 leading-snug">{subtext}</p>
      )}
    </div>
  );
}

export function UnavailableBanner({ title, message }: { title: string; message: string }) {
  return (
    <div
      role="status"
      className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5 flex items-start gap-3"
    >
      <Info className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
      <div className="min-w-0">
        <h4 className="text-xs font-semibold text-slate-200">{title}</h4>
        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{message}</p>
      </div>
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl bg-rose-950/50 border border-rose-500/40 p-3.5 flex items-start justify-between gap-3"
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
        <p className="text-xs text-rose-200 leading-relaxed">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 text-xs font-medium border border-rose-500/40 transition-colors cursor-pointer"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function AccessDeniedCard({ requiredRoles }: { requiredRoles: string }) {
  return (
    <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-5 text-center space-y-2">
      <div className="w-9 h-9 rounded-full bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mx-auto">
        <ShieldAlert className="w-4 h-4 text-rose-400" />
      </div>
      <h3 className="text-sm font-semibold text-slate-100">Insufficient Permissions</h3>
      <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
        This operational module requires one of the following verified roles:{' '}
        <span className="text-slate-200 font-medium">{requiredRoles}</span>.
      </p>
    </div>
  );
}

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading operational data" className="space-y-3 animate-pulse">
      <div className="grid grid-cols-2 gap-3">
        <div className="h-20 rounded-xl bg-slate-800/70" />
        <div className="h-20 rounded-xl bg-slate-800/70" />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-14 rounded-xl bg-slate-800/50" />
      ))}
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  timestamp,
  onRefresh,
  refreshing = false,
}: {
  title: string;
  subtitle: string;
  timestamp?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800/80">
      <div>
        <h2 className="text-sm font-semibold text-slate-50 tracking-tight">{title}</h2>
        <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {timestamp && (
          <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-slate-500 tabular-nums">
            <Clock className="w-3 h-3" />
            {new Date(timestamp).toLocaleTimeString()}
          </span>
        )}
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="px-2.5 py-1 rounded-lg bg-[#17233C] hover:bg-slate-800 border border-slate-700/80 text-[11px] font-medium text-slate-200 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        )}
      </div>
    </div>
  );
}

export function VerifiedFooterBadge() {
  return (
    <div className="flex items-center gap-1.5 text-[10px] text-slate-500 pt-2">
      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
      <span>Server-verified RBAC · RLS enforced · Zero mock telemetry</span>
    </div>
  );
}
