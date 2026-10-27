# Jifuno — Child Privacy, Kenya DPA (2019) & Google Play Families Data Map

**Application:** Jifuno (`ke.jifuno.app` / `jifuno.ke`)  
**Target Learners:** Kenyan CBC Grades 3–6 (typical ages 8–12)  
**Regulatory Frameworks:**
- Kenya Data Protection Act, 2019 (Sections 31, 32, 33 & 40 — Processing of Personal Data Relating to a Child)
- Google Play Families Policy & Designing for Children and Families
- COPPA / GDPR-K Principles (Data Minimization, Verifiable Parental Oversight, Right to Erasure, Zero Behavioral Advertising)

---

## 1. Complete Personal & Learning Data Inventory

| Data Element | Table / Storage Location | Data Subject | Purpose of Collection | Optional / Required | Retention Period | Deletion / Anonymization Mechanism |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Learner Display Name / Nickname** | `public.profiles.display_name` | Learner (Child) | Friendly in-app greeting & parent dashboard identification | Required (Nickname encouraged; legal surname not required) | Active account + up to 24 months inactivity | Deleted immediately via `delete_learner_data` RPC or anonymized to `'Anonymized Learner'` after 24m inactivity |
| **Grade Level (`grade-3`..`grade-6`)** | `public.profiles.grade_id` | Learner (Child) | Serving age-appropriate CBC curriculum strands & questions | Required | Active account + up to 24 months inactivity | Deleted via `delete_learner_data` RPC |
| **Avatar & Religious Stream (`CRE`/`IRE`/`HRE`)** | `public.profiles.avatar`, `religious_stream` | Learner / Family | Curriculum personalization for Religious Education | Optional (defaults to `cheetah` / `CRE`) | Active account | Deleted via `delete_learner_data` RPC |
| **Optional School Name** | `public.profiles.school_name` | Learner (Child) | Optional curriculum context | Optional (`NULL` allowed) | Active account + up to 24 months inactivity | Cleared to `NULL` after 24m inactivity or deleted via `delete_learner_data` |
| **Parent Email Address** | `auth.users.email`, `public.profiles.email` | Parent / Guardian | Authentication, account recovery, weekly learning summaries, consent audit | Required for registered parent accounts | Until account deletion | Deleted via `/api/user/delete-account` or `/delete-account` web portal |
| **Parent Phone Number (Web Only)** | `public.profiles.phone`, `payment_transactions.phone_number` | Parent / Guardian | Optional M-Pesa STK push billing on Web (strictly hidden inside Android TWA) | Optional (Never collected from children) | Active account; payment receipts retained per Kenyan tax law | Redacted/cleared on profile deletion; financial ledger retained without child PII |
| **Parental Consent Timestamp & Policy Version** | `public.profiles.consent_agreed_at`, `consent_version` | Parent / Guardian | Statutory proof of consent under Kenya DPA Section 32 | Required at registration | Life of account | Purged or recorded as withdrawn via `withdraw_learner_consent` RPC |
| **Question Attempts & Mastery Progress** | `public.attempts`, `lesson_progress`, `skill_mastery`, `review_queue` | Learner (Child) | Adaptive spaced repetition, mastery tracking, and weekly parent summaries | Core app functionality | Active account + 24 months inactivity (`review_queue` expired after 30 days) | Permanently deleted on `delete_learner_data` / `withdraw_learner_consent` |
| **Question Problem Reports** | `public.reports`, `public.problem_reports` | Learner (Child) | Curriculum quality assurance | Optional (Insert-only for learners) | Resolved + 90 days or upon account deletion | Deleted via `delete_learner_data` |

---

## 2. Strictly Prohibited Data (Never Collected)

Jifuno **never** collects or requests from children:
1. **Precise or Fine Geolocation (`ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION`)**: Omitted from `twa-manifest.json` (`locationDelegation.enabled: false`) and browser APIs.
2. **Advertising Identifiers (`com.google.android.gms.permission.AD_ID`)**: Zero ad SDKs, zero third-party behavioral analytics, zero retargeting pixels.
3. **Child Email Addresses, Child Phone Numbers, National IDs, or Birth Certificates**: Children authenticate either via parent-managed profiles, 6-character parent link codes (`create_parent_link_code`), or guest device sessions.
4. **Camera, Microphone, Contacts, or Photo Library Access**: No raw audio or photo uploads from learners are transmitted or stored.
5. **Unmoderated Public Chat or Social Feeds**: Learners cannot message other users or post public profile pages.

---

## 3. Parental Oversight, Gate & Right to Erasure Flows

1. **Adult Parent Gate (`src/components/shared/ParentGateModal.tsx`)**:
   - Protects access to the Parent Portal, account settings, external links, and data deletion controls using either a verified Parent PIN (`/api/auth/verify-pin`) or a randomized multi-step arithmetic challenge.
2. **In-App Instant Child Data Deletion**:
   - Path: `Me Profile -> Parent Gate -> Delete My Learning Data` (or Parent Dashboard -> Child Settings).
   - Executes `public.delete_learner_data(p_learner_id)` (`supabase/migrations/20261027000002_complete_schema_and_rpc_alignment.sql`) and `DELETE /api/user/learner-data`, purging rows across `attempts`, `review_queue`, `lesson_progress`, `skill_mastery`, `reports`, `problem_reports`, `daily_lesson_usage`, `weekly_learner_summaries`, `parent_controls`, `parent_rewards`, `parent_child_links`, and `profiles`.
3. **Public Web Account & Data Deletion URL (Google Play Data Safety Requirement)**:
   - Public URL: `https://jifuno.ke/delete-account` (and `?view=delete-account`).
   - Allows parents to request immediate self-service deletion or submit a verified deletion request without reinstalling the Android app.

---

## 4. Legal Identity Verification Status (`BLOCKED — OWNER INPUT REQUIRED`)

- [`src/content/legal/constants.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/src/content/legal/constants.ts) and [`scripts/check_legal_config.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/check_legal_config.ts) enforce truthful disclosure.
- Until the project owner supplies the 4 verified environment variables in production (`VITE_LEGAL_ENTITY_NAME`, `VITE_LEGAL_CONTACT_EMAIL`, `VITE_LEGAL_ADDRESS`, `VITE_ODPC_REGISTRATION_NUMBER`), `npx tsx scripts/check_legal_config.ts --strict-release` exits with code `1` to prevent publishing unverified legal registration numbers as final.
