# Jifuno — Product Requirements Document (PRD)

Version 1.0 · 11 Oct 2026 · Owner: Gardison Kirui
Repo: github.com/GARDIS0N/jifuno

> How to use this with an AI builder: give it all six docs (`01`–`06`) at the start of every session. If a request conflicts with a doc, the doc wins, or the doc gets updated first.

---

## 1. One-line summary

Jifuno is a gamified, Duolingo-style learning app for Kenya's Competency-Based Curriculum (CBC), Grades 3–6 (ages ~8–12), in English and Kiswahili, with a friendly Socratic AI tutor ("Mwalimu Rafiki") and dashboards for parents and teachers.

Tagline: **Learn. Play. Level Up.** / *Jifunze. Cheza. Shinda.*

## 2. Problem

- Kenyan primary learners have little engaging, curriculum-aligned practice outside class. Most apps follow foreign curricula and foreign contexts (dollars, snow, subways).
- Parents cannot see which CBC strands their child is weak in. Teachers cannot assign and track practice cheaply.
- Data is expensive and devices are mostly phones, so the app must be light and fast.

## 3. Users

| User | Who | Main goal | Key need |
|---|---|---|---|
| Learner (STUDENT) | Grade 3–6, ages ~8–12 | Finish today's quest, keep streak, level up | Instant feedback, never feel shamed, easy navigation |
| Parent (PARENT) | Guardian of 1+ learners | See progress and weak strands | Simple weekly picture, control, consent |
| Teacher (TEACHER) | Primary school teacher | Assign quests, see class mastery | Class codes, assignments, rubric-style view |
| Admin (ADMIN) | Jifuno content team | Keep content correct and approved | Review queue, content status workflow |

## 4. Product principles

1. **Kenyan first.** Shillings, matatus, chapati, shamba, Kongowea market, Rift Valley. No foreign context unless the curriculum needs it.
2. **Bilingual by default.** Every learner-facing string and lesson exists in English (`en`) and Kiswahili (`sw`), switchable in one tap.
3. **Teach, then test.** Every quest starts with short teach cards and a worked example before any question. No question without a lesson behind it.
4. **Never shame a child.** Wrong answers get a hint and a friendly explanation. Running out of hearts offers free practice, not a wall.
5. **Server decides rewards.** The client never decides correctness, XP, coins, hearts or streaks.
6. **Light and fast.** Target ≤ 150 KB gzipped JS, usable on a low-end Android on 3G.
7. **Child safety first.** Minimal data, parental consent, no ads, no open chat with strangers.

## 5. Scope

### In version 1 (MVP)

**F1. Accounts and roles**
- Email sign-up and log-in for parent, teacher; learner accounts created under a parent or joined via teacher class code.
- Roles: STUDENT, PARENT, TEACHER, ADMIN. Role is set by the server, never chosen by the client at sign-up.
- Guest mode: one free quest without sign-up (existing: `mission-01-seedlings`).

**F2. Learner home (4 tabs)**
- LEARN (Jifunze): world map and learning path, hero quest card for today's mission.
- PRACTICE (Mazoezi): free practice by subject/strand, used to earn a heart back.
- SHOP (Dukani): spend coins on Hearts Refill (40), Streak Freeze (60), Hint Owl (25). Costs live on the server.
- ME (Mimi): profile, avatar, level and title, badges, mastery by strand, language and sound settings.

**F3. Curriculum and content**
- Hierarchy: Grade → Learning Area (subject) → Strand → Sub-strand → Quest/Mission → Lesson (teach cards) → Questions.
- Grades 3, 4, 5, 6. Subjects present in the data: Mathematics, English, Kiswahili, Science & Technology, Agriculture & Nutrition, Social Studies, Creative Arts and Sports, Religious Education (CRE / IRE / HRE), plus Grade 3 activity-based areas.
- Every curriculum node carries `sourceStatus` (`OFFICIAL_KICD` or `TODO: verify with KICD design`). Nothing marked TODO ships as "official".
- Content workflow: DRAFT → REVIEW → APPROVED → PUBLISHED → ARCHIVED. Only PUBLISHED reaches learners.

