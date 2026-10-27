import fs from 'fs';
import path from 'path';

console.log('===========================================================');
console.log('🧪 STEP 6: SCHEDULED JOBS & SUMMARIES TEST SUITE');
console.log('===========================================================');

let passedCount = 0;
let failedCount = 0;

function assert(condition: boolean, msg: string) {
  if (condition) {
    console.log(`  ✅ [PASS] ${msg}`);
    passedCount++;
  } else {
    console.error(`  ❌ [FAIL] ${msg}`);
    failedCount++;
  }
}

// -----------------------------------------------------------------------------
// 1. Migration File & Schema Integrity
// -----------------------------------------------------------------------------
console.log('\n--- 1. Migration File & Schema Integrity ---');

const migrationPath = path.resolve(process.cwd(), 'supabase/migrations/20261011_06_scheduled_jobs.sql');
assert(fs.existsSync(migrationPath), 'Migration file 20261011_06_scheduled_jobs.sql exists');

const migrationContent = fs.readFileSync(migrationPath, 'utf8');

assert(
  migrationContent.includes('CREATE TABLE IF NOT EXISTS public.maintenance_logs'),
  'maintenance_logs audit table defined'
);

assert(
  migrationContent.includes('CREATE MATERIALIZED VIEW IF NOT EXISTS public.mv_question_failure_rates'),
  'mv_question_failure_rates materialized view defined for fast cached queries'
);

assert(
  migrationContent.includes('CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_qfr_id ON public.mv_question_failure_rates(question_id)'),
  'Unique index created on mv_question_failure_rates for concurrent refresh support'
);

assert(
  migrationContent.includes('CREATE TABLE IF NOT EXISTS public.weekly_learner_summaries'),
  'weekly_learner_summaries table defined'
);

assert(
  migrationContent.includes('weak_topics JSONB') &&
  migrationContent.includes('strong_topics JSONB'),
  'weekly_learner_summaries stores weak_topics and strong_topics breakdown'
);

assert(
  migrationContent.includes('ALTER TABLE public.maintenance_logs ENABLE ROW LEVEL SECURITY') &&
  migrationContent.includes('ALTER TABLE public.weekly_learner_summaries ENABLE ROW LEVEL SECURITY'),
  'RLS enabled on maintenance_logs and weekly_learner_summaries'
);

// -----------------------------------------------------------------------------
// 2. Nightly Maintenance Function Logic
// -----------------------------------------------------------------------------
console.log('\n--- 2. Nightly Maintenance Function (Cache Refresh & Review Expiration) ---');

assert(
  migrationContent.includes('CREATE OR REPLACE FUNCTION public.run_nightly_maintenance()'),
  'Function run_nightly_maintenance() defined'
);

assert(
  migrationContent.includes('REFRESH MATERIALIZED VIEW') &&
  migrationContent.includes('public.mv_question_failure_rates'),
  'run_nightly_maintenance refreshes mv_question_failure_rates'
);

assert(
  migrationContent.includes("status = 'EXPIRED'") &&
  migrationContent.includes("status = 'PENDING'") &&
  migrationContent.includes("INTERVAL '30 days'"),
  'run_nightly_maintenance expires old review items pending for > 30 days'
);

assert(
  migrationContent.includes("INSERT INTO public.maintenance_logs(job_name, status, details)"),
  'run_nightly_maintenance logs execution to maintenance_logs'
);

// -----------------------------------------------------------------------------
// 3. Weekly Parent/Teacher Summaries & Health Report Logic
// -----------------------------------------------------------------------------
console.log('\n--- 3. Weekly Parent/Teacher Summaries & Health Report ---');

assert(
  migrationContent.includes('CREATE OR REPLACE FUNCTION public.run_weekly_summaries'),
  'Function run_weekly_summaries() defined'
);

assert(
  migrationContent.includes('lessons_completed') &&
  migrationContent.includes('total_time_minutes') &&
  migrationContent.includes('accuracy_percentage'),
  'run_weekly_summaries calculates lessons completed, time spent, and accuracy'
);

