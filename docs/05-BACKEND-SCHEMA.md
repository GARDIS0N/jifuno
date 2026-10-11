# Jifuno — Backend Schema (Supabase / Postgres)

Version 1.0 · 11 Oct 2026
(Doc 5 of 6. Read with `02-TECH-STACK.md`.)

Where the data lives, who can see it, and how it is protected. This is the most safety-critical document because the users are children.

---

## 1. Today vs target

| Today | Target |
|---|---|
| One JSON file (`data/cbe_database.json`, ~250 KB) read and written by `server/cbeDb.ts` | Postgres on Supabase |
| 20 collections: users, students, parents, teachers, classes, grades, learningAreas, strands, subStrands, learningOutcomes, lessons, gameWorlds, missions, questions, achievements, masteries, sessionResults, analyticsEvents, xpTransactions, coinTransactions | Same concepts, normalised, with RLS (below) |
| Seed counts: 4 grades, 38 learning areas, 142 strands, 361 sub-strands, 578 outcomes, 712 lessons, 7 worlds, 716 missions, 8,692 questions, 8 achievements | Imported as `content` rows (PUBLISHED only after review) |
| 171 students / 174 users (test data) | **Deleted.** Start with 0 real users |
| Question types in seed: MULTIPLE_CHOICE 5,811 · TRUE_FALSE 792 · FILL_BLANK 762 · SCENARIO 653 · MATCHING 346 · ORDERING 328 | Add the other 6 types as content is written |

### Single source of truth for content
Two models exist today: `src/types/cbe.ts` (flat, optional `swahili*` fields, used by the server and seed) and `src/data/curriculum/types.ts` (nested Grade → Subject → Strand → SubStrand → Quest → Question, with `LocalizedText`, prerequisites, competencies, values, `sourceStatus`). **Decision:** the nested curriculum model is the authoring format. A build script flattens it into the tables below. `cbe.ts` types are regenerated from the database types (`supabase gen types typescript`). Do not hand-maintain both.

Name mapping:

| `cbe.ts` / DB term | `curriculum/types.ts` term | Table |
|---|---|---|
| Grade | CurriculumGrade | `grades` |
| LearningArea | CurriculumSubject | `subjects` |
| Strand | CurriculumStrand | `strands` |
| SubStrand | CurriculumSubStrand | `sub_strands` |
| Mission | CurriculumQuest | `quests` |
| Lesson (teachCards) | CurriculumTeachCard | `lessons` (cards as JSON) |
| Question | CurriculumQuestion | `questions` + `question_answers` |

## 2. Entity overview

```
auth.users ─1:1─ profiles ─┬─ students ─┬─ student_progress
                           │            ├─ quest_attempts ── attempt_answers
                           │            ├─ strand_mastery
                           │            ├─ xp_ledger / coin_ledger
                           │            ├─ student_badges
                           │            └─ inventory
              guardianships (parent ↔ student, with consent)
              class_members (student ↔ class) ── classes ── teacher (profile)
              assignments (class ↔ quest)

grades → subjects → strands → sub_strands → quests → questions (+ question_answers)
                                   └→ learning_outcomes        └→ lessons
worlds ↔ subjects          badges          analytics_events    tutor_logs    consents
```

## 3. Tables

All tables: `id uuid primary key default gen_random_uuid()`, `created_at timestamptz default now()` unless noted. `updated_at` where rows change. Money-like values are integers.

### 3.1 People and access

**profiles** — one per login (parent, teacher, admin).
| Column | Type | Notes |
|---|---|---|
| id | uuid PK, FK → `auth.users(id)` | |
| role | enum `user_role` ('PARENT','TEACHER','ADMIN') | **Set by server/admin only.** Students are not logins in v1 |
| full_name | text | |
| phone | text null | optional, parent only |
| school_name | text null | teacher |
| county | text null | |
| tsc_number | text null | teacher, optional |

**students** — child profiles (not auth users in v1).
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| owner_id | uuid FK → profiles | parent or teacher who created it |
| display_name | text | first name or nickname |
| grade_id | text FK → grades | e.g. `grade-4` |
| school_name | text null | |
| county | text null | |
| avatar | text default 'cheetah' | |
| level | int default 1 | server-managed |
| xp | int default 0 | server-managed |
| coins | int default 50 | server-managed |
| hearts | int default 5 | server-managed |
| max_hearts | int default 5 | |
| hearts_updated_at | timestamptz | for refill calculation |
| streak_days | int default 0 | server-managed |
| last_active_date | date null | |
| streak_frozen | boolean default false | |
| equipped_title | text default 'Safari Scout' | |
| language | enum ('en','sw') default 'en' | |
| active | boolean default false | true only after consent |
| pin_hash | text null | optional, if nickname + PIN login is chosen |

