-- =============================================================================
-- Migration: 20261119000003_parent_rewards.sql
-- Description: Creates the public.parent_rewards table with Row Level Security.
--              Used by src/services/parentService.ts (getRewards, createReward, claimReward):
--              Columns: id, parent_id, learner_id, title, trigger_type, trigger_value,
--                       status, achieved_at, claimed_at, created_at
--              Parents see and manage only their own children's rows; learners see only their own rows.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.parent_rewards (
  id TEXT PRIMARY KEY DEFAULT ('rew-' || gen_random_uuid()::text),
  parent_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  learner_id TEXT NOT NULL,
  title TEXT NOT NULL CHECK (LENGTH(TRIM(title)) BETWEEN 1 AND 120),
  trigger_type TEXT NOT NULL CHECK (trigger_type IN ('STREAK_DAYS', 'XP_TARGET', 'BADGE_COUNT')),
  trigger_value INTEGER NOT NULL CHECK (trigger_value > 0),
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'ACHIEVED', 'CLAIMED')),
  achieved_at TIMESTAMPTZ,
  claimed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_parent_rewards_learner_id
  ON public.parent_rewards (learner_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_parent_rewards_parent_id
  ON public.parent_rewards (parent_id);

ALTER TABLE public.parent_rewards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS parent_rewards_select ON public.parent_rewards;
CREATE POLICY parent_rewards_select ON public.parent_rewards
  FOR SELECT
  USING (
    parent_id = (SELECT auth.uid())
    OR learner_id = (SELECT auth.uid())::text
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id::text = public.parent_rewards.learner_id
        AND p.parent_user_id = (SELECT auth.uid())
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS parent_rewards_insert ON public.parent_rewards;
CREATE POLICY parent_rewards_insert ON public.parent_rewards
  FOR INSERT
  WITH CHECK (
    (parent_id IS NULL OR parent_id = (SELECT auth.uid()))
    AND (
      EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id::text = public.parent_rewards.learner_id
          AND p.parent_user_id = (SELECT auth.uid())
      )
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS parent_rewards_update ON public.parent_rewards;
CREATE POLICY parent_rewards_update ON public.parent_rewards
  FOR UPDATE
  USING (
    parent_id = (SELECT auth.uid())
    OR learner_id = (SELECT auth.uid())::text
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id::text = public.parent_rewards.learner_id
        AND p.parent_user_id = (SELECT auth.uid())
    )
    OR public.is_admin()
  )
  WITH CHECK (
    parent_id = (SELECT auth.uid())
    OR learner_id = (SELECT auth.uid())::text
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id::text = public.parent_rewards.learner_id
        AND p.parent_user_id = (SELECT auth.uid())
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS parent_rewards_delete ON public.parent_rewards;
CREATE POLICY parent_rewards_delete ON public.parent_rewards
  FOR DELETE
  USING (
    parent_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id::text = public.parent_rewards.learner_id
        AND p.parent_user_id = (SELECT auth.uid())
    )
    OR public.is_admin()
  );
