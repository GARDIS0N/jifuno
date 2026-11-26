"""
Phase B: Jifuno Content Factory v2 — 16-Section Lessons, 7 Question Formats,
and Checkpointed Batch Orchestrator.

Runs a safe, zero-cost 3-stage pilot across:
  1. Lower Primary (grade-3): Mathematical Activities (BACKFILLED_UNVERIFIED_CITATION)
  2. Upper Primary (grade-4): Science & Technology (BACKFILLED_UNVERIFIED_CITATION)
  3. Junior School (grade-7): Mathematics — Numbers (OER_SCOPE_ONLY, explicitly
     labelled SUPPLEMENTARY and NOT KICD-verified)

Preserves Grade 6 (0 outcomes) and Grade 9 (missing CRE / 404 Arabic / blocked PDFs)
gaps explicitly in the pilot report. Never invents missing outcomes.
"""

from __future__ import annotations

import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from checker import load_existing_app_prompts
from qa_engine_v2 import (
    ACCURACY_DISCLAIMER,
    classify_subject_category,
    run_all_13_checks,
    stage_for_grade,
)

REPO_ROOT = Path(__file__).resolve().parents[2]
INVENTORY_PATH = REPO_ROOT / "docs" / "curriculum" / "inventory" / "grades-1-9-inventory.json"
ACQ_QUEUE_PATH = REPO_ROOT / "docs" / "curriculum" / "inventory" / "acquisition-queue.json"
OUT_DIR = REPO_ROOT / "docs" / "content" / "generated" / "v2"
CHECKPOINT_DIR = OUT_DIR / "checkpoints"


def make_idempotency_key(grade_id: str, la_code: str, sub_strand_code: str, outcome_id: str) -> str:
    raw = f"{grade_id}|{la_code}|{sub_strand_code}|{outcome_id}|factory-v2"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:16]


def _make_v2_provenance(source_ids: list[str], scope_use_only: bool = True) -> dict:
    return {
        "source_ids": source_ids,
        "scope_use_only": scope_use_only,
        "licence": "JIFUNO-ORIGINAL",
        "author_type": "ai_generated",
        "generation_date": datetime.now(timezone.utc).isoformat(),
        "model": "jifuno-content-factory-v2",
        "reviewer": None,
        "status": "DRAFT",
    }


def build_pilot_units_from_inventory(inventory: dict) -> list[dict]:
    """
    Selects one representative learning area from each CBC stage directly from
    `grades-1-9-inventory.json` (zero invented outcomes):
      - Lower Primary: grade-3 / MATHEMATICAL_ACTIVITIES (first 2 verified-backfill outcomes)
      - Upper Primary: grade-4 / SCIENCE_TECHNOLOGY (first 2 verified-backfill outcomes)
      - Junior School: grade-7 / MATH (first 2 OER_SCOPE_ONLY topics, explicitly supplementary)
    """
    records = inventory.get("records", [])
    units: list[dict] = []

    # 1. Lower Primary: grade-3 Mathematical Activities (1 representative outcome)
    g3_math = [
        r for r in records
        if r["grade_id"] == "grade-3"
        and "MATH" in r["learning_area_code"]
        and r.get("specific_learning_outcome")
    ][:1]
    units.extend(g3_math)

    # 2. Upper Primary: grade-4 Science & Technology (1 representative outcome)
    g4_sci = [
        r for r in records
        if r["grade_id"] == "grade-4"
        and "SCIENCE" in r["learning_area_code"]
        and r.get("specific_learning_outcome")
    ][:1]
    units.extend(g4_sci)

    # 3. Junior School: grade-7 Mathematics (1 OER_SCOPE_ONLY topic — explicitly supplementary)
    g7_oer = [
        r for r in records
        if r["grade_id"] == "grade-7"
        and r["learning_area_code"] == "MATH"
        and r["verification_status"] == "OER_SCOPE_ONLY"
    ][:1]
    units.extend(g7_oer)

    return units


