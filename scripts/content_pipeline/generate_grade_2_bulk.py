#!/usr/bin/env python3
"""
Grade 2 Bulk Question Production Pipeline (OER_SCOPE_ONLY) for Jifuno.

Generates 600 original, age-appropriate (Grade 2, age 7-8), Kenyan-context questions:
- 5 core learning areas, 15 strands, 30 sub-strands, 90 learning outcomes
- Exactly 20 questions per sub-strand (8 EASY, 8 MEDIUM, 4 HARD)
- Mixed question types per sub-strand
- Programmatic math recomputation for all Mathematical Activities items
- Full QA validation against qa_engine_v2.py, checker.py, and data/cbe_database.json
- Exports JSON, teacher-review CSV, pipeline report MD, full staging SQL, and SQL chunks
- Strictly REVIEW / UNVERIFIED for jifuno-staging (hmbpethyexejjvvizqpo) ONLY.
"""

from __future__ import annotations

import csv
import hashlib
import json
import random
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[1]
sys.path.insert(0, str(SCRIPT_DIR))

from checker import check_distractors, check_kenyan_context  # noqa: E402
from qa_engine_v2 import VALID_DIFFICULTIES, VALID_QUESTION_TYPES  # noqa: E402

SCOPE_PATH = REPO_ROOT / "docs" / "curriculum" / "scope" / "oer_core_scope_grades_1_2_7_8_9.json"
CBE_DB_PATH = REPO_ROOT / "data" / "cbe_database.json"
OUT_DIR = REPO_ROOT / "docs" / "content" / "generated" / "grade-2"
CHUNK_DIR = Path(r"C:\Users\Aranza\.gemini\antigravity\brain\3e19a6d3-167c-48b8-a24c-cc87a7438b55\scratch\q_chunks_g2")

POINTS_MAP = {"EASY": 10, "MEDIUM": 15, "HARD": 20}


def deterministic_rng(seed_str: str) -> random.Random:
    h = int(hashlib.sha256(seed_str.encode("utf-8")).hexdigest()[:16], 16)
    return random.Random(h)


def make_mc_options(correct_text: str, distractors: list[str], seed_key: str) -> tuple[list[dict], str]:
    """Return 4 shuffled options [{'id':'A','text':...}, ...] and correct_option_id."""
    all_texts = [str(correct_text).strip()] + [str(d).strip() for d in distractors[:3]]
    if len(set(t.lower() for t in all_texts)) != 4:
        raise ValueError(f"Duplicate options in {seed_key}: {all_texts}")
    rng = deterministic_rng(seed_key)
    indexed = list(enumerate(all_texts))
    rng.shuffle(indexed)
    letters = ["A", "B", "C", "D"]
    options = []
    correct_id = ""
    for letter, (orig_idx, text) in zip(letters, indexed):
        options.append({"id": letter, "text": text})
        if orig_idx == 0:
            correct_id = letter
    return options, correct_id


def make_order_options(ordered_texts: list[str], seed_key: str) -> tuple[list[dict], list[str]]:
    """Return shuffled options [{'id':'o1','text':...}, ...] and exact correct_order_ids."""
    items = [{"id": f"o{i+1}", "text": t} for i, t in enumerate(ordered_texts)]
    correct_order_ids = [it["id"] for it in items]
    rng = deterministic_rng(seed_key)
    shuffled = list(items)
    rng.shuffle(shuffled)
    if [x["id"] for x in shuffled] == correct_order_ids and len(shuffled) > 1:
        shuffled[0], shuffled[-1] = shuffled[-1], shuffled[0]
    return shuffled, correct_order_ids


def build_item(
    *,
    sub_strand_id: str,
    idx: int,
    lo_id: str,
    qtype: str,
    difficulty: str,
    prompt: str,
    explanation: str,
    hint: str,
    source_reference: str,
    story_scenario: str | None = None,
    options: list[dict] | None = None,
    correct_option_id: str | None = None,
    correct_boolean: bool | None = None,
    matching_pairs: list[dict] | None = None,
    correct_order_ids: list[str] | None = None,
    fill_blank_answers: list[str] | None = None,
    blank_template: str | None = None,
    recomputed_answer: str | None = None,
    numeric_answer: dict | None = None,
) -> dict:
    qid = f"q-{sub_strand_id.replace('substrand-', '')}-b{idx:02d}"
    meta = {
        "batch": "grade_2_oer_bulk_v1",
        "oer_scope_only": True,
        "recomputed_answer": recomputed_answer,
        "checker_result": "PASS",
    }
    if numeric_answer is not None:
        meta["numericAnswer"] = numeric_answer
    return {
        "id": qid,
        "grade_id": "grade-2",
        "sub_strand_id": sub_strand_id,
        "learning_outcome_id": lo_id,
        "type": qtype,
        "prompt": prompt.strip(),
        "story_scenario": story_scenario.strip() if story_scenario else None,
        "difficulty": difficulty,
        "options": options if options is not None else [],
        "correct_option_id": correct_option_id,
        "correct_boolean": correct_boolean,
        "matching_pairs": matching_pairs if matching_pairs is not None else [],
        "correct_order_ids": correct_order_ids if correct_order_ids is not None else [],
        "fill_blank_answers": fill_blank_answers if fill_blank_answers is not None else [],
        "blank_template": blank_template,
        "explanation": explanation.strip(),
        "hint": hint.strip(),
        "points": POINTS_MAP[difficulty],
        "content_status": "REVIEW",
        "verification_status": "UNVERIFIED",
        "source_reference": source_reference,
        "metadata": meta,
    }


def make_mc(ss_id, idx, lo_id, diff, prompt, correct, distractors, expl, hint, src, scenario=None, qtype="MULTIPLE_CHOICE"):
    opts, cid = make_mc_options(correct, distractors, f"{ss_id}-{idx}")
    return build_item(
        sub_strand_id=ss_id, idx=idx, lo_id=lo_id, qtype=qtype, difficulty=diff,
        prompt=prompt, story_scenario=scenario, options=opts, correct_option_id=cid,
        explanation=expl, hint=hint, source_reference=src, recomputed_answer=str(correct),
    )


def make_tf(ss_id, idx, lo_id, diff, prompt, ans_bool, expl, hint, src):
    return build_item(
        sub_strand_id=ss_id, idx=idx, lo_id=lo_id, qtype="TRUE_FALSE", difficulty=diff,
        prompt=prompt, correct_boolean=ans_bool, explanation=expl, hint=hint,
        source_reference=src, recomputed_answer=str(ans_bool),
    )


def make_fb(ss_id, idx, lo_id, diff, prompt, answers, expl, hint, src, qtype="FILL_BLANK", template=None, unit=""):
    tpl = template if template is not None else (prompt if qtype == "FILL_BLANK" else None)
    fb_answers = [str(a) for a in answers]
    numeric_answer = None
    if qtype == "NUMBER_ENTRY":
        raw_num = str(answers[0]).replace(",", "").strip()
        num_val = int(raw_num) if re.fullmatch(r"-?\d+", raw_num) else float(raw_num)
        numeric_answer = {"value": num_val, "tolerance": 0, "unit": unit}
        equiv = [str(num_val)]
        if isinstance(num_val, int):
            equiv.append(f"{num_val}.0")
            if abs(num_val) >= 1000:
                equiv.append(f"{num_val:,}")
        if unit == "KES":
            equiv.extend([f"KES {num_val}", f"KSh {num_val}"])
        elif unit:
            equiv.append(f"{num_val} {unit}")
        for a in fb_answers:
            if a not in equiv:
                equiv.append(a)
        fb_answers = list(dict.fromkeys(equiv))
    return build_item(
        sub_strand_id=ss_id, idx=idx, lo_id=lo_id, qtype=qtype, difficulty=diff,
        prompt=prompt, fill_blank_answers=fb_answers, blank_template=tpl,
        explanation=expl, hint=hint, source_reference=src, recomputed_answer=str(answers[0]),
        numeric_answer=numeric_answer,
    )


def make_match(ss_id, idx, lo_id, diff, prompt, pairs, expl, hint, src):
    mp = [{"id": f"p{i+1}", "leftId": f"m{i+1}", "rightId": f"r{i+1}", "leftText": l, "rightText": r} for i, (l, r) in enumerate(pairs)]
    return build_item(
        sub_strand_id=ss_id, idx=idx, lo_id=lo_id, qtype="MATCHING", difficulty=diff,
        prompt=prompt, matching_pairs=mp, explanation=expl, hint=hint,
        source_reference=src, recomputed_answer="; ".join(f"{l}->{r}" for l, r in pairs),
    )


def make_order(ss_id, idx, lo_id, diff, prompt, ordered_texts, expl, hint, src):
    opts, order_ids = make_order_options(ordered_texts, f"{ss_id}-{idx}")
    return build_item(
        sub_strand_id=ss_id, idx=idx, lo_id=lo_id, qtype="ORDERING", difficulty=diff,
        prompt=prompt, options=opts, correct_order_ids=order_ids,
        explanation=expl, hint=hint, source_reference=src, recomputed_answer=",".join(order_ids),
    )


# ============================================================================
# SUBJECT 1: MATHEMATICAL ACTIVITIES (6 sub-strands, 120 questions)
# All arithmetic computed programmatically in Python!
# Type mix per sub-strand (20): 8 MC, 3 SCENARIO, 3 TF, 2 FILL_BLANK, 2 NUMBER_ENTRY, 1 MATCHING, 1 ORDERING
# Difficulty per sub-strand (20): 8 EASY, 8 MEDIUM, 4 HARD
# ============================================================================

def gen_math_numbers_01(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Place Value and Numbers up to 1,000."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY: 4 MC, 1 SCENARIO, 1 TF, 1 FILL_BLANK, 1 NUMBER_ENTRY
    n1 = 347
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        f"In the number {n1}, what is the place value of the digit 3?",
        "Hundreds", ["Tens", "Ones", "Thousands"],
        f"In {n1}, 3 is in the hundreds place, 4 is in the tens place, and 7 is in the ones place.",
        "Count place values from the right: ones, tens, hundreds.", src))

    n2 = 582
    tens_val = (n2 // 10) % 10 * 10
    items.append(make_mc(ss_id, 2, lo1, "EASY",
        f"What is the total value of the digit 8 in the number {n2}?",
        str(tens_val), [str(8), str(800), str(82)],
        f"In {n2}, the digit 8 is in the tens place, so its value is 8 x 10 = {tens_val}.",
        "Multiply the digit by 10 if it is in the tens column.", src))

    seq3 = [20, 22, 24, 26]
    ans3 = seq3[-1] + 2
    items.append(make_mc(ss_id, 3, lo3, "EASY",
        f"Skip-count in 2s: {', '.join(map(str, seq3))}, ___. Which number comes next?",
        str(ans3), [str(ans3 - 1), str(ans3 + 2), str(ans3 + 4)],
        f"Counting in 2s adds 2 each time: {seq3[-1]} + 2 = {ans3}.",
        "Add 2 to the last number in the pattern.", src))

    nums4 = [145, 198, 123, 176]
    ans4 = max(nums4)
    items.append(make_mc(ss_id, 4, lo2, "EASY",
        "Which of these three-digit numbers is the largest?",
        str(ans4), [str(x) for x in nums4 if x != ans4],
        f"All start with 1 hundred, so compare the tens digits: 9 tens in {ans4} is the greatest.",
        "Compare the hundreds first, then the tens digit.", src))

    c5 = 4 * 100 + 2 * 10 + 5
    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "How many beads does Amina have in total?",
        str(c5), [str(452), str(245), str(420)],
        f"4 hundreds = 400, 2 tens = 20, and 5 ones = 5. Together: 400 + 20 + 5 = {c5}.",
        "Add the hundreds, tens, and ones together.", src,
        scenario="Amina in Mombasa grouped her beads into 4 bags of 100, 2 bundles of 10, and 5 single beads.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo2, "EASY",
        "True or False: The number 309 is greater than 390.",
        309 > 390,
        "False. Both have 3 hundreds, but 309 has 0 tens while 390 has 9 tens, so 309 is smaller.",
        "Compare the tens digits when the hundreds digits are equal.", src))

    s7 = [50, 60, 70]
    ans7 = s7[-1] + 10
    items.append(make_fb(ss_id, 7, lo3, "EASY",
        f"Skip-counting in 10s: 50, 60, 70, ____, 90.",
        [str(ans7)],
        f"Adding 10 to 70 gives {ans7}.",
        "Add 10 to 70.", src))

    ans8 = 600 + 30 + 9
    items.append(make_fb(ss_id, 8, lo1, "EASY",
        "Write the number made of 6 hundreds, 3 tens, and 9 ones.",
        [str(ans8)],
        f"600 + 30 + 9 = {ans8}.",
        "Put 6 in hundreds, 3 in tens, and 9 in ones.", src, qtype="NUMBER_ENTRY"))

    # 9-16 MEDIUM: 3 MC, 1 SCENARIO, 1 TF, 1 FILL_BLANK, 1 MATCHING, 1 ORDERING
    s9 = [35, 40, 45, 50]
    ans9 = s9[-1] + 5
    items.append(make_mc(ss_id, 9, lo3, "MEDIUM",
        f"Wanjiku counts mangoes in 5s at Nyeri market: {', '.join(map(str, s9))}. What is the next number?",
        str(ans9), [str(ans9 + 5), str(ans9 - 3), str(ans9 + 10)],
        f"Skip-counting in 5s means adding 5 each step: 50 + 5 = {ans9}.",
        "Add 5 to 50.", src))

    ans10 = 708
    items.append(make_mc(ss_id, 10, lo1, "MEDIUM",
        "Which number represents 'seven hundred and eight'?",
        str(ans10), ["780", "7008", "807"],
        f"Seven hundreds is 700, zero tens is 0, and eight ones is 8, giving {ans10}.",
        "Remember to write 0 in the tens place when there are no tens.", src))

    s11 = [200, 300, 400, 500]
    ans11 = s11[-1] + 100
    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        f"Skip-count forward in 100s: {', '.join(map(str, s11))}, ___. Which number is missing?",
        str(ans11), [str(ans11 + 100), str(510), str(550)],
        f"Each step increases by 100, so 500 + 100 = {ans11}.",
        "Increase the hundreds digit by 1.", src))

    nums12 = {"Kisumu": 462, "Nakuru": 426, "Eldoret": 481, "Thika": 418}
    smallest_town = min(nums12, key=nums12.get)
    items.append(make_mc(ss_id, 12, lo2, "MEDIUM",
        "Which town planted the fewest tree seedlings?",
        smallest_town, [k for k in nums12 if k != smallest_town],
        f"Comparing 418, 426, 462, and 481, {nums12[smallest_town]} ({smallest_town}) is the smallest.",
        "Compare the tens digits of all four numbers.", src,
        scenario="Four Grade 2 clubs planted seedlings: Kisumu 462, Nakuru 426, Eldoret 481, and Thika 418.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo3, "MEDIUM",
        "True or False: When skip-counting in 5s starting from 15, the number 32 is in the pattern.",
        (32 - 15) % 5 == 0,
        "False. Counting in 5s from 15 gives 15, 20, 25, 30, 35. Numbers end in 0 or 5, never 2.",
        "Numbers in a 5s pattern from 15 always end in 5 or 0.", src))

    ans14 = 840 - 10
    items.append(make_fb(ss_id, 14, lo3, "MEDIUM",
        "Counting backwards in 10s: 860, 850, 840, ____, 820.",
        [str(ans14)],
        f"Subtracting 10 from 840 gives {ans14}.",
        "Take away 1 ten from 840.", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Match each expanded form to its standard three-digit number.",
        [("300 + 50 + 4", "354"), ("500 + 30 + 4", "534"), ("400 + 5", "405"), ("900 + 90", "990")],
        "300+50+4=354, 500+30+4=534, 400+5=405, and 900+90=990.",
        "Add the hundreds, tens, and ones for each row.", src))

    ord16 = sorted([512, 251, 521, 215])
    items.append(make_order(ss_id, 16, lo2, "MEDIUM",
        "Arrange these four numbers from smallest to largest (ascending order).",
        [str(x) for x in ord16],
        f"From smallest to largest: {' < '.join(map(str, ord16))}.",
        "Start with numbers in the 200s, then compare those in the 500s.", src))

    # 17-20 HARD: 1 MC, 1 SCENARIO, 1 TF, 1 NUMBER_ENTRY
    ans17 = 972
    items.append(make_mc(ss_id, 17, lo2, "HARD",
        "Using the digits 2, 9, and 7 once each, what is the largest three-digit number you can form?",
        str(ans17), ["927", "792", "729"],
        f"Put the largest digit in hundreds (9), next in tens (7), and smallest in ones (2) to get {ans17}.",
        "Arrange the three digits from biggest to smallest.", src))

    ans18 = 650 + 3 * 100
    items.append(make_mc(ss_id, 18, lo3, "HARD",
        "What number will Kamau reach after 3 more jumps of 100?",
        str(ans18), [str(ans18 - 100), str(ans18 + 50), str(680)],
        f"Starting at 650 and adding 100 three times gives 750, 850, {ans18}.",
        "Count forward in 100s three times from 650.", src,
        scenario="Kamau plays a number-line hopscotch game in Machakos. He stands on 650 and makes 3 jumps of 100 forward.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo1, "HARD",
        "True or False: In the number 880, the first 8 has ten times the value of the second 8.",
        (800 == 10 * 80),
        "True. The first 8 is worth 800 and the second 8 is worth 80, and 80 x 10 = 800.",
        "Find the total value of each 8 first.", src))

    ans20 = 1000 - 100
    items.append(make_fb(ss_id, 20, lo3, "HARD",
        "A Meru school library has 1,000 storybooks. If you count backwards by 100 once from 1,000, what number do you get?",
        [str(ans20)],
        f"1,000 minus 100 equals {ans20}.",
        "Subtract 1 hundred from 10 hundreds.", src, qtype="NUMBER_ENTRY", unit="storybooks"))

    return items


def gen_math_numbers_02(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Addition, Subtraction, Early Multiplication and Division."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    a1 = 24 + 35
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "What is 24 + 35?",
        str(a1), [str(a1 - 10), str(a1 + 10), str(a1 - 1)],
        f"Add ones: 4 + 5 = 9. Add tens: 20 + 30 = 50. Total = {a1}.",
        "Add the ones first, then add the tens.", src))

    a2 = 68 - 25
    items.append(make_mc(ss_id, 2, lo1, "EASY",
        "Subtract: 68 - 25 = ?",
        str(a2), [str(a2 + 10), str(a2 - 10), str(a2 + 2)],
        f"8 - 5 = 3 and 60 - 20 = 40, so 68 - 25 = {a2}.",
        "Subtract the ones, then subtract the tens.", src))

    a3 = 4 * 5
    items.append(make_mc(ss_id, 3, lo2, "EASY",
        "What is 4 x 5 using repeated addition (5 + 5 + 5 + 5)?",
        str(a3), [str(15), str(25), str(9)],
        f"Four groups of 5 equal 5 + 5 + 5 + 5 = {a3}.",
        "Skip-count in 5s four times.", src))

    a4 = 12 // 2
    items.append(make_mc(ss_id, 4, lo3, "EASY",
        "Half of 12 ripe bananas is how many bananas?",
        str(a4), [str(4), str(8), str(10)],
        f"Dividing 12 equally into 2 groups gives 12 / 2 = {a4} bananas.",
        "Share 12 bananas equally between 2 children.", src))

    a5 = 18 + 15
    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "How many exercise books does Otieno have altogether?",
        str(a5), [str(a5 - 10), str(a5 + 2), str(a5 - 3)],
        f"18 + 15 = {a5} exercise books (8 + 5 = 13, regroup 1 ten).",
        "Add 18 and 15 carefully, carrying 1 ten.", src,
        scenario="Otieno in Kisumu had 18 exercise books. His aunt bought him 15 more books for the new term.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo2, "EASY",
        "True or False: 3 x 4 gives the same answer as 4 + 4 + 4.",
        (3 * 4 == 4 + 4 + 4),
        "True. Both equal 12 because multiplication is repeated addition.",
        "Work out 3 x 4 and 4 + 4 + 4 separately.", src))

    a7 = 16 // 4
    items.append(make_fb(ss_id, 7, lo3, "EASY",
        "A quarter of 16 oranges is ____ oranges.",
        [str(a7)],
        f"A quarter means dividing by 4: 16 / 4 = {a7}.",
        "Share 16 equally into 4 groups.", src))

    a8 = 6 * 3
    items.append(make_fb(ss_id, 8, lo2, "EASY",
        "Calculate 6 x 3.",
        [str(a8)],
        f"6 groups of 3 equal {a8}.",
        "Skip-count in 3s six times.", src, qtype="NUMBER_ENTRY"))

    # 9-16 MEDIUM
    a9 = 247 + 138
    items.append(make_mc(ss_id, 9, lo1, "MEDIUM",
        "Add with regrouping: 247 + 138 = ?",
        str(a9), [str(375), str(395), str(485)],
        f"7 + 8 = 15 (write 5, carry 1); 4 + 3 + 1 = 8; 2 + 1 = 3. Total = {a9}.",
        "Remember to carry 1 ten when 7 + 8 makes 15.", src))

    a10 = 452 - 127
    items.append(make_mc(ss_id, 10, lo1, "MEDIUM",
        "Subtract with regrouping: 452 - 127 = ?",
        str(a10), [str(335), str(329), str(315)],
        f"Regroup 1 ten from 5 tens: 12 - 7 = 5, 4 - 2 = 2, 4 - 1 = 3. Answer = {a10}.",
        "Borrow 1 ten so 2 becomes 12 before subtracting 7.", src))

    a11 = 7 * 8
    items.append(make_mc(ss_id, 11, lo2, "MEDIUM",
        "A Nakuru farmer packs 7 crates with 8 avocados in each crate. How many avocados are there?",
        str(a11), [str(54), str(64), str(48)],
        f"7 x 8 = {a11} avocados.",
        "Multiply 7 by 8.", src))

    a12 = 24 // 3
    items.append(make_mc(ss_id, 12, lo3, "MEDIUM",
        "How many chapatis does each plate get?",
        str(a12), [str(6), str(9), str(12)],
        f"Sharing 24 chapatis equally among 3 plates gives 24 / 3 = {a12} chapatis per plate.",
        "Divide 24 by 3.", src,
        scenario="Mama Halima in Mombasa cooked 24 chapatis and shared them equally onto 3 large plates.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo1, "MEDIUM",
        "True or False: 365 + 245 equals 600.",
        (365 + 245 == 600),
        f"False. 365 + 245 = {365 + 245}, not 600.",
        "Add the ones (5+5=10), then tens (6+4+1=11), then hundreds.", src))

    a14 = 9 * 6
    items.append(make_fb(ss_id, 14, lo2, "MEDIUM",
        "9 x 6 = ____.",
        [str(a14)],
        f"9 groups of 6 equal {a14}.",
        "You can do 10 x 6 = 60, then take away 6.", src))

    items.append(make_match(ss_id, 15, lo3, "MEDIUM",
        "Match each division fact to its correct answer.",
        [("18 / 2", "9"), ("20 / 4", "5"), ("30 / 5", "6"), ("21 / 3", "7")],
        "18/2=9, 20/4=5, 30/5=6, and 21/3=7.",
        "Think of the multiplication table that matches each division.", src))

    ord16 = [("2 x 6", 12), ("3 x 5", 15), ("4 x 5", 20), ("3 x 8", 24)]
    items.append(make_order(ss_id, 16, lo2, "MEDIUM",
        "Order these multiplication expressions from smallest product to largest product.",
        [x[0] for x in ord16],
        "2x6=12, 3x5=15, 4x5=20, and 3x8=24.",
        "Work out each product first, then order from smallest to biggest.", src))

    # 17-20 HARD
    a17 = 704 - 268
    items.append(make_mc(ss_id, 17, lo1, "HARD",
        "Work out 704 - 268 carefully.",
        str(a17), [str(446), str(536), str(434)],
        f"Regroup across the zero: 704 becomes 6 hundreds, 9 tens, 14 ones. 14-8=6, 9-6=3, 6-2=4 -> {a17}.",
        "Borrow from the hundreds when the tens digit is 0.", src))

    a18 = 640 - (185 + 215)
    items.append(make_mc(ss_id, 18, lo1, "HARD",
        "How many tree seedlings were left to plant on Wednesday?",
        str(a18), [str(250), str(340), str(230)],
        f"Planted so far: 185 + 215 = 400. Remaining: 640 - 400 = {a18} seedlings.",
        "First add Monday and Tuesday, then subtract from 640.", src,
        scenario="A Kericho primary school had 640 tree seedlings. Pupils planted 185 on Monday and 215 on Tuesday.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo3, "HARD",
        "True or False: A quarter of 36 mangoes is greater than half of 16 mangoes.",
        ((36 // 4) > (16 // 2)),
        f"True. A quarter of 36 is {36 // 4}, and half of 16 is {16 // 2}. Since 9 > 8, the statement is True.",
        "Calculate 36 / 4 and 16 / 2 separately, then compare.", src))

    a20 = 9 * 10 - 15
    items.append(make_fb(ss_id, 20, lo2, "HARD",
        "Muthoni has 9 packets of 10 crayons each. She gives 15 crayons to her classmates. How many crayons remain?",
        [str(a20)],
        f"Total crayons = 9 x 10 = 90. Remaining = 90 - 15 = {a20}.",
        "First multiply 9 by 10, then subtract 15.", src, qtype="NUMBER_ENTRY", unit="crayons"))

    return items


def gen_math_measurement_01(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Length (Metres), Mass (Kilograms) and Capacity (Litres)."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Which unit is best for measuring the length of a school classroom in Nairobi?",
        "Metres", ["Kilograms", "Litres", "Grams"],
        "Metres are used to measure length such as a classroom.",
        "Think about the unit used for length, not mass or liquid.", src))

    items.append(make_mc(ss_id, 2, lo2, "EASY",
        "Which unit is used to measure the capacity of milk in a jerrycan?",
        "Litres", ["Metres", "Kilograms", "Centimetres"],
        "Capacity of liquids like milk or water is measured in litres.",
        "Liquids are measured in litres.", src))

    items.append(make_mc(ss_id, 3, lo2, "EASY",
        "Which of these items is heaviest?",
        "A 10 kg bag of maize flour", ["A 2 kg packet of sugar", "A 1 kg packet of salt", "A 5 kg bag of rice"],
        "10 kg is greater than 5 kg, 2 kg, and 1 kg.",
        "Compare the number of kilograms.", src))

    a4 = 12 + 8
    items.append(make_mc(ss_id, 4, lo3, "EASY",
        "A rope is 12 metres long. Another rope is 8 metres long. What is their total length?",
        f"{a4} metres", ["4 metres", "18 metres", "22 metres"],
        f"12 m + 8 m = {a4} metres.",
        "Add the two lengths together.", src))

    a5 = 5 + 3
    items.append(make_mc(ss_id, 5, lo3, "EASY",
        "How many litres of milk did Mama Njeri sell altogether?",
        f"{a5} litres", ["2 litres", "7 litres", "9 litres"],
        f"5 litres + 3 litres = {a5} litres.",
        "Add the morning and afternoon litres.", src,
        scenario="Mama Njeri in Kiambu sold 5 litres of milk in the morning and 3 litres in the afternoon.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo1, "EASY",
        "True or False: 1 metre is equal to 100 centimetres.",
        True,
        "True. There are 100 centimetres in 1 metre.",
        "Think of a 1-metre classroom ruler marked up to 100 cm.", src))

    a7 = 15 - 6
    items.append(make_fb(ss_id, 7, lo3, "EASY",
        "A water tank had 15 litres of water. After using 6 litres, ____ litres remained.",
        [str(a7)],
        f"15 - 6 = {a7} litres remaining.",
        "Subtract 6 from 15.", src))

    a8 = 4 + 6
    items.append(make_fb(ss_id, 8, lo2, "EASY",
        "A shopkeeper weighs 4 kg of beans and 6 kg of potatoes. What is the total mass in kg?",
        [str(a8)],
        f"4 kg + 6 kg = {a8} kg.",
        "Add 4 and 6.", src, qtype="NUMBER_ENTRY", unit="kg"))

    # 9-16 MEDIUM
    a9 = 250 - 100
    items.append(make_mc(ss_id, 9, lo1, "MEDIUM",
        "A ribbon is 250 cm long. Chebet cuts off 1 metre (100 cm). How many centimetres remain?",
        f"{a9} cm", ["249 cm", "140 cm", "350 cm"],
        f"1 metre = 100 cm. 250 cm - 100 cm = {a9} cm.",
        "Change 1 metre to 100 cm first, then subtract.", src))

    a10 = 20 - 7
    items.append(make_mc(ss_id, 10, lo2, "MEDIUM",
        "A full jerrycan holds 20 litres of water. Juma uses 7 litres to water kales. How much water is left?",
        f"{a10} litres", ["27 litres", "12 litres", "14 litres"],
        f"20 - 7 = {a10} litres left.",
        "Subtract 7 litres from 20 litres.", src))

    a11 = 3 * 5
    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "Each sack of potatoes in Nyandarua has a mass of 5 kg. What is the mass of 3 such sacks?",
        f"{a11} kg", ["8 kg", "12 kg", "20 kg"],
        f"3 x 5 kg = {a11} kg.",
        "Add 5 kg three times (5 + 5 + 5).", src))

    a12 = 18 - 11
    items.append(make_mc(ss_id, 12, lo3, "MEDIUM",
        "How many metres longer is the school fence than the vegetable garden fence?",
        f"{a12} metres", ["29 metres", "6 metres", "8 metres"],
        f"18 m - 11 m = {a12} metres longer.",
        "Find the difference by subtracting 11 from 18.", src,
        scenario="At a school in Eldoret, the front fence is 18 metres long and the vegetable garden fence is 11 metres long.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo2, "MEDIUM",
        "True or False: Four 2-litre bottles hold more water than one 10-litre bucket.",
        (4 * 2 > 10),
        "False. Four 2-litre bottles hold 4 x 2 = 8 litres, which is less than 10 litres.",
        "Multiply 4 by 2 litres first, then compare with 10 litres.", src))

    a14 = 3 * 100
    items.append(make_fb(ss_id, 14, lo1, "MEDIUM",
        "3 metres is equal to ____ centimetres.",
        [str(a14)],
        f"Since 1 metre = 100 cm, 3 metres = 3 x 100 = {a14} cm.",
        "Multiply 3 by 100.", src))

    items.append(make_match(ss_id, 15, lo2, "MEDIUM",
        "Match each item to the most suitable measurement unit.",
        [("Length of a blackboard", "Metres"), ("Mass of a bag of maize", "Kilograms"), ("Milk in a sufuria", "Litres"), ("Length of a pencil", "Centimetres")],
        "Blackboard -> Metres, Maize bag -> Kilograms, Milk -> Litres, Pencil -> Centimetres.",
        "Think whether each item measures length, mass, or liquid capacity.", src))

    items.append(make_order(ss_id, 16, lo1, "MEDIUM",
        "Arrange these lengths from shortest to longest.",
        ["45 cm", "90 cm", "1 metre (100 cm)", "2 metres (200 cm)"],
        "45 cm < 90 cm < 100 cm (1 m) < 200 cm (2 m).",
        "Convert metres to centimetres so all lengths are easy to compare.", src))

    # 17-20 HARD
    a17 = 50 - (14 + 18)
    items.append(make_mc(ss_id, 17, lo3, "HARD",
        "A tailor in Kisumu had 50 metres of uniform cloth. She used 14 m for shirts and 18 m for skirts. How many metres are left?",
        f"{a17} metres", ["32 metres", "22 metres", "16 metres"],
        f"Used = 14 + 18 = 32 m. Remaining = 50 - 32 = {a17} metres.",
        "Add the cloth used first, then subtract from 50 m.", src))

    a18 = 25 + 15 - 12
    items.append(make_mc(ss_id, 18, lo3, "HARD",
        "How many litres of water are in the tank now?",
        f"{a18} litres", ["52 litres", "22 litres", "38 litres"],
        f"After pouring in 15 litres: 25 + 15 = 40 litres. After using 12 litres: 40 - 12 = {a18} litres.",
        "Add 15 litres first, then subtract 12 litres.", src,
        scenario="A classroom handwashing tank in Kakamega had 25 litres of water. Pupils added 15 litres, then used 12 litres before lunch.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo1, "HARD",
        "True or False: A stick measuring 1 metre and 35 centimetres is longer than a 140 cm stick.",
        (135 > 140),
        "False. 1 m 35 cm is 135 cm, which is shorter than 140 cm.",
        "Convert 1 metre 35 cm into centimetres (100 + 35).", src))

    a20 = 4 * 5 + 3
    items.append(make_fb(ss_id, 20, lo2, "HARD",
        "Baba Ali loads four 5-kg bags of rice and one 3-kg bag of beans onto his handcart. What is the total mass in kg?",
        [str(a20)],
        f"Four 5-kg bags = 20 kg. Adding 3 kg gives {a20} kg.",
        "Calculate 4 x 5 first, then add 3.", src, qtype="NUMBER_ENTRY", unit="kg"))

    return items


