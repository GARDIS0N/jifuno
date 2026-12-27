# Wave 1 Content Validation Summary (All 5 v2 Batches)

| Batch ID | Lessons Passed | Questions Ped. Valid | Questions Eligible Now | Questions Blocked (Mapping) | Content Errors | Normalizations |
|---|---:|---:|---:|---:|---:|---:|
| `JIF-G1-CRE-CREATION-BATCH-001` | 3/3 | 15/15 | 0 | 15 | 0 | 34 |
| `JIF-G7-ISCI-INVESTIGATION-BATCH-001` | 3/3 | 15/15 | 15 | 0 | 0 | 37 |
| `JIF-G7-SS-PERSONAL-DEV-BATCH-001` | 3/3 | 15/15 | 0 | 15 | 0 | 34 |
| `JIF-G8-PTS-SAFETY-BATCH-001` | 3/3 | 15/15 | 0 | 15 | 0 | 34 |
| `JIF-G9-CAS-FOUNDATIONS-BATCH-001` | 3/3 | 15/15 | 0 | 15 | 0 | 34 |

- **Cross-Batch Duplicates:** `0` across all 15 lessons and 75 questions.
- **Raw LaTeX Leaks:** `0` across all 5 batches.
- **Schema Catch:** Validator caught `pairs: [{left, right}]` format in `JIF-G8-PTS-Q14` and `JIF-G9-CAS-Q14` and normalized to camelCase `matching_pairs` (`leftText`/`rightText`) required by Staging trigger.
