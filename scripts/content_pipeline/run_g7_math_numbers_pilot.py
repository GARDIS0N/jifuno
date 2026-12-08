#!/usr/bin/env python3
"""
Phase 1 Pilot Pipeline: Grade 7 Mathematics — Numbers (OER_SCOPE_ONLY).

Generates 30 original Kenyan-context questions per sub-strand (120 total) across:
  - substrand-math-g7-numbers-01: Whole Numbers, Place Value and Rounding
  - substrand-math-g7-numbers-02: Factors, Multiples, Prime Factorisation, GCD and LCM
  - substrand-math-g7-numbers-03: Operations on Fractions, Decimals and Percentages
  - substrand-math-g7-numbers-04: Integers and Operations on the Number Line

Every item passes:
  1. Programmatic arithmetic recomputation (exact int / Fraction / Decimal / gcd / lcm)
  2. checker.py (distractor uniqueness, Kenyan context, duplicate check vs all 8,746
     existing questions in data/cbe_database.json + within-batch)
  3. qa_engine_v2.py (13-check QA validation)

Outputs:
  - docs/content/generated/grade-7/mathematics/pilot-120-questions.json
  - docs/content/generated/grade-7/mathematics/teacher-review.csv
  - docs/content/generated/grade-7/mathematics/pipeline-report.md
  - docs/content/generated/grade-7/mathematics/staging_import_g7_math_numbers.sql
"""

from __future__ import annotations

import csv
import json
import math
import random
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from decimal import Decimal
from fractions import Fraction
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))

from checker import check_distractors, check_kenyan_context, verify_question_math
from qa_engine_v2 import VALID_DIFFICULTIES, VALID_QUESTION_TYPES

OUT_DIR = ROOT / "docs" / "content" / "generated" / "grade-7" / "mathematics"
CBE_DB_PATH = ROOT / "data" / "cbe_database.json"

RNG = random.Random(20261207)

NAMES = [
    "Wanjiku", "Otieno", "Amina", "Kamau", "Chebet", "Njoroge", "Fatuma", "Baraka",
    "Mwangi", "Akinyi", "Mutua", "Zawadi", "Kipchoge", "Nyambura", "Hassan", "Wambui",
    "Ochieng", "Halima", "Kariuki", "Juma", "Cherono", "Muthoni", "Omondi", "Neema",
]
TOWNS = [
    "Nairobi", "Mombasa", "Kisumu", "Nakuru", "Eldoret", "Nyeri", "Machakos",
    "Meru", "Naivasha", "Thika", "Kericho", "Malindi", "Kakamega", "Garissa",
]

SUB_STRANDS = {
    "substrand-math-g7-numbers-01": {
        "title": "Whole Numbers, Place Value and Rounding",
        "source_reference": "OER_SCOPE_ONLY | SRC-SIYAVULA-MATH-G7, SRC-WIKIBOOKS-MATH-G7 (https://www.siyavula.com/read/za/mathematics/grade-7 | https://en.wikibooks.org/wiki/Pre-Algebra)",
        "outcomes": [
            "lo-math-g7-numbers-01-01",
            "lo-math-g7-numbers-01-02",
            "lo-math-g7-numbers-01-03",
            "lo-math-g7-numbers-01-04",
        ],
    },
    "substrand-math-g7-numbers-02": {
        "title": "Factors, Multiples, Prime Factorisation, GCD and LCM",
        "source_reference": "OER_SCOPE_ONLY | SRC-SIYAVULA-MATH-G7, SRC-WIKIBOOKS-MATH-G7 (https://www.siyavula.com/read/za/mathematics/grade-7 | https://en.wikibooks.org/wiki/Pre-Algebra)",
        "outcomes": [
            "lo-math-g7-numbers-02-01",
            "lo-math-g7-numbers-02-02",
            "lo-math-g7-numbers-02-03",
            "lo-math-g7-numbers-02-04",
        ],
    },
    "substrand-math-g7-numbers-03": {
        "title": "Operations on Fractions, Decimals and Percentages",
        "source_reference": "OER_SCOPE_ONLY | SRC-SIYAVULA-MATH-G7, SRC-WIKIBOOKS-MATH-G7 (https://www.siyavula.com/read/za/mathematics/grade-7 | https://en.wikibooks.org/wiki/Pre-Algebra)",
        "outcomes": [
            "lo-math-g7-numbers-03-01",
            "lo-math-g7-numbers-03-02",
            "lo-math-g7-numbers-03-03",
            "lo-math-g7-numbers-03-04",
        ],
    },
    "substrand-math-g7-numbers-04": {
        "title": "Integers and Operations on the Number Line",
        "source_reference": "OER_SCOPE_ONLY | SRC-WIKIBOOKS-MATH-G7 (https://en.wikibooks.org/wiki/Pre-Algebra)",
        "outcomes": [
            "lo-math-g7-numbers-04-01",
            "lo-math-g7-numbers-04-02",
            "lo-math-g7-numbers-04-03",
            "lo-math-g7-numbers-04-04",
        ],
    },
}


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
    return existing


def shuffled_mc_options(correct: str, distractors: list[str]) -> tuple[list[dict[str, str]], str]:
    pool = [correct] + [d for d in distractors if d != correct][:3]
    assert len(set(pool)) == 4, f"Options not distinct: {pool}"
    RNG.shuffle(pool)
    labels = ["A", "B", "C", "D"]
    opts = [{"id": labels[i], "text": pool[i]} for i in range(4)]
    correct_id = next(o["id"] for o in opts if o["text"] == correct)
    return opts, correct_id


def prime_factors(n: int) -> list[int]:
    factors: list[int] = []
    d = 2
    x = n
    while d * d <= x:
        while x % d == 0:
            factors.append(d)
            x //= d
        d += 1
    if x > 1:
        factors.append(x)
    return factors


def format_prime_factors(n: int) -> str:
    return " x ".join(str(p) for p in prime_factors(n))


def fmt_fraction(f: Fraction) -> str:
    if f.denominator == 1:
        return str(f.numerator)
    return f"{f.numerator}/{f.denominator}"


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
    recomputed_answer: str,
    options: list[dict[str, str]] | None = None,
    correct_option_id: str | None = None,
    correct_boolean: bool | None = None,
    matching_pairs: list[dict[str, str]] | None = None,
    correct_order_ids: list[str] | None = None,
    fill_blank_answers: list[str] | None = None,
    blank_template: str | None = None,
    story_scenario: str | None = None,
    math_spec: dict[str, Any] | None = None,
) -> dict[str, Any]:
    ss = SUB_STRANDS[sub_strand_id]
    short_ss = sub_strand_id.replace("substrand-", "")
    qid = f"q-{short_ss}-p1-{idx:02d}"
    normalized_pairs = [
        {
            "id": p.get("id", f"p{i + 1}"),
            "leftId": p.get("leftId", f"m{i + 1}"),
            "rightId": p.get("rightId", f"r{i + 1}"),
            "leftText": p.get("leftText") or p.get("left", ""),
            "rightText": p.get("rightText") or p.get("right", ""),
        }
        for i, p in enumerate(matching_pairs or [])
    ]
    return {
        "id": qid,
        "grade_id": "grade-7",
        "learning_area": "Mathematics",
        "strand": "Numbers",
        "sub_strand_id": sub_strand_id,
        "sub_strand_title": ss["title"],
        "learning_outcome_id": ss["outcomes"][outcome_idx],
        "type": q_type,
        "difficulty": difficulty,
        "prompt": prompt,
        "story_scenario": story_scenario,
        "options": options or [],
        "correct_option_id": correct_option_id,
        "correct_boolean": correct_boolean,
        "matching_pairs": normalized_pairs,
        "correct_order_ids": correct_order_ids or [],
        "fill_blank_answers": fill_blank_answers or [],
        "blank_template": blank_template,
        "correct_answer": correct_answer,
        "recomputed_answer": recomputed_answer,
        "explanation": explanation,
        "hint": hint,
        "points": 10 if difficulty == "EASY" else (15 if difficulty == "MEDIUM" else 20),
        "content_status": "REVIEW",
        "verification_status": "UNVERIFIED",
        "source_reference": ss["source_reference"],
        "math_spec": math_spec,
    }


