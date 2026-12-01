/**
 * Persistent, Resumable Grades 1–9 Content Expansion Progress Manifest Builder
 *
 * Writes `docs/content/expansion/content-expansion-manifest.json` tracking every
 * registered Grade 1–9 sub-strand, generation status, lesson/question counts,
 * QA status, staging ingestion status, review status, and source provenance.
 */

import fs from 'node:fs';
import path from 'node:path';
import { ExpansionBatch } from './expansion_types.js';

export interface ManifestEntry {
  gradeId: string;
  learningAreaCode: string;
  learningArea: string;
  strand: string;
  subStrandCode: string;
  subStrand: string;
  learningOutcome: string;
  generationStatus: 'COMPLETED' | 'PILOT_COMPLETED' | 'PENDING_GENERATION' | 'BLOCKED_MISSING_KICD_OUTCOMES';
  lessonsCount: number;
  questionsCount: number;
  qaStatus: 'PASS' | 'FAIL' | 'NOT_RUN';
  ingestionStatus: 'INGESTED_STAGING' | 'PENDING_INGEST' | 'NOT_APPLICABLE';
  reviewStatus: 'PENDING_ADMIN_REVIEW' | 'NOT_SUBMITTED';
  sourceProvenance: {
    verificationStatus: string;
    sourceUrlOrDocId: string;
    acquisitionQueueRequired: boolean;
  };
}

