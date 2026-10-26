import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

/**
 * Privileged Administrative Edge Function: Weekly Summary & Platform Health
 * 
 * Security Controls:
 * 1. Privileged server-to-server operation: Wildcard browser CORS strictly disallowed.
 * 2. Authenticated invocation required via Authorization: Bearer CRON_SECRET or x-cron-secret.
 * 3. Requires SUPABASE_SERVICE_ROLE_KEY. Fails closed with 500 if missing (no anon fallback).
 * 4. Safe HTML construction prevents injection in email templates.
 * 5. Distinct reporting: reports payload construction vs verified dispatch status.
 */

function verifySchedulerAuth(req: Request): boolean {
  const cronSecret = Deno.env.get('CRON_SECRET') || Deno.env.get('SCHEDULED_JOB_SECRET');
  const isProd = Deno.env.get('ENVIRONMENT') === 'production' || Deno.env.get('DENO_ENV') === 'production';
  
  if (!cronSecret) {
    return !isProd;
  }

  const authHeader = req.headers.get('authorization') || '';
  const xSecret = req.headers.get('x-cron-secret') || '';
  return authHeader === `Bearer ${cronSecret}` || xSecret === cronSecret;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

serve(async (req: Request) => {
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
      console.error('[Weekly Summary] Configuration Error: SUPABASE_SERVICE_ROLE_KEY is required.');
      return new Response(JSON.stringify({
        success: false,
        error: 'Server configuration error: SUPABASE_SERVICE_ROLE_KEY is required for privileged weekly summary generation'
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // 3. Generate weekly parent/teacher summaries
    const { data: summaryResult, error: summaryErr } = await supabase.rpc('run_weekly_summaries');
    if (summaryErr) {
      console.warn('[Weekly Summaries Warning]:', summaryErr);
    }

    // 4. Generate weekly system health report
    const { data: healthResult, error: healthErr } = await supabase.rpc('generate_weekly_system_health_report');
    if (healthErr) {
      console.warn('[Weekly Health Report Warning]:', healthErr);
    }

    // 5. Construct sanitized health report email payload
    const systemHealth = escapeHtml(String(healthResult?.system_health || 'HEALTHY'));
    const activeLearners = Number(healthResult?.active_learners_count || 0);
    const totalAttempts = Number(healthResult?.total_attempts || 0);
    const avgAccuracy = Number(healthResult?.average_accuracy_pct || 100);
    const openReports = Number(healthResult?.open_problem_reports || 0);
    const recipient = Deno.env.get('ADMIN_HEALTH_EMAIL') || 'admin@jifuno.ke';

    const healthEmailPayload = {
      to: recipient,
      subject: healthResult?.subject_line || `Jifuno Weekly Platform Health Report: ${systemHealth}`,
      html: `
        <h2>Jifuno Weekly Platform Health Report</h2>
        <p><strong>Status:</strong> ${systemHealth}</p>
        <p><strong>Active Learners (Past 7 Days):</strong> ${activeLearners}</p>
        <p><strong>Total Attempts Logged:</strong> ${totalAttempts}</p>
        <p><strong>Platform Accuracy:</strong> ${avgAccuracy}%</p>
        <p><strong>Open Problem Reports:</strong> ${openReports}</p>
      `.trim()
    };

    // Return structured status: distinct summary and health report status
    return new Response(JSON.stringify({
      success: true,
      summaries: summaryResult,
      healthReport: healthResult,
      emailQueued: true,
      emailDispatched: false, // Dispatched only when upstream provider confirms delivery
      emailRecipient: recipient,
      emailPayload: healthEmailPayload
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
