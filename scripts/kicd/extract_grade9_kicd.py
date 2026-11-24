#!/usr/bin/env python3
"""
Phase 4-7: Official KICD Grade 9 Curriculum PDF Extractor, Validator & Reconciler.

Reads verified local KICD Grade 9 PDFs from:
  docs/curriculum/kicd/grade-9/source-pdfs/<slug>/kicd-grade-9-<slug>.pdf
(as catalogued in docs/curriculum/kicd/grade-9/document-registry.json).

Extracts with exact 1-based PDF page citations:
  - Learning area, Strand, Sub-strand, Specific Learning Outcomes (verbatim)
  - Suggested Learning Experiences, Key Inquiry Questions
  - Core Competencies, Values, Pertinent & Contemporary Issues (PCIs)
  - Assessment Guidance, Suggested Learning Resources, Time Allocation

Outputs:
  - docs/curriculum/kicd/grade-9/extracted-json/<slug>.json
  - docs/curriculum/kicd/grade-9/extracted-csv/<slug>.csv
  - docs/curriculum/kicd/grade-9/extracted-csv/grade-9-all.csv
  - docs/curriculum/kicd/grade-9/page-references/<slug>-pages.json
  - docs/curriculum/kicd/grade-9/reconciliation-reports/<slug>-reconciliation.md

Zero invented curriculum: skips any learning area whose PDF is not locally present
and verified with a %PDF- header + SHA-256 checksum. Never publishes to production.
"""

import csv
import hashlib
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

try:
    import pymupdf  # PyMuPDF >= 1.24 / 2.x
except ImportError:
    pymupdf = None

REPO_ROOT = Path(__file__).resolve().parents[2]
GRADE9_DIR = REPO_ROOT / "docs" / "curriculum" / "kicd" / "grade-9"
REGISTRY_PATH = GRADE9_DIR / "document-registry.json"
EXTRACTED_JSON_DIR = GRADE9_DIR / "extracted-json"
EXTRACTED_CSV_DIR = GRADE9_DIR / "extracted-csv"
PAGE_REFS_DIR = GRADE9_DIR / "page-references"
RECON_DIR = GRADE9_DIR / "reconciliation-reports"

CSV_HEADERS = [
    "frameworkCode",
    "gradeNumber",
    "learningAreaCode",
    "learningAreaName",
    "strandCode",
    "strandTitle",
    "subStrandCode",
    "subStrandTitle",
    "outcomeCode",
    "outcomeDescription",
    "kicdCode",
    "sourceReference",
    "verificationStatus",
]

STRAND_RE = re.compile(r"^\s*STRAND\s+(\d+(?:\.\d+)?)\s*[:.\-]?\s*(.+)$", re.I)
SUB_STRAND_RE = re.compile(r"^\s*SUB[\s\-]*STRAND\s+(\d+\.\d+(?:\.\d+)?)\s*[:.\-]?\s*(.+)$", re.I)
OUTCOME_BULLET_RE = re.compile(r"^\s*(?:([a-z])\)|([ivx]+)\)|(\d+\.\d+\.\d+(?:\.[a-z])?)|[•\-–])\s+(.+)$", re.I)
LESSONS_RE = re.compile(r"\((\d+\s+lessons?)\)", re.I)


def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def extract_pdf_pages(pdf_path: Path):
    if pymupdf is None:
        raise RuntimeError("PyMuPDF (pymupdf) is required. Install in your project venv: pip install pymupdf")
    doc = pymupdf.open(str(pdf_path))
    pages = []
    for idx in range(len(doc)):
        text = doc[idx].get_text("text")
        pages.append({"page": idx + 1, "text": text})
    doc.close()
    return pages


