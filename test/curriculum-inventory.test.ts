import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { curriculumInventoryService } from '../server/curriculumInventoryService.js';

let passed = 0;
let failed = 0;

function runTest(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`  FAIL  ${name}\n        ${err?.stack || err}`);
  }
}

console.log('\n=== Phase 1: Grades 1–9 Curriculum Inventory & Acquisition Queue Tests ===');

runTest('1. Inventory covers all 9 grades (grade-1 through grade-9)', () => {
  const inv = curriculumInventoryService.getInventory();
  assert.ok(inv.total_records >= 900);
  for (let g = 1; g <= 9; g++) {
    const gid = `grade-${g}`;
    assert.ok(inv.grade_summary[gid], `Missing grade summary for ${gid}`);
    assert.ok(inv.grade_summary[gid].total_records > 0, `Empty inventory for ${gid}`);
  }
});

runTest('2. Every inventory record preserves all required provenance & licensing fields', () => {
  const inv = curriculumInventoryService.getInventory();
  for (const r of inv.records) {
    assert.ok(r.id);
    assert.ok(r.grade_id);
    assert.ok(r.learning_area_code);
    assert.ok(r.learning_area_name);
    assert.ok(r.source_title);
    assert.ok(r.source_url_or_doc_id);
    assert.ok('source_page_number' in r);
    assert.ok(r.source_version);
    assert.ok(r.verification_status);
    assert.ok(r.acquisition_method);
    assert.ok(r.licensing_and_permitted_use);
  }
});

runTest('3. Zero unofficial or OER sources are ever marked KICD_VERIFIED', () => {
  const inv = curriculumInventoryService.getInventory();
  const kicdVerified = inv.records.filter(r => r.verification_status === 'KICD_VERIFIED');
  assert.ok(kicdVerified.length >= 115, `Expected Grade 7 Math KICD_VERIFIED outcomes (>=115), got ${kicdVerified.length}`);
  for (const v of kicdVerified) {
    assert.ok(
      v.source_url_or_doc_id.includes('KICD-') || v.source_url_or_doc_id.includes('kicd.ac.ke') || v.source_title.includes('KICD'),
      `KICD_VERIFIED record ${v.id} missing official KICD source`
    );
    assert.ok(v.specific_learning_outcome, `KICD_VERIFIED record ${v.id} missing specific_learning_outcome`);
  }

  const oerRecords = inv.records.filter(r => r.verification_status === 'OER_SCOPE_ONLY');
  assert.ok(oerRecords.length > 0);
  for (const oer of oerRecords) {
    assert.ok(oer.licensing_and_permitted_use.includes('NOT officially KICD-verified'));
    assert.equal(oer.specific_learning_outcome, null, `OER_SCOPE_ONLY record ${oer.id} must never carry fabricated KICD outcome text`);
  }
});

runTest('4. Acquisition queue tracks Grade 9 missing CRE and HTTP 404 Arabic', () => {
  const q = curriculumInventoryService.getAcquisitionQueue();
  assert.ok(q.total_items >= 200);
  assert.ok(q.high_priority_count > 0);
  const g9MissingCodes = q.grade_9_missing_or_broken.map(i => `${i.learning_area_code}:${i.blocker_status}`);
  assert.ok(g9MissingCodes.includes('CRE:MISSING_FROM_KICD_G9_PORTAL'));
  assert.ok(g9MissingCodes.includes('ARAB:FAILED_HTTP_404'));
});

runTest('5. SQL migration enforces KICD_VERIFIED official-source constraint and RLS', () => {
  const sqlPath = path.resolve(
    process.cwd(),
    'supabase',
    'migrations',
    '20261126000002_curriculum_inventory_and_acquisition_queue.sql'
  );
  const sql = fs.readFileSync(sqlPath, 'utf-8');
  assert.ok(sql.includes('chk_kicd_verified_requires_official_source'));
  assert.ok(sql.includes('curriculum_inventory_records'));
  assert.ok(sql.includes('curriculum_acquisition_queue'));
  assert.ok(sql.includes('ENABLE ROW LEVEL SECURITY'));
});

console.log(`\nResult: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