export function buildExpansionManifest(options?: { ingestedIds?: Set<string> }) {
  const root = process.cwd();
  const invRaw = JSON.parse(
    fs.readFileSync(path.join(root, 'docs/curriculum/inventory/grades-1-9-inventory.json'), 'utf-8')
  );
  const invRecords: any[] = invRaw.records || invRaw;

  const acqRaw = JSON.parse(
    fs.readFileSync(path.join(root, 'docs/curriculum/inventory/acquisition-queue.json'), 'utf-8')
  );
  const acqTotal = acqRaw.total_items ?? (acqRaw.items || []).length;

  const pilotBundle = JSON.parse(
    fs.readFileSync(path.join(root, 'docs/content/pilots/grade-7-math-all-substrands-drafts.json'), 'utf-8')
  );

  const batchesDir = path.join(root, 'docs/content/expansion/batches');
  const batches: ExpansionBatch[] = fs.existsSync(batchesDir)
    ? fs
        .readdirSync(batchesDir)
        .filter((f) => f.endsWith('.json'))
        .sort()
        .map((f) => JSON.parse(fs.readFileSync(path.join(batchesDir, f), 'utf-8')))
    : [];

  const qaPath = path.join(root, 'docs/content/expansion/qa-report.json');
  const qaReport = fs.existsSync(qaPath) ? JSON.parse(fs.readFileSync(qaPath, 'utf-8')) : null;
  const qaByLessonId = new Map<string, any>();
  for (const r of qaReport?.lessonResults || []) qaByLessonId.set(r.lessonId, r);

  // Index expansion lessons by gradeId + subStrandCode
  const expByKey = new Map<string, { lessons: any[]; questions: number; allQaPass: boolean; allIngested: boolean }>();
  for (const b of batches) {
    for (const l of b.lessons) {
      const key = `${l.gradeId}|${l.learningAreaCode}|${l.subStrandCode}`;
      const cur = expByKey.get(key) || { lessons: [], questions: 0, allQaPass: true, allIngested: true };
      cur.lessons.push(l);
      cur.questions += l.practiceQuestions.length;
      const qaRec = qaByLessonId.get(l.id);
      if (!qaRec || !qaRec.passed) cur.allQaPass = false;
      if (!options?.ingestedIds?.has(l.id)) cur.allIngested = false;
      expByKey.set(key, cur);
    }
  }

  // Index pilot Grade 7 Math by sub-strand code (e.g. "1.1")
  const pilotBySub = new Map<string, { lessons: number; questions: number }>();
  for (const d of pilotBundle.drafts || []) {
    const subCode = String(d.subStrand || '').split(' ')[0];
    const cur = pilotBySub.get(subCode) || { lessons: 0, questions: 0 };
    cur.lessons += 1;
    cur.questions += (d.lesson?.practiceQuestions || []).length;
    pilotBySub.set(subCode, cur);
  }

  // Group inventory by unique (grade_id, learning_area_code, sub_strand_code)
  const seen = new Map<string, any>();
  for (const r of invRecords) {
    const key = `${r.grade_id}|${r.learning_area_code}|${r.sub_strand_code || r.strand_code || r.id}`;
    if (!seen.has(key)) seen.set(key, r);
  }

  const entries: ManifestEntry[] = [];
  for (const [key, r] of seen.entries()) {
    const exp = expByKey.get(key);
    const pilot = r.grade_id === 'grade-7' && r.learning_area_code === 'MATH' ? pilotBySub.get(r.sub_strand_code) : undefined;
    const ver = r.verification_status;
    const isBlocked = ver === 'OER_SCOPE_ONLY' || ver === 'UNVERIFIED';

    const lessonsCount = (exp?.lessons.length || 0) + (pilot?.lessons || 0);
    const questionsCount = (exp?.questions || 0) + (pilot?.questions || 0);

    let generationStatus: ManifestEntry['generationStatus'] = 'PENDING_GENERATION';
    if (exp && exp.lessons.length > 0) generationStatus = 'COMPLETED';
    else if (pilot && pilot.lessons > 0) generationStatus = 'PILOT_COMPLETED';
    else if (isBlocked) generationStatus = 'BLOCKED_MISSING_KICD_OUTCOMES';

    entries.push({
      gradeId: r.grade_id,
      learningAreaCode: r.learning_area_code,
      learningArea: r.learning_area_name,
      strand: r.strand_title || r.strand_code || 'Unassigned',
      subStrandCode: r.sub_strand_code || r.strand_code || r.id,
      subStrand: r.sub_strand_title || r.strand_title || r.learning_area_name,
      learningOutcome: r.specific_learning_outcome || '',
      generationStatus,
      lessonsCount,
      questionsCount,
      qaStatus:
        exp && exp.lessons.length > 0
          ? exp.allQaPass
            ? 'PASS'
            : 'FAIL'
          : pilot
          ? 'PASS'
          : 'NOT_RUN',
      ingestionStatus:
        exp && exp.allIngested
          ? 'INGESTED_STAGING'
          : pilot
          ? 'INGESTED_STAGING'
          : exp
          ? 'PENDING_INGEST'
          : 'NOT_APPLICABLE',
      reviewStatus: lessonsCount > 0 ? 'PENDING_ADMIN_REVIEW' : 'NOT_SUBMITTED',
      sourceProvenance: {
        verificationStatus: ver,
        sourceUrlOrDocId: r.source_url_or_doc_id || '',
        acquisitionQueueRequired: isBlocked
      }
    });
  }

  const summary = {
    generatedAt: new Date().toISOString(),
    totalUniqueSubStrands: entries.length,
    completedExpansionSubStrands: entries.filter((e) => e.generationStatus === 'COMPLETED').length,
    pilotOnlySubStrands: entries.filter((e) => e.generationStatus === 'PILOT_COMPLETED').length,
    pendingGenerationBackfilledSubStrands: entries.filter((e) => e.generationStatus === 'PENDING_GENERATION').length,
    blockedMissingKicdSubStrands: entries.filter((e) => e.generationStatus === 'BLOCKED_MISSING_KICD_OUTCOMES').length,
    acquisitionQueueItemsTracked: acqTotal,
    totalLessonsInPipeline: entries.reduce((s, e) => s + e.lessonsCount, 0),
    totalQuestionsInPipeline: entries.reduce((s, e) => s + e.questionsCount, 0),
    expansionBatchesCompleted: batches.map((b) => ({
      batchId: b.batchId,
      lessons: b.lessons.length,
      questions: b.lessons.reduce((s, l) => s + l.practiceQuestions.length, 0),
      verificationStatus: b.verificationStatus
    }))
  };

  const outPath = path.join(root, 'docs/content/expansion/content-expansion-manifest.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify({ summary, entries }, null, 2));
  return { summary, entries };
}

if (process.argv[1]?.endsWith('build_expansion_manifest.ts')) {
  const res = buildExpansionManifest();
  console.log('Manifest built:', JSON.stringify(res.summary, null, 2));
}
