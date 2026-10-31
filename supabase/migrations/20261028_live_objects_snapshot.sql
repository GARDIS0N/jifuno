-- Snapshot of the live Supabase schema (public) taken 2026-10-28.
-- Source of truth for the 'jifuno' project. Reflects migrations applied directly in Supabase
-- that previously had no file in this repo. Functions, constraints, indexes, triggers and policies only;
-- table column definitions still need to be added (see PR notes).

-- ===== constraints =====
ALTER TABLE public.admin_roles ADD CONSTRAINT admin_roles_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.admin_roles ADD CONSTRAINT admin_roles_pkey PRIMARY KEY (user_id);

ALTER TABLE public.admin_roles ADD CONSTRAINT admin_roles_role_check CHECK ((role = ANY (ARRAY['super_admin'::text, 'content_editor'::text, 'support'::text])));

ALTER TABLE public.admin_roles ADD CONSTRAINT admin_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.admin_audit_log ADD CONSTRAINT admin_audit_log_pkey PRIMARY KEY (id);

ALTER TABLE public.parent_controls ADD CONSTRAINT parent_controls_daily_limit_minutes_check CHECK (((daily_limit_minutes IS NULL) OR ((daily_limit_minutes >= 5) AND (daily_limit_minutes <= 240))));

ALTER TABLE public.parent_controls ADD CONSTRAINT parent_controls_learner_id_fkey FOREIGN KEY (learner_id) REFERENCES profiles(id) ON DELETE CASCADE;

ALTER TABLE public.parent_controls ADD CONSTRAINT parent_controls_pkey PRIMARY KEY (learner_id);

ALTER TABLE public.attempts ADD CONSTRAINT attempts_pkey PRIMARY KEY (id);

ALTER TABLE public.attempts ADD CONSTRAINT attempts_question_id_fkey FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE;

ALTER TABLE public.skill_mastery ADD CONSTRAINT skill_mastery_mastery_percentage_check CHECK (((mastery_percentage >= 0) AND (mastery_percentage <= 100)));

ALTER TABLE public.skill_mastery ADD CONSTRAINT skill_mastery_pkey PRIMARY KEY (id);

ALTER TABLE public.skill_mastery ADD CONSTRAINT skill_mastery_status_check CHECK ((status = ANY (ARRAY['NEEDS_PRACTICE'::text, 'DEVELOPING'::text, 'PROFICIENT'::text, 'EXCEEDING'::text])));

ALTER TABLE public.skill_mastery ADD CONSTRAINT uq_learner_skill UNIQUE (learner_id, skill_id);

ALTER TABLE public._supabase_migrations ADD CONSTRAINT _supabase_migrations_pkey PRIMARY KEY (version);

ALTER TABLE public.family_rewards ADD CONSTRAINT family_rewards_badge_code_fkey FOREIGN KEY (badge_code) REFERENCES badges(code);

ALTER TABLE public.family_rewards ADD CONSTRAINT family_rewards_check CHECK ((((trigger_type = 'badge'::text) AND (badge_code IS NOT NULL)) OR ((trigger_type = ANY (ARRAY['streak_days'::text, 'xp'::text])) AND (trigger_value IS NOT NULL))));

ALTER TABLE public.family_rewards ADD CONSTRAINT family_rewards_learner_id_fkey FOREIGN KEY (learner_id) REFERENCES profiles(id) ON DELETE CASCADE;

ALTER TABLE public.family_rewards ADD CONSTRAINT family_rewards_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.family_rewards ADD CONSTRAINT family_rewards_pkey PRIMARY KEY (id);

ALTER TABLE public.family_rewards ADD CONSTRAINT family_rewards_title_check CHECK (((length(TRIM(BOTH FROM title)) >= 1) AND (length(TRIM(BOTH FROM title)) <= 80)));

ALTER TABLE public.family_rewards ADD CONSTRAINT family_rewards_trigger_type_check CHECK ((trigger_type = ANY (ARRAY['streak_days'::text, 'xp'::text, 'badge'::text])));

ALTER TABLE public.family_rewards ADD CONSTRAINT family_rewards_trigger_value_check CHECK (((trigger_value IS NULL) OR (trigger_value > 0)));

ALTER TABLE public.game_settings ADD CONSTRAINT game_settings_pkey PRIMARY KEY (key);

ALTER TABLE public.game_settings ADD CONSTRAINT game_settings_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.notification_campaigns ADD CONSTRAINT notification_campaigns_body_check CHECK (((length(body) >= 1) AND (length(body) <= 500)));

ALTER TABLE public.notification_campaigns ADD CONSTRAINT notification_campaigns_channel_check CHECK ((channel = ANY (ARRAY['push'::text, 'sms'::text])));

ALTER TABLE public.notification_campaigns ADD CONSTRAINT notification_campaigns_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.notification_campaigns ADD CONSTRAINT notification_campaigns_pkey PRIMARY KEY (id);

ALTER TABLE public.notification_campaigns ADD CONSTRAINT notification_campaigns_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'scheduled'::text, 'sent'::text, 'cancelled'::text])));

ALTER TABLE public.notification_campaigns ADD CONSTRAINT notification_campaigns_title_check CHECK (((length(TRIM(BOTH FROM title)) >= 1) AND (length(TRIM(BOTH FROM title)) <= 80)));

ALTER TABLE public.maintenance_logs ADD CONSTRAINT maintenance_logs_pkey PRIMARY KEY (id);

ALTER TABLE public.weekly_learner_summaries ADD CONSTRAINT uq_learner_week UNIQUE (learner_id, week_start_date);

ALTER TABLE public.weekly_learner_summaries ADD CONSTRAINT weekly_learner_summaries_parent_user_id_fkey FOREIGN KEY (parent_user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.weekly_learner_summaries ADD CONSTRAINT weekly_learner_summaries_pkey PRIMARY KEY (id);

ALTER TABLE public.learner_stats ADD CONSTRAINT learner_stats_pkey PRIMARY KEY (learner_id);

ALTER TABLE public.reports ADD CONSTRAINT reports_note_length CHECK ((length(note) <= 1000)) NOT VALID;

ALTER TABLE public.reports ADD CONSTRAINT reports_pkey PRIMARY KEY (id);

ALTER TABLE public.reports ADD CONSTRAINT reports_question_id_fkey FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE;

ALTER TABLE public.reports ADD CONSTRAINT reports_status_check CHECK ((status = ANY (ARRAY['OPEN'::text, 'INVESTIGATING'::text, 'RESOLVED'::text, 'DISMISSED'::text])));

ALTER TABLE public.questions ADD CONSTRAINT chk_fill_blank_answers CHECK (((type <> 'FILL_BLANK'::text) OR ((jsonb_typeof(fill_blank_answers) = 'array'::text) AND (jsonb_array_length(fill_blank_answers) >= 1))));

ALTER TABLE public.questions ADD CONSTRAINT chk_matching_pairs_count CHECK (((type <> 'MATCHING'::text) OR ((jsonb_typeof(matching_pairs) = 'array'::text) AND (jsonb_array_length(matching_pairs) >= 2))));

ALTER TABLE public.questions ADD CONSTRAINT chk_mcq_options_count CHECK (((type <> ALL (ARRAY['MULTIPLE_CHOICE'::text, 'IMAGE_LABEL'::text, 'LISTEN_CHOOSE'::text])) OR ((jsonb_typeof(options) = 'array'::text) AND (jsonb_array_length(options) >= 2) AND (correct_option_id IS NOT NULL) AND (length(TRIM(BOTH FROM correct_option_id)) > 0))));

ALTER TABLE public.questions ADD CONSTRAINT chk_prompt_not_empty CHECK ((length(TRIM(BOTH FROM prompt)) > 0));

ALTER TABLE public.questions ADD CONSTRAINT chk_true_false_boolean CHECK (((type <> 'TRUE_FALSE'::text) OR (correct_boolean IS NOT NULL)));

ALTER TABLE public.questions ADD CONSTRAINT chk_valid_question_type CHECK ((type = ANY (ARRAY['MULTIPLE_CHOICE'::text, 'TRUE_FALSE'::text, 'MATCHING'::text, 'ORDERING'::text, 'FILL_BLANK'::text, 'IMAGE_LABEL'::text, 'LISTEN_CHOOSE'::text, 'SCENARIO'::text])));

ALTER TABLE public.questions ADD CONSTRAINT questions_pkey PRIMARY KEY (id);

ALTER TABLE public.lesson_progress ADD CONSTRAINT lesson_progress_pkey PRIMARY KEY (id);

ALTER TABLE public.lesson_progress ADD CONSTRAINT lesson_progress_score_percentage_check CHECK (((score_percentage >= 0) AND (score_percentage <= 100)));

ALTER TABLE public.lesson_progress ADD CONSTRAINT lesson_progress_stars_check CHECK (((stars >= 0) AND (stars <= 3)));

ALTER TABLE public.lesson_progress ADD CONSTRAINT uq_learner_lesson UNIQUE (learner_id, lesson_id);

ALTER TABLE public.review_queue ADD CONSTRAINT review_queue_interval_days_check CHECK ((interval_days = ANY (ARRAY[1, 3, 7])));

ALTER TABLE public.review_queue ADD CONSTRAINT review_queue_pkey PRIMARY KEY (id);

ALTER TABLE public.review_queue ADD CONSTRAINT review_queue_question_id_fkey FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE;

ALTER TABLE public.review_queue ADD CONSTRAINT review_queue_status_check CHECK ((status = ANY (ARRAY['PENDING'::text, 'COMPLETED'::text, 'EXPIRED'::text])));

ALTER TABLE public.review_queue ADD CONSTRAINT uq_learner_question_review UNIQUE (learner_id, question_id);

ALTER TABLE public.profiles ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.profiles ADD CONSTRAINT profiles_parent_user_id_fkey FOREIGN KEY (parent_user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.profiles ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);

ALTER TABLE public.profiles ADD CONSTRAINT profiles_religious_stream_check CHECK ((religious_stream = ANY (ARRAY['CRE'::text, 'IRE'::text, 'HRE'::text])));

ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK ((role = ANY (ARRAY['learner'::text, 'parent'::text, 'teacher'::text, 'admin'::text])));

ALTER TABLE public.badges ADD CONSTRAINT badges_pkey PRIMARY KEY (code);

ALTER TABLE public.learner_badges ADD CONSTRAINT learner_badges_badge_code_fkey FOREIGN KEY (badge_code) REFERENCES badges(code) ON DELETE CASCADE;

ALTER TABLE public.learner_badges ADD CONSTRAINT learner_badges_pkey PRIMARY KEY (learner_id, badge_code);

ALTER TABLE public.onboarding_state ADD CONSTRAINT onboarding_data_size CHECK (((pg_column_size(data) < 8192) AND (pg_column_size(variant) < 2048)));

ALTER TABLE public.onboarding_state ADD CONSTRAINT onboarding_state_pkey PRIMARY KEY (learner_id);

ALTER TABLE public.analytics_events ADD CONSTRAINT analytics_events_name_check CHECK (((char_length(name) >= 1) AND (char_length(name) <= 64)));

ALTER TABLE public.analytics_events ADD CONSTRAINT analytics_events_pkey PRIMARY KEY (id);

ALTER TABLE public.analytics_events ADD CONSTRAINT analytics_events_props_check CHECK ((pg_column_size(props) < 2048));

ALTER TABLE public.parent_profiles ADD CONSTRAINT parent_profiles_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.parent_profiles ADD CONSTRAINT parent_profiles_phone_check CHECK ((phone ~ '^\+254[17][0-9]{8}$'::text));

ALTER TABLE public.parent_profiles ADD CONSTRAINT parent_profiles_pkey PRIMARY KEY (parent_id);

ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_pkey PRIMARY KEY (parent_id);

ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_plan_check CHECK ((plan = ANY (ARRAY['trial'::text, 'weekly'::text, 'monthly'::text])));

ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_status_check CHECK ((status = ANY (ARRAY['trialing'::text, 'active'::text, 'past_due'::text, 'expired'::text, 'cancelled'::text])));

ALTER TABLE public.mpesa_payments ADD CONSTRAINT mpesa_payments_amount_check CHECK ((amount > 0));

ALTER TABLE public.mpesa_payments ADD CONSTRAINT mpesa_payments_checkout_request_id_key UNIQUE (checkout_request_id);

ALTER TABLE public.mpesa_payments ADD CONSTRAINT mpesa_payments_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.mpesa_payments ADD CONSTRAINT mpesa_payments_pkey PRIMARY KEY (id);

ALTER TABLE public.mpesa_payments ADD CONSTRAINT mpesa_payments_plan_check CHECK ((plan = ANY (ARRAY['weekly'::text, 'monthly'::text])));

ALTER TABLE public.mpesa_payments ADD CONSTRAINT mpesa_payments_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'success'::text, 'failed'::text, 'cancelled'::text])));