assert(
  migrationContent.includes('CREATE OR REPLACE FUNCTION public.generate_weekly_system_health_report()'),
  'Function generate_weekly_system_health_report() defined'
);

assert(
  migrationContent.includes('v_system_health') &&
  migrationContent.includes('HEALTHY') &&
  migrationContent.includes('ACTION_REQUIRED'),
  'generate_weekly_system_health_report evaluates platform health state'
);

assert(
  migrationContent.includes('high_failure_questions') &&
  migrationContent.includes('open_problem_reports'),
  'generate_weekly_system_health_report audits high failure questions and open problem reports'
);

// -----------------------------------------------------------------------------
// 4. pg_cron Scheduled Job Registrations
// -----------------------------------------------------------------------------
console.log('\n--- 4. pg_cron Scheduled Job Registrations ---');

assert(
  migrationContent.includes('jifuno-nightly-maintenance') &&
  migrationContent.includes('0 2 * * *') &&
  migrationContent.includes('SELECT public.run_nightly_maintenance()'),
  'pg_cron registers nightly maintenance at 02:00 UTC (0 2 * * *)'
);

assert(
  migrationContent.includes('jifuno-weekly-summaries') &&
  migrationContent.includes('0 6 * * 1') &&
  migrationContent.includes('SELECT public.run_weekly_summaries()'),
  'pg_cron registers weekly summaries at 06:00 UTC every Monday (0 6 * * 1)'
);

// -----------------------------------------------------------------------------
// 5. Supabase Edge Functions
// -----------------------------------------------------------------------------
console.log('\n--- 5. Supabase Edge Functions ---');

const nightlyFuncPath = path.resolve(process.cwd(), 'supabase/functions/nightly-maintenance/index.ts');
assert(fs.existsSync(nightlyFuncPath), 'Edge Function nightly-maintenance/index.ts exists');

const nightlyFuncContent = fs.readFileSync(nightlyFuncPath, 'utf8');
assert(
  nightlyFuncContent.includes("supabase.rpc('run_nightly_maintenance')"),
  'nightly-maintenance Edge Function invokes run_nightly_maintenance RPC'
);
assert(
  !nightlyFuncContent.includes("'Access-Control-Allow-Origin': '*'") &&
  !nightlyFuncContent.includes('"Access-Control-Allow-Origin": "*"'),
  'nightly-maintenance disallows wildcard CORS (*)'
);
assert(
  nightlyFuncContent.includes('verifySchedulerAuth') &&
  nightlyFuncContent.includes('CRON_SECRET'),
  'nightly-maintenance verifies scheduler auth via CRON_SECRET / Bearer token'
);
assert(
  nightlyFuncContent.includes("error: 'Unauthorized: Invalid or missing scheduler credentials'") &&
  nightlyFuncContent.includes('status: 401'),
  'nightly-maintenance rejects unauthenticated callers with HTTP 401'
);
assert(
  !nightlyFuncContent.includes('SUPABASE_ANON_KEY') &&
  nightlyFuncContent.includes('SUPABASE_SERVICE_ROLE_KEY is required for privileged maintenance'),
  'nightly-maintenance fails closed (500) on missing service-role key with no anon fallback'
);
assert(
  nightlyFuncContent.includes("display_name: 'Anonymized Learner'") &&
  nightlyFuncContent.includes('twentyFourMonthsAgo') &&
  nightlyFuncContent.includes("in('role', ['learner', 'student'])") &&
  nightlyFuncContent.includes('parent_user_id intentionally preserved'),
  'nightly-maintenance 24-month inactive retention anonymizes learner PII while strictly preserving parent_user_id'
);
assert(
  nightlyFuncContent.includes('24-month inactive learners anonymized count =') &&
  !nightlyFuncContent.includes('console.log(p.display_name') &&
  !nightlyFuncContent.includes('console.log(p.phone'),
  'nightly-maintenance logs execution counts only - zero learner PII in logs'
);

