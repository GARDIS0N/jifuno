# KICD Grade 9 Authorized Document Acquisition Guide

- **Last Verified**: 2026-11-24
- **Scope**: Kenya Institute of Curriculum Development (KICD) Grade 9 Curriculum Designs (Regular & Special Needs Education)

---

## 1. Official Access Investigation Findings

### A. KICD Public Website (`https://kicd.ac.ke/`)
- **Authoritative Grade 9 Regular Index**: `https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/#kjs-grade9` (WordPress Page ID `7835`, last modified `2026-11-19T15:59:19`).
  - Legacy URL `https://kicd.ac.ke/cbc-materials/curriculum-designs/grade-nine-designs/` returns **HTTP 404**.
- **Authoritative Grade 9 SNE Indexes**:
  - Visual Impairment (VI): `https://kicd.ac.ke/cbc-materials/curriculum-designs/sne-curriculum-designs/vi-grade-9/` (Page `7985`, 10 designs)
  - Physical Impairment (PI): `https://kicd.ac.ke/cbc-materials/curriculum-designs/sne-curriculum-designs/pi-grade-9/` (Page `7971`, 8 designs)
  - Hearing Impairment (HI): `https://kicd.ac.ke/cbc-materials/curriculum-designs/sne-curriculum-designs/hi-grade-9/` (Page `7962`, 9 designs)
- **Access Control Status**: All embedded Grade 9 Google Drive PDFs are configured by KICD as **view-only** (`copyRequiresWriterPermission` — *"Sorry, the owner hasn't given you permission to download this file"*), except Regular Arabic (`14N6beLZiLrDRAxvHQE-w7e7rf-2xaCkq`), which returns `HTTP 404 Not Found`. Regular Christian Religious Education (CRE) is absent from `#kjs-grade9`.
- **Direct WP Media Check**: An exhaustive scan of all **213 PDFs** uploaded to `kicd.ac.ke/wp-content/uploads/` since `2023-01-01` confirmed **0** Grade 9 curriculum design PDFs are hosted directly there.

### B. Kenya Education Cloud (`https://kec.ac.ke/`)
- **Self-Registration Status**: Both `https://kec.ac.ke/login/signup.php` and `https://lms.kec.ac.ke/login/signup.php` return **`HTTP 404 Not Found`** — public self-registration is disabled on KEC and LMS.
- **Account Provisioning**: KEC accounts are provisioned through **authorized school/institutional onboarding** (MoE/KICD/NEMIS-linked institutions) or teacher-training portals (`elimika.kec.ac.ke`).
- **Download Capability**: Authenticated institutional/educator accounts on KEC can access official digital curriculum materials where KICD enables download permissions; anonymous web access cannot download Grade 9 curriculum design PDFs.

### C. Official KICD Contact & Formal Request Channels
Verified live from `https://kicd.ac.ke/contact-us/` and `https://kicd.ac.ke/about-us/client-service-charter/`:

| Channel | Official Detail |
|---|---|
| **Official Email** | `info@kicd.ac.ke` |
| **Telephone (Main)** | `+254 20 3749900` |
| **Mobile / Inquiry Lines** | `0729 327 331`, `0729 327 334`, `0748 028 763`, `0748 029 186` |
| **Physical / Postal Address** | Kenya Institute of Curriculum Development, Desai Road (off Murang'a Road), P.O. Box 30231-00100, Nairobi, Kenya |
| **Client Service Charter** | `https://kicd.ac.ke/about-us/client-service-charter/` |
| **KICD Library Services** | `https://kicd.ac.ke/our-services/library-services/` |
| **Educational Media** | `https://kicd.ac.ke/our-services/educational-media/` |

---

## 2. Official Request Template (Email / Access to Information)

Send to **`info@kicd.ac.ke`** (Subject: *Request for Authorized Downloadable Copies of Rationalised Grade 9 Curriculum Designs*):

> Dear Director / Information Access Officer, Kenya Institute of Curriculum Development,
>
> We are developing **Jifuno**, a Kenyan Competency-Based Education (CBE) learning platform aligned strictly with official KICD curriculum designs.
>
> We note that the Grade 9 Curriculum Designs embedded on `https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/#kjs-grade9` are currently view-only on Google Drive, Regular Arabic returns a 404 error, and Regular Christian Religious Education (CRE) is omitted from the Grade 9 list.
>
> We respectfully request authorized downloadable PDF copies (and/or Kenya Education Cloud institutional access) for the **Rationalised Grade 9 Curriculum Designs** across all Regular learning areas (including CRE and Arabic) and applicable SNE (VI, PI, HI) learning areas, together with any official addenda or rationalisation circulars, solely for accurate, citation-backed curriculum alignment.
>
> Kind regards,  
> [Your Name / Organization / Contact]

---

## 3. Authorized Local Ingestion Workflow (Once PDFs Are Obtained)

1. **Place authorized PDFs** in either:
   - Drop-in folder: `docs/curriculum/kicd/grade-9/inbox/` *(auto-classified by filename & cover-page title)*, **or**
   - Direct target folder: `docs/curriculum/kicd/grade-9/source-pdfs/<slug>/kicd-grade-9-<slug>.pdf`.
2. **Run local ingestion, verification, extraction, and `--dry-run` in one command**:
   ```powershell
   python scripts/kicd/ingest_local_grade9.py --extract --dry-run
   ```
   This automatically:
   - Validates `%PDF-` headers and computes SHA-256 checksums.
   - Detects exact duplicates (skipping unchanged hashes) and archives older versions into `docs/curriculum/kicd/grade-9/version-archive/`.
   - Extracts all 12 KICD curriculum hierarchy elements with exact 1-based PDF page citations.
   - Runs `npx tsx scripts/import_kicd_curriculum.ts --file docs/curriculum/kicd/grade-9/extracted-csv/grade-9-all.csv --dry-run`.
3. **Human Review & Explicit Approval**:
   - Inspect `reconciliation-reports/<slug>-reconciliation.md` and dry-run output.
   - Records remain strictly `DRAFT` until explicitly approved per learning area (`APPROVED: publish grade-9 <LEARNING_AREA_CODE>`).
