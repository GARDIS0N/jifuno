import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

/**
 * Learner Edge Function: Check Question Answer & Log Attempt
 * 
 * Security Controls:
 * 1. Restricted CORS allowlist (jifuno.ke domains and local dev, zero wildcard *).
 * 2. Input validation for questionId and selectedAnswer.
 * 3. Fails closed with 500 if Supabase connection credentials are missing.
 * 4. Logs minimal learner attempt data (learner_id, question_id, is_correct, time_ms).
 */

const ALLOWED_ORIGINS = [
  'https://jifuno.ke',
  'https://www.jifuno.ke',
  'https://jifuno.vercel.app',
  'http://localhost:5173',
  'http://localhost:3000'
];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get('origin') || '';
  const isAllowed = ALLOWED_ORIGINS.includes(origin) || !origin;
  const allowOrigin = isAllowed && origin ? origin : 'https://jifuno.ke';

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };
}

serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  try {
    let payload: any;
    try {
      payload = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Malformed JSON payload' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const { questionId, selectedAnswer, learnerId, timeMs, questionData } = payload;

    if (!questionId || selectedAnswer === undefined) {
      return new Response(JSON.stringify({ error: 'Missing questionId or selectedAnswer' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = (Deno.env.get('SUPABASE_URL') ?? '').trim();
    const serviceRoleKey = (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '').trim();

    if (!supabaseUrl || !serviceRoleKey) {
      console.error('[check-answer] Configuration Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
      return new Response(JSON.stringify({ error: 'Database service not configured: SUPABASE_SERVICE_ROLE_KEY is required' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Retrieve question if not provided in payload
    let question = questionData;
    if (!question) {
      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .eq('id', questionId)
        .maybeSingle();
      if (!error && data) {
        question = data;
      }
    }

    if (!question) {
      return new Response(JSON.stringify({ error: 'Question not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Universal evaluation logic
    let isCorrect = false;
    const type = question.type;

    if (type === 'MULTIPLE_CHOICE' || type === 'SCENARIO' || type === 'IMAGE_LABEL' || type === 'LISTEN_CHOOSE') {
      const correctId = (question.correct_option_id || question.correctOptionId || '').toLowerCase().trim();
      const ansStr = String(selectedAnswer).toLowerCase().trim();
      isCorrect = Boolean(correctId && ansStr === correctId);
    } else if (type === 'TRUE_FALSE') {
      const expected = question.correct_boolean ?? question.correctBoolean;
      if (typeof selectedAnswer === 'boolean') {
        isCorrect = (selectedAnswer === expected);
      } else {
        const valStr = String(selectedAnswer).toLowerCase().trim();
        const boolVal = (valStr === 'true' || valStr === 'kweli' || valStr === 'ndiyo');
        isCorrect = (boolVal === expected);
      }
    } else if (type === 'MATCHING') {
      const pairs = question.matching_pairs ?? question.matchingPairs ?? [];
      if (Array.isArray(selectedAnswer) && selectedAnswer.length === pairs.length) {
        isCorrect = selectedAnswer.every((ans: any) => {
          return pairs.some((p: any) => {
            const pLeftId = p.leftId || p.left_id;
            const pRightId = p.rightId || p.right_id;
            return ans.leftId === pLeftId && ans.rightId === pRightId;
          });
        });
      }
    } else if (type === 'FILL_BLANK') {
      const acceptable = question.fill_blank_answers ?? question.fillBlankAnswers ?? [];
      const cleanAns = String(selectedAnswer).trim().toLowerCase();
      isCorrect = acceptable.some((ans: string) => String(ans).trim().toLowerCase() === cleanAns);
    }

    // Log attempt into attempts table
    if (learnerId) {
      await supabase.from('attempts').insert({
        learner_id: String(learnerId),
        question_id: questionId,
        is_correct: isCorrect,
        time_ms: typeof timeMs === 'number' ? Math.max(0, timeMs) : 0
      });
    }

    return new Response(
      JSON.stringify({
        isCorrect,
        questionId,
        explanation: question.explanation,
        socraticHint: question.socratic_hint ?? question.socraticHint,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
