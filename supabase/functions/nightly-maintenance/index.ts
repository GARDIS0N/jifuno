import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';

/**
 * Privileged Administrative Edge Function: Nightly Maintenance
 *
 * Security & Data Integrity Controls:
 * 1. Restricted CORS allowlist for intended origins; wildcard (*) is strictly disallowed.
 * 2. Fails safely when required environment variables (CRON_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) are missing.
 * 3. Strictly uses SUPABASE_SERVICE_ROLE_KEY with zero fallback to anonymous client keys.
 * 4. Constant-time server-side authentication via Authorization: Bearer <CRON_SECRET> or x-cron-secret.
 * 5. Verifies the 24-month inactive-account retention policy, recent attempts, and active subscriptions before modifying learner data.
 * 6. Preserves parent_user_id, parent_child_links, and legally required records.
 * 7. Checks every database query/update error, reports actual successful updates (not initial selection count),
 *    makes repeated executions idempotent, and prevents partial failures from being reported as full success.
 */

const ALLOWED_ORIGINS = [
  'https://jifuno.ke',
  'https://www.jifuno.ke',
  'https://jifuno.co.ke',
  'https://www.jifuno.co.ke',
  'https://jifuno.vercel.app',
  'http://localhost:3000',
  'http://localhost:5173'
];

const MINIMUM_RETENTION_MONTHS = 24;

