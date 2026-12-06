import React, { useEffect, useState } from 'react';
import { Edit3, RefreshCw, Search } from 'lucide-react';
import { adminService, AdminServiceError } from '../../../services/adminService.js';
import { cbeApi } from '../../../services/cbeApi.js';
import { ContentStatus, DifficultyLevel, Question } from '../../../types/cbe.js';
import { getActiveGrades } from '../../../config/gradesConfig.js';
import {
  AdminCard,
  AdminDataTable,
  AdminDrawer,
  ConfirmDialog,
  ErrorState,
  StatusBadge,
  toneForStatus
} from '../ui/AdminPrimitives.js';

interface Props {
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

const PAGE_SIZE = 20;

const ContentLibrarySection: React.FC<Props> = ({ onToast }) => {
  const grades = getActiveGrades();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [serverPaginated, setServerPaginated] = useState<boolean>(false);
  const [page, setPage] = useState(1);
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AdminServiceError | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editing, setEditing] = useState<Question | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState<{
    ids: string[];
    status: ContentStatus;
  } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadQuestions = async () => {
    setLoading(true);
    setError(null);
    const pageRes = await adminService.getQuestionsPage({
      page,
      pageSize: PAGE_SIZE,
      gradeId: gradeFilter,
      difficulty: difficultyFilter,
      status: statusFilter,
      search: debouncedSearch
    });

    if (pageRes.error) {
      setError(pageRes.error);
      setLoading(false);
      return;
    }

    if (pageRes.serverPaginated) {
      setQuestions(pageRes.questions);
      setTotalCount(pageRes.total);
      setServerPaginated(true);
      setLoading(false);
      return;
    }

    // Fallback to local/API bank when staging questions table is empty
    try {
      const { questions: all } = await cbeApi.getAdminQuestions();
      const filtered = all.filter((q: Question) => {
        const qGrade = (q as any).gradeId || 'grade-4';
        if (gradeFilter !== 'ALL' && qGrade !== gradeFilter) return false;
        if (difficultyFilter !== 'ALL' && String(q.difficulty || '').toUpperCase() !== difficultyFilter) return false;
        if (statusFilter !== 'ALL' && String(q.contentStatus || 'PUBLISHED').toUpperCase() !== statusFilter) return false;
        if (debouncedSearch.trim()) {
          const term = debouncedSearch.trim().toLowerCase();
          if (
            !(q.prompt || '').toLowerCase().includes(term) &&
            !(q.id || '').toLowerCase().includes(term) &&
            !(q.subStrandId || '').toLowerCase().includes(term)
          ) {
            return false;
          }
        }
        return true;
      });
      setQuestions(filtered);
      setTotalCount(filtered.length);
      setServerPaginated(false);
    } catch (err: any) {
      const msg = String(err?.message || 'Could not load content library.');
      setError({
        isAccessDenied: false,
        message: msg.includes('<!doctype') || msg.includes('Unexpected token')
          ? 'Content Library API (/api/admin/questions) is not reachable on this host. Start the full Express + Vite server (npm run dev) or connect Supabase.'
          : msg
      });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadQuestions();
  }, [page, gradeFilter, difficultyFilter, statusFilter, debouncedSearch]);

