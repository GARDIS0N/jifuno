-- ============================================================================
-- Rollback for 20261214000001_staging_security_advisor_hardening.sql
-- ============================================================================

-- 1. Drop curriculum RLS policies & disable RLS (only if rolling back to prior state)
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'curriculum_frameworks',
    'education_stages',
    'grades',
    'learning_areas',
    'grade_learning_areas',
    'strands',
    'sub_strands',
    'learning_outcomes'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_public_read', tbl);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_admin_write', tbl);
    EXECUTE format('ALTER TABLE public.%I DISABLE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END $$;

-- 2. Restore prior view invoker mode
ALTER VIEW IF EXISTS public.view_lesson_completion_rates SET (security_invoker = false);
ALTER VIEW IF EXISTS public.view_daily_active_learners SET (security_invoker = false);
ALTER VIEW IF EXISTS public.view_open_problem_reports SET (security_invoker = false);
ALTER VIEW IF EXISTS public.view_question_failure_rates SET (security_invoker = false);

-- 3. Restore authenticated grants on RPCs if needed
GRANT EXECUTE ON FUNCTION public.admin_get_overview() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_search_users(p_query text, p_limit integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_daily_active_learners(p_days integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_lesson_completion_rates() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_open_reports() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_question_failure_rates(p_limit integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_system_health() TO authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_problem_report(p_report_id uuid, p_status text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_learner_data(p_learner_id text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.merge_anonymous_progress(p_anon_learner_id text, p_target_learner_id text) TO authenticated;
