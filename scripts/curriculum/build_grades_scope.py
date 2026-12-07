#!/usr/bin/env python3
"""
Phase 0 Curriculum Scope Builder for Grades 1, 2, 7, 8, and 9.

Rules enforced:
- Never invents curriculum strands, sub-strands, or learning outcomes.
- Reads official KICD document registries in docs/curriculum/kicd/grade-N/document-registry.json
  and checks for local PDFs in docs/curriculum/kicd/grade-N/source-pdfs/.
- Where no KICD PDF is available, includes only explicitly verified open-source OER scope
  (e.g. docs/content/generated/grade-7/mathematics/scope.json) marked OER_SCOPE_ONLY and
  verification_status = UNVERIFIED.
- Outputs:
    - docs/curriculum/scope/grade-{1,2,7,8,9}-scope.json
    - docs/curriculum/scope/needs-kicd-pdf-report.md
    - docs/curriculum/scope/proposed_20261207000001_grades_1_2_7_8_9_scope.sql (PROPOSAL ONLY, NOT APPLIED)
"""

from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
KICD_DIR = ROOT / "docs" / "curriculum" / "kicd"
SCOPE_OUT_DIR = ROOT / "docs" / "curriculum" / "scope"
G7_MATH_OER_SCOPE = ROOT / "docs" / "content" / "generated" / "grade-7" / "mathematics" / "scope.json"

TARGET_GRADES = [1, 2, 7, 8, 9]

# Stable slug + UI icon mapping matching production public.learning_areas conventions
LEARNING_AREA_META: dict[str, dict[str, Any]] = {
    "MATH": {"slug": "math", "icon_key": "calculator", "name_sw": "Hisabati", "is_optional": False, "religious_stream": None},
    "ENG": {"slug": "english", "icon_key": "book-open", "name_sw": "Kiingereza", "is_optional": False, "religious_stream": None},
    "KIS": {"slug": "kiswahili", "icon_key": "book-open", "name_sw": "Kiswahili", "is_optional": False, "religious_stream": None},
    "ENV": {"slug": "env", "icon_key": "globe", "name_sw": "Mazingira", "is_optional": False, "religious_stream": None},
    "CAS": {"slug": "creative", "icon_key": "palette", "name_sw": "Sanaa na Michezo", "is_optional": False, "religious_stream": None},
    "CRE": {"slug": "cre", "icon_key": "church", "name_sw": "Elimu ya Dini ya Kikristo", "is_optional": False, "religious_stream": "CRE"},
    "IRE": {"slug": "ire", "icon_key": "scroll", "name_sw": "Elimu ya Dini ya Kiislamu", "is_optional": False, "religious_stream": "IRE"},
    "HRE": {"slug": "hre", "icon_key": "sparkles", "name_sw": "Elimu ya Dini ya Kihindu", "is_optional": False, "religious_stream": "HRE"},
    "INDIG": {"slug": "indig", "icon_key": "languages", "name_sw": "Lugha za Asili", "is_optional": True, "religious_stream": None},
    "INT_SCI": {"slug": "int-sci", "icon_key": "microscope", "name_sw": "Sayansi Jumuishi", "is_optional": False, "religious_stream": None},
    "SOC": {"slug": "social", "icon_key": "compass", "name_sw": "Masomo ya Kijamii", "is_optional": False, "religious_stream": None},
    "AGRI": {"slug": "agri", "icon_key": "sprout", "name_sw": "Kilimo", "is_optional": False, "religious_stream": None},
    "PRE_TECH": {"slug": "pre-tech", "icon_key": "wrench", "name_sw": "Masomo ya Kiufundi", "is_optional": False, "religious_stream": None},
    "ARAB": {"slug": "arabic", "icon_key": "languages", "name_sw": "Kiarabu", "is_optional": True, "religious_stream": None},
    "FRE": {"slug": "french", "icon_key": "languages", "name_sw": "Kifaransa", "is_optional": True, "religious_stream": None},
    "GER": {"slug": "german", "icon_key": "languages", "name_sw": "Kijerumani", "is_optional": True, "religious_stream": None},
    "MAND": {"slug": "mandarin", "icon_key": "languages", "name_sw": "Kimandarini", "is_optional": True, "religious_stream": None},
}


def sql_str(value: str | None) -> str:
    if value is None:
        return "NULL"
    return "'" + value.replace("'", "''") + "'"


def slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s or "item"


