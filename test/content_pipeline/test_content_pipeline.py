import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT / "scripts" / "content_pipeline"))

import checker  # noqa: E402
import generator  # noqa: E402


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

    def test_similarity_guard_rejects_copied_sentence_and_high_ngram(self):
        src = ["Whole numbers are counting numbers together with zero used across everyday Kenyan commerce."]
        ok_copy, sim, msg = checker.check_source_similarity(
            "Whole numbers are counting numbers together with zero used across everyday Kenyan commerce.",
            src,
        )
        self.assertFalse(ok_copy)
        self.assertEqual(sim, 1.0)
        self.assertIn("EXACT_SENTENCE_OVERLAP", msg)

        ok_orig, sim2, _ = checker.check_source_similarity(
            "A cooperative in Nakuru packed 350 bags of maize for local distribution.",
            src,
        )
        self.assertTrue(ok_orig)
        self.assertLessEqual(sim2, checker.MAX_NGRAM_SIMILARITY)

    def test_duplicate_detection_catches_batch_and_existing_app_duplicates(self):
        ok1, msg1 = checker.check_duplicate("Find the GCD of 36 and 48.", ["Find the GCD of 36 and 48."], [])
        self.assertFalse(ok1)
        self.assertEqual(msg1, "DUPLICATE_IN_BATCH")

        ok2, msg2 = checker.check_duplicate(
            "What is 5 + 5?", [], ["What is 5 + 5?"]
        )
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

    def test_provenance_enforces_draft_ai_generated_and_null_reviewer(self):
        prov = generator.make_provenance(["SRC-SIYAVULA-MATH-G7"], "2026-11-25T12:00:00Z")
        self.assertEqual(prov["status"], "DRAFT")
        self.assertEqual(prov["author_type"], "ai_generated")
        self.assertIsNone(prov["reviewer"])
        self.assertEqual(prov["licence"], "JIFUNO-ORIGINAL")


if __name__ == "__main__":
    unittest.main()
