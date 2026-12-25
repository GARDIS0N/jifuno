#!/usr/bin/env python3
"""
Grades 3-6 Curriculum Hierarchy, Traceability, Naming & Duplicate Validator.

Audits the Grades 3-6 curriculum dataset (from a read-only Supabase snapshot JSON)
across five dimensions:
  1. Hierarchy integrity (orphans, parent mismatches, childless strands/sub-strands)
  2. Outcome quality (empty, truncated, TODO, or ID-echoed descriptions)
  3. Source traceability (null, empty, or pending/backfill placeholder source_reference)
  4. Duplicate detection (duplicate titles/descriptions within parent scope)
  5. Naming & metadata consistency (missing religious_stream, code/title drift)

Outputs a comprehensive Markdown audit report in docs/curriculum/ listing
every failing row ID grouped by cause.

Usage:
  python scripts/curriculum/validate_grades_3_6.py [--snapshot PATH] [--report PATH] [--json] [--strict]
"""

from __future__ import annotations

import argparse
from collections import defaultdict
import collections
import json
import re
import sys
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Set, Tuple

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_SNAPSHOT = REPO_ROOT / "docs" / "curriculum" / "snapshots" / "grades-3-6-live-snapshot.json"
DEFAULT_REPORT = REPO_ROOT / "docs" / "curriculum" / "grades-3-6-validation-report.md"

UNVERIFIED_SOURCE_PATTERNS = [
    re.compile(r"pending\s+kicd", re.I),
    re.compile(r"backfilled\s+from\s+jifuno", re.I),
    re.compile(r"\btodo\b", re.I),
    re.compile(r"\bunverified\b", re.I),
    re.compile(r"\bplaceholder\b", re.I),
]


@dataclass
class ValidationIssue:
    cause: str
    severity: str  # "ERROR" | "WARNING"
    table: str
    row_id: str
    grade_id: str
    detail: str


@dataclass
class ValidationResult:
    counts_by_grade: List[Dict[str, Any]] = field(default_factory=list)
    counts_by_learning_area: List[Dict[str, Any]] = field(default_factory=list)
    issues: List[ValidationIssue] = field(default_factory=list)
    structurally_valid_outcome_ids: List[str] = field(default_factory=list)
    structurally_valid_sub_strand_ids: List[str] = field(default_factory=list)
    structurally_valid_strand_ids: List[str] = field(default_factory=list)
    fully_promotable_outcome_ids: List[str] = field(default_factory=list)

    @property
    def error_count(self) -> int:
        return sum(1 for i in self.issues if i.severity == "ERROR")

    @property
    def warning_count(self) -> int:
        return sum(1 for i in self.issues if i.severity == "WARNING")

    def issues_by_cause(self) -> Dict[str, List[ValidationIssue]]:
        grouped: Dict[str, List[ValidationIssue]] = collections.defaultdict(list)
        for iss in self.issues:
            grouped[iss.cause].append(iss)
        return dict(grouped)


def is_verified_kicd_source(source_ref: Any) -> bool:
    if source_ref is None:
        return False
    text = str(source_ref).strip()
    if len(text) < 8:
        return False
    for pat in UNVERIFIED_SOURCE_PATTERNS:
        if pat.search(text):
            return False
    return True


def is_valid_outcome_description(outcome_id: str, description: Any) -> Tuple[bool, str]:
    if description is None:
        return False, "Outcome description is NULL"
    text = str(description).strip()
    if not text:
        return False, "Outcome description is empty"
    if text.lower() == str(outcome_id).strip().lower():
        return False, f"Outcome description echoes row ID ('{text}')"
    if re.match(r"^lo[-_][a-z0-9\-_]+$", text, re.I):
        return False, f"Outcome description looks like an internal ID ('{text}')"
    if re.search(r"\btodo\b", text, re.I):
        return False, f"Outcome description contains TODO marker ('{text[:60]}')"
    if len(text) < 15:
        return False, f"Outcome description too short ({len(text)} chars: '{text}')"
    return True, ""


def infer_religious_stream(code: str, name: str) -> str | None:
    blob = f"{code} {name}".lower()
    if re.search(r"\bcre\b|christian\s+religious", blob):
        return "CRE"
    if re.search(r"\bire\b|islamic\s+religious", blob):
        return "IRE"
    if re.search(r"\bhre\b|hindu\s+religious", blob):
        return "HRE"
    return None


