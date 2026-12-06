/**
 * Jifuno Command Center — Backend Operations API & Security Tests
 *
 * Covers:
 * - Unauthenticated access rejection (401)
 * - Unauthorized regular learner rejection (403)
 * - Client-supplied role spoofing rejection (headers / body / metadata)
 * - Server-side 5-role verification (super_admin, admin, developer, support, viewer)
 * - Approval workflow authorization, forbidden auto-actions, expired & rejected immutability, dual control
 * - Sensitive data exposure prevention (no service_role keys, payment secrets, GitHub tokens, PIN hashes)
 * - CORS extension origin allowlist
 */

import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import { opsRouter } from '../server/ops/opsRouter.js';
import {
  OPS_ROLE_PERMISSIONS,
  mapDbRoleToOpsRole,
  maskEmail,
  maskPhone,
  setOpsAuthVerifierForTest,
  type OpsRole,
} from '../server/ops/opsAuth.js';
import {
  canExecuteProposal,
  createApprovalProposal,
  decideApprovalProposal,
  resetApprovalStoreForTest,
} from '../server/ops/opsApprovals.js';
import { getCorsMiddleware } from '../server/corsMiddleware.js';

process.env.NODE_ENV = 'test';

function makeTestSession(role: OpsRole, userId = `user-${role}`, email = `${role}@jifuno.ke`) {
  return {
    userId,
    email,
    displayName: `Test ${role}`,
    role,
    rawDbRole: role,
    permissions: OPS_ROLE_PERMISSIONS[role],
    supabaseClient: null,
  };
}

