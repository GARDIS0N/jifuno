/**
 * Admin Service for Jifuno
 * Communicates with Supabase using the signed-in admin's session.
 * Handles Postgres 42501 (Access Denied) cleanly without retries.
 * Never uses service keys in the client.
 */

import { supabase, isSupabaseConfigured, getSession } from './supabaseClient.js';
import { Question, ContentStatus, QuestionType, DifficultyLevel } from '../types/cbe.js';
import { DEMO_MODE_ENABLED } from '../utils/demoMode.js';

export interface AdminRoleInfo {
  userId: string;
  role: 'super_admin' | 'content_editor' | 'support' | 'finance' | 'analyst' | null;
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
    return { isAccessDenied: true, message: "You don't have access" };
  }
  return { isAccessDenied: false, message: err?.message || 'An unexpected error occurred. Please try again.' };
}

export class AdminService {
  /**
   * Fetches admin role & permissions from admin_roles.
   * Production default is no access: returns role null and an empty permissions list.
   * Keeps the super_admin demo fallback ONLY when DEMO_MODE_ENABLED is true.
   * Handles Postgres 42501 as "You don't have access" without retries.
   */
  public async getAdminRoles(userId?: string): Promise<{ roleInfo: AdminRoleInfo | null; error?: AdminServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const targetUserId = userId || (await supabase.auth.getUser()).data.user?.id;
        if (targetUserId) {
          const { data, error } = await supabase
            .from('admin_roles')
            .select('*')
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
            return {
              roleInfo: {
                userId: data.user_id,
                role: data.role || 'super_admin',
                permissions: data.permissions || ['overview', 'content', 'analytics', 'reports', 'users', 'payments', 'game_settings', 'notifications', 'roles_audit']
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
        const { data, error } = await supabase.rpc('get_admin_daily_active_learners');
        if (error) {
          if (error.code === '42501') return { dau: [], error: handleSupabaseError(error) };
        } else if (data) {
          return { dau: data };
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
        if (status === 'OPEN') {
          const { data, error } = await supabase
            .from('view_open_problem_reports')
            .select('*')
            .order('created_at', { ascending: false });

          if (error) {
            if (error.code === '42501') return { reports: [], error: handleSupabaseError(error) };
          } else if (data) {
            return {
              reports: data.map((r: any) => ({
                report_id: r.report_id || r.id,
                question_id: r.question_id,
                prompt: r.prompt || `Question: ${r.question_id}`,
                question_type: r.question_type,
                sub_strand_id: r.sub_strand_id,
                learner_id: r.learner_id,
                note: r.note,
                status: r.status,
                created_at: r.created_at
              }))
            };
          }
        } else {
          let query = supabase.from('reports').select('*');
          if (status !== 'ALL') {
            query = query.eq('status', status);
          }
          const { data, error } = await query.order('created_at', { ascending: false });

          if (error) {
            if (error.code === '42501') return { reports: [], error: handleSupabaseError(error) };
          } else if (data) {
            return {
              reports: data.map((r: any) => ({
                report_id: r.report_id || r.id,
                question_id: r.question_id,
                prompt: r.prompt || `Question: ${r.question_id}`,
                question_type: r.question_type,
                sub_strand_id: r.sub_strand_id,
                learner_id: r.learner_id,
                note: r.note,
                status: r.status,
                created_at: r.created_at
              }))
            };
          }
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
          .from('reports')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('id', reportId);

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
    const record: NotificationCampaignDraft = {
      ...draft,
      id: `camp-${Date.now()}`,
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
        const { data, error } = await supabase.from('admin_audit_log').select('*').order('created_at', { ascending: false }).limit(50);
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

  /**
   * Builds request headers including the signed-in admin's Supabase session access token
   * (`Authorization: Bearer <token>`). Never uses or exposes CRON_SECRET in client code.
   */
  private async getAuthHeaders(extraHeaders: Record<string, string> = {}): Promise<Record<string, string>> {
    const headers: Record<string, string> = { ...extraHeaders };
    if (isSupabaseConfigured()) {
      try {
        const session = await getSession();
        if (session?.access_token) {
          headers.Authorization = `Bearer ${session.access_token}`;
        }
      } catch (_) {}
    }
    return headers;
  }

  /**
   * Fetches AI question candidates queue
   */
  public async getAICandidates(filter?: { status?: string; grade?: number; subject?: string }): Promise<{ candidates: AdminAICandidateItem[]; error?: AdminServiceError }> {
    try {
      const params = new URLSearchParams();
      if (filter?.status && filter.status !== 'ALL') params.set('status', filter.status);
      if (filter?.grade) params.set('grade', String(filter.grade));
      if (filter?.subject && filter.subject !== 'ALL') params.set('subject', filter.subject);

      const headers = await this.getAuthHeaders();
      const res = await fetch(`/api/admin/ai-candidates?${params.toString()}`, {
        headers,
        credentials: 'same-origin'
      });
      if (res.ok) {
        const json = await res.json();
        return { candidates: json.candidates || [] };
      } else {
        const errJson = await res.json().catch(() => ({}));
        return {
          candidates: [],
          error: { isAccessDenied: false, message: errJson.error || `Failed to load AI candidates (HTTP ${res.status})` }
        };
      }
    } catch (_) {}

    return { candidates: [] };
  }

  /**
   * Reviews an AI candidate (Approve or Reject)
   */
  public async reviewAICandidate(candidateId: string, action: 'APPROVE' | 'REJECT', reason?: string): Promise<{ success: boolean; candidate?: AdminAICandidateItem; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch(`/api/admin/ai-candidates/${candidateId}/review`, {
        method: 'POST',
        headers,
        credentials: 'same-origin',
        body: JSON.stringify({ action, reason })
      });
      if (res.ok) {
        const json = await res.json();
        return { success: true, candidate: json.candidate };
      } else {
        const errJson = await res.json().catch(() => ({}));
        return {
          success: false,
          error: { isAccessDenied: false, message: errJson.error || `Failed to update candidate status (HTTP ${res.status})` }
        };
      }
    } catch (_) {}
    return { success: false, error: { isAccessDenied: false, message: 'Failed to update candidate status' } };
  }

  /**
   * Publishes an approved AI candidate question to the live bank
   */
  public async publishAICandidate(candidateId: string): Promise<{ success: boolean; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch(`/api/admin/ai-candidates/${candidateId}/publish`, {
        method: 'POST',
        headers,
        credentials: 'same-origin'
      });
      if (res.ok) {
        const json = await res.json();
        return { success: json.success };
      } else {
        const errJson = await res.json().catch(() => ({}));
        return { success: false, error: { isAccessDenied: false, message: errJson.error || `Failed to publish (HTTP ${res.status})` } };
      }
    } catch (_) {}
    return { success: false, error: { isAccessDenied: false, message: 'Network error publishing candidate' } };
  }

  /**
   * Fetches content gap detector analysis
   */
  public async getContentGaps(): Promise<{ report: AdminContentGapReport | null; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders();
      const res = await fetch('/api/admin/ai-gaps', {
        headers,
        credentials: 'same-origin'
      });
      if (res.ok) {
        const json = await res.json();
        return { report: json };
      } else {
        const errJson = await res.json().catch(() => ({}));
        return {
          report: null,
          error: { isAccessDenied: false, message: errJson.error || `Failed to load content gaps (HTTP ${res.status})` }
        };
      }
    } catch (_) {}
    return { report: null };
  }

  /**
   * Triggers scheduled or on-demand AI question generation run
   */
  public async triggerAIGeneration(mockMode?: boolean): Promise<{ success: boolean; message?: string; error?: AdminServiceError }> {
    try {
      const headers = await this.getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/jobs/ai-question-generation', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
        body: JSON.stringify({ maxQuestions: 20, mockMode })
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        return { success: true, message: json.skipped ? json.reason : `Batch run complete. Generated: ${json.runResult?.generation?.totalGenerated || 0}, Passed: ${json.runResult?.generation?.totalPassed || 0}` };
      } else {
        return { success: false, error: { isAccessDenied: false, message: json.error || `Run failed (HTTP ${res.status})` } };
      }
    } catch (err: any) {
      return { success: false, error: { isAccessDenied: false, message: err.message } };
    }
  }
}

export const adminService = new AdminService();
