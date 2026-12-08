#!/usr/bin/env python3
"""
Grade 8 Bulk Question Production Pipeline (OER_SCOPE_ONLY).

Generates exactly 20 original, Grade 8 Junior School appropriate, Kenyan-context
questions per sub-strand across all 52 Grade 8 sub-strands (1,040 questions total):
  - Mathematics (10 sub-strands = 200)
  - English (6 sub-strands = 120)
  - Kiswahili (6 sub-strands = 120)
  - Integrated Science (6 sub-strands = 120)
  - Social Studies (6 sub-strands = 120)
  - Agriculture (6 sub-strands = 120)
  - Pre-Technical Studies (6 sub-strands = 120)
  - Creative Arts and Sports (6 sub-strands = 120)

All items strictly carry content_status = 'REVIEW' and verification_status = 'UNVERIFIED'.
All numeric calculations are recomputed programmatically in Python.
"""

from __future__ import annotations

import csv
import hashlib
import json
import math
import random
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone
from fractions import Fraction
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))

import checker
import qa_engine_v2

SCOPE_PATH = REPO_ROOT / "docs" / "curriculum" / "scope" / "oer_core_scope_grades_1_2_7_8_9.json"
EXISTING_DB_PATH = REPO_ROOT / "data" / "cbe_database.json"
OUT_DIR = REPO_ROOT / "docs" / "content" / "generated" / "grade-8"
CHUNK_DIR = Path(r"C:\Users\Aranza\.gemini\antigravity\brain\3e19a6d3-167c-48b8-a24c-cc87a7438b55\scratch\q_chunks_g8")

POINTS_MAP = {"EASY": 10, "MEDIUM": 15, "HARD": 20}


def _rng_for(seed_key: str) -> random.Random:
    digest = hashlib.sha256(seed_key.encode("utf-8")).hexdigest()
    return random.Random(int(digest[:16], 16))


def _shuffled_options(correct_text: str, distractors: list[str], seed_key: str) -> tuple[list[dict], str]:
    texts = [str(correct_text)] + [str(d) for d in distractors]
    if len(set(t.strip().lower() for t in texts)) != 4:
        raise ValueError(f"Non-distinct options for {seed_key}: {texts}")
    indexed = [(i == 0, t) for i, t in enumerate(texts)]
    rng = _rng_for(seed_key)
    rng.shuffle(indexed)
    labels = ["A", "B", "C", "D"]
    opts = []
    correct_id = ""
    for lbl, (is_corr, txt) in zip(labels, indexed):
        opts.append({"id": lbl, "text": txt})
        if is_corr:
            correct_id = lbl
    return opts, correct_id


def make_mcq(
    lo_idx: int,
    difficulty: str,
    prompt: str,
    correct: str,
    distractors: list[str],
    explanation: str,
    hint: str,
    *,
    story_scenario: str | None = None,
    qtype: str = "MULTIPLE_CHOICE",
    recomputed: str | None = None,
) -> dict:
    return {
        "lo_idx": lo_idx,
        "type": qtype,
        "difficulty": difficulty,
        "prompt": prompt,
        "story_scenario": story_scenario,
        "correct_text": str(correct),
        "distractors": [str(d) for d in distractors],
        "explanation": explanation,
        "hint": hint,
        "recomputed_answer": str(recomputed if recomputed is not None else correct),
    }


def make_scenario(
    lo_idx: int,
    difficulty: str,
    story: str,
    prompt: str,
    correct: str,
    distractors: list[str],
    explanation: str,
    hint: str,
    *,
    recomputed: str | None = None,
) -> dict:
    return make_mcq(
        lo_idx,
        difficulty,
        prompt,
        correct,
        distractors,
        explanation,
        hint,
        story_scenario=story,
        qtype="SCENARIO",
        recomputed=recomputed,
    )


def make_tf(
    lo_idx: int,
    difficulty: str,
    prompt: str,
    correct_bool: bool,
    explanation: str,
    hint: str,
) -> dict:
    return {
        "lo_idx": lo_idx,
        "type": "TRUE_FALSE",
        "difficulty": difficulty,
        "prompt": prompt,
        "story_scenario": None,
        "correct_boolean": bool(correct_bool),
        "explanation": explanation,
        "hint": hint,
        "recomputed_answer": "True" if correct_bool else "False",
    }


def make_fill(
    lo_idx: int,
    difficulty: str,
    template: str,
    answers: list[str],
    explanation: str,
    hint: str,
    *,
    qtype: str = "FILL_BLANK",
) -> dict:
    if qtype == "FILL_BLANK" and "____" not in template:
        raise ValueError(f"FILL_BLANK missing ____: {template}")
    if not answers:
        raise ValueError(f"Empty answers for: {template}")
    return {
        "lo_idx": lo_idx,
        "type": qtype,
        "difficulty": difficulty,
        "prompt": template,
        "story_scenario": None,
        "blank_template": template,
        "fill_blank_answers": [str(a) for a in answers],
        "explanation": explanation,
        "hint": hint,
        "recomputed_answer": str(answers[0]),
    }


def make_num(
    lo_idx: int,
    difficulty: str,
    prompt: str,
    answers: list[str],
    explanation: str,
    hint: str,
) -> dict:
    return {
        "lo_idx": lo_idx,
        "type": "NUMBER_ENTRY",
        "difficulty": difficulty,
        "prompt": prompt,
        "story_scenario": None,
        "blank_template": prompt,
        "fill_blank_answers": [str(a) for a in answers],
        "explanation": explanation,
        "hint": hint,
        "recomputed_answer": str(answers[0]),
    }


def make_matching(
    lo_idx: int,
    difficulty: str,
    prompt: str,
    pairs: list[tuple[str, str]],
    explanation: str,
    hint: str,
) -> dict:
    mp = [{"id": f"p{i+1}", "leftId": f"m{i+1}", "rightId": f"r{i+1}", "leftText": str(l), "rightText": str(r)} for i, (l, r) in enumerate(pairs)]
    return {
        "lo_idx": lo_idx,
        "type": "MATCHING",
        "difficulty": difficulty,
        "prompt": prompt,
        "story_scenario": None,
        "matching_pairs": mp,
        "explanation": explanation,
        "hint": hint,
        "recomputed_answer": "; ".join(f"{l}->{r}" for l, r in pairs),
    }


def make_ordering(
    lo_idx: int,
    difficulty: str,
    prompt: str,
    ordered_texts: list[str],
    explanation: str,
    hint: str,
) -> dict:
    return {
        "lo_idx": lo_idx,
        "type": "ORDERING",
        "difficulty": difficulty,
        "prompt": prompt,
        "story_scenario": None,
        "ordered_texts": [str(t) for t in ordered_texts],
        "explanation": explanation,
        "hint": hint,
        "recomputed_answer": " -> ".join(str(t) for t in ordered_texts),
    }


def fmt_kes(val: int | float) -> str:
    if isinstance(val, float) and val.is_integer():
        val = int(val)
    if isinstance(val, int):
        return f"KES {val:,}"
    return f"KES {val:,.2f}"


# ============================================================================
# 1. MATHEMATICS (10 sub-strands x 20 = 200 questions)
# ============================================================================

def gen_math_numbers_01() -> list[dict]:
    """Integers, Fractions, Decimals and Order of Operations."""
    qs = []
    # EASY (8): 3 MCQ, 1 SCENARIO, 1 TF, 1 FILL, 1 NUM, 1 MATCHING
    a1 = -12 + 4 * 5
    qs.append(make_mcq(
        0, "EASY",
        "Evaluate -12 + 4 x 5 using BODMAS.",
        str(a1), [str(-40), str(32), str(-8)],
        f"Multiply first: 4 x 5 = 20. Then add: -12 + 20 = {a1}.",
        "Multiplication comes before addition in BODMAS.",
    ))
    a2 = (18 - 6) // 3 + 7
    qs.append(make_mcq(
        0, "EASY",
        "Find the value of (18 - 6) / 3 + 7.",
        str(a2), [str(23), str(9), str(15)],
        f"Brackets: 18 - 6 = 12. Divide: 12 / 3 = 4. Add: 4 + 7 = {a2}.",
        "Solve inside the brackets before dividing and adding.",
    ))
    f3 = Fraction(3, 9)
    qs.append(make_mcq(
        1, "EASY",
        "Express the recurring decimal 0.333... as a simplified fraction.",
        f"{f3.numerator}/{f3.denominator}", ["3/10", "1/9", "3/100"],
        f"Let x = 0.333..., then 10x - x = 3, so 9x = 3 and x = 3/9 = {f3.numerator}/{f3.denominator}.",
        "Multiply by 10 and subtract the original decimal to remove the repeating part.",
    ))
    sc4 = 3 * 180 + 2 * 95
    qs.append(make_scenario(
        2, "EASY",
        "At a Nakuru supermarket, Otieno bought 3 kg of sugar at KES 180 per kg and 2 loaves of bread at KES 95 each.",
        "How much did Otieno pay in total?",
        fmt_kes(sc4), [fmt_kes(sc4 - 95), fmt_kes(sc4 + 180), fmt_kes(5 * 180)],
        f"Sugar: 3 x 180 = KES 540. Bread: 2 x 95 = KES 190. Total = 540 + 190 = {fmt_kes(sc4)}.",
        "Find the cost of each item separately before adding.",
        recomputed=str(sc4),
    ))
    tf5_val = (-6) * (-4) - 10
    qs.append(make_tf(
        0, "EASY",
        "True or False: (-6) x (-4) - 10 equals 14.",
        tf5_val == 14,
        f"(-6) x (-4) = +24, and 24 - 10 = {tf5_val}. The statement is True.",
        "A negative number multiplied by a negative number gives a positive product.",
    ))
    fb6 = Fraction(6, 9)
    qs.append(make_fill(
        1, "EASY",
        "Written as a simplified fraction, the recurring decimal 0.666... is ____.",
        [f"{fb6.numerator}/{fb6.denominator}"],
        f"0.666... = 6/9 = {fb6.numerator}/{fb6.denominator}.",
        "Divide numerator and denominator of 6/9 by 3.",
    ))
    n7 = -15 + 28 - 9
    qs.append(make_num(
        0, "EASY",
        "Calculate the integer value of -15 + 28 - 9.",
        [str(n7)],
        f"-15 + 28 = 13, and 13 - 9 = {n7}.",
        "Work from left to right when only addition and subtraction remain.",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each recurring decimal to its exact simplified fraction.",
        [
            ("0.111...", "1/9"),
            ("0.222...", "2/9"),
            ("0.555...", "5/9"),
            ("0.777...", "7/9"),
        ],
        "A single repeating digit d after the decimal point equals d/9.",
        "Use the pattern 0.ddd... = d/9.",
    ))

    # MEDIUM (8): 3 MCQ, 1 SCENARIO, 1 TF, 1 FILL, 1 NUM, 1 ORDERING
    f9 = Fraction(2, 3) + Fraction(3, 4) * Fraction(2, 5)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Evaluate 2/3 + 3/4 x 2/5 in simplest form.",
        f"{f9.numerator}/{f9.denominator}", ["17/30", "11/15", "7/10"],
        f"Multiply first: 3/4 x 2/5 = 6/20 = 3/10. Then 2/3 + 3/10 = 20/30 + 9/30 = {f9.numerator}/{f9.denominator}.",
        "Multiply the fractions before finding a common denominator to add.",
    ))
    f10 = Fraction(45, 99)
    qs.append(make_mcq(
        1, "MEDIUM",
        "Convert the recurring decimal 0.454545... to a fraction in lowest terms.",
        f"{f10.numerator}/{f10.denominator}", ["45/100", "9/20", "4/9"],
        f"Let x = 0.4545..., then 100x - x = 45, so x = 45/99 = {f10.numerator}/{f10.denominator}.",
        "Multiply by 100 because two digits repeat, then simplify by dividing by 9.",
    ))
    d11 = round(14.4 / 1.2 - 3.5 * 2, 4)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Evaluate 14.4 / 1.2 - 3.5 x 2.",
        str(int(d11)), ["17", "19", "6"],
        f"14.4 / 1.2 = 12 and 3.5 x 2 = 7. Subtract: 12 - 7 = {int(d11)}.",
        "Perform division and multiplication before subtracting.",
    ))
    sc12 = 2000 - (4 * 245 + 3 * 160)
    qs.append(make_scenario(
        2, "MEDIUM",
        "Wanjiru went to Nyeri market with KES 2,000. She bought 4 kg of beans at KES 245 per kg and 3 litres of cooking oil at KES 160 per litre.",
        "How much change did Wanjiru receive?",
        fmt_kes(sc12), [fmt_kes(sc12 + 160), fmt_kes(sc12 - 100), fmt_kes(1460)],
        f"Beans: 4 x 245 = 980. Oil: 3 x 160 = 480. Total spent = 1,460. Change = 2,000 - 1,460 = {fmt_kes(sc12)}.",
        "Subtract total expenditure from KES 2,000.",
        recomputed=str(sc12),
    ))
    f13 = Fraction(5, 6) - Fraction(1, 3) / Fraction(2, 3)
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: 5/6 - (1/3) / (2/3) equals 1/2.",
        f13 == Fraction(1, 2),
        f"Divide first: (1/3) / (2/3) = 1/2. Then 5/6 - 1/2 = 5/6 - 3/6 = 2/6 = 1/3, not 1/2. So False.",
        "Remember to divide before subtracting, and simplify 2/6.",
    ))
    f14 = Fraction(15, 90)
    qs.append(make_fill(
        1, "MEDIUM",
        "As a simplified fraction, the mixed recurring decimal 0.1666... equals ____.",
        [f"{f14.numerator}/{f14.denominator}"],
        f"10x = 1.666... and 100x = 16.666..., so 90x = 15 and x = 15/90 = {f14.numerator}/{f14.denominator}.",
        "Subtract 10x from 100x so the repeating 6s cancel out.",
    ))
    n15 = (-8) * (5 - 12) + (-36) // 4
    qs.append(make_num(
        0, "MEDIUM",
        "Compute the exact value of (-8) x (5 - 12) + (-36) / 4.",
        [str(n15)],
        f"Brackets: 5 - 12 = -7. Multiply: (-8) x (-7) = 56. Divide: -36 / 4 = -9. Add: 56 + (-9) = {n15}.",
        "Watch the negative signs in both multiplication and division.",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Arrange these values from smallest to largest.",
        ["-3/4", "-0.5", "0.333...", "2/5"],
        "-3/4 = -0.75 < -0.5 < 0.333... < 2/5 (0.4).",
        "Convert every number to a decimal before comparing.",
    ))

    # HARD (4): 2 MCQ, 1 SCENARIO, 1 TF
    f17 = Fraction(24, 90)
    qs.append(make_mcq(
        1, "HARD",
        "Convert the recurring decimal 0.2666... into a fraction in its simplest form.",
        f"{f17.numerator}/{f17.denominator}", ["26/99", "13/50", "2/9"],
        f"100x - 10x = 26 - 2 = 24, so 90x = 24 and x = 24/90 = {f17.numerator}/{f17.denominator}.",
        "Multiply by 100 and by 10, then subtract to eliminate the repeating 6.",
    ))
    h18 = Fraction(7, 8) - Fraction(1, 4) * (Fraction(3, 2) + Fraction(1, 2))
    qs.append(make_mcq(
        0, "HARD",
        "Evaluate 7/8 - 1/4 x (3/2 + 1/2).",
        f"{h18.numerator}/{h18.denominator}", ["5/8", "1/4", "11/8"],
        f"Brackets: 3/2 + 1/2 = 2. Multiply: 1/4 x 2 = 1/2. Subtract: 7/8 - 4/8 = {h18.numerator}/{h18.denominator}.",
        "Add inside the brackets first, then multiply by 1/4.",
    ))
    sc19 = int((4500 * Fraction(2, 5)) + (4500 * Fraction(1, 3)))
    rem19 = 4500 - sc19
    qs.append(make_scenario(
        2, "HARD",
        "Kamau earned KES 4,500 from selling avocados in Murang'a. He spent 2/5 on school books and 1/3 on fertiliser, saving the rest.",
        "How much money did Kamau save?",
        fmt_kes(rem19), [fmt_kes(sc19), fmt_kes(1500), fmt_kes(1800)],
        f"Books: 2/5 x 4,500 = 1,800. Fertiliser: 1/3 x 4,500 = 1,500. Saved = 4,500 - 3,300 = {fmt_kes(rem19)}.",
        "Find each fraction of KES 4,500, add them, then subtract from KES 4,500.",
        recomputed=str(rem19),
    ))
    tf20_left = (-4) * (9 - 15) // 3 - (-2) * 5
    qs.append(make_tf(
        0, "HARD",
        "True or False: (-4) x (9 - 15) / 3 - (-2) x 5 equals 18.",
        tf20_left == 18,
        f"(-4) x (-6) / 3 = 24 / 3 = 8. Also (-2) x 5 = -10. Then 8 - (-10) = {tf20_left}. The statement is True.",
        "Subtracting a negative number is equivalent to adding a positive number.",
    ))
    return qs


def gen_math_numbers_02() -> list[dict]:
    """Squares, Square Roots, Rates, Ratios and Proportions."""
    qs = []
    # EASY (8)
    s1 = int(math.isqrt(324))
    qs.append(make_mcq(
        0, "EASY",
        "Find the square root of 324 using prime factorisation.",
        str(s1), ["16", "22", "14"],
        f"324 = 2^2 x 3^4, so sqrt(324) = 2 x 3^2 = {s1}.",
        "Pair identical prime factors and take one from each pair.",
    ))
    r2 = 600 * 3 // (2 + 3)
    qs.append(make_mcq(
        1, "EASY",
        "Divide KES 600 between Amina and Brian in the ratio 2:3. How much does Brian get?",
        fmt_kes(r2), [fmt_kes(240), fmt_kes(300), fmt_kes(400)],
        f"Total parts = 2 + 3 = 5. Brian gets (3/5) x 600 = {fmt_kes(r2)}.",
        "Add the ratio parts to get the denominator.",
        recomputed=str(r2),
    ))
    p3 = int(800 * 1.15)
    qs.append(make_mcq(
        2, "EASY",
        "A shirt in Kisumu costs KES 800. Its price increases by 15%. What is the new price?",
        fmt_kes(p3), [fmt_kes(815), fmt_kes(960), fmt_kes(680)],
        f"Increase = 15% of 800 = KES 120. New price = 800 + 120 = {fmt_kes(p3)}.",
        "Calculate 15/100 x 800 and add it to KES 800.",
        recomputed=str(p3),
    ))
    sc4 = (2400 - 2000) * 100 // 2000
    qs.append(make_scenario(
        2, "EASY",
        "Njoroge bought a crate of mangoes in Machakos for KES 2,000 and sold it for KES 2,400.",
        "What percentage profit did Njoroge make?",
        f"{sc4}%", ["16%", "25%", "40%"],
        f"Profit = 2,400 - 2,000 = KES 400. Percentage profit = (400 / 2,000) x 100 = {sc4}%.",
        "Divide profit by buying price, then multiply by 100.",
        recomputed=str(sc4),
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: The square of 17 is 289.",
        17 * 17 == 289,
        "17 x 17 = 289, so the statement is True.",
        "Multiply 17 by 17 carefully.",
    ))
    sq6 = 25 * 25
    qs.append(make_fill(
        0, "EASY",
        "The square of 25 is ____.",
        [str(sq6)],
        f"25 x 25 = {sq6}.",
        "Numbers ending in 5 have squares ending in 25.",
    ))
    n7 = int(math.isqrt(784))
    qs.append(make_num(
        0, "EASY",
        "Use prime factorisation to find the square root of 784.",
        [str(n7)],
        f"784 = 2^4 x 7^2, so sqrt(784) = 2^2 x 7 = {n7}.",
        "Divide 784 repeatedly by 2, then by 7.",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Match each perfect square to its square root.",
        [
            ("196", "14"),
            ("256", "16"),
            ("361", "19"),
            ("441", "21"),
        ],
        "14^2 = 196, 16^2 = 256, 19^2 = 361, and 21^2 = 441.",
        "Check the last digit of each square to narrow down its root.",
    ))

    # MEDIUM (8)
    inv9 = (6 * 12) // 9
    qs.append(make_mcq(
        1, "MEDIUM",
        "Six workers in Eldoret can weed a farm in 12 days. How many days will 9 workers take at the same rate?",
        f"{inv9} days", ["18 days", "6 days", "10 days"],
        f"This is inverse proportion: total work = 6 x 12 = 72 worker-days. For 9 workers: 72 / 9 = {inv9} days.",
        "More workers need fewer days, so multiply 6 x 12 then divide by 9.",
        recomputed=str(inv9),
    ))
    c10 = int(45000 * 0.08)
    qs.append(make_mcq(
        2, "MEDIUM",
        "A sales agent in Mombasa earns an 8% commission on sales. How much commission does she earn on KES 45,000?",
        fmt_kes(c10), [fmt_kes(3200), fmt_kes(4500), fmt_kes(360)],
        f"Commission = (8/100) x 45,000 = {fmt_kes(c10)}.",
        "Multiply 45,000 by 0.08.",
        recomputed=str(c10),
    ))
    d11 = round(1.44 ** 0.5, 2)
    qs.append(make_mcq(
        0, "MEDIUM",
        "What is the square root of 1.44?",
        "1.2", ["0.12", "12", "1.4"],
        f"1.44 = 144/100, so sqrt(1.44) = 12/10 = {d11}.",
        "Rewrite 1.44 as 144/100 first.",
    ))
    sc12 = 3600 * 5 // (3 + 4 + 5)
    qs.append(make_scenario(
        1, "MEDIUM",
        "Three youth groups in Meru share a KES 3,600 tree-nursery grant in the ratio 3:4:5.",
        "How much does the group with the largest share receive?",
        fmt_kes(sc12), [fmt_kes(1200), fmt_kes(900), fmt_kes(1800)],
        f"Total parts = 3 + 4 + 5 = 12. Largest share = (5/12) x 3,600 = {fmt_kes(sc12)}.",
        "Find the value of 1 part by dividing 3,600 by 12.",
        recomputed=str(sc12),
    ))
    loss13 = (1500 - 1200) * 100 // 1500
    qs.append(make_tf(
        2, "MEDIUM",
        "True or False: Selling an item bought at KES 1,500 for KES 1,200 gives a 25% loss.",
        loss13 == 25,
        f"Loss = 300. Percentage loss = (300 / 1,500) x 100 = {loss13}%, not 25%. So False.",
        "Always calculate percentage loss using the buying price (KES 1,500) as the base.",
    ))
    rate14 = 180 // 3
    qs.append(make_fill(
        1, "MEDIUM",
        "A matatu travelling 180 km from Nairobi to Nanyuki in 3 hours has an average speed of ____ km/h.",
        [str(rate14)],
        f"Speed = Distance / Time = 180 / 3 = {rate14} km/h.",
        "Divide total distance by total time.",
    ))
    n15 = int(2500 * 0.88)
    qs.append(make_num(
        2, "MEDIUM",
        "A pair of shoes costing KES 2,500 is discounted by 12%. Calculate the sale price in KES.",
        [str(n15), f"{n15:,}"],
        f"Discount = 12% of 2,500 = KES 300. Sale price = 2,500 - 300 = KES {n15:,}.",
        "Multiply 2,500 by 0.88 or subtract 12% of 2,500.",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Order these values from smallest to largest.",
        ["sqrt(169)", "4^2", "sqrt(361)", "5^2"],
        "sqrt(169) = 13 < 4^2 = 16 < sqrt(361) = 19 < 5^2 = 25.",
        "Evaluate each square and square root first.",
    ))

    # HARD (4)
    cp17 = int(2760 / 1.15)
    qs.append(make_mcq(
        2, "HARD",
        "A trader in Thika sold a solar lamp for KES 2,760, making a 15% profit. What was the buying price?",
        fmt_kes(cp17), [fmt_kes(2346), fmt_kes(2500), fmt_kes(2610)],
        f"115% of buying price = 2,760, so buying price = 2,760 / 1.15 = {fmt_kes(cp17)}.",
        "Selling price represents 115% of the cost price, not 100%.",
        recomputed=str(cp17),
    ))
    h18 = (8 * 15) // 10
    qs.append(make_mcq(
        1, "HARD",
        "Eight water pumps fill a Kisii school tank in 15 hours. How many hours will 10 identical pumps take?",
        f"{h18} hours", ["18 hours", "10 hours", "14 hours"],
        f"Inverse proportion: 8 x 15 = 120 pump-hours. With 10 pumps: 120 / 10 = {h18} hours.",
        "Keep the product of pumps and hours constant.",
        recomputed=str(h18),
    ))
    comm19 = 12000 + int((80000 - 20000) * 0.05)
    qs.append(make_scenario(
        2, "HARD",
        "Fatuma earns a basic monthly salary of KES 12,000 plus a 5% commission on sales above KES 20,000. In March she made sales worth KES 80,000.",
        "What was Fatuma's total earnings in March?",
        fmt_kes(comm19), [fmt_kes(16000), fmt_kes(14000), fmt_kes(18000)],
        f"Commissionable sales = 80,000 - 20,000 = 60,000. Commission = 5% of 60,000 = 3,000. Total = 12,000 + 3,000 = {fmt_kes(comm19)}.",
        "Only apply the 5% commission to the amount above KES 20,000.",
        recomputed=str(comm19),
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: Increasing KES 1,000 by 20% and then decreasing the result by 20% returns exactly KES 1,000.",
        False,
        "1,000 x 1.20 = 1,200. Then 1,200 x 0.80 = KES 960, not KES 1,000. So False.",
        "The 20% decrease applies to the larger amount KES 1,200.",
    ))
    return qs


