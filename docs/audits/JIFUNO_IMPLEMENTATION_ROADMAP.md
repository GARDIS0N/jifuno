# Jifuno — Grades 1–9 Production Implementation Roadmap

> **Objective**: Take Jifuno from its current hardened staging foundation (`PR #95`, commit `c6010f6`) to a fully verified, KICD-aligned Grades 1–9 platform with complete Learner, Parent, and Admin experiences.  
> **Guiding Principle**: Reuse existing hardened services, migrations, and UI components; never publish unverified curriculum; never deploy without live PostgreSQL integration proof.

---

## PHASE 1: Curriculum Completeness & Source Verification
- **Estimated Complexity**: **High** (external KICD PDF acquisition + structured extraction)
- **Dependencies**: None (can start immediately; blocks Phase 2 live generation)
- **Existing Implementation to Reuse**:
  - `docs/curriculum/kicd/grade-{1,2,7,8,9}/document-registry.json`, `coverage-matrix.md`, `inbox/`, `source-pdfs/`
  - `docs/curriculum/kicd/kicd-document-request.md`
  - `scripts/kicd/intake_local_pdfs.py`, `scripts/curriculum/validate_grades_3_6.py`
  - `server/curriculumInventoryService.ts`, `supabase/migrations/20261126000002_curriculum_inventory_and_acquisition_queue.sql`
- **Missing Implementation**:
  - Official KICD PDFs (`0` local PDFs currently present across all 9 grades) and missing Grade 9 CRE design.
  - Structured strand/sub-strand/learning-outcome extraction for Grades 1, 2, 7, 8, and 9 (`0` mapped rows).
  - Grade 6 learning outcomes (`0` currently mapped) and real KICD page citations replacing `1,156` placeholder citations in Grades 3–6.
  - Cleanup of `122` malformed ID-echoed outcomes, `144` empty sub-strands, and `5` unmapped questions in `data/cbe_database.json`.
  - Consolidation of duplicate Python test files (`tests/curriculum/test_validate_grades_3_6.py` vs `test/curriculum/test_validate_grades_3_6.py`).
- **Specific Tasks**:
  1. Acquire authorized KICD curriculum design PDFs for Grades 1–9 (prioritizing Grades 3–6 citation backfill + Grade 7–9 core subjects + Grade 1–2) and ingest via `scripts/kicd/intake_local_pdfs.py`.
  2. Extract and validate strands, sub-strands, and learning outcomes for Grades 1, 2, 6 (outcomes), 7, 8, and 9 with exact KICD page citations.
  3. Remediate the 1,580 Grades 3–6 validation errors and reconcile `test/curriculum/` vs `tests/curriculum/` so both CI workflows pass.
  4. Seed `curriculum_inventory_records` and `curriculum_acquisition_queue` in `jifuno-staging`.
- **Acceptance Criteria**:
  - Every target grade has `>= 1` KICD-verified source PDF ingested and mapped to strands/sub-strands/outcomes.
  - `validate_grades_3_6.py --strict` reports `0` malformed outcomes and `0` placeholder citations for promoted records.
  - Both `audit-and-test` and `Curriculum Pipeline CI` pass green.
- **Testing Requirements**: Python curriculum unit tests, `npm run test:curriculum-inventory`, DB `chk_kicd_verified_requires_official_source` constraint verification.

---

## PHASE 2: Lesson Generation, Quality Assurance & Governed Publishing
- **Estimated Complexity**: **High**
- **Dependencies**: Phase 1 (KICD-verified curriculum records) + live staging `STAGING_SUPABASE_SERVICE_ROLE_KEY`
- **Existing Implementation to Reuse**:
  - `server/generationOrchestratorService.ts`, `server/contentReviewService.ts`, `server/learnerPublishedContentService.ts`
  - `server/postgresGovernanceRepository.ts`, `test/staging-postgres-roundtrip.test.ts`
  - `supabase/migrations/20261126000001..000004` (immutability triggers, publish separation, idempotent checkpoints, cost ledger)
- **Missing Implementation**:
  - Wiring `server/apiRouter.ts` governance routes to `Postgres*Repository` by default when Postgres is configured (eliminating in-memory fallback in staging/prod).
  - Migration script to import and tag legacy Grades 3–6 lessons (`714`) & questions (`8,746`) into `content_review_items` with provenance.
  - Controlled pilot generation runs (dry-run → small paid batch with strict `jobBudgetUsd` & `monthlyBudgetUsd` caps) for Grades 1–2 and 7–9.
- **Specific Tasks**:
  1. Configure `.env.staging.local` and pass `npm run test:staging-roundtrip` against `jifuno-staging`.
  2. Wire `PostgresContentReviewRepository`, `PostgresGenerationOrchestratorRepository`, and `PostgresLearnerPublishedRepository` into `server/apiRouter.ts` (fail-closed in production).
  3. Run a controlled pilot generation (e.g., Grade 7 Mathematics Strand 1 & Grade 1 Mathematical Activities Strand 1), pass automated QA + human `content_admin` review + `can_publish_content` publish gate.
  4. Migrate validated Grades 3–6 content into the governed publication table so all 9 grades share one delivery pipeline.
