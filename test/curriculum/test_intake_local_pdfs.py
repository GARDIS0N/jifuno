import json
import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT / "scripts" / "kicd"))

import intake_local_pdfs as intake  # noqa: E402

# Minimal syntactically valid single-page PDF bytes (works with or without PyMuPDF)
MINIMAL_VALID_PDF = (
    b"%PDF-1.4\n"
    b"1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n"
    b"2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n"
    b"3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<<>>>>endobj\n"
    b"xref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000052 00000 n \n0000000101 00000 n \n"
    b"trailer<</Size 4/Root 1 0 R>>\nstartxref\n178\n%%EOF\n"
)


def make_test_registry(grade_num: int):
    return {
        "gradeNumber": grade_num,
        "gradeId": f"grade-{grade_num}",
        "stage": "Junior School",
        "authoritativeIndexUrl": "https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/",
        "summary": {"totalDiscovered": 3, "downloaded": 0},
        "documents": [
            {
                "track": "REGULAR",
                "learningAreaCode": "MATH",
                "learningAreaName": "Mathematics",
                "googleDriveFileId": "1HgntYl8nS1zydy8k00KrjEt_zJiMqISL",
                "discovered": True,
                "accessible": False,
                "downloaded": False,
                "extracted": False,
                "verified": False,
                "downloadStatus": "BLOCKED_BY_OWNER",
                "sha256": None,
                "previousVersions": [],
            },
            {
                "track": "REGULAR",
                "learningAreaCode": "ARAB",
                "learningAreaName": "Arabic",
                "googleDriveFileId": "14N6beLZiLrDRAxvHQE-w7e7rf-2xaCkq",
                "discovered": True,
                "accessible": False,
                "downloaded": False,
                "extracted": False,
                "verified": False,
                "downloadStatus": "FAILED_HTTP_404",
                "sha256": None,
                "previousVersions": [],
            },
            {
                "track": "SNE_VI",
                "learningAreaCode": "BRAILLE",
                "learningAreaName": "VI Braille Skills",
                "googleDriveFileId": "17EdLJLuZ1hxWZJuaXU-ErcHeDM1K5tBx",
                "discovered": True,
                "accessible": False,
                "downloaded": False,
                "extracted": False,
                "verified": False,
                "downloadStatus": "BLOCKED_BY_OWNER",
                "sha256": None,
                "previousVersions": [],
            },
        ],
    }


class TestIntakeLocalPdfs(unittest.TestCase):
    def test_matches_by_title_id_and_sne_track_and_updates_status(self):
        with tempfile.TemporaryDirectory() as tmp:
            kicd_dir = Path(tmp)
            g9 = kicd_dir / "grade-9"
            inbox = g9 / "inbox"
            inbox.mkdir(parents=True)
            (g9 / "document-registry.json").write_text(json.dumps(make_test_registry(9)), encoding="utf-8")

            # Place 3 valid PDFs: by title, by Drive ID, and by SNE track
            (inbox / "Grade_9_Mathematics.pdf").write_bytes(MINIMAL_VALID_PDF + b"%math\n")
            (inbox / "14N6beLZiLrDRAxvHQE-w7e7rf-2xaCkq.pdf").write_bytes(MINIMAL_VALID_PDF + b"%arab\n")
            (inbox / "SNE_VI_Braille_Skills.pdf").write_bytes(MINIMAL_VALID_PDF + b"%vi\n")
            # Place 1 corrupt non-PDF file
            (inbox / "Grade_9_English_corrupt.pdf").write_bytes(b"<html>not a pdf</html>")

            res = intake.process_grade(kicd_dir, 9)
            intake.regenerate_master_summary(kicd_dir, [9])

            self.assertEqual(len(res["matched"]), 3)
            self.assertEqual(len(res["invalid"]), 1)

            reg = json.loads((g9 / "document-registry.json").read_text(encoding="utf-8"))
            statuses = {d["learningAreaCode"]: d["downloadStatus"] for d in reg["documents"]}
            self.assertEqual(statuses["MATH"], "LOCAL_FILE_PROVIDED")
            self.assertEqual(statuses["ARAB"], "LOCAL_FILE_PROVIDED")
            self.assertEqual(statuses["BRAILLE"], "LOCAL_FILE_PROVIDED")
            self.assertEqual(reg["summary"]["localFileProvided"], 3)

            # Coverage matrix and master summary reflect LOCAL_FILE_PROVIDED
            matrix = (g9 / "coverage-matrix.md").read_text(encoding="utf-8")
            self.assertIn("LOCAL_FILE_PROVIDED", matrix)
            summary = (kicd_dir / "grades-1-9-coverage-summary.md").read_text(encoding="utf-8")
            self.assertIn("**3**", summary)

    def test_duplicate_skipped_and_new_version_archived(self):
        with tempfile.TemporaryDirectory() as tmp:
            kicd_dir = Path(tmp)
            g9 = kicd_dir / "grade-9"
            inbox = g9 / "inbox"
            inbox.mkdir(parents=True)
            (g9 / "document-registry.json").write_text(json.dumps(make_test_registry(9)), encoding="utf-8")

            pdf_v1 = inbox / "Grade_9_Mathematics.pdf"
            pdf_v1.write_bytes(MINIMAL_VALID_PDF + b"%v1\n")
            res1 = intake.process_grade(kicd_dir, 9)
            self.assertEqual(len(res1["matched"]), 1)

            # Re-run with identical file -> duplicate skipped
            res2 = intake.process_grade(kicd_dir, 9)
            self.assertEqual(len(res2["matched"]), 0)
            self.assertGreaterEqual(len(res2["duplicates"]), 1)

            # Overwrite inbox file with v2 -> updated and v1 archived
            pdf_v1.write_bytes(MINIMAL_VALID_PDF + b"%v2-revised\n")
            res3 = intake.process_grade(kicd_dir, 9)
            self.assertEqual(len(res3["matched"]), 1)
            reg = json.loads((g9 / "document-registry.json").read_text(encoding="utf-8"))
            math_doc = next(d for d in reg["documents"] if d["learningAreaCode"] == "MATH")
            self.assertEqual(len(math_doc["previousVersions"]), 1)
            self.assertTrue((g9 / "version-archive").exists())


if __name__ == "__main__":
    unittest.main()
