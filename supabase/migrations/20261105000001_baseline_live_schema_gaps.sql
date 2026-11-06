-- =============================================================================
-- Baseline catch-up: schema objects that exist in the live "jifuno" Supabase
-- project (created by hand) but had no migration file.
-- Captured from the live database on 2026-11-05.
--
-- Safe to run on the live database: every statement is idempotent
-- (IF NOT EXISTS / CREATE OR REPLACE / DROP POLICY IF EXISTS). Its purpose is to
-- let a fresh database (staging, branch, local) be rebuilt from migrations.
--
-- Requires helper functions is_admin(), has_admin_role(text[]), is_parent_of(uuid)
-- and tables profiles, badges, questions, attempts, skill_mastery, learner_stats,
-- lesson_progress, subscriptions, parent_link_codes, parent_link_failures,
-- system_health from earlier migrations.
-- =============================================================================

-- ---------- admin_roles ----------
create table if not exists public.admin_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role = any (array['super_admin','content_editor','support'])),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_admin_roles_created_by on public.admin_roles (created_by);
alter table public.admin_roles enable row level security;
drop policy if exists admin_roles_select on public.admin_roles;
create policy admin_roles_select on public.admin_roles for select
  using (user_id = (select auth.uid()) or public.has_admin_role(array['super_admin']));
drop policy if exists admin_roles_insert on public.admin_roles;
create policy admin_roles_insert on public.admin_roles for insert
  with check (public.has_admin_role(array['super_admin']));
drop policy if exists admin_roles_update on public.admin_roles;
create policy admin_roles_update on public.admin_roles for update
  using (public.has_admin_role(array['super_admin']))
  with check (public.has_admin_role(array['super_admin']));
drop policy if exists admin_roles_delete on public.admin_roles;
create policy admin_roles_delete on public.admin_roles for delete
  using (public.has_admin_role(array['super_admin']));

-- ---------- admin_audit_log ----------
create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity text,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);
create index if not exists admin_audit_log_created_idx on public.admin_audit_log (created_at desc);
alter table public.admin_audit_log enable row level security;
drop policy if exists audit_select on public.admin_audit_log;
create policy audit_select on public.admin_audit_log for select
  using (public.has_admin_role(array['super_admin']));

-- ---------- game_settings ----------
create table if not exists public.game_settings (
  key text primary key,
  value jsonb not null,
  description text,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_game_settings_updated_by on public.game_settings (updated_by);
alter table public.game_settings enable row level security;
drop policy if exists game_settings_read on public.game_settings;
create policy game_settings_read on public.game_settings for select using (true);
drop policy if exists game_settings_insert on public.game_settings;
create policy game_settings_insert on public.game_settings for insert
  with check (public.has_admin_role(array['super_admin']));
drop policy if exists game_settings_update on public.game_settings;
create policy game_settings_update on public.game_settings for update
  using (public.has_admin_role(array['super_admin']))
  with check (public.has_admin_role(array['super_admin']));
drop policy if exists game_settings_delete on public.game_settings;
create policy game_settings_delete on public.game_settings for delete
  using (public.has_admin_role(array['super_admin']));

insert into public.game_settings (key, value, description) values
  ('xp_correct', '10', 'XP for a correct answer'),
  ('xp_wrong', '2', 'XP for a wrong answer'),
  ('max_hearts', '5', 'Hearts a learner starts each day with'),
  ('streak_freeze_every_days', '7', 'Earn a streak freeze every N streak days')
on conflict (key) do nothing;

-- ---------- mpesa_payments ----------
create table if not exists public.mpesa_payments (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan = any (array['weekly','monthly'])),
  amount integer not null check (amount > 0),
  phone text not null,
  merchant_request_id text,
  checkout_request_id text unique,
  status text not null default 'pending'
    check (status = any (array['pending','success','failed','cancelled'])),
  result_code integer,
  result_desc text,
  mpesa_receipt text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_mpesa_parent on public.mpesa_payments (parent_id, created_at desc);
alter table public.mpesa_payments enable row level security;
drop policy if exists mpesa_select on public.mpesa_payments;
create policy mpesa_select on public.mpesa_payments for select
  using (parent_id = (select auth.uid()) or public.is_admin());

-- ---------- notification_campaigns ----------
create table if not exists public.notification_campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 80),
  body text not null check (length(body) between 1 and 500),
  channel text not null check (channel = any (array['push','sms'])),
  audience jsonb not null default '{}'::jsonb,
  status text not null default 'draft'
    check (status = any (array['draft','scheduled','sent','cancelled'])),
  scheduled_at timestamptz,
  sent_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_notification_campaigns_created_by on public.notification_campaigns (created_by);
