#!/usr/bin/env python3
"""
Jifuno Content-Generation Pipeline Runner (First Slice: Grade 7 Mathematics — Strand: Numbers).

Exports:
  - docs/content/generated/grade-7/mathematics/scope.json
  - docs/content/generated/grade-7/mathematics/lessons-and-questions.json
  - docs/content/generated/grade-7/mathematics/teacher-review.csv
  - docs/content/generated/grade-7/mathematics/pipeline-report.md

Zero writes to live Supabase. Nothing is published without human review.
"""

import csv
import json
import sys
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[1]
sys.path.insert(0, str(SCRIPT_DIR))

import checker  # noqa: E402
import generator  # noqa: E402
import scope_extractor  # noqa: E402


def write_teacher_review_csv(out_path: Path, lessons: list[dict], questions: list[dict]):
    headers = [
        "item_id",
        "item_type",
        "grade_id",
        "strand",
        "topic_title",
        "scope_status",
        "scope_use_only",
        "prompt_or_title",
        "options",
        "correct_answer",
        "explanation",
        "math_recomputed",
        "distractor_check",
        "similarity_score",
        "similarity_sources_compared",
        "fk_grade_level",
        "max_sentence_words",
        "kenyan_context_ok",
        "author_type",
        "status",
        "teacher_verdict",
        "reviewer_notes",
    ]
    rows = []
    for les in lessons:
        rows.append(
            {
                "item_id": les["item_id"],
                "item_type": "LESSON",
                "grade_id": les["grade_id"],
                "strand": les["strand"],
                "topic_title": les["topic_title"],
                "scope_status": les["scope_status"],
                "scope_use_only": les["provenance"]["scope_use_only"],
                "prompt_or_title": les["title"],
                "options": f"Worked example: {les['worked_example']['problem']}",
                "correct_answer": les["worked_example"]["answer"],
                "explanation": les["explanation"],
                "math_recomputed": les["checks"]["math_recomputed"],
                "distractor_check": les["checks"]["distractor_check"],
                "similarity_score": les["checks"]["similarity_score"],
                "similarity_sources_compared": ";".join(les["checks"]["similarity_sources_compared"]),
                "fk_grade_level": les["checks"]["fk_grade_level"],
                "max_sentence_words": les["checks"]["max_sentence_words"],
                "kenyan_context_ok": les["checks"]["kenyan_context_ok"],
                "author_type": les["provenance"]["author_type"],
                "status": les["provenance"]["status"],
                "teacher_verdict": "PENDING",
                "reviewer_notes": "",
            }
        )
    for q in questions:
        opts = " | ".join(f"{k}: {v}" for k, v in q["options"].items())
        ans = f"{q['correct_option']} ({q['options'][q['correct_option']]})"
        rows.append(
            {
                "item_id": q["item_id"],
                "item_type": "QUESTION",
                "grade_id": q["grade_id"],
                "strand": q["strand"],
                "topic_title": q["topic_title"],
                "scope_status": q["scope_status"],
                "scope_use_only": q["provenance"]["scope_use_only"],
                "prompt_or_title": q["prompt"],
                "options": opts,
                "correct_answer": ans,
                "explanation": q["explanation"],
                "math_recomputed": q["checks"]["math_recomputed"],
                "distractor_check": q["checks"]["distractor_check"],
                "similarity_score": q["checks"]["similarity_score"],
                "similarity_sources_compared": ";".join(q["checks"]["similarity_sources_compared"]),
                "fk_grade_level": q["checks"]["fk_grade_level"],
                "max_sentence_words": q["checks"]["max_sentence_words"],
                "kenyan_context_ok": q["checks"]["kenyan_context_ok"],
                "author_type": q["provenance"]["author_type"],
                "status": q["provenance"]["status"],
                "teacher_verdict": "PENDING",
                "reviewer_notes": "",
            }
        )
    with out_path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=headers)
        w.writeheader()
        w.writerows(rows)


