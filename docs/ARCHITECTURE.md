# Jifuno Architecture Overview

## 1. System Philosophy & Target Audience
Jifuno is a gamified learning platform aligned with Kenya's Competency-Based Curriculum (CBC/CBE) for **Grades 1–9** (Lower Primary Grades 1–3, Upper Primary Grades 4–6, and Junior School Grades 7–9; ages 6–15), driven by configurable curriculum records with no hardcoded maximum grade.
Key design constraints:
- **Low-End Android Devices**: Phones with 1GB–2GB RAM, Android 8.0+, small screen resolutions, and slow CPU execution.
- **Intermittent & Patchy Data**: Unstable 3G/EDGE connectivity across Kenyan urban and rural areas.
- **Zero Cost Spikes**: Serverless, self-sustaining operations designed to cost < $100/mo at 1,000 users.
- **Parent-Financed & Child-Safe**: Zero ads, zero third-party tracking, minimal PII (Data Protection Act 2019 compliance), and Safaricom M-Pesa STK push.

---

## 2. Architecture Diagram

```
+-----------------------------------------------------------------------------------+
|                                 CLIENT TIER                                       |
|  React 19 + TypeScript + Vite + Tailwind CSS                                      |
|  - Progressive Feature Disclosure & Offline Caching (IndexedDB / LocalStorage)     |
|  - Spaced Repetition Learning Engine (SuperMemo-2 inspired +1/+3/+7 day intervals)|
|  - Swahili & English Bilingual UI Strings                                         |
+-----------------------------------------------------------------------------------+
                                         │
                        HTTPS / REST (JWT Bearer Token)
                                         ▼
+-----------------------------------------------------------------------------------+
|                                 SERVER / API TIER                                 |
|  Express + TypeScript (Node.js runtime / Vercel Serverless Function)              |
|  - Security: Helmet headers, CORS, Sliding-window IP Rate Limiter                |
|  - Auth: Supabase Auth Middleware & RBAC (STUDENT, PARENT, TEACHER, ADMIN)        |
|  - Error Observability: Structured JSON logging + Sentry breadcrumbs              |
|  - Monetization: Safaricom Daraja STK Push & Idempotent Callback Webhooks         |
|  - Content Engine: Schema 1.2.0 Validator, CSV/JSON Bulk Importer                 |
|  - Automation: Cron Runner (Daily reminders, streak resets, subscription expiry)  |
+-----------------------------------------------------------------------------------+
                                         │
                       PostgreSQL connection / Fallback JSON
                                         ▼
+-----------------------------------------------------------------------------------+
|                                 DATA STORAGE TIER                                 |
|  Supabase (PostgreSQL with Row Level Security - RLS)                              |
|  - profiles, student_profiles, parent_profiles, learning_attempts                 |
|  - review_queue (spaced repetition), skill_mastery, subscriptions                 |
|  - payment_transactions, referral_records, daily_usage (freemium caps)            |
|  - cbe_database.json (Local file-backed cache & zero-config testing engine)       |
+-----------------------------------------------------------------------------------+
                                         │
                        Safaricom Daraja API / Webhooks
                                         ▼
+-----------------------------------------------------------------------------------+
|                             EXTERNAL INTEGRATIONS                                 |
|  - Safaricom Daraja API: Lipa Na M-Pesa Online STK Push                           |
|  - Google Gemini 2.5 Flash: Socratic hints and bilingual contextual pedagogical AI|
+-----------------------------------------------------------------------------------+
```

---

## 3. Core Subsystems

### A. Curriculum & Content Hierarchy
Organized strictly according to KICD (Kenya Institute of Curriculum Development) CBC standards:
```
Curriculum Framework (KICD CBC/CBE)
  └── Education Stage (Lower Primary 1–3, Upper Primary 4–6, Junior School 7–9)
        └── Grade (Configurable Grades 1–9+; no hardcoded max grade)
              └── Learning Area (e.g. Mathematics, Integrated Science, Kiswahili, Agriculture)
                    └── Strand (e.g. Numbers & Operations)
                          └── Sub-Strand (e.g. Multiplication & Division)
                                └── Learning Outcomes (with KICD citation & verification_status) & Missions
                                      └── Questions (12 interactive types) & SBA Projects
```

### B. Monetization & Freemium Access
- **Freemium Rules**: Learners on the free tier can complete up to **3 lessons per day** in foundational areas (Math & English).
- **Premium Tier**: Unlocks all 5+ subject areas, unlimited daily lessons, infinite heart refills, and weekly parent WhatsApp progress reports.
- **KES Pricing**:
  - Weekly Sprint: KES 150 (7 days)
  - Monthly Champion: KES 450 (30 days)
  - Termly Scholar: KES 1,200 (90 days - saves KES 150)
  - Family Bundle: KES 750 (30 days, up to 3 siblings)
- **48-Hour Grace Period**: When a subscription passes its expiration date, learners retain access for 48 hours while the parent receives gentle renewal notices.

### C. Child Safety & Data Protection Act, 2019
- **No Children PII**: Child accounts do not collect real full names, phone numbers, email addresses, national IDs, or GPS locations.
- **Parental Consent Gate**: A parent or guardian email/account is required before saving permanent learner profiles.
- **Data Deletion API**: Parents have a one-click `delete_learner_data()` path that completely purges attempts, review queues, mastery records, and profiles.