alter table public.notification_campaigns enable row level security;
drop policy if exists campaigns_admin on public.notification_campaigns;
create policy campaigns_admin on public.notification_campaigns for all
  using (public.has_admin_role(array['super_admin','support']))
  with check (public.has_admin_role(array['super_admin','support']));

-- ---------- parent_controls ----------
create table if not exists public.parent_controls (
  learner_id uuid primary key references public.profiles(id) on delete cascade,
  daily_limit_minutes integer check (daily_limit_minutes is null or (daily_limit_minutes between 5 and 240)),
  quiet_start time,
  quiet_end time,
  enabled_learning_areas text[],
  updated_at timestamptz not null default timezone('utc', now())
);
alter table public.parent_controls enable row level security;
drop policy if exists parent_controls_select on public.parent_controls;
create policy parent_controls_select on public.parent_controls for select
  using (learner_id = (select auth.uid()) or public.is_parent_of(learner_id) or public.is_admin());
drop policy if exists parent_controls_insert on public.parent_controls;
create policy parent_controls_insert on public.parent_controls for insert
  with check (public.is_parent_of(learner_id));
drop policy if exists parent_controls_update on public.parent_controls;
create policy parent_controls_update on public.parent_controls for update
  using (public.is_parent_of(learner_id)) with check (public.is_parent_of(learner_id));
drop policy if exists parent_controls_delete on public.parent_controls;
create policy parent_controls_delete on public.parent_controls for delete
  using (public.is_parent_of(learner_id));

-- ---------- family_rewards ----------
create table if not exists public.family_rewards (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references auth.users(id) on delete cascade,
  learner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 80),
  trigger_type text not null check (trigger_type = any (array['streak_days','xp','badge'])),
  trigger_value integer check (trigger_value is null or trigger_value > 0),
  badge_code text references public.badges(code),
  achieved_at timestamptz,
  claimed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check ((trigger_type = 'badge' and badge_code is not null)
      or (trigger_type = any (array['streak_days','xp']) and trigger_value is not null))
);
create index if not exists family_rewards_learner_idx on public.family_rewards (learner_id) where achieved_at is null;
create index if not exists idx_family_rewards_badge_code on public.family_rewards (badge_code);
create index if not exists idx_family_rewards_parent_id on public.family_rewards (parent_id);
alter table public.family_rewards enable row level security;
drop policy if exists family_rewards_select on public.family_rewards;
create policy family_rewards_select on public.family_rewards for select
  using (parent_id = (select auth.uid()) or learner_id = (select auth.uid()) or public.is_admin());
drop policy if exists family_rewards_insert on public.family_rewards;
create policy family_rewards_insert on public.family_rewards for insert
  with check (parent_id = (select auth.uid()) and public.is_parent_of(learner_id));
drop policy if exists family_rewards_update on public.family_rewards;
create policy family_rewards_update on public.family_rewards for update
  using (parent_id = (select auth.uid()) and public.is_parent_of(learner_id))
  with check (parent_id = (select auth.uid()) and public.is_parent_of(learner_id));
drop policy if exists family_rewards_delete on public.family_rewards;
create policy family_rewards_delete on public.family_rewards for delete
  using (parent_id = (select auth.uid()) and public.is_parent_of(learner_id));

-- ---------- Functions (captured verbatim from live) ----------
create or replace function public.admin_get_overview()
 returns jsonb language plpgsql stable security definer set search_path to 'public','pg_temp'
