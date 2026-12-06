import json
import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT / "scripts" / "curriculum"))

import validate_grades_3_6 as val  # noqa: E402


def make_valid_fixture():
    return {
        "learning_areas": [
            {
                "id": "la-math-g4",
                "grade_id": "grade-4",
                "code": "LA-MATH-G4",
                "name": "Mathematics",
                "source_reference": "KICD Grade 4 Mathematics Design (2024, p. 12)",
            }
        ],
        "grade_learning_areas": [
            {"id": "gla-grade-4-la-math-g4", "grade_id": "grade-4", "learning_area_id": "la-math-g4"}
        ],
        "strands": [
            {
                "id": "st-1",
                "grade_id": "grade-4",
                "learning_area_id": "la-math-g4",
                "title": "Numbers",
                "source_reference": "KICD Grade 4 Mathematics Design (2024, p. 12)",
            }
        ],
        "sub_strands": [
            {
                "id": "ss-1",
                "grade_id": "grade-4",
                "learning_area_id": "la-math-g4",
                "strand_id": "st-1",
                "title": "Whole Numbers",
                "source_reference": "KICD Grade 4 Mathematics Design (2024, p. 13)",
            }
        ],
        "learning_outcomes": [
            {
                "id": "lo-1",
                "grade_id": "grade-4",
                "learning_area_id": "la-math-g4",
                "strand_id": "st-1",
                "sub_strand_id": "ss-1",
                "code": "1.1.a",
                "description": "Identify place value of digits up to tens of thousands.",
                "source_reference": "KICD Grade 4 Mathematics Design (2024, p. 13)",
            }
        ],
    }


class TestValidateGrades3To6(unittest.TestCase):
    def test_valid_dataset_passes_with_zero_failures(self):
        res = val.validate_dataset(make_valid_fixture())
        self.assertTrue(res["passed"])
        self.assertEqual(res["totalFailures"], 0)
        self.assertEqual(res["promotableOutcomeCount"], 1)

    def test_detects_orphans_and_empty_parents(self):
        data = make_valid_fixture()
        data["strands"].append(
            {
                "id": "st-orphan",
                "grade_id": "grade-4",
                "learning_area_id": "la-missing",
                "title": "Ghost Strand",
                "source_reference": "KICD Grade 4 Math (p. 20)",
            }
        )
        data["sub_strands"].append(
            {
                "id": "ss-orphan",
                "grade_id": "grade-4",
                "learning_area_id": "la-math-g4",
                "strand_id": "st-missing",
                "title": "Ghost Sub",
                "source_reference": "KICD Grade 4 Math (p. 21)",
            }
        )
        data["learning_outcomes"].append(
            {
                "id": "lo-orphan",
                "grade_id": "grade-4",
                "learning_area_id": "la-math-g4",
                "strand_id": "st-1",
                "sub_strand_id": "ss-missing",
                "code": "9.9.a",
                "description": "Short",
                "source_reference": "",
            }
        )
        res = val.validate_dataset(data)
        self.assertFalse(res["passed"])
        causes = res["failureCountsByCause"]
        self.assertEqual(causes["ORPHAN_STRAND"], 1)
        self.assertEqual(causes["STRAND_WITHOUT_SUB_STRANDS"], 1)
        self.assertEqual(causes["ORPHAN_SUB_STRAND"], 1)
        self.assertEqual(causes["SUB_STRAND_WITHOUT_OUTCOMES"], 1)
        self.assertEqual(causes["ORPHAN_OUTCOME"], 1)
        self.assertEqual(causes["EMPTY_OR_MALFORMED_OUTCOME"], 1)
        self.assertEqual(causes["MISSING_SOURCE_REFERENCE"], 1)

    def test_detects_placeholder_citations_and_duplicates(self):
        data = make_valid_fixture()
        data["learning_outcomes"][0]["source_reference"] = "Backfilled from registry (pending KICD page citation)"
        data["learning_outcomes"].append(dict(data["learning_outcomes"][0]))
        res = val.validate_dataset(data)
        self.assertEqual(res["promotableOutcomeCount"], 0)
        self.assertIn("UNVERIFIED_PLACEHOLDER_CITATION", res["failureCountsByCause"])
        self.assertEqual(res["failureCountsByCause"]["DUPLICATE_ID"], 1)
        self.assertEqual(res["failureCountsByCause"]["DUPLICATE_CONTENT"], 1)

    def test_detects_upper_primary_naming_drift(self):
        data = make_valid_fixture()
        data["learning_areas"].extend(
            [
                {"id": "la-creative-g4", "grade_id": "grade-4", "code": "LA-CREATIVE-G4", "name": "Creative Activities"},
                {"id": "la-creative-g5", "grade_id": "grade-5", "code": "LA-CREATIVE-G5", "name": "Creative Arts and Sports"},
            ]
        )
        res = val.validate_dataset(data)
        self.assertEqual(res["failureCountsByCause"].get("NAMING_CONVENTION_DRIFT"), 1)

    def test_real_cbe_database_counts_match_live_supabase(self):
        db_path = REPO_ROOT / "data" / "cbe_database.json"
        if not db_path.exists():
            self.skipTest("data/cbe_database.json not present")
        normalized = val.normalize_cbe_database(json.loads(db_path.read_text(encoding="utf-8")))
        res = val.validate_dataset(normalized)
        self.assertEqual(res["counts"]["learning_areas"], 38)
        self.assertEqual(res["counts"]["strands"], 142)
        self.assertEqual(res["counts"]["sub_strands"], 360)
        self.assertEqual(res["counts"]["learning_outcomes"], 578)
        self.assertEqual(res["promotableOutcomeCount"], 0)
        self.assertEqual(res["failureCountsByCause"].get("STRAND_WITHOUT_SUB_STRANDS"), 4)
        self.assertEqual(res["failureCountsByCause"].get("SUB_STRAND_WITHOUT_OUTCOMES"), 144)


if __name__ == "__main__":
    unittest.main()
