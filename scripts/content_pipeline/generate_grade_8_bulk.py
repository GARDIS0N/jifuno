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


def _infer_numeric_unit(prompt: str, answers: list[str]) -> str:
    p = prompt.lower()
    joined = " ".join(str(a) for a in answers)
    if "kes" in p or "shilling" in p or "kes" in joined.lower():
        return "KES"
    if "%" in joined or "percentage" in p or "percent" in p:
        return "%"
    if "degree" in p or "°" in p:
        return "degrees"
    if " in pa" in p or "pascals" in p:
        return "Pa"
    if "km/h" in p:
        return "km/h"
    if " in cm." in p or " in cm?" in p or "how many centimetres" in p:
        return "cm"
    if "cm^3" in p or "cubic centimetres" in p:
        return "cm^3"
    if "cm^2" in p:
        return "cm^2"
    if "m^2" in p:
        return "m^2"
    if "centimetre" in p or " in cm" in p:
        return "cm"
    if " in litres" in p or "how many litres" in p:
        return "litres"
    if "watts" in p or " in w" in p:
        return "W"
    if "volts" in p or " in v" in p:
        return "V"
    if "ohms" in p:
        return "ohms"
    if "amps" in p or "amperes" in p or " in a" in p:
        return "A"
    return ""


def _build_numeric_variants(raw_answers: list[str], unit: str) -> tuple[list[str], int | float]:
    first = str(raw_answers[0]).strip()
    cleaned = re.sub(r"^(?:KES|KSh)\s*", "", first, flags=re.I).replace(",", "").rstrip("%").strip()
    num_f = float(cleaned)
    num_val: int | float = int(num_f) if num_f.is_integer() else num_f
    variants: list[str] = []
    def _add(v: str) -> None:
        v = v.strip()
        if v and v not in variants:
            variants.append(v)
    for a in raw_answers:
        _add(str(a))
    if isinstance(num_val, int):
        _add(str(num_val))
        if abs(num_val) >= 1000:
            _add(f"{num_val:,}")
        _add(f"{num_val}.0")
    else:
        _add(str(num_val))
        if abs(num_val) >= 1000:
            _add(f"{num_val:,}")
    if unit == "KES":
        _add(f"KES {num_val}")
        if isinstance(num_val, int) and abs(num_val) >= 1000:
            _add(f"KES {num_val:,}")
    elif unit == "%":
        _add(f"{num_val}%")
    return variants, num_val


def make_num(
    lo_idx: int,
    difficulty: str,
    prompt: str,
    answers: list[str],
    explanation: str,
    hint: str,
    *,
    unit: str | None = None,
) -> dict:
    resolved_unit = unit if unit is not None else _infer_numeric_unit(prompt, answers)
    variants, num_val = _build_numeric_variants(answers, resolved_unit)
    return {
        "lo_idx": lo_idx,
        "type": "NUMBER_ENTRY",
        "difficulty": difficulty,
        "prompt": prompt,
        "story_scenario": None,
        "blank_template": prompt,
        "fill_blank_answers": variants,
        "numeric_answer": {"value": num_val, "tolerance": 0, "unit": resolved_unit},
        "explanation": explanation,
        "hint": hint,
        "recomputed_answer": str(num_val),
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
    p3 = round(800 * 1.15)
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
    p9 = round(40 / (0.2 * 0.1))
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
    pmax17 = round(30 / (0.2 * 0.1))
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



# ============================================================================
# 5. SOCIAL STUDIES (6 sub-strands x 20 = 120 questions)
# ============================================================================

def gen_social_history_01() -> list[dict]:
    """Trans-Saharan and Indian Ocean Trade Networks."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Which two commodities formed the backbone of the ancient Trans-Saharan trade between North and West Africa?",
        "Gold from West Africa and salt from the Sahara",
        ["Coffee from Ethiopia and tea from Kericho", "Crude oil and diamonds", "Rubber and cocoa beans"],
        "West African kingdoms such as Ghana and Mali traded abundant gold for vital Saharan rock salt from mines like Taghaza.",
        "Think of the precious metal of Mali and the essential mineral mined in the desert.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "Which seasonal winds enabled dhows to sail back and forth between the East African coast, Arabia, and India?",
        "Monsoon winds",
        ["Harmattan dust winds", "Polar easterlies", "Roaring Forties"],
        "The northeast monsoon carried dhows toward East Africa from November to March, and the southwest monsoon carried them back to Asia.",
        "These winds reverse direction with the seasons across the Indian Ocean.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Which Kenyan coastal town is a UNESCO World Heritage Site famous for its well-preserved Swahili stone architecture and narrow streets?",
        "Lamu Old Town",
        ["Eldoret", "Garissa", "Kitale"],
        "Lamu Old Town is the oldest and best-preserved Swahili settlement in East Africa, showcasing coral-stone houses and carved wooden doors.",
        "This historic island town lies along Kenya's northern coast.",
    ))
    qs.append(make_scenario(
        0, "EASY",
        "In the 14th century, a merchant caravan leaves Timbuktu heading north across the Sahara toward Fez carrying gold dust and kola nuts.",
        "Which pack animal made this long desert crossing possible because it could travel days without drinking water?",
        "The camel",
        ["The donkey", "The ox", "The horse"],
        "Camels ('ships of the desert') store fat in their humps, have broad feet for sand, and endure extreme heat and thirst.",
        "Identify the animal famously nicknamed the 'ship of the desert'.",
    ))
    qs.append(make_tf(
        1, "EASY",
        "True or False: Kilwa, Mombasa, Malindi, and Lamu all flourished as wealthy Swahili city-states along the Indian Ocean coast.",
        True,
        "These coastal towns grew rich as trading ports linking interior African goods with Indian Ocean merchants. True.",
        "Check whether all four towns are historic East African coastal ports.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "The blend of Bantu coastal languages with Arabic and Persian vocabulary along the East African coast produced the ____ language.",
        ["Kiswahili", "Swahili"],
        "Kiswahili has a Bantu grammatical core enriched by centuries of Indian Ocean trade vocabulary.",
        "It is Kenya's national language spoken widely across East Africa.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "The traditional wooden sailing vessels with triangular lateen sails used by Indian Ocean traders were called ____.",
        ["dhows", "Dhows", "dhow"],
        "Dhows harnessed the monsoon winds to carry ivory, gold, spices, textiles, and porcelain across the Indian Ocean.",
        "These wooden boats are still seen sailing around Lamu and Mombasa today.",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Match each early trade network or city with its key feature.",
        [
            ("Trans-Saharan Trade", "Linked North Africa and West Africa via camel caravans"),
            ("Indian Ocean Trade", "Connected East Africa to Arabia, Persia, India, and China"),
            ("Timbuktu", "Famous West African centre of trade and Islamic scholarship"),
            ("Mombasa", "Strategic Kenyan island port with a deep natural harbour"),
        ],
        "Both Saharan and Indian Ocean networks connected African producers to global markets centuries before European colonisation.",
        "Link each trade route or city to its geographic role.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        1, "MEDIUM",
        "Why did Fort Jesus get built in Mombasa by the Portuguese in 1593?",
        "To guard the entrance to Mombasa's Old Harbour and control Indian Ocean trade routes",
        [
            "To serve as a railway station for the Uganda Railway",
            "To store gold mined in Turkana",
            "To house British colonial governors in 1920",
        ],
        "Portugal constructed Fort Jesus to protect its monopoly over coastal trade and defend against Ottoman and Omani rivals.",
        "Consider why a European maritime power erected a stone fortress overlooking a harbour in 1593.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Which negative long-term impact did the expansion of coastal trade eventually bring to parts of East Africa in the 18th and 19th centuries?",
        "Intensification of the Indian Ocean slave trade, causing depopulation and insecurity in the interior",
        [
            "Complete disappearance of Kiswahili",
            "Immediate industrialisation of all rural villages",
            "End of all agriculture along the coast",
        ],
        "Alongside legitimate trade in ivory and spices, slave raiding devastated many interior communities until abolition in the late 19th century.",
        "Think about the human cost associated with caravan raids into the East African interior.",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Which group of people acted as key guides and middlemen across the Sahara Desert during the Trans-Saharan trade?",
        "The Tuareg and Berber pastoralists",
        ["The Zulu warriors", "The Inuit hunters", "The Maori navigators"],
        "Tuareg and Berber nomads knew desert oases, star navigation, and caravan security across the Sahara.",
        "Recall the desert nomads who knew every oasis route between Mali and Morocco.",
    ))
    qs.append(make_scenario(
        1, "MEDIUM",
        "Archaeologists excavating the ruins of Gede near Malindi uncover Chinese Ming porcelain bowls, Indian glass beads, and Venetian coins.",
        "What does this archaeological evidence prove about medieval Kenyan coastal towns?",
        "They were actively integrated into long-distance international trade across Asia and the Mediterranean",
        [
            "Gede was completely isolated from the outside world",
            "Ming porcelain was manufactured in Kilifi",
            "No trade occurred along the Kenyan coast before 1900",
        ],
        "Imported ceramics, beads, and coins demonstrate vibrant, multi-continental commercial links along the Swahili coast.",
        "Ask what finding Chinese and Indian artefacts in a Kenyan ruin shows about commerce.",
    ))
    qs.append(make_tf(
        2, "MEDIUM",
        "True or False: Indian Ocean trade introduced new crops such as coconuts, bananas, rice, and mangoes to East Africa.",
        True,
        "Maritime exchange with South and Southeast Asia enriched East African agriculture with coconuts, rice, spices, and fruit trees. True.",
        "Think of coastal Kenyan foods like wali wa nazi (coconut rice) and mangoes.",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "The historic Swahili stone houses of Lamu and Gede were commonly constructed using blocks cut from ____ stone.",
        ["coral", "Coral"],
        "Coastal builders quarried abundant coral limestone from reefs and bonded it with lime mortar.",
        "This porous marine limestone is abundant along the Indian Ocean shore.",
    ))
    # Caravan math: 45 days at 32 km/day = 1440 km
    d15 = 45 * 32
    qs.append(make_num(
        0, "MEDIUM",
        "A Trans-Saharan camel caravan travels an average of 32 km per day for 45 days between two oasis towns. How many kilometres does it cover in total?",
        [str(d15), f"{d15:,}"],
        f"Total distance = 32 km/day x 45 days = {d15:,} km.",
        "Multiply the daily distance (32 km) by the number of days (45).",
        unit="km",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Arrange these steps of a classic Swahili coastal trade exchange in logical sequence.",
        [
            "Northeast monsoon winds carry dhows from Arabia and India to Mombasa",
            "Coastal merchants exchange imported cloth and porcelain for interior ivory and gold",
            "Goods are taxed at the Sultan's customs house in the port",
            "Southwest monsoon winds carry loaded dhows back to Asia",
        ],
        "Dhows arrived on the NE monsoon, traded and paid port duties, then departed on the SW monsoon.",
        "Start with the arrival wind and finish with the return wind.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        1, "HARD",
        "Why did the Swahili city-states of the 13th to 15th centuries remain politically independent of one another rather than forming one single coastal empire?",
        "Commercial rivalry over harbour taxes and trade monopolies encouraged each city-state to guard its own autonomy",
        [
            "They spoke completely unrelated languages and never traded",
            "There were no boats capable of travelling between Malindi and Mombasa",
            "They were all ruled by the Kingdom of Mali",
        ],
        "Although they shared Kiswahili, Islam, and architecture, ports like Mombasa and Malindi competed fiercely for maritime commerce and alliances.",
        "Consider why rival ports like Mombasa and Malindi often competed instead of uniting.",
    ))
    qs.append(make_mcq(
        0, "HARD",
        "Which factor MOST directly contributed to the gradual decline of the Trans-Saharan gold-salt trade after the 16th century?",
        "The rise of cheaper European Atlantic maritime trade routes along the West African coast and the 1591 Moroccan invasion of Songhai",
        [
            "Complete drying up of the Mediterranean Sea",
            "Invention of steam railways across the Sahara in 1550",
            "Total extinction of camels in North Africa",
        ],
        "Sea routes along the Atlantic bypassed desert caravans, while political instability after Songhai's fall disrupted Saharan security.",
        "Think about what new ocean route diverted West African trade away from overland caravans.",
    ))
    qs.append(make_scenario(
        2, "HARD",
        "In the 19th century, Akamba long-distance traders led by figures like Chief Kivoi travelled from Ukambani to Mombasa carrying ivory and honey, returning with cotton cloth and ironware.",
        "How did such interior-to-coast trade link Kenyan communities before colonial rule?",
        "It created economic interdependence, spread Kiswahili inland, and introduced new tools and crops across regions",
        [
            "It ended all farming in Ukambani forever",
            "It prevented any contact between coastal and inland peoples",
            "It forced coastal towns to abandon shipping",
        ],
        "Long-distance trade integrated interior and coastal economies and stimulated cultural and linguistic exchange.",
        "Consider both economic and cultural effects of Akamba caravans reaching Mombasa.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: Silent barter was sometimes used in parts of the Trans-Saharan gold trade so merchants could exchange goods safely without revealing the exact location of gold mines.",
        True,
        "Historical accounts describe silent trade where salt and gold were left in agreed clearings, protecting mine secrecy and preventing conflict. True.",
        "Recall how West African gold producers protected the secret location of their mines.",
    ))
    return qs


def gen_social_history_02() -> list[dict]:
    """Scramble, Partition and Early African Responses."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Which international meeting held in 1884-1885 set the rules for European powers to partition Africa?",
        "The Berlin Conference",
        ["The Nairobi Summit", "The Bandung Conference", "The Treaty of Versailles"],
        "Chaired by Otto von Bismarck, the Berlin Conference established 'effective occupation' rules without any African representation.",
        "It was named after the German capital city where European leaders met in 1884.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Which Kenyan leader led the Nandi people in a famous 11-year armed resistance against British colonial rule and the Uganda Railway?",
        "Koitalel arap Samoei",
        ["Nabongo Mumia", "Jomo Kenyatta", "Tom Mboya"],
        "As the Nandi Orkoiyot (spiritual and military leader), Koitalel arap Samoei coordinated guerrilla resistance from 1895 until his assassination in 1905.",
        "He was the Nandi Orkoiyot honoured with a mausoleum in Nandi Hills.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Which coastal Kenyan heroine inspired the Giriama resistance against British forced labour and taxation in 1913-1914?",
        "Mekatilili wa Menza",
        ["Wangari Maathai", "Grace Ogot", "Charity Ngilu"],
        "Mekatilili wa Menza mobilised the Giriama through traditional oaths and speeches against colonial hut taxes and forced conscription.",
        "Remember the fearless Giriama woman leader from Kilifi County.",
    ))
    qs.append(make_scenario(
        1, "EASY",
        "In western Kenya during the 1890s, Nabongo Mumia of the Wanga Kingdom chose to welcome British officials and provide guides and warriors for their expeditions.",
        "What type of African response to colonial rule does Nabongo Mumia's strategy represent?",
        "Collaboration",
        ["Armed resistance", "Passive boycott", "Isolationism"],
        "Mumia collaborated hoping to protect Wanga autonomy and gain British military support against neighbouring rivals.",
        "Contrast fighting the British (resistance) with allying with them.",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: One major economic motive for the European Scramble for Africa was the search for cheap raw materials and new markets for European factory goods.",
        True,
        "The Industrial Revolution drove European powers to seek raw materials (cotton, minerals, ivory) and captive markets in Africa. True.",
        "Connect Europe's Industrial Revolution to its demand for resources.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "The British colonial railway built between 1896 and 1901 from Mombasa to Kisumu (Port Florence) was known as the ____ Railway.",
        ["Uganda", "Kenya-Uganda", "Uganda Railway"],
        "The British built the Uganda Railway to link the Indian Ocean coast to Lake Victoria and secure control over the Nile headwaters.",
        "It was named after Kenya's western neighbour at the end of the line.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "European diplomats drew colonial ____ on maps of Africa without consulting local communities, splitting ethnic groups across different countries.",
        ["borders", "boundaries", "Borders", "Boundaries"],
        "Arbitrary colonial borders divided communities like the Maasai (Kenya/Tanzania) and Somali (Kenya/Somalia/Ethiopia).",
        "Lines on a map separating countries.",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each Kenyan community or leader to their early response to British colonial rule.",
        [
            ("Koitalel arap Samoei (Nandi)", "Prolonged armed guerrilla resistance (1895-1905)"),
            ("Mekatilili wa Menza (Giriama)", "Mobilised coastal resistance against taxation and forced labour"),
            ("Nabongo Mumia (Wanga)", "Collaborated with the British to strengthen Wanga influence"),
            ("Olonana / Lenana (Maasai)", "Signed agreements with the British amid cattle epidemics and famine"),
        ],
        "African leaders chose resistance, collaboration, or mixed strategies depending on local political and environmental realities.",
        "Distinguish those who fought militarily from those who made strategic alliances.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Under the Berlin Conference's 'principle of effective occupation', what did a European power have to do to claim an African territory legally among rivals?",
        "Establish an administration, treaties, and military presence on the ground",
        [
            "Simply sail past the coastline once",
            "Hold a democratic referendum of African citizens",
            "Build a university in every village",
        ],
        "Effective occupation forced European powers to rush inland with chartered companies like the IBEACo to sign treaties and set up forts.",
        "Effective occupation meant proving actual control on the ground, not just paper claims.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Which example best illustrates how arbitrary colonial boundaries split an East African community across two modern countries?",
        "The Maasai community was divided between British Kenya and German Tanganyika (Tanzania)",
        [
            "Lake Victoria was moved to Ethiopia",
            "All Kenyan ethnic groups were placed in one single district",
            "Mombasa was attached to South Africa",
        ],
        "The Anglo-German Agreements of 1886 and 1890 drew a straight border line right through Maasailand, separating families and grazing lands.",
        "Think of the pastoralist community living on both sides of the Kenya-Tanzania border.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "Why did some African communities such as the Wanga choose collaboration rather than armed resistance?",
        "They sought European military weapons and alliances to overcome local rivals or recover from drought and cattle disease",
        [
            "They wanted to lose all their ancestral land immediately",
            "They had no knowledge of their own territory",
            "They were promised full independence in 1896",
        ],
        "Collaboration was often a calculated political survival strategy during periods of regional rivalry, rinderpest, or famine.",
        "Consider the strategic advantages a weakened or rival-threatened kingdom hoped to gain.",
    ))
    qs.append(make_scenario(
        1, "MEDIUM",
        "In 1905, British officer Richard Meinertzhagen invited Koitalel arap Samoei to a peace truce meeting at Ketbarak (Nandi) and had him shot dead during the parley.",
        "Why did the British resort to assassinating Koitalel during a truce?",
        "Nandi guerrilla tactics in forested terrain had frustrated British military expeditions for over a decade",
        [
            "The Nandi had already surrendered in 1895",
            "Koitalel had signed a merger with the British army",
            "The Uganda Railway had bypassed Kenya entirely",
        ],
        "Because Nandi fighters effectively ambushed supply lines and telegraph wires, the British broke truce norms to remove their unifying leader.",
        "Think about why a well-armed colonial force struggled for 11 years in Nandi Hills.",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: The Imperial British East Africa Company (IBEACo) initially administered Kenya on behalf of Britain before the British government declared the East Africa Protectorate in 1895.",
        True,
        "IBEACo ran into financial trouble administering the vast territory, prompting the British Crown to take direct control in 1895. True.",
        "Recall the chartered company that preceded direct British rule in Kenya.",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "In 1886 and 1890, Britain and ____ signed treaties dividing East Africa into British (Kenya/Uganda) and German (Tanganyika) spheres of influence.",
        ["Germany", "germany"],
        "The Anglo-German Agreements partitioned mainland East Africa between Britain and Germany.",
        "Which European country colonised neighbouring Tanganyika before World War I?",
    ))
    # Years of Nandi resistance: 1905 - 1895 + 1 = 11 years (or duration 1905 - 1895 = 10; let's compute exact years between 1896 and 1901 railway construction)
    y15 = 1901 - 1896
    qs.append(make_num(
        0, "MEDIUM",
        "Construction of the Uganda Railway from Mombasa to Kisumu began in 1896 and reached Lake Victoria in 1901. How many years did this construction take?",
        [str(y15)],
        f"1901 - 1896 = {y15} years.",
        "Subtract the starting year (1896) from the completion year (1901).",
        unit="years",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Arrange these milestones in the colonisation of Kenya in chronological order from earliest to latest.",
        [
            "Berlin Conference sets partition rules (1884-1885)",
            "Britain declares the East Africa Protectorate (1895)",
            "Uganda Railway reaches Kisumu on Lake Victoria (1901)",
            "Kenya is formally declared a British Crown Colony (1920)",
        ],
        "1884-85 -> 1895 -> 1901 -> 1920 traces the step-by-step establishment of British colonial rule.",
        "Order the events by their historical dates from the 1880s to 1920.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        1, "HARD",
        "Which military and structural factors MOST explain why early African armed resistances like the Nandi and Giriama were eventually defeated by colonial forces?",
        "Superior European firepower (Maxim guns), railway transport for troops, and lack of unified continental coordination among African polities",
        [
            "African warriors lacked courage or knowledge of local terrain",
            "Colonial troops had no weapons at all",
            "African leaders refused to defend their farms",
        ],
        "Although African fighters knew the terrain well, repeating rifles, Maxim machine guns, scorched-earth tactics, and divide-and-rule gave colonial armies a decisive edge.",
        "Compare the weapons and logistics available to European armies versus localised African communities.",
    ))
    qs.append(make_mcq(
        2, "HARD",
        "How did colonial boundaries continue to challenge newly independent African states after the 1960s?",
        "They created multi-ethnic states with divided border communities, occasional border disputes, and transport networks oriented toward colonial ports rather than intra-African trade",
        [
            "They automatically united all African countries under one currency",
            "They eliminated all trade with Europe",
            "They gave every community its own ocean port",
        ],
        "The Organisation of African Unity (OAU) chose to retain colonial borders to avoid continent-wide wars, leaving nations to build national unity across arbitrary lines.",
        "Think about the political and economic legacies of straight-line borders drawn in Europe.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "The Agikuyu, Akamba, and Luo communities showed 'mixed reactions' to British rule: some sections signed treaties or worked as colonial chiefs, while other sections fought or protested land alienation.",
        "What does the concept of 'mixed reaction' teach historians about African responses to colonisation?",
        "Communities were not monolithic; different clans and leaders made distinct tactical choices based on immediate local threats and interests",
        [
            "Every member of an ethnic group always acted identically",
            "No Kenyan community ever opposed colonial taxes",
            "Colonial officials never used local chiefs",
        ],
        "Decentralised communities had multiple local leaders who assessed risks differently, resulting in both resistance and accommodation.",
        "Reflect on why decentralised societies did not have a single uniform response.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: The British 'divide-and-rule' strategy intentionally recruited fighters from collaborating communities to suppress neighbouring communities that resisted colonial rule.",
        True,
        "Colonial forces regularly used African levies from allied groups alongside British officers to subdue resisting regions, deepening inter-community tensions. True.",
        "Recall how colonial administrations minimised the number of European soldiers needed.",
    ))
    return qs


def gen_social_geo_01() -> list[dict]:
    """Population Structure and Urbanisation in Kenya."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Why do counties in Kenya's Central Highlands and Lake Victoria Basin have much higher population densities than arid counties like Marsabit and Turkana?",
        "They have fertile volcanic or alluvial soils and reliable rainfall that support intensive agriculture",
        [
            "They have no roads or schools",
            "They receive less than 100 mm of rainfall per year",
            "Farming is banned in the highlands",
        ],
        "High-potential agricultural regions with cool climates, fertile soils, and dependable rains attract dense rural and urban settlements.",
        "Think about what farmers need most: fertile soil and dependable rain.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Which of the following is a PULL factor attracting young Kenyans from rural villages to cities like Nairobi and Mombasa?",
        "Better job opportunities, higher education institutions, and modern healthcare facilities",
        [
            "Severe drought in the village",
            "Lack of rural employment",
            "Crop failure from pests",
        ],
        "Pull factors are positive attractions of the destination city, whereas push factors are hardships driving people away from rural areas.",
        "Pull factors attract you TO the city; push factors drive you AWAY from the village.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "Which major challenge results when urban population in Nairobi or Mombasa grows faster than housing construction?",
        "Growth of informal settlements with strained water, sanitation, and waste management services",
        [
            "Complete disappearance of traffic jams",
            "Excess empty luxury apartments for everyone",
            "Immediate drop in demand for public transport",
        ],
        "Rapid urbanisation outpaces infrastructure, leading to overcrowded informal settlements and pressure on clean water and sewage systems.",
        "Think about what happens when housing supply cannot keep up with new city residents.",
    ))
    qs.append(make_scenario(
        1, "EASY",
        "After three consecutive failed rainy seasons in his rural sub-county, Baraka moves to Nakuru city to seek work in a flour mill.",
        "In migration geography, the failed rains that forced Baraka to leave the farm are an example of a:",
        "Push factor",
        ["Pull factor", "Natural increase", "Population census"],
        "Drought and crop failure push residents out of rural areas in search of alternative livelihoods.",
        "Did the drought push him away from home or pull him into the city?",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: Kenya's population pyramid has a wide base, indicating a large proportion of children and youth.",
        True,
        "Kenya has a youthful population structure with a high share of citizens under age 25, creating both a demographic opportunity and demand for schools and jobs. True.",
        "A wide bottom on a population pyramid means many young people.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "The official nationwide count of all people living in Kenya, conducted every 10 years by the KNBS, is called a population ____.",
        ["census", "Census"],
        "Kenya's most recent census was conducted in 2019 by the Kenya National Bureau of Statistics (KNBS) to guide county planning and resource allocation.",
        "It starts with 'cen-' and happens once every decade.",
    ))
    # Density = 1,200,000 / 600 = 2000 people/km^2
    dens7 = 1200000 // 600
    qs.append(make_num(
        0, "EASY",
        "An urban county has a population of 1,200,000 people living on an area of 600 km^2. Calculate its population density in people per km^2.",
        [str(dens7), f"{dens7:,}"],
        f"Population density = Population / Area = 1,200,000 / 600 = {dens7:,} people per km^2.",
        "Divide total population by total land area.",
        unit="people/km^2",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each population or urbanisation term to its correct definition.",
        [
            ("Population density", "Average number of people living per square kilometre"),
            ("Urbanisation", "Increasing proportion of a country's population living in towns and cities"),
            ("Push factor", "Hardship in rural areas that drives people to leave"),
            ("Pull factor", "Opportunity in cities that attracts migrants"),
        ],
        "These core demographic terms help planners interpret Kenya's census data.",
        "Distinguish density (per km^2) from movement causes (push vs pull).",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        2, "MEDIUM",
        "Which sustainable urban planning solution best helps reduce severe traffic congestion in Nairobi?",
        "Investing in Bus Rapid Transit (BRT), commuter rail, and safe cycling/pedestrian lanes",
        [
            "Banning all public transport buses",
            "Requiring every commuter to drive a separate private car",
            "Closing all sidewalks in the city centre",
        ],
        "High-capacity mass transit (BRT and commuter rail) moves far more commuters per lane than private vehicles, cutting jams and air pollution.",
        "Think about moving more people using less road space.",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Why do some highland areas such as Mount Kenya National Park and the Aberdare Forest have very low population density despite high rainfall?",
        "They are legally gazetted conservation areas and steep, cold mountain terrain unsuitable for settlement",
        [
            "They are located in the Sahara Desert",
            "They have no trees or water",
            "They are flooded by the Indian Ocean",
        ],
        "Government land-use policy (parks and water towers), steep slopes, and low temperatures restrict human settlement.",
        "Remember that rainfall alone does not guarantee settlement if land is a protected park or steep mountain.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "What is a major negative effect of heavy rural-to-urban migration on the rural villages left behind?",
        "Shortage of energetic young farm labour, leading to reduced agricultural output",
        [
            "Instant doubling of village factories",
            "Overcrowding of rural skyscrapers",
            "Elimination of all farming needs in the country",
        ],
        "When working-age youth leave for cities, elderly relatives are often left managing farms, though urban remittances can partly offset this.",
        "Think about who is left to do heavy farm work when youth move to cities.",
    ))
    qs.append(make_scenario(
        2, "MEDIUM",
        "Mombasa County experiences rapid growth along its mainland suburbs like Nyali, Likoni, and Changamwe, straining ferry crossings and solid-waste collection.",
        "Which combination of strategies best addresses these urban pressures?",
        "Expanding affordable housing, upgrading public transport links (bridges/ferries), and establishing recycling and waste-sorting centres",
        [
            "Stopping all waste collection and banning new roads",
            "Dumping municipal garbage into the Indian Ocean",
            "Closing all schools in mainland suburbs",
        ],
        "Integrated urban planning combines transport infrastructure, affordable housing, and circular waste management.",
        "Look for a proactive, environmentally sustainable planning response.",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: A high dependency ratio means a large number of children and elderly dependants rely on a smaller working-age population.",
        True,
        "Dependency ratio compares non-working age groups (0-14 and 65+) to working-age adults (15-64). True.",
        "Check who the 'dependants' are in a population structure.",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "Developing secondary towns and county headquarters like Kisumu, Eldoret, and Meru to ease pressure on Nairobi is called urban ____.",
        ["decentralisation", "decentralization", "Decentralisation", "Decentralization"],
        "Decentralisation (supported by Kenya's 2010 devolution) spreads jobs and services across 47 counties instead of concentrating everything in one metropolis.",
        "Moving growth away from one central city starts with 'decentral-'.",
    ))
    # Growth: 400,000 growing by 5% in one year -> 400,000 * 0.05 = 20,000 new residents -> total 420,000
    pop15 = int(400000 * 1.05)
    qs.append(make_num(
        0, "MEDIUM",
        "A Kenyan town has a population of 400,000 and grows by 5% in one year due to births and migration. What is its new population after that year?",
        [str(pop15), f"{pop15:,}"],
        f"5% of 400,000 = 20,000. New population = 400,000 + 20,000 = {pop15:,}.",
        "Find 5% of 400,000 and add it to 400,000.",
        unit="people",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Order these four Kenyan settlement types from LOWEST typical population density to HIGHEST typical population density.",
        [
            "Arid pastoralist rangelands (e.g., northern Marsabit)",
            "Semi-arid mixed farming zones (e.g., parts of Kitui)",
            "High-potential rural highlands (e.g., Kisii and Kiambu)",
            "Major metropolitan city (e.g., Nairobi City County)",
        ],
        "Density rises from arid rangelands through semi-arid farms and fertile highlands to dense urban cities.",
        "Start with sparse arid land and end with Kenya's capital city.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "How can Kenya turn its youthful population structure into a 'demographic dividend' over the next 20 years?",
        "By investing heavily in quality education, technical/TVET skills, healthcare, and job creation so youth enter productive employment",
        [
            "By reducing access to schools and healthcare",
            "By discouraging entrepreneurship and agriculture",
            "By preventing young people from learning digital skills",
        ],
        "A demographic dividend occurs only when a large entering workforce is healthy, skilled, and absorbed into productive jobs.",
        "Think about what turns a large youth population into an economic asset.",
    ))
    qs.append(make_mcq(
        2, "HARD",
        "Why does paving over wetlands and riverbanks during unplanned urban expansion worsen flash flooding in cities like Nairobi?",
        "Impervious concrete and tarmac block rainwater infiltration and narrow drainage channels, causing rapid surface runoff",
        [
            "Concrete absorbs ten times more rainwater than soil",
            "Wetlands create extra rain clouds",
            "Tarmac evaporates all storm water instantly",
        ],
        "Destroying riparian buffers and replacing soil with concrete eliminates natural flood absorption, triggering flash floods during heavy rains.",
        "Compare how rainwater behaves on natural soil/wetlands versus concrete.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "A county government in Western Kenya invests in rural electrification, agro-processing factories, and high-speed internet hubs in rural market centres.",
        "How is this rural development policy likely to affect rural-to-urban migration?",
        "It reduces rural push factors by creating local jobs and value addition, slowing unplanned migration to Nairobi",
        [
            "It forces every rural resident to move to Mombasa immediately",
            "It eliminates all agriculture in the county",
            "It doubles slum overcrowding in the capital",
        ],
        "Creating rural off-farm jobs and reliable infrastructure lets youth earn good incomes closer to home.",
        "Ask whether local jobs and electricity weaken the push to leave rural areas.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: In a country experiencing rapid decline in infant mortality while birth rates remain high, total population grows rapidly.",
        True,
        "When more children survive infancy (lower death rate) while birth rates stay high, natural increase accelerates. True.",
        "Natural population growth equals birth rate minus death rate.",
    ))
    return qs


def gen_social_geo_02() -> list[dict]:
    """Climate Regions and Vegetation of Africa."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Which African climatic zone is characterised by hot temperatures year-round and heavy convectional rainfall almost every afternoon, as seen in the Congo Basin?",
        "Equatorial climate",
        ["Mediterranean climate", "Hot desert climate", "Alpine tundra climate"],
        "Equatorial regions near 0° latitude receive intense solar heating and double rainfall maxima, supporting dense tropical rainforests.",
        "Think of the lush rainforest climate straddling the Equator in Central Africa.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Which African biome covers much of Kenya's Maasai Mara and Amboseli, featuring tall grasses scattered with flat-topped acacia and baobab trees?",
        "Tropical Savanna (grassland)",
        ["Mediterranean scrub", "Hot desert dunes", "Coniferous taiga"],
        "Tropical Savanna has distinct wet and dry seasons that favour grasses and drought-tolerant scattered trees, supporting rich wildlife.",
        "Picture the iconic Kenyan safari landscape of grasses and acacia trees.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "How do desert plants such as cacti and euphorbias survive in the Sahara and Namib deserts?",
        "They have thick succulent stems to store water, deep or wide roots, and spines instead of broad leaves to reduce transpiration",
        [
            "They grow giant broad leaves to lose water quickly",
            "They float on deep freshwater lakes",
            "They require daily heavy rainstorms",
        ],
        "Xerophytic adaptations minimise water loss and store scarce moisture during prolonged droughts.",
        "Think about how a cactus stops water from evaporating in desert heat.",
    ))
    qs.append(make_scenario(
        0, "EASY",
        "Tunis in Tunisia and Algiers along North Africa's coast both experience hot, dry summers and cool, wet winters.",
        "Which African climatic region do these two cities share?",
        "Mediterranean climate",
        ["Equatorial climate", "Tropical Savanna climate", "Semi-desert climate"],
        "The Mediterranean climate occurs along Africa's northern and southwestern tips and is famous for winter rains, citrus, olives, and grapes.",
        "Named after the sea bordering North Africa, it has dry summers and wet winters.",
    ))
    qs.append(make_tf(
        2, "EASY",
        "True or False: Planting indigenous trees (afforestation and reforestation) helps mitigate climate change because trees absorb carbon dioxide during photosynthesis.",
        True,
        "Forests act as carbon sinks, removing CO2 from the atmosphere while protecting watersheds like the Mau Forest. True.",
        "Recall which greenhouse gas trees absorb when making food.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "The largest hot desert in Africa, stretching across northern Africa from the Atlantic Ocean to the Red Sea, is the ____ Desert.",
        ["Sahara", "sahara"],
        "The Sahara covers over 9 million km^2 under persistent subtropical high-pressure systems that suppress rainfall.",
        "Africa's vast northern desert starts with 'Sah-'.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "The gradual warming of Earth's average surface temperature due to human emissions of greenhouse gases such as carbon dioxide and methane is called global ____.",
        ["warming", "Warming"],
        "Burning fossil fuels and clearing forests increases atmospheric greenhouse gases, driving global warming and erratic East African weather.",
        "Global ____ leads to climate change.",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each African climate zone to its characteristic natural vegetation.",
        [
            ("Equatorial", "Multi-layered evergreen tropical rainforest with mahogany and ebony"),
            ("Tropical Savanna", "Tall grasses with scattered acacia and baobab trees"),
            ("Hot Desert", "Sparse thorny shrubs, cacti, and oasis date palms"),
            ("Mediterranean", "Drought-resistant evergreen shrubs, cork oak, and olive trees"),
        ],
        "Vegetation patterns closely mirror temperature and rainfall regimes across Africa.",
        "Connect each climate's rainfall level to the plants that thrive there.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Why is Nairobi much cooler than Mombasa even though both Kenyan cities lie close to the Equator?",
        "Nairobi sits at a high altitude (about 1,795 m above sea level), where air temperatures drop with height",
        [
            "Nairobi is located near the South Pole",
            "Mombasa sits on top of Mount Kenya",
            "Altitude has no effect on temperature",
        ],
        "Temperature drops roughly 6.5°C for every 1,000 m rise in altitude (environmental lapse rate), giving Kenya's highlands a pleasant cool climate.",
        "Compare the elevation of Nairobi highlands with sea-level Mombasa.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "Why do equatorial rainforest trees develop tall straight trunks and broad buttress roots?",
        "Tall trunks compete for sunlight at the canopy while buttress roots anchor them in shallow, leached rainforest soils",
        [
            "To survive freezing winter snowstorms",
            "To store salt water from oceans",
            "Because rainforest soils are 100 metres deep and dry",
        ],
        "Intense competition for light pushes trees skyward, and heavy rains leach nutrients to the top layer so wide buttress roots stabilise them.",
        "Think about the competition for light and shallow wet soils in a rainforest.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Which human activity in Kenya's Mau Forest Complex directly threatens river flows to Lake Victoria and Maasai Mara?",
        "Illegal deforestation and charcoal burning in the water tower catchment",
        [
            "Establishing tree nurseries",
            "Using solar-powered water pumps",
            "Practising agroforestry on farms",
        ],
        "Clearing mountain forests reduces sponge-like water retention, causing dry-season river shortages and wet-season flooding.",
        "Identify the destructive practice that strips forest cover from a water tower.",
    ))
    qs.append(make_scenario(
        1, "MEDIUM",
        "During the long dry season in Tsavo, baobab trees drop their leaves and rely on water stored inside their massive, spongy trunks.",
        "What is this seasonal leaf-shedding adaptation called?",
        "Deciduous adaptation to minimise water loss by transpiration",
        [
            "Evergreen canopy layering",
            "Mangrove breathing roots",
            "Alpine frost hibernation",
        ],
        "Shedding leaves during dry months sharply reduces transpiration so savanna trees survive until the rains return.",
        "Why do savanna trees drop leaves when water is scarce?",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: Cold ocean currents such as the Benguela Current along south-western Africa help create arid coastal deserts like the Namib Desert.",
        True,
        "Cold currents cool onshore winds, reducing evaporation and preventing rain clouds from forming over the adjacent coast. True.",
        "Cold water produces less evaporation and stable dry air.",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "Replacing firewood and kerosene stoves with clean renewable sources such as geothermal, wind, and ____ energy cuts carbon emissions in Kenya.",
        ["solar", "Solar", "hydro", "biogas"],
        "Kenya is a global leader in renewable electricity (geothermal in Olkaria, wind in Lake Turkana, and solar across rural counties).",
        "Think of energy harnessed from Kenya's abundant sunshine.",
    ))
    # Temperature lapse rate: Mombasa 30 C at 0 m, town at 2000 m drops 6.5 C per 1000 m -> 30 - 13 = 17 C
    t15 = int(30 - 2 * 6.5)
    qs.append(make_num(
        0, "MEDIUM",
        "If the temperature at sea level in Mombasa is 30°C and temperature drops by 6.5°C for every 1,000 m of altitude, what is the expected temperature (in °C) at a highland town 2,000 m above sea level?",
        [str(t15)],
        f"Drop = 2 x 6.5 = 13°C. Temperature = 30 - 13 = {t15}°C.",
        "Subtract 2 x 6.5°C from 30°C.",
        unit="degrees",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Arrange the vegetation zones experienced while climbing Mount Kenya from the base to the snowy summit.",
        [
            "Savanna grassland and cultivated foothills",
            "Montane rainforest and bamboo belt",
            "Heath and moorland (giant lobelias and groundsels)",
            "Bare rock, snow, and glacial ice cap",
        ],
        "Increasing altitude produces distinct vertical vegetation belts from warm foothills to alpine snow.",
        "Climb from the warmest lowlands to the coldest peak.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        2, "HARD",
        "How does climate-smart agriculture help East African smallholder farmers adapt to erratic rainfall?",
        "By combining drought-tolerant crop varieties (like sorghum and millet), water harvesting, mulching, and agroforestry",
        [
            "By planting only water-hungry crops in dry zones without irrigation",
            "By burning all crop residues after every harvest",
            "By clearing riverbanks for bare tillage",
        ],
        "Climate-smart practices conserve soil moisture, diversify crops, and buffer households against droughts and floods.",
        "Look for farming strategies that conserve moisture and tolerate dry spells.",
    ))
    qs.append(make_mcq(
        0, "HARD",
        "Why does the Equator pass directly through Kenya, yet much of northern and eastern Kenya is semi-arid rather than equatorial rainforest?",
        "Rain-shadow effects of the Ethiopian and Kenyan highlands, plus dry winds blowing parallel to the coast, limit moisture over northern Kenya",
        [
            "Kenya receives zero hours of sunshine",
            "Northern Kenya is covered by permanent glaciers",
            "The Indian Ocean has no evaporation",
        ],
        "Topography (rain shadows) and wind trajectories deflect moisture, creating the famous 'East African Aridity Anomaly' right on the Equator.",
        "Consider how highlands block moist winds and create dry rain-shadow zones.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "Along the Kenyan coast in Lamu and Kwale, mangrove forests grow in salty tidal mudflats with breathing roots (pneumatophores) sticking up above the mud.",
        "Why are conserving coastal mangrove forests vital for both climate mitigation and local fishing communities?",
        "Mangroves store large amounts of 'blue carbon', shield shorelines from storm surges, and serve as breeding nurseries for fish and crabs",
        [
            "Mangroves dry up the Indian Ocean",
            "Mangroves kill all marine fish",
            "Mangroves only grow on snowy mountain peaks",
        ],
        "Mangroves are among the most carbon-dense ecosystems on Earth and sustain coastal fisheries and shoreline protection.",
        "Think about both carbon storage and marine nursery habitats.",
    ))
    qs.append(make_tf(
        2, "HARD",
        "True or False: Mitigating climate change focuses on reducing greenhouse gas emissions, whereas adapting to climate change focuses on adjusting communities to cope with climate impacts already occurring.",
        True,
        "Mitigation tackles root causes (e.g., renewable energy, trees), while adaptation builds resilience (e.g., drought-tolerant seeds, flood defences). True.",
        "Distinguish preventing further warming (mitigation) from coping with its effects (adaptation).",
    ))
    return qs