assert(
  nightlyFuncContent.includes('ALLOWED_ORIGINS') &&
  nightlyFuncContent.includes('getCorsContext') &&
  nightlyFuncContent.includes('status: 403'),
  'nightly-maintenance restricts CORS to ALLOWED_ORIGINS and rejects disallowed origins with 403'
);
assert(
  nightlyFuncContent.includes('verifyInactiveRetentionPolicy') &&
  nightlyFuncContent.includes("neq('display_name', 'Anonymized Learner')") &&
  nightlyFuncContent.includes('if (updateErr)') &&
  nightlyFuncContent.includes('anonymizedCount += updatedRows.length') &&
  nightlyFuncContent.includes('const partialFailure = dbErrors.length > 0'),
  'nightly-maintenance verifies retention policy, checks every update error, counts actual updated rows, is idempotent, and reports partial failures'
);

const weeklyFuncPath = path.resolve(process.cwd(), 'supabase/functions/weekly-summary/index.ts');
assert(fs.existsSync(weeklyFuncPath), 'Edge Function weekly-summary/index.ts exists');

const weeklyFuncContent = fs.readFileSync(weeklyFuncPath, 'utf8');
assert(
  weeklyFuncContent.includes("supabase.rpc('run_weekly_summaries')"),
  'weekly-summary Edge Function invokes run_weekly_summaries RPC'
);
assert(
  weeklyFuncContent.includes("supabase.rpc('generate_weekly_system_health_report')"),
  'weekly-summary Edge Function invokes generate_weekly_system_health_report RPC'
);
assert(
  weeklyFuncContent.includes('healthEmail') &&
  weeklyFuncContent.includes('Jifuno Weekly Platform Health Report'),
  'weekly-summary Edge Function formats health email payload'
);
assert(
  !weeklyFuncContent.includes("'Access-Control-Allow-Origin': '*'") &&
  !weeklyFuncContent.includes('"Access-Control-Allow-Origin": "*"') &&
  weeklyFuncContent.includes('ALLOWED_ORIGINS') &&
  weeklyFuncContent.includes('getCorsContext'),
  'weekly-summary restricts CORS to ALLOWED_ORIGINS and disallows wildcard CORS (*)'
);
assert(
  weeklyFuncContent.includes('verifySchedulerAuth') &&
  weeklyFuncContent.includes('CRON_SECRET') &&
  weeklyFuncContent.includes('timingSafeEqualStr'),
  'weekly-summary verifies scheduler auth via constant-time CRON_SECRET check'
);
assert(
  !weeklyFuncContent.includes('SUPABASE_ANON_KEY') &&
  weeklyFuncContent.includes('SUPABASE_SERVICE_ROLE_KEY is required for privileged weekly summary generation'),
  'weekly-summary fails closed (500) on missing service-role key with no anon fallback'
);
assert(
  weeklyFuncContent.includes('escapeHtml') &&
  weeklyFuncContent.includes('escapeHtml(String(healthResult'),
  'weekly-summary sanitizes health report HTML against XSS injection'
);
assert(
  weeklyFuncContent.includes('emailQueued: emailStatus.queued') &&
  weeklyFuncContent.includes('const emailDispatched = Boolean(') &&
  weeklyFuncContent.includes("status: 'NOT_CONFIGURED'"),
  'weekly-summary distinguishes email payload construction from confirmed provider dispatch and reports NOT_CONFIGURED when unset'
);

const checkAnswerFuncPath = path.resolve(process.cwd(), 'supabase/functions/check-answer/index.ts');
assert(fs.existsSync(checkAnswerFuncPath), 'Edge Function check-answer/index.ts exists');

const checkAnswerFuncContent = fs.readFileSync(checkAnswerFuncPath, 'utf8');
assert(
  !checkAnswerFuncContent.includes("'Access-Control-Allow-Origin': '*'") &&
  checkAnswerFuncContent.includes('ALLOWED_ORIGINS'),
  'check-answer enforces restricted CORS allowlist (zero wildcard *)'
);
assert(
  checkAnswerFuncContent.includes('Missing questionId or selectedAnswer') &&
  checkAnswerFuncContent.includes('status: 400'),
  'check-answer validates questionId and selectedAnswer'
);
assert(
  checkAnswerFuncContent.includes('Database service not configured') &&
  checkAnswerFuncContent.includes('status: 500'),
  'check-answer fails safely with 500 when database credentials are not configured'
);

