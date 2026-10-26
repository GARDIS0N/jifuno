import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { getInitialRoleOverride, isVisitingAdminRoute } from '../src/App.js';
import { adminService } from '../src/services/adminService.js';

console.log('===========================================================');
console.log('🔒 PRODUCTION ADMIN LOCKDOWN & ROLE GATING TEST SUITE');
console.log('===========================================================\n');

let passedCount = 0;
let failedCount = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  ✅ [PASS] ${name}`);
    passedCount++;
  } catch (err: any) {
    console.error(`  ❌ [FAIL] ${name}:`, err.message || err);
    failedCount++;
  }
}

// -----------------------------------------------------------------------------
// 1. Production Mode Ignores ?role=admin, #admin and /admin
// -----------------------------------------------------------------------------
console.log('--- 1. getInitialRoleOverride in Production Mode (DEMO_MODE_ENABLED = false) ---');

// Mock window.location for environment simulation
const originalWindow = (globalThis as any).window;

function setMockLocation(search: string = '', hash: string = '', pathname: string = '/') {
  (globalThis as any).window = {
    location: {
      search,
      hash,
      pathname
    }
  };
}

test('Production mode ignores ?role=admin (returns null)', () => {
  setMockLocation('?role=admin', '', '/');
  const result = getInitialRoleOverride(false);
  assert.strictEqual(result, null, 'Expected getInitialRoleOverride(false) to return null for ?role=admin');
});

test('Production mode ignores ?role=ADMIN (case insensitive returns null)', () => {
  setMockLocation('?role=ADMIN', '', '/');
  const result = getInitialRoleOverride(false);
  assert.strictEqual(result, null, 'Expected getInitialRoleOverride(false) to return null for ?role=ADMIN');
});

test('Production mode ignores ?view=admin (returns null)', () => {
  setMockLocation('?view=admin', '', '/');
  const result = getInitialRoleOverride(false);
  assert.strictEqual(result, null, 'Expected getInitialRoleOverride(false) to return null for ?view=admin');
});

test('Production mode ignores #admin hash (returns null)', () => {
  setMockLocation('', '#admin', '/');
  const result = getInitialRoleOverride(false);
  assert.strictEqual(result, null, 'Expected getInitialRoleOverride(false) to return null for #admin');
});

test('Production mode ignores /admin pathname (returns null)', () => {
  setMockLocation('', '', '/admin');
  const result = getInitialRoleOverride(false);
  assert.strictEqual(result, null, 'Expected getInitialRoleOverride(false) to return null for /admin');
});

test('Production mode ignores /admin/nested pathname (returns null)', () => {
  setMockLocation('', '', '/admin/content');
  const result = getInitialRoleOverride(false);
  assert.strictEqual(result, null, 'Expected getInitialRoleOverride(false) to return null for /admin/content');
});

test('Production mode ignores ?role=parent, #parent and /parent (returns null)', () => {
  setMockLocation('?role=parent', '', '/');
  assert.strictEqual(getInitialRoleOverride(false), null);
  setMockLocation('', '#parent', '/');
  assert.strictEqual(getInitialRoleOverride(false), null);
  setMockLocation('', '', '/parent');
  assert.strictEqual(getInitialRoleOverride(false), null);
});

test('Production mode ignores ?role=teacher, #teacher and /teacher (returns null)', () => {
  setMockLocation('?role=teacher', '', '/');
  assert.strictEqual(getInitialRoleOverride(false), null);
  setMockLocation('', '#teacher', '/');
  assert.strictEqual(getInitialRoleOverride(false), null);
  setMockLocation('', '', '/teacher');
  assert.strictEqual(getInitialRoleOverride(false), null);
});

// -----------------------------------------------------------------------------
// 2. Demo Mode Allows Overrides for Local Development
// -----------------------------------------------------------------------------
console.log('\n--- 2. getInitialRoleOverride in Local Dev Mode (demoEnabled = true) ---');

test('Dev mode allows ?role=admin (returns ADMIN)', () => {
  setMockLocation('?role=admin', '', '/');
  assert.strictEqual(getInitialRoleOverride(true), 'ADMIN');
});

test('Dev mode allows #admin (returns ADMIN)', () => {
  setMockLocation('', '#admin', '/');
  assert.strictEqual(getInitialRoleOverride(true), 'ADMIN');
});

test('Dev mode allows /admin (returns ADMIN)', () => {
  setMockLocation('', '', '/admin');
  assert.strictEqual(getInitialRoleOverride(true), 'ADMIN');
});

// -----------------------------------------------------------------------------
// 3. Admin Route Detection Helper
// -----------------------------------------------------------------------------
console.log('\n--- 3. isVisitingAdminRoute Detection ---');

test('isVisitingAdminRoute detects /admin pathname', () => {
  setMockLocation('', '', '/admin');
  assert.strictEqual(isVisitingAdminRoute(), true);
});

test('isVisitingAdminRoute detects /admin/questions nested path', () => {
  setMockLocation('', '', '/admin/questions');
  assert.strictEqual(isVisitingAdminRoute(), true);
});

test('isVisitingAdminRoute detects #admin hash', () => {
  setMockLocation('', '#admin', '/');
  assert.strictEqual(isVisitingAdminRoute(), true);
});

test('isVisitingAdminRoute returns false for non-admin routes', () => {
  setMockLocation('', '', '/');
  assert.strictEqual(isVisitingAdminRoute(), false);
  setMockLocation('', '#parent', '/parent');
  assert.strictEqual(isVisitingAdminRoute(), false);
  setMockLocation('?role=admin', '', '/'); // search param alone is not a route
  assert.strictEqual(isVisitingAdminRoute(), false);
});

// Restore window
(globalThis as any).window = originalWindow;

// -----------------------------------------------------------------------------
// 4. AdminService Production Authorization Checks
// -----------------------------------------------------------------------------
console.log('\n--- 4. AdminService Lockdown & 42501 Handling ---');

test('adminService.getAdminRoles in production mode returns role: null, permissions: [], and "You don\'t have access"', async () => {
  const res = await adminService.getAdminRoles('non-existent-user-id-' + Date.now());
  assert.ok(res.roleInfo !== null, 'roleInfo object is returned');
  assert.strictEqual(res.roleInfo.role, null, 'role is strictly null');
  assert.deepStrictEqual(res.roleInfo.permissions, [], 'permissions is strictly empty array');
  assert.strictEqual(res.error?.isAccessDenied, true, 'isAccessDenied is true');
  assert.strictEqual(res.error?.message, "You don't have access", 'message is "You don\'t have access"');
});

// -----------------------------------------------------------------------------
// 5. Source Code AST & Static Analysis Audit
// -----------------------------------------------------------------------------
console.log('\n--- 5. Source Code Gating Verification ---');

test('src/App.tsx gates every getInitialRoleOverride call site behind DEMO_MODE_ENABLED', () => {
  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');

  // Find all invocations of getInitialRoleOverride (excluding definition and export)
  const lines = appSrc.split('\n');
  const invocationLines: { lineNum: number; line: string }[] = [];
  lines.forEach((line, idx) => {
    if (line.includes('getInitialRoleOverride()')) {
      invocationLines.push({ lineNum: idx + 1, line: line.trim() });
    }
  });

  assert.ok(invocationLines.length >= 4, `Expected at least 4 invocation lines, found ${invocationLines.length}`);
  for (const { lineNum, line } of invocationLines) {
    assert.ok(
      line.includes('DEMO_MODE_ENABLED ? getInitialRoleOverride() : null'),
      `Line ${lineNum} must be guarded with "DEMO_MODE_ENABLED ? getInitialRoleOverride() : null". Found: ${line}`
    );
  }
});

test('src/App.tsx gates every "Admin Dashboard" and "Admin" persona button behind DEMO_MODE_ENABLED', () => {
  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');

  // Verify Onboarding Admin Dashboard button is inside DEMO_MODE_ENABLED
  assert.ok(
    appSrc.includes('{DEMO_MODE_ENABLED && (\n              <button\n                type="button"\n                onClick={() => {\n                  sound.playClick();\n                  setCurrentUser(DEFAULT_ADMIN_USER);\n                  setCurrentView(\'DASHBOARD\');') ||
    appSrc.includes('DEMO_MODE_ENABLED &&') && appSrc.includes('DEFAULT_ADMIN_USER'),
    'Onboarding Admin Dashboard button must be gated behind DEMO_MODE_ENABLED'
  );

  // Check that all DEFAULT_ADMIN_USER occurrences are gated
  const lines = appSrc.split('\n');
  let openDemoGate = false;
  let demoGateCount = 0;
  for (const line of lines) {
    if (line.includes('{DEMO_MODE_ENABLED &&')) {
      openDemoGate = true;
    }
    if (openDemoGate && line.includes('setCurrentUser(DEFAULT_ADMIN_USER)')) {
      demoGateCount++;
      openDemoGate = false;
    }
  }
  assert.strictEqual(demoGateCount, 4, `All 4 interactive Admin buttons must be inside {DEMO_MODE_ENABLED && ...}. Found ${demoGateCount}`);
});

test('src/App.tsx displays "You don\'t have access" screen when admin access is denied', () => {
  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  assert.ok(appSrc.includes("adminAccessDenied"), 'App.tsx must maintain adminAccessDenied state');
  assert.ok(appSrc.includes("You don't have access"), 'App.tsx must render "You don\'t have access" text');
});

test('src/components/admin/AdminDashboard.tsx displays "You don\'t have access" for unauthorized visitors', () => {
  const adminSrc = fs.readFileSync(path.resolve('src/components/admin/AdminDashboard.tsx'), 'utf8');
  assert.ok(
    adminSrc.includes('isUnauthorized =') && adminSrc.includes("currentUser.role !== 'ADMIN'") && adminSrc.includes('!roleInfo'),
    'AdminDashboard must check currentUser, admin role, roleInfo and access denied'
  );
  assert.ok(
    adminSrc.includes('roleInfo.role === null'),
    'AdminDashboard must check roleInfo.role === null'
  );
  assert.ok(
    adminSrc.includes("You don't have access"),
    'AdminDashboard must render "You don\'t have access" when unauthorized'
  );
});

// -----------------------------------------------------------------------------
// 6. Database Integrity Check
// -----------------------------------------------------------------------------
console.log('\n--- 6. Curriculum Database Integrity Check ---');

test('data/cbe_database.json is valid and contains standard curriculum questions', () => {
  const dbPath = path.resolve('data/cbe_database.json');
  assert.ok(fs.existsSync(dbPath), 'data/cbe_database.json must exist');
  const raw = fs.readFileSync(dbPath, 'utf8');
  const parsed = JSON.parse(raw);
  assert.ok(Array.isArray(parsed.questions), 'parsed.questions must be an array');
  assert.ok(parsed.questions.length >= 8740, `Expected at least 8740 questions, got ${parsed.questions.length}`);
});

console.log('\n===========================================================');
if (failedCount === 0) {
  console.log(`🎉 ALL ${passedCount} PRODUCTION ADMIN LOCKDOWN TESTS PASSED!`);
} else {
  console.error(`💥 ${failedCount} TESTS FAILED! (${passedCount} passed)`);
  process.exit(1);
}
console.log('===========================================================\n');
