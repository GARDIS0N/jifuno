-- ============================================================================
-- Migration: 20261213000002_admin_question_review_adversarial_hardening.sql
-- Purpose:   Close vulnerabilities discovered in Phase 14 Adversarial Audit:
--            1. CRITICAL: Revoke ALL (including TRUNCATE/TRIGGER/REFERENCES) on
--               public.question_review_events from PUBLIC, anon, authenticated;
--               re-grant SELECT only to authenticated.
--            2. CRITICAL: Remove 'APPROVED' from questions_select_published_or_admin
--               so APPROVED + UNVERIFIED questions can never leak to learners/anon.
--            3. HIGH: Block direct un-audited UPDATE bypasses on public.questions
--               from authenticated/anon outside the audited review RPCs.
--            4. HIGH: Revoke PUBLIC/anon EXECUTE on legacy admin_set_question_status
--               and synchronize it with review_status + question_review_events.
--            5. MEDIUM: Add 'admin' and 'viewer' to is_any_governance_admin().
--            6. MEDIUM: Add optimistic concurrency (p_expected_updated_at) to
--               admin_update_question_content and admin_transition_question_review
--               to prevent lost updates when two reviewers edit concurrently.
-- Safety:    Non-destructive. Preserves all 4,400 staging questions and statuses.
-- ============================================================================

-- 1. CRITICAL: Eliminate TRUNCATE/TRIGGER/REFERENCES/anon SELECT on question_review_events
REVOKE ALL ON TABLE public.question_review_events FROM PUBLIC;
REVOKE ALL ON TABLE public.question_review_events FROM anon;
REVOKE ALL ON TABLE public.question_review_events FROM authenticated;
GRANT SELECT ON TABLE public.question_review_events TO authenticated;

-- Also lock down the sequence so anon/authenticated cannot advance/alter it directly
REVOKE ALL ON SEQUENCE public.question_review_events_id_seq FROM PUBLIC, anon, authenticated;

-- 2. MEDIUM: Fix is_any_governance_admin() to include 'admin' and 'viewer'
CREATE OR REPLACE FUNCTION public.is_any_governance_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_roles ar
    WHERE ar.user_id = (SELECT auth.uid())
      AND ar.role IN ('super_admin', 'admin', 'content_admin', 'content_editor', 'read_only_admin', 'analyst', 'viewer')
  );
$$;

-- 3. CRITICAL: Remove 'APPROVED' from learner/anon SELECT policy on public.questions
DROP POLICY IF EXISTS questions_select_published_or_admin ON public.questions;
CREATE POLICY questions_select_published_or_admin
  ON public.questions
  FOR SELECT
  TO public
  USING (
    content_status = 'PUBLISHED'
    OR public.is_any_governance_admin()
    OR public.is_admin()
  );

-- 4. HIGH: Enforce RPC-only audited mutations + publication guard in guard_question_publication()
CREATE OR REPLACE FUNCTION public.guard_question_publication()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_in_rpc boolean := (coalesce(current_setting('jifuno.in_review_rpc', true), '') = '1');
BEGIN
  -- Block direct un-audited UPDATE bypasses from PostgREST (authenticated/anon)
  IF TG_OP = 'UPDATE' AND current_user IN ('authenticated', 'anon') AND NOT v_in_rpc THEN
    RAISE EXCEPTION 'Direct UPDATE on public.questions is prohibited. Use audited review RPCs (admin_transition_question_review / admin_update_question_content).'
      USING ERRCODE = '42501';
  END IF;

  -- Never allow publishing an UNVERIFIED or NEEDS_REVIEW question
  IF (NEW.content_status = 'PUBLISHED' OR NEW.review_status = 'PUBLISHED') THEN
    IF NEW.verification_status IS DISTINCT FROM 'VERIFIED' THEN
      RAISE EXCEPTION 'Publication blocked: question % must have verification_status = VERIFIED before publishing (got %).',
        NEW.id, NEW.verification_status
        USING ERRCODE = '42501';
    END IF;

    IF NEW.review_status NOT IN ('APPROVED', 'VERIFIED', 'PUBLISHED') THEN
      RAISE EXCEPTION 'Publication blocked: question % must be APPROVED/VERIFIED before publishing (got review_status=%).',
        NEW.id, NEW.review_status
        USING ERRCODE = '42501';
    END IF;

    -- Block direct INSERT already marked PUBLISHED
    IF TG_OP = 'INSERT' THEN
      RAISE EXCEPTION 'Publication blocked: new questions cannot be inserted directly as PUBLISHED.'
        USING ERRCODE = '42501';
    END IF;

    -- Enforce publish permission for authenticated callers (allows postgres/service_role migrations)
    IF current_user = 'authenticated' AND NOT (public.can_publish_admin_content() OR public.is_admin()) THEN
      RAISE EXCEPTION 'Publication blocked: caller lacks content publish permission.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- 5. HIGH: Harden legacy admin_set_question_status (revoke PUBLIC/anon, sync review_status + event log)
