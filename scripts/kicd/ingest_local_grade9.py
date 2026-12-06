#!/usr/bin/env python3
"""
Phase 3: Authorized Local KICD Grade 9 Document Acquisition & Tracking Workflow.

Supports:
  1. Authorized manual PDF placement in:
       - docs/curriculum/kicd/grade-9/inbox/          (drop-in folder; auto-classified)
       - docs/curriculum/kicd/grade-9/source-pdfs/<slug>/ (direct placement)
  2. Automated local file discovery & learning-area classification (Regular + SNE).
  3. %PDF- magic header verification and SHA-256 checksum calculation.
  4. Duplicate detection (identical SHA-256 skipped; new SHA-256 archived as version history).
  5. Document version tracking (publicationDate, version, previousVersions[], pageCount).
  6. Extraction & dry-run status tracking in docs/curriculum/kicd/grade-9/document-registry.json.

Usage:
  python scripts/kicd/ingest_local_grade9.py [--extract] [--dry-run] [--json]
"""

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

try:
    import pymupdf
except ImportError:
    pymupdf = None

REPO_ROOT = Path(__file__).resolve().parents[2]
GRADE9_DIR = REPO_ROOT / "docs" / "curriculum" / "kicd" / "grade-9"
INBOX_DIR = GRADE9_DIR / "inbox"
SOURCE_PDFS_DIR = GRADE9_DIR / "source-pdfs"
ARCHIVE_DIR = GRADE9_DIR / "version-archive"
REGISTRY_PATH = GRADE9_DIR / "document-registry.json"

CLASSIFICATION_PATTERNS = [
    ("MATH", [r"\bmathematics\b", r"\bmath\b"]),
    ("ENG", [r"\benglish\b"]),
    ("KIS", [r"\bkiswahili\b"]),
    ("INT_SCI", [r"\bintegrated\s+science\b"]),
    ("SOC", [r"\bsocial\s+studies\b"]),
    ("AGRI", [r"\bagriculture\b"]),
    ("PRE_TECH", [r"\bpre[\s\-]*technical\b"]),
    ("CAS", [r"\bcreative\s+arts\b"]),
    ("CRE", [r"\bchristian\s+religious\b", r"\bcre\b"]),
    ("HRE", [r"\bhindu\s+religious\b", r"\bhre\b"]),
    ("IRE", [r"\bislamic\s+religious\b", r"\bire\b"]),
    ("ARAB", [r"\barabic\b"]),
    ("FRE", [r"\bfrench\b"]),
    ("GER", [r"\bgerman\b"]),
    ("INDIG", [r"\bindigenous\s+language\b"]),
    ("MAND", [r"\bmandarin\b"]),
    ("KSL", [r"\bkenyan\s+sign\s+language\b", r"\bksl\b"]),
    ("BRAILLE", [r"\bbraille\s+skills\b"]),
]


def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def inspect_pdf(pdf_path: Path) -> dict:
    raw = pdf_path.read_bytes()
    if raw[:5] != b"%PDF-":
        return {"valid": False, "error": f"Invalid PDF header (first bytes: {raw[:12]!r})"}
    sha = hashlib.sha256(raw).hexdigest()
    page_count = None
    first_page_text = ""
    pub_date = None
    version_tag = "AUTHORIZED_LOCAL_PDF"

    if pymupdf is not None:
        doc = pymupdf.open(str(pdf_path))
        page_count = len(doc)
        if page_count > 0:
            first_page_text = doc[0].get_text("text")[:2000]
            if page_count > 1:
                first_page_text += "\n" + doc[1].get_text("text")[:1500]
        meta = doc.metadata or {}
        if meta.get("creationDate"):
            m_dt = re.search(r"D:(\d{4})(\d{2})(\d{2})", str(meta["creationDate"]))
            if m_dt:
                pub_date = f"{m_dt.group(1)}-{m_dt.group(2)}-{m_dt.group(3)}"
        doc.close()

    m_yr = re.search(r"\b(202[3-9])\b", first_page_text)
    if not pub_date and m_yr:
        pub_date = m_yr.group(1)
    if re.search(r"rationali[sz]ed", first_page_text, re.I):
        version_tag = f"RATIONALISED_{pub_date or 'OFFICIAL'}"

    return {
        "valid": True,
        "sha256": sha,
        "fileSizeBytes": len(raw),
        "pageCount": page_count,
        "firstPageText": first_page_text,
        "publicationDate": pub_date,
        "version": version_tag,
    }


def classify_pdf(pdf_path: Path, first_page_text: str):
    blob = f"{pdf_path.name} {first_page_text}".lower()
    track = "REGULAR"
    if re.search(r"\b(vi|visual\s+impairment|braille)\b", blob):
        track = "SNE_VI"
    elif re.search(r"\b(pi|physical\s+impairment)\b", blob):
        track = "SNE_PI"
    elif re.search(r"\b(hi|hearing\s+impairment|ksl|kenyan\s+sign\s+language)\b", blob):
        track = "SNE_HI"

    for code, patterns in CLASSIFICATION_PATTERNS:
        if any(re.search(p, blob, re.I) for p in patterns):
            return track, code
    return track, None


