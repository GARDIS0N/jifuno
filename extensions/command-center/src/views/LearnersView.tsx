import React, { useState } from 'react';
import { Search, Shield } from 'lucide-react';
import type { OpsLearnersResponse, OpsPermissions } from '../types/ops';
import {
  AccessDeniedCard,
  ErrorBanner,
  LoadingSkeleton,
  SectionHeader,
  UnavailableBanner,
} from '../components/StatusPrimitives';

interface LearnersViewProps {
  permissions: OpsPermissions;
  data: OpsLearnersResponse | null;
  loading: boolean;
  error: string | null;
  onSearch: (query: string) => void;
}

export function LearnersView({ permissions, data, loading, error, onSearch }: LearnersViewProps) {
  const [query, setQuery] = useState('');

  if (!permissions.canSearchLearners) {
    return (
      <div className="space-y-4">
        <SectionHeader title="Learners" subtitle="Privacy-protected learner lookup" />
        <AccessDeniedCard requiredRoles="Super Admin, Admin, Support" />
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(query.trim());
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Learners"
        subtitle="Audit-logged lookup with PII minimization"
        timestamp={data?.timestamp}
        onRefresh={() => onSearch(query.trim())}
        refreshing={loading}
      />

      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by display name or email (min 3 chars)…"
            className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#111A2E] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white transition-colors cursor-pointer"
        >
          Search
        </button>
      </form>

      <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
        <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <span>Emails are masked and every search is written to the admin audit log.</span>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => onSearch(query.trim())} />}
      {loading && <LoadingSkeleton rows={2} />}

      {!loading && data?.availability === 'unavailable' && (
        <UnavailableBanner
          title="Learner Directory Not Connected"
          message={data.note || 'Supabase learner RPC is not available in this environment.'}
        />
      )}

      {!loading && data?.summary && (
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3">
            <div className="text-[10px] uppercase text-slate-400">Total</div>
            <div className="text-base font-semibold text-slate-100 tabular-nums">
              {data.summary.totalLearners}
            </div>
          </div>
          <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3">
            <div className="text-[10px] uppercase text-slate-400">DAU</div>
            <div className="text-base font-semibold text-emerald-300 tabular-nums">
              {data.summary.dau}
            </div>
          </div>
          <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3">
            <div className="text-[10px] uppercase text-slate-400">Parents</div>
            <div className="text-base font-semibold text-slate-100 tabular-nums">
              {data.summary.totalParents}
            </div>
          </div>
        </div>
      )}

      {!loading && data && data.items.length > 0 && (
        <div className="space-y-2">
          {data.items.map((item) => (
            <div
              key={item.userId}
              className="rounded-xl bg-[#111A2E] border border-slate-800 p-3 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-100 truncate">{item.displayName}</div>
                <div className="text-[11px] text-slate-400 truncate">
                  {item.emailMasked} · {item.gradeId ?? 'No grade'}
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-medium uppercase">
                {item.role}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