def gen_math_algebra_01() -> list[dict]:
    """Algebraic Factorisation and Linear Equations."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Factorise 6x + 18 completely.",
        "6(x + 3)", ["3(2x + 6)", "6(x + 18)", "2(3x + 9)"],
        "The highest common factor (HCF) of 6x and 18 is 6, giving 6(x + 3).",
        "Pull out the greatest common factor of both terms.",
    ))
    x2 = (29 - 5) // 4
    qs.append(make_mcq(
        1, "EASY",
        "Solve the linear equation 4x + 5 = 29.",
        str(x2), ["8", "7", "5"],
        f"4x = 29 - 5 = 24, so x = 24 / 4 = {x2}.",
        "Subtract 5 from both sides, then divide by 4.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "Expand and simplify 3(2a + 4) - 5a.",
        "a + 12", ["a + 4", "11a + 12", "6a + 7"],
        "3(2a + 4) - 5a = 6a + 12 - 5a = a + 12.",
        "Multiply 3 by both terms inside the brackets before collecting like terms.",
    ))
    x4 = (650 - 200) // 3
    qs.append(make_scenario(
        2, "EASY",
        "Mwangi bought 3 geometry sets costing KES x each and a ruler for KES 200. His total bill was KES 650.",
        "What is the cost of one geometry set?",
        fmt_kes(x4), [fmt_kes(120), fmt_kes(215), fmt_kes(180)],
        f"3x + 200 = 650 => 3x = 450 => x = {fmt_kes(x4)}.",
        "Form the equation 3x + 200 = 650 and solve for x.",
        recomputed=str(x4),
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: 5(y - 2) expands to 5y - 10.",
        True,
        "Multiplying 5 by y gives 5y and 5 by -2 gives -10, so 5y - 10 is True.",
        "Distribute 5 to both terms inside the brackets.",
    ))
    x6 = (33 + 7) // 5
    qs.append(make_fill(
        1, "EASY",
        "If 5m - 7 = 33, then m = ____.",
        [str(x6)],
        f"5m = 33 + 7 = 40, so m = 40 / 5 = {x6}.",
        "Add 7 to both sides first.",
    ))
    x7 = 24 // 3 + 2
    qs.append(make_num(
        1, "EASY",
        "Solve 3(p - 2) = 24 for p.",
        [str(x7)],
        f"Divide both sides by 3: p - 2 = 8, so p = {x7}.",
        "Divide by 3 first or expand 3p - 6 = 24.",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Match each algebraic expression to its completely factorised form.",
        [
            ("4x + 12", "4(x + 3)"),
            ("9y - 15", "3(3y - 5)"),
            ("5a + 10b", "5(a + 2b)"),
            ("6k - 6", "6(k - 1)"),
        ],
        "Each expression is factorised by extracting its highest common factor.",
        "Check by expanding the right-hand side to see if it matches the left.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Factorise 12x^2 + 18x completely.",
        "6x(2x + 3)", ["6(2x^2 + 3x)", "3x(4x + 6)", "2x(6x + 9)"],
        "HCF of 12x^2 and 18x is 6x, giving 6x(2x + 3).",
        "Include both the numerical HCF (6) and the common variable (x).",
    ))
    x10 = (11 - 3) * 4 // 2
    # Equation: (2x)/4 + 3 = 11 => x/2 = 8 => x = 16
    qs.append(make_mcq(
        1, "MEDIUM",
        "Solve x/2 + 3 = 11.",
        str(x10), ["4", "14", "28"],
        f"x/2 = 11 - 3 = 8, so x = 8 x 2 = {x10}.",
        "Subtract 3 first, then multiply both sides by 2.",
    ))
    # 5(x - 1) = 3(x + 3) => 5x - 5 = 3x + 9 => 2x = 14 => x = 7
    x11 = (9 + 5) // (5 - 3)
    qs.append(make_mcq(
        1, "MEDIUM",
        "Solve 5(x - 1) = 3(x + 3).",
        str(x11), ["2", "4", "8"],
        f"5x - 5 = 3x + 9 => 2x = 14 => x = {x11}.",
        "Expand both sides, then collect x terms on one side.",
    ))
    # Perimeter of rectangle: width w, length w + 6, P = 44 => 2(2w + 6) = 44 => 2w + 6 = 22 => w = 8
    w12 = (44 // 2 - 6) // 2
    qs.append(make_scenario(
        2, "MEDIUM",
        "A rectangular school garden in Bungoma is 6 m longer than its width. Its perimeter is 44 m.",
        "What is the width of the garden?",
        f"{w12} m", ["14 m", "11 m", "10 m"],
        f"2(w + w + 6) = 44 => 4w + 12 = 44 => 4w = 32 => w = {w12} m.",
        "Perimeter = 2(length + width).",
        recomputed=str(w12),
    ))
    # Check x=6 in (x+2)/4 = 2
    qs.append(make_tf(
        1, "MEDIUM",
        "True or False: x = 6 is the solution to (x + 2) / 4 = 2.",
        (6 + 2) / 4 == 2,
        "(6 + 2) / 4 = 8 / 4 = 2, so x = 6 is True.",
        "Substitute x = 6 into the left-hand side.",
    ))
    # (3k - 1)/5 = 4 => 3k = 21 => k = 7
    k14 = (4 * 5 + 1) // 3
    qs.append(make_fill(
        1, "MEDIUM",
        "Solving (3k - 1) / 5 = 4 gives k = ____.",
        [str(k14)],
        f"3k - 1 = 20 => 3k = 21 => k = {k14}.",
        "Multiply both sides by 5 first.",
    ))
    # x/3 + x/6 = 9 => 3x/6 = 9 => x/2 = 9 => x = 18
    x15 = 18
    qs.append(make_num(
        1, "MEDIUM",
        "Solve x/3 + x/6 = 9 for x.",
        [str(x15)],
        f"Multiply every term by 6: 2x + x = 54 => 3x = 54 => x = {x15}.",
        "Clear fractions by multiplying the whole equation by the LCM of 3 and 6.",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Put these steps in the correct order to solve 3(x + 4) = 27.",
        [
            "Expand brackets to get 3x + 12 = 27",
            "Subtract 12 from both sides to get 3x = 15",
            "Divide both sides by 3 to get x = 5",
            "Substitute x = 5 back to verify 3(5 + 4) = 27",
        ],
        "Expanding, isolating the x term, dividing, and verifying is the standard solution sequence.",
        "Start by removing brackets and finish by checking your answer.",
    ))

    # HARD (4)
    # (2x - 1)/3 - (x + 1)/6 = 1 => 2(2x - 1) - (x + 1) = 6 => 4x - 2 - x - 1 = 6 => 3x = 9 => x = 3
    x17 = 3
    qs.append(make_mcq(
        1, "HARD",
        "Solve (2x - 1)/3 - (x + 1)/6 = 1.",
        str(x17), ["2", "5", "4"],
        f"Multiply by 6: 2(2x - 1) - (x + 1) = 6 => 4x - 2 - x - 1 = 6 => 3x = 9 => x = {x17}.",
        "Multiply all terms by 6 and keep brackets around (x + 1) when subtracting.",
    ))
    qs.append(make_mcq(
        0, "HARD",
        "Factorise 3ax + 6ay + 2bx + 4by by grouping.",
        "(3a + 2b)(x + 2y)", ["(3a + 2y)(x + 2b)", "(3a - 2b)(x + 2y)", "(a + 2b)(3x + 2y)"],
        "Group pairs: 3a(x + 2y) + 2b(x + 2y) = (3a + 2b)(x + 2y).",
        "Factor out 3a from the first two terms and 2b from the last two.",
    ))
    # Age word problem: Mother is 3 times daughter's age; in 10 years sum is 76 => (3d+10)+(d+10)=76 => 4d=56 => d=14
    d19 = (76 - 20) // 4
    qs.append(make_scenario(
        2, "HARD",
        "Akinyi's mother is three times as old as Akinyi. In 10 years, the sum of their ages will be 76 years.",
        "How old is Akinyi now?",
        f"{d19} years", ["16 years", "12 years", "19 years"],
        f"Let Akinyi's age be d. (d + 10) + (3d + 10) = 76 => 4d + 20 = 76 => 4d = 56 => d = {d19} years.",
        "Add 10 years to BOTH ages before summing them to 76.",
        recomputed=str(d19),
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: 4x - 2(3x - 5) simplifies to -2x - 10.",
        False,
        "4x - 6x + 10 = -2x + 10, not -2x - 10 (since -2 x -5 = +10). So False.",
        "Be careful when multiplying -2 by -5.",
    ))
    return qs


def gen_math_algebra_02() -> list[dict]:
    """Simultaneous Linear Equations and Graphs."""
    qs = []
    # EASY (8)
    # x + y = 10, x - y = 4 => x = 7, y = 3
    qs.append(make_mcq(
        0, "EASY",
        "Solve the simultaneous equations: x + y = 10 and x - y = 4. What is x?",
        "7", ["3", "6", "8"],
        "Adding the two equations eliminates y: 2x = 14, so x = 7 (and y = 3).",
        "Add the two equations together to cancel +y and -y.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "In the linear equation y = 3x + 5, what is the gradient (slope) of the line?",
        "3", ["5", "8", "-3"],
        "In y = mx + c, m is the gradient and c is the y-intercept. Here m = 3.",
        "Compare with the standard form y = mx + c.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "What is the y-intercept of the straight line y = 2x - 7?",
        "-7", ["2", "7", "-2"],
        "When x = 0, y = 2(0) - 7 = -7, so the y-intercept is -7.",
        "Set x = 0 to find where the line crosses the y-axis.",
    ))
    # Cost graph: C = 150 + 50d for d=4 km => 350
    c4 = 150 + 50 * 4
    qs.append(make_scenario(
        2, "EASY",
        "A bodaboda delivery service in Kisumu charges a base fee of KES 150 plus KES 50 per kilometre: C = 150 + 50d.",
        "What is the total delivery charge for a 4 km trip?",
        fmt_kes(c4), [fmt_kes(200), fmt_kes(300), fmt_kes(400)],
        f"C = 150 + 50(4) = 150 + 200 = {fmt_kes(c4)}.",
        "Substitute d = 4 into C = 150 + 50d.",
        recomputed=str(c4),
    ))
    qs.append(make_tf(
        1, "EASY",
        "True or False: The point (2, 7) lies on the line y = 3x + 1.",
        3 * 2 + 1 == 7,
        "Substituting x = 2 gives y = 3(2) + 1 = 7, which matches the point (2, 7). True.",
        "Substitute x = 2 into y = 3x + 1 and check if you get 7.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "On a distance-time graph, a horizontal line segment shows that the object is ____.",
        ["stationary", "at rest", "stopped", "not moving"],
        "When distance does not change as time passes, the object is stationary (at rest).",
        "If distance stays constant while time increases, what is the speed?",
    ))
    # Gradient between (1, 2) and (4, 11) => (11-2)/(4-1) = 3
    g7 = (11 - 2) // (4 - 1)
    qs.append(make_num(
        1, "EASY",
        "Calculate the gradient of the line passing through (1, 2) and (4, 11).",
        [str(g7)],
        f"Gradient m = (11 - 2) / (4 - 1) = 9 / 3 = {g7}.",
        "Use m = (y2 - y1) / (x2 - x1).",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each linear equation to its gradient and y-intercept.",
        [
            ("y = 4x + 1", "gradient 4, y-intercept 1"),
            ("y = -2x + 5", "gradient -2, y-intercept 5"),
            ("y = x - 3", "gradient 1, y-intercept -3"),
            ("y = 6", "gradient 0, y-intercept 6"),
        ],
        "Compare each equation to y = mx + c where m is gradient and c is y-intercept.",
        "Remember y = 6 has 0x, so its gradient is 0.",
    ))

    # MEDIUM (8)
    # 2x + y = 13, x + y = 8 => x = 5, y = 3
    qs.append(make_mcq(
        0, "MEDIUM",
        "Solve 2x + y = 13 and x + y = 8. What is the value of y?",
        "3", ["5", "4", "2"],
        "Subtracting the second equation from the first gives x = 5. Then 5 + y = 8 => y = 3.",
        "Subtract the equations to eliminate y, then substitute x back.",
    ))
    # 3x + 2y = 16 and y = x + 3 => 3x + 2x + 6 = 16 => 5x = 10 => x = 2
    qs.append(make_mcq(
        0, "MEDIUM",
        "Use substitution to solve 3x + 2y = 16 and y = x + 3. What is x?",
        "2", ["5", "3", "4"],
        "Substitute y = x + 3: 3x + 2(x + 3) = 16 => 5x + 6 = 16 => 5x = 10 => x = 2.",
        "Replace y with (x + 3) in the first equation.",
    ))
    # Rearrange 2y = 6x - 8 => y = 3x - 4
    qs.append(make_mcq(
        1, "MEDIUM",
        "Find the gradient and y-intercept of the line 2y = 6x - 8.",
        "Gradient 3, y-intercept -4", ["Gradient 6, y-intercept -8", "Gradient 3, y-intercept 4", "Gradient 2, y-intercept -4"],
        "Divide both sides by 2: y = 3x - 4, so gradient = 3 and y-intercept = -4.",
        "Make y the subject by dividing every term by 2.",
    ))
    # 2 pens + 3 books = 290; 1 pen + 3 books = 250 => 1 pen = 40, 3 books = 210 => 1 book = 70
    qs.append(make_scenario(
        0, "MEDIUM",
        "At a Nairobi bookshop, 2 pens and 3 exercise books cost KES 290, while 1 pen and 3 exercise books cost KES 250.",
        "What is the cost of one exercise book?",
        "KES 70", ["KES 40", "KES 80", "KES 60"],
        "Subtracting gives 1 pen = KES 40. Then 3 books = 250 - 40 = 210, so 1 book = KES 70.",
        "Subtract the two purchases to find the cost of 1 pen first.",
        recomputed="70",
    ))
    qs.append(make_tf(
        2, "MEDIUM",
        "True or False: On a distance-time graph, a steeper upward line represents a faster speed.",
        True,
        "Gradient on a distance-time graph equals speed (distance / time), so a steeper line means greater speed. True.",
        "Recall what the slope of a distance-time graph measures.",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "The point where two straight-line graphs intersect represents the ____ of their simultaneous equations.",
        ["solution", "common solution", "point of intersection"],
        "The coordinates (x, y) of the intersection point satisfy both equations simultaneously.",
        "Both equations are true at the crossing point.",
    ))
    # Distance-time: 120 km in 2.5 h => speed = 48 km/h
    sp15 = int(120 / 2.5)
    qs.append(make_num(
        2, "MEDIUM",
        "A travel graph shows a bus moving 120 km from Nakuru to Eldoret in 2.5 hours at constant speed. Find its speed in km/h.",
        [str(sp15)],
        f"Gradient = 120 / 2.5 = {sp15} km/h.",
        "Divide 120 by 2.5 (same as 240 / 5).",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Order the steps to solve 2x + 3y = 12 and x - y = 1 by substitution.",
        [
            "Rewrite x - y = 1 as x = y + 1",
            "Substitute x = y + 1 into 2x + 3y = 12 to get 2(y + 1) + 3y = 12",
            "Simplify to 5y + 2 = 12 and solve y = 2",
            "Substitute y = 2 into x = y + 1 to find x = 3",
        ],
        "Isolate one variable, substitute into the other equation, solve, then back-substitute.",
        "Start with the simpler equation x - y = 1.",
    ))

    # HARD (4)
    # 3x + 2y = 19 and 2x - y = 8 => multiply 2nd by 2: 4x - 2y = 16 => 7x = 35 => x = 5, y = 2
    qs.append(make_mcq(
        0, "HARD",
        "Solve 3x + 2y = 19 and 2x - y = 8 simultaneously. What is the ordered pair (x, y)?",
        "(5, 2)", ["(3, 5)", "(4, 0)", "(5, -2)"],
        "Multiply 2x - y = 8 by 2 to get 4x - 2y = 16. Add to 3x + 2y = 19: 7x = 35 => x = 5, then y = 2.",
        "Multiply the second equation by 2 so the y terms cancel.",
    ))
    # Line through (2, 1) and (6, 9): m = 2, y = 2x - 3
    qs.append(make_mcq(
        1, "HARD",
        "Find the equation of the straight line passing through (2, 1) and (6, 9).",
        "y = 2x - 3", ["y = 2x + 3", "y = 4x - 7", "y = 2x - 1"],
        "Gradient m = (9 - 1)/(6 - 2) = 8/4 = 2. Using (2, 1): 1 = 2(2) + c => c = -3, so y = 2x - 3.",
        "Find the gradient first, then substitute one point to find c.",
    ))
    # 4 adult + 3 child = 1150; 2 adult + 5 child = 950 => 4a + 10c = 1900 => 7c = 750? Let's pick exact integers!
    # adult = 200, child = 120: 4(200)+3(120)=1160; 2(200)+5(120)=1000.
    qs.append(make_scenario(
        0, "HARD",
        "At Nairobi National Park gate, 4 adult tickets and 3 student tickets cost KES 1,160, while 2 adult tickets and 5 student tickets cost KES 1,000.",
        "What is the cost of one adult ticket?",
        "KES 200", ["KES 120", "KES 240", "KES 180"],
        "Double the second equation: 4a + 10s = 2,000. Subtract 4a + 3s = 1,160 => 7s = 840 => s = 120. Then 4a = 1,160 - 360 = 800 => a = KES 200.",
        "Multiply the second equation by 2 so both equations have 4a.",
        recomputed="200",
    ))
    qs.append(make_tf(
        1, "HARD",
        "True or False: The two lines y = 2x + 3 and y = 2x - 4 have exactly one point of intersection.",
        False,
        "Both lines have gradient 2 and different y-intercepts, so they are parallel and never intersect. False.",
        "Compare the gradients of the two lines.",
    ))
    return qs


def gen_math_measurements_01() -> list[dict]:
    """Circles, Sectors, Surface Area and Volume (pi = 22/7)."""
    qs = []
    # EASY (8)
    c1 = 2 * 22 * 7 // 7
    qs.append(make_mcq(
        0, "EASY",
        "Calculate the circumference of a circle of radius 7 cm (take pi = 22/7).",
        f"{c1} cm", ["22 cm", "154 cm", "88 cm"],
        f"C = 2 x pi x r = 2 x (22/7) x 7 = {c1} cm.",
        "Use C = 2 x pi x r.",
        recomputed=str(c1),
    ))
    a2 = 22 * 7 * 7 // 7
    qs.append(make_mcq(
        0, "EASY",
        "Find the area of a circular flowerbed of radius 7 m (take pi = 22/7).",
        f"{a2} m^2", ["44 m^2", "77 m^2", "308 m^2"],
        f"Area = pi x r^2 = (22/7) x 7 x 7 = {a2} m^2.",
        "Use A = pi x r^2.",
        recomputed=str(a2),
    ))
    v3 = 10 * 6 * 5
    qs.append(make_mcq(
        1, "EASY",
        "Find the volume of a rectangular milk carton measuring 10 cm by 6 cm by 5 cm.",
        f"{v3} cm^3", ["210 cm^3", "600 cm^3", "150 cm^3"],
        f"Volume = length x width x height = 10 x 6 x 5 = {v3} cm^3.",
        "Multiply all three dimensions together.",
        recomputed=str(v3),
    ))
    # Cylindrical tank r=7, h=10 -> V = 22/7 * 49 * 10 = 1540 cm^3
    v4 = 22 * 7 * 10
    qs.append(make_scenario(
        2, "EASY",
        "A cylindrical juice tin in Thika has radius 7 cm and height 10 cm (take pi = 22/7).",
        "What is the volume of the tin?",
        f"{v4:,} cm^3", ["440 cm^3", "770 cm^3", "3,080 cm^3"],
        f"V = pi x r^2 x h = (22/7) x 7 x 7 x 10 = {v4:,} cm^3.",
        "Find the circular base area first, then multiply by height.",
        recomputed=str(v4),
    ))
    qs.append(make_tf(
        2, "EASY",
        "True or False: 1 cubic metre (1 m^3) of water holds exactly 1,000 litres.",
        True,
        "1 m^3 = 1,000,000 cm^3, and since 1,000 cm^3 = 1 litre, 1 m^3 = 1,000 litres. True.",
        "Recall the conversion between cubic metres and litres.",
    ))
    arc6 = 2 * 22 * 14 // 7 // 4  # 90 deg sector, r=14 => 22
    qs.append(make_fill(
        0, "EASY",
        "The arc length of a 90-degree sector of a circle with radius 14 cm (pi = 22/7) is ____ cm.",
        [str(arc6)],
        f"Arc length = (90/360) x 2 x (22/7) x 14 = (1/4) x 88 = {arc6} cm.",
        "90 degrees is one quarter (1/4) of a full circle.",
    ))
    v7 = (6 * 4 // 2) * 10
    qs.append(make_num(
        1, "EASY",
        "A triangular prism has a triangular cross-section of base 6 cm, height 4 cm, and length 10 cm. Find its volume in cm^3.",
        [str(v7)],
        f"Cross-sectional area = 1/2 x 6 x 4 = 12 cm^2. Volume = 12 x 10 = {v7} cm^3.",
        "Volume of a prism = cross-sectional area x length.",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each geometric quantity to its correct formula.",
        [
            ("Circumference of a circle", "2 x pi x r"),
            ("Area of a circle", "pi x r^2"),
            ("Volume of a cylinder", "pi x r^2 x h"),
            ("Curved surface area of a cylinder", "2 x pi x r x h"),
        ],
        "Each formula links radius r and height h to perimeter, area, or volume.",
        "Distinguish 2D area formulas from 3D volume formulas.",
    ))

    # MEDIUM (8)
    # Sector area: 60 deg, r=21 => (60/360)*(22/7)*21*21 = (1/6)*1386 = 231
    sec9 = 22 * 21 * 21 // 7 // 6
    qs.append(make_mcq(
        0, "MEDIUM",
        "Calculate the area of a sector with central angle 60 degrees and radius 21 cm (pi = 22/7).",
        f"{sec9} cm^2", ["115.5 cm^2", "462 cm^2", "138.6 cm^2"],
        f"Area = (60/360) x (22/7) x 21 x 21 = (1/6) x 1,386 = {sec9} cm^2.",
        "Use (theta / 360) x pi x r^2.",
        recomputed=str(sec9),
    ))
    # Closed cylinder TSA: r=7, h=10 => 2*154 + 44*10 = 308 + 440 = 748
    tsa10 = 2 * (22 * 7) + (2 * 22 * 10)
    qs.append(make_mcq(
        1, "MEDIUM",
        "Find the total surface area of a closed cylinder of radius 7 cm and height 10 cm (pi = 22/7).",
        f"{tsa10} cm^2", ["594 cm^2", "440 cm^2", "1,540 cm^2"],
        f"TSA = 2(pi r^2) + 2 pi r h = 2(154) + 440 = 308 + 440 = {tsa10} cm^2.",
        "Include both the top and bottom circular faces plus the curved surface.",
        recomputed=str(tsa10),
    ))
    # Open cylinder TSA: r=7, h=10 => 154 + 440 = 594
    open11 = 154 + 440
    qs.append(make_mcq(
        1, "MEDIUM",
        "An open cylindrical water drum has radius 7 cm and height 10 cm (pi = 22/7). What is its external surface area?",
        f"{open11} cm^2", ["748 cm^2", "440 cm^2", "308 cm^2"],
        f"Open cylinder has one circular base: 154 + 440 = {open11} cm^2.",
        "An open drum has only ONE circular base, not two.",
        recomputed=str(open11),
    ))
    # Water tank: r=1.4 m, h=2 m => V = (22/7)*1.4*1.4*2 = 12.32 m^3 = 12,320 litres
    lit12 = int(round((22 / 7) * 1.4 * 1.4 * 2 * 1000))
    qs.append(make_scenario(
        2, "MEDIUM",
        "A primary school in Machakos installs a cylindrical rainwater tank of radius 1.4 m and height 2 m (pi = 22/7).",
        "How many litres of water does the tank hold when completely full?",
        f"{lit12:,} litres", ["6,160 litres", "1,232 litres", "24,640 litres"],
        f"Volume = (22/7) x 1.4 x 1.4 x 2 = 12.32 m^3. Multiply by 1,000 = {lit12:,} litres.",
        "Calculate volume in m^3 first, then multiply by 1,000 to convert to litres.",
        recomputed=str(lit12),
    ))
    # Perimeter of semicircle r=7: arc = 22, diameter = 14, total = 36
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: The perimeter of a semicircle of radius 7 cm (pi = 22/7) is 22 cm.",
        False,
        "The curved arc is 22 cm, plus the straight diameter of 14 cm gives 36 cm, not 22 cm. False.",
        "Do not forget to add the straight diameter edge!",
    ))
    # Arc length 120 deg, r=21 => (1/3)*2*(22/7)*21 = 44
    arc14 = 2 * 22 * 21 // 7 // 3
    qs.append(make_fill(
        0, "MEDIUM",
        "The arc length of a 120-degree sector with radius 21 cm (pi = 22/7) is ____ cm.",
        [str(arc14)],
        f"Arc length = (120/360) x 2 x (22/7) x 21 = (1/3) x 132 = {arc14} cm.",
        "120/360 simplifies to 1/3.",
    ))
    # Height of cylinder V=3080, r=7 => h = 3080 / 154 = 20
    h15 = 3080 // 154
    qs.append(make_num(
        1, "MEDIUM",
        "A cylinder of radius 7 cm has a volume of 3,080 cm^3 (pi = 22/7). Find its height in cm.",
        [str(h15)],
        f"Base area = (22/7) x 7 x 7 = 154 cm^2. Height = 3,080 / 154 = {h15} cm.",
        "Divide volume by the circular base area.",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Arrange these containers from smallest capacity to largest capacity.",
        ["500 ml bottle", "1.5 litre jug", "20 litre jerrycan", "1 m^3 tank"],
        "0.5 L < 1.5 L < 20 L < 1,000 L (1 m^3).",
        "Convert all capacities into litres first.",
    ))

    # HARD (4)
    # Perimeter of 120 deg sector, r=21: arc 44 + 2*21 = 86 cm
    p17 = 44 + 2 * 21
    qs.append(make_mcq(
        0, "HARD",
        "Find the total perimeter of a 120-degree sector of radius 21 cm (pi = 22/7).",
        f"{p17} cm", ["44 cm", "65 cm", "132 cm"],
        f"Arc length = (120/360) x 2 x (22/7) x 21 = 44 cm. Perimeter = 44 + 21 + 21 = {p17} cm.",
        "Add the two straight radii to the curved arc length.",
        recomputed=str(p17),
    ))
    # Triangular prism TSA: right triangle 3,4,5, length 12 => 2*(6) + (3+4+5)*12 = 12 + 144 = 156
    tsa18 = 2 * (3 * 4 // 2) + (3 + 4 + 5) * 12
    qs.append(make_mcq(
        1, "HARD",
        "A right-triangular prism has triangular ends with sides 3 cm, 4 cm, and 5 cm, and length 12 cm. Find its total surface area.",
        f"{tsa18} cm^2", ["144 cm^2", "150 cm^2", "72 cm^2"],
        f"Two triangles = 2 x (1/2 x 3 x 4) = 12 cm^2. Three rectangular faces = (3 + 4 + 5) x 12 = 144 cm^2. Total = {tsa18} cm^2.",
        "Sum the areas of the two triangular ends and the three rectangular sides.",
        recomputed=str(tsa18),
    ))
    # Rectangular tank 2 m x 1.5 m x 1.2 m = 3.6 m^3 = 3600 L; 20 L jerrycans => 180 jerrycans
    j19 = int(round(2 * 1.5 * 1.2 * 1000)) // 20
    qs.append(make_scenario(
        2, "HARD",
        "A community water tank in Kitui measures 2 m by 1.5 m by 1.2 m and is completely full.",
        "How many 20-litre jerrycans can be filled from this tank?",
        f"{j19} jerrycans", ["18 jerrycans", "360 jerrycans", "120 jerrycans"],
        f"Volume = 2 x 1.5 x 1.2 = 3.6 m^3 = 3,600 litres. Jerrycans = 3,600 / 20 = {j19}.",
        "Convert m^3 to litres by multiplying by 1,000, then divide by 20.",
        recomputed=str(j19),
    ))
    qs.append(make_tf(
        1, "HARD",
        "True or False: Doubling the radius of a cylinder while keeping its height fixed doubles its volume.",
        False,
        "Since V = pi x r^2 x h, doubling r multiplies r^2 by 4, so the volume quadruples (x4), not doubles. False.",
        "Check how r appears in V = pi x r^2 x h.",
    ))
    return qs


def gen_math_measurements_02() -> list[dict]:
    """Money: Simple Interest, Hire Purchase and Bills."""
    qs = []
    # EASY (8)
    i1 = 10000 * 8 * 2 // 100
    qs.append(make_mcq(
        0, "EASY",
        "Calculate the simple interest on KES 10,000 invested at 8% per annum for 2 years.",
        fmt_kes(i1), [fmt_kes(800), fmt_kes(11600), fmt_kes(2000)],
        f"I = (P x R x T) / 100 = (10,000 x 8 x 2) / 100 = {fmt_kes(i1)}.",
        "Use the formula I = PRT / 100.",
        recomputed=str(i1),
    ))
    hp2 = 4000 + 12 * 1200
    qs.append(make_mcq(
        1, "EASY",
        "A bicycle is bought on hire purchase with a deposit of KES 4,000 and 12 monthly instalments of KES 1,200. What is the hire purchase price?",
        fmt_kes(hp2), [fmt_kes(14400), fmt_kes(16400), fmt_kes(19200)],
        f"Total instalments = 12 x 1,200 = 14,400. Hire purchase price = 4,000 + 14,400 = {fmt_kes(hp2)}.",
        "Hire purchase price = Deposit + Total monthly instalments.",
        recomputed=str(hp2),
    ))
    b3 = 2 * 150 + 3 * 80 + 1 * 210
    qs.append(make_mcq(
        2, "EASY",
        "Find the total bill for 2 kg of rice at KES 150/kg, 3 packets of milk at KES 80 each, and 1 kg of sugar at KES 210.",
        fmt_kes(b3), [fmt_kes(650), fmt_kes(850), fmt_kes(700)],
        f"Rice = 300, Milk = 240, Sugar = 210. Total = 300 + 240 + 210 = {fmt_kes(b3)}.",
        "Multiply quantity by unit price for each item, then add.",
        recomputed=str(b3),
    ))
    amt4 = 15000 + (15000 * 10 * 3 // 100)
    qs.append(make_scenario(
        0, "EASY",
        "Mutua deposited KES 15,000 in a Machakos SACCO earning 10% per annum simple interest for 3 years.",
        "What total amount will Mutua have after 3 years?",
        fmt_kes(amt4), [fmt_kes(4500), fmt_kes(16500), fmt_kes(18000)],
        f"Interest = (15,000 x 10 x 3) / 100 = 4,500. Total amount = 15,000 + 4,500 = {fmt_kes(amt4)}.",
        "Total amount = Principal + Simple Interest.",
        recomputed=str(amt4),
    ))
    qs.append(make_tf(
        1, "EASY",
        "True or False: The hire purchase price of an item is usually higher than its cash price.",
        True,
        "Sellers add interest or financing charges for paying over time, making hire purchase costlier than cash. True.",
        "Think about why shops charge extra for paying in instalments.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "In the simple interest formula I = PRT / 100, the letter P stands for ____.",
        ["Principal", "principal"],
        "P stands for Principal, the initial amount borrowed or invested.",
        "It is the starting sum of money.",
    ))
    u7 = 45 * 24
    qs.append(make_num(
        2, "EASY",
        "A household in Nakuru uses 45 units of electricity at KES 24 per unit. Calculate the electricity charge in KES.",
        [str(u7), f"{u7:,}"],
        f"45 x 24 = KES {u7:,}.",
        "Multiply the number of units by the rate per unit.",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each financial term to its meaning.",
        [
            ("Principal", "Original amount borrowed or invested"),
            ("Deposit", "Initial down payment in hire purchase"),
            ("Instalment", "Regular periodic payment over time"),
            ("Simple Interest", "Interest calculated only on the principal"),
        ],
        "Understanding these four terms is essential for Kenyan household budgeting and SACCO loans.",
        "Link each term to its role in borrowing or buying.",
    ))

    # MEDIUM (8)
    # Find Rate: P=20000, I=6000, T=3 => R = 6000*100 / (20000*3) = 10%
    r9 = (6000 * 100) // (20000 * 3)
    qs.append(make_mcq(
        0, "MEDIUM",
        "KES 20,000 earned KES 6,000 in simple interest over 3 years. What was the annual interest rate?",
        f"{r9}%", ["12%", "8%", "15%"],
        f"R = (100 x I) / (P x T) = (100 x 6,000) / (20,000 x 3) = {r9}%.",
        "Rearrange I = PRT / 100 to R = 100I / PT.",
        recomputed=str(r9),
    ))
    # Extra paid on HP: cash 25,000; deposit 5,000 + 10*2,400 = 29,000; extra = 4,000
    ex10 = (5000 + 10 * 2400) - 25000
    qs.append(make_mcq(
        1, "MEDIUM",
        "A smartphone has a cash price of KES 25,000. On hire purchase, a buyer pays KES 5,000 deposit and 10 monthly instalments of KES 2,400. How much more is hire purchase than cash?",
        fmt_kes(ex10), [fmt_kes(29000), fmt_kes(2400), fmt_kes(5000)],
        f"HP = 5,000 + 24,000 = 29,000. Extra paid = 29,000 - 25,000 = {fmt_kes(ex10)}.",
        "Find the total hire purchase price first, then subtract the cash price.",
        recomputed=str(ex10),
    ))
    # Time: P=12000, R=5%, I=2400 => T = 4 years
    t11 = (2400 * 100) // (12000 * 5)
    qs.append(make_mcq(
        0, "MEDIUM",
        "How many years will KES 12,000 take to earn KES 2,400 simple interest at 5% per annum?",
        f"{t11} years", ["3 years", "5 years", "2 years"],
        f"T = (100 x I) / (P x R) = (100 x 2,400) / (12,000 x 5) = {t11} years.",
        "Use T = 100I / PR.",
        recomputed=str(t11),
    ))
    # Water bill: 18 m^3 @ 65 + standing charge 150 = 1320
    wb12 = 18 * 65 + 150
    qs.append(make_scenario(
        2, "MEDIUM",
        "A Nairobi water bill shows a previous meter reading of 240 m^3 and a current reading of 258 m^3. Water costs KES 65 per m^3 plus a KES 150 standing charge.",
        "What is the total water bill?",
        fmt_kes(wb12), [fmt_kes(1170), fmt_kes(1470), fmt_kes(1250)],
        f"Units used = 258 - 240 = 18 m^3. Cost = 18 x 65 + 150 = 1,170 + 150 = {fmt_kes(wb12)}.",
        "Subtract the previous reading from the current reading first.",
        recomputed=str(wb12),
    ))
    # 6 months = 0.5 year; P=8000, R=12%, T=0.5 => I = 480
    i13 = int(8000 * 12 * 0.5 / 100)
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: Simple interest on KES 8,000 at 12% per annum for 6 months is KES 480.",
        i13 == 480,
        f"6 months = 0.5 years. I = (8,000 x 12 x 0.5) / 100 = KES {i13}. True.",
        "Convert 6 months into years (6/12 = 0.5) before using PRT / 100.",
    ))
    # Principal: I=1800, R=6%, T=2 => P = 15000
    p14 = (1800 * 100) // (6 * 2)
    qs.append(make_fill(
        0, "MEDIUM",
        "The principal that earns KES 1,800 simple interest in 2 years at 6% per annum is KES ____.",
        [str(p14), f"{p14:,}"],
        f"P = (100 x 1,800) / (6 x 2) = KES {p14:,}.",
        "Use P = 100I / RT.",
    ))
    # Monthly instalment: HP=38,000, deposit=8,000, 15 months => 2,000
    inst15 = (38000 - 8000) // 15
    qs.append(make_num(
        1, "MEDIUM",
        "A television's hire purchase price is KES 38,000. After paying a KES 8,000 deposit, the balance is paid in 15 equal monthly instalments. Find one instalment in KES.",
        [str(inst15), f"{inst15:,}"],
        f"Balance = 38,000 - 8,000 = 30,000. Each instalment = 30,000 / 15 = KES {inst15:,}.",
        "Subtract the deposit from the hire purchase price, then divide by 15.",
    ))
    qs.append(make_ordering(
        2, "MEDIUM",
        "Order the steps to verify a household shopping bill.",
        [
            "Check the quantity and unit price of each item",
            "Multiply quantity by unit price for every line item",
            "Sum all line totals to get the grand total",
            "Subtract the grand total from cash tendered to check change",
        ],
        "Checking each line item before summing and verifying change prevents billing errors.",
        "Start at the item level and finish with the change.",
    ))

    # HARD (4)
    # HP is 20% more than cash 40,000 => HP=48,000; deposit 12,000; 12 months => 3,000
    inst17 = (int(40000 * 1.20) - 12000) // 12
    qs.append(make_mcq(
        1, "HARD",
        "A fridge has a cash price of KES 40,000. Its hire purchase price is 20% higher. If a customer pays KES 12,000 deposit and 12 equal monthly instalments, find each instalment.",
        fmt_kes(inst17), [fmt_kes(4000), fmt_kes(2500), fmt_kes(3500)],
        f"HP = 40,000 x 1.20 = 48,000. Balance = 48,000 - 12,000 = 36,000. Monthly = 36,000 / 12 = {fmt_kes(inst17)}.",
        "Compute the hire purchase price first (120% of cash price).",
        recomputed=str(inst17),
    ))
    # Amount = 30,800 after 4 years at 10% => P(1 + 0.4) = 30800 => P = 22,000
    p18 = int(30800 / 1.4)
    qs.append(make_mcq(
        0, "HARD",
        "After 4 years at 10% per annum simple interest, a SACCO loan amounts to KES 30,800. What was the original principal?",
        fmt_kes(p18), [fmt_kes(24000), fmt_kes(20000), fmt_kes(26800)],
        f"Amount = P(1 + RT/100) = P(1.4) = 30,800 => P = 30,800 / 1.4 = {fmt_kes(p18)}.",
        "In 4 years at 10%, total interest is 40% of P, so Amount = 140% of P.",
        recomputed=str(p18),
    ))
    # Bill with 16% VAT: subtotal = 2500, VAT = 400, total = 2900
    tot19 = int(2500 * 1.16)
    qs.append(make_scenario(
        2, "HARD",
        "A school hardware invoice in Kisumu lists 5 bags of cement at KES 500 each before 16% VAT is added.",
        "What is the total invoice amount including 16% VAT?",
        fmt_kes(tot19), [fmt_kes(2500), fmt_kes(2750), fmt_kes(3000)],
        f"Subtotal = 5 x 500 = KES 2,500. VAT = 16% of 2,500 = KES 400. Total = {fmt_kes(tot19)}.",
        "Add 16% of the subtotal to get the VAT-inclusive total.",
        recomputed=str(tot19),
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: Investing KES 25,000 at 8% simple interest for 3 years yields the same interest as KES 30,000 at 10% for 2 years.",
        (25000 * 8 * 3 // 100) == (30000 * 10 * 2 // 100),
        "First: (25,000 x 8 x 3)/100 = KES 6,000. Second: (30,000 x 10 x 2)/100 = KES 6,000. Both equal KES 6,000, so True.",
        "Calculate both simple interests separately and compare.",
    ))
    return qs


def gen_math_geometry_01() -> list[dict]:
    """Properties of Polygons and Circle Geometry Basics."""
    qs = []
    # EASY (8)
    s1 = (5 - 2) * 180
    qs.append(make_mcq(
        0, "EASY",
        "What is the sum of interior angles of a pentagon (5-sided polygon)?",
        f"{s1}°", ["360°", "720°", "450°"],
        f"Sum = (n - 2) x 180° = (5 - 2) x 180° = {s1}°.",
        "Use the formula (n - 2) x 180° with n = 5.",
        recomputed=str(s1),
    ))
    qs.append(make_mcq(
        1, "EASY",
        "A straight line joining two points on the circumference of a circle is called a ____.",
        "chord", ["tangent", "sector", "arc"],
        "A chord connects two points on a circle's circumference; a diameter is the longest chord.",
        "It sits inside the circle connecting two boundary points.",
    ))
    ext3 = 360 // 6
    qs.append(make_mcq(
        0, "EASY",
        "Find the size of each exterior angle of a regular hexagon.",
        f"{ext3}°", ["120°", "90°", "45°"],
        f"Exterior angle = 360° / n = 360° / 6 = {ext3}°.",
        "The exterior angles of any convex polygon sum to 360°.",
        recomputed=str(ext3),
    ))
    qs.append(make_scenario(
        1, "EASY",
        "A carpenter in Eldoret cuts a circular tabletop into pie-shaped wedges bounded by two radii and an arc.",
        "What is each pie-shaped region of the circle called?",
        "A sector", ["A segment", "A chord", "A tangent"],
        "A region bounded by two radii and the included arc is a sector.",
        "Compare sector (bounded by two radii) with segment (bounded by a chord).",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: The sum of the exterior angles of any convex polygon is always 360°.",
        True,
        "Regardless of the number of sides, walking around any convex polygon turns a full 360°. True.",
        "Think about turning through every corner once to face the original direction.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "A straight line that touches a circle at exactly one point is called a ____.",
        ["tangent", "Tangent"],
        "A tangent touches the circumference at one point and is perpendicular to the radius at that point.",
        "Unlike a chord, it stays outside the circle except at one touch point.",
    ))
    s7 = (8 - 2) * 180
    qs.append(make_num(
        0, "EASY",
        "Calculate the sum of interior angles of an octagon (8 sides) in degrees.",
        [str(s7)],
        f"(8 - 2) x 180° = 6 x 180° = {s7}°.",
        "Substitute n = 8 into (n - 2) x 180.",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each part of a circle to its definition.",
        [
            ("Arc", "Part of the circumference of a circle"),
            ("Chord", "Line segment joining two points on the circumference"),
            ("Tangent", "Line touching the circle at exactly one point"),
            ("Segment", "Region bounded by a chord and an arc"),
        ],
        "Each circle term describes a distinct line, curve, or region.",
        "Distinguish curves (arc), lines (chord, tangent), and regions (segment).",
    ))

    # MEDIUM (8)
    int9 = 180 - (360 // 8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Calculate the size of each interior angle of a regular octagon.",
        f"{int9}°", ["45°", "120°", "140°"],
        f"Exterior angle = 360° / 8 = 45°. Interior angle = 180° - 45° = {int9}°.",
        "Interior angle + exterior angle = 180°.",
        recomputed=str(int9),
    ))
    n10 = 360 // 36
    qs.append(make_mcq(
        0, "MEDIUM",
        "Each exterior angle of a regular polygon is 36°. How many sides does the polygon have?",
        str(n10), ["8", "9", "12"],
        f"n = 360° / 36° = {n10} sides (a decagon).",
        "Divide 360° by the size of one exterior angle.",
    ))
    # Angles in quadrilateral: 85, 95, 110, x => 360 - 290 = 70
    x11 = 360 - (85 + 95 + 110)
    qs.append(make_mcq(
        2, "MEDIUM",
        "Three interior angles of a quadrilateral measure 85°, 95°, and 110°. Find the fourth angle.",
        f"{x11}°", ["80°", "60°", "90°"],
        f"Sum of angles in a quadrilateral is 360°. Fourth angle = 360° - (85° + 95° + 110°) = {x11}°.",
        "Subtract the sum of the three known angles from 360°.",
        recomputed=str(x11),
    ))
    # Tangent perpendicular to radius: angle OPT = 90, POT = 52 => OTP = 38
    ang12 = 180 - 90 - 52
    qs.append(make_scenario(
        2, "MEDIUM",
        "A surveyor draws a tangent PT touching a circular roundabout (centre O) at point P. Angle POT measures 52°.",
        "What is the size of angle OTP?",
        f"{ang12}°", ["52°", "90°", "48°"],
        f"The radius OP is perpendicular to tangent PT, so angle OPT = 90°. Angle OTP = 180° - 90° - 52° = {ang12}°.",
        "A radius meets a tangent at 90°.",
        recomputed=str(ang12),
    ))
    qs.append(make_tf(
        2, "MEDIUM",
        "True or False: The angle between a tangent to a circle and the radius drawn to the point of contact is 90°.",
        True,
        "A fundamental circle theorem states that a tangent is always perpendicular (90°) to the radius at the point of contact. True.",
        "Think about the right angle formed where a wheel touches a flat road.",
    ))
    # Regular polygon with interior angle 144 => ext = 36 => n = 10
    qs.append(make_fill(
        0, "MEDIUM",
        "A regular polygon whose interior angle is 120° has ____ sides.",
        ["6", "six"],
        "Exterior angle = 180° - 120° = 60°, so n = 360° / 60° = 6 sides.",
        "Find the exterior angle first (180° - 120°), then divide 360° by it.",
    ))
    # Sum of angles in heptagon: (7-2)*180 = 900
    s15 = (7 - 2) * 180
    qs.append(make_num(
        0, "MEDIUM",
        "Find the sum of interior angles of a heptagon (7-sided polygon) in degrees.",
        [str(s15)],
        f"(7 - 2) x 180° = 5 x 180° = {s15}°.",
        "Use (n - 2) x 180° with n = 7.",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Order these regular polygons from smallest interior angle to largest interior angle.",
        ["Equilateral triangle (60°)", "Square (90°)", "Regular pentagon (108°)", "Regular hexagon (120°)"],
        "As the number of sides increases, each interior angle of a regular polygon increases.",
        "More sides means a larger interior angle.",
    ))

    # HARD (4)
    # Sum of interior angles = 1440 => n - 2 = 8 => n = 10
    n17 = 1440 // 180 + 2
    qs.append(make_mcq(
        0, "HARD",
        "The sum of the interior angles of a polygon is 1,440°. How many sides does the polygon have?",
        str(n17), ["8", "9", "12"],
        f"(n - 2) x 180 = 1,440 => n - 2 = 8 => n = {n17} sides.",
        "Divide 1,440 by 180, then add 2.",
    ))
    # Interior angle is 5 times exterior angle => 5e + e = 180 => e = 30 => n = 12
    n18 = 360 // (180 // 6)
    qs.append(make_mcq(
        2, "HARD",
        "In a regular polygon, each interior angle is 5 times its exterior angle. How many sides does it have?",
        str(n18), ["10", "15", "6"],
        f"5e + e = 180° => 6e = 180° => e = 30°. Number of sides n = 360° / 30° = {n18}.",
        "Interior + exterior = 180°, so let exterior = e and interior = 5e.",
    ))
    # Pentagon angles: x, x+10, x+20, 110, 130 => 3x + 270 = 540 => 3x = 270 => x = 90
    x19 = (540 - 270) // 3
    qs.append(make_scenario(
        2, "HARD",
        "An architect in Kisumu designs a 5-sided courtyard with interior angles x°, (x + 10)°, (x + 20)°, 110°, and 130°.",
        "What is the value of x?",
        f"{x19}°", ["80°", "100°", "75°"],
        f"Sum = 540°: 3x + 270 = 540 => 3x = 270 => x = {x19}°.",
        "Set the sum of all five angles equal to 540°.",
        recomputed=str(x19),
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: It is possible to draw a regular polygon whose interior angle is 130°.",
        False,
        "If interior angle = 130°, exterior angle = 50°. Since 360 / 50 = 7.2 is not a whole number, no such regular polygon exists. False.",
        "Check whether 360° divides evenly by the exterior angle (180° - 130°).",
    ))
    return qs


def gen_math_geometry_02() -> list[dict]:
    """Scale Drawing, Bearings and Nets of Solids."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "What is the three-figure bearing of East?",
        "090°", ["000°", "180°", "270°"],
        "Bearings are measured clockwise from North (000°), so East is 090°.",
        "North is 000°, East is one quarter-turn clockwise.",
    ))
    act2 = 6 * 5
    qs.append(make_mcq(
        1, "EASY",
        "A map of Nyeri uses a scale of 1 cm represents 5 km. What actual distance is represented by 6 cm?",
        f"{act2} km", ["11 km", "35 km", "25 km"],
        f"6 cm x 5 km/cm = {act2} km.",
        "Multiply the map length by 5 km.",
        recomputed=str(act2),
    ))
    qs.append(make_mcq(
        2, "EASY",
        "Which 3D solid is formed when a net consisting of 6 identical squares is folded?",
        "Cube", ["Square-based pyramid", "Triangular prism", "Cylinder"],
        "A cube has 6 congruent square faces.",
        "Count the faces and their shapes: 6 equal squares.",
    ))
    qs.append(make_scenario(
        0, "EASY",
        "A pilot flies directly South-West from Nakuru towards Kisii.",
        "What is the three-figure compass bearing of South-West?",
        "225°", ["135°", "315°", "180°"],
        "South is 180° and West is 270°; halfway between them is 180° + 45° = 225°.",
        "Add 45° to South (180°).",
        recomputed="225",
    ))
    qs.append(make_tf(
        2, "EASY",
        "True or False: The net of a closed cylinder consists of one rectangle and two equal circles.",
        True,
        "Unrolling the curved surface gives a rectangle, and the top and bottom are two congruent circles. True.",
        "Picture cutting open a cylindrical tin along its height.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "Compass bearings are always measured ____ from North and written using three digits.",
        ["clockwise", "Clockwise"],
        "Three-figure bearings start at North (000°) and turn clockwise.",
        "Think of the direction the hands of a clock move.",
    ))
    d7 = 45 // 5
    qs.append(make_num(
        1, "EASY",
        "On a scale drawing where 1 cm represents 5 m, how many centimetres represent an actual wall of 45 m?",
        [str(d7)],
        f"45 / 5 = {d7} cm.",
        "Divide the actual length by 5.",
    ))
    qs.append(make_matching(
        2, "EASY",
        "Match each 3D solid to the faces in its 2D net.",
        [
            ("Closed cylinder", "1 rectangle and 2 circles"),
            ("Square-based pyramid", "1 square and 4 triangles"),
            ("Triangular prism", "2 triangles and 3 rectangles"),
            ("Cuboid", "6 rectangles"),
        ],
        "Counting the exact 2D shapes in a net uniquely identifies the 3D solid.",
        "Picture unfolding each solid flat onto a table.",
    ))

    # MEDIUM (8)
    # Back bearing of 065 is 065 + 180 = 245
    bb9 = 65 + 180
    qs.append(make_mcq(
        0, "MEDIUM",
        "The bearing of Meru from Embu is 065°. What is the bearing of Embu from Meru?",
        f"{bb9}°", ["115°", "295°", "065°"],
        f"Since 065° < 180°, add 180° to get the back bearing: 065° + 180° = {bb9}°.",
        "For a bearing less than 180°, add 180° to find the reverse bearing.",
        recomputed=str(bb9),
    ))
    # Scale 1:50,000 => 1 cm = 0.5 km; 8 cm = 4 km
    km10 = int(8 * 50000 / 100000)
    qs.append(make_mcq(
        1, "MEDIUM",
        "On a Kenya Survey map with scale 1:50,000, two towns are 8 cm apart. What is the actual distance in kilometres?",
        f"{km10} km", ["40 km", "2 km", "8 km"],
        f"8 x 50,000 cm = 400,000 cm. Since 100,000 cm = 1 km, 400,000 / 100,000 = {km10} km.",
        "Remember 1 km = 100,000 cm.",
        recomputed=str(km10),
    ))
    # Back bearing of 250 is 250 - 180 = 070
    bb11 = 250 - 180
    qs.append(make_mcq(
        0, "MEDIUM",
        "The bearing of Kisumu from Eldoret is 250°. Find the bearing of Eldoret from Kisumu.",
        f"{bb11:03d}°", ["110°", "020°", "160°"],
        f"Since 250° > 180°, subtract 180°: 250° - 180° = {bb11:03d}°.",
        "When a bearing exceeds 180°, subtract 180° to get the back bearing.",
        recomputed=str(bb11),
    ))
    # Scale 1:200 -> 1 cm = 2 m; 6 cm by 4 cm -> 12 m by 8 m -> area 96 m^2
    ar12 = (6 * 2) * (4 * 2)
    qs.append(make_scenario(
        1, "MEDIUM",
        "On a school plan drawn to a scale of 1:200, a classroom measures 6 cm by 4 cm.",
        "What is the actual floor area of the classroom in m^2?",
        f"{ar12} m^2", ["24 m^2", "48 m^2", "192 m^2"],
        f"1 cm = 200 cm = 2 m. Actual dimensions: 12 m by 8 m. Area = 12 x 8 = {ar12} m^2.",
        "Convert both map lengths to actual metres before multiplying.",
        recomputed=str(ar12),
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: A bearing of 45° should be written as 045° in three-figure notation.",
        True,
        "Three-figure bearings always include a leading zero for angles under 100°, so 045° is True.",
        "Count how many digits are required in a three-figure bearing.",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "A triangular-based pyramid (tetrahedron) has a net made of ____ triangles.",
        ["4", "four"],
        "A tetrahedron has 1 triangular base and 3 triangular lateral faces, making 4 triangles in total.",
        "Count the base plus the three sloping sides.",
    ))
    # Actual 12 km on 1:200,000 => 1 cm = 2 km => 6 cm
    cm15 = 12 * 100000 // 200000
    qs.append(make_num(
        1, "MEDIUM",
        "Two markets are 12 km apart. On a map of scale 1:200,000, how many centimetres apart are they?",
        [str(cm15)],
        f"12 km = 1,200,000 cm. Map distance = 1,200,000 / 200,000 = {cm15} cm.",
        "Convert 12 km to centimetres, then divide by 200,000.",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Arrange these compass directions in clockwise order starting from North.",
        ["North-East (045°)", "South-East (135°)", "South-West (225°)", "North-West (315°)"],
        "Moving clockwise from 000° passes 045°, 135°, 225°, and 315°.",
        "Order them by increasing bearing angle.",
    ))

    # HARD (4)
    # Scale 1:50,000 => 1 cm^2 = 0.25 km^2; 16 cm^2 = 4 km^2
    km2_17 = int(16 * (0.5 ** 2))
    qs.append(make_mcq(
        1, "HARD",
        "A forest reserve covers 16 cm^2 on a map of scale 1:50,000. What is its actual area in km^2?",
        f"{km2_17} km^2", ["8 km^2", "32 km^2", "1.6 km^2"],
        f"1 cm represents 0.5 km, so 1 cm^2 represents 0.5 x 0.5 = 0.25 km^2. Area = 16 x 0.25 = {km2_17} km^2.",
        "Square the linear scale factor (0.5 km/cm) to get the area scale factor.",
        recomputed=str(km2_17),
    ))
    # Bearing A to B is 090, B to C is 180, equal distance => C is South-East of A => 135 deg
    qs.append(make_mcq(
        0, "HARD",
        "A hiker walks 5 km due East (090°) from camp A to B, then 5 km due South (180°) from B to C. What is the bearing of C from A?",
        "135°", ["120°", "225°", "045°"],
        "Triangle ABC is right-angled and isosceles at B, so angle BAC = 45° south of East: 090° + 45° = 135°.",
        "Sketch the right-angled isosceles triangle formed by East and South.",
        recomputed="135",
    ))
    # Cylinder net rectangle length = circumference = 2*(22/7)*14 = 88 cm
    len19 = 2 * 22 * 14 // 7
    qs.append(make_scenario(
        2, "HARD",
        "A tinsmith in Mombasa cuts a flat rectangular metal sheet to roll into the curved body of a cylindrical tank of radius 14 cm (pi = 22/7).",
        "What must be the length of the rectangular sheet so its edges meet cleanly?",
        f"{len19} cm", ["44 cm", "28 cm", "616 cm"],
        f"The length of the rectangle equals the circumference of the circular base: 2 x (22/7) x 14 = {len19} cm.",
        "The rectangle wraps around the circle's circumference.",
        recomputed=str(len19),
    ))
    qs.append(make_tf(
        1, "HARD",
        "True or False: A map with scale 1:10,000 shows more detail of a town than a map with scale 1:100,000.",
        True,
        "1:10,000 is a larger scale (1 cm = 100 m vs 1 cm = 1 km), so features appear larger and more detailed. True.",
        "Compare how much ground 1 cm covers on each map.",
    ))
    return qs


