# Jifuno CBC Content Gap Analysis, First-Slice Plan & Provenance Standard

- **Date**: 2026-11-25
- **Target Scope**: Grades 1, 2, 7, 8, and 9 (with context on existing Grades 3–6)
- **Hard Constraint**: Zero curriculum structure (`strands`, `sub_strands`, `learning_outcomes`) may be invented or populated from third-party sites; every outcome ID must trace to an authorized KICD Curriculum Design PDF.

---

## 1. Per-Grade & Per-Subject Gap Analysis

Verified against live Supabase (`jifuno` / `gvddvgscydjzpqffwxrn`) on 2026-11-25:

| Grade | Stage | In Live App & DB Today | Official KICD Outcomes Available Locally? | Legitimate `OPEN` OER Available for Lesson Content? | What Is Missing Before Learners Can Play |
|---|---|---|---|---|---|
| **Grade 1** | Lower Primary | Grade shell & `kasuku` theme active; **0** LAs, **0** strands, **0** outcomes, **0** questions | **No** (9 Regular G1–3 PDFs `BLOCKED_BY_OWNER`) | **Strong** for English, Kiswahili & Math (*African Storybook*, *StoryWeaver*, *Illustrative Math K–5*, *TESSA*); **Weak** for CRE/IRE/HRE/Indigenous | 1. Authorized KICD G1–3 PDFs to extract official outcomes.<br>2. Age-6–7 audio-friendly short items & picture-supported questions. |
| **Grade 2** | Lower Primary | Grade shell & `kasuku` theme active; **0** LAs, **0** strands, **0** outcomes, **0** questions | **No** (9 Regular G1–3 PDFs `BLOCKED_BY_OWNER`) | **Strong** for English, Kiswahili & Math (*African Storybook*, *StoryWeaver*, *Illustrative Math K–5*, *TESSA*); **Weak** for CRE/IRE/HRE/Indigenous | 1. Authorized KICD G1–3 PDFs.<br>2. Original/OER-adapted Grade 2 lessons mapped to verified outcomes. |
| **Grades 3–5** | Lower / Upper Primary | **28** LAs, **103** strands, **258** sub-strands, **578** `DRAFT` outcomes, **6,278** questions | **Unverified** (`DRAFT / NEEDS_REVIEW` placeholder citations; 42 empty sub-strands + 4 empty strands) | Good OER coverage for Math, English, Kiswahili, Science | Page-level KICD citation reconciliation + filling 42 Grade 5 & 2 Grade 4 outcome-less sub-strands before promoting `DRAFT -> PUBLISHED`. |
| **Grade 6** | Upper Primary | **10** LAs, **39** strands, **102** sub-strands, **0** outcomes, **2,448** questions | **No** (0 outcomes in DB; placeholder citations) | Good OER coverage for Math, English, Science | Official KICD Grade 6 specific learning outcomes + page citations. |
| **Grade 7** | Junior School | Grade shell & `tai` theme active; **0** LAs, **0** strands, **0** outcomes, **0** questions | **No** (16 Regular PDFs `BLOCKED_BY_OWNER`) | **Very Strong** for **Mathematics** & **Integrated Science** (*Siyavula CC BY*, *Illustrative Math 6–8 CC BY 4.0*, *TESSA*, *KNBS data*); Moderate for English/Social Studies/Agriculture; Weak for Pre-Tech/CRE/IRE/HRE/Foreign Languages | 1. Authorized KICD Grade 7 PDFs for target subjects.<br>2. Original + `CC BY` OER-adapted Junior School lessons & 10-question missions. |
| **Grade 8** | Junior School | Grade shell & `tai` theme active; **0** LAs, **0** strands, **0** outcomes, **0** questions | **No** (16 Regular PDFs `BLOCKED_BY_OWNER`) | **Very Strong** for **Mathematics** & **Integrated Science** (*Siyavula CC BY*, *IM 6–8 CC BY 4.0*, *KNBS*) | 1. Authorized KICD Grade 8 PDFs.<br>2. Mapped lessons & practice items. |
| **Grade 9** | Junior School | Grade shell, SBA & transition report UI active; **0** LAs, **0** strands, **0** outcomes, **0** questions | **No** (14 `BLOCKED_BY_OWNER`, Arabic `404`, CRE missing on portal) | **Very Strong** for **Mathematics** & **Integrated Science** (*Siyavula CC BY*, *OpenStax CC BY 4.0 legacy titles*, *KNBS*) | 1. Authorized KICD Grade 9 PDFs (plus SBA & pathway circulars).<br>2. High-rigor terminal Junior School lessons & 12-question missions. |

