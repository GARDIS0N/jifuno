/**
 * Phase H.5 — Grades 1–9 Curriculum Completion & Staging Validation Suite
 *
 * Validates:
 *  1. All 9 grades (grade-1 through grade-9) exist with their applicable learning areas.
 *  2. Every learning area (except explicitly documented missing/broken KICD docs & SNE shells)
 *     has valid strands and sub-strands with zero duplicate IDs or broken hierarchy.
 *  3. Grade 7 Mathematics has 100% KICD_VERIFIED coverage (5 strands, 18 sub-strands, 115 outcomes).
 *  4. Source provenance is retained on every record and zero OER/blueprint records claim KICD_VERIFIED.
 *  5. Missing/broken sources (Grade 9 CRE, Grade 9 Arabic HTTP 404) are explicitly tracked.
 *  6. Live staging PostgreSQL (`hmbpethyexejjvvizqpo`) contains the complete registered Grades 1–9
 *     curriculum inventory + acquisition queue, while the 18 Grade 7 Math pilot lessons remain
 *     untouched in PENDING_ADMIN_REVIEW with 0 learner/anon visibility.
 */

import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { curriculumInventoryService } from '../server/curriculumInventoryService.js';
import { curriculumFactoryDashboardService } from '../server/curriculumFactoryDashboardService.js';
import {
  PostgresCurriculumInventoryRepository,
  PostgresLearnerPublishedRepository
} from '../server/postgresGovernanceRepository.js';

const FORBIDDEN_PROD_REF = 'gvddvgscydjzpqffwxrn';
const EXPECTED_STAGING_REF = 'hmbpethyexejjvvizqpo';

function loadStagingEnv(): { url: string; anonKey: string; serviceKey: string } {
  const envFile = path.resolve(process.cwd(), '.env.staging.local');
  const vars: Record<string, string> = {};
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf-8').split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith('#') || !t.includes('=')) continue;
      const idx = t.indexOf('=');
      vars[t.slice(0, idx).trim()] = t.slice(idx + 1).trim();
    }
  }
  return {
    url: (process.env.STAGING_SUPABASE_URL || vars.STAGING_SUPABASE_URL || '').trim(),
    anonKey: (process.env.STAGING_SUPABASE_ANON_KEY || vars.STAGING_SUPABASE_ANON_KEY || '').trim(),
    serviceKey: (process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY || vars.STAGING_SUPABASE_SERVICE_ROLE_KEY || '').trim()
  };
}

let passed = 0;
let failed = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`  FAIL  ${name}\n        ${err?.stack || err}`);
  }
}

