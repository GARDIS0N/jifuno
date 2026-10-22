# Jifuno CBC Content-Authoring Guide

This guide enables educators, curriculum designers, and administrators to create, validate, and bulk-import curriculum-aligned questions for Jifuno without touching application code.

---

## 1. Pedagogical Guidelines (CBC Curriculum Grades 3–6)
- **Age-Appropriate Language**: 8–12 year-olds. Clear, encouraging, conversational English and standard Kenyan Kiswahili.
- **Kenyan Cultural Context**: Use familiar local contexts (e.g. shillings, chapati, sukuma wiki, matatus, Lake Nakuru, Mount Kenya, Nairobi, Mombasa).
- **Competency-Based Focus**: Questions must test application and critical thinking rather than rote recall.
- **Socratic Hints**: Every question must provide a scaffolding hint that nudges the child toward finding the answer themselves.

---

## 2. Supported Question Formats

| Question Type | Description | Required Fields |
| :--- | :--- | :--- |
| `MULTIPLE_CHOICE` | 3 or 4 options with single correct choice | `options` (min 2, max 4), `correctOptionId` |
| `TRUE_FALSE` | True or False binary evaluation | `correctBoolean` (true/false) or `options` |
| `FILL_BLANK` | Text completion with accepted answers | `acceptedAnswers` array, `correctAnswer` |
| `MATCHING` | Item-to-item pairs (e.g. word to definition) | `matchingPairs` array with `{ left, right }` |

---

## 3. CSV Import Format
Educators can write questions in spreadsheet tools (Google Sheets, Microsoft Excel) and export as CSV with the following columns:

```csv
id,strandId,subStrandId,type,promptEn,promptSw,optA,optB,optC,optD,correctKey,explanationEn,explanationSw,hintEn,hintSw,difficulty,kenyanContext
g4-math-num-01,strand-math-num,substrand-mult,MULTIPLE_CHOICE,What is 6 multiplied by 8?,Je ni nini 6 ikizidishwa kwa 8?,42,48,54,46,optB,6 groups of 8 equals 48.,Makundi 6 ya 8 ni 48.,Count by 8 six times.,Hesabu kwa nane mara sita.,MEDIUM,Selling bags of maize at the local market
```

---

## 4. Automated Content Quality Validator
The validator (`src/services/contentQualityValidator.ts`) automatically enforces the following before questions are saved:
1. **Prompt Length**: Minimum 10 characters.
2. **Option Diversity**: All options must be unique and non-empty.
3. **Valid Correct Key**: The specified correct key must exist in the options list.
4. **Answer Distribution Bias**: Checks that correct answers are balanced evenly across positions A, B, C, D (target ~25% each).
5. **Duplicate Detection**: Flags questions with duplicate text or duplicate IDs.
6. **No Toxic Language**: Rejects harmful or inappropriate words.

---

## 5. Bulk Import via Admin Portal
1. Navigate to the Admin Dashboard (`/admin`).
2. Click **Bulk Content Import**.
3. Choose file type: **CSV** or **JSON**.
4. Paste content or select your exported spreadsheet file.
5. Review the validation summary (Total, Valid, Errors, Bias Score).
6. Click **Import Questions** to commit directly to the CBE database.
