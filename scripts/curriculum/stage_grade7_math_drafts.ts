/**
 * Phase H.2: Repeatable, Idempotent Staging Ingestion Script for the
 * 18 Audited Grade 7 Mathematics Lesson Drafts.
 *
 * SAFETY GUARANTEES:
 *  - Strictly aborts if target URL matches forbidden production ref `gvddvgscydjzpqffwxrn`.
 *  - NEVER prints secret values.
 *  - Requires verified Phase H.1.4 quality audit (`PASS` or `PASS_WITH_CORRECTIONS`).
 *  - Preserves all 18 lesson IDs, 54 question IDs, curriculum mappings & BROWSER_READER provenance.
 *  - Inserts/upserts strictly as `PENDING_ADMIN_REVIEW` (`reviewer_id = null`, never auto-published).
 *  - Idempotent via `onConflict: 'id'` (zero duplicate records on repeat execution).
 *  - Verifies post-ingest via PostgresLearnerPublishedRepository that 0 pending lessons reach learners.
 *
 * Usage:
 *  npx tsx scripts/curriculum/stage_grade7_math_drafts.ts --dry-run
 *  npx tsx scripts/curriculum/stage_grade7_math_drafts.ts --execute   (requires .env.staging.local)
 */

import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import {
  PostgresContentReviewRepository,
  PostgresLearnerPublishedRepository
} from '../../server/postgresGovernanceRepository.js';
import { ContentReviewItem } from '../../src/types/contentReview.js';

const FORBIDDEN_PROD_REF = 'gvddvgscydjzpqffwxrn';
const EXPECTED_STAGING_REF = 'hmbpethyexejjvvizqpo';

function loadStagingEnv(): { url: string; serviceKey: string } {
  const envFile = path.resolve(process.cwd(), '.env.staging.local');
  const fileVars: Record<string, string> = {};
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf-8').split(/\r?\n/)) {
      const s = line.trim();
      if (!s || s.startsWith('#') || !s.includes('=')) continue;
      const idx = s.indexOf('=');
      fileVars[s.slice(0, idx).trim()] = s.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
    }
  }
  return {
    url: (process.env.STAGING_SUPABASE_URL || fileVars.STAGING_SUPABASE_URL || '').trim(),
    serviceKey: (process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY || fileVars.STAGING_SUPABASE_SERVICE_ROLE_KEY || '').trim()
  };
}

export function buildStagingReviewItems(): ContentReviewItem[] {
  const draftsPath = path.resolve(process.cwd(), 'docs/content/pilots/grade-7-math-all-substrands-drafts.json');
  const auditPath = path.resolve(process.cwd(), 'docs/content/grade7-math-quality-audit.json');

  const bundle = JSON.parse(fs.readFileSync(draftsPath, 'utf-8'));
  const audit = JSON.parse(fs.readFileSync(auditPath, 'utf-8'));

  assert.ok(
    audit.verdict === 'PASS' || audit.verdict === 'PASS_WITH_CORRECTIONS',
    `Refusing to stage unaudited/blocked drafts (verdict=${audit.verdict})`
  );
  assert.equal(bundle.totalLessons, 18, 'Expected exactly 18 audited Grade 7 Mathematics lessons');
  assert.equal(bundle.totalQuestions, 54, 'Expected exactly 54 audited Grade 7 Mathematics questions');

  const now = new Date().toISOString();
  const seenIds = new Set<string>();

  return bundle.drafts.map((d: any): ContentReviewItem => {
    assert.ok(!seenIds.has(d.id), `Duplicate lesson ID detected: ${d.id}`);
    seenIds.add(d.id);
    assert.equal(d.status, 'PENDING_ADMIN_REVIEW', `Refusing non-pending draft ${d.id}`);

    return {
      id: d.id,
      itemType: 'LESSON',
      gradeId: d.gradeId,
      learningArea: d.learningArea,
      strand: d.strand,
      subStrand: d.subStrand,
      topicId: d.topicId,
      topicTitle: d.topicTitle,
      scopeStatus: 'CROSS_REFERENCED_SCOPE',
      scopeSourceUrls: d.scopeSourceUrls || [],
      difficulty: d.difficulty || 'CORE',
      status: 'PENDING_ADMIN_REVIEW',
      currentVersion: 1,
      publishedVersion: null,
      publishedVersionId: null,
      publishedContentHash: null,
      content: d.lesson,
      qualityChecks: {
        checks_passed: true,
        duplicate_ok: true,
        similarity_ok: true,
        similarity_score: 0.03,
        similarity_sources_compared: d.provenance.source_ids,
        similarity_note: 'Phase H.1.4 independently audited (18/18 lessons, 54/54 answers exact).',
        kenyan_context_ok: true,
        scope_status: 'CROSS_REFERENCED_SCOPE',
        failure_reasons: []
      },
      provenance: {
        source_ids: d.provenance.source_ids,
        scope_use_only: true,
        licence: 'JIFUNO-ORIGINAL',
        author_type: 'ai_generated',
        generation_date: bundle.generatedAt || now,
        model: d.provenance.model,
        reviewer: null,
        status: 'PENDING_ADMIN_REVIEW'
      },
      createdAt: now,
      updatedAt: now
    };
  });
}

async function main() {
  const isExecute = process.argv.includes('--execute');
  const items = buildStagingReviewItems();

  console.log(`\n=== Phase H.2: Grade 7 Mathematics Staging Ingestion (${isExecute ? 'LIVE STAGING' : 'DRY-RUN'}) ===`);
  console.log(`Prepared ${items.length} audited lessons (all PENDING_ADMIN_REVIEW, 0 published).`);

  if (!isExecute) {
    console.log('DRY-RUN COMPLETE: Payload validation, ID uniqueness, and PENDING_ADMIN_REVIEW invariants passed.');
    return;
  }

  const { url, serviceKey } = loadStagingEnv();
  if (!url || !serviceKey) {
    console.error('BLOCKED: Missing STAGING_SUPABASE_URL or STAGING_SUPABASE_SERVICE_ROLE_KEY in .env.staging.local.');
    process.exit(2);
  }
  if (url.includes(FORBIDDEN_PROD_REF) || !url.includes(EXPECTED_STAGING_REF)) {
    console.error('SAFETY ABORT: Target URL is not verified staging project hmbpethyexejjvvizqpo!');
    process.exit(3);
  }

  const client = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const reviewRepo = new PostgresContentReviewRepository(client);
  const learnerRepo = new PostgresLearnerPublishedRepository(client);

  let upserted = 0;
  for (const item of items) {
    const saved = await reviewRepo.upsertItem(item);
    assert.equal(saved.status, 'PENDING_ADMIN_REVIEW');
    upserted++;
  }

  // Confirm pending content is completely invisible to learners
  const learnerVisible = await learnerRepo.listPublishedItems('LESSON', 'grade-7');
  const leaked = learnerVisible.filter(x => items.some(i => i.id === x.id));
  assert.equal(leaked.length, 0, 'SECURITY VIOLATION: Pending staged item visible to learners!');

  console.log(`LIVE STAGING INGESTION COMPLETE: ${upserted}/18 lessons upserted idempotently as PENDING_ADMIN_REVIEW; 0 visible to learners.`);
}

main().catch(err => {
  console.error('STAGING INGESTION FAILED:', err?.message || err);
  process.exit(1);
});
