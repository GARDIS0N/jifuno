# Google Play Store Launch & Families Policy Checklist

This operational checklist outlines the requirements for launching **Jifuno** (`ke.jifuno.app`) on the Google Play Store, adhering to Google Play's Families Policy, COPPA, and Kenya's Data Protection Act, 2019.

---

## 1. Store Listing Text Limits & Copy

| Field | Max Length | Recommended Jifuno Text |
| :--- | :--- | :--- |
| **Title** | 30 chars | `Jifuno: CBC Kids Learning` (26 chars) |
| **Short Description** | 80 chars | `Fun CBC curriculum quests, games, and Socratic math & science learning for kids.` (80 chars) |
| **Full Description** | 4,000 chars | *See full description template below* |

### Full Description Template (Sample)
> Jifuno is an authentic, gamified learning adventure built specifically for Kenyan CBC/CBE learners from Grade 1 to Grade 9 (Lower Primary, Upper Primary, and Junior School).
>
> 🌟 WHY CHILDREN LOVE JIFUNO:
> • Epic CBC Quests: Explore Math Kingdom, Science Safari, and Kiswahili Mazungumzo.
> • Friendly Socratic Guide: Rafiki the wise owl guides learners through mistakes using Socratic questioning, never giving away answers.
> • Earn Rewards & Badges: Collect Savanna Coins, maintain learning streaks, and celebrate real progress.
> • Works Offline: Seamlessly practice CBC lessons even with patchy internet or on shared family devices.
>
> 🛡️ PRIVACY & CHILD SAFETY FIRST:
> Jifuno was designed with strict child safety:
> • No advertisements whatsoever.
> • No third-party behavioral trackers.
> • Minimum data collection (no child phone numbers or emails collected).
> • Adult parent gate protects all account changes, parent portal, and settings.
> • Aligned with Kenya's Data Protection Act (2019) and global children's safety standards.
>
> Contact: legal@jifuno.ke | Nairobi, Kenya

---

## 2. Target Audience & Content Rating

- **Target Age Groups**:
  - `Ages 6–8` (Lower Primary: Grades 1–3 foundational numeracy & literacy)
  - `Ages 9–12` (Upper Primary: Grades 4–6 CBC competencies)
  - `Ages 12–15` (Junior School: Grades 7–9 CBC/CBE learning areas & projects)
- **Primary Category**: Education / Educational Games
- **IARC Content Rating**: Everyone / PEGI 3 (No violence, no profanity, no crude humor, no user-to-user chat).
- **Interactive Elements**: Digital purchases (managed via Google Play Billing).

---

## 3. Ads Declaration

- **Does your app contain ads?**: **No**.
- Jifuno is 100% ad-free. No Ad SDKs (Google AdMob, Unity, AppLovin) are integrated.
- The `com.google.android.gms.permission.AD_ID` permission is completely omitted from the Android manifest.

---

## 4. App Access & Reviewer Instructions

Google Play reviewers require credentials to review gated features without payment:

- **App Access Option**: *All or some functionality in my app is restricted*
- **Test Account Credentials**:
  - **Login Method**: Demo Account Selection or Direct Test Login
  - **Account Name / Role**: `Reviewer Demo Parent`
  - **Email**: `reviewer.demo@jifuno.ke`
  - **PIN**: `1234`
  - **Notes for Reviewer**:
    > "Jifuno includes an adult parent gate (requiring arithmetic challenge or PIN 1234) before accessing adult-only settings. To test student quests, choose any Grade (1–9, grouped by Lower Primary, Upper Primary, and Junior School) from the home screen or onboarding. Offline sync operates automatically via service worker and IndexedDB."

---

## 5. Data Safety Form Answers (Matched to Codebase)

Google Play Data Safety declarations must strictly match the repository implementation:

| Data Type | Collected? | Shared? | Handled Purpose | Ephemeral / Stored |
| :--- | :--- | :--- | :--- | :--- |
| **Personal Info (Name)** | Optional (Nickname only) | No | App functionality (display learner name) | Stored (until deletion) |
| **Email Address** | Parent email only | No | Account management & authentication | Stored securely with Supabase Auth |
| **Phone Number** | Parent phone only (outside TWA) | No | Account login & verification | Stored encrypted; hidden in TWA |
| **Precise Location** | **No** | No | N/A (Permission omitted) | None |
| **Approximate Location** | Optional (County level) | No | Curriculum context (e.g. Nakuru, Nairobi) | Stored |
| **Financial / Payment Info** | In TWA: Google Play Billing only | No | Subscription fulfillment | Handled by Google Play |
| **App Activity / Progress** | Yes (Lesson attempts, quiz scores) | No | Analytics & Spaced repetition learning | Stored; auto-purged after 24m inactivity |
| **Crash logs & Diagnostics** | Yes (Anonymized error stack) | No | App reliability & debugging | Ephemeral |
| **Device or other IDs** | **No** | No | N/A (Zero AD_ID or IMEI tracking) | None |

- **Security Practices**:
  - Data encrypted in transit (HTTPS / TLS 1.3).
  - Data deletion path available:
    1. In-app: `Me Profile > Parent Gate > Delete My Learning Data`
    2. Public web URL: `https://jifuno.ke/delete-account`

---

## 6. Personal Account Closed Testing Requirements

Google requires all personal developer accounts to run a closed test before production track access:

- **Tester Threshold**: Minimum **12 testers**.
- **Continuous Duration**: Must be opted in for at least **14 continuous days**.
- **Recruitment Recommendation**: Recruit **20 to 25 testers** (parents, teachers, and colleagues with Android devices) to prevent dropouts from resetting the 14-day clock.
- **Closed Test Steps**:
  1. Create a closed testing track in Play Console: *Testing > Closed testing*.
  2. Upload `app-release-bundle.aab`.
  3. Create an email list of testers and send opt-in invitations.
  4. Ensure testers install the app and actively open lessons over the 14 days.
  5. Apply for production access in Play Console once the 14-day countdown finishes.

---

## 7. Play Billing vs TWA Shell Compliance

- In Kenya, Google requires Google Play Billing for in-app digital subscriptions; Kenya is not eligible for Alternative Billing.
- Jifuno dynamically detects the TWA shell (`?source=twa` or `document.referrer.startsWith('android-app://')`).
- Inside the TWA shell:
  - All M-Pesa STK push forms and external purchase links are hidden.
  - Zero links steer users to the website for payment.
  - Digital Goods API integration hook is exposed for native Play Billing.
