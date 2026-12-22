"""
Phase B: Subject-Aware 13-Check Automated Quality Assurance Engine (Checks A–M).

Deterministic quality checks calibrated by CBC stage (Lower Primary, Upper Primary,
Junior School) and subject category (QUANTITATIVE, SCIENCE_TECH, LANGUAGE,
HUMANITIES, CREATIVE_PRACTICAL).

IMPORTANT: Automated QA checks detect structural, mathematical, lexical, and
provenance defects deterministically, but do NOT guarantee perfect educational
or academic accuracy. Every passing item still requires explicit Jifuno Admin
review and separate publication.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from checker import (
    check_distractors,
    check_duplicate,
    check_kenyan_context,
    check_source_similarity,
    compute_flesch_kincaid_grade,
    verify_question_math,
)

ACCURACY_DISCLAIMER = (
    "Automated QA checks detect structural, mathematical, lexical, and provenance defects "
    "deterministically, but do not guarantee perfect educational or academic accuracy. "
    "Human Jifuno Admin review is required before approval and publication."
)

VALID_QUESTION_TYPES = {
    "MULTIPLE_CHOICE",
    "TRUE_FALSE",
    "MATCHING",
    "ORDERING",
    "FILL_BLANK",
    "IMAGE_LABEL",
    "LISTEN_CHOOSE",
    "SCENARIO",
    "NUMBER_ENTRY",
    "READING_COMPREHENSION",
    "WORD_BUILDER",
    "KENYAN_MONEY",
    "SHORT_ANSWER",
    "STRUCTURED",
    "APPLICATION",
    "PROBLEM_SOLVING",
    "PRACTICAL_ACTIVITY",
}

VALID_DIFFICULTIES = {"EASY", "MEDIUM", "HARD", "CHALLENGING"}

STAGE_FKGL_CAPS = {
    "Lower Primary": 5.5,   # Grades 1-3
    "Upper Primary": 8.0,   # Grades 4-6
    "Junior School": 10.0,  # Grades 7-9
}

STAGE_QUESTION_WORD_CAPS = {
    "Lower Primary": 16,
    "Upper Primary": 18,
    "Junior School": 20,
}

BASE_REQUIRED_LESSON_SECTIONS = [
    "lesson_title",
    "grade_and_learning_area",
    "strand_and_sub_strand",
    "learning_objectives",
    "prerequisite_knowledge",
    "introduction",
    "teaching_explanation",
    "kenyan_examples",
    "guided_practice",
    "independent_practice",
    "summary",
    "assessment_questions",
    "correct_answers",
    "answer_explanations",
]


def classify_subject_category(learning_area_code: str, learning_area_name: str = "") -> str:
    probe = f"{learning_area_code} {learning_area_name}".upper()
    if any(k in probe for k in ("MATH", "NUMERACY")):
        return "QUANTITATIVE"
    if any(k in probe for k in ("SCI", "TECH", "AGRI", "ENV", "PRE_TECH")):
        return "SCIENCE_TECH"
    if any(k in probe for k in ("ENG", "KIS", "ARAB", "FRE", "GER", "MAND", "INDIG", "LANG")):
        return "LANGUAGE"
    if any(k in probe for k in ("CAS", "CREATIVE", "ART", "SPORT", "MUSIC")):
        return "CREATIVE_PRACTICAL"
    return "HUMANITIES"


def get_required_lesson_sections(subject_category: str, stage: str = "Upper Primary") -> list[str]:
    """Return subject- and stage-adapted required sections (no unnecessary padding)."""
    sections = list(BASE_REQUIRED_LESSON_SECTIONS)
    if subject_category in ("QUANTITATIVE", "SCIENCE_TECH"):
        sections.append("worked_examples")
    if subject_category in ("SCIENCE_TECH", "CREATIVE_PRACTICAL") or stage == "Lower Primary":
        sections.append("practical_activities")
    return sections


def stage_for_grade(grade_id: str) -> str:
    m = re.search(r"(\d+)", grade_id or "")
    g = int(m.group(1)) if m else 7
    if g <= 3:
        return "Lower Primary"
    if g <= 6:
        return "Upper Primary"
    return "Junior School"


# --- Check A: Curriculum Alignment ---
def check_a_curriculum_alignment(item: dict) -> tuple[bool, str]:
    scope_status = item.get("curriculum_verification_status") or item.get("scope_status") or "UNVERIFIED"
    is_supp = bool(item.get("is_supplementary", False))
    outcome_id = item.get("outcome_id")
    outcome_stmt = item.get("outcome_statement")

    # Never label OER-derived or unverified scope as KICD_VERIFIED
    if scope_status == "KICD_VERIFIED" and (
        item.get("provenance", {}).get("scope_use_only") or is_supp
    ):
        return False, "ALIGNMENT_FAIL: OER or supplementary scope cannot be labelled KICD_VERIFIED"

    if not item.get("grade_id") or not item.get("learning_area_code"):
        return False, "ALIGNMENT_FAIL: missing grade_id or learning_area_code"

    if not is_supp and (not outcome_id or not outcome_stmt):
        return False, "ALIGNMENT_FAIL: non-supplementary item missing exact learning outcome mapping"

    if is_supp and not item.get("supplementary_disclaimer"):
        return False, "ALIGNMENT_FAIL: supplementary content must carry explicit supplementary_disclaimer"

    return True, f"OK ({scope_status}{', SUPPLEMENTARY' if is_supp else ''})"


# --- Check B: Factual Accuracy (Deterministic Sanity) ---
def check_b_factual_sanity(item: dict) -> tuple[bool, str]:
    text = _collect_item_text(item)
    if re.search(r"\b(TBD|TODO|FIXME|LOREM IPSUM|PLACEHOLDER)\b", text, re.IGNORECASE):
        return False, "FACTUAL_FAIL: placeholder text detected"
    if re.search(r"-\d+\s*(kg|grams?|metres?|km|litres?)\b", text, re.IGNORECASE):
        return False, "FACTUAL_FAIL: impossible negative physical magnitude (mass/distance/volume)"
    return True, "OK (deterministic sanity passed; human admin review still required)"


# --- Check C: Mathematical Verification (Subject-Aware) ---
def check_c_math_verification(item: dict, subject_category: str) -> tuple[bool, str, str]:
    if item.get("item_type") != "QUESTION":
        return True, "SKIPPED_LESSON", ""
    if subject_category not in ("QUANTITATIVE", "SCIENCE_TECH"):
        return True, f"SKIPPED_NON_QUANTITATIVE ({subject_category})", ""
    if not item.get("math_spec"):
        return True, "NO_MATH_SPEC", ""
    return verify_question_math(item)


# --- Check D: Answer-Key Verification ---
def check_d_answer_key(item: dict) -> tuple[bool, str]:
    if item.get("item_type") == "LESSON":
        answers = item.get("correct_answers") or []
        questions = item.get("assessment_questions") or []
        if not answers or len(answers) != len(questions):
            return False, "ANSWER_KEY_FAIL: lesson correct_answers count must match assessment_questions"
        return True, "OK"

    qtype = item.get("question_type", "")
    if qtype not in VALID_QUESTION_TYPES:
        return False, f"ANSWER_KEY_FAIL: invalid question_type '{qtype}'"
    if item.get("difficulty") not in VALID_DIFFICULTIES:
        return False, f"ANSWER_KEY_FAIL: invalid difficulty '{item.get('difficulty')}'"
    if not str(item.get("expected_answer") or "").strip():
        return False, "ANSWER_KEY_FAIL: missing expected_answer"

    if qtype == "MULTIPLE_CHOICE":
        opts = item.get("options") or {}
        correct = item.get("correct_option", "")
        if len(opts) < 3 or correct not in opts:
            return False, "ANSWER_KEY_FAIL: MCQ requires >= 3 options and valid correct_option"
    elif qtype in ("STRUCTURED", "APPLICATION", "PROBLEM_SOLVING", "PRACTICAL_ACTIVITY"):
        guide = item.get("marking_guide") or item.get("solution_steps") or item.get("observation_rubric")
        if not guide:
            return False, f"ANSWER_KEY_FAIL: {qtype} requires marking_guide, solution_steps, or observation_rubric"

    return True, "OK"


# --- Check E: Distractor Equivalence ---
def check_e_distractor_equivalence(item: dict, recomputed: str) -> tuple[bool, str]:
    if item.get("item_type") != "QUESTION" or item.get("question_type") != "MULTIPLE_CHOICE":
        return True, "SKIPPED_NOT_MCQ"
    target = recomputed or str(item.get("expected_answer") or "")
    return check_distractors(item, target)


# --- Check F: Duplicate Detection ---
def check_f_duplicate(item: dict, batch_seen: list[str], existing_app_corpus: list[str]) -> tuple[bool, str]:
    text = item.get("lesson_title") if item.get("item_type") == "LESSON" else item.get("prompt", "")
    return check_duplicate(str(text or ""), batch_seen, existing_app_corpus)


# --- Check G: Readability & Age Appropriateness ---
def check_g_readability(item: dict) -> tuple[bool, float | None, str]:
    stage = stage_for_grade(item.get("grade_id", "grade-7"))
    if item.get("item_type") != "LESSON":
        return True, None, "N/A (FKGL applied to lessons only; questions checked in Check I)"
    text = f"{item.get('lesson_title', '')}. {item.get('introduction', '')} {item.get('teaching_explanation', '')}"
    fkgl, max_words = compute_flesch_kincaid_grade(text)
    cap = STAGE_FKGL_CAPS[stage]
    if fkgl > cap:
        return False, fkgl, f"READABILITY_FAIL: FKGL {fkgl} > {cap} for {stage}"
    if max_words > 26:
        return False, fkgl, f"READABILITY_FAIL: lesson sentence {max_words} words > 26"
    return True, fkgl, f"OK (FKGL {fkgl} <= {cap} for {stage})"


# --- Check H: Kenyan Contextual Relevance ---
def check_h_kenyan_context(item: dict) -> tuple[bool, str]:
    return check_kenyan_context(_collect_item_text(item))


# --- Check I: Question Clarity ---
def check_i_question_clarity(item: dict) -> tuple[bool, int | None, str]:
    if item.get("item_type") != "QUESTION":
        return True, None, "SKIPPED_LESSON"
    stage = stage_for_grade(item.get("grade_id", "grade-7"))
    cap = STAGE_QUESTION_WORD_CAPS[stage]
    combined = f"{item.get('prompt', '')} {item.get('explanation', '')}"
    sents = [s.strip() for s in re.split(r"(?:\.(?!\d)|[!?])+", combined) if s.strip()]
    longest = max((len(re.findall(r"[A-Za-z0-9]+", s)) for s in sents), default=0)
    if longest > cap:
        return False, longest, f"CLARITY_FAIL: sentence {longest} words > {cap} for {stage}"
    return True, longest, f"OK (max {longest} <= {cap} words)"


# --- Check J: Pedagogical Quality ---
def check_j_pedagogical_quality(item: dict) -> tuple[bool, str]:
    if item.get("item_type") == "LESSON":
        expl_words = len(re.findall(r"[A-Za-z]+", str(item.get("teaching_explanation") or "")))
        if expl_words < 20:
            return False, f"PEDAGOGY_FAIL: teaching_explanation too brief ({expl_words} words < 20)"
        return True, "OK"

    expl = str(item.get("explanation") or "").strip()
    expl_words = len(re.findall(r"[A-Za-z0-9]+", expl))
    if expl_words < 7:
        return False, f"PEDAGOGY_FAIL: explanation too short ({expl_words} words < 7)"
    if re.fullmatch(r"the (correct )?answer is [a-d0-9]+\.?", expl.lower()):
        return False, "PEDAGOGY_FAIL: tautological explanation"
    return True, "OK"


# --- Check K: Source Provenance ---
def check_k_provenance(item: dict) -> tuple[bool, str]:
    prov = item.get("provenance") or {}
    required = ("source_ids", "scope_use_only", "licence", "author_type", "generation_date", "model", "status")
    missing = [k for k in required if k not in prov]
    if missing:
        return False, f"PROVENANCE_FAIL: missing fields {missing}"
    if prov.get("status") != "DRAFT":
        return False, f"PROVENANCE_FAIL: generated item must start in DRAFT (got {prov.get('status')})"
    if prov.get("reviewer") is not None:
        return False, "PROVENANCE_FAIL: generated item must have reviewer=None"
    return True, "OK"


# --- Check L: Copyright & Licensing Compliance ---
def check_l_copyright_and_similarity(
    item: dict, source_corpus: list[str], compared_source_ids: list[str]
) -> tuple[bool, float, str]:
    prov = item.get("provenance") or {}
    lic = str(prov.get("licence") or "").upper()
    if any(bad in lic for bad in ("PROPRIETARY", "ALL_RIGHTS_RESERVED", "COPYRIGHTED_COPY")):
        return False, 1.0, f"COPYRIGHT_FAIL: disallowed licence '{lic}'"
    ok, score, note, _ = check_source_similarity(
        _collect_item_text(item), source_corpus, compared_source_ids=compared_source_ids
    )
    return ok, score, note


# --- Check M: Content Completeness ---
def check_m_completeness(item: dict, subject_category: str) -> tuple[bool, str]:
    if item.get("item_type") != "LESSON":
        for field in ("prompt", "expected_answer", "explanation", "question_type", "difficulty"):
            if not item.get(field):
                return False, f"COMPLETENESS_FAIL: question missing '{field}'"
        return True, "OK"

    stage = stage_for_grade(item.get("grade_id", "grade-7"))
    required = get_required_lesson_sections(subject_category, stage)
    missing = [sec for sec in required if not item.get(sec)]
    if missing:
        return False, f"COMPLETENESS_FAIL: lesson missing required sections {missing} for {subject_category}/{stage}"
    return True, f"OK ({len(required)} required sections present)"


def _collect_item_text(item: dict) -> str:
    if item.get("item_type") == "LESSON":
        parts = [
            str(item.get("lesson_title") or ""),
            str(item.get("introduction") or ""),
            str(item.get("teaching_explanation") or ""),
            " ".join(str(x) for x in (item.get("kenyan_examples") or [])),
            " ".join(str(x) for x in (item.get("summary") or [])),
        ]
        return " ".join(parts)
    return f"{item.get('scenario_context', '')} {item.get('prompt', '')} {item.get('explanation', '')}".strip()


def run_all_13_checks(
    item: dict,
    source_corpus: list[str] | None = None,
    compared_source_ids: list[str] | None = None,
    batch_seen: list[str] | None = None,
    existing_app_corpus: list[str] | None = None,
) -> dict:
    """Execute all 13 subject-aware checks (A–M) and return full diagnostic report."""
    subject_category = classify_subject_category(
        str(item.get("learning_area_code") or ""),
        str(item.get("learning_area_name") or ""),
    )

    a_ok, a_note = check_a_curriculum_alignment(item)
    b_ok, b_note = check_b_factual_sanity(item)
    c_ok, c_status, c_recomp = check_c_math_verification(item, subject_category)
    d_ok, d_note = check_d_answer_key(item)
    e_ok, e_note = check_e_distractor_equivalence(item, c_recomp)
    f_ok, f_note = check_f_duplicate(item, batch_seen or [], existing_app_corpus or [])
    g_ok, g_fkgl, g_note = check_g_readability(item)
    h_ok, h_note = check_h_kenyan_context(item)
    i_ok, i_max_words, i_note = check_i_question_clarity(item)
    j_ok, j_note = check_j_pedagogical_quality(item)
    k_ok, k_note = check_k_provenance(item)
    l_ok, l_score, l_note = check_l_copyright_and_similarity(
        item, source_corpus or [], compared_source_ids or []
    )
    m_ok, m_note = check_m_completeness(item, subject_category)

    results = {
        "A_curriculum_alignment": {"passed": a_ok, "note": a_note},
        "B_factual_accuracy": {"passed": b_ok, "note": b_note},
        "C_math_verification": {"passed": c_ok, "note": f"{c_status}{f' ({c_recomp})' if c_recomp else ''}", "recomputed": c_recomp},
        "D_answer_key": {"passed": d_ok, "note": d_note},
        "E_distractor_equivalence": {"passed": e_ok, "note": e_note},
        "F_duplicate_detection": {"passed": f_ok, "note": f_note},
        "G_readability": {"passed": g_ok, "fkgl": g_fkgl, "note": g_note},
        "H_kenyan_context": {"passed": h_ok, "note": h_note},
        "I_question_clarity": {"passed": i_ok, "max_sentence_words": i_max_words, "note": i_note},
        "J_pedagogical_quality": {"passed": j_ok, "note": j_note},
        "K_source_provenance": {"passed": k_ok, "note": k_note},
        "L_copyright_similarity": {"passed": l_ok, "similarity_score": l_score, "sources_compared": compared_source_ids or [], "note": l_note},
        "M_content_completeness": {"passed": m_ok, "note": m_note},
    }

    failures = [f"{code}: {res['note']}" for code, res in results.items() if not res["passed"]]
    return {
        "subject_category": subject_category,
        "checks": results,
        "passed": len(failures) == 0,
        "failure_reasons": failures,
        "accuracy_disclaimer": ACCURACY_DISCLAIMER,
    }