def validate_snapshot(snapshot: Dict[str, Any]) -> ValidationResult:
    res = ValidationResult()

    grades = snapshot.get("grades", [])
    learning_areas = snapshot.get("learning_areas", [])
    glas = snapshot.get("grade_learning_areas", [])
    strands = snapshot.get("strands", [])
    sub_strands = snapshot.get("sub_strands", [])
    outcomes = snapshot.get("learning_outcomes", [])

    grade_ids = {g["id"] for g in grades}
    la_by_id = {la["id"]: la for la in learning_areas}
    gla_by_id = {gla["id"]: gla for gla in glas}
    strand_by_id = {s["id"]: s for s in strands}
    sub_strand_by_id = {ss["id"]: ss for ss in sub_strands}

    # Map learning_area -> grade(s) for reporting
    la_grades: Dict[str, Set[str]] = collections.defaultdict(set)
    for gla in glas:
        la_grades[gla["learning_area_id"]].add(gla["grade_id"])

    # 1. Learning Areas checks (source_reference, religious_stream, naming consistency)
    for la in learning_areas:
        la_id = la["id"]
        g_label = ",".join(sorted(la_grades.get(la_id, {"unknown"})))
        if not is_verified_kicd_source(la.get("source_reference")):
            res.issues.append(
                ValidationIssue(
                    cause="UNVERIFIED_SOURCE_REFERENCE",
                    severity="ERROR",
                    table="learning_areas",
                    row_id=la_id,
                    grade_id=g_label,
                    detail=f"source_reference='{la.get('source_reference')}'",
                )
            )

        expected_stream = infer_religious_stream(la.get("code", ""), la.get("name", ""))
        if expected_stream and la.get("religious_stream") != expected_stream:
            res.issues.append(
                ValidationIssue(
                    cause="MISSING_RELIGIOUS_STREAM",
                    severity="ERROR",
                    table="learning_areas",
                    row_id=la_id,
                    grade_id=g_label,
                    detail=f"Expected religious_stream='{expected_stream}', found {la.get('religious_stream')!r} on '{la.get('name')}'",
                )
            )

        code = str(la.get("code", ""))
        if re.match(r"^LA-G\d+-", code):
            res.issues.append(
                ValidationIssue(
                    cause="NAMING_CONVENTION_MISMATCH",
                    severity="WARNING",
                    table="learning_areas",
                    row_id=la_id,
                    grade_id=g_label,
                    detail=f"Code '{code}' uses LA-G<N>-<SUBJ> instead of Upper Primary pattern LA-<SUBJ>-G<N> or grade-agnostic code",
                )
            )

        if g_label == "grade-4" and la.get("name") == "Creative Activities":
            res.issues.append(
                ValidationIssue(
                    cause="NAMING_CONVENTION_MISMATCH",
                    severity="WARNING",
                    table="learning_areas",
                    row_id=la_id,
                    grade_id=g_label,
                    detail="Upper Primary Grade 4 uses Lower Primary title 'Creative Activities' while Grades 5-6 use 'Creative Arts and Sports' (KICD rationalised Upper Primary title: 'Creative Arts')",
                )
            )

    # 2. Grade Learning Areas checks
    seen_gla_pairs: Dict[Tuple[str, str], str] = {}
    for gla in glas:
        gla_id = gla["id"]
        g_id = gla.get("grade_id", "unknown")
        la_id = gla.get("learning_area_id", "")

        if g_id not in grade_ids:
            res.issues.append(
                ValidationIssue(
                    cause="ORPHAN_GRADE_LEARNING_AREA",
                    severity="ERROR",
                    table="grade_learning_areas",
                    row_id=gla_id,
                    grade_id=g_id,
                    detail=f"References missing grade_id='{g_id}'",
                )
            )
        if la_id not in la_by_id:
            res.issues.append(
                ValidationIssue(
                    cause="ORPHAN_GRADE_LEARNING_AREA",
                    severity="ERROR",
                    table="grade_learning_areas",
                    row_id=gla_id,
                    grade_id=g_id,
                    detail=f"References missing learning_area_id='{la_id}'",
                )
            )
        pair = (g_id, la_id)
        if pair in seen_gla_pairs:
            res.issues.append(
                ValidationIssue(
                    cause="DUPLICATE_ENTRY",
                    severity="ERROR",
                    table="grade_learning_areas",
                    row_id=gla_id,
                    grade_id=g_id,
                    detail=f"Duplicate (grade_id, learning_area_id) with '{seen_gla_pairs[pair]}'",
                )
            )
        else:
            seen_gla_pairs[pair] = gla_id

        if not is_verified_kicd_source(gla.get("source_reference")):
            res.issues.append(
                ValidationIssue(
                    cause="UNVERIFIED_SOURCE_REFERENCE",
                    severity="ERROR",
                    table="grade_learning_areas",
                    row_id=gla_id,
                    grade_id=g_id,
                    detail=f"source_reference='{gla.get('source_reference')}'",
                )
            )

    # Group children for hierarchy & completeness checks
    strands_by_gla: Dict[str, List[Dict[str, Any]]] = collections.defaultdict(list)
    sub_strands_by_strand: Dict[str, List[Dict[str, Any]]] = collections.defaultdict(list)
    outcomes_by_sub_strand: Dict[str, List[Dict[str, Any]]] = collections.defaultdict(list)

    for s in strands:
        strands_by_gla[s.get("grade_learning_area_id", "")].append(s)
    for ss in sub_strands:
        sub_strands_by_strand[ss.get("strand_id", "")].append(ss)
    for lo in outcomes:
        outcomes_by_sub_strand[lo.get("sub_strand_id", "")].append(lo)

    # 3. Outcomes checks first so we know which outcomes are structurally valid
    valid_outcome_ids: Set[str] = set()
    seen_outcome_desc_by_grade: Dict[Tuple[str, str], str] = {}

    for lo in outcomes:
        lo_id = lo["id"]
        ss_id = lo.get("sub_strand_id", "")
        ss = sub_strand_by_id.get(ss_id)
        strand = strand_by_id.get(ss["strand_id"]) if ss else None
        g_id = strand["grade_id"] if strand else "unknown"

        orphan = False
        if ss is None:
            orphan = True
            res.issues.append(
                ValidationIssue(
                    cause="ORPHAN_OUTCOME",
                    severity="ERROR",
                    table="learning_outcomes",
                    row_id=lo_id,
                    grade_id=g_id,
                    detail=f"References missing sub_strand_id='{ss_id}'",
                )
            )

        desc_ok, desc_reason = is_valid_outcome_description(lo_id, lo.get("description"))
        if not desc_ok:
            res.issues.append(
                ValidationIssue(
                    cause="MALFORMED_OUTCOME_DESCRIPTION",
                    severity="ERROR",
                    table="learning_outcomes",
                    row_id=lo_id,
                    grade_id=g_id,
                    detail=desc_reason,
                )
            )

        is_dup = False
        if desc_ok:
            norm_key = (g_id, re.sub(r"\s+", " ", str(lo["description"]).strip().lower()))
            if norm_key in seen_outcome_desc_by_grade:
                is_dup = True
                res.issues.append(
                    ValidationIssue(
                        cause="DUPLICATE_ENTRY",
                        severity="ERROR",
                        table="learning_outcomes",
                        row_id=lo_id,
                        grade_id=g_id,
                        detail=f"Duplicate outcome description in {g_id} (matches '{seen_outcome_desc_by_grade[norm_key]}')",
                    )
                )
            else:
                seen_outcome_desc_by_grade[norm_key] = lo_id

        src_ok = is_verified_kicd_source(lo.get("source_reference"))
        if not src_ok:
            res.issues.append(
                ValidationIssue(
                    cause="UNVERIFIED_SOURCE_REFERENCE",
                    severity="ERROR",
                    table="learning_outcomes",
                    row_id=lo_id,
                    grade_id=g_id,
                    detail=f"source_reference='{lo.get('source_reference')}'",
                )
            )

        if not orphan and desc_ok and not is_dup:
            valid_outcome_ids.add(lo_id)
            if src_ok:
                res.fully_promotable_outcome_ids.append(lo_id)

    res.structurally_valid_outcome_ids = sorted(valid_outcome_ids)

    # 4. Sub-Strands checks
    valid_sub_strand_ids: Set[str] = set()
    seen_ss_titles: Dict[Tuple[str, str], str] = {}

    for ss in sub_strands:
        ss_id = ss["id"]
        s_id = ss.get("strand_id", "")
        strand = strand_by_id.get(s_id)
        g_id = strand["grade_id"] if strand else "unknown"

        orphan = False
        if strand is None:
            orphan = True
            res.issues.append(
                ValidationIssue(
                    cause="ORPHAN_SUB_STRAND",
                    severity="ERROR",
                    table="sub_strands",
                    row_id=ss_id,
                    grade_id=g_id,
                    detail=f"References missing strand_id='{s_id}'",
                )
            )

        title = str(ss.get("title") or "").strip()
        title_ok = len(title) >= 3 and title.lower() != ss_id.lower()
        if not title_ok:
            res.issues.append(
                ValidationIssue(
                    cause="MALFORMED_TITLE",
                    severity="ERROR",
                    table="sub_strands",
                    row_id=ss_id,
                    grade_id=g_id,
                    detail=f"Invalid sub-strand title '{title}'",
                )
            )

        is_dup = False
        if title_ok:
            tkey = (s_id, re.sub(r"\s+", " ", title.lower()))
            if tkey in seen_ss_titles:
                is_dup = True
                res.issues.append(
                    ValidationIssue(
                        cause="DUPLICATE_ENTRY",
                        severity="ERROR",
                        table="sub_strands",
                        row_id=ss_id,
                        grade_id=g_id,
                        detail=f"Duplicate sub-strand title '{title}' under strand '{s_id}' (matches '{seen_ss_titles[tkey]}')",
                    )
                )
            else:
                seen_ss_titles[tkey] = ss_id

        child_outcomes = outcomes_by_sub_strand.get(ss_id, [])
        valid_child_outcomes = [lo for lo in child_outcomes if lo["id"] in valid_outcome_ids]

        if len(child_outcomes) == 0:
            res.issues.append(
                ValidationIssue(
                    cause="EMPTY_SUB_STRAND_NO_OUTCOMES",
                    severity="ERROR",
                    table="sub_strands",
                    row_id=ss_id,
                    grade_id=g_id,
                    detail=f"Sub-strand '{title}' has 0 learning outcomes",
                )
            )
        elif len(valid_child_outcomes) == 0:
            res.issues.append(
                ValidationIssue(
                    cause="SUB_STRAND_ALL_OUTCOMES_MALFORMED",
                    severity="ERROR",
                    table="sub_strands",
                    row_id=ss_id,
                    grade_id=g_id,
                    detail=f"Sub-strand '{title}' has {len(child_outcomes)} outcome(s), all malformed",
                )
            )

        if not is_verified_kicd_source(ss.get("source_reference")):
            res.issues.append(
                ValidationIssue(
                    cause="UNVERIFIED_SOURCE_REFERENCE",
                    severity="ERROR",
                    table="sub_strands",
                    row_id=ss_id,
                    grade_id=g_id,
                    detail=f"source_reference='{ss.get('source_reference')}'",
                )
            )

        if not orphan and title_ok and not is_dup and len(valid_child_outcomes) > 0:
            valid_sub_strand_ids.add(ss_id)

    res.structurally_valid_sub_strand_ids = sorted(valid_sub_strand_ids)

    # 5. Strands checks
    valid_strand_ids: Set[str] = set()
    seen_strand_titles: Dict[Tuple[str, str], str] = {}

    for s in strands:
        s_id = s["id"]
        gla_id = s.get("grade_learning_area_id", "")
        g_id = s.get("grade_id", "unknown")
        la_id = s.get("learning_area_id", "")
        gla = gla_by_id.get(gla_id)

        orphan = False
        if gla is None:
            orphan = True
            res.issues.append(
                ValidationIssue(
                    cause="ORPHAN_STRAND",
                    severity="ERROR",
                    table="strands",
                    row_id=s_id,
                    grade_id=g_id,
                    detail=f"References missing grade_learning_area_id='{gla_id}'",
                )
            )
        elif gla["grade_id"] != g_id or gla["learning_area_id"] != la_id:
            orphan = True
            res.issues.append(
                ValidationIssue(
                    cause="PARENT_GRADE_LA_MISMATCH",
                    severity="ERROR",
                    table="strands",
                    row_id=s_id,
                    grade_id=g_id,
                    detail=f"Strand ({g_id}, {la_id}) mismatches GLA ({gla['grade_id']}, {gla['learning_area_id']})",
                )
            )

        title = str(s.get("title") or "").strip()
        title_ok = len(title) >= 3 and title.lower() != s_id.lower()
        if not title_ok:
            res.issues.append(
                ValidationIssue(
                    cause="MALFORMED_TITLE",
                    severity="ERROR",
                    table="strands",
                    row_id=s_id,
                    grade_id=g_id,
                    detail=f"Invalid strand title '{title}'",
                )
            )

        is_dup = False
        if title_ok:
            tkey = (gla_id, re.sub(r"\s+", " ", title.lower()))
            if tkey in seen_strand_titles:
                is_dup = True
                res.issues.append(
                    ValidationIssue(
                        cause="DUPLICATE_ENTRY",
                        severity="ERROR",
                        table="strands",
                        row_id=s_id,
                        grade_id=g_id,
                        detail=f"Duplicate strand title '{title}' under '{gla_id}' (matches '{seen_strand_titles[tkey]}')",
                    )
                )
            else:
                seen_strand_titles[tkey] = s_id

        child_ss = sub_strands_by_strand.get(s_id, [])
        valid_child_ss = [ss for ss in child_ss if ss["id"] in valid_sub_strand_ids]

        if len(child_ss) == 0:
            res.issues.append(
                ValidationIssue(
                    cause="EMPTY_STRAND_NO_SUB_STRANDS",
                    severity="ERROR",
                    table="strands",
                    row_id=s_id,
                    grade_id=g_id,
                    detail=f"Strand '{title}' has 0 sub-strands",
                )
            )
        elif len(valid_child_ss) == 0:
            res.issues.append(
                ValidationIssue(
                    cause="STRAND_NO_USABLE_SUB_STRANDS",
                    severity="ERROR",
                    table="strands",
                    row_id=s_id,
                    grade_id=g_id,
                    detail=f"Strand '{title}' has {len(child_ss)} sub-strand(s), none with valid outcomes",
                )
            )

        if not is_verified_kicd_source(s.get("source_reference")):
            res.issues.append(
                ValidationIssue(
                    cause="UNVERIFIED_SOURCE_REFERENCE",
                    severity="ERROR",
                    table="strands",
                    row_id=s_id,
                    grade_id=g_id,
                    detail=f"source_reference='{s.get('source_reference')}'",
                )
            )

        if not orphan and title_ok and not is_dup and len(valid_child_ss) > 0:
            valid_strand_ids.add(s_id)

    res.structurally_valid_strand_ids = sorted(valid_strand_ids)

    # 6. Build per-grade and per-learning-area summary tables
    for g in sorted(grades, key=lambda x: x.get("grade_number", 0)):
        gid = g["id"]
        g_glas = [x for x in glas if x["grade_id"] == gid]
        g_strands = [s for s in strands if s["grade_id"] == gid]
        g_ss = [ss for s in g_strands for ss in sub_strands_by_strand.get(s["id"], [])]
        g_lo = [lo for ss in g_ss for lo in outcomes_by_sub_strand.get(ss["id"], [])]
        res.counts_by_grade.append(
            {
                "grade_id": gid,
                "learning_areas": len(g_glas),
                "strands": len(g_strands),
                "valid_strands": sum(1 for s in g_strands if s["id"] in valid_strand_ids),
                "sub_strands": len(g_ss),
                "valid_sub_strands": sum(1 for ss in g_ss if ss["id"] in valid_sub_strand_ids),
                "outcomes": len(g_lo),
                "valid_prose_outcomes": sum(1 for lo in g_lo if lo["id"] in valid_outcome_ids),
                "kicd_verified_outcomes": sum(
                    1 for lo in g_lo if lo["id"] in set(res.fully_promotable_outcome_ids)
                ),
            }
        )

    for gla in glas:
        la = la_by_id.get(gla["learning_area_id"], {})
        s_list = strands_by_gla.get(gla["id"], [])
        ss_list = [ss for s in s_list for ss in sub_strands_by_strand.get(s["id"], [])]
        lo_list = [lo for ss in ss_list for lo in outcomes_by_sub_strand.get(ss["id"], [])]
        res.counts_by_learning_area.append(
            {
                "grade_id": gla["grade_id"],
                "gla_id": gla["id"],
                "code": la.get("code", ""),
                "name": la.get("name", ""),
                "strands": len(s_list),
                "valid_strands": sum(1 for s in s_list if s["id"] in valid_strand_ids),
                "sub_strands": len(ss_list),
                "valid_sub_strands": sum(1 for ss in ss_list if ss["id"] in valid_sub_strand_ids),
                "outcomes": len(lo_list),
                "valid_prose_outcomes": sum(1 for lo in lo_list if lo["id"] in valid_outcome_ids),
            }
        )

    return res