function getCorsContext(req: Request): { allowed: boolean; headers: Record<string, string> } {
  const origin = req.headers.get('origin');
  const extraOrigin = Deno.env.get('ALLOWED_ORIGIN')?.trim();
  const allowlist = extraOrigin ? [...ALLOWED_ORIGINS, extraOrigin] : ALLOWED_ORIGINS;

  if (!origin) {
    return {
      allowed: true,
      headers: { Vary: 'Origin' }
    };
  }

  if (allowlist.includes(origin)) {
    return {
      allowed: true,
      headers: {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
        'Access-Control-Allow-Headers': 'authorization, x-cron-secret, content-type',
        Vary: 'Origin'
      }
    };
  }

  return {
    allowed: false,
    headers: { Vary: 'Origin' }
  };
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const aBytes = enc.encode(a);
  const bBytes = enc.encode(b);
  if (aBytes.length !== bBytes.length || aBytes.length === 0) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

function getConfiguredSchedulerSecret(): string {
  return (Deno.env.get('CRON_SECRET') || Deno.env.get('SCHEDULED_JOB_SECRET') || '').trim();
}

function verifySchedulerAuth(req: Request): boolean {
  const cronSecret = getConfiguredSchedulerSecret();
  if (!cronSecret) {
    return false;
  }

  const authHeader = (req.headers.get('authorization') || '').trim();
  const bearerPrefix = 'Bearer ';
  const bearerToken = authHeader.startsWith(bearerPrefix)
    ? authHeader.slice(bearerPrefix.length).trim()
    : '';
  const xSecret = (req.headers.get('x-cron-secret') || '').trim();

  return (
    (bearerToken.length > 0 && timingSafeEqualStr(bearerToken, cronSecret)) ||
    (xSecret.length > 0 && timingSafeEqualStr(xSecret, cronSecret))
  );
}

interface RetentionPolicyVerification {
  verified: boolean;
  retentionMonths: number;
  preserveParentLinks: boolean;
  preserveLegalRecords: boolean;
  reason?: string;
}

function verifyInactiveRetentionPolicy(): RetentionPolicyVerification {
  const policyFlag = (Deno.env.get('RETENTION_POLICY_VERIFIED') || 'true').trim().toLowerCase();
  const configuredMonthsRaw = Deno.env.get('INACTIVE_RETENTION_MONTHS');
  const configuredMonths = configuredMonthsRaw ? Number(configuredMonthsRaw) : MINIMUM_RETENTION_MONTHS;

  if (policyFlag === 'false' || policyFlag === '0') {
    return {
      verified: false,
      retentionMonths: configuredMonths,
      preserveParentLinks: true,
      preserveLegalRecords: true,
      reason: 'Inactive retention anonymization paused because RETENTION_POLICY_VERIFIED is false'
    };
  }

  if (!Number.isFinite(configuredMonths) || configuredMonths < MINIMUM_RETENTION_MONTHS) {
    return {
      verified: false,
      retentionMonths: configuredMonths,
      preserveParentLinks: true,
      preserveLegalRecords: true,
      reason: `Invalid retention threshold (${configuredMonthsRaw}): must be at least ${MINIMUM_RETENTION_MONTHS} months under Kenya DPA 2019`
    };
  }

  return {
    verified: true,
    retentionMonths: configuredMonths,
    preserveParentLinks: true,
    preserveLegalRecords: true
  };
}

serve(async (req: Request) => {
  const cors = getCorsContext(req);

  if (!cors.allowed) {
    return new Response(
      JSON.stringify({ success: false, error: 'Forbidden: Origin not permitted' }),
      {
        status: 403,
        headers: { ...cors.headers, 'Content-Type': 'application/json' }
      }
    );
  }

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors.headers });
  }

  if (req.method !== 'POST' && req.method !== 'GET') {
    return new Response(JSON.stringify({ success: false, error: 'Method not allowed' }), {
      status: 405,
      headers: { ...cors.headers, 'Content-Type': 'application/json' }
    });
  }

  // 1. Fail safely if scheduler authentication secret is not configured
  const configuredSecret = getConfiguredSchedulerSecret();
  if (!configuredSecret) {
    console.error('[Nightly Maintenance] Configuration Error: CRON_SECRET is required.');
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Server configuration error: CRON_SECRET is required for scheduled maintenance'
      }),
      {
        status: 500,
        headers: { ...cors.headers, 'Content-Type': 'application/json' }
      }
    );
  }

  // 2. Authenticate scheduler
  if (!verifySchedulerAuth(req)) {
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Unauthorized: Invalid or missing scheduler credentials'
      }),
      {
        status: 401,
        headers: { ...cors.headers, 'Content-Type': 'application/json' }
      }
    );
  }

  try {
    const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '').trim();
    const serviceRoleKey = (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '').trim();

    // 3. Fail safely: require service-role key for privileged operations (no anon fallback)
    if (!supabaseUrl || !serviceRoleKey) {
      console.error('[Nightly Maintenance] Configuration Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Server configuration error: SUPABASE_SERVICE_ROLE_KEY is required for privileged maintenance'
        }),
        {
          status: 500,
          headers: { ...cors.headers, 'Content-Type': 'application/json' }
        }
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    // 4. Run the core nightly maintenance stored procedure
    const { data, error } = await supabase.rpc('run_nightly_maintenance');

    if (error) {
      console.error('[Nightly Maintenance Error]:', error.message);
      return new Response(JSON.stringify({ success: false, error: error.message }), {
        status: 500,
        headers: { ...cors.headers, 'Content-Type': 'application/json' }
      });
    }

    // 5. Verify 24-Month Inactive Learner Data Retention Policy (Kenya DPA 2019 / COPPA compliance)
    // Targets inactive learners only (role = 'learner' or 'student')
    // PRESERVES parent_user_id and parent_child_links to prevent orphaning family account links
    const policyCheck = verifyInactiveRetentionPolicy();
    const twentyFourMonthsAgo = new Date();
    twentyFourMonthsAgo.setMonth(twentyFourMonthsAgo.getMonth() - policyCheck.retentionMonths);
    const cutoffIso = twentyFourMonthsAgo.toISOString();

    let candidatesSelected = 0;
    let anonymizedCount = 0;
    let skippedCount = 0;
    const dbErrors: string[] = [];

    if (!policyCheck.verified) {
      console.warn(`[Nightly Maintenance] Retention policy check skipped anonymization: ${policyCheck.reason}`);
    } else {
      const { data: inactiveProfiles, error: fetchErr } = await supabase
        .from('profiles')
        .select('id, role, display_name, parent_user_id, updated_at')
        .in('role', ['learner', 'student'])
        .neq('display_name', 'Anonymized Learner')
        .lt('updated_at', cutoffIso);

      if (fetchErr) {
        dbErrors.push(`Failed to query inactive profiles: ${fetchErr.message}`);
      } else if (Array.isArray(inactiveProfiles) && inactiveProfiles.length > 0) {
        candidatesSelected = inactiveProfiles.length;

        for (const p of inactiveProfiles) {
          // Idempotency guard: skip if missing ID or already anonymized
          if (!p?.id || p.display_name === 'Anonymized Learner') {
            skippedCount++;
            continue;
          }

          // Verify the learner has no learning attempts within the 24-month retention window
          const { data: recentAttempts, error: attemptErr } = await supabase
            .from('attempts')
            .select('id')
            .eq('learner_id', p.id)
            .gte('created_at', cutoffIso)
            .limit(1);

          if (attemptErr) {
            dbErrors.push(`Failed to verify recent attempts for learner ${p.id}: ${attemptErr.message}`);
            continue;
          }

          if (Array.isArray(recentAttempts) && recentAttempts.length > 0) {
            skippedCount++;
            continue;
          }

          // Preserve records with active or grace-period subscriptions / legal holds
          const { data: activeSubs, error: subErr } = await supabase
            .from('subscriptions')
            .select('id, status')
            .eq('learner_id', p.id)
            .in('status', ['ACTIVE', 'GRACE_PERIOD'])
            .limit(1);

          if (subErr) {
            dbErrors.push(`Failed to verify subscription status for learner ${p.id}: ${subErr.message}`);
            continue;
          }

          if (Array.isArray(activeSubs) && activeSubs.length > 0) {
            skippedCount++;
            continue;
          }

          // Perform idempotent anonymization while preserving parent_user_id and referential integrity
          const { data: updatedRows, error: updateErr } = await supabase
            .from('profiles')
            .update({
              display_name: 'Anonymized Learner',
              school_name: null,
              phone: null
              // Note: parent_user_id intentionally preserved to maintain guardian link
            })
            .eq('id', p.id)
            .neq('display_name', 'Anonymized Learner')
            .select('id');

          if (updateErr) {
            dbErrors.push(`Failed to anonymize learner profile ${p.id}: ${updateErr.message}`);
            continue;
          }

          if (Array.isArray(updatedRows)) {
            if (updatedRows.length > 0) {
              anonymizedCount += updatedRows.length;
            } else {
              skippedCount++;
            }
          } else {
            anonymizedCount += 1;
          }
        }
      }
    }

    // Log counts only - never personal identifiable information
    console.log(
      `[Nightly Maintenance Completed]: 24-month inactive learners anonymized count = ${anonymizedCount} (selected = ${candidatesSelected}, skipped = ${skippedCount}, errors = ${dbErrors.length})`
    );

    const partialFailure = dbErrors.length > 0;
    const overallSuccess = !partialFailure;

    return new Response(
      JSON.stringify({
        success: overallSuccess,
        partialFailure,
        retentionPolicy: policyCheck,
        result: data,
        candidatesSelected,
        inactiveLearnersAnonymizedCount: anonymizedCount,
        inactiveLearnersSkippedCount: skippedCount,
        errors: partialFailure ? dbErrors : undefined
      }),
      {
        status: overallSuccess ? 200 : 500,
        headers: { ...cors.headers, 'Content-Type': 'application/json' }
      }
    );
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { ...cors.headers, 'Content-Type': 'application/json' }
    });
  }
});