  const applyStatusChange = async () => {
    if (!confirmPublish) return;
    setSaving(true);
    const res = await adminService.bulkSetQuestionStatus(confirmPublish.ids, confirmPublish.status);
    setSaving(false);
    setConfirmPublish(null);
    if (res.error) {
      onToast(res.error.message, 'error');
    } else {
      setSelectedIds([]);
      onToast(`Updated ${confirmPublish.ids.length} question(s) to ${confirmPublish.status}.`);
      loadQuestions();
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    const res = await adminService.saveQuestion(editing, true);
    setSaving(false);
    if (res.error) {
      onToast(res.error.message, 'error');
    } else {
      await adminService.writeAuditLog('EDIT_QUESTION', 'questions', editing.id, {
        difficulty: editing.difficulty,
        status: editing.contentStatus
      });
      setEditing(null);
      onToast('Question updated and logged.');
      loadQuestions();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Content Library
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Browse, filter, quick-edit, and publish or unpublish questions across configured CBC grades (Grades 1–9).
          </p>
        </div>
        <button
          type="button"
          onClick={loadQuestions}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={error.isAccessDenied ? undefined : loadQuestions} />
      ) : (
        <AdminCard
          title={`Questions (${totalCount.toLocaleString()})`}
          subtitle={serverPaginated ? 'Server-side paginated from Supabase' : 'Filtered from curriculum bank'}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  aria-label="Search questions"
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                  placeholder="Search prompt or ID..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 w-48 sm:w-56"
                />
              </div>
              <select
                aria-label="Filter by grade"
                value={gradeFilter}
                onChange={e => {
                  setGradeFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Grades</option>
                {grades.map(g => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by difficulty"
                value={difficultyFilter}
                onChange={e => {
                  setDifficultyFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Difficulties</option>
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={e => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Statuses</option>
                <option value="PUBLISHED">Published</option>
                <option value="APPROVED">Approved</option>
                <option value="REVIEW">Review</option>
                <option value="DRAFT">Draft</option>
              </select>
            </div>
          }
        >
          <AdminDataTable
            rows={questions}
            loading={loading}
            page={page}
            pageSize={PAGE_SIZE}
            totalCount={serverPaginated ? totalCount : undefined}
            onPageChange={setPage}
            selectable
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            bulkActions={
              <>
                <button
                  type="button"
                  onClick={() => setConfirmPublish({ ids: selectedIds, status: 'PUBLISHED' })}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900"
                >
                  Publish Selected
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmPublish({ ids: selectedIds, status: 'DRAFT' })}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-700 text-white hover:bg-amber-800"
                >
                  Unpublish Selected
                </button>
              </>
            }
            columns={[
              {
                key: 'grade',
                header: 'Grade',
                sortable: true,
                sortValue: q => (q as any).gradeId || 'grade-4',
                render: q => <span className="text-xs font-semibold uppercase">{(q as any).gradeId || 'grade-4'}</span>
              },
              {
                key: 'prompt',
                header: 'Question',
                render: q => (
                  <div className="max-w-md">
                    <p className="text-xs font-medium line-clamp-2">{q.prompt}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {q.id} • {q.subStrandId}
                    </p>
                  </div>
                )
              },
              {
                key: 'difficulty',
                header: 'Difficulty',
                sortable: true,
                sortValue: q => String(q.difficulty || ''),
                render: q => <StatusBadge label={String(q.difficulty || 'EASY')} tone="neutral" />
              },
              {
                key: 'status',
                header: 'Status',
                sortable: true,
                sortValue: q => String(q.contentStatus || 'PUBLISHED'),
                render: q => (
                  <StatusBadge
                    label={String(q.contentStatus || 'PUBLISHED')}
                    tone={toneForStatus(String(q.contentStatus || 'PUBLISHED'))}
                  />
                )
              },
              {
                key: 'actions',
                header: 'Actions',
                render: q => {
                  const isPub = String(q.contentStatus || 'PUBLISHED').toUpperCase() === 'PUBLISHED';
                  return (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditing(q)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="w-3 h-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmPublish({
                            ids: [q.id],
                            status: isPub ? 'DRAFT' : 'PUBLISHED'
                          })
                        }
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold text-white ${
                          isPub ? 'bg-amber-700 hover:bg-amber-800' : 'bg-emerald-800 hover:bg-emerald-900'
                        }`}
                      >
                        {isPub ? 'Unpublish' : 'Publish'}
                      </button>
                    </div>
                  );
                }
              }
            ]}
          />
        </AdminCard>
      )}

      <AdminDrawer
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Quick Edit Question"
        subtitle={editing?.id}
      >
        {editing && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Prompt
              </label>
              <textarea
                rows={4}
                required
                value={editing.prompt}
                onChange={e => setEditing({ ...editing, prompt: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Difficulty
                </label>
                <select
                  value={editing.difficulty}
                  onChange={e => setEditing({ ...editing, difficulty: e.target.value as DifficultyLevel })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Status
                </label>
                <select
                  value={editing.contentStatus || 'PUBLISHED'}
                  onChange={e => setEditing({ ...editing, contentStatus: e.target.value as ContentStatus })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="DRAFT">Draft</option>
                  <option value="REVIEW">Review</option>
                  <option value="PUBLISHED">Published</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Explanation
              </label>
              <textarea
                rows={3}
                value={editing.explanation || ''}
                onChange={e => setEditing({ ...editing, explanation: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </AdminDrawer>

      <ConfirmDialog
        open={Boolean(confirmPublish)}
        title={`${confirmPublish?.status === 'PUBLISHED' ? 'Publish' : 'Unpublish'} ${confirmPublish?.ids.length} question(s)?`}
        description="Changing publication status immediately affects what learners see and is written to the admin audit log."
        confirmLabel={confirmPublish?.status === 'PUBLISHED' ? 'Publish' : 'Unpublish'}
        tone={confirmPublish?.status === 'PUBLISHED' ? 'primary' : 'danger'}
        busy={saving}
        onCancel={() => setConfirmPublish(null)}
        onConfirm={applyStatusChange}
      />
    </div>
  );
};

export default ContentLibrarySection;