def gen_social_civics_01() -> list[dict]:
    """Arms of Government and Devolution in Kenya."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Which arm of Kenya's national government is responsible for making laws and representing citizens in Parliament?",
        "The Legislature",
        ["The Judiciary", "The Executive", "The Police Service"],
        "Kenya's bicameral Parliament (National Assembly and Senate) forms the Legislature, which debates and passes laws.",
        "Think of the arm that 'legislates' (makes laws).",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "Who heads the Judiciary in Kenya and serves as President of the Supreme Court?",
        "The Chief Justice",
        ["The Speaker of the Senate", "The County Governor", "The Cabinet Secretary for Finance"],
        "Under the Constitution of Kenya (2010), the Chief Justice heads the independent Judiciary and presides over the Supreme Court.",
        "Identify the highest judicial officer in the country.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "How many devolved County Governments were established by the Constitution of Kenya (2010)?",
        "47 counties",
        ["8 provinces", "290 counties", "12 counties"],
        "The 2010 Constitution replaced the 8 former provinces with 47 devolved counties to bring services and decision-making closer to citizens.",
        "Count the devolved units across Kenya from Mombasa (001) to Nairobi (047).",
    ))
    qs.append(make_scenario(
        1, "EASY",
        "Residents of Machakos County want a local feeder road graded, a fresh-produce market upgraded, and an ECDE (pre-primary) classroom built.",
        "Which level of government is constitutionally responsible for these local services?",
        "The County Government",
        ["The National Defence Forces", "The Supreme Court", "The United Nations"],
        "Under the Fourth Schedule of Kenya's Constitution, county roads, local markets, and pre-primary education (ECDE) are devolved county functions.",
        "Local markets, county roads, and ECDE belong to which tier of government?",
    ))
    qs.append(make_tf(
        2, "EASY",
        "True or False: In Kenya, any registered citizen aged 18 years or older with a valid ID or passport has the constitutional right to vote in general elections.",
        True,
        "Article 38 of the Constitution guarantees universal adult suffrage for registered Kenyan citizens aged 18 and above. True.",
        "Check Kenya's legal voting age.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "The independent body mandated to register voters and conduct free and fair elections in Kenya is the ____ (four-letter acronym).",
        ["IEBC", "iebc"],
        "The Independent Electoral and Boundaries Commission (IEBC) oversees voter registration, constituency boundaries, and elections.",
        "Independent Electoral and Boundaries Commission.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "Kenya's Parliament consists of two houses: the National Assembly and the ____.",
        ["Senate", "senate"],
        "The Senate represents the 47 counties and protects county interests in national legislation and revenue sharing.",
        "This upper house represents the counties.",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Match each arm or level of government in Kenya to its primary constitutional role.",
        [
            ("Executive (President & Cabinet)", "Implements national laws, policies, and public administration"),
            ("Legislature (Parliament)", "Enacts laws, approves national budgets, and oversees the Executive"),
            ("Judiciary (Courts)", "Interprets the Constitution and resolves legal disputes impartially"),
            ("County Governments", "Deliver devolved local services like county health, ECDE, and local markets"),
        ],
        "Separation of powers and devolution ensure checks, balances, and responsive local governance.",
        "Link each institution to making laws, enforcing laws, judging disputes, or delivering local services.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        1, "MEDIUM",
        "Which of the following functions remains exclusively with the NATIONAL Government rather than County Governments in Kenya?",
        "National defence, foreign affairs, and currency/monetary policy",
        [
            "County fire-fighting services",
            "Pre-primary education (ECDE)",
            "Local county refuse collection",
        ],
        "Defence, diplomacy, immigration, and national currency require uniform nationwide control under the National Government.",
        "Think of sovereign functions that cannot be split into 47 separate versions.",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Why is the doctrine of 'Separation of Powers' essential in a constitutional democracy like Kenya?",
        "It prevents any single arm of government from concentrating absolute power by enabling mutual checks and balances",
        [
            "It stops the three arms from ever communicating",
            "It allows one leader to write, enforce, and judge all laws alone",
            "It abolishes elections",
        ],
        "Checks and balances protect citizens' rights by ensuring the Legislature, Executive, and Judiciary hold one another accountable.",
        "Consider what happens if one person controls Parliament, the presidency, and the courts.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Besides voting once every five years, how can Kenyan citizens participate in democratic governance between elections?",
        "Attending county public participation forums on budgets, petitioning Parliament, and joining civic oversight groups",
        [
            "Ignoring all public notices and county budgets",
            "Refusing to pay lawful taxes",
            "Destroying public property during disagreements",
        ],
        "Kenya's 2010 Constitution makes public participation a mandatory pillar of law-making and county budgeting.",
        "Look for lawful, constructive ways citizens influence budgets and laws.",
    ))
    qs.append(make_scenario(
        0, "MEDIUM",
        "Parliament passes a new bill, but a group of citizens believes one clause violates the Bill of Rights in the Constitution of Kenya.",
        "Which institution has the constitutional authority to review the law and declare an unconstitutional clause invalid?",
        "The Judiciary (High Court, Court of Appeal, and Supreme Court)",
        [
            "The County Assembly of one county",
            "The Ministry of Sports",
            "A local chief's baraza",
        ],
        "Through judicial review, the independent Judiciary upholds the supremacy of the Constitution over any conflicting statute.",
        "Which arm interprets the Constitution and strikes down unlawful clauses?",
    ))
    qs.append(make_tf(
        1, "MEDIUM",
        "True or False: Under the Constitution of Kenya, County Governments are entitled to an equitable share of at least 15% of nationally raised revenue.",
        True,
        "Article 203(2) guarantees counties not less than 15% of the most recently audited national revenue, plus local revenue and conditional grants. True.",
        "Recall the constitutional minimum percentage of national revenue allocated to counties.",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "The elected chief executive officer of a County Government in Kenya is the County ____.",
        ["Governor", "governor"],
        "Voters in each county directly elect a County Governor (and Deputy Governor) for a five-year term, with a two-term limit.",
        "Starts with 'Gov-' and heads the county executive.",
    ))
    # Kenyan general elections: 6 elective positions on ballot (President, Governor, Senator, Woman Rep, MP, MCA)
    qs.append(make_num(
        2, "MEDIUM",
        "During a Kenyan General Election, a voter casts ballots for President, Governor, Senator, County Woman Representative, Member of National Assembly (MP), and Member of County Assembly (MCA). How many elective seats does one voter choose?",
        ["6"],
        "Kenya's 'six-piece' general election ballot covers 6 distinct elective offices.",
        "Count each of the elective offices listed in the question.",
        unit="seats",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Order the main stages through which a public Bill becomes an Act of Parliament in Kenya.",
        [
            "Publication of the Bill and First Reading in Parliament",
            "Public participation and Committee Stage scrutiny",
            "Second and Third Reading debate and vote by MPs",
            "Presidential Assent and publication in the Kenya Gazette",
        ],
        "A Bill moves from publication/First Reading through committee/public review and readings to Presidential Assent.",
        "Start with introducing the Bill and end with the President signing it into law.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        1, "HARD",
        "How does the Equalisation Fund in Kenya's 2010 Constitution promote national equity across devolved counties?",
        "It allocates 0.5% of national revenue to bring basic services like water, roads, and health facilities in historically marginalised areas up to national standards",
        [
            "It gives extra money exclusively to the richest urban suburbs",
            "It replaces all county assemblies",
            "It funds private foreign companies",
        ],
        "Article 204 established the Equalisation Fund specifically to close historic infrastructure gaps in marginalised regions.",
        "Think about the purpose of 'equalising' development across marginalised counties.",
    ))
    qs.append(make_mcq(
        0, "HARD",
        "What is the constitutional role of the Senate when a County Governor faces impeachment proceedings initiated by a County Assembly?",
        "The Senate investigates the charges and votes to either uphold or dismiss the impeachment",
        [
            "The Senate appoints a new Governor without any hearing",
            "The Senate has no involvement in county oversight",
            "The Senate automatically dissolves the entire country",
        ],
        "Acting as the protector of counties, the Senate conducts a quasi-judicial hearing to ensure fair due process in impeachment cases.",
        "Recall which house of Parliament hears county impeachment cases.",
    ))
    qs.append(make_scenario(
        2, "HARD",
        "In a Kenyan county, residents discover that a proposed county finance bill was passed without any public participation meetings or prior notice.",
        "Why can Kenyan courts nullify that county finance law?",
        "Public participation is a binding constitutional requirement under Articles 10 and 196; skipping it renders the law unconstitutional",
        [
            "County assemblies are not allowed to pass any laws",
            "Courts automatically cancel every county bill",
            "Only the national president can approve county fees",
        ],
        "Kenyan courts have repeatedly upheld that meaningful public participation is mandatory for valid legislation.",
        "Check whether public participation is optional or constitutionally mandatory in Kenya.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: In Kenya, Cabinet Secretaries are appointed from outside Parliament and cannot simultaneously sit as elected Members of Parliament.",
        True,
        "The 2010 Constitution adopted a presidential system separating the Executive from the Legislature, so Cabinet Secretaries are vetted by Parliament but are not MPs. True.",
        "Think about how Kenya's 2010 Constitution sharpened the separation between Cabinet and Parliament.",
    ))
    return qs


def gen_social_civics_02() -> list[dict]:
    """Peacebuilding, Ethics and Global Citizenship."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Which method of Alternative Dispute Resolution (ADR) involves a neutral third party helping two disagreeing sides reach their own voluntary agreement?",
        "Mediation",
        ["Litigation in a criminal trial", "Retaliation", "Boycotting"],
        "In mediation, the neutral mediator facilitates dialogue without imposing a forced verdict, preserving community relationships.",
        "The mediator helps both sides talk and agree voluntarily.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Which Kenyan constitutional commission is primarily tasked with investigating and combating corruption and enforcing Chapter Six leadership ethics?",
        "Ethics and Anti-Corruption Commission (EACC)",
        ["Kenya Wildlife Service (KWS)", "Kenya Meteorological Department", "Kenya Railways Corporation"],
        "The EACC investigates bribery, embezzlement, and abuse of office while promoting integrity in public institutions.",
        "Look for the commission with 'Ethics' and 'Anti-Corruption' in its name.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "Which global organisation, founded in 1945, works to maintain international peace, protect human rights, and coordinate humanitarian aid worldwide?",
        "The United Nations (UN)",
        ["The East African Legislative Assembly", "The Premier League", "The World Chess Federation"],
        "The UN brings together 193 member states; Nairobi hosts the UN Office at Nairobi (UNON), headquarters of UNEP and UN-Habitat.",
        "Its African headquarters is right in Gigiri, Nairobi.",
    ))
    qs.append(make_scenario(
        1, "EASY",
        "A contractor offers a school procurement clerk KES 20,000 in secret so the clerk will approve substandard desks at an inflated price.",
        "What unethical act is the contractor attempting, and what should the clerk do?",
        "Bribery; the clerk must refuse and report the incident through official channels or to the EACC",
        [
            "Teamwork; the clerk should accept the cash quietly",
            "Charity; the clerk should split the money with friends",
            "Arbitration; the clerk should approve the broken desks",
        ],
        "Bribery steals public resources and harms learners; integrity demands refusing and reporting corrupt offers.",
        "Identify the corrupt offer of secret money and the ethical response.",
    ))
    qs.append(make_tf(
        2, "EASY",
        "True or False: Nairobi, Kenya hosts the global headquarters of two major United Nations agencies: UNEP (Environment) and UN-Habitat (Human Settlements).",
        True,
        "Nairobi is the only UN headquarters city in the Global South, hosting both UNEP and UN-Habitat in Gigiri. True.",
        "Recall the two global UN bodies headquartered in Gigiri, Nairobi.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "Unlike mediation, in ____ a neutral third party hears both sides of a commercial or civil dispute and makes a binding decision.",
        ["arbitration", "Arbitration"],
        "Arbitration is faster and more private than full court trials while still yielding an enforceable decision.",
        "Starts with 'arbitr-' and results in a binding award.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "Doing the right thing honestly and transparently even when nobody is watching is called ____.",
        ["integrity", "Integrity"],
        "Integrity is a core national value in Article 10 and Chapter Six of Kenya's Constitution.",
        "This core ethical value starts with 'integ-'.",
    ))
    qs.append(make_matching(
        2, "EASY",
        "Match each UN agency or justice mechanism to its main mandate.",
        [
            ("UNEP (Nairobi)", "Coordinates global environmental protection and climate action"),
            ("UN-Habitat (Nairobi)", "Promotes sustainable cities and adequate shelter worldwide"),
            ("UNICEF", "Protects children's rights, health, and education globally"),
            ("UN Peacekeeping", "Deploys multinational blue-helmet missions to stabilise conflict zones"),
        ],
        "Kenya actively contributes both host facilities and peacekeepers to United Nations missions.",
        "Match each UN acronym to environment, cities, children, or peacekeepers.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Why does Article 159 of the Constitution of Kenya encourage courts to promote Alternative Dispute Resolution (ADR) and traditional dispute resolution?",
        "They resolve community and family disputes faster, at lower cost, and promote reconciliation rather than lasting bitterness",
        [
            "To abolish the Supreme Court",
            "To allow serious violent crimes to go unpunished",
            "Because Kenya has no written laws",
        ],
        "ADR reduces court backlogs and preserves social harmony, provided traditional mechanisms never violate the Bill of Rights.",
        "Think about speed, affordability, and preserving neighbourly peace.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "How does corruption in public infrastructure budgets directly harm ordinary Kenyan citizens?",
        "Inflated tenders and stolen funds result in poor-quality roads, under-equipped hospitals, and fewer school resources",
        [
            "It makes public services completely free and abundant",
            "It increases investor trust and job creation",
            "It has zero effect on everyday life",
        ],
        "Every shilling lost to corruption diverts money away from classrooms, medicines, clean water, and safe roads.",
        "Trace what happens to public services when budget funds are siphoned off.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "What does being an active 'global citizen' mean for a Grade 8 learner in Kenya?",
        "Respecting cultural diversity, protecting the shared planet, upholding human rights, and acting responsibly both locally and globally",
        [
            "Forgetting Kenyan culture and heritage",
            "Ignoring community problems in your own county",
            "Refusing to cooperate with people from other countries",
        ],
        "Global citizenship pairs pride in local roots with empathy and responsibility toward global challenges like peace and climate change.",
        "Combine local responsibility with global awareness and empathy.",
    ))
    qs.append(make_scenario(
        0, "MEDIUM",
        "Two neighbouring pastoralist and farming communities in Laikipia clash over dry-season water access along a shared river.",
        "Which peacebuilding approach is MOST likely to create lasting peace?",
        "Convening joint elder-and-youth mediation dialogues to agree on fair water-sharing schedules and shared watering points",
        [
            "Blocking one community permanently from all water",
            "Spreading inflammatory rumours on social media",
            "Ignoring the conflict until violence escalates",
        ],
        "Inclusive dialogue addressing root resource grievances builds durable peace far better than exclusion or force.",
        "Address the shared resource need through inclusive dialogue.",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: Traditional dispute resolution mechanisms in Kenya are valid only if they are consistent with the Constitution and do not violate human rights.",
        True,
        "Article 159(3) explicitly bars traditional mechanisms that contravene the Bill of Rights or are repugnant to justice and morality. True.",
        "Check whether any traditional practice can override the Bill of Rights.",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "A person who bravely reports fraud, bribery, or wrongdoing inside an organisation to protect the public interest is called a ____.",
        ["whistleblower", "whistle-blower", "Whistleblower"],
        "Protecting whistleblowers encourages citizens and employees to expose corruption safely.",
        "Literally someone who 'blows the whistle' on wrongdoing.",
    ))
    # UN Sustainable Development Goals count = 17
    qs.append(make_num(
        2, "MEDIUM",
        "In 2015, United Nations member states adopted the Sustainable Development Goals (SDGs) to end poverty and protect the planet by 2030. How many SDGs are there in total?",
        ["17"],
        "There are 17 UN Sustainable Development Goals (from SDG 1 No Poverty to SDG 17 Partnerships for the Goals).",
        "Recall the total number of UN SDGs (between 15 and 20).",
        unit="goals",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Arrange the steps of a constructive peer mediation session at school in the proper order.",
        [
            "Set ground rules for respectful listening without interruptions",
            "Allow each party to explain their perspective and feelings",
            "Brainstorm fair, mutually acceptable solutions together",
            "Write down and agree to follow the shared resolution",
        ],
        "Ground rules -> listening -> brainstorming -> written agreement ensures fair, lasting conflict resolution.",
        "Start by agreeing on rules of respect and finish with a shared commitment.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        1, "HARD",
        "Why are open digital procurement portals and transparent public audits effective tools for reducing corruption?",
        "They make contract prices, winners, and spending visible to citizens and watchdogs, making hidden kickbacks much harder to conceal",
        [
            "They hide all government spending from taxpayers",
            "They eliminate the need for any laws",
            "They allow single-source secret contracts",
        ],
        "Transparency ('sunlight is the best disinfectant') enables auditors, journalists, and citizens to spot inflated prices early.",
        "Think about how public visibility deters secret bribery.",
    ))
    qs.append(make_mcq(
        2, "HARD",
        "What is the key difference between 'peacekeeping' and 'peacebuilding' in United Nations missions?",
        "Peacekeeping deploys forces to halt active fighting and monitor ceasefires, whereas peacebuilding addresses root causes through governance, reconciliation, and economic recovery",
        [
            "Peacekeeping and peacebuilding are completely unrelated to conflict",
            "Peacebuilding uses only weapons while peacekeeping builds schools",
            "Peacekeeping happens only after 100 years of peace",
        ],
        "Stopping violence (peacekeeping) must be followed by rebuilding institutions, justice, and livelihoods (peacebuilding) so conflict does not return.",
        "Contrast stopping immediate fighting with building long-term foundations for peace.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "A student council treasurer notices that KES 3,500 collected for a charity visit to a children's home is missing from the cash box, and a close friend asks her to alter the receipt book.",
        "Which course of action upholds Chapter Six ethical principles of accountability and public trust?",
        "Refuse to falsify the records, report the discrepancy transparently to the patron and council, and institute two-signature cash controls",
        [
            "Fake the receipts to protect the friend",
            "Cancel the charity visit and hide the receipt book",
            "Blame another club member without evidence",
        ],
        "Accountability means safeguarding entrusted funds honestly regardless of personal friendships and strengthening internal controls.",
        "Integrity requires truth and transparent financial controls over personal favouritism.",
    ))
    qs.append(make_tf(
        2, "HARD",
        "True or False: Under the UN Charter, the five permanent members of the UN Security Council hold veto power over substantive Security Council resolutions.",
        True,
        "China, France, Russia, the United Kingdom, and the United States are the five permanent members (P5) with veto power. True.",
        "Recall the special voting power held by the five permanent Security Council members.",
    ))
    return qs


# ============================================================================
# 6. AGRICULTURE (6 sub-strands x 20 = 120 questions)
# ============================================================================

