import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  BookOpen,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Flag,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ScrollText,
  Search,
  Shield,
  Sliders,
  Sun,
  Users,
  X
} from 'lucide-react';
import {
  adminService,
  AdminControlSection,
  AdminOverviewStats,
  AdminRoleInfo,
  AdminServiceError,
  canRoleAccessSection
} from '../../services/adminService.js';
import { User } from '../../types/cbe.js';
import {
  AdminSectionSkeleton,
  AdminToast,
  StatusBadge,
  toneForStatus
} from './ui/AdminPrimitives.js';

// Code-split all 11 sections so admins on slow Kenyan networks only load what they open
const OverviewSection = lazy(() => import('./sections/OverviewSection.js'));
const ContentReviewSection = lazy(() => import('./sections/ContentReviewSection.js'));
const ContentLibrarySection = lazy(() => import('./sections/ContentLibrarySection.js'));
const LearnersFamiliesSection = lazy(() => import('./sections/LearnersFamiliesSection.js'));
const SubscriptionsRevenueSection = lazy(() => import('./sections/SubscriptionsRevenueSection.js'));
const NotificationsSection = lazy(() => import('./sections/NotificationsSection.js'));
const GameSettingsSection = lazy(() => import('./sections/GameSettingsSection.js'));
const ReportsSection = lazy(() => import('./sections/ReportsSection.js'));
const AuditLogSection = lazy(() => import('./sections/AuditLogSection.js'));
const AdminRolesSection = lazy(() => import('./sections/AdminRolesSection.js'));
const SystemHealthSection = lazy(() => import('./sections/SystemHealthSection.js'));

interface Props {
  currentUser?: User | null;
  onSignOut?: () => void;
}

// Backwards-compatible section union (keeps existing test & caller imports intact)
export type AdminSection =
  | AdminControlSection
  | 'CURRICULUM_FACTORY'
  | 'CONTENT'
  | 'CURRICULUM_GOVERNANCE'
  | 'AI_GENERATION'
  | 'QUESTIONS'
  | 'QUESTION_ANALYTICS'
  | 'ANALYTICS'
  | 'FAILURES'
  | 'COMPLETIONS'
  | 'DAILY_ACTIVE'
  | 'USERS'
  | 'PAYMENTS'
  | 'ROLES_AUDIT';

interface NavItem {
  id: AdminControlSection;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
  group: 'Operations' | 'Curriculum' | 'People & Revenue' | 'Platform';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'OVERVIEW', label: 'Overview', shortLabel: 'Home', icon: <LayoutDashboard className="w-4 h-4" />, group: 'Operations' },
  { id: 'CONTENT_REVIEW', label: 'Content Review', shortLabel: 'Review', icon: <CheckSquare className="w-4 h-4" />, group: 'Curriculum' },
  { id: 'CONTENT_LIBRARY', label: 'Content Library', shortLabel: 'Library', icon: <BookOpen className="w-4 h-4" />, group: 'Curriculum' },
  { id: 'LEARNERS', label: 'Learners & Families', shortLabel: 'Learners', icon: <Users className="w-4 h-4" />, group: 'People & Revenue' },
  { id: 'SUBSCRIPTIONS', label: 'Subscriptions & Revenue', shortLabel: 'Billing', icon: <CreditCard className="w-4 h-4" />, group: 'People & Revenue' },
  { id: 'NOTIFICATIONS', label: 'Notifications', shortLabel: 'Alerts', icon: <Bell className="w-4 h-4" />, group: 'People & Revenue' },
  { id: 'GAME_SETTINGS', label: 'Game Settings', shortLabel: 'Settings', icon: <Sliders className="w-4 h-4" />, group: 'Platform' },
  { id: 'REPORTS', label: 'Reports', shortLabel: 'Reports', icon: <Flag className="w-4 h-4" />, group: 'Operations' },
  { id: 'AUDIT_LOG', label: 'Audit Log', shortLabel: 'Audit', icon: <ScrollText className="w-4 h-4" />, group: 'Platform' },
  { id: 'ADMIN_ROLES', label: 'Admin Roles', shortLabel: 'Roles', icon: <Shield className="w-4 h-4" />, group: 'Platform' },
  { id: 'SYSTEM_HEALTH', label: 'System Health', shortLabel: 'Health', icon: <Activity className="w-4 h-4" />, group: 'Platform' }
];

