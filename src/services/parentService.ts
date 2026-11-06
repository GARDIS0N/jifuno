/**
 * Parent Service for Jifuno
 * Communicates with Supabase using the signed-in parent's session.
 * Handles Postgres 42501 (Access Denied) cleanly without retries.
 * Never uses service keys in the client.
 */

import { supabase, isSupabaseConfigured } from './supabaseClient.js';
import { StudentProfile, StrandMastery, LearningSessionResult } from '../types/cbe.js';
import { DEMO_MODE_ENABLED, isDemoMode } from '../utils/demoMode.js';
import { cbeApi } from './cbeApi.js';

export interface ChildSubjectProgress {
  subjectId: string;
  subjectName: string;
  icon?: string;
  progressPct: number;
  needsPractice: boolean;
  needsPracticeTip?: string;
  masteryStatus?: string;
}

export interface CreateParentLinkCodeResult {
  code: string;
  expiresAt?: string;
}

export interface StartTrialResult {
  success: boolean;
  message: string;
  trialEndsAt?: string;
  error?: ParentServiceError;
}

export interface ParentChildData {
  student: StudentProfile;
  masteries: StrandMastery[];
  recentSessions: LearningSessionResult[];
  totalStudyMinutes: number;
}

export interface WeeklySummaryRecord {
  id: string;
  learner_id: string;
  week_start_date: string;
  week_end_date: string;
  total_study_minutes: number;
  lessons_completed: number;
  average_accuracy_pct: number;
  streak_maintained: boolean;
  xp_earned: number;
  coins_earned: number;
  top_strengths?: string[];
  growth_areas?: string[];
  parent_action_tip?: string;
  created_at: string;
}

export interface ParentControlsRecord {
  id?: string;
  parent_id?: string;
  learner_id: string;
  daily_limit_minutes: number | null; // 5-240 or null for off
  quiet_hours_enabled: boolean;
  quiet_hours_start: string | null; // e.g. "21:00"
  quiet_hours_end: string | null;   // e.g. "06:00"
  hidden_subject_ids: string[];
  updated_at?: string;
}

export interface ParentRewardRecord {
  id: string;
  parent_id?: string;
  learner_id: string;
  title: string;
  trigger_type: 'STREAK_DAYS' | 'XP_TARGET' | 'BADGE_COUNT';
  trigger_value: number;
  status: 'IN_PROGRESS' | 'ACHIEVED' | 'CLAIMED';
  achieved_at?: string | null;
  claimed_at?: string | null;
  created_at?: string;
}

export interface SubscriptionInfo {
  planId: string;
  planName: string;
  status: string;
  renewalDate?: string;
  amountKes: number;
  autoRenew: boolean;
  transactions: {
    id: string;
    checkoutRequestId?: string;
    mpesaReceiptNumber?: string;
    amountKes: number;
    status: 'SUCCESS' | 'FAILED' | 'PENDING';
    createdAt: string;
    failureReason?: string;
  }[];
}

export interface ParentServiceError {
  isAccessDenied: boolean;
  message: string;
}

function handleSupabaseError(err: any): ParentServiceError {
  if (err?.code === '42501' || err?.message?.includes('42501') || err?.message?.toLowerCase().includes('permission denied')) {
    return { isAccessDenied: true, message: "You don't have access to this family record." };
  }
  return { isAccessDenied: false, message: err?.message || 'An unexpected error occurred. Please try again.' };
}

