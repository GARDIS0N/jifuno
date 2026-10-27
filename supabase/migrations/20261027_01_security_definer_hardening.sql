-- =====================================================================
-- Jifuno: SECURITY DEFINER hardening (backward-compatible)
-- Date: 2026-10-27
--
-- Fixes found in the pre-launch security audit:
--   1. merge_anonymous_progress: the SOURCE learner was never checked, so any
--      signed-in user who knew another learner's ID could pull that learner's
--      attempts/progress into their own account. The source must now be a
--      guest (anonymous) session, never a registered account.
--   2. delete_learner_data: left learner_stats, learner_badges, onboarding_state,
--      weekly_learner_summaries, analytics_events, parent_controls,
--      family_rewards and parent_link_codes behind, and silently ignored
--      p_learner_id for non-admins (deleting the CALLER's own profile instead).
--      It now purges every learner-keyed table, lets a linked parent delete
--      their own child's data, and refuses (instead of silently redirecting)
--      when the caller is not allowed to delete the requested learner.
--   3. has_active_subscription: any signed-in user could probe any parent's
--      subscription state by UUID. Now limited to self or admin.
--
-- Deliberately NOT changed here:
--   * anon EXECUTE on is_admin / has_admin_role / is_parent_of /
--     is_parent_of_learner. They only report the caller's own status and are
--     referenced by RLS policies that also apply to the anon role; revoking
--     them would turn guest reads into "permission denied" errors.
--
-- No tables, columns, policies or rows are dropped or altered.
-- Rollback: re-apply the previous function bodies from
--   20261011_04_privacy_and_roles_rls.sql and 20261024_* migrations.
-- =====================================================================

-- 1. merge_anonymous_progress ------------------------------------------------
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

  -- NEW: the source must be a guest session. A registered (non-anonymous)
  -- account's progress can never be merged away by someone else.
  if not public.is_admin() and exists (
    select 1 from auth.users u
     where u.id::text = p_anon_learner_id
       and coalesce(u.is_anonymous, false) = false
  ) then
    raise exception 'Access denied: only guest progress can be merged.' using errcode = '42501';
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
end $function$;

-- 2. delete_learner_data -----------------------------------------------------
CREATE OR REPLACE FUNCTION public.delete_learner_data(p_learner_id text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_target_id TEXT;
BEGIN
  IF auth.uid() IS NULL AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authenticated.' USING errcode = '42501';
  END IF;

  v_target_id := coalesce(p_learner_id, auth.uid()::text);
  IF v_target_id IS NULL THEN
    RAISE EXCEPTION 'Missing target learner ID for data deletion.' USING errcode = '22023';
  END IF;

  -- Allowed: the learner themself, their linked parent, or an admin.
  -- Anyone else is refused instead of silently deleting the caller's own data.
  IF NOT (
    v_target_id = auth.uid()::text
    OR public.is_parent_of_learner(v_target_id)
    OR public.is_admin()
  ) THEN
    RAISE EXCEPTION 'Access denied: you may only delete your own or your child''s data.' USING errcode = '42501';
  END IF;

  -- Purge all learner-keyed data
  DELETE FROM public.attempts                 WHERE learner_id = v_target_id;
  DELETE FROM public.review_queue             WHERE learner_id = v_target_id;
  DELETE FROM public.skill_mastery            WHERE learner_id = v_target_id;
  DELETE FROM public.lesson_progress          WHERE learner_id = v_target_id;
  DELETE FROM public.reports                  WHERE learner_id = v_target_id;
  DELETE FROM public.learner_stats            WHERE learner_id = v_target_id;
  DELETE FROM public.learner_badges           WHERE learner_id = v_target_id;
  DELETE FROM public.onboarding_state         WHERE learner_id = v_target_id;
  DELETE FROM public.weekly_learner_summaries WHERE learner_id = v_target_id;
  DELETE FROM public.analytics_events         WHERE learner_id = v_target_id;
  DELETE FROM public.parent_link_codes        WHERE learner_id = v_target_id;
  DELETE FROM public.parent_controls          WHERE learner_id::text = v_target_id;
  DELETE FROM public.family_rewards           WHERE learner_id::text = v_target_id;
  DELETE FROM public.profiles                 WHERE id::text = v_target_id;

  RETURN jsonb_build_object(
    'success', true,
    'deleted_learner_id', v_target_id,
    'message', 'All learner data permanently deleted.',
    'deleted_at', TIMEZONE('utc'::text, NOW())
  );
END;
$function$;

-- 3. has_active_subscription -------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_active_subscription(p_parent uuid DEFAULT auth.uid())
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select exists (
    select 1 from public.subscriptions
     where parent_id = p_parent
       and (p_parent = (select auth.uid()) or public.is_admin())
       and ((status = 'active' and current_period_end > now())
         or (status = 'trialing' and trial_ends_at > now()))
  );
$function$;