const LEGACY_SECTION_MAP: Partial<Record<AdminSection, AdminControlSection>> = {
  QUESTIONS: 'CONTENT_LIBRARY',
  CONTENT: 'CONTENT_LIBRARY',
  FAILURES: 'REPORTS',
  COMPLETIONS: 'OVERVIEW',
  DAILY_ACTIVE: 'OVERVIEW',
  USERS: 'LEARNERS',
  PAYMENTS: 'SUBSCRIPTIONS',
  ROLES_AUDIT: 'ADMIN_ROLES'
};

export const AdminDashboard: React.FC<Props> = ({ currentUser, onSignOut }) => {
  const [activeSection, setActiveSection] = useState<AdminControlSection>('OVERVIEW');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('jifuno_admin_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [roleInfo, setRoleInfo] = useState<AdminRoleInfo | null>(null);
  const [initializingRole, setInitializingRole] = useState(true);
  const [authError, setAuthError] = useState<AdminServiceError | null>(null);
  const [overviewBadge, setOverviewBadge] = useState<AdminOverviewStats | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);

  const showToast = (message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    setTimeout(() => {
      setToast(prev => (prev?.message === message ? null : prev));
    }, 3800);
  };

  // Backwards-compatible report resolution handler (also invoked by ReportsSection)
  const handleResolveReport = async (reportId: string, status: 'RESOLVED' | 'DISMISSED') => {
    const res = await adminService.updateReportStatus(reportId, status);
    if (res.error) showToast(res.error.message, 'error');
    else showToast(`Report marked ${status}.`);
  };
  void handleResolveReport;
  void LEGACY_SECTION_MAP;

  useEffect(() => {
    try {
      localStorage.setItem('jifuno_admin_theme', darkMode ? 'dark' : 'light');
    } catch {}
  }, [darkMode]);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      setInitializingRole(true);
      const roleRes = await adminService.getAdminRoles(currentUser?.id);
      if (!mounted) return;
      setRoleInfo(roleRes.roleInfo);
      if (roleRes.error || !roleRes.roleInfo?.role) {
        setAuthError(roleRes.error || { isAccessDenied: true, message: "You don't have access" });
        setInitializingRole(false);
        return;
      }
      setAuthError(null);
      setInitializingRole(false);
      const ov = await adminService.getOverview();
      if (mounted && !ov.error) setOverviewBadge(ov.stats);
    };
    init();
    return () => {
      mounted = false;
    };
  }, [currentUser?.id]);

  // Server & RLS (admin_roles / is_admin()) are the real gate; client check is defense-in-depth UI hiding only.
  const isUnauthorized = currentUser && currentUser.role !== 'ADMIN';
  const serverDenied = !initializingRole && (Boolean(authError?.isAccessDenied) || !roleInfo || roleInfo.role === null);

  const visibleNavItems = useMemo(
    () => NAV_ITEMS.filter(item => canRoleAccessSection(roleInfo?.role, item.id)),
    [roleInfo?.role]
  );

  const searchMatches = useMemo(() => {
    const q = quickSearch.trim().toLowerCase();
    if (!q) return [];
    return visibleNavItems.filter(
      item => item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)
    );
  }, [quickSearch, visibleNavItems]);

  const navigateTo = (section: AdminControlSection) => {
    if (!canRoleAccessSection(roleInfo?.role, section)) {
      showToast('Your admin role does not include access to that section.', 'error');
      return;
    }
    setActiveSection(section);
    setMobileMenuOpen(false);
    setNotifOpen(false);
    setQuickSearch('');
  };

  if (initializingRole) {
    return (
      <div className={darkMode ? 'dark' : ''}>
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6">
          <div className="max-w-6xl mx-auto">
            <AdminSectionSkeleton rows={6} />
          </div>
        </div>
      </div>
    );
  }

  if (isUnauthorized || serverDenied) {
    return (
      <div className={darkMode ? 'dark' : ''}>
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
          <div className="max-w-md w-full rounded-2xl border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 p-6 shadow-lg text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 flex items-center justify-center">
              <Shield className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Access Restricted: Admin Role Required
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {authError?.message ||
                'Your account does not have an active administrator role in public.admin_roles. Access is enforced by the server and Postgres RLS.'}
            </p>
            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const pendingAttentionCount =
    (overviewBadge?.pendingReviews ?? 0) +
    (overviewBadge?.openReports ?? 0) +
    (overviewBadge?.failedPayments7d ?? 0);

  const mobileBottomNav = visibleNavItems.slice(0, 4);

  const renderSection = () => {
    switch (activeSection) {
      case 'OVERVIEW':
        return <OverviewSection onNavigate={navigateTo} />;
      case 'CONTENT_REVIEW':
        return <ContentReviewSection onToast={showToast} />;
      case 'CONTENT_LIBRARY':
        return <ContentLibrarySection onToast={showToast} />;
      case 'LEARNERS':
        return <LearnersFamiliesSection />;
      case 'SUBSCRIPTIONS':
        return <SubscriptionsRevenueSection />;
      case 'NOTIFICATIONS':
        return <NotificationsSection onToast={showToast} />;
      case 'GAME_SETTINGS':
        return <GameSettingsSection onToast={showToast} />;
      case 'REPORTS':
        return <ReportsSection onToast={showToast} />;
      case 'AUDIT_LOG':
        return <AuditLogSection roleInfo={roleInfo} />;
      case 'ADMIN_ROLES':
        return <AdminRolesSection roleInfo={roleInfo} onToast={showToast} />;
      case 'SYSTEM_HEALTH':
        return <SystemHealthSection />;
      default:
        return <OverviewSection onNavigate={navigateTo} />;
    }
  };

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex overflow-x-hidden">
        {/* Desktop Collapsible Left Sidebar */}
        <aside
          aria-label="Admin navigation"
          className={`hidden md:flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800 bg-emerald-950 text-emerald-50 transition-all duration-200 ${
            sidebarCollapsed ? 'w-[70px]' : 'w-60'
          }`}
        >
          <div className="h-14 px-4 flex items-center justify-between border-b border-emerald-900">
            {!sidebarCollapsed && (
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-amber-500 text-emerald-950 font-black text-sm flex items-center justify-center shrink-0">
                  J
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold tracking-tight text-white truncate">
                    Jifuno Admin
                  </div>
                  <div className="text-[10px] font-semibold text-amber-300 uppercase tracking-wider">
                    Control Panel
                  </div>
                </div>
              </div>
            )}
            <button
              type="button"
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={() => setSidebarCollapsed(c => !c)}
              className="p-1.5 rounded-lg text-emerald-200 hover:bg-emerald-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
            {visibleNavItems.map(item => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  title={sidebarCollapsed ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    active
                      ? 'bg-amber-500 text-emerald-950 font-bold shadow-xs'
                      : 'text-emerald-100 hover:bg-emerald-900/80'
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>

          {!sidebarCollapsed && (
            <div className="p-3 border-t border-emerald-900 text-[11px] text-emerald-200/80">
              <div className="font-semibold text-white truncate">
                {currentUser?.name || 'Administrator'}
              </div>
              <div className="mt-1">
                <StatusBadge
                  label={roleInfo?.role || 'admin'}
                  tone={toneForStatus(roleInfo?.role || 'admin')}
                />
              </div>
            </div>
          )}
        </aside>

        {/* Mobile Drawer Sidebar */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 md:hidden bg-slate-950/60"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div
              className="w-64 h-full bg-emerald-950 text-emerald-50 flex flex-col shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="h-14 px-4 flex items-center justify-between border-b border-emerald-900">
                <span className="text-sm font-extrabold text-white">Jifuno Admin</span>
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-emerald-200 hover:bg-emerald-900"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-2 space-y-1">
                {visibleNavItems.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold ${
                      activeSection === item.id
                        ? 'bg-amber-500 text-emerald-950 font-bold'
                        : 'text-emerald-100 hover:bg-emerald-900'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>
          </div>
        )}

        {/* Main Column: Top Bar + Content */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="sticky top-0 z-30 h-14 px-3 sm:px-5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setMobileMenuOpen(true)}
                className="md:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Global Quick Jump Search */}
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  aria-label="Jump to admin section"
                  value={quickSearch}
                  onChange={e => setQuickSearch(e.target.value)}
                  placeholder="Jump to..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                {searchMatches.length > 0 && (
                  <div className="absolute left-0 right-0 mt-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1 z-40">
                    {searchMatches.map(m => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => navigateTo(m.id)}
                        className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 flex items-center justify-between"
                      >
                        <span>{m.label}</span>
                        <span className="text-[10px] text-slate-500">{m.group}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Top Bar Controls */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Notifications Popover */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="Attention notifications"
                  onClick={() => setNotifOpen(o => !o)}
                  className="relative p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Bell className="w-4 h-4" />
                  {pendingAttentionCount > 0 && (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-500" />
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-3 space-y-2 z-40">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">Needs Attention</div>
                    <button
                      type="button"
                      onClick={() => navigateTo('CONTENT_REVIEW')}
                      className="w-full text-left text-xs px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between"
                    >
                      <span>Pending Reviews</span>
                      <StatusBadge label={String(overviewBadge?.pendingReviews ?? 0)} tone="gold" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('REPORTS')}
                      className="w-full text-left text-xs px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between"
                    >
                      <span>Open Reports (High Friction)</span>
                      <StatusBadge label={String(overviewBadge?.openReports ?? 0)} tone="red" />
                    </button>
                  </div>
                )}
              </div>

              {/* Light / Dark Mode Toggle */}
              <button
                type="button"
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                onClick={() => setDarkMode(d => !d)}
                className="p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Role Badge (desktop) */}
              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 max-w-[180px] truncate">
                  {currentUser?.name || 'Admin'}
                </span>
                <StatusBadge
                  label={roleInfo?.role || 'admin'}
                  tone={toneForStatus(roleInfo?.role || 'admin')}
                />
              </div>

              {onSignOut && (
                <button
                  type="button"
                  aria-label="Sign out"
                  onClick={onSignOut}
                  className="p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/60"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          </header>

          {/* Main Content Area */}
          <main className="flex-1 p-4 sm:p-6 pb-20 md:pb-8 max-w-7xl w-full mx-auto min-w-0">
            <Suspense fallback={<AdminSectionSkeleton rows={6} />}>
              {renderSection()}
            </Suspense>
          </main>

          {/* Mobile Bottom Quick Nav (< 768px) */}
          <nav
            aria-label="Mobile quick navigation"
            className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-around px-1 py-1.5"
          >
            {mobileBottomNav.map(item => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-semibold ${
                    active
                      ? 'text-emerald-800 dark:text-emerald-400 font-bold'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {item.icon}
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-semibold text-slate-600 dark:text-slate-400"
            >
              <Menu className="w-4 h-4" />
              <span>More</span>
            </button>
          </nav>
        </div>
      </div>

      <AdminToast
        message={toast?.message || null}
        tone={toast?.tone || 'success'}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
};
