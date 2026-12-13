-- ============================================================================
-- Migration: 20261213000001_admin_question_review_workflow.sql
-- Purpose:
--   1. Non-destructively extend public.questions with structured human-review
--      tracking columns while preserving all existing 4,400 REVIEW/UNVERIFIED rows.
--   2. Create immutable public.question_review_events table for full reviewer
--      accountability and audit history.
--   3. Harden public.questions RLS (remove permissive public SELECT; enforce
--      published-only access for learners/anon and role-based admin access).
--   4. Add DB-level publication guard trigger so UNVERIFIED questions can never
--      be published even via direct SQL.
--   5. Create SECURITY DEFINER RPCs for live dashboard summary, server-side
--      filtered/paginated review queue, question detail, controlled lifecycle
--      transitions, inline content editing, and safe partial-failure bulk review.
-- Target: jifuno-staging (hmbpethyexejjvvizqpo) ONLY.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Non-destructive review columns on public.questions
-- ----------------------------------------------------------------------------
ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS review_status text NOT NULL DEFAULT 'REVIEW',
  ADD COLUMN IF NOT EXISTS assigned_reviewer_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS last_review_note text NULL,
  ADD COLUMN IF NOT EXISTS last_reviewed_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS last_reviewed_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS review_checklist jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS curriculum_mapping_flagged boolean NOT NULL DEFAULT false;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'questions_review_status_check'
      AND conrelid = 'public.questions'::regclass
  ) THEN
    ALTER TABLE public.questions
      ADD CONSTRAINT questions_review_status_check
      CHECK (
        review_status = ANY (
          ARRAY[
            'GENERATED'::text,
            'IMPORTED'::text,
            'REVIEW'::text,
            'UNDER_REVIEW'::text,
            'CORRECTION_REQUIRED'::text,
            'REJECTED'::text,
            'APPROVED'::text,
            'VERIFIED'::text,
            'PUBLISHED'::text
          ]
        )
      );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_questions_review_status ON public.questions (review_status);
CREATE INDEX IF NOT EXISTS idx_questions_grade_review_status ON public.questions (grade_id, review_status);
CREATE INDEX IF NOT EXISTS idx_questions_content_verification ON public.questions (content_status, verification_status);
CREATE INDEX IF NOT EXISTS idx_questions_sub_strand_id ON public.questions (sub_strand_id);
CREATE INDEX IF NOT EXISTS idx_questions_created_at ON public.questions (created_at DESC);

-- ----------------------------------------------------------------------------
-- 2. Immutable append-only public.question_review_events table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.question_review_events (
  id bigserial PRIMARY KEY,
  question_id text NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  actor_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  from_review_status text NULL,
  to_review_status text NULL,
  from_content_status text NULL,
  to_content_status text NULL,
  from_verification_status text NULL,
  to_verification_status text NULL,
  reason text NULL,
  checklist jsonb NOT NULL DEFAULT '{}'::jsonb,
  curriculum_mapping_flagged boolean NULL,
  assigned_to uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  changes jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_qre_question_created ON public.question_review_events (question_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_qre_actor_created ON public.question_review_events (actor_id, created_at DESC);

ALTER TABLE public.question_review_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS question_review_events_admin_select ON public.question_review_events;
CREATE POLICY question_review_events_admin_select
  ON public.question_review_events
  FOR SELECT
  TO authenticated
  USING (public.is_any_governance_admin() OR public.is_admin());

REVOKE INSERT, UPDATE, DELETE ON public.question_review_events FROM anon, authenticated;
GRANT SELECT ON public.question_review_events TO authenticated;

-- ----------------------------------------------------------------------------
-- 3. Role helper alignment & hardened RLS on public.questions
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_content_reviewer_admin()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_roles ar
    WHERE ar.user_id = (SELECT auth.uid())
      AND ar.role IN ('super_admin', 'admin', 'content_admin', 'content_editor')
  );
$$;

CREATE OR REPLACE FUNCTION public.can_publish_admin_content()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_roles ar
    WHERE ar.user_id = (SELECT auth.uid())
      AND (
        ar.role IN ('super_admin', 'admin')
        OR (ar.role IN ('content_admin', 'content_editor') AND ar.can_publish_content = true)
      )
  );
$$;

ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS questions_select_all ON public.questions;
DROP POLICY IF EXISTS questions_select_published ON public.questions;
DROP POLICY IF EXISTS questions_select_published_or_admin ON public.questions;

CREATE POLICY questions_select_published_or_admin
  ON public.questions
  FOR SELECT
  TO public
  USING (
    content_status IN ('PUBLISHED', 'APPROVED')
    OR public.is_any_governance_admin()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS questions_admin_insert ON public.questions;
CREATE POLICY questions_admin_insert
  ON public.questions
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_content_reviewer_admin() OR public.is_admin());

DROP POLICY IF EXISTS questions_admin_update ON public.questions;
CREATE POLICY questions_admin_update
  ON public.questions
  FOR UPDATE
  TO authenticated
  USING (public.is_content_reviewer_admin() OR public.is_admin())
  WITH CHECK (public.is_content_reviewer_admin() OR public.is_admin());

