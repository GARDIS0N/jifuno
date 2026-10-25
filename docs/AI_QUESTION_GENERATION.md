# Jifuno: Zero-Cost Scheduled AI Question Generation Engine

## 1. Executive Summary & Brand Alignment

**Brand Promise:** *"Learn. Play. Grow."*  
**Curriculum Target:** Kenyan Competency-Based Education (CBE) / CBC for Grades 3–6.  
**Budgetary Constraint:** **KSh 0.00 additional spend**.  

The Jifuno AI Question Generation Engine is an autonomous, curriculum-grounded batch system designed to detect content gaps across Grades 3–6 learning areas and expand the active question bank without incurring API or infrastructure costs. The engine uses Google AI Studio's Gemini 2.5 Flash free tier, enforces deterministic validation, and isolates candidate questions until an administrator approves them.

---

## 2. Architecture & Data Flow

```mermaid
flowchart TD
    A["Scheduled Trigger / Vercel Cron<br>(Sundays 05:00 EAT / 02:00 UTC)"] --> B["Acquire Distributed Lock<br>(acquire_ai_generation_lock)"]
    B --> C{"ENABLE_AI_QUESTION_GENERATION<br>=== 'true'?"}
    C -- "No" --> D["Safely Skip Batch Run (Logged)"]
    C -- "Yes" --> E["Content Gap Detector<br>(Audits CBC Strands vs Bank)"]
    E --> F["Rank Gaps & Allocate Batch<br>(Hard Cap: 20 Questions, Max 5/Topic)"]
    F --> G["Server-Side Gemini Adapter<br>(Structured JSON, Zero Learner PII)"]
    G --> H["10-Check Automated Quality Gate"]
    H --> I["Deterministic Arithmetic Verifier<br>(Code-evaluated Calculation)"]
    H --> J["Bank Deduplication<br>(Normalized Jaccard < 85%)"]
    H --> K["Curriculum & Schema Validation"]
    H --> L{"Quality Score >= 80% &<br>0 Critical Failures?"}
    L -- "Pass" --> M["ai_question_candidates<br>Status: PENDING_REVIEW"]
    L -- "Fail" --> N["ai_question_candidates<br>Status: REJECTED with Reason"]
    M --> O["Admin Control Panel<br>(AI Review Queue)"]
    O --> P{"Admin Decision"}
    P -- "Approve" --> Q["Status: APPROVED"]
    P -- "Reject" --> R["Status: REJECTED"]
    Q --> S["Publish to Bank<br>(Injected into CBE Bank & Questions Table)"]
    S --> T["Status: PUBLISHED<br>(Live for Learners)"]
    M --> U["Release Distributed Lock<br>(release_ai_generation_lock)"]
    N --> U
```

---

## 3. Zero-Cost Budget & Quota Controls

| Control Parameter | Value | Enforcement Mechanism |
| :--- | :--- | :--- |
| **Monetary Cost** | **KSh 0.00 / $0.00** | Strict reliance on Google AI Studio Gemini API free-tier tokens. No paid model fallback. |
| **Batch Cap** | **Max 20 questions / run** | Hardcoded ceiling in `contentGapDetector.ts` and `questionGenerator.ts`. |
| **Topic Diversity** | **Max 5 questions / sub-strand** | Prevents generation clustering in a single sub-strand. |
| **Target Threshold** | **5 approved questions** | Only sub-strands with $< 5$ approved questions are targeted. |
| **Rate Limit / 429 Handling** | Bounded backoff (1s, 2s) | Max 2 transient retries; aborts immediately on 429 quota exhaustion. |
| **Cost Tracking** | Recorded as `$0.00` | Logged in `ai_generation_runs` and `ai_question_candidates`. |

---

## 4. 10-Check Automated Quality Gate

Every generated question must pass independent code-level validators before entering the administrator review queue:

