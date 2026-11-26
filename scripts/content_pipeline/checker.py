#!/usr/bin/env python3
"""
Step 3: Automated Quality, Accuracy, Originality & Kenyan-Context Checks.

Enforces mandatory automated checks:
  1. Programmatic Math Recomputation (exact arithmetic, Fraction, Decimal, GCD/LCM, prime).
  2. Distractor Check (exactly one option equals computed answer; no distractor equivalent to it
     or to another option, e.g. rejecting 1/2 alongside 0.5).
  3. Source Similarity Guard (4-gram containment <= 0.15 AND zero shared sentences >= 6 words),
     explicitly listing which fetched scope sources were compared (not a general originality claim).
  4. Duplicate Detection (within batch + against all existing questions in data/cbe_database.json).
  5. Reading-Level / Clarity Check:
       - Lessons ONLY: Flesch-Kincaid Grade Level (strict threshold <= 10.0 for Grade 7, no exemptions).
       - Questions ONLY: max sentence length <= 20 words + required technical-term consistency check.
  6. Kenyan Context Verification (rejects US/South African defaults like $, USD, ZAR, miles, Fahrenheit).
  7. Template-Variety Analysis: counts shared stem patterns per topic and flags any topic where > 50%
     of questions share a single stem pattern.
"""

import ast
import json
import math
import operator
import re
from collections import Counter, defaultdict
from decimal import Decimal
from fractions import Fraction
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
MAX_NGRAM_SIMILARITY = 0.15
DUP_JACCARD_THRESHOLD = 0.75
MAX_QUESTION_SENTENCE_WORDS = 20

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


def parse_numeric_value(raw_text: str) -> Fraction | None:
    """Parse an option or answer string (KES, units, %, fractions, mixed numbers, decimals, unicode minus) into an exact Fraction."""
    s = str(raw_text or "").strip()
    s = s.replace("\u2212", "-").replace(",", "")
    # Remove currency and common metric units
    s = re.sub(r"\b(KES|KSh|km|kg|litres?|minutes?|baskets?|books?|packets?|bottles?|°C|C)\b", "", s, flags=re.I)
    s = s.replace("°", "").replace("%", "").strip()

    # Mixed number e.g. "1 1/4" or "-1 1/4"
    m_mix = re.fullmatch(r"([+-]?\d+)\s+(\d+)/(\d+)", s)
    if m_mix:
        whole = int(m_mix.group(1))
        num, den = int(m_mix.group(2)), int(m_mix.group(3))
        if den == 0:
            return None
        sign = -1 if whole < 0 else 1
        return Fraction(whole, 1) + sign * Fraction(num, den)

    # Simple fraction e.g. "5/4" or "-3/5"
    m_frac = re.fullmatch(r"([+-]?\d+)\s*/\s*(\d+)", s)
    if m_frac:
        den = int(m_frac.group(2))
        return Fraction(int(m_frac.group(1)), den) if den != 0 else None

    # Integer or decimal e.g. "0.5", "722.00", "-13"
    m_dec = re.fullmatch(r"[+-]?\d+(?:\.\d+)?", s)
    if m_dec:
        return Fraction(Decimal(s))

    return None


def verify_question_math(question: dict) -> tuple[bool, str, str]:
    spec = question.get("math_spec")
    if not spec:
        return True, "NO_MATH_SPEC", ""
    try:
        recomputed = recompute_math_answer(spec)
    except Exception as exc:
        return False, "RECOMPUTE_ERROR", str(exc)

    expected_frac = parse_numeric_value(str(question.get("expected_answer", "")))
    recomputed_frac = parse_numeric_value(recomputed)
    if expected_frac is None or recomputed_frac is None:
        if str(question.get("expected_answer", "")).strip() == recomputed:
            return True, "VERIFIED", recomputed
        return False, "ANSWER_MISMATCH", f"Expected '{question.get('expected_answer')}' != recomputed '{recomputed}'"

    if expected_frac != recomputed_frac:
        return False, "ANSWER_MISMATCH", f"Expected '{question.get('expected_answer')}' != recomputed '{recomputed}'"

    return True, "VERIFIED", recomputed


