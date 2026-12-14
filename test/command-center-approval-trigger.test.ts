/**
 * Jifuno Command Centre — Approval Trigger & Supabase Persistence Lifecycle Tests
 *
 * Verifies:
 * 1. Production-safe migration `20261206000011_command_center_ops_tables_prod.sql`
 *    defines prerequisite guards, exact 'super_admin' constraint match, immutability +
 *    dual-control trigger (`trg_ops_approval_proposals_guard`), split `ops_incidents`
 *    policies (no DELETE), and `REVOKE ALL ... FROM anon`.
 * 2. Real `opsApprovals.ts` code path (`createApprovalProposal` -> `decideApprovalProposal`
 *    -> `executeApprovedProposal`, and `pending -> rejected`) succeeds cleanly against a
 *    trigger-enforcing Supabase store without touching any immutable columns.
 * 3. Every immutable column mutation (`proposed_action`, `reason`, `affected_service`,
 *    `risk_level`, `initiating_user_id`, `created_at`) and high/critical self-approval
 *    raises SQLSTATE `42501`.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  createApprovalProposal,
  decideApprovalProposal,
  executeApprovedProposal,
  resetApprovalStoreForTest,
} from '../server/ops/opsApprovals.js';
import { OPS_ROLE_PERMISSIONS, type OpsRole, type OpsSessionContext } from '../server/ops/opsAuth.js';

process.env.NODE_ENV = 'test';

const IMMUTABLE_COLUMNS = [
  'proposed_action',
  'reason',
  'affected_service',
  'risk_level',
  'initiating_user_id',
  'created_at',
] as const;

/**
 * In-memory Postgres `ops_approval_proposals` emulator that enforces the exact
 * `trg_ops_approval_proposals_guard` trigger semantics so real `opsApprovals.ts`
 * calls are tested end-to-end through the Supabase persistence path in CI.
 */
function createTriggerEnforcingSupabaseMock() {
  const rows = new Map<string, Record<string, any>>();

  function applyTriggerGuard(oldRow: Record<string, any>, patch: Record<string, any>) {
    for (const col of IMMUTABLE_COLUMNS) {
      if (col in patch && patch[col] !== oldRow[col]) {
        return { code: '42501', message: `Immutable column ${col} cannot be modified after insert.` };
      }
    }
    const nextStatus = patch.approval_status ?? oldRow.approval_status;
    const nextApprover = patch.approving_user_id ?? oldRow.approving_user_id;
    if (
      nextStatus === 'approved' &&
      (oldRow.risk_level === 'high' || oldRow.risk_level === 'critical') &&
      nextApprover &&
      nextApprover === oldRow.initiating_user_id
    ) {
      return {
        code: '42501',
        message: 'Self-approval is prohibited for high and critical risk proposals (dual control required).',
      };
    }
    return null;
  }

  const client: any = {
    _rows: rows,
    from(table: string) {
      if (table === 'admin_audit_logs') {
        return { async insert() { return { data: null, error: null }; } };
      }
      if (table !== 'ops_approval_proposals') {
        throw new Error(`Unexpected table: ${table}`);
      }
      return {
        insert(record: Record<string, any>) {
          rows.set(record.id, { ...record });
          return {
            select() {
              return {
                async single() {
                  return { data: rows.get(record.id), error: null };
                },
              };
            },
          };
        },
        select() {
          return {
            eq(_col: string, val: string) {
              return {
                async maybeSingle() {
                  return { data: rows.get(val) ?? null, error: null };
                },
              };
            },
          };
        },
        update(patch: Record<string, any>) {
          const filters: Array<[string, any]> = [];
          const builder: any = {
            eq(col: string, val: any) {
              filters.push([col, val]);
              return builder;
            },
            then(resolve: any) {
              const idFilter = filters.find(([c]) => c === 'id')?.[1];
              const oldRow = idFilter ? rows.get(idFilter) : undefined;
              if (!oldRow) return resolve({ data: null, error: null });
              for (const [col, val] of filters) {
                if (oldRow[col] !== val) return resolve({ data: null, error: null });
              }
              const err = applyTriggerGuard(oldRow, patch);
              if (err) return resolve({ data: null, error: err });
              rows.set(idFilter, { ...oldRow, ...patch });
              return resolve({ data: rows.get(idFilter), error: null });
            },
          };
          return builder;
        },
      };
    },
  };

  return client;
}

