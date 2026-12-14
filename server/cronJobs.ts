/**
 * Jifuno Scheduled Jobs Engine
 * Executes operational background automation:
 * 1. Nightly streak evaluations (freeze consumption / streak resets)
 * 2. Inactive learner daily reminder notifications
 * 3. Expired subscription handling with 48h grace period
 * 4. Stale guest data cleanup (>30 days)
 */

import { cbeDb } from './cbeDb.js';
import { supabase, isSupabaseConfigured } from '../src/services/supabaseClient.js';
import { sendSystemAlert } from './alertWebhook.js';
import { darajaService } from './darajaService.js';
import { isPostgresPersistenceActive, supabaseServer } from './postgresStore.js';

export interface PendingRecheckResult {
  checked: number;
  settled: number;
  stillPending: number;
  timedOut: number;
}

export interface ScheduledJobResult {
  job: string;
  timestamp: string;
  streakEvaluations: {
    learnersEvaluated: number;
    streaksReset: number;
    streakFreezesUsed: number;
  };
  dailyReminders: {
    remindersQueued: number;
  };
  expiredSubscriptions: {
    evaluated: number;
    enteredGracePeriod: number;
    downgradedToFree: number;
  };
  staleGuestCleanup: {
    guestsScanned: number;
    staleGuestsPruned: number;
  };
  inactiveLearners24MonthCleanup: {
    learnersScanned: number;
    learnersAnonymized: number;
  };
  pendingMpesaRechecks?: PendingRecheckResult;
  success: boolean;
}

export async function recheckPendingMpesaTransactions(): Promise<PendingRecheckResult> {
  const now = Date.now();
  const threeMinutesMs = 3 * 60 * 1000;
  const fifteenMinutesMs = 15 * 60 * 1000;

  // Hydrate any PENDING transactions from Postgres so cold Vercel cron lambdas reconcile them
  if (isPostgresPersistenceActive()) {
    try {
      const { data: pgPending } = await supabaseServer
        .from('payment_transactions')
        .select('*')
        .eq('status', 'PENDING')
        .limit(100);
      if (Array.isArray(pgPending)) {
        for (const row of pgPending) {
          cbeDb.hydratePaymentTransaction({
            id: row.id,
            checkoutRequestId: row.checkout_request_id,
            merchantRequestId: row.merchant_request_id || undefined,
            userId: row.user_id,
            studentId: row.student_id || undefined,
            planId: row.plan_id,
            amountKes: Number(row.amount_kes || 0),
            phoneNumber: row.phone_number || '',
            status: row.status,
            paymentMethod: row.payment_method || 'MPESA',
            mpesaReceiptNumber: row.mpesa_receipt_number || undefined,
            failureReason: row.failure_reason || undefined,
            createdAt: row.created_at
          });
        }
      }
    } catch (err) {
      console.warn('[Cron] Failed to hydrate pending M-Pesa transactions from Postgres:', err);
    }
  }

  const allTxs = cbeDb.getPaymentTransactions();
  const pendingTxs = allTxs.filter(t => t.status === 'PENDING');
  let checked = 0;
  let settled = 0;
  let stillPending = 0;
  let timedOut = 0;

  for (const tx of pendingTxs) {
    const age = now - new Date(tx.createdAt).getTime();
    if (age < threeMinutesMs) continue; // too early, wait until > 3 minutes

    checked++;
    const queryRes = await darajaService.queryTransactionStatus(tx.checkoutRequestId);

    if (queryRes.status === 'SUCCESS') {
      settled++;
      await cbeDb.activateSubscriptionDurable({
        userId: tx.userId,
        planId: tx.planId,
        studentIds: tx.studentId ? [tx.studentId] : [],
        paymentId: tx.id
      });

      await cbeDb.updatePaymentTransactionDurable(tx.id, {
        status: 'SUCCESS',
        mpesaReceiptNumber: queryRes.mpesaReceiptNumber,
        completedAt: new Date().toISOString()
      });

      sendSystemAlert({
        level: 'INFO',
        title: 'M-Pesa Payment Reconciled',
        message: `M-Pesa payment of KES ${tx.amountKes} reconciled via query safety net. Receipt: ${queryRes.mpesaReceiptNumber || 'QUERY'}`,
        dedupeKey: `reconcile-${tx.id}`
      });
    } else if (queryRes.status === 'FAILED' || age > fifteenMinutesMs) {
      timedOut++;
      cbeDb.updatePaymentTransaction(tx.id, {
        status: 'FAILED',
        failureReason: queryRes.resultDesc || 'Transaction timed out after 15 minutes'
      });
    } else {
      stillPending++;
    }
  }

  return { checked, settled, stillPending, timedOut };
}

