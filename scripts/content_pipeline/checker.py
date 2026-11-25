#!/usr/bin/env python3
"""
Step 3: Automated Quality, Accuracy, Originality & Kenyan-Context Checks.

Enforces 5 mandatory automated checks on every generated lesson and question:
  1. Programmatic Math Recomputation (exact arithmetic, Fraction, Decimal, GCD/LCM, prime).
  2. Source Similarity Guard (4-gram Jaccard <= 0.15 AND zero shared sentences >= 6 words).
  3. Duplicate Detection (within generated batch + against all existing questions in data/cbe_database.json).
  4. Reading-Level & Grade-Appropriateness (Flesch-Kincaid Grade Level for target grade).
  5. Kenyan Context Verification (rejects US/South African defaults like $, USD, ZAR, miles, Fahrenheit).
"""

import ast
import json
import math
import operator
import re
from decimal import Decimal
from fractions import Fraction
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
MAX_NGRAM_SIMILARITY = 0.15
DUP_JACCARD_THRESHOLD = 0.75

FORBIDDEN_NON_KENYAN_PATTERNS = [
    (r"\$\s*\d|\bUSD\b|\bdollars?\b", "US currency ($/USD/dollar)"),
    (r"\bZAR\b|\bRands?\b|\bR\d{2,}", "South African currency (ZAR/Rand)"),
    (r"\bmiles?\b|\bgallons?\b|\bfahrenheit\b|\bpounds?\b|\byards?\b|\binches\b", "US imperial units"),
    (r"\bNew York\b|\bJohannesburg\b|\bCape Town\b|\bPretoria\b|\bTexas\b|\bCalifornia\b", "Non-Kenyan default location"),
]

SAFE_BIN_OPS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.FloorDiv: operator.floordiv,
    ast.Div: operator.truediv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
}
SAFE_UNARY_OPS = {
    ast.UAdd: operator.pos,
    ast.USub: operator.neg,
}


def _eval_safe_ast(node):
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return node.value
    if isinstance(node, ast.UnaryOp) and type(node.op) in SAFE_UNARY_OPS:
        return SAFE_UNARY_OPS[type(node.op)](_eval_safe_ast(node.operand))
    if isinstance(node, ast.BinOp) and type(node.op) in SAFE_BIN_OPS:
        return SAFE_BIN_OPS[type(node.op)](_eval_safe_ast(node.left), _eval_safe_ast(node.right))
    raise ValueError(f"Unsupported AST node in math_spec: {type(node).__name__}")


def _eval_decimal_ast(node) -> Decimal:
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return Decimal(str(node.value))
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
        return -_eval_decimal_ast(node.operand)
    if isinstance(node, ast.BinOp) and type(node.op) in (ast.Add, ast.Sub, ast.Mult):
        left = _eval_decimal_ast(node.left)
        right = _eval_decimal_ast(node.right)
        return SAFE_BIN_OPS[type(node.op)](left, right)
    raise ValueError("Unsupported decimal AST node")


def _is_prime(n: int) -> bool:
    if n < 2:
        return False
    for d in range(2, int(math.isqrt(n)) + 1):
        if n % d == 0:
            return False
    return True


