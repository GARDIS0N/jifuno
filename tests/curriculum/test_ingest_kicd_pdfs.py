import json
import tempfile
import unittest
from pathlib import Path

from scripts.curriculum.ingest_kicd_pdfs import run_intake


def make_minimal_valid_pdf(marker: str = "KICD Curriculum Design") -> bytes:
    """Builds a minimal syntactically valid 1-page PDF byte stream."""
    stream_body = f"BT /F1 12 Tf 72 720 Td ({marker}) Tj ET".encode("ascii")
    objs = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
        f"4 0 obj\n<< /Length {len(stream_body)} >>\nstream\n".encode("ascii")
        + stream_body
        + b"\nendstream\nendobj\n",
        b"5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    ]
    out = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objs:
        offsets.append(len(out))
        out.extend(obj)
    xref_pos = len(out)
    out.extend(f"xref\n0 {len(offsets)}\n".encode("ascii"))
    out.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        out.extend(f"{off:010d} 00000 n \n".encode("ascii"))
    out.extend(
        f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode(
            "ascii"
        )
    )
    return bytes(out)


def seed_sample_registry(grade_dir: Path, grade_num: int = 7) -> Path:
    grade_dir.mkdir(parents=True, exist_ok=True)
    (grade_dir / "inbox").mkdir(exist_ok=True)
    (grade_dir / "source-pdfs").mkdir(exist_ok=True)
    registry = {
        "gradeNumber": grade_num,
        "gradeId": f"grade-{grade_num}",
        "stage": "Junior School",
        "authoritativeIndexUrl": "https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/",
        "summary": {},
        "documents": [
            {
                "track": "REGULAR",
                "learningAreaCode": "MATH",
                "learningAreaName": "Mathematics",
                "officialDocumentTitle": f"Grade {grade_num} Mathematics",
                "googleDriveFileId": "1AbCdEfGhIjKlMnOpQrStUvWxYz",
                "downloadStatus": "BLOCKED_BY_OWNER",
                "downloaded": False,
                "accessible": False,
                "extracted": False,
                "verified": False,
                "localPath": None,
                "sha256": None,
                "fileSizeBytes": 0,
            },
            {
                "track": "SNE_VI",
                "learningAreaCode": "BRAILLE",
                "learningAreaName": ">Braille Skills<",
                "officialDocumentTitle": f"Grade {grade_num} VI Braille Skills",
                "googleDriveFileId": "1ViBrAiLlEfIlEiD999999",
                "downloadStatus": "BLOCKED_BY_OWNER",
                "downloaded": False,
                "accessible": False,
                "extracted": False,
                "verified": False,
                "localPath": None,
                "sha256": None,
                "fileSizeBytes": 0,
            },
        ],
    }
    reg_path = grade_dir / "document-registry.json"
    reg_path.write_text(json.dumps(registry, indent=2), encoding="utf-8")
    return reg_path


class TestIngestKicdPdfs(unittest.TestCase):
    def test_inbox_valid_pdf_matches_by_title_and_updates_registry_and_matrix(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            kicd_dir = Path(tmp) / "docs" / "curriculum" / "kicd"
            g7_dir = kicd_dir / "grade-7"
            reg_path = seed_sample_registry(g7_dir, 7)

            inbox_pdf = g7_dir / "inbox" / "Grade_7_Mathematics_Official.pdf"
            inbox_pdf.write_bytes(make_minimal_valid_pdf("Grade 7 Mathematics"))

            rep = run_intake(kicd_dir=kicd_dir, init_dirs=True, dry_run=False)
            self.assertEqual(len(rep["matched"]), 1)
            self.assertEqual(rep["matched"][0]["code"], "MATH")
            self.assertEqual(rep["matched"][0]["newStatus"], "LOCAL_FILE_PROVIDED")
            self.assertFalse(inbox_pdf.exists(), "Inbox file should move to source-pdfs")

            dest = g7_dir / "source-pdfs" / "regular-math" / "kicd-grade-7-regular-math.pdf"
            self.assertTrue(dest.exists())

            updated = json.loads(reg_path.read_text(encoding="utf-8"))
            math_doc = updated["documents"][0]
            self.assertEqual(math_doc["downloadStatus"], "LOCAL_FILE_PROVIDED")
            self.assertTrue(math_doc["downloaded"])
            self.assertIsNotNone(math_doc["sha256"])
            self.assertEqual(updated["summary"]["localFilesProvided"], 1)

            matrix_md = (g7_dir / "coverage-matrix.md").read_text(encoding="utf-8")
            self.assertIn("`LOCAL_FILE_PROVIDED`", matrix_md)
            self.assertIn("Braille Skills", matrix_md)
            self.assertNotIn(">Braille Skills<", matrix_md)

    def test_matches_by_drive_id_and_sne_track_and_tracks_version_updates(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            kicd_dir = Path(tmp) / "docs" / "curriculum" / "kicd"
            g7_dir = kicd_dir / "grade-7"
            reg_path = seed_sample_registry(g7_dir, 7)

            # Match by Google Drive file ID
            p1 = g7_dir / "inbox" / "1ViBrAiLlEfIlEiD999999.pdf"
            p1.write_bytes(make_minimal_valid_pdf("Braille v1"))
            rep1 = run_intake(kicd_dir=kicd_dir)
            self.assertEqual(len(rep1["matched"]), 1)
            self.assertEqual(rep1["matched"][0]["track"], "SNE_VI")
            self.assertEqual(rep1["matched"][0]["code"], "BRAILLE")

            # Re-running without changes is idempotent
            rep_same = run_intake(kicd_dir=kicd_dir)
            self.assertEqual(len(rep_same["matched"]), 0)
            self.assertEqual(len(rep_same["unchanged"]), 1)

            # Drop updated version in inbox -> archives old sha256 in previousVersions
            p2 = g7_dir / "inbox" / "SNE_VI_Braille_Skills_v2.pdf"
            p2.write_bytes(make_minimal_valid_pdf("Braille v2 revised"))
            rep2 = run_intake(kicd_dir=kicd_dir)
            self.assertEqual(len(rep2["matched"]), 1)

            updated = json.loads(reg_path.read_text(encoding="utf-8"))
            braille_doc = updated["documents"][1]
            self.assertEqual(len(braille_doc["previousVersions"]), 1)

    def test_rejects_non_pdf_and_truncated_files_without_mutating_status(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            kicd_dir = Path(tmp) / "docs" / "curriculum" / "kicd"
            g7_dir = kicd_dir / "grade-7"
            reg_path = seed_sample_registry(g7_dir, 7)

            (g7_dir / "inbox" / "Grade_7_Mathematics_html.pdf").write_bytes(
                b"<html>Not a PDF at all, owner blocked download</html>"
            )
            (g7_dir / "inbox" / "Grade_7_Mathematics_truncated.pdf").write_bytes(
                b"%PDF-1.4\n1 0 obj\n<< >>\nendobj\n" + (b"x" * 100)
            )

            rep = run_intake(kicd_dir=kicd_dir)
            self.assertEqual(len(rep["matched"]), 0)
            self.assertEqual(len(rep["rejectedInvalidPdf"]), 2)

            updated = json.loads(reg_path.read_text(encoding="utf-8"))
            self.assertEqual(updated["documents"][0]["downloadStatus"], "BLOCKED_BY_OWNER")


if __name__ == "__main__":
    unittest.main()