ALTER TABLE public.parent_link_codes ADD CONSTRAINT parent_link_codes_pkey PRIMARY KEY (code);

ALTER TABLE public.parent_link_failures ADD CONSTRAINT parent_link_failures_pkey PRIMARY KEY (id);

ALTER TABLE public.telegram_subscribers ADD CONSTRAINT telegram_subscribers_grade_id_check CHECK ((grade_id = ANY (ARRAY['grade-3'::text, 'grade-4'::text, 'grade-5'::text, 'grade-6'::text])));

ALTER TABLE public.telegram_subscribers ADD CONSTRAINT telegram_subscribers_pkey PRIMARY KEY (chat_id);

ALTER TABLE public.telegram_polls ADD CONSTRAINT telegram_polls_chat_id_fkey FOREIGN KEY (chat_id) REFERENCES telegram_subscribers(chat_id) ON DELETE CASCADE;

ALTER TABLE public.telegram_polls ADD CONSTRAINT telegram_polls_pkey PRIMARY KEY (poll_id);

ALTER TABLE public.telegram_polls ADD CONSTRAINT telegram_polls_question_id_fkey FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE;

ALTER TABLE public.system_health ADD CONSTRAINT system_health_id_check CHECK ((id = 1));

ALTER TABLE public.system_health ADD CONSTRAINT system_health_pkey PRIMARY KEY (id);

-- ===== indexs =====
CREATE INDEX idx_admin_roles_created_by ON public.admin_roles USING btree (created_by);

CREATE INDEX admin_audit_log_created_idx ON public.admin_audit_log USING btree (created_at DESC);

CREATE INDEX idx_attempts_question_id ON public.attempts USING btree (question_id);

CREATE INDEX idx_attempts_created_at ON public.attempts USING btree (created_at);

CREATE INDEX idx_attempts_learner_id ON public.attempts USING btree (learner_id);

CREATE INDEX idx_attempts_q_correct ON public.attempts USING btree (question_id, is_correct);

CREATE INDEX idx_attempts_created_correct ON public.attempts USING btree (created_at, is_correct);

CREATE INDEX attempts_learner_created_idx ON public.attempts USING btree (learner_id, created_at DESC);

CREATE UNIQUE INDEX uq_learner_skill ON public.skill_mastery USING btree (learner_id, skill_id);

CREATE INDEX idx_skill_mastery_learner ON public.skill_mastery USING btree (learner_id);

CREATE INDEX idx_skill_mastery_status ON public.skill_mastery USING btree (learner_id, status);

CREATE INDEX idx_skill_mastery_learner_skill ON public.skill_mastery USING btree (learner_id, skill_id);

CREATE INDEX idx_skill_mastery_learner_pct ON public.skill_mastery USING btree (learner_id, mastery_percentage);

CREATE INDEX family_rewards_learner_idx ON public.family_rewards USING btree (learner_id) WHERE (achieved_at IS NULL);

CREATE INDEX idx_family_rewards_badge_code ON public.family_rewards USING btree (badge_code);

CREATE INDEX idx_family_rewards_parent_id ON public.family_rewards USING btree (parent_id);

CREATE INDEX idx_game_settings_updated_by ON public.game_settings USING btree (updated_by);

CREATE INDEX idx_notification_campaigns_created_by ON public.notification_campaigns USING btree (created_by);

CREATE UNIQUE INDEX idx_mv_qfr_id ON public.mv_question_failure_rates USING btree (question_id);

CREATE INDEX idx_maintenance_logs_job ON public.maintenance_logs USING btree (job_name, executed_at DESC);

CREATE INDEX idx_maint_logs_time ON public.maintenance_logs USING btree (executed_at DESC);

CREATE UNIQUE INDEX uq_learner_week ON public.weekly_learner_summaries USING btree (learner_id, week_start_date);

CREATE INDEX idx_weekly_summaries_learner ON public.weekly_learner_summaries USING btree (learner_id);

CREATE INDEX idx_weekly_summaries_parent ON public.weekly_learner_summaries USING btree (parent_user_id);

CREATE INDEX idx_wls_learner_week ON public.weekly_learner_summaries USING btree (learner_id, week_start_date DESC);

CREATE INDEX idx_reports_learner_id ON public.reports USING btree (learner_id);

CREATE INDEX idx_reports_status ON public.reports USING btree (status);

CREATE INDEX idx_reports_created_at ON public.reports USING btree (created_at DESC);

CREATE INDEX idx_reports_status_created ON public.reports USING btree (status, created_at DESC);

CREATE INDEX idx_reports_question ON public.reports USING btree (question_id);

CREATE INDEX idx_questions_sub_strand_id ON public.questions USING btree (sub_strand_id);

CREATE INDEX idx_questions_type ON public.questions USING btree (type);

CREATE INDEX idx_questions_content_status ON public.questions USING btree (content_status);

CREATE INDEX idx_questions_substrand_status ON public.questions USING btree (sub_strand_id, content_status);

CREATE INDEX idx_questions_grade_status ON public.questions USING btree (grade_id, content_status);

CREATE UNIQUE INDEX uq_learner_lesson ON public.lesson_progress USING btree (learner_id, lesson_id);

CREATE INDEX idx_lesson_progress_learner ON public.lesson_progress USING btree (learner_id);

CREATE INDEX idx_lesson_progress_grade_completed ON public.lesson_progress USING btree (learner_id, grade_id, completed);

CREATE INDEX idx_lesson_progress_lesson_completed ON public.lesson_progress USING btree (lesson_id, completed);

CREATE UNIQUE INDEX uq_learner_question_review ON public.review_queue USING btree (learner_id, question_id);

CREATE INDEX idx_review_queue_due ON public.review_queue USING btree (learner_id, next_review_at) WHERE (status = 'PENDING'::text);

CREATE INDEX idx_review_queue_status ON public.review_queue USING btree (learner_id, status);

CREATE INDEX idx_review_queue_question ON public.review_queue USING btree (question_id);

CREATE INDEX idx_review_queue_status_next ON public.review_queue USING btree (status, next_review_at);

CREATE INDEX idx_profiles_role ON public.profiles USING btree (role);

CREATE INDEX idx_profiles_parent ON public.profiles USING btree (parent_user_id);

CREATE INDEX idx_profiles_grade ON public.profiles USING btree (grade_id);

CREATE INDEX idx_profiles_religious_stream ON public.profiles USING btree (religious_stream);

CREATE INDEX idx_learner_badges_badge_code ON public.learner_badges USING btree (badge_code);

CREATE INDEX idx_analytics_name_time ON public.analytics_events USING btree (name, created_at DESC);

CREATE INDEX idx_analytics_learner ON public.analytics_events USING btree (learner_id, created_at DESC);

CREATE UNIQUE INDEX mpesa_payments_checkout_request_id_key ON public.mpesa_payments USING btree (checkout_request_id);

CREATE INDEX idx_mpesa_parent ON public.mpesa_payments USING btree (parent_id, created_at DESC);

CREATE INDEX idx_link_codes_learner ON public.parent_link_codes USING btree (learner_id);

CREATE INDEX idx_link_failures ON public.parent_link_failures USING btree (user_id, created_at DESC);

CREATE INDEX telegram_polls_chat_question_idx ON public.telegram_polls USING btree (chat_id, question_id);

CREATE INDEX idx_telegram_polls_question_id ON public.telegram_polls USING btree (question_id);

