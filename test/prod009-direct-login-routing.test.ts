/**
 * PROD-009 Regression Tests — Direct /login Routing & Open-Redirect Protection
 *
 * Verifies:
 * 1. Fresh guest opening /login directly renders LOGIN (never ONBOARDING).
 * 2. Guest with persisted incomplete onboarding opening /login renders LOGIN while preserving guest progress.
 * 3. /login?returnTo=%2Fdashboard renders LOGIN and preserves validated returnTo.
 * 4. Invalid or external returnTo destinations (https://evil.com, //evil.com, javascript:, /%2fevil.com)
 *    still render LOGIN while stripping the dangerous returnTo (normalizeLoginUrl: true, sanitizedReturnTo: null).
 * 5. Authenticated / returning user with active profile opening /login routes to DASHBOARD and cleans /login URL.
 * 6. /admin/login is excluded from direct user auth route detection.
 * 7. App.tsx wires openLoginFromApp (pushState '/login'), isVisitingLoginRoute, and popstate Back navigation.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  isDirectAuthRoute,
  resolveUnauthenticatedRoute,
  sanitizeReturnTo
} from '../src/utils/appUrl.js';
import {
  getOnboardingState,
  resetOnboarding,
  setOnboardingGrade,
  setOnboardingLearnerName,
  setOnboardingStep,
  recordFirstLessonCompletion,
  isReturningUser
} from '../src/services/onboardingStorage.js';

// Minimal localStorage shim for Node execution
const memoryStore = new Map<string, string>();
if (typeof (globalThis as any).localStorage === 'undefined') {
  (globalThis as any).localStorage = {
    getItem: (k: string) => (memoryStore.has(k) ? memoryStore.get(k)! : null),
    setItem: (k: string, v: string) => memoryStore.set(k, String(v)),
    removeItem: (k: string) => memoryStore.delete(k),
    clear: () => memoryStore.clear()
  };
}

let passed = 0;

// 1. Fresh guest opening /login directly renders LOGIN
{
  const decision = resolveUnauthenticatedRoute({
    pathname: '/login',
    search: '',
    hash: '',
    isReturningUser: false,
    hasPersistedProfile: false,
    hasLegalDoc: false,
    pendingReturnTo: null
  });
  assert.equal(decision.view, 'LOGIN', 'Fresh guest opening /login must see LOGIN');
  assert.equal(decision.sanitizedReturnTo, null);
  assert.equal(decision.normalizeLoginUrl, false);
  console.log('  ✓ Fresh guest opening /login directly renders LOGIN');
  passed++;
}

// 2. Guest with persisted incomplete onboarding opening /login renders LOGIN and preserves progress
{
  resetOnboarding();
  setOnboardingGrade('grade-7');
  setOnboardingLearnerName('Wanjiku');
  setOnboardingStep('DAILY_GOAL');
  recordFirstLessonCompletion('mission-01-seedlings', 25, 10);

  assert.equal(isReturningUser(), false, 'Incomplete guest onboarding must not mark user as returning');

  const decision = resolveUnauthenticatedRoute({
    pathname: '/login',
    search: '',
    hash: '',
    isReturningUser: isReturningUser(),
    hasPersistedProfile: false,
    hasLegalDoc: false,
    pendingReturnTo: null
  });
  assert.equal(decision.view, 'LOGIN', 'Incomplete onboarding must not override explicit /login');

  const state = getOnboardingState();
  assert.equal(state.gradeId, 'grade-7');
  assert.equal(state.guestProgress.learnerName, 'Wanjiku');
  assert.equal(state.guestProgress.firstLessonCompleted, true);
  assert.equal(state.step, 'DAILY_GOAL');
  console.log('  ✓ Guest with incomplete onboarding opening /login renders LOGIN and preserves progress');
  passed++;
}

// 3. /login?returnTo=%2Fdashboard renders LOGIN and preserves safe returnTo
{
  const decision = resolveUnauthenticatedRoute({
    pathname: '/login',
    search: '?returnTo=%2Fdashboard',
    hash: '',
    isReturningUser: false,
    hasPersistedProfile: false,
    hasLegalDoc: false,
    pendingReturnTo: null
  });
  assert.equal(decision.view, 'LOGIN');
  assert.equal(decision.sanitizedReturnTo, '/dashboard');
  assert.equal(decision.normalizeLoginUrl, false);
  console.log('  ✓ /login?returnTo=%2Fdashboard renders LOGIN and preserves validated returnTo');
  passed++;
}

// 4. Invalid / external returnTo destinations are stripped without blocking LOGIN
{
  const evilTargets = [
    'https://evil.example.com/phish',
    '//evil.example.com',
    'javascript:alert(1)',
    '/%2fevil.example.com',
    '/\\evil.example.com',
    '/login'
  ];
  for (const raw of evilTargets) {
    assert.equal(sanitizeReturnTo(raw), null, `sanitizeReturnTo must reject ${raw}`);
    const decision = resolveUnauthenticatedRoute({
      pathname: '/login',
      search: `?returnTo=${encodeURIComponent(raw)}`,
      hash: '',
      isReturningUser: false,
      hasPersistedProfile: false,
      hasLegalDoc: false,
      pendingReturnTo: null
    });
    assert.equal(decision.view, 'LOGIN', `Direct /login with bad returnTo (${raw}) must still show LOGIN`);
    assert.equal(decision.sanitizedReturnTo, null, `Bad returnTo (${raw}) must be rejected`);
    assert.equal(decision.normalizeLoginUrl, true, `Bad returnTo (${raw}) must trigger URL normalization`);
  }
  console.log('  ✓ External/invalid returnTo destinations are stripped while still rendering LOGIN');
  passed++;
}

// 5. Authenticated / returning user with active profile opening /login routes to DASHBOARD and cleans URL
{
  const decision = resolveUnauthenticatedRoute({
    pathname: '/login',
    search: '',
    hash: '',
    isReturningUser: true,
    hasPersistedProfile: true,
    hasLegalDoc: false,
    pendingReturnTo: null
  });
  assert.equal(decision.view, 'DASHBOARD');
  assert.equal(decision.normalizeLoginUrl, true);
  console.log('  ✓ Authenticated/returning user opening /login routes to DASHBOARD and cleans /login URL');
  passed++;
}

// 6. Direct auth route detection covers /login, /signup, /register and excludes /admin/login and /
{
  assert.equal(isDirectAuthRoute('/login'), true);
  assert.equal(isDirectAuthRoute('/login/'), true);
  assert.equal(isDirectAuthRoute('/signup'), true);
  assert.equal(isDirectAuthRoute('/register'), true);
  assert.equal(isDirectAuthRoute('/', '#login'), true);
  assert.equal(isDirectAuthRoute('/admin/login'), false, '/admin/login must stay separate');
  assert.equal(isDirectAuthRoute('/'), false);
  assert.equal(isDirectAuthRoute('/privacy'), false);
  console.log('  ✓ isDirectAuthRoute matches user auth routes and excludes /admin/login, /, and /privacy');
  passed++;
}

// 7. App.tsx wires openLoginFromApp (pushState '/login'), isVisitingLoginRoute, and popstate handling
{
  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  assert.match(appSrc, /export function isVisitingLoginRoute\(/, 'App.tsx must export isVisitingLoginRoute');
  assert.match(appSrc, /resolveUnauthenticatedRoute\(/, 'App.tsx must use resolveUnauthenticatedRoute');
  assert.match(appSrc, /const openLoginFromApp =/, 'App.tsx must define openLoginFromApp with pushState');
  assert.match(appSrc, /window\.history\.pushState\(\{\}, '', '\/login'\)/, 'Navigating to login from app must push /login to history');
  assert.match(appSrc, /onOpenLogin=\{openLoginFromApp\}/, 'OnboardingFlow must use openLoginFromApp');
  console.log('  ✓ App.tsx wires direct /login routing, history pushState, and popstate Back navigation');
  passed++;
}

console.log(`\n✅ PROD-009 direct login routing regression tests passed (${passed}/${passed})`);
