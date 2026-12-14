# Jifuno Grades 1–9 Curriculum Coverage Matrix

**Last Updated:** 2026-12-14  
**Sources:** Live Staging Supabase (`hmbpethyexejjvvizqpo`) + Audited Local Curriculum Bank (`data/cbe_database.json`, 8,746 questions passing `audit:questions` with 0 arithmetic/key mismatches).  
**Important Governance Notice:** None of the 4,400 staging questions (Grades 1, 2, 7, 8, 9) are approved, verified, or published. Official KICD curriculum authority is never invented or claimed without verified source PDFs.

## Summary Matrix (Grades 1–9)

| Grade | Stage | Source Environment | Learning Areas | Strands | Sub-Strands | Questions | Status / Verification |
|---|---|---|---:|---:|---:|---:|---|
| **Grade 1** | Lower Primary | Staging (`hmbpethyexejjvvizqpo`) | 5 | 15 | 30 | 600 | `REVIEW` / `UNVERIFIED` (`0` published; `OER_SCOPE_ONLY` — needs KICD PDFs + human review) |
| **Grade 2** | Lower Primary | Staging (`hmbpethyexejjvvizqpo`) | 5 | 15 | 30 | 600 | `REVIEW` / `UNVERIFIED` (`0` published; `OER_SCOPE_ONLY` — needs KICD PDFs + human review) |
| **Grade 3** | Lower Primary | Production & Audited Local Bank | 8 | 24+ | 60+ | Live bank (8,726 prod / 8,746 local across G3–6) | `PUBLISHED` / `UNVERIFIED` (answer keys stripped from browser bundles; 0 audit mismatches) |
| **Grade 4** | Upper Primary | Production & Audited Local Bank | 10 | 30+ | 80+ | Included in G3–6 bank | `PUBLISHED` / `UNVERIFIED` (answer keys stripped from browser bundles; 0 audit mismatches) |
| **Grade 5** | Upper Primary | Production & Audited Local Bank | 10 | 30+ | 90+ | Included in G3–6 bank | `PUBLISHED` / `UNVERIFIED` (answer keys stripped from browser bundles; 0 audit mismatches) |
| **Grade 6** | Upper Primary | Production & Audited Local Bank | 10 | 30+ | 100+ | Included in G3–6 bank | `PUBLISHED` / `UNVERIFIED` (answer keys stripped from browser bundles; 0 audit mismatches) |
| **Grade 7** | Junior School | Staging (`hmbpethyexejjvvizqpo`) | 8 | 26 | 54 | 1,120 | `REVIEW` / `UNVERIFIED` (`0` published; `OER_SCOPE_ONLY` — needs KICD PDFs + human review) |
| **Grade 8** | Junior School | Staging (`hmbpethyexejjvvizqpo`) | 8 | 26 | 52 | 1,040 | `REVIEW` / `UNVERIFIED` (`0` published; `OER_SCOPE_ONLY` — needs KICD PDFs + human review) |
| **Grade 9** | Junior School | Staging (`hmbpethyexejjvvizqpo`) | 8 | 26 | 52 | 1,040 | `REVIEW` / `UNVERIFIED` (`0` published; `OER_SCOPE_ONLY` — needs KICD PDFs + human review) |

## Empirical 5-Dataset Count Reconciliation (Task 4)

| Dataset | Exact Count | Grade Breakdown | Explanation of Variance |
|---|---:|---|---|
| **Production Supabase (`gvddvgscydjzpqffwxrn`, read-only)** | **8,726** | G3: `1,488`, G4: `2,342`, G5: `2,448`, G6: `2,448` (`PUBLISHED` / `UNVERIFIED`) | Authoritative live production Grades 3–6 bank |
| **Public Offline Packs (`public/content/packs/v1/grade-*.json`)** | **8,738** | G3: `1,488`, G4: `2,354` (+12), G5: `2,448`, G6: `2,448` (answer keys stripped) | `8,726` prod + `12` extra local Grade 4 seed/demo items not uploaded to prod |
| **Local `data/cbe_database.json`** | **8,746** | `8,738` pack items + `8` legacy test/generated records | Extra `8` IDs: `q-test-admin-*` (4) & `q-gen-*` (4) from earlier local test runs |
| **Historical `8,524` count** | **8,524** | Pre-expansion Grades 3–6 baseline | Earlier snapshot prior to `+222` Grade 3/4 thin-sub-strand additions (`8,524 + 222 = 8,746`) |
| **Staging Supabase (`hmbpethyexejjvvizqpo`)** | **4,400** | G1: `600`, G2: `600`, G7: `1,120`, G8: `1,040`, G9: `1,040` (`REVIEW` / `UNVERIFIED`, `0` published) | New Grades 1, 2, 7, 8, 9 bank awaiting KICD PDFs & human review |

## Identified Gaps & Next Content Actions
1. **Grades 1, 2, 7, 8, 9 KICD Source Acquisition:** Acquire official KICD curriculum design PDFs (`docs/curriculum/kicd/kicd-document-request.md`) to replace `OER_SCOPE_ONLY` scope rows where needed.
2. **Human Review Queue:** Review all 4,400 staging questions in the Admin Content Review Workspace (`ContentReviewSection.tsx`) using the 5-area QA checklist and real learner preview (`QuestionRenderer`).
3. **Grades 3–6 Verification Pass:** Live Grades 3–6 questions (8,726 in production) pass structural & arithmetic audits (`0` mismatches) and are answer-key protected in browser bundles, but remain `verification_status = UNVERIFIED` until human educator sign-off.