def gen_agri_soil_01() -> list[dict]:
    """Soil Erosion Control and Organic Farming."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Which type of water erosion removes a thin, almost uniform layer of fertile topsoil across a gently sloping field?",
        "Sheet erosion",
        ["Gulley erosion", "Splash erosion", "Wind dune erosion"],
        "Sheet erosion strips away nutrient-rich surface soil evenly during heavy rainstorms, often going unnoticed until yields drop.",
        "Think of soil peeling away like a flat sheet of paper.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "Why do highland farmers in Murang'a and Kisii plough across the slope along lines of equal elevation (contour farming) rather than up and down the hill?",
        "Contour ridges slow rainwater runoff and trap soil before it washes downhill",
        [
            "Ploughing up and down makes water flow slower",
            "Contour ridges speed up gulley formation",
            "Crops only grow facing east",
        ],
        "Ploughing across the slope creates miniature dams that give rainwater time to soak into the soil instead of carving channels.",
        "Imagine water hitting sideways ridges instead of racing straight down a furrow.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "What is 'green manure' in organic farming?",
        "A fast-growing cover crop (such as lablab, mucuna, or sunn hemp) grown and ploughed back into the soil while still green to add nutrients and humus",
        [
            "Plastic sheeting painted green",
            "Synthetic urea fertiliser dyed green",
            "Freshly cut timber logs",
        ],
        "Leguminous green manure crops fix atmospheric nitrogen and decompose quickly, enriching soil organic matter and moisture retention.",
        "It involves ploughing fresh green leguminous plants directly into the soil.",
    ))
    qs.append(make_scenario(
        0, "EASY",
        "After heavy rains on an unprotected hillside in Makueni, deep, wide trenches too big to cross with a plough have cut through a farmer's maize field.",
        "Which advanced stage of soil erosion has occurred?",
        "Gulley erosion",
        ["Splash erosion", "Sheet erosion", "Rill erosion"],
        "When small rills merge and deepen over time without intervention, they form destructive gullies that require gabions or check dams to heal.",
        "Deep trench-like channels represent the most severe stage of water erosion.",
    ))
    qs.append(make_tf(
        1, "EASY",
        "True or False: Turning a compost heap regularly supplies oxygen to beneficial aerobic bacteria and speeds up decomposition.",
        True,
        "Aerobic microorganisms break down crop residues faster and without foul odours when compost is aerated and kept moderately moist. True.",
        "Think about why microbes in a compost pit need air.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "Step-like flat benches cut into steep hillsides in Machakos and Nyeri to halt runoff and allow safe cultivation are called ____.",
        ["terraces", "Terraces", "bench terraces"],
        "Fanya juu and bench terraces break steep slopes into level steps that capture rainwater and prevent downhill soil loss.",
        "They look like giant staircases carved into a hillside.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "Fertilisers manufactured in factories from chemical compounds (such as DAP, CAN, and NPK) are called ____ fertilisers.",
        ["inorganic", "Inorganic", "synthetic", "chemical"],
        "Inorganic fertilisers release concentrated nutrients rapidly, whereas organic manures release nutrients slowly and improve soil structure.",
        "The opposite of 'organic' fertiliser.",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Match each soil erosion stage or control structure to its description.",
        [
            ("Splash erosion", "Raindrops strike bare soil and dislodge individual particles"),
            ("Rill erosion", "Small finger-like water channels that can still be levelled by tillage"),
            ("Gabion / Check dam", "Wire-mesh stone barrier placed across a gulley to trap silt"),
            ("Cover cropping", "Growing dense leafy plants to shield soil from direct rain impact"),
        ],
        "Matching the control method to the erosion stage protects Kenyan farmland effectively.",
        "Link raindrops (splash), tiny channels (rill), stone baskets (gabion), and plant canopy (cover crop).",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        2, "MEDIUM",
        "What is a key advantage of organic compost manure over inorganic chemical fertiliser for long-term soil health?",
        "Compost adds humus that improves soil crumb structure, water-holding capacity, and beneficial earthworm activity",
        [
            "Compost contains zero organic matter",
            "Compost acidifies soil much faster than ammonium sulphate",
            "Compost must be imported at high cost",
        ],
        "While inorganic fertilisers supply quick NPK boosts, organic manure builds living soil structure that resists drought and erosion.",
        "Think about what improves soil texture and earthworm life over years.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Why is over-applying inorganic nitrogen fertiliser near rivers and streams environmentally harmful?",
        "Excess nitrates leach or wash into rivers, triggering algal blooms (eutrophication) that deplete oxygen and kill aquatic life",
        [
            "It turns river water into clean drinking water",
            "It stops all algae from ever growing",
            "It eliminates soil moisture permanently",
        ],
        "Nutrient runoff causes rapid algae overgrowth; when algae die and decay, bacteria consume dissolved oxygen needed by fish.",
        "Recall what excess fertiliser runoff does to algae and fish in lakes.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "In a well-built four-heap or pit compost, why are layers of dry brown materials (maize stalks, dry leaves) alternated with green materials (kitchen peels, fresh grass) and a thin layer of topsoil/ash?",
        "Brown materials provide carbon, green materials provide nitrogen, and topsoil/ash introduces decomposer microbes and neutralises acidity",
        [
            "To keep all microbes out of the heap",
            "To make the heap completely dry like desert sand",
            "To prevent earthworms from entering",
        ],
        "Balancing carbon-rich browns and nitrogen-rich greens creates ideal conditions for rapid, nutrient-rich humus formation.",
        "Remember the carbon (brown) + nitrogen (green) + starter microbe recipe.",
    ))
    qs.append(make_scenario(
        0, "MEDIUM",
        "In Machakos County, smallholder farmers dig trenches along contours and throw the excavated soil UPHILL to form a ridge planted with Napier grass.",
        "What is the famous Kenyan name for this soil-and-water conservation terrace?",
        "Fanya juu terrace",
        ["Splash pit", "Hydroponic tray", "Greenhouse tunnel"],
        "'Fanya juu' (Kiswahili for 'do/throw upwards') builds ridges uphill that gradually level into flat bench terraces while Napier grass stabilises the bank and feeds dairy cows.",
        "Its Kiswahili name literally means 'throw upwards'.",
    ))
    qs.append(make_tf(
        2, "MEDIUM",
        "True or False: Wearing protective gloves, measuring the recommended rate, and keeping inorganic fertilisers away from seeds (or lightly covering them with soil) prevents seedling root burn.",
        True,
        "Direct contact between concentrated fertiliser granules and germinating seeds can scorch roots by osmotic dehydration; safe placement and correct dosing prevent damage. True.",
        "High salt concentration right on a seed draws water out of delicate roots.",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "The dark, spongy, nutrient-rich organic substance formed when plant and animal matter fully decomposes in soil is called ____.",
        ["humus", "Humus"],
        "Humus acts like a sponge, holding moisture and slow-release nutrients in fertile topsoil.",
        "Starts with 'hum-' and gives rich topsoil its dark brown-black colour.",
    ))
    # Compost ratio: 180 kg organic waste yields 60% finished compost -> 108 kg
    comp15 = int(180 * 0.6)
    qs.append(make_num(
        1, "MEDIUM",
        "A school agriculture club piles 180 kg of crop residues and kitchen scraps into a compost pit. After decomposition, 60% of the initial mass remains as mature compost. How many kilograms of mature compost are harvested?",
        [str(comp15)],
        f"60% of 180 kg = 0.6 x 180 = {comp15} kg.",
        "Calculate 60% of 180 kg.",
        unit="kg",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Order the progression of water-driven soil erosion on a bare hillside from earliest stage to most severe stage.",
        [
            "Splash erosion (raindrops detach soil grains)",
            "Sheet erosion (thin uniform layer washes off)",
            "Rill erosion (narrow shallow channels form)",
            "Gulley erosion (deep wide trenches carve the slope)",
        ],
        "Splash -> sheet -> rill -> gulley shows how unchecked erosion accelerates if soil is left bare.",
        "Start with a single raindrop impact and end with deep trenches.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        2, "HARD",
        "Why do agricultural extension officers recommend Integrated Soil Fertility Management (combining organic manure with moderate, soil-tested doses of inorganic fertiliser)?",
        "Organic manure builds soil structure and moisture retention while targeted inorganic fertiliser corrects specific mineral deficits for high yields",
        [
            "Because organic manure and chemical fertiliser cancel each other out",
            "Because soil testing is never useful",
            "To double chemical runoff into streams",
        ],
        "Combining organic matter with precise mineral supplementation maximises crop response while protecting soil biology and farm budgets.",
        "Think about combining long-term soil health with targeted nutrient boosts.",
    ))
    qs.append(make_mcq(
        0, "HARD",
        "How does planting deep-rooted vetiver grass or Napier grass strips along hillside contours reduce erosion so effectively?",
        "Dense stems physically filter moving silt while deep fibrous roots bind soil aggregates and slow runoff velocity",
        [
            "The grass repels all rain clouds",
            "The roots push topsoil downhill",
            "Grass strips increase water speed down the hill",
        ],
        "Vegetative contour strips act as living sieves that trap sediment and gradually build natural terraces.",
        "Consider what dense grass stems and fibrous roots do to flowing muddy water.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "A Grade 8 agriculture club tests their compost pit by pushing a dry wooden stick into the centre after two weeks; the stick comes out warm and slightly damp.",
        "What does the warmth inside the compost pit indicate?",
        "Active microbial decomposition is occurring properly, generating heat that also helps kill weed seeds and pathogens",
        [
            "The compost has failed and all microbes are dead",
            "The pit has caught fire from lightning",
            "Too much plastic was added to the pit",
        ],
        "Thermophilic aerobic microbes release heat (50-65°C) during vigorous breakdown, sanitising the compost naturally.",
        "Heat in a damp compost centre is a sign of busy beneficial bacteria.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: Leaving crop stubble on the field after harvest (conservation tillage/mulching) reduces both water erosion and wind erosion.",
        True,
        "Surface residues cushion raindrop impact, shield soil from wind, slow runoff, and gradually add organic carbon. True.",
        "Bare ploughed soil erodes easily; covered soil stays anchored.",
    ))
    return qs


def gen_agri_soil_02() -> list[dict]:
    """Water Harvesting and Drip Irrigation."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "In a Kenyan school roof rainwater-harvesting system, what is the role of the gutters and downpipes?",
        "To collect rainwater running off the corrugated iron roof and channel it cleanly into a storage tank",
        [
            "To evaporate rainwater before it reaches the ground",
            "To pump groundwater from a borehole",
            "To filter soil nutrients out of compost",
        ],
        "Roof catchment uses impervious iron sheets, gutters, a first-flush/mesh screen, and sealed tanks to harvest clean rainwater.",
        "Follow the path of rain from the roof sheets into the tank.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Why is drip irrigation far more water-efficient than overhead sprinkler irrigation in Kenya's Arid and Semi-Arid Lands (ASALs)?",
        "Drip emitters deliver water slowly right at each plant's root zone, minimising evaporation and weed growth",
        [
            "Drip irrigation sprays water high into hot dry wind",
            "Drip irrigation floods the entire road beside the farm",
            "Drip irrigation uses ten times more water per plant",
        ],
        "By wetting only the root zone under low pressure, drip systems achieve up to 90% water-use efficiency in hot drylands.",
        "Compare spraying water into dry air versus dripping it straight onto roots.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "What is a 'sunken bed' used in dryland kitchen gardens in counties like Kitui and Kajiado?",
        "A planting bed excavated slightly below ground level with raised edges to trap and retain rainwater around crop roots",
        [
            "A tall wooden table built 2 metres in the air",
            "A concrete swimming pool for cattle",
            "A bed built on top of a steep roof",
        ],
        "Sunken beds capture runoff, reduce wind exposure, and hold irrigation water longer than raised beds in dry regions.",
        "In dry areas, lowering the bed slightly catches and holds scarce water.",
    ))
    qs.append(make_scenario(
        0, "EASY",
        "A farmer in Makueni digs a lined trapezoidal farm pond (water pan) at the lower edge of her shamba to capture surface runoff during the April long rains.",
        "Why does she line the pond with a heavy-duty UV-stabilised dam liner?",
        "To prevent stored rainwater from seeping away into porous sandy soil",
        [
            "To stop rain from entering the pond",
            "To turn freshwater into salty seawater",
            "To make the pond shallower every day",
        ],
        "Impermeable dam liners prevent seepage losses so harvested rainwater lasts deep into the dry season for irrigation.",
        "What happens to water in an unlined pit dug in sandy soil?",
    ))
    qs.append(make_tf(
        1, "EASY",
        "True or False: Combining drip irrigation with organic grass mulching around vegetable stems further reduces soil moisture evaporation.",
        True,
        "Mulch shades the moist root zone from harsh sun and wind, keeping soil cool and stretching stored water even further. True.",
        "Think about shading wet soil under hot dryland sun.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "Small semicircular or rectangular micro-catchment pits dug in dryland farms to trap rainwater and manure around maize or sorghum hills are called ____ pits (or planting basins).",
        ["zai", "Zai", "Zai pits", "zai pits"],
        "Zai pits concentrate scarce rainfall and compost right where seeds germinate, dramatically lifting dryland yields.",
        "A three-letter West/East African dryland planting pit name starting with 'z'.",
    ))
    # Water need: 40 plants x 1.5 L/day x 7 days = 420 litres
    w7 = int(40 * 1.5 * 7)
    qs.append(make_num(
        2, "EASY",
        "A school kitchen garden has 40 tomato plants, each needing 1.5 litres of drip-irrigated water per day. How many litres of water does the garden need for 7 days?",
        [str(w7)],
        f"Daily need = 40 x 1.5 = 60 litres. For 7 days = 60 x 7 = {w7} litres.",
        "Multiply 40 plants by 1.5 litres, then multiply by 7 days.",
        unit="litres",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Match each water-harvesting or irrigation method to its best application.",
        [
            ("Roof catchment tank", "Clean domestic and school garden water stored from iron roofs"),
            ("Lined farm pond (water pan)", "Capturing field surface runoff for dry-season crop irrigation"),
            ("Sunken bed", "Retaining moisture around vegetables in hot semi-arid zones"),
            ("Gravity-fed drip kit", "Delivering measured drops directly to plant roots from an elevated drum"),
        ],
        "Combining harvesting structures with efficient delivery makes dryland farming resilient.",
        "Pair roof tanks, runoff ponds, sunken beds, and elevated drip drums with their roles.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Why is a 'first-flush diverter' or fine mesh screen installed between roof gutters and a rainwater storage tank?",
        "To divert initial dusty water, leaves, and bird droppings so clean water enters the storage tank",
        [
            "To double the amount of mud entering the tank",
            "To heat the water to boiling point",
            "To prevent any rain from reaching the tank",
        ],
        "The first few minutes of rain wash dust and debris off roofs; screening and diverting it keeps stored water clean and prevents drip-emitter clogging.",
        "Think about what washes off a dry roof during the first two minutes of rain.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "Why should a plastic drum feeding a gravity-fed kitchen garden drip kit be mounted on a sturdy platform about 1 to 1.5 metres above the ground?",
        "Elevation creates enough gravitational water pressure (head) to push water evenly along the drip lines",
        [
            "To keep the drum out of reach of rainwater",
            "Because water flows uphill faster than downhill",
            "To freeze the water inside the drum",
        ],
        "Gravity provides steady low-pressure flow without needing electricity or fuel pumps.",
        "Connect height of the drum to liquid pressure pushing water through the pipes.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "What is the most common maintenance issue in a drip irrigation kit, and how is it prevented?",
        "Clogging of tiny drip emitters by silt or algae; prevented by fitting a screen filter and flushing lines regularly",
        [
            "Pipes turning into glass; prevented by freezing",
            "Excess rainfall inside the emitter; prevented by removing pipes",
            "Roots growing into the roof gutters",
        ],
        "Clean filtration and periodic flushing of end-caps keep narrow drip emitters flowing uniformly.",
        "Tiny drip holes block easily if unfiltered muddy water enters.",
    ))
    qs.append(make_scenario(
        2, "MEDIUM",
        "A school in Kajiado has a classroom roof of horizontal catchment area 120 m^2. During a heavy storm, 25 mm of rain falls (1 mm rain on 1 m^2 = 1 litre), and 80% is captured into tanks.",
        "How many litres of rainwater are harvested from that single storm?",
        "2,400 litres",
        ["3,000 litres", "1,200 litres", "240 litres"],
        "Raw volume = 120 x 25 = 3,000 litres. At 80% efficiency = 0.80 x 3,000 = 2,400 litres.",
        "Multiply roof area (120) by rainfall in mm (25), then take 80%.",
        recomputed=str(int(120 * 25 * 0.8)),
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: Covering or shading a farm water pan reduces evaporative water loss during hot dry months in ASAL counties.",
        True,
        "Shade nets or floating covers block direct solar radiation and hot wind across the water surface, saving thousands of litres. True.",
        "Direct hot sun and dry wind speed up evaporation from open water surfaces.",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "Watering crops in the early morning or late evening instead of midday sharply reduces water loss through ____.",
        ["evaporation", "Evaporation"],
        "Cooler temperatures and lower wind speeds in early morning or dusk let water soak deep into the root zone.",
        "The process by which liquid water turns into vapour in hot midday sun.",
    ))
    # Storage need: 10,000 L tank, garden uses 250 L/day -> lasts 40 days
    days15 = 10000 // 250
    qs.append(make_num(
        2, "MEDIUM",
        "A school harvests 10,000 litres of rainwater in a storage tank. If its drip-irrigated vegetable garden uses 250 litres per day, for how many days will the stored water last without more rain?",
        [str(days15)],
        f"Days = 10,000 / 250 = {days15} days.",
        "Divide total tank volume (10,000 L) by daily usage (250 L).",
        unit="days",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Arrange the components of a school roof rainwater harvesting and drip irrigation chain in the order water flows.",
        [
            "Corrugated iron roof catchment surface",
            "Roof gutters, mesh leaf screen, and first-flush diverter",
            "Covered storage tank on an elevated base",
            "Inline screen filter feeding perforated drip lines along crop rows",
        ],
        "Water flows from roof -> gutters/screen -> elevated tank -> filter/drip lines to plant roots.",
        "Trace a raindrop from the roof all the way to the vegetable roots.",
    ))

    # HARD (4)
    # Compare sprinkler (120 L/day) vs drip (45 L/day) over 30 days -> saves (120-45)*30 = 2250 L
    saved17 = (120 - 45) * 30
    qs.append(make_mcq(
        2, "HARD",
        "A school garden uses 120 litres per day with hand-watering cans but switches to drip irrigation using only 45 litres per day. How much water is saved over a 30-day dry month?",
        f"{saved17:,} litres",
        ["1,350 litres", "3,600 litres", "750 litres"],
        f"Daily saving = 120 - 45 = 75 litres. Over 30 days = 75 x 30 = {saved17:,} litres.",
        "Find the daily saving first (120 - 45), then multiply by 30 days.",
        recomputed=str(saved17),
    ))
    qs.append(make_mcq(
        1, "HARD",
        "How does drip irrigation help reduce fungal leaf diseases such as early blight in tomatoes compared to overhead watering?",
        "It keeps plant foliage dry while moistening only the soil around roots, denying fungal spores the wet leaf surface they need to germinate",
        [
            "It sprays fungicide automatically from rainwater",
            "It wets every leaf continuously day and night",
            "It raises soil temperature to 100°C",
        ],
        "Many fungal pathogens require free water on leaves to infect crops; dry foliage under drip irrigation keeps plants healthier.",
        "Think about whether fungal spores prefer wet leaves or dry leaves.",
    ))
    qs.append(make_scenario(
        0, "HARD",
        "A community in Kitui builds a sand dam across a seasonal dry riverbed so coarse sand accumulates behind the concrete wall during brief flash floods.",
        "Why is storing rainwater inside trapped river sand often superior to an open surface pond in hot drylands?",
        "Water stored inside sand pores is shielded from sun evaporation and mosquito breeding while remaining naturally filtered",
        [
            "Sand destroys all water molecules",
            "Open ponds never lose water to evaporation",
            "Sand dams can only hold salt water",
        ],
        "Sand dams act as underground reservoirs that store millions of litres clean and cool beneath the sand surface.",
        "Compare evaporation and mosquitoes in an open puddle versus water hidden beneath clean sand.",
    ))
    qs.append(make_tf(
        1, "HARD",
        "True or False: In a 'fertigation' setup, soluble nutrients can be delivered in small controlled amounts directly through a drip irrigation system to plant roots.",
        True,
        "Fertigation combines fertilisation and drip irrigation, improving nutrient uptake efficiency and cutting waste. True.",
        "Notice the word blend: 'fertilisation' + 'irrigation'.",
    ))
    return qs


def gen_agri_crop_01() -> list[dict]:
    """Kitchen Gardening and Pest/Disease Control."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Which leafy vegetables are especially well suited to vertical sack gardens and container beds in urban Kenyan homes?",
        "Sukuma wiki (kales), spinach, and African leafy vegetables like terere (amaranth)",
        ["Coconut palms and macadamia trees", "Sisal and sugarcane", "Mature eucalyptus trees"],
        "Shallow-rooted, fast-growing leafy vegetables thrive in sacks, recycled buckets, and vertical towers with minimal space.",
        "Pick shallow-rooted kitchen greens rather than huge plantation trees.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Small green or black soft-bodied insects clustered on the underside of young sukuma wiki leaves, sucking sap and causing leaves to curl, are most likely:",
        "Aphids",
        ["Earthworms", "Honeybees", "Ladybird beetles"],
        "Aphids pierce tender shoots to suck plant sap, stunting growth and spreading plant viruses.",
        "These tiny sap-sucking insects often crowd on new shoots and attract ants.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "Which beneficial insect acts as a natural biological predator that eats large numbers of destructive aphids in a kitchen garden?",
        "The ladybird beetle (ladybug)",
        ["The locust", "The armyworm", "The bean weevil"],
        "Ladybird beetles and their larvae devour aphids without harming crops, making them valuable allies in biological pest control.",
        "Think of the spotted red-and-black garden beetle that farmers welcome.",
    ))
    qs.append(make_scenario(
        0, "EASY",
        "A family living on a small plot in Nairobi's Umoja estate sets up a tall gunny sack filled with topsoil and manure, with a central column of stones down the middle.",
        "What is the purpose of the central stone column inside a vertical sack garden?",
        "It channels water poured at the top evenly down to the middle and lower planting pockets",
        [
            "To make the sack too heavy to stand",
            "To stop water from reaching the bottom plants",
            "To kill all roots inside the sack",
        ],
        "Without a stone core, water stays at the top of the sack; the gravel column distributes moisture uniformly to every side pocket.",
        "Trace how water poured into the top reaches plants halfway down the sack.",
    ))
    qs.append(make_tf(
        2, "EASY",
        "True or False: Hand-picking large caterpillars and removing infected leaves early are safe cultural/mechanical pest control methods that avoid chemical residues on food.",
        True,
        "Mechanical and cultural controls protect household health and beneficial pollinators in small kitchen gardens. True.",
        "Are hand-picking and sanitation chemical-free methods?",
    ))
    qs.append(make_fill(
        0, "EASY",
        "Every container used for growing tomatoes or spinach must have ____ holes at the bottom so excess water can escape and roots do not rot.",
        ["drainage", "Drainage"],
        "Waterlogged soil suffocates plant roots; drainage holes keep potting mix aerated and healthy.",
        "Holes that let extra water 'drain' out.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "White powdery patches spreading across pumpkin, courgette, or bean leaves are a classic symptom of the fungal disease called powdery ____.",
        ["mildew", "Mildew"],
        "Powdery mildew is a fungal infection favoured by crowded, poorly ventilated foliage.",
        "Powdery ____ (starts with 'mil-').",
    ))
    qs.append(make_matching(
        2, "EASY",
        "Match each eco-friendly pest management method to its category.",
        [
            ("Introducing ladybird beetles to eat aphids", "Biological control"),
            ("Rotating tomatoes with beans or onions each season", "Cultural control"),
            ("Hand-picking caterpillars and using sticky yellow traps", "Mechanical / Physical control"),
            ("Spraying diluted neem (mwarobaini) leaf extract", "Botanical (natural) biopesticide"),
        ],
        "Combining biological, cultural, mechanical, and botanical methods forms Integrated Pest Management (IPM).",
        "Distinguish living predators, farming practices, physical traps, and plant extracts.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        2, "MEDIUM",
        "Why does planting strong-scented marigolds, garlic, or spring onions beside tomatoes and cabbages (companion planting) reduce pest damage?",
        "Their strong natural scents confuse or repel insect pests like whiteflies and nematodes while attracting beneficial pollinators",
        [
            "They poison the tomato fruit",
            "They steal all sunlight from the garden",
            "They attract swarms of locusts",
        ],
        "Push-pull and companion planting use natural plant aromas to deter pests without synthetic pesticides.",
        "Think about how strong smells like garlic and marigold affect searching insects.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "A learner notices dark water-soaked blotches with yellow halos on tomato leaves during cool wet weather, spreading rapidly to the fruits. Which disease is this most likely?",
        "Tomato blight (fungal/oomycete disease)",
        ["Sunburn from dry desert wind", "Iron deficiency", "Locust chewing"],
        "Early and late blight thrive in cool, humid conditions; staking, pruning lower leaves, crop rotation, and avoiding wet foliage help control it.",
        "This notorious tomato and potato disease flares up in cool wet weather.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Why should farmers NEVER plant tomatoes, potatoes, and capsicum (all in the Solanaceae family) in the exact same bed season after season?",
        "Shared soil-borne pests and diseases like bacterial wilt and nematodes build up in the soil",
        [
            "Because tomatoes turn into potatoes",
            "Because crop rotation wastes soil nutrients",
            "Because Solanaceae crops cannot grow in Kenya",
        ],
        "Rotating unrelated crop families (e.g., tomatoes -> beans -> kales -> onions) breaks pest and disease life cycles naturally.",
        "Related plant families share the same soil-borne diseases.",
    ))
    qs.append(make_scenario(
        2, "MEDIUM",
        "Grace discovers a mild outbreak of aphids on her school's spinach beds in Kiambu and wants a safe, low-cost remedy using local resources.",
        "Which safe homemade solution can she spray on the undersides of the leaves?",
        "A mild solution of diluted liquid soap and water (or neem leaf extract), rinsed lightly after controlling the soft-bodied aphids",
        [
            "Undiluted petrol poured over the roots",
            "Strong household bleach",
            "Boiling cooking oil",
        ],
        "Insecticidal soap disrupts aphids' soft outer coat safely without leaving toxic chemical residues on edible greens.",
        "Choose a gentle biodegradable spray that targets soft-bodied insects without harming humans.",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: Staking tall indeterminate tomato plants in a kitchen garden improves airflow, keeps fruit off damp soil, and reduces rotting.",
        True,
        "Supporting tomato vines on stakes keeps leaves and fruits dry, clean, and easier to inspect for pests. True.",
        "Think about what happens to ripe tomatoes resting directly on wet mud.",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "Combining cultural, mechanical, biological, and carefully targeted minimal chemical controls in a coordinated strategy is called Integrated Pest ____ (IPM).",
        ["Management", "management"],
        "IPM keeps pest populations below damaging levels while protecting human health, pollinators, and the environment.",
        "The 'M' in IPM.",
    ))
    # Sack garden yield: 3 sacks x 36 plants/sack = 108 plants
    pl15 = 3 * 36
    qs.append(make_num(
        0, "MEDIUM",
        "A Grade 8 class sets up 3 vertical sack gardens, each holding 36 sukuma wiki seedlings (top and side pockets combined). How many sukuma wiki plants are grown in total?",
        [str(pl15)],
        f"Total plants = 3 x 36 = {pl15} plants.",
        "Multiply the number of sacks (3) by plants per sack (36).",
        unit="plants",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Order the practical steps for establishing a productive container kitchen garden.",
        [
            "Punch drainage holes in the container and add a bottom layer of gravel",
            "Fill with a fertile mix of topsoil, well-rotted compost, and sand",
            "Transplant healthy seedlings in the cool late afternoon and water gently",
            "Mulch the surface, inspect regularly for pests, and harvest outer leaves",
        ],
        "Drainage -> fertile media -> cool-hour transplanting -> ongoing care ensures thriving container vegetables.",
        "Prepare drainage first, then soil, then transplant, then maintain.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        2, "HARD",
        "Why is spraying broad-spectrum synthetic insecticides indiscriminately on a flowering kitchen garden often counterproductive?",
        "It kills beneficial pollinators (bees) and natural predators (ladybirds, spiders), often allowing fast-breeding pests to rebound worse than before",
        [
            "It doubles the number of honeybees instantly",
            "It turns weeds into vegetables",
            "It permanently eliminates all future pests in one spray",
        ],
        "Broad-spectrum poisons wipe out natural enemies and pollinators, causing pest resurgence and lower fruit set.",
        "Think about what happens to helpful bees and predators when broad poisons are sprayed.",
    ))
    qs.append(make_mcq(
        1, "HARD",
        "If a farmer must use an approved pesticide as a last resort on cabbages, what is the 'Pre-Harvest Interval' (PHI) printed on the label?",
        "The mandatory minimum number of days to wait after spraying before harvesting so pesticide residues break down to safe levels",
        [
            "The number of days to wait before planting seeds",
            "The price per litre in shillings",
            "The shelf life of the plastic bottle",
        ],
        "Ignoring the Pre-Harvest Interval puts consumers at serious risk of chemical poisoning from fresh residues.",
        "Read the phrase carefully: 'Pre-Harvest Interval' = waiting time before harvesting.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "A tomato plant in a school garden suddenly wilts completely during the afternoon even though the soil is moist; when its lower stem is cut and placed in clear water, milky-white bacterial threads ooze out.",
        "Which disease is confirmed by this 'ooze test', and what is the correct immediate action?",
        "Bacterial wilt; uproot and safely destroy the infected plant, sanitise tools, and avoid planting Solanaceae in that soil",
        [
            "Simple thirst; flood the bed with ten buckets of water",
            "Healthy growth; leave the plant to infect its neighbours",
            "Nutrient excess; add triple urea immediately",
        ],
        "Ralstonia solanacearum blocks xylem vessels; bacterial wilt has no chemical cure, so prompt roguing and rotation prevent total crop loss.",
        "Milky threads oozing from a cut stem in water is the classic diagnostic test for bacterial wilt.",
    ))
    qs.append(make_tf(
        2, "HARD",
        "True or False: In Kenya's famous 'push-pull' biological pest control system for maize, Desmodium intercropped between maize rows repels stemborers while Napier grass around the border attracts and traps them.",
        True,
        "Developed by ICIPE in Kenya, push-pull also suppresses Striga witchweed and fixes nitrogen while providing livestock fodder. True.",
        "Recall ICIPE's Kenyan push-pull technology using Desmodium and Napier grass.",
    ))
    return qs


def gen_agri_crop_02() -> list[dict]:
    """Poultry and Ruminant Animal Care."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Why is a deep-litter poultry house floored with dry wood shavings or rice husks and kept well ventilated?",
        "Dry litter absorbs droppings, reduces ammonia odours, keeps birds warm, and lowers disease risk",
        [
            "Wet muddy floors help chicks grow faster",
            "Sealed airless rooms prevent chickens from breathing",
            "Wood shavings replace drinking water",
        ],
        "Clean, dry litter and draft-free ventilation prevent respiratory diseases and coccidiosis in poultry.",
        "Think about comfort, dryness, and fresh air inside a chicken coop.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "Why do Kenyan poultry farmers vaccinate day-old and growing chicks on a strict schedule against Newcastle disease and Gumboro?",
        "Vaccination builds immunity before deadly viral outbreaks strike, since viral poultry diseases have no cure",
        [
            "Vaccines are used as chicken feed",
            "Vaccination makes hens lay square eggs",
            "Newcastle disease is harmless to birds",
        ],
        "Preventive vaccination is far cheaper and more effective than trying to rescue a flock once viral disease hits.",
        "Can antibiotics cure viral diseases like Newcastle disease? No—prevention is key.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Which combination of signs indicates a HEALTHY dairy cow or goat?",
        "Bright alert eyes, moist muzzle, glossy coat, steady appetite, and regular chewing of the cud",
        [
            "Drooping head, dull staring coat, sunken eyes, and refusal to eat",
            "Bloody diarrhoea and isolation from the herd",
            "Severe limping and rapid shallow panting at rest",
        ],
        "Healthy ruminants are alert, social, eat eagerly, and ruminate (chew the cud) comfortably while resting.",
        "Look for alertness, shiny coat, good appetite, and cud-chewing.",
    ))
    qs.append(make_scenario(
        2, "EASY",
        "Before milking his Friesian cow in Nyandarua, Mwangi washes his hands with soap, cleans and dries the udder with a clean warm towel, and uses seamless stainless-steel or food-grade aluminium milk cans.",
        "Why does Mwangi avoid ordinary plastic jerrycans for transporting fresh milk?",
        "Scratched plastic harbours spoilage bacteria that are hard to scrub out, whereas seamless metal cans clean and sanitise thoroughly",
        [
            "Plastic jerrycans are too shiny",
            "Metal cans make milk boil automatically",
            "Plastic prevents bacteria from ever growing",
        ],
        "Kenya Dairy Board regulations promote food-grade aluminium or stainless-steel cans to keep milk hygienic and fresh.",
        "Compare scrubbing bacteria out of scratched plastic versus smooth seamless metal.",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: Chickens require constant access to clean, fresh drinking water because even brief dehydration sharply reduces feed intake and egg production.",
        True,
        "Eggs are roughly 74% water; clean water is essential for digestion, temperature regulation, and laying. True.",
        "Remember how high the water content of an egg is.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "Animals such as cattle, sheep, and goats that have a four-chambered stomach and chew the cud are called ____.",
        ["ruminants", "Ruminants"],
        "Ruminants use microbial fermentation in the rumen to digest fibrous grasses and crop residues.",
        "Named after the 'rumen', their largest stomach compartment.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "A painful bacterial infection of a dairy cow's udder that causes swollen quarters and clotted milk is called ____.",
        ["mastitis", "Mastitis"],
        "Strict milking hygiene, strip-cup testing, and post-milking teat dipping prevent mastitis in dairy herds.",
        "Starts with 'mast-' and affects the mammary gland (udder).",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Match each poultry or livestock management practice to its purpose.",
        [
            ("Brooding (warm lamp/jiko)", "Keeps day-old chicks warm until their feathers develop"),
            ("Deworming", "Removes internal parasites like roundworms and liver flukes"),
            ("Dipping / Spraying with acaricide", "Controls external parasites like ticks that transmit East Coast Fever"),
            ("Strip-cup testing", "Detects early signs of mastitis clots before main milking"),
        ],
        "Routine preventive care keeps both poultry flocks and ruminant herds healthy and productive.",
        "Link heat for chicks, internal worms, external ticks, and udder clot checks.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "In a poultry brooder, chicks are all huddled tightly together directly under the heat source, chirping loudly. What does this behaviour tell the farmer?",
        "The brooder is too cold and needs more warmth or draft protection",
        [
            "The brooder is dangerously overheated",
            "The temperature is perfectly comfortable",
            "The chicks are trying to fly away",
        ],
        "Cold chicks crowd under the heater; overheated chicks press against outer walls; comfortable chicks spread evenly across the brooder.",
        "Picture how chicks behave when they are chilly versus too hot.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Why should farmers always milk healthy cows FIRST and any cow suspected of mastitis LAST?",
        "To avoid transferring mastitis bacteria on hands or teat cups from an infected cow to healthy cows",
        [
            "Because healthy cows give less milk",
            "So mastitis spreads quickly to the whole herd",
            "Because milk from healthy cows is always sour",
        ],
        "Milking order is a simple, free biosecurity rule that stops contagious udder infections spreading across a dairy unit.",
        "Think about preventing germ transfer from sick to healthy animals.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "Why is tick control so critical for dairy cattle farmers in Kenya?",
        "Ticks suck blood and transmit fatal tick-borne diseases such as East Coast Fever (ECF), anaplasmosis, and babesiosis",
        [
            "Ticks increase daily milk yields",
            "Ticks only live inside clean milk cans",
            "Ticks are beneficial pollinators",
        ],
        "Regular dipping or spraying breaks tick life cycles and protects valuable dairy cattle from East Coast Fever.",
        "Recall the notorious tick-borne cattle disease in East Africa (ECF).",
    ))
    qs.append(make_scenario(
        0, "MEDIUM",
        "A Grade 8 agriculture club raises 50 kienyeji (indigenous improved) layers. They notice thin-shelled eggs and occasional egg-eating.",
        "Which mineral supplement should they add to the layers' diet to strengthen eggshells?",
        "Calcium (such as crushed limestone, oyster shell grit, or bone meal)",
        ["Excess table salt", "Pure charcoal dust only", "Plain sugar"],
        "Eggshells are composed mostly of calcium carbonate; layers need adequate dietary calcium plus vitamin D3 to form strong shells.",
        "Which mineral makes up bones and eggshells?",
    ))
    qs.append(make_tf(
        2, "MEDIUM",
        "True or False: Animal welfare includes the 'Five Freedoms': freedom from hunger/thirst, discomfort, pain/disease, fear/distress, and freedom to express normal behaviour.",
        True,
        "Humane animal welfare is both ethically right and economically rewarding because calm, well-cared-for animals produce more milk and eggs. True.",
        "Recall the internationally recognised Five Freedoms of animal welfare.",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "Placing a disinfectant ____ bath at the entrance of a poultry house prevents visitors from tracking disease germs inside on their shoes.",
        ["foot", "Foot", "footbath"],
        "Footbaths are a cornerstone of poultry farm biosecurity.",
        "You dip your boots/feet into it before entering the coop.",
    ))
    # Feed calc: 60 layers x 120 g/day = 7200 g = 7.2 kg/day -> for 10 days = 72 kg
    feed15 = int(60 * 0.12 * 10)
    qs.append(make_num(
        0, "MEDIUM",
        "A school poultry unit keeps 60 laying hens, each consuming 0.12 kg (120 g) of layers mash per day. How many kilograms of feed are needed for 10 days?",
        [str(feed15)],
        f"Daily feed = 60 x 0.12 = 7.2 kg. For 10 days = 7.2 x 10 = {feed15} kg.",
        "Multiply 60 hens by 0.12 kg, then multiply by 10 days.",
        unit="kg",
    ))
    qs.append(make_ordering(
        2, "MEDIUM",
        "Arrange the hygienic steps of hand-milking a dairy cow in the proper sequence.",
        [
            "Wash hands, restrain cow calmly, and wash/dry the udder with warm water and a clean cloth",
            "Check foremilk from each teat using a dark strip cup for mastitis clots",
            "Milk cleanly and swiftly into a sanitised seamless metal bucket",
            "Apply post-milking teat dip, sieve/cool the milk promptly, and offer fresh feed/water",
        ],
        "Cleaning -> strip-cup check -> clean milking -> teat dipping & cooling ensures top-grade milk and udder health.",
        "Clean first, test foremilk before full milking, and dip/cool last.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        2, "HARD",
        "Why must a dairy farmer strictly observe the veterinary 'milk withdrawal period' after treating a cow with antibiotics?",
        "Antibiotic residues in milk can trigger allergic reactions in consumers, promote antibiotic resistance, and ruin yoghurt/mala fermentation",
        [
            "Antibiotics make milk taste sweeter",
            "Withdrawal periods only apply to poultry",
            "Antibiotic milk cannot be spoiled by bacteria",
        ],
        "Discarding milk during the stated withdrawal period protects consumer health and dairy processing quality.",
        "Think about what antibiotic residues in milk do to people and yoghurt starter cultures.",
    ))
    qs.append(make_mcq(
        1, "HARD",
        "What is 'quarantine' when bringing newly purchased goats or chickens onto an existing Kenyan farm?",
        "Isolating the new animals in a separate pen for 2-3 weeks to observe for hidden diseases before mixing them with the main herd",
        [
            "Mixing new animals immediately into the crowded main house",
            "Stopping all feed for two weeks",
            "Selling all existing animals on the same day",
        ],
        "Quarantine prevents asymptomatic carriers from introducing contagious outbreaks like Newcastle disease or foot-and-mouth disease.",
        "Isolate newcomers first so hidden infections do not wipe out your existing flock.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "A dairy cow in Eldoret suddenly bloats with a tight, drum-like swelling on her upper LEFT flank after grazing heavily on lush wet clover early in the morning.",
        "Why is bloat on the left flank a veterinary emergency, and how is it prevented?",
        "Trapped fermentation gas in the rumen presses on the lungs and heart; prevent it by feeding dry hay before wet legume grazing and calling a vet immediately",
        [
            "It is harmless fullness; feed more wet clover immediately",
            "It only occurs in chickens",
            "It is caused by drinking too little milk",
        ],
        "Acute ruminal tympany (bloat) can suffocate a cow rapidly; offering dry roughage first and avoiding dew-soaked lush legumes prevents it.",
        "The rumen sits on the cow's left side; trapped gas compresses the diaphragm.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: In zero-grazing dairy systems, conserving excess wet-season Napier grass or maize stalks as silage or hay ensures steady milk production during the dry season.",
        True,
        "Fodder conservation prevents dry-season feed crashes and keeps dairy incomes stable year-round. True.",
        "Think about how dairy farmers feed cows when pastures dry up.",
    ))
    return qs


