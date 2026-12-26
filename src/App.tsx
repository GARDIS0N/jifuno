import { motion, AnimatePresence } from 'motion/react';
import React, { useState, useEffect } from 'react';
import { User, StudentProfile, Grade, UserRole } from './types/cbe.js';
import { cbeApi } from './services/cbeApi.js';
import {
  supabase,
  isSupabaseConfigured,
  signOut,
  getSession,
  isPasswordRecoveryFlow,
  isOtpResetInProgress,
  cancelPasswordReset,
  clearPasswordRecoveryFlow
} from './services/supabaseClient.js';
import { sound } from './utils/soundEffects.js';
import { StudentDashboard } from './components/student/StudentDashboard.js';
import { AuthModal } from './components/auth/AuthModal.js';
import { AITutorModal } from './components/tutor/AITutorModal.js';
import { LoginPage } from './components/auth/LoginPage.js';
import { AdminLoginPage } from './components/auth/AdminLoginPage.js';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow.js';
import { LegalPage } from './components/legal/LegalPage.js';
import {
  applyGradeTheme,
  GRADE_THEME_STORAGE_KEY,
  resetGradeTheme,
  resolvePreferredGradeId
} from './utils/themeManager.js';
import { getActiveGrades } from './config/gradesConfig.js';
import { OfflineBanner } from './components/common/OfflineBanner.js';
import { pageTransitionVariants } from './motion/motionPresets.js';
import { useReducedMotionPreference } from './utils/motion.js';
import { ParentFamilyIcon, LockIcon, SparklesIcon, SpeakerIcon, SpeakerMuteIcon, CloseIcon } from './components/common/JifunoIcons.js';

import { lazyWithRetry } from './utils/chunkRecovery.js';

const ParentDashboard = lazyWithRetry(() =>
  import('./components/parent/ParentDashboard.js').then(m => ({ default: m.ParentDashboard }))
);
const TeacherDashboard = lazyWithRetry(() =>
  import('./components/teacher/TeacherDashboard.js').then(m => ({ default: m.TeacherDashboard }))
);
const AdminDashboard = lazyWithRetry(() =>
  import('./components/admin/AdminDashboard.js').then(m => ({ default: m.AdminDashboard }))
);
const DuolingoLessonModal = lazyWithRetry(() =>
  import('./components/session/DuolingoLessonModal.js').then(m => ({ default: m.DuolingoLessonModal }))
);
const CharacterGalleryModal = lazyWithRetry(() =>
  import('./components/dev/CharacterGalleryModal.js').then(m => ({ default: m.CharacterGalleryModal }))
);
const UiComponentShowcase = lazyWithRetry(() =>
  import('./components/dev/UiComponentShowcase.js').then(m => ({ default: m.UiComponentShowcase }))
);
const DevThemesScreen = lazyWithRetry(() =>
  import('./components/dev/DevThemesScreen.js').then(m => ({ default: m.DevThemesScreen }))
);
const DevBuddiesScreen = lazyWithRetry(() =>
  import('./components/dev/DevBuddiesScreen.js').then(m => ({ default: m.DevBuddiesScreen }))
);

import {
  HomeSkeleton,
  QuizSkeleton,
  ParentDashboardSkeleton,
  AdminDashboardSkeleton
} from './components/common/Skeletons.js';

const DashboardLoadingFallback: React.FC = () => (
  <HomeSkeleton />
);
import {
  getOnboardingState,
  isReturningUser,
  getPersistedUserProfile,
  savePersistedUserProfile,
  clearPersistedUserProfile,
  markOnboardingCompleted,
  resetOnboarding
} from './services/onboardingStorage.js';
import { DEMO_MODE_ENABLED } from './utils/demoMode.js';
import { adminService } from './services/adminService.js';
import {
  captureCurrentDeepLink,
  consumePendingReturnTo,
  isDirectAuthRoute,
  parseDeepLinkTarget,
  peekPendingReturnTo,
  resolveUnauthenticatedRoute,
  sanitizeReturnTo,
  savePendingReturnTo
} from './utils/appUrl.js';

/**
 * Dev/demo-only: visiting `/?onboarding=1` clears local onboarding flags, guest mode
 * and the locally persisted profile so the first-time onboarding flow can be replayed.
 * Ignored in production builds unless VITE_ENABLE_DEMO=true.
 */
function applyOnboardingReplayParam(): void {
  if (typeof window === 'undefined' || !DEMO_MODE_ENABLED) return;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('onboarding') !== '1') return;
    resetOnboarding();
    clearPersistedUserProfile();
    sessionStorage.removeItem('jifuno_guest_mode');
    params.delete('onboarding');
    const query = params.toString();
    window.history.replaceState({}, '', window.location.pathname + (query ? `?${query}` : '') + window.location.hash);
  } catch {
    // Storage unavailable; fall through to normal routing
  }
}
applyOnboardingReplayParam();

function isDevUiShowcaseRoute(): boolean {
  if (typeof window === 'undefined' || !DEMO_MODE_ENABLED) return false;
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return path === '/dev/ui' || path.startsWith('/dev/ui/') || params.get('dev-ui') === '1';
}

function isDevThemesRoute(): boolean {
  if (typeof window === 'undefined' || !DEMO_MODE_ENABLED) return false;
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return path === '/dev/themes' || path.startsWith('/dev/themes/') || params.get('dev-themes') === '1';
}

function isDevBuddiesRoute(): boolean {
  if (typeof window === 'undefined' || !DEMO_MODE_ENABLED) return false;
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return path === '/dev/buddies' || path.startsWith('/dev/buddies/') || params.get('dev-buddies') === '1';
}

function getInitialLegalDoc(): 'privacy' | 'terms' | 'delete-account' | null {
  if (typeof window === 'undefined') return null;
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path === '/privacy' || path.startsWith('/privacy/')) return 'privacy';
  if (path === '/terms' || path.startsWith('/terms/')) return 'terms';
  if (path === '/delete-account' || path.startsWith('/delete-account/') || hash === '#delete-account') return 'delete-account';
  return null;
}

const getPersistedHearts = (fallback = 5): number => {
  try {
    const val = localStorage.getItem('jifuno_hearts');
    if (val !== null) {
      const parsed = parseInt(val, 10);
      if (!isNaN(parsed) && parsed >= 0 && parsed <= 5) return parsed;
    }
  } catch (e) {}
  return fallback;
};

const DEFAULT_STUDENT_USER: User = DEMO_MODE_ENABLED
  ? {
      id: 'user-student-amina',
      name: 'Amina Kiprono',
      email: 'amina@jifuno.ke',
      role: 'STUDENT',
      avatar: 'cheetah',
      createdAt: '2026-09-01T08:00:00Z',
      studentProfileId: 'student-amina-01'
    }
  : ({} as User);

const DEFAULT_STUDENT_PROFILE: StudentProfile = DEMO_MODE_ENABLED
  ? {
      id: 'student-amina-01',
      userId: 'user-student-amina',
      fullName: 'Amina Kiprono',
      gradeId: 'grade-4',
      schoolName: 'Simba Primary Academy',
      county: 'Nakuru',
      avatar: 'cheetah',
      level: 3,
      xp: 420,
      coins: 185,
      hearts: getPersistedHearts(5),
      maxHearts: 5,
      streakDays: 5,
      lastActiveDate: new Date().toISOString().split('T')[0],
      streakFrozen: false,
      unlockedWorldIds: ['world-math-kingdom', 'world-science-lab', 'world-word-quest'],
      completedMissionIds: ['mission-01-seedlings'],
      badges: ['badge-seedling-starter'],
      equippedTitle: 'Savanna Explorer',
      parentUserId: 'user-parent-mama',
      classId: 'class-g4-simba'
    }
  : ({} as StudentProfile);

const DEFAULT_PARENT_USER: User = DEMO_MODE_ENABLED
  ? {
      id: 'user-parent-mama',
      name: 'Mama Zawadi (Parent)',
      email: 'parent@jifuno.ke',
      role: 'PARENT',
      avatar: 'elephant',
      createdAt: '2026-09-01T08:00:00Z'
    }
  : ({} as User);

