# Jifuno Phase H.2.3 — Final Admin Role Assignment Preflight Report

> **Preflight Status**: **`READY_FOR_EXPLICIT_AUTHORIZATION`**  
> **Confirmed Staging Project**: `jifuno-staging` (ref: `hmbpethyexejjvvizqpo`, region: `eu-west-1`, PostgreSQL `17.11.0.018`, `ACTIVE_HEALTHY`)  
> **Production Project (`gvddvgscydjzpqffwxrn`)**: **NEVER ACCESSED OR MODIFIED**  
> **Execution Status**: **NOT EXECUTED** (read-only preflight completed; awaiting explicit authorization).

---

## 1. Read-Only Preflight Verification Results (`hmbpethyexejjvvizqpo`)

| Check | Verified Result | Status |
|---|---|---|
| **Connected Project Reference** | `hmbpethyexejjvvizqpo` (`jifuno-staging`, `ACTIVE_HEALTHY`, `!= gvddvgscydjzpqffwxrn`) | **PASS** |
| **Reviewer Exists in `auth.users`** | `4e28bcd6-a183-4d0c-9493-fd18c0c7b217` (`hello@jifuno.com`, `email_confirmed = true`, created `2026-11-27 12:22:49+00`) | **PASS** |
| **Publisher Exists in `auth.users`** | `4d4a49cd-9782-4a2b-b733-f13b6d3a572f` (`gardisonkirui11@gmail.com`, `email_confirmed = true`, created `2026-11-27 12:21:02+00`) | **PASS** |
| **UUIDs Distinct** | `4e28bcd6-a183-4d0c-9493-fd18c0c7b217` != `4d4a49cd-9782-4a2b-b733-f13b6d3a572f` | **PASS** |
| **No Existing `public.admin_roles` Entry** | Both users have `existing_role = null`, `existing_can_publish = null` | **PASS** |
| **`public.admin_roles` Schema & Constraints** | `user_id` (`uuid NOT NULL PK`, FK → `auth.users(id) ON DELETE CASCADE`), `role` (`text NOT NULL`, CHECK allows `super_admin`, `content_admin`, `read_only_admin`, `content_editor`, `support`, `finance`, `analyst`), `can_publish_content` (`boolean NOT NULL DEFAULT false`), `created_by` (`uuid NULL`, FK → `auth.users(id) ON DELETE SET NULL`), `created_at` (`timestamptz NOT NULL DEFAULT timezone('utc', now())`) | **PASS** |
| **`public.admin_roles` RLS Policies** | `admin_roles_select` (own row or `super_admin`); `admin_roles_insert`, `admin_roles_update`, `admin_roles_delete` (`super_admin` only — ordinary users cannot self-grant) | **PASS** |
| **Safe Bootstrap Value for `created_by`** | `NULL` for initial `super_admin` bootstrap (cleanly avoids circular self-reference; column is nullable); `'4d4a49cd-9782-4a2b-b733-f13b6d3a572f'::uuid` for `content_admin` | **PASS** |

---

## 2. Final Fail-Closed SQL Assignment Script (Do Not Run Until Explicitly Authorized)

Strict `INSERT`-only transaction (no `ON CONFLICT`, no UPSERT, aborts if any precondition fails):

```sql
-- =============================================================================
-- TARGET PROJECT: jifuno-staging (hmbpethyexejjvvizqpo) ONLY
-- STRICTLY PROHIBITED ON PRODUCTION (gvddvgscydjzpqffwxrn)
-- =============================================================================
BEGIN;

-- 1. Fail-closed pre-flight guards
DO $$
DECLARE
  v_reviewer  uuid := '4e28bcd6-a183-4d0c-9493-fd18c0c7b217'::uuid;
  v_publisher uuid := '4d4a49cd-9782-4a2b-b733-f13b6d3a572f'::uuid;
BEGIN
  IF v_reviewer = v_publisher THEN
    RAISE EXCEPTION 'ABORT: Reviewer and Publisher UUIDs must be distinct';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = v_reviewer AND lower(email) = 'hello@jifuno.com' AND email_confirmed_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'ABORT: Confirmed reviewer auth.users row not found for %', v_reviewer;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = v_publisher AND lower(email) = 'gardisonkirui11@gmail.com' AND email_confirmed_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'ABORT: Confirmed publisher auth.users row not found for %', v_publisher;
  END IF;

  IF EXISTS (SELECT 1 FROM public.admin_roles WHERE user_id IN (v_reviewer, v_publisher)) THEN
    RAISE EXCEPTION 'ABORT: Existing admin_roles entry detected; refusing overwrite';
  END IF;
END $$;

-- 2. Strict INSERT: Publisher (super_admin, explicit can_publish_content = true, bootstrap created_by = NULL)
INSERT INTO public.admin_roles (user_id, role, can_publish_content, created_by)
VALUES ('4d4a49cd-9782-4a2b-b733-f13b6d3a572f'::uuid, 'super_admin', true, NULL);

-- 3. Strict INSERT: Reviewer (content_admin, explicit can_publish_content = false, created_by = super_admin)
INSERT INTO public.admin_roles (user_id, role, can_publish_content, created_by)
VALUES (
  '4e28bcd6-a183-4d0c-9493-fd18c0c7b217'::uuid,
  'content_admin',
  false,
  '4d4a49cd-9782-4a2b-b733-f13b6d3a572f'::uuid
);

-- 4. Post-INSERT verification (exact roles & publish permissions)
SELECT
  ar.user_id,
  u.email,
  ar.role,
  ar.can_publish_content,
  ar.created_by,
  ar.created_at
FROM public.admin_roles ar
JOIN auth.users u ON u.id = ar.user_id
WHERE ar.user_id IN (
  '4e28bcd6-a183-4d0c-9493-fd18c0c7b217'::uuid,
  '4d4a49cd-9782-4a2b-b733-f13b6d3a572f'::uuid
)
ORDER BY ar.role;

COMMIT;
```

---

## 3. Rollback SQL (Removes Only These Two Newly Inserted Role Records)

```sql
-- =============================================================================
-- TARGET PROJECT: jifuno-staging (hmbpethyexejjvvizqpo) ONLY
-- =============================================================================
BEGIN;

DELETE FROM public.admin_roles
WHERE (user_id = '4e28bcd6-a183-4d0c-9493-fd18c0c7b217'::uuid AND role = 'content_admin' AND can_publish_content = false)
   OR (user_id = '4d4a49cd-9782-4a2b-b733-f13b6d3a572f'::uuid AND role = 'super_admin' AND can_publish_content = true);

-- Verify both records removed (expected: 0)
SELECT count(*) AS remaining_target_roles
FROM public.admin_roles
WHERE user_id IN (
  '4e28bcd6-a183-4d0c-9493-fd18c0c7b217'::uuid,
  '4d4a49cd-9782-4a2b-b733-f13b6d3a572f'::uuid
);

COMMIT;
```

---

## 4. Remaining Security Notes
- **Staging-Only Scope**: Both accounts exist exclusively in `jifuno-staging` (`hmbpethyexejjvvizqpo`).
- **MFA Recommendation**: Enable TOTP MFA on `gardisonkirui11@gmail.com` (`super_admin`) in Supabase Auth before using a similar role model in production.
- **Unrelated Local Files**: All 7 pre-existing uncommitted pricing files remain untouched.
- **Pending Local Credential**: `.env.staging.local` (`STAGING_SUPABASE_SERVICE_ROLE_KEY`) is still needed separately before running `npm run test:staging-roundtrip` and live lesson staging (`stage_grade7_math_drafts.ts --execute`).