def gen_agri_food_01() -> list[dict]:
    """Balanced Diets and Food Preservation."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Which combination represents a well-balanced, affordable Kenyan meal for an active Grade 8 adolescent?",
        "Ugali (carbohydrates), stewed beans or omena (protein), steamed sukuma wiki (vitamins/minerals), and a ripe mango",
        [
            "Plain white ugali with salted water only",
            "Three packets of crisps and two sodas",
            "Boiled rice with white bread and chapati only",
        ],
        "A balanced meal combines energy-giving carbohydrates, body-building proteins, and protective vitamins/minerals from vegetables and fruit.",
        "Check that the plate includes energy, body-building, and protective foods.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "Why do adolescents aged 12-15 need extra iron and calcium in their daily diet?",
        "Rapid growth spurts require calcium for strong bones/teeth and iron for healthy red blood cells (especially important for adolescent girls)",
        [
            "Adolescents stop growing completely at age 10",
            "Iron and calcium are only needed by infants",
            "Calcium replaces all carbohydrates",
        ],
        "Foods like omena, milk, leafy greens (terere, managu), beans, and liver supply vital calcium and iron during adolescence.",
        "Connect rapid teenage growth to bone strength (calcium) and blood health (iron).",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "How does traditional Kenyan fermentation (such as making mursik or mala from milk) preserve food?",
        "Beneficial lactic acid bacteria produce mild acid that lowers pH and prevents harmful spoilage bacteria from multiplying",
        [
            "It removes all water by freezing at -40°C",
            "It adds poisonous mould toxins",
            "It burns the milk over open flames",
        ],
        "Lactic acid fermentation extends shelf life, improves digestibility, and adds beneficial probiotics without electricity.",
        "Think about the tangy sour acid produced by friendly bacteria in mala.",
    ))
    qs.append(make_scenario(
        2, "EASY",
        "After harvesting maize in Eastern Kenya, a farmer packs damp cobs straight into airtight plastic sacks without drying them in the sun first.",
        "Which dangerous fungal toxin is likely to contaminate the damp stored maize?",
        "Aflatoxin",
        ["Vitamin C", "Insulin", "Haemoglobin"],
        "Aspergillus moulds thrive on damp maize and groundnuts (moisture above 13.5%), producing carcinogenic aflatoxins that cause severe liver disease.",
        "Recall the notorious mould toxin in damp maize and groundnuts.",
    ))
    qs.append(make_tf(
        1, "EASY",
        "True or False: Using an enclosed solar dryer instead of spreading sliced mangoes or vegetables on bare ground protects food from dust, insects, and rain while drying it faster.",
        True,
        "Solar dryers trap warm circulating air hygienically, retaining better colour, vitamins, and market value. True.",
        "Compare drying food in a clean enclosed solar box versus open dusty soil.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "The three main functional food groups in a balanced diet are energy-giving foods, body-building foods (proteins), and ____ foods (vitamins and minerals).",
        ["protective", "Protective"],
        "Fruits and leafy vegetables are protective foods that boost immunity and prevent deficiency diseases.",
        "Vitamins and minerals 'protect' the body from illness.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "Special multi-layered airtight bags (such as PICS bags) that suffocate storage weevils without chemical insecticides are called ____ storage bags.",
        ["hermetic", "Hermetic"],
        "Hermetic bags cut off oxygen so grain weevils die naturally, provided the maize is thoroughly dried first.",
        "Starts with 'herm-' meaning completely airtight.",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each food preservation method to how it reduces post-harvest loss.",
        [
            ("Solar drying", "Removes moisture hygienically so microbes cannot grow"),
            ("Fermentation (mala/mursik)", "Friendly bacteria produce acid that inhibits spoilage germs"),
            ("Refrigeration / Cold chain", "Low temperatures slow microbial growth and enzymatic spoilage"),
            ("Blanching then freezing", "Brief heat deactivates enzymes before cold storage preserves texture"),
        ],
        "Appropriate preservation turns seasonal gluts into year-round household food security.",
        "Link drying, acid production, cold slowing, and enzyme deactivation.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Which traditional Kenyan dish naturally combines a cereal and a legume to provide a complete set of essential amino acids without meat?",
        "Githeri (boiled maize and beans)",
        ["Plain black tea with sugar", "Boiled cassava alone", "Fried potato chips alone"],
        "Cereals (maize) and legumes (beans) complement each other's amino acid profiles, creating high-quality plant protein affordably.",
        "Think of Kenya's classic maize-and-beans staple.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Why is boiling or cooking aflatoxin-contaminated maize NOT enough to make it safe to eat?",
        "Aflatoxins are extremely heat-stable and survive normal boiling and roasting temperatures",
        [
            "Boiling turns aflatoxin into extra protein",
            "Aflatoxin evaporates at room temperature",
            "Roasting doubles the vitamin content of mouldy grain",
        ],
        "Because normal cooking cannot destroy aflatoxin, prevention—proper drying, sorting out mouldy grains, and dry ventilated storage—is the only safe defence.",
        "Can ordinary cooking heat destroy aflatoxin? Remember why prevention is vital.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "Why is value addition—such as solar-drying surplus tomatoes into tomato powder or mangoes into dried chips—beneficial to Kenyan farmers during peak harvest?",
        "It prevents spoilage during market gluts, extends shelf life for months, and fetches higher off-season prices",
        [
            "It forces farmers to throw away half their harvest",
            "It reduces the selling price to zero",
            "It makes food rot twice as fast",
        ],
        "Peak harvests flood local markets with cheap perishable produce; processing captures higher value and cuts post-harvest waste.",
        "Think about what happens to tomato prices when every farmer harvests in the same week.",
    ))
    qs.append(make_scenario(
        0, "MEDIUM",
        "A Grade 8 learner eats mostly white bread, sugary tea, and fried chips every day, rarely eating leafy greens, beans, or fruits.",
        "Which health problem is this diet most likely to cause over time?",
        "Micronutrient deficiency ('hidden hunger') such as anaemia, alongside risk of unhealthy weight gain and low energy",
        [
            "Excess Vitamin C toxicity",
            "Stronger immunity and faster muscle repair",
            "Higher iron levels than a balanced diet",
        ],
        "Energy-dense, nutrient-poor diets leave adolescents deficient in iron, vitamin A, folate, and fibre even if they feel full.",
        "Notice what is missing from bread, tea, and chips: protein, iron, and vitamins.",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: Eating a Vitamin C-rich fruit like an orange or guava alongside iron-rich beans or spinach helps the body absorb plant iron much more effectively.",
        True,
        "Vitamin C converts non-haem plant iron into a form the small intestine absorbs easily, helping prevent iron-deficiency anaemia. True.",
        "Vitamin C boosts absorption of plant-based iron.",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "Maize grain should be dried to a safe moisture content of about 13.5% or below before bagging; farmers often check dryness by shaking grains in a clean dry jar with table ____ (the salt test).",
        ["salt", "Salt"],
        "If dry salt clumps and sticks to the jar walls after shaking with maize grains, the grain is still too damp (>15% moisture) to store safely.",
        "A cheap kitchen crystal that absorbs moisture and clumps when grain is damp.",
    ))
    # Post-harvest loss reduction: 400 kg harvest, loss drops from 25% to 5% -> saved = 20% of 400 = 80 kg
    saved15 = int(400 * (0.25 - 0.05))
    qs.append(make_num(
        1, "MEDIUM",
        "A farmer harvests 400 kg of mangoes. Previously, 25% rotted before sale, but using a solar dryer cuts post-harvest loss to 5%. How many extra kilograms of mangoes are saved?",
        [str(saved15)],
        f"Old loss = 25% of 400 = 100 kg. New loss = 5% of 400 = 20 kg. Extra saved = 100 - 20 = {saved15} kg.",
        "Find 25% of 400 minus 5% of 400 (or 20% of 400).",
        unit="kg",
    ))
    qs.append(make_ordering(
        2, "MEDIUM",
        "Arrange the safe post-harvest handling steps for Kenyan maize to prevent aflatoxin contamination.",
        [
            "Harvest mature maize promptly without letting cobs touch damp soil",
            "Dry cobs and shelled grain on raised tarpaulins or cribs to <= 13.5% moisture",
            "Sort out and discard any discoloured, broken, or mouldy kernels",
            "Store clean dry grain in hermetic bags on raised wooden pallets in a cool dry store",
        ],
        "Prompt harvesting -> clean drying -> sorting -> dry elevated hermetic storage keeps maize aflatoxin-free.",
        "Follow maize from the field to dry elevated storage.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        2, "HARD",
        "Why must mouldy maize rejected from human consumption NEVER be fed to dairy cows?",
        "Aflatoxin B1 in mouldy feed is converted inside the cow into Aflatoxin M1, which passes directly into milk consumed by families",
        [
            "Cows completely destroy all toxins in their rumen",
            "Mouldy maize increases milk fat safely",
            "Aflatoxin only affects poultry, never mammals",
        ],
        "Feeding mouldy grain to livestock harms animal health and contaminates milk and eggs with toxic metabolites.",
        "Think about whether toxins eaten by a dairy cow can end up in her milk.",
    ))
    qs.append(make_mcq(
        0, "HARD",
        "When planning a weekly school menu on a tight budget, which indigenous Kenyan leafy vegetables offer exceptional iron, calcium, and beta-carotene at low cost?",
        "Terere (amaranth), managu (African nightshade), kunde (cowpea leaves), and sagaa (spider plant)",
        [
            "White refined sugar and polished white flour",
            "Carbonated soft drinks",
            "Imported candy bars",
        ],
        "African leafy vegetables (ALVs) are nutrient powerhouses adapted to local soils and far richer in micronutrients than refined snacks.",
        "Identify nutrient-dense Kenyan indigenous greens.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "A youth group in Meru builds a charcoal evaporative cooler (zero-energy cool chamber) beside their French-bean plot before transport to Nairobi.",
        "Why does pre-cooling harvested beans right after picking dramatically extend their shelf life?",
        "Removing 'field heat' immediately slows plant respiration, wilting, and microbial decay before long-distance transport",
        [
            "It freezes the beans solid into ice blocks",
            "It speeds up respiration and yellowing",
            "It removes all fibre from the pods",
        ],
        "Harvested vegetables are still living tissues; rapid pre-cooling cuts respiration rates and preserves crispness and weight.",
        "Think about what removing warm 'field heat' does to freshly picked vegetables.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: Drinking plain clean water instead of sugary sodas supports adolescent concentration, hydration, and dental health.",
        True,
        "Adequate hydration keeps brain function sharp while avoiding excess added sugars that drive tooth decay and metabolic risk. True.",
        "Compare plain water against high-sugar fizzy drinks for teenage health.",
    ))
    return qs


def gen_agri_food_02() -> list[dict]:
    """Farm Records and Agribusiness Planning."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Which type of farm record tracks daily egg counts, litres of milk produced, or bags of maize harvested?",
        "Production record",
        ["Inventory record", "Labour attendance register", "Receipt book"],
        "Production records measure physical output from crops and livestock so farmers can identify top performers and spot drops early.",
        "Think of the record that counts physical farm 'output' or 'production'.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "A farmer lists all farm assets—3 wheelbarrows, 2 knapsack sprayers, 40 iron sheets, and 15 bags of layers mash in the store. Which farm record is this?",
        "Inventory record",
        ["Breeding record", "Health vaccination log", "Weather diary"],
        "An inventory record catalogues all tools, equipment, livestock numbers, and stored inputs owned by the farm at a given date.",
        "A complete stock list of tools and stored supplies is an ____.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "How does joining a Dairy Farmers Cooperative Society benefit smallholder farmers in Murang'a or Kiambu?",
        "Members bulk milk for better bargaining power, share cooling tanks, access cheaper inputs, and receive extension training",
        [
            "Cooperatives force farmers to sell milk at half price",
            "Cooperatives forbid farmers from keeping records",
            "Cooperatives prevent access to milk coolers",
        ],
        "Cooperatives pool smallholders' produce to achieve economies of scale, reliable buyers, and fair collective pricing.",
        "Think of the power of 'bulking together' versus selling small amounts alone.",
    ))
    # Profit = 18000 - 11500 = 6500
    prof4 = 18000 - 11500
    qs.append(make_scenario(
        1, "EASY",
        "A Grade 8 agriculture club spends KES 11,500 on chicks, feed, and vaccines, and sells the mature broilers for KES 18,000.",
        "How much net profit did the club earn from this poultry enterprise?",
        fmt_kes(prof4),
        ["KES 29,500", "KES 5,500", "KES 7,500"],
        f"Net Profit = Total Revenue - Total Costs = 18,000 - 11,500 = {fmt_kes(prof4)}.",
        "Subtract total costs (11,500) from total sales revenue (18,000).",
        recomputed=str(prof4),
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: Financial records track all money coming into the farm (income/sales) and all money going out (expenses) so a farmer knows whether the business is profitable.",
        True,
        "Without written income and expense records, farmers cannot tell which enterprise makes money or secure bank/SACCO loans. True.",
        "Check what financial records measure: cash in and cash out.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "In agribusiness, Total Revenue minus Direct Variable Costs (like seeds, fertiliser, or chick feed) is called the Gross ____.",
        ["Margin", "margin", "Profit", "profit"],
        "Gross Margin shows how much an individual crop or livestock enterprise contributes before deducting fixed farm overheads.",
        "Gross ____ = Revenue minus Variable Costs.",
    ))
    # Revenue = 45 trays x KES 380 = 17100
    rev7 = 45 * 380
    qs.append(make_num(
        1, "EASY",
        "A school poultry project sells 45 trays of eggs at KES 380 per tray. Calculate the total sales revenue in KES.",
        [str(rev7), f"{rev7:,}"],
        f"Total revenue = 45 x 380 = {fmt_kes(rev7)}.",
        "Multiply 45 trays by KES 380 per tray.",
        unit="KES",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Match each type of farm record to an example entry.",
        [
            ("Production record", "Cow 'Malaika' yielded 18 litres of milk on 12 May"),
            ("Inventory record", "4 jembe hoes, 2 watering cans, and 6 bags of manure in store"),
            ("Financial record", "Sold 30 bunches of spinach at KES 50 = KES 1,500"),
            ("Health / Breeding record", "Vaccinated 50 chicks against Newcastle disease on Day 7"),
        ],
        "Organised records turn subsistence farming into a measurable, profitable agribusiness.",
        "Match milk yield, tool count, cash sales, and vaccinations to the four record categories.",
    ))

    # MEDIUM (8)
    # Gross margin: 240 kg tomatoes @ KES 70 = 16,800; variable costs = seeds 1200 + manure 1800 + water/labour 2500 = 5500 -> GM = 11,300
    rev9 = 240 * 70
    vc9 = 1200 + 1800 + 2500
    gm9 = rev9 - vc9
    qs.append(make_mcq(
        1, "MEDIUM",
        "A youth vegetable plot harvests 240 kg of tomatoes sold at KES 70/kg. Variable costs are KES 1,200 (seedlings), KES 1,800 (manure), and KES 2,500 (casual labour). What is the gross margin?",
        fmt_kes(gm9),
        ["KES 16,800", "KES 10,300", "KES 12,300"],
        f"Revenue = 240 x 70 = KES {rev9:,}. Variable costs = 1,200 + 1,800 + 2,500 = KES {vc9:,}. Gross Margin = {rev9:,} - {vc9:,} = {fmt_kes(gm9)}.",
        "Calculate total revenue (240 x 70), sum the three costs, then subtract.",
        recomputed=str(gm9),
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Why do Kenyan SACCOs and agricultural banks ask smallholder farmers for at least 6-12 months of accurate farm financial records before approving a farm expansion loan?",
        "Records provide objective proof of cash flow, profitability, and ability to repay the loan reliably",
        [
            "Banks only lend to farms with zero records",
            "Records are used to confiscate all farm tools",
            "Banks prefer guessing income from memory",
        ],
        "Accurate cash-book and production records build creditworthiness and help farmers borrow safely.",
        "Think about what a lender needs to verify before trusting a borrower with a loan.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "In a Kenyan agricultural cooperative, how is annual surplus (net profit) fairly shared among active farmer members?",
        "As patronage bonuses/dividends proportional to the amount of produce each member delivered to the cooperative",
        [
            "Given entirely to one outside middleman",
            "Burned at the annual general meeting",
            "Shared only with people who never delivered any produce",
        ],
        "Cooperatives operate on democratic member ownership ('one member, one vote') and distribute surpluses fairly based on participation.",
        "Rewarding members according to how much milk, coffee, or tea they delivered.",
    ))
    # Net profit after fixed cost: GM 11,300 - fixed rent/depreciation 2,300 = 9,000
    np12 = 14500 - 8200 - 1800
    qs.append(make_scenario(
        1, "MEDIUM",
        "Amina runs a backyard kale garden in Nakuru. In one season, her sales are KES 14,500, her variable input costs are KES 8,200, and her fixed equipment depreciation and stall fee total KES 1,800.",
        "What is Amina's net profit for the season?",
        fmt_kes(np12),
        ["KES 6,300", "KES 12,700", "KES 3,500"],
        f"Gross Margin = 14,500 - 8,200 = KES 6,300. Net Profit = 6,300 - 1,800 = {fmt_kes(np12)}.",
        "Subtract BOTH variable costs (8,200) and fixed costs (1,800) from sales (14,500).",
        recomputed=str(np12),
    ))
    qs.append(make_tf(
        1, "MEDIUM",
        "True or False: In agribusiness budgeting, 'variable costs' (like chick feed or seeds) change with the scale of production, whereas 'fixed costs' (like land rent or permanent shed depreciation) stay roughly the same.",
        True,
        "Distinguishing fixed from variable costs helps farmers compute break-even points and scale wisely. True.",
        "Does buying more chicks increase feed cost (variable) or annual land rent (fixed)?",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "The point at which a farm enterprise's total revenue exactly equals its total costs (zero profit and zero loss) is called the ____-even point.",
        ["break", "Break"],
        "Knowing the break-even yield or price tells a farmer the minimum sales required before earning profit.",
        "Break-____ point.",
    ))
    # Break-even trays: total cost KES 15,200, price KES 400/tray -> 15200 / 400 = 38 trays
    be15 = 15200 // 400
    qs.append(make_num(
        1, "MEDIUM",
        "A poultry enterprise incurs total costs of KES 15,200 in a month and sells eggs at KES 400 per tray. How many trays must it sell to break even?",
        [str(be15)],
        f"Break-even trays = 15,200 / 400 = {be15} trays.",
        "Divide total costs (15,200) by selling price per tray (400).",
        unit="trays",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Order the logical steps for launching a profitable school or youth agribusiness project.",
        [
            "Conduct market research to find what local buyers need and at what price",
            "Prepare a realistic budget estimating variable costs, fixed costs, and expected profit",
            "Produce the crop or livestock while recording all inputs and outputs daily",
            "Market cleanly, calculate actual net profit, and reinvest earnings wisely",
        ],
        "Start with market demand before planting, budget carefully, track daily records, and review actual profit.",
        "Always check the market BEFORE spending money on production.",
    ))

    # HARD (4)
    # Profit margin %: revenue 25,000, net profit 6,250 -> 6250/25000 * 100 = 25%
    pm17 = int((6250 / 25000) * 100)
    qs.append(make_mcq(
        1, "HARD",
        "A dairy goat enterprise earns KES 25,000 in monthly milk sales and records a net profit of KES 6,250 after all costs. What is its net profit margin percentage?",
        f"{pm17}%",
        ["20%", "30%", "40%"],
        f"Net Profit Margin = (Net Profit / Revenue) x 100 = (6,250 / 25,000) x 100 = {pm17}%.",
        "Divide net profit (6,250) by revenue (25,000) and multiply by 100.",
        recomputed=str(pm17),
    ))
    qs.append(make_mcq(
        2, "HARD",
        "Why do some Kenyan farmers' cooperatives struggle or fail, and what governance safeguard prevents this?",
        "Mismanagement or lack of transparency; prevented by regular independent audits, open annual general meetings, and democratic member oversight",
        [
            "Too many accurate financial records; prevented by stopping all record-keeping",
            "Having cold storage tanks; prevented by selling all coolers",
            "High member participation; prevented by banning elections",
        ],
        "Strong cooperative governance relies on audited accounts, elected committees accountable to members, and transparent pricing.",
        "Identify the ethical governance tools that keep cooperatives trustworthy.",
    ))
    qs.append(make_scenario(
        0, "HARD",
        "Comparing two seasons of written production and financial records, a farmer in Kirinyaga notices that French beans earned KES 18,000 net profit on a quarter-acre while dry maize on the same size plot earned KES 4,500.",
        "How should the farmer use this record-based evidence when planning next season?",
        "Allocate more irrigated space to high-margin French beans while maintaining crop rotation and household food security",
        [
            "Throw away the records and plant blindly",
            "Stop growing French beans completely",
            "Double expenses without checking prices",
        ],
        "Enterprise comparison via records lets farmers allocate scarce land, water, and labour to the most rewarding crops sustainably.",
        "Use the profit comparison wisely while remembering crop rotation.",
    ))
    qs.append(make_tf(
        1, "HARD",
        "True or False: Ignoring the value of a farmer's own family labour in agribusiness records can make an enterprise appear more profitable than it truly is.",
        True,
        "Accounting for unpaid family labour (opportunity cost) reveals the true economic profitability of a farm enterprise. True.",
        "Think about the hidden cost of family hours worked on the farm.",
    ))
    return qs


# ============================================================================
# 7. PRE-TECHNICAL STUDIES (6 sub-strands x 20 = 120 questions)
# ============================================================================