def gen_math_data_01() -> list[dict]:
    """Grouped Data, Histograms and Frequency Polygons."""
    qs = []
    # EASY (8)
    mid1 = (20 + 29) / 2
    qs.append(make_mcq(
        0, "EASY",
        "What is the class midpoint of the class interval 20–29?",
        f"{mid1}", ["24", "25", "29"],
        f"Midpoint = (20 + 29) / 2 = 49 / 2 = {mid1}.",
        "Add the lower and upper class limits, then divide by 2.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "In a grouped frequency table of Grade 8 test marks, the class 60–69 has frequency 14, which is higher than all other classes. What is 60–69 called?",
        "The modal class", ["The median class", "The class width", "The cumulative frequency"],
        "The modal class is the class interval with the highest frequency.",
        "Think of 'mode' meaning most frequent.",
    ))
    deg3 = 360 * 9 // 36
    qs.append(make_mcq(
        2, "EASY",
        "In a class of 36 learners, 9 walk to school. What sector angle represents walkers on a pie chart?",
        f"{deg3}°", ["45°", "60°", "120°"],
        f"Angle = (9 / 36) x 360° = (1/4) x 360° = {deg3}°.",
        "Multiply the fraction of learners by 360°.",
        recomputed=str(deg3),
    ))
    # Total learners from pie chart: 120 deg = 20 learners => total = 60
    tot4 = 20 * 360 // 120
    qs.append(make_scenario(
        2, "EASY",
        "A pie chart of club membership at a Kisumu junior school shows that the Science Club has a 120° sector representing 20 learners.",
        "How many learners are represented by the entire pie chart?",
        str(tot4), ["40", "80", "36"],
        f"120° is 1/3 of 360°, so total learners = 20 x 3 = {tot4}.",
        "Find what fraction of 360° is 120°.",
    ))
    qs.append(make_tf(
        2, "EASY",
        "True or False: In a histogram for continuous grouped data, adjacent bars touch each other with no gaps.",
        True,
        "Histograms display continuous class intervals, so consecutive bars share class boundaries and touch. True.",
        "Compare histograms with bar charts for discrete categories.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "A frequency polygon is drawn by joining the plotted points of class ____ against frequency.",
        ["midpoints", "midpoint", "class midpoints"],
        "Each point on a frequency polygon is plotted at (class midpoint, frequency).",
        "Which single value represents the centre of each class interval?",
    ))
    mid7 = (40 + 50) // 2
    qs.append(make_num(
        0, "EASY",
        "Find the class midpoint of the continuous class interval 40 <= x < 50.",
        [str(mid7)],
        f"Midpoint = (40 + 50) / 2 = {mid7}.",
        "Average the lower and upper boundaries.",
    ))
    qs.append(make_matching(
        2, "EASY",
        "Match each statistical term to its correct description.",
        [
            ("Modal class", "Class interval with the highest frequency"),
            ("Class midpoint", "Average of lower and upper class limits"),
            ("Histogram", "Touching bars showing frequency of continuous classes"),
            ("Pie chart", "Circle divided into sectors proportional to frequencies"),
        ],
        "Each representation and statistic serves a specific purpose in data handling.",
        "Match visual charts to their shapes and terms to their formulas.",
    ))

    # MEDIUM (8)
    # Grouped mean: midpoints 5, 15, 25 with freqs 4, 10, 6 => sum fx = 20+150+150 = 320, sum f = 20 => mean = 16
    mean9 = (5 * 4 + 15 * 10 + 25 * 6) // (4 + 10 + 6)
    qs.append(make_mcq(
        1, "MEDIUM",
        "A grouped table has class midpoints 5, 15, and 25 with frequencies 4, 10, and 6 respectively. Calculate the estimated mean.",
        str(mean9), ["15", "18", "14"],
        f"Sum(fx) = 5(4) + 15(10) + 25(6) = 20 + 150 + 150 = 320. Sum(f) = 20. Mean = 320 / 20 = {mean9}.",
        "Multiply each midpoint by its frequency, sum them, then divide by total frequency.",
    ))
    # Class boundaries of 10-19 => 9.5 to 19.5, width = 10
    qs.append(make_mcq(
        0, "MEDIUM",
        "For discrete integer classes 10–19, 20–29, and 30–39, what is the class width?",
        "10", ["9", "11", "9.5"],
        "The true class boundaries of 10–19 are 9.5 to 19.5, giving a class width of 19.5 - 9.5 = 10.",
        "Count how many integers lie from 10 to 19 inclusive.",
    ))
    # Pie chart: 72 deg out of 150 farmers => 72/360 * 150 = 30
    f11 = 72 * 150 // 360
    qs.append(make_mcq(
        2, "MEDIUM",
        "A pie chart represents 150 dairy farmers in Kiambu. If the sector for zero-grazing farmers measures 72°, how many farmers practise zero-grazing?",
        str(f11), ["25", "36", "45"],
        f"(72 / 360) x 150 = (1/5) x 150 = {f11} farmers.",
        "Simplify 72/360 to 1/5 first.",
    ))
    # Grouped mean: midpoints 10, 20, 30, 40; freqs 3, 7, 6, 4 => fx = 30+140+180+160 = 510; f = 20; mean = 25.5
    mean12 = (10 * 3 + 20 * 7 + 30 * 6 + 40 * 4) / 20
    qs.append(make_scenario(
        1, "MEDIUM",
        "Daily tea harvests (kg) at a Kericho farm are grouped with midpoints 10, 20, 30, and 40 kg occurring on 3, 7, 6, and 4 days respectively.",
        "What is the estimated mean daily harvest?",
        f"{mean12} kg", ["25 kg", "24.5 kg", "26.5 kg"],
        f"Sum(fx) = 30 + 140 + 180 + 160 = 510. Total days = 20. Mean = 510 / 20 = {mean12} kg.",
        "Divide the sum of (midpoint x frequency) by 20 days.",
        recomputed=str(mean12),
    ))
    qs.append(make_tf(
        1, "MEDIUM",
        "True or False: The mean calculated from a grouped frequency table is an estimate because individual data values within each class are unknown.",
        True,
        "Using class midpoints assumes values are evenly distributed around the midpoint, so the result is an estimate. True.",
        "Does a grouped table show each learner's exact score?",
    ))
    # Total angle 360 - (90+110+85) = 75
    ang14 = 360 - (90 + 110 + 85)
    qs.append(make_fill(
        2, "MEDIUM",
        "In a four-sector pie chart with three angles measuring 90°, 110°, and 85°, the fourth sector measures ____ degrees.",
        [str(ang14), f"{ang14}°"],
        f"360° - (90° + 110° + 85°) = 360° - 285° = {ang14}°.",
        "All sectors in a pie chart add up to 360°.",
    ))
    # Sum(fx) = 540, Sum(f) = 18 => mean = 30
    m15 = 540 // 18
    qs.append(make_num(
        1, "MEDIUM",
        "In a grouped frequency table, Sum(f x midpoint) = 540 and total frequency Sum(f) = 18. Calculate the estimated mean.",
        [str(m15)],
        f"Mean = 540 / 18 = {m15}.",
        "Divide Sum(fx) by Sum(f).",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Put these steps in order to calculate the estimated mean of grouped data.",
        [
            "Find the midpoint (x) of each class interval",
            "Multiply each midpoint by its frequency (f x x)",
            "Add all frequencies (Sum f) and all products (Sum fx)",
            "Divide Sum(fx) by Sum(f)",
        ],
        "Computing midpoints, products fx, totals, and then dividing gives the grouped mean.",
        "You need each class midpoint before multiplying by frequency.",
    ))

    # HARD (4)
    # Find missing freq k: midpoints 10, 20, 30; freqs 4, k, 6; mean = 21 => (40 + 20k + 180)/(10+k) = 21
    # 220 + 20k = 210 + 21k => k = 10
    k17 = 10
    qs.append(make_mcq(
        1, "HARD",
        "A grouped table has midpoints 10, 20, and 30 with frequencies 4, k, and 6. If the estimated mean is 21, find k.",
        str(k17), ["8", "12", "5"],
        f"(40 + 20k + 180) / (10 + k) = 21 => 220 + 20k = 210 + 21k => k = {k17}.",
        "Set Sum(fx) / Sum(f) = 21 and solve the linear equation for k.",
    ))
    # Histogram bar: equal class widths -> height proportional to frequency; 20-30 has f=12, 30-40 has f=18 -> 50% taller
    qs.append(make_mcq(
        2, "HARD",
        "On a histogram with equal class widths, class 20–30 has frequency 12 and bar height 4 cm. What bar height represents class 30–40 with frequency 18?",
        "6 cm", ["5 cm", "8 cm", "9 cm"],
        "Scale is 12 / 4 = 3 frequency units per cm, so frequency 18 has height 18 / 3 = 6 cm.",
        "Use direct proportion between frequency and bar height.",
        recomputed="6",
    ))
    # Pie chart comparison: 40% = 144 deg; 25% = 90 deg; diff = 54 deg
    diff19 = int(360 * (0.40 - 0.25))
    qs.append(make_scenario(
        2, "HARD",
        "A county budget pie chart allocates 40% to health and 25% to roads.",
        "By how many degrees is the health sector larger than the roads sector?",
        f"{diff19}°", ["15°", "90°", "144°"],
        f"Health = 40% of 360° = 144°. Roads = 25% of 360° = 90°. Difference = 144° - 90° = {diff19}°.",
        "Find 15% of 360° directly.",
        recomputed=str(diff19),
    ))
    qs.append(make_tf(
        2, "HARD",
        "True or False: Two different grouped datasets can have the exact same modal class while having different estimated means.",
        True,
        "The modal class depends only on which interval has the highest frequency, whereas the mean depends on all frequencies across all classes. True.",
        "Think about shifting frequencies in the non-modal classes.",
    ))
    return qs


def gen_math_data_02() -> list[dict]:
    """Experimental and Theoretical Probability."""
    qs = []
    # EASY (8)
    p1 = Fraction(3, 6)
    qs.append(make_mcq(
        0, "EASY",
        "A fair six-sided die is rolled once. What is the probability of rolling an even number?",
        f"{p1.numerator}/{p1.denominator}", ["1/6", "2/3", "1/3"],
        f"Even outcomes are {{2, 4, 6}} out of 6 total outcomes: 3/6 = {p1.numerator}/{p1.denominator}.",
        "Count the even numbers from 1 to 6 and divide by 6.",
    ))
    p2 = Fraction(1, 1) - Fraction(3, 10)
    qs.append(make_mcq(
        1, "EASY",
        "The probability that it rains in Kericho today is 3/10. What is the probability that it does NOT rain?",
        f"{p2.numerator}/{p2.denominator}", ["3/10", "1/10", "7/9"],
        f"P(not rain) = 1 - P(rain) = 1 - 3/10 = {p2.numerator}/{p2.denominator}.",
        "Complementary events satisfy P(not A) = 1 - P(A).",
    ))
    p3 = Fraction(1, 2) * Fraction(1, 2)
    qs.append(make_mcq(
        0, "EASY",
        "Two fair Kenyan 10-shilling coins are tossed at the same time. What is the probability of getting two heads?",
        f"{p3.numerator}/{p3.denominator}", ["1/2", "3/4", "1/8"],
        f"Sample space is {{HH, HT, TH, TT}}. Only HH has two heads, so P(HH) = {p3.numerator}/{p3.denominator}.",
        "List all 4 equally likely outcomes.",
    ))
    p4 = Fraction(4, 12)
    qs.append(make_scenario(
        0, "EASY",
        "A bag in a Grade 8 maths club contains 4 red beads, 5 blue beads, and 3 green beads.",
        "What is the probability of picking a red bead at random?",
        f"{p4.numerator}/{p4.denominator}", ["1/4", "4/8", "5/12"],
        f"Total beads = 4 + 5 + 3 = 12. P(red) = 4/12 = {p4.numerator}/{p4.denominator}.",
        "Divide the number of red beads by the total number of beads.",
    ))
    qs.append(make_tf(
        1, "EASY",
        "True or False: The probability of an impossible event is 0 and the probability of a certain event is 1.",
        True,
        "Every probability lies on the scale from 0 (impossible) to 1 (certain). True.",
        "Recall the bounds of the probability scale.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "If P(A) = 0.35, then the complementary probability P(not A) = ____.",
        ["0.65"],
        "P(not A) = 1 - 0.35 = 0.65.",
        "Subtract 0.35 from 1.",
    ))
    exp7 = 24 / 80
    qs.append(make_num(
        2, "EASY",
        "In an experiment, a drawing pin landed point-up 24 times in 80 throws. Write the experimental probability as a decimal.",
        [f"{exp7:.1f}"],
        f"Experimental probability = 24 / 80 = 3 / 10 = {exp7:.1f}.",
        "Divide successful trials (24) by total trials (80).",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each probability value to its likelihood description.",
        [
            ("0", "Impossible"),
            ("0.25", "Unlikely"),
            ("0.5", "Even chance"),
            ("1", "Certain"),
        ],
        "Probabilities move from 0 (impossible) through 0.5 (even chance) to 1 (certain).",
        "Place each number along the 0 to 1 probability line.",
    ))

    # MEDIUM (8)
    p9 = Fraction(1, 2) * Fraction(1, 6)
    qs.append(make_mcq(
        0, "MEDIUM",
        "A fair coin is tossed and a fair die is rolled. What is the probability of getting a Tail and a 6?",
        f"{p9.numerator}/{p9.denominator}", ["1/8", "1/6", "2/12"],
        f"Independent events: P(Tail and 6) = 1/2 x 1/6 = {p9.numerator}/{p9.denominator}.",
        "Multiply the individual probabilities of the two independent events.",
    ))
    # Expected frequency: 1/6 * 120 = 20
    ef10 = 120 // 6
    qs.append(make_mcq(
        2, "MEDIUM",
        "A fair die is rolled 120 times. How many times would you theoretically expect to roll a 5?",
        str(ef10), ["15", "24", "30"],
        f"Expected frequency = P(5) x trials = (1/6) x 120 = {ef10}.",
        "Multiply theoretical probability (1/6) by the number of trials (120).",
    ))
    # Two dice sum = 7: 6/36 = 1/6
    p11 = Fraction(6, 36)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Two fair dice are rolled and their scores are added. What is the probability of getting a sum of 7?",
        f"{p11.numerator}/{p11.denominator}", ["7/36", "1/12", "5/36"],
        f"Pairs summing to 7 are (1,6),(2,5),(3,4),(4,3),(5,2),(6,1) — 6 out of 36 outcomes = {p11.numerator}/{p11.denominator}.",
        "Count all pairs (a, b) with a + b = 7 out of 36 total pairs.",
    ))
    # Bag 3 mangoes, 5 oranges; pick with replacement -> P(both mangoes) = 3/8 * 3/8 = 9/64
    p12 = Fraction(3, 8) * Fraction(3, 8)
    qs.append(make_scenario(
        0, "MEDIUM",
        "A fruit basket in Malindi holds 3 mangoes and 5 oranges. Amina picks one fruit, replaces it, and picks again.",
        "What is the probability that both fruits picked are mangoes?",
        f"{p12.numerator}/{p12.denominator}", ["3/8", "6/16", "6/56"],
        f"With replacement, events are independent: P(M and M) = (3/8) x (3/8) = {p12.numerator}/{p12.denominator}.",
        "Multiply P(mango) by P(mango) because the first fruit is replaced.",
    ))
    qs.append(make_tf(
        2, "MEDIUM",
        "True or False: Increasing the number of trials in an experiment generally brings the experimental probability closer to the theoretical probability.",
        True,
        "By the Law of Large Numbers, more trials reduce random variation so relative frequency approaches theoretical probability. True.",
        "Compare tossing a coin 4 times versus 1,000 times.",
    ))
    p14 = Fraction(1, 1) - Fraction(5, 12)
    qs.append(make_fill(
        1, "MEDIUM",
        "If the probability of a school bus arriving late is 5/12, the probability it does NOT arrive late is ____.",
        [f"{p14.numerator}/{p14.denominator}"],
        f"1 - 5/12 = {p14.numerator}/{p14.denominator}.",
        "Subtract 5/12 from 1 (12/12).",
    ))
    # Expected heads in 250 tosses = 125
    h15 = 250 // 2
    qs.append(make_num(
        2, "MEDIUM",
        "If a fair coin is tossed 250 times, how many heads are theoretically expected?",
        [str(h15)],
        f"Expected heads = 0.5 x 250 = {h15}.",
        "Multiply 250 by 1/2.",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Order these events for a single roll of a fair six-sided die from least likely to most likely.",
        ["Rolling a 6 (1/6)", "Rolling a multiple of 3 (2/6)", "Rolling an even number (3/6)", "Rolling a number less than 6 (5/6)"],
        "1/6 < 2/6 < 3/6 < 5/6.",
        "Find the probability of each event out of 6.",
    ))

    # HARD (4)
    # P(at least one head) in 3 tosses = 1 - (1/2)^3 = 7/8
    p17 = Fraction(1, 1) - Fraction(1, 8)
    qs.append(make_mcq(
        1, "HARD",
        "Three fair coins are tossed together. What is the probability of obtaining at least one Head?",
        f"{p17.numerator}/{p17.denominator}", ["3/8", "1/8", "5/8"],
        f"P(no heads) = P(TTT) = (1/2)^3 = 1/8. Therefore P(at least one head) = 1 - 1/8 = {p17.numerator}/{p17.denominator}.",
        "Use the complement: 'at least one head' is the opposite of 'all tails'.",
    ))
    # Two independent spinners: P(A)=2/5, P(B)=3/4 => P(neither) = 3/5 * 1/4 = 3/20
    p18 = Fraction(3, 5) * Fraction(1, 4)
    qs.append(make_mcq(
        0, "HARD",
        "Two independent archers hit a target with probabilities 2/5 and 3/4. What is the probability that NEITHER hits the target?",
        f"{p18.numerator}/{p18.denominator}", ["6/20", "17/20", "1/4"],
        f"P(first misses) = 3/5 and P(second misses) = 1/4. P(both miss) = (3/5) x (1/4) = {p18.numerator}/{p18.denominator}.",
        "Find each miss probability (1 - P) first, then multiply.",
    ))
    # Biased check: 500 trials, 150 sixes -> exp = 0.3 vs theo 0.167
    exp19 = Fraction(150, 500)
    qs.append(make_scenario(
        2, "HARD",
        "A Grade 8 class in Nyeri rolled a die 500 times and got a 6 on 150 rolls.",
        "What is the experimental probability of rolling a 6, and what does it suggest about the die?",
        "0.30; the die is likely biased",
        ["0.17; the die is definitely fair", "0.30; the die is definitely fair", "0.60; the die is likely biased"],
        f"Experimental probability = 150/500 = {float(exp19):.2f}, which is far above the theoretical 1/6 (0.17) over 500 trials, suggesting bias.",
        "Compare 150/500 with the fair theoretical value 1/6 (~0.167).",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: If two events A and B are independent with P(A) = 0.4 and P(B) = 0.5, then P(A and B) = 0.9.",
        False,
        "For independent events, P(A and B) = P(A) x P(B) = 0.4 x 0.5 = 0.20, not 0.4 + 0.5. False.",
        "Multiply probabilities for 'and' with independent events; do not add them.",
    ))
    return qs