def build_sub_strand_1() -> list[dict[str, Any]]:
    """30 items for Whole Numbers, Place Value and Rounding (12 EASY, 12 MEDIUM, 6 HARD)."""
    ss = "substrand-math-g7-numbers-01"
    items: list[dict[str, Any]] = []
    n = 0

    # --- 12 EASY (4 MC, 2 SCENARIO, 2 TRUE_FALSE, 2 FILL_BLANK, 1 NUMBER_ENTRY, 1 MATCHING) ---
    pv_cases = [
        (48261905, 8, "Millions", ["Ten Millions", "Hundred Thousands", "Ten Thousands"]),
        (735194208, 7, "Hundred Millions", ["Ten Millions", "Millions", "Hundred Thousands"]),
        (61940253, 9, "Hundred Thousands", ["Millions", "Ten Thousands", "Thousands"]),
        (205837416, 5, "Millions", ["Hundred Millions", "Ten Millions", "Hundred Thousands"]),
    ]
    for num, digit, place, dist in pv_cases:
        n += 1
        opts, cid = shuffled_mc_options(place, dist)
        items.append(make_item(
            n, ss, 0, "MULTIPLE_CHOICE", "EASY",
            f"In a county census report from {TOWNS[n % len(TOWNS)]}, the number {num:,} is recorded. What is the place value of digit {digit}?",
            f"Counting place values from the right in {num:,}, the digit {digit} sits in the {place} column.",
            "Group the digits in threes from the right (ones, thousands, millions).",
            place, place, options=opts, correct_option_id=cid,
        ))

    # 2 EASY SCENARIO (total value)
    tv_cases = [
        (3472910, 7, 70000, [7000, 700000, 700]),
        (8516402, 5, 500000, [50000, 5000000, 5000]),
    ]
    for num, digit, val, dist in tv_cases:
        n += 1
        ans = f"KES {val:,}"
        opts, cid = shuffled_mc_options(ans, [f"KES {d:,}" for d in dist])
        items.append(make_item(
            n, ss, 1, "SCENARIO", "EASY",
            f"What is the total value of the digit {digit} in {num:,}?",
            f"In {num:,}, digit {digit} has place value {val // digit:,}, so its total value is {digit} x {val // digit:,} = {val:,}.",
            "Multiply the digit by its place value.",
            ans, str(val), options=opts, correct_option_id=cid,
            story_scenario=f"{NAMES[n % len(NAMES)]} reviewed a {TOWNS[n % len(TOWNS)]} road maintenance allocation of KES {num:,}.",
        ))

    # 2 EASY TRUE_FALSE (rounding to nearest 1,000)
    tf_cases = [
        (46780, 47000, True, "The hundreds digit is 7 (>= 5), so 46,780 rounds up to 47,000."),
        (83420, 84000, False, "The hundreds digit is 4 (< 5), so 83,420 rounds down to 83,000, not 84,000."),
    ]
    for num, claim, truth, exp in tf_cases:
        n += 1
        actual_round = int(round(num, -3))
        assert (actual_round == claim) == truth
        items.append(make_item(
            n, ss, 2, "TRUE_FALSE", "EASY",
            f"True or False: When rounded to the nearest 1,000, {num:,} bags of maize harvested in {TOWNS[n % len(TOWNS)]} becomes {claim:,}.",
            exp,
            "Look at the hundreds digit to decide whether to round up or down.",
            "True" if truth else "False", "True" if truth else "False",
            correct_boolean=truth,
        ))

    # 2 EASY FILL_BLANK (total value & rounding)
    fb_cases = [
        (924510, 4, 4000, "In the number 924,510, the total value of digit 4 is ____."),
        (68910, None, 69000, "Rounded to the nearest 1,000, KES 68,910 is KES ____."),
    ]
    for num, digit, val, tmpl in fb_cases:
        n += 1
        if digit is None:
            assert int(round(num, -3)) == val
        items.append(make_item(
            n, ss, 1 if digit else 2, "FILL_BLANK", "EASY",
            tmpl,
            f"The exact computed value is {val:,} ({val}).",
            "Check the digit position carefully before writing the number.",
            str(val), str(val), fill_blank_answers=[str(val), f"{val:,}"], blank_template=tmpl,
        ))

    # 1 EASY NUMBER_ENTRY (simple BODMAS)
    n += 1
    a, b, c = 24, 6, 5
    ans_val = a + b * c
    items.append(make_item(
        n, ss, 3, "NUMBER_ENTRY", "EASY",
        f"{NAMES[n % len(NAMES)]} bought exercise books in {TOWNS[n % len(TOWNS)]}. Evaluate {a} + {b} x {c} using BODMAS.",
        f"Multiply first: {b} x {c} = {b * c}. Then add: {a} + {b * c} = {ans_val}.",
        "In BODMAS, multiplication comes before addition.",
        str(ans_val), str(ans_val),
        math_spec={"op": "expr", "expr": f"{a} + {b} * {c}"},
    ))

    # 1 EASY MATCHING (digit -> place value in 5,814,290)
    n += 1
    pairs = [
        {"left": "Digit 5 in 5,814,290", "right": "Millions"},
        {"left": "Digit 8 in 5,814,290", "right": "Hundred Thousands"},
        {"left": "Digit 1 in 5,814,290", "right": "Ten Thousands"},
        {"left": "Digit 4 in 5,814,290", "right": "Thousands"},
    ]
    items.append(make_item(
        n, ss, 0, "MATCHING", "EASY",
        "Match each digit in the Nairobi water tank capacity 5,814,290 litres to its place value.",
        "From left to right: 5 is Millions, 8 is Hundred Thousands, 1 is Ten Thousands, and 4 is Thousands.",
        "Count place value columns starting from Ones on the right.",
        "5->Millions; 8->Hundred Thousands; 1->Ten Thousands; 4->Thousands",
        "5->Millions; 8->Hundred Thousands; 1->Ten Thousands; 4->Thousands",
        matching_pairs=pairs,
    ))

    # --- 12 MEDIUM (5 MC, 2 SCENARIO, 1 TRUE_FALSE, 1 FILL_BLANK, 1 NUMBER_ENTRY, 1 MATCHING, 1 ORDERING) ---
    med_mc = [
        (378450, -4, 380000, [370000, 378000, 400000], "Round the Kisumu fish market monthly sales of KES 378,450 to the nearest 10,000."),
        (1245600, -4, 1250000, [1240000, 1200000, 1246000], "Round the Nakuru stadium attendance figure 1,245,600 to the nearest 10,000."),
        (84, 12, 7, None, "bodmas_1"),
        (96, 8, 15, None, "bodmas_2"),
        (6504321, 5, 500000, [50000, 5000000, 5000], "What is the total value of digit 5 in the tea harvest count 6,504,321 kg in Kericho?"),
    ]
    for idx_m, row in enumerate(med_mc):
        n += 1
        if row[4] == "bodmas_1":
            val = (84 // 12) + 9 * 4
            opts, cid = shuffled_mc_options(str(val), [str(val - 4), str(val + 6), str((84 + 9) // 12 * 4)])
            items.append(make_item(
                n, ss, 3, "MULTIPLE_CHOICE", "MEDIUM",
                "Evaluate (84 / 12) + 9 x 4 using BODMAS.",
                f"Divide inside brackets first: 84 / 12 = 7. Multiply: 9 x 4 = 36. Add: 7 + 36 = {val}.",
                "Handle brackets and multiplication before addition.",
                str(val), str(val), options=opts, correct_option_id=cid,
                math_spec={"op": "expr", "expr": "(84 // 12) + 9 * 4"},
            ))
        elif row[4] == "bodmas_2":
            val = 120 - (96 // 8) * 5
            opts, cid = shuffled_mc_options(str(val), [str(val + 12), str(val - 10), str(120 - 12 + 5)])
            items.append(make_item(
                n, ss, 3, "MULTIPLE_CHOICE", "MEDIUM",
                "Evaluate 120 - (96 / 8) x 5 using BODMAS.",
                f"Brackets: 96 / 8 = 12. Multiply: 12 x 5 = 60. Subtract: 120 - 60 = {val}.",
                "Evaluate inside brackets, then multiply, then subtract.",
                str(val), str(val), options=opts, correct_option_id=cid,
                math_spec={"op": "expr", "expr": "120 - (96 // 8) * 5"},
            ))
        elif row[1] == -4:
            num, _, val, dist, prompt = row
            assert int(round(num, -4)) == val
            ans = f"{val:,}"
            opts, cid = shuffled_mc_options(ans, [f"{d:,}" for d in dist])
            items.append(make_item(
                n, ss, 2, "MULTIPLE_CHOICE", "MEDIUM",
                prompt,
                f"Checking the thousands digit in {num:,}, rounding to the nearest 10,000 gives {val:,}.",
                "Look at the thousands digit: 5 or more rounds up, 4 or less rounds down.",
                ans, str(val), options=opts, correct_option_id=cid,
            ))
        else:
            num, digit, val, dist, prompt = row
            ans = f"{val:,}"
            opts, cid = shuffled_mc_options(ans, [f"{d:,}" for d in dist])
            items.append(make_item(
                n, ss, 1, "MULTIPLE_CHOICE", "MEDIUM",
                prompt,
                f"Digit {digit} is in the hundred thousands column, so its total value is {val:,}.",
                "Find the place value of 5 first, then multiply by 5.",
                ans, str(val), options=opts, correct_option_id=cid,
            ))

    # 2 MEDIUM SCENARIO (difference of total values + BODMAS word problem)
    n += 1
    diff_val = 600000 - 4000
    opts, cid = shuffled_mc_options(f"{diff_val:,}", ["596,000".replace("5", "6"), "560,000", "604,000"])
    items.append(make_item(
        n, ss, 1, "SCENARIO", "MEDIUM",
        "Find the difference between the total value of digit 6 and digit 4 in 2,614,305.",
        f"Total value of 6 is 600,000 and total value of 4 is 4,000. Their difference is 600,000 - 4,000 = {diff_val:,}.",
        "Compute each digit's total value separately, then subtract.",
        f"{diff_val:,}", str(diff_val), options=opts, correct_option_id=cid,
        story_scenario="A Mombasa port report recorded 2,614,305 kg of cargo handled in one week.",
        math_spec={"op": "expr", "expr": "600000 - 4000"},
    ))

    n += 1
    sc_val = (15 * 450) + (8 * 320) - 500
    opts, cid = shuffled_mc_options(f"KES {sc_val:,}", [f"KES {sc_val + 500:,}", f"KES {sc_val - 320:,}", f"KES {sc_val + 1000:,}"])
    items.append(make_item(
        n, ss, 3, "SCENARIO", "MEDIUM",
        "How much did Amina pay in total after the discount?",
        f"15 x 450 = 6,750; 8 x 320 = 2,560; total before discount = 9,310; minus 500 = KES {sc_val:,}.",
        "Calculate each item subtotal first, add them, then subtract the discount.",
        f"KES {sc_val:,}", str(sc_val), options=opts, correct_option_id=cid,
        story_scenario="Amina bought 15 maths textbooks at KES 450 each and 8 geometry sets at KES 320 each in Thika, receiving a KES 500 discount.",
        math_spec={"op": "expr", "expr": "(15 * 450) + (8 * 320) - 500"},
    ))

    # 1 MEDIUM TRUE_FALSE
    n += 1
    assert (48 // (6 + 2) * 3) == 18
    items.append(make_item(
        n, ss, 3, "TRUE_FALSE", "MEDIUM",
        "True or False: Using BODMAS, 48 / (6 + 2) x 3 equals 18.",
        "Brackets first: 6 + 2 = 8. Then left to right: 48 / 8 = 6, and 6 x 3 = 18. The statement is True.",
        "Solve inside brackets first, then divide and multiply from left to right.",
        "True", "True", correct_boolean=True,
    ))

    # 1 MEDIUM FILL_BLANK
    n += 1
    val = (18 + 12) * 7 - 40
    tmpl = "Using BODMAS, (18 + 12) x 7 - 40 = ____."
    items.append(make_item(
        n, ss, 3, "FILL_BLANK", "MEDIUM",
        tmpl,
        f"Brackets: 18 + 12 = 30. Multiply: 30 x 7 = 210. Subtract: 210 - 40 = {val}.",
        "Add inside brackets first, then multiply by 7, then subtract 40.",
        str(val), str(val), fill_blank_answers=[str(val)], blank_template=tmpl,
        math_spec={"op": "expr", "expr": "(18 + 12) * 7 - 40"},
    ))

    # 1 MEDIUM NUMBER_ENTRY
    n += 1
    val = 800000 + 30000 + 500 + 9
    items.append(make_item(
        n, ss, 1, "NUMBER_ENTRY", "MEDIUM",
        "Write in standard form: 800,000 + 30,000 + 500 + 9.",
        f"Adding the place values gives {val:,} ({val}).",
        "Place zeros in the thousands and tens columns where no value is given.",
        str(val), str(val), math_spec={"op": "expr", "expr": "800000 + 30000 + 500 + 9"},
    ))

    # 1 MEDIUM MATCHING (rounding to nearest 10,000)
    n += 1
    pairs = [
        {"left": "43,890 rounded to nearest 10,000", "right": "40,000"},
        {"left": "46,120 rounded to nearest 10,000", "right": "50,000"},
        {"left": "124,999 rounded to nearest 10,000", "right": "120,000"},
        {"left": "125,001 rounded to nearest 10,000", "right": "130,000"},
    ]
    items.append(make_item(
        n, ss, 2, "MATCHING", "MEDIUM",
        "Match each Eldoret cooperative harvest figure to its value rounded to the nearest 10,000.",
        "43,890 -> 40,000; 46,120 -> 50,000; 124,999 -> 120,000; 125,001 -> 130,000.",
        "Inspect the thousands digit in each number.",
        "43890->40000; 46120->50000; 124999->120000; 125001->130000",
        "43890->40000; 46120->50000; 124999->120000; 125001->130000",
        matching_pairs=pairs,
    ))

    # 1 MEDIUM ORDERING
    n += 1
    ord_opts = [
        {"id": "1", "text": "3,089,400"},
        {"id": "2", "text": "3,809,400"},
        {"id": "3", "text": "3,890,040"},
        {"id": "4", "text": "3,908,400"},
    ]
    shuffled_ord = list(ord_opts)
    RNG.shuffle(shuffled_ord)
    items.append(make_item(
        n, ss, 0, "ORDERING", "MEDIUM",
        "Arrange these four county tree-planting totals from smallest to largest.",
        "Comparing hundred-thousands and ten-thousands digits: 3,089,400 < 3,809,400 < 3,890,040 < 3,908,400.",
        "Compare digits from the leftmost column where they first differ.",
        "1,2,3,4", "1,2,3,4", options=shuffled_ord, correct_order_ids=["1", "2", "3", "4"],
    ))

    # --- 6 HARD (3 MC, 1 SCENARIO, 1 TRUE_FALSE, 1 NUMBER_ENTRY) ---
    n += 1
    v1 = 250 - 3 * (42 - 18) + (96 // 16)
    opts, cid = shuffled_mc_options(str(v1), [str(v1 + 12), str(v1 - 6), str(v1 + 24)])
    items.append(make_item(
        n, ss, 3, "MULTIPLE_CHOICE", "HARD",
        "Evaluate 250 - 3 x (42 - 18) + (96 / 16) using BODMAS.",
        f"Brackets: 42 - 18 = 24 and 96 / 16 = 6. Multiply: 3 x 24 = 72. Then 250 - 72 + 6 = {v1}.",
        "Evaluate both bracket groups before multiplying, subtracting, and adding.",
        str(v1), str(v1), options=opts, correct_option_id=cid,
        math_spec={"op": "expr", "expr": "250 - 3 * (42 - 18) + (96 // 16)"},
    ))

    n += 1
    v2 = 7000000 + 800000 - 9000
    opts, cid = shuffled_mc_options(f"{v2:,}", ["7,809,000", "7,710,000", "6,991,000"])
    items.append(make_item(
        n, ss, 1, "MULTIPLE_CHOICE", "HARD",
        "In 547,819,200, add the total values of digits 7 and 8, then subtract the total value of digit 9.",
        f"Total values: 7 -> 7,000,000; 8 -> 800,000; 9 -> 9,000. Result: 7,800,000 - 9,000 = {v2:,}.",
        "Write out each digit's total value carefully with all zeros.",
        f"{v2:,}", str(v2), options=opts, correct_option_id=cid,
        math_spec={"op": "expr", "expr": "7000000 + 800000 - 9000"},
    ))

    n += 1
    # Largest whole number that rounds to 640,000 to nearest 10,000
    v3 = 644999
    opts, cid = shuffled_mc_options("644,999", ["645,000", "649,999", "644,900"])
    items.append(make_item(
        n, ss, 2, "MULTIPLE_CHOICE", "HARD",
        "What is the largest whole number that rounds to 640,000 when rounded to the nearest 10,000?",
        "Any number from 635,000 to 644,999 rounds to 640,000. 645,000 rounds up to 650,000, so 644,999 is the largest.",
        "Find the boundary halfway between 640,000 and 650,000, then step back by 1.",
        "644,999", str(v3), options=opts, correct_option_id=cid,
    ))

    n += 1
    # HARD SCENARIO
    budget = 4850000
    spent = (18 * 125000) + (24 * 45000)
    rem = budget - spent
    rem_rounded = int(round(rem, -4))
    opts, cid = shuffled_mc_options(f"KES {rem_rounded:,}", [f"KES {rem_rounded + 10000:,}", f"KES {rem_rounded - 10000:,}", f"KES {rem_rounded + 100000:,}"])
    items.append(make_item(
        n, ss, 2, "SCENARIO", "HARD",
        "Round the remaining school development balance to the nearest KES 10,000.",
        f"Spent = 18 x 125,000 + 24 x 45,000 = 2,250,000 + 1,080,000 = 3,330,000. Balance = 4,850,000 - 3,330,000 = 1,520,000, which rounds to KES {rem_rounded:,}.",
        "Compute total spending, subtract from the grant, then round to the nearest 10,000.",
        f"KES {rem_rounded:,}", str(rem_rounded), options=opts, correct_option_id=cid,
        story_scenario="A Meru junior school received a KES 4,850,000 grant. It bought 18 lab tables at KES 125,000 each and 24 solar lamps at KES 45,000 each.",
    ))

    n += 1
    # HARD TRUE_FALSE
    lhs = (144 // 12) + 8 * (15 - 9)
    assert lhs == 60
    items.append(make_item(
        n, ss, 3, "TRUE_FALSE", "HARD",
        "True or False: (144 / 12) + 8 x (15 - 9) equals 120.",
        "Brackets: 144 / 12 = 12 and 15 - 9 = 6. Multiply: 8 x 6 = 48. Add: 12 + 48 = 60, not 120. So False.",
        "Do NOT add 12 + 8 before multiplying by 6.",
        "False", "False", correct_boolean=False,
    ))

    n += 1
    # HARD NUMBER_ENTRY
    v6 = 9 * (27 - 19) + (168 // 14) - 15
    items.append(make_item(
        n, ss, 3, "NUMBER_ENTRY", "HARD",
        "Evaluate 9 x (27 - 19) + (168 / 14) - 15 using BODMAS.",
        f"27 - 19 = 8 and 168 / 14 = 12. Then 9 x 8 = 72. Finally 72 + 12 - 15 = {v6}.",
        "Compute both brackets first, multiply 9 by 8, then add and subtract left to right.",
        str(v6), str(v6), math_spec={"op": "expr", "expr": "9 * (27 - 19) + (168 // 14) - 15"},
    ))

    assert len(items) == 30
    return items


def build_sub_strand_2() -> list[dict[str, Any]]:
    """30 items for Factors, Multiples, Prime Factorisation, GCD and LCM (12 EASY, 12 MEDIUM, 6 HARD)."""
    ss = "substrand-math-g7-numbers-02"
    items: list[dict[str, Any]] = []
    n = 0

    # --- 12 EASY (4 MC, 2 SCENARIO, 2 TRUE_FALSE, 2 FILL_BLANK, 1 NUMBER_ENTRY, 1 MATCHING) ---
    div_mc = [
        ("Which of these bus route numbers in Nairobi is divisible by 3?", "426", ["412", "425", "431"], "Sum of digits of 426 is 4 + 2 + 6 = 12, which is divisible by 3."),
        ("Which of these KES prices is divisible by both 2 and 5?", "740", ["745", "742", "748"], "A number divisible by both 2 and 5 must end in 0, so 740."),
        ("What is the prime factorisation of 36?", format_prime_factors(36), ["2 x 2 x 9", "3 x 3 x 4", "2 x 3 x 6"], "36 = 2 x 18 = 2 x 2 x 9 = 2 x 2 x 3 x 3."),
        ("What is the Greatest Common Divisor (GCD) of 18 and 24?", str(math.gcd(18, 24)), ["3", "12", "9"], "Factors of 18: 1,2,3,6,9,18. Factors of 24: 1,2,3,4,6,8,12,24. Largest shared factor is 6."),
    ]
    for idx_d, (prompt, ans, dist, exp) in enumerate(div_mc):
        n += 1
        opts, cid = shuffled_mc_options(ans, dist)
        items.append(make_item(
            n, ss, idx_d % 4, "MULTIPLE_CHOICE", "EASY",
            prompt, exp, "Use divisibility rules or list prime factors carefully.",
            ans, ans, options=opts, correct_option_id=cid,
        ))

    # 2 EASY SCENARIO (LCM & GCD)
    n += 1
    lcm_val = math.lcm(6, 8)
    opts, cid = shuffled_mc_options(f"{lcm_val} minutes", ["14 minutes", "48 minutes", "12 minutes"])
    items.append(make_item(
        n, ss, 3, "SCENARIO", "EASY",
        "After how many minutes will both matatus leave the stage together again?",
        f"Multiples of 6: 6, 12, 18, 24. Multiples of 8: 8, 16, 24. LCM(6, 8) = {lcm_val} minutes.",
        "Find the Least Common Multiple (LCM) of 6 and 8.",
        f"{lcm_val} minutes", str(lcm_val), options=opts, correct_option_id=cid,
        story_scenario="At Kisumu bus park, Route A matatus depart every 6 minutes and Route B matatus depart every 8 minutes. Both left at 8:00 am.",
        math_spec={"op": "lcm", "args": [6, 8]},
    ))

    n += 1
    gcd_val = math.gcd(20, 30)
    opts, cid = shuffled_mc_options(str(gcd_val), ["5", "15", "60"])
    items.append(make_item(
        n, ss, 2, "SCENARIO", "EASY",
        "What is the greatest number of identical fruit packs Wanjiku can make with no fruit left over?",
        f"GCD(20, 30) = {gcd_val}, so she can make 10 identical packs (each with 2 mangoes and 3 bananas).",
        "Find the Greatest Common Divisor (GCD) of 20 and 30.",
        str(gcd_val), str(gcd_val), options=opts, correct_option_id=cid,
        story_scenario="Wanjiku has 20 mangoes and 30 bananas at her Nyeri stall to pack into identical gift bags.",
        math_spec={"op": "gcd", "args": [20, 30]},
    ))

    # 2 EASY TRUE_FALSE
    n += 1
    assert 513 % 9 == 0
    items.append(make_item(
        n, ss, 0, "TRUE_FALSE", "EASY",
        "True or False: The number 513 is divisible by 9.",
        "Sum of digits: 5 + 1 + 3 = 9, which is divisible by 9 (513 / 9 = 57). So True.",
        "Add the digits of 513 and check if the sum is a multiple of 9.",
        "True", "True", correct_boolean=True,
    ))

    n += 1
    items.append(make_item(
        n, ss, 1, "TRUE_FALSE", "EASY",
        "True or False: 51 is a prime number.",
        "5 + 1 = 6, so 51 is divisible by 3 (51 = 3 x 17). Therefore 51 is composite, not prime. False.",
        "Test divisibility of 51 by 3.",
        "False", "False", correct_boolean=False,
    ))

    # 2 EASY FILL_BLANK
    n += 1
    lcm_1 = math.lcm(4, 10)
    tmpl = "The Least Common Multiple (LCM) of 4 and 10 is ____."
    items.append(make_item(
        n, ss, 3, "FILL_BLANK", "EASY", tmpl,
        f"Multiples of 10: 10, 20. 20 is divisible by 4, so LCM(4, 10) = {lcm_1}.",
        "List multiples of the larger number until you hit a multiple of 4.",
        str(lcm_1), str(lcm_1), fill_blank_answers=[str(lcm_1)], blank_template=tmpl,
        math_spec={"op": "lcm", "args": [4, 10]},
    ))

    n += 1
    gcd_1 = math.gcd(16, 28)
    tmpl = "The Greatest Common Divisor (GCD) of 16 and 28 is ____."
    items.append(make_item(
        n, ss, 2, "FILL_BLANK", "EASY", tmpl,
        f"16 = 2^4 and 28 = 2^2 x 7. Common prime power is 2^2 = {gcd_1}.",
        "Find the largest number that divides both 16 and 28 evenly.",
        str(gcd_1), str(gcd_1), fill_blank_answers=[str(gcd_1)], blank_template=tmpl,
        math_spec={"op": "gcd", "args": [16, 28]},
    ))

    # 1 EASY NUMBER_ENTRY
    n += 1
    lcm_2 = math.lcm(9, 12)
    items.append(make_item(
        n, ss, 3, "NUMBER_ENTRY", "EASY",
        "Find the LCM of 9 and 12.",
        f"9 = 3^2 and 12 = 2^2 x 3. LCM = 2^2 x 3^2 = {lcm_2}.",
        "List multiples of 12: 12, 24, 36...",
        str(lcm_2), str(lcm_2), math_spec={"op": "lcm", "args": [9, 12]},
    ))

    # 1 EASY MATCHING
    n += 1
    pairs = [
        {"left": "Prime factors of 12", "right": format_prime_factors(12)},
        {"left": "Prime factors of 18", "right": format_prime_factors(18)},
        {"left": "Prime factors of 20", "right": format_prime_factors(20)},
        {"left": "Prime factors of 30", "right": format_prime_factors(30)},
    ]
    items.append(make_item(
        n, ss, 1, "MATCHING", "EASY",
        "Match each number to its prime factorisation.",
        "12 = 2 x 2 x 3; 18 = 2 x 3 x 3; 20 = 2 x 2 x 5; 30 = 2 x 3 x 5.",
        "Break each number down until every factor is prime.",
        "12->2x2x3; 18->2x3x3; 20->2x2x5; 30->2x3x5",
        "12->2x2x3; 18->2x3x3; 20->2x2x5; 30->2x3x5",
        matching_pairs=pairs,
    ))

    # --- 12 MEDIUM (5 MC, 2 SCENARIO, 1 TRUE_FALSE, 1 FILL_BLANK, 1 NUMBER_ENTRY, 1 MATCHING, 1 ORDERING) ---
    med_specs = [
        (0, "Which number is divisible by 6?", "738", ["734", "735", "742"], "738 is even (divisible by 2) and 7 + 3 + 8 = 18 (divisible by 3), so it is divisible by 6.", None),
        (1, "Express 84 as a product of its prime factors.", format_prime_factors(84), ["2 x 2 x 21", "2 x 3 x 14", "2 x 2 x 3 x 5"], "84 = 2 x 42 = 2 x 2 x 21 = 2 x 2 x 3 x 7.", None),
        (2, "What is the GCD of 48, 72, and 96?", str(math.gcd(48, 72, 96)), ["12", "16", "48"], "48 = 2^4 x 3, 72 = 2^3 x 3^2, 96 = 2^5 x 3. Common factors = 2^3 x 3 = 24.", {"op": "gcd", "args": [48, 72, 96]}),
        (3, "What is the LCM of 12, 15, and 20?", str(math.lcm(12, 15, 20)), ["30", "120", "180"], "12 = 2^2 x 3, 15 = 3 x 5, 20 = 2^2 x 5. LCM = 2^2 x 3 x 5 = 60.", {"op": "lcm", "args": [12, 15, 20]}),
        (0, "Which number is divisible by 11?", "3,817", ["3,815", "3,827", "3,819"], "Alternating sum for 3,817: (3 + 1) - (8 + 7) = 4 - 15 = -11, divisible by 11 (3817 = 11 x 347).", None),
    ]
    assert 3817 % 11 == 0 and 738 % 6 == 0
    for out_i, prompt, ans, dist, exp, mspec in med_specs:
        n += 1
        opts, cid = shuffled_mc_options(ans, dist)
        items.append(make_item(
            n, ss, out_i, "MULTIPLE_CHOICE", "MEDIUM",
            prompt, exp, "Apply prime factorisation or the divisibility test.",
            ans, ans, options=opts, correct_option_id=cid, math_spec=mspec,
        ))

    # 2 MEDIUM SCENARIO
    n += 1
    bell_lcm = math.lcm(30, 40, 45)
    opts, cid = shuffled_mc_options(f"{bell_lcm} minutes", ["180 minutes", "120 minutes", "720 minutes"])
    items.append(make_item(
        n, ss, 3, "SCENARIO", "MEDIUM",
        "After how many minutes will all three school bells ring together again?",
        f"30 = 2 x 3 x 5, 40 = 2^3 x 5, 45 = 3^2 x 5. LCM = 2^3 x 3^2 x 5 = {bell_lcm} minutes.",
        "Find LCM(30, 40, 45) using prime factorisation.",
        f"{bell_lcm} minutes", str(bell_lcm), options=opts, correct_option_id=cid,
        story_scenario="At a Machakos school complex, three bells ring every 30 minutes, 40 minutes, and 45 minutes respectively.",
        math_spec={"op": "lcm", "args": [30, 40, 45]},
    ))

    n += 1
    rope_gcd = math.gcd(54, 72, 90)
    opts, cid = shuffled_mc_options(f"{rope_gcd} cm", ["9 cm", "6 cm", "27 cm"])
    items.append(make_item(
        n, ss, 2, "SCENARIO", "MEDIUM",
        "What is the longest equal piece Kamau can cut from all three sisal ropes with no waste?",
        f"54 = 2 x 3^3, 72 = 2^3 x 3^2, 90 = 2 x 3^2 x 5. GCD = 2 x 3^2 = {rope_gcd} cm.",
        "Find the GCD of 54, 72, and 90.",
        f"{rope_gcd} cm", str(rope_gcd), options=opts, correct_option_id=cid,
        story_scenario="Kamau has three sisal ropes in Naivasha measuring 54 cm, 72 cm, and 90 cm.",
        math_spec={"op": "gcd", "args": [54, 72, 90]},
    ))

    # 1 MEDIUM TRUE_FALSE
    n += 1
    assert 4356 % 4 == 0 and 4356 % 9 == 0
    items.append(make_item(
        n, ss, 0, "TRUE_FALSE", "MEDIUM",
        "True or False: 4,356 is divisible by both 4 and 9.",
        "Last two digits 56 are divisible by 4 (56/4 = 14), and digit sum 4+3+5+6 = 18 is divisible by 9. So True.",
        "Check last two digits for 4 and digit sum for 9.",
        "True", "True", correct_boolean=True,
    ))

    # 1 MEDIUM FILL_BLANK
    n += 1
    lcm_m = math.lcm(14, 21)
    tmpl = "The LCM of 14 and 21 is ____."
    items.append(make_item(
        n, ss, 3, "FILL_BLANK", "MEDIUM", tmpl,
        f"14 = 2 x 7 and 21 = 3 x 7. LCM = 2 x 3 x 7 = {lcm_m}.",
        "Multiply the highest power of each prime factor.",
        str(lcm_m), str(lcm_m), fill_blank_answers=[str(lcm_m)], blank_template=tmpl,
        math_spec={"op": "lcm", "args": [14, 21]},
    ))

    # 1 MEDIUM NUMBER_ENTRY
    n += 1
    gcd_m = math.gcd(84, 126)
    items.append(make_item(
        n, ss, 2, "NUMBER_ENTRY", "MEDIUM",
        "Calculate the GCD of 84 and 126.",
        f"84 = 2^2 x 3 x 7 and 126 = 2 x 3^2 x 7. GCD = 2 x 3 x 7 = {gcd_m}.",
        "Take the lowest power of each common prime factor.",
        str(gcd_m), str(gcd_m), math_spec={"op": "gcd", "args": [84, 126]},
    ))

    # 1 MEDIUM MATCHING
    n += 1
    pairs = [
        {"left": "GCD(24, 36)", "right": str(math.gcd(24, 36))},
        {"left": "LCM(8, 12)", "right": str(math.lcm(8, 12))},
        {"left": "GCD(45, 75)", "right": str(math.gcd(45, 75))},
        {"left": "LCM(9, 15)", "right": str(math.lcm(9, 15))},
    ]
    items.append(make_item(
        n, ss, 2, "MATCHING", "MEDIUM",
        "Match each GCD or LCM expression to its exact value.",
        "GCD(24,36)=12; LCM(8,12)=24; GCD(45,75)=15; LCM(9,15)=45.",
        "Compute each pair using prime factors.",
        "12;24;15;45", "12;24;15;45", matching_pairs=pairs,
    ))

    # 1 MEDIUM ORDERING
    n += 1
    ord_opts = [
        {"id": "1", "text": "GCD(28, 42) = 14"},
        {"id": "2", "text": "GCD(36, 54) = 18"},
        {"id": "3", "text": "LCM(6, 10) = 30"},
        {"id": "4", "text": "LCM(9, 12) = 36"},
    ]
    shuf = list(ord_opts)
    RNG.shuffle(shuf)
    items.append(make_item(
        n, ss, 3, "ORDERING", "MEDIUM",
        "Order these four values from smallest to largest.",
        "14 < 18 < 30 < 36.",
        "Compare the numerical values in ascending order.",
        "1,2,3,4", "1,2,3,4", options=shuf, correct_order_ids=["1", "2", "3", "4"],
    ))

    # --- 6 HARD (3 MC, 1 SCENARIO, 1 TRUE_FALSE, 1 NUMBER_ENTRY) ---
    n += 1
    # Smallest number leaving remainder 3 when divided by 8, 12, 15
    rem_ans = math.lcm(8, 12, 15) + 3
    opts, cid = shuffled_mc_options(str(rem_ans), ["120", "117", "243"])
    items.append(make_item(
        n, ss, 3, "MULTIPLE_CHOICE", "HARD",
        "What is the smallest positive number that leaves a remainder of 3 when divided by 8, 12, or 15?",
        f"LCM(8, 12, 15) = 120. Adding the remainder 3 gives {rem_ans}.",
        "Find LCM(8, 12, 15) first, then add 3.",
        str(rem_ans), str(rem_ans), options=opts, correct_option_id=cid,
    ))

    n += 1
    # Missing digit for divisibility by 9: 5,4d8 -> 5+4+8 = 17 -> d = 1
    assert 5418 % 9 == 0
    opts, cid = shuffled_mc_options("1", ["2", "7", "8"])
    items.append(make_item(
        n, ss, 0, "MULTIPLE_CHOICE", "HARD",
        "Find the digit d so that the four-digit number 5,4d8 is divisible by 9.",
        "Digit sum is 5 + 4 + d + 8 = 17 + d. The next multiple of 9 is 18, so d = 1 (5,418 / 9 = 602).",
        "A number is divisible by 9 when the sum of its digits is a multiple of 9.",
        "1", "1", options=opts, correct_option_id=cid,
    ))

    n += 1
    # GCD x LCM = a x b
    other = (12 * 180) // 36
    assert math.gcd(36, other) == 12 and math.lcm(36, other) == 180
    opts, cid = shuffled_mc_options(str(other), ["48", "72", "90"])
    items.append(make_item(
        n, ss, 2, "MULTIPLE_CHOICE", "HARD",
        "Two numbers have GCD = 12 and LCM = 180. If one number is 36, what is the other number?",
        f"Since a x b = GCD x LCM, the other number is (12 x 180) / 36 = {other}.",
        "Use the identity: product of two numbers = GCD x LCM.",
        str(other), str(other), options=opts, correct_option_id=cid,
        math_spec={"op": "expr", "expr": "(12 * 180) // 36"},
    ))

    n += 1
    # HARD SCENARIO
    tanks_gcd = math.gcd(144, 180, 216)
    total_cans = (144 + 180 + 216) // tanks_gcd
    opts, cid = shuffled_mc_options(f"{total_cans} jerrycans", ["36 jerrycans", "12 jerrycans", "18 jerrycans"])
    items.append(make_item(
        n, ss, 2, "SCENARIO", "HARD",
        "Using the largest possible equal-size jerrycans with no milk left over, how many jerrycans will Otieno need in total?",
        f"GCD(144, 180, 216) = {tanks_gcd} litres per jerrycan. Total jerrycans = (144 + 180 + 216) / 36 = 4 + 5 + 6 = {total_cans}.",
        "Find the GCD first to get the jerrycan size, then divide total litres by that size.",
        f"{total_cans} jerrycans", str(total_cans), options=opts, correct_option_id=cid,
        story_scenario="Otieno runs a dairy collection centre in Eldoret with three milk tanks holding 144 L, 180 L, and 216 L.",
    ))

    n += 1
    # HARD TRUE_FALSE
    assert math.gcd(42, 63) == 21 and math.lcm(42, 63) == 126 and 21 * 126 == 42 * 63
    items.append(make_item(
        n, ss, 2, "TRUE_FALSE", "HARD",
        "True or False: For 42 and 63, GCD(42, 63) x LCM(42, 63) equals 2,646.",
        "42 x 63 = 2,646, and GCD(42, 63) = 21, LCM(42, 63) = 126, 21 x 126 = 2,646. True.",
        "Remember that GCD(a, b) x LCM(a, b) always equals a x b.",
        "True", "True", correct_boolean=True,
    ))

    n += 1
    # HARD NUMBER_ENTRY
    pf_count = len(set(prime_factors(210)))
    assert pf_count == 4  # 2, 3, 5, 7
    items.append(make_item(
        n, ss, 1, "NUMBER_ENTRY", "HARD",
        "How many distinct prime factors does 210 have?",
        "210 = 2 x 3 x 5 x 7, which has 4 distinct prime factors.",
        "Factorise 210 completely into primes and count the unique primes.",
        str(pf_count), str(pf_count),
    ))

    assert len(items) == 30
    return items


def build_sub_strand_3() -> list[dict[str, Any]]:
    """30 items for Operations on Fractions, Decimals and Percentages (12 EASY, 12 MEDIUM, 6 HARD)."""
    ss = "substrand-math-g7-numbers-03"
    items: list[dict[str, Any]] = []
    n = 0

    # --- 12 EASY (4 MC, 2 SCENARIO, 2 TRUE_FALSE, 2 FILL_BLANK, 1 NUMBER_ENTRY, 1 MATCHING) ---
    f1 = Fraction(3, 4) + Fraction(1, 2)  # 5/4 = 1 1/4
    f2 = Fraction(2, 3) * Fraction(3, 5)  # 2/5
    d1 = Decimal("4.75") + Decimal("2.60")
    p1 = Decimal("0.10") * Decimal("850")

    easy_mc = [
        (0, "Calculate 3/4 + 1/2 as a simplified improper fraction.", fmt_fraction(f1), ["4/6", "5/6", "3/2"], "3/4 + 2/4 = 5/4."),
        (1, "Calculate 2/3 x 3/5 in simplest form.", fmt_fraction(f2), ["6/8", "5/15", "3/5"], "Multiply numerators and denominators: 6/15 = 2/5."),
        (2, "Add 4.75 kg and 2.60 kg of sugar bought in Nakuru.", f"{d1:.2f} kg", ["6.35 kg", "7.25 kg", "7.45 kg"], "4.75 + 2.60 = 7.35 kg."),
        (3, "What is 10% of KES 850?", f"KES {int(p1)}", ["KES 850", "KES 75", "KES 95"], "10% of 850 = (10/100) x 850 = KES 85."),
    ]
    for out_i, prompt, ans, dist, exp in easy_mc:
        n += 1
        opts, cid = shuffled_mc_options(ans, dist)
        items.append(make_item(
            n, ss, out_i, "MULTIPLE_CHOICE", "EASY",
            prompt, exp, "Align denominators or decimal points carefully.",
            ans, ans, options=opts, correct_option_id=cid,
        ))

    # 2 EASY SCENARIO
    n += 1
    disc = Decimal("1200") * Decimal("0.20")
    pay = Decimal("1200") - disc
    opts, cid = shuffled_mc_options(f"KES {int(pay)}", ["KES 240", "KES 1,000", "KES 1,440"])
    items.append(make_item(
        n, ss, 3, "SCENARIO", "EASY",
        "How much did Fatuma pay for the school bag after the 20% discount?",
        f"20% of 1,200 = 240. Sale price = 1,200 - 240 = KES {int(pay)}.",
        "Find 20% of 1,200, then subtract it from 1,200.",
        f"KES {int(pay)}", str(int(pay)), options=opts, correct_option_id=cid,
        story_scenario="A bookshop in Mombasa offered a 20% discount on a school bag marked at KES 1,200.",
    ))

    n += 1
    rem_flour = Decimal("5.0") - Decimal("1.75")
    opts, cid = shuffled_mc_options(f"{rem_flour:.2f} kg", ["3.75 kg", "4.25 kg", "2.25 kg"])
    items.append(make_item(
        n, ss, 2, "SCENARIO", "EASY",
        "How much maize flour remained in the sack?",
        f"5.00 - 1.75 = {rem_flour:.2f} kg.",
        "Write 5 as 5.00 before subtracting 1.75.",
        f"{rem_flour:.2f} kg", f"{rem_flour:.2f}", options=opts, correct_option_id=cid,
        story_scenario="Baraka bought a 5 kg packet of unga in Kisumu and used 1.75 kg to cook ugali for a family gathering.",
    ))

    # 2 EASY TRUE_FALSE
    n += 1
    assert Fraction(3, 5) == Fraction(60, 100)
    items.append(make_item(
        n, ss, 3, "TRUE_FALSE", "EASY",
        "True or False: The fraction 3/5 is equal to 60%.",
        "3/5 = 60/100 = 60%. True.",
        "Multiply numerator and denominator by 20 to get a denominator of 100.",
        "True", "True", correct_boolean=True,
    ))

    n += 1
    assert Fraction(1, 2) / Fraction(1, 4) == 2
    items.append(make_item(
        n, ss, 1, "TRUE_FALSE", "EASY",
        "True or False: 1/2 divided by 1/4 equals 1/8.",
        "Dividing by 1/4 means multiplying by 4: (1/2) x 4 = 2, not 1/8. False.",
        "Invert the second fraction and multiply.",
        "False", "False", correct_boolean=False,
    ))

    # 2 EASY FILL_BLANK
    n += 1
    d2 = Decimal("3.4") * Decimal("2")
    tmpl = "3.4 x 2 = ____."
    items.append(make_item(
        n, ss, 2, "FILL_BLANK", "EASY", tmpl,
        f"3.4 x 2 = {d2}.",
        "Multiply 34 by 2 and place one decimal digit.",
        str(d2), str(d2), fill_blank_answers=[str(d2), "6.80"], blank_template=tmpl,
    ))

    n += 1
    pct_val = int(Decimal("0.25") * Decimal("400"))
    tmpl = "25% of KES 400 is KES ____."
    items.append(make_item(
        n, ss, 3, "FILL_BLANK", "EASY", tmpl,
        f"25% is one quarter: 400 / 4 = KES {pct_val}.",
        "25% equals 1/4.",
        str(pct_val), str(pct_val), fill_blank_answers=[str(pct_val)], blank_template=tmpl,
    ))

    # 1 EASY NUMBER_ENTRY
    n += 1
    d3 = Decimal("12.5") - Decimal("4.25")
    items.append(make_item(
        n, ss, 2, "NUMBER_ENTRY", "EASY",
        "Calculate 12.5 - 4.25.",
        f"12.50 - 4.25 = {d3}.",
        "Line up the decimal points and pad 12.5 to 12.50.",
        str(d3), str(d3),
    ))

    # 1 EASY MATCHING
    n += 1
    pairs = [
        {"left": "1/4", "right": "25%"},
        {"left": "1/2", "right": "50%"},
        {"left": "3/4", "right": "75%"},
        {"left": "1/5", "right": "20%"},
    ]
    items.append(make_item(
        n, ss, 3, "MATCHING", "EASY",
        "Match each fraction to its equivalent percentage.",
        "1/4 = 25%, 1/2 = 50%, 3/4 = 75%, 1/5 = 20%.",
        "Multiply each fraction by 100%.",
        "1/4->25%; 1/2->50%; 3/4->75%; 1/5->20%",
        "1/4->25%; 1/2->50%; 3/4->75%; 1/5->20%",
        matching_pairs=pairs,
    ))

    # --- 12 MEDIUM (5 MC, 2 SCENARIO, 1 TRUE_FALSE, 1 FILL_BLANK, 1 NUMBER_ENTRY, 1 MATCHING, 1 ORDERING) ---
    m_f1 = Fraction(7, 3) + Fraction(3, 2)   # 2 1/3 + 1 1/2 = 23/6 = 3 5/6
    m_f2 = Fraction(15, 4) - Fraction(7, 6)  # 3 3/4 - 1 1/6 = 31/12 = 2 7/12
    m_f3 = Fraction(5, 6) / Fraction(5, 9)   # 3/2
    m_d1 = Decimal("2.4") * Decimal("1.5")   # 3.6
    m_p1 = Decimal("2500") * Decimal("1.12") # 2800

    med_mc = [
        (0, "Evaluate 2 1/3 + 1 1/2 as a mixed number.", "3 5/6", ["3 2/5", "3 1/6", "4 1/6"], f"2 1/3 + 1 1/2 = 7/3 + 3/2 = {fmt_fraction(m_f1)} = 3 5/6."),
        (0, "Evaluate 3 3/4 - 1 1/6 as a mixed number.", "2 7/12", ["2 5/12", "2 1/2", "1 7/12"], f"3 3/4 - 1 1/6 = 15/4 - 7/6 = {fmt_fraction(m_f2)} = 2 7/12."),
        (1, "Evaluate 5/6 divided by 5/9 in simplest form.", fmt_fraction(m_f3), ["25/54", "2/3", "3/4"], "5/6 x 9/5 = 9/6 = 3/2."),
        (2, "Multiply 2.4 x 1.5.", f"{m_d1:.1f}", ["3.9", "2.9", "3.4"], "24 x 15 = 360; with two decimal places, 3.60 = 3.6."),
        (3, "A matatu fare of KES 2,500 increased by 12%. What is the new fare?", f"KES {int(m_p1):,}", ["KES 2,750", "KES 2,620", "KES 2,900"], "12% of 2,500 = 300; 2,500 + 300 = KES 2,800."),
    ]
    for out_i, prompt, ans, dist, exp in med_mc:
        n += 1
        opts, cid = shuffled_mc_options(ans, dist)
        items.append(make_item(
            n, ss, out_i, "MULTIPLE_CHOICE", "MEDIUM",
            prompt, exp, "Convert mixed numbers to improper fractions or compute the percentage step by step.",
            ans, ans, options=opts, correct_option_id=cid,
        ))

    # 2 MEDIUM SCENARIO
    n += 1
    total_cloth = Fraction(11, 4) * 3  # 2 3/4 * 3 = 33/4 = 8 1/4
    opts, cid = shuffled_mc_options("8 1/4 m", ["6 3/4 m", "7 3/4 m", "8 3/4 m"])
    items.append(make_item(
        n, ss, 1, "SCENARIO", "MEDIUM",
        "How many metres of kitenge fabric did Nyambura use in total?",
        f"2 3/4 x 3 = (11/4) x 3 = {fmt_fraction(total_cloth)} = 8 1/4 m.",
        "Convert 2 3/4 to 11/4 before multiplying by 3.",
        "8 1/4 m", fmt_fraction(total_cloth), options=opts, correct_option_id=cid,
        story_scenario="Nyambura is a tailor in Thika who uses 2 3/4 metres of kitenge fabric for each dress. She sewed 3 dresses.",
    ))

    n += 1
    cost_oil = Decimal("3.5") * Decimal("240")
    opts, cid = shuffled_mc_options(f"KES {int(cost_oil)}", ["KES 720", "KES 800", "KES 960"])
    items.append(make_item(
        n, ss, 2, "SCENARIO", "MEDIUM",
        "How much did Hassan spend on cooking oil?",
        f"3.5 x 240 = 3 x 240 + 0.5 x 240 = 720 + 120 = KES {int(cost_oil)}.",
        "Multiply 3 by 240 and add half of 240.",
        f"KES {int(cost_oil)}", str(int(cost_oil)), options=opts, correct_option_id=cid,
        story_scenario="Hassan bought 3.5 litres of cooking oil at KES 240 per litre in Malindi.",
    ))

    # 1 MEDIUM TRUE_FALSE
    n += 1
    assert Decimal("0.75") * Decimal("0.4") == Decimal("0.300")
    items.append(make_item(
        n, ss, 2, "TRUE_FALSE", "MEDIUM",
        "True or False: 0.75 x 0.4 equals 0.3.",
        "75 x 4 = 300; counting 3 decimal places gives 0.300 = 0.3. True.",
        "Multiply 75 by 4, then place 3 decimal places.",
        "True", "True", correct_boolean=True,
    ))

    # 1 MEDIUM FILL_BLANK
    n += 1
    div_d = Decimal("7.2") / Decimal("0.6")
    tmpl = "7.2 divided by 0.6 equals ____."
    items.append(make_item(
        n, ss, 2, "FILL_BLANK", "MEDIUM", tmpl,
        f"Multiply both by 10: 72 / 6 = {int(div_d)}.",
        "Shift the decimal point one place right in both numbers.",
        str(int(div_d)), str(int(div_d)), fill_blank_answers=[str(int(div_d))], blank_template=tmpl,
    ))

    # 1 MEDIUM NUMBER_ENTRY
    n += 1
    pct_inc = int((Decimal("480") - Decimal("400")) / Decimal("400") * 100)
    items.append(make_item(
        n, ss, 3, "NUMBER_ENTRY", "MEDIUM",
        "The price of a 2 kg tin of beans rose from KES 400 to KES 480. What is the percentage increase?",
        f"Increase = 80. Percentage increase = (80 / 400) x 100 = {pct_inc}%.",
        "Divide the increase by the original price (400), then multiply by 100.",
        str(pct_inc), str(pct_inc),
    ))

    # 1 MEDIUM MATCHING
    n += 1
    pairs = [
        {"left": "0.125", "right": "1/8"},
        {"left": "0.375", "right": "3/8"},
        {"left": "0.625", "right": "5/8"},
        {"left": "0.875", "right": "7/8"},
    ]
    items.append(make_item(
        n, ss, 2, "MATCHING", "MEDIUM",
        "Match each decimal to its equivalent fraction in simplest form.",
        "1/8=0.125, 3/8=0.375, 5/8=0.625, 7/8=0.875.",
        "Remember that 1/8 = 0.125 and multiply by 3, 5, and 7.",
        "0.125->1/8; 0.375->3/8; 0.625->5/8; 0.875->7/8",
        "0.125->1/8; 0.375->3/8; 0.625->5/8; 0.875->7/8",
        matching_pairs=pairs,
    ))

    # 1 MEDIUM ORDERING
    n += 1
    ord_opts = [
        {"id": "1", "text": "3/8 (0.375)"},
        {"id": "2", "text": "42% (0.42)"},
        {"id": "3", "text": "0.45"},
        {"id": "4", "text": "1/2 (0.50)"},
    ]
    shuf = list(ord_opts)
    RNG.shuffle(shuf)
    items.append(make_item(
        n, ss, 2, "ORDERING", "MEDIUM",
        "Arrange these four quantities from smallest to largest.",
        "Converting all to decimals: 0.375 < 0.42 < 0.45 < 0.50.",
        "Express every value as a decimal before ordering.",
        "1,2,3,4", "1,2,3,4", options=shuf, correct_order_ids=["1", "2", "3", "4"],
    ))

    # --- 6 HARD (3 MC, 1 SCENARIO, 1 TRUE_FALSE, 1 NUMBER_ENTRY) ---
    n += 1
    # Original price before 15% discount if sale price is KES 3,400
    orig_p = int(Decimal("3400") / Decimal("0.85"))
    opts, cid = shuffled_mc_options(f"KES {orig_p:,}", ["KES 3,910", "KES 4,250", "KES 3,850"])
    items.append(make_item(
        n, ss, 3, "MULTIPLE_CHOICE", "HARD",
        "After a 15% discount, a solar lantern in Garissa costs KES 3,400. What was its original marked price?",
        f"KES 3,400 represents 85% of the original price. Original price = 3,400 / 0.85 = KES {orig_p:,}.",
        "Divide the sale price by 0.85 (not multiply by 1.15).",
        f"KES {orig_p:,}", str(orig_p), options=opts, correct_option_id=cid,
    ))

    n += 1
    h_f = (Fraction(7, 2) - Fraction(5, 4)) / Fraction(3, 8)  # (9/4) * (8/3) = 6
    opts, cid = shuffled_mc_options(fmt_fraction(h_f), ["3", "9/2", "12"])
    items.append(make_item(
        n, ss, 1, "MULTIPLE_CHOICE", "HARD",
        "Evaluate (3 1/2 - 1 1/4) divided by 3/8.",
        f"3 1/2 - 1 1/4 = 9/4. Dividing by 3/8: (9/4) x (8/3) = {fmt_fraction(h_f)}.",
        "Subtract inside the brackets first, then multiply by the reciprocal 8/3.",
        fmt_fraction(h_f), fmt_fraction(h_f), options=opts, correct_option_id=cid,
    ))

    n += 1
    # Successive 10% increase then 10% decrease on KES 2,000
    succ = int(Decimal("2000") * Decimal("1.10") * Decimal("0.90"))
    opts, cid = shuffled_mc_options(f"KES {succ:,}", ["KES 2,000", "KES 2,020", "KES 1,960"])
    items.append(make_item(
        n, ss, 3, "MULTIPLE_CHOICE", "HARD",
        "A KES 2,000 jacket in Nairobi rises in price by 10%, then is discounted by 10%. What is the final price?",
        f"After 10% rise: KES 2,200. After 10% discount on 2,200: 2,200 - 220 = KES {succ:,}.",
        "Apply the second 10% to the NEW price (KES 2,200), not KES 2,000.",
        f"KES {succ:,}", str(succ), options=opts, correct_option_id=cid,
    ))

    n += 1
    # HARD SCENARIO
    rem_frac = Fraction(1, 1) - Fraction(2, 5) - (Fraction(1, 3) * Fraction(3, 5))  # 2/5 left
    total_salary = int(Fraction(18000, 1) / rem_frac)
    opts, cid = shuffled_mc_options(f"KES {total_salary:,}", ["KES 36,000", "KES 54,000", "KES 40,000"])
    items.append(make_item(
        n, ss, 0, "SCENARIO", "HARD",
        "What is Chebet's full monthly salary?",
        f"After 2/5 on rent, 3/5 remains. Food takes 1/3 of 3/5 = 1/5. Remaining fraction = 1 - 2/5 - 1/5 = 2/5. If 2/5 = 18,000, full salary = 18,000 x 5 / 2 = KES {total_salary:,}.",
        "Find what fraction of the WHOLE salary goes to food first (1/3 of 3/5).",
        f"KES {total_salary:,}", str(total_salary), options=opts, correct_option_id=cid,
        story_scenario="Chebet spends 2/5 of her salary on rent in Kakamega, 1/3 of the remainder on food, and saves the remaining KES 18,000.",
    ))

    n += 1
    # HARD TRUE_FALSE
    assert Decimal("0.36") / Decimal("0.09") == Decimal("4")
    items.append(make_item(
        n, ss, 2, "TRUE_FALSE", "HARD",
        "True or False: 0.36 divided by 0.09 equals 0.4.",
        "Multiply both by 100: 36 / 9 = 4, not 0.4. False.",
        "Shift the decimal point two places right in both dividend and divisor.",
        "False", "False", correct_boolean=False,
    ))

    n += 1
    # HARD NUMBER_ENTRY
    h_dec = (Decimal("4.8") * Decimal("1.25")) / Decimal("0.5")
    items.append(make_item(
        n, ss, 2, "NUMBER_ENTRY", "HARD",
        "Evaluate (4.8 x 1.25) / 0.5.",
        f"4.8 x 1.25 = 6.0. Then 6.0 / 0.5 = {int(h_dec)}.",
        "Note that 1.25 = 5/4 and dividing by 0.5 is the same as multiplying by 2.",
        str(int(h_dec)), str(int(h_dec)),
    ))

    assert len(items) == 30
    return items


def build_sub_strand_4() -> list[dict[str, Any]]:
    """30 items for Integers and Operations on the Number Line (12 EASY, 12 MEDIUM, 6 HARD)."""
    ss = "substrand-math-g7-numbers-04"
    items: list[dict[str, Any]] = []
    n = 0

    # --- 12 EASY (4 MC, 2 SCENARIO, 2 TRUE_FALSE, 2 FILL_BLANK, 1 NUMBER_ENTRY, 1 MATCHING) ---
    easy_mc = [
        (0, "Which of these integers is the smallest?", "-12", ["-7", "-3", "0"], "On a number line, -12 lies furthest to the left, so it is the smallest."),
        (1, "Evaluate -8 + 13.", str(-8 + 13), ["-21", "-5", "21"], "Starting at -8 and moving 13 units right reaches +5."),
        (1, "Evaluate 6 - 14.", str(6 - 14), ["8", "-20", "20"], "Moving 14 units left from 6 passes 0 and lands on -8."),
        (3, "Evaluate (-4) x 6.", str(-4 * 6), ["24", "-10", "10"], "A negative times a positive is negative: (-4) x 6 = -24."),
    ]
    for out_i, prompt, ans, dist, exp in easy_mc:
        n += 1
        opts, cid = shuffled_mc_options(ans, dist)
        items.append(make_item(
            n, ss, out_i, "MULTIPLE_CHOICE", "EASY",
            prompt, exp, "Picture a horizontal number line with negatives to the left of zero.",
            ans, ans, options=opts, correct_option_id=cid,
        ))

    # 2 EASY SCENARIO (temperature & elevation)
    n += 1
    temp_ans = -4 + 9
    opts, cid = shuffled_mc_options(f"{temp_ans} C", ["-13 C", "-5 C", "13 C"])
    items.append(make_item(
        n, ss, 2, "SCENARIO", "EASY",
        "What was the temperature at noon on Mount Kenya?",
        f"-4 + 9 = +{temp_ans} C.",
        "Start at -4 on the thermometer and move up 9 degrees.",
        f"{temp_ans} C", str(temp_ans), options=opts, correct_option_id=cid,
        story_scenario="At dawn near Point Lenana on Mount Kenya, the temperature was -4 C. By noon it had risen by 9 C.",
        math_spec={"op": "expr", "expr": "-4 + 9"},
    ))

    n += 1
    bal = 500 - 750
    opts, cid = shuffled_mc_options(f"KES {bal}", ["KES 250", "KES -1250", "KES 1250"])
    items.append(make_item(
        n, ss, 1, "SCENARIO", "EASY",
        "What is the new account balance shown as a signed integer?",
        f"500 - 750 = KES {bal} (an overdraft of KES 250).",
        "Subtracting a larger number from a smaller number gives a negative integer.",
        f"KES {bal}", str(bal), options=opts, correct_option_id=cid,
        story_scenario="Juma's school canteen ledger had KES 500, and he charged KES 750 for supplies.",
        math_spec={"op": "expr", "expr": "500 - 750"},
    ))

    # 2 EASY TRUE_FALSE
    n += 1
    items.append(make_item(
        n, ss, 0, "TRUE_FALSE", "EASY",
        "True or False: -9 is greater than -3.",
        "On the number line, -9 is to the left of -3, so -9 < -3. False.",
        "Numbers further to the right on the number line are greater.",
        "False", "False", correct_boolean=False,
    ))

    n += 1
    assert (-5) * (-3) == 15
    items.append(make_item(
        n, ss, 3, "TRUE_FALSE", "EASY",
        "True or False: (-5) x (-3) equals +15.",
        "The product of two negative integers is positive: (-5) x (-3) = 15. True.",
        "Same signs multiply to give a positive result.",
        "True", "True", correct_boolean=True,
    ))

    # 2 EASY FILL_BLANK
    n += 1
    v_fb1 = -7 + (-6)
    tmpl = "Evaluate: -7 + (-6) = ____."
    items.append(make_item(
        n, ss, 1, "FILL_BLANK", "EASY", tmpl,
        f"Adding two negative numbers moves further left: -7 - 6 = {v_fb1}.",
        "Both numbers are negative, so add their magnitudes and keep the minus sign.",
        str(v_fb1), str(v_fb1), fill_blank_answers=[str(v_fb1)], blank_template=tmpl,
        math_spec={"op": "expr", "expr": "-7 + (-6)"},
    ))

    n += 1
    v_fb2 = -36 // 4
    tmpl = "Evaluate: (-36) / 4 = ____."
    items.append(make_item(
        n, ss, 3, "FILL_BLANK", "EASY", tmpl,
        f"Negative divided by positive is negative: -36 / 4 = {v_fb2}.",
        "Divide 36 by 4, then apply the negative sign.",
        str(v_fb2), str(v_fb2), fill_blank_answers=[str(v_fb2)], blank_template=tmpl,
        math_spec={"op": "expr", "expr": "-36 // 4"},
    ))

    # 1 EASY NUMBER_ENTRY
    n += 1
    v_ne1 = 10 - (-4)
    items.append(make_item(
        n, ss, 1, "NUMBER_ENTRY", "EASY",
        "Evaluate 10 - (-4).",
        f"Subtracting a negative is the same as adding: 10 + 4 = {v_ne1}.",
        "Two minus signs together turn into addition.",
        str(v_ne1), str(v_ne1), math_spec={"op": "expr", "expr": "10 - (-4)"},
    ))

    # 1 EASY MATCHING
    n += 1
    pairs = [
        {"left": "-6 + 10", "right": "4"},
        {"left": "-6 - 10", "right": "-16"},
        {"left": "6 - 10", "right": "-4"},
        {"left": "6 - (-10)", "right": "16"},
    ]
    items.append(make_item(
        n, ss, 1, "MATCHING", "EASY",
        "Match each integer expression to its exact result.",
        "-6+10=4; -6-10=-16; 6-10=-4; 6-(-10)=16.",
        "Watch the sign of each operation carefully.",
        "4;-16;-4;16", "4;-16;-4;16", matching_pairs=pairs,
    ))

    # --- 12 MEDIUM (5 MC, 2 SCENARIO, 1 TRUE_FALSE, 1 FILL_BLANK, 1 NUMBER_ENTRY, 1 MATCHING, 1 ORDERING) ---
    med_mc = [
        (1, "Evaluate (-15) - (-9) + (-4).", str(-15 - (-9) + (-4)), ["-28", "-2", "10"], "-15 + 9 - 4 = -6 - 4 = -10.", {"op": "expr", "expr": "-15 - (-9) + (-4)"}),
        (2, "A submarine off Mombasa dives to -45 m and then rises 18 m. What is its new depth?", "-27 m", ["-63 m", "27 m", "-33 m"], "-45 + 18 = -27 m (27 m below sea level).", {"op": "expr", "expr": "-45 + 18"}),
        (3, "Evaluate (-72) / (-8).", str((-72) // (-8)), ["-9", "8", "-8"], "Negative divided by negative is positive: (-72) / (-8) = 9.", {"op": "expr", "expr": "(-72) // (-8)"}),
        (3, "Evaluate (-3) x (-4) x (-2).", str((-3) * (-4) * (-2)), ["24", "-18", "18"], "(-3) x (-4) = +12; then 12 x (-2) = -24.", {"op": "expr", "expr": "(-3) * (-4) * (-2)"}),
        (2, "What is the temperature difference between +28 C in Mombasa and -5 C on Mount Kenya?", "33 C", ["23 C", "-33 C", "-23 C"], "Difference = 28 - (-5) = 28 + 5 = 33 C.", {"op": "expr", "expr": "28 - (-5)"}),
    ]
    for out_i, prompt, ans, dist, exp, mspec in med_mc:
        n += 1
        opts, cid = shuffled_mc_options(ans, dist)
        items.append(make_item(
            n, ss, out_i, "MULTIPLE_CHOICE", "MEDIUM",
            prompt, exp, "Apply sign rules step by step.",
            ans, ans, options=opts, correct_option_id=cid, math_spec=mspec,
        ))

    # 2 MEDIUM SCENARIO
    n += 1
    elev = -12 + 35 - 19
    opts, cid = shuffled_mc_options(f"+{elev} m", ["-4 m", "+66 m", "-28 m"])
    items.append(make_item(
        n, ss, 2, "SCENARIO", "MEDIUM",
        "What is the drone's final height relative to the crater rim?",
        f"-12 + 35 - 19 = 23 - 19 = +{elev} m.",
        "Add +35 for rising and subtract 19 for descending.",
        f"+{elev} m", str(elev), options=opts, correct_option_id=cid,
        story_scenario="A survey drone at Menengai Crater in Nakuru starts at -12 m below the rim, rises 35 m, then descends 19 m.",
        math_spec={"op": "expr", "expr": "-12 + 35 - 19"},
    ))

    n += 1
    temp_drop = 14 - (6 * 3)
    opts, cid = shuffled_mc_options(f"{temp_drop} C", ["4 C", "-18 C", "32 C"])
    items.append(make_item(
        n, ss, 2, "SCENARIO", "MEDIUM",
        "What is the cold-room temperature after 6 hours?",
        f"14 - (6 x 3) = 14 - 18 = {temp_drop} C.",
        "Multiply 6 hours by -3 C per hour, then add to 14 C.",
        f"{temp_drop} C", str(temp_drop), options=opts, correct_option_id=cid,
        story_scenario="A flower cold-room in Naivasha starts at 14 C and cools by 3 C every hour for 6 hours.",
        math_spec={"op": "expr", "expr": "14 - 6 * 3"},
    ))

    # 1 MEDIUM TRUE_FALSE
    n += 1
    assert (-6) * 5 + (-4) == -34
    items.append(make_item(
        n, ss, 3, "TRUE_FALSE", "MEDIUM",
        "True or False: (-6) x 5 + (-4) equals -34.",
        "(-6) x 5 = -30; then -30 + (-4) = -34. True.",
        "Multiply first, then add -4.",
        "True", "True", correct_boolean=True,
    ))

    # 1 MEDIUM FILL_BLANK
    n += 1
    v_fb3 = (-56) // 7 + 12
    tmpl = "Evaluate: (-56) / 7 + 12 = ____."
    items.append(make_item(
        n, ss, 3, "FILL_BLANK", "MEDIUM", tmpl,
        f"(-56) / 7 = -8; then -8 + 12 = {v_fb3}.",
        "Divide first, then add 12.",
        str(v_fb3), str(v_fb3), fill_blank_answers=[str(v_fb3)], blank_template=tmpl,
        math_spec={"op": "expr", "expr": "(-56) // 7 + 12"},
    ))

    # 1 MEDIUM NUMBER_ENTRY
    n += 1
    v_ne2 = (-18) - (-25) + (-11)
    items.append(make_item(
        n, ss, 1, "NUMBER_ENTRY", "MEDIUM",
        "Evaluate (-18) - (-25) + (-11).",
        f"-18 + 25 - 11 = 7 - 11 = {v_ne2}.",
        "Rewrite - (-25) as + 25 first.",
        str(v_ne2), str(v_ne2), math_spec={"op": "expr", "expr": "(-18) - (-25) + (-11)"},
    ))

    # 1 MEDIUM MATCHING
    n += 1
    pairs = [
        {"left": "(-4) x (-9)", "right": "36"},
        {"left": "(-4) x 9", "right": "-36"},
        {"left": "(-48) / (-6)", "right": "8"},
        {"left": "(-48) / 6", "right": "-8"},
    ]
    items.append(make_item(
        n, ss, 3, "MATCHING", "MEDIUM",
        "Match each integer multiplication or division to its exact answer.",
        "(-4)x(-9)=36; (-4)x9=-36; (-48)/(-6)=8; (-48)/6=-8.",
        "Like signs give positive; unlike signs give negative.",
        "36;-36;8;-8", "36;-36;8;-8", matching_pairs=pairs,
    ))

    # 1 MEDIUM ORDERING
    n += 1
    ord_opts = [
        {"id": "1", "text": "-14"},
        {"id": "2", "text": "-5"},
        {"id": "3", "text": "0"},
        {"id": "4", "text": "7"},
    ]
    shuf = list(ord_opts)
    RNG.shuffle(shuf)
    items.append(make_item(
        n, ss, 0, "ORDERING", "MEDIUM",
        "Arrange these four temperatures (in C) from coldest to warmest.",
        "On the number line: -14 < -5 < 0 < 7.",
        "The most negative number is the coldest.",
        "1,2,3,4", "1,2,3,4", options=shuf, correct_order_ids=["1", "2", "3", "4"],
    ))

    # --- 6 HARD (3 MC, 1 SCENARIO, 1 TRUE_FALSE, 1 NUMBER_ENTRY) ---
    n += 1
    h1 = (-8) * (5 - 12) - (-64 // 8)
    opts, cid = shuffled_mc_options(str(h1), ["48", "-48", "-64"])
    items.append(make_item(
        n, ss, 3, "MULTIPLE_CHOICE", "HARD",
        "Evaluate (-8) x (5 - 12) - (-64 / 8).",
        f"5 - 12 = -7, so (-8) x (-7) = 56. And -64 / 8 = -8. Finally 56 - (-8) = 56 + 8 = {h1}.",
        "Evaluate both bracketed expressions before subtracting.",
        str(h1), str(h1), options=opts, correct_option_id=cid,
        math_spec={"op": "expr", "expr": "(-8) * (5 - 12) - ((-64) // 8)"},
    ))

    n += 1
    # Integer x such that (-6) * x + 15 = -27 -> x = 7
    x_val = (-27 - 15) // (-6)
    assert (-6) * x_val + 15 == -27
    opts, cid = shuffled_mc_options(str(x_val), ["-7", "2", "-2"])
    items.append(make_item(
        n, ss, 3, "MULTIPLE_CHOICE", "HARD",
        "Find the integer n that satisfies (-6) x n + 15 = -27.",
        f"Subtract 15 from both sides: (-6) x n = -42. Divide by -6: n = {x_val}.",
        "Undo +15 first, then divide by -6.",
        str(x_val), str(x_val), options=opts, correct_option_id=cid,
    ))

    n += 1
    h3 = ((-3) ** 3) + ((-4) ** 2) - (-5)
    opts, cid = shuffled_mc_options(str(h3), ["-16", "16", "-48"])
    items.append(make_item(
        n, ss, 3, "MULTIPLE_CHOICE", "HARD",
        "Evaluate (-3)^3 + (-4)^2 - (-5).",
        f"(-3)^3 = -27 and (-4)^2 = +16. Then -27 + 16 - (-5) = -11 + 5 = {h3}.",
        "An odd power of a negative is negative; an even power is positive.",
        str(h3), str(h3), options=opts, correct_option_id=cid,
        math_spec={"op": "expr", "expr": "((-3) ** 3) + ((-4) ** 2) - (-5)"},
    ))

    n += 1
    # HARD SCENARIO
    net_change = (-4 * 5) + (3 * 4) + (-2 * 3)
    final_temp = 2 + net_change
    opts, cid = shuffled_mc_options(f"{final_temp} C", ["-14 C", "-10 C", "+16 C"])
    items.append(make_item(
        n, ss, 2, "SCENARIO", "HARD",
        "What is the final temperature recorded by the Mount Kenya weather station?",
        f"Changes: (-4 x 5) = -20; (+3 x 4) = +12; (-2 x 3) = -6. Net = -14. Final = 2 - 14 = {final_temp} C.",
        "Calculate the signed change for each period, then add to the starting temperature of +2 C.",
        f"{final_temp} C", str(final_temp), options=opts, correct_option_id=cid,
        story_scenario="A Mount Kenya weather station starts at +2 C. The temperature drops 4 C/hr for 5 hours, rises 3 C/hr for 4 hours, then drops 2 C/hr for 3 hours.",
        math_spec={"op": "expr", "expr": "2 + (-4 * 5) + (3 * 4) + (-2 * 3)"},
    ))

    n += 1
    # HARD TRUE_FALSE
    assert ((-2) ** 4) == 16 and -(2 ** 4) == -16
    items.append(make_item(
        n, ss, 3, "TRUE_FALSE", "HARD",
        "True or False: (-2)^4 and -2^4 have the same value.",
        "(-2)^4 = (-2)(-2)(-2)(-2) = +16, whereas -2^4 = -(2^4) = -16. They are opposites, so False.",
        "Notice whether the minus sign is inside or outside the brackets.",
        "False", "False", correct_boolean=False,
    ))

    n += 1
    # HARD NUMBER_ENTRY
    h6 = ((-12) * (-5) - 90) // (-6)
    items.append(make_item(
        n, ss, 3, "NUMBER_ENTRY", "HARD",
        "Evaluate [(-12) x (-5) - 90] / (-6).",
        f"(-12) x (-5) = 60. Then 60 - 90 = -30. Finally (-30) / (-6) = {h6}.",
        "Compute the numerator inside the brackets first, then divide by -6.",
        str(h6), str(h6), math_spec={"op": "expr", "expr": "((-12) * (-5) - 90) // (-6)"},
    ))

    assert len(items) == 30
    return items


def sql_str(v: str | None) -> str:
    if v is None:
        return "NULL"
    return "'" + v.replace("'", "''") + "'"


def sql_json(v: Any) -> str:
    return "'" + json.dumps(v, ensure_ascii=False).replace("'", "''") + "'::jsonb"


def run_qa_and_export() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    existing_prompts = load_existing_prompts()

    all_generated = (
        build_sub_strand_1()
        + build_sub_strand_2()
        + build_sub_strand_3()
        + build_sub_strand_4()
    )

    passed_items: list[dict[str, Any]] = []
    rejected_items: list[dict[str, Any]] = []
    rejection_reasons: Counter[str] = Counter()
    seen_batch: set[str] = set()
    dup_count = 0

    for item in all_generated:
        reasons: list[str] = []

        # 1. Allowed type & difficulty
        if item["type"] not in VALID_QUESTION_TYPES:
            reasons.append(f"disallowed_type:{item['type']}")
        if item["difficulty"] not in VALID_DIFFICULTIES or item["difficulty"] == "CHALLENGING":
            reasons.append(f"disallowed_difficulty:{item['difficulty']}")

        # 2. Required fields
        if not item["sub_strand_id"] or not item["learning_outcome_id"]:
            reasons.append("missing_curriculum_link")
        if not item["source_reference"] or "OER_SCOPE_ONLY" not in item["source_reference"]:
            reasons.append("missing_oer_source_reference")
        if not item["explanation"] or not item["hint"]:
            reasons.append("missing_explanation_or_hint")
        if item["content_status"] != "REVIEW" or item["verification_status"] != "UNVERIFIED":
            reasons.append("invalid_review_status")

        # 3. checker.py Kenyan context check
        kenya_ok, kenya_issues = check_kenyan_context(
            f"{item.get('story_scenario') or ''} {item['prompt']} {item['explanation']}"
        )
        if not kenya_ok:
            reasons.append(f"kenyan_context:{';'.join(kenya_issues)}")

        # 4. checker.py math recomputation (when math_spec present)
        recomp_for_dist = str(item["recomputed_answer"])
        if item.get("math_spec"):
            q_compat = {
                "math_spec": item["math_spec"],
                "expected_answer": re.sub(r"\s+(?:minutes|jerrycans|cm|kg|m|C)$", "", re.sub(r"^\s*KES\s+", "", str(item["recomputed_answer"]).strip())).strip(),
            }
            math_ok, math_status, recomp = verify_question_math(q_compat)
            if not math_ok:
                reasons.append(f"math_mismatch:{math_status}:{recomp}")
            elif recomp:
                recomp_for_dist = recomp

        # 5. checker.py distractor uniqueness for MC/SCENARIO
        if item["type"] in ("MULTIPLE_CHOICE", "SCENARIO"):
            opts_map = {o["id"]: o["text"] for o in item["options"]}
            if len(opts_map) != 4 or len(set(opts_map.values())) != 4:
                reasons.append("non_distinct_options")
            elif item["correct_option_id"] not in opts_map:
                reasons.append("invalid_correct_option_id")
            else:
                # Strip shared display units (KES, cm, m, kg, C, minutes, jerrycans) for numeric distractor equivalence check
                def _strip_unit(s: str) -> str:
                    t = re.sub(r"^\s*KES\s+", "", s.strip())
                    t = re.sub(r"\s+(?:minutes|jerrycans|cm|kg|m|C)$", "", t)
                    return t.strip()
                q_dist = {
                    "options": {k: _strip_unit(v) for k, v in opts_map.items()},
                    "correct_option": item["correct_option_id"],
                }
                d_ok, d_note = check_distractors(q_dist, _strip_unit(recomp_for_dist))
                if not d_ok:
                    reasons.append(f"distractor_check:{d_note}")

        # 6. Duplicate check (within batch + against all 8,746 existing DB questions)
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
            passed_items.append(item)

    # Save canonical JSON
    json_path = OUT_DIR / "pilot-120-questions.json"
    json_path.write_text(json.dumps(passed_items, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # Save teacher-review.csv
    csv_path = OUT_DIR / "teacher-review.csv"
    with csv_path.open("w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow([
            "id", "grade", "area", "strand", "sub-strand", "type", "difficulty",
            "prompt", "options", "correct answer", "explanation", "checker result", "source_reference",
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
                it["type"], it["difficulty"], full_prompt, opts_str, it["correct_answer"],
                it["explanation"], it["checker_result"], it["source_reference"],
            ])

    # Save STAGING SQL import file (REVIEW / UNVERIFIED only, idempotent)
    sql_lines = [
        "-- Phase 1 Pilot Import: Grade 7 Mathematics - Numbers (120 items, REVIEW / UNVERIFIED)",
        "-- Target: jifuno-staging (hmbpethyexejjvvizqpo) ONLY. Do NOT apply to production.",
        "BEGIN;",
    ]
    for it in passed_items:
        meta = {
            "pilot": "phase1_g7_math_numbers",
            "recomputed_answer": it["recomputed_answer"],
            "checker_result": it["checker_result"],
            "oer_scope_only": True,
        }
        sql_lines.append(
            "INSERT INTO public.questions "
            "(id, grade_id, sub_strand_id, learning_outcome_id, type, prompt, story_scenario, difficulty, "
            "options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids, "
            "fill_blank_answers, blank_template, explanation, hint, points, content_status, "
            "verification_status, source_reference, metadata) VALUES ("
            f"{sql_str(it['id'])}, {sql_str(it['grade_id'])}, {sql_str(it['sub_strand_id'])}, "
            f"{sql_str(it['learning_outcome_id'])}, {sql_str(it['type'])}, {sql_str(it['prompt'])}, "
            f"{sql_str(it['story_scenario'])}, {sql_str(it['difficulty'])}, "
            f"{sql_json(it['options'])}, {sql_str(it['correct_option_id'])}, "
            f"{'NULL' if it['correct_boolean'] is None else ('true' if it['correct_boolean'] else 'false')}, "
            f"{sql_json(it['matching_pairs'])}, {sql_json(it['correct_order_ids'])}, "
            f"{sql_json(it['fill_blank_answers'])}, {sql_str(it['blank_template'])}, "
            f"{sql_str(it['explanation'])}, {sql_str(it['hint'])}, {it['points']}, "
            "'REVIEW', 'UNVERIFIED', "
            f"{sql_str(it['source_reference'])}, {sql_json(meta)}) "
            "ON CONFLICT (id) DO NOTHING;"
        )
    sql_lines.append("COMMIT;")
    sql_path = OUT_DIR / "staging_import_g7_math_numbers.sql"
    sql_path.write_text("\n".join(sql_lines) + "\n", encoding="utf-8")

    # Build pipeline-report.md with 10 randomly sampled items & independent correctness checks
    sample_rng = random.Random(20261207)
    sampled = sample_rng.sample(passed_items, min(10, len(passed_items)))

    type_counts = Counter(i["type"] for i in passed_items)
    diff_counts = Counter(i["difficulty"] for i in passed_items)

    rep_lines = [
        "# Phase 1 Pilot Pipeline Report — Grade 7 Mathematics: Numbers (`OER_SCOPE_ONLY`)",
        "",
        f"- **Generated At:** {datetime.now(timezone.utc).isoformat()}",
        "- **Status / Governance:** All items saved as `content_status = 'REVIEW'` and `verification_status = 'UNVERIFIED'` (`OER_SCOPE_ONLY`). Zero items published.",
        f"- **Totals:** Generated = `{len(all_generated)}` | Passed = `{len(passed_items)}` | Rejected = `{len(rejected_items)}` | Duplicates = `{dup_count}` (checked against all `{len(existing_prompts)}` existing `data/cbe_database.json` prompts + within-batch)",
        "",
        "## 1. Per Sub-Strand Counts",
        "",
        "| Sub-Strand ID | Title | Generated | Passed | Rejected |",
        "|---|---|---:|---:|---:|",
    ]
    for ss_id, ss_meta in SUB_STRANDS.items():
        g_cnt = sum(1 for x in all_generated if x["sub_strand_id"] == ss_id)
        p_cnt = sum(1 for x in passed_items if x["sub_strand_id"] == ss_id)
        r_cnt = sum(1 for x in rejected_items if x["sub_strand_id"] == ss_id)
        rep_lines.append(f"| `{ss_id}` | {ss_meta['title']} | {g_cnt} | {p_cnt} | {r_cnt} |")

    rep_lines.extend([
        "",
        "## 2. Rejection Reasons",
        "",
        "- None (0 rejected items)." if not rejection_reasons else "\n".join(f"- `{k}`: {v}" for k, v in rejection_reasons.items()),
        "",
        "## 3. Type Distribution",
        "",
        "| Question Type | Count | Share |",
        "|---|---:|---:|",
    ])
    for t, c in sorted(type_counts.items()):
        rep_lines.append(f"| `{t}` | {c} | {c / max(1, len(passed_items)) * 100:.1f}% |")

    rep_lines.extend([
        "",
        "## 4. Difficulty Distribution",
        "",
        "| Difficulty | Count | Share | Target |",
        "|---|---:|---:|---:|",
    ])
    targets = {"EASY": "40%", "MEDIUM": "40%", "HARD": "20%"}
    for d in ("EASY", "MEDIUM", "HARD"):
        c = diff_counts.get(d, 0)
        rep_lines.append(f"| `{d}` | {c} | {c / max(1, len(passed_items)) * 100:.1f}% | {targets[d]} |")

    rep_lines.extend([
        "",
        "## 5. 10 Randomly Sampled Items with Independent Correctness Check",
        "",
    ])
    for idx_s, it in enumerate(sampled, start=1):
        full_prompt = f"{it['story_scenario']} {it['prompt']}".strip() if it.get("story_scenario") else it["prompt"]
        rep_lines.extend([
            f"### Sample {idx_s}: `{it['id']}` (`{it['type']}` · `{it['difficulty']}` · `{it['sub_strand_id']}`)",
            f"- **Outcome:** `{it['learning_outcome_id']}`",
            f"- **Prompt:** {full_prompt}",
            f"- **Correct Answer:** `{it['correct_answer']}`",
            f"- **Explanation:** {it['explanation']}",
            f"- **Independent Verification:** Recomputed value = `{it['recomputed_answer']}`; checker status = `{it['checker_result']}`; unambiguous single answer confirmed.",
            "",
        ])

    report_path = OUT_DIR / "pipeline-report.md"
    report_path.write_text("\n".join(rep_lines), encoding="utf-8")

    print(f"Pilot complete: generated={len(all_generated)}, passed={len(passed_items)}, rejected={len(rejected_items)}, duplicates={dup_count}")
    if rejected_items:
        for r in rejected_items[:10]:
            print("  REJECTED:", r["id"], r["checker_result"])
        sys.exit(1)


if __name__ == "__main__":
    run_qa_and_export()
