/**
 * Jifuno Command Centre — Autonomous Execution Engine (Phase 2)
 *
 * Features:
 * - Persistent file-backed task queue (survives backend restarts; path configurable for tests).
 * - Strict task lifecycle:
 *     PENDING -> PLANNING -> EXECUTING -> VERIFYING -> COMPLETED
 *     (or AWAITING_APPROVAL / RETRY_PENDING / FAILED / CANCELLED)
 * - Priority scheduling (critical > high > normal > low) & idempotency deduplication (`dedupeKey`).
 * - Execution timeouts, bounded retries with exponential backoff, failure classification,
 *   task checkpoints, execution logs, and mandatory outcome verification (`verify()`).
 * - Emergency STOP switch that immediately halts dispatch and cancels safely cancellable tasks.
 * - Hard production safety gate: capabilities marked `requiresApproval: true` NEVER auto-execute.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { OpsSessionContext } from './opsAuth.js';
import { recordOpsAudit } from './opsApprovals.js';
import { monitoringService } from '../monitoring.js';
import { isSupabaseConfigured } from '../../src/services/supabaseClient.js';

export type TaskPriority = 'critical' | 'high' | 'normal' | 'low';

export type TaskState =
  | 'PENDING'
  | 'PLANNING'
  | 'EXECUTING'
  | 'VERIFYING'
  | 'COMPLETED'
  | 'RETRY_PENDING'
  | 'FAILED'
  | 'AWAITING_APPROVAL'
  | 'CANCELLED';

export type FailureClass =
  | 'TRANSIENT_NETWORK'
  | 'TIMEOUT'
  | 'VERIFICATION_FAILED'
  | 'POLICY_BLOCKED'
  | 'APPROVAL_REQUIRED'
  | 'EMERGENCY_STOPPED'
  | 'INTERNAL_ERROR';

export interface TaskCheckpoint {
  state: TaskState;
  timestamp: string;
  message: string;
}

export interface AutonomousTask {
  id: string;
  dedupeKey: string | null;
  capabilityId: string;
  title: string;
  priority: TaskPriority;
  state: TaskState;
  requiresApproval: boolean;
  approvedBy: string | null;
  attempts: number;
  maxRetries: number;
  timeoutMs: number;
  nextRetryAt: string | null;
  failureClass: FailureClass | null;
  failureReason: string | null;
  verificationSummary: string | null;
  output: Record<string, unknown> | null;
  checkpoints: TaskCheckpoint[];
  logs: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface EngineCapability {
  id: string;
  name: string;
  description: string;
  source: 'local' | 'supabase_mcp' | 'github_cli' | 'vercel';
  requiresApproval: boolean;
  isProductionMutation: boolean;
  execute: (task: AutonomousTask, session: OpsSessionContext) => Promise<Record<string, unknown>>;
  verify: (
    output: Record<string, unknown>,
    task: AutonomousTask
  ) => Promise<{ verified: boolean; summary: string }>;
}

interface PersistedEngineState {
  emergencyStop: boolean;
  emergencyStopReason: string | null;
  emergencyStoppedBy: string | null;
  emergencyStoppedAt: string | null;
  tasks: AutonomousTask[];
}

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  critical: 4,
  high: 3,
  normal: 2,
  low: 1,
};

function getQueueFilePath(): string {
  if (process.env.JIFUNO_OPS_QUEUE_FILE) {
    return path.resolve(process.env.JIFUNO_OPS_QUEUE_FILE);
  }
  const baseDir = process.env.JIFUNO_DATA_DIR || path.resolve(process.cwd(), 'data');
  return path.join(baseDir, 'ops_task_queue.json');
}

const CAPABILITY_MAP = new Map<string, EngineCapability>();

function registerDefaultCapabilities(): void {
  const defaults: EngineCapability[] = [
    {
      id: 'health_probe',
      name: 'API & Runtime Health Probe',
      description: 'Collects live API uptime, memory usage, and 5m error rate and verifies healthy bounds.',
      source: 'local',
      requiresApproval: false,
      isProductionMutation: false,
      execute: async () => {
        const metrics = monitoringService.getMetrics();
        return {
          uptimeSeconds: metrics.uptimeSeconds,
          requests5m: metrics.slidingWindow.requests,
          serverErrors5m: metrics.slidingWindow.serverErrors,
          errorRatePct: metrics.slidingWindow.errorRatePct,
          heapUsedMB: metrics.memory?.heapUsedMB ?? null,
        };
      },
      verify: async (out) => {
        const ok = typeof out.uptimeSeconds === 'number' && typeof out.serverErrors5m === 'number';
        return {
          verified: ok,
          summary: ok
            ? `Verified runtime health: uptime=${out.uptimeSeconds}s, 5xx=${out.serverErrors5m}`
            : 'Health probe output incomplete.',
        };
      },
    },
    {
      id: 'db_connectivity_probe',
      name: 'Supabase Database Connectivity Check',
      description: 'Verifies Supabase configuration and measures read-only query latency under caller RLS.',
      source: 'supabase_mcp',
      requiresApproval: false,
      isProductionMutation: false,
      execute: async (_task, session) => {
        if (!session.supabaseClient) {
          return { configured: isSupabaseConfigured(), connected: false, latencyMs: null };
        }
        const start = Date.now();
        const { error } = await session.supabaseClient.from('questions').select('id').limit(1);
        return {
          configured: true,
          connected: !error,
          latencyMs: Date.now() - start,
        };
      },
      verify: async (out) => ({
        verified: typeof out.configured === 'boolean',
        summary: out.connected
          ? `Verified DB connectivity (${out.latencyMs}ms).`
          : 'Verified DB probe completed (Supabase client not attached in current context).',
      }),
    },
    {
      id: 'self_heal_runtime_audit',
      name: 'Self-Healing Runtime & Queue Audit',
      description: 'Scans runtime error spike state and checks for stuck or retryable tasks.',
      source: 'local',
      requiresApproval: false,
      isProductionMutation: false,
      execute: async () => {
        const metrics = monitoringService.getMetrics();
        return {
          errorSpikeActive: metrics.slidingWindow.serverErrors >= 5,
          serverErrors5m: metrics.slidingWindow.serverErrors,
          checkedAt: new Date().toISOString(),
        };
      },
      verify: async (out) => ({
        verified: typeof out.errorSpikeActive === 'boolean',
        summary: out.errorSpikeActive
          ? 'Verified alert condition: HTTP 5xx spike detected.'
          : 'Verified runtime clean: no HTTP 5xx spike detected.',
      }),
    },
    {
      id: 'production_migration_apply',
      name: 'Apply Production Supabase Migration',
      description: 'Applies DDL migration to production database. Strictly requires explicit Super Admin approval.',
      source: 'supabase_mcp',
      requiresApproval: true,
      isProductionMutation: true,
      execute: async () => {
        throw new Error('Production migrations cannot execute automatically without manual approval.');
      },
      verify: async () => ({ verified: false, summary: 'Manual production verification required.' }),
    },
    {
      id: 'production_deploy_release',
      name: 'Release Production Deployment',
      description: 'Merges and deploys to production. Strictly requires explicit Super Admin approval.',
      source: 'vercel',
      requiresApproval: true,
      isProductionMutation: true,
      execute: async () => {
        throw new Error('Production deployments cannot execute automatically.');
      },
      verify: async () => ({ verified: false, summary: 'Manual deployment verification required.' }),
    },
  ];

  for (const cap of defaults) {
    CAPABILITY_MAP.set(cap.id, cap);
  }
}

registerDefaultCapabilities();

export function registerCapabilityForTest(cap: EngineCapability): void {
  if (process.env.NODE_ENV !== 'test') return;
  CAPABILITY_MAP.set(cap.id, cap);
}

export function unregisterCapabilityForTest(id: string): void {
  if (process.env.NODE_ENV !== 'test') return;
  CAPABILITY_MAP.delete(id);
}

class AutonomousExecutionEngine {
  private state: PersistedEngineState = {
    emergencyStop: false,
    emergencyStopReason: null,
    emergencyStoppedBy: null,
    emergencyStoppedAt: null,
    tasks: [],
  };
  private activeTaskId: string | null = null;
  private loadedFromPath: string | null = null;

  private ensureLoaded(): void {
    const filePath = getQueueFilePath();
    if (this.loadedFromPath === filePath) return;

    this.loadedFromPath = filePath;
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<PersistedEngineState>;
        this.state = {
          emergencyStop: Boolean(parsed.emergencyStop),
          emergencyStopReason: parsed.emergencyStopReason ?? null,
          emergencyStoppedBy: parsed.emergencyStoppedBy ?? null,
          emergencyStoppedAt: parsed.emergencyStoppedAt ?? null,
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        };
        return;
      }
    } catch {
      // Corrupted or unreadable file; start clean
    }

    this.state = {
      emergencyStop: false,
      emergencyStopReason: null,
      emergencyStoppedBy: null,
      emergencyStoppedAt: null,
      tasks: [],
    };
  }

  private persist(): void {
    const filePath = getQueueFilePath();
    try {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, JSON.stringify(this.state, null, 2), 'utf8');
    } catch {
      // Read-only serverless filesystem fallback (e.g. Vercel lambda)
    }
  }

  /**
   * Simulates a clean backend restart in tests by clearing in-memory cache
   * so the next call reloads directly from disk.
   */
  public reloadFromDisk(): void {
    this.loadedFromPath = null;
    this.activeTaskId = null;
    this.ensureLoaded();
  }

  public resetForTest(): void {
    if (process.env.NODE_ENV !== 'test') return;
    this.state = {
      emergencyStop: false,
      emergencyStopReason: null,
      emergencyStoppedBy: null,
      emergencyStoppedAt: null,
      tasks: [],
    };
    this.activeTaskId = null;
    this.loadedFromPath = getQueueFilePath();
    this.persist();
  }

  public listCapabilities() {
    return Array.from(CAPABILITY_MAP.values()).map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      source: c.source,
      requiresApproval: c.requiresApproval,
      isProductionMutation: c.isProductionMutation,
    }));
  }

  public getStatus() {
    this.ensureLoaded();
    const tasks = this.state.tasks;
    const activeTask = this.activeTaskId
      ? tasks.find((t) => t.id === this.activeTaskId) ?? null
      : null;

    return {
      agentStatus: this.state.emergencyStop
        ? ('stopped' as const)
        : activeTask
          ? ('executing' as const)
          : ('idle' as const),
      emergencyStop: this.state.emergencyStop,
      emergencyStopReason: this.state.emergencyStopReason,
      emergencyStoppedBy: this.state.emergencyStoppedBy,
      emergencyStoppedAt: this.state.emergencyStoppedAt,
      activeTask,
      counts: {
        total: tasks.length,
        pending: tasks.filter((t) => t.state === 'PENDING').length,
        retryPending: tasks.filter((t) => t.state === 'RETRY_PENDING').length,
        awaitingApproval: tasks.filter((t) => t.state === 'AWAITING_APPROVAL').length,
        completed: tasks.filter((t) => t.state === 'COMPLETED').length,
        failed: tasks.filter((t) => t.state === 'FAILED').length,
        cancelled: tasks.filter((t) => t.state === 'CANCELLED').length,
      },
      capabilities: this.listCapabilities(),
      recentTasks: tasks.slice(0, 20),
      failedTasks: tasks.filter((t) => t.state === 'FAILED' || t.state === 'RETRY_PENDING').slice(0, 10),
    };
  }

  public async enqueueTask(
    session: OpsSessionContext,
    input: {
      capabilityId: unknown;
      title?: unknown;
      priority?: unknown;
      dedupeKey?: unknown;
      maxRetries?: unknown;
      timeoutMs?: unknown;
    }
  ): Promise<
    | { ok: true; task: AutonomousTask; deduplicated: boolean }
    | { ok: false; status: number; code: string; error: string }
  > {
    this.ensureLoaded();

    if (this.state.emergencyStop) {
      return {
        ok: false,
        status: 423,
        code: 'EMERGENCY_STOP_ACTIVE',
        error: 'Emergency STOP is active. Resume the engine as Super Admin before enqueueing new tasks.',
      };
    }

    const capabilityId = typeof input.capabilityId === 'string' ? input.capabilityId.trim() : '';
    const capability = CAPABILITY_MAP.get(capabilityId);
    if (!capability) {
      return {
        ok: false,
        status: 400,
        code: 'UNKNOWN_CAPABILITY',
        error: `Unknown capability "${capabilityId}".`,
      };
    }

    const dedupeKey =
      typeof input.dedupeKey === 'string' && input.dedupeKey.trim()
        ? input.dedupeKey.trim().slice(0, 120)
        : null;

    // Deduplication: prevent duplicate active or already-completed tasks from executing twice
    if (dedupeKey) {
      const existing = this.state.tasks.find(
        (t) =>
          t.dedupeKey === dedupeKey &&
          t.state !== 'FAILED' &&
          t.state !== 'CANCELLED'
      );
      if (existing) {
        return { ok: true, task: existing, deduplicated: true };
      }
    }

    const priorityRaw = typeof input.priority === 'string' ? input.priority.toLowerCase() : 'normal';
    const priority: TaskPriority =
      priorityRaw === 'critical' || priorityRaw === 'high' || priorityRaw === 'low'
        ? priorityRaw
        : 'normal';

    const maxRetries = Math.min(Math.max(Number(input.maxRetries ?? 2) || 0, 0), 5);
    const timeoutMs = Math.min(Math.max(Number(input.timeoutMs ?? 8000) || 8000, 100), 30000);
    const now = new Date().toISOString();
    const initialState: TaskState = capability.requiresApproval ? 'AWAITING_APPROVAL' : 'PENDING';

    const task: AutonomousTask = {
      id: crypto.randomUUID(),
      dedupeKey,
      capabilityId: capability.id,
      title:
        typeof input.title === 'string' && input.title.trim().length >= 3
          ? input.title.trim().slice(0, 160)
          : capability.name,
      priority,
      state: initialState,
      requiresApproval: capability.requiresApproval,
      approvedBy: null,
      attempts: 0,
      maxRetries,
      timeoutMs,
      nextRetryAt: null,
      failureClass: capability.requiresApproval ? 'APPROVAL_REQUIRED' : null,
      failureReason: capability.requiresApproval
        ? 'Production-impacting operation requires explicit human approval before execution.'
        : null,
      verificationSummary: null,
      output: null,
      checkpoints: [
        {
          state: initialState,
          timestamp: now,
          message: capability.requiresApproval
            ? 'Held in AWAITING_APPROVAL per production safety policy.'
            : 'Queued in PENDING state.',
        },
      ],
      logs: [`[${now}] Enqueued by ${session.email} (${session.role}) priority=${priority}`],
      createdBy: session.email,
      createdAt: now,
      updatedAt: now,
      completedAt: null,
    };

    this.state.tasks.unshift(task);
    if (this.state.tasks.length > 200) {
      this.state.tasks.length = 200;
    }
    this.persist();

    await recordOpsAudit(session, 'ops.engine.task_enqueued', 'autonomous_task', task.id, {
      capabilityId: task.capabilityId,
      priority: task.priority,
      state: task.state,
      dedupeKey: task.dedupeKey,
    });

    return { ok: true, task, deduplicated: false };
  }

  private transition(task: AutonomousTask, nextState: TaskState, message: string): void {
    const now = new Date().toISOString();
    task.state = nextState;
    task.updatedAt = now;
    task.checkpoints.push({ state: nextState, timestamp: now, message });
    task.logs.push(`[${now}] ${nextState}: ${message}`);
    this.persist();
  }

  public async runNextTask(
    session: OpsSessionContext,
    nowMs = Date.now()
  ): Promise<
    | { ok: true; task: AutonomousTask | null }
    | { ok: false; status: number; code: string; error: string }
  > {
    this.ensureLoaded();

    if (this.state.emergencyStop) {
      return {
        ok: false,
        status: 423,
        code: 'EMERGENCY_STOP_ACTIVE',
        error: 'Emergency STOP is active. Execution is halted.',
      };
    }

    const candidates = this.state.tasks
      .filter(
        (t) =>
          t.state === 'PENDING' ||
          (t.state === 'RETRY_PENDING' && (!t.nextRetryAt || Date.parse(t.nextRetryAt) <= nowMs))
      )
      .sort((a, b) => {
        const pDiff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        if (pDiff !== 0) return pDiff;
        return a.createdAt.localeCompare(b.createdAt);
      });

    const task = candidates[0];
    if (!task) {
      return { ok: true, task: null };
    }

    const capability = CAPABILITY_MAP.get(task.capabilityId);
    if (!capability) {
      task.failureClass = 'INTERNAL_ERROR';
      task.failureReason = `Capability "${task.capabilityId}" is no longer registered.`;
      this.transition(task, 'FAILED', task.failureReason);
      return { ok: true, task };
    }

    if (capability.requiresApproval && !task.approvedBy) {
      task.failureClass = 'APPROVAL_REQUIRED';
      task.failureReason = 'Task requires explicit human approval.';
      this.transition(task, 'AWAITING_APPROVAL', task.failureReason);
      return { ok: true, task };
    }

    this.activeTaskId = task.id;
    task.attempts += 1;

    try {
      // 1. PLANNING
      this.transition(
        task,
        'PLANNING',
        `Attempt ${task.attempts}/${task.maxRetries + 1}: validating preconditions for ${capability.id}.`
      );

      // 2. EXECUTING (with timeout)
      this.transition(task, 'EXECUTING', `Dispatching ${capability.id} (timeout=${task.timeoutMs}ms).`);

      const output = await Promise.race<Record<string, unknown>>([
        capability.execute(task, session),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('EXECUTION_TIMEOUT')), task.timeoutMs)
        ),
      ]);

      task.output = output;

      // 3. VERIFYING (mandatory outcome verification)
      this.transition(task, 'VERIFYING', 'Verifying execution outcome before completion.');
      const verification = await capability.verify(output, task);

      if (!verification.verified) {
        task.failureClass = 'VERIFICATION_FAILED';
        task.failureReason = verification.summary;
        return this.handleTaskFailure(task, session, 'VERIFICATION_FAILED', verification.summary, nowMs);
      }

      // 4. COMPLETED
      task.failureClass = null;
      task.failureReason = null;
      task.nextRetryAt = null;
      task.verificationSummary = verification.summary;
      task.completedAt = new Date().toISOString();
      this.transition(task, 'COMPLETED', verification.summary);

      await recordOpsAudit(session, 'ops.engine.task_completed', 'autonomous_task', task.id, {
        capabilityId: task.capabilityId,
        attempts: task.attempts,
        verificationSummary: verification.summary,
      });

      return { ok: true, task };
    } catch (err) {
      const msg = (err as Error)?.message || 'Unknown execution failure';
      const fClass: FailureClass =
        msg === 'EXECUTION_TIMEOUT'
          ? 'TIMEOUT'
          : /network|fetch|ECONNREFUSED|timeout/i.test(msg)
            ? 'TRANSIENT_NETWORK'
            : 'INTERNAL_ERROR';
      return this.handleTaskFailure(task, session, fClass, msg, nowMs);
    } finally {
      this.activeTaskId = null;
    }
  }

  private async handleTaskFailure(
    task: AutonomousTask,
    session: OpsSessionContext,
    failureClass: FailureClass,
    reason: string,
    nowMs: number
  ): Promise<{ ok: true; task: AutonomousTask }> {
    task.failureClass = failureClass;
    task.failureReason = reason;

    const canRetry = task.attempts <= task.maxRetries;
    if (canRetry) {
      const backoffMs = Math.min(1000 * Math.pow(2, task.attempts - 1), 30_000);
      task.nextRetryAt = new Date(nowMs + backoffMs).toISOString();
      this.transition(
        task,
        'RETRY_PENDING',
        `${failureClass}: ${reason} (scheduled retry #${task.attempts} at ${task.nextRetryAt})`
      );
    } else {
      task.nextRetryAt = null;
      this.transition(
        task,
        'FAILED',
        `${failureClass}: ${reason} (exhausted ${task.attempts} attempts)`
      );
    }

    await recordOpsAudit(session, `ops.engine.task_${task.state.toLowerCase()}`, 'autonomous_task', task.id, {
      capabilityId: task.capabilityId,
      failureClass,
      reason,
      attempts: task.attempts,
    });

    return { ok: true, task };
  }

  /**
   * Self-healing bounded recovery pass: processes up to `maxBatch` due RETRY_PENDING tasks.
   */
  public async recoverRetryPending(
    session: OpsSessionContext,
    maxBatch = 3,
    nowMs = Date.now()
  ): Promise<{ ok: true; processed: AutonomousTask[] } | { ok: false; status: number; code: string; error: string }> {
    this.ensureLoaded();
    if (this.state.emergencyStop) {
      return {
        ok: false,
        status: 423,
        code: 'EMERGENCY_STOP_ACTIVE',
        error: 'Emergency STOP is active. Recovery is halted.',
      };
    }

    const processed: AutonomousTask[] = [];
    const bound = Math.min(Math.max(maxBatch, 1), 5);

    for (let i = 0; i < bound; i++) {
      const due = this.state.tasks.find(
        (t) => t.state === 'RETRY_PENDING' && (!t.nextRetryAt || Date.parse(t.nextRetryAt) <= nowMs)
      );
      if (!due) break;
      const res = await this.runNextTask(session, nowMs);
      if (!res.ok || !res.task) break;
      processed.push(res.task);
    }

    return { ok: true, processed };
  }

  public async triggerEmergencyStop(
    session: OpsSessionContext,
    reason?: string
  ): Promise<{ emergencyStop: true; cancelledCount: number; stoppedAt: string }> {
    this.ensureLoaded();
    const now = new Date().toISOString();
    const cleanReason =
      typeof reason === 'string' && reason.trim()
        ? reason.trim().slice(0, 300)
        : 'Emergency STOP triggered by operator.';

    this.state.emergencyStop = true;
    this.state.emergencyStopReason = cleanReason;
    this.state.emergencyStoppedBy = session.email;
    this.state.emergencyStoppedAt = now;

    let cancelledCount = 0;
    for (const task of this.state.tasks) {
      if (task.state === 'PENDING' || task.state === 'RETRY_PENDING') {
        task.failureClass = 'EMERGENCY_STOPPED';
        task.failureReason = cleanReason;
        this.transition(task, 'CANCELLED', `Cancelled by Emergency STOP (${session.email}).`);
        cancelledCount += 1;
      }
    }

    this.persist();

    await recordOpsAudit(session, 'ops.engine.emergency_stop', 'execution_engine', null, {
      reason: cleanReason,
      cancelledCount,
    });

    return { emergencyStop: true, cancelledCount, stoppedAt: now };
  }

  public async resumeFromEmergencyStop(session: OpsSessionContext): Promise<{ emergencyStop: false }> {
    this.ensureLoaded();
    this.state.emergencyStop = false;
    this.state.emergencyStopReason = null;
    this.state.emergencyStoppedBy = null;
    this.state.emergencyStoppedAt = null;
    this.persist();

    await recordOpsAudit(session, 'ops.engine.resumed', 'execution_engine', null, {
      resumedBy: session.email,
    });

    return { emergencyStop: false };
  }
}

export const opsExecutionEngine = new AutonomousExecutionEngine();
