# Wave 1 Staging Migration Report

- **DDL Synchronization Status:** `public.lessons` (33 cols) and `public.curriculum_import_batches` were ALREADY synchronized in Staging (`hmbpethyexejjvvizqpo`) via Stage A migration; zero destructive DDL migrations were required.
- **Proposed Additive Hierarchy Migrations (NOT Executed — Awaiting Owner Approval):**
  1. `content/batches/JIF-G7-SS-PERSONAL-DEV-BATCH-001/validated/proposed_staging_hierarchy_migration_g7_ss_personal_dev.sql` — adds G7 Social Studies `1.0 Personal Development` → `1.1 Self Exploration`.
  2. Required for remaining 45 quarantined questions: additive Staging hierarchy rows for **Grade 1 CRE (`1.0 Creation` → `1.1`, `1.2`, `1.3`)**, **Grade 8 Pre-Technical Studies (`1.0 Foundations` → `1.1 Fire and Data Safety`)**, and **Grade 9 Creative Arts & Sports (`1.0 Foundations` → `1.1 Careers`, `1.2 Components`)**.