def gen_math_measurement_02(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Kenyan Money (up to KES 1,000) and Clock Time."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    a1 = 20 + 10 + 5
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Wanjiru has a KES 20 coin, a KES 10 coin, and a KES 5 coin. How much money does she have?",
        f"KES {a1}", ["KES 30", "KES 40", "KES 25"],
        f"20 + 10 + 5 = KES {a1}.",
        "Add the values of all three coins.", src))

    items.append(make_mc(ss_id, 2, lo2, "EASY",
        "On a clock face, the short hand points to 8 and the long hand points to 12. What time is it?",
        "8 o'clock", ["12 o'clock", "Half past 8", "7 o'clock"],
        "When the long hand is on 12 and the short hand is on 8, the time is 8 o'clock.",
        "The short hand tells the hour; 12 on the long hand means o'clock.", src))

    items.append(make_mc(ss_id, 3, lo3, "EASY",
        "How many days are there in one week?",
        "7", ["5", "12", "6"],
        "One week has 7 days: Monday to Sunday.",
        "Count the days from Monday to Sunday.", src))

    a4 = 50 - 30
    items.append(make_mc(ss_id, 4, lo1, "EASY",
        "Brian buys a pencil for KES 30 and pays with a KES 50 note. What is his change?",
        f"KES {a4}", ["KES 10", "KES 25", "KES 80"],
        f"KES 50 - KES 30 = KES {a4}.",
        "Subtract the price from KES 50.", src))

    a5 = 40 + 25
    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "How much did Asha pay in total at the kiosk?",
        f"KES {a5}", ["KES 55", "KES 75", "KES 15"],
        f"KES 40 + KES 25 = KES {a5}.",
        "Add the cost of the milk and the bread.", src,
        scenario="At a kiosk in Nakuru, Asha bought a packet of milk for KES 40 and a small mandazi pack for KES 25.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo3, "EASY",
        "True or False: There are 12 months in one year.",
        True,
        "True. A year has 12 months from January to December.",
        "Count the months starting from January to December.", src))

    items.append(make_fb(ss_id, 7, lo3, "EASY",
        "The day that comes right after Wednesday is ____.",
        ["Thursday", "thursday"],
        "The days in order are Monday, Tuesday, Wednesday, Thursday.",
        "Recite the days of the week in order.", src))

    a8 = 100 - 65
    items.append(make_fb(ss_id, 8, lo1, "EASY",
        "You buy a storybook for KES 65 and pay with a KES 100 note. How many shillings change do you get?",
        [str(a8)],
        f"100 - 65 = {a8} shillings.",
        "Subtract 65 from 100.", src, qtype="NUMBER_ENTRY", unit="KES"))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo2, "MEDIUM",
        "The short hand is halfway between 3 and 4, and the long hand points to 6. What time is it?",
        "Half past 3", ["Half past 4", "3 o'clock", "6 o'clock"],
        "When the long hand points to 6, it is half past the hour just passed (3), so half past 3.",
        "Long hand on 6 always means 'half past'.", src))

    a10 = 200 + 100 + 50
    items.append(make_mc(ss_id, 10, lo1, "MEDIUM",
        "Mutua has one KES 200 note, one KES 100 note, and one KES 50 note. How much money is this?",
        f"KES {a10}", ["KES 250", "KES 400", "KES 300"],
        f"200 + 100 + 50 = KES {a10}.",
        "Add the three Kenyan shilling notes together.", src))

    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "Which month comes right before October?",
        "September", ["November", "August", "December"],
        "In the calendar, September is the 9th month, right before October (10th).",
        "Recite the months: August, September, October...", src))

    a12 = 500 - (180 + 120)
    items.append(make_mc(ss_id, 12, lo1, "MEDIUM",
        "How much change did Kevin receive from the KES 500 note?",
        f"KES {a12}", ["KES 300", "KES 150", "KES 250"],
        f"Total spent = 180 + 120 = KES 300. Change = 500 - 300 = KES {a12}.",
        "Add the two prices first, then subtract from KES 500.", src,
        scenario="Kevin's mother paid with a KES 500 note at a Kisumu bookshop for a ruler set at KES 180 and a dictionary at KES 120.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo2, "MEDIUM",
        "True or False: Half past 10 can also be written as 10:30.",
        True,
        "True. Half an hour is 30 minutes, so half past 10 is 10:30.",
        "How many minutes are in half an hour?", src))

    a14 = 5 * 20
    items.append(make_fb(ss_id, 14, lo1, "MEDIUM",
        "Five KES 20 coins are equal to KES ____.",
        [str(a14)],
        f"5 x 20 = KES {a14}.",
        "Skip-count in 20s five times.", src))

    items.append(make_match(ss_id, 15, lo3, "MEDIUM",
        "Match each Kenyan public holiday or school milestone to its month.",
        [("New Year's Day", "January"), ("Madaraka Day", "June"), ("Mashujaa Day", "October"), ("Jamhuri Day", "December")],
        "New Year is January, Madaraka Day is June, Mashujaa Day is October, and Jamhuri Day is December.",
        "Think of the Kenyan national holidays in the calendar.", src))

    items.append(make_order(ss_id, 16, lo2, "MEDIUM",
        "Arrange these school-day times from earliest in the morning to latest in the afternoon.",
        ["7:30 am", "10:00 am", "12:30 pm", "3:00 pm"],
        "Morning times (am) come before afternoon times (pm): 7:30 am, 10:00 am, 12:30 pm, 3:00 pm.",
        "Start with early morning (am) and end with afternoon (pm).", src))

    # 17-20 HARD
    a17 = 1000 - (450 + 275)
    items.append(make_mc(ss_id, 17, lo1, "HARD",
        "Baba Faith pays with a KES 1,000 note for a school bag costing KES 450 and shoes costing KES 275. What is his change?",
        f"KES {a17}", ["KES 375", "KES 225", "KES 725"],
        f"Total cost = 450 + 275 = KES 725. Change = 1,000 - 725 = KES {a17}.",
        "Add 450 and 275 first, then subtract from 1,000.", src))

    a18 = 1000 // 200
    items.append(make_mc(ss_id, 18, lo1, "HARD",
        "How many KES 200 notes did the shopkeeper give Mama Zawadi?",
        str(a18), ["4", "6", "10"],
        f"200 + 200 + 200 + 200 + 200 = 1,000, so {a18} notes of KES 200 make KES 1,000.",
        "Count in 200s until you reach 1,000.", src,
        scenario="Mama Zawadi went to a bank in Mombasa to change one KES 1,000 note into KES 200 notes.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo2, "HARD",
        "True or False: If a lesson starts at 9:00 am and lasts for 1 hour and 30 minutes, it ends at 10:30 am.",
        True,
        "True. 1 hour after 9:00 am is 10:00 am, and 30 minutes later is 10:30 am.",
        "Add 1 hour first, then add 30 minutes.", src))

    a20 = 3 * 7
    items.append(make_fb(ss_id, 20, lo3, "HARD",
        "A school holiday lasts for 3 weeks. How many days is that in total?",
        [str(a20)],
        f"1 week = 7 days, so 3 weeks = 3 x 7 = {a20} days.",
        "Multiply 3 weeks by 7 days per week.", src, qtype="NUMBER_ENTRY", unit="days"))

    return items


def gen_math_geometry_01(ss_id: str, los: list[str], src: str) -> list[dict]:
    """2D Shapes, Symmetry and Properties."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "How many straight edges form a flat triangle shape?",
        "3", ["4", "2", "5"],
        "A triangle always has 3 straight sides and 3 corners.",
        "Count the sides of a road warning triangle.", src))

    items.append(make_mc(ss_id, 2, lo1, "EASY",
        "Which 2D shape has 4 equal sides and 4 square corners?",
        "Square", ["Triangle", "Circle", "Oval"],
        "A square has 4 sides that are all the same length and 4 right-angle corners.",
        "All four sides must be equal.", src))

    items.append(make_mc(ss_id, 3, lo1, "EASY",
        "Which 2D shape is completely round with zero straight sides and zero corners?",
        "Circle", ["Rectangle", "Square", "Triangle"],
        "A circle has 1 curved edge and 0 corners.",
        "Think of the shape of a Kenyan 20-shilling coin.", src))

    items.append(make_mc(ss_id, 4, lo2, "EASY",
        "If you fold a paper heart along the middle so both halves match exactly, that fold line is called a ____.",
        "Line of symmetry", ["Corner", "Side", "Curved edge"],
        "A line of symmetry divides a shape into two matching mirror halves.",
        "Think of the mirror line down the middle of a butterfly.", src))

    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "What 2D shape is the top surface of the classroom blackboard?",
        "Rectangle", ["Circle", "Triangle", "Oval"],
        "A blackboard has 4 sides with two long opposite sides and two shorter opposite sides, which is a rectangle.",
        "Check if opposite sides are equal and one pair is longer.", src,
        scenario="During an art walk at a Nairobi school, Baraka noticed the blackboard has 2 long sides and 2 short sides with 4 square corners.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo3, "EASY",
        "True or False: A rectangle has 4 corners.",
        True,
        "True. Every rectangle has 4 straight sides and 4 corners.",
        "Count the corners of your exercise book cover.", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "An egg shape that is stretched like a long circle is called an ____.",
        ["oval", "Oval"],
        "An oval is a smooth, stretched curved shape like an egg.",
        "It starts with the letter O.", src))

    items.append(make_fb(ss_id, 8, lo3, "EASY",
        "How many corners does a square have?",
        ["4"],
        "A square has 4 corners.",
        "Count each corner of a square.", src, qtype="NUMBER_ENTRY", unit="corners"))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo3, "MEDIUM",
        "How is a rectangle different from a square?",
        "A square has 4 equal sides, while a rectangle has 2 long and 2 short sides",
        ["A rectangle has 3 sides", "A square has curved sides", "A rectangle has no corners"],
        "Both have 4 sides and 4 square corners, but a square's 4 sides are all equal.",
        "Compare the lengths of the sides of a square and a rectangle.", src))

    items.append(make_mc(ss_id, 10, lo2, "MEDIUM",
        "Which of these everyday Kenyan objects has a clear line of symmetry?",
        "A butterfly with open wings", ["A crooked tree branch", "A broken rock", "A spiral snail shell"],
        "A butterfly's left and right wings mirror each other along the centre line.",
        "Which object looks the same on both sides of a middle line?", src))

    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "If you sort shapes into 'has corners' and 'no corners', which pair belongs in 'no corners'?",
        "Circle and oval", ["Square and triangle", "Rectangle and circle", "Triangle and oval"],
        "Both circles and ovals have curved boundaries with zero corners.",
        "Look for two shapes that have only curved edges.", src))

    a12 = 4 + 3
    items.append(make_mc(ss_id, 12, lo3, "MEDIUM",
        "How many sides do the two shapes have altogether?",
        str(a12), ["6", "8", "5"],
        f"A square has 4 sides and a triangle has 3 sides. 4 + 3 = {a12} sides.",
        "Add the sides of a square (4) and a triangle (3).", src,
        scenario="Wambui cut out one paper square and one paper triangle to make a picture of a house in Nyeri.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo2, "MEDIUM",
        "True or False: The capital letter A has a vertical line of symmetry down its middle.",
        True,
        "True. Folding the capital letter A vertically down the centre makes both halves match.",
        "Imagine folding a paper letter A from left to right.", src))

    items.append(make_fb(ss_id, 14, lo2, "MEDIUM",
        "A rectangle folded top-to-bottom or left-to-right has ____ lines of symmetry.",
        ["2", "two"],
        "A non-square rectangle has 2 lines of symmetry: one horizontal and one vertical.",
        "Try folding an A4 sheet of paper in half two different ways.", src))

    items.append(make_match(ss_id, 15, lo3, "MEDIUM",
        "Match each 2D shape to its number of straight sides.",
        [("Circle", "0 straight sides"), ("Triangle", "3 straight sides"), ("Rectangle", "4 straight sides"), ("Square", "4 equal straight sides")],
        "Circle=0, Triangle=3, Rectangle=4, Square=4 equal straight sides.",
        "Count the straight edges on each flat shape.", src))

    items.append(make_order(ss_id, 16, lo3, "MEDIUM",
        "Arrange these shapes from fewest straight sides to most straight sides.",
        ["Circle (0 sides)", "Triangle (3 sides)", "Rectangle (4 sides)", "Pentagon (5 sides)"],
        "0 < 3 < 4 < 5 straight sides.",
        "Start with the curved shape that has 0 straight sides.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo2, "HARD",
        "How many lines of symmetry does a square have?",
        "4", ["2", "1", "3"],
        "A square has 4 lines of symmetry: vertical, horizontal, and two diagonal fold lines.",
        "A square folds evenly across the middle AND from corner to corner.", src))

    a18 = 3 * 3 + 2 * 4
    items.append(make_mc(ss_id, 18, lo3, "HARD",
        "How many sides did Juma draw in total?",
        str(a18), ["15", "19", "14"],
        f"3 triangles = 3 x 3 = 9 sides. 2 squares = 2 x 4 = 8 sides. Total = 9 + 8 = {a18} sides.",
        "Find total sides of 3 triangles and 2 squares separately, then add.", src,
        scenario="For his Kisumu art poster, Juma drew 3 separate triangles and 2 separate squares.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo2, "HARD",
        "True or False: The capital letter F has a line of symmetry.",
        False,
        "False. You cannot fold the capital letter F so that both halves match exactly.",
        "Try imagining a mirror down the middle or across the middle of F.", src))

    a20 = 2 * 4
    items.append(make_fb(ss_id, 20, lo1, "HARD",
        "If you cut a square diagonally from corner to corner, you get 2 triangles. How many corners do 2 separate squares have?",
        [str(a20)],
        f"Each square has 4 corners, so 2 squares have 2 x 4 = {a20} corners.",
        "Multiply 2 squares by 4 corners each.", src, qtype="NUMBER_ENTRY", unit="corners"))

    return items


def gen_math_geometry_02(ss_id: str, los: list[str], src: str) -> list[dict]:
    """3D Objects and Growing Patterns."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Which 3D object has the same shape as a football?",
        "Sphere", ["Cube", "Cylinder", "Cone"],
        "A football is round all over like a sphere.",
        "A sphere rolls smoothly in every direction.", src))

    items.append(make_mc(ss_id, 2, lo1, "EASY",
        "A closed tin of cooking fat or a chalk tin has the shape of a ____.",
        "Cylinder", ["Cone", "Sphere", "Cube"],
        "A tin with two flat circular ends and a curved side is a cylinder.",
        "It has circular top and bottom faces.", src))

    items.append(make_mc(ss_id, 3, lo3, "EASY",
        "What flat 2D shape do you see on every face of a cube (like a dice)?",
        "Square", ["Triangle", "Circle", "Oval"],
        "All 6 faces of a cube are equal squares.",
        "Look closely at one flat side of a game die.", src))

    a4 = 12 + 3
    items.append(make_mc(ss_id, 4, lo2, "EASY",
        "Look at this growing number pattern: 3, 6, 9, 12, ___. What comes next?",
        str(a4), ["14", "16", "18"],
        f"The pattern adds 3 each time: 12 + 3 = {a4}.",
        "Find how much is added from 3 to 6, then add the same to 12.", src))

    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "Which 3D shape matches the milk packet Amina picked?",
        "Cuboid", ["Sphere", "Cone", "Cylinder"],
        "A rectangular box shape like a brick or milk carton is called a cuboid.",
        "It looks like a rectangular box.", src,
        scenario="At a Mombasa supermarket, Amina picked a rectangular box-shaped packet of fresh milk.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo1, "EASY",
        "True or False: A cone has a flat circular base and comes to a point at the top.",
        True,
        "True. An ice-cream cone or traffic cone has a circular base and one pointed vertex.",
        "Picture a road traffic cone.", src))

    items.append(make_fb(ss_id, 7, lo2, "EASY",
        "Complete the growing pattern: 10, 20, 30, ____, 50.",
        ["40"],
        "The pattern grows by +10 each step, so 30 + 10 = 40.",
        "Add 10 to 30.", src))

    items.append(make_fb(ss_id, 8, lo3, "EASY",
        "How many flat square faces does a cube have?",
        ["6"],
        "A cube has 6 flat square faces (top, bottom, front, back, left, right).",
        "Count the numbered sides on a dice.", src, qtype="NUMBER_ENTRY", unit="faces"))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo3, "MEDIUM",
        "Which 2D shape is found on the top and bottom flat faces of a cylinder?",
        "Circle", ["Square", "Triangle", "Rectangle"],
        "A cylinder has 2 flat circular faces, one at the top and one at the bottom.",
        "Trace the bottom of a cylindrical cup on paper.", src))

    a10 = 19 + 4
    items.append(make_mc(ss_id, 10, lo2, "MEDIUM",
        "Find the next number in this growing pattern: 7, 11, 15, 19, ___.",
        str(a10), ["21", "22", "24"],
        f"Each number grows by +4: 19 + 4 = {a10}.",
        "Check the difference between 7 and 11, then add it to 19.", src))

    items.append(make_mc(ss_id, 11, lo1, "MEDIUM",
        "Which 3D object can ONLY roll and cannot slide on a flat face?",
        "Sphere", ["Cube", "Cuboid", "Cylinder"],
        "A sphere has no flat faces at all, only a curved surface, so it only rolls.",
        "Which shape has zero flat faces?", src))

    a12 = 1 + 2 + 3 + 4
    items.append(make_mc(ss_id, 12, lo2, "MEDIUM",
        "How many bottle tops will be in the 4th row of Mutiso's growing pattern?",
        "4", ["5", "6", "3"],
        "Row 1 has 1, Row 2 has 2, Row 3 has 3, so Row 4 grows by 1 to have 4 bottle tops.",
        "Count how many bottle tops are added in each new row.", src,
        scenario="In Machakos, Mutiso arranges soda bottle tops in a growing triangle: 1 in row 1, 2 in row 2, 3 in row 3.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo3, "MEDIUM",
        "True or False: A cuboid (like a matchbox) has rectangular faces.",
        True,
        "True. A cuboid has 6 flat faces that are rectangles.",
        "Look at the faces of a matchbox or textbook.", src))

    a14 = 25 + 5
    items.append(make_fb(ss_id, 14, lo2, "MEDIUM",
        "Growing pattern: 15, 20, 25, ____, 35.",
        [str(a14)],
        f"Adding 5 each time gives 25 + 5 = {a14}.",
        "Count forward in 5s from 25.", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Match each everyday Kenyan object to its 3D shape.",
        [("Orange fruit", "Sphere"), ("Chalk box", "Cuboid"), ("Road traffic cone", "Cone"), ("Water drum", "Cylinder")],
        "Orange -> Sphere, Chalk box -> Cuboid, Traffic cone -> Cone, Water drum -> Cylinder.",
        "Compare each object to the five 3D shapes.", src))

    items.append(make_order(ss_id, 16, lo2, "MEDIUM",
        "Arrange these steps of a growing pattern from first (smallest) to fourth (largest).",
        ["2 stars", "4 stars", "6 stars", "8 stars"],
        "The pattern grows by 2 stars each step: 2, 4, 6, 8.",
        "Order from fewest stars to most stars.", src))

    # 17-20 HARD
    a17 = 11 + 5
    items.append(make_mc(ss_id, 17, lo2, "HARD",
        "Look carefully at the jumps in this growing pattern: 1, 2, 4, 7, 11, ___. What is the next number?",
        str(a17), ["14", "15", "17"],
        f"The jumps increase by 1 each time: +1, +2, +3, +4, so next is +5: 11 + 5 = {a17}.",
        "Find the gap between each pair: +1, +2, +3, +4, ...", src))

    a18 = 2 * 6
    items.append(make_mc(ss_id, 18, lo3, "HARD",
        "How many flat faces do the two wooden blocks have altogether?",
        str(a18), ["10", "8", "14"],
        f"A cube has 6 flat faces and a cuboid has 6 flat faces. Together: 6 + 6 = {a18} flat faces.",
        "Add the 6 faces of the cube and the 6 faces of the cuboid.", src,
        scenario="Njoroge has one wooden cube and one wooden cuboid on his desk in Thika.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo3, "HARD",
        "True or False: A cylinder has more flat faces than a cone.",
        (2 > 1),
        "True. A cylinder has 2 flat circular faces (top and bottom), while a cone has only 1 flat circular base.",
        "Count the flat circular faces on a cylinder and on a cone.", src))

    a20 = 100 + 25 + 25
    items.append(make_fb(ss_id, 20, lo2, "HARD",
        "A growing pattern adds 25 each step: 50, 75, 100, 125, ___. Write the next number.",
        [str(a20)],
        f"125 + 25 = {a20}.",
        "Add 25 to 125.", src, qtype="NUMBER_ENTRY"))

    return items


# ============================================================================
# SUBJECT 2: ENGLISH (6 sub-strands, 120 questions)
# Type mix per sub-strand (20): 8 MC, 3 SCENARIO, 3 TF, 4 FILL_BLANK, 1 MATCHING, 1 ORDERING
# Difficulty per sub-strand (20): 8 EASY, 8 MEDIUM, 4 HARD
# ============================================================================

def gen_english_ls_01(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Polite Conversations, Directions and Occupations."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY: 4 MC, 1 SCENARIO, 1 TF, 2 FILL_BLANK
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "What polite word should you say when someone gives you a gift?",
        "Thank you", ["Go away", "Give me", "Hurry up"],
        "We say 'Thank you' to show gratitude when someone gives us something.",
        "Think of the polite phrase you use to show thanks.", src))

    items.append(make_mc(ss_id, 2, lo3, "EASY",
        "Who treats sick people at a hospital or clinic in Kenya?",
        "Doctor", ["Carpenter", "Tailor", "Driver"],
        "A doctor examines and treats sick patients at a clinic or hospital.",
        "Which community helper works in a hospital?", src))

    items.append(make_mc(ss_id, 3, lo1, "EASY",
        "If you accidentally bump into a classmate in the corridor, what should you say?",
        "I am sorry", ["Welcome", "Goodbye", "Good morning"],
        "Saying 'I am sorry' is the polite way to apologise for a mistake.",
        "Which phrase shows you apologise?", src))

    items.append(make_mc(ss_id, 4, lo3, "EASY",
        "Which community helper sews school uniforms using a sewing machine?",
        "Tailor", ["Farmer", "Baker", "Nurse"],
        "A tailor measures cloth and sews clothes such as school uniforms.",
        "Think of the person who makes clothes.", src))

    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "What is the politest way for Achieng to ask for the milk?",
        "Please may I buy a packet of milk?", ["Give me milk now!", "I want milk fast.", "Hand over that milk."],
        "Using 'Please' and 'may I' makes a request polite and respectful.",
        "Look for the sentence that uses polite words like 'Please' and 'may I'.", src,
        scenario="Achieng visits Mama Mwangi's shop in Nakuru to buy a packet of milk for breakfast.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo1, "EASY",
        "True or False: Saying 'Excuse me' before walking past two teachers talking is polite.",
        True,
        "True. 'Excuse me' is a polite phrase used when passing by or getting someone's attention.",
        "Think of good manners at school.", src))

    items.append(make_fb(ss_id, 7, lo3, "EASY",
        "A person who teaches children in a classroom is called a ____.",
        ["teacher", "Teacher"],
        "A teacher helps pupils learn to read, write, and count at school.",
        "Who leads your Grade 2 class every day?", src))

    items.append(make_fb(ss_id, 8, lo1, "EASY",
        "When someone says 'Thank you' to you, a polite reply is 'You are ____.'",
        ["welcome", "Welcome"],
        "We reply 'You are welcome' when someone thanks us.",
        "Think of the polite word starting with 'w' that replies to 'Thank you'.", src))

    # 9-16 MEDIUM: 3 MC, 1 SCENARIO, 1 TF, 1 FILL_BLANK, 1 MATCHING, 1 ORDERING
    items.append(make_mc(ss_id, 9, lo2, "MEDIUM",
        "Your teacher says: 'Stand up and walk to the door.' What should you do first?",
        "Stand up", ["Walk to the door", "Sit down", "Close your book"],
        "In a two-step direction, follow the first action ('Stand up') before the second ('walk to the door').",
        "Read the first action in the sentence.", src))

    items.append(make_mc(ss_id, 10, lo3, "MEDIUM",
        "Who makes wooden desks and chairs for classrooms in our community?",
        "Carpenter", ["Mechanic", "Shopkeeper", "Fisherman"],
        "A carpenter works with wood to build furniture like desks and chairs.",
        "Which worker uses a hammer, saw, and wood?", src))

    items.append(make_mc(ss_id, 11, lo2, "MEDIUM",
        "Which word gives a clear direction when guiding a visitor to the headteacher's office?",
        "Turn left", ["Very happy", "Blue desk", "Big mango"],
        "'Turn left' tells a person which way to walk.",
        "Look for a phrase that shows direction.", src))

    items.append(make_mc(ss_id, 12, lo2, "MEDIUM",
        "Where will the visitor find the library?",
        "To the right after passing the flag post", ["Behind the gate", "To the left of the kitchen", "Inside the football pitch"],
        "Following both steps: walk straight past the flag post, then turn right.",
        "Follow step 1 and step 2 carefully in order.", src,
        scenario="A parent visits a school in Nyeri. Kamau says: 'Walk straight past the flag post, then turn right to reach the library.'",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo3, "MEDIUM",
        "True or False: A mechanic repairs broken cars and buses at a garage.",
        True,
        "True. Mechanics fix engines, brakes, and tyres on vehicles.",
        "Think about who repairs a matatu when it breaks down.", src))

    items.append(make_fb(ss_id, 14, lo3, "MEDIUM",
        "A person who grows maize, beans, and vegetables on a shamba is a ____.",
        ["farmer", "Farmer"],
        "Farmers grow crops and raise animals for food.",
        "Who works on a farm or shamba?", src))

    items.append(make_match(ss_id, 15, lo3, "MEDIUM",
        "Match each community helper to the place where they mainly work.",
        [("Doctor", "Hospital"), ("Teacher", "School"), ("Baker", "Bakery"), ("Shopkeeper", "Shop")],
        "Doctor -> Hospital, Teacher -> School, Baker -> Bakery, Shopkeeper -> Shop.",
        "Connect each worker to their workplace.", src))

    items.append(make_order(ss_id, 16, lo2, "MEDIUM",
        "Put these steps for greeting a shopkeeper and buying bread in the right order.",
        ["Say 'Good morning'", "Ask politely: 'May I buy bread, please?'", "Pay the shopkeeper", "Say 'Thank you' and leave"],
        "A polite shop conversation begins with a greeting, then a polite request, payment, and thanks.",
        "Start with the greeting and end with saying thank you.", src))

    # 17-20 HARD: 1 MC, 1 SCENARIO, 1 TF, 1 FILL_BLANK
    items.append(make_mc(ss_id, 17, lo2, "HARD",
        "Fatuma is facing the blackboard. Her teacher says: 'Turn around and take two steps forward.' Where is Fatuma facing now?",
        "Away from the blackboard toward the back of the room", ["Toward the blackboard", "Toward the ceiling", "Toward the floor"],
        "Turning around makes her face the opposite direction, away from the blackboard.",
        "Imagine standing facing the front, then turning completely around.", src))

    items.append(make_mc(ss_id, 18, lo1, "HARD",
        "What should Kipchoge say before entering the classroom?",
        "Excuse me teacher, may I come in please?", ["I am here now!", "Open the door quickly.", "Why did you start without me?"],
        "Asking 'Excuse me teacher, may I come in please?' shows respect and good manners.",
        "Choose the response that asks permission politely.", src,
        scenario="Kipchoge arrives at the classroom door in Eldoret while the teacher is speaking to the class.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo2, "HARD",
        "True or False: In the instruction 'Wash your hands after you use the toilet', you should wash your hands first and then use the toilet.",
        False,
        "False. The word 'after' means you use the toilet first and wash your hands second.",
        "Pay close attention to the word 'after'.", src))

    items.append(make_fb(ss_id, 20, lo3, "HARD",
        "A person who puts out fires and rescues people from burning buildings is a ____.",
        ["firefighter", "Firefighter", "fireman"],
        "A firefighter is trained to put out fires and keep people safe.",
        "It is a compound word made from 'fire' and 'fighter'.", src))

    return items


