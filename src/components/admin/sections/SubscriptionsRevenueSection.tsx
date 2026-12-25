import React, { useEffect, useMemo, useState } from 'react';
import { Clock, CreditCard, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import {
  adminService,
  AdminServiceError,
  AdminSubscriptionItem,
  MpesaPaymentItem
} from '../../../services/adminService.js';
import {
  AdminCard,
  AdminDataTable,
  AdminTabs,
  ErrorState,
  StatTile,
  StatusBadge,
  toneForStatus
} from '../ui/AdminPrimitives.js';

const SubscriptionsRevenueSection: React.FC = () => {
  const [subTab, setSubTab] = useState<'PAYMENTS' | 'SUBSCRIPTIONS' | 'EXPIRING'>('PAYMENTS');
  const [payments, setPayments] = useState<MpesaPaymentItem[]>([]);
  const [subscriptions, setSubscriptions] = useState<AdminSubscriptionItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AdminServiceError | null>(null);
  const [page, setPage] = useState(1);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    adminService.invalidateCache('mpesa_payments');
    adminService.invalidateCache('subscriptions');
    const [payRes, subRes] = await Promise.all([
      adminService.getMpesaPayments(),
      adminService.getSubscriptions()
    ]);
    if (payRes.error) setError(payRes.error);
    else if (subRes.error) setError(subRes.error);
    setPayments(payRes.payments || []);
    setSubscriptions(subRes.subscriptions || []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const stats = useMemo(() => {
    const active = subscriptions.filter(s => String(s.status).toLowerCase() === 'active').length;
    const trial = subscriptions.filter(s => ['trial', 'trialing'].includes(String(s.status).toLowerCase())).length;
    const expired = subscriptions.filter(s => ['expired', 'cancelled', 'past_due'].includes(String(s.status).toLowerCase())).length;
    const familyCount = subscriptions.filter(s => String(s.plan).toLowerCase().includes('family')).length;
    const individualCount = subscriptions.length - familyCount;
    const confirmedRevenue = payments
      .filter(p => p.status === 'SUCCESS')
      .reduce((sum, p) => sum + p.amount_kes, 0);

    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const expiringSoon = subscriptions.filter(s => {
      const endStr = s.current_period_end || s.trial_ends_at;
      if (!endStr) return false;
      const diff = new Date(endStr).getTime() - now;
      return diff > 0 && diff <= sevenDaysMs;
    });

    return { active, trial, expired, familyCount, individualCount, confirmedRevenue, expiringSoon };
  }, [payments, subscriptions]);

  const filteredPayments = useMemo(
    () => (statusFilter === 'ALL' ? payments : payments.filter(p => p.status === statusFilter)),
    [payments, statusFilter]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Subscriptions & Revenue
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Individual and Family tier counts, M-Pesa payment settlements, and expiring-soon renewals.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Confirmed Revenue"
          value={`KES ${stats.confirmedRevenue.toLocaleString()}`}
          subtext={`${payments.filter(p => p.status === 'SUCCESS').length} successful payments`}
          icon={<CreditCard className="w-5 h-5" />}
          tone="gold"
        />
        <StatTile
          label="Active / Trial / Expired"
          value={`${stats.active} / ${stats.trial} / ${stats.expired}`}
          subtext={`${subscriptions.length} total subscriptions`}
          icon={<ShieldCheck className="w-5 h-5" />}
          tone="green"
        />
        <StatTile
          label="Individual vs Family Tiers"
          value={`${stats.individualCount} / ${stats.familyCount}`}
          subtext="Individual plans vs Family multi-child plans"
          icon={<Users className="w-5 h-5" />}
          tone="neutral"
        />
        <StatTile
          label="Expiring Within 7 Days"
          value={stats.expiringSoon.length}
          subtext="Trials and active periods ending soon"
          icon={<Clock className="w-5 h-5" />}
          tone={stats.expiringSoon.length > 0 ? 'gold' : 'green'}
          onClick={() => setSubTab('EXPIRING')}
        />
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={error.isAccessDenied ? undefined : loadData} />
      ) : (
        <>
          <AdminTabs
            activeId={subTab}
            onChange={id => {
              setSubTab(id as any);
              setPage(1);
            }}
            tabs={[
              { id: 'PAYMENTS', label: 'M-Pesa Payments', badge: payments.length },
              { id: 'SUBSCRIPTIONS', label: 'All Subscriptions', badge: subscriptions.length },
              { id: 'EXPIRING', label: 'Expiring Soon (7d)', badge: stats.expiringSoon.length }
            ]}
          />

          {subTab === 'PAYMENTS' && (
            <AdminCard
              title="M-Pesa Payment Ledger"
              actions={
                <select
                  aria-label="Filter payments by status"
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="SUCCESS">Success</option>
                  <option value="PENDING">Pending</option>
                  <option value="FAILED">Failed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              }
            >
              <AdminDataTable
                rows={filteredPayments}
                loading={loading}
                page={page}
                pageSize={20}
                onPageChange={setPage}
                emptyTitle="No payment records"
                columns={[
                  {
                    key: 'plan',
                    header: 'Plan',
                    sortable: true,
                    sortValue: p => p.plan_id || '',
                    render: p => <span className="text-xs font-bold">{p.plan_id || 'SUBSCRIPTION'}</span>
                  },
                  {
                    key: 'amount',
                    header: 'Amount',
                    sortable: true,
                    sortValue: p => p.amount_kes,
                    render: p => <span className="text-xs font-bold tabular-nums">KES {p.amount_kes.toLocaleString()}</span>
                  },
                  {
                    key: 'phone',
                    header: 'Phone / Receipt',
                    render: p => (
                      <div className="text-xs">
                        <div>{p.phone_number}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {p.mpesa_receipt_number || p.checkout_request_id}
                        </div>
                      </div>
                    )
                  },
                  {
                    key: 'status',
                    header: 'Status',
                    sortable: true,
                    sortValue: p => p.status,
                    render: p => (
                      <div>
                        <StatusBadge label={p.status} tone={toneForStatus(p.status)} />
                        {p.failure_reason && (
                          <div className="text-[11px] text-rose-700 dark:text-rose-400 mt-0.5 max-w-xs truncate">
                            {p.failure_reason}
                          </div>
                        )}
                      </div>
                    )
                  },
                  {
                    key: 'date',
                    header: 'Date',
                    sortable: true,
                    sortValue: p => p.created_at,
                    render: p => <span className="text-xs text-slate-600 dark:text-slate-400">{new Date(p.created_at).toLocaleString()}</span>
                  }
                ]}
              />
            </AdminCard>
          )}

          {subTab !== 'PAYMENTS' && (
            <AdminCard
              title={subTab === 'EXPIRING' ? 'Subscriptions Expiring Within 7 Days' : 'Active & Historical Subscriptions'}
            >
              <AdminDataTable
                rows={(subTab === 'EXPIRING' ? stats.expiringSoon : subscriptions).map(s => ({
                  ...s,
                  id: `${s.parent_id}-${s.updated_at}`
                }))}
                loading={loading}
                page={page}
                pageSize={20}
                onPageChange={setPage}
                emptyTitle={subTab === 'EXPIRING' ? 'No subscriptions expiring in the next 7 days' : 'No subscription records'}
                columns={[
                  {
                    key: 'parent',
                    header: 'Parent Account',
                    render: s => <span className="text-xs font-mono">{s.parent_id}</span>
                  },
                  {
                    key: 'plan',
                    header: 'Tier / Plan',
                    sortable: true,
                    sortValue: s => s.plan,
                    render: s => (
                      <StatusBadge
                        label={s.plan.toUpperCase()}
                        tone={s.plan.toLowerCase().includes('family') ? 'gold' : 'blue'}
                      />
                    )
                  },
                  {
                    key: 'status',
                    header: 'Status',
                    sortable: true,
                    sortValue: s => s.status,
                    render: s => <StatusBadge label={s.status.toUpperCase()} tone={toneForStatus(s.status)} />
                  },
                  {
                    key: 'ends',
                    header: 'Period / Trial Ends',
                    sortable: true,
                    sortValue: s => s.current_period_end || s.trial_ends_at || '',
                    render: s => (
                      <span className="text-xs text-slate-700 dark:text-slate-300">
                        {s.current_period_end
                          ? new Date(s.current_period_end).toLocaleDateString()
                          : s.trial_ends_at
                            ? `Trial: ${new Date(s.trial_ends_at).toLocaleDateString()}`
                            : '—'}
                      </span>
                    )
                  }
                ]}
              />
            </AdminCard>
          )}
        </>
      )}
    </div>
  );
};

export default SubscriptionsRevenueSection;
