# Jifuno — App Flow

Version 1.0 · 11 Oct 2026
(Doc 3 of 6. Read with `01-PRD.md` and `04-DESIGN-BRIEF.md`.)

For every screen: what the user sees, what each action does, and which screen comes next. Include the unhappy paths.

Notation: `[Button]` = tap target · `→` = goes to · `(server)` = API call · `Lang` = EN/SW toggle available on every screen.

---

## 0. Route map

| Route | Screen | Who |
|---|---|---|
| `/` | Welcome | Everyone logged out |
| `/guest/quest` | Guest quest (one free quest) | Logged out |
| `/login`, `/signup` | Auth | Logged out |
| `/consent` | Parent consent for a child | Parent |
| `/learn` | Learn tab (world map and path) | Student |
| `/learn/:subjectId` | Subject detail (strands) | Student |
| `/quest/:questId` | Lesson player (teach cards then questions then result) | Student |
| `/practice` | Practice hub | Student |
| `/dukani` | Shop | Student |
| `/me` | Profile | Student |
| `/parent` | Parent dashboard | Parent |
| `/parent/child/:studentId` | Child detail | Parent |
| `/teacher` | Teacher dashboard | Teacher |
| `/teacher/class/:classId` | Class detail and assign | Teacher |
| `/admin` | Content review | Admin |
| `*` | Friendly 404 with [Go home] | Everyone |

Route guards: logged-out users go to `/`; a role never opens another role's routes (redirect to its own home); students never see parent/teacher/admin links.

## 1. First-run flow

```
Welcome → (A) Try one quest → Guest quest → Result → "Save your progress" → Sign up
        → (B) I'm a Learner → Login/Sign up → Consent check → Learn
        → (C) I'm a Parent  → Login/Sign up → Add child → Consent → Parent dashboard
        → (D) I'm a Teacher → Login/Sign up → Create class → Teacher dashboard
```

### 1.1 Welcome (`/`)
Sees: savanna background, Jifuno logo, tagline, language toggle, three role cards (Learner, Parent, Teacher), "Try one quest (no sign-up)", Meet Rafiki, preview strip, subject chips, KICD/CBC badge.
- [Try one quest] → `/guest/quest` (`mission-01-seedlings`).
- [Start My Journey] (Learner) → `/login?role=student`.
- [Parent Portal] → `/login?role=parent`.
- [Teacher Hub] → `/login?role=teacher`.
- [Meet Rafiki] → modal explaining the tutor; [Close] returns.
- [EN | SW] → whole page switches language instantly, saved in `jifuno_preferred_lang`.
- Remove the **demo account picker** in production (it calls `switch-role`). Keep it only in dev/preview behind a flag.
- Do not advertise WhatsApp reports or screen-time controls until built.

### 1.2 Guest quest (`/guest/quest`)
Same lesson player as §3, with no server-side saving. Hearts, XP and coins are shown but not stored.
- Finish → Result screen with [Create a free account to keep your XP] → `/signup` carrying the guest result so it can be credited once on sign-up (server validates and caps it).
- Leave early → confirm modal, then `/`.

### 1.3 Sign up (`/signup`)
Fields: name, email, password, role (parent/teacher only; hidden for learners). The server decides the role; learners cannot self-register as parent, teacher or admin.
- Success → email verification message (Supabase) → `/login`.
- Email already used → "You already have an account. [Log in]".
- Weak password / invalid email → inline message under the field.
- Network error → "No internet. Check your connection and try again." with [Retry].

### 1.4 Log in (`/login`)
- Success → role home: STUDENT `/learn`, PARENT `/parent`, TEACHER `/teacher`, ADMIN `/admin`.
- Wrong credentials → "Email or password is wrong." No hint which one.
- [Forgot password] → email reset flow → back to `/login`.
- Too many attempts → friendly lock for a few minutes.

