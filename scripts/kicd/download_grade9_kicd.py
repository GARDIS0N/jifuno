#!/usr/bin/env python3
"""
Phase 2 & 3: Official KICD Grade 9 Curriculum Document Discovery & Downloader.

- Discovers official Grade 9 curriculum designs directly from KICD's WordPress API
  (https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/).
- Downloads original PDFs into docs/curriculum/kicd/grade-9/source-pdfs/<slug>/.
- Verifies %PDF- magic header, computes SHA-256 checksums, and writes
  docs/curriculum/kicd/grade-9/document-registry.json.
- Safe 3x retry handling; never substitutes third-party sources.
"""

import hashlib
import html as html_lib
import json
import os
import re
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
GRADE9_DIR = REPO_ROOT / "docs" / "curriculum" / "kicd" / "grade-9"
SOURCE_PDFS_DIR = GRADE9_DIR / "source-pdfs"
REGISTRY_PATH = GRADE9_DIR / "document-registry.json"

KICD_PAGE_API = "https://kicd.ac.ke/wp-json/wp/v2/pages/7835"
KICD_SOURCE_PAGE = "https://kicd.ac.ke/cbc-materials/curriculum-designs/junior-school-designs/"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
}
SSL_CTX = ssl.create_default_context()

LEARNING_AREA_CODES = {
    "English": "ENG",
    "Kiswahili": "KIS",
    "Mathematics": "MATH",
    "Integrated Science": "INT_SCI",
    "Social Studies": "SOC",
    "Agriculture": "AGRI",
    "Pre-Technical Studies": "PRE_TECH",
    "Creative Arts and Sports": "CAS",
    "Christian Religious Education": "CRE",
    "Hindu Religious Education": "HRE",
    "Islamic Religious Education": "IRE",
    "Arabic": "ARAB",
    "French": "FRE",
    "German": "GER",
    "Indigenous Language": "INDIG",
    "Mandarin": "MAND",
    "Kenyan Sign Language": "KSL",
}


def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def fetch_bytes(url: str, timeout: int = 60, retries: int = 3):
    last_err = None
    for attempt in range(1, retries + 1):
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=timeout, context=SSL_CTX) as resp:
                data = resp.read()
                content_type = resp.headers.get("Content-Type", "")
                content_disp = resp.headers.get("Content-Disposition", "")
                return resp.geturl(), resp.status, content_type, content_disp, data
        except Exception as exc:
            last_err = exc
            if attempt < retries:
                time.sleep(2 * attempt)
    raise last_err


def download_gdrive_pdf(file_id: str):
    """Download a public Google Drive PDF with automatic confirm fallback."""
    urls = [
        f"https://drive.usercontent.google.com/download?id={file_id}&export=download&confirm=t",
        f"https://drive.google.com/uc?export=download&id={file_id}&confirm=t",
    ]
    last_err = None
    for url in urls:
        try:
            final_url, status, ctype, cdisp, data = fetch_bytes(url, timeout=90, retries=3)
            if data[:5] == b"%PDF-":
                # Extract original filename from Content-Disposition if present
                orig_name = None
                m = re.search(r'filename\*?=(?:UTF-8\'\')?"?([^";\r\n]+)"?', cdisp, flags=re.I)
                if m:
                    orig_name = urllib.parse.unquote(m.group(1)).strip()
                return {
                    "ok": True,
                    "download_url": url,
                    "final_url": final_url,
                    "http_status": status,
                    "content_type": ctype,
                    "original_filename": orig_name,
                    "data": data,
                }
            else:
                text_preview = data.decode("utf-8", errors="replace")
                if "owner hasn&#39;t given you permission to download" in text_preview or "owner hasn't given you permission to download" in text_preview:
                    return {
                        "ok": False,
                        "status_code": "BLOCKED_BY_OWNER",
                        "error": "Google Drive owner disabled downloading (copyRequiresWriterPermission).",
                        "download_url": url,
                    }
                last_err = f"Non-PDF response ({ctype}, {len(data)} bytes) from {url}"
        except urllib.error.HTTPError as exc:
            last_err = f"HTTP Error {exc.code}: {exc.reason}"
            if exc.code == 404:
                return {"ok": False, "status_code": "FAILED_HTTP_404", "error": last_err, "download_url": url}
        except Exception as exc:
            last_err = str(exc)
    return {"ok": False, "status_code": "FAILED", "error": last_err, "download_url": urls[0]}