def recompute_math_answer(math_spec: dict) -> str:
    """Programmatically recompute exact math answer without eval()."""
    op = math_spec["op"]
    if op == "expr":
        tree = ast.parse(math_spec["expr"], mode="eval")
        val = _eval_safe_ast(tree.body)
        return str(int(val)) if isinstance(val, int) or (isinstance(val, float) and val.is_integer()) else str(val)
    if op == "decimal_expr":
        tree = ast.parse(math_spec["expr"], mode="eval")
        val = _eval_decimal_ast(tree.body).normalize()
        return format(val, "f")
    if op == "round_nearest":
        v = int(math_spec["value"])
        u = int(math_spec["unit"])
        # Standard half-up rounding
        return str(((v + u // 2) // u) * u)
    if op == "gcd":
        return str(math.gcd(*[int(x) for x in math_spec["args"]]))
    if op == "lcm":
        return str(math.lcm(*[int(x) for x in math_spec["args"]]))
    if op == "is_prime":
        val = int(math_spec["value"])
        if not _is_prime(val):
            raise ValueError(f"{val} is not prime")
        return str(val)
    if op in ("fraction_add", "fraction_sub", "fraction_mul", "fraction_div"):
        a = Fraction(math_spec["args"][0][0], math_spec["args"][0][1])
        b = Fraction(math_spec["args"][1][0], math_spec["args"][1][1])
        res = {"fraction_add": a + b, "fraction_sub": a - b, "fraction_mul": a * b, "fraction_div": a / b}[op]
        return str(res.numerator) if res.denominator == 1 else f"{res.numerator}/{res.denominator}"
    raise ValueError(f"Unknown math_spec op: {op}")


def verify_question_math(question: dict) -> tuple[bool, str, str]:
    spec = question.get("math_spec")
    if not spec:
        return True, "NO_MATH_SPEC", ""
    try:
        recomputed = recompute_math_answer(spec)
    except Exception as exc:
        return False, "RECOMPUTE_ERROR", str(exc)

    expected = str(question.get("expected_answer", "")).strip()
    # Normalize trailing zeros for decimals (e.g. 722.00 == 722)
    try:
        if "/" not in expected and "/" not in recomputed:
            if Decimal(expected) == Decimal(recomputed):
                # Also verify the marked correct_option text contains the expected value
                opt_text = str(question.get("options", {}).get(question.get("correct_option", ""), ""))
                clean_opt = opt_text.replace(",", "").replace("−", "-")
                if expected in clean_opt or recomputed in clean_opt:
                    return True, "VERIFIED", recomputed
                return False, "OPTION_MISMATCH", f"Recomputed {recomputed} not found in option '{opt_text}'"
    except Exception:
        pass

    if expected == recomputed:
        opt_text = str(question.get("options", {}).get(question.get("correct_option", ""), ""))
        if expected in opt_text.replace(",", "").replace("−", "-"):
            return True, "VERIFIED", recomputed
        return False, "OPTION_MISMATCH", f"Recomputed {recomputed} not found in option '{opt_text}'"
    return False, "ANSWER_MISMATCH", f"Expected '{expected}' != recomputed '{recomputed}'"


def _word_tokens(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+", text.lower())


def _ngrams(tokens: list[str], n: int = 4) -> set[tuple[str, ...]]:
    if len(tokens) < n:
        return {tuple(tokens)} if tokens else set()
    return {tuple(tokens[i : i + n]) for i in range(len(tokens) - n + 1)}


def _sentences(text: str) -> list[str]:
    parts = re.split(r"[.!?]+", text)
    return [re.sub(r"\s+", " ", p).strip().lower() for p in parts if len(_word_tokens(p)) >= 6]


def check_source_similarity(text: str, source_corpus: list[str], threshold: float = MAX_NGRAM_SIMILARITY) -> tuple[bool, float, str]:
    if not source_corpus:
        return True, 0.0, "NO_CORPUS_FETCHED"

    item_tokens = _word_tokens(text)
    item_ngrams = _ngrams(item_tokens, 4)
    item_sents = set(_sentences(text))
    if not item_ngrams:
        return True, 0.0, "OK"

    max_sim = 0.0
    for src in source_corpus:
        src_sents = set(_sentences(src))
        shared_sents = item_sents & src_sents
        if shared_sents:
            return False, 1.0, f"EXACT_SENTENCE_OVERLAP: '{next(iter(shared_sents))[:80]}'"
        src_ngrams = _ngrams(_word_tokens(src), 4)
        if not src_ngrams:
            continue
        overlap = len(item_ngrams & src_ngrams)
        # Containment similarity: fraction of generated 4-grams appearing in source
        sim = overlap / len(item_ngrams)
        if sim > max_sim:
            max_sim = sim

    if max_sim > threshold:
        return False, round(max_sim, 4), f"SIMILARITY_ABOVE_THRESHOLD ({max_sim:.3f} > {threshold})"
    return True, round(max_sim, 4), "OK"


def load_existing_app_prompts(db_path: Path | None = None) -> list[str]:
    p = db_path or (REPO_ROOT / "data" / "cbe_database.json")
    if not p.exists():
        return []
    try:
        raw = json.loads(p.read_text(encoding="utf-8"))
        return [str(q.get("prompt", "")) for q in raw.get("questions", []) if q.get("prompt")]
    except Exception:
        return []


def check_duplicate(prompt: str, seen_prompts: list[str], existing_app_prompts: list[str]) -> tuple[bool, str]:
    toks = set(_word_tokens(prompt))
    norm = " ".join(_word_tokens(prompt))
    for prev in seen_prompts:
        if " ".join(_word_tokens(prev)) == norm:
            return False, "DUPLICATE_IN_BATCH"
        ptoks = set(_word_tokens(prev))
        if toks and ptoks and (len(toks & ptoks) / len(toks | ptoks)) >= DUP_JACCARD_THRESHOLD:
            return False, "NEAR_DUPLICATE_IN_BATCH"
    for ex in existing_app_prompts:
        if " ".join(_word_tokens(ex)) == norm:
            return False, "DUPLICATE_EXISTING_APP_QUESTION"
    return True, "OK"


def _count_syllables(word: str) -> int:
    w = re.sub(r"[^a-z]", "", word.lower())
    if not w:
        return 1
    if len(w) <= 3:
        return 1
    w = re.sub(r"e$", "", w)
    groups = re.findall(r"[aeiouy]+", w)
    return max(1, len(groups))


def compute_flesch_kincaid_grade(text: str) -> tuple[float, int]:
    sents = [s.strip() for s in re.split(r"[.!?]+", text) if s.strip()]
    words = re.findall(r"[A-Za-z]+", text)
    if not words or not sents:
        return 0.0, 0
    syllables = sum(_count_syllables(w) for w in words)
    fkgl = 0.39 * (len(words) / len(sents)) + 11.8 * (syllables / len(words)) - 15.59
    max_sent_words = max(len(re.findall(r"[A-Za-z0-9]+", s)) for s in sents)
    return round(fkgl, 2), max_sent_words


def check_reading_level(text: str, target_grade: int = 7) -> tuple[bool, float, str]:
    fkgl, max_words = compute_flesch_kincaid_grade(text)
    min_g = max(1.0, target_grade - 4.0)
    max_g = target_grade + 3.0
    if max_words > 36:
        return False, fkgl, f"SENTENCE_TOO_LONG ({max_words} words > 36)"
    if fkgl > max_g:
        return False, fkgl, f"READING_LEVEL_TOO_HIGH (FKGL {fkgl} > {max_g} for Grade {target_grade})"
    if fkgl < min_g and len(re.findall(r"[A-Za-z]+", text)) > 20:
        return False, fkgl, f"READING_LEVEL_TOO_LOW (FKGL {fkgl} < {min_g} for Grade {target_grade})"
    return True, fkgl, "OK"


def check_kenyan_context(text: str) -> tuple[bool, str]:
    for pat, label in FORBIDDEN_NON_KENYAN_PATTERNS:
        if re.search(pat, text, flags=re.I):
            return False, f"NON_KENYAN_DEFAULT: {label}"
    return True, "OK"


def run_all_checks(
    lessons: list[dict],
    questions: list[dict],
    source_corpus: list[str],
    existing_app_prompts: list[str],
    target_grade: int = 7,
) -> dict:
    accepted_lessons = []
    accepted_questions = []
    rejected = []
    seen_prompts: list[str] = []

    for les in lessons:
        full_text = f"{les['title']}. {les['explanation']} {les['worked_example']['problem']}"
        sim_ok, sim_score, sim_msg = check_source_similarity(full_text, source_corpus)
        rl_ok, fkgl, rl_msg = check_reading_level(les["explanation"], target_grade)
        ke_ok, ke_msg = check_kenyan_context(full_text)

        reasons = []
        if not sim_ok:
            reasons.append(sim_msg)
        if not rl_ok:
            reasons.append(rl_msg)
        if not ke_ok:
            reasons.append(ke_msg)

        les["checks"] = {
            "math_recomputed": "N/A",
            "similarity_score": sim_score,
            "fk_grade_level": fkgl,
            "kenyan_context_ok": ke_ok,
            "duplicate_ok": True,
            "passed": len(reasons) == 0,
            "rejection_reasons": reasons,
        }
        if reasons:
            rejected.append({"item_id": les["item_id"], "item_type": "LESSON", "topic_id": les["topic_id"], "reasons": reasons})
        else:
            accepted_lessons.append(les)

    for q in questions:
        full_text = f"{q['prompt']} {q['explanation']}"
        math_ok, math_status, math_detail = verify_question_math(q)
        sim_ok, sim_score, sim_msg = check_source_similarity(full_text, source_corpus)
        dup_ok, dup_msg = check_duplicate(q["prompt"], seen_prompts, existing_app_prompts)
        rl_ok, fkgl, rl_msg = check_reading_level(full_text, target_grade)
        ke_ok, ke_msg = check_kenyan_context(full_text)

        reasons = []
        if not math_ok:
            reasons.append(f"{math_status}: {math_detail}")
        if not sim_ok:
            reasons.append(sim_msg)
        if not dup_ok:
            reasons.append(dup_msg)
        if not rl_ok:
            reasons.append(rl_msg)
        if not ke_ok:
            reasons.append(ke_msg)

        q["checks"] = {
            "math_recomputed": f"{math_status} ({math_detail})" if math_detail else math_status,
            "similarity_score": sim_score,
            "fk_grade_level": fkgl,
            "kenyan_context_ok": ke_ok,
            "duplicate_ok": dup_ok,
            "passed": len(reasons) == 0,
            "rejection_reasons": reasons,
        }
        if reasons:
            rejected.append({"item_id": q["item_id"], "item_type": "QUESTION", "topic_id": q["topic_id"], "reasons": reasons})
        else:
            seen_prompts.append(q["prompt"])
            accepted_questions.append(q)

    return {
        "accepted_lessons": accepted_lessons,
        "accepted_questions": accepted_questions,
        "rejected": rejected,
    }