export class ParentService {
  /**
   * Fetches linked children for the authenticated parent via parent_get_children_overview RPC.
   * Falls back to parent_child_links query if needed.
   * In production mode without demo mode, returns empty list if no children are linked.
   */
  public async getLinkedChildren(): Promise<{ children: ParentChildData[]; error?: ParentServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        // 1. Primary path: parent_get_children_overview RPC
        const { data: rpcData, error: rpcError } = await supabase.rpc('parent_get_children_overview');
        if (!rpcError && Array.isArray(rpcData)) {
          const mapped: ParentChildData[] = rpcData.map((item: any) => ({
            student: {
              id: item.child_id || item.learner_id || item.id || item.student_id,
              userId: item.child_id || item.learner_id || item.user_id || item.id,
              fullName: item.full_name || item.name || item.display_name || 'My Child',
              gradeId: item.grade_id || (item.grade ? `grade-${item.grade}` : 'grade-4'),
              avatar: item.avatar || 'cheetah',
              level: item.level || 1,
              xp: Number(item.xp || 0),
              coins: Number(item.coins || 0),
              hearts: item.hearts ?? 5,
              maxHearts: 5,
              streakDays: Number(item.streak_days || item.streakDays || 0),
              streakFrozen: false,
              unlockedWorldIds: item.unlocked_world_ids || ['world-math-kingdom'],
              badges: item.badges || [],
              equippedTitle: item.equipped_title || 'Savanna Explorer',
              schoolName: item.school_name || 'Kenya CBC School',
              county: item.county || 'Nairobi',
              completedMissionIds: item.completed_mission_ids || [],
              lastActiveDate: item.last_active_date || new Date().toISOString(),
              hasLearnerPin: Boolean(item.has_learner_pin || item.hasLearnerPin)
            },
            masteries: [],
            recentSessions: [],
            totalStudyMinutes: Number(item.total_study_minutes || item.study_minutes || item.minutes_this_week || 0)
          }));
          if (mapped.length > 0) {
            return { children: mapped };
          }
        }

        if (rpcError && (rpcError.code === '42501' || rpcError.message?.includes('42501'))) {
          return { children: [], error: handleSupabaseError(rpcError) };
        }

        // 2. Secondary fallback: learner_profiles and profiles tables by parent_user_id
        const { data: userAuth } = await supabase.auth.getUser();
        if (userAuth?.user) {
          const { data: learnerRows } = await supabase
            .from('learner_profiles')
            .select('*')
            .eq('parent_user_id', userAuth.user.id);

          const { data: childProfiles, error: linkErr } = await supabase
            .from('profiles')
            .select('*')
            .eq('parent_user_id', userAuth.user.id);

          if (linkErr) {
            if (linkErr.code === '42501') return { children: [], error: handleSupabaseError(linkErr) };
          }

          const combinedRows = [...(learnerRows || []), ...(childProfiles || [])];
          if (combinedRows.length > 0) {
            const mapped: ParentChildData[] = combinedRows.map((p: any) => ({
              student: {
                id: p.id,
                userId: p.id,
                fullName: p.display_name || p.name || 'My Child',
                gradeId: p.grade_id || 'grade-4',
                avatar: p.avatar || 'cheetah',
                level: p.level || 1,
                xp: p.xp || 0,
                coins: p.coins || 0,
                hearts: p.hearts || 5,
                maxHearts: 5,
                streakDays: p.streak_days || 0,
                streakFrozen: false,
                unlockedWorldIds: ['world-math-kingdom'],
                badges: [],
                equippedTitle: 'Savanna Explorer',
                schoolName: p.school_name || 'Kenya CBC School',
                county: p.county || 'Nairobi',
                completedMissionIds: [],
                lastActiveDate: new Date().toISOString(),
                hasLearnerPin: Boolean(p.pin_hash || p.has_learner_pin || p.hasLearnerPin)
              },
              masteries: [],
              recentSessions: [],
              totalStudyMinutes: 35
            }));
            return { children: mapped };
          }
        }
      } catch (err: any) {
        if (err?.code === '42501') return { children: [], error: handleSupabaseError(err) };
      }
    }

    // 3. Fallback to Backend API (/api/parent/children)
    try {
      const apiRes = await cbeApi.getParentChildren();
      if (apiRes && Array.isArray(apiRes.children) && apiRes.children.length > 0) {
        return { children: apiRes.children };
      }
    } catch {
      // Fall through to demo/empty default
    }

    // Demo role fallback ONLY when DEMO_MODE_ENABLED is true
    if (DEMO_MODE_ENABLED || isDemoMode()) {
      return { children: this.getDemoFallbackChildren() };
    }

    // Production default: empty list (shows "No child linked yet")
    return { children: [] };
  }

  /**
   * Alias for getLinkedChildren using parent_get_children_overview.
   */
  public async getChildrenOverview(): Promise<{ children: ParentChildData[]; error?: ParentServiceError }> {
    return this.getLinkedChildren();
  }

  private getDemoFallbackChildren(): ParentChildData[] {
    return [
      {
        student: {
          id: 'student-amina-01',
          userId: 'user-student-amina',
          fullName: 'Amina Kiprono',
          gradeId: 'grade-4',
          schoolName: 'Simba Primary Academy',
          county: 'Nakuru',
          avatar: 'cheetah',
          level: 3,
          xp: 420,
          coins: 185,
          hearts: 5,
          maxHearts: 5,
          streakDays: 5,
          streakFrozen: false,
          unlockedWorldIds: ['world-math-kingdom', 'world-science-lab'],
          badges: ['badge-seedling-starter'],
          equippedTitle: 'Savanna Explorer',
          lastActiveDate: new Date().toISOString().split('T')[0],
          completedMissionIds: ['mission-01-seedlings']
        },
        masteries: [
          {
            strandId: 'strand-numbers',
            strandTitle: 'Whole Numbers & Fractions',
            learningAreaName: 'Mathematics Activities',
            masteryPercentage: 85,
            totalAttempts: 20,
            correctAttempts: 17,
            status: 'PROFICIENT',
            lastPracticedDate: new Date().toISOString()
          },
          {
            strandId: 'strand-matter',
            strandTitle: 'States of Matter',
            learningAreaName: 'Science & Technology',
            masteryPercentage: 52,
            totalAttempts: 15,
            correctAttempts: 8,
            status: 'NEEDS_PRACTICE',
            lastPracticedDate: new Date().toISOString()
          },
          {
            strandId: 'strand-reading',
            strandTitle: 'Comprehension & Vocabulary',
            learningAreaName: 'English Language',
            masteryPercentage: 92,
            totalAttempts: 25,
            correctAttempts: 23,
            status: 'EXCEEDING',
            lastPracticedDate: new Date().toISOString()
          },
          {
            strandId: 'strand-sarufi',
            strandTitle: 'Sarufi na Msamiati',
            learningAreaName: 'Kiswahili Lugha',
            masteryPercentage: 64,
            totalAttempts: 18,
            correctAttempts: 12,
            status: 'DEVELOPING',
            lastPracticedDate: new Date().toISOString()
          }
        ],
        recentSessions: [
          {
            sessionId: 'sess-01',
            studentId: 'student-amina-01',
            missionId: 'mission-01-seedlings',
            scorePercentage: 90,
            totalQuestions: 5,
            correctAnswersCount: 4,
            xpEarned: 45,
            coinsEarned: 20,
            heartsRemaining: 5,
            streakMaintained: true,
            unlockedAchievements: [],
            leveledUp: false,
            completedAt: new Date(Date.now() - 3600000 * 4).toISOString()
          }
        ],
        totalStudyMinutes: 42
      }
    ];
  }

  /**
   * Fetches weekly summaries for a specific learner from weekly_learner_summaries.
   */
  public async getWeeklySummaries(learnerId: string): Promise<{ summaries: WeeklySummaryRecord[]; error?: ParentServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('weekly_learner_summaries')
          .select('*')
          .eq('learner_id', learnerId)
          .order('week_start_date', { ascending: false });

        if (error) {
          if (error.code === '42501') return { summaries: [], error: handleSupabaseError(error) };
        } else if (data && data.length > 0) {
          return { summaries: data };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { summaries: [], error: handleSupabaseError(err) };
      }
    }

    // Default mock history for preview/offline
    return {
      summaries: [
        {
          id: 'ws-cur',
          learner_id: learnerId,
          week_start_date: '2026-10-19',
          week_end_date: '2026-10-25',
          total_study_minutes: 42,
          lessons_completed: 6,
          average_accuracy_pct: 86,
          streak_maintained: true,
          xp_earned: 180,
          coins_earned: 75,
          top_strengths: ['Whole Numbers & Fractions', 'Kiswahili Msamiati'],
          growth_areas: ['States of Matter (Science)'],
          parent_action_tip: 'Ask Amina to show you items in the kitchen that melt from solid to liquid!',
          created_at: new Date().toISOString()
        },
        {
          id: 'ws-prev',
          learner_id: learnerId,
          week_start_date: '2026-10-12',
          week_end_date: '2026-10-18',
          total_study_minutes: 38,
          lessons_completed: 5,
          average_accuracy_pct: 79,
          streak_maintained: true,
          xp_earned: 140,
          coins_earned: 60,
          top_strengths: ['Grammar & Punctuation', 'Agriculture Care of Plants'],
          growth_areas: ['Multiplication Tables 6-9'],
          parent_action_tip: 'Count by 6s and 7s together while walking to the duka.',
          created_at: new Date(Date.now() - 3600000 * 24 * 7).toISOString()
        }
      ]
    };
  }

  /**
   * Fetches parent controls for a specific learner from parent_controls.
   */
  public async getParentControls(learnerId: string): Promise<{ controls: ParentControlsRecord; error?: ParentServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('parent_controls')
          .select('*')
          .eq('learner_id', learnerId)
          .maybeSingle();

        if (error && error.code === '42501') {
          return {
            controls: { learner_id: learnerId, daily_limit_minutes: 30, quiet_hours_enabled: false, quiet_hours_start: '21:00', quiet_hours_end: '06:00', hidden_subject_ids: [] },
            error: handleSupabaseError(error)
          };
        }

        if (data) {
          return {
            controls: {
              id: data.id,
              parent_id: data.parent_id,
              learner_id: data.learner_id,
              daily_limit_minutes: data.daily_limit_minutes,
              quiet_hours_enabled: Boolean(data.quiet_hours_enabled),
              quiet_hours_start: data.quiet_hours_start || '21:00',
              quiet_hours_end: data.quiet_hours_end || '06:00',
              hidden_subject_ids: Array.isArray(data.hidden_subject_ids) ? data.hidden_subject_ids : []
            }
          };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { controls: { learner_id: learnerId, daily_limit_minutes: 30, quiet_hours_enabled: false, quiet_hours_start: '21:00', quiet_hours_end: '06:00', hidden_subject_ids: [] }, error: handleSupabaseError(err) };
      }
    }

    // LocalStorage fallback for demo/offline resilience
    try {
      const raw = localStorage.getItem(`jifuno_parent_controls_${learnerId}`);
      if (raw) return { controls: JSON.parse(raw) };
    } catch {}

    return {
      controls: {
        learner_id: learnerId,
        daily_limit_minutes: 30,
        quiet_hours_enabled: false,
        quiet_hours_start: '21:00',
        quiet_hours_end: '06:00',
        hidden_subject_ids: []
      }
    };
  }

  /**
   * Saves parent controls to parent_controls table.
   */
  public async saveParentControls(controls: ParentControlsRecord): Promise<{ success: boolean; error?: ParentServiceError }> {
    // Save to local storage for instant offline/demo enforcement
    try {
      localStorage.setItem(`jifuno_parent_controls_${controls.learner_id}`, JSON.stringify(controls));
    } catch {}

    if (isSupabaseConfigured() && supabase) {
      try {
        const { data: userAuth } = await supabase.auth.getUser();
        const payload = {
          learner_id: controls.learner_id,
          parent_id: userAuth?.user?.id || null,
          daily_limit_minutes: controls.daily_limit_minutes,
          quiet_hours_enabled: controls.quiet_hours_enabled,
          quiet_hours_start: controls.quiet_hours_start,
          quiet_hours_end: controls.quiet_hours_end,
          hidden_subject_ids: controls.hidden_subject_ids,
          updated_at: new Date().toISOString()
        };

        const { error } = await supabase
          .from('parent_controls')
          .upsert(payload, { onConflict: 'learner_id' });

        if (error) {
          return { success: false, error: handleSupabaseError(error) };
        }
        return { success: true };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }

    return { success: true };
  }

  /**
   * Fetches family rewards from parent_rewards table.
   */
  public async getRewards(learnerId: string): Promise<{ rewards: ParentRewardRecord[]; error?: ParentServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('family_rewards')
          .select('*')
          .eq('learner_id', learnerId)
          .order('created_at', { ascending: false });

        if (error) {
          if (error.code === '42501') return { rewards: [], error: handleSupabaseError(error) };
        } else if (data) {
          return { rewards: data };
        }
      } catch (err: any) {
        if (err?.code === '42501') return { rewards: [], error: handleSupabaseError(err) };
      }
    }

    // Local fallback storage
    try {
      const raw = localStorage.getItem(`jifuno_parent_rewards_${learnerId}`);
      if (raw) return { rewards: JSON.parse(raw) };
    } catch {}

    return {
      rewards: [
        {
          id: 'rew-01',
          learner_id: learnerId,
          title: 'Trip to Nairobi Safari Walk 🦁',
          trigger_type: 'STREAK_DAYS',
          trigger_value: 7,
          status: 'ACHIEVED',
          achieved_at: new Date().toISOString(),
          claimed_at: null,
          created_at: new Date(Date.now() - 3600000 * 48).toISOString()
        },
        {
          id: 'rew-02',
          learner_id: learnerId,
          title: '30 Minutes of Bike Riding at Park 🚲',
          trigger_type: 'XP_TARGET',
          trigger_value: 500,
          status: 'IN_PROGRESS',
          achieved_at: null,
          claimed_at: null,
          created_at: new Date().toISOString()
        }
      ]
    };
  }

  /**
   * Creates a new reward for the child.
   */
  public async createReward(reward: Omit<ParentRewardRecord, 'id' | 'status' | 'created_at'>): Promise<{ success: boolean; reward?: ParentRewardRecord; error?: ParentServiceError }> {
    const newRecord: ParentRewardRecord = {
      ...reward,
      id: `rew-${Date.now()}`,
      status: 'IN_PROGRESS',
      achieved_at: null,
      claimed_at: null,
      created_at: new Date().toISOString()
    };

    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('family_rewards')
          .insert(newRecord)
          .select()
          .single();

        if (error) return { success: false, error: handleSupabaseError(error) };
        return { success: true, reward: data || newRecord };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }

    // Local storage persistence
    try {
      const current = await this.getRewards(reward.learner_id);
      const updated = [newRecord, ...current.rewards];
      localStorage.setItem(`jifuno_parent_rewards_${reward.learner_id}`, JSON.stringify(updated));
    } catch {}

    return { success: true, reward: newRecord };
  }

  /**
   * Marks a reward as claimed.
   */
  public async claimReward(rewardId: string, learnerId: string): Promise<{ success: boolean; error?: ParentServiceError }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase
          .from('family_rewards')
          .update({ status: 'CLAIMED', claimed_at: new Date().toISOString() })
          .eq('id', rewardId);

        if (error) return { success: false, error: handleSupabaseError(error) };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }

    try {
      const current = await this.getRewards(learnerId);
      const updated = current.rewards.map(r => r.id === rewardId ? { ...r, status: 'CLAIMED' as const, claimed_at: new Date().toISOString() } : r);
      localStorage.setItem(`jifuno_parent_rewards_${learnerId}`, JSON.stringify(updated));
    } catch {}

    return { success: true };
  }

  /**
   * Redeems a 6-character child link code (redeem_parent_link_code).
   */
  public async redeemLinkCode(code: string): Promise<{ success: boolean; childName?: string; error?: ParentServiceError }> {
    const cleanCode = code.trim().toUpperCase();
    if (cleanCode.length !== 6) {
      return { success: false, error: { isAccessDenied: false, message: 'Link code must be exactly 6 characters.' } };
    }

    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.rpc('redeem_parent_link_code', {
          p_code: cleanCode
        });

        if (error) {
          return { success: false, error: handleSupabaseError(error) };
        }
        return { success: true, childName: data?.child_name || 'Your child' };
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }

    // Demo simulation fallback
    return { success: true, childName: 'Amina Kiprono' };
  }

  /**
   * Generates a 6-character child link code via create_parent_link_code RPC.
   * Returns the code and expiry time so the parent can share it with their child.
   */
  public async createParentLinkCode(): Promise<{
    success: boolean;
    code?: string;
    expiresAt?: string;
    error?: ParentServiceError;
  }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.rpc('create_parent_link_code');
        if (error) {
          return { success: false, error: handleSupabaseError(error) };
        }

        const code = typeof data === 'string'
          ? data
          : (data?.code || data?.link_code || data?.parent_link_code || data?.p_code);
        const expiresAt = data?.expires_at || data?.expiresAt || new Date(Date.now() + 15 * 60 * 1000).toISOString();

        if (code) {
          return { success: true, code: String(code).toUpperCase(), expiresAt };
        }
      } catch (err: any) {
        return { success: false, error: handleSupabaseError(err) };
      }
    }

    if (DEMO_MODE_ENABLED || isDemoMode()) {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let demoCode = 'JIF';
      for (let i = 0; i < 3; i++) {
        demoCode += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return {
        success: true,
        code: demoCode,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString()
      };
    }

    return {
      success: false,
      error: { isAccessDenied: false, message: 'Database connection required to generate link code.' }
    };
  }

  /**
   * Fetches per-child subject competency progress via parent_get_child_subject_progress RPC.
   */
  public async getChildSubjectProgress(childId: string): Promise<{
    progress: ChildSubjectProgress[];
    error?: ParentServiceError;
  }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        let rpcRes = await supabase.rpc('parent_get_child_subject_progress', { p_child_id: childId });
        if (rpcRes.error && (rpcRes.error.message?.includes('parameter') || rpcRes.error.message?.includes('function'))) {
          rpcRes = await supabase.rpc('parent_get_child_subject_progress', { p_learner_id: childId });
        }
        if (rpcRes.error && (rpcRes.error.message?.includes('parameter') || rpcRes.error.message?.includes('function'))) {
          rpcRes = await supabase.rpc('parent_get_child_subject_progress', { child_id: childId });
        }

        if (rpcRes.error) {
          return { progress: [], error: handleSupabaseError(rpcRes.error) };
        }

        if (Array.isArray(rpcRes.data)) {
          const mapped: ChildSubjectProgress[] = rpcRes.data.map((row: any) => {
            const score = Number(row.progress_pct ?? row.mastery_percentage ?? row.score ?? row.accuracy_pct ?? 0);
            const needsPractice = Boolean(row.needs_practice ?? (score < 65));
            const tip = row.needs_practice_tip || row.plain_language_tip || row.parent_action_tip || row.tip || undefined;

            return {
              subjectId: row.subject_id || row.strand_id || row.id || 'subject-unknown',
              subjectName: row.subject_name || row.learning_area_name || row.strand_title || row.name || 'Subject',
              icon: row.icon || undefined,
              progressPct: Math.round(score),
              needsPractice,
              needsPracticeTip: tip,
              masteryStatus: row.mastery_status || row.status || (score >= 80 ? 'EXCEEDING' : score >= 65 ? 'PROFICIENT' : score >= 50 ? 'DEVELOPING' : 'NEEDS_PRACTICE')
            };
          });
          return { progress: mapped };
        }
      } catch (err: any) {
        return { progress: [], error: handleSupabaseError(err) };
      }
    }

    if (DEMO_MODE_ENABLED || isDemoMode()) {
      return {
        progress: [
          { subjectId: 'math-act-g4', subjectName: 'Mathematics Activities', icon: '🔢', progressPct: 85, needsPractice: false, masteryStatus: 'PROFICIENT' },
          { subjectId: 'sci-tech-g4', subjectName: 'Science & Technology', icon: '🔬', progressPct: 52, needsPractice: true, needsPracticeTip: 'Review States of Matter (ice melting to water) together in the kitchen.', masteryStatus: 'NEEDS_PRACTICE' },
          { subjectId: 'eng-lang-g4', subjectName: 'English Language', icon: '📚', progressPct: 92, needsPractice: false, masteryStatus: 'EXCEEDING' },
          { subjectId: 'kisw-lang-g4', subjectName: 'Kiswahili Lugha', icon: '🇰🇪', progressPct: 64, needsPractice: true, needsPracticeTip: 'Practice subject-verb agreement in everyday Swahili conversation.', masteryStatus: 'DEVELOPING' },
          { subjectId: 'agri-nutri-g4', subjectName: 'Agriculture & Nutrition', icon: '🌱', progressPct: 88, needsPractice: false, masteryStatus: 'EXCEEDING' },
          { subjectId: 'creative-arts-g4', subjectName: 'Creative Arts & Sports', icon: '🎨', progressPct: 78, needsPractice: false, masteryStatus: 'PROFICIENT' }
        ]
      };
    }

    return { progress: [] };
  }

  /**
   * Activates a free trial via start_trial RPC.
   */
  public async startTrial(learnerId?: string): Promise<{
    success: boolean;
    message: string;
    trialEndsAt?: string;
    error?: ParentServiceError;
  }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        let rpcRes = await supabase.rpc('start_trial');
        if (rpcRes.error && rpcRes.error.message?.includes('parameter') && learnerId) {
          rpcRes = await supabase.rpc('start_trial', { p_learner_id: learnerId });
        }

        if (rpcRes.error) {
          if (rpcRes.error.code === '42501' || rpcRes.error.message?.includes('42501')) {
            return {
              success: false,
              message: "You don't have access to start a trial.",
              error: handleSupabaseError(rpcRes.error)
            };
          }
          if (rpcRes.error.message?.toLowerCase().includes('already')) {
            return {
              success: false,
              message: 'A free trial has already been used for this account.',
              error: { isAccessDenied: false, message: 'Free trial already used.' }
            };
          }
          return {
            success: false,
            message: rpcRes.error.message || 'Unable to start trial. Please try again.',
            error: handleSupabaseError(rpcRes.error)
          };
        }

        const endsAt = rpcRes.data?.trial_ends_at || rpcRes.data?.expires_at || new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
        return {
          success: true,
          message: '🎉 Free 7-day trial activated! Enjoy unlimited CBC learning.',
          trialEndsAt: endsAt
        };
      } catch (err: any) {
        return {
          success: false,
          message: err?.message || 'An unexpected error occurred while starting trial.',
          error: handleSupabaseError(err)
        };
      }
    }

    if (DEMO_MODE_ENABLED || isDemoMode()) {
      try {
        localStorage.setItem('jifuno_trial_active', 'true');
        localStorage.setItem('jifuno_trial_ends_at', new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString());
      } catch {}
      return {
        success: true,
        message: '🎉 Free 7-day trial activated! Enjoy unlimited CBC learning.',
        trialEndsAt: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()
      };
    }

    return {
      success: false,
      message: 'Supabase connection required to activate trial.',
      error: { isAccessDenied: false, message: 'Supabase is not configured.' }
    };
  }

  /**
   * Gets today's learning minutes for child enforcement.
   */
  public async getMyTodayMinutes(learnerId?: string): Promise<number> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.rpc('get_my_today_minutes', {
          p_learner_id: learnerId || null
        });
        if (!error && typeof data === 'number') return data;
      } catch {}
    }

    // Local fallback check
    try {
      const today = new Date().toISOString().split('T')[0];
      const raw = localStorage.getItem(`jifuno_today_minutes_${learnerId || 'default'}_${today}`);
      if (raw) return parseInt(raw, 10) || 12;
    } catch {}

    return 14;
  }

  /**
   * Create a new learner profile under the authenticated parent/guardian account
   * (with optional 4-digit Learner PIN hashed on server/Supabase).
   */
  public async createLearnerProfile(params: {
    fullName: string;
    gradeId: string;
    avatar?: string;
    learnerPin?: string;
    county?: string;
    schoolName?: string;
  }): Promise<StudentProfile> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.rpc('parent_create_learner_profile', {
          p_display_name: params.fullName,
          p_grade_id: params.gradeId,
          p_avatar: params.avatar || '🦁',
          p_pin: params.learnerPin || null,
          p_school_name: params.schoolName || 'Kenya CBC Academy'
        });
        if (!error && data && data.id) {
          return {
            id: data.id,
            userId: data.id,
            fullName: data.full_name || params.fullName,
            gradeId: data.grade_id || params.gradeId,
            schoolName: data.school_name || params.schoolName || 'Kenya CBC Academy',
            county: params.county || 'Nairobi',
            avatar: data.avatar || params.avatar || '🦁',
            level: Number(data.level || 1),
            xp: Number(data.xp || 0),
            coins: Number(data.coins || 50),
            hearts: Number(data.hearts || 5),
            maxHearts: 5,
            streakDays: Number(data.streak_days || 1),
            lastActiveDate: new Date().toISOString().split('T')[0],
            streakFrozen: false,
            unlockedWorldIds: ['world-math-kingdom'],
            completedMissionIds: [],
            badges: [],
            equippedTitle: 'Safari Scout',
            hasLearnerPin: Boolean(data.has_learner_pin)
          };
        }
      } catch (err) {
        console.warn('[ParentService]: RPC parent_create_learner_profile fallback to API:', err);
      }
    }

    const res = await cbeApi.addChildLearner(params);
    return res.student;
  }

  /**
   * Set or update a learner's 4-digit PIN (Guardian ownership verified).
   */
  public async setLearnerPin(
    studentId: string,
    pin: string
  ): Promise<{ success: boolean; message: string }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.rpc('parent_set_learner_pin', {
          p_learner_id: studentId,
          p_new_pin: pin
        });
        if (!error && data?.success) {
          return { success: true, message: 'Learner PIN updated securely.' };
        }
      } catch (err) {
        console.warn('[ParentService]: RPC parent_set_learner_pin fallback to API:', err);
      }
    }

    const res = await cbeApi.setLearnerPin(studentId, pin);
    return {
      success: res.success,
      message: res.message || 'Learner PIN updated securely.'
    };
  }

  /**
   * Update a learner's grade (Grade 3 to Grade 6).
   */
  public async updateChildGrade(
    studentId: string,
    gradeId: string
  ): Promise<{ success: boolean; student?: StudentProfile; message: string }> {
    const res = await cbeApi.updateChildGrade(studentId, gradeId);
    return res;
  }

  /**
   * Verify a learner's 4-digit PIN within an active guardian session.
   */
  public async verifyLearnerPin(
    studentId: string,
    pin?: string
  ): Promise<{
    success: boolean;
    locked?: boolean;
    remainingAttempts?: number;
    error?: string;
    student?: StudentProfile;
  }> {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.rpc('verify_learner_pin', {
          p_learner_id: studentId,
          p_pin: pin || ''
        });
        if (!error && data && typeof data.success === 'boolean') {
          return {
            success: data.success,
            locked: Boolean(data.locked),
            remainingAttempts: data.remaining_attempts,
            error: data.error
          };
        }
      } catch (err) {
        console.warn('[ParentService]: RPC verify_learner_pin fallback to API:', err);
      }
    }

    return cbeApi.verifyLearnerPin(studentId, pin);
  }
}

export const parentService = new ParentService();
