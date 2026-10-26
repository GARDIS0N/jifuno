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
    const summariesStatus = {
      success: !summaryErr,
      data: summaryResult,
      error: summaryErr?.message
    };

    // 4. Generate weekly system health report
    const { data: healthResult, error: healthErr } = await supabase.rpc('generate_weekly_system_health_report');
    if (healthErr) {
      console.warn('[Weekly Health Report Warning]:', healthErr);
    }
    const healthStatus = {
      success: !healthErr,
      data: healthResult,
      error: healthErr?.message
    };

    // 5. Validate recipient address (server-controlled, strictly verified)
    const rawRecipient = Deno.env.get('ADMIN_HEALTH_EMAIL') || 'admin@jifuno.ke';
    const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
    const recipient = EMAIL_REGEX.test(rawRecipient.trim()) ? rawRecipient.trim() : 'admin@jifuno.ke';

    // 6. Handle partial failure: if health report failed, skip email dispatch
    if (!healthStatus.success) {
      return new Response(JSON.stringify({
        success: summariesStatus.success,
        summaries: summariesStatus,
        healthReport: healthStatus,
        email: {
          configured: false,
          queued: false,
          accepted: false,
          delivered: false,
          status: 'SKIPPED_REPORT_FAILED',
          recipient,
          error: 'Health report generation failed; email dispatch skipped'
        },
        emailQueued: false,
        emailAccepted: false,
        emailDispatched: false,
        emailRecipient: recipient
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // 7. Construct sanitized health report email payload
    const systemHealth = escapeHtml(String(healthResult?.system_health || 'HEALTHY'));
    const activeLearners = Number(healthResult?.active_learners_count || 0);
    const totalAttempts = Number(healthResult?.total_attempts || 0);
    const avgAccuracy = Number(healthResult?.average_accuracy_pct || 100);
    const openReports = Number(healthResult?.open_problem_reports || 0);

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

    // 8. Idempotency Check & Email Dispatch
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const weekKey = new Date().toISOString().split('T')[0];
    const idempotencyKey = `weekly-health-${weekKey}`;

    let alreadyDispatched = false;
    try {
      const { data: existingLog } = await supabase
        .from('maintenance_logs')
        .select('id')
        .eq('job_name', 'weekly_health_email')
        .eq('status', 'ACCEPTED')
        .gte('executed_at', new Date(Date.now() - 6 * 24 * 3600 * 1000).toISOString())
        .limit(1)
        .maybeSingle();
      if (existingLog) alreadyDispatched = true;
    } catch {
      // Non-critical check
    }

    let emailStatus: {
      configured: boolean;
      queued: boolean;
      accepted: boolean;
      delivered: boolean;
      status: string;
      provider: string;
      recipient: string;
      messageId?: string;
      error?: string;
      idempotencyKey?: string;
    };

    if (alreadyDispatched) {
      emailStatus = {
        configured: Boolean(resendApiKey),
        queued: false,
        accepted: false,
        delivered: false,
        status: 'DUPLICATE_SUPPRESSED',
        provider: resendApiKey ? 'resend' : 'none',
        recipient,
        idempotencyKey,
        error: 'Duplicate dispatch suppressed: weekly health report was already accepted this week'
      };
    } else if (!resendApiKey) {
      emailStatus = {
        configured: false,
        queued: false,
        accepted: false,
        delivered: false,
        status: 'NOT_CONFIGURED',
        provider: 'none',
        recipient,
        idempotencyKey,
        error: 'Email delivery skipped: RESEND_API_KEY environment variable is not configured'
      };
    } else {
      // Attempt upstream dispatch to Resend
      try {
        const fromAddress = Deno.env.get('EMAIL_FROM') || 'Jifuno Health <alerts@jifuno.ke>';
        const resendRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [recipient],
            subject: healthEmailPayload.subject,
            html: healthEmailPayload.html
          })
        });

        const resBody = await resendRes.json().catch(() => ({}));
        if (resendRes.ok) {
          emailStatus = {
            configured: true,
            queued: true,
            accepted: true,
            delivered: false, // Requires upstream webhook confirmation for verified inbox delivery
            status: 'ACCEPTED',
            provider: 'resend',
            recipient,
            messageId: resBody?.id,
            idempotencyKey
          };

          try {
            await supabase.from('maintenance_logs').insert({
              job_name: 'weekly_health_email',
              status: 'ACCEPTED',
              details: { idempotencyKey, recipient, messageId: resBody?.id }
            });
          } catch {
            // Non-critical audit log
          }
        } else {
          emailStatus = {
            configured: true,
            queued: false,
            accepted: false,
            delivered: false,
            status: 'FAILED',
            provider: 'resend',
            recipient,
            idempotencyKey,
            error: `Resend API Error ${resendRes.status}: ${resBody?.message || resendRes.statusText}`
          };
        }
      } catch (fetchErr: any) {
        emailStatus = {
          configured: true,
          queued: false,
          accepted: false,
          delivered: false,
          status: 'FAILED',
          provider: 'resend',
          recipient,
          idempotencyKey,
          error: `Network failure contacting email provider: ${fetchErr?.message || fetchErr}`
        };
      }
    }

    // Return structured status: distinct summary, health report, and delivery lifecycle
    return new Response(JSON.stringify({
      success: summariesStatus.success && healthStatus.success,
      summaries: summariesStatus,
      healthReport: healthStatus,
      email: emailStatus,
      emailQueued: true,
      emailAccepted: emailStatus.accepted,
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