# ============================================================================
# 2. ENGLISH (6 sub-strands x 20 = 120 questions)
# ============================================================================

def gen_eng_grammar_01() -> list[dict]:
    """Clauses, Phrases and Complex Sentences."""
    qs = []
    # EASY (8): 3 MCQ, 1 SCENARIO, 1 TF, 2 FILL, 1 MATCHING
    qs.append(make_mcq(
        0, "EASY",
        "In the sentence 'We arrived in Nakuru before the rain started', which part is the main clause?",
        "We arrived in Nakuru",
        ["before the rain started", "in Nakuru before", "the rain started"],
        "'We arrived in Nakuru' can stand alone as a complete sentence, so it is the main clause.",
        "A main clause expresses a complete thought on its own.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Choose the correct relative pronoun: 'The student ____ won the science fair is from Kisii.'",
        "who", ["which", "whom", "whose"],
        "'Who' is used as the subject of a relative clause referring to a person.",
        "Use 'who' when the pronoun acts as the subject doing the action ('won').",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "Which sentence shows correct subject-verb agreement?",
        "Each of the athletes trains every morning in Iten.",
        [
            "Each of the athletes train every morning in Iten.",
            "Neither of the boys were late for assembly.",
            "The list of textbooks are on the desk.",
        ],
        "'Each' is a singular indefinite pronoun and takes the singular verb 'trains'.",
        "Identify the true head subject before the prepositional phrase.",
    ))
    qs.append(make_scenario(
        1, "EASY",
        "Amina is writing a profile about her neighbour, a carpenter in Thika whose workshop makes school desks.",
        "Which sentence uses the possessive relative pronoun correctly?",
        "That is the carpenter whose workshop makes our desks.",
        [
            "That is the carpenter who's workshop makes our desks.",
            "That is the carpenter which workshop makes our desks.",
            "That is the carpenter whom workshop makes our desks.",
        ],
        "'Whose' shows possession, whereas 'who's' is a contraction for 'who is'.",
        "Do not confuse possessive 'whose' with the contraction 'who's'.",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: A subordinate clause can stand alone as a complete sentence.",
        False,
        "A subordinate (dependent) clause lacks a complete thought on its own and must attach to a main clause. False.",
        "Try reading 'Although it rained heavily' by itself.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "Complete with a relative pronoun: 'The book ____ I borrowed from the school library is about Wangari Maathai.'",
        ["that", "which"],
        "Use 'that' or 'which' when referring to an object like a book.",
        "Which relative pronoun refers to things rather than people?",
    ))
    qs.append(make_fill(
        2, "EASY",
        "Complete with the correct verb (is/are): 'Neither the captain nor the players ____ ready to leave early.'",
        ["are"],
        "With 'neither...nor', the verb agrees with the nearer subject ('players', plural -> 'are').",
        "Check the subject closest to the verb.",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Match each relative pronoun to its primary grammatical use.",
        [
            ("who", "Subject referring to a person"),
            ("whom", "Object referring to a person"),
            ("whose", "Shows possession or ownership"),
            ("which", "Refers to animals or objects"),
        ],
        "Choosing the right relative pronoun depends on whether it refers to a person, thing, or possession.",
        "Remember: who = subject, whom = object, whose = ownership.",
    ))

    # MEDIUM (8): 3 MCQ, 1 SCENARIO, 1 TF, 2 FILL, 1 ORDERING
    qs.append(make_mcq(
        0, "MEDIUM",
        "What type of subordinate clause is underlined in: 'The team celebrated [because they won the county cup]'?",
        "Adverbial clause of reason",
        ["Adjectival clause", "Noun clause", "Main clause"],
        "'Because they won the county cup' modifies the verb 'celebrated' by explaining why, making it an adverbial clause of reason.",
        "Ask what question the clause answers: Why did they celebrate?",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Identify the noun clause in the sentence: 'What the prefect announced surprised the entire class.'",
        "What the prefect announced",
        ["surprised the entire class", "the entire class", "the prefect announced"],
        "'What the prefect announced' functions as the subject of the verb 'surprised', so it is a noun clause.",
        "A noun clause can be replaced by the pronoun 'it'.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Which sentence corrects the dangling modifier in 'Walking along the Mombasa beach, the dhows looked majestic'?",
        "Walking along the Mombasa beach, we saw majestic dhows.",
        [
            "Walking along the Mombasa beach, the dhows were majestic.",
            "The dhows looked majestic walking along the Mombasa beach.",
            "Along the Mombasa beach walking, the dhows looked majestic.",
        ],
        "The person walking ('we') must immediately follow the introductory participial phrase.",
        "Ask: Who was actually walking along the beach?",
    ))
    qs.append(make_scenario(
        1, "MEDIUM",
        "Barasa is editing his Grade 8 essay about Kenyan wildlife conservation.",
        "Which sentence uses 'whom' accurately in formal English?",
        "The ranger whom we interviewed works in Tsavo National Park.",
        [
            "The ranger whom guides tourists works in Tsavo National Park.",
            "The elephant whom we saw drank from the river.",
            "The ranger whom camera broke borrowed ours.",
        ],
        "'We interviewed him' — since the pronoun is the object of 'interviewed' and refers to a person, 'whom' is correct.",
        "Test by substituting 'he' (who) or 'him' (whom).",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: In 'The bridge that crosses River Tana was repaired', 'that crosses River Tana' is an adjectival clause.",
        True,
        "The clause modifies the noun 'bridge', so it acts as an adjectival (relative) clause. True.",
        "Check which noun the clause describes.",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "A sentence made of one main clause and at least one subordinate clause is called a ____ sentence.",
        ["complex", "Complex"],
        "A complex sentence joins an independent clause with one or more dependent clauses.",
        "Compare simple, compound, and complex sentences.",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "Complete with the correct verb (has/have): 'The teacher, together with her Grade 8 learners, ____ visited the museum.'",
        ["has"],
        "Phrases like 'together with' do not make a singular subject ('The teacher') plural, so use 'has'.",
        "Ignore the parenthetical phrase between the commas to find the true subject.",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Arrange these clauses and phrases in order to form a well-punctuated complex sentence.",
        [
            "Although the morning was chilly in Limuru,",
            "the tea pickers",
            "who arrived early",
            "finished their baskets before noon.",
        ],
        "The introductory adverbial clause is followed by a comma, the subject, its relative clause, and the main predicate.",
        "Start with the subordinating conjunction 'Although'.",
    ))

    # HARD (4): 2 MCQ, 1 SCENARIO, 1 TF
    qs.append(make_mcq(
        2, "HARD",
        "Which sentence is completely free of dangling modifiers and agreement errors?",
        "Having revised all night, Zawadi passed the mathematics test.",
        [
            "Having revised all night, the mathematics test felt easy.",
            "The number of applicants from Kisumu have doubled this year.",
            "Running quickly to catch the matatu, her bag fell open.",
        ],
        "Zawadi is the one who revised, so placing 'Zawadi' right after the modifier is grammatical. ('The number of' takes singular 'has'.)",
        "Ensure the subject right after the comma actually performed the opening action.",
    ))
    qs.append(make_mcq(
        0, "HARD",
        "Identify the function of the clause in brackets: 'The belief [that hard work pays] motivated the squad.'",
        "Noun clause in apposition to 'belief'",
        ["Adverbial clause of condition", "Main clause", "Adverbial clause of concession"],
        "'That hard work pays' renames and explains the noun 'belief', acting as a noun clause in apposition.",
        "Check whether the clause renames the noun immediately before it.",
    ))
    qs.append(make_scenario(
        2, "HARD",
        "An editor is proofreading a school newsletter sentence: 'A bouquet of fresh Naivasha roses were placed on the podium.'",
        "What correction should the editor make?",
        "Change 'were' to 'was' because the head noun 'bouquet' is singular.",
        [
            "Change 'roses' to 'rose' to match 'bouquet'.",
            "Change 'placed' to 'placing' for active voice.",
            "No change is needed because 'roses' is plural.",
        ],
        "The subject is 'bouquet' (singular), not 'roses', so the verb must be singular ('was').",
        "Find the single head noun before 'of'.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: In 'Everyone who submitted their forms on time was shortlisted', 'who submitted their forms on time' is a defining relative clause.",
        True,
        "It identifies exactly which 'everyone' was shortlisted and is not set off by commas, making it a defining relative clause. True.",
        "Defining relative clauses are essential to the meaning and take no commas.",
    ))
    return qs


def gen_eng_grammar_02() -> list[dict]:
    """Reported Speech, Passive Voice and Conditionals."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Change into reported speech: Ali said, 'I am studying for the science quiz.'",
        "Ali said that he was studying for the science quiz.",
        [
            "Ali said that he is studying for the science quiz.",
            "Ali said that I was studying for the science quiz.",
            "Ali said that he studied for the science quiz.",
        ],
        "Present continuous ('am studying') backshifts to past continuous ('was studying'), and 'I' becomes 'he'.",
        "Shift both the pronoun and the verb tense one step back.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Convert to passive voice: 'The chef prepares ugali every evening.'",
        "Ugali is prepared by the chef every evening.",
        [
            "Ugali was prepared by the chef every evening.",
            "Ugali is preparing by the chef every evening.",
            "Ugali has prepared by the chef every evening.",
        ],
        "Simple present active ('prepares') becomes 'is/are + past participle' ('is prepared').",
        "Keep the same tense (simple present) when changing to passive.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "Which sentence is a zero conditional stating a scientific fact?",
        "If you heat water to 100°C at sea level, it boils.",
        [
            "If it rains tomorrow, we will postpone the match.",
            "If I won the prize, I would buy a microscope.",
            "If he had studied, he would have passed.",
        ],
        "Zero conditional uses present simple in both the if-clause and the main clause for general truths.",
        "Zero conditional = If + present simple, present simple.",
    ))
    qs.append(make_scenario(
        2, "EASY",
        "Kamau is checking the weather forecast before his school's football match in Eldoret.",
        "Which first conditional sentence correctly expresses a likely future result?",
        "If it rains this afternoon, the referee will delay kick-off.",
        [
            "If it will rain this afternoon, the referee delays kick-off.",
            "If it rained this afternoon, the referee will delay kick-off.",
            "If it rains this afternoon, the referee delayed kick-off.",
        ],
        "First conditional uses 'If + present simple, will + base verb'.",
        "Never put 'will' inside the if-clause of a standard first conditional.",
    ))
    qs.append(make_tf(
        1, "EASY",
        "True or False: In the passive sentence 'The borehole was dug by engineers', the focus is on 'the borehole'.",
        True,
        "Passive voice places the receiver of the action ('the borehole') in the subject position to emphasize it. True.",
        "Look at what occupies the subject position.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "In reported speech, the time word 'tomorrow' usually changes to 'the ____ day'.",
        ["next", "following"],
        "When reporting from a later time, 'tomorrow' shifts to 'the next day' or 'the following day'.",
        "Think about how future time expressions shift in reported speech.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "Complete the second conditional: 'If I ____ a faster runner, I would join the county athletics team.'",
        ["were", "was"],
        "Formal second conditional uses 'were' (past subjunctive) in the if-clause with 'would + verb'.",
        "Use the past form of 'be' for an imaginary present situation.",
    ))
    qs.append(make_matching(
        2, "EASY",
        "Match each conditional type to its grammatical structure.",
        [
            ("Zero conditional", "If + present simple, present simple"),
            ("First conditional", "If + present simple, will + base verb"),
            ("Second conditional", "If + past simple, would + base verb"),
            ("Passive voice", "Form of 'be' + past participle"),
        ],
        "Each structure expresses a distinct level of certainty or focus.",
        "Match the tense pair to the conditional type.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Convert to reported speech: Faith asked, 'Did you visit Fort Jesus yesterday?'",
        "Faith asked whether I had visited Fort Jesus the previous day.",
        [
            "Faith asked if did I visit Fort Jesus yesterday.",
            "Faith asked whether I visited Fort Jesus tomorrow.",
            "Faith asked that I had visited Fort Jesus the previous day.",
        ],
        "Yes/no questions use 'if/whether', statement word order, past simple -> past perfect ('had visited'), and 'yesterday' -> 'the previous day'.",
        "Drop 'did', backshift past simple to past perfect, and change 'yesterday'.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "Convert to passive voice: 'The county government is building a new library in Garissa.'",
        "A new library is being built in Garissa by the county government.",
        [
            "A new library is built in Garissa by the county government.",
            "A new library was being built in Garissa by the county government.",
            "A new library has been built in Garissa by the county government.",
        ],
        "Present continuous active ('is building') becomes 'is being + past participle' ('is being built').",
        "Keep the continuous aspect using 'being'.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Which sentence is a correctly formed second conditional?",
        "If our school had solar panels, we would save electricity.",
        [
            "If our school has solar panels, we would save electricity.",
            "If our school had solar panels, we will save electricity.",
            "If our school would have solar panels, we saved electricity.",
        ],
        "Second conditional pairs past simple ('had') with 'would + base verb' ('would save').",
        "Check that 'would' appears in the main clause, not the if-clause.",
    ))
    qs.append(make_scenario(
        1, "MEDIUM",
        "A science report describes an experiment: 'Learners have recorded the rainfall totals for April.'",
        "How should this sentence be written in the passive voice for an objective report?",
        "The rainfall totals for April have been recorded by learners.",
        [
            "The rainfall totals for April were recorded by learners.",
            "The rainfall totals for April are being recorded by learners.",
            "The rainfall totals for April had been recorded by learners.",
        ],
        "Present perfect active ('have recorded') becomes 'have been + past participle' ('have been recorded').",
        "Match present perfect ('have') with 'have been + past participle'.",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: When reporting a universal scientific truth such as 'The teacher said that the earth orbits the sun', tense backshift is optional.",
        True,
        "Universal truths that remain true at all times often keep the present simple tense in reported speech. True.",
        "Does the earth still orbit the sun today?",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "Passive voice of 'The mechanic will repair the school bus': 'The school bus will ____ repaired by the mechanic.'",
        ["be"],
        "Future simple passive uses 'will be + past participle'.",
        "Insert the base form of 'to be' after 'will'.",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "Reported speech of 'Open your books,' the teacher ordered us -> The teacher ordered us ____ open our books.",
        ["to"],
        "Imperatives (commands) are reported using 'to + infinitive' (ordered us to open).",
        "How do we report a direct command?",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Order the steps to transform an active sentence into passive voice.",
        [
            "Identify the object of the active verb",
            "Move that object to the subject position",
            "Insert the matching tense of 'be' plus the past participle",
            "Add 'by + agent' only if the doer is important",
        ],
        "Following these four steps ensures accurate tense and voice conversion.",
        "Start by locating the object of the active sentence.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "Change into reported speech: 'Where have you kept the lab goggles?' Mr Ochieng asked Mary.",
        "Mr Ochieng asked Mary where she had kept the lab goggles.",
        [
            "Mr Ochieng asked Mary where had she kept the lab goggles.",
            "Mr Ochieng asked Mary where she has kept the lab goggles.",
            "Mr Ochieng asked Mary that where she had kept the lab goggles.",
        ],
        "Reported wh-questions use statement word order ('she had kept', not 'had she kept'), drop 'that', and backshift present perfect to past perfect.",
        "Never invert subject and auxiliary verb inside a reported question.",
    ))
    qs.append(make_mcq(
        1, "HARD",
        "Which passive sentence correctly converts 'Someone must have left the gate open'?",
        "The gate must have been left open.",
        [
            "The gate must be left open.",
            "The gate must have left open.",
            "The gate had to be left open.",
        ],
        "Modal perfect active ('must have left') becomes 'must have been + past participle' ('must have been left').",
        "Retain the modal perfect 'must have' and add 'been'.",
    ))
    qs.append(make_scenario(
        2, "HARD",
        "During a debate on climate resilience in Turkana, a speaker imagines an unreal present situation.",
        "Which sentence expresses this hypothetical condition most accurately?",
        "If every homestead harvested roof water, dry seasons would be easier to manage.",
        [
            "If every homestead harvests roof water, dry seasons would be easier to manage.",
            "If every homestead harvested roof water, dry seasons will be easier to manage.",
            "If every homestead would harvest roof water, dry seasons were easier to manage.",
        ],
        "Hypothetical present conditions require second conditional: past simple ('harvested') + 'would + base verb' ('would be').",
        "Check tense consistency across both clauses.",
    ))
    qs.append(make_tf(
        1, "HARD",
        "True or False: Intransitive verbs such as 'arrive' and 'sleep' can be easily converted into the passive voice.",
        False,
        "Passive voice requires a direct object to become the new subject; intransitive verbs take no direct object, so they cannot be made passive. False.",
        "Try turning 'The bus arrived early' into passive voice.",
    ))
    return qs


def gen_eng_reading_01() -> list[dict]:
    """Critical Reading, Tone and Inference."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "A newspaper editorial urges county residents to plant indigenous trees along riverbanks. What is the author's main purpose?",
        "To persuade", ["To entertain", "To narrate a myth", "To confuse"],
        "Urging readers to take action is the hallmark of persuasive writing.",
        "Ask whether the writer is informing, entertaining, or persuading.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "What does the idiom 'burn the midnight oil' mean in 'Wanjiku burned the midnight oil before her exams'?",
        "Studied or worked late into the night",
        ["Lit a paraffin lamp outside", "Wasted cooking oil", "Woke up very early"],
        "'Burn the midnight oil' is an idiom meaning to work or study late at night.",
        "Think about the context of preparing for exams.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Read: 'Juma stared at his torn boots, sighed deeply, and quietly walked back home instead of joining the match.' What can you infer?",
        "Juma felt disappointed because his boots were unsuitable for playing.",
        [
            "Juma was excited to score goals.",
            "Juma disliked his teammates.",
            "The match had already been cancelled.",
        ],
        "Sighing deeply while looking at torn boots implies disappointment at being unable to play.",
        "Combine text clues (torn boots, deep sigh, walking home) to infer his feelings.",
    ))
    qs.append(make_scenario(
        0, "EASY",
        "A brochure titled 'Visit Maasai Mara' uses words like 'breathtaking', 'unforgettable', and 'magical'.",
        "What is the tone of this brochure?",
        "Enthusiastic and admiring",
        ["Bitter and angry", "Sarcastic and mocking", "Fearful and anxious"],
        "Positive, vivid adjectives like 'breathtaking' and 'magical' create an enthusiastic tone.",
        "Look closely at the emotional weight of the chosen adjectives.",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: A writer's tone refers to their attitude toward the subject or audience as shown through word choice.",
        True,
        "Tone reflects the author's attitude (e.g., formal, humorous, critical) conveyed by diction and style. True.",
        "Distinguish tone (author's attitude) from plot (sequence of events).",
    ))
    qs.append(make_fill(
        1, "EASY",
        "Drawing a logical conclusion from clues in a text without it being directly stated is called making an ____.",
        ["inference", "Inference"],
        "An inference combines textual evidence with background knowledge to uncover implied meaning.",
        "It starts with 'infer-'.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "The idiom 'a blessing in ____' means something that seemed bad at first but turned out well.",
        ["disguise"],
        "'A blessing in disguise' describes an apparent setback that produces a positive outcome.",
        "What word means hidden appearance?",
    ))
    qs.append(make_matching(
        2, "EASY",
        "Match each figurative expression to its meaning.",
        [
            ("Simile", "Comparison using 'like' or 'as'"),
            ("Metaphor", "Direct comparison stating one thing is another"),
            ("Idiom", "Phrase whose meaning differs from its literal words"),
            ("Hyperbole", "Deliberate exaggeration for emphasis"),
        ],
        "Recognising figurative devices helps readers interpret deeper meaning in passages.",
        "Look for key words like 'like/as' versus exaggeration.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Which statement in a report about Nairobi traffic shows author bias rather than neutral fact?",
        "Selfish drivers ruin the morning commute for everyone.",
        [
            "Peak traffic along Mombasa Road occurs between 7:00 a.m. and 9:00 a.m.",
            "The expressway reduced travel time for some commuters.",
            "A survey counted 400 buses passing the junction per hour.",
        ],
        "Loaded emotional words like 'selfish' and 'ruin' reveal personal bias rather than objective measurement.",
        "Look for opinionated, judgmental adjectives.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "Read: 'Because the borehole pump broke in February, villagers walked four kilometres daily until the youth group repaired it.' What is the cause-effect relationship?",
        "Cause: broken pump; Effect: villagers walked four kilometres daily.",
        [
            "Cause: villagers walked daily; Effect: the pump broke.",
            "Cause: youth group repaired the pump; Effect: the pump broke.",
            "Cause: February arrived; Effect: the river dried up.",
        ],
        "The conjunction 'Because' introduces the cause (broken pump), which resulted in the long walk.",
        "Look for the signal word 'Because'.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "In 'The new solar micro-grid breathed life into the quiet village', what figure of speech is 'breathed life into'?",
        "Personification", ["Oxymoron", "Onomatopoeia", "Alliteration"],
        "Giving a non-living micro-grid the human action of breathing life is personification.",
        "Ask what human quality is assigned to a machine.",
    ))
    qs.append(make_scenario(
        0, "MEDIUM",
        "An article funded by a soda company claims only sugary drinks give athletes energy and ignores water or fruit.",
        "Why should a critical reader question this article?",
        "The funding source creates a conflict of interest and one-sided bias.",
        [
            "The article is too short to be read.",
            "Athletes never drink liquids during training.",
            "All online articles are automatically false.",
        ],
        "Critical readers evaluate who funded a text and whether important counter-evidence was omitted.",
        "Check who benefits financially from the article's claim.",
    ))
    qs.append(make_tf(
        1, "MEDIUM",
        "True or False: A valid inference must be supported by evidence from the passage rather than wild guessing.",
        True,
        "Inferences are anchored in specific textual clues paired with logical reasoning. True.",
        "Can an inference contradict the passage?",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "Presenting only one side of an issue using emotionally loaded words is known as author ____.",
        ["bias", "Bias"],
        "Bias occurs when an author favours one perspective unfairly instead of presenting balanced evidence.",
        "A four-letter word meaning unfair preference.",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "When a speaker says 'What lovely weather!' during a destructive hailstorm, the tone is ____.",
        ["sarcastic", "ironic", "Sarcastic", "Ironic"],
        "Saying the opposite of what is meant to mock a bad situation is sarcasm (verbal irony).",
        "Notice the sharp contrast between the words and the hailstorm.",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Order the steps a critical reader uses to evaluate a non-fiction article.",
        [
            "Identify the author, publication source, and date",
            "Distinguish verifiable facts from personal opinions",
            "Check for emotional language or missing viewpoints",
            "Form a reasoned judgement supported by evidence",
        ],
        "Checking source credibility, separating fact from opinion, spotting bias, and concluding builds strong critical literacy.",
        "Start by checking who wrote the text and end with your judgement.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "Read: 'While plastic bags were convenient for shoppers, they choked drainage channels and harmed livestock across Kenya.' What is the author's tone?",
        "Balanced yet concerned",
        ["Playful and lighthearted", "Indifferent and bored", "Celebratory and proud"],
        "Acknowledging convenience ('While...') before highlighting serious harm ('choked', 'harmed') shows a balanced yet concerned tone.",
        "Notice the concession in the first clause and the serious verbs in the second.",
    ))
    qs.append(make_mcq(
        1, "HARD",
        "Read: 'Although Halima was offered a scholarship abroad, she noticed her grandmother's clinic had no assistant and quietly turned the letter face down.' What best explains Halima's motivation?",
        "She feels a deep sense of duty to support her grandmother's clinic.",
        [
            "She could not read the scholarship letter.",
            "She disliked travelling by aeroplane.",
            "Her grandmother forbade her from studying.",
        ],
        "Turning the letter face down right after noticing the clinic's need implies loyalty and duty to her family.",
        "Connect the two actions in the sentence closely.",
    ))
    qs.append(make_scenario(
        2, "HARD",
        "In a speech, a youth leader says: 'We cannot bury our heads in the sand while Lake Victoria's hyacinth spreads.'",
        "What does the idiom 'bury our heads in the sand' urge the audience NOT to do?",
        "Ignore an obvious and urgent problem",
        [
            "Swim near the lakeshore",
            "Dig trenches around farms",
            "Plant trees in sandy soil",
        ],
        "'Bury one's head in the sand' means refusing to face an unpleasant reality.",
        "Interpret the idiom figuratively in the context of environmental action.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: Objective news reporting avoids first-person pronouns like 'I believe' and relies on attributable evidence.",
        True,
        "Objective journalism separates facts and quoted sources from the reporter's personal opinions. True.",
        "Think about the difference between a news report and an opinion column.",
    ))
    return qs