const DEFAULT_ADMIN_USER: User = DEMO_MODE_ENABLED
  ? {
      id: 'user-admin-demo',
      name: 'Kibet Kemboi (Admin)',
      email: 'admin@jifuno.ke',
      role: 'ADMIN',
      avatar: 'eagle',
      createdAt: '2026-09-01T08:00:00Z'
    }
  : ({} as User);

export function isVisitingLoginRoute(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return isDirectAuthRoute(window.location.pathname, window.location.hash);
  } catch {
    return false;
  }
}

export function isVisitingAdminLoginRoute(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const path = window.location.pathname.toLowerCase();
    const hash = (window.location.hash || '').toLowerCase();
    return (
      path === '/admin/login' ||
      path.startsWith('/admin/login/') ||
      path === '/admin/reset-password' ||
      path === '/admin/recovery' ||
      hash === '#admin/login' ||
      hash === '#admin-login' ||
      hash.startsWith('#admin/login?')
    );
  } catch {
    return false;
  }
}

export function isVisitingAdminPasswordRecoveryRoute(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const path = window.location.pathname.toLowerCase();
    if (path === '/admin/reset-password' || path === '/admin/recovery') {
      return true;
    }
    if (isVisitingAdminLoginRoute() && isPasswordRecoveryFlow()) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function isVisitingAdminDashboardRoute(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (isVisitingAdminLoginRoute()) return false;
    const path = window.location.pathname.toLowerCase();
    const hash = (window.location.hash || '').toLowerCase();
    return path === '/admin' || path.startsWith('/admin/') || hash === '#admin';
  } catch {
    return false;
  }
}

export function isVisitingAdminRoute(): boolean {
  return isVisitingAdminLoginRoute() || isVisitingAdminDashboardRoute();
}

/**
 * Admin Dashboard renders ONLY on explicit `/admin` routes in production
 * so an authenticated admin visiting `https://www.jifuno.com/` still sees
 * the public/learner app without having to sign out.
 */
export function shouldRenderAdminDashboard(
  role: UserRole | undefined,
  pathname: string,
  hash: string = '',
  demoEnabled: boolean = DEMO_MODE_ENABLED
): boolean {
  if (role !== 'ADMIN') return false;
  if (demoEnabled) return true;
  const p = (pathname || '').toLowerCase();
  const h = (hash || '').toLowerCase();
  return p === '/admin' || p.startsWith('/admin/') || h === '#admin';
}

export function getInitialRoleOverride(demoEnabled: boolean = DEMO_MODE_ENABLED): UserRole | null {
  if (typeof window === 'undefined' || !demoEnabled) return null;
  try {
    if (isVisitingAdminLoginRoute() || isVisitingAdminPasswordRecoveryRoute()) return null;
    const params = new URLSearchParams(window.location.search);
    const r = (params.get('role') || params.get('view') || '').toUpperCase();
    if (r === 'PARENT' || r === 'ADMIN' || r === 'TEACHER' || r === 'STUDENT') {
      return r as UserRole;
    }
    const path = window.location.pathname.toLowerCase();
    const hash = (window.location.hash || '').toLowerCase();
    if (path === '/parent' || path.startsWith('/parent/') || hash === '#parent') return 'PARENT';
    if (path === '/admin' || path.startsWith('/admin/') || hash === '#admin') return 'ADMIN';
    if (path === '/teacher' || path.startsWith('/teacher/') || hash === '#teacher') return 'TEACHER';
  } catch {}
  return null;
}

const DEFAULT_GRADES: Grade[] = getActiveGrades().map(g => ({
  id: g.id,
  code: `G${g.gradeNumber}`,
  name: g.label,
  levelGroup: g.stageKey === 'lower_primary'
    ? 'LOWER_PRIMARY'
    : g.stageKey === 'upper_primary'
    ? 'UPPER_PRIMARY'
    : 'JUNIOR_SCHOOL',
  description: `${g.label} Kenyan CBC/CBE learning journey.`
}));

