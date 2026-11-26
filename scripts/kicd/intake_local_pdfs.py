#!/usr/bin/env python3
"""
Multi-Grade KICD Local PDF Intake & Coverage Matrix Updater (Task B.1 & B.3).

Supports Grades 1, 2, 7, 8, and 9 end-to-end:
  1. Ensures docs/curriculum/kicd/grade-{1,2,7,8,9}/{inbox,source-pdfs}/ exist.
  2. Scans inbox/ and source-pdfs/ for newly placed .pdf files.
  3. Validates %PDF- magic header and computes SHA-256 checksum (+ page count if PyMuPDF available).
  4. Matches each valid PDF to its document-registry.json entry by Google Drive ID,
     learningAreaCode, or learningAreaName/title tokens (Regular + SNE VI/PI/HI).
  5. Detects duplicates by SHA-256 and archives superseded versions in version-archive/.
  6. Transitions matched entries from BLOCKED_BY_OWNER (or FAILED_HTTP_404 / MISSING)
     to LOCAL_FILE_PROVIDED.
  7. Regenerates per-grade coverage-matrix.md and master grades-1-9-coverage-summary.md.

Usage:
  python scripts/kicd/intake_local_pdfs.py [--grades 1,2,7,8,9] [--kicd-dir <path>] [--json]
"""

import argparse
import hashlib
import json
import re
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

try:
    import pymupdf
except ImportError:
    pymupdf = None

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_KICD_DIR = REPO_ROOT / "docs" / "curriculum" / "kicd"
DEFAULT_GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9]

STAGE_BY_GRADE = {
    1: "Lower Primary",
    2: "Lower Primary",
    3: "Lower Primary",
    4: "Upper Primary",
    5: "Upper Primary",
    6: "Upper Primary",
    7: "Junior School",
    8: "Junior School",
    9: "Junior School",
}

SYNONYMS = {
    "MATH": ["mathematics", "mathematical activities", "math"],
    "ENG": ["english", "english language", "english activities"],
    "KIS": ["kiswahili", "kiswahili language"],
    "ENV": ["environmental activities", "environmental"],
    "INT_SCI": ["integrated science"],
    "SOC": ["social studies"],
    "AGRI": ["agriculture", "agriculture and nutrition"],
    "PRE_TECH": ["pre-technical", "pre technical", "pre_tech", "pretechnical"],
    "CAS": ["creative arts", "creative activities", "creative arts and sports"],
    "CRE": ["christian religious education", "cre"],
    "HRE": ["hindu religious education", "hre"],
    "IRE": ["islamic religious education", "ire"],
    "ARAB": ["arabic"],
    "FRE": ["french"],
    "GER": ["german"],
    "INDIG": ["indigenous language", "indigenous languages"],
    "MAND": ["mandarin"],
    "KSL": ["kenyan sign language", "ksl"],
    "BRAILLE": ["braille", "braille skills"],
}


def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def verify_pdf_file(pdf_path: Path) -> dict:
    """Validate %PDF- magic header, compute SHA-256, and optionally read cover text/page count."""
    raw = pdf_path.read_bytes()
    if len(raw) < 8 or raw[:5] != b"%PDF-":
        return {"valid": False, "error": f"Invalid PDF magic header ({raw[:10]!r})"}
    sha = hashlib.sha256(raw).hexdigest()
    page_count = None
    cover_text = ""
    if pymupdf is not None:
        try:
            doc = pymupdf.open(str(pdf_path))
            page_count = len(doc)
            if page_count > 0:
                cover_text = doc[0].get_text("text")[:1500]
            doc.close()
        except Exception as exc:
            return {"valid": False, "error": f"Corrupt PDF structure: {exc}"}
    return {
        "valid": True,
        "sha256": sha,
        "fileSizeBytes": len(raw),
        "pageCount": page_count,
        "coverText": cover_text,
    }


def detect_track(blob: str) -> str:
    low = blob.lower()
    if re.search(r"(^|[\s_\-/])(sne[\s_\-]?vi|vi|visual[\s_\-]?impairment|braille)([\s_\-/\.]|$)", low):
        return "SNE_VI"
    if re.search(r"(^|[\s_\-/])(sne[\s_\-]?pi|pi|physical[\s_\-]?impairment)([\s_\-/\.]|$)", low):
        return "SNE_PI"
    if re.search(r"(^|[\s_\-/])(sne[\s_\-]?hi|hi|hearing[\s_\-]?impairment|ksl|kenyan[\s_\-]?sign)([\s_\-/\.]|$)", low):
        return "SNE_HI"
    return "REGULAR"


