#!/usr/bin/env python3
"""
End-to-End Multi-Grade KICD Local PDF Intake & Coverage Matrix Updater.

Makes `inbox/` and `source-pdfs/` folders across `docs/curriculum/kicd/grade-*/`
work end to end:
  1. Ensures `inbox/` and `source-pdfs/` directories exist for Grades 1-9.
  2. Detects newly placed files in `grade-<N>/inbox/` and `grade-<N>/source-pdfs/**`.
  3. Verifies each file is a genuine, non-corrupt PDF (`%PDF-` header + `%%EOF`
     or PyMuPDF parse) and computes its SHA-256 checksum.
  4. Matches valid PDFs deterministically to `document-registry.json` entries by
     explicit ID (`googleDriveFileId` or `<track>-<code>`) or normalised title + track.
  5. Moves matched `inbox/` files into `source-pdfs/<track>-<code>/`, updates
     `downloadStatus` from `BLOCKED_BY_OWNER` to `LOCAL_FILE_PROVIDED`, and
     syncs per-grade `coverage-matrix.md` plus `grades-1-9-coverage-summary.md`.

Usage:
  python scripts/curriculum/ingest_kicd_pdfs.py [--kicd-dir PATH] [--init-dirs] [--dry-run] [--json]
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

try:
    import pymupdf
except ImportError:
    pymupdf = None

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_KICD_DIR = REPO_ROOT / "docs" / "curriculum" / "kicd"

SUBJECT_PATTERNS: List[Tuple[str, List[str]]] = [
    ("BRAILLE", [r"\bbraille\s+skills\b", r"\bbraille\b"]),
    ("KSL", [r"\bkenyan\s+sign\s+language\b", r"\bksl\b"]),
    ("PRE_TECH", [r"\bpre[\s\-_]*technical\b"]),
    ("INT_SCI", [r"\bintegrated\s+science\b"]),
    ("ENV", [r"\benvironmental\s+activities\b", r"\benvironmental\b"]),
    ("CRE", [r"\bchristian\s+religious\b", r"(?:^|[\s\-_])cre(?:$|[\s\-_.])"]),
    ("IRE", [r"\bislamic\s+religious\b", r"(?:^|[\s\-_])ire(?:$|[\s\-_.])"]),
    ("HRE", [r"\bhindu\s+religious\b", r"(?:^|[\s\-_])hre(?:$|[\s\-_.])"]),
    ("CAS", [r"\bcreative\s+arts\b", r"\bcreative\s+activities\b", r"(?:^|[\s\-_])cas(?:$|[\s\-_.])"]),
    ("AGRI", [r"\bagriculture\b"]),
    ("SOC", [r"\bsocial\s+studies\b"]),
    ("INDIG", [r"\bindigenous\s+languages?\b", r"\bindigenous\b"]),
    ("ARAB", [r"\barabic\b"]),
    ("FRE", [r"\bfrench\b"]),
    ("GER", [r"\bgerman\b"]),
    ("MAND", [r"\bmandarin\b"]),
    ("MATH", [r"\bmathematical\s+activities\b", r"\bmathematics\b", r"\bmath\b"]),
    ("KIS", [r"\bkiswahili\b"]),
    ("ENG", [r"\benglish\b"]),
]


def clean_display_name(name: str) -> str:
    """Strips stray '>' / '<' artifacts from scraped SNE titles."""
    cleaned = re.sub(r"^[>\s]+|[<\s]+$", "", str(name or ""))
    return re.sub(r"\s+", " ", cleaned).strip()


def slugify(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


def verify_pdf_file(pdf_path: Path) -> Dict[str, Any]:
    """Verifies `%PDF-` header, trailer/structure integrity, and SHA-256."""
    try:
        raw = pdf_path.read_bytes()
    except OSError as exc:
        return {"valid": False, "error": f"Unreadable file: {exc}"}

    if len(raw) < 64 or raw[:5] != b"%PDF-":
        return {
            "valid": False,
            "error": f"Invalid PDF magic header (first bytes: {raw[:8]!r})",
        }

    if b"%%EOF" not in raw[-2048:]:
        return {
            "valid": False,
            "error": "Truncated or malformed PDF (missing %%EOF trailer)",
        }

    sha256 = hashlib.sha256(raw).hexdigest()
    page_count: Optional[int] = None
    cover_text = ""

    if pymupdf is not None:
        try:
            doc = pymupdf.open(str(pdf_path))
            page_count = len(doc)
            if page_count == 0:
                doc.close()
                return {"valid": False, "error": "PDF contains 0 pages"}
            cover_text = doc[0].get_text("text")[:2000]
            if page_count > 1:
                cover_text += "\n" + doc[1].get_text("text")[:1500]
            doc.close()
        except Exception as exc:
            return {"valid": False, "error": f"Corrupt PDF structure: {exc}"}

    return {
        "valid": True,
        "sha256": sha256,
        "fileSizeBytes": len(raw),
        "pageCount": page_count,
        "coverText": cover_text,
    }


def detect_track(hint_text: str) -> str:
    low = hint_text.lower()
    if re.search(r"(?:^|[\s\-_/])sne[\s\-_]*vi(?:$|[\s\-_/.])|\bvisual\s+impairment\b", low):
        return "SNE_VI"
    if re.search(r"(?:^|[\s\-_/])sne[\s\-_]*pi(?:$|[\s\-_/.])|\bphysical\s+impairment\b", low):
        return "SNE_PI"
    if re.search(r"(?:^|[\s\-_/])sne[\s\-_]*hi(?:$|[\s\-_/.])|\bhearing\s+impairment\b", low):
        return "SNE_HI"
    return "REGULAR"


def match_pdf_to_registry_entry(
    pdf_path: Path,
    grade_dir: Path,
    cover_text: str,
    documents: List[Dict[str, Any]],
) -> Tuple[Optional[int], str]:
    """
    Matches a validated PDF to a single registry document index by:
      1. Exact Google Drive file ID in filename/path
      2. Explicit `<track>-<learningAreaCode>` token in parent dir or filename
      3. Exact normalised `officialDocumentTitle` or `learningAreaName` + track
      4. Canonical subject keyword pattern + track
    Returns `(index, match_reason)` or `(None, failure_reason)`.
    """
    rel_parts = pdf_path.relative_to(grade_dir).as_posix()
    stem = pdf_path.stem
    search_blob = f"{rel_parts} {stem}"

    # 1. Exact Google Drive file ID match
    for idx, doc in enumerate(documents):
        drive_id = doc.get("googleDriveFileId")
        if drive_id and len(drive_id) >= 12 and drive_id in search_blob:
            return idx, f"googleDriveFileId={drive_id}"

    # 2. Explicit `<track>-<code>` slug match (e.g. regular-math, sne-vi-braille)
    norm_rel = slugify(rel_parts)
    explicit_hits: List[int] = []
    for idx, doc in enumerate(documents):
        track_slug = slugify(doc.get("track", "REGULAR"))
        code_slug = slugify(doc.get("learningAreaCode", ""))
        combo = f"{track_slug}-{code_slug}"
        if code_slug and re.search(rf"(?:^|-){re.escape(combo)}(?:$|-)", norm_rel):
            explicit_hits.append(idx)
    if len(explicit_hits) == 1:
        doc = documents[explicit_hits[0]]
        return explicit_hits[0], f"id={doc.get('track')}:{doc.get('learningAreaCode')}"

    # Determine track from path/filename/cover text
    combined_text = f"{rel_parts} {cover_text}"
    inferred_track = detect_track(combined_text)

    # 3. Exact normalised title / learningAreaName match within track
    norm_stem = re.sub(r"[^a-z0-9]+", " ", f"{stem} {cover_text}".lower()).strip()
    title_hits: List[int] = []
    for idx, doc in enumerate(documents):
        if doc.get("track", "REGULAR") != inferred_track:
            continue
        off_title = re.sub(r"[^a-z0-9]+", " ", clean_display_name(doc.get("officialDocumentTitle", "")).lower()).strip()
        la_name = re.sub(r"[^a-z0-9]+", " ", clean_display_name(doc.get("learningAreaName", "")).lower()).strip()
        if (off_title and off_title in norm_stem) or (la_name and len(la_name) >= 4 and re.search(rf"\b{re.escape(la_name)}\b", norm_stem)):
            title_hits.append(idx)
    if len(title_hits) == 1:
        doc = documents[title_hits[0]]
        return title_hits[0], f"title={clean_display_name(doc.get('officialDocumentTitle', ''))}"

    # 4. Canonical subject pattern + track
    matched_code: Optional[str] = None
    for code, patterns in SUBJECT_PATTERNS:
        if any(re.search(pat, combined_text, re.I) for pat in patterns):
            matched_code = code
            break

    if matched_code:
        code_hits = [
            idx
            for idx, doc in enumerate(documents)
            if doc.get("track", "REGULAR") == inferred_track
            and doc.get("learningAreaCode") == matched_code
        ]
        if len(code_hits) == 1:
            return code_hits[0], f"subject={inferred_track}:{matched_code}"
        if len(code_hits) > 1:
            return None, f"AMBIGUOUS_MATCH ({len(code_hits)} entries for {inferred_track}:{matched_code})"

    return None, "NO_REGISTRY_MATCH"


def ensure_grade_intake_dirs(kicd_dir: Path) -> List[str]:
    """Ensures `inbox/` and `source-pdfs/` folders exist for Grades 1-9."""
    created: List[str] = []
    for g in range(1, 10):
        g_dir = kicd_dir / f"grade-{g}"
        for sub in ("inbox", "source-pdfs"):
            target = g_dir / sub
            target.mkdir(parents=True, exist_ok=True)
            keep = target / ".gitkeep"
            if not keep.exists():
                keep.write_text("", encoding="utf-8")
                created.append(str(keep))
    return created


def render_grade_coverage_matrix(registry: Dict[str, Any]) -> str:
    grade_num = registry.get("gradeNumber")
    stage = registry.get("stage") or ("Lower Primary" if grade_num in (1, 2, 3) else "Upper Primary" if grade_num in (4, 5, 6) else "Junior School")
    index_url = registry.get("authoritativeIndexUrl", "https://kicd.ac.ke/")
    docs: List[Dict[str, Any]] = registry.get("documents", [])

    buckets = [
        (f"Regular Grade {grade_num}", [d for d in docs if d.get("track", "REGULAR") == "REGULAR"]),
        (f"SNE Grade {grade_num} — Visual Impairment (VI)", [d for d in docs if d.get("track") == "SNE_VI"]),
        (f"SNE Grade {grade_num} — Physical Impairment (PI)", [d for d in docs if d.get("track") == "SNE_PI"]),
        (f"SNE Grade {grade_num} — Hearing Impairment (HI)", [d for d in docs if d.get("track") == "SNE_HI"]),
    ]

    def count_status(items: List[Dict[str, Any]], key: str) -> int:
        if key == "discovered":
            return sum(1 for d in items if d.get("discovered", True))
        if key == "local":
            return sum(1 for d in items if d.get("downloadStatus") == "LOCAL_FILE_PROVIDED")
        if key == "accessible":
            return sum(1 for d in items if d.get("accessible"))
        if key == "extracted":
            return sum(1 for d in items if d.get("extracted"))
        if key == "verified":
            return sum(1 for d in items if d.get("verified"))
        return 0

    lines = [
        f"# Grade {grade_num} KICD Curriculum Coverage Matrix (Regular & SNE)",
        "",
        f"- **Stage**: {stage}",
        f"- **Last Updated**: {datetime.now(timezone.utc).strftime('%Y-%m-%d')}",
        f"- **Authoritative Regular Index**: `{index_url}`",
        "",
        "## Summary Counts",
        "| Track | Discovered | Accessible (Public) | Local Provided | Extracted | Verified |",
        "|---|---:|---:|---:|---:|---:|",
    ]

    for label, bucket in buckets:
        if not bucket and label.startswith("SNE"):
            continue
        lines.append(
            f"| **{label}** | {count_status(bucket, 'discovered')} | {count_status(bucket, 'accessible')} | "
            f"{count_status(bucket, 'local')} | {count_status(bucket, 'extracted')} | {count_status(bucket, 'verified')} |"
        )

    lines.append(
        f"| **TOTAL** | **{count_status(docs, 'discovered')}** | **{count_status(docs, 'accessible')}** | "
        f"**{count_status(docs, 'local')}** | **{count_status(docs, 'extracted')}** | **{count_status(docs, 'verified')}** |"
    )
    lines.append("")

    for label, bucket in buckets:
        if not bucket:
            continue
        lines.append(f"## {label} ({len(bucket)} Entries)")
        lines.append("")
        lines.append("| # | Code | Learning Area | Discovered | Accessible | Local Provided | Extracted | Verified | Status |")
        lines.append("|---:|---|---|---|---|---|---|---|---|")
        for idx, d in enumerate(bucket, 1):
            clean_name = clean_display_name(d.get("learningAreaName", ""))
            disc = "YES" if d.get("discovered", True) else "NO"
            acc = "YES" if d.get("accessible") else "NO"
            loc = "YES" if d.get("downloadStatus") == "LOCAL_FILE_PROVIDED" else "NO"
            ext = "YES" if d.get("extracted") else "NO"
            ver = "YES" if d.get("verified") else "NO"
            st = d.get("downloadStatus", "BLOCKED_BY_OWNER")
            lines.append(
                f"| {idx} | `{d.get('learningAreaCode', '')}` | {clean_name} | {disc} | {acc} | {loc} | {ext} | {ver} | `{st}` |"
            )
        lines.append("")

    return "\n".join(lines).rstrip() + "\n"


def update_master_coverage_summary(kicd_dir: Path) -> None:
    summaries: Dict[int, Dict[str, int]] = {}
    for g in (1, 2, 7, 8, 9):
        reg_path = kicd_dir / f"grade-{g}" / "document-registry.json"
        if not reg_path.exists():
            continue
        reg = json.loads(reg_path.read_text(encoding="utf-8"))
        docs = reg.get("documents", [])
        reg_disc = sum(1 for d in docs if d.get("track", "REGULAR") == "REGULAR" and d.get("discovered", True))
        sne_disc = sum(1 for d in docs if str(d.get("track", "")).startswith("SNE") and d.get("discovered", True))
        loc_prov = sum(1 for d in docs if d.get("downloadStatus") == "LOCAL_FILE_PROVIDED")
        pub_acc = sum(1 for d in docs if d.get("accessible"))
        ver_pub = sum(1 for d in docs if d.get("verified"))
        summaries[g] = {
            "reg": reg_disc,
            "sne": sne_disc,
            "tot": reg_disc + sne_disc,
            "loc": loc_prov,
            "acc": pub_acc,
            "ver": ver_pub,
        }

    if len(summaries) < 5:
        return

    lines = [
        "# Jifuno Grades 1–9 Official KICD Curriculum Coverage Summary",
        "",
        f"- **Last Updated**: {datetime.now(timezone.utc).strftime('%Y-%m-%d')}",
        "- **Authoritative Portal**: `https://kicd.ac.ke/` (Regular + SNE VI/PI/HI)",
        "- **Policy**: Zero invented curriculum; zero access-control bypasses; zero unapproved production publishing.",
        "",
        "## Grades 1–9 Master Matrix",
        "",
        "| Grade | Stage | Regular Discovered | SNE Discovered | Total KICD Discovered | Live Supabase Backfill (DRAFT) | Public Accessible | Local PDF Provided | Verified Published |",
        "|---|---|---:|---:|---:|---|---:|---:|---:|",
        f"| **Grade 1** | Lower Primary | {summaries[1]['reg']} *(1–3 combined)* | {summaries[1]['sne']} | **{summaries[1]['tot']}** | 0 rows | {summaries[1]['acc']} | {summaries[1]['loc']} | {summaries[1]['ver']} |",
        f"| **Grade 2** | Lower Primary | {summaries[2]['reg']} *(1–3 combined)* | {summaries[2]['sne']} | **{summaries[2]['tot']}** | 0 rows | {summaries[2]['acc']} | {summaries[2]['loc']} | {summaries[2]['ver']} |",
        "| **Grade 3** | Lower Primary | 9 *(1–3 combined)* | — | *(Backfilled)* | 8 LAs, 27 strands, 62 sub-strands, 124 outcomes | 0 | 0 | 0 |",
        "| **Grade 4** | Upper Primary | — | — | *(Backfilled)* | 10 LAs, 37 strands, 94 sub-strands, 268 outcomes | 0 | 0 | 0 |",
        "| **Grade 5** | Upper Primary | — | — | *(Backfilled)* | 10 LAs, 39 strands, 102 sub-strands, 186 outcomes | 0 | 0 | 0 |",
        "| **Grade 6** | Upper Primary | — | — | *(Backfilled)* | 10 LAs, 39 strands, 102 sub-strands, 0 outcomes | 0 | 0 | 0 |",
        f"| **Grade 7** | Junior School | {summaries[7]['reg']} | {summaries[7]['sne']} | **{summaries[7]['tot']}** | 0 rows | {summaries[7]['acc']} | {summaries[7]['loc']} | {summaries[7]['ver']} |",
        f"| **Grade 8** | Junior School | {summaries[8]['reg']} | {summaries[8]['sne']} | **{summaries[8]['tot']}** | 0 rows | {summaries[8]['acc']} | {summaries[8]['loc']} | {summaries[8]['ver']} |",
        f"| **Grade 9** | Junior School | {summaries[9]['reg']} *(CRE missing)* | {summaries[9]['sne']} | **{summaries[9]['tot']}** | 0 rows | {summaries[9]['acc']} | {summaries[9]['loc']} | {summaries[9]['ver']} |",
        "",
        "## Per-Grade Registries, Intake Folders & Matrices",
        "- Grade 1: `docs/curriculum/kicd/grade-1/{inbox,source-pdfs,document-registry.json,coverage-matrix.md}`",
        "- Grade 2: `docs/curriculum/kicd/grade-2/{inbox,source-pdfs,document-registry.json,coverage-matrix.md}`",
        "- Grades 3–6: `docs/curriculum/kicd/grade-{3..6}/{inbox,source-pdfs}` & `docs/curriculum/grades-3-6-validation-report.md`",
        "- Grade 7: `docs/curriculum/kicd/grade-7/{inbox,source-pdfs,document-registry.json,coverage-matrix.md}`",
        "- Grade 8: `docs/curriculum/kicd/grade-8/{inbox,source-pdfs,document-registry.json,coverage-matrix.md}`",
        "- Grade 9: `docs/curriculum/kicd/grade-9/{inbox,source-pdfs,document-registry.json,coverage-matrix.md,authorized-access-guide.md}`",
        "- KICD Request Letter: `docs/curriculum/kicd/kicd-document-request.md`",
        "",
    ]
    (kicd_dir / "grades-1-9-coverage-summary.md").write_text("\n".join(lines), encoding="utf-8")


def run_intake(
    kicd_dir: Path = DEFAULT_KICD_DIR,
    init_dirs: bool = False,
    dry_run: bool = False,
    sync_matrices: bool = True,
) -> Dict[str, Any]:
    if init_dirs:
        ensure_grade_intake_dirs(kicd_dir)

    report: Dict[str, Any] = {
        "kicdDir": str(kicd_dir),
        "dryRun": dry_run,
        "matched": [],
        "unchanged": [],
        "rejectedInvalidPdf": [],
        "unmatched": [],
        "gradesProcessed": [],
    }

    for grade_dir in sorted(kicd_dir.glob("grade-*"), key=lambda p: p.name):
        if not grade_dir.is_dir():
            continue
        reg_path = grade_dir / "document-registry.json"
        if not reg_path.exists():
            continue

        registry = json.loads(reg_path.read_text(encoding="utf-8"))
        documents: List[Dict[str, Any]] = registry.get("documents", [])
        grade_id = registry.get("gradeId", grade_dir.name)
        report["gradesProcessed"].append(grade_id)

        inbox_dir = grade_dir / "inbox"
        source_dir = grade_dir / "source-pdfs"
        candidates: List[Tuple[str, Path]] = []

        if inbox_dir.exists():
            for f in sorted(inbox_dir.iterdir()):
                if f.is_file() and f.name != ".gitkeep":
                    candidates.append(("inbox", f))
        if source_dir.exists():
            for f in sorted(source_dir.rglob("*")):
                if f.is_file() and f.name != ".gitkeep":
                    candidates.append(("source-pdfs", f))

        dirty = False
        for origin, file_path in candidates:
            ver = verify_pdf_file(file_path)
            if not ver["valid"]:
                report["rejectedInvalidPdf"].append(
                    {
                        "gradeId": grade_id,
                        "file": file_path.name,
                        "origin": origin,
                        "error": ver["error"],
                    }
                )
                continue

            idx, reason = match_pdf_to_registry_entry(
                file_path, grade_dir, ver.get("coverText", ""), documents
            )
            if idx is None:
                report["unmatched"].append(
                    {
                        "gradeId": grade_id,
                        "file": file_path.name,
                        "origin": origin,
                        "reason": reason,
                    }
                )
                continue

            doc = documents[idx]
            track_slug = slugify(doc.get("track", "REGULAR"))
            code_slug = slugify(doc.get("learningAreaCode", "unknown"))
            dest_dir = source_dir / f"{track_slug}-{code_slug}"
            dest_file = dest_dir / f"kicd-{grade_id}-{track_slug}-{code_slug}.pdf"

            if doc.get("sha256") == ver["sha256"] and doc.get("downloadStatus") == "LOCAL_FILE_PROVIDED":
                if origin == "inbox" and not dry_run and file_path.exists() and dest_file.exists():
                    file_path.unlink()
                report["unchanged"].append(
                    {
                        "gradeId": grade_id,
                        "code": doc.get("learningAreaCode"),
                        "track": doc.get("track", "REGULAR"),
                        "sha256": ver["sha256"],
                    }
                )
                continue

            if not dry_run:
                dest_dir.mkdir(parents=True, exist_ok=True)
                if origin == "inbox":
                    shutil.move(str(file_path), str(dest_file))
                elif file_path.resolve() != dest_file.resolve():
                    shutil.copy2(str(file_path), str(dest_file))

            try:
                rel_local = dest_file.resolve().relative_to(kicd_dir.parents[2].resolve()).as_posix()
            except Exception:
                rel_local = dest_file.relative_to(kicd_dir).as_posix()

            prev_status = doc.get("downloadStatus")
            if doc.get("sha256") and doc.get("sha256") != ver["sha256"]:
                prev = doc.setdefault("previousVersions", [])
                prev.append(
                    {
                        "sha256": doc.get("sha256"),
                        "localPath": doc.get("localPath"),
                        "archivedAt": datetime.now(timezone.utc).isoformat(),
                    }
                )

            doc["downloadStatus"] = "LOCAL_FILE_PROVIDED"
            doc["downloaded"] = True
            doc["downloadError"] = None
            doc["localPath"] = rel_local
            doc["sha256"] = ver["sha256"]
            doc["fileSizeBytes"] = ver["fileSizeBytes"]
            if ver["pageCount"] is not None:
                doc["pageCount"] = ver["pageCount"]
            dirty = True

            report["matched"].append(
                {
                    "gradeId": grade_id,
                    "track": doc.get("track", "REGULAR"),
                    "code": doc.get("learningAreaCode"),
                    "previousStatus": prev_status,
                    "newStatus": "LOCAL_FILE_PROVIDED",
                    "matchReason": reason,
                    "localPath": rel_local,
                    "sha256": ver["sha256"],
                }
            )

        # Recompute summary counts cleanly
        summary = registry.setdefault("summary", {})
        summary["localFilesProvided"] = sum(
            1 for d in documents if d.get("downloadStatus") == "LOCAL_FILE_PROVIDED"
        )
        summary["downloaded"] = sum(1 for d in documents if d.get("downloaded"))
        summary["blockedByOwner"] = sum(
            1 for d in documents if d.get("downloadStatus") == "BLOCKED_BY_OWNER"
        )

        if (dirty or sync_matrices) and not dry_run:
            reg_path.write_text(json.dumps(registry, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            matrix_md = render_grade_coverage_matrix(registry)
            (grade_dir / "coverage-matrix.md").write_text(matrix_md, encoding="utf-8")

    if sync_matrices and not dry_run:
        update_master_coverage_summary(kicd_dir)

    return report


def main(argv: List[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Ingest local KICD PDFs across Grades 1-9.")
    parser.add_argument("--kicd-dir", type=Path, default=DEFAULT_KICD_DIR)
    parser.add_argument("--init-dirs", action="store_true", help="Create inbox/ and source-pdfs/ across Grades 1-9")
    parser.add_argument("--dry-run", action="store_true", help="Inspect and match without mutating files")
    parser.add_argument("--json", action="store_true", help="Emit JSON output")
    args = parser.parse_args(argv)

    result = run_intake(
        kicd_dir=args.kicd_dir,
        init_dirs=args.init_dirs,
        dry_run=args.dry_run,
        sync_matrices=True,
    )

    if args.json:
        print(json.dumps(result, indent=2))
    else:
        print("=== KICD Multi-Grade Local PDF Intake ===")
        print(f"Grades scanned:   {', '.join(result['gradesProcessed'])}")
        print(f"Matched & updated:{len(result['matched'])}")
        print(f"Unchanged:        {len(result['unchanged'])}")
        print(f"Rejected non-PDF: {len(result['rejectedInvalidPdf'])}")
        print(f"Unmatched:        {len(result['unmatched'])}")

    return 0


if __name__ == "__main__":
    sys.exit(main())