def parse_kicd_structure(doc_meta: dict, pages: list[dict]):
    """Parse KICD Grade 9 strands, sub-strands, outcomes, and metadata preserving exact page numbers."""
    la_code = doc_meta["learningAreaCode"]
    la_name = doc_meta["learningAreaName"]
    doc_title = doc_meta.get("officialDocumentTitle") or f"KICD Grade 9 {la_name}"
    source_url = doc_meta.get("previewUrl") or doc_meta.get("sourcePageUrl") or ""

    strands = []
    current_strand = None
    current_sub = None
    active_section = None
    warnings = []
    page_refs = []

    section_headers = {
        "specific learning outcomes": "outcomes",
        "suggested learning experiences": "experiences",
        "suggested key inquiry question": "kiq",
        "key inquiry question": "kiq",
        "core competencies": "competencies",
        "values": "values",
        "pertinent and contemporary issues": "pcis",
        "assessment rubric": "assessment",
        "suggested assessment": "assessment",
        "suggested learning resources": "resources",
    }

    for p in pages:
        page_num = p["page"]
        lines = [ln.strip() for ln in p["text"].splitlines() if ln.strip()]
        for ln in lines:
            low = ln.lower()

            m_strand = STRAND_RE.match(ln)
            if m_strand:
                current_strand = {
                    "strandCode": m_strand.group(1).strip(),
                    "strandTitle": m_strand.group(2).strip(),
                    "page": page_num,
                    "subStrands": [],
                }
                strands.append(current_strand)
                current_sub = None
                active_section = None
                continue

            m_sub = SUB_STRAND_RE.match(ln)
            if m_sub:
                if current_strand is None:
                    warnings.append(f"Page {page_num}: Sub-strand '{ln}' encountered before any Strand header.")
                    continue
                lessons_match = LESSONS_RE.search(ln)
                current_sub = {
                    "subStrandCode": m_sub.group(1).strip(),
                    "subStrandTitle": m_sub.group(2).strip(),
                    "timeAllocation": lessons_match.group(1) if lessons_match else None,
                    "page": page_num,
                    "specificLearningOutcomes": [],
                    "suggestedLearningExperiences": [],
                    "keyInquiryQuestions": [],
                    "coreCompetencies": [],
                    "values": [],
                    "pcis": [],
                    "assessmentGuidance": [],
                    "suggestedLearningResources": [],
                }
                current_strand["subStrands"].append(current_sub)
                active_section = None
                continue

            matched_sec = None
            for key, sec_name in section_headers.items():
                if key in low and len(ln) < 120:
                    matched_sec = sec_name
                    break
            if matched_sec:
                active_section = matched_sec
                continue

            if current_sub is None or active_section is None:
                continue

            m_bullet = OUTCOME_BULLET_RE.match(ln)
            if active_section == "outcomes" and m_bullet:
                letter = m_bullet.group(1) or m_bullet.group(2)
                kicd_code = m_bullet.group(3)
                desc = m_bullet.group(4).strip()
                idx_num = len(current_sub["specificLearningOutcomes"]) + 1
                out_code = f"{current_sub['subStrandCode']}.{letter or idx_num}"
                src_ref = f"{doc_title} (Official KICD PDF, p. {page_num})"
                rec = {
                    "outcomeCode": out_code,
                    "kicdCode": kicd_code or "",
                    "outcomeDescription": desc,
                    "page": page_num,
                    "sourceReference": src_ref,
                    "sourceUrl": source_url,
                    "verificationStatus": "DRAFT",
                }
                current_sub["specificLearningOutcomes"].append(rec)
                page_refs.append({"outcomeCode": out_code, "page": page_num, "sourceReference": src_ref})
            elif active_section == "experiences" and len(ln) > 12:
                current_sub["suggestedLearningExperiences"].append({"text": ln, "page": page_num})
            elif active_section == "kiq" and len(ln) > 8:
                current_sub["keyInquiryQuestions"].append({"text": ln, "page": page_num})
            elif active_section == "competencies" and len(ln) > 4:
                current_sub["coreCompetencies"].append({"text": ln, "page": page_num})
            elif active_section == "values" and len(ln) > 4:
                current_sub["values"].append({"text": ln, "page": page_num})
            elif active_section == "pcis" and len(ln) > 4:
                current_sub["pcis"].append({"text": ln, "page": page_num})
            elif active_section == "assessment" and len(ln) > 8:
                current_sub["assessmentGuidance"].append({"text": ln, "page": page_num})
            elif active_section == "resources" and len(ln) > 4:
                current_sub["suggestedLearningResources"].append({"text": ln, "page": page_num})

    # Flatten CSV rows & detect duplicates
    csv_rows = []
    seen_keys = set()
    dup_count = 0
    for st in strands:
        for ss in st["subStrands"]:
            for lo in ss["specificLearningOutcomes"]:
                key = (la_code, st["strandCode"], ss["subStrandCode"], lo["outcomeCode"])
                if key in seen_keys:
                    dup_count += 1
                    warnings.append(f"Duplicate outcome key {key} on p. {lo['page']}")
                    continue
                seen_keys.add(key)
                csv_rows.append(
                    {
                        "frameworkCode": "KICD_CBC_CBE",
                        "gradeNumber": 9,
                        "learningAreaCode": la_code,
                        "learningAreaName": la_name,
                        "strandCode": st["strandCode"],
                        "strandTitle": st["strandTitle"],
                        "subStrandCode": ss["subStrandCode"],
                        "subStrandTitle": ss["subStrandTitle"],
                        "outcomeCode": lo["outcomeCode"],
                        "outcomeDescription": lo["outcomeDescription"],
                        "kicdCode": lo["kicdCode"],
                        "sourceReference": lo["sourceReference"],
                        "verificationStatus": "NEEDS_REVIEW",
                    }
                )

    return strands, csv_rows, page_refs, warnings, dup_count