def match_document_entry(documents: list[dict], pdf_path: Path, cover_text: str) -> dict | None:
    """Match a local PDF to a registry entry by Google Drive ID, exact title, or code/synonyms."""
    fname = pdf_path.stem
    blob = f"{fname} {cover_text}".lower()

    # 1. Exact Google Drive File ID match in filename
    for doc in documents:
        fid = doc.get("googleDriveFileId")
        if fid and fid in pdf_path.name:
            return doc

    # 2. Match track + learning area name / code / synonyms
    track = detect_track(f"{pdf_path.parent.name} {fname} {cover_text}")
    candidates = [d for d in documents if d.get("track", "REGULAR") == track]
    if not candidates:
        candidates = documents

    # Prefer longest exact learningAreaName match first
    for doc in sorted(candidates, key=lambda d: len(d.get("learningAreaName", "")), reverse=True):
        la_name = doc.get("learningAreaName", "").lower().strip()
        if la_name and (la_name in blob or slugify(la_name) in slugify(fname)):
            return doc

    # Fallback: learningAreaCode / synonyms
    for doc in candidates:
        code = doc.get("learningAreaCode", "")
        if code and re.search(rf"(^|[^a-z0-9]){re.escape(code.lower())}([^a-z0-9]|$)", blob):
            return doc
        for syn in SYNONYMS.get(code, []):
            if re.search(rf"(^|[^a-z0-9]){re.escape(syn)}([^a-z0-9]|$)", blob):
                return doc

    return None


def regenerate_grade_coverage_matrix(grade_dir: Path, registry: dict):
    grade_num = registry["gradeNumber"]
    stage_name = registry.get("stage") or STAGE_BY_GRADE.get(grade_num, f"Grade {grade_num}")
    docs = registry.get("documents", [])

    def bucket_stats(items):
        return {
            "total": len(items),
            "discovered": sum(1 for d in items if d.get("discovered", True)),
            "local_provided": sum(1 for d in items if d.get("downloadStatus") == "LOCAL_FILE_PROVIDED"),
            "extracted": sum(1 for d in items if d.get("extracted")),
            "verified": sum(1 for d in items if d.get("verified")),
        }

    reg_docs = [d for d in docs if d.get("track", "REGULAR") == "REGULAR"]
    sne_vi = [d for d in docs if d.get("track") == "SNE_VI"]
    sne_pi = [d for d in docs if d.get("track") == "SNE_PI"]
    sne_hi = [d for d in docs if d.get("track") == "SNE_HI"]
    all_st = bucket_stats(docs)

    lines = [
        f"# Grade {grade_num} KICD Curriculum Coverage Matrix (Regular & SNE)",
        "",
        f"- **Stage**: {stage_name}",
        f"- **Last Updated**: {datetime.now(timezone.utc).strftime('%Y-%m-%d')}",
        f"- **Authoritative Regular Index**: `{registry.get('authoritativeIndexUrl', '')}`",
        "",
        "## Summary Counts",
        "| Track | Expected | Discovered | Local File Provided | Extracted | Verified |",
        "|---|---:|---:|---:|---:|---:|",
    ]
    for label, grp in [
        (f"**Regular Grade {grade_num}**", reg_docs),
        ("**SNE — Visual Impairment (VI)**", sne_vi),
        ("**SNE — Physical Impairment (PI)**", sne_pi),
        ("**SNE — Hearing Impairment (HI)**", sne_hi),
    ]:
        st = bucket_stats(grp)
        lines.append(
            f"| {label} | {st['total']} | {st['discovered']} | {st['local_provided']} | {st['extracted']} | {st['verified']} |"
        )
    lines.append(
        f"| **TOTAL** | **{all_st['total']}** | **{all_st['discovered']}** | **{all_st['local_provided']}** | **{all_st['extracted']}** | **{all_st['verified']}** |"
    )
    lines.append("")

    for title, grp in [
        (f"Regular Grade {grade_num}", reg_docs),
        (f"SNE Grade {grade_num} — Visual Impairment (VI)", sne_vi),
        (f"SNE Grade {grade_num} — Physical Impairment (PI)", sne_pi),
        (f"SNE Grade {grade_num} — Hearing Impairment (HI)", sne_hi),
    ]:
        lines.append(f"## {title} ({len(grp)} entries)")
        lines.append("")
        lines.append("| # | Code | Learning Area | Discovered | Local File Provided | Extracted | Verified | Status |")
        lines.append("|---:|---|---|---|---|---|---|---|")
        for i, d in enumerate(grp, 1):
            disc = "YES" if d.get("discovered", True) else "**NO**"
            loc = "YES" if d.get("downloadStatus") == "LOCAL_FILE_PROVIDED" else "NO"
            ext = "YES" if d.get("extracted") else "NO"
            ver = "YES" if d.get("verified") else "NO"
            lines.append(
                f"| {i} | `{d['learningAreaCode']}` | {d['learningAreaName']} | {disc} | {loc} | {ext} | {ver} | `{d.get('downloadStatus', 'BLOCKED_BY_OWNER')}` |"
            )
        lines.append("")

    (grade_dir / "coverage-matrix.md").write_text("\n".join(lines), encoding="utf-8")


