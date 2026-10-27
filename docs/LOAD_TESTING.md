# Jifuno — Load, Concurrency & Resilience Testing Report

**Test Harnesses:**
- Node Staging Benchmark Runner: [`scripts/loadtest/run_staging_loadtest.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/loadtest/run_staging_loadtest.ts)
- k6 Load Script: [`scripts/loadtest/loadtest.js`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/scripts/loadtest/loadtest.js)

**Date Executed:** 2026-10-27

---

## 1. Concurrency Benchmark Results (25, 50, and 100 Concurrent Learners)

Each virtual learner executes a 3-step active classroom flow concurrently:
1. `GET /api/auth/me` (Session & profile resolution)
2. `GET /api/curriculum/grades` (Curriculum hierarchy load)
3. `POST /api/check-answer` (Answer validation, Socratic explanation & mastery evaluation)

| Concurrency Stage | Total HTTP Requests | Succeeded | Failed | Error Rate (%) | Stage Duration | Throughput (req/s) | p50 Latency | p95 Latency | p99 Latency | Max Latency |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **25 Concurrent Learners** | 75 | 75 | 0 | **0.00%** | 334 ms | ~224.5 req/s | **100.65 ms** | **145.21 ms** | **149.83 ms** | 149.83 ms |
| **50 Concurrent Learners** | 150 | 150 | 0 | **0.00%** | 315 ms | ~476.2 req/s | **91.87 ms** | **112.52 ms** | **114.23 ms** | 114.73 ms |
| **100 Concurrent Learners** | 300 | 300 | 0 | **0.00%** | 617 ms | ~486.2 req/s | **187.56 ms** | **217.48 ms** | **244.33 ms** | 246.11 ms |

All stages comfortably beat the target SLO (`p95 < 500 ms`, `p99 < 1,500 ms`, `errorRate < 1%`).

---

## 2. Resilience & Idempotency Verification

### Check A — Duplicate Quiz Session Submission Idempotency (`POST /api/game/submit-session`)
- **Defect Discovered & Fixed During Load Testing**:
  - Previously, retrying `POST /api/game/submit-session` with the same `sessionId` re-ran `gameEngine.processSessionSubmission` and `cbeDb.recordLessonAttemptForFreemium`, inflating XP/coins and consuming an extra daily free lesson.
  - Fixed in [`server/apiRouter.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/apiRouter.ts) (`processedSessionSubmissions` keyed by `studentId:missionId:sessionId`).
- **Measured Result**:
  - First submission: `HTTP 200`, `idempotent: false`, XP awarded once (`475 XP`).
  - Immediate duplicate submission with same `sessionId`: `HTTP 200`, `idempotent: true`, `xpUnchangedOnDuplicate: true` (`475 XP`).

### Check B — Burst Rate-Limit Enforcement (`POST /api/auth/recover`)
- **Configuration**: `authRateLimiter` (`10` requests per minute per IP in [`server/rateLimiter.ts`](file:///c:/Users/Admin/Downloads/jarvis-ai-assistant/server/rateLimiter.ts)).
- **Measured Result (14 rapid burst requests from `10.88.77.66`)**:
  - Accepted (`HTTP 200`): `10`
  - Throttled (`HTTP 429 Too Many Requests` with `Retry-After` and `X-RateLimit-*` headers): `4`
  - Server stability: Zero unhandled exceptions; other learner IPs unaffected.

---

## 3. How to Run the Benchmarks

```bash
# Run the automated Node concurrency, idempotency, rate-limit, and backup/restore suite:
npx tsx scripts/loadtest/run_staging_loadtest.ts

# Or run the k6 load test script if k6 is installed locally:
k6 run scripts/loadtest/loadtest.js
```
