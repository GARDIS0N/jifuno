#!/usr/bin/env python3
"""
Multi-Grade Official KICD Discovery & Coverage Matrix Generator (Grades 1, 2, 7, 8 + Master 1-9 Summary).

Queries live official KICD WordPress REST API pages (kicd.ac.ke) for:
  - Lower Primary Regular (Grades 1-3 combined designs): page 7816
  - Junior School Regular (Grades 7, 8, 9): page 7835
  - SNE Grades 1, 2, 7, 8 (VI, PI, HI): official KICD SNE pages

Generates per-grade:
  - docs/curriculum/kicd/grade-{1,2,7,8}/document-registry.json
  - docs/curriculum/kicd/grade-{1,2,7,8}/coverage-matrix.md
And master summary:
  - docs/curriculum/kicd/grades-1-9-coverage-summary.md

Strictly respects KICD access controls (never bypasses Google Drive download restrictions)
and never invents curriculum content.
"""

import html as html_lib
import json
import re
import ssl
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
KICD_DIR = REPO_ROOT / "docs" / "curriculum" / "kicd"
HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}
SSL_CTX = ssl.create_default_context()

SNE_PAGES = {
    1: {"VI": 8187, "PI": 8163, "HI": 8129},
    2: {"VI": 8184, "PI": 8160, "HI": 8126},
    7: {"VI": 8097, "PI": 8092, "HI": 8087},
    8: {"VI": 7982, "PI": 7968, "HI": 7957},
}

CODE_MAP = {
    "english": "ENG",
    "english language": "ENG",
    "english activities": "ENG",
    "kiswahili": "KIS",
    "kiswahili language activities": "KIS",
    "mathematics": "MATH",
    "mathematical activities": "MATH",
    "environmental activities": "ENV",
    "integrated science": "INT_SCI",
    "social studies": "SOC",
    "agriculture": "AGRI",
    "agriculture and nutrition": "AGRI",
    "pre-technical studies": "PRE_TECH",
    "pre-technical": "PRE_TECH",
    "creative arts": "CAS",
    "creative arts and sports": "CAS",
    "creative arts & sports": "CAS",
    "creative activities": "CAS",
    "christian religious education": "CRE",
    "cre": "CRE",
    "hindu religious education": "HRE",
    "hre": "HRE",
    "islamic religious education": "IRE",
    "ire": "IRE",
    "arabic": "ARAB",
    "french": "FRE",
    "german": "GER",
    "indigenous language": "INDIG",
    "indigenous languages": "INDIG",
    "indigenous language activities": "INDIG",
    "mandarin": "MAND",
    "kenyan sign language": "KSL",
    "ksl": "KSL",
    "braille": "BRAILLE",
    "braille skills": "BRAILLE",
}


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=25, context=SSL_CTX) as r:
        return json.loads(r.read().decode("utf-8", errors="replace"))


def infer_code(name: str) -> str:
    clean = re.sub(r"^(?:vi|pi|hi)\s+", "", name.strip(), flags=re.I)
    low = re.sub(r"\s+", " ", clean.lower()).strip()
    if low in CODE_MAP:
        return CODE_MAP[low]
    for k, v in CODE_MAP.items():
        if k in low:
            return v
    return re.sub(r"[^A-Z0-9]+", "_", clean.upper()).strip("_")[:16]


def parse_details_section(content: str, sec_id: str, next_id: str | None = None):
    start = content.find(f'id="{sec_id}"')
    if start == -1:
        return []
    end = content.find(f'id="{next_id}"', start + 1) if next_id else len(content)
    if end == -1:
        end = len(content)
    chunk = content[start:end]
    out = []
    pat = re.compile(
        r'<details\s+class="[^"]*document[^"]*">\s*<summary>(.*?)<span>.*?</span></summary>.*?<iframe[^>]*src="(https://drive\.google\.com/file/d/([A-Za-z0-9_-]+)/preview)"',
        flags=re.S | re.I,
    )
    for m in pat.finditer(chunk):
        name = html_lib.unescape(re.sub(r"<[^>]+>", "", m.group(1))).strip()
        preview = m.group(2).strip()
        fid = m.group(3).strip()
        out.append({"name": name, "previewUrl": preview, "fileId": fid})
    return out