def check_distractors(question: dict, recomputed_str: str) -> tuple[bool, str]:
    """
    Verify that:
      1. Exactly one option equals the computed correct value.
      2. No distractor is numerically equivalent to the correct value (e.g. 1/2 vs 0.5).
      3. No two distractors are numerically equivalent to each other.
    """
    options = question.get("options") or {}
    correct_key = question.get("correct_option", "")
    target_val = parse_numeric_value(recomputed_str)
    if target_val is None:
        return True, "NON_NUMERIC_SKIPPED"

    matching_keys = []
    seen_values: dict[Fraction, str] = {}
    for key, text in options.items():
        val = parse_numeric_value(text)
        if val is None:
            return False, f"UNPARSEABLE_OPTION ({key}: '{text}')"
        if val == target_val:
            matching_keys.append(key)
        if val in seen_values:
            return False, f"EQUIVALENT_OPTIONS ({seen_values[val]} and {key} both equal {val})"
        seen_values[val] = key

    if len(matching_keys) == 0:
        return False, f"NO_CORRECT_OPTION (computed {target_val} missing from options)"
    if len(matching_keys) > 1:
        return False, f"MULTIPLE_CORRECT_OPTIONS ({matching_keys} all equal {target_val})"
    if matching_keys[0] != correct_key:
        return False, f"WRONG_CORRECT_KEY (key '{correct_key}' marked, but '{matching_keys[0]}' equals {target_val})"
    return True, "OK"


