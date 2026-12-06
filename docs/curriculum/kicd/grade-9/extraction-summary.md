# KICD Grade 9 Curriculum Extraction Summary

- **Last Updated**: 2026-11-24
- **Authoritative KICD Indexes**:
  - Regular Grade 9: `https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/#kjs-grade9` (Page `7835`, modified `2026-11-19T15:59:19`)
  - SNE VI Grade 9: `https://kicd.ac.ke/cbc-materials/curriculum-designs/sne-curriculum-designs/vi-grade-9/` (Page `7985`, 10 designs)
  - SNE PI Grade 9: `https://kicd.ac.ke/cbc-materials/curriculum-designs/sne-curriculum-designs/pi-grade-9/` (Page `7971`, 8 designs)
  - SNE HI Grade 9: `https://kicd.ac.ke/cbc-materials/curriculum-designs/sne-curriculum-designs/hi-grade-9/` (Page `7962`, 9 designs)
- **Status**: **PIPELINE READY & E2E-VERIFIED · AWAITING AUTHORIZED GRADE 9 PDFs**

## 1. Grade 9 Coverage Totals (Regular + SNE)
See full breakdown in `docs/curriculum/kicd/grade-9/coverage-matrix.md` and `docs/curriculum/kicd/grade-9/document-registry.json`.

| Metric | Count |
|---|---:|
| Total Expected Grade 9 Learning Area Designs (16 Regular + 27 SNE) | **43** |
| Total Official Designs Discovered on `kicd.ac.ke` | **42** *(Regular CRE absent from `#kjs-grade9`)* |
| Publicly Accessible (Downloadable Without Bypass) | **0 / 42** *(41 `BLOCKED_BY_OWNER`, 1 `HTTP 404` on Arabic)* |
| Grade 9 PDFs Downloaded / Acquired Locally | **0 / 43** |
| Grade 9 Strands / Sub-Strands / Outcomes Extracted | **0 / 0 / 0** *(Zero invented curriculum)* |
| Production Records Published to Supabase | **0** |

## 2. Phase 2 Automated Pipeline Readiness Proof (Official KICD Sample PDF)
Tested end-to-end in an isolated scratch workspace using an official, publicly downloadable KICD PDF hosted directly on `kicd.ac.ke`:
- **Sample Document**: `https://kicd.ac.ke/wp-content/uploads/2018/02/PP-1-Curriculum-Designs-Dec-2017C-1-min.pdf`
- **Header & Integrity**: `%PDF-` valid, `1,119,365` bytes, SHA-256 `0ca5164167497882336d94b8e9feb9fc9ef54434a46093ac4b49a047e47da6b3`, `215` pages (`208` non-empty text pages)
- **Extraction (`extract_grade9_kicd.py`)**: `92` strands, `93` sub-strands, `156` deduplicated specific learning outcomes, `105` cross-subject duplicates caught, **100% exact 1-based PDF page citations**
- **Dry-Run Validation (`import_kicd_curriculum.ts --dry-run`)**: Exit code `0`, `Valid: true`, `156 parsed -> 156 staged (DRAFT)`, `0 errors, 0 warnings`
- **Local Acquisition Workflow (`ingest_local_grade9.py`)**: Verified clean scan (`0` errors) supporting `inbox/` auto-classification, SHA-256 duplicate detection, and `version-archive/` tracking.

## 3. Authorized Acquisition Next Steps
See `docs/curriculum/kicd/grade-9/authorized-access-guide.md` for official KICD contacts (`info@kicd.ac.ke`, `+254 20 3749900`), Kenya Education Cloud institutional access findings, and the ready-to-send request letter. Once authorized PDFs are placed in `docs/curriculum/kicd/grade-9/inbox/`, run:

```powershell
python scripts/kicd/ingest_local_grade9.py --extract --dry-run
```