export function App() {
  const reducedMotion = useReducedMotionPreference();
  const [adminAccessDenied, setAdminAccessDenied] = useState<boolean>(false);
  const [routeTick, setRouteTick] = useState<number>(0);

  const [isGuestMode, setIsGuestMode] = useState<boolean>(() => {
    try {
      return DEMO_MODE_ENABLED && sessionStorage.getItem('jifuno_guest_mode') === 'true';
    } catch {
      return false;
    }
  });

  const [isCharacterGalleryOpen, setIsCharacterGalleryOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const params = new URLSearchParams(window.location.search);
      const hash = (window.location.hash || '').toLowerCase();
      return params.get('dev') === 'characters' || hash === '#dev=characters';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleDevCheck = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const hash = (window.location.hash || '').toLowerCase();
        if (params.get('dev') === 'characters' || hash === '#dev=characters') {
          setIsCharacterGalleryOpen(true);
        }
      } catch {}
    };
    window.addEventListener('hashchange', handleDevCheck);
    window.addEventListener('popstate', handleDevCheck);
    return () => {
      window.removeEventListener('hashchange', handleDevCheck);
      window.removeEventListener('popstate', handleDevCheck);
    };
  }, []);

  const [currentView, setCurrentView] = useState<'DASHBOARD' | 'LOGIN' | 'ONBOARDING' | 'ADMIN_LOGIN'>(() => {
    try {
      if (typeof window !== 'undefined' && (isVisitingAdminLoginRoute() || isVisitingAdminPasswordRecoveryRoute())) {
        return 'ADMIN_LOGIN';
      }
      if (typeof window !== 'undefined' && isPasswordRecoveryFlow()) {
        // If a password recovery link landed on root (/), check if admin login route was intended
        return 'ADMIN_LOGIN';
      }
      const override = DEMO_MODE_ENABLED ? getInitialRoleOverride() : null;
      if (override) return 'DASHBOARD';
      if (DEMO_MODE_ENABLED && sessionStorage.getItem('jifuno_guest_mode') === 'true') {
        return 'DASHBOARD';
      }
      // Public legal pages (/privacy, /terms, /delete-account) do not redirect to LOGIN
      const legalDoc = getInitialLegalDoc();
      const persisted = isReturningUser() ? getPersistedUserProfile() : { user: null, studentProfile: null };
      const decision = resolveUnauthenticatedRoute({
        pathname: typeof window !== 'undefined' ? window.location.pathname : '/',
        search: typeof window !== 'undefined' ? window.location.search : '',
        hash: typeof window !== 'undefined' ? window.location.hash : '',
        isReturningUser: isReturningUser(),
        hasPersistedProfile: Boolean(persisted.user),
        hasLegalDoc: Boolean(legalDoc),
        pendingReturnTo: peekPendingReturnTo()
      });
      if (decision.sanitizedReturnTo) {
        savePendingReturnTo(decision.sanitizedReturnTo);
      }
      return decision.view;
    } catch {}
    // First-time visitor: Duolingo onboarding flow (Value first, commitment second, account last)
    return 'ONBOARDING';
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const override = DEMO_MODE_ENABLED ? getInitialRoleOverride() : null;
      if (override === 'PARENT') return DEFAULT_PARENT_USER;
      if (override === 'ADMIN') return DEFAULT_ADMIN_USER;
      if (DEMO_MODE_ENABLED && override === 'TEACHER') return {
        id: 'user-teacher-demo',
        name: 'Mwalimu Otieno',
        email: 'teacher@jifuno.ke',
        role: 'TEACHER',
        avatar: 'giraffe',
        createdAt: '2026-09-01T08:00:00Z'
      };
      if (override === 'STUDENT') return DEFAULT_STUDENT_USER;

      if (DEMO_MODE_ENABLED && sessionStorage.getItem('jifuno_guest_mode') === 'true') {
        const persisted = getPersistedUserProfile();
        return persisted.user || DEFAULT_STUDENT_USER;
      }
    } catch {}
    return null;
  });

  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(() => {
    try {
      const override = DEMO_MODE_ENABLED ? getInitialRoleOverride() : null;
      if (override === 'STUDENT' || (DEMO_MODE_ENABLED && sessionStorage.getItem('jifuno_guest_mode') === 'true')) {
        const persisted = getPersistedUserProfile();
        return persisted.studentProfile || DEFAULT_STUDENT_PROFILE;
      }
    } catch {}
    return null;
  });

  const [grades, setGrades] = useState<Grade[]>(DEFAULT_GRADES);
  const [selectedGradeId, setSelectedGradeId] = useState<string>(() => {
    try {
      const persisted = isReturningUser() ? getPersistedUserProfile() : { user: null, studentProfile: null };
      const onboarding = getOnboardingState();
      const storedThemeGrade =
        typeof localStorage !== 'undefined' ? localStorage.getItem(GRADE_THEME_STORAGE_KEY) : null;
      return resolvePreferredGradeId({
        persistedProfileGradeId: persisted.studentProfile?.gradeId,
        onboardingGradeId: onboarding?.gradeId,
        storedThemeGrade
      });
    } catch {
      return 'grade-3';
    }
  });

  useEffect(() => {
    applyGradeTheme(selectedGradeId);
  }, [selectedGradeId]);
  // Starts true so no screen flashes before initApp has decided where to send the visitor
  const [loading, setLoading] = useState(true);

  // Sound mute state
  const [isMuted, setIsMuted] = useState(false);

  // Persistent Interface Language state (Default: 'en' English)
  const [uiLanguage, setUiLanguage] = useState<'en' | 'sw'>(() => {
    try {
      const stored = localStorage.getItem('jifuno_ui_lang');
      if (stored === 'en' || stored === 'sw') return stored;
    } catch {}
    return 'en';
  });

  const handleToggleLanguage = () => {
    const next = uiLanguage === 'en' ? 'sw' : 'en';
    setUiLanguage(next);
    try {
      localStorage.setItem('jifuno_ui_lang', next);
    } catch {}
  };

  // Active Mission Session Modal
  const [activeMissionId, setActiveMissionId] = useState<string | null>(null);
  const [refreshControlsKey, setRefreshControlsKey] = useState<number>(0);

  // Auth / Role modal
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Global AI Tutor Modal
  const [isGlobalTutorOpen, setIsGlobalTutorOpen] = useState(false);

  // Legal Document Route (/privacy, /terms, /delete-account)
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | 'delete-account' | null>(() => getInitialLegalDoc());

  const currentUserRef = React.useRef<User | null>(currentUser);
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  /**
   * Restores a validated `returnTo` URL (or in-place deep link) after authentication
   * and opens the specific lesson/report/billing view instead of dropping on generic home.
   */
  const applyPostAuthDestination = (authenticatedUser: User) => {
    if (typeof window === 'undefined') return;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const target = consumePendingReturnTo() || sanitizeReturnTo(currentUrl);
    if (!target) {
      if (isVisitingLoginRoute()) {
        try {
          window.history.replaceState({}, '', '/');
        } catch {
          // ignore history errors
        }
      }
      return;
    }

    const parsed = parseDeepLinkTarget(target);
    try {
      if (currentUrl !== target) {
        window.history.replaceState({}, '', target);
      }
    } catch {
      // ignore history errors
    }

    if (parsed?.kind === 'LESSON' && parsed.missionId) {
      setActiveMissionId(parsed.missionId);
    } else if (
      (parsed?.kind === 'PARENT_REPORTS' || parsed?.kind === 'BILLING') &&
      authenticatedUser.role !== 'PARENT' &&
      DEMO_MODE_ENABLED
    ) {
      setCurrentUser(DEFAULT_PARENT_USER);
    }
  };

  const redirectToLoginPreservingReturnTo = (adminRoute = false) => {
    const saved = captureCurrentDeepLink();
    if (typeof window !== 'undefined') {
      try {
        const loginBase = adminRoute ? '/admin/login' : '/login';
        const nextUrl = saved ? `${loginBase}?returnTo=${encodeURIComponent(saved)}` : loginBase;
        window.history.replaceState({}, '', nextUrl);
      } catch {
        // ignore history errors
      }
    }
    setCurrentView(adminRoute ? 'ADMIN_LOGIN' : 'LOGIN');
  };

  const openLoginFromApp = () => {
    if (typeof window !== 'undefined' && !isVisitingLoginRoute()) {
      try {
        window.history.pushState({}, '', '/login');
      } catch {
        // ignore history errors
      }
    }
    setCurrentView('LOGIN');
  };

  useEffect(() => {
    const handlePopState = () => {
      setRouteTick(t => t + 1);
      setLegalDoc(getInitialLegalDoc());
      if (isVisitingAdminLoginRoute()) {
        if (isPasswordRecoveryFlow()) {
          setAdminAccessDenied(false);
          setCurrentView('ADMIN_LOGIN');
          return;
        }
        getSession().then(async session => {
          if (session?.user && !isPasswordRecoveryFlow()) {
            const { roleInfo } = await adminService.getAdminRoles(session.user.id);
            if (roleInfo && roleInfo.role !== null && roleInfo.userId === session.user.id) {
              setAdminAccessDenied(false);
              setCurrentView('DASHBOARD');
              return;
            }
          }
          setAdminAccessDenied(false);
          setCurrentView('ADMIN_LOGIN');
        });
        return;
      }

      if (isVisitingAdminDashboardRoute() && !DEMO_MODE_ENABLED) {
        getSession().then(async session => {
          if (!session?.user) {
            if (typeof window !== 'undefined') {
              window.history.replaceState({}, '', '/admin/login');
            }
            setAdminAccessDenied(false);
            setCurrentView('ADMIN_LOGIN');
          } else {
            const { roleInfo } = await adminService.getAdminRoles(session.user.id);
            if (!roleInfo || roleInfo.role === null || roleInfo.userId !== session.user.id) {
              setAdminAccessDenied(true);
            } else {
              setAdminAccessDenied(false);
              setCurrentView('DASHBOARD');
            }
          }
        });
      } else if (!isVisitingAdminRoute()) {
        setAdminAccessDenied(false);
        const preferredGrade = resolvePreferredGradeId({
          persistedProfileGradeId: isReturningUser() ? getPersistedUserProfile().studentProfile?.gradeId : null,
          onboardingGradeId: getOnboardingState()?.gradeId,
          storedThemeGrade:
            typeof localStorage !== 'undefined' ? localStorage.getItem(GRADE_THEME_STORAGE_KEY) : null
        });
        setSelectedGradeId(preferredGrade);
        applyGradeTheme(preferredGrade);
        if (!getInitialLegalDoc() && !currentUserRef.current) {
          if (isVisitingLoginRoute()) {
            setCurrentView('LOGIN');
          } else {
            setCurrentView('ONBOARDING');
          }
        }
      }
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  const navigateToLegal = (target: 'privacy' | 'terms' | 'delete-account' | 'app') => {
    if (target === 'app') {
      setLegalDoc(null);
      const preferredGrade = resolvePreferredGradeId({
        persistedProfileGradeId: isReturningUser() ? getPersistedUserProfile().studentProfile?.gradeId : null,
        onboardingGradeId: getOnboardingState()?.gradeId,
        storedThemeGrade:
          typeof localStorage !== 'undefined' ? localStorage.getItem(GRADE_THEME_STORAGE_KEY) : null
      });
      setSelectedGradeId(preferredGrade);
      applyGradeTheme(preferredGrade);
      if (['/privacy', '/terms', '/delete-account'].includes(window.location.pathname) || window.location.hash === '#delete-account') {
        window.history.pushState({}, '', '/');
      }
    } else {
      setLegalDoc(target);
      const newPath = target === 'privacy' ? '/privacy' : target === 'terms' ? '/terms' : '/delete-account';
      if (window.location.pathname !== newPath) {
        window.history.pushState({}, '', newPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    initApp();

    if (!isSupabaseConfigured()) return;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setAdminAccessDenied(false);
        if (isVisitingAdminRoute()) {
          setCurrentView('ADMIN_LOGIN');
          return;
        }
        if (session?.user) {
          const { roleInfo } = await adminService.getAdminRoles(session.user.id);
          if (roleInfo && roleInfo.role !== null && roleInfo.userId === session.user.id) {
            if (typeof window !== 'undefined') {
              window.history.replaceState({}, '', '/admin/login?mode=reset-password');
            }
            setCurrentView('ADMIN_LOGIN');
            return;
          }
        }
        setCurrentView('ADMIN_LOGIN');
        return;
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        // A code-verified reset session must never log the user in before they set a new password
        if (isOtpResetInProgress()) return;

        // CRITICAL: Never hijack a password recovery session into the dashboard before the user updates their password
        if (isPasswordRecoveryFlow() || isVisitingAdminPasswordRecoveryRoute()) {
          setAdminAccessDenied(false);
          if (typeof window !== 'undefined' && !isVisitingAdminLoginRoute()) {
            window.history.replaceState({}, '', '/admin/login?mode=reset-password');
          }
          setCurrentView('ADMIN_LOGIN');
          return;
        }

        if (session?.user) {
          try {
            if (isVisitingAdminRoute() && !DEMO_MODE_ENABLED) {
              const { roleInfo } = await adminService.getAdminRoles(session.user.id);
              if (roleInfo && roleInfo.role !== null && roleInfo.userId === session.user.id) {
                const adminUser: User = {
                  id: session.user.id,
                  email: session.user.email || '',
                  name: session.user.user_metadata?.name || 'Administrator',
                  role: 'ADMIN',
                  avatar: 'eagle',
                  createdAt: session.user.created_at || new Date().toISOString()
                };
                setCurrentUser(adminUser);
                setAdminAccessDenied(false);
                savePersistedUserProfile(adminUser);
                if (isVisitingAdminLoginRoute() && typeof window !== 'undefined') {
                  const adminTarget = consumePendingReturnTo();
                  window.history.replaceState(
                    {},
                    '',
                    adminTarget && adminTarget.toLowerCase().startsWith('/admin') ? adminTarget : '/admin'
                  );
                }
                setCurrentView('DASHBOARD');
                return;
              } else {
                if (isVisitingAdminDashboardRoute()) {
                  setAdminAccessDenied(true);
                }
                return;
              }
            }

            const authRes = await cbeApi.getMe();
            if (authRes.user) {
              setCurrentUser(authRes.user);
              if (authRes.studentProfile) {
                const hearts = getPersistedHearts(authRes.studentProfile.hearts ?? 5);
                const fullStudent = { ...authRes.studentProfile, hearts };
                setStudentProfile(fullStudent);
                setSelectedGradeId(fullStudent.gradeId);
                savePersistedUserProfile(authRes.user, fullStudent);
              } else {
                savePersistedUserProfile(authRes.user);
              }
              markOnboardingCompleted();
              applyPostAuthDestination(authRes.user);
            }
          } catch (err) {
            console.warn('[Supabase Auth onAuthStateChange Error]:', err);
          }
        }
      } else if (event === 'SIGNED_OUT') {
        clearPersistedUserProfile();
        setCurrentUser(null);
        setStudentProfile(null);
        if (isVisitingAdminRoute()) {
          if (typeof window !== 'undefined') {
            window.history.pushState({}, '', '/admin/login');
          }
          setCurrentView('ADMIN_LOGIN');
        }
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const initApp = async () => {
    try {
      setLoading(true);
      // Abandoned code-reset (page reloaded before a new password was set): drop the temporary session
      if (isOtpResetInProgress()) {
        await cancelPasswordReset();
      }
      // Refresh grades in the background. DEFAULT_GRADES is already on screen, so a slow
      // or sleeping server must never hold up startup.
      void cbeApi.getGrades().then(gRes => {
        if (gRes.grades?.length) setGrades(gRes.grades);
      });

      const session = isSupabaseConfigured() ? await getSession() : null;

      // Password Recovery Session Guard (must run BEFORE role overrides or normal session redirect)
      if (isPasswordRecoveryFlow() || isVisitingAdminPasswordRecoveryRoute()) {
        setAdminAccessDenied(false);
        if (typeof window !== 'undefined' && !isVisitingAdminLoginRoute()) {
          window.history.replaceState({}, '', '/admin/login?mode=reset-password');
        }
        setCurrentView('ADMIN_LOGIN');
        return;
      }

      // Admin Login Route (/admin/login)
      if (isVisitingAdminLoginRoute()) {
        if (session?.user && !isPasswordRecoveryFlow()) {
          const { roleInfo } = await adminService.getAdminRoles(session.user.id);
          if (roleInfo && roleInfo.role !== null && roleInfo.userId === session.user.id) {
            const adminUser: User = {
              id: session.user.id,
              email: session.user.email || '',
              name: session.user.user_metadata?.name || 'Administrator',
              role: 'ADMIN',
              avatar: 'eagle',
              createdAt: session.user.created_at || new Date().toISOString()
            };
            setCurrentUser(adminUser);
            setAdminAccessDenied(false);
            savePersistedUserProfile(adminUser);
            if (typeof window !== 'undefined') {
              window.history.replaceState({}, '', '/admin');
            }
            setCurrentView('DASHBOARD');
            return;
          }
        }
        setAdminAccessDenied(false);
        setCurrentView('ADMIN_LOGIN');
        return;
      }

      // Check role override (e.g. ?role=parent, ?role=admin, #parent, #admin, /parent, /admin)
      const roleOverride = DEMO_MODE_ENABLED ? getInitialRoleOverride() : null;
      if (DEMO_MODE_ENABLED && roleOverride) {
        if (roleOverride === 'PARENT') {
          setCurrentUser(DEFAULT_PARENT_USER);
        } else if (roleOverride === 'ADMIN') {
          setCurrentUser(DEFAULT_ADMIN_USER);
        } else if (roleOverride === 'TEACHER') {
          setCurrentUser({
            id: 'user-teacher-demo',
            name: 'Mwalimu Otieno',
            email: 'teacher@jifuno.ke',
            role: 'TEACHER',
            avatar: 'giraffe',
            createdAt: '2026-09-01T08:00:00Z'
          });
        } else {
          setCurrentUser(DEFAULT_STUDENT_USER);
          setStudentProfile(DEFAULT_STUDENT_PROFILE);
        }
        setCurrentView('DASHBOARD');
        return;
      }

      // In production builds, verify admin access if visitor opened /admin or #admin
      if (isVisitingAdminDashboardRoute() && !DEMO_MODE_ENABLED) {
        if (!session?.user) {
          setAdminAccessDenied(false);
          redirectToLoginPreservingReturnTo(true);
          return;
        }

        const { roleInfo } = await adminService.getAdminRoles(session.user.id);
        if (roleInfo && roleInfo.role !== null && roleInfo.userId === session.user.id) {
          const adminUser: User = {
            id: session.user.id,
            email: session.user.email || '',
            name: session.user.user_metadata?.name || 'Administrator',
            role: 'ADMIN',
            avatar: 'eagle',
            createdAt: session.user.created_at || new Date().toISOString()
          };
          setCurrentUser(adminUser);
          setAdminAccessDenied(false);
          savePersistedUserProfile(adminUser);
          setCurrentView('DASHBOARD');
          return;
        } else {
          setAdminAccessDenied(true);
          return;
        }
      }

      // Check active Supabase authenticated session
      if (session?.user) {
        try {
          const authRes = await cbeApi.getMe();
          if (authRes.user) {
            setCurrentUser(authRes.user);
            setIsGuestMode(false);
            try {
              sessionStorage.removeItem('jifuno_guest_mode');
            } catch {}
            if (authRes.studentProfile) {
              const hearts = getPersistedHearts(authRes.studentProfile.hearts ?? 5);
              const fullStudent = { ...authRes.studentProfile, hearts };
              setStudentProfile(fullStudent);
              setSelectedGradeId(fullStudent.gradeId);
              savePersistedUserProfile(authRes.user, fullStudent);
            } else {
              savePersistedUserProfile(authRes.user);
            }
            markOnboardingCompleted();
            applyPostAuthDestination(authRes.user);
            setCurrentView('DASHBOARD');
            return;
          }
        } catch (authErr) {
          console.warn('[initApp] Failed to load authenticated user profile:', authErr);
        }
      }

      // Check if user previously chosen Guest / Demo mode in this session (demo only)
      let guestApproved = false;
      try {
        guestApproved = DEMO_MODE_ENABLED && sessionStorage.getItem('jifuno_guest_mode') === 'true';
      } catch {}

      if (guestApproved) {
        const persisted = getPersistedUserProfile();
        const activeUser = persisted.user || DEFAULT_STUDENT_USER;
        const activeStudent = persisted.studentProfile || DEFAULT_STUDENT_PROFILE;
        setCurrentUser(activeUser);
        setIsGuestMode(true);
        if (activeStudent) {
          const hearts = getPersistedHearts(activeStudent.hearts ?? 5);
          const fullStudent = { ...activeStudent, hearts };
          setStudentProfile(fullStudent);
          setSelectedGradeId(fullStudent.gradeId);
        }
        setCurrentView('DASHBOARD');
        return;
      }

      // Public legal routes (/privacy, /terms, /delete-account) keep their clean URL without redirecting to /login
      const initialLegal = getInitialLegalDoc();
      if (initialLegal) {
        return;
      }

      const persisted = isReturningUser() ? getPersistedUserProfile() : { user: null, studentProfile: null };
      const decision = resolveUnauthenticatedRoute({
        pathname: typeof window !== 'undefined' ? window.location.pathname : '/',
        search: typeof window !== 'undefined' ? window.location.search : '',
        hash: typeof window !== 'undefined' ? window.location.hash : '',
        isReturningUser: isReturningUser(),
        hasPersistedProfile: Boolean(persisted.user),
        hasLegalDoc: false,
        pendingReturnTo: peekPendingReturnTo()
      });

      if (decision.sanitizedReturnTo) {
        savePendingReturnTo(decision.sanitizedReturnTo);
      }

      if (decision.view === 'DASHBOARD' && persisted.user) {
        setCurrentUser(persisted.user);
        if (persisted.studentProfile) {
          const hearts = getPersistedHearts(persisted.studentProfile.hearts ?? 5);
          const fullStudent = { ...persisted.studentProfile, hearts };
          setStudentProfile(fullStudent);
          setSelectedGradeId(fullStudent.gradeId);
        }
        applyPostAuthDestination(persisted.user);
        setCurrentView('DASHBOARD');
        return;
      }

      if (decision.view === 'LOGIN') {
        setCurrentUser(null);
        setStudentProfile(null);
        setIsGuestMode(false);
        if (decision.normalizeLoginUrl) {
          if (isVisitingLoginRoute() && typeof window !== 'undefined') {
            try {
              const nextUrl = decision.sanitizedReturnTo
                ? `/login?returnTo=${encodeURIComponent(decision.sanitizedReturnTo)}`
                : '/login';
              window.history.replaceState({}, '', nextUrl);
            } catch {
              // ignore history errors
            }
            setCurrentView('LOGIN');
          } else {
            redirectToLoginPreservingReturnTo(false);
          }
        } else {
          setCurrentView('LOGIN');
        }
        return;
      }

      // First-time visitor: Duolingo onboarding flow (Value first, commitment second, account last)
      setCurrentUser(null);
      setStudentProfile(null);
      setIsGuestMode(false);
      setCurrentView('ONBOARDING');
    } catch (err) {
      console.error('Failed to initialize Jifuno app:', err);
      setCurrentView('ONBOARDING');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    sound.playClick();
    resetGradeTheme();
    if (isSupabaseConfigured()) {
      try {
        await signOut();
      } catch (err) {
        console.warn('[Supabase SignOut Warning]:', err);
      }
    }
    try {
      sessionStorage.removeItem('jifuno_guest_mode');
    } catch {}
    cbeApi.clearParentSession();
    clearPersistedUserProfile();
    resetGradeTheme();
    setCurrentUser(null);
    setStudentProfile(null);
    setIsGuestMode(false);
    setCurrentView('LOGIN');
  };

  const handleAdminLogout = async () => {
    sound.playClick();
    resetGradeTheme();
    clearPasswordRecoveryFlow();
    if (isSupabaseConfigured()) {
      try {
        await signOut();
      } catch (err) {
        console.warn('[Admin SignOut Warning]:', err);
      }
    }
    cbeApi.clearParentSession();
    clearPersistedUserProfile();
    resetGradeTheme();
    setCurrentUser(null);
    setAdminAccessDenied(false);
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/admin/login');
    }
    setCurrentView('ADMIN_LOGIN');
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    sound.setMuted(next);
    if (!next) sound.playClick();
  };

  const handleGradeChange = (newGradeId: string) => {
    sound.playClick();
    setSelectedGradeId(newGradeId);
    if (studentProfile) {
      const updated = { ...studentProfile, gradeId: newGradeId };
      setStudentProfile(updated);
      if (currentUser) {
        savePersistedUserProfile(currentUser, updated);
      }
    }
  };

  const handleCompleteOnboarding = (user: User, profile: StudentProfile) => {
    setCurrentUser(user);
    setStudentProfile(profile);
    setSelectedGradeId(profile.gradeId);
    savePersistedUserProfile(user, profile);
    markOnboardingCompleted();
    applyPostAuthDestination(user);
    setCurrentView('DASHBOARD');
  };

  const handleMissionCompleted = (result?: any) => {
    if (studentProfile) {
      const missionId = result?.missionId || activeMissionId;
      const completedIds = studentProfile.completedMissionIds || [];
      const updatedMissions = missionId && !completedIds.includes(missionId)
        ? [...completedIds, missionId]
        : completedIds;

      const updatedStudent: StudentProfile = {
        ...studentProfile,
        xp: (studentProfile.xp || 0) + (result?.xpEarned || 25),
        coins: (studentProfile.coins || 0) + (result?.coinsEarned || 10),
        completedMissionIds: updatedMissions
      };

      setStudentProfile(updatedStudent);
      setRefreshControlsKey(prev => prev + 1);
      if (currentUser) {
        savePersistedUserProfile(currentUser, updatedStudent);
      }

      // Sync with API if possible
      cbeApi.getStudentStats(studentProfile.id).then(res => {
        if (res.student) {
          const hearts = getPersistedHearts(res.student.hearts ?? updatedStudent.hearts ?? 5);
          const syncedMissions = Array.from(new Set([...(res.student.completedMissionIds || []), ...updatedMissions]));
          const synced = { ...res.student, completedMissionIds: syncedMissions, hearts };
          setStudentProfile(synced);
          if (currentUser) {
            savePersistedUserProfile(currentUser, synced);
          }
        }
      }).catch(() => {});
    }
  };

  // 0. Public Legal Pages (/privacy, /terms) - readable without logging in
  if (isDevBuddiesRoute()) {
    return (
      <React.Suspense fallback={<HomeSkeleton />}>
        <DevBuddiesScreen />
      </React.Suspense>
    );
  }

  if (isDevThemesRoute()) {
    return (
      <React.Suspense fallback={<HomeSkeleton />}>
        <DevThemesScreen />
      </React.Suspense>
    );
  }

  if (isDevUiShowcaseRoute()) {
    return (
      <React.Suspense fallback={<HomeSkeleton />}>
        <UiComponentShowcase />
      </React.Suspense>
    );
  }

  if (legalDoc) {
    return (
      <LegalPage
        documentType={legalDoc}
        onNavigate={navigateToLegal}
      />
    );
  }

  // Dedicated Administrator Login Page (/admin/login and /admin/login?mode=reset-password)
  if (currentView === 'ADMIN_LOGIN') {
    return (
      <motion.div initial={pageTransitionVariants.initial(reducedMotion)} animate={pageTransitionVariants.animate(reducedMotion)} exit={pageTransitionVariants.exit(reducedMotion)} className="w-full flex-1 flex flex-col">
      <AdminLoginPage
        onLoginSuccess={(adminUser) => {
          setIsGuestMode(false);
          try {
            sessionStorage.removeItem('jifuno_guest_mode');
          } catch {}
          setCurrentUser(adminUser);
          setAdminAccessDenied(false);
          savePersistedUserProfile(adminUser);
          if (typeof window !== 'undefined') {
            const adminTarget = consumePendingReturnTo();
            window.history.pushState(
              {},
              '',
              adminTarget && adminTarget.toLowerCase().startsWith('/admin') ? adminTarget : '/admin'
            );
          }
          setCurrentView('DASHBOARD');
        }}
        onNavigateHome={() => {
          if (typeof window !== 'undefined') {
            window.history.pushState({}, '', '/');
          }
          setCurrentView('LOGIN');
        }}
      />
      </motion.div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-slate-100" aria-busy="true" aria-label="Loading Jifuno">
        <HomeSkeleton />
      </div>
    );
  }

  // Admin access denied screen for unauthorized visitors trying to access /admin
  if (adminAccessDenied) {
    return (
      <div className="w-full min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-rose-800/40 rounded-2xl p-6 text-center shadow-2xl">
          <div className="w-16 h-16 rounded-full bg-rose-950/60 border border-rose-800/60 text-rose-400 flex items-center justify-center mx-auto mb-4">
            <LockIcon size={32} color="#FB7185" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">You don't have access</h2>
          <p className="text-sm text-slate-400 mb-6">
            You do not have permissions to access the Jifuno Admin Control Panel. Only accounts with verified administrative privileges can view this area.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setAdminAccessDenied(false);
                if (typeof window !== 'undefined') {
                  window.history.pushState({}, '', '/admin/login');
                }
                setCurrentView('ADMIN_LOGIN');
              }}
              className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold rounded-xl text-sm transition-all cursor-pointer"
            >
              Admin Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAdminAccessDenied(false);
                setCurrentView('ONBOARDING');
                try {
                  window.history.pushState({}, '', '/');
                } catch {}
              }}
              className="w-full sm:w-auto px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-sm transition-all cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 1. Full-screen Duolingo onboarding flow for new visitors or midway resumers
  if (currentView === 'ONBOARDING') {
    return (
      <motion.div initial={pageTransitionVariants.initial(reducedMotion)} animate={pageTransitionVariants.animate(reducedMotion)} exit={pageTransitionVariants.exit(reducedMotion)} className="min-h-screen bg-slate-950 flex flex-col">
        {/* Top Fast Portal Access Bar */}
        <div className="bg-slate-900 border-b border-emerald-950 px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs z-20">
          <div className="flex items-center gap-2">
            <span className="font-black text-white tracking-tight">🇰🇪 Jifuno</span>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-1.5 py-0.5 rounded">CBC</span>
          </div>
          {DEMO_MODE_ENABLED && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setCurrentUser(DEFAULT_PARENT_USER);
                  setCurrentView('DASHBOARD');
                }}
                className="px-2.5 py-1 bg-emerald-950 border border-emerald-600 rounded-xl text-emerald-200 font-bold hover:bg-emerald-900 cursor-pointer transition-all"
              >
                <ParentFamilyIcon size={14} className="mr-1.5 inline text-emerald-300" /> Parent Dashboard
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setCurrentUser(DEFAULT_ADMIN_USER);
                  setCurrentView('DASHBOARD');
                }}
                className="px-2.5 py-1 bg-amber-950 border border-amber-600 rounded-xl text-amber-200 font-bold hover:bg-amber-900 cursor-pointer transition-all"
              >
                <LockIcon size={14} className="mr-1.5 inline text-amber-300" /> Admin Dashboard
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  resetOnboarding();
                  clearPersistedUserProfile();
                  try {
                    sessionStorage.removeItem('jifuno_guest_mode');
                  } catch {}
                  setCurrentUser(null);
                  setStudentProfile(null);
                  setSelectedGradeId('grade-3');
                  applyGradeTheme('grade-3');
                  setCurrentView('ONBOARDING');
                }}
                className="px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-xl text-slate-300 font-bold hover:bg-slate-700 cursor-pointer transition-all"
              >
                New Learner Onboarding
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setCurrentUser(DEFAULT_STUDENT_USER);
                  setStudentProfile(DEFAULT_STUDENT_PROFILE);
                  setCurrentView('DASHBOARD');
                }}
                className="px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-xl text-slate-300 font-bold hover:bg-slate-700 cursor-pointer transition-all"
              >
                <SparklesIcon size={14} className="mr-1.5 inline text-slate-300" /> Learner Demo
              </button>
            </div>
          )}
        </div>

        <div className="flex-1">
          <OnboardingFlow
            onCompleteOnboarding={handleCompleteOnboarding}
            onOpenLogin={openLoginFromApp}
            onGradeChange={(gradeId) => setSelectedGradeId(gradeId)}
            language={uiLanguage}
            onNavigateLegal={(doc) => navigateToLegal(doc)}
          />
        </div>
      </motion.div>
    );
  }

  // 2. Full-screen login page
  if (currentView === 'LOGIN') {
    return (
      <motion.div initial={pageTransitionVariants.initial(reducedMotion)} animate={pageTransitionVariants.animate(reducedMotion)} exit={pageTransitionVariants.exit(reducedMotion)} className="min-h-screen bg-slate-950 flex flex-col">
        {/* Top Fast Portal Access Bar */}
        <div className="bg-slate-900 border-b border-emerald-950 px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs z-20">
          <div className="flex items-center gap-2">
            <span className="font-black text-white tracking-tight">🇰🇪 Jifuno</span>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-1.5 py-0.5 rounded">CBC</span>
          </div>
          {DEMO_MODE_ENABLED && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setCurrentUser(DEFAULT_PARENT_USER);
                  setCurrentView('DASHBOARD');
                }}
                className="px-2.5 py-1 bg-emerald-950 border border-emerald-600 rounded-xl text-emerald-200 font-bold hover:bg-emerald-900 cursor-pointer transition-all"
              >
                <ParentFamilyIcon size={14} className="mr-1.5 inline text-emerald-300" /> Parent Dashboard
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setCurrentUser(DEFAULT_ADMIN_USER);
                  setCurrentView('DASHBOARD');
                }}
                className="px-2.5 py-1 bg-amber-950 border border-amber-600 rounded-xl text-amber-200 font-bold hover:bg-amber-900 cursor-pointer transition-all"
              >
                <LockIcon size={14} className="mr-1.5 inline text-amber-300" /> Admin Dashboard
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  resetOnboarding();
                  clearPersistedUserProfile();
                  try {
                    sessionStorage.removeItem('jifuno_guest_mode');
                  } catch {}
                  setCurrentUser(null);
                  setStudentProfile(null);
                  setSelectedGradeId('grade-3');
                  applyGradeTheme('grade-3');
                  setCurrentView('ONBOARDING');
                }}
                className="px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-xl text-slate-300 font-bold hover:bg-slate-700 cursor-pointer transition-all"
              >
                New Learner Onboarding
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setCurrentUser(DEFAULT_STUDENT_USER);
                  setStudentProfile(DEFAULT_STUDENT_PROFILE);
                  setCurrentView('DASHBOARD');
                }}
                className="px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-xl text-slate-300 font-bold hover:bg-slate-700 cursor-pointer transition-all"
              >
                <SparklesIcon size={14} className="mr-1.5 inline text-slate-300" /> Learner Demo
              </button>
            </div>
          )}
        </div>

        <div className="flex-1">
          <LoginPage
            currentUser={currentUser}
            grades={grades}
            onLoginSuccess={(user, loginProfile) => {
              setIsGuestMode(false);
              try {
                sessionStorage.removeItem('jifuno_guest_mode');
              } catch {}
              setCurrentUser(user);
              markOnboardingCompleted();
              if (loginProfile) {
                // Parent PIN login already returned the profile; no extra authenticated call needed
                setStudentProfile(loginProfile);
                setSelectedGradeId(loginProfile.gradeId);
                savePersistedUserProfile(user, loginProfile);
              } else if (user.studentProfileId) {
                cbeApi.getStudentStats(user.studentProfileId).then(res => {
                  if (res.student) {
                    setStudentProfile(res.student);
                    setSelectedGradeId(res.student.gradeId);
                    savePersistedUserProfile(user, res.student);
                  }
                }).catch(() => {});
              }
              applyPostAuthDestination(user);
              setCurrentView('DASHBOARD');
            }}
            onCancel={() => {
              if (DEMO_MODE_ENABLED) {
                setIsGuestMode(true);
                try {
                  sessionStorage.setItem('jifuno_guest_mode', 'true');
                } catch {}
                const persisted = getPersistedUserProfile();
                const demoUser = persisted.user || DEFAULT_STUDENT_USER;
                const demoProfile = persisted.studentProfile || DEFAULT_STUDENT_PROFILE;
                setCurrentUser(demoUser);
                setStudentProfile(demoProfile);
                setSelectedGradeId(demoProfile.gradeId);
                setCurrentView('DASHBOARD');
              } else {
                if (typeof window !== 'undefined' && isVisitingLoginRoute()) {
                  try {
                    window.history.pushState({}, '', '/');
                  } catch {
                    // ignore history errors
                  }
                }
                setCurrentView('ONBOARDING');
              }
            }}
            onNavigateLegal={(doc) => navigateToLegal(doc)}
          />
        </div>
      </motion.div>
    );
  }

  const currentGrade = grades.find(g => g.id === selectedGradeId) || grades[0] || grades[1];
  const isAdminOnNonAdminRoute =
    currentUser?.role === 'ADMIN' &&
    !shouldRenderAdminDashboard(
      currentUser.role,
      typeof window !== 'undefined' ? window.location.pathname : '/',
      typeof window !== 'undefined' ? window.location.hash : ''
    );

  // 3. Dedicated Learner View: Full-Screen Pure Game HUD + Path / Practice / Shop / Profile (Zero header duplication)
  // Also rendered when a signed-in ADMIN visits `/` (non-/admin) so `jifuno.com` shows the learner experience.
  if ((currentUser?.role === 'STUDENT' && studentProfile) || isAdminOnNonAdminRoute) {
    const activeLearnerProfile: StudentProfile =
      studentProfile || {
        id: `guest-${currentUser?.id || 'admin-preview'}`,
        userId: currentUser?.id || 'admin-preview',
        fullName: currentUser?.name || 'Learner',
        gradeId: selectedGradeId || 'grade-1',
        schoolName: 'Jifuno Academy',
        county: 'Nairobi',
        avatar: currentUser?.avatar || 'lion',
        level: 1,
        xp: 0,
        coins: 10,
        hearts: 5,
        maxHearts: 5,
        streakDays: 1,
        lastActiveDate: new Date().toISOString().slice(0, 10),
        streakFrozen: false,
        unlockedWorldIds: [],
        completedMissionIds: [],
        badges: [],
        equippedTitle: 'Explorer'
      };
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary selection:text-white" data-route-tick={routeTick}>
        {isAdminOnNonAdminRoute && (
          <div className="bg-[#14532D] text-[#FFFDF2] px-3 sm:px-6 py-1.5 flex items-center justify-between text-xs font-bold z-50">
            <span>Signed in as Admin · Previewing Learner App (/)</span>
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.history.pushState({}, '', '/admin');
                }
                setRouteTick(t => t + 1);
              }}
              className="px-3 py-1 rounded-lg bg-[#FACC15] text-[#14532D] font-black cursor-pointer hover:brightness-95"
            >
              Open Admin Panel →
            </button>
          </div>
        )}
        <StudentDashboard
          student={activeLearnerProfile}
          currentUser={currentUser}
          grades={grades}
          onStartMission={(mId) => {
            setActiveMissionId(mId);
          }}
          onStudentUpdated={(st) => {
            setStudentProfile(st);
            if (currentUser) {
              savePersistedUserProfile(currentUser, st);
            }
          }}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onGradeChange={handleGradeChange}
          onLogout={handleLogout}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          onOpenTutor={() => setIsGlobalTutorOpen(true)}
          language={uiLanguage}
          onToggleLanguage={handleToggleLanguage}
          onNavigateLegal={(doc) => navigateToLegal(doc)}
          isGuestMode={isGuestMode}
          onOpenLogin={() => setCurrentView('LOGIN')}
          refreshControlsKey={refreshControlsKey}
        />

        {/* Duolingo Gamified CBE Lesson Modal */}
        <React.Suspense fallback={<QuizSkeleton />}>
          {activeMissionId && studentProfile && (
            <DuolingoLessonModal
              isOpen={Boolean(activeMissionId)}
              missionId={activeMissionId}
              gradeId={studentProfile.gradeId}
              studentId={studentProfile.id}
              studentName={studentProfile.fullName}
              initialHearts={studentProfile.hearts ?? 5}
              onHeartsChange={(newHearts) => {
                setStudentProfile(prev => prev ? { ...prev, hearts: newHearts } : null);
              }}
              onClose={() => setActiveMissionId(null)}
              onMissionCompleted={handleMissionCompleted}
              language={uiLanguage}
            />
          )}
        </React.Suspense>

        {/* Auth / Role Switcher Modal */}
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          currentUser={currentUser}
          grades={grades}
          onAuthSuccess={(user) => {
            setCurrentUser(user);
            markOnboardingCompleted();
            initApp();
          }}
          onOpenLoginPage={() => {
            setIsAuthModalOpen(false);
            setCurrentView('LOGIN');
          }}
          onLogout={handleLogout}
          onNavigateLegal={(doc) => {
            setIsAuthModalOpen(false);
            navigateToLegal(doc);
          }}
        />

        {/* Global Socratic AI Tutor Modal */}
        <AITutorModal
          isOpen={isGlobalTutorOpen}
          onClose={() => setIsGlobalTutorOpen(false)}
          studentName={studentProfile?.fullName || 'Learner'}
          gradeName={currentGrade?.name}
        />

        {/* Dev-Only Character Gallery Modal (?dev=characters) */}
        {isCharacterGalleryOpen && (
          <React.Suspense fallback={null}>
            <CharacterGalleryModal
              onClose={() => {
                setIsCharacterGalleryOpen(false);
                try {
                  const params = new URLSearchParams(window.location.search);
                  params.delete('dev');
                  const q = params.toString();
                  const cleanHash = window.location.hash.includes('dev=characters') ? '' : window.location.hash;
                  window.history.replaceState({}, '', window.location.pathname + (q ? `?${q}` : '') + cleanHash);
                } catch {}
              }}
            />
          </React.Suspense>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app-bg text-app-text flex flex-col font-sans selection:bg-app-primary selection:text-white">
      {/* Top Main Navigation Bar */}
      <header className="sticky top-0 z-40 bg-app-card border-b border-app-line px-3 sm:px-4 md:px-8 py-2.5 sm:py-3.5 flex flex-wrap items-center justify-between gap-2 sm:gap-4 max-w-full overflow-x-hidden">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-app-primary flex items-center justify-center text-2xl shadow-lg text-white">
            🇰🇪
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base md:text-lg font-black tracking-tight text-app-text">
                Jifuno
              </h1>
              <span className="text-[10px] bg-app-primary/10 text-app-primary font-bold px-2 py-0.5 rounded-full border border-app-line">
                CBC
              </span>
            </div>
            <p className="text-[10px] text-app-primary font-medium hidden sm:block">
              Learn. Play. Grow.
            </p>
          </div>
        </div>

        {/* Center: Grade Selector (ONLY shown for adults managing multiple grades) */}
        {currentUser?.role !== 'STUDENT' && (
          <div className="hidden md:flex items-center gap-1.5 bg-app-surface border border-app-line p-1 rounded-2xl">
            {grades.map(g => (
              <button
                key={g.id}
                type="button"
                onClick={() => handleGradeChange(g.id)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  g.id === selectedGradeId
                    ? 'bg-app-primary text-white shadow-sm'
                    : 'text-app-text-muted hover:text-app-text hover:bg-app-surface'
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        )}

        {/* Right Controls */}
        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2.5 min-w-0 max-w-full">
          {/* Sound Toggle */}
          <button
            type="button"
            onClick={handleToggleMute}
            className="w-9 h-9 rounded-xl bg-app-surface border border-app-line hover:border-app-primary text-app-text flex items-center justify-center text-sm cursor-pointer"
            title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
          >
            {isMuted ? <SpeakerMuteIcon size={16} className="inline" /> : <SpeakerIcon size={16} className="inline" />}
          </button>

          {/* Socratic Tutor Floating Companion Trigger */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setIsGlobalTutorOpen(true);
            }}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-app-surface border border-app-line hover:border-app-primary text-app-text font-bold text-xs cursor-pointer"
          >
            <span>🦉</span>
            <span>Rafiki AI</span>
          </button>

          {/* Role Access: Learner views show Log In if in guest mode, or Exit if authenticated */}
          {currentUser?.role === 'STUDENT' ? (
            <div className="flex items-center gap-2">
              {isGuestMode ? (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setCurrentView('LOGIN');
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-app-primary hover:opacity-90 text-white font-black text-xs cursor-pointer shadow-md transition-all"
                  title="Log In / Sign Up to save progress"
                >
                  <LockIcon size={16} className="inline" />
                  <span>Log In</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-app-surface border border-app-line hover:border-error-soft text-error-soft-text font-bold text-xs cursor-pointer shadow-sm transition-all"
                  title="Sign Out / Ondoka"
                >
                  <CloseIcon size={16} className="inline" />
                  <span className="hidden sm:inline">Exit</span>
                </button>
              )}

              {DEMO_MODE_ENABLED && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setCurrentUser(DEFAULT_PARENT_USER);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-app-surface border border-app-line hover:border-app-primary text-app-text font-bold text-xs cursor-pointer shadow-sm transition-all"
                  title="Open Parent Dashboard"
                >
                  <ParentFamilyIcon size={16} className="inline" />
                  <span className="hidden sm:inline">Parent Dashboard</span>
                </button>
              )}

              {DEMO_MODE_ENABLED && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setCurrentUser(DEFAULT_ADMIN_USER);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-app-surface border border-app-line hover:border-app-primary text-app-text font-bold text-xs cursor-pointer shadow-sm transition-all"
                  title="Open Admin Dashboard"
                >
                  <LockIcon size={16} className="inline" />
                  <span className="hidden sm:inline">Admin Dashboard</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 min-w-0 max-w-full">
              {/* Quick Persona Switcher in Header (Demo Only) */}
              {DEMO_MODE_ENABLED && (
                <div className="flex flex-wrap items-center gap-1 bg-app-surface border border-app-line p-1 rounded-2xl text-[11px] sm:text-xs max-w-full">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setCurrentUser(DEFAULT_PARENT_USER);
                    }}
                    className={`px-2 sm:px-2.5 py-1 rounded-xl font-bold transition-all cursor-pointer ${
                      currentUser?.role === 'PARENT' ? 'bg-app-primary text-white font-black' : 'text-app-text-muted hover:text-app-text'
                    }`}
                  >
                    <ParentFamilyIcon size={14} className="mr-1 inline text-emerald-400" /> Parent
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setCurrentUser(DEFAULT_ADMIN_USER);
                    }}
                    className={`px-2 sm:px-2.5 py-1 rounded-xl font-bold transition-all cursor-pointer ${
                      currentUser?.role === 'ADMIN' ? 'bg-app-primary text-white font-black' : 'text-app-text-muted hover:text-app-text'
                    }`}
                  >
                    <LockIcon size={14} className="mr-1 inline text-amber-400" /> Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setCurrentUser(DEFAULT_STUDENT_USER);
                      if (!studentProfile) setStudentProfile(DEFAULT_STUDENT_PROFILE);
                    }}
                    className="px-2 sm:px-2.5 py-1 rounded-xl font-bold text-app-text-muted hover:text-app-text transition-all cursor-pointer"
                  >
                    <SparklesIcon size={14} className="mr-1 inline text-slate-300" /> Learner
                  </button>
                </div>
              )}

              {/* Log Out / Exit Button */}
              {currentUser?.role === 'ADMIN' && (
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      window.history.pushState({}, '', '/');
                    }
                    setRouteTick(t => t + 1);
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-app-surface border border-app-line hover:border-app-primary text-app-text font-bold text-xs cursor-pointer shadow-sm transition-all"
                  title="View Learner App at /"
                >
                  <span>Learner App</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-app-surface border border-app-line hover:border-error-soft text-error-soft-text font-bold text-xs cursor-pointer shadow-sm transition-all"
                title="Sign Out to Login Screen"
              >
                <CloseIcon size={16} className="inline" />
                <span className="hidden sm:inline">Exit</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main View Router based on active adult role */}
      <main className="flex-1 px-4 md:px-8 py-6 max-w-7xl mx-auto w-full">
        <React.Suspense
          fallback={
            currentUser?.role === 'PARENT' ? (
              <ParentDashboardSkeleton />
            ) : currentUser?.role === 'ADMIN' ? (
              <AdminDashboardSkeleton />
            ) : (
              <HomeSkeleton />
            )
          }
        >
          {currentUser?.role === 'PARENT' ? (
            <ParentDashboard />
          ) : currentUser?.role === 'TEACHER' ? (
            <TeacherDashboard />
          ) : currentUser?.role === 'ADMIN' ? (
            <AdminDashboard currentUser={currentUser} onSignOut={handleAdminLogout} />
          ) : (
            <div className="text-center py-20">
              <p className="text-gray-400 text-sm">Please log in or select a demo account.</p>
            </div>
          )}
        </React.Suspense>
      </main>

      {/* Bottom Footer */}
      <footer className="border-t border-emerald-950 bg-slate-950/80 px-4 py-4 text-center text-xs text-gray-500 space-y-2">
        <p>
          🇰🇪 <strong className="text-gray-400">Jifuno</strong> • Learn. Play. Grow. • Designed for Kenyan Competency-Based Education (CBE / CBC).
        </p>
        <p className="text-[11px] text-gray-600">
          Curriculum-aligned practice for Mathematics, Science & Tech, Kiswahili, and English. Content is strictly designed for educational practice and child safety.
        </p>
        <div className="flex items-center justify-center gap-4 text-[11px] pt-1">
          <button
            type="button"
            onClick={() => navigateToLegal('privacy')}
            className="text-gray-400 hover:text-emerald-400 transition-colors underline cursor-pointer"
          >
            Privacy Policy
          </button>
          <span className="text-gray-700">•</span>
          <button
            type="button"
            onClick={() => navigateToLegal('terms')}
            className="text-gray-400 hover:text-emerald-400 transition-colors underline cursor-pointer"
          >
            Terms of Service
          </button>
        </div>
      </footer>

      {/* Duolingo Gamified CBE Lesson Modal */}
      <React.Suspense fallback={<QuizSkeleton />}>
        {activeMissionId && studentProfile && (
          <DuolingoLessonModal
            isOpen={Boolean(activeMissionId)}
            missionId={activeMissionId}
            gradeId={studentProfile.gradeId}
            studentId={studentProfile.id}
            studentName={studentProfile.fullName}
            initialHearts={studentProfile.hearts ?? 5}
            onHeartsChange={(newHearts) => {
              setStudentProfile(prev => prev ? { ...prev, hearts: newHearts } : null);
            }}
            onClose={() => setActiveMissionId(null)}
            onMissionCompleted={handleMissionCompleted}
            language={uiLanguage}
          />
        )}
      </React.Suspense>

      {/* Auth / Role Switcher Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={currentUser}
        grades={grades}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
          markOnboardingCompleted();
          initApp();
        }}
        onOpenLoginPage={() => {
          setIsAuthModalOpen(false);
          setCurrentView('LOGIN');
        }}
        onLogout={handleLogout}
        onNavigateLegal={(doc) => {
          setIsAuthModalOpen(false);
          navigateToLegal(doc);
        }}
      />

      {/* Global Socratic AI Tutor Modal */}
      <AITutorModal
        isOpen={isGlobalTutorOpen}
        onClose={() => setIsGlobalTutorOpen(false)}
        studentName={studentProfile?.fullName || 'Learner'}
        gradeName={currentGrade?.name}
      />

      {/* Dev-Only Character Gallery Modal (?dev=characters) */}
      {isCharacterGalleryOpen && (
        <React.Suspense fallback={null}>
          <CharacterGalleryModal
            onClose={() => {
              setIsCharacterGalleryOpen(false);
              try {
                const params = new URLSearchParams(window.location.search);
                params.delete('dev');
                const q = params.toString();
                const cleanHash = window.location.hash.includes('dev=characters') ? '' : window.location.hash;
                window.history.replaceState({}, '', window.location.pathname + (q ? `?${q}` : '') + cleanHash);
              } catch {}
            }}
          />
        </React.Suspense>
      )}
      {/* Friendly Offline Status Banner (Prompt 23) */}
      <OfflineBanner language={uiLanguage} />
    </div>
  );
}
export default App;
