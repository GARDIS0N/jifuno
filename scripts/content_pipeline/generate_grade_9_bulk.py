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


def make_num(
    difficulty: str,
    lo_idx: int,
    prompt: str,
    blank_template: str,
    answers: list[str],
    explanation: str,
    hint: str,
) -> dict[str, Any]:
    return {
        "type": "NUMBER_ENTRY",
        "difficulty": difficulty,
        "lo_idx": lo_idx,
        "prompt": prompt.strip(),
        "blank_template": blank_template.strip(),
        "fill_blank_answers": [str(a).strip() for a in answers],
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
        "If the exchange rate is 1 USD = KES 130, how much in Kenyan Shillings is USD 250?",
        fmt_kes(fx5), [fmt_kes(30000), fmt_kes(35000), fmt_kes(25000)],
        f"Multiply USD 250 by KES 130 per dollar: 250 x 130 = {fmt_kes(fx5)}.",
        "Multiply the dollar amount by the KES rate per dollar."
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
    tax11 = int(24000 * 0.10 + 8000 * 0.25 - 2400)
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
    fx13_usd = 52000 // 130  # 400 USD
    fx13_back = fx13_usd * 128  # 51200
    loss13 = 52000 - fx13_back
    qs.append(make_scenario(
        "MEDIUM", 2,
        "A Mombasa curio trader converts KES 52,000 into US dollars when the bank sells at 1 USD = KES 130. Before travelling, the trip is cancelled and she sells the dollars back at the bank's buying rate of 1 USD = KES 128.",
        "How much money does she lose in KES due to the spread between buying and selling rates?",
        fmt_kes(loss13), [fmt_kes(400), fmt_kes(1200), fmt_kes(2000)],
        f"She buys 52,000 / 130 = USD {fx13_usd}. Selling back at 128 gives {fmt_kes(fx13_back)}, a loss of {fmt_kes(loss13)}.",
        "Find how many USD she gets first, then multiply by the buying rate KES 128."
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
        f"{det4}", [f"{5*4 + 2*3}", f"{2*3 - 5*4}", f"{5+2+3+4}"],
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
    m11 = int(2.8 * 250)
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
    area9 = int(12 * (10 / 4) ** 2)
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
            "Chagua sentensi iliyoakifishwa kwa usahihi kabisa:",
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
    eff9 = int((4 / 5) * 100)
    qs.append(make_mcq(
        "MEDIUM", 1,
        "A block-and-tackle pulley system at a Mombasa workshop has a Velocity Ratio (VR) of 5 and a Mechanical Advantage (MA) of 4. Calculate its efficiency.",
        f"{eff9}%", ["125%", "20%", "90%"],
        f"Efficiency = (MA / VR) x 100% = (4 / 5) x 100% = {eff9}%.",
        "Divide MA by VR and multiply by 100%."
    ))
    # Inclined plane VR = length / height = 6 / 1.5 = 4
    vr10 = int(6 / 1.5)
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
    eff13 = int(((600 / 200) / 4) * 100)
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
    eff_f17 = int(800 / (0.8 * 4))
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
    p19 = int(200 * 10 * 15 * 0.70 / 1000)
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
    rp9 = int(1 / (Fraction(1, 6) + Fraction(1, 3)))
    qs.append(make_mcq(
        "MEDIUM", 0,
        "Two resistors of 6 ohms and 3 ohms are connected in PARALLEL. Calculate their combined resistance.",
        f"{rp9} ohms", ["9 ohms", "4.5 ohms", "1.5 ohms"],
        f"1/R = 1/6 + 1/3 = 3/6 = 1/2, so R = {rp9} ohms (always smaller than the smallest resistor).",
        "Use 1/R_total = 1/R1 + 1/R2, then invert your result."
    ))
    # Cost: 1.5 kW iron for 4 hours at KES 25 per kWh => 6 kWh * 25 = KES 150
    cost10 = int(1.5 * 4 * 25)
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
    cost13 = int((4 * 50 / 1000) * 5 * 30 * 20)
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
    e15 = int((2000 / 1000) * 3)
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
    r_tot17 = int(1 / (Fraction(1, 6) + Fraction(1, 6))) + 3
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
    rp19 = int(1 / (Fraction(1, 12) + Fraction(1, 4)))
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
