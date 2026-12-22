#!/usr/bin/env python3
"""
Grade 9 Bulk Question Production Pipeline for Jifuno (OER_SCOPE_ONLY).

Generates 1,040 original, Grade 9 Junior School (KJSEA-ready), Kenyan-context
questions across all 8 core learning areas, 26 strands, 52 sub-strands, and
156 learning outcomes (20 questions per sub-strand: 8 EASY, 8 MEDIUM, 4 HARD).

All items are emitted with:
  - content_status = 'REVIEW'
  - verification_status = 'UNVERIFIED'
  - source_reference copied verbatim from the sub-strand scope JSON

Outputs:
  - docs/content/generated/grade-9/bulk-questions.json
  - docs/content/generated/grade-9/teacher-review.csv
  - docs/content/generated/grade-9/pipeline-report.md
  - docs/content/generated/grade-9/staging_import_grade_9.sql
  - Compact multi-row SQL chunks in scratch/q_chunks_g9/ for staging import
"""

from __future__ import annotations

import csv
import hashlib
import json
import math
import random
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from fractions import Fraction
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[2]
PIPELINE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(PIPELINE_DIR))

import checker
import qa_engine_v2

SCOPE_PATH = REPO_ROOT / "docs" / "curriculum" / "scope" / "oer_core_scope_grades_1_2_7_8_9.json"
OUT_DIR = REPO_ROOT / "docs" / "content" / "generated" / "grade-9"
CHUNKS_DIR = Path(
    r"C:\Users\Aranza\.gemini\antigravity\brain\3e19a6d3-167c-48b8-a24c-cc87a7438b55\scratch\q_chunks_g9"
)

POINTS_BY_DIFFICULTY = {"EASY": 10, "MEDIUM": 15, "HARD": 20}


def _rng_for(seed_text: str) -> random.Random:
    digest = hashlib.sha256(seed_text.encode("utf-8")).hexdigest()
    return random.Random(int(digest[:16], 16))


def _norm_prompt(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s]", "", text.lower())).strip()


def _shuffle_options(
    correct_text: str, distractors: list[str], seed_key: str
) -> tuple[list[dict[str, str]], str]:
    """Build 4 distinct shuffled options [{'id': 'A', 'text': ...}, ...] and return (options, correct_id)."""
    raw = [str(correct_text).strip()] + [str(d).strip() for d in distractors]
    if len(raw) != 4:
        raise ValueError(f"Expected 4 options for {seed_key}, got {len(raw)}: {raw}")
    if len(set(x.lower() for x in raw)) != 4:
        raise ValueError(f"Duplicate option text detected for {seed_key}: {raw}")
    rng = _rng_for(seed_key)
    order = list(range(4))
    rng.shuffle(order)
    labels = ["A", "B", "C", "D"]
    options = []
    correct_id = ""
    for pos, orig_idx in enumerate(order):
        lbl = labels[pos]
        options.append({"id": lbl, "text": raw[orig_idx]})
        if orig_idx == 0:
            correct_id = lbl
    return options, correct_id


def make_mcq(
    difficulty: str,
    lo_idx: int,
    prompt: str,
    correct: str,
    distractors: list[str],
    explanation: str,
    hint: str,
    qtype: str = "MULTIPLE_CHOICE",
    story_scenario: str | None = None,
) -> dict[str, Any]:
    return {
        "type": qtype,
        "difficulty": difficulty,
        "lo_idx": lo_idx,
        "prompt": prompt.strip(),
        "story_scenario": story_scenario.strip() if story_scenario else None,
        "correct_text": str(correct).strip(),
        "distractors": [str(d).strip() for d in distractors],
        "explanation": explanation.strip(),
        "hint": hint.strip(),
    }


def make_scenario(
    difficulty: str,
    lo_idx: int,
    story: str,
    prompt: str,
    correct: str,
    distractors: list[str],
    explanation: str,
    hint: str,
) -> dict[str, Any]:
    return make_mcq(
        difficulty=difficulty,
        lo_idx=lo_idx,
        prompt=prompt,
        correct=correct,
        distractors=distractors,
        explanation=explanation,
        hint=hint,
        qtype="SCENARIO",
        story_scenario=story,
    )


def make_tf(
    difficulty: str,
    lo_idx: int,
    prompt: str,
    correct_boolean: bool,
    explanation: str,
    hint: str,
) -> dict[str, Any]:
    return {
        "type": "TRUE_FALSE",
        "difficulty": difficulty,
        "lo_idx": lo_idx,
        "prompt": prompt.strip(),
        "correct_boolean": bool(correct_boolean),
        "explanation": explanation.strip(),
        "hint": hint.strip(),
    }


def make_fill(
    difficulty: str,
    lo_idx: int,
    prompt: str,
    blank_template: str,
    answers: list[str],
    explanation: str,
    hint: str,
) -> dict[str, Any]:
    if "____" not in blank_template:
        raise ValueError(f"FILL_BLANK template must contain '____': {blank_template}")
    return {
        "type": "FILL_BLANK",
        "difficulty": difficulty,
        "lo_idx": lo_idx,
        "prompt": prompt.strip(),
        "blank_template": blank_template.strip(),
        "fill_blank_answers": [str(a).strip() for a in answers],
        "explanation": explanation.strip(),
        "hint": hint.strip(),
    }


def _infer_numeric_unit(prompt: str, blank_template: str, answers: list[str]) -> str:
    tpl = blank_template.strip()
    if "KES ____" in tpl:
        return "KES"
    if "____%" in tpl:
        return "%"
    m = re.search(r"____\s*([A-Za-z0-9/^]+)", tpl)
    if m:
        return m.group(1)
    if "matches" in tpl.lower():
        return "matches"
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
    difficulty: str,
    lo_idx: int,
    prompt: str,
    blank_template: str,
    answers: list[str],
    explanation: str,
    hint: str,
    *,
    unit: str | None = None,
) -> dict[str, Any]:
    resolved_unit = unit if unit is not None else _infer_numeric_unit(prompt, blank_template, answers)
    variants, num_val = _build_numeric_variants(answers, resolved_unit)
    return {
        "type": "NUMBER_ENTRY",
        "difficulty": difficulty,
        "lo_idx": lo_idx,
        "prompt": prompt.strip(),
        "blank_template": blank_template.strip(),
        "fill_blank_answers": variants,
        "numeric_answer": {"value": num_val, "tolerance": 0, "unit": resolved_unit},
        "explanation": explanation.strip(),
        "hint": hint.strip(),
    }


def make_matching(
    difficulty: str,
    lo_idx: int,
    prompt: str,
    pairs: list[tuple[str, str]],
    explanation: str,
    hint: str,
) -> dict[str, Any]:
    matching_pairs = [
        {"id": f"p{i+1}", "leftId": f"m{i+1}", "rightId": f"r{i+1}", "leftText": left.strip(), "rightText": right.strip()}
        for i, (left, right) in enumerate(pairs)
    ]
    return {
        "type": "MATCHING",
        "difficulty": difficulty,
        "lo_idx": lo_idx,
        "prompt": prompt.strip(),
        "matching_pairs": matching_pairs,
        "explanation": explanation.strip(),
        "hint": hint.strip(),
    }


def make_ordering(
    difficulty: str,
    lo_idx: int,
    prompt: str,
    ordered_items: list[str],
    explanation: str,
    hint: str,
) -> dict[str, Any]:
    return {
        "type": "ORDERING",
        "difficulty": difficulty,
        "lo_idx": lo_idx,
        "prompt": prompt.strip(),
        "ordered_items": [x.strip() for x in ordered_items],
        "explanation": explanation.strip(),
        "hint": hint.strip(),
    }


def fmt_kes(val: float | int) -> str:
    if abs(val - round(val)) < 1e-6:
        return f"KES {int(round(val)):,}"
    return f"KES {val:,.2f}"


# =============================================================================
# 1. MATHEMATICS (10 sub-strands x 20 = 200 questions)
#    All numerical answers & distractors computed programmatically.
# =============================================================================

def build_math_numbers_01() -> list[dict[str, Any]]:
    """Indices, Standard Form and Cubes/Cube Roots."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    val1 = 2 ** (3 + 4)
    qs.append(make_mcq(
        "EASY", 0,
        "Simplify 2^3 x 2^4 and give its numerical value.",
        f"{val1}", [f"{2**12}", f"{2**1}", f"{14}"],
        f"When multiplying powers with the same base, add the exponents: 2^(3+4) = 2^7 = {val1}.",
        "Add the indices when the bases are identical and multiplied."
    ))
    val2 = 5 ** (6 - 4)
    qs.append(make_mcq(
        "EASY", 0,
        "Evaluate 5^6 / 5^4 using the division law of indices.",
        f"{val2}", [f"{5**10}", f"{10}", f"{5**3}"],
        f"Subtract the exponents when dividing equal bases: 5^(6-4) = 5^2 = {val2}.",
        "Keep the base 5 and subtract the lower exponent from the upper exponent."
    ))
    qs.append(make_mcq(
        "EASY", 0,
        "What is the value of 19^0 + 4^0?",
        f"{19**0 + 4**0}", ["0", "23", "1"],
        "Any non-zero number raised to the power zero equals 1, so 19^0 + 4^0 = 1 + 1 = 2.",
        "Remember that a^0 = 1 for any non-zero number a."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "Kenya's Lake Victoria covers approximately 68,800 km^2. Express 68,800 in standard form.",
        "6.88 x 10^4", ["68.8 x 10^3", "6.88 x 10^5", "0.688 x 10^5"],
        "Move the decimal point 4 places left from 68,800 to get 6.88, giving 6.88 x 10^4.",
        "In standard form a x 10^n, a must satisfy 1 <= a < 10."
    ))
    c5 = 6 ** 3
    qs.append(make_mcq(
        "EASY", 2,
        "Find the cube of 6 (that is, 6^3).",
        f"{c5}", [f"{6*3}", f"{6**2}", f"{7**3}"],
        f"The cube of 6 is 6 x 6 x 6 = {c5}.",
        "Multiply 6 by itself three times."
    ))
    qs.append(make_tf(
        "EASY", 0,
        "True or False: For any non-zero number a, a^(-2) is equal to 1 / a^2.",
        True,
        "By the negative index law, a^(-n) = 1 / a^n, so a^(-2) = 1 / a^2 is true.",
        "A negative exponent indicates the reciprocal of the positive power."
    ))
    qs.append(make_tf(
        "EASY", 1,
        "True or False: 42.5 x 10^3 is correctly written in standard form.",
        False,
        "In standard form a x 10^n, the coefficient a must be at least 1 and less than 10; 42.5 is too large and should be 4.25 x 10^4.",
        "Check whether the number before the multiplication sign lies between 1 and 10."
    ))
    cr8 = round(343 ** (1 / 3))
    qs.append(make_fill(
        "EASY", 2,
        "Complete the statement for the cube root of 343.",
        "Since 343 = 7 x 7 x 7, the cube root of 343 is ____.",
        [str(cr8)],
        f"Prime factorising 343 gives 7^3, so its cube root is {cr8}.",
        "Test small prime numbers cubed: 3^3 = 27, 5^3 = 125, 7^3 = 343."
    ))
    # 8 MEDIUM
    val9 = (3 ** 2) ** 3 // (3 ** 4)
    qs.append(make_mcq(
        "MEDIUM", 0,
        "Evaluate (3^2)^3 / 3^4.",
        f"{val9}", [f"{3**1}", f"{3**3}", f"{3**4}"],
        f"First multiply powers: (3^2)^3 = 3^6. Then divide by 3^4: 3^(6-4) = 3^2 = {val9}.",
        "Use (a^m)^n = a^(mn) before applying the division law."
    ))
    qs.append(make_mcq(
        "MEDIUM", 1,
        "A malaria parasite measures 0.0000024 m across. Express 0.0000024 in standard form.",
        "2.4 x 10^-6", ["2.4 x 10^-5", "24 x 10^-7", "2.4 x 10^6"],
        "Moving the decimal point 6 places to the right gives 2.4, so 0.0000024 = 2.4 x 10^-6.",
        "Count how many places the decimal point shifts right to reach 2.4."
    ))
    cr11 = round(1728 ** (1 / 3))
    qs.append(make_mcq(
        "MEDIUM", 2,
        "Using prime factorisation (1728 = 2^6 x 3^3), find the cube root of 1728.",
        f"{cr11}", [f"{cr11 - 3}", f"{cr11 + 4}", f"{cr11 * 2}"],
        f"Divide each prime exponent by 3: 2^(6/3) x 3^(3/3) = 2^2 x 3 = 4 x 3 = {cr11}.",
        "Group prime factors into triples and take one factor from each triple."
    ))
    qs.append(make_scenario(
        "MEDIUM", 1,
        "During a Grade 9 science fair in Nakuru, Amani compares Kenya's estimated population of 5.4 x 10^7 people with Nakuru County's population of 2.2 x 10^6 people.",
        "How many more people live in Kenya than in Nakuru County, expressed in standard form?",
        "5.18 x 10^7", ["3.2 x 10^7", "5.18 x 10^6", "3.2 x 10^1"],
        "Rewrite 2.2 x 10^6 as 0.22 x 10^7, then subtract: (5.4 - 0.22) x 10^7 = 5.18 x 10^7.",
        "Convert both numbers to the same power of 10 before subtracting."
    ))
    sc13 = round(2744 ** (1 / 3))
    qs.append(make_scenario(
        "MEDIUM", 2,
        "A Naivasha flower farm packs roses into cubical export crates with a volume of 2,744 cm^3 each.",
        "What is the internal edge length of each cubical crate in centimetres?",
        f"{sc13} cm", [f"{sc13 - 2} cm", f"{sc13 + 2} cm", f"{sc13 + 4} cm"],
        f"Factorise 2744 = 2^3 x 7^3, so the cube root is 2 x 7 = {sc13} cm.",
        "The edge length of a cube is the cube root of its volume."
    ))
    qs.append(make_tf(
        "MEDIUM", 2,
        "True or False: The cube root of 8,000 is 200.",
        False,
        "20^3 = 20 x 20 x 20 = 8,000, whereas 200^3 = 8,000,000. Therefore the cube root of 8,000 is 20.",
        "Check by cubing 200 and comparing with 8,000."
    ))
    ans15 = round(5832 ** (1 / 3))
    qs.append(make_num(
        "MEDIUM", 2,
        "Find the cube root of 5,832 using prime factorisation (5,832 = 2^3 x 3^6).",
        "Cube root of 5,832 = ____",
        [str(ans15)],
        f"Dividing exponents by 3 gives 2^1 x 3^2 = 2 x 9 = {ans15}.",
        "Divide each exponent in 2^3 x 3^6 by 3."
    ))
    qs.append(make_matching(
        "MEDIUM", 0,
        "Match each index expression to its simplified value.",
        [
            ("2^-3", "1/8"),
            ("4^0", "1"),
            ("3^4 / 3^2", "9"),
            ("(2^2)^2", "16"),
        ],
        "2^-3 = 1/8, 4^0 = 1, 3^(4-2) = 9, and 2^(2x2) = 16.",
        "Apply the negative, zero, division, and power-of-a-power laws."
    ))
    # 4 HARD
    num17 = 4 * (2 ** 3)
    qs.append(make_scenario(
        "HARD", 0,
        "A cybersecurity club in Nairobi models password combinations using powers of 2. They evaluate the expression (2^5 x 4^2) / 2^4.",
        "What is the exact value of (2^5 x 4^2) / 2^4?",
        f"{num17}", [f"{2**4}", f"{2**6}", f"{2**3}"],
        f"Write 4^2 as (2^2)^2 = 2^4. Then (2^5 x 2^4) / 2^4 = 2^5 = {num17}.",
        "Express 4 as 2^2 so every term has base 2."
    ))
    # (3.6 x 10^8) / (1.2 x 10^3) = 3.0 x 10^5
    qs.append(make_fill(
        "HARD", 1,
        "Olkaria geothermal plant generates 3.6 x 10^8 Wh of energy distributed evenly across 1.2 x 10^3 rural microgrids.",
        "Each microgrid receives ____ x 10^5 Wh of energy (write the coefficient as a whole number).",
        ["3", "3.0"],
        "(3.6 / 1.2) x 10^(8-3) = 3 x 10^5 Wh per microgrid.",
        "Divide the decimal coefficients and subtract the powers of 10."
    ))
    # Solve 2^(x-1) = 1/16 => x - 1 = -4 => x = -3
    qs.append(make_num(
        "HARD", 0,
        "Solve for x in the exponential equation 2^(x - 1) = 1/16.",
        "x = ____",
        ["-3"],
        "Rewrite 1/16 as 2^-4. Equating exponents gives x - 1 = -4, so x = -3.",
        "Express 1/16 as a negative power of 2."
    ))
    qs.append(make_ordering(
        "HARD", 1,
        "Arrange these values in ascending order from smallest to largest.",
        ["4.5 x 10^-3", "2.5 x 10^-2", "3.1 x 10^2", "1.9 x 10^3"],
        "Comparing exponents of 10 first gives 10^-3 < 10^-2 < 10^2 < 10^3.",
        "Start by comparing the powers of 10 from most negative to most positive."
    ))
    return qs


def build_math_numbers_02() -> list[dict[str, Any]]:
    """Compound Interest, Appreciation and Depreciation."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    a1 = round(10000 * (1.10 ** 2))
    ci1 = a1 - 10000
    qs.append(make_mcq(
        "EASY", 0,
        "Wanjiku deposits KES 10,000 in a Kenyan SACCO earning 10% per annum compound interest for 2 years. What is the total amount after 2 years?",
        fmt_kes(a1), [fmt_kes(12000), fmt_kes(11000), fmt_kes(12500)],
        f"A = P(1 + r/100)^n = 10,000 x (1.1)^2 = 10,000 x 1.21 = {fmt_kes(a1)}.",
        "Multiply KES 10,000 by 1.10 twice."
    ))
    qs.append(make_mcq(
        "EASY", 0,
        "In the compound interest formula A = P(1 + r/100)^n, what does the variable P represent?",
        "The initial principal amount invested or borrowed",
        ["The final accumulated amount", "The annual percentage rate", "The number of compounding periods"],
        "P stands for the principal — the starting sum of money deposited or borrowed.",
        "Think of the starting money placed into a bank or SACCO."
    ))
    dep3 = round(200000 * (0.90 ** 1))
    qs.append(make_mcq(
        "EASY", 1,
        "A boda boda motorcycle bought for KES 200,000 depreciates by 10% in its first year. What is its value after 1 year?",
        fmt_kes(dep3), [fmt_kes(220000), fmt_kes(190000), fmt_kes(160000)],
        f"10% of 200,000 is 20,000, so the value after 1 year is 200,000 - 20,000 = {fmt_kes(dep3)}.",
        "Subtract 10% of KES 200,000 from the original cost."
    ))
    app4 = round(500000 * (1.08 ** 1))
    qs.append(make_mcq(
        "EASY", 1,
        "A plot of land in Kitengela worth KES 500,000 appreciates by 8% in one year. What is its new value?",
        fmt_kes(app4), [fmt_kes(460000), fmt_kes(508000), fmt_kes(580000)],
        f"8% of 500,000 is 40,000, so the appreciated value is 500,000 + 40,000 = {fmt_kes(app4)}.",
        "Appreciation means the value increases: multiply by 1.08."
    ))
    fx5 = 250 * 130
    qs.append(make_mcq(
        "EASY", 2,
        "If the exchange rate is 1 EUR = KES 130, how much in Kenyan Shillings is EUR 250?",
        fmt_kes(fx5), [fmt_kes(30000), fmt_kes(35000), fmt_kes(25000)],
        f"Multiply EUR 250 by KES 130 per euro: 250 x 130 = {fmt_kes(fx5)}.",
        "Multiply the euro amount by the KES rate per euro."
    ))
    qs.append(make_tf(
        "EASY", 0,
        "True or False: Over 2 or more years at the same positive annual rate, compound interest always earns more than simple interest on the same principal.",
        True,
        "Compound interest earns interest on previously accumulated interest as well as the principal, so for n >= 2 years it exceeds simple interest.",
        "Compare Year 2 interest under simple vs compound interest."
    ))
    qs.append(make_tf(
        "EASY", 1,
        "True or False: Depreciation is the increase in the value of an asset over time.",
        False,
        "Depreciation is the decrease in an asset's value over time due to wear, tear, or age; an increase in value is called appreciation.",
        "Think about what happens to a new vehicle's value after several years of use."
    ))
    qs.append(make_fill(
        "EASY", 2,
        "Complete the Kenyan tax terminology statement.",
        "The income tax deducted directly from salaried employees' monthly wages in Kenya is known by the acronym ____.",
        ["PAYE", "P.A.Y.E"],
        "PAYE stands for Pay As You Earn, the system used by KRA to collect income tax from salaries.",
        "It stands for 'Pay As You Earn'."
    ))
    # 8 MEDIUM
    a9 = round(25000 * (1.08 ** 2))
    ci9 = a9 - 25000
    qs.append(make_mcq(
        "MEDIUM", 0,
        "Otieno invests KES 25,000 at 8% p.a. compound interest for 2 years. Calculate the compound interest earned.",
        fmt_kes(ci9), [fmt_kes(4000), fmt_kes(a9), fmt_kes(4320)],
        f"Amount = 25,000 x (1.08)^2 = {fmt_kes(a9)}. Compound interest = {a9:,} - 25,000 = {fmt_kes(ci9)}.",
        "Find the final amount first, then subtract the original KES 25,000."
    ))
    dep10 = round(800000 * (0.85 ** 2))
    qs.append(make_mcq(
        "MEDIUM", 1,
        "A school van in Kisumu costs KES 800,000 and depreciates at 15% per year. What is its value after 2 years?",
        fmt_kes(dep10), [fmt_kes(560000), fmt_kes(680000), fmt_kes(612000)],
        f"Value = 800,000 x (0.85)^2 = 800,000 x 0.7225 = {fmt_kes(dep10)}.",
        "Use V = P(1 - r/100)^n with r = 15 and n = 2."
    ))
    # PAYE: first 24,000 at 10% = 2,400; next 8,333 at 25% = 2,083.25; let's use clean bands:
    # First 24,000 @ 10% = 2,400; next 8,000 @ 25% = 2,000 => gross tax 4,400 - personal relief 2,400 = 2,000
    tax11 = round(24000 * 0.10 + 8000 * 0.25 - 2400)
    qs.append(make_mcq(
        "MEDIUM", 2,
        "An employee earns KES 32,000 per month. Tax is 10% on the first KES 24,000 and 25% on the remainder, with monthly personal relief of KES 2,400. Calculate the net PAYE payable.",
        fmt_kes(tax11), [fmt_kes(4400), fmt_kes(2400), fmt_kes(3200)],
        f"Gross tax = (10% of 24,000) + (25% of 8,000) = 2,400 + 2,000 = KES 4,400. Subtracting KES 2,400 relief leaves {fmt_kes(tax11)}.",
        "Calculate tax in each band, add them, then subtract the personal relief."
    ))
    a12 = round(40000 * (1.05 ** 2))
    qs.append(make_scenario(
        "MEDIUM", 0,
        "A youth agribusiness group in Meru invests KES 40,000 in a fixed deposit paying 10% p.a. compounded semi-annually (5% every 6 months) for 1 year.",
        "What is the total amount in the account at the end of the year?",
        fmt_kes(a12), [fmt_kes(44000), fmt_kes(42000), fmt_kes(44400)],
        f"Semi-annual compounding gives 2 periods at 5%: A = 40,000 x (1.05)^2 = {fmt_kes(a12)}.",
        "Halve the annual rate to 5% and double the number of years to 2 periods."
    ))
    fx13_eur = 52000 // 130  # 400 EUR
    fx13_back = fx13_eur * 128  # 51200
    loss13 = 52000 - fx13_back
    qs.append(make_scenario(
        "MEDIUM", 2,
        "A Mombasa curio trader converts KES 52,000 into Euros when the bank sells at 1 EUR = KES 130. Before travelling, the trip is cancelled and she sells the Euros back at the bank's buying rate of 1 EUR = KES 128.",
        "How much money does she lose in KES due to the spread between buying and selling rates?",
        fmt_kes(loss13), [fmt_kes(400), fmt_kes(1200), fmt_kes(2000)],
        f"She buys 52,000 / 130 = EUR {fx13_eur}. Selling back at 128 gives {fmt_kes(fx13_back)}, a loss of {fmt_kes(loss13)}.",
        "Find how many EUR she gets first, then multiply by the buying rate KES 128."
    ))
    qs.append(make_tf(
        "MEDIUM", 2,
        "True or False: When a Kenyan tourist converts KES into foreign currency at a forex bureau, the bureau uses its selling rate.",
        True,
        "The bank or forex bureau is selling foreign currency to the customer, so the higher selling rate applies.",
        "Always view the transaction from the bank's perspective: is the bank buying or selling foreign currency?"
    ))
    app15 = round(100000 * (1.10 ** 3))
    qs.append(make_num(
        "MEDIUM", 1,
        "A dairy cooperative's milk cooler valued at KES 100,000 appreciates in market replacement cost by 10% annually for 3 years. Calculate its value after 3 years (in KES, numbers only).",
        "Value after 3 years = KES ____",
        [str(app15), f"{app15:,}"],
        f"V = 100,000 x (1.10)^3 = 100,000 x 1.331 = KES {app15:,}.",
        "Compute 1.1 x 1.1 x 1.1 = 1.331 and multiply by 100,000."
    ))
    qs.append(make_matching(
        "MEDIUM", 1,
        "Match each financial term to its correct formula or definition.",
        [
            ("Compound Amount", "A = P(1 + r/100)^n"),
            ("Depreciation Value", "V = P(1 - r/100)^n"),
            ("Net PAYE", "Gross tax minus personal relief"),
            ("Forex Buying Rate", "Rate at which a bank buys foreign currency"),
        ],
        "Each formula or definition corresponds directly to Kenyan financial arithmetic standards.",
        "Look for the plus sign in appreciation/compound interest and minus sign in depreciation."
    ))
    # 4 HARD
    # Find P if A = 60,500 after 2 years at 10% compound interest => P = 50,000
    p17 = round(60500 / (1.10 ** 2))
    qs.append(make_scenario(
        "HARD", 0,
        "After 2 years in an Eldoret SACCO paying 10% p.a. compound interest, Kipchoge's savings grew to KES 60,500.",
        "How much principal did Kipchoge originally deposit?",
        fmt_kes(p17), [fmt_kes(48400), fmt_kes(52000), fmt_kes(55000)],
        f"Since A = P(1.1)^2 = 1.21P, P = 60,500 / 1.21 = {fmt_kes(p17)}.",
        "Divide the final amount by (1 + 0.10)^2 = 1.21."
    ))
    # Rate of depreciation: 400,000 -> 256,000 in 2 years => (1-r)^2 = 0.64 => 1-r = 0.8 => r = 20%
    qs.append(make_fill(
        "HARD", 1,
        "A delivery pick-up truck bought for KES 400,000 depreciates to KES 256,000 in 2 years at a constant annual rate.",
        "The annual rate of depreciation is ____%.",
        ["20", "20%"],
        "256,000 / 400,000 = 0.64 = (0.8)^2, so 1 - r/100 = 0.8, giving r = 20%.",
        "Divide final value by initial value and take the square root."
    ))
    # Difference between CI and SI on 50,000 at 12% for 2 years = 50000*(0.12)^2 = 720
    diff19 = round(50000 * (1.12 ** 2 - 1) - 50000 * 0.12 * 2)
    qs.append(make_num(
        "HARD", 0,
        "Calculate the exact difference (in KES) between compound interest and simple interest on KES 50,000 invested at 12% per annum for 2 years.",
        "Difference = KES ____",
        [str(diff19)],
        f"CI = 50,000 x (1.12^2 - 1) = KES 12,720; SI = 50,000 x 0.12 x 2 = KES 12,000. Difference = KES {diff19}.",
        "Find both compound interest and simple interest for 2 years, then subtract."
    ))
    qs.append(make_ordering(
        "HARD", 2,
        "Arrange the steps for calculating an employee's monthly net PAYE in Kenya in the correct order.",
        [
            "Determine total monthly taxable income",
            "Split taxable income into the applicable KRA tax bands",
            "Sum the tax calculated in each band to get gross tax",
            "Subtract monthly personal relief to obtain net PAYE",
        ],
        "You must establish taxable income first, apply each band rate, sum for gross tax, and finally deduct personal relief.",
        "Personal relief is always deducted at the end from gross tax."
    ))
    return qs


def build_math_algebra_01() -> list[dict[str, Any]]:
    """Quadratic Expressions, Factorisation and Identities."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    qs.append(make_mcq(
        "EASY", 0,
        "Expand (x + 4)(x + 3).",
        "x^2 + 7x + 12", ["x^2 + 12x + 7", "x^2 + 7x + 7", "x^2 + x + 12"],
        "(x + 4)(x + 3) = x^2 + 3x + 4x + 12 = x^2 + 7x + 12.",
        "Multiply each term in the first bracket by each term in the second bracket."
    ))
    qs.append(make_mcq(
        "EASY", 0,
        "Factorise the difference of two squares: x^2 - 49.",
        "(x - 7)(x + 7)", ["(x - 7)(x - 7)", "(x + 7)(x + 7)", "(x - 49)(x + 1)"],
        "Using a^2 - b^2 = (a - b)(a + b) with a = x and b = 7 gives (x - 7)(x + 7).",
        "Notice that 49 = 7^2."
    ))
    qs.append(make_mcq(
        "EASY", 0,
        "Factorise x^2 + 5x + 6 completely.",
        "(x + 2)(x + 3)", ["(x + 1)(x + 6)", "(x - 2)(x - 3)", "(x + 2)(x - 3)"],
        "Two numbers that multiply to 6 and add to 5 are 2 and 3, so x^2 + 5x + 6 = (x + 2)(x + 3).",
        "Find two numbers whose product is 6 and sum is 5."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "Solve the quadratic equation (x - 5)(x + 2) = 0.",
        "x = 5 or x = -2", ["x = -5 or x = 2", "x = 5 or x = 2", "x = -5 or x = -2"],
        "Setting each factor to zero gives x - 5 = 0 (x = 5) or x + 2 = 0 (x = -2).",
        "If AB = 0, then either A = 0 or B = 0."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "Make t the subject of the formula v = u + at.",
        "t = (v - u) / a", ["t = (v + u) / a", "t = v / a - u", "t = a(v - u)"],
        "Subtract u from both sides to get v - u = at, then divide both sides by a: t = (v - u) / a.",
        "Isolate the term 'at' first, then divide by a."
    ))
    qs.append(make_tf(
        "EASY", 0,
        "True or False: (x + 5)^2 expands to x^2 + 25.",
        False,
        "(x + 5)^2 = (x + 5)(x + 5) = x^2 + 10x + 25; the middle term 10x cannot be omitted.",
        "Remember the identity (a + b)^2 = a^2 + 2ab + b^2."
    ))
    qs.append(make_tf(
        "EASY", 1,
        "True or False: The equation x^2 - 9 = 0 has two solutions, x = 3 and x = -3.",
        True,
        "Factorising gives (x - 3)(x + 3) = 0, so both x = 3 and x = -3 satisfy the equation.",
        "Both 3^2 and (-3)^2 equal 9."
    ))
    qs.append(make_fill(
        "EASY", 0,
        "Complete the algebraic identity for a perfect square.",
        "(a - b)^2 = a^2 - ____ + b^2.",
        ["2ab"],
        "Expanding (a - b)(a - b) gives a^2 - ab - ab + b^2 = a^2 - 2ab + b^2.",
        "Multiply a by -b twice."
    ))
    # 8 MEDIUM
    qs.append(make_mcq(
        "MEDIUM", 0,
        "Factorise 2x^2 + 7x + 3 completely.",
        "(2x + 1)(x + 3)", ["(2x + 3)(x + 1)", "(2x - 1)(x - 3)", "(x + 1)(x + 3)"],
        "Split 7x into 6x + x: 2x^2 + 6x + x + 3 = 2x(x + 3) + 1(x + 3) = (2x + 1)(x + 3).",
        "Look for two numbers that multiply to 2 x 3 = 6 and add to 7."
    ))
    qs.append(make_mcq(
        "MEDIUM", 1,
        "Solve x^2 - 7x + 12 = 0 by factorisation.",
        "x = 3 or x = 4", ["x = -3 or x = -4", "x = 2 or x = 6", "x = 3 or x = -4"],
        "Factorise as (x - 3)(x - 4) = 0, giving x = 3 or x = 4.",
        "Both numbers must be negative to add to -7 and multiply to +12."
    ))
    qs.append(make_mcq(
        "MEDIUM", 2,
        "Make r the subject of the area formula A = pi * r^2 (for r > 0).",
        "r = sqrt(A / pi)", ["r = A / (2 * pi)", "r = (A / pi)^2", "r = sqrt(A) / pi"],
        "Divide both sides by pi to get r^2 = A / pi, then take the positive square root: r = sqrt(A / pi).",
        "Divide by pi first, then undo the square with a square root."
    ))
    # Scenario: garden length x+3, width x, area 40 => x^2 + 3x - 40 = 0 => (x+8)(x-5)=0 => x=5, length=8
    qs.append(make_scenario(
        "MEDIUM", 1,
        "A Kiambu farmer designs a rectangular sukuma wiki nursery whose length is 3 m more than its width x m. The total area of the nursery is 40 m^2.",
        "What is the width x of the nursery?",
        "5 m", ["8 m", "4 m", "10 m"],
        "x(x + 3) = 40 gives x^2 + 3x - 40 = 0, which factorises to (x + 8)(x - 5) = 0. Since width is positive, x = 5 m.",
        "Form the equation x(x + 3) = 40 and reject any negative solution."
    ))
    diff_sq = 102**2 - 98**2
    qs.append(make_scenario(
        "MEDIUM", 0,
        "During a KJSEA mental maths drill in Machakos, learners are asked to evaluate 102^2 - 98^2 without a calculator using an algebraic identity.",
        "What is the exact value of 102^2 - 98^2?",
        f"{diff_sq}", [f"{400}", f"{1600}", f"{200}"],
        f"Using a^2 - b^2 = (a - b)(a + b): (102 - 98)(102 + 98) = 4 x 200 = {diff_sq}.",
        "Apply the difference of two squares identity."
    ))
    qs.append(make_tf(
        "MEDIUM", 2,
        "True or False: Making C the subject of F = (9/5)C + 32 gives C = (5/9)(F - 32).",
        True,
        "Subtract 32 from both sides to get F - 32 = (9/5)C, then multiply by 5/9 to get C = (5/9)(F - 32).",
        "Subtract 32 first before multiplying by the reciprocal of 9/5."
    ))
    # Positive root of x^2 - 2x - 35 = 0 => (x-7)(x+5)=0 => 7
    qs.append(make_num(
        "MEDIUM", 1,
        "Find the positive solution of the quadratic equation x^2 - 2x - 35 = 0.",
        "x = ____",
        ["7"],
        "Factorising gives (x - 7)(x + 5) = 0, so x = 7 or x = -5. The positive solution is 7.",
        "Find two numbers that multiply to -35 and add to -2."
    ))
    qs.append(make_matching(
        "MEDIUM", 0,
        "Match each quadratic expression to its factorised form.",
        [
            ("x^2 - 16", "(x - 4)(x + 4)"),
            ("x^2 + 6x + 9", "(x + 3)^2"),
            ("x^2 - 5x + 6", "(x - 2)(x - 3)"),
            ("3x^2 - 12x", "3x(x - 4)"),
        ],
        "Each pair represents an exact algebraic factorisation using common factors, trinomials, or identities.",
        "Check each factorisation by mentally expanding the right-hand side."
    ))
    # 4 HARD
    # Solve 3x^2 - 11x + 6 = 0 => (3x-2)(x-3)=0 => x = 2/3 or x = 3
    qs.append(make_scenario(
        "HARD", 1,
        "An engineer at Konza Technopolis models a parabolic sensor bracket with the equation 3x^2 - 11x + 6 = 0.",
        "What are the exact roots of 3x^2 - 11x + 6 = 0?",
        "x = 2/3 or x = 3", ["x = -2/3 or x = -3", "x = 3/2 or x = 2", "x = 1/3 or x = 6"],
        "Split -11x into -9x - 2x: 3x(x - 3) - 2(x - 3) = (3x - 2)(x - 3) = 0, giving x = 2/3 or x = 3.",
        "Find two numbers multiplying to 3 x 6 = 18 and adding to -11."
    ))
    qs.append(make_fill(
        "HARD", 2,
        "Make x the subject of the formula y = (x + 2) / (x - 1).",
        "Rearranging gives x = (y + 2) / (____).",
        ["y - 1", "y-1"],
        "Multiply by (x - 1): yx - y = x + 2 => x(y - 1) = y + 2 => x = (y + 2)/(y - 1).",
        "Collect all terms containing x on one side and factor out x."
    ))
    # Evaluate 4x^2 - 9y^2 when 2x - 3y = 5 and 2x + 3y = 14 => 70
    ans19 = 5 * 14
    qs.append(make_num(
        "HARD", 0,
        "Given that 2x - 3y = 5 and 2x + 3y = 14, evaluate 4x^2 - 9y^2.",
        "4x^2 - 9y^2 = ____",
        [str(ans19)],
        f"Recognise 4x^2 - 9y^2 = (2x - 3y)(2x + 3y) = 5 x 14 = {ans19}.",
        "Factorise 4x^2 - 9y^2 as a difference of two squares."
    ))
    qs.append(make_ordering(
        "HARD", 1,
        "Order the steps to solve 2x^2 + 5x - 3 = 0 by factorisation.",
        [
            "Find two numbers that multiply to -6 and add to 5 (namely 6 and -1)",
            "Rewrite the equation as 2x^2 + 6x - x - 3 = 0",
            "Factor by grouping to get (2x - 1)(x + 3) = 0",
            "Set each factor to zero to obtain x = 1/2 or x = -3",
        ],
        "Splitting the middle term using ac = -6 leads directly to grouping and solving each linear factor.",
        "Start by finding the pair of factors of a x c."
    ))
    return qs


def build_math_algebra_02() -> list[dict[str, Any]]:
    """Matrices and Linear Inequalities in Two Variables."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    qs.append(make_mcq(
        "EASY", 0,
        "What is the order (dimensions) of a matrix with 2 rows and 3 columns?",
        "2 x 3", ["3 x 2", "6 x 1", "2 x 2"],
        "Matrix order is always stated as (number of rows) x (number of columns), which is 2 x 3.",
        "Remember: Rows come before Columns (R x C)."
    ))
    # [[2, 3], [1, 4]] + [[5, 1], [2, 0]] = [[7, 4], [3, 4]]
    qs.append(make_mcq(
        "EASY", 0,
        "Add the matrices [[2, 3], [1, 4]] + [[5, 1], [2, 0]].",
        "[[7, 4], [3, 4]]", ["[[7, 4], [3, 0]]", "[[10, 3], [2, 0]]", "[[7, 2], [3, 4]]"],
        "Add corresponding entries: 2+5=7, 3+1=4, 1+2=3, 4+0=4, giving [[7, 4], [3, 4]].",
        "Add elements that occupy the exact same row and column."
    ))
    # Scalar 3 * [[2, -1], [4, 5]] = [[6, -3], [12, 15]]
    qs.append(make_mcq(
        "EASY", 0,
        "Evaluate the scalar multiplication 3 * [[2, -1], [4, 5]].",
        "[[6, -3], [12, 15]]", ["[[6, -1], [12, 5]]", "[[5, 2], [7, 8]]", "[[6, 3], [12, 15]]"],
        "Multiply every entry in the matrix by 3: 3x2=6, 3x(-1)=-3, 3x4=12, 3x5=15.",
        "Every single element inside the matrix is multiplied by 3."
    ))
    det4 = 5 * 4 - 2 * 3  # 14
    qs.append(make_mcq(
        "EASY", 1,
        "Calculate the determinant of the 2x2 matrix [[5, 2], [3, 4]].",
        f"{det4}", [f"{5*4 + 2*3}", f"{2*3 - 5*4}", "10"],
        f"For [[a, b], [c, d]], det = ad - bc = (5 x 4) - (2 x 3) = 20 - 6 = {det4}.",
        "Multiply the main diagonal (5 x 4) and subtract the other diagonal (2 x 3)."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "Which point satisfies the linear inequality y > 2x + 1?",
        "(1, 5)", ["(1, 3)", "(2, 4)", "(0, 0)"],
        "Substitute (1, 5): 5 > 2(1) + 1 = 3, which is true. The other points fail the strict inequality.",
        "Substitute each (x, y) into y > 2x + 1 to test which makes it true."
    ))
    qs.append(make_tf(
        "EASY", 0,
        "True or False: Two matrices can be added together only if they have the exact same order.",
        True,
        "Matrix addition is performed entry-by-entry, so both matrices must have the same number of rows and columns.",
        "Can you add a 2x2 matrix to a 2x3 matrix?"
    ))
    qs.append(make_tf(
        "EASY", 2,
        "True or False: On a Cartesian plane, the boundary line for the strict inequality y < x + 4 is drawn as a dashed (broken) line.",
        True,
        "Strict inequalities (< or >) exclude points on the boundary line, so the line is drawn dashed.",
        "Solid lines are used for <= and >=, while dashed lines are used for < and >."
    ))
    qs.append(make_fill(
        "EASY", 1,
        "Complete the definition of a singular 2x2 matrix.",
        "A square matrix whose determinant is equal to ____ is called a singular matrix.",
        ["0", "zero"],
        "A matrix with determinant 0 has no inverse and is called a singular matrix.",
        "What determinant value makes dividing by det(A) impossible?"
    ))
    # 8 MEDIUM
    # [[1, 2], [3, 0]] * [[2, 1], [4, 3]] = [[10, 7], [6, 3]]
    a00 = 1*2 + 2*4; a01 = 1*1 + 2*3; a10 = 3*2 + 0*4; a11 = 3*1 + 0*3
    qs.append(make_mcq(
        "MEDIUM", 0,
        "Multiply the 2x2 matrices [[1, 2], [3, 0]] and [[2, 1], [4, 3]].",
        f"[[{a00}, {a01}], [{a10}, {a11}]]",
        ["[[2, 2], [12, 0]]", "[[10, 6], [7, 3]]", "[[8, 7], [6, 3]]"],
        f"Row 1 x Col 1 = 1(2)+2(4)={a00}; Row 1 x Col 2 = 1(1)+2(3)={a01}; Row 2 x Col 1 = 3(2)+0(4)={a10}; Row 2 x Col 2 = 3(1)+0(3)={a11}.",
        "Multiply rows of the first matrix by columns of the second matrix."
    ))
    # Singular matrix [[k, 4], [3, 6]] => 6k - 12 = 0 => k = 2
    qs.append(make_mcq(
        "MEDIUM", 1,
        "Find the value of k if the matrix [[k, 4], [3, 6]] is singular.",
        "2", ["3", "4", "8"],
        "For a singular matrix, determinant = 0: 6k - (4 x 3) = 0 => 6k = 12 => k = 2.",
        "Set ad - bc = 0 and solve for k."
    ))
    qs.append(make_mcq(
        "MEDIUM", 2,
        "Which inequality represents the region on and below the line x + y = 6?",
        "x + y <= 6", ["x + y >= 6", "x + y < 6", "x - y <= 6"],
        "Testing the origin (0, 0), which lies below the line, gives 0 + 0 <= 6, and 'on and below' includes the boundary (<=).",
        "Test (0, 0) and check whether the boundary line is included."
    ))
    # Scenario: school canteen in Eldoret sells mandazi (KES 20) and tea (KES 30)
    # [[15, 10], [20, 12]] * [[20], [30]] = [[600], [760]]
    day1 = 15*20 + 10*30
    day2 = 20*20 + 12*30
    qs.append(make_scenario(
        "MEDIUM", 0,
        "A school canteen in Eldoret records sales of mandazi and cups of tea over two days as matrix S = [[15, 10], [20, 12]] and prices in KES as P = [[20], [30]].",
        "What is the total revenue matrix S x P in KES?",
        f"[[{day1}], [{day2}]]", [f"[[{day2}], [{day1}]]", "[[650], [740]]", "[[500], [700]]"],
        f"Day 1: 15(20) + 10(30) = {day1}; Day 2: 20(20) + 12(30) = {day2}, giving [[{day1}], [{day2}]].",
        "Multiply each row of quantities by the price column."
    ))
    qs.append(make_scenario(
        "MEDIUM", 2,
        "A Mombasa carpentry workshop makes x stools and y benches. Each stool takes 2 hours and each bench takes 3 hours, with at most 24 workshop hours available per week.",
        "Which linear inequality models the workshop time constraint?",
        "2x + 3y <= 24", ["2x + 3y >= 24", "3x + 2y <= 24", "2x + 3y < 24"],
        "Total hours = 2x + 3y, and 'at most 24' means less than or equal to 24: 2x + 3y <= 24.",
        "'At most' translates to the <= inequality sign."
    ))
    qs.append(make_tf(
        "MEDIUM", 0,
        "True or False: Matrix multiplication is always commutative (that is, AB = BA for all 2x2 matrices A and B).",
        False,
        "In general, AB is not equal to BA for matrices, so matrix multiplication is not commutative.",
        "Test with two simple non-diagonal 2x2 matrices."
    ))
    # det([[7, -2], [4, 3]]) = 21 - (-8) = 29
    det15 = 7 * 3 - (-2) * 4
    qs.append(make_num(
        "MEDIUM", 1,
        "Calculate the determinant of the matrix [[7, -2], [4, 3]].",
        "Determinant = ____",
        [str(det15)],
        f"det = (7 x 3) - ((-2) x 4) = 21 - (-8) = 21 + 8 = {det15}.",
        "Be careful with the double negative when subtracting (-2 x 4)."
    ))
    qs.append(make_matching(
        "MEDIUM", 2,
        "Match each inequality feature on the Cartesian plane to its meaning.",
        [
            ("Solid boundary line", "Points on the line are included (<= or >=)"),
            ("Dashed boundary line", "Points on the line are excluded (< or >)"),
            ("Test point (0, 0)", "Used to decide which side of the line satisfies the inequality"),
            ("Feasible region", "Area satisfying all given inequalities simultaneously"),
        ],
        "Graphing linear inequalities relies on boundary line style, test points, and identifying the overlapping feasible region.",
        "Think about how you shade unwanted regions to leave the feasible region."
    ))
    # 4 HARD
    # Find integer points or max value of P = 3x + 2y in region x>=0, y>=0, x+y<=5, x<=3
    # Vertices: (0,0)->0, (3,0)->9, (3,2)->13, (0,5)->10 => max = 13
    max17 = max(3*x + 2*y for x, y in [(0, 0), (3, 0), (3, 2), (0, 5)])
    qs.append(make_scenario(
        "HARD", 2,
        "A Kisumu youth enterprise makes x beaded bracelets and y keychains subject to x >= 0, y >= 0, x + y <= 5, and x <= 3. Profit is P = 3x + 2y (in hundred KES).",
        "What is the maximum value of P at a corner point of the feasible region?",
        f"{max17}", ["10", "9", "15"],
        f"Corner points are (0,0), (3,0), (3,2), and (0,5). Evaluating P = 3x + 2y gives 0, 9, {max17}, and 10, so the maximum is {max17}.",
        "Evaluate P = 3x + 2y at every vertex of the feasible region."
    ))
    # If A = [[2, 1], [5, 3]], det(A) = 1, A^-1 = [[3, -1], [-5, 2]]
    qs.append(make_fill(
        "HARD", 1,
        "The determinant of A = [[2, 1], [5, 3]] is 1, and its inverse is A^-1 = [[3, -1], [____, 2]].",
        "The missing bottom-left entry of A^-1 is ____.",
        ["-5"],
        "For [[a, b], [c, d]] with det = 1, the inverse is [[d, -b], [-c, a]], so the bottom-left entry is -c = -5.",
        "Swap a and d, and negate b and c."
    ))
    # det([[x, 3], [2, x-1]]) = 4 => x(x-1) - 6 = 4 => x^2 - x - 10? Use det = 0: x(x-1) - 6 = 0 => (x-3)(x+2)=0 => positive x = 3
    qs.append(make_num(
        "HARD", 1,
        "Find the positive value of x for which the matrix [[x, 3], [2, x - 1]] has a determinant of 0.",
        "x = ____",
        ["3"],
        "Setting x(x - 1) - 6 = 0 gives x^2 - x - 6 = 0 => (x - 3)(x + 2) = 0. The positive solution is x = 3.",
        "Form a quadratic equation from ad - bc = 0 and factorise."
    ))
    qs.append(make_ordering(
        "HARD", 2,
        "Order the steps to graphically represent the inequality 2x + y < 8 on the Cartesian plane.",
        [
            "Find two intercepts of the boundary line 2x + y = 8, namely (0, 8) and (4, 0)",
            "Draw a dashed straight line through (0, 8) and (4, 0)",
            "Test the origin (0, 0) in 2x + y < 8 to confirm 0 < 8 is true",
            "Identify the half-plane containing (0, 0) as the required solution region",
        ],
        "Start by plotting the boundary line (dashed for <), then test a point off the line to locate the solution region.",
        "You must draw the boundary line before testing a point."
    ))
    return qs


def build_math_measurements_01() -> list[dict[str, Any]]:
    """Surface Area and Volume of Cones, Pyramids and Spheres."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    # Volume of square-based pyramid: base 6 cm, height 10 cm => 1/3 * 36 * 10 = 120 cm^3
    v1 = (6 * 6 * 10) // 3
    qs.append(make_mcq(
        "EASY", 0,
        "Calculate the volume of a right square-based pyramid with base edge 6 cm and perpendicular height 10 cm.",
        f"{v1} cm^3", ["360 cm^3", "180 cm^3", "60 cm^3"],
        f"Volume = (1/3) x base area x height = (1/3) x 36 x 10 = {v1} cm^3.",
        "Use V = (1/3) x base area x height."
    ))
    # Volume of cone: r = 7 cm, h = 12 cm, pi = 22/7 => 1/3 * 22/7 * 49 * 12 = 616 cm^3
    v2 = (22 * 7 * 12) // 3
    qs.append(make_mcq(
        "EASY", 0,
        "Find the volume of a cone of radius 7 cm and perpendicular height 12 cm (take pi = 22/7).",
        f"{v2} cm^3", ["1,848 cm^3", "308 cm^3", "264 cm^3"],
        f"V = (1/3) x (22/7) x 7^2 x 12 = 22 x 7 x 4 = {v2} cm^3.",
        "Use V = (1/3) * pi * r^2 * h."
    ))
    # Surface area of sphere: r = 7 cm, pi = 22/7 => 4 * 22/7 * 49 = 616 cm^2
    sa3 = 4 * 22 * 7
    qs.append(make_mcq(
        "EASY", 0,
        "Calculate the surface area of a football (sphere) of radius 7 cm (take pi = 22/7).",
        f"{sa3} cm^2", ["154 cm^2", "308 cm^2", "1,232 cm^2"],
        f"Surface area of a sphere = 4 * pi * r^2 = 4 x (22/7) x 49 = {sa3} cm^2.",
        "Use SA = 4 * pi * r^2."
    ))
    # Density = Mass / Volume: 540 g / 200 cm^3 = 2.7 g/cm^3
    d4 = 540 / 200
    qs.append(make_mcq(
        "EASY", 2,
        "An aluminium block has a mass of 540 g and a volume of 200 cm^3. Calculate its density.",
        f"{d4} g/cm^3", ["0.37 g/cm^3", "3.4 g/cm^3", "27 g/cm^3"],
        f"Density = Mass / Volume = 540 / 200 = {d4} g/cm^3.",
        "Divide mass in grams by volume in cubic centimetres."
    ))
    # Curved SA of cone: r=7, l=10, pi=22/7 => 220 cm^2
    csa5 = 22 * 10
    qs.append(make_mcq(
        "EASY", 0,
        "Find the curved surface area of a cone with base radius 7 cm and slant height 10 cm (take pi = 22/7).",
        f"{csa5} cm^2", ["374 cm^2", "440 cm^2", "154 cm^2"],
        f"Curved surface area = pi * r * l = (22/7) x 7 x 10 = {csa5} cm^2.",
        "Use CSA = pi * r * l."
    ))
    qs.append(make_tf(
        "EASY", 0,
        "True or False: The volume of a cone is exactly one-third the volume of a cylinder with the same base radius and perpendicular height.",
        True,
        "V_cone = (1/3)pi r^2 h while V_cylinder = pi r^2 h, so a cone holds exactly one-third of the cylinder's volume.",
        "Compare the formulas for the volume of a cone and a cylinder."
    ))
    qs.append(make_tf(
        "EASY", 2,
        "True or False: If two objects have the same volume, the object with the greater mass has the greater density.",
        True,
        "Since Density = Mass / Volume, increasing mass while keeping volume constant directly increases density.",
        "Look at the numerator of Density = Mass / Volume."
    ))
    qs.append(make_fill(
        "EASY", 2,
        "Complete the formula relating mass, density, and volume.",
        "Mass is calculated by multiplying ____ by Volume.",
        ["density", "Density"],
        "Rearranging Density = Mass / Volume gives Mass = Density x Volume.",
        "Rearrange D = M / V to make M the subject."
    ))
    # 8 MEDIUM
    # Total SA of closed cone: r=7, l=15 => pi*r*(r+l) = 22/7 * 7 * 22 = 484 cm^2
    tsa9 = 22 * (7 + 15)
    qs.append(make_mcq(
        "MEDIUM", 0,
        "Calculate the total surface area of a closed cone of radius 7 cm and slant height 15 cm (take pi = 22/7).",
        f"{tsa9} cm^2", ["330 cm^2", "154 cm^2", "638 cm^2"],
        f"Total SA = pi*r^2 + pi*r*l = (22/7)(7)(7 + 15) = 22 x 22 = {tsa9} cm^2.",
        "Add the circular base area (pi r^2) to the curved surface area (pi r l)."
    ))
    # Volume of sphere r=3 cm in terms of pi => 4/3 * pi * 27 = 36 pi
    qs.append(make_mcq(
        "MEDIUM", 0,
        "Find the volume of a sphere of radius 3 cm, leaving your answer in terms of pi.",
        "36 pi cm^3", ["12 pi cm^3", "27 pi cm^3", "108 pi cm^3"],
        "V = (4/3) * pi * r^3 = (4/3) * pi * 27 = 36 pi cm^3.",
        "Use V = (4/3) * pi * r^3 with r = 3."
    ))
    # Mass of Kisii soapstone carving: density 2.8 g/cm^3, volume 250 cm^3 => 700 g
    m11 = round(2.8 * 250)
    qs.append(make_mcq(
        "MEDIUM", 2,
        "A Kisii soapstone sculpture has a volume of 250 cm^3 and a density of 2.8 g/cm^3. What is its mass?",
        f"{m11} g", ["89.3 g", "560 g", "840 g"],
        f"Mass = Density x Volume = 2.8 x 250 = {m11} g.",
        "Multiply density by volume."
    ))
    # Scenario: conical maize granary roof in Bungoma r=3 m, h=4 m => slant height l=5 m, CSA = pi*3*5 = 15 pi m^2
    qs.append(make_scenario(
        "MEDIUM", 0,
        "A farmer in Bungoma builds a conical thatched roof for a maize granary with base radius 3 m and vertical height 4 m.",
        "Using Pythagoras to find the slant height first, what is the curved surface area of the roof in terms of pi?",
        "15 pi m^2", ["12 pi m^2", "20 pi m^2", "24 pi m^2"],
        "Slant height l = sqrt(3^2 + 4^2) = 5 m. Curved surface area = pi * r * l = pi * 3 * 5 = 15 pi m^2.",
        "Find l = sqrt(r^2 + h^2) before computing pi * r * l."
    ))
    # Composite solid: cylinder r=7, h=10 topped by hemisphere r=7 (pi=22/7)
    # Vol = 22/7*49*10 + 2/3*22/7*343 = 1540 + 718.67 -> let's use r=3, h=10 in terms of pi:
    # Cylinder = 90 pi, hemisphere = (2/3)*27 pi = 18 pi => total = 108 pi cm^3
    qs.append(make_scenario(
        "MEDIUM", 1,
        "A Nakuru dairy lab uses a test capsule shaped like a cylinder of radius 3 cm and height 10 cm topped by a solid hemisphere of radius 3 cm.",
        "What is the total volume of the composite capsule in terms of pi?",
        "108 pi cm^3", ["90 pi cm^3", "126 pi cm^3", "99 pi cm^3"],
        "Cylinder volume = pi(3^2)(10) = 90 pi; hemisphere volume = (2/3)pi(3^3) = 18 pi. Total = 108 pi cm^3.",
        "Add the cylinder volume and half a sphere's volume."
    ))
    qs.append(make_tf(
        "MEDIUM", 1,
        "True or False: A frustum of a cone is formed by cutting off the top smaller cone parallel to the base.",
        True,
        "Slicing a cone parallel to its base removes a smaller similar cone, leaving a frustum (bucket shape).",
        "Picture a Kenyan plastic bucket — it is an inverted conical frustum."
    ))
    # Volume of pyramid: rectangular base 8 cm x 5 cm, height 9 cm => 1/3 * 40 * 9 = 120 cm^3
    v15 = (8 * 5 * 9) // 3
    qs.append(make_num(
        "MEDIUM", 0,
        "Calculate the volume (in cm^3) of a pyramid with a rectangular base measuring 8 cm by 5 cm and a vertical height of 9 cm.",
        "Volume = ____ cm^3",
        [str(v15)],
        f"V = (1/3) x (8 x 5) x 9 = (1/3) x 40 x 9 = {v15} cm^3.",
        "Find the rectangular base area first, multiply by height, then divide by 3."
    ))
    qs.append(make_matching(
        "MEDIUM", 0,
        "Match each 3D solid to its correct volume formula.",
        [
            ("Cone", "(1/3) * pi * r^2 * h"),
            ("Sphere", "(4/3) * pi * r^3"),
            ("Hemisphere", "(2/3) * pi * r^3"),
            ("Pyramid", "(1/3) * Base Area * h"),
        ],
        "Cones and pyramids share the 1/3 factor; a hemisphere has half the volume of a full sphere.",
        "Check which formulas use r^3 versus r^2 * h."
    ))
    # 4 HARD
    # Frustum volume: large cone R=6, H=12 -> small cone r=3, h=6
    # V_large = (1/3)*pi*36*12 = 144 pi; V_small = (1/3)*pi*9*6 = 18 pi => V_frustum = 126 pi cm^3
    vf17 = (36 * 12) // 3 - (9 * 6) // 3
    qs.append(make_scenario(
        "HARD", 1,
        "A Kenyan metalworker in Kariobangi fabricates a conical frustum bucket by cutting a small cone of radius 3 cm and height 6 cm off a larger cone of radius 6 cm and height 12 cm.",
        "What is the exact volume of the frustum in terms of pi?",
        f"{vf17} pi cm^3", ["144 pi cm^3", "108 pi cm^3", "162 pi cm^3"],
        f"Large cone volume = (1/3)pi(6^2)(12) = 144 pi; small cone = (1/3)pi(3^2)(6) = 18 pi. Frustum = 144 pi - 18 pi = {vf17} pi cm^3.",
        "Subtract the volume of the removed top cone from the original full cone."
    ))
    # Total SA of solid hemisphere r=7 (pi=22/7): 3 * pi * r^2 = 3 * 22/7 * 49 = 462 cm^2
    tsa18 = 3 * 22 * 7
    qs.append(make_fill(
        "HARD", 0,
        "A solid wooden bowl is shaped as a closed hemisphere of radius 7 cm (take pi = 22/7).",
        "Its total surface area (curved surface plus flat circular face) is ____ cm^2.",
        [str(tsa18)],
        f"A solid hemisphere has curved area 2*pi*r^2 plus flat circular area pi*r^2 = 3*pi*r^2 = 3 x (22/7) x 49 = {tsa18} cm^2.",
        "Remember to include the flat circular base, making 3 * pi * r^2 in total."
    ))
    # Density problem: iron sphere vol 50 cm^3, density 7.8 g/cm^3 + wood block vol 150 cm^3, density 0.6 g/cm^3
    # total mass = 390 + 90 = 480 g; total vol = 200 cm^3 => average density = 2.4 g/cm^3
    avg_d19 = (50 * 7.8 + 150 * 0.6) / (50 + 150)
    qs.append(make_num(
        "HARD", 2,
        "A composite plumb bob joins 50 cm^3 of iron (density 7.8 g/cm^3) with 150 cm^3 of wood (density 0.6 g/cm^3). Calculate the overall density of the composite object in g/cm^3.",
        "Overall density = ____ g/cm^3",
        [f"{avg_d19:.1f}"],
        f"Total mass = (50 x 7.8) + (150 x 0.6) = 390 + 90 = 480 g. Total volume = 200 cm^3. Overall density = 480 / 200 = {avg_d19:.1f} g/cm^3.",
        "Find total mass and total volume separately, then divide total mass by total volume."
    ))
    qs.append(make_ordering(
        "HARD", 1,
        "Order the steps for calculating the volume of a conical frustum given the top radius r, bottom radius R, and frustum height h.",
        [
            "Use similar triangles to find the height of the removed top cone",
            "Calculate the total height of the original full cone",
            "Compute the volume of the full cone and the volume of the removed top cone",
            "Subtract the smaller cone's volume from the full cone's volume",
        ],
        "Similar triangles relate the radii to the heights so you can find both cone volumes and subtract.",
        "You must determine the missing cone height before computing any volumes."
    ))
    return qs


def build_math_measurements_02() -> list[dict[str, Any]]:
    """Trigonometry: Sine, Cosine and Tangent Ratios."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    qs.append(make_mcq(
        "EASY", 0,
        "In a right-angled triangle, which trigonometric ratio is defined as Opposite / Hypotenuse?",
        "Sine (sin)", ["Cosine (cos)", "Tangent (tan)", "Cotangent (cot)"],
        "By SOHCAHTOA, Sine = Opposite / Hypotenuse.",
        "Recall the SOH part of SOHCAHTOA."
    ))
    qs.append(make_mcq(
        "EASY", 0,
        "In a right-angled triangle with opposite side 3 cm, adjacent side 4 cm, and hypotenuse 5 cm, what is tan(theta)?",
        "3/4", ["3/5", "4/5", "4/3"],
        "Tangent = Opposite / Adjacent = 3/4.",
        "Use TOA: Tangent = Opposite / Adjacent."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "What is the exact value of sin(30 degrees)?",
        "0.5", ["0.866", "1", "0.707"],
        "From the special 30-60-90 triangle, sin(30 degrees) = 1/2 = 0.5.",
        "Half of an equilateral triangle of side 2 has opposite side 1 and hypotenuse 2."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "What is the exact value of tan(45 degrees)?",
        "1", ["0.5", "0", "2"],
        "In an isosceles right-angled triangle (45-45-90), the opposite and adjacent sides are equal, so tan(45 degrees) = 1.",
        "The two shorter legs of a 45-45-90 triangle have equal length."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "When an observer at ground level looks up to the top of the Kenyatta International Convention Centre (KICC), the angle between the horizontal and the line of sight is called the:",
        "Angle of elevation", ["Angle of depression", "Reflex angle", "Obtuse angle"],
        "Looking upward from the horizontal forms an angle of elevation.",
        "'Elevate' means to lift or look upward."
    ))
    qs.append(make_tf(
        "EASY", 2,
        "True or False: cos(60 degrees) is equal to sin(30 degrees).",
        True,
        "Both cos(60 degrees) and sin(30 degrees) equal 0.5 because 60 degrees and 30 degrees are complementary angles.",
        "Check the value of both ratios in a 30-60-90 triangle."
    ))
    qs.append(make_tf(
        "EASY", 1,
        "True or False: The angle of elevation from point A to point B is always equal to the angle of depression from point B to point A.",
        True,
        "The horizontal lines at A and B are parallel, so the angle of elevation and angle of depression are alternate interior angles and are equal.",
        "Sketch two parallel horizontal lines cut by the line of sight."
    ))
    qs.append(make_fill(
        "EASY", 0,
        "Complete the SOHCAHTOA definition for cosine.",
        "In a right-angled triangle, cos(theta) = ____ / Hypotenuse.",
        ["Adjacent", "adjacent"],
        "CAH stands for Cosine = Adjacent / Hypotenuse.",
        "Think of the middle letters 'CAH' in SOHCAHTOA."
    ))
    # 8 MEDIUM
    # Hypotenuse 20 m, angle 30 deg => opposite = 20 * sin(30) = 10 m
    opp9 = round(20 * math.sin(math.radians(30)))
    qs.append(make_mcq(
        "MEDIUM", 0,
        "A 20 m guy-wire supports a Safaricom mast and makes an angle of 30 degrees with the level ground. How high up the mast is the wire attached?",
        f"{opp9} m", ["17.3 m", "11.5 m", "15 m"],
        f"Height = 20 x sin(30 degrees) = 20 x 0.5 = {opp9} m.",
        "The mast height is opposite the 30-degree angle and the wire is the hypotenuse."
    ))
    # Adjacent 15 m, angle 45 deg => height = 15 * tan(45) = 15 m
    h10 = round(15 * math.tan(math.radians(45)))
    qs.append(make_mcq(
        "MEDIUM", 1,
        "Standing 15 m from the base of a flagpole at a Kisii school, a student measures the angle of elevation of the top as 45 degrees (from ground level). How tall is the flagpole?",
        f"{h10} m", ["7.5 m", "30 m", "21.2 m"],
        f"Height = 15 x tan(45 degrees) = 15 x 1 = {h10} m.",
        "Use tan(45 degrees) = opposite / adjacent."
    ))
    # Right triangle: opposite = 5, adjacent = 12 => hypotenuse = 13, cos(theta) = 12/13
    qs.append(make_mcq(
        "MEDIUM", 2,
        "In a right-angled triangle, tan(theta) = 5/12. Using Pythagoras' theorem, find cos(theta).",
        "12/13", ["5/13", "13/12", "7/13"],
        "Hypotenuse = sqrt(5^2 + 12^2) = 13. Therefore cos(theta) = Adjacent / Hypotenuse = 12/13.",
        "Find the hypotenuse first using 5^2 + 12^2 = c^2."
    ))
    # Scenario: Lake Naivasha boat observed from 40 m cliff at angle of depression 45 deg => dist = 40 m
    d12 = round(40 / math.tan(math.radians(45)))
    qs.append(make_scenario(
        "MEDIUM", 1,
        "A Kenya Wildlife Service ranger on a 40 m cliff overlooking Lake Naivasha spots a fishing boat at an angle of depression of 45 degrees.",
        "How far is the boat horizontally from the foot of the cliff?",
        f"{d12} m", ["20 m", "80 m", "56.6 m"],
        f"The angle of elevation from the boat is also 45 degrees, so distance = 40 / tan(45 degrees) = {d12} m.",
        "The cliff height (40 m) is opposite the 45-degree angle."
    ))
    # Ladder 10 m against wall, angle 60 deg with ground => base = 10 * cos(60) = 5 m
    b13 = round(10 * math.cos(math.radians(60)))
    qs.append(make_scenario(
        "MEDIUM", 0,
        "A technician in Nyeri leans a 10 m ladder against a solar-panel roof wall so that it makes an angle of 60 degrees with the horizontal ground.",
        "How far is the foot of the ladder from the base of the wall?",
        f"{b13} m", ["8.7 m", "6 m", "20 m"],
        f"Base distance = 10 x cos(60 degrees) = 10 x 0.5 = {b13} m.",
        "The base distance is adjacent to the 60-degree angle."
    ))
    qs.append(make_tf(
        "MEDIUM", 0,
        "True or False: For any acute angle theta, the value of sin(theta) can never be greater than 1.",
        True,
        "In a right-angled triangle, the hypotenuse is always the longest side, so Opposite / Hypotenuse is always less than 1 for acute angles.",
        "Compare the length of the opposite side to the hypotenuse."
    ))
    # Hypotenuse 16 cm, angle 60 deg => adjacent = 16 * cos(60) = 8 cm
    adj15 = round(16 * math.cos(math.radians(60)))
    qs.append(make_num(
        "MEDIUM", 2,
        "In a right-angled triangle with hypotenuse 16 cm and acute angle 60 degrees, calculate the length of the adjacent side in cm.",
        "Adjacent side = ____ cm",
        [str(adj15)],
        f"Adjacent = 16 x cos(60 degrees) = 16 x 0.5 = {adj15} cm.",
        "Use cos(60 degrees) = 0.5."
    ))
    qs.append(make_matching(
        "MEDIUM", 2,
        "Match each special trigonometric ratio to its exact value.",
        [
            ("sin(30 deg)", "1/2"),
            ("cos(60 deg)", "0.5"),
            ("tan(45 deg)", "1"),
            ("sin(90 deg)", "1.0"),
        ],
        "Each special angle ratio comes directly from the 30-60-90 and 45-45-90 reference triangles.",
        "Recall the standard exact values for 30, 45, 60, and 90 degrees."
    ))
    # 4 HARD
    # Observer eye height 1.6 m, stands 20 m from tree, angle of elevation 45 deg => tree height = 20 + 1.6 = 21.6 m
    th17 = 1.6 + 20 * math.tan(math.radians(45))
    qs.append(make_scenario(
        "HARD", 1,
        "A student whose eye level is 1.6 m above the ground stands 20 m away from a eucalyptus tree in Kakamega Forest and measures the angle of elevation to the treetop as 45 degrees.",
        "What is the total height of the tree?",
        f"{th17:.1f} m", ["20.0 m", "18.4 m", "23.2 m"],
        f"Height above eye level = 20 x tan(45 deg) = 20.0 m. Adding eye level 1.6 m gives {th17:.1f} m.",
        "Don't forget to add the observer's eye height to the vertical leg of the triangle."
    ))
    qs.append(make_fill(
        "HARD", 2,
        "Complete the fundamental Pythagorean trigonometric identity.",
        "For any acute angle theta, sin^2(theta) + cos^2(theta) = ____.",
        ["1"],
        "Dividing Opp^2 + Adj^2 = Hyp^2 by Hyp^2 yields sin^2(theta) + cos^2(theta) = 1.",
        "Apply Pythagoras' theorem to a triangle with hypotenuse 1."
    ))
    # Two-step: sin(theta) = 8/17 => adj = 15 => 15 * tan(theta) = 8
    val19 = 15 * 8 // 15
    qs.append(make_num(
        "HARD", 2,
        "Given that sin(theta) = 8/17 for an acute angle theta, calculate the exact value of 15 x tan(theta).",
        "15 x tan(theta) = ____",
        [str(val19)],
        "By Pythagoras, adjacent = sqrt(17^2 - 8^2) = 15. Thus tan(theta) = 8/15, and 15 x (8/15) = 8.",
        "Find the adjacent side first using 8-15-17 Pythagorean triple."
    ))
    qs.append(make_ordering(
        "HARD", 0,
        "Order the steps to find an unknown side in a right-angled triangle using trigonometry.",
        [
            "Label the sides relative to the given acute angle as Opposite, Adjacent, and Hypotenuse",
            "Choose sine, cosine, or tangent based on which two sides are involved",
            "Write the ratio equation and substitute the known angle and side",
            "Solve the equation for the unknown side and round appropriately",
        ],
        "Labelling sides accurately first ensures you pick the right SOHCAHTOA ratio before solving.",
        "Always label Opposite, Adjacent, and Hypotenuse before choosing a ratio."
    ))
    return qs


def build_math_geometry_01() -> list[dict[str, Any]]:
    """Similarity, Congruence and Enlargement."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    qs.append(make_mcq(
        "EASY", 0,
        "Which of the following is NOT a valid test for triangle congruence?",
        "AAA (Angle-Angle-Angle)", ["SSS (Side-Side-Side)", "SAS (Side-Angle-Side)", "RHS (Right angle-Hypotenuse-Side)"],
        "AAA proves that two triangles are similar, not necessarily congruent, because their side lengths can differ.",
        "Two equilateral triangles of different sizes have the same angles."
    ))
    # Linear scale factor 3 => area scale factor 9
    qs.append(make_mcq(
        "EASY", 1,
        "Two similar rectangular plots have a linear scale factor of 3. What is their area scale factor?",
        "9", ["3", "6", "27"],
        "Area scale factor = k^2 = 3^2 = 9.",
        "Square the linear scale factor to get the area scale factor."
    ))
    # Volume scale factor for k=2 => 8
    qs.append(make_mcq(
        "EASY", 1,
        "A model water tank is enlarged by a linear scale factor of 2. By what factor does its volume increase?",
        "8", ["2", "4", "6"],
        "Volume scale factor = k^3 = 2^3 = 8.",
        "Cube the linear scale factor to find the volume scale factor."
    ))
    # Translation of (2, 5) by vector (3, -1) => (5, 4)
    qs.append(make_mcq(
        "EASY", 2,
        "Find the image of point P(2, 5) under the translation vector T = (3, -1).",
        "(5, 4)", ["(-1, 6)", "(6, -5)", "(5, 6)"],
        "Add the vector components to the coordinates: (2 + 3, 5 - 1) = (5, 4).",
        "For translation, add the x-shift to x and the y-shift to y."
    ))
    # Reflection of (4, -3) in the x-axis => (4, 3)
    qs.append(make_mcq(
        "EASY", 2,
        "What is the image of point A(4, -3) after reflection in the x-axis?",
        "(4, 3)", ["(-4, -3)", "(-4, 3)", "(-3, 4)"],
        "Reflecting in the x-axis keeps x unchanged and negates y: (4, -(-3)) = (4, 3).",
        "When reflecting across the x-axis, only the y-coordinate changes sign."
    ))
    qs.append(make_tf(
        "EASY", 0,
        "True or False: All congruent triangles are automatically similar with a linear scale factor of 1.",
        True,
        "Congruent triangles have equal corresponding angles and equal corresponding sides (ratio 1:1), so they are also similar.",
        "Think about whether identical shapes also have the same shape."
    ))
    qs.append(make_tf(
        "EASY", 2,
        "True or False: Translation, reflection, and rotation all preserve the size and shape of a figure.",
        True,
        "These three transformations are isometries (rigid motions) and produce images congruent to the object.",
        "Does sliding, flipping, or turning a shape change its side lengths?"
    ))
    qs.append(make_fill(
        "EASY", 1,
        "Complete the relationship between linear scale factor k and volume scale factor.",
        "If two similar solids have linear scale factor k, their volume scale factor is ____.",
        ["k^3", "k3"],
        "Volume depends on three linear dimensions, so scaling each by k multiplies volume by k x k x k = k^3.",
        "How many dimensions does volume have?"
    ))
    # 8 MEDIUM
    # Similar triangles: side 4 -> 10 (k=2.5), area 12 cm^2 -> 12 * 6.25 = 75 cm^2
    area9 = round(12 * (10 / 4) ** 2)
    qs.append(make_mcq(
        "MEDIUM", 1,
        "Two similar triangles have corresponding bases of 4 cm and 10 cm. If the area of the smaller triangle is 12 cm^2, what is the area of the larger triangle?",
        f"{area9} cm^2", ["30 cm^2", "48 cm^2", "60 cm^2"],
        f"Linear scale factor k = 10/4 = 2.5. Area scale factor k^2 = 6.25. Larger area = 12 x 6.25 = {area9} cm^2.",
        "Find k = 10/4, square it, then multiply by 12."
    ))
    # Enlargement of (3, -2) centre (0,0) scale factor -2 => (-6, 4)
    qs.append(make_mcq(
        "MEDIUM", 2,
        "Find the image of point Q(3, -2) under an enlargement centred at the origin (0, 0) with scale factor -2.",
        "(-6, 4)", ["(6, -4)", "(-6, -4)", "(1, -4)"],
        "Multiply both coordinates by -2: (-2 x 3, -2 x -2) = (-6, 4).",
        "For enlargement about the origin, multiply (x, y) by k."
    ))
    # Rotation 90 deg anticlockwise about origin of (4, 1) => (-1, 4)
    qs.append(make_mcq(
        "MEDIUM", 2,
        "Point M(4, 1) is rotated 90 degrees anticlockwise about the origin (0, 0). What are the coordinates of its image M'?",
        "(-1, 4)", ["(1, -4)", "(-4, -1)", "(1, 4)"],
        "A 90-degree anticlockwise rotation about the origin maps (x, y) to (-y, x), so (4, 1) -> (-1, 4).",
        "Use the rule (x, y) -> (-y, x) for +90 degrees about the origin."
    ))
    # Scenario: architect's model of Mombasa bridge; linear scale 1:50, model vol 20 cm^3 -> wait, let's use k=10 for clean numbers
    # Model tank 1:10 scale, model capacity 4 litres => actual = 4 * 10^3 = 4,000 litres
    cap12 = 4 * (10 ** 3)
    qs.append(make_scenario(
        "MEDIUM", 1,
        "An engineer in Kisumu builds a 1:10 scale model of a cylindrical community water tank. The scale model holds 4 litres of water.",
        "How many litres of water will the actual full-size tank hold?",
        f"{cap12:,} litres", ["40 litres", "400 litres", "40,000 litres"],
        f"Linear scale factor k = 10, so volume scale factor k^3 = 1,000. Actual capacity = 4 x 1,000 = {cap12:,} litres.",
        "Multiply the model capacity by 10^3."
    ))
    qs.append(make_scenario(
        "MEDIUM", 0,
        "In a roof truss at a Nyeri school, triangles ABC and DEF both have a 90-degree angle, equal hypotenuses AC = DF = 10 m, and equal vertical struts AB = DE = 6 m.",
        "Which congruence condition proves that triangle ABC is congruent to triangle DEF?",
        "RHS", ["ASA", "SSS", "SAS"],
        "Both triangles share a Right angle, equal Hypotenuses, and one equal corresponding Side (RHS).",
        "Notice the right angle and the hypotenuse are given."
    ))
    qs.append(make_tf(
        "MEDIUM", 1,
        "True or False: If two similar solids have a volume ratio of 8 : 27, their linear scale factor is 2 : 3.",
        True,
        "Taking the cube root of 8 : 27 gives 2 : 3, which is the ratio of their corresponding lengths.",
        "Take the cube root of both numbers in the volume ratio."
    ))
    # Enlargement from centre (1, 1) with k=3 of (3, 2): (1 + 3*(3-1), 1 + 3*(2-1)) = (7, 4) -> ask x-coord = 7
    qs.append(make_num(
        "MEDIUM", 2,
        "Point B(3, 2) is enlarged with scale factor 3 about the centre C(1, 1). What is the x-coordinate of the image B'?",
        "x-coordinate of B' = ____",
        ["7"],
        "Vector CB = (3 - 1, 2 - 1) = (2, 1). Scaling by 3 gives (6, 3). Adding to C(1, 1) yields B'(7, 4), so x = 7.",
        "Multiply the horizontal distance from centre (3 - 1) by 3, then add back to 1."
    ))
    qs.append(make_matching(
        "MEDIUM", 2,
        "Match each transformation of point (x, y) about the origin to its coordinate rule.",
        [
            ("Reflection in y-axis", "(-x, y)"),
            ("Reflection in y = x", "(y, x)"),
            ("Rotation 180 deg about origin", "(-x, -y)"),
            ("Enlargement scale factor k about origin", "(kx, ky)"),
        ],
        "Each coordinate rule maps (x, y) directly to its transformed image.",
        "Test each rule with a sample point like (2, 3)."
    ))
    # 4 HARD
    # Two similar bottles: volumes 250 ml and 2000 ml (ratio 1:8 => k=2, k^2=4). Smaller label area 60 cm^2 => larger 240 cm^2
    la17 = 60 * (round((2000 / 250) ** (1 / 3)) ** 2)
    qs.append(make_scenario(
        "HARD", 1,
        "A Kenyan juice manufacturer sells mango juice in two geometrically similar bottles holding 250 ml and 2,000 ml. The smaller bottle has a surface area of 60 cm^2 for its label.",
        "What is the surface area of the label on the larger bottle?",
        f"{la17} cm^2", ["120 cm^2", "480 cm^2", "180 cm^2"],
        f"Volume ratio = 2000/250 = 8, so linear scale factor k = cube_root(8) = 2 and area scale factor k^2 = 4. Label area = 60 x 4 = {la17} cm^2.",
        "Find k from the cube root of the volume ratio, then square k for area."
    ))
    qs.append(make_fill(
        "HARD", 2,
        "A shape has area 15 cm^2 and is enlarged with a negative scale factor of -3.",
        "The area of the enlarged image is ____ cm^2.",
        ["135"],
        "Area scale factor is k^2 = (-3)^2 = 9 (area is always positive), so image area = 15 x 9 = 135 cm^2.",
        "Square the scale factor (-3)^2 and multiply by 15."
    ))
    # Shadow similarity: 1.5 m stick casts 2 m shadow; tree casts 14 m shadow => height = 10.5 m
    h19 = 1.5 * 14 / 2
    qs.append(make_num(
        "HARD", 0,
        "At midday in Nakuru, a vertical 1.5 m metre-rule casts a 2 m shadow while a nearby acacia tree casts a 14 m shadow. Calculate the height of the tree in metres.",
        "Tree height = ____ m",
        [f"{h19:.1f}"],
        f"By similar right triangles, h / 14 = 1.5 / 2 => h = 14 x 0.75 = {h19:.1f} m.",
        "Set up the proportion height / 14 = 1.5 / 2."
    ))
    qs.append(make_ordering(
        "HARD", 1,
        "Order the steps to find the surface area of a larger similar solid when given both volumes and the smaller surface area.",
        [
            "Divide the larger volume by the smaller volume to find the volume scale factor k^3",
            "Take the cube root of the volume scale factor to find the linear scale factor k",
            "Square the linear scale factor to obtain the area scale factor k^2",
            "Multiply the smaller solid's surface area by k^2",
        ],
        "You must pass through the linear scale factor k to convert a volume ratio into an area ratio.",
        "Volume ratio -> linear ratio -> area ratio."
    ))
    return qs


def build_math_geometry_02() -> list[dict[str, Any]]:
    """Equation of a Straight Line and Circle Theorems."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    qs.append(make_mcq(
        "EASY", 0,
        "What is the gradient and y-intercept of the straight line y = 3x - 5?",
        "Gradient = 3, y-intercept = -5",
        ["Gradient = -5, y-intercept = 3", "Gradient = 3, y-intercept = 5", "Gradient = -3, y-intercept = -5"],
        "In y = mx + c, m is the gradient (3) and c is the y-intercept (-5).",
        "Compare directly with y = mx + c."
    ))
    # Gradient through (1, 2) and (4, 11) => (11-2)/(4-1) = 3
    m2 = (11 - 2) // (4 - 1)
    qs.append(make_mcq(
        "EASY", 0,
        "Calculate the gradient of the line passing through points A(1, 2) and B(4, 11).",
        f"{m2}", ["1/3", "9", "4"],
        f"Gradient m = (y2 - y1) / (x2 - x1) = (11 - 2) / (4 - 1) = 9 / 3 = {m2}.",
        "Divide the change in y by the change in x."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "Which line is parallel to y = 4x + 7?",
        "y = 4x - 2", ["y = -4x + 7", "y = (1/4)x + 7", "y = -(1/4)x - 2"],
        "Parallel lines have equal gradients (m1 = m2 = 4), so y = 4x - 2 is parallel.",
        "Look for the equation with the exact same coefficient of x."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "If line L1 has a gradient of 2, what is the gradient of a line L2 perpendicular to L1?",
        "-1/2", ["2", "-2", "1/2"],
        "For perpendicular lines, m1 * m2 = -1, so m2 = -1 / 2.",
        "Take the negative reciprocal of 2."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "What is the size of an angle subtended at the circumference of a circle by a diameter (angle in a semicircle)?",
        "90 degrees", ["180 degrees", "45 degrees", "60 degrees"],
        "By the circle theorem, the angle in a semicircle is always a right angle (90 degrees).",
        "A diameter subtends 180 degrees at the centre, and the circumference angle is half of that."
    ))
    qs.append(make_tf(
        "EASY", 1,
        "True or False: Two lines with gradients m1 = 3/4 and m2 = -4/3 are perpendicular to each other.",
        True,
        "Their product is (3/4) x (-4/3) = -1, which confirms the lines are perpendicular.",
        "Multiply the two gradients and check if the product equals -1."
    ))
    qs.append(make_tf(
        "EASY", 2,
        "True or False: The angle subtended by an arc at the centre of a circle is half the angle it subtends at the circumference.",
        False,
        "It is the reverse: the angle at the centre is TWICE the angle subtended by the same arc at the circumference.",
        "Which angle is larger: the one at the centre or the one at the circumference?"
    ))
    qs.append(make_fill(
        "EASY", 2,
        "Complete the cyclic quadrilateral angle property.",
        "Opposite angles of a cyclic quadrilateral always add up to ____ degrees.",
        ["180"],
        "Opposite angles in a quadrilateral whose four vertices lie on a circle are supplementary (sum = 180 degrees).",
        "Think of supplementary angles."
    ))
    # 8 MEDIUM
    # Line through (2, 7) with gradient 3 => y - 7 = 3(x - 2) => y = 3x + 1
    qs.append(make_mcq(
        "MEDIUM", 0,
        "Find the equation of the straight line with gradient 3 passing through the point (2, 7).",
        "y = 3x + 1", ["y = 3x - 1", "y = 3x + 7", "y = 2x + 3"],
        "Substitute x = 2, y = 7 into y = 3x + c: 7 = 3(2) + c => c = 1, giving y = 3x + 1.",
        "Use y = mx + c and solve for c."
    ))
    # Rearrange 2y + 6x = 10 => y = -3x + 5 => gradient = -3
    qs.append(make_mcq(
        "MEDIUM", 0,
        "What is the gradient of the line given by the equation 2y + 6x = 10?",
        "-3", ["3", "-6", "5"],
        "Rearrange into y = mx + c: 2y = -6x + 10 => y = -3x + 5, so the gradient is -3.",
        "Make y the subject of the equation first."
    ))
    # Circle theorem: angle at centre = 116 deg => angle at circumference = 58 deg
    ang11 = 116 // 2
    qs.append(make_mcq(
        "MEDIUM", 2,
        "In a circle with centre O, arc AB subtends an angle of 116 degrees at O. What angle does arc AB subtend at a point C on the major arc?",
        f"{ang11} degrees", ["232 degrees", "64 degrees", "90 degrees"],
        f"The angle at the circumference is half the angle at the centre: 116 / 2 = {ang11} degrees.",
        "Divide the central angle by 2."
    ))
    # Scenario: SGR Nairobi-Mombasa distance-time linear graph: (0, 0) to (4, 480) => y = 120x
    qs.append(make_scenario(
        "MEDIUM", 0,
        "A Madaraka Express SGR train travels at a constant speed from Nairobi, covering 240 km in 2 hours and 480 km in 4 hours.",
        "Which linear equation relates distance d (km) to time t (hours)?",
        "d = 120t", ["d = 240t", "d = 120t + 240", "t = 120d"],
        "Gradient = (480 - 240) / (4 - 2) = 120 km/h and d = 0 when t = 0, so d = 120t.",
        "Find the gradient (speed) and notice the line passes through (0, 0)."
    ))
    # Circle theorem: diameter AB, point C on circle, angle CAB = 34 deg => angle CBA = 56 deg
    ang13 = 180 - 90 - 34
    qs.append(make_scenario(
        "MEDIUM", 2,
        "A circular roundabout in Kisumu has a straight pedestrian path AB passing through its centre O. A kiosk sits at point C on the circular edge such that angle CAB = 34 degrees.",
        "What is the size of angle CBA?",
        f"{ang13} degrees", ["34 degrees", "68 degrees", "146 degrees"],
        f"Since AB is a diameter, angle ACB = 90 degrees. In triangle ABC, angle CBA = 180 - 90 - 34 = {ang13} degrees.",
        "Use the angle in a semicircle theorem first, then the angle sum of a triangle."
    ))
    qs.append(make_tf(
        "MEDIUM", 2,
        "True or False: A tangent to a circle is always perpendicular to the radius drawn to the point of contact.",
        True,
        "By the tangent-radius theorem, the angle between a tangent and the radius at the point of tangency is always 90 degrees.",
        "Recall the angle between a wheel's spoke and the flat ground."
    ))
    # Line perpendicular to y = (1/3)x + 2 passing through (0, 4) => m = -3, at x = 2 => y = -2 -> let's ask y-intercept of line parallel to y=2x-1 through (3, 10) => c = 4
    c15 = 10 - 2 * 3
    qs.append(make_num(
        "MEDIUM", 1,
        "A line parallel to y = 2x - 1 passes through the point (3, 10). What is its y-intercept c?",
        "c = ____",
        [str(c15)],
        f"Parallel lines share gradient m = 2. Substituting (3, 10) into y = 2x + c gives 10 = 6 + c, so c = {c15}.",
        "Use m = 2 and substitute x = 3, y = 10 into y = mx + c."
    ))
    qs.append(make_matching(
        "MEDIUM", 2,
        "Match each circle theorem to its angle relationship.",
        [
            ("Angle in a semicircle", "Always equals 90 degrees"),
            ("Angles in the same segment", "Are equal to each other"),
            ("Opposite angles of a cyclic quadrilateral", "Sum to 180 degrees"),
            ("Tangent and radius at point of contact", "Meet at 90 degrees"),
        ],
        "These four core circle theorems are foundational for Grade 9 KJSEA geometry.",
        "Recall whether each property gives 90 degrees, 180 degrees, or equality."
    ))
    # 4 HARD
    # Perpendicular bisector of (1, 2) and (5, 6): midpoint (3, 4), grad = 1, perp grad = -1 => y - 4 = -1(x - 3) => y = -x + 7
    qs.append(make_scenario(
        "HARD", 1,
        "Two rural clinics in Machakos are mapped at coordinates A(1, 2) and B(5, 6). A mobile ambulance station is placed along the perpendicular bisector of AB.",
        "What is the equation of the perpendicular bisector of segment AB?",
        "y = -x + 7", ["y = x + 1", "y = -x + 1", "y = x + 7"],
        "Midpoint M = ((1+5)/2, (2+6)/2) = (3, 4). Gradient of AB = (6-2)/(5-1) = 1, so perpendicular gradient = -1. Through (3, 4): y = -x + 7.",
        "Find the midpoint of AB and the negative reciprocal of AB's gradient."
    ))
    # Cyclic quad PQRS: angle P = 2x + 10, opposite angle R = 3x - 30 => 5x - 20 = 180 => x = 40
    x18 = (180 + 20) // 5
    qs.append(make_fill(
        "HARD", 2,
        "In a cyclic quadrilateral PQRS, opposite angles are angle P = (2x + 10) degrees and angle R = (3x - 30) degrees.",
        "Solving for x gives x = ____.",
        [str(x18)],
        f"Opposite angles sum to 180: (2x + 10) + (3x - 30) = 180 => 5x - 20 = 180 => 5x = 200 => x = {x18}.",
        "Set the sum of the two expressions equal to 180."
    ))
    # Line through (-2, 5) perpendicular to 2x + 4y = 8 (m = -1/2 => perp m = 2): y = 2x + 9, x-intercept? No, y-intercept = 9
    c19 = 5 - 2 * (-2)
    qs.append(make_num(
        "HARD", 1,
        "A straight line passes through (-2, 5) and is perpendicular to the line 2x + 4y = 8. Calculate its y-intercept.",
        "y-intercept = ____",
        [str(c19)],
        f"2x + 4y = 8 rearranges to y = -0.5x + 2 (m = -1/2). Perpendicular gradient is 2. Using (-2, 5): 5 = 2(-2) + c => c = {c19}.",
        "Find the gradient of 2x + 4y = 8 first, take its negative reciprocal, then find c."
    ))
    qs.append(make_ordering(
        "HARD", 0,
        "Order the steps to find the equation of a straight line passing through two given points (x1, y1) and (x2, y2).",
        [
            "Compute the gradient m = (y2 - y1) / (x2 - x1)",
            "Write the general line equation y = mx + c with the computed m",
            "Substitute one of the given points (x1, y1) into the equation to solve for c",
            "State the final equation in the form y = mx + c",
        ],
        "Finding the gradient first allows you to determine the y-intercept c using either point.",
        "You need the gradient m before solving for the intercept c."
    ))
    return qs


def build_math_data_01() -> list[dict[str, Any]]:
    """Cumulative Frequency, Quartiles and Range."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    data1 = [12, 18, 25, 31, 40]
    qs.append(make_mcq(
        "EASY", 0,
        "Find the range of the test scores: 12, 18, 25, 31, 40.",
        f"{max(data1) - min(data1)}", ["25", "18", "52"],
        f"Range = Maximum - Minimum = 40 - 12 = {max(data1) - min(data1)}.",
        "Subtract the smallest value from the largest value."
    ))
    data2 = [14, 16, 19, 22, 27, 30, 35]
    qs.append(make_mcq(
        "EASY", 0,
        "What is the median of the ordered dataset: 14, 16, 19, 22, 27, 30, 35?",
        "22", ["19", "27", "21"],
        "There are 7 values; the middle (4th) value is 22.",
        "Find the exact middle value of the ordered list."
    ))
    qs.append(make_mcq(
        "EASY", 0,
        "How is the interquartile range (IQR) calculated from the lower quartile (Q1) and upper quartile (Q3)?",
        "IQR = Q3 - Q1", ["IQR = Q3 + Q1", "IQR = (Q3 - Q1) / 2", "IQR = Max - Q2"],
        "The interquartile range measures the spread of the middle 50% of data: IQR = Q3 - Q1.",
        "Subtract the lower quartile from the upper quartile."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "What percentage of data values lie below the upper quartile (Q3) on a cumulative frequency curve (ogive)?",
        "75%", ["25%", "50%", "100%"],
        "Q3 is the 75th percentile, meaning 75% of the observations lie at or below Q3.",
        "Q1 is 25%, Median (Q2) is 50%, and Q3 is the next quarter."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "Another name for a cumulative frequency curve is:",
        "An ogive", ["A histogram", "A scatter plot", "A pie chart"],
        "A smooth curve plotted from cumulative frequencies against upper class boundaries is called an ogive.",
        "It is a five-letter statistical term starting with 'o'."
    ))
    qs.append(make_tf(
        "EASY", 0,
        "True or False: The interquartile range (IQR) is less affected by extreme outliers than the range.",
        True,
        "Because the IQR focuses only on the middle 50% of data (Q1 to Q3), extreme maximum or minimum outliers do not distort it.",
        "Compare what happens to Max - Min vs Q3 - Q1 if one huge outlier is added."
    ))
    qs.append(make_tf(
        "EASY", 1,
        "True or False: On a box plot, the vertical line inside the box represents the median (Q2).",
        True,
        "A box plot displays Minimum, Q1, Median (line inside box), Q3, and Maximum.",
        "Recall the five-number summary shown on a box-and-whisker plot."
    ))
    qs.append(make_fill(
        "EASY", 0,
        "Complete the quartile definition.",
        "The lower quartile Q1 corresponds to the ____th percentile of an ordered dataset.",
        ["25"],
        "The lower quartile divides the lowest 25% of observations from the upper 75%.",
        "One quarter of 100% is what percentage?"
    ))
    # 8 MEDIUM
    # Dataset: 10, 12, 15, 18, 20, 24, 28, 30, 35, 40, 45 (11 values)
    # Q2 = 24 (6th), lower half = 10,12,15,18,20 -> Q1=15; upper half = 28,30,35,40,45 -> Q3=35; IQR = 20
    qs.append(make_mcq(
        "MEDIUM", 0,
        "Find the interquartile range (IQR) of the 11 ordered KJSEA maths mock marks: 10, 12, 15, 18, 20, 24, 28, 30, 35, 40, 45.",
        "20", ["35", "15", "24"],
        "Median = 24. Lower half (10,12,15,18,20) gives Q1 = 15; upper half (28,30,35,40,45) gives Q3 = 35. IQR = 35 - 15 = 20.",
        "Find the median of the lower half (Q1) and upper half (Q3), then subtract."
    ))
    # Ogive with N=80 students: Q1 at 20th, Median at 40th, Q3 at 60th
    qs.append(make_mcq(
        "MEDIUM", 1,
        "A cumulative frequency curve (ogive) represents the masses of 80 Grade 9 learners in Eldoret. At which cumulative frequency position do you read the upper quartile Q3?",
        "60", ["40", "20", "75"],
        "Q3 is located at (3/4) x N = (3/4) x 80 = 60 on the cumulative frequency axis.",
        "Calculate 75% of 80."
    ))
    qs.append(make_mcq(
        "MEDIUM", 2,
        "Stream 9A has a median score of 68 and IQR of 10. Stream 9B has a median score of 68 and IQR of 22. Which conclusion is most accurate?",
        "Stream 9A's scores are more consistent (less spread out) than Stream 9B's",
        [
            "Stream 9B performed better on average than Stream 9A",
            "Stream 9A has a higher maximum score than Stream 9B",
            "Both streams have identical score distributions",
        ],
        "Both streams share the same median (68), but Stream 9A has a smaller IQR (10 < 22), meaning its marks are more consistent.",
        "A smaller IQR indicates greater consistency around the median."
    ))
    # Cumulative frequency table scenario: frequencies [5, 12, 18, 10, 5] -> cum [5, 17, 35, 45, 50]
    qs.append(make_scenario(
        "MEDIUM", 1,
        "A Kakamega teacher groups 50 students' science marks into 5 class intervals with frequencies 5, 12, 18, 10, and 5 respectively.",
        "What is the cumulative frequency at the end of the third class interval?",
        "35", ["18", "17", "45"],
        "Cumulative frequency adds frequencies successively: 5 + 12 + 18 = 35.",
        "Add the first three class frequencies together."
    ))
    qs.append(make_scenario(
        "MEDIUM", 2,
        "A Nakuru dairy farmer compares daily milk yields (litres) of two herds. Herd X: Median = 18 L, IQR = 3 L. Herd Y: Median = 21 L, IQR = 8 L.",
        "Which statement correctly compares Herd X and Herd Y?",
        "Herd Y has a higher typical yield, while Herd X has more consistent yields",
        [
            "Herd X has both a higher typical yield and greater consistency",
            "Herd Y has both a higher typical yield and greater consistency",
            "Herd X has a higher typical yield, while Herd Y is more consistent",
        ],
        "Higher median (21 > 18) means higher typical yield for Herd Y; smaller IQR (3 < 8) means Herd X is more consistent.",
        "Compare medians for average level and IQRs for consistency."
    ))
    qs.append(make_tf(
        "MEDIUM", 1,
        "True or False: When plotting an ogive for grouped data, cumulative frequencies are plotted against the upper class boundaries.",
        True,
        "Cumulative frequency counts all values up to the upper boundary of each class, so points are plotted at upper class boundaries.",
        "Think about where all values in a class interval have been accumulated."
    ))
    # Box plot: Q1=42, Q3=68 => semi-interquartile range = (68-42)/2 = 13 -> ask IQR = 26
    iqr15 = 68 - 42
    qs.append(make_num(
        "MEDIUM", 0,
        "From a box plot of Kisumu County rainfall data, Q1 = 42 mm and Q3 = 68 mm. Calculate the interquartile range (IQR) in mm.",
        "IQR = ____ mm",
        [str(iqr15)],
        f"IQR = Q3 - Q1 = 68 - 42 = {iqr15} mm.",
        "Subtract Q1 from Q3."
    ))
    qs.append(make_matching(
        "MEDIUM", 1,
        "Match each value in a five-number summary to its role in a box plot.",
        [
            ("Minimum", "Left end of the lower whisker"),
            ("Lower Quartile (Q1)", "Left edge of the box"),
            ("Median (Q2)", "Line dividing the inside of the box"),
            ("Upper Quartile (Q3)", "Right edge of the box"),
        ],
        "The five-number summary (Min, Q1, Q2, Q3, Max) directly constructs every part of a box plot.",
        "Picture a horizontal box-and-whisker diagram from left to right."
    ))
    # 4 HARD
    # Ogive N=120: 96 learners scored <= 70 marks => how many scored > 70? 120 - 96 = 24 (20%)
    above17 = 120 - 96
    pct17 = int(round(above17 / 120 * 100))
    qs.append(make_scenario(
        "HARD", 1,
        "An ogive of 120 Grade 9 candidates in Nyeri shows a cumulative frequency of 96 at the 70-mark boundary.",
        "What percentage of the candidates scored strictly MORE than 70 marks?",
        f"{pct17}%", ["80%", "24%", "15%"],
        f"Candidates scoring > 70 = 120 - 96 = {above17}. Percentage = ({above17} / 120) x 100% = {pct17}%.",
        "Subtract 96 from 120 first, then express as a percentage of 120."
    ))
    # Semi-interquartile range = (Q3 - Q1)/2; if Q1 = 28 and semi-IQR = 9 => Q3 = 46
    q3_18 = 28 + 2 * 9
    qs.append(make_fill(
        "HARD", 0,
        "A distribution has a lower quartile Q1 = 28 and a semi-interquartile range of 9.",
        "The upper quartile Q3 is ____.",
        [str(q3_18)],
        f"Semi-IQR = (Q3 - Q1) / 2 => 9 = (Q3 - 28) / 2 => Q3 - 28 = 18 => Q3 = {q3_18}.",
        "Multiply the semi-interquartile range by 2 to get the full IQR, then add Q1."
    ))
    # Even dataset of 8 values: 5, 9, 11, 15, 19, 23, 27, 33 -> Q1 = (9+11)/2=10, Q3 = (23+27)/2=25 => IQR = 15
    iqr19 = ((23 + 27) // 2) - ((9 + 11) // 2)
    qs.append(make_num(
        "HARD", 0,
        "Calculate the interquartile range (IQR) of the 8 ordered values: 5, 9, 11, 15, 19, 23, 27, 33.",
        "IQR = ____",
        [str(iqr19)],
        f"Lower half (5, 9, 11, 15) has Q1 = (9+11)/2 = 10; upper half (19, 23, 27, 33) has Q3 = (23+27)/2 = 25. IQR = 25 - 10 = {iqr19}.",
        "Split the 8 numbers into two halves of 4 and find the median of each half."
    ))
    qs.append(make_ordering(
        "HARD", 1,
        "Order the steps to construct and read the median from a cumulative frequency curve (ogive).",
        [
            "Add a cumulative frequency column by summing class frequencies progressively",
            "Plot cumulative frequencies against upper class boundaries and join with a smooth curve",
            "Locate N / 2 on the vertical cumulative frequency axis",
            "Move horizontally to the curve and drop vertically to read the median on the horizontal axis",
        ],
        "You must compute cumulative frequencies and draw the smooth curve before reading the N/2 position.",
        "Start with the table, then plot, then read N/2."
    ))
    return qs


def build_math_data_02() -> list[dict[str, Any]]:
    """Tree Diagrams and Combined Probability."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    qs.append(make_mcq(
        "EASY", 1,
        "A fair six-sided die is rolled once. What is the probability of rolling a 2 OR a 5?",
        "1/3", ["1/6", "1/36", "2/3"],
        "Rolling a 2 and rolling a 5 are mutually exclusive: P(2 or 5) = 1/6 + 1/6 = 2/6 = 1/3.",
        "Add the individual probabilities for mutually exclusive outcomes."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "A fair coin is tossed twice. What is the probability of getting two Heads (HH)?",
        "1/4", ["1/2", "3/4", "1/8"],
        "The tosses are independent: P(H and H) = (1/2) x (1/2) = 1/4.",
        "Multiply the probabilities along the Head-Head branch."
    ))
    qs.append(make_mcq(
        "EASY", 0,
        "On a probability tree diagram, what must the probabilities on all branches coming out of a single node add up to?",
        "1", ["0.5", "2", "100"],
        "Because the branches from any node represent all mutually exclusive possible outcomes at that stage, their probabilities sum to 1.",
        "Certainty in probability equals 1."
    ))
    qs.append(make_mcq(
        "EASY", 0,
        "If the probability that it rains in Kericho tomorrow is 0.7, what is the probability that it does NOT rain?",
        "0.3", ["0.7", "0.49", "1.7"],
        "P(not rain) = 1 - P(rain) = 1 - 0.7 = 0.3.",
        "Subtract the given probability from 1."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "A bag has 3 red pens and 7 blue pens. One pen is picked at random, replaced, and a second pen is picked. What is the probability both pens are red?",
        "9/100", ["6/10", "3/10", "6/90"],
        "With replacement, events are independent: P(R, R) = (3/10) x (3/10) = 9/100.",
        "Since the first pen is replaced, the probability stays 3/10 on the second draw."
    ))
    qs.append(make_tf(
        "EASY", 1,
        "True or False: For two independent events A and B, P(A and B) = P(A) x P(B).",
        True,
        "The multiplication rule for independent events states that P(A and B) = P(A) x P(B).",
        "Independent events use multiplication for 'AND'."
    ))
    qs.append(make_tf(
        "EASY", 2,
        "True or False: Drawing two marbles from a bag WITHOUT replacement produces independent events.",
        False,
        "Without replacement, the total number of marbles changes after the first draw, so the second draw depends on the first.",
        "Does the denominator stay the same when you do not put the first marble back?"
    ))
    qs.append(make_fill(
        "EASY", 1,
        "Complete the probability rule for mutually exclusive events.",
        "If events A and B cannot happen at the same time, they are called mutually ____ events.",
        ["exclusive"],
        "Mutually exclusive events have no common outcomes, so P(A or B) = P(A) + P(B).",
        "The phrase is 'mutually ____'."
    ))
    # 8 MEDIUM
    # Independent: P(pass math)=0.8, P(pass sci)=0.75 => P(both)=0.6
    p9 = round(0.8 * 0.75, 2)
    qs.append(make_mcq(
        "MEDIUM", 1,
        "The probability that Baraka passes a Maths quiz is 0.8 and an Integrated Science quiz is 0.75 independently. What is the probability he passes BOTH quizzes?",
        f"{p9}", ["0.55", "0.95", "0.20"],
        f"P(Maths and Science) = 0.8 x 0.75 = {p9}.",
        "Multiply the two independent probabilities."
    ))
    # Without replacement: 4 green, 6 yellow mangoes (total 10). Pick 2 without replacement: P(both green) = (4/10)*(3/9) = 12/90 = 2/15
    f10 = Fraction(4, 10) * Fraction(3, 9)
    qs.append(make_mcq(
        "MEDIUM", 2,
        "A Machakos basket holds 4 green mangoes and 6 ripe yellow mangoes. Two mangoes are picked at random WITHOUT replacement. What is the probability both are green?",
        f"{f10.numerator}/{f10.denominator}", ["4/25", "1/5", "7/19"],
        f"P(G1 and G2) = (4/10) x (3/9) = 12/90 = {f10.numerator}/{f10.denominator}.",
        "After picking one green mango, 3 green mangoes remain out of 9 total."
    ))
    # P(at least one head in 2 coin tosses) = 1 - 1/4 = 3/4
    qs.append(make_mcq(
        "MEDIUM", 0,
        "A fair coin is tossed twice. Using a tree diagram, what is the probability of obtaining AT LEAST one Head?",
        "3/4", ["1/4", "1/2", "2/3"],
        "P(at least one H) = 1 - P(T, T) = 1 - (1/2 x 1/2) = 3/4.",
        "Count the outcomes HH, HT, TH out of 4 equally likely outcomes."
    ))
    # Scenario: matatu on time 0.6 on Mon and Tue independently => P(late both days) = 0.4 * 0.4 = 0.16
    p12 = round(0.4 * 0.4, 2)
    qs.append(make_scenario(
        "MEDIUM", 0,
        "A Nairobi school bus arrives on time with probability 0.6 each morning, independently of previous days.",
        "What is the probability that the bus is LATE on both Monday and Tuesday?",
        f"{p12}", ["0.36", "0.48", "0.80"],
        f"P(Late) = 1 - 0.6 = 0.4. P(Late Mon and Late Tue) = 0.4 x 0.4 = {p12}.",
        "Find P(Late) first, then multiply it by itself."
    ))
    # Scenario: 5 tea bags, 3 coffee sachets (8 total). Pick 2 without replacement: P(one of each) = (5/8)(3/7)+(3/8)(5/7) = 30/56 = 15/28
    f13 = Fraction(5, 8) * Fraction(3, 7) + Fraction(3, 8) * Fraction(5, 7)
    qs.append(make_scenario(
        "MEDIUM", 2,
        "A staffroom tray in Nakuru contains 5 Kenyan tea bags and 3 coffee sachets. A teacher picks two items at random without replacement.",
        "What is the probability of picking one tea bag and one coffee sachet (in either order)?",
        f"{f13.numerator}/{f13.denominator}", ["15/56", "15/64", "5/14"],
        f"P(T then C) + P(C then T) = (5/8)(3/7) + (3/8)(5/7) = 15/56 + 15/56 = 30/56 = {f13.numerator}/{f13.denominator}.",
        "Add the two branches: (Tea then Coffee) + (Coffee then Tea)."
    ))
    qs.append(make_tf(
        "MEDIUM", 0,
        "True or False: To find the probability of a single complete path on a tree diagram, you multiply the probabilities along its branches.",
        True,
        "Moving along branches represents 'AND', so probabilities along a path are multiplied together.",
        "Multiply along branches; add across different paths."
    ))
    # P(A)=0.3, P(B)=0.5 independent => P(A or B) = 0.3 + 0.5 - 0.15 = 0.65 (ask P(neither) = 0.7 * 0.5 = 0.35)
    p15 = round(0.7 * 0.5, 2)
    qs.append(make_num(
        "MEDIUM", 1,
        "Two independent solar lamps have probabilities 0.3 and 0.5 of failing during a storm. What is the probability that NEITHER lamp fails (as a decimal)?",
        "P(neither fails) = ____",
        [f"{p15:.2f}"],
        f"P(Lamp 1 works) = 0.7 and P(Lamp 2 works) = 0.5. P(both work) = 0.7 x 0.5 = {p15:.2f}.",
        "Multiply the probabilities that each lamp works: (1 - 0.3) x (1 - 0.5)."
    ))
    qs.append(make_matching(
        "MEDIUM", 1,
        "Match each probability concept to its correct rule or description.",
        [
            ("Mutually exclusive P(A or B)", "P(A) + P(B)"),
            ("Independent P(A and B)", "P(A) x P(B)"),
            ("Complementary event P(not A)", "1 - P(A)"),
            ("Without replacement", "Second-stage probabilities depend on first draw"),
        ],
        "Distinguishing addition, multiplication, complements, and dependence is essential for combined probability.",
        "Match 'or' with addition and 'and' with multiplication."
    ))
    # 4 HARD
    # Dependent weather: P(Rain today)=0.4. If rain, P(Rain tomorrow)=0.7; if dry, P(Rain tomorrow)=0.2.
    # P(Rain tomorrow) = 0.4*0.7 + 0.6*0.2 = 0.28 + 0.12 = 0.40
    p17 = round(0.4 * 0.7 + 0.6 * 0.2, 2)
    qs.append(make_scenario(
        "HARD", 0,
        "In Nyeri, the probability of rain today is 0.4. If it rains today, the probability of rain tomorrow is 0.7; if it is dry today, the probability of rain tomorrow is 0.2.",
        "Using a tree diagram, what is the total probability that it rains tomorrow?",
        f"{p17:.2f}", ["0.28", "0.12", "0.45"],
        f"P(Rain tomorrow) = P(R, R) + P(D, R) = (0.4 x 0.7) + (0.6 x 0.2) = 0.28 + 0.12 = {p17:.2f}.",
        "Add the two paths that end with 'Rain tomorrow'."
    ))
    # 3 red, 2 blue, 5 green (10 total) without replacement: P(both same colour)
    # = (3*2 + 2*1 + 5*4) / 90 = (6 + 2 + 20) / 90 = 28/90 = 14/45
    f18 = Fraction(3*2 + 2*1 + 5*4, 10*9)
    qs.append(make_fill(
        "HARD", 2,
        "A box has 3 red, 2 blue, and 5 green counters. Two counters are drawn without replacement.",
        "In simplest fraction form, the probability that both counters have the same colour is ____.",
        [f"{f18.numerator}/{f18.denominator}"],
        f"P(RR) + P(BB) + P(GG) = (3/10)(2/9) + (2/10)(1/9) + (5/10)(4/9) = (6 + 2 + 20)/90 = 28/90 = {f18.numerator}/{f18.denominator}.",
        "Sum the probabilities of RR, BB, and GG, then simplify the fraction."
    ))
    # 3 independent shots at goal, P(score)=0.5 each => P(at least one goal) = 1 - 0.5^3 = 0.875
    p19 = 1 - (0.5 ** 3)
    qs.append(make_num(
        "HARD", 1,
        "A Harambee Stars penalty taker has a 0.5 probability of scoring each independent kick. What is the probability of scoring AT LEAST ONE goal in 3 kicks (as a decimal)?",
        "Probability = ____",
        [f"{p19:.3f}"],
        f"P(at least 1 goal) = 1 - P(miss all 3) = 1 - (0.5)^3 = 1 - 0.125 = {p19:.3f}.",
        "Use the complement: 1 minus the probability of missing all 3 kicks."
    ))
    qs.append(make_ordering(
        "HARD", 0,
        "Order the steps to solve a two-stage probability problem using a tree diagram.",
        [
            "Draw the first-stage branches and label each with its probability summing to 1",
            "From each first-stage node, draw second-stage branches with conditional or independent probabilities",
            "Multiply probabilities along each path relevant to the target event",
            "Add the path probabilities of all favourable outcomes to get the final answer",
        ],
        "Building the tree stage-by-stage, multiplying along branches, and adding across favourable paths guarantees accuracy.",
        "Build first stage, then second stage, multiply along paths, then add paths."
    ))
    return qs


# =============================================================================
# 2. ENGLISH (6 sub-strands x 20 = 120 questions)
# =============================================================================

def build_eng_grammar_01() -> list[dict[str, Any]]:
    """Synthesis, Clauses and Sentence Transformation."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "Which pair of correlative conjunctions correctly completes: '____ the principal ____ the deputy attended the Kisumu science congress'?",
            "Neither ... nor", ["Neither ... or", "Either ... nor", "Both ... nor"],
            "The standard correlative pair is 'neither ... nor' (while 'either' pairs with 'or').",
            "Match 'neither' with its negative partner."
        ),
        make_mcq(
            "EASY", 1,
            "Identify the grammatical error in: 'The matatu arrived early, we boarded immediately.'",
            "Comma splice", ["Sentence fragment", "Dangling modifier", "Double negative"],
            "Joining two independent clauses with only a comma creates a comma splice; use a semicolon, full stop, or conjunction.",
            "Look at the comma separating two complete sentences."
        ),
        make_mcq(
            "EASY", 2,
            "Which modal auxiliary expresses strong obligation in: 'All Grade 9 candidates ____ bring their KNEC assessment numbers'?",
            "must", ["might", "could", "would"],
            "'Must' expresses a strict requirement or obligation, whereas 'might' and 'could' express possibility.",
            "Choose the modal that indicates a mandatory rule."
        ),
        make_mcq(
            "EASY", 1,
            "Which of the following is a sentence fragment?",
            "Because the rains delayed the Nyeri harvest.",
            [
                "The rains delayed the Nyeri harvest.",
                "Although it rained heavily, the match continued.",
                "Farmers harvested maize early this season.",
            ],
            "'Because the rains delayed the Nyeri harvest' is a dependent clause standing alone without a main clause.",
            "Check which option cannot stand alone as a complete thought."
        ),
        make_mcq(
            "EASY", 0,
            "Which sentence uses a participial phrase correctly at the beginning?",
            "Exhausted after the 10 km race in Iten, Kamau drank clean water.",
            [
                "Exhausted after the 10 km race in Iten, the water refreshed Kamau.",
                "Exhausted after the 10 km race in Iten, his shoes were muddy.",
                "Exhausted after the 10 km race in Iten, the stadium cheered loudly.",
            ],
            "The subject immediately following the participial phrase ('Kamau') must be the one who was exhausted.",
            "Make sure the person doing the action in the opening phrase is the subject of the main clause."
        ),
        make_tf(
            "EASY", 1,
            "True or False: In parallel structure, items in a list should share the same grammatical form (e.g., 'reading, writing, and speaking').",
            True,
            "Parallelism requires balanced grammatical forms across coordinated elements for clarity and style.",
            "Compare 'likes swimming, jogging, and cycling' with 'likes swimming, jogging, and to cycle'."
        ),
        make_tf(
            "EASY", 2,
            "True or False: 'Ought to' expresses moral duty or strong advice, similar in meaning to 'should'.",
            True,
            "'Ought to' is a semi-modal auxiliary used to convey advice, expectation, or moral obligation.",
            "Test replacing 'ought to' with 'should' in 'We ought to protect wetlands'."
        ),
        make_fill(
            "EASY", 0,
            "Complete the correlative conjunction pair.",
            "Not only did the choir win at the Mombasa music festival, ____ also earned a national trophy.",
            ["but they", "but it"],
            "'Not only' pairs with 'but also' to join two balanced clauses or ideas.",
            "What words pair with 'Not only'?"
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "Rewrite using negative inversion: 'Kenya has rarely experienced such rapid geothermal expansion.'",
            "Rarely has Kenya experienced such rapid geothermal expansion.",
            [
                "Rarely Kenya has experienced such rapid geothermal expansion.",
                "Rarely did Kenya has experienced such rapid geothermal expansion.",
                "Rarely experienced Kenya such rapid geothermal expansion.",
            ],
            "Fronting a negative adverb ('Rarely') requires inverting the auxiliary verb ('has') before the subject ('Kenya').",
            "Place the auxiliary verb immediately after 'Rarely'."
        ),
        make_mcq(
            "MEDIUM", 1,
            "Which sentence corrects the faulty parallelism in 'Amina enjoys coding, to debate, and playing chess'?",
            "Amina enjoys coding, debating, and playing chess.",
            [
                "Amina enjoys to code, debating, and playing chess.",
                "Amina enjoys coding, debate, and to play chess.",
                "Amina enjoys code, debating, and chess playing.",
            ],
            "Using three gerunds ('coding, debating, and playing') makes all items grammatically parallel.",
            "Keep all three activities in the -ing gerund form."
        ),
        make_mcq(
            "MEDIUM", 2,
            "What nuance does 'should have' convey in: 'The contractor should have inspected the culvert before the April rains'?",
            "Regret or criticism that a necessary past action was not taken",
            [
                "Certainty that the contractor inspected the culvert",
                "Permission to inspect the culvert next month",
                "A polite request for future action",
            ],
            "'Should have + past participle' expresses unfulfilled past obligation or criticism of a missed action.",
            "Notice the action was needed in the past but did not happen."
        ),
        make_scenario(
            "MEDIUM", 0,
            "During a KJSEA English revision workshop in Nakuru, learners must combine two simple sentences into one using 'No sooner ... than': 'The SGR train stopped at Voi. Passengers stepped onto the platform.'",
            "Which transformation is grammatically accurate?",
            "No sooner had the SGR train stopped at Voi than passengers stepped onto the platform.",
            [
                "No sooner the SGR train stopped at Voi when passengers stepped onto the platform.",
                "No sooner had the SGR train stopped at Voi when passengers stepped onto the platform.",
                "No sooner did the SGR train stopped at Voi than passengers stepped onto the platform.",
            ],
            "'No sooner' requires subject-auxiliary inversion ('had the SGR train stopped') and pairs with 'than', never 'when'.",
            "Check both the inverted verb and whether 'than' or 'when' is used."
        ),
        make_scenario(
            "MEDIUM", 1,
            "A student editor for the Kakamega High school magazine finds this sentence in a draft: 'The debate team practised daily, they won the regional shield.'",
            "Which revision best fixes the comma splice without changing the intended cause-and-effect meaning?",
            "The debate team practised daily, so they won the regional shield.",
            [
                "The debate team practised daily, winning; the regional shield.",
                "Practising daily, the regional shield was won by the debate team.",
                "The debate team practised daily, because they won the regional shield.",
            ],
            "Adding the coordinating conjunction 'so' after the comma correctly links cause and effect and removes the comma splice.",
            "A comma plus a FANBOYS conjunction (like 'so') fixes a comma splice."
        ),
        make_tf(
            "MEDIUM", 0,
            "True or False: 'Hardly had the bell rung than the learners stood up' is grammatically correct.",
            False,
            "'Hardly' and 'Scarcely' pair with 'when', not 'than' ('Hardly had the bell rung when...').",
            "Remember: 'No sooner ... than', but 'Hardly ... when'."
        ),
        make_fill(
            "MEDIUM", 2,
            "Complete the modal perfect sentence expressing logical deduction about the past.",
            "The streets in Kisumu are soaked; it ____ have rained heavily overnight.",
            ["must"],
            "'Must have + past participle' expresses a strong logical conclusion based on visible evidence.",
            "Which modal shows near-certainty from evidence?"
        ),
        make_matching(
            "MEDIUM", 1,
            "Match each sentence error to its exact grammatical definition.",
            [
                ("Comma splice", "Two independent clauses joined only by a comma"),
                ("Sentence fragment", "Incomplete clause punctuated as a full sentence"),
                ("Faulty parallelism", "Coordinated items written in mismatched grammatical forms"),
                ("Dangling participle", "Opening participial phrase that fails to modify the main subject"),
            ],
            "Recognising these four syntax errors helps Grade 9 writers edit formal essays accurately.",
            "Focus on the key word in each error name."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 0,
            "A journalist in Nairobi wants to emphasise how little the residents knew about the sudden power cut by using inversion.",
            "Which sentence demonstrates correct negative inversion?",
            "Little did the residents realise that a transformer had tripped in Embakasi.",
            [
                "Little the residents realised that a transformer had tripped in Embakasi.",
                "Little did the residents realised that a transformer had tripped in Embakasi.",
                "Little had the residents realise that a transformer had tripped in Embakasi.",
            ],
            "After 'Little', invert with 'did' + subject + base verb ('did the residents realise').",
            "After 'did', the main verb must return to its base form."
        ),
        make_fill(
            "HARD", 0,
            "Transform using 'Had' inversion to replace 'If': 'If the county had repaired the bridge earlier, traffic would not have stalled.'",
            "____ the county repaired the bridge earlier, traffic would not have stalled.",
            ["Had"],
            "Third-conditional inversion omits 'if' and fronts the auxiliary 'Had' before the subject.",
            "Start with the past-perfect auxiliary verb."
        ),
        make_fill(
            "HARD", 2,
            "Complete the sentence with the correct modal phrase showing that an action was unnecessary in the past.",
            "You ____ have bought extra charcoal; the solar cooker already boiled the beans.",
            ["needn't", "need not"],
            "'Needn't have + past participle' indicates an action was performed even though it turned out to be unnecessary.",
            "Use the negative form of 'need' + 'have'."
        ),
        make_ordering(
            "HARD", 0,
            "Arrange these clause parts to form a grammatically correct inverted sentence.",
            [
                "Not only",
                "did the Grade 9 robotics club",
                "build a solar water pump,",
                "but they also won the national award.",
            ],
            "Fronting 'Not only' requires auxiliary inversion ('did the Grade 9 robotics club') followed by the base verb and 'but ... also'.",
            "Place the negative phrase first, then the inverted auxiliary + subject."
        ),
    ]


def build_eng_grammar_02() -> list[dict[str, Any]]:
    """Direct/Indirect Speech, Question Tags and Phrasal Verbs."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "Choose the correct question tag: 'Amina plays netball for the school team, ____?'",
            "doesn't she", ["isn't she", "does she", "didn't she"],
            "A positive present-simple statement with 'plays' takes the negative auxiliary tag 'doesn't she'.",
            "Positive statement -> negative tag; match the verb tense and subject."
        ),
        make_mcq(
            "EASY", 0,
            "Choose the correct question tag: 'Let us conserve water during the dry season, ____?'",
            "shall we", ["will we", "don't we", "aren't we"],
            "Suggestions beginning with 'Let us' (Let's) always take the question tag 'shall we?'.",
            "Recall the special tag rule for 'Let's ...'."
        ),
        make_mcq(
            "EASY", 1,
            "What does the phrasal verb 'put off' mean in: 'KNEC did not put off the KJSEA practical assessment'?",
            "Postpone", ["Cancel permanently", "Extinguish", "Wear"],
            "'Put off' means to postpone or delay an event to a later time.",
            "Think about rescheduling an exam to a later date."
        ),
        make_mcq(
            "EASY", 2,
            "Convert to indirect speech: Juma said, 'I am revising mathematics.'",
            "Juma said that he was revising mathematics.",
            [
                "Juma said that he is revising mathematics.",
                "Juma said that I was revising mathematics.",
                "Juma said that he had revised mathematics.",
            ],
            "In reported speech with a past reporting verb, 'I' changes to 'he' and present continuous 'am revising' backshifts to past continuous 'was revising'.",
            "Shift both the pronoun and the verb tense one step into the past."
        ),
        make_mcq(
            "EASY", 1,
            "Choose the correct phrasal verb: 'Please ____ your shoes before entering the computer lab.'",
            "take off", ["take up", "take over", "take in"],
            "'Take off' means to remove clothing or footwear.",
            "Which particle means removing something?"
        ),
        make_tf(
            "EASY", 0,
            "True or False: The correct question tag for 'I am early for assembly' is 'aren't I?'.",
            True,
            "In standard English, positive 'I am' takes the irregular negative tag 'aren't I?'.",
            "Remember the special exception for 'I am ...'."
        ),
        make_tf(
            "EASY", 2,
            "True or False: Universal scientific truths such as 'Water boils at 100 degrees Celsius' do not need to backshift in reported speech.",
            True,
            "Timeless facts and scientific laws normally remain in the present simple tense even when introduced by a past reporting verb.",
            "Does water stop boiling at 100 degrees Celsius after someone mentions it?"
        ),
        make_fill(
            "EASY", 0,
            "Supply the correct question tag for a negative statement.",
            "The bus to Eldoret has not departed yet, ____ it?",
            ["has"],
            "A negative statement ('has not departed') takes a positive tag using the same auxiliary ('has').",
            "Negative statement -> positive tag."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "Select the correct question tag: 'Hardly anyone arrived late for the Kisumu symposium, ____?'",
            "did they", ["didn't they", "did he", "didn't anyone"],
            "'Hardly' makes the statement negative in meaning, so it requires a positive tag, and 'anyone' takes the plural pronoun 'they': 'did they?'.",
            "Words like 'hardly', 'seldom', and 'never' count as negative."
        ),
        make_mcq(
            "MEDIUM", 1,
            "In formal writing, which single verb best replaces the informal phrasal verb 'look into' in 'The county committee will look into the borehole breakdown'?",
            "investigate", ["watch", "ignore", "construct"],
            "'Look into' means to examine or investigate an issue thoroughly.",
            "What formal verb means to examine a problem?"
        ),
        make_mcq(
            "MEDIUM", 2,
            "Convert the direct question to reported speech: The teacher asked Wanjiru, 'Where did you buy this atlas?'",
            "The teacher asked Wanjiru where she had bought that atlas.",
            [
                "The teacher asked Wanjiru where did she buy that atlas.",
                "The teacher asked Wanjiru where she bought this atlas.",
                "The teacher asked Wanjiru that where she had bought that atlas.",
            ],
            "Reported wh-questions use statement word order (no 'did'), backshift past simple to past perfect ('had bought'), and change 'this' to 'that'.",
            "Remove 'did', shift the tense to past perfect, and change 'this' to 'that'."
        ),
        make_scenario(
            "MEDIUM", 2,
            "During a school prefects' briefing in Mombasa, the headteacher says: 'Submit the environmental audit tomorrow.'",
            "How should the secretary report this command in the meeting minutes?",
            "The headteacher instructed the prefects to submit the environmental audit the following day.",
            [
                "The headteacher told the prefects that submit the environmental audit tomorrow.",
                "The headteacher asked the prefects did they submit the environmental audit the next day.",
                "The headteacher said the prefects to submit the environmental audit yesterday.",
            ],
            "Imperative commands are reported using a reporting verb + object + to-infinitive ('instructed ... to submit'), and 'tomorrow' shifts to 'the following day'.",
            "Use 'to + verb' for reported commands and shift the time adverb."
        ),
        make_scenario(
            "MEDIUM", 1,
            "A Machakos farmer tells an agricultural officer: 'We have run out of certified maize seeds, so we must come up with a quick plan.'",
            "What do the two phrasal verbs 'run out of' and 'come up with' mean in this context?",
            "Exhausted the supply of; devise or produce",
            [
                "Ran away from; climb onto",
                "Bought extra of; cancel",
                "Planted too many; abandon",
            ],
            "'Run out of' means to have none left, and 'come up with' means to think of or devise a solution.",
            "Use context clues from farming and planning."
        ),
        make_tf(
            "MEDIUM", 0,
            "True or False: An imperative request such as 'Open the laboratory windows, ____?' correctly takes the tag 'will you?'.",
            True,
            "Imperatives use 'will you?' (or 'won't you?' for polite invitations) as their question tag.",
            "Think about how polite commands end with a tag."
        ),
        make_fill(
            "MEDIUM", 1,
            "Complete the sentence with the right particle for the phrasal verb meaning 'tolerate'.",
            "Residents refused to put ____ with illegal dumping near the Nairobi River.",
            ["up"],
            "'Put up with' is a three-word phrasal verb meaning to tolerate or endure something unpleasant.",
            "The three-word phrase is 'put ____ with'."
        ),
        make_matching(
            "MEDIUM", 2,
            "Match each direct-speech time expression to its standard indirect-speech equivalent.",
            [
                ("tomorrow", "the following day"),
                ("yesterday", "the previous day"),
                ("now", "then"),
                ("last week", "the week before"),
            ],
            "When reporting speech at a later time, deictic time expressions shift to reflect the change in perspective.",
            "Compare how 'today', 'yesterday', and 'tomorrow' shift in reported speech."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 2,
            "In a Grade 9 drama rehearsal, Otieno exclaims: 'What a brilliant goal our striker scored today!'",
            "Which sentence accurately converts this exclamation into indirect speech?",
            "Otieno exclaimed that their striker had scored a very brilliant goal that day.",
            [
                "Otieno asked what a brilliant goal their striker scored that day.",
                "Otieno exclaimed that what a brilliant goal our striker had scored today.",
                "Otieno said that their striker scores a brilliant goal that day.",
            ],
            "Exclamations are reported using 'exclaimed that', turning 'What a...' into a statement with 'very', backshifting 'scored' to 'had scored', and shifting 'our'/'today' to 'their'/'that day'.",
            "Change the exclamation into a declarative clause and backshift tense, pronoun, and time."
        ),
        make_fill(
            "HARD", 0,
            "Supply the correct question tag for an indefinite pronoun subject.",
            "Nobody in the science lab touched the sulphuric acid, ____ they?",
            ["did"],
            "'Nobody' is negative in meaning (requiring a positive tag 'did') and takes the plural pronoun 'they' in tags.",
            "Remember 'nobody' is already negative."
        ),
        make_fill(
            "HARD", 1,
            "Complete the formal replacement for the phrasal verb 'call off'.",
            "Because of heavy flooding in Tana River, the organisers decided to call ____ the outdoor athletics meet.",
            ["off"],
            "'Call off' means to cancel a planned event.",
            "Which particle pairs with 'call' to mean 'cancel'?"
        ),
        make_ordering(
            "HARD", 2,
            "Order the steps to convert a direct yes/no question ('Did you finish the project?') into indirect speech.",
            [
                "Choose a suitable reporting verb such as 'asked' or 'enquired'",
                "Introduce the reported clause with 'if' or 'whether'",
                "Change question word order into statement order and adjust pronouns",
                "Backshift the verb tense (past simple to past perfect) and remove the question mark",
            ],
            "Following this exact sequence prevents common errors like leaving 'did' or a question mark in indirect speech.",
            "Start with the reporting verb and 'if/whether', then adjust order and tense."
        ),
    ]


def build_eng_reading_01() -> list[dict[str, Any]]:
    """Comprehension, Summary and Argument Evaluation."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "What is a 'claim' in a persuasive article about banning single-use plastics in Kenya?",
            "The main position or argument the writer wants the reader to accept",
            [
                "A humorous anecdote unrelated to the topic",
                "The bibliography at the end of the article",
                "A dictionary definition of plastic",
            ],
            "A claim is the central assertion or thesis that a persuasive writer supports with reasons and evidence.",
            "Think of what the writer is trying to prove."
        ),
        make_mcq(
            "EASY", 1,
            "When writing a summary of a 400-word passage in not more than 60 words, what should you include?",
            "Only the main points expressed concisely in your own words",
            [
                "Every direct quotation and minor example from the passage",
                "Your personal opinions not mentioned in the passage",
                "Long introductory greetings and decorative adjectives",
            ],
            "A strong summary captures core ideas objectively and concisely while omitting minor illustrations and personal bias.",
            "Focus on essential ideas, not details or personal views."
        ),
        make_mcq(
            "EASY", 2,
            "Which literary device is used when a speaker says 'What lovely weather!' during a destructive Nairobi hailstorm?",
            "Verbal irony", ["Simile", "Alliteration", "Onomatopoeia"],
            "Verbal irony occurs when a speaker says the opposite of what they actually mean.",
            "Notice the contrast between the literal words and the actual hailstorm."
        ),
        make_mcq(
            "EASY", 0,
            "Which type of evidence is MOST reliable in an editorial arguing for solar mini-grids in Turkana?",
            "Verified energy output statistics from the Kenya Energy and Petroleum Regulatory Authority (EPRA)",
            [
                "An anonymous rumour heard on social media",
                "A personal insult aimed at diesel generator owners",
                "A single unverified guess by a passer-by",
            ],
            "Official, verifiable data from an authoritative body provides credible empirical evidence.",
            "Look for verifiable data from a credible source."
        ),
        make_mcq(
            "EASY", 2,
            "In a Kenyan story where a drought-resistant baobab tree stands firm through decades of change, the baobab most likely functions as a:",
            "Symbol of resilience and endurance", ["Hyperbole", "Rhetorical question", "Pun"],
            "Symbolism uses a concrete object (the baobab) to represent an abstract quality such as resilience.",
            "An object standing for a deeper abstract idea is called what?"
        ),
        make_tf(
            "EASY", 1,
            "True or False: Copying whole paragraphs verbatim from the passage is good summary-writing practice.",
            False,
            "Effective summaries paraphrase key ideas concisely in the writer's own words rather than lifting whole paragraphs.",
            "Summaries require paraphrasing and condensing."
        ),
        make_tf(
            "EASY", 0,
            "True or False: Attacking an opponent's personal character instead of addressing their argument is a logical fallacy.",
            True,
            "This is the 'ad hominem' fallacy — it distracts from the actual reasoning by attacking the person.",
            "Does insulting someone prove their facts are wrong?"
        ),
        make_fill(
            "EASY", 2,
            "Complete the definition of satire.",
            "Literary writing that uses humour, irony, or exaggeration to criticise social folly or corruption is called ____.",
            ["satire", "Satire"],
            "Satire exposes human or institutional vices through wit and ridicule in order to inspire reform.",
            "Think of comic strips or plays that mock corruption."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "Identify the logical fallacy in: 'Every student in our class uses a smartphone, so banning phones during exams must be wrong.'",
            "Bandwagon fallacy (appeal to popularity)",
            ["Straw man fallacy", "False dilemma", "Slippery slope"],
            "The bandwagon fallacy assumes something is right or true merely because many people do or believe it.",
            "Notice the argument relies on 'every student does it'."
        ),
        make_mcq(
            "MEDIUM", 0,
            "Identify the fallacy in: 'Either we cut down the entire Mau Forest for farmland or Kenya will starve.'",
            "False dilemma (either/or fallacy)",
            ["Ad hominem", "Circular reasoning", "Appeal to authority"],
            "A false dilemma unfairly narrows complex choices down to only two extreme options, ignoring sustainable alternatives.",
            "Look at the 'Either ... or ...' structure that ignores middle ground."
        ),
        make_mcq(
            "MEDIUM", 1,
            "Read: 'Because heavy siltation from deforested hillsides clogs reservoirs, hydroelectric output drops during dry spells, forcing power utilities to rely on costly thermal generators.' Which is the BEST 12-word summary?",
            "Deforestation causes reservoir siltation, reducing hydroelectricity and increasing reliance on thermal power.",
            [
                "Trees are nice and rivers have mud so electricity is expensive.",
                "Because heavy siltation from deforested hillsides clogs reservoirs, hydroelectric output drops during dry spells.",
                "Thermal generators are better than hydroelectric dams in Kenya.",
            ],
            "The correct option captures the full cause-and-effect chain accurately within the 12-word limit without lifting verbatim.",
            "Check both accuracy of the cause-effect chain and conciseness."
        ),
        make_scenario(
            "MEDIUM", 0,
            "In a school debate on school uniforms in Kisii, Speaker A argues that uniforms reduce peer pressure. Speaker B replies: 'Speaker A wants to turn students into mindless robots who can never express themselves!'",
            "Which logical fallacy has Speaker B committed?",
            "Straw man fallacy", ["Hasty generalisation", "Red herring", "Post hoc fallacy"],
            "Speaker B distorts Speaker A's reasonable claim into an extreme, easy-to-attack caricature (a straw man).",
            "Notice how Speaker B exaggerates and misrepresents Speaker A's actual position."
        ),
        make_scenario(
            "MEDIUM", 2,
            "In a satirical newspaper column about Nairobi traffic, the author writes: 'Our city's roundabouts are truly wonderful community centres where commuters bond for three hours every evening.'",
            "What is the author's primary purpose in using irony here?",
            "To criticise severe traffic congestion humorously",
            [
                "To praise city planners for building spacious roundabouts",
                "To advertise evening social clubs in Nairobi",
                "To prove that roundabouts are faster than flyovers",
            ],
            "Calling frustrating three-hour traffic jams 'wonderful community centres' uses sharp irony to critique congestion.",
            "Contrast the cheerful words with the frustrating reality of a 3-hour jam."
        ),
        make_tf(
            "MEDIUM", 1,
            "True or False: In a KJSEA summary task with a strict 50-word limit, exceeding the limit by 15 words can cost marks.",
            True,
            "Examiners penalise summaries that exceed the stated word limit because conciseness is a core skill being assessed.",
            "Word limits in summary writing are strictly enforced."
        ),
        make_fill(
            "MEDIUM", 0,
            "Name the fallacy of jumping to a broad conclusion from too few cases.",
            "Concluding that all Kenyan coastal towns have poor roads after seeing one pothole in Lamu is a ____ generalisation.",
            ["hasty", "Hasty"],
            "A hasty generalisation draws a sweeping conclusion from an insufficient or unrepresentative sample.",
            "The adjective means 'rushed' or 'too quick'."
        ),
        make_matching(
            "MEDIUM", 0,
            "Match each logical fallacy to its brief example.",
            [
                ("Ad hominem", "Rejecting a budget proposal because its author wears old shoes"),
                ("Slippery slope", "Claiming one late assignment will inevitably lead to prison"),
                ("False dilemma", "Insisting you either support this road or hate development"),
                ("Hasty generalisation", "Judging an entire school after meeting one rude learner"),
            ],
            "Identifying logical fallacies strengthens critical reading of speeches, editorials, and advertisements.",
            "Match each fallacy name to the flawed reasoning pattern."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 0,
            "An online advert claims: 'Two days after I drank Herbal Boost Tea, my county football team won 3-0. Therefore, Herbal Boost Tea guarantees sports victories!'",
            "Which logical fallacy best describes this faulty cause-and-effect claim?",
            "Post hoc ergo propter hoc (false cause)",
            ["Appeal to authority", "Straw man", "Equivocation"],
            "Assuming that because event B followed event A in time, A must have caused B is the post hoc (false cause) fallacy.",
            "Sequence in time does not prove causation."
        ),
        make_fill(
            "HARD", 2,
            "Complete the term for irony where the outcome is the opposite of what was expected.",
            "When a fire safety inspector's own office burns down due to an overloaded socket, it is an example of ____ irony.",
            ["situational", "Situational"],
            "Situational irony arises when an actual outcome sharply contradicts what one would logically expect.",
            "The three main types of irony are verbal, dramatic, and ____."
        ),
        make_fill(
            "HARD", 1,
            "Complete the summary-writing principle about tone.",
            "A good summary should maintain an ____ tone, avoiding emotional language or personal opinions not found in the original text.",
            ["objective", "neutral"],
            "Objectivity ensures the summary faithfully reflects the source author's ideas rather than the summariser's views.",
            "The opposite of 'subjective' or 'biased'."
        ),
        make_ordering(
            "HARD", 1,
            "Order the steps for writing a high-scoring KJSEA summary within a strict word limit.",
            [
                "Read the passage carefully and underline only points relevant to the prompt",
                "Draft the extracted points in your own words in continuous prose",
                "Count the words and trim repetitions, examples, and unnecessary modifiers",
                "Proofread for grammar, coherence, and exact adherence to the word limit",
            ],
            "Selecting relevant points first, drafting in own words, trimming to the word count, and proofreading yields crisp summaries.",
            "Extract points before drafting, and count words before final proofreading."
        ),
    ]


def build_eng_reading_02() -> list[dict[str, Any]]:
    """Novels, Plays and Oral Literature Analysis."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "In a novel, what is a 'character arc'?",
            "The internal growth or transformation a character undergoes across the story",
            [
                "The physical height and clothing of a character",
                "The number of chapters in which a character appears",
                "The curved stage on which a play is performed",
            ],
            "A character arc traces how experiences and conflicts change a character from the beginning to the end of a narrative.",
            "Think about how a protagonist matures or changes over time."
        ),
        make_mcq(
            "EASY", 1,
            "In a play, what is a 'monologue'?",
            "A long uninterrupted speech delivered by one character to other characters or the audience",
            [
                "A rapid conversation between two characters",
                "Written instructions describing lighting and props",
                "A song sung by the entire cast together",
            ],
            "A monologue is an extended speech by a single character ('mono' = one).",
            "The prefix 'mono-' means one."
        ),
        make_mcq(
            "EASY", 1,
            "What is 'dramatic irony' in theatre?",
            "When the audience knows a crucial fact that a character on stage does not know",
            [
                "When a character tells a funny joke to lighten the mood",
                "When the stage lights suddenly go dark at the end of an act",
                "When two characters agree completely on a plan",
            ],
            "Dramatic irony builds tension because the audience anticipates the consequences of a character's ignorance.",
            "Compare what the audience knows versus what the character knows."
        ),
        make_mcq(
            "EASY", 2,
            "Which Kenyan oral literature genre uses brief, witty comparisons or questions to sharpen children's observation skills?",
            "Riddles (vitendawili)", ["Dirges", "Lullabies", "Epics"],
            "Riddles challenge listeners to spot clever analogies in nature and daily life, sharpening wit and observation.",
            "In Kiswahili they are called vitendawili."
        ),
        make_mcq(
            "EASY", 0,
            "Which term describes the central struggle between opposing forces that drives the plot of a novel or play?",
            "Conflict", ["Setting", "Epilogue", "Glossary"],
            "Conflict (internal or external) creates tension and propels the plot toward its climax and resolution.",
            "Without a struggle or problem, a story has no plot tension."
        ),
        make_tf(
            "EASY", 1,
            "True or False: Stage directions in a play script are meant to be read aloud by the actors as part of their dialogue.",
            False,
            "Stage directions guide actors' movements, tone, costumes, and lighting; they are performed, not spoken aloud.",
            "Look at italicised instructions like '[Enters carrying a lantern]'."
        ),
        make_tf(
            "EASY", 2,
            "True or False: Oral narratives in Kenya traditionally serve both entertainment and moral education purposes.",
            True,
            "Trickster tales, ogre stories, and legends entertain audiences while teaching values like honesty, caution, and community unity.",
            "Think about the moral lesson at the end of a traditional folk tale."
        ),
        make_fill(
            "EASY", 1,
            "Complete the drama term for a character speaking inner thoughts aloud while alone on stage.",
            "A speech in which a character alone on stage reveals private thoughts directly to the audience is a ____.",
            ["soliloquy", "Soliloquy"],
            "Unlike a general monologue addressed to others, a soliloquy is spoken by a lone character sharing inner thoughts.",
            "Starts with 'soli-' meaning alone."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "In an African novel where a proud village chief refuses to listen to engineers warning about a cracking dam, his downfall is most directly driven by:",
            "Internal character flaw (hubris) leading to external tragedy",
            [
                "Purely random weather unrelated to his choices",
                "Comic relief",
                "Lack of a setting",
            ],
            "When pride blinds a leader to warnings, his internal flaw triggers the external catastrophe — a classic tragic arc.",
            "Link the chief's pride to the resulting disaster."
        ),
        make_mcq(
            "MEDIUM", 0,
            "Which stylistic device is used when an author interrupts the present action to narrate a character's childhood memory in Eldoret?",
            "Flashback", ["Foreshadowing", "Allusion", "Oxymoron"],
            "A flashback shifts the narrative backward in time to provide backstory that explains present motives.",
            "Contrast looking backward (flashback) with hinting at the future (foreshadowing)."
        ),
        make_mcq(
            "MEDIUM", 2,
            "How do modern Kenyan artists and educators keep oral literature relevant today?",
            "By adapting proverbs, spoken-word poetry, and folk songs into radio dramas, podcasts, and youth festivals",
            [
                "By banning traditional stories from digital platforms",
                "By replacing all songs with silent reading",
                "By restricting proverbs to museums only",
            ],
            "Digital media, spoken word, and the Kenya National Drama and Film Festival actively renew oral genres for modern audiences.",
            "Think about how oral traditions thrive on modern platforms."
        ),
        make_scenario(
            "MEDIUM", 1,
            "In Act II of a school play set in Lamu, the audience sees a dishonest broker secretly swap a genuine land title deed for a forged one. In the next scene, the trusting buyer smiles and thanks the broker for his 'unmatched honesty'.",
            "Which dramatic technique creates tension in this scene?",
            "Dramatic irony", ["Soliloquy", "Aside", "Slapstick comedy"],
            "The audience knows the deed is forged while the buyer praises the broker's honesty — textbook dramatic irony.",
            "Who knows the truth here: the audience or the buyer?"
        ),
        make_scenario(
            "MEDIUM", 2,
            "During a civic education campaign in Turkana, community health workers compose call-and-response songs in the local idiom to teach clean-water practices.",
            "Which function of oral literature is being demonstrated?",
            "Social mobilisation and public education",
            [
                "Purely private diary keeping",
                "Preserving written legal statutes",
                "Eliminating audience participation",
            ],
            "Call-and-response oral songs engage communities memorably for health education and social mobilisation.",
            "Notice how the song is used to teach and rally the community."
        ),
        make_tf(
            "MEDIUM", 0,
            "True or False: A flat character undergoes deep psychological change throughout a novel, while a round character remains one-dimensional.",
            False,
            "It is the reverse: a round (dynamic) character is complex and develops, whereas a flat (static) character shows only one or two traits.",
            "Compare the meanings of 'flat' and 'round' in characterisation."
        ),
        make_fill(
            "MEDIUM", 0,
            "Complete the narrative technique that hints at future events.",
            "When a playwright drops early clues about a tragedy that will occur in the final act, the technique is called ____.",
            ["foreshadowing", "Foreshadowing"],
            "Foreshadowing plants subtle hints early in a text to build suspense and prepare readers for later twists.",
            "Think of casting a 'shadow' 'before' an event happens."
        ),
        make_matching(
            "MEDIUM", 2,
            "Match each oral literature genre to its primary traditional purpose.",
            [
                ("Dirge", "Mourning and honouring the dead at funerals"),
                ("Lullaby", "Soothing a baby to sleep while expressing caregiver feelings"),
                ("Trickster narrative", "Showing how wit overcomes brute strength"),
                ("Proverb", "Condensing community wisdom into a memorable saying"),
            ],
            "Each oral genre serves a distinct social, emotional, or didactic role in Kenyan communities.",
            "Match the occasion or message to the genre."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 1,
            "In a Kenyan courtroom play, a witness answers every question politely, yet the stage directions note '[Wipes sweat repeatedly; avoids the magistrate's gaze]'.",
            "How do the stage directions enrich the dialogue?",
            "They create subtext showing nervousness and possible deception beneath polite words",
            [
                "They prove the courtroom has broken air conditioning only",
                "They replace the need for any dialogue in the play",
                "They confirm the witness is completely relaxed and truthful",
            ],
            "Contrasting calm dialogue with anxious physical actions reveals hidden subtext and deepens dramatic tension.",
            "Look at what the body language reveals that the words hide."
        ),
        make_fill(
            "HARD", 0,
            "Identify the term for a character whose contrasting traits highlight the qualities of the protagonist.",
            "A secondary character whose recklessness highlights the protagonist's careful wisdom is known as a literary ____.",
            ["foil", "Foil"],
            "A foil contrasts sharply with the main character to make the protagonist's traits stand out more clearly.",
            "A four-letter word also used for thin metallic sheets."
        ),
        make_fill(
            "HARD", 2,
            "Complete the oral-performance term for the audience's active role.",
            "Unlike silent reading of a novel, live oral storytelling depends on audience ____ through clapping, chorus replies, and ululation.",
            ["participation", "interaction", "engagement"],
            "Active audience participation makes oral literature a dynamic, communal performance.",
            "Think of how listeners join in during a live performance."
        ),
        make_ordering(
            "HARD", 0,
            "Arrange the five classic stages of Freytag's dramatic plot structure in chronological order.",
            [
                "Exposition (introducing setting, characters, and initial situation)",
                "Rising action (conflicts escalate and complications build)",
                "Climax (the highest point of tension and turning point)",
                "Resolution / Denouement (conflicts settle and a new normal emerges)",
            ],
            "A well-crafted plot moves from exposition through rising tension to the climax and finally to resolution.",
            "Start with introducing characters and end with settling the conflict."
        ),
    ]


def build_eng_writing_01() -> list[dict[str, Any]]:
    """Application Letters, CVs and Formal Reports."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "In a formal application letter written in Kenya, how many addresses appear at the top?",
            "Two (the sender's address and the recipient's address)",
            ["One (only the sender's address)", "Three (sender, recipient, and referee)", "None"],
            "A formal business or application letter always includes both the writer's address and the recipient's official address.",
            "Compare a friendly letter (one address) with a formal letter."
        ),
        make_mcq(
            "EASY", 0,
            "If you open a formal application letter with 'Dear Sir/Madam,', which complimentary close is standard?",
            "Yours faithfully,", ["Yours sincerely,", "Best wishes,", "Warm regards,"],
            "When the recipient's name is unknown ('Dear Sir/Madam'), use 'Yours faithfully'; use 'Yours sincerely' when you name the recipient.",
            "Pair 'Sir/Madam' with 'faithfully', and a personal name with 'sincerely'."
        ),
        make_mcq(
            "EASY", 0,
            "What does the abbreviation 'CV' stand for?",
            "Curriculum Vitae", ["Certificate Verification", "Career Vision", "Central Vacancy"],
            "Curriculum Vitae is Latin for 'course of life', summarising education, skills, experience, and referees.",
            "It is a two-word Latin phrase."
        ),
        make_mcq(
            "EASY", 1,
            "Which sentence uses the most appropriate formal register for an investigative school report?",
            "The committee inspected twelve classrooms and documented broken windowpanes in four rooms.",
            [
                "We checked out a bunch of classes and saw tons of busted windows.",
                "Honestly, the classrooms were super messy and kinda unsafe.",
                "OMG, four classrooms had totally shattered glass everywhere!",
            ],
            "Formal reports use precise, objective, third-person language free of slang, contractions, or emotional exaggerations.",
            "Eliminate slang and overly casual expressions."
        ),
        make_mcq(
            "EASY", 2,
            "Why should a formal investigative report include numbered headings and subheadings?",
            "To organise findings logically so busy readers can locate sections quickly",
            [
                "To make the document longer without adding information",
                "To replace the need for recommendations",
                "To hide unfavourable findings",
            ],
            "Clear headings structure complex data into scannable sections (Introduction, Methodology, Findings, Recommendations).",
            "Think about how a principal reads a 5-page report."
        ),
        make_tf(
            "EASY", 0,
            "True or False: A referee listed on a CV should be informed in advance before you share their contact details.",
            True,
            "Professional etiquette requires asking permission so referees expect calls and can speak accurately about your character and work.",
            "Would it be polite to give out a teacher's phone number without asking?"
        ),
        make_tf(
            "EASY", 1,
            "True or False: Contractions such as 'don't', 'can't', and 'won't' are encouraged in formal application letters.",
            False,
            "Formal letters and reports should use full forms ('do not', 'cannot', 'will not') to maintain professional register.",
            "Consider formal vs informal tone."
        ),
        make_fill(
            "EASY", 0,
            "Complete the CV section name.",
            "People who can vouch for an applicant's character and academic or work record at the end of a CV are called ____.",
            ["referees", "references", "Referees"],
            "Referees (or references) are credible individuals such as teachers or supervisors who verify an applicant's suitability.",
            "Starts with 'ref-'."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "In what order should educational qualifications be listed on a modern CV?",
            "Reverse chronological order (most recent qualification first)",
            [
                "Alphabetical order by school name",
                "Random order of favourite subjects",
                "Oldest nursery school first",
            ],
            "Listing the most recent education first lets employers immediately see your highest and latest attainment.",
            "Employers want to see your latest level of education first."
        ),
        make_mcq(
            "MEDIUM", 0,
            "Which section of a formal investigative report explains HOW information was gathered (e.g., interviews, surveys, site visits)?",
            "Methodology (Procedure)", ["Recommendations", "Title page", "Bibliography"],
            "The Methodology section details the tools and steps used to collect reliable data.",
            "Think of the word 'method'."
        ),
        make_mcq(
            "MEDIUM", 2,
            "Why is citing sources important in a formal research report on Lake Naivasha water levels?",
            "It gives credit to original authors, avoids plagiarism, and allows readers to verify the data",
            [
                "It allows the writer to copy entire books without rewriting",
                "It replaces the need to write a conclusion",
                "It guarantees the report needs no proofreading",
            ],
            "Proper citation upholds academic integrity and strengthens the credibility of evidence.",
            "Consider academic honesty and verifiability."
        ),
        make_scenario(
            "MEDIUM", 0,
            "Wanjiku, a Grade 9 graduate in Nyeri, is applying to a local community library for a holiday volunteer position. She addresses her letter to 'The Chief Librarian, Nyeri County Library'.",
            "Which subject line (RE:) is most concise and professional?",
            "RE: APPLICATION FOR HOLIDAY LIBRARY VOLUNTEER POSITION",
            [
                "RE: HI, I REALLY LOVE BOOKS AND WANT A JOB PLEASE",
                "RE: ABOUT ME AND MY SCHOOL GRADES",
                "RE: LETTER TO THE LIBRARIAN",
            ],
            "An effective formal subject line states the exact purpose and role clearly in concise capitalised or underlined text.",
            "Keep it brief, specific, and formal."
        ),
        make_scenario(
            "MEDIUM", 1,
            "A school health club investigates food hygiene at the canteen. Their report concludes: 'The canteen must immediately install covered waste bins and handwashing stations.'",
            "Under which section of the formal report does this statement belong?",
            "Recommendations", ["Terms of Reference", "Background", "Data Collection"],
            "Actionable proposals for solving problems identified in the findings belong under Recommendations.",
            "Notice it proposes future corrective action."
        ),
        make_tf(
            "MEDIUM", 0,
            "True or False: A formal application letter should include the writer's signature above their printed full name at the end.",
            True,
            "Signing above the printed name authenticates a formal letter.",
            "Recall the closing block of a formal letter."
        ),
        make_fill(
            "MEDIUM", 2,
            "Complete the academic-integrity term.",
            "Presenting another writer's words or data as your own without acknowledgement is called ____.",
            ["plagiarism", "Plagiarism"],
            "Plagiarism is a serious ethical violation in academic and professional writing; always paraphrase and cite sources.",
            "Starts with 'plag-'."
        ),
        make_matching(
            "MEDIUM", 0,
            "Match each section of a formal investigative report to its purpose.",
            [
                ("Terms of Reference", "States who commissioned the report and its exact purpose"),
                ("Methodology", "Explains how data and evidence were collected"),
                ("Findings", "Presents the factual results discovered during investigation"),
                ("Recommendations", "Suggests practical actions based on the findings"),
            ],
            "Every standard formal report follows this logical flow from mandate to evidence to action.",
            "Follow the sequence: purpose -> method -> results -> action."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 1,
            "A Grade 9 student drafts a report on school bus delays in Nairobi: 'I think the drivers are lazy and always waste time chatting.'",
            "Which revision best converts this biased remark into objective formal report style?",
            "Observation logs from 10 school days indicated that morning departures averaged 14 minutes behind schedule due to delayed boarding checks.",
            [
                "Everyone agrees the drivers are totally careless every single morning.",
                "In my honest opinion, the drivers should stop being lazy immediately.",
                "The bus is always late and it is very annoying for students.",
            ],
            "Objective reporting replaces personal accusations with verifiable observations and neutral, evidence-based phrasing.",
            "Replace opinions and insults with measurable facts."
        ),
        make_fill(
            "HARD", 0,
            "Complete the formal letter closing rule.",
            "When a formal letter opens with a named recipient such as 'Dear Dr. Ochieng,', it should close with 'Yours ____,'.",
            ["sincerely", "Sincerely"],
            "'Dear [Name]' always pairs with 'Yours sincerely', whereas 'Dear Sir/Madam' pairs with 'Yours faithfully'.",
            "Named recipient -> 'Yours ____'."
        ),
        make_fill(
            "HARD", 2,
            "Complete the standard citation format concept.",
            "A full alphabetical list of all books, articles, and websites cited at the end of a formal report is called a ____ or Reference List.",
            ["bibliography", "Bibliography"],
            "A bibliography records complete publication details of sources consulted so readers can verify them.",
            "Starts with 'biblio-' (from Greek for 'book')."
        ),
        make_ordering(
            "HARD", 0,
            "Arrange the main structural sections of a formal investigative report in standard logical order.",
            [
                "Title and Terms of Reference",
                "Methodology (Data Collection Procedures)",
                "Findings (Objective Results)",
                "Conclusion and Recommendations",
            ],
            "A formal report moves logically from scope/purpose to methods, then evidence-based findings, and finally conclusions and recommendations.",
            "You must gather data before reporting findings, and report findings before making recommendations."
        ),
    ]


def build_eng_writing_02() -> list[dict[str, Any]]:
    """Argumentative Essays and Speech Writing."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "What is the primary function of a thesis statement in an argumentative essay?",
            "To state the writer's clear central position and preview the line of argument",
            [
                "To list every dictionary definition used in the essay",
                "To greet the audience at the start of a speech",
                "To summarise unrelated personal hobbies",
            ],
            "A strong thesis statement anchors the entire essay by stating a debatable claim clearly in the introduction.",
            "Look for the sentence that expresses the essay's main stand."
        ),
        make_mcq(
            "EASY", 0,
            "In an argumentative essay, what is a 'counterargument'?",
            "An opposing viewpoint that the writer acknowledges before refuting it",
            [
                "A repeated copy of the introduction",
                "A spelling error corrected during proofreading",
                "A decorative proverb at the end of the essay",
            ],
            "Addressing a counterargument shows fairness and strengthens persuasion when followed by a well-reasoned rebuttal.",
            "'Counter-' means opposing or against."
        ),
        make_mcq(
            "EASY", 1,
            "Which rhetorical device is used in: 'Can we truly call ourselves stewards of Kenya if we pollute our own rivers?'",
            "Rhetorical question", ["Metaphor", "Onomatopoeia", "Alliteration"],
            "A rhetorical question is asked for persuasive effect rather than to receive a spoken answer.",
            "The speaker does not expect the audience to shout back an answer."
        ),
        make_mcq(
            "EASY", 1,
            "Identify the rhetorical device in: 'We must plant trees, protect water towers, and preserve our wildlife.'",
            "Rule of three (tricolon) with parallelism",
            ["Oxymoron", "Flashback", "Pun"],
            "Grouping three parallel verb phrases ('plant...', 'protect...', 'preserve...') creates rhythm and memorability.",
            "Count how many parallel actions are listed."
        ),
        make_mcq(
            "EASY", 2,
            "Which transitional phrase best introduces a contrasting point in an argumentative paragraph?",
            "However,", ["Furthermore,", "Similarly,", "In addition,"],
            "'However' signals contrast, while 'Furthermore', 'Similarly', and 'In addition' signal addition or similarity.",
            "Choose the linker that shows an opposing idea."
        ),
        make_tf(
            "EASY", 0,
            "True or False: A good rebuttal directly explains why the counterargument is weak, incomplete, or outweighed by stronger evidence.",
            True,
            "Refuting an opposing view with logic and evidence makes an argumentative essay far more convincing.",
            "Think about how a debater responds to the opposing team."
        ),
        make_tf(
            "EASY", 1,
            "True or False: In a formal speech delivered at a Kenyan school prize-giving day, the speaker should acknowledge guests in order of protocol (highest rank first).",
            True,
            "Proper speech protocol greets the chief guest, principal, teachers, parents, and fellow learners in respectful order.",
            "Think of how speeches open at Kenyan school assemblies."
        ),
        make_fill(
            "EASY", 2,
            "Complete the writing-process term for checking grammar, spelling, and punctuation.",
            "Carefully reading a final draft to fix spelling, punctuation, and word-choice errors is called ____.",
            ["proofreading", "Proofreading", "editing"],
            "Proofreading is the final quality check that ensures accuracy, coherence, and polish.",
            "Starts with 'proof-'."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "Which thesis statement is STRONGEST for an argumentative essay on digital learning in Kenyan junior schools?",
            "Integrating offline-capable tablets in junior schools boosts STEM mastery, provided teachers receive structured training.",
            [
                "Tablets exist in many schools in Kenya today.",
                "This essay will talk about computers and schools.",
                "Some people like tablets while other people do not like them.",
            ],
            "A strong thesis makes a specific, debatable claim rather than stating a bare fact or vague announcement.",
            "Choose the statement that takes a clear, arguable stand."
        ),
        make_mcq(
            "MEDIUM", 1,
            "Which sentence demonstrates effective parallelism in a speech about youth leadership?",
            "True leadership demands listening with empathy, deciding with integrity, and serving with humility.",
            [
                "True leadership demands listening with empathy, to make honest decisions, and being humble in service.",
                "True leadership demands empathy, deciding honestly, and you should serve humbly.",
                "True leadership is when you listen, integrity, and humble service.",
            ],
            "All three phrases follow the identical pattern '[verb-ing] with [abstract noun]', giving rhetorical power.",
            "Look for the sentence where all three phrases match in grammatical structure."
        ),
        make_mcq(
            "MEDIUM", 2,
            "Which word choice is MOST precise in an argumentative essay about urban flooding: 'Blocked drains ____ severe flooding in low-lying estates'?",
            "exacerbate", ["do", "make", "get"],
            "'Exacerbate' precisely means to worsen an already serious problem, elevating formal diction.",
            "Replace vague verbs like 'do' or 'make' with a precise academic verb."
        ),
        make_scenario(
            "MEDIUM", 0,
            "In an essay arguing for mandatory school tree-planting days, Brian writes: 'Critics argue that tree planting takes time away from classroom revision.'",
            "Which sentence provides the strongest REBUTTAL to this counterargument?",
            "Yet dedicating just two hours per term integrates practical environmental science without reducing exam preparation time.",
            [
                "Critics are wrong because trees are green and nice to look at.",
                "Therefore, schools should cancel all classroom revision permanently.",
                "Many people in Kenya like planting fruit trees at home.",
            ],
            "An effective rebuttal directly answers the time concern with practical, proportionate reasoning.",
            "Look for the response that directly addresses the 'time away from revision' objection."
        ),
        make_scenario(
            "MEDIUM", 1,
            "Amina is preparing a speech as outgoing Head Girl in Kisumu. She opens with: 'Honoured Chief Guest, Principal, teachers, parents, and fellow students: three years ago, we walked through this gate hesitant and unsure. Today, we leave ready to build our nation.'",
            "Why is this opening effective for a formal speech?",
            "It observes protocol and immediately engages the audience with a shared emotional contrast",
            [
                "It lists the entire school budget in the first paragraph",
                "It skips greeting the guests to save time",
                "It uses complex technical jargon that confuses parents",
            ],
            "Combining respectful protocol with a relatable 'then vs now' contrast captures audience attention immediately.",
            "Notice both the greeting order and the 'three years ago ... today' contrast."
        ),
        make_tf(
            "MEDIUM", 2,
            "True or False: Coherence in a paragraph means that sentences flow logically from one idea to the next using clear transitions and pronoun links.",
            True,
            "Coherence connects sentences smoothly so the reader follows the writer's reasoning effortlessly.",
            "Think of 'cohere' meaning 'stick together logically'."
        ),
        make_fill(
            "MEDIUM", 1,
            "Name the rhetorical device that repeats a word or phrase at the start of successive clauses.",
            "Repeating 'We will rise... We will innovate... We will lead...' at the start of consecutive sentences is a form of ____ (or repetition).",
            ["anaphora", "Anaphora", "repetition"],
            "Anaphora repeats an opening phrase across successive clauses to build emotional momentum in speeches.",
            "It is a classic speech device made famous by 'I have a dream...'."
        ),
        make_matching(
            "MEDIUM", 0,
            "Match each part of an argumentative essay to its core job.",
            [
                ("Thesis statement", "Presents the writer's central arguable claim"),
                ("Topic sentence", "Introduces the main idea of a single body paragraph"),
                ("Counterargument", "Acknowledges an opposing perspective fairly"),
                ("Rebuttal", "Refutes the opposing perspective using logic and evidence"),
            ],
            "Each structural element plays a clear role in building a persuasive, balanced essay.",
            "Distinguish the whole essay's claim from a single paragraph's focus."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 2,
            "While proofreading her essay on Kenyan agriculture, Faith reads: 'Smallholder farmers face unpredictable rainfall. Moreover, irrigation equipment is expensive. Consequently, many cooperatives pool savings in SACCOs to buy drip kits.'",
            "How do the transitional words 'Moreover' and 'Consequently' strengthen this paragraph?",
            "'Moreover' adds a reinforcing challenge, while 'Consequently' links those challenges to their practical result",
            [
                "Both words introduce opposing counterarguments",
                "They make the sentences shorter by removing verbs",
                "They signal a chronological flashback to the past",
            ],
            "Accurate logical connectors clarify exact relationships (addition vs cause-and-effect), boosting paragraph coherence.",
            "Check the exact logical relationship each linker expresses."
        ),
        make_fill(
            "HARD", 1,
            "Complete the persuasive appeal based on credibility and character.",
            "In rhetoric, appealing to the speaker's credibility, ethics, and trustworthiness is called ____ (from Greek).",
            ["ethos", "Ethos"],
            "Aristotle's three appeals are ethos (credibility), logos (logic/evidence), and pathos (emotion).",
            "The three appeals are logos, pathos, and ____."
        ),
        make_fill(
            "HARD", 0,
            "Complete the persuasive appeal based on facts and logical reasoning.",
            "Supporting an essay claim with verified statistics and structured deduction is an appeal to ____.",
            ["logos", "Logos"],
            "Logos persuades audiences through sound logic, facts, and verifiable data.",
            "Related to the English word 'logic'."
        ),
        make_ordering(
            "HARD", 0,
            "Order the structural elements of a complete, balanced argumentative essay.",
            [
                "Introduction with hook, context, and clear thesis statement",
                "Body paragraphs presenting evidence-backed arguments supporting the thesis",
                "Counterargument paragraph acknowledging an opposing view and delivering a rebuttal",
                "Conclusion restating the thesis in fresh words and leaving a call to action",
            ],
            "This classic four-part architecture ensures clarity, depth, fairness, and a memorable ending.",
            "Start with thesis, build your case, address the other side, then conclude."
        ),
    ]


# =============================================================================
# 3. KISWAHILI (6 sub-strands x 20 = 120 questions — 100% accurate Kiswahili)
# =============================================================================

def build_kis_sarufi_01() -> list[dict[str, Any]]:
    """Uchanganuzi wa Sentensi na Vishazi."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "Kishazi kinachoweza kusimama pekee yake na kutoa maana kamili huitwa:",
            "Kishazi huru", ["Kishazi tegemezi", "Kishazi rejeshi", "Kishazi cha masharti"],
            "Kishazi huru kina uwezo wa kusimama peke yake kama sentensi kamili bila kutegemea kishazi kingine.",
            "Fikiria neno linalomaanisha 'bila utegemezi'."
        ),
        make_mcq(
            "EASY", 1,
            "Katika sentensi 'Mwalimu wetu anafundisha Kiswahili darasani', kiima ni kipi?",
            "Mwalimu wetu", ["anafundisha", "Kiswahili", "darasani"],
            "Kiima ni sehemu ya sentensi inayoonyesha mtenda au kinachozungumziwa, yaani 'Mwalimu wetu'.",
            "Jiulize: ni nani anayetenda kitendo katika sentensi hii?"
        ),
        make_mcq(
            "EASY", 1,
            "Katika sentensi 'Wanafunzi walisoma vitabu haraka', neno 'haraka' linafanya kazi gani kisarufi?",
            "Chagizo (kielezi)", ["Kiima", "Yambwa tendwa", "Kitenzi kikuu"],
            "Chagizo ni sehemu ya kiarifa inayoonyesha namna, mahali au wakati wa kutendeka kwa kitendo, hapa 'haraka'.",
            "Neno 'haraka' linaeleza namna kitendo kilivyofanyika."
        ),
        make_mcq(
            "EASY", 2,
            "Katika kitenzi 'aliwapikia', kiambishi cha wakati uliopita ni kipi?",
            "-li-", ["a-", "-wa-", "-i-"],
            "Katika 'a-li-wa-pik-i-a', 'a-' ni nafsi, '-li-' ni wakati uliopita, na '-wa-' ni yambwa.",
            "Tafuta kiambishi kinachoonyesha tendo lilifanyika zamani."
        ),
        make_mcq(
            "EASY", 1,
            "Katika sentensi 'Mama alimnunulia mtoto sare ya shule', 'sare ya shule' ni yambwa gani?",
            "Yambwa tendwa", ["Yambwa tendewa", "Kiima", "Chagizo"],
            "Sare ya shule ndiyo iliyopokea tendo la kununuliwa moja kwa moja (yambwa tendwa), ilhali 'mtoto' ni yambwa tendewa.",
            "Tofautisha kilichonunuliwa (tendwa) na aliyenunuliwa (tendewa)."
        ),
        make_tf(
            "EASY", 0,
            "Kweli au Si Kweli: Kishazi tegemezi hakiwezi kutoa maana kamili kikiwa peke yake.",
            True,
            "Kishazi tegemezi (kama 'Ingawa mvua ilinyesha') huhitaji kishazi huru ili kukamilisha maana.",
            "Jaribu kusoma 'Alipofika Mombasa' pekee — je, maana imekamilika?"
        ),
        make_tf(
            "EASY", 2,
            "Kweli au Si Kweli: Kiambishi tamati hutokea mwishoni mwa mzizi wa kitenzi.",
            True,
            "Viambishi tamati huambikwa baada ya mzizi wa kitenzi, kama '-a' au '-e', ilhali viambishi awali hutangulia mzizi.",
            "Neno 'tamati' linamaanisha mwisho."
        ),
        make_fill(
            "EASY", 1,
            "Kamilisha maelezo ya sehemu kuu mbili za sentensi ya Kiswahili.",
            "Sentensi sahili hugawanywa katika sehemu kuu mbili: kiima na ____.",
            ["kiarifa", "Kiarifa"],
            "Kila sentensi kamili ya Kiswahili hujengwa na kiima (KN) na kiarifa (KT).",
            "Sehemu inayobeba kitenzi na maelezo yake huitwa nini?"
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "Tambua kishazi tegemezi katika sentensi: 'Mkulima aliyepanda mahindi mapema alipata mavuno mengi.'",
            "aliyepanda mahindi mapema",
            ["Mkulima alipata mavuno mengi", "alipata mavuno mengi", "mavuno mengi"],
            "Kishazi rejeshi 'aliyepanda mahindi mapema' hakiwezi kusimama pekee yake, hivyo ni kishazi tegemezi.",
            "Tafuta sehemu yenye kirejeshi '-ye-'."
        ),
        make_mcq(
            "MEDIUM", 2,
            "Katika kitenzi 'hatutakutana', kiambishi cha ukanushaji ni kipi?",
            "ha-", ["-tu-", "-ta-", "-an-"],
            "Viambishi ni ha- (ukanushaji), -tu- (nafsi ya kwanza wingi), -ta- (wakati ujao), kut- (mzizi), -an- (kauli ya kutendana), -a (kiishio).",
            "Angalia silabi ya kwanza inayoonyesha kukataa."
        ),
        make_mcq(
            "MEDIUM", 1,
            "Katika uchanganuzi wa sentensi 'Wakulima wa Kericho huvuna majani chai asubuhi', kundi la maneno 'Wakulima wa Kericho' ni:",
            "Kikundi nomino (KN) kinachofanya kazi ya kiima",
            ["Kikundi tenzi (KT)", "Chagizo cha wakati", "Kishazi tegemezi"],
            "'Wakulima wa Kericho' ni nomino pamoja na kivumishi cha a-unganifu vinavyounda kiima (KN).",
            "Tambua neno kuu 'Wakulima' na maelezo yake."
        ),
        make_scenario(
            "MEDIUM", 0,
            "Wakati wa kipindi cha sarufi mjini Kisumu, mwalimu anaandika ubaoni: 'Mwanafunzi alifanya bidii lakini hakufaulu kwa sababu alikuwa mgonjwa.'",
            "Sentensi hii ni ya aina gani kimuundo?",
            "Sentensi changamano-ambatano (mchanganyiko wa vishazi huru viwili na kishazi tegemezi)",
            ["Sentensi sahili yenye kishazi kimoja", "Kishazi tegemezi pekee", "Sentensi isiyo na kitenzi"],
            "Ina vishazi huru viwili vilivyounganishwa na 'lakini' pamoja na kishazi tegemezi cha sababu ('kwa sababu alikuwa mgonjwa').",
            "Hesabu idadi ya vishazi huru na tegemezi."
        ),
        make_scenario(
            "MEDIUM", 1,
            "Mwandishi wa gazeti la shule huko Nakuru anaandika: 'Serikali ya kaunti iliwajengea wakulima soko jipya kwa pesa za maendeleo.'",
            "Katika sentensi hiyo, maneno 'wakulima', 'soko jipya', na 'kwa pesa za maendeleo' ni mtawalia:",
            "Yambwa tendewa, yambwa tendwa, na chagizo (ala/chombo)",
            [
                "Kiima, yambwa tendewa, na kitenzi",
                "Yambwa tendwa, kiima, na kielezi cha wakati",
                "Chagizo, yambwa tendewa, na kiima",
            ],
            "Wakulima ndio waliofaidika (tendewa), soko jipya ndilo lililojengwa (tendwa), na 'kwa pesa za maendeleo' ni chagizo.",
            "Jiulize nani alifaidika, kipi kilijengwa, na kwa njia gani."
        ),
        make_tf(
            "MEDIUM", 0,
            "Kweli au Si Kweli: Sentensi ambatano huundwa kwa kuunganisha vishazi huru viwili au zaidi kwa kutumia viunganishi kama 'na', 'lakini' au 'au'.",
            True,
            "Sentensi ambatano ina vishazi huru viwili au zaidi vyenye uzito sawa vilivyounganishwa na kiunganishi.",
            "Fikiria maana ya 'ambatana' — vitu viwili vilivyo sawa kuungana."
        ),
        make_fill(
            "MEDIUM", 2,
            "Tambua mzizi wa kitenzi katika neno 'wanasomesha'.",
            "Katika kitenzi 'wanasomesha', mzizi wa kitenzi ni ____.",
            ["som", "-som-"],
            "Tukiondoa wa- (nafsi), -na- (wakati), -esh- (kauli ya kutendesha) na -a (kiishio), tunabaki na mzizi 'som'.",
            "Ondoa viambishi vyote vya awali na tamati."
        ),
        make_matching(
            "MEDIUM", 1,
            "Oanisha kila sehemu ya uchanganuzi wa sentensi na mfano wake katika sentensi 'Daktari alimtibu mgonjwa hospitalini'.",
            [
                ("Kiima", "Daktari"),
                ("Kitenzi", "alimtibu"),
                ("Yambwa tendwa", "mgonjwa"),
                ("Chagizo cha mahali", "hospitalini"),
            ],
            "Kila sehemu ya sentensi ina jukumu maalum la kisarufi linalojenga maana kamili.",
            "Angalia mtenda, tendo, mtendwa, na mahali."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 2,
            "Katika mtihani wa KJSEA, mwanafunzi anaombwa kuchanganua viambishi vyote vya kitenzi 'walichokinunua' (kuhusu kitabu).",
            "Je, kiambishi '-cho-' na '-ki-' katika 'walichokinunua' vinawakilisha nini mtawalia?",
            "Kirejeshi cha ngeli ya KI-VI (-cho-) na kiambishi cha yambwa cha ngeli ya KI-VI (-ki-)",
            [
                "Wakati uliopita (-cho-) na nafsi ya tatu (-ki-)",
                "Ukanushaji (-cho-) na hali ya masharti (-ki-)",
                "Nafsi ya pili (-cho-) na kauli ya kutendea (-ki-)",
            ],
            "wa- (nafsi), -li- (wakati), -cho- (kirejeshi cha KI-VI), -ki- (yambwa/kitabu), -nunu- (mzizi), -a (kiishio).",
            "Rejelea ngeli ya KI-VI (kitabu) na nafasi ya kirejeshi."
        ),
        make_fill(
            "HARD", 0,
            "Kamilisha jina la aina ya sentensi yenye kishazi huru kimoja na kishazi tegemezi kimoja au zaidi.",
            "Sentensi yenye kishazi huru kimoja na angalau kishazi tegemezi kimoja huitwa sentensi ____.",
            ["changamano", "Changamano"],
            "Sentensi changamano hujengwa kwa kishazi huru na kishazi tegemezi kimoja au zaidi.",
            "Tofautisha sahili, ambatano, na ____."
        ),
        make_fill(
            "HARD", 1,
            "Tambua aina ya yambwa inayoonyesha kifaa kilichotumiwa kutenda kitendo.",
            "Katika sentensi 'Seremala alikata mbao kwa msumeno', maneno 'kwa msumeno' ni yambwa (au chagizo) ya ____.",
            ["ala", "chombo", "Ala"],
            "Yambwa ala huonyesha kifaa au chombo kilichotumika kutekeleza kitendo husika.",
            "Neno la Kiswahili lenye herufi tatu linalomaanisha 'chombo'."
        ),
        make_ordering(
            "HARD", 2,
            "Panga vipashio vya kitenzi 'anayewapenda' kuanzia mwanzo hadi mwisho.",
            [
                "a- (kiambishi cha nafsi ya tatu umoja)",
                "-na- (kiambishi cha wakati uliopo)",
                "-ye- (kirejeshi) na -wa- (yambwa)",
                "-pend- (mzizi) na -a (kiishio)",
            ],
            "Mpangilio sanifu wa viambishi katika kitenzi cha Kiswahili ni: Nafsi -> Wakati -> Kirejeshi -> Yambwa -> Mzizi -> Kiishio.",
            "Anza na nafsi kisha wakati, na malizia kwa mzizi na kiishio."
        ),
    ]


def build_kis_sarufi_02() -> list[dict[str, Any]]:
    """Mnyambuliko, Nyakati Changamano na Ukanushaji."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "Kanusha sentensi: 'Mwanafunzi amesoma riwaya yote.'",
            "Mwanafunzi hajasoma riwaya yote.",
            [
                "Mwanafunzi hakusoma riwaya yote.",
                "Mwanafunzi hasomi riwaya yote.",
                "Mwanafunzi hatasoma riwaya yote.",
            ],
            "Hali timilifu (-me-) hukanushwa kwa kutumia kiambishi '-ja-' (hajasoma).",
            "Kumbuka: '-me-' hubadilika kuwa '-ja-' katika ukanushaji."
        ),
        make_mcq(
            "EASY", 1,
            "Kitenzi 'pika' katika kauli ya kutendewa ni:",
            "pikiwa", ["pikwa", "pikisha", "pikana"],
            "Kauli ya kutendewa ina kiambishi '-iw-' / '-ew-', hivyo 'pika' -> 'pikiwa' (k.m. chakula kilipikiwa wageni).",
            "Tofautisha kutendwa (pikwa) na kutendewa (pikiwa)."
        ),
        make_mcq(
            "EASY", 1,
            "Kitenzi 'soma' katika kauli ya kutendesha (kusababisha mtu asome) ni:",
            "somesha", ["someka", "somea", "somana"],
            "Kauli ya kutendesha huongeza '-esh-' au '-ish-', hivyo 'soma' huwa 'somesha'.",
            "Fikiria neno linalomaanisha 'kufanya mtu asome'."
        ),
        make_mcq(
            "EASY", 2,
            "Chagua kiunganishi sahihi: '____ mvua ilinyesha sana, wanafunzi walifika shuleni mapema.'",
            "Ingawa", ["Lakini", "Kwa sababu", "Halafu"],
            "'Ingawa' huwekwa mwanzoni kuonyesha ukinzani na haitumiwi pamoja na 'lakini' katika sentensi moja.",
            "Ni neno lipi linafaa kuanza sentensi ya ukinzani?"
        ),
        make_mcq(
            "EASY", 1,
            "Kitenzi 'vunja' katika kauli ya kutendeka (hali ya kitu kuweza kuvunjika) ni:",
            "vunjika", ["vunjwa", "vunjisha", "vunjia"],
            "Kauli ya kutendeka hutumia '-ik-' / '-ek-' kuonyesha uwezekano au hali bila kutaja mtenda: 'vunjika'.",
            "Tumia kiambishi '-ik-'."
        ),
        make_tf(
            "EASY", 2,
            "Kweli au Si Kweli: Ni sahihi kisarufi kutumia 'Ingawa' na 'lakini' pamoja katika sentensi moja kama 'Ingawa aliumwa lakini alikuja'.",
            False,
            "Kutumia 'ingawa' na 'lakini' pamoja ni kosa la urudiaji wa viunganishi vya ukinzani; tumia kimoja tu.",
            "Viunganishi vyote viwili vina kazi moja ya ukinzani."
        ),
        make_tf(
            "EASY", 0,
            "Kweli au Si Kweli: Hali ya masharti '-nge-' hukanushwa kwa kutumia '-singe-'.",
            True,
            "Katika ukanushaji wa hali ya masharti, '-nge-' huwa '-singe-' (k.m. 'angesoma' -> 'asingesoma').",
            "Jaribu kukanusha 'Ningesafiri kwenda Mombasa'."
        ),
        make_fill(
            "EASY", 0,
            "Kanusha kitenzi chenye hali ya '-me-'.",
            "Ukanushaji wa 'Wakulima wamevuna mahindi' ni 'Wakulima ____ mahindi'.",
            ["hawajavuna"],
            "Nafsi ya wingi 'wa-' + ukanushaji 'ha-' + '-ja-' + mzizi 'vuna' = 'hawajavuna'.",
            "Badilisha 'wame-' kuwa 'hawaja-'."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "Kanusha sentensi yenye hali ya masharti '-ki-': 'Ukisoma kwa bidii utafaulu mtihani wa KJSEA.'",
            "Usiposoma kwa bidii hutafaulu mtihani wa KJSEA.",
            [
                "Hukusoma kwa bidii hutafaulu mtihani wa KJSEA.",
                "Ukisoma kwa bidii hutafaulu mtihani wa KJSEA.",
                "Hutasoma kwa bidii usipofaulu mtihani wa KJSEA.",
            ],
            "Hali ya masharti '-ki-' hukanushwa kwa '-sipo-' (usiposoma), na wakati ujao '-ta-' hukanushwa kwa 'hu-ta-' (hutafaulu).",
            "Badilisha '-ki-' ya masharti kuwa '-sipo-'."
        ),
        make_mcq(
            "MEDIUM", 0,
            "Kanusha sentensi: 'Angaliwahi mapema angalimpata mkurugenzi.'",
            "Asingaliwahi mapema asingalimpata mkurugenzi.",
            [
                "Hakuwahi mapema hakumpata mkurugenzi.",
                "Asingewahi mapema asingempata mkurugenzi.",
                "Hatawahi mapema hatampata mkurugenzi.",
            ],
            "Hali ya '-ngali-' hukanushwa kwa '-singali-' katika vishazi vyote viwili.",
            "Ingiza '-si-' kabla ya '-ngali-'."
        ),
        make_mcq(
            "MEDIUM", 2,
            "Tofautisha matumizi ya 'kwa' na 'na': 'Mgeni alifika Nairobi ____ ndege, akapokelewa ____ mwenyeji wake.'",
            "kwa ... na", ["na ... kwa", "kwa ... kwa", "na ... na"],
            "'Kwa' hutumika kuonyesha chombo cha usafiri ('kwa ndege'), ilhali 'na' huonyesha mtenda katika kauli ya kutendwa ('na mwenyeji').",
            "Chombo cha usafiri huchukua 'kwa', na mtenda katika kutendwa huchukua 'na'."
        ),
        make_scenario(
            "MEDIUM", 1,
            "Katika hotuba ya siku ya mazingira mjini Eldoret, mgeni rasmi anasema: 'Miti hii ilipandwa na vijana, na sasa inapendeza.' Mwanafunzi anaombwa kubadilisha 'panda' kuwa kauli ya kutendesha.",
            "Ni sentensi ipi iliyotumia kitenzi 'panda' katika kauli ya kutendesha kwa usahihi?",
            "Mwalimu aliwapandisha wanafunzi miche mia moja ya miti.",
            [
                "Miche mia moja ya miti ilipandika vizuri.",
                "Wanafunzi walipandiana miche ya miti.",
                "Miche ya miti ilipandwa na wanafunzi.",
            ],
            "Kauli ya kutendesha ya 'panda' ni 'pandisha' (kusababisha au kuelekeza kitendo cha kupanda).",
            "Tafuta kiambishi '-ish-'."
        ),
        make_scenario(
            "MEDIUM", 0,
            "Amina anamwambia rafiki yake huko Kisii: 'Ningekuwa na mtaji ningeanzisha biashara ya mboga za kienyeji.'",
            "Ikiwa Amina angekanusha sentensi hiyo yote, angesemaje?",
            "Nisingekuwa na mtaji nisingeanzisha biashara ya mboga za kienyeji.",
            [
                "Sikuwa na mtaji sikuanzisha biashara ya mboga za kienyeji.",
                "Sitakuwa na mtaji sitaanzisha biashara ya mboga za kienyeji.",
                "Nisingalikuwa na mtaji nisingalianzisha biashara ya mboga za kienyeji.",
            ],
            "Kila '-nge-' hubadilika kuwa '-singe-' bila kubadilisha hali yenyewe ya '-nge-' kuwa '-ngali-'.",
            "Badilisha 'ninge-' kuwa 'nisinge-' katika pande zote mbili."
        ),
        make_tf(
            "MEDIUM", 1,
            "Kweli au Si Kweli: Katika kauli ya kutendeka, mtenda wa kitendo lazima atajwe wazi katika sentensi.",
            False,
            "Kauli ya kutendeka (k.m. 'Kikombe kimevunjika') huonyesha hali au uwezekano bila kumtaja mtenda.",
            "Linganisha 'Kikombe kilivunjwa na mtoto' na 'Kikombe kilivunjika'."
        ),
        make_fill(
            "MEDIUM", 1,
            "Nyambua kitenzi 'andika' katika kauli ya kutendewa.",
            "Barua hii ime____ (andika, kauli ya kutendewa) na katibu wa chama.",
            ["andikiwa"],
            "Mzizi 'andik-' + '-iw-' + '-a' huunda 'andikiwa'.",
            "Tumia kiambishi '-iw-'."
        ),
        make_matching(
            "MEDIUM", 0,
            "Oanisha kila hali ya kitenzi na ukanushaji wake sanifu.",
            [
                ("Hali timilifu (-me-)", "-ja- (k.m. hajasoma)"),
                ("Hali ya masharti (-ki-)", "-sipo- (k.m. asiposoma)"),
                ("Hali ya masharti (-nge-)", "-singe- (k.m. asingesoma)"),
                ("Hali ya masharti (-ngali-)", "-singali- (k.m. asingalisoma)"),
            ],
            "Kujua jozi hizi nne za ukanushaji ni msingi muhimu wa sarufi ya Gredi ya 9.",
            "Linganisha kila kiambishi chanya na umbo lake la ukanushaji."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 0,
            "Katika insha ya mwanafunzi wa Gredi ya 9, sentensi ifuatayo inaonekana: 'Mvua ikinyesha wakulima hupanda mahindi.'",
            "Je, ukanushaji sahihi wa sentensi hii yenye '-ki-' ya masharti na 'hu-' ya mazoea ni upi?",
            "Mvua isiponyesha wakulima hawapandi mahindi.",
            [
                "Mvua hainyeshi wakulima hawajapanda mahindi.",
                "Mvua isiponyesha wakulima hawakupanda mahindi.",
                "Mvua haijanyesha wakulima hawatapanda mahindi.",
            ],
            "'-ki-' ya masharti hukanushwa kwa '-sipo-' (isiponyesha) na 'hu-' ya mazoea hukanushwa sawa na wakati uliopo (hawapandi).",
            "Kumbuka 'hu-' ya mazoea hukanushwa kwa kiishio '-i'."
        ),
        make_fill(
            "HARD", 1,
            "Nyambua kitenzi cha silabi moja 'la' katika kauli ya kutendesha (kumpa mtu chakula).",
            "Mama anam____ (la, kauli ya kutendesha) mtoto uji wa wimbi.",
            ["lisha"],
            "Kitenzi cha silabi moja 'la' katika kauli ya kutendesha huwa 'lisha' (sio 'lesha').",
            "Neno la kawaida la kumpa mtoto au mifugo chakula."
        ),
        make_fill(
            "HARD", 2,
            "Chagua neno sahihi kati ya 'kwa sababu' na 'sababu ya' kukamilisha sentensi.",
            "Safari ya treni ya SGR ilichelewa kwa ____ ya mafuriko makubwa.",
            ["sababu"],
            "Nomino ('mafuriko') hufuata kirai 'kwa sababu ya', ilhali kishazi kizima hufuata 'kwa sababu'.",
            "Kamilisha kirai 'kwa ____ ya'."
        ),
        make_ordering(
            "HARD", 1,
            "Panga maumbo haya ya mnyambuliko wa kitenzi 'fanya' kutoka mzizi rahisi hadi kauli changamano: kutenda, kutendea, kutendewa, kutendesha.",
            [
                "fanya (kauli ya kutenda)",
                "fanyia (kauli ya kutendea)",
                "fanyiwa (kauli ya kutendewa)",
                "fanyisha (kauli ya kutendesha)",
            ],
            "Kila kauli huongeza kiambishi mahususi cha mnyambuliko (-i-, -iw-, -ish-) kwenye mzizi 'fany-'.",
            "Anza na umbo la msingi 'fanya' kisha fuata mlolongo uliotajwa."
        ),
    ]


def build_kis_fasihi_01() -> list[dict[str, Any]]:
    """Uchambuzi wa Mashairi na Nyimbo."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "Shairi la arudhi lenye mishororo minne katika kila ubeti huitwa:",
            "Tarbia", ["Tathlitha", "Tathnia", "Takhmisa"],
            "Tarbia (kutoka 'arba' = nne) ni shairi lenye mishororo minne kwa kila ubeti.",
            "Kumbuka: tathnia (2), tathlitha (3), tarbia (4), takhmisa (5)."
        ),
        make_mcq(
            "EASY", 0,
            "Shairi lenye mishororo mitatu katika kila ubeti huitwa:",
            "Tathlitha", ["Tarbia", "Takhmisa", "Sita"],
            "Tathlitha lina mishororo mitatu katika kila ubeti wake.",
            "Linafanana na neno la Kiarabu 'thalatha' (tatu)."
        ),
        make_mcq(
            "EASY", 0,
            "Mshororo unaorudiwarudiwa mwishoni mwa kila ubeti wa shairi la arudhi huitwa:",
            "Kibwagizo (kiitikio)", ["Mwanzo", "Mloto", "Ukwapi"],
            "Kibwagizo (au mkarara) ni mshororo wa mwisho unaojirudia katika kila ubeti kusisitiza ujumbe mkuu.",
            "Pia hujulikana kama kiitikio au mkarara."
        ),
        make_mcq(
            "EASY", 1,
            "Ni sifa ipi kuu inayotofautisha shairi huru na shairi la arudhi?",
            "Shairi huru halifungwi na kanuni za mizani sawa wala vina vya kati na mwisho",
            [
                "Shairi huru halina ujumbe wala maudhui yoyote",
                "Shairi huru huandikwa kwa lugha ya Kiingereza pekee",
                "Shairi huru lazima liwe na mizani 16 kila mshororo",
            ],
            "Mashairi huru huzingatia ujumbe, picha za lugha na mpangilio huru bila kubanwa na urari wa vina na mizani.",
            "Fikiria maana ya neno 'huru' kuhusu kanuni za ushairi."
        ),
        make_mcq(
            "EASY", 2,
            "Mhusika anayezungumza au kutoa sauti ndani ya shairi huitwa:",
            "Nafsineni", ["Nafsinenewa", "Mhariri", "Mchambuzi"],
            "Nafsineni ni sauti inayozungumza katika shairi (si lazima iwe mshairi mwenyewe).",
            "Neno 'neni' linatokana na 'kunena' (kuzungumza)."
        ),
        make_tf(
            "EASY", 0,
            "Kweli au Si Kweli: Mizani katika ushairi ni idadi ya silabi katika mshororo mmoja wa shairi.",
            True,
            "Kila silabi (k.m. 'ma-ji' = mizani 2) huhesabiwa kama mizani moja katika mshororo wa shairi.",
            "Mizani hupima urefu wa mshororo kwa kuhesabu silabi."
        ),
        make_tf(
            "EASY", 2,
            "Kweli au Si Kweli: Toni katika shairi ni hisia au mtazamo wa nafsineni kuhusu jambo analozungumzia (kama huzuni, hasira au matumaini).",
            True,
            "Toni hudhihirika kupitia uteuzi wa maneno na huonyesha hali ya kihisia ya nafsineni.",
            "Fikiria sauti ya furaha dhidi ya sauti ya masikitiko."
        ),
        make_fill(
            "EASY", 0,
            "Kamilisha msamiati wa sehemu za mshororo wa shairi lenye vipande viwili.",
            "Katika mshororo wenye vipande viwili, kipande cha kwanza huitwa ukwapi na kipande cha pili huitwa ____.",
            ["utao", "Utao"],
            "Mshororo wa vipande viwili (mathnawi) hugawanywa katika ukwapi (kwanza) na utao (pili).",
            "Jozi maarufu ya vipande viwili ni ukwapi na ____."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "Hesabu idadi ya mizani katika mshororo: 'El-i-mu ni u-fu-nguo, wa ma-i-sha ya ke-sho' (E-li-mu ni u-fu-ngu-o, wa ma-i-sha ya ke-sho).",
            "15", ["12", "16", "10"],
            "Ukwapi: E-li-mu-ni-u-fu-ngu-o (8) + Utao: wa-ma-i-sha-ya-ke-sho (7) = mizani 15.",
            "Hesabu kila silabi kwa makini, ikiwemo silabi za irabu peke yake kama 'E' na 'u'."
        ),
        make_mcq(
            "MEDIUM", 0,
            "Shairi ambalo vina vyake vya kati na mwisho havibadiliki kuanzia ubeti wa kwanza hadi wa mwisho huitwa:",
            "Mtiririko", ["Ukara", "Ukawafi", "Sakarani"],
            "Shairi la mtiririko hudumisha vina sawa vya kati na vya mwisho katika beti zote.",
            "Fikiria vina 'vinavyotiririka' sawa mwanzo hadi mwisho."
        ),
        make_mcq(
            "MEDIUM", 2,
            "Soma ubeti: 'Kilimo ndicho chakula, tena hujenga uchumi, / Vijana tusilale, tuchape kazi kwa hamu.' Maudhui makuu ya ubeti huu ni:",
            "Umuhimu wa kilimo na bidii ya vijana katika kujenga uchumi",
            [
                "Uharibifu wa misitu ya Kenya",
                "Maombolezo ya kifo cha kiongozi",
                "Sifa za usafiri wa angani",
            ],
            "Ubeti unahimiza vijana kufanya bidii katika kilimo ili kuimarisha chakula na uchumi.",
            "Zingatia maneno 'kilimo', 'uchumi', 'vijana', na 'bidii'."
        ),
        make_scenario(
            "MEDIUM", 0,
            "Katika tamasha la muziki na mashairi la kitaifa mjini Mombasa, mwanafunzi anaghani shairi lenye mishororo minne kwa kila ubeti, vipande viwili kwa mshororo, na mizani 8+8 = 16.",
            "Kwa kuzingatia idadi ya vipande na mishororo, shairi hili linaainishwa kama:",
            "Tarbia na Mathnawi", ["Tathlitha na Ukawafi", "Takhmisa na Utenzi", "Shairi huru"],
            "Mishororo 4 = Tarbia; vipande 2 (ukwapi na utao) = Mathnawi.",
            "Unganisha jina la mishororo minne na jina la vipande viwili."
        ),
        make_scenario(
            "MEDIUM", 2,
            "Katika shairi linalohusu ufisadi, nafsineni inasema: 'Mbona mnapora mali ya yatima na maskini? Dhamiri zenu zimekufa!'",
            "Toni inayotawala katika mistari hii ni ipi?",
            "Toni ya hasira na kukemea (uchungu)",
            ["Toni ya kicheko na mzaha", "Toni ya mapenzi", "Toni ya shukrani"],
            "Maswali ya balagha na lawama kali ('mnapora mali', 'dhamiri zenu zimekufa') hudhihirisha hasira na ukosoaji mkali.",
            "Tambua hisia za mzungumzaji anapokemea ufisadi."
        ),
        make_tf(
            "MEDIUM", 0,
            "Kweli au Si Kweli: Uhuru wa mshairi kama inkisari (kufupisha neno, k.m. 'alokuja' badala ya 'aliyekuja') hutumiwa ili kutosheleza idadi ya mizani.",
            True,
            "Inkisari hupunguza silabi ili mshororo utimize urari wa mizani unaohitajika katika arudhi.",
            "Fikiria kwa nini washairi huandika 'kwa' au 'alosema'."
        ),
        make_fill(
            "MEDIUM", 0,
            "Taja aina ya uhuru wa mshairi wa kurefusha neno ili kuongeza mizani.",
            "Mbinu ya kurefusha neno katika shairi (k.m. 'afiya' badala ya 'afya') ili kutosheleza mizani huitwa ____.",
            ["mazida", "Mazida"],
            "Mazida (kutoka 'zidi') ni kurefusha neno kwa kuongeza silabi, kinyume na inkisari.",
            "Linahusiana na neno 'kuzidisha'."
        ),
        make_matching(
            "MEDIUM", 0,
            "Oanisha kila istilahi ya ushairi wa Kiswahili na maana yake.",
            [
                ("Vina", "Silabi zinazofanana katikati au mwishoni mwa mishororo"),
                ("Mizani", "Idadi ya silabi katika mshororo mmoja"),
                ("Ubeti", "Kifungu cha mishororo kinachounda sehemu moja ya shairi"),
                ("Kibwagizo", "Mshororo wa mwisho unaorudiwarudiwa kila ubeti"),
            ],
            "Istilahi hizi nne ndizo nguzo kuu za uchambuzi wa umbo la shairi la arudhi.",
            "Tofautisha silabi za mwisho (vina) na idadi ya silabi (mizani)."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 0,
            "Mwanafunzi anachambua shairi lenye mpangilio huu wa vina katika ubeti wa kwanza: -ma / -ko, -ma / -ko, -ma / -ko, -la / -ko. Katika ubeti wa pili vina ni: -ni / -ko, -ni / -ko, -ni / -ko, -ti / -ko.",
            "Kwa kuzingatia mabadiliko ya vina vya kati na kubaki sawa kwa vina vya mwisho (-ko), shairi hili ni la bahari gani?",
            "Ukara", ["Mtiririko", "Kikwamba", "Sakarani"],
            "Katika bahari ya Ukara, vina vya kipande kimoja (hapa vya mwisho '-ko') hubaki sawa beti zote ilhali vina vya kipande kingine hubadilika.",
            "Vina vya mwisho ni sawa beti zote, lakini vya kati vinabadilika."
        ),
        make_fill(
            "HARD", 0,
            "Taja mbinu ya kubadilisha mpangilio wa kawaida wa maneno katika mshororo wa shairi.",
            "Mbinu ya kishairi ya kubadilisha mpangilio wa maneno (k.m. 'Maji mengi yamenyesha' kuwa 'Yamenyesha mengi maji') ili kupata vina huitwa ____.",
            ["kuboronga sarufi", "Kuboronga sarufi", "kufinyanga lugha"],
            "Kuboronga sarufi ni uhuru wa mshairi wa kupangua mpangilio wa kawaida wa kisarufi ili kutimiza vina au mdundo.",
            "Mbinu hii hupangua utaratibu wa kawaida wa sarufi."
        ),
        make_fill(
            "HARD", 2,
            "Taja anayeambiwa au kuelekezewa ujumbe na nafsineni katika shairi.",
            "Mhusika au kundi linaloelekezewa ujumbe na nafsineni katika shairi huitwa ____.",
            ["nafsinenewa", "Nafsinenewa"],
            "Nafsineni ndiye mzungumzaji, na nafsinenewa ndiye mpokeaji wa ujumbe katika shairi.",
            "Inaanzia na 'nafsi-' sawa na nafsineni."
        ),
        make_ordering(
            "HARD", 0,
            "Panga hatua za kuchambua shairi la Kiswahili katika mtihani wa KJSEA kwa mtiririko bora.",
            [
                "Soma shairi lote mara mbili ili kuelewa dhamira na muktadha wake",
                "Tambua muundo na arudhi (idadi ya beti, mishororo, vipande, vina na mizani)",
                "Bainisha nafsineni, toni, maudhui na mbinu za lugha",
                "Jibu maswali ukitumia ushahidi wa moja kwa moja kutoka kwenye beti za shairi",
            ],
            "Kuelewa ujumbe mzima kwanza hurahisisha uchambuzi sahihi wa arudhi, toni, na ushahidi.",
            "Anza kwa kusoma shairi lote na malizia kwa kujibu kwa ushahidi."
        ),
    ]


def build_kis_fasihi_02() -> list[dict[str, Any]]:
    """Hadithi Fupi, Tamthilia na Tamathali za Usemi."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "Katika hadithi fupi, mahali na wakati ambapo matukio hutokea huitwa:",
            "Mandhari", ["Dhamira", "Mgogoro", "Ploti"],
            "Mandhari hujumuisha mazingira ya kijiografia, kijamii na kipindi cha kihistoria cha hadithi.",
            "Fikiria mazingira na wakati wa tukio."
        ),
        make_mcq(
            "EASY", 1,
            "Mbinu ya kumpa mhusika jina linaloendana na tabia au sifa yake (k.m. 'Mzee Karimu' kwa mtu mkarimu) huitwa:",
            "Majazi", ["Kinaya", "Tashihisi", "Chuku"],
            "Majazi ni matumizi ya majina ya wahusika au mahali yanayoakisi sifa, tabia au hali halisi.",
            "Neno hili linahusiana na maana ya jina."
        ),
        make_mcq(
            "EASY", 1,
            "Mbinu ya msanii kurejesha hadithi nyuma ili kueleza tukio lililotokea awali huitwa:",
            "Kisengerenyuma (mbinu rejeshi)", ["Utabiri", "Tashibiha", "Sitiari"],
            "Kisengerenyuma hupeleka msomaji katika matukio ya zamani ili kufafanua chanzo cha hali ya sasa.",
            "Angalia neno 'nyuma' katika jibu."
        ),
        make_mcq(
            "EASY", 1,
            "Kauli ya mzaha au kejeli ambapo msemaji husema kinyume cha anachomaanisha huitwa:",
            "Kinaya", ["Taswira", "Methali", "Takriri"],
            "Kinaya ni kusema au kuonyesha jambo ambalo ni kinyume cha ukweli au matarajio.",
            "Kwa Kiingereza ni 'irony'."
        ),
        make_mcq(
            "EASY", 2,
            "Ni ipi kati ya hizi ni umuhimu mkuu wa fasihi simulizi nchini Kenya?",
            "Kuhifadhi historia, maadili na utamaduni wa jamii kutoka kizazi kimoja hadi kingine",
            [
                "Kufuta lugha za kiasili nchini",
                "Kuzuia maendeleo ya teknolojia",
                "Kuweka siri za sheria za bunge",
            ],
            "Fasihi simulizi hurithisha maadili, hekima, lugha na historia ya jamii za Kenya.",
            "Fikiria jinsi babu na nyanya walivyofundisha vizazi vipya."
        ),
        make_tf(
            "EASY", 0,
            "Kweli au Si Kweli: Mgogoro katika hadithi fupi au tamthilia unaweza kuwa wa ndani (nafsini mwa mhusika) au wa nje (kati ya wahusika au jamii).",
            True,
            "Migogoro ya ndani na nje huleta taharuki na kukuza msuko wa hadithi na tamthilia.",
            "Je, mhusika anaweza kupambana na dhamiri yake mwenyewe?"
        ),
        make_tf(
            "EASY", 1,
            "Kweli au Si Kweli: Taswira katika fasihi ni picha inayojengeka akilini mwa msomaji kupitia maelezo ya msanii.",
            True,
            "Taswira huamsha hisia za kuona, kusikia, kunusa, kuonja au kugusa katika akili ya msomaji.",
            "Neno 'taswira' linamaanisha picha ya akilini."
        ),
        make_fill(
            "EASY", 0,
            "Kamilisha istilahi ya tamthilia kwa maelekezo ya jukwaani.",
            "Maelekezo yaliyoandikwa kwa italiki au mabano katika tamthilia kuongoza waigizaji huitwa ____.",
            ["maelekezo ya jukwaani", "maelekezo", "maigizo"],
            "Maelekezo ya jukwaani hueleza mwendo, ishara za uso, mavazi na mwangaza wa jukwaa.",
            "Hayaelekezwi kusomwa kwa sauti bali kuigizwa jukwaani."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "Katika hadithi fupi ya Kiafrika, dhamira kuu ya mwandishi ni nini?",
            "Lengo au wazo kuu ambalo mwandishi anakusudia kufikisha kwa jamii",
            [
                "Idadi ya kurasa za hadithi fupi",
                "Orodha ya majina ya wachapishaji",
                "Bei ya kitabu katika duka la vitabu",
            ],
            "Dhamira ni kusudio kuu la mwandishi linalojitokeza kupitia matukio na wahusika.",
            "Jiulize: kwa nini mwandishi aliandika hadithi hii?"
        ),
        make_mcq(
            "MEDIUM", 1,
            "Soma dondoo: 'Jua lilichoma ardhi ya Turkana kama tanuri, huku upepo ukilia kwa huzuni vichakani.' Ni mbinu zipi mbili za lugha zimetumika?",
            "Tashibiha ('kama tanuri') na Tashihisi ('upepo ukilia kwa huzuni')",
            [
                "Majazi na Kisengerenyuma",
                "Kinaya na Methali",
                "Balagha na Takriri",
            ],
            "Ulinganishi kwa 'kama' ni tashibiha, na kuupa upepo sifa ya kibinadamu ya kulia ni tashihisi.",
            "Tafuta neno 'kama' na kitendo cha binadamu alichopewa upepo."
        ),
        make_mcq(
            "MEDIUM", 2,
            "Kwa nini ngano za mjanja (kama Sungura) ni maarufu sana katika fasihi simulizi ya Kenya?",
            "Huonyesha jinsi akili na hekima zinavyoweza kushinda nguvu za kimwili bila ukatili",
            [
                "Hufundisha kuwa wizi ni tabia nzuri ya kuigwa",
                "Zinaeleza tu biolojia ya wanyama pori",
                "Zinakataza watoto kusikiliza hadithi jioni",
            ],
            "Ngano za mjanja hufurahisha na kufunza thamani ya maarifa, tahadhari na busara.",
            "Sungura mdogo mara nyingi humshinda Simba au Fisi kwa kutumia nini?"
        ),
        make_scenario(
            "MEDIUM", 1,
            "Katika tamthilia ya shule mjini Kisumu, mhusika anayeitwa 'Bw. Tamaa' anajisifu jukwaani kuwa yeye ni mwadilifu mno, ilhali dakika chache zilizopita watazamaji walimwona akificha pesa za ruzuku mfukoni.",
            "Ni mbinu zipi mbili za kifasihi zinazojitokeza wazi katika tukio hili?",
            "Majazi ('Bw. Tamaa') na Kinaya (kujisifu uadilifu huku akiiba)",
            [
                "Kisengerenyuma na Methali",
                "Tashibiha na Chuku",
                "Tabaini na Uradidi",
            ],
            "Jina 'Tamaa' linaakisi tabia yake (majazi) na kauli yake inapingana na ukweli wanaoujua watazamaji (kinaya).",
            "Angalia jina la mhusika na mgongano kati ya maneno na matendo yake."
        ),
        make_scenario(
            "MEDIUM", 0,
            "Katika hadithi fupi, kijana Zawadi anapata nafasi ya kujiunga na chuo cha ufundi Eldoret, lakini anasita kwa sababu anahofia kuacha shamba la familia yake.",
            "Aina ya mgogoro anayopitia Zawadi ni ipi?",
            "Mgogoro wa kinafsia (wa ndani)",
            ["Mgogoro wa kisiasa", "Mgogoro wa kisheria", "Mgogoro wa kivita"],
            "Zawadi anapambana na mawazo na maamuzi ndani ya nafsi yake mwenyewe.",
            "Je, anagombana na mtu mwingine au na mawazo yake mwenyewe?"
        ),
        make_tf(
            "MEDIUM", 2,
            "Kweli au Si Kweli: Fasihi simulizi inaweza kuhifadhiwa kisasa kupitia rekodi za sauti, video na majukwaa ya kidijitali.",
            True,
            "Teknolojia ya kidijitali husaidia kuhifadhi nyimbo, ngano na methali za jamii za Kenya kwa vizazi vijavyo.",
            "Fikiria redio, podikasti na video za tamasha za shule."
        ),
        make_fill(
            "MEDIUM", 1,
            "Kamilisha jina la mbinu ya lugha ya kusema ukweli kwa kutia chumvi sana.",
            "Mbinu ya kukuza jambo kupita kiasi (k.m. 'alilia bahari ya machozi') huitwa ____.",
            ["chuku", "Chuku"],
            "Chuku ni utiaji chumvi wa kisanaa unaosisitiza hisia au ukubwa wa tukio.",
            "Neno fupi lenye silabi mbili linalomaanisha 'kutia chumvi'."
        ),
        make_matching(
            "MEDIUM", 1,
            "Oanisha kila tamathali ya usemi na maana yake sahihi.",
            [
                ("Kinaya", "Kusema au kutokea kinyume cha matarajio"),
                ("Majazi", "Jina la mhusika au mahali linaloakisi sifa yake"),
                ("Taswira", "Picha inayojengeka akilini mwa msomaji"),
                ("Kisengerenyuma", "Kurejea nyuma kusimulia matukio ya awali"),
            ],
            "Mbinu hizi nne hutumika mara kwa mara katika hadithi fupi na tamthilia za Gredi ya 9.",
            "Linganisha kila istilahi na kazi yake katika kazi ya fasihi."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 0,
            "Katika tamthilia fupi, mhusika mkuu Amani anaanza akiwa mbinafsi asiyesaidia majirani, lakini baada ya ukame kuikumba kijiji chao huko Kitui, anashirikiana nao kuchimba bwawa la jamii.",
            "Mhusika Amani ni mfano wa mhusika wa aina gani?",
            "Mhusika duara (anayebadilika na kukua kitabia)",
            ["Mhusika bapa (asiyebadilika kamwe)", "Mhusika shinda", "Mhusika wa ziada asiye na mchango"],
            "Mhusika duara huonyesha sifa nyingi na hubadilika kulingana na tajriba na migogoro ya maisha.",
            "Je, tabia ya Amani imebadilika kutoka mwanzo hadi mwisho?"
        ),
        make_fill(
            "HARD", 1,
            "Taja mbinu ya lugha ya kutumia kitu chenye umbo halisi kuwakilisha wazo la kufikirika.",
            "Katika hadithi ambapo 'giza nene' linawakilisha ujinga na 'mwanga wa asubuhi' unawakilisha elimu, mwandishi ametumia mbinu ya ____.",
            ["ishara", "Ishara", "taashira"],
            "Ishara (taashira) hutumia vitu halisi kama mwanga au giza kuwakilisha dhana za kina.",
            "Kwa Kiingereza ni 'symbolism'."
        ),
        make_fill(
            "HARD", 2,
            "Kamilisha dhana ya uwasilishaji wa fasihi simulizi.",
            "Kipengele kinachotofautisha sana fasihi simulizi na fasihi andishi ni uwepo wa ____ anayewasilisha kazi ana kwa ana mbele ya hadhira.",
            ["fanani", "Fanani", "mtambaji"],
            "Fanani (mtambaji) hushirikisha hadhira moja kwa moja kwa sauti, ishara za mwili na miondoko.",
            "Anayesimulia au kuimba mbele ya hadhira huitwa nani?"
        ),
        make_ordering(
            "HARD", 0,
            "Panga hatua za msuko (ploti) wa hadithi fupi kuanzia mwanzo hadi mwisho.",
            [
                "Mwanzo (utangulizi wa mandhari na wahusika)",
                "Ukuaji wa mgogoro na kuongezeka kwa taharuki",
                "Kilele (hatua ya juu zaidi ya mgogoro)",
                "Mshuko na suluhu (hitimisho la mgogoro)",
            ],
            "Msuko bora wa hadithi fupi hupanda kutoka utangulizi hadi kilele kisha kushuka kwenye suluhu.",
            "Kilele ni sehemu ya juu kabisa ya taharuki kabla ya suluhu."
        ),
    ]


def build_kis_uandishi_01() -> list[dict[str, Any]]:
    """Barua ya Maombi, Wasifu Kazi na Ripoti."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "Barua ya maombi ya kazi au nafasi ya shule huwa na anwani ngapi?",
            "Mbili (ya mwandishi na ya mwandikiwa)",
            ["Moja tu (ya mwandishi)", "Tatu", "Haina anwani yoyote"],
            "Barua rasmi lazima iwe na anwani ya mwandishi upande wa juu kulia na anwani ya mwandikiwa upande wa kushoto.",
            "Tofautisha barua ya kirafiki na barua rasmi."
        ),
        make_mcq(
            "EASY", 0,
            "Katika barua rasmi, kifupisho 'KUM:' au 'YAH:' (Yahusu) huandikwa ili:",
            "Kueleza kwa ufupi mada au lengo kuu la barua",
            [
                "Kutoa salamu za familia",
                "Kuandika saini ya mwandishi",
                "Kutaja majina ya wadhamini wote",
            ],
            "Mada (YAH: / KUH:) humsaidia mpokeaji kujua mara moja lengo la barua rasmi.",
            "Fikiria kichwa kifupi kinachotangulia mwili wa barua rasmi."
        ),
        make_mcq(
            "EASY", 0,
            "Wasifu kazi (CV) hutumika hasa kueleza nini?",
            "Taarifa za kibinafsi, elimu, ujuzi, tajriba na wadhamini wa mwombaji",
            [
                "Hadithi ya kubuni kuhusu wanyama",
                "Orodha ya bei za bidhaa sokoni",
                "Ratiba ya vipindi vya darasa pekee",
            ],
            "Wasifu kazi hutoa muhtasari rasmi wa sifa za kitaaluma na kikazi za mwombaji.",
            "Kwa Kiingereza ni Curriculum Vitae."
        ),
        make_mcq(
            "EASY", 1,
            "Ni ipi kati ya sehemu hizi NI lazima iwepo mwishoni mwa ripoti rasmi ya uchunguzi?",
            "Mapendekezo na hitimisho pamoja na jina la mwandishi na tarehe",
            [
                "Shairi la mapenzi la beti nne",
                "Vitendawili vya kuburudisha",
                "Salamu za kirafiki kama 'Nakupenda sana'",
            ],
            "Ripoti rasmi humalizika kwa mapendekezo ya kivitendo, hitimisho, na saini au jina la mwandishi.",
            "Ripoti ya uchunguzi inapaswa kutoa suluhu gani mwishoni?"
        ),
        make_mcq(
            "EASY", 2,
            "Katika sajili ya mahakama nchini Kenya, msamiati upi ni sahihi?",
            "Mshtakiwa, hakimu, ushahidi, hukumu",
            [
                "Daktari, sindano, wodi, cheti cha matibabu",
                "Kipa, penalti, refa, kona",
                "Mnada, punguzo la bei, risiti, faida",
            ],
            "Sajili ya mahakama hutumia istilahi za kisheria kama mshtakiwa, hakimu, wakili, ushahidi na hukumu.",
            "Chagua maneno yanayosikika mahakamani."
        ),
        make_tf(
            "EASY", 0,
            "Kweli au Si Kweli: Katika wasifu kazi (CV), ni muhimu kuweka mawasiliano sahihi ya wadhamini (referees) wanaokufahamu kitaaluma au kikazi.",
            True,
            "Wadhamini huthibitisha uadilifu, ujuzi na historia ya mwombaji.",
            "Nani anayeweza kutoa ushuhuda kuhusu tabia na utendaji wako?"
        ),
        make_tf(
            "EASY", 1,
            "Kweli au Si Kweli: Ripoti rasmi huandikwa kwa lugha ya mitaani (Sheng) ili ivutie vijana.",
            False,
            "Ripoti rasmi sharti iandikwe kwa Kiswahili sanifu, rasmi na kisichoegemea upande wowote.",
            "Fikiria ubora wa lugha unaohitajika katika nyaraka rasmi."
        ),
        make_fill(
            "EASY", 2,
            "Kamilisha jina la lugha maalum inayotumiwa katika muktadha fulani wa kijamii au kitaaluma.",
            "Matumizi maalum ya lugha kulingana na muktadha kama vile mahakamani, magazetini au biasharani huitwa ____.",
            ["sajili", "Sajili", "rejista"],
            "Sajili (rejista) ni mtindo na msamiati mahususi unaoendana na muktadha husika.",
            "Neno la Kiswahili lenye silabi tatu linalomaanisha 'register'."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 2,
            "Sentensi: 'Bei ya mahindi imeshuka kwa asilimia kumi kufuatia mavuno mengi Bonde la Ufa' inawakilisha sajili gani?",
            "Sajili ya magazeti / vyombo vya habari",
            ["Sajili ya mahakama", "Sajili ya maombi kanisani", "Sajili ya mazungumzo ya sokoni"],
            "Sajili ya magazeti hutumia lugha sanifu, takwimu fupi na taarifa za matukio ya kitaifa kwa usahihi.",
            "Angalia mtindo wa kuripoti habari na takwimu."
        ),
        make_mcq(
            "MEDIUM", 2,
            "Katika sajili ya biashara sokoni (k.m. Soko la Kongowea Mombasa), ni sifa ipi hujitokeza sana?",
            "Lugha ya ushawishi, kujadiliana bei na matumizi ya maneno kama 'punguzo' na 'bei nafuu'",
            [
                "Matumizi ya vifungu vya sheria na katiba",
                "Sentensi ndefu sana za kisayansi",
                "Kukataa kuzungumza na wateja",
            ],
            "Wafanyabiashara hutumia lugha ya kuvutia wateja, kueleza ubora wa bidhaa na kujadiliana bei.",
            "Fikiria namna muuzaji anavyomvutia mteja sokoni."
        ),
        make_mcq(
            "MEDIUM", 1,
            "Katika ripoti rasmi ya kamati ya shule kuhusu ukosefu wa maji, sehemu ya 'Matokeo ya Uchunguzi' inapaswa kuwa na nini?",
            "Ukweli na data zilizogunduliwa wakati wa uchunguzi bila chuki wala upendeleo",
            [
                "Lawama za kibinafsi zisizo na ushahidi",
                "Nambari za simu za wanafunzi wote",
                "Maombi ya likizo ndefu",
            ],
            "Matokeo ya uchunguzi hutoa uhalisia uliobainika kupitia mahojiano, uchunguzi wa moja kwa moja au dodoso.",
            "Ripoti hutegemea ushahidi wa kweli."
        ),
        make_scenario(
            "MEDIUM", 0,
            "Juma, mhitimu wa Gredi ya 9 mjini Machakos, anaandika barua ya kuomba nafasi ya mafunzo ya ufundi wa kompyuta katika chuo cha ufundi. Amekwishaandika anwani mbili, tarehe na 'Kwa Mkuu wa Chuo,'.",
            "Ni kipengele kipi kinachofuata moja kwa moja baada ya maamkuzi 'Mheshimiwa / Mkuu wa Chuo,'?",
            "Mada ya barua (YAH: MAOMBI YA NAFASI YA MAFUNZO YA KOMPYUTA)",
            [
                "Saini na jina la Juma",
                "Orodha ya wadhamini",
                "Hitimisho 'Wako mwaminifu'",
            ],
            "Baada ya anwani na maamkuzi, mada (YAH:/KUH:) hufuata kabla ya aya ya kwanza ya mwili wa barua.",
            "Kumbuka mpangilio wa kichwa cha barua rasmi."
        ),
        make_scenario(
            "MEDIUM", 1,
            "Kamati ya usafi ya shule huko Nyeri inachunguza chanzo cha taka nyingi uwanjani na kuandaa ripoti kwa Mwalimu Mkuu.",
            "Ni ipi kati ya sentensi hizi inafaa zaidi kuwekwa katika sehemu ya 'Mapendekezo'?",
            "Shule iweke mapipa sita ya kutenganisha taka za plastiki na taka zinazooza katika kila kona ya uwanja.",
            [
                "Wanafunzi wengine ni wazembe sana na hawajali usafi.",
                "Taka nyingi zilionekana karibu na kantini siku ya Jumanne.",
                "Kamati ilitembelea uwanja saa nne asubuhi.",
            ],
            "Mapendekezo hutoa hatua mahususi za kurekebisha tatizo lililogunduliwa.",
            "Tofautisha njia ya uchunguzi, matokeo, na pendekezo la suluhu."
        ),
        make_tf(
            "MEDIUM", 0,
            "Kweli au Si Kweli: Mwishoni mwa barua ya maombi rasmi, mwandishi huandika 'Wako mwaminifu', kisha saini yake, halafu jina lake kamili.",
            True,
            "Hitimisho rasmi la barua ya maombi linajumuisha 'Wako mwaminifu', saini na jina kamili.",
            "Kumbuka mpangilio wa mwisho wa barua rasmi."
        ),
        make_fill(
            "MEDIUM", 0,
            "Kamilisha kipengele cha wasifu kazi kinachoeleza ujuzi wa mwombaji.",
            "Katika wasifu kazi (CV), sehemu ya ____ hueleza shule alizosoma mwombaji na vyeti alivyopata.",
            ["elimu", "Elimu", "masomo"],
            "Sehemu ya Elimu hupangwa kuanzia ngazi ya juu/hivi karibuni zaidi kuelekea chini.",
            "Neno linalomaanisha 'education'."
        ),
        make_matching(
            "MEDIUM", 2,
            "Oanisha kila sajili na sifa yake kuu ya kilugha.",
            [
                ("Sajili ya mahakama", "Lugha rasmi yenye msamiati wa kisheria kama 'kifungu' na 'ushahidi'"),
                ("Sajili ya magazeti", "Vichwa vifupi vyenye mvuto na uwasilishaji wa habari kwa ufupi"),
                ("Sajili ya biashara", "Lugha ya ushawishi, punguzo la bei na mawasiliano ya haraka"),
                ("Sajili ya shuleni/darasani", "Lugha ya kuelimisha yenye maswali, mifano na ufafanuzi"),
            ],
            "Kila sajili ina mtindo na msamiati unaokidhi mahitaji ya muktadha wake.",
            "Linganisha muktadha na aina ya maneno yanayotumiwa."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 2,
            "Katika habari ya gazeti la Kiswahili, kichwa cha habari kinasema: 'NISHATI YA JOTOARDHI OLKARIA YAPIGA HATUA KUBWA'.",
            "Kwa nini waandishi wa magazeti hutumia vichwa vifupi visivyo na maneno mengi ya kiunganishi?",
            "Ili kuvutia msomaji haraka, kuokoa nafasi ya ukurasa na kufikisha ujumbe mkuu mara moja",
            [
                "Kwa sababu hawajui kanuni za sarufi ya Kiswahili",
                "Ili kuficha habari muhimu zisisomwe",
                "Kwa sababu sheria inakataza sentensi kamili gazetini",
            ],
            "Mtindo wa vichwa vya magazeti (ufupisho na matumizi ya vitenzi vyenye nguvu) huvuta umakini na kuwasilisha hoja kuu papo hapo.",
            "Fikiria malengo ya mhariri wa gazeti."
        ),
        make_fill(
            "HARD", 1,
            "Kamilisha istilahi ya sehemu ya ripoti inayoonyesha njia zilizotumika kukusanya data.",
            "Katika ripoti rasmi, sehemu inayoeleza jinsi kamati ilivyokusanya taarifa (mahojiano, dodoso, uchunguzi) huitwa ____ za uchunguzi.",
            ["mbinu", "njia", "Mbinu"],
            "Mbinu za uchunguzi (Methodology) huonyesha uaminifu wa taarifa zilizokusanywa.",
            "Neno linalomaanisha 'methods'."
        ),
        make_fill(
            "HARD", 0,
            "Kamilisha maelezo ya mpangilio wa elimu katika wasifu kazi.",
            "Katika wasifu kazi (CV) wa kisasa, taarifa za elimu hupangwa kuanzia ngazi ya hivi ____ zaidi kuelekea ya zamani.",
            ["karibuni", "Karibuni"],
            "Mpangilio wa kuanzia hivi karibuni (reverse chronological) humwezesha mwajiri kuona kiwango cha juu zaidi kwanza.",
            "Tofautisha 'zamani' na 'hivi ____'."
        ),
        make_ordering(
            "HARD", 1,
            "Panga sehemu kuu za ripoti rasmi ya uchunguzi kwa utaratibu unaofaa.",
            [
                "Kichwa cha ripoti na Utangulizi (lengo na wanakamati)",
                "Mbinu za ukusanyaji wa taarifa",
                "Matokeo ya uchunguzi (ushahidi na takwimu)",
                "Mapendekezo, Hitimisho, na Saini ya Mwandishi",
            ],
            "Utaratibu huu wa kimantiki huongoza msomaji kutoka lengo hadi ushahidi kisha suluhu.",
            "Anza na kichwa/utangulizi na malizia na mapendekezo na saini."
        ),
    ]


def build_kis_uandishi_02() -> list[dict[str, Any]]:
    """Insha za Hoja na Hotuba Rasmi."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "Lengo kuu la insha ya hoja (mdahalo) ni lipi?",
            "Kushawishi msomaji kukubali msimamo fulani kwa kutumia hoja zenye mantiki na ushahidi",
            [
                "Kusimulia ndoto ya usiku bila mpangilio",
                "Kuandika orodha ya majina ya wanyama wa porini",
                "Kueleza hatua za kupika ugali pekee",
            ],
            "Insha ya hoja huchukua msimamo wazi, hujenga hoja madhubuti, na hukanusha hoja pinzani.",
            "Fikiria neno 'hoja' — sababu zenye nguvu za kushawishi."
        ),
        make_mcq(
            "EASY", 1,
            "Chagua maana sahihi ya methali: 'Haraka haraka haina baraka.'",
            "Kufanya jambo kwa pupa bila umakini mara nyingi huleta makosa au hasara",
            [
                "Kukimbia mbio ni jambo baya kiafya",
                "Watu wenye haraka hupata utajiri haraka",
                "Kazi haipaswi kufanywa kwa wakati",
            ],
            "Methali hii huhimiza subira, umakini na mipango mizuri katika utekelezaji wa mambo.",
            "Tafakari matokeo ya kufanya jambo kwa pupa."
        ),
        make_mcq(
            "EASY", 1,
            "Nahau 'kula kiapo' ina maana gani?",
            "Kuapa kwa dhati kutimiza ahadi au kusema ukweli",
            ["Kula chakula kingi sana", "Kukataa kuhudhuria mkutano", "Kusahau ahadi ya rafiki"],
            "'Kula kiapo' ni nahau inayomaanisha kutoa ahadi nzito na rasmi (kama viongozi wanapoapishwa).",
            "Fikiria sherehe ya kuapishwa kwa viongozi nchini Kenya."
        ),
        make_mcq(
            "EASY", 2,
            "Ni alama ipi ya uakifishi hutumika mwishoni mwa swali la balagha katika hotuba rasmi?",
            "Alama ya kuuliza (?)", ["Koma (,)", "Nukta (.)", "Kistari kifupi (-)"],
            "Hata kama swali la balagha halihitaji jibu la papo hapo, bado huishia na alama ya kuuliza (?).",
            "Kila swali huishia na alama ipi?"
        ),
        make_mcq(
            "EASY", 0,
            "Katika hotuba rasmi ya shule nchini Kenya, msemaji anapaswa kuanza vipi?",
            "Kwa kuwatambua na kuwasalimu wageni rasmi kwa kufuata itifaki (kuanzia mwenye cheo cha juu zaidi)",
            [
                "Kwa kusema 'Kwaherini nyote'",
                "Kwa kusoma matokeo ya mtihani bila salamu",
                "Kwa kuzungumza kwa sauti ya chini sana bila kutazama hadhira",
            ],
            "Kufuata itifaki ya salamu huonyesha heshima na adabu katika hotuba rasmi.",
            "Nani huanza kutajwa kwenye mkutano wa shule — Mgeni Rasmi au wanafunzi?"
        ),
        make_tf(
            "EASY", 0,
            "Kweli au Si Kweli: Katika insha ya hoja, kukiri kuwepo kwa hoja pinzani kisha kuikanusha kwa ushahidi hufanya insha iwe na nguvu zaidi.",
            True,
            "Kujibu hoja pinzani huonyesha uelewa mpana na uadilifu wa kiakili, na kuimarisha ushawishi.",
            "Fikiria mshindani wa mdahalo anayejibu hoja za upande wa pili."
        ),
        make_tf(
            "EASY", 2,
            "Kweli au Si Kweli: Kila aya ya mwili wa insha inapaswa kubeba hoja moja kuu inayofafanuliwa kwa mifano na ushahidi.",
            True,
            "Kuwa na hoja moja kuu kwa kila aya huleta mtiririko mzuri na hurahisisha msomaji kuelewa insha.",
            "Kuchanganya hoja tano katika aya moja fupi hufanya insha ichanganye msomaji."
        ),
        make_fill(
            "EASY", 1,
            "Kamilisha methali maarufu ya Kiswahili inayohimiza umoja.",
            "Umoja ni nguvu, ____ ni udhaifu.",
            ["utengano", "Utengano"],
            "Methali 'Umoja ni nguvu, utengano ni udhaifu' hutumika sana katika hotuba za kuhimiza mshikamano wa kitaifa.",
            "Kinyume cha 'umoja'."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 1,
            "Ni methali ipi inafaa zaidi katika insha ya hoja inayohimiza vijana wa Kenya kulinda mazingira mapema kabla ya uharibifu mkubwa?",
            "Usipoziba ufa utajenga ukuta",
            [
                "Mtaka cha mvunguni sharti ainame",
                "Asiyesikia la mkuu huvunjika guu",
                "Mgeni njoo mwenyeji apone",
            ],
            "'Usipoziba ufa utajenga ukuta' inafundisha kuzuia tatizo dogo mapema kabla halijawa janga kubwa.",
            "Chagua methali inayohusu kuzuia tatizo mapema."
        ),
        make_mcq(
            "MEDIUM", 2,
            "Katika uandishi wa insha ya hoja ya Gredi ya 9, chagua sentensi iliyoakifishwa kwa usahihi kabisa:",
            "Mgeni rasmi alisema, \"Elimu ya ujuzi itajenga uchumi wa Kenya.\"",
            [
                "Mgeni rasmi alisema \"Elimu ya ujuzi itajenga uchumi wa Kenya\"",
                "Mgeni rasmi, alisema Elimu ya ujuzi itajenga uchumi wa Kenya.",
                "Mgeni rasmi alisema? \"Elimu ya ujuzi itajenga uchumi wa Kenya.\"",
            ],
            "Usema halisi hutanguliwa na koma, hufungwa ndani ya alama za mtajo, huanza kwa herufi kubwa na huishia na nukta ndani ya alama za mtajo.",
            "Angalia nafasi ya koma, alama za mtajo na nukta."
        ),
        make_mcq(
            "MEDIUM", 0,
            "Katika insha ya hoja kuhusu matumizi ya teknolojia shuleni, kiunganishi kipi bora kuanzisha aya inayokanusha hoja pinzani?",
            "Hata hivyo, ...", ["Kwanza kabisa, ...", "Pia, ...", "Kwa mfano, ..."],
            "'Hata hivyo' huonyesha mabadiliko ya mwelekeo wa hoja na huandaa msomaji kwa ukanushaji wa hoja pinzani.",
            "Chagua kiunganishi cha ukinzani."
        ),
        make_scenario(
            "MEDIUM", 0,
            "Wakati wa mdahalo wa Gredi ya 9 mjini Eldoret juu ya mada 'Kilimo cha kisasa kinaweza kumaliza ukosefu wa ajira kwa vijana', Amina anaunga mkono mada hiyo.",
            "Ni ipi hoja yenye ushahidi thabiti zaidi kwa Amina kuitumia?",
            "Kilimo biashara kama ufugaji wa samaki na kilimo cha nyumba za kioo (greenhouse) huleta kipato endelevu na kuajiri vijana katika mnyororo wa thamani.",
            [
                "Vijana wote wanapenda tu kuishi vijijini bila sababu.",
                "Hakuna ajira nyingine yoyote nchini Kenya isipokuwa kilimo.",
                "Watu wanaopinga mada hii hawajui chochote kuhusu maisha.",
            ],
            "Hoja yenye mifano halisi ya kilimo biashara na mnyororo wa thamani ni yenye mantiki na ushahidi.",
            "Tafuta hoja yenye mifano halisi na isiyo na matusi wala chuki."
        ),
        make_scenario(
            "MEDIUM", 1,
            "Mkuu wa wanafunzi anatoa hotuba siku ya wazazi akisema: 'Wazazi wetu wamejifunga kibwebwe ili kuhakikisha tunapata elimu bora.'",
            "Nahau 'kujifunga kibwebwe' inamaanisha nini katika hotuba hiyo?",
            "Kujitahidi sana kwa bidii na moyo wote licha ya changamoto",
            ["Kuvaa mkanda mpya wa ngozi", "Kukata tamaa mapema", "Kusafiri mbali sana"],
            "'Kujifunga kibwebwe' ni nahau inayomaanisha kujiandaa na kujituma kwa dhati kutekeleza jambo gumu.",
            "Fikiria juhudi kubwa za wazazi kugharamia elimu."
        ),
        make_tf(
            "MEDIUM", 2,
            "Kweli au Si Kweli: Alama ya nukta-mkato (;) hutumika kuunganisha sentensi mbili huru zenye uhusiano wa karibu wa kimaana bila kutumia kiunganishi.",
            True,
            "Nukta-mkato huleta kituo kirefu kuliko koma na huunganisha mawazo mawili yanayohusiana kwa karibu.",
            "Tofautisha matumizi ya koma (,) na nukta-mkato (;)."
        ),
        make_fill(
            "MEDIUM", 1,
            "Kamilisha nahau yenye maana ya 'kuwa makini sana au kusikiliza kwa umakini'.",
            "Wanafunzi walitega ____ walipomsikiliza mgeni rasmi akitoa hotuba yake.",
            ["masikio", "sikio", "Masikio"],
            "Nahau 'kutega masikio' ina maana ya kusikiliza kwa makini na utulivu mkubwa.",
            "Kiungo gani cha mwili hutumika kusikiliza?"
        ),
        make_matching(
            "MEDIUM", 1,
            "Oanisha kila methali na muktadha wa insha inapofaa zaidi kutumika.",
            [
                ("Mgaagaa na upwa hali wali mkavu", "Kuhimiza bidii na utafutaji wa riziki"),
                ("Samaki mkunje angali mbichi", "Umuhimu wa kulea watoto kimaadili mapema"),
                ("Kidole kimoja hakivunji chawa", "Umuhimu wa ushirikiano katika jamii"),
                ("Akili ni mali", "Thamani ya elimu na ubunifu wa kiakili"),
            ],
            "Matumizi sahihi ya methali huongeza mvuto, hekima na usanifu katika insha na hotuba.",
            "Husianisha ujumbe wa kila methali na mada yake."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 0,
            "Katika hotuba rasmi ya kuadhimisha Siku ya Jamhuri shuleni, msemaji anahitimisha kwa kusema: 'Je, tutasubiri wageni waje kutunza mito yetu, misitu yetu na amani yetu? La hasha! Jukumu ni letu leo!'",
            "Ni mbinu zipi mbili za kiufasaha zinazoongeza mvuto wa hitimisho hili?",
            "Swali la balagha na uradidi/usambamba ('mito yetu, misitu yetu na amani yetu')",
            [
                "Kisengerenyuma na majazi",
                "Sajili ya mahakama na chuku",
                "Ufafanuzi wa jedwali la takwimu",
            ],
            "Swali la balagha huamsha dhamira ya hadhira, na kurudia muundo wa '... yetu' hujenga mdundo wenye hamasa.",
            "Angalia alama ya kuuliza na kurudiwa kwa neno 'yetu'."
        ),
        make_fill(
            "HARD", 2,
            "Kamilisha neno la kiunganishi cha mtiririko wa aya kinachomaanisha 'kwa sababu hiyo'.",
            "Uharibifu wa misitu umepunguza mvua; kwa ____, mito mingi imekauka wakati wa kiangazi.",
            ["hivyo", "hiyo", "sababu hiyo"],
            "'Kwa hivyo' au 'kwa hiyo' huonyesha matokeo ya moja kwa moja ya sababu iliyotajwa awali.",
            "Kiunganishi cha matokeo: 'kwa ____'."
        ),
        make_fill(
            "HARD", 0,
            "Kamilisha msamiati wa hoja inayopinga msimamo wa mwandishi katika insha ya hoja.",
            "Hoja inayotolewa na upande unaopinga msimamo wako katika insha ya mdahalo huitwa hoja ____.",
            ["pinzani", "Pinzani"],
            "Mwandishi bora huitaja hoja pinzani kwa haki kisha akaikanusha kwa mantiki na ushahidi.",
            "Linatokana na kitenzi 'kupinga'."
        ),
        make_ordering(
            "HARD", 0,
            "Panga sehemu kuu za hotuba rasmi kwa mtiririko sanifu kuanzia mwanzo hadi mwisho.",
            [
                "Kichwa cha hotuba na itifaki ya salamu kwa wageni na hadhira",
                "Utangulizi unaotaja mada na umuhimu wake kwa hadhira",
                "Mwili wa hotuba wenye hoja zilizopangwa kwa mifano na mbinu za ushawishi",
                "Hitimisho lenye wito wa utekelezaji na shukrani kwa hadhira",
            ],
            "Hotuba yenye mpangilio huu huonyesha adabu, hufikisha ujumbe kwa uwazi, na kuacha kumbukumbu yenye msukumo.",
            "Anza na itifaki ya salamu na malizia na wito na shukrani."
        ),
    ]


# =============================================================================
# 4. INTEGRATED SCIENCE (6 sub-strands x 20 = 120 questions)
#    All atomic, physics, electricity, and wave calculations computed in Python.
# =============================================================================

def build_sci_chem_01() -> list[dict[str, Any]]:
    """Atomic Structure, Electron Configuration and Periodic Table."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    n1 = 23 - 11
    qs.append(make_mcq(
        "EASY", 0,
        "A sodium atom (Na) has atomic number 11 and mass number 23. How many neutrons are in its nucleus?",
        f"{n1}", ["11", "23", "34"],
        f"Number of neutrons = Mass number - Atomic number = 23 - 11 = {n1}.",
        "Subtract the atomic number from the mass number."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "What is the electron configuration of an oxygen atom (atomic number 8)?",
        "2.6", ["2.8", "2.4.2", "4.4"],
        "The first shell holds up to 2 electrons and the remaining 6 electrons occupy the second shell: 2.6.",
        "Fill the first shell with 2 electrons, then place the rest in the second shell."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "Element X has electron configuration 2.8.1. To which group and period of the periodic table does X belong?",
        "Group 1, Period 3", ["Group 3, Period 1", "Group 1, Period 2", "Group 8, Period 3"],
        "1 outer electron places X in Group 1, and 3 occupied energy shells place X in Period 3 (sodium).",
        "Outer electrons = Group number; number of shells = Period number."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "What is the valency of magnesium (atomic number 12, configuration 2.8.2)?",
        "2", ["12", "8", "6"],
        "Magnesium has 2 valence electrons which it loses to achieve a stable 2.8 octet, giving it a valency of 2.",
        "Count how many electrons magnesium loses to reach a full outer shell."
    ))
    qs.append(make_mcq(
        "EASY", 0,
        "Which sub-atomic particle carries a negative electrical charge and orbits the nucleus?",
        "Electron", ["Proton", "Neutron", "Nucleon"],
        "Electrons carry a -1 charge and occupy energy levels around the positively charged nucleus.",
        "Protons are positive, neutrons are neutral, and ____ are negative."
    ))
    qs.append(make_tf(
        "EASY", 0,
        "True or False: In a neutral atom, the number of protons always equals the number of electrons.",
        True,
        "Equal numbers of positively charged protons and negatively charged electrons make the atom electrically neutral.",
        "What makes an atom have zero overall charge?"
    ))
    qs.append(make_tf(
        "EASY", 2,
        "True or False: Noble gases in Group 8 (Group 18) such as argon (2.8.8) are highly reactive because their outer shells are full.",
        False,
        "Full outer electron shells make noble gases chemically stable and unreactive (inert).",
        "Do atoms with full outer shells need to gain or lose electrons?"
    ))
    qs.append(make_fill(
        "EASY", 0,
        "Complete the definition of atomic number.",
        "The atomic number of an element is equal to the number of ____ in the nucleus of one of its atoms.",
        ["protons", "Protons"],
        "Every element is uniquely identified by its number of protons (atomic number Z).",
        "Which positively charged particle defines an element?"
    ))
    # 8 MEDIUM
    qs.append(make_mcq(
        "MEDIUM", 1,
        "What is the electron configuration of a calcium atom (atomic number 20)?",
        "2.8.8.2", ["2.8.10", "2.8.6.4", "2.6.8.4"],
        "For the first 20 elements, shells fill as 2, 8, 8, 2 (2 + 8 + 8 + 2 = 20).",
        "The third shell holds 8 electrons before the fourth shell begins filling for element 20."
    ))
    qs.append(make_mcq(
        "MEDIUM", 2,
        "As you move DOWN Group 1 (Alkali Metals: Li -> Na -> K), how does chemical reactivity change?",
        "Reactivity increases because the outer electron is further from the nucleus and lost more easily",
        [
            "Reactivity decreases because the atom gets heavier",
            "Reactivity stays exactly the same for all alkali metals",
            "Reactivity drops to zero at potassium",
        ],
        "Extra energy shells increase atomic radius and shielding, making the single valence electron easier to lose down Group 1.",
        "Compare how vigorously lithium, sodium, and potassium react with water."
    ))
    qs.append(make_mcq(
        "MEDIUM", 2,
        "Chlorine has electron configuration 2.8.7. What is its valency and what ion does it form?",
        "Valency 1; forms Cl^- ion",
        ["Valency 7; forms Cl^7+ ion", "Valency 1; forms Cl^+ ion", "Valency 2; forms Cl^2- ion"],
        "Chlorine needs 1 electron to complete its outer octet (2.8.8), so its valency is 1 and it forms Cl^-.",
        "Non-metals in Group 7 gain 1 electron to reach 8 outer electrons."
    ))
    qs.append(make_scenario(
        "MEDIUM", 1,
        "In a Kisumu Grade 9 chemistry lab, learners test three elements: P (2.8.1), Q (2.8.7), and R (2.8.8). They need to predict which two will react vigorously to form an ionic salt like table salt.",
        "Which two elements react vigorously together and what type of bond forms?",
        "P and Q form an ionic bond by transferring one electron from P to Q",
        [
            "Q and R form an ionic bond because R has 8 outer electrons",
            "P and R form a covalent bond by sharing electrons",
            "None of them can react with each other",
        ],
        "P (sodium, 2.8.1) readily donates 1 electron to Q (chlorine, 2.8.7), forming ionic NaCl; R (argon) is inert.",
        "Look for a Group 1 metal and a Group 7 non-metal."
    ))
    qs.append(make_scenario(
        "MEDIUM", 0,
        "A Kenyan mineral lab analyses two samples of carbon found in a Rift Valley fossil: Carbon-12 (6 protons, 6 neutrons) and Carbon-14 (6 protons, 8 neutrons).",
        "What are Carbon-12 and Carbon-14 called?",
        "Isotopes of carbon", ["Allotropes of carbon", "Isomers of carbon", "Ions of carbon"],
        "Isotopes are atoms of the same element with the same atomic number (protons) but different mass numbers (neutrons).",
        "Same protons, different neutrons = ____."
    ))
    qs.append(make_tf(
        "MEDIUM", 2,
        "True or False: In Group 7 (Halogens), fluorine (2.7) is MORE reactive than chlorine (2.8.7).",
        True,
        "Fluorine has a smaller atomic radius, so its nucleus attracts an incoming electron more strongly than chlorine's nucleus.",
        "Reactivity of non-metals decreases down Group 7."
    ))
    n15 = 39 - 19
    qs.append(make_num(
        "MEDIUM", 0,
        "Potassium (K) has atomic number 19 and mass number 39. Enter the number of neutrons in a potassium-39 atom.",
        "Number of neutrons = ____",
        [str(n15)],
        f"Neutrons = Mass number - Atomic number = 39 - 19 = {n15}.",
        "Compute 39 minus 19."
    ))
    qs.append(make_matching(
        "MEDIUM", 1,
        "Match each element's electron configuration to its Periodic Table family.",
        [
            ("2.8.1 (Sodium)", "Group 1 Alkali Metal"),
            ("2.8.2 (Magnesium)", "Group 2 Alkaline Earth Metal"),
            ("2.8.7 (Chlorine)", "Group 7 Halogen"),
            ("2.8.8 (Argon)", "Group 8 Noble Gas"),
        ],
        "The number of outer-shell electrons directly identifies each element's chemical family.",
        "Look at the final digit of each electron configuration."
    ))
    # 4 HARD
    qs.append(make_scenario(
        "HARD", 2,
        "An element Y has atomic number 13 and reacts with oxygen (atomic number 8) to form a protective oxide layer on Kenyan Sufuria cooking pots.",
        "Using their valencies, what is the chemical formula of the oxide of Y?",
        "Y2O3 (Al2O3)", ["YO", "Y3O2", "YO2"],
        "Y (aluminium, 2.8.3) has valency 3 and oxygen (2.6) has valency 2. Swapping valencies gives Y2O3 (Al2O3).",
        "Find the valencies of 2.8.3 and 2.6, then cross-over to balance charges."
    ))
    qs.append(make_fill(
        "HARD", 0,
        "Complete the electron count of a magnesium ion Mg^2+.",
        "When a neutral magnesium atom (atomic number 12) forms a Mg^2+ ion, it has ____ electrons remaining.",
        ["10"],
        "A neutral Mg atom has 12 electrons; losing 2 outer electrons to form Mg^2+ leaves 12 - 2 = 10 electrons (2.8).",
        "A +2 charge means the atom lost 2 negatively charged electrons."
    ))
    # Phosphide ion P^3- from P (atomic number 15) has 18 electrons
    e19 = 15 + 3
    qs.append(make_num(
        "HARD", 1,
        "Phosphorus has atomic number 15 (configuration 2.8.5). How many total electrons are in a phosphide ion P^3-?",
        "Total electrons in P^3- = ____",
        [str(e19)],
        f"A neutral phosphorus atom has 15 electrons; gaining 3 electrons to complete its octet gives 15 + 3 = {e19} electrons (2.8.8).",
        "Add 3 gained electrons to phosphorus's 15 electrons."
    ))
    qs.append(make_ordering(
        "HARD", 2,
        "Arrange these Period 3 elements in order from MOST metallic (left of period) to MOST non-metallic (right of period).",
        ["Sodium (2.8.1)", "Magnesium (2.8.2)", "Silicon (2.8.4)", "Chlorine (2.8.7)"],
        "Across Period 3 from left to right, elements transition from reactive metals (Na, Mg) through metalloid (Si) to reactive non-metal (Cl).",
        "Order by increasing number of outer electrons (Group 1 -> 2 -> 4 -> 7)."
    ))
    return qs


def build_sci_chem_02() -> list[dict[str, Any]]:
    """Chemical Equations, Acids, Salts and Water Hardness."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    qs.append(make_mcq(
        "EASY", 1,
        "What are the two products of a neutralisation reaction between an acid and a base?",
        "A salt and water", ["Hydrogen gas and oxygen gas", "Carbon dioxide and soap", "An alkali and a metal"],
        "Acid + Base -> Salt + Water is the universal equation for neutralisation.",
        "Think of HCl + NaOH -> NaCl + H2O."
    ))
    qs.append(make_mcq(
        "EASY", 0,
        "Which coefficient balances the equation: ___ Mg + O2 -> 2 MgO?",
        "2", ["1", "3", "4"],
        "There are 2 Mg atoms on the right (2 MgO), so placing 2 in front of Mg balances both Mg and O.",
        "Count magnesium atoms on the right-hand side."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "Which dissolved metal ions are the main cause of water hardness in Kenyan borehole water?",
        "Calcium (Ca^2+) and Magnesium (Mg^2+) ions",
        ["Sodium (Na^+) and Potassium (K^+) ions", "Chloride (Cl^-) and Nitrate (NO3^-) ions", "Hydrogen (H^+) and Hydroxide (OH^-) ions"],
        "Dissolved Ca^2+ and Mg^2+ ions react with soap to form insoluble scum, causing water hardness.",
        "Look for the two Group 2 divalent metal ions."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "Which simple household method removes TEMPORARY water hardness?",
        "Boiling the water", ["Filtering through clean sand", "Freezing the water", "Adding table salt (NaCl)"],
        "Boiling decomposes soluble calcium hydrogencarbonate into insoluble calcium carbonate (limescale), removing temporary hardness.",
        "Heat breaks down hydrogencarbonate salts."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "Which salt is formed when hydrochloric acid (HCl) neutralises sodium hydroxide (NaOH)?",
        "Sodium chloride (NaCl)", ["Sodium sulphate (Na2SO4)", "Sodium nitrate (NaNO3)", "Calcium chloride (CaCl2)"],
        "HCl + NaOH -> NaCl + H2O; hydrochloric acid always produces chloride salts.",
        "Hydrochloric acid forms 'chloride' salts."
    ))
    qs.append(make_tf(
        "EASY", 0,
        "True or False: When balancing a chemical equation, you should change the coefficients in front of formulas, NEVER the subscripts inside formulas.",
        True,
        "Changing subscripts alters the chemical identity of a substance (e.g., H2O vs H2O2); only coefficients may be adjusted.",
        "Can you turn H2O into H2O2 just to balance oxygen?"
    ))
    qs.append(make_tf(
        "EASY", 2,
        "True or False: Hard water forms an abundant lather easily with ordinary bar soap and leaves no scum.",
        False,
        "Hard water wastes soap by forming insoluble grey scum before any lather can appear.",
        "Think about washing clothes with salty borehole water vs rainwater."
    ))
    qs.append(make_fill(
        "EASY", 1,
        "Complete the word equation for neutralisation.",
        "Sulphuric acid + Potassium hydroxide -> Potassium ____ + Water.",
        ["sulphate", "sulfate", "Sulphate"],
        "Sulphuric acid (H2SO4) reacts with bases to form sulphate salts.",
        "Sulphuric acid always forms ____ salts."
    ))
    # 8 MEDIUM
    qs.append(make_mcq(
        "MEDIUM", 0,
        "Which balanced symbol equation correctly represents the reaction between zinc and dilute hydrochloric acid?",
        "Zn + 2HCl -> ZnCl2 + H2",
        ["Zn + HCl -> ZnCl + H2", "2Zn + HCl -> Zn2Cl + H2", "Zn + 2HCl -> ZnCl2 + 2H2"],
        "1 Zn, 2 H, and 2 Cl appear on both sides of Zn + 2HCl -> ZnCl2 + H2.",
        "Count Zn, H, and Cl atoms on both sides."
    ))
    qs.append(make_mcq(
        "MEDIUM", 2,
        "Why does boiling NOT remove PERMANENT water hardness?",
        "Permanent hardness is caused by dissolved sulphates or chlorides of Ca^2+ and Mg^2+, which do not decompose on boiling",
        [
            "Permanent hard water cannot reach 100 degrees Celsius",
            "Boiling adds more calcium ions from the air",
            "Permanent hardness is caused only by floating mud",
        ],
        "Calcium sulphate (CaSO4) and magnesium sulphate (MgSO4) remain dissolved even after boiling, requiring washing soda or ion exchange.",
        "Distinguish hydrogencarbonates (temporary) from sulphates/chlorides (permanent)."
    ))
    qs.append(make_mcq(
        "MEDIUM", 2,
        "How does adding washing soda (sodium carbonate, Na2CO3) soften permanent hard water?",
        "Carbonate ions precipitate Ca^2+ and Mg^2+ out of solution as insoluble CaCO3 and MgCO3",
        [
            "It evaporates all the water into steam",
            "It turns calcium into sodium by nuclear reaction",
            "It increases the acidity of the water to pH 1",
        ],
        "Ca^2+(aq) + CO3^2-(aq) -> CaCO3(s) removes hardness-causing ions as a solid precipitate.",
        "Think of precipitating calcium as insoluble calcium carbonate."
    ))
    qs.append(make_scenario(
        "MEDIUM", 1,
        "A farmer in Kericho tests his tea farm soil and finds it is too acidic (pH 4.2) for maize intercropping. An agronomist advises applying agricultural lime (calcium hydroxide, Ca(OH)2).",
        "What type of chemical reaction occurs when agricultural lime treats acidic soil?",
        "Neutralisation", ["Combustion", "Fermentation", "Thermal decomposition"],
        "Calcium hydroxide is a base that neutralises excess hydrogen ions (acid) in the soil, raising the pH.",
        "Base + Acid = ____."
    ))
    qs.append(make_scenario(
        "MEDIUM", 2,
        "A hotel in Naivasha uses borehole water high in dissolved Ca(HCO3)2. After six months, the electric kettles have thick white fur (limescale) coating the heating elements.",
        "What chemical compound forms the white limescale and why is it a problem?",
        "Insoluble calcium carbonate (CaCO3), which insulates heating elements and wastes electricity",
        [
            "Soluble sodium chloride (NaCl), which makes tea taste sweet",
            "Pure calcium metal, which conducts extra heat",
            "Liquid carbon dioxide, which cools the kettle",
        ],
        "Heating Ca(HCO3)2(aq) -> CaCO3(s) + H2O(l) + CO2(g). The solid CaCO3 coat slows heat transfer and increases power bills.",
        "Recall what precipitates when temporary hard water is boiled."
    ))
    qs.append(make_tf(
        "MEDIUM", 2,
        "True or False: One benefit of drinking moderately hard water is that dissolved calcium ions help build strong bones and teeth.",
        True,
        "Dietary calcium from hard water supports bone and dental health, and hard water can also reduce lead leaching from old pipes.",
        "What mineral in hard water is also found in milk for strong bones?"
    ))
    # Balance: _ Al + _ O2 -> _ Al2O3 => 4 Al + 3 O2 -> 2 Al2O3; sum of coefficients = 4+3+2 = 9
    coeff_sum = 4 + 3 + 2
    qs.append(make_num(
        "MEDIUM", 0,
        "Balance the equation using the smallest whole-number coefficients: a Al + b O2 -> c Al2O3. What is the sum (a + b + c)?",
        "a + b + c = ____",
        [str(coeff_sum)],
        f"The balanced equation is 4 Al + 3 O2 -> 2 Al2O3, so a + b + c = 4 + 3 + 2 = {coeff_sum}.",
        "Balance oxygen atoms first (LCM of 2 and 3 is 6), then balance aluminium."
    ))
    qs.append(make_matching(
        "MEDIUM", 2,
        "Match each water-softening method to how it works.",
        [
            ("Boiling", "Decomposes temporary hardness (hydrogencarbonates) only"),
            ("Adding washing soda (Na2CO3)", "Precipitates Ca^2+ and Mg^2+ as insoluble carbonates"),
            ("Ion-exchange resin", "Swaps Ca^2+ and Mg^2+ ions for Na^+ ions"),
            ("Distillation", "Evaporates and condenses pure water, removing all dissolved salts"),
        ],
        "Boiling removes only temporary hardness, whereas washing soda, ion exchange, and distillation remove both types.",
        "Identify which method works only on temporary hardness vs both."
    ))
    # 4 HARD
    qs.append(make_scenario(
        "HARD", 0,
        "In a chemistry practical at a Nairobi school, learners react calcium carbonate (marble chips) with dilute nitric acid: CaCO3 + 2HNO3 -> Ca(NO3)2 + H2O + CO2.",
        "How many total oxygen atoms appear on EACH side of this balanced equation?",
        "9", ["6", "7", "12"],
        "Left side: 3 (in CaCO3) + 2 x 3 (in 2HNO3) = 9. Right side: 6 (in Ca(NO3)2) + 1 (in H2O) + 2 (in CO2) = 9.",
        "Count oxygen atoms carefully in every formula, remembering to multiply by coefficients and brackets."
    ))
    qs.append(make_fill(
        "HARD", 1,
        "Complete the balanced symbol equation for neutralising sulphuric acid with sodium hydroxide.",
        "H2SO4 + ____ NaOH -> Na2SO4 + 2 H2O.",
        ["2"],
        "Two NaOH molecules provide 2 Na^+ ions and 2 OH^- ions to neutralise both H^+ ions of H2SO4.",
        "Count the sodium (Na) atoms in Na2SO4."
    ))
    # Balance: _ Fe + _ Cl2 -> _ FeCl3 => 2 Fe + 3 Cl2 -> 2 FeCl3; ask coefficient of Cl2 = 3
    qs.append(make_num(
        "HARD", 0,
        "In the balanced chemical equation a Fe + b Cl2 -> c FeCl3 (using smallest whole numbers), what is the coefficient b in front of Cl2?",
        "Coefficient of Cl2 = ____",
        ["3"],
        "2 Fe + 3 Cl2 -> 2 FeCl3 has 2 Fe and 6 Cl on each side, so b = 3.",
        "Balance chlorine atoms using the LCM of 2 and 3, which is 6."
    ))
    qs.append(make_ordering(
        "HARD", 1,
        "Order the laboratory steps to prepare pure, dry sodium chloride crystals by neutralisation (titration).",
        [
            "Measure a fixed volume of NaOH into a conical flask and add indicator",
            "Titrate with dilute HCl from a burette until the exact neutral endpoint is reached",
            "Repeat without indicator using the exact recorded volumes of acid and alkali",
            "Evaporate the resulting salt solution gently to crystallisation and dry the crystals",
        ],
        "Repeating without indicator yields a pure salt solution free of dye before crystallisation.",
        "First find the exact volume with indicator, then repeat without indicator before evaporating."
    ))
    return qs


def build_sci_bio_01() -> list[dict[str, Any]]:
    """Photosynthesis, Digestion and Human Nutrition."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "What is the correct word equation for photosynthesis?",
            "Carbon dioxide + Water -> Glucose + Oxygen (in the presence of light and chlorophyll)",
            [
                "Glucose + Oxygen -> Carbon dioxide + Water",
                "Carbon dioxide + Oxygen -> Starch + Water",
                "Water + Nitrogen -> Protein + Oxygen",
            ],
            "Green plants use light energy absorbed by chlorophyll to convert CO2 and water into glucose and oxygen.",
            "Plants take in CO2 and water and release oxygen."
        ),
        make_mcq(
            "EASY", 1,
            "Which digestive enzyme breaks down starch into maltose in the mouth and small intestine?",
            "Amylase", ["Protease", "Lipase", "Bile"],
            "Salivary and pancreatic amylase hydrolyse starch into maltose.",
            "Think of 'amyl-' (starch) + '-ase' (enzyme)."
        ),
        make_mcq(
            "EASY", 1,
            "What are the end-products of fat (lipid) digestion by the enzyme lipase?",
            "Fatty acids and glycerol", ["Amino acids", "Glucose and fructose", "Maltose and sucrose"],
            "Lipase breaks down emulsified lipids into fatty acids and glycerol for absorption.",
            "Remember the two building blocks of a lipid molecule."
        ),
        make_mcq(
            "EASY", 2,
            "What is the primary role of villi lining the inner wall of the human small intestine (ileum)?",
            "To greatly increase the surface area for rapid absorption of digested food",
            [
                "To grind solid food mechanically like teeth",
                "To produce hydrochloric acid to kill bacteria",
                "To store undigested waste before egestion",
            ],
            "Millions of finger-like villi (and microvilli) create an enormous absorptive surface area richly supplied with blood capillaries and lacteals.",
            "Think about why the ileum wall is folded into tiny finger-like projections."
        ),
        make_mcq(
            "EASY", 2,
            "Why are plant leaves typically broad and thin?",
            "To maximise light absorption and keep diffusion distances short for carbon dioxide",
            [
                "To prevent any sunlight from entering the leaf",
                "To store large quantities of heavy soil",
                "To stop oxygen from leaving the leaf",
            ],
            "A broad lamina captures maximum sunlight, while thinness lets CO2 diffuse rapidly to palisade mesophyll cells.",
            "Relate shape directly to capturing light and gas diffusion."
        ),
        make_tf(
            "EASY", 1,
            "True or False: Protease enzymes (such as pepsin and trypsin) break down proteins into amino acids.",
            True,
            "Proteases digest complex protein chains into smaller peptides and ultimately soluble amino acids.",
            "Protease acts on proteins."
        ),
        make_tf(
            "EASY", 0,
            "True or False: Chlorophyll is the green pigment inside chloroplasts that traps light energy for photosynthesis.",
            True,
            "Chlorophyll absorbs mainly red and blue light wavelengths to power the light-dependent reactions of photosynthesis.",
            "What gives leaves their green colour and captures sunlight?"
        ),
        make_fill(
            "EASY", 0,
            "Complete the balanced symbol equation for photosynthesis.",
            "6CO2 + 6H2O -> ____ + 6O2.",
            ["C6H12O6"],
            "Six carbon dioxide and six water molecules yield one glucose molecule (C6H12O6) and six oxygen molecules.",
            "Write the chemical formula for glucose."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "On a cool, bright sunny morning in a Kiambu greenhouse, increasing carbon dioxide concentration initially increases the rate of photosynthesis until it levels off. What does the flat plateau indicate?",
            "Another factor such as light intensity or temperature has become the limiting factor",
            [
                "The plants have stopped needing water completely",
                "Chlorophyll has turned into starch",
                "Carbon dioxide has become toxic at low levels",
            ],
            "When raising one factor no longer increases the rate, a different factor is limiting photosynthesis.",
            "Recall the concept of limiting factors."
        ),
        make_mcq(
            "MEDIUM", 1,
            "What is the role of bile, produced by the liver and stored in the gall bladder, in digestion?",
            "It neutralises stomach acid and emulsifies fats into tiny droplets to increase surface area for lipase",
            [
                "It directly digests proteins into amino acids",
                "It converts glucose into starch in the stomach",
                "It absorbs water in the large intestine",
            ],
            "Bile contains no enzymes; instead, its alkaline salts neutralise chyme and emulsify large fat globules into droplets.",
            "Does bile contain enzymes, or does it physically break up fat droplets?"
        ),
        make_mcq(
            "MEDIUM", 2,
            "Why does the palisade mesophyll layer sit near the upper surface of a leaf?",
            "Its tightly packed, chloroplast-rich cells intercept maximum sunlight passing through the transparent upper epidermis",
            [
                "To block water from reaching the xylem",
                "To trap dust particles from the wind",
                "Because stomata are only found on the upper surface",
            ],
            "Vertical, closely packed palisade cells packed with chloroplasts capture light efficiently near the sunlit upper leaf surface.",
            "Where does most sunlight strike a leaf?"
        ),
        make_scenario(
            "MEDIUM", 0,
            "In a Grade 9 practical in Nakuru, a learner covers half of a destarched potted maize leaf with black aluminium foil, places it in sunlight for 5 hours, then boils it in ethanol and adds iodine solution.",
            "What colour changes confirm that light is necessary for photosynthesis?",
            "The uncovered half turns blue-black while the foil-covered half remains brown/yellow",
            [
                "Both halves turn brick-red immediately",
                "The foil-covered half turns blue-black while the uncovered half stays brown",
                "Both halves stay completely colourless",
            ],
            "Iodine turns blue-black in the presence of starch (made only in the sunlit half) and stays brown where no starch formed.",
            "Recall the iodine test for starch."
        ),
        make_scenario(
            "MEDIUM", 1,
            "A nutritionist in Eldoret reviews a meal of ugali (maize meal), sukuma wiki, and fried omena (silver cyprinid fish). A student asks where each macronutrient begins chemical digestion.",
            "Where do starch (in ugali) and protein (in omena) FIRST begin chemical digestion?",
            "Starch in the mouth (salivary amylase); protein in the stomach (pepsin)",
            [
                "Both starch and protein begin chemical digestion in the mouth",
                "Starch in the stomach; protein in the large intestine",
                "Both begin chemical digestion in the oesophagus",
            ],
            "Salivary amylase starts starch digestion in the mouth, while pepsin in acidic gastric juice begins protein digestion in the stomach.",
            "Match each enzyme to the first organ that secretes it."
        ),
        make_tf(
            "MEDIUM", 2,
            "True or False: Each intestinal villus has a one-cell-thick epithelium to provide a very short diffusion distance for absorbed nutrients.",
            True,
            "Thin one-cell-thick walls allow glucose and amino acids to diffuse rapidly into capillaries and fatty acids into lacteals.",
            "Does a thin wall speed up or slow down diffusion?"
        ),
        make_fill(
            "MEDIUM", 2,
            "Name the tiny pores on the underside of a leaf that regulate gas exchange.",
            "Carbon dioxide enters a leaf and oxygen exits mainly through tiny pores called ____, controlled by guard cells.",
            ["stomata", "Stomata"],
            "Guard cells open and close stomata to balance carbon dioxide intake with water-vapour conservation.",
            "Singular: stoma; plural: ____."
        ),
        make_matching(
            "MEDIUM", 1,
            "Match each digestive enzyme to its substrate and final product.",
            [
                ("Amylase", "Starch -> Maltose"),
                ("Maltase", "Maltose -> Glucose"),
                ("Protease (pepsin/trypsin)", "Proteins -> Amino acids"),
                ("Lipase", "Lipids (fats) -> Fatty acids and glycerol"),
            ],
            "Each enzyme is substrate-specific, breaking large insoluble food molecules into small soluble ones.",
            "Check the prefix of each enzyme name."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 0,
            "A biology class in Kisumu places aquatic Elodea weed under a lamp at 10 cm, 20 cm, and 40 cm distances and counts oxygen bubbles per minute. At 10 cm they count 48 bubbles/min; at 20 cm they count 12 bubbles/min.",
            "Why did doubling the distance from 10 cm to 20 cm reduce the bubble rate to one-quarter (48 -> 12)?",
            "Light intensity follows the inverse-square law (1 / d^2), so doubling distance reduces light intensity by a factor of 4",
            [
                "The plant ran out of chloroplasts at 20 cm",
                "Water froze between 10 cm and 20 cm",
                "Oxygen bubbles shrink by half every 10 cm",
            ],
            "Because light spreads over an area proportional to d^2, doubling distance reduces light intensity to 1/4, lowering the photosynthetic rate proportionally when light is limiting.",
            "Compare 48 / 12 = 4 with 2^2 = 4."
        ),
        make_fill(
            "HARD", 2,
            "Name the lymphatic vessel inside each villus that absorbs digested fats.",
            "Inside each intestinal villus, fatty acids and glycerol are absorbed into a central lymphatic vessel called a ____.",
            ["lacteal", "Lacteal"],
            "Glucose and amino acids enter blood capillaries, whereas reassembled fats enter the central lacteal.",
            "Starts with 'lact-' (because absorbed fats make its fluid look milky)."
        ),
        make_fill(
            "HARD", 1,
            "Complete the explanation of why pepsin works best in the stomach.",
            "Hydrochloric acid in the stomach kills swallowed bacteria and provides the optimal ____ pH (~2) required by the enzyme pepsin.",
            ["acidic", "low"],
            "Pepsin is adapted to acidic conditions (~pH 2) and would denature in strongly alkaline environments.",
            "What kind of pH is pH 2?"
        ),
        make_ordering(
            "HARD", 1,
            "Order the stages of human nutrition from eating a meal to using nutrients in body cells.",
            [
                "Ingestion (taking food into the mouth)",
                "Digestion (mechanical and enzymatic breakdown into soluble molecules)",
                "Absorption (movement of soluble nutrients across villi into blood/lymph)",
                "Assimilation (use of absorbed nutrients by body cells for energy and growth)",
            ],
            "Food must be ingested, digested into soluble monomers, absorbed across the ileum, and finally assimilated by cells.",
            "Follow food from the mouth to the ileum and finally into body cells."
        ),
    ]


def build_sci_bio_02() -> list[dict[str, Any]]:
    """Ecosystems, Food Webs and Conservation."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "In a Maasai Mara food chain (Grass -> Zebra -> Lion), which trophic level does the zebra occupy?",
            "Primary consumer (herbivore)", ["Producer", "Secondary consumer", "Decomposer"],
            "Grass is the producer; the zebra eats the producer directly, making it a primary consumer.",
            "First consumer after the plant producer = ____ consumer."
        ),
        make_mcq(
            "EASY", 0,
            "What do the arrows in a food chain or food web represent?",
            "The direction of energy flow from the organism being eaten to the consumer",
            [
                "Which animal runs faster",
                "The direction of water flow in a river",
                "The size of the organisms from largest to smallest",
            ],
            "An arrow A -> B means 'energy passes from A to B' (B eats A).",
            "Arrows point into the mouth/stomach of the consumer."
        ),
        make_mcq(
            "EASY", 1,
            "Which of the following is an ABIOTIC (non-living) factor in a Kenyan savanna ecosystem?",
            "Annual rainfall and temperature", ["Acacia trees", "Lions and hyenas", "Soil bacteria"],
            "Abiotic factors are non-living physical and chemical conditions such as rainfall, temperature, light, and soil pH.",
            "The prefix 'a-' means 'without' (non-living)."
        ),
        make_mcq(
            "EASY", 0,
            "Which group of organisms recycles dead organic matter back into mineral nutrients in the soil?",
            "Decomposers (fungi and bacteria)", ["Apex predators", "Herbivores", "Pollinators"],
            "Decomposers break down dead plants and animals, returning nitrates and minerals to the soil for producers.",
            "Think of what breaks down fallen leaves and dead organisms."
        ),
        make_mcq(
            "EASY", 2,
            "Which Kenyan conservation agency is primarily mandated to protect wildlife in national parks and reserves?",
            "Kenya Wildlife Service (KWS)", ["Kenya Revenue Authority (KRA)", "Kenya Railways", "Communications Authority"],
            "KWS manages Kenya's national parks, anti-poaching patrols, and wildlife conservation programmes.",
            "Look for the agency with 'Wildlife' in its name."
        ),
        make_tf(
            "EASY", 0,
            "True or False: Roughly 90% of energy is lost at each trophic level (mainly as heat from respiration), leaving only about 10% for the next level.",
            True,
            "Because only ~10% of energy transfers to the next trophic level, food chains rarely exceed 4 or 5 links.",
            "Recall the 10% energy transfer rule."
        ),
        make_tf(
            "EASY", 2,
            "True or False: Draining Kenyan wetlands such as Yala Swamp can harm biodiversity and worsen downstream flooding.",
            True,
            "Wetlands act as natural sponges that filter water, recharge aquifers, buffer floods, and shelter diverse species.",
            "Consider the ecological services wetlands provide."
        ),
        make_fill(
            "EASY", 0,
            "Complete the ecology term for interconnected food chains.",
            "A network of many interconnected food chains within an ecosystem is called a food ____.",
            ["web", "Web"],
            "Food webs show realistic feeding relationships where most organisms eat and are eaten by multiple species.",
            "Like a spider's ____."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "If grass in a Tsavo ecosystem captures 10,000 kJ of energy, approximately how much energy is available to lions at the third trophic level (Grass -> Impala -> Lion) using the 10% rule?",
            "100 kJ", ["1,000 kJ", "10 kJ", "5,000 kJ"],
            "Grass (10,000 kJ) -> Impala (10% = 1,000 kJ) -> Lion (10% = 100 kJ).",
            "Multiply by 0.10 twice: once to Impala, once to Lion."
        ),
        make_mcq(
            "MEDIUM", 1,
            "How does periodic dry-season drought (an abiotic factor) affect biotic populations in Amboseli National Park?",
            "Reduced grass growth lowers herbivore populations, which subsequently limits food for predators",
            [
                "It causes herbivores to turn into producers",
                "It increases wetland fish populations immediately",
                "It has zero effect on any living organism",
            ],
            "Abiotic water scarcity reduces primary productivity, rippling upward through every trophic level.",
            "Trace the effect from water -> plants -> herbivores -> carnivores."
        ),
        make_mcq(
            "MEDIUM", 2,
            "Why is community-based conservation (such as wildlife conservancies in Laikipia and Samburu) effective in Kenya?",
            "Local communities share tourism revenue and grazing management, giving residents a direct stake in protecting wildlife",
            [
                "It removes all local people from their ancestral land without compensation",
                "It replaces all wild animals with imported pets",
                "It encourages unregulated charcoal burning",
            ],
            "When communities benefit economically from healthy ecosystems, human-wildlife conflict drops and poaching declines.",
            "Think about how aligning community livelihoods with conservation builds stewardship."
        ),
        make_scenario(
            "MEDIUM", 0,
            "In a Lake Naivasha wetland food web: Algae -> Tilapia -> Fish Eagle, and Algae -> Crayfish -> Heron. Invasive water hyacinth suddenly forms a thick mat blocking sunlight from reaching the water.",
            "What is the MOST likely immediate ecological impact?",
            "Algae photosynthesis drops sharply, reducing oxygen and food for tilapia, crayfish, and top birds",
            [
                "Algae multiply tenfold because they prefer complete darkness",
                "Fish eagles switch to eating water hyacinth directly",
                "Dissolved oxygen in the lake rises dramatically",
            ],
            "Blocking sunlight starves underwater producers (algae) and decomposing mats deplete dissolved oxygen, harming the entire food web.",
            "Start with what happens to the producer (algae) when sunlight is blocked."
        ),
        make_scenario(
            "MEDIUM", 2,
            "Runoff carrying excess chemical fertilisers from farms enters a river flowing into Lake Victoria, causing rapid algal blooms that later die and decay.",
            "What is this environmental process called, and why does it kill fish?",
            "Eutrophication; decomposing bacteria consume dissolved oxygen, suffocating fish",
            [
                "Photosynthesis; algae produce too much oxygen for fish",
                "Afforestation; tree roots block the river",
                "Biomagnification; fertilisers turn directly into plastic",
            ],
            "Nutrient enrichment triggers algal blooms; when algae die, aerobic bacteria multiply and deplete dissolved oxygen (hypoxia).",
            "Recall the term for nutrient pollution leading to oxygen depletion."
        ),
        make_tf(
            "MEDIUM", 1,
            "True or False: Predation, competition, and parasitism are all examples of BIOTIC factors in an ecosystem.",
            True,
            "Biotic factors are interactions involving living organisms, such as predators, competitors, pathogens, and pollinators.",
            "Are predators, competitors, and parasites living things?"
        ),
        make_fill(
            "MEDIUM", 2,
            "Complete the conservation term for planting trees where forests were previously cleared.",
            "Restoring tree cover on previously deforested land in the Mau Forest Complex is called ____.",
            ["reforestation", "Reforestation"],
            "Reforestation replants trees in cleared forest areas, whereas afforestation establishes new forests on land that was not recently forested.",
            "'Re-' means doing again."
        ),
        make_matching(
            "MEDIUM", 1,
            "Match each ecological interaction to a Kenyan ecosystem example.",
            [
                ("Mutualism", "Oxpecker birds eating ticks off a buffalo's back"),
                ("Parasitism", "Ticks feeding on the blood of cattle in Narok"),
                ("Predation", "A cheetah hunting a Thomson's gazelle in Maasai Mara"),
                ("Competition", "Lions and spotted hyenas contesting the same wildebeest carcass"),
            ],
            "Ecological relationships shape population sizes and adaptations across Kenya's ecosystems.",
            "Identify who benefits and who is harmed in each interaction."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 0,
            "A persistent pesticide washes into a Rift Valley lake at 0.01 ppm in water. Plankton accumulate 0.1 ppm, small fish 1.5 ppm, and fish-eating pelicans 25 ppm.",
            "What ecological phenomenon explains the sharply rising concentration at higher trophic levels?",
            "Biomagnification (bioaccumulation up the food chain)",
            ["Eutrophication", "Ecological succession", "Nitrogen fixation"],
            "Non-biodegradable toxins cannot be excreted easily, so their concentration multiplies at each successive trophic level.",
            "Think of toxins being 'magnified' as you climb the food chain."
        ),
        make_fill(
            "HARD", 0,
            "Complete the explanation of why pyramids of energy are ALWAYS upright.",
            "A pyramid of ____ can never be inverted because energy is continuously lost as heat at every trophic level.",
            ["energy", "Energy"],
            "While pyramids of numbers (e.g. one acacia tree feeding thousands of caterpillars) can be inverted, pyramids of energy are always upright.",
            "Compare pyramids of numbers, biomass, and ____."
        ),
        make_fill(
            "HARD", 2,
            "Complete the biodiversity term for a species found naturally ONLY in one specific geographic region.",
            "The Sokoke scops owl, found only in Kenya's Arabuko-Sokoke Forest and a tiny area of Tanzania, is described as an ____ species.",
            ["endemic", "Endemic"],
            "Endemic species occur naturally nowhere else on Earth, making habitat protection vital to prevent global extinction.",
            "Starts with 'end-'."
        ),
        make_ordering(
            "HARD", 0,
            "Arrange these organisms from a Kenyan savanna ecosystem from the LOWEST trophic level (producer) to the HIGHEST trophic level (apex predator).",
            [
                "Star grass (Producer)",
                "Locust (Primary consumer)",
                "Helmeted guineafowl (Secondary consumer)",
                "Martial eagle (Tertiary / apex predator)",
            ],
            "Energy flows from photosynthetic producers through herbivores and omnivores/insectivores to apex predators.",
            "Start with the plant and move step-by-step up the feeding chain."
        ),
    ]


def build_sci_phys_01() -> list[dict[str, Any]]:
    """Work, Power, Energy Conservation and Simple Machines."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    w1 = 40 * 5
    qs.append(make_mcq(
        "EASY", 0,
        "A student pushes a wheelbarrow with a horizontal force of 40 N over a distance of 5 m. How much work is done?",
        f"{w1} J", ["8 J", "45 J", "100 J"],
        f"Work done W = Force x distance = 40 N x 5 m = {w1} J.",
        "Use W = F x d."
    ))
    p2 = 600 // 10
    qs.append(make_mcq(
        "EASY", 0,
        "A small water pump in Machakos does 600 J of work in 10 seconds. Calculate its power output.",
        f"{p2} W", ["6,000 W", "610 W", "6 W"],
        f"Power P = Work / time = 600 J / 10 s = {p2} W.",
        "Divide work in joules by time in seconds."
    ))
    gpe3 = 5 * 10 * 4
    qs.append(make_mcq(
        "EASY", 0,
        "Calculate the gravitational potential energy gained by a 5 kg sack of beans lifted 4 m onto a lorry (take g = 10 N/kg).",
        f"{gpe3} J", ["20 J", "90 J", "500 J"],
        f"GPE = mgh = 5 x 10 x 4 = {gpe3} J.",
        "Use GPE = m x g x h."
    ))
    ma4 = 300 // 60
    qs.append(make_mcq(
        "EASY", 1,
        "A lever lifts a 300 N stone using an effort of 60 N. What is its Mechanical Advantage (MA)?",
        f"{ma4}", ["0.2", "240", "18,000"],
        f"Mechanical Advantage = Load / Effort = 300 N / 60 N = {ma4}.",
        "MA = Load divided by Effort."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "In a Kenyan solar photovoltaic (PV) panel on a school roof, what main energy transformation takes place?",
        "Light (solar) energy -> Electrical energy",
        ["Electrical energy -> Sound energy", "Chemical energy -> Kinetic energy", "Nuclear energy -> Light energy"],
        "Photovoltaic cells convert sunlight directly into direct-current electrical energy.",
        "What goes into a solar panel and what comes out?"
    ))
    qs.append(make_tf(
        "EASY", 2,
        "True or False: According to the Law of Conservation of Energy, energy can neither be created nor destroyed, only transformed from one form to another.",
        True,
        "Total energy in a closed system stays constant, though some may disperse as thermal energy (heat).",
        "Recall the fundamental energy conservation law."
    ))
    qs.append(make_tf(
        "EASY", 1,
        "True or False: A real simple machine can have an efficiency greater than 100%.",
        False,
        "Because of friction and the weight of moving parts, useful work output is always less than work input, so efficiency is always below 100%.",
        "Can a machine give out more energy than you put in?"
    ))
    qs.append(make_fill(
        "EASY", 0,
        "Complete the SI unit for power.",
        "The SI unit of power, equal to one joule per second (1 J/s), is the ____.",
        ["watt", "Watt", "W"],
        "Power is measured in watts (W), named after James Watt.",
        "Starts with 'W' (also printed on light bulbs)."
    ))
    # 8 MEDIUM
    # Efficiency = (MA / VR) * 100%; MA = 4, VR = 5 => 80%
    eff9 = round((4 / 5) * 100)
    qs.append(make_mcq(
        "MEDIUM", 1,
        "A block-and-tackle pulley system at a Mombasa workshop has a Velocity Ratio (VR) of 5 and a Mechanical Advantage (MA) of 4. Calculate its efficiency.",
        f"{eff9}%", ["125%", "20%", "90%"],
        f"Efficiency = (MA / VR) x 100% = (4 / 5) x 100% = {eff9}%.",
        "Divide MA by VR and multiply by 100%."
    ))
    # Inclined plane VR = length / height = 6 / 1.5 = 4
    vr10 = round(6 / 1.5)
    qs.append(make_mcq(
        "MEDIUM", 1,
        "A ramp 6 m long is used to roll drums of milk onto a platform 1.5 m high. What is the Velocity Ratio (VR) of this inclined plane?",
        f"{vr10}", ["9", "0.25", "4.5"],
        f"For an inclined plane, VR = length of slope / vertical height = 6 / 1.5 = {vr10}.",
        "VR = Effort distance / Load distance."
    ))
    qs.append(make_mcq(
        "MEDIUM", 2,
        "Trace the main energy transformation at Kenya's Seven Forks hydroelectric dams (e.g., Masinga and Gitaru).",
        "Gravitational potential energy -> Kinetic energy -> Electrical energy",
        [
            "Chemical energy -> Light energy -> Sound energy",
            "Electrical energy -> Potential energy -> Heat energy",
            "Nuclear energy -> Kinetic energy -> Chemical energy",
        ],
        "Stored reservoir water has GPE, falling water converts it to kinetic energy turning turbines, and generators produce electricity.",
        "Start with water stored high behind the dam."
    ))
    # Scenario: 60 kg learner runs up 5 m stairs in 6 s (g=10) => W = 3000 J, P = 500 W
    p12 = (60 * 10 * 5) // 6
    qs.append(make_scenario(
        "MEDIUM", 0,
        "During a fitness practical in Eldoret, a 60 kg Grade 9 athlete runs up a stadium staircase of vertical height 5 m in 6 seconds (take g = 10 N/kg).",
        "What average mechanical power does the athlete develop?",
        f"{p12} W", ["3,000 W", "300 W", "180 W"],
        f"Work done against gravity = mgh = 60 x 10 x 5 = 3,000 J. Power = 3,000 / 6 = {p12} W.",
        "Calculate W = mgh first, then divide by 6 seconds."
    ))
    # Scenario: 4-pulley system (VR=4) lifts 600 N load with 200 N effort => MA=3, Eff=75%
    eff13 = round(((600 / 200) / 4) * 100)
    qs.append(make_scenario(
        "MEDIUM", 1,
        "A mechanic in Nakuru uses a 4-pulley block-and-tackle system (Velocity Ratio = 4) to lift a 600 N engine block using an effort of 200 N.",
        "What is the efficiency of the pulley system?",
        f"{eff13}%", ["80%", "67%", "50%"],
        f"MA = Load / Effort = 600 / 200 = 3. Efficiency = (MA / VR) x 100% = (3 / 4) x 100% = {eff13}%.",
        "Find MA = 600 / 200 first, then compute (MA / 4) x 100%."
    ))
    qs.append(make_tf(
        "MEDIUM", 1,
        "True or False: Lubricating the axles of a pulley system with oil reduces friction and increases its efficiency.",
        True,
        "Lubrication reduces energy wasted as heat against friction, raising MA and efficiency (while VR stays unchanged).",
        "Does reducing friction waste less energy?"
    ))
    # Power = 250 W for 20 s => Work = 5,000 J
    w15 = 250 * 20
    qs.append(make_num(
        "MEDIUM", 0,
        "A solar-powered borehole pump operates at a power of 250 W for 20 seconds. How many joules of work does it do?",
        "Work done = ____ J",
        [str(w15)],
        f"Work = Power x time = 250 W x 20 s = {w15} J.",
        "Multiply power in watts by time in seconds."
    ))
    qs.append(make_matching(
        "MEDIUM", 1,
        "Match each simple machine quantity to its formula.",
        [
            ("Work done (W)", "Force x Distance moved in direction of force"),
            ("Power (P)", "Work done / Time taken"),
            ("Mechanical Advantage (MA)", "Load / Effort"),
            ("Efficiency (%)", "(MA / VR) x 100%"),
        ],
        "These four equations govern all Grade 9 work, power, and simple-machine calculations.",
        "Check which ratio compares forces (MA) versus MA to VR (Efficiency)."
    ))
    # 4 HARD
    # Lever: VR=4, Eff=80%, Load=800 N => MA = 0.8*4 = 3.2 => Effort = 800 / 3.2 = 250 N
    eff_f17 = round(800 / (0.8 * 4))
    qs.append(make_scenario(
        "HARD", 1,
        "A Kisumu warehouse hoist has a Velocity Ratio of 4 and an efficiency of 80%. Workers need to lift a 800 N crate of Nile perch.",
        "What effort force must be applied to lift the crate?",
        f"{eff_f17} N", ["200 N", "320 N", "160 N"],
        f"MA = Efficiency x VR = 0.80 x 4 = 3.2. Effort = Load / MA = 800 / 3.2 = {eff_f17} N.",
        "First find MA from Efficiency = (MA / VR) x 100%, then compute Effort = Load / MA."
    ))
    qs.append(make_fill(
        "HARD", 0,
        "Complete the work-done rule when force is perpendicular to motion.",
        "If a porter carries a 200 N sack horizontally at constant height across a level platform, the work done against gravity is ____ J.",
        ["0", "zero"],
        "Because there is no vertical displacement in the direction of the upward lifting force, W = F x 0 = 0 J.",
        "How far vertically did the sack move?"
    ))
    # Hydro: 200 kg/s falls 15 m, g=10, 70% efficiency => P_in = 200*10*15 = 30,000 W; P_out = 21,000 W (21 kW)
    p19 = round(200 * 10 * 15 * 0.70 / 1000)
    qs.append(make_num(
        "HARD", 2,
        "A micro-hydro turbine in Murang'a receives 200 kg of water per second falling 15 m (g = 10 N/kg). If the turbine-generator is 70% efficient, calculate its electrical power output in kilowatts (kW).",
        "Electrical power output = ____ kW",
        [str(p19)],
        f"Input power = mgh/t = 200 x 10 x 15 = 30,000 W = 30 kW. Output = 70% of 30 kW = {p19} kW.",
        "Calculate input power in watts first, multiply by 0.70, then divide by 1,000 for kW."
    ))
    qs.append(make_ordering(
        "HARD", 2,
        "Order the energy transformation chain in a Kenyan off-grid solar PV lighting system with battery storage during daytime charging and nighttime use.",
        [
            "Solar (light) energy strikes the photovoltaic panel",
            "Electrical energy flows through the charge controller",
            "Chemical energy is stored inside the deep-cycle battery",
            "Electrical energy powers LED bulbs to emit light and small heat",
        ],
        "Sunlight becomes electricity, is stored chemically in the battery, and is converted back to electrical and light energy at night.",
        "Start with sunlight and end with LED light at night."
    ))
    return qs


def build_sci_phys_02() -> list[dict[str, Any]]:
    """Ohm's Law, Series/Parallel Circuits and Waves."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    v1 = 2 * 6
    qs.append(make_mcq(
        "EASY", 0,
        "A current of 2 A flows through a 6-ohm resistor. Using Ohm's Law (V = IR), what is the voltage across the resistor?",
        f"{v1} V", ["3 V", "8 V", "0.33 V"],
        f"V = I x R = 2 A x 6 ohms = {v1} V.",
        "Multiply current (I) by resistance (R)."
    ))
    rs2 = 4 + 6 + 5
    qs.append(make_mcq(
        "EASY", 0,
        "Three resistors of 4 ohms, 6 ohms, and 5 ohms are connected in SERIES. What is their total resistance?",
        f"{rs2} ohms", ["1.6 ohms", "10 ohms", "120 ohms"],
        f"In series, total resistance is the sum: R_total = 4 + 6 + 5 = {rs2} ohms.",
        "Add all resistances directly for a series circuit."
    ))
    kwh3 = 2 * 5
    qs.append(make_mcq(
        "EASY", 1,
        "An electric kettle rated at 2 kW is used for 5 hours over a week. How many kilowatt-hours (kWh) of electrical energy does it consume?",
        f"{kwh3} kWh", ["2.5 kWh", "7 kWh", "100 kWh"],
        f"Energy (kWh) = Power (kW) x Time (h) = 2 kW x 5 h = {kwh3} kWh.",
        "Multiply power in kW by time in hours."
    ))
    v4 = 50 * 6
    qs.append(make_mcq(
        "EASY", 2,
        "A wave has a frequency of 50 Hz and a wavelength of 6 m. Calculate its speed using v = f * lambda.",
        f"{v4} m/s", ["56 m/s", "8.3 m/s", "150 m/s"],
        f"Wave speed v = f x lambda = 50 Hz x 6 m = {v4} m/s.",
        "Multiply frequency by wavelength."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "Which of the following is an example of a LONGITUDINAL wave?",
        "Sound waves travelling through air", ["Light waves from the Sun", "Radio waves from a broadcast tower", "Water ripples on Lake Victoria"],
        "Sound waves vibrate parallel to the direction of energy travel (compressions and rarefactions), making them longitudinal.",
        "Electromagnetic waves are transverse; which mechanical wave travels by compressions?"
    ))
    qs.append(make_tf(
        "EASY", 0,
        "True or False: In a series circuit, the exact same electric current flows through every component.",
        True,
        "A series circuit provides only one continuous path for charge, so current is identical at every point.",
        "How many paths can electrons take in a single-loop series circuit?"
    ))
    qs.append(make_tf(
        "EASY", 1,
        "True or False: One kilowatt-hour (1 kWh) is the standard unit of electrical energy billed by Kenya Power.",
        True,
        "Kenya Power meters measure household electrical energy consumption in kilowatt-hours (units).",
        "Check what 'units' on a prepaid KPLC token receipt represent."
    ))
    qs.append(make_fill(
        "EASY", 2,
        "Complete the SI unit of wave frequency.",
        "Wave frequency (number of complete oscillations per second) is measured in ____ (Hz).",
        ["hertz", "Hertz"],
        "Frequency is measured in hertz (Hz), where 1 Hz = 1 wave per second.",
        "The unit abbreviated as Hz."
    ))
    # 8 MEDIUM
    # Parallel: 6 ohm and 3 ohm => 1/R = 1/6 + 1/3 = 3/6 => R = 2 ohms
    rp9 = round(1 / (Fraction(1, 6) + Fraction(1, 3)))
    qs.append(make_mcq(
        "MEDIUM", 0,
        "Two resistors of 6 ohms and 3 ohms are connected in PARALLEL. Calculate their combined resistance.",
        f"{rp9} ohms", ["9 ohms", "4.5 ohms", "1.5 ohms"],
        f"1/R = 1/6 + 1/3 = 3/6 = 1/2, so R = {rp9} ohms (always smaller than the smallest resistor).",
        "Use 1/R_total = 1/R1 + 1/R2, then invert your result."
    ))
    # Cost: 1.5 kW iron for 4 hours at KES 25 per kWh => 6 kWh * 25 = KES 150
    cost10 = round(1.5 * 4 * 25)
    qs.append(make_mcq(
        "MEDIUM", 1,
        "A family in Kisumu uses a 1.5 kW electric iron for 4 hours in a month. If Kenya Power charges KES 25 per kWh, what is the cost of running the iron?",
        fmt_kes(cost10), [fmt_kes(100), fmt_kes(250), fmt_kes(60)],
        f"Energy = 1.5 kW x 4 h = 6 kWh. Cost = 6 x KES 25 = {fmt_kes(cost10)}.",
        "Find kWh first, then multiply by KES 25."
    ))
    # Sound speed 340 m/s, f = 170 Hz => lambda = 2 m
    lam11 = 340 // 170
    qs.append(make_mcq(
        "MEDIUM", 2,
        "Sound travels through air in Nairobi at 340 m/s. Calculate the wavelength of a musical note of frequency 170 Hz.",
        f"{lam11} m", ["0.5 m", "170 m", "510 m"],
        f"lambda = v / f = 340 / 170 = {lam11} m.",
        "Rearrange v = f * lambda to lambda = v / f."
    ))
    # Scenario: 12 V battery connected across 4 ohm and 2 ohm in series => R=6, I=2 A
    i12 = 12 // (4 + 2)
    qs.append(make_scenario(
        "MEDIUM", 0,
        "In a Pre-Tech and Science lab in Nyeri, a learner connects a 12 V battery in series with a 4-ohm lamp and a 2-ohm resistor.",
        "What current flows through the ammeter in this circuit?",
        f"{i12} A", ["6 A", "3 A", "0.5 A"],
        f"Total series resistance R = 4 + 2 = 6 ohms. By Ohm's Law, I = V / R = 12 / 6 = {i12} A.",
        "Add the two series resistances first, then divide 12 V by total resistance."
    ))
    # Scenario: 4 bulbs of 50 W each (= 200 W = 0.2 kW) on for 5 hours/day for 30 days = 30 kWh * KES 20 = KES 600
    cost13 = round((4 * 50 / 1000) * 5 * 30 * 20)
    qs.append(make_scenario(
        "MEDIUM", 1,
        "A shop in Eldoret lights four 50 W bulbs for 5 hours every evening for 30 days. Electricity costs KES 20 per kWh.",
        "What is the total monthly electricity bill for these four bulbs?",
        fmt_kes(cost13), [fmt_kes(150), fmt_kes(300), fmt_kes(1200)],
        f"Total power = 4 x 50 W = 200 W = 0.2 kW. Energy = 0.2 kW x 5 h x 30 days = 30 kWh. Cost = 30 x 20 = {fmt_kes(cost13)}.",
        "Convert total watts (200 W) to kilowatts (0.2 kW) before multiplying by total hours."
    ))
    qs.append(make_tf(
        "MEDIUM", 0,
        "True or False: Household lighting circuits in Kenya are wired in parallel so that if one bulb blows, the other bulbs stay lit at full mains voltage.",
        True,
        "Parallel wiring supplies full mains voltage (240 V) independently to each appliance and keeps other branches working if one fails.",
        "Think about what happens in your home when one bedroom bulb burns out."
    ))
    # 2000 W = 2 kW for 3 hours = 6 kWh
    e15 = round((2000 / 1000) * 3)
    qs.append(make_num(
        "MEDIUM", 1,
        "A 2,000 W water heater runs for 3 hours. Calculate the electrical energy consumed in kilowatt-hours (kWh).",
        "Energy = ____ kWh",
        [str(e15)],
        f"2,000 W = 2 kW. Energy = 2 kW x 3 h = {e15} kWh.",
        "Divide watts by 1,000 to convert to kW, then multiply by 3 hours."
    ))
    qs.append(make_matching(
        "MEDIUM", 0,
        "Match each electrical or wave quantity to its standard SI unit.",
        [
            ("Electrical resistance (R)", "Ohm"),
            ("Potential difference (V)", "Volt"),
            ("Electric current (I)", "Ampere"),
            ("Wave frequency (f)", "Hertz"),
        ],
        "Using exact SI units is essential when applying Ohm's Law and the wave equation.",
        "Link each physical quantity to the scientist's name used as its unit."
    ))
    # 4 HARD
    # Mixed circuit: 6 ohm and 6 ohm in parallel (= 3 ohm) in series with 3 ohm => total 6 ohm; 18 V => I = 3 A
    r_tot17 = round(1 / (Fraction(1, 6) + Fraction(1, 6))) + 3
    i17 = 18 // r_tot17
    qs.append(make_scenario(
        "HARD", 0,
        "A circuit connects two 6-ohm resistors in parallel, and this parallel pair is connected in series with a 3-ohm resistor across an 18 V DC supply.",
        "What is the total current drawn from the 18 V supply?",
        f"{i17} A", ["1.2 A", "6 A", "2 A"],
        f"Parallel pair = (6 x 6)/(6 + 6) = 3 ohms. Adding the 3-ohm series resistor gives R_total = {r_tot17} ohms. I = 18 / {r_tot17} = {i17} A.",
        "Reduce the parallel pair first, add the series resistor, then apply I = V / R."
    ))
    # Radio wave c = 3 x 10^8 m/s, f = 100 MHz = 10^8 Hz => lambda = 3 m
    qs.append(make_fill(
        "HARD", 2,
        "A Kenyan FM radio station broadcasts at a frequency of 100 MHz (1.0 x 10^8 Hz), and radio waves travel at 3.0 x 10^8 m/s.",
        "The wavelength of the FM radio wave is ____ metres.",
        ["3", "3.0"],
        "lambda = v / f = (3.0 x 10^8) / (1.0 x 10^8) = 3 m.",
        "Divide 3.0 x 10^8 by 1.0 x 10^8."
    ))
    # Two resistors 12 ohm and 4 ohm in parallel => 1/12 + 1/4 = 4/12 = 1/3 => R = 3 ohms
    rp19 = round(1 / (Fraction(1, 12) + Fraction(1, 4)))
    qs.append(make_num(
        "HARD", 0,
        "Calculate the equivalent resistance (in ohms) of a 12-ohm resistor and a 4-ohm resistor connected in parallel.",
        "Equivalent resistance = ____ ohms",
        [str(rp19)],
        f"1/R = 1/12 + 1/4 = 1/12 + 3/12 = 4/12 = 1/3, so R = {rp19} ohms.",
        "Use R = (R1 x R2) / (R1 + R2) for two resistors in parallel."
    ))
    qs.append(make_ordering(
        "HARD", 1,
        "Order the steps to calculate the monthly cost of running a 1,200 W electric cooker for 2 hours daily over 30 days at KES 24/kWh.",
        [
            "Convert the power rating from watts to kilowatts (1,200 W = 1.2 kW)",
            "Compute total operating hours for the month (2 h/day x 30 days = 60 h)",
            "Multiply kilowatts by total hours to get energy in kWh (1.2 x 60 = 72 kWh)",
            "Multiply total kWh by the unit tariff (72 x KES 24 = KES 1,728)",
        ],
        "Converting W to kW and finding total monthly hours before multiplying by tariff ensures an accurate KPLC bill estimate.",
        "Convert to kW first, find total hours, compute kWh, then multiply by cost per kWh."
    ))
    return qs


# =============================================================================
# 5. SOCIAL STUDIES (6 sub-strands x 20 = 120 questions)
# =============================================================================

def build_social_hist_01() -> list[dict[str, Any]]:
    """Nationalism and Kenya's Road to Independence."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "What was the primary grievance that sparked the Mau Mau uprising in Kenya in the 1950s?",
            "Alienation of African fertile land (especially in the White Highlands) and forced labour",
            ["Disputes over railway ticket prices between Mombasa and Kisumu", "Competition over Lake Victoria fishing quotas", "A disagreement about Kenya's national football team"],
            "Colonial land alienation, Kipande pass laws, heavy taxation, and lack of political representation fuelled the Mau Mau movement.",
            "Think about what colonial settlers took from African communities in central Kenya."
        ),
        make_mcq(
            "EASY", 0,
            "Where were the constitutional conferences held between 1960 and 1963 to negotiate Kenya's independence constitution?",
            "Lancaster House in London",
            ["State House in Mombasa", "City Hall in Nairobi", "Makerere University in Kampala"],
            "Three Lancaster House Conferences (1960, 1962, and 1963) drafted the framework for Kenya's internal self-government and independence.",
            "Named after a historic building in London."
        ),
        make_mcq(
            "EASY", 1,
            "Which Kenyan freedom fighter led the Kenya Land and Freedom Army (Mau Mau) in the Aberdare forests and was executed in 1957?",
            "Field Marshal Dedan Kimathi",
            ["Chief Kivoi wa Mwendwa", "Nabongo Mumia", "Koitalel arap Samoei"],
            "Dedan Kimathi Waciuri coordinated forest fighters in Nyandarua (Aberdares) until his capture in October 1956.",
            "His statue stands along Kimathi Street in Nairobi."
        ),
        make_mcq(
            "EASY", 1,
            "Who became Kenya's first Prime Minister on 1 June 1963 (Madaraka Day) and first President on 12 December 1964?",
            "Mzee Jomo Kenyatta",
            ["Jaramogi Oginga Odinga", "Tom Mboya", "Ronald Ngala"],
            "Jomo Kenyatta led KANU to victory in the 1963 elections, serving first as Prime Minister and then as Kenya's inaugural President when Kenya became a Republic.",
            "Remember the leader of KANU released from detention in 1961."
        ),
        make_mcq(
            "EASY", 2,
            "What national motto did Mzee Jomo Kenyatta introduce at independence to mobilize Kenyans to pool resources for self-help development?",
            "Harambee (pulling together)",
            ["Ujamaa (familyhood)", "Uhuru na Kazi", "Nyayo (footsteps)"],
            "Harambee ('let us all pull together') inspired communities to build schools, clinics, and water projects across independent Kenya.",
            "This Kiswahili word appears on Kenya's Coat of Arms."
        ),
        make_tf(
            "EASY", 0,
            "True or False: The colonial government declared a State of Emergency in Kenya in October 1952 and arrested the Kapenguria Six.",
            True,
            "Governor Sir Evelyn Baring declared the State of Emergency on 20 October 1952, arresting Jomo Kenyatta, Bildad Kaggia, Kung'u Karumba, Fred Kubai, Paul Ngei, and Achieng' Oneko.",
            "Recall the historic date now commemorated as Mashujaa Day (20 October)."
        ),
        make_tf(
            "EASY", 1,
            "True or False: Women played no role in Kenya's liberation struggle because only men were permitted to support the Mau Mau movement.",
            False,
            "Kenyan women such as Field Marshal Muthoni Kirima, Mekatilili wa Menza, Wambui Otieno, and Priscilla Abwao fought in forests, smuggled supplies, and organised political resistance.",
            "Consider the roles of Muthoni Kirima and Mekatilili wa Menza."
        ),
        make_fill(
            "EASY", 2,
            "Complete the date when Kenya attained full political independence from Britain.",
            "Kenya gained full independence on 12 ____ 1963, celebrated annually as Jamhuri Day.",
            ["December", "december"],
            "Kenya attained independence on 12 December 1963 and became a Republic one year later on 12 December 1964.",
            "The twelfth month of the year."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "What was the main political difference between KANU and KADU during the 1962 Lancaster House Conference?",
            "KANU favoured a unitary central government while KADU advocated a regional (Majimbo) federal system",
            [
                "KANU wanted to remain a British colony while KADU wanted immediate independence",
                "KANU opposed elections while KADU opposed political parties",
                "KANU represented only coastal communities while KADU represented only urban workers",
            ],
            "KADU feared domination by larger ethnic groups and championed Majimbo (regionalism), whereas KANU argued a strong unitary state would speed up national unity.",
            "Compare unitary governance with the Majimbo (regional) proposal."
        ),
        make_mcq(
            "MEDIUM", 1,
            "How did Tom Mboya's 1959-1963 'Airlift' programme contribute to post-independence nation-building?",
            "It sponsored hundreds of Kenyan students to study at North American universities, training future civil servants and leaders",
            [
                "It transported British settlers out of the Rift Valley",
                "It delivered relief food exclusively to Mombasa port",
                "It established Kenya's first commercial domestic airline",
            ],
            "The Student Airlifts educated skilled Kenyans (including Wangari Maathai and Barack Obama Sr.) who returned to fill critical Africanisation roles.",
            "Think about higher education scholarships to the United States and Canada."
        ),
        make_mcq(
            "MEDIUM", 2,
            "Which three major post-independence challenges were targeted in Kenya's 1965 Sessional Paper No. 10 on African Socialism?",
            "Poverty, ignorance (illiteracy), and disease",
            ["Flooding, volcanic eruptions, and earthquakes", "Over-industrialisation, deflation, and labour surplus", "Space exploration, nuclear energy, and maritime piracy"],
            "Kenya's founding leadership identified poverty, ignorance, and disease as the three core enemies to overcome through education, healthcare, and economic growth.",
            "Recall the famous triad of post-independence social enemies."
        ),
        make_scenario(
            "MEDIUM", 1,
            "A Grade 9 history club in Kilifi is preparing an exhibition on early Kenyan women nationalists. They feature a Giriama leader who rallied her people against British taxation and forced labour in 1913-1914.",
            "Which heroine should the learners feature in this exhibition?",
            "Mekatilili wa Menza",
            ["Field Marshal Muthoni Kirima", "Grace Ogot", "Charity Ngilu"],
            "Mekatilili wa Menza led the Giriama resistance against colonial forced labour, hut tax, and destruction of sacred Kaya forests in Kilifi.",
            "She led the Giriama people at the Kenyan Coast in 1913."
        ),
        make_scenario(
            "MEDIUM", 2,
            "After 1963, the Kenyan government bought large-scale settler farms in Nyandarua and Trans Nzoia and subdivided them among landless African families through the 'Million Acre Scheme'.",
            "Which post-independence policy does this initiative illustrate?",
            "Land resettlement and Africanisation of the agricultural economy",
            ["Colonial alienation of African reserves", "Forced villagisation during the State of Emergency", "Privatisation of urban telecommunication networks"],
            "The Million Acre Scheme transferred former White Highlands land to Kenyan smallholders to address colonial landlessness.",
            "Notice how former settler farms were redistributed to Kenyan families."
        ),
        make_tf(
            "MEDIUM", 0,
            "True or False: The Lyttelton Constitution of 1954 allowed Africans to elect their first direct representatives to the Legislative Council (LegCo) in 1957.",
            True,
            "The Lyttelton reforms opened the way for the March 1957 elections in which eight African representatives (AEMO) entered the LegCo.",
            "Think about the 1957 African Elected Members Organisation (AEMO)."
        ),
        make_fill(
            "MEDIUM", 1,
            "Complete the name of the group of six nationalist leaders detained together by the colonial administration in 1952.",
            "Jomo Kenyatta, Bildad Kaggia, Fred Kubai, Paul Ngei, Kung'u Karumba, and Achieng' Oneko were tried together as the ____ Six.",
            ["Kapenguria", "kapenguria"],
            "They were tried in a remote courtroom at Kapenguria in West Pokot in 1952-1953.",
            "A town in West Pokot County where their colonial trial was held."
        ),
        make_matching(
            "MEDIUM", 1,
            "Match each Kenyan independence figure to their historical contribution.",
            [
                ("Jaramogi Oginga Odinga", "Kenya's first Vice-President and vocal advocate for Kenyatta's release"),
                ("Ronald Ngala", "Leader of KADU and champion of Majimbo regionalism"),
                ("Muthoni Kirima", "Only woman awarded the rank of Field Marshal in the Mau Mau"),
                ("Pio Gama Pinto", "Goan-Kenyan journalist and strategist who supported liberation movements"),
            ],
            "Kenya's independence was won through diverse leadership across regions, communities, and genders.",
            "Link each leader to their party, military rank, or advocacy role."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 0,
            "In 1958, African Elected Members in the LegCo rejected the Lennox-Boyd Constitution despite its offer of six additional African seats.",
            "Why did AEMO leaders reject the Lennox-Boyd proposals?",
            "They demanded universal adult suffrage ('one person, one vote') and an African majority rather than multi-racial parity",
            [
                "They preferred the earlier 1952 State of Emergency rules",
                "They wanted fewer African seats in the Legislative Council",
                "They opposed holding any constitutional talks in London",
            ],
            "AEMO insisted that majority rule could not be compromised by specially elected seats designed to preserve European settler dominance.",
            "Consider why partial concessions fell short of true majority rule."
        ),
        make_fill(
            "HARD", 2,
            "Complete the economic policy document that shaped independent Kenya's mixed economy in 1965.",
            "Sessional Paper No. ____ of 1965 outlined 'African Socialism and Its Application to Planning in Kenya'.",
            ["10", "ten", "Ten"],
            "Drafted under Tom Mboya's Ministry of Economic Planning, Sessional Paper No. 10 guided Kenya's mixed-economy development strategy.",
            "A two-digit number between 8 and 12."
        ),
        make_fill(
            "HARD", 0,
            "Complete the name of the colonial labour-control identity document that African men were forced to carry around their necks.",
            "African workers strongly resented the ____, a metal-cased passbook used by colonial authorities to restrict movement and track employment.",
            ["Kipande", "kipande"],
            "The Kipande system (introduced in 1920) restricted African labour mobility and became a major rallying grievance for nationalists.",
            "A Kiswahili word meaning a small piece or pass."
        ),
        make_ordering(
            "HARD", 0,
            "Arrange these milestones on Kenya's road to independence in chronological order from EARLIEST to LATEST.",
            [
                "Declaration of the State of Emergency and arrest of the Kapenguria Six (1952)",
                "First direct African elections to the Legislative Council (1957)",
                "Internal self-government achieved on Madaraka Day (1 June 1963)",
                "Kenya becomes a Republic under President Jomo Kenyatta (12 December 1964)",
            ],
            "Kenya progressed from the 1952 Emergency to the 1957 LegCo elections, Madaraka internal self-rule in June 1963, and Republic status in December 1964.",
            "Start with 1952 and finish with Republic Day in 1964."
        ),
    ]


def build_social_hist_02() -> list[dict[str, Any]]:
    """African Liberation and Pan-Africanism."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "What is the core objective of Pan-Africanism?",
            "Promoting unity, solidarity, self-determination, and shared progress among all African peoples and the African diaspora",
            ["Dividing African states along colonial language lines", "Replacing African languages with European languages", "Restricting trade between neighbouring African countries"],
            "Pan-Africanism unites people of African descent globally to end colonialism, racism, and economic marginalisation.",
            "Look at the prefix 'Pan-' meaning 'all' or 'across all'."
        ),
        make_mcq(
            "EASY", 0,
            "In which city was the Organisation of African Unity (OAU) founded on 25 May 1963?",
            "Addis Ababa, Ethiopia",
            ["Cairo, Egypt", "Lagos, Nigeria", "Pretoria, South Africa"],
            "Thirty-two independent African states signed the OAU Charter in Addis Ababa, where the African Union headquarters still stands.",
            "The capital of Ethiopia, home to the African Union headquarters."
        ),
        make_mcq(
            "EASY", 0,
            "Which Ghanaian leader was a leading champion of Pan-Africanism and became the first Prime Minister of independent Ghana in 1957?",
            "Kwame Nkrumah",
            ["Haile Selassie", "Julius Nyerere", "Kenneth Kaunda"],
            "Kwame Nkrumah famously declared that Ghana's independence was meaningless unless linked to the total liberation of the African continent.",
            "He led the Gold Coast to independence as Ghana in 1957."
        ),
        make_mcq(
            "EASY", 1,
            "Which East African country achieved independence in 1961 largely through peaceful constitutional negotiation led by TANU under Mwalimu Julius Nyerere?",
            "Tanganyika (now mainland Tanzania)",
            ["Mozambique", "Angola", "Zimbabwe"],
            "Tanganyika attained independence peacefully in December 1961 under Julius Nyerere, unlike settler-dominated colonies that faced protracted armed struggles.",
            "Look for the country led by Mwalimu Julius Nyerere."
        ),
        make_mcq(
            "EASY", 2,
            "What is the main goal of the African Continental Free Trade Area (AfCFTA)?",
            "To create a single continental market by reducing tariffs and boosting intra-African trade",
            ["To ban agricultural exports from Africa", "To establish one military force for Europe", "To close all land borders between African nations"],
            "AfCFTA lowers customs barriers across African Union member states so Kenyan and other African businesses can trade more easily across the continent.",
            "Focus on the words 'Continental Free Trade Area'."
        ),
        make_tf(
            "EASY", 0,
            "True or False: The Organisation of African Unity (OAU) was transformed into the African Union (AU) in 2002 to deepen economic integration and peacebuilding.",
            True,
            "Launched in Durban in July 2002, the AU replaced the OAU with stronger mechanisms for economic integration, democracy, and conflict resolution.",
            "Recall the 2002 transition from OAU to AU."
        ),
        make_tf(
            "EASY", 1,
            "True or False: South Africa ended its apartheid regime and held its first all-race democratic elections in 1994.",
            True,
            "Following decades of anti-apartheid struggle by the ANC and international solidarity, Nelson Mandela became South Africa's first democratically elected President in 1994.",
            "Think of the year Nelson Mandela was inaugurated as President."
        ),
        make_fill(
            "EASY", 0,
            "Complete the name of the historic 1945 Pan-African Congress held in England where Jomo Kenyatta and Kwame Nkrumah demanded immediate African independence.",
            "The Fifth Pan-African Congress was held in ____, England, in October 1945.",
            ["Manchester", "manchester"],
            "The 1945 Manchester Congress marked a turning point as African leaders themselves took direct leadership of the independence demand.",
            "A major northern English industrial city also famous for its football clubs."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 1,
            "Why did decolonisation in Mozambique, Angola, and Zimbabwe involve prolonged armed liberation wars unlike Tanganyika or Uganda?",
            "Entrenched white-settler regimes and Portuguese colonial rulers refused peaceful majority rule",
            [
                "Those countries lacked any nationalist political parties",
                "They had no natural resources of interest to colonial powers",
                "The United Nations prohibited peaceful negotiations in Southern Africa",
            ],
            "Portugal's dictatorship and Rhodesia's white-minority regime resisted African majority rule, compelling FRELIMO, MPLA, ZANU, and ZAPU to wage liberation wars.",
            "Compare the attitude of settler/Portuguese regimes with British decolonisation in Tanganyika."
        ),
        make_mcq(
            "MEDIUM", 0,
            "What key difference separated the 'Casablanca Group' and the 'Monrovia Group' before the OAU was formed in 1963?",
            "Casablanca favoured immediate political federation ('United States of Africa'), while Monrovia favoured gradual economic and diplomatic cooperation",
            [
                "Casablanca opposed independence while Monrovia supported colonisation",
                "Casablanca wanted only North African members while Monrovia wanted only island states",
                "Casablanca rejected trade while Monrovia rejected education",
            ],
            "Compromising between Kwame Nkrumah's Casablanca bloc and the gradualist Monrovia bloc led to the creation of the OAU in 1963.",
            "Contrast immediate continental federation with step-by-step cooperation."
        ),
        make_mcq(
            "MEDIUM", 2,
            "How does the East African Community (EAC) Customs Union benefit Kenyan manufacturers and traders?",
            "It eliminates internal tariffs on qualifying goods traded among EAC partner states and applies a Common External Tariff",
            [
                "It requires every EAC citizen to carry a European visa",
                "It doubles import duties on goods crossing from Kenya to Uganda",
                "It forbids Kenya from exporting tea outside East Africa",
            ],
            "A Customs Union removes internal trade tariffs among member states, widening the market for Kenyan goods across East Africa.",
            "Think about what a Customs Union does to border tariffs between partner states."
        ),
        make_scenario(
            "MEDIUM", 1,
            "During the 1970s and 1980s, Tanzania, Zambia, Botswana, Mozambique, and Angola coordinated diplomatic and logistical support for liberation movements fighting white-minority rule in Zimbabwe, Namibia, and South Africa.",
            "By what collective name were these supporting nations known?",
            "The Frontline States",
            ["The Casablanca Bloc", "The Nile Basin Initiative", "The Mano River Union"],
            "The Frontline States bore heavy economic and military costs while backing liberation movements across Southern Africa.",
            "They stood on the geographic 'front line' bordering minority-ruled territories."
        ),
        make_scenario(
            "MEDIUM", 2,
            "A Kisumu-based agro-processor expands exports of dried mangoes to Rwanda and the Democratic Republic of Congo using simplified border clearance and zero-duty regional certificates of origin.",
            "Which benefit of regional economic integration is demonstrated here?",
            "Expanded regional markets and lower cross-border transaction costs",
            ["Increased isolation from neighbouring economies", "Higher internal customs tariffs", "Dependence on a single overseas buyer"],
            "Regional blocs like the EAC and COMESA streamline customs procedures and broaden markets for small and medium enterprises.",
            "Notice how zero-duty certificates help a Kenyan firm sell in neighbouring states."
        ),
        make_tf(
            "MEDIUM", 0,
            "True or False: Unlike the OAU's strict non-interference rule, the African Union Constitutive Act allows intervention in member states during grave crimes such as genocide or war crimes.",
            True,
            "Article 4(h) of the AU Constitutive Act shifts from 'non-interference' to 'non-indifference' in the face of war crimes, genocide, and crimes against humanity.",
            "Recall the AU principle of 'non-indifference'."
        ),
        make_fill(
            "MEDIUM", 1,
            "Complete the acronym of the South African liberation movement led by Nelson Mandela, Oliver Tambo, and Walter Sisulu.",
            "The African National Congress is commonly abbreviated as the ____.",
            ["ANC", "anc"],
            "Founded in 1912, the ANC spearheaded the political and armed struggle that dismantled apartheid in South Africa.",
            "Three capital letters for African National Congress."
        ),
        make_matching(
            "MEDIUM", 1,
            "Match each African liberation leader to the country they led to independence or majority rule.",
            [
                ("Samora Machel", "Mozambique"),
                ("Nelson Mandela", "South Africa"),
                ("Sam Nujoma", "Namibia"),
                ("Kenneth Kaunda", "Zambia"),
            ],
            "Southern Africa's liberation was achieved through sustained national movements supported by continental solidarity.",
            "Link each iconic leader to their Southern African nation."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 2,
            "African Union member states adopted 'Agenda 2063' as a 50-year strategic blueprint for structural transformation, peaceful governance, and continental connectivity.",
            "Which flagship project under Agenda 2063 directly complements the AfCFTA by easing the movement of African professionals and tourists?",
            "The African Passport and Free Movement of People Protocol",
            [
                "The Berlin Conference Partition Treaty",
                "The Colonial Poll Tax Harmonisation Act",
                "The European Coal and Steel Community Charter",
            ],
            "Agenda 2063 pairs the AfCFTA with the African Passport and Single African Air Transport Market to boost intra-African mobility and trade.",
            "Which flagship initiative makes travel across African borders simpler?"
        ),
        make_fill(
            "HARD", 0,
            "Complete the name of the OAU organ based in Dar es Salaam that coordinated training and supplies for African liberation movements.",
            "The OAU ____ Committee supported freedom fighters in Portuguese colonies, Zimbabwe, Namibia, and South Africa.",
            ["Liberation", "liberation"],
            "Hosted by Tanzania, the OAU Liberation Committee channelled continental funding and diplomatic recognition to anti-colonial movements.",
            "The word meaning setting a people free from colonial rule."
        ),
        make_fill(
            "HARD", 2,
            "Complete the name of the regional economic bloc linking Kenya with Southern and Eastern African countries from Egypt to Eswatini.",
            "The Common Market for Eastern and Southern Africa is abbreviated as ____.",
            ["COMESA", "comesa"],
            "COMESA is one of Africa's largest regional economic communities, promoting trade facilitation and customs cooperation.",
            "A 6-letter acronym starting with COM-."
        ),
        make_ordering(
            "HARD", 1,
            "Arrange these African countries in chronological order by the year they attained independence or majority rule (EARLIEST to LATEST).",
            [
                "Ghana (1957)",
                "Kenya (1963)",
                "Zimbabwe (1980)",
                "South Africa democratic majority rule (1994)",
            ],
            "Decolonisation swept from West Africa (Ghana 1957) to East Africa (Kenya 1963) and finally Southern Africa (Zimbabwe 1980, South Africa 1994).",
            "Start with the first sub-Saharan African colony to gain independence in 1957."
        ),
    ]


def build_social_geo_01() -> list[dict[str, Any]]:
    """Agriculture, Industry and Energy in Kenya."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "Which Kenyan counties are most famous for large-scale and smallholder tea production in the cool highlands?",
            "Kericho, Bomet, Nandi, and Nyeri",
            ["Turkana, Marsabit, and Mandera", "Garissa, Wajir, and Tana River", "Kilifi, Kwale, and Lamu"],
            "Tea thrives in well-drained, slightly acidic volcanic soils with high rainfall and cool highland temperatures such as Kericho and Nyeri.",
            "Tea requires cool, wet highland climates rather than arid lowlands."
        ),
        make_mcq(
            "EASY", 0,
            "Lake Naivasha in Nakuru County is Kenya's leading hub for which export-oriented horticultural activity?",
            "Cut-flower floriculture in greenhouses",
            ["Deep-sea tuna trawling", "Sisal plantation farming", "Cocoa bean fermentation"],
            "Abundant fresh water, high sunshine, and proximity to Jomo Kenyatta International Airport make Naivasha ideal for cut-flower exports to Europe.",
            "Think of the vast greenhouses visible around Lake Naivasha."
        ),
        make_mcq(
            "EASY", 1,
            "Where is Kenya's largest geothermal power production complex located?",
            "Olkaria near Naivasha in the Rift Valley",
            ["Masinga along the Tana River", "Lamu Archipelago on the Indian Ocean", "Lake Turkana Wind Park in Marsabit"],
            "Olkaria taps superheated underground steam in the Great Rift Valley, making Kenya Africa's top geothermal energy producer.",
            "Located inside Hell's Gate / Naivasha Rift Valley."
        ),
        make_mcq(
            "EASY", 1,
            "Which county hosts the Lake Turkana Wind Power Project, Africa's largest wind farm?",
            "Marsabit County (Loiyangalani)",
            ["Kisii County", "Kiambu County", "Kakamega County"],
            "The Turkana wind corridor funnels strong, consistent winds across Marsabit County, generating over 300 MW for Kenya's national grid.",
            "It lies on the eastern side of Lake Turkana."
        ),
        make_mcq(
            "EASY", 2,
            "Which major Kenyan railway corridor connects the Port of Mombasa to Nairobi and Naivasha for fast freight and passenger transport?",
            "The Standard Gauge Railway (SGR)",
            ["The LAPSSET pipeline", "The Trans-Sahara Highway", "The Benguela Railway"],
            "The SGR significantly reduced container transit times between Mombasa Port and the Nairobi/Naivasha Inland Container Depots.",
            "Commonly known by its three-letter abbreviation SGR."
        ),
        make_tf(
            "EASY", 1,
            "True or False: Geothermal energy is considered a reliable renewable baseload power source because underground heat is available day and night regardless of rainfall.",
            True,
            "Unlike hydro (which drops during droughts) or solar (available only during daylight), geothermal steam generates steady 24-hour electricity.",
            "Does underground Rift Valley heat stop during dry seasons?"
        ),
        make_tf(
            "EASY", 0,
            "True or False: Coffee in Kenya grows best in arid desert plains with less than 250 mm of annual rainfall.",
            False,
            "Arabica coffee requires cool highland altitudes (1,400-2,100 m), fertile volcanic soils, and moderate-to-high well-distributed rainfall (1,000-1,800 mm).",
            "Think of coffee-growing counties like Nyeri, Kirinyaga, and Kiambu."
        ),
        make_fill(
            "EASY", 1,
            "Complete the name of Kenya's major river that hosts the Seven Forks hydroelectric dams (Masinga, Kamburu, Gitaru, Kindaruma, Kiambere).",
            "The Seven Forks hydroelectric power stations are built along the ____ River.",
            ["Tana", "tana"],
            "The Tana River is Kenya's longest river and supplies a large share of Kenya's hydroelectric generation.",
            "Kenya's longest river, flowing from Mount Kenya to the Indian Ocean."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "Why does Kenya's cut-flower industry rely heavily on air freight through Jomo Kenyatta International Airport (JKIA) rather than sea shipping for most bouquets?",
            "Cut flowers are highly perishable and must reach European auctions within 24-48 hours to preserve freshness",
            [
                "Mombasa Port does not accept agricultural containers",
                "Flowers are too heavy to be loaded onto ships",
                "Air freight is cheaper per kilogram than ocean freight",
            ],
            "Cold-chain trucks carry Naivasha flowers to JKIA cargo terminals so blooms arrive fresh at Amsterdam and UK markets.",
            "Consider how quickly fresh roses wilt without rapid delivery."
        ),
        make_mcq(
            "MEDIUM", 1,
            "Why is diversifying Kenya's electricity mix across geothermal, wind, solar, and hydro safer than relying solely on hydroelectric power?",
            "Droughts lower dam water levels, whereas geothermal and wind maintain grid stability during dry seasons",
            [
                "Hydroelectric dams produce radioactive waste",
                "Wind turbines only work when rivers flood",
                "Geothermal plants require imported crude oil to run",
            ],
            "Kenya's multi-source renewable mix reduces vulnerability to erratic rainfall while keeping carbon emissions low.",
            "What happens to hydro dams like Masinga during prolonged droughts?"
        ),
        make_mcq(
            "MEDIUM", 2,
            "How does the Northern Corridor (Mombasa-Nairobi-Malaba/Busia) support landlocked East African neighbours?",
            "It provides Uganda, Rwanda, Burundi, South Sudan, and eastern DRC with sea access to global shipping routes via Mombasa Port",
            [
                "It blocks transit trucks from crossing the Kenyan border",
                "It serves only passenger tourism between Kisumu and Nakuru",
                "It replaces all air transport across East Africa",
            ],
            "The Northern Corridor integrates port, rail, road, and pipeline infrastructure, making Kenya a regional logistics gateway.",
            "Think about how landlocked Uganda and Rwanda reach the Indian Ocean."
        ),
        make_scenario(
            "MEDIUM", 0,
            "Smallholder tea farmers in Bomet deliver green tea leaves to a local Kenya Tea Development Agency (KTDA) factory within hours of plucking.",
            "Why are tea processing factories located right inside tea-growing zones rather than in distant coastal cities?",
            "Freshly plucked tea leaves wilt and ferment rapidly, so immediate processing near farms preserves leaf quality and cuts transport bulk",
            [
                "Tea factories require salty ocean water to wither leaves",
                "Electricity is unavailable in Mombasa",
                "Export buyers live inside every tea village",
            ],
            "Tea is a weight-losing, perishable raw material, so agro-processing factories are raw-material-oriented.",
            "What happens to green tea leaves if left unprocessed for days?"
        ),
        make_scenario(
            "MEDIUM", 2,
            "The Lamu Port-South Sudan-Ethiopia Transport (LAPSSET) corridor is designed to link Lamu Port with northern Kenya, southern Ethiopia, and South Sudan.",
            "Which regional economic benefit is LAPSSET intended to unlock?",
            "Opening up northern Kenya's economy and providing an alternative Indian Ocean trade gateway for Ethiopia and South Sudan",
            [
                "Closing the Port of Mombasa to international shipping",
                "Relocating Nairobi's industrial area to Lake Victoria",
                "Ending road transport across the Rift Valley",
            ],
            "LAPSSET combines a deep-water port at Lamu with highways, airports, and resort cities to integrate northern Kenya into regional trade.",
            "Look at the countries named in the acronym LAPSSET."
        ),
        make_tf(
            "MEDIUM", 1,
            "True or False: Over 80% of Kenya's grid electricity is generated from renewable energy sources such as geothermal, hydro, wind, and solar.",
            True,
            "Kenya is a global leader in clean power, routinely generating 80-90% of its electricity from renewable sources.",
            "Think of Olkaria geothermal, Seven Forks hydro, and Turkana wind."
        ),
        make_fill(
            "MEDIUM", 0,
            "Complete the name of the coastal city that hosts East Africa's main international tea auction.",
            "Tea from Kenya and neighbouring East African countries is traded weekly at the ____ Tea Auction.",
            ["Mombasa", "mombasa"],
            "The Mombasa Tea Auction is one of the world's largest tea trading centres, conveniently located beside the export port.",
            "Kenya's main Indian Ocean port city."
        ),
        make_matching(
            "MEDIUM", 1,
            "Match each Kenyan power station or project to its energy source.",
            [
                ("Olkaria I-V", "Geothermal steam energy"),
                ("Lake Turkana (Loiyangalani)", "Wind energy"),
                ("Gitaru (Seven Forks)", "Hydroelectric energy"),
                ("Garissa Power Plant", "Solar photovoltaic energy"),
            ],
            "Kenya leverages diverse regional geography—Rift steam, northern wind, Tana River flow, and arid sunshine—for clean electricity.",
            "Connect each geographic location to the natural resource abundant there."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 0,
            "Kenya exports most of its tea and coffee in bulk raw form, earning lower prices per kilogram than European roasters and blenders who package finished brands.",
            "Which industrial strategy would best increase Kenya's export earnings and create local jobs?",
            "Domestic value addition through local roasting, blending, specialty branding, and packaging before export",
            [
                "Cutting down tea bushes to import finished tea bags",
                "Increasing export tariffs on Kenyan-packaged coffee",
                "Stopping all agricultural research at KALRO",
            ],
            "Value addition captures higher profit margins domestically and stimulates packaging, logistics, and manufacturing jobs.",
            "Compare selling raw beans versus selling roasted, branded packets."
        ),
        make_fill(
            "HARD", 2,
            "Complete the abbreviation for the Inland Container Depot in Embakasi, Nairobi, where SGR freight containers are cleared.",
            "Cargo railed from Mombasa on the SGR is cleared at Nairobi's ____ (Inland Container Depot).",
            ["ICD", "icd"],
            "The Nairobi ICD functions as a dry port, decongesting Mombasa Port and speeding up customs clearance for importers.",
            "Take the first letters of Inland Container Depot."
        ),
        make_num(
            "HARD", 1,
            "Suppose a Kenyan county's electricity supply of 500 MW comes from 240 MW geothermal, 130 MW hydro, 80 MW wind, and 50 MW thermal. What percentage comes from renewable sources?",
            "Renewable share = ____%",
            ["90", "90%"],
            "Renewable total = 240 + 130 + 80 = 450 MW. Percentage = (450 / 500) x 100% = 90%.",
            "Add geothermal, hydro, and wind first, then divide by 500 and multiply by 100."
        ),
        make_ordering(
            "HARD", 0,
            "Arrange the stages of Kenya's fresh cut-flower export chain from farm to European consumer in correct order.",
            [
                "Roses are harvested early morning in Naivasha greenhouses and immediately pre-cooled",
                "Flowers are graded, bunched, and packed in ventilated boxes at the packhouse",
                "Refrigerated trucks transport boxes along the Nairobi highway to JKIA cold-storage cargo terminals",
                "Cargo aircraft fly the flowers overnight to European wholesale auctions and supermarkets",
            ],
            "Maintaining an unbroken cold chain from greenhouse harvest to air cargo ensures Kenyan flowers stay fresh for international buyers.",
            "Start with morning harvest in Naivasha and end with European auction arrival."
        ),
    ]


def build_social_geo_02() -> list[dict[str, Any]]:
    """Environmental Hazards, Climate Action and GIS Basics."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "Which Kenyan regions experience recurrent flash floods and riverine flooding during heavy El Nino or long-rain seasons?",
            "Budalang'i (Lower Nzoia), Kano Plains (Kisumu), and the Lower Tana River basin",
            ["The summit glaciers of Mount Kenya", "The arid Chalbi Desert salt flats only", "Inside subterranean geothermal wells"],
            "Low-lying floodplains like Budalang'i and Kano Plains collect runoff from highland catchments, making them highly flood-prone.",
            "Think of low-lying river basins near Lake Victoria and the Tana River."
        ),
        make_mcq(
            "EASY", 0,
            "What human activity on steep slopes of Murang'a, Elgeyo Marakwet, and West Pokot greatly increases the risk of landslides during heavy rains?",
            "Deforestation and clearing of deep-rooted vegetation on steep hillsides",
            ["Planting indigenous trees along contours", "Building stone terraces across slopes", "Installing rain gauges at weather stations"],
            "Tree roots bind hillside soil together; clearing forests leaves saturated slopes unstable and prone to mudslides.",
            "What holds soil firmly on steep highland slopes?"
        ),
        make_mcq(
            "EASY", 1,
            "Which United Nations Sustainable Development Goal (SDG 13) focuses directly on combating global warming and its impacts?",
            "Climate Action",
            ["Life Below Water", "Zero Hunger", "Quality Education"],
            "SDG 13 (Climate Action) calls for urgent measures to reduce greenhouse gas emissions and build climate resilience.",
            "Match SDG 13 to the topic of global climate change."
        ),
        make_mcq(
            "EASY", 2,
            "On a Kenyan topographical map, what do contour lines connect?",
            "Points of equal elevation (height) above sea level",
            ["Points of equal annual rainfall", "Points of equal population density", "Points of equal soil pH"],
            "Contour lines show relief; closely spaced contours indicate steep slopes while widely spaced contours show gentle terrain.",
            "Think of relief and height above sea level."
        ),
        make_mcq(
            "EASY", 2,
            "What does the acronym GIS stand for in modern geography and urban planning?",
            "Geographic Information System",
            ["Global Irrigation Schedule", "Geological Index Scale", "General Infrastructure Survey"],
            "A Geographic Information System captures, stores, analyses, and visualises spatial (location-based) data in map layers.",
            "Think of computer software that layers geographic data."
        ),
        make_tf(
            "EASY", 2,
            "True or False: Closely spaced contour lines on a topographical map indicate a steep slope or escarpment.",
            True,
            "When elevation changes rapidly over a short horizontal distance, contour lines pack tightly together.",
            "Imagine climbing a cliff—elevation jumps quickly over a short distance."
        ),
        make_tf(
            "EASY", 0,
            "True or False: Constructing gabions, building dykes, and protecting wetlands help reduce flood damage in Kenyan river basins.",
            True,
            "Wetlands act as natural sponges, while dykes and gabions channel floodwater and slow riverbank erosion.",
            "Think of both natural and engineered flood-control measures."
        ),
        make_fill(
            "EASY", 1,
            "Complete the target year set by the United Nations for achieving the 17 Sustainable Development Goals (SDGs).",
            "The UN 2030 Agenda aims to achieve all 17 Sustainable Development Goals by the year ____.",
            ["2030"],
            "Adopted in 2015, the 17 SDGs guide global and Kenyan national development planning through 2030.",
            "The year is stated in the name 'Agenda ____'."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "How does the National Drought Management Authority (NDMA) help pastoralist counties like Turkana, Wajir, and Samburu prepare for drought?",
            "By issuing monthly drought early-warning bulletins and triggering timely water trucking, livestock feed, and cash transfers",
            [
                "By banning all boreholes in arid counties",
                "By waiting until all livestock die before collecting data",
                "By encouraging charcoal burning across drylands",
            ],
            "NDMA monitors vegetation indices, rainfall, and livestock health so relief and resilience interventions start before famine strikes.",
            "Focus on proactive early-warning and anticipatory action."
        ),
        make_mcq(
            "MEDIUM", 1,
            "How does Kenya's National Tree Growing Campaign (aiming for 15 billion trees by 2032) support multiple SDGs simultaneously?",
            "It absorbs carbon dioxide (SDG 13), restores degraded land and water towers (SDG 15), and supports rural livelihoods (SDG 1)",
            [
                "It eliminates the need for clean drinking water",
                "It replaces all schools with timber mills",
                "It increases greenhouse gas concentrations in the atmosphere",
            ],
            "Restoring forest cover strengthens water catchments like the Mau and Aberdares while sequestering carbon and creating green jobs.",
            "Look for how tree planting connects climate, land ecosystems, and livelihoods."
        ),
        make_mcq(
            "MEDIUM", 2,
            "What is remote sensing in environmental monitoring?",
            "Collecting information about the Earth's surface from satellites or drones without making physical contact",
            [
                "Digging soil pits manually with a jembe",
                "Interviewing farmers at a county market",
                "Measuring classroom temperature with a mercury thermometer",
            ],
            "Satellites detect vegetation health (NDVI), deforestation in the Mau Forest, and flood extent from orbit.",
            "Notice the word 'remote'—measuring from a distance."
        ),
        make_scenario(
            "MEDIUM", 2,
            "County planners in Nakuru overlay three digital GIS layers: (1) Lake Nakuru shoreline expansion over 10 years, (2) road networks, and (3) residential estates.",
            "How does this GIS overlay help the county government?",
            "It identifies flood-prone neighbourhoods and infrastructure at risk so planners can zone safe settlement areas and relocate vulnerable roads",
            [
                "It automatically drains Lake Nakuru overnight",
                "It replaces the need for accurate GPS coordinates",
                "It prevents rainfall from falling in the Rift Valley",
            ],
            "GIS overlay analysis reveals spatial relationships between environmental hazards and human settlements for evidence-based planning.",
            "Think about what combining shoreline maps and estate maps shows planners."
        ),
        make_scenario(
            "MEDIUM", 0,
            "After heavy rains in Nairobi, several estates built on reclaimed wetlands and blocked drainage channels experience severe urban flooding.",
            "Which long-term urban management measure best addresses the root cause of this flooding?",
            "Restoring riparian reserves, clearing storm drains, and enforcing zoning bans against construction on wetlands",
            [
                "Paving over every remaining green park with concrete",
                "Dumping solid waste into river channels to raise the riverbed",
                "Removing all culverts beneath urban highways",
            ],
            "Concrete surfaces prevent infiltration; protecting riparian buffers and maintaining storm drains allows excess runoff to pass safely.",
            "Think about why blocked drains and concreted wetlands worsen city floods."
        ),
        make_tf(
            "MEDIUM", 2,
            "True or False: A choropleth thematic map uses shaded colours or patterns across administrative counties to show data such as literacy rate or rainfall.",
            True,
            "Choropleth maps shade counties or regions in proportion to a statistical variable, making spatial patterns easy to compare.",
            "Think of county-level maps shaded light-to-dark by population or rainfall."
        ),
        make_fill(
            "MEDIUM", 2,
            "Complete the name of the satellite navigation system used with smartphones and GIS receivers to record exact latitude and longitude.",
            "Field researchers record exact coordinates of boreholes or landslide sites using a ____ (Global Positioning System) receiver.",
            ["GPS", "gps"],
            "GPS satellites transmit timing signals that allow handheld devices to pinpoint geographic coordinates anywhere on Earth.",
            "Three letters: Global Positioning System."
        ),
        make_matching(
            "MEDIUM", 1,
            "Match each UN Sustainable Development Goal (SDG) number to its core focus area in Kenya.",
            [
                ("SDG 2", "Zero Hunger and sustainable agriculture"),
                ("SDG 6", "Clean Water and Sanitation"),
                ("SDG 7", "Affordable and Clean Energy"),
                ("SDG 15", "Life on Land (forests and biodiversity)"),
            ],
            "Kenya aligns its Vision 2030 Medium-Term Plans with the 17 global SDGs.",
            "Recall the official titles of SDGs 2, 6, 7, and 15."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 2,
            "On a 1:50,000 Survey of Kenya topographical map, two contour lines spaced 100 m apart vertically (contour interval = 20 m, 5 intervals) are separated by a horizontal map distance of 2 cm (which represents 1,000 m on the ground).",
            "What is the gradient of this slope expressed as a ratio?",
            "1 in 10 (1:10)",
            ["1 in 50 (1:50)", "1 in 5 (1:5)", "1 in 100 (1:100)"],
            "Gradient = Vertical Interval / Horizontal Equivalent = 100 m / 1,000 m = 1/10, written as 1:10.",
            "Divide Vertical Interval (100 m) by Horizontal Equivalent (1,000 m)."
        ),
        make_fill(
            "HARD", 0,
            "Complete the climate-policy distinction between reducing emissions and adjusting to climate impacts.",
            "Reducing greenhouse gas emissions is called climate ____, whereas building flood dykes and planting drought-tolerant crops is called climate adaptation.",
            ["mitigation", "Mitigation"],
            "Climate mitigation tackles root causes (cutting emissions), while adaptation helps communities cope with changing weather.",
            "Starts with 'mitig-' (making the severity less)."
        ),
        make_num(
            "HARD", 2,
            "On a Kenyan map drawn to a scale of 1:50,000 (1 cm represents 0.5 km), a highway segment measures 14 cm. What is its actual ground length in kilometres?",
            "Ground length = ____ km",
            ["7"],
            "Actual distance = 14 cm x 0.5 km/cm = 7 km.",
            "Multiply 14 cm by 0.5 km per cm."
        ),
        make_ordering(
            "HARD", 0,
            "Arrange the four phases of the Disaster Risk Management cycle in logical sequence starting BEFORE a flood occurs.",
            [
                "Mitigation and preparedness (mapping floodplains, clearing drains, early warnings)",
                "Emergency response (evacuation, rescue, temporary shelter, clean water)",
                "Recovery and rehabilitation (restoring clinics, schools, and power lines)",
                "Review and building back better (upgrading zoning laws for future storms)",
            ],
            "Effective disaster management moves from proactive preparedness through emergency response and recovery to stronger future resilience.",
            "Start before the hazard strikes and finish with long-term improvements."
        ),
    ]


def build_social_civics_01() -> list[dict[str, Any]]:
    """Rule of Law, Judiciary and Electoral Integrity."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "What are the three arms of government established under the Constitution of Kenya (2010) to ensure separation of powers?",
            "The Legislature (Parliament), the Executive, and the Judiciary",
            ["The Police, the Military, and the Civil Service", "The Senate, the Cabinet, and the Counties", "The IEBC, the EACC, and the KNCHR"],
            "Dividing state authority among Legislature (makes laws), Executive (implements laws), and Judiciary (interprets laws) prevents abuse of power.",
            "Think of the three branches that make, enforce, and interpret laws."
        ),
        make_mcq(
            "EASY", 0,
            "Which is the highest court in Kenya, headed by the Chief Justice?",
            "The Supreme Court of Kenya",
            ["The High Court", "The Magistrates' Court", "The Court of Appeal"],
            "The Supreme Court is Kenya's apex court with exclusive jurisdiction over presidential election petitions and final constitutional appeals.",
            "It sits at the very top of Kenya's court hierarchy."
        ),
        make_mcq(
            "EASY", 1,
            "Which independent constitutional commission is mandated to register voters, delimit constituencies, and conduct free and fair elections in Kenya?",
            "Independent Electoral and Boundaries Commission (IEBC)",
            ["Ethics and Anti-Corruption Commission (EACC)", "Kenya National Commission on Human Rights (KNCHR)", "Teachers Service Commission (TSC)"],
            "Article 88 of the 2010 Constitution establishes the IEBC to supervise elections and referenda.",
            "Look for 'Electoral and Boundaries' in the commission's name."
        ),
        make_mcq(
            "EASY", 1,
            "What is the primary constitutional mandate of the Ethics and Anti-Corruption Commission (EACC)?",
            "Preventing and investigating corruption and enforcing Chapter Six leadership and integrity standards",
            ["Printing Kenyan banknotes and coins", "Setting national examination timetables", "Issuing national identity cards"],
            "EACC combats bribery, embezzlement, and unethical conduct among public officers in Kenya.",
            "Focus on 'Ethics and Anti-Corruption'."
        ),
        make_mcq(
            "EASY", 2,
            "Who gives formal assent to a Bill passed by Kenya's Parliament so that it becomes an Act of Parliament (law)?",
            "The President of Kenya",
            ["The Chief Justice", "The Attorney-General", "The Chairperson of the IEBC"],
            "Once Parliament passes a Bill, the President signs (assents to) it within 14 days or refers it back to Parliament with reservations.",
            "The final signature required before a Bill is gazetted as law."
        ),
        make_tf(
            "EASY", 0,
            "True or False: Under the Rule of Law, every person—including senior government officials—is equally subject to the Constitution and the courts.",
            True,
            "Rule of Law guarantees that no citizen or leader is above the law and all state actions must follow constitutional procedures.",
            "Does the Constitution exempt powerful leaders from obeying the law?"
        ),
        make_tf(
            "EASY", 0,
            "True or False: Judicial independence means that judges must take instructions from Cabinet Secretaries before delivering court rulings.",
            False,
            "Article 160 states that the Judiciary is subject only to the Constitution and the law and shall not be under the control or direction of any person or authority.",
            "What does 'independence' mean for judges?"
        ),
        make_fill(
            "EASY", 2,
            "Complete the name of the two Houses that make up Kenya's bicameral Parliament.",
            "Kenya's Parliament consists of the National Assembly and the ____.",
            ["Senate", "senate"],
            "The National Assembly represents constituencies and special interests, while the Senate represents and protects county governments.",
            "The upper house representing Kenya's 47 counties."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "How does the system of 'checks and balances' operate when Parliament passes a law that violates the Bill of Rights?",
            "The Judiciary can declare the unconstitutional provision null and void through judicial review",
            [
                "Citizens must obey the unconstitutional law forever without recourse",
                "The military automatically dissolves Parliament",
                "County Governors rewrite the national Constitution alone",
            ],
            "Under Article 2(4) of the 2010 Constitution, any law inconsistent with the Constitution is void, and courts enforce this supremacy.",
            "Which arm of government interprets whether a law obeys the Constitution?"
        ),
        make_mcq(
            "MEDIUM", 1,
            "What is the core role of the Kenya National Commission on Human Rights (KNCHR)?",
            "Promoting respect for human rights, monitoring state compliance, and investigating human rights abuses",
            [
                "Collecting Value Added Tax from supermarkets",
                "Constructing national trunk highways",
                "Appointing county commissioners",
            ],
            "KNCHR is an independent Article 59 commission that safeguards civil, political, and socio-economic rights across Kenya.",
            "Read the commission's full name carefully."
        ),
        make_mcq(
            "MEDIUM", 2,
            "During which stage of the law-making process in Kenya's Parliament is a Bill examined clause-by-clause and amended in detail?",
            "Committee Stage (after Second Reading)",
            ["First Reading", "Presidential Assent", "Gazettement"],
            "First Reading introduces the Bill's title; Second Reading debates general principles; Committee Stage scrutinises and amends each clause.",
            "Where do MPs go through every single clause line by line?"
        ),
        make_scenario(
            "MEDIUM", 1,
            "Before a general election in Kakamega County, a civic educator reminds voters to verify their details on the biometric voter register, reject vote-buying bribes, and observe tallying peacefully.",
            "Why are these practices essential for electoral integrity?",
            "They ensure that election results genuinely reflect the free will of eligible voters and strengthen public trust in democracy",
            [
                "They guarantee that only one political party can run",
                "They eliminate the need for secret ballots",
                "They allow unregistered non-citizens to vote",
            ],
            "Credible registers, rejection of bribery, and transparent tallying uphold Article 81 principles of free and fair elections.",
            "Connect clean registers and anti-bribery to democratic legitimacy."
        ),
        make_scenario(
            "MEDIUM", 2,
            "A parliamentary committee invites students, farmers, and civil society groups in Eldoret to submit written memoranda and speak at a public hearing on a proposed Agriculture Bill.",
            "Which constitutional principle of Kenya's law-making process is being fulfilled?",
            "Public participation (Article 118)",
            ["Judicial secrecy", "Executive immunity", "Diplomatic extradition"],
            "Kenya's courts have repeatedly invalidated laws passed without meaningful public participation by citizens.",
            "Notice how ordinary citizens are invited to give views before a Bill becomes law."
        ),
        make_tf(
            "MEDIUM", 0,
            "True or False: The Judicial Service Commission (JSC) promotes judicial independence by recruiting judges transparently rather than leaving appointments solely to executive discretion.",
            True,
            "The JSC interviews and recommends judicial nominees openly, shielding courts from partisan patronage.",
            "Think about why an independent commission recruits judges."
        ),
        make_fill(
            "MEDIUM", 1,
            "Complete the chapter number of the Constitution of Kenya (2010) that sets out Leadership and Integrity standards for state officers.",
            "Chapter ____ of the Constitution of Kenya establishes the principles of Leadership and Integrity.",
            ["Six", "six", "6"],
            "Chapter Six requires state officers to demonstrate honesty, impartiality, accountability, and selfless service.",
            "Often cited in Kenyan news as 'Chapter ____' of the Constitution."
        ),
        make_matching(
            "MEDIUM", 0,
            "Match each Kenyan court or constitutional office to its specific function.",
            [
                ("Supreme Court", "Hears presidential election petitions and final constitutional appeals"),
                ("Court of Appeal", "Hears appeals from the High Court and specialised courts"),
                ("Director of Public Prosecutions (ODPP)", "Institutes and conducts criminal prosecutions independently"),
                ("Office of the Ombudsman (CAJ)", "Investigates maladministration and unfair treatment by public offices"),
            ],
            "Clear institutional mandates protect both citizen rights and accountable governance.",
            "Match each legal institution to its distinct constitutional power."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 2,
            "Suppose the President refuses to assent to a Bill passed by Parliament and returns it with a memorandum of reservations. Parliament disagrees with the President's reservations and wants to pass the Bill without changes.",
            "Under Article 115 of the Constitution of Kenya, what voting threshold must Parliament achieve to override the President's veto?",
            "At least two-thirds of the members of the National Assembly (and of the Senate if the Bill concerns counties)",
            [
                "A simple majority of MPs present in the chamber",
                "Unanimous approval by all 47 County Governors",
                "Approval by the Chief Justice alone",
            ],
            "Article 115 requires a two-thirds supermajority to pass a returned Bill without accommodating the President's reservations.",
            "Overriding a presidential referral requires a constitutional supermajority."
        ),
        make_fill(
            "HARD", 0,
            "Complete the legal Latin term meaning 'produce the body', which protects citizens from unlawful detention without trial.",
            "A court order requiring authorities to bring a detained person before a judge to test the legality of their arrest is called a writ of ____ corpus.",
            ["habeas", "Habeas"],
            "Under Article 25 of Kenya's Constitution, the right to an order of habeas corpus cannot be limited even during an emergency.",
            "Pair it with 'corpus'—starts with 'h'."
        ),
        make_fill(
            "HARD", 2,
            "Complete the name of the official government publication where a newly assented Act of Parliament must be published before taking legal effect.",
            "After Presidential Assent, an Act is published in the Kenya ____ before coming into force.",
            ["Gazette", "gazette"],
            "Article 116 states that an Act of Parliament comes into force on the 14th day after publication in the Kenya Gazette (unless the Act specifies otherwise).",
            "The official weekly legal publication of the Republic of Kenya."
        ),
        make_ordering(
            "HARD", 2,
            "Arrange the key stages of how a Public Bill becomes an Act of Parliament in Kenya from FIRST to LAST.",
            [
                "Publication and First Reading (formal introduction of the Bill's title)",
                "Second Reading and Public Participation (debate on general principles and citizen views)",
                "Committee Stage and Third Reading (clause-by-clause scrutiny and final parliamentary vote)",
                "Presidential Assent and publication in the Kenya Gazette",
            ],
            "Kenya's legislative process ensures transparency, citizen input, detailed scrutiny, and formal assent before a Bill takes effect.",
            "Start with First Reading and finish with Presidential Assent and Gazettement."
        ),
    ]


def build_social_civics_02() -> list[dict[str, Any]]:
    """International Relations, Trade and Peacekeeping."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "Which United Nations agency has its global headquarters in Gigiri, Nairobi—making Nairobi the only UN headquarters city in the Global South?",
            "United Nations Environment Programme (UNEP) and UN-Habitat",
            ["World Trade Organization (WTO)", "International Court of Justice (ICJ)", "United Nations Security Council"],
            "Nairobi hosts the global headquarters of both UNEP and UN-Habitat at the UN Office at Nairobi (UNON) in Gigiri.",
            "Think of the two major UN bodies headquartered in Gigiri, Nairobi."
        ),
        make_mcq(
            "EASY", 0,
            "Which regional organisation focuses on drought resilience, peace mediation, and security across the Horn of Africa (including Kenya, Ethiopia, Uganda, and Somalia)?",
            "Intergovernmental Authority on Development (IGAD)",
            ["Economic Community of West African States (ECOWAS)", "European Union (EU)", "Association of Southeast Asian Nations (ASEAN)"],
            "IGAD has played a central role in Horn of Africa peace mediation (such as Sudan and South Sudan) and regional drought management.",
            "Its acronym is four letters starting with I-G-."
        ),
        make_mcq(
            "EASY", 1,
            "What is meant by a country's 'balance of trade'?",
            "The difference between the value of a country's visible exports and the value of its visible imports over a given period",
            [
                "The total weight of cargo ships docking at Mombasa",
                "The number of supermarkets operating in Nairobi",
                "The ratio of school fees to household savings",
            ],
            "Balance of trade = Value of visible exports minus Value of visible imports.",
            "Compare what a country sells abroad (exports) with what it buys abroad (imports)."
        ),
        make_mcq(
            "EASY", 1,
            "Which of the following is one of Kenya's top merchandise export earners bringing in foreign exchange?",
            "Black tea and horticultural produce (cut flowers, avocados, vegetables)",
            ["Crude petroleum oil refined from Turkana wells", "Commercial passenger aeroplanes", "Heavy steel locomotives"],
            "Tea, horticulture, and coffee—alongside diaspora remittances and tourism—are Kenya's primary foreign-exchange earners.",
            "Think of Kenya's leading agricultural exports."
        ),
        make_mcq(
            "EASY", 2,
            "Which quality best defines an ethical youth leader in a Kenyan school or community?",
            "Accountability, honesty, inclusivity, and willingness to serve the common good",
            ["Favouring only close friends when allocating club funds", "Ignoring community feedback once elected", "Spreading unverified rumours online"],
            "Ethical leadership models integrity, transparency, and respect for every community member's dignity.",
            "Choose the traits associated with fairness and service."
        ),
        make_tf(
            "EASY", 0,
            "True or False: Kenya Defence Forces (KDF) and Kenya Police officers have contributed to United Nations and African Union peacekeeping missions in countries such as Namibia, Sierra Leone, South Sudan, and Somalia.",
            True,
            "Kenya is a long-standing troop- and police-contributing country to UN and AU peace support operations.",
            "Recall Kenya's historic role in regional and UN peacekeeping."
        ),
        make_tf(
            "EASY", 1,
            "True or False: A trade surplus occurs when the value of a country's imports exceeds the value of its exports.",
            False,
            "When imports exceed exports, a country experiences a trade deficit; a trade surplus occurs when exports exceed imports.",
            "Check which side is larger in a surplus: exports or imports?"
        ),
        make_fill(
            "EASY", 0,
            "Complete the name of the voluntary association of 56 mostly former British territories—of which Kenya is an active member—promoting democracy, education, and sport.",
            "Kenya participates in the ____ Games and diplomatic summits alongside Britain, India, Ghana, and Canada.",
            ["Commonwealth", "commonwealth"],
            "The Commonwealth fosters educational scholarships, trade links, and parliamentary cooperation among member states.",
            "Remember the international multi-sport games held every four years where Kenyan runners excel."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 1,
            "Why is earning foreign exchange (such as Euros, Sterling GBP, or Japanese Yen) important for Kenya's economy?",
            "It enables Kenya to pay for essential imports like fuel, medicines, and industrial machinery and helps stabilise the Kenyan Shilling",
            [
                "It replaces the Kenyan Shilling inside local village markets",
                "It eliminates the need for Kenya Revenue Authority taxes",
                "It prevents tourists from visiting Kenyan national parks",
            ],
            "Strong foreign-exchange reserves at the Central Bank of Kenya finance imports, service external debt, and cushion currency volatility.",
            "What currency do international suppliers require for fuel and machinery?"
        ),
        make_mcq(
            "MEDIUM", 0,
            "What is the primary diplomatic role of a Kenyan Embassy or High Commission abroad?",
            "Representing Kenya's national interests, promoting trade and tourism, and providing consular assistance to Kenyan citizens overseas",
            [
                "Enforcing Kenyan traffic fines on foreign highways",
                "Drafting laws for the host country's parliament",
                "Collecting municipal property taxes in the host nation",
            ],
            "Embassies (in non-Commonwealth states) and High Commissions (in Commonwealth states) protect citizens abroad and deepen bilateral ties.",
            "Think about why a Kenyan student or trader abroad visits the Kenyan Embassy."
        ),
        make_mcq(
            "MEDIUM", 2,
            "How can Kenyan youth engage constructively in civic life even before turning 18?",
            "Joining school environmental clubs, participating in community clean-ups, debating county budgets, and promoting peaceful cohesion online",
            [
                "Vandalising public billboards to express frustration",
                "Boycotting all community volunteer work until age 30",
                "Sharing hate speech during election campaigns",
            ],
            "Active citizenship begins early through community service, student governance, environmental stewardship, and responsible digital citizenship.",
            "Identify lawful, constructive civic actions open to Grade 9 learners."
        ),
        make_scenario(
            "MEDIUM", 1,
            "In a given year, Country X exports goods worth EUR 7.5 billion and imports goods worth EUR 12.0 billion.",
            "What is Country X's balance of trade, and how is it classified?",
            "A trade deficit of EUR 4.5 billion",
            ["A trade surplus of EUR 4.5 billion", "A trade deficit of EUR 19.5 billion", "A balanced trade of EUR 0"],
            "Balance of trade = Exports - Imports = 7.5 - 12.0 = -4.5 billion EUR, meaning a trade deficit of EUR 4.5 billion.",
            "Subtract imports (12.0) from exports (7.5)."
        ),
        make_scenario(
            "MEDIUM", 0,
            "Kenya hosts peace mediation talks in Naivasha and Nairobi between rival factions from a neighbouring East African country, helping them sign a ceasefire agreement.",
            "Which foreign-policy principle does Kenya's mediation demonstrate?",
            "Peaceful resolution of regional conflicts through diplomacy because regional stability protects shared trade and security",
            [
                "Military annexation of neighbouring territories",
                "Isolationism from all East African affairs",
                "Trade embargoes against every EAC partner",
            ],
            "Regional peace reduces refugee crises, protects cross-border trade corridors, and strengthens East African prosperity.",
            "Why does peaceful mediation benefit both the neighbour and Kenya?"
        ),
        make_tf(
            "MEDIUM", 1,
            "True or False: When the Kenyan Shilling weakens against the Euro, imported fuel and electronics become more expensive in KES, while Kenyan exporters earn more KES per Euro of exports.",
            True,
            "Currency depreciation raises import costs in local currency but makes exports more price-competitive and increases KES receipts for exporters.",
            "Trace what happens to an EUR 100 import when 1 EUR rises from KES 130 to KES 150."
        ),
        make_fill(
            "MEDIUM", 0,
            "Complete the diplomatic title given to Kenya's top envoy stationed in another Commonwealth country (such as Uganda, Tanzania, or the United Kingdom).",
            "Kenya's chief diplomatic representative to another Commonwealth nation is called a High ____.",
            ["Commissioner", "commissioner"],
            "Among Commonwealth nations, embassies are called High Commissions and ambassadors are called High Commissioners.",
            "Pairs with 'High'—not Ambassador."
        ),
        make_matching(
            "MEDIUM", 0,
            "Match each international organisation to its headquarters city.",
            [
                ("East African Community (EAC)", "Arusha, Tanzania"),
                ("African Union (AU)", "Addis Ababa, Ethiopia"),
                ("United Nations Environment Programme (UNEP)", "Nairobi, Kenya"),
                ("IGAD Secretariat", "Djibouti City, Djibouti"),
            ],
            "Knowing regional and global institutional headquarters helps learners trace how international diplomacy is coordinated.",
            "Link each organisation to its host capital or city."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 1,
            "Kenya's merchandise trade balance has historically shown a deficit because imports of petroleum, machinery, and vehicles exceed merchandise exports. However, Kenya also receives large inflows from tourism, diaspora remittances, and ICT/BPO services.",
            "Which broader economic account captures both merchandise trade AND services/remittances?",
            "The Current Account of the Balance of Payments",
            [
                "The Petty Cash Book",
                "The County Cess Register",
                "The Parliamentary Standing Orders",
            ],
            "The Balance of Payments Current Account records visible trade (goods), invisible trade (tourism, transport, ICT services), and current transfers (remittances).",
            "Think of the macro-economic account that includes both goods and invisible services."
        ),
        make_fill(
            "HARD", 1,
            "Complete the term for money sent back home to Kenya by Kenyans working abroad, which is now Kenya's largest single source of foreign exchange.",
            "Funds transferred home by Kenyans living and working overseas are known as diaspora ____.",
            ["remittances", "Remittances"],
            "Diaspora remittances exceed KES 500 billion annually, supporting families, housing, education, and Kenya's foreign-exchange reserves.",
            "Starts with 'remit-'."
        ),
        make_num(
            "HARD", 1,
            "A Kenyan exporter sells specialty coffee worth EUR 4,000 to a buyer in Germany. If the exchange rate is 1 EUR = KES 130, how much does the exporter receive in KES?",
            "Amount received = KES ____",
            ["520000", "520,000"],
            "4,000 EUR x KES 130/EUR = KES 520,000.",
            "Multiply EUR 4,000 by the exchange rate 130."
        ),
        make_ordering(
            "HARD", 2,
            "Order the steps a Grade 9 youth group should take to run an ethical, impactful community tree-planting campaign.",
            [
                "Assess local environmental needs and consult county forest officers and residents",
                "Draft a transparent budget and assign clear team responsibilities",
                "Mobilise community volunteers to plant and mulch indigenous seedlings",
                "Monitor seedling survival rates and publish an honest accountability report",
            ],
            "Ethical youth leadership pairs community consultation and transparent planning with sustained follow-up and public accountability.",
            "Start with needs assessment and finish with monitoring and accountability reporting."
        ),
    ]


# =============================================================================
# 6. AGRICULTURE (6 sub-strands x 20 = 120 questions)
# =============================================================================

def build_agri_sust_01() -> list[dict[str, Any]]:
    """Soil pH, Fertility Management and Crop Rotation."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "On the soil pH scale from 0 to 14, what pH value represents a completely neutral soil?",
            "pH 7.0",
            ["pH 4.5", "pH 9.5", "pH 1.0"],
            "Values below 7.0 are acidic, 7.0 is neutral, and values above 7.0 are alkaline; most Kenyan food crops thrive around pH 6.0-7.0.",
            "Recall the midpoint of the 0-14 pH scale."
        ),
        make_mcq(
            "EASY", 0,
            "What soil amendment do Kenyan farmers apply to strongly acidic soils (e.g., pH 4.8 in parts of Western Kenya) to raise soil pH?",
            "Agricultural lime (calcium carbonate or dolomitic lime)",
            ["Sulphate of ammonia", "Muriate of potash", "Pure sodium chloride (table salt)"],
            "Agricultural lime neutralises excess hydrogen and aluminium ions, raising soil pH so phosphorus and other nutrients become available.",
            "Think of the white calcium-rich mineral spread to correct soil acidity."
        ),
        make_mcq(
            "EASY", 1,
            "Why are legumes such as common beans, cowpeas, or groundnuts included in a four-crop rotation plan?",
            "Symbiotic Rhizobium bacteria in their root nodules fix atmospheric nitrogen into plant-usable nitrates",
            [
                "Legumes permanently sterilise the soil against all insects",
                "Legumes remove all moisture from the topsoil",
                "Legumes convert clay into coarse desert sand",
            ],
            "Biological nitrogen fixation enriches the soil naturally for the heavy-feeding cereal crop (such as maize) planted next.",
            "Think of the root nodules on bean plants and the nutrient they add."
        ),
        make_mcq(
            "EASY", 1,
            "Which crop family is classified as a 'heavy feeder' of nitrogen that benefits most when planted right after a legume crop in rotation?",
            "Cereals such as maize or sorghum",
            ["Common beans", "Green grams", "Pigeon peas"],
            "Maize demands high nitrogen for leafy growth and grain filling, making it ideal immediately after nitrogen-fixing legumes.",
            "Which staple Kenyan grain crop needs plenty of nitrogen?"
        ),
        make_mcq(
            "EASY", 2,
            "Why should a smallholder farmer collect soil sub-samples from 10-15 zigzag points across a shamba and mix them before sending to a lab?",
            "To obtain a representative composite sample reflecting the whole field rather than one unusual spot",
            [
                "To make the sample bag heavier for transport",
                "To avoid testing the topsoil where roots grow",
                "To ensure only manure piles are tested",
            ],
            "Zigzag composite sampling averages out field variation so fertiliser and lime recommendations are accurate.",
            "Why is testing only one corner of a field misleading?"
        ),
        make_tf(
            "EASY", 0,
            "True or False: When soil becomes very acidic (below pH 5.2), phosphorus gets 'locked up' by iron and aluminium oxides and becomes hard for crop roots to absorb.",
            True,
            "Extreme acidity reduces phosphorus availability and can cause aluminium toxicity to maize roots, even when DAP fertiliser is applied.",
            "Does extreme acidity help or hinder phosphorus uptake?"
        ),
        make_tf(
            "EASY", 1,
            "True or False: Planting maize continuously on the same plot every season without rotation helps break pest and disease cycles.",
            False,
            "Continuous monocropping builds up host-specific pests (like maize stalk borer and Striga weed) and depletes the same soil nutrients.",
            "Think about what happens to maize pests when maize is grown season after season."
        ),
        make_fill(
            "EASY", 1,
            "Complete the name of the beneficial soil bacteria living in legume root nodules that fix atmospheric nitrogen.",
            "Nitrogen-fixing bacteria found in bean and pea root nodules belong to the genus ____.",
            ["Rhizobium", "rhizobium"],
            "Rhizobium bacteria live symbiotically inside legume nodules, converting nitrogen gas (N2) into ammonia for the host plant.",
            "Starts with 'Rhiz-'."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "A tea farmer in Kericho tests their soil and records pH 5.0. Should they apply heavy agricultural lime to raise the pH to 7.2?",
            "No, because tea is an acid-loving crop that thrives best between pH 4.5 and 5.5",
            [
                "Yes, because all crops require pH 7.2 to survive",
                "Yes, because tea only grows in alkaline soils above pH 8.0",
                "No, because lime turns soil more acidic",
            ],
            "Matching soil pH to the specific crop is essential—tea requires acidic soil, whereas maize and beans prefer pH 5.8-7.0.",
            "Check the preferred pH range for Kenyan highland tea."
        ),
        make_mcq(
            "MEDIUM", 1,
            "Which sequence represents a sound four-crop rotation plan for a Kenyan smallholder farm?",
            "Legumes (beans) -> Heavy-feeding cereals (maize) -> Root/tuber crops (Irish potatoes) -> Leafy brassicas (kale/cabbage)",
            [
                "Maize -> Maize -> Sorghum -> Millet",
                "Tomatoes -> Irish potatoes -> Capsicums -> Eggplant",
                "Cabbage -> Kale -> Broccoli -> Cauliflower",
            ],
            "Rotating across distinct botanical families (legumes, cereals, tubers, brassicas) balances nutrient extraction, rooting depth, and breaks disease cycles.",
            "Avoid planting crops from the same botanical family back-to-back."
        ),
        make_mcq(
            "MEDIUM", 2,
            "A KALRO soil test report for a Trans Nzoia maize plot shows: pH 5.1, low organic carbon (1.1%), adequate potassium, and very low phosphorus. What is the BEST integrated action?",
            "Apply recommended agricultural lime, incorporate well-rotted farmyard manure, and use a phosphorus-rich basal fertiliser at planting",
            [
                "Apply only potassium fertiliser every week",
                "Burn all maize stover to remove organic matter",
                "Add sulphate of ammonia to lower the pH further",
            ],
            "Liming corrects acidity, manure rebuilds organic carbon and microbial life, and basal phosphorus supplies the deficient nutrient.",
            "Address all three findings: acidity, low organic matter, and low phosphorus."
        ),
        make_scenario(
            "MEDIUM", 0,
            "A farmer in Kakamega applies DAP fertiliser to a maize plot every year, yet yields keep falling. A soil test reveals pH 4.6 because continuous use of acidifying fertilisers depleted soil calcium.",
            "Why did adding more DAP alone fail to restore high maize yields?",
            "At pH 4.6, phosphorus is chemically fixed in the soil and acid stress damages maize roots; liming must precede or accompany fertilisation",
            [
                "DAP contains no phosphorus at all",
                "Maize roots only absorb nutrients at pH 3.0",
                "Rainfall in Kakamega prevents fertiliser from dissolving",
            ],
            "Correcting soil pH with lime unlocks fixed nutrients and restores fertiliser-use efficiency.",
            "Connect low pH (4.6) to nutrient lock-up."
        ),
        make_scenario(
            "MEDIUM", 1,
            "A farmer in Nyandarua grows Irish potatoes on Plot A, then immediately plants tomatoes on Plot A the very next season, and both crops suffer severe bacterial wilt.",
            "Why did rotating potatoes with tomatoes fail to stop bacterial wilt?",
            "Both Irish potatoes and tomatoes belong to the same Solanaceae (nightshade) family and share the same soil-borne pathogens",
            [
                "Tomatoes fix too much nitrogen for potatoes",
                "Bacterial wilt only attacks cereal crops",
                "Potatoes and tomatoes require completely opposite climates",
            ],
            "Effective rotation must alternate unrelated crop families—for example, following Solanaceae with cereals or legumes.",
            "Identify the botanical family shared by potatoes and tomatoes."
        ),
        make_tf(
            "MEDIUM", 2,
            "True or False: When sampling topsoil for annual crops like maize and beans, soil cores should typically be taken from a depth of 0-20 cm (the main root zone) after scraping away surface litter.",
            True,
            "The 0-20 cm plough layer holds the bulk of feeder roots for annual crops, giving the most relevant fertility readout.",
            "Where do most maize and bean feeder roots absorb nutrients?"
        ),
        make_fill(
            "MEDIUM", 2,
            "Complete the three primary macronutrients represented by the letters N-P-K on Kenyan fertiliser bags.",
            "The three primary macronutrients on an NPK fertiliser label are Nitrogen, ____, and Potassium.",
            ["Phosphorus", "phosphorus"],
            "Nitrogen supports leafy growth, Phosphorus drives root development and energy transfer, and Potassium strengthens immunity and fruit quality.",
            "The 'P' in NPK."
        ),
        make_matching(
            "MEDIUM", 2,
            "Match each primary plant nutrient deficiency symptom to the deficient nutrient.",
            [
                ("Yellowing (chlorosis) starting on older lower leaves", "Nitrogen (N) deficiency"),
                ("Purplish discolouration of maize leaves and stunted roots", "Phosphorus (P) deficiency"),
                ("Scorching/browning along the margins (edges) of older leaves", "Potassium (K) deficiency"),
                ("Blossom-end rot in tomatoes due to weak cell walls", "Calcium (Ca) deficiency"),
            ],
            "Recognising deficiency symptoms alongside lab soil tests helps farmers apply targeted nutrients economically.",
            "Link purple leaves to P, yellowing older leaves to N, and scorched leaf edges to K."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 0,
            "A soil laboratory recommends applying 2 tonnes (2,000 kg) of agricultural lime per hectare to raise a plot from pH 5.0 to 6.2. A smallholder farmer in Bungoma owns a 0.25-hectare plot, and lime is sold in 50 kg bags.",
            "How many 50 kg bags of agricultural lime should the farmer purchase for the 0.25-hectare plot?",
            "10 bags",
            ["40 bags", "4 bags", "20 bags"],
            "Lime needed = 0.25 ha x 2,000 kg/ha = 500 kg. Number of 50 kg bags = 500 / 50 = 10 bags.",
            "Multiply 2,000 kg by 0.25 ha first, then divide by 50 kg per bag."
        ),
        make_fill(
            "HARD", 0,
            "Complete the name of the Kenyan agricultural research institution that offers soil testing and crop advisory services nationwide.",
            "Smallholder farmers can obtain accredited soil analysis from ____ (Kenya Agricultural and Livestock Research Organisation).",
            ["KALRO", "kalro"],
            "KALRO operates soil laboratories and regional centres across Kenya to guide evidence-based soil fertility management.",
            "Read the initials of Kenya Agricultural and Livestock Research Organisation."
        ),
        make_num(
            "HARD", 2,
            "A soil report recommends 150 kg of CAN fertiliser per hectare for top-dressing maize. How many kilograms of CAN does a farmer need for a 0.4-hectare plot?",
            "CAN required = ____ kg",
            ["60"],
            "0.4 ha x 150 kg/ha = 60 kg of CAN.",
            "Multiply 150 kg/ha by 0.4 ha."
        ),
        make_ordering(
            "HARD", 2,
            "Arrange the steps of proper soil sampling on a Kenyan smallholder farm from FIRST to LAST.",
            [
                "Divide the farm into uniform zones based on slope, colour, and cropping history",
                "Clear surface debris and take 10-15 cores (0-20 cm deep) in a zigzag pattern",
                "Mix all cores thoroughly in a clean plastic bucket to form a composite sample",
                "Air-dry, pack ~500 g into a labelled bag, and submit to a soil laboratory",
            ],
            "Clean composite sampling prevents contamination (avoiding rusty metal buckets) and ensures accurate lab recommendations.",
            "Start with zoning the farm and finish with labelling and submitting to the lab."
        ),
    ]


def build_agri_sust_02() -> list[dict[str, Any]]:
    """Climate-Smart Agriculture and Greenhouse Farming."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "Which crop is widely promoted as a drought-tolerant climate-smart alternative to maize in semi-arid Kenyan counties like Kitui, Makueni, and Tharaka-Nithi?",
            "Sorghum (e.g., Gadam) and pearl millet",
            ["Paddy rice", "Watercress", "Highland tea"],
            "Sorghum, millet, green grams, and cassava have deep roots and waxy leaves that tolerate dry spells far better than maize.",
            "Choose a cereal well-adapted to semi-arid Eastern Kenya."
        ),
        make_mcq(
            "EASY", 0,
            "What are the three core principles of Conservation Agriculture (conservation tillage)?",
            "Minimum soil disturbance, permanent organic soil cover (mulch), and crop diversification/rotation",
            [
                "Deep mouldboard ploughing, burning crop residues, and monocropping",
                "Flooding fields daily, removing all trees, and heavy pesticide spraying",
                "Using only synthetic fertilisers, bare fallowing, and overgrazing",
            ],
            "Minimum tillage preserves soil structure and moisture, mulch reduces evaporation, and rotation builds soil health.",
            "Remember the three pillars: minimum tillage, soil cover, and crop diversity."
        ),
        make_mcq(
            "EASY", 0,
            "What is a major advantage of growing high-value tomatoes or capsicums inside a UV-treated polythene greenhouse in Kenya?",
            "Controlled microclimate, year-round production, higher yields per square metre, and physical barrier against many insect pests",
            [
                "Crops never need water or nutrients inside a greenhouse",
                "Greenhouses eliminate the need for pruning or staking",
                "Greenhouse tomatoes grow without sunlight",
            ],
            "Greenhouses protect crops from erratic rains, hail, and insect vectors while allowing precise drip fertigation.",
            "Think about microclimate control and pest exclusion."
        ),
        make_mcq(
            "EASY", 1,
            "What does Integrated Pest Management (IPM) emphasise?",
            "Combining cultural, biological, mechanical, and resistant-variety methods, using chemical pesticides only as a last resort",
            [
                "Spraying the strongest synthetic insecticide every morning regardless of pest presence",
                "Banning all crop scouting and field observation",
                "Destroying beneficial insects such as ladybirds and bees",
            ],
            "IPM keeps pest populations below economic injury levels while protecting farmer health, pollinators, and the environment.",
            "Notice the word 'Integrated'—combining multiple eco-friendly tactics first."
        ),
        make_mcq(
            "EASY", 2,
            "Which irrigation method has the HIGHEST water-use efficiency (often 85-95%) because it delivers drops directly to the plant root zone?",
            "Drip (trickle) irrigation",
            ["Surface flood irrigation", "Open furrow irrigation", "Overhead bucket splashing"],
            "Drip irrigation minimises evaporation, runoff, and weed watering, making it ideal for water-scarce Kenyan regions and greenhouses.",
            "Which method delivers water slowly right at the base of each stem?"
        ),
        make_tf(
            "EASY", 1,
            "True or False: In the 'Push-Pull' IPM system developed in Kenya (icipe), Desmodium intercropped with maize repels stemborers while Napier or Brachiaria grass around the border traps them.",
            True,
            "Push-Pull is a celebrated Kenyan biological IPM innovation that controls both stemborers and Striga weed while providing nutritious dairy fodder.",
            "Recall how Desmodium 'pushes' pests away and border grass 'pulls' them in."
        ),
        make_tf(
            "EASY", 2,
            "True or False: Overhead sprinkler irrigation in a tomato greenhouse reduces fungal leaf diseases better than drip irrigation.",
            False,
            "Sprinklers wet foliage and raise humidity, encouraging fungal blights; drip irrigation keeps leaves dry and saves water.",
            "Does wetting tomato leaves increase or decrease fungal blight risk?"
        ),
        make_fill(
            "EASY", 0,
            "Complete the Kenyan dryland water-harvesting technique where farmers dig small planting pits filled with manure to capture rainwater around each plant.",
            "Small staggered rainwater-harvesting planting pits widely used in Machakos and Kitui are called ____ pits.",
            ["Zai", "zai"],
            "Zai pits trap scarce runoff water and concentrate organic manure directly in the crop root zone.",
            "A three-letter name starting with 'Z'."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "Why must a Kenyan greenhouse be fitted with insect-proof netting along its side ventilation curtains and a footbath at the double-door entrance?",
            "To allow airflow that prevents heat stress while blocking whiteflies, aphids, and soil-borne pathogens from entering",
            [
                "To keep rainwater inside the greenhouse roof",
                "To stop sunlight from reaching the tomato leaves",
                "To raise indoor temperatures above 50 degrees Celsius",
            ],
            "Ventilation prevents scorching and fungal humidity, while insect mesh and disinfectant footbaths maintain strict biosecurity.",
            "Balance two needs: cooling airflow and keeping pests/diseases out."
        ),
        make_mcq(
            "MEDIUM", 1,
            "What is the 'Economic Threshold' in Integrated Pest Management (IPM)?",
            "The pest population density at which control action should be taken to prevent economic crop loss exceeding control costs",
            [
                "The maximum retail price of a knapsack sprayer",
                "The total weight of fertiliser bought by a farmer",
                "The moment a single harmless insect flies over a farm",
            ],
            "Scouting against economic thresholds avoids unnecessary spraying when natural predators can keep minor pest numbers in check.",
            "Think about when pest damage justifies spending money on control."
        ),
        make_mcq(
            "MEDIUM", 2,
            "Why is furrow or flood irrigation poorly suited to sandy soils in arid counties like Garissa or Turkana?",
            "Sandy soils have large pores causing rapid deep percolation losses before water reaches the end of the furrow",
            [
                "Sandy soils hold too much stagnant water on the surface",
                "Flood irrigation requires zero water volume",
                "Sandy soils cannot support drip emitters",
            ],
            "On porous sandy soils, surface flooding wastes huge volumes of water; drip irrigation delivers small, frequent doses right to roots.",
            "Think about how fast water drains downward through coarse sand."
        ),
        make_scenario(
            "MEDIUM", 1,
            "A greenhouse tomato farmer in Kajiado notices tiny yellow-green aphids on young shoots. Instead of immediately spraying a broad-spectrum insecticide, she hangs yellow sticky traps, prunes heavily infested leaves, and applies neem oil.",
            "Which categories of IPM control methods has she combined?",
            "Mechanical/physical (sticky traps), cultural (pruning), and botanical/biological (neem extract)",
            [
                "Genetic modification and aerial fumigation",
                "Soil sterilisation and flood irrigation",
                "Synthetic organophosphate overdosing",
            ],
            "Combining traps, sanitation pruning, and biodegradable neem oil suppresses aphids while sparing beneficial pollinators.",
            "Classify sticky traps, pruning, and neem oil into IPM categories."
        ),
        make_scenario(
            "MEDIUM", 2,
            "A youth group in Meru installs a 10,000-litre rainwater harvesting tank connected to roof gutters and gravity-fed drip lines raised 1.5 m on a wooden stand.",
            "Why is raising the water tank 1.5 m above the ground necessary for gravity-fed drip irrigation?",
            "Elevation creates hydrostatic water pressure so water flows evenly through the drip emitters without needing an electric pump",
            [
                "To prevent sunlight from warming the tank",
                "To increase evaporation from the tank lid",
                "To make the water taste sweeter to crops",
            ],
            "Gravity pressure from a raised tank drives uniform low-pressure drip flow at zero daily fuel cost.",
            "What pushes water through drip pipes when no pump is used?"
        ),
        make_tf(
            "MEDIUM", 0,
            "True or False: Climate-Smart Agriculture (CSA) aims for three 'triple-win' goals: sustainably increasing productivity, building resilience (adaptation), and reducing greenhouse gas emissions where possible.",
            True,
            "FAO defines CSA around productivity, adaptation/resilience, and mitigation.",
            "Recall the three pillars of Climate-Smart Agriculture."
        ),
        make_fill(
            "MEDIUM", 2,
            "Complete the term for supplying dissolved soluble fertilisers directly to crop roots through a drip irrigation system.",
            "Delivering liquid nutrients together with irrigation water through drip lines is called ____.",
            ["fertigation", "Fertigation"],
            "Fertigation blends 'fertilisation' and 'irrigation', boosting nutrient uptake efficiency and reducing leaching.",
            "Combine the words 'fertilisation' and 'irrigation'."
        ),
        make_matching(
            "MEDIUM", 1,
            "Match each IPM tactic to its correct control category.",
            [
                ("Releasing parasitic wasps or encouraging ladybirds", "Biological control"),
                ("Using yellow sticky traps and pheromone lures", "Mechanical / physical control"),
                ("Practising crop rotation and timely weeding", "Cultural control"),
                ("Planting drought- and rust-resistant KALRO seed varieties", "Host-plant resistance"),
            ],
            "Effective IPM layers preventative cultural, resistant, physical, and biological defences before considering synthetic pesticides.",
            "Distinguish living natural enemies (biological) from traps (mechanical) and farming practices (cultural)."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 2,
            "A 0.1-hectare vegetable plot requires 3,600 litres of actual root-zone water per day. Furrow irrigation operates at 50% efficiency, whereas drip irrigation operates at 90% efficiency.",
            "How many litres of water per day does the farmer SAVE by switching from furrow irrigation to drip irrigation?",
            "3,200 litres per day",
            ["1,800 litres per day", "4,000 litres per day", "7,200 litres per day"],
            "Furrow water needed = 3,600 / 0.50 = 7,200 L. Drip water needed = 3,600 / 0.90 = 4,000 L. Daily saving = 7,200 - 4,000 = 3,200 litres.",
            "Divide 3,600 by 0.50 and by 0.90, then find the difference."
        ),
        make_fill(
            "HARD", 1,
            "Complete the food-safety term for the mandatory waiting time between spraying a crop with a pesticide and harvesting it for market.",
            "The minimum number of days a farmer must wait after spraying before harvesting produce safely is the Pre-Harvest ____ (PHI).",
            ["Interval", "interval"],
            "Respecting the Pre-Harvest Interval ensures chemical residues break down below legal Maximum Residue Limits (MRLs).",
            "The 'I' in PHI."
        ),
        make_num(
            "HARD", 0,
            "A standard 8 m by 15 m Kenyan greenhouse grows 400 indeterminate tomato plants, each yielding an average of 9 kg over a crop cycle. What is the total tomato harvest in kilograms?",
            "Total harvest = ____ kg",
            ["3600", "3,600"],
            "Total yield = 400 plants x 9 kg/plant = 3,600 kg (3.6 tonnes).",
            "Multiply 400 plants by 9 kg per plant."
        ),
        make_ordering(
            "HARD", 1,
            "Order the Integrated Pest Management (IPM) decision pyramid from FIRST preventative step to LAST resort.",
            [
                "Prevention via healthy soil, resistant varieties, crop rotation, and field hygiene",
                "Regular scouting and monitoring to identify pests and beneficial insects accurately",
                "Mechanical and biological interventions (traps, hand-picking, natural predators)",
                "Targeted application of approved low-toxicity pesticide only if economic threshold is crossed",
            ],
            "IPM prioritises prevention and ecological controls, reserving chemical intervention strictly as a targeted last resort.",
            "Start with prevention and place synthetic pesticide spraying last."
        ),
    ]


def build_agri_live_01() -> list[dict[str, Any]]:
    """Dairy Cattle Management and Breeding."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "Which dairy cattle breed is most famous in Kenya's Rift Valley and Central Highlands for producing the HIGHEST volume of milk per lactation?",
            "Holstein-Friesian (black and white)",
            ["Boran", "Small East African Zebu", "Sahiwal"],
            "Holstein-Friesians produce the highest milk volumes (often 20-35+ litres/day under good zero-grazing), while Jersey and Guernsey yield higher butterfat.",
            "Think of the iconic black-and-white high-yielding dairy cow."
        ),
        make_mcq(
            "EASY", 0,
            "What is the main purpose of feeding a dairy cow a balanced ration combining roughage (Napier grass/hay), concentrates (dairy meal), mineral licks, and plenty of clean water?",
            "To meet both body maintenance needs and high-volume milk production without losing body condition",
            [
                "To prevent the cow from drinking water",
                "To turn dairy cattle into beef steers",
                "To eliminate the need for clean housing",
            ],
            "Milk is ~87% water and rich in protein, energy, and calcium, so balanced roughage, concentrates, minerals, and ad-lib water are essential.",
            "Connect feed nutrients to maintenance plus milk synthesis."
        ),
        make_mcq(
            "EASY", 0,
            "Why should a dairy farmer use a strip cup to check the first few squirts of milk from each teat before milking?",
            "To detect early signs of mastitis (clots, flakes, or blood) before contaminating the whole milk bucket",
            [
                "To measure the butterfat percentage accurately",
                "To warm up the aluminium milk can",
                "To increase the cow's body temperature",
            ],
            "Early mastitis detection allows prompt veterinary treatment and prevents spoiled milk from ruining the entire batch.",
            "What udder infection shows up as clots or flakes on a dark strip cup?"
        ),
        make_mcq(
            "EASY", 1,
            "What is Artificial Insemination (AI) in dairy cattle breeding?",
            "Depositing carefully selected, disease-free bull semen into the reproductive tract of a cow on heat using a sterile insemination gun",
            [
                "Cloning a cow inside a greenhouse",
                "Allowing an untested neighbour's bull to mate with the herd",
                "Feeding hormones to calves to change their coat colour",
            ],
            "AI gives Kenyan smallholders affordable access to proven high-milk-yield genetics without the cost and disease risk of keeping a bull.",
            "Think about how a trained technician breeds a cow without a live bull on the farm."
        ),
        make_mcq(
            "EASY", 2,
            "Which serious protozoal tick-borne disease causes high fever, swollen lymph nodes, and heavy cattle mortality across East Africa?",
            "East Coast Fever (ECF)",
            ["Foot-and-mouth viral wart", "Avian Newcastle disease", "African swine fever"],
            "East Coast Fever is transmitted by the brown ear tick (Rhipicephalus appendiculatus), making regular tick control vital.",
            "Its name starts with 'East Coast...'."
        ),
        make_tf(
            "EASY", 0,
            "True or False: Dairy milk should be stored and transported in seamless food-grade aluminium or stainless-steel cans rather than narrow-necked plastic jerrycans.",
            True,
            "Plastic jerrycans trap milk fat in scratches and corners, harbouring bacteria that sour milk quickly; seamless metal cans sanitise thoroughly.",
            "Why does Kenya Dairy Board discourage plastic jerrycans for milk?"
        ),
        make_tf(
            "EASY", 1,
            "True or False: A key advantage of Artificial Insemination over natural bull mating is preventing the spread of venereal diseases such as brucellosis and vibriosis.",
            True,
            "Certified AI semen (e.g., from KAGRC Kabete) is rigorously screened for reproductive diseases.",
            "Compare disease transmission between a shared village bull and screened AI straws."
        ),
        make_fill(
            "EASY", 0,
            "Complete the name of the first nutrient- and antibody-rich milk produced by a cow immediately after calving that newborn calves must drink within hours.",
            "A newborn calf must receive ____ within the first 2-6 hours of birth to gain passive immunity against diseases.",
            ["colostrum", "Colostrum"],
            "Colostrum is packed with immunoglobulins (antibodies), vitamins, and energy essential for calf survival.",
            "The thick yellowish first milk after calving."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "Why is zero-grazing (stall-feeding in a well-designed cubicles unit) widely adopted by dairy farmers in densely populated counties like Kiambu, Murang'a, and Nyeri?",
            "It maximises milk output on small land parcels, conserves cow energy, simplifies manure collection, and reduces tick exposure",
            [
                "It requires at least 50 acres of open rangeland per cow",
                "It eliminates the need to cut fodder or provide water",
                "It prevents cows from ever producing manure",
            ],
            "Zero-grazing units with clean sleeping cubicles, concrete walkways, and feed troughs protect dairy cows from ticks and energy wasted walking.",
            "Think about land size, energy conservation, and tick control in Central Kenya."
        ),
        make_mcq(
            "MEDIUM", 1,
            "Following the 'AM-PM Rule' for Artificial Insemination, if a dairy farmer notices a cow standing to be mounted (clear heat signs) at 7:00 AM, when is the optimal time for insemination?",
            "Late afternoon or evening of the same day (around 12 hours after heat onset)",
            [
                "Seven days later",
                "Immediately before the cow shows any heat signs",
                "Only after the cow has calved",
            ],
            "Ovulation occurs roughly 10-14 hours after standing heat ends, so inseminating ~12 hours after detecting standing heat maximises conception.",
            "Recall the AM-PM rule: seen in the morning, inseminate in the afternoon/evening."
        ),
        make_mcq(
            "MEDIUM", 2,
            "How should a farmer control internal parasites (roundworms and liver flukes) in a dairy herd effectively?",
            "Follow a scheduled deworming programme with broad-spectrum anthelmintics, rotate pastures, and avoid grazing in marshy snail-infested areas",
            [
                "Spray acaricide onto the cow's ears only",
                "Stop giving dairy cows drinking water",
                "Feed cows dry sawdust every evening",
            ],
            "Dewormers clear adult worms, while avoiding swampy snail habitats breaks the liver fluke life cycle.",
            "Combine targeted deworming with breaking the parasite's environmental cycle."
        ),
        make_scenario(
            "MEDIUM", 0,
            "A farmer in Eldoret washes the cow's udder with warm clean water, dries each teat with a single-use clean towel, tests with a strip cup, milks gently within 7 minutes, and dips teats in iodine solution afterwards.",
            "Why is post-milking teat dipping in antiseptic iodine solution so important?",
            "The teat canal remains slightly open right after milking, so antiseptic dip seals and protects it from mastitis-causing bacteria",
            [
                "It turns the milk yellow for higher market value",
                "It stops the cow from eating Napier grass",
                "It permanently closes the teat canal",
            ],
            "Post-milking teat dipping and keeping the cow standing with fresh feed for 30 minutes sharply reduce mastitis infections.",
            "Think about the teat canal staying open for 20-30 minutes after milking."
        ),
        make_scenario(
            "MEDIUM", 1,
            "A smallholder in Nyeri keeps 3 dairy cows and compares keeping a breeding bull versus using Kenya Animal Genetic Resources Centre (KAGRC) Artificial Insemination services.",
            "Why is AI much more economical for a 3-cow smallholder farm?",
            "Feeding, housing, and managing a bull costs far more than paying for 3 AI services per year, and AI prevents inbreeding while offering superior genetics",
            [
                "A bull produces more milk than three cows",
                "AI guarantees twin calves every single month",
                "Bulls never eat fodder or require veterinary care",
            ],
            "Keeping a bull consumes fodder that could feed another lactating cow and risks inbreeding within a small herd.",
            "Compare the annual cost of feeding a bull versus paying for 3 AI straws."
        ),
        make_tf(
            "MEDIUM", 2,
            "True or False: Mixing acaricide dip or spray at weaker-than-recommended strength can cause ticks to develop chemical resistance.",
            True,
            "Under-dosing lets partly tolerant ticks survive and reproduce, rapidly creating acaricide-resistant tick populations.",
            "What happens when pests survive a weak chemical dose?"
        ),
        make_fill(
            "MEDIUM", 0,
            "Complete the term for resting a pregnant dairy cow from milking about 60 days before her next calving so her udder tissue regenerates and the foetus grows strongly.",
            "Stopping milking two months before expected calving is called ____ off the cow.",
            ["drying", "Drying"],
            "A 60-day dry period allows the mammary gland to repair and prepares the cow for peak milk output in the next lactation.",
            "The cow becomes a 'dry cow'—starts with 'dry-'."
        ),
        make_matching(
            "MEDIUM", 0,
            "Match each dairy cattle breed commonly kept in Kenya to its standout trait.",
            [
                ("Holstein-Friesian", "Highest milk volume per day (lower butterfat %)"),
                ("Jersey", "Compact size, heat tolerance, and highest butterfat %"),
                ("Ayrshire", "Hardy rust-and-white grazer balancing yield and resilience"),
                ("Sahiwal", "Dual-purpose Zebu breed adapted to semi-arid Kenyan ranches"),
            ],
            "Selecting a breed suited to local climate, feed availability, and market goals improves dairy profitability.",
            "Link Jersey to high butterfat and compact size, Friesian to top volume, and Sahiwal to semi-arid adaptability."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 0,
            "A dairy cow in Limuru produces 22 litres of milk per day. Her maintenance ration is met by good-quality Napier grass and hay, and the extension rule recommends 1 kg of dairy meal concentrate for every 2 litres of milk produced above the first 6 litres.",
            "How many kilograms of dairy meal concentrate should this cow receive daily?",
            "8 kg",
            ["11 kg", "16 kg", "4 kg"],
            "Milk above basal 6 L = 22 - 6 = 16 L. Concentrate required = 16 / 2 = 8 kg per day (split across morning and evening milking).",
            "Subtract 6 litres from 22 litres first, then divide by 2."
        ),
        make_fill(
            "HARD", 1,
            "Complete the length of a dairy cow's normal oestrus (heat) cycle in days, which farmers track closely to detect missed conceptions.",
            "A healthy non-pregnant dairy cow comes on heat approximately every ____ days.",
            ["21", "twenty-one"],
            "Tracking the 21-day oestrus cycle alerts farmers promptly if a cow fails to conceive after AI.",
            "Exactly three weeks."
        ),
        make_num(
            "HARD", 0,
            "A dairy farmer's Friesian cow averages 18 litres of milk per day over a 300-day lactation. If milk is sold to a local dairy cooperative at KES 50 per litre, what is the gross lactation revenue in KES?",
            "Gross revenue = KES ____",
            ["270000", "270,000"],
            "Total milk = 18 L/day x 300 days = 5,400 L. Gross revenue = 5,400 x KES 50 = KES 270,000.",
            "Multiply 18 by 300 to get total litres, then multiply by KES 50."
        ),
        make_ordering(
            "HARD", 0,
            "Arrange the hygienic hand-milking routine for a dairy cow in the correct sequence from FIRST to LAST.",
            [
                "Restrain cow gently, offer concentrate feed, and wash hands and udder with warm clean water",
                "Dry teats with a clean towel and check foremilk from each quarter using a strip cup",
                "Milk rapidly and gently using full-hand squeezing into a seamless metal milk can",
                "Apply post-milking antiseptic teat dip, sieve/cool the milk, and record the yield",
            ],
            "Following a calm, consistent, hygienic milking sequence stimulates oxytocin let-down and keeps milk bacterial counts low.",
            "Start with washing/feeding, then strip-cup check, milking, and post-milking teat dipping."
        ),
    ]


def build_agri_live_02() -> list[dict[str, Any]]:
    """Livestock Diseases, Biosecurity and Aquaculture."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "What is the primary purpose of vaccinating healthy livestock against diseases like Foot and Mouth Disease (FMD) or Newcastle Disease?",
            "To stimulate the animal's immune system to produce protective antibodies before exposure to the real pathogen",
            [
                "To cure animals that are already dying of starvation",
                "To replace drinking water in the poultry house",
                "To fatten livestock overnight without feed",
            ],
            "Vaccination is a proactive preventative measure that builds active immunity and stops costly herd outbreaks.",
            "Does a vaccine prevent disease beforehand or act as a food supplement?"
        ),
        make_mcq(
            "EASY", 0,
            "Why should newly purchased cattle, goats, or poultry be kept in quarantine (isolated from the main herd) for 14-21 days?",
            "To observe them for incubating infectious diseases before they can infect existing healthy animals",
            [
                "To stop them from eating balanced rations",
                "To make them forget their previous farm",
                "To reduce their market weight",
            ],
            "Quarantine is a foundational biosecurity barrier that catches latent infections before they spread farm-wide.",
            "Think about animals carrying a disease that has not shown symptoms yet."
        ),
        make_mcq(
            "EASY", 1,
            "Which two freshwater fish species are the most widely farmed in smallholder aquaculture ponds across Kenya (e.g., Kirinyaga, Kisumu, and Kakamega)?",
            "Nile tilapia (Oreochromis niloticus) and African catfish (Clarias gariepinus)",
            ["Atlantic salmon and Arctic cod", "Bluefin tuna and swordfish", "Goldfish and seahorses"],
            "Nile tilapia and African catfish tolerate warm Kenyan pond temperatures, grow rapidly on formulated pellets, and enjoy strong local demand.",
            "Think of the two freshwater fish common in Kenyan fish ponds and markets."
        ),
        make_mcq(
            "EASY", 1,
            "Why do aquaculture farmers fertilise a newly limed fish pond with animal manure or inorganic fertiliser before stocking fingerlings?",
            "To stimulate a healthy green bloom of phytoplankton (microscopic algae) that serves as natural food and produces oxygen",
            [
                "To make the pond water completely toxic to fish",
                "To seal cracks in plastic pond liners",
                "To freeze the pond surface at night",
            ],
            "Phytoplankton forms the base of the pond food chain for tilapia and releases dissolved oxygen through photosynthesis.",
            "What gives a fertile tilapia pond its greenish colour?"
        ),
        make_mcq(
            "EASY", 2,
            "What does Feed Conversion Ratio (FCR) measure in poultry, pig, or fish farming?",
            "The kilograms of feed consumed to produce 1 kilogram of animal weight gain",
            [
                "The price of a bag of dairy meal in KES",
                "The number of eggs laid per square metre of land",
                "The depth of a fish pond in metres",
            ],
            "FCR = Total feed consumed (kg) / Total live weight gained (kg). A LOWER FCR means better feed efficiency and higher profit.",
            "Compare feed put in versus meat weight gained."
        ),
        make_tf(
            "EASY", 0,
            "True or False: Placing a disinfectant footbath at the entrance of a poultry house and restricting unnecessary visitors are effective farm biosecurity practices.",
            True,
            "Pathogens such as Newcastle and Gumboro viruses frequently enter poultry units on dirty boots, tyres, and borrowed equipment.",
            "Think about how viruses hitchhike onto a farm on shoes."
        ),
        make_tf(
            "EASY", 2,
            "True or False: A lower Feed Conversion Ratio (such as 1.5) is MORE efficient and profitable than a higher Feed Conversion Ratio (such as 3.0).",
            True,
            "An FCR of 1.5 means only 1.5 kg of feed is needed per kg of weight gain, whereas 3.0 requires twice as much feed for the same weight.",
            "Would you rather spend 1.5 kg or 3.0 kg of feed to grow 1 kg of fish?"
        ),
        make_fill(
            "EASY", 1,
            "Complete the name of the young juvenile fish (usually 5-10 g) bought from a hatchery to stock a fish pond.",
            "Young fish stocked into an aquaculture pond are called ____.",
            ["fingerlings", "Fingerlings"],
            "Healthy monosex (all-male) tilapia fingerlings grow uniformly without overcrowding the pond through unwanted breeding.",
            "Named because they are roughly the size of a human finger."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "What is a 'notifiable disease' (such as Anthrax, Rift Valley Fever, or Foot and Mouth Disease) in Kenya's veterinary regulations?",
            "A highly contagious or zoonotic disease that farmers MUST immediately report to county veterinary authorities",
            [
                "A minor skin scratch that needs no attention",
                "A disease that only affects wild fish in oceans",
                "A nutritional disorder treated by adding extra salt",
            ],
            "Prompt reporting enables veterinary officers to impose movement quarantines and ring vaccination to protect the wider livestock sector.",
            "Look at the word 'notifiable'—meaning authorities must be notified."
        ),
        make_mcq(
            "MEDIUM", 1,
            "Why do commercial tilapia farmers in Kenya prefer stocking 'monosex' (all-male) Nile tilapia fingerlings rather than mixed-sex fingerlings?",
            "Males grow faster and all-male stocking prevents uncontrolled breeding that causes pond overcrowding and stunted fish",
            [
                "Female tilapia cannot swim in freshwater ponds",
                "All-male fish never need dissolved oxygen",
                "Monosex tilapia do not require any pond water",
            ],
            "Mixed-sex tilapia breed early, filling the pond with thousands of tiny, unmarketable fish competing for food and oxygen.",
            "Think about what happens when fish breed uncontrollably in a small pond."
        ),
        make_mcq(
            "MEDIUM", 1,
            "If a fish farmer observes tilapia gasping at the water surface early in the morning (around 6:00 AM), what is the most likely water-quality emergency?",
            "Critically low dissolved oxygen (DO) caused by overnight respiration of fish and excessive algae",
            [
                "Excessive dissolved oxygen poisoning the fish",
                "Too much sunlight at midnight",
                "Water salinity turning into ocean brine",
            ],
            "Algae produce oxygen in daylight but consume oxygen at night; flushing with fresh aerated water and stopping overfeeding restores DO.",
            "Remember that plants and algae respire (use oxygen) during the night."
        ),
        make_scenario(
            "MEDIUM", 0,
            "A dairy farmer in Kajiado suspects a cow has died suddenly of Anthrax, showing dark unclotted blood from body openings.",
            "What is the STRICT biosecurity rule regarding this carcass?",
            "Do NOT open or slaughter the carcass; report immediately to a veterinary officer for deep burial or incineration to prevent spore contamination",
            [
                "Open the carcass immediately to inspect the lungs",
                "Share the meat with neighbours after boiling briefly",
                "Leave the carcass beside a community water pan",
            ],
            "Opening an anthrax carcass exposes bacteria to air, forming hardy spores that contaminate soil for decades and infect humans (zoonosis).",
            "Recall why anthrax carcasses must NEVER be opened."
        ),
        make_scenario(
            "MEDIUM", 2,
            "A broiler poultry farmer in Kiambu raises a batch of chickens that gain a total of 200 kg of live weight after eating 360 kg of broiler pellets.",
            "Calculate the Feed Conversion Ratio (FCR) for this batch.",
            "1.8",
            ["0.56", "2.8", "1.5"],
            "FCR = Total feed consumed / Total weight gain = 360 / 200 = 1.8.",
            "Divide 360 kg of feed by 200 kg of weight gained."
        ),
        make_tf(
            "MEDIUM", 1,
            "True or False: A Secchi disc (black-and-white disc lowered into pond water) helps fish farmers judge plankton density; an ideal visibility depth is roughly 30-40 cm.",
            True,
            "Visibility below 20 cm signals overly dense algae (risking oxygen crashes), while above 60 cm indicates too little natural food.",
            "Recall how the Secchi disc measures water turbidity/greenness."
        ),
        make_fill(
            "MEDIUM", 0,
            "Complete the medical term for infectious diseases (such as Brucellosis, Anthrax, and Rabies) that can be transmitted from animals to humans.",
            "Diseases that jump from animals to human beings are called ____ diseases.",
            ["zoonotic", "Zoonotic", "zoonoses"],
            "Strong livestock biosecurity, pasteurising milk, and vaccinating animals protect both farm income and human public health.",
            "Starts with 'zoo-' (relating to animals)."
        ),
        make_matching(
            "MEDIUM", 0,
            "Match each livestock disease to its primary cause or control measure.",
            [
                ("Newcastle Disease (poultry)", "Viral disease prevented by regular eye-drop or drinking-water vaccination"),
                ("Anthrax (cattle/goats)", "Bacterial zoonosis; never open carcass and vaccinate annually"),
                ("Coccidiosis (chicks)", "Protozoal gut disease controlled by dry litter and anticoccidials"),
                ("Foot and Mouth Disease (cattle)", "Highly contagious viral disease causing mouth/hoof blisters; controlled by vaccination and quarantine"),
            ],
            "Matching each disease to its pathogen and prevention protocol keeps Kenyan herds and flocks productive.",
            "Distinguish poultry viral (Newcastle), chick litter protozoal (Coccidiosis), and cattle viral/bacterial diseases."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 2,
            "A Kisumu aquaculture farmer stocks 1,000 tilapia fingerlings. After 3 months, the average fish weight is 150 g (0.15 kg). The feeding guide recommends feeding 3% of total fish biomass per day.",
            "How many kilograms of floating fish pellets should the farmer feed the pond per day?",
            "4.5 kg",
            ["45 kg", "1.5 kg", "3.0 kg"],
            "Total biomass = 1,000 x 0.15 kg = 150 kg. Daily ration = 3% of 150 kg = 0.03 x 150 = 4.5 kg/day.",
            "Find total fish biomass in kg first (1,000 x 0.15), then take 3%."
        ),
        make_fill(
            "HARD", 1,
            "Complete the aquaculture management practice of keeping African catfish together with Nile tilapia in a pond so the catfish eat excess tilapia fry.",
            "Raising two compatible fish species together in the same pond is known as ____.",
            ["polyculture", "Polyculture"],
            "Tilapia-catfish polyculture controls tilapia overpopulation naturally while producing two marketable fish harvests from one pond.",
            "Prefix 'poly-' (many) + 'culture'."
        ),
        make_num(
            "HARD", 2,
            "A fish farmer harvests 400 kg of tilapia weight gain after feeding 640 kg of floating pellets. What is the Feed Conversion Ratio (FCR)?",
            "FCR = ____",
            ["1.6"],
            "FCR = 640 kg / 400 kg = 1.6.",
            "Divide total feed (640 kg) by weight gain (400 kg)."
        ),
        make_ordering(
            "HARD", 1,
            "Order the steps for preparing an earthen fish pond in Kenya before stocking new Nile tilapia fingerlings.",
            [
                "Drain, desilt, and sun-dry the pond bottom to kill predators and disease organisms",
                "Apply agricultural lime to disinfect the pond bed and buffer water pH",
                "Fill with screened clean water and fertilise to develop a green phytoplankton bloom",
                "Acclimatise fingerlings in floating bags to match pond temperature before gentle release",
            ],
            "Proper pond preparation prevents predator losses, stabilises pH, establishes natural food, and avoids thermal shock at stocking.",
            "Start with draining/sun-drying and finish with acclimatising and releasing fingerlings."
        ),
    ]


def build_agri_biz_01() -> list[dict[str, Any]]:
    """Agricultural Value Chains and Post-Harvest Technology."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "What is an agricultural value chain?",
            "The full sequence of linked activities and actors—from input supply and production to processing, packaging, and retail—that adds value to a farm product",
            [
                "A metal chain used to pull a tractor plough",
                "A list of farm tools stored in a shed",
                "A single farmer eating all produce at home",
            ],
            "At every link in a value chain (e.g., fresh milk -> chilled milk -> yoghurt/cheese), value is added and jobs are created.",
            "Think of every step from 'farm to fork' or 'farm to export'."
        ),
        make_mcq(
            "EASY", 1,
            "Why is rapid 'cold-chain' chilling (cooling fresh milk to 4 degrees Celsius within 2 hours of milking) vital in Kenya's dairy value chain?",
            "Low temperatures sharply slow bacterial multiplication, keeping milk fresh for processing and preventing rejection at dairies",
            [
                "Cold water increases the volume of milk illegally",
                "Chilling turns raw milk directly into dry powder",
                "Bacteria multiply faster at 4 degrees Celsius than at 30 degrees Celsius",
            ],
            "Chilling centres operated by dairy cooperatives preserve raw milk quality across long rural collection routes.",
            "How does refrigeration affect bacteria that sour milk?"
        ),
        make_mcq(
            "EASY", 1,
            "What is the purpose of 'grading' Hass avocados in Murang'a before packing them for export?",
            "Sorting fruit by uniform size, maturity, and blemish-free quality so exporters meet strict international buyer standards and earn premium prices",
            [
                "Mixing damaged, unripe, and ripe fruit together in one sack",
                "Washing fruit in muddy river water",
                "Bruising the fruit skin to speed up ripening",
            ],
            "Uniform grading prevents entire export consignments from being rejected and allows second-grade fruit to go to local oil processing.",
            "Why do supermarkets and exporters want uniform, undamaged fruit?"
        ),
        make_mcq(
            "EASY", 2,
            "Which insect pest is notorious for boring into stored maize grain in Kenya and causing severe post-harvest losses?",
            "Larger grain borer (Prostephanus truncatus) and maize weevil (Sitophilus zeamais)",
            ["Honeybee (Apis mellifera)", "Dragonfly", "Earthworm"],
            "Weevils and larger grain borers destroy poorly dried, unprotected maize in traditional granaries within months.",
            "Think of the tiny beetles that turn stored maize kernels into dust."
        ),
        make_mcq(
            "EASY", 2,
            "How do hermetic storage bags (such as PICS triple-layer bags) protect dried maize and beans without chemical dust?",
            "They seal out oxygen so any insects inside suffocate, while preventing moisture re-entry",
            [
                "They spray synthetic insecticide automatically every hour",
                "They heat the grain to 100 degrees Celsius",
                "They freeze the grain using solar batteries",
            ],
            "Hermetic (airtight) storage depletes oxygen inside the bag, stopping insect reproduction safely and keeping grain chemical-free.",
            "Think about what 'hermetic' (airtight) does to oxygen inside the bag."
        ),
        make_tf(
            "EASY", 2,
            "True or False: Storing maize grain while its moisture content is still high (above 18%) encourages Aspergillus mould growth and dangerous aflatoxin contamination.",
            True,
            "Maize must be dried to 13.5% moisture content or below before storage to prevent carcinogenic aflatoxins.",
            "Does damp grain encourage mould and aflatoxins?"
        ),
        make_tf(
            "EASY", 0,
            "True or False: Value addition—such as processing fresh mangoes into dried mango slices or juice—extends shelf life and helps farmers avoid low harvest-gluts prices.",
            True,
            "Processing perishable fruits reduces post-harvest spoilage and lets farmers sell throughout the year at higher margins.",
            "Compare selling ripe mangoes during a glut versus selling packaged dried mangoes."
        ),
        make_fill(
            "EASY", 2,
            "Complete the name of the toxic fungal compound produced by Aspergillus moulds on poorly dried maize and groundnuts.",
            "Improperly dried maize stored in damp conditions risks contamination by ____, a dangerous fungal toxin.",
            ["aflatoxin", "Aflatoxin", "aflatoxins"],
            "Aflatoxin causes liver damage and leads to strict market rejections; proper drying on clean tarpaulins prevents it.",
            "Starts with 'afla-'."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "In Kenya's Hass avocado export value chain, which national regulatory body inspects orchards and packhouses and issues phytosanitary certificates confirming pest-free exports?",
            "Kenya Plant Health Inspectorate Service (KEPHIS)",
            ["Kenya Wildlife Service (KWS)", "Communications Authority of Kenya (CA)", "Kenya Maritime Authority (KMA)"],
            "KEPHIS enforces plant health standards, maturity checks, and phytosanitary certification so Kenyan produce accesses EU and Asian markets.",
            "Look for 'Plant Health Inspectorate' in the agency's name."
        ),
        make_mcq(
            "MEDIUM", 1,
            "Why should fresh tomatoes harvested in Kirinyaga be transported in rigid, ventilated plastic crates rather than tall, overstuffed woven sacks?",
            "Rigid crates prevent crushing and bruising of bottom layers while ventilation lets field heat escape, sharply cutting spoilage",
            [
                "Plastic crates weigh more than sacks so trucks burn extra fuel",
                "Overstuffed sacks keep tomatoes cooler than crates",
                "Crates prevent buyers from seeing the tomatoes",
            ],
            "Mechanical bruising accelerates rot and ethylene ripening; stackable plastic crates cut tomato transport losses from ~30% to under 5%.",
            "Think about what happens to tomatoes at the bottom of a heavy sack."
        ),
        make_mcq(
            "MEDIUM", 2,
            "Why is drying harvested maize on raised racks or clean tarpaulins far superior to drying directly on bare soil?",
            "It prevents soil-borne Aspergillus fungi, stones, and livestock manure from contaminating the grain",
            [
                "Bare soil dries maize faster than a dark tarpaulin",
                "Tarpaulins add extra moisture to the grain",
                "Maize needs soil particles mixed in for milling",
            ],
            "Soil is the primary reservoir of aflatoxin-producing fungi; clean tarpaulins or solar dryers keep grain hygienic and dry faster.",
            "Where do aflatoxin-producing mould spores live?"
        ),
        make_scenario(
            "MEDIUM", 1,
            "A farmers' cooperative in Nyeri installs a solar-powered cold room (walk-in cooler) at its collection centre for French beans and snow peas.",
            "How does removing 'field heat' immediately after harvest benefit the cooperative?",
            "It slows respiration and wilting, extending shelf life and giving the cooperative stronger bargaining power with exporters",
            [
                "It freezes the beans solid so they shatter during packing",
                "It eliminates the need to wash or grade the vegetables",
                "It doubles the weight of every bean pod",
            ],
            "Pre-cooling slows biological aging and moisture loss, preserving crispness and quality grades.",
            "Think about what cooling does to the respiration rate of freshly picked vegetables."
        ),
        make_scenario(
            "MEDIUM", 0,
            "A dairy cooperative in Meru collects 5,000 litres of raw milk daily, pasteurises 3,000 litres into packaged fresh milk pouches, and ferments 2,000 litres into branded yoghurt.",
            "What advantage does collective cooperative processing give smallholder dairy members?",
            "Economies of scale in chilling, quality testing, branding, and capturing higher retail value than individual raw-milk hawking",
            [
                "Members must buy individual pasteurisers for every cow",
                "It lowers the hygiene standards of milk",
                "It forces farmers to stop feeding dairy cattle",
            ],
            "Cooperatives pool small daily volumes into commercial batches that justify chilling, pasteurisation, and supermarket distribution.",
            "Think about why 500 smallholders achieve more together than alone."
        ),
        make_tf(
            "MEDIUM", 1,
            "True or False: Traceability codes on Kenyan export avocado and flower cartons allow overseas regulators to trace a batch back to the exact packhouse and farm if a quality issue arises.",
            True,
            "GlobalGAP and EU import rules require farm-to-packhouse traceability to guarantee food safety and rapid recalls if needed.",
            "What does 'traceability' allow buyers and inspectors to trace?"
        ),
        make_fill(
            "MEDIUM", 2,
            "Complete the maximum safe moisture percentage recommended before sealing maize grain into hermetic storage bags.",
            "Maize grain should be dried to a moisture content of ____% or below before hermetic storage.",
            ["13.5", "13", "13.5%"],
            "At 13.5% moisture or lower, moulds cannot grow and hermetic bags preserve grain cleanly for over a year.",
            "Between 13% and 14%."
        ),
        make_matching(
            "MEDIUM", 2,
            "Match each post-harvest technology to the agricultural loss it prevents.",
            [
                ("Hermetic (PICS) bags", "Storage weevil and larger grain borer damage in dry grains"),
                ("Solar tunnel dryer", "Mould, dust contamination, and slow drying of fruits/grains"),
                ("Stackable ventilated plastic crates", "Crushing and bruising of fresh tomatoes and mangoes in transit"),
                ("Milk chilling tank (4 degrees C)", "Rapid bacterial souring of raw milk before processing"),
            ],
            "Choosing the right post-harvest technology for each commodity dramatically raises marketable food supply without clearing extra land.",
            "Match each tool to the exact spoilage mechanism it stops."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 2,
            "A smallholder farmer in Makueni harvests 1,200 kg of mangoes. Without cold storage or drying, 25% spoil before sale, and the rest sell at KES 20/kg. By using ventilated crates and solar drying, losses drop to 5% and the average value rises to KES 30/kg.",
            "How much ADDITIONAL gross income does the farmer earn by adopting improved post-harvest handling?",
            "KES 16,200",
            ["KES 18,000", "KES 34,200", "KES 12,000"],
            "Before: 75% of 1,200 = 900 kg x KES 20 = KES 18,000. After: 95% of 1,200 = 1,140 kg x KES 30 = KES 34,200. Additional income = 34,200 - 18,000 = KES 16,200.",
            "Compute revenue before (900 x 20) and after (1,140 x 30), then subtract."
        ),
        make_fill(
            "HARD", 1,
            "Complete the international farm-assurance certification standard required by European supermarkets for Kenyan horticultural exporters.",
            "Kenyan avocado and French bean exporters commonly obtain ____GAP certification to prove safe, sustainable production.",
            ["Global", "GLOBAL", "global"],
            "GLOBALG.A.P. (Good Agricultural Practices) audits food safety, worker welfare, traceability, and environmental care.",
            "A worldwide standard—fill in the word before 'GAP'."
        ),
        make_num(
            "HARD", 0,
            "A farmer sells raw maize at KES 40/kg, whereas milling and packaging fortified maize flour yields KES 68/kg after KES 12/kg in milling and packaging costs. What is the NET extra profit per kilogram from value addition?",
            "Net extra profit = KES ____ per kg",
            ["16"],
            "Net value after milling = 68 - 12 = KES 56/kg. Extra profit over raw maize = 56 - 40 = KES 16/kg.",
            "Subtract milling/packaging cost (12) from flour price (68), then subtract raw maize price (40)."
        ),
        make_ordering(
            "HARD", 0,
            "Order the links in Kenya's Hass avocado export value chain from farm production to overseas retail.",
            [
                "Orchard cultivation, IPM pest scouting, and maturity testing (oil/dry-matter check)",
                "Careful harvesting with secateurs into padded crates and delivery to packhouse",
                "Washing, waxing, grading by size, KEPHIS phytosanitary inspection, and refrigerated packing",
                "Reefer-container sea freight from Mombasa Port to European wholesale and retail stores",
            ],
            "Every stage—from dry-matter maturity checks to reefer shipping—protects Kenya's global reputation for quality avocados.",
            "Start in the orchard and end with reefer sea freight to Europe."
        ),
    ]


def build_agri_biz_02() -> list[dict[str, Any]]:
    """Farm Budgeting, Credit and Digital Agribusiness."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "What is a farm enterprise budget?",
            "A financial plan estimating expected revenues, variable costs, fixed costs, and net profit for one specific farm activity (e.g., 1 acre of kale)",
            [
                "A map showing county administrative borders",
                "A weather forecast for the next 10 years",
                "A list of farm workers' birthdays",
            ],
            "Preparing an enterprise budget before planting helps farmers test whether a crop or livestock venture will be profitable.",
            "Focus on estimated income and expenses for one farm enterprise."
        ),
        make_mcq(
            "EASY", 0,
            "In farm accounting, what is the 'break-even point'?",
            "The level of output or sales where total revenue exactly equals total costs (zero profit and zero loss)",
            [
                "The maximum yield a farm can ever achieve",
                "The day a farmer buys a new tractor",
                "The point where expenses are double the revenue",
            ],
            "Knowing break-even yield or price tells a farmer the minimum sales needed to cover all production expenses.",
            "At break-even, profit is neither positive nor negative (KES 0)."
        ),
        make_mcq(
            "EASY", 1,
            "What is a SACCO (Savings and Credit Cooperative Society) in Kenyan agribusiness?",
            "A member-owned financial cooperative where farmers pool savings and access affordable development loans at reasonable interest rates",
            [
                "A government ministry that builds tarmac roads",
                "A chemical pesticide brand for maize",
                "A foreign airline operating cargo flights",
            ],
            "Farmer SACCOs (such as dairy and tea SACCOs) offer credit backed by member deposits and produce deliveries, often at lower rates than commercial loans.",
            "Expand the acronym: Savings and Credit Cooperative."
        ),
        make_mcq(
            "EASY", 1,
            "What is 'table banking' (chama) as practised by many Kenyan women and youth farming groups?",
            "A group-based savings and lending model where members pool contributions at regular meetings and immediately lend them to members at agreed low interest",
            [
                "Storing farm tools on top of a wooden table",
                "Depositing cash only in overseas European banks",
                "Selling wooden furniture at an agricultural show",
            ],
            "Table banking builds social capital, requires no land title deeds as collateral, and gives smallholders quick working capital for seeds and inputs.",
            "Think of a local chama pooling and lending savings right on the meeting table."
        ),
        make_mcq(
            "EASY", 2,
            "How does M-Pesa mobile money improve agribusiness operations for rural Kenyan farmers?",
            "It enables fast, secure cashless payments from buyers, instant input purchases, and builds digital transaction records useful for credit scoring",
            [
                "It physically transports bags of potatoes along highways",
                "It eliminates the need to harvest crops",
                "It guarantees zero rainfall during harvest",
            ],
            "Mobile money reduces the security risk of carrying cash from markets and creates verifiable income trails for microloans.",
            "Think of cashless payments, safety, and digital credit histories."
        ),
        make_tf(
            "EASY", 0,
            "True or False: Seeds, fertilisers, casual harvesting wages, and animal feeds are examples of VARIABLE costs because they change with the scale of production.",
            True,
            "Variable costs rise or fall directly with the acreage planted or number of animals kept, unlike fixed costs such as land rent.",
            "Do seed and feed expenses change if you double your farm size?"
        ),
        make_tf(
            "EASY", 1,
            "True or False: Unlike a bank loan, an agricultural grant (such as a youth climate-smart innovation grant) generally does NOT have to be repaid if used according to grant terms.",
            True,
            "Grants provide non-repayable seed capital, though they are competitive and require strict accountability and impact reporting.",
            "Compare a loan (must be repaid with interest) with a grant."
        ),
        make_fill(
            "EASY", 0,
            "Complete the basic profit formula used in every farm enterprise budget.",
            "Net Farm Profit = Total Revenue minus Total ____.",
            ["Costs", "costs", "Expenses", "expenses"],
            "Tracking every cash and non-cash cost accurately prevents farmers from mistaking gross sales for actual profit.",
            "What do you subtract from Total Revenue to find Profit?"
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "What is 'Gross Margin' in a farm enterprise budget?",
            "Total Revenue minus Total Variable Costs (before subtracting fixed overhead costs)",
            [
                "Total Revenue plus Fixed Costs",
                "Total Variable Costs divided by Land Size",
                "Fixed Costs minus Depreciation",
            ],
            "Gross Margin lets a farmer compare two competing enterprises (e.g., cabbages vs French beans) sharing the same fixed land and equipment.",
            "Gross Margin subtracts only variable costs from revenue."
        ),
        make_mcq(
            "MEDIUM", 1,
            "Before taking a KES 100,000 SACCO loan to expand a poultry unit, what is the MOST responsible financial check a farmer should perform?",
            "Verify that projected net cash flows comfortably cover loan principal plus interest even if egg prices dip by 15%",
            [
                "Borrow the maximum possible amount without reading interest terms",
                "Use the entire farm loan to buy luxury electronics",
                "Ignore feed costs in the repayment plan",
            ],
            "Stress-testing cash flow against price or yield drops prevents over-indebtedness and protects family assets.",
            "Think about repayment capacity under realistic or slightly tough market conditions."
        ),
        make_mcq(
            "MEDIUM", 2,
            "How do digital agribusiness platforms (such as M-Farm, DigiFarm, or iCow) empower Kenyan smallholder farmers?",
            "By delivering real-time wholesale market prices, weather alerts, agronomy tips, input ordering, and direct buyer linkages via SMS or smartphone apps",
            [
                "By replacing sunlight inside greenhouses",
                "By preventing farmers from checking Nairobi market prices",
                "By forcing farmers to sell exclusively to one middleman",
            ],
            "Price transparency via SMS/apps helps farmers negotiate fair farm-gate prices and time harvests for stronger markets.",
            "Think about information asymmetry—how real-time price data helps farmers negotiate."
        ),
        make_scenario(
            "MEDIUM", 0,
            "A farmer in Naivasha budgets KES 45,000 in total costs to grow 1 acre of cabbages. If cabbages sell at KES 30 per head at the farm gate, how many cabbages must she sell to break even?",
            "What is the break-even output?",
            "1,500 heads of cabbage",
            ["1,200 heads of cabbage", "4,500 heads of cabbage", "900 heads of cabbage"],
            "Break-even output = Total Costs / Selling Price per unit = 45,000 / 30 = 1,500 heads.",
            "Divide total costs (KES 45,000) by the price per cabbage (KES 30)."
        ),
        make_scenario(
            "MEDIUM", 2,
            "A youth agribusiness group in Kisii uses a free smartphone farm-record app to log daily egg collection, feed bags bought, and M-Pesa sales receipts.",
            "Why does keeping consistent digital farm records make it easier to secure agribusiness credit?",
            "Lenders can verify actual farm revenue, expenses, and profitability rather than guessing, reducing lending risk",
            [
                "Digital apps automatically waive all interest charges",
                "Banks only lend to farms with zero expenses",
                "Apps replace the need for hens to lay eggs",
            ],
            "Auditable financial records turn informal farming into a bankable agribusiness.",
            "What evidence do banks and SACCOs ask for before approving a business loan?"
        ),
        make_tf(
            "MEDIUM", 0,
            "True or False: Annual land rent, permanent farm fencing depreciation, and permanent manager salaries are classified as FIXED costs because they must be paid even if crop output is low.",
            True,
            "Fixed costs do not vary immediately with short-term production volume.",
            "Do you still pay annual land rent if your harvest is small?"
        ),
        make_fill(
            "MEDIUM", 1,
            "Complete the financial term for an asset (such as a land title deed, logbook, or SACCO shares) pledged to a lender as security for a loan.",
            "Security pledged by a borrower to guarantee repayment of a bank or SACCO loan is called ____.",
            ["collateral", "Collateral"],
            "Because many youth and women farmers lack land titles as collateral, SACCO guarantor models and group table banking widen credit access.",
            "Starts with 'collat-'."
        ),
        make_matching(
            "MEDIUM", 1,
            "Match each Kenyan agribusiness financing option to its defining feature.",
            [
                ("Agricultural SACCO", "Member-owned cooperative lending multiples of member savings"),
                ("Table Banking (Chama)", "Informal group pooling and instant short-term lending without title deeds"),
                ("Agricultural Grant", "Non-repayable funding awarded competitively for innovative projects"),
                ("Contract Farming Input Credit", "Buyer supplies quality seeds/fertiliser upfront and deducts cost at harvest"),
            ],
            "Understanding financing options helps farmers match capital sources to their farm size and risk profile.",
            "Link each funding model to how it is repaid (or not repaid)."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 0,
            "A Grade 9 school agribusiness club plans a 500-bird broiler project. Fixed costs (housing repair & feeders) are KES 18,000. Variable cost per bird (chick, feed, vaccines) is KES 340, and each mature bird sells at KES 520.",
            "How many birds must the club sell to break even?",
            "100 birds",
            ["35 birds", "150 birds", "53 birds"],
            "Contribution margin per bird = Selling price - Variable cost = 520 - 340 = KES 180. Break-even quantity = Fixed Costs / Contribution Margin = 18,000 / 180 = 100 birds.",
            "Find contribution per bird (520 - 340 = 180), then divide Fixed Costs (18,000) by 180."
        ),
        make_fill(
            "HARD", 2,
            "Complete the term for agricultural insurance (such as Kenya's KLIP or weather-index crop insurance) that pays farmers automatically when satellite rainfall data drops below a set threshold.",
            "Crop or livestock insurance triggered automatically by satellite rainfall or pasture data is called ____-based insurance.",
            ["index", "Index"],
            "Index-based insurance lowers claim-verification costs and delivers rapid payouts to drought-hit Kenyan farmers via M-Pesa.",
            "Triggered by a weather or vegetation ____ (5 letters)."
        ),
        make_num(
            "HARD", 0,
            "A farmer invests KES 60,000 in variable costs and KES 15,000 in fixed costs for an onion plot, and sells 2,500 kg of onions at KES 45/kg. Calculate the Net Profit in KES.",
            "Net profit = KES ____",
            ["37500", "37,500"],
            "Total Revenue = 2,500 x 45 = KES 112,500. Total Costs = 60,000 + 15,000 = KES 75,000. Net Profit = 112,500 - 75,000 = KES 37,500.",
            "Compute Revenue (2,500 x 45), subtract Total Costs (60,000 + 15,000)."
        ),
        make_ordering(
            "HARD", 0,
            "Order the steps for preparing a practical farm enterprise budget before launching a new greenhouse project.",
            [
                "Define production targets (crop variety, number of plants, expected yield per plant)",
                "Estimate expected gross revenue using conservative local market prices",
                "Itemise all variable input costs and allocated fixed overhead costs",
                "Calculate gross margin, net profit, and break-even yield to decide whether to proceed",
            ],
            "Building a conservative budget before spending capital protects farmers from unprofitable ventures.",
            "Start with production targets and finish with profit and break-even analysis."
        ),
    ]


# =============================================================================
# 7. PRE-TECHNICAL STUDIES (6 sub-strands x 20 = 120 questions)
# =============================================================================

def build_pretech_eng_01() -> list[dict[str, Any]]:
    """Isometric, Oblique and Sectional Views."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "At what angle above the horizontal are the two receding horizontal axes drawn in a standard ISOMETRIC pictorial drawing?",
            "30 degrees on both left and right sides",
            ["45 degrees on both sides", "60 degrees on both sides", "90 degrees on both sides"],
            "Isometric projection uses vertical lines and two receding axes at 30 degrees to the horizontal so all three axes are equally foreshortened.",
            "Remember the set-square angle used for isometric axes (30/60 set square)."
        ),
        make_mcq(
            "EASY", 0,
            "In an OBLIQUE pictorial drawing, how is the front face of the object oriented?",
            "Parallel to the drawing plane (showing its true shape and size), with receding lines typically drawn at 45 degrees",
            [
                "Tilted 30 degrees away on both sides",
                "Hidden behind a dashed cutting plane",
                "Compressed to half its vertical height",
            ],
            "Oblique drawing displays the front face in true shape (making circles on the front face easy to draw with a compass) while depth recedes at 45 degrees.",
            "Think about why circular fronts are easiest to draw in oblique projection."
        ),
        make_mcq(
            "EASY", 0,
            "Why do engineers include a SECTIONAL view on a technical drawing of a hollow valve or machine block?",
            "To reveal hidden internal features clearly by imagining the object cut open along a cutting plane",
            [
                "To make the drawing paper look more colourful",
                "To hide the exterior dimensions of the part",
                "To avoid using any scale or title block",
            ],
            "Sectioning slices away part of an object mentally so internal holes, wall thicknesses, and bores are drawn as solid visible outlines.",
            "Think of slicing an orange in half to see inside."
        ),
        make_mcq(
            "EASY", 1,
            "What does a drawing scale of 1:5 mean on a workshop blueprint?",
            "1 unit on the drawing represents 5 actual units on the real object (reduced to one-fifth size)",
            [
                "The drawing is 5 times larger than the real object",
                "The object must be built 5 times heavier",
                "Only 1 out of 5 dimensions is labelled",
            ],
            "Scale = Drawing size : Actual size. A 1:5 scale is a reduction scale used for larger items like furniture or gates.",
            "Remember the ratio format: Drawing : Reality."
        ),
        make_mcq(
            "EASY", 1,
            "Where is the standard Title Block located on an engineering drawing sheet, and what key information does it contain?",
            "Bottom-right corner; containing drawing title, scale, projection symbol, units, author name, and date",
            [
                "Dead centre of the page; containing only rough sketches",
                "Back of the sheet; containing shop receipts",
                "Top-left margin; containing only decorative borders",
            ],
            "Standard ISO/BS engineering conventions place the title block at the bottom right so folded prints show key identification immediately.",
            "Look at the corner where engineering sheets place their metadata box."
        ),
        make_tf(
            "EASY", 0,
            "True or False: In a sectional view, solid cut surfaces touched by the imaginary cutting plane are marked with evenly spaced thin diagonal lines called hatching (section lines), usually at 45 degrees.",
            True,
            "Cross-hatching distinguishes solid cut material from hollow spaces (like drilled bores), which remain unhatched.",
            "Recall what diagonal 45-degree lines indicate in a cross-section."
        ),
        make_tf(
            "EASY", 1,
            "True or False: A scale of 5:1 is an enlargement scale used to draw very tiny components such as watch gears or micro-screws.",
            True,
            "In 5:1, 5 mm on the drawing represents 1 mm on the actual component, magnifying fine details for clarity.",
            "Compare 5:1 (drawing bigger than object) with 1:5 (drawing smaller than object)."
        ),
        make_fill(
            "EASY", 1,
            "Complete the manufacturing term for the permissible upper and lower variation in a dimension (for example, 25.0 mm +/- 0.2 mm).",
            "The allowable range of variation in a manufactured component's dimension is called its ____.",
            ["tolerance", "Tolerance"],
            "No machine cuts to absolute mathematical perfection, so tolerances ensure mating parts fit reliably without excessive machining cost.",
            "Starts with 'toler-'."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "What is the key difference between CAVALIER oblique and CABINET oblique drawings?",
            "Cavalier oblique draws receding depth lines at full (100%) length, whereas Cabinet oblique halves (50%) the receding depth to look more natural",
            [
                "Cavalier uses 30-degree axes while Cabinet uses 90-degree axes",
                "Cabinet oblique omits the front face completely",
                "Cavalier oblique is used only for electrical circuits",
            ],
            "Full-length 45-degree receding lines look artificially elongated; Cabinet oblique halves depth lines to achieve realistic visual proportion.",
            "Recall which oblique style halves the depth to avoid distortion."
        ),
        make_mcq(
            "MEDIUM", 1,
            "A steel shaft manufactured in a Nairobi Jua Kali engineering workshop has a specified diameter of 40.0 mm +/- 0.15 mm. Which measured diameter is OUT OF TOLERANCE (rejected)?",
            "40.25 mm",
            ["39.90 mm", "40.12 mm", "39.85 mm"],
            "Acceptable range is 40.0 - 0.15 = 39.85 mm to 40.0 + 0.15 = 40.15 mm. Since 40.25 mm exceeds 40.15 mm, it fails inspection.",
            "Compute the lower limit (39.85 mm) and upper limit (40.15 mm) first."
        ),
        make_mcq(
            "MEDIUM", 2,
            "A Grade 9 Pre-Tech team designs a low-cost energy-saving jiko (improved cookstove) prototype. Which evaluation set best checks cost, safety, and sustainability?",
            "Checking material affordability for local households, heat-insulated handles/stability against burns, and reduced charcoal consumption with recyclable steel/clay",
            [
                "Painting the jiko bright neon pink without testing heat retention",
                "Making the jiko extremely heavy and expensive with imported titanium",
                "Removing the ceramic liner so it burns twice as much charcoal",
            ],
            "Good engineering design balances affordability (cost), user protection (safety), and low fuel/environmental footprint (sustainability).",
            "Make sure your choice addresses all three criteria: cost, safety, and sustainability."
        ),
        make_scenario(
            "MEDIUM", 0,
            "An engineering student draws a symmetrical cylindrical pulley with a central keyway bore. She wants to show BOTH the outside profile and the internal bore in a single view.",
            "Which type of sectional view is specifically designed for symmetrical objects to show half exterior and half interior?",
            "Half-section view",
            ["Full-section view", "Revolved external view", "Exploded isometric view"],
            "A half-section cuts away one imaginary quarter of a symmetrical part, displaying internal structure on one side of the centreline and exterior on the other.",
            "Notice she wants HALF exterior and HALF interior."
        ),
        make_scenario(
            "MEDIUM", 1,
            "A metal-fabrication workshop receives a drawing of a steel bracket scaled at 1:2. The drawing shows a length of 85 mm, with dimension text clearly stating '170'.",
            "When fabricating the bracket, what actual length of steel must the technician cut?",
            "170 mm",
            ["85 mm", "340 mm", "42.5 mm"],
            "Engineering dimensions ALWAYS state the true full-size finished measurement regardless of drawing scale; 85 mm x 2 = 170 mm confirms consistency.",
            "At 1:2 scale, multiply the drawn length (85 mm) by 2—and trust the stated dimension."
        ),
        make_tf(
            "MEDIUM", 0,
            "True or False: Standard engineering practice states that solid shafts, bolts, nuts, and thin webs cut lengthwise along their axes are NOT cross-hatched in assembly sectional views.",
            True,
            "Leaving fasteners and solid shafts unhatched makes assembly sections far easier to read and avoids misleading clutter.",
            "Think about assembly drawings—are bolts hatched when cut lengthwise?"
        ),
        make_fill(
            "MEDIUM", 0,
            "Complete the line type used to indicate the exact path of an imaginary slice on a plan or elevation before drawing a sectional view.",
            "The path where an object is imaginarily sliced open is shown by a ____ plane line (thick chain line with directional arrows).",
            ["cutting", "Cutting"],
            "Cutting plane lines carry letters like A-A and arrows showing the direction in which the viewer looks at the cut face.",
            "It shows where the imaginary saw is '____' the object."
        ),
        make_matching(
            "MEDIUM", 0,
            "Match each engineering drawing line convention to its standard meaning.",
            [
                ("Continuous thick line", "Visible outlines and edges of an object"),
                ("Short dashed thin line", "Hidden internal edges behind a surface"),
                ("Thin chain line (long-short-long)", "Centrelines and axes of symmetry"),
                ("Evenly spaced 45-degree thin lines", "Hatching showing solid material cut in a section"),
            ],
            "Consistent ISO line conventions allow engineers and artisans worldwide to interpret drawings unambiguously.",
            "Match solid thick, dashed, chain, and diagonal lines to their technical roles."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 1,
            "A workshop machinist produces a pin of size 20.00 mm (+0.00 / -0.04 mm) to fit into a bushing hole of size 20.05 mm (+0.05 / -0.00 mm).",
            "What is the MAXIMUM possible clearance (gap) between the hole and the pin?",
            "0.14 mm",
            ["0.05 mm", "0.09 mm", "0.01 mm"],
            "Largest hole = 20.05 + 0.05 = 20.10 mm. Smallest pin = 20.00 - 0.04 = 19.96 mm. Maximum clearance = 20.10 - 19.96 = 0.14 mm.",
            "Subtract the smallest possible pin (19.96 mm) from the largest possible hole (20.10 mm)."
        ),
        make_fill(
            "HARD", 2,
            "Complete the engineering design term for building an early working test model of a product to test ergonomics, strength, and usability before mass production.",
            "An early functional test sample built to evaluate a design before full manufacture is called a ____.",
            ["prototype", "Prototype"],
            "Prototyping uncovers flaws cheaply and enables iterative design refinement.",
            "Starts with 'proto-' (first model)."
        ),
        make_num(
            "HARD", 1,
            "A school rainwater tank frame is 2,400 mm wide in reality. If it is drawn at a reduction scale of 1:20, what width in millimetres should be drawn on the paper?",
            "Drawn width = ____ mm",
            ["120"],
            "Drawn width = Actual width / 20 = 2,400 / 20 = 120 mm.",
            "Divide 2,400 mm by the scale factor 20."
        ),
        make_ordering(
            "HARD", 2,
            "Arrange the stages of the Engineering Design Process for creating a safer pedal-operated school handwashing station from FIRST to LAST.",
            [
                "Identify user needs, hygiene constraints, budget, and safety requirements",
                "Brainstorm concepts and produce scaled isometric and sectional working drawings",
                "Fabricate a working prototype using locally available steel and PVC parts",
                "Test prototype durability, water usage, and safety, then refine the final design",
            ],
            "Systematic engineering design moves from problem definition and technical drawings to prototyping, testing, and iteration.",
            "Start with defining needs/constraints and end with testing and refining."
        ),
    ]


def build_pretech_eng_02() -> list[dict[str, Any]]:
    """Simple Mechanisms, Gears and Structures."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    qs.append(make_mcq(
        "EASY", 0,
        "Which type of mechanical motion moves continuously in a straight line in one direction, such as a sliding workshop drawer or an SGR train on a straight track?",
        "Linear motion",
        ["Rotary motion", "Oscillating motion", "Reciprocating motion"],
        "Linear motion travels along a straight path without reversing or spinning.",
        "Notice the word 'line' inside the answer."
    ))
    qs.append(make_mcq(
        "EASY", 0,
        "A tailor's sewing machine needle moves repeatedly up and down along a straight line. What type of motion is this?",
        "Reciprocating motion",
        ["Rotary motion", "Oscillating motion", "Random motion"],
        "Reciprocating motion is repetitive back-and-forth or up-and-down movement along a straight line (like engine pistons or hacksaw blades).",
        "Straight-line back-and-forth motion is called ____."
    ))
    qs.append(make_mcq(
        "EASY", 0,
        "A playground swing or clock pendulum moves repeatedly back and forth along a curved arc. What type of motion is this?",
        "Oscillating motion",
        ["Linear motion", "Rotary motion", "Translational motion"],
        "Oscillating motion swings back and forth around a fixed pivot point along an arc.",
        "Think of a swinging pendulum—starts with 'O'."
    ))
    gr4 = round(48 / 16)
    qs.append(make_mcq(
        "EASY", 1,
        "A driver gear with 16 teeth meshes with a driven gear having 48 teeth. What is the gear ratio (Driven teeth : Driver teeth)?",
        f"{gr4}:1",
        ["1:3", "4:1", "32:1"],
        f"Gear Ratio = Driven teeth / Driver teeth = 48 / 16 = {gr4}:1 (output turns slower with 3x greater torque).",
        "Divide the driven gear's teeth (48) by the driver gear's teeth (16)."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "Why are bridges, roof rafters, and radio transmission masts in Kenya built out of interconnected TRIANGLES (trusses) rather than plain rectangles?",
        "A triangle is the only polygon that cannot change shape without changing the length of its sides, providing maximum structural rigidity",
        [
            "Triangles use twice as much steel as solid walls",
            "Rectangles cannot be bolted together",
            "Triangles absorb rainwater faster than beams",
        ],
        "Triangulation distributes loads through tension and compression along members, preventing collapse by racking.",
        "Try pushing the corner of a pinned square versus a pinned triangle—which stays rigid?"
    ))
    qs.append(make_tf(
        "EASY", 1,
        "True or False: When two meshed spur gears rotate together, they always spin in OPPOSITE directions (one clockwise, the other anticlockwise).",
        True,
        "Meshed external gear teeth push each other in opposite rotational senses; inserting an idler gear between them makes input and output spin the same way.",
        "Imagine two toothed wheels pushing against each other at their contact point."
    ))
    qs.append(make_tf(
        "EASY", 2,
        "True or False: An arch bridge carries loads primarily by transferring weight into compression along its curved stones or steel ribs down into its abutments.",
        True,
        "Arches excel with materials strong in compression (like stone and concrete), channelling downward loads outward and down into sturdy supports.",
        "Think about how a stone arch holds weight tightly together."
    ))
    qs.append(make_fill(
        "EASY", 2,
        "Complete the structural engineering term for bracing a frame with diagonal members to form rigid triangles.",
        "Strengthening a roof or bridge frame by dividing it into rigid triangles is called ____.",
        ["triangulation", "Triangulation"],
        "Triangulation turns flexible rectangular frames into rigid, lightweight trusses.",
        "Derived directly from the word 'triangle'."
    ))
    # 8 MEDIUM
    # Speed of driven gear: Driver = 20 teeth @ 600 rpm, Driven = 60 teeth => N2 = 600 * (20/60) = 200 rpm
    n9 = round(600 * 20 / 60)
    qs.append(make_mcq(
        "MEDIUM", 1,
        "In a posho mill gearbox, a 20-tooth driver gear spins at 600 rpm and meshes with a 60-tooth driven gear. What is the rotational speed of the driven gear?",
        f"{n9} rpm",
        ["1,800 rpm", "300 rpm", "120 rpm"],
        f"N_driven = N_driver x (T_driver / T_driven) = 600 x (20 / 60) = {n9} rpm.",
        "A larger driven gear spins slower: multiply 600 rpm by (20 / 60)."
    ))
    # Pulley speed ratio: Motor pulley D1 = 10 cm @ 1,200 rpm drives machine pulley D2 = 30 cm => N2 = 1200 * 10 / 30 = 400 rpm
    n10 = round(1200 * 10 / 30)
    qs.append(make_mcq(
        "MEDIUM", 1,
        "A chaff-cutter electric motor pulley of diameter 10 cm rotates at 1,200 rpm and drives a 30 cm cutter pulley via a V-belt. Calculate the speed of the cutter pulley.",
        f"{n10} rpm",
        ["3,600 rpm", "600 rpm", "300 rpm"],
        f"N2 = N1 x (D1 / D2) = 1,200 x (10 / 30) = {n10} rpm.",
        "Use D1 x N1 = D2 x N2."
    ))
    qs.append(make_mcq(
        "MEDIUM", 2,
        "When a horizontal timber beam bridges two walls and supports a heavy roof load in the middle, which two internal forces act on its TOP and BOTTOM surfaces?",
        "Compression on the top surface and tension (stretching) on the bottom surface",
        [
            "Tension on both top and bottom surfaces",
            "Compression on both top and bottom surfaces",
            "Torsion (twisting) only with zero bending",
        ],
        "Bending sags the middle downward, squeezing the upper fibres (compression) and stretching the lower fibres (tension).",
        "Bend a foam ruler downward in the middle: which side squeezes and which side stretches?"
    ))
    qs.append(make_scenario(
        "MEDIUM", 0,
        "Inside a motorcycle engine in a Kisumu repair garage, burning petrol pushes the piston straight down and up, while a crank-and-connecting-rod mechanism spins the rear wheel.",
        "What motion conversion does the crank-slider mechanism perform?",
        "Reciprocating motion of the piston into rotary motion of the crankshaft",
        [
            "Rotary motion into purely stationary friction",
            "Oscillating motion into linear heat loss",
            "Linear motion into magnetic levitation",
        ],
        "The crankshaft and connecting rod convert linear reciprocating piston strokes into smooth rotary motion to drive the wheels.",
        "Identify the piston's motion (up-and-down) and the wheel's motion (spinning)."
    ))
    qs.append(make_scenario(
        "MEDIUM", 1,
        "A bicycle rider in Eldoret climbs a steep hill by shifting to a smaller front chainring (24 teeth) and a larger rear sprocket (36 teeth).",
        "Why does this gear combination make pedalling uphill easier?",
        "It increases the gear ratio (1.5:1), trading wheel speed for higher mechanical torque at the rear wheel",
        [
            "It makes the bicycle lighter in mass",
            "It doubles the rear wheel speed per pedal turn",
            "It disconnects the chain from the pedals",
        ],
        "Gearing down means the pedals turn more times per wheel revolution, multiplying turning force (torque) to conquer steep gradients.",
        "Compare speed versus turning force (torque) when climbing a steep hill."
    ))
    qs.append(make_tf(
        "MEDIUM", 1,
        "True or False: Unlike two directly meshed gears, two pulleys connected by an open (uncrossed) V-belt rotate in the SAME direction.",
        True,
        "An open belt turns both pulleys in the same rotational sense; crossing the belt into a figure-of-eight reverses the driven pulley's direction.",
        "Visualise a bicycle chain or open fan belt wrapping around two pulleys."
    ))
    # Idler gear
    qs.append(make_fill(
        "MEDIUM", 1,
        "Complete the name of a middle gear inserted between a driver gear and a driven gear so that both spin in the SAME direction without changing the overall gear ratio.",
        "A middle gear placed between driver and driven gears to make them turn in the same direction is called an ____ gear.",
        ["idler", "Idler"],
        "An idler gear reverses direction once more so driver and driven match directions, while its tooth count cancels out of the gear ratio.",
        "Starts with 'idl-'."
    ))
    qs.append(make_matching(
        "MEDIUM", 2,
        "Match each structural force to its physical action on a bridge or building member.",
        [
            ("Tension", "Pulling or stretching force acting along a cable or tie"),
            ("Compression", "Pushing or squeezing force acting on a pillar or strut"),
            ("Shear", "Sliding force acting parallel to a cross-section (like scissors cutting a bolt)"),
            ("Torsion", "Twisting force acting around a drive shaft's axis"),
        ],
        "Engineers size steel cables, concrete pillars, bolts, and shafts according to the specific internal stresses they carry.",
        "Pair pulling (tension), squeezing (compression), slicing (shear), and twisting (torsion)."
    ))
    # 4 HARD
    # Compound gear train: Stage 1 (15 -> 45, ratio 3), Stage 2 (12 -> 36, ratio 3) => overall 9:1; input 1,800 rpm => output 200 rpm
    out17 = round(1800 / ((45 / 15) * (36 / 12)))
    qs.append(make_scenario(
        "HARD", 1,
        "A two-stage compound gear train has Stage 1 (15-tooth driver meshing with 45-tooth gear) sharing a shaft with Stage 2 (12-tooth gear meshing with 36-tooth final driven gear). The input shaft spins at 1,800 rpm.",
        "What is the overall gear ratio and final output speed?",
        f"Overall ratio 9:1; output speed {out17} rpm",
        ["Overall ratio 6:1; output speed 300 rpm", "Overall ratio 3:1; output speed 600 rpm", "Overall ratio 9:1; output speed 16,200 rpm"],
        f"Stage 1 ratio = 45/15 = 3; Stage 2 ratio = 36/12 = 3. Overall ratio = 3 x 3 = 9:1. Output speed = 1,800 / 9 = {out17} rpm.",
        "Multiply the two stage ratios (3 x 3 = 9), then divide 1,800 rpm by 9."
    ))
    qs.append(make_fill(
        "HARD", 2,
        "Complete the structural terms for truss members carrying tension versus compression.",
        "In a steel roof truss, a member carrying tension is called a tie, whereas a member carrying compression is called a ____.",
        ["strut", "Strut"],
        "Struts resist buckling under compressive loads, while slender ties resist tensile stretching.",
        "A 5-letter word starting with 'st-'."
    ))
    # Belt pulley: D1 = 15 cm @ 800 rpm, D2 = 25 cm => N2 = 800 * 15 / 25 = 480 rpm
    n19 = round(800 * 15 / 25)
    qs.append(make_num(
        "HARD", 1,
        "A workshop drill press motor pulley of diameter 15 cm spins at 800 rpm and drives a 25 cm spindle pulley via a V-belt. Calculate the spindle speed in rpm.",
        "Spindle speed = ____ rpm",
        [str(n19)],
        f"N2 = (D1 x N1) / D2 = (15 x 800) / 25 = {n19} rpm.",
        "Compute (15 x 800) / 25."
    ))
    qs.append(make_ordering(
        "HARD", 2,
        "Order the load path tracing how the weight of a lorry crossing a Kenyan truss bridge travels safely into the Earth.",
        [
            "Lorry tyres apply downward vertical live load onto the bridge road deck",
            "Cross-beams transfer deck load into the triangulated steel truss joints",
            "Truss ties (tension) and struts (compression) channel forces toward the bridge ends",
            "Bridge bearings and concrete abutments/piers transmit the load into bedrock foundations",
        ],
        "Tracing the load path ensures every structural element—deck, truss members, bearings, and foundations—is safely sized.",
        "Start at the lorry tyres on the deck and finish at the bedrock foundation."
    ))
    return qs


def build_pretech_elec_01() -> list[dict[str, Any]]:
    """AC/DC Circuits, Semiconductors and Logic Gates."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "What is the fundamental difference between Direct Current (DC) and Alternating Current (AC)?",
            "DC flows steadily in one direction (e.g., from batteries and solar panels), while AC reverses direction periodically (e.g., Kenya Power mains at 50 Hz)",
            [
                "DC only works in heavy industrial factories while AC powers wristwatches",
                "AC flows in one constant direction while DC reverses 50 times per second",
                "DC cannot pass through copper wires",
            ],
            "Kenya's national grid supplies 240 V AC at 50 Hz because transformers step AC voltages up/down efficiently; phones and laptops run internally on DC.",
            "Remember what 'Direct' vs 'Alternating' tells you about current direction."
        ),
        make_mcq(
            "EASY", 1,
            "What is the primary electronic function of a semiconductor DIODE?",
            "Allowing electric current to flow easily in only one direction (forward bias) while blocking it in the reverse direction",
            [
                "Storing large amounts of mechanical energy in a spring",
                "Generating 240 V AC from thin air",
                "Increasing the resistance of copper wire to infinity in both directions",
            ],
            "Diodes act like one-way valves for electricity and are used in rectifiers (converting AC to DC) and reverse-polarity protection.",
            "Think of a one-way valve for electric current."
        ),
        make_mcq(
            "EASY", 1,
            "What electronic component stores electrical energy temporarily in an electric field between two conductive plates and smooths ripples in power supplies?",
            "A capacitor",
            ["A resistor", "A fuse", "An LED"],
            "Capacitors charge and discharge rapidly, smoothing DC power supplies, filtering signals, and providing timing delays.",
            "Its unit of measurement is the farad (F) or microfarad (uF)."
        ),
        make_mcq(
            "EASY", 2,
            "In a 2-input AND logic gate, when is the output HIGH (1)?",
            "ONLY when BOTH input A and input B are HIGH (1)",
            [
                "Whenever at least one input is HIGH (1)",
                "Only when both inputs are LOW (0)",
                "Whenever input A is LOW (0)",
            ],
            "An AND gate outputs 1 if and only if A = 1 AND B = 1 (truth table: 00->0, 01->0, 10->0, 11->1).",
            "Think of the everyday meaning of the word 'AND': both conditions must be true."
        ),
        make_mcq(
            "EASY", 2,
            "What does a NOT logic gate (inverter) output when its single input is 1 (HIGH)?",
            "0 (LOW)",
            ["1 (HIGH)", "2", "Undefined"],
            "A NOT gate always inverts its binary input: 1 becomes 0, and 0 becomes 1.",
            "A NOT gate flips the input to its opposite state."
        ),
        make_tf(
            "EASY", 0,
            "True or False: Kenya Power mains electricity delivered to homes is Alternating Current (AC) at approximately 240 V and a frequency of 50 Hz.",
            True,
            "Kenya uses the 240 V / 50 Hz AC mains standard, reversing polarity 100 times (50 full cycles) per second.",
            "Check the voltage and frequency label on any Kenyan phone charger."
        ),
        make_tf(
            "EASY", 2,
            "True or False: A 2-input OR logic gate outputs 1 (HIGH) when input A = 0 and input B = 1.",
            True,
            "An OR gate outputs 1 whenever at least one input is 1 (00->0, 01->1, 10->1, 11->1).",
            "In an OR gate, does having one input equal to 1 suffice for output 1?"
        ),
        make_fill(
            "EASY", 1,
            "Complete the abbreviation for a Light-Emitting Diode widely used in indicator lamps and energy-saving bulbs.",
            "A semiconductor diode that glows when forward-biased is abbreviated as an ____.",
            ["LED", "led"],
            "LEDs convert electrical energy into light with high efficiency and long lifespans.",
            "Three capital letters: Light-Emitting Diode."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 1,
            "What are the two major uses of a semiconductor TRANSISTOR in modern electronic circuits?",
            "Acting as an electronic switch (in digital processors) and amplifying weak electrical signals (in radios and audio amplifiers)",
            [
                "Producing AC mains voltage from rainwater",
                "Replacing mechanical screws on wooden benches",
                "Blocking all electricity permanently like rubber",
            ],
            "A small base current controls a much larger collector-emitter current, enabling both high-speed digital switching and signal amplification.",
            "Recall the twin roles of transistors: switching and amplification."
        ),
        make_mcq(
            "MEDIUM", 1,
            "Why is an electromagnetic RELAY used when a low-voltage 5 V microcontroller needs to turn on a 240 V AC borehole water pump?",
            "The relay uses a small 5 V coil current to mechanically close isolated heavy-duty contacts, safely separating low-voltage electronics from 240 V mains",
            [
                "A relay converts 5 V DC directly into water pressure",
                "A relay reduces the pump power to 5 W",
                "Microcontrollers can directly handle 240 V AC without damage",
            ],
            "Electrical isolation protects delicate logic chips and human operators while switching high-current AC loads safely.",
            "Think about safe electrical isolation between 5 V control and 240 V power."
        ),
        make_mcq(
            "MEDIUM", 0,
            "What process converts Alternating Current (AC) from a Kenyan wall socket into Direct Current (DC) inside a smartphone charger?",
            "Rectification (using a bridge of diodes) followed by smoothing (using a capacitor)",
            ["Amplification using a loudspeaker", "Inversion using an AC motor", "Triangulation using a steel truss"],
            "A step-down transformer lowers voltage, a diode bridge rectifies AC into pulsing DC, and a capacitor smooths it into steady DC.",
            "Which circuit function turns AC into one-way DC?"
        ),
        make_scenario(
            "MEDIUM", 2,
            "A school science lab installs an automatic greenhouse cooling fan controlled by a 2-input AND gate. Input A = 1 when temperature > 30 degrees C; Input B = 1 when the main power switch is ON.",
            "If temperature is 34 degrees C (A = 1) and the main switch is OFF (B = 0), what is the AND gate output and fan state?",
            "Output = 0; the cooling fan stays OFF",
            ["Output = 1; the cooling fan turns ON", "Output = 1; the fan reverses", "Output = 0; the fan runs at half speed"],
            "For an AND gate, 1 AND 0 = 0, so the fan remains safely OFF whenever the main switch is turned off.",
            "Evaluate 1 AND 0 on the AND gate truth table."
        ),
        make_scenario(
            "MEDIUM", 1,
            "A Pre-Tech learner connects an LED directly across a 9 V battery without a series resistor, and the LED flashes brightly once before burning out permanently.",
            "What essential component was missing, and why?",
            "A current-limiting series resistor, because a forward-biased LED has very low resistance and draws excessive current without one",
            [
                "A second 9 V battery in series",
                "A 240 V AC mains plug",
                "A wooden insulator between the battery terminals",
            ],
            "A series resistor (e.g., 330-470 ohms for 9 V) limits current to the safe ~15-20 mA rating of a standard LED.",
            "What passive component restricts excess current flowing through an LED?"
        ),
        make_tf(
            "MEDIUM", 0,
            "True or False: Transformers operate on Alternating Current (AC) because a continuously changing magnetic field is needed to induce voltage in the secondary coil.",
            True,
            "Steady DC produces a static magnetic field that cannot continuously induce AC voltage in a transformer secondary coil—that is why grids transmit AC.",
            "Does electromagnetic induction require a changing or static magnetic field?"
        ),
        make_fill(
            "MEDIUM", 1,
            "Complete the name of the primary semiconductor element (found abundantly in quartz sand) used to manufacture diodes, transistors, and microchips.",
            "Most modern diodes, transistors, and solar cells are fabricated from purified ____.",
            ["silicon", "Silicon"],
            "Silicon's electrical conductivity can be precisely engineered by doping to form p-type and n-type semiconductors.",
            "Chemical symbol Si (atomic number 14)."
        ),
        make_matching(
            "MEDIUM", 1,
            "Match each electronic component to its primary circuit function.",
            [
                ("Diode", "Allows current flow in one direction only (rectification)"),
                ("Transistor", "Amplifies weak signals or acts as a fast electronic switch"),
                ("Capacitor", "Stores electrical charge temporarily and smooths DC ripples"),
                ("Relay", "Uses a low-voltage coil to switch an isolated high-voltage load"),
            ],
            "Recognising these four core components lets learners read and troubleshoot practical electronic circuits.",
            "Link one-way valve (diode), switch/amplifier (transistor), charge storage (capacitor), and isolated switch (relay)."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 2,
            "A security alarm circuit uses the logic expression: Output = (A OR B) AND (NOT C), where A = 1 (door open), B = 1 (window open), and C = 1 (security system disarmed by owner).",
            "Evaluate the Output when the door is closed (A = 0), the window is opened (B = 1), and the system is ARMED (C = 0).",
            "Output = 1 (alarm sounds)",
            ["Output = 0 (alarm stays silent)", "Output = 0 (system resets)", "Output = undefined"],
            "A OR B = 0 OR 1 = 1. NOT C = NOT 0 = 1. Finally, 1 AND 1 = 1, triggering the alarm.",
            "Evaluate (0 OR 1) first, then (NOT 0), then AND the two results."
        ),
        make_fill(
            "HARD", 1,
            "Complete the term for the polarity arrangement in which a diode's anode is connected to the positive terminal and cathode to the negative terminal so current conducts.",
            "When a diode is connected so that electric current flows through it easily, it is said to be ____-biased.",
            ["forward", "Forward"],
            "Forward bias lowers the depletion barrier (~0.7 V for silicon), allowing conduction; reverse bias widens the barrier and blocks current.",
            "Opposite of reverse-biased."
        ),
        make_num(
            "HARD", 1,
            "A standard red LED drops 2 V and operates safely at 0.02 A (20 mA) when powered by a 10 V DC supply. Using R = (V_supply - V_LED) / I, what series resistor value in ohms is required?",
            "Resistor value = ____ ohms",
            ["400"],
            "Voltage across resistor = 10 V - 2 V = 8 V. R = 8 V / 0.02 A = 400 ohms.",
            "Subtract 2 V from 10 V to get 8 V, then divide by 0.02 A."
        ),
        make_ordering(
            "HARD", 0,
            "Order the internal stages of a standard AC-to-DC regulated power adapter (like a laptop or phone charger plugged into a Kenyan wall socket).",
            [
                "240 V AC mains enters a step-down transformer to lower the AC voltage",
                "A diode bridge rectifier converts the low-voltage AC into pulsing one-way DC",
                "A smoothing capacitor reduces voltage ripples into steadier DC",
                "A voltage regulator outputs clean, constant DC (e.g., 5 V or 12 V) to the device",
            ],
            "Each stage transforms hazardous high-voltage AC into clean, low-voltage DC safe for sensitive digital circuits.",
            "Start with stepping down 240 V AC and finish with clean regulated DC output."
        ),
    ]


def build_pretech_elec_02() -> list[dict[str, Any]]:
    """Renewable Energy Systems and Workshop Automation."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    qs.append(make_mcq(
        "EASY", 0,
        "In an off-grid Kenyan solar PV home system, what is the role of the CHARGE CONTROLLER?",
        "Regulating voltage and current from the solar panels to prevent overcharging or deep over-discharging of the battery bank",
        [
            "Converting 12 V DC into 240 V AC for televisions",
            "Rotating the solar panel at 1,000 rpm",
            "Increasing household electricity consumption",
        ],
        "A PWM or MPPT charge controller protects deep-cycle batteries from damage, greatly extending battery lifespan.",
        "Think about what protects the battery from being overcharged by bright midday sun."
    ))
    qs.append(make_mcq(
        "EASY", 0,
        "Which component in a solar PV installation converts stored 12 V or 24 V Direct Current (DC) from batteries into 240 V Alternating Current (AC) for standard Kenyan appliances?",
        "An inverter",
        ["A rectifier", "A solar junction box", "A circuit breaker"],
        "An inverter converts DC battery power into 240 V / 50 Hz AC so standard TVs, printers, and fridges can run.",
        "Opposite of a rectifier—it 'inverts' DC into AC."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "In Kenya's standard 3-pin plug and household AC wiring colour code (harmonised BS/IEC standard), what colour is the LIVE (phase) wire?",
        "Brown (or Red in older wiring)",
        ["Blue", "Green and Yellow striped", "Pure White"],
        "Under the harmonised standard used in Kenya: Brown = Live (L), Blue = Neutral (N), and Green/Yellow striped = Earth (E).",
        "Remember: BRowN = live (Right pin), BLue = neutral (Left pin)."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "What is the safety function of the GREEN-AND-YELLOW EARTH wire in a metal-cased electric kettle or workshop drill?",
        "Providing a low-resistance path to the ground if a live wire touches the metal casing, tripping the breaker/fuse instantly to prevent electrocution",
        [
            "Carrying normal operating current back to the transformer",
            "Boosting the voltage from 240 V to 480 V",
            "Making the appliance consume less power",
        ],
        "Earthing diverts dangerous fault current safely to earth so the circuit breaker disconnects power before anyone receives a fatal shock.",
        "Think about what happens if a loose live wire touches a metal kettle body."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "Which electronic device acts as the programmable 'brain' in a simple workshop or smart-farm automation project (such as an Arduino board)?",
        "A microcontroller",
        ["A hand hacksaw", "A porcelain insulator", "A passive fuse"],
        "A microcontroller reads inputs from sensors, executes programmed logic, and triggers outputs like relays, motors, or buzzers.",
        "Think of the tiny programmable computer chip on an Arduino board."
    ))
    qs.append(make_tf(
        "EASY", 1,
        "True or False: A fuse or Miniature Circuit Breaker (MCB) must always be wired into the LIVE wire rather than the neutral wire so that tripping isolates the appliance from hazardous mains voltage.",
        True,
        "If a switch or fuse were placed on the neutral wire, the appliance would remain live at 240 V even when turned off or tripped.",
        "Which wire carries the dangerous 240 V potential relative to earth?"
    ))
    qs.append(make_tf(
        "EASY", 1,
        "True or False: Replacing incandescent bulbs with LED lamps significantly reduces electricity bills and extends battery backup time in off-grid solar systems.",
        True,
        "An 8 W LED gives roughly the same brightness as a 60 W incandescent bulb, cutting energy consumption by over 80%.",
        "Compare the wattage of an LED bulb versus an old filament bulb."
    ))
    qs.append(make_fill(
        "EASY", 1,
        "Complete the standard harmonised wire colour for the NEUTRAL conductor in a Kenyan 3-pin mains plug.",
        "In Kenya's standard 3-pin plug wiring, the neutral wire (left terminal) is insulated in ____.",
        ["blue", "Blue"],
        "Mnemonic: BLue goes to the Bottom-Left (Neutral); BRowN goes to the Bottom-Right (Live); Green/Yellow goes to the Top (Earth).",
        "Starts with 'bl-' (think: B-L = Bottom Left)."
    ))
    # 8 MEDIUM
    # Daily load: 4 LED bulbs x 10 W x 5 h = 200 Wh; 1 TV 60 W x 4 h = 240 Wh => Total = 440 Wh
    wh9 = 4 * 10 * 5 + 60 * 4
    qs.append(make_mcq(
        "MEDIUM", 0,
        "A rural home in Kitui runs four 10 W LED bulbs for 5 hours/day and one 60 W DC television for 4 hours/day. What is the total daily electrical energy demand in watt-hours (Wh)?",
        f"{wh9} Wh",
        ["100 Wh", "320 Wh", "640 Wh"],
        f"Bulbs = 4 x 10 x 5 = 200 Wh. TV = 60 x 4 = 240 Wh. Total daily demand = 200 + 240 = {wh9} Wh.",
        "Calculate Wh for bulbs (4 x 10 x 5) and TV (60 x 4), then add them."
    ))
    # Panel sizing: 600 Wh/day needed, 5 peak sun hours/day, 80% system efficiency => 600 / (5 * 0.8) = 150 W panel
    w10 = round(600 / (5 * 0.8))
    qs.append(make_mcq(
        "MEDIUM", 0,
        "A solar lighting setup requires 600 Wh per day. Assuming 5 peak sun hours per day in Turkana and an overall system efficiency of 80% (0.8), what minimum solar PV panel wattage is required?",
        f"{w10} W",
        ["120 W", "96 W", "300 W"],
        f"Panel power = Daily Wh / (Peak Sun Hours x Efficiency) = 600 / (5 x 0.8) = 600 / 4 = {w10} W.",
        "Divide 600 Wh by (5 hours x 0.80 efficiency)."
    ))
    qs.append(make_mcq(
        "MEDIUM", 2,
        "In a smart greenhouse automation circuit built by Grade 9 learners in Nakuru, which sensor detects dry soil to signal a microcontroller to open a drip-irrigation solenoid valve?",
        "A soil moisture sensor",
        ["An ultrasonic distance sensor", "A sound microphone", "A barometer"],
        "A soil moisture sensor measures electrical conductivity or capacitance in soil, sending a low-moisture signal to trigger automated watering.",
        "Which sensor directly measures how wet or dry the soil is?"
    ))
    qs.append(make_scenario(
        "MEDIUM", 2,
        "A school security light uses a Light-Dependent Resistor (LDR) connected to a microcontroller and a relay. During bright daylight the LDR resistance is low; at dusk its resistance rises sharply.",
        "How does this automated system save electricity for the school?",
        "It automatically switches security lamps ON at dusk and OFF at dawn, preventing lamps from being accidentally left on all day",
        [
            "It doubles the wattage of every security lamp",
            "It requires a guard to flip the breaker every 10 minutes",
            "It blocks sunlight from reaching solar panels",
        ],
        "Dusk-to-dawn sensor automation eliminates daytime energy waste reliably.",
        "Connect the LDR's light detection to eliminating daytime lamp waste."
    ))
    qs.append(make_scenario(
        "MEDIUM", 1,
        "An electrician inspects a workshop extension cord in Kisumu and notices the earth pin has been snapped off and the outer cable jacket is frayed, exposing copper strands.",
        "What is the ONLY safe action to take?",
        "Disconnect the cord from mains immediately, tag it out of service, and replace/repair it properly with a grounded 3-pin plug",
        [
            "Wrap the bare copper with paper masking tape and keep drilling",
            "Plug it in while standing on a wet concrete floor",
            "Bypass the fuse with a thick steel nail",
        ],
        "Damaged insulation and missing earthing create severe electrocution and fire hazards; faulty tools must be isolated immediately.",
        "Apply strict workshop electrical safety protocol."
    ))
    qs.append(make_tf(
        "MEDIUM", 0,
        "True or False: Deep-cycle solar batteries (or Lithium Iron Phosphate LiFePO4 batteries) are preferred over standard car starter batteries for solar PV storage because they tolerate repeated daily discharging and recharging.",
        True,
        "Car starter batteries have thin plates designed for brief high-current cranking and fail quickly under deep daily solar cycling.",
        "Compare starting a car engine (2 seconds) with powering lights all night."
    ))
    qs.append(make_fill(
        "MEDIUM", 0,
        "Complete the acronym for a smart solar charge controller technology that tracks the panel's Maximum Power Point to harvest up to 20-30% more energy than basic PWM controllers.",
        "A high-efficiency solar charge controller that continuously optimises panel voltage and current is called an ____ controller.",
        ["MPPT", "mppt"],
        "MPPT stands for Maximum Power Point Tracking, ideal for larger or variable-sunlight solar arrays.",
        "Take the initials of Maximum Power Point Tracking."
    ))
    qs.append(make_matching(
        "MEDIUM", 2,
        "Match each automation sensor to the physical quantity it measures.",
        [
            ("LDR (Light-Dependent Resistor)", "Ambient light intensity (day vs night)"),
            ("Thermistor / DHT11", "Temperature (and humidity in DHT11)"),
            ("PIR (Passive Infrared) sensor", "Human movement via body heat changes"),
            ("Ultrasonic sensor", "Distance to an object or water tank level using sound echoes"),
        ],
        "Sensors act as the 'eyes and ears' of automated workshop and agricultural systems.",
        "Link LDR to light, Thermistor to heat, PIR to motion, and Ultrasonic to echo distance."
    ))
    # 4 HARD
    # Battery sizing: 960 Wh daily load on a 12 V battery bank with 50% max Depth of Discharge (DoD)
    # Ah needed = 960 / (12 * 0.5) = 160 Ah
    ah17 = round(960 / (12 * 0.5))
    qs.append(make_scenario(
        "HARD", 0,
        "A rural dispensary solar backup system needs 960 Wh of night-time energy from a 12 V lead-acid deep-cycle battery bank. To preserve battery life, the maximum Depth of Discharge (DoD) is limited to 50% (0.5).",
        "What minimum battery capacity in ampere-hours (Ah) should the technician install?",
        f"{ah17} Ah",
        ["80 Ah", "120 Ah", "40 Ah"],
        f"Usable Ah needed = 960 Wh / 12 V = 80 Ah. Accounting for 50% max DoD: Total capacity = 80 / 0.5 = {ah17} Ah.",
        "Divide 960 Wh by 12 V first (= 80 Ah), then divide by 0.50 for 50% DoD."
    ))
    qs.append(make_fill(
        "HARD", 1,
        "Complete the safety device acronym installed in modern Kenyan distribution boards that detects tiny earth-leakage currents (~30 mA) and trips within milliseconds to prevent fatal electric shock.",
        "A Residual Current Device that trips rapidly upon detecting tiny current leakage through a person to earth is abbreviated as an ____.",
        ["RCD", "rcd", "RCCB", "ELCB"],
        "An RCD compares current flowing in the live and neutral wires; any mismatch >30 mA triggers immediate disconnection.",
        "Initials of Residual Current Device."
    ))
    # Inverter current draw: 600 W AC load from 12 V battery at 80% inverter efficiency => P_dc = 600/0.8 = 750 W; I = 750/12 = 62.5 A -> let's use 480 W at 80% => P_dc = 600 W => I = 600/12 = 50 A
    i19 = round((480 / 0.8) / 12)
    qs.append(make_num(
        "HARD", 0,
        "A 12 V solar inverter with 80% (0.8) efficiency powers a 480 W AC workshop load. How much DC current in amperes (A) does the inverter draw from the 12 V battery?",
        "DC current = ____ A",
        [str(i19)],
        f"DC input power = 480 W / 0.8 = 600 W. Current I = P / V = 600 W / 12 V = {i19} A.",
        "Divide 480 W by 0.8 to get DC input power, then divide by 12 V."
    ))
    qs.append(make_ordering(
        "HARD", 2,
        "Order the control loop of an automated smart-irrigation system powered by a microcontroller.",
        [
            "Input: Soil moisture sensor reads dry soil and sends an analogue/digital signal",
            "Process: Microcontroller compares reading against the programmed moisture threshold",
            "Output: Microcontroller energises a relay module to open the 12 V solenoid water valve",
            "Feedback: Sensor detects wet soil reaching target level and signals microcontroller to close the valve",
        ],
        "Closed-loop automation continuously senses, processes, acts, and checks feedback to save water accurately.",
        "Follow Input -> Process -> Output -> Feedback."
    ))
    return qs


def build_pretech_comp_01() -> list[dict[str, Any]]:
    """Algorithms, Flowcharts and Databases."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "What is an algorithm in computer science?",
            "A clear, finite, step-by-step sequence of instructions designed to solve a specific problem or perform a task",
            [
                "A physical monitor connected to a desktop computer",
                "A random collection of unlabelled wires",
                "A type of computer virus that deletes spreadsheets",
            ],
            "Algorithms can be expressed in plain steps, pseudocode, or flowcharts before coding in Python or Scratch.",
            "Think of a step-by-step recipe for solving a problem."
        ),
        make_mcq(
            "EASY", 0,
            "In a standard program flowchart, which geometric shape represents a DECISION (conditional branch such as 'Is score >= 50?')?",
            "A diamond (rhombus)",
            ["A rectangle", "An oval (terminator)", "A parallelogram"],
            "Diamonds represent yes/no or true/false decisions, rectangles represent processes, parallelograms represent input/output, and ovals mark Start/Stop.",
            "Which 4-sided pointed shape splits a flowchart into Yes and No paths?"
        ),
        make_mcq(
            "EASY", 1,
            "In a relational database table storing Kenyan Junior School learners, what is a PRIMARY KEY?",
            "A field (such as NEMIS UPI number or Admission_ID) whose value uniquely identifies every single record with no duplicates or nulls",
            [
                "A student's first name such as 'Brian' or 'Faith'",
                "The physical metal key to the computer laboratory",
                "The colour theme of the database software",
            ],
            "Because many learners share the same first name or age, a unique Primary Key prevents mix-ups between records.",
            "Which field must be 100% unique for every row in a table?"
        ),
        make_mcq(
            "EASY", 1,
            "In a database table called 'Books', each horizontal ROW representing one complete book (ISBN, Title, Author, Year) is called a ____, while each vertical COLUMN is called a ____.",
            "Record (row); Field (column)",
            ["Field (row); Record (column)", "Query (row); Form (column)", "Key (row); Table (column)"],
            "Tables organise data into vertical fields (attributes) and horizontal records (individual entries).",
            "Rows = Records; Columns = Fields."
        ),
        make_mcq(
            "EASY", 2,
            "Under Kenya's Data Protection Act (2019), which independent office oversees compliance and investigates personal data breaches across Kenya?",
            "Office of the Data Protection Commissioner (ODPC)",
            ["Kenya National Highways Authority (KeNHA)", "Kenya Meteorological Department", "Kenya Bureau of Standards (KEBS)"],
            "The ODPC enforces citizens' constitutional right to privacy (Article 31) and registers data controllers and processors.",
            "Look for 'Data Protection Commissioner' in the office's name."
        ),
        make_tf(
            "EASY", 0,
            "True or False: A loop (iteration) in pseudocode or a flowchart allows a program to repeat a block of instructions until a specified condition is met.",
            True,
            "Loops (FOR, WHILE, REPEAT-UNTIL) eliminate tedious repetition when processing lists of marks or transactions.",
            "What programming construct repeats instructions automatically?"
        ),
        make_tf(
            "EASY", 2,
            "True or False: Under Kenya's Data Protection Act (2019), a school or company may lawfully sell students' phone numbers and photos to third-party advertisers without consent.",
            False,
            "Personal data must be collected for explicit, legitimate purposes with informed consent (and parental/guardian consent for minors) and cannot be shared unlawfully.",
            "Think about consent and child-data protection under Kenyan law."
        ),
        make_fill(
            "EASY", 0,
            "Complete the flowchart symbol name used for Start and End (Stop) terminals.",
            "In a standard flowchart, the Start and Stop points are drawn inside an ____ (or rounded stadium) symbol.",
            ["oval", "Oval", "terminator", "Terminator"],
            "Ovals/terminators clearly show where algorithm execution begins and ends.",
            "A rounded egg-like shape (4 letters)."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "Trace the following pseudocode:\n  total = 0\n  FOR k = 1 TO 4:\n    total = total + (k * 2)\n  PRINT total\nWhat value is printed?",
            "20",
            ["10", "16", "24"],
            "k=1: total=2; k=2: total=2+4=6; k=3: total=6+6=12; k=4: total=12+8=20.",
            "Add 2 + 4 + 6 + 8 step by step."
        ),
        make_mcq(
            "MEDIUM", 0,
            "Trace this conditional pseudocode for score = 68:\n  IF score >= 80 THEN grade = 'EE'\n  ELSE IF score >= 60 THEN grade = 'ME'\n  ELSE IF score >= 40 THEN grade = 'AE'\n  ELSE grade = 'BE'\nWhat grade is assigned?",
            "'ME' (Meeting Expectation)",
            ["'EE' (Exceeding Expectation)", "'AE' (Approaching Expectation)", "'BE' (Below Expectation)"],
            "68 >= 80 is False, so it checks the next branch: 68 >= 60 is True, assigning 'ME' and skipping the remaining ELSE branches.",
            "Check each IF condition in order from top to bottom for score = 68."
        ),
        make_mcq(
            "MEDIUM", 1,
            "In a school database with two tables—'Learners' (Primary Key: Learner_ID) and 'Library_Loans' (Loan_ID, Learner_ID, Book_ISBN, Due_Date)—what is 'Learner_ID' called inside the 'Library_Loans' table?",
            "A Foreign Key",
            ["A Secondary Password", "A Null Record", "A Pie Chart"],
            "A Foreign Key in one table links directly to the Primary Key of another table, maintaining relational integrity without duplicating learner profiles.",
            "It references a Primary Key from another ('foreign') table."
        ),
        make_scenario(
            "MEDIUM", 2,
            "A Kisumu e-commerce startup collects customers' names, M-Pesa phone numbers, and delivery addresses to deliver textbooks. It also asks for customers' religion and medical history 'just in case'.",
            "Which principle of Kenya's Data Protection Act (2019) is the startup violating?",
            "Data minimisation and purpose limitation (collecting only personal data strictly necessary for the stated delivery purpose)",
            [
                "Right to high-speed fibre internet",
                "Open-source software licensing",
                "Hardware warranty coverage",
            ],
            "Under the Act, organisations must collect only adequate, relevant, and limited data strictly needed for the stated lawful purpose.",
            "Why does a textbook delivery app NOT need a customer's medical history?"
        ),
        make_scenario(
            "MEDIUM", 1,
            "A school bursar wants to list ONLY Grade 9 learners in the 'Students' database whose fee_balance > 0, sorted alphabetically by surname.",
            "Which database feature should the bursar use to retrieve and filter these exact records?",
            "A database Query",
            ["A hardware firewall", "A flowchart terminator", "An HTML stylesheet"],
            "Queries filter, sort, and combine records from database tables according to specified criteria (e.g., SQL SELECT ... WHERE fee_balance > 0 ORDER BY surname).",
            "Think of the database tool used to ask questions and filter records."
        ),
        make_tf(
            "MEDIUM", 0,
            "True or False: In a WHILE loop, if the loop condition never becomes False, the algorithm enters an infinite loop and fails to terminate.",
            True,
            "Every valid algorithm must terminate in a finite number of steps; forgetting to update the loop counter causes an infinite loop.",
            "What happens if a WHILE loop's stopping condition is never reached?"
        ),
        make_fill(
            "MEDIUM", 1,
            "Complete the standard database query language abbreviation used worldwide to create tables, insert records, and run queries.",
            "Structured Query Language is abbreviated as ____.",
            ["SQL", "sql"],
            "SQL (Structured Query Language) is the universal language for managing relational databases.",
            "Take the initials of Structured Query Language."
        ),
        make_matching(
            "MEDIUM", 0,
            "Match each flowchart symbol to its exact algorithmic role.",
            [
                ("Oval (Terminator)", "Start or Stop of the algorithm"),
                ("Parallelogram", "Input (reading data) or Output (displaying results)"),
                ("Rectangle", "Process step (calculation or variable assignment)"),
                ("Diamond", "Decision / conditional branch (IF-THEN-ELSE)"),
            ],
            "Standard flowchart symbols let programmers design and verify logic visually before writing code.",
            "Connect oval, parallelogram, rectangle, and diamond to their flowchart meanings."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 0,
            "Trace the following pseudocode:\n  x = 1\n  count = 0\n  WHILE x < 20:\n    x = x * 2\n    count = count + 1\n  PRINT count, x",
            "What exact values of count and x are printed when the loop terminates?",
            "count = 5, x = 32",
            ["count = 4, x = 16", "count = 5, x = 16", "count = 6, x = 64"],
            "Iterations: (1) x=2, c=1; (2) x=4, c=2; (3) x=8, c=3; (4) x=16, c=4 (16 < 20 is still True!); (5) x=32, c=5 (32 < 20 is False -> stop). Prints 5, 32.",
            "Keep doubling x (2, 4, 8, 16, 32) until x is NO LONGER less than 20."
        ),
        make_fill(
            "HARD", 2,
            "Complete the term for a person whose personal data is collected and processed by a school, hospital, or mobile app under Kenya's Data Protection Act.",
            "An identified or identifiable natural person to whom personal data relates is legally called a data ____.",
            ["subject", "Subject"],
            "Data subjects hold legal rights to be informed, access their data, request correction, and demand deletion of unlawful data.",
            "Pairs with 'data ____' (7 letters)."
        ),
        make_num(
            "HARD", 0,
            "Trace this pseudocode: s = 0; FOR n = 1 TO 5: IF n MOD 2 = 1 THEN s = s + n. What final value of s is produced?",
            "Final value of s = ____",
            ["9"],
            "n MOD 2 = 1 selects odd numbers in 1..5, which are 1, 3, and 5. Their sum s = 1 + 3 + 5 = 9.",
            "Add only the odd integers from 1 to 5 (1 + 3 + 5)."
        ),
        make_ordering(
            "HARD", 1,
            "Order the steps for designing a clean relational database for a Kenyan school library.",
            [
                "Identify core entities (Learners, Books, Loans) and their attributes (fields)",
                "Choose a unique Primary Key for each table (e.g., Learner_ID, Book_ISBN, Loan_ID)",
                "Link tables using Foreign Keys and assign proper data types (Text, Integer, Date)",
                "Build Queries and Forms with role-based privacy controls to protect learner data",
            ],
            "Structured database design eliminates data duplication and safeguards sensitive student records.",
            "Start by identifying entities/fields and finish with queries and privacy controls."
        ),
    ]


def build_pretech_comp_02() -> list[dict[str, Any]]:
    """Business Plans, Financial Statements and Taxation."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    qs.append(make_mcq(
        "EASY", 0,
        "Which section of a business plan summarises the entire proposal in 1-2 pages at the very beginning so investors or lenders can grasp the opportunity quickly?",
        "Executive Summary",
        ["Appendix of raw receipts", "Workshop cleaning roster", "Staff leave calendar"],
        "Although placed first, the Executive Summary is usually written last to distil the business idea, market, operations, and financial projections.",
        "Think of the opening summary read first by busy executives and lenders."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "What is the fundamental Accounting Equation that EVERY Balance Sheet must satisfy?",
        "Assets = Liabilities + Owner's Equity (Capital)",
        [
            "Assets = Revenue - Expenses",
            "Liabilities = Assets + Equity",
            "Equity = Assets + Liabilities",
        ],
        "Everything a business owns (Assets) is financed either by borrowed funds owed to others (Liabilities) or by the owner's investment and retained profit (Equity).",
        "Recall: Assets equal what is owed plus what the owner owns."
    ))
    gp3 = 120000 - 75000
    qs.append(make_mcq(
        "EASY", 1,
        "A stationery shop in Nakuru records monthly Sales Revenue of KES 120,000 and Cost of Goods Sold (COGS) of KES 75,000. What is its Gross Profit?",
        fmt_kes(gp3),
        [fmt_kes(195000), fmt_kes(45000 - 10000), fmt_kes(75000)],
        f"Gross Profit = Sales Revenue - Cost of Goods Sold = 120,000 - 75,000 = {fmt_kes(gp3)}.",
        "Subtract Cost of Goods Sold (75,000) from Sales Revenue (120,000)."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "What is the standard Value Added Tax (VAT) rate charged on most taxable goods and services in Kenya?",
        "16%",
        ["5%", "30%", "2%"],
        "Kenya's standard VAT rate is 16%, collected by VAT-registered businesses and remitted to the Kenya Revenue Authority (KRA).",
        "Check any Kenyan supermarket ETR/eTIMS receipt for the standard VAT percentage."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "Which government authority collects national taxes (such as Income Tax, PAYE, and VAT) and issues Personal Identification Numbers (PINs) in Kenya?",
        "Kenya Revenue Authority (KRA)",
        ["Central Bank of Kenya (CBK)", "County Assembly Clerk", "Kenya National Bureau of Statistics (KNBS)"],
        "KRA administers national tax collection and electronic tax invoicing (eTIMS) to fund public roads, schools, and hospitals.",
        "Remember the three-letter agency that issues KRA PINs."
    ))
    qs.append(make_tf(
        "EASY", 1,
        "True or False: Net Profit is calculated by subtracting operating expenses (such as rent, electricity, and salaries) from Gross Profit.",
        True,
        "Gross Profit = Sales - COGS; Net Profit = Gross Profit - Operating Expenses.",
        "Which expenses are deducted after Gross Profit to reach Net Profit?"
    ))
    qs.append(make_tf(
        "EASY", 2,
        "True or False: Operating a retail shop legally in a Kenyan town requires obtaining a Single Business Permit from the respective County Government.",
        True,
        "County governments issue Single Business Permits (trade licences) under devolved functions to regulate local commerce.",
        "Which level of government issues local Single Business Permits in Kenya?"
    ))
    qs.append(make_fill(
        "EASY", 1,
        "Complete the financial statement name that shows a business's Assets, Liabilities, and Owner's Equity on a specific date.",
        "A snapshot statement of Assets, Liabilities, and Equity on a given date is called a ____ Sheet (Statement of Financial Position).",
        ["Balance", "balance"],
        "It is called a Balance Sheet because Total Assets must always balance (equal) Liabilities + Equity.",
        "Assets must '____' Liabilities + Equity."
    ))
    # 8 MEDIUM
    # Net profit: Sales 250,000, COGS 140,000, Rent 25,000, Wages 35,000, Utilities 10,000 => GP=110,000, NP=40,000
    np9 = 250000 - 140000 - (25000 + 35000 + 10000)
    qs.append(make_mcq(
        "MEDIUM", 1,
        "A cybercafe and print shop in Eldoret has monthly Sales of KES 250,000, Cost of Paper/Toner (COGS) of KES 140,000, Rent of KES 25,000, Staff Wages of KES 35,000, and Electricity/Internet of KES 10,000. Calculate its Net Profit.",
        fmt_kes(np9),
        [fmt_kes(110000), fmt_kes(70000), fmt_kes(50000)],
        f"Gross Profit = 250,000 - 140,000 = KES 110,000. Operating Expenses = 25,000 + 35,000 + 10,000 = KES 70,000. Net Profit = 110,000 - 70,000 = {fmt_kes(np9)}.",
        "Find Gross Profit first, then subtract all three operating expenses."
    ))
    # VAT 16% on KES 15,000 laptop accessory => VAT = 2,400, Total = 17,400
    vat10 = round(15000 * 0.16)
    tot10 = 15000 + vat10
    qs.append(make_mcq(
        "MEDIUM", 2,
        "A VAT-registered electronics shop in Mombasa sells a printer priced at KES 15,000 exclusive of 16% VAT. What is the total VAT-inclusive price paid by the customer?",
        fmt_kes(tot10),
        [fmt_kes(15240), fmt_kes(16600), fmt_kes(12600)],
        f"VAT = 16% of 15,000 = {fmt_kes(vat10)}. Total price = 15,000 + 2,400 = {fmt_kes(tot10)}.",
        "Calculate 16% of 15,000 (= 2,400) and add it to 15,000."
    ))
    qs.append(make_mcq(
        "MEDIUM", 0,
        "Which section of a business plan analyses target customers, competitors, pricing strategy, and promotional channels?",
        "Market Analysis and Marketing Plan",
        ["Operations and Machinery Layout", "Legal Constitution Appendix", "Staff Uniform Policy"],
        "The Marketing Plan proves there is real customer demand and explains how the enterprise will reach buyers profitably.",
        "Look for customers, competitors, and promotion."
    ))
    # Balance sheet scenario: Assets = Cash 40,000 + Stock 85,000 + Equipment 125,000 = 250,000; Liabilities = Bank Loan 70,000 + Payables 30,000 = 100,000 => Equity = 150,000
    eq12 = (40000 + 85000 + 125000) - (70000 + 30000)
    qs.append(make_scenario(
        "MEDIUM", 1,
        "A youth tailoring workshop in Thika holds Cash KES 40,000, Fabric Stock KES 85,000, and Sewing Machines KES 125,000. It owes a SACCO Loan of KES 70,000 and Supplier Payables of KES 30,000.",
        "Using the accounting equation, what is the workshop's Owner's Equity?",
        fmt_kes(eq12),
        [fmt_kes(250000), fmt_kes(100000), fmt_kes(350000)],
        f"Total Assets = 40,000 + 85,000 + 125,000 = KES 250,000. Total Liabilities = 70,000 + 30,000 = KES 100,000. Equity = 250,000 - 100,000 = {fmt_kes(eq12)}.",
        "Sum all Assets, sum all Liabilities, then compute Equity = Assets - Liabilities."
    ))
    qs.append(make_scenario(
        "MEDIUM", 2,
        "A hardware trader in Kisumu sells counterfeit cement bags labelled with a famous Kenyan brand's logo and refuses to issue electronic tax invoices (eTIMS) to evade VAT.",
        "Why do these practices violate ethical entrepreneurship?",
        "Counterfeiting endangers building safety, steals intellectual property, cheats customers, and tax evasion deprives Kenya of public revenue",
        [
            "They are praised as clever cost-cutting techniques",
            "They help buildings become stronger",
            "They increase customer loyalty in the long run",
        ],
        "Ethical entrepreneurs deliver genuine, safe products, honour KEBS standards, pay lawful taxes, and build lasting community trust.",
        "Identify the harms to customers, brand owners, and public tax revenue."
    ))
    qs.append(make_tf(
        "MEDIUM", 2,
        "True or False: Basic unprocessed food staples (such as fresh milk and maize flour) are often zero-rated or exempt from 16% VAT in Kenya to keep essential nutrition affordable for households.",
        True,
        "VAT exemptions/zero-rating on core food staples reduce the regressive tax burden on low-income Kenyan families.",
        "Think about why everyday food staples are treated differently from luxury electronics under VAT."
    ))
    qs.append(make_fill(
        "MEDIUM", 2,
        "Complete the KRA digital invoicing system acronym that Kenyan businesses use to generate real-time validated tax receipts.",
        "KRA requires businesses to issue validated electronic tax invoices through ____ (Electronic Tax Invoice Management System).",
        ["eTIMS", "ETIMS", "etims"],
        "eTIMS connects business billing devices directly to KRA to improve VAT transparency and simplify tax filing.",
        "Read the initials of Electronic Tax Invoice Management System."
    ))
    qs.append(make_matching(
        "MEDIUM", 1,
        "Match each accounting item to its correct Balance Sheet classification.",
        [
            ("Delivery motorcycle owned by the business", "Non-Current (Fixed) Asset"),
            ("Cash in M-Pesa Till and unsold shop stock", "Current Asset"),
            ("Unpaid invoice owed to a wholesale supplier", "Current Liability"),
            ("Initial capital invested by the founder plus retained profits", "Owner's Equity"),
        ],
        "Classifying assets, liabilities, and equity accurately ensures a reliable Statement of Financial Position.",
        "Distinguish long-term assets, short-term cash/stock, debts owed, and founder capital."
    ))
    # 4 HARD
    # Inclusive VAT reverse calculation: VAT-inclusive price = KES 23,200 at 16% VAT => Pre-VAT = 23,200 / 1.16 = 20,000; VAT = 3,200
    vat17 = 23200 - round(23200 / 1.16)
    qs.append(make_scenario(
        "HARD", 2,
        "A customer pays KES 23,200 (INCLUSIVE of 16% VAT) for a solar inverter at a Nairobi hardware store.",
        "How much of that KES 23,200 payment is the actual VAT component remitted to KRA?",
        fmt_kes(vat17),
        [fmt_kes(3712), fmt_kes(20000), fmt_kes(2320)],
        f"Since KES 23,200 represents 116% of the base price, base price = 23,200 / 1.16 = KES 20,000. VAT = 23,200 - 20,000 = {fmt_kes(vat17)}.",
        "Do NOT take 16% of 23,200! Divide 23,200 by 1.16 first to find the pre-VAT price."
    ))
    qs.append(make_fill(
        "HARD", 1,
        "Complete the financial statement name that summarises a business's Revenue, Cost of Goods Sold, Gross Profit, Expenses, and Net Profit over a period (such as a year).",
        "The financial statement showing revenues, expenses, and net profit over a period is called the ____ Statement (Profit and Loss Account).",
        ["Income", "income"],
        "While the Balance Sheet is a snapshot on one date, the Income Statement measures profitability across an entire month or year.",
        "Shows revenue and expenses to compute Net ____."
    ))
    # Assets = Liabilities + Equity: Liabilities = 180,000, Equity = 320,000 => Total Assets = 500,000
    assets19 = 180000 + 320000
    qs.append(make_num(
        "HARD", 1,
        "A Kenyan agribusiness has Total Liabilities of KES 180,000 and Owner's Equity of KES 320,000. What must its Total Assets equal in KES?",
        "Total Assets = KES ____",
        [str(assets19), f"{assets19:,}"],
        f"By the Accounting Equation, Assets = Liabilities + Equity = 180,000 + 320,000 = {fmt_kes(assets19)}.",
        "Add Total Liabilities (180,000) and Owner's Equity (320,000)."
    ))
    qs.append(make_ordering(
        "HARD", 0,
        "Order the sections of a professional Kenyan youth startup Business Plan from BEGINNING to END.",
        [
            "Executive Summary and Business Description (mission, vision, legal structure)",
            "Market Analysis and Marketing Strategy (target customers, competitors, pricing)",
            "Operations, Management Team, and Compliance Plan (permits, KRA PIN, workflow)",
            "Financial Projections (startup budget, Income Statement, Cash Flow, Balance Sheet)",
        ],
        "Presenting a logical flow from vision and market proof to operations and financial projections builds investor and lender confidence.",
        "Start with Executive Summary and finish with Financial Projections."
    ))
    return qs


# =============================================================================
# 8. CREATIVE ARTS AND SPORTS (6 sub-strands x 20 = 120 questions)
# =============================================================================

def build_creative_vis_01() -> list[dict[str, Any]]:
    """Composition, Printmaking and Digital Art."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "In photography, painting, and digital layout, what does the 'Rule of Thirds' recommend for creating a dynamic composition?",
            "Dividing the frame into a 3 x 3 grid and placing the main focal subject along the gridlines or at their intersections rather than dead centre",
            [
                "Using only three shades of grey in every painting",
                "Cropping off the top third of every photograph",
                "Drawing only three objects per canvas",
            ],
            "Placing key subjects (such as a giraffe or Mount Kenya peak) at rule-of-thirds intersections creates natural visual movement and balance.",
            "Imagine two horizontal and two vertical lines dividing your image into 9 equal rectangles."
        ),
        make_mcq(
            "EASY", 0,
            "In one-point linear perspective drawing of a straight Kenyan highway receding into the distance, where do all parallel road edges appear to meet?",
            "At a single Vanishing Point on the horizon line",
            ["At the bottom corners of the paper", "At random scattered points above the sky", "Nowhere, because parallel lines widen in perspective"],
            "Linear perspective mimics human vision by converging parallel receding lines toward a vanishing point on the viewer's eye-level horizon line.",
            "Think of railway tracks appearing to meet far away on the horizon."
        ),
        make_mcq(
            "EASY", 0,
            "On a colour wheel, two colours located directly OPPOSITE each other (such as blue and orange, or red and green) create which high-contrast harmony?",
            "Complementary colour harmony",
            ["Monochromatic harmony", "Analogous harmony", "Achromatic grayscale"],
            "Complementary colours intensify each other when placed side by side, making posters and Kenyan kanga textiles visually vibrant.",
            "Opposite pairs on the colour wheel 'complement' each other."
        ),
        make_mcq(
            "EASY", 1,
            "Which printmaking technique pushes ink with a rubber squeegee through a fine stretched mesh screen blocked with a stencil onto T-shirts or posters?",
            "Screen printing (serigraphy)",
            ["Linocut relief printing", "Stone lithography", "Drypoint metal engraving"],
            "Screen printing is widely used in Kenyan apparel workshops to print bold, durable designs onto school jerseys and tote bags.",
            "Look for the stretched mesh 'screen' and rubber squeegee."
        ),
        make_mcq(
            "EASY", 2,
            "In digital graphic design, why is it unethical and illegal to copy a Kenyan photographer's copyrighted photo from the internet for a commercial poster without permission?",
            "It violates intellectual property / copyright law and deprives the creator of credit and fair compensation",
            [
                "Because digital files lose all colours when copied",
                "Because copyright only applies to oil paintings on wood",
                "Because attribution makes posters harder to print",
            ],
            "Designers must create original visuals, purchase licences, or use properly attributed Creative Commons / public-domain assets.",
            "Respecting creators' legal rights is central to ethical digital design."
        ),
        make_tf(
            "EASY", 1,
            "True or False: In linocut (relief) printmaking, the areas you CARVE AWAY with gouges remain blank (paper colour), while the RAISED uncarved areas hold the rolled ink and print.",
            True,
            "Like a rubber stamp, relief printing transfers ink exclusively from the raised surface; carved grooves stay white.",
            "Think of how an ink stamp works: raised parts print, recessed parts stay blank."
        ),
        make_tf(
            "EASY", 0,
            "True or False: Analogous colour harmony combines three colours sitting right next to each other on the colour wheel (such as yellow, yellow-green, and green).",
            True,
            "Analogous colours share a common base hue, creating calm, unified moods such as lush Kenyan highland landscapes.",
            "Are analogous colours neighbours or opposites on the colour wheel?"
        ),
        make_fill(
            "EASY", 1,
            "Complete the name of the flat rubber-bladed hand tool pulled firmly across a silk screen to press ink through the stencil onto fabric.",
            "In screen printing, ink is pushed evenly through the mesh onto a T-shirt using a rubber ____.",
            ["squeegee", "Squeegee"],
            "Pulling the squeegee at a steady ~45-degree angle gives a crisp, uniform print without smudging.",
            "Starts with 'sque-'."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 1,
            "Why must letters or text carved into a linocut block be drawn and carved in MIRROR IMAGE (backwards)?",
            "Because pressing the inked block onto paper reverses the image horizontally, making backwards carving print right-way-round",
            [
                "Because carving gouges only cut from right to left",
                "Because ink dries faster on reversed letters",
                "Because audiences prefer reading words backwards",
            ],
            "Every relief print produces a horizontal mirror reflection of the carved block, so lettering must be reversed before carving.",
            "Think about looking at a rubber stamp before pressing it onto paper."
        ),
        make_mcq(
            "MEDIUM", 0,
            "When drawing the corner of a modern rectangular building in Nairobi where two side walls recede away from the viewer simultaneously, which perspective system is most appropriate?",
            "Two-point linear perspective (with two vanishing points on the horizon line)",
            [
                "One-point perspective with zero horizon line",
                "Flat Egyptian profile drawing",
                "Circular radial symmetry only",
            ],
            "In two-point perspective, vertical edges stay vertical while left-receding lines converge to VP1 and right-receding lines converge to VP2.",
            "How many sides are receding away in different directions at a street corner?"
        ),
        make_mcq(
            "MEDIUM", 2,
            "A Grade 9 learner finds a wildlife photo licensed under 'CC BY 4.0' (Creative Commons Attribution) for a school conservation brochure. What MUST the learner do to use it legally?",
            "Give clear credit (attribution) to the original creator, state the licence, and note any changes made",
            [
                "Erase the photographer's name and claim it as their own",
                "Pay KES 500,000 before opening the image",
                "Refuse to use it because CC BY forbids all educational use",
            ],
            "The 'BY' condition in Creative Commons licences grants free reuse provided the original author is properly credited.",
            "What does 'BY' stand for in Creative Commons CC BY?"
        ),
        make_scenario(
            "MEDIUM", 1,
            "During a Grade 9 visual arts practical in Eldoret, a learner prepares to carve a linocut block with a sharp V-gouge. She holds the block directly in front of the blade with her left hand.",
            "What critical workshop safety correction must the teacher enforce immediately?",
            "Always carve AWAY from your holding hand and body, securing the linoleum block firmly against a bench hook",
            [
                "Push harder toward the left palm to carve deeper",
                "Close both eyes while carving curves",
                "Oil the carving handle so it slips easily",
            ],
            "Bench hooks stabilise the block and keeping both hands behind the cutting edge prevents severe gouge injuries.",
            "Which direction should a sharp carving blade ALWAYS move relative to your hands?"
        ),
        make_scenario(
            "MEDIUM", 0,
            "A digital poster designer creates a flyer for a Kenyan school music festival using bright yellow text on a pale cream background, and visitors struggle to read the event date from 2 metres away.",
            "Which design principle did the poster violate, and how should it be fixed?",
            "Value contrast; fix it by pairing dark deep-navy or black text against the light background (or light text on a dark background)",
            [
                "Perspective depth; fix it by shrinking the font size to 6 pt",
                "Monochrome flatness; fix it by making text and background identical",
                "Screen-printing registration; fix it by adding 12 different fonts",
            ],
            "Strong light-versus-dark value contrast ensures instant legibility for posters and digital interfaces.",
            "Why is pale yellow invisible on pale cream?"
        ),
        make_tf(
            "MEDIUM", 0,
            "True or False: In atmospheric (aerial) perspective, distant mountains such as Mount Kenya appear lighter, hazier, and cooler (bluer) in colour than objects in the foreground.",
            True,
            "Scattering of light by dust and water vapour in the atmosphere reduces contrast and shifts distant landscapes toward cool pale blues.",
            "Observe distant hills on a clear Kenyan morning—are they darker or hazier than nearby trees?"
        ),
        make_fill(
            "MEDIUM", 1,
            "Complete the name of the small hand-held rubber roller used to spread printing ink evenly across a glass slab and onto a carved linocut block.",
            "In relief printmaking, ink is rolled smoothly onto the raised linocut surface using a ____.",
            ["brayer", "Brayer", "roller", "Roller"],
            "Rolling a thin, velvety ink film with a brayer prevents ink from clogging fine carved details.",
            "A printmaking ink roller starting with 'br-'."
        ),
        make_matching(
            "MEDIUM", 2,
            "Match each digital art and copyright term to its accurate meaning.",
            [
                ("Vector graphic (SVG)", "Scalable artwork built from mathematical paths that never pixelates when enlarged"),
                ("Raster image (PNG/JPEG)", "Pixel-grid image ideal for photographs but blurs if enlarged excessively"),
                ("Public Domain", "Creative works whose copyright has expired or been waived for free unrestricted use"),
                ("Plagiarism", "Presenting another artist's or writer's work as your own without credit"),
            ],
            "Understanding file formats and intellectual-property rules prepares learners for modern graphic design careers.",
            "Distinguish mathematical paths (vector) from pixel grids (raster)."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 1,
            "A school art club wants to print a TWO-COLOUR (black and red) linocut edition of 20 wildlife conservation posters where the red sunrise aligns precisely inside the black silhouette.",
            "What printmaking technique ensures every sheet aligns accurately across both colour layers?",
            "Using a registration jig (corner stops or registration pins) so the paper and block sit in the exact same position for every colour pass",
            [
                "Guessing the paper position by eye without marks",
                "Mixing black and red ink into one brown puddle",
                "Carving a completely different paper size for each poster",
            ],
            "Accurate registration (via L-shaped corner stops or pin registration) prevents misaligned double edges in multi-colour prints.",
            "What is the printmaking term for lining up multiple colour layers precisely?"
        ),
        make_fill(
            "HARD", 2,
            "Complete the name of the Kenyan statutory body responsible for enforcing copyright protection and combating piracy of music, films, software, and visual art.",
            "Copyright law in Kenya is administered by ____ (Kenya Copyright Board).",
            ["KECOBO", "kecobo"],
            "KECOBO registers copyright works, educates creators, and enforces Kenya's Copyright Act.",
            "Combines KE-CO-BO from Kenya Copyright Board."
        ),
        make_fill(
            "HARD", 0,
            "Complete the colour-theory term for a pure hue mixed with WHITE (making it lighter) versus mixed with BLACK (making it darker).",
            "Mixing a pure colour with white produces a ____, whereas mixing it with black produces a shade.",
            ["tint", "Tint"],
            "Controlling tints, tones (+ grey), and shades builds realistic three-dimensional form (chiaroscuro) in painting and digital illustration.",
            "Four-letter word starting with 't' (paired with 'shade')."
        ),
        make_ordering(
            "HARD", 1,
            "Order the steps of producing a finished single-colour linocut relief print from FIRST to LAST.",
            [
                "Sketch the composition and transfer it in mirror image onto the linoleum block",
                "Carve away all non-printing negative spaces safely using gouges on a bench hook",
                "Roll a thin, even layer of printing ink onto the raised surface with a brayer",
                "Place paper over the inked block, burnish evenly with a baren/spoon, and pull the print",
            ],
            "Following the relief-print sequence cleanly yields crisp, repeatable prints ready for exhibition.",
            "Start with mirror-image transfer and finish with burnishing and pulling the print."
        ),
    ]


def build_creative_vis_02() -> list[dict[str, Any]]:
    """Kenyan Art History, Architecture and Sculpture."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "Which UNESCO World Heritage coastal town in Kenya is renowned for traditional Swahili coral-stone architecture, narrow shaded alleys, and intricately carved wooden doors?",
            "Lamu Old Town",
            ["Eldoret Town", "Nanyuki Town", "Lodwar Town"],
            "Lamu Old Town preserves centuries-old Swahili craftsmanship using mangrove poles (boriti), coral rag stone, lime plaster, and geometric baraza verandas.",
            "A historic island town on Kenya's northern coast."
        ),
        make_mcq(
            "EASY", 0,
            "Which Kenyan region (specifically Tabaka hills) is world-famous for hand-carved soapstone sculptures, bowls, and wildlife figurines?",
            "Kisii County",
            ["Garissa County", "Turkana County", "Mandera County"],
            "Tabaka in Kisii County sits atop rich deposits of soft, smooth steatite (Kisii soapstone) carved and polished by generations of Gusii artisans.",
            "The stone itself is named after this western Kenyan county."
        ),
        make_mcq(
            "EASY", 0,
            "In traditional Maasai and Samburu beadwork, what do the colours and geometric patterns of necklaces and bracelets communicate?",
            "Cultural identity, age-set status, social milestones, and symbolic meanings (such as red for bravery, white for peace/milk, blue for sky/rain)",
            [
                "Random decoration with zero cultural meaning",
                "Only international traffic signals",
                "Modern barcodes for supermarket scanners",
            ],
            "Kenyan beadwork is a living visual language carrying heritage, symbolism, and women's cooperative artistry.",
            "Think of the cultural meanings behind red, white, blue, and green beads."
        ),
        make_mcq(
            "EASY", 1,
            "What distinguishes FUNCTIONAL (utilitarian) craft design from purely DECORATIVE art?",
            "Functional crafts (like woven sisal kiondo baskets, gourds, and ceramic pots) serve a practical everyday purpose while also showcasing beauty",
            [
                "Functional crafts must never have any colour or pattern",
                "Decorative art is always heavier than functional craft",
                "Functional crafts can only be made from solid gold",
            ],
            "African traditional design famously unites utility and aesthetics—a woven kiondo or carved headrest is simultaneously useful and artistically refined.",
            "Compare practical everyday use versus pure visual display."
        ),
        make_mcq(
            "EASY", 2,
            "What essential details should appear on a standard CURATORIAL LABEL (wall tag) beside a student sculpture in a school art exhibition?",
            "Artist's name, title of artwork, year created, medium/materials used, and a brief 1-2 sentence artist statement",
            [
                "Only the artist's shoe size and bus route",
                "A full 10-page biography printed in tiny font",
                "Only the price of the gallery walls",
            ],
            "Concise curatorial labels inform visitors about who created the piece, how it was made, and what idea it explores.",
            "Recall the standard information displayed next to museum artworks."
        ),
        make_tf(
            "EASY", 0,
            "True or False: Traditional Swahili houses in Lamu and Mombasa Old Town used porous coral stone walls and inner courtyards to keep interiors naturally cool in the hot coastal climate.",
            True,
            "Thick coral-limestone walls, high ceilings, and shaded courtyards create natural passive cooling without electricity.",
            "Think about how coral stone and shaded courtyards respond to coastal heat."
        ),
        make_tf(
            "EASY", 0,
            "True or False: Kisii soapstone is carved using a subtractive sculpture technique where artisans chip, rasp, and sand away stone to reveal the final form.",
            True,
            "Carving stone or wood is subtractive (removing material), whereas modelling clay or welding scrap metal is additive.",
            "Do carvers add stone onto a block or remove stone from it?"
        ),
        make_fill(
            "EASY", 0,
            "Complete the traditional Kiswahili name for the iconic hand-woven Kenyan sisal and wool basket crafted especially by Akamba and Agikuyu women artisans.",
            "A durable, hand-woven Kenyan sisal basket with leather straps is famously known as a ____.",
            ["kiondo", "Kiondo", "ciondo"],
            "The kiondo is an emblem of Kenyan functional craft design, combining ergonomic utility with vibrant dyed patterns.",
            "Starts with 'kio-'."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "Which Kenyan-born ceramicist became internationally celebrated for hand-coiled burnished terracotta vessels inspired by East African pottery and earned a global museum legacy?",
            "Magdalene Odundo",
            ["Pablo Picasso", "Leonardo da Vinci", "Michelangelo"],
            "Dame Magdalene Odundo elevates traditional East African hand-built coil pottery into museum-grade sculptural art.",
            "One of Africa's most acclaimed contemporary ceramic artists, born in Nairobi."
        ),
        make_mcq(
            "MEDIUM", 0,
            "What is the difference between ADDITIVE and SUBTRACTIVE sculpture methods?",
            "Additive builds up form by joining or modelling material (clay coiling, papier-mache, scrap-metal welding), while subtractive removes material from a solid block (wood or soapstone carving)",
            [
                "Additive uses only stone while subtractive uses only wet clay",
                "Additive sculptures are always 2D drawings",
                "Subtractive sculptures can never be polished",
            ],
            "Understanding additive (clay, wire, recycled metal) versus subtractive (wood, Kisii stone) helps artists choose appropriate tools and materials.",
            "Think of 'adding' pieces together vs 'subtracting' chips away."
        ),
        make_mcq(
            "MEDIUM", 1,
            "When evaluating a hand-carved Akamba wooden salad serving spoon sold in Wamunyu, Machakos, how do functional and decorative qualities interact?",
            "Ergonomic smooth handle and food-safe finish ensure practical usability, while carved wildlife motifs on the grip add cultural aesthetic value",
            [
                "Sharp jagged carvings along the bowl make it easier to wash",
                "Decorative paint containing toxic lead improves food safety",
                "Functional items must never feature Kenyan cultural motifs",
            ],
            "Excellent craft design ensures decoration enhances—rather than interferes with—safe, comfortable everyday function.",
            "Check that decoration does not compromise comfort or food safety."
        ),
        make_scenario(
            "MEDIUM", 2,
            "A Grade 9 art class in Kisumu is curating an end-of-term school exhibition titled 'Our Lake, Our Future' featuring 30 paintings, 12 recycled-plastic sculptures, and 15 linocut prints.",
            "Which exhibition layout plan creates the BEST visitor experience?",
            "Grouping works into thematic zones at comfortable eye level (~150 cm centre), placing 3D sculptures on sturdy central plinths with clear walking paths, and adding uniform curatorial labels",
            [
                "Stacking all paintings in one dark corner and scattering sculptures across the doorway",
                "Hanging paintings near the ceiling where nobody can see brushwork",
                "Omitting all titles and artist names to save paper",
            ],
            "Thoughtful curatorial lighting, eye-level hanging, safe walkways around 3D plinths, and clear labels elevate student work professionally.",
            "Think about eye-level sightlines, safe traffic flow, and thematic grouping."
        ),
        make_scenario(
            "MEDIUM", 0,
            "Tourists visiting Mombasa's Fort Jesus and Lamu Old Town notice wide stone benches built directly along the front entrance walls of Swahili houses where neighbours gather in the evening.",
            "What are these traditional social stone benches called in Swahili architecture?",
            "Baraza",
            ["Manyatta", "Boma", "Granary"],
            "The baraza is a defining social and architectural feature of Swahili stone towns, fostering community dialogue and hospitality.",
            "A Kiswahili word also used today for a community council or public meeting."
        ),
        make_tf(
            "MEDIUM", 0,
            "True or False: Recycled-art sculpture in Kenya (such as Ocean Sole's flip-flop wildlife sculptures in Nairobi and Kilifi) demonstrates how contemporary artists merge sculptural form with environmental activism.",
            True,
            "Ocean Sole collects washed-up marine flip-flops from Kenyan beaches and carves them into colourful animal sculptures, creating jobs and raising marine conservation awareness.",
            "Think of Nairobi's famous colourful flip-flop giraffe and elephant sculptures."
        ),
        make_fill(
            "MEDIUM", 0,
            "Complete the name of the famous Machakos wood-carving town renowned as the birthplace of Kenya's Akamba wood-carving cooperative tradition.",
            "Master Akamba woodcarvers established Kenya's renowned carving cooperative in ____, Machakos County.",
            ["Wamunyu", "wamunyu"],
            "Wamunyu has been a major centre of Kenyan mahogany, neem, and jacaranda wood sculpture since the early 20th century.",
            "A town in Machakos County starting with 'Wam-'."
        ),
        make_matching(
            "MEDIUM", 0,
            "Match each Kenyan heritage craft or architectural tradition to its signature material.",
            [
                ("Lamu Swahili Old Town houses", "Coral rag stone, lime plaster, and mangrove poles"),
                ("Tabaka (Kisii) sculptures", "Soft steatite soapstone"),
                ("Traditional Kiondo baskets", "Hand-spun dyed sisal fibres and leather"),
                ("Akamba carvings (Wamunyu)", "Seasoned sustainable hardwood (e.g., jacaranda, neem)"),
            ],
            "Kenya's regional art traditions grew directly from locally abundant natural materials and community ingenuity.",
            "Connect each geographic tradition to its primary local raw material."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 2,
            "A student curatorial team plans a 3-day school art exhibition. They must protect fragile unfired clay sculptures, guide 400 parents smoothly through a single-door hall, and gather visitor feedback.",
            "Which curatorial management plan solves all three operational challenges?",
            "Display fragile clay inside elevated table cases or roped plinths, create a one-way directional floor path with student docents, and station a guestbook/QR feedback stand at the exit",
            [
                "Let visitors pick up fragile clay pieces to test their weight",
                "Lock the exhibition hall during parents' visiting hours",
                "Place all sculptures right beside the crowded entrance door",
            ],
            "Good curation balances conservation (protecting fragile art), visitor flow (one-way routing and docents), and audience engagement (guestbook).",
            "Solve all three needs: artwork protection, crowd flow, and feedback."
        ),
        make_fill(
            "HARD", 2,
            "Complete the museum profession title for the specialist who selects artworks, designs the thematic narrative, writes wall labels, and oversees an exhibition's layout.",
            "The specialist who plans, organises, and interprets an art exhibition is called a ____.",
            ["curator", "Curator"],
            "Curators connect artworks with audiences through research, thoughtful spatial arrangement, and clear interpretive writing.",
            "Matches the adjective 'curatorial' (7 letters)."
        ),
        make_fill(
            "HARD", 0,
            "Complete the sculptural term for a raised relief carving versus a sculpture carved cleanly on all sides so viewers can walk completely around it.",
            "A three-dimensional sculpture finished on all sides that can be viewed from 360 degrees is called sculpture in the ____.",
            ["round", "Round"],
            "Freestanding soapstone or bronze statues are sculptures in the round, whereas carved Swahili wooden doors are relief sculptures.",
            "You can walk all the way '____' it (5 letters)."
        ),
        make_ordering(
            "HARD", 0,
            "Order the traditional craft stages of transforming raw Tabaka Kisii soapstone into a polished finished sculpture.",
            [
                "Quarry raw soapstone blocks from Tabaka hillsides and sketch the rough silhouette",
                "Chisel and hack away excess stone (blocking out the primary three-dimensional form)",
                "File and rasp fine surface details, then wet-sand progressively with finer sandpaper",
                "Wash, dry, and buff with natural beeswax or clear polish to bring out stone veining",
            ],
            "Moving from coarse chiselling to wet sanding and waxing reveals the warm lustre and natural colour veins of Kisii soapstone.",
            "Start with quarrying/blocking out and end with wet-sanding and waxing."
        ),
    ]


def build_creative_perf_01() -> list[dict[str, Any]]:
    """Intervals, Triads, Cadences and World Music."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "In the key of C major (C-D-E-F-G-A-B-C), which three notes form the TONIC triad (Chord I)?",
            "C, E, and G",
            ["F, A, and C", "G, B, and D", "D, F, and A"],
            "A root-position triad stacks the 1st, 3rd, and 5th degrees of the scale: in C major, C (1) - E (3) - G (5).",
            "Start on C (1) and skip every other letter: C, _, E, _, G."
        ),
        make_mcq(
            "EASY", 0,
            "In C major, which three notes make up the DOMINANT triad (Chord V)?",
            "G, B, and D",
            ["C, E, and G", "F, A, and C", "A, C, and E"],
            "The 5th scale degree (dominant) of C major is G; stacking thirds above G gives G - B - D.",
            "Count up 5 notes from C (C=1, D=2, E=3, F=4, G=5) and build a triad on G."
        ),
        make_mcq(
            "EASY", 1,
            "How is the compound duple time signature 6/8 felt and grouped when conducting or clapping?",
            "Two main dotted-crotchet beats per bar, each subdivided into three quavers (ONE-two-three, FOUR-five-six)",
            [
                "Six slow semibreves per bar",
                "Three main crotchet beats subdivided into two quavers",
                "Eight separate bars played simultaneously",
            ],
            "In compound time (top number 6, 9, or 12), divide the top number by 3 to get the main beats: 6 / 3 = 2 compound beats per bar.",
            "Think of a swaying two-beat feel: '1-2-3, 4-5-6' (like many East African 6/8 rhythms)."
        ),
        make_mcq(
            "EASY", 1,
            "Which musical form follows the three-part structure A - B - A (opening theme, contrasting middle section, return of opening theme)?",
            "Ternary form",
            ["Binary form (A - B)", "Rondo form (A - B - A - C - A)", "Unison chant"],
            "Ternary form ('three-part') creates balance through departure (B) and satisfying return (A).",
            "Prefix 'ter-' means three (A - B - A)."
        ),
        make_mcq(
            "EASY", 2,
            "Which iconic Kenyan contemporary music genre originated around Lake Victoria in the 1950s-1960s, featuring fast interlocking lead and bass electric guitars inspired by nyatiti rhythms?",
            "Benga",
            ["Taarab", "Classical Baroque Opera", "Flamenco"],
            "Benga—pioneered by artists such as D.O. Misiani and Shirati Jazz—spread across Kenya (Luo, Kikuyu, Kamba, Luhya Benga) and influenced African pop continent-wide.",
            "Named after a famous fast-paced Kenyan guitar genre born in Nyanza."
        ),
        make_tf(
            "EASY", 0,
            "True or False: The three primary triads in any major key are Tonic (I), Subdominant (IV), and Dominant (V), and all three are major triads.",
            True,
            "Chords I, IV, and V contain every note of the major scale and harmonise the vast majority of Kenyan folk, gospel, and contemporary songs.",
            "Check the Roman numerals I, IV, and V—are they uppercase (major)?"
        ),
        make_tf(
            "EASY", 2,
            "True or False: Taarab music along the Kenyan Swahili Coast (Mombasa, Lamu, Malindi) blends Kiswahili poetic lyrics with East African, Arab, and Indian melodic instruments such as the oud and qanun.",
            True,
            "Taarab reflects centuries of Indian Ocean cultural exchange along the Swahili Coast, prized for rich Kiswahili poetry.",
            "Think of the poetic coastal music of Mombasa, Lamu, and Zanzibar."
        ),
        make_fill(
            "EASY", 0,
            "Complete the harmonic term for a musical 'punctuation mark' (such as V -> I at the end of a phrase) that gives a sense of rest or completion.",
            "A progression of two chords (such as V to I) that closes a musical phrase like a full stop is called a ____.",
            ["cadence", "Cadence"],
            "Perfect (V-I) and Plagal (IV-I) cadences sound finished, whereas Imperfect (I-V) and Interrupted (V-vi) sound open or surprising.",
            "Starts with 'cad-'."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "Which chord progression creates a PERFECT (authentic) cadence that gives the strongest sense of finality at the end of a song?",
            "Dominant to Tonic (V -> I)",
            ["Tonic to Dominant (I -> V)", "Subdominant to Tonic (IV -> I)", "Dominant to Submediant (V -> vi)"],
            "The leading note in Chord V resolves upward by a semitone to the tonic in Chord I, creating the strongest harmonic closure.",
            "Think of the most conclusive ending progression: V resolving home to I."
        ),
        make_mcq(
            "MEDIUM", 0,
            "In the key of G major (which has one sharp: F#), what are the three notes of the DOMINANT triad (Chord V)?",
            "D, F#, and A",
            ["G, B, and D", "C, E, and G", "D, F-natural, and A"],
            "The 5th degree of G major is D. Stacking thirds using the key signature (F#) gives D - F# - A (D major).",
            "Find the 5th note of G major (D), and remember G major has F#!"
        ),
        make_mcq(
            "MEDIUM", 1,
            "How does RONDO form (A - B - A - C - A) differ from Ternary form (A - B - A)?",
            "In Rondo form, the main recurring refrain (A) returns multiple times alternating with two or more different contrasting episodes (B, C, ...)",
            [
                "Rondo form never repeats section A at all",
                "Rondo form consists only of two sections A and B",
                "Rondo form can only be played on drums without melody",
            ],
            "Rondo's recurring A theme acts like a joyful chorus alternating with fresh musical episodes.",
            "Look at the recurring A section: A - B - A - C - A."
        ),
        make_scenario(
            "MEDIUM", 2,
            "During a Kenya Music Festival showcase in Kisumu, a group performs high-energy music driven by a tall traditional drum (ohangla), rhythmic metallic percussion, keyboard melodies, and lively shoulder dances.",
            "Which Kenyan contemporary/traditional-fusion genre is being performed?",
            "Ohangla",
            ["Taarab", "Gregorian chant", "Chamber string quartet"],
            "Ohangla evolved from traditional Luo ceremonial drumming into one of Kenya's most popular contemporary dance genres.",
            "Named directly after its signature tall drum."
        ),
        make_scenario(
            "MEDIUM", 0,
            "A school choir finishes a Kenyan patriotic hymn with the famous 'Amen' chord progression: Subdominant (IV) resolving to Tonic (I) (F major -> C major in key C).",
            "What type of cadence is IV -> I?",
            "Plagal cadence",
            ["Perfect cadence (V -> I)", "Imperfect cadence (I -> V)", "Interrupted cadence (V -> vi)"],
            "IV -> I is called the Plagal cadence—often nicknamed the 'Amen cadence' because it frequently concludes hymns.",
            "Remember the 'Amen' cadence: IV -> I."
        ),
        make_tf(
            "MEDIUM", 1,
            "True or False: In 6/8 time, one dotted crotchet (dotted quarter note) equals three quavers (eighth notes) and represents one full compound beat.",
            True,
            "A dot adds half the note's value: 2 quavers + 1 quaver = 3 quavers, so two dotted crotchets fill one 6/8 bar.",
            "How many quavers fit inside a dotted crotchet?"
        ),
        make_fill(
            "MEDIUM", 0,
            "Complete the musical interval name measuring the distance from C up to G (spanning five letter names: C-D-E-F-G).",
            "The melodic or harmonic interval from C up to G is called a Perfect ____.",
            ["fifth", "Fifth", "5th"],
            "Counting inclusively C(1)-D(2)-E(3)-F(4)-G(5) spans 5 letter names (7 semitones), forming a Perfect 5th.",
            "Count inclusively from C to G: C=1, D=2, E=3, F=4, G=____."
        ),
        make_matching(
            "MEDIUM", 2,
            "Match each Kenyan music genre to its defining musical characteristic.",
            [
                ("Benga", "Fast interlocking electric lead and bass guitar grooves from Nyanza"),
                ("Taarab", "Poetic Kiswahili coastal music featuring oud, violin, and qanun"),
                ("Ohangla", "Energetic Luo drum-driven dance music fused with modern keyboards"),
                ("Kenyan Afropop / Gengetone", "Urban youth fusion blending Sheng/Kiswahili vocals with contemporary beats"),
            ],
            "Kenya's music landscape spans coastal Indian Ocean heritage, lakeside guitar/drum traditions, and vibrant urban youth pop.",
            "Match each genre to its signature instruments and regional roots."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 0,
            "A composer writing in F major (key signature: one flat, Bb) wants to harmonise a melody ending with an IMPERFECT cadence (ending unfinished on Chord V) before the chorus.",
            "Which triad serves as Chord V (Dominant) in F major, and what are its three notes?",
            "C major triad (C - E - G)",
            ["Bb major triad (Bb - D - F)", "F major triad (F - A - C)", "G minor triad (G - Bb - D)"],
            "In F major (F-G-A-Bb-C-D-E-F), the 5th degree is C, and stacking thirds gives C - E - G (no Bb is affected).",
            "Count 5 notes up from F (F=1, G=2, A=3, Bb=4, C=5) to find Chord V."
        ),
        make_fill(
            "HARD", 0,
            "Complete the cadence name when Chord V unexpectedly resolves to the minor submediant Chord vi (V -> vi) instead of returning home to Chord I.",
            "When a Dominant chord (V) resolves surprisingly to the minor vi chord (V -> vi), it forms an ____ (or deceptive) cadence.",
            ["interrupted", "Interrupted", "deceptive", "Deceptive"],
            "Interrupted cadences build dramatic suspense by delaying the expected resolution to the Tonic (I).",
            "It 'interrupts' the expected V -> I resolution."
        ),
        make_num(
            "HARD", 1,
            "How many total quavers (eighth notes) are contained in 4 complete bars of 6/8 time?",
            "Total quavers = ____",
            ["24"],
            "Each bar of 6/8 holds 6 quavers, so 4 bars hold 4 x 6 = 24 quavers.",
            "Multiply 6 quavers per bar by 4 bars."
        ),
        make_ordering(
            "HARD", 0,
            "Arrange these musical intervals from SMALLEST (fewest semitones) to LARGEST (most semitones).",
            [
                "Major 2nd (2 semitones, e.g. C to D)",
                "Major 3rd (4 semitones, e.g. C to E)",
                "Perfect 5th (7 semitones, e.g. C to G)",
                "Perfect Octave (12 semitones, e.g. C to high C)",
            ],
            "Recognising interval sizes by both letter span and semitone count builds strong sight-singing and ear-training skills.",
            "Order from 2nd -> 3rd -> 5th -> Octave."
        ),
    ]


def build_creative_perf_02() -> list[dict[str, Any]]:
    """Directing, Script Analysis and Film Basics."""
    return [
        # 8 EASY
        make_mcq(
            "EASY", 0,
            "In a school play or Kenyan film production, who holds overall creative vision—guiding actors' performances, blocking stage movement, and unifying design choices?",
            "The Director",
            ["The Ticket Usher", "The Catering Manager", "The Security Guard"],
            "The Director interprets the script, coaches actors, and collaborates with lighting, sound, costume, and camera teams to tell one coherent story.",
            "Who directs actors and shapes the artistic vision of the entire show?"
        ),
        make_mcq(
            "EASY", 0,
            "Who manages backstage logistics, maintains the master prompt book, tracks props, and calls lighting and sound cues during live theatre performances?",
            "The Stage Manager",
            ["The Film Distributor", "The Audience Critic", "The Newspaper Reporter"],
            "Once opening night begins, the Stage Manager runs the live show from the prompt desk so every scene change and cue hits on time.",
            "Their title literally includes 'Stage' and 'Manager'."
        ),
        make_mcq(
            "EASY", 1,
            "What is 'subtext' in script analysis?",
            "The unspoken underlying feelings, intentions, or hidden meaning beneath a character's spoken dialogue",
            [
                "The page numbers printed at the bottom of a script",
                "The subtitles translated into another language",
                "The list of cast names on the cover page",
            ],
            "For example, a character calmly saying 'I am fine' while clenching their fists has subtext revealing anger or hurt.",
            "Prefix 'sub-' means 'underneath'—the hidden meaning beneath the text."
        ),
        make_mcq(
            "EASY", 2,
            "In film and video storytelling, which camera shot shows the entire setting (such as a Nairobi skyline or school compound) to establish WHERE and WHEN a scene takes place?",
            "Wide Shot (Establishing / Long Shot)",
            ["Extreme Close-Up", "Over-the-shoulder whisper shot", "Audio-only black screen"],
            "An Establishing Wide Shot orients viewers geographically before cutting closer to characters' actions and emotions.",
            "Which shot captures the widest view of the environment?"
        ),
        make_mcq(
            "EASY", 2,
            "When a film director wants the audience to feel a character's tear, quiet fear, or sudden realisation intensely, which camera shot is MOST effective?",
            "Close-Up (CU)",
            ["Extreme Wide Shot from a helicopter", "Blank title card", "Empty hallway static shot"],
            "A Close-Up fills the frame with the actor's face (or a crucial object), drawing viewers directly into intimate emotion.",
            "Think of bringing the camera very close to the actor's facial expression."
        ),
        make_tf(
            "EASY", 0,
            "True or False: In stage directing, 'blocking' refers to planning and rehearsing the exact positions and movements of actors across the stage.",
            True,
            "Thoughtful blocking ensures clear sightlines for the audience, natural movement, and visual storytelling of character relationships.",
            "Think about how a director maps where actors walk and stand on stage."
        ),
        make_tf(
            "EASY", 1,
            "True or False: 'Pacing' in theatre and film refers to the speed and rhythm with which scenes, dialogue, and action unfold to sustain audience engagement.",
            True,
            "Fast pacing heightens urgency during a chase or argument, while slower pacing lets emotional turning points sink in.",
            "Connect 'pacing' to tempo and rhythm in storytelling."
        ),
        make_fill(
            "EASY", 2,
            "Complete the camera shot name that frames an actor roughly from the waist up, commonly used for natural dialogue and body language.",
            "A camera shot framing a character from the waist up is called a ____ Shot (MS).",
            ["Medium", "medium"],
            "Medium Shots balance facial expression with hand gestures and interaction between two characters.",
            "Between Wide and Close-Up—initials MS."
        ),
        # 8 MEDIUM
        make_mcq(
            "MEDIUM", 0,
            "How do LIGHTING and SOUND designers work together to build atmosphere during a tense night-time courtroom or storm scene in a Kenya National Drama Festival play?",
            "Cool dim shadows or focused spotlights isolate characters visually while subtle rain, thunder, or low rhythmic soundscapes heighten suspense",
            [
                "Full bright fluorescent house lights stay on with loud cheerful pop music",
                "Turning off all stage lights and microphones for 20 minutes",
                "Flashing random strobe lights unrelated to the script",
            ],
            "Coordinated lighting (colour, intensity, direction) and sound (ambience, cues, silence) immerse the audience without overshadowing dialogue.",
            "Match dim focused light and tense sound cues to a suspenseful night scene."
        ),
        make_mcq(
            "MEDIUM", 1,
            "How is 'dramatic tension' best sustained across a short play or student film?",
            "By placing a clear goal in front of the protagonist and escalating obstacles, high stakes, and uncertainty until the climax",
            [
                "By solving every problem effortlessly in the first 30 seconds",
                "By removing all conflict so every character agrees on everything",
                "By repeating the exact same casual greeting ten times",
            ],
            "Without conflict, obstacles, and meaningful stakes, audiences lose curiosity about what happens next.",
            "Think about what keeps you on the edge of your seat during a drama."
        ),
        make_mcq(
            "MEDIUM", 2,
            "In film language, what psychological effect does filming a character from a LOW ANGLE (camera placed low, looking UP at the character) create?",
            "It makes the character appear powerful, dominant, heroic, or intimidating",
            [
                "It makes the character look tiny, weak, and helpless",
                "It hides the character's head completely",
                "It shows the top of the character's shoes only",
            ],
            "Low-angle shots grant visual dominance, whereas high-angle shots (looking down) tend to make a subject look vulnerable or overwhelmed.",
            "Imagine looking UP at a towering figure—do they feel strong or weak?"
        ),
        make_scenario(
            "MEDIUM", 1,
            "In a Grade 9 Kenyan drama script about exam integrity, Amina hands back a leaked paper and tells her best friend softly: 'You worked hard all year—you don't need shortcuts.' Her friend replies stiffly: 'Sure. Whatever you say,' while looking away.",
            "What is the SUBTEXT of the friend's reply?",
            "Defensiveness, guilt, and reluctance to admit temptation—not genuine agreement",
            [
                "Wholehearted cheerful gratitude",
                "Complete confusion about what exams are",
                "Excitement about going on holiday",
            ],
            "The stiff tone and averted gaze contradict the polite surface words, revealing inner conflict for the actor to portray.",
            "Notice the contrast between the words 'Sure' and the stiff body language."
        ),
        make_scenario(
            "MEDIUM", 2,
            "A student filmmaking club in Nairobi shoots a 2-minute anti-bullying short film. They start with a Wide Shot of a bustling schoolyard, cut to a Medium Shot of two learners arguing, and end on a Close-Up of a bystander stepping forward with a determined expression.",
            "Why is this progression from Wide -> Medium -> Close-Up effective visual storytelling?",
            "It moves the viewer smoothly from context (setting) to interaction (conflict) to intimate emotional commitment (resolution)",
            [
                "It confuses viewers by hiding where the story happens",
                "It prevents the audience from seeing anyone's face",
                "It eliminates the need for a storyboard",
            ],
            "Classic visual sequencing guides audience attention progressively inward toward the emotional heart of the scene.",
            "Trace how each shot zooms closer to the emotional turning point."
        ),
        make_tf(
            "MEDIUM", 2,
            "True or False: A storyboard is a visual sequence of sketched frames planning camera shots, angles, and key action BEFORE filming begins.",
            True,
            "Storyboarding saves shooting time on set and aligns the director, camera operator, and actors on every shot.",
            "Think of a comic-strip plan drawn before picking up the camera."
        ),
        make_fill(
            "MEDIUM", 1,
            "Complete the drama term for instructions printed in italics or brackets inside a script (e.g., '[Enters hurriedly, dropping her briefcase]') that guide movement rather than spoken lines.",
            "Non-spoken instructions in a play script describing entrances, expressions, or props are called stage ____.",
            ["directions", "Directions"],
            "Stage directions guide the director, actors, and designers on physical action, tone, and setting.",
            "Tells actors which way to move—'stage ____'."
        ),
        make_matching(
            "MEDIUM", 0,
            "Match each theatre/film production role to its core responsibility.",
            [
                ("Director", "Leads artistic interpretation, actor coaching, and blocking"),
                ("Stage Manager", "Runs backstage logistics, prompt book, and live show cues"),
                ("Lighting Designer", "Shapes mood, visibility, and focus using stage lights and colour gels"),
                ("Sound Designer", "Creates ambient soundscapes, audio effects, and microphone balance"),
            ],
            "Live theatre and film succeed only when artistic and technical roles collaborate seamlessly.",
            "Link each crew title to its exact creative or technical domain."
        ),
        # 4 HARD
        make_scenario(
            "HARD", 2,
            "While editing a dialogue scene between two learners sitting across a desk, a student filmmaker places the camera on one side of the desk for Shot 1 and then jumps across to the opposite side for Shot 2, making both characters suddenly appear to look in the same direction instead of at each other.",
            "Which fundamental film continuity rule was accidentally broken?",
            "The 180-degree rule (crossing the imaginary axis of action)",
            [
                "The Rule of Thirds",
                "The FITT training principle",
                "The Law of Conservation of Energy",
            ],
            "Keeping the camera on one side of the imaginary 180-degree line between two speakers preserves consistent left-right screen geography.",
            "Name the famous angle rule (in degrees) that preserves screen direction in dialogue."
        ),
        make_fill(
            "HARD", 2,
            "Complete the film audio term for sounds whose source is visibly or logically inside the story world (like footsteps or a ringing school bell), as opposed to background mood music.",
            "Sound that originates from inside the film's story world—heard by the characters themselves—is called ____ sound.",
            ["diegetic", "Diegetic"],
            "Diegetic sound grounds realism (dialogue, rain, matatu horn), while non-diegetic sound (background score, voice-over narration) guides viewer emotion.",
            "Starts with 'dieg-' (opposite of non-diegetic)."
        ),
        make_fill(
            "HARD", 1,
            "Complete the dramatic structure term for the turning point of highest tension where the protagonist confronts the central conflict.",
            "In Freytag's dramatic arc (Exposition -> Rising Action -> ____ -> Falling Action -> Resolution), the peak moment of tension is the ____.",
            ["climax", "Climax"],
            "Pacing and obstacles build steadily through Rising Action toward the Climax before resolving cleanly.",
            "The peak of the dramatic mountain (6 letters)."
        ),
        make_ordering(
            "HARD", 0,
            "Order the four main production phases of taking a Kenyan student short film from initial idea to premiere screening.",
            [
                "Development (concept brainstorming, scriptwriting, and script breakdown)",
                "Pre-Production (casting, location scouting, storyboarding, and rehearsal)",
                "Production (principal photography—filming all camera shots and recording audio)",
                "Post-Production (video editing, sound mixing, colour grading, and final export)",
            ],
            "Disciplined pre-production and storyboarding make filming smooth and editing crisp.",
            "Follow Development -> Pre-Production -> Production -> Post-Production."
        ),
    ]


def build_creative_sport_01() -> list[dict[str, Any]]:
    """Exercise Physiology and Training Principles."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    qs.append(make_mcq(
        "EASY", 0,
        "In sports training, what does the acronym FITT stand for?",
        "Frequency, Intensity, Time, and Type",
        [
            "Fast, Indoor, Team, and Tactical",
            "Flexibility, Injury, Tempo, and Track",
            "Footwork, Interval, Throw, and Tackle",
        ],
        "Coaches adjust Frequency (how often), Intensity (how hard), Time (how long), and Type (mode of exercise) to design safe fitness plans.",
        "Remember the four variables of any workout schedule: how often, how hard, how long, and what kind."
    ))
    qs.append(make_mcq(
        "EASY", 0,
        "What does the training principle of 'Progressive Overload' mean?",
        "Gradually increasing training demand (weight, distance, or intensity) over time so the body adapts and grows fitter without injury",
        [
            "Lifting the heaviest possible weight on Day 1 without warming up",
            "Doing the exact same easy walk forever without any challenge",
            "Skipping all rest days for an entire month",
        ],
        "Gradual, controlled increases stimulate muscular and cardiovascular adaptation safely while avoiding overtraining injuries.",
        "Focus on BOTH words: 'Progressive' (gradual) + 'Overload' (slightly beyond current comfort)."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "Which energy system dominates during an explosive 100-metre sprint lasting about 11 seconds?",
        "Anaerobic energy system (producing rapid energy without relying on immediate oxygen delivery)",
        [
            "Purely slow aerobic fat oxidation",
            "Photosynthesis in skeletal muscles",
            "Digestive enzyme hydrolysis only",
        ],
        "All-out sprints demand instant ATP far faster than oxygen can reach muscles, relying on anaerobic ATP-PC and lactic pathways.",
        "Does a 100 m sprint have time for slow oxygen-based metabolism?"
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "Which energy system is the primary engine for Kenyan long-distance marathon runners competing over 42.2 km?",
        "Aerobic energy system (using oxygen to break down carbohydrates and fats steadily over long periods)",
        [
            "Anaerobic ATP-PC system lasting only 10 seconds",
            "Purely static stretching",
            "Zero-oxygen sprinting exclusively",
        ],
        "Marathon endurance requires continuous oxygen delivery from heart and lungs to slow-twitch muscle fibres for over 2 hours.",
        "'Aero-' means air/oxygen—essential for sustained endurance."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "What typically happens to a learner's Resting Heart Rate (RHR) after 12 weeks of consistent aerobic endurance training (such as jogging 4 times per week)?",
        "It DECREASES because the heart muscle grows stronger and pumps more blood per beat (higher stroke volume)",
        [
            "It rises permanently above 140 beats per minute",
            "It stops beating during sleep",
            "It doubles every week",
        ],
        "Endurance athletes in Eldoret and Iten often have low resting heart rates (45-55 bpm) reflecting efficient cardiovascular conditioning.",
        "A stronger heart needs FEWER beats per minute to circulate blood at rest."
    ))
    qs.append(make_tf(
        "EASY", 2,
        "True or False: A faster Recovery Heart Rate (heart rate dropping quickly within 1-2 minutes after stopping vigorous exercise) indicates strong cardiovascular fitness.",
        True,
        "A fit cardiovascular system clears metabolic by-products and restores resting pulse rapidly after intense effort.",
        "Does a fitter heart bounce back to normal faster or slower after a run?"
    ))
    qs.append(make_tf(
        "EASY", 0,
        "True or False: According to the principle of Reversibility ('use it or lose it'), fitness gains gradually decline if an athlete stops training for several weeks.",
        True,
        "Detraining reverses cardiovascular and muscular adaptations, which is why athletes maintain light off-season conditioning.",
        "Think about what happens to stamina after two months of complete inactivity."
    ))
    qs.append(make_fill(
        "EASY", 1,
        "Complete the by-product that accumulates in muscles during intense anaerobic exercise (such as a 400 m sprint), contributing to burning muscle fatigue.",
        "During vigorous anaerobic exercise without enough oxygen, muscles accumulate ____ acid (lactate).",
        ["lactic", "Lactic"],
        "Proper cool-down jogging and hydration help the body clear lactate and reduce post-exercise stiffness.",
        "Starts with 'lact-'."
    ))
    # 8 MEDIUM
    # Estimated Max Heart Rate for a 15-year-old Grade 9 learner: 220 - 15 = 205 bpm; 70% aerobic zone = 143.5 -> let's use 14-year-old: 220 - 14 = 206; or 15yo -> 205 bpm
    mhr9 = 220 - 15
    qs.append(make_mcq(
        "MEDIUM", 2,
        "Using the standard formula Maximum Heart Rate (MHR) = 220 - age, what is the estimated Maximum Heart Rate for a 15-year-old Grade 9 athlete?",
        f"{mhr9} bpm",
        ["185 bpm", "235 bpm", "150 bpm"],
        f"MHR = 220 - 15 = {mhr9} beats per minute (bpm).",
        "Subtract age (15) from 220."
    ))
    qs.append(make_mcq(
        "MEDIUM", 0,
        "A Grade 9 netball player in Nakuru wants to improve her aerobic endurance using FITT. Currently she jogs 2 days/week for 15 minutes. Which adjustment safely applies Progressive Overload?",
        "Increasing to 3 days/week for 20-25 minutes at moderate conversational intensity (65-75% MHR)",
        [
            "Suddenly running a 42 km marathon tomorrow with zero rest",
            "Reducing her training to 5 minutes once a month",
            "Holding her breath for the entire workout",
        ],
        "Modest increases in frequency (2 -> 3 days) and duration (15 -> 25 min) stimulate safe adaptation while preventing shin splints or burnout.",
        "Choose a gradual, realistic increase in FITT variables."
    ))
    qs.append(make_mcq(
        "MEDIUM", 0,
        "Why do elite Kenyan distance runners train at high-altitude camps such as Iten (2,400 m above sea level)?",
        "Lower oxygen partial pressure at high altitude stimulates the body to produce more red blood cells (erythropoietin response), enhancing oxygen-carrying capacity",
        [
            "High altitude removes gravity completely",
            "There is twice as much oxygen in mountain air",
            "High-altitude air prevents muscles from needing carbohydrates",
        ],
        "Altitude acclimatisation raises haemoglobin and red blood cell concentration, boosting aerobic performance at sea-level races.",
        "Think about how the body adapts to thinner, lower-oxygen mountain air."
    ))
    qs.append(make_scenario(
        "MEDIUM", 2,
        "Two Grade 9 athletes complete a vigorous 800 m shuttle run and both finish with a pulse of 180 bpm. Two minutes later, Athlete A's pulse has dropped to 120 bpm, while Athlete B's pulse is still 158 bpm.",
        "What does this Recovery Heart Rate comparison indicate?",
        "Athlete A has stronger cardiovascular fitness because their heart rate recovered by 60 bpm in 2 minutes compared to Athlete B's 22 bpm",
        [
            "Athlete B has better aerobic fitness because their heart stayed high",
            "Both athletes have identical cardiovascular recovery",
            "Athlete A did not run the 800 m",
        ],
        "A steeper heart-rate drop during the first 1-2 minutes of rest signals efficient parasympathetic recovery and superior aerobic conditioning.",
        "Compare how many bpm each athlete dropped in 2 minutes (60 bpm vs 22 bpm)."
    ))
    qs.append(make_scenario(
        "MEDIUM", 0,
        "A school rugby flanker prepares for county matches by doing ONLY slow 10 km road jogs and zero sprint intervals, agility drills, or upper-body strength work.",
        "Which training principle is being neglected?",
        "Specificity (training must match the actual movement patterns, energy systems, and muscle demands of the target sport)",
        ["Reversibility", "Hydration balance", "Tournament seeding"],
        "Rugby requires repeated anaerobic sprints, tackling strength, and agility alongside aerobic recovery—not slow distance jogging alone.",
        "Training should be 'specific' to the demands of the sport."
    ))
    qs.append(make_tf(
        "MEDIUM", 0,
        "True or False: Dynamic stretching (leg swings, high knees, arm circles) is recommended during a warm-up, while held static stretching is best reserved for the cool-down.",
        True,
        "Dynamic mobility warms muscles and prepares joints for explosive movement, whereas static stretching after exercise restores muscle length and flexibility.",
        "Compare active movement warm-ups with relaxed post-workout stretches."
    ))
    qs.append(make_fill(
        "MEDIUM", 0,
        "Complete the training principle stating that workouts should be tailored specifically to the muscles, skills, and energy system used in an athlete's chosen sport.",
        "Designing drills that directly mirror the demands of football, swimming, or sprinting applies the principle of ____.",
        ["specificity", "Specificity"],
        "A swimmer builds swimming fitness fastest in the pool; a sprinter improves speed through sprint mechanics and power drills.",
        "Derived from the word 'specific'."
    ))
    qs.append(make_matching(
        "MEDIUM", 0,
        "Match each letter of the FITT training principle to its practical example for a Grade 9 runner.",
        [
            ("Frequency", "Training 4 days per week with 3 recovery days"),
            ("Intensity", "Working at 70-80% of Maximum Heart Rate"),
            ("Time", "Sustaining continuous running for 30 minutes per session"),
            ("Type", "Choosing interval track running or cross-training cycling"),
        ],
        "Manipulating one or two FITT variables at a time produces steady progress while preventing overuse injuries.",
        "Match days/week (Frequency), % MHR (Intensity), minutes (Time), and activity mode (Type)."
    ))
    # 4 HARD
    # Target heart rate: 20-year-old MHR = 200 bpm; aerobic training zone 60%-80% => 120 to 160 bpm
    low17 = round(200 * 0.60)
    high17 = round(200 * 0.80)
    qs.append(make_scenario(
        "HARD", 2,
        "A 20-year-old youth athletics trainee in Eldoret has an estimated Maximum Heart Rate of 200 bpm (220 - 20). Her coach prescribes an aerobic endurance session at 60% to 80% of MHR.",
        "What is her target heart rate zone in beats per minute (bpm)?",
        f"{low17} bpm to {high17} bpm",
        ["100 bpm to 140 bpm", "140 bpm to 180 bpm", "80 bpm to 120 bpm"],
        f"Lower bound = 0.60 x 200 = {low17} bpm. Upper bound = 0.80 x 200 = {high17} bpm.",
        "Multiply 200 bpm by 0.60 and by 0.80."
    ))
    qs.append(make_fill(
        "HARD", 1,
        "Complete the physiological measurement representing the maximum volume of oxygen an athlete's body can consume per kilogram per minute during exhaustive aerobic exercise.",
        "The gold-standard laboratory measure of aerobic endurance capacity is known as ____ max.",
        ["VO2", "vo2", "VO2max"],
        "Elite Kenyan marathoners boast exceptionally high VO2 max values alongside remarkable running economy.",
        "V (volume) + O2 (oxygen)."
    ))
    # Pulse count: 16 beats counted in 15 seconds => 16 * 4 = 64 bpm
    rhr19 = 16 * 4
    qs.append(make_num(
        "HARD", 2,
        "On waking up in the morning, a Grade 9 learner counts 16 radial pulse beats at the wrist in 15 seconds. What is their Resting Heart Rate in beats per minute (bpm)?",
        "Resting Heart Rate = ____ bpm",
        [str(rhr19)],
        f"Since 15 seconds is one-quarter of a minute (60 / 15 = 4), RHR = 16 x 4 = {rhr19} bpm.",
        "Multiply the 15-second pulse count (16) by 4 to get beats per minute."
    ))
    qs.append(make_ordering(
        "HARD", 0,
        "Order the four essential phases of a safe, scientifically structured Grade 9 athletics training session from START to FINISH.",
        [
            "Light pulse-raiser jog (5 min) to elevate core temperature and blood flow",
            "Dynamic mobility stretches and sport-specific drills to prepare joints and muscles",
            "Main conditioning block applying FITT and progressive overload targets",
            "Gradual cool-down walk, static flexibility stretches, hydration, and recovery pulse check",
        ],
        "Never skip warm-up or cool-down—proper session sequencing lowers injury risk and accelerates recovery.",
        "Start with pulse-raiser, then dynamic warm-up, main workout, and static cool-down."
    ))
    return qs


def build_creative_sport_02() -> list[dict[str, Any]]:
    """Tournament Organisation, Officiating and Sports Careers."""
    qs: list[dict[str, Any]] = []
    # 8 EASY
    # Single knockout for 16 teams: N - 1 = 15 matches
    ko1 = 16 - 1
    qs.append(make_mcq(
        "EASY", 0,
        "In a single-elimination KNOCKOUT football tournament featuring 16 Kenyan Junior School teams (with no third-place playoff), how many total matches are played to crown the champion?",
        f"{ko1} matches",
        ["16 matches", "8 matches", "32 matches"],
        f"Every match eliminates exactly 1 team; to eliminate 15 of 16 teams and leave 1 champion requires N - 1 = 16 - 1 = {ko1} matches.",
        "Use the single-knockout formula: Matches = N - 1."
    ))
    qs.append(make_mcq(
        "EASY", 0,
        "What is the main advantage of a ROUND-ROBIN (league) tournament format compared to a single-knockout format?",
        "Every team plays every other team, giving fair ranking and guaranteed multiple matches rather than elimination after one bad day",
        [
            "It finishes in half as many matches as knockout",
            "Half the teams go home after their very first match",
            "It requires no referees or scorekeepers",
        ],
        "Round-robin leagues (like the FKF Premier League) reward consistent performance across all opponents, though they require more fixtures and time.",
        "Think about what happens if a strong team has one unlucky match in knockout vs league."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "Which sports career specialist diagnoses and rehabilitates musculoskeletal injuries (such as sprained ankles or torn ligaments) to help athletes return safely to play?",
        "Sports Physiotherapist",
        ["Stadium Ticket Vendor", "Kit Launderer", "Broadcast Camera Operator"],
        "Sports physiotherapists use exercise therapy, taping, and rehabilitation protocols to heal injuries and prevent recurrence.",
        "Think of physical therapy and injury rehabilitation."
    ))
    qs.append(make_mcq(
        "EASY", 1,
        "Which sports career focuses on applying nutrition, biomechanics, and exercise physiology data to optimise athletes' training plans and recovery?",
        "Sports Scientist",
        ["Turnstile Attendant", "Scoreboard Painter", "Parking Marshal"],
        "Sports scientists analyse VO2 max, lactate thresholds, nutrition, and movement biomechanics to elevate athletic performance scientifically.",
        "Look for the word 'Scientist' linked to physiology and biomechanics."
    ))
    qs.append(make_mcq(
        "EASY", 2,
        "During a school rugby or football match, a player collides head-on with an opponent and appears dizzy, confused, and complains of a headache. What is the MANDATORY concussion safety protocol?",
        "Remove the player from play immediately ('If in doubt, sit them out'), notify medical staff/parents, and do NOT allow same-day return to play",
        [
            "Pour cold water on their head and send them right back onto the pitch",
            "Wait until the match ends before checking on them",
            "Tell the player to sprint five laps to shake off the dizziness",
        ],
        "Returning to play with an undiagnosed concussion risks catastrophic second-impact brain injury; immediate removal and medical clearance are mandatory.",
        "Remember the universal golden rule of concussion safety: 'If in doubt, sit them out!'"
    ))
    qs.append(make_tf(
        "EASY", 2,
        "True or False: Inclusive sports officiating and school tournament design should adapt rules, equipment, or categories so learners with physical or sensory disabilities can participate meaningfully.",
        True,
        "Inclusive sport (such as para-athletics, goalball, and adapted basketball) upholds every learner's constitutional right to physical activity and dignity.",
        "Does ethical school sport exclude or adapt for learners with disabilities?"
    ))
    qs.append(make_tf(
        "EASY", 1,
        "True or False: Neutrality, thorough knowledge of the laws of the game, clear whistle/hand signals, and calm conflict management are core qualities of an ethical sports official (referee/umpire).",
        True,
        "Fair, consistent officiating protects player safety and earns respect from coaches, players, and spectators.",
        "Think about what makes players trust a referee's decisions."
    ))
    qs.append(make_fill(
        "EASY", 0,
        "Complete the tournament scheduling term for allowing a top-seeded team to advance automatically past Round 1 when the number of teams is not a power of 2 (e.g., 6 or 10 teams).",
        "When a knockout bracket has 6 teams instead of 8, two teams receive a first-round ____ to advance directly to the next round.",
        ["bye", "Bye"],
        "Byes ensure that from Round 2 onward, the remaining teams equal a clean power of 2 (4, 8, 16).",
        "A 3-letter word sounding like 'buy'."
    ))
    # 8 MEDIUM
    # Single round-robin for 6 teams: N(N-1)/2 = 6*5/2 = 15 matches
    rr9 = (6 * 5) // 2
    qs.append(make_mcq(
        "MEDIUM", 0,
        "Six sub-county netball teams compete in a SINGLE round-robin tournament where every team plays every other team exactly once. Using N(N - 1) / 2, how many total matches are needed?",
        f"{rr9} matches",
        ["30 matches", "12 matches", "6 matches"],
        f"Total fixtures = N(N - 1) / 2 = (6 x 5) / 2 = {rr9} matches.",
        "Apply N(N - 1) / 2 with N = 6."
    ))
    # Knockout with 12 teams: byes = next power of 2 (16) - 12 = 4 byes
    byes10 = 16 - 12
    qs.append(make_mcq(
        "MEDIUM", 0,
        "A single-knockout volleyball tournament has 12 registered school teams. Since 12 is not a power of 2, how many first-round BYES must be awarded (next power of 2 minus N)?",
        f"{byes10} byes",
        ["2 byes", "6 byes", "8 byes"],
        f"The next power of 2 above 12 is 16. Number of byes = 16 - 12 = {byes10} byes (the other 8 teams play 4 first-round matches, leaving 4 + 4 = 8 quarter-finalists).",
        "Subtract 12 from the next power of 2 (16)."
    ))
    qs.append(make_mcq(
        "MEDIUM", 2,
        "What is the primary purpose of 'seeding' top-ranked teams into opposite halves of a knockout tournament draw?",
        "To prevent the strongest contenders from eliminating each other in Round 1 and ensure balanced, exciting late-stage matches",
        [
            "To guarantee that seeded teams never have to obey match rules",
            "To eliminate lower-ranked schools before kick-off",
            "To double the number of yellow cards issued",
        ],
        "Seeding keeps fair competition alive through quarter-finals, semi-finals, and the final.",
        "Why shouldn't the #1 and #2 strongest teams meet in the very first round?"
    ))
    qs.append(make_scenario(
        "MEDIUM", 2,
        "During a heated inter-school basketball semi-final in Mombasa, a spectator shouts insults at a young trainee referee and a team captain begins arguing aggressively over a foul call.",
        "How should an ethical team captain respond to model true sports leadership?",
        "Calm teammates down, respect the referee's decision, address the official politely during a stoppage if clarification is needed, and promote fair play",
        [
            "Encourage spectators to storm the court",
            "Refuse to continue playing until the referee is replaced",
            "Retaliate with a deliberate hard foul on the next possession",
        ],
        "Ethical captains de-escalate conflict, uphold sportsmanship, and protect the safety and spirit of school competitions.",
        "Choose the response that models calm leadership and respect for officials."
    ))
    qs.append(make_scenario(
        "MEDIUM", 0,
        "A county sports coordinator in Kisumu has 16 football teams and only 2 days across 4 pitches. She wants every team guaranteed at least 3 group matches before deciding the overall champion.",
        "Which hybrid tournament format best meets both time limits and fair play?",
        "Group-stage round-robin (4 groups of 4 teams = 24 matches) followed by knockout quarter-finals/semi-finals/final (7 matches = 31 total)",
        [
            "Full double round-robin where all 16 teams play each other twice (240 matches)",
            "Pure single knockout where 8 teams leave after 1 match",
            "Flipping a coin to select the winner",
        ],
        "Group-stage + knockout (used in AFCON and FIFA World Cup) guarantees every team 3 matches while finishing cleanly within a weekend.",
        "Think of the format used in AFCON and the World Cup."
    ))
    qs.append(make_tf(
        "MEDIUM", 2,
        "True or False: Anti-doping ethics (enforced in Kenya by the Anti-Doping Agency of Kenya, ADAK) prohibit performance-enhancing drugs because they endanger athlete health and destroy fair competition.",
        True,
        "ADAK educates young Kenyan athletes on clean sport, testing rules, and checking medications before use.",
        "Think about why Kenya established ADAK to protect clean athletics."
    ))
    qs.append(make_fill(
        "MEDIUM", 2,
        "Complete the acronym of Kenya's national anti-doping body dedicated to promoting clean, drug-free sport.",
        "The Anti-Doping Agency of Kenya is abbreviated as ____.",
        ["ADAK", "adak"],
        "ADAK works alongside WADA to educate athletes and safeguard Kenya's proud global athletics reputation.",
        "Initials of Anti-Doping Agency of Kenya."
    ))
    qs.append(make_matching(
        "MEDIUM", 1,
        "Match each sports industry career to its primary professional focus.",
        [
            ("Sports Coach", "Plans seasonal training, teaches tactics, and mentors athletes"),
            ("Sports Physiotherapist", "Prevents, diagnoses, and rehabilitates athletic injuries"),
            ("Sports Official (Referee/Umpire)", "Enforces laws of the game impartially and protects match safety"),
            ("Sports Administrator / Manager", "Organises tournaments, budgets, sponsorships, and club operations"),
        ],
        "Kenya's growing sports ecosystem offers diverse careers far beyond being a professional player.",
        "Match each career title to training, injury rehab, rule enforcement, or event management."
    ))
    # 4 HARD
    # Double round-robin for 8 teams (home and away): N(N-1) = 8 * 7 = 56 matches
    drr17 = 8 * 7
    qs.append(make_scenario(
        "HARD", 0,
        "Eight county youth football academies form a DOUBLE round-robin league where each team plays every other team twice (one home match and one away match).",
        "How many total league matches will be played across the entire season?",
        f"{drr17} matches",
        ["28 matches", "64 matches", "16 matches"],
        f"Single round-robin = N(N - 1)/2 = 28 matches. Double round-robin (home and away) = N(N - 1) = 8 x 7 = {drr17} matches.",
        "For double round-robin, multiply N x (N - 1) without dividing by 2."
    ))
    qs.append(make_fill(
        "HARD", 2,
        "Complete the graduated medical safety protocol name that requires a concussed athlete to progress step-by-step from rest to light aerobic activity and non-contact drills before full match clearance.",
        "Before resuming competitive matches after a concussion, an athlete must complete a medically supervised Graduated Return-to-____ (GRTP) protocol.",
        ["Play", "play"],
        "Each GRTP stage takes at least 24 hours symptom-free, protecting young brains from premature return.",
        "The 'P' in GRTP (4 letters)."
    ))
    # Single round-robin for 10 teams: 10*9/2 = 45 matches
    rr19 = (10 * 9) // 2
    qs.append(make_num(
        "HARD", 0,
        "Ten Junior School volleyball teams enter a single round-robin championship where every team plays every other team once. Calculate the total number of matches.",
        "Total matches = ____",
        [str(rr19)],
        f"Matches = N(N - 1) / 2 = (10 x 9) / 2 = {rr19} matches.",
        "Use N(N - 1) / 2 with N = 10."
    ))
    qs.append(make_ordering(
        "HARD", 2,
        "Order the mandatory emergency response steps when a Grade 9 football player suffers a suspected concussion during a school tournament.",
        [
            "Stop play immediately and safely remove the athlete from the pitch",
            "Assess red-flag symptoms (confusion, headache, nausea, balance loss) and alert first-aid/medics",
            "Notify parents/guardians and ensure formal medical evaluation by a qualified clinician",
            "Complete a symptom-free Graduated Return-to-Play protocol with medical clearance before next match",
        ],
        "Strict adherence to concussion protocols saves lives and protects long-term brain health in youth sports.",
        "Start with immediate removal from play and end with medical clearance after graduated return."
    ))
    return qs


# =============================================================================
# 9. REGISTRY, MATERIALIZER, QA VALIDATOR & EXPORTERS
# =============================================================================

GENERATORS: dict[str, Any] = {
    # Mathematics (10)
    "substrand-math-g9-numbers-01": build_math_numbers_01,
    "substrand-math-g9-numbers-02": build_math_numbers_02,
    "substrand-math-g9-algebra-01": build_math_algebra_01,
    "substrand-math-g9-algebra-02": build_math_algebra_02,
    "substrand-math-g9-measurements-01": build_math_measurements_01,
    "substrand-math-g9-measurements-02": build_math_measurements_02,
    "substrand-math-g9-geometry-01": build_math_geometry_01,
    "substrand-math-g9-geometry-02": build_math_geometry_02,
    "substrand-math-g9-data-handling-01": build_math_data_01,
    "substrand-math-g9-data-handling-02": build_math_data_02,
    # English (6)
    "substrand-english-g9-grammar-01": build_eng_grammar_01,
    "substrand-english-g9-grammar-02": build_eng_grammar_02,
    "substrand-english-g9-reading-01": build_eng_reading_01,
    "substrand-english-g9-reading-02": build_eng_reading_02,
    "substrand-english-g9-writing-communication-01": build_eng_writing_01,
    "substrand-english-g9-writing-communication-02": build_eng_writing_02,
    # Kiswahili (6)
    "substrand-kiswahili-g9-sarufi-01": build_kis_sarufi_01,
    "substrand-kiswahili-g9-sarufi-02": build_kis_sarufi_02,
    "substrand-kiswahili-g9-ufahamu-fasihi-01": build_kis_fasihi_01,
    "substrand-kiswahili-g9-ufahamu-fasihi-02": build_kis_fasihi_02,
    "substrand-kiswahili-g9-uandishi-01": build_kis_uandishi_01,
    "substrand-kiswahili-g9-uandishi-02": build_kis_uandishi_02,
    # Integrated Science (6)
    "substrand-int-sci-g9-chemistry-01": build_sci_chem_01,
    "substrand-int-sci-g9-chemistry-02": build_sci_chem_02,
    "substrand-int-sci-g9-biology-01": build_sci_bio_01,
    "substrand-int-sci-g9-biology-02": build_sci_bio_02,
    "substrand-int-sci-g9-physics-01": build_sci_phys_01,
    "substrand-int-sci-g9-physics-02": build_sci_phys_02,
    # Social Studies (6)
    "substrand-social-g9-history-independence-01": build_social_hist_01,
    "substrand-social-g9-history-independence-02": build_social_hist_02,
    "substrand-social-g9-geography-economy-01": build_social_geo_01,
    "substrand-social-g9-geography-economy-02": build_social_geo_02,
    "substrand-social-g9-civics-global-01": build_social_civics_01,
    "substrand-social-g9-civics-global-02": build_social_civics_02,
    # Agriculture (6)
    "substrand-agri-g9-sustainable-farming-01": build_agri_sust_01,
    "substrand-agri-g9-sustainable-farming-02": build_agri_sust_02,
    "substrand-agri-g9-livestock-health-01": build_agri_live_01,
    "substrand-agri-g9-livestock-health-02": build_agri_live_02,
    "substrand-agri-g9-agribusiness-01": build_agri_biz_01,
    "substrand-agri-g9-agribusiness-02": build_agri_biz_02,
    # Pre-Technical Studies (6)
    "substrand-pre-tech-g9-engineering-design-01": build_pretech_eng_01,
    "substrand-pre-tech-g9-engineering-design-02": build_pretech_eng_02,
    "substrand-pre-tech-g9-electronics-energy-01": build_pretech_elec_01,
    "substrand-pre-tech-g9-electronics-energy-02": build_pretech_elec_02,
    "substrand-pre-tech-g9-computing-enterprise-01": build_pretech_comp_01,
    "substrand-pre-tech-g9-computing-enterprise-02": build_pretech_comp_02,
    # Creative Arts and Sports (6)
    "substrand-creative-g9-visual-arts-01": build_creative_vis_01,
    "substrand-creative-g9-visual-arts-02": build_creative_vis_02,
    "substrand-creative-g9-performing-arts-01": build_creative_perf_01,
    "substrand-creative-g9-performing-arts-02": build_creative_perf_02,
    "substrand-creative-g9-sports-fitness-01": build_creative_sport_01,
    "substrand-creative-g9-sports-fitness-02": build_creative_sport_02,
}


def load_existing_prompts() -> set[str]:
    prompts: set[str] = set()
    existing_db = REPO_ROOT / "data" / "cbe_database.json"
    if existing_db.exists():
        data = json.loads(existing_db.read_text(encoding="utf-8"))
        for q in data.get("questions", []):
            p = q.get("prompt") or q.get("question") or ""
            if p:
                prompts.add(_norm_prompt(p))

    extra_banks = [
        REPO_ROOT / "docs" / "content" / "generated" / "grade-1" / "bulk-questions.json",
        REPO_ROOT / "docs" / "content" / "generated" / "grade-2" / "bulk-questions.json",
        REPO_ROOT / "docs" / "content" / "generated" / "grade-7" / "mathematics" / "pilot-120-questions.json",
        REPO_ROOT / "docs" / "content" / "generated" / "grade-7" / "bulk-questions.json",
        REPO_ROOT / "docs" / "content" / "generated" / "grade-8" / "bulk-questions.json",
    ]
    for path in extra_banks:
        if path.exists():
            raw = json.loads(path.read_text(encoding="utf-8"))
            items = raw if isinstance(raw, list) else raw.get("questions", [])
            for q in items:
                p = q.get("prompt") or ""
                if p:
                    prompts.add(_norm_prompt(p))
    return prompts


def load_g9_scope() -> dict[str, dict[str, Any]]:
    scope = json.loads(SCOPE_PATH.read_text(encoding="utf-8"))
    g9 = scope["grades"]["grade-9"]
    out: dict[str, dict[str, Any]] = {}
    for la in g9["learning_areas"]:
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


def sql_json(v: Any) -> str:
    return "'" + json.dumps(v, ensure_ascii=False).replace("'", "''") + "'::jsonb"


def build_insert_values_tuple(it: dict[str, Any]) -> str:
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


def materialize_item(raw: dict[str, Any], ss_meta: dict[str, Any], q_idx: int) -> dict[str, Any]:
    ss_id = ss_meta["sub_strand_id"]
    short_key = ss_id.replace("substrand-", "")
    qid = f"q-{short_key}-{q_idx:03d}"
    lo_id = ss_meta["outcomes"][raw["lo_idx"]]
    qtype = raw["type"]
    diff = raw["difficulty"]

    options: list[dict[str, str]] = []
    correct_option_id: str | None = None
    correct_boolean: bool | None = None
    matching_pairs: list[dict[str, str]] = []
    correct_order_ids: list[str] = []
    fill_blank_answers: list[str] = []
    blank_template: str | None = None
    correct_answer_display = ""

    metadata: dict[str, Any] = {
        "batch": "grade_9_bulk_1040",
        "oer_scope_only": True,
    }

    if qtype in ("MULTIPLE_CHOICE", "SCENARIO"):
        options, correct_option_id = _shuffle_options(raw["correct_text"], raw["distractors"], qid)
        correct_answer_display = f"{correct_option_id}: {raw['correct_text']}"
        metadata["recomputed_answer"] = str(raw["correct_text"])
    elif qtype == "TRUE_FALSE":
        correct_boolean = bool(raw["correct_boolean"])
        correct_answer_display = "True" if correct_boolean else "False"
        metadata["recomputed_answer"] = correct_answer_display
    elif qtype == "FILL_BLANK":
        fill_blank_answers = list(raw["fill_blank_answers"])
        blank_template = raw["blank_template"]
        correct_answer_display = fill_blank_answers[0]
        metadata["recomputed_answer"] = fill_blank_answers[0]
    elif qtype == "NUMBER_ENTRY":
        fill_blank_answers = list(raw["fill_blank_answers"])
        blank_template = raw["blank_template"]
        metadata["numericAnswer"] = raw["numeric_answer"]
        correct_answer_display = str(raw["numeric_answer"]["value"])
        metadata["recomputed_answer"] = correct_answer_display
    elif qtype == "MATCHING":
        matching_pairs = list(raw["matching_pairs"])
        correct_answer_display = "; ".join(f"{p['leftText']} => {p['rightText']}" for p in matching_pairs)
        metadata["recomputed_answer"] = correct_answer_display
    elif qtype == "ORDERING":
        ordered_texts = list(raw["ordered_items"])
        tagged = [(f"o{i+1}", txt) for i, txt in enumerate(ordered_texts)]
        correct_order_ids = [oid for oid, _ in tagged]
        rng = _rng_for(qid)
        shuffled = list(tagged)
        rng.shuffle(shuffled)
        if [oid for oid, _ in shuffled] == correct_order_ids:
            shuffled.reverse()
        options = [{"id": oid, "text": txt} for oid, txt in shuffled]
        correct_answer_display = " -> ".join(ordered_texts)
        metadata["recomputed_answer"] = correct_answer_display
    else:
        raise ValueError(f"Unsupported question type: {qtype}")

    return {
        "id": qid,
        "grade_id": "grade-9",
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
        "points": POINTS_BY_DIFFICULTY[diff],
        "content_status": "REVIEW",
        "verification_status": "UNVERIFIED",
        "source_reference": ss_meta["source_reference"],
        "recomputed_answer": metadata["recomputed_answer"],
        "correct_answer": correct_answer_display,
        "metadata": metadata,
    }


def run_qa_and_export() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    CHUNKS_DIR.mkdir(parents=True, exist_ok=True)

    scope_map = load_g9_scope()
    assert len(scope_map) == 52, f"Expected 52 G9 sub-strands in scope, got {len(scope_map)}"
    assert set(GENERATORS.keys()) == set(scope_map.keys()), (
        f"Generator/scope mismatch: missing={set(scope_map) - set(GENERATORS)}, extra={set(GENERATORS) - set(scope_map)}"
    )

    existing_prompts = load_existing_prompts()
    all_generated: list[dict[str, Any]] = []

    for ss_id, ss_meta in scope_map.items():
        raw_qs = GENERATORS[ss_id]()
        assert len(raw_qs) == 20, f"{ss_id}: expected 20 questions, got {len(raw_qs)}"
        diffs = Counter(q["difficulty"] for q in raw_qs)
        assert diffs == {"EASY": 8, "MEDIUM": 8, "HARD": 4}, f"{ss_id}: bad diff distribution {dict(diffs)}"
        for idx, raw in enumerate(raw_qs, start=1):
            all_generated.append(materialize_item(raw, ss_meta, idx))

    assert len(all_generated) == 1040, f"Expected 1040 generated, got {len(all_generated)}"

    passed_items: list[dict[str, Any]] = []
    rejected_items: list[dict[str, Any]] = []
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
                "spend", "spent", "fee", "tax", "vat", "paye", "commission", "rent", "income",
                "expense", "change", "total", "cash", "revenue", "margin", "markup", "worth",
                "value", "depreciat", "appreciat", "compound", "exchange", "usd", "sacco",
                "asset", "liabilit", "equity", "capital", "tariff", "kwh", "electricity",
                "printer", "inverter", "hardware", "stationery", "cooperative", "broiler",
                "cabbage", "onion", "mango", "maize", "coffee", "milk", "van", "car", "plot",
                "land", "machinery", "tractor", "grant", "credit", "fine", "ksh", "export",
            )
            if not any(w in full_text.lower() for w in money_kw):
                reasons.append("currency_misuse_kes")

        # 6. Duplicate check (within-batch + cross-grade / existing DB)
        np = _norm_prompt(item["prompt"])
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
        for h, c in list(dup_hints.items())[:30]:
            ids = [i["id"] for i in all_generated if i["hint"] == h]
            print(f"  ({c}x) {h} -> {ids}")
        sys.exit(1)

    if rejected_items:
        print(f"REJECTED {len(rejected_items)} items (summary: {dict(rejection_reasons)}):")
        for r in rejected_items[:40]:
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

    # 3. Export staging_import_grade_9.sql + compact ~40-row chunks
    col_header = (
        "INSERT INTO public.questions "
        "(id, grade_id, sub_strand_id, learning_outcome_id, type, prompt, story_scenario, difficulty, "
        "options, correct_option_id, correct_boolean, matching_pairs, correct_order_ids, "
        "fill_blank_answers, blank_template, explanation, hint, points, content_status, "
        "verification_status, source_reference, metadata) VALUES\n"
    )

    chunk_size = 35
    full_sql_parts = [
        "-- Grade 9 Bulk Question Import (1,040 items, REVIEW / UNVERIFIED, OER_SCOPE_ONLY)",
        "-- Target: jifuno-staging (hmbpethyexejjvvizqpo) ONLY. Do NOT apply to production.",
        "BEGIN;",
    ]
    for old in CHUNKS_DIR.glob("chunk_*.sql"):
        old.unlink()

    chunk_files: list[Path] = []
    for c_idx in range(0, len(passed_items), chunk_size):
        batch = passed_items[c_idx : c_idx + chunk_size]
        rows_sql = ",\n".join(build_insert_values_tuple(it) for it in batch)
        stmt = col_header + rows_sql + "\nON CONFLICT (id) DO NOTHING;"
        full_sql_parts.append(stmt)

        chunk_num = (c_idx // chunk_size) + 1
        chunk_path = CHUNKS_DIR / f"chunk_{chunk_num:02d}.sql"
        chunk_path.write_text(stmt + "\n", encoding="utf-8")
        chunk_files.append(chunk_path)

    full_sql_parts.append("COMMIT;")
    sql_path = OUT_DIR / "staging_import_grade_9.sql"
    sql_path.write_text("\n".join(full_sql_parts) + "\n", encoding="utf-8")

    # 4. Export pipeline-report.md
    type_counts = Counter(i["type"] for i in passed_items)
    area_counts = Counter(i["learning_area"] for i in passed_items)
    sample_rng = random.Random(202612099)
    sampled = sample_rng.sample(passed_items, 10)

    rep_lines = [
        "# Grade 9 Bulk Question Production Report (`OER_SCOPE_ONLY`)",
        "",
        f"- **Generated At:** {datetime.now(timezone.utc).isoformat()}",
        "- **Target Database:** `jifuno-staging` (`hmbpethyexejjvvizqpo`) ONLY — never production.",
        "- **Governance:** All 1,040 items saved with `content_status = 'REVIEW'` and `verification_status = 'UNVERIFIED'`.",
        f"- **Totals:** Generated = `{len(all_generated)}` | Passed = `{len(passed_items)}` | Rejected = `{len(rejected_items)}` | Distinct Hints = `{len(hint_counts)}/{len(all_generated)}` | Duplicates = `{dup_count}` (checked against `{len(existing_prompts)}` existing DB + Grade 1/2/7/8 prompts + within-batch).",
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

    print(f"Grade 9 Bulk COMPLETE: generated={len(all_generated)}, passed={len(passed_items)}, rejected={len(rejected_items)}, distinct_hints={len(hint_counts)}, duplicates={dup_count}")
    print(f"Chunks written: {len(chunk_files)} -> {[f'{p.name} ({p.stat().st_size} B)' for p in chunk_files]}")


if __name__ == "__main__":
    run_qa_and_export()