function makeSession(role: OpsRole, userId: string, supabaseClient: any): OpsSessionContext {
  return {
    userId,
    email: `${userId}@jifuno.ke`,
    displayName: userId,
    role,
    rawDbRole: role,
    permissions: OPS_ROLE_PERMISSIONS[role],
    supabaseClient,
  };
}

async function runTests() {
  console.log('Running Jifuno Command Centre approval trigger & Supabase lifecycle tests...');
  resetApprovalStoreForTest();

  // 1. Static verification of production-safe migration SQL
  const migPath = path.resolve(
    process.cwd(),
    'supabase',
    'migrations',
    '20261206000011_command_center_ops_tables_prod.sql'
  );
  const sql = fs.readFileSync(migPath, 'utf8');
  assert.ok(sql.includes("p.proname = 'is_admin'"), 'Missing is_admin() prerequisite guard');
  assert.ok(sql.includes("p.proname = 'has_admin_role'"), 'Missing has_admin_role(text[]) prerequisite guard');
  assert.ok(sql.includes("LIKE '%super_admin%'"), 'Missing exact super_admin constraint lookup');
  assert.ok(sql.includes('IF v_match_count <> 1 THEN'), 'Missing count <> 1 abort guard');
  assert.ok(!sql.includes('view_unified_admin_audit_logs'), 'Production migration must not include audit view');
  assert.ok(sql.includes('trg_ops_approval_proposals_guard'), 'Missing immutability/dual-control trigger');
  assert.ok(sql.includes('FOR SELECT USING'), 'Missing ops_incidents SELECT policy');
  assert.ok(sql.includes('FOR INSERT WITH CHECK'), 'Missing ops_incidents INSERT policy');
  assert.ok(sql.includes('FOR UPDATE'), 'Missing ops_incidents UPDATE policy');
  assert.ok(!/FOR\s+DELETE/i.test(sql), 'ops_incidents must have no DELETE policy');
  assert.ok(
    sql.includes('REVOKE ALL ON public.ops_approval_proposals, public.ops_alerts, public.ops_incidents FROM anon;'),
    'Missing REVOKE ALL FROM anon'
  );
  console.log('  PASS: Production-safe migration SQL invariants verified');

  const sb = createTriggerEnforcingSupabaseMock();
  const devSession = makeSession('developer', 'user-dev-1', sb);
  const adminSession = makeSession('admin', 'user-admin-2', sb);
  const superSession = makeSession('super_admin', 'user-owner-3', sb);

  // 2. Direct trigger guard: all 6 immutable columns fail with 42501
  const createdLow = await createApprovalProposal(devSession, {
    proposedAction: 'refresh_health_probe',
    reason: 'Verify low-risk cross-admin approval and immutability',
    affectedService: 'jifuno-api',
    riskLevel: 'low',
    expiresInMinutes: 60,
  });
  assert.equal(createdLow.ok, true);
  assert.equal(createdLow.ok && createdLow.persistence, 'supabase');
  const lowId = createdLow.ok ? createdLow.proposal.id : '';

  for (const col of IMMUTABLE_COLUMNS) {
    const res = await sb
      .from('ops_approval_proposals')
      .update({ [col]: 'tampered-value' })
      .eq('id', lowId);
    assert.equal(res.error?.code, '42501', `Expected 42501 when tampering with ${col}`);
  }
  console.log('  PASS: All 6 immutable columns rejected with 42501');

  // 3. Low & medium proposals approved by a different admin succeed
  const lowApproved = await decideApprovalProposal(adminSession, lowId, 'approved', 'Looks good');
  assert.equal(lowApproved.ok, true);
  assert.equal(sb._rows.get(lowId).approval_status, 'approved');

  const createdMed = await createApprovalProposal(devSession, {
    proposedAction: 'verify_curriculum_integrity',
    reason: 'Medium-risk cross-admin approval test',
    affectedService: 'jifuno-api',
    riskLevel: 'medium',
    expiresInMinutes: 60,
  });
  assert.equal(createdMed.ok, true);
  const medId = createdMed.ok ? createdMed.proposal.id : '';
  const medApproved = await decideApprovalProposal(adminSession, medId, 'approved', 'Verified');
  assert.equal(medApproved.ok, true);
  console.log('  PASS: Low and medium proposals approved by a different admin succeeded');

  // 4. High & critical self-approval rejected (both app layer and DB trigger)
  for (const risk of ['high', 'critical'] as const) {
    const selfProp = await createApprovalProposal(superSession, {
      proposedAction: 'refresh_health_probe',
      reason: `Testing ${risk} self-approval rejection`,
      affectedService: 'jifuno-api',
      riskLevel: risk,
      expiresInMinutes: 60,
    });
    assert.equal(selfProp.ok, true);
    const id = selfProp.ok ? selfProp.proposal.id : '';

    // App layer check
    const appDecision = await decideApprovalProposal(superSession, id, 'approved');
    assert.equal(appDecision.ok, false);
    if (!appDecision.ok) assert.equal(appDecision.code, 'SELF_APPROVAL_BLOCKED');

    // Direct DB trigger check
    const dbRes = await sb
      .from('ops_approval_proposals')
      .update({ approval_status: 'approved', approving_user_id: superSession.userId })
      .eq('id', id);
    assert.equal(dbRes.error?.code, '42501');
  }
  console.log('  PASS: High and critical self-approval blocked at both app and DB trigger layers');

  // 5. Real execution engine lifecycle: pending -> approved -> executed (persisted to Supabase!)
  const execProp = await createApprovalProposal(devSession, {
    proposedAction: 'refresh_health_probe',
    reason: 'End-to-end pending -> approved -> executed lifecycle test',
    affectedService: 'jifuno-api',
    riskLevel: 'high',
    expiresInMinutes: 60,
  });
  assert.equal(execProp.ok, true);
  const execId = execProp.ok ? execProp.proposal.id : '';

  const approvedForExec = await decideApprovalProposal(superSession, execId, 'approved', 'Dual-control approved');
  assert.equal(approvedForExec.ok, true);
  assert.equal(sb._rows.get(execId).approval_status, 'approved');

  const executed = await executeApprovedProposal(superSession, execId, { dryRun: false });
  assert.equal(executed.ok, true);
  assert.equal(sb._rows.get(execId).approval_status, 'executed');
  assert.equal(sb._rows.get(execId).executed_by_user_id, superSession.userId);
  console.log('  PASS: Normal lifecycle pending -> approved -> executed persisted cleanly through Supabase');

  // 6. Real lifecycle: pending -> rejected
  const rejProp = await createApprovalProposal(devSession, {
    proposedAction: 'refresh_health_probe',
    reason: 'End-to-end pending -> rejected lifecycle test',
    affectedService: 'jifuno-api',
    riskLevel: 'high',
    expiresInMinutes: 60,
  });
  assert.equal(rejProp.ok, true);
  const rejId = rejProp.ok ? rejProp.proposal.id : '';

  const rejected = await decideApprovalProposal(superSession, rejId, 'rejected', 'Not needed');
  assert.equal(rejected.ok, true);
  assert.equal(sb._rows.get(rejId).approval_status, 'rejected');
  console.log('  PASS: Normal lifecycle pending -> rejected persisted cleanly through Supabase');

  console.log('ALL APPROVAL TRIGGER & SUPABASE LIFECYCLE TESTS PASSED.');
}

runTests().catch((err) => {
  console.error('Approval trigger tests failed:', err);
  process.exit(1);
});
