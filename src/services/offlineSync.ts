/**
 * Jifuno Offline Caching & Progress Synchronization Service
 *
 * Capabilities:
 * - Uses IndexedDB for lesson & question storage with size cap (30 lessons) and LRU eviction.
 * - In-memory and localStorage fallback for legacy/test environments.
 * - Precaching next lessons for learner's grade via Service Worker.
 * - Queueing and auto-sync of offline attempts and problem reports upon reconnection.
 */

import { Question, Lesson } from '../types/cbe.js';
import { errorTracker } from '../utils/errorTracking.js';

export interface QueuedAttempt {
  id: string;
  questionId: string;
  selectedAnswer: unknown;
  sessionId: string;
  attemptNonce: string;
  timeMs: number;
  timestamp: string;
  syncStatus?: 'pending' | 'synced' | 'rejected';
  retryCount?: number;
  nextRetryAt?: string;
}

/**
 * Strips all answer keys, pre-submission explanations, and internal metadata
 * before persisting questions to IndexedDB / localStorage for offline practice.
 */
export function sanitizeQuestionForOfflineCache(q: Question): Question {
  const raw: any = { ...q };
  delete raw.correctOptionId;
  delete raw.correct_option_id;
  delete raw.correctBoolean;
  delete raw.correct_boolean;
  delete raw.fillBlankAnswers;
  delete raw.fill_blank_answers;
  delete raw.matchingPairs;
  delete raw.matching_pairs;
  delete raw.correctOrderIds;
  delete raw.correct_order_ids;
  delete raw.numericAnswer;
  delete raw.numeric_answer;
  delete raw.explanation;
  delete raw.swahiliExplanation;
  delete raw.swahili_explanation;
  delete raw.answer;
  delete raw.correctAnswer;
  if (Array.isArray(raw.options)) {
    raw.options = raw.options.map((o: any, idx: number) => ({
      id: typeof o === 'string' ? `opt-${idx + 1}` : o?.id || `opt-${idx + 1}`,
      text: typeof o === 'string' ? o : o?.text || o?.label || ''
    }));
  }
  if (raw.metadata && typeof raw.metadata === 'object') {
    const { numericAnswer: _na, batch: _b, ...safeMeta } = raw.metadata;
    raw.metadata = safeMeta;
  }
  return raw as Question;
}

export interface QueuedReport {
  id: string;
  questionId: string;
  learnerId: string;
  note: string;
  timestamp: string;
  retryCount?: number;
  nextRetryAt?: string;
}

export interface CachedLessonData {
  lesson: Lesson;
  questions: Question[];
  cachedAt: string;
}

const ATTEMPTS_QUEUE_KEY = 'jifuno_offline_attempts_queue_v2';
const LEGACY_ATTEMPTS_QUEUE_KEY = 'jifuno_offline_attempts_queue';
const REPORTS_QUEUE_KEY = 'jifuno_offline_reports_queue';
const CACHED_LESSONS_PREFIX = 'jifuno_lesson_cache_';
const MAX_CACHED_LESSONS = 30; // Maximum offline lesson storage cap
const DB_NAME = 'jifuno_offline_db';
const DB_VERSION = 2; // Phase 17: v2 purges legacy v1 answer-key-bearing cached_lessons
const STORE_NAME = 'cached_lessons';

