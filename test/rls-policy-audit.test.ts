import fs from 'fs';
import path from 'path';

let passed = 0;
let failed = 0;

function assert(cond: boolean, msg: string) {
  if (cond) {
    console.log(`  ✅ [PASS] ${msg}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${msg}`);
    failed++;
  }
}

console.log('===========================================================');
console.log('🔐 SUPABASE RLS MIGRATION & POLICY INVARIANT AUDIT');
console.log('===========================================================');

const root = process.cwd();
const migrationPath = path.join(root, 'supabase', 'migrations', '20261203000001_harden_anon_insert_rls.sql');
const rollbackPath = path.join(root, 'supabase', 'migrations', 'rollbacks', '20261203000001_harden_anon_insert_rls_rollback.sql');

assert(fs.existsSync(migrationPath), 'Hardening migration 20261203000001_harden_anon_insert_rls.sql exists');
assert(fs.existsSync(rollbackPath), 'Matching rollback 20261203000001_harden_anon_insert_rls_rollback.sql exists');

const sql = fs.readFileSync(migrationPath, 'utf8');
const rollbackSql = fs.readFileSync(rollbackPath, 'utf8');
const sqlNoComments = sql.replace(/--.*$/gm, '');
const rollbackNoComments = rollbackSql.replace(/--.*$/gm, '');

assert(/\bBEGIN\s*;/i.test(sqlNoComments) && /\bCOMMIT\s*;/i.test(sqlNoComments), 'Migration is wrapped in BEGIN ... COMMIT transaction');
assert(/\bBEGIN\s*;/i.test(rollbackNoComments) && /\bCOMMIT\s*;/i.test(rollbackNoComments), 'Rollback is wrapped in BEGIN ... COMMIT transaction');
assert(!/\bDROP\s+TABLE\b/i.test(sqlNoComments), 'Migration contains zero DROP TABLE statements');
assert(!/\bTRUNCATE\b/i.test(sqlNoComments), 'Migration contains zero TRUNCATE statements');
assert(!/\bDELETE\s+FROM\b/i.test(sqlNoComments), 'Migration contains zero DELETE FROM statements');

// Ensure SELECT, INSERT, and UPDATE (with WITH CHECK) policies accept student-<uid>
for (const policyName of [
  'attempts_select', 'attempts_insert',
  'lesson_progress_select', 'lesson_progress_insert', 'lesson_progress_update',
  'review_queue_select', 'review_queue_insert', 'review_queue_update',
  'skill_mastery_select', 'skill_mastery_insert', 'skill_mastery_update'
]) {
  const regex = new RegExp(`CREATE\\s+POLICY\\s+${policyName}[\\s\\S]*?TO\\s+authenticated[\\s\\S]*?student-`, 'i');
  assert(regex.test(sqlNoComments), `Policy ${policyName} is restricted TO authenticated and accepts student-<uid>`);
}

for (const updatePolicy of ['lesson_progress_update', 'review_queue_update', 'skill_mastery_update']) {
  const regex = new RegExp(`CREATE\\s+POLICY\\s+${updatePolicy}[\\s\\S]*?USING[\\s\\S]*?WITH\\s+CHECK[\\s\\S]*?student-`, 'i');
  assert(regex.test(sqlNoComments), `Update policy ${updatePolicy} enforces both USING and WITH CHECK with student-<uid>`);
}

assert(
  /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.is_parent_of_learner[\s\S]*?'student-'\s*\|\|\s*id::text/i.test(sqlNoComments),
  'is_parent_of_learner matches both <uid> and student-<uid>'
);

// Ensure reports_insert_learner restricts anon to anonymous-learner / anon-* / guest-*
assert(
  /CREATE\s+POLICY\s+reports_insert_learner[\s\S]*?learner_id\s*=\s*'anonymous-learner'[\s\S]*?anon-%[\s\S]*?guest-%/i.test(sqlNoComments),
  'Policy reports_insert_learner restricts anon callers to anonymous-learner / anon-* / guest-* IDs'
);

// Ensure this migration never introduces permissive UPDATE/ALL on privileged tables
assert(!/ON\s+(?:public\.)?learner_stats\b/i.test(sqlNoComments), 'Migration does not weaken learner_stats policies');
assert(!/ON\s+(?:public\.)?subscriptions\b/i.test(sqlNoComments), 'Migration does not weaken subscriptions policies');
assert(!/ON\s+(?:public\.)?admin_roles\b/i.test(sqlNoComments), 'Migration does not weaken admin_roles policies');

console.log(`\n===========================================================`);
console.log(`RLS Policy Audit: ${passed} passed, ${failed} failed`);
console.log(`===========================================================`);
process.exit(failed > 0 ? 1 : 0);