def load_g7_math_oer_strands() -> list[dict[str, Any]]:
    if not G7_MATH_OER_SCOPE.exists():
        return []
    raw = json.loads(G7_MATH_OER_SCOPE.read_text(encoding="utf-8"))
    topics = raw.get("topics", [])
    if not topics:
        return []

    strand_id = "strand-math-g7-numbers"
    strand_source_ref = (
        "OER_SCOPE_ONLY | docs/content/generated/grade-7/mathematics/scope.json "
        "(Siyavula Grade 7 Math CC-BY-3.0, Wikibooks Pre-Algebra CC-BY-SA-4.0) — PENDING_KICD_PDF"
    )
    sub_strands: list[dict[str, Any]] = []
    for idx, topic in enumerate(topics, start=1):
        sub_id = f"substrand-math-g7-numbers-{idx:02d}"
        urls = " | ".join(topic.get("source_urls", []))
        src_ids = ", ".join(topic.get("source_ids", []))
        sub_ref = f"OER_SCOPE_ONLY | {src_ids} ({urls}) — PENDING_KICD_PDF"
        outcomes: list[dict[str, Any]] = []
        for s_idx, skill in enumerate(topic.get("sub_skills", []), start=1):
            outcomes.append(
                {
                    "id": f"lo-math-g7-numbers-{idx:02d}-{s_idx:02d}",
                    "sub_strand_id": sub_id,
                    "code": f"MATH-G7-NUM-{idx:02d}-LO{s_idx:02d}",
                    "kicd_code": None,
                    "description": f"Demonstrate mastery of: {skill}",
                    "display_order": s_idx,
                    "scope_origin": "OER_SCOPE_ONLY",
                    "verification_status": "UNVERIFIED",
                    "content_status": "DRAFT",
                    "source_reference": sub_ref,
                }
            )
        sub_strands.append(
            {
                "id": sub_id,
                "strand_id": strand_id,
                "code": f"MATH-G7-NUM-{idx:02d}",
                "kicd_code": None,
                "title": topic["title"],
                "description": f"OER topic scope ({topic.get('scope_status', 'UNVERIFIED')}); pending official KICD Grade 7 Mathematics PDF.",
                "display_order": idx,
                "scope_origin": "OER_SCOPE_ONLY",
                "verification_status": "UNVERIFIED",
                "content_status": "DRAFT",
                "source_reference": sub_ref,
                "learning_outcomes": outcomes,
            }
        )

    return [
        {
            "id": strand_id,
            "grade_learning_area_id": "gla-la-math-g7",
            "grade_id": "grade-7",
            "learning_area_id": "la-math-g7",
            "code": "MATH-G7-STR-01",
            "kicd_code": None,
            "title": "Numbers",
            "display_order": 1,
            "scope_origin": "OER_SCOPE_ONLY",
            "verification_status": "UNVERIFIED",
            "content_status": "DRAFT",
            "source_reference": strand_source_ref,
            "sub_strands": sub_strands,
        }
    ]


