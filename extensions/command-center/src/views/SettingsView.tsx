import React, { useState } from 'react';
import { CheckCircle2, Lock, Save, Terminal, Trash2 } from 'lucide-react';
import type { CommandCenterConfig, OpsPermissions, OpsSessionUser } from '../types/ops';
import { RoleBadge, SectionHeader } from '../components/StatusPrimitives';
import { clearOpsLogs, getOpsLogs } from '../lib/logger';

interface SettingsViewProps {
  config: CommandCenterConfig;
  user: OpsSessionUser;
  permissions: OpsPermissions;
  onSaveConfig: (next: CommandCenterConfig) => Promise<void>;
  onSignOut: () => void;
}

export function SettingsView({
  config,
  user,
  permissions,
  onSaveConfig,
  onSignOut,
}: SettingsViewProps) {
  const [apiBaseUrl, setApiBaseUrl] = useState(config.apiBaseUrl);
  const [supabaseUrl, setSupabaseUrl] = useState(config.supabaseUrl);
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(config.supabaseAnonKey);
  const [saved, setSaved] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [diagLogs, setDiagLogs] = useState(() => getOpsLogs());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveConfig({ ...config, apiBaseUrl, supabaseUrl, supabaseAnonKey });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Settings"
        subtitle="Extension endpoints, verified session, and security posture"
      />

      {/* Verified Session Card */}
      <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-200">Verified Operator Session</span>
          <RoleBadge role={user.role} />
        </div>
        <div className="text-[11px] text-slate-400 space-y-0.5">
          <div>Email: {user.email}</div>
          <div>User ID: {user.id}</div>
          <div>DB Role: {user.rawDbRole}</div>
        </div>
      </div>

      {/* Permissions Matrix */}
      <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-2">
        <div className="text-xs font-semibold text-slate-200">Server-Verified Capabilities</div>
        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          {[
            ['Overview & Health', permissions.canViewOverview],
            ['Learner Lookup', permissions.canSearchLearners],
            ['Payments (Read)', Boolean(permissions.canViewPayments)],
            ['Report Triage', Boolean(permissions.canTriageReports)],
            ['Audit Logs', permissions.canViewAuditLogs],
            ['Propose Actions', permissions.canProposeApprovals],
            ['Approve / Reject', permissions.canDecideApprovals],
            ['Critical Approvals', permissions.canDecideCriticalApprovals],
          ].map(([label, allowed]) => (
            <div
              key={String(label)}
              className={`px-2 py-1 rounded-md border flex items-center justify-between ${
                allowed
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  : 'bg-slate-900/70 border-slate-800 text-slate-500'
              }`}
            >
              <span>{label}</span>
              <span>{allowed ? 'Yes' : 'No'}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Endpoint Configuration */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-200">Connection Endpoints</span>
          {saved && (
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
              <CheckCircle2 className="w-3 h-3" /> Saved
            </span>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor="set-api" className="block text-[11px] text-slate-400">
            Jifuno Backend Base URL
          </label>
          <input
            id="set-api"
            type="url"
            value={apiBaseUrl}
            onChange={(e) => setApiBaseUrl(e.target.value)}
            className="w-full rounded-lg bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="set-sb-url" className="block text-[11px] text-slate-400">
            Supabase Project URL
          </label>
          <input
            id="set-sb-url"
            type="url"
            value={supabaseUrl}
            onChange={(e) => setSupabaseUrl(e.target.value)}
            className="w-full rounded-lg bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="set-sb-key" className="block text-[11px] text-slate-400">
            Supabase Public Anon Key
          </label>
          <input
            id="set-sb-key"
            type="password"
            value={supabaseAnonKey}
            onChange={(e) => setSupabaseAnonKey(e.target.value)}
            className="w-full rounded-lg bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white transition-colors cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          Save Settings
        </button>
      </form>

      {/* Diagnostics Log Drawer (PII-Free) */}
      <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setDiagLogs(getOpsLogs());
              setShowLogs((v) => !v);
            }}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5 text-sky-400" />
            Client Diagnostics ({diagLogs.length})
          </button>
          {showLogs && diagLogs.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearOpsLogs();
                setDiagLogs([]);
              }}
              className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" /> Clear
            </button>
          )}
        </div>
        {showLogs && (
          <div className="max-h-40 overflow-y-auto space-y-1 font-mono text-[10px]">
            {diagLogs.length === 0 ? (
              <div className="text-slate-500">No diagnostic events recorded yet.</div>
            ) : (
              diagLogs.slice(0, 20).map((entry) => (
                <div
                  key={entry.id}
                  className="rounded bg-[#0B1120] border border-slate-800/80 px-2 py-1 text-slate-300"
                >
                  <span className="text-slate-500">
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </span>{' '}
                  <span className={entry.level === 'error' ? 'text-rose-400' : entry.level === 'warn' ? 'text-yellow-300' : 'text-emerald-400'}>
                    [{entry.level.toUpperCase()}]
                  </span>{' '}
                  {entry.message}
                  {entry.durationMs !== undefined ? ` (${entry.durationMs}ms)` : ''}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Security Guarantee */}
      <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 space-y-1.5 text-[11px] text-slate-400">
        <div className="flex items-center gap-1.5 text-slate-200 font-semibold">
          <Lock className="w-3.5 h-3.5 text-emerald-400" />
          Security Posture
        </div>
        <ul className="list-disc list-inside space-y-0.5">
          <li>Manifest V3 least-privilege permissions (sidePanel, storage only)</li>
          <li>No service-role keys, payment secrets, or GitHub tokens in extension</li>
          <li>Server-side role verification &amp; RLS enforced on every request</li>
        </ul>
      </div>

      <button
        type="button"
        onClick={onSignOut}
        className="w-full py-2 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-xs font-semibold text-rose-200 transition-colors cursor-pointer"
      >
        Sign Out of Command Center
      </button>
    </div>
  );
}