1. **Schema & Required Fields:** Ensures prompt, options, correct key, and explanation are populated.
2. **Curriculum Alignment:** Validates `gradeId` (Grade 3–6) and official CBC `subStrandId` against `ALL_CURRICULUM_GRADES`.
3. **Correct Answer Existence:** Verifies that `correctOptionId` or `correct_answer` is present in the `options` array.
4. **Deterministic Arithmetic Verification:** Detects arithmetic expressions (e.g., $250 + 150$, $12 \times 5$, $45 - 20$) and computes the answer mathematically. Rejects mismatches.
5. **Option Uniqueness & Distractor Validity:** Rejects questions with duplicate options or identical text.
6. **Duplicate Detection:** Normalizes prompts (lowercasing, punctuation removal) and calculates Jaccard token overlap against all 8,700+ existing bank questions ($< 85\%$ threshold).
7. **Age-Appropriateness & Length:** Rejects prompts $< 10$ characters or $> 350$ characters.
8. **Explanation Consistency:** Validates that explanation is non-empty, constructive, and references the answer.
9. **Supported Question Type:** Validates that question type is supported by Jifuno's renderer (`MULTIPLE_CHOICE` or `TRUE_FALSE`).
10. **Contradiction Detection:** Checks for impossible scenarios (e.g. negative lengths, invalid true/false choices).

---

## 5. Candidate Lifecycle

| Status | Learner Visible | Description | Permitted Transitions |
| :--- | :---: | :--- | :--- |
| `PENDING_REVIEW` | ❌ No | Passed quality gate; awaiting human administrative inspection. | `APPROVED`, `REJECTED` |
| `APPROVED` | ❌ No | Approved by administrator; ready for deployment to live bank. | `PUBLISHED`, `REJECTED` |
| `REJECTED` | ❌ No | Failed quality gate or rejected by administrator with documented reason. | `ARCHIVED` |
| `PUBLISHED` | ✅ Yes | Injected into live CBE database and Supabase `questions` table. | `ARCHIVED` |
| `ARCHIVED` | ❌ No | Deprecated or retired from learner rotation. | None |

---

## 6. Environment Variables

| Variable | Required | Default | Purpose |
| :--- | :---: | :---: | :--- |
| `ENABLE_AI_QUESTION_GENERATION` | Yes | `false` | Master feature flag; generation aborts safely if not set to `'true'`. |
| `GEMINI_API_KEY` | Yes (for live AI) | None | Google AI Studio free-tier API key. Never exposed to browser or logs. |
| `CRON_SECRET` | Optional | None | Bearer token protecting scheduled endpoints from unauthorized calls. |

---

## 7. API Endpoints

### 7.1 Scheduled / Batch Trigger
- **`POST /api/jobs/ai-question-generation`**
  - **Auth:** `CRON_SECRET` header or Admin user session.
  - **Body (optional):** `{ "maxQuestions": 20, "mockMode": false }`
  - **Response:**
    ```json
    {
      "success": true,
      "runResult": {
        "runId": "uuid",
        "generation": { "totalGenerated": 20, "totalPassed": 18, "totalRejected": 2 },
        "budget": { "estimatedCostUsd": 0.00, "isFreeTier": true }
      }
    }
    ```

### 7.2 Admin Review Endpoints
- **`GET /api/admin/ai-candidates`**
  - Returns filtered candidate questions (`status`, `grade`, `subject`).
- **`POST /api/admin/ai-candidates/:id/review`**
  - Body: `{ "action": "APPROVE" | "REJECT", "reason": "Optional notes" }`
- **`POST /api/admin/ai-candidates/:id/publish`**
  - Publishes approved question into live learner pool.
- **`GET /api/admin/ai-gaps`**
  - Returns live content gap report across all CBC sub-strands.

---

## 8. Learner Privacy Protection

The AI generation engine operates exclusively on **curriculum specifications** (grade level, learning area, strand title, sub-strand description, and CBC competencies). 

- **Zero Learner Data:** Under no circumstances are student names, phone numbers, learner IDs, parent contacts, counties, schools, or quiz results transmitted to external AI providers.
