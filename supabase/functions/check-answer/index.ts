import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { questionId, selectedAnswer, learnerId, timeMs, questionData } = await req.json();

    if (!questionId || selectedAnswer === undefined) {
      return new Response(JSON.stringify({ error: 'Missing questionId or selectedAnswer' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const supabase = createClient(supabaseUrl, supabaseKey);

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
    } else if (type === 'NUMBER_ENTRY' || type === 'KENYAN_MONEY') {
      const parseNum = (val: unknown): number => {
        if (typeof val === 'number') return val;
        const cleaned = String(val ?? '')
          .trim()
          .replace(/^(?:kes|ksh)\.?\s*/i, '')
          .replace(/,/g, '')
          .replace(/\s+/g, '')
          .replace(/%$/, '');
        if (!cleaned || !/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(cleaned)) return NaN;
        return Number(cleaned);
      };
      const actualNum = parseNum(selectedAnswer);
      const numericMeta = question.numericAnswer ?? question.numeric_answer ?? question.metadata?.numericAnswer;
      const acceptable = question.fill_blank_answers ?? question.fillBlankAnswers ?? [];
      if (numericMeta && typeof numericMeta.value === 'number' && !isNaN(actualNum)) {
        const tol = typeof numericMeta.tolerance === 'number' ? numericMeta.tolerance : 1e-9;
        isCorrect = Math.abs(actualNum - numericMeta.value) <= tol;
      } else if (Array.isArray(acceptable) && acceptable.length > 0) {
        const cleanRaw = String(selectedAnswer ?? '').trim().toLowerCase();
        isCorrect = acceptable.some((ans: unknown) => {
          if (String(ans).trim().toLowerCase() === cleanRaw) return true;
          const expectedNum = parseNum(ans);
          return !isNaN(actualNum) && !isNaN(expectedNum) && Math.abs(actualNum - expectedNum) <= 1e-9;
        });
      }
    } else if (type === 'ORDERING') {
      const expectedOrder = question.correct_order_ids ?? question.correctOrderIds ?? [];
      if (Array.isArray(selectedAnswer) && Array.isArray(expectedOrder) && expectedOrder.length > 0) {
        isCorrect =
          selectedAnswer.length === expectedOrder.length &&
          selectedAnswer.every((id: unknown, idx: number) => String(id) === String(expectedOrder[idx]));
      }
    }

    // Log attempt into attempts table
    if (learnerId) {
      await supabase.from('attempts').insert({
        learner_id: learnerId,
        question_id: questionId,
        is_correct: isCorrect,
        time_ms: timeMs || 0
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
    return new Response(JSON.stringify({ error: err.message || 'Server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
