-- ============================================================================
-- Milestone 11: Supabase Security Advisor Hardening (Staging-Only First)
-- Fixes:
--   1. rls_disabled_in_public (8 ERRORs): Enable RLS on public curriculum tables
--      with public read-only SELECT and admin-only writes.
--   2. security_definer_view (4 ERRORs): Switch admin analytics views to
--      security_invoker = true and revoke direct anon/authenticated SELECT
--      (access remains via SECURITY DEFINER get_admin_* RPCs).
--   3. materialized_view_in_api (1 WARN): Revoke anon/authenticated SELECT on
--      public.mv_question_failure_rates.
--   4. function_search_path_mutable (17 WARNs): Pin search_path = public, pg_temp
--      on all 17 flagged functions.
--   5. anon_security_definer_function_executable & maintenance-only grants:
--      Revoke anon EXECUTE on admin/mutation/maintenance SECURITY DEFINER RPCs
--      and revoke authenticated EXECUTE on cron-only/trigger-only functions.
-- ============================================================================

-- 1. Enable RLS on the 8 public curriculum taxonomy tables (public read, admin write)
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
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);

    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = tbl AND policyname = tbl || '_public_read'
    ) THEN
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR SELECT TO anon, authenticated USING (true);',
        tbl || '_public_read', tbl
      );
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = tbl AND policyname = tbl || '_admin_write'
    ) THEN
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());',
        tbl || '_admin_write', tbl
      );
    END IF;
  END LOOP;
END $$;

-- 2. Switch the 4 admin analytics views to security_invoker = true and revoke direct API SELECT
ALTER VIEW IF EXISTS public.view_lesson_completion_rates SET (security_invoker = true);
ALTER VIEW IF EXISTS public.view_daily_active_learners SET (security_invoker = true);
ALTER VIEW IF EXISTS public.view_open_problem_reports SET (security_invoker = true);
ALTER VIEW IF EXISTS public.view_question_failure_rates SET (security_invoker = true);

REVOKE ALL ON public.view_lesson_completion_rates FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.view_daily_active_learners FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.view_open_problem_reports FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.view_question_failure_rates FROM PUBLIC, anon, authenticated;

-- 3. Restrict materialized view mv_question_failure_rates from direct Data API access
REVOKE ALL ON public.mv_question_failure_rates FROM PUBLIC, anon, authenticated;

-- 4. Pin search_path = public, pg_temp on all 17 mutable-search-path functions
ALTER FUNCTION public.delete_learner_data(p_learner_id text) SET search_path = public, pg_temp;
ALTER FUNCTION public.generate_weekly_system_health_report() SET search_path = public, pg_temp;
ALTER FUNCTION public.get_admin_daily_active_learners(p_days integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_admin_lesson_completion_rates() SET search_path = public, pg_temp;
ALTER FUNCTION public.get_admin_open_reports() SET search_path = public, pg_temp;
ALTER FUNCTION public.get_admin_question_failure_rates(p_limit integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.handle_attempt_review_queue() SET search_path = public, pg_temp;
ALTER FUNCTION public.handle_reports_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.is_parent_of(child_uuid uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.merge_anonymous_progress(p_anon_learner_id text, p_target_learner_id text) SET search_path = public, pg_temp;
ALTER FUNCTION public.process_review_result(p_learner_id text, p_question_id text, p_is_correct boolean) SET search_path = public, pg_temp;
ALTER FUNCTION public.recommend_next_lesson(p_learner_id text, p_grade_id text) SET search_path = public, pg_temp;
ALTER FUNCTION public.resolve_problem_report(p_report_id uuid, p_status text) SET search_path = public, pg_temp;
ALTER FUNCTION public.run_nightly_maintenance() SET search_path = public, pg_temp;
ALTER FUNCTION public.run_weekly_summaries(p_target_week_start date) SET search_path = public, pg_temp;
ALTER FUNCTION public.validate_matching_pairs_integrity() SET search_path = public, pg_temp;
ALTER FUNCTION public.validate_question_integrity() SET search_path = public, pg_temp;

-- 5. Revoke anon EXECUTE on admin/mutation/maintenance SECURITY DEFINER functions
REVOKE EXECUTE ON FUNCTION public.admin_get_overview() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_search_users(p_query text, p_limit integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_admin_daily_active_learners(p_days integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_admin_lesson_completion_rates() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_admin_open_reports() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_admin_question_failure_rates(p_limit integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_system_health() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.resolve_problem_report(p_report_id uuid, p_status text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.delete_learner_data(p_learner_id text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.merge_anonymous_progress(p_anon_learner_id text, p_target_learner_id text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.can_publish_admin_content() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_admin_role(p_roles text[]) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_any_governance_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_content_reviewer_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_parent_of(child_uuid uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_parent_of_learner(p_learner_id text) FROM PUBLIC, anon;

-- Cron-only & trigger-only SECURITY DEFINER functions: service_role / postgres only (not anon or authenticated)
REVOKE EXECUTE ON FUNCTION public.run_nightly_maintenance() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.run_weekly_summaries(p_target_week_start date) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.generate_weekly_system_health_report() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.audit_admin_roles_changes() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.audit_game_settings_changes() FROM PUBLIC, anon, authenticated;