class OfflineSyncService {
  private onlineStatus: boolean =
    typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean'
      ? navigator.onLine
      : true;
  private syncListeners: ((isOnline: boolean) => void)[] = [];
  private isSyncing = false;
  private memoryCache = new Map<string, CachedLessonData>();
  private dbPromise: Promise<IDBDatabase | null> | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.onlineStatus = true;
        this.notifyListeners(true);
        this.syncPendingData();
      });

      window.addEventListener('offline', () => {
        this.onlineStatus = false;
        this.notifyListeners(false);
      });

      this.purgeLegacyAnswerBearingLocalStorage();
      this.initIndexedDb();
    }
  }

  /**
   * Removes legacy localStorage lesson caches containing answer keys and
   * legacy self-graded attempt queues without touching account/progress keys.
   */
  public purgeLegacyAnswerBearingLocalStorage(): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.removeItem(LEGACY_ATTEMPTS_QUEUE_KEY);
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(CACHED_LESSONS_PREFIX)) {
          const val = localStorage.getItem(k) || '';
          if (
            val.includes('"correctOptionId"') ||
            val.includes('"correctBoolean"') ||
            val.includes('"fillBlankAnswers"') ||
            val.includes('"matchingPairs"') ||
            val.includes('"correctOrderIds"')
          ) {
            keysToRemove.push(k);
          }
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch (_) {}
  }

  private initIndexedDb(): Promise<IDBDatabase | null> {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (event) => {
          const db = req.result;
          // Phase 17: On upgrade from v1 -> v2, recreate cached_lessons to purge old answer-bearing records
          if (event.oldVersion > 0 && event.oldVersion < 2 && db.objectStoreNames.contains(STORE_NAME)) {
            db.deleteObjectStore(STORE_NAME);
          }
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            const store = db.createObjectStore(STORE_NAME, { keyPath: 'lessonId' });
            store.createIndex('cachedAt', 'cachedAt', { unique: false });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => {
          console.warn('[OfflineSync] IndexedDB open error, falling back to storage:', req.error);
          resolve(null);
        };
      } catch (err) {
        console.warn('[OfflineSync] IndexedDB initialization failed:', err);
        resolve(null);
      }
    });

    return this.dbPromise;
  }

  public isOnline(): boolean {
    return this.onlineStatus;
  }

  public onStatusChange(callback: (isOnline: boolean) => void): () => void {
    this.syncListeners.push(callback);
    return () => {
      this.syncListeners = this.syncListeners.filter((l) => l !== callback);
    };
  }

  private notifyListeners(isOnline: boolean) {
    for (const listener of this.syncListeners) {
      try {
        listener(isOnline);
      } catch (err) {
        console.warn('[OfflineSync] Listener notification error:', err);
      }
    }
  }

  // --- 1. Lesson & Question Caching with IndexedDB & LRU Eviction ---

  public cacheLesson(lessonId: string, data: { lesson: Lesson; questions: Question[] }): void {
    const cachePayload: CachedLessonData = {
      lesson: data.lesson,
      questions: (data.questions || []).map(sanitizeQuestionForOfflineCache),
      cachedAt: new Date().toISOString()
    };

    // 1. In-memory & localStorage immediate sync availability
    this.memoryCache.set(lessonId, cachePayload);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(`${CACHED_LESSONS_PREFIX}${lessonId}`, JSON.stringify(cachePayload));
      }
    } catch (_) {}

    // 2. Persist to IndexedDB with LRU size cap eviction
    this.persistToIndexedDb(lessonId, cachePayload).catch((err) =>
      console.warn('[OfflineSync] IndexedDB persistence warning:', err)
    );
  }

  private async persistToIndexedDb(lessonId: string, payload: CachedLessonData): Promise<void> {
    const db = await this.initIndexedDb();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);

        // Put current lesson
        store.put({ lessonId, ...payload });

        // Enforce size cap & LRU eviction
        const countReq = store.count();
        countReq.onsuccess = () => {
          if (countReq.result > MAX_CACHED_LESSONS) {
            const index = store.index('cachedAt');
            const openCursorReq = index.openCursor();
            let toDelete = countReq.result - MAX_CACHED_LESSONS;

            openCursorReq.onsuccess = () => {
              const cursor = openCursorReq.result;
              if (cursor && toDelete > 0) {
                store.delete(cursor.primaryKey);
                toDelete--;
                cursor.continue();
              }
            };
          }
        };

        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  public getCachedLesson(lessonId: string): CachedLessonData | null {
    // 1. Check memory cache
    const inMem = this.memoryCache.get(lessonId);
    if (inMem) return inMem;

    // 2. Check localStorage fallback
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(`${CACHED_LESSONS_PREFIX}${lessonId}`);
        if (raw) {
          const parsed = JSON.parse(raw) as CachedLessonData;
          this.memoryCache.set(lessonId, parsed);
          return parsed;
        }
      }
    } catch (_) {}

    return null;
  }

  public async getCachedLessonAsync(lessonId: string): Promise<CachedLessonData | null> {
    const syncResult = this.getCachedLesson(lessonId);
    if (syncResult) return syncResult;

    const db = await this.initIndexedDb();
    if (!db) return null;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(lessonId);
        req.onsuccess = () => {
          if (req.result) {
            const { lessonId: _, ...data } = req.result;
            this.memoryCache.set(lessonId, data);
            resolve(data as CachedLessonData);
          } else {
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  // --- 2. Precache Next Lessons for Learner's Grade via Service Worker ---

  public precacheGradeLessonsInServiceWorker(gradeId: string, lessonUrls: string[]): void {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'PRECACHE_GRADE_LESSONS',
        gradeId,
        urls: lessonUrls
      });
    }
  }

  // --- 3. Offline Attempt Queueing (with deterministic deduplication) ---

  public queueAttempt(
    attempt: Omit<QueuedAttempt, 'id' | 'timestamp'> & { id?: string; timestamp?: string }
  ): QueuedAttempt {
    const queued: QueuedAttempt[] = this.getQueuedAttempts();
    const entryId =
      attempt.id || `offline-att-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    const existingIdx = queued.findIndex(item => item.id === entryId);
    const newEntry: QueuedAttempt = {
      ...attempt,
      id: entryId,
      timestamp: attempt.timestamp || new Date().toISOString(),
      retryCount: 0
    };

    try {
      if (existingIdx >= 0) {
        queued[existingIdx] = { ...queued[existingIdx], ...newEntry };
      } else {
        queued.push(newEntry);
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(ATTEMPTS_QUEUE_KEY, JSON.stringify(queued));
      }
      errorTracker.addBreadcrumb({
        category: 'offline',
        message: `Queued attempt for question ${attempt.questionId}`
      });
    } catch (err) {
      console.warn('[OfflineSync] Error queueing attempt:', err);
    }
    return newEntry;
  }

  public getQueuedAttempts(): QueuedAttempt[] {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(ATTEMPTS_QUEUE_KEY);
        return raw ? JSON.parse(raw) : [];
      }
    } catch (_) {}
    return [];
  }

  // --- 4. Offline Problem Report Queueing ---

  public queueReport(
    report: Omit<QueuedReport, 'id' | 'timestamp'> & { id?: string; timestamp?: string }
  ): QueuedReport {
    const queued: QueuedReport[] = this.getQueuedReports();
    const entryId =
      report.id || `offline-rep-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    const existingIdx = queued.findIndex(item => item.id === entryId);
    const newEntry: QueuedReport = {
      ...report,
      id: entryId,
      timestamp: report.timestamp || new Date().toISOString(),
      retryCount: 0
    };

    try {
      if (existingIdx >= 0) {
        queued[existingIdx] = { ...queued[existingIdx], ...newEntry };
      } else {
        queued.push(newEntry);
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(REPORTS_QUEUE_KEY, JSON.stringify(queued));
      }
      errorTracker.addBreadcrumb({
        category: 'offline',
        message: `Queued report for question ${report.questionId}`
      });
    } catch (err) {
      console.warn('[OfflineSync] Error queueing report:', err);
    }
    return newEntry;
  }

  public getQueuedReports(): QueuedReport[] {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(REPORTS_QUEUE_KEY);
        return raw ? JSON.parse(raw) : [];
      }
    } catch (_) {}
    return [];
  }

  // --- 5. Auto-Sync Pending Queues with Exponential Backoff & Deduplication ---

  public async syncPendingData(options?: {
    transport?: (endpoint: string, payload: Record<string, any>) => Promise<boolean>;
    forceRetry?: boolean;
  }): Promise<{
    syncedAttempts: number;
    syncedReports: number;
    remainingAttempts: number;
    remainingReports: number;
  }> {
    if (!this.onlineStatus || this.isSyncing) {
      return {
        syncedAttempts: 0,
        syncedReports: 0,
        remainingAttempts: this.getQueuedAttempts().length,
        remainingReports: this.getQueuedReports().length
      };
    }

    this.isSyncing = true;
    let syncedAttempts = 0;
    let syncedReports = 0;
    const remainingAttempts: QueuedAttempt[] = [];
    const remainingReports: QueuedReport[] = [];

    const sendPayload = async (
      endpoint: string,
      payload: Record<string, any>
    ): Promise<boolean> => {
      if (options?.transport) {
        return options.transport(endpoint, payload);
      }
      if (typeof window !== 'undefined' && typeof fetch === 'function') {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        try {
          const { getSession } = await import('./supabaseClient.js');
          const session = await getSession();
          if (session?.access_token) {
            headers['Authorization'] = `Bearer ${session.access_token}`;
          }
        } catch {
          // Proceed without auth header if Supabase session lookup fails
        }
        const resp = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload)
        });
        return resp.ok;
      }
      return true;
    };

    try {
      const attempts = this.getQueuedAttempts();
      const reports = this.getQueuedReports();

      if (attempts.length === 0 && reports.length === 0) {
        this.isSyncing = false;
        return {
          syncedAttempts: 0,
          syncedReports: 0,
          remainingAttempts: 0,
          remainingReports: 0
        };
      }

      const nowMs = Date.now();
      const seenAttemptIds = new Set<string>();

      for (const att of attempts) {
        if (seenAttemptIds.has(att.id)) continue;
        seenAttemptIds.add(att.id);

        if (
          !options?.forceRetry &&
          att.nextRetryAt &&
          new Date(att.nextRetryAt).getTime() > nowMs
        ) {
          remainingAttempts.push(att);
          continue;
        }

        try {
          if (att.selectedAnswer === undefined || !att.sessionId || !att.attemptNonce) {
            // Drop malformed/legacy entries lacking raw response or replay identifiers
            continue;
          }
          const ok = await sendPayload('/api/check-answer', {
            questionId: att.questionId,
            selectedAnswer: att.selectedAnswer,
            sessionId: att.sessionId,
            attemptNonce: att.attemptNonce,
            timeMs: att.timeMs
          });
          if (ok) {
            syncedAttempts += 1;
          } else {
            const retryCount = (att.retryCount || 0) + 1;
            const backoffMs = Math.min(300_000, Math.pow(2, retryCount) * 1000);
            remainingAttempts.push({
              ...att,
              retryCount,
              nextRetryAt: new Date(nowMs + backoffMs).toISOString()
            });
          }
        } catch {
          const retryCount = (att.retryCount || 0) + 1;
          const backoffMs = Math.min(300_000, Math.pow(2, retryCount) * 1000);
          remainingAttempts.push({
            ...att,
            retryCount,
            nextRetryAt: new Date(nowMs + backoffMs).toISOString()
          });
        }
      }

      const seenReportIds = new Set<string>();
      for (const rep of reports) {
        if (seenReportIds.has(rep.id)) continue;
        seenReportIds.add(rep.id);

        if (
          !options?.forceRetry &&
          rep.nextRetryAt &&
          new Date(rep.nextRetryAt).getTime() > nowMs
        ) {
          remainingReports.push(rep);
          continue;
        }

        try {
          const ok = await sendPayload('/api/reports', {
            id: rep.id,
            questionId: rep.questionId,
            learnerId: rep.learnerId,
            note: rep.note
          });
          if (ok) {
            syncedReports += 1;
          } else {
            const retryCount = (rep.retryCount || 0) + 1;
            const backoffMs = Math.min(300_000, Math.pow(2, retryCount) * 1000);
            remainingReports.push({
              ...rep,
              retryCount,
              nextRetryAt: new Date(nowMs + backoffMs).toISOString()
            });
          }
        } catch {
          const retryCount = (rep.retryCount || 0) + 1;
          const backoffMs = Math.min(300_000, Math.pow(2, retryCount) * 1000);
          remainingReports.push({
            ...rep,
            retryCount,
            nextRetryAt: new Date(nowMs + backoffMs).toISOString()
          });
        }
      }

      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(ATTEMPTS_QUEUE_KEY, JSON.stringify(remainingAttempts));
        localStorage.setItem(REPORTS_QUEUE_KEY, JSON.stringify(remainingReports));
      }
    } catch (err) {
      console.warn('[OfflineSync] Auto-sync encountered an error:', err);
    } finally {
      this.isSyncing = false;
    }

    return {
      syncedAttempts,
      syncedReports,
      remainingAttempts: remainingAttempts.length,
      remainingReports: remainingReports.length
    };
  }
}

export const offlineSyncService = new OfflineSyncService();

/**
 * Precaches current unit lessons + optional offline audio files cleanly (Prompt 23).
 */
export async function precacheUnitLessonsAndAudio(
  unitLessons: Array<{ lesson: Lesson; questions: Question[]; audioUrls?: string[] }>
): Promise<{ cachedLessons: number; cachedAudio: number }> {
  let cachedLessons = 0;
  let cachedAudio = 0;
  const audioSet = new Set<string>();

  for (const item of unitLessons) {
    offlineSyncService.cacheLesson(item.lesson.id, {
      lesson: item.lesson,
      questions: item.questions
    });
    cachedLessons += 1;
    (item.audioUrls || []).forEach(u => audioSet.add(u));
  }

  if (typeof caches !== 'undefined' && audioSet.size > 0) {
    try {
      const cache = await caches.open('jifuno-unit-audio-v1');
      for (const url of audioSet) {
        try {
          await cache.add(url);
          cachedAudio += 1;
        } catch {
          // ignore offline/unavailable asset
        }
      }
    } catch {
      // Cache API unavailable in Node/restricted browsers
    }
  }

  return { cachedLessons, cachedAudio };
}