def parse_sne_page(pid: int, grp: str):
    page = fetch_json(f"https://kicd.ac.ke/wp-json/wp/v2/pages/{pid}")
    content = page["content"]["rendered"]
    entries = []
    # Try details/summary first
    pat_det = re.compile(
        r"<summary[^>]*>(.*?)</summary>.*?https://drive\.google\.com/file/d/([A-Za-z0-9_-]+)/preview",
        flags=re.S | re.I,
    )
    for m in pat_det.finditer(content):
        raw_t = re.sub(r"<span.*?</span>", "", m.group(1), flags=re.S | re.I)
        name = html_lib.unescape(re.sub(r"<[^>]+>", "", raw_t)).strip()
        fid = m.group(2).strip()
        entries.append({"name": name, "previewUrl": f"https://drive.google.com/file/d/{fid}/preview", "fileId": fid})
    if not entries:
        # Fallback: heading/label immediately preceding each iframe
        seen_fids = set()
        for m in re.finditer(r"https://drive\.google\.com/file/d/([A-Za-z0-9_-]+)/preview", content):
            fid = m.group(1)
            if fid in seen_fids:
                continue
            seen_fids.add(fid)
            before = content[max(0, m.start() - 240) : m.start()]
            # Extract last heading/tab text
            chunks = [
                html_lib.unescape(re.sub(r"<[^>]+>", "", c)).strip()
                for c in re.findall(r">(?:[^<]{2,80})<", before)
            ]
            chunks = [c for c in chunks if c and not re.match(r"^(read|view|open|preview|\s*)$", c, re.I)]
            name = chunks[-1] if chunks else f"{grp} Design ({fid[:8]})"
            entries.append({"name": name, "previewUrl": f"https://drive.google.com/file/d/{fid}/preview", "fileId": fid})
    return {
        "pageId": pid,
        "pageUrl": page["link"],
        "pageModified": page["modified"],
        "entries": entries,
    }


def make_doc_entry(grade_num: int, track: str, name: str, preview_url: str, fid: str, page_url: str, page_mod: str, combined_note: str | None = None):
    code = infer_code(name)
    return {
        "track": track,
        "learningAreaCode": code,
        "learningAreaName": name,
        "officialDocumentTitle": f"Grade {grade_num} {name}" + (f" ({combined_note})" if combined_note else ""),
        "sourcePageUrl": page_url,
        "previewUrl": preview_url,
        "downloadUrl": f"https://drive.usercontent.google.com/download?id={fid}&export=download&confirm=t",
        "googleDriveFileId": fid,
        "kicdPageModified": page_mod,
        "publicationDate": None,
        "version": "OFFICIAL_KICD_PORTAL_VIEW_ONLY",
        "fileFormat": "PDF",
        "localPath": None,
        "fileSizeBytes": 0,
        "sha256": None,
        "discovered": True,
        "accessible": False,
        "downloaded": False,
        "extracted": False,
        "verified": False,
        "downloadStatus": "BLOCKED_BY_OWNER",
        "downloadError": "KICD Google Drive embeds are view-only (copyRequiresWriterPermission).",
        "extractionStatus": "PENDING_ACQUISITION",
        "verificationStatus": "UNVERIFIED",
        "pageCount": None,
        "previousVersions": [],
    }