**guardianships** — links parents to students.
`profile_id`, `student_id`, `relationship` (text), unique (profile_id, student_id).

**consents** — proof of parental consent.
`student_id`, `given_by` (profile), `notice_version` (text), `scope` (jsonb: tutor, class_join, analytics), `given_at`, `revoked_at null`, `ip_hash null`.

**classes**
`id`, `name`, `grade_id`, `teacher_id` (profile), `join_code` (unique, 6 chars, no ambiguous letters), `archived boolean`.

**class_members** — `class_id`, `student_id`, `joined_at`; unique pair. Requires an active consent with `class_join` = true.

**assignments** — `class_id`, `quest_id`, `assigned_by`, `due_date null`.

### 3.2 Curriculum content (read-mostly)

**grades** — `id text PK` (e.g. `grade-4`), `code`, `name jsonb {en,sw}`, `band` enum (LOWER_PRIMARY, UPPER_PRIMARY, JUNIOR_SECONDARY), `description jsonb`, `ord int`.

**subjects** — `id text PK`, `grade_id`, `code`, `title jsonb`, `description jsonb`, `icon`, `color`, `banner_gradient`, `ord`, `is_optional bool`, `religious_stream` enum null (CRE, IRE, HRE), `source_status`.

**strands** — `id text PK`, `subject_id`, `code`, `title jsonb`, `description jsonb`, `icon`, `ord`, `prerequisite_ids text[]`, `source_status`.

**sub_strands** — `id text PK`, `strand_id`, `code`, `title jsonb`, `description jsonb`, `ord`, `prerequisite_ids text[]`, `competencies text[]`, `values text[]`, `estimated_minutes`, `source_status`.

**learning_outcomes** — `id text PK`, `sub_strand_id`, `outcome_text jsonb`, `values text[]`.

**worlds** — `id text PK` (e.g. `world-math-kingdom`), `title jsonb`, `theme`, `icon`, `description jsonb`, `required_level int`, `banner_gradient`, `subject_codes text[]`.

**quests** (a.k.a. missions)
| Column | Type | Notes |
|---|---|---|
| id | text PK | e.g. `mission-01-seedlings` |
| sub_strand_id | text FK | |
| world_id | text FK | |
| ord | int | |
| title | jsonb {en,sw} | |
| story_context | jsonb | |
| character_name, character_avatar | text | Amina, Juma, Wanjiku, Mwangi, Mwalimu |
| difficulty | smallint 1–3 | |
| estimated_minutes | int | |
| xp_reward, coin_reward | int | |
| competencies, values | text[] | |
| prerequisite_quest_ids | text[] | |
| badge_id | text null | |
| is_boss | boolean | |
| status | enum `content_status` | DRAFT, REVIEW, APPROVED, PUBLISHED, ARCHIVED |
| source_status | text | `OFFICIAL_KICD` or `TODO: verify with KICD design` |
| reviewed_by | uuid null | |
| reviewed_at | timestamptz null | |

**lessons** — `id text PK`, `quest_id`, `title jsonb`, `concept_intro jsonb`, `kenyan_context_note text`, `visual_prompt text`, `key_vocabulary jsonb` (`[{term, meaning, sw_term}]`), `did_you_know jsonb`, `teach_cards jsonb` (`[{heading{en,sw}, body{en,sw}, worked_example{en,sw}, image_prompt}]`).

**questions** — what the client may read.
| Column | Type | Notes |
|---|---|---|
| id | text PK | |
| quest_id | text FK | |
| sub_strand_id | text FK | |
| type | enum `question_type` | the 12 types |
| prompt | jsonb {en,sw} | |
| story_scenario | jsonb null | |
| difficulty | smallint 1–3 | |
| strand_tag | text | |
| payload | jsonb | options, matching pairs (shuffled left/right), tokens, image hotspots, passage, audio prompt, blank template, unit. **No correct answers inside** |
| socratic_hint | jsonb | |
| kenyan_context | text | |
| status | `content_status` | |
| source_status | text | |
| reviewed_by | uuid null | |