def _word_tokens(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+", text.lower())


def _ngrams(tokens: list[str], n: int = 4) -> set[tuple[str, ...]]:
    if len(tokens) < n:
        return {tuple(tokens)} if tokens else set()
    return {tuple(tokens[i : i + n]) for i in range(len(tokens) - n + 1)}


def _sentences(text: str) -> list[str]:
    parts = re.split(r"[.!?]+", text)
    return [re.sub(r"\s+", " ", p).strip().lower() for p in parts if len(_word_tokens(p)) >= 6]


def check_source_similarity(
    text: str,
    source_corpus: list[str],
    compared_source_ids: list[str] | None = None,
    threshold: float = MAX_NGRAM_SIMILARITY,
) -> tuple[bool, float, str, list[str]]:
    """
    Compares text ONLY against the fetched scope sources in `source_corpus`.
    Always returns `compared_source_ids` and never claims a general originality guarantee.
    """
    src_ids = list(compared_source_ids or [])
    if not source_corpus:
        return True, 0.0, "NO_FETCHED_SCOPE_SOURCES_TO_COMPARE", src_ids

    item_tokens = _word_tokens(text)
    item_ngrams = _ngrams(item_tokens, 4)
    item_sents = set(_sentences(text))
    if not item_ngrams:
        return True, 0.0, f"OK (checked only against: {', '.join(src_ids) or 'fetched_corpus'})", src_ids

    max_sim = 0.0
    for src in source_corpus:
        src_sents = set(_sentences(src))
        shared_sents = item_sents & src_sents
        if shared_sents:
            return False, 1.0, f"EXACT_SENTENCE_OVERLAP against [{', '.join(src_ids)}]: '{next(iter(shared_sents))[:80]}'", src_ids
        src_ngrams = _ngrams(_word_tokens(src), 4)
        if not src_ngrams:
            continue
        overlap = len(item_ngrams & src_ngrams)
        sim = overlap / len(item_ngrams)
        if sim > max_sim:
            max_sim = sim

    scope_note = f"checked only against fetched scope sources: {', '.join(src_ids) or 'provided_corpus'}"
    if max_sim > threshold:
        return False, round(max_sim, 4), f"SIMILARITY_ABOVE_THRESHOLD ({max_sim:.3f} > {threshold}; {scope_note})", src_ids
    return True, round(max_sim, 4), f"OK ({scope_note})", src_ids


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


def check_lesson_reading_level(text: str, target_grade: int = 7) -> tuple[bool, float, str]:
    """Strict Flesch-Kincaid Grade Level check applied to LESSONS ONLY (no maths-vocab exemptions)."""
    fkgl, max_words = compute_flesch_kincaid_grade(text)
    min_g = max(1.0, target_grade - 4.0)
    max_g = target_grade + 3.0
    if max_words > 30:
        return False, fkgl, f"LESSON_SENTENCE_TOO_LONG ({max_words} words > 30)"
    if fkgl > max_g:
        return False, fkgl, f"READING_LEVEL_TOO_HIGH (FKGL {fkgl} > {max_g} for Grade {target_grade})"
    if fkgl < min_g and len(re.findall(r"[A-Za-z]+", text)) > 20:
        return False, fkgl, f"READING_LEVEL_TOO_LOW (FKGL {fkgl} < {min_g} for Grade {target_grade})"
    return True, fkgl, "OK"


def check_question_clarity_and_terms(question: dict, max_words: int = MAX_QUESTION_SENTENCE_WORDS) -> tuple[bool, int, str]:
    """
    Question-specific readability & technical-term check:
      1. Every sentence in prompt and explanation must be <= `max_words` (20 words).
      2. Required technical terms match the question's `math_spec` operation cleanly
         (e.g., GCD questions must not confuse GCD with LCM, prime questions must use prime/factor terms).
    """
    combined = f"{question.get('prompt', '')} {question.get('explanation', '')}"
    # Avoid splitting on decimal points like 12.6 or 180.50 while still splitting after sentence-ending digits like "48."
    sents = [s.strip() for s in re.split(r"(?:\.(?!\d)|[!?])+", combined) if s.strip()]
    longest = max((len(re.findall(r"[A-Za-z0-9]+", s)) for s in sents), default=0)
    if longest > max_words:
        return False, longest, f"QUESTION_SENTENCE_TOO_LONG ({longest} words > {max_words})"

    low = combined.lower()
    op = (question.get("math_spec") or {}).get("op", "")
    if op == "gcd" and "lcm" in low and "gcd" not in low:
        return False, longest, "TERM_MISMATCH: math_spec is gcd but text references LCM"
    if op == "lcm" and "gcd" in low and "lcm" not in low:
        return False, longest, "TERM_MISMATCH: math_spec is lcm but text references GCD"
    if op == "is_prime" and "prime" not in low:
        return False, longest, "MISSING_TERM: is_prime question must use term 'prime'"
    if op == "round_nearest" and "round" not in low:
        return False, longest, "MISSING_TERM: round_nearest question must use term 'round'"
    if op.startswith("fraction_") and not any(k in low for k in ("fraction", "denominator", "reciprocal", "simpl", "/")):
        return False, longest, "MISSING_TERM: fraction question must reference fraction terminology"

    return True, longest, "OK"


def check_kenyan_context(text: str) -> tuple[bool, str]:
    for pat, label in FORBIDDEN_NON_KENYAN_PATTERNS:
        if re.search(pat, text, flags=re.I):
            return False, f"NON_KENYAN_DEFAULT: {label}"
    return True, "OK"


KENYAN_PLACES_RE = re.compile(
    r"\b(Kenya|Nairobi|Nakuru|Kisumu|Mombasa|Eldoret|Kiambu|Meru|Kericho|Nyeri|Machakos|Nyandarua|Kakamega|Naivasha|Mwea|Trans Nzoia|Mount Kenya)\b",
    re.I,
)
NAMES_RE = re.compile(r"\b(Amina|Wanjiku|Ochieng|Kamau|Atieno|Kipchoge)\b", re.I)


def extract_stem_pattern(prompt: str) -> str:
    """Normalize a question prompt into a structural stem pattern for template-variety analysis."""
    s = prompt.strip()
    s = re.sub(r"KES\s*[\-−]?\d[\d,]*(?:\.\d+)?", "<KES>", s, flags=re.I)
    s = re.sub(r"[\-−]?\d[\d,]*(?:/\d+|\.\d+)?", "<NUM>", s)
    s = KENYAN_PLACES_RE.sub("<PLACE>", s)
    s = NAMES_RE.sub("<NAME>", s)
    words = re.findall(r"<[A-Z]+>|[a-z]+", s.lower())
    # Use first 4 normalized tokens to group structural stem patterns (e.g. "evaluate <num>", "find the <word>")
    return " ".join(words[:4])


def analyze_template_variety(questions: list[dict]) -> dict:
    """Count shared stem patterns per topic and flag any topic where > 50% share one pattern."""
    by_topic: dict[str, list[dict]] = defaultdict(list)
    for q in questions:
        by_topic[q["topic_id"]].append(q)

    topics_report = {}
    flagged_topics = []
    for tid, qlist in sorted(by_topic.items()):
        patterns = Counter(extract_stem_pattern(q["prompt"]) for q in qlist)
        top_pattern, top_count = patterns.most_common(1)[0] if patterns else ("", 0)
        share = round(top_count / len(qlist), 3) if qlist else 0.0
        flagged = top_count > (len(qlist) / 2)
        if flagged:
            flagged_topics.append(tid)
        topics_report[tid] = {
            "question_count": len(qlist),
            "unique_patterns": len(patterns),
            "top_pattern": top_pattern,
            "top_pattern_count": top_count,
            "top_pattern_share": share,
            "flagged_low_variety": flagged,
            "pattern_counts": dict(patterns),
        }

    return {
        "flagged_topics": flagged_topics,
        "by_topic": topics_report,
    }


def run_all_checks(
    lessons: list[dict],
    questions: list[dict],
    source_corpus: list[str],
    existing_app_prompts: list[str],
    compared_source_ids: list[str] | None = None,
    target_grade: int = 7,
) -> dict:
    accepted_lessons = []
    accepted_questions = []
    rejected = []
    seen_prompts: list[str] = []
    src_ids = list(compared_source_ids or [])

    for les in lessons:
        full_text = f"{les['title']}. {les['explanation']} {les['worked_example']['problem']}"
        sim_ok, sim_score, sim_msg, sim_sources = check_source_similarity(full_text, source_corpus, src_ids)
        rl_ok, fkgl, rl_msg = check_lesson_reading_level(les["explanation"], target_grade)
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
            "distractor_check": "N/A",
            "similarity_score": sim_score,
            "similarity_sources_compared": sim_sources,
            "similarity_scope_note": f"Compared only against fetched scope sources ({', '.join(sim_sources) or 'none'}); not a general originality guarantee.",
            "fk_grade_level": fkgl,
            "max_sentence_words": compute_flesch_kincaid_grade(les["explanation"])[1],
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
        dist_ok, dist_msg = check_distractors(q, math_detail) if math_ok and math_detail else (False, "SKIPPED_MATH_FAILED")
        sim_ok, sim_score, sim_msg, sim_sources = check_source_similarity(full_text, source_corpus, src_ids)
        dup_ok, dup_msg = check_duplicate(q["prompt"], seen_prompts, existing_app_prompts)
        q_ok, max_w, q_msg = check_question_clarity_and_terms(q)
        ke_ok, ke_msg = check_kenyan_context(full_text)

        reasons = []
        if not math_ok:
            reasons.append(f"{math_status}: {math_detail}")
        if not dist_ok:
            reasons.append(f"DISTRACTOR_FAIL: {dist_msg}")
        if not sim_ok:
            reasons.append(sim_msg)
        if not dup_ok:
            reasons.append(dup_msg)
        if not q_ok:
            reasons.append(q_msg)
        if not ke_ok:
            reasons.append(ke_msg)

        q["checks"] = {
            "math_recomputed": f"{math_status} ({math_detail})" if math_detail else math_status,
            "distractor_check": dist_msg,
            "similarity_score": sim_score,
            "similarity_sources_compared": sim_sources,
            "similarity_scope_note": f"Compared only against fetched scope sources ({', '.join(sim_sources) or 'none'}); not a general originality guarantee.",
            "fk_grade_level": "N/A (lessons only)",
            "max_sentence_words": max_w,
            "terms_check": q_msg,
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

    variety = analyze_template_variety(accepted_questions)
    return {
        "accepted_lessons": accepted_lessons,
        "accepted_questions": accepted_questions,
        "rejected": rejected,
        "template_variety": variety,
    }
