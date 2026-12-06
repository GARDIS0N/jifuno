import { useCallback, useEffect, useState } from 'react';
import type {
  ApprovalRiskLevel,
  CommandCenterConfig,
  NavSectionId,
  OpsAlertsResponse,
  OpsApprovalsResponse,
  OpsAuditLogsResponse,
  OpsContentResponse,
  OpsControlPlaneResponse,
  OpsHealthMonitorResponse,
  OpsHealthResponse,
  OpsIncidentsResponse,
  OpsLearnersResponse,
  OpsOverviewResponse,
  OpsPaymentsResponse,
} from './types/ops';
import { DEFAULT_CONFIG, loadConfig, saveConfig } from './lib/storage';
import {
  restoreAndVerifySession,
  signInAndVerifyTeam,
  signOutCommandCenter,
  type VerifiedAuthState,
} from './lib/auth';
import { opsFetch } from './lib/apiClient';
import { LoginView } from './components/LoginView';
import { SidebarNav } from './components/SidebarNav';
import { OverviewView } from './views/OverviewView';
import { ControlPlaneView } from './views/ControlPlaneView';
import { SystemHealthView } from './views/SystemHealthView';
import { LearnersView } from './views/LearnersView';
import { PaymentsView } from './views/PaymentsView';
import { ContentView } from './views/ContentView';
import { AlertsView } from './views/AlertsView';
import { IncidentsView } from './views/IncidentsView';
import { ApprovalsView } from './views/ApprovalsView';
import { AuditLogsView } from './views/AuditLogsView';
import { SettingsView } from './views/SettingsView';

export interface AppProps {
  initialAuthState?: VerifiedAuthState | null;
  initialConfig?: CommandCenterConfig;
}

