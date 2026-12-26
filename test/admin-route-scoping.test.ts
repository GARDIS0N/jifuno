import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { shouldRenderAdminDashboard } from '../src/App.js';

test('shouldRenderAdminDashboard scopes AdminDashboard strictly to /admin in production', () => {
  // Signed-in ADMIN on root `/` sees Learner App, NOT AdminDashboard
  assert.equal(shouldRenderAdminDashboard('ADMIN', '/', '', false), false);
  assert.equal(shouldRenderAdminDashboard('ADMIN', '/dashboard', '', false), false);

  // Signed-in ADMIN on `/admin` or `/admin/*` sees AdminDashboard
  assert.equal(shouldRenderAdminDashboard('ADMIN', '/admin', '', false), true);
  assert.equal(shouldRenderAdminDashboard('ADMIN', '/admin/content-review', '', false), true);
  assert.equal(shouldRenderAdminDashboard('ADMIN', '/', '#admin', false), true);

  // Non-admins NEVER see AdminDashboard on any route
  assert.equal(shouldRenderAdminDashboard('STUDENT', '/admin', '', false), false);
  assert.equal(shouldRenderAdminDashboard('PARENT', '/admin', '', false), false);
  assert.equal(shouldRenderAdminDashboard(undefined, '/admin', '', false), false);
});

test('App.tsx wires bidirectional switch between / (Learner App) and /admin (Admin Panel)', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  assert.ok(src.includes('Open Admin Panel'));
  assert.ok(src.includes('Learner App'));
  assert.ok(src.includes('isAdminOnNonAdminRoute'));
});
