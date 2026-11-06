-- Parent recovery credentials (phone + 4-digit PIN) for progress recovery on another device.
--
-- Deliberately NOT columns on public.profiles: profiles_select lets a signed-in user read
-- their own row, which would expose the PIN hash to the client. This table has RLS enabled
-- and NO policies, so only the server (service role) can read or write it.
--
-- user_id is TEXT, not a FK to auth.users: parent-registered learners created through
-- /api/auth/register have ids like 'user-<timestamp>' rather than Supabase auth UUIDs.

CREATE TABLE IF NOT EXISTS public.parent_recovery (
  parent_phone    TEXT PRIMARY KEY,                       -- normalised Kenyan number, digits only (07XXXXXXXX)
  user_id         TEXT NOT NULL,
  pin_hash        TEXT NOT NULL,                          -- 'salt:scrypt-hash' (hex); never the raw PIN
  failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
  locked_until    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_parent_recovery_user ON public.parent_recovery(user_id);

ALTER TABLE public.parent_recovery ENABLE ROW LEVEL SECURITY;

-- No policies on purpose. Belt and braces: remove any default grants to client roles.
REVOKE ALL ON public.parent_recovery FROM anon, authenticated;

COMMENT ON TABLE public.parent_recovery IS
  'Server-only parent recovery credentials. RLS enabled with no policies; access via service role only.';
