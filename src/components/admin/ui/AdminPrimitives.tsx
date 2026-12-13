import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Inbox,
  RefreshCw,
  X
} from 'lucide-react';

// ============================================================================
// Brand Tokens (Deep Forest Green + Warm Gold, WCAG AA Light & Dark)
// ============================================================================

export type BadgeTone = 'green' | 'gold' | 'red' | 'blue' | 'neutral';

const BADGE_CLASSES: Record<BadgeTone, string> = {
  green:
    'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-800',
  gold:
    'bg-amber-100 text-amber-950 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-800',
  red:
    'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/70 dark:text-rose-200 dark:border-rose-800',
  blue:
    'bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950/70 dark:text-sky-200 dark:border-sky-800',
  neutral:
    'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
};

export const StatusBadge: React.FC<{
  label: string;
  tone?: BadgeTone;
  className?: string;
}> = ({ label, tone = 'neutral', className = '' }) => (
  <span
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${BADGE_CLASSES[tone]} ${className}`}
  >
    {label}
  </span>
);

export function toneForStatus(status: string): BadgeTone {
  const s = String(status || '').toUpperCase();
  if (['PUBLISHED', 'APPROVED', 'VERIFIED', 'ACTIVE', 'SUCCESS', 'HEALTHY', 'RESOLVED', 'SENT', 'PASSED', 'SUPER_ADMIN'].includes(s)) {
    return 'green';
  }
  if (['REVIEW', 'UNDER_REVIEW', 'UNVERIFIED', 'NEEDS_REVIEW', 'CORRECTION_REQUIRED', 'PENDING', 'PENDING_REVIEW', 'PENDING_ADMIN_REVIEW', 'IN_REVIEW', 'TRIAL', 'TRIALING', 'SCHEDULED', 'DEGRADED', 'CONTENT_ADMIN', 'CONTENT_EDITOR'].includes(s)) {
    return 'gold';
  }
  if (['REJECTED', 'FAILED', 'EXPIRED', 'DOWN', 'OPEN', 'CANCELLED', 'HIGH'].includes(s)) {
    return 'red';
  }
  if (['DRAFT', 'GENERATED', 'IMPORTED', 'ADMIN', 'SUPPORT', 'FINANCE', 'ANALYST'].includes(s)) {
    return 'blue';
  }
  return 'neutral';
}

// ============================================================================
// Card & Stat Tile
// ============================================================================

export const AdminCard: React.FC<{
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  noPadding?: boolean;
}> = ({ title, subtitle, actions, children, className = '', noPadding = false }) => (
  <section
    className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs ${className}`}
  >
    {(title || actions) && (
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <div className="min-w-0">
          {title && (
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
      </header>
    )}
    <div className={noPadding ? '' : 'p-5'}>{children}</div>
  </section>
);

export const StatTile: React.FC<{
  label: string;
  value: string | number;
  subtext?: string;
  icon?: React.ReactNode;
  tone?: 'green' | 'gold' | 'red' | 'neutral';
  onClick?: () => void;
}> = ({ label, value, subtext, icon, tone = 'neutral', onClick }) => {
  const accentBar =
    tone === 'green'
      ? 'border-l-4 border-l-emerald-700 dark:border-l-emerald-500'
      : tone === 'gold'
        ? 'border-l-4 border-l-amber-600 dark:border-l-amber-500'
        : tone === 'red'
          ? 'border-l-4 border-l-rose-600 dark:border-l-rose-500'
          : 'border-l-4 border-l-slate-400 dark:border-l-slate-600';

  const iconBg =
    tone === 'green'
      ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
      : tone === 'gold'
        ? 'bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
        : tone === 'red'
          ? 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs ${accentBar} ${
        onClick
          ? 'hover:border-emerald-600 dark:hover:border-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors cursor-pointer'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400 leading-snug">
            {label}
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {value}
          </p>
          {subtext && (
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-snug">
              {subtext}
            </p>
          )}
        </div>
        {icon && (
          <div className={`shrink-0 p-2 rounded-lg ${iconBg}`} aria-hidden="true">
            {icon}
          </div>
        )}
      </div>
    </Tag>
  );
};

// ============================================================================
// Loading Skeleton, Empty State, Error State
// ============================================================================

export const AdminSectionSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading section">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {[0, 1, 2, 3].map(i => (
        <div
          key={i}
          className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
        />
      ))}
    </div>
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
      <div className="h-5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 rounded bg-slate-100 dark:bg-slate-800/70" />
      ))}
    </div>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-4">
    <div className="p-3 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 mb-3">
      <Inbox className="w-6 h-6" />
    </div>
    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</h3>
    {description && (
      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 max-w-md">{description}</p>
    )}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorState: React.FC<{
  title?: string;
  message: string;
  onRetry?: () => void;
}> = ({ title = 'Unable to load data', message, onRetry }) => (
  <div
    role="alert"
    className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
  >
    <div className="flex items-start gap-3">
      <AlertTriangle className="w-5 h-5 text-rose-700 dark:text-rose-400 shrink-0 mt-0.5" />
      <div>
        <h3 className="text-sm font-bold text-rose-950 dark:text-rose-200">{title}</h3>
        <p className="text-xs text-rose-800 dark:text-rose-300 mt-0.5">{message}</p>
      </div>
    </div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-700 text-white hover:bg-rose-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 shrink-0"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Retry
      </button>
    )}
  </div>
);

