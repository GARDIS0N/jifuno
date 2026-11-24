-- Security hardening: revoke anonymous/public execution on recommend_next_lesson
-- while preserving authenticated and service_role access.
REVOKE EXECUTE ON FUNCTION public.recommend_next_lesson(text, text) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.recommend_next_lesson(text, text) TO authenticated, service_role;
