# Wave 1 Security Test Report

| # | Security Boundary | Verification Method | Result |
|---|---|---|---|
| 1 | Learners cannot retrieve draft lessons | Staging SQL + `apiRouter.ts` static & unit tests | **PASS** |
| 2 | Learners cannot retrieve unverified lessons | Staging SQL + `lessons_public_published_read` RLS | **PASS** |
| 3 | Learners cannot retrieve answer keys | `published-questions` DTO strip + `questions_select_admin_only` RLS | **PASS** |
| 4 | Staging importer blocks Production project refs | `staging_import_pipeline.ts` hard guard (`ALLOWED_STAGING_PROJECT_REF`) | **PASS** |
| 5 | Duplicate imports do not create duplicates | `ON CONFLICT (id) DO NOTHING` + `source_checksum` guard | **PASS** |
| 6 | RLS remains enabled on all 5 core tables | Live Staging `pg_class.relrowsecurity = true` check | **PASS** |
| 7 | Zero Production writes occurred | Live read-only check on `gvddvgscydjzpqffwxrn` (`0` v2 rows) | **PASS** |