---

## 2. Recommended Launch-Sized First Slice

### Recommendation: **Grade 7 — Mathematics & Integrated Science** *(followed immediately by Grade 9 Mathematics & Integrated Science once PDFs arrive)*

**Why this slice wins on learner impact, legal safety, and speed:**
1. **Highest Junior School parent & learner demand**: Parents pay most readily for Junior School STEM revision (`Mathematics` and `Integrated Science`), where abstract concepts jump sharply from Upper Primary.
2. **Best `OPEN` (`CC BY 4.0`) source availability**: Unlike Pre-Technical Studies or Religious Education (which have almost zero `CC BY` OER), Grade 7 Mathematics and Integrated Science have **two world-class, commercially-permissible `CC BY` sources** (*Illustrative Mathematics 6–8 CC BY 4.0* and *Siyavula CC BY web textbooks*), plus **KNBS Open License** Kenyan statistics for authentic local word problems.
3. **Manageable, completable scope**:
   - **2 PDFs needed from KICD** (`Grade 7 Mathematics` + `Grade 7 Integrated Science`) to unlock 100% verified strands, sub-strands, and specific learning outcomes.
   - Target **1 complete Strand per subject first** (~3–5 sub-strands each, ~30–50 verified practice questions per subject = ~80–100 high-quality questions + worked examples) to prove the end-to-end KICD extraction → OER/original authoring → human review → publish pipeline before scaling across Grades 8–9 and Lower Primary (Grades 1–2 English/Kiswahili/Math with *African Storybook* & *StoryWeaver*).

---

## 3. Proposed Lesson Item Format & Mandatory Provenance Schema

Every lesson unit mapped to a verified KICD `sub_strand_id` and `learning_outcome_id` should follow a compact 4-part structure tailored to mobile Kenyan learners, paired with a strict `provenance` block:

```json
{
  "itemId": "les-g7-math-1-1-integers",
  "gradeId": "grade-7",
  "learningAreaCode": "MATH",
  "strandId": "st-g7-math-1-0",
  "subStrandId": "ss-g7-math-1-1",
  "learningOutcomeId": "lo-g7-math-1-1-a",
  "kicdSourceReference": "KICD Grade 7 Mathematics Rationalised Curriculum Design (2024, p. 4)",
  "lessonContent": {
    "conceptSummary": "2–4 short, plain-language sentences introducing the concept in a real Kenyan context (e.g. M-Pesa balances, Lake Nakuru elevation, shamba measurements).",
    "workedExample": {
      "problem": "Step-by-step example problem.",
      "steps": [
        "Step 1: Identify given values...",
        "Step 2: Apply rule...",
        "Step 3: State final answer with units."
      ],
      "finalAnswer": "Exact answer"
    },
    "practiceQuestions": [
      {
        "questionId": "q-g7-math-1-1-001",
        "type": "MULTIPLE_CHOICE",
        "difficulty": "EASY",
        "prompt": "Clear, unambiguous stem...",
        "options": [
          { "id": "A", "text": "..." },
          { "id": "B", "text": "..." },
          { "id": "C", "text": "..." },
          { "id": "D", "text": "..." }
        ],
        "correctOptionId": "B",
        "socraticHint": "Guiding hint without giving away the answer.",
        "explanation": "Why B is correct and why common distractors fail."
      }
    ]
  },
  "provenance": {
    "sourceId": "SRC-IM-68-MATH | SRC-SIYAVULA-SCI | SRC-JIFUNO-ORIGINAL",
    "sourceUrl": "https://illustrativemathematics.org/...",
    "licence": "CC-BY-4.0 | CC-BY-SA-4.0 | JIFUNO-ORIGINAL",
    "attributionText": "Adapted from Illustrative Mathematics Grade 7, Unit 5 (CC BY 4.0).",
    "shareAlikeRequired": false,
    "authorType": "ORIGINAL | OER_ADAPTED | AI_ASSISTED",
    "aiModelUsed": null,
    "createdBy": "author-handle",
    "createdAt": "2026-11-25T12:00:00Z",
    "reviewedBy": null,
    "reviewedAt": null,
    "outcomeAlignmentChecked": false,
    "answerKeyVerified": false,
    "licenceVerified": false,
    "status": "DRAFT"
  }
}
```