as $function$ declare v_today timestamptz := (date_trunc('day', now() at time zone 'Africa/Nairobi') at time zone 'Africa/Nairobi'); begin if not public.is_admin() then raise exception 'Access denied: Admin role required.' using errcode = '42501'; end if; return jsonb_build_object('learners', (select count(*) from public.profiles where role = 'learner'), 'parents', (select count(*) from public.profiles where role = 'parent'), 'dau', (select count(distinct learner_id) from public.attempts where created_at >= v_today), 'wau', (select count(distinct learner_id) from public.attempts where created_at >= now() - interval '7 days'), 'mau', (select count(distinct learner_id) from public.attempts where created_at >= now() - interval '30 days'), 'active_subscriptions',(select count(*) from public.subscriptions where status = 'active' and current_period_end > now()), 'trialing', (select count(*) from public.subscriptions where status = 'trialing' and trial_ends_at > now()), 'revenue_30d_kes', (select coalesce(sum(amount), 0) from public.mpesa_payments where status = 'success' and created_at >= now() - interval '30 days'), 'failed_payments_7d', (select count(*) from public.mpesa_payments where status = 'failed' and created_at >= now() - interval '7 days'), 'open_reports', (select count(*) from public.reports where status = 'OPEN'), 'questions_in_review', (select count(*) from public.questions where content_status = 'REVIEW'), 'd1_retention_pct', (select round(100.0 * sum(case when exists (select 1 from public.attempts a where a.learner_id = p.id::text and a.created_at >= p.created_at + interval '1 day' and a.created_at < p.created_at + interval '2 days') then 1 else 0 end) / nullif(count(*), 0), 1) from public.profiles p where p.role = 'learner' and p.created_at between now() - interval '30 days' and now() - interval '2 days'), 'd7_retention_pct', (select round(100.0 * sum(case when exists (select 1 from public.attempts a where a.learner_id = p.id::text and a.created_at >= p.created_at + interval '7 days' and a.created_at < p.created_at + interval '8 days') then 1 else 0 end) / nullif(count(*), 0), 1) from public.profiles p where p.role = 'learner' and p.created_at between now() - interval '30 days' and now() - interval '8 days')); end $function$;

create or replace function public.admin_search_users(p_query text, p_limit integer default 20)
 returns table(user_id uuid, role text, display_name text, grade_id text, parent_user_id uuid, email text, created_at timestamptz)
 language plpgsql security definer set search_path to 'public','pg_temp'
as $function$
#variable_conflict use_column
begin if not public.has_admin_role(array['support']) then raise exception 'Access denied: support role required.' using errcode = '42501'; end if; if p_query is null or length(trim(p_query)) < 3 then raise exception 'Search text must be at least 3 characters.' using errcode = '22023'; end if; insert into public.admin_audit_log (actor_id, action, entity, details) values ((select auth.uid()), 'user.search', 'user', jsonb_build_object('query', trim(p_query))); return query select p.id, p.role, p.display_name, p.grade_id, p.parent_user_id, u.email::text, p.created_at from public.profiles p join auth.users u on u.id = p.id where p.display_name ilike '%' || trim(p_query) || '%' or u.email ilike '%' || trim(p_query) || '%' order by p.created_at desc limit least(coalesce(p_limit, 20), 50); end $function$;

create or replace function public.admin_set_question_status(p_question_id text, p_status text)
 returns jsonb language plpgsql security definer set search_path to 'public','pg_temp'
as $function$ declare v_old text; begin if not public.has_admin_role(array['content_editor']) then raise exception 'Access denied: content editor role required.' using errcode = '42501'; end if; if p_status not in ('DRAFT','REVIEW','PUBLISHED','ARCHIVED') then raise exception 'Invalid status %', p_status using errcode = '22023'; end if; select content_status into v_old from public.questions where id = p_question_id for update; if not found then raise exception 'Question % not found', p_question_id using errcode = 'P0002'; end if; update public.questions set content_status = p_status, updated_at = timezone('utc', now()) where id = p_question_id; insert into public.admin_audit_log (actor_id, action, entity, entity_id, details) values ((select auth.uid()), 'question.status_changed', 'question', p_question_id, jsonb_build_object('from', v_old, 'to', p_status)); return jsonb_build_object('success', true, 'question_id', p_question_id, 'from', v_old, 'to', p_status); end $function$;

