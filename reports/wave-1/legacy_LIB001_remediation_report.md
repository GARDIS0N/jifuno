# Wave 1 Legacy Production LIB-001 Remediation Report (READ-ONLY)

1. **Original 183 B01–B03 (`LIB-001`) Questions:** **ALREADY RESOLVED** in Production (`gvddvgscydjzpqffwxrn`). Live read-only query confirms **`0`** B01–B03 questions remain `PUBLISHED` + `UNVERIFIED` (`250` are `DRAFT`/`VERIFIED` and `20` are `PUBLISHED`/`VERIFIED`).
2. **Broader Legacy G3–G6 Finding (`8,726` rows):** Production still contains **`8,726`** grandfathered Grade 3–6 questions (`G3: 1,488`, `G4: 2,342`, `G5: 2,448`, `G6: 2,448`) marked `PUBLISHED` + `UNVERIFIED`.
3. **Recommended Remediation (No Auto-Unpublish):** Preserve live G3–6 learner continuity while running phased repair & verification migrations (removing 203 G4 duplicates, fixing 256 broken `ORDERING` questions, normalizing numeric `1/2/3` difficulty enums) under explicit Owner Approval.
