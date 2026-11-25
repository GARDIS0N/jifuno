#!/usr/bin/env python3
"""
Step 1: OER Topic-Level Scope Extractor (robots.txt-respecting).

Uses ONLY `OPEN`-licensed sources recorded in docs/content/source-register.md
to collect topic-level scope (which topics a grade covers) — NEVER copying or
paraphrasing passages, questions, or worked examples.

Rules enforced:
  - Checks robots.txt via urllib.robotparser before every HTTP GET.
  - Records the exact source URL and source_id for every discovered topic.
  - Flags any topic seen in only 1 source as `UNVERIFIED`.
  - Saves short fetched heading/snippet text ONLY as a similarity-check corpus
    so checker.py can verify zero sentence overlap in generated content.
"""

import json
import re
import ssl
import urllib.parse
import urllib.request
import urllib.robotparser
from datetime import datetime, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
HEADERS = {"User-Agent": "JifunoContentScopeBot/1.0 (+https://jifuno.com; educational-scope-check)"}
SSL_CTX = ssl.create_default_context()

# Strictly OPEN sources from docs/content/source-register.md
OPEN_SCOPE_SOURCES = {
    ("grade-7", "MATH"): [
        {
            "source_id": "SRC-SIYAVULA-MATH-G7",
            "name": "Siyavula Open Textbooks (Grade 7 Mathematics, Web HTML)",
            "licence": "CC-BY-3.0",
            "url": "https://www.siyavula.com/read/za/mathematics/grade-7",
            "topic_keywords": {
                "whole-numbers-place-value": ["whole numbers", "place value", "ordering", "comparing", "rounding"],
                "factors-multiples-primes": ["multiples", "factors", "prime", "hcf", "lcm", "gcd", "exponents"],
                "fractions-decimals": ["common fractions", "fractions", "decimal fractions", "decimals", "percentages"],
                "integers-number-line": ["integers", "negative", "number line"],
                "number-patterns-sequences": ["numeric and geometric patterns", "patterns", "sequences"],
            },
        },
        {
            "source_id": "SRC-IM-68-MATH",
            "name": "Illustrative Mathematics Grade 7 (Open Up Resources CC BY 4.0)",
            "licence": "CC-BY-4.0",
            "url": "https://access.openupresources.org/curricula/our6-8math/en/grade-7/index.html",
            "topic_keywords": {
                "whole-numbers-place-value": ["scale", "proportional", "whole numbers", "operations"],
                "factors-multiples-primes": ["factors", "multiples", "equivalent"],
                "fractions-decimals": ["rational number", "fractions", "decimals", "percentages", "proportional"],
                "integers-number-line": ["rational number arithmetic", "negative", "integers", "signed"],
                "angles-triangles-geometry": ["angles", "triangles", "prisms"],
            },
        },
        {
            "source_id": "SRC-WIKIBOOKS-MATH-G7",
            "name": "Wikibooks Junior High / Grade 7 Mathematics",
            "licence": "CC-BY-SA-4.0",
            "url": "https://en.wikibooks.org/wiki/Pre-Algebra",
            "topic_keywords": {
                "whole-numbers-place-value": ["whole numbers", "place value", "rounding", "order of operations"],
                "factors-multiples-primes": ["factors", "multiples", "prime", "greatest common", "least common"],
                "fractions-decimals": ["fractions", "decimals", "percents", "ratios"],
                "integers-number-line": ["integers", "negative numbers", "number line", "absolute value"],
            },
        },
    ]
}

TOPIC_CATALOG = {
    "whole-numbers-place-value": {
        "strand": "Numbers",
        "topic_id": "g7-math-numbers-01",
        "title": "Whole Numbers, Place Value and Rounding",
        "sub_skills": ["Place value up to hundreds of millions", "Total value of digits", "Rounding to nearest 1000 and 10000", "Order of operations (BODMAS)"],
    },
    "factors-multiples-primes": {
        "strand": "Numbers",
        "topic_id": "g7-math-numbers-02",
        "title": "Factors, Multiples, Prime Factorisation, GCD and LCM",
        "sub_skills": ["Divisibility tests", "Prime factorisation", "Greatest Common Divisor (GCD)", "Least Common Multiple (LCM)"],
    },
    "fractions-decimals": {
        "strand": "Numbers",
        "topic_id": "g7-math-numbers-03",
        "title": "Operations on Fractions, Decimals and Percentages",
        "sub_skills": ["Adding and subtracting mixed fractions", "Multiplying and dividing fractions", "Decimal operations", "Percentage increase and discount"],
    },
    "integers-number-line": {
        "strand": "Numbers",
        "topic_id": "g7-math-numbers-04",
        "title": "Integers and Operations on the Number Line",
        "sub_skills": ["Ordering positive and negative integers", "Adding and subtracting integers", "Temperature and elevation differences", "Multiplying and dividing integers"],
    },
    "number-patterns-sequences": {
        "strand": "Numbers",
        "topic_id": "g7-math-numbers-05",
        "title": "Number Patterns and Sequences",
        "sub_skills": ["Arithmetic sequences", "Finding next terms and rules"],
    },
    "angles-triangles-geometry": {
        "strand": "Geometry",
        "topic_id": "g7-math-geometry-01",
        "title": "Angles and Triangles",
        "sub_skills": ["Angle relationships", "Triangle angle sum"],
    },
}