DROP POLICY IF EXISTS questions_admin_delete ON public.questions;
CREATE POLICY questions_admin_delete
  ON public.questions
  FOR DELETE
  TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin'::text]));

-- ----------------------------------------------------------------------------
-- 4. Database-level publication & integrity guard trigger on public.questions
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_question_publication()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  -- Never allow publishing an UNVERIFIED or NEEDS_REVIEW question
  IF (NEW.content_status = 'PUBLISHED' OR NEW.review_status = 'PUBLISHED') THEN
    IF NEW.verification_status IS DISTINCT FROM 'VERIFIED' THEN
      RAISE EXCEPTION 'Publication blocked: question % must have verification_status = VERIFIED before publishing (got %).',
        NEW.id, NEW.verification_status
        USING ERRCODE = '23514';
    END IF;

    IF TG_OP = 'INSERT' THEN
      RAISE EXCEPTION 'Publication blocked: new question % cannot be inserted directly as PUBLISHED.', NEW.id
        USING ERRCODE = '23514';
    END IF;

    IF TG_OP = 'UPDATE' AND OLD.review_status NOT IN ('APPROVED', 'VERIFIED', 'PUBLISHED') THEN
      RAISE EXCEPTION 'Publication blocked: question % must be APPROVED and VERIFIED before publishing (current review_status: %).',
        NEW.id, OLD.review_status
        USING ERRCODE = '23514';
    END IF;

    IF (SELECT auth.uid()) IS NOT NULL AND NOT public.can_publish_admin_content() THEN
      RAISE EXCEPTION 'Access denied: publishing requires super_admin/admin or explicit can_publish_content authorization.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  NEW.updated_at := timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_question_publication ON public.questions;
CREATE TRIGGER trg_guard_question_publication
  BEFORE INSERT OR UPDATE ON public.questions
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_question_publication();

-- ----------------------------------------------------------------------------
-- 5. Helper: compute structural detected errors for a question row
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.compute_question_detected_errors(q public.questions)
RETURNS text[]
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  errs text[] := ARRAY[]::text[];
  opts jsonb := COALESCE(q.options, '[]'::jsonb);
  pairs jsonb := COALESCE(q.matching_pairs, '[]'::jsonb);
  order_ids jsonb := COALESCE(q.correct_order_ids, '[]'::jsonb);
  fb jsonb := COALESCE(q.fill_blank_answers, '[]'::jsonb);
  meta jsonb := COALESCE(q.metadata, '{}'::jsonb);
  opt_ids text[];
  bad_pair_cnt integer;
BEGIN
  IF q.prompt IS NULL OR length(trim(q.prompt)) = 0 THEN
    errs := array_append(errs, 'MISSING_PROMPT');
  END IF;
  IF q.sub_strand_id IS NULL OR length(trim(q.sub_strand_id)) = 0 THEN
    errs := array_append(errs, 'MISSING_SUB_STRAND');
  END IF;
  IF q.explanation IS NULL OR length(trim(q.explanation)) = 0 THEN
    errs := array_append(errs, 'MISSING_EXPLANATION');
  END IF;
  IF q.hint IS NULL OR length(trim(q.hint)) = 0 THEN
    errs := array_append(errs, 'MISSING_HINT');
  END IF;

  IF q.type IN ('MULTIPLE_CHOICE', 'SCENARIO', 'IMAGE_LABEL', 'LISTEN_CHOOSE', 'READING_COMPREHENSION') THEN
    IF jsonb_typeof(opts) <> 'array' OR jsonb_array_length(opts) < 2 THEN
      errs := array_append(errs, 'INSUFFICIENT_OPTIONS');
    ELSE
      SELECT array_agg(el->>'id') INTO opt_ids FROM jsonb_array_elements(opts) el;
      IF q.correct_option_id IS NULL OR NOT (q.correct_option_id = ANY (COALESCE(opt_ids, ARRAY[]::text[]))) THEN
        errs := array_append(errs, 'INVALID_CORRECT_OPTION');
      END IF;
      IF (SELECT COUNT(*) FROM jsonb_array_elements(opts) el) <> (SELECT COUNT(DISTINCT el->>'id') FROM jsonb_array_elements(opts) el) THEN
        errs := array_append(errs, 'DUPLICATE_OPTION_IDS');
      END IF;
    END IF;
    IF q.type = 'SCENARIO' AND (q.story_scenario IS NULL OR length(trim(q.story_scenario)) = 0) THEN
      errs := array_append(errs, 'MISSING_SCENARIO_CONTEXT');
    END IF;
  ELSIF q.type = 'TRUE_FALSE' THEN
    IF q.correct_boolean IS NULL THEN
      errs := array_append(errs, 'MISSING_BOOLEAN_ANSWER');
    END IF;
  ELSIF q.type IN ('FILL_BLANK', 'WORD_BUILDER') THEN
    IF jsonb_typeof(fb) <> 'array' OR jsonb_array_length(fb) = 0 THEN
      errs := array_append(errs, 'MISSING_FILL_BLANK_ANSWERS');
    END IF;
  ELSIF q.type = 'NUMBER_ENTRY' THEN
    IF (jsonb_typeof(fb) <> 'array' OR jsonb_array_length(fb) = 0) AND (meta->'numericAnswer'->>'value') IS NULL THEN
      errs := array_append(errs, 'MISSING_NUMERIC_ANSWER');
    END IF;
    IF (meta->'numericAnswer'->>'value') IS NULL THEN
      errs := array_append(errs, 'MISSING_NUMERIC_METADATA');
    END IF;
  ELSIF q.type = 'MATCHING' THEN
    IF jsonb_typeof(pairs) <> 'array' OR jsonb_array_length(pairs) < 2 THEN
      errs := array_append(errs, 'INSUFFICIENT_MATCHING_PAIRS');
    ELSE
      SELECT COUNT(*) INTO bad_pair_cnt
      FROM jsonb_array_elements(pairs) el
      WHERE COALESCE(el->>'leftId', '') = ''
         OR COALESCE(el->>'rightId', '') = ''
         OR COALESCE(el->>'leftText', '') = ''
         OR COALESCE(el->>'rightText', '') = '';
      IF bad_pair_cnt > 0 THEN
        errs := array_append(errs, 'INVALID_MATCHING_PAIR_FIELDS');
      END IF;
    END IF;
  ELSIF q.type = 'ORDERING' THEN
    IF jsonb_typeof(opts) <> 'array' OR jsonb_array_length(opts) < 2 OR jsonb_typeof(order_ids) <> 'array' OR jsonb_array_length(order_ids) < 2 THEN
      errs := array_append(errs, 'INVALID_ORDERING_ITEMS');
    END IF;
  END IF;

  RETURN errs;
