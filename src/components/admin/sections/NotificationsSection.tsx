import React, { useEffect, useState } from 'react';
import { Bell, Plus, RefreshCw, Send } from 'lucide-react';
import {
  adminService,
  AdminEmailLogItem,
  AdminServiceError,
  NotificationCampaignDraft
} from '../../../services/adminService.js';
import {
  AdminCard,
  AdminDataTable,
  AdminDrawer,
  AdminTabs,
  ConfirmDialog,
  ErrorState,
  StatusBadge,
  toneForStatus
} from '../ui/AdminPrimitives.js';

interface Props {
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

const NotificationsSection: React.FC<Props> = ({ onToast }) => {
  const [subTab, setSubTab] = useState<'CAMPAIGNS' | 'EMAIL_LOGS'>('CAMPAIGNS');
  const [campaigns, setCampaigns] = useState<NotificationCampaignDraft[]>([]);
  const [emailLogs, setEmailLogs] = useState<AdminEmailLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AdminServiceError | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [channel, setChannel] = useState<'PUSH' | 'SMS' | 'BOTH'>('PUSH');
  const [audience, setAudience] = useState<'ALL_PARENTS' | 'ACTIVE_LEARNERS' | 'INACTIVE_7_DAYS' | 'GRADE_4_PARENTS'>('ALL_PARENTS');
  const [initialStatus, setInitialStatus] = useState<'DRAFT' | 'SCHEDULED'>('DRAFT');
  const [saving, setSaving] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    id: string;
    title: string;
    nextStatus: 'SCHEDULED' | 'SENT' | 'CANCELLED';
  } | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    const [campRes, emailRes] = await Promise.all([
      adminService.getNotificationCampaigns(),
      adminService.getEmailLogs()
    ]);
    if (campRes.error) setError(campRes.error);
    setCampaigns(campRes.campaigns || []);
    setEmailLogs(emailRes.logs || []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSaving(true);
    const res = await adminService.saveNotificationCampaign({
      title: title.trim(),
      body: body.trim(),
      channel,
      audience,
      status: initialStatus
    });
    setSaving(false);
    if (res.error) {
      onToast(res.error.message, 'error');
    } else {
      await adminService.writeAuditLog('CREATE_NOTIFICATION_CAMPAIGN', 'notification_campaigns', res.campaign?.id || null, {
        title: title.trim(),
        channel,
        audience,
        status: initialStatus
      });
      setTitle('');
      setBody('');
      setDrawerOpen(false);
      onToast('Notification campaign saved and logged.');
      loadData();
    }
  };