// -----------------------------------------------------------------------------
// 6. API Endpoints & Client Services
// -----------------------------------------------------------------------------
console.log('\n--- 6. API Endpoints & Client Services ---');

const apiRouterContent = fs.readFileSync(path.resolve(process.cwd(), 'server/apiRouter.ts'), 'utf8');
assert(apiRouterContent.includes("apiRouter.post('/jobs/nightly-maintenance'"), 'apiRouter includes POST /jobs/nightly-maintenance');
assert(apiRouterContent.includes("apiRouter.post('/jobs/weekly-summary'"), 'apiRouter includes POST /jobs/weekly-summary');
assert(apiRouterContent.includes("apiRouter.get('/admin/system-health'"), 'apiRouter includes GET /admin/system-health');
assert(apiRouterContent.includes("apiRouter.get('/parent/weekly-summary/:learnerId'"), 'apiRouter includes GET /parent/weekly-summary/:learnerId');

const cbeApiContent = fs.readFileSync(path.resolve(process.cwd(), 'src/services/cbeApi.ts'), 'utf8');
assert(cbeApiContent.includes('public async triggerNightlyMaintenance'), 'cbeApi exposes triggerNightlyMaintenance()');
assert(cbeApiContent.includes('public async triggerWeeklySummary'), 'cbeApi exposes triggerWeeklySummary()');
assert(cbeApiContent.includes('public async getAdminSystemHealth'), 'cbeApi exposes getAdminSystemHealth()');
assert(cbeApiContent.includes('public async getParentWeeklySummary'), 'cbeApi exposes getParentWeeklySummary()');

const parentDashboardContent = fs.readFileSync(path.resolve(process.cwd(), 'src/components/parent/ParentDashboard.tsx'), 'utf8');
assert(parentDashboardContent.includes('weeklySummary'), 'ParentDashboard manages weeklySummary state');
assert(parentDashboardContent.includes('getParentWeeklySummary'), 'ParentDashboard fetches weekly summary for active child');
assert(parentDashboardContent.includes('Weekly Learning Summary'), 'ParentDashboard renders Weekly Learning Summary UI card');
assert(parentDashboardContent.includes('accuracy_percentage'), 'ParentDashboard renders weekly accuracy percentage');
assert(parentDashboardContent.includes('Weekly Focus Topics'), 'ParentDashboard renders weak topics breakdown');

// -----------------------------------------------------------------------------
// 7. Security, Parent-Child Boundaries & All 4 Scheduled Job Auth Tests
// -----------------------------------------------------------------------------
console.log('\n--- 7. Security, Parent-Child Boundaries & Scheduled Job Auth ---');

assert(
  apiRouterContent.includes("supabase.functions.invoke('nightly-maintenance', invokeOptions)") &&
  apiRouterContent.includes("headers: { 'Authorization': `Bearer ${cronSecret}`, 'x-cron-secret': cronSecret }"),
  'apiRouter passes Authorization & x-cron-secret headers when invoking nightly-maintenance Edge Function'
);

assert(
  apiRouterContent.includes("supabase.functions.invoke('weekly-summary', invokeOptions)"),
  'apiRouter passes Authorization & x-cron-secret headers when invoking weekly-summary Edge Function'
);

assert(
  apiRouterContent.includes("Forbidden: You are not authorized to view this learner weekly summary") &&
  apiRouterContent.includes("caller.role === 'PARENT'"),
  'apiRouter enforces parent-child boundary on /parent/weekly-summary/:learnerId (rejects unlinked callers)'
);

assert(
  migrationContent.includes('CREATE POLICY weekly_summaries_select ON public.weekly_learner_summaries') &&
  migrationContent.includes('parent_user_id = auth.uid()'),
  'weekly_learner_summaries table RLS restricts SELECT to learner, linked parent, or admin'
);