def write_pipeline_report(out_path: Path, scope: dict, check_res: dict, existing_count: int, compared_source_ids: list[str]):
    lessons = check_res["accepted_lessons"]
    questions = check_res["accepted_questions"]
    rejected = check_res["rejected"]
    variety = check_res["template_variety"]

    by_topic_q = defaultdict(int)
    by_topic_l = defaultdict(int)
    for l in lessons:
        by_topic_l[l["topic_id"]] += 1
    for q in questions:
        by_topic_q[q["topic_id"]] += 1

    compared_label = ", ".join(f"`{s}`" for s in compared_source_ids) if compared_source_ids else "None (no live scope pages fetched)"

    lines = [
        "# Content Pipeline Report — Grade 7 Mathematics (Strand: Numbers)",
        "",
        f"- **Generated At**: {datetime.now(timezone.utc).isoformat()}",
        "- **Grade / Subject / Strand**: `grade-7` / `MATH` / `Numbers` (First Slice Only)",
        "- **Provenance Policy**: All items saved strictly as `DRAFT` (`reviewer: null`, `author_type: ai_generated`, `scope_use_only: true` for scope-only `source_ids`).",
        f"- **Similarity Check Scope**: Compared **only** against fetched scope source(s) {compared_label} (`4-gram containment <= {checker.MAX_NGRAM_SIMILARITY}`, `0` shared sentences `>= 6` words). **This check covers only those fetched sources and is not a general originality guarantee across unexamined web or print material.**",
        f"- **Reading-Level Policy**: Flesch-Kincaid Grade Level (`<= 10.0` for Grade 7, no vocabulary exemptions) applied to **lessons only**; **questions** checked for max sentence length (`<= {checker.MAX_QUESTION_SENTENCE_WORDS}` words) and technical-term consistency.",
        f"- **Duplicate Corpus Checked**: `{existing_count}` existing questions in `data/cbe_database.json` + intra-batch.",
        "",
        "## 1. Scope Sources Checked (`robots.txt` Respected)",
        "",
        "| Source ID | Licence | Fetch / Robots Status | Matched Topics |",
        "|---|---|---|---:|",
    ]
    for s in scope["sources_checked"]:
        lines.append(f"| `{s['source_id']}` | `{s['licence']}` | `{s['fetch_status']}` | {len(s['matched_topics'])} |")

    lines.extend([
        "",
        "## 2. Counts per Topic (`grade-7` / `Numbers`)",
        "",
        "| Topic ID | Topic Title | Scope Sources | Scope Status | Lessons (DRAFT) | Questions (DRAFT) |",
        "|---|---|---:|---|---:|---:|",
    ])
    for t in scope["topics"]:
        lines.append(
            f"| `{t['topic_id']}` | {t['title']} | {t['source_count']} | `{t['scope_status']}` | {by_topic_l[t['topic_id']]} | {by_topic_q[t['topic_id']]} |"
        )
    lines.append(f"| **TOTAL** | | | | **{len(lessons)}** | **{len(questions)}** |")

    lines.extend([
        "",
        "## 3. Template-Variety Report (Flagged if > 50% Share One Stem Pattern)",
        "",
        "| Topic ID | Questions | Unique Patterns | Most Common Stem Pattern | Count (Share) | Flagged? |",
        "|---|---:|---:|---|---:|---|",
    ])
    for tid, v in variety["by_topic"].items():
        flag_str = "**YES (>50%)**" if v["flagged_low_variety"] else "NO"
        lines.append(
            f"| `{tid}` | {v['question_count']} | {v['unique_patterns']} | `{v['top_pattern']}` | {v['top_pattern_count']} ({v['top_pattern_share']*100:.0f}%) | {flag_str} |"
        )

    lines.extend(["", "## 4. UNVERIFIED Topics (Seen in Only 1 Source)", ""])
    unv = [t for t in scope["topics"] if t["scope_status"] == "UNVERIFIED"]
    if not unv:
        lines.append("- None (all extracted topics were cross-referenced across >= 2 `OPEN` sources).")
    else:
        for t in unv:
            lines.append(f"- `{t['topic_id']}` — **{t['title']}** (only seen in `{', '.join(t['source_ids'])}`)")

    lines.extend(["", f"## 5. Rejected Items ({len(rejected)})", ""])
    if not rejected:
        lines.append("- **0 items rejected** — all generated lessons and questions passed every automated check.")
    else:
        lines.append("| Item ID | Type | Topic ID | Rejection Reasons |")
        lines.append("|---|---|---|---|")
        for r in rejected:
            lines.append(f"| `{r['item_id']}` | `{r['item_type']}` | `{r['topic_id']}` | {'; '.join(r['reasons'])} |")

    out_path.write_text("\n".join(lines), encoding="utf-8")


def main():
    out_dir = REPO_ROOT / "docs" / "content" / "generated" / "grade-7" / "mathematics"
    out_dir.mkdir(parents=True, exist_ok=True)

    print("1. Extracting Grade 7 Mathematics (Numbers) scope from OPEN OER sources...")
    scope = scope_extractor.extract_scope("grade-7", "MATH", strand_filter="Numbers", live_fetch=True)
    public_scope = {k: v for k, v in scope.items() if k != "reference_corpus_texts"}
    (out_dir / "scope.json").write_text(json.dumps(public_scope, indent=2), encoding="utf-8")

    compared_source_ids = [s["source_id"] for s in scope["sources_checked"] if s["fetch_ok"]]

    print("2. Generating original Kenyan-context lessons and practice questions (DRAFT)...")
    lessons, questions = generator.build_grade7_numbers_bank(scope)

    print("3. Running automated checks (math, distractors, similarity, duplicates, reading/clarity, Kenyan context, variety)...")
    existing_prompts = checker.load_existing_app_prompts()
    check_res = checker.run_all_checks(
        lessons,
        questions,
        scope.get("reference_corpus_texts", []),
        existing_prompts,
        compared_source_ids=compared_source_ids,
        target_grade=7,
    )

    print("4. Exporting JSON, teacher-review.csv, and pipeline-report.md...")
    payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "grade_id": "grade-7",
        "learning_area_code": "MATH",
        "strand": "Numbers",
        "status": "DRAFT",
        "similarity_sources_compared": compared_source_ids,
        "counts": {
            "lessons_accepted": len(check_res["accepted_lessons"]),
            "questions_accepted": len(check_res["accepted_questions"]),
            "rejected": len(check_res["rejected"]),
        },
        "template_variety": check_res["template_variety"],
        "lessons": check_res["accepted_lessons"],
        "questions": check_res["accepted_questions"],
        "rejected": check_res["rejected"],
    }
    (out_dir / "lessons-and-questions.json").write_text(json.dumps(payload, indent=2), encoding="utf-8")
    write_teacher_review_csv(out_dir / "teacher-review.csv", check_res["accepted_lessons"], check_res["accepted_questions"])
    write_pipeline_report(out_dir / "pipeline-report.md", scope, check_res, len(existing_prompts), compared_source_ids)

    print(
        f"DONE: {len(check_res['accepted_lessons'])} lessons, {len(check_res['accepted_questions'])} questions accepted (DRAFT), "
        f"{len(check_res['rejected'])} rejected | UNVERIFIED topics: {len(scope['unverified_topics'])} | "
        f"Low-variety topics: {check_res['template_variety']['flagged_topics']}"
    )


if __name__ == "__main__":
    main()