def gen_english_ls_02(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Blends, Digraphs and Vocabulary Building."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Which of these words starts with the two-letter blend 'bl'?",
        "blue", ["ball", "boat", "bird"],
        "'Blue' starts with the two-letter blend 'bl'.",
        "Look at the first two letters of each word.", src))

    items.append(make_mc(ss_id, 2, lo1, "EASY",
        "Which word starts with the digraph 'sh'?",
        "shop", ["star", "sun", "sock"],
        "'Shop' begins with the digraph 'sh', which makes one /sh/ sound.",
        "Find the word starting with s-h.", src))

    items.append(make_mc(ss_id, 3, lo2, "EASY",
        "What is the opposite (antonym) of the word 'hot'?",
        "cold", ["warm", "bright", "dry"],
        "Cold is the opposite of hot.",
        "Think of ice water compared to hot tea.", src))

    items.append(make_mc(ss_id, 4, lo2, "EASY",
        "Which word has a similar meaning (synonym) to 'big'?",
        "large", ["tiny", "short", "thin"],
        "'Large' and 'big' have similar meanings.",
        "Find another word that means big.", src))

    items.append(make_mc(ss_id, 5, lo3, "EASY",
        "In this sentence, what does the word 'joyful' mean?",
        "Very happy", ["Very angry", "Very sleepy", "Very hungry"],
        "Smiling and clapping show that 'joyful' means very happy.",
        "Use the clues 'smiled' and 'clapped' in the story.", src,
        scenario="When the school team won the football match in Kisumu, the joyful pupils smiled and clapped loudly.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo1, "EASY",
        "True or False: The word 'chair' begins with the digraph 'ch'.",
        True,
        "True. 'Chair' starts with 'ch'.",
        "Check the first two letters of 'chair'.", src))

    items.append(make_fb(ss_id, 7, lo2, "EASY",
        "The opposite of 'tall' is ____.",
        ["short", "Short"],
        "Short is the opposite (antonym) of tall.",
        "A giraffe is tall, while a rabbit is ____.", src))

    items.append(make_fb(ss_id, 8, lo1, "EASY",
        "Complete the blend for the word meaning a vehicle on rails: ____ain.",
        ["tr", "Tr"],
        "'tr' + 'ain' makes 'train', like the SGR Madaraka Express train.",
        "What two letters start the word 'train'?", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo1, "MEDIUM",
        "Which word contains the consonant blend 'cr'?",
        "crab", ["cake", "coat", "cup"],
        "'Crab' starts with the consonant blend 'cr'.",
        "Look for the letters c-r together at the start.", src))

    items.append(make_mc(ss_id, 10, lo1, "MEDIUM",
        "Which word begins with the digraph 'th'?",
        "thumb", ["tree", "table", "tiger"],
        "'Thumb' begins with the digraph 'th'.",
        "Look for t-h at the beginning of the word.", src))

    items.append(make_mc(ss_id, 11, lo2, "MEDIUM",
        "Which pair of words are opposites (antonyms)?",
        "clean and dirty", ["fast and quick", "small and little", "happy and glad"],
        "'Clean' and 'dirty' have opposite meanings, while the other pairs are synonyms.",
        "Find the pair whose meanings are opposite.", src))

    items.append(make_mc(ss_id, 12, lo3, "MEDIUM",
        "Using the context clues, what does 'parched' mean in this story?",
        "Very thirsty", ["Very wet", "Very full", "Very loud"],
        "Walking in the hot sun and drinking two glasses of water show 'parched' means very thirsty.",
        "Why did Juma drink two full glasses of water?", src,
        scenario="After walking home in the hot Machakos sun, Juma felt parched and drank two full glasses of cool water.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo1, "MEDIUM",
        "True or False: The word 'stone' starts with the blend 'st'.",
        True,
        "True. 'Stone' begins with the consonant blend 'st'.",
        "Look at the first two letters of 'stone'.", src))

    items.append(make_fb(ss_id, 14, lo2, "MEDIUM",
        "A word that means the opposite of 'early' is ____.",
        ["late", "Late"],
        "If you do not arrive early, you arrive late.",
        "It rhymes with 'gate'.", src))

    items.append(make_match(ss_id, 15, lo2, "MEDIUM",
        "Match each word to its opposite (antonym).",
        [("Open", "Close"), ("Heavy", "Light"), ("Full", "Empty"), ("Begin", "Finish")],
        "Open-Close, Heavy-Light, Full-Empty, Begin-Finish.",
        "Pair each word with the word that means the opposite.", src))

    items.append(make_order(ss_id, 16, lo1, "MEDIUM",
        "Put these blend and digraph words in alphabetical order (A to Z).",
        ["black", "chair", "crab", "star"],
        "Alphabetical order by first letters: b (black), c-h (chair), c-r (crab), s (star).",
        "Compare the first letter, and for 'chair' vs 'crab' compare the second letter.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo1, "HARD",
        "Which word has a digraph at the END of the word?",
        "fish", ["frog", "flag", "farm"],
        "'Fish' ends with the digraph 'sh'.",
        "Check the last two letters of each word.", src))

    items.append(make_mc(ss_id, 18, lo3, "HARD",
        "What does the word 'generous' mean based on Wanjiku's actions?",
        "Kind and willing to share", ["Selfish and unkind", "Afraid to speak", "Always late"],
        "Sharing her lunch with a friend who forgot theirs shows she is generous (kind and willing to share).",
        "Look at what Wanjiku did for her friend.", src,
        scenario="When Neema forgot her lunchbox at home in Meru, generous Wanjiku happily shared half of her rice and beans.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo2, "HARD",
        "True or False: 'Brave' and 'courageous' are opposites.",
        False,
        "False. 'Brave' and 'courageous' have similar meanings (synonyms), not opposites.",
        "Do both words describe someone who is not afraid?", src))

    items.append(make_fb(ss_id, 20, lo1, "HARD",
        "Add the digraph 'ch' or 'sh' to complete this word for a meal eaten at midday: lun____.",
        ["ch", "CH"],
        "'lun' + 'ch' spells 'lunch'.",
        "Sound out the ending of 'lunch'.", src))

    return items


def gen_english_reading_01(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Short Passages and Key Details."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Read: 'On Saturday, Musa walked to Malindi beach with his uncle to fly a kite.' WHO went to the beach with Musa?",
        "His uncle", ["His teacher", "His cousin", "His sister"],
        "The sentence states Musa walked to the beach with his uncle.",
        "Look for the person mentioned with Musa.", src))

    items.append(make_mc(ss_id, 2, lo1, "EASY",
        "Read: 'On Saturday, Musa walked to Malindi beach with his uncle to fly a kite.' WHEN did Musa go to the beach?",
        "On Saturday", ["On Monday", "On Sunday", "On Friday"],
        "The story begins with 'On Saturday'.",
        "Check the day of the week at the start of the sentence.", src))

    items.append(make_mc(ss_id, 3, lo1, "EASY",
        "Read: 'Grace keeps her red storybook inside her school bag.' WHERE is the red storybook?",
        "Inside her school bag", ["Under her bed", "On the kitchen table", "At the market"],
        "The sentence tells us the storybook is inside her school bag.",
        "Find the words that tell the place.", src))

    items.append(make_mc(ss_id, 4, lo2, "EASY",
        "Read: 'First, Ali brushed his teeth. Next, he ate porridge. Finally, he walked to school.' What did Ali do FIRST?",
        "Brushed his teeth", ["Ate porridge", "Walked to school", "Played football"],
        "The clue word 'First' shows Ali brushed his teeth first.",
        "Look right after the word 'First'.", src))

    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "What did Grandmother and Chebet pick from the shamba?",
        "Ripe tomatoes", ["Sweet mangoes", "Fresh maize", "Green bananas"],
        "The story says they picked ripe tomatoes from the garden.",
        "Read the second sentence of the story carefully.", src,
        scenario="Chebet visited her grandmother in Kericho. Together they picked ripe tomatoes from the garden to cook stew.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo1, "EASY",
        "True or False: In the sentence 'Peter rides a yellow bicycle to the shop', Peter's bicycle is yellow.",
        True,
        "True. The sentence directly describes the bicycle as yellow.",
        "Check the colour word before 'bicycle'.", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "Read: 'Amina baked sweet mandazi in the kitchen.' Amina baked ____.",
        ["mandazi", "sweet mandazi", "Mandazi"],
        "The sentence tells us Amina baked sweet mandazi.",
        "Look at what Amina baked.", src))

    items.append(make_fb(ss_id, 8, lo2, "EASY",
        "In a story, the part that happens at the very start is called the ____.",
        ["beginning", "Beginning"],
        "Stories have a beginning, a middle, and an end.",
        "Beginning, middle, and end — which one comes first?", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo2, "MEDIUM",
        "Read: 'First, Kiprop planted bean seeds. Next, he watered the soil. After one week, tiny green shoots appeared.' What happened in the MIDDLE?",
        "He watered the soil", ["He planted bean seeds", "Tiny green shoots appeared", "He harvested the beans"],
        "Planted seeds (beginning), watered the soil (middle), shoots appeared (end).",
        "Find the event after 'Next'.", src))

    items.append(make_mc(ss_id, 10, lo3, "MEDIUM",
        "Read: 'Dark clouds filled the sky over Kisii. People quickly took their clothes off the drying lines.' What is about to happen?",
        "It is going to rain", ["It is going to snow", "The sun is rising", "A football match is starting"],
        "Dark clouds and removing clothes from drying lines are clues that rain is coming.",
        "Why do people remove clothes from the line when dark clouds appear?", src))

    items.append(make_mc(ss_id, 11, lo1, "MEDIUM",
        "Read: 'Every Friday at 2:00 pm, Grade 2 pupils visit the library to borrow storybooks.' WHY do they visit the library?",
        "To borrow storybooks", ["To eat lunch", "To play netball", "To sweep the compound"],
        "The passage states they visit the library to borrow storybooks.",
        "Look at the end of the sentence for the reason.", src))

    items.append(make_mc(ss_id, 12, lo3, "MEDIUM",
        "What lesson can we learn from Omondi's story?",
        "Being honest is always the right choice", ["Always keep things you find", "Never play near the field", "Hide lost items in your bag"],
        "Omondi returned the lost money instead of keeping it, showing honesty.",
        "Think about the good value Omondi showed.", src,
        scenario="Omondi found a KES 100 note on the school field in Kisumu. He took it straight to the headteacher, who returned it to a grateful Grade 1 pupil.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo3, "MEDIUM",
        "True or False: If a story says 'Mwende yawned twice and rubbed her eyes', we can conclude that Mwende feels sleepy.",
        True,
        "True. Yawning and rubbing eyes are clear clues that someone is sleepy.",
        "What do people usually do when they are tired?", src))

    items.append(make_fb(ss_id, 14, lo2, "MEDIUM",
        "Words like 'First', 'Next', and '____' help us know the order of events in a story.",
        ["Finally", "finally", "Last", "last", "Then", "then"],
        "Sequence words such as First, Next, Then, and Finally show the order of events.",
        "What word tells us the last step of a story?", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Match each question word to the kind of detail it asks for in a story.",
        [("Who", "A person or character"), ("Where", "A place"), ("When", "A time or day"), ("What", "An object or event")],
        "Who=person, Where=place, When=time, What=object or event.",
        "Think of what each W-question asks about.", src))

    items.append(make_order(ss_id, 16, lo2, "MEDIUM",
        "Put these events from a Kenyan farm morning story in the right order (beginning to end).",
        ["The rooster crows at sunrise", "Grandpa milks the cow in the shed", "The family drinks warm tea with milk", "The children walk to school"],
        "First the rooster crows, then Grandpa milks the cow, next the family has tea, and finally the children go to school.",
        "Think about what happens earliest in the morning and what happens last.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo3, "HARD",
        "Read: 'Wambui put on her heavy sweater, woollen hat, and gumboots before leaving her home in Limuru.' What was the weather probably like?",
        "Cold and rainy", ["Hot and dry", "Sunny and calm", "Warm and dusty"],
        "A heavy sweater and woollen hat show it is cold, and gumboots show it is rainy or muddy.",
        "Look at all three clothing items Wambui wore.", src))

    items.append(make_mc(ss_id, 18, lo3, "HARD",
        "Why did the goats stop eating the vegetables?",
        "The family repaired the broken fence so the goats could not enter", ["The goats moved to Nairobi", "It stopped raining", "The vegetables disappeared"],
        "Fixing the fence kept the goats out of the garden.",
        "Connect the problem (broken fence) with the solution (fixed fence).", src,
        scenario="Goats kept entering Mama Njeri's kitchen garden in Embu through a broken fence. On Saturday, her children helped fix the fence with strong sticks. After that, the kales grew tall and healthy.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo2, "HARD",
        "True or False: In a good story summary, the ending should be told before the beginning.",
        False,
        "False. A story should be retold in sequence: beginning, middle, then end.",
        "In what order do events happen in a story?", src))

    items.append(make_fb(ss_id, 20, lo3, "HARD",
        "Read: 'The puppy wagged its tail and barked happily when Hassan opened the gate.' The puppy was happy to see ____.",
        ["Hassan", "hassan"],
        "The puppy wagged its tail as soon as Hassan opened the gate.",
        "Who opened the gate?", src))

    return items


def gen_english_reading_02(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Compound Words and Plurals."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Which two smaller words join together to make the compound word 'sunlight'?",
        "sun + light", ["sun + night", "some + light", "sun + bright"],
        "'Sun' + 'light' = 'sunlight'.",
        "Break 'sunlight' into two real words.", src))

    items.append(make_mc(ss_id, 2, lo2, "EASY",
        "What is the plural of 'book'?",
        "books", ["bookes", "bookies", "book"],
        "Most nouns form the plural by adding -s: book -> books.",
        "Add -s to the end of 'book'.", src))

    items.append(make_mc(ss_id, 3, lo3, "EASY",
        "Choose the correct article: 'Otieno ate ____ orange after lunch.'",
        "an", ["a", "the two", "are"],
        "We use 'an' before singular words starting with a vowel sound (a, e, i, o, u), like 'orange'.",
        "Check if 'orange' starts with a vowel sound.", src))

    items.append(make_mc(ss_id, 4, lo1, "EASY",
        "Which word is a compound word?",
        "classroom", ["teacher", "pencil", "garden"],
        "'Classroom' is formed from two complete words: 'class' + 'room'.",
        "Look for a word made of two smaller words joined together.", src))

    items.append(make_mc(ss_id, 5, lo2, "EASY",
        "How should Mary write the plural of 'mango' for her list?",
        "mangoes", ["mangos", "mangoss", "mango"],
        "Words like mango, tomato, and potato take -es in the plural: mangoes.",
        "Remember the -es plural rule for mango and tomato.", src,
        scenario="Mary is writing a shopping list for Kisumu market. She needs more than one mango.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo3, "EASY",
        "True or False: We say 'a elephant' instead of 'an elephant'.",
        False,
        "False. Because 'elephant' begins with a vowel sound (/e/), we say 'an elephant'.",
        "Does 'elephant' start with a vowel?", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "Join 'foot' and 'ball' to make one compound word: ____.",
        ["football", "Football"],
        "foot + ball = football.",
        "Put the two words together with no space.", src))

    items.append(make_fb(ss_id, 8, lo2, "EASY",
        "One box, two ____.",
        ["boxes", "Boxes"],
        "Nouns ending in -x add -es to form the plural: boxes.",
        "Add -es to 'box'.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo2, "MEDIUM",
        "What is the correct plural of 'child'?",
        "children", ["childs", "childes", "childrens"],
        "'Child' has an irregular plural: 'children'.",
        "We say: 'Many ____ play in the field.'", src))

    items.append(make_mc(ss_id, 10, lo2, "MEDIUM",
        "Which noun adds '-es' to form its plural?",
        "bus", ["cat", "chair", "tree"],
        "Nouns ending in -s, -sh, -ch, -x, or -o add -es: bus -> buses.",
        "Check which word ends in -s.", src))

    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "Choose the best article: '____ sun shines brightly over Mount Kenya.'",
        "The", ["A", "An", "Two"],
        "We use 'The' when talking about something unique that there is only one of, like the sun.",
        "There is only one sun in our sky.", src))

    items.append(make_mc(ss_id, 12, lo1, "MEDIUM",
        "Which compound word describes the bag Zawadi carries to school?",
        "schoolbag", ["bagroom", "raincoat", "sunflower"],
        "'School' + 'bag' = 'schoolbag'.",
        "Join 'school' and 'bag'.", src,
        scenario="Every morning in Mombasa, Zawadi packs her books into the bag she carries to school.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo2, "MEDIUM",
        "True or False: The plural of 'tooth' is 'teeth'.",
        True,
        "True. 'Tooth' -> 'teeth' is an irregular plural.",
        "We brush our ____ every morning.", src))

    items.append(make_fb(ss_id, 14, lo3, "MEDIUM",
        "Fill in 'a' or 'an': 'Wanjiru saw ____ umbrella on the chair.'",
        ["an", "An"],
        "'Umbrella' starts with a vowel sound (/u/), so we use 'an'.",
        "Does 'umbrella' start with a vowel sound?", src))

    items.append(make_match(ss_id, 15, lo2, "MEDIUM",
        "Match each singular noun to its correct plural form.",
        [("brush", "brushes"), ("foot", "feet"), ("man", "men"), ("cup", "cups")],
        "brush->brushes, foot->feet, man->men, cup->cups.",
        "Watch out for regular (-s, -es) and irregular plurals.", src))

    items.append(make_order(ss_id, 16, lo1, "MEDIUM",
        "Arrange these compound words in alphabetical order (A to Z).",
        ["blackboard", "classroom", "football", "sunlight"],
        "B (blackboard), C (classroom), F (football), S (sunlight).",
        "Look at the first letter of each compound word.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo2, "HARD",
        "Which sentence uses irregular plurals correctly?",
        "Two women and three mice ran past the kitchen.",
        ["Two womans and three mouses ran past the kitchen.", "Two woman and three mouse ran past the kitchen.", "Two womens and three mices ran past the kitchen."],
        "The plural of 'woman' is 'women' and the plural of 'mouse' is 'mice'.",
        "Check the irregular plurals of 'woman' and 'mouse'.", src))

    items.append(make_mc(ss_id, 18, lo3, "HARD",
        "Choose the correct pair of articles to complete the story sentence: 'Kiprono saw ___ ostrich near ___ gate.'",
        "an, the", ["a, an", "an, an", "a, a"],
        "'Ostrich' starts with a vowel sound ('an ostrich'), and 'the gate' refers to a specific gate.",
        "Use 'an' before ostrich and 'the' for the specific gate.", src,
        scenario="During a class trip to Nairobi National Park, Kiprono spotted a tall bird right next to the park's main entrance.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo1, "HARD",
        "True or False: The word 'rainbow' is a compound word made from 'rain' and 'bow'.",
        True,
        "True. 'Rain' + 'bow' = 'rainbow', both are real words on their own.",
        "Split 'rainbow' into two smaller words.", src))

    items.append(make_fb(ss_id, 20, lo2, "HARD",
        "One bench, four ____.",
        ["benches", "Benches"],
        "Nouns ending in -ch add -es in the plural: bench -> benches.",
        "Words ending in -ch take -es.", src))

    return items


def gen_english_gw_01(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Past Tense, Pronouns and Describing Words."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "What is the simple past tense of the verb 'play'?",
        "played", ["playing", "plays", "playd"],
        "Regular verbs like 'play' add -ed to form the past tense: played.",
        "Add -ed to 'play'.", src))

    items.append(make_mc(ss_id, 2, lo2, "EASY",
        "Which pronoun can replace 'Amina' in the sentence: 'Amina likes reading'?",
        "She", ["He", "It", "They"],
        "We use 'She' to replace a girl's or woman's name.",
        "Is Amina one girl, one boy, or a group?", src))

    items.append(make_mc(ss_id, 3, lo3, "EASY",
        "Which word is a describing word (adjective) in: 'The sweet mango fell down'?",
        "sweet", ["mango", "fell", "down"],
        "'Sweet' describes the mango, so it is an adjective.",
        "Which word tells us what the mango tastes like?", src))

    items.append(make_mc(ss_id, 4, lo1, "EASY",
        "Choose the past tense verb: 'Yesterday, Baraka ____ to school early.'",
        "walked", ["walk", "walks", "walking"],
        "'Yesterday' shows past time, so we use 'walked'.",
        "Look for the verb ending in -ed.", src))

    items.append(make_mc(ss_id, 5, lo2, "EASY",
        "Which pronoun best replaces 'Juma and Musa'?",
        "They", ["He", "She", "It"],
        "'They' replaces more than one person (Juma and Musa).",
        "There are two boys, not just one.", src,
        scenario="Juma and Musa are cleaning the blackboard in their Eldoret classroom.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo3, "EASY",
        "True or False: In 'a green leaf', the word 'green' is a describing word (adjective).",
        True,
        "True. Colour words like 'green' describe nouns, so they are adjectives.",
        "Does 'green' describe the leaf?", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "Yesterday, we ____ (jump) over the rope during break time.",
        ["jumped", "Jumped"],
        "The past tense of 'jump' is 'jumped'.",
        "Add -ed to 'jump'.", src))

    items.append(make_fb(ss_id, 8, lo2, "EASY",
        "Replace 'My brother and I' with one pronoun: ____ went to the market.",
        ["We", "we"],
        "When you include yourself with others, use the pronoun 'We'.",
        "Which pronoun means 'another person and I'?", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo1, "MEDIUM",
        "What is the simple past tense of the irregular verb 'go'?",
        "went", ["goed", "going", "goes"],
        "'Go' is irregular; its past tense is 'went'.",
        "Yesterday, I ____ to Nakuru.", src))

    items.append(make_mc(ss_id, 10, lo1, "MEDIUM",
        "Choose the correct past tense verb: 'Last evening, Faith ____ a cup of warm milk.'",
        "drank", ["drinked", "drinks", "drinking"],
        "'Drink' is irregular; its simple past tense is 'drank'.",
        "Think: today I drink, yesterday I ____.", src))

    items.append(make_mc(ss_id, 11, lo2, "MEDIUM",
        "Which pronoun replaces 'the yellow matatu' in: 'The yellow matatu stopped at the stage'?",
        "It", ["He", "She", "We"],
        "We use 'It' for a single non-human object or vehicle.",
        "Which pronoun is used for one thing or animal?", src))

    items.append(make_mc(ss_id, 12, lo3, "MEDIUM",
        "Which describing word makes the sentence clearest about the weather?",
        "chilly", ["running", "basket", "quickly"],
        "'Chilly' is an adjective that describes the cold morning air.",
        "Look for a word that describes how the morning feels.", src,
        scenario="On a cold morning in Nyeri, Njoroge wore a jacket because the ____ wind was blowing.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo1, "MEDIUM",
        "True or False: The simple past tense of 'eat' is 'eated'.",
        False,
        "False. 'Eat' is an irregular verb; its past tense is 'ate'.",
        "Say aloud: 'Yesterday I ___ ugali.'", src))

    items.append(make_fb(ss_id, 14, lo1, "MEDIUM",
        "Last Sunday, our family ____ (see) giraffes at the park.",
        ["saw", "Saw"],
        "The irregular past tense of 'see' is 'saw'.",
        "Today we see; yesterday we ____.", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Match each present tense verb to its correct simple past tense.",
        [("run", "ran"), ("come", "came"), ("write", "wrote"), ("wash", "washed")],
        "run->ran, come->came, write->wrote, wash->washed.",
        "Match each verb with how you say it for 'yesterday'.", src))

    items.append(make_order(ss_id, 16, lo3, "MEDIUM",
        "Arrange these words to make a clear sentence using a describing word.",
        ["The", "brave", "girl", "helped."],
        "'The brave girl helped.' places the adjective 'brave' right before the noun 'girl'.",
        "Start with 'The' and put the describing word before 'girl'.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo1, "HARD",
        "Which sentence is written completely in the simple past tense?",
        "Wanjiku bought tomatoes and cooked delicious stew.",
        ["Wanjiku buys tomatoes and cooked delicious stew.", "Wanjiku buyed tomatoes and cook delicious stew.", "Wanjiku buying tomatoes and cooks delicious stew."],
        "Both 'bought' (past of buy) and 'cooked' (past of cook) are in the simple past tense.",
        "Check that BOTH action words are correct past tense forms.", src))

    items.append(make_mc(ss_id, 18, lo2, "HARD",
        "Which pronouns correctly fill both blanks: 'My aunt visited Kisii. ____ brought avocados, and ____ thanked her.'",
        "She, we", ["He, they", "It, we", "They, she"],
        "'My aunt' is replaced by 'She', and the family thanking her is 'we'.",
        "Match each pronoun to who it stands for.", src,
        scenario="My aunt travelled from Kisii to visit my family at home with a basket of fresh avocados.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo3, "HARD",
        "True or False: In 'The clever monkey climbed the tall tree', there are two describing words (adjectives).",
        True,
        "True. 'Clever' describes the monkey and 'tall' describes the tree.",
        "Find every word that describes a noun in the sentence.", src))

    items.append(make_fb(ss_id, 20, lo1, "HARD",
        "Yesterday, the teacher ____ (give) each pupil a clean exercise book.",
        ["gave", "Gave"],
        "The simple past tense of 'give' is 'gave'.",
        "Change 'i' to 'a' in 'give' to make the past tense.", src))

    return items


def gen_english_gw_02(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Prepositions, Conjunctions and Punctuation."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Choose the correct preposition: 'The books are ____ the table.'",
        "on", ["between", "into", "through"],
        "When something rests on top of a surface, we use 'on'.",
        "Think where books rest on a table.", src))

    items.append(make_mc(ss_id, 2, lo2, "EASY",
        "Choose the best joining word: 'I like mangoes ____ bananas.'",
        "and", ["but", "because", "under"],
        "'And' joins two similar things we like.",
        "Which word connects two items in a list?", src))

    items.append(make_mc(ss_id, 3, lo3, "EASY",
        "Which punctuation mark goes at the end of a question like 'Where is my ruler___'?",
        "?", [".", ",", "!"],
        "Every asking sentence (question) ends with a question mark (?).",
        "Look for the question mark.", src))

    items.append(make_mc(ss_id, 4, lo1, "EASY",
        "The cat is sleeping ____ the chair (below it).",
        "under", ["on", "between", "over"],
        "'Under' means below something.",
        "Which preposition means below?", src))

    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "Where is Hassan sitting?",
        "between", ["under", "inside", "above"],
        "When you are in the middle of two people, you sit 'between' them.",
        "Which preposition means in the middle of two things?", src,
        scenario="In Grade 2 at Mombasa Primary, Hassan sits with Amina on his left and Ali on his right.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo3, "EASY",
        "True or False: Every sentence should begin with a capital letter.",
        True,
        "True. Sentences always begin with a capital letter.",
        "Check the first letter of any sentence in your storybook.", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "The chalk is kept ____ the chalk box (inside it).",
        ["in", "inside", "In", "Inside"],
        "We use 'in' or 'inside' when something is enclosed within a container.",
        "It is a short two-letter word starting with 'i'.", src))

    items.append(make_fb(ss_id, 8, lo3, "EASY",
        "A telling sentence ends with a full ____.",
        ["stop", "Stop", "period"],
        "A statement (telling sentence) ends with a full stop (.).",
        "This dot (.) at the end of a sentence is called a full ____.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo2, "MEDIUM",
        "Choose the best conjunction: 'Wanjiru wanted to play outside, ____ it started raining.'",
        "but", ["and", "or", "because"],
        "'But' connects two contrasting or opposite ideas.",
        "Which joining word shows a contrast?", src))

    items.append(make_mc(ss_id, 10, lo2, "MEDIUM",
        "Choose the best conjunction: 'Otieno wore a sweater ____ it was cold.'",
        "because", ["but", "and", "or"],
        "'Because' gives the reason why Otieno wore a sweater.",
        "Which word explains the reason why?", src))

    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "Which sentence uses capital letters and end punctuation correctly?",
        "We visited Nairobi on Monday.",
        ["we visited Nairobi on monday!", "We visited nairobi on Monday?", "we Visited nairobi on Monday,"],
        "Start with a capital 'W', capitalise proper nouns 'Nairobi' and 'Monday', and end with a full stop.",
        "Check the start of the sentence, city name, day of week, and full stop.", src))

    items.append(make_mc(ss_id, 12, lo1, "MEDIUM",
        "Which preposition correctly tells where the dog hid?",
        "behind", ["between", "on", "into"],
        "Hiding at the back of the water tank means hiding 'behind' it.",
        "Which word means at the back of something?", src,
        scenario="During a thunderstorm in Kakamega, the little dog ran to the back of the large water tank to hide.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo3, "MEDIUM",
        "True or False: Commas are used to separate items in a list, such as 'maize, beans, and rice'.",
        True,
        "True. Commas separate three or more items in a list.",
        "Look at the punctuation marks between the foods.", src))

    items.append(make_fb(ss_id, 14, lo2, "MEDIUM",
        "Join the sentence with 'and', 'but', or 'because': 'Chebet smiled ____ she won the race.'",
        ["because", "Because"],
        "'Because' explains the reason Chebet smiled.",
        "Which conjunction gives a reason?", src))

    items.append(make_match(ss_id, 15, lo3, "MEDIUM",
        "Match each punctuation mark to its main use.",
        [("Full stop (.)", "Ends a telling sentence"), ("Question mark (?)", "Ends an asking sentence"), ("Comma (,)", "Separates items in a list"), ("Capital letter (A)", "Starts a sentence or name")],
        "Full stop ends statements, question mark ends questions, comma separates list items, capital starts sentences/names.",
        "Think about what job each punctuation mark does.", src))

    items.append(make_order(ss_id, 16, lo2, "MEDIUM",
        "Put these parts in order to form one correct sentence using 'because'.",
        ["Kamau washed", "his hands", "because they", "were muddy."],
        "'Kamau washed his hands because they were muddy.'",
        "Start with who did the action, then the reason after 'because'.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo3, "HARD",
        "Which sentence uses commas in a list AND capital letters correctly?",
        "Mama bought sukuma wiki, onions, tomatoes, and carrots in Meru.",
        ["mama bought sukuma wiki onions tomatoes and carrots in meru.", "Mama bought, sukuma wiki, onions, tomatoes and carrots in Meru?", "Mama bought sukuma wiki, onions, tomatoes and carrots in meru!"],
        "The sentence starts with a capital 'M', separates the listed vegetables with commas, capitalises 'Meru', and ends with a full stop.",
        "Check commas, the town name 'Meru', and the full stop.", src))

    items.append(make_mc(ss_id, 18, lo2, "HARD",
        "Which sentence joins the two ideas best using 'but'?",
        "The shamba path was muddy, but the pupils walked carefully to school.",
        ["The shamba path was muddy, because the pupils walked carefully to school.", "The shamba path was muddy, or the pupils walked carefully to school.", "The shamba path was muddy, under the pupils walked carefully to school."],
        "'But' shows that even though the path was muddy, the pupils still walked carefully.",
        "Look for the conjunction that shows contrast.", src,
        scenario="Heavy rain made the shamba path in Kisii muddy. The pupils still walked carefully to school.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo1, "HARD",
        "True or False: In 'The bird flew between the tree', the preposition 'between' is used correctly.",
        False,
        "False. 'Between' is used for two things (e.g. between two trees), not just one tree.",
        "How many objects do you need to use the word 'between'?", src))

    items.append(make_fb(ss_id, 20, lo3, "HARD",
        "Correct the first letter of the town name in: 'My cousin lives in ____isumu.'",
        ["K"],
        "Town names like Kisumu are proper nouns and must begin with a capital letter 'K'.",
        "Write the capital letter that begins Kisumu.", src))

    return items


# ============================================================================
# SUBJECT 3: KISWAHILI (6 sub-strands, 120 questions)
# Prompts, options, scenarios, explanations, and hints in accurate Grade 2 Kiswahili!
# Type mix per sub-strand (20): 8 MC, 3 SCENARIO, 3 TF, 4 FILL_BLANK, 1 MATCHING, 1 ORDERING
# Difficulty per sub-strand (20): 8 EASY, 8 MEDIUM, 4 HARD
# ============================================================================