// ============================================================================
// Tabs
// ============================================================================

export const AdminTabs: React.FC<{
  tabs: Array<{ id: string; label: string; badge?: number | string }>;
  activeId: string;
  onChange: (id: string) => void;
}> = ({ tabs, activeId, onChange }) => (
  <div
    role="tablist"
    className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800 pb-px"
  >
    {tabs.map(tab => {
      const active = tab.id === activeId;
      return (
        <button
          key={tab.id}
          role="tab"
          type="button"
          aria-selected={active}
          onClick={() => onChange(tab.id)}
          className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
            active
              ? 'border-emerald-700 text-emerald-900 dark:border-emerald-400 dark:text-emerald-300'
              : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <span>{tab.label}</span>
          {tab.badge !== undefined && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                active
                  ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {tab.badge}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

// ============================================================================
// Data Table (Sticky header, sortable, filter chips, bulk select, pagination)
// ============================================================================

export interface ColumnDef<T> {
  key: string;
  header: string;
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  className?: string;
}

export function AdminDataTable<T extends { id: string }>({
  rows,
  columns,
  loading = false,
  emptyTitle = 'No matching records',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  page = 1,
  pageSize = 20,
  totalCount,
  onPageChange,
  selectable = false,
  selectedIds = [],
  onSelectionChange,
  bulkActions,
  filterChips,
  onRowClick
}: {
  rows: T[];
  columns: ColumnDef<T>[];
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  page?: number;
  pageSize?: number;
  totalCount?: number;
  onPageChange?: (nextPage: number) => void;
  selectable?: boolean;
  selectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  bulkActions?: React.ReactNode;
  filterChips?: React.ReactNode;
  onRowClick?: (row: T) => void;
}) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find(c => c.key === sortKey);
    if (!col?.sortValue) return rows;
    return [...rows].sort((a, b) => {
      const av = col.sortValue!(a);
      const bv = col.sortValue!(b);
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [rows, columns, sortKey, sortDir]);

  const effectiveTotal = totalCount ?? rows.length;
  const totalPages = Math.max(1, Math.ceil(effectiveTotal / pageSize));
  const isServerPaginated = totalCount !== undefined;
  const displayRows = isServerPaginated
    ? sortedRows
    : sortedRows.slice((page - 1) * pageSize, page * pageSize);

  const allSelected =
    selectable &&
    displayRows.length > 0 &&
    displayRows.every(r => selectedIds.includes(r.id));

  const toggleAll = () => {
    if (!onSelectionChange) return;
    if (allSelected) {
      onSelectionChange(selectedIds.filter(id => !displayRows.some(r => r.id === id)));
    } else {
      const merged = Array.from(new Set([...selectedIds, ...displayRows.map(r => r.id)]));
      onSelectionChange(merged);
    }
  };

  const toggleOne = (id: string) => {
    if (!onSelectionChange) return;
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter(x => x !== id));
    } else {
      onSelectionChange([...selectedIds, id]);
    }
  };

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  if (loading) {
    return <AdminSectionSkeleton rows={6} />;
  }

  return (
    <div className="space-y-3">
      {filterChips && <div className="flex flex-wrap items-center gap-2">{filterChips}</div>}

      {selectable && selectedIds.length > 0 && bulkActions && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800">
          <span className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
            {selectedIds.length} selected
          </span>
          <div className="flex items-center gap-2 flex-wrap">{bulkActions}</div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        {displayRows.length === 0 ? (
          <EmptyState title={emptyTitle} description={emptyDescription} />
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800/95 border-b border-slate-200 dark:border-slate-700">
              <tr>
                {selectable && (
                  <th className="w-10 px-3 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all rows on page"
                      checked={allSelected}
                      onChange={toggleAll}
                      className="h-4 w-4 rounded border-slate-400 text-emerald-700 focus:ring-emerald-600"
                    />
                  </th>
                )}
                {columns.map(col => (
                  <th
                    key={col.key}
                    scope="col"
                    className={`px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300 whitespace-nowrap ${col.className || ''}`}
                  >
                    {col.sortable && col.sortValue ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col.key)}
                        className="inline-flex items-center gap-1 uppercase tracking-wide font-bold hover:text-emerald-800 dark:hover:text-emerald-300 focus:outline-none focus-visible:underline"
                      >
                        <span>{col.header}</span>
                        {sortKey === col.key ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 opacity-50" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {displayRows.map(row => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`${
                    onRowClick
                      ? 'cursor-pointer hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30'
                      : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                  } transition-colors`}
                >
                  {selectable && (
                    <td
                      className="px-3 py-3"
                      onClick={e => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        aria-label={`Select row ${row.id}`}
                        checked={selectedIds.includes(row.id)}
                        onChange={() => toggleOne(row.id)}
                        className="h-4 w-4 rounded border-slate-400 text-emerald-700 focus:ring-emerald-600"
                      />
                    </td>
                  )}
                  {columns.map(col => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 text-slate-800 dark:text-slate-200 align-top ${col.className || ''}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {onPageChange && effectiveTotal > pageSize && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <span>
            Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, effectiveTotal)} of{' '}
            {effectiveTotal}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <span className="px-2 font-semibold tabular-nums">
              Page {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Slide-Over Drawer & Confirm Dialog
// ============================================================================

export const AdminDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  widthClass?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, widthClass = 'max-w-lg', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`w-full ${widthClass} h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col`}
        onClick={e => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">{title}</h2>
            {subtitle && (
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: 'danger' | 'primary';
  requireReason?: boolean;
  reasonLabel?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: (reason?: string) => void;
}> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'primary',
  requireReason = false,
  reasonLabel = 'Reason (recorded in audit log)',
  busy = false,
  onCancel,
  onConfirm
}) => {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!open) setReason('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;
  const disabled = busy || (requireReason && reason.trim().length < 3);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={() => !busy && onCancel()}
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-4"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div
            className={`p-2 rounded-lg shrink-0 ${
              tone === 'danger'
                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        {requireReason && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {reasonLabel}
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="Enter at least 3 characters..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onConfirm(reason.trim() || undefined)}
            className={`px-4 py-2 rounded-lg text-xs font-bold text-white disabled:opacity-50 ${
              tone === 'danger'
                ? 'bg-rose-700 hover:bg-rose-800'
                : 'bg-emerald-800 hover:bg-emerald-900'
            }`}
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Toast Banner
// ============================================================================

export const AdminToast: React.FC<{
  message: string | null;
  tone?: 'success' | 'error';
  onDismiss: () => void;
}> = ({ message, tone = 'success', onDismiss }) => {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm rounded-xl px-4 py-3 shadow-lg border flex items-center gap-2.5 text-xs font-semibold ${
        tone === 'error'
          ? 'bg-rose-900 text-white border-rose-700'
          : 'bg-emerald-900 text-white border-emerald-700'
      }`}
    >
      {tone === 'error' ? (
        <AlertTriangle className="w-4 h-4 shrink-0 text-rose-200" />
      ) : (
        <Check className="w-4 h-4 shrink-0 text-amber-300" />
      )}
      <span className="flex-1">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="p-0.5 rounded hover:bg-white/10"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
