#!/usr/bin/env python3
"""
Grade 1 Bulk Question Production Pipeline (OER_SCOPE_ONLY).

Generates exactly 20 original, age-appropriate (Grade 1, age 6-7), Kenyan-context
questions per sub-strand across all 30 Grade 1 sub-strands (5 learning areas,
15 strands, 30 sub-strands, 90 learning outcomes) = 600 questions total.

Strict Governance:
  - content_status = 'REVIEW'
  - verification_status = 'UNVERIFIED'
  - source_reference copied verbatim from oer_core_scope_grades_1_2_7_8_9.json
  - STAGING ONLY: hmbpethyexejjvvizqpo (jifuno-staging)

Outputs:
  - docs/content/generated/grade-1/bulk-questions.json
  - docs/content/generated/grade-1/teacher-review.csv
  - docs/content/generated/grade-1/pipeline-report.md
  - docs/content/generated/grade-1/staging_import_grade_1.sql
  - Compact multi-row SQL chunks in scratch/q_chunks_g1/
"""

from __future__ import annotations

import csv
import json
import random
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))

from checker import check_distractors, check_kenyan_context, verify_question_math
from qa_engine_v2 import VALID_DIFFICULTIES, VALID_QUESTION_TYPES

SCOPE_PATH = ROOT / "docs" / "curriculum" / "scope" / "oer_core_scope_grades_1_2_7_8_9.json"
CBE_DB_PATH = ROOT / "data" / "cbe_database.json"
G7_PILOT_PATH = ROOT / "docs" / "content" / "generated" / "grade-7" / "mathematics" / "pilot-120-questions.json"
OUT_DIR = ROOT / "docs" / "content" / "generated" / "grade-1"
CHUNK_DIR = Path(r"C:\Users\Aranza\.gemini\antigravity\brain\56ca4659-f49f-4c97-b48a-ab9c49fd0720\scratch\q_chunks_g1")

RNG = random.Random(202612071)


def load_grade1_scope() -> dict[str, dict[str, Any]]:
    raw = json.loads(SCOPE_PATH.read_text(encoding="utf-8"))
    g1 = raw["grades"]["grade-1"]
    ss_map: dict[str, dict[str, Any]] = {}
    for la in g1["learning_areas"]:
        for st in la["strands"]:
            for ss in st["sub_strands"]:
                ss_map[ss["id"]] = {
                    "learning_area_id": la["id"],
                    "learning_area_code": la["code"],
                    "learning_area": la["name"],
                    "strand_id": st["id"],
                    "strand": st["title"],
                    "sub_strand_id": ss["id"],
                    "title": ss["title"],
                    "source_reference": ss["source_reference"],
                    "outcomes": [lo["id"] for lo in ss["learning_outcomes"]],
                    "outcome_descriptions": [lo["description"] for lo in ss["learning_outcomes"]],
                }
    assert len(ss_map) == 30, f"Expected 30 Grade 1 sub-strands, got {len(ss_map)}"
    return ss_map


SUB_STRANDS = load_grade1_scope()


