/**
 * In-memory performance cache and prefetching helper for CBE quests and assets.
 */

type CacheEntry<T> = {
  data: T;
  timestamp: number;
};

const questCache = new Map<string, CacheEntry<unknown>>();
const pendingPrefetches = new Map<string, Promise<unknown>>();
const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Prefetch quest data in the background and cache it for seamless subsequent loads.
 */
export async function prefetchNextQuest<T = unknown>(
  questId: string,
  fetcher: () => Promise<T>,
  ttlMs = DEFAULT_TTL_MS
): Promise<T | undefined> {
  if (!questId) return undefined;

  const cached = questCache.get(questId);
  if (cached && Date.now() - cached.timestamp < ttlMs) {
    return cached.data as T;
  }

  if (pendingPrefetches.has(questId)) {
    try {
      return (await pendingPrefetches.get(questId)) as T;
    } catch {
      return undefined;
    }
  }

  const promise = (async () => {
    try {
      const data = await fetcher();
      if (data) {
        questCache.set(questId, { data, timestamp: Date.now() });
      }
      return data;
    } catch (err) {
      console.warn(`[perfCache] Failed to prefetch quest: ${questId}`, err);
      return undefined;
    } finally {
      pendingPrefetches.delete(questId);
    }
  })();

  pendingPrefetches.set(questId, promise);
  return promise as Promise<T | undefined>;
}

export function getCachedQuest<T = unknown>(questId: string, ttlMs = DEFAULT_TTL_MS): T | null {
  const entry = questCache.get(questId);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > ttlMs) {
    questCache.delete(questId);
    return null;
  }
  return entry.data as T;
}

export function clearQuestCache(): void {
  questCache.clear();
  pendingPrefetches.clear();
}