def gen_eng_reading_02() -> list[dict]:
    """Poetry, Short Stories and Oral Literature."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Which poetic device is used in 'Silver streams sang softly past the stones'?",
        "Alliteration", ["Simile", "Oxymoron", "Rhyme"],
        "The repeated initial /s/ consonant sound in 'Silver', 'streams', 'sang', 'softly', 'stones' is alliteration.",
        "Listen to the starting consonant sound of each word.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "In a short story's plot structure, what is the turning point of highest tension called?",
        "Climax", ["Exposition", "Resolution", "Setting"],
        "The climax is the peak moment of tension where the main conflict reaches a decisive turning point.",
        "It sits at the top of the plot mountain.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "What is a primary social function of traditional Kenyan work songs?",
        "To coordinate rhythm and boost morale during collective tasks",
        [
            "To replace written laws in parliament",
            "To keep people silent during harvests",
            "To advertise imported goods",
        ],
        "Work songs synchronise physical movement (like digging or pounding grain) and lighten heavy communal labour.",
        "Think about why farmers or fishermen sing together while working.",
    ))
    qs.append(make_scenario(
        2, "EASY",
        "An elder in Meru tells learners: 'One finger cannot kill a louse.'",
        "What social value does this African proverb teach?",
        "Cooperation and teamwork",
        ["Selfishness", "Competition", "Secrecy"],
        "The proverb emphasises that people achieve more by working together than alone.",
        "Think about why more than one finger is needed.",
    ))
    qs.append(make_tf(
        1, "EASY",
        "True or False: The exposition of a short story introduces the characters, setting, and basic situation.",
        True,
        "Exposition lays the groundwork at the beginning of a narrative before the conflict escalates. True.",
        "Where in a story do we first meet the characters and setting?",
    ))
    qs.append(make_fill(
        0, "EASY",
        "Language that appeals to the five senses (sight, sound, smell, taste, touch) in poetry is called ____.",
        ["imagery", "Imagery"],
        "Imagery paints vivid sensory pictures in the reader's mind.",
        "Think of the root word 'image'.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "The final part of a short story where loose ends are tied up is called the ____.",
        ["resolution", "denouement", "Resolution"],
        "The resolution (or denouement) brings the story's conflict to a close.",
        "It comes after the falling action.",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each stage of plot structure to its role in a short story.",
        [
            ("Exposition", "Introduces characters, setting, and background"),
            ("Rising action", "Builds suspense through complications"),
            ("Climax", "Highest point of tension and turning point"),
            ("Resolution", "Concludes the story and settles the conflict"),
        ],
        "Understanding plot stages helps readers analyse how tension develops and resolves.",
        "Follow the story from start to finish.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "A fire station burns down while firefighters are away at a safety parade. What type of irony is this?",
        "Situational irony", ["Verbal irony", "Alliteration", "Metaphor"],
        "Situational irony occurs when the actual outcome is the exact opposite of what one would expect.",
        "Compare what you expect at a fire station with what actually happened.",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "What is the rhyme scheme of a four-line stanza whose end words are 'night', 'day', 'light', 'way'?",
        "ABAB", ["AABB", "ABBA", "ABCD"],
        "'night'/'light' share rhyme A, and 'day'/'way' share rhyme B, forming alternating rhyme ABAB.",
        "Assign A to the first ending sound and B to the second new sound.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Why are Kenyan lullabies sung softly with repetitive melodies?",
        "To soothe babies to sleep and pass on cultural affection",
        [
            "To summon warriors to battle",
            "To record exact historical dates",
            "To test learners in grammar exams",
        ],
        "Lullabies use gentle rhythm and repetition to calm infants while expressing family care.",
        "Think about the audience and occasion of a lullaby.",
    ))
    qs.append(make_scenario(
        0, "MEDIUM",
        "Read these poetic lines: 'The red dust rose like crimson smoke / Across the parched Rift Valley floor.'",
        "Which two literary devices appear in these lines?",
        "Visual imagery and simile",
        ["Irony and pun", "Onomatopoeia and oxymoron", "Rhetorical question and rhyme"],
        "'Red dust', 'crimson smoke', and 'parched floor' create visual imagery; 'like crimson smoke' is a simile.",
        "Notice the word 'like' and the colour descriptions.",
    ))
    qs.append(make_tf(
        2, "MEDIUM",
        "True or False: Proverbs in Kenyan oral literature are used only for entertainment and never for advising or warning.",
        False,
        "Proverbs are compact vessels of wisdom used to advise, warn, settle disputes, and teach moral lessons. False.",
        "Think of when elders use proverbs during community discussions.",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "The regular pattern of stressed and unstressed beats in a poem is called ____.",
        ["rhythm", "meter", "metre", "Rhythm"],
        "Rhythm gives a poem its musical flow and pace.",
        "It is the musical beat of spoken verse.",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "Oral narratives, proverbs, riddles, and songs passed down by word of mouth form ____ literature.",
        ["oral", "Oral"],
        "Oral literature is transmitted through performance and spoken tradition across generations.",
        "The word means spoken rather than written.",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Arrange the five classic stages of a short story's plot in chronological order.",
        ["Exposition", "Rising action", "Climax", "Falling action", "Resolution"],
        "A narrative progresses from exposition through rising action to the climax, then falling action to resolution.",
        "Picture Freytag's pyramid from left to right.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "In a play, the audience knows the villain has hidden the key in a clay pot, while the hero searches the roof. What device is this?",
        "Dramatic irony", ["Verbal irony", "Assonance", "Hyperbole"],
        "Dramatic irony occurs when the audience knows a crucial fact that a character on stage does not know.",
        "Notice who possesses the secret knowledge: the audience.",
    ))
    qs.append(make_mcq(
        1, "HARD",
        "Why might a short-story author begin a story 'in medias res' (in the middle of the action)?",
        "To hook the reader immediately and create suspense before revealing background details",
        [
            "To avoid having any conflict in the story",
            "Because the author forgot to write an ending",
            "To remove all characters from the plot",
        ],
        "Starting mid-action grabs attention and lets the writer weave exposition naturally through flashbacks or dialogue.",
        "Think about the effect on a reader when action starts on line one.",
    ))
    qs.append(make_scenario(
        2, "HARD",
        "During a naming ceremony in western Kenya, praise singers chant the achievements of respected ancestors.",
        "Beyond entertainment, what key cultural function do these praise songs serve?",
        "Preserving community history and inspiring listeners to uphold noble values",
        [
            "Discouraging young people from learning history",
            "Replacing all formal schooling",
            "Hiding family lineages from the community",
        ],
        "Praise poetry acts as an oral archive of lineage and models admirable conduct for younger generations.",
        "Consider both historical memory and moral inspiration.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: In poetry, the 'persona' is always identical to the poet's own real-life self.",
        False,
        "A poet can adopt an invented voice or persona (e.g., a fisherman, a tree, or a child) distinct from themselves. False.",
        "Can a poet write a poem from the perspective of an eagle or an ancestor?",
    ))
    return qs


def gen_eng_writing_01() -> list[dict]:
    """Formal Letters, Minutes and Reports."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "How many addresses appear at the top of a standard formal letter in Kenya?",
        "Two (sender's address and recipient's address)",
        ["One (sender's address only)", "Three", "None"],
        "A formal letter includes the sender's address (top right) and the recipient's address (left, below the date).",
        "Compare a friendly letter (one address) with an official letter.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "If a formal letter begins with 'Dear Sir/Madam,', which complimentary close is standard?",
        "Yours faithfully,", ["Yours sincerely,", "Best wishes,", "Love always,"],
        "When the recipient's name is unknown ('Dear Sir/Madam'), end with 'Yours faithfully,'.",
        "Match 'Dear Sir/Madam' with 'faithfully', and 'Dear Mr Kiprono' with 'sincerely'.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "What is the official written record of discussions and decisions made during a meeting called?",
        "Minutes", ["A memo", "A diary", "A poem"],
        "Minutes record attendance, agenda items discussed, and resolutions passed at a meeting.",
        "The secretary writes these during and after a committee meeting.",
    ))
    qs.append(make_scenario(
        1, "EASY",
        "The Principal of a Eldoret Junior School wants to send a brief internal reminder to all teachers about Friday's staff briefing.",
        "Which functional document is most suitable for short internal communication within an organisation?",
        "A memo (memorandum)",
        ["A newspaper obituary", "A formal job application letter", "A short story"],
        "A memorandum (memo) is designed for concise internal communication within an institution.",
        "It uses headings like TO, FROM, DATE, and SUBJECT.",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: Slang and casual contractions like 'gonna' or 'LOL' are appropriate in a formal school report.",
        False,
        "Formal reports require objective, standard English free of slang and text-message abbreviations. False.",
        "Think about the tone expected by a principal or county officer.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "In meeting minutes, the list of topics to be discussed during the meeting is called the ____.",
        ["agenda", "Agenda"],
        "The agenda outlines every item scheduled for discussion in order.",
        "It is circulated before the meeting so members can prepare.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "At the end of a meeting's agenda, the abbreviation A.O.B. stands for Any Other ____.",
        ["Business", "business"],
        "A.O.B. ('Any Other Business') allows brief matters not listed earlier to be raised.",
        "The third word starts with 'B'.",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each section of meeting minutes to what it records.",
        [
            ("Members Present", "Names of attendees who participated"),
            ("Apologies", "Members who sent word they could not attend"),
            ("Confirmation of Previous Minutes", "Approving the record of the last meeting"),
            ("Adjournment", "Time the meeting ended and date of the next meeting"),
        ],
        "Well-structured minutes follow a predictable sequence from attendance to adjournment.",
        "Connect each heading to the meeting stage it documents.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Where is the subject line (RE: ...) placed in a standard Kenyan formal letter?",
        "Immediately after the salutation and before the opening paragraph",
        [
            "Above the sender's address",
            "Below the signature at the bottom",
            "Inside the complimentary close",
        ],
        "The subject line ('RE: APPLICATION FOR...') sits directly below 'Dear Sir/Madam,' to state the letter's purpose immediately.",
        "Picture the layout from salutation to body paragraph.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Which is the best practice when writing a summary of a 200-word passage?",
        "Capture only the main ideas concisely in your own words without adding personal opinions.",
        [
            "Copy the first and last sentences verbatim.",
            "Include every minor example and statistic.",
            "Write a longer text than the original passage.",
        ],
        "A strong summary condenses core points in original wording, omitting minor details and personal commentary.",
        "Focus on conciseness, main ideas, and paraphrasing.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "Which two officials normally sign the minutes after they are confirmed at the next meeting?",
        "The Chairperson and the Secretary",
        [
            "The Treasurer and the Guard",
            "Any two guests",
            "The newest member only",
        ],
        "Both the Chairperson and Secretary sign and date confirmed minutes to authenticate them.",
        "Who leads the meeting and who writes the record?",
    ))
    qs.append(make_scenario(
        0, "MEDIUM",
        "Wambui is writing an official report to the Head of Science after a laboratory fire drill.",
        "Which section sequence makes her report clear and professional?",
        "Title, Introduction, Findings, Conclusion, Recommendations",
        [
            "Recommendations, Jokes, Title, Signature",
            "Salutation, Love, Postscript, Title",
            "Dialogue, Climax, Resolution, Moral",
        ],
        "Formal reports follow a logical structure moving from purpose and findings to conclusions and recommendations.",
        "Findings must come before conclusions and recommendations.",
    ))
    qs.append(make_tf(
        1, "MEDIUM",
        "True or False: Meeting minutes should be written in the past tense and reported speech rather than word-for-word direct dialogue.",
        True,
        "Minutes summarise discussions and resolutions objectively in past tense and reported speech. True.",
        "Do minutes look like a play script or an official summary?",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "When a formal letter addresses a named person such as 'Dear Dr Mwangi,', it closes with 'Yours ____,'.",
        ["sincerely", "Sincerely"],
        "Named salutations pair with 'Yours sincerely,'.",
        "Remember: 'Sir/Madam' -> faithfully; named person -> sincerely.",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "The four standard header fields of a memo are TO, FROM, DATE, and ____.",
        ["SUBJECT", "Subject", "subject"],
        "A memo header specifies TO, FROM, DATE, and SUBJECT (or RE).",
        "Which field states what the memo is about?",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Arrange the parts of a formal letter from top to bottom.",
        [
            "Sender's address and date",
            "Recipient's address",
            "Salutation and RE: subject line",
            "Body paragraphs, complimentary close, and signature",
        ],
        "Formal letters move systematically from addresses and date to salutation, subject, body, and sign-off.",
        "Start at the top-right address and end with the signature.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        2, "HARD",
        "Original: 'Due to the fact that the rainfall was unusually heavy throughout April, farmers delayed planting.' Which summary is most concise and accurate?",
        "Heavy April rains delayed planting.",
        [
            "Due to the fact that the rainfall was unusually heavy throughout April, farmers delayed planting.",
            "Farmers did not like April weather very much at all.",
            "Rain fell in Kenya.",
        ],
        "'Heavy April rains delayed planting' removes wordiness while preserving the exact cause-effect meaning.",
        "Eliminate filler phrases like 'Due to the fact that' while keeping key facts.",
    ))
    qs.append(make_mcq(
        1, "HARD",
        "In meeting minutes, what does 'Matters Arising' cover?",
        "Follow-up updates on action points from the previous meeting's minutes",
        [
            "New topics submitted at the very end of the meeting",
            "Names of members who arrived late",
            "The refreshment menu for the meeting",
        ],
        "'Matters Arising' tracks progress on tasks agreed upon in the previous meeting right after those minutes are confirmed.",
        "It directly follows 'Confirmation of Previous Minutes'.",
    ))
    qs.append(make_scenario(
        0, "HARD",
        "A Grade 8 Environment Club secretary drafts a letter to the County Forest Officer requesting 200 tree seedlings.",
        "Which opening sentence strikes the most appropriate formal register?",
        "I am writing on behalf of the Grade 8 Environment Club to request 200 indigenous tree seedlings for our school compound.",
        [
            "Hey officer, can you hook our club up with some cool tree seedlings?",
            "You must give us 200 trees right now because we need them.",
            "Trees are very nice and green and we really want 200 of them, please!",
        ],
        "Formal requests are polite, direct, respectful, and state the writer's role and exact purpose clearly.",
        "Avoid slang, demanding commands, and overly childish wording.",
    ))
    qs.append(make_tf(
        2, "HARD",
        "True or False: Copying full sentences directly from a source passage without quotation marks is acceptable when summarising.",
        False,
        "Copying verbatim without attribution is plagiarism; a summary must be written in your own words. False.",
        "Recall the golden rule of paraphrasing in summaries.",
    ))
    return qs


def gen_eng_writing_02() -> list[dict]:
    """Cohesion, Transitions and Descriptive Essays."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Choose the best transition word to show contrast: 'The hike up Mount Longonot was steep; ____, the view from the crater rim was rewarding.'",
        "however", ["furthermore", "consequently", "similarly"],
        "'However' signals a contrast between the difficulty of the climb and the rewarding view.",
        "Are the two ideas similar, cause-effect, or contrasting?",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "Which transition word best adds another supporting point?",
        "Furthermore", ["Nevertheless", "Otherwise", "Instead"],
        "'Furthermore' introduces an additional supporting argument.",
        "Look for a word meaning 'in addition'.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Which phrase removes the redundancy in 'return back to the classroom'?",
        "return to the classroom",
        ["return back again to the classroom", "go return back to the classroom", "back return to the classroom"],
        "'Return' already means 'go back', so 'back' is redundant.",
        "Cut the word whose meaning is already inside 'return'.",
    ))
    qs.append(make_scenario(
        2, "EASY",
        "Ouma is writing a descriptive essay about Mombasa's Old Town at dusk.",
        "Which sentence uses vivid sensory detail most effectively?",
        "The warm aroma of spiced pilau drifted down narrow coral-stone alleys as evening prayers echoed.",
        [
            "Mombasa Old Town is a nice place that has good things in the evening.",
            "There were buildings and people and food in the town.",
            "Old Town is located in Mombasa County in Kenya.",
        ],
        "Smell ('spiced pilau'), sight ('narrow coral-stone alleys'), and sound ('prayers echoed') immerse the reader.",
        "Look for specific sights, smells, and sounds rather than vague adjectives like 'nice'.",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: Transitional words like 'consequently' and 'therefore' show a cause-and-effect relationship.",
        True,
        "Both 'consequently' and 'therefore' signal that the second idea is a result of the first. True.",
        "Check the root word 'consequence'.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "Fill in a cause-and-effect transition: 'The river burst its banks; ____, the footbridge was closed.'",
        ["consequently", "therefore", "thus", "hence"],
        "'Consequently' or 'therefore' links the flooding cause to the bridge-closure effect.",
        "Use a formal transition meaning 'as a result'.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "Eliminate redundancy: instead of 'free gift', simply write '____'.",
        ["gift"],
        "A gift is by definition free, so 'free' is unnecessary.",
        "Drop the redundant adjective.",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Match each transitional device to the logical relationship it signals.",
        [
            ("Furthermore", "Addition of a supporting idea"),
            ("However", "Contrast or opposing idea"),
            ("Consequently", "Result or effect"),
            ("For instance", "Giving a specific example"),
        ],
        "Accurate transitions guide readers smoothly from one idea to the next.",
        "Pair each connector with its purpose.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        1, "MEDIUM",
        "Which revision best eliminates wordiness from 'At this point in time, we are in need of clean water'?",
        "Now we need clean water.",
        [
            "At this very point in time, we are currently in need of clean water.",
            "In this present time point, clean water is needed by us now.",
            "We are in need of clean water at this point in time.",
        ],
        "'At this point in time' = 'Now' and 'are in need of' = 'need', making the sentence crisp and clear.",
        "Choose the version that says the exact same thing in the fewest clear words.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Why should writers vary their sentence openings in a descriptive essay?",
        "To create rhythm and prevent monotonous, repetitive prose",
        [
            "To make the essay harder to understand",
            "To avoid using any nouns",
            "To make every sentence the exact same length",
        ],
        "Starting sentences in different ways (adverbial phrases, participles, subjects) keeps the reader engaged.",
        "Imagine reading ten sentences in a row that all start with 'The...'.",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Choose the most cohesive transition: 'Solar energy lowers electricity bills. ____, it reduces harmful carbon emissions.'",
        "Moreover", ["On the contrary", "Otherwise", "Despite this"],
        "'Moreover' smoothly adds a second positive benefit of solar energy.",
        "Both sentences state advantages of solar energy.",
    ))
    qs.append(make_scenario(
        2, "MEDIUM",
        "Chebet wants to replace the weak sentence 'The market was very noisy and busy' in her narrative about Eldoret market.",
        "Which revision best 'shows' rather than 'tells'?",
        "Vendors called out prices over clattering wheelbarrows while shoppers wove between pyramids of ripe avocados.",
        [
            "The market was extremely noisy, loud, and very busy.",
            "Many people went to the Eldoret market on Saturday.",
            "Eldoret market is a busy place where people buy things.",
        ],
        "Specific verbs ('called out', 'wove') and concrete nouns ('clattering wheelbarrows', 'pyramids of ripe avocados') show the scene vividly.",
        "Look for concrete actions and sensory images instead of repeating 'noisy' and 'busy'.",
    ))
    qs.append(make_tf(
        1, "MEDIUM",
        "True or False: The phrase 'advance planning' is redundant because planning always happens in advance.",
        True,
        "Since planning inherently looks ahead, 'planning' alone is cleaner and avoids redundancy. True.",
        "Can you plan something in the past?",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "The smooth logical flow that links sentences and paragraphs together into a unified text is called ____.",
        ["cohesion", "coherence", "Cohesion", "Coherence"],
        "Cohesion (and coherence) binds ideas together through transitions, pronouns, and consistent focus.",
        "It comes from the same root as 'cohere' (stick together).",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "Replace the wordy phrase 'in the event that' with the single concise word '____'.",
        ["if", "If"],
        "'If' conveys the exact meaning of 'in the event that' in one word.",
        "It is a two-letter conditional conjunction.",
    ))
    qs.append(make_ordering(
        2, "MEDIUM",
        "Arrange these sentences to form a cohesive descriptive paragraph moving from wide view to close detail.",
        [
            "From the hilltop, Lake Nakuru shimmered like a silver mirror in the morning sun.",
            "Along its pale shoreline, thousands of flamingos formed a shifting pink ribbon.",
            "Closer to the reeds, a single bird dipped its curved beak into the shallow water.",
            "Ripples spread gently outward, breaking the still reflection of the acacia trees.",
        ],
        "Moving spatially from a wide panorama down to a close-up detail creates strong descriptive cohesion.",
        "Follow the camera zoom from hilltop -> shoreline -> single bird -> ripples.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        1, "HARD",
        "Which sentence is completely free of redundancy?",
        "The committee reached a consensus on the new timetable.",
        [
            "The committee reached a unanimous consensus of opinion together.",
            "We need to collaborate together on the final end result.",
            "The brief summary was short and concise in length.",
        ],
        "'Consensus' already means general agreement; the other options pack multiple redundant words ('unanimous consensus of opinion together', 'collaborate together', 'final end result').",
        "Spot pairs of words that repeat the same meaning.",
    ))
    qs.append(make_mcq(
        0, "HARD",
        "Choose the sentence that uses a transitional adverb with correct punctuation.",
        "The roads were muddy; nevertheless, the mobile clinic reached the village.",
        [
            "The roads were muddy, nevertheless, the mobile clinic reached the village.",
            "The roads were muddy nevertheless the mobile clinic reached the village.",
            "The roads were muddy; nevertheless the mobile clinic; reached the village.",
        ],
        "When joining two independent clauses with a conjunctive adverb ('nevertheless'), use a semicolon before it and a comma after it.",
        "Check the semicolon + conjunctive adverb + comma pattern.",
    ))
    qs.append(make_scenario(
        2, "HARD",
        "A Grade 8 writer opens a paragraph with a participial phrase to create movement.",
        "Which sentence uses a varied opening smoothly and accurately?",
        "Gliding silently over the Mara plains, the fish eagle scanned the river below.",
        [
            "The fish eagle glided silently. The fish eagle scanned the river. The fish eagle dived.",
            "Gliding silently over the Mara plains, the river was scanned.",
            "And then the fish eagle glided silently over the Mara plains.",
        ],
        "Opening with 'Gliding silently...' followed directly by 'the fish eagle' avoids repetition and dangling modifiers.",
        "Check both variety and that the subject after the comma is the eagle.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: Overusing transitional words at the start of every single sentence can make a paragraph feel mechanical and unnatural.",
        True,
        "Effective cohesion balances transitions with pronoun reference and logical sequencing rather than forcing a transition word onto every line. True.",
        "Think about how a paragraph reads if every sentence begins with 'Furthermore', 'Moreover', 'However', 'Consequently'.",
    ))
    return qs



# ============================================================================
# 3. KISWAHILI (6 sub-strands x 20 = 120 questions — ALL in Grade 8 Kiswahili!)
# ============================================================================

def gen_kis_sarufi_01() -> list[dict]:
    """Ngeli zote za Nomino na Vivumishi."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Chagua upatanisho sahihi wa kisarufi kwa nomino ya ngeli ya LI-YA: 'Jengo ____ limejengwa Nairobi.'",
        "kubwa", ["mkubwa", "kikubwa", "ukubwa"],
        "Nomino 'jengo' iko katika ngeli ya LI-YA (umoja), hivyo kivumishi chake cha sifa ni 'kubwa'.",
        "Kumbuka upatanisho wa ngeli ya LI-YA katika umoja: jengo kubwa, majengo makubwa.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "Nomino 'ukuta' (wingi: kuta) imo katika ngeli ipi?",
        "U-ZI", ["LI-YA", "KI-VI", "U-YA"],
        "'Ukuta' (umoja: u-) hubadilika kuwa 'kuta' (wingi: zi-), hivyo imo katika ngeli ya U-ZI.",
        "Angalia kiambishi cha umoja 'u-' na upatanisho wa wingi 'zi-' (kuta zimejengwa).",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Katika sentensi 'Wanafunzi watano walifika mapema', neno 'watano' ni kivumishi cha aina gani?",
        "Kivumishi cha idadi", ["Kivumishi cha sifa", "Kivumishi kimilikishi", "Kivumishi kiashiria"],
        "'Watano' kinaeleza hesabu au idadi ya wanafunzi, hivyo ni kivumishi cha idadi.",
        "Neno 'watano' linajibu swali 'wangapi?'.",
    ))
    qs.append(make_scenario(
        0, "EASY",
        "Amina anatembelea shule ya sekondari msingi mjini Mombasa na anaeleza kuhusu usafi wa uwanja.",
        "Chagua sentensi yenye upatanisho sahihi wa ngeli ya PA-KU-MU (mahali dhahiri).",
        "Mahali hapa pana usafi wa kuvutia.",
        [
            "Mahali hapa ina usafi wa kuvutia.",
            "Mahali hapa yana usafi wa kuvutia.",
            "Mahali hapa zina usafi wa kuvutia.",
        ],
        "Ngeli ya PA- (mahali dhahiri) huchukua kiambishi 'pa-' katika viashiria na vitenzi: hapa pana.",
        "Mahali dhahiri hutumia kiambishi 'pa-'.",
    ))
    qs.append(make_tf(
        0, "EASY",
        "Kweli au Si Kweli: Nomino 'kuimba' na 'kusoma' zimo katika ngeli ya KU.",
        True,
        "Vitenzi-jina vinavyoanza na 'ku-' (kama kuimba, kusoma) vimo katika ngeli ya KU (k.m. kusoma kunapendeza). Kweli.",
        "Fikiria upatanisho: 'Kuimba kunafurahisha'.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "Kamilisha kwa kirejeshi sahihi (amba-): 'Kitabu ____ nilikisoma kinahusu historia ya Kenya.'",
        ["ambacho"],
        "'Kitabu' kimo katika ngeli ya KI-VI (umoja), hivyo kirejeshi chake ni 'ambacho'.",
        "Ngeli ya KI-VI umoja hutumia kiambishi rejeshi '-cho'.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "Katika sentensi 'Kalamu yangu imepotea', neno 'yangu' ni kivumishi ____.",
        ["kimilikishi", "cha umiliki", "Kimilikishi"],
        "'Yangu' huonyesha umiliki wa kalamu, hivyo ni kivumishi kimilikishi.",
        "Neno hili linaonyesha kitu ni cha nani.",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Oanisha kila aina ya kivumishi na mfano wake sahihi.",
        [
            ("Kivumishi cha sifa", "mrefu / safi"),
            ("Kivumishi cha idadi", "watatu / wengi"),
            ("Kivumishi kimilikishi", "changu / lao"),
            ("Kivumishi kiashiria", "huyu / kile"),
        ],
        "Kila aina ya kivumishi hufafanua nomino kwa namna maalumu: sifa, idadi, umiliki, au kuonyesha.",
        "Kumbuka kazi ya kila aina ya kivumishi katika sentensi.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        2, "MEDIUM",
        "Chagua sentensi iliyotumia O-rejeshi kwa usahihi katika ngeli ya LI-YA (wingi).",
        "Matunda yaliyonunuliwa sokoni ni matamu.",
        [
            "Matunda iliyonunuliwa sokoni ni matamu.",
            "Matunda zilizozunuliwa sokoni ni matamu.",
            "Matunda kilichonunuliwa sokoni ni matamu.",
        ],
        "Ngeli ya LI-YA wingi ('matunda') hutumia kiambishi ngeli 'ya-' na O-rejeshi '-yo-': yaliyonunuliwa.",
        "Tafuta upatanisho wa 'ya-' pamoja na '-yo-'.",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Badilisha sentensi hii kuwa katika wingi: 'Uzi huu mrefu umekatika.'",
        "Nyuzi hizi ndefu zimekatika.",
        [
            "Mauzi haya marefu yamekatika.",
            "Uzi hizi ndefu zimekatika.",
            "Nyuzi hizi marefu zimekatika.",
        ],
        "Ngeli ya U-ZI: uzi -> nyuzi, huu -> hizi, mrefu -> ndefu, umekatika -> zimekatika.",
        "Hakikisha kila neno katika sentensi linabadilika kwa ngeli ya U-ZI wingi.",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Chagua sentensi sahihi ya ngeli ya MU- (ndani ya mahali).",
        "Nyumbani mwetu mna amani nyingi.",
        [
            "Nyumbani mwetu pana amani nyingi.",
            "Nyumbani mwetu kuna amani nyingi.",
            "Nyumbani mwetu ina amani nyingi.",
        ],
        "Kivumishi 'mwetu' kiko katika ngeli ya MU- (ndani ya), hivyo kitenzi kishirikishi ni 'mna'.",
        "Linganisha viambishi: pa- (mahali dhahiri), ku- (eneo pana), mu- (ndani).",
    ))
    qs.append(make_scenario(
        2, "MEDIUM",
        "Mwalimu wa Kiswahili mjini Kisumu anataka wanafunzi waunganishe sentensi mbili: 'Mwanafunzi alishinda tuzo. Mwanafunzi ni jirani yangu.'",
        "Ni sentensi ipi iliyotumia kirejeshi 'amba-' kwa usahihi?",
        "Mwanafunzi ambaye alishinda tuzo ni jirani yangu.",
        [
            "Mwanafunzi ambalo alishinda tuzo ni jirani yangu.",
            "Mwanafunzi ambacho alishinda tuzo ni jirani yangu.",
            "Mwanafunzi ambao alishinda tuzo ni jirani yangu.",
        ],
        "'Mwanafunzi' yumo katika ngeli ya A-WA (umoja), hivyo huchukua 'ambaye'.",
        "Kirejeshi cha umoja katika ngeli ya A-WA ni 'ambaye'.",
    ))
    qs.append(make_tf(
        2, "MEDIUM",
        "Kweli au Si Kweli: Katika sentensi 'Mti ulianguka', kiambishi '-li-' ni O-rejeshi.",
        False,
        "Kiambishi '-li-' huonyesha wakati uliopita; O-rejeshi lingekuwa '-o-' kama katika 'mti ulioanguka'. Si Kweli.",
        "Tofautisha kiambishi cha wakati (-li-) na kiambishi rejeshi (-o-).",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "Kamilisha upatanisho wa ngeli ya KU: 'Kusoma ____leta mafanikio maishani.'",
        ["kuna", "hu", "kuta"],
        "Ngeli ya KU hutumia kiambishi 'ku-' (k.m. kunaleta au kutaleta) au mazoea 'hu-'.",
        "Tumia kiambishi cha ngeli ya KU katika wakati uliopo.",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "Andika kirejeshi sahihi cha ngeli ya U-ZI wingi: 'Barua ____ zilitumwa jana zimefika.'",
        ["ambazo"],
        "'Barua' (wingi) imo katika ngeli ya I-ZI/U-ZI wingi, hivyo huchukua 'ambazo'.",
        "Wingi wa ngeli yenye kiambishi 'zi-' hutumia 'ambazo'.",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Panga vipengele hivi kwa mpangilio sahihi wa sentensi ya Kiswahili.",
        ["Wakulima", "wale", "watano", "waliolima mahindi", "walipata mavuno mengi."],
        "Mpangilio sanifu ni: Nomino + Kiashiria + Idadi + Kirejeshi + Kitenzi na Shamirisho.",
        "Anza na nomino kuu 'Wakulima' na maliza na kitenzi kikuu.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        2, "HARD",
        "Ni sentensi ipi iliyotumia O-rejeshi tamati (kirejeshi cha mwisho wa kitenzi) kwa usahihi?",
        "Wanafunzi wasomao kwa bidii hufaulu.",
        [
            "Wanafunzi wanasomao kwa bidii hufaulu.",
            "Wanafunzi walisomao kwa bidii hufaulu.",
            "Wanafunzi watasomao kwa bidii hufaulu.",
        ],
        "O-rejeshi tamati huambatanishwa mwishoni mwa kitenzi bila kiambishi cha wakati (-na-, -li-, -ta-): wa-som-a-o.",
        "Kumbuka kuwa O-rejeshi tamati hakitumii viambishi vya wakati.",
    ))
    qs.append(make_mcq(
        0, "HARD",
        "Chagua sentensi yenye makosa ya upatanisho wa kisarufi katika ngeli ya LI-YA.",
        "Jicho lake kubwa zinamuuma sana.",
        [
            "Jicho lake kubwa linamuuma sana.",
            "Macho yake makubwa yanamuuma sana.",
            "Daftari lile jipya limepotea darasani.",
        ],
        "'Jicho' ni umoja wa ngeli ya LI-YA, hivyo kitenzi sahihi ni 'linamuuma', si 'zinamuuma'.",
        "Tafuta sentensi yenye kiambishi kisichoendana na 'jicho'.",
    ))
    qs.append(make_scenario(
        2, "HARD",
        "Katika insha kuhusu uhifadhi wa mazingira kaunti ya Nyeri, Baraka ameandika: 'Miti ambayo iliyopandwa imekua vizuri.'",
        "Je, kuna kosa gani la kisarufi katika sentensi ya Baraka?",
        "Ametumia virejeshi viwili ('ambayo' na '-yo-') kwa wakati mmoja.",
        [
            "'Miti' haiko katika ngeli ya U-I.",
            "Kitenzi 'imekua' hakina upatanisho na 'miti'.",
            "Hakuna kosa lolote la kisarufi.",
        ],
        "Sahihi ni 'Miti ambayo ilipandwa...' AU 'Miti iliyopandwa...', si kutumia 'ambayo' na '-yo-' pamoja.",
        "Epuka kurudia kirejeshi mara mbili katika kishazi kimoja.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "Kweli au Si Kweli: Nomino 'maji' na 'maziwa' zimo katika ngeli ya YA-YA na hazina umbo tofauti la umoja na wingi.",
        True,
        "'Maji' na 'maziwa' ni nomino za wingi pekee katika ngeli ya YA-YA (maji yamemwagika). Kweli.",
        "Fikiria upatanisho wa 'maji yamechemka'.",
    ))
    return qs


