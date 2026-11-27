# Jifuno Phase H.1.1 — Official KICD Grade 7 Mathematics Source Recovery Report

> **Recovery Status**: **BLOCKED — DIRECT KICD PDF REMOVED (`HTTP 404`) & OFFICIAL READER EMBED IS VIEW-ONLY (`BLOCKED_BY_OWNER`)**  
> **Branch**: `feat/phase-h1-grade-7-maths-pilot`  
> **Registry & Coverage Matrix**: **PRESERVED UNCHANGED** (`document-registry.json` and `coverage-matrix.md` untouched).  
> **Production Supabase (`gvddvgscydjzpqffwxrn`)**: Strictly untouched.  
> **Lesson Generation / Paid AI**: **NOT EXECUTED** (`0` lessons generated, `0` AI calls).

---

## 1. Multi-Client Direct Download Verification

Target URL: `https://kicd.ac.ke/wp-content/uploads/2024/06/Mathematics-Grade-7-Design-Formated-April-2024.pdf`

| Client | Method | Exact HTTP Result | Content-Type |
|---|---|---|---|
| `curl.exe -sI -L` | `HEAD` | **`HTTP/1.1 404 Not Found`** (`Server: Apache`, `2026-11-27 07:37:32 GMT`) | `text/html; charset=UTF-8` |
| PowerShell `Invoke-WebRequest` (TLS 1.2) | `HEAD` | **`(404) Not Found`** | — |
| Python `urllib.request` | `GET` | **`HTTP 404 Not Found`** | `text/html; charset=UTF-8` |

---

## 2. Official KICD Portal, WP Media Index & Reader Endpoint Investigation

| Official KICD Endpoint Investigated | Exact Result | Finding |
|---|---|---|
| `https://kicd.ac.ke/wp-json/wp/v2/media?search=Mathematics-Grade-7` (+ `Grade-7-Mathematics`, `Mathematics Grade 7`, `978-9914-43-932-8`, `Mathematics` PDF) | `HTTP 200`, **`0` matching curriculum PDFs** | The 2024 direct WordPress PDF upload is no longer indexed or hosted in `kicd.ac.ke/wp-content/uploads/` |
| `https://kicd.ac.ke/wp-json/wp/v2/media?mime_type=application/pdf&search=Grade%207` | `HTTP 200`, `7` results (`5` Grade 7 tender/procurement PDFs only) | Zero curriculum design PDFs hosted directly in WP media |
| `https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/` | `HTTP 200` (`356,720` bytes), **`0` direct `.pdf` links** | Grade 7 Mathematics is served exclusively via an embedded Google Drive iframe: `<iframe title="Grade 7 Mathematics" src="https://drive.google.com/file/d/12Vb6W1_Vzn9BEH2MsM2WmUwWL5OKoucK/preview" loading="lazy"></iframe>` |
| `https://drive.usercontent.google.com/download?id=12Vb6W1_Vzn9BEH2MsM2WmUwWL5OKoucK&export=download` | `HTTP 200` (`text/html; charset=utf-8`, NOT `application/pdf`) | Confirmed view-only embed (`copyRequiresWriterPermission` / `BLOCKED_BY_OWNER`); access control was **not** bypassed |

---

## 3. Provenance, Integrity & Compliance Status

- **Local PDF Acquired**: **NONE** (`docs/curriculum/kicd/grade-7/inbox/` contains `.gitkeep` only).
- **Third-Party / GitHub Mirrors**: **NOT USED** (strictly prohibited by recovery rules).
- **SHA-256 / Page Count / Binary Integrity**: **N/A** (no official binary acquired).
- **Document Identity Claimed (Pending Binary Verification)**: Publisher *Kenya Institute of Curriculum Development*, Subject *Mathematics*, Grade *7*, Revision *2024*, ISBN *978-9914-43-932-8*.
- **Copyright & Commercial Reuse Permission**: **`UNCONFIRMED`** (public reader visibility does not grant reproduction or commercial reuse rights).

---

## 4. Separate Remaining Blockers (Tracked Independently)

1. **Official KICD PDF Acquisition**: Requires an authorized copy obtained directly from KICD (`info@kicd.ac.ke`, Kenya Education Cloud institutional portal, or KICD authorized distribution — see `docs/curriculum/kicd/kicd-document-request.md`) placed into `docs/curriculum/kicd/grade-7/inbox/`.
2. **Staging Service-Role Credential**: `.env.staging.local` (`STAGING_SUPABASE_SERVICE_ROLE_KEY`) remains missing locally (blocking `npm run test:staging-roundtrip`).
3. **Staging Administrator Accounts**: `jifuno-staging` (`hmbpethyexejjvvizqpo`) `public.admin_roles` still has `0` rows (no authorized `content_admin` reviewer or `super_admin` publisher account provisioned).
