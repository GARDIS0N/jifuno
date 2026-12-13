/**
 * Admin Service for Jifuno
 * Communicates with Supabase using the signed-in admin's session.
 * Handles Postgres 42501 (Access Denied) cleanly without retries.
 * Never uses service keys in the client.
 */

import { supabase, isSupabaseConfigured, getSession } from './supabaseClient.js';
import { Question, ContentStatus, QuestionType, DifficultyLevel } from '../types/cbe.js';
import {
  ContentPayload,
  ContentReviewActor,
  ContentReviewAuditEntry,
  ContentReviewItem,
  ContentReviewOverview,
  ContentReviewVersion
} from '../types/contentReview.js';
import { DEMO_MODE_ENABLED } from '../utils/demoMode.js';

export interface AdminRoleInfo {
  userId: string;
  role: 'super_admin' | 'content_admin' | 'read_only_admin' | 'content_editor' | 'support' | 'finance' | 'analyst' | null;
  canPublishContent?: boolean;
  permissions: string[];
}

export interface AdminRoleAssignment {
  user_id: string;
  role: string;
  created_by?: string | null;
  created_at: string;
}

export interface LearnerDetailData {
  learnerId: string;
  lessonProgress: Array<{
    id: string;
    lesson_id: string;
    grade_id: string;
    completed: boolean;
    score_percentage: number;
    stars: number;
    attempts_count: number;
    last_attempted_at?: string;
  }>;
  skillMastery: Array<{
    id: string;
    skill_id: string;
    skill_title: string;
    learning_area_id: string;
    mastery_percentage: number;
    total_attempts: number;
    correct_attempts: number;
    status: string;
  }>;
  totalAttempts: number;
  accuracyPct: number;
  subscription?: AdminSubscriptionItem | null;
}

export interface MaintenanceLogItem {
  id: string;
  job_name: string;
  status: string;
  details: string;
  executed_at: string;
}

export type AdminControlSection =
  | 'OVERVIEW'
  | 'CONTENT_REVIEW'
  | 'CONTENT_LIBRARY'
  | 'LEARNERS'
  | 'SUBSCRIPTIONS'
  | 'NOTIFICATIONS'
  | 'GAME_SETTINGS'
  | 'REPORTS'
  | 'AUDIT_LOG'
  | 'ADMIN_ROLES'
  | 'SYSTEM_HEALTH';

/**
 * UI-only visibility helper (never relied upon for authorization — Postgres RLS
 * and server middleware always enforce real role checks).
 */
export function canRoleAccessSection(
  role: AdminRoleInfo['role'] | null | undefined,
  section: AdminControlSection
): boolean {
  if (!role) return false;
  if (role === 'super_admin') return true;
  if (section === 'ADMIN_ROLES') return false; // super_admin only
  if (section === 'GAME_SETTINGS') return role === 'content_admin';
  if (section === 'SUBSCRIPTIONS') return ['finance', 'analyst', 'read_only_admin'].includes(role);
  if (section === 'CONTENT_REVIEW' || section === 'CONTENT_LIBRARY') {
    return ['content_admin', 'content_editor', 'read_only_admin'].includes(role);
  }
  if (section === 'NOTIFICATIONS') return ['support', 'content_admin'].includes(role);
  return true;
}

export interface AdminOverviewStats {
  totalLearners: number;
  totalParents?: number;
  activeToday: number;
  wau?: number;
  mau?: number;
  totalQuestions: number;
  pendingReviews: number;
  openReports: number;
  totalRevenueKes: number;
  activeSubscriptions?: number;
  trialingSubscriptions?: number;
  failedPayments7d?: number;
  d1RetentionPct?: number;
  d7RetentionPct?: number;
  systemHealthStatus: 'HEALTHY' | 'DEGRADED' | 'DOWN';
}

export interface DailyActiveItem {
  activity_date: string;
  active_learners_count: number;
  total_attempts: number;
  success_rate_pct: number;
}

export interface HardestQuestionItem {
  question_id: string;
  prompt: string;
  question_type: string;
  sub_strand_id: string;
  difficulty: string;
  total_attempts: number;
  failed_attempts: number;
  failure_rate_pct: number;
  avg_time_ms: number;
}

export interface LessonCompletionItem {
  lesson_id: string;
  total_learners: number;
  completed_count: number;
  completion_rate_pct: number;
  avg_score_pct: number;
  avg_stars: number;
}

export interface ProblemReportItem {
  report_id: string;
  question_id: string;
  prompt: string;
  question_type?: string;
  sub_strand_id?: string;
  learner_id: string;
  note: string;
  status: 'OPEN' | 'RESOLVED' | 'DISMISSED';
  created_at: string;
}

export interface AdminAICandidateItem {
  id: string;
  run_id?: string;
  grade: number;
  subject: string;
  topic: string;
  sub_strand_id?: string;
  strand_id?: string;
  question_type: string;
  question_text: string;
  options: string[];
  correct_answer: string;
  explanation: string;
  difficulty: string;
  quality_score: number;
  validation_status: 'PASSED' | 'FAILED';
  validation_notes?: string;
  arithmetic_verified: boolean;
  status: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'PUBLISHED' | 'ARCHIVED';
  rejection_reason?: string;
  model: string;
  tokens_used?: number;
  generation_cost_usd: number;
  created_at: string;
}

export interface AdminContentGapReport {
  totalSubStrandsEvaluated: number;
  targetTopicsCount: number;
  totalAllocatedQuestions: number;
  targets: Array<{
    grade: number;
    subject: string;
    strandId: string;
    subStrandId: string;
    subStrandTitle: string;
    existingApprovedCount: number;
    allocatedQuestions: number;
    selectionRationale: string;
  }>;
}

export interface AdminUserItem {
  id: string;
  email: string;
  name: string;
  role: string;
  grade_id?: string | null;
  school_name?: string | null;
  parent_user_id?: string | null;
  avatar?: string | null;
  created_at: string;
  xp?: number;
  coins?: number;
  streak_days?: number;
  hearts?: number;
  last_sign_in_at?: string;
}

export interface MpesaPaymentItem {
  id: string;
  parent_id?: string;
  checkout_request_id: string;
  phone_number: string;
  amount_kes: number;
  mpesa_receipt_number?: string;
  status: 'SUCCESS' | 'FAILED' | 'PENDING' | 'CANCELLED';
  failure_reason?: string;
  plan_id?: string;
  created_at: string;
}

export interface AdminSubscriptionItem {
  parent_id: string;
  plan: string;
  status: string;
  trial_ends_at?: string | null;
  current_period_end?: string | null;
  last_payment_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface GameSettingsConfig {
  baseXpPerCorrect: number;
  speedBonusXp: number;
  streakBonusXp: number;
  maxHearts: number;
  heartRegenMinutes: number;
}

export interface NotificationCampaignDraft {
  id: string;
  title: string;
  body: string;
  channel: 'PUSH' | 'SMS' | 'BOTH';
  audience: 'ALL_PARENTS' | 'ACTIVE_LEARNERS' | 'INACTIVE_7_DAYS' | 'GRADE_4_PARENTS';
  status: 'DRAFT' | 'SCHEDULED' | 'SENT' | 'CANCELLED';
  created_at: string;
}

export interface AdminEmailLogItem {
  id: string;
  to: string;
  subject: string;
  type: string;
  status: string;
  sentAt: string;
  error?: string;
}

export interface AuditLogEntry {
  id: string;
  admin_id: string;
  admin_name: string;
  action: string;
  target_entity: string;
  details: string;
  created_at: string;
}

export interface AdminServiceError {
  isAccessDenied: boolean;
  message: string;
}

function handleSupabaseError(err: any): AdminServiceError {
  if (err?.code === '42501' || err?.message?.includes('42501') || err?.message?.toLowerCase().includes('permission denied')) {
    return { isAccessDenied: true, message: "You don't have access" };
  }
  return { isAccessDenied: false, message: err?.message || 'An unexpected error occurred. Please try again.' };
}

export class AdminService {
  private readonly readCache = new Map<string, { expiresAt: number; value: unknown }>();
  private readonly CACHE_TTL_MS = 30_000;

  private getCached<T>(key: string): T | null {
    const entry = this.readCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.readCache.delete(key);
      return null;
    }
    return entry.value as T;
  }

  private setCached<T>(key: string, value: T): T {
    this.readCache.set(key, { expiresAt: Date.now() + this.CACHE_TTL_MS, value });
    return value;
  }

  public invalidateCache(prefix?: string): void {
    if (!prefix) {
      this.readCache.clear();
      return;
    }
    for (const k of this.readCache.keys()) {
      if (k.startsWith(prefix)) this.readCache.delete(k);
    }
  }
  /**
   * Returns true when Supabase is configured AND either we are in production mode
   * (!DEMO_MODE_ENABLED) or the browser has an active Supabase session.
   * Prevents unauthenticated demo mode (?role=admin) from firing anon RPC calls that return 42501.
   */
  private async shouldQuerySupabase(): Promise<boolean> {
    if (!isSupabaseConfigured() || !supabase) return false;
    if (!DEMO_MODE_ENABLED) return true;
    try {
      const session = await getSession();
      return Boolean(session?.access_token);
    } catch {
      return false;
    }
  }

