# Jifuno — Content Track Blocked Items (`BLOCKED.md`)

**Branch:** `antigravity/content`  
**Last Updated:** 2026-12-03

| # | Scope | Why Blocked | Action Needed |
|---|---|---|---|
| 1 | **Grade 1 (All Learning Areas)** | Official KICD Grade 1 curriculum designs are not readable on disk and KICD portal serves view-only embeds (`BLOCKED_BY_OWNER`). Never invent strands or outcomes. | Acquire official KICD Grade 1 curriculum design PDFs and place them in `docs/curriculum/kicd/grade-1/inbox/`. |
| 2 | **Grade 2 (All Learning Areas)** | Official KICD Grade 2 curriculum designs are not readable on disk. | Acquire official KICD Grade 2 curriculum design PDFs. |
| 3 | **Grade 7 (Non-Mathematics Learning Areas)** | Official KICD designs for English, Kiswahili, Integrated Science, Agriculture, Social Studies, Pre-Technical Studies, Creative Arts & Sports, and Religious Education are not readable on disk. | Acquire official KICD Grade 7 designs for these learning areas. |
| 4 | **Grade 8 (All Learning Areas)** | Official KICD Grade 8 curriculum designs are not readable on disk. | Acquire official KICD Grade 8 curriculum design PDFs. |
| 5 | **Grade 9 (All Learning Areas)** | Official KICD Grade 9 curriculum designs are not readable on disk. | Acquire official KICD Grade 9 curriculum design PDFs. |
| 6 | **Staging Ingestion (`jifuno-staging` `hmbpethyexejjvvizqpo`)** | `jifuno-staging` is paused (`INACTIVE`) due to Supabase Free 2-project limit (`jifuno` + `foleni`). Per safety rules, content is kept as versioned JSON files in this repo until staging is unpaused. | Unpause `jifuno-staging` to ingest `content/pending-review/` batches into `PENDING_ADMIN_REVIEW`. |