create or replace function public.create_parent_link_code()
 returns text language plpgsql security definer set search_path to 'public','pg_temp'
as $function$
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
end $function$;

create or replace function public.get_my_today_minutes()
 returns integer language sql stable security definer set search_path to 'public','pg_temp'
as $function$ select coalesce(round(sum(time_ms) / 60000.0)::int, 0) from public.attempts where learner_id = (select auth.uid())::text and created_at >= (date_trunc('day', now() at time zone 'Africa/Nairobi') at time zone 'Africa/Nairobi'); $function$;

create or replace function public.get_system_health()
 returns jsonb language plpgsql security definer set search_path to 'public','pg_temp'
as $function$
declare r public.system_health%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Access denied: Admin role required.' using errcode = '42501';
  end if;
  select * into r from public.system_health where id = 1;
  return jsonb_build_object('status', r.status, 'checked_at', r.checked_at,
         'seconds_since_check', extract(epoch from (now() - r.checked_at))::int, 'details', r.details);
end $function$;

create or replace function public.parent_get_child_subject_progress(p_child uuid)
 returns table(learning_area_id text, avg_mastery numeric, skills_total integer, skills_needing_practice integer, weakest_skills jsonb)
 language sql stable security definer set search_path to 'public','pg_temp'
as $function$ select sm.learning_area_id, round(avg(sm.mastery_percentage), 1), count(*)::int, (count(*) filter (where sm.status = 'NEEDS_PRACTICE'))::int, coalesce((select jsonb_agg(jsonb_build_object('skill_id', w.skill_id, 'title', w.skill_title, 'mastery', w.mastery_percentage)) from (select x.skill_id, x.skill_title, x.mastery_percentage from public.skill_mastery x where x.learner_id = p_child::text and x.learning_area_id = sm.learning_area_id and x.status = 'NEEDS_PRACTICE' order by x.mastery_percentage limit 3) w), '[]'::jsonb) from public.skill_mastery sm where sm.learner_id = p_child::text and (public.is_parent_of(p_child) or public.is_admin()) group by sm.learning_area_id order by 2; $function$;

create or replace function public.parent_get_children_overview()
 returns table(child_id uuid, display_name text, grade_id text, avatar text, xp integer, current_streak integer, longest_streak integer, last_active_date date, minutes_this_week integer, lessons_this_week integer, accuracy_this_week numeric)
 language sql stable security definer set search_path to 'public','pg_temp'
as $function$ select p.id, p.display_name, p.grade_id, p.avatar, coalesce(s.xp, 0), coalesce(s.current_streak, 0), coalesce(s.longest_streak, 0), s.last_active_date, coalesce((select round(sum(a.time_ms) / 60000.0)::int from public.attempts a where a.learner_id = p.id::text and a.created_at >= now() - interval '7 days'), 0), coalesce((select count(*)::int from public.lesson_progress lp where lp.learner_id = p.id::text and lp.completed and lp.completed_at >= now() - interval '7 days'), 0), coalesce((select round(100.0 * avg(case when a.is_correct then 1 else 0 end), 1) from public.attempts a where a.learner_id = p.id::text and a.created_at >= now() - interval '7 days'), 0) from public.profiles p left join public.learner_stats s on s.learner_id = p.id::text where p.parent_user_id = (select auth.uid()) order by p.created_at; $function$;

create or replace function public.redeem_parent_link_code(p_code text)
 returns jsonb language plpgsql security definer set search_path to 'public','pg_temp'
as $function$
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
end $function$;

create or replace function public.start_trial()
 returns jsonb language plpgsql security definer set search_path to 'public','pg_temp'
as $function$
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
end $function$;