REVOKE ALL ON FUNCTION public.admin_set_question_status(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_set_question_status(text, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_set_question_status(text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_question_status(
  p_question_id text,
  p_status text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_row public.questions%ROWTYPE;
  v_actor uuid := (SELECT auth.uid());
  v_next_review text;
BEGIN
  IF NOT (public.is_content_reviewer_admin() OR public.is_admin()) THEN
    RAISE EXCEPTION 'Access denied: content reviewer role required.' USING ERRCODE = '42501';
  END IF;

  IF p_status NOT IN ('DRAFT','REVIEW','PUBLISHED','ARCHIVED') THEN
    RAISE EXCEPTION 'Invalid status %', p_status USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_row FROM public.questions WHERE id = p_question_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Question % not found', p_question_id USING ERRCODE = 'P0002';
  END IF;

  IF p_status = 'PUBLISHED' THEN
    IF NOT (public.can_publish_admin_content() OR public.is_admin()) THEN
      RAISE EXCEPTION 'Access denied: publish permission required.' USING ERRCODE = '42501';
    END IF;
    IF v_row.verification_status IS DISTINCT FROM 'VERIFIED' OR v_row.review_status NOT IN ('APPROVED', 'VERIFIED', 'PUBLISHED') THEN
      RAISE EXCEPTION 'Publication blocked: question % must be APPROVED and VERIFIED before publishing.', p_question_id USING ERRCODE = '42501';
    END IF;
    v_next_review := 'PUBLISHED';
  ELSIF p_status = 'REVIEW' THEN
    v_next_review := 'REVIEW';
  ELSE
    v_next_review := v_row.review_status;
  END IF;

  PERFORM set_config('jifuno.in_review_rpc', '1', true);

  UPDATE public.questions
  SET content_status = p_status,
      review_status = v_next_review,
      last_reviewed_by = v_actor,
      last_reviewed_at = timezone('utc', now()),
      updated_at = timezone('utc', now())
  WHERE id = p_question_id;

  INSERT INTO public.question_review_events (
    question_id, actor_id, action,
    from_review_status, to_review_status,
    from_content_status, to_content_status,
    from_verification_status, to_verification_status,
    reason
  ) VALUES (
    p_question_id, v_actor, 'LEGACY_STATUS_CHANGE',
    v_row.review_status, v_next_review,
    v_row.content_status, p_status,
    v_row.verification_status, v_row.verification_status,
    'Status updated via admin_set_question_status'
  );

  INSERT INTO public.admin_audit_log (actor_id, action, entity, entity_id, details)
  VALUES (v_actor, 'question.status_changed', 'question', p_question_id, jsonb_build_object('from', v_row.content_status, 'to', p_status));

  RETURN jsonb_build_object('success', true, 'question_id', p_question_id, 'from', v_row.content_status, 'to', p_status);
END;
$$;

-- 6. MEDIUM: Add optimistic concurrency (p_expected_updated_at) + RPC context flag
-- Drop old 6-arg & 3-arg signatures so there is no ambiguous overload
DROP FUNCTION IF EXISTS public.admin_transition_question_review(text, text, text, jsonb, uuid, boolean);
CREATE OR REPLACE FUNCTION public.admin_transition_question_review(
  p_question_id text,
  p_action text,
  p_reason text DEFAULT NULL,
  p_checklist jsonb DEFAULT NULL,
  p_assigned_to uuid DEFAULT NULL,
  p_curriculum_flag boolean DEFAULT NULL,
  p_expected_updated_at timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_row public.questions%ROWTYPE;
  v_actor uuid := (SELECT auth.uid());
  v_action text := upper(trim(coalesce(p_action, '')));
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
  v_next_review text;
  v_next_content text;
  v_next_verif text;
  v_next_flag boolean;
  v_next_assigned uuid;
  v_next_checklist jsonb;
  v_now timestamptz := clock_timestamp();
BEGIN
  IF NOT (public.is_content_reviewer_admin() OR public.is_admin()) THEN
    RAISE EXCEPTION 'Access denied: Content reviewer admin role required.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_row FROM public.questions WHERE id = p_question_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Question % not found.', p_question_id USING ERRCODE = 'P0002';
  END IF;

  -- Optimistic concurrency guard: detect concurrent edits/transitions
  IF p_expected_updated_at IS NOT NULL AND v_row.updated_at IS DISTINCT FROM p_expected_updated_at THEN
    RAISE EXCEPTION 'Conflict: question % was modified by another reviewer at %. Refresh before applying %.',
      p_question_id, v_row.updated_at, v_action
      USING ERRCODE = '40001';
  END IF;

  v_next_review := v_row.review_status;
  v_next_content := v_row.content_status;
  v_next_verif := v_row.verification_status;
  v_next_flag := v_row.curriculum_mapping_flagged;
  v_next_assigned := v_row.assigned_reviewer_id;
  v_next_checklist := coalesce(p_checklist, v_row.review_checklist);

  IF v_action = 'START_REVIEW' THEN
    v_next_review := 'UNDER_REVIEW';
    v_next_assigned := coalesce(p_assigned_to, v_actor);
  ELSIF v_action = 'SAVE_DRAFT' THEN
    IF v_next_review IN ('GENERATED', 'IMPORTED', 'REVIEW') THEN
      v_next_review := 'UNDER_REVIEW';
    END IF;
    IF p_curriculum_flag IS NOT NULL THEN
      v_next_flag := p_curriculum_flag;
    END IF;
  ELSIF v_action = 'APPROVE' THEN
    v_next_review := 'APPROVED';
    v_next_content := CASE WHEN v_row.content_status = 'PUBLISHED' THEN 'PUBLISHED' ELSE 'REVIEW' END;
  ELSIF v_action = 'VERIFY' THEN
    IF v_row.review_status NOT IN ('APPROVED', 'VERIFIED', 'PUBLISHED') THEN
      RAISE EXCEPTION 'Cannot verify question % before it is APPROVED (current review_status=%).',
        p_question_id, v_row.review_status USING ERRCODE = '22023';
    END IF;
    v_next_review := 'VERIFIED';
    v_next_verif := 'VERIFIED';
  ELSIF v_action = 'PUBLISH' THEN
    IF NOT (public.can_publish_admin_content() OR public.is_admin()) THEN
      RAISE EXCEPTION 'Access denied: Publish permission required (super_admin or can_publish_content=true).' USING ERRCODE = '42501';
    END IF;
    IF v_row.verification_status IS DISTINCT FROM 'VERIFIED' OR v_row.review_status NOT IN ('APPROVED', 'VERIFIED', 'PUBLISHED') THEN
      RAISE EXCEPTION 'Publication blocked: question % must be APPROVED and VERIFIED before publishing.', p_question_id USING ERRCODE = '42501';
    END IF;
    v_next_review := 'PUBLISHED';
    v_next_content := 'PUBLISHED';
  ELSIF v_action = 'UNPUBLISH' THEN
    IF NOT (public.can_publish_admin_content() OR public.is_admin()) THEN
      RAISE EXCEPTION 'Access denied: Publish permission required to unpublish.' USING ERRCODE = '42501';
    END IF;
    IF v_reason IS NULL OR char_length(v_reason) < 3 THEN
      RAISE EXCEPTION 'A reason (min 3 characters) is required to UNPUBLISH.' USING ERRCODE = '22023';
    END IF;
    v_next_review := 'VERIFIED';
    v_next_content := 'REVIEW';
  ELSIF v_action = 'REQUEST_CORRECTION' THEN
    IF v_reason IS NULL OR char_length(v_reason) < 3 THEN
      RAISE EXCEPTION 'A reason (min 3 characters) is required to REQUEST_CORRECTION.' USING ERRCODE = '22023';
    END IF;
    v_next_review := 'CORRECTION_REQUIRED';
    v_next_content := 'REVIEW';
    v_next_verif := 'NEEDS_REVIEW';
  ELSIF v_action = 'REJECT' THEN
    IF v_reason IS NULL OR char_length(v_reason) < 3 THEN
      RAISE EXCEPTION 'A reason (min 3 characters) is required to REJECT.' USING ERRCODE = '22023';
    END IF;
    v_next_review := 'REJECTED';
    v_next_content := 'REJECTED';
    v_next_verif := 'UNVERIFIED';
  ELSIF v_action = 'FLAG_CURRICULUM' THEN
    IF v_reason IS NULL OR char_length(v_reason) < 3 THEN
      RAISE EXCEPTION 'A reason (min 3 characters) is required to flag curriculum mapping.' USING ERRCODE = '22023';
    END IF;
    v_next_flag := coalesce(p_curriculum_flag, true);
    IF v_next_flag THEN
      v_next_review := 'CORRECTION_REQUIRED';
      v_next_content := 'REVIEW';
      v_next_verif := 'NEEDS_REVIEW';
    END IF;
  ELSIF v_action = 'REASSIGN' THEN
    v_next_assigned := p_assigned_to;
  ELSE
    RAISE EXCEPTION 'Unsupported review action: %', v_action USING ERRCODE = '22023';
  END IF;

  PERFORM set_config('jifuno.in_review_rpc', '1', true);

  UPDATE public.questions
  SET review_status = v_next_review,
      content_status = v_next_content,
      verification_status = v_next_verif,
      curriculum_mapping_flagged = v_next_flag,
      assigned_reviewer_id = v_next_assigned,
      review_checklist = v_next_checklist,
      last_review_note = coalesce(v_reason, last_review_note),
      last_reviewed_by = v_actor,
      last_reviewed_at = v_now,
      updated_at = v_now
  WHERE id = p_question_id;

  INSERT INTO public.question_review_events (
    question_id, actor_id, action,
    from_review_status, to_review_status,
    from_content_status, to_content_status,
    from_verification_status, to_verification_status,
    reason, checklist, curriculum_mapping_flagged, assigned_to
  ) VALUES (
    p_question_id, v_actor, v_action,
    v_row.review_status, v_next_review,
    v_row.content_status, v_next_content,
    v_row.verification_status, v_next_verif,
    v_reason, v_next_checklist, v_next_flag, v_next_assigned
  );

  INSERT INTO public.admin_audit_log (actor_id, action, entity, entity_id, details)
  VALUES (
    v_actor,
    'question.review.' || lower(v_action),
    'question',
    p_question_id,
    jsonb_build_object(
      'from_review_status', v_row.review_status,
      'to_review_status', v_next_review,
      'from_content_status', v_row.content_status,
      'to_content_status', v_next_content,
      'from_verification_status', v_row.verification_status,
      'to_verification_status', v_next_verif,
      'reason', v_reason,
      'assigned_to', v_next_assigned,
      'curriculum_mapping_flagged', v_next_flag
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'question_id', p_question_id,
    'review_status', v_next_review,
    'content_status', v_next_content,
    'verification_status', v_next_verif,
    'updated_at', v_now
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_transition_question_review(text, text, text, jsonb, uuid, boolean, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_transition_question_review(text, text, text, jsonb, uuid, boolean, timestamptz) TO authenticated;

-- Update admin_update_question_content with optimistic concurrency + RPC flag
DROP FUNCTION IF EXISTS public.admin_update_question_content(text, jsonb, text);
CREATE OR REPLACE FUNCTION public.admin_update_question_content(
  p_question_id text,
  p_patch jsonb,
  p_reason text DEFAULT NULL,
  p_expected_updated_at timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_old public.questions%ROWTYPE;
  v_new public.questions%ROWTYPE;
  v_actor uuid := (SELECT auth.uid());
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
  v_now timestamptz := clock_timestamp();
  v_changed_fields text[] := ARRAY[]::text[];
BEGIN
  IF NOT (public.is_content_reviewer_admin() OR public.is_admin()) THEN
    RAISE EXCEPTION 'Access denied: Content reviewer admin role required.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_old FROM public.questions WHERE id = p_question_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Question % not found.', p_question_id USING ERRCODE = 'P0002';
  END IF;

  -- Optimistic concurrency guard: prevent lost updates
  IF p_expected_updated_at IS NOT NULL AND v_old.updated_at IS DISTINCT FROM p_expected_updated_at THEN
    RAISE EXCEPTION 'Conflict: question % was modified by another reviewer at %. Refresh before saving.',
      p_question_id, v_old.updated_at
      USING ERRCODE = '40001';
  END IF;

  IF p_patch ? 'prompt' THEN v_changed_fields := array_append(v_changed_fields, 'prompt'); END IF;
  IF p_patch ? 'story_scenario' THEN v_changed_fields := array_append(v_changed_fields, 'story_scenario'); END IF;
  IF p_patch ? 'blank_template' THEN v_changed_fields := array_append(v_changed_fields, 'blank_template'); END IF;
  IF p_patch ? 'difficulty' THEN v_changed_fields := array_append(v_changed_fields, 'difficulty'); END IF;
  IF p_patch ? 'options' THEN v_changed_fields := array_append(v_changed_fields, 'options'); END IF;
  IF p_patch ? 'correct_option_id' THEN v_changed_fields := array_append(v_changed_fields, 'correct_option_id'); END IF;
  IF p_patch ? 'correct_boolean' THEN v_changed_fields := array_append(v_changed_fields, 'correct_boolean'); END IF;
  IF p_patch ? 'fill_blank_answers' THEN v_changed_fields := array_append(v_changed_fields, 'fill_blank_answers'); END IF;
  IF p_patch ? 'matching_pairs' THEN v_changed_fields := array_append(v_changed_fields, 'matching_pairs'); END IF;
  IF p_patch ? 'correct_order_ids' THEN v_changed_fields := array_append(v_changed_fields, 'correct_order_ids'); END IF;
  IF p_patch ? 'explanation' THEN v_changed_fields := array_append(v_changed_fields, 'explanation'); END IF;
  IF p_patch ? 'hint' THEN v_changed_fields := array_append(v_changed_fields, 'hint'); END IF;
  IF p_patch ? 'metadata' THEN v_changed_fields := array_append(v_changed_fields, 'metadata'); END IF;

  PERFORM set_config('jifuno.in_review_rpc', '1', true);

  UPDATE public.questions
  SET
    prompt = CASE WHEN p_patch ? 'prompt' THEN p_patch ->> 'prompt' ELSE prompt END,
    story_scenario = CASE WHEN p_patch ? 'story_scenario' THEN p_patch ->> 'story_scenario' ELSE story_scenario END,
    blank_template = CASE WHEN p_patch ? 'blank_template' THEN p_patch ->> 'blank_template' ELSE blank_template END,
    difficulty = CASE WHEN p_patch ? 'difficulty' THEN upper(p_patch ->> 'difficulty') ELSE difficulty END,
    options = CASE WHEN p_patch ? 'options' THEN p_patch -> 'options' ELSE options END,
    correct_option_id = CASE WHEN p_patch ? 'correct_option_id' THEN p_patch ->> 'correct_option_id' ELSE correct_option_id END,
    correct_boolean = CASE WHEN p_patch ? 'correct_boolean' THEN (p_patch ->> 'correct_boolean')::boolean ELSE correct_boolean END,
    fill_blank_answers = CASE WHEN p_patch ? 'fill_blank_answers' THEN p_patch -> 'fill_blank_answers' ELSE fill_blank_answers END,
    matching_pairs = CASE WHEN p_patch ? 'matching_pairs' THEN p_patch -> 'matching_pairs' ELSE matching_pairs END,
    correct_order_ids = CASE WHEN p_patch ? 'correct_order_ids' THEN p_patch -> 'correct_order_ids' ELSE correct_order_ids END,
    explanation = CASE WHEN p_patch ? 'explanation' THEN p_patch ->> 'explanation' ELSE explanation END,
    hint = CASE WHEN p_patch ? 'hint' THEN p_patch ->> 'hint' ELSE hint END,
    metadata = CASE WHEN p_patch ? 'metadata' THEN p_patch -> 'metadata' ELSE metadata END,
    -- Editing content resets verification to UNVERIFIED so edited items must be re-verified
    verification_status = CASE WHEN v_old.verification_status = 'VERIFIED' THEN 'UNVERIFIED' ELSE verification_status END,
    review_status = CASE WHEN v_old.review_status IN ('APPROVED', 'VERIFIED') THEN 'UNDER_REVIEW' ELSE review_status END,
    last_reviewed_by = v_actor,
    last_reviewed_at = v_now,
    updated_at = v_now
  WHERE id = p_question_id
  RETURNING * INTO v_new;

  INSERT INTO public.question_review_events (
    question_id, actor_id, action,
    from_review_status, to_review_status,
    from_content_status, to_content_status,
    from_verification_status, to_verification_status,
    reason, changes
  ) VALUES (
    p_question_id, v_actor, 'EDIT_CONTENT',
    v_old.review_status, v_new.review_status,
    v_old.content_status, v_new.content_status,
    v_old.verification_status, v_new.verification_status,
    v_reason, jsonb_build_object('changed_fields', to_jsonb(v_changed_fields))
  );

  INSERT INTO public.admin_audit_log (actor_id, action, entity, entity_id, details)
  VALUES (
    v_actor, 'question.content_edited', 'question', p_question_id,
    jsonb_build_object('changed_fields', to_jsonb(v_changed_fields), 'reason', v_reason)
  );

  RETURN jsonb_build_object(
    'success', true,
    'question_id', p_question_id,
    'changed_fields', to_jsonb(v_changed_fields),
    'detected_errors', to_jsonb(public.compute_question_detected_errors(v_new)),
    'updated_at', v_now
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_question_content(text, jsonb, text, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_question_content(text, jsonb, text, timestamptz) TO authenticated;
