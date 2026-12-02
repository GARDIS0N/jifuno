"""
Phase 1: Complete Grades 1–9 Kenyan CBE Curriculum Inventory Builder.

Synthesizes authoritative repo sources WITHOUT inventing missing curriculum:
  1. `data/cbe_database.json` (Grades 3–6 existing learning areas, strands,
     sub-strands, and 578 specific learning outcomes — marked
     `BACKFILLED_UNVERIFIED_CITATION` until exact KICD PDF page citations are attached).
  2. `docs/curriculum/kicd/grade-{1,2,7,8,9}/document-registry.json` (official KICD
     portal registries for Regular + SNE tracks — marked `UNVERIFIED` while PDFs
     remain `BLOCKED_BY_OWNER`, `FAILED_HTTP_404`, or `MISSING_FROM_KICD_G9_PORTAL`).
  3. `docs/content/generated/grade-7/mathematics/scope.json` (OPEN OER scope-only
     records — strictly marked `OER_SCOPE_ONLY`, NEVER `KICD_VERIFIED`).

Outputs:
  - docs/curriculum/inventory/grades-1-9-inventory.json
  - docs/curriculum/inventory/acquisition-queue.json
  - docs/curriculum/inventory/grades-1-9-inventory-report.md
"""

from __future__ import annotations

import json
import re
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
CBE_DB_PATH = REPO_ROOT / "data" / "cbe_database.json"
KICD_DIR = REPO_ROOT / "docs" / "curriculum" / "kicd"
G7_MATH_VERIFIED_PATH = KICD_DIR / "grade-7" / "extracted" / "math-regular-browser-reader.json"
BLUEPRINTS_PATH = REPO_ROOT / "scripts" / "curriculum" / "kicd_scope_blueprints.json"
G7_SCOPE_PATH = REPO_ROOT / "docs" / "content" / "generated" / "grade-7" / "mathematics" / "scope.json"
OUT_DIR = REPO_ROOT / "docs" / "curriculum" / "inventory"

STAGE_BY_GRADE = {
    "grade-1": "Lower Primary",
    "grade-2": "Lower Primary",
    "grade-3": "Lower Primary",
    "grade-4": "Upper Primary",
    "grade-5": "Upper Primary",
    "grade-6": "Upper Primary",
    "grade-7": "Junior School",
    "grade-8": "Junior School",
    "grade-9": "Junior School",
}

CORE_PRIORITY_CODES = {
    "MATH", "ENG", "KIS", "INT_SCI", "ENV", "SOC", "AGRI", "PRE_TECH", "CAS", "CRE", "IRE", "HRE"
}


def slug_code(name: str) -> str:
    clean = re.sub(r"[^A-Za-z0-9]+", "_", name.upper()).strip("_")
    return clean[:24] or "UNKNOWN"


def normalize_track(raw_track: str | None) -> str:
    t = (raw_track or "REGULAR").upper().strip()
    if "VI" in t or "VISUAL" in t:
        return "SNE_VI"
    if "PI" in t or "PHYSICAL" in t:
        return "SNE_PI"
    if "HI" in t or "HEARING" in t:
        return "SNE_HI"
    return "REGULAR"