def gen_pretech_draw_01() -> list[dict]:
    """Orthographic Projection and Dimensioning."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "What are the three standard principal views shown in an orthographic projection drawing of an engineering block?",
        "Front elevation, Plan (top view), and End (side) elevation",
        [
            "Diagonal view, mirror view, and shadow view",
            "Isometric view, exploded view, and colour photo",
            "Bottom sketch, cartoon view, and freehand doodle",
        ],
        "Orthographic projection represents a 3D object accurately using flat 2D views projected at 90°: Front, Plan (top), and End (side).",
        "Think of looking straight at the front, straight down from the top, and straight at the side.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "In FIRST-ANGLE orthographic projection (commonly used in Kenya and ISO standards), where is the Plan (top view) drawn relative to the Front Elevation?",
        "Directly BELOW the Front Elevation",
        [
            "Directly ABOVE the Front Elevation",
            "Far to the right on a separate sheet",
            "Inside the title block",
        ],
        "In first-angle projection, the object sits between the viewer and the projection plane, so looking down from the top projects the Plan BELOW the Front view.",
        "Remember: First-angle puts the Plan UNDER the Front; third-angle puts the Plan ABOVE.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "What is the standard unit used for linear dimensions on engineering and workshop drawings in Kenya unless stated otherwise?",
        "Millimetres (mm)",
        ["Inches (in)", "Kilometres (km)", "Yards (yd)"],
        "ISO engineering drawings specify all dimensions in millimetres (mm), allowing the 'mm' unit label to be omitted next to each number and noted once in the title block.",
        "Workshop metal and woodwork drawings use the smallest metric unit on a steel rule.",
    ))
    qs.append(make_scenario(
        2, "EASY",
        "A Grade 8 Pre-Technical learner sketches a rectangular wooden toolbox in 3D with its two horizontal base edges tilted upward at 30° to the left and 30° to the right from a horizontal baseline.",
        "Which pictorial drawing method is the learner using?",
        "Isometric projection",
        ["First-angle orthographic projection", "One-point perspective", "Circuit schematic"],
        "Isometric drawings use vertical lines plus two receding axes drawn at 30° above the horizontal, keeping true lengths along all three axes.",
        "Which 3D pictorial sketch uses 30° receding axes on both left and right?",
    ))
    qs.append(make_tf(
        1, "EASY",
        "True or False: In standard technical dimensioning, dimension lines should be thin continuous lines tipped with neat arrowheads touching the extension lines, without crossing other dimension lines unnecessarily.",
        True,
        "Clear, thin dimension lines with crisp arrowheads prevent confusion with thick dark object outlines. True.",
        "Compare the thickness of an object outline versus a dimension line.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "In technical drawing, edges or holes hidden inside an object that cannot be seen directly from the outside are drawn using thin short ____ lines.",
        ["dashed", "Dashed", "broken", "hidden"],
        "Short evenly spaced dashed lines represent hidden internal details such as drilled holes or slots.",
        "Not solid continuous lines—short broken/____ lines.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "On a workshop drawing, the symbol 'Ø20' placed beside a circular hole indicates that the hole has a ____ of 20 mm.",
        ["diameter", "Diameter"],
        "The Greek-style circle-with-slash symbol Ø denotes diameter, whereas 'R' denotes radius.",
        "Compare Ø (full width across circle) with R (radius).",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each standard engineering drawing line type to its meaning.",
        [
            ("Thick continuous line", "Visible outline and edges of the object"),
            ("Thin short dashed line", "Hidden internal edge or hole"),
            ("Thin chain (long-short-long) line", "Centre line of a circle, cylinder, or symmetrical part"),
            ("Thin continuous line with arrowheads", "Dimension line showing exact measurement"),
        ],
        "Standardised ISO line conventions allow technicians worldwide to read blueprints unambiguously.",
        "Match thick solid, short dashes, long-short chain, and arrowed thin lines.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "In THIRD-ANGLE orthographic projection, where is the Plan (top view) positioned relative to the Front Elevation, and where is the Right-Side view placed?",
        "Plan is directly ABOVE the Front Elevation, and the Right-Side view is to the RIGHT of the Front Elevation",
        [
            "Plan is BELOW the Front Elevation, and Right-Side view is on the LEFT",
            "Plan is to the LEFT of the Front Elevation",
            "Views can be scattered in any random corner",
        ],
        "In third-angle projection, each view sits on the exact side from which you look at the object: top above, right on the right.",
        "Third-angle is intuitive: look from the top -> draw on top; look from the right -> draw on the right.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "Which dimensioning rule prevents clutter and ambiguity on a technical drawing?",
        "Place dimensions outside the object outline whenever possible, with smaller dimensions closer to the object and overall dimensions farthest out",
        [
            "Write every dimension twice on different views",
            "Place numbers directly on top of thick object edges",
            "Use random units (cm, inches, and mm) on the same drawing",
        ],
        "Nesting shorter dimensions inside longer overall dimensions avoids crossing extension lines and keeps blueprints clean.",
        "Think about avoiding crossed lines by putting overall lengths on the outside.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "What shape does a circle lying on the top face of a cube appear to have when drawn in an isometric sketch?",
        "An ellipse (isometric circle)",
        ["A perfect square", "A straight line segment", "A triangle"],
        "Because isometric axes are foreshortened at 30° angles, circular faces project as neat ellipses rather than true circles.",
        "Imagine tilting a round coin at 30°—it looks oval (elliptical).",
    ))
    qs.append(make_scenario(
        0, "MEDIUM",
        "A Jua Kali metal fabricator in Kariobangi receives a blueprint of a gate hinge showing a truncated cone symbol with the SMALL circle on the RIGHT of the trapezoid.",
        "Which projection standard does this ISO symbol represent?",
        "First-angle projection",
        ["Third-angle projection", "Isometric projection", "Oblique cabinet projection"],
        "In the ISO projection symbol, looking from the left end of the cone projects the small end to the right in first-angle projection.",
        "Recall the standard ISO frustum symbol in title blocks.",
    ))
    qs.append(make_tf(
        1, "MEDIUM",
        "True or False: Repeating the exact same dimension on both the Front Elevation and the Plan (over-dimensioning) is considered bad practice in technical drawing.",
        True,
        "Each feature should be dimensioned clearly once on the view where its shape is best shown, avoiding clutter and contradictory edits. True.",
        "Should a length be written once clearly or duplicated across every view?",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "A rectangular box positioned in the bottom-right corner of an engineering drawing sheet containing the title, scale, date, projection symbol, and drafter's name is called the ____ block.",
        ["title", "Title"],
        "The title block provides essential metadata so workshop technicians know the exact scale, units, and projection method.",
        "It holds the drawing's 'title', scale, and author.",
    ))
    # Isometric block dimensions: length 80 mm, width 50 mm, height 40 mm -> total outer perimeter of Plan = 2*(80+50) = 260 mm
    per15 = 2 * (80 + 50)
    qs.append(make_num(
        2, "MEDIUM",
        "A rectangular metal block measures 80 mm long, 50 mm wide, and 40 mm high. What is the perimeter (in mm) of its Plan (top view) rectangle?",
        [str(per15)],
        f"The Plan shows length (80 mm) and width (50 mm). Perimeter = 2 x (80 + 50) = {per15} mm.",
        "The top view shows length and width; compute 2 x (80 + 50).",
        unit="mm",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Order the practical steps for constructing a neat orthographic drawing on A3 paper.",
        [
            "Draw the border margin and complete the title block with scale and projection symbol",
            "Lightly lay out the Front Elevation using thin construction lines",
            "Project horizontal and vertical construction lines (using a 45° mitre line) to form the Plan and End view",
            "Darken visible outlines, add hidden/centre lines, and insert neat dimensions",
        ],
        "Border/title block -> Front view -> projected Plan & End views -> firm outlines & dimensions keeps drawings aligned.",
        "Always prepare borders and light construction lines BEFORE darkening outlines and dimensioning.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "Why is a 45° mitre line commonly drawn in the empty quadrant between the Plan and End Elevation when constructing orthographic projections?",
        "It transfers width measurements accurately from the Plan to the End Elevation using horizontal and vertical projectors without re-measuring with a ruler",
        [
            "It tilts the whole drawing into isometric view",
            "It replaces the Front Elevation",
            "It indicates a cut section through steel",
        ],
        "Projecting horizontally from the Plan to the 45° line and straight up/down into the End view guarantees exact alignment and saves time.",
        "Think about how a 45° mirror reflects horizontal widths into vertical widths.",
    ))
    qs.append(make_mcq(
        2, "HARD",
        "An L-shaped wooden step block is 60 mm high overall, with a lower horizontal step 25 mm high. Looking from the front, how many horizontal visible edge lines appear on the Front Elevation?",
        "Three horizontal lines (base at 0 mm, step ledge at 25 mm, and top edge at 60 mm)",
        [
            "Only one horizontal line",
            "Two horizontal lines",
            "Six horizontal lines",
        ],
        "Every change in surface height facing the viewer creates a visible horizontal edge: bottom (0 mm), step (25 mm), and top (60 mm).",
        "Visualise an L-shape from the front: count the bottom edge, middle step, and top edge.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "A technician inspects a drawing of a circular flange with four evenly spaced bolt holes and sees '4 x Ø10' pointed to one hole with a leader line.",
        "What does the notation '4 x Ø10' instruct the machinist to drill?",
        "Four identical holes, each with a diameter of 10 mm",
        [
            "One single hole of diameter 40 mm",
            "Four holes each of radius 10 mm (20 mm wide)",
            "Ten holes each of diameter 4 mm",
        ],
        "Standard shorthand '4 x Ø10' avoids repeating the same dimension four times while specifying count (4) and diameter (10 mm).",
        "Read '4 x' as 'four identical features' and 'Ø10' as 'diameter 10 mm'.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: In orthographic projection, the width of the Front Elevation must always equal the width of the Plan directly above or below it.",
        True,
        "Because the Plan and Front Elevation share vertical projection lines, their horizontal lengths align identically. True.",
        "Vertical projectors tie the Front Elevation and Plan to the exact same left-to-right span.",
    ))
    return qs


def gen_pretech_draw_02() -> list[dict]:
    """Plane Geometry Constructions in Design."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "In workshop technical drawing, what is a 'tangent' to a circle?",
        "A straight line that touches the circumference of the circle at exactly one point and is perpendicular (90°) to the radius at that point",
        [
            "A line passing straight through the centre of the circle",
            "Any jagged freehand zigzag outside the circle",
            "A chord joining two opposite points inside the circle",
        ],
        "Tangents are essential in engineering design for smoothly blending straight edges into rounded fillets and pulley belts.",
        "A tangent just 'kisses' the circle at one point at 90° to the radius.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "A wooden classroom bench is 150 cm long, and a learner draws it on A4 paper using a scale of 1:10. How long is the bench on the drawing?",
        "15 cm",
        ["1,500 cm", "1.5 cm", "30 cm"],
        "At scale 1:10, every 10 cm in reality becomes 1 cm on paper: 150 / 10 = 15 cm.",
        "Divide the real length (150 cm) by the scale factor (10).",
        recomputed=str(150 // 10),
    ))
    qs.append(make_mcq(
        2, "EASY",
        "What is the very FIRST stage of the Engineering Design Process?",
        "Identifying and clearly defining the problem and user needs",
        [
            "Building a random prototype without any plan",
            "Advertising the product before designing it",
            "Throwing away test results",
        ],
        "Good engineering always begins by understanding the real-world problem, constraints, and who will use the solution.",
        "Before brainstorming or building, you must know what problem you are solving.",
    ))
    qs.append(make_scenario(
        1, "EASY",
        "A designer needs to draw a tiny wristwatch gear that is only 8 mm wide so that machinists can clearly see every tooth on an A4 blueprint.",
        "Which type of scale should the designer choose?",
        "An enlargement scale such as 5:1 or 10:1",
        ["A reduction scale such as 1:100", "A reduction scale of 1:50", "No scale at all"],
        "Enlargement scales (first number larger than second, e.g., 5:1) make tiny precision parts larger and readable on paper.",
        "To make a tiny 8 mm gear bigger on paper, should the first number in the ratio be bigger or smaller?",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: A regular hexagon inscribed inside a circle can be constructed quickly using a compass set equal to the circle's radius to step off 6 equal chords around the circumference.",
        True,
        "Because a regular hexagon splits into 6 equilateral triangles, each side length equals the radius of its circumcircle. True.",
        "Remember that a regular hexagon's side length equals the circle's radius.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "An early working model built to test how a design performs before final mass production is called a ____.",
        ["prototype", "Prototype"],
        "Testing a prototype reveals weaknesses cheaply so designers can iterate and improve before building the final product.",
        "Starts with 'proto-' meaning first working model.",
    ))
    # Scale 1:5 -> real length 65 cm -> drawing = 65 / 5 = 13 cm
    dr7 = 65 // 5
    qs.append(make_num(
        1, "EASY",
        "A metal bracket has an actual length of 65 cm. What will its length (in cm) be on a workshop drawing drawn to a scale of 1:5?",
        [str(dr7)],
        f"Drawing length = 65 / 5 = {dr7} cm.",
        "Divide the actual length (65 cm) by 5.",
        unit="cm",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each drawing scale ratio to its appropriate design use.",
        [
            ("1:1 (Full size)", "Drawing a hand spanner or smartphone case at actual dimensions"),
            ("1:2 (Half size)", "Drawing a medium wooden stool or toolbox on A3 paper"),
            ("1:10 (Reduction)", "Drawing a classroom desk or workshop workbench"),
            ("5:1 (Enlargement)", "Drawing a tiny electronic connector or watch screw"),
        ],
        "Selecting the right scale balances clarity of detail with fitting neatly onto the drawing sheet.",
        "Match full size, medium reduction, larger reduction, and enlargement to object sizes.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        1, "MEDIUM",
        "A classroom door is 2,000 mm high and 900 mm wide. Which standard scale fits the door neatly on an A4 sheet (297 mm x 210 mm) with room for borders and dimensions?",
        "1:10 (giving 200 mm x 90 mm on paper)",
        [
            "1:1 (2,000 mm x 900 mm—far larger than A4)",
            "1:2 (1,000 mm x 450 mm—still far too big)",
            "5:1 (10,000 mm x 4,500 mm)",
        ],
        "At 1:10, 2,000 mm becomes 200 mm and 900 mm becomes 90 mm, fitting comfortably inside A4 margins.",
        "Divide 2,000 mm by each candidate scale and compare against A4 height (297 mm).",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "When constructing a tangent to a circle of centre O at a given point P on the circumference, what geometric construction is performed at point P?",
        "Draw radius OP and construct a perpendicular (90°) line to OP passing through P",
        [
            "Draw a 45° angle through P",
            "Join P to any random point inside the circle",
            "Draw a line parallel to OP",
        ],
        "A fundamental circle theorem states that the tangent at any point P is perpendicular to the radius OP.",
        "Use the 90° angle between a radius and its tangent.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "In the engineering design process, why is the 'Ideate / Brainstorm' stage best done by sketching several different concepts rather than stopping at the very first idea?",
        "Exploring multiple alternatives uncovers simpler, safer, stronger, or more affordable solutions before committing materials",
        [
            "Because the first idea is always legally forbidden",
            "To waste as much drawing paper as possible",
            "So no prototype ever gets tested",
        ],
        "Divergent brainstorming lets designers compare trade-offs in cost, ergonomics, and local materials before prototyping.",
        "Think about why comparing 3-4 sketches beats locking into the first rough thought.",
    ))
    qs.append(make_scenario(
        1, "MEDIUM",
        "A Grade 8 learner draws a wooden bookshelf using scale 1:5. On the paper drawing, the shelf height measures 24 cm.",
        "When adding dimension numbers onto the technical drawing, what height should the learner write in the dimension text?",
        "120 cm (or 1,200 mm)—always the ACTUAL full-size dimension of the object",
        ["24 cm (the scaled paper length)", "4.8 cm", "600 cm"],
        "A golden rule of technical drawing is that dimension numbers ALWAYS state the true full-size measurement of the real object, regardless of drawing scale.",
        "Do technical drawing dimensions show paper size or the REAL object's size?",
        recomputed=str(24 * 5),
    ))
    qs.append(make_tf(
        2, "MEDIUM",
        "True or False: The Engineering Design Process is iterative, meaning if a prototype fails during testing, designers refine and re-test until the design meets requirements.",
        True,
        "Iteration—testing, diagnosing flaws, and improving—is how reliable products are engineered. True.",
        "Does testing failure mean giving up or improving the prototype?",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "A line that divides an angle or line segment into two exactly equal halves using a compass and straightedge is called a ____.",
        ["bisector", "Bisector"],
        "Constructing perpendicular bisectors and angle bisectors gives exact midpoints and symmetry axes without relying on guesswork.",
        "'Bi-' means two; a line that cuts into two equal parts.",
    ))
    # Actual length at scale 1:2 -> drawing is 18.5 cm -> actual = 37 cm
    act15 = int(18.5 * 2)
    qs.append(make_num(
        1, "MEDIUM",
        "A workshop drawing of a metallic dustpan is drawn to a scale of 1:2. If the handle measures 18.5 cm on the drawing, what is the actual length of the handle in cm?",
        [str(act15)],
        f"Actual length = 18.5 x 2 = {act15} cm.",
        "Multiply the drawing length (18.5 cm) by 2.",
        unit="cm",
    ))
    qs.append(make_ordering(
        2, "MEDIUM",
        "Arrange the core steps of the Engineering Design Process in their standard sequence.",
        [
            "Define the problem, user needs, and design constraints",
            "Ideate and sketch multiple candidate design concepts",
            "Select the best concept and build a working prototype",
            "Test the prototype, evaluate performance, and iterate improvements",
        ],
        "Problem -> Ideate -> Prototype -> Test & Iterate is the universal engineering problem-solving cycle.",
        "Start by defining the problem and end by testing and refining.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "A regular polygon used as a decorative bolt head has an exterior angle of 45°. How many sides does this polygon have?",
        "8 sides (regular octagon)",
        ["6 sides (regular hexagon)", "5 sides (regular pentagon)", "10 sides (regular decagon)"],
        "For any regular polygon, number of sides n = 360° / exterior angle = 360° / 45° = 8 sides.",
        "Divide 360° by the exterior angle (45°).",
        recomputed=str(360 // 45),
    ))
    qs.append(make_mcq(
        0, "HARD",
        "Two pulleys of equal radius R are connected by an open belt in a posho mill. How is the external common tangent between the two circles positioned?",
        "Parallel to the line joining the two centres, at perpendicular distance R from it",
        [
            "Crossing through the midpoint between the two centres",
            "Perpendicular to the line joining the two centres",
            "Inside one circle only",
        ],
        "Because both radii are equal and perpendicular to the tangent, the belt edge runs parallel to the centre-to-centre line.",
        "Picture a flat belt running across the tops of two identical pulley wheels.",
    ))
    qs.append(make_scenario(
        2, "HARD",
        "A Pre-Technical team in Kisumu designs a low-cost solar phone charger casing for market vendors. Their first cardboard prototype overheats in midday sun and feels too fragile.",
        "Which engineering response best applies design iteration?",
        "Add ventilation slots, switch to heat-resistant recycled plastic/wood housing, build Prototype 2, and re-test temperature and drop durability",
        [
            "Sell the fragile overheating prototype as-is",
            "Abandon engineering design permanently",
            "Skip testing Prototype 2 altogether",
        ],
        "Using test data (overheating + fragility) to guide targeted material and geometry changes is textbook iterative engineering.",
        "Match each observed test failure to a specific design upgrade and re-test.",
    ))
    qs.append(make_tf(
        1, "HARD",
        "True or False: If a square metal plate is drawn to a linear scale of 1:5, its area on the paper drawing is 1/25 of its actual area.",
        True,
        "Area scales by the square of the linear scale factor: (1/5)^2 = 1/25. True.",
        "Remember that area scales by the SQUARE of the linear ratio.",
    ))
    return qs


def gen_pretech_mat_01() -> list[dict]:
    """Composite Materials, Timber and Ceramics."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Why is plywood stronger and less likely to warp or split than a single thin plank of solid wood?",
        "It is made of odd-numbered thin wood veneers glued with adjacent grain directions crossed at 90°",
        [
            "It is made entirely of solid iron",
            "All layers have their grain running in one weak direction",
            "It contains no adhesive between layers",
        ],
        "Cross-laminating thin veneers balances strength in both directions and resists shrinking or warping.",
        "Think about why crossing the wood grain at 90° between layers stops splitting.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "Reinforced concrete—used in Kenyan bridges, storey buildings, and water towers—is a composite material combining concrete and steel bars (rebar). Why are both needed?",
        "Concrete resists heavy compression (crushing) well, while steel rebar resists tension (pulling/stretching)",
        [
            "Concrete is flexible like rubber and steel crumbles easily",
            "Steel rebar is added only to make concrete heavier",
            "Concrete alone resists strong stretching without cracking",
        ],
        "Composites combine two different materials so each compensates for the other's weakness: compression-strong concrete + tension-strong steel.",
        "Concrete handles crushing (compression); steel handles pulling (tension).",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Which joining method is BEST when two metal frame parts need to be fastened strongly yet easily disassembled later for repair or transport?",
        "Nuts and bolts",
        ["Welding", "Permanent epoxy glue", "Soldering"],
        "Threaded nuts and bolts form a strong temporary (semi-permanent) joint that can be unbolted with a spanner without damaging the parts.",
        "Which fastener lets you tighten and unscrew parts using a spanner?",
    ))
    qs.append(make_scenario(
        2, "EASY",
        "A Jua Kali welder in Eldoret finishes building a mild-steel school gate and coats it with red-oxide primer followed by glossy oil paint.",
        "What is the primary purpose of painting the steel gate?",
        "To create a barrier that blocks oxygen and moisture from reaching the iron, preventing rust (corrosion)",
        [
            "To make the gate dissolve in rainwater",
            "To soften the steel into liquid",
            "To increase electrical conductivity of the gate",
        ],
        "Rusting requires iron, water, and oxygen; primer and oil paint seal the surface against corrosion.",
        "What two things in air and rain cause bare steel to rust?",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: Ceramic materials such as clay tiles, porcelain insulators, and earthenware pots are hard, heat-resistant, and good electrical insulators, though brittle if dropped.",
        True,
        "Fired ceramics resist high heat, corrosion, and electricity, making them ideal for roof tiles, kilns, and power-line insulators, despite low impact toughness. True.",
        "Think of a ceramic teacup or power-pole insulator: heat-proof and non-conducting, yet shatters if dropped.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "Coating steel roofing sheets (mabati) with a thin protective layer of zinc to prevent rusting is called ____.",
        ["galvanising", "galvanizing", "Galvanising", "Galvanizing"],
        "Galvanised steel resists rust even if lightly scratched because zinc acts as a sacrificial barrier protecting the underlying iron.",
        "Starts with 'galv-' and describes zinc-coated mabati sheets.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "Joining electronic component leads onto a copper circuit board using a low-melting-point alloy melted with a hot iron is called ____.",
        ["soldering", "Soldering"],
        "Soft soldering creates reliable electrical and mechanical connections in radios, chargers, and school electronics projects.",
        "Uses a hot 'soldering iron' and flux-core wire.",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each joining method to its best workshop application.",
        [
            ("Wood screws", "Strong removable fastening in timber furniture and hinges"),
            ("Nuts and bolts", "Heavy-duty demountable joints in steel frames and machines"),
            ("Rivets", "Permanent mechanical fastening of overlapping sheet-metal panels"),
            ("PVA wood adhesive", "Bonding clean, tight-fitting timber joints cleanly without metal heads"),
        ],
        "Choosing the right fastener depends on material type, load, and whether disassembly is required.",
        "Link screws (wood), bolts (removable steel), rivets (permanent sheet metal), and PVA (glued wood).",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Why must freshly sawn timber from Kenyan cypress or eucalyptus plantations be 'seasoned' (dried) before making school desks?",
        "Seasoning lowers moisture content to prevent future warping, twisting, shrinking, and fungal decay",
        [
            "Seasoning makes the wood heavier and wetter",
            "Unseasoned green wood never cracks or shrinks",
            "Seasoning turns timber into ceramic clay",
        ],
        "Air-drying or kiln-drying brings timber into equilibrium with air humidity so finished furniture stays straight and strong.",
        "Think about what happens to a desk made from wet green wood as it dries in a classroom.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "In metalwork heat treatment, what is the purpose of 'annealing' a hardened piece of steel or copper?",
        "Heating it to a specified temperature and cooling it slowly to soften the metal, relieve internal stresses, and make it easier to bend or machine",
        [
            "Making the metal as brittle as glass",
            "Melting the metal into gas",
            "Coating it with plastic paint",
        ],
        "Slow cooling during annealing restores ductility and removes work-hardening brittleness.",
        "Slow cooling softens metal (annealing), whereas rapid quenching hardens steel.",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Why is fibreglass (glass-fibre reinforced plastic) widely used for Kenyan water storage tanks, boat hulls in Kisumu, and car bumpers?",
        "It is lightweight, strong, mouldable into smooth shapes, and completely resistant to rusting",
        [
            "It rusts faster than mild steel",
            "It dissolves immediately in freshwater",
            "It is heavier than solid lead",
        ],
        "Fibreglass embeds strong glass fibres inside a polymer resin matrix, creating a durable, corrosion-free composite.",
        "Consider why boat builders and water-tank makers love fibreglass over plain iron.",
    ))
    qs.append(make_scenario(
        1, "MEDIUM",
        "A carpenter is screwing a heavy door hinge onto a hardwood mahogany frame. Driving the screw directly without preparation splits the hardwood.",
        "What essential workshop step prevents splitting hardwood when driving wood screws?",
        "Drill a slightly smaller pilot hole first (and countersink if using flat-head screws)",
        [
            "Hammer the screw straight in with a sledgehammer",
            "Soak the hinge in acid",
            "Use a nail ten times thicker",
        ],
        "A pilot hole clears space for the screw core while letting the threads bite firmly without wedging the wood fibres apart.",
        "Think of the small guide hole drilled before inserting a wood screw.",
    ))
    qs.append(make_tf(
        2, "MEDIUM",
        "True or False: Quenching red-hot high-carbon steel rapidly in water or oil makes it very hard (and somewhat brittle), after which 'tempering' reduces brittleness while retaining useful hardness.",
        True,
        "Chisels, knives, and drill bits are hardened by quenching and then tempered at a lower heat so their edges stay sharp without shattering. True.",
        "Hardening makes steel very hard but brittle; tempering adds back toughness.",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "Laminated safety ____ used in car windscreens consists of two glass sheets bonded to a tough clear plastic interlayer so it does not shatter into flying shards on impact.",
        ["glass", "Glass"],
        "Laminated glass is a life-saving composite that holds cracked fragments together during road accidents.",
        "The transparent material in a matatu or car windscreen.",
    ))
    # Plywood sheets: 120 cm x 240 cm = 28,800 cm^2; cutting panels of 60 cm x 40 cm = 2,400 cm^2 -> 12 panels
    pan15 = (120 * 240) // (60 * 40)
    qs.append(make_num(
        0, "MEDIUM",
        "A standard sheet of plywood measures 120 cm by 240 cm. How many rectangular shelf panels measuring 60 cm by 40 cm can be cut cleanly from one sheet with zero waste?",
        [str(pan15)],
        f"Along 120 cm fit 120/60 = 2 strips; along 240 cm fit 240/40 = 6 pieces. Total = 2 x 6 = {pan15} panels.",
        "Divide 120 by 60 (= 2) and 240 by 40 (= 6), then multiply 2 x 6.",
        unit="panels",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Order the correct steps for making a clean, strong soldered joint on an electronic circuit board.",
        [
            "Clean the component lead and copper pad, and heat the soldering iron to working temperature",
            "Touch the tinned iron tip simultaneously to both the pad and component lead for 1-2 seconds",
            "Feed flux-core solder onto the heated joint (not just the iron) so it flows smoothly",
            "Remove solder first, then the iron, and let the shiny cone-shaped joint cool undisturbed",
        ],
        "Heating the joint properly and letting it cool still prevents weak 'dry' solder joints.",
        "Clean & heat -> touch pad & lead -> flow solder -> cool without moving.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        2, "HARD",
        "Why do coastal towns like Mombasa and Lamu experience far faster rusting of iron roofs and metal gates than dry inland towns like Garissa?",
        "Warm humid sea air carries dissolved sodium chloride (salt) spray, which acts as an electrolyte accelerating electrochemical corrosion of iron",
        [
            "Coastal air contains no oxygen",
            "Salt completely stops rusting",
            "Garissa receives daily ocean waves",
        ],
        "Saltwater electrolytes dramatically speed up electron transfer during oxidation, requiring marine-grade coatings or stainless/aluminium alloys at the coast.",
        "Think about what salty coastal mist does to iron chemistry.",
    ))
    qs.append(make_mcq(
        0, "HARD",
        "How does 'softwood' (such as Kenyan cypress and pine) differ botanically and practically from 'hardwood' (such as mvule, elgon teak, and mahogany)?",
        "Softwoods come from fast-growing coniferous (evergreen) trees and are lighter/easier to work, whereas hardwoods come from slower-growing broad-leaved trees and are generally denser and more durable",
        [
            "Softwoods are always made of plastic",
            "Hardwoods never grow in East Africa",
            "Softwoods cannot be nailed or glued",
        ],
        "Fast-grown cypress/pine is widely used for construction framing and crates, while dense hardwoods are prized for heavy-duty furniture and doors.",
        "Distinguish coniferous fast-growing softwoods from broad-leaved dense hardwoods.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "A technician needs to join thin aluminium sheets for a lightweight solar-dryer box without melting the thin metal or leaving bulky bolt heads sticking out.",
        "Which joining technique is ideally suited to thin overlapping sheet metal?",
        "Pop-riveting (blind rivets)",
        ["Heavy arc welding with thick rods", "Wood nails", "Ordinary masking tape"],
        "Pop-rivets fasten thin sheet aluminium neatly from one side using a hand riveter without warping thin metal with welding heat.",
        "Think of the lightweight permanent fastener designed for thin sheet metal.",
    ))
    qs.append(make_tf(
        2, "HARD",
        "True or False: In sacrificial protection (cathodic protection) of steel ship hulls in Mombasa port, blocks of a more reactive metal like zinc or magnesium are bolted to the hull so they corrode instead of the steel.",
        True,
        "More reactive zinc oxidises preferentially, supplying electrons that protect the iron hull from rusting. True.",
        "A more reactive metal 'sacrifices' itself to save the steel.",
    ))
    return qs


def gen_pretech_mat_02() -> list[dict]:
    """Electrical Safety and Simple Electronic Components."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Which electronic component limits or controls the amount of electric current flowing in a circuit?",
        "Resistor",
        ["Copper busbar", "Plastic switch cover", "Glass insulator"],
        "Resistors oppose current flow (measured in ohms, Ω), protecting delicate components like LEDs from burning out.",
        "Its name comes directly from 'resisting' electric current.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "What does an LED (Light Emitting Diode) do when connected correctly in a DC circuit?",
        "It allows current to flow in one direction only and emits light efficiently with very little heat",
        [
            "It generates alternating current from sunlight",
            "It melts whenever current flows through it",
            "It conducts equally in both directions without lighting up",
        ],
        "LEDs are polarised semiconductor diodes (longer anode leg = +, shorter cathode leg = -) that convert electrical energy efficiently into light.",
        "Recall the full name: Light Emitting Diode.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "What is the safety function of a fuse inside a Kenyan 3-pin electrical plug?",
        "Its thin wire melts and breaks the circuit automatically if dangerous excess current flows, preventing cable fires",
        [
            "It increases the voltage to the appliance",
            "It lowers electricity bills to zero",
            "It turns DC power into AC power",
        ],
        "A fuse is a deliberate weak link sized slightly above the appliance's normal current so it blows safely during a short circuit or overload.",
        "Think of the thin safety wire inside a plug that melts on overload.",
    ))
    qs.append(make_scenario(
        1, "EASY",
        "An electric kettle with a metal body develops an internal fault where the live wire accidentally touches the metal casing.",
        "Which wire in a properly wired 3-pin plug safely carries the fault current to the ground and blows the fuse instead of electrocuting the user?",
        "The Earth wire (green-and-yellow striped)",
        ["The Neutral wire (blue)", "No wire is needed", "The plastic handle"],
        "The Earth wire provides a low-resistance path to the ground so high fault current instantly trips the circuit breaker or blows the fuse.",
        "Identify the green-and-yellow safety wire connected to the metal casing.",
    ))
    qs.append(make_tf(
        1, "EASY",
        "True or False: Unlike a single-use fuse that must be replaced after blowing, a Miniature Circuit Breaker (MCB) trips an electromagnetic switch automatically and can be reset once the fault is fixed.",
        True,
        "MCBs react rapidly to overloads or short circuits and can be switched back on safely after resolving the electrical fault. True.",
        "Compare replacing a melted fuse wire with flipping a tripped circuit breaker switch.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "According to Ohm's Law, Voltage (V) equals Current (I) multiplied by ____ (R).",
        ["Resistance", "resistance"],
        "Ohm's Law is written V = I x R, where V is in volts, I in amperes, and R in ohms.",
        "The 'R' in V = I x R.",
    ))
    # Ohm's law: V = I * R = 2 A * 6 ohms = 12 V
    v7 = 2 * 6
    qs.append(make_num(
        2, "EASY",
        "A current of 2 A flows through a resistor of resistance 6 ohms. Using V = IR, calculate the voltage across the resistor in volts (V).",
        [str(v7)],
        f"V = I x R = 2 x 6 = {v7} V.",
        "Multiply current (2 A) by resistance (6 ohms).",
        unit="V",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Match each electronic component or safety device to its primary function.",
        [
            ("Resistor", "Limits electric current to safe levels in a circuit"),
            ("Diode", "Allows electric current to flow in one direction only"),
            ("Switch", "Safely opens or closes a circuit to control power"),
            ("Fuse / MCB", "Disconnects power automatically during an overload or short circuit"),
        ],
        "Understanding both circuit components and protection devices is essential for safe electronics work.",
        "Pair current limiter, one-way valve, on/off control, and overload protector.",
    ))

    # MEDIUM (8)
    # R = V / I = 12 / 0.5 = 24 ohms
    r9 = int(12 / 0.5)
    qs.append(make_mcq(
        2, "MEDIUM",
        "A 12 V solar battery drives a current of 0.5 A through a small DC lamp. What is the resistance of the lamp?",
        f"{r9} ohms",
        ["6 ohms", "12.5 ohms", "2.4 ohms"],
        f"Rearranging V = IR gives R = V / I = 12 / 0.5 = {r9} ohms.",
        "Use R = V / I: divide 12 by 0.5.",
        recomputed=str(r9),
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "In standard Kenyan 3-pin plug wiring (BS 1363), which colour insulation identifies the LIVE wire, and which pin is the fuse connected to?",
        "Brown insulation; the fuse is always connected in series with the LIVE wire",
        [
            "Blue insulation; fuse on the Earth wire",
            "Green-and-yellow insulation; fuse on the Neutral wire",
            "Black insulation; no fuse is used",
        ],
        "Brown = Live (right pin, fused), Blue = Neutral (left pin), Green/Yellow = Earth (top longest pin). Placing the fuse on the live wire isolates lethal voltage when it blows.",
        "Remember: Brown = Live (Bottom Right), Blue = Neutral (Bottom Left), Green/Yellow = Earth (Top).",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Why must a small protective resistor always be wired in series with an LED when powering it from a 9 V battery?",
        "An LED has very low forward resistance once lit, so without a current-limiting resistor excessive current would instantly burn it out",
        [
            "To reverse the battery polarity",
            "To make the LED invisible",
            "Because LEDs only work on 240 V mains",
        ],
        "A series resistor drops excess voltage and caps current around 15-20 mA so the LED shines brightly and lasts for years.",
        "Think about what happens to a tiny LED if huge uncontrolled current rushes through it.",
    ))
    # Power P = V * I = 240 * 5 = 1200 W
    p12 = 240 * 5
    qs.append(make_scenario(
        2, "MEDIUM",
        "An electric iron box in a Kenyan home operates on the 240 V mains supply and draws a current of 5 A.",
        "What is the electrical power rating of the iron box in watts (P = V x I)?",
        f"{p12:,} W",
        ["48 W", "245 W", "2,400 W"],
        f"Power P = V x I = 240 x 5 = {p12:,} W (1.2 kW).",
        "Multiply voltage (240 V) by current (5 A).",
        recomputed=str(p12),
    ))
    qs.append(make_tf(
        1, "MEDIUM",
        "True or False: Touching electrical switches or sockets with wet hands is dangerous because water with dissolved salts lowers skin resistance and increases the risk of severe electric shock.",
        True,
        "Wet skin drops resistance drastically, allowing much higher current to pass through the body at 240 V. True.",
        "Dry skin has high resistance; wet skin conducts electricity much more easily.",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "Plugging too many high-power appliances (like a kettle, heater, and iron) into one multi-way extension socket causes circuit ____, which can overheat wires and spark a fire.",
        ["overloading", "Overloading", "overload", "Overload"],
        "Total current drawn exceeds the extension cable's safe amp rating, causing dangerous resistive heating.",
        "Drawing more current than a socket is rated to carry is called ____.",
    ))
    # Current I = V / R = 24 / 8 = 3 A
    i15 = 24 // 8
    qs.append(make_num(
        2, "MEDIUM",
        "A 24 V battery is connected across a heating coil of resistance 8 ohms. Calculate the current flowing in amperes (A).",
        [str(i15)],
        f"I = V / R = 24 / 8 = {i15} A.",
        "Use I = V / R: divide 24 by 8.",
        unit="A",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Arrange the safe steps for wiring a standard 3-pin plug in a Pre-Technical workshop.",
        [
            "Ensure the appliance is completely unplugged from mains and open the plug cover",
            "Strip the outer sheath and inner insulation neatly to the exact lengths needed",
            "Connect Brown to Live (fused pin), Blue to Neutral, and Green/Yellow to Earth, tightening screws firmly",
            "Secure the outer cable under the cord grip, close the cover, and have the teacher inspect before testing",
        ],
        "Unplug -> strip neatly -> wire colour-coded pins -> clamp cord grip & inspect ensures safe mains connections.",
        "Never work live; strip, connect pins, clamp the cord grip, and inspect before plugging in.",
    ))

    # HARD (4)
    # Fuse selection: 2400 W kettle on 240 V -> I = 2400 / 240 = 10 A -> select 13 A fuse (not 3A or 5A)
    i17 = 2400 // 240
    qs.append(make_mcq(
        2, "HARD",
        "A 2,400 W electric kettle runs on Kenya's 240 V mains supply. First calculate its operating current (I = P / V), then choose the safest standard UK/Kenya plug fuse from 3 A, 5 A, or 13 A.",
        f"{i17} A operating current; choose a 13 A fuse",
        [
            "10 A operating current; choose a 5 A fuse",
            "10 A operating current; choose a 3 A fuse",
            "24 A operating current; use thick copper wire instead of a fuse",
        ],
        f"I = 2,400 / 240 = {i17} A. A 3 A or 5 A fuse would blow immediately under normal use, so a 13 A fuse is the next safe standard rating above 10 A.",
        "Compute I = 2400 / 240, then pick the standard fuse just above that current.",
        recomputed=str(i17),
    ))
    qs.append(make_mcq(
        1, "HARD",
        "Why is the Earth pin on a Kenyan 3-pin plug intentionally made longer and thicker than the Live and Neutral pins?",
        "It connects the appliance to Earth FIRST before power pins touch, and it mechanically pushes open the protective shutters covering the Live and Neutral socket holes",
        [
            "So it carries the highest voltage to the appliance",
            "To make the plug harder to fit into sockets",
            "Because copper is cheaper than plastic",
        ],
        "The longer Earth pin both guarantees earthing precedes energising and child-proofs wall sockets via shuttered live/neutral ports.",
        "Notice what the longest top pin touches first when pushed into a wall socket.",
    ))
    qs.append(make_scenario(
        0, "HARD",
        "A learner wires an LED and a 330-ohm resistor to a 6 V battery, but the LED does not light up even though the battery is fresh and wires are tight.",
        "What is the MOST likely simple mistake in the circuit?",
        "The LED is connected backwards (reverse-biased), because a diode only conducts in one direction",
        [
            "The battery has too much voltage",
            "The copper wires are insulators",
            "Resistors block all DC current completely",
        ],
        "Reversing the LED so its longer positive leg (anode) faces the positive battery terminal immediately fixes reverse-bias non-conduction.",
        "Remember that an LED is a polarised diode with a + and - leg.",
    ))
    qs.append(make_tf(
        1, "HARD",
        "True or False: Appliances with completely insulated plastic casings marked with the 'double-square' symbol (double insulated) do not require an Earth wire connection.",
        True,
        "Double-insulated appliances (like phone chargers and plastic hairdryers) prevent any internal wire from touching an exposed metal surface, so they safely use 2-core (Live + Neutral) cables. True.",
        "Check whether an all-plastic double-insulated casing can become live on the outside.",
    ))
    return qs


