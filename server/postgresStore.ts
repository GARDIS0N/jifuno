/**
 * Postgres Persistence Layer for Jifuno Production
 * Uses Supabase connection pooling / REST client to prevent connection exhaustion in serverless.
 * In test mode (NODE_ENV=test) or when offline, falls back to in-memory/JSON store.
 */
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { supabase as browserSupabase, isSupabaseConfigured } from '../src/services/supabaseClient.js';
import { StudentProfile, User } from '../src/types/cbe.js';
import {
  SubscriptionRecord,
  PaymentTransaction,
  ReferralRecord,
  DailyLessonUsage
} from '../src/types/subscription.js';

const rawServerSupabaseUrl =
  (typeof process !== 'undefined' ? (process.env?.SUPABASE_URL || process.env?.VITE_SUPABASE_URL) : '') || '';
const supabaseUrl = rawServerSupabaseUrl.trim().replace(/^['"]|['"]$/g, '');

const rawServiceKey =
  (typeof process !== 'undefined'
    ? (process.env?.SUPABASE_SERVICE_ROLE_KEY ||
       process.env?.SUPABASE_SERVICE_KEY ||
       process.env?.SUPABASE_ANON_KEY ||
       process.env?.VITE_SUPABASE_ANON_KEY)
    : '') || '';
const supabaseServiceKey = rawServiceKey.trim().replace(/^['"]|['"]$/g, '');

function initServerSupabaseClient(): SupabaseClient {
  if (
    /^https?:\/\/[a-z0-9.-]+/i.test(supabaseUrl) &&
    !supabaseUrl.includes('your-project') &&
    supabaseServiceKey &&
    !supabaseServiceKey.includes('your-key') &&
    supabaseServiceKey.length > 20
  ) {
    try {
      return createClient(supabaseUrl, supabaseServiceKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false
        }
      });
    } catch {
      return browserSupabase;
    }
  }
  return browserSupabase;
}

export const supabaseServer: SupabaseClient = initServerSupabaseClient();

export function isPostgresPersistenceActive(): boolean {
  return isSupabaseConfigured() && process.env.NODE_ENV !== 'test';
}

// --- Users & Profiles ---

export async function fetchUserFromPostgres(userId: string): Promise<User | null> {
  if (!isPostgresPersistenceActive()) return null;
  try {
    const { data, error } = await supabaseServer
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.id,
      name: data.display_name || 'Learner',
      email: data.email || '',
      role: data.role ? (data.role.toUpperCase() as any) : 'STUDENT',
      avatar: data.avatar || 'cheetah',
      createdAt: data.created_at || new Date().toISOString(),
      studentProfileId: data.role === 'learner' || data.role === 'student' ? `student-${data.id}` : undefined,
      parentProfileId: data.role === 'parent' ? `parent-${data.id}` : undefined,
      teacherProfileId: data.role === 'teacher' ? `teacher-${data.id}` : undefined,
      consentAgreedAt: data.consent_agreed_at || undefined,
      consentVersion: data.consent_version || undefined
    };
  } catch (err) {
    console.warn('[PostgresStore] Failed to fetch user:', err);
    return null;
  }
}

export async function fetchUserByEmailFromPostgres(email: string): Promise<User | null> {
  if (!isPostgresPersistenceActive()) return null;
  try {
    const { data, error } = await supabaseServer
      .from('profiles')
      .select('*')
      .eq('email', email.toLowerCase().trim())
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.id,
      name: data.display_name || 'Learner',
      email: data.email,
      role: data.role ? (data.role.toUpperCase() as any) : 'STUDENT',
      avatar: data.avatar || 'cheetah',
      createdAt: data.created_at || new Date().toISOString(),
      studentProfileId: `student-${data.id}`,
      consentAgreedAt: data.consent_agreed_at || undefined,
      consentVersion: data.consent_version || undefined
    };
  } catch (err) {
    console.warn('[PostgresStore] Failed to fetch user by email:', err);
    return null;
  }
}

