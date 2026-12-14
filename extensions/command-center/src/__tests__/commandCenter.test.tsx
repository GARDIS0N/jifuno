import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { App } from '../App';
import { ApprovalsView } from '../views/ApprovalsView';
import { OverviewView } from '../views/OverviewView';
import { ControlPlaneView } from '../views/ControlPlaneView';
import { PaymentsView } from '../views/PaymentsView';
import { ContentView } from '../views/ContentView';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { sanitizeLogText } from '../lib/logger';
import type {
  ApprovalProposal,
  OpsOverviewResponse,
  OpsPermissions,
  OpsSessionUser,
} from '../types/ops';
import type { VerifiedAuthState } from '../lib/auth';

const SUPER_ADMIN_PERMS: OpsPermissions = {
  canViewOverview: true,
  canViewHealth: true,
  canViewAlerts: true,
  canViewIncidents: true,
  canSearchLearners: true,
  canViewAuditLogs: true,
  canProposeApprovals: true,
  canDecideApprovals: true,
  canDecideCriticalApprovals: true,
};

const VIEWER_PERMS: OpsPermissions = {
  canViewOverview: true,
  canViewHealth: true,
  canViewAlerts: true,
  canViewIncidents: true,
  canSearchLearners: false,
  canViewAuditLogs: false,
  canProposeApprovals: false,
  canDecideApprovals: false,
  canDecideCriticalApprovals: false,
};

function makeAuthState(role: OpsSessionUser['role'], permissions: OpsPermissions): VerifiedAuthState {
  return {
    accessToken: 'test-valid-jwt',
    expiresAt: Date.now() + 3600_000,
    session: {
      authenticated: true,
      user: {
        id: `uid-${role}`,
        email: `${role}@jifuno.ke`,
        displayName: `Jifuno ${role}`,
        role,
        rawDbRole: role,
      },
      permissions,
      serverTime: new Date().toISOString(),
    },
  };
}