export function App({ initialAuthState, initialConfig }: AppProps = {}) {
  const [config, setConfig] = useState<CommandCenterConfig>(initialConfig ?? DEFAULT_CONFIG);
  const [authState, setAuthState] = useState<VerifiedAuthState | null>(initialAuthState ?? null);
  const [bootstrapping, setBootstrapping] = useState(initialAuthState === undefined);
  const [authLoading, setAuthLoading] = useState(false);
  const [authBanner, setAuthBanner] = useState<{ message: string; tone: 'error' | 'warning' } | null>(null);

  const [activeNav, setActiveNav] = useState<NavSectionId>('overview');
  const [autoRefreshSec, setAutoRefreshSec] = useState<number>(initialConfig?.autoRefreshSec ?? 0);
  const [slowResponse, setSlowResponse] = useState(false);

  // Section data & states
  const [overview, setOverview] = useState<OpsOverviewResponse | null>(null);
  const [controlPlane, setControlPlane] = useState<OpsControlPlaneResponse | null>(null);
  const [health, setHealth] = useState<OpsHealthResponse | null>(null);
  const [healthMonitor, setHealthMonitor] = useState<OpsHealthMonitorResponse | null>(null);
  const [alerts, setAlerts] = useState<OpsAlertsResponse | null>(null);
  const [incidents, setIncidents] = useState<OpsIncidentsResponse | null>(null);
  const [learners, setLearners] = useState<OpsLearnersResponse | null>(null);
  const [payments, setPayments] = useState<OpsPaymentsResponse | null>(null);
  const [content, setContent] = useState<OpsContentResponse | null>(null);
  const [approvals, setApprovals] = useState<OpsApprovalsResponse | null>(null);
  const [auditLogs, setAuditLogs] = useState<OpsAuditLogsResponse | null>(null);

  const [sectionLoading, setSectionLoading] = useState(false);
  const [sectionError, setSectionError] = useState<string | null>(null);

  const handleSessionExpired = useCallback(() => {
    setAuthState(null);
    setAuthBanner({
      tone: 'warning',
      message: 'Your session has expired. Please sign in again to continue.',
    });
  }, []);

  // Bootstrap config & existing verified session
  useEffect(() => {
    if (initialAuthState !== undefined) return;
    let cancelled = false;

    (async () => {
      const loaded = await loadConfig();
      if (cancelled) return;
      setConfig(loaded);
      setAutoRefreshSec(loaded.autoRefreshSec ?? 0);
      const restored = await restoreAndVerifySession(loaded);
      if (cancelled) return;
      setAuthState(restored);
      setBootstrapping(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [initialAuthState]);

  // Periodic expiration check
  useEffect(() => {
    if (!authState?.expiresAt) return;
    const msRemaining = authState.expiresAt - Date.now();
    if (msRemaining <= 0) {
      handleSessionExpired();
      return;
    }
    const timer = setTimeout(handleSessionExpired, Math.min(msRemaining, 2147483647));
    return () => clearTimeout(timer);
  }, [authState?.expiresAt, handleSessionExpired]);

  const fetchSection = useCallback(
    async (section: NavSectionId, learnerQuery = '') => {
      if (!authState) return;
      if (section === 'settings') return;

      setSectionLoading(true);
      setSectionError(null);

      try {
        const opts = {
          accessToken: authState.accessToken,
          onSessionExpired: handleSessionExpired,
          onSlowResponse: setSlowResponse,
        };

        switch (section) {
          case 'overview': {
            const data = await opsFetch<OpsOverviewResponse>(config.apiBaseUrl, '/api/ops/overview', opts);
            setOverview(data);
            break;
          }
          case 'control-plane': {
            const data = await opsFetch<OpsControlPlaneResponse>(config.apiBaseUrl, '/api/ops/control-plane', opts);
            setControlPlane(data);
            break;
          }
          case 'health': {
            const [hData, mData] = await Promise.all([
              opsFetch<OpsHealthResponse>(config.apiBaseUrl, '/api/ops/health', opts),
              opsFetch<OpsHealthMonitorResponse>(config.apiBaseUrl, '/api/ops/health-monitor', opts).catch(() => null),
            ]);
            setHealth(hData);
            if (mData) setHealthMonitor(mData);
            break;
          }
          case 'payments': {
            if (!authState.session.permissions.canViewPayments) break;
            const data = await opsFetch<OpsPaymentsResponse>(config.apiBaseUrl, '/api/ops/payments', opts);
            setPayments(data);
            break;
          }
          case 'content': {
            const data = await opsFetch<OpsContentResponse>(config.apiBaseUrl, '/api/ops/content', opts);
            setContent(data);
            break;
          }
          case 'alerts': {
            const data = await opsFetch<OpsAlertsResponse>(config.apiBaseUrl, '/api/ops/alerts', opts);
            setAlerts(data);
            break;
          }
          case 'incidents': {
            const data = await opsFetch<OpsIncidentsResponse>(config.apiBaseUrl, '/api/ops/incidents', opts);
            setIncidents(data);
            break;
          }
          case 'learners': {
            if (!authState.session.permissions.canSearchLearners) break;
            const qs = learnerQuery ? `?q=${encodeURIComponent(learnerQuery)}` : '';
            const data = await opsFetch<OpsLearnersResponse>(config.apiBaseUrl, `/api/ops/learners${qs}`, opts);
            setLearners(data);
            break;
          }
          case 'approvals': {
            const data = await opsFetch<OpsApprovalsResponse>(config.apiBaseUrl, '/api/ops/approvals', opts);
            setApprovals(data);
            break;
          }
          case 'audit-logs': {
            if (!authState.session.permissions.canViewAuditLogs) break;
            const data = await opsFetch<OpsAuditLogsResponse>(config.apiBaseUrl, '/api/ops/audit-logs', opts);
            setAuditLogs(data);
            break;
          }
        }
      } catch (err) {
        setSectionError((err as Error).message || 'Failed to fetch operational data.');
      } finally {
        setSectionLoading(false);
      }
    },
    [authState, config.apiBaseUrl, handleSessionExpired]
  );

  useEffect(() => {
    if (authState && activeNav !== 'settings') {
      void fetchSection(activeNav);
    }
  }, [authState, activeNav, fetchSection]);

  // Configurable auto-refresh polling for live operations monitoring
  useEffect(() => {
    if (!authState || autoRefreshSec <= 0 || activeNav === 'settings') return;
    const interval = setInterval(() => {
      void fetchSection(activeNav);
    }, autoRefreshSec * 1000);
    return () => clearInterval(interval);
  }, [authState, autoRefreshSec, activeNav, fetchSection]);

  const handleSaveConfig = async (next: CommandCenterConfig) => {
    await saveConfig(next);
    setConfig(next);
  };

  const handleSignIn = async (email: string, password: string) => {
    setAuthLoading(true);
    setAuthBanner(null);
    const result = await signInAndVerifyTeam(config, email, password);
    setAuthLoading(false);

    if (!result.ok) {
      setAuthBanner({
        tone: result.code === 'SESSION_EXPIRED' ? 'warning' : 'error',
        message: result.message,
      });
      return;
    }

    setAuthState(result.state);
    setActiveNav('overview');
  };

  const handleSignOut = async () => {
    await signOutCommandCenter(config);
    setAuthState(null);
    setOverview(null);
    setHealth(null);
    setAlerts(null);
    setIncidents(null);
    setLearners(null);
    setApprovals(null);
    setAuditLogs(null);
    setAuthBanner(null);
  };

  const handleCreateProposal = async (input: {
    proposedAction: string;
    reason: string;
    affectedService: string;
    riskLevel: ApprovalRiskLevel;
    expiresInMinutes: number;
  }) => {
    if (!authState) return;
    await opsFetch(config.apiBaseUrl, '/api/ops/approvals', {
      method: 'POST',
      accessToken: authState.accessToken,
      body: input,
      onSessionExpired: handleSessionExpired,
    });
    await fetchSection('approvals');
  };

  const handleDecideProposal = async (
    proposalId: string,
    decision: 'approved' | 'rejected',
    note?: string
  ) => {
    if (!authState) return;
    await opsFetch(config.apiBaseUrl, `/api/ops/approvals/${encodeURIComponent(proposalId)}/decision`, {
      method: 'POST',
      accessToken: authState.accessToken,
      body: { decision, decisionNote: note },
      onSessionExpired: handleSessionExpired,
    });
    await fetchSection('approvals');
  };

  const handleExecuteProposal = async (proposalId: string, dryRun: boolean) => {
    if (!authState) throw new Error('Not authenticated');
    const res = await opsFetch<{ dryRun: boolean; summary: string }>(
      config.apiBaseUrl,
      `/api/ops/approvals/${encodeURIComponent(proposalId)}/execute`,
      {
        method: 'POST',
        accessToken: authState.accessToken,
        body: { dryRun },
        onSessionExpired: handleSessionExpired,
      }
    );
    if (!dryRun) {
      await fetchSection('approvals');
    }
    return res;
  };

  const handleAcknowledgeAlert = async (alertId: string) => {
    if (!authState) return;
    await opsFetch(config.apiBaseUrl, `/api/ops/alerts/${encodeURIComponent(alertId)}/acknowledge`, {
      method: 'POST',
      accessToken: authState.accessToken,
      onSessionExpired: handleSessionExpired,
    });
    await fetchSection('alerts');
  };

  const handleCreateIncident = async (input: {
    title: string;
    summary: string;
    severity: 'sev1' | 'sev2' | 'sev3' | 'sev4';
    affectedService: string;
  }) => {
    if (!authState) return;
    await opsFetch(config.apiBaseUrl, '/api/ops/incidents', {
      method: 'POST',
      accessToken: authState.accessToken,
      body: input,
      onSessionExpired: handleSessionExpired,
    });
    await fetchSection('incidents');
  };

  const handleUpdateIncidentStatus = async (
    incidentId: string,
    status: 'investigating' | 'identified' | 'monitoring' | 'resolved'
  ) => {
    if (!authState) return;
    await opsFetch(config.apiBaseUrl, `/api/ops/incidents/${encodeURIComponent(incidentId)}`, {
      method: 'PATCH',
      accessToken: authState.accessToken,
      body: { status },
      onSessionExpired: handleSessionExpired,
    });
    await fetchSection('incidents');
  };

  const handleTriageReport = async (
    reportId: string,
    status: 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'DISMISSED'
  ) => {
    if (!authState) return;
    await opsFetch(config.apiBaseUrl, `/api/ops/reports/${encodeURIComponent(reportId)}`, {
      method: 'PATCH',
      accessToken: authState.accessToken,
      body: { status },
      onSessionExpired: handleSessionExpired,
    });
    await fetchSection('content');
  };

  const handleAutoRefreshChange = async (seconds: number) => {
    setAutoRefreshSec(seconds);
    const next = { ...config, autoRefreshSec: seconds };
    setConfig(next);
    await saveConfig(next);
  };

  if (bootstrapping) {
    return (
      <div className="h-full flex items-center justify-center bg-[#0B1120] text-slate-400 text-xs">
        Initializing Jifuno Command Center…
      </div>
    );
  }

  if (!authState) {
    return (
      <LoginView
        config={config}
        bannerMessage={authBanner?.message}
        bannerTone={authBanner?.tone}
        loading={authLoading}
        onSaveConfig={handleSaveConfig}
        onSignIn={handleSignIn}
      />
    );
  }

  const { user, permissions } = authState.session;

  return (
    <div className="h-full flex bg-[#0B1120] text-slate-100 overflow-hidden">
      <SidebarNav
        active={activeNav}
        user={user}
        pendingApprovalsCount={overview?.approvals.pendingCount ?? 0}
        criticalAlertsCount={overview?.alerts.criticalCount ?? 0}
        onSelect={(id) => {
          setSectionError(null);
          setActiveNav(id);
        }}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 overflow-y-auto p-4 min-w-0">
        {/* Auto-refresh telemetry strip & slow-response indicator */}
        {activeNav !== 'settings' && (
          <div className="flex items-center justify-between gap-2 mb-3 text-[11px] text-slate-400">
            <div>
              {slowResponse && (
                <span role="status" className="text-yellow-300 font-medium">
                  Backend responding slowly…
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span>Auto-refresh:</span>
              <select
                aria-label="Auto-refresh interval"
                value={autoRefreshSec}
                onChange={(e) => void handleAutoRefreshChange(Number(e.target.value))}
                className="rounded-md bg-[#111A2E] border border-slate-800 px-2 py-0.5 text-[11px] text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                <option value={0}>Off</option>
                <option value={15}>15s</option>
                <option value={30}>30s</option>
                <option value={60}>60s</option>
              </select>
            </div>
          </div>
        )}

        {activeNav === 'overview' && (
          <OverviewView
            data={overview}
            loading={sectionLoading}
            error={sectionError}
            onRefresh={() => fetchSection('overview')}
            onNavigateApprovals={() => setActiveNav('approvals')}
          />
        )}
        {activeNav === 'control-plane' && (
          <ControlPlaneView
            permissions={permissions}
            data={controlPlane}
            loading={sectionLoading}
            error={sectionError}
            onRefresh={() => fetchSection('control-plane')}
            onNavigateApprovals={() => setActiveNav('approvals')}
            onEmergencyStop={async (reason) => {
              if (!authState) return;
              await opsFetch(config.apiBaseUrl, '/api/ops/engine/stop', {
                method: 'POST',
                accessToken: authState.accessToken,
                body: { reason },
                onSessionExpired: handleSessionExpired,
              });
              await fetchSection('control-plane');
            }}
            onResumeEngine={async () => {
              if (!authState) return;
              await opsFetch(config.apiBaseUrl, '/api/ops/engine/resume', {
                method: 'POST',
                accessToken: authState.accessToken,
                onSessionExpired: handleSessionExpired,
              });
              await fetchSection('control-plane');
            }}
            onEnqueueDiagnostic={async (capabilityId) => {
              if (!authState) return;
              await opsFetch(config.apiBaseUrl, '/api/ops/engine/tasks', {
                method: 'POST',
                accessToken: authState.accessToken,
                body: { capabilityId, priority: 'normal' },
                onSessionExpired: handleSessionExpired,
              });
              await fetchSection('control-plane');
            }}
            onRunNextTask={async () => {
              if (!authState) return;
              await opsFetch(config.apiBaseUrl, '/api/ops/engine/run-next', {
                method: 'POST',
                accessToken: authState.accessToken,
                onSessionExpired: handleSessionExpired,
              });
              await fetchSection('control-plane');
            }}
            onRecoverFailed={async () => {
              if (!authState) return;
              await opsFetch(config.apiBaseUrl, '/api/ops/engine/recover', {
                method: 'POST',
                accessToken: authState.accessToken,
                onSessionExpired: handleSessionExpired,
              });
              await fetchSection('control-plane');
            }}
          />
        )}
        {activeNav === 'health' && (
          <SystemHealthView
            data={health}
            monitor={healthMonitor}
            loading={sectionLoading}
            error={sectionError}
            onRefresh={() => fetchSection('health')}
          />
        )}
        {activeNav === 'learners' && (
          <LearnersView
            permissions={permissions}
            data={learners}
            loading={sectionLoading}
            error={sectionError}
            onSearch={(q) => fetchSection('learners', q)}
          />
        )}
        {activeNav === 'payments' && (
          <PaymentsView
            permissions={permissions}
            data={payments}
            loading={sectionLoading}
            error={sectionError}
            onRefresh={() => fetchSection('payments')}
          />
        )}
        {activeNav === 'content' && (
          <ContentView
            permissions={permissions}
            data={content}
            loading={sectionLoading}
            error={sectionError}
            onRefresh={() => fetchSection('content')}
            onTriageReport={handleTriageReport}
          />
        )}
        {activeNav === 'alerts' && (
          <AlertsView
            permissions={permissions}
            data={alerts}
            loading={sectionLoading}
            error={sectionError}
            onRefresh={() => fetchSection('alerts')}
            onAcknowledge={handleAcknowledgeAlert}
          />
        )}
        {activeNav === 'incidents' && (
          <IncidentsView
            permissions={permissions}
            data={incidents}
            loading={sectionLoading}
            error={sectionError}
            onRefresh={() => fetchSection('incidents')}
            onCreateIncident={handleCreateIncident}
            onUpdateStatus={handleUpdateIncidentStatus}
          />
        )}
        {activeNav === 'approvals' && (
          <ApprovalsView
            user={user}
            permissions={permissions}
            data={approvals}
            loading={sectionLoading}
            error={sectionError}
            onRefresh={() => fetchSection('approvals')}
            onCreateProposal={handleCreateProposal}
            onDecideProposal={handleDecideProposal}
            onExecuteProposal={handleExecuteProposal}
          />
        )}
        {activeNav === 'audit-logs' && (
          <AuditLogsView
            permissions={permissions}
            data={auditLogs}
            loading={sectionLoading}
            error={sectionError}
            onRefresh={() => fetchSection('audit-logs')}
          />
        )}
        {activeNav === 'settings' && (
          <SettingsView
            config={config}
            user={user}
            permissions={permissions}
            onSaveConfig={handleSaveConfig}
            onSignOut={handleSignOut}
          />
        )}
      </main>
    </div>
  );
}

export default App;
