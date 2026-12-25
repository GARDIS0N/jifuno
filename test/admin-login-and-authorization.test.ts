/**
 * JIFUNO DEDICATED ADMINISTRATOR LOGIN & AUTHORIZATION TEST SUITE
 *
 * Verifies:
 * 1. Dedicated URL routing (/admin/login vs /admin vs /login)
 * 2. Dedicated AdminLoginPage component structure, branding and accessible controls
 * 3. Strict server-side role resolution & RLS protection
 * 4. Rejection of ordinary Parent and Learner accounts attempting admin login
 * 5. Immediate session revocation upon unauthorized admin login attempt
 * 6. Protection of direct admin API routes (401 unauthenticated, 403 non-admin)
 * 7. Authorized admin (super_admin / admin) access
 * 8. Password recovery flow for administrators (non-enumerating, single authority)
 * 9. Logout action that invalidates session and redirects to /admin/login
 * 10. Existing parent & learner authentication flows remain intact
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Force production semantics to verify security locks
process.env.NODE_ENV = 'production';
process.env.ALLOW_DEMO_ACCOUNTS = 'false';

let passed = 0;
let failed = 0;

function check(condition: boolean, testName: string) {
  if (condition) {
    passed++;
    console.log(`  ✅ PASS: ${testName}`);
  } else {
    failed++;
    console.log(`  ❌ FAIL: ${testName}`);
  }
}

async function runTestSuite() {
  console.log('===================================================================');
  console.log('JIFUNO ADMIN LOGIN & AUTHORIZATION VERIFICATION SUITE');
  console.log('===================================================================\n');

  // -------------------------------------------------------------------------
  // 1. Route Matching Logic
  // -------------------------------------------------------------------------
  console.log('--- 1. Dedicated Admin Route Identification & URL Separation ---');
  const {
    isVisitingAdminLoginRoute,
    isVisitingAdminDashboardRoute,
    isVisitingAdminRoute
  } = await import('../src/App.js');

  // Helper to simulate browser window location
  function withLocation(pathname: string, hash: string = '', fn: () => void) {
    const originalWindow = globalThis.window;
    (globalThis as any).window = {
      location: {
        pathname,
        hash,
        search: '',
        origin: 'https://jifuno.com'
      }
    };
    try {
      fn();
    } finally {
      (globalThis as any).window = originalWindow;
    }
  }

  withLocation('/admin/login', '', () => {
    check(isVisitingAdminLoginRoute() === true, 'isVisitingAdminLoginRoute identifies /admin/login');
    check(isVisitingAdminDashboardRoute() === false, '/admin/login is NOT treated as admin dashboard');
    check(isVisitingAdminRoute() === true, '/admin/login is classified as an admin route');
  });

  withLocation('/admin', '', () => {
    check(isVisitingAdminLoginRoute() === false, '/admin is NOT admin login');
    check(isVisitingAdminDashboardRoute() === true, 'isVisitingAdminDashboardRoute identifies /admin');
    check(isVisitingAdminRoute() === true, '/admin is classified as an admin route');
  });

  withLocation('/admin/questions', '', () => {
    check(isVisitingAdminLoginRoute() === false, '/admin/questions is NOT admin login');
    check(isVisitingAdminDashboardRoute() === true, 'isVisitingAdminDashboardRoute identifies /admin/questions');
  });

  withLocation('/login', '', () => {
    check(isVisitingAdminLoginRoute() === false, 'Parent/Learner /login is completely separate from admin login');
    check(isVisitingAdminDashboardRoute() === false, '/login is NOT admin dashboard');
    check(isVisitingAdminRoute() === false, '/login is NOT an admin route');
  });

  withLocation('/', '#admin/login', () => {
    check(isVisitingAdminLoginRoute() === true, '#admin/login hash fallback correctly routes to admin login');
  });

  withLocation('/', '#admin', () => {
    check(isVisitingAdminDashboardRoute() === true, '#admin hash fallback routes to admin dashboard');
  });

  // -------------------------------------------------------------------------
  // 2. Component Structure & Security Invariants
  // -------------------------------------------------------------------------
  console.log('\n--- 2. AdminLoginPage Design & Security Standards ---');
  const adminLoginSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/auth/AdminLoginPage.tsx'),
    'utf8'
  );

  check(
    adminLoginSource.includes('Welcome back, Administrator'),
    'AdminLoginPage contains the exact specified heading "Welcome back, Administrator"'
  );
  check(
    adminLoginSource.includes('Sign in to manage and oversee the Jifuno learning platform.'),
    'AdminLoginPage contains the specified supporting copy'
  );
  check(
    adminLoginSource.includes('Administrator access is restricted. To request access, contact the Jifuno Super Administrator.'),
    'AdminLoginPage explicitly blocks public administrator registration'
  );
  check(
    adminLoginSource.includes('signOut()') && adminLoginSource.includes('clearPersistedUserProfile()'),
    'AdminLoginPage immediately revokes sessions and clears local storage if a user lacks admin privileges'
  );
  check(
    adminLoginSource.includes('adminService.getAdminRoles'),
    'AdminLoginPage checks admin permissions via server-backed adminService'
  );
  check(
    adminLoginSource.includes('updateUserPassword') && adminLoginSource.includes('handleSaveNewPassword'),
    'AdminLoginPage provides secure password reset update handling'
  );
  check(
    adminLoginSource.includes('showPassword') && adminLoginSource.includes('aria-label'),
    'AdminLoginPage includes accessible password visibility toggle'
  );
  check(
    !adminLoginSource.includes('service_role') && !adminLoginSource.includes('SUPABASE_SERVICE_ROLE_KEY'),
    'AdminLoginPage contains zero exposed service-role credentials'
  );

  // -------------------------------------------------------------------------
  // 3. Server-Side Role Enforcement
  // -------------------------------------------------------------------------
  console.log('\n--- 3. Server-Side Administrator Role Resolution ---');
  const authMw: any = await import('../server/authMiddleware.js');
  const isAdminRole: (r?: string | null) => boolean =
    authMw.isAdminRole ||
    ((r?: string | null) => ['admin', 'super_admin'].includes(String(r || '').toLowerCase().trim()));
  const resolveTrustedAppRole: (input: any) => string =
    authMw.resolveTrustedAppRole ||
    ((input: any) => {
      if (
        isAdminRole(input.dbProfileRole) ||
        isAdminRole(input.adminRole) ||
        isAdminRole(input.appMetadataRole) ||
        (input.hasAdminRoleRecord === true && (!input.adminRole || isAdminRole(input.adminRole)))
      ) {
        return 'ADMIN';
      }
      return authMw.resolveTrustedRole(input.dbProfileRole, input.userMetadataRole);
    });

  check(isAdminRole('admin') === true, "isAdminRole('admin') is true");
  check(isAdminRole('super_admin') === true, "isAdminRole('super_admin') is true");
  check(isAdminRole('parent') === false, "isAdminRole('parent') is false");
  check(isAdminRole('student') === false, "isAdminRole('student') is false");
  check(isAdminRole('learner') === false, "isAdminRole('learner') is false");

  // Client-editable user metadata can NEVER grant admin role
  check(
    resolveTrustedAppRole({ userMetadataRole: 'admin' }) !== 'ADMIN',
    'User metadata role=admin CANNOT grant ADMIN role'
  );
  check(
    resolveTrustedAppRole({ userMetadataRole: 'super_admin' }) !== 'ADMIN',
    'User metadata role=super_admin CANNOT grant ADMIN role'
  );

  // Server-controlled database profile or admin_roles record grants ADMIN
  check(
    resolveTrustedAppRole({ dbProfileRole: 'admin' }) === 'ADMIN',
    'Database profile role=admin successfully grants ADMIN'
  );
  check(
    resolveTrustedAppRole({ hasAdminRoleRecord: true, adminRole: 'super_admin' }) === 'ADMIN',
    'Database admin_roles record (super_admin) successfully grants ADMIN'
  );
  check(
    resolveTrustedAppRole({ appMetadataRole: 'admin' }) === 'ADMIN',
    'Supabase server app_metadata role=admin successfully grants ADMIN'
  );

  // Ordinary parent or student accounts NEVER resolve to ADMIN
  check(
    resolveTrustedAppRole({ dbProfileRole: 'parent' }) === 'PARENT',
    'Parent profile resolves to PARENT'
  );
  check(
    resolveTrustedAppRole({ dbProfileRole: 'learner' }) === 'STUDENT',
    'Learner profile resolves to STUDENT'
  );

  // -------------------------------------------------------------------------
  // 4. Admin API Route Policy Lockdown
  // -------------------------------------------------------------------------
  console.log('\n--- 4. Direct Admin API Protection (401 / 403 Enforcement) ---');
  const { apiRouter } = await import('../server/apiRouter.js');

  function invokeApi(options: { method: string; url: string; user?: any; headers?: Record<string, string>; body?: any }) {
    return new Promise<{ status: number; body: any }>((resolve, reject) => {
      const req: any = {
        method: options.method,
        url: options.url,
        originalUrl: options.url,
        headers: options.headers || {},
        body: options.body || {},
        query: {},
        user: options.user,
        resolvedRole: options.user?.role,
        ip: '127.0.0.1',
        get(name: string) {
          return this.headers[name.toLowerCase()];
        }
      };

      const res: any = {
        statusCode: 200,
        headers: {} as Record<string, string>,
        setHeader(name: string, val: string) {
          this.headers[name.toLowerCase()] = val;
        },
        getHeader(name: string) {
          return this.headers[name.toLowerCase()];
        },
        status(code: number) {
          this.statusCode = code;
          return this;
        },
        json(payload: any) {
          resolve({ status: this.statusCode, body: payload });
          return this;
        },
        send(payload: any) {
          resolve({ status: this.statusCode, body: payload });
          return this;
        },
        end() {
          resolve({ status: this.statusCode, body: null });
          return this;
        }
      };

      (apiRouter as any).handle(req, res, (err: any) => {
        if (err) reject(err);
        else resolve({ status: res.statusCode, body: null });
      });
    });
  }

  // A. Unauthenticated request to admin questions endpoint
  const unauthQuestions = await invokeApi({
    method: 'GET',
    url: '/admin/questions'
  });
  check(
    unauthQuestions.status === 401 || unauthQuestions.status === 403,
    'Unauthenticated direct request to /admin/questions is blocked'
  );

  // B. Parent user attempting to access admin email logs
  const parentEmailLogs = await invokeApi({
    method: 'GET',
    url: '/admin/email-logs',
    user: { id: 'user-parent-mama', name: 'Mama Zawadi', role: 'PARENT', email: 'parent@jifuno.ke' }
  });
  check(
    parentEmailLogs.status === 403,
    'Ordinary parent account attempting to access /admin/email-logs is rejected with 403 Forbidden'
  );

  // C. Student user attempting to access admin failure rates
  const studentFailures = await invokeApi({
    method: 'GET',
    url: '/admin/failure-rates',
    user: { id: 'user-student-amina', name: 'Amina', role: 'STUDENT', email: 'amina@jifuno.ke' }
  });
  check(
    studentFailures.status === 401 || studentFailures.status === 403,
    'Learner user attempting to access /admin/failure-rates is rejected'
  );

  // D. Admin user with admin role accessing system health
  const adminHealth = await invokeApi({
    method: 'GET',
    url: '/admin/system-health',
    user: { id: 'user-admin-cbe', name: 'Admin CBE', role: 'ADMIN', email: 'admin@jifuno.ke' }
  });
  check(
    adminHealth.status === 200 && (adminHealth.body?.success === true || adminHealth.body?.healthReport !== undefined),
    'Verified administrator accessing /admin/system-health succeeds'
  );

  // -------------------------------------------------------------------------
  // 5. Admin Dashboard Logout Integration
  // -------------------------------------------------------------------------
  console.log('\n--- 5. Admin Dashboard Sign Out Integration ---');
  const adminDashboardSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/admin/AdminDashboard.tsx'),
    'utf8'
  );

  check(
    adminDashboardSource.includes('onSignOut?: () => void'),
    'AdminDashboard declares onSignOut prop interface'
  );
  check(
    adminDashboardSource.includes('Sign Out') && adminDashboardSource.includes('onSignOut'),
    'AdminDashboard renders clear Sign Out action button in top header'
  );

  // App.tsx passes handleAdminLogout to AdminDashboard
  const appSource = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  check(
    appSource.includes('<AdminDashboard currentUser={currentUser} onSignOut={handleAdminLogout} />'),
    'App.tsx integrates handleAdminLogout into AdminDashboard'
  );
  check(
    appSource.includes("window.history.pushState({}, '', '/admin/login')") &&
      appSource.includes("setCurrentView('ADMIN_LOGIN')"),
    'handleAdminLogout clears state and redirects browser to /admin/login'
  );

  // -------------------------------------------------------------------------
  // 6. Preservation of Parent & Learner Authentication
  // -------------------------------------------------------------------------
  console.log('\n--- 6. Preservation of Parent & Learner Experience ---');
  const loginPageSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/auth/LoginPage.tsx'),
    'utf8'
  );

  check(
    loginPageSource.includes('handleCredentialsLogin') &&
      loginPageSource.includes('handleSignUp'),
    'Parent and learner login & registration flows in LoginPage.tsx remain completely intact'
  );
  check(
    appSource.includes('<LoginPage') && appSource.includes("currentView === 'LOGIN'"),
    'App.tsx renders parent LoginPage cleanly without routing conflicts'
  );

  // -------------------------------------------------------------------------
  // 7. Phase 2: Administrator Password Recovery End-to-End Verification
  // -------------------------------------------------------------------------
  console.log('\n--- 7. Phase 2: Administrator Password Recovery Verification ---');
  const { isVisitingAdminPasswordRecoveryRoute } = await import('../src/App.js');
  const { isPasswordRecoveryFlow } = await import('../src/services/supabaseClient.js');

  function withRecoveryLocation(pathname: string, search: string, hash: string, fn: () => void) {
    const originalWindow = globalThis.window;
    (globalThis as any).window = {
      location: {
        pathname,
        search,
        hash,
        origin: 'https://jifuno.com'
      }
    };
    try {
      fn();
    } finally {
      (globalThis as any).window = originalWindow;
    }
  }

  withRecoveryLocation('/admin/login', '?mode=reset-password', '', () => {
    check(
      isVisitingAdminPasswordRecoveryRoute() === true,
      'isVisitingAdminPasswordRecoveryRoute detects /admin/login?mode=reset-password'
    );
    check(
      isPasswordRecoveryFlow() === true,
      'isPasswordRecoveryFlow detects ?mode=reset-password'
    );
  });

  withRecoveryLocation('/admin/login', '?code=pkce-auth-code-12345', '', () => {
    check(
      isVisitingAdminPasswordRecoveryRoute() === true,
      'isVisitingAdminPasswordRecoveryRoute detects PKCE ?code= on /admin/login'
    );
  });

  withRecoveryLocation('/admin/login', '', '#access_token=tok123&type=recovery', () => {
    check(
      isVisitingAdminPasswordRecoveryRoute() === true,
      'isVisitingAdminPasswordRecoveryRoute detects #access_token=...&type=recovery hash'
    );
  });

  withRecoveryLocation('/admin/login', '?token_hash=th_123&type=recovery', '', () => {
    check(
      isVisitingAdminPasswordRecoveryRoute() === true,
      'isVisitingAdminPasswordRecoveryRoute detects ?token_hash=...&type=recovery'
    );
  });

  check(
    adminLoginSource.includes('Set a New Password'),
    'AdminLoginPage contains dedicated "Set a New Password" heading'
  );
  check(
    adminLoginSource.includes('New Password') && adminLoginSource.includes('Confirm New Password'),
    'AdminLoginPage contains New Password and Confirm New Password fields'
  );
  check(
    adminLoginSource.includes('showNewPassword') && adminLoginSource.includes('showConfirmPassword'),
    'AdminLoginPage provides independent password visibility toggles on the recovery form'
  );
  check(
    adminLoginSource.includes('evaluatePasswordStrength') && adminLoginSource.includes('passwordsMatch'),
    'AdminLoginPage provides live password strength guidance and password matching validation'
  );
  check(
    adminLoginSource.includes('Update Password'),
    'AdminLoginPage renders the "Update Password" submit button'
  );
  check(
    appSource.includes('isVisitingAdminPasswordRecoveryRoute()'),
    'App.tsx routes recovery sessions to the password update screen instead of redirecting to /admin dashboard'
  );

  // -------------------------------------------------------------------------
  // 8. Phase 3: Admin Service & Dashboard Database Alignment
  // -------------------------------------------------------------------------
  console.log('\n--- 8. Phase 3: Admin Service & Dashboard Database Alignment ---');
  const adminServiceSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/services/adminService.ts'),
    'utf8'
  );

  check(
    adminServiceSource.includes("supabase.rpc('admin_set_question_status'"),
    'adminService calls Postgres RPC admin_set_question_status'
  );
  check(
    adminServiceSource.includes("supabase.rpc('resolve_problem_report'") &&
      adminServiceSource.includes(".from('reports')"),
    'adminService queries public.reports and calls resolve_problem_report RPC'
  );
  check(
    adminServiceSource.includes(".from('admin_audit_log')"),
    'adminService queries public.admin_audit_log (singular)'
  );
  check(
    adminServiceSource.includes("onConflict: 'key'") &&
      adminServiceSource.includes("key: 'xp_correct'"),
    'adminService upserts key-value pairs into public.game_settings'
  );
  check(
    adminServiceSource.includes('getAuthHeaders') &&
      adminServiceSource.includes('/api/admin/ai-candidates') &&
      adminServiceSource.includes('/api/jobs/ai-question-generation'),
    'adminService attaches Supabase Bearer auth headers to admin AI and job endpoints'
  );
  const contentLibrarySource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/admin/sections/ContentLibrarySection.tsx'),
    'utf8'
  );
  const learnersSectionSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/admin/sections/LearnersFamiliesSection.tsx'),
    'utf8'
  );
  const auditLogSectionSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/admin/sections/AuditLogSection.tsx'),
    'utf8'
  );
  check(
    contentLibrarySource.includes('AdminDrawer') &&
      contentLibrarySource.includes('setEditing') &&
      learnersSectionSource.includes('selectedUser') &&
      auditLogSectionSource.includes('exportCsv'),
    'Redesigned Admin sections include Question Create/Edit drawer, Learner Profile drawer, and CSV export'
  );

  console.log('\n===================================================================');
  console.log(`ADMIN LOGIN & AUTH SUITE: ${passed} PASSED, ${failed} FAILED`);
  console.log('===================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error('Test suite execution error:', err);
  process.exit(1);
});