- **Acceptance Criteria**:
  - `npm run test:staging-roundtrip` passes 6/6 against `jifuno-staging`.
  - Zero unpublished items leak on any learner endpoint (`DRAFT`, `IN_REVIEW`, `APPROVED`, `UNPUBLISHED`).
  - Cost ledger accurately records token/USD spend with immutable audit trail.
- **Testing Requirements**: `test:staging-roundtrip`, `test:orchestrator`, `test:content-review`, `test:learner-delivery`, `test:phase-f-audit`, `test:phase-g-staging`.

---

## PHASE 3: Learner Experience Redesign (3 Age-Band Shells on 1 Shared Core)
- **Estimated Complexity**: **Medium–High**
- **Dependencies**: Phase 2 (at least pilot published content for Grades 1–2 and 7–9)
- **Existing Implementation to Reuse**:
  - `src/config/gradesConfig.ts` (already defines all 9 grades, stages, and `focusMode`/`sbaProjects` flags)
  - `src/utils/gradeStyles.ts` & `src/context/ThemeProvider.tsx` (Grades 1–9 contrast-tested palettes)
  - `DuolingoLessonModal.tsx`, `QuestionRenderer.tsx` (13 question types), `JifunoMascot.tsx`, `readAloud.ts`, `DraftGradeBanner.tsx`
- **Missing Implementation**:
  - Replacing the silent Grade 4 fallback in `LearningPathView.tsx:64` with live published-content API fetching + clean "Curriculum Coming Soon" empty state for unpopulated grades.
  - **Lower Primary Shell (Grades 1–3)**: Audio-first, large tap targets, simplified navigation, playful Kasuku/Duma guidance.
  - **Upper Primary Shell (Grades 4–6)**: Unified, refactored Learning Worlds shell replacing 4 separate skin files with data-driven config.
  - **Junior School Shell (Grades 7–9)**: Mature, high-density academic dashboard with syllabus mastery tracker, focus mode, timed exam practice, and SBA project checklist.
- **Specific Tasks**:
  1. Connect `LearningPathView.tsx` to `GET /api/learner/published/*` (with graceful offline cache and empty state; remove silent fallback to Grade 4).
  2. Build the 3 stage-driven layout shells (`LowerPrimaryHome`, `UpperPrimaryHome`, `JuniorSchoolHome`) sharing one `LearningPathEngine` and `QuestionRenderer`.
  3. Run mobile-first (375px) + desktop visual & accessibility QA across Grades 1, 4, and 8.
- **Acceptance Criteria**:
  - Selecting any grade 1–9 renders its appropriate age-band shell and only `PUBLISHED` content for that grade.
  - WCAG AA contrast (`test/contrast-tokens.test.ts`), reduced-motion, and `en`/`sw` localization pass across all 3 bands.
- **Testing Requirements**: `test:learner-delivery`, `contrast-tokens.test.ts`, `grade-theme-system.test.ts`, `grade-ui-tokens.test.ts`, `accessibility-and-perf.test.ts`, browser E2E visual QA.

---

## PHASE 4: Parent Dashboard Completion
- **Estimated Complexity**: **Medium**
- **Dependencies**: Phase 2 (live published curriculum & Postgres persistence), Pricing reconciliation (`20261125000001`)
- **Existing Implementation to Reuse**:
  - `src/components/parent/ParentDashboard.tsx`, `ParentBillingSection.tsx`, `ParentGate.tsx`, `ParentStreamModal.tsx`
  - `parentService.ts`, `parentAccountsService.ts`, `progressionService.ts`, hardened `/api/payments/status/:checkoutRequestId` & M-Pesa callback
- **Missing Implementation**:
  - Dynamic grade-aware subject catalog (replacing hardcoded Grade 4 `SUBJECT_CATALOG` at `ParentDashboard.tsx:35-42`).
  - Granular daily activity history timeline (lesson-by-lesson timestamps, scores, duration).
  - In-app parent notification center & configurable digest preferences.
  - Finalized Individual vs Family pricing tier UI & entitlement reconciliation (committing/testing the unstaged `20261125000001` migration cleanly in its own PR).
  - Modularizing `ParentDashboard.tsx` (1,479 lines) into maintainable sub-components.
- **Specific Tasks**:
  1. Replace hardcoded Grade 4 subjects with dynamic learning areas for the active child's grade (Grades 1–9).
  2. Add a chronological Activity History panel backed by `attempts` & `lesson_progress`.
  3. Add in-app notification preferences and reconcile `ParentBillingSection.tsx` with the canonical Individual/Family pricing plans.
  4. Verify multi-child linking, controls enforcement, and M-Pesa STK Push + status polling end-to-end.
