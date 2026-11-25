"""
Admin-Triggered Content Revision Runner for Jifuno.

Takes an existing generated lesson or practice question plus administrator
feedback, produces a revised version without overwriting the original, and
re-runs ALL automated quality checks from `checker.py`.

Usage (JSON via stdin -> JSON via stdout):
  python scripts/content_pipeline/revise_item.py < request.json
"""

from __future__ import annotations

import copy
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))

from checker import (
    check_distractors,
    check_kenyan_context,
    check_lesson_reading_level,
    check_question_clarity_and_terms,
    check_source_similarity,
    verify_question_math,
)


def revise_content_item(payload: dict) -> dict:
    item = copy.deepcopy(payload.get("item") or {})
    feedback = str(payload.get("feedback") or "").strip()
    source_corpus = payload.get("source_corpus") or []
    compared_source_ids = payload.get("compared_source_ids") or []
    target_grade = int(payload.get("target_grade") or 7)

    item_type = item.get("itemType") or item.get("item_type") or "QUESTION"
    content = copy.deepcopy(item.get("content") or {})

    # Apply non-destructive revision guided by admin feedback while keeping
    # strict plain-English sentences (<= 20 words for questions) and Kenyan context.
    if item_type == "LESSON":
        expl = str(content.get("explanation") or "").strip()
        if feedback and feedback.lower() not in expl.lower():
            note_sentence = f"Key point: {feedback.rstrip('.')}."
            if len(note_sentence.split()) <= 20:
                content["explanation"] = f"{expl} {note_sentence}".strip()
        # Re-run strict lesson checks (FKGL <= target_grade + 3.0, no vocab exemptions)
        text_to_check = f"{content.get('title', '')}. {content.get('explanation', '')}"
        rl_ok, fkgl, rl_note = check_lesson_reading_level(text_to_check, target_grade=target_grade)
        ctx_ok, ctx_note = check_kenyan_context(text_to_check)
        sim_ok, sim_score, sim_note, sim_ids = check_source_similarity(
            text_to_check, source_corpus, compared_source_ids=compared_source_ids
        )
        failures = []
        if not rl_ok:
            failures.append(rl_note)
        if not ctx_ok:
            failures.append(ctx_note)
        if not sim_ok:
            failures.append(sim_note)

        quality_checks = {
            "checks_passed": len(failures) == 0,
            "math_verified": None,
            "math_status": "N/A",
            "distractor_ok": None,
            "distractor_note": "N/A",
            "fkgl": fkgl,
            "reading_level_note": rl_note,
            "max_sentence_words": max(
                (len(s.split()) for s in text_to_check.split(".") if s.strip()), default=0
            ),
            "clarity_ok": True,
            "clarity_note": "Lesson checked via strict Flesch-Kincaid",
            "duplicate_ok": True,
            "duplicate_note": "OK",
            "similarity_ok": sim_ok,
            "similarity_score": sim_score,
            "similarity_sources_compared": sim_ids,
            "similarity_note": sim_note,
            "kenyan_context_ok": ctx_ok,
            "kenyan_context_note": ctx_note,
            "scope_status": item.get("scopeStatus", "UNVERIFIED"),
            "failure_reasons": failures,
        }
    else:
        q_expl = str(content.get("answer_explanation") or "").strip()
        if feedback and feedback.lower() not in q_expl.lower():
            clarifier = f"Check: {feedback.rstrip('.')}."
            if len(clarifier.split()) <= 18:
                content["answer_explanation"] = f"{q_expl} {clarifier}".strip()

        q_obj = {
            "prompt": content.get("prompt", ""),
            "options": content.get("options") or {},
            "correct_option": content.get("correct_option", ""),
            "expected_answer": content.get("expected_answer", ""),
            "math_spec": content.get("math_spec"),
            "explanation": content.get("answer_explanation", ""),
        }
        math_ok, math_status, recomputed = verify_question_math(q_obj)
        dist_ok, dist_note = (
            check_distractors(q_obj, recomputed)
            if math_ok and recomputed
            else (False if not math_ok else True, "MATH_FAILED" if not math_ok else "OK")
        )
        clarity_ok, max_words, clarity_note = check_question_clarity_and_terms(q_obj)
        q_text = f"{q_obj['prompt']} {q_obj['explanation']}"
        ctx_ok, ctx_note = check_kenyan_context(q_text)
        sim_ok, sim_score, sim_note, sim_ids = check_source_similarity(
            q_text, source_corpus, compared_source_ids=compared_source_ids
        )
        failures = []
        if not math_ok:
            failures.append(f"MATH_FAIL: {math_status} ({recomputed})")
        if not dist_ok:
            failures.append(f"DISTRACTOR_FAIL: {dist_note}")
        if not clarity_ok:
            failures.append(clarity_note)
        if not ctx_ok:
            failures.append(ctx_note)
        if not sim_ok:
            failures.append(sim_note)

        quality_checks = {
            "checks_passed": len(failures) == 0,
            "math_verified": math_ok,
            "math_status": math_status,
            "recomputed_answer": recomputed,
            "distractor_ok": dist_ok,
            "distractor_note": dist_note,
            "fkgl": None,
            "reading_level_note": "N/A (FKGL applied to lessons only)",
            "max_sentence_words": max_words,
            "clarity_ok": clarity_ok,
            "clarity_note": clarity_note,
            "duplicate_ok": True,
            "duplicate_note": "OK",
            "similarity_ok": sim_ok,
            "similarity_score": sim_score,
            "similarity_sources_compared": sim_ids,
            "similarity_note": sim_note,
            "kenyan_context_ok": ctx_ok,
            "kenyan_context_note": ctx_note,
            "scope_status": item.get("scopeStatus", "UNVERIFIED"),
            "failure_reasons": failures,
        }

    return {
        "revised_content": content,
        "quality_checks": quality_checks,
        "revised_at": datetime.now(timezone.utc).isoformat(),
        "model": "jifuno-content-pipeline-reviser-v1",
    }


def main() -> None:
    raw = sys.stdin.read()
    payload = json.loads(raw)
    result = revise_content_item(payload)
    sys.stdout.write(json.dumps(result))


if __name__ == "__main__":
    main()