def discover_grade9_entries():
    _, _, _, _, raw = fetch_bytes(KICD_PAGE_API, timeout=30, retries=3)
    page = json.loads(raw.decode("utf-8", errors="replace"))
    content = page["content"]["rendered"]

    # Compare Grade 7, 8, 9 subjects to detect any missing learning area (e.g. CRE)
    def parse_section(sec_id: str, next_id: str | None):
        start = content.find(f'id="{sec_id}"')
        if start == -1:
            return []
        end = content.find(f'id="{next_id}"', start + 1) if next_id else len(content)
        if end == -1:
            end = len(content)
        chunk = content[start:end]
        entries = []
        pattern = re.compile(
            r'<details\s+class="kjs-document">\s*<summary>(.*?)<span>.*?</span></summary>.*?<iframe[^>]+title="([^"]+)"[^>]+src="(https://drive\.google\.com/file/d/([A-Za-z0-9_-]+)/preview)"',
            flags=re.S | re.I,
        )
        for m in pattern.finditer(chunk):
            la_name = html_lib.unescape(re.sub(r"<[^>]+>", "", m.group(1))).strip()
            iframe_title = html_lib.unescape(m.group(2)).strip()
            preview_url = m.group(3).strip()
            file_id = m.group(4).strip()
            entries.append(
                {
                    "learningAreaName": la_name,
                    "iframeTitle": iframe_title,
                    "previewUrl": preview_url,
                    "fileId": file_id,
                }
            )
        return entries

    g7 = parse_section("kjs-grade7", "kjs-grade8")
    g8 = parse_section("kjs-grade8", "kjs-grade9")
    g9 = parse_section("kjs-grade9", None)

    g7_names = {e["learningAreaName"] for e in g7}
    g8_names = {e["learningAreaName"] for e in g8}
    g9_names = {e["learningAreaName"] for e in g9}
    missing_from_g9 = sorted((g7_names | g8_names) - g9_names)

    return {
        "pageId": page["id"],
        "pageUrl": page["link"],
        "pageModified": page["modified"],
        "grade7Count": len(g7),
        "grade8Count": len(g8),
        "grade9Entries": g9,
        "missingFromGrade9ComparedToG7G8": missing_from_g9,
    }