### Non-Negotiable Provenance Rules
1. **`status` defaults strictly to `"DRAFT"`** — no item enters `"PUBLISHED"` on creation.
2. **Mandatory `learningOutcomeId` & `kicdSourceReference`** — orphan items or items pointing to `UNVERIFIED` outcomes cannot be published.
3. **Explicit `authorType`**: Any item drafted or adapted with an LLM **must** set `"authorType": "AI_ASSISTED"` and record `"aiModelUsed"`.
4. **Licence isolation**:
   - Items adapted from `CC BY-SA 4.0` sources (*TESSA*, *Wikibooks*) must set `"shareAlikeRequired": true` so Jifuno can display the required per-item `CC BY-SA 4.0` notice and export those text items openly on request.
   - `RESTRICTED` (`CC BY-NC*`) and `PROPRIETARY` sources are **rejected by validation** (`licence` allow-list: `JIFUNO-ORIGINAL`, `CC0-1.0`, `CC-BY-3.0`, `CC-BY-4.0`, `CC-BY-SA-4.0`, `KNBS-OPEN-LICENSE`).

---

## 4. Human Review & Publishing Workflow

Before any Grade 1, 2, 7, 8, or 9 lesson or question becomes visible to learners (`status: "PUBLISHED"`):

1. **Step 1 — Authorized KICD Outcome Intake (`BLOCKED` until PDFs arrive)**
   - Place official KICD PDF in `docs/curriculum/kicd/grade-<n>/inbox/`.
   - Run `python scripts/kicd/intake_local_pdfs.py` and extract verbatim strands, sub-strands, and specific learning outcomes with exact 1-based PDF page citations (`scripts/import_kicd_curriculum.ts --dry-run`).
   - Human reviewer spot-checks extracted outcomes against the KICD PDF pages and approves the curriculum skeleton.
2. **Step 2 — Content Drafting (`DRAFT`)**
   - Author original Kenyan-context items or adapt from `OPEN` sources in `docs/content/source-register.md` (`CC BY 4.0` preferred).
   - If AI assists in drafting explanations, distractors, or Kiswahili translations, tag `authorType = "AI_ASSISTED"` automatically.
3. **Step 3 — 4-Point Human Review Checklist (`DRAFT -> REVIEWED`)**
   A human reviewer (teacher / curriculum lead — **never the same AI session that generated the item**) verifies and signs off (`reviewedBy`, `reviewedAt`):
   - **Outcome Alignment (`outcomeAlignmentChecked = true`)**: Does the item test the exact KICD specific learning outcome and cognitive verb (e.g., *identify*, *calculate*, *classify*) at the right grade level?
   - **Mathematical / Scientific & Answer-Key Accuracy (`answerKeyVerified = true`)**: Solve every problem independently; confirm exactly one unambiguous correct option and accurate worked-example steps.
   - **Kenyan Cultural & Age Appropriateness**: Uses authentic Kenyan names, counties, currency (`KES`), metric units, and safe child-friendly language.
   - **Licence & Attribution Compliance (`licenceVerified = true`)**: Confirms zero textbook/exam copying and verifies required `attributionText` for `CC BY` / `CC BY-SA` / `KNBS` items.
4. **Step 4 — Explicit Promotion Gate (`REVIEWED -> PUBLISHED`)**
   - Promotion runs through `CurriculumReviewQueue` (`APPROVED: publish <gradeId> <learningAreaCode>`), hard-blocking any item where `status !== 'REVIEWED'`, `outcomeAlignmentChecked !== true`, `answerKeyVerified !== true`, `licenceVerified !== true`, or `kicdSourceReference` is missing.
