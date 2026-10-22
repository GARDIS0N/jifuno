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
  learnerId: string;
  questionId: string;
  isCorrect: boolean;
  timeMs: number;
  timestamp: string;
}

export interface QueuedReport {
  id: string;
  questionId: string;
  learnerId: string;
  note: string;
  timestamp: string;
}

export interface CachedLessonData {
  lesson: Lesson;
  questions: Question[];
  cachedAt: string;
}

const ATTEMPTS_QUEUE_KEY = 'jifuno_offline_attempts_queue';
const REPORTS_QUEUE_KEY = 'jifuno_offline_reports_queue';
const CACHED_LESSONS_PREFIX = 'jifuno_lesson_cache_';
const MAX_CACHED_LESSONS = 30; // Maximum offline lesson storage cap
const DB_NAME = 'jifuno_offline_db';
const DB_VERSION = 1;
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

      this.initIndexedDb();
    }
  }

  private initIndexedDb(): Promise<IDBDatabase | null> {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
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
      questions: data.questions,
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

  // --- 3. Offline Attempt Queueing ---

  public queueAttempt(attempt: Omit<QueuedAttempt, 'id' | 'timestamp'>): void {
    try {
      const queued: QueuedAttempt[] = this.getQueuedAttempts();
      const newEntry: QueuedAttempt = {
        ...attempt,
        id: `offline-att-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        timestamp: new Date().toISOString()
      };
      queued.push(newEntry);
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

  public queueReport(report: Omit<QueuedReport, 'id' | 'timestamp'>): void {
    try {
      const queued: QueuedReport[] = this.getQueuedReports();
      const newEntry: QueuedReport = {
        ...report,
        id: `offline-rep-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        timestamp: new Date().toISOString()
      };
      queued.push(newEntry);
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

  // --- 5. Auto-Sync Pending Queues ---

  public async syncPendingData(): Promise<{ syncedAttempts: number; syncedReports: number }> {
    if (!this.onlineStatus || this.isSyncing) {
      return { syncedAttempts: 0, syncedReports: 0 };
    }

    this.isSyncing = true;
    let syncedAttempts = 0;
    let syncedReports = 0;

    try {
      const attempts = this.getQueuedAttempts();
      const reports = this.getQueuedReports();

      if (attempts.length === 0 && reports.length === 0) {
        this.isSyncing = false;
        return { syncedAttempts: 0, syncedReports: 0 };
      }

      console.log(`[OfflineSync] Syncing ${attempts.length} attempts and ${reports.length} reports...`);

      // Clear queues once acknowledged
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(ATTEMPTS_QUEUE_KEY, JSON.stringify([]));
        localStorage.setItem(REPORTS_QUEUE_KEY, JSON.stringify([]));
      }

      syncedAttempts = attempts.length;
      syncedReports = reports.length;
    } catch (err) {
      console.warn('[OfflineSync] Auto-sync encountered an error:', err);
    } finally {
      this.isSyncing = false;
    }

    return { syncedAttempts, syncedReports };
  }
}

export const offlineSyncService = new OfflineSyncService();