async function runTests() {
  console.log('Running Jifuno Command Center backend security & operations tests...');

  const app = express();
  app.use(getCorsMiddleware());
  app.use(express.json());
  app.use('/api/ops', opsRouter);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to bind test server');
  }
  const baseUrl = `http://127.0.0.1:${address.port}`;

  // Configure deterministic test auth verifier
  setOpsAuthVerifierForTest(async (token) => {
    if (token === 'expired-token') {
      return { ok: false, status: 401, code: 'SESSION_EXPIRED', error: 'Session expired' };
    }
    if (token === 'learner-token') {
      return {
        ok: false,
        status: 403,
        code: 'FORBIDDEN_NOT_TEAM_MEMBER',
        error: 'Access denied: authorized Jifuno operations team membership required.',
      };
    }
    if (token === 'audit-fallback-token') {
      const mockClient: any = {
        from(table: string) {
          return {
            select() {
              return {
                order() {
                  return {
                    async limit() {
                      if (table === 'admin_audit_logs') {
                        return { data: null, error: { code: '42P01', message: 'relation "admin_audit_logs" does not exist' } };
                      }
                      if (table === 'admin_audit_log') {
                        return {
                          data: [
                            {
                              id: 42,
                              actor_id: 'uid-owner',
                              action: 'user.search',
                              entity: 'user',
                              entity_id: null,
                              details: { query: 'ami' },
                              created_at: '2026-12-06T12:00:00.000Z',
                            },
                          ],
                          error: null,
                        };
                      }
                      return { data: [], error: null };
                    },
                  };
                },
              };
            },
          };
        },
      };
      return {
        ok: true,
        session: {
          ...makeTestSession('super_admin', 'uid-owner', 'owner@jifuno.ke'),
          supabaseClient: mockClient,
        },
      };
    }
    if (token.startsWith('role:')) {
      const [, roleStr, customId] = token.split(':');
      const role = roleStr as OpsRole;
      return {
        ok: true,
        session: makeTestSession(role, customId || `uid-${role}`, `${customId || role}@jifuno.ke`),
      };
    }
    return { ok: false, status: 401, code: 'UNAUTHENTICATED', error: 'Invalid token' };
  });

  try {
    // 1. Role mapping sanity
    assert.equal(mapDbRoleToOpsRole('super_admin'), 'super_admin');
    assert.equal(mapDbRoleToOpsRole('admin'), 'admin');
    assert.equal(mapDbRoleToOpsRole('content_editor'), 'developer');
    assert.equal(mapDbRoleToOpsRole('support'), 'support');
    assert.equal(mapDbRoleToOpsRole('viewer'), 'viewer');
    assert.equal(mapDbRoleToOpsRole('learner'), null);
    assert.equal(mapDbRoleToOpsRole('parent'), null);
    assert.equal(mapDbRoleToOpsRole('teacher'), null);
    assert.equal(maskEmail('amina.learner@jifuno.ke'), 'am***@jifuno.ke');
    assert.equal(maskPhone('254712345678'), '2547***678');
    assert.equal(maskPhone('0712345678'), '0712***678');
    console.log('  PASS: Role mapping, PII email & phone masking');

    // 2. Unauthenticated requests -> 401 across all endpoints
    const endpoints = [
      '/api/ops/session',
      '/api/ops/overview',
      '/api/ops/control-plane',
      '/api/ops/health',
      '/api/ops/health-monitor',
      '/api/ops/alerts',
      '/api/ops/incidents',
      '/api/ops/learners',
      '/api/ops/payments',
      '/api/ops/content',
      '/api/ops/audit-logs',
      '/api/ops/approvals',
    ];
    for (const ep of endpoints) {
      const res = await fetch(`${baseUrl}${ep}`);
      assert.equal(res.status, 401, `Expected 401 for unauthenticated GET ${ep}`);
    }
    console.log('  PASS: Unauthenticated requests rejected with 401 on all /api/ops/* endpoints');

    // 3. Expired session -> 401
    {
      const res = await fetch(`${baseUrl}/api/ops/overview`, {
        headers: { Authorization: 'Bearer expired-token' },
      });
      assert.equal(res.status, 401);
      const body = (await res.json()) as any;
      assert.equal(body.code, 'SESSION_EXPIRED');
    }
    console.log('  PASS: Expired session rejected with 401 SESSION_EXPIRED');

    // 4. Authenticated Jifuno learner + client role spoofing attempt -> 403
    {
      const res = await fetch(`${baseUrl}/api/ops/overview`, {
        headers: {
          Authorization: 'Bearer learner-token',
          'x-role': 'super_admin',
          'x-user-id': 'admin-override',
        },
      });
      assert.equal(res.status, 403);
      const body = (await res.json()) as any;
      assert.equal(body.code, 'FORBIDDEN_NOT_TEAM_MEMBER');
    }
    console.log('  PASS: Regular learner and spoofed role headers rejected with 403');

    // 5. Server-side RBAC enforcement per role
    {
      // Viewer can read overview, cannot read learners or audit-logs or propose approvals
      const ov = await fetch(`${baseUrl}/api/ops/overview`, {
        headers: { Authorization: 'Bearer role:viewer' },
      });
      assert.equal(ov.status, 200);
      const ovBody = (await ov.json()) as any;
      assert.equal(ovBody.learners.availability, 'unavailable');
      assert.equal(ovBody.learners.activeToday, null, 'Must never fabricate learner counts when disconnected');

      const lr = await fetch(`${baseUrl}/api/ops/learners`, {
        headers: { Authorization: 'Bearer role:viewer' },
      });
      assert.equal(lr.status, 403);

      const al = await fetch(`${baseUrl}/api/ops/audit-logs`, {
        headers: { Authorization: 'Bearer role:viewer' },
      });
      assert.equal(al.status, 403);

      const prop = await fetch(`${baseUrl}/api/ops/approvals`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer role:viewer',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          proposedAction: 'Clear stale cache',
          reason: 'Investigating stale curriculum payload',
          affectedService: 'jifuno-api',
          riskLevel: 'low',
        }),
      });
      assert.equal(prop.status, 403);

      // Support can access learners, cannot access audit-logs
      const supLr = await fetch(`${baseUrl}/api/ops/learners`, {
        headers: { Authorization: 'Bearer role:support' },
      });
      assert.equal(supLr.status, 200);

      const supAl = await fetch(`${baseUrl}/api/ops/audit-logs`, {
        headers: { Authorization: 'Bearer role:support' },
      });
      assert.equal(supAl.status, 403);

      // Developer can access audit-logs, cannot access learners
      const devAl = await fetch(`${baseUrl}/api/ops/audit-logs`, {
        headers: { Authorization: 'Bearer role:developer' },
      });
      assert.equal(devAl.status, 200);

      const devLr = await fetch(`${baseUrl}/api/ops/learners`, {
        headers: { Authorization: 'Bearer role:developer' },
      });
      assert.equal(devLr.status, 403);
    }
    console.log('  PASS: 5-role RBAC matrix enforced server-side');

    // 6. Approval workflow: forbidden actions, auto-execute block, authorization, dual control, rejected/expired immutability
    resetApprovalStoreForTest();
    {
      // Auto-execution attempt blocked
      const autoRes = await fetch(`${baseUrl}/api/ops/approvals`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer role:super_admin',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          proposedAction: 'Refresh cache',
          reason: 'Routine maintenance check',
          affectedService: 'jifuno-api',
          riskLevel: 'low',
          executeImmediately: true,
        }),
      });
      assert.equal(autoRes.status, 400);

      // Forbidden destructive actions blocked
      for (const forbidden of [
        'DROP TABLE profiles',
        'delete account for learner 123',
        'execute payment refund via mpesa',
        'auto-deploy main branch to production',
      ]) {
        const res = await fetch(`${baseUrl}/api/ops/approvals`, {
          method: 'POST',
          headers: {
            Authorization: 'Bearer role:super_admin',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            proposedAction: forbidden,
            reason: 'Testing safety block enforcement',
            affectedService: 'jifuno-api',
            riskLevel: 'critical',
          }),
        });
        assert.equal(res.status, 400, `Expected 400 for forbidden action: ${forbidden}`);
      }

      // Developer creates a critical proposal
      const createRes = await fetch(`${baseUrl}/api/ops/approvals`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer role:developer:dev1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          proposedAction: 'Pause nightly AI question generation job',
          reason: 'Elevated Gemini API latency observed in health telemetry',
          affectedService: 'ai-question-generation',
          riskLevel: 'critical',
          expiresInMinutes: 30,
        }),
      });
      assert.equal(createRes.status, 201);
      const { proposal } = (await createRes.json()) as any;
      assert.equal(proposal.approvalStatus, 'pending');

      // Developer cannot approve their own proposal (403)
      const devApprove = await fetch(`${baseUrl}/api/ops/approvals/${proposal.id}/decision`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer role:developer:dev1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ decision: 'approved' }),
      });
      assert.equal(devApprove.status, 403);

      // Admin cannot approve critical risk (requires Super Admin)
      const adminApprove = await fetch(`${baseUrl}/api/ops/approvals/${proposal.id}/decision`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer role:admin:adm1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ decision: 'approved' }),
      });
      assert.equal(adminApprove.status, 403);

      // Super Admin rejects proposal -> cannot later be approved or executed
      const rejectRes = await fetch(`${baseUrl}/api/ops/approvals/${proposal.id}/decision`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer role:super_admin:owner1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ decision: 'rejected', decisionNote: 'Latency already recovered' }),
      });
      assert.equal(rejectRes.status, 200);
      const rejectedBody = (await rejectRes.json()) as any;
      assert.equal(rejectedBody.proposal.approvalStatus, 'rejected');
      assert.equal(canExecuteProposal(rejectedBody.proposal), false);

      // Re-approving a rejected proposal -> 409 Conflict
      const reApprove = await fetch(`${baseUrl}/api/ops/approvals/${proposal.id}/decision`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer role:super_admin:owner1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ decision: 'approved' }),
      });
      assert.equal(reApprove.status, 409);

      // Expired proposal cannot be approved or executed
      const t0 = Date.now();
      const created = await createApprovalProposal(
        makeTestSession('developer', 'dev2'),
        {
          proposedAction: 'Toggle maintenance banner',
          reason: 'Planned maintenance window check',
          affectedService: 'web-app',
          riskLevel: 'medium',
          expiresInMinutes: 5,
        },
        t0
      );
      assert.equal(created.ok, true);
      if (created.ok) {
        const afterExpiry = t0 + 10 * 60_000;
        const expiredDecision = await decideApprovalProposal(
          makeTestSession('super_admin', 'owner1'),
          created.proposal.id,
          'approved',
          undefined,
          afterExpiry
        );
        assert.equal(expiredDecision.ok, false);
        if (!expiredDecision.ok) {
          assert.equal(expiredDecision.code, 'PROPOSAL_EXPIRED');
        }
        assert.equal(canExecuteProposal(created.proposal, afterExpiry), false);
      }
    }
    console.log('  PASS: Approval authorization, forbidden actions, and rejected/expired immutability');

    // 7. Phase 2: Incident management, alert acknowledgment, and approved safe-runbook execution
    {
      // Viewer cannot create incidents (403)
      const viewerInc = await fetch(`${baseUrl}/api/ops/incidents`, {
        method: 'POST',
        headers: { Authorization: 'Bearer role:viewer', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Test incident',
          summary: 'Unauthorized viewer attempt',
          severity: 'sev3',
          affectedService: 'jifuno-api',
        }),
      });
      assert.equal(viewerInc.status, 403);

      // Developer creates & resolves an incident
      const createInc = await fetch(`${baseUrl}/api/ops/incidents`, {
        method: 'POST',
        headers: { Authorization: 'Bearer role:developer', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Elevated Supabase latency',
          summary: 'P95 latency briefly rose above 800ms',
          severity: 'sev3',
          affectedService: 'supabase-db',
        }),
      });
      assert.equal(createInc.status, 201);
      const { incident } = (await createInc.json()) as any;
      assert.equal(incident.status, 'investigating');

      const resolveInc = await fetch(`${baseUrl}/api/ops/incidents/${incident.id}`, {
        method: 'PATCH',
        headers: { Authorization: 'Bearer role:developer', 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'resolved' }),
      });
      assert.equal(resolveInc.status, 200);
      const resolvedInc = (await resolveInc.json()) as any;
      assert.equal(resolvedInc.incident.status, 'resolved');

      // Support can acknowledge an alert
      const ackRes = await fetch(`${baseUrl}/api/ops/alerts/runtime-5xx-spike/acknowledge`, {
        method: 'POST',
        headers: { Authorization: 'Bearer role:support' },
      });
      assert.equal(ackRes.status, 200);

      // Safe runbook execution: pending proposal cannot execute -> approved can dry-run & execute -> second execute blocked (409)
      const rbCreate = await fetch(`${baseUrl}/api/ops/approvals`, {
        method: 'POST',
        headers: { Authorization: 'Bearer role:developer:dev9', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          proposedAction: 'refresh_health_probe',
          reason: 'Verify runtime health snapshot after incident resolution',
          affectedService: 'jifuno-api',
          riskLevel: 'low',
          expiresInMinutes: 30,
        }),
      });
      assert.equal(rbCreate.status, 201);
      const { proposal: rbProp } = (await rbCreate.json()) as any;

      // Executing before approval -> 409
      const preExec = await fetch(`${baseUrl}/api/ops/approvals/${rbProp.id}/execute`, {
        method: 'POST',
        headers: { Authorization: 'Bearer role:super_admin:owner1', 'Content-Type': 'application/json' },
        body: JSON.stringify({ dryRun: false }),
      });
      assert.equal(preExec.status, 409);

      // Approve as Super Admin
      const rbApprove = await fetch(`${baseUrl}/api/ops/approvals/${rbProp.id}/decision`, {
        method: 'POST',
        headers: { Authorization: 'Bearer role:super_admin:owner1', 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision: 'approved' }),
      });
      assert.equal(rbApprove.status, 200);

      // Dry-run preview succeeds without changing status
      const dryRunRes = await fetch(`${baseUrl}/api/ops/approvals/${rbProp.id}/execute`, {
        method: 'POST',
        headers: { Authorization: 'Bearer role:super_admin:owner1', 'Content-Type': 'application/json' },
        body: JSON.stringify({ dryRun: true }),
      });
      assert.equal(dryRunRes.status, 200);
      const dryBody = (await dryRunRes.json()) as any;
      assert.equal(dryBody.dryRun, true);
      assert.equal(dryBody.proposal.approvalStatus, 'approved');

      // Execute once -> 200 & status becomes 'executed'
      const execRes = await fetch(`${baseUrl}/api/ops/approvals/${rbProp.id}/execute`, {
        method: 'POST',
        headers: { Authorization: 'Bearer role:super_admin:owner1', 'Content-Type': 'application/json' },
        body: JSON.stringify({ dryRun: false }),
      });
      assert.equal(execRes.status, 200);
      const execBody = (await execRes.json()) as any;
      assert.equal(execBody.proposal.approvalStatus, 'executed');

      // Execute a second time -> 409 (idempotent protection)
      const dupExec = await fetch(`${baseUrl}/api/ops/approvals/${rbProp.id}/execute`, {
        method: 'POST',
        headers: { Authorization: 'Bearer role:super_admin:owner1', 'Content-Type': 'application/json' },
        body: JSON.stringify({ dryRun: false }),
      });
      assert.equal(dupExec.status, 409);
    }
    console.log('  PASS: Phase 2 incidents, alert ack, and approved safe-runbook dry-run/execution');

    // 8. Phase 3: Payments RBAC, Content, Report Triage & Health Monitor
    {
      // Viewer & Developer cannot access /api/ops/payments (403)
      const viewerPay = await fetch(`${baseUrl}/api/ops/payments`, {
        headers: { Authorization: 'Bearer role:viewer' },
      });
      assert.equal(viewerPay.status, 403);

      const devPay = await fetch(`${baseUrl}/api/ops/payments`, {
        headers: { Authorization: 'Bearer role:developer' },
      });
      assert.equal(devPay.status, 403);

      // Support can read /api/ops/payments and gets honest unavailable state when disconnected
      const supPay = await fetch(`${baseUrl}/api/ops/payments`, {
        headers: { Authorization: 'Bearer role:support' },
      });
      assert.equal(supPay.status, 200);
      const payBody = (await supPay.json()) as any;
      assert.equal(payBody.availability, 'unavailable');
      assert.equal(payBody.summary.revenue30dKes, null);

      // Content & Health Monitor accessible to verified team roles
      const contentRes = await fetch(`${baseUrl}/api/ops/content`, {
        headers: { Authorization: 'Bearer role:viewer' },
      });
      assert.equal(contentRes.status, 200);

      const hmRes = await fetch(`${baseUrl}/api/ops/health-monitor`, {
        headers: { Authorization: 'Bearer role:viewer' },
      });
      assert.equal(hmRes.status, 200);

      const cpRes = await fetch(`${baseUrl}/api/ops/control-plane`, {
        headers: { Authorization: 'Bearer role:super_admin' },
      });
      assert.equal(cpRes.status, 200);
      const cpBody = (await cpRes.json()) as any;
      assert.equal(cpBody.guardrails.autoDbMutationsBlocked, true);
      assert.equal(cpBody.guardrails.autoPaymentsBlocked, true);
      assert.ok(Array.isArray(cpBody.capabilities) && cpBody.capabilities.length >= 4);

      // Viewer cannot triage problem reports (403); invalid status rejected (400)
      const viewerTriage = await fetch(`${baseUrl}/api/ops/reports/rep-1`, {
        method: 'PATCH',
        headers: { Authorization: 'Bearer role:viewer', 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'RESOLVED' }),
      });
      assert.equal(viewerTriage.status, 403);

      const badStatus = await fetch(`${baseUrl}/api/ops/reports/rep-1`, {
        method: 'PATCH',
        headers: { Authorization: 'Bearer role:support', 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'INVALID' }),
      });
      assert.equal(badStatus.status, 400);

      // Audit logs gracefully fall back to public.admin_audit_log when admin_audit_logs/view are absent
      const fallbackAudit = await fetch(`${baseUrl}/api/ops/audit-logs`, {
        headers: { Authorization: 'Bearer audit-fallback-token' },
      });
      assert.equal(fallbackAudit.status, 200);
      const fallbackBody = (await fallbackAudit.json()) as any;
      assert.equal(fallbackBody.availability, 'connected');
      assert.equal(fallbackBody.source, 'admin_audit_log');
      assert.equal(fallbackBody.items.length, 1);
      assert.equal(fallbackBody.items[0].action, 'user.search');
    }
    console.log('  PASS: Phase 3 payments RBAC, content, report triage, health-monitor & audit-log fallback');

    // 9. Sensitive data exposure check across responses
    {
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'secret-service-role-sentinel-999';
      process.env.MPESA_CONSUMER_SECRET = 'secret-mpesa-sentinel-888';
      process.env.GITHUB_TOKEN = 'ghp_secretSentinelToken777';

      for (const ep of ['/api/ops/session', '/api/ops/overview', '/api/ops/health', '/api/ops/health-monitor', '/api/ops/payments', '/api/ops/content', '/api/ops/alerts', '/api/ops/incidents', '/api/ops/audit-logs']) {
        const res = await fetch(`${baseUrl}${ep}`, {
          headers: { Authorization: 'Bearer role:super_admin' },
        });
        const text = await res.text();
        assert.ok(!text.includes('secret-service-role-sentinel-999'), `Service role key leaked in ${ep}`);
        assert.ok(!text.includes('secret-mpesa-sentinel-888'), `M-Pesa secret leaked in ${ep}`);
        assert.ok(!text.includes('ghp_secretSentinelToken777'), `GitHub token leaked in ${ep}`);
        assert.ok(!text.includes('parentPinHash'), `PIN hash leaked in ${ep}`);
      }
    }
    console.log('  PASS: Zero sensitive secrets or credentials exposed in /api/ops/* responses');

    console.log('ALL JIFUNO COMMAND CENTER BACKEND TESTS PASSED.');
  } finally {
    setOpsAuthVerifierForTest(null);
    resetApprovalStoreForTest();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

runTests().catch((err) => {
  console.error('Command Center backend tests failed:', err);
  process.exit(1);
});
