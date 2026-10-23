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
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const supabase = createClient(supabaseUrl, supabaseKey);

    // 1. Run the core nightly maintenance stored procedure
    const { data, error } = await supabase.rpc('run_nightly_maintenance');

    if (error) {
      console.error('[Nightly Maintenance Error]:', error);
      return new Response(JSON.stringify({ success: false, error: error.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. 24-Month Inactive Learner Data Retention Cleanup (Kenya DPA 2019 compliance)
    const twentyFourMonthsAgo = new Date();
    twentyFourMonthsAgo.setMonth(twentyFourMonthsAgo.getMonth() - 24);

    let anonymizedCount = 0;
    try {
      const { data: inactiveProfiles, error: fetchErr } = await supabase
        .from('profiles')
        .select('id')
        .lt('updated_at', twentyFourMonthsAgo.toISOString());

      if (!fetchErr && Array.isArray(inactiveProfiles) && inactiveProfiles.length > 0) {
        anonymizedCount = inactiveProfiles.length;
        for (const p of inactiveProfiles) {
          await supabase
            .from('profiles')
            .update({
              display_name: 'Anonymized Learner',
              school_name: null,
              phone: null,
              parent_user_id: null
            })
            .eq('id', p.id);
        }
      }
    } catch (cleanupErr) {
      console.warn('[Nightly Maintenance] 24m inactive cleanup warning:', cleanupErr);
    }

    // Log counts only - never personal identifiable information
    console.log(`[Nightly Maintenance Completed]: 24-month inactive learners anonymized count = ${anonymizedCount}`);

    return new Response(JSON.stringify({
      success: true,
      result: data,
      inactiveLearnersAnonymizedCount: anonymizedCount
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
