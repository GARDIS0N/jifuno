import json
import tempfile
import unittest
from pathlib import Path

from scripts.curriculum.validate_grades_3_6 import (
    DEFAULT_SNAPSHOT,
    main as cli_main,
    render_markdown_report,
    validate_snapshot,
)


def make_clean_snapshot() -> dict:
    return {
        "grades": [{"id": "grade-4", "grade_number": 4}],
        "learning_areas": [
            {
                "id": "la-math-g4",
                "code": "LA-MATH-G4",
                "name": "Mathematics",
                "religious_stream": None,
                "source_reference": "KICD Rationalised Grade 4 Mathematics Design (2024), p. 12",
            }
        ],
        "grade_learning_areas": [
            {
                "id": "gla-la-math-g4",
                "grade_id": "grade-4",
                "learning_area_id": "la-math-g4",
                "source_reference": "KICD Rationalised Grade 4 Mathematics Design (2024), p. 12",
            }
        ],
        "strands": [
            {
                "id": "strand-num-g4",
                "grade_learning_area_id": "gla-la-math-g4",
                "grade_id": "grade-4",
                "learning_area_id": "la-math-g4",
                "title": "Numbers",
                "source_reference": "KICD Rationalised Grade 4 Mathematics Design (2024), p. 14",
            }
        ],
        "sub_strands": [
            {
                "id": "ss-whole-num-g4",
                "strand_id": "strand-num-g4",
                "title": "Whole Numbers",
                "source_reference": "KICD Rationalised Grade 4 Mathematics Design (2024), p. 15",
            }
        ],
        "learning_outcomes": [
            {
                "id": "lo-whole-num-01",
                "sub_strand_id": "ss-whole-num-g4",
                "description": "Use place value and total value of digits up to tens of thousands in daily life.",
                "source_reference": "KICD Rationalised Grade 4 Mathematics Design (2024), p. 15",
            }
        ],
    }


class TestValidateGrades36(unittest.TestCase):
    def test_clean_kicd_cited_snapshot_passes_with_zero_errors(self) -> None:
        snap = make_clean_snapshot()
        res = validate_snapshot(snap)
        self.assertEqual(res.error_count, 0)
        self.assertEqual(res.fully_promotable_outcome_ids, ["lo-whole-num-01"])
        self.assertEqual(res.structurally_valid_strand_ids, ["strand-num-g4"])
        self.assertEqual(res.structurally_valid_sub_strand_ids, ["ss-whole-num-g4"])

    def test_detects_backfill_placeholder_source_and_blocks_promotion(self) -> None:
        snap = make_clean_snapshot()
        snap["learning_outcomes"][0]["source_reference"] = (
            "Backfilled from Jifuno Grades 3-6 registry (pending KICD page citation)"
        )
        res = validate_snapshot(snap)
        causes = res.issues_by_cause()
        self.assertIn("UNVERIFIED_SOURCE_REFERENCE", causes)
        self.assertEqual(res.structurally_valid_outcome_ids, ["lo-whole-num-01"])
        self.assertEqual(res.fully_promotable_outcome_ids, [])

    def test_detects_malformed_id_echo_empty_nodes_orphans_duplicates_and_re_stream(self) -> None:
        snap = make_clean_snapshot()
        # Add CRE without religious_stream
        snap["learning_areas"].append(
            {
                "id": "la-cre-g4",
                "code": "LA-CRE-G4",
                "name": "Christian Religious Education",
                "religious_stream": None,
                "source_reference": "KICD Grade 4 CRE Design, p. 1",
            }
        )
        # Duplicate outcome + ID-echoed outcome
        snap["learning_outcomes"].extend(
            [
                {
                    "id": "lo-dup",
                    "sub_strand_id": "ss-whole-num-g4",
                    "description": "Use place value and total value of digits up to tens of thousands in daily life.",
                    "source_reference": "KICD Rationalised Grade 4 Mathematics Design (2024), p. 15",
                },
                {
                    "id": "lo-g4-bad-01",
                    "sub_strand_id": "ss-malformed",
                    "description": "lo-g4-bad-01",
                    "source_reference": "KICD Grade 4 Math, p. 20",
                },
                {
                    "id": "lo-orphan",
                    "sub_strand_id": "missing-ss",
                    "description": "Solve real-life addition problems involving four-digit numbers accurately.",
                    "source_reference": "KICD Grade 4 Math, p. 22",
                },
            ]
        )
        snap["sub_strands"].extend(
            [
                {
                    "id": "ss-malformed",
                    "strand_id": "strand-num-g4",
                    "title": "Fractions",
                    "source_reference": "KICD Grade 4 Math, p. 20",
                },
                {
                    "id": "ss-empty",
                    "strand_id": "strand-num-g4",
                    "title": "Decimals",
                    "source_reference": "KICD Grade 4 Math, p. 25",
                },
            ]
        )
        snap["strands"].append(
            {
                "id": "strand-empty",
                "grade_learning_area_id": "gla-la-math-g4",
                "grade_id": "grade-4",
                "learning_area_id": "la-math-g4",
                "title": "Geometry",
                "source_reference": "KICD Grade 4 Math, p. 30",
            }
        )

        res = validate_snapshot(snap)
        causes = res.issues_by_cause()
        self.assertIn("MISSING_RELIGIOUS_STREAM", causes)
        self.assertIn("DUPLICATE_ENTRY", causes)
        self.assertIn("MALFORMED_OUTCOME_DESCRIPTION", causes)
        self.assertIn("SUB_STRAND_ALL_OUTCOMES_MALFORMED", causes)
        self.assertIn("EMPTY_SUB_STRAND_NO_OUTCOMES", causes)
        self.assertIn("EMPTY_STRAND_NO_SUB_STRANDS", causes)
        self.assertIn("ORPHAN_OUTCOME", causes)

        md = render_markdown_report(res, "test-snapshot.json")
        self.assertIn("`MALFORMED_OUTCOME_DESCRIPTION`", md)
        self.assertIn("`lo-g4-bad-01`", md)

    def test_live_supabase_snapshot_reconciles_exact_counts(self) -> None:
        self.assertTrue(DEFAULT_SNAPSHOT.exists(), "Live snapshot file must exist")
        with tempfile.TemporaryDirectory() as tmp:
            report_path = Path(tmp) / "report.md"
            rc = cli_main(["--snapshot", str(DEFAULT_SNAPSHOT), "--report", str(report_path), "--json"])
            self.assertEqual(rc, 0)
            self.assertTrue(report_path.exists())

            snap = json.loads(DEFAULT_SNAPSHOT.read_text(encoding="utf-8"))
            res = validate_snapshot(snap)
            self.assertEqual(len(res.structurally_valid_outcome_ids), 456)
            self.assertEqual(len(res.structurally_valid_sub_strand_ids), 153)
            self.assertEqual(len(res.structurally_valid_strand_ids), 59)
            self.assertEqual(len(res.fully_promotable_outcome_ids), 0)
            self.assertEqual(len(res.issues_by_cause()["MALFORMED_OUTCOME_DESCRIPTION"]), 122)
            self.assertEqual(len(res.issues_by_cause()["EMPTY_SUB_STRAND_NO_OUTCOMES"]), 144)


if __name__ == "__main__":
    unittest.main()
