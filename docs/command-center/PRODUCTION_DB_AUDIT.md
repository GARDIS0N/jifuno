# Jifuno Production vs. Staging Database Audit (Issue #28)

**Date:** 2026-12-06  
**Scope:** Read-only schema, migration, RLS, index, function, and trigger audit comparing `jifuno-staging` (`hmbpethyexejjvvizqpo`) and `jifuno` production (`gvddvgscydjzpqffwxrn`).  
**Safety Guarantee:** Production was inspected strictly read-only. Zero mutations were executed against production.

---

## 1. High-Level Object Parity Summary

| Object Category (`public` schema) | `jifuno-staging` | `jifuno` Production | Delta |
| :--- | :---: | :---: | :--- |
| Base Tables | 29 | 55 | +12 staging-only / +38 prod-only |
| Views | 4 | 4 | Exact match (`view_daily_active_learners`, `view_lesson_completion_rates`, `view_open_problem_reports`, `view_question_failure_rates`) |
| Functions (`pg_proc`) | 32 | 46 | Prod has Grades 1–9, parent, email, and Telegram RPCs |
| RLS Policies (`pg_policies`) | 65 | 94 | All core & ops tables have RLS enabled |
| Indexes (`pg_indexes`) | 102 | 148 | Prod has full learner/curriculum/parent indexes |
| Non-Internal Triggers | 11 | 17 | Prod includes welcome-email & audit integrity triggers |
| Edge Functions | 0 | 3 | Prod: `email-unsubscribe`, `send-weekly-summaries`, `send-welcome-email` |
| Supabase Health Advisors | 0 lints | 0 lints | Both environments healthy |

---

## 2. Exact Schema Differences (Root Cause of Issue #28)

GitHub Issue `#28` (`Health check failing`, `L1 tables/views missing in live Supabase`) is caused by **12 tables** created in `jifuno-staging` and repository migrations that have not yet been promoted to production:

### Tables Present in `jifuno-staging` but Missing in Production (12)
1. **Content Review & Curriculum Acquisition (PR #101 / staging `20261126*`):**
   - `content_review_items`
   - `content_review_versions`
   - `content_review_audit_logs`
   - `curriculum_inventory_records`
   - `curriculum_acquisition_queue`
2. **AI Content Generation Orchestrator (staging `20261126161654`):**
   - `content_generation_jobs`
   - `content_generation_checkpoints`
   - `content_generation_events`
   - `content_generation_cost_ledger`
3. **Jifuno Command Centre Operations (PR #107, `20261123000001_command_center_ops_tables.sql`):**
   - `ops_approval_proposals`
   - `ops_alerts`
   - `ops_incidents`

*(Note: `admin_audit_logs` referenced by Issue #28 is also absent in prod; prod currently uses `admin_audit_log` with `20261206104937_admin_audit_integrity_and_triggers`.)*

### Tables Present in Production but Missing in Staging (38)
Production contains older/baseline learner, parent, Telegram, and curriculum framework tables not replayed into staging (`_supabase_migrations`, `analytics_events`, `api_rate_limits`, `assessment_items`, `assessments`, `badges`, `competencies`, `curriculum_frameworks`, `curriculum_import_batches`, `daily_lesson_usage`, `education_stages`, `email_opt_outs`, `family_rewards`, `grade_learning_areas`, `grades`, `import_audit_log`, `learner_badges`, `learner_grade_history`, `learner_project_submissions`, `learner_stats`, `learning_areas`, `learning_outcomes`, `onboarding_state`, `outcome_competencies`, `parent_controls`, `parent_link_codes`, `parent_link_failures`, `parent_profiles`, `progression_rules`, `projects`, `referral_records`, `server_subscriptions`, `stage_completion_records`, `strands`, `sub_strands`, `telegram_polls`, `telegram_subscribers`, `welcome_emails`).

---

## 3. Migration Dependency Graph

```text
[1] PR #101: 20261126000005_payment_transactions_rls_and_admin_roles.sql
        │    20261126000006_governance_function_hardening.sql
        ▼
[2] PR #103: 20261203000001_harden_anon_insert_rls.sql
        │
        ▼
[3] Content Review + Orchestrator migrations (already on staging: 20261126161525 .. 20261126161654)
        │
        ▼
[4] PR #107: 20261123000001_command_center_ops_tables.sql (widens admin_roles CHECK + creates ops_*)
```

---

## 4. Data-Loss Risk Assessment
- **Risk Level:** **LOW** — All missing migrations are strictly additive (`CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`, `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`, `DROP POLICY IF EXISTS` + `CREATE POLICY`).
- **One Verified Constraint Risk (Mitigated):** `admin_roles_role_check` previously failed on staging when it omitted `content_admin`, `read_only_admin`, `finance`, and `analyst`. Fixed in commit `d9b8374` to preserve all existing role values.
- **Zero destructive DDL:** No `DROP TABLE`, `TRUNCATE`, or column deletions exist in any proposed remediation step.

---

## 5. Backup & Rollback Plan
1. **Pre-Migration Backup:** Trigger a point-in-time / manual backup snapshot in Supabase Dashboard for `gvddvgscydjzpqffwxrn` (and verify `scripts/backup_db.ts` export) before applying any DDL.
2. **Rollback Scripts:**
   - PR #101 and PR #103 include explicit rollback SQL files under `supabase/migrations/rollbacks/`.
   - For `20261123000001_command_center_ops_tables.sql`, rollback is non-destructive to learner data: disable `/api/ops/*` persistence or drop only the newly added empty `ops_*` tables if ever required.

---

## 6. Proposed Production Remediation Sequence (Requires Super Admin Approval)
1. Confirm recent Supabase production backup.
2. Merge & apply PR #101 migrations (`payment_transactions` RLS + `admin_roles` + governance hardening).
3. Merge & apply PR #103 migration (`harden_anon_insert_rls`).
4. Apply additive content review & generation orchestrator tables (resolving Issue #28 `L1` drift).
5. Apply `20261123000001_command_center_ops_tables.sql` (enabling persistent Command Centre approvals, alerts, and incidents).
6. Run `node scripts/health_check.mjs --live` to verify Issue #28 auto-closes cleanly.
