import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_ADMIN_ROLES_COLUMNS = new Set([
  'user_id',
  'role',
  'created_by',
  'created_at'
]);

const SCAN_ROOTS = ['src', 'server', 'supabase/functions'];
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.mjs', '.cjs']);

function walkFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (SOURCE_EXTENSIONS.has(path.extname(entry.name))) {
      out.push(full);
    }
  }
  return out;
}

interface ColumnViolation {
  file: string;
  line: number;
  clause: string;
  column: string;
}

/**
 * Parses all `.from('admin_roles')` query chains in a source file and returns
 * any column referenced outside ALLOWED_ADMIN_ROLES_COLUMNS.
 */
export function findInvalidAdminRolesColumns(source: string, fileLabel: string): {
  queryCount: number;
  violations: ColumnViolation[];
} {
  const violations: ColumnViolation[] = [];
  const fromRegex = /\.from\(\s*['"`]admin_roles['"`]\s*\)/g;
  let match: RegExpExecArray | null;
  let queryCount = 0;

  while ((match = fromRegex.exec(source)) !== null) {
    queryCount++;
    const startIdx = match.index;
    const lineNum = source.slice(0, startIdx).split('\n').length;

    // Extract the chained Supabase query up to the terminating `;` or next `.from(`
    let endIdx = source.indexOf(';', startIdx + match[0].length);
    const nextFromIdx = source.indexOf('.from(', startIdx + match[0].length);
    if (endIdx === -1 || (nextFromIdx !== -1 && nextFromIdx < endIdx)) {
      endIdx = nextFromIdx !== -1 ? nextFromIdx : Math.min(source.length, startIdx + 600);
    }
    const chain = source.slice(startIdx, endIdx);

    // 1. Check .select('col1, col2, ...')
    const selectRegex = /\.select\(\s*['"`]([^'"`]+)['"`]/g;
    let sel: RegExpExecArray | null;
    while ((sel = selectRegex.exec(chain)) !== null) {
      const cols = sel[1]
        .split(',')
        .map(c => c.trim())
        .filter(Boolean);
      for (const rawCol of cols) {
        // Strip alias (e.g. `alias:column` or `column as alias`) and cast (`::text`)
        const colName = rawCol
          .split(':')
          .pop()!
          .split(/\s+as\s+/i)[0]
          .split('::')[0]
          .trim();
        if (!ALLOWED_ADMIN_ROLES_COLUMNS.has(colName)) {
          violations.push({ file: fileLabel, line: lineNum, clause: 'select', column: colName });
        }
      }
    }

    // 2. Check filter / order clauses: .eq/.neq/.in/.is/.gt/.gte/.lt/.lte/.order('col', ...)
    const filterRegex = /\.(?:eq|neq|in|is|gt|gte|lt|lte|order)\(\s*['"`]([a-zA-Z0-9_]+)['"`]/g;
    let flt: RegExpExecArray | null;
    while ((flt = filterRegex.exec(chain)) !== null) {
      const colName = flt[1].trim();
      if (!ALLOWED_ADMIN_ROLES_COLUMNS.has(colName)) {
        violations.push({ file: fileLabel, line: lineNum, clause: 'filter/order', column: colName });
      }
    }

    // 3. Check .insert({ ... }) / .update({ ... }) / .upsert({ ... }) object literal keys
    const writeRegex = /\.(?:insert|update|upsert)\(\s*(?:\[\s*)?\{([^}]*)\}/g;
    let wrt: RegExpExecArray | null;
    while ((wrt = writeRegex.exec(chain)) !== null) {
      const body = wrt[1];
      const keyRegex = /(?:^|,)\s*['"`]?([a-zA-Z_][a-zA-Z0-9_]*)['"`]?\s*:/g;
      let k: RegExpExecArray | null;
      while ((k = keyRegex.exec(body)) !== null) {
        const colName = k[1].trim();
        if (!ALLOWED_ADMIN_ROLES_COLUMNS.has(colName)) {
          violations.push({ file: fileLabel, line: lineNum, clause: 'insert/update/upsert', column: colName });
        }
      }
    }
  }

  return { queryCount, violations };
}

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`  [FAIL] ${name}:`, err?.message || err);
    failed++;
  }
}

console.log('===========================================================');
console.log('PRODUCTION admin_roles COLUMN GUARD TEST SUITE');
console.log('Allowed columns: user_id, role, created_by, created_at');
console.log('===========================================================\n');

const rootDir = process.cwd();

test('Guard parser rejects invalid select/filter/write columns on admin_roles', () => {
  const badSample = `
    supabase.from('admin_roles').select('id, user_id, role, permissions, is_active, updated_at').eq('user_id', uid);
    supabase.from('admin_roles').select('user_id, role, granted_by, created_at');
    supabase.from('admin_roles').update({ role: 'admin', granted_by: uid }).eq('is_active', true);
  `;
  const res = findInvalidAdminRolesColumns(badSample, 'synthetic.ts');
  assert.strictEqual(res.queryCount, 3);
  const badCols = res.violations.map(v => v.column).sort();
  assert.deepStrictEqual(
    badCols,
    ['granted_by', 'granted_by', 'id', 'is_active', 'is_active', 'permissions', 'updated_at'],
    `Unexpected violations detected: ${JSON.stringify(badCols)}`
  );
});

test('Zero queries on admin_roles across src/, server/, and supabase/functions/ reference disallowed columns', () => {
  const files = SCAN_ROOTS.flatMap(rel => walkFiles(path.join(rootDir, rel)));
  let totalQueries = 0;
  const allViolations: ColumnViolation[] = [];

  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8');
    if (!src.includes('admin_roles')) continue;
    const relPath = path.relative(rootDir, file);
    const { queryCount, violations } = findInvalidAdminRolesColumns(src, relPath);
    totalQueries += queryCount;
    allViolations.push(...violations);
  }

  assert.ok(totalQueries >= 3, `Expected at least 3 admin_roles queries in codebase, found ${totalQueries}`);
  assert.strictEqual(
    allViolations.length,
    0,
    `Found disallowed admin_roles column reference(s):\n${allViolations
      .map(v => `  - ${v.file}:${v.line} [${v.clause}] -> "${v.column}"`)
      .join('\n')}`
  );
});

test('adminService.getAdminRoles() selects only user_id, role, created_by, created_at and preserves fallback permissions', () => {
  const src = fs.readFileSync(path.join(rootDir, 'src', 'services', 'adminService.ts'), 'utf8');
  assert.ok(
    src.includes(".select('user_id, role, created_by, created_at')"),
    'getAdminRoles / listAdminRoles must select user_id, role, created_by, created_at'
  );
  assert.ok(
    !src.includes('granted_by'),
    'adminService.ts must not reference nonexistent column granted_by'
  );
  assert.ok(
    src.includes("['overview', 'content', 'analytics', 'reports', 'users', 'payments', 'game_settings', 'notifications', 'roles_audit']"),
    'getAdminRoles must preserve the fallback permissions list when permissions is undefined'
  );
});

console.log('\n===========================================================');
console.log(`RESULTS: ${passed} passed, ${failed} failed, ${passed + failed} total`);
console.log('===========================================================');
if (failed > 0) process.exit(1);