def write_grade_artifacts(grade_num: int, stage_name: str, reg_page_url: str, reg_page_mod: str, docs: list[dict]):
    g_dir = KICD_DIR / f"grade-{grade_num}"
    g_dir.mkdir(parents=True, exist_ok=True)
    reg_docs = [d for d in docs if d["track"] == "REGULAR"]
    sne_vi = [d for d in docs if d["track"] == "SNE_VI"]
    sne_pi = [d for d in docs if d["track"] == "SNE_PI"]
    sne_hi = [d for d in docs if d["track"] == "SNE_HI"]

    registry = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "frameworkCode": "KICD_CBC_CBE",
        "gradeNumber": grade_num,
        "gradeId": f"grade-{grade_num}",
        "stage": stage_name,
        "primaryPortalUrl": "https://kicd.ac.ke/",
        "authoritativeIndexUrl": reg_page_url,
        "kicdPageModified": reg_page_mod,
        "summary": {
            "totalDiscovered": len(docs),
            "regularDiscovered": len(reg_docs),
            "sneViDiscovered": len(sne_vi),
            "snePiDiscovered": len(sne_pi),
            "sneHiDiscovered": len(sne_hi),
            "accessiblePublicDownload": 0,
            "downloaded": 0,
            "extracted": 0,
            "verified": 0,
        },
        "documents": docs,
    }
    (g_dir / "document-registry.json").write_text(json.dumps(registry, indent=2), encoding="utf-8")

    lines = [
        f"# Grade {grade_num} KICD Curriculum Coverage Matrix (Regular & SNE)",
        "",
        f"- **Stage**: {stage_name}",
        f"- **Last Updated**: {datetime.now(timezone.utc).strftime('%Y-%m-%d')}",
        f"- **Authoritative Regular Index**: `{reg_page_url}`",
        "",
        "## Summary Counts",
        "| Track | Discovered | Accessible (Public) | Downloaded | Extracted | Verified |",
        "|---|---:|---:|---:|---:|---:|",
        f"| **Regular Grade {grade_num}** | {len(reg_docs)} | 0 | 0 | 0 | 0 |",
        f"| **SNE — Visual Impairment (VI)** | {len(sne_vi)} | 0 | 0 | 0 | 0 |",
        f"| **SNE — Physical Impairment (PI)** | {len(sne_pi)} | 0 | 0 | 0 | 0 |",
        f"| **SNE — Hearing Impairment (HI)** | {len(sne_hi)} | 0 | 0 | 0 | 0 |",
        f"| **TOTAL** | **{len(docs)}** | **0** | **0** | **0** | **0** |",
        "",
    ]

    for title, bucket in [
        (f"Regular Grade {grade_num}", reg_docs),
        (f"SNE Grade {grade_num} — Visual Impairment (VI)", sne_vi),
        (f"SNE Grade {grade_num} — Physical Impairment (PI)", sne_pi),
        (f"SNE Grade {grade_num} — Hearing Impairment (HI)", sne_hi),
    ]:
        lines.append(f"## {title} ({len(bucket)} Discovered)")
        lines.append("")
        lines.append("| # | Code | Learning Area | Discovered | Accessible | Downloaded | Extracted | Verified | Status |")
        lines.append("|---:|---|---|---|---|---|---|---|---|")
        for i, d in enumerate(bucket, 1):
            lines.append(
                f"| {i} | `{d['learningAreaCode']}` | {d['learningAreaName']} | YES | NO | NO | NO | NO | `{d['downloadStatus']}` |"
            )
        lines.append("")

    (g_dir / "coverage-matrix.md").write_text("\n".join(lines), encoding="utf-8")
    return registry["summary"]