-- ===== functions =====
CREATE OR REPLACE FUNCTION public.parent_profiles_consent_stamp()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  new.updated_at := timezone('utc', now());
  if new.sms_consent and (tg_op = 'INSERT' or not old.sms_consent) then
    new.sms_consent_at := timezone('utc', now());
  elsif not new.sms_consent then
    new.sms_consent_at := null;
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.start_trial()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_end timestamptz := now() + interval '7 days';
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  insert into public.subscriptions (parent_id, plan, status, trial_ends_at)
  values (auth.uid(), 'trial', 'trialing', v_end)
  on conflict (parent_id) do nothing;
  if not found then
    return jsonb_build_object('started', false, 'reason', 'already_has_subscription');
  end if;
  return jsonb_build_object('started', true, 'trial_ends_at', v_end);
end $function$
;

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  return (
    coalesce(auth.jwt() ->> 'role', '') = 'service_role'
    or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
    or exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );
end $function$
;

CREATE OR REPLACE FUNCTION public.validate_question_integrity()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  matching_elem JSONB;
  option_found BOOLEAN := FALSE;
  elem JSONB;
  elem_idx INT := 1;
BEGIN
  -- A. For Multiple Choice / Scenario / Image Label / Listen Choose:
  -- 1) Options must be an array of >= 2 items
  -- 2) Every option must be an object with non-empty 'id' and 'text'
  -- 3) Answer key (correct_option_id) must strictly match an existing option id
  IF NEW.type IN ('MULTIPLE_CHOICE', 'SCENARIO', 'IMAGE_LABEL', 'LISTEN_CHOOSE') THEN
    IF jsonb_typeof(NEW.options) != 'array' OR jsonb_array_length(NEW.options) < 2 THEN
      RAISE EXCEPTION 'Question % validation failed: % must have at least 2 options.',
        NEW.id, NEW.type;
    END IF;

    FOR elem IN SELECT * FROM jsonb_array_elements(NEW.options)
    LOOP
      IF jsonb_typeof(elem) != 'object' THEN
        RAISE EXCEPTION 'Question % validation failed: option % is not a jsonb object.',
          NEW.id, elem_idx;
      END IF;

      IF elem->>'id' IS NULL OR LENGTH(TRIM(elem->>'id')) = 0 THEN
        RAISE EXCEPTION 'Question % validation failed: option % is missing a valid id.',
          NEW.id, elem_idx;
      END IF;

      IF elem->>'text' IS NULL OR LENGTH(TRIM(elem->>'text')) = 0 THEN
        RAISE EXCEPTION 'Question % validation failed: option % has empty text.',
          NEW.id, elem->>'id';
      END IF;

      IF elem->>'id' = NEW.correct_option_id THEN
        option_found := TRUE;
      END IF;

      elem_idx := elem_idx + 1;
    END LOOP;

    IF NOT option_found THEN
      RAISE EXCEPTION 'Question % validation failed: correct_option_id "%" does not exist in options array.',
        NEW.id, NEW.correct_option_id;
    END IF;
  END IF;

  -- B. For Matching Questions:
  -- Verify each pair has non-empty left_text (or leftText) and right_text (or rightText)
  IF NEW.type = 'MATCHING' THEN
    IF jsonb_typeof(NEW.matching_pairs) != 'array' OR jsonb_array_length(NEW.matching_pairs) < 2 THEN
      RAISE EXCEPTION 'Question % validation failed: MATCHING must have at least 2 pairs.',
        NEW.id;
    END IF;

    FOR matching_elem IN SELECT * FROM jsonb_array_elements(NEW.matching_pairs)
    LOOP
      IF COALESCE(matching_elem->>'left_text', matching_elem->>'leftText') IS NULL 
         OR LENGTH(TRIM(COALESCE(matching_elem->>'left_text', matching_elem->>'leftText'))) = 0 
         OR COALESCE(matching_elem->>'right_text', matching_elem->>'rightText') IS NULL 
         OR LENGTH(TRIM(COALESCE(matching_elem->>'right_text', matching_elem->>'rightText'))) = 0 THEN
        RAISE EXCEPTION 'Question % validation failed: matching_pair contains empty left_text/leftText or right_text/rightText: %',
          NEW.id, matching_elem;
      END IF;
    END LOOP;
  END IF;

  -- Update timestamp
  NEW.updated_at := TIMEZONE('utc'::text, NOW());
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.is_parent_of(child_uuid uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = child_uuid AND parent_user_id = auth.uid()
  );
END;
$function$
;

CREATE OR REPLACE FUNCTION public.health_check()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_status text := 'OK';
  v_issues jsonb := '[]'::jsonb;
  v_conns int;
  v_max int;
  v_db_mb numeric;
  v_last_nightly timestamptz;
  v_failed_jobs int := 0;
  v_open_reports int;
  v_prev text;
  v_result jsonb;
begin
  select count(*) into v_conns from pg_stat_activity where datname = current_database();
  select setting::int into v_max from pg_settings where name = 'max_connections';
  v_db_mb := round(pg_database_size(current_database()) / 1048576.0, 1);
  select count(*) into v_open_reports from public.reports where status = 'OPEN';
  select max(executed_at) into v_last_nightly from public.maintenance_logs
   where job_name = 'nightly_maintenance' and status = 'SUCCESS';

  begin
    select count(*) into v_failed_jobs from cron.job_run_details
     where status = 'failed' and start_time > now() - interval '1 hour'
       and command not like '%health_check%';
  exception when others then
    v_failed_jobs := 0;
  end;

  if v_conns > v_max * 0.8 then
    v_status := 'WARN';
    v_issues := v_issues || jsonb_build_array('connections above 80% of limit');
  end if;
  if v_db_mb > 400 then
    v_status := 'WARN';
    v_issues := v_issues || jsonb_build_array('database size above 400 MB');
  end if;
  if v_failed_jobs > 0 then
    v_status := 'WARN';
    v_issues := v_issues || jsonb_build_array(v_failed_jobs || ' scheduled job(s) failed in the last hour');
  end if;
  if v_last_nightly is not null and v_last_nightly < now() - interval '36 hours' then
    v_status := 'WARN';
    v_issues := v_issues || jsonb_build_array('nightly maintenance has not succeeded in 36 hours');
  end if;
  if v_open_reports > 25 then
    v_status := 'WARN';
    v_issues := v_issues || jsonb_build_array(v_open_reports || ' open question reports');
  end if;

  v_result := jsonb_build_object(
    'connections', v_conns, 'max_connections', v_max, 'db_size_mb', v_db_mb,
    'failed_jobs_1h', v_failed_jobs, 'open_reports', v_open_reports,
    'last_nightly_success', v_last_nightly, 'issues', v_issues);

  select status into v_prev from public.system_health where id = 1;
  insert into public.system_health (id, status, checked_at, details)
  values (1, v_status, now(), v_result)
  on conflict (id) do update set status = excluded.status, checked_at = excluded.checked_at, details = excluded.details;

  if v_prev is distinct from v_status then
    insert into public.maintenance_logs (job_name, status, details)
    values ('health_check', v_status, v_result);
  end if;

  return jsonb_build_object('status', v_status) || v_result;
end $function$
;

CREATE OR REPLACE FUNCTION public.get_system_health()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare r public.system_health%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Access denied: Admin role required.' using errcode = '42501';
  end if;
  select * into r from public.system_health where id = 1;
  return jsonb_build_object('status', r.status, 'checked_at', r.checked_at,
         'seconds_since_check', extract(epoch from (now() - r.checked_at))::int, 'details', r.details);
end $function$
;

CREATE OR REPLACE FUNCTION public.prune_old_data()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_events int; v_logs int; v_codes int; v_fail int;
begin
  delete from public.analytics_events where created_at < now() - interval '90 days';
  get diagnostics v_events = row_count;
  delete from public.maintenance_logs where job_name = 'health_check' and executed_at < now() - interval '30 days';
  get diagnostics v_logs = row_count;
  delete from public.parent_link_codes where expires_at < now() - interval '1 day';
  get diagnostics v_codes = row_count;
  delete from public.parent_link_failures where created_at < now() - interval '1 day';
  get diagnostics v_fail = row_count;
  begin
    delete from cron.job_run_details where end_time < now() - interval '7 days';
  exception when others then null;
  end;
  return jsonb_build_object('events', v_events, 'logs', v_logs, 'codes', v_codes, 'failures', v_fail);
end $function$
;

CREATE OR REPLACE FUNCTION public.handle_reports_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  NEW.updated_at = TIMEZONE('utc'::text, NOW());
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.get_admin_lesson_completion_rates()
 RETURNS TABLE(lesson_id text, total_learners integer, completed_count integer, completion_rate_pct numeric, avg_score_pct numeric, avg_stars numeric)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Admin role required.';
  END IF;

  RETURN QUERY
  SELECT 
    v.lesson_id::TEXT,
    v.total_learners,
    v.completed_count,
    v.completion_rate_pct,
    v.avg_score_pct,
    v.avg_stars
  FROM public.view_lesson_completion_rates v;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.mark_rewards_achieved_from_stats()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ begin begin update public.family_rewards r set achieved_at = timezone('utc', now()), updated_at = timezone('utc', now()) where r.learner_id::text = new.learner_id and r.achieved_at is null and ((r.trigger_type = 'streak_days' and new.current_streak >= r.trigger_value) or (r.trigger_type = 'xp' and new.xp >= r.trigger_value)); exception when others then raise warning 'mark_rewards_achieved_from_stats failed: %', sqlerrm; end; return new; end $function$
;

CREATE OR REPLACE FUNCTION public.mark_rewards_achieved_from_badge()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ begin begin update public.family_rewards r set achieved_at = timezone('utc', now()), updated_at = timezone('utc', now()) where r.learner_id::text = new.learner_id and r.achieved_at is null and r.trigger_type = 'badge' and r.badge_code = new.badge_code; exception when others then raise warning 'mark_rewards_achieved_from_badge failed: %', sqlerrm; end; return new; end $function$
;

CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_api boolean := coalesce(auth.jwt() ->> 'role', '') in ('anon', 'authenticated');
  v_link boolean := coalesce(current_setting('jifuno.allow_link', true), '') = '1';
