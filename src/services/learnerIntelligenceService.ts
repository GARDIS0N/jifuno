/**
 * Jifuno Learner Intelligence Service
 *
 * Maintains an evolving understanding of each learner's educational progress
 * across Grades 3, 4, 5, and 6.
 *
 * Core Principles:
 * - Genuine mastery over time spent (time duration is never equated with learning).
 * - Multi-signal analysis: accuracy, attempts, hint reliance, revision discipline,
 *   and voluntary curriculum preferences.
 * - Works offline and syncs with Supabase.
 */

import { supabase, isSupabaseConfigured } from './supabaseClient.js';
import {
  ALL_CURRICULUM_GRADES,
  getCurriculumGrade,
  getSubject,
  getStrand,
  CurriculumSubject,
  CurriculumStrand
} from '../data/curriculum/index.js';
import {
  calculateExplainableMastery,
  ExplainableMasteryResult
} from '../utils/learningEngine.js';
import { MasteryStage, StrandMastery } from '../types/cbe.js';

export interface SubjectMasterySummary {
  subjectId: string;
  subjectTitle: { en: string; sw: string };
  accuracyPct: number;
  totalAttempts: number;
  completedLessonsCount: number;
  masteredStrandsCount: number;
  totalStrandsCount: number;
  status: 'NEEDS_PRACTICE' | 'DEVELOPING' | 'PROFICIENT' | 'EXCEEDING';
}

export interface LearnerIntelligenceProfile {
  learnerId: string;
  gradeId: string;
  overallMasteryPercentage: number;
  totalQuestionsAttempted: number;
  uniqueQuestionsCorrect: number;
  totalHintsUsed: number;
  hintRelianceRate: number; // 0.0 to 1.0
  performanceTrend: 'IMPROVING' | 'STABLE' | 'NEEDS_SUPPORT';
  voluntarySubjectPreferences: Record<string, number>; // subjectId -> click count
  subjectSummaries: Record<string, SubjectMasterySummary>;
  strandMasteries: Record<string, StrandMastery>;
  weakStrandIds: string[];
  masteredStrandIds: string[];
  pendingRevisionCount: number;
  lastActiveDate: string;
  streakDays: number;
}

const LOCAL_INTELLIGENCE_PREFIX = 'jifuno_intelligence_profile_';

export class LearnerIntelligenceService {
  /**
   * Computes or retrieves the evolving intelligence profile for a learner.
   */
  public async getLearnerProfile(
    learnerId: string,
    gradeId = 'grade-4'
  ): Promise<LearnerIntelligenceProfile> {
    // 1. Check local cache first for instant render
    const cached = this.readLocalProfile(learnerId);
    if (cached && cached.gradeId === gradeId) {
      // Async refresh in background
      this.refreshProfileInBackground(learnerId, gradeId);
      return cached;
    }

    // 2. Compute freshly from curriculum & database
    return await this.computeLearnerProfile(learnerId, gradeId);
  }

