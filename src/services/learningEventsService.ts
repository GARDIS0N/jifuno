/**
 * Jifuno Privacy-First Learning Events Pipeline
 *
 * Requirements:
 * - Validate educational events strictly.
 * - Enforce idempotency via client-generated UUIDs.
 * - Zero collection of device sensors, location, microphone, or private messages.
 * - Offline-first queue with automatic retry upon network reconnection.
 * - Learner ownership and RLS adherence.
 */

import { supabase, isSupabaseConfigured } from './supabaseClient.js';

export type EducationalEventType =
  | 'QUESTION_ANSWERED'
  | 'HINT_REQUESTED'
  | 'LESSON_COMPLETED'
  | 'RECOMMENDATION_IMPRESSED'
  | 'RECOMMENDATION_CLICKED'
  | 'VOLUNTARY_PRACTICE_CHOSEN'
  | 'DIFFICULTY_ADJUSTED'
  | 'PREREQUISITE_SCAFFOLD_SHOWN';

export interface LearningEventPayload {
  isCorrect?: boolean;
  timeMs?: number;
  difficulty?: number;
  fromDifficulty?: number;
  toDifficulty?: number;
  direction?: 'UP' | 'DOWN';
  category?: string;
  recommendationId?: string;
  reason?: string;
  hintLevel?: number;
  targetStrandId?: string;
  prerequisiteStrandId?: string;
  scorePercentage?: number;
  starsEarned?: number;
  [key: string]: any;
}

export interface LearningEventRecord {
  id: string; // UUID idempotency key
  learner_id: string;
  event_type: EducationalEventType;
  grade_id: string;
  subject_id?: string;
  strand_id?: string;
  sub_strand_id?: string;
  quest_id?: string;
  question_id?: string;
  payload: LearningEventPayload;
  client_timestamp: string;
}

const OFFLINE_EVENTS_STORAGE_KEY = 'jifuno_learning_events_queue';
const MAX_LOCAL_EVENTS = 300;

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

class LearningEventsService {
  private inMemoryQueue: LearningEventRecord[] = [];
  private isFlushing = false;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.flushQueue();
      });
      // Load any persisted offline events
      this.loadPersistedEvents();
    }
  }

  private loadPersistedEvents(): void {
    try {
      const raw = localStorage.getItem(OFFLINE_EVENTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.inMemoryQueue = parsed;
        }
      }
    } catch {
      this.inMemoryQueue = [];
    }
  }

  private persistEvents(): void {
    try {
      localStorage.setItem(
        OFFLINE_EVENTS_STORAGE_KEY,
        JSON.stringify(this.inMemoryQueue.slice(-MAX_LOCAL_EVENTS))
      );
    } catch {
      // LocalStorage quotas handled gracefully
    }
  }

  /**
   * Dispatches an educational event with server validation and deduplication.
   */
  public async trackLearningEvent(params: {
    learnerId: string;
    eventType: EducationalEventType;
    gradeId?: string;
    subjectId?: string;
    strandId?: string;
    subStrandId?: string;
    questId?: string;
    questionId?: string;
    payload?: LearningEventPayload;
  }): Promise<LearningEventRecord> {
    const eventRecord: LearningEventRecord = {
      id: generateUUID(),
      learner_id: params.learnerId || 'guest-learner',
      event_type: params.eventType,
      grade_id: params.gradeId || 'grade-4',
      subject_id: params.subjectId,
      strand_id: params.strandId,
      sub_strand_id: params.subStrandId,
      quest_id: params.questId,
      question_id: params.questionId,
      payload: params.payload || {},
      client_timestamp: new Date().toISOString()
    };

    // Append to queue & persist
    this.inMemoryQueue.push(eventRecord);
    this.persistEvents();

    // Trigger non-blocking async flush
    this.flushQueue().catch(() => {});

    return eventRecord;
  }

  /**
   * Flushes queued events to Supabase with idempotency.
   */
  public async flushQueue(): Promise<number> {
    if (this.isFlushing || this.inMemoryQueue.length === 0) return 0;
    if (!isSupabaseConfigured()) return 0;

    this.isFlushing = true;
    const batch = [...this.inMemoryQueue];

    try {
      const { error } = await supabase
        .from('learning_events')
        .upsert(batch, { onConflict: 'id' });

      if (!error) {
        // Successfully synced batch
        const batchIds = new Set(batch.map(e => e.id));
        this.inMemoryQueue = this.inMemoryQueue.filter(e => !batchIds.has(e.id));
        this.persistEvents();
        this.isFlushing = false;
        return batch.length;
      } else {
        console.warn('[LearningEvents] Sync notice:', error.message);
      }
    } catch (err) {
      console.warn('[LearningEvents] Network sync exception:', err);
    } finally {
      this.isFlushing = false;
    }

    return 0;
  }

  /**
   * Inspects recently recorded local events for deterministic local intelligence.
   */
  public getRecentEvents(learnerId?: string, limit = 50): LearningEventRecord[] {
    const events = learnerId
      ? this.inMemoryQueue.filter(e => e.learner_id === learnerId)
      : this.inMemoryQueue;
    return events.slice(-limit);
  }

  /**
   * Purges local queue on privacy data deletion.
   */
  public clearLocalQueue(learnerId?: string): void {
    if (learnerId) {
      this.inMemoryQueue = this.inMemoryQueue.filter(e => e.learner_id !== learnerId);
    } else {
      this.inMemoryQueue = [];
    }
    this.persistEvents();
  }
}

export const learningEventsService = new LearningEventsService();