describe('Jifuno Command Center Extension — Security, Auth & UI Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates Manifest V3 uses least-privilege permissions and no forbidden permissions', () => {
    const manifestPath = path.resolve(__dirname, '../../public/manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    expect(manifest.manifest_version).toBe(3);
    expect(manifest.side_panel?.default_path).toBe('sidepanel.html');
    expect(manifest.permissions).toEqual(['sidePanel', 'storage']);
    expect(manifest.permissions).not.toContain('tabs');
    expect(manifest.permissions).not.toContain('cookies');
    expect(manifest.permissions).not.toContain('webRequest');
    expect(manifest.host_permissions).not.toContain('<all_urls>');
    expect(manifest.host_permissions).not.toContain('https://*.vercel.app/*');
    expect(manifest.host_permissions).not.toContain('https://*.supabase.co/*');
    expect(manifest.host_permissions).toContain('https://jifuno.com/*');
    expect(manifest.host_permissions).toContain('https://www.jifuno.com/*');
    expect(manifest.host_permissions).toContain('https://jifuno.vercel.app/*');
    expect(manifest.host_permissions).toContain('https://gvddvgscydjzpqffwxrn.supabase.co/*');
    expect(manifest.host_permissions).toContain('https://hmbpethyexejjvvizqpo.supabase.co/*');
  });

  it('stores auth tokens in chrome.storage.session and never chrome.storage.local or sync', async () => {
    const authSrc = fs.readFileSync(path.resolve(__dirname, '../lib/auth.ts'), 'utf8');
    expect(authSrc).toContain('chrome.storage?.session');
    expect(authSrc).toContain('chrome.storage.session.set');
    expect(authSrc).not.toContain('chrome.storage.local');
    expect(authSrc).not.toContain('chrome.storage.sync');
    expect(authSrc).not.toContain('localStorage');

    const store: Record<string, string> = {};
    const prevChrome = (globalThis as any).chrome;
    (globalThis as any).chrome = {
      storage: {
        session: {
          get: vi.fn(async (k: string) => ({ [k]: store[k] })),
          set: vi.fn(async (obj: Record<string, string>) => Object.assign(store, obj)),
          remove: vi.fn(async (k: string) => { delete store[k]; }),
        },
      },
    };
    try {
      const { createSessionTokenStorage } = await import('../lib/auth');
      const adapter = createSessionTokenStorage();
      await adapter.setItem('tok', 'secret-jwt');
      expect(await adapter.getItem('tok')).toBe('secret-jwt');
      await adapter.removeItem('tok');
      expect(await adapter.getItem('tok')).toBeNull();
    } finally {
      (globalThis as any).chrome = prevChrome;
    }
  });

  it('contains zero service-role keys, payment secrets, or GitHub tokens in extension source', () => {
    const srcRoot = path.resolve(__dirname, '..');
    const filesToCheck = ['App.tsx', 'lib/auth.ts', 'lib/apiClient.ts', 'lib/storage.ts'];
    for (const rel of filesToCheck) {
      const content = fs.readFileSync(path.join(srcRoot, rel), 'utf8');
      expect(content).not.toMatch(/SUPABASE_SERVICE_ROLE_KEY/);
      expect(content).not.toMatch(/MPESA_CONSUMER_SECRET/);
      expect(content).not.toMatch(/ghp_[A-Za-z0-9]{20,}/);
    }
  });

  it('renders login screen when unauthenticated and requires team verification', () => {
    render(
      <App
        initialAuthState={null}
        initialConfig={{
          apiBaseUrl: 'http://localhost:3000',
          supabaseUrl: 'https://example.supabase.co',
          supabaseAnonKey: 'public-anon-key',
        }}
      />
    );

    expect(screen.getByText('Jifuno Command Center')).toBeInTheDocument();
    expect(screen.getByText('Team Operator Sign-In')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In to Command Center/i })).toBeInTheDocument();
  });

  it('shows loading state and then honest Not Connected state when overview telemetry is unavailable', () => {
    const { rerender } = render(
      <OverviewView
        data={null}
        loading={true}
        error={null}
        onRefresh={() => {}}
        onNavigateApprovals={() => {}}
      />
    );
    expect(screen.getByLabelText('Loading operational data')).toBeInTheDocument();

    const unavailableOverview: OpsOverviewResponse = {
      timestamp: new Date().toISOString(),
      availability: 'partial',
      platformStatus: 'unavailable',
      authStatus: { status: 'verified', provider: 'supabase_auth', operatorRole: 'super_admin' },
      databaseStatus: { status: 'unavailable', latencyMs: null },
      learners: {
        availability: 'unavailable',
        reason: 'Supabase RPC not configured in local mode.',
        activeToday: null,
        active7d: null,
        active30d: null,
        totalRegistered: null,
        totalParents: null,
        d1RetentionPct: null,
        d7RetentionPct: null,
      },
      apiErrors: {
        availability: 'connected',
        windowSeconds: 300,
        windowRequests: 12,
        serverErrors5xx: 0,
        errorRatePct: 0,
        avgLatencyMs: 24,
        lifetime4xx: 0,
        lifetime5xx: 0,
      },
      alerts: { criticalCount: 0, openReports: null, failedPayments7d: null },
      approvals: { pendingCount: 0, totalCount: 0, persistence: 'memory_ephemeral' },
    };

    rerender(
      <OverviewView
        data={unavailableOverview}
        loading={false}
        error={null}
        onRefresh={() => {}}
        onNavigateApprovals={() => {}}
      />
    );

    expect(screen.getByText('Database Telemetry Not Connected')).toBeInTheDocument();
    expect(screen.getAllByText('Not connected').length).toBeGreaterThanOrEqual(2);
  });

  it('displays error banner with retry button on API failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ error: 'Upstream metrics store timed out' }),
      })
    );

    render(
      <App
        initialAuthState={makeAuthState('super_admin', SUPER_ADMIN_PERMS)}
        initialConfig={{
          apiBaseUrl: 'http://localhost:3000',
          supabaseUrl: 'https://example.supabase.co',
          supabaseAnonKey: 'public-anon-key',
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Upstream metrics store timed out');
    });
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('automatically returns to login with expired-session warning on HTTP 401', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ code: 'SESSION_EXPIRED', error: 'Session is invalid or expired.' }),
      })
    );

    render(
      <App
        initialAuthState={makeAuthState('admin', SUPER_ADMIN_PERMS)}
        initialConfig={{
          apiBaseUrl: 'http://localhost:3000',
          supabaseUrl: 'https://example.supabase.co',
          supabaseAnonKey: 'public-anon-key',
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Team Operator Sign-In')).toBeInTheDocument();
      expect(screen.getByRole('alert')).toHaveTextContent(/session has expired/i);
    });
  });

  it('gates restricted views (Learners & Audit Logs) for Viewer role', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          timestamp: new Date().toISOString(),
          availability: 'partial',
          platformStatus: 'operational',
          authStatus: { status: 'verified', provider: 'supabase_auth', operatorRole: 'viewer' },
          databaseStatus: { status: 'connected', latencyMs: 12 },
          learners: {
            availability: 'connected',
            activeToday: 10,
            active7d: 40,
            active30d: 90,
            totalRegistered: 200,
            totalParents: 50,
            d1RetentionPct: 45,
            d7RetentionPct: 30,
          },
          apiErrors: {
            availability: 'connected',
            windowSeconds: 300,
            windowRequests: 10,
            serverErrors5xx: 0,
            errorRatePct: 0,
            avgLatencyMs: 15,
            lifetime4xx: 0,
            lifetime5xx: 0,
          },
          alerts: { criticalCount: 0, openReports: 0, failedPayments7d: 0 },
          approvals: { pendingCount: 0, totalCount: 0, persistence: 'memory_ephemeral' },
        }),
      })
    );

    render(
      <App
        initialAuthState={makeAuthState('viewer', VIEWER_PERMS)}
        initialConfig={{
          apiBaseUrl: 'http://localhost:3000',
          supabaseUrl: 'https://example.supabase.co',
          supabaseAnonKey: 'public-anon-key',
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Learners' }));
    expect(screen.getByText('Insufficient Permissions')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Audit Logs' }));
    expect(screen.getByText('Insufficient Permissions')).toBeInTheDocument();
  });

  it('enforces approval UI authorization and never exposes approve controls on rejected or expired proposals', () => {
    const proposals: ApprovalProposal[] = [
      {
        id: 'p-expired',
        proposedAction: 'Flush stale curriculum cache',
        reason: 'Old proposal past expiry',
        affectedService: 'jifuno-api',
        riskLevel: 'low',
        initiatingUserId: 'uid-dev',
        initiatingUserEmail: 'dev@jifuno.ke',
        approvalStatus: 'expired',
        approvingUserId: null,
        approvingUserEmail: null,
        decisionNote: null,
        createdAt: new Date(Date.now() - 7200_000).toISOString(),
        expiresAt: new Date(Date.now() - 3600_000).toISOString(),
        decidedAt: null,
      },
      {
        id: 'p-rejected',
        proposedAction: 'Pause weekly summary job',
        reason: 'Investigating email bounce',
        affectedService: 'cron-jobs',
        riskLevel: 'medium',
        initiatingUserId: 'uid-dev',
        initiatingUserEmail: 'dev@jifuno.ke',
        approvalStatus: 'rejected',
        approvingUserId: 'uid-super_admin',
        approvingUserEmail: 'owner@jifuno.ke',
        decisionNote: 'No longer needed',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 3600_000).toISOString(),
        decidedAt: new Date().toISOString(),
      },
    ];

    render(
      <ApprovalsView
        user={{
          id: 'uid-super_admin',
          email: 'owner@jifuno.ke',
          displayName: 'Owner',
          role: 'super_admin',
          rawDbRole: 'super_admin',
        }}
        permissions={SUPER_ADMIN_PERMS}
        data={{
          timestamp: new Date().toISOString(),
          availability: 'partial',
          persistence: 'memory_ephemeral',
          items: proposals,
        }}
        loading={false}
        error={null}
        onRefresh={() => {}}
        onCreateProposal={async () => {}}
        onDecideProposal={async () => {}}
      />
    );

    expect(screen.getByText('Expired')).toBeInTheDocument();
    expect(screen.getByText('Rejected')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Execute Safe Runbook' })).not.toBeInTheDocument();
  });

  it('shows Dry Run Preview and Execute Safe Runbook controls only on approved proposals for approvers', async () => {
    const onExecute = vi.fn().mockResolvedValue({
      dryRun: true,
      summary: '[DRY RUN] Will collect runtime health snapshot.',
    });

    const approvedProposal: ApprovalProposal = {
      id: 'p-approved',
      proposedAction: 'refresh_health_probe',
      reason: 'Post-incident verification',
      affectedService: 'jifuno-api',
      riskLevel: 'low',
      initiatingUserId: 'uid-dev',
      initiatingUserEmail: 'dev@jifuno.ke',
      approvalStatus: 'approved',
      approvingUserId: 'uid-super_admin',
      approvingUserEmail: 'owner@jifuno.ke',
      decisionNote: 'Approved for diagnostic check',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 3600_000).toISOString(),
      decidedAt: new Date().toISOString(),
    };

    render(
      <ApprovalsView
        user={{
          id: 'uid-super_admin',
          email: 'owner@jifuno.ke',
          displayName: 'Owner',
          role: 'super_admin',
          rawDbRole: 'super_admin',
        }}
        permissions={SUPER_ADMIN_PERMS}
        data={{
          timestamp: new Date().toISOString(),
          availability: 'partial',
          persistence: 'memory_ephemeral',
          items: [approvedProposal],
        }}
        loading={false}
        error={null}
        onRefresh={() => {}}
        onCreateProposal={async () => {}}
        onDecideProposal={async () => {}}
        onExecuteProposal={onExecute}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Dry Run Preview' }));
    await waitFor(() => {
      expect(onExecute).toHaveBeenCalledWith('p-approved', true);
      expect(screen.getByText('[DRY RUN] Will collect runtime health snapshot.')).toBeInTheDocument();
    });
  });

  it('enforces read-only PaymentsView RBAC and shows honest Not Connected state', () => {
    const { rerender } = render(
      <PaymentsView
        permissions={{ ...VIEWER_PERMS, canViewPayments: false }}
        data={null}
        loading={false}
        error={null}
        onRefresh={() => {}}
      />
    );
    expect(screen.getByText('Insufficient Permissions')).toBeInTheDocument();

    rerender(
      <PaymentsView
        permissions={{ ...SUPER_ADMIN_PERMS, canViewPayments: true }}
        data={{
          timestamp: new Date().toISOString(),
          availability: 'unavailable',
          note: 'Supabase not connected.',
          summary: {
            activeSubscriptions: null,
            trialingSubscriptions: null,
            revenue30dKes: null,
            failedPayments7d: null,
          },
          transactions: [],
        }}
        loading={false}
        error={null}
        onRefresh={() => {}}
      />
    );
    expect(screen.getByText('Payment Telemetry Not Connected')).toBeInTheDocument();
  });

  it('renders ContentView problem report triage actions for authorized roles', async () => {
    const onTriage = vi.fn().mockResolvedValue(undefined);
    render(
      <ContentView
        permissions={{ ...SUPER_ADMIN_PERMS, canTriageReports: true }}
        data={{
          timestamp: new Date().toISOString(),
          availability: 'connected',
          hardestQuestions: [],
          lessonCompletion: [],
          openReports: [
            {
              reportId: 'rep-101',
              questionId: 'q-math-1',
              prompt: 'What is 7 x 8?',
              note: 'Typo in option B',
              status: 'OPEN',
              createdAt: new Date().toISOString(),
            },
          ],
        }}
        loading={false}
        error={null}
        onRefresh={() => {}}
        onTriageReport={onTriage}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'RESOLVED' }));
    await waitFor(() => {
      expect(onTriage).toHaveBeenCalledWith('rep-101', 'RESOLVED');
    });
  });

  it('scrubs Bearer tokens, JWTs, and emails in diagnostic logs and recovers via ErrorBoundary', () => {
    const cleaned = sanitizeLogText(
      'Auth failed for owner@jifuno.ke with Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig12345'
    );
    expect(cleaned).not.toContain('owner@jifuno.ke');
    expect(cleaned).not.toContain('eyJhbGciOiJIUzI1NiJ9');
    expect(cleaned).toContain('[EMAIL_REDACTED]');
    expect(cleaned).toContain('[REDACTED]');

    const Boom = () => {
      throw new Error('Simulated render crash');
    };
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>
    );
    expect(screen.getByText('Command Center Error')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Recover View/i })).toBeInTheDocument();
    spy.mockRestore();
  });

  it('renders ControlPlaneView capabilities, guardrails, and allowlisted runbooks', () => {
    render(
      <ControlPlaneView
        data={{
          timestamp: new Date().toISOString(),
          availability: 'connected',
          operator: { role: 'super_admin', canApprove: true, canExecuteSafeRunbooks: true },
          capabilities: [
            { id: 'ops-api', name: 'Operations API (/api/ops/*)', status: 'operational', scope: '12 RBAC endpoints' },
          ],
          summary: {
            pendingApprovalsCount: 1,
            executedRunbooksCount: 2,
            activeIncidentsCount: 0,
            safeRunbooks: [{ id: 'refresh_health_probe', description: 'Run non-destructive health probe' }],
          },
          recentExecutions: [],
          guardrails: {
            autoDbMutationsBlocked: true,
            autoPaymentsBlocked: true,
            autoAccountDeletionBlocked: true,
            autoDeployBlocked: true,
          },
        }}
        loading={false}
        error={null}
        onRefresh={() => {}}
        onNavigateApprovals={() => {}}
      />
    );
    expect(screen.getByText('Control Plane')).toBeInTheDocument();
    expect(screen.getByText('Operations API (/api/ops/*)')).toBeInTheDocument();
    expect(screen.getByText('refresh_health_probe')).toBeInTheDocument();
    expect(screen.getByText('Enforced Production Guardrails')).toBeInTheDocument();
  });

  it('triggers Emergency STOP from ControlPlaneView and shows Resume only for Super Admin when stopped', async () => {
    const onStop = vi.fn().mockResolvedValue(undefined);
    const onResume = vi.fn().mockResolvedValue(undefined);

    const baseCp = {
      timestamp: new Date().toISOString(),
      availability: 'connected' as const,
      operator: { role: 'super_admin' as const, canApprove: true, canExecuteSafeRunbooks: true },
      capabilities: [],
      summary: {
        pendingApprovalsCount: 0,
        executedRunbooksCount: 0,
        activeIncidentsCount: 0,
        safeRunbooks: [],
      },
      recentExecutions: [],
      guardrails: {
        autoDbMutationsBlocked: true,
        autoPaymentsBlocked: true,
        autoAccountDeletionBlocked: true,
        autoDeployBlocked: true,
      },
    };

    const { rerender } = render(
      <ControlPlaneView
        permissions={SUPER_ADMIN_PERMS}
        data={{
          ...baseCp,
          engine: {
            agentStatus: 'idle',
            emergencyStop: false,
            emergencyStopReason: null,
            emergencyStoppedBy: null,
            emergencyStoppedAt: null,
            activeTask: null,
            counts: { total: 0, pending: 0, retryPending: 0, awaitingApproval: 0, completed: 0, failed: 0, cancelled: 0 },
            capabilities: [],
            recentTasks: [],
            failedTasks: [],
          },
        }}
        loading={false}
        error={null}
        onRefresh={() => {}}
        onNavigateApprovals={() => {}}
        onEmergencyStop={onStop}
        onResumeEngine={onResume}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Emergency STOP/i }));
    await waitFor(() => expect(onStop).toHaveBeenCalledTimes(1));

    rerender(
      <ControlPlaneView
        permissions={SUPER_ADMIN_PERMS}
        data={{
          ...baseCp,
          engine: {
            agentStatus: 'stopped',
            emergencyStop: true,
            emergencyStopReason: 'Manual safety halt',
            emergencyStoppedBy: 'owner@jifuno.ke',
            emergencyStoppedAt: new Date().toISOString(),
            activeTask: null,
            counts: { total: 0, pending: 0, retryPending: 0, awaitingApproval: 0, completed: 0, failed: 0, cancelled: 0 },
            capabilities: [],
            recentTasks: [],
            failedTasks: [],
          },
        }}
        loading={false}
        error={null}
        onRefresh={() => {}}
        onNavigateApprovals={() => {}}
        onEmergencyStop={onStop}
        onResumeEngine={onResume}
      />
    );

    expect(screen.getByText('EMERGENCY STOP ACTIVE')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Resume Engine/i }));
    await waitFor(() => expect(onResume).toHaveBeenCalledTimes(1));
  });
});