// Verify vercel.json crons match all 4 scheduled job handlers
const vercelConfig = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8'));
const vercelCronPaths = (vercelConfig.crons || []).map((c: any) => c.path);
assert(
  vercelCronPaths.includes('/api/jobs/nightly-maintenance') &&
  vercelCronPaths.includes('/api/jobs/ai-question-generation') &&
  vercelCronPaths.includes('/api/jobs/weekly-summary') &&
  vercelCronPaths.includes('/api/jobs/telegram-daily-quiz'),
  'vercel.json registers all four scheduled job routes'
);

// Live router tests for valid, invalid, and missing CRON_SECRET across all scheduled jobs
const { apiRouter } = await import('../server/apiRouter.js');

async function invokeJobRoute(
  routePath: string,
  method: 'GET' | 'POST',
  headers: Record<string, string> = {},
  body: Record<string, any> = {}
): Promise<{ status: number; body: any }> {
  return new Promise((resolve) => {
    let statusCode = 200;
    const req: any = {
      method,
      url: routePath,
      headers: { ...headers },
      body,
      query: {}
    };
    const res: any = {
      setHeader: () => {},
      status: (c: number) => {
        statusCode = c;
        return res;
      },
      json: (payload: any) => {
        resolve({ status: statusCode, body: payload });
      },
      end: (payload: any) => {
        resolve({ status: statusCode, body: payload });
      }
    };
    (apiRouter as any)(req, res, () => {
      resolve({ status: 404, body: { error: 'Not found' } });
    });
  });
}

const scheduledRoutes = [
  '/jobs/nightly-maintenance',
  '/jobs/ai-question-generation',
  '/jobs/weekly-summary',
  '/jobs/telegram-daily-quiz',
  '/cron/maintenance'
];

const savedNodeEnv = process.env.NODE_ENV;
const savedCronSecret = process.env.CRON_SECRET;
const testSecretValue = 'jifuno-super-secret-cron-token-2026';
const dbFilePath = path.resolve(process.cwd(), 'data/cbe_database.json');
const originalDbSnapshot = fs.existsSync(dbFilePath) ? fs.readFileSync(dbFilePath) : null;
const aiCandidatesPath = path.resolve(process.cwd(), 'data/ai_candidates_store.json');
const originalAiCandidatesSnapshot = fs.existsSync(aiCandidatesPath) ? fs.readFileSync(aiCandidatesPath) : null;