def build_grade_scope(grade_num: int) -> dict[str, Any]:
    grade_id = f"grade-{grade_num}"
    grade_dir = KICD_DIR / grade_id
    registry_path = grade_dir / "document-registry.json"
    registry = json.loads(registry_path.read_text(encoding="utf-8"))

    local_pdfs = sorted(
        [p.name for p in (grade_dir / "source-pdfs").glob("*.pdf")]
        + [p.name for p in (grade_dir / "inbox").glob("*.pdf")]
    )

    docs = registry.get("documents", [])
    regular_docs = [d for d in docs if d.get("track", "REGULAR") == "REGULAR"]
    sne_docs = [d for d in docs if d.get("track", "REGULAR") != "REGULAR"]

    blocked_docs = [d for d in docs if d.get("downloadStatus") == "BLOCKED_BY_OWNER"]
    failed_docs = [d for d in docs if d.get("downloadStatus") not in ("BLOCKED_BY_OWNER", "DOWNLOADED", "LOCAL_FILE_PROVIDED")]
    missing_from_portal = registry.get("summary", {}).get("missingFromGrade9ComparedToG7G8", [])

    learning_areas: list[dict[str, Any]] = []
    seen_codes: set[str] = set()
    total_strands = 0
    total_sub_strands = 0
    total_outcomes = 0

    for idx, doc in enumerate(regular_docs, start=1):
        code = doc["learningAreaCode"]
        if code in seen_codes:
            continue
        seen_codes.add(code)
        meta = LEARNING_AREA_META.get(
            code,
            {"slug": slugify(code), "icon_key": "book-open", "name_sw": None, "is_optional": False, "religious_stream": None},
        )
        slug = meta["slug"]
        la_id = f"la-{slug}-g{grade_num}"
        gla_id = f"gla-{la_id}"
        la_code = f"LA-{slug.upper().replace('-', '_')}-G{grade_num}"

        strands: list[dict[str, Any]] = []
        scope_origin = "PENDING_KICD_PDF"
        if grade_num == 7 and code == "MATH":
            strands = load_g7_math_oer_strands()
            if strands:
                scope_origin = "OER_SCOPE_ONLY"

        total_strands += len(strands)
        for st in strands:
            total_sub_strands += len(st["sub_strands"])
            for ss in st["sub_strands"]:
                total_outcomes += len(ss["learning_outcomes"])

        source_ref = (
            f"OER_SCOPE_ONLY | KICD portal listing ({doc.get('sourcePageUrl')}, "
            f"gdrive={doc.get('googleDriveFileId')}, status={doc.get('downloadStatus')})"
        )

        learning_areas.append(
            {
                "id": la_id,
                "grade_learning_area_id": gla_id,
                "framework_id": "fw-kicd-cbc",
                "grade_id": grade_id,
                "code": la_code,
                "kicd_code": code,
                "name": doc["learningAreaName"],
                "name_sw": meta["name_sw"],
                "icon_key": meta["icon_key"],
                "is_optional": meta["is_optional"],
                "religious_stream": meta["religious_stream"],
                "display_order": idx,
                "scope_origin": scope_origin,
                "verification_status": "UNVERIFIED",
                "source_reference": source_ref,
                "kicd_document": {
                    "official_title": doc.get("officialDocumentTitle"),
                    "source_page_url": doc.get("sourcePageUrl"),
                    "preview_url": doc.get("previewUrl"),
                    "google_drive_file_id": doc.get("googleDriveFileId"),
                    "download_status": doc.get("downloadStatus"),
                    "local_path": doc.get("localPath"),
                },
                "strands": strands,
            }
        )

    # For Grade 9, also record CRE which is missing from the KICD portal
    if grade_num == 9 and "CRE" not in seen_codes:
        meta = LEARNING_AREA_META["CRE"]
        la_id = "la-cre-g9"
        learning_areas.append(
            {
                "id": la_id,
                "grade_learning_area_id": f"gla-{la_id}",
                "framework_id": "fw-kicd-cbc",
                "grade_id": grade_id,
                "code": "LA-CRE-G9",
                "kicd_code": "CRE",
                "name": "Christian Religious Education",
                "name_sw": meta["name_sw"],
                "icon_key": meta["icon_key"],
                "is_optional": False,
                "religious_stream": "CRE",
                "display_order": len(learning_areas) + 1,
                "scope_origin": "MISSING_FROM_KICD_G9_PORTAL",
                "verification_status": "UNVERIFIED",
                "source_reference": "OER_SCOPE_ONLY | MISSING_FROM_KICD_G9_PORTAL (requires official KICD Grade 9 CRE PDF)",
                "kicd_document": {
                    "official_title": "Grade 9 Christian Religious Education",
                    "source_page_url": registry.get("authoritativeIndexUrl"),
                    "preview_url": None,
                    "google_drive_file_id": None,
                    "download_status": "MISSING_FROM_KICD_G9_PORTAL",
                    "local_path": None,
                },
                "strands": [],
            }
        )

    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "grade_number": grade_num,
        "grade_id": grade_id,
        "stage": registry.get("stage") or ("Lower Primary" if grade_num <= 3 else "Junior School"),
        "kicd_backed_ready_for_phase_1": False,
        "phase_1_blocker": (
            f"0 local KICD PDFs in docs/curriculum/kicd/{grade_id}/source-pdfs/. "
            "All discovered KICD portal links are view-only Google Drive embeds (BLOCKED_BY_OWNER)."
        ),
        "documents_summary": {
            "total_discovered": len(docs),
            "regular_discovered": len(regular_docs),
            "sne_discovered": len(sne_docs),
            "local_pdfs_found": len(local_pdfs),
            "blocked_by_owner": len(blocked_docs),
            "failed_or_other": len(failed_docs),
            "missing_from_portal": missing_from_portal,
        },
        "rows_summary": {
            "learning_areas": len(learning_areas),
            "grade_learning_areas": len(learning_areas),
            "strands": total_strands,
            "sub_strands": total_sub_strands,
            "learning_outcomes": total_outcomes,
        },
        "learning_areas": learning_areas,
    }


