import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';

/**
 * Privileged Administrative Edge Function: Weekly Summary & Platform Health
 *
 * Security & Reliability Controls:
 * 1. Restricted CORS allowlist for intended origins; wildcard (*) is strictly disallowed.
 * 2. Fails safely when required environment variables (CRON_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) are missing.
 * 3. Strictly uses SUPABASE_SERVICE_ROLE_KEY with zero fallback to anonymous client keys.
 * 4. Constant-time server-side authentication via Authorization: Bearer <CRON_SECRET> or x-cron-secret.
 * 5. Reports RPC failures accurately (success: false, HTTP 500) instead of returning overall success.
 * 6. Reports emailDispatched = true ONLY when a configured email provider confirms dispatch.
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

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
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
    console.error('[Weekly Summary] Configuration Error: CRON_SECRET is required.');
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Server configuration error: CRON_SECRET is required for scheduled weekly summary execution'
      }),
      {
        status: 500,
        headers: { ...cors.headers, 'Content-Type': 'application/json' }
      }
    );
  }

  // 2. Authenticate scheduler caller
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

    // 3. Fail safely: require SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (never fall back to anon key)
    if (!supabaseUrl || !serviceRoleKey) {
      console.error('[Weekly Summary] Configuration Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Server configuration error: SUPABASE_SERVICE_ROLE_KEY is required for privileged weekly summary generation'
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

    // 4. Generate weekly parent/teacher summaries
    const { data: summaryResult, error: summaryErr } = await supabase.rpc('run_weekly_summaries');
    if (summaryErr) {
      console.warn('[Weekly Summaries Warning]:', summaryErr.message);
    }
    const summariesStatus = {
      success: !summaryErr,
      data: summaryResult ?? null,
      error: summaryErr?.message
    };

    // 5. Generate weekly system health report
    const { data: healthResult, error: healthErr } = await supabase.rpc('generate_weekly_system_health_report');
    if (healthErr) {
      console.warn('[Weekly Health Report Warning]:', healthErr.message);
    }
    const healthStatus = {
      success: !healthErr,
      data: healthResult ?? null,
      error: healthErr?.message
    };

    // 6. Validate recipient address (server-controlled, strictly verified)
    const rawRecipient = Deno.env.get('ADMIN_HEALTH_EMAIL') || 'admin@jifuno.ke';
    const EMAIL_REGEX =
      /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
    const recipient = EMAIL_REGEX.test(rawRecipient.trim()) ? rawRecipient.trim() : 'admin@jifuno.ke';

    // 7. Report RPC failures accurately instead of returning overall success when required operations fail
    if (!healthStatus.success) {
      const rpcErrors = [
        !summariesStatus.success ? `run_weekly_summaries: ${summariesStatus.error}` : null,
        `generate_weekly_system_health_report: ${healthStatus.error}`
      ]
        .filter(Boolean)
        .join('; ');

      return new Response(
        JSON.stringify({
          success: false,
          error: `Required RPC operation failed (${rpcErrors})`,
          summaries: summariesStatus,
          healthReport: healthStatus,
          email: {
            configured: Boolean(Deno.env.get('RESEND_API_KEY')),
            queued: false,
            accepted: false,
            delivered: false,
            sent: false,
            status: 'SKIPPED_REPORT_FAILED',
            recipient,
            error: 'Health report generation failed; email dispatch skipped'
          },
          emailQueued: false,
          emailAccepted: false,
          emailDispatched: false,
          emailRecipient: recipient
        }),
        {
          status: 500,
          headers: { ...cors.headers, 'Content-Type': 'application/json' }
        }
      );
    }

    if (!summariesStatus.success) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Required RPC operation failed (run_weekly_summaries: ${summariesStatus.error})`,
          summaries: summariesStatus,
          healthReport: healthStatus,
          email: {
            configured: Boolean(Deno.env.get('RESEND_API_KEY')),
            queued: false,
            accepted: false,
            delivered: false,
            sent: false,
            status: 'SKIPPED_SUMMARIES_FAILED',
            recipient,
            error: 'Weekly summaries RPC failed; email dispatch skipped'
          },
          emailQueued: false,
          emailAccepted: false,
          emailDispatched: false,
          emailRecipient: recipient
        }),
        {
          status: 500,
          headers: { ...cors.headers, 'Content-Type': 'application/json' }
        }
      );
    }

    // 8. Construct sanitized health report email payload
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

    // 9. Idempotency Check & Honest Email Dispatch
    const resendApiKey = (Deno.env.get('RESEND_API_KEY') || '').trim();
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
      // Non-critical idempotency check
    }

    let emailStatus: {
      configured: boolean;
      queued: boolean;
      accepted: boolean;
      delivered: boolean;
      sent: boolean;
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
        sent: false,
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
        sent: false,
        status: 'NOT_CONFIGURED',
        provider: 'none',
        recipient,
        idempotencyKey,
        error: 'Email not sent: RESEND_API_KEY environment variable is not configured'
      };
    } else {
      // Attempt upstream dispatch to Resend
      try {
        const fromAddress = Deno.env.get('EMAIL_FROM') || 'Jifuno Health <alerts@jifuno.ke>';
        const resendRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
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
        if (resendRes.ok && resBody?.id) {
          emailStatus = {
            configured: true,
            queued: true,
            accepted: true,
            delivered: false,
            sent: true,
            status: 'ACCEPTED',
            provider: 'resend',
            recipient,
            messageId: String(resBody.id),
            idempotencyKey
          };

          try {
            await supabase.from('maintenance_logs').insert({
              job_name: 'weekly_health_email',
              status: 'ACCEPTED',
              details: { idempotencyKey, recipient, messageId: resBody.id }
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
            sent: false,
            status: 'FAILED',
            provider: 'resend',
            recipient,
            idempotencyKey,
            error: `Resend API Error ${resendRes.status}: ${resBody?.message || resendRes.statusText || 'Missing message ID'}`
          };
        }
      } catch (fetchErr: any) {
        emailStatus = {
          configured: true,
          queued: false,
          accepted: false,
          delivered: false,
          sent: false,
          status: 'FAILED',
          provider: 'resend',
          recipient,
          idempotencyKey,
          error: `Network failure contacting email provider: ${fetchErr?.message || fetchErr}`
        };
      }
    }

    // emailDispatched is true ONLY when a configured provider confirmed dispatch with a messageId
    const emailDispatched = Boolean(
      resendApiKey &&
      emailStatus.configured &&
      emailStatus.accepted &&
      emailStatus.provider === 'resend' &&
      emailStatus.messageId
    );
    const emailDispatchState = emailDispatched
      ? 'dispatched'
      : !resendApiKey || alreadyDispatched
        ? 'not_attempted'
        : 'failed';

    return new Response(
      JSON.stringify({
        success: summariesStatus.success && healthStatus.success,
        summaries: summariesStatus,
        healthReport: healthStatus,
        email: emailStatus,
        emailStatus: emailStatus.status,
        emailDispatchState,
        emailQueued: emailStatus.queued,
        emailAccepted: emailStatus.accepted,
        emailDispatched,
        emailRecipient: recipient,
        emailPayload: healthEmailPayload
      }),
      {
        status: 200,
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