begin
  if not v_api or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.role not in ('learner', 'parent') then
      raise exception 'Not allowed to create a profile with role %', new.role using errcode = '42501';
    end if;
    if new.parent_user_id is not null and not v_link then
      raise exception 'parent_user_id can only be set through redeem_parent_link_code' using errcode = '42501';
    end if;
  else
    if new.role is distinct from old.role then
      raise exception 'Not allowed to change role' using errcode = '42501';
    end if;
    if new.parent_user_id is distinct from old.parent_user_id and not v_link then
      raise exception 'parent_user_id can only be changed through redeem_parent_link_code' using errcode = '42501';
    end if;
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.validate_matching_pairs_integrity()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  elem JSONB;
BEGIN
  IF NEW.type = 'MATCHING' THEN
    IF NEW.matching_pairs IS NULL OR jsonb_typeof(NEW.matching_pairs) != 'array' OR jsonb_array_length(NEW.matching_pairs) < 2 THEN
      RAISE EXCEPTION 'MATCHING question % must have at least 2 matching pairs', NEW.id;
    END IF;

    FOR elem IN SELECT * FROM jsonb_array_elements(NEW.matching_pairs)
    LOOP
      IF elem->>'leftText' IS NULL OR LENGTH(TRIM(elem->>'leftText')) = 0 OR
         elem->>'rightText' IS NULL OR LENGTH(TRIM(elem->>'rightText')) = 0 THEN
        RAISE EXCEPTION 'MATCHING question % contains invalid pair: leftText and rightText must be non-empty', NEW.id;
      END IF;
    END LOOP;
  END IF;

  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.handle_attempt_review_queue()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NEW.is_correct = FALSE THEN
    INSERT INTO public.review_queue (
      learner_id,
      question_id,
      interval_days,
      next_review_at,
      consecutive_correct,
      status,
      updated_at
    )
    VALUES (
      NEW.learner_id,
      NEW.question_id,
      1,
      TIMEZONE('utc'::text, NOW()) + interval '1 day',
      0,
      'PENDING',
      TIMEZONE('utc'::text, NOW())
    )
    ON CONFLICT (learner_id, question_id) DO UPDATE SET
      interval_days = 1,
      next_review_at = TIMEZONE('utc'::text, NOW()) + interval '1 day',
      consecutive_correct = 0,
      status = 'PENDING',
      updated_at = TIMEZONE('utc'::text, NOW());
  END IF;
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.process_review_result(p_learner_id text, p_question_id text, p_is_correct boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_item public.review_queue%ROWTYPE;
  v_new_interval INTEGER;
  v_new_status TEXT := 'PENDING';
  v_next_review TIMESTAMPTZ;
BEGIN
  SELECT * INTO v_item
  FROM public.review_queue
  WHERE learner_id = p_learner_id AND question_id = p_question_id;

  IF NOT FOUND THEN
    IF NOT p_is_correct THEN
      INSERT INTO public.review_queue (learner_id, question_id, interval_days, next_review_at, status)
      VALUES (p_learner_id, p_question_id, 1, TIMEZONE('utc'::text, NOW()) + interval '1 day', 'PENDING')
      RETURNING * INTO v_item;
    END IF;
    RETURN jsonb_build_object('success', true, 'status', 'NEW_ENTRY');
  END IF;

  IF p_is_correct THEN
    IF v_item.interval_days = 1 THEN
      v_new_interval := 3;
      v_next_review := TIMEZONE('utc'::text, NOW()) + interval '3 days';
    ELSIF v_item.interval_days = 3 THEN
      v_new_interval := 7;
      v_next_review := TIMEZONE('utc'::text, NOW()) + interval '7 days';
    ELSE
      v_new_interval := 7;
      v_new_status := 'COMPLETED';
      v_next_review := TIMEZONE('utc'::text, NOW()) + interval '30 days';
    END IF;

    UPDATE public.review_queue SET
      interval_days = v_new_interval,
      next_review_at = v_next_review,
      times_reviewed = times_reviewed + 1,
      consecutive_correct = consecutive_correct + 1,
      last_reviewed_at = TIMEZONE('utc'::text, NOW()),
      status = v_new_status,
      updated_at = TIMEZONE('utc'::text, NOW())
    WHERE id = v_item.id;
  ELSE
    -- Reset on failure back to 1 day interval
    UPDATE public.review_queue SET
      interval_days = 1,
      next_review_at = TIMEZONE('utc'::text, NOW()) + interval '1 day',
      times_reviewed = times_reviewed + 1,
      consecutive_correct = 0,
      last_reviewed_at = TIMEZONE('utc'::text, NOW()),
      status = 'PENDING',
      updated_at = TIMEZONE('utc'::text, NOW())
    WHERE id = v_item.id;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'intervalDays', v_new_interval,
    'status', v_new_status,
    'nextReviewAt', v_next_review
  );
END;
$function$
;

