import { CreditCard, Lock, TrendingUp, AlertTriangle } from 'lucide-react';
import type { OpsPaymentsResponse, OpsPermissions } from '../types/ops';
import {
  AccessDeniedCard,
  ErrorBanner,
  LoadingSkeleton,
  MetricCard,
  SectionHeader,
  StatusPill,
  UnavailableBanner,
} from '../components/StatusPrimitives';

interface PaymentsViewProps {
  permissions: OpsPermissions;
  data: OpsPaymentsResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

export function PaymentsView({
  permissions,
  data,
  loading,
  error,
  onRefresh,
}: PaymentsViewProps) {
  if (!permissions.canViewPayments) {
    return (
      <div className="space-y-4">
        <SectionHeader title="Payments" subtitle="Read-only M-Pesa & subscription health" />
        <AccessDeniedCard requiredRoles="Super Admin, Admin, Support" />
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <SectionHeader title="Payments" subtitle="Read-only M-Pesa & subscription health" />
        <LoadingSkeleton rows={3} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Payments"
        subtitle="Read-only M-Pesa & subscription telemetry"
        timestamp={data?.timestamp}
        onRefresh={onRefresh}
        refreshing={loading}
      />

      <div className="rounded-xl bg-emerald-950/30 border border-emerald-700/35 p-3 flex items-start gap-2 text-[11px] text-emerald-200/90">
        <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
        <span>
          Read-only view. Phone numbers are masked and no payment charges, refunds, or Daraja
          credentials are accessible from the extension.
        </span>
      </div>

      {error && <ErrorBanner message={error} onRetry={onRefresh} />}

      {data?.availability === 'unavailable' && (
        <UnavailableBanner
          title="Payment Telemetry Not Connected"
          message={data.note || 'Supabase payment tables are not connected in this environment.'}
        />
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <MetricCard
              label="30d Revenue (KES)"
              value={
                data.summary.revenue30dKes !== null
                  ? `KES ${data.summary.revenue30dKes.toLocaleString()}`
                  : null
              }
              unavailable={data.summary.revenue30dKes === null}
              accent="green"
              icon={<TrendingUp className="w-3.5 h-3.5 text-emerald-400" />}
            />
            <MetricCard
              label="Active Subscriptions"
              value={data.summary.activeSubscriptions}
              unavailable={data.summary.activeSubscriptions === null}
              subtext={
                data.summary.trialingSubscriptions !== null
                  ? `Trialing: ${data.summary.trialingSubscriptions}`
                  : undefined
              }
              icon={<CreditCard className="w-3.5 h-3.5 text-sky-400" />}
            />
            <MetricCard
              label="Failed Payments (7d)"
              value={data.summary.failedPayments7d}
              unavailable={data.summary.failedPayments7d === null}
              accent={(data.summary.failedPayments7d ?? 0) > 0 ? 'red' : 'default'}
              icon={<AlertTriangle className="w-3.5 h-3.5 text-rose-400" />}
            />
            <MetricCard
              label="Recent Transactions"
              value={data.availability === 'connected' ? data.transactions.length : null}
              unavailable={data.availability !== 'connected'}
              subtext="Last 20 M-Pesa records"
            />
          </div>

          {data.transactions.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Recent M-Pesa Transactions
              </h3>
              {data.transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="rounded-xl bg-[#111A2E] border border-slate-800 p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100 tabular-nums">
                      KES {tx.amountKes.toLocaleString()} · {tx.plan}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {tx.phoneMasked}
                      {tx.receipt ? ` · ${tx.receipt}` : ''} ·{' '}
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <StatusPill
                    status={
                      tx.status === 'success'
                        ? 'approved'
                        : tx.status === 'failed' || tx.status === 'cancelled'
                          ? 'rejected'
                          : 'pending'
                    }
                    label={tx.status.toUpperCase()}
                  />
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
