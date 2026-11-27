# Jifuno Phase H.1.2 — Browser-Based KICD Curriculum Ingestion & Grade 7 Mathematics Pilot Report

> **Branch**: `feat/phase-h1-grade-7-maths-pilot`  
> **Source Verification**: **`BROWSER_READER_VERIFIED`** (via official KICD Google Drive reader `https://drive.google.com/file/d/12Vb6W1_Vzn9BEH2MsM2WmUwWL5OKoucK/preview` linked from `https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/`)  
> **Commercial Reuse Status**: **`UNCONFIRMED`** (printed p. ii copyright notice respected; zero verbatim reproduction of KICD tables/passages; 100% original Jifuno instructional content generated).  
> **Production Supabase (`gvddvgscydjzpqffwxrn`)**: Strictly untouched.

---

## 1. Verified Source Provenance (`BROWSER_READER`)

| Field | Verified Value |
|---|---|
| **Official Publisher** | Kenya Institute of Curriculum Development |
| **Document Title** | *Junior School Curriculum Design — Mathematics Grade 7* (`Mathematics Grade 7 - July 2024 - Revised.pdf`) |
| **Curriculum Track** | **Standard Regular Grade 7 Mathematics** (confirmed NOT Physical Impairment / VI / HI SNE) |
| **ISBN** | `978-9914-43-932-8` (printed p. ii / viewer p. 2) |
| **Publication / Revision** | First published `2022`; Revised `2024` (July 2024) |
| **Total Page Count** | `66` pages |
| **Access Method** | `BROWSER_READER` (official KICD portal embed; Google Drive download remains `BLOCKED_BY_OWNER`) |
| **PDF SHA-256** | `null` (never fabricated for browser-only source) |
| **Pages Inspected** | Viewer pp. `1–15, 23–25, 32, 62` (printed cover, `ii–xii`, `1–3`, `11–13`, `20`, `50`) |
| **Extraction Completeness** | `PARTIAL_PILOT_SCOPE` (Front matter, full Table of Contents, Strand 1.0 → Sub-Strand 1.1 Whole Numbers + Rubric + Appendix 2) |
| **Structured IR File** | `docs/curriculum/kicd/grade-7/extracted/math-regular-browser-reader.json` |

---

## 2. Original Pilot Lesson & Admin Review Workflow

- **Pilot Draft Artifact**: `docs/content/pilots/grade-7-math-whole-numbers-pilot-draft.json`
  - **Topic**: *Big Numbers in Action: Place Value, Total Value & Rounding up to Hundreds of Millions* (Strand 1.0 Numbers → Sub-Strand 1.1 Whole Numbers, printed pp. 1–2 / viewer pp. 13–14).
  - **Originality**: 100% original Kenyan-context explanation, 2 worked examples (County Water Project Budget, Regional Port Freight), 2 interactive activities (9-digit place-value builder, school cooperative dummy cheque), 4 difficulty-progressed practice questions (`FOUNDATION` → `CORE` → `CHALLENGE`), answer keys, explanations, and 4-tier assessment criteria.
- **Admin Review Gate Verified (`test/phase-h1-2-grade7-math-pilot.test.ts` — 4/4 PASS)**:
  - Submitted strictly as `PENDING_ADMIN_REVIEW` (`reviewer: null`, `scope_use_only: true`, `licence: "JIFUNO-ORIGINAL"`).
  - Blocked from learner delivery while `PENDING_ADMIN_REVIEW` (`0` rows) and while `APPROVED`-unpublished (`0` rows).
  - Non-publisher `content_admin` blocked from publishing (`403`); authorized `super_admin` (`canPublishContent: true`) publishes cleanly and unlocks learner delivery (`1` row).

---

## 3. Verification & Test Evidence

- `python scripts/curriculum/ingest_browser_reader.py --input docs/curriculum/kicd/grade-7/extracted/math-regular-browser-reader.json`: **OK** (updated `document-registry.json` while preserving `googleDriveFileId` and `downloadStatus: "BLOCKED_BY_OWNER"`).
- `python -m unittest discover -s tests/curriculum -p "test_*.py" -v`: **11/11 OK**
- `python -m unittest discover -s test/curriculum -p "test_*.py" -v`: **6/6 OK**
- `npx tsx test/phase-h1-2-grade7-math-pilot.test.ts`: **4/4 PASS**
- `npm run lint` (`tsc --noEmit`): **0 errors**
- `npm run build` (Legal audit + 8,746 question audit + Vite production build): **PASS**

---

## 4. What Remains Blocked (Tracked Separately)

1. **Staging Service-Role REST Round-Trip**: `.env.staging.local` (`STAGING_SUPABASE_SERVICE_ROLE_KEY`) is still missing locally (`npm run test:staging-roundtrip` remains blocked).
2. **Staging Admin Accounts**: `jifuno-staging` (`hmbpethyexejjvvizqpo`) `public.admin_roles` has `0` provisioned reviewer/publisher accounts for live staging UI approval & publication.
3. **Commercial Reuse Permission**: Remains **`UNCONFIRMED`** (we mitigate by using curriculum scope metadata only and authoring 100% original Jifuno lessons).
4. **Remaining Grade 7 Mathematics Strands**: Strands 1.2–1.5 and Strands 2.0–5.0 (viewer pages 16–22, 26–31, 33–61, 63–66) have not yet been extracted.
