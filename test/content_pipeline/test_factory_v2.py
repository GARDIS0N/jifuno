import json
import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT / "scripts" / "content_pipeline"))

import factory_v2  # noqa: E402
import qa_engine_v2  # noqa: E402


class TestContentFactoryV2And13Checks(unittest.TestCase):
    def _sample_question(self, **overrides):
        base = {
            "item_id": "q-test-01",
            "item_type": "QUESTION",
            "grade_id": "grade-7",
            "learning_area_code": "MATH",
            "learning_area_name": "Mathematics",
            "outcome_id": "lo-1",
            "outcome_statement": "Solve whole-number word problems.",
            "curriculum_verification_status": "BACKFILLED_UNVERIFIED_CITATION",
            "is_supplementary": False,
            "question_type": "MULTIPLE_CHOICE",
            "difficulty": "MEDIUM",
            "prompt": "A Nairobi trader sold 12 bags of maize at KES 3,000 each. Find the total sales.",
            "options": {"A": "KES 32,000", "B": "KES 36,000", "C": "KES 38,000", "D": "KES 40,000"},
            "correct_option": "B",
            "expected_answer": "36000",
            "math_spec": {"op": "expr", "expr": "12 * 3000"},
            "explanation": "Multiply 12 bags by KES 3,000 per bag to get KES 36,000.",
            "provenance": {
                "source_ids": ["SRC-TEST"],
                "scope_use_only": True,
                "licence": "JIFUNO-ORIGINAL",
                "author_type": "ai_generated",
                "generation_date": "2026-11-25T00:00:00Z",
                "model": "jifuno-content-factory-v2",
                "reviewer": None,
                "status": "DRAFT",
            },
        }
        base.update(overrides)
        return base

    def test_check_a_blocks_oer_labelled_as_kicd_verified(self):
        q = self._sample_question(curriculum_verification_status="KICD_VERIFIED", is_supplementary=True)
        res = qa_engine_v2.run_all_13_checks(q)
        self.assertFalse(res["checks"]["A_curriculum_alignment"]["passed"])
        self.assertFalse(res["passed"])

    def test_check_b_blocks_placeholder_and_negative_mass(self):
        q = self._sample_question(prompt="A bag weighs -5 kg in TBD town.")
        res = qa_engine_v2.run_all_13_checks(q)
        self.assertFalse(res["checks"]["B_factual_accuracy"]["passed"])

    def test_check_c_is_subject_aware_skips_english_verifies_math(self):
        eng_q = self._sample_question(
            learning_area_code="ENG",
            learning_area_name="English",
            question_type="SHORT_ANSWER",
            prompt="Write one polite greeting used in a Kenyan classroom.",
            expected_answer="Good morning teacher",
            math_spec=None,
            explanation="Using polite greetings builds respectful communication with teachers and classmates.",
        )
        res_eng = qa_engine_v2.run_all_13_checks(eng_q)
        self.assertTrue(res_eng["checks"]["C_math_verification"]["passed"])
        self.assertIn("SKIPPED_NON_QUANTITATIVE", res_eng["checks"]["C_math_verification"]["note"])

        bad_math = self._sample_question(expected_answer="99999")
        res_math = qa_engine_v2.run_all_13_checks(bad_math)
        self.assertFalse(res_math["checks"]["C_math_verification"]["passed"])

    def test_check_d_and_e_answer_key_and_distractor_equivalence(self):
        equiv_q = self._sample_question(
            options={"A": "1/2", "B": "0.5", "C": "1/3", "D": "2/3"},
            correct_option="A",
            expected_answer="1/2",
            math_spec={"op": "fraction_add", "args": [[1, 4], [1, 4]]},
        )
        res = qa_engine_v2.run_all_13_checks(equiv_q)
        self.assertFalse(res["checks"]["E_distractor_equivalence"]["passed"])

        bad_struct = self._sample_question(question_type="STRUCTURED", marking_guide=None)
        res_struct = qa_engine_v2.run_all_13_checks(bad_struct)
        self.assertFalse(res_struct["checks"]["D_answer_key"]["passed"])

    def test_check_g_h_i_j_k_l_m_failures_and_disclaimer(self):
        res_h = qa_engine_v2.run_all_13_checks(self._sample_question(prompt="A shop in Johannesburg sold items for $50."))
        self.assertFalse(res_h["checks"]["H_kenyan_context"]["passed"])

        long_g3 = self._sample_question(
            grade_id="grade-3",
            prompt="A farmer in Nakuru County counted twenty green mangoes and thirteen yellow mangoes before walking slowly to the local market.",
        )
        res_i = qa_engine_v2.run_all_13_checks(long_g3)
        self.assertFalse(res_i["checks"]["I_question_clarity"]["passed"])

        res_j = qa_engine_v2.run_all_13_checks(self._sample_question(explanation="The answer is B."))
        self.assertFalse(res_j["checks"]["J_pedagogical_quality"]["passed"])

        bad_prov = dict(self._sample_question()["provenance"], status="APPROVED")
        res_k = qa_engine_v2.run_all_13_checks(self._sample_question(provenance=bad_prov))
        self.assertFalse(res_k["checks"]["K_source_provenance"]["passed"])

        self.assertIn("do not guarantee perfect educational or academic accuracy", res_h["accuracy_disclaimer"])

    def test_subject_adapted_lesson_sections_and_completeness_check_m(self):
        eng_req = qa_engine_v2.get_required_lesson_sections("LANGUAGE", "Junior School")
        self.assertNotIn("worked_examples", eng_req)
        math_req = qa_engine_v2.get_required_lesson_sections("QUANTITATIVE", "Junior School")
        self.assertIn("worked_examples", math_req)
        sci_req = qa_engine_v2.get_required_lesson_sections("SCIENCE_TECH", "Upper Primary")
        self.assertIn("practical_activities", sci_req)

    def test_checkpointed_orchestrator_pause_resume_and_idempotency(self):
        with factory_v2.INVENTORY_PATH.open("r", encoding="utf-8") as f:
            inv = json.load(f)
        units = factory_v2.build_pilot_units_from_inventory(inv)
        self.assertEqual(len(units), 3)

        with tempfile.TemporaryDirectory() as tmpdir:
            orch = factory_v2.CheckpointedBatchOrchestrator(
                job_id="test-job", checkpoint_dir=Path(tmpdir), max_budget_usd=0.0
            )
            orch.run_batch(units, existing_app_corpus=[], batch_limit=1)
            self.assertEqual(len(orch.state["completed_keys"]), 1)
            orch.pause()
            orch.run_batch(units, existing_app_corpus=[])
            self.assertEqual(len(orch.state["completed_keys"]), 1)

            orch.resume()
            orch.run_batch(units, existing_app_corpus=[])
            self.assertEqual(orch.state["status"], "COMPLETED")
            self.assertEqual(len(orch.state["lessons"]), 3)
            self.assertEqual(len(orch.state["questions"]), 21)

            orch2 = factory_v2.CheckpointedBatchOrchestrator(
                job_id="test-job", checkpoint_dir=Path(tmpdir), max_budget_usd=0.0
            )
            orch2.run_batch(units, existing_app_corpus=[])
            self.assertEqual(len(orch2.state["lessons"]), 3)
            self.assertEqual(len(orch2.state["questions"]), 21)

            qtypes = {q["question_type"] for q in orch2.state["questions"]}
            diffs = {q["difficulty"] for q in orch2.state["questions"]}
            self.assertEqual(qtypes, qa_engine_v2.VALID_QUESTION_TYPES)
            self.assertEqual(diffs, qa_engine_v2.VALID_DIFFICULTIES)


if __name__ == "__main__":
    unittest.main()