def build_migration_proposal(scopes: list[dict[str, Any]]) -> str:
    lines: list[str] = [
        "-- =============================================================================",
        "-- MIGRATION PROPOSAL (DO NOT APPLY WITHOUT EXPLICIT APPROVAL)",
        "-- Target: jifuno-staging (hmbpethyexejjvvizqpo) FIRST after user approval.",
        "-- Purpose: Phase 0 curriculum scope seed for Grades 1, 2, 7, 8, and 9.",
        "--",
        "-- STRICT COMPLIANCE NOTES:",
        "--   1. Zero invented KICD curriculum. Learning areas reflect official KICD portal",
        "--      listings; Grade 7 Mathematics strands/sub-strands/outcomes come ONLY from",
        "--      open OER scope (Siyavula CC-BY-3.0 / Wikibooks CC-BY-SA-4.0).",
        "--   2. Every inserted row is marked verification_status = 'UNVERIFIED' and",
        "--      content_status = 'DRAFT' (for strands/sub_strands/learning_outcomes),",
        "--      with source_reference explicitly tagged OER_SCOPE_ONLY.",
        "--   3. Idempotent (ON CONFLICT (id) DO NOTHING); touches zero Grade 3-6 rows.",
        "-- =============================================================================",
        "",
        "BEGIN;",
        "",
    ]

    for scope in scopes:
        gid = scope["grade_id"]
        lines.append(f"-- -----------------------------------------------------------------------------")
        lines.append(f"-- {gid.upper()} ({scope['stage']})")
        lines.append(f"-- -----------------------------------------------------------------------------")

        for la in scope["learning_areas"]:
            lines.append(
                "INSERT INTO public.learning_areas "
                "(id, framework_id, code, name, name_sw, icon_key, is_optional, religious_stream, source_reference, verification_status, active) VALUES ("
                f"{sql_str(la['id'])}, {sql_str(la['framework_id'])}, {sql_str(la['code'])}, "
                f"{sql_str(la['name'])}, {sql_str(la['name_sw'])}, {sql_str(la['icon_key'])}, "
                f"{'true' if la['is_optional'] else 'false'}, {sql_str(la['religious_stream'])}, "
                f"{sql_str(la['source_reference'])}, 'UNVERIFIED', true) "
                "ON CONFLICT (id) DO NOTHING;"
            )
            lines.append(
                "INSERT INTO public.grade_learning_areas "
                "(id, grade_id, learning_area_id, display_order, is_compulsory, source_reference, verification_status, active) VALUES ("
                f"{sql_str(la['grade_learning_area_id'])}, {sql_str(gid)}, {sql_str(la['id'])}, "
                f"{la['display_order']}, {'false' if la['is_optional'] else 'true'}, "
                f"{sql_str(la['source_reference'])}, 'UNVERIFIED', true) "
                "ON CONFLICT (id) DO NOTHING;"
            )

            for st in la["strands"]:
                lines.append(
                    "INSERT INTO public.strands "
                    "(id, grade_learning_area_id, grade_id, learning_area_id, code, kicd_code, title, display_order, source_reference, verification_status, content_status) VALUES ("
                    f"{sql_str(st['id'])}, {sql_str(st['grade_learning_area_id'])}, {sql_str(st['grade_id'])}, "
                    f"{sql_str(st['learning_area_id'])}, {sql_str(st['code'])}, {sql_str(st['kicd_code'])}, "
                    f"{sql_str(st['title'])}, {st['display_order']}, {sql_str(st['source_reference'])}, "
                    "'UNVERIFIED', 'DRAFT') "
                    "ON CONFLICT (id) DO NOTHING;"
                )
                for ss in st["sub_strands"]:
                    lines.append(
                        "INSERT INTO public.sub_strands "
                        "(id, strand_id, code, kicd_code, title, description, display_order, source_reference, verification_status, content_status) VALUES ("
                        f"{sql_str(ss['id'])}, {sql_str(ss['strand_id'])}, {sql_str(ss['code'])}, "
                        f"{sql_str(ss['kicd_code'])}, {sql_str(ss['title'])}, {sql_str(ss['description'])}, "
                        f"{ss['display_order']}, {sql_str(ss['source_reference'])}, 'UNVERIFIED', 'DRAFT') "
                        "ON CONFLICT (id) DO NOTHING;"
                    )
                    for lo in ss["learning_outcomes"]:
                        lines.append(
                            "INSERT INTO public.learning_outcomes "
                            "(id, sub_strand_id, code, kicd_code, description, display_order, source_reference, verification_status, content_status) VALUES ("
                            f"{sql_str(lo['id'])}, {sql_str(lo['sub_strand_id'])}, {sql_str(lo['code'])}, "
                            f"{sql_str(lo['kicd_code'])}, {sql_str(lo['description'])}, {lo['display_order']}, "
                            f"{sql_str(lo['source_reference'])}, 'UNVERIFIED', 'DRAFT') "
                            "ON CONFLICT (id) DO NOTHING;"
                        )
        lines.append("")

    lines.append("COMMIT;")
    lines.append("")
    return "\n".join(lines)