END;
$$;

-- ----------------------------------------------------------------------------
-- 6. RPC: admin_get_question_review_summary()
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_get_question_review_summary()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_totals jsonb;
  v_by_grade jsonb;
  v_batches jsonb;
  v_learning_areas jsonb;
BEGIN
  IF NOT (public.is_any_governance_admin() OR public.is_admin()) THEN
    RAISE EXCEPTION 'Access denied: Admin role required.' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'total_imported', COUNT(*),
    'awaiting_review', COUNT(*) FILTER (WHERE review_status IN ('GENERATED', 'IMPORTED', 'REVIEW')),
    'under_review', COUNT(*) FILTER (WHERE review_status = 'UNDER_REVIEW'),
    'approved', COUNT(*) FILTER (WHERE review_status = 'APPROVED'),
    'rejected', COUNT(*) FILTER (WHERE review_status = 'REJECTED'),
    'correction_required', COUNT(*) FILTER (WHERE review_status = 'CORRECTION_REQUIRED'),
    'verified', COUNT(*) FILTER (WHERE verification_status = 'VERIFIED' OR review_status = 'VERIFIED'),
    'published', COUNT(*) FILTER (WHERE content_status = 'PUBLISHED' OR review_status = 'PUBLISHED'),
    'detected_errors', COUNT(*) FILTER (WHERE array_length(public.compute_question_detected_errors(q), 1) > 0),
    'curriculum_flagged', COUNT(*) FILTER (WHERE curriculum_mapping_flagged = true)
  ) INTO v_totals
  FROM public.questions q;

  SELECT COALESCE(jsonb_agg(row_to_json(g) ORDER BY g.sort_num), '[]'::jsonb) INTO v_by_grade
  FROM (
    SELECT
      q.grade_id,
      COALESCE(NULLIF(regexp_replace(q.grade_id, '\D', '', 'g'), '')::int, 99) AS sort_num,
      COUNT(*) AS total,
      COUNT(*) FILTER (WHERE q.review_status IN ('GENERATED', 'IMPORTED', 'REVIEW')) AS awaiting_review,
      COUNT(*) FILTER (WHERE q.review_status = 'UNDER_REVIEW') AS under_review,
      COUNT(*) FILTER (WHERE q.review_status = 'APPROVED') AS approved,
      COUNT(*) FILTER (WHERE q.review_status = 'REJECTED') AS rejected,
      COUNT(*) FILTER (WHERE q.review_status = 'CORRECTION_REQUIRED') AS correction_required,
      COUNT(*) FILTER (WHERE q.verification_status = 'VERIFIED' OR q.review_status = 'VERIFIED') AS verified,
      COUNT(*) FILTER (WHERE q.content_status = 'PUBLISHED' OR q.review_status = 'PUBLISHED') AS published,
      COUNT(*) FILTER (WHERE array_length(public.compute_question_detected_errors(q), 1) > 0) AS detected_errors
    FROM public.questions q
    GROUP BY q.grade_id
  ) g;

  SELECT COALESCE(jsonb_agg(DISTINCT q.metadata->>'batch') FILTER (WHERE COALESCE(q.metadata->>'batch', '') <> ''), '[]'::jsonb)
  INTO v_batches
  FROM public.questions q;

  SELECT COALESCE(jsonb_agg(DISTINCT jsonb_build_object('id', la.id, 'name', la.name, 'code', la.code)), '[]'::jsonb)
  INTO v_learning_areas
  FROM public.questions q
  JOIN public.sub_strands ss ON ss.id = q.sub_strand_id
  JOIN public.strands st ON st.id = ss.strand_id
  JOIN public.learning_areas la ON la.id = st.learning_area_id;

  RETURN jsonb_build_object(
    'totals', v_totals,
    'by_grade', v_by_grade,
    'batches', v_batches,
    'learning_areas', v_learning_areas
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 7. RPC: admin_list_review_questions(...)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_list_review_questions(
  p_grade_id text DEFAULT NULL,
  p_learning_area_id text DEFAULT NULL,
  p_strand_id text DEFAULT NULL,
  p_sub_strand_id text DEFAULT NULL,
  p_type text DEFAULT NULL,
  p_difficulty text DEFAULT NULL,
  p_content_status text DEFAULT NULL,
  p_verification_status text DEFAULT NULL,
  p_review_status text DEFAULT NULL,
  p_batch text DEFAULT NULL,
  p_imported_date text DEFAULT NULL,
  p_only_errors boolean DEFAULT false,
  p_search text DEFAULT NULL,
  p_sort_by text DEFAULT 'created_at',
  p_sort_dir text DEFAULT 'desc',
  p_page integer DEFAULT 1,
  p_page_size integer DEFAULT 25
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_page integer := GREATEST(1, COALESCE(p_page, 1));
  v_size integer := LEAST(100, GREATEST(1, COALESCE(p_page_size, 25)));
  v_offset integer := (v_page - 1) * v_size;
  v_total bigint;
  v_rows jsonb;
  v_search text := NULLIF(trim(COALESCE(p_search, '')), '');
  v_sort_key text := lower(COALESCE(p_sort_by, 'created_at'));
  v_sort_dir text := CASE WHEN lower(COALESCE(p_sort_dir, 'desc')) = 'asc' THEN 'asc' ELSE 'desc' END;
BEGIN
  IF NOT (public.is_any_governance_admin() OR public.is_admin()) THEN
    RAISE EXCEPTION 'Access denied: Admin role required.' USING ERRCODE = '42501';
  END IF;

  WITH filtered AS (
    SELECT
      q.*,
      ss.title AS sub_strand_title,
      st.id AS strand_id,
      st.title AS strand_title,
      la.id AS learning_area_id,
      la.name AS learning_area_name,
      lo.description AS learning_outcome_description,
      public.compute_question_detected_errors(q) AS detected_errors
    FROM public.questions q
    LEFT JOIN public.sub_strands ss ON ss.id = q.sub_strand_id
    LEFT JOIN public.strands st ON st.id = ss.strand_id
    LEFT JOIN public.learning_areas la ON la.id = st.learning_area_id
    LEFT JOIN public.learning_outcomes lo ON lo.id = q.learning_outcome_id
    WHERE (p_grade_id IS NULL OR p_grade_id = '' OR p_grade_id = 'ALL' OR q.grade_id = p_grade_id)
      AND (p_learning_area_id IS NULL OR p_learning_area_id = '' OR p_learning_area_id = 'ALL' OR la.id = p_learning_area_id)
      AND (p_strand_id IS NULL OR p_strand_id = '' OR p_strand_id = 'ALL' OR st.id = p_strand_id)
      AND (p_sub_strand_id IS NULL OR p_sub_strand_id = '' OR p_sub_strand_id = 'ALL' OR q.sub_strand_id = p_sub_strand_id)
      AND (p_type IS NULL OR p_type = '' OR p_type = 'ALL' OR q.type = p_type)
      AND (p_difficulty IS NULL OR p_difficulty = '' OR p_difficulty = 'ALL' OR q.difficulty = p_difficulty)
      AND (p_content_status IS NULL OR p_content_status = '' OR p_content_status = 'ALL' OR q.content_status = p_content_status)
      AND (p_verification_status IS NULL OR p_verification_status = '' OR p_verification_status = 'ALL' OR q.verification_status = p_verification_status)
      AND (p_review_status IS NULL OR p_review_status = '' OR p_review_status = 'ALL' OR q.review_status = p_review_status)
      AND (p_batch IS NULL OR p_batch = '' OR p_batch = 'ALL' OR COALESCE(q.metadata->>'batch', '') = p_batch)
      AND (p_imported_date IS NULL OR p_imported_date = '' OR to_char(q.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') = p_imported_date)
      AND (NOT COALESCE(p_only_errors, false) OR array_length(public.compute_question_detected_errors(q), 1) > 0)
      AND (
        v_search IS NULL
        OR q.id ILIKE '%' || v_search || '%'
        OR q.prompt ILIKE '%' || v_search || '%'
        OR COALESCE(q.story_scenario, '') ILIKE '%' || v_search || '%'
        OR COALESCE(ss.title, '') ILIKE '%' || v_search || '%'
      )
  )
  SELECT COUNT(*) INTO v_total FROM filtered;

  WITH filtered AS (
    SELECT
      q.*,
      ss.title AS sub_strand_title,
      st.id AS strand_id,
      st.title AS strand_title,
      la.id AS learning_area_id,
      la.name AS learning_area_name,
      lo.description AS learning_outcome_description,
      public.compute_question_detected_errors(q) AS detected_errors
    FROM public.questions q
    LEFT JOIN public.sub_strands ss ON ss.id = q.sub_strand_id
    LEFT JOIN public.strands st ON st.id = ss.strand_id
    LEFT JOIN public.learning_areas la ON la.id = st.learning_area_id
    LEFT JOIN public.learning_outcomes lo ON lo.id = q.learning_outcome_id
    WHERE (p_grade_id IS NULL OR p_grade_id = '' OR p_grade_id = 'ALL' OR q.grade_id = p_grade_id)
      AND (p_learning_area_id IS NULL OR p_learning_area_id = '' OR p_learning_area_id = 'ALL' OR la.id = p_learning_area_id)
      AND (p_strand_id IS NULL OR p_strand_id = '' OR p_strand_id = 'ALL' OR st.id = p_strand_id)
      AND (p_sub_strand_id IS NULL OR p_sub_strand_id = '' OR p_sub_strand_id = 'ALL' OR q.sub_strand_id = p_sub_strand_id)
      AND (p_type IS NULL OR p_type = '' OR p_type = 'ALL' OR q.type = p_type)
      AND (p_difficulty IS NULL OR p_difficulty = '' OR p_difficulty = 'ALL' OR q.difficulty = p_difficulty)
      AND (p_content_status IS NULL OR p_content_status = '' OR p_content_status = 'ALL' OR q.content_status = p_content_status)
      AND (p_verification_status IS NULL OR p_verification_status = '' OR p_verification_status = 'ALL' OR q.verification_status = p_verification_status)
      AND (p_review_status IS NULL OR p_review_status = '' OR p_review_status = 'ALL' OR q.review_status = p_review_status)
      AND (p_batch IS NULL OR p_batch = '' OR p_batch = 'ALL' OR COALESCE(q.metadata->>'batch', '') = p_batch)
      AND (p_imported_date IS NULL OR p_imported_date = '' OR to_char(q.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') = p_imported_date)
      AND (NOT COALESCE(p_only_errors, false) OR array_length(public.compute_question_detected_errors(q), 1) > 0)
      AND (
        v_search IS NULL
        OR q.id ILIKE '%' || v_search || '%'
        OR q.prompt ILIKE '%' || v_search || '%'
        OR COALESCE(q.story_scenario, '') ILIKE '%' || v_search || '%'
        OR COALESCE(ss.title, '') ILIKE '%' || v_search || '%'
      )
  ),
  paged AS (
    SELECT *
    FROM filtered
    ORDER BY
      CASE WHEN v_sort_key = 'id' AND v_sort_dir = 'asc' THEN id END ASC,
      CASE WHEN v_sort_key = 'id' AND v_sort_dir = 'desc' THEN id END DESC,
      CASE WHEN v_sort_key = 'grade_id' AND v_sort_dir = 'asc' THEN grade_id END ASC,
      CASE WHEN v_sort_key = 'grade_id' AND v_sort_dir = 'desc' THEN grade_id END DESC,
      CASE WHEN v_sort_key = 'type' AND v_sort_dir = 'asc' THEN type END ASC,
      CASE WHEN v_sort_key = 'type' AND v_sort_dir = 'desc' THEN type END DESC,
      CASE WHEN v_sort_key = 'difficulty' AND v_sort_dir = 'asc' THEN difficulty END ASC,
      CASE WHEN v_sort_key = 'difficulty' AND v_sort_dir = 'desc' THEN difficulty END DESC,
      CASE WHEN v_sort_key = 'review_status' AND v_sort_dir = 'asc' THEN review_status END ASC,
      CASE WHEN v_sort_key = 'review_status' AND v_sort_dir = 'desc' THEN review_status END DESC,
      CASE WHEN v_sort_key = 'created_at' AND v_sort_dir = 'asc' THEN created_at END ASC,
      CASE WHEN v_sort_key = 'created_at' AND v_sort_dir = 'desc' THEN created_at END DESC,
      id ASC
    LIMIT v_size OFFSET v_offset
  )
  SELECT COALESCE(jsonb_agg(row_to_json(paged)), '[]'::jsonb) INTO v_rows FROM paged;

  RETURN jsonb_build_object(
    'items', v_rows,
    'total', v_total,
    'page', v_page,
    'page_size', v_size
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 8. RPC: admin_get_review_question_detail(p_question_id text)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_get_review_question_detail(p_question_id text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_item jsonb;
  v_events jsonb;
BEGIN
  IF NOT (public.is_any_governance_admin() OR public.is_admin()) THEN
    RAISE EXCEPTION 'Access denied: Admin role required.' USING ERRCODE = '42501';
  END IF;

  SELECT row_to_json(r)::jsonb INTO v_item
  FROM (
    SELECT
      q.*,
      ss.title AS sub_strand_title,
      st.id AS strand_id,
      st.title AS strand_title,
      la.id AS learning_area_id,
      la.name AS learning_area_name,
      lo.description AS learning_outcome_description,
      public.compute_question_detected_errors(q) AS detected_errors
    FROM public.questions q
    LEFT JOIN public.sub_strands ss ON ss.id = q.sub_strand_id
    LEFT JOIN public.strands st ON st.id = ss.strand_id
    LEFT JOIN public.learning_areas la ON la.id = st.learning_area_id
    LEFT JOIN public.learning_outcomes lo ON lo.id = q.learning_outcome_id
    WHERE q.id = p_question_id
  ) r;

  IF v_item IS NULL THEN
    RAISE EXCEPTION 'Question % not found.', p_question_id USING ERRCODE = 'P0002';
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(e) ORDER BY e.created_at DESC), '[]'::jsonb)
  INTO v_events
  FROM (
    SELECT * FROM public.question_review_events
    WHERE question_id = p_question_id
    ORDER BY created_at DESC
    LIMIT 50
  ) e;

  RETURN jsonb_build_object(
    'item', v_item,
    'events', v_events
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 9. RPC: admin_transition_question_review(...)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_transition_question_review(
  p_question_id text,
  p_action text,
  p_reason text DEFAULT NULL,
  p_checklist jsonb DEFAULT NULL,
  p_assigned_to uuid DEFAULT NULL,
  p_curriculum_flag boolean DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_q public.questions%ROWTYPE;
  v_action text := upper(trim(COALESCE(p_action, '')));
  v_reason text := NULLIF(trim(COALESCE(p_reason, '')), '');
  v_actor uuid := (SELECT auth.uid());
  v_new_review text;
  v_new_content text;
  v_new_ver text;
  v_new_checklist jsonb;
  v_new_assigned uuid;
  v_new_flag boolean;
  v_errs text[];
BEGIN
  IF NOT (public.is_content_reviewer_admin() OR public.is_admin()) THEN
    RAISE EXCEPTION 'Access denied: Content reviewer admin role required.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_q FROM public.questions WHERE id = p_question_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Question % not found.', p_question_id USING ERRCODE = 'P0002';
  END IF;

  v_new_review := v_q.review_status;
  v_new_content := v_q.content_status;
  v_new_ver := v_q.verification_status;
  v_new_checklist := COALESCE(p_checklist, v_q.review_checklist, '{}'::jsonb);
  v_new_assigned := COALESCE(p_assigned_to, v_q.assigned_reviewer_id);
  v_new_flag := COALESCE(p_curriculum_flag, v_q.curriculum_mapping_flagged);

  IF v_action = 'START_REVIEW' THEN
    v_new_review := 'UNDER_REVIEW';
    v_new_assigned := COALESCE(p_assigned_to, v_actor, v_q.assigned_reviewer_id);
  ELSIF v_action = 'SAVE_DRAFT' THEN
    IF v_q.review_status IN ('GENERATED', 'IMPORTED', 'REVIEW') THEN
      v_new_review := 'UNDER_REVIEW';
    END IF;
  ELSIF v_action = 'FLAG_CURRICULUM' THEN
    v_new_flag := COALESCE(p_curriculum_flag, true);
    IF v_new_flag AND v_reason IS NULL THEN
      RAISE EXCEPTION 'A reason is required when flagging curriculum mapping for correction.' USING ERRCODE = '22023';
    END IF;
  ELSIF v_action = 'REASSIGN' THEN
    IF p_assigned_to IS NULL THEN
      RAISE EXCEPTION 'assigned_to UUID is required for REASSIGN.' USING ERRCODE = '22023';
    END IF;
    v_new_assigned := p_assigned_to;
  ELSIF v_action = 'REQUEST_CORRECTION' THEN
    IF v_reason IS NULL THEN
      RAISE EXCEPTION 'A reason is required when requesting corrections.' USING ERRCODE = '22023';
    END IF;
    v_new_review := 'CORRECTION_REQUIRED';
    v_new_content := 'REVIEW';
    v_new_ver := 'NEEDS_REVIEW';
  ELSIF v_action = 'REJECT' THEN
    IF v_reason IS NULL THEN
      RAISE EXCEPTION 'A reason is required when rejecting a question.' USING ERRCODE = '22023';
    END IF;
    v_new_review := 'REJECTED';
    v_new_content := 'DRAFT';
    v_new_ver := 'NEEDS_REVIEW';
  ELSIF v_action = 'APPROVE' THEN
    v_errs := public.compute_question_detected_errors(v_q);
    IF array_length(v_errs, 1) > 0 THEN
      RAISE EXCEPTION 'Cannot approve question % with unresolved structural errors: %', p_question_id, array_to_string(v_errs, ', ')
        USING ERRCODE = '23514';
    END IF;
    v_new_review := 'APPROVED';
    v_new_content := 'REVIEW';
  ELSIF v_action = 'VERIFY' THEN
    v_errs := public.compute_question_detected_errors(v_q);
    IF array_length(v_errs, 1) > 0 THEN
      RAISE EXCEPTION 'Cannot verify question % with unresolved structural errors: %', p_question_id, array_to_string(v_errs, ', ')
        USING ERRCODE = '23514';
    END IF;
    IF v_q.review_status NOT IN ('APPROVED', 'VERIFIED') THEN
      RAISE EXCEPTION 'Question % must be APPROVED before marking VERIFIED (current: %).', p_question_id, v_q.review_status
        USING ERRCODE = '23514';
    END IF;
    v_new_review := 'VERIFIED';
    v_new_ver := 'VERIFIED';
    v_new_content := 'REVIEW';
  ELSIF v_action = 'PUBLISH' THEN
    IF NOT public.can_publish_admin_content() THEN
      RAISE EXCEPTION 'Access denied: Publishing requires super_admin/admin or explicit can_publish_content permission.' USING ERRCODE = '42501';
    END IF;
    IF v_q.verification_status IS DISTINCT FROM 'VERIFIED' OR v_q.review_status NOT IN ('VERIFIED', 'APPROVED') THEN
      RAISE EXCEPTION 'Publication blocked: question % must be APPROVED and VERIFIED before publishing.', p_question_id
        USING ERRCODE = '23514';
    END IF;
    v_new_review := 'PUBLISHED';
    v_new_content := 'PUBLISHED';
  ELSIF v_action = 'UNPUBLISH' THEN
    IF NOT public.can_publish_admin_content() THEN
      RAISE EXCEPTION 'Access denied: Unpublishing requires publish authorization.' USING ERRCODE = '42501';
    END IF;
    IF v_reason IS NULL THEN
      RAISE EXCEPTION 'A reason is required when unpublishing a question.' USING ERRCODE = '22023';
    END IF;
    v_new_review := 'VERIFIED';
    v_new_content := 'REVIEW';
  ELSE
    RAISE EXCEPTION 'Unsupported review action: %', v_action USING ERRCODE = '22023';
  END IF;

  UPDATE public.questions
  SET
    review_status = v_new_review,
    content_status = v_new_content,
    verification_status = v_new_ver,
    review_checklist = v_new_checklist,
    assigned_reviewer_id = v_new_assigned,
    curriculum_mapping_flagged = v_new_flag,
    last_review_note = COALESCE(v_reason, last_review_note),
    last_reviewed_by = v_actor,
    last_reviewed_at = timezone('utc'::text, now()),
    updated_at = timezone('utc'::text, now())
  WHERE id = p_question_id;

  INSERT INTO public.question_review_events (
    question_id, actor_id, action,
    from_review_status, to_review_status,
    from_content_status, to_content_status,
    from_verification_status, to_verification_status,
    reason, checklist, curriculum_mapping_flagged, assigned_to
  )
  VALUES (
    p_question_id, v_actor, v_action,
    v_q.review_status, v_new_review,
    v_q.content_status, v_new_content,
    v_q.verification_status, v_new_ver,
    v_reason, v_new_checklist, v_new_flag, v_new_assigned
  );

  INSERT INTO public.admin_audit_log (actor_id, action, entity, entity_id, details)
  VALUES (
    v_actor,
    'question.review_' || lower(v_action),
    'questions',
    p_question_id,
    jsonb_build_object(
      'from_review_status', v_q.review_status,
      'to_review_status', v_new_review,
      'from_content_status', v_q.content_status,
      'to_content_status', v_new_content,
      'from_verification_status', v_q.verification_status,
      'to_verification_status', v_new_ver,
      'reason', v_reason,
      'curriculum_mapping_flagged', v_new_flag
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'question_id', p_question_id,
    'review_status', v_new_review,
    'content_status', v_new_content,
    'verification_status', v_new_ver
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 10. RPC: admin_update_question_content(...)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_update_question_content(
  p_question_id text,
  p_patch jsonb,
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_q public.questions%ROWTYPE;
  v_updated public.questions%ROWTYPE;
  v_actor uuid := (SELECT auth.uid());
  v_reason text := NULLIF(trim(COALESCE(p_reason, '')), '');
  v_errs text[];
BEGIN
  IF NOT (public.is_content_reviewer_admin() OR public.is_admin()) THEN
    RAISE EXCEPTION 'Access denied: Content reviewer admin role required.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_q FROM public.questions WHERE id = p_question_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Question % not found.', p_question_id USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.questions
  SET
    prompt = CASE WHEN p_patch ? 'prompt' THEN p_patch->>'prompt' ELSE prompt END,
    story_scenario = CASE WHEN p_patch ? 'story_scenario' THEN p_patch->>'story_scenario' ELSE story_scenario END,
    difficulty = CASE WHEN p_patch ? 'difficulty' THEN p_patch->>'difficulty' ELSE difficulty END,
    options = CASE WHEN p_patch ? 'options' THEN p_patch->'options' ELSE options END,
    correct_option_id = CASE WHEN p_patch ? 'correct_option_id' THEN p_patch->>'correct_option_id' ELSE correct_option_id END,
    correct_boolean = CASE WHEN p_patch ? 'correct_boolean' THEN (p_patch->>'correct_boolean')::boolean ELSE correct_boolean END,
    matching_pairs = CASE WHEN p_patch ? 'matching_pairs' THEN p_patch->'matching_pairs' ELSE matching_pairs END,
    correct_order_ids = CASE WHEN p_patch ? 'correct_order_ids' THEN p_patch->'correct_order_ids' ELSE correct_order_ids END,
    fill_blank_answers = CASE WHEN p_patch ? 'fill_blank_answers' THEN p_patch->'fill_blank_answers' ELSE fill_blank_answers END,
    blank_template = CASE WHEN p_patch ? 'blank_template' THEN p_patch->>'blank_template' ELSE blank_template END,
    explanation = CASE WHEN p_patch ? 'explanation' THEN p_patch->>'explanation' ELSE explanation END,
    hint = CASE WHEN p_patch ? 'hint' THEN p_patch->>'hint' ELSE hint END,
    metadata = CASE WHEN p_patch ? 'metadata' THEN p_patch->'metadata' ELSE metadata END,
    curriculum_mapping_flagged = CASE WHEN p_patch ? 'curriculum_mapping_flagged' THEN (p_patch->>'curriculum_mapping_flagged')::boolean ELSE curriculum_mapping_flagged END,
    last_reviewed_by = v_actor,
    last_reviewed_at = timezone('utc'::text, now()),
    updated_at = timezone('utc'::text, now())
  WHERE id = p_question_id
  RETURNING * INTO v_updated;

  v_errs := public.compute_question_detected_errors(v_updated);

  INSERT INTO public.question_review_events (
    question_id, actor_id, action,
    from_review_status, to_review_status,
    from_content_status, to_content_status,
    from_verification_status, to_verification_status,
    reason, changes
  )
  VALUES (
    p_question_id, v_actor, 'EDIT_CONTENT',
    v_q.review_status, v_updated.review_status,
    v_q.content_status, v_updated.content_status,
    v_q.verification_status, v_updated.verification_status,
    v_reason,
    jsonb_build_object(
      'fields', (SELECT COALESCE(jsonb_agg(k), '[]'::jsonb) FROM jsonb_object_keys(COALESCE(p_patch, '{}'::jsonb)) k),
      'detected_errors_after', to_jsonb(v_errs)
    )
  );

  INSERT INTO public.admin_audit_log (actor_id, action, entity, entity_id, details)
  VALUES (
    v_actor,
    'question.content_edited',
    'questions',
    p_question_id,
    jsonb_build_object(
      'reason', v_reason,
      'fields', (SELECT COALESCE(jsonb_agg(k), '[]'::jsonb) FROM jsonb_object_keys(COALESCE(p_patch, '{}'::jsonb)) k),
      'detected_errors_after', to_jsonb(v_errs)
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'question_id', p_question_id,
    'detected_errors', to_jsonb(v_errs)
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 11. RPC: admin_bulk_review_questions(...) — safe per-item partial-failure loop
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_bulk_review_questions(
  p_question_ids text[],
  p_action text,
  p_confirmed boolean DEFAULT false,
  p_reason text DEFAULT NULL,
  p_assigned_to uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_qid text;
  v_succeeded text[] := ARRAY[]::text[];
  v_failed jsonb := '[]'::jsonb;
BEGIN
  IF NOT (public.is_content_reviewer_admin() OR public.is_admin()) THEN
    RAISE EXCEPTION 'Access denied: Content reviewer admin role required.' USING ERRCODE = '42501';
  END IF;

  IF COALESCE(p_confirmed, false) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Explicit confirmation (p_confirmed = true) is required for bulk review operations.' USING ERRCODE = '22023';
  END IF;

  IF p_question_ids IS NULL OR array_length(p_question_ids, 1) IS NULL THEN
    RAISE EXCEPTION 'At least one question ID is required.' USING ERRCODE = '22023';
  END IF;

  FOREACH v_qid IN ARRAY p_question_ids LOOP
    BEGIN
      PERFORM public.admin_transition_question_review(
        v_qid,
        p_action,
        p_reason,
        NULL,
        p_assigned_to,
        NULL
      );
      v_succeeded := array_append(v_succeeded, v_qid);
    EXCEPTION WHEN OTHERS THEN
      v_failed := v_failed || jsonb_build_array(
        jsonb_build_object('id', v_qid, 'error', SQLERRM)
      );
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'action', upper(trim(COALESCE(p_action, ''))),
    'requested', array_length(p_question_ids, 1),
    'succeeded_count', COALESCE(array_length(v_succeeded, 1), 0),
    'failed_count', jsonb_array_length(v_failed),
    'succeeded_ids', to_jsonb(v_succeeded),
    'failed', v_failed
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 12. Explicit EXECUTE grants (revoke anon/public, allow authenticated)
-- ----------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.admin_get_question_review_summary() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_list_review_questions(text, text, text, text, text, text, text, text, text, text, text, boolean, text, text, text, integer, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_get_review_question_detail(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_transition_question_review(text, text, text, jsonb, uuid, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_update_question_content(text, jsonb, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_bulk_review_questions(text[], text, boolean, text, uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.admin_get_question_review_summary() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_review_questions(text, text, text, text, text, text, text, text, text, text, text, boolean, text, text, text, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_review_question_detail(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_transition_question_review(text, text, text, jsonb, uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_question_content(text, jsonb, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_bulk_review_questions(text[], text, boolean, text, uuid) TO authenticated;

COMMIT;