def gen_kiswahili_kk_01(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Mazungumzo ya Heshima, Shuleni na Sokoni."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Mwanafunzi humwamkia mwalimu wake vipi kwa heshima asubuhi?",
        "Shikamoo mwalimu", ["Vipi mwalimu", "Nenda mwalimu", "Lala salama"],
        "Watoto huwasalimia wakubwa kwa heshima wakisema 'Shikamoo', nao wakubwa hujibu 'Marahaba'.",
        "Kumbuka salamu ya heshima kwa mkubwa.", src))

    items.append(make_mc(ss_id, 2, lo1, "EASY",
        "Mtu akikuambia 'Shikamoo', jibu sahihi ni lipi?",
        "Marahaba", ["Asante", "Kwaheri", "Habari"],
        "Jibu sahihi la salamu ya 'Shikamoo' ni 'Marahaba'.",
        "Jibu hili huanza na herufi M.", src))

    items.append(make_mc(ss_id, 3, lo3, "EASY",
        "Ni nani anayewatibu wagonjwa hospitalini?",
        "Daktari", ["Mwalimu", "Dereva", "Seremala"],
        "Daktari huchunguza na kuwatibu wagonjwa hospitalini au zahanatini.",
        "Fikiria mfanyakazi wa hospitali.", src))

    items.append(make_mc(ss_id, 4, lo2, "EASY",
        "Unapotaka kuomba kalamu kwa rafiki yako darasani, utasema nini?",
        "Tafadhali naomba kalamu yako", ["Nipe kalamu sasa!", "Leta kalamu hapa", "Chukua kalamu"],
        "Neno 'Tafadhali' huonyesha heshima unapoomba kitu.",
        "Chagua sentensi yenye neno la heshima 'Tafadhali'.", src))

    items.append(make_mc(ss_id, 5, lo2, "EASY",
        "Juma anapaswa kusema nini baada ya kupewa maembe na muuzaji?",
        "Asante sana", ["Samahani", "Kwaheri ya kuonana", "Pole"],
        "Tunasema 'Asante' au 'Asante sana' tunapopewa kitu au kusaidiwa.",
        "Neno lipi huonyesha shukrani?", src,
        scenario="Juma alienda soko la Kongowea mjini Mombasa kununua maembe. Muuzaji alimpa maembe mazuri na chenji yake.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo1, "EASY",
        "Kweli au Si kweli: Tunapokwenda kulala usiku tunaagana kwa kusema 'Alamsiki' au 'Lala salama'.",
        True,
        "Kweli. Usiku tunapokwenda kulala husema 'Alamsiki' (jibu 'Binuru') au 'Lala salama'.",
        "Fikiria maagano ya wakati wa usiku.", src))

    items.append(make_fb(ss_id, 7, lo3, "EASY",
        "Mtu anayefundisha wanafunzi shuleni anaitwa ____.",
        ["mwalimu", "Mwalimu"],
        "Mwalimu hufundisha watoto kusoma, kuandika na kuhesabu shuleni.",
        "Huyu ndiye anayekuongoza darasani kila siku.", src))

    items.append(make_fb(ss_id, 8, lo2, "EASY",
        "Ukifanya kosa au kumkanyaga mwenzako bila kukusudia, unasema ____.",
        ["samahani", "Samahani", "niwie radhi"],
        "Tunasema 'Samahani' ili kuomba msamaha kwa heshima.",
        "Neno hili huanza na 'Sa...'.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo1, "MEDIUM",
        "Jibu sahihi la salamu 'Habari za asubuhi?' ni lipi?",
        "Nzuri sana", ["Marahaba", "Karibu", "Binuru"],
        "Mtu akikuuliza 'Habari za asubuhi?' unajibu 'Nzuri' au 'Njema'.",
        "Chagua jibu linaloeleza hali yako ya asubuhi.", src))

    items.append(make_mc(ss_id, 10, lo3, "MEDIUM",
        "Mfanyakazi anayetengeneza meza, viti na madawati kwa mbao anaitwa nani?",
        "Seremala", ["Mkulima", "Mshonaji", "Mvuvi"],
        "Seremala hutumia mbao, msumeno na nyundo kutengeneza samani.",
        "Ni nani anayefanya kazi ya mbao?", src))

    items.append(make_mc(ss_id, 11, lo2, "MEDIUM",
        "Mgeni anapofika nyumbani kwenu, unamwambia nini kwa heshima?",
        "Karibu ndani", ["Ondoka sasa", "Pole sana", "Kwaheri"],
        "Tunasema 'Karibu' au 'Karibu ndani' kumkaribisha mgeni.",
        "Neno gani hutumika kumkaribisha mgeni?", src))

    items.append(make_mc(ss_id, 12, lo2, "MEDIUM",
        "Amina atamwambia nini mwalimu wake kabla ya kuingia darasani?",
        "Hodi mwalimu, naomba kuingia darasani", ["Fungua mlango!", "Nimefika sasa", "Usianze bila mimi"],
        "Kubisha hodi na kuomba ruhusa kwa adabu ni lugha ya heshima darasani.",
        "Chagua sentensi yenye 'Hodi' na 'naomba'.", src,
        scenario="Amina alichelewa kidogo kurudi kutoka uwanjani mjini Kisumu, akakuta mwalimu tayari anafundisha darasani.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo3, "MEDIUM",
        "Kweli au Si kweli: Mvuvi ni mtu anayevua samaki ziwani au baharini.",
        True,
        "Kweli. Wavuvi huvua samaki katika Ziwa Victoria na Bahari Hindi.",
        "Fikiria kazi ya mvuvi huko Kisumu au Lamu.", src))

    items.append(make_fb(ss_id, 14, lo1, "MEDIUM",
        "Mtu akikuambia 'Alamsiki', jibu sahihi la heshima ni ____.",
        ["Binuru", "binuru"],
        "Maagano ya 'Alamsiki' hujibiwa 'Binuru'.",
        "Jibu hili huanza na herufi B.", src))

    items.append(make_match(ss_id, 15, lo3, "MEDIUM",
        "Oanisha kila mfanyakazi na kazi anayoifanya katika jamii.",
        [("Mkulima", "Hulima mazao shambani"), ("Mshonaji", "Hushona nguo za shule"), ("Dereva", "Huendesha basi au gari"), ("Muuguzi", "Huuguza wagonjwa hospitalini")],
        "Mkulima hulima, mshonaji hushona, dereva huendesha gari, na muuguzi huuguza wagonjwa.",
        "Soma kila kazi kwa makini na uioanishe na mtu sahihi.", src))

    items.append(make_order(ss_id, 16, lo2, "MEDIUM",
        "Panga hatua za mazungumzo ya heshima sokoni kuanzia mwanzo hadi mwisho.",
        ["Msalimie muuzaji kwa heshima", "Uliza bei ya nyanya kwa upole", "Lipa pesa na upokee nyanya", "Sema 'Asante' na uage kwa 'Kwaheri'"],
        "Mazungumzo bora sokoni huanza na salamu, kisha kuuliza bei, kulipa, na mwisho kushukuru na kuaga.",
        "Anza na salamu na maliza na shukrani.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo1, "HARD",
        "Rafiki yako amejikwaa uwanjani na kuumia goti. Utampa pole kwa kusema nini?",
        "Pole sana rafiki yangu", ["Hongera sana", "Karibu tena", "Asante sana"],
        "Tunasema 'Pole' tunapomfariji mtu aliyeumia au kupata tatizo.",
        "Neno lipi hutumika kumfariji mtu aliyeumia?", src))

    items.append(make_mc(ss_id, 18, lo1, "HARD",
        "Ni salamu ipi inayofaa zaidi kwa Wanjiku kumwambia babu yake asubuhi?",
        "Shikamoo babu, umeamkaje?", ["Alamsiki babu", "Hongera babu", "Kwaheri babu"],
        "Asubuhi mtoto humwamkia babu kwa 'Shikamoo' na kuuliza hali yake ya kuamka.",
        "Chagua salamu ya heshima inayofaa wakati wa asubuhi.", src,
        scenario="Wanjiku alimtembelea babu yake huko Nyeri. Asubuhi walipokutana sebuleni, Wanjiku alitaka kumsalimia kwa heshima.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo2, "HARD",
        "Kweli au Si kweli: Tunamwambia mtu 'Hongera' anapofaulu mtihani au kushinda mchezo.",
        True,
        "Kweli. 'Hongera' ni neno la kumpongeza mtu aliyefanya vizuri au kufaulu.",
        "Tunasema nini tunapompongeza mshindi?", src))

    items.append(make_fb(ss_id, 20, lo3, "HARD",
        "Mtu anayeuza bidhaa kama sukari na unga dukani anaitwa ____.",
        ["muuzaji", "Muuzaji", "mchuuzi"],
        "Muuzaji (au mfanyabiashara wa duka) huuza bidhaa kwa wateja.",
        "Neno hili linatokana na kitenzi 'kuuza'.", src))

    return items


def gen_kiswahili_kk_02(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Msamiati wa Mazingira, Afya na Usafiri."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Chombo cha usafiri kinachopaa angani ni kipi?",
        "Ndege", ["Basi", "Meli", "Baiskeli"],
        "Ndege husafiri angani kati ya miji kama Nairobi na Mombasa.",
        "Ni chombo kipi huruka juu angani?", src))

    items.append(make_mc(ss_id, 2, lo2, "EASY",
        "Tunatumia nini pamoja na maji safi kunawa mikono baada ya kutoka msalani?",
        "Sabuni", ["Mchanga", "Mafuta ya taa", "Chumvi"],
        "Kunawa mikono kwa maji safi na sabuni huondoa vijidudu.",
        "Kitu gani hutoa povu na kusafisha mikono?", src))

    items.append(make_mc(ss_id, 3, lo3, "EASY",
        "Kinyume cha neno 'kubwa' ni kipi?",
        "ndogo", ["ndefu", "mpya", "nzito"],
        "Kinyume cha 'kubwa' ni 'ndogo'.",
        "Tembo ni mkubwa, panya ni m... (mdogo/ndogo).", src))

    items.append(make_mc(ss_id, 4, lo1, "EASY",
        "Meli na mashua husafiria wapi?",
        "Majini", ["Barabarani", "Angani", "Relini"],
        "Meli na mashua ni vyombo vya usafiri wa majini (baharini na ziwani).",
        "Fikiria Ziwa Victoria na Bahari Hindi.", src))

    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "Rangi nyekundu kwenye taa za barabarani inawaambia madereva wafanye nini?",
        "Wasimame", ["Waende haraka", "Wapige honi", "Wageuke nyuma"],
        "Taa nyekundu barabarani ina maana ya kusimama ili watembea kwa miguu wavuke salama.",
        "Nyekundu = simama, kijani = nenda.", src,
        scenario="Baba Baraka alikuwa akiendesha gari mjini Nairobi. Walipofika kwenye makutano ya barabara, taa za barabarani ziliwaka rangi nyekundu.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo2, "EASY",
        "Kweli au Si kweli: Kula matunda na mboga za majani ni sehemu ya lishe bora.",
        True,
        "Kweli. Matunda na mboga za majani kama sukuma wiki huulinda mwili dhidi ya magonjwa.",
        "Je, matunda na mboga ni bora kwa afya?", src))

    items.append(make_fb(ss_id, 7, lo3, "EASY",
        "Kinyume cha neno 'ndefu' ni ____.",
        ["fupi", "Fupi"],
        "Kamba ndefu kinyume chake ni kamba fupi.",
        "Neno hili lina herufi nne na huanza na F.", src))

    items.append(make_fb(ss_id, 8, lo1, "EASY",
        "Treni ya Madaraka Express husafiri juu ya ____.",
        ["reli", "Reli"],
        "Treni au gari-moshi husafiri juu ya njia ya reli.",
        "Njia ya chuma ya treni inaitwa ____.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo2, "MEDIUM",
        "Kwa nini tunapaswa kuosha matunda kama maembe kabla ya kuyala?",
        "Ili kuondoa uchafu na vijidudu", ["Ili yawe mazito zaidi", "Ili yabadilike rangi", "Ili yasioze haraka"],
        "Kuosha matunda kwa maji safi huondoa vumbi na vijidudu vinavyoweza kuleta ugonjwa wa tumbo.",
        "Fikiria usafi wa chakula.", src))

    items.append(make_mc(ss_id, 10, lo3, "MEDIUM",
        "Kinyume cha neno 'safi' ni kipi?",
        "chafu", ["nzuri", "nyepesi", "baridi"],
        "Kinyume cha 'safi' ni 'chafu'.",
        "Nguo isiyokuwa safi ni ____.", src))

    items.append(make_mc(ss_id, 11, lo1, "MEDIUM",
        "Sehemu yenye mistari myeupe na myeusi barabarani ya kuvukia watembea kwa miguu inaitwa nini?",
        "Kivuko cha pundamilia", ["Kituo cha treni", "Uwanja wa ndege", "Bandari ya meli"],
        "Mistari myeupe na myeusi barabarani inaitwa kivuko cha pundamilia (zebra crossing).",
        "Inafanana na mistari ya mnyama pundamilia.", src))

    items.append(make_mc(ss_id, 12, lo2, "MEDIUM",
        "Ni chakula kipi kati ya hivi kinachosaidia kujenga mwili wa mtoto?",
        "Maharagwe na mayai", ["Peremende", "Soda yenye sukari nyingi", "Chumvi pekee"],
        "Maharagwe, mayai, samaki na maziwa ni vyakula vya protini vinavyojenga mwili.",
        "Chagua vyakula vya afya vinavyosaidia kukua.", src,
        scenario="Mama Neema mjini Nakuru anapika chakula cha jioni ili watoto wake wapate lishe bora ya kujenga mwili.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo3, "MEDIUM",
        "Kweli au Si kweli: Kinyume cha neno 'moto' ni 'baridi'.",
        True,
        "Kweli. Chai ya moto ni kinyume cha maji ya baridi.",
        "Fikiria tofauti ya chai ya moto na maji ya baridi.", src))

    items.append(make_fb(ss_id, 14, lo2, "MEDIUM",
        "Tunasafisha meno yetu kila siku kwa kutumia mswaki na ____ ya meno.",
        ["dawa", "Dawa"],
        "Mswaki na dawa ya meno husaidia kuzuia kuoza kwa meno.",
        "Tunaweka nini juu ya mswaki kabla ya kusugua meno?", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Oanisha kila chombo cha usafiri na njia yake ya kusafiria.",
        [("Basi", "Barabarani"), ("Ndege", "Angani"), ("Meli", "Majini"), ("Treni", "Relini")],
        "Basi->Barabarani, Ndege->Angani, Meli->Majini, Treni->Relini.",
        "Fikiria kila chombo hupita wapi.", src))

    items.append(make_order(ss_id, 16, lo2, "MEDIUM",
        "Panga hatua sahihi za kunawa mikono kwa usafi.",
        ["Lowesha mikono kwa maji safi", "Paka sabuni na usugue mikono vizuri", "Suuza sabuni kwa maji safi", "Kausha mikono kwa taulo safi"],
        "Anza kwa kulowesha mikono, kisha sabuni, suuza kwa maji safi, na mwisho kausha.",
        "Kumbuka hatua ya kwanza na ya mwisho ya kunawa mikono.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo3, "HARD",
        "Chagua jozi ya maneno ambayo SI vinyume (ni visawe au yana maana sawa).",
        "haraka na upesi", ["nzito na nyepesi", "karibu na mbali", "mchana na usiku"],
        "'Haraka' na 'upesi' yana maana sawa, si vinyume.",
        "Tafuta jozi yenye maneno yenye maana inayofanana.", src))

    items.append(make_mc(ss_id, 18, lo1, "HARD",
        "Ni hatua gani salama zaidi kwa wanafunzi wanapovuka barabara yenye magari?",
        "Angalia kulia, kushoto, kisha kulia tena kwenye kivuko cha pundamilia kabla ya kuvuka",
        ["Kimbia haraka bila kuangalia pande zote", "Vuka ukiwa unacheza mpira barabarani", "Simama katikati ya barabara ukizungumza"],
        "Kuangalia kulia, kushoto na kulia tena kwenye kivuko cha pundamilia huhakikisha hakuna gari linalokaribia.",
        "Chagua tabia inayokulinda dhidi ya ajali barabarani.", src,
        scenario="Wanafunzi wa Gredi ya 2 katika shule ya Eldoret wanatoka shuleni jioni na wanahitaji kuvuka barabara kuu.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo2, "HARD",
        "Kweli au Si kweli: Kunywa maji yaliyochemshwa na kuhifadhiwa katika chombo safi huzuia magonjwa ya tumbo.",
        True,
        "Kweli. Kuchemsha maji huua vijidudu na kuhifadhi katika chombo safi huzuia uchafuzi.",
        "Je, kuchemsha maji huua vijidudu?", src))

    items.append(make_fb(ss_id, 20, lo3, "HARD",
        "Kinyume cha neno 'furaha' ni ____.",
        ["huzuni", "Huzuni"],
        "Mtu asipokuwa na furaha, anaweza kuwa na huzuni.",
        "Neno hili huanza na herufi H.", src))

    return items


def gen_kiswahili_kusoma_01(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Ufahamu wa Hadithi Fupi."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Soma: 'Jumamosi asubuhi, Zawadi alienda shambani na baba yake kupanda mahindi.' Zawadi alienda wapi?",
        "Shambani", ["Sokoni", "Hospitalini", "Kanisani"],
        "Sentensi inasema wazi kuwa Zawadi alienda shambani.",
        "Tafuta jina la mahali katika sentensi.", src))

    items.append(make_mc(ss_id, 2, lo1, "EASY",
        "Soma: 'Jumamosi asubuhi, Zawadi alienda shambani na baba yake kupanda mahindi.' Walipanda nini?",
        "Mahindi", ["Viazi", "Mpunga", "Machungwa"],
        "Kifungu kinasema walienda kupanda mahindi.",
        "Angalia maneno ya mwisho ya sentensi.", src))

    items.append(make_mc(ss_id, 3, lo2, "EASY",
        "Soma: 'Sungura mdogo alimsaidia Kasa kuvuka mto. Kasa alimshukuru sana.' Wahusika katika hadithi hii ni akina nani?",
        "Sungura na Kasa", ["Simba na Chui", "Mbuzi na Kondoo", "Ndege na Samaki"],
        "Wahusika wawili waliotajwa ni Sungura mdogo na Kasa.",
        "Taja majina ya wanyama wawili katika hadithi.", src))

    items.append(make_mc(ss_id, 4, lo3, "EASY",
        "Soma: 'Kwanza, Halima aliamka mapema. Pili, alivaa sare ya shule. Mwisho, alikwenda shuleni.' Halima alifanya nini kwanza?",
        "Aliamka mapema", ["Alivaa sare ya shule", "Alikwenda shuleni", "Alicheza mpira"],
        "Neno 'Kwanza' linaonyesha kuwa aliamka mapema kabla ya mambo mengine.",
        "Soma mara tu baada ya neno 'Kwanza'.", src))

    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "Kwa nini mbwa wa Kamau alibweka kwa furaha?",
        "Alimwona Kamau akirudi kutoka shuleni", ["Alikuwa na njaa", "Mvua ilikuwa inanyesha", "Alipoteza mfupa wake"],
        "Hadithi inasema mbwa alibweka kwa furaha alipomwona Kamau akirudi nyumbani.",
        "Soma sentensi ya pili ya kisa hicho.", src,
        scenario="Kamau ana mbwa mdogo mweusi anayeitwa Simba huko Kiambu. Kila jioni Kamau anaporudi kutoka shuleni, Simba hubweka kwa furaha na kutikisa mkia.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo1, "EASY",
        "Kweli au Si kweli: Katika sentensi 'Mama alipika ugali na sukuma wiki', mama alipika wali.",
        False,
        "Si kweli. Sentensi inasema mama alipika ugali na sukuma wiki, si wali.",
        "Angalia chakula kilichotajwa kwenye sentensi.", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "Soma: 'Babu alimpa Otieno embe tamu.' Babu alimpa Otieno ____ tamu.",
        ["embe", "Embe"],
        "Kifungu kinasema Babu alimpa Otieno embe tamu.",
        "Ni tunda gani limetajwa?", src))

    items.append(make_fb(ss_id, 8, lo2, "EASY",
        "Watu au wanyama wanaotenda mambo katika hadithi wanaitwa ____.",
        ["wahusika", "Wahusika"],
        "Watu au wanyama katika hadithi huitwa wahusika.",
        "Neno hili huanza na 'Wa...'.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo2, "MEDIUM",
        "Soma: 'Kila siku mchwa walikusanya chakula kiangazi. Panzi alicheza tu. Mvua iliponyesha, mchwa walikuwa na chakula.' Funzo kuu la hadithi hii ni lipi?",
        "Kufanya kazi kwa bidii huleta manufaa baadaye", ["Kucheza siku nzima ni bora kuliko kufanya kazi", "Usisaidie marafiki zako", "Mvua haileti chakula"],
        "Mchwa walifanya kazi kwa bidii wakapata chakula, hivyo funzo ni umuhimu wa bidii.",
        "Tafuta maadili mazuri tunayojifunza kutoka kwa mchwa.", src))

    items.append(make_mc(ss_id, 10, lo3, "MEDIUM",
        "Soma: 'Kwanza, Fatuma aliosha mikono. Kisha alimenya ndizi. Baadaye alikula ndizi hiyo.' Ni tukio lipi lililotokea katikati?",
        "Alimenya ndizi", ["Aliosha mikono", "Alikula ndizi", "Alinunua ndizi"],
        "Mwanzo aliosha mikono, katikati alimenya ndizi, mwisho alikula.",
        "Angalia tukio linalofuata neno 'Kisha'.", src))

    items.append(make_mc(ss_id, 11, lo1, "MEDIUM",
        "Soma: 'Mvua kubwa ilinyesha mjini Kakamega. Wanafunzi walivaa makoti ya mvua na kubeba miavuli.' Wanafunzi walibeba nini?",
        "Miavuli", ["Vikapu vya maembe", "Madaftari tu", "Mipira ya kikapu"],
        "Sentensi ya pili inasema walivaa makoti ya mvua na kubeba miavuli.",
        "Angalia neno la mwisho la sentensi.", src))

    items.append(make_mc(ss_id, 12, lo2, "MEDIUM",
        "Ni funzo lipi tunalopata kutoka kwa tabia ya Wambui?",
        "Uaminifu na ukarimu ni tabia njema", ["Ficha vitu unavyookota", "Usizungumze na walimu", "Usiende uwanjani"],
        "Wambui alirudisha kalamu iliyopotea kwa mwenyewe, akionyesha uaminifu.",
        "Tabia ya kurudisha kitu cha mwingine inaitwaje?", src,
        scenario="Wambui aliokota kalamu mpya uwanjani katika shule ya Meru. Hakuiweka mfukoni; aliimpelekea mwalimu wa zamu ili imfikie mwenyewe.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo2, "MEDIUM",
        "Kweli au Si kweli: Kila hadithi nzuri ya watoto huwa na mwanzo, kati na mwisho.",
        True,
        "Kweli. Mpangilio wa hadithi una sehemu tatu: mwanzo, kati na mwisho.",
        "Kumbuka sehemu tatu kuu za hadithi.", src))

    items.append(make_fb(ss_id, 14, lo2, "MEDIUM",
        "Somo au maadili tunayojifunza baada ya kusoma hadithi huitwa ____.",
        ["funzo", "Funzo", "maadili"],
        "Funzo ni jambo jema tunalojifunza kutokana na hadithi.",
        "Neno hili huanza na herufi F.", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Oanisha kila neno la swali na jibu linalotafutwa katika ufahamu.",
        [("Nani?", "Mtu au mhusika"), ("Wapi?", "Mahali"), ("Lini?", "Wakati au siku"), ("Nini?", "Kitu au tukio")],
        "Nani=mtu, Wapi=mahali, Lini=wakati, Nini=kitu/tukio.",
        "Fikiria kila neno la swali huuliza kuhusu nini.", src))

    items.append(make_order(ss_id, 16, lo3, "MEDIUM",
        "Panga matukio ya hadithi ya kupanda mti kwa mtiririko sahihi.",
        ["Chimba shimo dogo shambani", "Weka mche wa mti ndani ya shimo", "Funika mizizi kwa udongo wenye rutuba", "Mwagilia mche maji safi"],
        "Kwanza chimba shimo, kisha weka mche, funika kwa udongo, na mwisho mwagilia maji.",
        "Fikiria hatua za kupanda mti shuleni kuanzia ya kwanza.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo2, "HARD",
        "Soma: 'Kiprop alishirikiana na dada yake kufagia uwanja. Walimaliza kazi upesi wakapata muda wa kusoma.' Kwa nini walimaliza kazi haraka?",
        "Kwa sababu walishirikiana pamoja", ["Kwa sababu uwanja ulikuwa safi tayari", "Kwa sababu hawakufagia", "Kwa sababu mvua ilinyesha"],
        "Kushirikiana (umoja) kuliwafanya wamalize kazi upesi.",
        "Ni jambo gani walilofanya pamoja lililoharakisha kazi?", src))

    items.append(make_mc(ss_id, 18, lo1, "HARD",
        "Ni tukio lipi lililotokea mwishoni mwa safari ya darasa la Gredi ya 2?",
        "Wanafunzi waliandika insha fupi kuhusu wanyama waliowaona", ["Wanafunzi walipanda basi asubuhi", "Walimuona twiga mrefu", "Walikula chakula cha mchana bustanini"],
        "Kulingana na mtiririko wa kisa, kuandika insha fupi ndilo jambo la mwisho walilofanya.",
        "Soma sentensi ya mwisho ya kisa kwa makini.", src,
        scenario="Asubuhi, darasa la Gredi ya 2 lilipanda basi kwenda Mbuga ya Nairobi. Huko waliwaona twiga na simba, kisha wakala chakula cha mchana. Waliporudi shuleni, waliandika insha fupi kuhusu wanyama waliowaona.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo3, "HARD",
        "Kweli au Si kweli: Katika hadithi, ni sawa kuanza kusimulia mwisho kabla ya mwanzo unapotaka mtiririko sahihi.",
        False,
        "Si kweli. Mtiririko sahihi hufuata mpangilio wa matukio: mwanzo, kati, kisha mwisho.",
        "Je, mtiririko sahihi huanzia mwisho au mwanzo?", src))

    items.append(make_fb(ss_id, 20, lo1, "HARD",
        "Soma: 'Ng'ombe wa Mzee Mwangi hutoa maziwa mengi kila asubuhi.' Ng'ombe huyo hutoa ____ mengi.",
        ["maziwa", "Maziwa"],
        "Kifungu kinasema ng'ombe hutoa maziwa mengi kila asubuhi.",
        "Ni kinywaji gani cheupe tunachopata kutoka kwa ng'ombe?", src))

    return items


def gen_kiswahili_kusoma_02(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Methali Rahisi na Vitendawili."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Kitendawili! Tega: 'Nyumba yangu haina mlango.' Jibu lake ni nini?",
        "Yai", ["Nyumba ya matope", "Gari", "Kikapu"],
        "Yai limefungwa pande zote na halina mlango, ndilo jibu la kitendawili hiki maarufu.",
        "Kitu cheupe kinachotagwa na kuku na hakina mlango.", src))

    items.append(make_mc(ss_id, 2, lo2, "EASY",
        "Kamilisha methali hii: 'Haraka haraka haina ____.'",
        "baraka", ["kazi", "maji", "shule"],
        "Methali ni 'Haraka haraka haina baraka', ikifunza kutofanya mambo kwa pupa.",
        "Neno hili lina maana ya neema au mafanikio mema.", src))

    items.append(make_mc(ss_id, 3, lo3, "EASY",
        "Siku ya kwanza ya wiki ya shule kwa Kiswahili ni ipi?",
        "Jumatatu", ["Jumapili", "Ijumaa", "Alhamisi"],
        "Jumatatu ndiyo siku ya kwanza ya masomo shuleni kila wiki.",
        "Inafuata baada ya Jumapili.", src))

    items.append(make_mc(ss_id, 4, lo3, "EASY",
        "Nambari 10 huandikwaje kwa maneno ya Kiswahili?",
        "Kumi", ["Tisa", "Tano", "Ishirini"],
        "Nambari 10 kwa Kiswahili ni 'kumi'.",
        "Hesabu: moja, mbili, ..., nane, tisa, ____.", src))

    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "Jibu la kitendawili alichotoa Babu ni lipi?",
        "Kivuli", ["Mti", "Mto", "Jiwe"],
        "Kivuli chako hukufuata kila mahali unapoenda juani na huwezi kukishika.",
        "Kitu gani cheusi hukufuata unapotembea juani?", src,
        scenario="Jioni huko Machakos, Babu alimtega mjukuu wake kitendawili: 'Rafiki yangu hunifuata kila niendako lakini siwezi kumshika.'",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo3, "EASY",
        "Kweli au Si kweli: Mwaka mmoja una miezi kumi na miwili (12).",
        True,
        "Kweli. Mwaka una miezi 12 kuanzia Januari hadi Desemba.",
        "Hesabu miezi kutoka Januari hadi Desemba.", src))

    items.append(make_fb(ss_id, 7, lo2, "EASY",
        "Kamilisha methali: 'Umoja ni ____, utengano ni udhaifu.'",
        ["nguvu", "Nguvu"],
        "'Umoja ni nguvu, utengano ni udhaifu' inafundisha umuhimu wa kushirikiana.",
        "Tunaposhirikiana tunapata ____.", src))

    items.append(make_fb(ss_id, 8, lo3, "EASY",
        "Siku inayofuata baada ya Alhamisi ni ____.",
        ["Ijumaa", "ijumaa"],
        "Siku za wiki ni Jumatatu, Jumanne, Jumatano, Alhamisi, Ijumaa, Jumamosi, Jumapili.",
        "Ni siku ya tano ya shule kabla ya wikendi.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo1, "MEDIUM",
        "Kitendawili! Tega: 'Kuku wangu katagia mibani.' Jibu ni nini?",
        "Nanasi", ["Embe", "Ndizi", "Papai"],
        "Nanasi lina majani yenye miiba midogo midogo kulizunguka kama miba.",
        "Ni tunda gani kubwa la njano lenye magamba na miiba?", src))

    items.append(make_mc(ss_id, 10, lo2, "MEDIUM",
        "Methali 'Asiyefunzwa na mamaye hufunzwa na ulimwengu' inatufunza nini?",
        "Tusikilize ushauri wa wazazi na walimu mapema", ["Tusimsikilize mtu yeyote", "Tusisome shuleni", "Tucheze tu nyumbani"],
        "Mtoto anayekataa mafunzo mazuri ya wazazi hupata shida baadaye maishani.",
        "Fikiria maana ya kusikiliza mafunzo ya wazazi.", src))

    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "Mwezi wa kumi na mbili (wa mwisho) katika mwaka ni upi?",
        "Desemba", ["Januari", "Agosti", "Oktoba"],
        "Desemba ni mwezi wa 12 na wa mwisho wa mwaka, ambapo Kenya husherehekea Siku ya Jamhuri.",
        "Ni mwezi wa sikukuu ya Jamhuri na Krismasi.", src))

    items.append(make_mc(ss_id, 12, lo2, "MEDIUM",
        "Ni methali ipi inayofaa zaidi kwa kisa cha darasa la Gredi ya 2?",
        "Umoja ni nguvu", ["Haraka haraka haina baraka", "Akiba haiozi", "Mtoto umleavyo ndivyo akuavyo"],
        "Walishirikiana wote wakamaliza kazi haraka, jambo linaloonyesha 'Umoja ni nguvu'.",
        "Methali ipi inahusu kushirikiana pamoja?", src,
        scenario="Wanafunzi wote wa Gredi ya 2 huko Embu walishirikiana kupanda maua shuleni. Kwa kuwa walisaidiana, walimaliza kazi nzuri kwa muda mfupi.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo1, "MEDIUM",
        "Kweli au Si kweli: Jibu la kitendawili 'Askari wangu wamevaa kofia nyekundu' ni njiti za kiberiti.",
        True,
        "Kweli. Njiti za kiberiti huwa na vichwa vyekundu vinavyofanana na kofia nyekundu.",
        "Angalia rangi ya kichwa cha njiti ya kiberiti.", src))

    items.append(make_fb(ss_id, 14, lo3, "MEDIUM",
        "Nambari 20 kwa maneno ya Kiswahili ni ____.",
        ["ishirini", "Ishirini"],
        "10 ni kumi, na 20 ni ishirini.",
        "Neno hili huanza na herufi I.", src))

    items.append(make_match(ss_id, 15, lo3, "MEDIUM",
        "Oanisha kila nambari na jina lake kwa Kiswahili.",
        [("7", "Saba"), ("15", "Kumi na tano"), ("30", "Thelathini"), ("50", "Hamsini")],
        "7=Saba, 15=Kumi na tano, 30=Thelathini, 50=Hamsini.",
        "Soma kila nambari kwa Kiswahili.", src))

    items.append(make_order(ss_id, 16, lo3, "MEDIUM",
        "Panga siku hizi za wiki kuanzia ya mapema zaidi hadi ya baadaye.",
        ["Jumatatu", "Jumatano", "Ijumaa", "Jumapili"],
        "Mpangilio wa wiki: Jumatatu, (Jumanne), Jumatano, (Alhamisi), Ijumaa, (Jumamosi), Jumapili.",
        "Anza na siku ya kwanza ya shule (Jumatatu).", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo2, "HARD",
        "Methali 'Haba na haba hujaza kibaba' inahimiza tabia gani nzuri?",
        "Kuweka akiba kidogo kidogo au kufanya bidii kila siku", ["Kutumia pesa zote mara moja", "Kukata tamaa haraka", "Kudharau vitu vidogo"],
        "Kukusanya au kufanya kidogo kidogo kila siku hatimaye huleta matokeo makubwa.",
        "Fikiria kuweka akiba ya sarafu kila wiki hadi kibubu kijae.", src))

    items.append(make_mc(ss_id, 18, lo1, "HARD",
        "Jibu la kitendawili alichosema mwalimu ni lipi?",
        "Meno", ["Vidole", "Macho", "Masikio"],
        "Meno ni meupe na hukaa kwa safu ndani ya mdomo (pango) kama askari weupe.",
        "Kitu gani cheupe kilichopangwa ndani ya mdomo?", src,
        scenario="Wakati wa kipindi cha Kiswahili mjini Kisii, mwalimu alisema kitendawili: 'Askari wangu weupe wamejipanga ndani ya pango.'",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo3, "HARD",
        "Kweli au Si kweli: Mwezi wa Juni unakuja kabla ya mwezi wa Mei.",
        False,
        "Si kweli. Mei ni mwezi wa 5 na Juni ni mwezi wa 6, hivyo Mei hutangulia Juni.",
        "Hesabu miezi: Aprili, Mei, Juni...", src))

    items.append(make_fb(ss_id, 20, lo2, "HARD",
        "Kamilisha methali hii fupi: 'Mtoto umleavyo ndivyo ____.'",
        ["akuavyo", "Akuavyo"],
        "'Mtoto umleavyo ndivyo akuavyo' inamaanisha malezi mema hujenga tabia njema.",
        "Neno hili linatokana na 'kukua'.", src))

    return items