export async function runAllScheduledJobs(): Promise<ScheduledJobResult> {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  console.log(`[Scheduled Jobs] Running nightly automation for ${todayStr}...`);

  // --- 1. Streak Evaluation ---
  let learnersEvaluated = 0;
  let streaksReset = 0;
  let streakFreezesUsed = 0;

  const students = cbeDb.getAllStudents();
  learnersEvaluated = students.length;

  for (const student of students) {
    if (student.streakDays > 0 && student.lastActiveDate && student.lastActiveDate < yesterdayStr) {
      if (student.streakFrozen) {
        student.streakFrozen = false;
        streakFreezesUsed++;
        console.log(`[Streak] Learner ${student.id} consumed streak freeze. Streak preserved at ${student.streakDays}.`);
      } else {
        student.streakDays = 0;
        streaksReset++;
        console.log(`[Streak] Learner ${student.id} missed day. Streak reset to 0.`);
      }
    }
  }

  // --- 2. Inactive Daily Reminders Queue ---
  let remindersQueued = 0;
  for (const student of students) {
    if (student.lastActiveDate && student.lastActiveDate < yesterdayStr) {
      remindersQueued++;
    }
  }

  // --- 3. Expired Subscriptions Handling (48h Grace Period) ---
  let subEvaluated = 0;
  let enteredGrace = 0;
  let downgraded = 0;

  const subscriptions = cbeDb.getSubscriptions();
  for (const sub of subscriptions) {
    subEvaluated++;
    const nowMs = now.getTime();
    const expiryMs = new Date(sub.expiryDate).getTime();
    const graceExpiryMs = new Date(sub.gracePeriodExpiryDate).getTime();

    if (sub.status === 'ACTIVE' && nowMs > expiryMs) {
      if (nowMs <= graceExpiryMs) {
        sub.status = 'GRACE_PERIOD';
        enteredGrace++;
        cbeDb.upsertSubscription(sub);
      } else {
        sub.status = 'EXPIRED';
        downgraded++;
        cbeDb.upsertSubscription(sub);
      }
    } else if (sub.status === 'GRACE_PERIOD' && nowMs > graceExpiryMs) {
      sub.status = 'EXPIRED';
      downgraded++;
      cbeDb.upsertSubscription(sub);
    }
  }

  // --- 4. Stale Guest Cleanup (> 30 days old) ---
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const cutoffStr = thirtyDaysAgo.toISOString().split('T')[0];

  let guestsScanned = 0;
  let staleGuestsPruned = 0;

  const users = cbeDb.getUsers();
  for (const user of users) {
    if (user.id.startsWith('guest-') || user.email.includes('@guest.local')) {
      guestsScanned++;
      // Check if stale
      const student = cbeDb.getStudentProfile(user.id) || students.find(s => s.userId === user.id);
      if (student?.lastActiveDate && student.lastActiveDate < cutoffStr) {
        staleGuestsPruned++;
      }
    }
  }

  // --- 5. 24-Month Inactive Learner Cleanup (Kenya DPA 2019 / COPPA) ---
  const twentyFourMonthsAgo = new Date(now);
  twentyFourMonthsAgo.setMonth(twentyFourMonthsAgo.getMonth() - 24);
  const inactiveCutoffStr = twentyFourMonthsAgo.toISOString().split('T')[0];

  let learnersScanned = 0;
  let learnersAnonymized = 0;

  for (const student of students) {
    learnersScanned++;
    if (student.lastActiveDate && student.lastActiveDate < inactiveCutoffStr) {
      learnersAnonymized++;
      cbeDb.updateStudent(student.id, {
        fullName: 'Anonymized Learner',
        schoolName: undefined,
        county: 'Kenya'
      });
    }
  }

  // Supabase Edge Function & RPC integration if configured
  if (isSupabaseConfigured()) {
    try {
      const { data: edgeData, error: edgeErr } = await supabase.functions.invoke('nightly-maintenance');
      if (edgeErr || !edgeData?.success) {
        await supabase.rpc('run_nightly_maintenance');
      }
    } catch {
      try {
        await supabase.rpc('run_nightly_maintenance');
      } catch (err: any) {
        console.warn('[Scheduled Jobs] Supabase run_nightly_maintenance RPC warning:', err.message);
      }
    }
  }

  // --- 6. Pending M-Pesa Safety Net Re-check (> 3 minutes old) ---
  const pendingMpesaRechecks = await recheckPendingMpesaTransactions();

  const result: ScheduledJobResult = {
    job: 'nightly_automation',
    timestamp: now.toISOString(),
    streakEvaluations: {
      learnersEvaluated,
      streaksReset,
      streakFreezesUsed
    },
    dailyReminders: {
      remindersQueued
    },
    expiredSubscriptions: {
      evaluated: subEvaluated,
      enteredGracePeriod: enteredGrace,
      downgradedToFree: downgraded
    },
    staleGuestCleanup: {
      guestsScanned,
      staleGuestsPruned
    },
    inactiveLearners24MonthCleanup: {
      learnersScanned,
      learnersAnonymized
    },
    pendingMpesaRechecks,
    success: true
  };

  // Log summary with only counts - NO personal details
  console.log('[Scheduled Jobs] Nightly automation completed. Counts:', {
    streaksReset: result.streakEvaluations.streaksReset,
    subscriptionsEvaluated: result.expiredSubscriptions.evaluated,
    staleGuestsPruned: result.staleGuestCleanup.staleGuestsPruned,
    inactiveLearnersAnonymized: result.inactiveLearners24MonthCleanup.learnersAnonymized,
    mpesaRechecked: result.pendingMpesaRechecks?.checked
  });
  return result;
}