def check_robots_allowed(url: str) -> tuple[bool, str]:
    parsed = urllib.parse.urlparse(url)
    robots_url = f"{parsed.scheme}://{parsed.netloc}/robots.txt"
    rp = urllib.robotparser.RobotFileParser()
    try:
        req = urllib.request.Request(robots_url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=12, context=SSL_CTX) as resp:
            content = resp.read().decode("utf-8", errors="replace")
        rp.parse(content.splitlines())
        allowed = rp.can_fetch(HEADERS["User-Agent"], url)
        return allowed, "ALLOWED_BY_ROBOTS" if allowed else "DISALLOWED_BY_ROBOTS"
    except Exception as exc:
        # If robots.txt cannot be fetched, fail safe (do not scrape)
        return False, f"ROBOTS_UNREACHABLE: {exc}"


def fetch_page_text(url: str) -> tuple[bool, str, str]:
    allowed, robots_status = check_robots_allowed(url)
    if not allowed:
        return False, robots_status, ""
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=20, context=SSL_CTX) as resp:
            html = resp.read().decode("utf-8", errors="replace")
        # Strip scripts/styles and extract plain text for topic keyword & similarity corpus only
        cleaned = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", html, flags=re.S | re.I)
        plain = re.sub(r"<[^>]+>", " ", cleaned)
        plain = re.sub(r"\s+", " ", plain).strip()
        return True, f"HTTP_{resp.status}_{robots_status}", plain[:40000]
    except Exception as exc:
        return False, f"FETCH_ERROR: {exc}", ""


def extract_scope(grade_id: str, learning_area_code: str, strand_filter: str | None = None, live_fetch: bool = True) -> dict:
    sources = OPEN_SCOPE_SOURCES.get((grade_id, learning_area_code.upper()), [])
    source_results = []
    topic_hits: dict[str, list[dict]] = {}
    reference_corpus_texts: list[str] = []

    for src in sources:
        if live_fetch:
            ok, status, text = fetch_page_text(src["url"])
        else:
            ok, status, text = False, "OFFLINE_SKIPPED", ""

        matched_slugs = []
        low_text = text.lower()
        if ok and low_text:
            reference_corpus_texts.append(text)
            for slug, kws in src["topic_keywords"].items():
                if any(kw.lower() in low_text for kw in kws):
                    matched_slugs.append(slug)
                    topic_hits.setdefault(slug, []).append(
                        {
                            "source_id": src["source_id"],
                            "source_name": src["name"],
                            "source_url": src["url"],
                            "licence": src["licence"],
                        }
                    )

        source_results.append(
            {
                "source_id": src["source_id"],
                "name": src["name"],
                "url": src["url"],
                "licence": src["licence"],
                "fetch_ok": ok,
                "fetch_status": status,
                "matched_topics": matched_slugs,
            }
        )

    topics_out = []
    for slug, hits in topic_hits.items():
        meta = TOPIC_CATALOG.get(slug)
        if not meta:
            continue
        if strand_filter and meta["strand"].lower() != strand_filter.lower():
            continue
        distinct_sources = {h["source_id"] for h in hits}
        # Flag any topic seen in only 1 source as UNVERIFIED
        verification = "CROSS_REFERENCED_SCOPE" if len(distinct_sources) >= 2 else "UNVERIFIED"
        topics_out.append(
            {
                "topic_id": meta["topic_id"],
                "slug": slug,
                "strand": meta["strand"],
                "title": meta["title"],
                "sub_skills": meta["sub_skills"],
                "source_count": len(distinct_sources),
                "source_ids": sorted(distinct_sources),
                "source_urls": [h["source_url"] for h in hits],
                "scope_status": verification,
                "kicd_alignment_status": "PENDING_OFFICIAL_KICD_PDF",
            }
        )

    topics_out.sort(key=lambda t: t["topic_id"])
    return {
        "extracted_at": datetime.now(timezone.utc).isoformat(),
        "grade_id": grade_id,
        "learning_area_code": learning_area_code.upper(),
        "strand_filter": strand_filter,
        "sources_checked": source_results,
        "topics": topics_out,
        "unverified_topics": [t["topic_id"] for t in topics_out if t["scope_status"] == "UNVERIFIED"],
        "reference_corpus_char_count": sum(len(t) for t in reference_corpus_texts),
        "reference_corpus_texts": reference_corpus_texts,
    }


def main():
    out_dir = REPO_ROOT / "docs" / "content" / "generated" / "grade-7" / "mathematics"
    out_dir.mkdir(parents=True, exist_ok=True)
    scope = extract_scope("grade-7", "MATH", strand_filter="Numbers", live_fetch=True)
    # Save scope.json without giant raw text blob; save corpus separately in memory/scratch if needed
    public_scope = {k: v for k, v in scope.items() if k != "reference_corpus_texts"}
    (out_dir / "scope.json").write_text(json.dumps(public_scope, indent=2), encoding="utf-8")
    print(f"Scope extracted: {len(scope['topics'])} topics ({len(scope['unverified_topics'])} UNVERIFIED), corpus={scope['reference_corpus_char_count']} chars")
    for s in scope["sources_checked"]:
        print(f"  - {s['source_id']}: {s['fetch_status']} -> {len(s['matched_topics'])} topics")


if __name__ == "__main__":
    main()