def regenerate_master_summary(kicd_dir: Path, grades: list[int]):
    rows = []
    for gnum in [1, 2, 3, 4, 5, 6, 7, 8, 9]:
        reg_path = kicd_dir / f"grade-{gnum}" / "document-registry.json"
        if gnum in (3, 4, 5, 6) and not reg_path.exists():
            backfill_notes = {
                3: ("Lower Primary", "8 LAs, 27 strands, 62 sub-strands, 124 outcomes"),
                4: ("Upper Primary", "10 LAs, 37 strands, 94 sub-strands, 268 outcomes"),
                5: ("Upper Primary", "10 LAs, 39 strands, 102 sub-strands, 186 outcomes"),
                6: ("Upper Primary", "10 LAs, 39 strands, 102 sub-strands, 0 outcomes"),
            }
            st, bf = backfill_notes[gnum]
            rows.append(f"| **Grade {gnum}** | {st} | — | — | *(Backfilled)* | {bf} | 0 | 0 |")
            continue
        if not reg_path.exists():
            continue
        reg = json.loads(reg_path.read_text(encoding="utf-8"))
        docs = reg.get("documents", [])
        reg_cnt = sum(1 for d in docs if d.get("track", "REGULAR") == "REGULAR" and d.get("discovered", True))
        sne_cnt = sum(1 for d in docs if d.get("track", "REGULAR") != "REGULAR" and d.get("discovered", True))
        tot_disc = reg_cnt + sne_cnt
        local_cnt = sum(1 for d in docs if d.get("downloadStatus") == "LOCAL_FILE_PROVIDED")
        ver_cnt = sum(1 for d in docs if d.get("verified"))
        stage = reg.get("stage") or STAGE_BY_GRADE.get(gnum, "")
        note = " *(CRE missing)*" if gnum == 9 else (" *(1–3 combined)*" if gnum in (1, 2) else "")
        rows.append(
            f"| **Grade {gnum}** | {stage} | {reg_cnt}{note} | {sne_cnt} | **{tot_disc}** | 0 rows | **{local_cnt}** | {ver_cnt} |"
        )

    master = [
        "# Jifuno Grades 1–9 Official KICD Curriculum Coverage Summary",
        "",
        f"- **Last Updated**: {datetime.now(timezone.utc).strftime('%Y-%m-%d')}",
        "- **Authoritative Portal**: `https://kicd.ac.ke/` (Regular + SNE VI/PI/HI)",
        "- **Intake Workflow**: Drop authorized PDFs into `docs/curriculum/kicd/grade-<n>/inbox/` and run `python scripts/kicd/intake_local_pdfs.py`.",
        "",
        "## Grades 1–9 Master Matrix",
        "",
        "| Grade | Stage | Regular Discovered | SNE Discovered | Total KICD Discovered | Live Supabase Backfill (DRAFT) | Local File Provided | Verified Published |",
        "|---|---|---:|---:|---:|---|---:|---:|",
        *rows,
        "",
        "## Per-Grade Registries, Matrices & Intake Folders",
    ]
    for gnum in grades:
        master.append(
            f"- **Grade {gnum}**: `docs/curriculum/kicd/grade-{gnum}/document-registry.json`, `coverage-matrix.md`, `inbox/`, `source-pdfs/`"
        )
    master.append("- **KICD Document Request Letter**: `docs/curriculum/kicd/kicd-document-request.md`")
    (kicd_dir / "grades-1-9-coverage-summary.md").write_text("\n".join(master), encoding="utf-8")


