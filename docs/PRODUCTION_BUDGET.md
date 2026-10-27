# Jifuno — Production Budget & Cost Control Architecture (KSh 5,000 / Month Ceiling)

**Planning Scale:** ~1,000 Monthly Active Learners (Grades 3–6 CBC)  
**Hard Recurring Budget Ceiling:** **KSh 5,000 / month** (~USD $38.50 / month at KSh 130 / USD)  
**Current Monthly Operating Run-Rate:** **KSh 150 – KSh 450 / month** (91% below ceiling)

---

## 1. Monthly Recurring Cost Breakdown (~1,000 MAU)

| Service / Component | Provider & Tier | Monthly Quota Included | Estimated Usage at 1,000 MAU | Monthly Cost (USD) | Monthly Cost (KES) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Frontend, CDN & Serverless API** | Vercel Hobby / Free Tier | 100 GB Fast Data Transfer, 1M Edge/Function invocations, static asset CDN caching | ~12 GB bandwidth (static question packs cached via Service Worker + `Cache-Control: immutable`), ~180k API calls | $0.00 | **KSh 0** |
| **PostgreSQL Database, Auth & RLS** | Supabase Free Tier (`gvddvgscydjzpqffwxrn`) | 500 MB database storage, 50,000 Monthly Active Users (Auth), 5 GB egress | ~85 MB database storage (`8,731` questions + ~150k attempt rows), 1,000 MAU | $0.00 | **KSh 0** |
| **Scheduled AI Question Generation** | Google Gemini 2.5 Flash (Free Tier / Pay-as-you-go capped) | Weekly cron batch capped at `maxQuestions = 20` (~80 questions/month; ~120k tokens/month) | ~120,000 tokens / month (strictly background batch; never called per learner click) | $0.00 – $0.05 | **KSh 0 – KSh 10** |
| **Transactional Email (Summaries & Alerts)** | Resend Free Tier | 3,000 emails / month (100 / day) | ~400 weekly parent/admin summary emails / month | $0.00 | **KSh 0** |
| **Telegram Daily CBC Quiz Bot** | Telegram Bot API | Unlimited free webhook & poll dispatches | ~1,000 daily poll dispatches | $0.00 | **KSh 0** |
| **CI/CD & 5-Min Health Monitor** | GitHub Actions (Public Repo / Standard) | Unlimited minutes on public repositories (or 2,000 mins/mo private) | Health check + PR CI | $0.00 | **KSh 0** |
| **Primary Domain (`jifuno.ke`)** | KeNIC Accredited Registrar (e.g., Truehost / Safaricom) | Annual `.ke` renewal (~KSh 1,500 – KSh 2,500 / year amortized) | 1 domain + DNS | ~$1.50 | **KSh 150 – KSh 210** |
| **Total Recurring Monthly Cost** | | | | **~$1.50 / mo** | **KSh 150 – KSh 220 / mo** |
| **Remaining Headroom under KSh 5,000 Ceiling** | | | | **~$37.00 / mo** | **KSh 4,780+ / mo** |

---

## 2. One-Time & Non-Recurring Costs (Excluded from Monthly SaaS Run-Rate)

| Item | Provider | Cost | Notes |
| :--- | :--- | :--- | :--- |
| **Google Play Console Developer Account** | Google Play | USD $25 (~KSh 3,250) one-time | Required once to publish `ke.jifuno.app` to the Play Store. |
| **ODPC Data Controller Registration** | Office of the Data Protection Commissioner (Kenya) | statutory fee per ODPC micro-entity tier | 24-month registration certificate renewal cycle. |

---

## 3. Built-In Technical Cost Controls

1. **Zero Per-Learner Live LLM Calls during Quiz Gameplay**:
   - Learners answer from the pre-validated `8,731`-question bank stored in PostgreSQL and static versioned JSON packs (`/content/packs/v1/grade-{3..6}-questions.json`).
   - Socratic hints (`Rafiki`) use deterministic curriculum-aligned scaffolding first, ensuring a classroom of 100 learners never triggers 100 concurrent LLM API bills.
2. **Bounded Weekly AI Question Generation**:
   - [`src/services/questionGeneratorService.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/src/services/questionGeneratorService.ts) enforces `MAX_QUESTIONS_PER_RUN = 20`, acquires a database mutex (`acquire_ai_generation_lock`), and exits cleanly when `AI_GENERATION_ENABLED=false` or when `GEMINI_API_KEY` is absent.
3. **Aggressive Static Pack Caching & Offline IndexedDB**:
   - Question packs are served with `Cache-Control: public, max-age=31536000, immutable` and cached in IndexedDB (`src/services/offlineSyncService.ts`), reducing Supabase egress by >85% on repeat sessions.
4. **Nightly Database Compaction & Retention Pruning**:
   - `run_nightly_maintenance()` expires stale `review_queue` items older than 30 days and `scripts/backup_db.ts` prunes local JSON snapshots beyond the 14 most recent files.

---

## 4. Upgrade Triggers (When to Scale Within the KSh 5,000 Budget)

- **Trigger 1 — Supabase Database Reaches 400 MB (80% of 500 MB Free Tier)**:
  - *Action*: Archive raw `attempts` older than 6 months into summarized `skill_mastery` and `weekly_learner_summaries` aggregates before considering Supabase Pro ($25/mo ≈ KSh 3,250/mo, which still fits inside the KSh 5,000/month ceiling if needed).
- **Trigger 2 — Resend Email Volume Exceeds 2,500 Emails / Month**:
  - *Action*: Consolidate multi-child family summaries into a single weekly digest email per `parent_user_id` and prefer Telegram Bot notifications (`KSh 0`) for daily updates.