def main():
    import urllib.parse  # ensure available for unquote

    for sub in ["source-pdfs", "extracted-json", "extracted-csv", "page-references", "reconciliation-reports"]:
        (GRADE9_DIR / sub).mkdir(parents=True, exist_ok=True)

    print("Discovering official KICD Grade 9 curriculum designs...")
    disc = discover_grade9_entries()
    print(
        f"Discovered {len(disc['grade9Entries'])} Grade 9 documents "
        f"(Grade 7 has {disc['grade7Count']}, Grade 8 has {disc['grade8Count']}; "
        f"present in G7/G8 but absent on KICD G9 page: {disc['missingFromGrade9ComparedToG7G8']})"
    )

    documents = []
    downloaded = 0
    failed = 0

    for idx, entry in enumerate(disc["grade9Entries"], 1):
        la_name = entry["learningAreaName"]
        la_code = LEARNING_AREA_CODES.get(la_name, re.sub(r"[^A-Z0-9]+", "_", la_name.upper()).strip("_"))
        slug = slugify(la_name)
        la_dir = SOURCE_PDFS_DIR / slug
        la_dir.mkdir(parents=True, exist_ok=True)
        local_pdf = la_dir / f"kicd-grade-9-{slug}.pdf"

        print(f"[{idx:02d}/{len(disc['grade9Entries']):02d}] Downloading {la_name} ({entry['fileId']})...")
        if local_pdf.exists() and local_pdf.stat().st_size > 10000:
            data = local_pdf.read_bytes()
            if data[:5] == b"%PDF-":
                sha = hashlib.sha256(data).hexdigest()
                print(f"       -> Cached OK ({len(data):,} bytes, sha256={sha[:12]}...)")
                downloaded += 1
                documents.append(
                    {
                        "learningAreaCode": la_code,
                        "learningAreaName": la_name,
                        "officialDocumentTitle": entry["iframeTitle"],
                        "sourcePageUrl": disc["pageUrl"],
                        "previewUrl": entry["previewUrl"],
                        "downloadUrl": f"https://drive.usercontent.google.com/download?id={entry['fileId']}&export=download&confirm=t",
                        "googleDriveFileId": entry["fileId"],
                        "kicdPageModified": disc["pageModified"],
                        "publicationDate": None,
                        "version": "OFFICIAL_KICD_PORTAL_2024_RATIONALISED_PENDING_PDF_CHECK",
                        "fileFormat": "PDF",
                        "localPath": str(local_pdf.relative_to(REPO_ROOT)).replace("\\", "/"),
                        "fileSizeBytes": len(data),
                        "sha256": sha,
                        "downloadStatus": "DOWNLOADED",
                        "verificationStatus": "DRAFT",
                        "pageCount": None,
                    }
                )
                continue

        res = download_gdrive_pdf(entry["fileId"])
        if res["ok"]:
            data = res["data"]
            local_pdf.write_bytes(data)
            sha = hashlib.sha256(data).hexdigest()
            downloaded += 1
            print(f"       -> OK ({len(data):,} bytes, orig={res.get('original_filename')}, sha256={sha[:12]}...)")
            documents.append(
                {
                    "learningAreaCode": la_code,
                    "learningAreaName": la_name,
                    "officialDocumentTitle": entry["iframeTitle"],
                    "originalFilename": res.get("original_filename"),
                    "sourcePageUrl": disc["pageUrl"],
                    "previewUrl": entry["previewUrl"],
                    "downloadUrl": res["download_url"],
                    "googleDriveFileId": entry["fileId"],
                    "kicdPageModified": disc["pageModified"],
                    "publicationDate": None,
                    "version": "OFFICIAL_KICD_PORTAL_PENDING_PDF_CHECK",
                    "fileFormat": "PDF",
                    "localPath": str(local_pdf.relative_to(REPO_ROOT)).replace("\\", "/"),
                    "fileSizeBytes": len(data),
                    "sha256": sha,
                    "downloadStatus": "DOWNLOADED",
                    "verificationStatus": "DRAFT",
                    "pageCount": None,
                }
            )
        else:
            failed += 1
            print(f"       -> FAILED: {res['error']}")
            documents.append(
                {
                    "learningAreaCode": la_code,
                    "learningAreaName": la_name,
                    "officialDocumentTitle": entry["iframeTitle"],
                    "sourcePageUrl": disc["pageUrl"],
                    "previewUrl": entry["previewUrl"],
                    "downloadUrl": res["download_url"],
                    "googleDriveFileId": entry["fileId"],
                    "kicdPageModified": disc["pageModified"],
                    "publicationDate": None,
                    "version": "UNKNOWN",
                    "fileFormat": "PDF",
                    "localPath": None,
                    "fileSizeBytes": 0,
                    "sha256": None,
                    "downloadStatus": res.get("status_code", "FAILED"),
                    "downloadError": res["error"],
                    "verificationStatus": "UNVERIFIED",
                    "pageCount": None,
                }
            )

    registry = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "frameworkCode": "KICD_CBC_CBE",
        "gradeNumber": 9,
        "gradeId": "grade-9",
        "primaryPortalUrl": "https://kicd.ac.ke/",
        "authoritativeIndexUrl": disc["pageUrl"],
        "legacyUrlStatus": {
            "url": "https://kicd.ac.ke/cbc-materials/curriculum-designs/grade-nine-designs/",
            "httpStatus": 404,
            "notes": "KICD consolidated Grades 7-9 under /cbc-materials/curriculum-designs/junior-school-designs/#kjs-grade9",
        },
        "kicdPageModified": disc["pageModified"],
        "summary": {
            "totalDiscovered": len(documents),
            "downloaded": downloaded,
            "failed": failed,
            "missingFromGrade9ComparedToG7G8": disc["missingFromGrade9ComparedToG7G8"],
        },
        "documents": documents,
    }

    REGISTRY_PATH.write_text(json.dumps(registry, indent=2), encoding="utf-8")
    print(f"\nWrote {REGISTRY_PATH} ({downloaded}/{len(documents)} downloaded, {failed} failed)")


if __name__ == "__main__":
    main()
