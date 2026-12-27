# Wave 1 Learner Experience QA Report

- Verified via automated unit/integration tests and DTO contract checks across Grades 1, 7, 8, and 9:
  - Rich lesson DTOs (`mapSupabaseLessonToLearnerDto`) expose clean readable fields (`title`, `introduction`, `mainExplanation`, `examples`, `guidedLearningActivities`, `practicalApplication`, `interactiveExercises`, `summary`, `extra`) without raw JSON or database column names.
  - Zero raw LaTeX across all 15 lessons and 75 questions; clean Unicode symbols (`♭`, `→`, `•`, `–`) and Kiswahili Sanifu characters verified.
  - Zero cross-grade leakage and zero exposure of `DRAFT`/`UNVERIFIED` content on ordinary learner routes.