  /**
   * Evaluates learning performance trends and mastery across curriculum subjects.
   */
  public async computeLearnerProfile(
    learnerId: string,
    gradeId = 'grade-4'
  ): Promise<LearnerIntelligenceProfile> {
    const grade = getCurriculumGrade(gradeId) || getCurriculumGrade('grade-4')!;
    const subjects = grade.subjects || [];

    let dbMasteries: StrandMastery[] = [];
    let dbProgress: any[] = [];
    let pendingRevisions = 0;

    // Fetch live database records if configured
    if (isSupabaseConfigured() && learnerId && !learnerId.startsWith('guest-')) {
      try {
        const [mRes, pRes, rRes] = await Promise.all([
          supabase
            .from('skill_mastery')
            .select('*')
            .eq('learner_id', learnerId),
          supabase
            .from('lesson_progress')
            .select('*')
            .eq('learner_id', learnerId)
            .eq('grade_id', gradeId),
          supabase
            .from('review_queue')
            .select('id', { count: 'exact', head: true })
            .eq('learner_id', learnerId)
            .eq('status', 'PENDING')
            .lte('next_review_at', new Date().toISOString())
        ]);

        if (mRes.data) {
          dbMasteries = mRes.data.map(row => ({
            id: row.id,
            strandId: row.skill_id,
            strandTitle: row.skill_title,
            learningAreaId: row.learning_area_id,
            learningAreaName: row.skill_title || 'Learning Area',
            masteryPercentage: row.mastery_percentage,
            totalAttempts: row.total_attempts,
            correctAttempts: row.correct_attempts,
            status: row.status as any,
            lastPracticedAt: row.last_practiced_at,
            lastPracticedDate: row.last_practiced_at || new Date().toISOString()
          }));
        }
        if (pRes.data) dbProgress = pRes.data;
        if (rRes.count !== null && rRes.count !== undefined) pendingRevisions = rRes.count;
      } catch (err) {
        console.warn('[LearnerIntelligence] DB fetch warning:', err);
      }
    }

    // Index DB masteries by strandId
    const masteryMap: Record<string, StrandMastery> = {};
    for (const m of dbMasteries) {
      masteryMap[m.strandId] = m;
    }

    // Merge with any local storage strand masteries
    const localMasteriesRaw = typeof localStorage !== 'undefined' ? localStorage.getItem(`jifuno_masteries_${learnerId}`) : null;
    if (localMasteriesRaw) {
      try {
        const parsed = JSON.parse(localMasteriesRaw);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (!masteryMap[item.strandId] || item.totalAttempts > (masteryMap[item.strandId]?.totalAttempts || 0)) {
              masteryMap[item.strandId] = item;
            }
          }
        }
      } catch {}
    }

    const completedLessonSet = new Set(
      dbProgress.filter(p => p.completed).map(p => p.lesson_id)
    );

    // Track aggregate educational signals
    let totalAttemptsAll = 0;
    let totalCorrectAll = 0;
    let totalUniqueCorrect = 0;
    let totalHintsAll = 0;
    const weakStrands: string[] = [];
    const masteredStrands: string[] = [];
    const subjectSummaries: Record<string, SubjectMasterySummary> = {};

    for (const subject of subjects) {
      let subjAttempts = 0;
      let subjCorrect = 0;
      let subjMasteredCount = 0;
      const strandList = subject.strands || [];

      for (const strand of strandList) {
        const mastery = masteryMap[strand.id];
        if (mastery) {
          subjAttempts += mastery.totalAttempts || 0;
          subjCorrect += mastery.correctAttempts || 0;
          totalAttemptsAll += mastery.totalAttempts || 0;
          totalCorrectAll += mastery.correctAttempts || 0;
          totalUniqueCorrect += (mastery.uniqueQuestionsCorrect || mastery.correctAttempts || 0);
          totalHintsAll += (mastery.hintUsageCount || 0);

          if (mastery.masteryPercentage >= 80) {
            subjMasteredCount++;
            masteredStrands.push(strand.id);
          } else if (mastery.totalAttempts >= 2 && mastery.masteryPercentage < 65) {
            weakStrands.push(strand.id);
          }
        }
      }

      const subjAccuracy = subjAttempts > 0
        ? Math.round((subjCorrect / subjAttempts) * 100)
        : 0;

      let subjStatus: SubjectMasterySummary['status'] = 'DEVELOPING';
      if (subjAccuracy >= 85 && subjMasteredCount >= Math.ceil(strandList.length * 0.7)) {
        subjStatus = 'EXCEEDING';
      } else if (subjAccuracy >= 70) {
        subjStatus = 'PROFICIENT';
      } else if (subjAttempts > 0 && subjAccuracy < 55) {
        subjStatus = 'NEEDS_PRACTICE';
      }

      subjectSummaries[subject.id] = {
        subjectId: subject.id,
        subjectTitle: subject.title,
        accuracyPct: subjAccuracy,
        totalAttempts: subjAttempts,
        completedLessonsCount: completedLessonSet.size,
        masteredStrandsCount: subjMasteredCount,
        totalStrandsCount: strandList.length,
        status: subjStatus
      };
    }

    const overallAccuracy = totalAttemptsAll > 0
      ? Math.round((totalCorrectAll / totalAttemptsAll) * 100)
      : 0;

    const hintRate = totalAttemptsAll > 0
      ? Number((totalHintsAll / totalAttemptsAll).toFixed(2))
      : 0;

    // Determine performance trend without confusing time spent with learning
    let trend: LearnerIntelligenceProfile['performanceTrend'] = 'STABLE';
    if (totalAttemptsAll >= 6) {
      if (overallAccuracy >= 75 && hintRate <= 0.25) {
        trend = 'IMPROVING';
      } else if (overallAccuracy < 55 || hintRate > 0.50) {
        trend = 'NEEDS_SUPPORT';
      }
    }

    // Read voluntary activity preferences
    const voluntaryPrefs: Record<string, number> = {};
    try {
      const rawPrefs = typeof localStorage !== 'undefined' ? localStorage.getItem(`jifuno_voluntary_prefs_${learnerId}`) : null;
      if (rawPrefs) Object.assign(voluntaryPrefs, JSON.parse(rawPrefs));
    } catch {}

    const profile: LearnerIntelligenceProfile = {
      learnerId,
      gradeId,
      overallMasteryPercentage: overallAccuracy,
      totalQuestionsAttempted: totalAttemptsAll,
      uniqueQuestionsCorrect: totalUniqueCorrect,
      totalHintsUsed: totalHintsAll,
      hintRelianceRate: hintRate,
      performanceTrend: trend,
      voluntarySubjectPreferences: voluntaryPrefs,
      subjectSummaries,
      strandMasteries: masteryMap,
      weakStrandIds: weakStrands,
      masteredStrandIds: masteredStrands,
      pendingRevisionCount: pendingRevisions,
      lastActiveDate: new Date().toISOString(),
      streakDays: 1
    };

    this.saveLocalProfile(learnerId, profile);
    return profile;
  }

  /**
   * Records voluntary choice of subject or activity to feed personalization.
   */
  public recordVoluntaryPreference(learnerId: string, subjectId: string): void {
    try {
      const key = `jifuno_voluntary_prefs_${learnerId}`;
      const raw = localStorage.getItem(key);
      const map: Record<string, number> = raw ? JSON.parse(raw) : {};
      map[subjectId] = (map[subjectId] || 0) + 1;
      if (typeof localStorage !== 'undefined') { localStorage.setItem(key, JSON.stringify(map)); }
    } catch {}
  }

  private readLocalProfile(learnerId: string): LearnerIntelligenceProfile | null {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(`${LOCAL_INTELLIGENCE_PREFIX}${learnerId}`) : null;
      if (raw) return JSON.parse(raw);
    } catch {}
    return null;
  }

  private saveLocalProfile(learnerId: string, profile: LearnerIntelligenceProfile): void {
    try {
      if (typeof localStorage !== 'undefined') { localStorage.setItem(`${LOCAL_INTELLIGENCE_PREFIX}${learnerId}`, JSON.stringify(profile)); }
    } catch {}
  }

  private refreshProfileInBackground(learnerId: string, gradeId: string): void {
    setTimeout(() => {
      this.computeLearnerProfile(learnerId, gradeId).catch(() => {});
    }, 100);
  }
}

export const learnerIntelligenceService = new LearnerIntelligenceService();