**question_answers** — **never readable by clients.**
`question_id PK FK`, `answer jsonb` (shape per type: `{optionId}`, `{boolean}`, `{pairs:[{leftId,rightId}]}`, `{order:[ids]}`, `{accepted:[strings]}`, `{value, tolerance, unit}`, `{sentence}`), `explanation jsonb {en,sw}`.
The explanation is released only in the grading response, after the child has answered.

**badges** — `id text PK`, `code`, `title jsonb`, `description jsonb`, `icon`, `xp_reward`, `coin_reward`, `category` enum (MASTERY, STREAK, EXPLORATION, SPEED). Seed: SEEDLING_STARTER, SHILLING_SAVER, CHAPATI_MASTER, MATATU_NAVIGATOR, RIFT_CHAMPION, SCIENCE_DETECTIVE, KISWAHILI_STAR, STREAK_7_DAYS.

**shop_items** — `id text PK` (HEARTS_REFILL, STREAK_FREEZE, HINT_OWL), `title jsonb`, `cost int`, `effect jsonb`, `active bool`. Costs are data, not code (today: 40 / 60 / 25).

### 3.3 Progress and game state (server-written)

**quest_attempts** — one per submitted session.
`id`, `student_id`, `quest_id`, `kind` enum (QUEST, PRACTICE, GUEST_IMPORT), `score_pct int`, `total_questions`, `correct_count`, `stars smallint`, `xp_earned`, `coins_earned`, `hearts_after`, `leveled_up bool`, `new_level`, `is_first_pass bool`, `completed_at`.

**attempt_answers** — `attempt_id`, `question_id`, `submitted jsonb`, `is_correct`, `time_spent_seconds`, `used_hint`.

**student_progress** — `student_id`, `quest_id`, `best_stars`, `completed_at`, `attempts_count`; PK (student_id, quest_id).

**strand_mastery** — `student_id`, `strand_id`, `attempts`, `correct`, `mastery_pct` (generated), `status` enum (NEEDS_PRACTICE <40, DEVELOPING <70, PROFICIENT <90, EXCEEDING ≥90 — thresholds proposed), `last_practiced_at`; PK (student_id, strand_id).
Counting rule: only the **first** answer to each question per attempt counts, and only attempts that are not replays inside the same hour.

**xp_ledger**, **coin_ledger** — append-only: `student_id`, `amount int` (+/-), `reason text`, `ref_type`, `ref_id`, `created_at`. `students.xp/coins` must equal the ledger sum (nightly check).

**student_badges** — `student_id`, `badge_id`, `earned_at`; PK pair.

**inventory** — `student_id`, `item_id`, `quantity int`, `active_until timestamptz null`.

### 3.4 Safety, analytics, tutor

**analytics_events** — `student_id null`, `event_type` (lesson_started, lesson_completed, question_answered, mission_completed, achievement_unlocked, streak_updated, hint_requested), `metadata jsonb`, `created_at`. No names, emails or free text in `metadata`. Retention: 13 months, then aggregate.

**tutor_logs** — `student_id`, `question_id null`, `student_message`, `tutor_reply`, `source` ('GEMINI_AI','LOCAL_SOCRATIC_ENGINE'), `flagged bool`, `created_at`. Stored only when consent scope includes `tutor`; auto-delete after 30 days unless `flagged`.

**audit_log** — admin actions: who changed a question status, who deleted a child's data.

## 4. Who can see what (Row Level Security)

RLS is **ON for every table.** `anon` has no access except where stated. The server uses the service role only for rewards, grading, answer lookups and imports.

| Table | STUDENT-facing app (acts through parent session in v1) | Parent | Teacher | Admin | Anon |
|---|---|---|---|---|---|
| profiles | – | own row | own row | all | none |
| students | – | linked children (read/update profile fields only) | students in own classes (read name, grade, avatar, mastery) | all | none |
| guardianships, consents | – | own | none | read | none |
| classes, class_members, assignments | – | read for linked children | own classes (CRUD) | all | none |
| Content tables (grades…lessons, questions, badges, shop_items) | read **PUBLISHED** rows only | same | same | all statuses, write | read grades/subjects only for the Welcome page (optional) |
| `question_answers` | **no access** | no | no | read/write | no |
| quest_attempts, attempt_answers, student_progress, strand_mastery, ledgers, student_badges, inventory | read own (via linked student) | read linked children | read class members' mastery summary only (not raw answers) | read | none |
| Writes to progress/game tables | **none from client** | none | none | none | none — server (service role) only |
| analytics_events | insert own via server | none | none | read | none |
| tutor_logs | none | read linked children if consented | none | read flagged | none |