def main():
    parser = argparse.ArgumentParser(description="Ingest authorized local KICD Grade 9 PDFs.")
    parser.add_argument("--extract", action="store_true", help="Run extract_grade9_kicd.py after cataloging.")
    parser.add_argument("--dry-run", action="store_true", help="Run import_kicd_curriculum.ts --dry-run if CSV exists.")
    parser.add_argument("--json", action="store_true", help="Print JSON summary.")
    args = parser.parse_args()

    for d in [INBOX_DIR, SOURCE_PDFS_DIR, ARCHIVE_DIR]:
        d.mkdir(parents=True, exist_ok=True)

    if not REGISTRY_PATH.exists():
        print(f"Registry missing: {REGISTRY_PATH}", file=sys.stderr)
        sys.exit(1)

    registry = json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
    docs_by_key = {}
    known_hashes = {}
    for doc in registry.get("documents", []):
        track = doc.get("track", "REGULAR")
        docs_by_key[(track, doc["learningAreaCode"])] = doc
        if doc.get("sha256"):
            known_hashes[doc["sha256"]] = f"{track}:{doc['learningAreaCode']}"

    summary = {
        "scannedFiles": 0,
        "ingestedNew": [],
        "updatedVersions": [],
        "duplicatesSkipped": [],
        "invalidFiles": [],
        "unclassifiedFiles": [],
    }

    candidate_pdfs = sorted(set(list(INBOX_DIR.rglob("*.pdf")) + list(SOURCE_PDFS_DIR.rglob("*.pdf"))))
    for pdf_path in candidate_pdfs:
        summary["scannedFiles"] += 1
        info = inspect_pdf(pdf_path)
        if not info["valid"]:
            summary["invalidFiles"].append({"path": str(pdf_path), "error": info["error"]})
            continue

        sha = info["sha256"]
        track, la_code = classify_pdf(pdf_path, info["firstPageText"])
        if not la_code:
            summary["unclassifiedFiles"].append({"path": str(pdf_path), "sha256": sha})
            continue

        doc = docs_by_key.get((track, la_code))
        if doc is None:
            summary["unclassifiedFiles"].append({"path": str(pdf_path), "detected": f"{track}:{la_code}", "sha256": sha})
            continue

        # Duplicate check
        if doc.get("sha256") == sha:
            summary["duplicatesSkipped"].append({"path": str(pdf_path), "target": f"{track}:{la_code}", "sha256": sha})
            continue
        if sha in known_hashes and known_hashes[sha] != f"{track}:{la_code}":
            summary["duplicatesSkipped"].append(
                {"path": str(pdf_path), "duplicateOf": known_hashes[sha], "sha256": sha}
            )
            continue

        slug = slugify(doc["learningAreaName"])
        prefix = "" if track == "REGULAR" else f"{track.lower().replace('_', '-')}-"
        target_dir = SOURCE_PDFS_DIR / f"{prefix}{slug}"
        target_dir.mkdir(parents=True, exist_ok=True)
        target_pdf = target_dir / f"kicd-grade-9-{prefix}{slug}.pdf"

        # Version tracking: archive prior version if replacing an existing PDF
        is_update = False
        if doc.get("sha256") and doc.get("sha256") != sha:
            is_update = True
            prev = doc.setdefault("previousVersions", [])
            prev.append(
                {
                    "sha256": doc["sha256"],
                    "version": doc.get("version"),
                    "publicationDate": doc.get("publicationDate"),
                    "archivedAt": datetime.now(timezone.utc).isoformat(),
                }
            )
            if target_pdf.exists():
                arch_name = f"{target_pdf.stem}-{doc['sha256'][:10]}.pdf"
                shutil.copy2(target_pdf, ARCHIVE_DIR / arch_name)

        if pdf_path.resolve() != target_pdf.resolve():
            shutil.copy2(pdf_path, target_pdf)

        doc["localPath"] = str(target_pdf.relative_to(REPO_ROOT)).replace("\\", "/")
        doc["fileSizeBytes"] = info["fileSizeBytes"]
        doc["sha256"] = sha
        doc["pageCount"] = info["pageCount"]
        doc["publicationDate"] = info["publicationDate"]
        doc["version"] = info["version"]
        doc["downloadStatus"] = "ACQUIRED_LOCAL_AUTHORIZED"
        doc["extractionStatus"] = "DOWNLOADED_READY"
        doc["verificationStatus"] = "DRAFT"
        doc["acquiredAt"] = datetime.now(timezone.utc).isoformat()
        known_hashes[sha] = f"{track}:{la_code}"

        bucket = summary["updatedVersions"] if is_update else summary["ingestedNew"]
        bucket.append({"target": f"{track}:{la_code}", "localPath": doc["localPath"], "sha256": sha, "pages": info["pageCount"]})

    registry["lastLocalScanAt"] = datetime.now(timezone.utc).isoformat()
    REGISTRY_PATH.write_text(json.dumps(registry, indent=2), encoding="utf-8")

    if args.extract:
        subprocess.run([sys.executable, str(REPO_ROOT / "scripts" / "kicd" / "extract_grade9_kicd.py")], check=True)

    if args.dry_run:
        combined_csv = GRADE9_DIR / "extracted-csv" / "grade-9-all.csv"
        if combined_csv.exists():
            subprocess.run(
                ["npx.cmd" if os.name == "nt" else "npx", "tsx", "scripts/import_kicd_curriculum.ts", "--file", str(combined_csv), "--dry-run"],
                cwd=str(REPO_ROOT),
                check=True,
            )

    if args.json:
        print(json.dumps(summary, indent=2))
    else:
        print(
            f"Local scan complete: {summary['scannedFiles']} scanned | "
            f"+{len(summary['ingestedNew'])} new | ~{len(summary['updatedVersions'])} updated | "
            f"={len(summary['duplicatesSkipped'])} duplicates | !{len(summary['invalidFiles'])} invalid | "
            f"?{len(summary['unclassifiedFiles'])} unclassified"
        )


if __name__ == "__main__":
    main()
