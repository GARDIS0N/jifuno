import React, { useEffect, useState } from 'react';
import { Flame, Link2, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import {
  adminService,
  AdminServiceError,
  AdminUserItem,
  LearnerDetailData
} from '../../../services/adminService.js';
import { getActiveGrades } from '../../../config/gradesConfig.js';
import {
  AdminCard,
  AdminDataTable,
  AdminDrawer,
  ErrorState,
  StatusBadge,
  toneForStatus
} from '../ui/AdminPrimitives.js';

const LearnersFamiliesSection: React.FC = () => {
  const grades = getActiveGrades();
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AdminServiceError | null>(null);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);

  const [selectedUser, setSelectedUser] = useState<AdminUserItem | null>(null);
  const [detail, setDetail] = useState<LearnerDetailData | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadUsers = async () => {
    setLoading(true);
    setError(null);
    if (debouncedQuery.length >= 3) {
      const res = await adminService.searchUsers(debouncedQuery);
      if (res.error) setError(res.error);
      else setUsers(res.users);
    } else {
      const res = await adminService.listUsers({
        role: roleFilter,
        gradeId: gradeFilter
      });
      if (res.error) setError(res.error);
      else setUsers(res.users);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadUsers();
  }, [roleFilter, gradeFilter, debouncedQuery]);

  const openDetail = async (user: AdminUserItem) => {
    setSelectedUser(user);
    setDetail(null);
    setLoadingDetail(true);
    const res = await adminService.getLearnerDetail(user.id, user.parent_user_id);
    setDetail(res.detail);
    setLoadingDetail(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Learners & Families
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Search accounts, inspect learner progress and mastery, verify parent links, and check subscription tiers.
          </p>
        </div>
        <button
          type="button"
          onClick={loadUsers}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={error.isAccessDenied ? undefined : loadUsers} />
      ) : (
        <AdminCard
          title={`Directory (${users.length})`}
          subtitle="Click any row to open the learner detail drawer"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  aria-label="Search learners and parents"
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                  placeholder="Search name/email (3+ chars)..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 w-56"
                />
              </div>
              <select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={e => setRoleFilter(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Roles</option>
                <option value="learner">Learners</option>
                <option value="parent">Parents</option>
                <option value="admin">Admins</option>
              </select>
              <select
                aria-label="Filter by grade"
                value={gradeFilter}
                onChange={e => setGradeFilter(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Grades</option>
                {grades.map(g => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
          }
        >
          <AdminDataTable
            rows={users}
            loading={loading}
            page={page}
            pageSize={20}
            onPageChange={setPage}
            onRowClick={openDetail}
            emptyTitle="No accounts found"
            emptyDescription="Try a different search query or role/grade filter."
            columns={[
              {
                key: 'name',
                header: 'Account',
                sortable: true,
                sortValue: u => u.name,
                render: u => (
                  <div>
                    <div className="font-semibold text-xs text-slate-900 dark:text-white">{u.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{u.email}</div>
                  </div>
                )
              },
              {
                key: 'role',
                header: 'Role',
                sortable: true,
                sortValue: u => u.role,
                render: u => <StatusBadge label={u.role} tone={toneForStatus(u.role)} />
              },
              {
                key: 'grade',
                header: 'Grade',
                sortable: true,
                sortValue: u => u.grade_id || '',
                render: u => <span className="text-xs uppercase">{u.grade_id || '—'}</span>
              },
              {
                key: 'parent',
                header: 'Parent Link',
                render: u =>
                  u.parent_user_id ? (
                    <StatusBadge label="Linked" tone="green" />
                  ) : (
                    <StatusBadge label="Unlinked" tone="neutral" />
                  )
              },
              {
                key: 'streak',
                header: 'XP / Streak',
                sortable: true,
                sortValue: u => u.xp ?? 0,
                render: u => (
                  <span className="text-xs tabular-nums">
                    {(u.xp ?? 0).toLocaleString()} XP • {u.streak_days ?? 0}d
                  </span>
                )
              },
              {
                key: 'created',
                header: 'Joined',
                sortable: true,
                sortValue: u => u.created_at,
                render: u => (
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    {new Date(u.created_at).toLocaleDateString()}
                  </span>
                )
              }
            ]}
          />
        </AdminCard>
      )}

      <AdminDrawer
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title={selectedUser?.name || 'Learner Detail'}
        subtitle={selectedUser ? `${selectedUser.email} • ID: ${selectedUser.id.slice(0, 12)}` : undefined}
      >
        {selectedUser && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Grade & Role</div>
                <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white uppercase">
                  {selectedUser.grade_id || '—'} ({selectedUser.role})
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-amber-600" /> Streak & XP
                </div>
                <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {selectedUser.streak_days ?? 0} days • {(selectedUser.xp ?? 0).toLocaleString()} XP
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Link2 className="w-3.5 h-3.5 text-emerald-700" /> Parent Link
                </div>
                <div className="mt-1 text-xs font-semibold text-slate-900 dark:text-white break-all">
                  {selectedUser.parent_user_id ? selectedUser.parent_user_id : 'Not linked'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" /> Subscription Plan
                </div>
                <div className="mt-1 text-xs font-bold text-slate-900 dark:text-white uppercase">
                  {detail?.subscription
                    ? `${detail.subscription.plan} (${detail.subscription.status})`
                    : 'Free / None'}
                </div>
              </div>
            </div>

            {loadingDetail ? (
              <div className="h-32 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
            ) : detail ? (
              <>
                <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800">
                  <span className="font-semibold text-emerald-950 dark:text-emerald-200">
                    Recorded Attempts: {detail.totalAttempts}
                  </span>
                  <span className="font-bold text-emerald-900 dark:text-emerald-300">
                    Accuracy: {detail.accuracyPct}%
                  </span>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-2">
                    Skill Mastery ({detail.skillMastery.length})
                  </h3>
                  {detail.skillMastery.length === 0 ? (
                    <p className="text-xs text-slate-500">No skill mastery records yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {detail.skillMastery.slice(0, 8).map(sm => (
                        <div key={sm.id} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium truncate pr-2">{sm.skill_title || sm.skill_id}</span>
                            <span className="font-bold tabular-nums">{sm.mastery_percentage}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-emerald-700 dark:bg-emerald-400 rounded-full"
                              style={{ width: `${Math.min(100, Math.max(0, sm.mastery_percentage))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-2">
                    Recent Lesson Progress ({detail.lessonProgress.length})
                  </h3>
                  {detail.lessonProgress.length === 0 ? (
                    <p className="text-xs text-slate-500">No lesson progress records yet.</p>
                  ) : (
                    <ul className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                      {detail.lessonProgress.slice(0, 8).map(lp => (
                        <li key={lp.id} className="px-3 py-2 flex items-center justify-between text-xs">
                          <span className="font-medium truncate pr-2">{lp.lesson_id}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="tabular-nums font-semibold">{lp.score_percentage}%</span>
                            <StatusBadge
                              label={lp.completed ? 'Completed' : 'In Progress'}
                              tone={lp.completed ? 'green' : 'gold'}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            ) : null}
          </div>
        )}
      </AdminDrawer>
    </div>
  );
};

export default LearnersFamiliesSection;