Sketch of the key policies (final SQL goes in `supabase/migrations/`):

```sql
-- helper
create function is_guardian_of(sid uuid) returns boolean
language sql stable security definer as $$
  select exists (select 1 from guardianships g
                 where g.student_id = sid and g.profile_id = auth.uid());
$$;

alter table students enable row level security;
create policy students_parent_read on students for select
  using (is_guardian_of(id) or owner_id = auth.uid());
create policy students_parent_update_profile on students for update
  using (is_guardian_of(id))
  with check (is_guardian_of(id));
-- Column-level protection of xp/coins/hearts/level/streak:
-- revoke update on students from authenticated;
-- grant update (display_name, avatar, language, school_name, county) on students to authenticated;

alter table questions enable row level security;
create policy questions_published_read on questions for select
  using (status = 'PUBLISHED');

alter table question_answers enable row level security;  -- no policies for authenticated/anon
```

Teacher visibility of a student:
```sql
create policy students_teacher_read on students for select using (
  exists (select 1 from class_members cm join classes c on c.id = cm.class_id
          where cm.student_id = students.id and c.teacher_id = auth.uid()));
```

## 5. Server rules tied to the schema

1. `GET /api/game/mission/:id` returns questions from `questions` only. It must **never** join `question_answers`.
2. `POST /api/game/submit-session` loads `question_answers` with the service role, grades each of the 12 types, writes `quest_attempts`, ledgers and mastery in **one transaction**, returns per-question explanations and the new student state.
3. Only the first pass of a quest gives full reward (PRD §6). Replays reduced.
4. Shop purchase: check balance, insert negative `coin_ledger`, apply effect, all in one transaction. Reject unknown `item_id`.
5. Hearts refill is **computed** from `hearts_updated_at` (+1 per 15 min, capped at `max_hearts`), not trusted from the client.
6. Student id in a request must belong to the caller (guardian, owner or enrolled via the caller's class). Never trust `studentId` from the body alone.
7. Deleting a child: cascade or anonymise attempts, ledgers, mastery, badges, inventory, logs; remove `consents` after the legal retention period; write `audit_log`.

## 6. Indexes and performance

- `questions (quest_id)`, `quests (sub_strand_id, ord)`, `quest_attempts (student_id, completed_at desc)`, `strand_mastery (student_id)`, `class_members (class_id)`, `class_members (student_id)`, `guardianships (profile_id)`, `guardianships (student_id)`, `analytics_events (student_id, created_at)`.
- Content is cached at the edge (`Cache-Control: public, max-age=300`) for published curriculum lists (no personal data).
- Question lists for a quest ≤ 12 rows; fetch lesson and questions in one request.

## 7. Migration plan from the JSON file

1. Write `supabase/migrations/0001_init.sql` (enums, tables, RLS, helper functions).
2. Write `scripts/import-content.ts`: reads `src/data/curriculum/*` (preferred) and `data/cbe_database.json` (gaps only), maps to the tables above, splits answers into `question_answers`, sets everything to `status = 'DRAFT'` except content a human has reviewed, keeps `source_status` as is.
3. Do **not** import users, students, masteries, session results, analytics or ledgers (test data).
4. Run `validator.ts` against the imported content in CI.
5. Generate TypeScript types from the database and replace the hand-written duplicates.
6. Add a rollback script (`drop schema` for the dev project) and daily backups on prod.

## 8. Privacy and retention summary

| Data | Kept for | Notes |
|---|---|---|
| Child profile and progress | Until parent deletes or 12 months of inactivity after notice | Export available |
| Consent records | As long as the account exists + legal retention | Proof of consent |
| Tutor logs | 30 days (flagged: until reviewed) | Only if consent scope includes tutor |
| Analytics | 13 months then aggregated | No personal text |
| Backups | 7–14 days | Deleted data purges as backups roll |

Reminder: confirm Kenya Data Protection Act, 2019 obligations (ODPC registration, privacy notice, children's data) with a Kenyan lawyer before launch.