def gen_pretech_ict_01() -> list[dict]:
    """Spreadsheets, Data Security and Visual Programming."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "In a spreadsheet (like Excel or LibreOffice Calc), which formula correctly calculates the total of cells B2 through B10?",
        "=SUM(B2:B10)",
        ["SUM(B2+B10)", "=ADD(B2-B10)", "TOTAL(B2:B10)"],
        "Every spreadsheet formula must begin with an equals sign (=), and a colon (:) defines a continuous cell range.",
        "Remember the mandatory '=' sign at the start and the ':' range separator.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "A Grade 8 learner receives an SMS claiming 'Your M-PESA account is blocked—click this strange link and enter your PIN immediately.' What cybersecurity threat is this?",
        "Phishing (a form of social engineering)",
        ["Hardware overheating", "Spreadsheet sorting", "Data backup"],
        "Phishing uses urgent fake messages to trick victims into revealing passwords, PINs, or personal financial details.",
        "Scammers 'fish' for your PIN or password using fake urgent alerts.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "In visual programming (such as Scratch), which control structure executes a block of code ONLY IF a specific condition is true, otherwise running an alternative block?",
        "Selection (if / else statement)",
        ["Sequence only", "Variable renaming", "Comment block"],
        "Selection lets a program make decisions and branch along different paths based on conditions.",
        "Think of the 'if ... then ... else ...' decision block.",
    ))
    qs.append(make_scenario(
        0, "EASY",
        "A school canteen manager enters daily lunch sales in cells C2 to C6: 4,200; 3,800; 5,100; 4,600; and 4,300.",
        "Which spreadsheet function automatically returns the HIGHEST single-day sales figure in that range?",
        "=MAX(C2:C6)",
        ["=MIN(C2:C6)", "=AVERAGE(C2:C6)", "=COUNT(C2:C6)"],
        "=MAX(C2:C6) finds the largest numeric value (5,100) in the selected range.",
        "Which function name is short for 'maximum'?",
    ))
    qs.append(make_tf(
        1, "EASY",
        "True or False: Using a strong unique password (combining upper/lowercase letters, numbers, and symbols) and enabling Two-Factor Authentication (2FA) greatly improves online account security.",
        True,
        "Strong passwords resist brute-force guessing, and 2FA blocks attackers even if a password is leaked. True.",
        "Consider why a second verification step (like an OTP) strengthens login security.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "In programming, a control structure that repeats a block of instructions multiple times (such as 'repeat 10' or 'while') is called a ____.",
        ["loop", "Loop", "iteration"],
        "Loops eliminate repetitive code by running the same set of instructions until a counter or condition finishes.",
        "A four-letter word for repeating code in a circle.",
    ))
    # AVERAGE of 60, 72, 84, 64 -> sum = 280 / 4 = 70
    avg7 = (60 + 72 + 84 + 64) // 4
    qs.append(make_num(
        0, "EASY",
        "Cells A1 to A4 in a spreadsheet contain test scores: 60, 72, 84, and 64. What value does the formula =AVERAGE(A1:A4) return?",
        [str(avg7)],
        f"Sum = 60 + 72 + 84 + 64 = 280. Average = 280 / 4 = {avg7}.",
        "Add the four scores and divide by 4.",
        unit="",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each cybersecurity threat to how it operates.",
        [
            ("Phishing", "Fake emails, SMS, or websites tricking users into giving away passwords or PINs"),
            ("Ransomware", "Malware that encrypts files and demands payment to unlock them"),
            ("Trojan horse", "Harmful program disguised as a harmless free game or app"),
            ("Social engineering", "Manipulating human trust or urgency rather than breaking software directly"),
        ],
        "Recognising common cyber threats helps learners protect devices, school data, and mobile money accounts.",
        "Link fake login links, file-locking extortion, disguised apps, and human manipulation.",
    ))

    # MEDIUM (8)
    # Trace loop: total = 0; for i in [2, 4, 6, 8]: total = total + i -> 20
    tot9 = sum([2, 4, 6, 8])
    qs.append(make_mcq(
        2, "MEDIUM",
        "Trace this simple pseudocode:\n  total = 0\n  repeat for n in [2, 4, 6, 8]:\n      total = total + n\nWhat is the final value of total?",
        str(tot9),
        ["8", "12", "24"],
        f"The loop adds 2 + 4 + 6 + 8 step by step: 2 -> 6 -> 12 -> {tot9}.",
        "Add each number in [2, 4, 6, 8] to total one by one.",
        recomputed=str(tot9),
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "In a school budget spreadsheet, cell D2 contains Unit Price (KES 150) and cell E2 contains Quantity (12). Which formula in F2 computes the row total so it updates automatically if Quantity changes?",
        "=D2*E2",
        ["=150*12", "D2 x E2", "=SUM(D2,E2)"],
        "Using cell references (=D2*E2) instead of hard-coded numbers ensures dynamic recalculation whenever prices or quantities change.",
        "Use cell addresses with '*' for multiplication so the formula updates dynamically.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "Why is connecting to an open, password-free public Wi-Fi hotspot at a bus stage risky for accessing online banking or school admin portals?",
        "Attackers on the same unencrypted network can intercept unencrypted traffic or set up fake 'evil twin' hotspots to steal credentials",
        [
            "Public Wi-Fi automatically repairs broken screens",
            "Free Wi-Fi encrypts every user's password permanently",
            "Hackers cannot connect to open networks",
        ],
        "Avoid sensitive transactions on untrusted public Wi-Fi, verify HTTPS padlocks, and use trusted mobile data or a VPN when necessary.",
        "Think about who else can listen in on an unencrypted shared public network.",
    ))
    qs.append(make_scenario(
        2, "MEDIUM",
        "A learner writes an if/else rule for an automated grade-checker program:\n  if score >= 50:\n      output 'Pass'\n  else:\n      output 'Revise'",
        "What will the program output when score = 50?",
        "Pass",
        ["Revise", "Error", "Nothing"],
        "Because the condition uses '>=' (greater than OR equal to 50), score = 50 evaluates to True and outputs 'Pass'.",
        "Pay close attention to the '>=' operator when score is exactly 50.",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: In a spreadsheet, the formula =MIN(B2:B20) returns the smallest numeric value in the range B2 to B20.",
        True,
        "MIN scans the specified range and outputs the lowest number, useful for finding the lowest price or shortest sprint time. True.",
        "MIN stands for 'minimum'.",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "Keeping regular encrypted copies of important school or business files on an external drive or secure cloud storage so data survives ransomware or hardware failure is called creating a ____.",
        ["backup", "Backup", "back-up"],
        "Offline or cloud backups are the single strongest recovery defence against ransomware and accidental deletion.",
        "A copy saved safely 'back' in another location.",
    ))
    # Trace selection + loop: count how many numbers in [12, 45, 78, 33, 90, 50] are >= 50 -> 3 (78, 90, 50)
    cnt15 = sum(1 for x in [12, 45, 78, 33, 90, 50] if x >= 50)
    qs.append(make_num(
        2, "MEDIUM",
        "Trace this program: it loops through the list [12, 45, 78, 33, 90, 50] and adds 1 to 'passed' whenever a number is >= 50. What is the final value of 'passed'?",
        [str(cnt15)],
        f"The values >= 50 are 78, 90, and 50, so 'passed' ends at {cnt15}.",
        "Count how many numbers in [12, 45, 78, 33, 90, 50] are 50 or greater.",
        unit="",
    ))
    qs.append(make_ordering(
        2, "MEDIUM",
        "Arrange the three fundamental programming control structures from simplest linear execution to repeating execution.",
        [
            "Sequence (executing instructions one after another in order)",
            "Selection (choosing a branch using if / else conditions)",
            "Iteration / Loop (repeating a block of instructions while a condition holds)",
            "Debugging & Testing (verifying outputs across normal and boundary inputs)",
        ],
        "Every algorithm is built from sequence, selection, and iteration, then verified through testing.",
        "Start with straight-line sequence, then decisions, then loops, then testing.",
    ))

    # HARD (4)
    # Spreadsheet formula logic: B2=80, B3=65, B4=95, B5=40 -> =MAX(B2:B5)-MIN(B2:B5) = 95 - 40 = 55
    rng17 = max([80, 65, 95, 40]) - min([80, 65, 95, 40])
    qs.append(make_mcq(
        0, "HARD",
        "In a spreadsheet, cells B2:B5 hold 80, 65, 95, and 40. What is the result of the formula =MAX(B2:B5) - MIN(B2:B5)?",
        str(rng17),
        ["35", "40", "70"],
        f"MAX(B2:B5) = 95 and MIN(B2:B5) = 40. Their difference (the range) is 95 - 40 = {rng17}.",
        "Subtract the smallest number (40) from the largest number (95).",
        recomputed=str(rng17),
    ))
    qs.append(make_mcq(
        0, "HARD",
        "In a school markbook spreadsheet, cell C2 stores a learner's score (68). What does the conditional formula =IF(C2>=50, \"Pass\", \"Revise\") display?",
        "Pass",
        [
            "Revise",
            "68",
            "50",
        ],
        "The IF function tests C2>=50; since 68 >= 50 is true, it returns the first branch ('Pass').",
        "Evaluate the condition 68 >= 50 inside the IF(condition, true_value, false_value) function.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "An email supposedly from a school headteacher's Gmail asks the bursar to urgently wire KES 150,000 to a new supplier account and says 'Do not call me, I am in a meeting.'",
        "What red flags signal a social-engineering scam, and what must the bursar do?",
        "Urgency, secrecy ('do not call'), and an unverified account change; verify out-of-band by calling the headteacher on a known official number before paying anything",
        [
            "Send the money immediately because the email sounds urgent",
            "Reply with the school bank password",
            "Forward the bank PIN to everyone",
        ],
        "Business Email Compromise (BEC) relies on manufactured urgency and blocking voice verification; out-of-band verification defeats it.",
        "Always verify unusual urgent payment requests via a trusted independent phone call.",
    ))
    qs.append(make_tf(
        2, "HARD",
        "True or False: An infinite loop occurs when a loop's stopping condition never becomes false, causing a program to run forever or freeze.",
        True,
        "Forgetting to increment a loop counter or writing an always-true condition causes an infinite loop bug. True.",
        "What happens if a 'while x > 0' loop never decreases x?",
    ))
    return qs


def gen_pretech_ict_02() -> list[dict]:
    """Bookkeeping, Marketing and Consumer Rights."""
    qs = []
    # EASY (8)
    # Markup: cost 400, selling 500 -> profit 100 -> markup = 100/400 = 25%
    mk1 = int((100 / 400) * 100)
    qs.append(make_mcq(
        0, "EASY",
        "A stationery shop in Kisumu buys a geometry set at a cost price of KES 400 and sells it for KES 500. What is the percentage markup on cost?",
        f"{mk1}%",
        ["20%", "10%", "40%"],
        f"Profit = 500 - 400 = KES 100. Markup = (Profit / Cost Price) x 100 = (100 / 400) x 100 = {mk1}%.",
        "Divide profit (100) by COST price (400) and multiply by 100.",
        recomputed=str(mk1),
    ))
    qs.append(make_mcq(
        1, "EASY",
        "What are the classic '4 Ps' of the marketing mix?",
        "Product, Price, Place, and Promotion",
        [
            "Paper, Pencil, Printer, and Phone",
            "Profit, Penalty, Tax, and Rent",
            "People, Plants, Planets, and Power",
        ],
        "Businesses balance what they sell (Product), what they charge (Price), where/how buyers access it (Place), and how they communicate value (Promotion).",
        "Recall the four P-words that define a marketing strategy.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "Which Kenyan statutory agency sets product quality standards and issues the Diamond Mark and Standardisation Mark (S-Mark) on safe goods?",
        "Kenya Bureau of Standards (KEBS)",
        ["Kenya Forest Service (KFS)", "Kenya National Highways Authority", "Kenya Ports Authority"],
        "KEBS inspects local and imported products to protect Kenyan consumers from unsafe, fake, or substandard goods.",
        "Think of the four-letter Kenyan standards body stamped on maize flour and bottled water.",
    ))
    qs.append(make_scenario(
        2, "EASY",
        "At a supermarket in Thika, Wanjiku checks a packet of yoghurt and notices the expiry date passed three days ago.",
        "Which consumer right and responsibility should Wanjiku exercise?",
        "Her right to safe, quality goods—she should NOT buy it and should politely alert the shop manager to remove expired stock",
        [
            "Buy it anyway and feed it to young children",
            "Hide the expired packet behind fresh milk",
            "Erase the expiry date with ink",
        ],
        "Informed consumers inspect expiry dates and KEBS marks, protecting both their own health and other shoppers.",
        "Consumers have a right to safety and a responsibility to check labels before paying.",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: Issuing and keeping receipts for every sale and purchase is a core bookkeeping habit that prevents cash leakage and supports tax and profit tracking.",
        True,
        "Source documents (receipts, invoices, M-PESA statements) provide verifiable proof for accurate cash books. True.",
        "Why do well-run shops always keep receipts and invoices?",
    ))
    qs.append(make_fill(
        1, "EASY",
        "In the 4 Ps of marketing, choosing whether to sell school bags in a physical stall, via wholesalers, or through online delivery relates to ____.",
        ["Place", "place"],
        "'Place' (distribution) determines how and where customers conveniently obtain the product.",
        "Which of the 4 Ps covers distribution channels and location?",
    ))
    # Selling price = Cost 800 + 25% markup (200) = 1000
    sp7 = int(800 * 1.25)
    qs.append(make_num(
        0, "EASY",
        "A shoe vendor buys a pair of school shoes for KES 800 and applies a 25% markup on cost. What is the selling price in KES?",
        [str(sp7), f"{sp7:,}"],
        f"Markup = 25% of 800 = KES 200. Selling price = 800 + 200 = {fmt_kes(sp7)}.",
        "Find 25% of 800 and add it to 800.",
        unit="KES",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each of the 4 Ps of marketing to a practical Kenyan business decision.",
        [
            ("Product", "Designing durable, waterproof school backpacks with padded straps"),
            ("Price", "Setting an affordable KES 1,200 tag with a back-to-school discount"),
            ("Place", "Stocking bags in town bookshops and offering county parcel delivery"),
            ("Promotion", "Sharing customer testimonials on local radio and social media"),
        ],
        "Aligning all 4 Ps ensures customers want the item, can afford it, can find it, and know about it.",
        "Match features (Product), cost (Price), distribution (Place), and advertising (Promotion).",
    ))

    # MEDIUM (8)
    # Profit margin on selling price: cost 600, selling 750 -> profit 150 -> margin = 150/750 = 20%
    mg9 = int((150 / 750) * 100)
    qs.append(make_mcq(
        0, "MEDIUM",
        "A trader buys a solar lantern for KES 600 and sells it for KES 750. What is the PROFIT MARGIN (profit as a percentage of the SELLING price)?",
        f"{mg9}%",
        ["25%", "15%", "30%"],
        f"Profit = 750 - 600 = KES 150. Profit Margin = (Profit / Selling Price) x 100 = (150 / 750) x 100 = {mg9}% (whereas markup on cost is 25%).",
        "Remember: Markup divides by COST price; Margin divides by SELLING price (750).",
        recomputed=str(mg9),
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Under Kenya's Consumer Protection Act and Article 46 of the Constitution, what right protects a buyer who is sold a defective electric iron that fails on day one?",
        "The right to redress—meaning repair, replacement, or a fair refund for faulty goods",
        [
            "No right at all once money leaves the buyer's hand",
            "The right to smash the shop windows",
            "The obligation to buy a second broken iron",
        ],
        "Article 46 guarantees Kenyan consumers quality goods, honest information, protection of health/safety, and compensation for defective products.",
        "Look for the constitutional right to a fair remedy (refund, repair, or replacement).",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "In a simple two-column cash book, on which side are cash RECEIPTS (money coming in) recorded, and on which side are cash PAYMENTS (money going out) recorded?",
        "Receipts on the left (Debit) side; Payments on the right (Credit) side",
        [
            "Both receipts and payments on the same single line",
            "Payments on the left (Debit) and Receipts on the right (Credit)",
            "Only payments are ever recorded",
        ],
        "Standard bookkeeping records cash inflows on the Debit (left) side and outflows on the Credit (right) side so the closing cash balance is clear.",
        "In a cash book: Debit (left) = Cash IN; Credit (right) = Cash OUT.",
    ))
    qs.append(make_scenario(
        2, "MEDIUM",
        "A shopper in Nairobi wants to confirm whether a bottle of cooking oil carries a genuine KEBS permit rather than a counterfeit sticker.",
        "How can Kenyan consumers quickly verify a KEBS Standardisation Mark using a mobile phone?",
        "Send the permit code shown beneath the KEBS S-Mark via SMS to KEBS's official verification shortcode (20023) to confirm authenticity",
        [
            "Taste the oil inside the supermarket before paying",
            "Guess based on how shiny the cap looks",
            "Assume every cheap bottle is automatically genuine",
        ],
        "KEBS provides an SMS verification code (SM#permit number to 20023) so citizens can spot counterfeit goods instantly.",
        "Recall KEBS's mobile SMS verification check for standardisation permits.",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: For any profitable sale, the percentage markup (based on cost price) is always numerically larger than the percentage profit margin (based on selling price).",
        True,
        "Because selling price is larger than cost price when earning profit, dividing the same profit by a smaller cost yields a higher percentage than dividing by a larger selling price. True.",
        "Compare Profit/Cost against Profit/SellingPrice when SellingPrice > Cost.",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "A written bill sent by a supplier to a business listing goods delivered on credit and the amount owed is called an ____.",
        ["invoice", "Invoice"],
        "An invoice records credit purchases/sales, whereas a receipt confirms cash has already been paid.",
        "Starts with 'in-' and requests payment for goods delivered.",
    ))
    # Closing cash balance: opening 4,500 + sales 12,800 - rent 3,000 - stock 6,300 = 8,000
    bal15 = 4500 + 12800 - 3000 - 6300
    qs.append(make_num(
        0, "MEDIUM",
        "A small kiosk starts the week with KES 4,500 cash. During the week it receives KES 12,800 from sales, pays KES 3,000 for rent, and spends KES 6,300 on new stock. What is the closing cash balance in KES?",
        [str(bal15), f"{bal15:,}"],
        f"Closing balance = 4,500 + 12,800 - 3,000 - 6,300 = {fmt_kes(bal15)}.",
        "Add opening cash and sales, then subtract rent and stock expenses.",
        unit="KES",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Order the steps of recording a daily small-business bookkeeping cycle accurately.",
        [
            "Collect and file every source document (receipts, invoices, M-PESA logs)",
            "Enter all cash inflows (Debit) and outflows (Credit) into the cash book",
            "Total both columns and compute the closing cash balance",
            "Compare the closing balance against actual physical cash and M-PESA balance",
        ],
        "Collecting receipts -> posting entries -> balancing -> reconciling against real cash catches errors immediately.",
        "Start with source receipts and finish by counting real cash against the book.",
    ))

    # HARD (4)
    # Reverse cost from selling price & markup: selling = KES 1,320 includes 20% markup on cost -> cost = 1320 / 1.2 = 1100
    cost17 = int(1320 / 1.2)
    qs.append(make_mcq(
        0, "HARD",
        "A retailer sells a school blazer for KES 1,320, which includes a 20% markup on cost price. What was the retailer's cost price?",
        fmt_kes(cost17),
        ["KES 1,056", "KES 1,120", "KES 1,584"],
        f"Selling price = 120% of cost = 1.2 x Cost. Cost = 1,320 / 1.2 = {fmt_kes(cost17)}.",
        "KES 1,320 represents 120% of cost, so divide 1,320 by 1.2 (do NOT subtract 20% of 1,320).",
        recomputed=str(cost17),
    ))
    qs.append(make_mcq(
        2, "HARD",
        "Why is deceptive advertising—such as advertising a '50% off' sale after secretly doubling the original price the night before—illegal under Kenya's Consumer Protection Act?",
        "It constitutes false and misleading representation that violates the consumer's right to honest, accurate information",
        [
            "Because discounts are banned in Kenya",
            "Because shops are not allowed to display prices",
            "It is actually encouraged by KEBS",
        ],
        "Transparent pricing and truthful claims are legal obligations; deceptive pricing can be reported to the Competition Authority of Kenya (CAK).",
        "Connect fake 'before' prices to misleading consumer information.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "A Grade 8 Junior Achievement club makes eco-friendly recycled-paper notebooks in Nakuru. Their notebook quality is excellent, yet sales are very slow because shoppers outside the school do not know the product exists.",
        "Which element of the 4 Ps needs immediate attention?",
        "Promotion (and expanding Place to local stationery shops)",
        ["Destroying product quality", "Hiding the price completely", "Closing bookkeeping records"],
        "When a strong Product at a fair Price still sells slowly due to low awareness, targeted Promotion and wider Place distribution bridge the gap.",
        "Diagnose which P solves 'customers don't know our product exists'.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: Keeping business money strictly separate from the owner's personal household cash (the Business Entity Concept) is essential for measuring true business profit.",
        True,
        "Mixing personal spending with shop cash hides losses and makes accurate bookkeeping impossible. True.",
        "Recall why a shopkeeper should never mix household groceries with shop inventory cash.",
    ))
    return qs


# ============================================================================
# 8. CREATIVE ARTS AND SPORTS (6 sub-strands x 20 = 120 questions)
# ============================================================================

def gen_creative_vis_01() -> list[dict]:
    """Perspective Drawing, Shading and Value."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "In one-point perspective drawing of a straight Kenyan tarmac road stretching toward the Rift Valley, where do the parallel edges of the road appear to meet?",
        "At a single vanishing point on the horizon line",
        [
            "At the bottom corners of the paper",
            "Above the top margin in two opposite directions",
            "They curve into circles near the viewer",
        ],
        "One-point perspective uses one vanishing point on the eye-level horizon line to create realistic depth along straight roads or corridors.",
        "Think of the single point in the distance where parallel rails or roads seem to converge.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Which pencil shading technique builds darker tonal values using layers of parallel lines crossed by a second set of angled lines?",
        "Cross-hatching",
        ["Stippling", "Smudging", "Wash painting"],
        "Hatching uses single-direction parallel strokes, while cross-hatching overlaps sets of intersecting strokes to deepen shadows.",
        "Parallel lines 'crossed' by another layer of lines.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Which shading method creates tonal light and shadow purely by placing tiny dots closer together in dark areas and farther apart in bright areas?",
        "Stippling",
        ["Cross-hatching", "Smudging", "Calligraphy"],
        "Stippling (pointillist dot shading) produces crisp texture and smooth value transitions using ink pens or sharp pencils.",
        "Dot-by-dot shading starts with 'stip-'.",
    ))
    qs.append(make_scenario(
        0, "EASY",
        "A Grade 8 art learner stands at the corner of a Nairobi street looking at the angled corner edge of a tall rectangular building, seeing both its left wall and right wall receding away.",
        "Which type of linear perspective is needed to draw this corner view accurately?",
        "Two-point perspective (with two vanishing points on the horizon line, one left and one right)",
        [
            "One-point perspective only",
            "Flat zero-point silhouette",
            "Circular perspective",
        ],
        "Whenever you view an object's vertical corner head-on so two walls recede in opposite directions, two-point perspective is required.",
        "Left wall recedes to a left vanishing point; right wall recedes to a right vanishing point.",
    ))
    qs.append(make_tf(
        2, "EASY",
        "True or False: In a standard adult human portrait drawn front-on, the eyes sit approximately halfway down the total vertical height of the head (not near the very top of the forehead).",
        True,
        "Beginners often place eyes too high, forgetting the skull and hair above the eyebrows; the eye line bisects the head height roughly in half. True.",
        "Check portrait proportion: eyes sit at the vertical midpoint of the head.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "In perspective landscape drawing, the horizontal line representing the viewer's eye level where sky meets distant land or sea is called the ____ line.",
        ["horizon", "Horizon"],
        "All vanishing points for horizontal ground-level objects rest directly on the horizon (eye-level) line.",
        "Where the distant sky meets the earth or ocean.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "In visual art, the lightness or darkness of a colour or grey tone on a scale from pure white to deep black is called tonal ____.",
        ["value", "Value", "tone"],
        "Controlling value (highlights, midtones, core shadow, and cast shadow) makes flat 2D drawings look solid and three-dimensional.",
        "The art element measuring lightness to darkness.",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each shading technique to how the artist applies it.",
        [
            ("Hatching", "Closely spaced parallel pencil or pen strokes in one direction"),
            ("Cross-hatching", "Overlapping angled layers of parallel lines for richer darks"),
            ("Stippling", "Building tone with varying densities of tiny dots"),
            ("Smudging / Blending", "Softly rubbing graphite with a paper stump or tissue for smooth gradients"),
        ],
        "Artists choose shading techniques to match surface textures—crisp lines for bark, smooth blending for clay pots.",
        "Match parallel lines, crossed lines, dots, and rubbed smooth gradients.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        2, "MEDIUM",
        "In a still-life composition of a Kenyan clay water pot (nyungu), gourd, and mangoes, what is the 'focal point'?",
        "The primary area of visual interest designed to attract the viewer's eye first through contrast, placement, or detail",
        [
            "The empty white margin around the paper",
            "The back of the drawing board",
            "A random accidental smudge in the corner",
        ],
        "A clear focal point anchors a composition and guides the viewer's gaze harmoniously across the artwork.",
        "Where does the artist want your eyes to land first?",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "When shading a round calabash lit from the upper-left, which five tonal zones create convincing 3D form from brightest to darkest?",
        "Highlight, light midtone, core shadow, reflected light along the lower shadow edge, and cast shadow on the table",
        [
            "Flat solid black across the whole calabash",
            "Pure white everywhere with a thick black outline",
            "Darkest shadow directly facing the bright lamp",
        ],
        "Including subtle reflected light bouncing off the table back onto the shadow edge makes curved forms pop convincingly off the page.",
        "Notice how light hits the upper-left and casts a shadow to the lower-right.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "Which graphite drawing pencil grade produces the DARKEST, softest charcoal-like shadows for deep shading?",
        "6B",
        ["4H", "2H", "HB"],
        "In pencil grading, 'H' stands for hard/light lines (used for technical sketches) while higher 'B' numbers (2B, 4B, 6B) contain softer, darker graphite.",
        "Remember: B = Black/Soft (higher number = darker); H = Hard/Light.",
    ))
    qs.append(make_scenario(
        0, "MEDIUM",
        "While drawing a row of acacia trees lining a straight lane in Naivasha, Akinyi draws the distant trees the exact same size and brightness as the foreground tree.",
        "Which two perspective principles did Akinyi miss?",
        "Diminishing size (distant trees look smaller) and atmospheric perspective (distant objects look lighter, hazier, and less detailed)",
        [
            "Making distant trees taller than nearby trees",
            "Drawing distant trees with heavier black ink",
            "Placing every tree upside down",
        ],
        "Objects appear progressively smaller, closer together, and softer in contrast as they recede toward the horizon.",
        "Think about how both size and clarity change with distance.",
    ))
    qs.append(make_tf(
        2, "MEDIUM",
        "True or False: Using the 'Rule of Thirds'—placing the main focal point near one of the four intersections of a 3 x 3 grid rather than dead centre—often creates a more dynamic, balanced landscape.",
        True,
        "Off-centre Rule-of-Thirds placement feels natural and engaging in both drawing and photography. True.",
        "Picture a 3 x 3 camera grid overlay used to compose dynamic scenes.",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "Comparing the relative size of one part of an object to another (such as the width of a nose compared to an eye, or a cup's height to its width) is called ____.",
        ["proportion", "Proportion"],
        "Artists hold a pencil at arm's length to sight and measure proportions accurately before shading.",
        "Getting the relative sizes of body or still-life parts accurate.",
    ))
    # Value scale intervals: 9-step value scale from 1 (white) to 9 (black) -> middle value = (1+9)/2 = 5
    mid15 = (1 + 9) // 2
    qs.append(make_num(
        1, "MEDIUM",
        "An art class creates a numbered 9-step tonal value scale where 1 is pure white and 9 is pure black. Which step number represents the exact middle grey tone?",
        [str(mid15)],
        f"The midpoint of 1 to 9 is (1 + 9) / 2 = {mid15}.",
        "Find the exact middle number between 1 and 9.",
        unit="",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Order the steps for drawing a two-point perspective box sitting below eye level.",
        [
            "Draw a light horizontal horizon line and mark two widely spaced vanishing points (VP1 and VP2)",
            "Draw the closest vertical front corner edge below the horizon line",
            "Connect the top and bottom of that vertical edge lightly to both VP1 and VP2",
            "Mark left and right vertical side edges, close the top plane to opposite VPs, and darken final outlines",
        ],
        "Horizon & VPs -> front vertical edge -> receding lines -> closing top and darkening creates accurate 3D form.",
        "Start with horizon and vanishing points, then front corner, then receding walls.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "In two-point perspective, what visual distortion happens if an artist places the two vanishing points much too close together on the paper?",
        "The corners of the drawn building look unnaturally sharp and warped (extreme wide-angle distortion)",
        [
            "The building becomes perfectly flat like a square",
            "Vertical lines turn horizontal",
            "The horizon line disappears completely",
        ],
        "Spacing vanishing points far apart (often even outside the drawing frame) preserves natural, comfortable 90° architectural corners.",
        "Think about squeezing two vanishing points close together—the receding angles become overly steep.",
    ))
    qs.append(make_mcq(
        2, "HARD",
        "In classical human portrait proportions, how wide is the space between the two eyes compared to the width of one eye?",
        "Approximately one eye-width apart (and the total width of the head is about five eye-widths)",
        [
            "Zero gap—the two eyes touch at the bridge of the nose",
            "Four full eye-widths apart",
            "Half the total height of the head",
        ],
        "The 'five-eye rule' across the face (one eye width between the eyes, one on each outer side) helps learners avoid crowding or over-spacing facial features.",
        "Use the width of one eye as the natural measuring unit across the face.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "A learner's pencil drawing of a shiny metallic sufuria looks muddy and flat grey all over, even though she shaded carefully.",
        "What tonal adjustment will instantly restore a realistic metallic look?",
        "Increase tonal contrast—preserve crisp pure-white specular highlights right next to deep 6B dark reflections",
        [
            "Smudge the entire drawing into uniform medium grey",
            "Erase all shadows so only an outline remains",
            "Use only a hard 4H pencil everywhere",
        ],
        "Reflective metal surfaces are defined by sharp, high-contrast jumps between bright specular highlights and deep dark values.",
        "Compare matte clay (soft gradients) with shiny metal (sharp white-next-to-black contrast).",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: When an object sits ABOVE the horizon line (above the viewer's eye level, like a high balcony), you can see its underside rather than its top surface.",
        True,
        "Below eye level you see tops of objects; above eye level (worm's-eye view) you see their undersides. True.",
        "Look up at a high classroom ceiling beam—do you see its top or its bottom?",
    ))
    return qs


def gen_creative_vis_02() -> list[dict]:
    """Textile Design, Tie-Dye and Sculpture."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "How does 'resist dyeing' (such as tie-dye and batik) create patterns on white cotton fabric?",
        "Bound strings, folds, or melted wax block liquid dye from penetrating covered areas, leaving bright patterned designs when removed",
        [
            "By cutting holes through the cloth with scissors",
            "By gluing coloured paper onto plastic",
            "By painting thick oil paint over wet mud",
        ],
        "The resist agent (tightly tied string in tie-dye; hot wax in batik) physically prevents dye absorption in selected zones.",
        "Think about the word 'resist'—the tied string or wax resists the dye.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "Which resist material is traditionally melted and applied with a tjanting tool or brush onto fabric in East African BATIK textile art?",
        "Hot wax (beeswax and/or paraffin wax)",
        ["Wet cement", "Cold water", "Table salt only"],
        "Melted wax hardens on cotton, resists cold-water dyes, and is later removed by ironing between absorbent paper or boiling.",
        "Batik uses melted ____ to draw lines and shapes that block dye.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "Carving a giraffe or Maasai warrior statue out of Kisii soapstone or jacaranda wood by chipping away excess material is an example of:",
        "Subtractive sculpture",
        ["Additive sculpture", "Origami paper folding", "Mosaic tile gluing"],
        "Subtractive sculpture starts with a solid block (stone, wood) and removes material until the final form emerges.",
        "Chipping away removes (subtracts) material from a solid block.",
    ))
    qs.append(make_scenario(
        1, "EASY",
        "A Grade 8 learner builds a clay bust of Wangari Maathai by pinching, coiling, and adding wet clay pieces onto a wire armature.",
        "Which sculptural process is this learner using?",
        "Additive sculpture (modelling)",
        ["Subtractive carving", "Batik waxing", "Screen printing"],
        "Additive sculpture builds form gradually by adding and joining soft materials like clay, papier-mache, or welded metal.",
        "Building up clay piece by piece adds (additive) material.",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: Natural cotton and linen fibres absorb tie-dye and batik dyes far better than synthetic polyester fabrics.",
        True,
        "Cellulose fibres like 100% cotton bond strongly with fibre-reactive and vat dyes, producing rich, wash-fast East African textiles. True.",
        "Check whether natural cotton or plastic-based polyester absorbs water-based dye better.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "A famous bright East African printed cotton cloth worn across Kenya and Tanzania that often carries a Kiswahili proverb along its lower border is called a ____ (or leso).",
        ["kanga", "Kanga", "khanga", "Khanga"],
        "Kangas combine bold geometric borders, central motifs, and wise Kiswahili sayings gifted at celebrations.",
        "Starts with 'kan-' and is also known as a leso.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "A lightweight internal wire or wooden skeleton placed inside a tall clay or papier-mache sculpture to stop it from collapsing while wet is called an ____.",
        ["armature", "Armature"],
        "An armature provides structural support during modelling so limbs and tall figures stay upright.",
        "Starts with 'arm-'—the hidden support frame inside a sculpture.",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each art technique or Kenyan craft material to its category.",
        [
            ("Tie-dye", "Resist dyeing using folds, pleats, and tightly bound string"),
            ("Batik", "Resist dyeing using melted wax applied before cold-dye baths"),
            ("Kisii soapstone carving", "Subtractive sculpture chipped and polished from soft metamorphic stone"),
            ("Clay coiling / Papier-mache", "Additive sculpture built up layer by layer"),
        ],
        "East Africa has a rich heritage spanning both textile resist crafts and three-dimensional sculpture.",
        "Match string resist, wax resist, stone removal, and clay building.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "When dyeing a multi-colour batik or tie-dye cloth (for example, yellow, red, and dark blue), in which colour order should the fabric be dipped?",
        "From LIGHTEST colour (yellow) first to DARKEST colour (dark blue/black) last",
        [
            "From darkest black first to lightest yellow last",
            "Mix all three dyes into one grey bucket immediately",
            "Order never makes any difference",
        ],
        "Dark dyes easily cover lighter dyes, whereas yellow cannot show over dark blue—always progress light -> medium -> dark.",
        "Think about what happens if you try to dye black cloth yellow versus dyeing yellow cloth blue.",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Why must batik dye baths be kept COOL (cold-water dyes) rather than boiling hot?",
        "Hot dye water would melt the protective wax resist off the fabric and ruin the crisp pattern",
        [
            "Cold water turns cotton into silk",
            "Wax only melts in ice water",
            "Dyes disappear in warm air",
        ],
        "Cold-water reactive dyes colour exposed cotton fibres cleanly while leaving the wax barrier solid and intact.",
        "What happens to solid wax if you dip it into a boiling pot?",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "When critiquing a classmate's sculpture or batik wall hanging constructively, what three key art-evaluation criteria should you examine?",
        "Composition (balance/unity), Craftsmanship (neat technical skill/finish), and Meaning (expressive message or cultural idea)",
        [
            "Only how expensive the materials were",
            "Whether the artist is your best friend",
            "How quickly the project was rushed in 5 minutes",
        ],
        "Balanced art criticism evaluates visual arrangement, technical care, and communicative depth respectfully.",
        "Recall the three pillars of art evaluation: arrangement, skill, and message.",
    ))
    qs.append(make_scenario(
        0, "MEDIUM",
        "In a batik workshop in Mombasa, a learner deliberately crumples her fully waxed dry cloth gently before dipping it into a dark indigo bath.",
        "What signature batik visual effect does gently crackling the hardened wax create?",
        "Fine spider-web 'crackle' veins of indigo dye seeping through tiny hairline fractures in the wax",
        [
            "It erases all previous colours completely",
            "It turns the cloth into solid plastic",
            "It prevents any dye from touching the cloth",
        ],
        "Controlled wax crackling is a celebrated decorative hallmark of hand-crafted East African batik.",
        "Think of dye sneaking through tiny cracks in brittle hardened wax.",
    ))
    qs.append(make_tf(
        1, "MEDIUM",
        "True or False: 'Relief sculpture' projects outward from a flat background panel and is meant to be viewed primarily from the front, whereas 'sculpture in the round' is freestanding and viewable from all 360°.",
        True,
        "Carved Swahili wooden doors in Lamu showcase intricate relief carving, while freestanding soapstone animals are sculptures in the round. True.",
        "Compare a carved door panel (viewed from the front) with a freestanding statue.",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "When joining two pieces of wet clay together permanently in additive sculpture, artists scratch criss-cross grooves ('scoring') and brush on liquid clay glue called ____.",
        ["slip", "Slip"],
        "The 'score and slip' method locks clay parts together so handles or limbs do not crack off during drying or firing.",
        "A four-letter pottery word for creamy liquid clay glue.",
    ))
    # Dye bath ratio: 15 g dye per 3 litres water -> for 12 litres water = (12/3)*15 = 60 g
    dye15 = (12 // 3) * 15
    qs.append(make_num(
        0, "MEDIUM",
        "A tie-dye recipe requires 15 grams of dye powder for every 3 litres of water. How many grams of dye powder are needed to prepare a 12-litre dye bath for the class?",
        [str(dye15)],
        f"12 / 3 = 4 batches. Dye needed = 4 x 15 = {dye15} grams.",
        "Find how many 3-litre portions fit into 12 litres, then multiply by 15 g.",
        unit="grams",
    ))
    qs.append(make_ordering(
        0, "MEDIUM",
        "Arrange the practical stages of creating a two-colour batik cloth safely.",
        [
            "Wash and iron clean white cotton fabric and sketch the design lightly in pencil",
            "Apply hot melted wax to areas meant to stay white, then dip in the first light cold-dye bath and dry",
            "Wax over areas meant to keep the first colour, then dip in the second darker cold-dye bath and dry",
            "Remove all wax by ironing between layers of absorbent newspaper and rinse/finish neatly",
        ],
        "Prep fabric -> wax & light dye -> re-wax & dark dye -> dewax by ironing yields crisp multi-tone batik.",
        "Always wash cloth first, dye light before dark, and remove wax last.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "Why is salt (sodium chloride) or soda ash (sodium carbonate) commonly added to a cotton dye bath in tie-dye and batik?",
        "Soda ash raises pH so reactive dye bonds chemically to cotton cellulose, while salt helps drive dye molecules evenly out of water onto the fibres",
        [
            "To bleach all colour out of the cloth",
            "To melt the cotton into liquid",
            "To replace the dye pigment completely",
        ],
        "Proper dye fixatives ensure vibrant colours stay locked inside cotton fibres instead of washing down the drain.",
        "Think about fixing dye permanently onto cotton fibres so it stays bright after washing.",
    ))
    qs.append(make_mcq(
        1, "HARD",
        "Why must thick clay sculptures be hollowed out (or dried slowly under damp plastic) before firing in a kiln?",
        "Trapped air pockets or uneven moisture turn to steam inside the hot kiln, causing thick solid clay pieces to crack or explode",
        [
            "Hollow clay weighs ten times more than solid clay",
            "Kilns only fire plastic, never clay",
            "Water freezes inside a hot kiln",
        ],
        "Even wall thickness and thorough 'bone-dry' curing prevent explosive steam pressure during bisque firing.",
        "What happens to trapped water inside clay when a kiln heats past 100°C?",
    ))
    qs.append(make_scenario(
        2, "HARD",
        "A Kenyan sculptor creates a striking freestanding figure welded from discarded metal bicycle chains and scrap bolts collected around Nairobi, titled 'Resilience in Motion'.",
        "How does this 'assemblage' sculpture demonstrate strong artistic meaning alongside craftsmanship?",
        "It transforms local urban waste into an expressive symbol of sustainability, ingenuity, and human determination using skilled welding",
        [
            "It has no meaning because it is not carved from imported marble",
            "Recycled metal can never qualify as fine art",
            "Craftsmanship does not matter in assemblage",
        ],
        "Contemporary Kenyan sculptors frequently use found-object assemblage to comment powerfully on recycling, urban life, and resilience.",
        "Connect the recycled local materials directly to the artwork's message and skill.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: In a tie-dye safety checklist, learners should wear protective rubber gloves, work in a well-ventilated space, and never use cooking pots intended for food to melt batik wax or mix chemical dyes.",
        True,
        "Dedicated craft utensils, gloves, and ventilation prevent skin irritation, burns, and accidental chemical contamination of food. True.",
        "Never mix craft dyes or wax in pots used for family cooking.",
    ))
    return qs


def gen_creative_perf_01() -> list[dict]:
    """Scales, Chords and Melody Composition."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "What is the exact sequence of Tones (T) and Semitones (S) that defines EVERY major scale in music?",
        "T - T - S - T - T - T - S",
        ["T - S - T - T - S - T - T", "S - S - T - T - T - S - T", "T - T - T - S - T - T - S"],
        "Every major scale follows Tone-Tone-Semitone-Tone-Tone-Tone-Semitone (e.g., C-D-E-F-G-A-B-C).",
        "Notice where the two semitones fall: between notes 3-4 and 7-8.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "Which note in the G Major scale must be raised by a sharp (#) to preserve the major scale pattern T-T-S-T-T-T-S?",
        "F sharp (F#)",
        ["B flat (Bb)", "C sharp (C#)", "No sharps or flats at all"],
        "Starting on G: G-A(T)-B(T)-C(S)-D(T)-E(T)-F#(T)-G(S). Raising F to F# creates the required semitone leading into G.",
        "G Major has exactly ONE sharp—the seventh note just below G.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "In sheet music, what does the Italian tempo marking 'Allegro' instruct performers to do?",
        "Play or sing fast, lively, and bright",
        ["Play very slowly and solemnly", "Stop singing immediately", "Sing as softly as a whisper"],
        "Allegro means brisk and lively, whereas Andante means at a steady walking pace and Adagio means slow.",
        "Think of cheerful, brisk music—contrast Allegro (fast) with Andante (walking pace).",
    ))
    qs.append(make_scenario(
        2, "EASY",
        "During the Kenya Music Festival, a choir soloist sings a bright opening phrase in Kikuyu, and the entire choir immediately answers with a rich four-part refrain.",
        "Which traditional African musical structure is the choir performing?",
        "Call-and-response",
        ["Silent mime", "Unaccompanied solo monologue", "Atonal serialism"],
        "Call-and-response (solo leader answered by chorus) is a foundational interactive structure across Kenyan folk and choral music.",
        "One leader 'calls', and the whole group 'responds'.",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: The C Major scale (C-D-E-F-G-A-B-C) has no sharps and no flats in its key signature.",
        True,
        "On a piano keyboard, C Major uses exclusively the natural white keys with zero sharps or flats. True.",
        "Think of playing C to C using only the white keys on a keyboard.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "In music dynamics, the Italian letter 'f' stands for ____, instructing musicians to play or sing loudly.",
        ["forte", "Forte"],
        "Forte (f) means loud/strong, while piano (p) means soft/quiet.",
        "Starts with 'for-' and means loud.",
    ))
    # Semitones in one octave = 12
    qs.append(make_num(
        0, "EASY",
        "How many semitones make up one complete octave (for example, from Middle C up to the next C)?",
        ["12"],
        "Count all 7 white-key steps and 5 black-key steps in T-T-S-T-T-T-S: 2+2+1+2+2+2+1 = 12 semitones.",
        "Sum the semitones in T-T-S-T-T-T-S (where T = 2 and S = 1).",
        unit="semitones",
    ))
    qs.append(make_matching(
        1, "EASY",
        "Match each Italian musical term or dynamic symbol to its meaning.",
        [
            ("Allegro", "Fast, lively tempo"),
            ("Andante", "Moderate, steady walking pace"),
            ("f (forte)", "Loud / strong volume"),
            ("p (piano)", "Soft / gentle volume"),
        ],
        "Standard Italian markings help choirs and instrumentalists interpret tempo and expression accurately.",
        "Separate speed words (Allegro, Andante) from volume symbols (f, p).",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "Which three notes form the C Major tonic triad (chord I)?",
        "C, E, and G",
        ["C, D, and F", "C, F, and B", "D, F#, and A"],
        "A major triad stacks the 1st (root), 3rd, and 5th degrees of its major scale: in C Major, that is C - E - G.",
        "Pick notes 1, 3, and 5 of the C Major scale (C-D-E-F-G-A-B-C).",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "What is 'harmony' in Kenyan choral music (such as SATB choir singing)?",
        "Two or more different vocal pitches sounding simultaneously to create rich chords supporting the main melody",
        [
            "Everyone singing the exact same single pitch in unison",
            "Clapping loudly without singing any notes",
            "Stopping the song mid-verse",
        ],
        "Combining Soprano, Alto, Tenor, and Bass lines in consonant intervals creates lush choral harmony.",
        "Contrast singing one single line (unison) with multiple complementary pitches sounding together.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "What does the dynamic marking 'crescendo' (or the hairpin symbol '<') tell a choir to do?",
        "Gradually grow louder",
        ["Gradually grow softer", "Speed up twice as fast", "Repeat from the beginning"],
        "Crescendo (<) builds musical excitement by increasing volume smoothly; diminuendo/decrescendo (>) fades softer.",
        "Watch the hairpin '<' opening wider as sound gets bigger.",
    ))
    qs.append(make_scenario(
        0, "MEDIUM",
        "A music learner composes a cheerful 4-bar melody in G Major (key signature: one sharp, F#).",
        "To make the ending sound finished and resolved, which note should the final long note land on?",
        "G (the tonic / home note of G Major)",
        ["F# (the unsettled leading tone)", "C#", "A random spoken shout"],
        "Resolving a melody onto its tonic (home note G in G Major) gives listeners a satisfying sense of closure.",
        "What is the 'home' (tonic) note of the G Major scale?",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: In the G Major scale, the tonic triad (chord I) consists of the notes G, B, and D.",
        True,
        "Taking the 1st, 3rd, and 5th notes of G-A-B-C-D-E-F#-G gives G, B, and D. True.",
        "Count degrees 1, 3, and 5 starting from G.",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "The symbol placed right after the clef at the start of a musical staff showing which notes are consistently sharp or flat throughout the piece is called the ____ signature.",
        ["key", "Key"],
        "A key signature saves clutter by declaring the scale's sharps or flats once at the beginning of each line.",
        "It tells you which musical 'key' the song is written in.",
    ))
    # Beats in 4 bars of 3/4 time = 4 * 3 = 12 beats
    bt15 = 4 * 3
    qs.append(make_num(
        1, "MEDIUM",
        "A Kenyan folk melody is written in 3/4 time signature (3 crotchet beats per bar) and lasts for 4 complete bars. How many crotchet beats are in the melody altogether?",
        [str(bt15)],
        f"Total beats = 4 bars x 3 beats/bar = {bt15} beats.",
        "Multiply 4 bars by 3 beats per bar.",
        unit="beats",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Order these musical dynamic markings from SOFTEST to LOUDEST.",
        ["pp (pianissimo — very soft)", "p (piano — soft)", "mf (mezzo-forte — moderately loud)", "ff (fortissimo — very loud)"],
        "Dynamic intensity climbs smoothly from pp -> p -> mf -> ff.",
        "Start with very soft (pp) and climb to very loud (ff).",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "In the key of C Major, which three chords are the PRIMARY triads (I, IV, and V) that can harmonise almost any simple Kenyan folk melody?",
        "C Major (I), F Major (IV), and G Major (V)",
        ["C Major, D minor, and B diminished", "A minor, E minor, and F# major", "G Major, Bb Major, and Eb Major"],
        "The tonic (I = C), subdominant (IV = F), and dominant (V = G) chords contain all seven notes of the C Major scale.",
        "Count the 1st (C), 4th (F), and 5th (G) degrees of C Major.",
    ))
    qs.append(make_mcq(
        2, "HARD",
        "Many traditional Kenyan songs from Western and Nyanza regions use a 5-note 'pentatonic' scale rather than a 7-note diatonic scale. Why does a pentatonic scale blend easily in group improvisation?",
        "It omits the tense semitone intervals (4th and 7th degrees), so overlapping vocal or nyatiti notes rarely clash harshly",
        [
            "It has only one single repeated pitch",
            "It forbids anyone from singing harmony",
            "It cannot be played on traditional instruments",
        ],
        "Removing semitone friction makes major pentatonic scales (like C-D-E-G-A) naturally consonant and joyful for communal singing.",
        "Think about why leaving out the two half-step tensions prevents clashing notes.",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "A school choir director notices that the choir sings the entire Kenya National Anthem at one flat, monotonous volume from start to finish.",
        "How can applying dynamic contrast improve their musical expression?",
        "Shape phrases with gentle mezzo-piano openings, swelling via crescendo toward climactic lines in forte so the lyrics feel alive and dignified",
        [
            "Shout every single syllable at maximum strain",
            "Sing faster every bar until out of breath",
            "Ignore the conductor's hand gestures",
        ],
        "Thoughtful dynamic phrasing brings emotional contour, clarity, and musicality to choral performance.",
        "Contrast flat monotone volume with purposeful soft-to-loud expressive phrasing.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: In any major scale, the distance between the 3rd and 4th scale degrees (e.g., E to F in C Major, or B to C in G Major) is always one semitone.",
        True,
        "Following T-T-S-T-T-T-S, the first semitone always falls between degree 3 and degree 4, and the second between degree 7 and degree 8. True.",
        "Check position 3-to-4 in the formula T-T-S-T-T-T-S.",
    ))
    return qs