async function main() {
  console.log('\n=== Phase H.5: Grades 1–9 Curriculum Completion & Staging Validation ===');

  const inv = curriculumInventoryService.getInventory();
  const queue = curriculumInventoryService.getAcquisitionQueue();

  await runTest('1. All 9 grades (grade-1..grade-9) exist with expected Regular learning areas and zero duplicate IDs', () => {
    const expectedMinLAs: Record<string, number> = {
      'grade-1': 9, 'grade-2': 9, 'grade-3': 8,
      'grade-4': 10, 'grade-5': 10, 'grade-6': 10,
      'grade-7': 16, 'grade-8': 16, 'grade-9': 16
    };
    const seenIds = new Set<string>();
    for (const r of inv.records) {
      assert.ok(!seenIds.has(r.id), `Duplicate inventory ID: ${r.id}`);
      seenIds.add(r.id);
      assert.match(r.grade_id, /^grade-[1-9]$/);
    }
    for (const [gid, minCount] of Object.entries(expectedMinLAs)) {
      const regularLAs = new Set(
        inv.records.filter(r => r.grade_id === gid && r.track === 'REGULAR').map(r => r.learning_area_code)
      );
      assert.ok(regularLAs.size >= minCount, `${gid}: expected >=${minCount} Regular LAs, got ${regularLAs.size}`);
    }
  });

  await runTest('2. Grade 7 Mathematics has 100% KICD_VERIFIED coverage (5 strands, 18 sub-strands, 115 outcomes)', () => {
    const g7Math = inv.records.filter(r => r.grade_id === 'grade-7' && r.learning_area_code === 'MATH' && r.track === 'REGULAR');
    assert.equal(g7Math.length, 115);
    assert.equal(new Set(g7Math.map(r => r.strand_code)).size, 5);
    assert.equal(new Set(g7Math.map(r => r.sub_strand_code)).size, 18);
    for (const r of g7Math) {
      assert.equal(r.verification_status, 'KICD_VERIFIED');
      assert.ok(r.specific_learning_outcome && r.source_page_number);
    }
  });

  await runTest('3. Every Grade 1-9 Regular learning area (except Grade 9 CRE/ARAB blockers) has strands & sub-strands', () => {
    const allowedUnextracted = new Set(['grade-9::CRE', 'grade-9::ARAB']);
    const byGradeLa = new Map<string, typeof inv.records>();
    for (const r of inv.records) {
      if (r.track !== 'REGULAR') continue;
      const key = `${r.grade_id}::${r.learning_area_code}`;
      const list = byGradeLa.get(key) || [];
      list.push(r);
      byGradeLa.set(key, list);
    }
    for (const [key, list] of byGradeLa.entries()) {
      if (allowedUnextracted.has(key)) {
        assert.equal(list[0].verification_status, 'UNVERIFIED');
        continue;
      }
      const strands = new Set(list.map(r => r.strand_title).filter(Boolean));
      const subStrands = new Set(list.map(r => r.sub_strand_title).filter(Boolean));
      assert.ok(strands.size >= 1, `${key} missing strands`);
      assert.ok(subStrands.size >= 1, `${key} missing sub-strands`);
    }
  });

  await runTest('4. Strict source provenance integrity: zero OER/blueprint records claim KICD_VERIFIED or fabricate official outcomes', () => {
    for (const r of inv.records) {
      assert.ok(r.source_title && r.source_url_or_doc_id && r.source_version && r.acquisition_method);
      if (r.verification_status === 'OER_SCOPE_ONLY') {
        assert.equal(r.specific_learning_outcome, null, `Fabricated outcome on ${r.id}`);
        assert.ok(r.licensing_and_permitted_use.includes('NOT officially KICD-verified'));
      }
    }
  });

  await runTest('5. Explorer hierarchy builds cleanly for all 9 grades (Grade -> Learning Area -> Strand -> Sub-Strand)', () => {
    const dash = curriculumFactoryDashboardService.getDashboard();
    assert.equal(dash.explorer.length, 9);
    for (let g = 1; g <= 9; g++) {
      const node = dash.explorer.find(x => x.gradeId === `grade-${g}`);
      assert.ok(node, `Explorer missing grade-${g}`);
      assert.ok(node!.learningAreas.length >= 8);
    }
  });

  const stagingEnv = loadStagingEnv();
  if (stagingEnv.url && stagingEnv.anonKey && stagingEnv.serviceKey) {
    await runTest('6. LIVE STAGING (hmbpethyexejjvvizqpo): 1,366 inventory + 212 queue registered; 18 Grade 7 Math lessons untouched & 0 learner leaks', async () => {
      assert.ok(
        stagingEnv.url.includes(EXPECTED_STAGING_REF) && !stagingEnv.url.includes(FORBIDDEN_PROD_REF),
        'SAFETY ABORT: Staging URL mismatch!'
      );
      const client = createClient(stagingEnv.url, stagingEnv.serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false }
      });
      const invRepo = new PostgresCurriculumInventoryRepository(client);
      const learnerRepo = new PostgresLearnerPublishedRepository(client);

      const [dbInv, dbQueue, reviewRes, learnerPublished] = await Promise.all([
        invRepo.listInventoryRecords(),
        invRepo.listAcquisitionQueue(),
        client.from('content_review_items').select('id, status'),
        learnerRepo.listPublishedItems('LESSON', 'grade-7')
      ]);

      assert.equal(dbInv.length, inv.total_records);
      assert.equal(dbQueue.length, queue.total_items);
      const pilotRows = (reviewRes.data || []).filter((r: any) => String(r.id).startsWith('pilot-g7-math-'));
      assert.equal(pilotRows.length, 18);
      assert.equal(pilotRows.filter((r: any) => r.status === 'PENDING_ADMIN_REVIEW').length, 18);
      assert.equal((reviewRes.data || []).filter((r: any) => r.status === 'PUBLISHED').length, 0);
      assert.equal(learnerPublished.length, 0);

      // Verify anonymous REST cannot read unreviewed drafts
      const anonRes = await fetch(`${stagingEnv.url}/rest/v1/content_review_items?select=id`, {
        headers: { apikey: stagingEnv.anonKey, Authorization: `Bearer ${stagingEnv.anonKey}` }
      });
      assert.equal(anonRes.status, 200);
      assert.equal((await anonRes.json()).length, 0);
    });
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main();