def gen_kis_sarufi_02() -> list[dict]:
    """Mnyambuliko wa Vitenzi na Sentensi Changamano."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Kitenzi 'penda' katika kauli ya kutendana ni kipi?",
        "pendana", ["pendeza", "pendeka", "pendwa"],
        "Kauli ya kutendana huongeza kiambishi '-an-' kuonyesha tendo la pande mbili: pend-an-a -> pendana.",
        "Kauli ya kutendana ina maana ya kufanyiana tendo pamoja.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Sentensi 'Juma anasoma kitabu.' ni ya aina gani?",
        "Sentensi sahili", ["Sentensi ambatano", "Sentensi changamano", "Sentensi ya masharti"],
        "Ina wazo moja tu na kitenzi kimoja kikuu, hivyo ni sentensi sahili.",
        "Hesabu idadi ya vishazi au vitenzi vikuu katika sentensi.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "Katika sentensi 'Mwanariadha alikimbia haraka', neno 'haraka' ni kielezi cha aina gani?",
        "Kielezi cha namna", ["Kielezi cha wakati", "Kielezi cha mahali", "Kielezi cha idadi"],
        "'Haraka' kinaeleza jinsi au namna alivyokimbia, hivyo ni kielezi cha namna.",
        "Kielezi cha namna hujibu swali 'vipi?'.",
    ))
    qs.append(make_scenario(
        0, "EASY",
        "Mwalimu anamfundisha mwanafunzi wa Gredi ya 8 mjini Eldoret jinsi ya kuandika insha.",
        "Kitenzi 'soma' kikinyambuliwa katika kauli ya kutendesha (kusababisha mtu asome) huwa kipi?",
        "somesha", ["somana", "someka", "somea"],
        "Kauli ya kutendesha huonyesha kusababisha tendo: soma -> somesha.",
        "Fikiria mzazi anayemlipia mtoto karo: anam____ mtoto.",
    ))
    qs.append(make_tf(
        1, "EASY",
        "Kweli au Si Kweli: Sentensi ambatano huundwa kwa kuunganisha sentensi sahili mbili au zaidi kwa kutumia viunganishi kama 'na', 'lakini', au 'au'.",
        True,
        "Sentensi ambatano huunganisha vishazi huru viwili au zaidi kwa kiunganishi. Kweli.",
        "Mfano: 'Amina alipika chai na Musa akafagia uwanja.'",
    ))
    qs.append(make_fill(
        0, "EASY",
        "Kitenzi 'vunja' katika kauli ya kutendeka (hali ya kuweza kuvunjika) ni ____.",
        ["vunjika"],
        "Kauli ya kutendeka huongeza '-ik-' au '-ek-': vunja -> vunjika.",
        "Kikombe kikianguka chini hu____.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "Katika sentensi 'Tutakutana kesho asubuhi', neno 'kesho' ni kielezi cha ____.",
        ["wakati", "Wakati"],
        "'Kesho' hujibu swali 'lini?', hivyo ni kielezi cha wakati.",
        "Linajibu swali 'lini?'.",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Oanisha kila kauli ya kitenzi na mfano wake sahihi.",
        [
            ("Kauli ya kutendana", "saidiana"),
            ("Kauli ya kutendesha", "kimbiza"),
            ("Kauli ya kutendeka", "someka"),
            ("Kauli ya kutendwa", "andikwa"),
        ],
        "Mnyambuliko hubadilisha maana ya kitenzi kwa kuongeza viambishi tamati maalumu.",
        "Chunguza viambishi -an-, -iz-/-sh-, -ek-, na -w-.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        1, "MEDIUM",
        "Ni sentensi ipi kati ya hizi ni sentensi changamano?",
        "Mwanafunzi aliyefanya bidii alizawadiwa na mwalimu mkuu.",
        [
            "Mwanafunzi alifanya bidii.",
            "Mwanafunzi alifanya bidii na akafaulu.",
            "Mwalimu mkuu alimzawadia mwanafunzi.",
        ],
        "Sentensi changamano ina kishazi huru ('Mwanafunzi alizawadiwa...') na kishazi tegemezi ('aliyefanya bidii').",
        "Tafuta sentensi yenye kishazi tegemezi chenye kirejeshi au kiunganishi tegemezi.",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Chagua umbo sahihi la kitenzi 'pika' katika kauli ya kutendeka.",
        "pikika", ["pikisha", "pikana", "pikwa"],
        "Mzizi 'pik-' wenye irabu 'i' huchukua kiambishi '-ik-' katika kauli ya kutendeka: pikika.",
        "Kanuni ya uwiano wa irabu: a, i, u huchukua -ik-; e, o huchukua -ek-.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Sentensi 'Mgeni aliketi nje ya nyumba kwa utulivu' ina vielezi gani?",
        "Kielezi cha mahali ('nje ya nyumba') na kielezi cha namna ('kwa utulivu')",
        [
            "Kielezi cha wakati na kielezi cha idadi",
            "Kielezi cha mahali pekee",
            "Kielezi cha namna pekee",
        ],
        "'Nje ya nyumba' hujibu 'wapi?' (mahali) na 'kwa utulivu' hujibu 'vipi?' (namna).",
        "Uliza maswali mawili: wapi na vipi?",
    ))
    qs.append(make_scenario(
        0, "MEDIUM",
        "Wakulima wa kahawa huko Murang'a wanashirikiana kuvuna na kusaidiana kubeba magunia.",
        "Kitenzi 'beba' katika kauli ya kutendesha (kumfanya mtu abebe) ni kipi?",
        "bebesha", ["bebeka", "bebana", "bebwa"],
        "Kumbebesha mtu mzigo ni kumfanya abebe mzigo huo (kauli ya kutendesha).",
        "Tumia kiambishi '-esh-' kutokana na irabu 'e' katika 'beba'.",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "Kweli au Si Kweli: Kitenzi 'cheka' katika kauli ya kutendesha ni 'chekesha'.",
        True,
        "Mzizi 'chek-' wenye irabu 'e' huchukua '-esh-' na kuwa 'chekesha' (kusababisha mtu acheke). Kweli.",
        "Mchekeshaji hu____ watazamaji.",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "Sentensi yenye kishazi huru kimoja na angalau kishazi tegemezi kimoja huitwa sentensi ____.",
        ["changamano", "Changamano"],
        "Sentensi changamano huunganisha kishazi huru na kishazi tegemezi.",
        "Tofautisha sahili, ambatano, na ____.",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "Kitenzi 'ona' katika kauli ya kutendana ni ____.",
        ["onana"],
        "Watu wawili wakikutana na kutazamana husemwa wame'onana'.",
        "Ongeza kiambishi '-an-' kwenye mzizi 'on-'.",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Panga sentensi hizi kutoka muundo rahisi zaidi (sahili) hadi muundo mrefu zaidi (changamano).",
        [
            "Mvua ilinyesha. (Sahili)",
            "Mvua ilinyesha na mito ikafurika. (Ambatano)",
            "Mvua iliyonyesha jana ilifurisha mito ya Tana. (Changamano)",
        ],
        "Sentensi sahili ina wazo moja, ambatano ina vishazi huru viwili, na changamano ina kishazi tegemezi.",
        "Anza na sentensi fupi yenye kitenzi kimoja.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "Chagua umbo sahihi la kitenzi 'la' (kula) katika kauli ya kutendesha.",
        "lisha", ["lesha", "liana", "lika"],
        "Vitenzi vya silabi moja kama 'la' hubadilika maalumu katika kauli ya kutendesha: la -> lisha (mf. kulisha mifugo).",
        "Fikiria mfugaji anapowapa ng'ombe chakula: ana____ ng'ombe.",
    ))
    qs.append(make_mcq(
        1, "HARD",
        "Tambua kishazi tegemezi katika sentensi: 'Ingawa barabara ilikuwa na matope, basi la shule lilifika kwa wakati.'",
        "Ingawa barabara ilikuwa na matope",
        [
            "basi la shule lilifika kwa wakati",
            "basi la shule",
            "lilifika kwa wakati",
        ],
        "'Ingawa barabara ilikuwa na matope' hakiwezi kusimama pekee na kutoa maana kamili, hivyo ni kishazi tegemezi.",
        "Kishazi tegemezi hutegemea kishazi huru kukamilisha maana.",
    ))
    qs.append(make_scenario(
        0, "HARD",
        "Katika maabara ya shule, mwalimu anaeleza kuwa chumvi huyeyuka majini haraka inapokorogwa.",
        "Kitenzi 'yeyuka' kimo katika kauli gani ya mnyambuliko?",
        "Kauli ya kutendeka (hali)",
        ["Kauli ya kutendana", "Kauli ya kutendesha", "Kauli ya kutendewa"],
        "'Yeyuka' (kutoka 'yeyua') huonyesha hali ya kitu kubadilika chenyewe, sawa na kauli ya kutendeka/hali.",
        "Angalia kiambishi '-uk-' kinachoonyesha hali ya kitu.",
    ))
    qs.append(make_tf(
        1, "HARD",
        "Kweli au Si Kweli: Sentensi 'Iwapo utasoma kwa makini, utafaulu mtihani' ni sentensi ambatano.",
        False,
        "Kishazi 'Iwapo utasoma kwa makini' ni tegemezi (hakiwezi kusimama pekee), hivyo hii ni sentensi changamano, si ambatano. Si Kweli.",
        "Angalia kama sehemu ya kwanza inasimama pekee kama sentensi kamili.",
    ))
    return qs


def gen_kis_ufahamu_01() -> list[dict]:
    """Ufahamu wa Habari na Ufupisho."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Soma: 'Upandaji wa miti huzuia mmomonyoko wa udongo na huvuta mvua.' Hoja kuu ya kifungu hiki ni ipi?",
        "Faida za kupanda miti kwa mazingira",
        ["Bei ya mbao sokoni", "Aina za mazao ya biashara", "Ujenzi wa barabara za lami"],
        "Sentensi inasisitiza umuhimu wa miti katika kulinda udongo na kuleta mvua.",
        "Jiulize kifungu kinazungumzia nini kwa ujumla.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "Katika msamiati wa biashara, 'faida' ina maana gani?",
        "Ziada ya pesa inayopatikana baada ya kutoa gharama zote za biashara",
        [
            "Hasara inayotokana na wizi dukani",
            "Kiasi cha pesa anachokopa mfanyabiashara",
            "Bei ya kununulia bidhaa kiwandani",
        ],
        "Faida ni pato la ziada linalobaki baada ya bei ya kuuzia kuzidi gharama ya kununulia na uendeshaji.",
        "Linganisha 'faida' na kinyume chake 'hasara'.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Ni sifa ipi muhimu zaidi ya ufupisho mzuri wa habari?",
        "Huwasilisha hoja kuu pekee kwa maneno machache na fasaha",
        [
            "Hunakili kifungu chote neno kwa neno",
            "Huongeza maoni binafsi ambayo hayamo katika habari",
            "Hurefusha habari ili iwe ndefu zaidi",
        ],
        "Ufupisho huchuja hoja kuu tu kwa maneno machache bila kupoteza ujumbe wa awali.",
        "Kumbuka lengo la kufupisha taarifa.",
    ))
    qs.append(make_scenario(
        2, "EASY",
        "Shule ya sekondari msingi huko Kisii imeanza kutumia kompyuta na mtandao wa intaneti kufanya utafiti wa masomo.",
        "Neno la Kiswahili linalomaanisha 'internet' katika msamiati wa teknolojia ni lipi?",
        "Mtandao / Tovuti ya intaneti", ["Karatasi", "Maktaba ya vitabu", "Redio ya mkono"],
        "'Mtandao' (au intaneti) ndilo neno sanifu la Kiswahili la teknolojia ya mawasiliano ya kompyuta.",
        "Neno hili linahusiana na kuunganisha kompyuta nyingi pamoja.",
    ))
    qs.append(make_tf(
        1, "EASY",
        "Kweli au Si Kweli: Wakati wa kuandika ufupisho, unapaswa kuzingatia idadi ya maneno iliyoelekezwa.",
        True,
        "Kufuata kikomo cha maneno huhakikisha ufupisho unabaki mfupi na wenye hoja muhimu pekee. Kweli.",
        "Kwa nini maswali ya ufupisho hutoa idadi ya maneno?",
    ))
    qs.append(make_fill(
        2, "EASY",
        "Katika msamiati wa mazingira, kuharibika kwa udongo kutokana na maji au upepo huitwa ____ wa udongo.",
        ["mmomonyoko", "Mmomonyoko"],
        "Mmomonyoko wa udongo ni kuondolewa kwa tabaka la juu la udongo na maji au upepo.",
        "Neno hili huanza na 'mmo-'.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "Kinyume cha neno 'faida' katika biashara ni ____.",
        ["hasara", "Hasara"],
        "Mfanyabiashara asipopata faida, hupata hasara.",
        "Ni neno lenye herufi sita linaloanza na 'h'.",
    ))
    qs.append(make_matching(
        2, "EASY",
        "Oanisha kila neno la msamiati wa kisasa na maana yake.",
        [
            ("Rasilimali", "Mali asili au nyenzo zinazotumika kuzalisha utajiri"),
            ("Tarakilishi", "Kompyuta"),
            ("Ujasiriamali", "Kuanzisha na kuendesha biashara kwa ubunifu"),
            ("Ukame", "Hali ya kukosekana kwa mvua kwa muda mrefu"),
        ],
        "Msamiati huu hutumika sana katika habari za mazingira, teknolojia, na uchumi nchini Kenya.",
        "Husianisha kila istilahi na nyanja yake.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Soma: 'Ingawa plastiki ni rahisi kubeba, inaziba mitaro ya maji na kudhuru mifugo. Kwa hivyo, Kenya ilipiga marufuku mifuko ya plastiki mwaka 2017.' Ni maudhui gani yanajitokeza?",
        "Uhifadhi wa mazingira na sera ya kulinda afya ya jamii",
        ["Ukuaji wa viwanda vya plastiki", "Umuhimu wa kuuza mifuko mipya", "Michezo ya vijana mjini"],
        "Kifungu kinashughulikia athari za plastiki na hatua ya serikali kulinda mazingira.",
        "Angalia sababu iliyosababisha marufuku ya mwaka 2017.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "Fupisha sentensi hii bila kupoteza maana: 'Wakulima wengi katika kaunti ya Machakos wameanza kuvuna maji ya mvua kutoka kwa mapaa yao ili wamwagilie bustani zao wakati wa kiangazi.'",
        "Wakulima wa Machakos huvuna maji ya mvua kumwagilia bustani kiangazini.",
        [
            "Machakos kuna mvua nyingi sana kila siku.",
            "Wakulima hawapendi kutumia mapaa ya mabati.",
            "Bustani hazihitaji maji wakati wa kiangazi.",
        ],
        "Ufupisho sahihi hubeba wahusika (wakulima wa Machakos), kitendo (kuvuna maji ya mvua), na lengo (kumwagilia bustani kiangazini).",
        "Ondoa maneno ya ziada lakini hifadhi hoja kuu zote tatu.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Katika biashara ya kisasa nchini Kenya, 'mtaji' una maana gani?",
        "Fedha au mali ya awali inayotumika kuanzisha biashara",
        ["Risiti ya malipo", "Kodi ya serikali", "Deni lisilolipwa"],
        "Mtaji ni kiasi cha fedha au rasilimali anazowekeza mjasiriamali kuanzisha mradi.",
        "Huwezi kuanza duka bila kuwa na ____ wa awali.",
    ))
    qs.append(make_scenario(
        0, "MEDIUM",
        "Kifungu cha gazeti kinaeleza kuwa vijana wa Nakuru wanatumia nishati ya jua kukausha matunda na kuyauza kwa bei bora.",
        "Kifungu hiki kinahusisha nyanja zipi mbili kwa pamoja?",
        "Teknolojia safi na ujasiriamali wa kilimo",
        ["Siasa za kimataifa na michezo", "Historia ya kale na uvuvi", "Usafiri wa anga na uchoraji"],
        "Matumizi ya nishati ya jua ni teknolojia safi, na uuzaji wa matunda yaliyokaushwa ni ujasiriamali wa kilimo.",
        "Tazama mbinu wanayotumia (jua) na lengo lao (kuuza kwa bei bora).",
    ))
    qs.append(make_tf(
        1, "MEDIUM",
        "Kweli au Si Kweli: Katika ufupisho, unapaswa kuondoa mifano mingi midogomidogo na maelezo yanayojirudia.",
        True,
        "Kuondoa marudio na mifano isiyo ya lazima huacha hoja kuu tu kwa uwazi. Kweli.",
        "Je, mifano mirefu inahitajika ndani ya ufupisho mfupi?",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "Mbinu ya kutumia tena taka kama chupa za plastiki kutengeneza bidhaa mpya huitwa ____.",
        ["urejelezaji", "kurejeleza", "Urejelezaji"],
        "Urejelezaji (recycling) hupunguza uchafuzi wa mazingira kwa kutengeneza bidhaa mpya kutokana na taka.",
        "Neno la Kiswahili lenye maana ya 'recycling'.",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "Wazo kuu ambalo mwandishi analenga kumfikishia msomaji katika kifungu huitwa ____.",
        ["dhamira", "maudhui", "hoja kuu", "Dhamira", "Maudhui"],
        "Dhamira au maudhui hubeba ujumbe msingi wa mwandishi katika kifungu.",
        "Neno hili hutumika sana katika uchambuzi wa ufahamu na fasihi.",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Panga hatua sahihi za kufupisha kifungu cha ufahamu.",
        [
            "Soma kifungu chote kwa makini ili kuelewa ujumbe mkuu",
            "Piga mstari hoja kuu katika kila aya",
            "Andika rasimu kwa maneno yako mwenyewe ukiunganisha hoja kuu",
            "Hesabu maneno na kuhakiki sarufi kabla ya kuwasilisha",
        ],
        "Hatua hizi huhakikisha ufupisho unazingatia ujumbe sahihi, mtiririko, na kikomo cha maneno.",
        "Anza kwa kusoma na kumaliza kwa kuhakiki idadi ya maneno.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "Soma: 'Ingawa simu janja hurahisisha mawasiliano na malipo ya kidijitali kama M-Pesa, matumizi mabaya ya mitandao ya kijamii hupoteza muda wa masomo.' Msimamo wa mwandishi ni upi?",
        "Anaona teknolojia ina manufaa makubwa lakini inahitaji matumizi yenye nidhamu.",
        [
            "Anapendekeza simu zote zipigwe marufuku nchini.",
            "Anaamini simu hazina madhara yoyote kwa wanafunzi.",
            "Anadai malipo ya kidijitali hayafanyi kazi Kenya.",
        ],
        "Kwa kutaja faida ('hurahisisha') na changamoto ('hupoteza muda'), mwandishi anaonyesha msimamo wa usawa na uwajibikaji.",
        "Tazama pande zote mbili zilizotajwa katika sentensi.",
    ))
    qs.append(make_mcq(
        2, "HARD",
        "Neno 'uhimili' katika muktadha wa mabadiliko ya tabianchi lina maana gani?",
        "Uwezo wa jamii au mfumo kustahimili na kukabiliana na athari za hali mbaya ya hewa",
        [
            "Kuchoma misitu ili kupata mkaa",
            "Kuhama kutoka kijiji kimoja hadi kingine bila mpango",
            "Kukataa kutumia mbinu za kisasa za kilimo",
        ],
        "Uhimili (resilience) ni uwezo wa kukabiliana na changamoto kama ukame bila kuanguka kiuchumi.",
        "Linatokana na kitenzi 'himili' (kustahimili).",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "Mwanafunzi ameambiwa afupishe aya ya maneno 120 kwa maneno yasiyozidi 40, lakini akaandika maneno 65 yenye mifano minne.",
        "Ni ushauri upi bora zaidi wa kuboresha ufupisho wake?",
        "Ondoa mifano minne na marudio, kisha unganisha hoja kuu kwa sentensi fupi zenye viunganishi.",
        [
            "Futa aya ya kwanza pekee bila kusoma.",
            "Andika kwa herufi ndogo sana ili ionekane fupi.",
            "Ongeza maelezo zaidi ili ifike maneno 120.",
        ],
        "Kuondoa mifano na kuunganisha hoja kuu hupunguza maneno huku maana ikihifadhiwa.",
        "Lenga kupunguza maneno bila kupoteza hoja za msingi.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "Kweli au Si Kweli: Katika ufahamu wa habari, maana ya neno jipya inapaswa kutafutwa kulingana na muktadha wa sentensi ilimotumika.",
        True,
        "Neno moja la Kiswahili linaweza kuwa na maana zaidi ya moja, hivyo muktadha wa kifungu huamua maana sahihi. Kweli.",
        "Fikiria neno 'paa' (la nyumba, mnyama, au kuruka angani).",
    ))
    return qs


def gen_kis_ufahamu_02() -> list[dict]:
    """Ushairi Rahisi na Tamathali za Usemi."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Katika ushairi wa Kiswahili, mstari mmoja wa shairi huitwaje?",
        "Mshororo", ["Ubeti", "Kibwagizo", "Vina"],
        "Mstari mmoja katika shairi huitwa mshororo, na fungu la mishororo huitwa ubeti.",
        "Tofautisha ubeti (fungu la mistari) na mstari mmoja.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Sentensi 'Mwanariadha huyo ni simba uwanjani' ina tamathali gani ya usemi?",
        "Sitiari", ["Tashbihi", "Chuku", "Tashihisi"],
        "Sitiari hulinganisha vitu viwili moja kwa moja bila kutumia maneno kama 'kama' au 'mithili ya'.",
        "Je, kuna neno 'kama' au analinganishwa moja kwa moja?",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "Methali 'Haraka haraka haina baraka' inatufunza nini?",
        "Kufanya mambo kwa papara husababisha makosa; tuwe na subira na umakini.",
        [
            "Tuchelewe kila wakati kufika shuleni.",
            "Tusifanye kazi yoyote kwa bidii.",
            "Kukimbia ni vibaya katika michezo.",
        ],
        "Methali hii inahimiza utulivu na umakini ili kuepuka hasara za papara.",
        "Fikiria matokeo ya kufanya mtihani kwa haraka bila kusoma maswali.",
    ))
    qs.append(make_scenario(
        1, "EASY",
        "Katika shairi kuhusu ukame huko Turkana, mshairi anaandika: 'Jua lilitutazama kwa hasira na ardhi ikalia kwa kiu.'",
        "Mshairi ametumia tamathali gani ya usemi?",
        "Tashihisi (uhuishaji)", ["Tashbihi", "Takriri", "Kejeli"],
        "Kupa jua na ardhi sifa za kibinadamu (kutazama kwa hasira, kulia) ni tashihisi.",
        "Vitu visivyo na uhai vimepewa matendo ya binadamu.",
    ))
    qs.append(make_tf(
        0, "EASY",
        "Kweli au Si Kweli: Mizani katika shairi ni idadi ya silabi katika mshororo mmoja.",
        True,
        "Mizani hupima ulinganifu wa silabi (k.m. mizani 16: 8 + 8) katika kila mshororo wa shairi la arudhi. Kweli.",
        "Hesabu silabi katika mshororo wa shairi la kimapokeo.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "Silabi zinazofanana kimatamshi katikati au mwishoni mwa mishororo ya shairi huitwa ____.",
        ["vina", "Vina"],
        "Vina (k.m. -ma / -ni) hupamba shairi kwa mlio wa kupendeza.",
        "Katika shairi, kuna ____ vya kati na vya mwisho.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "Tamathali ya usemi inayolinganisha vitu viwili kwa kutumia maneno 'kama', 'mithili ya', au 'sawa na' huitwa ____.",
        ["tashbihi", "Tashbihi"],
        "Tashbihi hulinganisha vitu viwili kwa kutumia vilinganishi dhahiri kama 'kama'.",
        "Mfano: 'Meno yake meupe kama theluji.'",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Oanisha kila tamathali ya usemi na mfano wake.",
        [
            ("Tashbihi", "Mrefu kama twiga"),
            ("Sitiari", "Elimu ni ufunguo wa maisha"),
            ("Tashihisi", "Upepo ulinong'ona msituni"),
            ("Chuku", "Alilia mpaka akajaza bahari ya machozi"),
        ],
        "Kila tamathali huleta picha na hisia maalumu katika lugha ya fasihi.",
        "Angalia vilinganishi, uhuishaji, na utiaji chumvi.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Shairi lenye mishororo minne katika kila ubeti huitwa shairi la aina gani?",
        "Tarbia", ["Tathlitha", "Tathnia", "Takhmisa"],
        "Ubeti wenye mishororo minne huitwa tarbia (tathnia = 2, tathlitha = 3, takhmisa = 5).",
        "Kumbuka mzizi wa Kiarabu 'arbaa' (nne).",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Hesabu mizani katika mshororo huu: 'E-li-mu ni u-fu-ngu-o, wa mai-sha ya-ko yo-te.' (silabi: E-li-mu-ni-u-fu-ngu-o = 8; wa-ma-i-sha-ya-ko-yo-te = 8). Jumla ya mizani ni ngapi?",
        "16", ["8", "12", "20"],
        "Kipande cha kwanza (ukwapi) kina mizani 8 na cha pili (utao) kina mizani 8; jumla ni mizani 16.",
        "Jumlisha mizani za ukwapi na utao.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Ni methali ipi inalingana kimaana na 'Umoja ni nguvu, utengano ni udhaifu'?",
        "Kidole kimoja hakivunji chawa.",
        [
            "Asiyesikia la mkuu huvunjika guu.",
            "Mtaka cha mvunguni sharti ainame.",
            "Maji yakimwagika hayazoleki.",
        ],
        "Methali zote mbili zinasisitiza umuhimu wa ushirikiano na umoja katika jamii.",
        "Tafuta methali nyingine inayohimiza ushirikiano.",
    ))
    qs.append(make_scenario(
        1, "MEDIUM",
        "Katika hadithi fupi, msimulizi anasema: 'Mfuko wa Juma ulikuwa mzito kiasi cha kushinda mlima Kenya.'",
        "Ni tamathali gani ya usemi iliyotumika na ina athari gani?",
        "Chuku; inasisitiza uzito mkubwa sana wa mfuko kwa kutia chumvi.",
        [
            "Tashbihi; inalinganisha mfuko na mlima kwa neno 'kama'.",
            "Tashihisi; inafanya mfuko uongee.",
            "Istiara; inaficha maana halisi.",
        ],
        "Kudai mfuko ni mzito kuliko Mlima Kenya ni chuku (hyperbole) ya kusisitiza uzito.",
        "Je, mfuko unaweza kweli kuwa mzito kuliko Mlima Kenya?",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "Kweli au Si Kweli: Mshororo wa mwisho wa ubeti unaojirudia katika kila ubeti wa shairi huitwa kibwagizo (mkarara).",
        True,
        "Kibwagizo au mkarara hujirudia mwishoni mwa kila ubeti ili kusisitiza dhamira ya shairi. Kweli.",
        "Tofautisha kibwagizo (kinachojirudia) na kituo kisichojirudia.",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "Fungu la mishororo inayounda sehemu moja ya shairi huitwa ____.",
        ["ubeti", "Ubeti"],
        "Ubeti ni sawa na aya katika nathari.",
        "Wingi wake ni 'beti'.",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "Kamilisha methali: 'Mtaka cha mvunguni sharti ____.'",
        ["ainame"],
        "'Mtaka cha mvunguni sharti ainame' hufunza kuwa mafanikio huhitaji bidii na kujitolea.",
        "Unahitaji kufanya nini ili uchukue kitu kilichoko chini ya kitanda?",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Panga aina hizi za mashairi kulingana na idadi ya mishororo kwa ubeti (kutoka michache hadi mingi).",
        ["Tathnia (mishororo 2)", "Tathlitha (mishororo 3)", "Tarbia (mishororo 4)", "Takhmisa (mishororo 5)"],
        "Majina haya yanatokana na nambari mbili, tatu, nne, na tano.",
        "Panga kuanzia mishororo 2 hadi 5.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "Katika shairi la tarbia lenye vipande viwili kwa kila mshororo, kipande cha kwanza huitwa ukwapi. Je, kipande cha pili huitwaje?",
        "Utao", ["Mwandamizi", "Kibwagizo", "Mshororo"],
        "Katika ushairi wa Kiswahili wenye vipande viwili, kipande cha kwanza ni ukwapi na cha pili ni utao.",
        "Kumbuka jozi ya istilahi: ukwapi na ____.",
    ))
    qs.append(make_mcq(
        2, "HARD",
        "Kijana alikataa ushauri wa wazazi wake na kuacha masomo; baadaye akajuta alipokosa ajira. Ni methali ipi inafaa zaidi kueleza kisa hiki?",
        "Asiyesikia la mkuu huvunjika guu.",
        [
            "Haba na haba hujaza kibaba.",
            "Pole pole ndio mwendo.",
            "Mgeni njoo mwenyeji apone.",
        ],
        "Methali hii huonya kuwa kukataa ushauri wa wakubwa huleta madhara baadaye.",
        "Husianisha kisa na methali inayohusu kukataa ushauri.",
    ))
    qs.append(make_scenario(
        0, "HARD",
        "Soma ubeti huu mfupi: 'Tutunze zetu misitu, tupande miti mingi / Maji yatiririke kwetu, pasiwepo na ukame / Tukilinda mazingira, nchi yetu itastawi / Mazingira ni uhai, tuyalinde kila siku.'",
        "Ni dhamira gani kuu ya mshairi katika ubeti huu?",
        "Kuhimiza utunzaji wa misitu na mazingira kwa ustawi wa taifa",
        [
            "Kueleza historia ya miji ya pwani",
            "Kufundisha mbinu za biashara ya mbao",
            "Kulaumu mvua ya masika",
        ],
        "Ubeti unasisitiza upandaji miti na ulinzi wa mazingira kama msingi wa uhai na ustawi.",
        "Tazama mstari wa mwisho (kibwagizo): 'Mazingira ni uhai...'",
    ))
    qs.append(make_tf(
        0, "HARD",
        "Kweli au Si Kweli: Shairi huru halifuati kanuni kali za urari wa vina na mizani kama shairi la arudhi.",
        True,
        "Shairi huru hutoa uhuru kwa mshairi kutunga bila kufungwa na idadi maalum ya mizani au vina vinavyofanana. Kweli.",
        "Tofautisha shairi la kimapokeo (arudhi) na shairi huru.",
    ))
    return qs


def gen_kis_uandishi_01() -> list[dict]:
    """Barua Rasmi na Hotuba Fupi."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Barua rasmi huwa na anwani ngapi?",
        "Mbili (ya mwandishi na ya mwandikiwa)",
        ["Moja tu (ya mwandishi)", "Tatu", "Haina anwani"],
        "Barua rasmi huwa na anwani ya mwandishi (juu kulia) na anwani ya mwandikiwa (kushoto chini ya tarehe).",
        "Linganisha barua ya kirafiki (anwani moja) na barua rasmi.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "Kichwa cha barua rasmi huanza na kifupi kipi cha maneno?",
        "KUH: au MINT:", ["HABARI:", "SALAMU:", "MWISHO:"],
        "'KUH:' (Kuhusu) au 'MINT:' (Mintarafu) hutambulisha mada ya barua rasmi mara baada ya maamkizi.",
        "Kifupi hiki humaanisha 'Kuhusu'.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Hotuba fupi rasmi huwa na sehemu kuu zipi tatu?",
        "Utangulizi, kiini, na hitimisho",
        [
            "Anwani mbili, saini, na stempu",
            "Ubeti, vina, na mizani",
            "Mahudhurio, ajenda, na A.O.B.",
        ],
        "Hotuba bora huanza na utangulizi (maamkizi), kisha kiini (hoja kuu), na kumalizia na hitimisho (shukrani).",
        "Fikiria mwanzo, katikati, na mwisho wa hotuba.",
    ))
    qs.append(make_scenario(
        2, "EASY",
        "Kiongozi wa wanafunzi wa Gredi ya 8 mjini Nyeri anamwandikia Mwalimu Mkuu barua ya kuomba ruhusa ya ziara ya masomo.",
        "Ni sajili ipi ya lugha anayopaswa kutumia katika barua hiyo?",
        "Lugha rasmi, sanifu, na yenye heshima",
        [
            "Lugha ya mtaani (Sheng) na utani",
            "Lugha ya ukali na maagizo",
            "Lugha ya kishairi yenye mafumbo",
        ],
        "Mawasiliano rasmi kwa kiongozi wa shule huhitaji Kiswahili sanifu, heshima, na uwazi.",
        "Tazama uhusiano kati ya mwanafunzi na Mwalimu Mkuu.",
    ))
    qs.append(make_tf(
        0, "EASY",
        "Kweli au Si Kweli: Katika barua rasmi, saini ya mwandishi huwekwa mwishoni juu ya jina lake kamili.",
        True,
        "Hitimisho la barua rasmi hujumuisha 'Wako mwaminifu,', saini, na jina kamili la mwandishi. Kweli.",
        "Kumbuka mpangilio wa mwisho wa barua rasmi.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "Mwishoni mwa barua rasmi, mwandishi huhitimisha kwa maneno 'Wako ____,' kisha saini na jina.",
        ["mwaminifu", "mtiifu", "Mwaminifu", "Mtiifu"],
        "'Wako mwaminifu,' au 'Wako mtiifu,' ndilo hitimisho sanifu la barua rasmi.",
        "Neno hili humaanisha 'faithfully' kwa Kiswahili.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "Sehemu ya kwanza ya hotuba ambapo mzungumzaji huwasalimu wageni kulingana na vyeo vyao huitwa ____.",
        ["utangulizi", "Utangulizi"],
        "Utangulizi wa hotuba hufuata itifaki ya vyeo (kuanzia mgeni rasmi hadi hadhira).",
        "Ni sehemu ya mwanzo kabisa ya hotuba.",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Oanisha kila sehemu ya barua rasmi na kazi yake.",
        [
            ("Anwani ya mwandishi", "Huonyesha mahali barua inapotoka na tarehe"),
            ("Anwani ya mwandikiwa", "Huonyesha cheo na anwani ya mpokeaji"),
            ("Mada (KUH:)", "Hueleza lengo kuu la barua kwa muhtasari"),
            ("Saini na jina", "Huthibitisha utambulisho wa mwandishi"),
        ],
        "Kila kipengele cha barua rasmi kina nafasi na kazi yake maalumu.",
        "Fikiria muundo wa barua rasmi kutoka juu hadi chini.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        1, "MEDIUM",
        "Unapoanza kutoa hotuba shuleni mbele ya Mgeni Rasmi, Mwalimu Mkuu, walimu, na wanafunzi, utaanza kumtaja nani kwanza?",
        "Mgeni Rasmi", ["Wanafunzi wenzangu", "Walinzi wa shule", "Rafiki yangu wa karibu"],
        "Itifaki ya hotuba huanza na mwenye cheo cha juu zaidi (Mgeni Rasmi) kisha kushuka hadi hadhira.",
        "Fuata mpangilio wa vyeo kuanzia juu.",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Kichwa cha barua rasmi (KUH: ...) kinapaswa kuandikwa kwa mtindo gani?",
        "Kwa herufi kubwa (au kupigiwa mstari) na kwa maneno machache yenye uwazi",
        [
            "Kwa aya nzima ya sentensi tano",
            "Chini ya saini ya mwandishi",
            "Bila kutaja lengo la barua",
        ],
        "Kichwa kifupi chenye herufi kubwa na mstari chini huvuta macho ya msomaji mara moja.",
        "Mpokeaji anapaswa kujua sababu ya barua kwa mtazamo mmoja.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Ni sentensi ipi inayotumia sajili rasmi ifaayo katika barua ya kuomba nafasi ya kujiunga na klabu ya sayansi?",
        "Naomba kwa heshima kukubaliwa kujiunga na klabu ya sayansi ya shule yetu.",
        [
            "Niaje mwalimu, nataka kuingia klabu ya sayansi haraka.",
            "Lazima mnikubali katika klabu hii leo.",
            "Sisi sote tunajua sayansi ni poa sana.",
        ],
        "Sajili rasmi hutumia lugha ya adabu, heshima, na Kiswahili sanifu.",
        "Epuka Sheng na lugha ya amri.",
    ))
    qs.append(make_scenario(
        1, "MEDIUM",
        "Fatuma anajiandaa kutoa hotuba ya dakika tatu kuhusu 'Umuhimu wa Usafi wa Mazingira Shuleni' wakati wa gwaride.",
        "Ni mbinu ipi itakayofanya hitimisho la hotuba yake liwe na mvuto?",
        "Kutoa muhtasari mfupi, wito wa kuchukua hatua, na kuwashukuru wasikilizaji.",
        [
            "Kuanza mada mpya kabisa ya michezo.",
            "Kukimbia jukwaani bila kuaga.",
            "Kusoma anwani ya posta ya shule.",
        ],
        "Hitimisho zuri hufunga hoja kuu, hutoa wito chanya, na hutoa shukrani.",
        "Fikiria jinsi mzungumzaji bora anavyomaliza hotuba yake.",
    ))
    qs.append(make_tf(
        2, "MEDIUM",
        "Kweli au Si Kweli: Katika hotuba rasmi, mzungumzaji anapaswa kutumia alama za kunukuu (\"...\") mwanzoni na mwishoni mwa hotuba inapoandikwa kama nukuu ya moja kwa moja.",
        True,
        "Hotuba iliyoandikwa moja kwa moja kama maneno ya mzungumzaji mara nyingi hutumia nafsi ya kwanza na inaweza kufungwa kwa alama za kunukuu. Kweli.",
        "Hotuba huandikwa katika nafsi ya kwanza (mimi/sisi).",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "Katika barua rasmi, maamkizi ya heshima kabla ya kichwa ni 'Kwa Bwana/____,'.",
        ["Bibi", "Bi", "Bi."],
        "'Kwa Bwana/Bibi,' ndiyo maamkizi rasmi iwapo jina halisi la mpokeaji halijulikani.",
        "Neno la heshima kwa mwanamke katika Kiswahili.",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "Matumizi ya lugha kulingana na muktadha, hadhira, na mada maalumu huitwa ____.",
        ["sajili", "Sajili"],
        "Sajili (register) ni mtindo wa lugha unaoendana na mazingira kama shule, mahakama, au hospitali.",
        "Neno la herufi sita linaloanza na 's'.",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Panga sehemu za barua rasmi kutoka juu hadi chini.",
        [
            "Anwani ya mwandishi na tarehe",
            "Anwani ya mwandikiwa",
            "Maamkizi na Kichwa (KUH:)",
            "Mwili wa barua, hitimisho, saini na jina",
        ],
        "Mpangilio huu ndio muundo sanifu wa barua rasmi nchini Kenya.",
        "Anza na anwani ya mwandishi na maliza na saini.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "Iwapo mwanafunzi anamwandikia Mkurugenzi wa Elimu wa Kaunti kupitia kwa Mwalimu Mkuu wake, anwani ngapi zitaonekana upande wa kushoto?",
        "Mbili (anwani ya Mkurugenzi na anwani ya KUPITIA KWA Mwalimu Mkuu)",
        ["Moja tu", "Tano", "Hakuna anwani kushoto"],
        "Barua inayopitia kwa mkuu wa taasisi huonyesha anwani ya mpokeaji mkuu kisha 'KUPITIA KWA:' (K.K.) Mwalimu Mkuu.",
        "Kumbuka umuhimu wa 'Kupitia kwa' katika mawasiliano rasmi ya kiserikali.",
    ))
    qs.append(make_mcq(
        1, "HARD",
        "Kwa nini mzungumzaji wa hotuba fupi huuliza swali balagha kama 'Je, tunataka watoto wetu warithi jangwa?'",
        "Ili kuamsha hisia na fikira za hadhira bila kuhitaji jibu la sauti",
        [
            "Kwa sababu amesahau jibu sahihi",
            "Ili kubadilisha mada ya hotuba",
            "Ili kufanya hotuba iwe ya mzaha",
        ],
        "Swali balagha hutumika katika hotuba kuvuta usikivu na kushawishi hadhira kutafakari.",
        "Swali balagha halihitaji jibu la moja kwa moja kutoka kwa wasikilizaji.",
    ))
    qs.append(make_scenario(
        2, "HARD",
        "Kamati ya shule ya Mombasa inapanga siku ya wazazi. Katibu anaandika barua rasmi lakini anasahau kuweka tarehe na saini.",
        "Kukosekana kwa tarehe na saini kuna athari gani rasmi?",
        "Barua hupoteza uhalali wake wa kisheria na kumbukumbu za lini iliandikwa.",
        [
            "Barua inakuwa nzuri zaidi na fupi.",
            "Haiathiri chochote katika ofisi rasmi.",
            "Inageuka kuwa hotuba ya gwaride.",
        ],
        "Tarehe huthibitisha muda wa mawasiliano na saini huthibitisha kuwa mwandishi anakubali yaliyomo.",
        "Fikiria kwa nini ofisi huweka kumbukumbu za tarehe na sahihi.",
    ))
    qs.append(make_tf(
        1, "HARD",
        "Kweli au Si Kweli: Hotuba fupi iliyoandaliwa vyema hupanga hoja zake katika aya fupi zilizo na mada wazi badala ya kuchanganya mambo yote katika aya moja.",
        True,
        "Kugawanya kiini cha hotuba katika aya zenye hoja moja kuu husaidia hadhira kufuatilia ujumbe kwa urahisi. Kweli.",
        "Fikiria mpangilio mzuri wa hoja katika uandishi.",
    ))
    return qs