def main():
    print("Fetching KICD Lower Primary (7816) and Junior School (7835)...")
    lp_page = fetch_json("https://kicd.ac.ke/wp-json/wp/v2/pages/7816")
    js_page = fetch_json("https://kicd.ac.ke/wp-json/wp/v2/pages/7835")

    lp_entries = parse_details_section(lp_page["content"]["rendered"], "klp-grade1", None)
    g7_entries = parse_details_section(js_page["content"]["rendered"], "kjs-grade7", "kjs-grade8")
    g8_entries = parse_details_section(js_page["content"]["rendered"], "kjs-grade8", "kjs-grade9")

    summaries = {}
    grade_configs = [
        (1, "Lower Primary", lp_page["link"], lp_page["modified"], lp_entries, "Combined Grades 1-3 KICD Design"),
        (2, "Lower Primary", lp_page["link"], lp_page["modified"], lp_entries, "Combined Grades 1-3 KICD Design"),
        (7, "Junior School", js_page["link"], js_page["modified"], g7_entries, None),
        (8, "Junior School", js_page["link"], js_page["modified"], g8_entries, None),
    ]

    for gnum, stage, reg_url, reg_mod, reg_list, combined_note in grade_configs:
        docs = [
            make_doc_entry(gnum, "REGULAR", e["name"], e["previewUrl"], e["fileId"], reg_url, reg_mod, combined_note)
            for e in reg_list
        ]
        for grp, pid in SNE_PAGES[gnum].items():
            sne_data = parse_sne_page(pid, grp)
            for e in sne_data["entries"]:
                docs.append(
                    make_doc_entry(gnum, f"SNE_{grp}", e["name"], e["previewUrl"], e["fileId"], sne_data["pageUrl"], sne_data["pageModified"])
                )
        summaries[gnum] = write_grade_artifacts(gnum, stage, reg_url, reg_mod, docs)
        print(f"  Grade {gnum}: {summaries[gnum]}")

    # Load existing Grade 9 registry summary
    g9_reg = json.loads((KICD_DIR / "grade-9" / "document-registry.json").read_text(encoding="utf-8"))
    g9_sum = g9_reg["summary"]

    # Write master Grades 1-9 coverage summary
    master = [
        "# Jifuno Grades 1–9 Official KICD Curriculum Coverage Summary",
        "",
        f"- **Last Updated**: {datetime.now(timezone.utc).strftime('%Y-%m-%d')}",
        "- **Authoritative Portal**: `https://kicd.ac.ke/` (Regular + SNE VI/PI/HI)",
        "- **Policy**: Zero invented curriculum; zero access-control bypasses; zero unapproved production publishing.",
        "",
        "## Grades 1–9 Master Matrix",
        "",
        "| Grade | Stage | Regular Discovered | SNE Discovered | Total KICD Discovered | Live Supabase Backfill (DRAFT) | Public Download Accessible | Verified Published |",
        "|---|---|---:|---:|---:|---|---:|---:|",
        f"| **Grade 1** | Lower Primary | {summaries[1]['regularDiscovered']} *(1–3 combined)* | {summaries[1]['sneViDiscovered']+summaries[1]['snePiDiscovered']+summaries[1]['sneHiDiscovered']} | **{summaries[1]['totalDiscovered']}** | 0 rows | 0 | 0 |",
        f"| **Grade 2** | Lower Primary | {summaries[2]['regularDiscovered']} *(1–3 combined)* | {summaries[2]['sneViDiscovered']+summaries[2]['snePiDiscovered']+summaries[2]['sneHiDiscovered']} | **{summaries[2]['totalDiscovered']}** | 0 rows | 0 | 0 |",
        "| **Grade 3** | Lower Primary | 9 *(1–3 combined)* | — | *(Backfilled)* | 8 LAs, 27 strands, 62 sub-strands, 124 outcomes | 0 | 0 |",
        "| **Grade 4** | Upper Primary | — | — | *(Backfilled)* | 10 LAs, 37 strands, 94 sub-strands, 268 outcomes | 0 | 0 |",
        "| **Grade 5** | Upper Primary | — | — | *(Backfilled)* | 10 LAs, 39 strands, 102 sub-strands, 186 outcomes | 0 | 0 |",
        "| **Grade 6** | Upper Primary | — | — | *(Backfilled)* | 10 LAs, 39 strands, 102 sub-strands, 0 outcomes | 0 | 0 |",
        f"| **Grade 7** | Junior School | {summaries[7]['regularDiscovered']} | {summaries[7]['sneViDiscovered']+summaries[7]['snePiDiscovered']+summaries[7]['sneHiDiscovered']} | **{summaries[7]['totalDiscovered']}** | 0 rows | 0 | 0 |",
        f"| **Grade 8** | Junior School | {summaries[8]['regularDiscovered']} | {summaries[8]['sneViDiscovered']+summaries[8]['snePiDiscovered']+summaries[8]['sneHiDiscovered']} | **{summaries[8]['totalDiscovered']}** | 0 rows | 0 | 0 |",
        f"| **Grade 9** | Junior School | {g9_sum['regularDiscovered']} *(CRE missing)* | {g9_sum['sneDiscovered']} | **{g9_sum['totalDiscovered']}** | 0 rows | 0 | 0 |",
        "",
        "## Per-Grade Registries & Matrices",
        "- Grade 1: `docs/curriculum/kicd/grade-1/document-registry.json` & `coverage-matrix.md`",
        "- Grade 2: `docs/curriculum/kicd/grade-2/document-registry.json` & `coverage-matrix.md`",
        "- Grade 7: `docs/curriculum/kicd/grade-7/document-registry.json` & `coverage-matrix.md`",
        "- Grade 8: `docs/curriculum/kicd/grade-8/document-registry.json` & `coverage-matrix.md`",
        "- Grade 9: `docs/curriculum/kicd/grade-9/document-registry.json`, `coverage-matrix.md`, & `authorized-access-guide.md`",
    ]
    (KICD_DIR / "grades-1-9-coverage-summary.md").write_text("\n".join(master), encoding="utf-8")
    print("Wrote docs/curriculum/kicd/grades-1-9-coverage-summary.md")


if __name__ == "__main__":
    main()
