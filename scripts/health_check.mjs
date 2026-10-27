#!/usr/bin/env node
/**
 * Jifuno health & drift check (zero dependencies, Node 18+).
 *
 *   node scripts/health_check.mjs               static checks only (repo vs repo)
 *   node scripts/health_check.mjs --live        + compare against the live Supabase project and site
 *   node scripts/health_check.mjs --update-baseline   accept the current static gaps as "known"
 *
 * Static checks (no secrets needed)
 *   S1  every table/view used via .from('x') exists in a migration (or is in the known-gaps baseline)
 *   S2  every RPC used via .rpc('x') exists in a migration (or is in the baseline)
 *
 * Live checks (--live; only ever sends GET/HEAD requests, nothing is written)
 *   L1  tables/views/functions the repo expects actually exist in Supabase
 *   L2  at least one profile has role = 'admin' (otherwise is_admin() denies everybody)
 *   L3  SITE_URL serves the app, and /api answers without a 5xx
 *
 * Env for --live:  SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY   (optional: SITE_URL)
 * Writes health-report.md (used as the body of the GitHub issue on failure).
 * Exit code: 0 = OK (warnings allowed), 1 = at least one failure.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const args = new Set(process.argv.slice(2));
const LIVE = args.has('--live');
const UPDATE_BASELINE = args.has('--update-baseline');
const BASELINE_FILE = path.join(ROOT, 'scripts', 'health_known_gaps.json');

const results = []; // { level: 'ok' | 'warn' | 'fail', check, detail }
const add = (level, check, detail) => results.push({ level, check, detail });

// ---------------------------------------------------------------- helpers
function walk(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, exts, out);
    else if (exts.some(e => entry.name.endsWith(e))) out.push(full);
  }
  return out;
}
const read = f => fs.readFileSync(f, 'utf8');
const uniq = a => [...new Set(a)].sort();

function matchAll(text, re, group = 1) {
  const found = [];
  for (const m of text.matchAll(re)) found.push(m[group]);
  return found;
}

// ---------------------------------------------------------------- what migrations define
const migrationFiles = walk(path.join(ROOT, 'supabase', 'migrations'), ['.sql']).filter(
  f => !f.endsWith('combined_all_migrations.sql')
);
const sql = migrationFiles.map(read).join('\n');

const SQL_KEYWORDS = new Set(['if', 'not', 'exists', 'or', 'replace', 'temp', 'temporary', 'unlogged']);

const definedRelations = new Set(
  [
    ...matchAll(sql, /create\s+(?:unlogged\s+|temp(?:orary)?\s+)?table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?"?([a-z_][a-z0-9_]*)"?/gi),
    ...matchAll(sql, /create\s+(?:or\s+replace\s+)?(?:materialized\s+)?view\s+(?:if\s+not\s+exists\s+)?(?:public\.)?"?([a-z_][a-z0-9_]*)"?/gi)
  ]
    .map(s => s.toLowerCase())
    .filter(s => !SQL_KEYWORDS.has(s))
);
const definedFunctions = new Set(
  matchAll(sql, /create\s+(?:or\s+replace\s+)?function\s+(?:public\.)?"?([a-z_][a-z0-9_]*)"?/gi)
    .map(s => s.toLowerCase())
    .filter(s => !SQL_KEYWORDS.has(s))
);

// ---------------------------------------------------------------- what the code expects
const codeFiles = [
  ...walk(path.join(ROOT, 'src'), ['.ts', '.tsx']),
  ...walk(path.join(ROOT, 'server'), ['.ts']),
  path.join(ROOT, 'server.ts')
].filter(f => fs.existsSync(f) && !/\.test\.|\/test\//.test(f));
const code = codeFiles.map(read).join('\n');

const usedRelations = uniq(matchAll(code, /\.from\(\s*['"]([a-z_][a-z0-9_]*)['"]\s*\)/g));
const usedFunctions = uniq(matchAll(code, /\.rpc\(\s*['"]([a-z_][a-z0-9_]*)['"]/g));

// ---------------------------------------------------------------- baseline of known gaps
let baseline = { relations: [], functions: [] };
if (fs.existsSync(BASELINE_FILE)) {
  try {
    baseline = JSON.parse(read(BASELINE_FILE));
  } catch {
    add('warn', 'baseline', `${path.basename(BASELINE_FILE)} is not valid JSON; ignoring it`);
  }
}

const missingRelations = usedRelations.filter(r => !definedRelations.has(r));
const missingFunctions = usedFunctions.filter(f => !definedFunctions.has(f));

if (UPDATE_BASELINE) {
  fs.writeFileSync(
    BASELINE_FILE,
    JSON.stringify(
      {
        _note:
          'Tables/functions the code uses that no migration creates. They may exist in the live DB (created by hand). ' +
          'Fix by adding a migration, then remove the entry. New gaps (not listed here) fail CI.',
        relations: missingRelations,
        functions: missingFunctions
      },
      null,
      2
    ) + '\n'
  );
  console.log(`Baseline written: ${missingRelations.length} relations, ${missingFunctions.length} functions`);
  process.exit(0);
}

const known = { relations: new Set(baseline.relations || []), functions: new Set(baseline.functions || []) };
const newRel = missingRelations.filter(r => !known.relations.has(r));
const newFn = missingFunctions.filter(f => !known.functions.has(f));
const staleRel = [...known.relations].filter(r => definedRelations.has(r) || !usedRelations.includes(r));
const staleFn = [...known.functions].filter(f => definedFunctions.has(f) || !usedFunctions.includes(f));

newRel.length
  ? add('fail', 'S1 tables used by code but not created by any migration (NEW)', newRel.join(', '))
  : add('ok', 'S1 code → migrations (tables/views)', `${usedRelations.length} referenced, no new gaps`);
newFn.length
  ? add('fail', 'S2 RPCs used by code but not created by any migration (NEW)', newFn.join(', '))
  : add('ok', 'S2 code → migrations (RPCs)', `${usedFunctions.length} referenced, no new gaps`);

const knownRel = missingRelations.filter(r => known.relations.has(r));
const knownFn = missingFunctions.filter(f => known.functions.has(f));
if (knownRel.length || knownFn.length) {
  add(
    'warn',
    'Known gaps still open (add a migration for each)',
    [knownRel.length ? `tables: ${knownRel.join(', ')}` : '', knownFn.length ? `functions: ${knownFn.join(', ')}` : '']
      .filter(Boolean)
      .join(' | ')
  );
}
if (staleRel.length || staleFn.length) {
  add('warn', 'Baseline has resolved entries; remove them from scripts/health_known_gaps.json', [...staleRel, ...staleFn].join(', '));
}

// ---------------------------------------------------------------- live checks
async function timedFetch(url, init = {}, timeoutMs = 10000) {
  const started = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    return { res, ms: Date.now() - started };
  } finally {
    clearTimeout(timer);
  }
}

async function liveChecks() {
  const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const SITE_URL = (process.env.SITE_URL || '').replace(/\/+$/, '');

  // ---- Supabase
  if (!SUPABASE_URL || !KEY) {
    add('fail', 'L1 live schema check', 'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY secrets are not set in GitHub');
  } else {
    const headers = { apikey: KEY, Authorization: `Bearer ${KEY}` };
    try {
      const { res, ms } = await timedFetch(`${SUPABASE_URL}/rest/v1/`, { headers });
      if (!res.ok) {
        add('fail', 'L1 live schema check', `Supabase REST root returned HTTP ${res.status}`);
      } else {
        const spec = await res.json();
        const paths = Object.keys(spec.paths || {});
        const IGNORED_LIVE_RELATIONS = new Set(['', '_supabase_migrations']);
        const liveRelations = new Set(
          paths
            .filter(p => !p.startsWith('/rpc/'))
            .map(p => p.slice(1).toLowerCase())
            .filter(r => !IGNORED_LIVE_RELATIONS.has(r))
        );
        const liveFunctions = new Set(paths.filter(p => p.startsWith('/rpc/')).map(p => p.slice(5).toLowerCase()));

        const needRel = uniq([...definedRelations, ...usedRelations]);
        // Trigger functions are not exposed over REST, so only compare functions the code actually calls
        const callable = usedFunctions;

        const missRel = needRel.filter(r => !liveRelations.has(r));
        const missFn = callable.filter(f => !liveFunctions.has(f));

        missRel.length
          ? add('fail', 'L1 tables/views missing in live Supabase', missRel.join(', '))
          : add('ok', 'L1 tables/views', `${needRel.length} expected, all present (${ms}ms)`);
        missFn.length
          ? add('fail', 'L1 RPC functions missing in live Supabase', missFn.join(', '))
          : add('ok', 'L1 RPC functions', `${callable.length} called by code, all present`);

        const extra = [...liveRelations].filter(r => !needRel.includes(r));
        if (extra.length) add('warn', 'Live tables/views not in migrations or code (possible drift)', extra.join(', '));
      }
    } catch (err) {
      add('fail', 'L1 live schema check', `Could not reach Supabase: ${err.message}`);
    }

    // ---- L2: is_admin() relies on profiles.role = 'admin'
    try {
      const { res } = await timedFetch(`${SUPABASE_URL}/rest/v1/profiles?select=id&role=eq.admin&limit=1`, {
        headers: { ...headers, Prefer: 'count=exact', Range: '0-0' }
      });
      const total = Number((res.headers.get('content-range') || '').split('/')[1]);
      if (!res.ok && res.status !== 206) {
        add('fail', 'L2 admin account', `profiles query returned HTTP ${res.status}`);
      } else if (!Number.isNaN(total) && total === 0) {
        add(
          'fail',
          'L2 admin account',
          "No profile has role = 'admin', so is_admin() denies everyone and every admin RPC returns 42501 (\"You don't have access\")."
        );
      } else {
        add('ok', 'L2 admin account', `${Number.isNaN(total) ? 'at least 1' : total} admin profile(s)`);
      }
    } catch (err) {
      add('fail', 'L2 admin account', `Could not query profiles: ${err.message}`);
    }
  }

  // ---- Site
  if (!SITE_URL) {
    add('warn', 'L3 site check', 'SITE_URL repository variable is not set; skipped');
  } else {
    try {
      const { res, ms } = await timedFetch(SITE_URL + '/');
      const body = await res.text();
      if (res.status !== 200) add('fail', 'L3 site', `${SITE_URL}/ returned HTTP ${res.status}`);
      else if (!/id=["']root["']/.test(body)) add('fail', 'L3 site', `${SITE_URL}/ loaded but does not contain the app root`);
      else add(ms > 3000 ? 'warn' : 'ok', 'L3 site', `home page OK in ${ms}ms`);
    } catch (err) {
      add('fail', 'L3 site', `${SITE_URL}/ unreachable: ${err.message}`);
    }
    try {
      const { res, ms } = await timedFetch(SITE_URL + '/api/auth/me');
      if (res.status >= 500) add('fail', 'L3 api', `${SITE_URL}/api/auth/me returned HTTP ${res.status}`);
      else add(ms > 3000 ? 'warn' : 'ok', 'L3 api', `answered HTTP ${res.status} in ${ms}ms (401/403 is fine here)`);
    } catch (err) {
      add('fail', 'L3 api', `${SITE_URL}/api unreachable: ${err.message}`);
    }
  }
}

if (LIVE) await liveChecks();

// ---------------------------------------------------------------- report
const icon = { ok: '✅', warn: '⚠️', fail: '❌' };
const failures = results.filter(r => r.level === 'fail');
const lines = [
  `# Jifuno health check: ${failures.length ? 'FAILING' : 'passing'}`,
  '',
  `_${new Date().toISOString()} · ${LIVE ? 'static + live' : 'static only'}_`,
  '',
  ...results.map(r => `- ${icon[r.level]} **${r.check}**: ${r.detail}`),
  ''
];
fs.writeFileSync('health-report.md', lines.join('\n'));
console.log(lines.join('\n'));
process.exit(failures.length ? 1 : 0);
