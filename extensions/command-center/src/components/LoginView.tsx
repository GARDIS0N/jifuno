import React, { useState } from 'react';
import { Lock, Settings2, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import type { CommandCenterConfig } from '../types/ops';

interface LoginViewProps {
  config: CommandCenterConfig;
  bannerMessage?: string | null;
  bannerTone?: 'error' | 'warning';
  loading: boolean;
  onSaveConfig: (next: CommandCenterConfig) => Promise<void>;
  onSignIn: (email: string, password: string) => Promise<void>;
}

export function LoginView({
  config,
  bannerMessage,
  bannerTone = 'error',
  loading,
  onSaveConfig,
  onSignIn,
}: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showConfig, setShowConfig] = useState(
    !config.supabaseUrl || !config.supabaseAnonKey
  );
  const [apiBaseUrl, setApiBaseUrl] = useState(config.apiBaseUrl);
  const [supabaseUrl, setSupabaseUrl] = useState(config.supabaseUrl);
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(config.supabaseAnonKey);
  const [configSaved, setConfigSaved] = useState(false);

  const handleConfigSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveConfig({ apiBaseUrl, supabaseUrl, supabaseAnonKey });
    setConfigSaved(true);
    setTimeout(() => setConfigSaved(false), 2500);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    await onSignIn(email.trim(), password);
  };

  return (
    <div className="min-h-full flex flex-col justify-between p-5 bg-[#0B1120] text-slate-100">
      <div className="space-y-5">
        {/* Brand Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 border border-emerald-400/30 flex items-center justify-center shadow-lg shadow-emerald-950/50">
              <ShieldCheck className="w-5 h-5 text-yellow-300" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-slate-50">
                Jifuno Command Center
              </h1>
              <p className="text-[11px] text-slate-400">
                Authorized Operations Console
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowConfig((v) => !v)}
            className="p-2 rounded-lg bg-[#111A2E] hover:bg-[#17233C] border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            title="Connection settings"
            aria-label="Toggle connection settings"
          >
            <Settings2 className="w-4 h-4" />
          </button>
        </div>

        {/* Status / Error Banner */}
        {bannerMessage && (
          <div
            role="alert"
            className={`rounded-xl p-3 border flex items-start gap-2.5 text-xs leading-relaxed ${
              bannerTone === 'warning'
                ? 'bg-yellow-500/10 border-yellow-500/35 text-yellow-200'
                : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{bannerMessage}</span>
          </div>
        )}

        {/* Endpoint Configuration Panel */}
        {showConfig && (
          <form
            onSubmit={handleConfigSubmit}
            className="rounded-xl bg-[#111A2E] border border-slate-800 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Backend & Supabase Config
              </h2>
              {configSaved && (
                <span className="text-[11px] text-emerald-400 font-medium">Saved</span>
              )}
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] text-slate-400" htmlFor="cfg-api">
                Jifuno Backend URL
              </label>
              <input
                id="cfg-api"
                type="url"
                value={apiBaseUrl}
                onChange={(e) => setApiBaseUrl(e.target.value)}
                placeholder="https://jifuno.ke or http://localhost:3000"
                className="w-full rounded-lg bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] text-slate-400" htmlFor="cfg-sb-url">
                Supabase Project URL
              </label>
              <input
                id="cfg-sb-url"
                type="url"
                value={supabaseUrl}
                onChange={(e) => setSupabaseUrl(e.target.value)}
                placeholder="https://your-project.supabase.co"
                className="w-full rounded-lg bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] text-slate-400" htmlFor="cfg-sb-key">
                Supabase Public Anon Key (Never service_role)
              </label>
              <input
                id="cfg-sb-key"
                type="password"
                value={supabaseAnonKey}
                onChange={(e) => setSupabaseAnonKey(e.target.value)}
                placeholder="eyJ..."
                className="w-full rounded-lg bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <button
              type="submit"
              className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 border border-slate-700 transition-colors cursor-pointer"
            >
              Save Connection Settings
            </button>
          </form>
        )}

        {/* Sign-In Form */}
        <form
          onSubmit={handleLoginSubmit}
          className="rounded-xl bg-[#111A2E] border border-slate-800/90 p-4 space-y-3.5"
        >
          <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-xs font-semibold text-slate-200">
              Team Operator Sign-In
            </span>
          </div>

          <div className="space-y-1">
            <label htmlFor="ops-email" className="block text-[11px] font-medium text-slate-300">
              Jifuno Team Email
            </label>
            <input
              id="ops-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="operator@jifuno.ke"
              className="w-full rounded-lg bg-[#0B1120] border border-slate-700 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="ops-password" className="block text-[11px] font-medium text-slate-300">
              Password
            </label>
            <input
              id="ops-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full rounded-lg bg-[#0B1120] border border-slate-700 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-xs font-semibold text-white shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Verifying team membership…
              </>
            ) : (
              'Sign In to Command Center'
            )}
          </button>
        </form>
      </div>

      {/* Security Notice */}
      <div className="pt-4 mt-4 border-t border-slate-800/70 text-[11px] text-slate-500 space-y-1">
        <p className="font-medium text-slate-400">Least-Privilege Team Access</p>
        <p>
          Access is verified server-side against <code className="text-slate-300">public.admin_roles</code>.
          Learner accounts are automatically rejected.
        </p>
      </div>
    </div>
  );
}
