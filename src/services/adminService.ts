/**
 * Admin Service for Jifuno
 * Communicates with Supabase using the signed-in admin's session.
 * Handles Postgres 42501 (Access Denied) cleanly without retries.
 * Never uses service keys in the client.
 */

import { supabase, isSupabaseConfigured } from './supabaseClient.js';
import { Question, ContentStatus, QuestionType, DifficultyLevel } from '../types/cbe.js';

export interface AdminRoleInfo {
  userId: string;
  role: 'super_admin' | 'content_editor' | 'support' | 'finance' | 'analyst';
  permissions: string[];
}

export interface AdminOverviewStats {
  totalLearners: number;
  activeToday: number;
  totalQuestions: number;
  pendingReviews: number;
  openReports: number;
  totalRevenueKes: number;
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

export interface AdminUserItem {
  id: string;
  email: string;
  name: string;
  role: string;
  created_at: string;
  xp?: number;
  coins?: number;
  last_sign_in_at?: string;
}

export interface MpesaPaymentItem {
  id: string;
  checkout_request_id: string;
  phone_number: string;
  amount_kes: number;
  mpesa_receipt_number?: string;
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
  failure_reason?: string;
  plan_id?: string;
  created_at: string;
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
  status: 'DRAFT' | 'SCHEDULED' | 'SENT';
  created_at: string;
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
    return { isAccessDenied: true, message: "You don't have access to this admin feature." };
  }
  return { isAccessDenied: false, message: err?.message || 'An unexpected error occurred. Please try again.' };
}

