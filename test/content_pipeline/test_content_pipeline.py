import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT / "scripts" / "content_pipeline"))

import checker  # noqa: E402
import generator  # noqa: E402
import revise_item  # noqa: E402


class TestContentPipelineChecks(unittest.TestCase):
    def test_math_recomputation_verifies_correct_and_rejects_wrong(self):
        good_q = {
            "options": {"A": "6", "B": "12", "C": "18", "D": "24"},
            "correct_option": "B",
            "expected_answer": "12",
            "math_spec": {"op": "gcd", "args": [36, 48]},
        }
        ok, status, val = checker.verify_question_math(good_q)
        self.assertTrue(ok)
        self.assertEqual(status, "VERIFIED")
        self.assertEqual(val, "12")

        bad_q = dict(good_q, expected_answer="18", correct_option="C")
        ok2, status2, _ = checker.verify_question_math(bad_q)
        self.assertFalse(ok2)
        self.assertEqual(status2, "ANSWER_MISMATCH")

    def test_distractor_check_rejects_equivalent_options(self):
        # 1/2 and 0.5 as separate options must be rejected!
        equiv_q = {
            "options": {"A": "1/2", "B": "0.5", "C": "3/4", "D": "1/4"},
            "correct_option": "A",
        }
        ok, msg = checker.check_distractors(equiv_q, "1/2")
        self.assertFalse(ok)
        self.assertIn("EQUIVALENT_OPTIONS", msg)

        # Clean distinct options pass
        clean_q = {
            "options": {"A": "1/2", "B": "2/3", "C": "3/4", "D": "1/6"},
            "correct_option": "A",
        }
        ok2, msg2 = checker.check_distractors(clean_q, "1/2")
        self.assertTrue(ok2)
        self.assertEqual(msg2, "OK")

    def test_similarity_guard_reports_sources_compared_and_rejects_copy(self):
        src = ["Whole numbers are counting numbers together with zero used across everyday Kenyan commerce."]
        ok_copy, sim, msg, sources = checker.check_source_similarity(
            "Whole numbers are counting numbers together with zero used across everyday Kenyan commerce.",
            src,
            compared_source_ids=["SRC-WIKIBOOKS-MATH-G7"],
        )
        self.assertFalse(ok_copy)
        self.assertEqual(sim, 1.0)
        self.assertEqual(sources, ["SRC-WIKIBOOKS-MATH-G7"])
        self.assertIn("SRC-WIKIBOOKS-MATH-G7", msg)

        ok_orig, sim2, msg2, sources2 = checker.check_source_similarity(
            "A cooperative in Nakuru packed 350 bags of maize for local distribution.",
            src,
            compared_source_ids=["SRC-WIKIBOOKS-MATH-G7"],
        )
        self.assertTrue(ok_orig)
        self.assertLessEqual(sim2, checker.MAX_NGRAM_SIMILARITY)
        self.assertIn("checked only against fetched scope sources", msg2)
        self.assertEqual(sources2, ["SRC-WIKIBOOKS-MATH-G7"])

    def test_question_max_20_words_and_technical_term_check(self):
        too_long = {
            "prompt": "This single sentence has way more than twenty words in it so that the automated clarity check for Grade 7 learners rejects it right away.",
            "explanation": "Short explanation.",
            "math_spec": {"op": "expr", "expr": "2 + 2"},
        }
        ok, max_w, msg = checker.check_question_clarity_and_terms(too_long)
        self.assertFalse(ok)
        self.assertGreater(max_w, 20)
        self.assertIn("QUESTION_SENTENCE_TOO_LONG", msg)

        wrong_term = {
            "prompt": "Find the LCM of 36 and 48.",
            "explanation": "The answer is 12.",
            "math_spec": {"op": "gcd", "args": [36, 48]},
        }
        ok2, _, msg2 = checker.check_question_clarity_and_terms(wrong_term)
        self.assertFalse(ok2)
        self.assertIn("TERM_MISMATCH", msg2)

    def test_template_variety_flags_topic_over_50_percent_same_pattern(self):
        qs = [
            {"topic_id": "t1", "prompt": "Evaluate: 1 + 2"},
            {"topic_id": "t1", "prompt": "Evaluate: 3 + 4"},
            {"topic_id": "t1", "prompt": "Evaluate: 5 + 6"},
            {"topic_id": "t1", "prompt": "Find the sum of 7 and 8."},
        ]
        rep = checker.analyze_template_variety(qs)
        self.assertIn("t1", rep["flagged_topics"])
        self.assertTrue(rep["by_topic"]["t1"]["flagged_low_variety"])

    def test_duplicate_detection_catches_batch_and_existing_app_duplicates(self):
        ok1, msg1 = checker.check_duplicate("Find the GCD of 36 and 48.", ["Find the GCD of 36 and 48."], [])
        self.assertFalse(ok1)
        self.assertEqual(msg1, "DUPLICATE_IN_BATCH")

        ok2, msg2 = checker.check_duplicate("What is 5 + 5?", [], ["What is 5 + 5?"])
        self.assertFalse(ok2)
        self.assertEqual(msg2, "DUPLICATE_EXISTING_APP_QUESTION")

    def test_kenyan_context_rejects_us_and_south_african_defaults(self):
        for bad in [
            "John bought a shirt for $25 in New York.",
            "Thabo drove 40 miles and paid R150 ZAR.",
            "The tank holds 12 gallons at 70 Fahrenheit.",
        ]:
            ok, msg = checker.check_kenyan_context(bad)
            self.assertFalse(ok, f"Should reject: {bad}")
            self.assertIn("NON_KENYAN_DEFAULT", msg)

        ok_ke, _ = checker.check_kenyan_context("Amina bought 4 litres of milk for KES 240 in Kisumu.")
        self.assertTrue(ok_ke)

    def test_provenance_enforces_scope_use_only_draft_and_null_reviewer(self):
        prov = generator.make_provenance(["SRC-WIKIBOOKS-MATH-G7"], "2026-11-25T12:00:00Z")
        self.assertTrue(prov["scope_use_only"])
        self.assertEqual(prov["status"], "DRAFT")
        self.assertEqual(prov["author_type"], "ai_generated")
        self.assertIsNone(prov["reviewer"])
        self.assertEqual(prov["licence"], "JIFUNO-ORIGINAL")


    def test_revise_item_reruns_checks_and_preserves_structure(self):
        sample = {
            "itemType": "QUESTION",
            "scopeStatus": "CROSS_REFERENCED_SCOPE",
            "content": {
                "prompt": "A Nairobi trader sold 12 bags of maize at KES 3,000 each. Find the total sales.",
                "options": {"A": "KES 32,000", "B": "KES 36,000", "C": "KES 38,000", "D": "KES 40,000"},
                "correct_option": "B",
                "expected_answer": "36000",
                "answer_explanation": "Multiply 12 by 3,000 to get KES 36,000.",
                "math_spec": {"op": "expr", "expr": "12 * 3000"},
            },
        }
        res = revise_item.revise_content_item({
            "item": sample,
            "feedback": "Remind learners to include KES units",
            "compared_source_ids": ["SRC-WIKIBOOKS-MATH-G7"],
            "target_grade": 7,
        })
        self.assertTrue(res["quality_checks"]["checks_passed"])
        self.assertTrue(res["quality_checks"]["math_verified"])
        self.assertTrue(res["quality_checks"]["distractor_ok"])
        self.assertIn("KES units", res["revised_content"]["answer_explanation"])


if __name__ == "__main__":
    unittest.main()