def process_grade(kicd_dir: Path, grade_num: int, create_gitkeep: bool = False) -> dict:
    grade_dir = kicd_dir / f"grade-{grade_num}"
    reg_path = grade_dir / "document-registry.json"
    inbox_dir = grade_dir / "inbox"
    source_dir = grade_dir / "source-pdfs"
    archive_dir = grade_dir / "version-archive"

    inbox_dir.mkdir(parents=True, exist_ok=True)
    source_dir.mkdir(parents=True, exist_ok=True)
    if create_gitkeep:
        for d in (inbox_dir, source_dir):
            gk = d / ".gitkeep"
            if not gk.exists() and not any(d.iterdir()):
                gk.write_text("", encoding="utf-8")

    result = {
        "grade": grade_num,
        "scanned": 0,
        "matched": [],
        "duplicates": [],
        "invalid": [],
        "unmatched": [],
    }
    if not reg_path.exists():
        return result

    registry = json.loads(reg_path.read_text(encoding="utf-8"))
    docs = registry.get("documents", [])
    known_hashes = {d["sha256"]: f"{d.get('track','REGULAR')}:{d['learningAreaCode']}" for d in docs if d.get("sha256")}

    pdfs = sorted(set(list(inbox_dir.rglob("*.pdf")) + list(source_dir.rglob("*.pdf"))))
    for pdf_path in pdfs:
        result["scanned"] += 1
        info = verify_pdf_file(pdf_path)
        if not info["valid"]:
            result["invalid"].append({"file": str(pdf_path), "error": info["error"]})
            continue

        doc = match_document_entry(docs, pdf_path, info["coverText"])
        if doc is None:
            result["unmatched"].append({"file": str(pdf_path), "sha256": info["sha256"]})
            continue

        sha = info["sha256"]
        key = f"{doc.get('track', 'REGULAR')}:{doc['learningAreaCode']}"
        if doc.get("sha256") == sha and doc.get("downloadStatus") == "LOCAL_FILE_PROVIDED":
            result["duplicates"].append({"file": str(pdf_path), "entry": key, "sha256": sha})
            continue

        track = doc.get("track", "REGULAR")
        slug = slugify(doc["learningAreaName"])
        prefix = "" if track == "REGULAR" else f"{track.lower().replace('_', '-')}-"
        target_dir = source_dir / f"{prefix}{slug}"
        target_dir.mkdir(parents=True, exist_ok=True)
        target_pdf = target_dir / f"kicd-grade-{grade_num}-{prefix}{slug}.pdf"

        if doc.get("sha256") and doc["sha256"] != sha and target_pdf.exists():
            archive_dir.mkdir(parents=True, exist_ok=True)
            shutil.copy2(target_pdf, archive_dir / f"{target_pdf.stem}-{doc['sha256'][:10]}.pdf")
            doc.setdefault("previousVersions", []).append(
                {"sha256": doc["sha256"], "archivedAt": datetime.now(timezone.utc).isoformat()}
            )

        if pdf_path.resolve() != target_pdf.resolve():
            shutil.copy2(pdf_path, target_pdf)

        try:
            rel_path = str(target_pdf.relative_to(REPO_ROOT)).replace("\\", "/")
        except ValueError:
            rel_path = str(target_pdf).replace("\\", "/")

        doc["localPath"] = rel_path
        doc["fileSizeBytes"] = info["fileSizeBytes"]
        doc["sha256"] = sha
        doc["pageCount"] = info["pageCount"]
        doc["accessible"] = True
        doc["downloaded"] = True
        doc["downloadStatus"] = "LOCAL_FILE_PROVIDED"
        doc["downloadError"] = None
        doc["extractionStatus"] = "READY_FOR_EXTRACTION"
        doc["acquiredAt"] = datetime.now(timezone.utc).isoformat()
        known_hashes[sha] = key
        result["matched"].append({"file": str(pdf_path), "entry": key, "target": rel_path, "sha256": sha})

    # Recompute summary counts
    registry["lastLocalIntakeAt"] = datetime.now(timezone.utc).isoformat()
    reg_sum = registry.setdefault("summary", {})
    reg_sum["localFileProvided"] = sum(1 for d in docs if d.get("downloadStatus") == "LOCAL_FILE_PROVIDED")
    reg_sum["downloaded"] = sum(1 for d in docs if d.get("downloaded"))
    reg_path.write_text(json.dumps(registry, indent=2), encoding="utf-8")
    regenerate_grade_coverage_matrix(grade_dir, registry)
    return result


def main():
    parser = argparse.ArgumentParser(description="Multi-grade KICD local PDF intake and matrix updater.")
    parser.add_argument("--grades", default="1,2,7,8,9", help="Comma-separated grade numbers (default: 1,2,7,8,9)")
    parser.add_argument("--kicd-dir", type=Path, default=DEFAULT_KICD_DIR, help="Base KICD docs directory")
    parser.add_argument("--init-gitkeep", action="store_true", help="Create .gitkeep in empty inbox/ and source-pdfs/ folders")
    parser.add_argument("--json", action="store_true", help="Output JSON report")
    args = parser.parse_args()

    grades = [int(g.strip()) for g in args.grades.split(",") if g.strip()]
    results = [process_grade(args.kicd_dir, g, create_gitkeep=args.init_gitkeep) for g in grades]
    regenerate_master_summary(args.kicd_dir, grades)

    if args.json:
        print(json.dumps(results, indent=2))
    else:
        for r in results:
            print(
                f"Grade {r['grade']}: scanned={r['scanned']} matched={len(r['matched'])} "
                f"duplicates={len(r['duplicates'])} invalid={len(r['invalid'])} unmatched={len(r['unmatched'])}"
            )


if __name__ == "__main__":
    main()