def gen_kiswahili_sk_01(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Ngeli Rahisi na Umoja/Wingi."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Wingi wa neno 'mtoto' (ngeli ya A-WA) ni upi?",
        "watoto", ["mitoto", "vitoto", "matoto"],
        "Katika ngeli ya A-WA, 'mtoto' katika wingi huwa 'watoto'.",
        "M- hubadilika kuwa WA- kwa watu.", src))

    items.append(make_mc(ss_id, 2, lo1, "EASY",
        "Wingi wa neno 'kitabu' (ngeli ya KI-VI) ni upi?",
        "vitabu", ["watabu", "mitabu", "matabu"],
        "Katika ngeli ya KI-VI, kiambishi KI- hubadilika kuwa VI-: kitabu -> vitabu.",
        "Kwenye neno 'kitabu', badilisha kiambishi 'ki-' kuwa 'vi-'.", src))

    items.append(make_mc(ss_id, 3, lo1, "EASY",
        "Wingi wa neno 'mti' (ngeli ya M-MI) ni upi?",
        "miti", ["wati", "viti", "mati"],
        "Katika ngeli ya M-MI, 'mti' katika wingi ni 'miti'.",
        "Miti mingi shuleni: badilisha 'm-' kuwa 'mi-'.", src))

    items.append(make_mc(ss_id, 4, lo3, "EASY",
        "Chagua kihusishi sahihi: 'Kikombe kiko ____ meza.' (kimewekwa juu)",
        "juu ya", ["chini ya", "ndani ya", "nyuma ya"],
        "'Juu ya' hutumika kitu kinapokuwa juu ya sehemu nyingine.",
        "Kikombe kimewekwa juu ya meza.", src))

    items.append(make_mc(ss_id, 5, lo2, "EASY",
        "Chagua kivumishi sahihi kukamilisha sentensi: 'Neema ana sare ____ ya shule.'",
        "mpya", ["mpira", "kula", "soko"],
        "'Mpya' ni kivumishi kinachoelezea hali ya sare.",
        "Kivumishi huelezea jina (nomino) kama rangi, ukubwa au hali.", src,
        scenario="Kabla ya muhula mpya kuanza mjini Nakuru, mama alimnunulia Neema sare ambayo haijawahi kuvaliwa.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo1, "EASY",
        "Kweli au Si kweli: Wingi wa 'kiti' ni 'viti'.",
        True,
        "Kweli. 'Kiti' kiko katika ngeli ya KI-VI, hivyo wingi wake ni 'viti'.",
        "Kwenye neno 'kiti', badilisha kiambishi 'ki-' kuwa 'vi-'.", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "Umoja: mwalimu. Wingi: ____.",
        ["walimu", "Walimu"],
        "Katika ngeli ya A-WA, wingi wa 'mwalimu' ni 'walimu'.",
        "Shuleni kuna mwalimu mmoja na ____ wengi.", src))

    items.append(make_fb(ss_id, 8, lo3, "EASY",
        "Paka amelala ____ ya kitanda (sehemu ya chini).",
        ["chini", "Chini"],
        "'Chini ya' ni kihusishi cha mahali kinachoonyesha chini ya kitu.",
        "Kinyume cha 'juu ya' ni ____ ya.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo1, "MEDIUM",
        "Andika sentensi hii katika wingi: 'Mwanafunzi anasoma kitabu.'",
        "Wanafunzi wanasoma vitabu.", ["Wanafunzi anasoma kitabu.", "Mwanafunzi wanasoma vitabu.", "Mianafunzi wanasoma vitabu."],
        "Mwanafunzi -> Wanafunzi, anasoma -> wanasoma, kitabu -> vitabu.",
        "Badilisha jina la mtu, kitenzi, na kitu vyote viwe wingi.", src))

    items.append(make_mc(ss_id, 10, lo2, "MEDIUM",
        "Chagua kivumishi kinachopatana na ngeli ya KI-VI: 'Kikapu ____ kimejaa matunda.'",
        "kikubwa", ["mkubwa", "wakubwa", "mikubwa"],
        "'Kikapu' kiko katika ngeli ya KI-VI (umoja), hivyo kivumishi chake ni 'kikubwa'.",
        "Angalia kiambishi 'ki-' mwanzoni mwa 'kikapu'.", src))

    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "Kalamu zimehifadhiwa ____ mkoba wa shule.",
        "ndani ya", ["juu ya", "nje ya", "kando ya"],
        "'Ndani ya' huonyesha kuwa vitu vimewekwa ndani ya chombo au mfuko.",
        "Kalamu huwa wapi kwenye mkoba?", src))

    items.append(make_mc(ss_id, 12, lo1, "MEDIUM",
        "Wingi sahihi wa 'mgomba mrefu' katika shamba la Meru ni upi?",
        "migomba mirefu", ["wagomba warefu", "vigomba virefu", "magomba marefu"],
        "'Mgomba' uko katika ngeli ya M-MI, hivyo wingi wake ni 'migomba mirefu'.",
        "Badilisha 'm-' kuwa 'mi-' kwenye nomino na kivumishi.", src,
        scenario="Babu yake Kendi ana mgomba mrefu sana katika shamba lake huko Meru, na sasa anapanda mingine mingi.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo1, "MEDIUM",
        "Kweli au Si kweli: Katika ngeli ya KI-VI, wingi wa 'kiatu' ni 'viatu'.",
        True,
        "Kweli. 'Kiatu' ni cha ngeli ya KI-VI, na wingi wake ni 'viatu'.",
        "Tunavaa ____ viwili miguuni.", src))

    items.append(make_fb(ss_id, 14, lo1, "MEDIUM",
        "Umoja: mlango. Wingi: ____.",
        ["milango", "Milango"],
        "'Mlango' (ngeli ya M-MI) katika wingi ni 'milango'.",
        "Badilisha 'm-' kuwa 'mi-'.", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Oanisha kila neno la umoja na wingi wake sahihi.",
        [("Mkulima", "Wakulima"), ("Kijiko", "Vijiko"), ("Mfuko", "Mifuko"), ("Mnyama", "Wanyama")],
        "Mkulima->Wakulima, Kijiko->Vijiko, Mfuko->Mifuko, Mnyama->Wanyama.",
        "Tofautisha ngeli za A-WA, KI-VI na M-MI.", src))

    items.append(make_order(ss_id, 16, lo2, "MEDIUM",
        "Panga maneno haya kuunda sentensi sahihi yenye kivumishi.",
        ["Mtoto", "mzuri", "anapenda", "kusoma."],
        "'Mtoto mzuri anapenda kusoma.' huweka kivumishi 'mzuri' mara baada ya nomino 'Mtoto'.",
        "Anza na 'Mtoto', kisha kivumishi chake.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo1, "HARD",
        "Badilisha sentensi hii kutoka wingi kwenda umoja: 'Vijana warefu wanapanda miti.'",
        "Kijana mrefu anapanda mti.", ["Mjana mrefu anapanda mti.", "Kijana warefu anapanda miti.", "Vijana mrefu anapanda mti."],
        "Vijana -> Kijana, warefu -> mrefu (A-WA), wanapanda -> anapanda, miti -> mti.",
        "Kumbuka 'kijana' ni mtu (ngeli ya A-WA) ijapokuwa huanza na ki-.", src))

    items.append(make_mc(ss_id, 18, lo3, "HARD",
        "Chagua sentensi inayotumia vihusishi viwili vya mahali kwa usahihi.",
        "Mpira uko chini ya kiti na kitabu kiko juu ya meza.",
        ["Mpira uko juu ya chini ya kiti.", "Kitabu kiko ndani ya juu ya meza.", "Mpira uko meza ya chini."],
        "'Chini ya kiti' na 'juu ya meza' zimetumika kwa ufasaha na usahihi.",
        "Soma kwa makini uone sentensi iliyo wazi na sahihi.", src,
        scenario="Mwalimu aliuliza darasa la Gredi ya 2 huko Mombasa lieleze mahali ambapo mpira na kitabu vilikuwa darasani.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo2, "HARD",
        "Kweli au Si kweli: Katika sentensi 'Miti mizuri inatoa kivuli', neno 'mizuri' ni kivumishi.",
        True,
        "Kweli. 'Mizuri' inaelezea ubora wa nomino 'miti', hivyo ni kivumishi.",
        "Je, 'mizuri' inaelezea sifa ya miti?", src))

    items.append(make_fb(ss_id, 20, lo1, "HARD",
        "Andika umoja wa 'vikombe vipya': ____ kipya.",
        ["kikombe", "Kikombe"],
        "Wingi 'vikombe' katika umoja ni 'kikombe'.",
        "Badilisha 'vi-' kuwa 'ki-'.", src))

    return items


def gen_kiswahili_sk_02(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Nyakati Rahisi (Uliopita, Uliopo, Ujao)."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Kiambishi cha wakati uliopo (sasa) katika kitenzi 'anasoma' ni kipi?",
        "-na-", ["-li-", "-ta-", "-wa-"],
        "Kiambishi '-na-' huonyesha wakati uliopo (kitendo kinachofanyika sasa).",
        "Angalia silabi iliyo katikati ya 'a-na-soma'.", src))

    items.append(make_mc(ss_id, 2, lo1, "EASY",
        "Kiambishi '-li-' katika neno 'alicheza' huonyesha wakati gani?",
        "Wakati uliopita", ["Wakati uliopo", "Wakati ujao", "Wakati wote"],
        "Kiambishi '-li-' huonyesha wakati uliopita (kitendo kilichokwisha kufanyika).",
        "Jana alicheza — ni wakati uliopita.", src))

    items.append(make_mc(ss_id, 3, lo1, "EASY",
        "Kiambishi '-ta-' katika neno 'atasafiri' huonyesha wakati gani?",
        "Wakati ujao", ["Wakati uliopita", "Wakati uliopo", "Wakati uliokwisha"],
        "Kiambishi '-ta-' huonyesha wakati ujao (kitendo kitakachofanyika baadaye).",
        "Kesho atasafiri — ni wakati ujao.", src))

    items.append(make_mc(ss_id, 4, lo3, "EASY",
        "Alama gani ya uakifishi huwekwa mwishoni mwa swali kama 'Unaitwa nani___'?",
        "Alama ya kiulizi (?)", ["Nukta (.)", "Mkato (,)", "Alama ya mshangao (!)"],
        "Kila sentensi ya swali huishia na alama ya kiulizi (?).",
        "Sentensi hii inauliza swali.", src))

    items.append(make_mc(ss_id, 5, lo2, "EASY",
        "Chagua kitenzi sahihi kukamilisha sentensi: 'Jana, Musa ____ mpira na marafiki zake.'",
        "alicheza", ["anacheza", "atacheza", "hucheza"],
        "Neno 'Jana' linaonyesha wakati uliopita, hivyo tunatumia '-li-' (alicheza).",
        "Jana ni wakati uliopita; tumia kiambishi -li-.", src,
        scenario="Jana jioni katika uwanja wa shule ya Kisumu, Musa na marafiki zake walifurahia mchezo wa mpira.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo3, "EASY",
        "Kweli au Si kweli: Sentensi ya kawaida (taarifa) huishia na nukta (.).",
        True,
        "Kweli. Sentensi ya taarifa huanza kwa herufi kubwa na kuishia na nukta (.).",
        "Angalia mwisho wa sentensi hii.", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "Kesho, baba a____enda kazini mapema (jaza kiambishi cha wakati ujao).",
        ["ta", "-ta-"],
        "'Kesho' huonyesha wakati ujao, kwa hivyo tunajaza 'ta' -> 'ataenda'.",
        "Kiambishi cha wakati ujao ni herufi mbili: t-a.", src))

    items.append(make_fb(ss_id, 8, lo2, "EASY",
        "Badilisha kwenda wakati uliopita: 'Mama anapika' -> 'Mama a____pika.'",
        ["li", "-li-"],
        "Tunabadilisha '-na-' kuwa '-li-' kupata 'alipika'.",
        "Kiambishi cha wakati uliopita ni l-i.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo2, "MEDIUM",
        "Badilisha sentensi hii iwe katika wakati uliopita: 'Wanafunzi wanaimba wimbo wa taifa.'",
        "Wanafunzi waliimba wimbo wa taifa.", ["Wanafunzi wataimba wimbo wa taifa.", "Wanafunzi huimba wimbo wa taifa.", "Wanafunzi waimba wimbo wa taifa."],
        "Kiambishi '-na-' hubadilika kuwa '-li-' katika wakati uliopita: wanaimba -> waliimba.",
        "Badilisha 'na' kuwa 'li'.", src))

    items.append(make_mc(ss_id, 10, lo2, "MEDIUM",
        "Badilisha sentensi hii iwe katika wakati uliopo: 'Amina aliandika barua.'",
        "Amina anaandika barua.", ["Amina ataandika barua.", "Amina aliandikaga barua.", "Amina andika barua."],
        "Wakati uliopo hutumia '-na-': aliandika -> anaandika.",
        "Badilisha '-li-' kuwa '-na-'.", src))

    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "Ni sentensi ipi iliyoandikwa kwa uakifishi na herufi kubwa kwa usahihi?",
        "Jumamosi tutaenda Nakuru.", ["jumamosi tutaenda nakuru!", "Jumamosi tutaenda nakuru?", "jumamosi Tutaenda Nakuru,"],
        "Sentensi huanza kwa herufi kubwa 'J', jina la mji 'Nakuru' lina herufi kubwa 'N', na inaishia na nukta.",
        "Angalia herufi kubwa mwanzoni, jina la mji, na nukta.", src))

    items.append(make_mc(ss_id, 12, lo1, "MEDIUM",
        "Ni sentensi ipi inayoonyesha jambo litakalofanyika kesho (wakati ujao)?",
        "Sisi tutapanda miti shuleni kesho.", ["Sisi tulipanda miti shuleni jana.", "Sisi tunapanda miti shuleni sasa.", "Sisi hupanda miti kila mwezi."],
        "Kiambishi '-ta-' katika 'tutapanda' na neno 'kesho' vinaonyesha wakati ujao.",
        "Tafuta kitenzi chenye kiambishi '-ta-'.", src,
        scenario="Mwalimu wa mazingira mjini Nyeri amepanga zoezi la upanzi wa miti kwa wanafunzi wa Gredi ya 2 siku ya kesho.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo1, "MEDIUM",
        "Kweli au Si kweli: Sentensi 'Mimi ninakunywa maji' iko katika wakati ujao.",
        False,
        "Si kweli. Ina kiambishi '-na-', kwa hivyo iko katika wakati uliopo (sasa).",
        "Angalia kiambishi kilicho katika 'ni-na-kunywa'.", src))

    items.append(make_fb(ss_id, 14, lo2, "MEDIUM",
        "Badilisha kwenda wakati uliopita: 'Sisi tunafagia darasa' -> 'Sisi ____ darasa.'",
        ["tulifagia", "Tulifagia"],
        "Tunabadilisha '-na-' kuwa '-li-': tunafagia -> tulifagia.",
        "Anza na 'tuli...'.", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Oanisha kila kitenzi na wakati wake sahihi.",
        [("Alisoma", "Wakati uliopita (-li-)"), ("Anasoma", "Wakati uliopo (-na-)"), ("Atasoma", "Wakati ujao (-ta-)")],
        "-li- ni uliopita, -na- ni uliopo, -ta- ni ujao.",
        "Angalia kiambishi cha wakati katikati ya kila kitenzi.", src))

    items.append(make_order(ss_id, 16, lo1, "MEDIUM",
        "Panga nyakati hizi kuanzia kilichopita (jana), kilichopo (leo sasa), hadi kijacho (kesho).",
        ["Jana nilisoma hadithi", "Sasa ninasoma hadithi", "Kesho nitasoma hadithi"],
        "Mpangilio wa nyakati ni: uliopita (-li-), uliopo (-na-), kisha ujao (-ta-).",
        "Anza na 'Jana', kisha 'Sasa', na maliza na 'Kesho'.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo3, "HARD",
        "Chagua sentensi yenye alama ya mshangao (!) iliyotumika kwa usahihi.",
        "Loo! Nyoka mkubwa amepita hapa!", ["Loo. Nyoka mkubwa amepita hapa?", "Je! Unakwenda wapi.", "Jina langu ni Ali!"],
        "Alama ya mshangao (!) hutumika kuonyesha hisia kali kama mshangao, woga au furaha nyingi.",
        "Tafuta sentensi inayoonyesha mshangao au hofu.", src))

    items.append(make_mc(ss_id, 18, lo2, "HARD",
        "Badilisha sentensi zote mbili kwenda wakati uliopita: 'Wanjiku anafua nguo na kaka yake anafagia.'",
        "Wanjiku alifua nguo na kaka yake alifagia.",
        ["Wanjiku atafua nguo na kaka yake atafagia.", "Wanjiku alifua nguo na kaka yake anafagia.", "Wanjiku anafua nguo na kaka yake alifagia."],
        "Vitenzi vyote viwili vinabadilika kutoka '-na-' kuwa '-li-': alifua na alifagia.",
        "Hakikisha vitenzi VYOTE viwili vimebadilishwa kuwa '-li-'.", src,
        scenario="Jumamosi iliyopita huko Kiambu, Wanjiku na kaka yake walisaidia kazi za nyumbani.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo3, "HARD",
        "Kweli au Si kweli: Majina ya watu na miji kama 'Fatuma' na 'Mombasa' yanapaswa kuanza kwa herufi kubwa hata yakiwa katikati ya sentensi.",
        True,
        "Kweli. Nomino za pekee (majina ya watu, miji na siku) huanza kwa herufi kubwa popote katika sentensi.",
        "Kumbuka sheria ya herufi kubwa kwa majina ya watu na miji.", src))

    items.append(make_fb(ss_id, 20, lo2, "HARD",
        "Jaza wakati ujao: 'Mwaka ujao, mimi ____ (soma) katika Gredi ya 3.'",
        ["nitasoma", "Nitasoma"],
        "Kwa nafsi ya kwanza umoja (mimi) na wakati ujao (-ta-), tunapata 'nitasoma'.",
        "Unganisha 'ni-' + 'ta-' + 'soma'.", src))

    return items


# ============================================================================
# SUBJECT 4: ENVIRONMENTAL ACTIVITIES (6 sub-strands, 120 questions)
# Type mix per sub-strand (20): 8 MC, 3 SCENARIO, 3 TF, 4 FILL_BLANK, 1 MATCHING, 1 ORDERING
# Difficulty per sub-strand (20): 8 EASY, 8 MEDIUM, 4 HARD
# ============================================================================

def gen_env_social_01(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Our Community, Leadership and Cultural Diversity."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Where do people in our community go when they are sick and need medicine?",
        "Hospital or dispensary", ["Market stall", "Bus park", "Bakery"],
        "Hospitals and dispensaries are community facilities that provide medical care.",
        "Which place has doctors and nurses?", src))

    items.append(make_mc(ss_id, 2, lo1, "EASY",
        "Where do families go to buy fresh vegetables, fruits, and grains in a Kenyan town?",
        "Market", ["Chief's office", "Police station", "Library"],
        "A community market is where farmers and traders sell fresh food and household goods.",
        "Think of where Mama buys tomatoes and sukuma wiki.", src))

    items.append(make_mc(ss_id, 3, lo2, "EASY",
        "How should we treat classmates who come from different Kenyan communities or speak different home languages?",
        "With kindness and respect", ["By laughing at their language", "By refusing to play with them", "By ignoring them"],
        "Respecting cultural diversity builds peace and friendship in school and Kenya.",
        "Good citizens respect everyone's culture.", src))

    items.append(make_mc(ss_id, 4, lo3, "EASY",
        "Which of these is a good way for neighbours to cooperate in a Kenyan estate or village?",
        "Cleaning shared paths and drainage trenches together", ["Dumping rubbish outside a neighbour's gate", "Playing loud music at midnight", "Breaking street lights"],
        "Working together to keep shared spaces clean keeps the whole neighbourhood safe and healthy.",
        "Look for an action that helps everyone in the neighbourhood.", src))

    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "Which community facility should Baba Otieno visit for help with a local dispute?",
        "Chief's office", ["Primary school", "Hardware shop", "Posho mill"],
        "The local chief's office helps maintain peace, solve community disputes, and share public announcements.",
        "Which local government leader helps keep peace in a location?", src,
        scenario="Two neighbours in Kisumu disagree about the boundary fence between their plots and want a peaceful local leader to help.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo2, "EASY",
        "True or False: Following shared community rules, like not littering, helps everyone live happily.",
        True,
        "True. Shared rules keep our schools, markets, and roads clean and safe for all.",
        "Do community rules protect everyone?", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "A community building where children go every weekday to learn is a ____.",
        ["school", "School"],
        "Schools are key community facilities for learning.",
        "Where do you attend Grade 2 classes?", src))

    items.append(make_fb(ss_id, 8, lo3, "EASY",
        "The people who live in the houses next to our home are our ____.",
        ["neighbours", "neighbors", "Neighbours", "Neighbors"],
        "Neighbours live near us and help one another in times of need.",
        "It starts with the letter N.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo2, "MEDIUM",
        "Why is it important to celebrate Kenya's cultural diversity?",
        "We learn from one another's songs, foods, and traditions while living in unity",
        ["So only one culture is allowed", "To make people argue", "So nobody shares traditions"],
        "Kenya has rich communities whose dances, foods, and languages make our nation stronger when respected.",
        "Think about how different traditions enrich our country.", src))

    items.append(make_mc(ss_id, 10, lo3, "MEDIUM",
        "What does the Kenyan spirit of 'Harambee' encourage neighbours to do?",
        "Pull together to help one another build the community",
        ["Work alone and never share", "Ignore people in need", "Leave litter on the road"],
        "'Harambee' means pulling together — cooperating to build schools, clean water points, or help a family.",
        "Think of the motto written on the Kenyan Coat of Arms.", src))

    items.append(make_mc(ss_id, 11, lo1, "MEDIUM",
        "Who leads a primary school and ensures teachers and pupils follow school rules?",
        "Headteacher", ["Shopkeeper", "Bus conductor", "Watchman"],
        "The headteacher is the leader responsible for running the school.",
        "Who heads the school?", src))

    items.append(make_mc(ss_id, 12, lo3, "MEDIUM",
        "What is the safest thing the pupils should do when they see a broken live electricity wire near the school gate?",
        "Stay far away and report it immediately to a teacher or parent",
        ["Touch the wire with a stick", "Walk right over the wire", "Ignore it and keep playing nearby"],
        "Reporting hazards to adults keeps every neighbour and child safe.",
        "Never touch a fallen wire; alert a responsible adult.", src,
        scenario="After heavy wind in Nyeri, Grade 2 pupils notice a snapped power wire hanging near the footpath outside their estate.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo1, "MEDIUM",
        "True or False: A police station is a community facility that helps keep law, order, and safety.",
        True,
        "True. Police officers protect citizens and help keep communities safe.",
        "Think about what police officers do for safety.", src))

    items.append(make_fb(ss_id, 14, lo2, "MEDIUM",
        "Respecting people from all communities helps keep ____ in Kenya.",
        ["peace", "Peace", "unity", "Unity"],
        "Respecting diversity promotes peace and unity across the country.",
        "A five-letter word starting with P (or U).", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Match each community facility to the main service it provides.",
        [("Hospital", "Treating sick people"), ("Market", "Buying and selling food"), ("School", "Educating children"), ("Chief's office", "Local leadership and peace")],
        "Hospital->Treating sick, Market->Food trading, School->Education, Chief's office->Local leadership.",
        "Connect each place to what happens there.", src))

    items.append(make_order(ss_id, 16, lo3, "MEDIUM",
        "Put these steps for a community clean-up day in the best order.",
        ["Meet with neighbours and share gloves and brooms", "Collect litter and clear blocked drains", "Place collected waste into proper bins", "Wash hands thoroughly with soap and water"],
        "Prepare tools first, clean up, dispose of waste properly, and wash hands afterwards.",
        "Start with gathering tools and end with washing hands.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo2, "HARD",
        "A new pupil from Turkana joins your Grade 2 class in Nakuru and feels shy. What is the best way to show respect?",
        "Welcome them warmly, invite them to play, and learn their name",
        ["Make fun of their accent", "Tell them to sit alone at the back", "Only talk to old friends"],
        "Welcoming a new classmate warmly shows kindness, inclusion, and respect for diversity.",
        "Think how you would want to be treated on your first day at a new school.", src))

    items.append(make_mc(ss_id, 18, lo3, "HARD",
        "How does Nyumba Kumi (neighbours knowing one another) help keep a community safe?",
        "Neighbours look out for each other and quickly notice or report strangers causing danger",
        ["Neighbours never speak to each other", "Children are allowed to roam alone at night", "Doors are left unlocked all day"],
        "When neighbours know and care for each other, they cooperate to keep homes and children safe.",
        "Think about how knowing your neighbours improves security.", src,
        scenario="Residents along a street in Machakos meet once a month to know each other's families and agree on keeping street lights working.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo1, "HARD",
        "True or False: Community facilities like public roads and boreholes belong only to one family, so others should not use them.",
        False,
        "False. Community facilities are shared by everyone, and everyone must help care for them.",
        "Who owns and shares public community facilities?", src))

    items.append(make_fb(ss_id, 20, lo2, "HARD",
        "Traditional songs, dances, languages, and foods shared by a community are part of its ____.",
        ["culture", "Culture"],
        "Culture includes a community's traditions, language, music, and food.",
        "It starts with the letter C.", src))

    return items


def gen_env_social_02(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Nutrition, Hygiene and Disease Prevention."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Which group of foods gives our bodies energy to run, play, and learn?",
        "Energy-giving foods (like ugali, rice, and potatoes)", ["Only salt and water", "Plastic wrappers", "Stones"],
        "Energy-giving foods such as ugali, chapati, rice, and sweet potatoes fuel our bodies.",
        "Which Kenyan staple foods give us strength to play?", src))

    items.append(make_mc(ss_id, 2, lo1, "EASY",
        "Which of these is a body-building food that helps children grow strong?",
        "Beans and eggs", ["Plain sugar", "Cooking oil only", "Soda"],
        "Beans, eggs, milk, fish, and meat are body-building foods (proteins).",
        "Look for foods that help muscles and bones grow.", src))

    items.append(make_mc(ss_id, 3, lo2, "EASY",
        "What is the best way to make river or borehole water safe for drinking at home?",
        "Boil it and store it in a clean covered container", ["Leave it open in the sun for 2 minutes", "Pour sugar into it", "Drink it straight away"],
        "Boiling water kills harmful germs that cause stomach diseases.",
        "Heat kills germs in water.", src))

    items.append(make_mc(ss_id, 4, lo3, "EASY",
        "Sleeping under a treated mosquito net every night helps prevent which illness?",
        "Malaria", ["Toothache", "Broken arm", "Sunburn"],
        "Mosquitoes spread malaria when they bite at night; a treated net blocks them.",
        "Which disease is spread by mosquito bites?", src))

    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "Which food on Chebet's plate is a protective food?",
        "Sukuma wiki and mango", ["Ugali", "Beans", "Plain rice"],
        "Fruits and vegetables like sukuma wiki and mangoes are protective foods rich in vitamins.",
        "Protective foods are fruits and vegetables.", src,
        scenario="For lunch in Kericho, Chebet eats ugali, beans, cooked sukuma wiki, and a ripe mango.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo3, "EASY",
        "True or False: Washing hands with soap and clean water before eating helps prevent diarrhoea.",
        True,
        "True. Soap and clean water remove germs from our hands before we touch food.",
        "Think of why we wash hands before meals.", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "Fruits and vegetables are called ____ foods because they protect us from illnesses.",
        ["protective", "Protective"],
        "Protective foods give vitamins and minerals that protect the body.",
        "The word comes from 'protect'.", src))

    items.append(make_fb(ss_id, 8, lo2, "EASY",
        "We ____ drinking water to kill tiny germs before storing it safely.",
        ["boil", "Boil", "treat", "Treat"],
        "Boiling or treating water makes it safe to drink.",
        "Heating water until bubbles rise is called ____ing.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo1, "MEDIUM",
        "Which meal is a balanced Kenyan meal containing energy-giving, body-building, and protective foods?",
        "Ugali, fish, and sukuma wiki", ["Ugali, rice, and bread", "Soda and biscuits only", "Potatoes and chapati only"],
        "Ugali gives energy, fish builds the body, and sukuma wiki protects against disease.",
        "Check that all three food groups are present.", src))

    items.append(make_mc(ss_id, 10, lo3, "MEDIUM",
        "Why should families clear stagnant water and tall bushes around their homes?",
        "To stop mosquitoes from breeding and spreading malaria", ["To attract more flies", "To make the yard muddy", "To waste time"],
        "Mosquitoes lay eggs in stagnant water and hide in tall bushes.",
        "Where do mosquitoes breed?", src))

    items.append(make_mc(ss_id, 11, lo2, "MEDIUM",
        "After boiling drinking water, why must we cover the storage pot or jug?",
        "To keep dust, flies, and germs out", ["To make it turn cold faster", "So nobody can see it", "To make it heavier"],
        "Covering safe water prevents flies and dust from contaminating it again.",
        "What could fall into an uncovered water jug?", src))

    items.append(make_mc(ss_id, 12, lo3, "MEDIUM",
        "Which habit most likely caused Juma's stomach ache and diarrhoea?",
        "Eating unwashed mangoes with dirty hands after playing", ["Drinking boiled water from a clean cup", "Sleeping under a mosquito net", "Brushing his teeth in the morning"],
        "Unwashed fruits and dirty hands carry germs into the stomach, causing diarrhoea.",
        "Look for the unhygienic habit.", src,
        scenario="After playing football in Mombasa, Juma picked fallen mangoes and ate them without washing the fruit or his hands. Later he got diarrhoea.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo1, "MEDIUM",
        "True or False: Eating only energy-giving foods every day without fruits, vegetables, or proteins is a balanced diet.",
        False,
        "False. A balanced diet needs all three groups: energy-giving, body-building, and protective foods.",
        "Does the body need only one food group or all three?", src))

    items.append(make_fb(ss_id, 14, lo3, "MEDIUM",
        "We should cover cooked food so that ____ do not land on it and spread germs.",
        ["flies", "Flies", "insects", "Insects"],
        "Houseflies carry germs from dirt onto uncovered food.",
        "Small buzzing insects that land on food are ____.", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Match each Kenyan food to its correct food group.",
        [("Ugali", "Energy-giving food"), ("Beans", "Body-building food"), ("Oranges", "Protective food"), ("Clean water", "Keeps the body hydrated")],
        "Ugali & sweet potatoes = energy-giving; Beans = body-building; Oranges = protective.",
        "Sort each food into energy-giving, body-building, or protective.", src))

    items.append(make_order(ss_id, 16, lo2, "MEDIUM",
        "Put these steps for preparing safe drinking water at home in the right order.",
        ["Fetch water in a clean jerrycan", "Boil the water thoroughly in a clean sufuria", "Let the boiled water cool down", "Store it in a clean covered container"],
        "Fetch -> Boil -> Cool -> Store covered.",
        "Start with fetching water and end with safe covered storage.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo2, "HARD",
        "Water looks clear in a stream, so Musa says it does not need boiling or treating. Why is Musa wrong?",
        "Harmful germs are too tiny to see with our eyes, even in clear water",
        ["Clear water is always salty", "Boiling turns clear water brown", "Germs only live in muddy water"],
        "Microscopic germs can live in clear-looking stream water; boiling or water treatment kills them.",
        "Can we see germs with our bare eyes?", src))

    items.append(make_mc(ss_id, 18, lo3, "HARD",
        "Which set of three habits best protects a family in Kisumu from BOTH malaria and diarrhoea?",
        "Sleeping under mosquito nets, boiling drinking water, and washing hands with soap",
        ["Leaving food uncovered, playing in puddles, and skipping baths", "Drinking river water, closing windows, and eating only sweets", "Sharing toothbrushes, keeping stagnant water, and skipping handwashing"],
        "Nets prevent malaria; boiling water and washing hands with soap prevent diarrhoea.",
        "Look for the option that addresses both mosquitoes and stomach germs.", src,
        scenario="A community health worker visits families near Lake Victoria to teach them how to prevent both malaria and diarrhoea.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo1, "HARD",
        "True or False: Traditional Kenyan vegetables like managu, terere, and sukuma wiki are protective foods.",
        True,
        "True. Leafy green vegetables are rich in vitamins and minerals that protect the body.",
        "Are leafy green vegetables protective foods?", src))

    items.append(make_fb(ss_id, 20, lo3, "HARD",
        "When coughing or sneezing in class, we should cover our mouth and nose with a clean handkerchief or our ____.",
        ["elbow", "Elbow", "tissue", "Tissue"],
        "Coughing into a bent elbow or clean tissue stops germs from spreading to classmates.",
        "Part of your arm that bends in the middle.", src))

    return items


