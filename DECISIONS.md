# Jifuno — Content Track Decisions (`DECISIONS.md`)

**Branch:** `antigravity/content`

| Date | Decision | Rationale |
|---|---|---|
| 2026-12-03 | Logged Grades 1, 2, 8, 9 and Grade 7 non-Mathematics as `BLOCKED` rather than authoring from memory | Strict KICD rule: never invent strands or outcomes when official KICD curriculum designs are not readable. |
| 2026-12-03 | Prioritized Grade 7 Mathematics (all 5 Strands, 18 Sub-strands) first using the verified KICD Grade 7 Mathematics structure | Highest priority gap with verified official KICD strand/sub-strand structure (`115` `KICD_VERIFIED` outcomes). |
| 2026-12-03 | Stored all new content batches under `content/pending-review/` as JSON with explicit `status: "PENDING_ADMIN_REVIEW"` because `jifuno-staging` is paused | Follows safety rule: if staging is paused, keep content as files in the repo and never publish or bypass admin review. |
| 2026-12-03 | Enforced variable option counts (2, 3, or 4 options), ~30% close-option misconception questions with `whyWrong`, easy->medium->hard ordering, and independent answer-key validation in `scripts/content/validate_content_batch.ts` | Enforces all 10 question difficulty & option rules automatically before every batch commit. |