export async function upsertUserToPostgres(user: User): Promise<boolean> {
  if (!isPostgresPersistenceActive()) return false;
  try {
    const { error } = await supabaseServer
      .from('profiles')
      .upsert({
        id: user.id,
        email: user.email ? user.email.toLowerCase().trim() : null,
        display_name: user.name,
        avatar: user.avatar,
        role: user.role.toLowerCase(),
        consent_agreed_at: user.consentAgreedAt || null,
        consent_version: user.consentVersion || null,
        updated_at: new Date().toISOString()
      });
    return !error;
  } catch (err) {
    console.warn('[PostgresStore] Failed to upsert user:', err);
    return false;
  }
}

export async function fetchStudentProfileFromPostgres(id: string): Promise<StudentProfile | null> {
  if (!isPostgresPersistenceActive()) return null;
  try {
    const cleanId = id.startsWith('student-') ? id.replace('student-', '') : id;
    const { data, error } = await supabaseServer
      .from('profiles')
      .select('*')
      .or(`id.eq.${cleanId},id.eq.${id},parent_user_id.eq.${id}`)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: `student-${data.id}`,
      userId: data.id,
      fullName: data.display_name,
      gradeId: data.grade_id || 'grade-4',
      schoolName: data.school_name || undefined,
      county: data.county || 'Nairobi',
      avatar: data.avatar || 'cheetah',
      level: data.level || 1,
      xp: data.xp || 0,
      coins: data.coins || 0,
      hearts: data.hearts ?? 5,
      maxHearts: 5,
      streakDays: data.streak_days || 0,
      lastActiveDate: data.updated_at ? data.updated_at.split('T')[0] : new Date().toISOString().split('T')[0],
      streakFrozen: false,
      unlockedWorldIds: ['world-math-kingdom', 'world-science-lab'],
      completedMissionIds: [],
      badges: [],
      equippedTitle: 'Savanna Explorer',
      parentUserId: data.parent_user_id || undefined
    };
  } catch (err) {
    console.warn('[PostgresStore] Failed to fetch profile:', err);
    return null;
  }
}

export async function upsertStudentProfileToPostgres(profile: StudentProfile): Promise<boolean> {
  if (!isPostgresPersistenceActive()) return false;
  try {
    const rawId = profile.userId || (profile.id.startsWith('student-') ? profile.id.replace('student-', '') : profile.id);
    const { error } = await supabaseServer
      .from('profiles')
      .upsert({
        id: rawId,
        display_name: profile.fullName,
        grade_id: profile.gradeId,
        school_name: profile.schoolName || null,
        avatar: profile.avatar,
        parent_user_id: profile.parentUserId || null,
        xp: profile.xp,
        coins: profile.coins,
        hearts: profile.hearts,
        streak_days: profile.streakDays,
        level: profile.level,
        updated_at: new Date().toISOString()
      });
    return !error;
  } catch (err) {
    console.warn('[PostgresStore] Failed to upsert profile:', err);
    return false;
  }
}

// --- Subscriptions ---

// Ids are interpolated into a PostgREST filter below, so only accept plain id characters.
const SAFE_ID = /^[A-Za-z0-9_-]{1,128}$/;

/**
 * Load the newest subscription that belongs to a parent user id OR covers a learner id.
 * Reads public.server_subscriptions (see supabase/migrations/20261108000001_server_subscriptions.sql);
 * the parent-dashboard table public.subscriptions has a different shape and is not used here.
 */
export async function fetchSubscriptionFromPostgres(userIdOrStudentId: string): Promise<SubscriptionRecord | null> {
  if (!isPostgresPersistenceActive()) return null;
  try {
    const cleanId = userIdOrStudentId.startsWith('student-')
      ? userIdOrStudentId.replace('student-', '')
      : userIdOrStudentId;
    const ids = Array.from(new Set([userIdOrStudentId, cleanId, `student-${cleanId}`])).filter(id => SAFE_ID.test(id));
    if (ids.length === 0) return null;

    const filters = [
      ...ids.map(id => `parent_user_id.eq.${id}`),
      ...ids.map(id => `student_ids.cs.{${id}}`)
    ].join(',');

    const { data, error } = await supabaseServer
      .from('server_subscriptions')
      .select('*')
      .or(filters)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.id,
      userId: data.parent_user_id,
      studentIds: data.student_ids || [],
      planId: data.plan_id,
      status: data.status,
      startDate: data.start_date,
      expiryDate: data.expiry_date,
      gracePeriodExpiryDate: data.grace_period_end || data.expiry_date,
      autoRenew: data.auto_renew !== false,
      lastPaymentId: data.last_payment_id || undefined,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  } catch (err) {
    console.warn('[PostgresStore] Failed to fetch subscription:', err);
    return null;
  }
}

