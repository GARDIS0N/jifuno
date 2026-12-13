import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/**
 * Hardened server-side answer validation Edge Function (Phase 15).
 *
 * Security invariants:
 * - NEVER trusts client-supplied `questionData` or `learnerId`.
 * - Forwards the caller's Authorization JWT to `public.learner_submit_answer`
 *   so learner identity is derived strictly from `auth.uid()` in Postgres.
 * - Evaluates ONLY `PUBLISHED` questions privately inside the database.
 * - Enforces replay protection via `(sessionId, attemptNonce)`.
 * - Returns ONLY permitted post-submission feedback (no internal review metadata).
 */
serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { questionId, selectedAnswer, sessionId, attemptNonce, timeMs } = body ?? {};

    if (!questionId || selectedAnswer === undefined) {
      return new Response(JSON.stringify({ error: 'Missing questionId or selectedAnswer' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const authHeader = req.headers.get('Authorization') ?? '';

    // Caller-scoped Supabase client: auth.uid() inside learner_submit_answer is
    // strictly verified from the JWT (never from a client-supplied learnerId).
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: authHeader ? { Authorization: authHeader } : {},
      },
    });

    const { data, error } = await supabase.rpc('learner_submit_answer', {
      p_question_id: String(questionId),
      p_response: selectedAnswer,
      p_session_id: sessionId ? String(sessionId) : null,
      p_attempt_nonce: attemptNonce ? String(attemptNonce) : null,
      p_time_ms: typeof timeMs === 'number' && Number.isFinite(timeMs) ? Math.max(0, Math.round(timeMs)) : 0,
    });

    if (error) {
      const status = error.code === 'P0002' ? 404 : error.code === '42501' ? 403 : 400;
      return new Response(JSON.stringify({ error: error.message || 'Validation failed' }), {
        status,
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
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message || 'Server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