  const handleStatusUpdate = async () => {
    if (!confirmAction) return;
    setSaving(true);
    const res = await adminService.updateNotificationCampaignStatus(confirmAction.id, confirmAction.nextStatus);
    setSaving(false);
    setConfirmAction(null);
    if (res.error) {
      onToast(res.error.message, 'error');
    } else {
      onToast(`Campaign marked ${confirmAction.nextStatus}.`);
      loadData();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Notifications & Campaigns
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Draft, schedule, and monitor parent/learner notification campaigns and transactional email delivery.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900"
          >
            <Plus className="w-3.5 h-3.5" />
            New Campaign
          </button>
        </div>
      </div>

      <AdminTabs
        activeId={subTab}
        onChange={id => setSubTab(id as any)}
        tabs={[
          { id: 'CAMPAIGNS', label: 'Campaigns', badge: campaigns.length },
          { id: 'EMAIL_LOGS', label: 'Email Delivery Logs', badge: emailLogs.length }
        ]}
      />

      {error ? (
        <ErrorState message={error.message} onRetry={error.isAccessDenied ? undefined : loadData} />
      ) : subTab === 'CAMPAIGNS' ? (
        <AdminCard title="Campaign Queue">
          <AdminDataTable
            rows={campaigns}
            loading={loading}
            emptyTitle="No notification campaigns yet"
            emptyDescription="Create a draft or scheduled campaign to reach parents or learners."
            columns={[
              {
                key: 'title',
                header: 'Campaign',
                sortable: true,
                sortValue: c => c.title,
                render: c => (
                  <div className="max-w-md">
                    <div className="font-semibold text-xs flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                      {c.title}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">{c.body}</p>
                  </div>
                )
              },
              {
                key: 'audience',
                header: 'Audience / Channel',
                render: c => (
                  <div className="text-xs">
                    <div className="font-semibold">{c.audience.replace(/_/g, ' ')}</div>
                    <div className="text-[11px] text-slate-500">{c.channel}</div>
                  </div>
                )
              },
              {
                key: 'status',
                header: 'Status',
                sortable: true,
                sortValue: c => c.status,
                render: c => <StatusBadge label={c.status} tone={toneForStatus(c.status)} />
              },
              {
                key: 'actions',
                header: 'Actions',
                render: c => (
                  <div className="flex items-center gap-1.5">
                    {c.status === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({ id: c.id, title: c.title, nextStatus: 'SCHEDULED' })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-800 text-white hover:bg-emerald-900"
                      >
                        <Send className="w-3 h-3" />
                        Schedule
                      </button>
                    )}
                    {c.status !== 'CANCELLED' && c.status !== 'SENT' && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({ id: c.id, title: c.title, nextStatus: 'CANCELLED' })
                        }
                        className="px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-700 text-white hover:bg-rose-800"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                )
              }
            ]}
          />
        </AdminCard>
      ) : (
        <AdminCard title="Transactional Email Delivery Logs">
          <AdminDataTable
            rows={emailLogs}
            loading={loading}
            emptyTitle="No email delivery logs"
            columns={[
              { key: 'to', header: 'Recipient', render: l => <span className="text-xs font-mono">{l.to}</span> },
              { key: 'subject', header: 'Subject', render: l => <span className="text-xs font-medium">{l.subject}</span> },
              {
                key: 'status',
                header: 'Status',
                render: l => <StatusBadge label={l.status} tone={toneForStatus(l.status)} />
              },
              {
                key: 'sentAt',
                header: 'Timestamp',
                render: l => <span className="text-xs text-slate-600 dark:text-slate-400">{new Date(l.sentAt).toLocaleString()}</span>
              }
            ]}
          />
        </AdminCard>
      )}

      <AdminDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Create Notification Campaign"
        subtitle="Saved to notification_campaigns and logged in admin_audit_log"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Campaign Title
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Weekend Revision Reminder"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Message Body
            </label>
            <textarea
              rows={4}
              required
              maxLength={500}
              value={body}
              onChange={e => setBody(e.target.value)}
              placeholder="Write a clear, concise message for Kenyan families..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Channel
              </label>
              <select
                value={channel}
                onChange={e => setChannel(e.target.value as any)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="PUSH">Push</option>
                <option value="SMS">SMS</option>
                <option value="BOTH">Push + SMS</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Target Audience
              </label>
              <select
                value={audience}
                onChange={e => setAudience(e.target.value as any)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="ALL_PARENTS">All Parents</option>
                <option value="ACTIVE_LEARNERS">Active Learners</option>
                <option value="INACTIVE_7_DAYS">Inactive 7+ Days</option>
                <option value="GRADE_4_PARENTS">Grade 4 Parents</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Initial Status
            </label>
            <select
              value={initialStatus}
              onChange={e => setInitialStatus(e.target.value as any)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="DRAFT">Save as Draft</option>
              <option value="SCHEDULED">Schedule for Dispatch</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Campaign'}
            </button>
          </div>
        </form>
      </AdminDrawer>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={`${confirmAction?.nextStatus === 'CANCELLED' ? 'Cancel' : 'Schedule'} "${confirmAction?.title}"?`}
        description="Status changes are recorded in the admin audit log."
        confirmLabel={confirmAction?.nextStatus === 'CANCELLED' ? 'Cancel Campaign' : 'Schedule Campaign'}
        tone={confirmAction?.nextStatus === 'CANCELLED' ? 'danger' : 'primary'}
        busy={saving}
        onCancel={() => setConfirmAction(null)}
        onConfirm={handleStatusUpdate}
      />
    </div>
  );
};

export default NotificationsSection;