**F4. Lesson and question engine**
- Lesson flow: teach cards → questions → result screen.
- 12 question types: MULTIPLE_CHOICE, TRUE_FALSE, MATCHING, ORDERING, FILL_BLANK, SCENARIO, NUMBER_ENTRY, IMAGE_LABEL, LISTEN_CHOOSE, READING_COMPREHENSION, WORD_BUILDER, KENYAN_MONEY. **Every type the UI can render must be gradable on the server** (see §8, R1).
- Each question has: prompt (en/sw), explanation, Socratic hint, Kenyan cultural context, difficulty.
- Server-side grading. The client never receives correct answers.

**F5. Game layer**
- XP and levels (10 levels, titles from Safari Scout to Grand CBE Legend).
- Coins ("Shilingi"), hearts (max 5, refill over time or via practice/shop), streaks with Streak Freeze, stars (1–3) per quest, 8 badges, 7 worlds.
- Celebration with confetti in green/gold/red, animated counters, sound effects (generated, 0 KB), reduced-motion support.

**F6. Mwalimu Rafiki (AI tutor)**
- Socratic: guides, does not hand over the answer while a question is active.
- Gemini-backed with a local rule-based fallback when the API is unavailable.
- Kenyan analogies, light Kiswahili encouragement, short answers a 9-year-old understands.
- Safety: tutor stays on curriculum topics, refuses off-topic or unsafe requests, never asks for personal info, conversations are not shown to other users.

**F7. Parent dashboard**
- Link children, see strand mastery, recent sessions, streak, study time.
- Consent record and the ability to delete the child's data.

**F8. Teacher dashboard**
- Create classes (join code), see students, assign quests, view class mastery by strand.

**F9. Admin dashboard**
- Question list and status changes, create/edit draft questions, review queue.

### Not in version 1 (do not build yet)

- Payments / premium plans (M-Pesa Daraja STK push planned for Phase 7)
- WhatsApp weekly reports and screen-time controls. **Note:** the welcome screen currently advertises both; they do not exist. Either build them or remove the claim before launch.
- Real-time multiplayer, leaderboards between strangers, any learner-to-learner chat
- Offline mode / PWA install (planned later)
- Grades 1–2 and JSS (Grade 7+), other curricula
- Native mobile apps (web app first; wrap later)

## 6. Rules the game must follow (confirm or change)

These rules are what the server must enforce. Defaults are proposed; Gardison decides.

| Rule | Default |
|---|---|
| Passing score | ≥ 60% |
| Stars | ≥ 90% = 3, ≥ 75% = 2, ≥ 60% = 1 |
| Base reward | Quest's `xpReward` and `coinReward` when passing |
| Bonus | 100% = +25 XP / +15 coins; ≥ 80% = +15 XP / +10 coins |
| Failing | Effort reward of max(10, 30% of XP) and 5 coins; lose 1 heart |
| Replays | **Decision needed.** Currently full XP can be farmed by replaying. Proposed: full reward first pass; replay gives 20% XP and no coins, but improved stars still count |
| Hearts | Max 5. At 0 hearts the learner sees the friendly Out-of-Hearts screen. Currently hearts never fall below 1; fix so the screen is reachable |
| Heart refill | +1 every 15 minutes (the UI already shows a countdown) |
| Streak | Counts one qualifying quest per day. Missing a day resets to 1 unless a Streak Freeze is equipped |
| Level thresholds (XP) | 150, 350, 650, 1050, 1600, 2300, 3200, 4300, 5600 |
| World unlock | By level (`requiredLevel`) |

## 7. Content quality standard ("no shallow lessons")

You asked for deeper lessons. This is the bar every quest must pass before PUBLISHED:

1. **Teach cards:** 3–5 cards per quest. Each has a heading, a short body, and one **worked example**, in both English and Kiswahili.
2. **Kenyan context:** at least one concrete Kenyan scenario per quest, with the context stated in `kenyanCulturalContext`.
3. **Question set:** 8–12 questions per quest, mixing at least 3 question types, spread across 3 difficulty levels (easy → hard), the last being a stretch question.
4. **Per question:** a correct answer, a plausible-wrong-answer design (distractors that match real misconceptions), an explanation, and a Socratic hint that does not reveal the answer.
5. **Vocabulary:** key terms with meaning and Kiswahili term.
6. **Curriculum link:** quest maps to a sub-strand and learning outcome; competencies and values tagged (e.g. Critical thinking, Financial literacy; Responsibility, Respect).
7. **Review:** a human (teacher or Gardison) checks maths, language and cultural accuracy; `reviewedBy` is set; `sourceStatus` stays `TODO: verify with KICD design` until checked against the official design.
8. **Boss quest** at the end of each strand that mixes earlier sub-strands.

Automated checks (extend `src/data/curriculum/validator.ts`): every quest has teach cards, ≥ 8 questions, both languages present, and no empty hint/explanation.

## 8. Known problems the build must fix first

Found by reading the code on 11 Oct 2026. These come before new features.

| # | Problem | Why it matters |
|---|---|---|
| R1 | `gameEngine.evaluateQuestionAnswer` only grades 6 of 12 question types; NUMBER_ENTRY, IMAGE_LABEL, LISTEN_CHOOSE, READING_COMPREHENSION, WORD_BUILDER and KENYAN_MONEY fall through to "wrong" | Learners would be marked wrong on correct answers. Today's seed data happens to use only the 6 gradable types |
| R2 | `src/App.tsx` is the **JARVIS** assistant, not Jifuno. `WelcomeView`, `StudentDashboard` and `AppNavigation` are not mounted anywhere | The Jifuno UI cannot be reached |
| R3 | Server keeps "current user" in one global variable; `/auth/register` accepts `role` from the request body; `/admin/*`, `/teacher/*` have no auth | Anyone can act as anyone, including admin |
| R4 | Data lives in `data/cbe_database.json` on disk | Vercel serverless storage is not persistent; progress would be lost |
| R5 | Rewards farmable (see replays); mastery updates on every submission | Fake progress for parents and teachers |
| R6 | Seed file holds 171 students / 174 users, nearly all test data | Must be purged before real users |
| R7 | Jarvis code, `firebase-applet-config.json`, three `.backup_*` folders and a Jarvis `metadata.json` live in this repo | Confusing for builders and AI tools; leaks unrelated config |
| R8 | Supabase URL and key are hardcoded as fallbacks in `src/services/supabaseClient.ts` | Move to environment variables only |
| R9 | Two content models: `src/types/cbe.ts` (flat) and `src/data/curriculum/types.ts` (nested, localized, KICD-sourced) | One source of truth needed (see doc 05) |

## 9. Success metrics

| Metric | Target at 90 days after launch |
|---|---|
| Learners with ≥ 3 quests in first week | 40% |
| Day-7 retention | 25% |
| Average quests per active learner per week | 5 |
| Quest completion rate (started → finished) | 80% |
| Parents linked per 10 learners | 6 |
| First lesson load on 3G | < 4 s |
| Content marked reviewed | 100% of published quests |

## 10. Legal and safety requirements

- Learners are children. Collect the minimum: first name or nickname, grade, county (optional), avatar. No phone number, no precise location.
- Parent or teacher gives consent before a child account is active; record when and by whom.
- Comply with the Kenya Data Protection Act, 2019 (children's data, registration as a data controller with the ODPC, privacy notice in plain English and Kiswahili). Have a Kenyan lawyer review before launch.
- No third-party ad or tracking SDKs on learner screens.
- Parent can export and delete a child's data.
- Tutor conversations are stored only if needed for safety review, with a short retention period.

## 11. Open questions for Gardison

1. Replay reward rule (see §6)?
2. Free vs paid: what is free forever, and what will be premium later?
3. Do learners sign in themselves (nickname + PIN) or always through the parent's account?
4. Which subjects are the first to reach "deep content" standard? Suggestion: Grade 4 Mathematics, English, Kiswahili, Science.
5. Keep the religious education streams (CRE/IRE/HRE) in v1 or hold for later?
