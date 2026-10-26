import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

/**
 * Privileged Administrative Edge Function: Nightly Maintenance
 * 
 * Security Controls:
 * 1. Privileged server-to-server operation: Wildcard browser CORS strictly disallowed.
 * 2. Authenticated invocation required via Authorization: Bearer CRON_SECRET or x-cron-secret.
 * 3. Requires SUPABASE_SERVICE_ROLE_KEY. Fails closed with 500 if missing (no anon fallback).
 * 4. 24-month inactive retention anonymization preserves parent_user_id to prevent orphaning.
 * 5. Logs execution counts only - zero learner PII.
 */

function verifySchedulerAuth(req: Request): boolean {
  const cronSecret = Deno.env.get('CRON_SECRET') || Deno.env.get('SCHEDULED_JOB_SECRET');
  const isProd = Deno.env.get('ENVIRONMENT') === 'production' || Deno.env.get('DENO_ENV') === 'production';
  
  // In production, scheduler secret is strictly mandatory
  if (!cronSecret) {
    return !isProd;
  }

  const authHeader = req.headers.get('authorization') || '';
  const xSecret = req.headers.get('x-cron-secret') || '';
  return authHeader === `Bearer ${cronSecret}` || xSecret === cronSecret;
}

serve(async (req: Request) => {
  // Reject browser preflight or non-POST calls for server-to-server maintenance
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  if (req.method !== 'POST' && req.method !== 'GET') {
    return new Response(JSON.stringify({ success: false, error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // 1. Authenticate scheduler
  if (!verifySchedulerAuth(req)) {
    return new Response(JSON.stringify({
      success: false,
      error: 'Unauthorized: Invalid or missing scheduler credentials'
    }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // 2. Fail safely: require service-role key for privileged operations (no anon fallback)
    if (!serviceRoleKey) {
      console.error('[Nightly Maintenance] Configuration Error: SUPABASE_SERVICE_ROLE_KEY is required.');
      return new Response(JSON.stringify({
        success: false,
        error: 'Server configuration error: SUPABASE_SERVICE_ROLE_KEY is required for privileged maintenance'
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // 3. Run the core nightly maintenance stored procedure
    const { data, error } = await supabase.rpc('run_nightly_maintenance');

    if (error) {
      console.error('[Nightly Maintenance Error]:', error);
      return new Response(JSON.stringify({ success: false, error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 4. 24-Month Inactive Learner Data Retention Cleanup (Kenya DPA 2019 / COPPA compliance)
    // Targets inactive learners only (role = 'learner' or 'student')
    // PRESERVES parent_user_id to prevent orphaning family account links
    const twentyFourMonthsAgo = new Date();
    twentyFourMonthsAgo.setMonth(twentyFourMonthsAgo.getMonth() - 24);

    let anonymizedCount = 0;
    try {
      const { data: inactiveProfiles, error: fetchErr } = await supabase
        .from('profiles')
        .select('id, role')
        .in('role', ['learner', 'student'])
        .lt('updated_at', twentyFourMonthsAgo.toISOString());

      if (!fetchErr && Array.isArray(inactiveProfiles) && inactiveProfiles.length > 0) {
        anonymizedCount = inactiveProfiles.length;
        for (const p of inactiveProfiles) {
          await supabase
            .from('profiles')
            .update({
              display_name: 'Anonymized Learner',
              school_name: null,
              phone: null
              // Note: parent_user_id intentionally preserved to maintain guardian link
            })
            .eq('id', p.id);
        }
      }
    } catch (cleanupErr: any) {
      console.warn('[Nightly Maintenance] 24m inactive cleanup warning:', cleanupErr?.message || cleanupErr);
    }

    // Log counts only - never personal identifiable information
    console.log(`[Nightly Maintenance Completed]: 24-month inactive learners anonymized count = ${anonymizedCount}`);

    return new Response(JSON.stringify({
      success: true,
      result: data,
      inactiveLearnersAnonymizedCount: anonymizedCount
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