  /**
   * Builds HTTP headers containing the signed-in administrator's Supabase Bearer token.
   */
  private async getAuthHeaders(extraHeaders?: Record<string, string>): Promise<Record<string, string>> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...extraHeaders
    };
    if (isSupabaseConfigured()) {
      try {
        const session = await getSession();
        if (session?.access_token) {
          headers['Authorization'] = `Bearer ${session.access_token}`;
          return headers;
        }
      } catch (_) {}
    }
    if (DEMO_MODE_ENABLED) {
      headers['x-user-id'] = 'user-admin-cbe';
    }
    return headers;
  }

  /**
   * Fetches admin role & permissions from admin_roles.
   * Production default is no access: returns role null and an empty permissions list.
   * Keeps the super_admin demo fallback ONLY when DEMO_MODE_ENABLED is true.
   * Handles Postgres 42501 as "You don't have access" without retries.
   */
  public async getAdminRoles(userId?: string): Promise<{ roleInfo: AdminRoleInfo | null; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const targetUserId = userId || (await supabase.auth.getUser()).data.user?.id;
        if (targetUserId) {
          const { data, error } = await supabase
            .from('admin_roles')
            .select('user_id, role, created_by, created_at')
            .eq('user_id', targetUserId)
            .maybeSingle();

          if (error) {
            if (error.code === '42501' || error.message?.includes('42501') || error.message?.toLowerCase().includes('permission denied')) {
              return {
                roleInfo: {
                  userId: targetUserId,
                  role: null,
                  permissions: []
                },
                error: handleSupabaseError(error)
              };
            }
            if (!DEMO_MODE_ENABLED) {
              return {
                roleInfo: {
                  userId: targetUserId,
                  role: null,
                  permissions: []
                },
                error: handleSupabaseError(error)
              };
            }
          }

          if (data) {
            const resolvedRole = (data.role || 'read_only_admin') as AdminRoleInfo['role'];
            return {
              roleInfo: {
                userId: data.user_id,
                role: resolvedRole,
                canPublishContent: resolvedRole === 'super_admin' || resolvedRole === 'content_admin',
                permissions: resolvedRole === 'super_admin'
                  ? ['overview', 'content', 'analytics', 'reports', 'users', 'payments', 'game_settings', 'notifications', 'roles_audit']
                  : ['overview', 'content', 'analytics', 'reports', 'users']
              }
            };
          }

          // User authenticated, but no record in admin_roles table
          if (!DEMO_MODE_ENABLED) {
            return {
              roleInfo: {
                userId: targetUserId,
                role: null,
                permissions: []
              },
              error: { isAccessDenied: true, message: "You don't have access" }
            };
          }
        } else {
          if (!DEMO_MODE_ENABLED) {
            return {
              roleInfo: {
                userId: '',
                role: null,
                permissions: []
              },
              error: { isAccessDenied: true, message: "You don't have access" }
            };
          }
        }
      } catch (err: any) {
        if (!DEMO_MODE_ENABLED) {
          return {
            roleInfo: {
              userId: userId || '',
              role: null,
              permissions: []
            },
            error: handleSupabaseError(err)
          };
        }
      }
    }

    // Demo role fallback ONLY when DEMO_MODE_ENABLED is true
    if (DEMO_MODE_ENABLED) {
      return {
        roleInfo: {
          userId: 'admin-default',
          role: 'super_admin',
          permissions: ['overview', 'content', 'analytics', 'reports', 'users', 'payments', 'game_settings', 'notifications', 'roles_audit']
        }
      };
    }

    // Production default: no access (role null, empty permissions)
    return {
      roleInfo: {
        userId: userId || '',
        role: null,
        permissions: []
      },
      error: { isAccessDenied: true, message: "You don't have access" }
    };
  }

  /**
   * Lists all administrator role assignments from public.admin_roles.
   */
  public async listAdminRoles(): Promise<{ roles: AdminRoleAssignment[]; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const { data, error } = await supabase
          .from('admin_roles')
          .select('user_id, role, created_by, created_at')
          .order('created_at', { ascending: false });
        if (error) {
          if (error.code === '42501') return { roles: [], error: handleSupabaseError(error) };
        } else if (Array.isArray(data)) {
          return {
            roles: data.map((r: any) => ({
              user_id: r.user_id,
              role: r.role,
              created_by: r.created_by ?? null,
              created_at: r.created_at
            }))
          };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { roles: [], error: handleSupabaseError(err) };
      }
    }
    return { roles: [] };
  }

  /**
   * Writes an immutable entry to public.admin_audit_log via SECURITY DEFINER RPC
   * admin_log_audit_event() (actor_id is derived server-side from auth.uid()).
   */
  public async writeAuditLog(
    action: string,
    entity: string,
    entityId?: string | null,
    details?: Record<string, unknown>
  ): Promise<{ success: boolean; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const { error } = await supabase.rpc('admin_log_audit_event', {
          p_action: action,
          p_entity: entity,
          p_entity_id: entityId ?? null,
          p_details: details ?? {}
        });
        this.invalidateCache('audit_logs');
        if (error) return { success: false, error: handleSupabaseError(error) };
        return { success: true };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }
    return { success: true };
  }

  /**
   * Grants or updates an admin role assignment (super_admin enforced by Postgres RLS).
   * Writes an immutable entry to admin_audit_log.
   */
  public async upsertAdminRole(
    userId: string,
    role: string,
    reason?: string
  ): Promise<{ success: boolean; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const actorId = (await supabase.auth.getUser()).data.user?.id || null;
        const { error } = await supabase
          .from('admin_roles')
          .upsert({ user_id: userId, role, created_by: actorId }, { onConflict: 'user_id' });
        if (error) return { success: false, error: handleSupabaseError(error) };
        // Server-side AFTER trigger trg_audit_admin_roles guarantees the single admin_audit_log entry.
        this.invalidateCache('audit_logs');
        return { success: true };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }
    return { success: true };
  }

  /**
   * Revokes an admin role assignment (super_admin enforced by Postgres RLS).
   * Writes an immutable entry to admin_audit_log.
   */
  public async revokeAdminRole(
    userId: string,
    reason?: string
  ): Promise<{ success: boolean; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const { error } = await supabase.from('admin_roles').delete().eq('user_id', userId);
        if (error) return { success: false, error: handleSupabaseError(error) };
        // Server-side AFTER trigger trg_audit_admin_roles guarantees the single admin_audit_log entry.
        this.invalidateCache('audit_logs');
        return { success: true };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }
    return { success: true };
  }

  /**
   * Fetches overview cards using admin_get_overview RPC and questions count.
   * Maps exact Postgres column keys returned by admin_get_overview().
   */
  public async getOverview(forceRefresh: boolean = false): Promise<{ stats: AdminOverviewStats; error?: AdminServiceError }> {
    if (!forceRefresh) {
      const cached = this.getCached<{ stats: AdminOverviewStats }>('overview');
      if (cached) return cached;
    }
    if (await this.shouldQuerySupabase()) {
      try {
        const [rpcRes, qCountRes] = await Promise.all([
          supabase.rpc('admin_get_overview'),
          supabase.from('questions').select('id', { count: 'exact', head: true })
        ]);

        if (rpcRes.error) {
          if (rpcRes.error.code === '42501') return { stats: this.defaultStats(), error: handleSupabaseError(rpcRes.error) };
        } else if (rpcRes.data) {
          const d = rpcRes.data as Record<string, any>;
          const dbQuestionsCount = typeof qCountRes.count === 'number' ? qCountRes.count : undefined;
          return {
            stats: {
              totalLearners: Number(d.learners ?? d.total_learners ?? 0),
              totalParents: Number(d.parents ?? 0),
              activeToday: Number(d.dau ?? d.active_today ?? 0),
              wau: Number(d.wau ?? 0),
              mau: Number(d.mau ?? 0),
              totalQuestions: dbQuestionsCount !== undefined && dbQuestionsCount > 0
                ? dbQuestionsCount
                : Number(d.total_questions ?? 8740),
              pendingReviews: Number(d.questions_in_review ?? d.pending_reviews ?? 0),
              openReports: Number(d.open_reports ?? 0),
              totalRevenueKes: Number(d.revenue_30d_kes ?? d.total_revenue_kes ?? 0),
              activeSubscriptions: Number(d.active_subscriptions ?? 0),
              trialingSubscriptions: Number(d.trialing ?? 0),
              failedPayments7d: Number(d.failed_payments_7d ?? 0),
              d1RetentionPct: Number(d.d1_retention_pct ?? 0),
              d7RetentionPct: Number(d.d7_retention_pct ?? 0),
              systemHealthStatus: (d.system_health_status as any) || 'HEALTHY'
            }
          };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { stats: this.defaultStats(), error: handleSupabaseError(err) };
      }
    }

    return { stats: this.defaultStats() };
  }

  private defaultStats(): AdminOverviewStats {
    return {
      totalLearners: DEMO_MODE_ENABLED ? 1420 : 0,
      totalParents: DEMO_MODE_ENABLED ? 410 : 0,
      activeToday: DEMO_MODE_ENABLED ? 312 : 0,
      wau: DEMO_MODE_ENABLED ? 840 : 0,
      mau: DEMO_MODE_ENABLED ? 1280 : 0,
      totalQuestions: 8740,
      pendingReviews: DEMO_MODE_ENABLED ? 48 : 0,
      openReports: DEMO_MODE_ENABLED ? 7 : 0,
      totalRevenueKes: DEMO_MODE_ENABLED ? 184500 : 0,
      activeSubscriptions: DEMO_MODE_ENABLED ? 110 : 0,
      trialingSubscriptions: DEMO_MODE_ENABLED ? 45 : 0,
      failedPayments7d: 0,
      d1RetentionPct: 0,
      d7RetentionPct: 0,
      systemHealthStatus: 'HEALTHY'
    };
  }

  /**
   * Fetches daily active learners from get_admin_daily_active_learners RPC.
   */
  public async getDailyActiveLearners(days: number = 14): Promise<{ dau: DailyActiveItem[]; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const { data, error } = await supabase.rpc('get_admin_daily_active_learners', { p_days: days });
        if (error) {
          if (error.code === '42501') return { dau: [], error: handleSupabaseError(error) };
        } else if (Array.isArray(data)) {
          return {
            dau: data.map((r: any) => ({
              activity_date: String(r.activity_date || ''),
              active_learners_count: Number(r.active_learners_count ?? 0),
              total_attempts: Number(r.total_attempts ?? 0),
              success_rate_pct: Number(r.success_rate_pct ?? 0)
            }))
          };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { dau: [], error: handleSupabaseError(err) };
      }
    }

    if (!DEMO_MODE_ENABLED) {
      return { dau: [] };
    }

    const dates = ['10-18', '10-19', '10-20', '10-21', '10-22', '10-23', '10-24'];
    return {
      dau: dates.map((d, i) => ({
        activity_date: `2026-${d}`,
        active_learners_count: 240 + i * 18 + (i % 2 === 0 ? 15 : -10),
        total_attempts: 1200 + i * 90,
        success_rate_pct: 78 + (i % 4)
      }))
    };
  }

  /**
   * Fetches system health from get_system_health RPC.
   */
  public async getSystemHealth(): Promise<{ status: 'HEALTHY' | 'DEGRADED' | 'DOWN'; latencyMs: number; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const start = Date.now();
        const { data, error } = await supabase.rpc('get_system_health');
        const latencyMs = Date.now() - start;

        if (error && error.code === '42501') return { status: 'DEGRADED', latencyMs, error: handleSupabaseError(error) };
        if (Array.isArray(data)) {
          const hasDown = data.some((r: any) => String(r.status || '').toLowerCase() === 'down');
          const hasDegraded = data.some((r: any) => String(r.status || '').toLowerCase() === 'degraded');
          return {
            status: hasDown ? 'DOWN' : hasDegraded ? 'DEGRADED' : 'HEALTHY',
            latencyMs
          };
        }
        if (data) {
          const rawStatus = typeof data === 'string' ? data : (data?.status || 'HEALTHY');
          return {
            status: String(rawStatus).toUpperCase() as 'HEALTHY' | 'DEGRADED' | 'DOWN',
            latencyMs
          };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { status: 'DEGRADED', latencyMs: 0, error: handleSupabaseError(err) };
      }
    }

    return { status: 'HEALTHY', latencyMs: 38 };
  }

  /**
   * Changes question status using admin_set_question_status RPC and server API.
   */
  public async setQuestionStatus(questionId: string, status: ContentStatus): Promise<{ success: boolean; error?: AdminServiceError }> {
    let rpcDenied: AdminServiceError | undefined;

    if (await this.shouldQuerySupabase()) {
      try {
        const { error } = await supabase.rpc('admin_set_question_status', {
          p_question_id: questionId,
          p_status: status
        });
        if (error) {
          rpcDenied = handleSupabaseError(error);
        }
      } catch (err: any) {
        rpcDenied = handleSupabaseError(err);
      }
    }

    if (rpcDenied) return { success: false, error: rpcDenied };
    // Server-side RPC admin_set_question_status already inserts into admin_audit_log.
    this.invalidateCache('audit_logs');

    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch(`/api/admin/questions/${encodeURIComponent(questionId)}/status`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ status })
      });
      if (res.status === 401 || res.status === 403) {
        return { success: false, error: { isAccessDenied: true, message: "You don't have access" } };
      }
    } catch (_) {}

    return { success: true };
  }

  /**
   * Alias for setQuestionStatus for backwards compatibility.
   */
  public async updateQuestionStatus(questionId: string, status: ContentStatus): Promise<{ success: boolean; error?: AdminServiceError }> {
    return this.setQuestionStatus(questionId, status);
  }

  /**
   * Bulk updates question status.
   */
  public async bulkSetQuestionStatus(questionIds: string[], status: ContentStatus): Promise<{ success: boolean; error?: AdminServiceError }> {
    for (const id of questionIds) {
      const res = await this.setQuestionStatus(id, status);
      if (!res.success && res.error?.isAccessDenied) {
        return res;
      }
    }
    return { success: true };
  }

  /**
   * Creates or edits a curriculum question via /api/admin/questions and Supabase.
   */
  public async saveQuestion(question: Partial<Question>, isEdit: boolean = false): Promise<{ success: boolean; question?: Question; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders();
      const endpoint = isEdit && question.id
        ? `/api/admin/questions/${encodeURIComponent(question.id)}`
        : '/api/admin/questions';
      const method = isEdit && question.id ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers,
        body: JSON.stringify(question)
      });

      if (res.status === 401 || res.status === 403) {
        return { success: false, error: { isAccessDenied: true, message: "You don't have access" } };
      }

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: { isAccessDenied: false, message: json.error || 'Failed to save question.' } };
      }

      const savedQuestion: Question = json.question || (question as Question);

      // Best-effort sync to public.questions in Supabase
      if (isSupabaseConfigured() && supabase && savedQuestion.id) {
        try {
          await supabase.from('questions').upsert({
            id: savedQuestion.id,
            sub_strand_id: savedQuestion.subStrandId || 'substrand-numbers',
            question_type: savedQuestion.type || 'MULTIPLE_CHOICE',
            prompt: savedQuestion.prompt,
            options: savedQuestion.options || [],
            correct_answer: savedQuestion.correctOptionId || '',
            explanation: savedQuestion.explanation || '',
            socratic_hint: savedQuestion.socraticHint || '',
            difficulty: savedQuestion.difficulty || 'EASY',
            content_status: savedQuestion.contentStatus || 'REVIEW'
          }, { onConflict: 'id' });
        } catch (_) {}
      }

      return { success: true, question: savedQuestion };
    } catch (err: any) {
      return { success: false, error: handleSupabaseError(err) };
    }
  }

  /**
   * Fetches hardest questions from get_admin_question_failure_rates.
   */
  public async getHardestQuestions(): Promise<{ failures: HardestQuestionItem[]; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const { data, error } = await supabase.rpc('get_admin_question_failure_rates');
        if (error) {
          if (error.code === '42501') return { failures: [], error: handleSupabaseError(error) };
        } else if (Array.isArray(data) && data.length > 0) {
          return { failures: data };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { failures: [], error: handleSupabaseError(err) };
      }
    }

    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch('/api/admin/failure-rates', { headers });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.failureRates) && json.failureRates.length > 0) {
          return { failures: json.failureRates };
        }
      }
    } catch (_) {}

    if (!DEMO_MODE_ENABLED) {
      return { failures: [] };
    }

    return {
      failures: [
        {
          question_id: 'q-math-frac-01',
          prompt: 'Which fraction is equivalent to 3/4?',
          question_type: 'MULTIPLE_CHOICE',
          sub_strand_id: 'substrand-fractions',
          difficulty: 'MEDIUM',
          total_attempts: 184,
          failed_attempts: 92,
          failure_rate_pct: 50.0,
          avg_time_ms: 18400
        },
        {
          question_id: 'q-sci-states-03',
          prompt: 'What happens to water particles when cooled from liquid to solid?',
          question_type: 'MULTIPLE_CHOICE',
          sub_strand_id: 'substrand-matter',
          difficulty: 'HARD',
          total_attempts: 142,
          failed_attempts: 68,
          failure_rate_pct: 47.9,
          avg_time_ms: 22100
        }
      ]
    };
  }

  /**
   * Fetches lesson completion rates from get_admin_lesson_completion_rates.
   */
  public async getLessonCompletionRates(): Promise<{ completions: LessonCompletionItem[]; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const { data, error } = await supabase.rpc('get_admin_lesson_completion_rates');
        if (error) {
          if (error.code === '42501') return { completions: [], error: handleSupabaseError(error) };
        } else if (Array.isArray(data) && data.length > 0) {
          return { completions: data };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { completions: [], error: handleSupabaseError(err) };
      }
    }

    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch('/api/admin/lesson-completion-rates', { headers });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.completionRates) && json.completionRates.length > 0) {
          return { completions: json.completionRates };
        }
      }
    } catch (_) {}

    if (!DEMO_MODE_ENABLED) {
      return { completions: [] };
    }

    return {
      completions: [
        {
          lesson_id: 'mission-01-seedlings',
          total_learners: 320,
          completed_count: 298,
          completion_rate_pct: 93.1,
          avg_score_pct: 88.4,
          avg_stars: 2.8
        },
        {
          lesson_id: 'mission-02-fractions',
          total_learners: 280,
          completed_count: 215,
          completion_rate_pct: 76.8,
          avg_score_pct: 74.2,
          avg_stars: 2.3
        }
      ]
    };
  }

  /**
   * Fetches learner problem reports from public.reports (and get_admin_open_reports RPC).
   */
  public async getProblemReports(status: 'OPEN' | 'RESOLVED' | 'DISMISSED' | 'ALL' = 'OPEN'): Promise<{ reports: ProblemReportItem[]; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        if (status === 'OPEN') {
          const { data: rpcData, error: rpcErr } = await supabase.rpc('get_admin_open_reports');
          if (rpcErr && rpcErr.code === '42501') {
            return { reports: [], error: handleSupabaseError(rpcErr) };
          }
          if (!rpcErr && Array.isArray(rpcData)) {
            return {
              reports: rpcData.map((r: any) => ({
                report_id: r.report_id || r.id,
                question_id: r.question_id,
                prompt: r.prompt || `Question ${r.question_id}`,
                question_type: r.question_type || 'MULTIPLE_CHOICE',
                sub_strand_id: r.sub_strand_id || 'general',
                learner_id: r.learner_id || 'anonymous',
                note: r.note || '',
                status: (r.status || 'OPEN') as 'OPEN' | 'RESOLVED' | 'DISMISSED',
                created_at: r.created_at || new Date().toISOString()
              }))
            };
          }
        }

        let query = supabase
          .from('reports')
          .select('id, question_id, learner_id, note, status, created_at, updated_at, questions(prompt, question_type, sub_strand_id)');
        if (status !== 'ALL') {
          query = query.eq('status', status);
        }
        const { data, error } = await query.order('created_at', { ascending: false });

        if (error) {
          if (error.code === '42501') return { reports: [], error: handleSupabaseError(error) };
        } else if (Array.isArray(data)) {
          return {
            reports: data.map((r: any) => ({
              report_id: r.report_id || r.id,
              question_id: r.question_id,
              prompt: r.prompt || r.questions?.prompt || `Question ${r.question_id}`,
              question_type: r.question_type || r.questions?.question_type || 'MULTIPLE_CHOICE',
              sub_strand_id: r.sub_strand_id || r.questions?.sub_strand_id || 'general',
              learner_id: r.learner_id || 'anonymous',
              note: r.note || '',
              status: (r.status || 'OPEN') as 'OPEN' | 'RESOLVED' | 'DISMISSED',
              created_at: r.created_at || new Date().toISOString()
            }))
          };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { reports: [], error: handleSupabaseError(err) };
      }
    }

    if (!DEMO_MODE_ENABLED) {
      return { reports: [] };
    }

    return {
      reports: [
        {
          report_id: 'rep-01',
          question_id: 'q-kisw-ngeli-04',
          prompt: 'Chagua ngeli sahihi ya neno: kitabu',
          question_type: 'MULTIPLE_CHOICE',
          sub_strand_id: 'substrand-ngeli',
          learner_id: 'student-amina-01',
          note: 'Option C has a typo in Swahili explanation word "ki-vi"',
          status: 'OPEN',
          created_at: new Date(Date.now() - 3600000 * 5).toISOString()
        }
      ]
    };
  }

  /**
   * Resolves or dismisses a problem report using resolve_problem_report RPC and public.reports.
   */
  public async updateReportStatus(reportId: string, status: 'RESOLVED' | 'DISMISSED'): Promise<{ success: boolean; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const { error: rpcErr } = await supabase.rpc('resolve_problem_report', {
          p_report_id: reportId,
          p_status: status
        });

        if (!rpcErr) {
          await this.writeAuditLog('RESOLVE_REPORT', 'reports', reportId, { status });
          return { success: true };
        }
        if (rpcErr.code === '42501') return { success: false, error: handleSupabaseError(rpcErr) };

        const { error } = await supabase
          .from('reports')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('id', reportId);

        if (error) return { success: false, error: handleSupabaseError(error) };
        await this.writeAuditLog('RESOLVE_REPORT', 'reports', reportId, { status });
        return { success: true };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }

    return { success: true };
  }

  /**
   * Lists all users from public.profiles enriched with auth emails where available.
   */
  public async listUsers(filter?: { role?: string; gradeId?: string }): Promise<{ users: AdminUserItem[]; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        let query = supabase
          .from('profiles')
          .select('id, role, display_name, grade_id, school_name, avatar, parent_user_id, xp, coins, streak_days, hearts, created_at')
          .order('created_at', { ascending: false })
          .limit(200);

        if (filter?.role && filter.role !== 'ALL') {
          query = query.eq('role', filter.role.toLowerCase());
        }
        if (filter?.gradeId && filter.gradeId !== 'ALL') {
          query = query.eq('grade_id', filter.gradeId);
        }

        const [profilesRes, emailSearchRes] = await Promise.all([
          query,
          supabase.rpc('admin_search_users', { p_query: '.com', p_limit: 100 })
        ]);

        if (profilesRes.error) {
          if (profilesRes.error.code === '42501') return { users: [], error: handleSupabaseError(profilesRes.error) };
        } else if (Array.isArray(profilesRes.data)) {
          const emailMap = new Map<string, string>();
          if (Array.isArray(emailSearchRes.data)) {
            for (const row of emailSearchRes.data) {
              if (row.user_id && row.email) {
                emailMap.set(row.user_id, row.email);
              }
            }
          }

          return {
            users: profilesRes.data.map((p: any) => ({
              id: p.id,
              email: emailMap.get(p.id) || p.email || '—',
              name: p.display_name || p.name || 'Unnamed User',
              role: p.role || 'learner',
              grade_id: p.grade_id || null,
              school_name: p.school_name || null,
              parent_user_id: p.parent_user_id || null,
              avatar: p.avatar || null,
              xp: Number(p.xp ?? 0),
              coins: Number(p.coins ?? 0),
              streak_days: Number(p.streak_days ?? 0),
              hearts: Number(p.hearts ?? 5),
              created_at: p.created_at || new Date().toISOString()
            }))
          };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { users: [], error: handleSupabaseError(err) };
      }
    }

    if (!DEMO_MODE_ENABLED) {
      return { users: [] };
    }

    const sampleUsers: AdminUserItem[] = [
      { id: 'usr-01', email: 'parent.grace@gmail.com', name: 'Grace Waweru (Mama Amina)', role: 'parent', created_at: '2026-09-01T08:00:00Z' },
      { id: 'usr-02', email: 'amina@jifuno.ke', name: 'Amina Kiprono', role: 'learner', grade_id: 'grade-4', xp: 420, coins: 185, streak_days: 5, hearts: 5, created_at: '2026-09-02T10:00:00Z' },
      { id: 'usr-03', email: 'mwalimu.ochieng@gmail.com', name: 'Mwalimu Dennis Ochieng', role: 'teacher', created_at: '2026-08-20T12:00:00Z' },
      { id: 'usr-04', email: 'wanjala@jifuno.ke', name: 'Wanjala Wafula', role: 'admin', created_at: '2026-08-01T09:00:00Z' }
    ];
    return { users: sampleUsers };
  }

  /**
   * Searches users with admin_search_users RPC (min 3 chars required).
   */
  public async searchUsers(searchQuery: string): Promise<{ users: AdminUserItem[]; error?: AdminServiceError }> {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 3) {
      return { users: [] };
    }

    if (await this.shouldQuerySupabase()) {
      try {
        const { data, error } = await supabase.rpc('admin_search_users', {
          p_query: trimmed,
          p_limit: 50
        });

        if (error) {
          if (error.code === '42501') return { users: [], error: handleSupabaseError(error) };
        } else if (Array.isArray(data)) {
          return {
            users: data.map((r: any) => ({
              id: r.user_id || r.id,
              email: r.email || '—',
              name: r.display_name || r.name || 'Unnamed User',
              role: r.role || 'learner',
              grade_id: r.grade_id || null,
              parent_user_id: r.parent_user_id || null,
              created_at: r.created_at || new Date().toISOString()
            }))
          };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { users: [], error: handleSupabaseError(err) };
      }
    }

    if (!DEMO_MODE_ENABLED) {
      return { users: [] };
    }

    const sampleUsers: AdminUserItem[] = [
      { id: 'usr-01', email: 'parent.grace@gmail.com', name: 'Grace Waweru (Mama Amina)', role: 'parent', created_at: '2026-09-01T08:00:00Z' },
      { id: 'usr-02', email: 'amina@jifuno.ke', name: 'Amina Kiprono', role: 'student', created_at: '2026-09-02T10:00:00Z', xp: 420, coins: 185 },
      { id: 'usr-03', email: 'mwalimu.ochieng@gmail.com', name: 'Mwalimu Dennis Ochieng', role: 'teacher', created_at: '2026-08-20T12:00:00Z' },
      { id: 'usr-04', email: 'wanjala@jifuno.ke', name: 'Wanjala Wafula', role: 'admin', created_at: '2026-08-01T09:00:00Z' }
    ];

    const filtered = sampleUsers.filter(u =>
      u.name.toLowerCase().includes(trimmed.toLowerCase()) ||
      u.email.toLowerCase().includes(trimmed.toLowerCase())
    );

    return { users: filtered };
  }

  /**
   * Fetches payments from mpesa_payments table and normalizes Postgres column names.
   */
  public async getMpesaPayments(): Promise<{ payments: MpesaPaymentItem[]; error?: AdminServiceError }> {
    const cached = this.getCached<{ payments: MpesaPaymentItem[] }>('mpesa_payments');
    if (cached) return cached;

    if (await this.shouldQuerySupabase()) {
      try {
        const { data, error } = await supabase
          .from('mpesa_payments')
          .select('id, parent_id, plan, amount, phone, merchant_request_id, checkout_request_id, status, result_code, result_desc, mpesa_receipt, created_at')
          .order('created_at', { ascending: false })
          .limit(100);

        if (error) {
          if (error.code === '42501') return { payments: [], error: handleSupabaseError(error) };
          // Staging fallback: payment_transactions table
          const fallback = await supabase
            .from('payment_transactions')
            .select('id, user_id, plan_id, amount_kes, phone_number, merchant_request_id, checkout_request_id, status, failure_reason, mpesa_receipt_number, created_at')
            .order('created_at', { ascending: false })
            .limit(100);
          if (fallback.error?.code === '42501') return { payments: [], error: handleSupabaseError(fallback.error) };
          if (Array.isArray(fallback.data)) {
            return this.setCached('mpesa_payments', {
              payments: fallback.data.map((r: any) => ({
                id: String(r.id),
                parent_id: r.user_id,
                checkout_request_id: r.checkout_request_id || r.merchant_request_id || String(r.id),
                phone_number: r.phone_number || 'N/A',
                amount_kes: Number(r.amount_kes ?? 0),
                mpesa_receipt_number: r.mpesa_receipt_number || undefined,
                status: String(r.status || 'PENDING').toUpperCase() as 'SUCCESS' | 'FAILED' | 'PENDING' | 'CANCELLED',
                failure_reason: r.failure_reason || undefined,
                plan_id: String(r.plan_id || 'SUBSCRIPTION').toUpperCase(),
                created_at: r.created_at || new Date().toISOString()
              }))
            });
          }
        } else if (Array.isArray(data)) {
          return this.setCached('mpesa_payments', {
            payments: data.map((r: any) => ({
              id: r.id,
              parent_id: r.parent_id,
              checkout_request_id: r.checkout_request_id || r.merchant_request_id || r.id,
              phone_number: r.phone || 'N/A',
              amount_kes: Number(r.amount ?? 0),
              mpesa_receipt_number: r.mpesa_receipt || undefined,
              status: String(r.status || 'PENDING').toUpperCase() as 'SUCCESS' | 'FAILED' | 'PENDING' | 'CANCELLED',
              failure_reason: (String(r.status || '').toLowerCase() === 'failed' || String(r.status || '').toLowerCase() === 'cancelled') ? r.result_desc : undefined,
              plan_id: String(r.plan || 'SUBSCRIPTION').toUpperCase(),
              created_at: r.created_at || new Date().toISOString()
            }))
          });
        }
      } catch (err: any) {
        if (err?.code === '42501') return { payments: [], error: handleSupabaseError(err) };
      }
    }

    if (!DEMO_MODE_ENABLED) {
      return { payments: [] };
    }

    return {
      payments: [
        {
          id: 'pay-01',
          checkout_request_id: 'ws_CO_24102026_001',
          phone_number: '254712***678',
          amount_kes: 450,
          mpesa_receipt_number: 'SHK1849204',
          status: 'SUCCESS',
          plan_id: 'MONTHLY',
          created_at: new Date(Date.now() - 3600000 * 2).toISOString()
        },
        {
          id: 'pay-02',
          checkout_request_id: 'ws_CO_24102026_002',
          phone_number: '254722***111',
          amount_kes: 150,
          mpesa_receipt_number: undefined,
          status: 'FAILED',
          failure_reason: '1032 - Request cancelled by user',
          plan_id: 'WEEKLY',
          created_at: new Date(Date.now() - 3600000 * 4).toISOString()
        },
        {
          id: 'pay-03',
          checkout_request_id: 'ws_CO_24102026_003',
          phone_number: '254733***888',
          amount_kes: 1200,
          mpesa_receipt_number: 'SHK1849921',
          status: 'SUCCESS',
          plan_id: 'TERMLY',
          created_at: new Date(Date.now() - 3600000 * 18).toISOString()
        }
      ]
    };
  }

  /**
   * Fetches parent subscriptions from public.subscriptions.
   */
  public async getSubscriptions(): Promise<{ subscriptions: AdminSubscriptionItem[]; error?: AdminServiceError }> {
    const cached = this.getCached<{ subscriptions: AdminSubscriptionItem[] }>('subscriptions');
    if (cached) return cached;

    if (await this.shouldQuerySupabase()) {
      try {
        const { data, error } = await supabase
          .from('subscriptions')
          .select('parent_id, plan, status, trial_ends_at, current_period_end, mpesa_receipt, created_at, updated_at')
          .order('updated_at', { ascending: false })
          .limit(150);
        if (error) {
          if (error.code === '42501') return { subscriptions: [], error: handleSupabaseError(error) };
        } else if (Array.isArray(data)) {
          return this.setCached('subscriptions', {
            subscriptions: data.map((d: any) => ({
              parent_id: d.parent_id,
              plan: d.plan || 'monthly',
              status: d.status || 'active',
              trial_ends_at: d.trial_ends_at ?? null,
              current_period_end: d.current_period_end ?? null,
              last_payment_id: d.mpesa_receipt ?? null,
              created_at: d.created_at,
              updated_at: d.updated_at
            }))
          });
        }
      } catch (err: any) {
        if (err?.code === '42501') return { subscriptions: [], error: handleSupabaseError(err) };
      }
    }
    return { subscriptions: [] };
  }

  /**
   * Fetches game settings (XP & Hearts values) from key-value rows in public.game_settings.
   */
  public async getGameSettings(): Promise<{ settings: GameSettingsConfig; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const { data, error } = await supabase.from('game_settings').select('key, value');
        if (error && error.code === '42501') return { settings: this.defaultGameSettings(), error: handleSupabaseError(error) };
        if (Array.isArray(data) && data.length > 0) {
          const kv: Record<string, any> = {};
          for (const row of data) {
            if (row && typeof row.key === 'string') {
              kv[row.key] = row.value;
            }
          }
          const defaults = this.defaultGameSettings();
          return {
            settings: {
              baseXpPerCorrect: Number(kv.xp_correct ?? kv.base_xp_per_correct ?? defaults.baseXpPerCorrect),
              speedBonusXp: Number(kv.speed_bonus_xp ?? kv.xp_wrong ?? defaults.speedBonusXp),
              streakBonusXp: Number(kv.streak_bonus_xp ?? kv.streak_freeze_every_days ?? defaults.streakBonusXp),
              maxHearts: Number(kv.max_hearts ?? defaults.maxHearts),
              heartRegenMinutes: Number(kv.heart_regen_minutes ?? defaults.heartRegenMinutes)
            }
          };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { settings: this.defaultGameSettings(), error: handleSupabaseError(err) };
      }
    }

    try {
      const raw = localStorage.getItem('jifuno_admin_game_settings');
      if (raw) return { settings: JSON.parse(raw) };
    } catch {}

    return { settings: this.defaultGameSettings() };
  }

  public defaultGameSettings(): GameSettingsConfig {
    return {
      baseXpPerCorrect: 10,
      speedBonusXp: 2,
      streakBonusXp: 5,
      maxHearts: 5,
      heartRegenMinutes: 30
    };
  }

  /**
   * Saves updated game settings to public.game_settings key-value table.
   */
  public async updateGameSettings(settings: GameSettingsConfig): Promise<{ success: boolean; error?: AdminServiceError }> {
    try {
      localStorage.setItem('jifuno_admin_game_settings', JSON.stringify(settings));
    } catch {}

    if (await this.shouldQuerySupabase()) {
      try {
        const now = new Date().toISOString();
        const rows = [
          { key: 'xp_correct', value: settings.baseXpPerCorrect, description: 'XP awarded for a correct answer', updated_at: now },
          { key: 'speed_bonus_xp', value: settings.speedBonusXp, description: 'Speed / participation bonus XP', updated_at: now },
          { key: 'streak_bonus_xp', value: settings.streakBonusXp, description: 'Streak bonus XP', updated_at: now },
          { key: 'max_hearts', value: settings.maxHearts, description: 'Maximum hearts for a learner', updated_at: now },
          { key: 'heart_regen_minutes', value: settings.heartRegenMinutes, description: 'Minutes to regenerate one heart', updated_at: now }
        ];

        const { error } = await supabase.from('game_settings').upsert(rows, { onConflict: 'key' });
        if (error) return { success: false, error: handleSupabaseError(error) };
        // Server-side AFTER trigger trg_audit_game_settings guarantees one admin_audit_log row per changed setting.
        this.invalidateCache('audit_logs');
        return { success: true };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }

    return { success: true };
  }

  /**
   * Fetches notification campaigns and normalizes lowercase Postgres enums & JSONB audience.
   */
  public async getNotificationCampaigns(): Promise<{ campaigns: NotificationCampaignDraft[]; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const { data, error } = await supabase
          .from('notification_campaigns')
          .select('id, title, body, channel, audience, status, created_at')
          .order('created_at', { ascending: false });
        if (error && error.code === '42501') return { campaigns: [], error: handleSupabaseError(error) };
        if (Array.isArray(data)) {
          return {
            campaigns: data.map((r: any) => ({
              id: r.id,
              title: r.title || 'Untitled Campaign',
              body: r.body || '',
              channel: (r.audience?.channels || String(r.channel || 'PUSH').toUpperCase()) as 'PUSH' | 'SMS' | 'BOTH',
              audience: (typeof r.audience === 'string' ? r.audience : (r.audience?.target || 'ALL_PARENTS')) as any,
              status: String(r.status || 'DRAFT').toUpperCase() as 'DRAFT' | 'SCHEDULED' | 'SENT' | 'CANCELLED',
              created_at: r.created_at || new Date().toISOString()
            }))
          };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { campaigns: [], error: handleSupabaseError(err) };
      }
    }

    try {
      const raw = localStorage.getItem('jifuno_admin_notifications');
      if (raw) return { campaigns: JSON.parse(raw) };
    } catch {}

    if (!DEMO_MODE_ENABLED) {
      return { campaigns: [] };
    }

    return {
      campaigns: [
        {
          id: 'camp-01',
          title: 'Weekly Progress Reports are Ready! 📊',
          body: 'Check out what your child achieved in Math & Science this week on Jifuno.',
          channel: 'BOTH',
          audience: 'ALL_PARENTS',
          status: 'SENT',
          created_at: new Date(Date.now() - 3600000 * 24).toISOString()
        },
        {
          id: 'camp-02',
          title: 'Keep your streak alive! 🌟',
          body: 'Complete one 5-minute quest today to earn double savanna coins.',
          channel: 'PUSH',
          audience: 'ACTIVE_LEARNERS',
          status: 'DRAFT',
          created_at: new Date().toISOString()
        }
      ]
    };
  }

  /**
   * Saves or creates a notification campaign draft respecting public.notification_campaigns CHECK constraints.
   */
  public async saveNotificationCampaign(draft: Omit<NotificationCampaignDraft, 'id' | 'created_at'>): Promise<{ success: boolean; campaign?: NotificationCampaignDraft; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const dbChannel = draft.channel === 'SMS' ? 'sms' : 'push';
        const dbStatus = String(draft.status || 'DRAFT').toLowerCase();
        const dbAudience = {
          target: draft.audience,
          channels: draft.channel
        };

        const { data, error } = await supabase
          .from('notification_campaigns')
          .insert({
            title: draft.title,
            body: draft.body,
            channel: dbChannel,
            audience: dbAudience,
            status: dbStatus
          })
          .select('id, title, body, channel, audience, status, created_at')
          .maybeSingle();

        if (error) return { success: false, error: handleSupabaseError(error) };
        if (data) {
          await this.writeAuditLog('CREATE_NOTIFICATION_CAMPAIGN', 'notification_campaigns', String(data.id), {
            title: data.title,
            channel: draft.channel,
            audience: draft.audience,
            status: draft.status
          });
          return {
            success: true,
            campaign: {
              id: data.id,
              title: data.title,
              body: data.body,
              channel: draft.channel,
              audience: draft.audience,
              status: draft.status,
              created_at: data.created_at
            }
          };
        }
        return { success: true };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }

    const record: NotificationCampaignDraft = {
      ...draft,
      id: `camp-${Date.now()}`,
      created_at: new Date().toISOString()
    };

    try {
      const current = await this.getNotificationCampaigns();
      const updated = [record, ...current.campaigns];
      localStorage.setItem('jifuno_admin_notifications', JSON.stringify(updated));
    } catch {}

    return { success: true, campaign: record };
  }

  /**
   * Updates the status of an existing notification campaign.
   */
  public async updateNotificationCampaignStatus(
    campaignId: string,
    status: 'DRAFT' | 'SCHEDULED' | 'SENT' | 'CANCELLED'
  ): Promise<{ success: boolean; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const dbStatus = status.toLowerCase();
        const payload: Record<string, any> = { status: dbStatus };
        if (dbStatus === 'sent') {
          payload.sent_at = new Date().toISOString();
        }
        const { error } = await supabase
          .from('notification_campaigns')
          .update(payload)
          .eq('id', campaignId);
        if (error) return { success: false, error: handleSupabaseError(error) };
        await this.writeAuditLog('UPDATE_NOTIFICATION_CAMPAIGN', 'notification_campaigns', campaignId, { status });
        return { success: true };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }
    return { success: true };
  }

  /**
   * Fetches transactional email delivery logs from /api/admin/email-logs.
   */
  public async getEmailLogs(): Promise<{ logs: AdminEmailLogItem[]; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch('/api/admin/email-logs', { headers });
      if (res.status === 401 || res.status === 403) {
        return { logs: [], error: { isAccessDenied: true, message: "You don't have access" } };
      }
      if (res.ok) {
        const json = await res.json();
        return { logs: Array.isArray(json.logs) ? json.logs : [] };
      }
    } catch (_) {}
    return { logs: [] };
  }

  /**
   * Fetches immutable audit logs from public.admin_audit_log (singular).
   */
  public async getAuditLogs(forceRefresh: boolean = false): Promise<{ logs: AuditLogEntry[]; error?: AdminServiceError }> {
    if (!forceRefresh) {
      const cached = this.getCached<{ logs: AuditLogEntry[] }>('audit_logs');
      if (cached) return cached;
    }

    if (await this.shouldQuerySupabase()) {
      try {
        const { data, error } = await supabase
          .from('admin_audit_log')
          .select('id, actor_id, action, entity, entity_id, details, created_at')
          .order('created_at', { ascending: false })
          .limit(200);
        if (error) {
          if (error.code === '42501') return { logs: [], error: handleSupabaseError(error) };
          // Staging fallback: content_review_audit_logs
          const revRes = await supabase
            .from('content_review_audit_logs')
            .select('id, content_item_id, admin_id, admin_role, action, previous_status, new_status, reason, created_at')
            .order('created_at', { ascending: false })
            .limit(200);
          if (revRes.error?.code === '42501') return { logs: [], error: handleSupabaseError(revRes.error) };
          if (Array.isArray(revRes.data)) {
            return this.setCached('audit_logs', {
              logs: revRes.data.map((r: any) => ({
                id: String(r.id),
                admin_id: String(r.admin_id || ''),
                admin_name: `${r.admin_role || 'admin'} (${String(r.admin_id || '').slice(0, 8)})`,
                action: r.action || 'CONTENT_REVIEW',
                target_entity: `content_review_item:${r.content_item_id}`,
                details: r.reason || `${r.previous_status || ''} -> ${r.new_status || ''}`,
                created_at: r.created_at || new Date().toISOString()
              }))
            });
          }
        } else if (Array.isArray(data)) {
          return this.setCached('audit_logs', {
            logs: data.map((r: any) => ({
              id: String(r.id),
              admin_id: r.actor_id || '',
              admin_name: r.actor_id ? `Admin (${String(r.actor_id).slice(0, 8)})` : 'System Admin',
              action: r.action || 'ADMIN_ACTION',
              target_entity: r.entity_id ? `${r.entity || 'entity'}:${r.entity_id}` : (r.entity || 'system'),
              details: typeof r.details === 'object' && r.details !== null ? JSON.stringify(r.details) : String(r.details || ''),
              created_at: r.created_at || new Date().toISOString()
            }))
          });
        }
      } catch (err: any) {
        if (err?.code === '42501') return { logs: [], error: handleSupabaseError(err) };
      }
    }

    if (!DEMO_MODE_ENABLED) {
      return { logs: [] };
    }

    return {
      logs: [
        {
          id: 'aud-01',
          admin_id: 'admin-wanjala',
          admin_name: 'Wanjala Wafula',
          action: 'PUBLISH_QUESTION',
          target_entity: 'q-math-frac-01',
          details: 'Approved Grade 4 Fractions question into production pipeline',
          created_at: new Date(Date.now() - 3600000 * 3).toISOString()
        },
        {
          id: 'aud-02',
          admin_id: 'admin-wanjala',
          admin_name: 'Wanjala Wafula',
          action: 'UPDATE_GAME_SETTINGS',
          target_entity: 'game_settings',
          details: 'Updated base XP from 10 to 15 per correct question',
          created_at: new Date(Date.now() - 3600000 * 26).toISOString()
        }
      ]
    };
  }

  /**
   * Fetches AI question candidates queue with administrator auth headers.
   */
  public async getAICandidates(filter?: { status?: string; grade?: number; subject?: string }): Promise<{ candidates: AdminAICandidateItem[]; error?: AdminServiceError }> {
    try {
      const params = new URLSearchParams();
      if (filter?.status && filter.status !== 'ALL') params.set('status', filter.status);
      if (filter?.grade) params.set('grade', String(filter.grade));
      if (filter?.subject && filter.subject !== 'ALL') params.set('subject', filter.subject);

      const headers = await this.getAuthHeaders();
      const res = await fetch(`/api/admin/ai-candidates?${params.toString()}`, { headers });
      if (res.status === 401 || res.status === 403) {
        return { candidates: [], error: { isAccessDenied: true, message: "You don't have access" } };
      }
      if (res.ok) {
        const json = await res.json();
        return { candidates: json.candidates || [] };
      }
    } catch (_) {}

    return { candidates: [] };
  }

  /**
   * Reviews an AI candidate (Approve or Reject) with administrator auth headers.
   */
  public async reviewAICandidate(candidateId: string, action: 'APPROVE' | 'REJECT', reason?: string): Promise<{ success: boolean; candidate?: AdminAICandidateItem; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch(`/api/admin/ai-candidates/${encodeURIComponent(candidateId)}/review`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ action, reason })
      });
      if (res.status === 401 || res.status === 403) {
        return { success: false, error: { isAccessDenied: true, message: "You don't have access" } };
      }
      if (res.ok) {
        const json = await res.json();
        await this.writeAuditLog(
          action === 'APPROVE' ? 'APPROVE_AI_CANDIDATE' : 'REJECT_AI_CANDIDATE',
          'ai_candidates',
          candidateId,
          { action, reason: reason || null }
        );
        return { success: true, candidate: json.candidate };
      } else {
        const errJson = await res.json().catch(() => ({}));
        return { success: false, error: { isAccessDenied: false, message: errJson.error || 'Failed to update candidate status' } };
      }
    } catch (_) {}
    return { success: false, error: { isAccessDenied: false, message: 'Failed to update candidate status' } };
  }

  /**
   * Publishes an approved AI candidate question to the live bank with administrator auth headers.
   */
  public async publishAICandidate(candidateId: string): Promise<{ success: boolean; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch(`/api/admin/ai-candidates/${encodeURIComponent(candidateId)}/publish`, {
        method: 'POST',
        headers
      });
      if (res.status === 401 || res.status === 403) {
        return { success: false, error: { isAccessDenied: true, message: "You don't have access" } };
      }
      if (res.ok) {
        const json = await res.json();
        return { success: json.success };
      } else {
        const errJson = await res.json().catch(() => ({}));
        return { success: false, error: { isAccessDenied: false, message: errJson.error || 'Failed to publish' } };
      }
    } catch (_) {}
    return { success: false, error: { isAccessDenied: false, message: 'Network error publishing candidate' } };
  }

  /**
   * Fetches content gap detector analysis with administrator auth headers.
   */
  public async getContentGaps(): Promise<{ report: AdminContentGapReport | null; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch('/api/admin/ai-gaps', { headers });
      if (res.status === 401 || res.status === 403) {
        return { report: null, error: { isAccessDenied: true, message: "You don't have access" } };
      }
      if (res.ok) {
        const json = await res.json();
        const rawTargets = Array.isArray(json.targets)
          ? json.targets
          : Array.isArray(json.targetTopics)
          ? json.targetTopics
          : [];
        const normalizedTargets = rawTargets.map((t: any) => ({
          grade: Number(t.grade || 4),
          subject: String(t.subject || 'Mathematics'),
          strandId: String(t.strandId || ''),
          subStrandId: String(t.subStrandId || ''),
          subStrandTitle: String(t.subStrandTitle || t.topic || 'Curriculum Sub-Strand'),
          existingApprovedCount: Number(t.existingApprovedCount ?? t.currentApprovedCount ?? 0),
          allocatedQuestions: Number(t.allocatedQuestions ?? t.questionsToGenerate ?? 0),
          selectionRationale: String(t.selectionRationale || '')
        }));
        return {
          report: {
            totalSubStrandsEvaluated: Number(json.totalSubStrandsAudited ?? json.totalSubStrandsEvaluated ?? 0),
            targetTopicsCount: Number(json.totalGapsIdentified ?? normalizedTargets.length),
            totalAllocatedQuestions: Number(json.allocatedQuestionsCount ?? json.totalAllocatedQuestions ?? 0),
            targets: normalizedTargets
          }
        };
      }
    } catch (_) {}
    return { report: null };
  }

  /**
   * Triggers scheduled or on-demand AI question generation run with administrator auth headers.
   */
  public async triggerAIGeneration(mockMode?: boolean): Promise<{ success: boolean; message?: string; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch('/api/jobs/ai-question-generation', {
        method: 'POST',
        headers,
        body: JSON.stringify({ maxQuestions: 20, mockMode })
      });
      if (res.status === 401 || res.status === 403) {
        return { success: false, error: { isAccessDenied: true, message: "You don't have access" } };
      }
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        return {
          success: true,
          message: json.skipped
            ? json.reason
            : `Batch run complete. Generated: ${json.runResult?.generation?.totalGenerated || 0}, Passed: ${json.runResult?.generation?.totalPassed || 0}`
        };
      } else {
        return { success: false, error: { isAccessDenied: false, message: json.error || 'Run failed' } };
      }
    } catch (err: any) {
      return { success: false, error: { isAccessDenied: false, message: err.message } };
    }
  }

  // =========================================================================
  // Admin-Led Content Review & Approval Governance API
  // =========================================================================

  public async getContentReviewOverview(): Promise<{
    overview: ContentReviewOverview | null;
    actor?: ContentReviewActor;
    error?: AdminServiceError;
  }> {
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch('/api/admin/content-review/overview', { headers });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401 || res.status === 403) {
        return { overview: null, error: { isAccessDenied: true, message: json.error || "You don't have access" } };
      }
      if (!res.ok) {
        return { overview: null, error: { isAccessDenied: false, message: json.error || 'Failed to load review overview.' } };
      }
      return { overview: json.overview, actor: json.actor };
    } catch (err: any) {
      return { overview: null, error: { isAccessDenied: false, message: err.message } };
    }
  }

  public async listContentReviewItems(params: Record<string, string | undefined> = {}): Promise<{
    items: ContentReviewItem[];
    error?: AdminServiceError;
  }> {
    try {
      const headers = await this.getAuthHeaders();
      const qs = new URLSearchParams();
      for (const [k, v] of Object.entries(params)) {
        if (v && v !== 'ALL') qs.set(k, v);
      }
      const url = `/api/admin/content-review/items${qs.toString() ? `?${qs.toString()}` : ''}`;
      const res = await fetch(url, { headers });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401 || res.status === 403) {
        return { items: [], error: { isAccessDenied: true, message: json.error || "You don't have access" } };
      }
      if (!res.ok) {
        return { items: [], error: { isAccessDenied: false, message: json.error || 'Failed to load review items.' } };
      }
      return { items: json.items || [] };
    } catch (err: any) {
      return { items: [], error: { isAccessDenied: false, message: err.message } };
    }
  }

  public async getContentReviewItemDetail(id: string): Promise<{
    item: ContentReviewItem | null;
    versions: ContentReviewVersion[];
    auditLogs: ContentReviewAuditEntry[];
    error?: AdminServiceError;
  }> {
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch(`/api/admin/content-review/items/${encodeURIComponent(id)}`, { headers });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401 || res.status === 403) {
        return { item: null, versions: [], auditLogs: [], error: { isAccessDenied: true, message: json.error || "You don't have access" } };
      }
      if (!res.ok) {
        return { item: null, versions: [], auditLogs: [], error: { isAccessDenied: false, message: json.error || 'Failed to load item detail.' } };
      }
      return { item: json.item, versions: json.versions || [], auditLogs: json.auditLogs || [] };
    } catch (err: any) {
      return { item: null, versions: [], auditLogs: [], error: { isAccessDenied: false, message: err.message } };
    }
  }

  private async postContentReviewAction(
    path: string,
    body?: Record<string, unknown>,
    method: 'POST' | 'PUT' = 'POST'
  ): Promise<{ item?: ContentReviewItem; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch(`/api/admin/content-review${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401 || res.status === 403) {
        return { error: { isAccessDenied: true, message: json.error || "You don't have access" } };
      }
      if (!res.ok) {
        return { error: { isAccessDenied: false, message: json.error || 'Action failed.' } };
      }
      return { item: json.item };
    } catch (err: any) {
      return { error: { isAccessDenied: false, message: err.message } };
    }
  }

  public editContentReviewItem(id: string, content: Partial<ContentPayload>, reason?: string) {
    return this.postContentReviewAction(`/items/${encodeURIComponent(id)}`, { content, reason }, 'PUT');
  }

  public approveContentReviewItem(id: string, note?: string) {
    return this.postContentReviewAction(`/items/${encodeURIComponent(id)}/approve`, { note });
  }

  public async bulkApproveContentReviewItems(
    itemIds: string[],
    confirmBulkApproval: boolean,
    note?: string
  ): Promise<{ approvedIds: string[]; blocked: Array<{ id: string; reason: string }>; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch('/api/admin/content-review/bulk-approve', {
        method: 'POST',
        headers,
        body: JSON.stringify({ itemIds, confirmBulkApproval, note })
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401 || res.status === 403) {
        return { approvedIds: [], blocked: [], error: { isAccessDenied: true, message: json.error || "You don't have access" } };
      }
      if (!res.ok) {
        return { approvedIds: [], blocked: [], error: { isAccessDenied: false, message: json.error || 'Bulk approval failed.' } };
      }
      return { approvedIds: json.approvedIds || [], blocked: json.blocked || [] };
    } catch (err: any) {
      return { approvedIds: [], blocked: [], error: { isAccessDenied: false, message: err.message } };
    }
  }

  public rejectContentReviewItem(id: string, reason: string) {
    return this.postContentReviewAction(`/items/${encodeURIComponent(id)}/reject`, { reason });
  }

  public requestContentRevision(id: string, feedback: string) {
    return this.postContentReviewAction(`/items/${encodeURIComponent(id)}/request-revision`, { feedback });
  }

  public publishContentReviewItem(id: string) {
    return this.postContentReviewAction(`/items/${encodeURIComponent(id)}/publish`);
  }

  public unpublishContentReviewItem(id: string, reason: string) {
    return this.postContentReviewAction(`/items/${encodeURIComponent(id)}/unpublish`, { reason });
  }

  public rollbackContentReviewItem(id: string, targetVersion: number, reason: string) {
    return this.postContentReviewAction(`/items/${encodeURIComponent(id)}/rollback`, { targetVersion, reason });
  }

  public archiveContentReviewItem(id: string, reason?: string) {
    return this.postContentReviewAction(`/items/${encodeURIComponent(id)}/archive`, { reason });
  }

  // =========================================================================
  // Phase D: Curriculum Factory Dashboard & Generation Orchestrator API
  // =========================================================================

  public async getCurriculumFactoryDashboard(params: { gradeId?: string; learningAreaCode?: string } = {}): Promise<{
    data: any | null;
    error?: AdminServiceError;
  }> {
    try {
      const headers = await this.getAuthHeaders();
      const qs = new URLSearchParams();
      if (params.gradeId && params.gradeId !== 'ALL') qs.set('gradeId', params.gradeId);
      if (params.learningAreaCode && params.learningAreaCode !== 'ALL') qs.set('learningAreaCode', params.learningAreaCode);
      const res = await fetch(`/api/admin/content-review/factory-dashboard${qs.toString() ? `?${qs}` : ''}`, { headers });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401 || res.status === 403) {
        return { data: null, error: { isAccessDenied: true, message: json.error || "You don't have access" } };
      }
      if (!res.ok) return { data: null, error: { isAccessDenied: false, message: json.error || 'Failed to load factory dashboard.' } };
      return { data: json };
    } catch (err: any) {
      return { data: null, error: { isAccessDenied: false, message: err.message } };
    }
  }

  public async getCurriculumAcquisitionQueue(gradeId?: string): Promise<{ data: any | null; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders();
      const qs = gradeId && gradeId !== 'ALL' ? `?gradeId=${encodeURIComponent(gradeId)}` : '';
      const res = await fetch(`/api/admin/content-review/acquisition-queue${qs}`, { headers });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { data: null, error: { isAccessDenied: res.status === 403, message: json.error || 'Failed to load queue.' } };
      return { data: json };
    } catch (err: any) {
      return { data: null, error: { isAccessDenied: false, message: err.message } };
    }
  }

  public async listGenerationJobs(): Promise<{ jobs: any[]; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch('/api/admin/generation-jobs', { headers });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { jobs: [], error: { isAccessDenied: res.status === 403, message: json.error || 'Failed to load jobs.' } };
      return { jobs: json.jobs || [] };
    } catch (err: any) {
      return { jobs: [], error: { isAccessDenied: false, message: err.message } };
    }
  }

  public async createGenerationJob(payload: Record<string, unknown>): Promise<{ job?: any; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch('/api/admin/generation-jobs', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { error: { isAccessDenied: res.status === 403, message: json.error || 'Failed to create job.' } };
      return { job: json.job };
    } catch (err: any) {
      return { error: { isAccessDenied: false, message: err.message } };
    }
  }

  public async runGenerationJobAction(
    jobId: string,
    action: 'run-batch' | 'pause' | 'resume' | 'retry-failed' | 'cancel',
    body?: Record<string, unknown>
  ): Promise<{ job?: any; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch(`/api/admin/generation-jobs/${encodeURIComponent(jobId)}/${action}`, {
        method: 'POST',
        headers,
        body: body ? JSON.stringify(body) : undefined
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { error: { isAccessDenied: res.status === 403, message: json.error || `Failed to ${action}.` } };
      return { job: json.job };
    } catch (err: any) {
      return { error: { isAccessDenied: false, message: err.message } };
    }
  }

  public async getGenerationJobLogs(jobId: string): Promise<{ logs: any[]; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch(`/api/admin/generation-jobs/${encodeURIComponent(jobId)}/logs`, { headers });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { logs: [], error: { isAccessDenied: res.status === 403, message: json.error || 'Failed to load logs.' } };
      return { logs: json.logs || [] };
    } catch (err: any) {
      return { logs: [], error: { isAccessDenied: false, message: err.message } };
    }
  }

  public async getGenerationJobCheckpoints(jobId: string): Promise<{ checkpoints: any[]; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch(`/api/admin/generation-jobs/${encodeURIComponent(jobId)}/checkpoints`, { headers });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { checkpoints: [], error: { isAccessDenied: res.status === 403, message: json.error || 'Failed to load checkpoints.' } };
      return { checkpoints: json.checkpoints || [] };
    } catch (err: any) {
      return { checkpoints: [], error: { isAccessDenied: false, message: err.message } };
    }
  }

  public async getGenerationCostLedger(jobId?: string): Promise<{ entries: any[]; summary?: any; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders();
      const qs = jobId ? `?jobId=${encodeURIComponent(jobId)}` : '';
      const res = await fetch(`/api/admin/generation-jobs/cost-ledger${qs}`, { headers });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { entries: [], error: { isAccessDenied: res.status === 403, message: json.error || 'Failed to load cost ledger.' } };
      return { entries: json.entries || [], summary: json.summary };
    } catch (err: any) {
      return { entries: [], error: { isAccessDenied: false, message: err.message } };
    }
  }

  /**
   * Fetches detailed learner progress, mastery, accuracy, and subscription for the Learner Detail Drawer.
   */
  public async getLearnerDetail(learnerId: string, parentUserId?: string | null): Promise<{ detail: LearnerDetailData; error?: AdminServiceError }> {
    const empty: LearnerDetailData = {
      learnerId,
      lessonProgress: [],
      skillMastery: [],
      totalAttempts: 0,
      accuracyPct: 0,
      subscription: null
    };
    if (!(await this.shouldQuerySupabase())) return { detail: empty };

    try {
      const idCandidates = learnerId.startsWith('student-')
        ? [learnerId, learnerId.replace(/^student-/, '')]
        : [learnerId, `student-${learnerId}`];

      const [lpRes, smRes, attRes, subRes] = await Promise.all([
        supabase
          .from('lesson_progress')
          .select('id, lesson_id, grade_id, completed, score_percentage, stars, attempts_count, last_attempted_at')
          .in('learner_id', idCandidates)
          .order('last_attempted_at', { ascending: false })
          .limit(30),
        supabase
          .from('skill_mastery')
          .select('id, skill_id, skill_title, learning_area_id, mastery_percentage, total_attempts, correct_attempts, status')
          .in('learner_id', idCandidates)
          .order('mastery_percentage', { ascending: false })
          .limit(30),
        supabase
          .from('attempts')
          .select('is_correct')
          .in('learner_id', idCandidates)
          .limit(200),
        parentUserId
          ? supabase
              .from('subscriptions')
              .select('parent_id, plan, status, trial_ends_at, current_period_end, mpesa_receipt, created_at, updated_at')
              .eq('parent_id', parentUserId)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null })
      ]);

      if (lpRes.error?.code === '42501') {
        return { detail: empty, error: handleSupabaseError(lpRes.error) };
      }

      const attempts = Array.isArray(attRes.data) ? attRes.data : [];
      const correctCount = attempts.filter((a: any) => a.is_correct).length;
      const accuracyPct = attempts.length > 0 ? Math.round((correctCount / attempts.length) * 100) : 0;

      return {
        detail: {
          learnerId,
          lessonProgress: (lpRes.data || []) as any[],
          skillMastery: (smRes.data || []) as any[],
          totalAttempts: attempts.length,
          accuracyPct,
          subscription: subRes.data
            ? {
                parent_id: (subRes.data as any).parent_id,
                plan: (subRes.data as any).plan || 'monthly',
                status: (subRes.data as any).status || 'active',
                trial_ends_at: (subRes.data as any).trial_ends_at ?? null,
                current_period_end: (subRes.data as any).current_period_end ?? null,
                created_at: (subRes.data as any).created_at,
                updated_at: (subRes.data as any).updated_at
              }
            : null
        }
      };
    } catch (err: any) {
      return { detail: empty, error: handleSupabaseError(err) };
    }
  }

  /**
   * Fetches scheduled job & maintenance history from public.maintenance_logs.
   */
  public async getMaintenanceLogs(): Promise<{ logs: MaintenanceLogItem[]; error?: AdminServiceError }> {
    if (!(await this.shouldQuerySupabase())) return { logs: [] };
    try {
      const { data, error } = await supabase
        .from('maintenance_logs')
        .select('id, job_name, status, details, executed_at')
        .order('executed_at', { ascending: false })
        .limit(30);
      if (error) {
        if (error.code === '42501') return { logs: [], error: handleSupabaseError(error) };
        return { logs: [] };
      }
      return {
        logs: (data || []).map((r: any) => ({
          id: String(r.id),
          job_name: r.job_name || 'maintenance',
          status: String(r.status || 'SUCCESS').toUpperCase(),
          details: typeof r.details === 'object' && r.details !== null ? JSON.stringify(r.details) : String(r.details || ''),
          executed_at: r.executed_at || new Date().toISOString()
        }))
      };
    } catch (err: any) {
      return { logs: [], error: handleSupabaseError(err) };
    }
  }

  /**
   * Server-side paginated query for public.questions (with clean fallback to full bank).
   */
  public async getQuestionsPage(params: {
    page: number;
    pageSize: number;
    gradeId?: string;
    difficulty?: string;
    status?: string;
    search?: string;
  }): Promise<{ questions: Question[]; total: number; serverPaginated: boolean; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const from = Math.max(0, (params.page - 1) * params.pageSize);
        const to = from + params.pageSize - 1;
        let query = supabase
          .from('questions')
          .select('*', { count: 'exact' })
          .order('updated_at', { ascending: false })
          .range(from, to);

        if (params.gradeId && params.gradeId !== 'ALL') query = query.eq('grade_id', params.gradeId);
        if (params.difficulty && params.difficulty !== 'ALL') query = query.eq('difficulty', params.difficulty);
        if (params.status && params.status !== 'ALL') query = query.eq('content_status', params.status);
        if (params.search && params.search.trim().length > 0) {
          query = query.ilike('prompt', `%${params.search.trim()}%`);
        }

        const { data, count, error } = await query;
        if (error?.code === '42501') {
          return { questions: [], total: 0, serverPaginated: true, error: handleSupabaseError(error) };
        }
        if (!error && Array.isArray(data) && (count ?? 0) > 0) {
          return {
            questions: data.map((q: any) => ({
              id: q.id,
              subStrandId: q.sub_strand_id || 'general',
              gradeId: q.grade_id || 'grade-4',
              type: (q.type || 'MULTIPLE_CHOICE') as QuestionType,
              difficulty: (q.difficulty || 'EASY') as DifficultyLevel,
              prompt: q.prompt || '',
              options: Array.isArray(q.options) ? q.options : [],
              correctOptionId: q.correct_option_id || '',
              explanation: q.explanation || '',
              socraticHint: q.hint || '',
              kenyanCulturalContext: '',
              sourceType: 'HUMAN_AUTHORED',
              points: Number(q.points ?? 10),
              contentStatus: (q.content_status || 'PUBLISHED') as ContentStatus
            })) as unknown as Question[],
            total: count ?? data.length,
            serverPaginated: true
          };
        }
      } catch (err: any) {
        if (err?.code === '42501') {
          return { questions: [], total: 0, serverPaginated: true, error: handleSupabaseError(err) };
        }
      }
    }
    return { questions: [], total: 0, serverPaginated: false };
  }

  /**
   * Live DB summary for the Admin Question Review dashboard (Phases 2 & 7).
   */
  public async getQuestionReviewSummary(): Promise<{
    summary: QuestionReviewSummary | null;
    error?: AdminServiceError;
  }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const { data, error } = await supabase.rpc('admin_get_question_review_summary');
        if (error) {
          return { summary: null, error: handleSupabaseError(error) };
        }
        return { summary: (data as QuestionReviewSummary) ?? null };
      } catch (err: any) {
        return { summary: null, error: handleSupabaseError(err) };
      }
    }
    return {
      summary: null,
      error: { isAccessDenied: false, message: 'Supabase session required to load live Question Review summary.' }
    };
  }

  /**
   * Server-side filtered, sorted, paginated list of public.questions for review.
   */
  public async listReviewQuestions(filters: QuestionReviewListFilters): Promise<{
    items: any[];
    total: number;
    page: number;
    pageSize: number;
    error?: AdminServiceError;
  }> {
    const page = Math.max(1, filters.page || 1);
    const pageSize = Math.min(100, Math.max(1, filters.pageSize || 25));
    if (await this.shouldQuerySupabase()) {
      try {
        const { data, error } = await supabase.rpc('admin_list_review_questions', {
          p_grade_id: filters.gradeId && filters.gradeId !== 'ALL' ? filters.gradeId : null,
          p_learning_area_id: filters.learningAreaId && filters.learningAreaId !== 'ALL' ? filters.learningAreaId : null,
          p_strand_id: filters.strandId && filters.strandId !== 'ALL' ? filters.strandId : null,
          p_sub_strand_id: filters.subStrandId && filters.subStrandId !== 'ALL' ? filters.subStrandId : null,
          p_type: filters.type && filters.type !== 'ALL' ? filters.type : null,
          p_difficulty: filters.difficulty && filters.difficulty !== 'ALL' ? filters.difficulty : null,
          p_content_status: filters.contentStatus && filters.contentStatus !== 'ALL' ? filters.contentStatus : null,
          p_verification_status: filters.verificationStatus && filters.verificationStatus !== 'ALL' ? filters.verificationStatus : null,
          p_review_status: filters.reviewStatus && filters.reviewStatus !== 'ALL' ? filters.reviewStatus : null,
          p_batch: filters.batch && filters.batch !== 'ALL' ? filters.batch : null,
          p_imported_date: filters.importedDate?.trim() || null,
          p_only_errors: Boolean(filters.onlyErrors),
          p_search: filters.search?.trim() || null,
          p_sort_by: filters.sortBy || 'created_at',
          p_sort_dir: filters.sortDir || 'desc',
          p_page: page,
          p_page_size: pageSize
        });
        if (error) {
          return { items: [], total: 0, page, pageSize, error: handleSupabaseError(error) };
        }
        const payload = (data || {}) as { items?: any[]; total?: number; page?: number; page_size?: number };
        return {
          items: Array.isArray(payload.items) ? payload.items : [],
          total: Number(payload.total ?? 0),
          page: Number(payload.page ?? page),
          pageSize: Number(payload.page_size ?? pageSize)
        };
      } catch (err: any) {
        return { items: [], total: 0, page, pageSize, error: handleSupabaseError(err) };
      }
    }
    return {
      items: [],
      total: 0,
      page,
      pageSize,
      error: { isAccessDenied: false, message: 'Supabase session required to query Question Review queue.' }
    };
  }

  /**
   * Fetches a single question's full review detail + immutable review history events.
   */
  public async getReviewQuestionDetail(questionId: string): Promise<{
    item: any | null;
    events: QuestionReviewEventItem[];
    error?: AdminServiceError;
  }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const { data, error } = await supabase.rpc('admin_get_review_question_detail', {
          p_question_id: questionId
        });
        if (error) {
          return { item: null, events: [], error: handleSupabaseError(error) };
        }
        const payload = (data || {}) as { item?: any; events?: QuestionReviewEventItem[] };
        return {
          item: payload.item ?? null,
          events: Array.isArray(payload.events) ? payload.events : []
        };
      } catch (err: any) {
        return { item: null, events: [], error: handleSupabaseError(err) };
      }
    }
    return {
      item: null,
      events: [],
      error: { isAccessDenied: false, message: 'Supabase session required.' }
    };
  }

  /**
   * Executes a server-enforced review lifecycle transition (with audit trail).
   */
  public async transitionQuestionReview(
    questionId: string,
    action: QuestionReviewAction,
    opts?: {
      reason?: string;
      checklist?: Record<string, boolean>;
      assignedTo?: string | null;
      curriculumFlag?: boolean;
      expectedUpdatedAt?: string | null;
    }
  ): Promise<{ success: boolean; data?: any; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const { data, error } = await supabase.rpc('admin_transition_question_review', {
          p_question_id: questionId,
          p_action: action,
          p_reason: opts?.reason?.trim() || null,
          p_checklist: opts?.checklist ?? null,
          p_assigned_to: opts?.assignedTo ?? null,
          p_curriculum_flag: opts?.curriculumFlag ?? null,
          p_expected_updated_at: opts?.expectedUpdatedAt ?? null
        });
        if (error) {
          return { success: false, error: handleSupabaseError(error) };
        }
        this.invalidateCache('audit_logs');
        return { success: true, data };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }
    return {
      success: false,
      error: { isAccessDenied: false, message: 'Supabase session required.' }
    };
  }

  /**
   * Edits question prompt, options, answer, explanation, hint, or metadata via audited RPC.
   */
  public async updateReviewQuestionContent(
    questionId: string,
    patch: Record<string, unknown>,
    reason?: string,
    expectedUpdatedAt?: string | null
  ): Promise<{ success: boolean; detectedErrors?: string[]; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const { data, error } = await supabase.rpc('admin_update_question_content', {
          p_question_id: questionId,
          p_patch: patch,
          p_reason: reason?.trim() || null,
          p_expected_updated_at: expectedUpdatedAt ?? null
        });
        if (error) {
          return { success: false, error: handleSupabaseError(error) };
        }
        this.invalidateCache('audit_logs');
        return {
          success: true,
          detectedErrors: Array.isArray((data as any)?.detected_errors) ? (data as any).detected_errors : []
        };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }
    return {
      success: false,
      error: { isAccessDenied: false, message: 'Supabase session required.' }
    };
  }

  /**
   * Safe bulk review operation with explicit confirmation and partial-failure reporting.
   */
  public async bulkReviewQuestions(
    questionIds: string[],
    action: QuestionReviewAction,
    confirmed: boolean,
    opts?: { reason?: string; assignedTo?: string | null }
  ): Promise<{ result: BulkReviewResult | null; error?: AdminServiceError }> {
    if (await this.shouldQuerySupabase()) {
      try {
        const { data, error } = await supabase.rpc('admin_bulk_review_questions', {
          p_question_ids: questionIds,
          p_action: action,
          p_confirmed: confirmed,
          p_reason: opts?.reason?.trim() || null,
          p_assigned_to: opts?.assignedTo ?? null
        });
        if (error) {
          return { result: null, error: handleSupabaseError(error) };
        }
        this.invalidateCache('audit_logs');
        return { result: (data as BulkReviewResult) ?? null };
      } catch (err: any) {
        return { result: null, error: handleSupabaseError(err) };
      }
    }
    return {
      result: null,
      error: { isAccessDenied: false, message: 'Supabase session required.' }
    };
  }

  /**
   * Loads cascading strand and sub-strand filter options for the Question Review dashboard.
   */
  public async getReviewHierarchyFacets(params: {
    gradeId?: string;
    learningAreaId?: string;
    strandId?: string;
  }): Promise<{
    strands: Array<{ id: string; title: string; learning_area_id: string; grade_id: string }>;
    subStrands: Array<{ id: string; title: string; strand_id: string }>;
  }> {
    if (!(await this.shouldQuerySupabase())) {
      return { strands: [], subStrands: [] };
    }
    try {
      let strandQ = supabase.from('strands').select('id, title, learning_area_id, grade_id').order('display_order');
      if (params.gradeId && params.gradeId !== 'ALL') strandQ = strandQ.eq('grade_id', params.gradeId);
      if (params.learningAreaId && params.learningAreaId !== 'ALL') strandQ = strandQ.eq('learning_area_id', params.learningAreaId);
      const { data: strands } = await strandQ.limit(200);

      let ssQ = supabase.from('sub_strands').select('id, title, strand_id').order('display_order');
      if (params.strandId && params.strandId !== 'ALL') {
        ssQ = ssQ.eq('strand_id', params.strandId);
      } else if (Array.isArray(strands) && strands.length > 0 && (params.gradeId !== 'ALL' || params.learningAreaId !== 'ALL')) {
        ssQ = ssQ.in('strand_id', strands.map((s: any) => s.id));
      }
      const { data: subStrands } = await ssQ.limit(300);
      return {
        strands: Array.isArray(strands) ? strands : [],
        subStrands: Array.isArray(subStrands) ? subStrands : []
      };
    } catch {
      return { strands: [], subStrands: [] };
    }
  }
}

export type QuestionReviewAction =
  | 'START_REVIEW'
  | 'SAVE_DRAFT'
  | 'APPROVE'
  | 'VERIFY'
  | 'PUBLISH'
  | 'UNPUBLISH'
  | 'REJECT'
  | 'REQUEST_CORRECTION'
  | 'FLAG_CURRICULUM'
  | 'REASSIGN';

export interface QuestionReviewGradeSummary {
  grade_id: string;
  sort_num: number;
  total: number;
  awaiting_review: number;
  under_review: number;
  approved: number;
  rejected: number;
  correction_required: number;
  verified: number;
  published: number;
  detected_errors: number;
}

export interface QuestionReviewSummary {
  totals: {
    total_imported: number;
    awaiting_review: number;
    under_review: number;
    approved: number;
    rejected: number;
    correction_required: number;
    verified: number;
    published: number;
    detected_errors: number;
    curriculum_flagged: number;
  };
  by_grade: QuestionReviewGradeSummary[];
  batches: string[];
  learning_areas: Array<{ id: string; name: string; code: string }>;
}

export interface QuestionReviewListFilters {
  gradeId?: string;
  learningAreaId?: string;
  strandId?: string;
  subStrandId?: string;
  type?: string;
  difficulty?: string;
  contentStatus?: string;
  verificationStatus?: string;
  reviewStatus?: string;
  batch?: string;
  importedDate?: string;
  onlyErrors?: boolean;
  search?: string;
  sortBy?: 'created_at' | 'id' | 'grade_id' | 'type' | 'difficulty' | 'review_status';
  sortDir?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
}

export interface QuestionReviewEventItem {
  id: number;
  question_id: string;
  actor_id: string | null;
  action: string;
  from_review_status: string | null;
  to_review_status: string | null;
  from_content_status: string | null;
  to_content_status: string | null;
  from_verification_status: string | null;
  to_verification_status: string | null;
  reason: string | null;
  checklist?: Record<string, boolean>;
  curriculum_mapping_flagged?: boolean | null;
  assigned_to?: string | null;
  changes?: Record<string, unknown>;
  created_at: string;
}

export interface BulkReviewResult {
  action: string;
  requested: number;
  succeeded_count: number;
  failed_count: number;
  succeeded_ids: string[];
  failed: Array<{ id: string; error: string }>;
}

export const adminService = new AdminService();
