#!/usr/bin/env python3
"""
Phase 4-7: Official KICD Grade 9 Curriculum PDF Extractor, Validator & Reconciler.

Reads verified local KICD Grade 9 PDFs from:
  docs/curriculum/kicd/grade-9/source-pdfs/<slug>/kicd-grade-9-<slug>.pdf
(as catalogued in docs/curriculum/kicd/grade-9/document-registry.json).

Supports real KICD Curriculum Design PDF layouts:
  - Standard KICD 5-column table text flow (Strand / Sub-strand / Specific learning outcomes /
    Suggested learning experiences / Key inquiry question(s))
  - Both numeric headers (`1.0 NUMBERS`, `1.1 Integers`) and explicit (`STRAND 1.0`, `SUB-STRAND 1.1`)
  - Multi-line outcome wrapping under `By the end of the sub-strand, the learner should be able to:`
  - Exact 1-based PDF page reference preservation on every extracted record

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

EXPLICIT_STRAND_RE = re.compile(r"^\s*STRAND\s+(\d+(?:\.\d+)?)\s*[:.\-]?\s*(.+)$", re.I)
TABLE_STRAND_RE = re.compile(r"^\s*(\d+\.0)\s+([A-Z][A-Za-z0-9\s,&/\-()']{2,90})$")
EXPLICIT_SUB_RE = re.compile(r"^\s*SUB[\s\-]*STRAND\s+(\d+\.\d+(?:\.\d+)?)\s*[:.\-]?\s*(.+)$", re.I)
TABLE_SUB_RE = re.compile(r"^\s*(\d+\.[1-9]\d*(?:\.\d+)?)\s+([A-Za-z][^\n]{2,120})$")
OUTCOME_LEAD_RE = re.compile(r"by\s+the\s+end\s+of\s+the\s+sub[\s\-]*strand", re.I)
OUTCOME_BULLET_RE = re.compile(r"^\s*(?:([a-z])\)|([ivx]+)\)|(\d+\.\d+\.\d+(?:\.[a-z])?))\s+(.+)$", re.I)
EXP_BULLET_RE = re.compile(r"^\s*[•●▪\-–]\s*(.*)$")
TIME_ALLOC_RE = re.compile(r"\((\d+\s*(?:lessons?|hrs?|hours?))\)", re.I)

INLINE_PREFIXES = [
    ("competencies", re.compile(r"^(?:core[\s\-]*competenc(?:y|ies|e)\s*(?:to\s+be\s+)?developed|core\s+competencies)\s*[:\-]?\s*(.*)$", re.I)),
    ("values", re.compile(r"^(?:link\s+to\s+values|values)\s*[:\-]\s*(.*)$", re.I)),
    ("pcis", re.compile(r"^(?:link\s+to\s+pci(?:s)?|pertinent\s+and\s+contemporary\s+issues(?:\s*\(pcis?\))?)\s*[:\-]?\s*(.*)$", re.I)),
    ("assessment", re.compile(r"^(?:suggested\s+assessment(?:\s+methods|\s+rubrics?)?)\s*[:\-]?\s*(.*)$", re.I)),
    ("resources", re.compile(r"^(?:teaching/learning\s+resources|suggested\s+learning\s+resources)\s*[:\-]?\s*(.*)$", re.I)),
]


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
    """Parse KICD strands, sub-strands, outcomes, and metadata preserving exact 1-based page numbers."""
    la_code = doc_meta["learningAreaCode"]
    la_name = doc_meta["learningAreaName"]
    doc_title = doc_meta.get("officialDocumentTitle") or f"KICD Grade 9 {la_name}"
    source_url = doc_meta.get("previewUrl") or doc_meta.get("sourcePageUrl") or ""

    strands = []
    current_strand = None
    current_sub = None
    active_section = None
    active_outcome = None
    warnings = []
    page_refs = []

    for p in pages:
        page_num = p["page"]
        lines = [ln.strip() for ln in p["text"].splitlines() if ln.strip()]
        for ln in lines:
            low = ln.lower()

            # Skip standalone page numbers & repeating table headers
            if re.fullmatch(r"\d{1,4}", ln):
                continue
            if low in {"strand", "sub-strand", "sub strand", "specific learning outcomes", "suggested learning experiences", "key inquiry question", "key inquiry question(s)", "key inquiry", "question", "question(s)"}:
                if "key inquiry" in low:
                    active_section = "kiq"
                    active_outcome = None
                continue

            # 1. Detect Strand
            m_st = EXPLICIT_STRAND_RE.match(ln) or TABLE_STRAND_RE.match(ln)
            if m_st and not ln.endswith("?"):
                code = m_st.group(1).strip()
                title = m_st.group(2).strip()
                # Avoid matching table-of-contents lines ending with page numbers like "1.0 LISTENING .... 12"
                if not re.search(r"\.{3,}\s*\d+$", title):
                    current_strand = {
                        "strandCode": code,
                        "strandTitle": title,
                        "page": page_num,
                        "subStrands": [],
                    }
                    strands.append(current_strand)
                    current_sub = None
                    active_section = None
                    active_outcome = None
                    continue

            # 2. Detect Sub-strand
            m_sub = EXPLICIT_SUB_RE.match(ln) or TABLE_SUB_RE.match(ln)
            if m_sub and current_strand is not None and not ln.endswith("?"):
                sub_code = m_sub.group(1).strip()
                sub_title = m_sub.group(2).strip()
                if not re.search(r"\.{3,}\s*\d+$", sub_title) and sub_code.split(".")[0] == current_strand["strandCode"].split(".")[0]:
                    t_match = TIME_ALLOC_RE.search(sub_title)
                    current_sub = {
                        "subStrandCode": sub_code,
                        "subStrandTitle": sub_title,
                        "timeAllocation": t_match.group(1) if t_match else None,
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
                    active_section = "sub_header"
                    active_outcome = None
                    continue

            if current_sub is None:
                continue

            # 3. Check inline metadata headers
            matched_inline = False
            for sec_key, rx in INLINE_PREFIXES:
                m_in = rx.match(ln)
                if m_in:
                    active_section = sec_key
                    active_outcome = None
                    val = m_in.group(1).strip()
                    if val:
                        target_map = {
                            "competencies": "coreCompetencies",
                            "values": "values",
                            "pcis": "pcis",
                            "assessment": "assessmentGuidance",
                            "resources": "suggestedLearningResources",
                        }
                        current_sub[target_map[sec_key]].append({"text": val, "page": page_num})
                    matched_inline = True
                    break
            if matched_inline:
                continue

            # 4. Detect Specific Learning Outcomes lead-in
            if OUTCOME_LEAD_RE.search(ln):
                active_section = "outcomes"
                active_outcome = None
                continue

            # 5. Detect bulleted Suggested Learning Experiences
            m_exp = EXP_BULLET_RE.match(ln)
            if m_exp:
                active_section = "experiences"
                active_outcome = None
                txt = m_exp.group(1).strip()
                if txt:
                    current_sub["suggestedLearningExperiences"].append({"text": txt, "page": page_num})
                continue

            # 6. Detect Key Inquiry Question lines (question mark)
            if ln.endswith("?") and len(ln) > 12 and active_section != "outcomes":
                current_sub["keyInquiryQuestions"].append({"text": ln, "page": page_num})
                active_outcome = None
                continue

            # 7. Outcomes bullets & multi-line continuation
            if active_section == "outcomes":
                m_out = OUTCOME_BULLET_RE.match(ln)
                if m_out:
                    letter = m_out.group(1) or m_out.group(2)
                    kicd_code = m_out.group(3)
                    desc = m_out.group(4).strip()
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
                    active_outcome = rec
                elif active_outcome is not None and not ln.startswith(("Exceeds", "Meets", "Approaching", "Below", "Link to", "Non-")):
                    active_outcome["outcomeDescription"] = (active_outcome["outcomeDescription"] + " " + ln).strip()
                continue

            # 8. Multi-line continuation of sub-strand title or time allocation
            if active_section == "sub_header":
                t_match = TIME_ALLOC_RE.search(ln)
                if t_match and not current_sub["timeAllocation"]:
                    current_sub["timeAllocation"] = t_match.group(1)
                elif len(current_sub["subStrandTitle"]) < 90 and len(ln) < 60:
                    current_sub["subStrandTitle"] = (current_sub["subStrandTitle"] + " " + ln).strip()
                continue

            # 9. Continuation of experiences
            if active_section == "experiences" and len(ln) > 6 and not ln.startswith(("Link to", "Suggested", "Non-", "Exceeds")):
                if current_sub["suggestedLearningExperiences"]:
                    current_sub["suggestedLearningExperiences"][-1]["text"] += " " + ln
                else:
                    current_sub["suggestedLearningExperiences"].append({"text": ln, "page": page_num})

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
        doc["extracted"] = True
        doc["extractionStatus"] = "EXTRACTED_DRAFT"

        out_json = {
            "extractedAt": datetime.now(timezone.utc).isoformat(),
            "frameworkCode": "KICD_CBC_CBE",
            "gradeNumber": 9,
            "track": doc.get("track", "REGULAR"),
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

        csv_path = EXTRACTED_CSV_DIR / f"{slug}.csv"
        with csv_path.open("w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=CSV_HEADERS)
            writer.writeheader()
            writer.writerows(csv_rows)
        all_csv_rows.extend(csv_rows)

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