def gen_env_natural_01(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Weather Changes, Shadows and Sky Objects."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "What clothing is best to wear on a cold, rainy morning in Limuru?",
        "A warm sweater, raincoat, and gumboots", ["A thin vest and open sandals", "Swimming shorts only", "A sun hat only"],
        "Warm sweaters keep us warm and raincoats and gumboots keep us dry in rainy weather.",
        "What keeps you warm and dry in the rain?", src))

    items.append(make_mc(ss_id, 2, lo3, "EASY",
        "Which sky object gives the Earth light and warmth during the day?",
        "The Sun", ["The Moon", "Stars", "Clouds"],
        "The Sun shines brightly during the day and warms the Earth.",
        "What do we see shining in the daytime sky?", src))

    items.append(make_mc(ss_id, 3, lo3, "EASY",
        "When do we clearly see the stars twinkling in the sky?",
        "At night", ["At midday", "At noon", "During a bright sunny morning"],
        "Stars are visible in the dark night sky when the Sun has set.",
        "When is the sky dark enough to see stars?", src))

    items.append(make_mc(ss_id, 4, lo2, "EASY",
        "What is formed on the ground when your body blocks sunlight?",
        "A shadow", ["A rainbow", "A puddle", "A cloud"],
        "A shadow forms whenever an opaque object blocks light from the Sun.",
        "Look at the dark shape on the ground beside you on a sunny day.", src))

    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "What farming activity do Kenyan farmers mainly do when the long rains begin in March?",
        "Planting crops like maize and beans", ["Harvesting dry maize", "Drying grains in open fields", "Burning dry grass"],
        "Farmers plant seeds when the rains start because seeds need water to germinate.",
        "Seeds need rain to start growing.", src,
        scenario="In March, dark rain clouds gather over Trans Nzoia and steady rain begins to fall on the prepared shambas.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo1, "EASY",
        "True or False: Light cotton clothes and sun hats are comfortable on a hot sunny day in Mombasa.",
        True,
        "True. Light clothes help keep the body cool in hot, sunny weather.",
        "What feels better in hot coastal weather: a heavy coat or light cotton?", src))

    items.append(make_fb(ss_id, 7, lo3, "EASY",
        "Every morning, the Sun rises in the ____.",
        ["east", "East"],
        "The Sun always rises in the East and sets in the West.",
        "Opposite of West.", src))

    items.append(make_fb(ss_id, 8, lo3, "EASY",
        "At night, we often see the ____ and stars shining in the sky.",
        ["moon", "Moon"],
        "The Moon and stars are seen in the night sky.",
        "It starts with M and sometimes looks round or crescent-shaped.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo2, "MEDIUM",
        "When is your shadow SHORTEST during a sunny day?",
        "At midday (noon) when the Sun is high overhead", ["Early morning at sunrise", "Late evening near sunset", "At midnight"],
        "At midday the Sun is almost directly overhead, making shadows very short.",
        "Compare the height of the Sun at morning, noon, and evening.", src))

    items.append(make_mc(ss_id, 10, lo1, "MEDIUM",
        "Which weather condition is best for drying harvested maize and beans on a mat outside?",
        "Sunny and dry", ["Heavy rain", "Foggy and wet", "Stormy"],
        "Warm sunshine dries harvested grains so they do not rot in storage.",
        "What weather dries wet clothes and grains quickly?", src))

    items.append(make_mc(ss_id, 11, lo2, "MEDIUM",
        "In the early morning when the Sun rises in the East, which direction does a tree's shadow point?",
        "Toward the West", ["Toward the East", "Straight up into the sky", "No shadow forms"],
        "Shadows always fall on the opposite side of the Sun: Sun in East -> shadow points West.",
        "A shadow always points away from the Sun.", src))

    items.append(make_mc(ss_id, 12, lo2, "MEDIUM",
        "Why was the flag-post shadow on the other side of the pole at 4:00 pm compared to 8:00 am?",
        "Because the Sun's position in the sky changed from East in the morning to West in the afternoon",
        ["Because someone moved the flag post", "Because the wind blew the shadow", "Because shadows disappear in the afternoon"],
        "As the Sun appears to move across the sky from East to West, shadows shift to the opposite side.",
        "Track where the Sun is at 8:00 am vs 4:00 pm.", src,
        scenario="In Nakuru, Grade 2 pupils marked the flag-post shadow with chalk at 8:00 am and again at 4:00 pm. The shadow had moved to the opposite side!",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo3, "MEDIUM",
        "True or False: Day and night happen in a regular repeating cycle.",
        True,
        "True. Day follows night and night follows day in a continuous 24-hour cycle.",
        "Does daytime always follow nighttime?", src))

    items.append(make_fb(ss_id, 14, lo3, "MEDIUM",
        "Every evening, the Sun sets in the ____.",
        ["west", "West"],
        "The Sun rises in the East and sets in the West.",
        "Opposite of East.", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Match each weather condition to the best activity or item.",
        [("Rainy weather", "Carry an umbrella"), ("Sunny weather", "Dry harvested beans"), ("Windy weather", "Fly a kite safely"), ("Cold weather", "Wear a warm sweater")],
        "Rainy->Umbrella, Sunny->Dry beans, Windy->Fly kite, Cold->Warm sweater.",
        "Pair each type of weather with what fits it best.", src))

    items.append(make_order(ss_id, 16, lo3, "MEDIUM",
        "Arrange these times of the day-and-night cycle in order starting from morning.",
        ["Sunrise (morning)", "Midday (noon)", "Sunset (evening)", "Midnight (night)"],
        "Sunrise -> Midday -> Sunset -> Midnight.",
        "Start when the Sun rises and end in the middle of the night.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo2, "HARD",
        "Why are shadows LONG in the early morning and late afternoon?",
        "Because the Sun is low in the sky, shining at a slanted angle",
        ["Because the Sun is very close to the ground", "Because objects grow taller in the morning", "Because clouds stretch shadows"],
        "When the Sun is low near the horizon, light hits objects at a low angle, casting long shadows.",
        "Think of holding a torch low beside a bottle vs right above it.", src))

    items.append(make_mc(ss_id, 18, lo1, "HARD",
        "Which weather change should a farmer in Machakos prepare for when the dry season begins?",
        "Storing harvested grains and conserving water for crops and animals",
        ["Planting rice in flooded fields", "Leaving roofs broken", "Throwing away stored rainwater"],
        "During dry weather, conserving water and protecting stored harvest helps families and livestock.",
        "Think about what becomes scarce during the dry season.", src,
        scenario="After the rains stop in Machakos, the days become hot, sunny, and dry for several weeks.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo2, "HARD",
        "True or False: A clear sheet of glass makes a very dark shadow because it blocks all light.",
        False,
        "False. Clear glass lets light pass through it, so it does not make a dark shadow.",
        "Does sunlight pass through a clear window pane?", src))

    items.append(make_fb(ss_id, 20, lo1, "HARD",
        "The daily condition of the sky and air (such as sunny, rainy, windy, or cloudy) is called ____.",
        ["weather", "Weather"],
        "Weather describes what the air and sky are like on a given day.",
        "Think of the word starting with 'w' that describes sunny, rainy, or cloudy days.", src))

    return items


def gen_env_natural_02(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Plants, Animals and Habitats."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Where do fish like tilapia in Lake Victoria live?",
        "In water", ["In trees", "In the sky", "Under desert sand"],
        "Fish live in water habitats such as lakes, rivers, and oceans.",
        "Can a fish survive outside water?", src))

    items.append(make_mc(ss_id, 2, lo2, "EASY",
        "Which of these is a basic need that green plants MUST have to make food and grow?",
        "Sunlight and water", ["Plastic bags", "Loud music", "Shoes"],
        "Plants need sunlight, water, air, and good soil to grow healthy.",
        "Think of what you give a potted plant at school.", src))

    items.append(make_mc(ss_id, 3, lo3, "EASY",
        "Which Kenyan livestock animal gives us milk and beef?",
        "Cow", ["Chicken", "Bee", "Fish"],
        "Dairy and beef cows are kept on farms across Kenya for milk and meat.",
        "Which large farm animal is milked every morning?", src))

    items.append(make_mc(ss_id, 4, lo1, "EASY",
        "Which animal is a plant-eater (herbivore)?",
        "Goat", ["Lion", "Leopard", "Eagle"],
        "Goats eat grass and leaves, whereas lions, leopards, and eagles eat meat.",
        "Which animal grazes on grass and leaves?", src))

    items.append(make_mc(ss_id, 5, lo2, "EASY",
        "Why did the bean plant kept in a dark cupboard turn pale and weak?",
        "It did not get sunlight to grow healthy", ["It had too much sunshine", "It wanted to play outside", "It had too many flowers"],
        "Plants need sunlight to stay green and make their own food.",
        "What basic need was missing inside a dark cupboard?", src,
        scenario="In a Grade 2 science experiment in Eldoret, pupils put one watered bean plant by a sunny window and another inside a dark cupboard.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo3, "EASY",
        "True or False: Maize, tea, and coffee are useful crops grown in Kenya.",
        True,
        "True. Kenya grows food crops like maize and cash crops like tea and coffee.",
        "Think of famous Kenyan farm crops.", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "The natural home where a plant or animal lives is called its ____.",
        ["habitat", "Habitat"],
        "A habitat provides an animal or plant with food, water, and shelter.",
        "It starts with the letter H.", src))

    items.append(make_fb(ss_id, 8, lo3, "EASY",
        "Farmers keep ____ to lay eggs for food.",
        ["chickens", "hens", "Chickens", "Hens", "poultry"],
        "Hens (chickens) are poultry kept for eggs and meat.",
        "Which farm bird lays eggs?", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo1, "MEDIUM",
        "Which animal can live BOTH on land and in water?",
        "Frog", ["Giraffe", "Camel", "Zebra"],
        "Frogs are amphibians that live in water and on land.",
        "Think of a green animal that hops near ponds.", src))

    items.append(make_mc(ss_id, 10, lo2, "MEDIUM",
        "Which part of a plant absorbs water and minerals from the soil?",
        "Roots", ["Flowers", "Fruits", "Seeds"],
        "Roots hold the plant firmly in the soil and take in water and nutrients.",
        "Which part grows underground in the soil?", src))

    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "Which Kenyan county is famous for growing vast green plantations of tea?",
        "Kericho", ["Garissa", "Turkana", "Wajir"],
        "Kericho's cool, rainy highlands are ideal for growing Kenyan tea.",
        "Think of a cool, rainy highland town in Rift Valley.", src))

    items.append(make_mc(ss_id, 12, lo1, "MEDIUM",
        "How should the pupils classify the giraffe, tilapia, and crowned crane by habitat?",
        "Giraffe: land; Tilapia: water; Crowned crane: air and land",
        ["All three live only underwater", "Giraffe: water; Tilapia: air; Crowned crane: land", "All three live only in caves"],
        "Giraffes live on land, tilapia live in water, and birds like crowned cranes fly in the air and nest on land.",
        "Match each animal to land, water, or air.", src,
        scenario="During a nature walk in Kisumu, pupils listed three Kenyan animals: a giraffe, a tilapia fish, and a crowned crane.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo2, "MEDIUM",
        "True or False: Plants need air, water, sunlight, and soil to grow well.",
        True,
        "True. Those four are the basic needs of most green land plants.",
        "Count the four basic needs of a plant.", src))

    items.append(make_fb(ss_id, 14, lo3, "MEDIUM",
        "Sheep are useful livestock because they give us meat and ____ for making warm clothes.",
        ["wool", "Wool"],
        "Sheep provide wool used to make sweaters and blankets.",
        "Warm sweaters are made from ____.", src))

    items.append(make_match(ss_id, 15, lo3, "MEDIUM",
        "Match each Kenyan crop or animal to what we get from it.",
        [("Cow", "Milk"), ("Hen", "Eggs"), ("Maize", "Ugali flour"), ("Bees", "Honey")],
        "Cow->Milk, Hen->Eggs, Maize->Ugali flour, Bees->Honey.",
        "Connect each farm source to its product.", src))

    items.append(make_order(ss_id, 16, lo2, "MEDIUM",
        "Put the stages of a bean plant's growth in the correct order.",
        ["Bean seed planted in damp soil", "Tiny root and shoot sprout", "Green stem and leaves grow taller", "Flowers form and produce new bean pods"],
        "Seed -> Sprout -> Stem and leaves -> Flowers and pods.",
        "Start with the seed and end with new bean pods.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo1, "HARD",
        "A lion eats meat, a cow eats grass, and a pig eats both plants and animal food. Which word describes an animal that eats ONLY plants?",
        "Herbivore", ["Carnivore", "Predator", "Insect"],
        "Herbivores eat plants (like cows, goats, and giraffes); carnivores eat meat (like lions).",
        "Starts with 'Herb-' like herbs and plants.", src))

    items.append(make_mc(ss_id, 18, lo2, "HARD",
        "If a potted tomato plant has good soil, air, and sunlight, but nobody waters it for two weeks, what will happen?",
        "It will wilt and dry up because water is a basic need of plants",
        ["It will grow twice as fast", "It will turn into a tree immediately", "Nothing will change at all"],
        "Without water, a plant cannot stay upright or transport nutrients, so it wilts and dies.",
        "Can a plant survive without water?", src,
        scenario="During the school holiday in Nakuru, a tomato plant in the classroom garden received sunlight and air, but no water for two weeks.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo3, "HARD",
        "True or False: Camels are useful livestock in dry northern parts of Kenya because they can survive with little water and provide milk.",
        True,
        "True. Camels are well adapted to arid counties like Marsabit, Garissa, and Turkana.",
        "Think about livestock kept in northern Kenya.", src))

    items.append(make_fb(ss_id, 20, lo1, "HARD",
        "An animal that eats mainly meat, such as a lion or leopard, is called a ____.",
        ["carnivore", "Carnivore"],
        "Meat-eating animals are called carnivores.",
        "Starts with the letters 'carni-'.", src))

    return items


def gen_env_resources_01(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Soil Types and Waste Management."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Which type of soil feels rough and gritty and lets water drain through very quickly?",
        "Sandy soil", ["Clay soil", "Loam soil", "Mud brick"],
        "Sandy soil has large, gritty particles so water passes through it rapidly.",
        "Think of beach sand in Mombasa.", src))

    items.append(make_mc(ss_id, 2, lo1, "EASY",
        "Which type of soil feels smooth and sticky when wet and is used for making clay pots?",
        "Clay soil", ["Sandy soil", "Gravel", "Dry dust"],
        "Clay soil has very fine particles that stick together and hold a lot of water.",
        "Which soil do potters use to mould pots?", src))

    items.append(make_mc(ss_id, 3, lo2, "EASY",
        "Which of these waste items is biodegradable (rots naturally in the soil)?",
        "Banana peels", ["Plastic bottle", "Glass jar", "Metal tin"],
        "Banana peels come from plants and break down naturally into compost.",
        "Which item can rot into soil?", src))

    items.append(make_mc(ss_id, 4, lo3, "EASY",
        "What do the 3Rs of waste management stand for?",
        "Reduce, Reuse, Recycle", ["Run, Rest, Read", "Rain, River, Rock", "Rip, Roll, Remove"],
        "Reduce, Reuse, and Recycle help us cut down waste and protect the environment.",
        "All three words start with Re-.", src))

    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "Which soil type is BEST for growing Mama Wanjiru's vegetables?",
        "Loam soil", ["Pure dry sand", "Hard rock", "Waterlogged clay only"],
        "Loam soil is a balanced mix of sand, clay, and humus; it holds just the right water and nutrients for crops.",
        "Which dark, fertile soil is best for farming?", src,
        scenario="Mama Wanjiru in Kiambu wants to start a kitchen garden for sukuma wiki, carrots, and spinach.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo2, "EASY",
        "True or False: A plastic water bottle is non-biodegradable because it does not rot easily in the soil.",
        True,
        "True. Plastics take hundreds of years to break down, so they are non-biodegradable.",
        "Does a plastic bottle rot quickly like a mango peel?", src))

    items.append(make_fb(ss_id, 7, lo3, "EASY",
        "Using an empty glass jam jar to store pencils or spices at home is an example of ____ (Reduce / Reuse / Recycle).",
        ["Reuse", "reuse", "reusing", "Reusing"],
        "Using an item again for a new purpose is called reusing.",
        "Which R means using an item again?", src))

    items.append(make_fb(ss_id, 8, lo1, "EASY",
        "The three main types of soil are sandy soil, clay soil, and ____ soil.",
        ["loam", "Loam"],
        "Loam soil is the fertile mix of sand, clay, and decayed plant matter.",
        "It is a four-letter word starting with L.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo1, "MEDIUM",
        "In a school test, pupils poured 1 cup of water into three funnels with sandy, loam, and clay soil. Which soil held the MOST water?",
        "Clay soil", ["Sandy soil", "Loam soil", "Small pebbles"],
        "Clay soil has tiny tightly packed particles that trap and hold the most water.",
        "Which soil gets sticky and waterlogged when it rains?", src))

    items.append(make_mc(ss_id, 10, lo2, "MEDIUM",
        "Which group contains ONLY non-biodegradable waste?",
        "Plastic bags, glass bottles, and metal cans", ["Dry leaves, orange peels, and grass", "Vegetable peels, maize cobs, and paper", "Banana skins, twigs, and food scraps"],
        "Plastics, glass, and metal do not decay naturally in the soil.",
        "Look for items that do NOT rot.", src))

    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "Carrying a reusable cloth kikapu to the market instead of taking new disposable bags practises which of the 3Rs?",
        "Reduce", ["Litter", "Burn", "Dump"],
        "Using a reusable kikapu reduces the amount of single-use waste created.",
        "It lowers (reduces) the amount of new bags needed.", src))

    items.append(make_mc(ss_id, 12, lo2, "MEDIUM",
        "Which bin should Amina put her leftover mango peels and dry leaves into?",
        "The green compost bin for biodegradable waste", ["The plastic recycling bin", "The broken glass bin", "Throw them in the river"],
        "Mango peels and dry leaves rot naturally to make rich compost manure for the school garden.",
        "Can mango peels turn into compost?", src,
        scenario="At a school in Kisumu, there are two labelled bins: a green bin for biodegradable waste (compost) and a blue bin for non-biodegradable waste.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo3, "MEDIUM",
        "True or False: Recycling turns old materials like waste paper or plastic bottles into new useful products.",
        True,
        "True. Recycling processes used materials so they can be made into new items.",
        "What happens to old bottles sent to a recycling factory?", src))

    items.append(make_fb(ss_id, 14, lo2, "MEDIUM",
        "Rotted plant peels and dry leaves can be turned into natural manure called ____.",
        ["compost", "Compost"],
        "Compost is rich organic manure made from biodegradable plant waste.",
        "Starts with 'com-'.", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Match each soil type to its main property.",
        [("Sandy soil", "Feels rough and drains water fast"), ("Clay soil", "Feels sticky and holds the most water"), ("Loam soil", "Dark, fertile, and best for crops"), ("Biodegradable waste", "Rots naturally into soil")],
        "Sandy=rough/drains fast, Clay=sticky/holds water, Loam=best for crops, Biodegradable=rots naturally.",
        "Connect each term to its description.", src))

    items.append(make_order(ss_id, 16, lo1, "MEDIUM",
        "Arrange the three soil types from the one that drains water FASTEST to the one that drains SLOWEST.",
        ["Sandy soil (drains fastest)", "Loam soil (drains moderately)", "Clay soil (drains slowest)"],
        "Water passes fastest through sandy soil, moderately through loam, and slowest through clay.",
        "Start with rough sand and end with sticky clay.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo2, "HARD",
        "Why is Kenya's ban on single-use plastic carrier bags good for our environment?",
        "Plastic bags do not rot and can choke animals and block drainage trenches",
        ["Plastic bags turn into fertilizer too fast", "Plastic bags make trees grow taller", "Plastic bags help rain soak into soil"],
        "Non-biodegradable plastic bags pollute rivers, clog drains causing floods, and harm livestock and wildlife.",
        "Think about what happens to plastic bags left on the ground.", src))

    items.append(make_mc(ss_id, 18, lo3, "HARD",
        "Which action shows RECYCLING rather than just reusing?",
        "Collecting old newspapers and sending them to a factory to make new paper",
        ["Using a tin as a pencil holder", "Turning off a tap while brushing", "Carrying a cloth bag to the shop"],
        "Recycling reprocesses waste material into a brand-new product; reusing uses the same item as it is.",
        "Recycling breaks down and remakes the material into something new.", src,
        scenario="Grade 2 pupils in Nairobi are sorting their environmental club projects into Reduce, Reuse, and Recycle.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo1, "HARD",
        "True or False: Clay soil is the best soil for making models and pots because it holds its shape when wet.",
        True,
        "True. Clay's fine, sticky particles mould easily and keep their shape as they dry.",
        "Which soil do pupils use for modelling animals in art class?", src))

    items.append(make_fb(ss_id, 20, lo3, "HARD",
        "Turning off lights when leaving a room helps ____ energy waste.",
        ["reduce", "Reduce"],
        "Using less energy or fewer resources is called reducing.",
        "First of the 3Rs: ____, Reuse, Recycle.", src))

    return items


def gen_env_resources_02(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Road Safety and Fire Safety Basics."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Where is the safest place for pedestrians to cross a busy town road?",
        "At a zebra crossing or footbridge", ["Between parked buses", "On a sharp bend", "In the middle of a roundabout"],
        "Zebra crossings and footbridges are designed so drivers see pedestrians and stop safely.",
        "Look for black-and-white stripes or an overhead bridge.", src))

    items.append(make_mc(ss_id, 2, lo2, "EASY",
        "Which of these items at home is a fire hazard that children should NEVER play with?",
        "Matchboxes and paraffin stoves", ["Soft pillows", "Plastic rulers", "Storybooks"],
        "Matchboxes, lighters, and paraffin stoves can start dangerous fires.",
        "Which item can make flames?", src))

    items.append(make_mc(ss_id, 3, lo3, "EASY",
        "Why is it important to plant and protect trees in Kenya?",
        "Trees give us shade, clean air, fruits, and prevent soil erosion",
        ["Trees make rivers dry up", "Trees pollute the air", "Trees destroy soil"],
        "Trees clean the air, hold soil together, attract rain, and provide habitats for birds.",
        "Think of the many benefits of trees.", src))

    items.append(make_mc(ss_id, 4, lo1, "EASY",
        "Before stepping onto a road to cross, which way should you look?",
        "Look right, look left, and look right again", ["Look only at your shoes", "Close your eyes and run", "Look only behind you"],
        "Looking right, left, and right again checks both directions of Kenyan traffic before crossing.",
        "Check both sides of the road twice.", src))

    items.append(make_mc(ss_id, 5, lo2, "EASY",
        "What should Brian do FIRST if he smells smoke and sees a small fire starting in the kitchen?",
        "Move out to a safe open place and shout for an adult to help",
        ["Hide under his bed", "Pour cooking oil on the fire", "Stay inside to collect his toys"],
        "Getting out safely and alerting an adult immediately saves lives during a fire.",
        "Never hide during a fire; get out and call an adult.", src,
        scenario="While at home in Thika, Brian notices smoke coming from a stove in the kitchen while his uncle is outside in the compound.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo1, "EASY",
        "True or False: It is safe to play football on a busy tarmac road.",
        False,
        "False. Playing on a road is very dangerous because vehicles can hit children.",
        "Where should children play football — on a field or on a road?", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "A person walking on foot along or across a road is called a ____.",
        ["pedestrian", "Pedestrian"],
        "Pedestrians are people travelling on foot.",
        "It starts with 'ped-'.", src))

    items.append(make_fb(ss_id, 8, lo3, "EASY",
        "We should never dump rubbish into ____ because people and animals need clean water from them.",
        ["rivers", "Rivers", "streams", "lakes"],
        "Protecting rivers keeps drinking water clean for communities and wildlife.",
        "Flowing bodies of fresh water are called ____.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo1, "MEDIUM",
        "When walking along a rural road that has no pavement, which side should you walk on?",
        "The right-hand side facing oncoming traffic", ["In the very middle of the road", "With your back to oncoming cars on the left", "Zig-zagging across both lanes"],
        "In Kenya (where cars drive on the left), walking on the right lets you see oncoming vehicles clearly.",
        "You should be able to see vehicles coming toward you.", src))

    items.append(make_mc(ss_id, 10, lo2, "MEDIUM",
        "If someone's clothes accidentally catch fire, what safety rule should they follow?",
        "Stop, Drop to the ground, and Roll", ["Run as fast as possible", "Fan the flames with paper", "Jump onto a bed"],
        "Stopping, dropping, and rolling smothers the flames by cutting off air; running makes fire burn faster.",
        "Remember the three safety words: Stop, Drop, and ____.", src))

    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "What happens when people cut down many trees on hillsides without planting new ones?",
        "Rain washes away fertile topsoil and rivers can dry up or turn muddy",
        ["More wild birds move into the bare hill", "The soil becomes richer", "Rivers become cleaner"],
        "Tree roots hold soil in place and protect water catchment areas like the Mau Forest and Mount Kenya.",
        "Think about what tree roots do for soil and rivers.", src))

    items.append(make_mc(ss_id, 12, lo1, "MEDIUM",
        "What should the Grade 2 pupils do when the pedestrian light turns green?",
        "Still check that all vehicles have stopped before walking briskly across",
        ["Run blindly without checking if a boda boda stopped", "Stop in the middle of the road to chat", "Walk backwards across the road"],
        "Even on green, always make sure vehicles and motorbikes have actually stopped before crossing.",
        "Always check that traffic has come to a complete stop.", src,
        scenario="On a class trip in Nairobi, Grade 2 pupils wait at a traffic light pedestrian crossing.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo2, "MEDIUM",
        "True or False: Keeping curtains, paper, and clothes far away from a lit jiko or candle prevents house fires.",
        True,
        "True. Flammable materials like cloth and paper catch fire easily if placed near open flames.",
        "Can paper or curtains catch fire near a lit candle?", src))

    items.append(make_fb(ss_id, 14, lo2, "MEDIUM",
        "In a fire emergency where there is heavy smoke, we should crawl ____ to the floor where the air is cleaner.",
        ["low", "Low", "close", "Close"],
        "Smoke rises upward, so staying low to the floor helps you breathe cleaner air while escaping.",
        "Opposite of high.", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Match each traffic light colour to its correct meaning for drivers.",
        [("Red light", "Stop completely"), ("Amber (Yellow) light", "Get ready to stop"), ("Green light", "Go if the way is clear"), ("Zebra crossing", "Safe place for pedestrians to cross")],
        "Red=Stop, Amber=Get ready, Green=Go, Zebra crossing=Pedestrian crossing.",
        "Recall the three traffic light colours.", src))

    items.append(make_order(ss_id, 16, lo1, "MEDIUM",
        "Put the safe steps for crossing a road in the right order.",
        ["Stop safely at the edge of the road", "Look right, look left, and look right again", "Wait until all vehicles have stopped or passed", "Walk straight across without running"],
        "Stop -> Look both ways -> Wait for traffic -> Walk straight across.",
        "Start by stopping at the edge of the road.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo2, "HARD",
        "Why should you NEVER pour water onto an electrical fire or a burning cooking-oil pan?",
        "Water can cause electric shock or make hot burning oil splash and spread the fire",
        ["Water turns oil into ice", "Water has no effect on anything", "Water smells bad"],
        "Water conducts electricity and causes burning oil to erupt; adults use sand, a fire blanket, or a proper extinguisher.",
        "Think about electricity + water and hot oil + water.", src))

    items.append(make_mc(ss_id, 18, lo3, "HARD",
        "How does planting indigenous trees along a riverbank in Nyeri help the whole community downstream?",
        "Tree roots hold the riverbank soil, reduce muddy runoff, and keep the river clean and flowing",
        ["Trees block all fish from swimming", "Trees soak up all water until the river vanishes", "Trees make the water salty"],
        "Healthy riverbank trees prevent erosion and protect water sources for every community downstream.",
        "Connect tree roots to soil protection and clean rivers.", src,
        scenario="A community environmental group and Grade 2 pupils in Nyeri are planting tree seedlings along the banks of a local river.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo2, "HARD",
        "True or False: If a fire alarm rings at school, pupils should walk calmly to the fire assembly point and never go back inside for bags.",
        True,
        "True. People's lives are more important than school bags; walk calmly to the assembly point.",
        "What is most important during a fire evacuation: lives or bags?", src))

    items.append(make_fb(ss_id, 20, lo1, "HARD",
        "When riding in a car or school bus, wearing a ____ helps keep you safe if the vehicle stops suddenly.",
        ["seatbelt", "seat belt", "Seatbelt", "Seat belt", "safety belt"],
        "Fastening your seatbelt protects you from injury during sudden braking or accidents.",
        "The belt strapped across your seat in a car or bus.", src))

    return items


# ============================================================================
# SUBJECT 5: CREATIVE ACTIVITIES (6 sub-strands, 120 questions)
# Type mix per sub-strand (20): 8 MC, 3 SCENARIO, 3 TF, 4 FILL_BLANK, 1 MATCHING, 1 ORDERING
# Difficulty per sub-strand (20): 8 EASY, 8 MEDIUM, 4 HARD
# ============================================================================