### 1.5 Parent adds a child and gives consent (`/consent`)
Steps: child's first name or nickname → grade (3–6) → county (optional) → school (optional) → avatar animal → read the short privacy notice (en/sw) → tick consent → [Create learner].
- Consent record saved (who, when, notice version). Child account stays inactive until ticked.
- Learner login method (per PRD open question #3): parent switches into the child's profile on the same device, or sets a nickname + 4-digit PIN. First version: parent switches profile.
- Cancel → back to `/parent`.

### 1.6 Joining a class (learner)
[Join class] on `/me` → enter teacher's code (e.g. `GRA42`) → server checks it.
- Valid → learner is added; they see assigned quests on `/learn`.
- Invalid → "That code didn't work. Ask your teacher to check it."
- Learners under a parent need the parent's consent flag `allow_class_join` (default on, parent can turn off).

## 2. Student shell

Layout: top HUD (hearts, streak flame, coins, XP/level) + navigation. Desktop (≥ 768 px): left sidebar. Mobile: bottom tab bar. Tabs: **Learn 🗺️ (Jifunze)**, **Practice 🎯 (Mazoezi)**, **Dukani 🏬**, **Me 👤 (Mimi)**.

Floating button: **Rafiki** (🦁 helper) opens the tutor modal from any student screen.

### 2.1 Learn (`/learn`)
Sees: grade selector (the learner's own grade by default), **Hero quest card** (today's recommended quest with story art, "Step 3 of 5 · 60% complete", "About 5 min", pulsing [Start]), subject cards (Math Kingdom, Science Lab & Savanna, Word Quest & Kiswahili, Green Farm Shamba, Kenya Explorer 47, Creative Studio & Sports Arena, Wisdom & Moral Quest), assigned-by-teacher quests at the top when present.
- [Start] on hero card → `/quest/:questId`.
- Tap a subject → `/learn/:subjectId`.
- Locked world (level too low) → shake + tooltip "Reach Level 3 to open this world" (no modal).
- Loading → skeleton shimmer (no spinner). Error → "We couldn't load your quests. [Try again]". Empty (no content for grade) → "New quests are coming soon!" with [Practice instead].

### 2.2 Subject detail (`/learn/:subjectId`)
Sees: subject banner, strands list with mastery ring per strand, then the **path** (a vertical Duolingo-style trail of quest nodes: done ✔ with stars, current glowing, locked 🔒, boss 👑).
- Tap current/unlocked node → quest preview sheet (title, story, minutes, rewards) → [Start] → `/quest/:questId`.
- Tap locked node → "Finish *<previous quest>* first."
- Tab **Strands** → CBC strand/sub-strand list with learning outcomes in plain words.
- [Back] → `/learn`.

### 2.3 Lesson player (`/quest/:questId`)
Three phases in one full-screen view with a progress bar and [✕] exit.

**Phase A — Teach cards (3–5)**
Each card: heading, short body, worked example, picture prompt art. [Next] / [Back]. [Listen 🔊] reads it aloud (en-KE / sw-KE voice if available). Language toggle inside the player.

**Phase B — Questions (8–12)**
Per question: story scenario (if any), prompt, answer area by type, [Hint 💡] (Socratic hint; counts as `usedHint`), [Check].
- Correct → green panel, short cheer (Hongera! / Vizuri sana!), explanation, [Continue]; soft correct sound.
- Wrong → soft orange panel (not red-alarming), explanation + Socratic hint, **a heart is lost** (cracked heart animation), [Continue]. The correct answer is shown only after the server confirms, with its explanation.
- [Ask Rafiki] on any question opens the tutor with that question as context.
- Skipping is not allowed; [✕] exit asks "Leave quest? You will lose progress on this quest." [Stay] / [Leave].

**Hearts at zero mid-quest:** player pauses → **Out of Hearts** modal (no shame, warm tone): [Practice to earn a heart] → `/practice`, [Use coins to refill (40)] → shop purchase, [Take a short rest] → `/learn`. Quest progress is kept for resume.

**Phase C — Result**
Submit all answers to the server `(server) POST /api/game/submit-session`. While waiting: friendly loading. On response:
- Passing (≥ 60%) → confetti in green/gold/red, stars (1–3), XP and coins count up, level-up banner if applicable, badge unlock if any, next-level progress bar, [Continue] → `/learn/:subjectId` with next node highlighted.
- Not passing → "Almost there! Try again?" with reduced effort reward, [Try again] (restarts at Phase B with new question order) and [Back to Learn].
- Network error on submit → keep answers on device, "No connection. We saved your answers. [Try again]" and retry automatically when online.
- Already completed replay → shows the reduced replay reward per PRD §6.

### 2.4 Practice (`/practice`)
Sees: heart status, quick practice (5 mixed questions from the learner's weakest strand first), subject-by-subject practice, "Fix my weak spots" using mastery data.
- [Start practice] → lesson player in Phase B only (no teach cards) → Result. Finishing a practice with ≥ 60% gives **+1 heart** (once per refill window) and small XP.
- No content → "Complete a quest first, then practice will unlock."

### 2.5 Dukani (`/dukani`)
Sees: coin balance, items: Hearts Refill 40, Streak Freeze 60, Hint Owl 25 (costs from server).
- [Buy] → confirm sheet → `(server) POST /api/game/shop/buy`.
- Success → coin counter ticks down, item effect shown ("Streak Freeze equipped 🛡️").
- Not enough coins → "You need 15 more coins. Finish a quest to earn some!" with [Go to Learn].
- Already full hearts → [Buy] disabled with reason.
- Inventory and active effects are listed under the items.

### 2.6 Me (`/me`)
Sees: avatar animal, name, title ("Safari Scout" → "Grand CBE Legend"), level and XP bar, streak week calendar, badges grid (locked ones greyed), mastery by strand (NEEDS_PRACTICE, DEVELOPING, PROFICIENT, EXCEEDING), settings.
- [Change avatar] → picker → saved.
- Settings: language (EN/SW), sound on/off, reduced motion on/off, [Join a class], [Log out].
- Log out → confirm → `/`.

### 2.7 Rafiki tutor modal (any student screen)
Sees: chat bubbles, suggested prompts, text box, [Send], [Close]. Optional mic input (existing `speechRecognition.ts`).
- Send → `(server) POST /api/tutor/chat`. While waiting: typing dots.
- Rafiki never gives the final answer while a question is active; ends with a guiding question.
- Off-topic or unsafe message → gentle redirect: "I'm here to help you learn! Want to try a Maths or Science question?"
- Gemini down → local Socratic engine replies; no error shown to the child.
- Rate limit hit → "Rafiki is taking a short break. Try again in a minute."

## 3. Parent flow

### 3.1 Parent dashboard (`/parent`)
Sees: child cards (avatar, name, grade, level, streak, minutes this week), alert if no activity for 3+ days, [Add child].
- Tap child → `/parent/child/:studentId`.
- No children → empty state with [Add your first child] → `/consent`.

### 3.2 Child detail (`/parent/child/:studentId`)
Sees: mastery by strand with status colours and plain wording ("Needs practice: Fractions"), recent sessions (quest, score, date), weekly study minutes, badges, suggested next steps ("Practise 10 minutes of Fractions").
- [Download weekly summary] (later: WhatsApp).
- [Manage] → settings: class-join allowed, switch learner login method, [Export data], [Delete child's data] (typed confirmation).
- Child data not available → "No activity yet this week."

## 4. Teacher flow

### 4.1 Teacher dashboard (`/teacher`)
Sees: class cards (name, grade, student count, join code), [Create class].
- [Create class] → name + grade → code generated → class detail.

### 4.2 Class detail (`/teacher/class/:classId`)
Sees: join code (copy button), students with mastery summary, assigned quests, class strand heat-map (RUBRIC levels: Beginning, Developing, Proficient, Exceeding).
- [Assign quest] → pick subject → strand → quest → due date (optional) → assigned; learners see it on `/learn`.
- Tap student → student mastery sheet.
- [Remove student] → confirm.
- Empty class → "Share code *ABC42* with your learners."

## 5. Admin flow

### 5.1 Content review (`/admin`)
Sees: questions table with filters (grade, subject, status, sourceStatus, type), counts by status.
- Tap row → editor (prompt en/sw, options, correct answer, hint, explanation, cultural context, difficulty, status).
- Status buttons: DRAFT → REVIEW → APPROVED → PUBLISHED, or ARCHIVED. Setting REVIEWED records `reviewedBy` and date.
- [New question] → blank draft. Validation errors list what is missing.
- Quests missing teach cards or < 8 questions are flagged red.

## 6. Global states and edge cases

| Situation | Behaviour |
|---|---|
| Offline | Banner "You're offline". Lesson already loaded can be finished; submission queues and retries. Other screens show last loaded data |
| Session expired | Quiet redirect to `/login` with "Please log in again"; unsent answers kept |
| Language switch mid-quest | Text swaps instantly; answers kept |
| Streak broken | Gentle message on next open: "Your streak restarted. Let's build it again!" (not guilt) |
| Streak at risk | After 6 pm local: small flame warning on Learn |
| Level up | Level-up banner and new title on result; world unlock toast if applicable |
| Reduced motion | Animations collapse to instant state changes; confetti off |
| Sound muted | Toggle in HUD and `/me`; remembered |
| Two tabs open | Latest server state wins; HUD refetches on focus |
| Unsupported browser | Simple message with link to update |
| 404 / unknown route | Friendly page, [Go home] |

## 7. Data each screen needs (for builders)

| Screen | Reads | Writes |
|---|---|---|
| Learn | student, grades, subjects, quests (published), student_progress, assignments | none |
| Quest player | quest, teach cards, questions (no answers) | `POST submit-session` |
| Practice | mastery, questions | `POST submit-session` (type = practice) |
| Dukani | student coins, inventory | `POST shop/buy` |
| Me | student, badges, mastery | avatar, language, class join |
| Parent | linked students, mastery, sessions | consent, settings, delete |
| Teacher | classes, class students, mastery | create class, assign |
| Admin | all questions | status, edits |
