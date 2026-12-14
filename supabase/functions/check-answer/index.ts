import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const ALLOWED_ORIGINS = new Set([
  'https://jifuno.com',
  'https://www.jifuno.com',
  'https://staging.jifuno.com',
  'https://jifuno.vercel.app',
  'http://localhost:5173',
  'http://localhost:5175',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5175',
]);

function buildCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') ?? '';
  const allowedOrigin = ALLOWED_ORIGINS.has(origin) ? origin : 'https://jifuno.com';
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

// Per-isolate sliding-window rate limiter (60 submissions / 60s per caller key)
const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 60;

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX) {
    rateBuckets.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return false;
}

/**
 * Hardened server-side answer validation Edge Function (Phase 17).
 *
 * Security invariants:
 * - Requires valid Authorization Bearer JWT (returns 401 otherwise).
 * - NEVER trusts client-supplied `questionData`, `learnerId`, `isCorrect`, or `points`.
 * - NEVER uses the service-role key; uses caller-scoped anon client + JWT.
 * - Requires non-null `sessionId` and `attemptNonce` (8-128 chars).
 * - Enforces per-caller sliding-window rate limiting (429 on abuse).
 * - Delegates strictly to `public.learner_submit_answer` RPC in Postgres.
 */
serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader.startsWith('Bearer ') || authHeader.length < 20) {
      return new Response(
        JSON.stringify({ error: 'Authentication required for server-verified grading.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const callerKey = req.headers.get('x-forwarded-for') || authHeader.slice(-24);
    if (isRateLimited(callerKey)) {
      return new Response(
        JSON.stringify({ error: 'Too many answer submissions. Please wait a moment.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON request body.', code: 'INVALID_JSON' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const { questionId, selectedAnswer, sessionId, attemptNonce, timeMs } = body ?? {};

    if (!questionId || selectedAnswer === undefined) {
      return new Response(JSON.stringify({ error: 'Missing questionId or selectedAnswer', code: 'INVALID_REQUEST' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const cleanSession = typeof sessionId === 'string' ? sessionId.trim() : '';
    const cleanNonce = typeof attemptNonce === 'string' ? attemptNonce.trim() : '';
    if (cleanSession.length < 8 || cleanSession.length > 128 || cleanNonce.length < 8 || cleanNonce.length > 128) {
      return new Response(
        JSON.stringify({ error: 'Valid sessionId and attemptNonce (8-128 chars) are required.', code: 'INVALID_SESSION_OR_NONCE' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (new TextEncoder().encode(JSON.stringify(selectedAnswer)).length > 4096) {
      return new Response(
        JSON.stringify({ error: 'Answer payload exceeds maximum allowed size.', code: 'PAYLOAD_TOO_LARGE' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data, error } = await supabase.rpc('learner_submit_answer', {
      p_question_id: String(questionId),
      p_response: selectedAnswer,
      p_session_id: cleanSession,
      p_attempt_nonce: cleanNonce,
      p_time_ms: typeof timeMs === 'number' && Number.isFinite(timeMs) ? Math.max(0, Math.round(timeMs)) : 0,
    });

    if (error) {
      if (error.code === 'P0002' || error.code === 'PT404') {
        return new Response(JSON.stringify({ error: 'Question is not available.', code: 'QUESTION_NOT_AVAILABLE' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (error.code === 'P0001') {
        return new Response(JSON.stringify({ error: 'Too many submissions. Please wait a moment and try again.', code: 'RATE_LIMIT_EXCEEDED' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (error.code === '42501') {
        return new Response(JSON.stringify({ error: 'Authentication required for server-verified grading.', code: 'FORBIDDEN' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (error.code === '22023') {
        return new Response(JSON.stringify({ error: 'Invalid answer submission.', code: 'INVALID_SUBMISSION' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ error: 'Unable to grade answer right now. Please try again.', code: 'GRADING_UNAVAILABLE' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(
      JSON.stringify({
        isCorrect: Boolean(data?.is_correct),
        questionId: data?.question_id ?? questionId,
        pointsAwarded: Number(data?.points_awarded ?? 0),
        isReplay: Boolean(data?.is_replay),
        explanation: data?.explanation ?? undefined,
        swahiliExplanation: data?.swahili_explanation ?? undefined,
        socraticHint: data?.hint ?? undefined,
        swahiliHint: data?.swahili_hint ?? undefined,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch {
    return new Response(JSON.stringify({ error: 'Unable to grade answer right now. Please try again.', code: 'SERVER_ERROR' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