def build_needs_kicd_report(scopes: list[dict[str, Any]]) -> str:
    lines = [
        "# Needs KICD PDF Report (Grades 1, 2, 7, 8, 9)",
        "",
        f"- **Generated At:** {datetime.now(timezone.utc).isoformat()}",
        "- **Rule:** Per Hard Rule 1, zero KICD curriculum rows were invented. No grade is ready for Phase 1 until authorized KICD Curriculum Design PDFs are dropped into `docs/curriculum/kicd/grade-N/inbox/` and ingested via `scripts/kicd/intake_local_pdfs.py` + `scripts/curriculum/ingest_kicd_pdfs.py`.",
        "",
        "## Per-Grade KICD Acquisition Summary",
        "",
        "| Grade | Stage | Local PDFs Found | KICD Portal Docs Discovered (Regular / SNE) | Blocked by Owner (View-Only) | Failed / Missing | Extracted Rows (LA / Strand / Sub-Strand / Outcome) | Phase 1 Ready? |",
        "|---|---|---:|---|---:|---|---|---|",
    ]
    for sc in scopes:
        ds = sc["documents_summary"]
        rs = sc["rows_summary"]
        missing_str = ", ".join(ds["missing_from_portal"]) if ds["missing_from_portal"] else "None"
        failed_info = f"{ds['failed_or_other']} failed; missing: {missing_str}"
        rows_str = f"{rs['learning_areas']} / {rs['strands']} / {rs['sub_strands']} / {rs['learning_outcomes']}"
        lines.append(
            f"| `{sc['grade_id']}` | {sc['stage']} | {ds['local_pdfs_found']} | "
            f"{ds['total_discovered']} ({ds['regular_discovered']} / {ds['sne_discovered']}) | "
            f"{ds['blocked_by_owner']} | {failed_info} | {rows_str} | **NO (Needs KICD PDFs)** |"
        )

    lines.extend(["", "## Priority Regular Learning Area PDFs Needed to Unblock Phase 1", ""])
    for sc in scopes:
        gid = sc["grade_id"]
        lines.append(f"### {gid} (`docs/curriculum/kicd/{gid}/inbox/`)")
        for la in sc["learning_areas"]:
            doc = la["kicd_document"]
            lines.append(
                f"- **{la['kicd_code']} — {la['name']}** (`{doc['download_status']}`): "
                f"{doc.get('preview_url') or 'Missing from KICD portal — request directly from KICD'}"
            )
        lines.append("")

    return "\n".join(lines)


def main() -> None:
    SCOPE_OUT_DIR.mkdir(parents=True, exist_ok=True)
    scopes: list[dict[str, Any]] = []

    for g in TARGET_GRADES:
        scope = build_grade_scope(g)
        scopes.append(scope)
        out_path = SCOPE_OUT_DIR / f"grade-{g}-scope.json"
        out_path.write_text(json.dumps(scope, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    proposal_path = SCOPE_OUT_DIR / "proposed_20261207000001_grades_1_2_7_8_9_scope.sql"
    proposal_path.write_text(build_migration_proposal(scopes), encoding="utf-8")

    report_path = SCOPE_OUT_DIR / "needs-kicd-pdf-report.md"
    report_path.write_text(build_needs_kicd_report(scopes), encoding="utf-8")

    print("Phase 0 scope generation complete:")
    for sc in scopes:
        print(
            f"  {sc['grade_id']}: local_pdfs={sc['documents_summary']['local_pdfs_found']}, "
            f"discovered={sc['documents_summary']['total_discovered']}, "
            f"blocked={sc['documents_summary']['blocked_by_owner']}, "
            f"rows={sc['rows_summary']}"
        )


if __name__ == "__main__":
    main()
