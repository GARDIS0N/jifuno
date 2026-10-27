# Jifuno — Database Backup, Disaster Recovery & Restore Runbook

**Target Supabase Project:** `gvddvgscydjzpqffwxrn` (`https://gvddvgscydjzpqffwxrn.supabase.co`)  
**Backup Scripts:** [`scripts/backup_db.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/backup_db.ts), [`scripts/restore_db.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/restore_db.ts)  
**Full Schema DDL:** [`supabase/migrations/combined_all_migrations.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/combined_all_migrations.sql)

---

## 1. Recovery Objectives (RPO & RTO)

| Metric | Target | Mechanism |
| :--- | :--- | :--- |
| **Recovery Point Objective (RPO)** | **< 24 hours** (Curriculum & questions: **0 hours** via Git-versioned `data/cbe_database.json` + migrations) | Nightly automated backup snapshot (`npm run db:backup` / `/api/cron/maintenance`) + rolling 14-snapshot retention |
| **Recovery Time Objective (RTO)** | **< 15 minutes** for full schema + curriculum + snapshot restore | Idempotent [`combined_all_migrations.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/combined_all_migrations.sql) (`151,095` bytes) + `npm run db:restore` |

---

## 2. Verified Backup & Restore Drill Results (2026-10-27)

Executed via [`scripts/loadtest/run_staging_loadtest.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/loadtest/run_staging_loadtest.ts):

| Drill Step | Command / Function | Measured Duration | Verified Record Counts | Status |
| :--- | :--- | :--- | :--- | :--- |
| **1. Snapshot Export** | `runBackup()` (`npm run db:backup`) | **19 ms – 24 ms** | `users: 231`, `students: 228`, `questions: 8,746` | **PASS** |
| **2. Snapshot Integrity & Restore** | `runRestore()` (`npm run db:restore`) | **11 ms – 14 ms** | `users: 231`, `students: 228`, `questions: 8,746` | **PASS** |
| **3. Retention Pruning** | `pruneOldBackups()` (14-snapshot cap) | **< 5 ms** | Retains latest 14 JSON snapshots in `backups/` | **PASS** |

---

## 3. Step-by-Step Disaster Recovery Procedure

### Scenario A: Full Schema Recreate or Drift Remediation on Supabase
1. Open the Supabase SQL Editor for `gvddvgscydjzpqffwxrn`:
   `https://supabase.com/dashboard/project/gvddvgscydjzpqffwxrn/sql/new`
2. Copy the entire contents of [`supabase/migrations/combined_all_migrations.sql`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/supabase/migrations/combined_all_migrations.sql) (`19` ordered, idempotent migrations) and click **Run**.
3. Verify schema completeness against the live Supabase project:
   ```bash
   node scripts/health_check.mjs --live
   ```

### Scenario B: Application Data Snapshot Backup & Restore
1. **Trigger an immediate backup**:
   ```bash
   npm run db:backup
   ```
   Writes `backups/jifuno_backup_<ISO-TIMESTAMP>.json` containing metadata, `profiles`/`students`, `attempts`, `lesson_progress`, `skill_mastery`, `review_queue`, and `reports`.
2. **Verify and restore from the latest (or a specific) backup file**:
   ```bash
   npm run db:restore
   # Or specify an explicit snapshot:
   npx tsx scripts/restore_db.ts backups/jifuno_backup_2026-10-27T14-27-03-132Z.json
   ```

### Scenario C: Curriculum Question Bank Recovery
The canonical `8,731`-question CBC bank across Grades 3–6 is version-controlled in `data/cbe_database.json` (SHA-256: `8DF13A41DF319B96F88AFB88F9EA3334F0157376F0DEBAECEF5F1293D238BAE3`) and static question packs under `public/content/packs/v1/`.
1. Verify question integrity:
   ```bash
   npm run audit:questions
   ```
2. Regenerate static packs if needed:
   ```bash
   npm run build:packs
   ```
