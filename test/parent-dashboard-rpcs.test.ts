import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { parentService } from '../src/services/parentService.js';
import { supabase } from '../src/services/supabaseClient.js';

console.log('===========================================================');
console.log('🧪 PARENT DASHBOARD DATABASE RPCS & INTEGRATION TEST SUITE');
console.log('===========================================================\n');

let passedCount = 0;
let failedCount = 0;

async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    console.log(`  ✅ [PASS] ${name}`);
    passedCount++;
  } catch (err: any) {
    console.error(`  ❌ [FAIL] ${name}:`, err.message || err);
    failedCount++;
  }
}

async function runTests() {
  const originalRpc = supabase.rpc;
  const originalEnvDemo = process.env.VITE_ENABLE_DEMO;
  const originalEnvUrl = process.env.VITE_SUPABASE_URL;
  const originalEnvKey = process.env.VITE_SUPABASE_ANON_KEY;

  // -----------------------------------------------------------------------------
  // 1. Supabase RPC Direct Execution & Mapping Tests (when Supabase is configured)
  // -----------------------------------------------------------------------------
  console.log('--- 1. Supabase RPC Response Handling & Mapping ---');

  process.env.VITE_SUPABASE_URL = 'https://mock-test.supabase.co';
  process.env.VITE_SUPABASE_ANON_KEY = 'mock-anon-key-with-more-than-twenty-characters-for-testing';
  process.env.VITE_ENABLE_DEMO = 'false';

  await test('createParentLinkCode formats string RPC result to 6-char uppercase code with expiry', async () => {
    (supabase as any).rpc = async (fn: string) => {
      if (fn === 'create_parent_link_code') {
        return { data: 'rpc123', error: null };
      }
      return { data: null, error: new Error('Unknown RPC') };
    };

    const res = await parentService.createParentLinkCode();
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.code, 'RPC123');
    assert.ok(res.expiresAt, 'Expected expiresAt timestamp');
    const diffMin = (new Date(res.expiresAt!).getTime() - Date.now()) / (1000 * 60);
    assert.ok(diffMin >= 10 && diffMin <= 20, 'Expected ~15 minute expiry');
  });

  await test('createParentLinkCode handles object RPC response with expires_at', async () => {
    const fixedExpiry = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    (supabase as any).rpc = async (fn: string) => {
      if (fn === 'create_parent_link_code') {
        return { data: { code: 'par789', expires_at: fixedExpiry }, error: null };
      }
      return { data: null, error: new Error('Unknown RPC') };
    };

    const res = await parentService.createParentLinkCode();
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.code, 'PAR789');
    assert.strictEqual(res.expiresAt, fixedExpiry);
  });

  await test('createParentLinkCode handles Postgres 42501 Access Denied cleanly without retries', async () => {
    (supabase as any).rpc = async (fn: string) => {
      if (fn === 'create_parent_link_code') {
        return { data: null, error: { code: '42501', message: 'permission denied for function create_parent_link_code' } };
      }
      return { data: null, error: new Error('Unknown RPC') };
    };

    const res = await parentService.createParentLinkCode();
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.error?.isAccessDenied, true);
    assert.strictEqual(res.error?.message, "You don't have access to this family record.");
  });

  await test('getChildrenOverview / getLinkedChildren maps parent_get_children_overview RPC data', async () => {
    (supabase as any).rpc = async (fn: string) => {
      if (fn === 'parent_get_children_overview') {
        return {
          data: [
            {
              child_id: 'child-uuid-1',
              full_name: 'Mwangi Kamau',
              grade: 5,
              avatar: 'elephant',
              level: 4,
              xp: 850,
              coins: 300,
              streak_days: 12,
              study_minutes: 95
            }
          ],
          error: null
        };
      }
      return { data: null, error: new Error('Unknown RPC') };
    };

    const res = await parentService.getChildrenOverview();
    assert.strictEqual(res.children.length, 1);
    const child = res.children[0];
    assert.strictEqual(child.student.id, 'child-uuid-1');
    assert.strictEqual(child.student.fullName, 'Mwangi Kamau');
    assert.strictEqual(child.student.gradeId, 'grade-5');
    assert.strictEqual(child.student.avatar, 'elephant');
    assert.strictEqual(child.student.xp, 850);
    assert.strictEqual(child.student.coins, 300);
    assert.strictEqual(child.student.streakDays, 12);
    assert.strictEqual(child.totalStudyMinutes, 95);
  });

  await test('getChildrenOverview handles 42501 Access Denied returning empty list and friendly error', async () => {
    (supabase as any).rpc = async (fn: string) => {
      if (fn === 'parent_get_children_overview') {
        return { data: null, error: { code: '42501', message: 'permission denied for function parent_get_children_overview' } };
      }
      return { data: null, error: new Error('Unknown RPC') };
    };

    const res = await parentService.getChildrenOverview();
    assert.strictEqual(res.children.length, 0);
    assert.strictEqual(res.error?.isAccessDenied, true);
    assert.strictEqual(res.error?.message, "You don't have access to this family record.");
  });

  await test('getChildSubjectProgress maps the live RPC columns (learning_area_id, avg_mastery)', async () => {
    (supabase as any).rpc = async (fn: string, params: any) => {
      assert.strictEqual(fn, 'parent_get_child_subject_progress');
      assert.strictEqual(params.p_child, 'child-uuid-1');
      return {
        data: [{ learning_area_id: 'la-math', avg_mastery: 72.5, skills_total: 6, skills_needing_practice: 1, weakest_skills: [] }],
        error: null
      };
    };
    const res = await parentService.getChildSubjectProgress('child-uuid-1');
    assert.strictEqual(res.progress.length, 1);
    assert.strictEqual(res.progress[0].subjectId, 'la-math');
    assert.strictEqual(res.progress[0].progressPct, 73);
  });

  await test('getMyTodayMinutes calls get_my_today_minutes with no arguments', async () => {
    let seenParams: any = 'unset';
    (supabase as any).rpc = async (fn: string, params?: any) => {
      assert.strictEqual(fn, 'get_my_today_minutes');
      seenParams = params;
      return { data: 21, error: null };
    };
    assert.strictEqual(await parentService.getMyTodayMinutes('student-amina-01'), 21);
    assert.strictEqual(seenParams, undefined, 'live function accepts no arguments');
  });

  await test('getChildSubjectProgress maps parent_get_child_subject_progress rows with needsPractice tips', async () => {
    (supabase as any).rpc = async (fn: string, params: any) => {
      if (fn === 'parent_get_child_subject_progress') {
        // Live signature: parent_get_child_subject_progress(p_child uuid)
        assert.ok(params.p_child === 'child-uuid-1', 'RPC must be called with the live argument name p_child');
        return {
          data: [
            {
              subject_id: 'math-act-g4',
              learning_area_name: 'Mathematics Activities',
              icon: '🔢',
              progress_pct: 88,
              needs_practice: false,
              mastery_status: 'EXCEEDING'
            },
            {
              subject_id: 'sci-tech-g4',
              learning_area_name: 'Science & Technology',
              icon: '🔬',
              progress_pct: 45,
              needs_practice: true,
              parent_action_tip: 'Review solid and liquid states with ice melting in a bowl.',
              mastery_status: 'NEEDS_PRACTICE'
            }
          ],
          error: null
        };
      }
      return { data: null, error: new Error('Unknown RPC') };
    };

    const res = await parentService.getChildSubjectProgress('child-uuid-1');
    assert.strictEqual(res.progress.length, 2);
    assert.strictEqual(res.progress[0].subjectId, 'math-act-g4');
    assert.strictEqual(res.progress[0].progressPct, 88);
    assert.strictEqual(res.progress[0].needsPractice, false);
    assert.strictEqual(res.progress[0].masteryStatus, 'EXCEEDING');

    assert.strictEqual(res.progress[1].subjectId, 'sci-tech-g4');
    assert.strictEqual(res.progress[1].progressPct, 45);
    assert.strictEqual(res.progress[1].needsPractice, true);
    assert.strictEqual(res.progress[1].needsPracticeTip, 'Review solid and liquid states with ice melting in a bowl.');
    assert.strictEqual(res.progress[1].masteryStatus, 'NEEDS_PRACTICE');
  });

  await test('startTrial activates a 7-day trial via start_trial RPC', async () => {
    const expectedExpiry = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
    (supabase as any).rpc = async (fn: string) => {
      if (fn === 'start_trial') {
        return { data: { trial_ends_at: expectedExpiry }, error: null };
      }
      return { data: null, error: new Error('Unknown RPC') };
    };

    const res = await parentService.startTrial('learner-test-uuid');
    assert.strictEqual(res.success, true);
    assert.ok(res.message.includes('Free 7-day trial activated'));
    assert.strictEqual(res.trialEndsAt, expectedExpiry);
  });

  await test('startTrial maps already used trial error to friendly message', async () => {
    (supabase as any).rpc = async (fn: string) => {
      if (fn === 'start_trial') {
        return { data: null, error: { message: 'Trial has already been consumed for this user' } };
      }
      return { data: null, error: new Error('Unknown RPC') };
    };

    const res = await parentService.startTrial('learner-test-uuid');
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.message, 'A free trial has already been used for this account.');
    assert.strictEqual(res.error?.message, 'Free trial already used.');
  });

  await test('startTrial maps 42501 Access Denied to friendly error', async () => {
    (supabase as any).rpc = async (fn: string) => {
      if (fn === 'start_trial') {
        return { data: null, error: { code: '42501', message: 'permission denied for function start_trial' } };
      }
      return { data: null, error: new Error('Unknown RPC') };
    };

    const res = await parentService.startTrial('learner-test-uuid');
    assert.strictEqual(res.success, false);
    assert.strictEqual(res.message, "You don't have access to start a trial.");
    assert.strictEqual(res.error?.isAccessDenied, true);
  });

  await test('redeemLinkCode calls redeem_parent_link_code RPC with 6-character code', async () => {
    (supabase as any).rpc = async (fn: string, params: any) => {
      if (fn === 'redeem_parent_link_code') {
        assert.strictEqual(params.p_code, 'AMIN42');
        return { data: { child_name: 'Amina Kiprono' }, error: null };
      }
      return { data: null, error: new Error('Unknown RPC') };
    };

    const res = await parentService.redeemLinkCode('amin42');
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.childName, 'Amina Kiprono');
  });

  await test('redeemLinkCode rejects codes that are not 6 characters without calling database', async () => {
    let rpcCalled = false;
    (supabase as any).rpc = async () => {
      rpcCalled = true;
      return { data: null, error: null };
    };

    const res = await parentService.redeemLinkCode('TOO_LONG_123');
    assert.strictEqual(res.success, false);
    assert.strictEqual(rpcCalled, false, 'RPC should not be called for invalid code length');
    assert.ok(res.error?.message.includes('6 characters'));
  });

  // -----------------------------------------------------------------------------
  // 2. Production Mode Defaults when Not Configured / Not Linked
  // -----------------------------------------------------------------------------
  console.log('\n--- 2. Production Mode Defaults ---');

  process.env.VITE_SUPABASE_URL = '';
  process.env.VITE_SUPABASE_ANON_KEY = '';
  process.env.VITE_ENABLE_DEMO = 'false';

  await test('Production mode defaults getLinkedChildren to empty list (no mock Amina)', async () => {
    const res = await parentService.getLinkedChildren();
    assert.strictEqual(res.children.length, 0, 'Production must return empty array when no children linked');
  });

  await test('Production mode without Supabase reports database connection required for link generation', async () => {
    const res = await parentService.createParentLinkCode();
    assert.strictEqual(res.success, false);
    assert.ok(res.error?.message.includes('Database connection required'));
  });

  await test('Production mode without Supabase reports configuration error for trial', async () => {
    const res = await parentService.startTrial();
    assert.strictEqual(res.success, false);
    assert.ok(res.message.includes('Supabase connection required'));
  });

  // -----------------------------------------------------------------------------
  // 3. Local Demo Mode Behavior (when DEMO_MODE_ENABLED = true)
  // -----------------------------------------------------------------------------
  console.log('\n--- 3. Demo Mode Behavior (VITE_ENABLE_DEMO = true) ---');

  process.env.VITE_ENABLE_DEMO = 'true';

  await test('Demo mode generates 6-character code starting with JIF and 15-minute expiry', async () => {
    const res = await parentService.createParentLinkCode();
    assert.strictEqual(res.success, true);
    assert.ok(res.code, 'Expected demo code');
    assert.strictEqual(res.code.length, 6);
    assert.ok(res.code.startsWith('JIF'));
    assert.ok(res.expiresAt);
  });

  await test('Demo mode provides mock fallback child Amina Kiprono for local testing', async () => {
    const res = await parentService.getChildrenOverview();
    assert.strictEqual(res.children.length, 1);
    assert.strictEqual(res.children[0].student.fullName, 'Amina Kiprono');
  });

  await test('Demo mode provides subject competency breakdown for preview', async () => {
    const res = await parentService.getChildSubjectProgress('student-amina-01');
    assert.ok(res.progress.length >= 4);
    assert.ok(res.progress.some(p => p.needsPractice === true));
  });

  await test('Demo mode activates free trial with 7-day expiry', async () => {
    const res = await parentService.startTrial();
    assert.strictEqual(res.success, true);
    assert.ok(res.message.includes('Free 7-day trial activated'));
    assert.ok(res.trialEndsAt);
  });

  // -----------------------------------------------------------------------------
  // 4. Static Component Integration Verification
  // -----------------------------------------------------------------------------
  console.log('\n--- 4. Component Source Code Verification ---');

  test('ParentDashboard.tsx integrates generate link code flow, expiry note, and billing props', () => {
    const content = fs.readFileSync(path.resolve('src/components/parent/ParentDashboard.tsx'), 'utf-8');
    assert.ok(content.includes('handleGenerateLinkCode'), 'ParentDashboard should define handleGenerateLinkCode');
    assert.ok(content.includes('createParentLinkCode'), 'ParentDashboard should call createParentLinkCode');
    assert.ok(content.includes('generatedLinkCode'), 'ParentDashboard should track generatedLinkCode');
    assert.ok(content.includes('Valid for 15 minutes'), 'ParentDashboard should display 15-minute expiry note');
    assert.ok(content.includes('getChildSubjectProgress'), 'ParentDashboard should load getChildSubjectProgress');
    assert.ok(content.includes('<ParentBillingSection studentId={activeChild?.student?.id}'), 'ParentDashboard should pass studentId to ParentBillingSection');
  });

  test('ParentBillingSection.tsx integrates start_trial RPC flow and 7-day free trial banner', () => {
    const content = fs.readFileSync(path.resolve('src/components/parent/ParentBillingSection.tsx'), 'utf-8');
    assert.ok(content.includes('parentService'), 'ParentBillingSection should import parentService');
    assert.ok(content.includes('startTrial'), 'ParentBillingSection should call parentService.startTrial');
    assert.ok(content.includes('Start Your 7-Day Free Trial'), 'ParentBillingSection should offer Free Trial banner');
    assert.ok(content.includes('handleStartTrial'), 'ParentBillingSection should define handleStartTrial');
  });

  test('MeProfileView.tsx integrates child-side parent link redemption form', () => {
    const content = fs.readFileSync(path.resolve('src/components/student/MeProfileView.tsx'), 'utf-8');
    assert.ok(content.includes('parentService'), 'MeProfileView should import parentService');
    assert.ok(content.includes('redeemLinkCode'), 'MeProfileView should call parentService.redeemLinkCode');
    assert.ok(content.includes('Link with Parent Account') || content.includes('Unganisha na Akaunti ya Mzazi'), 'MeProfileView should offer Link Parent Account UI');
    assert.ok(content.includes('handleRedeemParentCode'), 'MeProfileView should define handleRedeemParentCode');
  });

  // -----------------------------------------------------------------------------
  // 5. Database JSON Integrity Protection
  // -----------------------------------------------------------------------------
  console.log('\n--- 5. Database JSON Integrity Check ---');

  test('data/cbe_database.json matches the clean baseline SHA256', () => {
    const dbPath = path.resolve('data/cbe_database.json');
    assert.ok(fs.existsSync(dbPath), 'data/cbe_database.json must exist');
    const content = fs.readFileSync(dbPath);
    const hash = crypto.createHash('sha256').update(content).digest('hex').toUpperCase();
    const EXPECTED_HASH = '33F613B330189A76E3F9BA03F7D38FACDC12CEBF224248604FCCFF2656EF758C';
    assert.strictEqual(
      hash,
      EXPECTED_HASH,
      `data/cbe_database.json SHA256 changed!\nExpected: ${EXPECTED_HASH}\nActual:   ${hash}`
    );
  });

  // Restore environment
  (supabase as any).rpc = originalRpc;
  process.env.VITE_ENABLE_DEMO = originalEnvDemo;
  process.env.VITE_SUPABASE_URL = originalEnvUrl;
  process.env.VITE_SUPABASE_ANON_KEY = originalEnvKey;

  // -----------------------------------------------------------------------------
  // Summary
  // -----------------------------------------------------------------------------
  console.log('\n===========================================================');
  console.log(`📊 TEST RESULTS: ${passedCount} passed, ${failedCount} failed`);
  console.log('===========================================================');

  if (failedCount > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Unhandled test failure:', err);
  process.exit(1);
});
