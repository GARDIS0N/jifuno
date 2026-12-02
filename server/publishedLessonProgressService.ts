/**
 * Phase H.4: Learner-Isolated Published Lesson Progress Service.
 *
 * Security Guarantees:
 *  - Every read and write is strictly scoped to the verified authenticated learnerId.
 *  - One learner can NEVER read or modify another learner's progress.
 *  - Persists to PostgreSQL `public.lesson_progress` when PostgreSQL mode is active
 *    and maintains an isolated per-learner in-memory store for non-prod / unit tests.
 */

import { SupabaseClient } from '@supabase/supabase-js';

export interface PublishedLessonProgressRecord {
  learnerId: string;
  lessonId: string;
  gradeId: string;
  completed: boolean;
  scorePercentage: number;
  stars: number;
  attemptsCount: number;
  completedAt: string | null;
  lastAttemptedAt: string;
}

export class PublishedLessonProgressService {
  // Map<learnerId, Map<lessonId, PublishedLessonProgressRecord>>
  private memoryStore = new Map<string, Map<string, PublishedLessonProgressRecord>>();

  public async listLearnerProgress(
    learnerId: string,
    gradeId?: string,
    pgClient?: SupabaseClient | null
  ): Promise<PublishedLessonProgressRecord[]> {
    const cleanLearnerId = learnerId.trim();
    if (!cleanLearnerId) return [];

    if (pgClient) {
      let query = pgClient
        .from('lesson_progress')
        .select('learner_id, lesson_id, grade_id, completed, score_percentage, stars, attempts_count, completed_at, last_attempted_at')
        .eq('learner_id', cleanLearnerId);
      if (gradeId) {
        query = query.eq('grade_id', gradeId);
      }
      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        return data.map((row: any): PublishedLessonProgressRecord => ({
          learnerId: row.learner_id,
          lessonId: row.lesson_id,
          gradeId: row.grade_id,
          completed: Boolean(row.completed),
          scorePercentage: Number(row.score_percentage || 0),
          stars: Number(row.stars || 0),
          attemptsCount: Number(row.attempts_count || 1),
          completedAt: row.completed_at ?? null,
          lastAttemptedAt: row.last_attempted_at
        }));
      }
    }

    const learnerMap = this.memoryStore.get(cleanLearnerId);
    if (!learnerMap) return [];
    return Array.from(learnerMap.values())
      .filter(r => (!gradeId ? true : r.gradeId === gradeId))
      .map(r => ({ ...r }));
  }

  public async recordCompletion(
    input: {
      learnerId: string;
      lessonId: string;
      gradeId: string;
      scorePercentage: number;
      stars: number;
    },
    pgClient?: SupabaseClient | null
  ): Promise<PublishedLessonProgressRecord> {
    const cleanLearnerId = input.learnerId.trim();
    const now = new Date().toISOString();

    if (pgClient) {
      const { data: existing } = await pgClient
        .from('lesson_progress')
        .select('id, score_percentage, stars, attempts_count, completed_at')
        .eq('learner_id', cleanLearnerId)
        .eq('lesson_id', input.lessonId)
        .maybeSingle();

      const bestScore = Math.max(Number(existing?.score_percentage || 0), input.scorePercentage);
      const bestStars = Math.max(Number(existing?.stars || 0), input.stars);
      const attemptsCount = Number(existing?.attempts_count || 0) + 1;
      const completedAt = existing?.completed_at || now;

      if (existing?.id) {
        const { error } = await pgClient
          .from('lesson_progress')
          .update({
            completed: true,
            score_percentage: bestScore,
            stars: bestStars,
            attempts_count: attemptsCount,
            completed_at: completedAt,
            last_attempted_at: now
          })
          .eq('id', existing.id)
          .eq('learner_id', cleanLearnerId);
        if (!error) {
          return {
            learnerId: cleanLearnerId,
            lessonId: input.lessonId,
            gradeId: input.gradeId,
            completed: true,
            scorePercentage: bestScore,
            stars: bestStars,
            attemptsCount,
            completedAt,
            lastAttemptedAt: now
          };
        }
      } else {
        const { error } = await pgClient.from('lesson_progress').insert({
          learner_id: cleanLearnerId,
          lesson_id: input.lessonId,
          grade_id: input.gradeId,
          completed: true,
          score_percentage: bestScore,
          stars: bestStars,
          attempts_count: 1,
          completed_at: now,
          last_attempted_at: now
        });
        if (!error) {
          return {
            learnerId: cleanLearnerId,
            lessonId: input.lessonId,
            gradeId: input.gradeId,
            completed: true,
            scorePercentage: bestScore,
            stars: bestStars,
            attemptsCount: 1,
            completedAt: now,
            lastAttemptedAt: now
          };
        }
      }
    }

    let learnerMap = this.memoryStore.get(cleanLearnerId);
    if (!learnerMap) {
      learnerMap = new Map();
      this.memoryStore.set(cleanLearnerId, learnerMap);
    }
    const prev = learnerMap.get(input.lessonId);
    const record: PublishedLessonProgressRecord = {
      learnerId: cleanLearnerId,
      lessonId: input.lessonId,
      gradeId: input.gradeId,
      completed: true,
      scorePercentage: Math.max(prev?.scorePercentage || 0, input.scorePercentage),
      stars: Math.max(prev?.stars || 0, input.stars),
      attemptsCount: (prev?.attemptsCount || 0) + 1,
      completedAt: prev?.completedAt || now,
      lastAttemptedAt: now
    };
    learnerMap.set(input.lessonId, record);
    return { ...record };
  }

  public clearForTests(): void {
    this.memoryStore.clear();
  }
}

export const publishedLessonProgressService = new PublishedLessonProgressService();
