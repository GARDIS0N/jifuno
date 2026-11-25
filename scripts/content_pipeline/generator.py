#!/usr/bin/env python3
"""
Step 2: Original CBC Lesson & Practice Question Generator (First Slice: Grade 7 Mathematics — Numbers).

Produces 100% ORIGINAL Kenyan-context explanations, worked examples, and 8-10 practice
questions per topic with deterministic `math_spec` definitions so `checker.py` can
recompute every numerical answer programmatically.

Every generated item is strictly tagged:
  status: "DRAFT", author_type: "ai_generated", reviewer: null, licence: "JIFUNO-ORIGINAL"
"""

from datetime import datetime, timezone

MODEL_ID = "jifuno-original-generator-v1"


def make_provenance(source_ids: list[str], generation_date: str) -> dict:
    return {
        "source_ids": list(source_ids),
        "licence": "JIFUNO-ORIGINAL",
        "author_type": "ai_generated",
        "generation_date": generation_date,
        "model": MODEL_ID,
        "reviewer": None,
        "status": "DRAFT",
    }


def build_grade7_numbers_bank(scope: dict) -> tuple[list[dict], list[dict]]:
    """Generate original lessons and 9 original questions per matched Numbers topic."""
    gen_date = datetime.now(timezone.utc).isoformat()
    topics_by_slug = {t["slug"]: t for t in scope.get("topics", [])}

    lessons: list[dict] = []
    questions: list[dict] = []

    def add_topic(slug: str, lesson_data: dict, q_list: list[dict]):
        topic = topics_by_slug.get(slug)
        if not topic:
            return
        prov = make_provenance(topic["source_ids"], gen_date)
        lesson_id = f"les-{topic['topic_id']}"
        lessons.append(
            {
                "item_id": lesson_id,
                "item_type": "LESSON",
                "grade_id": "grade-7",
                "learning_area_code": "MATH",
                "strand": topic["strand"],
                "topic_id": topic["topic_id"],
                "topic_title": topic["title"],
                "scope_status": topic["scope_status"],
                **lesson_data,
                "provenance": dict(prov),
            }
        )
        for idx, q in enumerate(q_list, 1):
            questions.append(
                {
                    "item_id": f"q-{topic['topic_id']}-{idx:02d}",
                    "item_type": "QUESTION",
                    "grade_id": "grade-7",
                    "learning_area_code": "MATH",
                    "strand": topic["strand"],
                    "topic_id": topic["topic_id"],
                    "topic_title": topic["title"],
                    "scope_status": topic["scope_status"],
                    "lesson_id": lesson_id,
                    **q,
                    "provenance": dict(prov),
                }
            )

    # --- TOPIC 1: Whole Numbers, Place Value & Rounding ---
    add_topic(
        "whole-numbers-place-value",
        {
            "title": "Reading, Rounding and Computing with Large Kenyan Numbers",
            "explanation": (
                "In Grade 7 Mathematics, we work with whole numbers up to hundreds of millions, "
                "such as county budgets in KES or national census figures across Kenya. "
                "Each digit's total value equals the digit multiplied by its place value. "
                "When rounding to the nearest thousand or ten thousand, check the digit immediately to the right: "
                "round up if it is 5 or more, and round down if it is 4 or less. "
                "When a calculation mixes operations, follow BODMAS: Brackets, Orders, Division, Multiplication, Addition, Subtraction."
            ),
            "worked_example": {
                "problem": "Nakuru County allocated KES 48,760,000 for water tanks and KES 15,240,000 for school desks. Find the total allocation and round it to the nearest million.",
                "steps": [
                    "Step 1: Add the two amounts: 48,760,000 + 15,240,000 = 64,000,000.",
                    "Step 2: Check the hundred-thousands digit of 64,000,000, which is 0.",
                    "Step 3: Rounded to the nearest million, the total is KES 64,000,000.",
                ],
                "answer": "KES 64,000,000",
            },
        },
        [
            {
                "difficulty": "EASY",
                "prompt": "A maize cooperative in Trans Nzoia harvested 4,738,520 kg of maize. What is the total value of the digit 7 in this number?",
                "options": {"A": "70,000", "B": "700,000", "C": "7,000,000", "D": "7,000"},
                "correct_option": "B",
                "expected_answer": "700000",
                "math_spec": {"op": "expr", "expr": "7 * 100000"},
                "explanation": "The digit 7 is in the hundred thousands place, so its total value is 7 × 100,000 = 700,000.",
            },
            {
                "difficulty": "EASY",
                "prompt": "A school in Kiambu raised KES 384,650 for a science lab. Round this amount to the nearest thousand shillings.",
                "options": {"A": "KES 384,000", "B": "KES 385,000", "C": "KES 380,000", "D": "KES 390,000"},
                "correct_option": "B",
                "expected_answer": "385000",
                "math_spec": {"op": "round_nearest", "value": 384650, "unit": 1000},
                "explanation": "The hundreds digit is 6, which is 5 or more, so 384,650 rounds up to KES 385,000.",
            },
            {
                "difficulty": "EASY",
                "prompt": "A matatu Sacco in Nairobi collected KES 18,450 in the morning and KES 23,800 in the afternoon. How much did it collect altogether?",
                "options": {"A": "KES 41,250", "B": "KES 42,250", "C": "KES 42,150", "D": "KES 43,250"},
                "correct_option": "B",
                "expected_answer": "42250",
                "math_spec": {"op": "expr", "expr": "18450 + 23800"},
                "explanation": "Adding 18,450 + 23,800 gives KES 42,250.",
            },
            {
                "difficulty": "MEDIUM",
                "prompt": "Wanjiku had KES 75,000 in her M-Pesa business till. She paid a supplier KES 28,650. How much money remained?",
                "options": {"A": "KES 46,350", "B": "KES 46,450", "C": "KES 47,350", "D": "KES 45,350"},
                "correct_option": "A",
                "expected_answer": "46350",
                "math_spec": {"op": "expr", "expr": "75000 - 28650"},
                "explanation": "Subtracting 28,650 from 75,000 leaves KES 46,350.",
            },
            {
                "difficulty": "MEDIUM",
                "prompt": "A tea factory in Kericho packs 240 packets in each carton. How many packets are in 35 cartons?",
                "options": {"A": "7,400", "B": "8,200", "C": "8,400", "D": "8,600"},
                "correct_option": "C",
                "expected_answer": "8400",
                "math_spec": {"op": "expr", "expr": "240 * 35"},
                "explanation": "240 × 35 = 240 × 30 + 240 × 5 = 7,200 + 1,200 = 8,400 packets.",
            },
            {
                "difficulty": "MEDIUM",
                "prompt": "A county library in Kisumu received 4,608 exercise books to share equally among 24 schools. How many books did each school receive?",
                "options": {"A": "182", "B": "192", "C": "196", "D": "204"},
                "correct_option": "B",
                "expected_answer": "192",
                "math_spec": {"op": "expr", "expr": "4608 // 24"},
                "explanation": "Dividing 4,608 by 24 gives 192 exercise books per school.",
            },
            {
                "difficulty": "MEDIUM",
                "prompt": "Evaluate using BODMAS: 48 + 36 ÷ 6 × 4.",
                "options": {"A": "56", "B": "72", "C": "49.5", "D": "84"},
                "correct_option": "B",
                "expected_answer": "72",
                "math_spec": {"op": "expr", "expr": "48 + (36 // 6) * 4"},
                "explanation": "Division and multiplication come before addition: 36 ÷ 6 = 6, then 6 × 4 = 24, then 48 + 24 = 72.",
            },
            {
                "difficulty": "HARD",
                "prompt": "A farmer in Meru sold 18 bags of potatoes at KES 2,400 per bag and spent KES 6,500 on transport. How much net income did the farmer keep?",
                "options": {"A": "KES 36,700", "B": "KES 37,700", "C": "KES 35,700", "D": "KES 43,200"},
                "correct_option": "A",
                "expected_answer": "36700",
                "math_spec": {"op": "expr", "expr": "18 * 2400 - 6500"},
                "explanation": "Total sales = 18 × 2,400 = KES 43,200. Subtracting KES 6,500 transport leaves KES 36,700.",
            },
            {
                "difficulty": "HARD",
                "prompt": "Round 2,947,810 to the nearest ten thousand.",
                "options": {"A": "2,940,000", "B": "2,950,000", "C": "2,900,000", "D": "3,000,000"},
                "correct_option": "B",
                "expected_answer": "2950000",
                "math_spec": {"op": "round_nearest", "value": 2947810, "unit": 10000},
                "explanation": "The thousands digit is 7 (which is 5 or more), so 2,947,810 rounds up to 2,950,000.",
            },
        ],
    )

    # --- TOPIC 2: Factors, Multiples, Prime Factorisation, GCD and LCM ---
    add_topic(
        "factors-multiples-primes",
        {
            "title": "Prime Factorisation, GCD and LCM in Everyday Kenyan Problems",
            "explanation": (
                "A prime number has exactly two factors: 1 and itself. Every composite number can be broken down into prime factors. "
                "The Greatest Common Divisor (GCD) is the largest number that divides two or more numbers evenly — useful when packing items into equal largest boxes. "
                "The Least Common Multiple (LCM) is the smallest positive number that is a multiple of each given number — useful when finding when two buses or bells coincide."
            ),
            "worked_example": {
                "problem": "Two matatus leave Eldoret stage at 6:00 a.m. Route A departs every 12 minutes and Route B departs every 18 minutes. After how many minutes will they depart together again?",
                "steps": [
                    "Step 1: Prime factorise 12 = 2 × 2 × 3 and 18 = 2 × 3 × 3.",
                    "Step 2: Take the highest power of each prime: 2² × 3² = 4 × 9 = 36.",
                    "Step 3: Both matatus depart together again after 36 minutes (at 6:36 a.m.).",
                ],
                "answer": "36 minutes",
            },
        },
        [
            {
                "difficulty": "EASY",
                "prompt": "Which of the following numbers is a prime number?",
                "options": {"A": "21", "B": "27", "C": "29", "D": "33"},
                "correct_option": "C",
                "expected_answer": "29",
                "math_spec": {"op": "is_prime", "value": 29},
                "explanation": "29 has only two factors, 1 and 29. 21 (3×7), 27 (3×9), and 33 (3×11) are composite.",
            },
            {
                "difficulty": "EASY",
                "prompt": "Find the Greatest Common Divisor (GCD) of 36 and 48.",
                "options": {"A": "6", "B": "12", "C": "18", "D": "24"},
                "correct_option": "B",
                "expected_answer": "12",
                "math_spec": {"op": "gcd", "args": [36, 48]},
                "explanation": "Common factors of 36 and 48 are 1, 2, 3, 4, 6, and 12. The greatest is 12.",
            },
            {
                "difficulty": "EASY",
                "prompt": "Find the Least Common Multiple (LCM) of 8 and 12.",
                "options": {"A": "16", "B": "24", "C": "36", "D": "48"},
                "correct_option": "B",
                "expected_answer": "24",
                "math_spec": {"op": "lcm", "args": [8, 12]},
                "explanation": "Multiples of 8 are 8, 16, 24... and multiples of 12 are 12, 24... The smallest common multiple is 24.",
            },
            {
                "difficulty": "MEDIUM",
                "prompt": "A trader in Mombasa has 42 mangoes and 56 oranges. She packs them into identical gift baskets with no fruit left over. What is the largest number of baskets she can make?",
                "options": {"A": "7", "B": "14", "C": "21", "D": "28"},
                "correct_option": "B",
                "expected_answer": "14",
                "math_spec": {"op": "gcd", "args": [42, 56]},
                "explanation": "The largest number of identical baskets is GCD(42, 56) = 14.",
            },
            {
                "difficulty": "MEDIUM",
                "prompt": "Two school bells in Nyeri ring every 15 minutes and every 20 minutes. If they ring together at 8:00 a.m., after how many minutes will they next ring together?",
                "options": {"A": "30", "B": "45", "C": "60", "D": "75"},
                "correct_option": "C",
                "expected_answer": "60",
                "math_spec": {"op": "lcm", "args": [15, 20]},
                "explanation": "LCM(15, 20) = 60 minutes, so they ring together again at 9:00 a.m.",
            },
            {
                "difficulty": "MEDIUM",
                "prompt": "What is the product of all prime factors of 60 (expressed as an integer check: 2 × 2 × 3 × 5)?",
                "options": {"A": "30", "B": "45", "C": "60", "D": "120"},
                "correct_option": "C",
                "expected_answer": "60",
                "math_spec": {"op": "expr", "expr": "2 * 2 * 3 * 5"},
                "explanation": "Prime factorising 60 gives 2² × 3 × 5 = 4 × 15 = 60.",
            },
            {
                "difficulty": "MEDIUM",
                "prompt": "Find the GCD of 24, 36 and 60.",
                "options": {"A": "6", "B": "12", "C": "18", "D": "24"},
                "correct_option": "B",
                "expected_answer": "12",
                "math_spec": {"op": "gcd", "args": [24, 36, 60]},
                "explanation": "24 = 2³×3, 36 = 2²×3², 60 = 2²×3×5. Common prime factors are 2² × 3 = 12.",
            },
            {
                "difficulty": "HARD",
                "prompt": "Three water pumps at an irrigation scheme in Mwea cycle every 6, 9 and 12 minutes. After how many minutes do all three start together again?",
                "options": {"A": "18", "B": "24", "C": "36", "D": "72"},
                "correct_option": "C",
                "expected_answer": "36",
                "math_spec": {"op": "lcm", "args": [6, 9, 12]},
                "explanation": "LCM(6, 9, 12) = 2² × 3² = 36 minutes.",
            },
            {
                "difficulty": "HARD",
                "prompt": "Which smallest number must be added to 142 so that the result is divisible by 9?",
                "options": {"A": "2", "B": "3", "C": "5", "D": "7"},
                "correct_option": "A",
                "expected_answer": "2",
                "math_spec": {"op": "expr", "expr": "(9 - (142 % 9)) % 9"},
                "explanation": "Sum of digits of 142 is 1 + 4 + 2 = 7. Adding 2 gives 144 (digit sum 9), which is divisible by 9.",
            },
        ],
    )

    # --- TOPIC 3: Fractions, Decimals & Percentages ---
    add_topic(
        "fractions-decimals",
        {
            "title": "Fractions, Decimals and Percentages in Kenyan Markets",
            "explanation": (
                "Fractions, decimals, and percentages are three ways to describe parts of a whole. "
                "To add or subtract fractions, rewrite them with a common denominator first. "
                "When dividing by a fraction, multiply by its reciprocal. "
                "In Kenyan shops, discounts and VAT are expressed as percentages out of 100."
            ),
            "worked_example": {
                "problem": "A school uniform in Eldoret costs KES 2,000. During back-to-school week, the shop gives a 15% discount. What is the sale price?",
                "steps": [
                    "Step 1: Find 15% of KES 2,000: (15 / 100) × 2,000 = KES 300.",
                    "Step 2: Subtract the discount: 2,000 − 300 = KES 1,700.",
                    "Step 3: The sale price is KES 1,700.",
                ],
                "answer": "KES 1,700",
            },
        },
        [
            {
                "difficulty": "EASY",
                "prompt": "Amina walked 3/4 km to school and then 1/2 km to the library in Machakos. What total distance did she walk?",
                "options": {"A": "4/6 km", "B": "5/4 km", "C": "3/8 km", "D": "1 km"},
                "correct_option": "B",
                "expected_answer": "5/4",
                "math_spec": {"op": "fraction_add", "args": [[3, 4], [1, 2]]},
                "explanation": "3/4 + 2/4 = 5/4 km (or 1 1/4 km).",
            },
            {
                "difficulty": "EASY",
                "prompt": "A farmer in Nyandarua harvested 5/6 of a tonne of cabbages and sold 1/3 of a tonne at the market. What fraction of a tonne remained?",
                "options": {"A": "1/2", "B": "2/3", "C": "4/3", "D": "1/6"},
                "correct_option": "A",
                "expected_answer": "1/2",
                "math_spec": {"op": "fraction_sub", "args": [[5, 6], [1, 3]]},
                "explanation": "5/6 − 2/6 = 3/6 = 1/2 of a tonne.",
            },
            {
                "difficulty": "EASY",
                "prompt": "Ochieng bought 2.4 kg of tomatoes and 1.85 kg of onions in Kisumu. What was the total mass of the vegetables?",
                "options": {"A": "3.25 kg", "B": "4.15 kg", "C": "4.25 kg", "D": "4.35 kg"},
                "correct_option": "C",
                "expected_answer": "4.25",
                "math_spec": {"op": "decimal_expr", "expr": "2.4 + 1.85"},
                "explanation": "Aligning decimal points: 2.40 + 1.85 = 4.25 kg.",
            },
            {
                "difficulty": "MEDIUM",
                "prompt": "Compute 2/3 × 9/10 in simplest form.",
                "options": {"A": "3/5", "B": "11/13", "C": "6/15", "D": "9/15"},
                "correct_option": "A",
                "expected_answer": "3/5",
                "math_spec": {"op": "fraction_mul", "args": [[2, 3], [9, 10]]},
                "explanation": "(2 × 9) / (3 × 10) = 18/30 = 3/5.",
            },
            {
                "difficulty": "MEDIUM",
                "prompt": "A jerrycan holds 6 litres of milk. How many 3/4-litre bottles can be filled from it?",
                "options": {"A": "6", "B": "8", "C": "9", "D": "12"},
                "correct_option": "B",
                "expected_answer": "8",
                "math_spec": {"op": "fraction_div", "args": [[6, 1], [3, 4]]},
                "explanation": "6 ÷ (3/4) = 6 × (4/3) = 24/3 = 8 bottles.",
            },
            {
                "difficulty": "MEDIUM",
                "prompt": "A bookshop in Nairobi gives a 20% discount on a textbook marked KES 850. What is the discounted price?",
                "options": {"A": "KES 650", "B": "KES 680", "C": "KES 700", "D": "KES 720"},
                "correct_option": "B",
                "expected_answer": "680",
                "math_spec": {"op": "expr", "expr": "850 - (850 * 20) // 100"},
                "explanation": "20% of 850 is KES 170. Subtracting 170 from 850 gives KES 680.",
            },
            {
                "difficulty": "MEDIUM",
                "prompt": "A cyclist rides 12.6 km from Naivasha town to a farm and returns along the same road. What total distance does the cyclist cover?",
                "options": {"A": "24.2 km", "B": "25.2 km", "C": "25.6 km", "D": "26.2 km"},
                "correct_option": "B",
                "expected_answer": "25.2",
                "math_spec": {"op": "decimal_expr", "expr": "12.6 * 2"},
                "explanation": "12.6 × 2 = 25.2 km.",
            },
            {
                "difficulty": "HARD",
                "prompt": "In a Grade 7 class of 40 learners in Kakamega, 34 learners passed a science practical. What percentage passed?",
                "options": {"A": "75%", "B": "80%", "C": "85%", "D": "90%"},
                "correct_option": "C",
                "expected_answer": "85",
                "math_spec": {"op": "expr", "expr": "(34 * 100) // 40"},
                "explanation": "(34 / 40) × 100 = 85%.",
            },
            {
                "difficulty": "HARD",
                "prompt": "Fuel costs KES 180.50 per litre in Mombasa. How much does 4 litres of fuel cost?",
                "options": {"A": "KES 720.00", "B": "KES 722.00", "C": "KES 724.50", "D": "KES 726.00"},
                "correct_option": "B",
                "expected_answer": "722.00",
                "math_spec": {"op": "decimal_expr", "expr": "180.50 * 4"},
                "explanation": "180.50 × 4 = 722.00 KES.",
            },
        ],
    )

    # --- TOPIC 4: Integers & Number Line ---
    add_topic(
        "integers-number-line",
        {
            "title": "Working with Positive and Negative Integers",
            "explanation": (
                "Integers include all positive whole numbers, zero, and negative whole numbers. "
                "On a number line, moving right increases a number and moving left decreases it. "
                "Negative numbers appear in real Kenyan contexts such as cold Mount Kenya summit temperatures below 0 °C or an account overdraft in KES. "
                "Subtracting a negative number is the same as adding its positive opposite."
            ),
            "worked_example": {
                "problem": "At midnight near Mount Kenya peak, the temperature was −4 °C. By midday it rose by 11 °C. What was the midday temperature?",
                "steps": [
                    "Step 1: Start at −4 on the number line.",
                    "Step 2: Move 11 units to the right: −4 + 11 = +7.",
                    "Step 3: The midday temperature was 7 °C.",
                ],
                "answer": "7 °C",
            },
        },
        [
            {
                "difficulty": "EASY",
                "prompt": "On a cold morning near Mount Kenya, the temperature was −3 °C. By noon it rose by 9 °C. What was the noon temperature?",
                "options": {"A": "−12 °C", "B": "6 °C", "C": "12 °C", "D": "−6 °C"},
                "correct_option": "B",
                "expected_answer": "6",
                "math_spec": {"op": "expr", "expr": "-3 + 9"},
                "explanation": "Moving 9 units right from −3 reaches +6 °C.",
            },
            {
                "difficulty": "EASY",
                "prompt": "Evaluate: −8 + (−5).",
                "options": {"A": "−13", "B": "−3", "C": "3", "D": "13"},
                "correct_option": "A",
                "expected_answer": "-13",
                "math_spec": {"op": "expr", "expr": "-8 + (-5)"},
                "explanation": "Adding two negative integers moves further left on the number line: −8 + (−5) = −13.",
            },
            {
                "difficulty": "EASY",
                "prompt": "Evaluate: 7 − 15.",
                "options": {"A": "8", "B": "−8", "C": "−22", "D": "22"},
                "correct_option": "B",
                "expected_answer": "-8",
                "math_spec": {"op": "expr", "expr": "7 - 15"},
                "explanation": "Starting at 7 and moving 15 units left reaches −8.",
            },
            {
                "difficulty": "MEDIUM",
                "prompt": "Evaluate: 12 − (−6).",
                "options": {"A": "6", "B": "−6", "C": "18", "D": "−18"},
                "correct_option": "C",
                "expected_answer": "18",
                "math_spec": {"op": "expr", "expr": "12 - (-6)"},
                "explanation": "Subtracting −6 is equivalent to adding 6: 12 + 6 = 18.",
            },
            {
                "difficulty": "MEDIUM",
                "prompt": "A cold-storage room in Nairobi is kept at −6 °C. Its temperature drops by a further 7 °C. What is the new temperature?",
                "options": {"A": "1 °C", "B": "−1 °C", "C": "−13 °C", "D": "13 °C"},
                "correct_option": "C",
                "expected_answer": "-13",
                "math_spec": {"op": "expr", "expr": "-6 - 7"},
                "explanation": "Dropping 7 °C from −6 °C gives −6 − 7 = −13 °C.",
            },
            {
                "difficulty": "MEDIUM",
                "prompt": "Evaluate: (−4) × 9.",
                "options": {"A": "36", "B": "−36", "C": "−13", "D": "5"},
                "correct_option": "B",
                "expected_answer": "-36",
                "math_spec": {"op": "expr", "expr": "(-4) * 9"},
                "explanation": "A negative integer multiplied by a positive integer gives a negative product: −36.",
            },
            {
                "difficulty": "MEDIUM",
                "prompt": "Evaluate: (−7) × (−8).",
                "options": {"A": "−56", "B": "56", "C": "−15", "D": "15"},
                "correct_option": "B",
                "expected_answer": "56",
                "math_spec": {"op": "expr", "expr": "(-7) * (-8)"},
                "explanation": "The product of two negative integers is positive: (−7) × (−8) = 56.",
            },
            {
                "difficulty": "HARD",
                "prompt": "Evaluate: (−72) ÷ 8.",
                "options": {"A": "9", "B": "−9", "C": "−8", "D": "8"},
                "correct_option": "B",
                "expected_answer": "-9",
                "math_spec": {"op": "expr", "expr": "(-72) // 8"},
                "explanation": "Dividing a negative integer by a positive integer gives a negative quotient: −9.",
            },
            {
                "difficulty": "HARD",
                "prompt": "A kiosk owner in Nakuru had an overdraft of KES −1,200. She deposited KES 3,500 and then withdrew KES 900. What is her new balance?",
                "options": {"A": "KES 1,400", "B": "KES 2,300", "C": "KES 1,200", "D": "KES −1,400"},
                "correct_option": "A",
                "expected_answer": "1400",
                "math_spec": {"op": "expr", "expr": "-1200 + 3500 - 900"},
                "explanation": "−1,200 + 3,500 = 2,300; then 2,300 − 900 = KES 1,400.",
            },
        ],
    )

    return lessons, questions
