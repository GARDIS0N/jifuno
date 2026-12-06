# Jifuno Dependency-Aware PR Execution Queue

**Audited:** 2026-12-06 via GitHub CLI (`gh`)  
**Policy:** Never merge without explicit owner approval.

| Priority | PR | Branch | Status | Migrations | Notes & Root Cause |
| :---: | :---: | :--- | :--- | :--- | :--- |
| **1** | **#101** | `pr1/security-payments-migrations` | OPEN · `MERGEABLE` | `20261126000005`, `20261126000006` (+ rollbacks) | Foundational payment RLS, `admin_roles`, and governance hardening. Merge first. |
| **2** | **#103** | `antigravity/completion` | OPEN · `MERGEABLE` | `20261203000001_harden_anon_insert_rls.sql` (+ rollback) | Grades 1–9 honesty, core loop, anon RLS hardening, 360px UI. |
| **3** | **#104** | `antigravity/content` | OPEN · `MERGEABLE` | None | 420 pending-review questions (G7 Math + thin G3–4 sub-strands); depends on #103 Grades 1–9 alignment. |
| **4** | **#107** | `feat/command-center-phase1` | OPEN | `20261123000001_command_center_ops_tables.sql` | Command Centre MV3 extension + `/api/ops/*` Control Plane & Execution Engine. Vercel preview PASS; rebasing/merging `origin/main` to clear `CONFLICTING` status and trigger full GitHub Actions CI. |
| **5** | **#106** | `admin-redesign` | DRAFT · CI **FAIL** | `20261206000001_admin_audit_integrity_and_triggers.sql` | **Root Cause Diagnosed:** `test/phase2-automation-and-operations.test.ts:102` fails with `AssertionError: AdminDashboard imports AnalyticsDashboard` because redesigned `AdminDashboard.tsx` removed the `AnalyticsDashboard` import. Fix test or re-export before undrafting. |
