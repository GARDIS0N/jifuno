import json
import tempfile
import unittest
from pathlib import Path

from scripts.curriculum.ingest_browser_reader import (
    register_browser_reader_extraction,
    validate_browser_reader_payload,
)


def make_valid_browser_extraction() -> dict:
    return {
        "gradeId": "grade-7",
        "learningAreaCode": "MATH",
        "learningAreaName": "Mathematics",
        "track": "REGULAR",
        "provenance": {
            "officialPublisher": "Kenya Institute of Curriculum Development",
            "originalSourceUrl": "https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/",
            "readerUrl": "https://drive.google.com/file/d/12Vb6W1_Vzn9BEH2MsM2WmUwWL5OKoucK/preview",
            "documentTitle": "Grade 7 Mathematics Curriculum Design",
            "isbn": "978-9914-43-932-8",
            "revision": "2024",
            "publicationDate": "2024-04",
            "accessMethod": "BROWSER_READER",
            "extractionDate": "2026-11-27T08:00:00Z",
            "pagesInspected": [1, 2, 3, 10, 11],
            "inaccessiblePages": [],
            "extractionCompleteness": "PARTIAL_PILOT_SCOPE",
            "sourceVerificationStatus": "BROWSER_READER_VERIFIED",
            "commercialReuseStatus": "UNCONFIRMED",
            "copyrightNotice": "All rights reserved by KICD; scope reference only.",
            "sha256": None,
        },
        "strands": [
            {
                "strandNumber": "1.0",
                "strandTitle": "Numbers",
                "subStrands": [
                    {
                        "subStrandNumber": "1.1",
                        "subStrandTitle": "Whole Numbers",
                        "pageReferences": [10, 11],
                        "specificLearningOutcomes": [
                            "Identify place value and total value of digits in whole numbers up to hundreds of millions."
                        ],
                        "suggestedLearningExperiences": ["Place-value chart exploration"],
                        "keyInquiryQuestions": ["How is place value applied in daily life?"],
                        "coreCompetencies": ["Critical thinking and problem solving"],
                        "values": ["Responsibility"],
                        "pcis": ["Financial literacy"],
                        "suggestedAssessments": ["Written exercises and oral questions"],
                    }
                ],
            }
        ],
    }


class TestIngestBrowserReader(unittest.TestCase):
    def test_valid_browser_reader_payload_passes(self) -> None:
        errors = validate_browser_reader_payload(make_valid_browser_extraction())
        self.assertEqual(errors, [])

    def test_rejects_fabricated_sha256_on_browser_reader(self) -> None:
        payload = make_valid_browser_extraction()
        payload["provenance"]["sha256"] = "deadbeef" * 8
        errors = validate_browser_reader_payload(payload)
        self.assertTrue(any("sha256=null" in e for e in errors))

    def test_rejects_missing_page_references(self) -> None:
        payload = make_valid_browser_extraction()
        payload["strands"][0]["subStrands"][0]["pageReferences"] = []
        errors = validate_browser_reader_payload(payload)
        self.assertTrue(any("pageReferences" in e for e in errors))

    def test_registers_while_preserving_existing_registry_provenance(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            g7_dir = root / "grade-7"
            g7_dir.mkdir(parents=True)
            reg_path = g7_dir / "document-registry.json"
            reg_path.write_text(
                json.dumps(
                    {
                        "gradeId": "grade-7",
                        "summary": {"totalDiscovered": 1, "downloaded": 0, "localFilesProvided": 0},
                        "documents": [
                            {
                                "track": "REGULAR",
                                "learningAreaCode": "MATH",
                                "learningAreaName": "Mathematics",
                                "googleDriveFileId": "12Vb6W1_Vzn9BEH2MsM2WmUwWL5OKoucK",
                                "downloadStatus": "BLOCKED_BY_OWNER",
                                "downloaded": False,
                                "extracted": False,
                            }
                        ],
                    }
                ),
                encoding="utf-8",
            )
            ext_path = root / "math-browser.json"
            ext_path.write_text(json.dumps(make_valid_browser_extraction()), encoding="utf-8")

            res = register_browser_reader_extraction(ext_path, kicd_dir=root, dry_run=False)
            self.assertTrue(res["ok"])

            updated = json.loads(reg_path.read_text(encoding="utf-8"))
            doc = updated["documents"][0]
            self.assertEqual(doc["googleDriveFileId"], "12Vb6W1_Vzn9BEH2MsM2WmUwWL5OKoucK")
            self.assertEqual(doc["downloadStatus"], "BLOCKED_BY_OWNER")
            self.assertEqual(doc["accessMethod"], "BROWSER_READER")
            self.assertEqual(doc["extractionStatus"], "BROWSER_READER_EXTRACTED")
            self.assertEqual(doc["commercialReuseStatus"], "UNCONFIRMED")
            self.assertIsNone(doc["sha256"])
            self.assertEqual(updated["summary"]["localFilesProvided"], 0)
            self.assertEqual(updated["summary"]["browserReaderExtracted"], 1)


if __name__ == "__main__":
    unittest.main()