def render_markdown_report(result: ValidationResult, snapshot_source: str) -> str:
    grouped = result.issues_by_cause()
    lines: List[str] = [
        "# Grades 3–6 Live Curriculum Validation & Audit Report",
        "",
        f"- **Generated**: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}",
        f"- **Snapshot Source**: `{snapshot_source}` (read-only live Supabase `gvddvgscydjzpqffwxrn`)",
        f"- **Total Issues Found**: **{len(result.issues)}** ({result.error_count} errors, {result.warning_count} warnings)",
        f"- **Fully KICD-Promotable Outcomes Today**: **{len(result.fully_promotable_outcome_ids)}** *(blocked until official KICD page citations replace backfill placeholder)*",
        f"- **Structurally Valid Prose Outcomes (ready once cited)**: **{len(result.structurally_valid_outcome_ids)} / 578** across **{len(result.structurally_valid_sub_strand_ids)} / 360** sub-strands and **{len(result.structurally_valid_strand_ids)} / 142** strands",
        "",
        "---",
        "",
        "## 1. Per-Grade Summary",
        "",
        "| Grade | LAs | Strands (Structurally Valid) | Sub-Strands (Structurally Valid) | Outcomes (Valid Prose) | KICD Citation Verified |",
        "|---|---:|---:|---:|---:|---:|",
    ]

    for g in result.counts_by_grade:
        lines.append(
            f"| **{g['grade_id']}** | {g['learning_areas']} | {g['strands']} ({g['valid_strands']}) | {g['sub_strands']} ({g['valid_sub_strands']}) | {g['outcomes']} ({g['valid_prose_outcomes']}) | {g['kicd_verified_outcomes']} |"
        )

    lines.extend(
        [
            "",
            "---",
            "",
            "## 2. Per-Learning-Area Breakdown (All 38 Grade Learning Areas)",
            "",
            "| Grade | GLA ID | Code | Learning Area | Strands (Valid) | Sub-Strands (Valid) | Outcomes (Valid Prose) |",
            "|---|---|---|---|---:|---:|---:|",
        ]
    )

    for row in result.counts_by_learning_area:
        lines.append(
            f"| {row['grade_id']} | `{row['gla_id']}` | `{row['code']}` | {row['name']} | {row['strands']} ({row['valid_strands']}) | {row['sub_strands']} ({row['valid_sub_strands']}) | {row['outcomes']} ({row['valid_prose_outcomes']}) |"
        )

    lines.extend(
        [
            "",
            "---",
            "",
            "## 3. Validation Failures Summary by Cause",
            "",
            "| Cause | Severity | Affected Rows | Summary |",
            "|---|---|---:|---|",
        ]
    )

    cause_descriptions = {
        "UNVERIFIED_SOURCE_REFERENCE": "Row carries backfill placeholder `Backfilled from Jifuno Grades 3-6 registry (pending KICD page citation)` instead of an official KICD design/page citation.",
        "EMPTY_SUB_STRAND_NO_OUTCOMES": "Sub-strand has 0 learning outcomes (2 in G4, 40 in G5, 102 in G6).",
        "MALFORMED_OUTCOME_DESCRIPTION": "Learning outcome `description` echoes its own internal ID (e.g. `lo-g3-cr-u1-01`) instead of prose.",
        "SUB_STRAND_ALL_OUTCOMES_MALFORMED": "Sub-strand has outcomes attached, but 100% of its outcomes are malformed ID echoes.",
        "STRAND_NO_USABLE_SUB_STRANDS": "Strand has sub-strands attached, but none of those sub-strands have valid prose outcomes.",
        "MISSING_RELIGIOUS_STREAM": "CRE / IRE / HRE `learning_areas` row has `religious_stream = NULL`.",
        "NAMING_CONVENTION_MISMATCH": "Inconsistent code prefix (`LA-G3-*` vs `LA-*-G4`) or Upper Primary title mismatch (`Creative Activities` in G4 vs `Creative Arts and Sports` in G5–6).",
        "EMPTY_STRAND_NO_SUB_STRANDS": "Strand has 0 child sub-strands in `public.sub_strands`.",
        "ORPHAN_STRAND": "Strand references missing `grade_learning_areas` parent.",
        "ORPHAN_SUB_STRAND": "Sub-strand references missing `strands` parent.",
        "ORPHAN_OUTCOME": "Learning outcome references missing `sub_strands` parent.",
        "PARENT_GRADE_LA_MISMATCH": "Strand `(grade_id, learning_area_id)` disagrees with its parent `grade_learning_areas`.",
        "DUPLICATE_ENTRY": "Duplicate normalised title/description within the same parent scope.",
    }

    for cause, items in sorted(grouped.items(), key=lambda kv: (-len(kv[1]), kv[0])):
        sev = items[0].severity
        desc = cause_descriptions.get(cause, "")
        lines.append(f"| `{cause}` | {sev} | **{len(items)}** | {desc} |")

    lines.extend(
        [
            "",
            "---",
            "",
            "## 4. Complete List of Failing Rows Grouped by Cause",
            "",
        ]
    )

    for cause, items in sorted(grouped.items(), key=lambda kv: (-len(kv[1]), kv[0])):
        lines.append(f"### `{cause}` ({len(items)} rows)")
        lines.append("")
        if cause == "UNVERIFIED_SOURCE_REFERENCE":
            by_table: Dict[str, List[ValidationIssue]] = collections.defaultdict(list)
            for it in items:
                by_table[it.table].append(it)
            lines.append(
                "All **1,156** backfilled Grades 3–6 rows currently share `source_reference = 'Backfilled from Jifuno Grades 3-6 registry (pending KICD page citation)'`. Every affected row ID by table:"
            )
            lines.append("")
            for tbl in [
                "learning_areas",
                "grade_learning_areas",
                "strands",
                "sub_strands",
                "learning_outcomes",
            ]:
                if tbl in by_table:
                    ids_csv = ", ".join(f"`{x.row_id}`" for x in by_table[tbl])
                    lines.append(f"- **`{tbl}` ({len(by_table[tbl])} rows)**: {ids_csv}")
            lines.append("")
        else:
            lines.append("| Table | Grade | Row ID | Detail |")
            lines.append("|---|---|---|---|")
            for it in items:
                safe_detail = it.detail.replace("|", "\\|")
                lines.append(f"| `{it.table}` | `{it.grade_id}` | `{it.row_id}` | {safe_detail} |")
            lines.append("")

    return "\n".join(lines).rstrip() + "\n"