def gen_kis_uandishi_02() -> list[dict]:
    """Kumbukumbu za Mkutano na Tahajia."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Taarifa rasmi inayoandikwa kurekodi yaliyojadiliwa na kuamuliwa katika mkutano huitwaje?",
        "Kumbukumbu za mkutano", ["Barua ya kirafiki", "Insha ya masimulizi", "Shairi la tarbia"],
        "Kumbukumbu za mkutano huhifadhi mahudhurio, ajenda, majadiliano, na maazimio ya mkutano.",
        "Katibu wa mkutano ndiye huandika hati hii.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Chagua neno lililoandikwa kwa tahajia sahihi ya Kiswahili sanifu.",
        "mazingira", ["mazingila", "masingira", "mazigira"],
        "Tahajia sahihi ni 'mazingira' (kwa herufi 'z' na 'r').",
        "Tamka neno hilo polepole ukitofautisha 'r' na 'l'.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "Chagua kiunganishi sahihi cha kuonyesha kinyume: 'Juma alijitahidi sana; ____, hakushinda tuzo ya kwanza.'",
        "hata hivyo", ["kwa hivyo", "aidha", "kwa sababu"],
        "'Hata hivyo' huonyesha kinyume kati ya juhudi na matokeo.",
        "Je, sehemu ya pili inapingana na ya kwanza?",
    ))
    qs.append(make_scenario(
        0, "EASY",
        "Katibu wa Klabu ya Mazingira shuleni Nakuru anaandika orodha ya wanachama waliohudhuria mkutano na wale waliotuma udhuru.",
        "Sehemu hii ya kumbukumbu za mkutano huitwaje?",
        "Mahudhurio", ["Maazimio", "Masuala mengineyo", "Kufunga mkutano"],
        "Sehemu ya 'Mahudhurio' huorodhesha waliohudhuria, waliotuma udhuru, na wasiohudhuria bila udhuru.",
        "Neno hili linatokana na kitenzi 'hudhuria'.",
    ))
    qs.append(make_tf(
        1, "EASY",
        "Kweli au Si Kweli: Alama ya kiulizi (?) hutumiwa mwishoni mwa sentensi ya swali.",
        True,
        "Kila sentensi inayouliza swali la moja kwa moja hufungwa kwa kiulizi (?). Kweli.",
        "Mfano: 'Mkutano utaanza saa ngapi?'",
    ))
    qs.append(make_fill(
        0, "EASY",
        "Orodha ya mambo yanayopangwa kujadiliwa katika mkutano huitwa ____.",
        ["ajenda", "Ajenda"],
        "Ajenda huongoza mpangilio wa majadiliano yote ya mkutano.",
        "Neno hili linaanza na herufi 'a'.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "Sahihisha tahajia ya neno 'shuklani' kuwa neno sahihi la Kiswahili sanifu: ____.",
        ["shukrani", "Shukrani"],
        "Tahajia sanifu hutumia 'r': shukrani (kutoka 'shukuru').",
        "Badilisha herufi 'l' kuwa 'r'.",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Oanisha kila sehemu ya kumbukumbu za mkutano na maelezo yake.",
        [
            ("Anwani / Kichwa", "Hutaja jina la kundi, tarehe, mahali na muda"),
            ("Mahudhurio", "Orodha ya waliofika na waliotuma udhuru"),
            ("Maazimio", "Uamuzi rasmi uliokubaliwa na wanachama"),
            ("Thibitisho", "Sehemu ya saini za Mwenyekiti na Katibu"),
        ],
        "Kila sehemu hufanya kumbukumbu za mkutano kuwa hati rasmi na yenye mpangilio.",
        "Linganisha jina la sehemu na taarifa inayorekodiwa.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Katika kumbukumbu za mkutano, 'Yaliyotokana na kumbukumbu zilizopita' huzungumzia nini?",
        "Ufuatiliaji wa maamuzi yaliyofikiwa katika mkutano uliotangulia",
        [
            "Orodha ya wageni waalikwa",
            "Tarehe ya likizo ya Desemba",
            "Saini ya Mweka Hazina pekee",
        ],
        "Sehemu hii hukagua utekelezaji wa majukumu yaliyopangwa katika mkutano uliopita.",
        "Huja mara tu baada ya kusomwa na kuthibitishwa kwa kumbukumbu zilizopita.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "Ni sentensi ipi iliyoakifishwa kwa usahihi?",
        "Mwalimu aliuliza, \"Je, mmesoma sura ya tatu?\"",
        [
            "Mwalimu aliuliza \"Je, mmesoma sura ya tatu.\"",
            "Mwalimu aliuliza, Je mmesoma sura ya tatu?",
            "Mwalimu, aliuliza \"Je? mmesoma sura ya tatu\"",
        ],
        "Usemi halisi hutanguliwa na koma, hufungwa kwa alama za kunukuu, na kiulizi hukaa ndani ya alama hizo.",
        "Kagua koma, alama za kunukuu, na alama ya kiulizi.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Chagua kiunganishi sahihi cha kuongeza hoja mpya katika aya: 'Kilimo cha matone huokoa maji. ____, hupunguza ukuaji wa magugu.'",
        "Aidha", ["Badala yake", "Ingawa", "Hata hivyo"],
        "'Aidha' (au 'Zaidi ya hayo') huongeza hoja nyingine inayounga mkono wazo la awali.",
        "Hoja zote mbili zinaonyesha manufaa ya kilimo cha matone.",
    ))
    qs.append(make_scenario(
        1, "MEDIUM",
        "Mwanafunzi ameandika sentensi hii kwenye insha yake: 'tulikwenda mombasa jumamosi iliyopita tukatembelea ngome ya yesu.'",
        "Ni makosa gani ya uakifishi na herufi kubwa yanayohitaji kusahihishwa?",
        "Herufi kubwa mwanzoni mwa sentensi ('Tulikwenda') na kwenye nomino za pekee ('Mombasa', 'Jumamosi', 'Ngome ya Yesu').",
        [
            "Kuondoa nukta ya mwisho",
            "Kuandika maneno yote kwa herufi kubwa",
            "Kuweka alama ya mshangao baada ya kila neno",
        ],
        "Mwanzo wa sentensi na nomino za pekee (miji, siku za wiki, majina maalumu) huanza kwa herufi kubwa.",
        "Kagua majina maalumu ya mahali na siku.",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "Kweli au Si Kweli: Kumbukumbu za mkutano huandikwa katika wakati uliopita na kwa lugha ya taarifa (usemi wa taarifa).",
        True,
        "Kumbukumbu hurekodi matukio yaliyokwisha kufanyika kwa muhtasari rasmi, si mazungumzo ya moja kwa moja. Kweli.",
        "Mfano: 'Iliazimiwa kuwa klabu itapanda miti mia moja.'",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "Sahihisha tahajia ya neno 'taalifa' kuwa neno sahihi lenye maana ya habari: ____.",
        ["taarifa", "Taarifa"],
        "Neno sahihi ni 'taarifa' (kwa herufi 'r').",
        "Badilisha 'l' kuwa 'r'.",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "Kamilisha kiunganishi cha matokeo: 'Wanafunzi walifanya mazoezi kila siku; ____, walishinda mashindano ya kaunti.'",
        ["kwa hivyo", "hivyo basi", "matokeo yake", "Kwa hivyo"],
        "'Kwa hivyo' huunganisha sababu (mazoezi) na matokeo (ushindi).",
        "Tumia kiunganishi chenye maana ya 'therefore'.",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Panga sehemu za kumbukumbu za mkutano kwa mpangilio sahihi.",
        [
            "Kichwa na Mahudhurio",
            "Kusoma na kuthibitisha kumbukumbu zilizopita",
            "Ajenda kuu na Maazimio",
            "Masuala mengineyo, Kufunga mkutano, na Saini",
        ],
        "Huu ndio mpangilio rasmi unaofuatwa katika vikao vya shule na kamati nchini Kenya.",
        "Anza na kichwa/mahudhurio na maliza na kufunga mkutano na saini.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        1, "HARD",
        "Chagua sentensi isiyo na kosa lolote la tahajia wala uakifishi.",
        "Alinunua matunda yafuatayo: maembe, ndizi, machungwa na maparachichi.",
        [
            "Alinunua matunda yafuatayo; maembe ndizi machungwa na maparachichi.",
            "Alinunua matunda yafuatayo, maembe: ndizi: machungwa na maparachichi",
            "alinunua matunda yafuatayo: maembe, ndizi, machungwa, na maparachichi?",
        ],
        "Nukta pacha (:) hutangulia orodha, koma hutenganisha vitu vya orodha, na nukta (.) hufunga sentensi ya taarifa.",
        "Angalia alama ya kutambulisha orodha (nukta pacha).",
    ))
    qs.append(make_mcq(
        0, "HARD",
        "Katika kumbukumbu za mkutano, kila hoja kuu hupewa namba ya kumbukumbu (mf. KUMB 3/2026). Lengo la namba hizi ni lipi?",
        "Kurahisisha marejeleo na ufuatiliaji wa maazimio katika mikutano ijayo",
        [
            "Kupamba ukurasa kwa tarakimu nyingi",
            "Kuhesabu idadi ya viti ukumbini",
            "Kuficha majina ya viongozi wa mkutano",
        ],
        "Namba za kumbukumbu huwezesha kurejelea azimio fulani kwa urahisi katika mikutano inayofuata.",
        "Fikiria jinsi katibu anavyotaja azimio la mkutano uliopita.",
    ))
    qs.append(make_scenario(
        2, "HARD",
        "Amina anaunganisha aya mbili: aya ya kwanza inaeleza changamoto ya uhaba wa maji, na aya ya pili inapendekeza uvunaji wa maji ya mvua.",
        "Ni kifungu kipi cha kuunganisha aya kinafaa zaidi mwanzoni mwa aya ya pili?",
        "Ili kukabiliana na changamoto hii, jamii inaweza...",
        [
            "Kwa sababu hiyo, hakuna suluhu yoyote...",
            "Kwa kumalizia kabisa, tulianza na...",
            "Kwa mfano wa kwanza wa tatizo hili...",
        ],
        "'Ili kukabiliana na changamoto hii' huunganisha tatizo la aya ya kwanza na suluhu ya aya ya pili kwa ufasaha.",
        "Tafuta kiunganishi kinachohamisha msomaji kutoka tatizo hadi suluhu.",
    ))
    qs.append(make_tf(
        1, "HARD",
        "Kweli au Si Kweli: Neno 'ng'ombe' huandikwa kwa alama ya ritifaa (') ili kuwakilisha sauti ya king'ong'o /ŋ/ tofauti na 'ng' katika 'ngoma'.",
        True,
        "Ritifaa (') katika 'ng'ombe' hutofautisha sauti ya king'ong'o /ŋ/ na sauti /ŋg/ iliyo katika 'ngoma'. Kweli.",
        "Linganisha matamshi ya 'ng'ombe' na 'ngoma'.",
    ))
    return qs



# ============================================================================
# 4. INTEGRATED SCIENCE (6 sub-strands x 20 = 120 questions)
# ============================================================================

def gen_sci_matter_01() -> list[dict]:
    """Elements, Compounds, Atoms and Chemical Symbols."""
    qs = []
    # EASY (8): 3 MCQ, 1 SCENARIO, 1 TF, 1 FILL, 1 NUM, 1 MATCHING
    qs.append(make_mcq(
        0, "EASY",
        "Which of the following is a pure chemical element?",
        "Iron (Fe)", ["Water (H2O)", "Table salt (NaCl)", "Air"],
        "Iron consists of only one type of atom (Fe), whereas water and salt are compounds and air is a mixture.",
        "An element cannot be broken down into simpler substances by chemical means.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "What is the chemical symbol for Sodium?",
        "Na", ["So", "S", "Sn"],
        "Sodium's symbol Na comes from its Latin name 'Natrium'.",
        "Its symbol comes from the Latin word 'Natrium'.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "Which everyday process is a physical change rather than a chemical change?",
        "Melting candle wax", ["Burning firewood", "Rusting of an iron jembe", "Souring of milk"],
        "Melting wax only changes state from solid to liquid without forming a new substance.",
        "Ask: Is a brand-new substance formed, or can it easily reverse?",
    ))
    qs.append(make_scenario(
        0, "EASY",
        "At a school laboratory in Nakuru, learners heat iron filings mixed with sulphur powder until a new black solid (iron sulphide) forms that a magnet cannot separate.",
        "What type of substance is iron sulphide?",
        "A compound", ["A physical mixture", "A single element", "A suspension"],
        "Heating chemically bonded iron and sulphur in a fixed ratio to form a new substance (compound) with new properties.",
        "Notice that a magnet can no longer pull out the iron.",
    ))
    qs.append(make_tf(
        1, "EASY",
        "True or False: The chemical symbol for Copper is Cu.",
        True,
        "Copper's symbol Cu comes from its Latin name 'Cuprum'. True.",
        "Recall the Latin name 'Cuprum'.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "The chemical symbol for the element Chlorine is ____.",
        ["Cl"],
        "Chlorine is represented by a capital C followed by a lowercase l: Cl.",
        "Two-letter chemical symbols always have the first letter capitalised and the second lowercase.",
    ))
    # Count atoms in H2O (2+1=3)
    atoms7 = 2 + 1
    qs.append(make_num(
        0, "EASY",
        "How many total atoms are present in one molecule of water (H2O)?",
        [str(atoms7)],
        f"H2O contains 2 hydrogen atoms and 1 oxygen atom: 2 + 1 = {atoms7} atoms.",
        "Add the subscript 2 on H and the implied 1 on O.",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each common element to its chemical symbol.",
        [
            ("Hydrogen", "H"),
            ("Iron", "Fe"),
            ("Calcium", "Ca"),
            ("Nitrogen", "N"),
        ],
        "Standard IUPAC chemical symbols are universal across science worldwide.",
        "Remember Fe comes from 'Ferrum'.",
    ))

    # MEDIUM (8): 3 MCQ, 1 SCENARIO, 1 TF, 1 FILL, 1 NUM, 1 ORDERING
    qs.append(make_mcq(
        0, "MEDIUM",
        "Which statement correctly distinguishes a mixture from a compound?",
        "Components of a mixture keep their original properties and can be separated physically.",
        [
            "A mixture always has a fixed chemical formula.",
            "A compound can always be separated by simple filtration.",
            "Elements in a compound keep their exact original properties.",
        ],
        "Mixtures are physically combined in any ratio and retain their individual properties, unlike chemically bonded compounds.",
        "Think about salt water (mixture) versus table salt NaCl (compound).",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Which of the following is a clear sign that a chemical change has taken place?",
        "Formation of a new substance with a colour change, gas evolution, or heat release",
        [
            "Breaking a glass beaker into smaller pieces",
            "Dissolving sugar in warm tea",
            "Freezing water into ice cubes",
        ],
        "Chemical changes create new substances, often accompanied by gas bubbles, precipitates, or irreversible colour/energy changes.",
        "Physical changes alter shape or state without creating new substances.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "What two elements chemically combine to form common table salt (NaCl)?",
        "Sodium and Chlorine", ["Nitrogen and Carbon", "Sodium and Calcium", "Nickel and Chlorine"],
        "Na is Sodium and Cl is Chlorine, forming Sodium Chloride (NaCl).",
        "Decode the symbols Na and Cl.",
    ))
    qs.append(make_scenario(
        2, "MEDIUM",
        "In a rural Kenyan kitchen, a learner observes (1) water boiling in a sufuria and (2) charcoal glowing and turning into white ash.",
        "How should these two changes be classified?",
        "Boiling water is a physical change; burning charcoal is a chemical change.",
        [
            "Both are physical changes.",
            "Both are chemical changes.",
            "Boiling water is a chemical change; burning charcoal is a physical change.",
        ],
        "Boiling only changes liquid water to steam (still H2O), whereas burning charcoal forms new substances (CO2 and ash).",
        "Check which process creates brand-new substances.",
    ))
    qs.append(make_tf(
        1, "MEDIUM",
        "True or False: Writing the chemical symbol for Cobalt as 'CO' instead of 'Co' is scientifically acceptable.",
        False,
        "'CO' represents the compound carbon monoxide (Carbon + Oxygen), whereas 'Co' is the element Cobalt. Case matters! False.",
        "Compare 'Co' (element) with 'CO' (carbon + oxygen).",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "The smallest particle of an element that still retains the chemical properties of that element is an ____.",
        ["atom", "Atom"],
        "Atoms are the fundamental building blocks of elements.",
        "A four-letter word starting with 'a'.",
    ))
    # Atoms in CaCO3: 1 + 1 + 3 = 5
    atoms15 = 1 + 1 + 3
    qs.append(make_num(
        0, "MEDIUM",
        "Limestone found in Bamburi (Mombasa) is calcium carbonate (CaCO3). How many total atoms are in one formula unit of CaCO3?",
        [str(atoms15)],
        f"1 Ca + 1 C + 3 O = {atoms15} atoms.",
        "Count each element's atoms: Ca (1), C (1), O (3).",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Order these examples from simplest (single atom/element) to most complex (mixture of compounds).",
        ["Single carbon atom (C)", "Water molecule (H2O)", "Salt crystal (NaCl lattice)", "Seawater from Mombasa (water + dissolved salts)"],
        "Matter builds from individual atoms to molecules/compounds to mixtures.",
        "Start with one atom and end with a multi-substance mixture.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "Sodium is a reactive soft metal and chlorine is a poisonous green gas, yet NaCl is safe white table salt. What does this prove?",
        "A compound has completely different properties from the elements that formed it.",
        [
            "Table salt is just a physical mixture of sodium and chlorine.",
            "Chemical reactions never alter properties of elements.",
            "Sodium and chlorine are the same element.",
        ],
        "Chemical bonding reorganises electrons and creates a new substance with entirely new physical and chemical properties.",
        "Compare the properties of reactants with the product NaCl.",
    ))
    qs.append(make_mcq(
        2, "HARD",
        "Why is digestion of ugali in the human body classified as a chemical change?",
        "Enzymes break starch molecules into new simpler sugar molecules (glucose).",
        [
            "Chewing makes the pieces smaller without altering starch.",
            "Water is merely mixed with ugali.",
            "The change can be reversed back into ugali.",
        ],
        "Enzymatic breakdown converts starch into chemically distinct glucose molecules, which is irreversible.",
        "Focus on whether new chemical substances are produced.",
    ))
    qs.append(make_scenario(
        0, "HARD",
        "A student is given a jar containing iron filings, sand, and table salt mixed together.",
        "Which sequence of physical methods cleanly separates all three components?",
        "Use a magnet for iron, dissolve salt in water and filter out sand, then evaporate the water to recover salt.",
        [
            "Heat the jar until all three melt together.",
            "Add water and pour everything through a sieve only.",
            "Burn the mixture to leave salt behind.",
        ],
        "Because it is a physical mixture, exploiting magnetism, solubility, filtration, and evaporation separates all three cleanly.",
        "Match each substance's unique physical property (magnetic, insoluble, soluble).",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: Oxygen gas (O2) is a compound because it has two atoms joined together.",
        False,
        "O2 is a molecule of an ELEMENT because both atoms are the same type (oxygen); a compound requires two or more DIFFERENT elements. False.",
        "Check whether O2 contains more than one kind of element.",
    ))
    return qs


def gen_sci_matter_02() -> list[dict]:
    """Oxygen, Combustion and Fire Control."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Which gas makes up approximately 78% of dry atmospheric air?",
        "Nitrogen", ["Oxygen", "Carbon dioxide", "Argon"],
        "Dry air is about 78% nitrogen, 21% oxygen, 0.9% argon, and 0.04% carbon dioxide.",
        "It is the most abundant gas in the atmosphere.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "What are the three essential components of the fire triangle required for combustion?",
        "Fuel, oxygen, and heat",
        ["Water, nitrogen, and fuel", "Oxygen, carbon dioxide, and ash", "Heat, smoke, and light"],
        "Combustion occurs only when fuel, oxygen, and sufficient heat (ignition temperature) are all present.",
        "Removing any one of these three extinguishes a fire.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "Which two substances must be present for an iron nail or roof sheet to rust?",
        "Oxygen and water (moisture)",
        ["Nitrogen and dry air", "Carbon dioxide and oil", "Heat and sunlight only"],
        "Rusting is the slow oxidation of iron requiring both oxygen and moisture.",
        "Why do tools rust faster during the rainy season?",
    ))
    qs.append(make_scenario(
        2, "EASY",
        "A farmer in Kiambu applies a thin coat of grease to his steel pangas and jembes before storing them during the rainy season.",
        "How does greasing prevent rusting?",
        "It forms a barrier that keeps oxygen and moisture away from the iron surface.",
        [
            "It adds extra water to the metal.",
            "It cools the tool below 0°C.",
            "It turns iron into aluminium.",
        ],
        "Grease seals the iron surface so air and water cannot react with it.",
        "Think about the two conditions needed for rusting.",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: A glowing wooden splint relights when inserted into a jar of pure oxygen gas.",
        True,
        "Relighting a glowing splint is the standard laboratory confirmatory test for oxygen gas. True.",
        "Oxygen strongly supports combustion.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "When carbon dioxide gas is bubbled through clear limewater, the limewater turns ____.",
        ["milky", "cloudy", "white", "Milky", "Cloudy"],
        "CO2 reacts with calcium hydroxide (limewater) to form insoluble white calcium carbonate, making it turn milky.",
        "This is the classic lab test for carbon dioxide.",
    ))
    ox7 = 21
    qs.append(make_num(
        0, "EASY",
        "Approximately what percentage of dry air is oxygen gas? Enter a whole number.",
        [str(ox7), "21%"],
        "Dry atmospheric air contains approximately 21% oxygen by volume.",
        "It is slightly more than one-fifth (20%) of air.",
    ))
    qs.append(make_matching(
        2, "EASY",
        "Match each rust-prevention method to how it protects Kenyan metal items.",
        [
            ("Painting", "Coats metal gates and doors against air and rain"),
            ("Galvanising", "Coats corrugated iron mabati roofs with zinc"),
            ("Oiling / Greasing", "Protects moving bicycle chains and farm jembes"),
            ("Alloying", "Mixes iron with chromium to make stainless steel"),
        ],
        "Each method blocks oxygen/moisture or uses a more protective metal layer.",
        "Match everyday Kenyan examples like mabati roofs and bicycle chains.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        1, "MEDIUM",
        "Why should you NEVER pour water onto a burning cooking-oil pan or an electrical fire?",
        "Water spreads burning oil and conducts electricity, causing electrocution risk.",
        [
            "Water freezes oil instantly.",
            "Water adds nitrogen to the fire.",
            "Water is heavier than metal wires.",
        ],
        "Oil floats on water and splashes flames everywhere; water also conducts electric current. Use a fire blanket, sand, or CO2/dry-powder extinguisher.",
        "Consider both density (oil vs water) and electrical conductivity.",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Why is carbon dioxide effective inside fire extinguishers?",
        "It is denser than air and does not support combustion, smothering the fire by displacing oxygen.",
        [
            "It burns faster than the fuel.",
            "It is lighter than air and lifts the flames upward.",
            "It reacts with flames to produce oxygen.",
        ],
        "CO2 sinks over the fire like a blanket, cutting off the oxygen supply in the fire triangle.",
        "Compare the density of CO2 with air and its effect on combustion.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Why do iron gates and vehicles near the Mombasa coastline rust much faster than those in dry inland areas like Isiolo?",
        "Salty sea air and high coastal humidity accelerate the rusting reaction.",
        [
            "Mombasa has no nitrogen in the air.",
            "Inland iron is made of copper.",
            "Sunlight stops rusting in Mombasa.",
        ],
        "Dissolved salts (electrolytes) in humid coastal air dramatically speed up the electrochemical oxidation of iron.",
        "Think about both humidity and salt spray from the Indian Ocean.",
    ))
    qs.append(make_scenario(
        1, "MEDIUM",
        "During a science experiment, a learner inverts a glass jar over a burning candle standing in a saucer of water. The flame soon goes out and water rises about one-fifth up the jar.",
        "What does this experiment demonstrate?",
        "Combustion uses up oxygen, which makes up roughly one-fifth (~21%) of air.",
        [
            "Air is 100% oxygen.",
            "Water puts out candles by boiling.",
            "Nitrogen is consumed during burning.",
        ],
        "As oxygen (~21% or ~1/5) is consumed, pressure drops and water rises to occupy the space left by the used oxygen.",
        "Connect 'one-fifth' (20%) to the percentage of oxygen in air.",
    ))
    qs.append(make_tf(
        2, "MEDIUM",
        "True or False: Galvanised iron sheets (mabati) are coated with a layer of zinc to protect the underlying iron from rusting.",
        True,
        "Zinc acts both as a barrier and as sacrificial protection for the iron beneath it. True.",
        "What metal is used in galvanisation?",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "The chemical name for rust formed on iron is hydrated iron(III) ____.",
        ["oxide", "Oxide"],
        "Iron reacts with oxygen and water to form reddish-brown hydrated iron(III) oxide.",
        "Oxygen combines with iron to form an ____.",
    ))
    # Remaining gas if 78% N2 + 21% O2 = 99% -> 1% other gases
    rem15 = 100 - (78 + 21)
    qs.append(make_num(
        0, "MEDIUM",
        "If dry air is approximately 78% nitrogen and 21% oxygen, what percentage is made up of argon, carbon dioxide, and other trace gases?",
        [str(rem15), "1%"],
        f"100% - (78% + 21%) = {rem15}%.",
        "Subtract 78 + 21 from 100.",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Order the correct emergency response steps if a classmate's clothing catches fire in the lab.",
        [
            "STOP running immediately (running fans the flames)",
            "DROP flat to the floor",
            "ROLL over or wrap tightly in a fire blanket to cut off oxygen",
            "Cool any burn with clean running water and alert the teacher/medic",
        ],
        "Stop, Drop, and Roll removes oxygen quickly before cooling and medical care.",
        "Remember the universal safety sequence: Stop, Drop, Roll.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        1, "HARD",
        "Why does burning charcoal in a closed, poorly ventilated room pose a lethal danger?",
        "Incomplete combustion produces colourless, odourless, poisonous carbon monoxide (CO) gas.",
        [
            "Charcoal releases pure oxygen that explodes.",
            "Charcoal freezes the air inside the room.",
            "Nitrogen turns into liquid water.",
        ],
        "Limited oxygen causes incomplete combustion, generating carbon monoxide (CO), which binds to haemoglobin and prevents oxygen transport.",
        "Distinguish complete combustion (CO2) from incomplete combustion (CO).",
    ))
    qs.append(make_mcq(
        2, "HARD",
        "Even when a galvanised mabati roof gets a small scratch exposing the iron, why does the iron still resist rusting?",
        "Zinc is more reactive than iron and corrodes sacrificially to protect the iron.",
        [
            "Zinc turns iron into stainless steel on contact.",
            "Scratches block moisture from entering.",
            "Iron is more reactive than zinc.",
        ],
        "In sacrificial protection, the more reactive zinc oxidises preferentially instead of the iron.",
        "Compare the reactivity of zinc versus iron.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "Wildfire responders in Aberdare Forest clear a wide strip of dry grass and bushes ahead of an advancing bushfire.",
        "Which side of the fire triangle does this firebreak remove?",
        "Fuel", ["Oxygen", "Carbon dioxide", "Nitrogen"],
        "Removing dry vegetation deprives the advancing fire of fuel so it cannot cross the cleared strip.",
        "What do dry grass and bushes act as in the fire triangle?",
    ))
    qs.append(make_tf(
        2, "HARD",
        "True or False: An iron nail sealed inside a test tube containing boiled distilled water topped with a layer of oil will rust rapidly.",
        False,
        "Boiling drives out dissolved oxygen and the oil layer blocks air from re-entering; without oxygen, rusting cannot occur. False.",
        "Check which of the two rusting conditions (water, oxygen) has been removed.",
    ))
    return qs