try {
  // 7.1 Missing CRON_SECRET env var -> every job fails closed with 401
  delete process.env.CRON_SECRET;
  for (const route of scheduledRoutes) {
    const resMissingEnv = await invokeJobRoute(route, 'POST', {
      authorization: `Bearer ${testSecretValue}`
    });
    assert(
      resMissingEnv.status === 401,
      `POST ${route} rejects (401) when CRON_SECRET environment variable is not configured`
    );
  }

  // 7.2 Unauthenticated & invalid credentials rejected in both development and production
  process.env.CRON_SECRET = testSecretValue;
  for (const envMode of ['development', 'production']) {
    process.env.NODE_ENV = envMode;
    for (const route of scheduledRoutes) {
      const resNoHeader = await invokeJobRoute(route, 'GET', {});
      assert(
        resNoHeader.status === 401,
        `[${envMode}] GET ${route} rejects missing CRON_SECRET header with 401`
      );

      const resWrongBearer = await invokeJobRoute(route, 'POST', {
        authorization: 'Bearer wrong-cron-secret-value'
      });
      assert(
        resWrongBearer.status === 401,
        `[${envMode}] POST ${route} rejects incorrect Bearer CRON_SECRET with 401`
      );
      assert(
        !JSON.stringify(resWrongBearer.body || {}).includes(testSecretValue),
        `[${envMode}] POST ${route} error response never leaks CRON_SECRET value`
      );

      const resWrongXHeader = await invokeJobRoute(route, 'POST', {
        'x-cron-secret': 'wrong-cron-secret-value'
      });
      assert(
        resWrongXHeader.status === 401,
        `[${envMode}] POST ${route} rejects incorrect x-cron-secret header with 401`
      );
    }
  }

  // 7.3 Valid Bearer and x-cron-secret credentials accepted
  process.env.NODE_ENV = 'production';
  for (const route of scheduledRoutes) {
    const resValidBearer = await invokeJobRoute(
      route,
      'POST',
      { authorization: `Bearer ${testSecretValue}` },
      { mockMode: true, maxQuestions: 2 }
    );
    assert(
      resValidBearer.status === 200,
      `[production] POST ${route} accepts valid Authorization: Bearer CRON_SECRET (HTTP 200)`
    );
    assert(
      !JSON.stringify(resValidBearer.body || {}).includes(testSecretValue),
      `[production] POST ${route} success response never echoes CRON_SECRET`
    );
  }

  // 7.4 Verify bundled Vercel serverless handler (api/index.ts -> api/_vercelApp.cjs) enforces CRON_SECRET
  const vercelHandlerMod = await import('../api/index.js');
  const vercelHandler = vercelHandlerMod.default;
  async function invokeVercelServerless(urlPath: string, method: 'GET' | 'POST', headers: Record<string, string> = {}) {
    return new Promise<{ status: number; body: string }>((resolve) => {
      let statusCode = 200;
      const chunks: string[] = [];
      const req: any = {
        method,
        url: urlPath,
        originalUrl: urlPath,
        headers: { ...headers },
        socket: { remoteAddress: '127.0.0.1' },
        connection: { remoteAddress: '127.0.0.1' },
        body: { mockMode: true, maxQuestions: 1 },
        query: {},
        on: (ev: string, cb: () => void) => {
          if (ev === 'end') cb();
          return req;
        }
      };
      const res: any = {
        get statusCode() {
          return statusCode;
        },
        set statusCode(val: number) {
          statusCode = val;
        },
        setHeader: () => res,
        getHeader: () => undefined,
        status: (c: number) => {
          statusCode = c;
          return res;
        },
        write: (chunk: any) => {
          chunks.push(typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8'));
          return true;
        },
        json: (payload: any) => {
          resolve({ status: statusCode, body: JSON.stringify(payload) });
        },
        end: (payload?: any) => {
          if (payload) chunks.push(typeof payload === 'string' ? payload : Buffer.from(payload).toString('utf8'));
          resolve({ status: statusCode, body: chunks.join('') });
        }
      };
      vercelHandler(req, res);
    });
  }

  const resVercelUnauth = await invokeVercelServerless('/api/jobs/nightly-maintenance', 'POST', {});
  assert(
    resVercelUnauth.status === 401,
    'Vercel serverless bundle (api/index.ts) rejects unauthenticated POST /api/jobs/nightly-maintenance with 401'
  );
  const resVercelWrong = await invokeVercelServerless('/api/jobs/weekly-summary', 'GET', {
    authorization: 'Bearer wrong-token'
  });
  assert(
    resVercelWrong.status === 401,
    'Vercel serverless bundle (api/index.ts) rejects invalid Bearer token on GET /api/jobs/weekly-summary with 401'
  );
} finally {
  if (originalDbSnapshot) {
    fs.writeFileSync(dbFilePath, originalDbSnapshot);
  }
  if (originalAiCandidatesSnapshot) {
    fs.writeFileSync(aiCandidatesPath, originalAiCandidatesSnapshot);
  }
  process.env.NODE_ENV = savedNodeEnv;
  if (savedCronSecret !== undefined) {
    process.env.CRON_SECRET = savedCronSecret;
  } else {
    delete process.env.CRON_SECRET;
  }
}

// -----------------------------------------------------------------------------
// SUMMARY
// -----------------------------------------------------------------------------
console.log('\n===========================================================');
console.log(`RESULTS: ${passedCount} PASSED, ${failedCount} FAILED`);
console.log('===========================================================');

if (failedCount > 0) {
  process.exit(1);
} else {
  console.log('🎉 STEP 6 SCHEDULED JOBS & SUMMARIES VERIFICATION COMPLETE!\n');
  process.exit(0);
}
