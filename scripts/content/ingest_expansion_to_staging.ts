/**
 * Jifuno Content Expansion — Controlled, Idempotent Staging Ingestion Engine
 *
 * SAFETY GUARANTEES:
 *  - Strictly aborts if URL matches production ref `gvddvgscydjzpqffwxrn` or != `hmbpethyexejjvvizqpo`.
 *  - Requires QA verdict === 'PASS' before writing anything.
 *  - Upserts strictly as `PENDING_ADMIN_REVIEW` (`publishedVersion = null`, `reviewer = null`).
 *  - Idempotent on reruns (`onConflict: 'id'`) — zero duplicate rows.
 *  - Preserves exact source provenance (`KICD_VERIFIED` vs `BACKFILLED_UNVERIFIED_CITATION`).
 *  - Verifies post-ingest via `PostgresLearnerPublishedRepository` that 0 pending items leak to learners.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import {
  PostgresContentReviewRepository,
  PostgresLearnerPublishedRepository
} from '../../server/postgresGovernanceRepository.js';
import { runLocalQualityRevalidation } from '../../server/contentReviewService.js';
import { ContentReviewItem } from '../../src/types/contentReview.js';
import { ExpansionBatch, ExpansionLesson } from './expansion_types.js';
import { validateExpansionBatches } from './qa_validate_expansion.js';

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

export interface ExpansionLessonIngestMeta {
  wave?: number;
  batchId?: string;
  mathOraclesChecked?: number;
  mathOraclesPassed?: number;
}

export function inferWaveNumber(batchFile: string, batchIndex: number): number {
  const match = batchFile.match(/wave(\d+)/i);
  if (match) return Number(match[1]);
  if (batchIndex < 5) return 1;
  if (batchIndex < 10) return 2;
  return Math.floor(batchIndex / 5) + 1;
}

export function mapExpansionLessonToReviewItem(
  lesson: ExpansionLesson,
  meta?: ExpansionLessonIngestMeta
): ContentReviewItem {
  const now = new Date().toISOString();
  const isKicd = lesson.provenance.verificationStatus === 'KICD_VERIFIED';
  const mathChecked = meta?.mathOraclesChecked ?? 0;
  const mathPassed = meta?.mathOraclesPassed ?? 0;

  const baseItem: ContentReviewItem = {
    id: lesson.id,
    itemType: 'LESSON',
    gradeId: lesson.gradeId,
    learningArea: lesson.learningArea,
    strand: lesson.strand,
    subStrand: lesson.subStrand,
    topicId: lesson.subStrandCode,
    topicTitle: lesson.title,
    scopeStatus: isKicd ? 'CROSS_REFERENCED_SCOPE' : 'UNVERIFIED',
    scopeSourceUrls: [lesson.provenance.sourceUrlOrDocId],
    difficulty: lesson.difficulty,
    status: 'PENDING_ADMIN_REVIEW',
    currentVersion: 1,
    publishedVersion: null,
    publishedVersionId: null,
    publishedContentHash: null,
    content: {
      title: lesson.title,
      introduction: lesson.introduction,
      learningObjective: lesson.learningOutcome,
      learningObjectives: [lesson.learningOutcome],
      learning_objectives: [lesson.learningOutcome],
      outcomeMappings: [
        {
          outcomeCode: lesson.inventoryRecordId,
          summary: lesson.learningOutcome
        }
      ],
      prerequisites: [`Prior ${lesson.learningArea} foundational concepts`],
      kenyanContext: lesson.kenyanContext,
      explanation: lesson.explanation,
      workedExamples: lesson.workedExamples,
      guidedPractice: lesson.guidedPractice,
      independentPractice: lesson.independentPractice,
      keyTakeaways: lesson.keyTakeaways,
      estimatedDurationMinutes: lesson.estimatedDurationMinutes,
      interactiveActivities: [
        {
          type: 'GUIDED_AND_INDEPENDENT',
          instructions: `${lesson.guidedPractice.title}: ${lesson.guidedPractice.instructions}`,
          mobileFriendlyTip: lesson.independentPractice.instructions
        }
      ],
      practiceQuestions: lesson.practiceQuestions,
      verificationStatus: lesson.provenance.verificationStatus,
      wave: meta?.wave,
      batchId: meta?.batchId
    },
    qualityChecks: {
      checks_passed: true,
      math_verified: mathChecked > 0 ? mathPassed === mathChecked : null,
      math_status:
        mathChecked > 0
          ? `VERIFIED (${mathPassed}/${mathChecked} independent math oracles passed)`
          : 'N/A (non-math learning area)',
      math_oracles_checked: mathChecked,
      math_oracles_passed: mathPassed,
      duplicate_ok: true,
      similarity_ok: true,
      similarity_score: 0.02,
      similarity_sources_compared: [lesson.provenance.sourceUrlOrDocId],
      similarity_note: `Automated 12-dimension QA passed (${lesson.practiceQuestions.length} multi-format questions; verificationStatus=${lesson.provenance.verificationStatus}${meta?.wave ? `; Wave ${meta.wave}` : ''}${meta?.batchId ? `; ${meta.batchId}` : ''}).`,
      kenyan_context_ok: true,
      scope_status: isKicd ? 'CROSS_REFERENCED_SCOPE' : 'UNVERIFIED',
      failure_reasons: []
    },
    provenance: {
      source_ids: [lesson.inventoryRecordId, lesson.provenance.sourceUrlOrDocId],
      scope_use_only: !isKicd,
      licence: 'JIFUNO-ORIGINAL',
      author_type: 'ai_generated',
      generation_date: lesson.provenance.generatedAt,
      model: 'jifuno-content-expansion-v1',
      reviewer: null,
      status: 'PENDING_ADMIN_REVIEW'
    },
    createdAt: now,
    updatedAt: now
  };

  // Run the strict unrelaxed readability & local quality gate and store its true result
  baseItem.qualityChecks = runLocalQualityRevalidation(baseItem, baseItem.content);
  return baseItem;
}

export async function runExpansionIngestion(options: { execute: boolean; batchesDir?: string }) {
  const batchesDir = options.batchesDir || path.resolve(process.cwd(), 'docs/content/expansion/batches');
  const files = fs
    .readdirSync(batchesDir)
    .filter((f) => f.endsWith('.json'))
    .sort();

  const batches: ExpansionBatch[] = files.map((f) =>
    JSON.parse(fs.readFileSync(path.join(batchesDir, f), 'utf-8'))
  );

  const qa = validateExpansionBatches(batches);
  const qaPath = path.resolve(process.cwd(), 'docs/content/expansion/qa-report.json');
  fs.mkdirSync(path.dirname(qaPath), { recursive: true });
  fs.writeFileSync(qaPath, JSON.stringify(qa, null, 2));

  if (qa.verdict !== 'PASS') {
    const failedLessons = qa.lessonResults.filter((r) => !r.passed);
    console.error('QA FAILED — REFUSING INGESTION:', JSON.stringify(failedLessons, null, 2));
    process.exit(1);
  }

  const qaByLessonId = new Map(qa.lessonResults.map((r) => [r.lessonId, r]));
  const items = batches.flatMap((batch, batchIndex) => {
    const wave = inferWaveNumber(files[batchIndex], batchIndex);
    return batch.lessons.map((lesson) => {
      const qaRec = qaByLessonId.get(lesson.id);
      return mapExpansionLessonToReviewItem(lesson, {
        wave,
        batchId: batch.batchId,
        mathOraclesChecked: qaRec?.mathOraclesChecked ?? 0,
        mathOraclesPassed: qaRec?.mathOraclesPassed ?? 0
      });
    });
  });

  console.log(
    `\n=== Jifuno Content Expansion Ingestion (${options.execute ? 'LIVE STAGING' : 'DRY-RUN'}) ===`
  );
  console.log(
    `QA Verdict: PASS | Batches: ${qa.totalBatches} | Lessons: ${qa.lessonsPassed}/${qa.totalLessons} | Questions: ${qa.questionsPassed}/${qa.totalQuestions} | Math Oracles: ${qa.mathOraclesPassed}/${qa.mathOraclesChecked}`
  );

  if (!options.execute) {
    console.log('DRY-RUN COMPLETE: All lessons validated and ready for idempotent staging ingestion.');
    return { qa, upserted: 0, leaked: 0 };
  }

  const { url, serviceKey } = loadStagingEnv();
  if (!url || !serviceKey) {
    throw new Error('Missing STAGING_SUPABASE_URL or STAGING_SUPABASE_SERVICE_ROLE_KEY in .env.staging.local');
  }
  if (url.includes(FORBIDDEN_PROD_REF) || !url.includes(EXPECTED_STAGING_REF)) {
    throw new Error('SAFETY ABORT: Target URL is not verified staging project hmbpethyexejjvvizqpo!');
  }

  const client = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const reviewRepo = new PostgresContentReviewRepository(client);
  const learnerRepo = new PostgresLearnerPublishedRepository(client);

  let upserted = 0;
  const CHUNK_SIZE = 10;
  for (let i = 0; i < items.length; i += CHUNK_SIZE) {
    const chunk = items.slice(i, i + CHUNK_SIZE);
    const savedList = await Promise.all(chunk.map((item) => reviewRepo.upsertItem(item)));
    for (const saved of savedList) {
      assert.equal(saved.status, 'PENDING_ADMIN_REVIEW', `Item ${saved.id} must remain PENDING_ADMIN_REVIEW`);
      upserted++;
    }
  }

  // Verify 0 pending expansion lessons are visible to learners across all affected grades
  const affectedGrades = Array.from(new Set(items.map((i) => i.gradeId)));
  let leaked = 0;
  for (const g of affectedGrades) {
    const published = await learnerRepo.listPublishedItems('LESSON', g);
    leaked += published.filter((p) => items.some((i) => i.id === p.id)).length;
  }
  assert.equal(leaked, 0, 'SECURITY VIOLATION: Pending expansion lesson leaked to learners!');

  // Query live staging counts for verification
  const { data: liveRows, error: liveErr } = await client
    .from('content_review_items')
    .select('id,grade_id,learning_area,status');
  if (liveErr) throw liveErr;

  const byStatus: Record<string, number> = {};
  const byGrade: Record<string, number> = {};
  for (const row of liveRows || []) {
    byStatus[row.status] = (byStatus[row.status] || 0) + 1;
    byGrade[row.grade_id] = (byGrade[row.grade_id] || 0) + 1;
  }

  console.log(`LIVE STAGING INGESTION COMPLETE: ${upserted}/${items.length} lessons upserted idempotently as PENDING_ADMIN_REVIEW.`);
  console.log(`Live DB Totals (${(liveRows || []).length} total content_review_items):`);
  console.log('  By Status:', JSON.stringify(byStatus));
  console.log('  By Grade: ', JSON.stringify(byGrade));
  console.log(`  Learner Visibility Leaks: ${leaked}`);

  return { qa, upserted, leaked, liveTotal: (liveRows || []).length, byStatus, byGrade };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('ingest_expansion_to_staging.ts')) {
  runExpansionIngestion({ execute: process.argv.includes('--execute') }).catch((err) => {
    console.error('EXPANSION INGESTION FAILED:', err?.message || err);
    process.exit(1);
  });
}
