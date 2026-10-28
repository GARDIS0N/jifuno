-- Defense in depth: RLS already gates rows, but anon should not hold blanket table privileges.
-- Keep only what the anon policies actually use.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;

-- Public read-only reference data (matches existing anon SELECT policies)
GRANT SELECT ON public.questions, public.badges, public.game_settings TO anon;

-- Anonymous learner logging (matches existing "auth.uid() IS NULL" insert policies).
-- SELECT/UPDATE kept so upserts and invoker triggers keep working; RLS still limits rows.
GRANT SELECT, INSERT, UPDATE ON
  public.analytics_events,
  public.attempts,
  public.lesson_progress,
  public.reports,
  public.review_queue,
  public.skill_mastery
TO anon;

-- Signed-in users never need these through the API
REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM authenticated;