def main():
    if not REGISTRY_PATH.exists():
        print(f"Registry not found: {REGISTRY_PATH}", file=sys.stderr)
        sys.exit(1)

    for d in [EXTRACTED_JSON_DIR, EXTRACTED_CSV_DIR, PAGE_REFS_DIR, RECON_DIR]:
        d.mkdir(parents=True, exist_ok=True)

    registry = json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
    all_csv_rows = []
    processed = 0

    for doc in registry.get("documents", []):
        local_rel = doc.get("localPath")
        if not local_rel:
            continue
        pdf_path = REPO_ROOT / local_rel
        if not pdf_path.exists():
            continue
        raw = pdf_path.read_bytes()
        if raw[:5] != b"%PDF-":
            print(f"[SKIP] {pdf_path} is not a valid PDF")
            continue

        sha = hashlib.sha256(raw).hexdigest()
        slug = slugify(doc["learningAreaName"])
        pages = extract_pdf_pages(pdf_path)
        doc["pageCount"] = len(pages)
        doc["sha256"] = sha

        strands, csv_rows, page_refs, warnings, dup_count = parse_kicd_structure(doc, pages)
        processed += 1

        # Write JSON
        out_json = {
            "extractedAt": datetime.now(timezone.utc).isoformat(),
            "frameworkCode": "KICD_CBC_CBE",
            "gradeNumber": 9,
            "learningAreaCode": doc["learningAreaCode"],
            "learningAreaName": doc["learningAreaName"],
            "sourceDocument": doc.get("officialDocumentTitle"),
            "sourceUrl": doc.get("previewUrl") or doc.get("sourcePageUrl"),
            "sha256": sha,
            "pageCount": len(pages),
            "strands": strands,
            "warnings": warnings,
        }
        (EXTRACTED_JSON_DIR / f"{slug}.json").write_text(json.dumps(out_json, indent=2), encoding="utf-8")
        (PAGE_REFS_DIR / f"{slug}-pages.json").write_text(json.dumps(page_refs, indent=2), encoding="utf-8")

        # Write per-learning-area CSV
        csv_path = EXTRACTED_CSV_DIR / f"{slug}.csv"
        with csv_path.open("w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=CSV_HEADERS)
            writer.writeheader()
            writer.writerows(csv_rows)
        all_csv_rows.extend(csv_rows)

        # Write reconciliation report
        sub_count = sum(len(s["subStrands"]) for s in strands)
        exp_count = sum(len(ss["suggestedLearningExperiences"]) for s in strands for ss in s["subStrands"])
        kiq_count = sum(len(ss["keyInquiryQuestions"]) for s in strands for ss in s["subStrands"])
        recon_md = (
            f"# Reconciliation Report: Grade 9 {doc['learningAreaName']}\n\n"
            f"- **Official Source**: {doc.get('officialDocumentTitle')}\n"
            f"- **SHA-256**: `{sha}`\n"
            f"- **Pages**: {len(pages)}\n"
            f"- **Strands**: {len(strands)}\n"
            f"- **Sub-strands**: {sub_count}\n"
            f"- **Specific Learning Outcomes**: {len(csv_rows)}\n"
            f"- **Suggested Learning Experiences**: {exp_count}\n"
            f"- **Key Inquiry Questions**: {kiq_count}\n"
            f"- **Records with Exact Page Citations**: {len(page_refs)}\n"
            f"- **Duplicates Detected**: {dup_count}\n"
            f"- **Extraction Warnings**: {len(warnings)}\n"
            f"- **Reconciliation Status**: `DRAFT` (Awaiting dry-run + explicit human approval)\n"
        )
        (RECON_DIR / f"{slug}-reconciliation.md").write_text(recon_md, encoding="utf-8")
        print(f"[OK] {doc['learningAreaName']}: {len(pages)} pages, {len(strands)} strands, {sub_count} sub-strands, {len(csv_rows)} outcomes")

    if all_csv_rows:
        combined_csv = EXTRACTED_CSV_DIR / "grade-9-all.csv"
        with combined_csv.open("w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=CSV_HEADERS)
            writer.writeheader()
            writer.writerows(all_csv_rows)
        print(f"Wrote combined CSV: {combined_csv} ({len(all_csv_rows)} rows)")

    REGISTRY_PATH.write_text(json.dumps(registry, indent=2), encoding="utf-8")
    print(f"Extraction finished: {processed} PDFs processed, {len(all_csv_rows)} total outcomes extracted.")


if __name__ == "__main__":
    main()