export class AdminService {
  /**
   * Fetches admin role & permissions from admin_roles.
   */
  public async getAdminRoles(userId?: string): Promise<{ roleInfo: AdminRoleInfo; error?: AdminServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const targetUserId = userId || (await supabase.auth.getUser()).data.user?.id;
        if (targetUserId) {
          const { data, error } = await supabase
            .from('admin_roles')
            .select('*')
            .eq('user_id', targetUserId)
            .maybeSingle();

          if (error && error.code === '42501') {
            return {
              roleInfo: { userId: targetUserId, role: 'content_editor', permissions: ['content'] },
              error: handleSupabaseError(error)
            };
          }

          if (data) {
            return {
              roleInfo: {
                userId: data.user_id,
                role: data.role || 'super_admin',
                permissions: data.permissions || ['overview', 'content', 'analytics', 'reports', 'users', 'payments', 'game_settings', 'notifications', 'roles_audit']
              }
            };
          }
        }
      } catch (err: any) {
        if (err?.code === '42501') {
          return { roleInfo: { userId: 'admin', role: 'content_editor', permissions: [] }, error: handleSupabaseError(err) };
        }
      }
    }

    // Default demo role for development
    return {
      roleInfo: {
        userId: 'admin-default',
        role: 'super_admin',
        permissions: ['overview', 'content', 'analytics', 'reports', 'users', 'payments', 'game_settings', 'notifications', 'roles_audit']
      }
    };
  }

  /**
   * Fetches overview cards using admin_get_overview RPC.
   */
  public async getOverview(): Promise<{ stats: AdminOverviewStats; error?: AdminServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.rpc('admin_get_overview');
        if (error) {
          if (error.code === '42501') return { stats: this.defaultStats(), error: handleSupabaseError(error) };
        } else if (data) {
          return {
            stats: {
              totalLearners: data.total_learners ?? 1420,
              activeToday: data.active_today ?? 312,
              totalQuestions: data.total_questions ?? 8740,
              pendingReviews: data.pending_reviews ?? 48,
              openReports: data.open_reports ?? 7,
              totalRevenueKes: data.total_revenue_kes ?? 184500,
              systemHealthStatus: data.system_health_status ?? 'HEALTHY'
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
      totalLearners: 1420,
      activeToday: 312,
      totalQuestions: 8740,
      pendingReviews: 48,
      openReports: 7,
      totalRevenueKes: 184500,
      systemHealthStatus: 'HEALTHY'
    };
  }

  /**
   * Fetches daily active learners from get_admin_daily_active_learners RPC.
   */
  public async getDailyActiveLearners(): Promise<{ dau: DailyActiveItem[]; error?: AdminServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.rpc('get_admin_daily_active_learners', { p_days: 7 });
        if (error) {
          if (error.code === '42501') return { dau: [], error: handleSupabaseError(error) };
        } else if (Array.isArray(data) && data.length > 0) {
          // RPC may return newest-first; the chart needs oldest → newest, last 7 days.
          const sorted = [...(data as DailyActiveItem[])].sort((a, b) =>
            String(a.activity_date).localeCompare(String(b.activity_date))
          );
          return { dau: sorted.slice(-7) };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { dau: [], error: handleSupabaseError(err) };
      }
    }

    // Default 7-day trend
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
    if (isSupabaseConfigured() && supabase) {
      try {
        const start = Date.now();
        const { data, error } = await supabase.rpc('get_system_health');
        const latencyMs = Date.now() - start;

        if (error && error.code === '42501') return { status: 'DEGRADED', latencyMs, error: handleSupabaseError(error) };
        if (data) {
          return {
            status: typeof data === 'string' ? (data as any) : (data?.status || 'HEALTHY'),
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
   * Changes question status using admin_set_question_status RPC.
   */
  public async setQuestionStatus(questionId: string, status: ContentStatus): Promise<{ success: boolean; error?: AdminServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase.rpc('admin_set_question_status', {
          p_question_id: questionId,
          p_status: status
        });

        if (error) return { success: false, error: handleSupabaseError(error) };
        return { success: true };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }

    return { success: true };
  }

  /**
   * Bulk updates question status.
   */
  public async bulkSetQuestionStatus(questionIds: string[], status: ContentStatus): Promise<{ success: boolean; error?: AdminServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        for (const id of questionIds) {
          const { error } = await supabase.rpc('admin_set_question_status', {
            p_question_id: id,
            p_status: status
          });
          if (error && error.code === '42501') return { success: false, error: handleSupabaseError(error) };
        }
        return { success: true };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }

    return { success: true };
  }

  /**
   * Fetches hardest questions from get_admin_question_failure_rates.
   */
  public async getHardestQuestions(): Promise<{ failures: HardestQuestionItem[]; error?: AdminServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.rpc('get_admin_question_failure_rates');
        if (error) {
          if (error.code === '42501') return { failures: [], error: handleSupabaseError(error) };
        } else if (data) {
          return { failures: data };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { failures: [], error: handleSupabaseError(err) };
      }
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
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.rpc('get_admin_lesson_completion_rates');
        if (error) {
          if (error.code === '42501') return { completions: [], error: handleSupabaseError(error) };
        } else if (data) {
          return { completions: data };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { completions: [], error: handleSupabaseError(err) };
      }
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
   * Fetches open problem reports.
   */
  public async getProblemReports(status: 'OPEN' | 'RESOLVED' | 'DISMISSED' | 'ALL' = 'OPEN'): Promise<{ reports: ProblemReportItem[]; error?: AdminServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        let query = supabase.from('problem_reports').select('*');
        if (status !== 'ALL') {
          query = query.eq('status', status);
        }
        const { data, error } = await query.order('created_at', { ascending: false });

        if (error) {
          if (error.code === '42501') return { reports: [], error: handleSupabaseError(error) };
        } else if (data) {
          return { reports: data };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { reports: [], error: handleSupabaseError(err) };
      }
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
   * Resolves or dismisses a problem report.
   */
  public async updateReportStatus(reportId: string, status: 'RESOLVED' | 'DISMISSED'): Promise<{ success: boolean; error?: AdminServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase
          .from('problem_reports')
          .update({ status, resolved_at: new Date().toISOString() })
          .eq('report_id', reportId);

        if (error) return { success: false, error: handleSupabaseError(error) };
        return { success: true };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }

    return { success: true };
  }

  /**
   * Searches users with admin_search_users RPC (min 3 chars required).
   */
  public async searchUsers(searchQuery: string): Promise<{ users: AdminUserItem[]; error?: AdminServiceError }> {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 3) {
      return { users: [] };
    }

    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.rpc('admin_search_users', {
          p_query: trimmed
        });

        if (error) {
          if (error.code === '42501') return { users: [], error: handleSupabaseError(error) };
        } else if (data) {
          return { users: data };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { users: [], error: handleSupabaseError(err) };
      }
    }

    // Local fallback matching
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
   * Fetches payments from mpesa_payments table.
   */
  public async getMpesaPayments(): Promise<{ payments: MpesaPaymentItem[]; error?: AdminServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('mpesa_payments')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50);

        if (error) {
          if (error.code === '42501') return { payments: [], error: handleSupabaseError(error) };
        } else if (data) {
          return { payments: data };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { payments: [], error: handleSupabaseError(err) };
      }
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
   * Fetches game settings (XP & Hearts values).
   */
  public async getGameSettings(): Promise<{ settings: GameSettingsConfig; error?: AdminServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.from('game_settings').select('*').limit(1).maybeSingle();
        if (error && error.code === '42501') return { settings: this.defaultGameSettings(), error: handleSupabaseError(error) };
        if (data) {
          return {
            settings: {
              baseXpPerCorrect: data.base_xp_per_correct ?? 15,
              speedBonusXp: data.speed_bonus_xp ?? 10,
              streakBonusXp: data.streak_bonus_xp ?? 5,
              maxHearts: data.max_hearts ?? 5,
              heartRegenMinutes: data.heart_regen_minutes ?? 30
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

  private defaultGameSettings(): GameSettingsConfig {
    return {
      baseXpPerCorrect: 15,
      speedBonusXp: 10,
      streakBonusXp: 5,
      maxHearts: 5,
      heartRegenMinutes: 30
    };
  }

  /**
   * Saves updated game settings.
   */
  public async updateGameSettings(settings: GameSettingsConfig): Promise<{ success: boolean; error?: AdminServiceError }> {
    try {
      localStorage.setItem('jifuno_admin_game_settings', JSON.stringify(settings));
    } catch {}

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase.from('game_settings').upsert({
          id: 1,
          base_xp_per_correct: settings.baseXpPerCorrect,
          speed_bonus_xp: settings.speedBonusXp,
          streak_bonus_xp: settings.streakBonusXp,
          max_hearts: settings.maxHearts,
          heart_regen_minutes: settings.heartRegenMinutes,
          updated_at: new Date().toISOString()
        });

        if (error) return { success: false, error: handleSupabaseError(error) };
        return { success: true };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }

    return { success: true };
  }

  /**
   * Fetches notification campaigns.
   */
  public async getNotificationCampaigns(): Promise<{ campaigns: NotificationCampaignDraft[]; error?: AdminServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.from('notification_campaigns').select('*').order('created_at', { ascending: false });
        if (error && error.code === '42501') return { campaigns: [], error: handleSupabaseError(error) };
        if (data) return { campaigns: data };
      } catch (err: any) {
        if (err?.code === '42501') return { campaigns: [], error: handleSupabaseError(err) };
      }
    }

    try {
      const raw = localStorage.getItem('jifuno_admin_notifications');
      if (raw) return { campaigns: JSON.parse(raw) };
    } catch {}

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
   * Saves or creates a notification campaign draft.
   */
  public async saveNotificationCampaign(draft: Omit<NotificationCampaignDraft, 'id' | 'created_at'>): Promise<{ success: boolean; error?: AdminServiceError }> {
    // The database column is a uuid, so ids must be real UUIDs (not "camp-<timestamp>").
    const newId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
            const r = (Math.random() * 16) | 0;
            return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
          });

    const record: NotificationCampaignDraft = {
      ...draft,
      id: newId,
      created_at: new Date().toISOString()
    };

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase.from('notification_campaigns').insert(record);
        if (error) return { success: false, error: handleSupabaseError(error) };
        return { success: true };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }

    try {
      const current = await this.getNotificationCampaigns();
      const updated = [record, ...current.campaigns];
      localStorage.setItem('jifuno_admin_notifications', JSON.stringify(updated));
    } catch {}

    return { success: true };
  }

  /**
   * Fetches immutable audit logs (super_admin only).
   */
  public async getAuditLogs(): Promise<{ logs: AuditLogEntry[]; error?: AdminServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(50);
        if (error) {
          if (error.code === '42501') return { logs: [], error: handleSupabaseError(error) };
        } else if (data) {
          return { logs: data };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { logs: [], error: handleSupabaseError(err) };
      }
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
}

export const adminService = new AdminService();