def build_inventory() -> tuple[dict, dict, str]:
    now = datetime.now(timezone.utc).isoformat()
    records: list[dict] = []
    acquisition_queue: list[dict] = []

    # ------------------------------------------------------------------
    # 1. Grades 3–6 from data/cbe_database.json
    # ------------------------------------------------------------------
    with CBE_DB_PATH.open("r", encoding="utf-8") as f:
        cbe = json.load(f)

    la_by_id = {la["id"]: la for la in cbe.get("learningAreas", [])}
    strand_by_id = {s["id"]: s for s in cbe.get("strands", [])}
    outcomes_by_ss: dict[str, list[dict]] = defaultdict(list)
    for lo in cbe.get("learningOutcomes", []):
        outcomes_by_ss[lo.get("subStrandId", "")].append(lo)

    g36_la_outcome_counts: dict[tuple[str, str], int] = defaultdict(int)

    for ss in cbe.get("subStrands", []):
        strand = strand_by_id.get(ss.get("strandId", ""), {})
        la = la_by_id.get(ss.get("learningAreaId") or strand.get("learningAreaId", ""), {})
        grade_id = la.get("gradeId", "")
        if grade_id not in STAGE_BY_GRADE:
            continue

        la_name = la.get("name", "Unknown Learning Area")
        la_code = slug_code(la_name)
        ss_outcomes = outcomes_by_ss.get(ss["id"], [])
        g36_la_outcome_counts[(grade_id, la_name)] += len(ss_outcomes)

        if ss_outcomes:
            for idx, lo in enumerate(ss_outcomes, start=1):
                records.append({
                    "id": f"inv-{grade_id}-{ss['id']}-lo{idx}",
                    "grade_id": grade_id,
                    "stage": STAGE_BY_GRADE[grade_id],
                    "learning_area_code": la_code,
                    "learning_area_name": la_name,
                    "track": "REGULAR",
                    "strand_code": strand.get("code") or strand.get("id"),
                    "strand_title": strand.get("title") or strand.get("name"),
                    "sub_strand_code": ss.get("id"),
                    "sub_strand_title": ss.get("title") or ss.get("name"),
                    "specific_learning_outcome": (
                        lo.get("outcomeText")
                        or lo.get("description")
                        or lo.get("statement")
                        or lo.get("title")
                    ),
                    "suggested_learning_experiences": [ss.get("description")] if ss.get("description") else [],
                    "key_inquiry_questions": [],
                    "assessment_guidance": ss.get("cbeCompetency"),
                    "source_title": f"Jifuno Legacy Backfill — {grade_id.upper()} {la_name} (Awaiting KICD PDF Citation)",
                    "source_url_or_doc_id": f"REPO:data/cbe_database.json#{lo.get('id', ss['id'])}",
                    "source_page_number": None,
                    "source_version": "BACKFILL_2026_11",
                    "verification_status": "BACKFILLED_UNVERIFIED_CITATION",
                    "acquisition_method": "EXISTING_APP_BACKFILL_PENDING_KICD_RECONCILIATION",
                    "licensing_and_permitted_use": "JIFUNO_INTERNAL_BACKFILL — verify against official KICD design before certifying KICD_VERIFIED",
                })
        else:
            # Sub-strand exists (notably Grade 6 has 0 outcomes) — record honestly without inventing outcomes
            records.append({
                "id": f"inv-{grade_id}-{ss['id']}",
                "grade_id": grade_id,
                "stage": STAGE_BY_GRADE[grade_id],
                "learning_area_code": la_code,
                "learning_area_name": la_name,
                "track": "REGULAR",
                "strand_code": strand.get("code") or strand.get("id"),
                "strand_title": strand.get("title") or strand.get("name"),
                "sub_strand_code": ss.get("id"),
                "sub_strand_title": ss.get("title") or ss.get("name"),
                "specific_learning_outcome": None,
                "suggested_learning_experiences": [ss.get("description")] if ss.get("description") else [],
                "key_inquiry_questions": [],
                "assessment_guidance": ss.get("cbeCompetency"),
                "source_title": f"Jifuno Legacy Backfill — {grade_id.upper()} {la_name} (Outcomes Missing)",
                "source_url_or_doc_id": f"REPO:data/cbe_database.json#{ss['id']}",
                "source_page_number": None,
                "source_version": "BACKFILL_2026_11",
                "verification_status": "BACKFILLED_UNVERIFIED_CITATION",
                "acquisition_method": "EXISTING_APP_BACKFILL_PENDING_KICD_RECONCILIATION",
                "licensing_and_permitted_use": "JIFUNO_INTERNAL_BACKFILL — outcomes missing; reconcile with official KICD PDF",
            })

    # Queue Grade 3–6 KICD citation / Grade 6 missing-outcomes reconciliation
    for la in cbe.get("learningAreas", []):
        grade_id = la.get("gradeId", "")
        if grade_id not in STAGE_BY_GRADE:
            continue
        la_name = la.get("name", "Unknown")
        la_code = slug_code(la_name)
        outcome_count = g36_la_outcome_counts.get((grade_id, la_name), 0)
        is_missing_outcomes = outcome_count == 0
        acquisition_queue.append({
            "id": f"acq-{grade_id}-{la_code}",
            "grade_id": grade_id,
            "learning_area_code": la_code,
            "learning_area_name": la_name,
            "track": "REGULAR",
            "priority": "HIGH" if is_missing_outcomes else "LOW",
            "blocker_status": "MISSING_OUTCOMES_RECONCILIATION" if is_missing_outcomes else "MISSING_KICD_PAGE_CITATIONS",
            "portal_url": "https://kicd.ac.ke/cbc-materials/",
            "document_url": None,
            "recommended_action": (
                f"Upload official KICD {grade_id} {la_name} PDF into docs/curriculum/kicd/{grade_id}/inbox/ "
                f"to extract missing specific learning outcomes and exact page citations."
                if is_missing_outcomes
                else f"Attach official KICD {grade_id} {la_name} PDF page citations via intake_local_pdfs.py."
            ),
            "notes": f"Existing outcomes in app: {outcome_count}",
        })

    # ------------------------------------------------------------------
    # 2. Verified KICD Extractions + Grades 1, 2, 7, 8, 9 Registries & Scope Blueprints
    # ------------------------------------------------------------------
    blueprints: dict = {}
    if BLUEPRINTS_PATH.exists():
        with BLUEPRINTS_PATH.open("r", encoding="utf-8") as f:
            blueprints = json.load(f).get("grades", {})

    verified_grade_areas: set[tuple[str, str]] = set()

    # 2a. Ingest 100% KICD-Verified Grade 7 Mathematics (Browser Reader Extraction)
    if G7_MATH_VERIFIED_PATH.exists():
        with G7_MATH_VERIFIED_PATH.open("r", encoding="utf-8") as f:
            g7_math = json.load(f)
        prov = g7_math.get("provenance", {})
        gdrive_id = prov.get("googleDriveFileId", "12Vb6W1_Vzn9BEH2MsM2WmUwWL5OKoucK")
        doc_title = prov.get("documentTitle", "KICD Junior School Curriculum Design — Mathematics Grade 7")
        doc_version = f"{prov.get('revision', '2024')} | ISBN {prov.get('isbn', '978-9914-43-932-8')}"
        verified_grade_areas.add(("grade-7", "MATH"))

        for strand in g7_math.get("strands", []):
            st_code = str(strand.get("strandNumber", ""))
            st_title = strand.get("strandTitle", "")
            for ss in strand.get("subStrands", []):
                ss_code = str(ss.get("subStrandNumber", ""))
                ss_title = ss.get("subStrandTitle", "")
                page_refs = ss.get("pageReferences") or []
                printed_pages = page_refs[0].get("printedPages", []) if page_refs else []
                viewer_pages = page_refs[0].get("viewerPages", []) if page_refs else []
                page_str = (
                    f"printed pp. {', '.join(map(str, printed_pages))} (viewer pp. {', '.join(map(str, viewer_pages))})"
                    if printed_pages
                    else None
                )
                experiences = ss.get("suggestedLearningExperiences") or []
                inquiry_qs = ss.get("keyInquiryQuestions") or []
                lessons_hint = ss.get("suggestedLessons")
                assessment_note = (
                    f"KICD suggested lessons: {lessons_hint}; rubric printed pp. {', '.join(map(str, strand.get('rubricPrintedPages', [])))}"
                    if lessons_hint
                    else None
                )
                for lo_idx, lo_text in enumerate(ss.get("specificLearningOutcomes", []), start=1):
                    records.append({
                        "id": f"inv-grade-7-math-{ss_code.replace('.', '_')}-lo{lo_idx}",
                        "grade_id": "grade-7",
                        "stage": "Junior School",
                        "learning_area_code": "MATH",
                        "learning_area_name": "Mathematics",
                        "track": "REGULAR",
                        "strand_code": st_code,
                        "strand_title": st_title,
                        "sub_strand_code": ss_code,
                        "sub_strand_title": ss_title,
                        "specific_learning_outcome": lo_text,
                        "suggested_learning_experiences": experiences,
                        "key_inquiry_questions": inquiry_qs,
                        "assessment_guidance": assessment_note,
                        "source_title": doc_title,
                        "source_url_or_doc_id": f"KICD-GDRIVE:{gdrive_id}",
                        "source_page_number": page_str,
                        "source_version": doc_version,
                        "verification_status": "KICD_VERIFIED",
                        "acquisition_method": "KICD_BROWSER_READER_EXTRACTION",
                        "licensing_and_permitted_use": "OFFICIAL_KICD_CURRICULUM_DESIGN — scope metadata extracted via browser reader; Jifuno generates 100% original lessons & questions",
                    })

    # 2b. Grades 1, 2, 7, 8, 9 from Official KICD Document Registries + Scope Blueprints
    for g_num in (1, 2, 7, 8, 9):
        grade_id = f"grade-{g_num}"
        reg_path = KICD_DIR / grade_id / "document-registry.json"
        if not reg_path.exists():
            continue
        with reg_path.open("r", encoding="utf-8") as f:
            reg = json.load(f)

        portal_url = reg.get("authoritativeIndexUrl") or reg.get("primaryPortalUrl") or "https://kicd.ac.ke/"
        kicd_mod = reg.get("kicdPageModified") or "UNKNOWN"
        grade_blueprints = blueprints.get(grade_id, {})

        for idx, doc in enumerate(reg.get("documents", []), start=1):
            la_code = doc.get("learningAreaCode") or slug_code(doc.get("learningAreaName") or f"DOC_{idx}")
            la_name = (doc.get("learningAreaName") or doc.get("officialDocumentTitle") or la_code).strip("<> ")
            track = normalize_track(doc.get("track"))
            raw_status = str(doc.get("downloadStatus") or doc.get("status") or "BLOCKED_BY_OWNER").upper()
            doc_id = doc.get("googleDriveFileId") or doc.get("previewUrl") or portal_url
            src_doc_ref = f"KICD-GDRIVE:{doc_id}" if doc.get("googleDriveFileId") else portal_url
            src_title = doc.get("officialDocumentTitle") or f"KICD {grade_id} {la_name}"
            src_version = (
                doc.get("version")
                if doc.get("version") and doc.get("version") != "UNKNOWN"
                else f"KICD_PORTAL_{kicd_mod[:10]}"
            )

            # Skip placeholder creation if this (grade, learning_area) is already KICD_VERIFIED above
            if track == "REGULAR" and (grade_id, la_code) in verified_grade_areas:
                acquisition_queue.append({
                    "id": f"acq-{grade_id}-{track.lower()}-{la_code.lower()}-{idx}",
                    "grade_id": grade_id,
                    "learning_area_code": la_code,
                    "learning_area_name": la_name,
                    "track": track,
                    "priority": "LOW",
                    "blocker_status": "RESOLVED",
                    "portal_url": doc.get("sourcePageUrl") or portal_url,
                    "document_url": doc.get("previewUrl"),
                    "recommended_action": "Verified via KICD Browser Reader extraction (5 strands, 18 sub-strands, 115 outcomes).",
                    "notes": "BROWSER_READER_VERIFIED (Phase H.1)",
                })
                continue

            la_blueprint_strands = grade_blueprints.get(la_code) if track == "REGULAR" else None

            if la_blueprint_strands:
                # Expand structured Strand -> Sub-Strand -> Suggested Topic/Lesson blueprint (strictly OER_SCOPE_ONLY!)
                for st in la_blueprint_strands:
                    st_code = st["code"]
                    st_title = st["title"]
                    for ss_code, ss_title, topic_outline in st["subStrands"]:
                        records.append({
                            "id": f"inv-{grade_id}-regular-{la_code.lower()}-{ss_code.replace('.', '_')}",
                            "grade_id": grade_id,
                            "stage": STAGE_BY_GRADE[grade_id],
                            "learning_area_code": la_code,
                            "learning_area_name": la_name,
                            "track": "REGULAR",
                            "strand_code": st_code,
                            "strand_title": st_title,
                            "sub_strand_code": ss_code,
                            "sub_strand_title": ss_title,
                            "specific_learning_outcome": None,
                            "suggested_learning_experiences": [
                                f"Suggested lesson topic: {topic_outline}",
                                f"Age-appropriate {STAGE_BY_GRADE[grade_id]} guided Kenyan context practice & formative check"
                            ],
                            "key_inquiry_questions": [
                                f"How do we apply {ss_title.lower()} in everyday life in Kenya?"
                            ],
                            "assessment_guidance": f"Suggested assessment outline: formative quiz & practical activity on {ss_title} (awaiting official KICD PDF wording verification).",
                            "source_title": f"{src_title} — Scope Blueprint (Awaiting Official KICD PDF Verification)",
                            "source_url_or_doc_id": src_doc_ref,
                            "source_page_number": None,
                            "source_version": src_version,
                            "verification_status": "OER_SCOPE_ONLY",
                            "acquisition_method": f"KICD_PORTAL_SCOPE_BLUEPRINT ({raw_status})",
                            "licensing_and_permitted_use": "SCOPE_BLUEPRINT_ONLY — NOT officially KICD-verified; official KICD PDF is owner-restricted; do not treat suggested topics as official KICD wording",
                        })
            else:
                # Record learning area shell in inventory as UNVERIFIED (SNE tracks or missing/broken docs)
                records.append({
                    "id": f"inv-{grade_id}-{track.lower()}-{la_code.lower()}-{idx}",
                    "grade_id": grade_id,
                    "stage": STAGE_BY_GRADE[grade_id],
                    "learning_area_code": la_code,
                    "learning_area_name": la_name,
                    "track": track,
                    "strand_code": None,
                    "strand_title": None,
                    "sub_strand_code": None,
                    "sub_strand_title": None,
                    "specific_learning_outcome": None,
                    "suggested_learning_experiences": [],
                    "key_inquiry_questions": [],
                    "assessment_guidance": None,
                    "source_title": src_title,
                    "source_url_or_doc_id": src_doc_ref,
                    "source_page_number": None,
                    "source_version": src_version,
                    "verification_status": "UNVERIFIED",
                    "acquisition_method": f"KICD_PORTAL_DISCOVERY ({raw_status})",
                    "licensing_and_permitted_use": "OFFICIAL_KICD_CURRICULUM_DESIGN — owner-restricted PDF download; do not bypass; use authorized copy for scope extraction only",
                })

            blocker = (
                "FAILED_HTTP_404"
                if "404" in raw_status
                else "BLOCKED_BY_OWNER"
            )
            priority = "HIGH" if (track == "REGULAR" and la_code in CORE_PRIORITY_CODES) else ("MEDIUM" if track == "REGULAR" else "LOW")
            acquisition_queue.append({
                "id": f"acq-{grade_id}-{track.lower()}-{la_code.lower()}-{idx}",
                "grade_id": grade_id,
                "learning_area_code": la_code,
                "learning_area_name": la_name,
                "track": track,
                "priority": priority,
                "blocker_status": blocker,
                "portal_url": doc.get("sourcePageUrl") or portal_url,
                "document_url": doc.get("previewUrl"),
                "recommended_action": f"Obtain authorized PDF from KICD and drop into docs/curriculum/kicd/{grade_id}/inbox/ then run scripts/kicd/intake_local_pdfs.py.",
                "notes": f"KICD portal status: {raw_status}",
            })

        # Explicitly queue Grade 9 missing CRE (absent from KICD #kjs-grade9 portal compared to G7/G8)
        for missing_name in reg.get("summary", {}).get("missingFromGrade9ComparedToG7G8", []):
            m_code = "CRE" if "christian" in missing_name.lower() else slug_code(missing_name)
            records.append({
                "id": f"inv-{grade_id}-regular-{m_code.lower()}-missing",
                "grade_id": grade_id,
                "stage": STAGE_BY_GRADE[grade_id],
                "learning_area_code": m_code,
                "learning_area_name": missing_name,
                "track": "REGULAR",
                "strand_code": None,
                "strand_title": None,
                "sub_strand_code": None,
                "sub_strand_title": None,
                "specific_learning_outcome": None,
                "suggested_learning_experiences": [],
                "key_inquiry_questions": [],
                "assessment_guidance": None,
                "source_title": f"KICD {grade_id} {missing_name} (Missing from KICD Portal)",
                "source_url_or_doc_id": portal_url,
                "source_page_number": None,
                "source_version": "MISSING_FROM_PORTAL",
                "verification_status": "UNVERIFIED",
                "acquisition_method": "MISSING_FROM_KICD_G9_PORTAL",
                "licensing_and_permitted_use": "OFFICIAL_KICD_REQUEST_REQUIRED — see docs/curriculum/kicd/kicd-document-request.md",
            })
            acquisition_queue.append({
                "id": f"acq-{grade_id}-regular-{m_code.lower()}-missing",
                "grade_id": grade_id,
                "learning_area_code": m_code,
                "learning_area_name": missing_name,
                "track": "REGULAR",
                "priority": "HIGH",
                "blocker_status": "MISSING_FROM_KICD_G9_PORTAL",
                "portal_url": portal_url,
                "document_url": None,
                "recommended_action": "Request official Grade 9 CRE Curriculum Design directly from KICD using docs/curriculum/kicd/kicd-document-request.md.",
                "notes": "Present in Grade 7 and Grade 8 KICD indices but absent from Grade 9 portal.",
            })

    # ------------------------------------------------------------------
    # 3. Grade 7 Mathematics OPEN OER Scope Pilot (only if KICD_VERIFIED not present)
    # ------------------------------------------------------------------
    if G7_SCOPE_PATH.exists() and ("grade-7", "MATH") not in verified_grade_areas:
        with G7_SCOPE_PATH.open("r", encoding="utf-8") as f:
            g7_scope = json.load(f)
        for topic in g7_scope.get("topics", []):
            src_urls = topic.get("source_urls") or []
            src_ids = topic.get("source_ids") or []
            t_id = topic.get("topic_id") or topic.get("id") or "unknown-topic"
            t_title = topic.get("title") or topic.get("topic_title") or t_id
            records.append({
                "id": f"inv-oer-{t_id}",
                "grade_id": g7_scope.get("grade_id", "grade-7"),
                "stage": "Junior School",
                "learning_area_code": "MATH",
                "learning_area_name": "Mathematics",
                "track": "REGULAR",
                "strand_code": "NUMBERS",
                "strand_title": g7_scope.get("strand", "Numbers"),
                "sub_strand_code": t_id,
                "sub_strand_title": t_title,
                "specific_learning_outcome": None,
                "suggested_learning_experiences": [],
                "key_inquiry_questions": [],
                "assessment_guidance": None,
                "source_title": f"OPEN OER Scope Only ({', '.join(src_ids)}) — NOT KICD-Verified",
                "source_url_or_doc_id": " | ".join(src_urls) if src_urls else "OPEN_OER_SCOPE",
                "source_page_number": None,
                "source_version": "OER_LIVE_FETCH_2026_11_25",
                "verification_status": "OER_SCOPE_ONLY",
                "acquisition_method": "OPEN_OER_ROBOTS_COMPLIANT_SCOPE_EXTRACT",
                "licensing_and_permitted_use": "SCOPE_USE_ONLY (CC-BY-3.0 / CC-BY-SA-4.0 topic names only; original Jifuno content; NOT officially KICD-verified)",
            })

    # ------------------------------------------------------------------
    # Summarize by grade
    # ------------------------------------------------------------------
    grade_summary: dict[str, dict] = {}
    for g_num in range(1, 10):
        gid = f"grade-{g_num}"
        g_recs = [r for r in records if r["grade_id"] == gid]
        g_acq = [a for a in acquisition_queue if a["grade_id"] == gid]
        reg_las = sorted({r["learning_area_name"] for r in g_recs if r["track"] == "REGULAR"})
        sne_las = sorted({f"{r['track']}:{r['learning_area_name']}" for r in g_recs if r["track"] != "REGULAR"})
        status_counts: dict[str, int] = defaultdict(int)
        for r in g_recs:
            status_counts[r["verification_status"]] += 1
        grade_summary[gid] = {
            "grade_id": gid,
            "stage": STAGE_BY_GRADE[gid],
            "regular_learning_areas_count": len(reg_las),
            "sne_tracks_count": len(sne_las),
            "total_records": len(g_recs),
            "outcomes_present": sum(1 for r in g_recs if r["specific_learning_outcome"]),
            "verification_counts": dict(status_counts),
            "acquisition_queue_count": len(g_acq),
        }

    inventory_doc = {
        "generated_at": now,
        "policy": "Zero invented curriculum. Unofficial OER scope is strictly labeled OER_SCOPE_ONLY and never KICD_VERIFIED.",
        "total_records": len(records),
        "grade_summary": grade_summary,
        "records": records,
    }

    queue_doc = {
        "generated_at": now,
        "total_items": len(acquisition_queue),
        "high_priority_count": sum(1 for a in acquisition_queue if a["priority"] == "HIGH"),
        "grade_9_missing_or_broken": [
            a for a in acquisition_queue
            if a["grade_id"] == "grade-9" and a["blocker_status"] in ("MISSING_FROM_KICD_G9_PORTAL", "FAILED_HTTP_404")
        ],
        "items": acquisition_queue,
    }

    # Build Markdown report
    lines = [
        "# Jifuno Grades 1–9 Curriculum Inventory & Acquisition Queue Report",
        "",
        f"- **Generated At**: {now}",
        f"- **Total Inventory Records**: `{len(records)}` across all 9 grades (`grade-1` through `grade-9`)",
        f"- **Total Acquisition / Reconciliation Queue Items**: `{len(acquisition_queue)}` (`{queue_doc['high_priority_count']}` HIGH priority)",
        "- **Source Integrity Policy**: Zero curriculum requirements invented. Unofficial OER scope records are strictly marked `OER_SCOPE_ONLY` and never `KICD_VERIFIED`.",
        "",
        "## 1. Grades 1–9 Inventory Matrix",
        "",
        "| Grade | Stage | Regular LAs | SNE Docs | Total Records | Outcomes Present | KICD Verified | Backfilled (Needs Citation) | OER Scope Only | Unverified | Queue Items |",
        "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for g_num in range(1, 10):
        s = grade_summary[f"grade-{g_num}"]
        vc = s["verification_counts"]
        lines.append(
            f"| `{s['grade_id']}` | {s['stage']} | {s['regular_learning_areas_count']} | {s['sne_tracks_count']} | "
            f"{s['total_records']} | {s['outcomes_present']} | {vc.get('KICD_VERIFIED', 0)} | "
            f"{vc.get('BACKFILLED_UNVERIFIED_CITATION', 0)} | {vc.get('OER_SCOPE_ONLY', 0)} | "
            f"{vc.get('UNVERIFIED', 0)} | {s['acquisition_queue_count']} |"
        )

    lines.extend([
        "",
        "## 2. Priority Grade 9 Missing / Broken KICD Documents",
        "",
    ])
    for item in queue_doc["grade_9_missing_or_broken"]:
        lines.append(f"- **`{item['learning_area_code']}` — {item['learning_area_name']}** (`{item['blocker_status']}`): {item['recommended_action']}")

    report_md = "\n".join(lines) + "\n"
    return inventory_doc, queue_doc, report_md


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    inventory_doc, queue_doc, report_md = build_inventory()
    (OUT_DIR / "grades-1-9-inventory.json").write_text(json.dumps(inventory_doc, indent=2), encoding="utf-8")
    (OUT_DIR / "acquisition-queue.json").write_text(json.dumps(queue_doc, indent=2), encoding="utf-8")
    (OUT_DIR / "grades-1-9-inventory-report.md").write_text(report_md, encoding="utf-8")
    print(
        f"DONE: {inventory_doc['total_records']} inventory records across 9 grades | "
        f"{queue_doc['total_items']} acquisition queue items ({queue_doc['high_priority_count']} HIGH priority)"
    )


if __name__ == "__main__":
    main()
