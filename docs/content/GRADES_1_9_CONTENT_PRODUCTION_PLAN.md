# Jifuno — Grades 1–9 Content Production Plan

> **Methodology**: Zero guessed lesson totals for unmapped grades. Production targets are calculated **strictly** from verified/mapped learning areas, strands, sub-strands, and learning outcomes — grades with `0` extracted KICD sub-strands/outcomes remain marked `TBD (Pending KICD PDF Extraction)` until official PDFs are ingested.

---

## 1. Evidence-Based Production Targets by Grade

| Grade | Stage | Discovered / Mapped Learning Areas | Mapped Strands | Mapped Sub-Strands | Mapped Outcomes | Existing Legacy Lessons / Questions | Governed Target (Lessons / Questions) | Current Blocker |
|---|---|---:|---:|---:|---:|---|---|---|
| **Grade 1** | Lower Primary | 9 Regular (+15 SNE) discovered / **0 mapped** | 0 | 0 | 0 | 0 / 0 | **TBD** *(1–2 lessons + 10–15 Qs per verified outcome once extracted)* | Official KICD PDFs (`BLOCKED_BY_OWNER`) |
| **Grade 2** | Lower Primary | 9 Regular (+14 SNE) discovered / **0 mapped** | 0 | 0 | 0 | 0 / 0 | **TBD** *(calculated post-KICD extraction)* | Official KICD PDFs (`BLOCKED_BY_OWNER`) |
| **Grade 3** | Lower Primary | **8 mapped** | 27 | 62 | 124 | 124 / 1,488 *(legacy)* | **124 lessons / 1,488 Qs** *(citation verification + governed migration)* | Official KICD PDFs for page citations |
| **Grade 4** | Upper Primary | **10 mapped** | 37 | 94 | 268 | 182 / 2,357 *(legacy)* | **182–268 lessons / 2,357+ Qs** *(fix naming drift + citations)* | Official KICD PDFs for page citations |
| **Grade 5** | Upper Primary | **10 mapped** | 39 | 102 | 186 | 204 / 2,448 *(legacy)* | **204 lessons / 2,448 Qs** *(fix malformed outcomes + citations)* | Official KICD PDFs for page citations |
| **Grade 6** | Upper Primary | **10 mapped** | 39 | 102 | **0** *(missing)* | 204 / 2,448 *(legacy)* | **204+ lessons / 2,448+ Qs** *(must map Grade 6 outcomes first)* | Official Grade 6 KICD PDFs |
| **Grade 7** | Junior School | 16 Regular (+25 SNE) discovered / **0 mapped** | 0 | 0 | 0 | 0 / 0 | **TBD** *(calculated post-KICD extraction)* | Official KICD PDFs (`BLOCKED_BY_OWNER`) |
| **Grade 8** | Junior School | 16 Regular (+26 SNE) discovered / **0 mapped** | 0 | 0 | 0 | 0 / 0 | **TBD** *(calculated post-KICD extraction)* | Official KICD PDFs (`BLOCKED_BY_OWNER`) |
| **Grade 9** | Junior School | 15 Regular (+27 SNE) discovered (**CRE missing**) / **0 mapped** | 0 | 0 | 0 | 0 / 0 | **TBD** *(calculated post-KICD extraction)* | Official KICD PDFs + missing Regular CRE |

---

## 2. Grade-by-Grade Generation Schedule & Measurable Completion Criteria

### Wave 1 — Foundation & Pilot (Weeks 1–2)
- **Scope**: Acquire official KICD PDFs for **Grade 7 Mathematics & Integrated Science** + **Grade 1 Mathematical Activities & English**; unblock `.env.staging.local` REST round-trip.
- **Completion Criteria**:
  - `100%` of Wave 1 PDFs pass `intake_local_pdfs.py` (`%PDF-` + SHA-256 + `LOCAL_FILE_PROVIDED`).
  - `100%` of extracted outcomes carry exact 1-based KICD PDF page citations (`KICD_VERIFIED`).
  - Controlled generation batch (`batchSize <= 5`, hard `jobBudgetUsd` cap) produces drafts passing automated QA (`checks_passed = true`), reviewed by `content_admin`, and published by `super_admin` (`can_publish_content = true`).

### Wave 2 — Grades 3–6 Governance Migration & Citation Backfill (Weeks 3–4)
- **Scope**: Acquire official Grades 3–6 KICD PDFs; map missing Grade 6 outcomes; fix `122` malformed outcomes, `144` empty sub-strands, and `1,156` placeholder citations; migrate `714` legacy lessons & `8,741` questions into `content_review_items`.
- **Completion Criteria**:
  - `validate_grades_3_6.py --strict` exits `0` (`0` malformed outcomes, `0` placeholder citations on promoted records).
  - Zero regression to existing Grades 3–6 learner progress.

### Wave 3 — Junior School Core Completion (Grades 7, 8, 9) (Weeks 5–8)
- **Scope**: Remaining Regular core learning areas for Grades 7–9 (Mathematics, English, Kiswahili, Integrated Science, Social Studies, Agriculture & Nutrition, Pre-Technical Studies, Creative Arts & Sports, CRE/IRE/HRE — including formally requesting missing Grade 9 CRE from KICD).
- **Completion Criteria**:
  - Every Regular core sub-strand has `>= 1` published lesson and `>= 10` published assessment questions verified against KICD outcomes.
  - All items delivered via `GET /api/learner/published/*` with zero unpublished leaks.

### Wave 4 — Lower Primary Completion (Grades 1 & 2) + SNE Tracks (Weeks 9–12)
- **Scope**: Remaining Regular learning areas for Grades 1–2 (audio-first, 5-question micro-sessions) followed by SNE VI/PI/HI adaptations where authorized KICD SNE PDFs are acquired.
- **Completion Criteria**:
  - `100%` of Regular Grades 1–2 sub-strands published and verified on the Lower Primary learner shell.
  - Full cost ledger reconciliation and zero `NEEDS_ADMIN_ATTENTION` failed jobs.