- **Acceptance Criteria**:
  - Parent of a Grade 1, Grade 5, or Grade 8 learner sees accurate grade-specific subjects, skill gaps, activity log, and billing state.
  - Cross-user payment status access remains blocked (`404`); unauthenticated access blocked (`401`).
- **Testing Requirements**: `test:payment-security`, `test:task1`, `test:mpesa-durable`, `parent-dashboard-rpcs.test.ts`, `parent-gate-and-accounts.test.ts`, `parent-session.test.ts`.

---

## PHASE 5: Admin Dashboard & Content Factory Operationalization
- **Estimated Complexity**: **Medium**
- **Dependencies**: Phase 2 (live Postgres repositories)
- **Existing Implementation to Reuse**:
  - `AdminDashboard.tsx`, `CurriculumFactoryDashboard.tsx`, `ContentReviewPanel.tsx`, `CurriculumGovernancePanel.tsx`
  - `admin_roles` (7 roles + `can_publish_content`), `20261126000005` & `20261126000006` migrations
- **Missing Implementation**:
  - Replacing hardcoded `systemHealth` (`{ status: 'HEALTHY', latencyMs: 35 }` in `AdminDashboard.tsx:97`) with a real `/api/admin/health` endpoint checking Postgres latency, queue depth, and callback errors.
  - Wiring `PAYMENTS` tab directly to `payment_transactions` under `finance`/`support`/`super_admin` RLS with manual reconciliation tools for flagged/unmatched M-Pesa callbacks.
  - Unified searchable audit log view combining `content_review_audit_logs` and platform admin mutations.
  - Decomposing `AdminDashboard.tsx` (2,770 lines) into focused feature modules.
  - Hardening the remaining 18 legacy `function_search_path_mutable` functions and 4 legacy `security_definer_view` objects after dependency audit.
- **Specific Tasks**:
  1. Wire real `/api/admin/health` probe and live Postgres payment monitoring / reconciliation views.
  2. Seed staging `admin_roles` accounts (`super_admin`, `content_admin`, `read_only_admin`, `finance`, `support`) and verify UI role gating end-to-end.
  3. Audit and harden the 18 legacy Postgres functions and 4 legacy `SECURITY DEFINER` views in a dedicated migration.
- **Acceptance Criteria**:
  - Zero placeholder metrics in `AdminDashboard.tsx`.
  - Every admin role (`super_admin`, `content_admin`, `read_only_admin`, `finance`, `support`) sees only its permitted tabs and actions, enforced both in UI and Postgres RLS.
- **Testing Requirements**: Live staging RLS role-matrix proofs, `production-admin-lockdown.test.ts`, `step5-admin-views.test.ts`, `supabase.get_advisors(security)` check.

---

## PHASE 6: Integration, End-to-End Testing & Controlled Production Release
- **Estimated Complexity**: **Medium**
- **Dependencies**: Phases 1–5 complete
- **Existing Implementation to Reuse**:
  - All 9 governance/security/M-Pesa test suites, `npm run lint`, `npm run build`, GitHub Actions (`CI and Content Integrity Audit`, `Security Scans`, `Curriculum Pipeline CI`), rollback scripts `20261126000001..000006`.
- **Missing Implementation**:
  - Full staging E2E soak test (real learner + parent + admin journeys against `jifuno-staging` with `npm run test:staging-roundtrip` green).
  - Resolving or disconnecting the external Cloudflare `Workers Builds: jifuno` GitHub integration so PR checks reflect only real deployment targets (Vercel).
  - Production migration runbook, backup snapshot verification, and post-deploy smoke checklist.
- **Specific Tasks**:
  1. Complete `npm run test:staging-roundtrip` and full staging E2E verification; upgrade report verdict to `STAGING VALIDATED`.
  2. Merge PR #95 (and subsequent Phase 1–5 PRs) with all CI checks green (`audit-and-test`, `Curriculum Pipeline CI`, `Security Scans`, `Vercel`).
  3. Execute production database backup → apply migrations `000001..000006` in order → run read-only verification SQL → verify `MPESA_CALLBACK_SECRET` & production env vars → smoke-test live endpoints.
  4. Confirm Daypilot (`vqpdyrihgnfkfgpotaes`) reactivation / Supabase plan upgrade plan.
- **Acceptance Criteria**:
  - `100%` of automated tests, `tsc --noEmit`, production `vite build`, and live staging REST round-trip pass with `0` blockers.
  - Zero production data loss; rollback scripts verified on staging snapshot.
- **Testing Requirements**: Full `npm test`, `npm run test:staging-roundtrip`, `npm run test:payment-security`, `npm run lint`, `npm run build`, post-deploy synthetic smoke tests.