def generate_unit_bundle(inv_record: dict, unit_idx: int) -> tuple[dict, list[dict]]:
    """
    Generates one comprehensive 16-section subject-adapted lesson and 7 outcome-mapped
    questions covering ALL 7 question formats and ALL 3 difficulty levels.
    """
    grade_id = inv_record["grade_id"]
    stage = stage_for_grade(grade_id)
    la_code = inv_record["learning_area_code"]
    la_name = inv_record["learning_area_name"]
    sub_cat = classify_subject_category(la_code, la_name)
    strand = inv_record.get("strand_title") or "Core Strand"
    sub_strand = inv_record.get("sub_strand_title") or "Core Sub-Strand"
    sub_code = inv_record.get("sub_strand_code") or f"ss-{unit_idx}"
    outcome_id = inv_record["id"]
    outcome_stmt = inv_record.get("specific_learning_outcome")
    ver_status = inv_record["verification_status"]
    is_supp = ver_status in ("OER_SCOPE_ONLY", "UNVERIFIED") or not outcome_stmt
    supp_disclaimer = (
        "SUPPLEMENTARY CONTENT ONLY — derived from OPEN OER topic scope; NOT an official KICD-verified curriculum requirement."
        if is_supp
        else None
    )

    source_ids = [inv_record.get("source_url_or_doc_id") or "INVENTORY"]
    idem_key = make_idempotency_key(grade_id, la_code, sub_code, outcome_id)
    lesson_id = f"les-v2-{grade_id}-{la_code.lower()[:8]}-{idem_key[:6]}"

    # Stage-calibrated, subject-specific original Kenyan content
    if grade_id == "grade-3":
        a, b = (24 + unit_idx * 5), (13 + unit_idx * 4)
        total = a + b
        lesson_title = f"{sub_strand}: Everyday Kenyan Counting ({unit_idx})"
        intro = f"At a Nakuru farm, learners count bags and fruit each day. Today we practice {sub_strand.lower()}."
        explanation = (
            f"We group tens and ones to work fast and stay right. "
            f"First add the ones digits. Next add the tens digits. "
            f"Check your work by counting on a number line. "
            f"This helps when buying milk or counting books in class."
        )
        kenyan_examples = [
            f"Amina counts {a} mangoes in one basket and {b} mangoes in a second basket in Machakos.",
            f"A Kisumu class packs {a} pencils and {b} rubbers for a group task.",
        ]
        worked_examples = [
            {
                "problem": f"A trader in Meru has {a} red apples and {b} green apples. How many apples in all?",
                "steps": [
                    f"Step 1: Add the ones digits first.",
                    f"Step 2: Add the tens digits next.",
                    f"Step 3: {a} + {b} = {total} apples.",
                ],
                "answer": f"{total} apples",
            }
        ]
        practical_activities = [
            "Use bottle tops or maize seeds in bundles of ten to model two-digit sums with a partner."
        ]
        questions = [
            {
                "question_type": "MULTIPLE_CHOICE",
                "difficulty": "EASY",
                "prompt": f"A Kisii farm picked {a} sacks and then {b} sacks of tea. Find the total.",
                "options": {"A": str(total - 2), "B": str(total), "C": str(total + 3), "D": str(total + 10)},
                "correct_option": "B",
                "expected_answer": str(total),
                "math_spec": {"op": "expr", "expr": f"{a} + {b}"},
                "explanation": f"Add {a} and {b} by grouping ones and tens to get {total} sacks.",
            },
            {
                "question_type": "SHORT_ANSWER",
                "difficulty": "EASY",
                "prompt": f"Work out {a} + {b} for two Eldoret school buses.",
                "expected_answer": str(total),
                "acceptable_answers": [str(total), f"{total} learners"],
                "math_spec": {"op": "expr", "expr": f"{a} + {b}"},
                "explanation": f"Adding {a} and {b} gives {total} learners in total.",
            },
            {
                "question_type": "STRUCTURED",
                "difficulty": "MEDIUM",
                "prompt": f"A Kiambu shop has {total} loaves of bread. It sells {b} loaves. How many stay?",
                "sub_parts": ["(a) Write the number sentence.", "(b) Find the remaining loaves."],
                "marking_guide": [f"Correct subtraction {total} - {b}", f"Final answer {a} loaves"],
                "expected_answer": str(a),
                "math_spec": {"op": "expr", "expr": f"{total} - {b}"},
                "explanation": f"Subtract {b} sold loaves from {total} loaves to leave {a} loaves.",
            },
            {
                "question_type": "APPLICATION",
                "difficulty": "MEDIUM",
                "prompt": f"Juma saves KES {a} on Monday and KES {b} on Tuesday. Find his total savings.",
                "context_data": f"Monday: KES {a}; Tuesday: KES {b}",
                "marking_guide": [f"Add {a} + {b}", f"State answer as KES {total}"],
                "expected_answer": str(total),
                "math_spec": {"op": "expr", "expr": f"{a} + {b}"},
                "explanation": f"Combine both daily savings: KES {a} + KES {b} = KES {total}.",
            },
            {
                "question_type": "PROBLEM_SOLVING",
                "difficulty": "CHALLENGING",
                "prompt": f"Three Nyeri teams planted {a}, {b}, and 10 trees. Find the total trees planted.",
                "solution_steps": [f"First add {a} + {b} = {total}", f"Then add 10 to get {total + 10}"],
                "expected_answer": str(total + 10),
                "math_spec": {"op": "expr", "expr": f"{a} + {b} + 10"},
                "explanation": f"Add the first two teams ({total}) and then add 10 to get {total + 10} trees.",
            },
            {
                "question_type": "SCENARIO",
                "difficulty": "MEDIUM",
                "scenario_context": f"At a Mombasa book table, {total} books must fit in two boxes.",
                "prompt": f"Box 1 holds {a} books. How many books go into Box 2?",
                "marking_guide": [f"Subtract {a} from {total}", f"Answer: {b} books"],
                "expected_answer": str(b),
                "math_spec": {"op": "expr", "expr": f"{total} - {a}"},
                "explanation": f"Subtract {a} books in Box 1 from {total} total books to get {b} books.",
            },
            {
                "question_type": "PRACTICAL_ACTIVITY",
                "difficulty": "CHALLENGING",
                "prompt": f"Use bottle tops to show {a} + {b} in tens and ones. Record your sum.",
                "materials": ["Bottle tops", "Exercise book"],
                "procedure_steps": ["Group tens into bundles", "Count ones", "Combine all tens and ones"],
                "observation_rubric": ["Accurate ten-bundles", f"Correct recorded total {total}"],
                "expected_answer": str(total),
                "math_spec": {"op": "expr", "expr": f"{a} + {b}"},
                "explanation": f"Grouping tens and ones with bottle tops confirms {a} + {b} = {total}.",
            },
        ]
    elif grade_id == "grade-4":
        lesson_title = f"{sub_strand}: Safe Science at School"
        intro = f"In Kenyan farms and towns, science keeps water, plants, and homes safe. Today we study {sub_strand.lower()}."
        explanation = (
            f"We watch plants and objects closely and write down what we see. "
            f"A fair test changes only one thing at a time. "
            f"Clean hands and safe tools protect us during class work. "
            f"These habits help families across Kenya solve daily tasks well."
        )
        kenyan_examples = [
            f"Learners in Kakamega observe local plants and rain collection near their school garden.",
            f"Families in Nakuru sort clean and unsafe materials around the compound.",
        ]
        worked_examples = [
            {
                "problem": "A Grade 4 class in Nyeri compares plant growth in sunlit soil and shaded soil over 7 days. How do they keep the test fair?",
                "steps": [
                    "Step 1: Use the same type of bean seed and same soil amount in both tins.",
                    "Step 2: Give both tins the same volume of water each morning.",
                    "Step 3: Change only sunlight so any height difference comes from light.",
                ],
                "answer": "Keep seed type, soil, and water equal; change only sunlight.",
            }
        ]
        practical_activities = [
            "Observe two school-garden samples with a notebook and record three visible differences safely."
        ]
        questions = [
            {
                "question_type": "MULTIPLE_CHOICE",
                "difficulty": "EASY",
                "prompt": "Why does a Grade 4 learner in Kitale keep water equal in a plant light test?",
                "options": {
                    "A": "To keep the test fair",
                    "B": "To finish the lesson early",
                    "C": "To hide the soil colour",
                    "D": "To stop seeds from growing",
                },
                "correct_option": "A",
                "expected_answer": "To keep the test fair",
                "explanation": "Changing only one factor while keeping water equal ensures a fair scientific test.",
            },
            {
                "question_type": "SHORT_ANSWER",
                "difficulty": "EASY",
                "prompt": "Name one safety step before handling soil samples in a Meru school garden.",
                "expected_answer": "Wear gloves or wash hands with soap afterwards",
                "acceptable_answers": ["Wear gloves", "Wash hands with soap"],
                "explanation": "Wearing gloves and washing hands with soap prevents germs from entering the body.",
            },
            {
                "question_type": "STRUCTURED",
                "difficulty": "MEDIUM",
                "prompt": f"Explain two ways {sub_strand.lower()} helps families in your county.",
                "sub_parts": ["(a) State one benefit at home.", "(b) State one benefit at school."],
                "marking_guide": ["Valid home application", "Valid school application"],
                "expected_answer": "Supports safe daily habits at home and practical learning at school",
                "explanation": "Linking science concepts to home and school shows practical understanding of the outcome.",
            },
            {
                "question_type": "APPLICATION",
                "difficulty": "MEDIUM",
                "prompt": "A Kisumu rain tank collects 15 litres on Monday and 20 litres on Tuesday. Find the total.",
                "context_data": "Monday: 15 litres; Tuesday: 20 litres",
                "marking_guide": ["Add 15 + 20", "Include unit: 35 litres"],
                "expected_answer": "35",
                "math_spec": {"op": "expr", "expr": "15 + 20"},
                "explanation": "Adding 15 litres and 20 litres gives 35 litres of collected rainwater.",
            },
            {
                "question_type": "PROBLEM_SOLVING",
                "difficulty": "CHALLENGING",
                "prompt": "Seedlings in a dry tin wilted while watered ones grew tall. What conclusion fits best?",
                "solution_steps": ["Compare both tins", "Link wilting to lack of water"],
                "expected_answer": "Plants need adequate water to stay healthy and grow",
                "explanation": "Because only water differed, the evidence shows plants require water for healthy growth.",
            },
            {
                "question_type": "SCENARIO",
                "difficulty": "MEDIUM",
                "scenario_context": "During a Machakos clean-up, learners find plastic bottles and food peels mixed together.",
                "prompt": "What is the safest way for the class to sort these two wastes?",
                "marking_guide": ["Separate biodegradable food peels for compost", "Place plastic bottles in recycling bin"],
                "expected_answer": "Compost food peels and recycle plastic bottles separately",
                "explanation": "Food peels rot into useful compost while plastics must be recycled to prevent pollution.",
            },
            {
                "question_type": "PRACTICAL_ACTIVITY",
                "difficulty": "CHALLENGING",
                "prompt": "Measure the height of a bean seedling on Day 1 and Day 5 using a ruler. Record growth.",
                "materials": ["Bean seedling", "30 cm ruler", "Notebook"],
                "procedure_steps": ["Place ruler at soil level", "Read height in cm", "Subtract Day 1 from Day 5"],
                "observation_rubric": ["Accurate cm reading", "Clear subtraction showing growth"],
                "expected_answer": "Growth equals Day 5 height minus Day 1 height in cm",
                "explanation": "Measuring at soil level on both days gives an accurate growth measurement in centimetres.",
            },
        ]
    else:
        # Junior School: grade-7 Mathematics (OER_SCOPE_ONLY — explicitly marked supplementary)
        m_a, m_b = (12 + unit_idx * 6), (18 + unit_idx * 6)
        prod = m_a * 25
        lesson_title = f"{sub_strand}: Junior School Practice ({unit_idx})"
        intro = f"Kenyan counties, farms, and shops rely on accurate number work every day. This supplementary lesson builds {sub_strand.lower()}."
        explanation = (
            f"A clear method prevents arithmetic slips with larger whole numbers. "
            f"Break numbers into place values or prime factors before computing. "
            f"Always estimate first so you can spot an unreasonable answer fast. "
            f"Check units such as KES, kg, or km at the end."
        )
        kenyan_examples = [
            f"A Trans Nzoia cooperative packs {m_a} crates of 25 kg maize each.",
            f"Two Eldoret matatu routes depart on regular {m_a}-minute and {m_b}-minute schedules.",
        ]
        worked_examples = [
            {
                "problem": f"A Kericho depot loads {m_a} crates with 25 tea packets each. How many packets are loaded?",
                "steps": [
                    f"Step 1: Multiply {m_a} by 20 to get {m_a * 20}.",
                    f"Step 2: Multiply {m_a} by 5 to get {m_a * 5}.",
                    f"Step 3: Add {m_a * 20} + {m_a * 5} = {prod} packets.",
                ],
                "answer": f"{prod} packets",
            }
        ]
        practical_activities = [
            "Audit a mock KES 5,000 Kenyan school-club budget and verify each subtotal by estimation."
        ]
        questions = [
            {
                "question_type": "MULTIPLE_CHOICE",
                "difficulty": "EASY",
                "prompt": f"A Thika factory packs {m_a} boxes of 25 books each. Find the total books.",
                "options": {"A": str(prod - 25), "B": str(prod), "C": str(prod + 25), "D": str(prod + 50)},
                "correct_option": "B",
                "expected_answer": str(prod),
                "math_spec": {"op": "expr", "expr": f"{m_a} * 25"},
                "explanation": f"Multiply {m_a} boxes by 25 books per box to get {prod} books.",
            },
            {
                "question_type": "SHORT_ANSWER",
                "difficulty": "EASY",
                "prompt": f"Calculate the sum of {m_a} and {m_b}.",
                "expected_answer": str(m_a + m_b),
                "acceptable_answers": [str(m_a + m_b)],
                "math_spec": {"op": "expr", "expr": f"{m_a} + {m_b}"},
                "explanation": f"Add {m_a} and {m_b} by combining tens and ones to get {m_a + m_b}.",
            },
            {
                "question_type": "STRUCTURED",
                "difficulty": "MEDIUM",
                "prompt": f"A Nairobi vendor buys {m_a} trays of eggs at KES 400 each. Find the total cost.",
                "sub_parts": ["(a) State the operation.", "(b) Compute the total in KES."],
                "marking_guide": ["Multiplication", f"KES {m_a * 400}"],
                "expected_answer": str(m_a * 400),
                "math_spec": {"op": "expr", "expr": f"{m_a} * 400"},
                "explanation": f"Multiply {m_a} trays by KES 400 to get KES {m_a * 400}.",
            },
            {
                "question_type": "APPLICATION",
                "difficulty": "MEDIUM",
                "prompt": f"A Mombasa bus covers {m_a * 10} km in 4 equal trips. Find one trip distance.",
                "context_data": f"Total distance: {m_a * 10} km; Trips: 4",
                "marking_guide": [f"Divide {m_a * 10} by 4", f"Answer: {(m_a * 10) // 4} km"],
                "expected_answer": str((m_a * 10) // 4),
                "math_spec": {"op": "expr", "expr": f"({m_a} * 10) // 4"},
                "explanation": f"Divide {m_a * 10} km equally by 4 trips to get {(m_a * 10) // 4} km.",
            },
            {
                "question_type": "PROBLEM_SOLVING",
                "difficulty": "CHALLENGING",
                "prompt": f"Find the Greatest Common Divisor (GCD) of {m_a} and {m_b}.",
                "solution_steps": ["List prime factors of each number", "Multiply shared prime factors"],
                "expected_answer": str(__import__("math").gcd(m_a, m_b)),
                "math_spec": {"op": "gcd", "args": [m_a, m_b]},
                "explanation": f"The greatest whole number dividing both {m_a} and {m_b} evenly is {__import__('math').gcd(m_a, m_b)}.",
            },
            {
                "question_type": "SCENARIO",
                "difficulty": "MEDIUM",
                "scenario_context": f"A Kisumu school club raises KES {prod * 10} and spends KES 1,500 on chalk.",
                "prompt": "How many Kenya shillings remain in the club kitty?",
                "marking_guide": [f"Subtract 1500 from {prod * 10}", f"KES {prod * 10 - 1500}"],
                "expected_answer": str(prod * 10 - 1500),
                "math_spec": {"op": "expr", "expr": f"{prod * 10} - 1500"},
                "explanation": f"Subtract KES 1,500 from KES {prod * 10} to leave KES {prod * 10 - 1500}.",
            },
            {
                "question_type": "PRACTICAL_ACTIVITY",
                "difficulty": "CHALLENGING",
                "prompt": f"Verify {m_a} × 25 = {prod} by splitting 25 into 20 + 5 in your workbook.",
                "materials": ["Exercise book", "Pen"],
                "procedure_steps": [f"Compute {m_a} × 20", f"Compute {m_a} × 5", "Add both partial products"],
                "observation_rubric": ["Both partial products accurate", f"Final sum {prod}"],
                "expected_answer": str(prod),
                "math_spec": {"op": "expr", "expr": f"{m_a} * 25"},
                "explanation": f"Using the distributive rule confirms {m_a} × 20 + {m_a} × 5 = {prod}.",
            },
        ]

    # Attach shared metadata & provenance to every question
    full_questions: list[dict] = []
    for q_idx, q in enumerate(questions, start=1):
        q_item = {
            "item_id": f"q-v2-{grade_id}-{la_code.lower()[:8]}-{idem_key[:6]}-{q_idx:02d}",
            "item_type": "QUESTION",
            "idempotency_key": f"{idem_key}-q{q_idx:02d}",
            "lesson_id": lesson_id,
            "grade_id": grade_id,
            "stage": stage,
            "learning_area_code": la_code,
            "learning_area_name": la_name,
            "strand": strand,
            "sub_strand": sub_strand,
            "outcome_id": outcome_id,
            "outcome_statement": outcome_stmt or f"Supplementary OER scope: {sub_strand}",
            "curriculum_verification_status": ver_status,
            "is_supplementary": is_supp,
            "supplementary_disclaimer": supp_disclaimer,
            "provenance": _make_v2_provenance(source_ids, scope_use_only=True),
            **q,
        }
        full_questions.append(q_item)

    lesson_item = {
        "item_id": lesson_id,
        "item_type": "LESSON",
        "idempotency_key": idem_key,
        "grade_id": grade_id,
        "stage": stage,
        "learning_area_code": la_code,
        "learning_area_name": la_name,
        "grade_and_learning_area": {"grade_id": grade_id, "stage": stage, "learning_area_code": la_code, "learning_area_name": la_name},
        "strand": strand,
        "sub_strand": sub_strand,
        "strand_and_sub_strand": {"strand": strand, "sub_strand": sub_strand},
        "outcome_id": outcome_id,
        "outcome_statement": outcome_stmt or f"Supplementary OER scope: {sub_strand}",
        "curriculum_verification_status": ver_status,
        "is_supplementary": is_supp,
        "supplementary_disclaimer": supp_disclaimer,
        # 16 Comprehensive Sections (subject-adapted)
        "lesson_title": lesson_title,
        "learning_objectives": [outcome_stmt] if outcome_stmt else [f"Explore {sub_strand} (Supplementary OER Scope — not KICD-verified)"],
        "prerequisite_knowledge": [f"Basic prior-grade familiarity with {strand.lower()}."],
        "introduction": intro,
        "teaching_explanation": explanation,
        "kenyan_examples": kenyan_examples,
        "worked_examples": worked_examples if sub_cat in ("QUANTITATIVE", "SCIENCE_TECH") else [],
        "practical_activities": practical_activities,
        "guided_practice": [f"Work through the example for {sub_strand} with your partner and explain each step."],
        "independent_practice": [f"Complete questions 1 to 4 on {sub_strand} in your notebook without hints."],
        "summary": [
            f"Key concept: {sub_strand} applies directly to everyday Kenyan life.",
            "Always check units and explain your reasoning clearly.",
        ],
        "assessment_questions": [q["item_id"] for q in full_questions],
        "correct_answers": [q["expected_answer"] for q in full_questions],
        "answer_explanations": [q["explanation"] for q in full_questions],
        "provenance": _make_v2_provenance(source_ids, scope_use_only=True),
    }

    return lesson_item, full_questions


class CheckpointedBatchOrchestrator:
    """
    Scalable batch generation manager with:
      - Checkpointing to disk after every unit
      - Idempotency keys preventing duplicate items on restart/resume
      - Pause / resume & retry counters
      - Token & USD cost ledger with hard budget stop (default $0.00 deterministic mode)
    """

    def __init__(self, job_id: str, checkpoint_dir: Path = CHECKPOINT_DIR, max_budget_usd: float = 0.0):
        self.job_id = job_id
        self.checkpoint_dir = checkpoint_dir
        self.checkpoint_path = checkpoint_dir / f"{job_id}.json"
        self.max_budget_usd = max_budget_usd
        self.state = self._load_or_init()

    def _load_or_init(self) -> dict:
        if self.checkpoint_path.exists():
            return json.loads(self.checkpoint_path.read_text(encoding="utf-8"))
        return {
            "job_id": self.job_id,
            "status": "READY",
            "paused": False,
            "completed_keys": [],
            "failed_keys": {},
            "retries": 0,
            "tokens_used": 0,
            "cost_usd": 0.0,
            "max_budget_usd": self.max_budget_usd,
            "lessons": [],
            "questions": [],
            "rejected": [],
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }

    def save(self) -> None:
        self.checkpoint_dir.mkdir(parents=True, exist_ok=True)
        self.state["updated_at"] = datetime.now(timezone.utc).isoformat()
        self.checkpoint_path.write_text(json.dumps(self.state, indent=2), encoding="utf-8")

    def pause(self) -> None:
        self.state["paused"] = True
        self.state["status"] = "PAUSED"
        self.save()

    def resume(self) -> None:
        self.state["paused"] = False
        self.state["status"] = "RUNNING"
        self.save()

    def run_batch(self, units: list[dict], existing_app_corpus: list[str], batch_limit: int | None = None) -> dict:
        if self.state["paused"]:
            return self.state
        self.state["status"] = "RUNNING"
        completed = set(self.state["completed_keys"])
        batch_seen = [q["prompt"] for q in self.state["questions"]]
        processed_this_run = 0

        for idx, unit in enumerate(units, start=1):
            if batch_limit is not None and processed_this_run >= batch_limit:
                break
            idem = make_idempotency_key(
                unit["grade_id"],
                unit["learning_area_code"],
                unit.get("sub_strand_code") or f"ss-{idx}",
                unit["id"],
            )
            if idem in completed:
                continue  # Idempotent skip — never duplicate on restart!

            if self.state["cost_usd"] > self.max_budget_usd:
                self.state["status"] = "BUDGET_HALTED"
                self.save()
                break

            lesson, questions = generate_unit_bundle(unit, idx)
            l_qa = run_all_13_checks(
                lesson,
                source_corpus=[],
                compared_source_ids=lesson["provenance"]["source_ids"],
                batch_seen=batch_seen,
                existing_app_corpus=existing_app_corpus,
            )
            lesson["qa_v2"] = l_qa
            if l_qa["passed"]:
                self.state["lessons"].append(lesson)
            else:
                self.state["rejected"].append({"item_id": lesson["item_id"], "type": "LESSON", "reasons": l_qa["failure_reasons"]})

            for q in questions:
                q_qa = run_all_13_checks(
                    q,
                    source_corpus=[],
                    compared_source_ids=q["provenance"]["source_ids"],
                    batch_seen=batch_seen,
                    existing_app_corpus=existing_app_corpus,
                )
                q["qa_v2"] = q_qa
                if q_qa["passed"]:
                    self.state["questions"].append(q)
                    batch_seen.append(q["prompt"])
                else:
                    self.state["rejected"].append({"item_id": q["item_id"], "type": "QUESTION", "reasons": q_qa["failure_reasons"]})

            completed.add(idem)
            self.state["completed_keys"] = sorted(completed)
            processed_this_run += 1
            self.save()

        if len(completed) >= len(units):
            self.state["status"] = "COMPLETED"
            self.save()
        return self.state


def run_three_stage_pilot(job_id: str = "pilot-g3-g4-g7") -> dict:
    with INVENTORY_PATH.open("r", encoding="utf-8") as f:
        inventory = json.load(f)
    with ACQ_QUEUE_PATH.open("r", encoding="utf-8") as f:
        acq_queue = json.load(f)

    units = build_pilot_units_from_inventory(inventory)
    existing_app_corpus = load_existing_app_prompts()

    orch = CheckpointedBatchOrchestrator(job_id=job_id, max_budget_usd=0.0)
    state = orch.run_batch(units, existing_app_corpus)

    # Export pilot outputs & visibility into unresolved Grade 6 & Grade 9 gaps
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    pilot_payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "job_id": job_id,
        "status": "DRAFT",
        "accuracy_disclaimer": ACCURACY_DISCLAIMER,
        "cost_usd": state["cost_usd"],
        "tokens_used": state["tokens_used"],
        "counts": {
            "units_processed": len(state["completed_keys"]),
            "lessons_passed": len(state["lessons"]),
            "questions_passed": len(state["questions"]),
            "rejected": len(state["rejected"]),
        },
        "unresolved_gaps_preserved": {
            "grade_6_missing_outcomes_sub_strands": inventory["grade_summary"]["grade-6"]["total_records"],
            "grade_9_missing_or_broken_kicd_docs": acq_queue.get("grade_9_missing_or_broken", []),
        },
        "lessons": state["lessons"],
        "questions": state["questions"],
        "rejected": state["rejected"],
    }
    (OUT_DIR / "pilot-lessons-and-questions.json").write_text(
        json.dumps(pilot_payload, indent=2), encoding="utf-8"
    )

    lines = [
        "# Jifuno Content Factory v2 — 3-Stage Pilot Report",
        "",
        f"- **Generated At**: {pilot_payload['generated_at']}",
        f"- **Cost Incurred**: `${state['cost_usd']:.2f}` (`{state['tokens_used']}` paid tokens — zero-cost pilot)",
        f"- **Lessons Passing All 13 QA Checks (`DRAFT`)**: `{len(state['lessons'])}`",
        f"- **Questions Passing All 13 QA Checks (`DRAFT`)**: `{len(state['questions'])}`",
        f"- **Rejected Items (Blocked from Admin Approval Queue)**: `{len(state['rejected'])}`",
        f"- **Disclaimer**: {ACCURACY_DISCLAIMER}",
        "",
        "## 1. Representative Pilot Coverage (Lower / Upper / Junior School)",
        "",
        "| Stage | Grade | Learning Area | Verification Status | Supplementary? | Lessons | Questions |",
        "|---|---|---|---|---|---:|---:|",
    ]
    for stage_label, gid in [("Lower Primary", "grade-3"), ("Upper Primary", "grade-4"), ("Junior School", "grade-7")]:
        ls = [l for l in state["lessons"] if l["grade_id"] == gid]
        qs = [q for q in state["questions"] if q["grade_id"] == gid]
        la = ls[0]["learning_area_name"] if ls else "—"
        vs = ls[0]["curriculum_verification_status"] if ls else "—"
        supp = "YES (OER Scope Only)" if (ls and ls[0]["is_supplementary"]) else "NO"
        lines.append(f"| {stage_label} | `{gid}` | {la} | `{vs}` | {supp} | {len(ls)} | {len(qs)} |")

    lines.extend([
        "",
        "## 2. Unresolved Grade 6 & Grade 9 Gaps Preserved",
        f"- **Grade 6**: `{inventory['grade_summary']['grade-6']['total_records']}` sub-strands with `0` extracted KICD outcomes (kept visible; no outcomes invented).",
    ])
    for g9 in acq_queue.get("grade_9_missing_or_broken", []):
        lines.append(f"- **Grade 9 (`{g9['learning_area_code']}`)**: `{g9['blocker_status']}` — {g9['learning_area_name']}.")

    (OUT_DIR / "pilot-report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return pilot_payload


if __name__ == "__main__":
    res = run_three_stage_pilot()
    c = res["counts"]
    print(
        f"PILOT DONE: {c['units_processed']} units | {c['lessons_passed']} lessons, "
        f"{c['questions_passed']} questions passed all 13 QA checks (DRAFT) | {c['rejected']} rejected"
    )