export async function upsertSubscriptionToPostgres(sub: SubscriptionRecord): Promise<boolean> {
  if (!isPostgresPersistenceActive()) return false;
  try {
    const { error } = await supabaseServer
      .from('server_subscriptions')
      .upsert(
        {
          id: sub.id,
          parent_user_id: sub.userId,
          student_ids: sub.studentIds || [],
          plan_id: sub.planId,
          status: sub.status,
          start_date: sub.startDate,
          expiry_date: sub.expiryDate,
          grace_period_end: sub.gracePeriodExpiryDate || null,
          auto_renew: sub.autoRenew !== false,
          last_payment_id: sub.lastPaymentId || null,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'parent_user_id' }
      );
    if (error) {
      console.warn('[PostgresStore] Failed to upsert subscription:', error.message);
    }
    return !error;
  } catch (err) {
    console.warn('[PostgresStore] Failed to upsert subscription:', err);
    return false;
  }
}

// --- Payment Transactions ---

export async function insertPaymentTransactionToPostgres(tx: PaymentTransaction): Promise<boolean> {
  if (!isPostgresPersistenceActive()) return false;
  try {
    const { error } = await supabaseServer
      .from('payment_transactions')
      .upsert({
        id: tx.id,
        checkout_request_id: tx.checkoutRequestId,
        merchant_request_id: tx.merchantRequestId,
        user_id: tx.userId || null,
        student_id: tx.studentId || null,
        plan_id: tx.planId,
        amount_kes: tx.amountKes,
        phone_number: tx.phoneNumber,
        status: tx.status,
        payment_method: tx.paymentMethod || 'MPESA',
        mpesa_receipt_number: tx.mpesaReceiptNumber || null,
        failure_reason: tx.failureReason || null,
        created_at: tx.createdAt,
        completed_at: tx.completedAt || null
      });
    return !error;
  } catch (err) {
    console.warn('[PostgresStore] Failed to insert payment transaction:', err);
    return false;
  }
}

export async function fetchPaymentTransactionByCheckoutId(checkoutRequestId: string): Promise<PaymentTransaction | null> {
  if (!isPostgresPersistenceActive()) return null;
  try {
    const { data, error } = await supabaseServer
      .from('payment_transactions')
      .select('*')
      .eq('checkout_request_id', checkoutRequestId)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.id,
      checkoutRequestId: data.checkout_request_id,
      merchantRequestId: data.merchant_request_id,
      userId: data.user_id,
      studentId: data.student_id,
      planId: data.plan_id,
      amountKes: data.amount_kes,
      phoneNumber: data.phone_number,
      status: data.status,
      paymentMethod: data.payment_method || 'MPESA',
      mpesaReceiptNumber: data.mpesa_receipt_number || undefined,
      failureReason: data.failure_reason || undefined,
      createdAt: data.created_at,
      completedAt: data.completed_at || undefined
    };
  } catch (err) {
    console.warn('[PostgresStore] Failed to fetch transaction:', err);
    return null;
  }
}

export async function updatePaymentTransactionInPostgres(
  id: string,
  updates: Partial<PaymentTransaction>
): Promise<boolean> {
  if (!isPostgresPersistenceActive()) return false;
  try {
    const updatePayload: Record<string, any> = {};
    if (updates.status) updatePayload.status = updates.status;
    if (updates.mpesaReceiptNumber) updatePayload.mpesa_receipt_number = updates.mpesaReceiptNumber;
    if (updates.failureReason) updatePayload.failure_reason = updates.failureReason;
    if (updates.completedAt) updatePayload.completed_at = updates.completedAt;

    const { error } = await supabaseServer
      .from('payment_transactions')
      .update(updatePayload)
      .or(`id.eq.${id},checkout_request_id.eq.${id}`);

    return !error;
  } catch (err) {
    console.warn('[PostgresStore] Failed to update payment transaction:', err);
    return false;
  }
}

// --- Daily Lesson Usage (Freemium) ---