def main(argv: List[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Validate Grades 3-6 curriculum snapshot.")
    parser.add_argument("--snapshot", type=Path, default=DEFAULT_SNAPSHOT)
    parser.add_argument("--report", type=Path, default=DEFAULT_REPORT)
    parser.add_argument("--json", action="store_true", help="Print JSON summary to stdout")
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Exit with code 1 if any validation errors exist",
    )
    args = parser.parse_args(argv)

    if not args.snapshot.exists():
        print(f"Snapshot not found: {args.snapshot}", file=sys.stderr)
        return 2

    snapshot = json.loads(args.snapshot.read_text(encoding="utf-8"))
    result = validate_snapshot(snapshot)

    try:
        rel_snap = args.snapshot.resolve().relative_to(REPO_ROOT).as_posix()
    except ValueError:
        rel_snap = str(args.snapshot)

    report_md = render_markdown_report(result, rel_snap)
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(report_md, encoding="utf-8")

    if args.json:
        summary = {
            "snapshot": rel_snap,
            "report": str(args.report),
            "totalIssues": len(result.issues),
            "errorCount": result.error_count,
            "warningCount": result.warning_count,
            "structurallyValidStrands": len(result.structurally_valid_strand_ids),
            "structurallyValidSubStrands": len(result.structurally_valid_sub_strand_ids),
            "structurallyValidOutcomes": len(result.structurally_valid_outcome_ids),
            "fullyPromotableOutcomes": len(result.fully_promotable_outcome_ids),
            "causes": {k: len(v) for k, v in result.issues_by_cause().items()},
        }
        print(json.dumps(summary, indent=2))
    else:
        print("=== Grades 3-6 Curriculum Validation Complete ===")
        print(f"Report written to: {args.report}")
        print(f"Issues:            {len(result.issues)} ({result.error_count} errors, {result.warning_count} warnings)")
        print(
            f"Structurally OK:   {len(result.structurally_valid_strand_ids)}/142 strands, "
            f"{len(result.structurally_valid_sub_strand_ids)}/360 sub-strands, "
            f"{len(result.structurally_valid_outcome_ids)}/578 outcomes"
        )
        print(f"KICD-Promotable:   {len(result.fully_promotable_outcome_ids)}/578 outcomes")

    if args.strict and result.error_count > 0:
        return 1
    return 0




# --- Compatibility exports for test/curriculum/test_validate_grades_3_6.py ---
TARGET_GRADES = {"grade-3", "grade-4", "grade-5", "grade-6"}
PLACEHOLDER_CITATION_RE = re.compile(
    r"(pending\s+kicd|todo|backfilled|legacy|unverified|placeholder|tbd)", re.I
)
VALID_PAGE_CITATION_RE = re.compile(r"\bp\.\s*\d+\b|\bpage\s+\d+\b", re.I)

# Expected Upper Primary (Grades 4-6) canonical learning area names where naming drift occurs
UPPER_PRIMARY_GRADES = {"grade-4", "grade-5", "grade-6"}
CANONICAL_SUBJECT_GROUPS = {
    "creative": {"Creative Activities", "Creative Arts and Sports"},
}


def normalize_cbe_database(raw: dict) -> dict:
    """Normalize either data/cbe_database.json (camelCase flat arrays) or snake_case relational export."""
    if "strands" in raw and "sub_strands" in raw and "learning_outcomes" in raw:
        return raw

    default_ref = "Backfilled from Jifuno Grades 3-6 registry (pending KICD page citation)"
    raw_las = raw.get("learningAreas", [])
    raw_strands = raw.get("strands", [])
    raw_subs = raw.get("subStrands", [])
    raw_outcomes = raw.get("learningOutcomes", [])

    la_grade_map = {la["id"]: la.get("gradeId", "") for la in raw_las}
    strand_la_map = {st["id"]: st.get("learningAreaId", "") for st in raw_strands}
    strand_grade_map = {st["id"]: la_grade_map.get(st.get("learningAreaId", ""), "") for st in raw_strands}
    sub_strand_map = {ss["id"]: ss.get("strandId", "") for ss in raw_subs}

    learning_areas = []
    grade_learning_areas = []
    for la in raw_las:
        gid = la.get("gradeId", "")
        if gid not in TARGET_GRADES:
            continue
        learning_areas.append(
            {
                "id": la["id"],
                "grade_id": gid,
                "code": la.get("code") or la["id"].upper(),
                "name": la.get("name", ""),
                "source_reference": la.get("sourceReference") or la.get("source_reference") or default_ref,
            }
        )
        grade_learning_areas.append(
            {
                "id": f"gla-{gid}-{la['id']}",
                "grade_id": gid,
                "learning_area_id": la["id"],
            }
        )

    strands = []
    for st in raw_strands:
        la_id = st.get("learningAreaId", "")
        gid = la_grade_map.get(la_id, "")
        if gid not in TARGET_GRADES:
            continue
        strands.append(
            {
                "id": st["id"],
                "grade_id": gid,
                "learning_area_id": la_id,
                "title": st.get("title") or st.get("name") or "",
                "source_reference": st.get("sourceReference") or st.get("source_reference") or default_ref,
            }
        )

    sub_strands = []
    for ss in raw_subs:
        st_id = ss.get("strandId", "")
        la_id = ss.get("learningAreaId") or strand_la_map.get(st_id, "")
        gid = la_grade_map.get(la_id) or strand_grade_map.get(st_id, "")
        if gid not in TARGET_GRADES:
            continue
        sub_strands.append(
            {
                "id": ss["id"],
                "grade_id": gid,
                "learning_area_id": la_id,
                "strand_id": st_id,
                "title": ss.get("title") or ss.get("name") or "",
                "source_reference": ss.get("sourceReference") or ss.get("source_reference") or default_ref,
            }
        )

    learning_outcomes = []
    for lo in raw_outcomes:
        ss_id = lo.get("subStrandId", "")
        st_id = sub_strand_map.get(ss_id, "")
        la_id = strand_la_map.get(st_id, "")
        gid = strand_grade_map.get(st_id, "")
        if gid not in TARGET_GRADES:
            continue
        learning_outcomes.append(
            {
                "id": lo["id"],
                "grade_id": gid,
                "learning_area_id": la_id,
                "strand_id": st_id,
                "sub_strand_id": ss_id,
                "code": lo.get("code") or lo["id"],
                "description": lo.get("outcomeText") or lo.get("description") or "",
                "source_reference": lo.get("sourceReference") or lo.get("source_reference") or default_ref,
            }
        )

    return {
        "learning_areas": learning_areas,
        "grade_learning_areas": grade_learning_areas,
        "strands": strands,
        "sub_strands": sub_strands,
        "learning_outcomes": learning_outcomes,
    }


def has_verified_kicd_citation(source_ref: str | None) -> bool:
    if not source_ref or not str(source_ref).strip():
        return False
    s = str(source_ref).strip()
    if PLACEHOLDER_CITATION_RE.search(s):
        return False
    return bool(VALID_PAGE_CITATION_RE.search(s))


def validate_dataset(data: dict) -> dict:
    """Run all hierarchy, traceability, naming, completeness, and duplicate checks."""
    las = data.get("learning_areas", [])
    glas = data.get("grade_learning_areas", [])
    strands = data.get("strands", [])
    sub_strands = data.get("sub_strands", [])
    outcomes = data.get("learning_outcomes", [])

    la_by_id = {x["id"]: x for x in las}
    gla_pairs = {(g["grade_id"], g["learning_area_id"]) for g in glas}
    strand_by_id = {s["id"]: s for s in strands}
    sub_by_id = {ss["id"]: ss for ss in sub_strands}

    subs_by_strand = defaultdict(list)
    for ss in sub_strands:
        subs_by_strand[ss.get("strand_id")].append(ss)

    outcomes_by_sub = defaultdict(list)
    for lo in outcomes:
        outcomes_by_sub[lo.get("sub_strand_id")].append(lo)

    failures_by_cause: dict[str, list[dict]] = defaultdict(list)

    # 1. Hierarchy integrity — orphans & empty parents
    for st in strands:
        if (st.get("grade_id"), st.get("learning_area_id")) not in gla_pairs and st.get("learning_area_id") not in la_by_id:
            failures_by_cause["ORPHAN_STRAND"].append(
                {"table": "strands", "id": st["id"], "grade_id": st.get("grade_id"), "detail": f"Missing parent learning area '{st.get('learning_area_id')}'"}
            )
        if not subs_by_strand.get(st["id"]):
            failures_by_cause["STRAND_WITHOUT_SUB_STRANDS"].append(
                {"table": "strands", "id": st["id"], "grade_id": st.get("grade_id"), "detail": f"{st.get('learning_area_id')} — '{st.get('title')}' has 0 sub-strands"}
            )

    for ss in sub_strands:
        if ss.get("strand_id") not in strand_by_id:
            failures_by_cause["ORPHAN_SUB_STRAND"].append(
                {"table": "sub_strands", "id": ss["id"], "grade_id": ss.get("grade_id"), "detail": f"Missing parent strand '{ss.get('strand_id')}'"}
            )
        if not outcomes_by_sub.get(ss["id"]):
            parent_st = strand_by_id.get(ss.get("strand_id"), {})
            failures_by_cause["SUB_STRAND_WITHOUT_OUTCOMES"].append(
                {
                    "table": "sub_strands",
                    "id": ss["id"],
                    "grade_id": ss.get("grade_id") or parent_st.get("grade_id"),
                    "detail": f"{ss.get('learning_area_id') or parent_st.get('learning_area_id')} / {ss.get('strand_id')} — '{ss.get('title')}' has 0 learning outcomes",
                }
            )

    for lo in outcomes:
        if lo.get("sub_strand_id") not in sub_by_id:
            failures_by_cause["ORPHAN_OUTCOME"].append(
                {"table": "learning_outcomes", "id": lo["id"], "grade_id": lo.get("grade_id"), "detail": f"Missing parent sub_strand '{lo.get('sub_strand_id')}'"}
            )
        desc = str(lo.get("description") or "").strip()
        if len(desc) < 10:
            failures_by_cause["EMPTY_OR_MALFORMED_OUTCOME"].append(
                {"table": "learning_outcomes", "id": lo["id"], "grade_id": lo.get("grade_id"), "detail": f"Description too short/empty: '{desc}'"}
            )

    # 2. Source traceability checks
    for tbl_name, rows in [("strands", strands), ("sub_strands", sub_strands), ("learning_outcomes", outcomes)]:
        for r in rows:
            ref = r.get("source_reference")
            if not ref or not str(ref).strip():
                failures_by_cause["MISSING_SOURCE_REFERENCE"].append(
                    {"table": tbl_name, "id": r["id"], "grade_id": r.get("grade_id"), "detail": "source_reference is NULL or empty"}
                )
            elif not has_verified_kicd_citation(ref):
                failures_by_cause["UNVERIFIED_PLACEHOLDER_CITATION"].append(
                    {"table": tbl_name, "id": r["id"], "grade_id": r.get("grade_id"), "detail": f"Non-KICD/placeholder citation: '{ref}'"}
                )

    # 3. Duplicate detection
    for tbl_name, rows, key_fn in [
        ("strands", strands, lambda r: (r.get("grade_id"), r.get("learning_area_id"), str(r.get("title", "")).strip().lower())),
        ("sub_strands", sub_strands, lambda r: (r.get("strand_id"), str(r.get("title", "")).strip().lower())),
        ("learning_outcomes", outcomes, lambda r: (r.get("sub_strand_id"), str(r.get("description", "")).strip().lower())),
    ]:
        seen_ids = set()
        seen_keys = {}
        for r in rows:
            rid = r["id"]
            if rid in seen_ids:
                failures_by_cause["DUPLICATE_ID"].append(
                    {"table": tbl_name, "id": rid, "grade_id": r.get("grade_id"), "detail": f"Duplicate ID '{rid}'"}
                )
            seen_ids.add(rid)
            k = key_fn(r)
            if k in seen_keys:
                failures_by_cause["DUPLICATE_CONTENT"].append(
                    {"table": tbl_name, "id": rid, "grade_id": r.get("grade_id"), "detail": f"Duplicates '{seen_keys[k]}' on key {k}"}
                )
            else:
                seen_keys[k] = rid

    # 4. Naming & ID convention consistency across Grades 3-6
    upper_creative_names = {}
    for la in las:
        gid = la.get("grade_id", "")
        la_id = la.get("id", "")
        name = la.get("name", "")
        if gid == "grade-3" and not la_id.startswith("la-g3-"):
            failures_by_cause["NAMING_CONVENTION_DRIFT"].append(
                {"table": "learning_areas", "id": la_id, "grade_id": gid, "detail": f"Unexpected Grade 3 ID format: '{la_id}'"}
            )
        if gid in UPPER_PRIMARY_GRADES and la_id.startswith("la-g"):
            failures_by_cause["NAMING_CONVENTION_DRIFT"].append(
                {"table": "learning_areas", "id": la_id, "grade_id": gid, "detail": f"ID convention mismatch with la-*-g4/g5/g6: '{la_id}'"}
            )
        if gid in UPPER_PRIMARY_GRADES and name in CANONICAL_SUBJECT_GROUPS["creative"]:
            upper_creative_names[gid] = (la_id, name)

    if len({v[1] for v in upper_creative_names.values()}) > 1:
        for gid, (la_id, name) in sorted(upper_creative_names.items()):
            if name != "Creative Arts and Sports":
                failures_by_cause["NAMING_CONVENTION_DRIFT"].append(
                    {
                        "table": "learning_areas",
                        "id": la_id,
                        "grade_id": gid,
                        "detail": f"Upper Primary naming drift: '{name}' in {gid} vs 'Creative Arts and Sports' in Grades 5-6",
                    }
                )

    # Per-grade counts
    per_grade = {}
    for gid in sorted(TARGET_GRADES):
        g_las = [x for x in las if x.get("grade_id") == gid]
        g_st = [x for x in strands if x.get("grade_id") == gid]
        g_st_ids = {x["id"] for x in g_st}
        g_ss = [x for x in sub_strands if x.get("strand_id") in g_st_ids]
        g_ss_ids = {x["id"] for x in g_ss}
        g_lo = [x for x in outcomes if x.get("sub_strand_id") in g_ss_ids]
        per_grade[gid] = {
            "learning_areas": len(g_las),
            "strands": len(g_st),
            "sub_strands": len(g_ss),
            "learning_outcomes": len(g_lo),
        }

    total_failures = sum(len(v) for v in failures_by_cause.values())
    promotable_outcomes = [
        lo["id"]
        for lo in outcomes
        if lo.get("sub_strand_id") in sub_by_id
        and len(str(lo.get("description") or "").strip()) >= 10
        and has_verified_kicd_citation(lo.get("source_reference"))
    ]

    return {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "counts": {
            "learning_areas": len(las),
            "strands": len(strands),
            "sub_strands": len(sub_strands),
            "learning_outcomes": len(outcomes),
            "per_grade": per_grade,
        },
        "promotableOutcomeCount": len(promotable_outcomes),
        "totalFailures": total_failures,
        "failureCountsByCause": {k: len(v) for k, v in sorted(failures_by_cause.items())},
        "failuresByCause": dict(sorted(failures_by_cause.items())),
        "passed": total_failures == 0,
    }




if __name__ == "__main__":
    sys.exit(main())