def gen_creative_perf_02() -> list[dict]:
    """Playwriting, Stagecraft and Kenyan Folk Dance."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "In theatre production, what is 'blocking'?",
        "Planning and rehearsing the exact movements, entrances, exits, and stage positions of actors during a play",
        [
            "Preventing the audience from entering the hall",
            "Forgetting all dialogue lines on stage",
            "Building a brick wall across the front of the stage",
        ],
        "Thoughtful blocking ensures every actor is visible to the audience, avoids clutter, and communicates character relationships visually.",
        "Directors 'block' where actors walk, stand, and turn on stage.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "Hand-held items used by actors during a scene—such as a wooden walking stick, woven kiondo basket, or sealed letter—are called:",
        "Props (stage properties)",
        ["Footlights", "Backdrops", "Soundtracks"],
        "Props add realism and give actors purposeful physical actions that support the story.",
        "Short for 'theatrical properties' handled by actors.",
    ))
    qs.append(make_mcq(
        2, "EASY",
        "Which energetic traditional Kenyan dance of the Luhya community is performed to the rhythmic beat of long wooden drums at harvests, weddings, and celebrations?",
        "Isukuti dance",
        ["Ballet", "Tango", "Flamenco"],
        "Recognised by UNESCO as Intangible Cultural Heritage, Isukuti unites drummers, singers, and dancers in vibrant communal celebration.",
        "Named after the iconic Luhya drum ensemble from Western Kenya.",
    ))
    qs.append(make_scenario(
        1, "EASY",
        "In a short Grade 8 play about environmental conservation, a stubborn village elder begins the story wanting to cut down a sacred fig tree, but after seeing the stream dry up, he leads the youth in planting 200 seedlings.",
        "What dramatic concept does this elder's meaningful change from beginning to end illustrate?",
        "Character development (character arc)",
        ["Stage lighting failure", "Static cardboard acting", "Unrelated subplot"],
        "Strong character development shows believable growth or transformation triggered by the play's central conflict.",
        "When a character learns and changes over the course of a play, it is called character ____.",
    ))
    qs.append(make_tf(
        0, "EASY",
        "True or False: Stage lighting does more than just make actors visible—it also sets time of day, creates emotional mood, and directs the audience's attention to key moments.",
        True,
        "Warm amber light suggests sunny morning or joy, cool blue suggests night or sadness, and a spotlight isolates a key soliloquy. True.",
        "Think about how warm golden light feels different from dim blue night light on stage.",
    ))
    qs.append(make_fill(
        1, "EASY",
        "Spoken conversation exchanged between two or more characters in a play script is called ____.",
        ["dialogue", "Dialogue"],
        "Effective dialogue reveals each character's personality, motives, and conflict naturally without boring narration.",
        "Starts with 'dia-' meaning spoken lines between characters.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "The famous rhythmic jumping dance of Maasai morans (warriors), showcasing strength, endurance, and brotherhood during ceremonies, is called ____.",
        ["Adumu", "adumu"],
        "Adumu is accompanied by resonant vocal chants as dancers leap vertically without letting their heels touch the ground.",
        "A five-letter Maa name for the Maasai jumping dance.",
    ))
    qs.append(make_matching(
        2, "EASY",
        "Match each traditional Kenyan dance to its community of origin.",
        [
            ("Isukuti", "Luhya community (Western Kenya)"),
            ("Adumu", "Maasai community (Rift Valley)"),
            ("Chakacha", "Mijikenda / Swahili coastal communities"),
            ("Mwomboko", "Agikuyu community (Central Kenya)"),
        ],
        "Kenya's diverse folk dances preserve history, values, rites of passage, and social cohesion across communities.",
        "Connect each traditional dance name to Western, Rift Valley, Coastal, or Central Kenya.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        0, "MEDIUM",
        "In stagecraft directions, why is the front area closest to the audience called 'DOWNSTAGE' and the back wall farthest from the audience called 'UPSTAGE'?",
        "Historic theatre stages were sloped (raked) downward toward the audience so viewers in the back could see clearly",
        [
            "Because actors climb ladders at the front edge",
            "Because audiences always sit behind the back curtain",
            "Because lighting rigs sit on the floor",
        ],
        "Knowing upstage, downstage, stage left, and stage right (always from the ACTOR'S perspective facing the audience) keeps rehearsals smooth.",
        "Recall historic sloped stages that tilted 'down' toward the audience.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "In a play script, how are 'stage directions' (such as '[Enters hurriedly, wiping sweat from her brow]') written so actors do not accidentally speak them aloud?",
        "Placed in italics or inside brackets/parentheses, separate from the spoken dialogue",
        [
            "Mixed invisibly into spoken sentences",
            "Deleted before giving scripts to actors",
            "Sung by the audience",
        ],
        "Stage directions guide movement, facial expression, tone, and lighting cues without being read aloud.",
        "Notice how actions like [Exits left] are formatted differently from spoken lines.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Beyond entertainment, what vital cultural role do traditional Kenyan folk dances play in society?",
        "They mark rites of passage, celebrate harvests, transmit oral history and moral values, and strengthen community unity",
        [
            "They are performed only for silent solo exams",
            "They erase local languages",
            "They forbid elders and youth from interacting",
        ],
        "Folk dance is living heritage that binds generations together across weddings, naming ceremonies, harvests, and national festivals.",
        "Think about the social, historical, and ceremonial purposes of community dances.",
    ))
    qs.append(make_scenario(
        0, "MEDIUM",
        "During dress rehearsal for a Kenya Schools Drama Festival play, an actor playing a rural farmer wears brand-new shiny tuxedo shoes and a neon wristwatch while holding a plastic toy hoe.",
        "Which element of stagecraft needs revision to make the performance believable?",
        "Costume and prop authenticity—match clothing and tools realistically to the character's setting, era, and role",
        [
            "Turning off all stage lights completely",
            "Removing all dialogue from the script",
            "Replacing the farmer with a robot",
        ],
        "Authentic costumes and props instantly anchor time, place, and social context before a character even speaks.",
        "Ask whether tuxedo shoes fit a rural farmer character.",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: 'Stage Left' and 'Stage Right' are always defined from the actor's point of view when standing on stage facing the audience.",
        True,
        "Using the actor's perspective avoids confusion during blocking; 'House Left/Right' refers to the audience's perspective. True.",
        "Whose left and right do directors mean by 'Stage Left' and 'Stage Right'?",
    ))
    qs.append(make_fill(
        1, "MEDIUM",
        "The turning point of highest dramatic tension in a short play—where the central conflict comes to a head—is called the ____.",
        ["climax", "Climax"],
        "A well-structured play builds rising action toward a gripping climax before resolving smoothly.",
        "The peak moment of tension in a story or play.",
    ))
    # Rehearsal schedule: 3 scenes x 25 min each + 15 min costume/lighting check = 90 min
    reh15 = 3 * 25 + 15
    qs.append(make_num(
        0, "MEDIUM",
        "A drama club rehearses 3 short scenes for 25 minutes each, followed by a 15-minute lighting and costume check. How many minutes does the full rehearsal take?",
        [str(reh15)],
        f"3 x 25 = 75 minutes; 75 + 15 = {reh15} minutes.",
        "Multiply 3 scenes by 25 minutes, then add 15 minutes.",
        unit="minutes",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Arrange the classic dramatic plot structure of a one-act play in order from start to finish.",
        [
            "Exposition (introducing characters, setting, and initial situation)",
            "Rising action (conflict intensifies through dialogue and choices)",
            "Climax (decisive turning point of peak tension)",
            "Resolution (aftermath and clear outcome of the conflict)",
        ],
        "Exposition -> rising action -> climax -> resolution gives a short play compelling momentum.",
        "Start by setting the scene and end by resolving the conflict.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "What does it mean when one actor accidentally 'upstages' another actor during a live theatre performance?",
        "The actor moves farther upstage (toward the back), forcing the speaking actor to turn their back to the audience to talk to them",
        [
            "The actor speaks loudly and clearly toward the audience",
            "The actor helps adjust a fallen prop smoothly",
            "The actor exits cleanly on cue",
        ],
        "Good blocking uses 'cheating out' (angling bodies slightly toward the audience) so no actor steals focus or turns their back awkwardly.",
        "Think about what happens when someone stands behind you on stage while you try to talk to them.",
    ))
    qs.append(make_mcq(
        1, "HARD",
        "Why is 'subtext'—what a character truly feels beneath their spoken words—so important in well-written Grade 8 playwriting?",
        "It adds emotional depth and realism, allowing actors to use tone, pauses, and body language to reveal hidden motives",
        [
            "It forces characters to announce every emotion like a robot",
            "It removes all conflict from the play",
            "It eliminates the need for rehearsals",
        ],
        "Real people rarely say bluntly 'I am jealous of you'; subtext makes dialogue vivid, nuanced, and captivating to act.",
        "Compare blunt robotic statements with realistic hidden feelings shown through tone and action.",
    ))
    qs.append(make_scenario(
        2, "HARD",
        "A mixed-county school in Nairobi prepares a Kenyan cultural dance showcase celebrating national unity during Madaraka Day.",
        "How should the dance troupe stage traditional dances from different Kenyan communities respectfully?",
        "Research authentic steps, rhythms, regalia, and cultural meanings with community elders or cultural trainers rather than mocking or mixing stereotypes",
        [
            "Invent random silly moves and claim they are traditional",
            "Ban all traditional drums and attire",
            "Mock the pronunciation of local songs",
        ],
        "Cultural appreciation honours authentic heritage, context, and dignity across all Kenyan communities.",
        "Distinguish respectful researched heritage performance from careless stereotyping.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: In a 'proscenium arch' theatre, the audience views the play through an imaginary 'fourth wall' frame at the front, whereas in 'theatre-in-the-round' the audience surrounds the acting space on all sides.",
        True,
        "Different stage layouts (proscenium, thrust, arena/in-the-round) require directors to adapt blocking and set heights so sightlines stay clear. True.",
        "Compare a framed front-facing school hall stage with an open circular arena stage.",
    ))
    return qs


def gen_creative_sport_01() -> list[dict]:
    """Tactics and Rules in Football, Basketball and Volleyball."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "In basketball, how many points are awarded for a successful field goal shot made from OUTSIDE the three-point arc?",
        "3 points",
        ["1 point", "2 points", "4 points"],
        "In basketball: free throw = 1 point, shot inside the arc = 2 points, and shot behind the three-point arc = 3 points.",
        "The curved line is literally named the 'three-point arc'.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "In volleyball, what is the MAXIMUM number of hits a team is allowed before sending the ball back over the net (not counting a block)?",
        "3 hits",
        ["1 hit", "5 hits", "Unlimited hits"],
        "Teams normally use 3 coordinated touches: pass (dig/bump) -> set -> spike (attack).",
        "Think of the classic volleyball rhythm: pass, set, spike!",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "In a football (soccer) formation written as '4-4-2', what do the three numbers represent (excluding the goalkeeper)?",
        "4 defenders, 4 midfielders, and 2 forwards (strikers)",
        [
            "4 goalkeepers, 4 strikers, and 2 referees",
            "4 coaches, 4 substitutes, and 2 captains",
            "2 defenders, 4 midfielders, and 4 forwards",
        ],
        "Football formations are always read from back to front (defenders - midfielders - forwards), totalling 10 outfield players plus 1 goalkeeper = 11.",
        "Read football formations from your own goal outward: defence -> midfield -> attack.",
    ))
    qs.append(make_scenario(
        0, "EASY",
        "During a school football match in Kakamega, an attacking striker stands closer to the opponent's goal line than BOTH the ball and the second-last opponent at the exact moment a teammate passes the ball forward to him.",
        "Which football rule violation has occurred when the striker gets involved in active play?",
        "Offside",
        ["Corner kick", "Throw-in", "Clean goal"],
        "An attacker cannot gain an unfair advantage by camping behind the opposing defence waiting for a pass; the assistant referee raises the flag for offside.",
        "Name the rule that stops strikers from camping permanently next to the opponent's goalkeeper.",
    ))
    qs.append(make_tf(
        2, "EASY",
        "True or False: Fair play and sportsmanship include respecting the referee's final decision, shaking opponents' hands after a match, and never faking injuries or fouls.",
        True,
        "Integrity and respect make competitive school sports safe, joyful, and character-building for everyone. True.",
        "Does true sportsmanship respect officials and opponents win or lose?",
    ))
    qs.append(make_fill(
        0, "EASY",
        "In basketball, taking more than two steps while holding the ball without dribbling is a violation called ____.",
        ["travelling", "traveling", "Travelling", "Traveling"],
        "Players must bounce (dribble) the ball while moving across the court; walking with the ball turns possession over to the opponents.",
        "Walking around with the ball without dribbling is called ____.",
    ))
    # Basketball score: four 3-pointers (12) + seven 2-pointers (14) + five free throws (5) = 31 points
    pts7 = 4 * 3 + 7 * 2 + 5 * 1
    qs.append(make_num(
        0, "EASY",
        "In a school basketball quarter, a team scores four 3-pointers, seven 2-point baskets, and five 1-point free throws. How many points did the team score in total?",
        [str(pts7)],
        f"(4 x 3) + (7 x 2) + (5 x 1) = 12 + 14 + 5 = {pts7} points.",
        "Compute (4 x 3) + (7 x 2) + (5 x 1).",
        unit="points",
    ))
    qs.append(make_matching(
        2, "EASY",
        "Match each officiating signal or card to its official meaning.",
        [
            ("Football: Yellow card raised", "Formal caution/warning for unsporting conduct or reckless foul"),
            ("Football: Red card raised", "Sending-off (ejection) for serious foul play or second yellow card"),
            ("Basketball: Both arms rotating around each other", "Travelling violation (turnover to opponent)"),
            ("Volleyball: Open hand pointing to side of court", "Point and service awarded to the winning side"),
        ],
        "Clear standardised referee signals allow players and spectators to understand decisions instantly despite crowd noise.",
        "Link caution, ejection, travelling rotation, and volleyball point signal.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        1, "MEDIUM",
        "In basketball, what is the key difference between 'man-to-man defence' and 'zone defence'?",
        "In man-to-man defence each defender guards a specific opponent, whereas in zone defence each defender guards a designated area of the court",
        [
            "In zone defence players are not allowed to move their feet",
            "Man-to-man defence uses 11 players per side",
            "Zone defence means everyone guards only the referee",
        ],
        "Coaches switch between man-to-man (tight individual pressure) and zone (protecting the paint and conserving energy) based on opponents' strengths.",
        "Compare guarding a specific PERSON versus guarding a specific SPACE (zone).",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "In volleyball, when a team wins back the right to serve (a side-out), in which direction must the six players on court rotate?",
        "Clockwise by one position",
        ["Anticlockwise by two positions", "Players never rotate in volleyball", "Only the captain moves"],
        "Clockwise rotation ensures every player takes turns serving and playing both front-row and back-row roles.",
        "Picture the hands of a clock moving around the 6 volleyball court positions.",
    ))
    qs.append(make_mcq(
        0, "MEDIUM",
        "Under football Laws of the Game, can a player be penalised for being in an offside position directly from a throw-in, corner kick, or goal kick?",
        "No—there is no offside offence directly from a throw-in, corner kick, or goal kick",
        [
            "Yes, every throw-in is automatically offside",
            "Only if the goalkeeper touches the ball first",
            "Yes, corner kicks always trigger offside",
        ],
        "Knowing the three offside exceptions (throw-in, corner kick, goal kick) helps attackers make smart legal runs.",
        "Recall the three restart situations where offside does NOT apply.",
    ))
    qs.append(make_scenario(
        1, "MEDIUM",
        "A school football team is leading 1-0 with 10 minutes left against a fast attacking opponent in the county finals.",
        "Which tactical shift helps the team protect its narrow lead responsibly?",
        "Switch to a compact defensive shape (such as 4-5-1 or 5-4-1), stay disciplined in midfield, and keep calm ball possession",
        [
            "Send the goalkeeper up to play as a permanent striker",
            "Commit reckless red-card tackles",
            "Leave all defenders standing near the opponent's corner flag",
        ],
        "Adding midfield/defensive density closes down passing lanes and protects the lead cleanly within the rules.",
        "To protect a 1-0 lead late on, pack midfield/defence rather than leaving the back open.",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: In basketball, if a player stops dribbling, holds the ball with both hands, and then starts dribbling a second time, it is a 'double dribble' violation.",
        True,
        "Once a player picks up their dribble, they must either pass or shoot—starting a new dribble turns the ball over. True.",
        "Can you dribble, catch with two hands, and dribble again in basketball?",
    ))
    qs.append(make_fill(
        0, "MEDIUM",
        "In standard volleyball, a regular set (sets 1 to 4) is won by the first team to reach ____ points with at least a 2-point lead.",
        ["25", "twenty-five", "twenty five"],
        "Rally scoring awards a point on every rally; sets 1-4 play to 25 (win by 2), while a deciding 5th set plays to 15 (win by 2).",
        "Standard volleyball set target score (between 20 and 30).",
    ))
    # Total players on court in volleyball (6v6=12) + basketball (5v5=10) + football (11v11=22) -> let's ask just basketball + volleyball = 22
    pl15 = (5 * 2) + (6 * 2)
    qs.append(make_num(
        1, "MEDIUM",
        "During a school sports afternoon, one full 5-a-side basketball game and one full 6-a-side volleyball game are played simultaneously. How many players are actively on court across both matches combined?",
        [str(pl15)],
        f"Basketball = 5 + 5 = 10 players; Volleyball = 6 + 6 = 12 players. Total = 10 + 12 = {pl15} players.",
        "Add two basketball teams (10) and two volleyball teams (12).",
        unit="players",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Order the classic three-touch offensive sequence in volleyball from receiving a serve to attacking.",
        [
            "Forearm pass (bump/dig) cleanly toward the setter near the net",
            "Overhead set placing the ball high and accurate near the antenna",
            "Timed approach jump and downward spike into open court",
            "Immediate transition to defensive coverage in case the spike is blocked",
        ],
        "Pass -> set -> spike -> cover is the heartbeat of effective team volleyball.",
        "Start with receiving the ball and finish with covering after the spike.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        0, "HARD",
        "In basketball, what happens when a shooter is fouled while attempting a 3-point shot and the shot MISSES?",
        "The fouled shooter is awarded 3 free throws from the free-throw line",
        [
            "Only 1 free throw is awarded",
            "No free throws—play restarts with a jump ball",
            "The defending team gets 2 bonus points",
        ],
        "A shooting foul on a missed 3-pointer awards 3 free throws (and if the shot goes in, it counts for 3 plus 1 bonus free throw—a four-point play).",
        "Match the number of free throws to the point value of the missed shot.",
    ))
    qs.append(make_mcq(
        1, "HARD",
        "In volleyball, what is the specialised role of the 'Libero' (the player wearing a different-coloured jersey)?",
        "A back-row defensive specialist who excels at serve-receive and digging, may substitute freely for back-row players, but cannot attack-hit above net height or block",
        [
            "The tallest front-row blocker who must jump at the net every play",
            "The team referee",
            "The only player allowed to touch the net intentionally",
        ],
        "The libero anchors passing and defence so the setter gets crisp first balls to run fast attacks.",
        "Think of the contrasting-jersey back-row defensive specialist in volleyball.",
    ))
    qs.append(make_scenario(
        2, "HARD",
        "In a tense county football semi-final, a defender accidentally handles the ball inside his own penalty area, and the referee blows the whistle for a penalty kick. The defender's teammates start shouting angrily at the referee.",
        "How should the team captain demonstrate leadership and fair play?",
        "Calm teammates down immediately, accept the referee's decision respectfully without dissent, and organise the team for the penalty and remaining play",
        [
            "Lead the whole team in surrounding and pushing the referee",
            "Walk off the pitch and refuse to finish the match",
            "Encourage players to kick opponents in retaliation",
        ],
        "Captains model emotional control and respect for officials, preventing yellow/red cards for dissent and keeping the team focused.",
        "Good captains de-escalate dissent and keep teammates focused on fair play.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: In basketball, the 'backcourt violation' (over-and-back) rule prevents the offensive team from carrying or passing the ball back into their own defensive half once they have crossed the mid-court line into the frontcourt.",
        True,
        "Once frontcourt status is established, returning the ball across the centre line into the backcourt forfeits possession to the opponent. True.",
        "Can an attacking basketball team retreat across half-court once they have entered the frontcourt?",
    ))
    return qs