CREATE OR REPLACE FUNCTION public.recommend_next_lesson(p_learner_id text, p_grade_id text DEFAULT 'grade-4'::text)
 RETURNS TABLE(recommended_lesson_id text, grade_id text, reason text)
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  -- Look for first uncompleted lesson in the learner's grade
  RETURN QUERY
  SELECT 
    lp.lesson_id AS recommended_lesson_id,
    p_grade_id AS grade_id,
    'UNCOMPLETED_IN_SEQUENCE'::TEXT AS reason
  FROM public.lesson_progress lp
  WHERE lp.learner_id = p_learner_id
    AND lp.grade_id = p_grade_id
    AND lp.completed = FALSE
  ORDER BY lp.last_attempted_at ASC
  LIMIT 1;

  IF NOT FOUND THEN
    -- Fallback default first lesson for grade
    RETURN QUERY
    SELECT 
      CASE p_grade_id
        WHEN 'grade-3' THEN 'quest-g3-math-counting'
        WHEN 'grade-4' THEN 'quest-g4-math-place-value'
        WHEN 'grade-5' THEN 'quest-g5-math-fractions'
        WHEN 'grade-6' THEN 'quest-g6-math-algebra'
        ELSE 'quest-g4-math-place-value'
      END AS recommended_lesson_id,
      p_grade_id AS grade_id,
      'FIRST_IN_CURRICULUM_GRADE'::TEXT AS reason;
  END IF;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.get_admin_open_reports()
 RETURNS TABLE(report_id text, question_id text, prompt text, question_type text, sub_strand_id text, learner_id text, note text, status text, created_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Admin role required.';
  END IF;

  RETURN QUERY
  SELECT 
    v.report_id::TEXT,
    v.question_id::TEXT,
    v.prompt::TEXT,
    v.question_type::TEXT,
    v.sub_strand_id::TEXT,
    v.learner_id::TEXT,
    v.note::TEXT,
    v.status::TEXT,
    v.created_at
  FROM public.view_open_problem_reports v;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.touch_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin new.updated_at := timezone('utc', now()); return new; end $function$
;

CREATE OR REPLACE FUNCTION public.handle_attempt_stats()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_today date := (now() at time zone 'Africa/Nairobi')::date;
  s public.learner_stats%rowtype;
  v_total int;
  v_xp_correct int;
  v_xp_wrong int;
begin
  begin
    select coalesce((select case when jsonb_typeof(value) = 'number' then floor((value #>> '{}')::numeric)::int end from public.game_settings where key = 'xp_correct'), 10),
           coalesce((select case when jsonb_typeof(value) = 'number' then floor((value #>> '{}')::numeric)::int end from public.game_settings where key = 'xp_wrong'), 2)
      into v_xp_correct, v_xp_wrong;

    insert into public.learner_stats (learner_id) values (new.learner_id) on conflict (learner_id) do nothing;
    select * into s from public.learner_stats where learner_id = new.learner_id for update;

    if s.last_active_date is distinct from v_today then
      if s.last_active_date = v_today - 1 then
        s.current_streak := s.current_streak + 1;
      elsif s.last_active_date = v_today - 2 and s.streak_freezes > 0 then
        s.current_streak := s.current_streak + 1;
        s.streak_freezes := s.streak_freezes - 1;
      else
        s.current_streak := 1;
      end if;
      if s.current_streak % 7 = 0 and s.streak_freezes < 2 then
        s.streak_freezes := s.streak_freezes + 1;
      end if;
      s.longest_streak := greatest(s.longest_streak, s.current_streak);
      s.last_active_date := v_today;
    end if;

    v_total := s.total_answers + 1;

    update public.learner_stats set
      xp = xp + case when new.is_correct then v_xp_correct else v_xp_wrong end,
      total_answers = v_total,
      correct_answers = correct_answers + case when new.is_correct then 1 else 0 end,
      current_streak = s.current_streak,
      longest_streak = s.longest_streak,
      streak_freezes = s.streak_freezes,
      last_active_date = s.last_active_date,
      updated_at = timezone('utc', now())
    where learner_id = new.learner_id;

    insert into public.learner_badges (learner_id, badge_code)
    select new.learner_id, b.code from public.badges b
     where b.code = 'first_answer'
        or (b.code = 'first_correct' and new.is_correct)
        or (b.code = 'streak_3'  and s.current_streak >= 3)
        or (b.code = 'streak_7'  and s.current_streak >= 7)
        or (b.code = 'streak_30' and s.current_streak >= 30)
        or (b.code = 'answers_100' and v_total >= 100)
    on conflict do nothing;
  exception when others then
    raise warning 'handle_attempt_stats failed for learner %: %', new.learner_id, sqlerrm;
  end;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.run_nightly_maintenance()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_expired_count INT := 0;
  v_result JSONB;
BEGIN
  -- 1. Refresh Materialized View
  BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_question_failure_rates;
  EXCEPTION WHEN OTHERS THEN
    -- Fallback to non-concurrent refresh if index is empty
    REFRESH MATERIALIZED VIEW public.mv_question_failure_rates;
  END;

  -- 2. Expire old review items pending for > 30 days
  WITH expired_rows AS (
    UPDATE public.review_queue
    SET status = 'EXPIRED',
        updated_at = TIMEZONE('utc'::text, NOW())
    WHERE status = 'PENDING'
      AND next_review_at < (TIMEZONE('utc'::text, NOW()) - INTERVAL '30 days')
    RETURNING id
  )
  SELECT COUNT(*) INTO v_expired_count FROM expired_rows;

  v_result := jsonb_build_object(
    'job', 'nightly_maintenance',
    'status', 'SUCCESS',
    'failure_rates_refreshed', true,
    'expired_review_items', v_expired_count,
    'executed_at', TIMEZONE('utc'::text, NOW())
  );

  -- 3. Audit log
  INSERT INTO public.maintenance_logs(job_name, status, details)
  VALUES ('nightly_maintenance', 'SUCCESS', v_result);

  RETURN v_result;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.run_weekly_summaries(p_target_week_start date DEFAULT NULL::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_week_start date := coalesce(p_target_week_start, (current_date - interval '7 days')::date);
  v_week_end date := (v_week_start + interval '6 days')::date;
  v_processed int := 0;
  r record;
  v_lessons int; v_mins int; v_attempts int; v_correct int; v_acc numeric;
  v_weak jsonb; v_strong jsonb; v_parent uuid;
begin
  for r in
    select distinct learner_id from public.attempts
     where created_at >= v_week_start and created_at < (v_week_end + 1)
  loop
    select count(*) into v_lessons from public.lesson_progress
     where learner_id = r.learner_id and completed = true
       and completed_at >= v_week_start and completed_at < (v_week_end + 1);

    select coalesce(round(sum(time_ms) / 60000.0)::int, 0), count(*)::int,
           coalesce(sum(case when is_correct then 1 else 0 end), 0)::int
      into v_mins, v_attempts, v_correct
      from public.attempts
     where learner_id = r.learner_id
       and created_at >= v_week_start and created_at < (v_week_end + 1);

    v_acc := case when v_attempts > 0 then round(v_correct::numeric / v_attempts * 100.0, 1) else 0.0 end;

    select coalesce(jsonb_agg(t), '[]'::jsonb) into v_weak from (
      select coalesce(q.sub_strand_id, 'General') as topic, count(*)::int as attempts,
             round(sum(case when a.is_correct then 1 else 0 end)::numeric / count(*) * 100.0, 1) as accuracy_pct
        from public.attempts a left join public.questions q on a.question_id = q.id
       where a.learner_id = r.learner_id and a.created_at >= v_week_start and a.created_at < (v_week_end + 1)
       group by q.sub_strand_id
      having sum(case when a.is_correct then 1 else 0 end)::numeric / count(*) < 0.65
       order by accuracy_pct asc limit 3) t;

    select coalesce(jsonb_agg(t), '[]'::jsonb) into v_strong from (
      select coalesce(q.sub_strand_id, 'General') as topic, count(*)::int as attempts,
             round(sum(case when a.is_correct then 1 else 0 end)::numeric / count(*) * 100.0, 1) as accuracy_pct
        from public.attempts a left join public.questions q on a.question_id = q.id
       where a.learner_id = r.learner_id and a.created_at >= v_week_start and a.created_at < (v_week_end + 1)
       group by q.sub_strand_id
      having sum(case when a.is_correct then 1 else 0 end)::numeric / count(*) >= 0.75
       order by accuracy_pct desc limit 3) t;

    select parent_user_id into v_parent from public.profiles where id::text = r.learner_id limit 1;

    insert into public.weekly_learner_summaries (learner_id, parent_user_id, week_start_date, week_end_date,
      lessons_completed, total_time_minutes, total_attempts, accuracy_percentage, weak_topics, strong_topics)
    values (r.learner_id, v_parent, v_week_start, v_week_end, v_lessons, v_mins, v_attempts, v_acc, v_weak, v_strong)
    on conflict (learner_id, week_start_date) do update set
      parent_user_id = excluded.parent_user_id,
      lessons_completed = excluded.lessons_completed,
      total_time_minutes = excluded.total_time_minutes,
      total_attempts = excluded.total_attempts,
      accuracy_percentage = excluded.accuracy_percentage,
      weak_topics = excluded.weak_topics,
      strong_topics = excluded.strong_topics;

    v_processed := v_processed + 1;
  end loop;

  insert into public.maintenance_logs(job_name, status, details)
  values ('weekly_summaries', 'SUCCESS', jsonb_build_object('week_start', v_week_start,
          'week_end', v_week_end, 'learners_processed', v_processed));

  return jsonb_build_object('job', 'weekly_summaries', 'status', 'SUCCESS', 'week_start', v_week_start,
                            'week_end', v_week_end, 'summaries_generated', v_processed);
end $function$
;

CREATE OR REPLACE FUNCTION public.generate_weekly_system_health_report()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_week_start TIMESTAMPTZ := NOW() - INTERVAL '7 days';
  v_total_attempts INT := 0;
  v_success_rate NUMERIC := 0.0;
  v_active_learners INT := 0;
  v_open_reports INT := 0;
  v_high_failure_questions JSONB;
  v_system_health TEXT := 'HEALTHY';
  v_result JSONB;
BEGIN
  -- 1. Total attempts and success rate
  SELECT 
    COUNT(*)::INT,
    ROUND((SUM(CASE WHEN is_correct THEN 1 ELSE 0 END)::NUMERIC / NULLIF(COUNT(*), 0) * 100.0), 1)
  INTO v_total_attempts, v_success_rate
  FROM public.attempts
  WHERE created_at >= v_week_start;

  -- 2. Active learners count
  SELECT COUNT(DISTINCT learner_id)::INT INTO v_active_learners
  FROM public.attempts
  WHERE created_at >= v_week_start;

  -- 3. Open problem reports
  SELECT COUNT(*)::INT INTO v_open_reports
  FROM public.reports
  WHERE status = 'OPEN';

  -- 4. Top 3 highest failure questions
  SELECT COALESCE(jsonb_agg(sub), '[]'::jsonb)
  INTO v_high_failure_questions
  FROM (
    SELECT 
      a.question_id,
      COALESCE(q.prompt, a.question_id) AS prompt,
      ROUND((SUM(CASE WHEN NOT a.is_correct THEN 1 ELSE 0 END)::NUMERIC / COUNT(*) * 100.0), 1) AS failure_rate_pct,
      COUNT(*)::INT AS attempts
    FROM public.attempts a
    LEFT JOIN public.questions q ON a.question_id = q.id
    WHERE a.created_at >= v_week_start
    GROUP BY a.question_id, q.prompt
    HAVING COUNT(*) >= 5 AND (SUM(CASE WHEN NOT a.is_correct THEN 1 ELSE 0 END)::NUMERIC / COUNT(*)) >= 0.50
    ORDER BY failure_rate_pct DESC
    LIMIT 3
  ) sub;

  -- Determine health status
  IF v_open_reports > 10 OR (jsonb_array_length(v_high_failure_questions) > 5) THEN
    v_system_health := 'ACTION_REQUIRED';
  ELSE
    v_system_health := 'HEALTHY';
  END IF;

  v_result := jsonb_build_object(
    'generated_at', TIMEZONE('utc'::text, NOW()),
    'system_health', v_system_health,
    'window_days', 7,
    'total_attempts', v_total_attempts,
    'average_accuracy_pct', COALESCE(v_success_rate, 100.0),
    'active_learners_count', v_active_learners,
    'open_problem_reports', v_open_reports,
    'high_failure_questions', v_high_failure_questions,
    'subject_line', 'Jifuno Weekly Platform Health: ' || v_system_health || ' (' || v_active_learners || ' active learners)'
  );

  -- Audit log
  INSERT INTO public.maintenance_logs(job_name, status, details)
  VALUES ('system_health_report', 'SUCCESS', v_result);

  RETURN v_result;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.delete_learner_data(p_learner_id text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_target_id TEXT;
BEGIN
  -- If admin provided target, allow; otherwise delete caller's own data
  IF public.is_admin() AND p_learner_id IS NOT NULL THEN
    v_target_id := p_learner_id;
  ELSE
    v_target_id := auth.uid()::text;
  END IF;

  IF v_target_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated or missing target learner ID for data deletion.';
  END IF;

  -- Purge all learner data across tables
  DELETE FROM public.attempts WHERE learner_id = v_target_id;
  DELETE FROM public.review_queue WHERE learner_id = v_target_id;
  DELETE FROM public.skill_mastery WHERE learner_id = v_target_id;
  DELETE FROM public.lesson_progress WHERE learner_id = v_target_id;
  DELETE FROM public.reports WHERE learner_id = v_target_id;
  DELETE FROM public.profiles WHERE id::text = v_target_id;

  RETURN jsonb_build_object(
    'success', true,
    'deleted_learner_id', v_target_id,
    'message', 'All learner data permanently deleted.',
    'deleted_at', TIMEZONE('utc'::text, NOW())
  );
END;
$function$
;

CREATE OR REPLACE FUNCTION public.merge_anonymous_progress(p_anon_learner_id text, p_target_learner_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if p_anon_learner_id is null or p_target_learner_id is null then
    raise exception 'Both p_anon_learner_id and p_target_learner_id are required.';
  end if;
  if p_anon_learner_id = p_target_learner_id then
    raise exception 'Source and target must differ.';
  end if;
  if auth.uid() is null or (p_target_learner_id <> auth.uid()::text and not public.is_admin()) then
    raise exception 'Access denied: you can only merge progress into your own account.' using errcode = '42501';
  end if;

  update public.attempts set learner_id = p_target_learner_id where learner_id = p_anon_learner_id;

  delete from public.review_queue
   where learner_id = p_anon_learner_id
     and question_id in (select question_id from public.review_queue where learner_id = p_target_learner_id);
  update public.review_queue set learner_id = p_target_learner_id where learner_id = p_anon_learner_id;

  update public.lesson_progress target
     set completed = target.completed or anon.completed,
         stars = greatest(target.stars, anon.stars),
         score_percentage = greatest(target.score_percentage, anon.score_percentage),
         attempts_count = target.attempts_count + anon.attempts_count,
         last_attempted_at = greatest(target.last_attempted_at, anon.last_attempted_at)
    from public.lesson_progress anon
   where anon.learner_id = p_anon_learner_id
     and target.learner_id = p_target_learner_id
     and target.lesson_id = anon.lesson_id;
  delete from public.lesson_progress
   where learner_id = p_anon_learner_id
     and lesson_id in (select lesson_id from public.lesson_progress where learner_id = p_target_learner_id);
  update public.lesson_progress set learner_id = p_target_learner_id where learner_id = p_anon_learner_id;

  update public.skill_mastery target
     set mastery_percentage = greatest(target.mastery_percentage, anon.mastery_percentage),
         total_attempts = target.total_attempts + anon.total_attempts,
         correct_attempts = target.correct_attempts + anon.correct_attempts,
         last_practiced_at = greatest(target.last_practiced_at, anon.last_practiced_at)
    from public.skill_mastery anon
   where anon.learner_id = p_anon_learner_id
     and target.learner_id = p_target_learner_id
     and target.skill_id = anon.skill_id;
  delete from public.skill_mastery
   where learner_id = p_anon_learner_id
     and skill_id in (select skill_id from public.skill_mastery where learner_id = p_target_learner_id);
  update public.skill_mastery set learner_id = p_target_learner_id where learner_id = p_anon_learner_id;

  return jsonb_build_object('success', true, 'merged_from', p_anon_learner_id,
                            'merged_to', p_target_learner_id, 'merged_at', timezone('utc', now()));
end $function$
;

CREATE OR REPLACE FUNCTION public.resolve_problem_report(p_report_id uuid, p_status text DEFAULT 'RESOLVED'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Admin role required.';
  END IF;

  UPDATE public.reports
  SET status = p_status,
      updated_at = TIMEZONE('utc'::text, NOW())
  WHERE id = p_report_id;

  RETURN jsonb_build_object(
    'success', true,
    'report_id', p_report_id,
    'status', p_status,
    'resolved_at', TIMEZONE('utc'::text, NOW())
  );
END;
$function$
;

CREATE OR REPLACE FUNCTION public.get_admin_daily_active_learners(p_days integer DEFAULT 30)
 RETURNS TABLE(activity_date date, active_learners_count integer, total_attempts integer, success_rate_pct numeric)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Admin role required.';
  END IF;

  RETURN QUERY
  SELECT 
    v.activity_date,
    v.active_learners_count,
    v.total_attempts,
    v.success_rate_pct
  FROM public.view_daily_active_learners v
  LIMIT p_days;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.get_admin_question_failure_rates(p_limit integer DEFAULT 50)
 RETURNS TABLE(question_id text, prompt text, question_type text, sub_strand_id text, difficulty text, total_attempts integer, failed_attempts integer, failure_rate_pct numeric, avg_time_ms integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Admin role required.';
  END IF;

  RETURN QUERY
  SELECT 
    v.question_id::TEXT,
    v.prompt::TEXT,
    v.question_type::TEXT,
    v.sub_strand_id::TEXT,
    v.difficulty::TEXT,
    v.total_attempts,
    v.failed_attempts,
    v.failure_rate_pct,
    v.avg_time_ms
  FROM public.view_question_failure_rates v
  LIMIT p_limit;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.pick_telegram_question(p_chat_id bigint)
 RETURNS SETOF questions
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select q.*
  from public.questions q
  join public.telegram_subscribers s on s.chat_id = p_chat_id
  where q.grade_id = s.grade_id
    and q.content_status = 'PUBLISHED'
    and q.type in ('MULTIPLE_CHOICE', 'TRUE_FALSE')
    and length(q.prompt) <= 300
    and not exists (
      select 1 from public.telegram_polls p
      where p.chat_id = p_chat_id and p.question_id = q.id
    )
  order by random()
  limit 1;
$function$
;

CREATE OR REPLACE FUNCTION public.record_telegram_answer(p_poll_id text, p_user_id bigint, p_option integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  v_poll public.telegram_polls%rowtype;
  v_sub public.telegram_subscribers%rowtype;
  v_today date := (now() at time zone 'Africa/Nairobi')::date;
  v_correct boolean;
  v_first_today boolean;
  v_streak int;
  v_answered int;
  v_correct_total int;
begin
  select * into v_poll
  from public.telegram_polls
  where poll_id = p_poll_id and chat_id = p_user_id and not answered
  for update;
  if not found then return null; end if;

  select * into v_sub from public.telegram_subscribers where chat_id = p_user_id for update;
  if not found then return null; end if;

  v_correct := (p_option = v_poll.correct_index);
  v_first_today := v_sub.last_answered_date is distinct from v_today;

  if v_first_today then
    v_streak := case when v_sub.last_answered_date = v_today - 1 then v_sub.streak + 1 else 1 end;
  else
    v_streak := v_sub.streak;
  end if;

  v_answered := v_sub.answered_total + 1;
  v_correct_total := v_sub.correct_total + (case when v_correct then 1 else 0 end);

  update public.telegram_polls set answered = true where poll_id = p_poll_id;

  update public.telegram_subscribers
  set streak = v_streak,
      best_streak = greatest(best_streak, v_streak),
      answered_total = v_answered,
      correct_total = v_correct_total,
      last_answered_date = v_today
  where chat_id = p_user_id;

  return jsonb_build_object(
    'correct', v_correct,
    'streak', v_streak,
    'first_today', v_first_today,
    'answered_total', v_answered,
    'correct_total', v_correct_total
  );
end;
$function$
;

CREATE OR REPLACE FUNCTION public.is_parent_of_learner(p_learner_id text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select exists (
    select 1 from public.profiles
     where id::text = p_learner_id and parent_user_id = auth.uid()
  );
$function$
;

CREATE OR REPLACE FUNCTION public.create_parent_link_code()
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
  v_code text := '';
  i int;
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  delete from public.parent_link_codes where learner_id = auth.uid()::text and redeemed_at is null;
  loop
    v_bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    v_code := '';
    for i in 0..5 loop
      v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, i) % 32) + 1, 1);
    end loop;
    begin
      insert into public.parent_link_codes (code, learner_id, expires_at)
      values (v_code, auth.uid()::text, now() + interval '15 minutes');
      exit;
    exception when unique_violation then
      null;
    end;
  end loop;
  return v_code;
end $function$
;

CREATE OR REPLACE FUNCTION public.redeem_parent_link_code(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_row public.parent_link_codes%rowtype;
  v_existing uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if (select count(*) from public.parent_link_failures
       where user_id = auth.uid() and created_at > now() - interval '10 minutes') >= 5 then
    return jsonb_build_object('linked', false, 'reason', 'too_many_attempts');
  end if;

  select * into v_row from public.parent_link_codes
   where code = upper(trim(p_code)) and redeemed_at is null and expires_at > now()
   for update;
  if not found then
    insert into public.parent_link_failures (user_id) values (auth.uid());
    return jsonb_build_object('linked', false, 'reason', 'invalid_or_expired');
  end if;
  if v_row.learner_id = auth.uid()::text then
    return jsonb_build_object('linked', false, 'reason', 'cannot_link_to_self');
  end if;

  select parent_user_id into v_existing from public.profiles where id::text = v_row.learner_id;
  if not found then
    return jsonb_build_object('linked', false, 'reason', 'learner_not_found');
  end if;
  if v_existing is not null and v_existing <> auth.uid() then
    return jsonb_build_object('linked', false, 'reason', 'already_linked');
  end if;

  perform set_config('jifuno.allow_link', '1', true);
  update public.profiles set parent_user_id = auth.uid() where id::text = v_row.learner_id;
  perform set_config('jifuno.allow_link', '0', true);
  update public.parent_link_codes set redeemed_at = now() where code = v_row.code;

  return jsonb_build_object('linked', true, 'learner_id', v_row.learner_id);
end $function$
;

CREATE OR REPLACE FUNCTION public.has_active_subscription(p_parent uuid DEFAULT auth.uid())
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select exists (
    select 1 from public.subscriptions
     where parent_id = p_parent
       and ((status = 'active' and current_period_end > now())
         or (status = 'trialing' and trial_ends_at > now()))
  );
$function$
;

CREATE OR REPLACE FUNCTION public.has_admin_role(p_roles text[])
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ select exists (select 1 from public.admin_roles where user_id = (select auth.uid()) and (role = 'super_admin' or role = any (p_roles))) or (public.is_admin() and not exists (select 1 from public.admin_roles where user_id = (select auth.uid()))); $function$
;

CREATE OR REPLACE FUNCTION public.parent_get_children_overview()
 RETURNS TABLE(child_id uuid, display_name text, grade_id text, avatar text, xp integer, current_streak integer, longest_streak integer, last_active_date date, minutes_this_week integer, lessons_this_week integer, accuracy_this_week numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ select p.id, p.display_name, p.grade_id, p.avatar, coalesce(s.xp, 0), coalesce(s.current_streak, 0), coalesce(s.longest_streak, 0), s.last_active_date, coalesce((select round(sum(a.time_ms) / 60000.0)::int from public.attempts a where a.learner_id = p.id::text and a.created_at >= now() - interval '7 days'), 0), coalesce((select count(*)::int from public.lesson_progress lp where lp.learner_id = p.id::text and lp.completed and lp.completed_at >= now() - interval '7 days'), 0), coalesce((select round(100.0 * avg(case when a.is_correct then 1 else 0 end), 1) from public.attempts a where a.learner_id = p.id::text and a.created_at >= now() - interval '7 days'), 0) from public.profiles p left join public.learner_stats s on s.learner_id = p.id::text where p.parent_user_id = (select auth.uid()) order by p.created_at; $function$
;

CREATE OR REPLACE FUNCTION public.parent_get_child_subject_progress(p_child uuid)
 RETURNS TABLE(learning_area_id text, avg_mastery numeric, skills_total integer, skills_needing_practice integer, weakest_skills jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ select sm.learning_area_id, round(avg(sm.mastery_percentage), 1), count(*)::int, (count(*) filter (where sm.status = 'NEEDS_PRACTICE'))::int, coalesce((select jsonb_agg(jsonb_build_object('skill_id', w.skill_id, 'title', w.skill_title, 'mastery', w.mastery_percentage)) from (select x.skill_id, x.skill_title, x.mastery_percentage from public.skill_mastery x where x.learner_id = p_child::text and x.learning_area_id = sm.learning_area_id and x.status = 'NEEDS_PRACTICE' order by x.mastery_percentage limit 3) w), '[]'::jsonb) from public.skill_mastery sm where sm.learner_id = p_child::text and (public.is_parent_of(p_child) or public.is_admin()) group by sm.learning_area_id order by 2; $function$
;

CREATE OR REPLACE FUNCTION public.get_my_today_minutes()
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ select coalesce(round(sum(time_ms) / 60000.0)::int, 0) from public.attempts where learner_id = (select auth.uid())::text and created_at >= (date_trunc('day', now() at time zone 'Africa/Nairobi') at time zone 'Africa/Nairobi'); $function$
;

CREATE OR REPLACE FUNCTION public.admin_search_users(p_query text, p_limit integer DEFAULT 20)
 RETURNS TABLE(user_id uuid, role text, display_name text, grade_id text, parent_user_id uuid, email text, created_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
begin if not public.has_admin_role(array['support']) then raise exception 'Access denied: support role required.' using errcode = '42501'; end if; if p_query is null or length(trim(p_query)) < 3 then raise exception 'Search text must be at least 3 characters.' using errcode = '22023'; end if; insert into public.admin_audit_log (actor_id, action, entity, details) values ((select auth.uid()), 'user.search', 'user', jsonb_build_object('query', trim(p_query))); return query select p.id, p.role, p.display_name, p.grade_id, p.parent_user_id, u.email::text, p.created_at from public.profiles p join auth.users u on u.id = p.id where p.display_name ilike '%' || trim(p_query) || '%' or u.email ilike '%' || trim(p_query) || '%' order by p.created_at desc limit least(coalesce(p_limit, 20), 50); end $function$
;

CREATE OR REPLACE FUNCTION public.admin_get_overview()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ declare v_today timestamptz := (date_trunc('day', now() at time zone 'Africa/Nairobi') at time zone 'Africa/Nairobi'); begin if not public.is_admin() then raise exception 'Access denied: Admin role required.' using errcode = '42501'; end if; return jsonb_build_object('learners', (select count(*) from public.profiles where role = 'learner'), 'parents', (select count(*) from public.profiles where role = 'parent'), 'dau', (select count(distinct learner_id) from public.attempts where created_at >= v_today), 'wau', (select count(distinct learner_id) from public.attempts where created_at >= now() - interval '7 days'), 'mau', (select count(distinct learner_id) from public.attempts where created_at >= now() - interval '30 days'), 'active_subscriptions',(select count(*) from public.subscriptions where status = 'active' and current_period_end > now()), 'trialing', (select count(*) from public.subscriptions where status = 'trialing' and trial_ends_at > now()), 'revenue_30d_kes', (select coalesce(sum(amount), 0) from public.mpesa_payments where status = 'success' and created_at >= now() - interval '30 days'), 'failed_payments_7d', (select count(*) from public.mpesa_payments where status = 'failed' and created_at >= now() - interval '7 days'), 'open_reports', (select count(*) from public.reports where status = 'OPEN'), 'questions_in_review', (select count(*) from public.questions where content_status = 'REVIEW'), 'd1_retention_pct', (select round(100.0 * sum(case when exists (select 1 from public.attempts a where a.learner_id = p.id::text and a.created_at >= p.created_at + interval '1 day' and a.created_at < p.created_at + interval '2 days') then 1 else 0 end) / nullif(count(*), 0), 1) from public.profiles p where p.role = 'learner' and p.created_at between now() - interval '30 days' and now() - interval '2 days'), 'd7_retention_pct', (select round(100.0 * sum(case when exists (select 1 from public.attempts a where a.learner_id = p.id::text and a.created_at >= p.created_at + interval '7 days' and a.created_at < p.created_at + interval '8 days') then 1 else 0 end) / nullif(count(*), 0), 1) from public.profiles p where p.role = 'learner' and p.created_at between now() - interval '30 days' and now() - interval '8 days')); end $function$
;

CREATE OR REPLACE FUNCTION public.admin_set_question_status(p_question_id text, p_status text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ declare v_old text; begin if not public.has_admin_role(array['content_editor']) then raise exception 'Access denied: content editor role required.' using errcode = '42501'; end if; if p_status not in ('DRAFT','REVIEW','PUBLISHED','ARCHIVED') then raise exception 'Invalid status %', p_status using errcode = '22023'; end if; select content_status into v_old from public.questions where id = p_question_id for update; if not found then raise exception 'Question % not found', p_question_id using errcode = 'P0002'; end if; update public.questions set content_status = p_status, updated_at = timezone('utc', now()) where id = p_question_id; insert into public.admin_audit_log (actor_id, action, entity, entity_id, details) values ((select auth.uid()), 'question.status_changed', 'question', p_question_id, jsonb_build_object('from', v_old, 'to', p_status)); return jsonb_build_object('success', true, 'question_id', p_question_id, 'from', v_old, 'to', p_status); end $function$
;

-- ===== triggers =====
CREATE TRIGGER trg_validate_question_integrity BEFORE INSERT OR UPDATE ON public.questions FOR EACH ROW EXECUTE FUNCTION validate_question_integrity();

CREATE TRIGGER trg_reports_updated_at BEFORE UPDATE ON public.reports FOR EACH ROW EXECUTE FUNCTION handle_reports_updated_at();

CREATE TRIGGER trg_attempt_review_queue AFTER INSERT ON public.attempts FOR EACH ROW EXECUTE FUNCTION handle_attempt_review_queue();

CREATE TRIGGER trg_validate_matching_pairs BEFORE INSERT OR UPDATE ON public.questions FOR EACH ROW EXECUTE FUNCTION validate_matching_pairs_integrity();

CREATE TRIGGER trg_protect_profile_columns BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION protect_profile_privileged_columns();

CREATE TRIGGER trg_attempt_stats AFTER INSERT ON public.attempts FOR EACH ROW EXECUTE FUNCTION handle_attempt_stats();

CREATE TRIGGER trg_onboarding_touch BEFORE UPDATE ON public.onboarding_state FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TRIGGER trg_parent_profiles_consent BEFORE INSERT OR UPDATE ON public.parent_profiles FOR EACH ROW EXECUTE FUNCTION parent_profiles_consent_stamp();

CREATE TRIGGER parent_controls_touch BEFORE UPDATE ON public.parent_controls FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TRIGGER family_rewards_touch BEFORE UPDATE ON public.family_rewards FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TRIGGER rewards_from_stats AFTER INSERT OR UPDATE OF xp, current_streak ON public.learner_stats FOR EACH ROW EXECUTE FUNCTION mark_rewards_achieved_from_stats();

CREATE TRIGGER rewards_from_badge AFTER INSERT ON public.learner_badges FOR EACH ROW EXECUTE FUNCTION mark_rewards_achieved_from_badge();

CREATE TRIGGER game_settings_touch BEFORE UPDATE ON public.game_settings FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TRIGGER notification_campaigns_touch BEFORE UPDATE ON public.notification_campaigns FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- ===== policys =====
CREATE POLICY reports_select_admin ON public.reports AS PERMISSIVE FOR SELECT TO public USING (is_admin());

CREATE POLICY reports_update_admin ON public.reports AS PERMISSIVE FOR UPDATE TO public USING (is_admin());

CREATE POLICY reports_delete_admin ON public.reports AS PERMISSIVE FOR DELETE TO public USING (is_admin());

CREATE POLICY attempts_insert ON public.attempts AS PERMISSIVE FOR INSERT TO public WITH CHECK (((learner_id = (( SELECT auth.uid() AS uid))::text) OR (( SELECT auth.uid() AS uid) IS NULL) OR is_admin()));

CREATE POLICY attempts_select ON public.attempts AS PERMISSIVE FOR SELECT TO public USING (((learner_id = (( SELECT auth.uid() AS uid))::text) OR is_admin()));

CREATE POLICY lesson_progress_insert ON public.lesson_progress AS PERMISSIVE FOR INSERT TO public WITH CHECK (((learner_id = (( SELECT auth.uid() AS uid))::text) OR (( SELECT auth.uid() AS uid) IS NULL) OR is_admin()));

CREATE POLICY maintenance_logs_admin ON public.maintenance_logs AS PERMISSIVE FOR ALL TO public USING (is_admin());

CREATE POLICY system_health_admin ON public.system_health AS PERMISSIVE FOR SELECT TO public USING (is_admin());

CREATE POLICY learner_stats_select ON public.learner_stats AS PERMISSIVE FOR SELECT TO public USING (((learner_id = (( SELECT auth.uid() AS uid))::text) OR is_parent_of_learner(learner_id) OR is_admin()));

CREATE POLICY badges_select ON public.badges AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY learner_badges_select ON public.learner_badges AS PERMISSIVE FOR SELECT TO public USING (((learner_id = (( SELECT auth.uid() AS uid))::text) OR is_parent_of_learner(learner_id) OR is_admin()));

CREATE POLICY onboarding_select ON public.onboarding_state AS PERMISSIVE FOR SELECT TO public USING (((learner_id = (( SELECT auth.uid() AS uid))::text) OR is_parent_of_learner(learner_id) OR is_admin()));

CREATE POLICY onboarding_insert ON public.onboarding_state AS PERMISSIVE FOR INSERT TO public WITH CHECK ((learner_id = (( SELECT auth.uid() AS uid))::text));

CREATE POLICY onboarding_update ON public.onboarding_state AS PERMISSIVE FOR UPDATE TO public USING ((learner_id = (( SELECT auth.uid() AS uid))::text)) WITH CHECK ((learner_id = (( SELECT auth.uid() AS uid))::text));

CREATE POLICY analytics_insert ON public.analytics_events AS PERMISSIVE FOR INSERT TO anon, authenticated WITH CHECK (((learner_id IS NULL) OR (learner_id = (( SELECT auth.uid() AS uid))::text)));

CREATE POLICY analytics_select_admin ON public.analytics_events AS PERMISSIVE FOR SELECT TO public USING (is_admin());

CREATE POLICY parent_profiles_select ON public.parent_profiles AS PERMISSIVE FOR SELECT TO public USING (((parent_id = ( SELECT auth.uid() AS uid)) OR is_admin()));

CREATE POLICY parent_profiles_insert ON public.parent_profiles AS PERMISSIVE FOR INSERT TO public WITH CHECK ((parent_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY parent_profiles_update ON public.parent_profiles AS PERMISSIVE FOR UPDATE TO public USING ((parent_id = ( SELECT auth.uid() AS uid))) WITH CHECK ((parent_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY parent_profiles_delete ON public.parent_profiles AS PERMISSIVE FOR DELETE TO public USING ((parent_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY subscriptions_select ON public.subscriptions AS PERMISSIVE FOR SELECT TO public USING (((parent_id = ( SELECT auth.uid() AS uid)) OR is_admin()));

CREATE POLICY mpesa_select ON public.mpesa_payments AS PERMISSIVE FOR SELECT TO public USING (((parent_id = ( SELECT auth.uid() AS uid)) OR is_admin()));

CREATE POLICY admin_roles_select ON public.admin_roles AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR has_admin_role(ARRAY['super_admin'::text])));

CREATE POLICY audit_select ON public.admin_audit_log AS PERMISSIVE FOR SELECT TO authenticated USING (has_admin_role(ARRAY['super_admin'::text]));

CREATE POLICY parent_controls_select ON public.parent_controls AS PERMISSIVE FOR SELECT TO authenticated USING (((learner_id = ( SELECT auth.uid() AS uid)) OR is_parent_of(learner_id) OR is_admin()));

CREATE POLICY parent_controls_insert ON public.parent_controls AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (is_parent_of(learner_id));

CREATE POLICY parent_controls_update ON public.parent_controls AS PERMISSIVE FOR UPDATE TO authenticated USING (is_parent_of(learner_id)) WITH CHECK (is_parent_of(learner_id));

CREATE POLICY parent_controls_delete ON public.parent_controls AS PERMISSIVE FOR DELETE TO authenticated USING (is_parent_of(learner_id));

CREATE POLICY family_rewards_select ON public.family_rewards AS PERMISSIVE FOR SELECT TO authenticated USING (((parent_id = ( SELECT auth.uid() AS uid)) OR (learner_id = ( SELECT auth.uid() AS uid)) OR is_admin()));

CREATE POLICY family_rewards_insert ON public.family_rewards AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((parent_id = ( SELECT auth.uid() AS uid)) AND is_parent_of(learner_id)));

CREATE POLICY skill_mastery_select ON public.skill_mastery AS PERMISSIVE FOR SELECT TO public USING (((learner_id = (( SELECT auth.uid() AS uid))::text) OR is_parent_of_learner(learner_id) OR is_admin()));

CREATE POLICY family_rewards_update ON public.family_rewards AS PERMISSIVE FOR UPDATE TO authenticated USING (((parent_id = ( SELECT auth.uid() AS uid)) AND is_parent_of(learner_id))) WITH CHECK (((parent_id = ( SELECT auth.uid() AS uid)) AND is_parent_of(learner_id)));

CREATE POLICY family_rewards_delete ON public.family_rewards AS PERMISSIVE FOR DELETE TO authenticated USING (((parent_id = ( SELECT auth.uid() AS uid)) AND is_parent_of(learner_id)));

CREATE POLICY game_settings_read ON public.game_settings AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY campaigns_admin ON public.notification_campaigns AS PERMISSIVE FOR ALL TO authenticated USING (has_admin_role(ARRAY['super_admin'::text, 'support'::text])) WITH CHECK (has_admin_role(ARRAY['super_admin'::text, 'support'::text]));

CREATE POLICY lesson_progress_select ON public.lesson_progress AS PERMISSIVE FOR SELECT TO public USING (((learner_id = (( SELECT auth.uid() AS uid))::text) OR is_parent_of_learner(learner_id) OR is_admin()));

CREATE POLICY questions_admin_insert ON public.questions AS PERMISSIVE FOR INSERT TO public WITH CHECK (has_admin_role(ARRAY['content_editor'::text]));

CREATE POLICY questions_admin_update ON public.questions AS PERMISSIVE FOR UPDATE TO public USING (has_admin_role(ARRAY['content_editor'::text]));

CREATE POLICY questions_admin_delete ON public.questions AS PERMISSIVE FOR DELETE TO public USING (has_admin_role(ARRAY['content_editor'::text]));

CREATE POLICY reports_insert_learner ON public.reports AS PERMISSIVE FOR INSERT TO public WITH CHECK (((learner_id = (( SELECT auth.uid() AS uid))::text) OR (( SELECT auth.uid() AS uid) IS NULL)));

CREATE POLICY questions_select_published ON public.questions AS PERMISSIVE FOR SELECT TO public USING (((content_status = ANY (ARRAY['PUBLISHED'::text, 'APPROVED'::text])) OR has_admin_role(ARRAY['super_admin'::text, 'content_editor'::text])));

CREATE POLICY skill_mastery_insert ON public.skill_mastery AS PERMISSIVE FOR INSERT TO public WITH CHECK (((learner_id = (( SELECT auth.uid() AS uid))::text) OR (( SELECT auth.uid() AS uid) IS NULL) OR is_admin()));

CREATE POLICY weekly_summaries_select ON public.weekly_learner_summaries AS PERMISSIVE FOR SELECT TO public USING (((learner_id = (( SELECT auth.uid() AS uid))::text) OR (parent_user_id = ( SELECT auth.uid() AS uid)) OR is_admin()));

CREATE POLICY admin_roles_insert ON public.admin_roles AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (has_admin_role(ARRAY['super_admin'::text]));

CREATE POLICY skill_mastery_update ON public.skill_mastery AS PERMISSIVE FOR UPDATE TO public USING (((learner_id = (( SELECT auth.uid() AS uid))::text) OR is_admin()));

CREATE POLICY lesson_progress_update ON public.lesson_progress AS PERMISSIVE FOR UPDATE TO public USING (((learner_id = (( SELECT auth.uid() AS uid))::text) OR is_admin()));

CREATE POLICY review_queue_insert ON public.review_queue AS PERMISSIVE FOR INSERT TO public WITH CHECK (((learner_id = (( SELECT auth.uid() AS uid))::text) OR (( SELECT auth.uid() AS uid) IS NULL) OR is_admin()));

CREATE POLICY review_queue_select ON public.review_queue AS PERMISSIVE FOR SELECT TO public USING (((learner_id = (( SELECT auth.uid() AS uid))::text) OR is_admin()));

CREATE POLICY admin_roles_update ON public.admin_roles AS PERMISSIVE FOR UPDATE TO authenticated USING (has_admin_role(ARRAY['super_admin'::text])) WITH CHECK (has_admin_role(ARRAY['super_admin'::text]));

CREATE POLICY admin_roles_delete ON public.admin_roles AS PERMISSIVE FOR DELETE TO authenticated USING (has_admin_role(ARRAY['super_admin'::text]));

CREATE POLICY review_queue_update ON public.review_queue AS PERMISSIVE FOR UPDATE TO public USING (((learner_id = (( SELECT auth.uid() AS uid))::text) OR is_admin()));

CREATE POLICY profiles_insert ON public.profiles AS PERMISSIVE FOR INSERT TO public WITH CHECK (((id = ( SELECT auth.uid() AS uid)) OR is_admin()));

CREATE POLICY profiles_select ON public.profiles AS PERMISSIVE FOR SELECT TO public USING (((id = ( SELECT auth.uid() AS uid)) OR is_parent_of(id) OR is_admin()));

CREATE POLICY profiles_update ON public.profiles AS PERMISSIVE FOR UPDATE TO public USING (((id = ( SELECT auth.uid() AS uid)) OR is_admin()));

CREATE POLICY game_settings_insert ON public.game_settings AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (has_admin_role(ARRAY['super_admin'::text]));

CREATE POLICY game_settings_update ON public.game_settings AS PERMISSIVE FOR UPDATE TO authenticated USING (has_admin_role(ARRAY['super_admin'::text])) WITH CHECK (has_admin_role(ARRAY['super_admin'::text]));

CREATE POLICY game_settings_delete ON public.game_settings AS PERMISSIVE FOR DELETE TO authenticated USING (has_admin_role(ARRAY['super_admin'::text]));
diff --git a/supabase/migrations/20261028_server_persistence_compat_additive.sql b/supabase/migrations/20261028_server_persistence_compat_additive.sql
new file mode 100644
index 0000000..44f0220
-- Applied to the live jifuno Supabase project on 2026-10-28 as "server_persistence_compat_additive".
-- Additive only. Lets the Express server's persistence layer work against the live schema.
-- Deliberately NOT included: subscriptions changes (live table differs from what the server expects),
-- profiles.parent_pin_hash, and the AI question generation tables.

-- 1. profiles: columns the server writes (consent, contact, progress)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS consent_agreed_at timestamptz,
  ADD COLUMN IF NOT EXISTS consent_version text DEFAULT '2026-10-12',
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS xp integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS coins integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS streak_days integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS level integer DEFAULT 1;
CREATE INDEX IF NOT EXISTS idx_profiles_consent_version ON public.profiles(consent_version);

-- 2. Server-only tables (RLS on, no policies: only the service role can use them)
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id text PRIMARY KEY,
  checkout_request_id text NOT NULL,
  merchant_request_id text,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  student_id text,
  plan_id text NOT NULL,
  amount_kes numeric(10,2) NOT NULL,
  phone_number text NOT NULL,
  status text NOT NULL CHECK (status IN ('PENDING','SUCCESS','FAILED')),
  payment_method text NOT NULL DEFAULT 'MPESA',
  mpesa_receipt_number text,
  failure_reason text,
  raw_callback jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_transactions_checkout_request_id ON public.payment_transactions(checkout_request_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_transactions_mpesa_receipt ON public.payment_transactions(mpesa_receipt_number) WHERE mpesa_receipt_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_payment_transactions_user_id ON public.payment_transactions(user_id);

CREATE TABLE IF NOT EXISTS public.referral_records (
  id text PRIMARY KEY,
  referrer_user_id uuid,
  referred_user_id uuid,
  referral_code text NOT NULL,
  status text NOT NULL DEFAULT 'REDEEMED',
  reward_applied boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_referral_code ON public.referral_records(referral_code);

CREATE TABLE IF NOT EXISTS public.daily_lesson_usage (
  id text PRIMARY KEY,
  student_id text NOT NULL,
  usage_date date NOT NULL DEFAULT CURRENT_DATE,
  completed_lessons_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT unique_student_usage_date UNIQUE (student_id, usage_date)
);
CREATE INDEX IF NOT EXISTS idx_daily_usage_student ON public.daily_lesson_usage(student_id);

CREATE TABLE IF NOT EXISTS public.api_rate_limits (
  key text PRIMARY KEY,
  count integer NOT NULL DEFAULT 1,
  reset_time bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rate_limits_reset ON public.api_rate_limits(reset_time);

ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_lesson_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.payment_transactions, public.referral_records, public.daily_lesson_usage, public.api_rate_limits FROM anon, authenticated;
