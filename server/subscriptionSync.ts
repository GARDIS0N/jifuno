/**
 * Keep this serverless instance's in-memory subscriptions in step with Postgres.
 *
 * Subscriptions are written by whichever instance handled the M-Pesa callback, but access checks
 * (cbeDb.getSubscriptionForUser / checkFreemiumAccess) read this instance's memory. Without a sync a
 * paying customer can be served as "free" by an instance that never saw the payment.
 *
 * Called once per authenticated request; a short per-user TTL keeps it to about one query a minute.
 */
import { cbeDb } from './cbeDb.js';
import { fetchSubscriptionFromPostgres, isPostgresPersistenceActive } from './postgresStore.js';

const SYNC_TTL_MS = 60_000;
const MAX_TRACKED_USERS = 5_000;
const lastSyncedAt = new Map<string, number>();

export async function syncSubscriptionFromPostgres(userId: string, studentProfileId?: string): Promise<void> {
  if (!userId || !isPostgresPersistenceActive()) return;

  const now = Date.now();
  const last = lastSyncedAt.get(userId);
  if (last !== undefined && now - last < SYNC_TTL_MS) return;

  if (lastSyncedAt.size >= MAX_TRACKED_USERS) {
    for (const [key, at] of lastSyncedAt) {
      if (now - at >= SYNC_TTL_MS) lastSyncedAt.delete(key);
    }
    if (lastSyncedAt.size >= MAX_TRACKED_USERS) lastSyncedAt.clear();
  }
  lastSyncedAt.set(userId, now);

  try {
    for (const id of [userId, studentProfileId]) {
      if (!id) continue;
      const stored = await fetchSubscriptionFromPostgres(id);
      if (stored) {
        cbeDb.upsertSubscription(stored, { persist: false });
        return;
      }
    }
  } catch (err) {
    // Never fail a request because the sync failed; allow a retry on the next request.
    lastSyncedAt.delete(userId);
    console.warn('[subscriptionSync] Failed to sync subscription:', err);
  }
}
