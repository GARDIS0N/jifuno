import { useState } from 'react';
import { BookOpen, Flag, HelpCircle } from 'lucide-react';
import type { OpsContentResponse, OpsPermissions } from '../types/ops';
import {
  ErrorBanner,
  LoadingSkeleton,
  SectionHeader,
  StatusPill,
  UnavailableBanner,
} from '../components/StatusPrimitives';

interface ContentViewProps {
  permissions: OpsPermissions;
  data: OpsContentResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onTriageReport?: (
    reportId: string,
    status: 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'DISMISSED'
  ) => Promise<void>;
}

export function ContentView({
  permissions,
  data,
  loading,
  error,
  onRefresh,
  onTriageReport,
}: ContentViewProps) {
  const [triageError, setTriageError] = useState<string | null>(null);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <SectionHeader title="Content" subtitle="Curriculum quality & problem report triage" />
        <LoadingSkeleton rows={3} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Content"
        subtitle="Question failure rates, lesson completion & report triage"
        timestamp={data?.timestamp}
        onRefresh={onRefresh}
        refreshing={loading}
      />

      {error && <ErrorBanner message={error} onRetry={onRefresh} />}
      {triageError && <ErrorBanner message={triageError} />}

      {data?.availability === 'unavailable' && (
        <UnavailableBanner
          title="Curriculum Telemetry Not Connected"
          message={data.note || 'Supabase curriculum RPCs are not connected in this environment.'}
        />
      )}

      {data && data.availability === 'connected' && (
        <div className="space-y-4">
          {/* Open Problem Reports with Triage */}
          <div className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Flag className="w-3.5 h-3.5 text-yellow-400" />
              Open Problem Reports ({data.openReports.length})
            </h3>
            {data.openReports.length === 0 ? (
              <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3.5 text-xs text-slate-400">
                No open learner problem reports.
              </div>
            ) : (
              data.openReports.map((r) => (
                <div
                  key={r.reportId}
                  className="rounded-xl bg-[#111A2E] border border-slate-800 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-emerald-300 truncate">
                      {r.questionId}
                    </span>
                    <StatusPill status="pending" label={r.status} />
                  </div>
                  <p className="text-xs text-slate-200">{r.note}</p>
                  {permissions.canTriageReports && onTriageReport && (
                    <div className="flex items-center gap-1.5 pt-1">
                      {(['INVESTIGATING', 'RESOLVED', 'DISMISSED'] as const).map((nextStatus) => (
                        <button
                          key={nextStatus}
                          type="button"
                          onClick={async () => {
                            setTriageError(null);
                            try {
                              await onTriageReport(r.reportId, nextStatus);
                            } catch (err) {
                              setTriageError((err as Error).message);
                            }
                          }}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-medium text-slate-200 cursor-pointer"
                        >
                          {nextStatus}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Hardest Questions */}
          <div className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-rose-400" />
              Highest Failure Questions ({data.hardestQuestions.length})
            </h3>
            {data.hardestQuestions.length === 0 ? (
              <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3 text-xs text-slate-400">
                No question attempt statistics available yet.
              </div>
            ) : (
              data.hardestQuestions.slice(0, 8).map((q) => (
                <div
                  key={q.questionId}
                  className="rounded-xl bg-[#111A2E] border border-slate-800 p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-slate-200 truncate">{q.prompt || q.questionId}</div>
                    <div className="text-[10px] text-slate-500">
                      {q.totalAttempts} attempts · {q.difficulty}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-rose-300 tabular-nums shrink-0">
                    {q.failureRatePct}% fail
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Lesson Completion Rates */}
          <div className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
              Lesson Completion ({data.lessonCompletion.length})
            </h3>
            {data.lessonCompletion.length === 0 ? (
              <div className="rounded-xl bg-[#111A2E] border border-slate-800 p-3 text-xs text-slate-400">
                No lesson progress records yet.
              </div>
            ) : (
              data.lessonCompletion.slice(0, 6).map((l) => (
                <div
                  key={l.lessonId}
                  className="rounded-xl bg-[#111A2E] border border-slate-800 p-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-slate-200 truncate">{l.lessonId}</span>
                    <span className="text-emerald-300 font-semibold tabular-nums">
                      {l.completionRatePct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${Math.min(100, Math.max(0, l.completionRatePct))}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
