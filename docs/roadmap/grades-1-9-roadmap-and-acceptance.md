# Phase 5: Jifuno Grades 1–9 Engineering Roadmap & Release Acceptance Criteria

> **Branch**: `grades-1-9-scope`  
> **Scope**: Kenyan CBC/CBE **Grades 1–9** (Lower Primary 1–3, Upper Primary 4–6, Junior School 7–9), fully data-driven with **no hardcoded maximum grade**.

---

## 1. Engineering Roadmap & Milestones

| Milestone | Scope | Key Dependencies | Est. Effort | Status |
|---|---|---|---|---|
| **M0 — Discovery & Audit** | Full repo, SQL, content, feature, and risk audit (`docs/audit/grades-1-9-audit.md`) | None | 0.5 day | **Done** (`134b5b0`) |
| **M1 — Relational Curriculum Schema (Proposal)** | 19 additive tables, RLS, indexes, `telegram_subscribers` FK, rollback SQL, dry-run backfill (`docs/architecture/grades-1-9-curriculum-data-model.md`) | Live Supabase schema diff before apply | 1 day | **Done (Proposal)** (`134b5b0`) |
| **M2 — KICD Import & Review Queue** | CSV/JSON dry-run import pipeline, SHA-256 checksums, reconciliation diff, human-approved `CurriculumReviewQueue` (`docs/curriculum/kicd-grade-9-reconciliation.md`) | Official KICD PDFs/CSVs uploaded by owner | 1 day | **Done (Tooling)** (`0c6566c`) |
| **M3 — Configurable Grades 1–9 Engine & API/Bot Unblocking** | `gradesConfig.ts`, `progressionService.ts` (`N -> N+1` + Junior School completion report), remove `3..6` allowlists/clamps across server, AI, Telegram bot, validators, PWA metadata, CI guardrail test | M1 + M2 | 1.5 days | **Done** (this PR) |
| **M4 — Live DB Branch Test & KICD Grade 9 Content Ingestion** | Reconcile duplicate live tables (`admin_audit_log` vs `admin_audit_logs`), test migrations up/down on Supabase branch, ingest verified KICD Grade 9 (and 1–2, 7–8) designs as `DRAFT`, human review & publish per learning area | Owner approval + official KICD files | 2–3 days | **Pending KICD uploads & DB branch approval** |
| **M5 — Grade 1–2 & 7–9 Per-Grade Themes, SBA UI & Dynamic Content Packs** | Add Junior School (G7–9) & Lower Primary (G1–2) CSS palettes + stage-grouped `GradeStep` / `MeProfileView` / `ParentDashboard` UI; migrate static `curriculum-data` (`248 kB` gzip) to per-grade dynamic packs | M4 verified content | 2–3 days | **Planned next** |
| **M6 — Full E2E QA & Production Release** | E2E across all 9 grades, low-end Android 3G profile check, WCAG AA contrast verification, production migration apply after explicit written approval | M4 + M5 | 1 day | **Planned** |

---

## 2. Mandatory Release Acceptance Criteria (All Must Pass Before Production)

1. **No Hardcoded Max Grade Anywhere**:
   - `test/phase3-4-grades-1-9.test.ts` CI guardrail passes across server, bot, AI, validators, and SQL migrations (`grade_number >= 1` with no upper cap; Grade 10+ proven via data-only test).
2. **Official KICD Traceability**:
   - Every `PUBLISHED` Grade 9 (and any new-grade) learning area, strand, sub-strand, and learning outcome has `verification_status = 'VERIFIED'` and a non-empty `source_reference` citing an official KICD document (title, version/date, page/section).
   - Zero `UNVERIFIED` or `DRAFT` rows are readable by non-admin learners (verified by RLS tests).
3. **Zero-Data-Loss Grade Progression (`Grade 8 -> Grade 9` and `N -> N+1`)**:
   - Promotion, repeat, skip, and mid-year join preserve 100% of XP, Shilingi, streaks, and `completedMissionIds`, and archive the completed grade in `learner_grade_history`.
4. **Junior School Completion & Transition Report**:
   - Generated at Grade 9 with competency/learning-area/SBA summaries, exportable Markdown/PDF, explicit `"NOT an official government record"` disclaimer, and verified Ministry of Education / KICD pathway rules before removing the `UNVERIFIED` notice.
5. **Existing Production Integrity**:
   - Before/after row counts and checksums on `profiles`, `questions`, `attempts`, `skill_mastery`, `lesson_progress`, `review_queue`, `telegram_subscribers`, and `subscriptions` match 100% with zero forced logouts.
6. **Reversible Migrations & RLS Verified on Branch**:
   - Migrations `20261123000001..000003` apply cleanly, re-run idempotently, pass learner/parent/admin/anon RLS checks, and reverse cleanly via `rollbacks/20261123_grades_1_9_rollback.sql` on a disposable Supabase branch prior to any production apply.
7. **Quality, Accessibility & Low-End Android Performance**:
   - Full `npm run lint`, `npm run lint:colors`, `npm run validate:cbc`, `npm run test:contrast`, `npm run test:a11y-perf`, `npm run build`, and `npm run test:task2` green; per-grade dynamic packs keep initial mobile JS within budget.
