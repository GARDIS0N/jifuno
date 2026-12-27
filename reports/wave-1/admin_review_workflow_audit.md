# Wave 1 Admin Review Workflow Audit

- **`ContentReviewService.hydrateFromSupabase(supabaseServer)`** hydrates live `public.lessons` and `public.questions` into `/admin` → Content Review.
- All **14** imported v2 Staging lessons and **15** imported v2 Staging questions are identifiable by `batch_id` (`JIF-G*-BATCH-001`), retain `DRAFT`/`UNVERIFIED` status, preserve Kiswahili fields and `extra` (practical resources + visual briefs), and require explicit human admin verification and approval.
