import React, { useEffect, useState } from 'react';
import { RefreshCw, Shield, Trash2, UserPlus } from 'lucide-react';
import {
  adminService,
  AdminRoleAssignment,
  AdminRoleInfo,
  AdminServiceError
} from '../../../services/adminService.js';
import {
  AdminCard,
  AdminDataTable,
  ConfirmDialog,
  ErrorState,
  StatusBadge,
  toneForStatus
} from '../ui/AdminPrimitives.js';

interface Props {
  roleInfo: AdminRoleInfo | null;
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

const VALID_ROLES = [
  'super_admin',
  'content_admin',
  'content_editor',
  'support',
  'finance',
  'analyst',
  'read_only_admin'
] as const;

const AdminRolesSection: React.FC<Props> = ({ roleInfo, onToast }) => {
  const isSuperAdmin = roleInfo?.role === 'super_admin';
  const [roles, setRoles] = useState<AdminRoleAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AdminServiceError | null>(null);

  const [newUserId, setNewUserId] = useState('');
  const [newRole, setNewRole] = useState<string>('content_admin');
  const [confirmOp, setConfirmOp] = useState<
    | { kind: 'UPSERT'; userId: string; role: string }
    | { kind: 'REVOKE'; userId: string }
    | null
  >(null);
  const [busy, setBusy] = useState(false);

  const loadRoles = async () => {
    setLoading(true);
    setError(null);
    const res = await adminService.listAdminRoles();
    if (res.error) setError(res.error);
    setRoles(res.roles || []);
    setLoading(false);
  };

  useEffect(() => {
    loadRoles();
  }, []);

  const executeOp = async (reason?: string) => {
    if (!confirmOp) return;
    setBusy(true);
    const res =
      confirmOp.kind === 'UPSERT'
        ? await adminService.upsertAdminRole(confirmOp.userId, confirmOp.role, reason)
        : await adminService.revokeAdminRole(confirmOp.userId, reason);
    setBusy(false);
    setConfirmOp(null);

    if (res.error) {
      onToast(res.error.message, 'error');
    } else {
      setNewUserId('');
      onToast(
        confirmOp.kind === 'UPSERT'
          ? `Role updated to ${confirmOp.role} and recorded in audit log.`
          : 'Admin role revoked and recorded in audit log.'
      );
      loadRoles();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Admin Roles & Access Control
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Role assignments in <code className="font-mono">public.admin_roles</code>. Mutations are enforced by Postgres RLS (<code className="font-mono">super_admin</code> only) and logged.
          </p>
        </div>
        <button
          type="button"
          onClick={loadRoles}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {!isSuperAdmin && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs text-amber-950 dark:text-amber-200 flex items-center gap-2.5">
          <Shield className="w-4 h-4 shrink-0" />
          <span>
            Role modifications require <strong>super_admin</strong> privileges (enforced by server and Postgres RLS).
          </span>
        </div>
      )}

      {isSuperAdmin && (
        <AdminCard title="Assign or Update Admin Role" subtitle="Requires a confirmation reason recorded in admin_audit_log">
          <form
            onSubmit={e => {
              e.preventDefault();
              if (!newUserId.trim()) return;
              setConfirmOp({ kind: 'UPSERT', userId: newUserId.trim(), role: newRole });
            }}
            className="flex flex-wrap items-end gap-3"
          >
            <div className="flex-1 min-w-[220px]">
              <label htmlFor="admin-user-id" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                User UUID (from auth.users / profiles)
              </label>
              <input
                id="admin-user-id"
                type="text"
                required
                value={newUserId}
                onChange={e => setNewUserId(e.target.value)}
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="admin-role-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Role
              </label>
              <select
                id="admin-role-select"
                value={newRole}
                onChange={e => setNewRole(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100"
              >
                {VALID_ROLES.map(r => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Assign Role
            </button>
          </form>
        </AdminCard>
      )}

      {error ? (
        <ErrorState message={error.message} onRetry={error.isAccessDenied ? undefined : loadRoles} />
      ) : (
        <AdminCard title={`Assigned Administrators (${roles.length})`}>
          <AdminDataTable
            rows={roles.map(r => ({ ...r, id: r.user_id }))}
            loading={loading}
            emptyTitle="No administrator role rows visible"
            emptyDescription="No administrator role assignments are currently listed. Super admins can assign a role using the form above."
            columns={[
              {
                key: 'user',
                header: 'Admin User ID',
                render: r => <span className="text-xs font-mono">{r.user_id}</span>
              },
              {
                key: 'role',
                header: 'Role',
                sortable: true,
                sortValue: r => r.role,
                render: r => <StatusBadge label={r.role} tone={toneForStatus(r.role)} />
              },
              {
                key: 'grantedBy',
                header: 'Granted By',
                render: r => <span className="text-xs font-mono text-slate-600 dark:text-slate-400">{r.created_by || '—'}</span>
              },
              {
                key: 'created',
                header: 'Assigned',
                sortable: true,
                sortValue: r => r.created_at,
                render: r => <span className="text-xs text-slate-600 dark:text-slate-400">{new Date(r.created_at).toLocaleDateString()}</span>
              },
              ...(isSuperAdmin
                ? [
                    {
                      key: 'actions',
                      header: 'Manage',
                      render: (r: AdminRoleAssignment & { id: string }) => (
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Change role for ${r.user_id}`}
                            value={r.role}
                            onChange={e =>
                              setConfirmOp({ kind: 'UPSERT', userId: r.user_id, role: e.target.value })
                            }
                            className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs"
                          >
                            {VALID_ROLES.map(opt => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                          {r.user_id !== roleInfo?.userId && (
                            <button
                              type="button"
                              aria-label={`Revoke admin role for ${r.user_id}`}
                              onClick={() => setConfirmOp({ kind: 'REVOKE', userId: r.user_id })}
                              className="p-1.5 rounded-md text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )
                    }
                  ]
                : [])
            ]}
          />
        </AdminCard>
      )}

      <ConfirmDialog
        open={Boolean(confirmOp)}
        title={
          confirmOp?.kind === 'UPSERT'
            ? `Change role to "${confirmOp.role}"?`
            : 'Revoke administrator access?'
        }
        description={
          confirmOp?.kind === 'UPSERT'
            ? `User ${confirmOp.userId} will be assigned "${confirmOp.role}" in public.admin_roles and recorded in admin_audit_log.`
            : `User ${confirmOp?.userId} will immediately lose administrator privileges. This action is recorded in admin_audit_log.`
        }
        confirmLabel={confirmOp?.kind === 'UPSERT' ? 'Confirm Role Change' : 'Revoke Access'}
        tone={confirmOp?.kind === 'REVOKE' ? 'danger' : 'primary'}
        requireReason
        busy={busy}
        onCancel={() => setConfirmOp(null)}
        onConfirm={executeOp}
      />
    </div>
  );
};

export default AdminRolesSection;