export async function fetchDailyLessonUsageFromPostgres(studentId: string, date: string): Promise<DailyLessonUsage | null> {
  if (!isPostgresPersistenceActive()) return null;
  try {
    const { data, error } = await supabaseServer
      .from('daily_lesson_usage')
      .select('*')
      .eq('student_id', studentId)
      .eq('usage_date', date)
      .maybeSingle();

    if (error || !data) return null;

    return {
      date: data.usage_date,
      lessonCount: data.completed_lessons_count || 0,
      questionsAnswered: 0
    };
  } catch (err) {
    console.warn('[PostgresStore] Failed to fetch daily usage:', err);
    return null;
  }
}

export async function incrementDailyLessonCountInPostgres(studentId: string, date: string): Promise<number> {
  if (!isPostgresPersistenceActive()) return 0;
  try {
    const current = await fetchDailyLessonUsageFromPostgres(studentId, date);
    const newCount = (current?.lessonCount || 0) + 1;
    const usageId = `${studentId}:${date}`;

    await supabaseServer
      .from('daily_lesson_usage')
      .upsert({
        id: usageId,
        student_id: studentId,
        usage_date: date,
        completed_lessons_count: newCount,
        updated_at: new Date().toISOString()
      });

    return newCount;
  } catch (err) {
    console.warn('[PostgresStore] Failed to increment daily lesson count:', err);
    return 0;
  }
}

// --- Growth Loops & Referrals ---

export async function fetchReferralRecordFromPostgres(code: string): Promise<ReferralRecord | null> {
  if (!isPostgresPersistenceActive()) return null;
  try {
    const { data, error } = await supabaseServer
      .from('referral_records')
      .select('*')
      .eq('referral_code', code.trim().toUpperCase())
      .maybeSingle();

    if (error || !data) return null;

    return {
      code: data.referral_code,
      ownerUserId: data.referrer_user_id || '',
      totalReferrals: 1,
      bonusDaysEarned: 7,
      redeemedBy: data.referred_user_id ? [{ userId: data.referred_user_id, redeemedAt: data.created_at }] : [],
      createdAt: data.created_at
    };
  } catch (err) {
    console.warn('[PostgresStore] Failed to fetch referral record:', err);
    return null;
  }
}

export async function upsertReferralRecordToPostgres(rec: ReferralRecord): Promise<boolean> {
  if (!isPostgresPersistenceActive()) return false;
  try {
    const id = `ref-${rec.code}`;
    const { error } = await supabaseServer
      .from('referral_records')
      .upsert({
        id,
        referral_code: rec.code,
        referrer_user_id: rec.ownerUserId || null,
        referred_user_id: (rec.redeemedBy && rec.redeemedBy[0]?.userId) || null,
        status: 'REDEEMED',
        reward_applied: true,
        created_at: rec.createdAt || new Date().toISOString()
      });

    return !error;
  } catch (err) {
    console.warn('[PostgresStore] Failed to upsert referral record:', err);
    return false;
  }
}

// --- Shared Rate Limiter Store ---

export async function checkAndIncrementRateLimitInPostgres(
  key: string,
  windowMs: number,
  max: number
): Promise<{ allowed: boolean; remaining: number; resetTime: number; retryAfterSeconds: number } | null> {
  if (!isPostgresPersistenceActive()) return null;
  try {
    const now = Date.now();
    const { data, error } = await supabaseServer
      .from('api_rate_limits')
      .select('count, reset_time')
      .eq('key', key)
      .maybeSingle();

    if (error) {
      console.warn('[PostgresStore] Rate limit query error:', error.message);
      return null;
    }

    let count = 1;
    let resetTime = now + windowMs;

    if (data) {
      const storedReset = Number(data.reset_time);
      if (now < storedReset) {
        count = data.count + 1;
        resetTime = storedReset;
      } else {
        count = 1;
        resetTime = now + windowMs;
      }
    }

    const { error: upsertErr } = await supabaseServer
      .from('api_rate_limits')
      .upsert({
        key,
        count,
        reset_time: resetTime
      });

    if (upsertErr) {
      console.warn('[PostgresStore] Rate limit upsert error:', upsertErr.message);
      return null;
    }

    const allowed = count <= max;
    const remaining = Math.max(0, max - count);
    const retryAfterSeconds = Math.max(1, Math.ceil((resetTime - now) / 1000));

    return { allowed, remaining, resetTime, retryAfterSeconds };
  } catch (err) {
    console.warn('[PostgresStore] Rate limit store exception:', err);
    return null;
  }
}