def norm_prompt(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", text.lower()).strip()


def load_existing_prompts() -> set[str]:
    existing: set[str] = set()
    if CBE_DB_PATH.exists():
        raw = json.loads(CBE_DB_PATH.read_text(encoding="utf-8"))
        for q in raw.get("questions", []):
            p = q.get("prompt")
            if isinstance(p, str) and p.strip():
                existing.add(norm_prompt(p))
    if G7_PILOT_PATH.exists():
        raw_g7 = json.loads(G7_PILOT_PATH.read_text(encoding="utf-8"))
        g7_list = raw_g7 if isinstance(raw_g7, list) else raw_g7.get("questions", [])
        for q in g7_list:
            p = q.get("prompt")
            if isinstance(p, str) and p.strip():
                existing.add(norm_prompt(p))
    return existing


def shuffled_mc_options(correct: str, distractors: list[str]) -> tuple[list[dict[str, str]], str]:
    pool = [correct] + [d for d in distractors if d != correct][:3]
    assert len(pool) == 4 and len(set(pool)) == 4, f"Options not 4 distinct values: {pool}"
    RNG.shuffle(pool)
    labels = ["A", "B", "C", "D"]
    opts = [{"id": labels[i], "text": pool[i]} for i in range(4)]
    correct_id = next(o["id"] for o in opts if o["text"] == correct)
    return opts, correct_id


def make_item(
    idx: int,
    sub_strand_id: str,
    outcome_idx: int,
    q_type: str,
    difficulty: str,
    prompt: str,
    explanation: str,
    hint: str,
    correct_answer: str,
    recomputed_answer: str | None = None,
    options: list[dict[str, str]] | None = None,
    correct_option_id: str | None = None,
    correct_boolean: bool | None = None,
    matching_pairs: list[tuple[str, str]] | None = None,
    ordering_texts: list[str] | None = None,
    fill_blank_answers: list[str] | None = None,
    blank_template: str | None = None,
    story_scenario: str | None = None,
    math_spec: dict[str, Any] | None = None,
) -> dict[str, Any]:
    ss = SUB_STRANDS[sub_strand_id]
    short_ss = sub_strand_id.replace("substrand-", "")
    qid = f"q-{short_ss}-b{idx:02d}"

    norm_pairs = [
        {"id": f"p{i + 1}", "leftId": f"m{i + 1}", "rightId": f"r{i + 1}", "leftText": left.strip(), "rightText": right.strip()}
        for i, (left, right) in enumerate(matching_pairs or [])
    ]

    ord_opts = options or []
    ord_ids: list[str] = []
    if q_type == "ORDERING" and ordering_texts:
        raw_ord = [{"id": f"o{i + 1}", "text": t} for i, t in enumerate(ordering_texts)]
        ord_ids = [o["id"] for o in raw_ord]
        shuf = list(raw_ord)
        RNG.shuffle(shuf)
        if [o["id"] for o in shuf] == ord_ids and len(shuf) > 1:
            shuf[0], shuf[1] = shuf[1], shuf[0]
        ord_opts = shuf

    fb_ans = list(fill_blank_answers or [])
    bt = blank_template
    metadata: dict[str, Any] = {
        "batch": "grade_1_bulk_600",
        "recomputed_answer": recomputed_answer if recomputed_answer is not None else correct_answer,
        "oer_scope_only": True,
    }
    if q_type == "NUMBER_ENTRY":
        clean_num_str = re.sub(r"^\s*KES\s+", "", str(correct_answer).strip())
        num_val: int | float = int(clean_num_str) if clean_num_str.lstrip("-").isdigit() else float(clean_num_str)
        is_money = bool(re.search(r"\b(KES|shillings?)\b", f"{story_scenario or ''} {prompt}", re.I))
        unit = "KES" if is_money else ""
        base_str = str(num_val)
        float_str = f"{num_val}.0" if isinstance(num_val, int) else str(num_val)
        equiv = [base_str, float_str] + ([f"KES {base_str}"] if is_money else [])
        fb_ans = list(dict.fromkeys(equiv))
        metadata["numericAnswer"] = {"value": num_val, "tolerance": 0, "unit": unit}
        if not bt:
            bt = prompt

    return {
        "id": qid,
        "grade_id": "grade-1",
        "learning_area": ss["learning_area"],
        "learning_area_code": ss["learning_area_code"],
        "strand": ss["strand"],
        "sub_strand_id": sub_strand_id,
        "sub_strand_title": ss["title"],
        "learning_outcome_id": ss["outcomes"][outcome_idx % len(ss["outcomes"])],
        "type": q_type,
        "difficulty": difficulty,
        "prompt": prompt,
        "story_scenario": story_scenario,
        "options": ord_opts,
        "correct_option_id": correct_option_id,
        "correct_boolean": correct_boolean,
        "matching_pairs": norm_pairs,
        "correct_order_ids": ord_ids,
        "fill_blank_answers": fb_ans,
        "blank_template": bt,
        "correct_answer": correct_answer,
        "recomputed_answer": recomputed_answer if recomputed_answer is not None else correct_answer,
        "explanation": explanation,
        "hint": hint,
        "points": 10 if difficulty == "EASY" else (15 if difficulty == "MEDIUM" else 20),
        "content_status": "REVIEW",
        "verification_status": "UNVERIFIED",
        "source_reference": ss["source_reference"],
        "math_spec": math_spec,
        "metadata": metadata,
    }


def build_from_spec(
    ss: str,
    mc_specs: list[tuple[str, int, str, str, list[str], str, str, dict | None]],
    sc_specs: list[tuple[str, int, str, str, str, list[str], str, str, dict | None]],
    tf_specs: list[tuple[str, int, str, bool, str, str]],
    fb_specs: list[tuple[str, int, str, list[str], str, str, dict | None]],
    ne_specs: list[tuple[str, int, str, str, str, str, dict | None]],
    match_spec: tuple[str, int, str, list[tuple[str, str]], str, str],
    order_spec: tuple[str, int, str, list[str], str, str],
) -> list[dict[str, Any]]:
    """Build 20 structured items for one sub-strand."""
    items: list[dict[str, Any]] = []
    n = 0

    for diff, lo_i, prompt, ans, dist, expl, hint, mspec in mc_specs:
        n += 1
        opts, cid = shuffled_mc_options(ans, dist)
        items.append(make_item(
            n, ss, lo_i, "MULTIPLE_CHOICE", diff, prompt, expl, hint,
            ans, ans, options=opts, correct_option_id=cid, math_spec=mspec,
        ))

    for diff, lo_i, scenario, prompt, ans, dist, expl, hint, mspec in sc_specs:
        n += 1
        opts, cid = shuffled_mc_options(ans, dist)
        items.append(make_item(
            n, ss, lo_i, "SCENARIO", diff, prompt, expl, hint,
            ans, ans, options=opts, correct_option_id=cid,
            story_scenario=scenario, math_spec=mspec,
        ))

    for diff, lo_i, prompt, truth, expl, hint in tf_specs:
        n += 1
        items.append(make_item(
            n, ss, lo_i, "TRUE_FALSE", diff, prompt, expl, hint,
            "True" if truth else "False", "True" if truth else "False",
            correct_boolean=truth,
        ))

    for diff, lo_i, tmpl, ans_list, expl, hint, mspec in fb_specs:
        n += 1
        assert "____" in tmpl, f"FILL_BLANK missing ____: {tmpl}"
        items.append(make_item(
            n, ss, lo_i, "FILL_BLANK", diff, tmpl, expl, hint,
            ans_list[0], ans_list[0], fill_blank_answers=ans_list,
            blank_template=tmpl, math_spec=mspec,
        ))

    for diff, lo_i, prompt, ans, expl, hint, mspec in ne_specs:
        n += 1
        items.append(make_item(
            n, ss, lo_i, "NUMBER_ENTRY", diff, prompt, expl, hint,
            ans, ans, fill_blank_answers=[ans], blank_template=prompt, math_spec=mspec,
        ))

    m_diff, m_lo, m_prompt, m_pairs, m_expl, m_hint = match_spec
    n += 1
    m_ans = "; ".join(f"{l}->{r}" for l, r in m_pairs)
    items.append(make_item(
        n, ss, m_lo, "MATCHING", m_diff, m_prompt, m_expl, m_hint,
        m_ans, m_ans, matching_pairs=m_pairs,
    ))

    o_diff, o_lo, o_prompt, o_texts, o_expl, o_hint = order_spec
    n += 1
    o_ans = " -> ".join(o_texts)
    items.append(make_item(
        n, ss, o_lo, "ORDERING", o_diff, o_prompt, o_expl, o_hint,
        o_ans, o_ans, ordering_texts=o_texts,
    ))

    assert len(items) == 20, f"{ss} expected 20 items, got {len(items)}"
    d_cnt = Counter(i["difficulty"] for i in items)
    assert d_cnt == {"EASY": 8, "MEDIUM": 8, "HARD": 4}, f"{ss} bad difficulty mix: {d_cnt}"
    return items


# ==============================================================================
# 1. MATHEMATICAL ACTIVITIES (6 sub-strands x 20 = 120 questions)
# ==============================================================================

def build_math_g1() -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []

    # 1.1 Counting and Number Recognition (1 to 100)
    out.extend(build_from_spec(
        "substrand-math-g1-numbers-01",
        mc_specs=[
            ("EASY", 0, "Wanjiku counts 14 mangoes in a basket. What number comes right after 14?", str(14 + 1), [str(14 - 1), str(14 + 2), str(14 + 10)], "Counting forward by 1 from 14 gives 15.", "Count on one step from 14.", {"op": "expr", "expr": "14 + 1"}),
            ("EASY", 1, "How many tens are in the number 30?", str(30 // 10), ["0", "30", "10"], "30 is made of 3 groups of ten and 0 ones.", "Look at the first digit on the left.", {"op": "expr", "expr": "30 // 10"}),
            ("EASY", 2, "Which of these numbers is the largest: 12, 29, 18, or 24?", str(max(12, 29, 18, 24)), ["12", "18", "24"], "Compare the tens first: 29 has 2 tens and 9 ones, which is the largest.", "Check which number has the biggest tens and ones.", None),
            ("MEDIUM", 1, "What is the value of the digit 6 in 64?", str(6 * 10), ["6", "4", "40"], "The digit 6 is in the tens place, so its value is 60.", "Tens place means multiply the digit by 10.", {"op": "expr", "expr": "6 * 10"}),
            ("MEDIUM", 0, "Otieno counts bottle tops in tens: 20, 30, 40, 50. What is the next number?", str(50 + 10), ["51", "55", "70"], "Adding 10 to 50 gives 60.", "Skip-count forward by 10.", {"op": "expr", "expr": "50 + 10"}),
            ("MEDIUM", 2, "Which number is smaller than 53 but bigger than 47?", "50", ["45", "55", "61"], "50 lies between 47 and 53 because 47 < 50 < 53.", "Find the number that sits between 47 and 53.", None),
            ("HARD", 1, "A number has 8 tens and 7 ones. What is the number?", str(8 * 10 + 7), ["78", "15", "80"], "8 tens = 80 and 7 ones = 7, so 80 + 7 = 87.", "Put tens on the left and ones on the right.", {"op": "expr", "expr": "8 * 10 + 7"}),
            ("HARD", 0, "Amina counts backward by 10 from 90: 90, 80, 70. What number comes two steps later?", str(70 - 20), ["60", "40", "55"], "One step back is 60, and two steps back from 70 is 50.", "Subtract 10 twice from 70.", {"op": "expr", "expr": "70 - 20"}),
        ],
        sc_specs=[
            ("EASY", 0, "Kamau packs 20 ripe bananas in two bunches of 10 at Nyeri market.", "If he adds 6 more bananas, how many bananas does he have?", str(20 + 6), ["16", "24", "62"], "20 bananas plus 6 bananas makes 26 bananas.", "Combine 2 tens and 6 ones.", {"op": "expr", "expr": "20 + 6"}),
            ("MEDIUM", 2, "In Grade 1 Red at Kisumu Primary, there are 42 pupils. In Grade 1 Blue, there are 39 pupils.", "Which class has more pupils and how many does it have?", "42", ["39", "40", "32"], "42 has 4 tens while 39 has 3 tens, so 42 is greater.", "Compare the tens digits of 42 and 39.", None),
            ("HARD", 1, "Chebet collects 7 bundles of 10 sticks and 9 loose sticks for counting.", "How many sticks will she have if she adds 1 more loose stick?", str(7 * 10 + 9 + 1), ["79", "81", "70"], "79 + 1 = 80 sticks, which makes 8 full bundles of ten.", "79 plus 1 makes the next ten.", {"op": "expr", "expr": "7 * 10 + 9 + 1"}),
        ],
        tf_specs=[
            ("EASY", 2, "True or False: 45 is greater than 54.", False, "45 has 4 tens while 54 has 5 tens, so 45 is smaller than 54.", "Compare the tens place first."),
            ("EASY", 1, "True or False: In the number 28, there are 2 tens and 8 ones.", True, "28 = 20 + 8, which is 2 tens and 8 ones.", "Split 28 into tens and ones."),
            ("MEDIUM", 0, "True or False: The number ninety-three is written in digits as 93.", True, "Ninety means 9 tens and three means 3 ones, which is 93.", "Write 9 for ninety and 3 for three."),
        ],
        fb_specs=[
            ("EASY", 0, "The number that comes right before 20 is ____.", ["19"], "Counting back 1 from 20 gives 19.", "Count backward by 1 from 20.", {"op": "expr", "expr": "20 - 1"}),
            ("MEDIUM", 1, "In the number 75, the digit in the ones place is ____.", ["5"], "75 has 7 tens and 5 ones, so 5 is in the ones place.", "The ones digit is on the right.", None),
        ],
        ne_specs=[
            ("MEDIUM", 1, "Write the number made of 6 tens and 3 ones.", str(6 * 10 + 3), "6 tens is 60 and 3 ones is 3, giving 63.", "Put 6 in the tens place and 3 in the ones place.", {"op": "expr", "expr": "6 * 10 + 3"}),
            ("HARD", 0, "Baraka skips by 5s from 65: 65, 70, 75, 80. Write the next number.", str(80 + 5), "Adding 5 to 80 gives 85.", "Add 5 to 80.", {"op": "expr", "expr": "80 + 5"}),
        ],
        match_spec=(
            "EASY", 0, "Match each number in words to its numeral.",
            [("Twenty-four", "24"), ("Forty-two", "42"), ("Sixty-eight", "68"), ("Eighty-one", "81")],
            "Twenty-four is 24, forty-two is 42, sixty-eight is 68, and eighty-one is 81.",
            "Read the tens word first, then the ones word.",
        ),
        order_spec=(
            "MEDIUM", 2, "Arrange these bean counts from smallest to largest.",
            ["19", "34", "52", "78"],
            "Comparing tens digits: 19 < 34 < 52 < 78.",
            "Start with the smallest tens digit.",
        ),
    ))

    # 1.2 Addition and Subtraction Within 100
    out.extend(build_from_spec(
        "substrand-math-g1-numbers-02",
        mc_specs=[
            ("EASY", 0, "What is 12 + 5?", str(12 + 5), [str(12 + 4), str(12 + 6), str(12 - 5)], "Count on 5 from 12 to get 17.", "Add the ones: 2 + 5 = 7.", {"op": "expr", "expr": "12 + 5"}),
            ("EASY", 1, "What is 18 - 6?", str(18 - 6), ["11", "13", "24"], "Subtract 6 ones from 8 ones: 8 - 6 = 2, so 18 - 6 = 12.", "Take away 6 from 18.", {"op": "expr", "expr": "18 - 6"}),
            ("EASY", 2, "Which number makes this sentence true: 7 + ? = 15?", str(15 - 7), ["7", "9", "22"], "7 + 8 = 15, so the missing number is 8.", "Count on from 7 until you reach 15.", {"op": "expr", "expr": "15 - 7"}),
            ("MEDIUM", 0, "Add 24 + 35.", str(24 + 35), ["58", "69", "49"], "Add tens: 20 + 30 = 50. Add ones: 4 + 5 = 9. Total = 59.", "Add the ones first, then add the tens.", {"op": "expr", "expr": "24 + 35"}),
            ("MEDIUM", 1, "Subtract 68 - 23.", str(68 - 23), ["44", "46", "91"], "60 - 20 = 40 and 8 - 3 = 5, so 68 - 23 = 45.", "Subtract ones, then subtract tens.", {"op": "expr", "expr": "68 - 23"}),
            ("MEDIUM", 0, "What is 27 + 16?", str(27 + 16), ["33", "42", "53"], "7 + 6 = 13 (write 3, carry 1 ten). 2 + 1 + 1 = 4 tens. Answer is 43.", "Regroup 13 ones as 1 ten and 3 ones.", {"op": "expr", "expr": "27 + 16"}),
            ("HARD", 1, "What is 72 - 28?", str(72 - 28), ["54", "46", "56"], "Borrow 1 ten from 70: 12 - 8 = 4 and 60 - 20 = 40, giving 44.", "Regroup 1 ten into 10 ones so 12 - 8 = 4.", {"op": "expr", "expr": "72 - 28"}),
            ("HARD", 2, "Find the missing number: ? - 19 = 36.", str(36 + 19), ["17", "45", "56"], "Add 36 + 19 to find the starting number: 36 + 19 = 55.", "Use addition to reverse subtraction.", {"op": "expr", "expr": "36 + 19"}),
        ],
        sc_specs=[
            ("EASY", 0, "Zawadi picks 11 oranges and Mwangi picks 8 oranges from a tree in Machakos.", "How many oranges do they have altogether?", str(11 + 8), ["18", "20", "3"], "11 + 8 = 19 oranges altogether.", "Add the two numbers together.", {"op": "expr", "expr": "11 + 8"}),
            ("MEDIUM", 1, "A class in Nakuru had 46 exercise books. The teacher gave out 14 books.", "How many exercise books are left?", str(46 - 14), ["31", "33", "60"], "46 - 14 = 32 exercise books left.", "Subtract the books given out from 46.", {"op": "expr", "expr": "46 - 14"}),
            ("HARD", 0, "Akinyi had 38 beads. She bought 25 more beads and then lost 9 beads.", "How many beads does Akinyi have now?", str(38 + 25 - 9), ["63", "52", "56"], "First add 38 + 25 = 63. Then subtract 63 - 9 = 54 beads.", "Add the new beads first, then take away the lost ones.", {"op": "expr", "expr": "38 + 25 - 9"}),
        ],
        tf_specs=[
            ("EASY", 0, "True or False: 10 + 10 equals 20.", True, "Two tens added together make 20.", "Add 1 ten and 1 ten."),
            ("EASY", 1, "True or False: 25 - 5 equals 15.", False, "25 - 5 = 20, not 15.", "Take away 5 ones from 25."),
            ("MEDIUM", 2, "True or False: 34 + 16 equals 50.", True, "30 + 10 = 40 and 4 + 6 = 10, so 40 + 10 = 50.", "Check the ones: 4 + 6 = 10."),
        ],
        fb_specs=[
            ("EASY", 2, "Complete the sum: 9 + ____ = 14.", ["5"], "9 + 5 = 14, so the missing number is 5.", "Count on from 9 to 14.", {"op": "expr", "expr": "14 - 9"}),
            ("MEDIUM", 1, "Complete the subtraction: 50 - 20 = ____.", ["30"], "5 tens minus 2 tens equals 3 tens, which is 30.", "Subtract the tens digits.", {"op": "expr", "expr": "50 - 20"}),
        ],
        ne_specs=[
            ("MEDIUM", 0, "Calculate 33 + 26.", str(33 + 26), "30 + 20 = 50 and 3 + 6 = 9, so 33 + 26 = 59.", "Add tens and ones separately.", {"op": "expr", "expr": "33 + 26"}),
            ("HARD", 1, "A farmer in Meru harvested 84 cabbages and sold 37. How many cabbages remain?", str(84 - 37), "84 - 37 = 47 cabbages remain.", "Regroup 1 ten: 14 - 7 = 7 and 70 - 30 = 40.", {"op": "expr", "expr": "84 - 37"}),
        ],
        match_spec=(
            "EASY", 0, "Match each addition or subtraction to its answer.",
            [("15 + 4", "19"), ("20 - 7", "13"), ("30 + 12", "42"), ("45 - 15", "30")],
            "15 + 4 = 19, 20 - 7 = 13, 30 + 12 = 42, and 45 - 15 = 30.",
            "Work out each sum or difference carefully.",
        ),
        order_spec=(
            "MEDIUM", 1, "Arrange these answers from smallest to largest.",
            ["14 - 6 = 8", "9 + 7 = 16", "35 - 10 = 25", "18 + 14 = 32"],
            "The values in ascending order are 8, 16, 25, and 32.",
            "Compare the final answers from smallest to biggest.",
        ),
    ))

    # 1.3 Length, Mass and Capacity Comparisons
    out.extend(build_from_spec(
        "substrand-math-g1-measurement-01",
        mc_specs=[
            ("EASY", 1, "Which object is longer: a chalk piece or a classroom broom?", "A classroom broom", ["A chalk piece", "A bottle top", "An eraser"], "A classroom broom is much longer than a small piece of chalk.", "Picture both objects side by side.", None),
            ("EASY", 1, "Which item is heavier: a feather or a stone?", "A stone", ["A feather", "A dry leaf", "A paper sheet"], "A stone has more mass than a feather, leaf, or sheet of paper.", "Think about which one feels heavier in your hand.", None),
            ("EASY", 1, "Which container holds more water: a teaspoon or a jerrycan?", "A jerrycan", ["A teaspoon", "A bottle cap", "A small cup"], "A jerrycan has a much larger capacity than a teaspoon or cup.", "Think about how much water fits inside.", None),
            ("MEDIUM", 0, "Wanjiku measures her desk with her hand span. It is 6 hand spans long. Her book is 2 hand spans long. How many hand spans longer is the desk?", str(6 - 2), ["8", "3", "2"], "6 - 2 = 4 hand spans longer.", "Subtract the shorter length from the longer length.", {"op": "expr", "expr": "6 - 2"}),
            ("MEDIUM", 2, "A bucket holds 8 cups of water. A jug holds 3 cups of water. How many more cups does the bucket hold?", str(8 - 3), ["11", "4", "6"], "8 - 3 = 5 more cups of water.", "Find the difference between 8 and 3.", {"op": "expr", "expr": "8 - 3"}),
            ("MEDIUM", 0, "On a balance scale, 1 ripe pawpaw balances 5 mangoes. Which is heavier: 1 pawpaw or 1 mango?", "1 pawpaw", ["1 mango", "They have equal mass", "Cannot tell"], "Since 1 pawpaw equals the mass of 5 mangoes, 1 pawpaw is heavier than 1 mango.", "Compare 1 pawpaw to just 1 of the 5 mangoes.", None),
            ("HARD", 2, "Kamau fills a basin using 2 jugs. Each jug holds 4 cups of water. How many cups fill the basin?", str(2 * 4), ["6", "2", "10"], "2 jugs x 4 cups = 8 cups of water.", "Add 4 cups + 4 cups.", {"op": "expr", "expr": "2 * 4"}),
            ("HARD", 0, "A rope is 15 sticks long. Amina cuts off 6 sticks. How many sticks long is the remaining rope?", str(15 - 6), ["21", "8", "10"], "15 - 6 = 9 sticks remain.", "Subtract the piece cut off from 15.", {"op": "expr", "expr": "15 - 6"}),
        ],
        sc_specs=[
            ("EASY", 1, "Otieno carries a bag of 2 potatoes and Chebet carries a sack of 20 potatoes in Eldoret.", "Whose load is lighter?", "Otieno's bag", ["Chebet's sack", "Both weigh the same", "Neither has mass"], "2 potatoes weigh much less than 20 potatoes, so Otieno's bag is lighter.", "Fewer potatoes of the same size are lighter.", None),
            ("MEDIUM", 2, "At home in Kiambu, Baraka pours 3 bottles of water into a cooking pot to fill it halfway.", "How many bottles of water will fill the whole pot?", str(3 + 3), ["3", "5", "9"], "Half the pot takes 3 bottles, so the full pot takes 3 + 3 = 6 bottles.", "Double the number of bottles.", {"op": "expr", "expr": "3 + 3"}),
            ("HARD", 2, "A blackboard is 12 paces long. A bench is 5 paces long and a table is 4 paces long.", "How many paces longer is the blackboard than the bench and table together?", str(12 - (5 + 4)), ["7", "8", "21"], "Bench + table = 5 + 4 = 9 paces. 12 - 9 = 3 paces longer.", "Add the bench and table first, then subtract from 12.", {"op": "expr", "expr": "12 - (5 + 4)"}),
        ],
        tf_specs=[
            ("EASY", 1, "True or False: A full 20-litre jerrycan is heavier than an empty plastic bottle.", True, "A full jerrycan holds lots of water and is much heavier than an empty bottle.", "Compare a full big container with an empty small one."),
            ("EASY", 0, "True or False: We can use footsteps or hand spans to compare lengths.", True, "Footsteps and hand spans are non-standard units used to compare length.", "Think of body parts we use to measure in Grade 1."),
            ("MEDIUM", 1, "True or False: A small tea cup holds more water than a washing basin.", False, "A washing basin is much bigger and holds more water than a tea cup.", "Think about which container is larger."),
        ],
        fb_specs=[
            ("EASY", 1, "A giraffe is taller than a goat, so the goat is ____ than the giraffe.", ["shorter"], "The opposite of taller is shorter.", "Use the opposite word of taller.", None),
            ("MEDIUM", 0, "If 1 jug fills 5 cups, then 2 jugs fill ____ cups.", ["10"], "5 + 5 = 10 cups.", "Add 5 cups for each jug.", {"op": "expr", "expr": "5 + 5"}),
        ],
        ne_specs=[
            ("MEDIUM", 0, "Amina measures a mat as 9 paces long and a carpet as 6 paces long. How many paces are they altogether?", str(9 + 6), "9 + 6 = 15 paces altogether.", "Add the two lengths.", {"op": "expr", "expr": "9 + 6"}),
            ("HARD", 2, "A water tank holds 18 buckets. After watering trees, 7 buckets are used. How many buckets remain?", str(18 - 7), "18 - 7 = 11 buckets remain.", "Subtract 7 from 18.", {"op": "expr", "expr": "18 - 7"}),
        ],
        match_spec=(
            "EASY", 1, "Match each measurement word to what it compares.",
            [("Longer / Shorter", "Length"), ("Heavier / Lighter", "Mass"), ("Holds more / Holds less", "Capacity")],
            "Length compares longer/shorter, mass compares heavier/lighter, and capacity compares how much a container holds.",
            "Connect each pair of comparing words to length, mass, or capacity.",
        ),
        order_spec=(
            "MEDIUM", 1, "Arrange these containers from the one that holds the LEAST water to the one that holds the MOST.",
            ["Teaspoon", "Tea cup", "Water jug", "20-litre jerrycan"],
            "From smallest to largest capacity: Teaspoon < Tea cup < Water jug < 20-litre jerrycan.",
            "Start with the tiniest container.",
        ),
    ))

    # 1.4 Kenyan Money and Telling Time
    out.extend(build_from_spec(
        "substrand-math-g1-measurement-02",
        mc_specs=[
            ("EASY", 0, "Which of these is a real Kenyan coin?", "KES 20 coin", ["KES 3 coin", "KES 15 coin", "KES 30 coin"], "Kenyan coins include KES 1, KES 5, KES 10, and KES 20.", "Recall the Kenyan coins you use at the shop.", None),
            ("EASY", 2, "At what time of day do pupils in Kenya usually wake up and walk to school?", "Morning", ["Midnight", "Late night", "Evening"], "School starts in the morning after sunrise.", "Think of when the sun rises.", None),
            ("EASY", 2, "Which day of the week comes right after Wednesday?", "Thursday", ["Tuesday", "Friday", "Monday"], "The days in order are Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday.", "Say the days of the week in order.", None),
            ("MEDIUM", 1, "Wanjiku has a KES 20 coin and a KES 10 coin. How much money does she have?", f"KES {20 + 10}", ["KES 10", "KES 25", "KES 40"], "KES 20 + KES 10 = KES 30.", "Add 20 and 10.", {"op": "expr", "expr": "20 + 10"}),
            ("MEDIUM", 1, "Kamau buys a pencil for KES 15 and pays with a KES 20 coin. What is his change?", f"KES {20 - 15}", ["KES 10", "KES 35", "KES 2"], "KES 20 - KES 15 = KES 5 change.", "Subtract the price from the money paid.", {"op": "expr", "expr": "20 - 15"}),
            ("MEDIUM", 0, "How many KES 10 coins make KES 50?", str(50 // 10), ["4", "6", "10"], "10 + 10 + 10 + 10 + 10 = 50, which is 5 coins.", "Count in tens up to 50.", {"op": "expr", "expr": "50 // 10"}),
            ("HARD", 1, "Amina buys two mandazi at KES 10 each and a banana for KES 15. What is the total cost?", f"KES {10 + 10 + 15}", ["KES 25", "KES 30", "KES 45"], "Two mandazi cost 10 + 10 = 20. Adding 15 gives KES 35.", "Add 10 + 10 first, then add 15.", {"op": "expr", "expr": "10 + 10 + 15"}),
            ("HARD", 1, "Otieno has a KES 100 note. He buys an exercise book for KES 40 and a rubber for KES 10. How much change does he get?", f"KES {100 - 40 - 10}", ["KES 60", "KES 40", "KES 30"], "Total spent = 40 + 10 = 50. Change = 100 - 50 = KES 50.", "Add the two costs, then subtract from 100.", {"op": "expr", "expr": "100 - 40 - 10"}),
        ],
        sc_specs=[
            ("EASY", 1, "Zawadi buys a sweet for KES 5 and a chalk stick for KES 5 at a kiosk in Thika.", "How much does she pay in total?", f"KES {5 + 5}", ["KES 5", "KES 15", "KES 20"], "KES 5 + KES 5 = KES 10.", "Add the two prices.", {"op": "expr", "expr": "5 + 5"}),
            ("MEDIUM", 1, "Baraka has a KES 50 note. He buys a packet of milk for KES 35.", "How much change should the shopkeeper give him?", f"KES {50 - 35}", ["KES 25", "KES 10", "KES 85"], "KES 50 - KES 35 = KES 15.", "Count on from 35 to 50.", {"op": "expr", "expr": "50 - 35"}),
            ("HARD", 0, "Mwangi wants to make KES 100 using only KES 20 coins.", "How many KES 20 coins does Mwangi need?", str(100 // 20), ["4", "6", "10"], "20 + 20 + 20 + 20 + 20 = 100, so he needs 5 coins.", "Skip-count by 20s until you reach 100.", {"op": "expr", "expr": "100 // 20"}),
        ],
        tf_specs=[
            ("EASY", 2, "True or False: There are 7 days in one week.", True, "A week has 7 days: Monday to Sunday.", "Count the days from Monday to Sunday."),
            ("EASY", 0, "True or False: A KES 50 note has more value than a KES 100 note.", False, "100 is greater than 50, so a KES 100 note has more value.", "Compare 50 and 100."),
            ("MEDIUM", 1, "True or False: Two KES 20 coins and one KES 10 coin make KES 50.", True, "20 + 20 + 10 = KES 50.", "Add 20 + 20 + 10."),
        ],
        fb_specs=[
            ("EASY", 2, "The day of the week that comes right after Sunday is ____.", ["Monday", "monday"], "After Sunday, a new week begins with Monday.", "Think of the first school day of the week.", None),
            ("MEDIUM", 1, "KES 20 + KES 20 + KES 5 = KES ____.", ["45"], "20 + 20 = 40, and 40 + 5 = 45.", "Add the twenties first, then add 5.", {"op": "expr", "expr": "20 + 20 + 5"}),
        ],
        ne_specs=[
            ("MEDIUM", 1, "Chebet has KES 30 and her mother gives her KES 25 more. How many shillings does she have now?", str(30 + 25), "30 + 25 = 55 shillings.", "Add 30 and 25.", {"op": "expr", "expr": "30 + 25"}),
            ("HARD", 1, "Akinyi pays KES 100 for a storybook costing KES 65. How many shillings is her change?", str(100 - 65), "100 - 65 = 35 shillings.", "Count on from 65 to 100.", {"op": "expr", "expr": "100 - 65"}),
        ],
        match_spec=(
            "EASY", 2, "Match each daily activity to the time of day it usually happens.",
            [("Waking up for school", "Morning"), ("Eating lunch at school", "Afternoon"), ("Eating supper with family", "Evening"), ("Sleeping in bed", "Night")],
            "We wake up in the morning, eat lunch in the afternoon, eat supper in the evening, and sleep at night.",
            "Think about your daily routine from sunrise to bedtime.",
        ),
        order_spec=(
            "MEDIUM", 0, "Order these Kenyan coins and notes from smallest value to largest value.",
            ["KES 5 coin", "KES 10 coin", "KES 20 coin", "KES 50 note"],
            "5 < 10 < 20 < 50.",
            "Start with the smallest number of shillings.",
        ),
    ))

    # 1.5 Basic 2D Shapes in Our Environment
    out.extend(build_from_spec(
        "substrand-math-g1-geometry-01",
        mc_specs=[
            ("EASY", 0, "What shape is the face of a Kenyan KES 10 coin?", "Circle", ["Triangle", "Square", "Rectangle"], "A coin face is completely round with no corners, so it is a circle.", "Look at the round edge of a coin.", None),
            ("EASY", 1, "How many sides does a triangle have?", "3", ["2", "4", "5"], "A triangle always has 3 straight sides and 3 corners.", "Count the sides of a samosa.", None),
            ("EASY", 0, "What shape is a standard classroom door?", "Rectangle", ["Circle", "Triangle", "Oval"], "A door has 4 straight sides with two longer sides and two shorter sides, making a rectangle.", "Notice its 4 corners and two long edges.", None),
            ("MEDIUM", 1, "Amina traces around a round ugali plate to draw a circle. How many corners does her circle have?", "0", ["1", "2", "4"], "A circle is made of one smooth curved line and has 0 corners.", "Run your finger around a coin; does it have any sharp points?", None),
            ("MEDIUM", 1, "Which shape has 4 equal sides and 4 corners?", "Square", ["Triangle", "Circle", "Oval"], "A square has 4 sides that are all the exact same length.", "Think of a chessboard square.", None),
            ("MEDIUM", 2, "Wanjiku sorts objects into a round group. Which object belongs in the round group?", "A bicycle wheel", ["An exercise book", "A samosa", "A ruler"], "A bicycle wheel is shaped like a circle, while the others have straight edges.", "Pick the object with a curved round edge.", None),
            ("HARD", 1, "Kamau draws 2 triangles and 1 square. How many sides did he draw in total?", str(2 * 3 + 4), ["7", "9", "12"], "2 triangles have 3 + 3 = 6 sides, plus 4 sides of a square = 10 sides.", "Add 3 + 3 + 4.", {"op": "expr", "expr": "2 * 3 + 4"}),
            ("HARD", 2, "How is a square different from a rectangle that is not a square?", "All 4 sides of a square are equal", ["A square has 3 sides", "A rectangle has no corners", "A square is round"], "Both have 4 sides and 4 corners, but a square has all 4 sides equal in length.", "Compare the lengths of the 4 sides.", None),
        ],
        sc_specs=[
            ("EASY", 0, "At lunch in Mombasa, Amina eats a crispy samosa.", "Which 2D shape looks like a samosa?", "Triangle", ["Circle", "Square", "Rectangle"], "A samosa has 3 sides and 3 corners, just like a triangle.", "Count the corners of a samosa.", None),
            ("MEDIUM", 2, "Otieno has 3 circles, 4 squares, and 2 triangles cut from coloured paper.", "How many flat shapes does he have altogether?", str(3 + 4 + 2), ["7", "8", "10"], "3 + 4 + 2 = 9 flat shapes altogether.", "Add all three shape counts.", {"op": "expr", "expr": "3 + 4 + 2"}),
            ("HARD", 1, "Chebet places 3 squares side by side without touching.", "How many corners do the 3 squares have altogether?", str(3 * 4), ["9", "10", "16"], "Each square has 4 corners, so 4 + 4 + 4 = 12 corners.", "Count 4 corners for each of the 3 squares.", {"op": "expr", "expr": "3 * 4"}),
        ],
        tf_specs=[
            ("EASY", 1, "True or False: A square has 4 corners.", True, "A square has 4 straight sides and 4 corners.", "Count the corners of a square."),
            ("EASY", 0, "True or False: A chapati is shaped like a triangle.", False, "A whole chapati is round like a circle, not a triangle.", "Picture a whole chapati on a plate."),
            ("MEDIUM", 1, "True or False: A rectangle has 4 straight sides.", True, "A rectangle has 4 straight sides (2 opposite long sides and 2 opposite short sides).", "Count the edges of your exercise book."),
        ],
        fb_specs=[
            ("EASY", 1, "A triangle has ____ corners.", ["3", "three"], "A triangle has 3 sides and 3 corners.", "Count the sharp points on a triangle.", None),
            ("MEDIUM", 0, "The face of a round wall clock is shaped like a ____.", ["circle", "Circle"], "A round clock face has the shape of a circle.", "Name the round 2D shape.", None),
        ],
        ne_specs=[
            ("MEDIUM", 1, "How many sides do 2 rectangles have altogether?", str(2 * 4), "Each rectangle has 4 sides, so 4 + 4 = 8 sides.", "Add 4 + 4.", {"op": "expr", "expr": "2 * 4"}),
            ("HARD", 1, "Baraka draws 3 triangles. How many corners do all 3 triangles have in total?", str(3 * 3), "Each triangle has 3 corners, so 3 + 3 + 3 = 9 corners.", "Add 3 three times.", {"op": "expr", "expr": "3 * 3"}),
        ],
        match_spec=(
            "EASY", 0, "Match each everyday Kenyan object to its 2D shape.",
            [("KES 20 coin", "Circle"), ("Samosa", "Triangle"), ("Exercise book cover", "Rectangle"), ("Square floor tile", "Square")],
            "Coin -> Circle, Samosa -> Triangle, Book cover -> Rectangle, Floor tile -> Square.",
            "Look at the outline of each everyday object.",
        ),
        order_spec=(
            "MEDIUM", 1, "Order these shapes from the FEWEST sides to the MOST sides.",
            ["Circle (0 straight sides)", "Triangle (3 sides)", "Square (4 sides)", "Pentagon (5 sides)"],
            "0 < 3 < 4 < 5 straight sides.",
            "Count the straight sides on each shape.",
        ),
    ))

    # 1.6 Lines and Simple Patterns
    out.extend(build_from_spec(
        "substrand-math-g1-geometry-02",
        mc_specs=[
            ("EASY", 0, "Which object has a straight edge?", "A ruler", ["A football", "A banana", "A round plate"], "A ruler has a straight edge used to draw straight lines.", "Think of what you use to draw a straight line.", None),
            ("EASY", 0, "What kind of line is the edge of a round bicycle tyre?", "A curved line", ["A straight line", "A zigzag line", "A square line"], "A round wheel edge bends smoothly, forming a curved line.", "Does a tyre bend or stay flat?", None),
            ("EASY", 1, "Look at the pattern: Circle, Square, Circle, Square, Circle, ___. What comes next?", "Square", ["Circle", "Triangle", "Rectangle"], "The pattern repeats Circle then Square, so Square comes after Circle.", "Say the pattern out loud.", None),
            ("MEDIUM", 1, "Continue the number pattern: 2, 4, 6, 8, ___.", str(8 + 2), ["9", "12", "11"], "Each number increases by 2, so 8 + 2 = 10.", "Count forward by 2s.", {"op": "expr", "expr": "8 + 2"}),
            ("MEDIUM", 2, "Wanjiku threads Kenyan beads: Red, Yellow, Green, Red, Yellow, ___. Which bead comes next?", "Green", ["Red", "Yellow", "Blue"], "The repeating unit is Red-Yellow-Green, so Green follows Yellow.", "Look at the three colours that repeat.", None),
            ("MEDIUM", 1, "Continue the number pattern: 5, 10, 15, 20, ___.", str(20 + 5), ["21", "30", "22"], "The pattern adds 5 each time: 20 + 5 = 25.", "Add 5 to 20 to find the next number.", {"op": "expr", "expr": "20 + 5"}),
            ("HARD", 1, "Find the missing number in this pattern: 10, 20, ___, 40, 50.", str(20 + 10), ["25", "35", "22"], "The pattern counts by 10s, so 20 + 10 = 30.", "Check the jump between 10 and 20.", {"op": "expr", "expr": "20 + 10"}),
            ("HARD", 2, "Kamau makes a seed pattern: 1 bean, 2 maize seeds, 1 bean, 2 maize seeds. How many seeds are in 2 full repeats?", str(2 * (1 + 2)), ["3", "4", "8"], "One repeat has 1 + 2 = 3 seeds. Two repeats have 3 + 3 = 6 seeds.", "Count the seeds in one repeat, then double it.", {"op": "expr", "expr": "2 * (1 + 2)"}),
        ],
        sc_specs=[
            ("EASY", 2, "Zawadi arranges bottle tops on her desk in Kisumu: Blue, Red, Blue, Red, Blue.", "Which colour bottle top should she place next?", "Red", ["Blue", "Green", "Yellow"], "Blue and Red take turns, so Red comes after Blue.", "Notice the two colours alternating.", None),
            ("MEDIUM", 1, "Otieno writes house numbers along a path: 12, 14, 16, 18.", "What will the next house number be?", str(18 + 2), ["19", "22", "21"], "Each house number increases by 2: 18 + 2 = 20.", "Add 2 to 18.", {"op": "expr", "expr": "18 + 2"}),
            ("HARD", 1, "Chebet makes a bead bracelet using the rule: 2 red beads, then 1 white bead, repeated 4 times.", "How many red beads does she use in total?", str(2 * 4), ["4", "6", "12"], "2 red beads repeated 4 times is 2 + 2 + 2 + 2 = 8 red beads.", "Count 2 red beads four times.", {"op": "expr", "expr": "2 * 4"}),
        ],
        tf_specs=[
            ("EASY", 0, "True or False: A rainbow has a curved line shape.", True, "A rainbow arches across the sky in a curved line.", "Picture the shape of a rainbow in the sky."),
            ("EASY", 0, "True or False: The edge of a flat wooden desk is a curved line.", False, "A flat desk edge is a straight line, not curved.", "Touch the straight edge of your desk."),
            ("MEDIUM", 1, "True or False: In the pattern 3, 6, 9, 12, the next number is 15.", True, "The pattern adds 3 each time, and 12 + 3 = 15.", "Check how much is added each step."),
        ],
        fb_specs=[
            ("EASY", 0, "A line that bends smoothly like a letter C is called a ____ line.", ["curved", "Curved"], "Bending lines like the letter C are called curved lines.", "Choose between straight and curved.", None),
            ("MEDIUM", 1, "Complete the pattern: 10, 15, 20, ____, 30.", ["25"], "Adding 5 each time gives 20 + 5 = 25.", "Skip-count by 5s.", {"op": "expr", "expr": "20 + 5"}),
        ],
        ne_specs=[
            ("MEDIUM", 1, "What number comes next in the pattern: 4, 8, 12, 16, ...?", str(16 + 4), "The pattern adds 4 each time: 16 + 4 = 20.", "Add 4 to 16.", {"op": "expr", "expr": "16 + 4"}),
            ("HARD", 1, "What number comes next in the backward pattern: 50, 45, 40, 35, ...?", str(35 - 5), "Subtracting 5 each time gives 35 - 5 = 30.", "Count backward by 5 from 35.", {"op": "expr", "expr": "35 - 5"}),
        ],
        match_spec=(
            "EASY", 0, "Match each line type to an example.",
            [("Straight line", "Edge of a ruler"), ("Curved line", "Edge of a coin"), ("Wavy line", "Ripples on Lake Victoria"), ("Zigzag line", "Saw teeth")],
            "A ruler has straight edges, a coin has a curved edge, water ripples are wavy, and saw teeth are zigzag.",
            "Picture the shape of each everyday object.",
        ),
        order_spec=(
            "MEDIUM", 1, "Put these skip-counting numbers in the correct order.",
            ["10", "20", "30", "40"],
            "Counting forward by tens goes 10, 20, 30, 40.",
            "Start with the smallest ten.",
        ),
    ))

    return out


# ==============================================================================
# 2. ENGLISH (6 sub-strands x 20 = 120 questions)
# ==============================================================================

def build_english_g1() -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []

    # 2.1 Greetings, Polite Requests and Everyday Vocabulary
    out.extend(build_from_spec(
        "substrand-english-g1-listening-speaking-01",
        mc_specs=[
            ("EASY", 0, "What do you say when you meet your teacher at 8:00 in the morning?", "Good morning", ["Good night", "Good evening", "Goodbye"], "We say 'Good morning' when greeting someone in the morning.", "Think of the morning greeting.", None),
            ("EASY", 1, "Which polite word do you say when someone gives you a pencil?", "Thank you", ["Sorry", "Go away", "Never"], "We say 'Thank you' to show gratitude when given something.", "What do polite children say after receiving a gift?", None),
            ("EASY", 2, "Which of these is a classroom object used for writing on a blackboard?", "Chalk", ["Sufuria", "Blanket", "Pillow"], "Teachers use chalk to write on a blackboard in class.", "Think of what is found in a classroom.", None),
            ("MEDIUM", 1, "You accidentally step on Otieno's foot in class. What should you say?", "I am sorry", ["Thank you", "Good afternoon", "Welcome"], "We say 'I am sorry' when we make a mistake or hurt someone by accident.", "Which polite phrase apologises?", None),
            ("MEDIUM", 0, "It is 3:00 after lunch. How should Wanjiku greet her neighbour?", "Good afternoon", ["Good morning", "Good night", "See you yesterday"], "After midday until evening, we greet people with 'Good afternoon'.", "Think about the time right after lunch.", None),
            ("MEDIUM", 2, "At a Kenyan market, which person sells vegetables and fruit?", "A greengrocer", ["A pilot", "A dentist", "A sailor"], "A greengrocer (mama mboga) sells fresh fruits and vegetables.", "Think of who works at a vegetable stall.", None),
            ("HARD", 1, "You need to pass in front of two elders talking in the hallway. What is the most polite phrase to use?", "Excuse me, please", ["Move now", "Good morning", "Thank you very much"], "Saying 'Excuse me, please' politely asks permission to pass.", "Choose the phrase used before passing someone.", None),
            ("HARD", 2, "Which group lists ONLY family members?", "Mother, father, sister, uncle", ["Mother, desk, book, aunt", "Brother, mango, cousin, chair", "Father, chalk, sister, cow"], "Mother, father, sister, and uncle are all people in a family.", "Check that every word in the list is a person in a family.", None),
        ],
        sc_specs=[
            ("EASY", 1, "Amina wants to borrow a rubber from Kamau during art class.", "What is the polite way for Amina to ask?", "May I borrow your rubber, please?", ["Give me your rubber now.", "I want that rubber.", "Take this rubber."], "Using 'May I... please?' makes a request polite.", "Look for the polite word 'please'.", None),
            ("MEDIUM", 0, "Baraka finishes his supper at 8:30 in the evening and goes to bed.", "What should he say to his parents before sleeping?", "Good night", ["Good afternoon", "Good morning", "Excuse me"], "We say 'Good night' before going to sleep.", "Which greeting is used at bedtime?", None),
            ("HARD", 1, "Chebet's friend says, 'Thank you for sharing your mango with me.'", "What is the best polite reply for Chebet?", "You are welcome", ["I am sorry", "Excuse me", "Good morning"], "We reply 'You are welcome' when someone thanks us.", "Think of the polite response to 'Thank you'.", None),
        ],
        tf_specs=[
            ("EASY", 1, "True or False: Saying 'please' when asking for help shows good manners.", True, "'Please' is a polite word that shows respect and good manners.", "Is 'please' a polite word?"),
            ("EASY", 0, "True or False: We say 'Good night' when we arrive at school in the morning.", False, "We say 'Good morning' when we arrive at school, not 'Good night'.", "Think of when we say 'Good night'."),
            ("MEDIUM", 2, "True or False: A desk, a duster, and a blackboard are all found in a classroom.", True, "Desks, dusters, and blackboards are everyday classroom items.", "Look around a Grade 1 classroom."),
        ],
        fb_specs=[
            ("EASY", 1, "When someone helps you, you say ____ you.", ["thank", "Thank"], "We say 'thank you' when someone helps us.", "Fill in the polite word before 'you'.", None),
            ("MEDIUM", 0, "When you meet your friend at 9:00 in the morning, you say Good ____.", ["morning", "Morning"], "9:00 a.m. is in the morning, so we say 'Good morning'.", "Name the time of day before noon.", None),
            ("MEDIUM", 1, "When you bump into someone by mistake, you say I am ____.", ["sorry", "Sorry"], "We say 'I am sorry' to apologise.", "Which word means you apologise?", None),
            ("HARD", 2, "Your mother's sister is your ____.", ["aunt", "Aunt"], "A mother's or father's sister is called an aunt.", "Name the family member who is your parent's sister.", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 1, "Match each situation to the right polite words.",
            [("Asking for a pen", "Please"), ("Receiving a gift", "Thank you"), ("Making a mistake", "Sorry"), ("Needing to pass", "Excuse me")],
            "We say Please to ask, Thank you to receive, Sorry for a mistake, and Excuse me to pass.",
            "Think about what you say in each polite situation.",
        ),
        order_spec=(
            "MEDIUM", 0, "Order these greetings from earliest in the day to latest at night.",
            ["Good morning", "Good afternoon", "Good evening", "Good night"],
            "A day moves from morning to afternoon, then evening, then night.",
            "Start with the greeting you use when you wake up.",
        ),
    ))

    # 2.2 Phonics, Letter Sounds and Rhyming Words
    out.extend(build_from_spec(
        "substrand-english-g1-listening-speaking-02",
        mc_specs=[
            ("EASY", 0, "What is the beginning sound in the word 'ball'?", "/b/ as in bag", ["/m/ as in mat", "/s/ as in sun", "/t/ as in tap"], "'Ball' starts with the letter b, making the /b/ sound.", "Say 'ball' slowly and listen to the first sound.", None),
            ("EASY", 2, "Which word rhymes with 'cat'?", "hat", ["cup", "dog", "pen"], "'Cat' and 'hat' both end with the '-at' sound.", "Listen for the same ending sound as 'cat'.", None),
            ("EASY", 1, "Which short vowel sound is in the middle of the word 'sun'?", "u", ["a", "i", "o"], "S-u-n has the short vowel 'u' in the middle.", "Sound out s-u-n letter by letter.", None),
            ("MEDIUM", 0, "What is the ending sound of the word 'map'?", "/p/ as in cup", ["/m/ as in man", "/t/ as in pot", "/g/ as in bag"], "'Map' ends with the letter p (/p/ sound).", "Listen to the very last sound in 'map'.", None),
            ("MEDIUM", 2, "Which word rhymes with 'pin'?", "tin", ["pan", "pot", "pet"], "'Pin' and 'tin' both end with the '-in' sound.", "Find the word that ends in '-in'.", None),
            ("MEDIUM", 1, "Which word has the short 'e' vowel sound?", "hen", ["hat", "hot", "hut"], "'Hen' has the short 'e' sound in the middle.", "Check the middle letter of each three-letter word.", None),
            ("HARD", 2, "Which pair of words does NOT rhyme?", "bed and bag", ["dog and log", "cup and pup", "man and fan"], "'Bed' (-ed) and 'bag' (-ag) have different ending sounds.", "Say each pair aloud to hear the endings.", None),
            ("HARD", 0, "Change the first letter of 'mat' to 's'. What new word do you get?", "sat", ["map", "sit", "sam"], "Replacing 'm' with 's' in 'mat' makes 'sat'.", "Blend /s/ + /at/.", None),
        ],
        sc_specs=[
            ("EASY", 0, "Wanjiku sees a goat, a girl, and a gate on her way to school.", "Which letter sound do all three words start with?", "/g/", ["/b/", "/d/", "/k/"], "Goat, girl, and gate all begin with the /g/ sound.", "Listen to the first sound of goat, girl, and gate.", None),
            ("MEDIUM", 2, "In a Kisumu rhyme game, Otieno says 'pot' and asks his friend for a rhyming word.", "Which word should his friend say?", "hot", ["pat", "pet", "pit"], "'Pot' and 'hot' both end with the '-ot' sound.", "Look for a word ending in '-ot'.", None),
            ("HARD", 1, "Amina is building CVC words with the middle vowel 'o' from letters d, g, p, t.", "Which word uses the short 'o' sound correctly?", "dog", ["dig", "dug", "bag"], "'Dog' has the short 'o' vowel in the middle.", "Check which word has 'o' between two consonants.", None),
        ],
        tf_specs=[
            ("EASY", 2, "True or False: 'Sun' and 'run' are rhyming words.", True, "Both 'sun' and 'run' end with the '-un' sound.", "Say 'sun' and 'run' aloud."),
            ("EASY", 0, "True or False: The word 'fish' begins with the letter 'p'.", False, "'Fish' begins with the letter 'f' (/f/ sound), not 'p'.", "Listen to the first sound of 'fish'."),
            ("MEDIUM", 1, "True or False: The word 'pig' has the short vowel 'i' in the middle.", True, "P-i-g has the short 'i' sound between p and g.", "Sound out p-i-g."),
        ],
        fb_specs=[
            ("EASY", 1, "Fill in the missing vowel for the animal that barks: d____g.", ["o", "O"], "The word is 'dog', with the short vowel 'o'.", "Say 'dog' and listen to the middle vowel.", None),
            ("MEDIUM", 2, "A word that rhymes with 'pen' and names a farm bird is h____n.", ["e", "E"], "'Hen' rhymes with 'pen' and names a chicken.", "Which bird rhymes with 'pen'?", None),
            ("MEDIUM", 0, "The word 'cup' ends with the letter ____.", ["p", "P"], "C-u-p ends with the letter 'p'.", "Look at the last letter of 'cup'.", None),
            ("HARD", 1, "Fill in the missing vowel to name something we sleep on: b____d.", ["e", "E"], "'Bed' has the short vowel 'e'.", "Sound out b-e-d.", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 2, "Match each word to a word that rhymes with it.",
            [("cat", "mat"), ("dog", "log"), ("sun", "bun"), ("pen", "ten")],
            "cat/mat (-at), dog/log (-og), sun/bun (-un), pen/ten (-en) are rhyming pairs.",
            "Match words that have the same ending sound.",
        ),
        order_spec=(
            "MEDIUM", 1, "Arrange the five English vowels in alphabetical order.",
            ["a", "e", "i", "o", "u"],
            "The five vowels in order are a, e, i, o, u.",
            "Recite the five vowels from A to U.",
        ),
    ))

    # 2.3 Reading Short Sentences and Picture Stories
    out.extend(build_from_spec(
        "substrand-english-g1-reading-01",
        mc_specs=[
            ("EASY", 0, "Read: 'Kamau has a red ball.' What colour is Kamau's ball?", "Red", ["Blue", "Green", "Yellow"], "The sentence clearly states that Kamau has a red ball.", "Read the word right before 'ball'.", None),
            ("EASY", 1, "Read: 'The little cat drinks milk.' Who drinks milk?", "The little cat", ["A big dog", "A cow", "A bird"], "The character doing the action in the sentence is the little cat.", "Find who is drinking.", None),
            ("EASY", 2, "Which sentence matches a picture of a girl reading a book?", "Amina reads her book.", ["Amina kicks a ball.", "Amina cooks ugali.", "Amina climbs a tree."], "'Amina reads her book' describes a girl reading.", "Match the action word to reading.", None),
            ("MEDIUM", 1, "Read: 'Baraka waters the maize plants every morning.' What does Baraka do?", "He waters the maize plants", ["He sells mangoes", "He sweeps the road", "He feeds the goats"], "The sentence tells us Baraka waters the maize plants.", "Look at the action right after 'Baraka'.", None),
            ("MEDIUM", 0, "Read: 'Mother puts sweet bananas in a basket.' Where are the bananas?", "In a basket", ["On a roof", "Under a bed", "In a river"], "The sentence says the bananas are in a basket.", "Find the place word at the end of the sentence.", None),
            ("MEDIUM", 2, "Read: 'The sun is bright and hot today.' What kind of weather is the story about?", "Sunny weather", ["Rainy weather", "Cold night", "Heavy storm"], "A bright and hot sun describes sunny weather.", "Think of what a bright sun means.", None),
            ("HARD", 1, "Read: 'Zawadi lost her blue pencil. Otieno found it under the desk and gave it back.' Why was Zawadi happy?", "Otieno returned her lost pencil", ["She bought a new bag", "It started to rain", "School closed early"], "Zawadi was happy because Otieno found and returned her lost pencil.", "Read both sentences to see how the problem was solved.", None),
            ("HARD", 2, "Read: 'Chebet packed her bag, wore her uniform, and walked to the gate.' Where is Chebet going?", "To school", ["To sleep", "To swim", "To harvest tea"], "Packing a bag and wearing a uniform shows Chebet is going to school.", "Use the clues 'bag' and 'uniform'.", None),
        ],
        sc_specs=[
            ("EASY", 1, "Story: 'Mwangi has a brown puppy named Simba. Simba likes to run in the compound.'", "What is the name of Mwangi's puppy?", "Simba", ["Mwangi", "Brown", "Compound"], "The story says the puppy is named Simba.", "Look for the puppy's name in the first sentence.", None),
            ("MEDIUM", 0, "Story: 'Akinyi and her brother walk to the river in Kisumu. They carry clean jerrycans.'", "What do Akinyi and her brother carry?", "Clean jerrycans", ["Heavy stones", "Storybooks", "Ripe mangoes"], "The second sentence says they carry clean jerrycans.", "Read the second sentence carefully.", None),
            ("HARD", 1, "Story: 'It began to rain heavily in Nyeri. Njoroge opened his umbrella and shared it with his little sister.'", "What kind of brother is Njoroge?", "Kind and caring", ["Angry and loud", "Lazy and slow", "Selfish and rude"], "Sharing his umbrella in the rain shows Njoroge is kind and caring.", "Think about what sharing shows about a person.", None),
        ],
        tf_specs=[
            ("EASY", 0, "True or False: In the sentence 'The hen sits on three eggs', the hen has three eggs.", True, "The sentence directly says the hen sits on three eggs.", "Read the number in the sentence."),
            ("EASY", 1, "True or False: In 'Otieno rides a blue bicycle', Otieno is driving a bus.", False, "The sentence says Otieno rides a bicycle, not a bus.", "Check what Otieno is riding."),
            ("MEDIUM", 2, "True or False: The sentence 'The baby is sleeping' means the baby is making loud noise.", False, "A sleeping baby is resting quietly, not making loud noise.", "Think about what sleeping means."),
        ],
        fb_specs=[
            ("EASY", 0, "Read: 'The cow eats green grass.' The cow eats green ____.", ["grass", "Grass"], "The sentence says the cow eats green grass.", "Find the last word in the story sentence.", None),
            ("MEDIUM", 1, "Read: 'Fatuma bakes sweet bread.' The main character in this sentence is ____.", ["Fatuma"], "Fatuma is the person doing the action.", "Who bakes the bread?", None),
            ("MEDIUM", 2, "Read: 'The children wash their hands with soap.' They use ____ to clean their hands.", ["soap", "Soap"], "The sentence states they wash with soap.", "Check what they use to wash.", None),
            ("HARD", 1, "Read: 'Juma dropped his cup and it broke. He swept up the pieces safely.' Juma broke his ____.", ["cup", "Cup"], "The first sentence says Juma dropped his cup and it broke.", "What did Juma drop?", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 2, "Match each short sentence to its meaning.",
            [("The dog barks.", "A pet makes a sound"), ("Wanjiku sweeps the floor.", "A girl cleans the room"), ("The rain falls.", "Water drops from the sky"), ("Kamau reads a story.", "A boy looks at words in a book")],
            "Each sentence matches the everyday action it describes.",
            "Connect each sentence to what is happening.",
        ),
        order_spec=(
            "MEDIUM", 1, "Put these short story events in the right order from first to last.",
            ["Amina wakes up early.", "She brushes her teeth.", "She eats warm porridge.", "She walks to school."],
            "First wake up, then brush teeth, then eat breakfast, then walk to school.",
            "Think of what happens first in the morning.",
        ),
    ))

    # 2.4 Sight Words and Naming Words
    out.extend(build_from_spec(
        "substrand-english-g1-reading-02",
        mc_specs=[
            ("EASY", 1, "Which word is a naming word (noun) for an animal?", "goat", ["run", "big", "the"], "'Goat' is a noun that names an animal.", "Pick the word that names a living animal.", None),
            ("EASY", 2, "What is the plural (more than one) of 'book'?", "books", ["book", "bookes", "boks"], "We add '-s' to 'book' to make 'books'.", "Add 's' to show more than one book.", None),
            ("EASY", 0, "Choose the right sight word: '____ is my best friend.'", "She", ["Run", "Red", "Cup"], "'She' is a sight word that fits at the start of the sentence.", "Read each choice in the blank.", None),
            ("MEDIUM", 1, "Which word is a naming word (noun) for a place in Kenya?", "Mombasa", ["jump", "happy", "fast"], "Mombasa is the name of a Kenyan city (a place).", "Look for the name of a town or city.", None),
            ("MEDIUM", 2, "What is the plural of 'box'?", "boxes", ["boxs", "box", "boxies"], "Words ending in 'x' take '-es' in the plural: box -> boxes.", "Add '-es' to words ending in x.", None),
            ("MEDIUM", 0, "Choose the best sight word: 'We walk ____ school together.'", "to", ["two", "at", "on"], "We say 'walk to school' to show direction.", "Which small word shows where we are going?", None),
            ("HARD", 2, "What is the plural of 'child'?", "children", ["childs", "childes", "childrens"], "'Child' has an irregular plural: one child, many children.", "Think: one child, two ___.", None),
            ("HARD", 1, "In the sentence 'The teacher carried a heavy bag to class', how many naming words (nouns) are there?", "3", ["1", "2", "4"], "The three nouns are 'teacher' (person), 'bag' (thing), and 'class' (place).", "Count every word that names a person, place, or thing.", None),
        ],
        sc_specs=[
            ("EASY", 2, "Wanjiku has one mango on her plate, and her brother gives her two more.", "Now she has three ____.", "mangoes", ["mango", "mangos", "mangoe"], "The plural of mango is 'mangoes'.", "Choose the plural form for more than one mango.", None),
            ("MEDIUM", 0, "Otieno is reading a wall chart with high-frequency sight words: the, and, with, from.", "Which sight word completes: 'I eat ugali ____ sukuma wiki.'?", "and", ["from", "the", "my"], "'And' joins two foods eaten together.", "Which word joins two things?", None),
            ("HARD", 1, "On a trip to Nairobi National Park, Chebet saw a lion, a giraffe, and a bus.", "Which of these is a naming word for a THING, not an animal?", "bus", ["lion", "giraffe", "park"], "A bus is a thing (vehicle), while lion and giraffe are animals.", "Pick the non-living object.", None),
        ],
        tf_specs=[
            ("EASY", 1, "True or False: 'Nairobi' is a naming word for a place.", True, "Nairobi is the name of the capital city of Kenya.", "Is Nairobi a place?"),
            ("EASY", 2, "True or False: The plural of 'cup' is 'cups'.", True, "We add '-s' to 'cup' to form 'cups'.", "Add 's' for more than one cup."),
            ("MEDIUM", 1, "True or False: The word 'jump' is a naming word for a person.", False, "'Jump' is an action word (verb), not a naming word (noun).", "Can you do the action 'jump'?"),
        ],
        fb_specs=[
            ("EASY", 2, "One cat, two ____.", ["cats"], "Add '-s' to 'cat' to make 'cats'.", "Write the plural of cat.", None),
            ("MEDIUM", 0, "Complete with a sight word: 'This ____ my classroom.'", ["is"], "'Is' connects 'This' to 'my classroom'.", "Use a 2-letter sight word.", None),
            ("MEDIUM", 2, "One bus, three ____.", ["buses"], "Words ending in 's' take '-es' in the plural: buses.", "Add '-es' to bus.", None),
            ("HARD", 2, "One tooth, many ____.", ["teeth"], "'Tooth' has the irregular plural 'teeth'.", "What do you brush in your mouth every morning?", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 2, "Match each singular noun to its plural form.",
            [("One tree", "Many trees"), ("One bench", "Many benches"), ("One dish", "Many dishes"), ("One boy", "Many boys")],
            "tree->trees, bench->benches, dish->dishes, boy->boys.",
            "Match one item to more than one.",
        ),
        order_spec=(
            "MEDIUM", 1, "Arrange these naming words in alphabetical order (A to Z).",
            ["apple", "banana", "mango", "orange"],
            "A comes before B, B before M, and M before O.",
            "Look at the first letter of each fruit name.",
        ),
    ))

    # 2.5 Action Words and Simple Present Sentences
    out.extend(build_from_spec(
        "substrand-english-g1-grammar-writing-01",
        mc_specs=[
            ("EASY", 0, "Which word is an action word (verb)?", "run", ["table", "blue", "desk"], "'Run' tells what someone does, so it is an action word.", "Pick the word you can act out.", None),
            ("EASY", 1, "Complete the sentence: 'I ____ in Grade 1.'", "am", ["is", "are", "be"], "We always use 'am' with 'I': 'I am in Grade 1.'", "Which word goes with 'I'?", None),
            ("EASY", 1, "Complete the sentence: 'Wanjiku ____ happy today.'", "is", ["am", "are", "were"], "We use 'is' for one person: 'Wanjiku is happy.'", "Wanjiku is one person.", None),
            ("MEDIUM", 1, "Complete the sentence: 'The pupils ____ singing a Kenyan song.'", "are", ["is", "am", "was"], "'Pupils' is more than one person, so we use 'are'.", "Use 'are' for more than one.", None),
            ("MEDIUM", 2, "Choose the right doing word: 'Kamau ____ his teeth every morning.'", "brushes", ["brush", "brushing", "brushed"], "For one person (Kamau) in simple present, we say 'brushes'.", "Read the sentence aloud to hear which sounds right.", None),
            ("MEDIUM", 0, "Find the action word in this sentence: 'The bird flies over the tall tree.'", "flies", ["bird", "tall", "tree"], "'Flies' tells what the bird does.", "Ask: What is the bird doing?", None),
            ("HARD", 2, "Choose the correct sentence in the simple present tense.", "The children play football after school.", ["The children plays football after school.", "The children am play football after school.", "The children is play football after school."], "With plural 'children', we use 'play' without '-s'.", "Check whether 'children' is one or many.", None),
            ("HARD", 1, "Complete the sentence: 'My brother and I ____ good friends.'", "are", ["is", "am", "was"], "'My brother and I' is two people (we), so we use 'are'.", "Count how many people are in the subject.", None),
        ],
        sc_specs=[
            ("EASY", 0, "At break time in Eldoret, Baraka kicks the ball across the field.", "What is the action word in this story?", "kicks", ["ball", "field", "Baraka"], "'Kicks' is the action Baraka is doing.", "Find the doing word.", None),
            ("MEDIUM", 1, "Amina introduces herself to a new pupil in class.", "Which sentence is correct?", "I am Amina and you are my friend.", ["I is Amina and you am my friend.", "I are Amina and you is my friend.", "I am Amina and you is my friend."], "Use 'I am' and 'you are'.", "Check the words that pair with 'I' and 'you'.", None),
            ("HARD", 2, "Every evening in Nyeri, Grandmother tells stories while the children listen.", "Which two words are the action words?", "tells and listen", ["evening and stories", "Grandmother and children", "every and while"], "'Tells' and 'listen' are the two doing words.", "Look for what Grandmother and the children do.", None),
        ],
        tf_specs=[
            ("EASY", 0, "True or False: 'Clap' is an action word.", True, "Clapping is something you can do with your hands, so 'clap' is an action word.", "Can you clap?"),
            ("EASY", 1, "True or False: We say 'She are my sister.'", False, "For one person (She), we say 'She is my sister.'", "Check if 'she' uses 'is' or 'are'."),
            ("MEDIUM", 1, "True or False: We use 'are' when talking about two or more people.", True, "Plural subjects like 'they' and 'we' use 'are'.", "Think of 'They ___ playing.'"),
        ],
        fb_specs=[
            ("EASY", 1, "I ____ six years old.", ["am"], "We always use 'am' after 'I'.", "Use is, am, or are.", None),
            ("MEDIUM", 1, "The goats ____ eating grass.", ["are"], "'Goats' is plural, so we use 'are'.", "Is 'goats' one or many?", None),
            ("MEDIUM", 2, "Otieno ____ clean water every day. (drink / drinks)", ["drinks"], "With one person (Otieno), we add '-s' to make 'drinks'.", "Choose between drink and drinks.", None),
            ("HARD", 2, "We ____ our classroom clean every Friday. (keep / keeps)", ["keep"], "With 'We', we use the base form 'keep'.", "Choose between keep and keeps.", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 1, "Match each subject to the right word (am, is, or are).",
            [("I", "am a pupil"), ("He", "is tall"), ("They", "are singing"), ("The cat", "is sleeping")],
            "I am, He is, They are, The cat is.",
            "Remember: I -> am, one -> is, many -> are.",
        ),
        order_spec=(
            "MEDIUM", 0, "Order these actions to show how to wash your hands.",
            ["Wet your hands", "Rub with soap", "Rinse with clean water", "Dry with a clean towel"],
            "Wet, rub with soap, rinse, and dry.",
            "Think of what you do first at the tap.",
        ),
    ))

    # 2.6 Capital Letters, Full Stops and Sentence Order
    out.extend(build_from_spec(
        "substrand-english-g1-grammar-writing-02",
        mc_specs=[
            ("EASY", 0, "Which word MUST begin with a capital letter anywhere in a sentence?", "Kenya", ["book", "tree", "chair"], "'Kenya' is the name of a country, so it always starts with a capital letter.", "Look for the special name of a country.", None),
            ("EASY", 1, "Which mark goes at the end of a telling sentence like 'The cow is brown'?", "A full stop (.)", ["A question mark (?)", "A comma (,)", "No mark"], "Telling sentences end with a full stop (.).", "Is this sentence telling or asking?", None),
            ("EASY", 1, "Which mark goes at the end of an asking sentence like 'Where is my bag'?", "A question mark (?)", ["A full stop (.)", "A dash (-)", "A comma (,)"], "Questions end with a question mark (?).", "Notice the asking word 'Where'.", None),
            ("MEDIUM", 0, "Which sentence uses capital letters correctly?", "Wanjiku lives in Nakuru.", ["wanjiku lives in nakuru.", "Wanjiku lives in nakuru.", "wanjiku lives in Nakuru."], "Both the start of the sentence ('Wanjiku') and the town name ('Nakuru') need capital letters.", "Check the first word and the town name.", None),
            ("MEDIUM", 2, "Which sentence has the words in the correct order?", "The boy eats a mango.", ["Eats the boy mango a.", "Mango a the boy eats.", "Boy the eats mango a."], "'The boy eats a mango.' makes clear sense.", "Read each choice aloud.", None),
            ("MEDIUM", 1, "Which sentence is a question?", "What is your name?", ["My name is Zawadi.", "Close the door.", "The sun is hot."], "'What is your name?' asks something and ends with a question mark.", "Look for the asking sentence.", None),
            ("HARD", 0, "Which sentence has ALL capital letters and punctuation correct?", "Did Kamau visit Mombasa?", ["did Kamau visit Mombasa?", "Did kamau visit Mombasa.", "Did Kamau visit mombasa?"], "'Did' starts the sentence, 'Kamau' and 'Mombasa' are names, and it ends with '?'.", "Check every name and the end mark.", None),
            ("HARD", 2, "Arrange these jumbled words: 'red / has / Amina / bag / a'. Which sentence is right?", "Amina has a red bag.", ["Amina a red bag has.", "Has Amina a bag red.", "A red bag Amina has."], "Subject (Amina) + verb (has) + object (a red bag) gives 'Amina has a red bag.'", "Start with the person's name.", None),
        ],
        sc_specs=[
            ("EASY", 0, "Otieno writes his name on his exercise book cover: 'otieno'.", "How should he fix his name?", "Start it with a capital O: Otieno", ["Make all letters small", "Remove the letter o", "Add a question mark"], "People's names always start with a capital letter.", "What kind of letter starts a name?", None),
            ("MEDIUM", 1, "Chebet writes: 'Can we play outside' and forgets the end mark.", "Which punctuation mark should she add at the end?", "Question mark (?)", ["Full stop (.)", "Comma (,)", "Nothing"], "'Can we play outside?' is an asking sentence, so it needs a question mark.", "Is Chebet asking or telling?", None),
            ("HARD", 2, "Baraka dropped word cards on the floor: 'school', 'to', 'walk', 'We', '.'.", "What is the correct sentence?", "We walk to school.", ["Walk we to school.", "School to we walk.", "To school walk We."], "Start with the capital word 'We': 'We walk to school.'", "Look for the word with a capital letter first.", None),
        ],
        tf_specs=[
            ("EASY", 0, "True or False: Every sentence begins with a capital letter.", True, "All English sentences start with a capital letter.", "Look at the first letter of any sentence."),
            ("EASY", 1, "True or False: A telling sentence ends with a question mark.", False, "A telling sentence ends with a full stop (.), not a question mark.", "Think of what ends a telling sentence."),
            ("MEDIUM", 0, "True or False: Days of the week like Monday and Friday start with capital letters.", True, "Names of days of the week are proper nouns and begin with capital letters.", "Check how 'Monday' is written."),
        ],
        fb_specs=[
            ("EASY", 0, "Write the name 'amina' with a capital first letter: ____.", ["Amina"], "Names begin with a capital letter, so 'Amina'.", "Capitalise the first letter.", None),
            ("MEDIUM", 1, "Put the right mark at the end: 'The hen is white____'", ["."], "This is a telling sentence, so it ends with a full stop (.).", "Is it telling or asking?", None),
            ("MEDIUM", 1, "Put the right mark at the end: 'Who is at the door____'", ["?"], "'Who is at the door?' is a question, so it ends with '?'.", "Notice the asking word 'Who'.", None),
            ("HARD", 0, "The capital city of Kenya is written with a capital N: ____.", ["Nairobi"], "'Nairobi' is a city name and starts with capital N.", "Spell Kenya's capital city with a capital letter.", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 1, "Match each sentence type to its rule.",
            [("Start of a sentence", "Capital letter"), ("Name of a person", "Capital letter"), ("End of a telling sentence", "Full stop (.)"), ("End of an asking sentence", "Question mark (?)")],
            "Sentences and names start with capitals; telling sentences end with '.', questions end with '?'.",
            "Connect each writing rule to its mark or letter.",
        ),
        order_spec=(
            "MEDIUM", 2, "Arrange these words to make a correct sentence.",
            ["The", "dog", "runs", "fast."],
            "'The dog runs fast.' starts with capital 'The' and ends with 'fast.'",
            "Put the capital word first and the word with the full stop last.",
        ),
    ))

    return out


# ==============================================================================
# 3. KISWAHILI (6 sub-strands x 20 = 120 questions — ALL in Grade 1 Kiswahili)
# ==============================================================================

def build_kiswahili_g1() -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []

    # 3.1 Maamkizi, Adabu na Msamiati wa Nyumbani
    out.extend(build_from_spec(
        "substrand-kiswahili-g1-kusikiliza-kuzungumza-01",
        mc_specs=[
            ("EASY", 0, "Mtoto anapomwamkia mzee 'Shikamoo', mzee hujibu vipi?", "Marahaba", ["Asante", "Samahani", "Kwaheri"], "Jibu sahihi la maamkizi ya 'Shikamoo' ni 'Marahaba'.", "Kumbuka jibu la heshima kutoka kwa mzee.", None),
            ("EASY", 0, "Rafiki yako akikuuliza 'Hujambo?', unajibu vipi?", "Sijambo", ["Hatujambo", "Marahaba", "Tafadhali"], "Mtu mmoja akiulizwa 'Hujambo?' hujibu 'Sijambo'.", "Jibu la 'Hujambo' huanza na 'Si-'.", None),
            ("EASY", 2, "Ni kitu gani kati ya hivi kinatumika kupikia chakula nyumbani?", "Sufuria", ["Kalamu", "Kiatu", "Mpira"], "Sufuria hutumika kupikia chakula kama ugali na mboga nyumbani.", "Fikiria chombo kinachowekwa mekoni.", None),
            ("MEDIUM", 1, "Unapotaka kuomba kalamu kwa rafiki yako darasani, unatumia neno lipi la adabu?", "Tafadhali", ["Kwaheri", "Hapana", "Usiku mwema"], "Neno 'tafadhali' hutumika kuomba kitu kwa heshima.", "Ni neno gani linaonyesha heshima unapoomba?", None),
            ("MEDIUM", 2, "Mama wa mama yako au baba yako anaitwa nani?", "Nyanya", ["Mjomba", "Kaka", "Dada"], "Nyanya (au bibi) ni mama wa mama yako au baba yako.", "Fikiria mzee wa kike katika familia.", None),
            ("MEDIUM", 1, "Ukifanya kosa au kumkanyaga mwenzako bila kukusudia, unasema nini?", "Samahani", ["Asante", "Karibu", "Habari"], "Tunasema 'Samahani' tunapoomba radhi baada ya kufanya kosa.", "Ni neno lipi la kuomba msamaha?", None),
            ("HARD", 0, "Mwalimu akiwauliza wanafunzi wote darasani 'Hamjambo?', wanafunzi hujibu vipi?", "Hatujambo", ["Sijambo", "Marahaba", "Kwaheri"], "Wanafunzi wengi (wingi) hujibu 'Hatujambo'.", "Kumbuka wao ni wengi, si mmoja.", None),
            ("HARD", 2, "Ni kundi lipi lina vitu vya nyumbani PEKEE?", "Kitanda, kiti, meza, kikombe", ["Kitanda, simba, meza, jua", "Kiti, mbuzi, kalamu, mti", "Meza, gari, mvua, ndege"], "Kitanda, kiti, meza na kikombe vyote ni vitu vya nyumbani.", "Angalia kama kila neno ni kifaa cha nyumbani.", None),
        ],
        sc_specs=[
            ("EASY", 0, "Asubuhi mapema, Wanjiku anakutana na babu yake nyumbani kwao Nyeri.", "Je, Wanjiku anapaswa kumwamkia babu yake vipi?", "Shikamoo babu", ["Kwaheri babu", "Usiku mwema babu", "Samahani babu"], "Watoto huwaamkia wazee kwa kusema 'Shikamoo' ili kuonyesha heshima.", "Ni maamkizi yapi ya kuheshimu wazee?", None),
            ("MEDIUM", 1, "Otieno anampa Baraka embe tamu wakati wa mapumziko shuleni.", "Baraka anapaswa kumwambia Otieno nini?", "Asante sana", ["Samahani sana", "Tafadhali sana", "Hujambo sana"], "Tunapopewa kitu au kusaidiwa, tunasema 'Asante'.", "Ni neno lipi la kushukuru?", None),
            ("HARD", 1, "Mgeni anabisha hodi nyumbani kwa kina Chebet. Chebet anafungua mlango.", "Chebet anamkaribisha mgeni kwa kusema nini?", "Karibu ndani", ["Nenda nje", "Samahani mgeni", "Kwaheri mgeni"], "Neno 'Karibu' hutumika kumkaribisha mgeni kwa heshima.", "Ni neno lipi hutumika kumkaribisha mgeni?", None),
        ],
        tf_specs=[
            ("EASY", 1, "Kweli au Si kweli: Kusema 'Asante' unapopewa zawadi ni tabia nzuri ya adabu.", True, "Kweli! Neno 'Asante' linaonyesha shukrani na adabu njema.", "Je, kushukuru ni adabu njema?"),
            ("EASY", 0, "Kweli au Si kweli: Mtu akisema 'Habari ya asubuhi?', tunajibu 'Kwaheri'.", False, "Si kweli. Tunajibu 'Nzuri' au 'Njema', si 'Kwaheri'.", "Je, tunajibuje salamu ya 'Habari'?"),
            ("MEDIUM", 2, "Kweli au Si kweli: Kaka ni ndugu wa kiume katika familia.", True, "Kweli! Kaka ni ndugu wa kiume na dada ni ndugu wa kike.", "Tofautisha kaka na dada."),
        ],
        fb_specs=[
            ("EASY", 0, "Ukisalimiwa 'Shikamoo', unajibu ____.", ["Marahaba", "marahaba"], "Jibu sahihi la Shikamoo ni Marahaba.", "Andika jibu la mzee kwa Shikamoo.", None),
            ("MEDIUM", 1, "Unapoomba maji ya kunywa, unasema: ____ nipe maji.", ["Tafadhali", "tafadhali"], "Neno la adabu la kuomba ni 'Tafadhali'.", "Tumia neno la adabu la kuomba.", None),
            ("MEDIUM", 2, "Tunakunywa chai kwa kutumia ____.", ["kikombe", "Kikombe"], "Kikombe ni chombo cha kunywea chai.", "Taja chombo cha kunywea chai.", None),
            ("HARD", 0, "Unapoagana na rafiki yako jioni baada ya shule, unamwambia ____.", ["Kwaheri", "kwaheri"], "Neno 'Kwaheri' hutumika tunapoagana.", "Tunasema nini tunapoagana?", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 0, "Oanisha kila salamu au neno la adabu na matumizi yake.",
            [("Shikamoo", "Kuamkia mzee"), ("Asante", "Kushukuru"), ("Samahani", "Kuomba radhi"), ("Tafadhali", "Kuomba kitu kwa heshima")],
            "Shikamoo ni kwa mzee, Asante ni kushukuru, Samahani ni kuomba radhi, na Tafadhali ni kuomba.",
            "Husisha kila neno na wakati linapotumika.",
        ),
        order_spec=(
            "MEDIUM", 0, "Panga mazungumzo haya ya asubuhi kwa mpangilio sahihi.",
            ["Amina: Shikamoo mwalimu.", "Mwalimu: Marahaba Amina. Hujambo?", "Amina: Sijambo mwalimu.", "Mwalimu: Karibu darasani."],
            "Kwanza mwanafunzi anatoa salamu, mwalimu anajibu na kuuliza hali, mwanafunzi anajibu, kisha anakaribishwa.",
            "Anza na salamu ya Amina kwa mwalimu.",
        ),
    ))

    # 3.2 Sauti za Herufi na Silabi Rahisi
    out.extend(build_from_spec(
        "substrand-kiswahili-g1-kusikiliza-kuzungumza-02",
        mc_specs=[
            ("EASY", 0, "Ni herufi ipi kati ya hizi ni vokali (irabu) ya Kiswahili?", "a", ["b", "m", "k"], "Vokali za Kiswahili ni tano: a, e, i, o, u.", "Kumbuka vokali tano za Kiswahili.", None),
            ("EASY", 1, "Unganisha silabi 'ma' + 'ma'. Unapata neno lipi?", "mama", ["baba", "mimi", "maji"], "Silabi 'ma' na 'ma' zinapounganishwa huunda neno 'mama'.", "Soma silabi hizo mbili pamoja.", None),
            ("EASY", 2, "Neno 'kuku' linaanza na sauti ya herufi ipi?", "k", ["u", "m", "t"], "Neno 'kuku' linaanza na herufi 'k'.", "Angalia herufi ya kwanza ya 'kuku'.", None),
            ("MEDIUM", 1, "Unganisha silabi 'ka' + 'la' + 'mu'. Unapata neno lipi?", "kalamu", ["kitabu", "karamu", "kalama"], "ka + la + mu = kalamu.", "Unganisha silabi zote tatu kwa mfuatano.", None),
            ("MEDIUM", 0, "Neno 'embe' lina vokali ipi inayorudiwa mara mbili?", "e", ["a", "i", "o"], "Katika neno 'e-m-b-e', vokali 'e' inaonekana mara mbili.", "Tafuta vokali inayojirudia katika 'embe'.", None),
            ("MEDIUM", 2, "Ni neno lipi kati ya haya linaanza na sauti ya 'm'?", "mti", ["kiti", "paka", "jua"], "'Mti' linaanza na sauti ya herufi 'm'.", "Sikiliza sauti ya mwanzo ya kila neno.", None),
            ("HARD", 1, "Neno 'kitabu' lina silabi ngapi?", "3 (ki-ta-bu)", ["2 (ki-tabu)", "4 (k-i-ta-bu)", "1 (kitabu)"], "Neno 'kitabu' linagawanyika katika silabi tatu: ki - ta - bu.", "Piga makofi kwa kila silabi ya 'ki-ta-bu'.", None),
            ("HARD", 0, "Ni neno lipi lina vokali 'o' na 'a'?", "soma", ["kuku", "miti", "pete"], "Neno 'soma' lina vokali 'o' na 'a' (s-o-m-a).", "Angalia vokali zilizomo ndani ya kila neno.", None),
        ],
        sc_specs=[
            ("EASY", 1, "Kamau ana kadi mbili za silabi: 'ba' na 'ba'.", "Akiunganisha kadi hizo mbili, ataunda neno lipi?", "baba", ["mama", "bata", "dada"], "ba + ba = baba.", "Soma kadi zote mbili pamoja.", None),
            ("MEDIUM", 2, "Zawadi anasema maneno matatu: 'paka', 'punda', na 'pua'.", "Maneno haya yote yanaanza na herufi ipi?", "p", ["k", "d", "a"], "Paka, punda, na pua yote yanaanza na herufi 'p'.", "Angalia herufi ya kwanza katika maneno yote matatu.", None),
            ("HARD", 1, "Mwalimu anaandika silabi tatu ubaoni: 'da', 'ra', 'sa'.", "Wanafunzi wakiunganisha silabi hizo wanapata neno lipi?", "darasa", ["baraza", "karata", "salamu"], "da + ra + sa = darasa.", "Soma silabi moja baada ya nyingine haraka.", None),
        ],
        tf_specs=[
            ("EASY", 0, "Kweli au Si kweli: Vokali za Kiswahili ni tano: a, e, i, o, u.", True, "Kweli! Kuna vokali tano katika Kiswahili: a, e, i, o, u.", "Hesabu a, e, i, o, u."),
            ("EASY", 1, "Kweli au Si kweli: Silabi 'ma' na 'ji' zikiunganishwa huunda neno 'maji'.", True, "Kweli! ma + ji = maji.", "Soma ma-ji pamoja."),
            ("MEDIUM", 2, "Kweli au Si kweli: Neno 'simba' linaanza na herufi 'z'.", False, "Si kweli. Neno 'simba' linaanza na herufi 's'.", "Angalia herufi ya kwanza ya 'simba'."),
        ],
        fb_specs=[
            ("EASY", 1, "Unganisha silabi: da + da = ____.", ["dada", "Dada"], "da + da inaunda neno 'dada'.", "Andika silabi hizo pamoja.", None),
            ("MEDIUM", 0, "Kamilisha vokali tano: a, e, i, ____, u.", ["o", "O"], "Vokali inayokosekana kati ya i na u ni 'o'.", "Sema vokali zote tano kwa mfuatano.", None),
            ("MEDIUM", 1, "Unganisha silabi: ki + ti = ____.", ["kiti", "Kiti"], "ki + ti = kiti.", "Andika silabi hizo mbili kama neno moja.", None),
            ("HARD", 1, "Unganisha silabi: m + to + to = ____.", ["mtoto", "Mtoto"], "m + to + to = mtoto.", "Unganisha silabi zote tatu.", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 1, "Oanisha silabi na neno linaloundwa.",
            [("pa + ka", "paka"), ("ba + ta", "bata"), ("me + za", "meza"), ("ju + a", "jua")],
            "pa+ka=paka, ba+ta=bata, me+za=meza, ju+a=jua.",
            "Soma kila jozi ya silabi ili upate neno lake.",
        ),
        order_spec=(
            "MEDIUM", 0, "Panga vokali za Kiswahili kwa mpangilio sahihi.",
            ["a", "e", "i", "o", "u"],
            "Mpangilio sahihi wa vokali ni a, e, i, o, u.",
            "Anza na vokali 'a' hadi 'u'.",
        ),
    ))

    # 3.3 Kusoma Maneno na Sentensi Fupi
    out.extend(build_from_spec(
        "substrand-kiswahili-g1-kusoma-01",
        mc_specs=[
            ("EASY", 0, "Soma: 'Amina anakunywa maziwa.' Amina anakunywa nini?", "Maziwa", ["Chai", "Maji", "Uji"], "Sentensi inasema wazi kuwa Amina anakunywa maziwa.", "Soma neno la mwisho katika sentensi.", None),
            ("EASY", 0, "Soma: 'Baba analima shamba.' Nani analima shamba?", "Baba", ["Mama", "Kaka", "Dada"], "Mhusika anayelima shamba ni Baba.", "Angalia neno la kwanza katika sentensi.", None),
            ("EASY", 2, "Neno 'shule' lina maana gani?", "Mahali ambapo watoto hujifunza", ["Mahali pa kulala", "Chakula cha asubuhi", "Mnyama wa porini"], "Shule ni mahali ambapo wanafunzi husoma na kujifunza.", "Fikiria unapoenda kila asubuhi kujifunza.", None),
            ("MEDIUM", 1, "Soma: 'Mbuzi anakula majani mabichi.' Mbuzi anakula nini?", "Majani mabichi", ["Mawe makubwa", "Kitabu chekundu", "Mchanga mweupe"], "Sentensi inaeleza kuwa mbuzi anakula majani mabichi.", "Tafuta chakula cha mbuzi katika sentensi.", None),
            ("MEDIUM", 2, "Neno 'chakula' linahusiana na kipi kati ya hivi?", "Ugali na sukuma wiki", ["Kiatu na soksi", "Kiti na meza", "Kalamu na kitabu"], "Ugali na sukuma wiki ni chakula kinacholiwa Kenya.", "Chagua vitu vinavyoliwa.", None),
            ("MEDIUM", 0, "Soma: 'Watoto wanacheza mpira uwanjani.' Watoto wako wapi?", "Uwanjani", ["Jikoni", "Mtoni", "Sokoni"], "Neno 'uwanjani' linaonyesha mahali watoto wanachezea.", "Angalia mahali palipotajwa mwishoni.", None),
            ("HARD", 1, "Soma: 'Mvua ilinyesha sana huko Kisumu. Otieno alivaa koti la mvua na kubeba mwavuli.' Kwa nini Otieno alibeba mwavuli?", "Ili asilowe na mvua", ["Ili akimbie haraka", "Ili acheze mpira", "Ili apike chakula"], "Mwavuli hutumika kujikinga na mvua ili usilowe.", "Fikiria kazi ya mwavuli wakati wa mvua.", None),
            ("HARD", 2, "Ni sentensi ipi inalingana na maana ya 'Mwanafunzi mwenye bidii'?", "Mtoto anayesoma vizuri na kufanya kazi zake", ["Mtoto anayelala darasani", "Mtoto anayecheza barabarani", "Mtoto anayetupa taka ovyo"], "Mwanafunzi mwenye bidii husoma kwa makini na kufanya kazi zake.", "Neno 'bidii' lina maana ya kufanya kazi kwa juhudi.", None),
        ],
        sc_specs=[
            ("EASY", 1, "Hadithi fupi: 'Mwangi ana paka mweupe. Paka huyo anapenda kunywa maziwa.'", "Paka wa Mwangi ana rangi gani?", "Mweupe", ["Mweusi", "Mwekundu", "Wa kijani"], "Hadithi inasema Mwangi ana paka mweupe.", "Soma sentensi ya kwanza tena.", None),
            ("MEDIUM", 1, "Hadithi fupi: 'Siku ya Jumamosi, mama na Akinyi walienda sokoni Eldoret. Walinunua ndizi na nyanya.'", "Mama na Akinyi walinunua nini sokoni?", "Ndizi na nyanya", ["Kiatu na shati", "Vitabu na kalamu", "Mbuzi na kuku"], "Sentensi ya pili inasema walinunua ndizi na nyanya.", "Angalia vitu walivyonunua katika sentensi ya pili.", None),
            ("HARD", 1, "Hadithi fupi: 'Juma aliona kikombe kimeanguka chini. Alikiokota na kukiweka mezani.'", "Juma alionyesha tabia gani?", "Usafi na uwajibikaji", ["Uvivu", "Hasira", "Uchoyo"], "Kuokota kikombe na kukiweka mahali pake kunaonyesha uwajibikaji.", "Fikiria kama alichofanya Juma ni kizuri.", None),
        ],
        tf_specs=[
            ("EASY", 0, "Kweli au Si kweli: Katika sentensi 'Kuku anataga yai', kuku anataga yai.", True, "Kweli! Sentensi inasema moja kwa moja kuwa kuku anataga yai.", "Soma sentensi hiyo kwa makini."),
            ("EASY", 2, "Kweli au Si kweli: Neno 'maji' ni kinywaji tunachokunywa tukiwa na kiu.", True, "Kweli! Tunakunywa maji safi tunapokuwa na kiu.", "Tunakunywa nini tukiwa na kiu?"),
            ("MEDIUM", 1, "Kweli au Si kweli: Katika 'Wanjiku anafagia darasa', Wanjiku anapika chai.", False, "Si kweli. Kufagia ni kusafisha sakafu kwa ufagio, si kupika chai.", "Neno 'anafagia' lina maana gani?"),
        ],
        fb_specs=[
            ("EASY", 0, "Soma: 'Bata anaogelea majini.' Bata anaogelea ____.", ["majini", "Majini"], "Sentensi inasema bata anaogelea majini.", "Tazama neno la mwisho la sentensi.", None),
            ("MEDIUM", 1, "Soma: 'Kariuki anasoma kitabu chake.' Nani anasoma kitabu? ____.", ["Kariuki"], "Mhusika anayesoma kitabu ni Kariuki.", "Taja jina la mtoto katika sentensi.", None),
            ("MEDIUM", 2, "Mtu anayefundisha watoto shuleni anaitwa ____.", ["mwalimu", "Mwalimu"], "Mwalimu hufundisha wanafunzi shuleni.", "Nani anakufundisha darasani?", None),
            ("HARD", 1, "Soma: 'Ng'ombe anatupa maziwa na nyama.' Ng'ombe anatupa ____ na nyama.", ["maziwa", "Maziwa"], "Sentensi inataja maziwa na nyama.", "Taja kinywaji cheupe kutoka kwa ng'ombe.", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 2, "Oanisha kila neno la Kiswahili na maana yake.",
            [("Kitabu", "Kitu cha kusomea"), ("Kalamu", "Kitu cha kuandikia"), ("Ufagio", "Kitu cha kufagilia"), ("Mwavuli", "Kitu cha kujikinga na mvua")],
            "Kitabu cha kusomea, kalamu ya kuandikia, ufagio wa kufagilia, mwavuli wa kujikinga na mvua.",
            "Husisha kila kifaa na kazi yake.",
        ),
        order_spec=(
            "MEDIUM", 1, "Panga matukio ya hadithi hii fupi kutoka la kwanza hadi la mwisho.",
            ["Kamau ananawa mikono kwa sabuni.", "Anachukua sahani ya chakula.", "Anakula ugali na mboga.", "Anashukuru na kuosha sahani."],
            "Kwanza tunanawa mikono, kisha tunachukua chakula, tunakula, halafu tunashukuru.",
            "Fikiria unachofanya kabla na baada ya kula.",
        ),
    ))

    # 3.4 Majina ya Vitu, Wanyama na Rangi
    out.extend(build_from_spec(
        "substrand-kiswahili-g1-kusoma-02",
        mc_specs=[
            ("EASY", 0, "Ni mnyama yupi kati ya hawa anafugwa nyumbani?", "Ng'ombe", ["Simba", "Chui", "Fisi"], "Ng'ombe ni mnyama wa nyumbani anayetupa maziwa.", "Chagua mnyama anayeishi nyumbani na watu.", None),
            ("EASY", 1, "Majani mabichi ya mti yana rangi gani?", "Kijani", ["Nyeupe", "Bluu", "Nyeusi"], "Majani mabichi ya miti yana rangi ya kijani.", "Angalia rangi ya nyasi au majani mabichi.", None),
            ("EASY", 1, "Tunatumia sehemu ipi ya mwili kuona vitu?", "Macho", ["Masikio", "Miguu", "Mikono"], "Tunatumia macho yetu kuona.", "Ni kiungo gani kiko usoni cha kuonea?", None),
            ("MEDIUM", 0, "Ni mnyama yupi wa porini ana shingo ndefu sana?", "Twiga", ["Mbwa", "Paka", "Kuku"], "Twiga ni mnyama wa porini anayepatikana Kenya na ana shingo ndefu.", "Fikiria mnyama mrefu sana mbugani.", None),
            ("MEDIUM", 2, "Wingi wa neno 'mti' ni upi?", "miti", ["wamti", "viti", "mti"], "Umoja ni 'mti', wingi ni 'miti'.", "Badilisha 'm-' kuwa 'mi-' kwenye neno 'mti'.", None),
            ("MEDIUM", 1, "Bendera ya Kenya ina rangi zipi?", "Nyeusi, nyekundu, kijani na nyeupe", ["Bluu na njano pekee", "Zambarau na kahawia", "Njano na kijivu"], "Bendera ya Kenya ina rangi nne: nyeusi, nyekundu, kijani na nyeupe.", "Kumbuka rangi za bendera yetu ya Kenya.", None),
            ("HARD", 0, "Ni kundi lipi lina wanyama wa PORINI pekee?", "Simba, ndovu, twiga", ["Mbuzi, kondoo, simba", "Kuku, bata, ndovu", "Ng'ombe, paka, mbwa"], "Simba, ndovu (tembo), na twiga wote ni wanyama wa porini.", "Hakikisha hakuna mnyama wa nyumbani kwenye kundi.", None),
            ("HARD", 2, "Wingi wa neno 'mguu' ni upi?", "miguu", ["wamguu", "viguu", "maguu"], "Neno 'mguu' katika wingi huwa 'miguu'.", "Badilisha 'm-' kuwa 'mi-' mwanzoni mwa 'mguu'.", None),
        ],
        sc_specs=[
            ("EASY", 0, "Katika shamba la babu huko Nakuru, kuna mbuzi, kuku, na ng'ombe.", "Wanyama hawa wote ni wanyama wa aina gani?", "Wanyama wa nyumbani", ["Wanyama wa porini", "Samaki wa baharini", "Wadudu wa mchangani"], "Mbuzi, kuku, na ng'ombe ni wanyama wanaofugwa nyumbani.", "Je, wanyama hawa hufugwa nyumbani au huishi porini?", None),
            ("MEDIUM", 1, "Halima anasikiliza wimbo mzuri wa Kiswahili redioni.", "Halima anatumia sehemu ipi ya mwili kusikiliza wimbo?", "Masikio", ["Pua", "Macho", "Vidole"], "Tunatumia masikio kusikiliza sauti na nyimbo.", "Ni kiungo kipi cha kusikilizia?", None),
            ("HARD", 2, "Kuna mti mmoja karibu na mlango na miti mingine mitano nyuma ya darasa.", "Neno 'miti' liko katika hali gani?", "Wingi", ["Umoja", "Kitenzi", "Rangi"], "'Mti' ni umoja (mmoja) na 'miti' ni wingi (zaidi ya mmoja).", "Je, miti ni mmoja au mingi?", None),
        ],
        tf_specs=[
            ("EASY", 0, "Kweli au Si kweli: Simba ni mnyama wa porini.", True, "Kweli! Simba huishi porini na katika mbuga za wanyama.", "Je, simba hufugwa nyumbani?"),
            ("EASY", 1, "Kweli au Si kweli: Maziwa yana rangi nyeusi.", False, "Si kweli. Maziwa yana rangi nyeupe.", "Angalia rangi ya maziwa kwenye kikombe."),
            ("MEDIUM", 1, "Kweli au Si kweli: Tunatumia pua kunusa harufu.", True, "Kweli! Pua ni kiungo cha mwili kinachotumika kunusa.", "Tunatumia nini kunusa harufu ya chakula?"),
        ],
        fb_specs=[
            ("EASY", 1, "Jua na ndizi iliyoiva vina rangi ya ____.", ["njano", "Njano"], "Ndizi iliyoiva ina rangi ya njano.", "Taja rangi ya ndizi iliyoiva kwa Kiswahili.", None),
            ("MEDIUM", 0, "Mnyama mkubwa wa porini mwenye mkonga mrefu anaitwa ____.", ["ndovu", "tembo", "Ndovu", "Tembo"], "Ndovu (au tembo) ni mnyama mkubwa mwenye mkonga.", "Taja jina la elephant kwa Kiswahili.", None),
            ("MEDIUM", 2, "Umoja ni 'mkono', wingi ni ____.", ["mikono", "Mikono"], "Mkono mmoja, mikono miwili.", "Anza na 'mi-' badala ya 'm-' kwa neno 'mkono'.", None),
            ("HARD", 1, "Tunatembea na kukimbia kwa kutumia ____ yetu.", ["miguu", "Miguu"], "Tunatumia miguu kutembea na kukimbia.", "Taja sehemu ya mwili ya kutembelea (wingi).", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 1, "Oanisha kila sehemu ya mwili na kazi yake.",
            [("Macho", "Kuona"), ("Masikio", "Kusikiliza"), ("Mdomo", "Kula na kuzungumza"), ("Mikono", "Kushika vitu")],
            "Macho huona, masikio husikiliza, mdomo hula na kuzungumza, na mikono hushika vitu.",
            "Husisha kiungo cha mwili na kazi yake.",
        ),
        order_spec=(
            "MEDIUM", 0, "Panga wanyama hawa kutoka mdogo zaidi hadi mkubwa zaidi.",
            ["Kuku", "Mbuzi", "Ng'ombe", "Ndovu"],
            "Kuku ni mdogo zaidi, kisha mbuzi, kisha ng'ombe, na ndovu ni mkubwa zaidi.",
            "Anza na mnyama mdogo zaidi.",
        ),
    ))

    # 3.5 Umoja na Wingi wa Majina Rahisi
    out.extend(build_from_spec(
        "substrand-kiswahili-g1-sarufi-kuandika-01",
        mc_specs=[
            ("EASY", 0, "Wingi wa neno 'mtoto' ni upi?", "watoto", ["mitoto", "vitoto", "matoto"], "Katika ngeli ya A-WA, 'mtoto' (umoja) huwa 'watoto' (wingi).", "Badilisha 'm-' kuwa 'wa-'.", None),
            ("EASY", 0, "Wingi wa neno 'kiti' ni upi?", "viti", ["wakiti", "miti", "makiti"], "Katika ngeli ya KI-VI, 'kiti' (umoja) huwa 'viti' (wingi).", "Badilisha 'ki-' kuwa 'vi-' kwenye neno 'kiti'.", None),
            ("EASY", 1, "Kamilisha sentensi: '____ ninapenda kusoma.'", "Mimi", ["Wewe", "Yeye", "Wao"], "Kiwakilishi 'Mimi' huambatana na 'ni-' (ninapenda).", "Angalia kiambishi 'ni-' mwanzoni mwa 'ninapenda'.", None),
            ("MEDIUM", 0, "Wingi wa neno 'mwalimu' ni upi?", "walimu", ["mwalimu", "vialimu", "mialimu"], "'Mwalimu' katika wingi ni 'walimu'.", "Watu katika ngeli ya A-WA huchukua 'wa-'.", None),
            ("MEDIUM", 1, "Kamilisha sentensi: '____ unapenda kucheza mpira.'", "Wewe", ["Mimi", "Yeye", "Sisi"], "'Wewe' huambatana na 'u-' (unapenda).", "Angalia herufi 'u-' katika 'unapenda'.", None),
            ("MEDIUM", 0, "Umoja wa neno 'vitabu' ni upi?", "kitabu", ["mtabu", "watabu", "matabu"], "Wingi 'vitabu' unarudi kwenye umoja 'kitabu'.", "Badilisha 'vi-' kuwa 'ki-'.", None),
            ("HARD", 2, "Kamilisha sentensi kwa wingi: 'Mtoto mdogo analia.' -> '____ wadogo wanalia.'", "Watoto", ["Mitoto", "Vitoto", "Mtoto"], "Wingi wa 'mtoto' ni 'watoto'.", "Weka neno la kwanza katika wingi.", None),
            ("HARD", 1, "Chagua sentensi iliyo sahihi kisarufi.", "Yeye anasoma kitabu chake.", ["Mimi anasoma kitabu chake.", "Wewe ninasoma kitabu chake.", "Yeye unasoma kitabu chake."], "'Yeye' huambatana na 'a-' (anasoma).", "Angalia upatanisho wa nafsi: mimi->ni, wewe->u, yeye->a.", None),
        ],
        sc_specs=[
            ("EASY", 0, "Darasani mna kikombe kimoja mezani. Mwalimu analeta vikombe vingine vitatu.", "Sasa mezani kuna ____ vine.", "vikombe", ["kikombe", "wakombe", "mikombe"], "Wingi wa 'kikombe' ni 'vikombe'.", "Badilisha 'ki-' kuwa 'vi-' mwanzoni mwa 'kikombe'.", None),
            ("MEDIUM", 1, "Baraka anazungumza juu ya dada yake Neema anayechora picha nzuri.", "Baraka anapaswa kusema: '____ anachora picha nzuri.'", "Yeye", ["Mimi", "Wewe", "Nyinyi"], "Tunapomzungumzia mtu mwingine mmoja, tunatumia 'Yeye'.", "Ni kiwakilishi kipi cha nafsi ya tatu umoja?", None),
            ("HARD", 2, "Mkulima mmoja analima shamba. Kesho wenzake wanne watamsaidia.", "Wingi wa 'Mkulima analima' ni upi?", "Wakulima wanalima", ["Mikulima inalima", "Vikulima vinalima", "Mkulima wanalima"], "Mkulima -> Wakulima, na analima -> wanalima.", "Badilisha jina na kitenzi vyote viwe wingi.", None),
        ],
        tf_specs=[
            ("EASY", 0, "Kweli au Si kweli: Wingi wa 'kiatu' ni 'viatu'.", True, "Kweli! Ngeli ya KI-VI hubadilisha 'ki-' kuwa 'vi-': kiatu -> viatu.", "Kiatu kimoja, viatu viwili."),
            ("EASY", 1, "Kweli au Si kweli: Tunasema 'Mimi unakula ugali.'", False, "Si kweli. Tunasema 'Mimi ninakula ugali' au 'Wewe unakula ugali'.", "Angalia nafsi 'Mimi' inatumia 'ni-'."),
            ("MEDIUM", 0, "Kweli au Si kweli: Wingi wa 'mwanafunzi' ni 'wanafunzi'.", True, "Kweli! Mwanafunzi mmoja, wanafunzi wengi.", "Badilisha 'mwa-' kuwa 'wa-'."),
        ],
        fb_specs=[
            ("EASY", 0, "Kijiko kimoja, ____ viwili.", ["vijiko", "Vijiko"], "Wingi wa 'kijiko' ni 'vijiko'.", "Anza na 'vi-' badala ya 'ki-' kwa neno 'kijiko'.", None),
            ("MEDIUM", 1, "____ ninaenda shuleni asubuhi.", ["Mimi", "mimi"], "'Mimi' huambatana na 'ninaenda'.", "Tumia mimi, wewe, au yeye.", None),
            ("MEDIUM", 0, "Mtu mmoja, ____ wengi.", ["watu", "Watu"], "Wingi wa 'mtu' ni 'watu'.", "Andika wingi wa 'mtu'.", None),
            ("HARD", 2, "Kamilisha: Yeye ____ chai ya moto. (anakunywa / ninakunywa)", ["anakunywa"], "'Yeye' hutumia 'a-' katika 'anakunywa'.", "Chagua kitenzi kinachoendana na 'Yeye'.", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 0, "Oanisha kila jina la umoja na wingi wake.",
            [("Mtoto", "Watoto"), ("Kiti", "Viti"), ("Kitabu", "Vitabu"), ("Mgeni", "Wageni")],
            "Mtoto->Watoto, Kiti->Viti, Kitabu->Vitabu, Mgeni->Wageni.",
            "Husisha umoja na wingi sahihi.",
        ),
        order_spec=(
            "MEDIUM", 1, "Panga viwakilishi nafsi vya umoja kutoka nafsi ya kwanza hadi ya tatu.",
            ["Mimi (nafsi ya 1)", "Wewe (nafsi ya 2)", "Yeye (nafsi ya 3)"],
            "Nafsi ya 1 ni Mimi, nafsi ya 2 ni Wewe, na nafsi ya 3 ni Yeye.",
            "Anza na nafsi ya kwanza (Mimi).",
        ),
    ))

    # 3.6 Vitenzi Rahisi na Mpangilio wa Sentensi
    out.extend(build_from_spec(
        "substrand-kiswahili-g1-sarufi-kuandika-02",
        mc_specs=[
            ("EASY", 0, "Ni neno lipi kati ya haya ni kitenzi (neno la kitendo)?", "kula", ["meza", "kitabu", "nyumba"], "'Kula' ni kitendo tunachofanya, kwa hivyo ni kitenzi.", "Chagua neno linaloonyesha kitendo.", None),
            ("EASY", 2, "Sentensi ya Kiswahili huanza na herufi ya aina gani?", "Herufi kubwa", ["Herufi ndogo", "Nukta", "Alama ya swali"], "Kila sentensi huanza na herufi kubwa.", "Angalia herufi ya kwanza mwanzoni mwa sentensi.", None),
            ("EASY", 2, "Alama ipi huwekwa mwishoni mwa sentensi ya maelezo kama 'Mtoto analala'?", "Nukta (.)", ["Alama ya swali (?)", "Mkato (,)", "Hakuna alama"], "Sentensi ya maelezo humalizika na nukta (.).", "Angalia alama ya mwisho wa sentensi.", None),
            ("MEDIUM", 0, "Katika sentensi 'Wanjiku anasoma kitabu', kitenzi ni kipi?", "anasoma", ["Wanjiku", "kitabu", "chake"], "'Anasoma' kinaonyesha kitendo anachofanya Wanjiku.", "Wanjiku anafanya nini?", None),
            ("MEDIUM", 1, "Ni sentensi ipi imepangwa kwa mpangilio sahihi?", "Kamau anakula ndizi.", ["Ndizi anakula Kamau.", "Anakula ndizi Kamau.", "Kamau ndizi anakula."], "'Kamau anakula ndizi.' ina mpangilio sahihi na maana kamili.", "Soma kila chaguo kwa sauti.", None),
            ("MEDIUM", 2, "Ni sentensi ipi imeandikwa kwa usahihi na herufi kubwa na nukta?", "Mama anapika ugali.", ["mama anapika ugali.", "Mama anapika ugali", "mama anapika ugali"], "Sentensi sahihi huanza na herufi kubwa 'M' na kumalizika na nukta '.'.", "Kagua mwanzo na mwisho wa kila sentensi.", None),
            ("HARD", 1, "Panga maneno haya: 'mpira / wanacheza / Watoto / uwanjani'. Sentensi sahihi ni ipi?", "Watoto wanacheza mpira uwanjani.", ["Wanacheza watoto uwanjani mpira.", "Mpira uwanjani watoto wanacheza.", "Uwanjani mpira wanacheza watoto."], "Mpangilio sahihi ni: Watoto wanacheza mpira uwanjani.", "Anza na neno lenye herufi kubwa 'Watoto'.", None),
            ("HARD", 0, "Ni kundi lipi lina VITENZI pekee?", "kusoma, kucheza, kulala, kula", ["kusoma, meza, kulala, kiti", "kula, paka, mbuzi, kucheza", "mti, jua, mvua, maji"], "Kusoma, kucheza, kulala, na kula vyote ni vitendo (vitenzi).", "Hakikisha kila neno linaonyesha kitendo.", None),
        ],
        sc_specs=[
            ("EASY", 0, "Usiku ukifika, Akinyi huingia kitandani na kufunga macho yake.", "Akinyi anafanya kitendo gani?", "Kulala", ["Kukimbia", "Kuogelea", "Kupika"], "Kuingia kitandani usiku na kufunga macho ni kulala.", "Tunafanya nini kitandani usiku?", None),
            ("MEDIUM", 2, "Otieno ameandika sentensi hii daftarini: 'paka anakunywa maziwa'", "Ni makosa gani mawili anayopaswa kurekebisha?", "Kuanza na herufi kubwa 'P' na kuweka nukta mwishoni", ["Kufuta neno paka", "Kuweka herufi kubwa kila mahali", "Kuondoa neno maziwa"], "Sentensi lazima ianze na 'P' kubwa na imalizike na nukta: 'Paka anakunywa maziwa.'", "Angalia mwanzo na mwisho wa sentensi.", None),
            ("HARD", 1, "Chebet ana kadi nne za maneno: 'shuleni.', 'anaenda', 'Baraka', 'mapema'", "Akizipanga vizuri, ataunda sentensi ipi?", "Baraka anaenda shuleni mapema.", ["Mapema Baraka shuleni anaenda.", "Shuleni anaenda Baraka mapema.", "Anaenda mapema Baraka shuleni."], "Sentensi sahihi ni 'Baraka anaenda shuleni mapema.'", "Anza na jina lenye herufi kubwa 'Baraka'.", None),
        ],
        tf_specs=[
            ("EASY", 0, "Kweli au Si kweli: 'Kucheza' ni kitenzi.", True, "Kweli! Kucheza ni kitendo, kwa hivyo ni kitenzi.", "Je, kucheza ni kitendo?"),
            ("EASY", 2, "Kweli au Si kweli: Jina la mtu kama 'Amina' huanza na herufi kubwa.", True, "Kweli! Majina ya watu na miji huanza na herufi kubwa.", "Angalia herufi ya kwanza ya jina lako."),
            ("MEDIUM", 1, "Kweli au Si kweli: Sentensi 'Maji kunywa mtoto' iko katika mpangilio sahihi.", False, "Si kweli. Mpangilio sahihi ni 'Mtoto anakunywa maji.'", "Soma maneno hayo uone kama yana maana."),
        ],
        fb_specs=[
            ("EASY", 0, "Wakati wa chakula cha mchana, wanafunzi huenda ____ chakula.", ["kula", "Kula"], "Tunakula chakula wakati wa mchana.", "Taja kitenzi cha chakula.", None),
            ("MEDIUM", 2, "Andika jina 'kenya' likianza na herufi kubwa: ____.", ["Kenya"], "Majina ya nchi huanza na herufi kubwa: Kenya.", "Tumia herufi kubwa mwanzoni.", None),
            ("MEDIUM", 0, "Darasani, wanafunzi hutumia vitabu kwa ajili ya ____.", ["kusoma", "Kusoma"], "Tunatumia vitabu kusoma.", "Taja kitendo unachofanya na kitabu.", None),
            ("HARD", 2, "Kamilisha alama mwishoni mwa sentensi: 'Jua linawaka angani____'", ["."], "Sentensi ya maelezo humalizika na nukta (.).", "Weka alama ya nukta.", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 0, "Oanisha kila mahali na kitendo kinachofanyika hapo.",
            [("Kitandani", "Kulala"), ("Uwanjani", "Kucheza"), ("Darasani", "Kusoma"), ("Mezani", "Kula")],
            "Tunalala kitandani, tunacheza uwanjani, tunasoma darasani, na tunakula mezani.",
            "Husisha mahali na kitendo chake.",
        ),
        order_spec=(
            "MEDIUM", 1, "Panga maneno haya kuunda sentensi sahihi.",
            ["Amina", "anasoma", "kitabu", "kizuri."],
            "'Amina anasoma kitabu kizuri.' huanza na herufi kubwa na kumalizika na nukta.",
            "Anza na neno lenye herufi kubwa na maliza na neno lenye nukta.",
        ),
    ))

    return out


# ==============================================================================
# 4. ENVIRONMENTAL ACTIVITIES (6 sub-strands x 20 = 120 questions)
# ==============================================================================

def build_env_g1() -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []

    # 4.1 My Family, Home and School Safety
    out.extend(build_from_spec(
        "substrand-env-g1-social-environment-01",
        mc_specs=[
            ("EASY", 0, "How can a Grade 1 child help at home?", "Putting away toys and books neatly", ["Driving the family car", "Cooking over open fire alone", "Fixing electric wires"], "Young children help safely by tidying toys, books, and small chores.", "Pick a safe job for a 6-year-old.", None),
            ("EASY", 1, "What should you do before crossing a busy Kenyan road?", "Look right, look left, and look right again", ["Run across with closed eyes", "Play football on the tarmac", "Jump over a moving matatu"], "Checking both sides before crossing helps you see approaching vehicles.", "Think of the road safety rule.", None),
            ("EASY", 2, "Which object is UNSAFE for young children to play with?", "A sharp razor blade", ["A soft cloth ball", "A plastic cup", "A picture storybook"], "A razor blade is sharp and can cut your skin badly.", "Pick the sharp dangerous object.", None),
            ("MEDIUM", 1, "Where is the safest place to cross a busy road in town?", "At a zebra crossing", ["Between parked lorries", "On a sharp bend", "In the middle of a roundabout"], "A zebra crossing has white stripes where drivers slow down and stop for pedestrians.", "Look for the black-and-white road stripes.", None),
            ("MEDIUM", 2, "Why should medicines at home be kept out of reach of small children?", "Taking the wrong medicine can make a child very sick", ["Medicine tastes like mangoes", "Medicine is only for toys", "Medicine melts in the shade"], "Only an adult or doctor should give medicine in the right dose.", "Think about why adults lock away medicine.", None),
            ("MEDIUM", 0, "Who works together to make a home happy and peaceful?", "All family members helping and respecting each other", ["Only the youngest baby", "Strangers from the road", "Only one person doing everything"], "When parents and children share duties and show respect, the home is happy.", "Think about teamwork in a family.", None),
            ("HARD", 2, "You find broken glass bottles near the school gate. What is the safest thing to do?", "Tell a teacher so an adult can clear it safely", ["Pick up the sharp glass with bare hands", "Kick the glass into the grass", "Hide it under a bench"], "Broken glass can cause deep cuts; telling a teacher ensures safe cleanup.", "Think of how to keep yourself and others safe.", None),
            ("HARD", 1, "A stranger offers Wanjiku sweets outside the school gate and asks her to walk away with them. What should she do?", "Say no, stay near teachers, and report to a trusted adult", ["Take the sweets and walk away", "Get into the stranger's car", "Keep it a secret from her parents"], "Never leave with strangers or take gifts from them; tell a teacher or parent immediately.", "Remember the stranger-danger rule.", None),
        ],
        sc_specs=[
            ("EASY", 2, "Kamau sees a pot of boiling porridge on a jiko in the kitchen.", "What should Kamau do to stay safe?", "Stay away from the hot jiko and boiling pot", ["Touch the hot metal pot", "Run quickly past the jiko", "Pour cold stones into the pot"], "Hot jikos and boiling water can cause painful burns.", "Think about burn safety in the kitchen.", None),
            ("MEDIUM", 1, "Otieno and Akinyi are walking home along a road in Kisumu with no footpath.", "Which side of the road should they walk on?", "On the right side facing oncoming traffic", ["In the very middle of the road", "Running across from side to side", "Sitting on the road edge"], "Walking facing oncoming traffic lets you see approaching cars clearly.", "Which side lets you see cars coming toward you?", None),
            ("HARD", 0, "Grandfather is tired after working in the shamba in Nyeri.", "How can Grade 1 children show care for him?", "Bring him a chair and a cup of clean water", ["Shout loudly near his ears", "Leave muddy shoes in his path", "Hide his walking stick"], "Offering a seat and clean water shows respect and care for elders.", "Choose the kind and helpful action.", None),
        ],
        tf_specs=[
            ("EASY", 2, "True or False: Playing with matchboxes and fire is dangerous.", True, "Fire can burn you and burn down houses, so never play with matches.", "Is fire safe for toys?"),
            ("EASY", 1, "True or False: It is safe to push friends while walking down stairs.", False, "Pushing on stairs can cause bad falls and injuries.", "What happens if someone falls on stairs?"),
            ("MEDIUM", 0, "True or False: Parents and guardians care for children by providing food, shelter, and love.", True, "Parents and guardians protect and provide for the family.", "Think of what parents do for us."),
        ],
        fb_specs=[
            ("EASY", 1, "We cross a busy road safely at a ____ crossing.", ["zebra", "Zebra"], "A zebra crossing has black and white stripes for pedestrians.", "Name the black-and-white striped crossing.", None),
            ("MEDIUM", 2, "A knife and a broken bottle are ____ objects that can cut us.", ["sharp", "unsafe", "dangerous"], "Sharp objects can cut the skin and must be handled carefully.", "Describe objects with cutting edges.", None),
            ("MEDIUM", 0, "A group of people related by blood, marriage, or adoption living together is a ____.", ["family", "Family"], "Parents, children, and relatives form a family.", "Who lives together at home?", None),
            ("HARD", 1, "Before touching an electric socket with wet hands, you must ____ because electricity can shock you.", ["stop", "not touch it", "stay away"], "Water and electricity are dangerous together; never touch sockets with wet hands.", "What should you do instead of touching it?", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 2, "Match each item to whether it is SAFE or UNSAFE for Grade 1 play.",
            [("Soft fabric ball", "Safe to play with"), ("Sharp sewing needle", "Unsafe - can prick"), ("Hot charcoal jiko", "Unsafe - can burn"), ("Picture storybook", "Safe to use")],
            "Balls and storybooks are safe; needles and hot jikos are unsafe.",
            "Sort each item into safe or unsafe.",
        ),
        order_spec=(
            "MEDIUM", 1, "Put these steps for crossing a road in the right order.",
            ["Stop at the edge of the road.", "Look right, look left, and look right again.", "Wait until the road is clear.", "Walk straight across carefully."],
            "Stop, look both ways, wait for clear road, then walk across.",
            "What is the very first thing you do at the roadside?",
        ),
    ))

    # 4.2 Personal Hygiene and Healthy Habits
    out.extend(build_from_spec(
        "substrand-env-g1-social-environment-02",
        mc_specs=[
            ("EASY", 0, "What should we use to wash our hands after using the toilet?", "Clean water and soap", ["Dry sand only", "Dirty mud", "No water at all"], "Soap and clean running water remove germs from our hands.", "What kills germs on hands?", None),
            ("EASY", 0, "How many times a day should we brush our teeth at minimum?", "At least twice (morning and before bed)", ["Once a month", "Only on Sundays", "Never"], "Brushing morning and night keeps teeth strong and prevents cavities.", "Think of morning and bedtime.", None),
            ("EASY", 1, "Which of these is a healthy Kenyan meal that helps children grow strong?", "Ugali, beans, and sukuma wiki", ["Only sugary sweets", "Soda and crisps all day", "Chewing gum only"], "Ugali gives energy, beans build the body, and sukuma wiki protects against disease.", "Pick the balanced local meal.", None),
            ("MEDIUM", 2, "Why should we boil or treat river water before drinking it?", "To kill germs that cause stomach illness", ["To make it taste salty", "To turn it green", "To make it heavier"], "Boiling water kills invisible germs that can make us sick.", "What lives in untreated river water?", None),
            ("MEDIUM", 0, "What should you do when you sneeze or cough in class?", "Cover your mouth and nose with a handkerchief or elbow", ["Cough straight onto your friend's face", "Wipe your nose on the desk", "Never wash your hands"], "Covering your mouth stops germs from spreading to classmates.", "How do we stop germs from flying in the air?", None),
            ("MEDIUM", 1, "Which local Kenyan fruits give our bodies vitamins to fight diseases?", "Mangoes, pawpaws, and oranges", ["Stones and twigs", "Plastic beads", "Chalk sticks"], "Fresh fruits like mangoes, pawpaws, and oranges are rich in vitamins.", "Pick the fresh fruits.", None),
            ("HARD", 2, "Why does keeping our home and school compound clean prevent illness?", "Clean surroundings keep away disease-carrying flies and mosquitoes", ["Clean places make more dust", "Flies like clean soap", "Germs only live in books"], "Rubbish and stagnant water attract flies and mosquitoes that spread diseases.", "Think about what insects breed in dirty places.", None),
            ("HARD", 1, "Amina eats githeri (maize and beans) with ripe avocado for lunch. Why is this a good meal?", "It has energy food, body-building beans, and healthy fruit", ["It has no water", "It is made of sugar only", "It makes teeth rot"], "Maize gives energy, beans build muscles, and avocado provides healthy nutrients.", "Think about the different food groups in githeri and avocado.", None),
        ],
        sc_specs=[
            ("EASY", 0, "Baraka just finished playing football in the dusty field at Machakos Primary.", "What should he do before eating his lunch?", "Wash his hands thoroughly with soap and clean water", ["Eat immediately with dusty hands", "Wipe his hands on his shorts only", "Blow dust off his fingers"], "Washing with soap removes dirt and germs before touching food.", "What must you do before eating?", None),
            ("MEDIUM", 1, "Zawadi's mother buys spinach, carrots, eggs, and ripe bananas at Meru market.", "How do these foods help Zawadi?", "They help her grow healthy, strong, and protected from illness", ["They make her sleepy all day", "They stop her from growing", "They only make her thirsty"], "Vegetables, eggs, and fruits supply proteins and vitamins for healthy growth.", "Think of why healthy foods are important.", None),
            ("HARD", 2, "After heavy rains, a broken tyre near the fence fills with standing water.", "Why should adults empty or remove that standing water?", "Mosquitoes that spread malaria lay eggs in stagnant water", ["Birds need tyres to fly", "Standing water turns into stones", "It helps trees grow faster"], "Clearing stagnant water stops mosquitoes from breeding near homes.", "Which insect breeds in stagnant water?", None),
        ],
        tf_specs=[
            ("EASY", 0, "True or False: Cutting fingernails short helps stop dirt and germs from hiding under them.", True, "Short, clean nails cannot trap dirt and germs easily.", "Where can dirt hide on long nails?"),
            ("EASY", 1, "True or False: Eating fruits and vegetables is good for our health.", True, "Fruits and vegetables protect our bodies from sickness.", "Are fruits healthy?"),
            ("MEDIUM", 2, "True or False: It is safe to drink dirty water from a puddle on the road.", False, "Puddle water contains dirt and germs that cause stomach sickness.", "Is road puddle water clean?"),
        ],
        fb_specs=[
            ("EASY", 0, "We brush our teeth using a toothbrush and ____.", ["toothpaste", "Toothpaste"], "Toothpaste and a toothbrush clean food bits from our teeth.", "What do you put on your toothbrush?", None),
            ("MEDIUM", 0, "We wash our hands with soap and clean ____.", ["water", "Water"], "Soap and clean water wash away germs.", "What comes from the tap to wash hands?", None),
            ("MEDIUM", 1, "Milk, eggs, and beans help our bodies ____ strong.", ["grow", "Grow"], "Body-building foods like milk, eggs, and beans help us grow.", "What do body-building foods help us do?", None),
            ("HARD", 2, "Boiling drinking water kills harmful ____.", ["germs", "Germs"], "Heat from boiling kills tiny germs that cause disease.", "What invisible things in dirty water make us sick?", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 0, "Match each hygiene item to its use.",
            [("Toothbrush", "Brushing teeth"), ("Soap", "Washing away germs"), ("Comb", "Keeping hair neat"), ("Handkerchief", "Covering a sneeze or cough")],
            "Toothbrush for teeth, soap for germs, comb for hair, handkerchief for sneezing.",
            "Connect each item to how we keep clean.",
        ),
        order_spec=(
            "MEDIUM", 0, "Order these steps for brushing your teeth properly.",
            ["Put a pea-sized drop of toothpaste on your brush.", "Brush front, back, and chewing surfaces gently.", "Spit out the foam.", "Rinse your mouth and brush with clean water."],
            "Apply toothpaste, brush all teeth, spit out foam, then rinse.",
            "Start with preparing your toothbrush.",
        ),
    ))

    # 4.3 Weather, Soil and Water Sources
    out.extend(build_from_spec(
        "substrand-env-g1-natural-environment-01",
        mc_specs=[
            ("EASY", 0, "What kind of weather is it when water drops fall from dark clouds?", "Rainy weather", ["Sunny weather", "Dry weather", "Clear night"], "Falling drops from clouds is rainy weather.", "Think of what falls when you carry an umbrella.", None),
            ("EASY", 1, "Which of these is a natural source of water in Kenya?", "A river", ["A wooden chair", "A blackboard", "A dry road"], "Rivers, rain, lakes, and springs are natural water sources.", "Pick the place where water comes from.", None),
            ("EASY", 2, "Which of these is a daily use of water at home?", "Cooking and washing clothes", ["Making metal coins", "Drawing with dry chalk", "Building wooden desks"], "We use water every day for drinking, cooking, bathing, and washing.", "Think of how your family uses water.", None),
            ("MEDIUM", 0, "When trees bend and dry leaves blow across the playground, the weather is ____.", "Windy", ["Calm", "Snowy", "Foggy"], "Moving air that bends trees and blows leaves is wind, so the weather is windy.", "What makes leaves blow around?", None),
            ("MEDIUM", 2, "Why is soil important to Kenyan farmers?", "Crops like maize and beans grow in soil", ["Soil is used for drinking", "Soil makes rain fall", "Soil replaces sunlight"], "Plants anchor their roots in soil and get water and nutrients from it.", "Where do we plant seeds?", None),
            ("MEDIUM", 1, "Which water source brings underground water up using a pump or pipe?", "A borehole", ["A cloud", "A basket", "A roof"], "A borehole is drilled deep into the ground to reach clean groundwater.", "Think of a deep well drilled into the earth.", None),
            ("HARD", 0, "What clothes are best to wear on a rainy, cold morning in Kericho?", "A warm sweater, raincoat, and gumboots", ["A thin vest and sandals", "Swimwear only", "No jacket at all"], "Warm, waterproof clothes protect us from getting wet and cold.", "Pick clothing that keeps out rain and cold.", None),
            ("HARD", 2, "Besides growing plants, how else is clay soil used in Kenyan communities?", "Modelling pots, bricks, and classroom art shapes", ["Washing drinking cups", "Cooking soup directly", "Lighting lamps"], "Wet clay soil is smooth and sticky, making it great for pots and bricks.", "Think of what potters make from clay soil.", None),
        ],
        sc_specs=[
            ("EASY", 0, "In Mombasa today, the sky is bright blue and the sun is shining strongly.", "What kind of weather is Mombasa having?", "Sunny", ["Rainy", "Stormy", "Cloudy"], "A bright blue sky with strong sunshine means sunny weather.", "Look at the clue: the sun is shining strongly.", None),
            ("MEDIUM", 1, "During the rainy season in Machakos, Chebet's family collects rainwater from the roof into a big tank.", "What is the source of the water in their tank?", "Rain", ["Ocean", "Tap only", "Borehole"], "Collecting water falling from the roof uses rain as the water source.", "Where did the water on the roof come from?", None),
            ("HARD", 2, "Mwangi plants bean seeds in a tin with soil and waters them, while leaving other seeds on a dry plastic lid.", "Why do the seeds in the tin grow better?", "Soil and water give seeds what they need to sprout and grow", ["Plastic lids are too heavy", "Seeds dislike sunlight", "Dry lids have too much rain"], "Seeds need moisture and soil support to germinate and grow roots.", "Compare what the two sets of seeds have.", None),
        ],
        tf_specs=[
            ("EASY", 0, "True or False: On a cloudy day, many clouds cover the sky.", True, "Cloudy weather means clouds cover much of the sky.", "Look at the word 'cloudy'."),
            ("EASY", 1, "True or False: Taps, rivers, boreholes, and rain are all sources of water.", True, "Homes in Kenya get water from rain, rivers, boreholes, wells, and piped taps.", "Think of where water comes from in Kenya."),
            ("MEDIUM", 2, "True or False: People and animals can live for weeks without any water.", False, "All living things need water regularly to survive.", "Can we live without drinking water?"),
        ],
        fb_specs=[
            ("EASY", 0, "We carry an umbrella when the weather is ____.", ["rainy", "Rainy", "sunny", "Sunny"], "Umbrellas protect us from rain (and strong sun).", "Name the wet weather when rain falls.", None),
            ("MEDIUM", 1, "Water that falls from clouds in the sky is called ____.", ["rain", "Rain"], "Rain falls from clouds and fills rivers and tanks.", "What falls from dark clouds?", None),
            ("MEDIUM", 2, "Farmers plant maize and vegetables in the ____.", ["soil", "Soil"], "Soil holds plant roots and nutrients.", "Name the brown earth where plants grow.", None),
            ("HARD", 0, "Moving air that blows kites into the sky is called ____.", ["wind", "Wind"], "Wind is moving air.", "What makes a kite fly on a breezy day?", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 0, "Match each weather condition to what we see or feel.",
            [("Sunny", "Bright hot sun in the sky"), ("Rainy", "Water drops falling from clouds"), ("Windy", "Trees swaying and leaves blowing"), ("Cloudy", "Sky covered with grey or white clouds")],
            "Each weather type matches its clear sky or air sign.",
            "Connect the weather word to its clue.",
        ),
        order_spec=(
            "MEDIUM", 2, "Put these steps for planting a bean seed in soil in the right order.",
            ["Put loose soil in a small container.", "Make a small hole and place the bean seed inside.", "Cover the seed gently with soil.", "Sprinkle a little water on the soil."],
            "Prepare soil, place seed, cover it, then water it.",
            "What do you put in the container first?",
        ),
    ))

    # 4.4 Plants and Animals Around Us
    out.extend(build_from_spec(
        "substrand-env-g1-natural-environment-02",
        mc_specs=[
            ("EASY", 0, "Which of these is a domestic animal kept on Kenyan farms?", "Cow", ["Lion", "Zebra", "Hippo"], "Cows are kept on farms for milk and meat.", "Pick the farm animal.", None),
            ("EASY", 0, "Which of these is a wild animal found in Kenyan national parks?", "Elephant", ["Chicken", "Sheep", "Dog"], "Elephants live in the wild in parks like Amboseli and Tsavo.", "Pick the animal that lives in the wild.", None),
            ("EASY", 1, "Which part of a plant grows under the soil and takes in water?", "Roots", ["Flower", "Leaf", "Fruit"], "Roots anchor the plant in soil and absorb water.", "Which part is underground?", None),
            ("MEDIUM", 1, "Which part of a plant is usually green and makes food using sunlight?", "Leaves", ["Roots", "Seeds", "Bark"], "Green leaves use sunlight to make food for the plant.", "Think of the flat green parts on branches.", None),
            ("MEDIUM", 2, "How should we care for a domestic goat at home?", "Give it fresh grass, clean water, and shelter", ["Throw stones at it", "Keep it without water", "Tie it in deep mud"], "Domestic animals need food, clean water, shelter, and kind care.", "Think of what animals need to stay healthy.", None),
            ("MEDIUM", 1, "Which part of a plant holds up the leaves and carries water from the roots?", "Stem", ["Flower", "Root hair", "Seed"], "The stem supports the plant upright and transports water upward.", "Think of the tall stalk of a maize plant.", None),
            ("HARD", 2, "Why should we water young tree seedlings during a dry week?", "Seedlings need water so they do not dry up and die", ["Water turns leaves into rocks", "Seedlings hate sunlight", "Water makes trees shrink"], "Water keeps young plants alive and helps them grow strong roots.", "What happens to a plant if it gets no water?", None),
            ("HARD", 0, "Which pair matches ONE domestic animal and ONE wild animal correctly?", "Goat (domestic) and Giraffe (wild)", ["Lion (domestic) and Cow (wild)", "Chicken (domestic) and Sheep (wild)", "Zebra (domestic) and Elephant (wild)"], "A goat is kept at home (domestic) while a giraffe lives in the wild.", "Check that the first is domestic and the second is wild.", None),
        ],
        sc_specs=[
            ("EASY", 0, "At Wanjiku's grandmother's home in Kiambu, chickens peck grain and lay eggs every morning.", "What kind of animals are chickens?", "Domestic animals", ["Wild animals", "Sea animals", "Forest snakes"], "Chickens are domestic animals kept by people for eggs and meat.", "Are chickens kept at home or in the wild?", None),
            ("MEDIUM", 1, "Otieno gently pulls up a small weed in the school garden and sees white threads at the bottom.", "Which part of the plant are those underground threads?", "Roots", ["Flowers", "Leaves", "Stems"], "The underground threads that hold the plant in soil are the roots.", "Which plant part grows under the ground?", None),
            ("HARD", 2, "Amina sees a stray puppy looking thirsty near the compound.", "What is the kindest and safest way to help?", "Ask an adult to help give it clean water in a bowl", ["Pull its tail", "Chase it with a stick", "Throw sand at it"], "Asking an adult to help provide water cares for the animal safely.", "How can we be kind to animals safely?", None),
        ],
        tf_specs=[
            ("EASY", 0, "True or False: A zebra is a wild animal with black and white stripes.", True, "Zebras are wild animals found in Kenyan parks and have black and white stripes.", "Think of what a zebra looks like."),
            ("EASY", 1, "True or False: Roots grow at the very top of a tree.", False, "Roots grow underground at the bottom of a plant, not at the top.", "Where are roots found?"),
            ("MEDIUM", 2, "True or False: Plants need sunlight and water to grow well.", True, "Sunlight and water help plants make food and stay healthy.", "What do plants need to stay green?"),
        ],
        fb_specs=[
            ("EASY", 1, "The colourful part of a plant that attracts bees is the ____.", ["flower", "Flower"], "Flowers are bright and colourful to attract bees and butterflies.", "Name the pretty colourful plant part.", None),
            ("MEDIUM", 0, "A cow gives us fresh ____ to drink.", ["milk", "Milk"], "Cows produce milk, which is a healthy drink.", "What white drink comes from a cow?", None),
            ("MEDIUM", 1, "The green parts of a plant that grow on branches are called ____.", ["leaves", "Leaves"], "Leaves are the green parts on a plant's stem and branches.", "Name the green parts on a tree.", None),
            ("HARD", 2, "We should never ____ wild animals in a national park because they can be dangerous.", ["feed", "touch", "tease"], "Wild animals must be watched from a safe distance without feeding or teasing them.", "What should we avoid doing to wild animals?", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 1, "Match each part of a plant to its job.",
            [("Roots", "Hold the plant in soil and absorb water"), ("Stem", "Supports the plant and carries water up"), ("Leaves", "Make food using sunlight"), ("Flower", "Makes seeds and fruits")],
            "Roots absorb water, stem supports, leaves make food, and flowers produce seeds.",
            "Connect each plant part to what it does.",
        ),
        order_spec=(
            "MEDIUM", 1, "Order the parts of a growing plant from the BOTTOM (in soil) to the TOP.",
            ["Roots", "Stem", "Leaves", "Flower"],
            "Going from underground upward: Roots -> Stem -> Leaves -> Flower.",
            "Start with the part under the ground.",
        ),
    ))

    # 4.5 Keeping Our Surroundings Clean
    out.extend(build_from_spec(
        "substrand-env-g1-resources-care-01",
        mc_specs=[
            ("EASY", 0, "Where should you put a banana peel after eating a banana at school?", "In a dustbin or compost pit", ["On the classroom floor", "Under your friend's desk", "In the middle of the path"], "Putting peels in a dustbin or compost pit keeps the school clean and prevents slipping.", "Where does litter belong?", None),
            ("EASY", 1, "Which item can be reused at home instead of being thrown away?", "A clean plastic bottle or tin", ["A rotten banana peel", "Dirty tissue paper", "Broken sharp glass"], "Clean plastic bottles and tins can be reused as pencil holders or plant pots.", "Pick the item that can be used again safely.", None),
            ("EASY", 2, "How do trees help people in our Kenyan community?", "They give us shade, fresh air, and fruits", ["They make the ground dusty", "They block all rain forever", "They turn clean air dirty"], "Trees provide shade, clean air, fruit, and homes for birds.", "Think of why we sit under a tree on a hot day.", None),
            ("MEDIUM", 0, "Why is it bad to throw plastic wrappers into a river?", "It pollutes the water and harms fish and animals", ["It makes the water taste sweet", "Fish eat plastic to grow", "It makes rivers cleaner"], "Plastic litter pollutes water and can choke fish and livestock.", "Think about what happens to water with rubbish in it.", None),
            ("MEDIUM", 1, "Wanjiku washes an empty yoghurt tin and uses it to keep her crayons. What is she doing?", "Reusing", ["Littering", "Burning", "Wasting"], "Using an empty container for a new job is called reusing.", "She is using the tin again.", None),
            ("MEDIUM", 2, "What happens when we plant more trees around our school?", "The compound becomes cooler, greener, and shadier", ["All birds fly away", "The soil washes away faster", "The air becomes smoky"], "Trees cool the air, hold soil together, and attract birds.", "Think of the benefits of trees.", None),
            ("HARD", 0, "In a school clean-up, why do pupils sort paper and plastic separately from food peels?", "Food peels can make compost manure while paper and plastic can be recycled", ["Paper and peels are the same", "Plastic rots faster than peels", "To make more rubbish"], "Organic food waste rots into compost, while paper and plastic can be recycled or reused.", "Think about what rots naturally and what does not.", None),
            ("HARD", 2, "How do tree roots help the soil during heavy rains in Kenya?", "Roots hold the soil firmly so rain does not wash it away", ["Roots push soil into rivers", "Roots turn soil into plastic", "Roots stop rain from reaching earth"], "Tree roots grip the soil tightly and prevent soil erosion.", "Think of what roots do underground.", None),
        ],
        sc_specs=[
            ("EASY", 0, "After break time in Eldoret, Kamau notices sweet wrappers lying on the grass.", "What is the best thing for Kamau to do?", "Pick them up and drop them in the litter bin", ["Kick them into the bush", "Drop more wrappers next to them", "Leave them for the wind"], "Picking up litter and putting it in a bin keeps the school tidy.", "How do we keep the playground clean?", None),
            ("MEDIUM", 1, "Chebet's family has clean empty 2-litre plastic bottles at home.", "How can they reuse the bottles creatively?", "Cut them with an adult's help to grow sukuma wiki or flowers", ["Throw them along the road", "Burn them inside the house", "Dump them in a stream"], "Reusing bottles as planters reduces waste and grows useful plants.", "Pick a helpful second use for plastic bottles.", None),
            ("HARD", 2, "On Tree Planting Day, Grade 1 pupils plant 10 indigenous tree seedlings near the fence.", "What must the pupils do over the next months so the trees survive?", "Water them regularly and protect them from goats", ["Forget about them completely", "Pull off all their leaves", "Step on them while playing"], "Young seedlings need watering and protection to grow into big trees.", "How do we care for newly planted trees?", None),
        ],
        tf_specs=[
            ("EASY", 0, "True or False: Throwing litter in a dustbin helps keep our school clean.", True, "Using dustbins keeps classrooms and fields neat and healthy.", "Where should rubbish go?"),
            ("EASY", 2, "True or False: Trees give us cool shade on hot sunny days.", True, "Tree leaves block harsh sunlight and create cool shade.", "Have you ever rested under a tree?"),
            ("MEDIUM", 1, "True or False: Burning plastic bags in the open makes clean fresh air.", False, "Burning plastic produces toxic black smoke that pollutes the air.", "Is plastic smoke healthy to breathe?"),
        ],
        fb_specs=[
            ("EASY", 0, "We put waste paper and wrappers inside a ____.", ["dustbin", "bin", "litter bin", "Dustbin"], "A dustbin (or litter bin) holds rubbish safely.", "Name the container for rubbish.", None),
            ("MEDIUM", 1, "Using an empty tin again as a pencil holder is called ____.", ["reusing", "Reusing", "reuse"], "Reusing gives old items a new useful life.", "Start with 're-' meaning use again.", None),
            ("MEDIUM", 2, "Planting ____ gives our community shade, clean air, and fruits.", ["trees", "Trees"], "Trees provide shade, fresh air, and fruits.", "What tall plants do we plant on Tree Planting Day?", None),
            ("HARD", 0, "Vegetable and fruit peels can be placed in a compost pit to make ____ for the garden.", ["manure", "compost", "Manure", "Compost"], "Rotting peels turn into rich compost manure for crops.", "What helps garden plants grow rich and strong?", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 0, "Match each waste item to the best way to handle it.",
            [("Banana peel", "Put in compost pit"), ("Clean plastic bottle", "Reuse as a flower pot"), ("Waste paper", "Place in paper recycling bin"), ("Dry leaves", "Sweep up for mulch or compost")],
            "Peels and dry leaves make compost, bottles can be reused, and waste paper can be recycled.",
            "Match each item to the cleanest choice.",
        ),
        order_spec=(
            "MEDIUM", 0, "Order these steps for cleaning up your classroom after art.",
            ["Pick up paper scraps from the floor.", "Put scraps into the dustbin.", "Wipe the desk clean.", "Wash your hands with soap and water."],
            "Pick up scraps, bin them, wipe the desk, then wash hands.",
            "Start by picking up the scraps.",
        ),
    ))

    # 4.6 Using Water and Energy Wisely
    out.extend(build_from_spec(
        "substrand-env-g1-resources-care-02",
        mc_specs=[
            ("EASY", 0, "What should you do after washing your hands at a school tap?", "Turn off the tap tightly", ["Leave the tap running", "Splash water on the wall", "Break the tap handle"], "Turning off taps tightly stops clean water from being wasted.", "How do we stop water from dripping?", None),
            ("EASY", 1, "Which of these is the main natural source of light and heat during the day?", "The sun", ["A torch", "A candle", "A wooden table"], "The sun gives us free natural light and warmth every day.", "Look up in the daytime sky.", None),
            ("EASY", 2, "What should you do when you are the last person leaving a room with the light on?", "Switch off the light", ["Turn on two more lights", "Leave it on all day", "Cover the bulb with cloth"], "Switching off lights in empty rooms saves electricity.", "How do we save electricity when leaving a room?", None),
            ("MEDIUM", 0, "Which is the best way to save water while brushing your teeth?", "Use a small cup of water instead of leaving the tap running", ["Leave the tap wide open for 5 minutes", "Use a whole 20-litre jerrycan", "Never turn the tap off"], "Using a cup uses only a little water and avoids waste.", "Compare a cup of water with a running tap.", None),
            ("MEDIUM", 1, "Which of these gives us light at night when there is no electricity?", "A solar lamp or torch", ["A stone", "A broom", "A bucket"], "Solar lamps and torches provide safe light at night.", "Pick the object that shines light in the dark.", None),
            ("MEDIUM", 2, "During a bright sunny afternoon, how can a classroom save electricity?", "Open the curtains and use natural sunlight instead of electric bulbs", ["Keep curtains closed and turn on all bulbs", "Switch on fans in winter", "Leave lights on overnight"], "Opening curtains lets in free sunlight so electric lights can stay off.", "How can we light a room for free during the day?", None),
            ("HARD", 0, "Baraka notices a leaking tap dripping steadily at school. What should he do?", "Report it to a teacher so it can be repaired", ["Ignore it completely", "Open it wider", "Stuff paper into it"], "Reporting leaks quickly prevents hundreds of litres of water from going to waste.", "Who can arrange to fix a broken school tap?", None),
            ("HARD", 1, "Why are solar panels popular in many Kenyan homes and schools?", "Kenya has plenty of sunshine to make clean solar energy", ["Solar panels work only in snow", "Solar panels use charcoal", "Solar panels waste water"], "Solar panels turn abundant Kenyan sunlight into clean electricity.", "What energy source do solar panels use?", None),
        ],
        sc_specs=[
            ("EASY", 0, "Wanjiku's mother washes vegetables in a basin of clean water in Nakuru.", "How can they reuse that same water wisely?", "Pour it onto the kitchen garden plants", ["Pour it onto a paved road", "Throw it on clean clothes", "Leave it in a broken shoe"], "Water used to rinse vegetables is safe for watering garden plants.", "Where can rinse water still be helpful?", None),
            ("MEDIUM", 2, "Amina finishes reading her storybook in the sitting room and goes outside to play.", "What energy-saving habit should she practise before going out?", "Switch off the sitting room light and TV", ["Leave the TV playing to an empty room", "Turn on all bedroom lights", "Leave the iron box plugged in"], "Switching off unused lights and appliances saves energy and money.", "What should be turned off when nobody is in the room?", None),
            ("HARD", 1, "At night in a rural village in Machakos, Otieno does his homework.", "Which light source is safer and cleaner than a smoky kerosene tin lamp?", "A rechargeable solar LED lamp", ["An open grass fire", "Burning plastic", "A smoky wood torch"], "Solar lamps give bright light without harmful smoke or fire risk.", "Pick the clean, smoke-free light source.", None),
        ],
        tf_specs=[
            ("EASY", 0, "True or False: Turning off a dripping tap helps save water.", True, "Stopping drips saves a lot of clean water every day.", "Does turning off a tap save water?"),
            ("EASY", 1, "True or False: The sun gives us both light and heat.", True, "Sunlight brightens the day and warms the earth.", "Feel the warmth of the sun outside."),
            ("MEDIUM", 2, "True or False: Leaving lights on in an empty classroom saves electricity.", False, "Leaving lights on when nobody is there wastes electricity.", "Does anyone need lights in an empty room?"),
        ],
        fb_specs=[
            ("EASY", 1, "During the day, we get natural light and heat from the ____.", ["sun", "Sun"], "The sun is our natural source of daytime light and heat.", "What shines brightly in the daytime sky?", None),
            ("MEDIUM", 0, "After washing hands, always turn ____ the tap.", ["off", "Off"], "Turning off the tap prevents water waste.", "Opposite of 'on'.", None),
            ("MEDIUM", 2, "When leaving an empty room, we switch off the ____ to save energy.", ["light", "lights", "Light", "Lights"], "Switching off lights saves electrical energy.", "What glows on the ceiling at night?", None),
            ("HARD", 1, "A ____ lamp uses energy from the sun to shine at night.", ["solar", "Solar"], "Solar lamps charge from sunlight during the day.", "Which word means 'from the sun'?", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 1, "Match each source of light or heat to how it is used.",
            [("The sun", "Drying wet clothes outside"), ("Solar lamp", "Reading homework at night"), ("Cooking stove", "Providing heat to cook food"), ("Torch", "Lighting a dark path at night")],
            "Sun dries clothes, solar lamp helps read, stove cooks food, torch lights dark paths.",
            "Connect each energy source to its everyday use.",
        ),
        order_spec=(
            "MEDIUM", 0, "Order these water-saving steps when washing your hands.",
            ["Wet your hands with a little water.", "Turn off the tap while lathering with soap.", "Turn the tap on briefly to rinse.", "Turn the tap off tightly."],
            "Wet, turn off while soaping, rinse briefly, then close tightly.",
            "Remember to close the tap while rubbing soap.",
        ),
    ))

    return out


# ==============================================================================
# 5. CREATIVE ACTIVITIES (6 sub-strands x 20 = 120 questions)
# ==============================================================================

def build_creative_g1() -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []

    # 5.1 Drawing, Colouring and Basic Lines
    out.extend(build_from_spec(
        "substrand-creative-g1-visual-arts-01",
        mc_specs=[
            ("EASY", 0, "Which group lists the three primary colours?", "Red, blue, and yellow", ["Green, orange, and purple", "Black, white, and grey", "Brown, pink, and silver"], "Red, blue, and yellow are the three primary colours.", "Think of the three colours that cannot be made by mixing others.", None),
            ("EASY", 1, "Which line looks like gentle ocean waves at Mombasa beach?", "A wavy line", ["A straight line", "A sharp zigzag line", "A dotted square"], "Ocean ripples and waves curve smoothly up and down like a wavy line.", "Picture water waves moving gently.", None),
            ("EASY", 2, "Which of these is a safe material for Grade 1 drawing and colouring?", "Crayons and coloured pencils", ["Sharp broken glass", "Hot charcoal embers", "Metal nails"], "Crayons and coloured pencils are safe and easy for Grade 1 learners to hold.", "Pick a safe art tool.", None),
            ("MEDIUM", 1, "Which line goes up and down with sharp points like mountain peaks or lightning?", "A zigzag line", ["A wavy line", "A curved circle", "A straight horizontal line"], "A zigzag line has sharp corners going up and down.", "Think of the sharp peaks of Mount Kenya.", None),
            ("MEDIUM", 0, "Which of these colours is NOT a primary colour?", "Green", ["Red", "Blue", "Yellow"], "Green is made by mixing blue and yellow, so it is a secondary colour, not primary.", "Recall the three primary colours: red, blue, yellow.", None),
            ("MEDIUM", 2, "Wanjiku wants to draw on paper using a safe local material when she has no pencil. What can she use?", "A dry piece of cooled charcoal stick", ["A sharp kitchen knife", "Wet hot ash", "A heavy brick"], "Cooled charcoal sticks from a dead fire can safely draw dark lines on paper.", "Pick a safe local drawing material.", None),
            ("HARD", 1, "To draw the roof of a house, the walls, and the water ripples in a pond, which lines work best?", "Straight lines for the house and wavy lines for the pond", ["Only dots for everything", "Zigzag lines for calm water", "Curved lines for square walls"], "Houses have straight edges while pond water has smooth wavy ripples.", "Match each object to the line that looks like it.", None),
            ("HARD", 0, "Kamau mixes two primary colours — blue and yellow — on his painting paper. What colour appears?", "Green", ["Red", "Black", "White"], "Mixing the primary colours blue and yellow creates green.", "Think of what colour you get from blue + yellow.", None),
        ],
        sc_specs=[
            ("EASY", 0, "Amina paints a bright sun, the blue sky, and a red flower in her art book.", "What special group of colours did Amina use?", "Primary colours", ["Only dark colours", "Only grey colours", "Invisible colours"], "Yellow (sun), blue (sky), and red (flower) are the three primary colours.", "Check the three colours: yellow, blue, red.", None),
            ("MEDIUM", 2, "Otieno is drawing a picture of a giraffe in class and wants neat colours that stay inside the lines.", "How should he hold and move his crayon?", "Hold it gently and colour smoothly in one direction", ["Press hard until the crayon snaps", "Scribble over the whole desk", "Throw the crayon at the paper"], "Gentle, smooth strokes keep colouring neat and stop crayons from breaking.", "Think of neat colouring habits.", None),
            ("HARD", 1, "Chebet draws a Kenyan beaded necklace with a straight string, zigzag triangles, and wavy ribbons.", "How many different types of lines did Chebet use?", "3 types of lines", ["1 type of line", "0 types of lines", "10 types of lines"], "She used straight, zigzag, and wavy lines — 3 distinct types.", "Count straight, zigzag, and wavy.", None),
        ],
        tf_specs=[
            ("EASY", 0, "True or False: Red, yellow, and blue are primary colours.", True, "Red, yellow, and blue are the three primary colours in art.", "Name the three primary colours."),
            ("EASY", 1, "True or False: A straight line bends smoothly like a snake.", False, "A straight line does not bend; a wavy or curved line bends like a snake.", "Does a straight line bend?"),
            ("MEDIUM", 2, "True or False: We should put away our crayons and wash our hands after art class.", True, "Tidying tools and washing hands keeps our classroom and bodies clean.", "What do we do when art class ends?"),
        ],
        fb_specs=[
            ("EASY", 0, "The three primary colours are red, blue, and ____.", ["yellow", "Yellow"], "Red, blue, and yellow are the three primary colours.", "Name the colour of a ripe banana or the sun.", None),
            ("MEDIUM", 1, "A line with sharp up-and-down corners like saw teeth is a ____ line.", ["zigzag", "Zigzag"], "Sharp-pointed up-and-down lines are called zigzag lines.", "Name the line that looks like Z-Z-Z.", None),
            ("MEDIUM", 2, "We use a ____ to draw a very neat straight line on paper.", ["ruler", "Ruler"], "A ruler guides your pencil in a straight line.", "Which flat classroom tool helps draw straight lines?", None),
            ("HARD", 0, "Mixing the primary colours red and yellow makes the colour ____.", ["orange", "Orange"], "Red + yellow = orange.", "Think of the colour of a ripe orange fruit.", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 1, "Match each line type to a picture it helps draw.",
            [("Straight line", "Walls of a house"), ("Wavy line", "Water in Lake Victoria"), ("Zigzag line", "Lightning bolt in the sky"), ("Curved line", "A smiling face")],
            "Straight -> house walls, wavy -> lake water, zigzag -> lightning, curved -> smile.",
            "Connect each line to the best drawing example.",
        ),
        order_spec=(
            "MEDIUM", 2, "Put these steps for making a neat coloured drawing in the right order.",
            ["Draw the outline lightly with a pencil.", "Choose your crayons or coloured pencils.", "Colour neatly inside the lines.", "Put your art tools away safely."],
            "Sketch outline, pick colours, colour neatly, then tidy up.",
            "What do you draw first before colouring?",
        ),
    ))

    # 5.2 Paper Craft, Clay Modelling and Patterns
    out.extend(build_from_spec(
        "substrand-creative-g1-visual-arts-02",
        mc_specs=[
            ("EASY", 0, "Which soft material from wet soil can be shaped into a tiny pot or cow?", "Clay", ["Dry sand", "Hard rock", "Glass"], "Wet clay is smooth and mouldable, perfect for shaping pots and animals.", "Think of the soft mud potters shape.", None),
            ("EASY", 1, "What craft do you make when you glue small pieces of coloured paper onto a drawing?", "A paper collage", ["A song", "A race", "A soup"], "A collage is artwork made by gluing paper scraps, leaves, or cloth onto a backing.", "Name the craft of pasting paper pieces.", None),
            ("EASY", 2, "Which sequence shows a repeating decorative pattern for a woven mat?", "Triangle, Circle, Triangle, Circle", ["Triangle, Star, Car, Shoe", "One single dot", "Random scribbles"], "A repeating pattern follows a clear rule over and over.", "Look for shapes that repeat in order.", None),
            ("MEDIUM", 0, "Why do learners knead (squeeze and roll) clay before modelling a cup?", "To make it soft, smooth, and free of air bubbles", ["To make it dry and dusty", "To turn it into paper", "To freeze it"], "Kneading clay makes it smooth and easy to shape without cracking.", "Why do we soften clay in our hands first?", None),
            ("MEDIUM", 1, "When folding paper to make a simple greeting card, what should you match carefully?", "The corners and edges of the paper", ["Only the middle dot", "Nothing at all", "Scissors and glue"], "Lining up corners and edges makes a neat, straight fold.", "How do you get an even fold?", None),
            ("MEDIUM", 2, "Zawadi decorates a birthday card border: Red dot, Green leaf, Red dot, Green leaf, Red dot, ___. What comes next?", "Green leaf", ["Red dot", "Blue stone", "Yellow stick"], "The alternating pattern puts a Green leaf after each Red dot.", "Look at what follows Red dot.", None),
            ("HARD", 0, "What should you do with a newly modelled clay pot so it becomes firm without cracking in strong noon heat?", "Let it dry slowly in the shade", ["Throw it into water", "Step on it quickly", "Put it in hot fire right away"], "Drying clay slowly in the shade prevents sudden cracks.", "How does clay dry most safely?", None),
            ("HARD", 1, "Which safe classroom tools are needed to make a paper leaf collage?", "Blunt-tip scissors, safe glue, coloured paper, and backing card", ["A machete and nails", "Boiling water and stones", "Matches and charcoal"], "Blunt-tip scissors and safe glue let Grade 1 learners cut and paste safely.", "Pick the safe Grade 1 craft tools.", None),
        ],
        sc_specs=[
            ("EASY", 0, "Baraka rolls soft plasticine between his palms to make a long thin snake.", "Which modelling material is Baraka using?", "Plasticine", ["Metal wire", "Dry wood", "Stone"], "Plasticine is a colourful, reusable soft modelling material.", "Read the name of the material in the story.", None),
            ("MEDIUM", 1, "Wanjiku folds a rectangle of paper in half to make a Thank You card for her teacher in Nyeri.", "What shape is the folded card ready to decorate?", "A smaller rectangle with a neat crease", ["A round ball", "Torn tiny crumbs", "A tangled knot"], "Folding a rectangle neatly in half creates a smaller rectangle with a crisp crease.", "Picture folding a sheet of paper in half.", None),
            ("HARD", 2, "Otieno weaves a paper mat using blue and yellow strips in an over-under-over-under pattern.", "What makes his woven mat look neat and strong?", "Keeping the over-under pattern regular and pushing strips close together", ["Leaving huge gaps between strips", "Cutting all strips in half", "Gluing stones on top"], "Regular over-under weaving holds the strips tightly in a neat pattern.", "Think of how traditional Kenyan mats are woven.", None),
        ],
        tf_specs=[
            ("EASY", 0, "True or False: Clay and plasticine can both be used to model shapes.", True, "Both clay and plasticine are soft modelling materials.", "Can you mould both clay and plasticine?"),
            ("EASY", 1, "True or False: We should run around the classroom holding open scissors.", False, "Never run with scissors; carry them pointing down and sit while cutting.", "Is running with scissors safe?"),
            ("MEDIUM", 2, "True or False: Repeating patterns can be used to decorate cards, mats, and pots.", True, "Repeating shapes and colours make mats, cards, and pots look attractive.", "Have you seen patterns on Kenyan mats or pots?"),
        ],
        fb_specs=[
            ("EASY", 0, "We can shape small pots and animals using soft wet ____.", ["clay", "Clay", "plasticine", "Plasticine"], "Wet clay (or plasticine) is shaped into pots and figures.", "Name the natural modelling earth.", None),
            ("MEDIUM", 1, "To stick paper pieces onto a collage, we use ____.", ["glue", "paste", "Glue", "Paste"], "Glue or paste holds paper pieces onto the backing sheet.", "What sticky liquid joins paper?", None),
            ("MEDIUM", 2, "A design of shapes or colours that repeats in order is called a ____.", ["pattern", "Pattern"], "A pattern repeats shapes, lines, or colours in a regular way.", "Name a repeating design.", None),
            ("HARD", 0, "After modelling with wet clay, you must wash your ____ with soap and water.", ["hands", "Hands"], "Washing hands removes clay residue and keeps you clean.", "What gets muddy when moulding clay?", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 0, "Match each craft activity to the main material it uses.",
            [("Clay modelling", "Wet clay soil"), ("Paper folding", "Clean sheet of paper"), ("Collage", "Paper scraps and glue"), ("Bead pattern", "Coloured beads and string")],
            "Modelling uses clay, folding uses paper, collage uses scraps and glue, bead patterns use beads.",
            "Connect each craft to its material.",
        ),
        order_spec=(
            "MEDIUM", 1, "Order the steps for making a simple paper collage of a tree.",
            ["Draw a simple tree outline on paper.", "Tear or cut small green and brown paper pieces.", "Spread a little glue inside the outline.", "Stick the paper pieces neatly onto the glue."],
            "Draw outline, prepare paper pieces, apply glue, then stick pieces.",
            "What do you draw first?",
        ),
    ))

    # 5.3 Singing Games and Kenyan Folk Songs
    out.extend(build_from_spec(
        "substrand-creative-g1-music-rhythm-01",
        mc_specs=[
            ("EASY", 0, "What kind of gentle song does a parent sing to help a baby fall asleep?", "A lullaby", ["A loud race shout", "A marching chant", "A football cheer"], "A lullaby is a soft, soothing song sung to help babies sleep.", "Think of a soft song for a sleepy baby.", None),
            ("EASY", 1, "How should a lullaby be sung so the baby can rest?", "Softly and slowly", ["Very loudly and fast", "By shouting", "By banging metal pots"], "Soft volume and slow tempo help calm a baby to sleep.", "Think of the speed and loudness of a lullaby.", None),
            ("EASY", 2, "Which Kenyan classroom instrument makes sound when you shake seeds or pebbles inside it?", "A shaker (kayamba)", ["A whistle", "A piano", "A chalk box"], "Shakers like a kayamba or bottle shaker make rhythmic sound when shaken.", "Which instrument do you shake?", None),
            ("MEDIUM", 1, "What does 'tempo' mean in a song?", "How fast or slow the music moves", ["The colour of the drum", "How tall the singer is", "The size of the classroom"], "Tempo is the speed of the music — fast or slow.", "Think about fast and slow speed in music.", None),
            ("MEDIUM", 0, "In the Kenyan singing game 'Nyama, Nyama, Nyama', what do children do while singing?", "Listen carefully and jump only when an edible animal is named", ["Sit silently with closed ears", "Sleep on the grass", "Write sums on paper"], "Singing games combine singing, listening, and fun movement.", "Remember how singing games mix songs with actions.", None),
            ("MEDIUM", 2, "How do we play a Kenyan drum (ngoma) in music class?", "By hitting or tapping the drum skin with our hands or sticks", ["By blowing air into it", "By shaking seeds inside it", "By plucking metal strings"], "A drum is a percussion instrument played by tapping or striking its head.", "How do you make sound on a drum?", None),
            ("HARD", 1, "When a singing game changes from a slow walk to a fast hop, what part of the music has changed?", "The tempo became faster", ["The song turned silent", "The drum disappeared", "The language vanished"], "Speeding up from walking to hopping means the tempo increased.", "Which music word describes speed?", None),
            ("HARD", 2, "Which group lists ONLY simple percussion instruments used in Grade 1?", "Drum, shaker, clapping sticks, jingles", ["Drum, blackboard, ruler, desk", "Shaker, football, mango, cup", "Guitar, aeroplane, bus, tree"], "Drums, shakers, clapping sticks, and jingles are all percussion instruments.", "Pick the group where every item is a percussion instrument.", None),
        ],
        sc_specs=[
            ("EASY", 0, "At break time in Kisumu, Akinyi and her friends hold hands in a circle and sing while skipping.", "What activity are the children enjoying?", "A singing game", ["A silent test", "A nap", "A math quiz"], "Singing while doing circle actions together is a singing game.", "Notice they sing and play together in a circle.", None),
            ("MEDIUM", 2, "Kamau puts dry maize seeds inside a clean dry plastic bottle and closes the cap tightly.", "Which classroom percussion instrument has Kamau made?", "A shaker", ["A flute", "A drum", "A horn"], "Seeds rattling inside a closed bottle make a homemade shaker.", "What sound does it make when you shake it?", None),
            ("HARD", 1, "During a school assembly, the choir sings a lullaby softly, then sings a celebration folk song loudly and joyfully.", "Which musical difference did the choir show?", "Soft versus loud sounds (dynamics)", ["High versus low desks", "Short versus tall chairs", "Wet versus dry paper"], "Changing between soft and loud singing shows dynamics.", "Compare 'softly' and 'loudly'.", None),
        ],
        tf_specs=[
            ("EASY", 1, "True or False: A drum can make both loud sounds and soft sounds.", True, "Hitting a drum gently makes a soft sound; hitting it firmly makes a loud sound.", "Try tapping softly vs firmly."),
            ("EASY", 0, "True or False: Singing games are only played alone in total silence.", False, "Singing games are joyful group activities where children sing and move together.", "Do children sing in singing games?"),
            ("MEDIUM", 2, "True or False: Clapping sticks and bottle-top shakers are simple percussion instruments.", True, "Both are tapped or shaken to create rhythm in music.", "Are shakers and sticks played by shaking or tapping?"),
        ],
        fb_specs=[
            ("EASY", 0, "A soft song sung to help a baby sleep is called a ____.", ["lullaby", "Lullaby"], "A lullaby soothes a baby to sleep.", "Name the sleepy-time song.", None),
            ("MEDIUM", 1, "The speed of a song — whether fast or slow — is called ____.", ["tempo", "Tempo"], "Tempo tells us how fast or slow a song goes.", "Starts with the letter 't'.", None),
            ("MEDIUM", 2, "A Kenyan traditional drum is called a ____ in Kiswahili.", ["ngoma", "Ngoma"], "'Ngoma' is the Kiswahili word for drum.", "Name a drum in Kiswahili.", None),
            ("HARD", 1, "When we sing gently without shouting, we are making a ____ sound.", ["soft", "quiet", "Soft", "Quiet"], "Gentle singing produces a soft, pleasant sound.", "Opposite of a loud sound.", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 2, "Match each sound or instrument to how it is played.",
            [("Drum (ngoma)", "Hit or tap with hands"), ("Shaker", "Shake to rattle seeds"), ("Lullaby", "Sing softly and slowly"), ("Marching song", "Sing at a steady walking pace")],
            "Drum is tapped, shaker is shaken, lullaby is soft and slow, marching song has a steady pace.",
            "Connect each musical item to how it is performed.",
        ),
        order_spec=(
            "MEDIUM", 1, "Order these speeds from SLOWEST to FASTEST.",
            ["Lullaby for sleeping", "Steady walking song", "Skipping game song", "Fast running chase chant"],
            "Lullaby is slowest, then walking, skipping, and running chant is fastest.",
            "Start with the calmest, slowest song.",
        ),
    ))

    # 5.4 Clapping Beats and Body Percussion
    out.extend(build_from_spec(
        "substrand-creative-g1-music-rhythm-02",
        mc_specs=[
            ("EASY", 0, "What is a steady beat in a song?", "A regular pulse that stays even like a ticking clock", ["Random shouting", "Complete silence", "Falling asleep"], "A steady beat keeps an even, regular pulse throughout a song.", "Think of your heartbeat or a ticking clock.", None),
            ("EASY", 1, "Which of these is an example of body percussion?", "Clapping hands and stamping feet", ["Reading silently", "Drawing a circle", "Folding paper"], "Body percussion uses parts of your body like hands, thighs, and feet to make rhythm.", "Which action makes sound using your body?", None),
            ("EASY", 2, "When do Kenyan communities often sing happy celebration songs?", "During weddings, birthdays, and harvest festivals", ["While taking a quiet nap", "Only when lost", "During a silent exam"], "Celebration songs bring joy at weddings, birthdays, and community festivals.", "Think of happy occasions where people sing.", None),
            ("MEDIUM", 1, "Besides clapping hands, how else can you make body percussion in class?", "Tapping knees or snapping fingers", ["Staring at the ceiling", "Holding your breath", "Hiding under a desk"], "Tapping knees, stamping feet, and snapping fingers all create body percussion rhythms.", "Pick another body action that makes a rhythmic sound.", None),
            ("MEDIUM", 0, "Wanjiku claps: CLAP - tap - CLAP - tap - CLAP - ___. What keeps the steady rhythm going?", "tap", ["sleep", "stop forever", "run away"], "The alternating pattern is CLAP then tap, so 'tap' keeps the beat steady.", "Follow the repeating rhythm.", None),
            ("MEDIUM", 2, "Why do storytellers in Kenyan traditions include short songs inside a story?", "To make listeners join in, remember the story, and enjoy it", ["To make everyone leave", "To hide the ending", "To stop people from listening"], "Call-and-response songs invite children to participate and remember the tale.", "Think of how a song makes a story more fun.", None),
            ("HARD", 1, "If a class splits into two groups — one group stamps a steady beat and the other shakes bottle shakers — what are they creating?", "A rhythmic accompaniment for a song", ["A quiet library", "A painting", "A math chart"], "Combining steady body percussion and shakers creates rhythmic accompaniment.", "Think about how beats and shakers work together in music.", None),
            ("HARD", 0, "How can you tell if everyone in your group is keeping the SAME steady beat?", "All claps land together at the exact same time", ["Everyone claps whenever they want", "Half the class stops singing", "Some clap fast while others clap slow"], "When all claps match together, the group shares one steady beat.", "Listen for claps happening together.", None),
        ],
        sc_specs=[
            ("EASY", 1, "During music in Nakuru, Teacher Amina claps '1 - 2 - 3 - 4' and asks Grade 1 pupils to copy.", "What are the pupils using to make the rhythm?", "Their hands (body percussion)", ["A blackboard", "A pencil", "A storybook"], "Clapping with hands is body percussion.", "Which body part makes a clap?", None),
            ("MEDIUM", 2, "At a birthday party in Eldoret, children sing 'Happy Birthday' while clapping in time.", "What kind of occasion is this song for?", "A celebration", ["A bedtime nap", "A road crossing", "A quiet test"], "A birthday is a joyful celebration occasion.", "Why are they singing Happy Birthday?", None),
            ("HARD", 0, "Baraka claps 4 steady beats in every line of a folk song during music class.", "If the song has 3 lines, how many steady beats does Baraka clap in total?", str(4 * 3), ["7", "10", "16"], "4 beats + 4 beats + 4 beats = 12 steady beats.", "Add 4 three times.", {"op": "expr", "expr": "4 * 3"}),
        ],
        tf_specs=[
            ("EASY", 0, "True or False: A heartbeat is a good example of a steady beat.", True, "A healthy heartbeat ticks in a steady, regular rhythm.", "Feel your chest — does it beat steadily?"),
            ("EASY", 1, "True or False: Stamping your feet in time with music is a form of body percussion.", True, "Using feet to make rhythm is body percussion.", "Does stamping feet use your body to make rhythm?"),
            ("MEDIUM", 2, "True or False: Songs can be used to welcome visitors and tell stories in Kenya.", True, "Kenyan communities have rich welcome songs and storytelling songs.", "Think of songs sung when guests visit school."),
        ],
        fb_specs=[
            ("EASY", 1, "Making rhythm by clapping hands or stamping feet is called ____ percussion.", ["body", "Body"], "Using our own body to make rhythmic sounds is body percussion.", "We use our ____ to clap and stamp.", None),
            ("MEDIUM", 0, "The regular even pulse of a song is called a steady ____.", ["beat", "Beat"], "A steady beat keeps everyone singing together in time.", "Rhymes with 'feet' and 'seat'.", None),
            ("MEDIUM", 1, "We can make a local shaker by putting dry ____ inside a clean bottle.", ["seeds", "beans", "pebbles", "stones"], "Dry seeds, beans, or small pebbles rattle inside a bottle to make a shaker.", "What small dry things rattle inside a bottle?", None),
            ("HARD", 2, "Songs sung at weddings, graduations, and birthdays are ____ songs.", ["celebration", "happy", "festive", "Celebration"], "Celebration songs express joy at special happy events.", "Name the type of happy occasion.", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 1, "Match each body percussion action to the body part used.",
            [("Clapping", "Hands"), ("Stamping", "Feet"), ("Patting", "Knees or thighs"), ("Snapping", "Fingers")],
            "Clap with hands, stamp with feet, pat knees, snap fingers.",
            "Connect each rhythmic action to its body part.",
        ),
        order_spec=(
            "MEDIUM", 0, "Put this 4-beat body percussion pattern in order from Beat 1 to Beat 4.",
            ["Beat 1: Stamp left foot", "Beat 2: Stamp right foot", "Beat 3: Pat knees", "Beat 4: Clap hands"],
            "Beat 1 -> Beat 2 -> Beat 3 -> Beat 4.",
            "Follow the beat numbers from 1 to 4.",
        ),
    ))

    # 5.5 Locomotor Skills and Balance
    out.extend(build_from_spec(
        "substrand-creative-g1-movement-games-01",
        mc_specs=[
            ("EASY", 0, "Which movement means taking off and landing on ONE foot?", "Hopping", ["Walking", "Sitting", "Sleeping"], "Hopping uses one foot to push off and land.", "Try lifting one foot and bouncing on the other.", None),
            ("EASY", 0, "Which movement means taking off and landing on TWO feet?", "Jumping", ["Crawling", "Lying down", "Sitting"], "Jumping lifts both feet off the ground together.", "How do you jump over a small line on the grass?", None),
            ("EASY", 1, "Why do we do light warm-up stretches before running and playing games?", "To prepare our muscles and prevent injuries", ["To get tired immediately", "To dirty our uniform", "To stop breathing"], "Warming up loosens muscles and joints so we do not pull or hurt them.", "Think of why athletes stretch before a race.", None),
            ("MEDIUM", 2, "How can you keep your balance when standing on one leg like a flamingo?", "Stretch your arms out to the sides and look at one steady spot", ["Close your eyes and spin fast", "Lean far over sideways", "Jump wildly"], "Stretching arms out and focusing your eyes helps your body stay steady.", "Think of what a tightrope walker does with their arms.", None),
            ("MEDIUM", 0, "How is running different from walking?", "In running, both feet are briefly off the ground and you move faster", ["Walking is always faster than running", "Running uses only hands", "Walking has no feet moving"], "Walking always keeps one foot on the ground; running is faster with a brief flight phase.", "Compare how your feet move when walking vs running.", None),
            ("MEDIUM", 2, "Which activity helps Grade 1 pupils practise balance in an open field?", "Walking carefully along a straight chalk line without stepping off", ["Sleeping on a desk", "Sitting still in a chair", "Throwing stones"], "Walking heel-to-toe along a line trains body control and balance.", "Pick the activity that tests staying steady.", None),
            ("HARD", 1, "Which sequence is the healthiest way to do Physical Education class?", "Warm up gently, play active games, then cool down and stretch", ["Sprint at top speed with cold muscles, then stop suddenly", "Skip warm-up and never drink water", "Sit down the whole lesson"], "Warm-up prepares the body and cool-down helps the heart rate return to normal safely.", "Think of start, middle, and end of safe exercise.", None),
            ("HARD", 0, "In a Kenyan relay game, Chebet walks 5 steps, hops 5 steps, and runs back. Which group names all three movements?", "Locomotor movements", ["Drawing tools", "Sleeping habits", "Kitchen chores"], "Walking, hopping, running, and jumping move the body from place to place — locomotor skills.", "These movements all move your body across space.", None),
        ],
        sc_specs=[
            ("EASY", 0, "On the grass field in Machakos, Otieno moves from one tree to another using two-foot leaps.", "Which basic movement is Otieno doing?", "Jumping", ["Sleeping", "Kneeling", "Sitting"], "Leaping off two feet is jumping.", "He uses two feet together.", None),
            ("MEDIUM", 1, "Before a Grade 1 fun race, Teacher Mwangi leads the class in marching on the spot and arm circles for 3 minutes.", "What is this activity called?", "Warming up", ["Cooling off", "Eating lunch", "Taking a test"], "Light movement before active play is warming up.", "Why do we do gentle moves before running?", None),
            ("HARD", 2, "Amina places a light beanbag on her head and walks slowly across the open field without letting it fall.", "Which physical skill is Amina practising?", "Balance and upright posture", ["Loud shouting", "Fast sprinting", "Swimming"], "Keeping a beanbag steady on your head trains balance and good posture.", "What stops the beanbag from falling?", None),
        ],
        tf_specs=[
            ("EASY", 0, "True or False: Walking, running, hopping, and jumping are basic movements.", True, "All four move our bodies from one place to another.", "Can you walk, run, hop, and jump?"),
            ("EASY", 1, "True or False: Warming up before play helps keep our muscles safe from injury.", True, "Warm muscles stretch better and are less likely to get hurt.", "Does warming up protect your body?"),
            ("MEDIUM", 2, "True or False: Holding your arms out to the sides makes it harder to balance on one foot.", False, "Holding your arms out actually makes balancing much easier.", "Try standing on one foot with arms out!"),
        ],
        fb_specs=[
            ("EASY", 0, "Moving quickly on your feet faster than walking is called ____.", ["running", "Running"], "Running is faster than walking.", "What do you do in a race?", None),
            ("MEDIUM", 0, "Bouncing forward on ONE foot is called ____.", ["hopping", "Hopping"], "Hopping uses one foot at a time.", "One foot = hopping; two feet = jumping.", None),
            ("MEDIUM", 1, "Gentle exercises before active play are called a ____-up.", ["warm", "Warm"], "A warm-up prepares your body for play.", "Opposite of cool.", None),
            ("HARD", 2, "Standing steady on one foot without falling shows good ____.", ["balance", "Balance"], "Balance is keeping your body steady without toppling over.", "Starts with 'b' and means staying steady.", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 0, "Match each movement to how your feet move.",
            [("Walking", "One foot always stays on the ground"), ("Running", "Moving fast with quick strides"), ("Hopping", "Bouncing on one foot"), ("Jumping", "Taking off and landing on two feet")],
            "Each locomotor skill has its own foot pattern.",
            "Connect each movement word to its foot action.",
        ),
        order_spec=(
            "MEDIUM", 1, "Order these parts of a safe PE play session from start to finish.",
            ["Do a gentle warm-up.", "Play the active movement game.", "Do slow cool-down stretches.", "Drink clean water and rest."],
            "Warm up first, play, cool down, then drink water and rest.",
            "What comes first before active play?",
        ),
    ))

    # 5.6 Team Play, Fair Rules and Safety
    out.extend(build_from_spec(
        "substrand-creative-g1-movement-games-02",
        mc_specs=[
            ("EASY", 0, "In a group ball game, what does 'fair play' mean?", "Following the rules, taking turns, and being kind to teammates", ["Cheating to win", "Pushing smaller pupils", "Refusing to share the ball"], "Fair play means respecting rules, taking turns, and treating everyone kindly.", "How should good teammates behave?", None),
            ("EASY", 1, "Which place is SAFE for Grade 1 children to play tag?", "An open grassy school playground", ["A busy tarmac highway", "Near broken glass and nails", "Inside a deep ditch"], "An open grassy field away from cars and sharp objects is safe for play.", "Pick the safe open space.", None),
            ("EASY", 2, "What should you do after running and sweating during active play?", "Drink clean water and take a short rest", ["Never drink any water", "Run straight onto a road", "Eat dirty mud"], "Clean water replaces sweat lost during play, and rest helps the body recover.", "What does your thirsty body need after play?", None),
            ("MEDIUM", 0, "Only one skipping rope is available for four friends. What is the fairest solution?", "Take turns so every child gets a fair chance to skip", ["Hide the rope from everyone", "Fight over the rope", "Let only the tallest child play"], "Taking turns ensures everyone feels included and enjoys the game.", "How do friends share one toy fairly?", None),
            ("MEDIUM", 1, "Why should children NEVER chase a rolling football onto a busy road?", "A moving car or boda boda could hit the child", ["The ball will turn blue", "Cars like footballs", "Roads are too soft"], "Vehicles move fast and may not stop in time; ask an adult to retrieve the ball safely.", "Think about traffic danger on roads.", None),
            ("MEDIUM", 2, "Why is rest important after vigorous play?", "Rest lets your heart slow down and your muscles regain strength", ["Rest makes you weaker", "Rest stops you from growing", "Rest makes you thirsty"], "Resting helps your body recover energy after exercise.", "How do you feel after resting for a few minutes?", None),
            ("HARD", 0, "Kamau's team loses a friendly beanbag relay race. How does Kamau show good sportsmanship?", "Congratulate the winning team and smile", ["Shout angrily at the other team", "Throw the beanbag at a friend", "Refuse to ever play again"], "Good sportsmanship means congratulating winners politely even when you lose.", "What does a respectful player do after losing?", None),
            ("HARD", 1, "Before starting a game on a field in Eldoret, what safety check should the class and teacher do?", "Check the ground for stones, thorns, holes, and sharp litter", ["Close all eyes and run", "Leave bags right in the running path", "Play near barbed wire"], "Inspecting the play area removes hazards that could cause trips or cuts.", "What hazards should be cleared before playing?", None),
        ],
        sc_specs=[
            ("EASY", 0, "During a circle game in Mombasa, Zawadi waits patiently in line until it is her turn to throw the ball.", "Which good rule is Zawadi following?", "Taking turns", ["Pushing ahead", "Breaking the rules", "Leaving the field"], "Waiting patiently in line shows she is taking turns fairly.", "Notice she waits patiently for her turn.", None),
            ("MEDIUM", 1, "Baraka and his friends want to kick a ball near a construction site with iron sheets and nails.", "What should they do instead?", "Move to the safe open school field away from sharp objects", ["Play right beside the sharp iron sheets", "Kick the ball into the nails", "Run barefoot over the stones"], "Playing away from sharp construction materials prevents serious cuts.", "Where is it safe to play?", None),
            ("HARD", 2, "After 20 minutes of active running games in the warm sun, Akinyi feels hot and thirsty.", "What are the TWO best things Akinyi should do?", "Rest in the shade and drink clean water", ["Keep sprinting without stopping", "Drink dirty puddle water", "Wear a heavy winter coat"], "Shade cools the body and clean water replaces lost fluids.", "Think about cooling down and replacing water.", None),
        ],
        tf_specs=[
            ("EASY", 0, "True or False: Following game rules makes play fun and fair for everyone.", True, "Rules keep games safe, fair, and enjoyable for all players.", "Why do games have rules?"),
            ("EASY", 1, "True or False: Playing near a busy road is safe as long as you run fast.", False, "Roads have fast vehicles and are NEVER safe places to play.", "Should children play near busy roads?"),
            ("MEDIUM", 2, "True or False: Drinking clean water after active play helps keep our bodies healthy.", True, "Water replaces sweat and keeps us hydrated after play.", "Why do we feel thirsty after running?"),
        ],
        fb_specs=[
            ("EASY", 0, "In a group game, everyone should wait and take ____.", ["turns", "Turns"], "Taking turns gives every player a fair chance.", "We wait our ____ in line.", None),
            ("MEDIUM", 1, "Always play in a ____ area away from busy roads and sharp objects.", ["safe", "Safe", "open", "clean"], "Safe play areas protect children from traffic and sharp hazards.", "Opposite of dangerous.", None),
            ("MEDIUM", 2, "After running and sweating, drink clean ____ to refresh your body.", ["water", "Water"], "Clean water rehydrates your body after play.", "What clear drink refreshes us after play?", None),
            ("HARD", 0, "Working together nicely with friends in a game is called ____.", ["teamwork", "fair play", "Teamwork", "Fair play"], "Teamwork means cooperating and supporting each other in a game.", "Combine 'team' + 'work'.", None),
        ],
        ne_specs=[],
        match_spec=(
            "EASY", 0, "Match each play habit to whether it is GOOD or UNSAFE/UNFAIR.",
            [("Taking turns in line", "Fair play"), ("Playing on an open grass field", "Safe play"), ("Chasing a ball onto a highway", "Unsafe play"), ("Drinking clean water after play", "Healthy habit")],
            "Taking turns is fair, grass field is safe, highway is unsafe, water is healthy.",
            "Match each action to its label.",
        ),
        order_spec=(
            "MEDIUM", 0, "Order these steps for playing a fair group relay game.",
            ["Check that the play area is safe and clear.", "Listen to the game rules together.", "Take turns running and cheering for teammates.", "Congratulate everyone, drink water, and rest."],
            "Check safety, learn rules, take turns fairly, then congratulate and rest.",
            "Start by checking the field for safety.",
        ),
    ))

    return out


# ==============================================================================
# QA VALIDATION, EXPORT & CHUNKING
# ==============================================================================

def sql_str(v: str | None) -> str:
    if v is None:
        return "NULL"
    return "'" + v.replace("'", "''") + "'"


def sql_json(v: Any) -> str:
    return "'" + json.dumps(v, ensure_ascii=False).replace("'", "''") + "'::jsonb"


def build_insert_values_tuple(it: dict[str, Any]) -> str:
    meta = dict(it.get("metadata") or {})
    meta.update({
        "batch": "grade_1_bulk_600",
        "recomputed_answer": it["recomputed_answer"],
        "checker_result": it["checker_result"],
        "oer_scope_only": True,
    })
    return (
        "("
        f"{sql_str(it['id'])}, {sql_str(it['grade_id'])}, {sql_str(it['sub_strand_id'])}, "
        f"{sql_str(it['learning_outcome_id'])}, {sql_str(it['type'])}, {sql_str(it['prompt'])}, "
        f"{sql_str(it['story_scenario'])}, {sql_str(it['difficulty'])}, "
        f"{sql_json(it['options'])}, {sql_str(it['correct_option_id'])}, "
        f"{'NULL' if it['correct_boolean'] is None else ('true' if it['correct_boolean'] else 'false')}, "
        f"{sql_json(it['matching_pairs'])}, {sql_json(it['correct_order_ids'])}, "
        f"{sql_json(it['fill_blank_answers'])}, {sql_str(it['blank_template'])}, "
        f"{sql_str(it['explanation'])}, {sql_str(it['hint'])}, {it['points']}, "
        "'REVIEW', 'UNVERIFIED', "
        f"{sql_str(it['source_reference'])}, {sql_json(meta)}"
        ")"
    )


def run_qa_and_export() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    CHUNK_DIR.mkdir(parents=True, exist_ok=True)
    existing_prompts = load_existing_prompts()

    all_generated = (
        build_math_g1()
        + build_english_g1()
        + build_kiswahili_g1()
        + build_env_g1()
        + build_creative_g1()
    )

    passed_items: list[dict[str, Any]] = []
    rejected_items: list[dict[str, Any]] = []
    rejection_reasons: Counter[str] = Counter()
    seen_batch: set[str] = set()
    dup_count = 0

    for item in all_generated:
        reasons: list[str] = []

        # 1. Valid type & difficulty against qa_engine_v2.py
        if item["type"] not in VALID_QUESTION_TYPES:
            reasons.append(f"disallowed_type:{item['type']}")
        if item["difficulty"] not in VALID_DIFFICULTIES or item["difficulty"] == "CHALLENGING":
            reasons.append(f"disallowed_difficulty:{item['difficulty']}")

        # 2. Required fields & governance
        if not item["sub_strand_id"] or not item["learning_outcome_id"]:
            reasons.append("missing_curriculum_link")
        if item["sub_strand_id"] not in SUB_STRANDS:
            reasons.append(f"unknown_substrand:{item['sub_strand_id']}")
        elif item["learning_outcome_id"] not in SUB_STRANDS[item["sub_strand_id"]]["outcomes"]:
            reasons.append(f"invalid_lo:{item['learning_outcome_id']}")
        if not item["source_reference"] or not item["source_reference"].startswith("OER_SCOPE_ONLY"):
            reasons.append("missing_oer_source_reference")
        if not item["explanation"] or not item["hint"]:
            reasons.append("missing_explanation_or_hint")
        if item["content_status"] != "REVIEW" or item["verification_status"] != "UNVERIFIED":
            reasons.append("invalid_review_status")

        # 3. Type-specific schema compliance for staging triggers
        qtype = item["type"]
        if qtype in ("MULTIPLE_CHOICE", "SCENARIO"):
            opts_map = {o["id"]: o["text"] for o in item["options"]}
            if len(opts_map) != 4 or len(set(opts_map.values())) != 4:
                reasons.append("non_distinct_options")
            elif item["correct_option_id"] not in opts_map:
                reasons.append("invalid_correct_option_id")
        elif qtype == "MATCHING":
            pairs = item["matching_pairs"]
            if not isinstance(pairs, list) or len(pairs) < 2:
                reasons.append("matching_pairs_lt_2")
            else:
                for p in pairs:
                    if not all(p.get(k) for k in ("id", "leftId", "rightId", "leftText", "rightText")) or "left" in p or "right" in p:
                        reasons.append("invalid_matching_pair_keys")
                        break
        elif qtype == "ORDERING":
            opt_ids = {o["id"] for o in item["options"]}
            if len(item["options"]) < 2 or set(item["correct_order_ids"]) != opt_ids:
                reasons.append("invalid_ordering_ids")
        elif qtype == "TRUE_FALSE":
            if not isinstance(item["correct_boolean"], bool):
                reasons.append("missing_correct_boolean")
        elif qtype in ("FILL_BLANK", "NUMBER_ENTRY"):
            if not item["fill_blank_answers"] or not all(isinstance(a, str) and a.strip() for a in item["fill_blank_answers"]):
                reasons.append("missing_fill_blank_answers")
            if not item["blank_template"]:
                reasons.append("missing_blank_template")
            if qtype == "FILL_BLANK" and "____" not in item["blank_template"]:
                reasons.append("fill_blank_missing_placeholder")
            if qtype == "NUMBER_ENTRY":
                na = (item.get("metadata") or {}).get("numericAnswer")
                if not isinstance(na, dict) or not all(k in na for k in ("value", "tolerance", "unit")):
                    reasons.append("missing_numeric_answer_metadata")

        # 3b. Grade 1 readability (<= 35 words for story_scenario + prompt)
        full_prompt_wc = len(f"{item.get('story_scenario') or ''} {item['prompt']}".strip().split())
        if full_prompt_wc > 35:
            reasons.append(f"prompt_too_long:{full_prompt_wc}w")

        # 4. checker.py Kenyan context check
        kenya_ok, kenya_msg = check_kenyan_context(
            f"{item.get('story_scenario') or ''} {item['prompt']} {item['explanation']}"
        )
        if not kenya_ok:
            reasons.append(f"kenyan_context:{kenya_msg}")

        # 5. checker.py math recomputation
        recomp_for_dist = str(item["recomputed_answer"])
        if item.get("math_spec"):
            clean_exp = re.sub(r"^\s*KES\s+", "", str(item["recomputed_answer"]).strip())
            q_compat = {"math_spec": item["math_spec"], "expected_answer": clean_exp}
            math_ok, math_status, recomp = verify_question_math(q_compat)
            if not math_ok:
                reasons.append(f"math_mismatch:{math_status}:{recomp}")
            elif recomp:
                recomp_for_dist = recomp

        # 6. checker.py distractor check for MC / SCENARIO
        if qtype in ("MULTIPLE_CHOICE", "SCENARIO") and len(item["options"]) == 4:
            opts_map = {o["id"]: o["text"] for o in item["options"]}
            def _strip_unit(s: str) -> str:
                t = re.sub(r"^\s*KES\s+", "", s.strip())
                return t.strip()
            q_dist = {
                "options": {k: _strip_unit(v) for k, v in opts_map.items()},
                "correct_option": item["correct_option_id"],
            }
            d_ok, d_note = check_distractors(q_dist, _strip_unit(recomp_for_dist))
            if not d_ok:
                reasons.append(f"distractor_check:{d_note}")

        # 7. Duplicate check (within-batch + against data/cbe_database.json)
        np = norm_prompt(item["prompt"])
        if np in seen_batch:
            dup_count += 1
            reasons.append("duplicate_in_batch")
        elif np in existing_prompts:
            dup_count += 1
            reasons.append("duplicate_in_existing_db")
        seen_batch.add(np)

        if reasons:
            item["checker_result"] = "FAIL: " + "; ".join(reasons)
            rejected_items.append(item)
            for r in reasons:
                rejection_reasons[r] += 1
        else:
            item["checker_result"] = "PASS (checker.py + qa_engine_v2)"
            item["metadata"]["checker_result"] = item["checker_result"]
            passed_items.append(item)

    # Verify exact counts and 600/600 distinct hints
    assert len(all_generated) == 600, f"Expected 600 generated, got {len(all_generated)}"
    hint_counts = Counter(i["hint"] for i in all_generated)
    dup_hints = {h: c for h, c in hint_counts.items() if c > 1}
    assert not dup_hints, f"Duplicate hints found ({len(dup_hints)}): {dup_hints}"

    if rejected_items:
        print(f"REJECTED {len(rejected_items)} items:")
        for r in rejected_items[:25]:
            print("  ", r["id"], r["checker_result"], "||", r["prompt"][:80])
        sys.exit(1)

    diff_counts = Counter(i["difficulty"] for i in passed_items)
    assert diff_counts == {"EASY": 240, "MEDIUM": 240, "HARD": 120}, f"Bad difficulty totals: {diff_counts}"
    ss_counts = Counter(i["sub_strand_id"] for i in passed_items)
    assert len(ss_counts) == 30 and all(c == 20 for c in ss_counts.values()), f"Bad sub-strand counts: {ss_counts}"

    # 1. Export bulk-questions.json
    json_path = OUT_DIR / "bulk-questions.json"
    json_path.write_text(json.dumps(passed_items, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # 2. Export teacher-review.csv
    csv_path = OUT_DIR / "teacher-review.csv"
    with csv_path.open("w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow([
            "id", "grade", "area", "strand", "sub-strand", "learning_outcome_id", "type", "difficulty",
            "prompt", "options", "correct answer", "explanation", "hint", "checker result", "source_reference",
        ])
        for it in passed_items:
            opts_str = (
                " | ".join(f"{o['id']}: {o['text']}" for o in it["options"])
                if it["options"]
                else (
                    " | ".join(f"{p['leftText']} => {p['rightText']}" for p in it["matching_pairs"])
                    if it["matching_pairs"]
                    else ""
                )
            )
            full_prompt = f"{it['story_scenario']} {it['prompt']}".strip() if it.get("story_scenario") else it["prompt"]
            w.writerow([
                it["id"], it["grade_id"], it["learning_area"], it["strand"], it["sub_strand_id"],
                it["learning_outcome_id"], it["type"], it["difficulty"], full_prompt, opts_str,
                it["correct_answer"], it["explanation"], it["hint"], it["checker_result"], it["source_reference"],
            ])

    # 3. Export full staging_import_grade_1.sql (single file) + compact multi-row chunks
    col_header = (
        "INSERT INTO public.questions "
        "(id, grade_id, sub_strand_id, learning_outcome_id, type, prompt, story_scenario, difficulty, "
        "options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids, "
        "fill_blank_answers, blank_template, explanation, hint, points, content_status, "
        "verification_status, source_reference, metadata) VALUES\n"
    )

    chunk_size = 80
    full_sql_parts = [
        "-- Grade 1 Bulk Question Import (600 items, REVIEW / UNVERIFIED, OER_SCOPE_ONLY)",
        "-- Target: jifuno-staging (hmbpethyexejjvvizqpo) ONLY. Do NOT apply to production.",
        "BEGIN;",
    ]
    for old in CHUNK_DIR.glob("chunk_*.sql"):
        old.unlink()

    chunk_files: list[Path] = []
    for c_idx in range(0, len(passed_items), chunk_size):
        batch = passed_items[c_idx : c_idx + chunk_size]
        rows_sql = ",\n".join(build_insert_values_tuple(it) for it in batch)
        stmt = col_header + rows_sql + "\nON CONFLICT (id) DO NOTHING;"
        full_sql_parts.append(stmt)

        chunk_num = (c_idx // chunk_size) + 1
        chunk_path = CHUNK_DIR / f"chunk_{chunk_num:02d}.sql"
        chunk_path.write_text(stmt + "\n", encoding="utf-8")
        chunk_files.append(chunk_path)

    full_sql_parts.append("COMMIT;")
    sql_path = OUT_DIR / "staging_import_grade_1.sql"
    sql_path.write_text("\n".join(full_sql_parts) + "\n", encoding="utf-8")

    # 4. Export pipeline-report.md
    type_counts = Counter(i["type"] for i in passed_items)
    area_counts = Counter(i["learning_area"] for i in passed_items)
    sample_rng = random.Random(202612071)
    sampled = sample_rng.sample(passed_items, 10)

    rep_lines = [
        "# Grade 1 Bulk Question Production Report (`OER_SCOPE_ONLY`)",
        "",
        f"- **Generated At:** {datetime.now(timezone.utc).isoformat()}",
        "- **Target Database:** `jifuno-staging` (`hmbpethyexejjvvizqpo`) ONLY — never production.",
        "- **Governance:** All 600 items saved with `content_status = 'REVIEW'` and `verification_status = 'UNVERIFIED'`.",
        f"- **Totals:** Generated = `{len(all_generated)}` | Passed = `{len(passed_items)}` | Rejected = `{len(rejected_items)}` | Duplicates = `{dup_count}` (checked against `{len(existing_prompts)}` existing `data/cbe_database.json` prompts + within-batch).",
        "",
        "## 1. Per Learning Area Summary",
        "",
        "| Learning Area | Sub-Strands | Questions |",
        "|---|---:|---:|",
    ]
    for area, cnt in sorted(area_counts.items()):
        rep_lines.append(f"| {area} | {cnt // 20} | {cnt} |")

    rep_lines.extend([
        "",
        "## 2. Per Sub-Strand Counts",
        "",
        "| Sub-Strand ID | Learning Area | Title | Generated | Passed | Rejected |",
        "|---|---|---|---:|---:|---:|",
    ])
    for ss_id, ss_meta in SUB_STRANDS.items():
        g_cnt = sum(1 for x in all_generated if x["sub_strand_id"] == ss_id)
        p_cnt = sum(1 for x in passed_items if x["sub_strand_id"] == ss_id)
        r_cnt = sum(1 for x in rejected_items if x["sub_strand_id"] == ss_id)
        rep_lines.append(f"| `{ss_id}` | {ss_meta['learning_area']} | {ss_meta['title']} | {g_cnt} | {p_cnt} | {r_cnt} |")

    rep_lines.extend([
        "",
        "## 3. Question Type Distribution",
        "",
        "| Question Type | Count | Share |",
        "|---|---:|---:|",
    ])
    for t, c in sorted(type_counts.items()):
        rep_lines.append(f"| `{t}` | {c} | {c / len(passed_items) * 100:.1f}% |")

    rep_lines.extend([
        "",
        "## 4. Difficulty Distribution",
        "",
        "| Difficulty | Count | Share | Target |",
        "|---|---:|---:|---:|",
    ])
    targets = {"EASY": "40%", "MEDIUM": "40%", "HARD": "20%"}
    for d in ("EASY", "MEDIUM", "HARD"):
        c = diff_counts[d]
        rep_lines.append(f"| `{d}` | {c} | {c / len(passed_items) * 100:.1f}% | {targets[d]} |")

    rep_lines.extend([
        "",
        "## 5. 10 Randomly Sampled Items",
        "",
    ])
    for idx_s, it in enumerate(sampled, start=1):
        full_prompt = f"{it['story_scenario']} {it['prompt']}".strip() if it.get("story_scenario") else it["prompt"]
        rep_lines.extend([
            f"### Sample {idx_s}: `{it['id']}` (`{it['type']}` · `{it['difficulty']}` · `{it['learning_area']}`)",
            f"- **Sub-Strand / Outcome:** `{it['sub_strand_id']}` / `{it['learning_outcome_id']}`",
            f"- **Prompt:** {full_prompt}",
            f"- **Correct Answer:** `{it['correct_answer']}`",
            f"- **Explanation:** {it['explanation']}",
            f"- **QA Result:** `{it['checker_result']}`",
            "",
        ])

    report_path = OUT_DIR / "pipeline-report.md"
    report_path.write_text("\n".join(rep_lines), encoding="utf-8")

    print(f"Grade 1 Bulk COMPLETE: generated={len(all_generated)}, passed={len(passed_items)}, rejected={len(rejected_items)}, duplicates={dup_count}")
    print(f"Chunks written: {len(chunk_files)} -> {[f'{p.name} ({p.stat().st_size} bytes)' for p in chunk_files]}")


if __name__ == "__main__":
    run_qa_and_export()
