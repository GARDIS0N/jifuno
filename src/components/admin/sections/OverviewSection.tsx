import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BookOpen,
  CheckCircle2,
  CreditCard,
  FileWarning,
  RefreshCw,
  ShieldAlert,
  Target,
  Users
} from 'lucide-react';
import {
  adminService,
  AdminControlSection,
  AdminOverviewStats,
  DailyActiveItem,
  LessonCompletionItem,
  AdminServiceError
} from '../../../services/adminService.js';
import {
  AdminCard,
  AdminSectionSkeleton,
  ErrorState,
  StatTile,
  StatusBadge,
  toneForStatus
} from '../ui/AdminPrimitives.js';

const TrendChart = lazy(() => import('../ui/TrendChart.js'));

interface Props {
  onNavigate: (section: AdminControlSection) => void;
}

const OverviewSection: React.FC<Props> = ({ onNavigate }) => {
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [dau, setDau] = useState<DailyActiveItem[]>([]);
  const [completions, setCompletions] = useState<LessonCompletionItem[]>([]);
  const [rangeDays, setRangeDays] = useState<7 | 30 | 90>(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AdminServiceError | null>(null);

  const loadData = async (days: number, force: boolean = false) => {
    setLoading(true);
    setError(null);
    const [ovRes, dauRes, compRes] = await Promise.all([
      adminService.getOverview(force),
      adminService.getDailyActiveLearners(days),
      adminService.getLessonCompletionRates()
    ]);
    if (ovRes.error) {
      setError(ovRes.error);
    } else {
      setStats(ovRes.stats);
    }
    setDau(dauRes.dau || []);
    setCompletions(compRes.completions || []);
    setLoading(false);
  };

  useEffect(() => {
    loadData(rangeDays);
  }, [rangeDays]);

  if (loading && !stats) return <AdminSectionSkeleton rows={4} />;
  if (error) {
    return (
      <ErrorState
        title={error.isAccessDenied ? 'Access Restricted' : 'Failed to load overview'}
        message={error.message}
        onRetry={error.isAccessDenied ? undefined : () => loadData(rangeDays, true)}
      />
    );
  }

  const totalAttemptsPeriod = dau.reduce((sum, d) => sum + d.total_attempts, 0);
  const avgAccuracy =
    dau.length > 0
      ? Math.round(dau.reduce((sum, d) => sum + d.success_rate_pct, 0) / dau.length)
      : 0;
  const lessonsCompletedTotal = completions.reduce((sum, c) => sum + c.completed_count, 0);

  const attentionItems = [
    {
      id: 'pending-reviews',
      label: 'Content items awaiting review',
      count: stats?.pendingReviews ?? 0,
      tone: (stats?.pendingReviews ?? 0) > 0 ? 'gold' : 'green',
      target: 'CONTENT_REVIEW' as AdminControlSection,
      cta: 'Open Review Queue'
    },
    {
      id: 'open-reports',
      label: 'Open learner problem reports',
      count: stats?.openReports ?? 0,
      tone: (stats?.openReports ?? 0) > 0 ? 'red' : 'green',
      target: 'REPORTS' as AdminControlSection,
      cta: 'Triage Reports'
    },
    {
      id: 'failed-payments',
      label: 'Failed payments / notifications (7d)',
      count: stats?.failedPayments7d ?? 0,
      tone: (stats?.failedPayments7d ?? 0) > 0 ? 'red' : 'green',
      target: 'SUBSCRIPTIONS' as AdminControlSection,
      cta: 'Inspect Payments'
    }
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Operations Overview
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Live snapshot of learner engagement, curriculum pipeline, and subscription health.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadData(rangeDays, true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatTile
          label="Active Learners (DAU)"
          value={(stats?.activeToday ?? 0).toLocaleString()}
          subtext={`WAU: ${(stats?.wau ?? 0).toLocaleString()} | MAU: ${(stats?.mau ?? 0).toLocaleString()}`}
          icon={<Activity className="w-5 h-5" />}
          tone="green"
          onClick={() => onNavigate('LEARNERS')}
        />
        <StatTile
          label="Total Learners & Parents"
          value={(stats?.totalLearners ?? 0).toLocaleString()}
          subtext={`Parents: ${(stats?.totalParents ?? 0).toLocaleString()} | D1: ${stats?.d1RetentionPct ?? 0}%`}
          icon={<Users className="w-5 h-5" />}
          tone="neutral"
          onClick={() => onNavigate('LEARNERS')}
        />
        <StatTile
          label="Lessons Completed"
          value={lessonsCompletedTotal.toLocaleString()}
          subtext={`Across ${completions.length} tracked lessons`}
          icon={<BookOpen className="w-5 h-5" />}
          tone="green"
          onClick={() => onNavigate('CONTENT_LIBRARY')}
        />
        <StatTile
          label={`Questions Answered (${rangeDays}d)`}
          value={totalAttemptsPeriod.toLocaleString()}
          subtext={`Avg accuracy: ${avgAccuracy}%`}
          icon={<Target className="w-5 h-5" />}
          tone="gold"
          onClick={() => onNavigate('REPORTS')}
        />
        <StatTile
          label="Accuracy Rate"
          value={`${avgAccuracy}%`}
          subtext={`${rangeDays}-day mean across attempts`}
          icon={<CheckCircle2 className="w-5 h-5" />}
          tone={avgAccuracy >= 70 ? 'green' : 'gold'}
        />
        <StatTile
          label="Active Subscriptions"
          value={(stats?.activeSubscriptions ?? 0).toLocaleString()}
          subtext={`Trialing: ${(stats?.trialingSubscriptions ?? 0).toLocaleString()}`}
          icon={<CreditCard className="w-5 h-5" />}
          tone="green"
          onClick={() => onNavigate('SUBSCRIPTIONS')}
        />
        <StatTile
          label="Revenue (30d)"
          value={`KES ${(stats?.totalRevenueKes ?? 0).toLocaleString()}`}
          subtext="M-Pesa confirmed settlements"
          icon={<CreditCard className="w-5 h-5" />}
          tone="gold"
          onClick={() => onNavigate('SUBSCRIPTIONS')}
        />
        <StatTile
          label="System Health"
          value={stats?.systemHealthStatus || 'HEALTHY'}
          subtext={`${(stats?.totalQuestions ?? 0).toLocaleString()} bank questions`}
          icon={<ShieldAlert className="w-5 h-5" />}
          tone={stats?.systemHealthStatus === 'DOWN' ? 'red' : stats?.systemHealthStatus === 'DEGRADED' ? 'gold' : 'green'}
          onClick={() => onNavigate('SYSTEM_HEALTH')}
        />
      </div>

      {/* Trend Chart + Needs Attention */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <AdminCard
          className="lg:col-span-2"
          title="Learner Activity Trend"
          subtitle="Daily active learners and questions answered"
          actions={
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800">
              {([7, 30, 90] as const).map(d => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setRangeDays(d)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    rangeDays === d
                      ? 'bg-emerald-800 text-white shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
          }
        >
          <Suspense fallback={<div className="h-48 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />}>
            <TrendChart
              data={dau.map(item => ({
                label: item.activity_date,
                value: item.active_learners_count,
                secondary: item.total_attempts
              }))}
              valueLabel="Active Learners"
              secondaryLabel="attempts"
            />
          </Suspense>
        </AdminCard>

        <AdminCard
          title="Needs Attention"
          subtitle="Operational queues requiring admin action"
        >
          <div className="space-y-3">
            {attentionItems.map(item => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    {item.count > 0 ? (
                      <FileWarning className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    )}
                    {item.label}
                  </span>
                  <StatusBadge label={String(item.count)} tone={item.tone} />
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(item.target)}
                  className="self-start text-xs font-bold text-emerald-800 dark:text-emerald-400 hover:underline"
                >
                  {item.cta}
                </button>
              </div>
            ))}

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span>Platform Status</span>
              <StatusBadge
                label={stats?.systemHealthStatus || 'HEALTHY'}
                tone={toneForStatus(stats?.systemHealthStatus || 'HEALTHY')}
              />
            </div>
          </div>
        </AdminCard>
      </div>
    </div>
  );
};

export default OverviewSection;