def gen_creative_va_01(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Primary and Secondary Colours."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Which three colours are the primary colours in painting?",
        "Red, yellow, and blue", ["Green, orange, and purple", "Black, white, and grey", "Pink, brown, and gold"],
        "Red, yellow, and blue are the three primary colours used to mix other colours.",
        "Primary colours cannot be made by mixing other paints.", src))

    items.append(make_mc(ss_id, 2, lo1, "EASY",
        "What secondary colour do you get when you mix blue and yellow paint?",
        "Green", ["Orange", "Purple", "Brown"],
        "Blue + yellow = green, like fresh Kenyan tea leaves.",
        "Think of the colour of grass and leaves.", src))

    items.append(make_mc(ss_id, 3, lo1, "EASY",
        "What secondary colour is made by mixing red and yellow paint?",
        "Orange", ["Green", "Purple", "Blue"],
        "Red + yellow = orange, like a ripe orange fruit.",
        "Mix red and yellow together.", src))

    items.append(make_mc(ss_id, 4, lo3, "EASY",
        "Which traditional Kenyan craft is famously made by weaving sisal fibres into a strong carrying bag?",
        "Kiondo basket", ["Glass mirror", "Metal spoon", "Plastic pipe"],
        "Kiondo baskets are traditional Kenyan hand-woven baskets made from sisal or baobab fibres.",
        "Think of the woven Kenyan market basket.", src))

    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "Which two primary colours should Akinyi mix to get purple paint for her flower drawing?",
        "Red and blue", ["Yellow and blue", "Red and yellow", "Green and yellow"],
        "Mixing red and blue creates the secondary colour purple (violet).",
        "Purple is made from red and blue.", src,
        scenario="During art class in Kisumu, Akinyi only has red, yellow, and blue paint, and she wants to paint purple jacaranda flowers.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo2, "EASY",
        "True or False: Texture describes how a surface feels (such as rough tree bark or smooth mango skin).",
        True,
        "True. Texture is the feel or visual surface quality of an object.",
        "Compare touching tree bark versus touching a smooth glass.", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "Green, orange, and purple are called ____ colours.",
        ["secondary", "Secondary"],
        "Mixing two primary colours makes secondary colours: green, orange, and purple.",
        "Primary comes first; ____ comes second.", src))

    items.append(make_fb(ss_id, 8, lo3, "EASY",
        "Maasai and Samburu artisans are famous across Kenya for colourful necklaces and bracelets made with ____.",
        ["beads", "Beads", "beadwork", "Beadwork"],
        "Traditional Kenyan beadwork uses colourful beads arranged in meaningful patterns.",
        "Tiny round colourful pieces threaded onto string.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo2, "MEDIUM",
        "How can a Grade 2 artist show rough texture on a drawing of a maize cob or tree trunk?",
        "By using short bumpy lines, dots, or rubbing a crayon over a textured surface",
        ["By leaving the paper completely blank", "By erasing the whole drawing", "By cutting the paper into tiny scraps"],
        "Dots, short strokes, and crayon rubbings show rough visual texture in nature drawings.",
        "Think of techniques that make a drawing look rough or bumpy.", src))

    items.append(make_mc(ss_id, 10, lo2, "MEDIUM",
        "What is shading used for in a simple drawing of a calabash or mango?",
        "To show light and dark areas so the object looks round and real",
        ["To hide the whole picture in black", "To tear the drawing paper", "To replace all outlines"],
        "Shading uses darker tones on the shadowed side and lighter tones where light hits.",
        "Pressing harder with a pencil makes darker shading.", src))

    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "Which natural material is commonly used to make traditional Kenyan clay cooking pots (nyungu)?",
        "Clay soil", ["Glass beads", "Dry sand only", "Plastic strips"],
        "Potters shape wet clay soil and fire it to make strong pots and water coolers.",
        "Which sticky soil holds its shape when moulded?", src))

    items.append(make_mc(ss_id, 12, lo2, "MEDIUM",
        "What technique is Njoroge using to capture the leaf's texture?",
        "Rubbing (frottage)", ["Weaving", "Sculpting", "Origami"],
        "Rubbing a crayon gently over paper placed on a leaf transfers the leaf's veins and texture onto the paper.",
        "He is rubbing a crayon over the leaf beneath the paper.", src,
        scenario="In Nyeri, Njoroge places a guava leaf under a sheet of white paper and gently rubs the side of a green crayon across the top.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo1, "MEDIUM",
        "True or False: You can make pure primary blue by mixing green and orange paint.",
        False,
        "False. Primary colours (red, yellow, blue) cannot be made by mixing other colours.",
        "Can you create a primary colour by mixing secondary colours?", src))

    items.append(make_fb(ss_id, 14, lo2, "MEDIUM",
        "Making parts of a pencil drawing darker on one side and lighter on the other is called ____.",
        ["shading", "Shading"],
        "Shading adds light and shadow to make drawings look more realistic.",
        "It comes from the word 'shade'.", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Match each pair of primary colours to the secondary colour it creates.",
        [("Red + Yellow", "Orange"), ("Blue + Yellow", "Green"), ("Red + Blue", "Purple"), ("Red, Yellow, Blue", "Primary colours")],
        "Red+Yellow=Orange, Blue+Yellow=Green, Red+Blue=Purple.",
        "Remember the three secondary colour mixes.", src))

    items.append(make_order(ss_id, 16, lo2, "MEDIUM",
        "Put these steps for making a shaded nature drawing of a mango in the right order.",
        ["Observe the real mango carefully", "Sketch the outline lightly with a pencil", "Add light shading on the bright side and darker shading on the shadow side", "Display your neat finished artwork"],
        "Observe -> Sketch lightly -> Shade light and dark areas -> Display.",
        "Start by looking closely at the object before sketching.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo3, "HARD",
        "Why do Kenyan craftspeople dye sisal fibres with natural or bright colours before weaving a kiondo?",
        "To create attractive cultural patterns and designs in the finished basket",
        ["To make the sisal melt in water", "To make the basket break easily", "So nobody can carry items in it"],
        "Coloured sisal strands let weavers form beautiful stripes and geometric patterns.",
        "Think about why kiondo baskets have colourful bands.", src))

    items.append(make_mc(ss_id, 18, lo1, "HARD",
        "If Kamau mixes equal amounts of yellow and blue to make green, then adds MORE yellow, how will the green change?",
        "It becomes a lighter, yellow-green colour", ["It turns bright purple", "It turns bright red", "It turns completely black"],
        "Adding more yellow shifts green toward a brighter, lighter yellow-green.",
        "More of one colour pulls the mix closer to that colour.", src,
        scenario="Kamau is painting sunlit grass in Eldoret. He mixed blue and yellow to make green, then added extra yellow paint.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo3, "HARD",
        "True or False: Soapstone carvings from Kisii and wood carvings from Akamba artisans are examples of traditional Kenyan crafts.",
        True,
        "True. Kisii soapstone carvings and Akamba wood carvings are famous Kenyan craft traditions.",
        "Have you seen Kisii soapstone or wooden animal carvings?", src))

    items.append(make_fb(ss_id, 20, lo2, "HARD",
        "A smooth pebble has a smooth texture, while a pineapple skin has a ____ texture.",
        ["rough", "Rough", "bumpy", "prickly"],
        "Pineapple skin feels rough and bumpy compared to a smooth pebble.",
        "Opposite of smooth.", src))

    return items


def gen_creative_va_02(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Weaving, Mosaic and Printmaking."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "In simple paper weaving, how do you move each paper strip across the slits?",
        "Over one strip, then under the next strip, repeating", ["Glue all strips into a ball", "Fold all strips in half only", "Crumple the strips tightly"],
        "Plain weaving alternates over-and-under to lock the strips firmly together.",
        "Remember the rhythm: over, under, over, under.", src))

    items.append(make_mc(ss_id, 2, lo2, "EASY",
        "Which natural items can Grade 2 pupils dip in paint to make simple repeating prints?",
        "Leaves and cut potato halves", ["Hot charcoal", "Broken glass", "Heavy bricks"],
        "Leaves and carved potato stamps are safe, fun Grade 2 printmaking tools.",
        "Think of safe plant items used for stamping patterns.", src))

    items.append(make_mc(ss_id, 3, lo3, "EASY",
        "How should you hand a pair of scissors safely to a classmate?",
        "Hold the closed blades in your hand and offer the handles first",
        ["Point the open blades toward your friend", "Throw the scissors across the desk", "Run quickly while holding open scissors"],
        "Passing scissors closed and handle-first prevents accidental cuts.",
        "Never point scissor blades at anyone.", src))

    items.append(make_mc(ss_id, 4, lo1, "EASY",
        "A picture made by gluing small coloured pieces of paper, seeds, or tiles close together is called a ____.",
        "Mosaic", ["Song", "Lullaby", "Skipping rope"],
        "Mosaic art uses many tiny pieces arranged and glued to form a picture or pattern.",
        "It starts with the letter M.", src))

    items.append(make_mc(ss_id, 5, lo2, "EASY",
        "What kind of design did Zawadi create on her paper border?",
        "A repeating print pattern", ["A clay pot", "A woven mat", "A chalk drawing"],
        "Stamping the leaf print again and again in order creates a repeating pattern.",
        "She stamped the same shape over and over.", src,
        scenario="In Mombasa, Zawadi painted the veined side of a mango leaf with green paint and pressed it five times in a neat row along her card.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo3, "EASY",
        "True or False: You should NEVER walk or run around the classroom holding open scissors.",
        True,
        "True. Always sit while cutting and carry scissors closed pointing downward.",
        "Is running with scissors safe?", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "In Kenya, strong plant fibres from ____ leaves are often woven into baskets and mats.",
        ["sisal", "Sisal", "palm", "banana"],
        "Sisal fibres are widely used in Kenyan weaving.",
        "It is a 5-letter plant name starting with S.", src))

    items.append(make_fb(ss_id, 8, lo3, "EASY",
        "After using liquid glue in an art project, we should close the ____ tightly so the glue does not dry out.",
        ["lid", "cap", "Lid", "Cap", "top"],
        "Closing the glue cap keeps the glue fresh and prevents spills.",
        "Three-letter word for the cover on top of a bottle.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo1, "MEDIUM",
        "In paper weaving, if Row 1 goes 'over, under, over, under', how should Row 2 begin so the mat holds together tightly?",
        "Under, over, under, over", ["Over, under, over, under (exact same)", "Skip every row", "Do not weave Row 2"],
        "Alternating the starting step on each row locks the weave tightly in a checkerboard pattern.",
        "Row 2 should do the opposite of Row 1.", src))

    items.append(make_mc(ss_id, 10, lo2, "MEDIUM",
        "Why is the BACK (veined) side of a leaf best for leaf printmaking?",
        "The raised veins hold paint clearly and leave a detailed print",
        ["The back has no veins at all", "Paint cannot stick to veins", "The leaf disappears"],
        "Raised veins on the underside of a leaf create sharp, beautiful print details.",
        "Feel both sides of a leaf — which side has raised lines?", src))

    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "What should you do if you accidentally get school craft glue on your fingers?",
        "Wash your hands with soap and water and never put glue near your mouth or eyes",
        ["Wipe the glue on your uniform", "Taste the glue", "Rub your eyes with gluey fingers"],
        "Always wash glue off with soap and water and keep it away from your face.",
        "Think about safe hygiene after art class.", src))

    items.append(make_mc(ss_id, 12, lo2, "MEDIUM",
        "How should the Grade 2 pupils prepare the potato stamp safely?",
        "Ask the teacher to cut the potato in half with a knife, then pupils stamp with paint",
        ["Let pupils run around with sharp kitchen knives", "Throw potatoes at the wall", "Paint without cutting the potato"],
        "Adults should handle sharp knives for cutting potatoes so young pupils stay safe.",
        "Who should use sharp knives in a Grade 2 classroom?", src,
        scenario="A Grade 2 class in Nakuru wants to make star-shaped potato prints on manila paper.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo1, "MEDIUM",
        "True or False: In a mosaic artwork, tiny pieces of coloured paper are pasted neatly inside a drawn outline.",
        True,
        "True. Artists draw a simple outline first, then glue small coloured pieces inside to fill the shape.",
        "Think about how a paper mosaic is built.", src))

    items.append(make_fb(ss_id, 14, lo2, "MEDIUM",
        "Stamping red, yellow, red, yellow with a potato stamp makes a repeating ____.",
        ["pattern", "Pattern"],
        "Alternating shapes or colours in order creates a repeating pattern.",
        "It starts with 'pat-'.", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Match each art activity to the main material or action used.",
        [("Paper weaving", "Over-and-under strips"), ("Leaf printmaking", "Stamping painted leaves"), ("Mosaic", "Gluing tiny coloured pieces"), ("Tool safety", "Passing scissors handle-first")],
        "Weaving->over/under, Printmaking->stamping, Mosaic->gluing tiny pieces, Safety->handle-first.",
        "Pair each art concept with its matching description.", src))

    items.append(make_order(ss_id, 16, lo2, "MEDIUM",
        "Put the steps of making a leaf print card in the right order.",
        ["Collect a clean leaf with clear veins", "Brush a thin layer of paint onto the veined side", "Press the painted leaf firmly onto paper", "Lift the leaf gently and let the print dry"],
        "Collect leaf -> Paint veined side -> Press onto paper -> Lift gently and dry.",
        "Start by getting a leaf and finish by lifting it off to dry.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo2, "HARD",
        "If you put TOO MUCH thick watery paint on a potato stamp before pressing it on paper, what usually happens?",
        "The print smudges and the carved shape becomes blurry",
        ["The shape becomes sharper and drier", "The paper turns into cloth", "No paint touches the paper"],
        "Using a thin, even layer of paint gives crisp, clean prints without smudging.",
        "What happens when a stamp is dripping with too much wet paint?", src))

    items.append(make_mc(ss_id, 18, lo1, "HARD",
        "Why do Kenyan weavers pull sisal or paper strips snug and close together while weaving a mat?",
        "So there are no wide gaps and the woven mat stays strong and neat",
        ["So the mat falls apart easily", "To use fewer strips", "To make large holes in the mat"],
        "Pushing woven rows close together creates a firm, durable mat with a neat pattern.",
        "Think about what makes a woven mat strong.", src,
        scenario="During Creative Activities in Machakos, Mwende pushes each newly woven paper strip gently up against the previous row.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo3, "HARD",
        "True or False: Using blunt-tip child scissors is safer for Grade 2 pupils than using sharp pointed adult shears.",
        True,
        "True. Blunt-tip safety scissors reduce the risk of poking injuries while cutting paper.",
        "Which scissor tips are safer for 7- and 8-year-olds?", src))

    items.append(make_fb(ss_id, 20, lo1, "HARD",
        "When we glue dry beans, maize seeds, or torn magazine bits to form a picture of a Kenyan flag, we are making a ____.",
        ["mosaic", "Mosaic", "collage", "Collage"],
        "Arranging small pieces to build an image creates a mosaic (or collage).",
        "Starts with M (or C).", src))

    return items


def gen_creative_mr_01(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Kenyan Folk Songs, Instruments and Pitch."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "How is a traditional Kenyan drum (ngoma) played to make sound?",
        "By hitting or tapping the drumhead with hands or sticks", ["By blowing air through it", "By plucking strings on it", "By shaking seeds inside it"],
        "Drums are percussion instruments played by hitting or tapping.",
        "Think of how drummers play an ngoma.", src))

    items.append(make_mc(ss_id, 2, lo1, "EASY",
        "Which of these is a shaker instrument made from a gourd or tin filled with seeds or pebbles?",
        "Kayamba or gourd shaker", ["Flute (chivoti)", "Nyatiti", "Big drum"],
        "Shakers like kayamba and gourd shakers produce sound when shaken.",
        "Which instrument rattles when you shake it?", src))

    items.append(make_mc(ss_id, 3, lo2, "EASY",
        "Which sound has a HIGH pitch?",
        "A small bird chirping", ["A big cow mooing", "A large bass drum booming", "Thunder rumbling"],
        "A small bird's chirp is high-pitched, whereas thunder and bass drums are low-pitched.",
        "High pitch sounds light and squeaky; low pitch sounds deep.", src))

    items.append(make_mc(ss_id, 4, lo3, "EASY",
        "When do parents or caregivers sing a lullaby?",
        "When soothing a baby to sleep", ["During a football match", "When marching at a parade", "When harvesting maize in a big group"],
        "Lullabies are soft, gentle songs sung to help babies fall asleep.",
        "Which song is sung softly to a baby?", src))

    items.append(make_mc(ss_id, 5, lo3, "EASY",
        "What type of song are the pupils singing at Monday assembly?",
        "A patriotic song (the Kenyan National Anthem)", ["A lullaby", "A bedtime rhyme", "A harvest work song"],
        "The Kenyan National Anthem ('Ee Mungu Nguvu Yetu') is a patriotic song showing love for our country.",
        "Songs about loving our country Kenya are called ____ songs.", src,
        scenario="Every Monday morning at a school in Nairobi, pupils stand at attention facing the Kenyan flag and sing 'Ee Mungu Nguvu Yetu'.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo1, "EASY",
        "True or False: A flute (such as the chivoti) is played by blowing air into it.",
        True,
        "True. Flutes are wind instruments played by blowing.",
        "How do you play a flute?", src))

    items.append(make_fb(ss_id, 7, lo2, "EASY",
        "How high or low a musical sound is called its ____.",
        ["pitch", "Pitch"],
        "Pitch tells us whether a musical note sounds high or low.",
        "It is a 5-letter word starting with P.", src))

    items.append(make_fb(ss_id, 8, lo3, "EASY",
        "Songs sung while digging, pounding grain, or fishing to make tasks enjoyable are called ____ songs.",
        ["work", "Work"],
        "Work songs help people keep a steady rhythm and feel cheerful while working.",
        "What are people doing when they dig or harvest? ____ing.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo1, "MEDIUM",
        "Which traditional Kenyan instrument is a stringed instrument played by plucking?",
        "Nyatiti or orutu", ["Isukuti drum", "Kayamba shaker", "Chivoti flute"],
        "Nyatiti (Luo lyre) and orutu are stringed instruments; isukuti is a drum, kayamba is a shaker, chivoti is a flute.",
        "Which instrument has strings?", src))

    items.append(make_mc(ss_id, 10, lo2, "MEDIUM",
        "Compare a small drum and a very large drum. Which one usually produces a LOWER, deeper pitch?",
        "The very large drum", ["The very small drum", "Neither makes sound", "Both always sound like a whistle"],
        "Larger instruments vibrate more slowly and produce lower-pitched sounds.",
        "Big drum = deep low boom; small drum = higher sound.", src))

    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "How should pupils behave when singing the Kenyan National Anthem at school?",
        "Stand still at attention with respect and sing clearly",
        ["Run around and laugh", "Sit down and chat with friends", "Shout random words"],
        "Standing at attention shows respect for our nation and flag.",
        "Think of Monday and Friday school assemblies.", src))

    items.append(make_mc(ss_id, 12, lo1, "MEDIUM",
        "Into which group of instruments does the isukuti belong?",
        "Drums (percussion)", ["Flutes (wind)", "Stringed instruments", "Brass horns"],
        "The isukuti of Western Kenya is a traditional set of drums played by hitting.",
        "How is the isukuti played?", src,
        scenario="During a cultural festival in Kakamega, musicians energetically beat the traditional isukuti to accompany dancers.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo3, "MEDIUM",
        "True or False: Lullabies are usually sung very loudly and fast to wake the baby up.",
        False,
        "False. Lullabies are sung softly and slowly to calm a baby to sleep.",
        "Would loud, fast singing help a baby sleep?", src))

    items.append(make_fb(ss_id, 14, lo1, "MEDIUM",
        "Instruments like drums and shakers that are hit or shaken are called ____ instruments.",
        ["percussion", "Percussion"],
        "Drums, shakers, and rattles belong to the percussion family.",
        "Starts with 'per-'.", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Match each Kenyan instrument to how it is played.",
        [("Ngoma (drum)", "Hit with hands or sticks"), ("Kayamba (shaker)", "Shaken to rattle seeds"), ("Chivoti (flute)", "Blown with air"), ("Nyatiti (lyre)", "Plucked on its strings")],
        "Ngoma->hit, Kayamba->shaken, Chivoti->blown, Nyatiti->plucked.",
        "Connect each instrument to its playing method.", src))

    items.append(make_order(ss_id, 16, lo2, "MEDIUM",
        "Arrange these musical sounds from LOWEST pitch to HIGHEST pitch.",
        ["Deep boom of a big bass drum", "A man's low singing voice", "A child's singing voice", "A tiny whistle blowing"],
        "Big drum (lowest) -> man's voice -> child's voice -> tiny whistle (highest).",
        "Start with the deepest sound and end with the squeakiest high sound.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo2, "HARD",
        "In sol-fa singing (doh, re, mi, fa, soh), how does the pitch change as you sing from 'doh' up to 'soh'?",
        "The pitch rises higher step by step", ["The pitch drops lower step by step", "The pitch stays completely flat", "The music becomes silent"],
        "Singing doh-re-mi-fa-soh climbs upward in pitch.",
        "Sing doh-re-mi-fa-soh quietly and listen to your voice go up.", src))

    items.append(make_mc(ss_id, 18, lo3, "HARD",
        "Why do many Kenyan folk songs use a 'call and response' style (soloist sings a line, group answers)?",
        "It lets the whole community join in together and builds unity and rhythm",
        ["So only one person is allowed to sing", "To make the song confusing", "So nobody can dance"],
        "Call-and-response invites everyone to participate in celebrations, work, and storytelling.",
        "Think of a soloist leading and the chorus answering together.", src,
        scenario="At a harvest celebration in Meru, a song leader sings a line and the whole group joyfully sings back the chorus.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo1, "HARD",
        "True or False: You can make a simple classroom shaker by putting dry beans or pebbles inside a clean closed plastic bottle.",
        True,
        "True. Recycled bottles with dry seeds or pebbles make great improvised shakers for music class.",
        "What happens when you shake dry beans in a closed bottle?", src))

    items.append(make_fb(ss_id, 20, lo3, "HARD",
        "Traditional songs passed down from grandparents to children in a Kenyan community are called ____ songs.",
        ["folk", "Folk"],
        "Folk songs preserve a community's history, values, and language.",
        "Four-letter word starting with F.", src))

    return items


def gen_creative_mr_02(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Rhythm Patterns and Storytelling Drama."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "In rhythm patterns, a quick beat like 'ti' is a short beat, while 'ta-a' is a ____ beat.",
        "long", ["silent", "invisible", "broken"],
        "Music combines short beats and long beats to make rhythm patterns.",
        "Opposite of short.", src))

    items.append(make_mc(ss_id, 2, lo2, "EASY",
        "When acting as a happy character in a classroom skit, what facial expression should you show?",
        "A bright smile and lively eyes", ["An angry frown", "Covering your face with your hands", "Looking at the floor silently"],
        "Facial expressions help the audience see how a character feels.",
        "How does your face look when you are happy?", src))

    items.append(make_mc(ss_id, 3, lo3, "EASY",
        "In the folk tale of the Hare and the Tortoise, what is the main message?",
        "Slow and steady hard work wins the race", ["Always boast and nap during work", "Never try if you are slow", "Laugh at slower friends"],
        "The Tortoise kept going steadily without giving up and won.",
        "Why did the Tortoise beat the Hare?", src))

    items.append(make_mc(ss_id, 4, lo2, "EASY",
        "Moving your hands, head, or body to help tell a story on stage is called using ____.",
        "gestures", ["whispering", "sleeping", "hiding"],
        "Gestures are body and hand movements that make storytelling clear and exciting.",
        "It starts with 'ges-'.", src))

    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "What is the class practising together?",
        "A repeating rhythm pattern of long and short beats", ["Silent reading", "Watering flowers", "Painting a wall"],
        "Clapping long (CLAP-hold) and short (clap-clap) beats creates a rhythm pattern.",
        "Clapping steady beats makes rhythm.", src,
        scenario="In Grade 2 music class in Nakuru, the teacher leads the pupils to clap: 'Long, short-short, Long, short-short.'",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo2, "EASY",
        "True or False: Speaking clearly and loudly enough for the whole class to hear is important in a classroom skit.",
        True,
        "True. Clear voice projection helps the audience understand the story.",
        "Can the audience enjoy a skit if they cannot hear the actors?", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "A regular pattern of long and short beats in music is called a ____.",
        ["rhythm", "Rhythm"],
        "Rhythm is the pattern of beats and sounds in time.",
        "Starts with 'rhy-'.", src))

    items.append(make_fb(ss_id, 8, lo3, "EASY",
        "A short play acted out by pupils in class is called a ____.",
        ["skit", "Skit", "drama", "Drama"],
        "A skit is a short dramatic performance.",
        "A 4-letter word starting with S.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo2, "MEDIUM",
        "How should an actor change their voice when playing a gentle little chick compared to a fierce roaring lion?",
        "Use a soft, light voice for the chick and a deep, strong voice for the lion",
        ["Use the exact same flat voice for both", "Whisper both roles so nobody hears", "Refuse to speak at all"],
        "Voice expression helps the audience immediately recognise different characters.",
        "Match the voice to each animal's personality.", src))

    items.append(make_mc(ss_id, 10, lo1, "MEDIUM",
        "Which clapping pattern shows 'short, short, long' repeated twice?",
        "ti-ti ta, ti-ti ta", ["ta ta ta ta", "ti ti ti ti", "ta-a ta-a"],
        "'ti-ti' represents two short beats and 'ta' represents a longer beat.",
        "Two quick claps followed by one longer beat.", src))

    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "In a Kenyan folk tale where a greedy hyena tries to follow two paths at once and gets nothing, what is the lesson?",
        "Greed leads to loss; be content and wise", ["Always be as greedy as possible", "Walk on two paths at once", "Never share food"],
        "The folk tale warns against greed and teaches contentment.",
        "What mistake did the greedy hyena make?", src))

    items.append(make_mc(ss_id, 12, lo2, "MEDIUM",
        "Why was Amina's group skit so easy for the audience to understand?",
        "They faced the audience, spoke clearly, and used expressive gestures",
        ["They turned their backs to the audience", "They all talked at the same time", "They read silently in their seats"],
        "Facing the audience, clear speech, and expressive gestures make drama engaging.",
        "Think about good acting habits.", src,
        scenario="During drama time in Kisumu, Amina's group performed a folk tale. Every actor faced the class, spoke clearly, and showed each animal's movements.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo1, "MEDIUM",
        "True or False: You can clap, march, or tap a desk gently to keep a steady rhythm beat.",
        True,
        "True. Body percussion like clapping and marching helps learners feel steady beats.",
        "Can you march in time to a beat?", src))

    items.append(make_fb(ss_id, 14, lo3, "MEDIUM",
        "Traditional stories about clever hares, hyenas, and community wisdom are called ____ tales.",
        ["folk", "Folk"],
        "Folk tales teach moral lessons while entertaining listeners.",
        "Same word used in '____ songs'.", src))

    items.append(make_match(ss_id, 15, lo2, "MEDIUM",
        "Match each drama skill to how it helps a classroom skit.",
        [("Voice expression", "Shows character feelings through tone"), ("Gestures", "Uses hands and body to show action"), ("Facing the audience", "Helps everyone see and hear you"), ("Teamwork", "Helps group actors take turns smoothly")],
        "Voice->tone/feelings, Gestures->hand/body action, Facing audience->seen/heard, Teamwork->smooth turns.",
        "Pair each performance skill with its benefit.", src))

    items.append(make_order(ss_id, 16, lo3, "MEDIUM",
        "Put these steps for preparing a group folk-tale skit in the right order.",
        ["Choose a folk tale with a clear message", "Share character roles among group members", "Practise lines, voices, and gestures together", "Perform the skit clearly for the class"],
        "Choose story -> Share roles -> Practise -> Perform.",
        "Start by choosing the story and end with performing.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo1, "HARD",
        "A rhythm pattern has 4 beats: Beat 1 (CLAP), Beat 2 (rest/silent), Beat 3 (CLAP), Beat 4 (CLAP). What should you do on Beat 2?",
        "Stay silent for one beat while keeping the steady count in your head",
        ["Clap three times quickly", "Stop the whole song", "Shout loudly"],
        "A rest in music is a measured beat of silence that keeps the rhythm steady.",
        "A rest means silent beat, not stopping the tempo.", src))

    items.append(make_mc(ss_id, 18, lo3, "HARD",
        "After watching a skit where a boy shares his water bottle with a thirsty hiker who later helps him find his lost goat, what is the main message?",
        "Kindness to others often comes back to help us in unexpected ways",
        ["Never share water with anyone", "Always lose your goat on purpose", "Only help people who pay you"],
        "The skit teaches that kindness and generosity build a caring community.",
        "Connect the boy's kind act to what happened later.", src,
        scenario="Grade 2 pupils in Embu acted out a folk tale about a kind herdboy who shared his water with a tired traveller, and later the traveller rescued the boy's lost goat.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo2, "HARD",
        "True or False: In a group skit, good actors listen carefully to their classmates' lines so they know when it is their turn to speak.",
        True,
        "True. Listening closely keeps the dialogue flowing smoothly.",
        "What happens if an actor does not listen to the person speaking before them?", src))

    items.append(make_fb(ss_id, 20, lo1, "HARD",
        "A short pause of silence inside a rhythm pattern is called a ____.",
        ["rest", "Rest"],
        "In music, a beat of silence is called a rest.",
        "Four-letter word that also means taking a break.", src))

    return items