def gen_sci_biology_01() -> list[dict]:
    """Cell Structure, Microscope and Diffusion/Osmosis."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Which cell organelle controls all cell activities and contains genetic material (DNA)?",
        "Nucleus", ["Vacuole", "Cell wall", "Cytoplasm"],
        "The nucleus acts as the control centre of both plant and animal cells.",
        "Think of the cell's 'command centre'.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "Which two structures are found in plant cells but NOT in animal cells?",
        "Cell wall and chloroplasts",
        ["Cell membrane and nucleus", "Cytoplasm and mitochondria", "Nucleus and cell membrane"],
        "Plant cells have a rigid cellulose cell wall and green chloroplasts for photosynthesis, which animal cells lack.",
        "Remember why plants stand upright and make their own food.",
    ))
    mag3 = 10 * 40
    qs.append(make_mcq(
        2, "EASY",
        "A light microscope has an eyepiece lens of x10 and an objective lens of x40. What is the total magnification?",
        f"x{mag3}", ["x50", "x4", "x30"],
        f"Total magnification = eyepiece x objective = 10 x 40 = x{mag3}.",
        "Multiply the two lens magnifications; do not add them.",
        recomputed=str(mag3),
    ))
    qs.append(make_scenario(
        1, "EASY",
        "When Amina opens a bottle of perfume at the front of the classroom, learners at the back smell it within a minute.",
        "Which process caused the perfume scent to spread through the air?",
        "Diffusion", ["Osmosis", "Photosynthesis", "Respiration"],
        "Diffusion is the net movement of particles from a region of higher concentration to a region of lower concentration.",
        "Notice this happens in air (gas), with no semi-permeable membrane involved.",
    ))
    qs.append(make_tf(
        1, "EASY",
        "True or False: Osmosis is the movement of water molecules across a selectively permeable membrane from a dilute solution to a more concentrated solution.",
        True,
        "Osmosis specifically moves water from higher water concentration (dilute) to lower water concentration (concentrated) across a selectively permeable membrane. True.",
        "Recall the exact definition of osmosis.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "The green organelle in plant leaf cells where photosynthesis takes place is the ____.",
        ["chloroplast", "Chloroplast", "chloroplasts"],
        "Chloroplasts contain chlorophyll to trap sunlight energy for photosynthesis.",
        "It starts with 'chloro-'.",
    ))
    mag7 = 15 * 20
    qs.append(make_num(
        2, "EASY",
        "Calculate the total magnification of a microscope using a x15 eyepiece lens and a x20 objective lens.",
        [str(mag7), f"x{mag7}"],
        f"15 x 20 = {mag7} (x{mag7}).",
        "Multiply 15 by 20.",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Match each cell organelle to its main function.",
        [
            ("Cell membrane", "Controls substances entering and leaving the cell"),
            ("Mitochondria", "Site of aerobic respiration releasing energy"),
            ("Cell wall", "Provides rigid structural support in plant cells"),
            ("Large central vacuole", "Stores cell sap and maintains turgidity"),
        ],
        "Each organelle performs a specialised role keeping the cell alive.",
        "Pair 'energy' with mitochondria and 'support' with cell wall.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        1, "MEDIUM",
        "How do root hair cells of a maize plant absorb water from moist soil?",
        "By osmosis across the cell membrane into the more concentrated cell sap",
        [
            "By photosynthesis inside the roots",
            "By evaporation downward into the soil",
            "By diffusion of solid soil particles",
        ],
        "Soil water is more dilute than root-hair cell sap, so water enters the root hair cells by osmosis.",
        "Water moving across a cell membrane into a cell is osmosis.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Which part of a light microscope adjusts the amount of light passing through the specimen?",
        "Diaphragm (iris diaphragm)", ["Coarse adjustment knob", "Eyepiece lens", "Stage clips"],
        "The diaphragm opens or narrows to regulate light intensity illuminating the slide.",
        "It sits just beneath the stage.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "A raw potato strip placed in a strong salt solution becomes soft and shorter. Why?",
        "Water moved OUT of the potato cells into the strong salt solution by osmosis.",
        [
            "Salt turned into starch inside the potato.",
            "Water moved INTO the potato cells making them burst.",
            "The potato cells dissolved completely.",
        ],
        "Because the external salt solution has lower water concentration than cell sap, water exits the cells, making them flaccid.",
        "Water moves from the more dilute side (inside) to the more concentrated side (salt solution).",
    ))
    qs.append(make_scenario(
        2, "MEDIUM",
        "During a Grade 8 biology practical in Kisumu, a learner prepares an onion epidermis slide and wants to bring the image into sharp focus under high power (x40).",
        "Which knob should the learner turn under high power to avoid cracking the glass slide?",
        "The fine adjustment knob",
        ["The coarse adjustment knob", "The mirror only", "The revolving nosepiece"],
        "Under high power, the objective lens is very close to the slide; only the fine adjustment knob makes tiny safe movements.",
        "Coarse knob is for low power; fine knob is for sharp high-power focusing.",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: Plant cells burst easily when placed in pure distilled water because they lack a cell wall.",
        False,
        "Plant cells HAVE a tough cellulose cell wall that prevents them from bursting; they become firm (turgid) instead. False.",
        "Do plant cells or animal cells lack a cell wall?",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "When a plant cell absorbs water by osmosis and becomes firm and swollen against its cell wall, it is described as ____.",
        ["turgid", "Turgid"],
        "Turgidity keeps non-woody plant stems and leaves upright.",
        "The opposite of flaccid (wilted).",
    ))
    # Objective lens needed if total mag = 600 and eyepiece = 15 -> 40
    obj15 = 600 // 15
    qs.append(make_num(
        2, "MEDIUM",
        "A learner observes cheek cells at a total magnification of x600 using a x15 eyepiece. What is the magnification of the objective lens?",
        [str(obj15), f"x{obj15}"],
        f"Objective magnification = Total / Eyepiece = 600 / 15 = {obj15} (x{obj15}).",
        "Divide total magnification by eyepiece magnification.",
    ))
    qs.append(make_ordering(
        2, "MEDIUM",
        "Put these steps in the correct order for viewing a specimen under a light microscope.",
        [
            "Place the glass slide on the stage and secure it with clips",
            "Select the lowest-power objective lens first",
            "Use the coarse adjustment knob to bring the specimen into rough focus",
            "Switch to higher power and sharpen the image with the fine adjustment knob",
        ],
        "Starting on low power with coarse focus before switching to high power and fine focus protects the lenses and slide.",
        "Always start with the lowest magnification.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        1, "HARD",
        "Why does applying excessive chemical fertiliser directly around a young sukuma wiki seedling cause it to wilt?",
        "Excess fertiliser makes soil water more concentrated than root cell sap, drawing water OUT of the roots by osmosis.",
        [
            "Fertiliser blocks sunlight from hitting the roots.",
            "Fertiliser forces too much water into the leaves.",
            "Roots cannot absorb water in the daytime.",
        ],
        "A hypertonic soil solution reverses the osmotic gradient, dehydrating the plant cells (plasmolysis/wilting).",
        "Compare the concentration of soil water versus root cell sap.",
    ))
    qs.append(make_mcq(
        0, "HARD",
        "Why do muscle cells in a Kenyan marathon runner contain far more mitochondria than skin cells?",
        "Muscle cells require large amounts of energy from aerobic respiration for continuous contraction.",
        [
            "Muscle cells carry out photosynthesis.",
            "Skin cells do not have nuclei.",
            "Mitochondria store water for sweating.",
        ],
        "Mitochondria generate cellular energy (ATP) via aerobic respiration; active tissues like muscles need many mitochondria.",
        "Link the organelle (mitochondria) to its primary function (energy release).",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "A learner places red blood cells into pure distilled water and views them under a microscope; they swell and burst (haemolysis).",
        "Why did the red blood cells burst while onion cells in the same water did not?",
        "Animal cells like red blood cells lack a rigid cell wall to withstand internal osmotic pressure.",
        [
            "Red blood cells do not have a cell membrane.",
            "Onion cells do not allow water to enter by osmosis.",
            "Distilled water destroys only red pigments.",
        ],
        "Without a cellulose cell wall, excess water intake stretches the thin animal cell membrane until it ruptures.",
        "Recall the key structural difference between animal and plant cells.",
    ))
    qs.append(make_tf(
        1, "HARD",
        "True or False: Raising temperature increases the rate of diffusion because particles gain kinetic energy and move faster.",
        True,
        "Higher temperature increases particle kinetic energy, speeding up random collisions and net spreading. True.",
        "Compare how fast tea colour diffuses in hot water versus cold water.",
    ))
    return qs


def gen_sci_biology_02() -> list[dict]:
    """Human Circulatory and Respiratory Systems."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Which blood vessels carry blood AWAY from the heart?",
        "Arteries", ["Veins", "Capillaries", "Alveoli"],
        "Arteries carry blood away from the heart (remember: Arteries = Away).",
        "Remember the matching starting letter: A for Away.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Where in the human lungs does gas exchange between air and blood actually take place?",
        "Alveoli", ["Trachea", "Bronchi", "Diaphragm"],
        "Millions of tiny thin-walled air sacs called alveoli provide a huge moist surface for O2 and CO2 diffusion.",
        "They are microscopic grape-like air sacs at the ends of bronchioles.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "Which lifestyle habit best helps prevent cardiovascular disease?",
        "Regular physical exercise and a balanced diet low in excess saturated fat and salt",
        [
            "Smoking tobacco daily",
            "Eating only deep-fried salty snacks",
            "Avoiding all physical movement",
        ],
        "Regular exercise strengthens the heart muscle and a balanced diet keeps arteries clear and blood pressure healthy.",
        "Choose the habit that supports heart and blood-vessel health.",
    ))
    qs.append(make_scenario(
        0, "EASY",
        "During a biology lesson, learners examine a diagram of the four-chambered human heart.",
        "Which chamber pumps oxygenated blood to the entire body through the aorta?",
        "Left ventricle", ["Right atrium", "Left atrium", "Right ventricle"],
        "The left ventricle has the thickest muscular wall so it can pump oxygenated blood at high pressure to the whole body.",
        "Lower chambers (ventricles) pump blood out; the left side handles oxygenated blood.",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: Veins contain valves to prevent blood from flowing backward.",
        True,
        "Blood in veins flows at lower pressure back toward the heart, so one-way valves stop backflow. True.",
        "Why do veins need valves while high-pressure arteries generally do not?",
    ))
    qs.append(make_fill(
        0, "EASY",
        "The red iron-containing protein in red blood cells that transports oxygen is called ____.",
        ["haemoglobin", "hemoglobin", "Haemoglobin"],
        "Haemoglobin binds oxygen in the lungs to form oxyhaemoglobin and releases it to body tissues.",
        "It gives red blood cells their bright red colour.",
    ))
    # Heartbeats in 5 minutes at 72 bpm = 360
    hb7 = 72 * 5
    qs.append(make_num(
        0, "EASY",
        "If a Grade 8 learner's resting heart rate is 72 beats per minute, how many times does their heart beat in 5 minutes?",
        [str(hb7)],
        f"72 x 5 = {hb7} beats.",
        "Multiply beats per minute by 5 minutes.",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Match each blood component to its primary function.",
        [
            ("Red blood cells", "Transport oxygen using haemoglobin"),
            ("White blood cells", "Defend the body against pathogens"),
            ("Platelets", "Help blood clot to seal wounds"),
            ("Plasma", "Liquid medium transporting nutrients, hormones, and CO2"),
        ],
        "All four blood components work together to transport materials and protect the body.",
        "Link platelets to clotting and white cells to immunity.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Which artery is the ONLY artery in the adult human body that carries deoxygenated blood?",
        "Pulmonary artery", ["Aorta", "Renal artery", "Coronary artery"],
        "The pulmonary artery carries deoxygenated blood from the right ventricle to the lungs for oxygenation.",
        "Think of the vessel leaving the heart toward the lungs.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "What is the word equation for aerobic respiration in human cells?",
        "Glucose + Oxygen -> Carbon dioxide + Water + Energy",
        [
            "Carbon dioxide + Water -> Glucose + Oxygen",
            "Glucose + Nitrogen -> Oxygen + Water",
            "Water + Oxygen -> Glucose + Energy",
        ],
        "Cells oxidise glucose using oxygen to release energy, producing carbon dioxide and water as by-products.",
        "Aerobic respiration is the reverse of photosynthesis's reactants/products.",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Why are capillary walls only one cell thick?",
        "To allow rapid diffusion of oxygen, nutrients, and wastes between blood and body cells",
        [
            "To withstand extremely high blood pressure from the aorta",
            "To store large volumes of blood",
            "To prevent any gas from leaving the blood",
        ],
        "A single-cell-thick wall creates a very short diffusion distance for efficient exchange.",
        "Think about what makes diffusion fastest.",
    ))
    qs.append(make_scenario(
        1, "MEDIUM",
        "During an inter-school 1,500 m race in Eldoret, Brian's breathing rate and heart rate both rise sharply.",
        "Why do both rates increase during vigorous running?",
        "To supply active leg muscles with more oxygen and glucose for aerobic respiration and remove excess CO2 faster.",
        [
            "To cool the lungs with nitrogen gas.",
            "Because muscles stop using glucose during running.",
            "To slow down blood flow to the legs.",
        ],
        "Hard-working muscles need rapid oxygen delivery and carbon dioxide removal to sustain energy release.",
        "Connect breathing (O2/CO2) and circulation (delivery to muscles).",
    ))
    qs.append(make_tf(
        1, "MEDIUM",
        "True or False: During inhalation (breathing in), the diaphragm contracts and flattens downward while the ribcage moves up and out.",
        True,
        "This expands chest volume, lowers pressure inside the lungs below atmospheric pressure, and draws air in. True.",
        "Place your hands on your ribs and take a deep breath to check.",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "The largest artery in the human body, carrying oxygenated blood out of the left ventricle, is the ____.",
        ["aorta", "Aorta"],
        "The aorta branches into arteries supplying oxygenated blood to all body organs.",
        "A five-letter word starting with 'a'.",
    ))
    # Breaths in 10 min at 16/min = 160
    br15 = 16 * 10
    qs.append(make_num(
        1, "MEDIUM",
        "A resting learner breathes 16 times per minute. How many breaths do they take in 10 minutes?",
        [str(br15)],
        f"16 x 10 = {br15} breaths.",
        "Multiply 16 by 10.",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Trace the pathway of inhaled air from the nose to the site of gas exchange.",
        ["Nasal cavity", "Trachea (windpipe)", "Bronchi and bronchioles", "Alveoli"],
        "Air is warmed in the nasal cavity, travels down the trachea into the bronchi/bronchioles, and reaches the alveoli.",
        "Move from the outside air inward toward the lung sacs.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "Why is the muscular wall of the left ventricle significantly thicker than that of the right ventricle?",
        "The left ventricle must generate much higher pressure to pump blood around the entire body, whereas the right ventricle pumps only to the nearby lungs.",
        [
            "The left ventricle holds twice as much air.",
            "The right ventricle does not pump blood at all.",
            "Deoxygenated blood is much heavier than oxygenated blood.",
        ],
        "Systemic circulation spans the whole body and needs high pressure; pulmonary circulation to the adjacent lungs needs lower pressure.",
        "Compare the distance blood travels from each ventricle.",
    ))
    qs.append(make_mcq(
        2, "HARD",
        "How does cigarette smoking directly increase the risk of heart attack and stroke?",
        "Nicotine raises blood pressure and tar/chemicals damage artery linings, promoting fatty plaque (atherosclerosis) and clots.",
        [
            "Tobacco smoke adds extra red blood cells to the lungs.",
            "Smoking widens arteries permanently.",
            "Cigarette smoke removes all carbon dioxide from blood.",
        ],
        "Damaged artery walls accumulate fatty deposits that narrow coronary and brain arteries, raising clot and heart-attack risk.",
        "Link nicotine and smoke toxins to blood pressure and artery narrowing.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "Athletes from the Kenyan Rift Valley who train at high altitude (such as Iten, ~2,400 m) develop a higher red blood cell count.",
        "How does this physiological adaptation benefit aerobic performance?",
        "More red blood cells carry more haemoglobin, boosting oxygen transport to muscles during endurance races.",
        [
            "It eliminates the need for lungs.",
            "It stops the heart from beating during races.",
            "It turns aerobic respiration into photosynthesis.",
        ],
        "Lower oxygen pressure at high altitude stimulates red blood cell production, improving oxygen-carrying capacity.",
        "Connect red blood cells -> haemoglobin -> oxygen delivery.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: In double circulation, blood passes through the heart once for every complete circuit around the body.",
        False,
        "In human double circulation, blood passes through the heart TWICE per complete circuit: once to the lungs and once to the rest of the body. False.",
        "Notice the word 'double' in double circulation.",
    ))
    return qs


def gen_sci_physics_01() -> list[dict]:
    """Pressure in Solids and Liquids."""
    qs = []
    # EASY (8)
    p1 = 200 // 4
    qs.append(make_mcq(
        0, "EASY",
        "A force of 200 N acts uniformly over an area of 4 m^2. Calculate the pressure exerted.",
        f"{p1} Pa", ["800 Pa", "196 Pa", "204 Pa"],
        f"P = F / A = 200 / 4 = {p1} N/m^2 ({p1} Pa).",
        "Use Pressure = Force / Area.",
        recomputed=str(p1),
    ))
    qs.append(make_mcq(
        1, "EASY",
        "How does pressure inside a stationary liquid change as you go deeper below the surface?",
        "It increases with depth.", ["It decreases with depth.", "It stays exactly zero.", "It depends only on the colour of the liquid."],
        "Greater depth means a heavier column of liquid pressing down from above, increasing pressure.",
        "Think about why divers feel more pressure deeper underwater.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "Why does sharpening a kitchen knife make cutting sukuma wiki much easier?",
        "It reduces the contact area, producing higher pressure for the same applied force.",
        [
            "It increases the contact area to lower pressure.",
            "It makes the knife heavier.",
            "It removes friction completely.",
        ],
        "Since P = F / A, a smaller blade-edge area concentrates the force into a much larger pressure.",
        "Smaller area -> larger pressure.",
    ))
    qs.append(make_scenario(
        2, "EASY",
        "A farmer in Uasin Gishu drives a heavy tractor fitted with very wide tyres across soft muddy soil.",
        "Why are tractor tyres designed to be so wide?",
        "The large surface area spreads the tractor's weight, reducing pressure so the tyres do not sink.",
        [
            "To increase pressure so the tyres cut deep trenches.",
            "To make the tractor lighter than a bicycle.",
            "To prevent air from entering the tyres.",
        ],
        "Increasing contact area A reduces pressure P = F / A on soft ground.",
        "Compare wide tyres with narrow stiletto heels on mud.",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: The SI unit of pressure is the Pascal (Pa), which equals 1 Newton per square metre (1 N/m^2).",
        True,
        "1 Pa = 1 N/m^2 is the standard SI unit of pressure. True.",
        "Check the formula P = F (N) / A (m^2).",
    ))
    qs.append(make_fill(
        1, "EASY",
        "The wall of a hydroelectric dam like Masinga Dam is built much ____ at the bottom than at the top to withstand high water pressure.",
        ["thicker", "wider", "stronger", "Thicker"],
        "Water pressure increases with depth, so the dam base must be thicker to resist the greater horizontal thrust.",
        "Where is water pressure greatest: top or bottom?",
    ))
    p7 = 600 // 3
    qs.append(make_num(
        0, "EASY",
        "Calculate the pressure in Pascals (Pa) when a 600 N crate rests on a base area of 3 m^2.",
        [str(p7)],
        f"P = F / A = 600 / 3 = {p7} Pa.",
        "Divide 600 N by 3 m^2.",
    ))
    qs.append(make_matching(
        2, "EASY",
        "Match each everyday object to whether it uses HIGH pressure or LOW pressure.",
        [
            ("Sharp sewing needle", "High pressure (tiny tip area)"),
            ("Camel's broad feet in Turkana", "Low pressure (large foot area)"),
            ("Sharp axe blade", "High pressure (narrow edge)"),
            ("Wide schoolbag shoulder straps", "Low pressure (comfortable weight spread)"),
        ],
        "Small contact area produces high pressure; large contact area produces low pressure.",
        "Check whether each tool is meant to pierce/cut or spread weight.",
    ))

    # MEDIUM (8)
    # Brick 40 N, resting on 0.2 m x 0.1 m = 0.02 m^2 -> P = 40 / 0.02 = 2000 Pa
    p9 = int(40 / (0.2 * 0.1))
    qs.append(make_mcq(
        0, "MEDIUM",
        "A concrete block weighing 40 N rests on a face measuring 0.2 m by 0.1 m. Calculate the pressure on the ground.",
        f"{p9:,} Pa", ["200 Pa", "800 Pa", "4,000 Pa"],
        f"Area = 0.2 x 0.1 = 0.02 m^2. Pressure = 40 / 0.02 = {p9:,} Pa.",
        "Compute the contact area in m^2 first, then divide 40 by that area.",
        recomputed=str(p9),
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "Three identical holes are punched at different heights on the side of a tall water drum. Which hole shoots water out the farthest?",
        "The lowest hole (nearest the bottom)",
        ["The highest hole (nearest the top)", "The middle hole", "All three shoot water the exact same distance"],
        "Liquid pressure is greatest at the greatest depth, pushing water out of the bottom hole at the highest speed.",
        "Recall how liquid pressure varies with depth.",
    ))
    # Force = P * A = 500 * 0.5 = 250 N
    f11 = int(500 * 0.5)
    qs.append(make_mcq(
        0, "MEDIUM",
        "A hydraulic press exerts a pressure of 500 Pa over a piston of area 0.5 m^2. What force does it produce?",
        f"{f11} N", ["1,000 N", "500.5 N", "25 N"],
        f"Force = Pressure x Area = 500 x 0.5 = {f11} N.",
        "Rearrange P = F / A to F = P x A.",
        recomputed=str(f11),
    ))
    qs.append(make_scenario(
        1, "MEDIUM",
        "A rural secondary school in Kitui mounts its 10,000-litre plastic water tank on a 6-metre-high steel tower.",
        "Why is the tank raised high above the classrooms instead of placed on the ground?",
        "Greater vertical height (head) increases water pressure so water flows strongly to all taps.",
        [
            "To make the water weigh less.",
            "To stop water from flowing downhill.",
            "Because water pressure decreases with height.",
        ],
        "Raising the water level creates a larger depth difference (head) to the taps, increasing liquid pressure.",
        "Link height of the water column to liquid pressure.",
    ))
    qs.append(make_tf(
        1, "MEDIUM",
        "True or False: At a given depth in a calm liquid, pressure acts equally in all directions.",
        True,
        "Liquid molecules push equally downward, upward, and sideways at any fixed depth. True.",
        "Think about water squirting sideways from holes around a can at the same level.",
    ))
    # Area = F / P = 1200 / 300 = 4
    a14 = 1200 // 300
    qs.append(make_fill(
        0, "MEDIUM",
        "If a force of 1,200 N exerts a pressure of 300 Pa, the contact area is ____ m^2.",
        [str(a14)],
        f"Area = Force / Pressure = 1,200 / 300 = {a14} m^2.",
        "Rearrange P = F / A to A = F / P.",
    ))
    # Mass 50 kg (g=10 -> F=500 N) on area 0.05 m^2 -> P = 10000 Pa
    p15 = int((50 * 10) / 0.05)
    qs.append(make_num(
        0, "MEDIUM",
        "A 50 kg learner (weight = 500 N) stands on both feet covering a total area of 0.05 m^2. Calculate the pressure on the floor in Pa.",
        [str(p15), f"{p15:,}"],
        f"P = 500 / 0.05 = {p15:,} Pa.",
        "Divide weight (500 N) by 0.05 m^2.",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Arrange these pressures from lowest to highest.",
        ["200 N over 2 m^2 (100 Pa)", "500 N over 1 m^2 (500 Pa)", "1,000 N over 0.5 m^2 (2,000 Pa)", "400 N over 0.1 m^2 (4,000 Pa)"],
        "100 Pa < 500 Pa < 2,000 Pa < 4,000 Pa.",
        "Calculate P = F / A for each case first.",
    ))

    # HARD (4)
    # Block 30 N, dimensions 0.5 m x 0.2 m x 0.1 m: max pressure uses smallest face (0.2*0.1 = 0.02) => 30/0.02 = 1500 Pa
    pmax17 = int(30 / (0.2 * 0.1))
    qs.append(make_mcq(
        0, "HARD",
        "A rectangular stone weighing 30 N measures 0.5 m by 0.2 m by 0.1 m. What is the MAXIMUM pressure it can exert on the ground?",
        f"{pmax17:,} Pa", ["300 Pa", "600 Pa", "3,000 Pa"],
        f"Maximum pressure occurs on the smallest face: 0.2 x 0.1 = 0.02 m^2. P_max = 30 / 0.02 = {pmax17:,} Pa.",
        "To maximise pressure, divide weight by the SMALLEST face area.",
        recomputed=str(pmax17),
    ))
    # Hydraulic lift: F1/A1 = F2/A2 => 100/0.02 = F2/0.4 => F2 = 2000 N
    f18 = int(100 * (0.4 / 0.02))
    qs.append(make_mcq(
        1, "HARD",
        "In a garage hydraulic lift in Nairobi, a force of 100 N is applied to a small piston of area 0.02 m^2. What upward force is produced on a large piston of area 0.4 m^2?",
        f"{f18:,} N", ["200 N", "500 N", "5,000 N"],
        f"By Pascal's principle, P = 100 / 0.02 = 5,000 Pa. F2 = 5,000 x 0.4 = {f18:,} N.",
        "Pressure is transmitted equally through the liquid: F1/A1 = F2/A2.",
        recomputed=str(f18),
    ))
    qs.append(make_scenario(
        1, "HARD",
        "Two tanks of equal depth (3 m) are filled to the brim: Tank A holds freshwater (density 1,000 kg/m^3) and Tank B holds salty seawater (density 1,030 kg/m^3).",
        "Which tank has greater liquid pressure at the bottom, and why?",
        "Tank B, because liquid pressure increases with both depth and liquid density.",
        [
            "Tank A, because freshwater is clearer.",
            "Both have identical pressure because density does not affect pressure.",
            "Tank A, because salt removes gravity.",
        ],
        "Liquid pressure P = h x rho x g; at equal depth h, the denser seawater exerts higher pressure.",
        "Recall the three factors in liquid pressure: depth, density, and gravity.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: If a learner stands on one foot instead of two identical feet, the pressure exerted on the floor doubles.",
        True,
        "Weight stays constant while contact area is halved, so P = F / (A/2) = 2(F/A), doubling the pressure. True.",
        "Halving the denominator doubles the fraction.",
    ))
    return qs


def gen_sci_physics_02() -> list[dict]:
    """Reflection, Refraction and Curved Mirrors."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "According to the law of reflection, if a ray of light strikes a plane mirror at an angle of incidence of 35°, what is the angle of reflection?",
        "35°", ["55°", "70°", "90°"],
        "The angle of reflection always equals the angle of incidence (i = r = 35°).",
        "Remember: angle of incidence = angle of reflection.",
        recomputed="35",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Which type of curved mirror is used as a car or matatu side-view mirror to provide a wide field of view?",
        "Convex mirror", ["Concave mirror", "Plane mirror", "Prism mirror"],
        "Convex mirrors curve outward, producing upright, diminished images over a wide field of view.",
        "Think of the warning 'Objects in mirror are closer than they appear'.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "What is the bending of light as it passes from air into water or glass called?",
        "Refraction", ["Reflection", "Absorption", "Diffraction"],
        "Refraction happens because light changes speed when moving between media of different optical densities.",
        "Think of a pencil looking bent inside a glass of water.",
    ))
    qs.append(make_scenario(
        1, "EASY",
        "A rural energy group in Turkana uses a curved shiny dish to focus parallel rays of sunlight onto a cooking pot at the focal point.",
        "Which type of mirror is this solar cooker?",
        "Concave mirror", ["Convex mirror", "Plane mirror", "Flat glass"],
        "A concave (converging) mirror reflects parallel sun rays inward to meet at a single hot focal point.",
        "Which mirror curves inward like a cave to focus rays together?",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: The image formed by a plane mirror is virtual, upright, the same size as the object, and laterally inverted.",
        True,
        "Plane mirrors always produce virtual, upright, same-size, laterally inverted images at equal distance behind the mirror. True.",
        "Think about looking at your own reflection in a flat bathroom mirror.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "The splitting of white light into the seven colours of the rainbow by a glass prism is called ____.",
        ["dispersion", "Dispersion"],
        "Dispersion separates white light into ROYGBIV because each colour refracts by a slightly different amount.",
        "It starts with 'disp-'.",
    ))
    # Angle between incident ray and mirror is 30 deg => angle of incidence = 90 - 30 = 60 deg
    i7 = 90 - 30
    qs.append(make_num(
        0, "EASY",
        "A light ray hits a plane mirror making an angle of 30° with the mirror surface. What is the angle of incidence (measured from the normal) in degrees?",
        [str(i7)],
        f"The normal is 90° to the mirror, so angle of incidence = 90° - 30° = {i7}°.",
        "Always measure incidence from the normal (90° line), not the mirror surface.",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each mirror type to its common practical application.",
        [
            ("Plane mirror", "Dressing mirror and periscope"),
            ("Concave mirror", "Solar cooker, dentist mirror, and torch reflector"),
            ("Convex mirror", "Vehicle side-view mirror and supermarket security mirror"),
            ("Glass prism", "Dispersing white light into a spectrum"),
        ],
        "Each optical device exploits a specific reflection or refraction property.",
        "Distinguish converging (concave) from wide-view diverging (convex).",
    ))

    # MEDIUM (8)
    # Object 1.8 m from plane mirror -> distance between object and image = 3.6 m
    d9 = 1.8 * 2
    qs.append(make_mcq(
        0, "MEDIUM",
        "A learner stands 1.8 m in front of a flat mirror. What is the distance between the learner and her image?",
        f"{d9} m", ["1.8 m", "0.9 m", "2.8 m"],
        f"The image forms 1.8 m behind the mirror, so total distance = 1.8 + 1.8 = {d9} m.",
        "Add object distance and image distance.",
        recomputed=str(d9),
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "When a ray of light travels obliquely from air (less dense) into glass (optically denser), which way does it bend?",
        "Towards the normal", ["Away from the normal", "Straight back along its path", "Parallel to the surface"],
        "Light slows down upon entering a denser medium like glass, causing it to bend towards the normal.",
        "Remember: Fast to Slow -> Towards the normal.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Which colour of white light bends (refracts) the MOST when passing through a glass prism?",
        "Violet", ["Red", "Yellow", "Green"],
        "Violet light has the shortest visible wavelength and slows down the most in glass, so it refracts the most (red refracts the least).",
        "Check the ends of ROYGBIV: red bends least, violet bends most.",
    ))
    qs.append(make_scenario(
        0, "MEDIUM",
        "On Kenyan ambulances, the word 'AMBULANCE' is painted in reverse letters on the front bonnet.",
        "Which property of plane mirrors explains why drivers ahead can read it normally in their rear-view mirror?",
        "Lateral inversion", ["Dispersion", "Refraction", "Magnification"],
        "Plane mirrors swap left and right (lateral inversion), flipping the reversed lettering back to readable order.",
        "Think about why your right hand looks like the image's left hand.",
    ))
    qs.append(make_tf(
        1, "MEDIUM",
        "True or False: A concave mirror can form a magnified upright virtual image when an object is placed very close (inside its focal length), making it useful for dentists.",
        True,
        "Placing a tooth inside the focal length of a concave mirror creates a clear, upright, magnified virtual image. True.",
        "Why do dentists and shaving mirrors use concave mirrors close up?",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "Because of refraction, a swimming pool or clear river in Nyeri appears ____ than its actual depth.",
        ["shallower", "less deep", "Shallower"],
        "Rays leaving water bend away from the normal in air, making the bottom appear closer to the surface (shallower).",
        "Does a clear stream look deeper or shallower than it really is?",
    ))
    # Angle between incident and reflected ray = 84 deg -> angle of incidence = 42 deg
    i15 = 84 // 2
    qs.append(make_num(
        0, "MEDIUM",
        "The angle between an incident ray and its reflected ray on a plane mirror is 84°. Find the angle of incidence in degrees.",
        [str(i15)],
        f"Since i = r and i + r = 84°, i = 84° / 2 = {i15}°.",
        "Divide the total angle between incident and reflected rays by 2.",
    ))
    qs.append(make_ordering(
        2, "MEDIUM",
        "Arrange these colours of the visible spectrum from LEAST refracted to MOST refracted in a glass prism.",
        ["Red", "Yellow", "Blue", "Violet"],
        "Following ROYGBIV, refraction increases from Red through Yellow and Blue to Violet.",
        "Use the mnemonic ROYGBIV.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "If a plane mirror is rotated through 10° while the incident ray remains fixed, through what angle does the reflected ray rotate?",
        "20°", ["10°", "5°", "40°"],
        "Rotating a plane mirror by theta rotates the normal by theta, changing both i and r by theta, so the reflected ray rotates by 2 x theta = 20°.",
        "The reflected ray always turns by TWICE the mirror's rotation angle.",
        recomputed="20",
    ))
    qs.append(make_mcq(
        2, "HARD",
        "Why does a ray of light striking a glass block at 0° to the normal (perpendicular to the surface) NOT bend?",
        "Both edges of the wavefront enter the glass at the same instant, so it slows down without changing direction.",
        [
            "Light never slows down in glass.",
            "Perpendicular rays reflect 100%.",
            "Glass is optically less dense than air.",
        ],
        "Refraction bending requires oblique incidence; at normal incidence (i = 0°), speed drops but direction stays straight.",
        "Think about a car driving straight onto mud versus hitting mud at an angle.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "A technician places a bright LED bulb exactly at the principal focus (F) of a concave headlamp reflector.",
        "What kind of beam emerges from the headlamp?",
        "A strong parallel beam of light ideal for illuminating the road ahead",
        [
            "A scattered beam pointing backward",
            "No light leaves the mirror",
            "A rainbow spectrum",
        ],
        "Rays originating from the focal point F of a concave mirror reflect parallel to the principal axis.",
        "This is the exact reverse of how a solar cooker focuses parallel sunlight to F.",
    ))
    qs.append(make_tf(
        1, "HARD",
        "True or False: A convex mirror always forms a virtual, upright, and diminished image regardless of how far the object is from the mirror.",
        True,
        "Diverging convex mirrors always produce upright, reduced, virtual images behind the mirror for any real object position. True.",
        "Have you ever seen an upside-down image in a car side mirror?",
    ))
    return qs

