# Jifuno Master Question Ingestion — Source Inventory

**Discovery Date:** `2026-12-27`  
**Google Drive Sources:**
- v1 Provisional: `JIFUNO/CONTENT LIBRARY/PROVISIONAL BATCHES/` (`BATCH 01` – `BATCH 06`)
- v2 Expansion: `JIFUNO_CONTENT_EXPANSION/03_GENERATED_CONTENT/` (`Grade_1` – `Grade_9`)
**Local Read-Only Cache:** `content/question_ingestion_raw/` (`v1/` and `v2/`, untouched originals)  
**Machine-Readable Inventory:** `reports/question-ingestion/source_inventory.json`

## 1. Programme Reconciliation Summary

| Content Track | Reported Batches | Discovered Batches | Reported Questions | Discovered & Read Questions | Reconciliation |
|---|---:|---:|---:|---:|---|
| v1 Provisional (`B01–B06`) | 6 | 6 | 540 | 540 | Exact Match |
| v2 Expansion | 22 | 22 | 330 | 330 | Exact Match |
| **TOTAL** | **28** | **28** | **870** | **870** | **Exact Match** |

## 2. Classification of All 870 Discovered Questions

| Pipeline Stage | Count | Notes |
|---|---:|---|
| Generated (Reported) | 870 | 540 v1 + 330 v2 |
| Discovered & Read | 870 | All 28 source JSON files parsed cleanly |
| Held Back (Open-Ended v1) | 122 | `SHORT_ANSWER` / `APPLICATION_WORD_PROBLEM` preserved in `held_back_open_ended_questions.json` |
| Duplicate / Already in Staging | 433 | 418 v1 auto-gradeable + 15 G7 ISCI v2 (`JIF-G7-ISCI-MIXTURES-BATCH-001` from Wave 1) |
| Structurally Valid New | 315 | 0 structural/schema/LaTeX errors |
| Curriculum-Mapped Eligible | 285 | 19 complete v2 batches × 15 questions |
| Quarantined (Missing Staging Hierarchy) | 30 | `JIF-G1-CRE-CREATION-BATCH-001` (15) + `JIF-G7-SS-PERSONAL-DEV-BATCH-001` (15) |
| **Imported to Staging (`DRAFT`/`UNVERIFIED`)** | **285** | Committed via 19 transactional SQL chunks |
| Reviewed | 0 | Awaiting human admin review in Staging |
| Verified | 0 | Zero automatic verification |
| Published | 0 | Zero automatic publication |

## 3. All 28 Batches Breakdown

### v1 Provisional Batches (6 Batches, 540 Questions)
- `jifuno_batch1_questions_provisional.json` through `jifuno_batch6_questions_provisional.json` (90 questions each = 540 total).
- Outcome: `418` auto-gradeable questions already present in Staging (`hmbpethyexejjvvizqpo`); `122` open-ended questions preserved separately in `held_back_open_ended_questions.json`.

### v2 Expansion Batches (22 Batches, 330 Questions)
| # | Grade | Batch ID | Questions | Outcome |
|---:|---|---|---:|---|
| 1 | Grade 1 | `JIF-G1-CRE-CREATION-BATCH-001` | 15 | Quarantined (0 CRE sub-strands in Staging `grade-1`) |
| 2 | Grade 4 | `JIF-G4-AGRI-CONSERVATION-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 3 | Grade 4 | `JIF-G4-SCITECH-LIVING-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 4 | Grade 5 | `JIF-G5-ENG-READING-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 5 | Grade 5 | `JIF-G5-KIS-UFAHAMU-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 6 | Grade 6 | `JIF-G6-MATH-NUMBERS-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 7 | Grade 6 | `JIF-G6-SCITECH-LIVING-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 8 | Grade 7 | `JIF-G7-ENG-RESPONSIBILITY-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 9 | Grade 7 | `JIF-G7-ISCI-MIXTURES-BATCH-001` | 15 | Already in Staging (Wave 1 duplicate skipped) |
| 10 | Grade 7 | `JIF-G7-KIS-USAFI-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 11 | Grade 7 | `JIF-G7-MATH-NUMBERS-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 12 | Grade 7 | `JIF-G7-SS-PERSONAL-DEV-BATCH-001` | 15 | Quarantined (missing `1.1 Self Exploration` sub-strand in Staging) |
| 13 | Grade 8 | `JIF-G8-ENG-HUMAN-RIGHTS-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 14 | Grade 8 | `JIF-G8-ISCI-MIXTURES-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 15 | Grade 8 | `JIF-G8-KIS-UMMA-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 16 | Grade 8 | `JIF-G8-MATH-NUMBERS-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 17 | Grade 8 | `JIF-G8-PTS-SAFETY-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 18 | Grade 9 | `JIF-G9-CAS-FOUNDATIONS-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 19 | Grade 9 | `JIF-G9-ENG-CITIZENSHIP-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 20 | Grade 9 | `JIF-G9-ISCI-MIXTURES-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 21 | Grade 9 | `JIF-G9-KIS-MAZINGIRA-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
| 22 | Grade 9 | `JIF-G9-MATH-NUMBERS-BATCH-001` | 15 | Imported to Staging (`DRAFT`/`UNVERIFIED`) |