def gen_creative_mg_01(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Throwing, Catching and Agility."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "When throwing a beanbag or soft ball safely to a nearby partner, which throw is easiest to control?",
        "A gentle underarm throw", ["Throwing as hard as you can at their face", "Throwing backwards without looking", "Kicking it high in the air"],
        "An underarm throw swings gently below the waist and is accurate and safe for Grade 2.",
        "Swing your arm gently from low to forward.", src))

    items.append(make_mc(ss_id, 2, lo1, "EASY",
        "What is the best way to catch a soft ball thrown toward you?",
        "Keep your eyes on the ball and catch it with both hands",
        ["Close your eyes and turn away", "Hold your hands behind your back", "Try to catch it with one finger"],
        "Watching the ball into two cupped hands helps you catch cleanly and safely.",
        "Use BOTH hands and watch the ball.", src))

    items.append(make_mc(ss_id, 3, lo3, "EASY",
        "What should you drink before, during breaks, and after playing active sports games?",
        "Clean drinking water", ["Very hot tea", "Nothing all day", "Dirty puddle water"],
        "Drinking clean water keeps your body hydrated and replaces sweat lost during play.",
        "What keeps you hydrated when you sweat?", src))

    items.append(make_mc(ss_id, 4, lo3, "EASY",
        "Which footwear is safest for running and dodging games on the school field?",
        "Well-fitting closed sports shoes (rubber shoes)", ["Slippery high heels", "Loose flip-flops that fall off", "Heavy steel boots"],
        "Closed sports shoes grip the ground and protect your toes while running.",
        "Which shoes protect your feet and stop you from slipping?", src))

    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "What should Otieno do right before releasing the underarm throw?",
        "Look at his partner's hands and step forward gently with the opposite foot",
        ["Look up at the clouds", "Spin around three times", "Throw while his partner is not looking"],
        "Making sure your partner is ready, aiming at their hands, and stepping forward gives an accurate throw.",
        "Check that your partner is watching and ready.", src,
        scenario="On the Kisumu school field, Otieno is practising underarm throws with a soft beanbag to his partner Baraka.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo2, "EASY",
        "True or False: Dodging means moving quickly and safely out of the way of an obstacle or tagger.",
        True,
        "True. Dodging uses quick footwork and balance to change direction safely.",
        "Think about playing tag or weaving around cones.", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "When catching a ball, always keep your ____ on the ball until it reaches your hands.",
        ["eyes", "Eyes"],
        "Keeping your eyes on the ball helps your hands move to the right spot.",
        "Which part of your face do you use to watch the ball?", src))

    items.append(make_fb(ss_id, 8, lo3, "EASY",
        "Drinking enough clean water during play keeps our bodies ____.",
        ["hydrated", "Hydrated", "cool", "healthy"],
        "Staying hydrated prevents tiredness and headaches during sports.",
        "Starts with 'hydra-'.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo2, "MEDIUM",
        "How do agility games like weaving between cones or playing 'kati' help Grade 2 pupils?",
        "They improve balance, quick footwork, and body coordination",
        ["They make muscles stiff", "They stop you from running", "They only train sitting still"],
        "Agility games train your brain and muscles to work together quickly and smoothly.",
        "Think about balance and fast direction changes.", src))

    items.append(make_mc(ss_id, 10, lo1, "MEDIUM",
        "When you catch a ball with two hands, why is it helpful to pull your hands gently toward your chest ('give' with the ball)?",
        "It cushions the ball so it does not bounce out of your hands",
        ["It makes the ball fly away faster", "It hurts your fingers", "It drops the ball on the ground"],
        "Cushioning the ball absorbs its speed and makes catching much easier.",
        "Soft hands catch better than stiff hands.", src))

    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "Why should pupils tie their shoelaces firmly before starting a running game?",
        "So they do not trip and fall on loose laces", ["To make the shoes tighter until they hurt", "So nobody can see their socks", "Because untied laces run faster"],
        "Loose shoelaces are a common cause of tripping during PE.",
        "What happens if you step on an untied shoelace while running?", src))

    items.append(make_mc(ss_id, 12, lo2, "MEDIUM",
        "Which body position helps Wanjiku dodge safely and quickly without falling?",
        "Knees slightly bent, head up watching open space, light quick steps",
        ["Knees locked stiff and looking down at her feet", "Running with eyes closed", "Leaning far backwards"],
        "Bent knees lower your centre of balance and looking ahead prevents bumping into classmates.",
        "How do agile players keep their balance when turning fast?", src,
        scenario="During a PE agility game in Nyeri, Wanjiku has to weave quickly around five plastic cones without bumping into classmates.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo1, "MEDIUM",
        "True or False: In an underarm throw, your throwing arm swings backwards first and then smoothly forward toward your target.",
        True,
        "True. A smooth back-to-front pendulum swing creates a steady, accurate underarm throw.",
        "Picture the arm swing of an underarm throw.", src))

    items.append(make_fb(ss_id, 14, lo2, "MEDIUM",
        "The ability to move your eyes, hands, and feet smoothly together is called ____.",
        ["coordination", "Coordination"],
        "Coordination helps you catch balls, skip rope, and dodge obstacles smoothly.",
        "Starts with 'coord-'.", src))

    items.append(make_match(ss_id, 15, lo1, "MEDIUM",
        "Match each PE skill or safety habit to its purpose.",
        [("Underarm throw", "Gentle, accurate short throw"), ("Two-hand catch", "Securely holds the ball"), ("Dodging games", "Builds agility and coordination"), ("Drinking water", "Keeps the body hydrated")],
        "Underarm->accurate throw, Two-hand->secure catch, Dodging->agility, Water->hydration.",
        "Connect each action to what it achieves.", src))

    items.append(make_order(ss_id, 16, lo1, "MEDIUM",
        "Put the steps of a safe underarm throw to a partner in the right order.",
        ["Check that your partner is looking and ready", "Hold the beanbag in one hand and swing arm back", "Step forward and swing arm smoothly toward partner", "Follow through pointing your hand toward your partner"],
        "Check partner -> Swing back -> Step and swing forward -> Follow through.",
        "Always check your partner is ready first.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo3, "HARD",
        "On a very hot afternoon in Mombasa, why is it important to take short water breaks and rest in the shade during PE?",
        "To prevent overheating and dehydration while keeping play safe and enjoyable",
        ["Because running in heat requires zero water", "To stop pupils from ever exercising again", "Because shade makes balls bounce higher"],
        "Hot weather makes you sweat more; water and brief shade breaks prevent heat exhaustion.",
        "Think about what hot weather does to your body when you run.", src))

    items.append(make_mc(ss_id, 18, lo2, "HARD",
        "Why did the PE teacher spread the cones far apart and check the grass for stones before starting the dodging game?",
        "To give pupils safe space to change direction without collisions or tripping",
        ["To make the field look empty", "So pupils could not see the cones", "To slow everyone down"],
        "Checking the field for hazards and spacing obstacles prevents injuries during fast agility games.",
        "Think about field safety before active play.", src,
        scenario="Before Grade 2 agility relay in Eldoret, the teacher walked the field to remove loose stones and spaced the cones 3 metres apart.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo1, "HARD",
        "True or False: When catching a ball thrown below your waist, your little fingers should be close together with fingers pointing downward.",
        True,
        "True. For low catches, little fingers together pointing down forms a safe basket; for high catches, thumbs together pointing up.",
        "Try cupping your hands to catch a low ball vs a high ball.", src))

    items.append(make_fb(ss_id, 20, lo2, "HARD",
        "Being able to change speed and direction quickly while keeping balance is called ____.",
        ["agility", "Agility"],
        "Agility is quick, controlled movement and direction change.",
        "It starts with 'agi-'.", src))

    return items


def gen_creative_mg_02(ss_id: str, los: list[str], src: str) -> list[dict]:
    """Teamwork, Sportsmanship and First Aid Basics."""
    items = []
    lo1, lo2, lo3 = los

    # 1-8 EASY
    items.append(make_mc(ss_id, 1, lo1, "EASY",
        "Your team wins a relay race at school. What shows good sportsmanship?",
        "Shaking hands with the other team and saying 'Good game!'",
        ["Laughing at the other team", "Bragging and shouting mean words", "Refusing to talk to them"],
        "Good sports celebrate politely and respect all players whether winning or losing.",
        "How should a respectful winner behave?", src))

    items.append(make_mc(ss_id, 2, lo2, "EASY",
        "If your classmate falls on the grass and gets a small knee scrape during break time, what should you do FIRST?",
        "Stay calm and call a teacher or school nurse to help clean it",
        ["Rub dirt onto the scrape", "Laugh and walk away", "Cover it with a dirty sock"],
        "Calling a teacher ensures the scrape is cleaned safely with clean water and first aid.",
        "Always get a trusted adult for first aid.", src))

    items.append(make_mc(ss_id, 3, lo3, "EASY",
        "Which body organ pumps blood faster and gets stronger when you run and play regularly?",
        "The heart", ["The ears", "The fingernails", "The hair"],
        "Regular exercise strengthens the heart muscle and keeps blood flowing well.",
        "Put your hand on your chest after running — what is beating?", src))

    items.append(make_mc(ss_id, 4, lo1, "EASY",
        "Why is following the rules of a game important for teamwork?",
        "It keeps the game fair, safe, and fun for everyone",
        ["It lets only one child win", "It makes the game boring", "It helps people cheat"],
        "Rules make sure every team plays fairly and safely.",
        "What happens if players ignore the rules?", src))

    items.append(make_mc(ss_id, 5, lo1, "EASY",
        "What is the best way for Faith to respond after her team loses the tug-of-war?",
        "Smile, congratulate the winners, and look forward to practising again",
        ["Cry angrily and push a winner", "Blame her teammates loudly", "Throw the rope at the referee"],
        "Accepting defeat gracefully and congratulating winners is true sportsmanship.",
        "Good sportsmanship matters most when you lose.", src,
        scenario="During sports day in Nakuru, Faith's red house lost the Grade 2 tug-of-war to the blue house.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 6, lo3, "EASY",
        "True or False: Regular physical exercise helps keep our muscles and bones strong.",
        True,
        "True. Active play like running, skipping, and stretching strengthens muscles and bones.",
        "Does exercise make your body stronger or weaker?", src))

    items.append(make_fb(ss_id, 7, lo1, "EASY",
        "Working together with others toward a shared goal in a game is called ____.",
        ["teamwork", "Teamwork"],
        "Teamwork means cooperating, passing, and supporting teammates.",
        "Compound word: team + work.", src))

    items.append(make_fb(ss_id, 8, lo2, "EASY",
        "The immediate simple help given to someone with a minor injury before seeing a doctor is called first ____.",
        ["aid", "Aid"],
        "First aid helps care for minor scrapes and cuts quickly and safely.",
        "Three-letter word starting with A.", src))

    # 9-16 MEDIUM
    items.append(make_mc(ss_id, 9, lo2, "MEDIUM",
        "When a teacher gives first aid for a minor knee scrape, what is used to clean the scrape gently?",
        "Clean water (and mild soap or antiseptic) with a clean cloth or cotton wool",
        ["Mud from the field", "Cooking oil", "Chalk dust"],
        "Cleaning a scrape with clean water removes dirt and prevents infection.",
        "What keeps a wound clean and germ-free?", src))

    items.append(make_mc(ss_id, 10, lo1, "MEDIUM",
        "During a passing game, Kiprop notices a quieter classmate has not had a turn with the ball. What shows good teamwork?",
        "Pass the ball to that classmate and encourage them",
        ["Keep the ball to himself the whole game", "Tell them to sit on the grass", "Ignore them"],
        "Great teammates include everyone so the whole team improves and has fun.",
        "Should everyone on a team get a chance to play?", src))

    items.append(make_mc(ss_id, 11, lo3, "MEDIUM",
        "Why do we do light warm-up stretches before playing a fast game?",
        "To prepare muscles and joints gently so we avoid strains and injuries",
        ["To make us too tired to play", "To waste PE time", "Because warming up is only for adults"],
        "Warming up increases blood flow to muscles and reduces the chance of injury.",
        "What does a warm-up do for your muscles before running?", src))

    items.append(make_mc(ss_id, 12, lo2, "MEDIUM",
        "What is the safest rule for pupils when a classmate has a bleeding scrape?",
        "Do not touch another person's blood with bare hands; call the teacher who uses gloves or clean gauze",
        ["Wipe the blood with your bare fingers", "Share your handkerchief to wipe it and put it back in your pocket", "Ignore the injured friend"],
        "Avoiding direct contact with blood protects both children from germs; adults use proper first-aid supplies.",
        "Why do nurses and teachers wear gloves for bleeding cuts?", src,
        scenario="During a football game in Mombasa, Ali tripped and got a small bleeding scrape on his shin.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 13, lo1, "MEDIUM",
        "True or False: Cheering for your teammates when they make a mistake and helping them try again shows good sportsmanship.",
        True,
        "True. Encouraging teammates builds confidence and team spirit.",
        "Does encouragement help a teammate feel better?", src))

    items.append(make_fb(ss_id, 14, lo3, "MEDIUM",
        "Regular exercise keeps our ____ and muscles strong and healthy.",
        ["heart", "Heart", "bones", "Bones"],
        "Exercise strengthens the heart, lungs, bones, and muscles.",
        "The organ inside your chest that pumps blood.", src))

    items.append(make_match(ss_id, 15, lo2, "MEDIUM",
        "Match each item in a school first-aid kit to its main use.",
        [("Clean water / antiseptic", "Cleans dirt from a minor scrape"), ("Plaster / bandage", "Covers and protects a clean cut"), ("Disposable gloves", "Keeps hands safe from blood and germs"), ("Cotton wool / gauze", "Gently dabs and dries a wound")],
        "Water/antiseptic cleans, plaster covers, gloves protect hands, gauze dabs gently.",
        "Connect each first-aid item to its job.", src))

    items.append(make_order(ss_id, 16, lo2, "MEDIUM",
        "Put these steps for handling a minor playground scrape in the right order.",
        ["Stop playing and help the classmate sit down safely", "Call the teacher or school nurse right away", "Teacher cleans the scrape gently with clean water", "Teacher covers the clean scrape with a plaster"],
        "Stop and sit -> Call teacher -> Clean gently -> Cover with plaster.",
        "Start by stopping play and calling an adult.", src))

    # 17-20 HARD
    items.append(make_mc(ss_id, 17, lo3, "HARD",
        "Why does your breathing become faster and deeper when you jog around the school field?",
        "Your working muscles need more oxygen, so your lungs and heart work harder to deliver it",
        ["Your lungs are shrinking", "Exercise stops oxygen from entering the body", "Your heart has stopped beating"],
        "Active muscles use more energy and oxygen, which trains your heart and lungs to grow stronger.",
        "Think about what muscles need from the air we breathe during exercise.", src))

    items.append(make_mc(ss_id, 18, lo1, "HARD",
        "During a close netball game in Kisii, the referee makes a call that your team disagrees with. What is the sportsmanlike action?",
        "Respect the referee's decision calmly and continue playing fairly",
        ["Shout angrily at the referee and walk off", "Refuse to hand over the ball", "Push the other team"],
        "Respecting officials' decisions is a key part of sportsmanship and fair play.",
        "How do respectful athletes treat referees?", src,
        scenario="In the final minute of a friendly Grade 2 game in Kisii, the teacher-referee awards a throw-in to the other team.",
        qtype="SCENARIO"))

    items.append(make_tf(ss_id, 19, lo3, "HARD",
        "True or False: After vigorous running, doing a gentle cool-down walk and stretch helps your heart rate return calmly to normal.",
        True,
        "True. Cooling down gradually relaxes muscles and brings heart rate and breathing back to normal.",
        "Is it better to cool down gently or collapse right onto the ground?", src))

    items.append(make_fb(ss_id, 20, lo1, "HARD",
        "Playing fairly, respecting rules, and being polite whether you win or lose is called good ____.",
        ["sportsmanship", "Sportsmanship"],
        "Sportsmanship is fair, respectful, and generous behaviour in sports.",
        "Starts with 'sports-'.", src))

    return items


# ============================================================================
# DISPATCHER, QA VALIDATION, AND EXPORTERS
# ============================================================================

GENERATORS = {
    # Mathematical Activities
    "substrand-math-g2-numbers-01": gen_math_numbers_01,
    "substrand-math-g2-numbers-02": gen_math_numbers_02,
    "substrand-math-g2-measurement-01": gen_math_measurement_01,
    "substrand-math-g2-measurement-02": gen_math_measurement_02,
    "substrand-math-g2-geometry-01": gen_math_geometry_01,
    "substrand-math-g2-geometry-02": gen_math_geometry_02,
    # English
    "substrand-english-g2-listening-speaking-01": gen_english_ls_01,
    "substrand-english-g2-listening-speaking-02": gen_english_ls_02,
    "substrand-english-g2-reading-01": gen_english_reading_01,
    "substrand-english-g2-reading-02": gen_english_reading_02,
    "substrand-english-g2-grammar-writing-01": gen_english_gw_01,
    "substrand-english-g2-grammar-writing-02": gen_english_gw_02,
    # Kiswahili
    "substrand-kiswahili-g2-kusikiliza-kuzungumza-01": gen_kiswahili_kk_01,
    "substrand-kiswahili-g2-kusikiliza-kuzungumza-02": gen_kiswahili_kk_02,
    "substrand-kiswahili-g2-kusoma-01": gen_kiswahili_kusoma_01,
    "substrand-kiswahili-g2-kusoma-02": gen_kiswahili_kusoma_02,
    "substrand-kiswahili-g2-sarufi-kuandika-01": gen_kiswahili_sk_01,
    "substrand-kiswahili-g2-sarufi-kuandika-02": gen_kiswahili_sk_02,
    # Environmental Activities
    "substrand-env-g2-social-environment-01": gen_env_social_01,
    "substrand-env-g2-social-environment-02": gen_env_social_02,
    "substrand-env-g2-natural-environment-01": gen_env_natural_01,
    "substrand-env-g2-natural-environment-02": gen_env_natural_02,
    "substrand-env-g2-resources-care-01": gen_env_resources_01,
    "substrand-env-g2-resources-care-02": gen_env_resources_02,
    # Creative Activities
    "substrand-creative-g2-visual-arts-01": gen_creative_va_01,
    "substrand-creative-g2-visual-arts-02": gen_creative_va_02,
    "substrand-creative-g2-music-rhythm-01": gen_creative_mr_01,
    "substrand-creative-g2-music-rhythm-02": gen_creative_mr_02,
    "substrand-creative-g2-movement-games-01": gen_creative_mg_01,
    "substrand-creative-g2-movement-games-02": gen_creative_mg_02,
}


def normalize_prompt(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s]", "", text.lower())).strip()


def load_external_prompts(path: Path) -> set[str]:
    if not path.exists():
        return set()
    data = json.loads(path.read_text(encoding="utf-8"))
    prompts: set[str] = set()
    items = data.get("questions", []) if isinstance(data, dict) else (data if isinstance(data, list) else [])
    for q in items:
        if isinstance(q, dict) and q.get("prompt"):
            prompts.add(normalize_prompt(str(q["prompt"])))
    return prompts


def validate_all(questions: list[dict], expected_substrands: list[str]) -> dict:
    errors: list[str] = []
    seen_ids: set[str] = set()
    seen_prompts: dict[str, str] = {}
    seen_hints: dict[str, str] = {}
    cbe_prompts = load_external_prompts(CBE_DB_PATH)
    g1_prompts = load_external_prompts(REPO_ROOT / "docs" / "content" / "generated" / "grade-1" / "bulk-questions.json")
    g7_prompts = load_external_prompts(REPO_ROOT / "docs" / "content" / "generated" / "grade-7" / "mathematics" / "pilot-120-questions.json")
    cbe_dups = 0
    cross_dups = 0
    batch_dups = 0

    by_ss = Counter()
    by_ss_diff: dict[str, Counter] = defaultdict(Counter)
    by_diff = Counter()
    by_type = Counter()
    by_lo = Counter()

    for q in questions:
        qid = q["id"]
        if qid in seen_ids:
            errors.append(f"{qid}: duplicate id")
        seen_ids.add(qid)

        if q["type"] not in VALID_QUESTION_TYPES:
            errors.append(f"{qid}: invalid type {q['type']}")
        if q["difficulty"] not in VALID_DIFFICULTIES:
            errors.append(f"{qid}: invalid difficulty {q['difficulty']}")
        if q["content_status"] != "REVIEW" or q["verification_status"] != "UNVERIFIED":
            errors.append(f"{qid}: invalid status {q['content_status']}/{q['verification_status']}")
        if not q.get("explanation") or not q.get("hint"):
            errors.append(f"{qid}: missing explanation or hint")
        else:
            hkey = q["hint"].strip()
            if hkey in seen_hints:
                errors.append(f"{qid}: duplicate hint with {seen_hints[hkey]} ({hkey!r})")
            seen_hints[hkey] = qid
        if not str(q.get("source_reference", "")).startswith("OER_SCOPE_ONLY |"):
            errors.append(f"{qid}: invalid source_reference")

        # Duplicate prompt check
        norm = normalize_prompt(q["prompt"] + (" " + q["story_scenario"] if q.get("story_scenario") else ""))
        if norm in seen_prompts:
            batch_dups += 1
            errors.append(f"{qid}: duplicate prompt with {seen_prompts[norm]}")
        seen_prompts[norm] = qid
        norm_p = normalize_prompt(q["prompt"])
        if norm_p in cbe_prompts:
            cbe_dups += 1
            errors.append(f"{qid}: duplicate prompt against cbe_database.json")
        if norm_p in g1_prompts:
            cross_dups += 1
            errors.append(f"{qid}: duplicate prompt against grade-1/bulk-questions.json")
        if norm_p in g7_prompts:
            cross_dups += 1
            errors.append(f"{qid}: duplicate prompt against grade-7/mathematics/pilot-120-questions.json")

        # Kenyan context check
        combined_text = f"{q['prompt']} {q.get('story_scenario') or ''} {q['explanation']}"
        ok_ke, ke_issues = check_kenyan_context(combined_text)
        if not ok_ke:
            errors.append(f"{qid}: non-Kenyan context {ke_issues}")

        # Type-specific trigger & distractor checks
        qt = q["type"]
        if qt in ("MULTIPLE_CHOICE", "SCENARIO"):
            opts = q.get("options") or []
            if len(opts) != 4:
                errors.append(f"{qid}: expected 4 options, got {len(opts)}")
            opt_texts = [o["text"].strip().lower() for o in opts if o.get("text")]
            if len(set(opt_texts)) != 4:
                errors.append(f"{qid}: duplicate option texts")
            if q.get("correct_option_id") not in {o["id"] for o in opts}:
                errors.append(f"{qid}: correct_option_id not in options")
            # Run checker.check_distractors
            opt_dict = {o["id"]: o["text"] for o in opts}
            recomp = str((q.get("metadata") or {}).get("recomputed_answer", ""))
            ok_dist, dist_msg = check_distractors(
                {"options": opt_dict, "correct_option": q["correct_option_id"]},
                recomp,
            )
            if not ok_dist:
                errors.append(f"{qid}: distractor check failed ({dist_msg})")
        elif qt == "TRUE_FALSE":
            if not isinstance(q.get("correct_boolean"), bool):
                errors.append(f"{qid}: TRUE_FALSE missing bool correct_boolean")
        elif qt == "MATCHING":
            mp = q.get("matching_pairs") or []
            if len(mp) < 2:
                errors.append(f"{qid}: MATCHING needs >= 2 pairs")
            for p in mp:
                if not all(p.get(k) for k in ("id", "leftId", "rightId", "leftText", "rightText")):
                    errors.append(f"{qid}: MATCHING pair missing required keys: {p}")
        elif qt == "ORDERING":
            opts = q.get("options") or []
            cids = q.get("correct_order_ids") or []
            if len(opts) < 2 or set(cids) != {o["id"] for o in opts}:
                errors.append(f"{qid}: ORDERING options/correct_order_ids mismatch")
        elif qt == "FILL_BLANK":
            if "____" not in (q.get("blank_template") or ""):
                errors.append(f"{qid}: FILL_BLANK missing ____ in blank_template")
            if not q.get("fill_blank_answers"):
                errors.append(f"{qid}: FILL_BLANK empty fill_blank_answers")
        elif qt == "NUMBER_ENTRY":
            fba = q.get("fill_blank_answers") or []
            if len(fba) < 2:
                errors.append(f"{qid}: NUMBER_ENTRY needs equivalent fill_blank_answers, got {fba}")
            na = (q.get("metadata") or {}).get("numericAnswer")
            if not isinstance(na, dict) or "value" not in na or "tolerance" not in na or "unit" not in na:
                errors.append(f"{qid}: NUMBER_ENTRY missing metadata.numericAnswer")

        by_ss[q["sub_strand_id"]] += 1
        by_ss_diff[q["sub_strand_id"]][q["difficulty"]] += 1
        by_diff[q["difficulty"]] += 1
        by_type[qt] += 1
        by_lo[q["learning_outcome_id"]] += 1

    if len(questions) != 600:
        errors.append(f"Total count {len(questions)} != 600")
    for ss in expected_substrands:
        if by_ss[ss] != 20:
            errors.append(f"Sub-strand {ss} has {by_ss[ss]} questions != 20")
        d = by_ss_diff[ss]
        if d["EASY"] != 8 or d["MEDIUM"] != 8 or d["HARD"] != 4:
            errors.append(f"Sub-strand {ss} difficulty split {dict(d)} != 8/8/4")
    if by_diff["EASY"] != 240 or by_diff["MEDIUM"] != 240 or by_diff["HARD"] != 120:
        errors.append(f"Difficulty split mismatch: {dict(by_diff)}")
    if len(seen_hints) != len(questions):
        errors.append(f"Distinct hints {len(seen_hints)} != {len(questions)}")

    return {
        "total": len(questions),
        "passed": len(questions) if not errors else len(questions) - len(errors),
        "rejected": len(errors),
        "unique_hints": len(seen_hints),
        "batch_duplicates": batch_dups,
        "cbe_duplicates": cbe_dups,
        "cross_grade_duplicates": cross_dups,
        "by_difficulty": dict(by_diff),
        "by_type": dict(by_type),
        "by_sub_strand": dict(by_ss),
        "unique_learning_outcomes_covered": len(by_lo),
        "errors": errors,
    }


def sql_str(val: str | None) -> str:
    if val is None:
        return "NULL"
    return "'" + val.replace("'", "''") + "'"


def sql_bool(val: bool | None) -> str:
    if val is None:
        return "NULL"
    return "true" if val else "false"


def sql_jsonb(val) -> str:
    raw = json.dumps(val, ensure_ascii=False)
    return "'" + raw.replace("'", "''") + "'::jsonb"


def build_value_tuple(q: dict) -> str:
    return (
        f"({sql_str(q['id'])}, {sql_str(q['grade_id'])}, {sql_str(q['sub_strand_id'])}, "
        f"{sql_str(q['learning_outcome_id'])}, {sql_str(q['type'])}, {sql_str(q['prompt'])}, "
        f"{sql_str(q['story_scenario'])}, {sql_str(q['difficulty'])}, {sql_jsonb(q['options'])}, "
        f"{sql_str(q['correct_option_id'])}, {sql_bool(q['correct_boolean'])}, "
        f"{sql_jsonb(q['matching_pairs'])}, {sql_jsonb(q['correct_order_ids'])}, "
        f"{sql_jsonb(q['fill_blank_answers'])}, {sql_str(q['blank_template'])}, "
        f"{sql_str(q['explanation'])}, {sql_str(q['hint'])}, {q['points']}, "
        f"{sql_str(q['content_status'])}, {sql_str(q['verification_status'])}, "
        f"{sql_str(q['source_reference'])}, {sql_jsonb(q['metadata'])})"
    )


INSERT_COLS = (
    "INSERT INTO public.questions "
    "(id, grade_id, sub_strand_id, learning_outcome_id, type, prompt, story_scenario, "
    "difficulty, options, correct_option_id, correct_boolean, matching_pairs, "
    "correct_order_ids, fill_blank_answers, blank_template, explanation, hint, points, "
    "content_status, verification_status, source_reference, metadata) VALUES\n"
)


def main() -> None:
    scope = json.loads(SCOPE_PATH.read_text(encoding="utf-8"))
    g2 = scope["grades"]["grade-2"]

    all_questions: list[dict] = []
    expected_substrands: list[str] = []
    ss_meta: dict[str, dict] = {}

    for la in g2["learning_areas"]:
        for st in la["strands"]:
            for ss in st["sub_strands"]:
                ss_id = ss["id"]
                expected_substrands.append(ss_id)
                los = [lo["id"] for lo in ss["learning_outcomes"]]
                src = ss["source_reference"]
                ss_meta[ss_id] = {
                    "learning_area": la["name"],
                    "strand": st["title"],
                    "sub_strand": ss["title"],
                }
                gen_fn = GENERATORS.get(ss_id)
                if not gen_fn:
                    raise RuntimeError(f"No generator registered for {ss_id}")
                qs = gen_fn(ss_id, los, src)
                all_questions.extend(qs)

    qa = validate_all(all_questions, expected_substrands)
    if qa["errors"]:
        print("QA FAILED with errors:")
        for e in qa["errors"][:30]:
            print("  -", e)
        sys.exit(1)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    CHUNK_DIR.mkdir(parents=True, exist_ok=True)

    # 1. bulk-questions.json
    json_path = OUT_DIR / "bulk-questions.json"
    json_path.write_text(
        json.dumps(
            {
                "grade_id": "grade-2",
                "scope_origin": "OER_SCOPE_ONLY",
                "content_status": "REVIEW",
                "verification_status": "UNVERIFIED",
                "summary": qa,
                "questions": all_questions,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

    # 2. teacher-review.csv
    csv_path = OUT_DIR / "teacher-review.csv"
    with csv_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow([
            "id", "learning_area", "strand", "sub_strand", "sub_strand_id",
            "learning_outcome_id", "type", "difficulty", "points", "prompt",
            "story_scenario", "answer_summary", "explanation", "hint",
            "content_status", "verification_status", "source_reference",
        ])
        for q in all_questions:
            m = ss_meta[q["sub_strand_id"]]
            ans = (q.get("metadata") or {}).get("recomputed_answer", "")
            writer.writerow([
                q["id"], m["learning_area"], m["strand"], m["sub_strand"],
                q["sub_strand_id"], q["learning_outcome_id"], q["type"],
                q["difficulty"], q["points"], q["prompt"],
                q["story_scenario"] or "", ans, q["explanation"], q["hint"],
                q["content_status"], q["verification_status"], q["source_reference"],
            ])

    # 3. staging_import_grade_2.sql
    sql_path = OUT_DIR / "staging_import_grade_2.sql"
    lines = [
        "-- Grade 2 Bulk Question Import (600 items, REVIEW / UNVERIFIED)",
        "-- Target: jifuno-staging (hmbpethyexejjvvizqpo) ONLY. Do NOT apply to production.",
        "BEGIN;",
    ]
    chunk_size = 100
    for i in range(0, len(all_questions), chunk_size):
        batch = all_questions[i : i + chunk_size]
        tuples = ",\n".join(build_value_tuple(q) for q in batch)
        lines.append(INSERT_COLS + tuples + "\nON CONFLICT (id) DO NOTHING;")
    lines.append("COMMIT;")
    sql_path.write_text("\n".join(lines) + "\n", encoding="utf-8")

    # 4. Compact multi-row SQL chunks (50 rows/chunk -> 12 chunks, ~37-45 KB each)
    for old_chunk in CHUNK_DIR.glob("chunk_*.sql"):
        old_chunk.unlink()
    chunk_rows = 50
    chunk_files = []
    for c_idx, i in enumerate(range(0, len(all_questions), chunk_rows), start=1):
        batch = all_questions[i : i + chunk_rows]
        tuples = ",\n".join(build_value_tuple(q) for q in batch)
        stmt = INSERT_COLS + tuples + "\nON CONFLICT (id) DO NOTHING;\n"
        cpath = CHUNK_DIR / f"chunk_{c_idx:02d}.sql"
        cpath.write_text(stmt, encoding="utf-8")
        chunk_files.append((cpath.name, len(batch), cpath.stat().st_size))

    # 5. pipeline-report.md
    report_path = OUT_DIR / "pipeline-report.md"
    la_counts = Counter(ss_meta[q["sub_strand_id"]]["learning_area"] for q in all_questions)
    report_lines = [
        "# Grade 2 Bulk Question Production Report (OER_SCOPE_ONLY)",
        "",
        "- **Target Environment:** `jifuno-staging` (`hmbpethyexejjvvizqpo`) ONLY",
        "- **Status Policy:** All items `content_status = 'REVIEW'`, `verification_status = 'UNVERIFIED'`",
        f"- **Total Generated:** {qa['total']}",
        f"- **QA Passed:** {qa['passed']}",
        f"- **QA Rejected:** {qa['rejected']}",
        f"- **Within-Batch Duplicates:** {qa['batch_duplicates']}",
        f"- **Duplicates vs `data/cbe_database.json`:** {qa['cbe_duplicates']}",
        f"- **Learning Outcomes Covered:** {qa['unique_learning_outcomes_covered']} / 90",
        "",
        "## Difficulty Distribution",
        f"- **EASY (10 pts):** {qa['by_difficulty'].get('EASY', 0)} (40%)",
        f"- **MEDIUM (15 pts):** {qa['by_difficulty'].get('MEDIUM', 0)} (40%)",
        f"- **HARD (20 pts):** {qa['by_difficulty'].get('HARD', 0)} (20%)",
        "",
        "## Learning Area Breakdown",
    ]
    for la_name, cnt in sorted(la_counts.items()):
        report_lines.append(f"- **{la_name}:** {cnt} questions (6 sub-strands x 20)")
    report_lines.append("")
    report_lines.append("## Question Type Distribution")
    for qt, cnt in sorted(qa["by_type"].items()):
        report_lines.append(f"- `{qt}`: {cnt}")
    report_lines.append("")
    report_lines.append("## Staging SQL Chunks")
    for cname, rows, sz in chunk_files:
        report_lines.append(f"- `{cname}`: {rows} rows ({sz / 1024:.1f} KB)")
    report_path.write_text("\n".join(report_lines) + "\n", encoding="utf-8")

    print("SUCCESS: Grade 2 bulk generation & QA passed!")
    print(json.dumps(qa, indent=2))
    print("Chunks written:")
    for cname, rows, sz in chunk_files:
        print(f"  {cname}: {rows} rows ({sz / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
