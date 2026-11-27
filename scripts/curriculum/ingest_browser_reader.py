#!/usr/bin/env python3
"""
Phase H.1.2: Browser-Based Official KICD Curriculum Reader Ingestion & Provenance Validator.

Allows Jifuno to ingest structured curriculum scope metadata extracted from official
KICD online curriculum readers (e.g., view-only Google Drive embeds on kicd.ac.ke)
when the original PDF binary cannot be downloaded.

Strict Provenance & Compliance Rules:
  - `accessMethod` MUST be "BROWSER_READER" or "PDF".
  - For "BROWSER_READER", `sha256` MUST be null (never invent a PDF checksum).
  - Every strand/sub-strand/outcome mapping MUST include explicit source page references.
  - Preserves existing `document-registry.json` provenance (e.g. googleDriveFileId, downloadStatus).
  - Keeps `commercialReuseStatus` separate from source verification ("UNCONFIRMED" unless documented).
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_KICD_DIR = REPO_ROOT / "docs" / "curriculum" / "kicd"

ALLOWED_ACCESS_METHODS = {"BROWSER_READER", "PDF"}
ALLOWED_REUSE_STATUSES = {"UNCONFIRMED", "SCOPE_REFERENCE_ONLY", "AUTHORIZED_DOCUMENTED"}


def validate_browser_reader_payload(payload: dict[str, Any]) -> list[str]:
    """Validate structured curriculum IR and provenance rules. Returns list of error strings."""
    errors: list[str] = []
    prov = payload.get("provenance")
    if not isinstance(prov, dict):
        return ["Missing required top-level 'provenance' object."]

    access_method = prov.get("accessMethod")
    if access_method not in ALLOWED_ACCESS_METHODS:
        errors.append(f"Invalid provenance.accessMethod: {access_method!r} (expected BROWSER_READER or PDF)")

    if access_method == "BROWSER_READER" and prov.get("sha256") is not None:
        errors.append("BROWSER_READER sources MUST have sha256=null (never fabricate a PDF checksum).")
    if access_method == "PDF" and not prov.get("sha256"):
        errors.append("PDF sources MUST provide a verified sha256 checksum.")

    for req_key in (
        "officialPublisher",
        "originalSourceUrl",
        "documentTitle",
        "extractionDate",
        "sourceVerificationStatus",
        "commercialReuseStatus",
    ):
        if not prov.get(req_key):
            errors.append(f"Missing required provenance.{req_key}")

    if prov.get("commercialReuseStatus") not in ALLOWED_REUSE_STATUSES:
        errors.append(f"Invalid provenance.commercialReuseStatus: {prov.get('commercialReuseStatus')!r}")

    pages_inspected = prov.get("pagesInspected")
    if not isinstance(pages_inspected, list) or len(pages_inspected) == 0:
        errors.append("provenance.pagesInspected must be a non-empty list of inspected page numbers.")

    if not payload.get("gradeId") or not payload.get("learningAreaCode") or not payload.get("learningAreaName"):
        errors.append("Missing required gradeId, learningAreaCode, or learningAreaName.")

    strands = payload.get("strands")
    if not isinstance(strands, list) or len(strands) == 0:
        errors.append("strands must be a non-empty list.")
        return errors

    for s_idx, strand in enumerate(strands):
        if not strand.get("strandTitle"):
            errors.append(f"strands[{s_idx}] missing strandTitle.")
        sub_strands = strand.get("subStrands")
        if not isinstance(sub_strands, list) or len(sub_strands) == 0:
            errors.append(f"strands[{s_idx}] must include at least one subStrand.")
            continue
        for ss_idx, ss in enumerate(sub_strands):
            if not ss.get("subStrandTitle"):
                errors.append(f"strands[{s_idx}].subStrands[{ss_idx}] missing subStrandTitle.")
            page_refs = ss.get("pageReferences")
            if not isinstance(page_refs, list) or len(page_refs) == 0:
                errors.append(f"strands[{s_idx}].subStrands[{ss_idx}] missing source pageReferences.")
            outcomes = ss.get("specificLearningOutcomes")
            if not isinstance(outcomes, list) or len(outcomes) == 0:
                errors.append(f"strands[{s_idx}].subStrands[{ss_idx}] must list specificLearningOutcomes.")

    return errors


def register_browser_reader_extraction(
    extraction_path: Path,
    kicd_dir: Path = DEFAULT_KICD_DIR,
    dry_run: bool = False,
) -> dict[str, Any]:
    """Validate extraction JSON and update the grade's document-registry.json while preserving old provenance."""
    payload = json.loads(extraction_path.read_text(encoding="utf-8"))
    errors = validate_browser_reader_payload(payload)
    if errors:
        return {"ok": False, "errors": errors}

    grade_id = str(payload["gradeId"])
    la_code = str(payload["learningAreaCode"]).upper()
    track = str(payload.get("track") or "REGULAR").upper()
    prov = payload["provenance"]

    registry_path = kicd_dir / grade_id / "document-registry.json"
    if not registry_path.exists():
        return {"ok": False, "errors": [f"Registry not found: {registry_path}"]}

    registry = json.loads(registry_path.read_text(encoding="utf-8"))
    matched = None
    for doc in registry.get("documents", []):
        if str(doc.get("learningAreaCode", "")).upper() == la_code and str(doc.get("track", "REGULAR")).upper() == track:
            matched = doc
            break

    if matched is None:
        return {"ok": False, "errors": [f"No matching registry entry for {grade_id}/{track}/{la_code}"]}

    # Preserve existing provenance (googleDriveFileId, downloadStatus, etc.) — never silently wipe it
    matched["accessMethod"] = prov["accessMethod"]
    matched["readerUrl"] = prov.get("readerUrl") or matched.get("previewUrl")
    matched["officialPublisher"] = prov["officialPublisher"]
    matched["isbn"] = prov.get("isbn")
    matched["revision"] = prov.get("revision")
    matched["publicationDate"] = prov.get("publicationDate") or matched.get("publicationDate")
    matched["extractionDate"] = prov["extractionDate"]
    matched["extractionPath"] = str(extraction_path.relative_to(REPO_ROOT)).replace("\\", "/") if extraction_path.is_relative_to(REPO_ROOT) else str(extraction_path)
    matched["pagesInspected"] = prov["pagesInspected"]
    matched["inaccessiblePages"] = prov.get("inaccessiblePages", [])
    matched["extractionCompleteness"] = prov.get("extractionCompleteness", "PARTIAL_PILOT_SCOPE")
    matched["extracted"] = True
    matched["extractionStatus"] = "BROWSER_READER_EXTRACTED"
    matched["verificationStatus"] = prov["sourceVerificationStatus"]
    matched["commercialReuseStatus"] = prov["commercialReuseStatus"]
    matched["copyrightNotice"] = prov.get("copyrightNotice")
    if prov["accessMethod"] == "BROWSER_READER":
        matched["sha256"] = None

    # Update summary counts without inflating localFilesProvided/downloaded
    summary = registry.setdefault("summary", {})
    summary["extracted"] = sum(1 for d in registry.get("documents", []) if d.get("extracted"))
    summary["browserReaderExtracted"] = sum(
        1 for d in registry.get("documents", []) if d.get("extractionStatus") == "BROWSER_READER_EXTRACTED"
    )
    registry["lastBrowserReaderUpdate"] = datetime.now(timezone.utc).isoformat()

    if not dry_run:
        registry_path.write_text(json.dumps(registry, indent=2) + "\n", encoding="utf-8")

    return {
        "ok": True,
        "gradeId": grade_id,
        "learningAreaCode": la_code,
        "track": track,
        "accessMethod": prov["accessMethod"],
        "commercialReuseStatus": prov["commercialReuseStatus"],
        "registryPath": str(registry_path),
        "dryRun": dry_run,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Validate & register browser-reader KICD curriculum extraction.")
    parser.add_argument("--input", type=Path, required=True, help="Path to structured browser-reader JSON.")
    parser.add_argument("--kicd-dir", type=Path, default=DEFAULT_KICD_DIR)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args(argv)

    res = register_browser_reader_extraction(args.input, args.kicd_dir, dry_run=args.dry_run)
    print(json.dumps(res, indent=2))
    return 0 if res.get("ok") else 1


if __name__ == "__main__":
    sys.exit(main())
