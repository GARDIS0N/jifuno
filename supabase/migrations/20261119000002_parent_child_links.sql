-- =============================================================================
-- Migration: 20261119000002_parent_child_links.sql
-- Description: Creates the public.parent_child_links table with Row Level Security.
--              Used by src/services/parentService.ts:
--              .from('parent_child_links')
--              .select('child_learner_id, profiles!parent_child_links_child_learner_id_fkey(*)')
--              .eq('parent_user_id', userAuth.user.id)
--              Parents see and manage only their own children's rows; learners see only their own rows.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.parent_child_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  child_learner_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  CONSTRAINT parent_child_links_unique UNIQUE (parent_user_id, child_learner_id),
  CONSTRAINT parent_child_links_child_learner_id_fkey
    FOREIGN KEY (child_learner_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_parent_child_links_parent_user_id
  ON public.parent_child_links (parent_user_id);

CREATE INDEX IF NOT EXISTS idx_parent_child_links_child_learner_id
  ON public.parent_child_links (child_learner_id);

ALTER TABLE public.parent_child_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS parent_child_links_select ON public.parent_child_links;
CREATE POLICY parent_child_links_select ON public.parent_child_links
  FOR SELECT
  USING (
    parent_user_id = (SELECT auth.uid())
    OR child_learner_id = (SELECT auth.uid())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS parent_child_links_insert ON public.parent_child_links;
CREATE POLICY parent_child_links_insert ON public.parent_child_links
  FOR INSERT
  WITH CHECK (
    (parent_user_id = (SELECT auth.uid()) AND public.is_parent_of(child_learner_id))
    OR public.is_admin()
  );

DROP POLICY IF EXISTS parent_child_links_delete ON public.parent_child_links;
CREATE POLICY parent_child_links_delete ON public.parent_child_links
  FOR DELETE
  USING (
    parent_user_id = (SELECT auth.uid())
    OR child_learner_id = (SELECT auth.uid())
    OR public.is_admin()
  );