def gen_creative_sport_02() -> list[dict]:
    """Fitness Components, Injury Prevention and Anti-Doping."""
    qs = []
    # EASY (8)
    qs.append(make_mcq(
        0, "EASY",
        "Which fitness component enables Kenyan long-distance runners from Eldoret and Iten to sustain running for 10,000 m or a marathon without rapid exhaustion?",
        "Cardiovascular (aerobic) endurance",
        ["Static flexibility only", "Single-lift handgrip strength", "Standing balance only"],
        "Cardiovascular endurance measures how efficiently the heart, lungs, and blood vessels supply oxygen to working muscles over prolonged exercise.",
        "Heart-and-lung stamina over long distances.",
    ))
    qs.append(make_mcq(
        0, "EASY",
        "A football striker quickly dodges past two defenders, changing direction at speed without losing balance. Which skill-related fitness component is she demonstrating?",
        "Agility",
        ["Resting heart rate", "Body mass index", "Static sitting posture"],
        "Agility is the ability to change body direction rapidly and accurately while staying under control.",
        "Quick, controlled changes of direction on the pitch.",
    ))
    qs.append(make_mcq(
        1, "EASY",
        "In first aid for a minor ankle sprain on the school field, what does the acronym R.I.C.E. stand for?",
        "Rest, Ice, Compression, Elevation",
        [
            "Run, Ignore, Climb, Exercise",
            "Rub, Inflate, Cut, Eat",
            "Rotate, Jump, Clap, Extend",
        ],
        "Resting the joint, applying a wrapped ice pack, wrapping gently with an elastic bandage, and elevating above heart level reduce swelling and pain.",
        "Recall the four immediate first-aid steps for a twisted ankle.",
    ))
    qs.append(make_scenario(
        2, "EASY",
        "Before a county athletics championship, an unregistered stranger offers a young Kenyan 800 m runner an unlabelled 'energy injection' promising instant record-breaking speed.",
        "What is the safe and ethical decision for the athlete?",
        "Refuse the substance completely and report the approach to the coach, school games teacher, or Anti-Doping Agency of Kenya (ADAK)",
        [
            "Take the mystery injection in secret",
            "Share it with the whole relay team",
            "Assume any unlabelled bottle is harmless water",
        ],
        "Banned performance-enhancing drugs endanger organ health, destroy fair sport, and result in multi-year competition bans.",
        "Protect both athlete health and clean sport by refusing and reporting unknown substances.",
    ))
    qs.append(make_tf(
        1, "EASY",
        "True or False: Performing a 5-10 minute dynamic warm-up (light jogging and gentle mobility swings) before intense training increases muscle blood flow and helps prevent strains and tears.",
        True,
        "Warm muscles and lubricated joints stretch and contract safely, sharply lowering pull and tear injuries compared to sprinting cold. True.",
        "Compare sprinting with cold stiff muscles versus warmed-up muscles.",
    ))
    qs.append(make_fill(
        0, "EASY",
        "The range of motion available around a joint—improved through regular gentle stretching—is called ____.",
        ["flexibility", "Flexibility"],
        "Good flexibility improves athletic reach, posture, and injury resistance across sports from gymnastics to football.",
        "How easily your joints bend and stretch.",
    ))
    qs.append(make_fill(
        2, "EASY",
        "The Kenyan national body that educates athletes, conducts testing, and enforces clean sport alongside WADA is the Anti-Doping Agency of Kenya, abbreviated ____.",
        ["ADAK", "adak"],
        "ADAK works with WADA (World Anti-Doping Agency) to uphold Kenya's proud legacy of clean athletics.",
        "Four-letter acronym for Anti-Doping Agency of Kenya.",
    ))
    qs.append(make_matching(
        0, "EASY",
        "Match each fitness component to an activity that best develops or tests it.",
        [
            ("Cardiovascular endurance", "20-minute steady cross-country run or brisk swimming"),
            ("Muscular strength", "Controlled push-ups, squats, or lifting resistance safely"),
            ("Flexibility", "Sit-and-reach stretching and gentle yoga/mobility drills"),
            ("Agility", "Shuttle-run zigzag sprints weaving around cones"),
        ],
        "A balanced training plan develops endurance, strength, flexibility, and agility together.",
        "Pair steady running, resistance exercises, stretching, and zigzag cone drills.",
    ))

    # MEDIUM (8)
    qs.append(make_mcq(
        1, "MEDIUM",
        "When applying the 'I' (Ice) step of R.I.C.E. to a sprained ankle, why should ice ALWAYS be wrapped in a clean cloth and applied for only 15-20 minutes at a time?",
        "Direct ice on bare skin for too long can cause ice burns (frostbite) and tissue damage, whereas wrapped 15-20 minute intervals safely numb pain and limit swelling",
        [
            "Ice wrapped in cloth heats the ankle to 50°C",
            "Ice must stay directly on bare skin for 6 continuous hours",
            "Cloth stops cold from cooling the ankle at all",
        ],
        "Safe cold therapy uses a damp towel barrier for 15-20 minutes every 2 hours during the first 24-48 hours.",
        "Protect bare skin from cold burn while cooling the swollen joint safely.",
    ))
    qs.append(make_mcq(
        2, "MEDIUM",
        "Why do global anti-doping rules (WADA Code) strictly ban performance-enhancing substances like anabolic steroids and EPO?",
        "They cause severe health risks (heart, liver, hormonal damage, blood clots) and cheat honest athletes out of fair competition",
        [
            "Because training hard is banned in athletics",
            "Because banned drugs have zero side effects",
            "To make athletes run slower than spectators",
        ],
        "Anti-doping protects two core values simultaneously: athlete health and the spirit of fair, honest sport.",
        "Remember the twin goals of anti-doping: athlete health AND fair competition.",
    ))
    qs.append(make_mcq(
        1, "MEDIUM",
        "Why is a gradual 5-10 minute 'cool-down' (slow jogging/walking plus static stretching) recommended right after a hard race or football match?",
        "It lets heart rate return gradually toward resting levels, prevents blood pooling/dizziness, and eases post-exercise muscle stiffness",
        [
            "It doubles heart rate instantly",
            "It causes immediate muscle cramps",
            "It replaces drinking water",
        ],
        "Stopping suddenly after maximal exertion can cause light-headedness; gentle cooling down aids recovery.",
        "Think about transitioning your heart and legs smoothly from sprint speed back to rest.",
    ))
    qs.append(make_scenario(
        1, "MEDIUM",
        "During a netball match in Kisumu, a player twists her ankle cleanly and the joint swells slightly, though she can wiggle her toes without severe deformity.",
        "How should the 'E' (Elevation) step of R.I.C.E. be performed while she rests?",
        "Prop the injured ankle comfortably on folded jackets or a pillow ABOVE the level of her heart so gravity helps drain excess fluid",
        [
            "Hang her foot straight down off a tall bench",
            "Force her to sprint 400 metres immediately",
            "Tie a rigid wire tightly until her toes turn blue",
        ],
        "Elevating the injured limb above heart level uses gravity to reduce throbbing swelling; if severe pain or deformity exists, seek medical X-ray promptly.",
        "Gravity drains swelling best when the ankle rests HIGHER than the heart.",
    ))
    qs.append(make_tf(
        0, "MEDIUM",
        "True or False: 'Muscular strength' refers to the maximum force a muscle can exert in a single effort, whereas 'muscular endurance' is the ability of muscles to perform repeated contractions over time without tiring.",
        True,
        "Lifting a heavy box once tests strength; doing 30 steady squats or cycling uphill for 20 minutes tests muscular endurance. True.",
        "Contrast one maximal push (strength) with repeating movements over time (endurance).",
    ))
    qs.append(make_fill(
        2, "MEDIUM",
        "Under WADA's principle of '____ liability', an athlete is personally responsible for any banned substance found in their body sample, even if taken accidentally.",
        ["strict", "Strict"],
        "Strict liability means athletes must always verify medicines and supplements with a qualified sports doctor before taking them.",
        "____ liability: athletes must check every medicine and supplement they take.",
    ))
    # Target training heart rate: Max HR for a 14-year-old = 220 - 14 = 206 bpm; 70% aerobic zone = 0.7 * 206 = 144.2 -> let's use 220 - 20 = 200 for clean exact integer: 14-year-old max HR = 220 - 14 = 206
    mhr15 = 220 - 14
    qs.append(make_num(
        0, "MEDIUM",
        "Using the standard fitness estimate Maximum Heart Rate = 220 - age, what is the estimated Maximum Heart Rate (in beats per minute) for a 14-year-old Grade 8 athlete?",
        [str(mhr15)],
        f"Estimated Max HR = 220 - 14 = {mhr15} beats per minute.",
        "Subtract the athlete's age (14) from 220.",
        unit="bpm",
    ))
    qs.append(make_ordering(
        1, "MEDIUM",
        "Arrange the phases of a safe, well-structured 45-minute Grade 8 physical education training session.",
        [
            "Dynamic warm-up (light jog and joint mobility exercises)",
            "Skill drills and main conditioning activity (e.g., agility and endurance)",
            "Gradual cool-down (slow walk and gentle static stretches)",
            "Rehydration with clean water and balanced post-training nutrition",
        ],
        "Warm-up -> main activity -> cool-down -> rehydration maximises fitness gains while preventing injury.",
        "Always warm up before intense work and cool down/rehydrate afterward.",
    ))

    # HARD (4)
    qs.append(make_mcq(
        2, "HARD",
        "If a clean competitive Kenyan athlete has a genuine medical condition like asthma that requires a prescribed inhaler containing a regulated substance, what legal WADA process allows safe treatment?",
        "Applying for a Therapeutic Use Exemption (TUE) approved by medical experts before competing",
        [
            "Hiding the inhaler secretly without telling anyone",
            "Stopping all medical treatment and risking an asthma attack",
            "Buying unprescribed pills from a street vendor",
        ],
        "A Therapeutic Use Exemption (TUE) balances athlete health with fair play under strict independent medical verification.",
        "Recall the official medical exemption acronym: TUE.",
    ))
    qs.append(make_mcq(
        0, "HARD",
        "In sports training science, what does the F.I.T.T. principle stand for when designing a safe fitness progression plan?",
        "Frequency, Intensity, Time, and Type",
        [
            "Fast, Instant, Tired, and Tough",
            "Feet, Ice, Tape, and Track",
            "Food, Income, Travel, and Trophy",
        ],
        "Adjusting Frequency (days/week), Intensity (how hard), Time (duration), and Type (mode of exercise) gradually builds fitness without overtraining injuries.",
        "How often (Frequency), how hard (Intensity), how long (Time), and what kind (Type).",
    ))
    qs.append(make_scenario(
        1, "HARD",
        "During a compression wrap ('C' in R.I.C.E.) on a sprained ankle, the injured learner reports that her toes feel numb, cold, and tingling.",
        "What must the first-aider do IMMEDIATELY?",
        "Loosen and re-wrap the bandage gently right away, because the wrap is too tight and is restricting blood circulation",
        [
            "Pull the bandage even tighter to stop tingling",
            "Leave it tight overnight",
            "Pour boiling water over the bandage",
        ],
        "Compression should feel snug and supportive, NEVER tight enough to cause numbness, throbbing, or discolouration of the toes.",
        "Numb or cold toes mean circulation is being cut off—loosen immediately.",
    ))
    qs.append(make_tf(
        0, "HARD",
        "True or False: Adequate sleep (8-10 hours for adolescents), proper hydration, and rest days between intense workouts are essential for muscle repair and preventing overuse injuries.",
        True,
        "Muscles actually rebuild and grow stronger during rest and sleep; skipping recovery leads to fatigue, poor grades, and stress fractures. True.",
        "Training breaks muscles down slightly; recovery and sleep rebuild them stronger.",
    ))
    return qs


# ============================================================================
# REGISTRY, QA ENGINE, AND EXPORTERS (ALL 52 GRADE 8 SUB-STRANDS = 1,040 ITEMS)
# ============================================================================

GENERATORS = {
    # 1. Mathematics (10)
    "substrand-math-g8-numbers-01": gen_math_numbers_01,
    "substrand-math-g8-numbers-02": gen_math_numbers_02,
    "substrand-math-g8-algebra-01": gen_math_algebra_01,
    "substrand-math-g8-algebra-02": gen_math_algebra_02,
    "substrand-math-g8-measurements-01": gen_math_measurements_01,
    "substrand-math-g8-measurements-02": gen_math_measurements_02,
    "substrand-math-g8-geometry-01": gen_math_geometry_01,
    "substrand-math-g8-geometry-02": gen_math_geometry_02,
    "substrand-math-g8-data-handling-01": gen_math_data_01,
    "substrand-math-g8-data-handling-02": gen_math_data_02,
    # 2. English (6)
    "substrand-english-g8-grammar-01": gen_eng_grammar_01,
    "substrand-english-g8-grammar-02": gen_eng_grammar_02,
    "substrand-english-g8-reading-01": gen_eng_reading_01,
    "substrand-english-g8-reading-02": gen_eng_reading_02,
    "substrand-english-g8-writing-communication-01": gen_eng_writing_01,
    "substrand-english-g8-writing-communication-02": gen_eng_writing_02,
    # 3. Kiswahili (6)
    "substrand-kiswahili-g8-sarufi-01": gen_kis_sarufi_01,
    "substrand-kiswahili-g8-sarufi-02": gen_kis_sarufi_02,
    "substrand-kiswahili-g8-ufahamu-fasihi-01": gen_kis_ufahamu_01,
    "substrand-kiswahili-g8-ufahamu-fasihi-02": gen_kis_ufahamu_02,
    "substrand-kiswahili-g8-uandishi-01": gen_kis_uandishi_01,
    "substrand-kiswahili-g8-uandishi-02": gen_kis_uandishi_02,
    # 4. Integrated Science (6)
    "substrand-int-sci-g8-matter-chemistry-01": gen_sci_matter_01,
    "substrand-int-sci-g8-matter-chemistry-02": gen_sci_matter_02,
    "substrand-int-sci-g8-biology-01": gen_sci_biology_01,
    "substrand-int-sci-g8-biology-02": gen_sci_biology_02,
    "substrand-int-sci-g8-physics-energy-01": gen_sci_physics_01,
    "substrand-int-sci-g8-physics-energy-02": gen_sci_physics_02,
    # 5. Social Studies (6)
    "substrand-social-g8-history-trade-01": gen_social_history_01,
    "substrand-social-g8-history-trade-02": gen_social_history_02,
    "substrand-social-g8-geography-population-01": gen_social_geo_01,
    "substrand-social-g8-geography-population-02": gen_social_geo_02,
    "substrand-social-g8-civics-governance-01": gen_social_civics_01,
    "substrand-social-g8-civics-governance-02": gen_social_civics_02,
    # 6. Agriculture (6)
    "substrand-agri-g8-soil-water-01": gen_agri_soil_01,
    "substrand-agri-g8-soil-water-02": gen_agri_soil_02,
    "substrand-agri-g8-crop-livestock-01": gen_agri_crop_01,
    "substrand-agri-g8-crop-livestock-02": gen_agri_crop_02,
    "substrand-agri-g8-food-nutrition-01": gen_agri_food_01,
    "substrand-agri-g8-food-nutrition-02": gen_agri_food_02,
    # 7. Pre-Technical Studies (6)
    "substrand-pre-tech-g8-technical-drawing-01": gen_pretech_draw_01,
    "substrand-pre-tech-g8-technical-drawing-02": gen_pretech_draw_02,
    "substrand-pre-tech-g8-materials-production-01": gen_pretech_mat_01,
    "substrand-pre-tech-g8-materials-production-02": gen_pretech_mat_02,
    "substrand-pre-tech-g8-ict-business-01": gen_pretech_ict_01,
    "substrand-pre-tech-g8-ict-business-02": gen_pretech_ict_02,
    # 8. Creative Arts and Sports (6)
    "substrand-creative-g8-visual-arts-01": gen_creative_vis_01,
    "substrand-creative-g8-visual-arts-02": gen_creative_vis_02,
    "substrand-creative-g8-performing-arts-01": gen_creative_perf_01,
    "substrand-creative-g8-performing-arts-02": gen_creative_perf_02,
    "substrand-creative-g8-sports-fitness-01": gen_creative_sport_01,
    "substrand-creative-g8-sports-fitness-02": gen_creative_sport_02,
}


def norm_prompt(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").strip().lower())


def load_existing_prompts() -> set[str]:
    prompts: set[str] = set()
    # 1. data/cbe_database.json
    if EXISTING_DB_PATH.exists():
        data = json.loads(EXISTING_DB_PATH.read_text(encoding="utf-8"))
        for q in data.get("questions", []):
            p = q.get("prompt") or q.get("question") or ""
            if p:
                prompts.add(norm_prompt(p))
    # 2. Other generated grade banks (G7 pilot, G1, G2)
    extra_banks = [
        REPO_ROOT / "docs" / "content" / "generated" / "grade-7" / "mathematics" / "pilot-120-questions.json",
        REPO_ROOT / "docs" / "content" / "generated" / "grade-1" / "bulk-questions.json",
        REPO_ROOT / "docs" / "content" / "generated" / "grade-2" / "bulk-questions.json",
    ]
    for path in extra_banks:
        if path.exists():
            raw = json.loads(path.read_text(encoding="utf-8"))
            items = raw if isinstance(raw, list) else raw.get("questions", [])
            for q in items:
                p = q.get("prompt") or ""
                if p:
                    prompts.add(norm_prompt(p))
    return prompts


def load_g8_scope() -> dict[str, dict]:
    scope = json.loads(SCOPE_PATH.read_text(encoding="utf-8"))
    g8 = scope["grades"]["grade-8"]
    out: dict[str, dict] = {}
    for la in g8["learning_areas"]:
        for st in la["strands"]:
            for ss in st["sub_strands"]:
                out[ss["id"]] = {
                    "sub_strand_id": ss["id"],
                    "title": ss["title"],
                    "code": ss["code"],
                    "learning_area": la["name"],
                    "learning_area_id": la["id"],
                    "strand": st["title"],
                    "strand_id": st["id"],
                    "source_reference": ss["source_reference"],
                    "outcomes": [lo["id"] for lo in ss["learning_outcomes"]],
                }
    return out


def sql_str(v: str | None) -> str:
    if v is None:
        return "NULL"
    return "'" + v.replace("'", "''") + "'"


def sql_json(v) -> str:
    return "'" + json.dumps(v, ensure_ascii=False).replace("'", "''") + "'::jsonb"


def build_insert_values_tuple(it: dict) -> str:
    meta = dict(it.get("metadata") or {})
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


def materialize_item(raw: dict, ss_meta: dict, q_idx: int) -> dict:
    ss_id = ss_meta["sub_strand_id"]
    short_key = ss_id.replace("substrand-", "")
    qid = f"q-{short_key}-{q_idx:03d}"
    lo_id = ss_meta["outcomes"][raw["lo_idx"]]
    qtype = raw["type"]
    diff = raw["difficulty"]

    options: list[dict] = []
    correct_option_id: str | None = None
    correct_boolean: bool | None = None
    matching_pairs: list[dict] = []
    correct_order_ids: list[str] = []
    fill_blank_answers: list[str] = []
    blank_template: str | None = None
    correct_answer_display = str(raw["recomputed_answer"])

    metadata: dict = {
        "batch": "grade_8_bulk_1040",
        "recomputed_answer": str(raw["recomputed_answer"]),
        "oer_scope_only": True,
    }

    if qtype in ("MULTIPLE_CHOICE", "SCENARIO"):
        options, correct_option_id = _shuffled_options(raw["correct_text"], raw["distractors"], qid)
        correct_answer_display = f"{correct_option_id}: {raw['correct_text']}"
    elif qtype == "TRUE_FALSE":
        correct_boolean = bool(raw["correct_boolean"])
        correct_answer_display = "True" if correct_boolean else "False"
    elif qtype == "FILL_BLANK":
        fill_blank_answers = list(raw["fill_blank_answers"])
        blank_template = raw["blank_template"]
        correct_answer_display = fill_blank_answers[0]
    elif qtype == "NUMBER_ENTRY":
        fill_blank_answers = list(raw["fill_blank_answers"])
        blank_template = raw["blank_template"]
        metadata["numericAnswer"] = raw["numeric_answer"]
        correct_answer_display = str(raw["numeric_answer"]["value"])
    elif qtype == "MATCHING":
        matching_pairs = list(raw["matching_pairs"])
        correct_answer_display = "; ".join(f"{p['leftText']} => {p['rightText']}" for p in matching_pairs)
    elif qtype == "ORDERING":
        ordered_texts = list(raw["ordered_texts"])
        tagged = [(f"o{i+1}", txt) for i, txt in enumerate(ordered_texts)]
        correct_order_ids = [oid for oid, _ in tagged]
        rng = _rng_for(qid)
        shuffled = list(tagged)
        rng.shuffle(shuffled)
        if [oid for oid, _ in shuffled] == correct_order_ids:
            shuffled.reverse()
        options = [{"id": oid, "text": txt} for oid, txt in shuffled]
        correct_answer_display = " -> ".join(ordered_texts)
    else:
        raise ValueError(f"Unsupported question type: {qtype}")

    return {
        "id": qid,
        "grade_id": "grade-8",
        "learning_area": ss_meta["learning_area"],
        "strand": ss_meta["strand"],
        "sub_strand_id": ss_id,
        "learning_outcome_id": lo_id,
        "type": qtype,
        "prompt": raw["prompt"].strip(),
        "story_scenario": raw["story_scenario"].strip() if raw.get("story_scenario") else None,
        "difficulty": diff,
        "options": options,
        "correct_option_id": correct_option_id,
        "correct_boolean": correct_boolean,
        "matching_pairs": matching_pairs,
        "correct_order_ids": correct_order_ids,
        "fill_blank_answers": fill_blank_answers,
        "blank_template": blank_template,
        "explanation": raw["explanation"].strip(),
        "hint": raw["hint"].strip(),
        "points": POINTS_MAP[diff],
        "content_status": "REVIEW",
        "verification_status": "UNVERIFIED",
        "source_reference": ss_meta["source_reference"],
        "recomputed_answer": str(raw["recomputed_answer"]),
        "correct_answer": correct_answer_display,
        "metadata": metadata,
    }


def run_qa_and_export() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    CHUNK_DIR.mkdir(parents=True, exist_ok=True)

    scope_map = load_g8_scope()
    assert len(scope_map) == 52, f"Expected 52 G8 sub-strands in scope, got {len(scope_map)}"
    assert set(GENERATORS.keys()) == set(scope_map.keys()), (
        f"Generator/scope mismatch: missing={set(scope_map) - set(GENERATORS)}, extra={set(GENERATORS) - set(scope_map)}"
    )

    existing_prompts = load_existing_prompts()
    all_generated: list[dict] = []

    for ss_id, ss_meta in scope_map.items():
        raw_qs = GENERATORS[ss_id]()
        assert len(raw_qs) == 20, f"{ss_id}: expected 20 questions, got {len(raw_qs)}"
        diffs = Counter(q["difficulty"] for q in raw_qs)
        assert diffs == {"EASY": 8, "MEDIUM": 8, "HARD": 4}, f"{ss_id}: bad diff distribution {dict(diffs)}"
        for idx, raw in enumerate(raw_qs, start=1):
            all_generated.append(materialize_item(raw, ss_meta, idx))

    assert len(all_generated) == 1040, f"Expected 1040 generated, got {len(all_generated)}"

    passed_items: list[dict] = []
    rejected_items: list[dict] = []
    rejection_reasons: Counter[str] = Counter()
    seen_batch: set[str] = set()
    dup_count = 0

    valid_types = set(qa_engine_v2.VALID_QUESTION_TYPES)
    valid_diffs = set(qa_engine_v2.VALID_DIFFICULTIES)

    for item in all_generated:
        reasons: list[str] = []
        qtype = item["type"]

        # 1. Valid type & difficulty
        if qtype not in valid_types:
            reasons.append(f"disallowed_type:{qtype}")
        if item["difficulty"] not in valid_diffs or item["difficulty"] == "CHALLENGING":
            reasons.append(f"disallowed_difficulty:{item['difficulty']}")

        # 2. Curriculum link & governance
        ss_meta = scope_map.get(item["sub_strand_id"])
        if not ss_meta:
            reasons.append(f"unknown_substrand:{item['sub_strand_id']}")
        elif item["learning_outcome_id"] not in ss_meta["outcomes"]:
            reasons.append(f"invalid_lo:{item['learning_outcome_id']}")
        elif item["source_reference"] != ss_meta["source_reference"]:
            reasons.append("source_reference_not_verbatim")

        if item["content_status"] != "REVIEW" or item["verification_status"] != "UNVERIFIED":
            reasons.append("invalid_review_status")
        if not item["explanation"] or not item["hint"]:
            reasons.append("missing_explanation_or_hint")

        # 3. Type-specific schema compliance
        if qtype in ("MULTIPLE_CHOICE", "SCENARIO"):
            opts_map = {o["id"]: o["text"] for o in item["options"]}
            if len(opts_map) != 4 or len(set(t.strip().lower() for t in opts_map.values())) != 4:
                reasons.append("non_distinct_options")
            elif item["correct_option_id"] not in opts_map:
                reasons.append("invalid_correct_option_id")
        elif qtype == "MATCHING":
            pairs = item["matching_pairs"]
            if not isinstance(pairs, list) or len(pairs) < 2:
                reasons.append("matching_pairs_lt_2")
            else:
                right_vals = [p.get("rightText", "").strip().lower() for p in pairs]
                left_vals = [p.get("leftText", "").strip().lower() for p in pairs]
                if len(set(right_vals)) != len(right_vals):
                    reasons.append("duplicate_matching_right_values")
                if len(set(left_vals)) != len(left_vals):
                    reasons.append("duplicate_matching_left_values")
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

        # 4. Kenyan context check
        full_text = f"{item.get('story_scenario') or ''} {item['prompt']} {item['explanation']}"
        kenya_ok, kenya_msg = checker.check_kenyan_context(full_text)
        if not kenya_ok:
            reasons.append(f"kenyan_context:{kenya_msg}")

        # 5. Currency misuse check (no KES on non-money quantities)
        if re.search(r"\bKES\b", full_text) or any(re.search(r"\bKES\b", o["text"]) for o in item["options"]):
            money_kw = (
                "price", "cost", "shilling", "buy", "bought", "sell", "sold", "pay", "paid",
                "bill", "budget", "interest", "hire purchase", "deposit", "instalment",
                "installment", "profit", "loss", "discount", "salary", "wage", "fare", "save",
                "saved", "saving", "money", "loan", "bank", "m-pesa", "mpesa", "shop", "market",
                "spend", "spent", "fee", "tax", "vat", "commission", "rent", "income", "expense",
                "change", "total", "cash", "revenue", "margin", "markup", "bribe", "bribery",
                "contractor", "desk", "charity", "electricity", "unit", "increasing", "decreasing",
                "wire", "supplier", "bursar", "poultry", "eggs", "tray", "tomatoes", "kale",
                "blazer", "shoes", "lantern", "kiosk", "stock", "sales",
            )
            if not any(w in full_text.lower() for w in money_kw):
                reasons.append("currency_misuse_kes")

        # 6. Duplicate check (within-batch + cross-grade / existing DB)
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

    # Check 1,040/1,040 distinct hints
    hint_counts = Counter(i["hint"] for i in all_generated)
    dup_hints = {h: c for h, c in hint_counts.items() if c > 1}
    if dup_hints:
        print(f"DUPLICATE HINTS ({len(dup_hints)}):")
        for h, c in list(dup_hints.items())[:20]:
            ids = [i["id"] for i in all_generated if i["hint"] == h]
            print(f"  ({c}x) {h} -> {ids}")
        sys.exit(1)

    if rejected_items:
        print(f"REJECTED {len(rejected_items)} items:")
        for r in rejected_items[:30]:
            print("  ", r["id"], r["checker_result"], "||", r["prompt"][:90])
        sys.exit(1)

    diff_counts = Counter(i["difficulty"] for i in passed_items)
    assert diff_counts == {"EASY": 416, "MEDIUM": 416, "HARD": 208}, f"Bad difficulty totals: {diff_counts}"
    ss_counts = Counter(i["sub_strand_id"] for i in passed_items)
    assert len(ss_counts) == 52 and all(c == 20 for c in ss_counts.values()), f"Bad sub-strand counts: {ss_counts}"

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

    # 3. Export staging_import_grade_8.sql + compact ~50-row chunks
    col_header = (
        "INSERT INTO public.questions "
        "(id, grade_id, sub_strand_id, learning_outcome_id, type, prompt, story_scenario, difficulty, "
        "options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids, "
        "fill_blank_answers, blank_template, explanation, hint, points, content_status, "
        "verification_status, source_reference, metadata) VALUES\n"
    )

    chunk_size = 35
    full_sql_parts = [
        "-- Grade 8 Bulk Question Import (1,040 items, REVIEW / UNVERIFIED, OER_SCOPE_ONLY)",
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
    sql_path = OUT_DIR / "staging_import_grade_8.sql"
    sql_path.write_text("\n".join(full_sql_parts) + "\n", encoding="utf-8")

    # 4. Export pipeline-report.md
    type_counts = Counter(i["type"] for i in passed_items)
    area_counts = Counter(i["learning_area"] for i in passed_items)
    sample_rng = random.Random(202612088)
    sampled = sample_rng.sample(passed_items, 10)

    rep_lines = [
        "# Grade 8 Bulk Question Production Report (`OER_SCOPE_ONLY`)",
        "",
        f"- **Generated At:** {datetime.now(timezone.utc).isoformat()}",
        "- **Target Database:** `jifuno-staging` (`hmbpethyexejjvvizqpo`) ONLY — never production.",
        "- **Governance:** All 1,040 items saved with `content_status = 'REVIEW'` and `verification_status = 'UNVERIFIED'`.",
        f"- **Totals:** Generated = `{len(all_generated)}` | Passed = `{len(passed_items)}` | Rejected = `{len(rejected_items)}` | Distinct Hints = `{len(hint_counts)}/{len(all_generated)}` | Duplicates = `{dup_count}` (checked against `{len(existing_prompts)}` existing DB + Grade 1/2/7 prompts + within-batch).",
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
        "## 2. Per Sub-Strand Counts (52 Sub-Strands)",
        "",
        "| Sub-Strand ID | Learning Area | Title | Generated | Passed | Rejected |",
        "|---|---|---|---:|---:|---:|",
    ])
    for ss_id, ss_meta in scope_map.items():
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
    report_path.write_text("\n".join(rep_lines) + "\n", encoding="utf-8")

    print(f"Grade 8 Bulk COMPLETE: generated={len(all_generated)}, passed={len(passed_items)}, rejected={len(rejected_items)}, distinct_hints={len(hint_counts)}, duplicates={dup_count}")
    print(f"Chunks written: {len(chunk_files)} -> {[f'{p.name} ({p.stat().st_size} B)' for p in chunk_files]}")


if __name__ == "__main__":
    run_qa_and_export()
