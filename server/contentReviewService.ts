import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import {
  ContentItemType,
  ContentPayload,
  ContentReviewActor,
  ContentReviewAuditAction,
  ContentReviewAuditEntry,
  ContentReviewItem,
  ContentReviewOverview,
  ContentReviewProvenance,
  ContentReviewQualityChecks,
  ContentReviewStatus,
  ContentReviewVersion
} from '../src/types/contentReview.js';
import { canPerformContentReviewAction } from './contentReviewAuth.js';

export interface ServiceResult<T> {
  ok: boolean;
  statusCode: number;
  error?: string;
  data?: T;
}

export interface RevisionGeneratorFn {
  (input: {
    item: ContentReviewItem;
    feedback: string;
  }): Promise<{
    revisedContent: ContentPayload;
    qualityChecks: ContentReviewQualityChecks;
    model?: string;
  }>;
}

export interface ContentReviewFilters {
  gradeId?: string;
  learningArea?: string;
  strand?: string;
  subStrand?: string;
  status?: ContentReviewStatus | 'ALL';
  itemType?: ContentItemType | 'ALL';
  scopeStatus?: 'CROSS_REFERENCED_SCOPE' | 'UNVERIFIED' | 'ALL';
  search?: string;
}

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

function computeContentHash(item: {
  itemType: ContentItemType;
  gradeId: string;
  learningArea: string;
  content: ContentPayload;
}): string {
  const canonical = JSON.stringify({
    itemType: item.itemType,
    gradeId: item.gradeId,
    learningArea: item.learningArea,
    title: item.content.title?.trim().toLowerCase() || '',
    explanation: item.content.explanation?.trim().toLowerCase() || '',
    prompt: item.content.prompt?.trim().toLowerCase() || '',
    options: item.content.options || {},
    correct_option: item.content.correct_option || ''
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w || w.length <= 3) return 1;
  const trimmed = w.replace(/e$/, '');
  const groups = trimmed.match(/[aeiouy]+/g);
  return Math.max(1, groups ? groups.length : 1);
}

function computeFkgl(text: string): number {
  const sents = text.split(/(?:\.(?!\d)|[!?])+/).map(s => s.trim()).filter(Boolean);
  const words = text.match(/[A-Za-z]+/g) || [];
  if (!sents.length || !words.length) return 0;
  const syllables = words.reduce((acc, w) => acc + countSyllables(w), 0);
  const score = 0.39 * (words.length / sents.length) + 11.8 * (syllables / words.length) - 15.59;
  return Math.round(score * 100) / 100;
}

function maxSentenceWordCount(text: string): number {
  const sents = text.split(/(?:\.(?!\d)|[!?])+/).map(s => s.trim()).filter(Boolean);
  return sents.reduce((max, s) => {
    const count = (s.match(/[A-Za-z0-9]+/g) || []).length;
    return Math.max(max, count);
  }, 0);
}

function runLocalQualityRevalidation(
  item: ContentReviewItem,
  content: ContentPayload
): ContentReviewQualityChecks {
  const prev = item.qualityChecks;
  const failures: string[] = [];

  if (item.itemType === 'LESSON') {
    const combined = `${content.title || ''}. ${content.explanation || ''}`;
    const fkgl = computeFkgl(combined);
    const maxWords = maxSentenceWordCount(combined);
    const fkOk = fkgl <= 10.0 && maxWords <= 30;
    if (!fkOk) {
      failures.push(`READING_LEVEL_TOO_HIGH (FKGL ${fkgl} > 10.0 or sentence > 30 words)`);
    }
    const hasForeign = /\b(dollars?|usd|\$\d|cents|south africa|rand|johannesburg|cape town|miles|fahrenheit)\b/i.test(combined);
    if (hasForeign) {
      failures.push('NON_KENYAN_CONTEXT_DETECTED');
    }
    if (!prev.similarity_ok) failures.push(prev.similarity_note);
    if (!prev.duplicate_ok) failures.push(prev.duplicate_note || 'DUPLICATE_DETECTED');

    return {
      ...prev,
      checks_passed: failures.length === 0,
      fkgl,
      reading_level_note: fkOk ? 'OK' : `FKGL ${fkgl} exceeds Grade 7 cap (10.0)`,
      max_sentence_words: maxWords,
      kenyan_context_ok: !hasForeign,
      kenyan_context_note: hasForeign ? 'NON_KENYAN_CONTEXT_DETECTED' : 'OK',
      failure_reasons: failures
    };
  } else {
    const combined = `${content.prompt || ''} ${content.answer_explanation || ''}`;
    const maxWords = maxSentenceWordCount(combined);
    const clarityOk = maxWords <= 20 && Boolean(content.prompt?.trim()) && Boolean(content.answer_explanation?.trim());
    if (!clarityOk) {
      failures.push(`QUESTION_SENTENCE_TOO_LONG (${maxWords} words > 20)`);
    }
    const hasForeign = /\b(dollars?|usd|\$\d|cents|south africa|rand|johannesburg|cape town|miles|fahrenheit)\b/i.test(combined);
    if (hasForeign) {
      failures.push('NON_KENYAN_CONTEXT_DETECTED');
    }
    if (prev.math_verified === false) failures.push(prev.math_status || 'MATH_FAIL');
    if (prev.distractor_ok === false) failures.push(prev.distractor_note || 'DISTRACTOR_FAIL');
    if (!prev.similarity_ok) failures.push(prev.similarity_note);
    if (!prev.duplicate_ok) failures.push(prev.duplicate_note || 'DUPLICATE_DETECTED');

    return {
      ...prev,
      checks_passed: failures.length === 0,
      max_sentence_words: maxWords,
      clarity_ok: clarityOk,
      clarity_note: clarityOk ? 'OK' : `Longest sentence is ${maxWords} words (max 20)`,
      kenyan_context_ok: !hasForeign,
      kenyan_context_note: hasForeign ? 'NON_KENYAN_CONTEXT_DETECTED' : 'OK',
      failure_reasons: failures
    };
  }
}

/**
 * Default revision generator: attempts to invoke the Python pipeline reviser
 * (`scripts/content_pipeline/revise_item.py` which runs `checker.py`), falling back
 * to the deterministic TypeScript reviser + validator if Python is unavailable.
 */
async function defaultRevisionGenerator(input: {
  item: ContentReviewItem;
  feedback: string;
}): Promise<{
  revisedContent: ContentPayload;
  qualityChecks: ContentReviewQualityChecks;
  model: string;
}> {
  const scriptPath = path.resolve(process.cwd(), 'scripts', 'content_pipeline', 'revise_item.py');
  if (fs.existsSync(scriptPath)) {
    try {
      const stdout = execFileSync('python', [scriptPath], {
        input: JSON.stringify({
          item: input.item,
          feedback: input.feedback,
          compared_source_ids: input.item.qualityChecks.similarity_sources_compared || [],
          target_grade: Number(input.item.gradeId.replace(/\D/g, '')) || 7
        }),
        encoding: 'utf-8',
        timeout: 15000
      });
      const parsed = JSON.parse(stdout);
      if (parsed?.revised_content && parsed?.quality_checks) {
        return {
          revisedContent: parsed.revised_content,
          qualityChecks: {
            ...input.item.qualityChecks,
            ...parsed.quality_checks
          },
          model: parsed.model || 'jifuno-content-pipeline-reviser-v1'
        };
      }
    } catch {
      // Fall through to deterministic TypeScript reviser
    }
  }

  const revisedContent = deepClone(input.item.content);
  const cleanFeedback = input.feedback.trim().replace(/\.+$/, '');
  if (input.item.itemType === 'LESSON') {
    const base = (revisedContent.explanation || '').trim();
    const addendum = `Key point: ${cleanFeedback}.`;
    if (addendum.split(/\s+/).length <= 20 && !base.toLowerCase().includes(cleanFeedback.toLowerCase())) {
      revisedContent.explanation = `${base} ${addendum}`.trim();
    }
  } else {
    const base = (revisedContent.answer_explanation || '').trim();
    const addendum = `Note: ${cleanFeedback}.`;
    if (addendum.split(/\s+/).length <= 18 && !base.toLowerCase().includes(cleanFeedback.toLowerCase())) {
      revisedContent.answer_explanation = `${base} ${addendum}`.trim();
    }
  }

  const qualityChecks = runLocalQualityRevalidation(input.item, revisedContent);
  return {
    revisedContent,
    qualityChecks,
    model: 'jifuno-content-pipeline-reviser-ts-v1'
  };
}

export class ContentReviewService {
  private items = new Map<string, ContentReviewItem>();
  private versions = new Map<string, Readonly<ContentReviewVersion>[]>();
  private auditLogs: Readonly<ContentReviewAuditEntry>[] = [];
  private revisionGenerator: RevisionGeneratorFn;
  private seededFromDisk = false;
  private publicationEpoch = 1;
  private lastSupabaseHydrationMs = 0;
  private supabasePublishedQuestionCount = 0;

  public getPublicationEpoch(): number {
    return this.publicationEpoch;
  }

  constructor(options?: {
    autoSeedFromDisk?: boolean;
    revisionGenerator?: RevisionGeneratorFn;
  }) {
    this.revisionGenerator = options?.revisionGenerator || defaultRevisionGenerator;
    if (options?.autoSeedFromDisk) {
      this.seedFromGeneratedPipelineFiles();
    }
  }

  private recordAudit(entry: Omit<ContentReviewAuditEntry, 'id' | 'timestamp'>): Readonly<ContentReviewAuditEntry> {
    const frozen = Object.freeze({
      id: `audit-${crypto.randomUUID()}`,
      timestamp: new Date().toISOString(),
      ...entry,
      contentChanges: Object.freeze(deepClone(entry.contentChanges))
    });
    this.auditLogs.push(frozen);
    return frozen;
  }

  private appendVersion(itemId: string, version: ContentReviewVersion): void {
    const list = this.versions.get(itemId) || [];
    const frozen = Object.freeze(deepClone(version));
    list.push(frozen);
    this.versions.set(itemId, list);
  }

  /**
   * Loads the Grade 7 Mathematics (Numbers) pipeline output generated by PR #86
   * into the governance store. All items start as DRAFT, then items whose automated
   * validation passed transition to PENDING_ADMIN_REVIEW.
   * Never auto-approves or auto-publishes.
   */
  public seedFromGeneratedPipelineFiles(actor?: ContentReviewActor): {
    ingestedCount: number;
    pendingReviewCount: number;
    draftBlockedCount: number;
  } {
    if (this.seededFromDisk && !actor) {
      return { ingestedCount: 0, pendingReviewCount: 0, draftBlockedCount: 0 };
    }

    const baseDir = path.resolve(
      process.cwd(),
      'docs',
      'content',
      'generated',
      'grade-7',
      'mathematics'
    );
    const itemsFile = path.join(baseDir, 'lessons-and-questions.json');
    const scopeFile = path.join(baseDir, 'scope.json');

    if (!fs.existsSync(itemsFile)) {
      return { ingestedCount: 0, pendingReviewCount: 0, draftBlockedCount: 0 };
    }

    const raw = JSON.parse(fs.readFileSync(itemsFile, 'utf-8'));
    const scopeRaw = fs.existsSync(scopeFile) ? JSON.parse(fs.readFileSync(scopeFile, 'utf-8')) : null;
    const topicUrls = new Map<string, string[]>();
    for (const t of scopeRaw?.topics || []) {
      topicUrls.set(t.topic_id, t.source_urls || []);
    }

    const varietyByTopic = new Map<string, { max_share: number; flagged: boolean }>();
    const varietyMap = raw.template_variety?.by_topic || raw.template_variety;
    if (varietyMap && typeof varietyMap === 'object' && !Array.isArray(varietyMap)) {
      for (const [topicId, v] of Object.entries<any>(varietyMap)) {
        if (v && typeof v === 'object') {
          varietyByTopic.set(topicId, {
            max_share: Number(v.top_pattern_share ?? v.max_share ?? 0),
            flagged: Boolean(v.flagged_low_variety ?? v.flagged_over_half)
          });
        }
      }
    }

    const systemActor: ContentReviewActor = actor || {
      adminId: 'system-pipeline-ingest',
      adminName: 'Content Pipeline Ingest',
      role: 'super_admin',
      canPublishContent: true
    };

    let ingestedCount = 0;
    let pendingReviewCount = 0;
    let draftBlockedCount = 0;

    const now = new Date().toISOString();

    for (const lesson of raw.lessons || []) {
      const lessonId = lesson.item_id || lesson.id;
      if (!lessonId || this.items.has(lessonId)) continue;
      const checks = lesson.checks || {};
      const passed = Boolean(checks.passed);
      const prov = lesson.provenance || {};

      const item: ContentReviewItem = {
        id: lessonId,
        itemType: 'LESSON',
        gradeId: lesson.grade_id || 'grade-7',
        learningArea: (lesson.learning_area_code || lesson.subject) === 'MATH' ? 'Mathematics' : (lesson.learning_area_code || lesson.subject || 'Mathematics'),
        strand: lesson.strand || 'Numbers',
        subStrand: lesson.topic_title || 'Numbers',
        topicId: lesson.topic_id,
        topicTitle: lesson.topic_title,
        scopeStatus: lesson.scope_status || 'UNVERIFIED',
        scopeSourceUrls: topicUrls.get(lesson.topic_id) || [],
        difficulty: 'CORE',
        status: 'DRAFT',
        currentVersion: 1,
        publishedVersion: null,
        publishedVersionId: null,
        publishedContentHash: null,
        content: {
          title: lesson.title,
          learning_objectives: [
            `Understand and apply ${lesson.topic_title} in everyday Kenyan contexts.`
          ],
          explanation: lesson.explanation,
          worked_example: lesson.worked_example
        },
        qualityChecks: {
          checks_passed: passed,
          math_verified: null,
          math_status: checks.math_recomputed || 'N/A',
          distractor_ok: null,
          distractor_note: checks.distractor_check || 'N/A',
          fkgl: checks.fk_grade_level ?? checks.fkgl ?? null,
          reading_level_note: passed ? 'OK' : (checks.rejection_reasons || []).join('; '),
          max_sentence_words: checks.max_sentence_words ?? maxSentenceWordCount(`${lesson.title}. ${lesson.explanation}`),
          clarity_ok: true,
          clarity_note: 'Lesson checked via strict Flesch-Kincaid',
          duplicate_ok: checks.duplicate_ok !== false,
          duplicate_note: checks.duplicate_ok !== false ? 'OK' : 'DUPLICATE_DETECTED',
          similarity_ok: passed || Number(checks.similarity_score || 0) <= 0.15,
          similarity_score: Number(checks.similarity_score || 0),
          similarity_sources_compared: checks.similarity_sources_compared || raw.similarity_sources_compared || [],
          similarity_note: checks.similarity_scope_note || checks.similarity_note || '',
          kenyan_context_ok: Boolean(checks.kenyan_context_ok),
          kenyan_context_note: checks.kenyan_context_ok ? 'OK' : 'NON_KENYAN_CONTEXT',
          template_variety_share: null,
          template_variety_flagged: false,
          scope_status: lesson.scope_status || 'UNVERIFIED',
          failure_reasons: checks.rejection_reasons || (passed ? [] : ['AUTOMATED_CHECK_FAILED'])
        },
        provenance: {
          source_ids: prov.source_ids || [],
          scope_use_only: prov.scope_use_only !== false,
          licence: prov.licence || 'JIFUNO-ORIGINAL',
          author_type: prov.author_type || 'ai_generated',
          generation_date: prov.generation_date || now,
          model: prov.model || 'jifuno-original-generator-v1',
          reviewer: null,
          status: 'DRAFT'
        },
        createdAt: prov.generation_date || now,
        updatedAt: now
      };

      this.registerIngestedItem(item, systemActor, true);
      ingestedCount++;
      if (item.status === 'PENDING_ADMIN_REVIEW') pendingReviewCount++;
      else draftBlockedCount++;
    }

    for (const q of raw.questions || []) {
      const qId = q.item_id || q.id;
      if (!qId || this.items.has(qId)) continue;
      const checks = q.checks || {};
      const variety = varietyByTopic.get(q.topic_id);
      const passed = Boolean(checks.passed);
      const mathStatus = String(checks.math_recomputed || 'VERIFIED');
      const mathOk = mathStatus.startsWith('VERIFIED') || mathStatus === 'NO_MATH_SPEC';
      const distNote = String(checks.distractor_check || 'OK');
      const distOk = distNote === 'OK' || distNote === 'NON_NUMERIC_SKIPPED';
      const prov = q.provenance || {};

      const item: ContentReviewItem = {
        id: qId,
        itemType: 'QUESTION',
        gradeId: q.grade_id || 'grade-7',
        learningArea: (q.learning_area_code || q.subject) === 'MATH' ? 'Mathematics' : (q.learning_area_code || q.subject || 'Mathematics'),
        strand: q.strand || 'Numbers',
        subStrand: q.topic_title || 'Numbers',
        topicId: q.topic_id,
        topicTitle: q.topic_title,
        scopeStatus: q.scope_status || 'UNVERIFIED',
        scopeSourceUrls: topicUrls.get(q.topic_id) || [],
        difficulty: q.difficulty || 'MEDIUM',
        status: 'DRAFT',
        currentVersion: 1,
        publishedVersion: null,
        publishedVersionId: null,
        publishedContentHash: null,
        content: {
          prompt: q.prompt,
          options: q.options || {},
          correct_option: q.correct_option,
          expected_answer: q.expected_answer,
          answer_explanation: q.explanation,
          math_spec: q.math_spec
        },
        qualityChecks: {
          checks_passed: passed,
          math_verified: mathOk,
          math_status: mathStatus,
          recomputed_answer: q.expected_answer,
          distractor_ok: distOk,
          distractor_note: distNote,
          fkgl: null,
          reading_level_note: 'N/A (FKGL applied to lessons only)',
          max_sentence_words: checks.max_sentence_words ?? maxSentenceWordCount(`${q.prompt} ${q.explanation}`),
          clarity_ok: (checks.max_sentence_words ?? 0) <= 20,
          clarity_note: (checks.max_sentence_words ?? 0) <= 20 ? 'OK' : 'EXCEEDS_20_WORDS',
          duplicate_ok: Boolean(checks.duplicate_ok),
          duplicate_note: checks.duplicate_ok ? 'OK' : 'DUPLICATE_DETECTED',
          similarity_ok: passed || Number(checks.similarity_score || 0) <= 0.15,
          similarity_score: Number(checks.similarity_score || 0),
          similarity_sources_compared: checks.similarity_sources_compared || raw.similarity_sources_compared || [],
          similarity_note: checks.similarity_scope_note || checks.similarity_note || '',
          kenyan_context_ok: Boolean(checks.kenyan_context_ok),
          kenyan_context_note: checks.kenyan_context_ok ? 'OK' : 'NON_KENYAN_CONTEXT',
          template_variety_share: variety?.max_share ?? null,
          template_variety_flagged: variety?.flagged ?? false,
          scope_status: q.scope_status || 'UNVERIFIED',
          failure_reasons: checks.rejection_reasons || (passed ? [] : ['AUTOMATED_CHECK_FAILED'])
        },
        provenance: {
          source_ids: prov.source_ids || [],
          scope_use_only: prov.scope_use_only !== false,
          licence: prov.licence || 'JIFUNO-ORIGINAL',
          author_type: prov.author_type || 'ai_generated',
          generation_date: prov.generation_date || now,
          model: prov.model || 'jifuno-original-generator-v1',
          reviewer: null,
          status: 'DRAFT'
        },
        createdAt: prov.generation_date || now,
        updatedAt: now
      };

      this.registerIngestedItem(item, systemActor, true);
      ingestedCount++;
      if (item.status === 'PENDING_ADMIN_REVIEW') pendingReviewCount++;
      else draftBlockedCount++;
    }

    this.seededFromDisk = true;
    return { ingestedCount, pendingReviewCount, draftBlockedCount };
  }

  /**
   * Registers a new generated item strictly in DRAFT first.
   * Optionally transitions to PENDING_ADMIN_REVIEW if automated checks pass.
   * Never allows AI-generated items to enter as APPROVED or PUBLISHED.
   */
  public registerIngestedItem(
    rawItem: ContentReviewItem,
    actor: ContentReviewActor,
    autoSubmitValidated = false
  ): ContentReviewItem {
    const item: ContentReviewItem = {
      ...deepClone(rawItem),
      status: 'DRAFT',
      currentVersion: 1,
      publishedVersion: null,
      publishedVersionId: null,
      publishedContentHash: null,
      provenance: {
        ...deepClone(rawItem.provenance),
        reviewer: null,
        status: 'DRAFT'
      }
    };

    this.items.set(item.id, item);
    this.appendVersion(item.id, {
      versionNumber: 1,
      statusAtSnapshot: 'DRAFT',
      wasApproved: false,
      contentSnapshot: item.content,
      qualityChecksSnapshot: item.qualityChecks,
      provenanceSnapshot: item.provenance,
      createdBy: actor.adminId,
      createdAt: item.createdAt
    });

    this.recordAudit({
      contentItemId: item.id,
      versionNumber: 1,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'INGEST',
      previousStatus: null,
      newStatus: 'DRAFT',
      reason: 'Ingested from content pipeline as DRAFT',
      contentChanges: { checks_passed: item.qualityChecks.checks_passed }
    });

    if (autoSubmitValidated && item.qualityChecks.checks_passed) {
      item.status = 'PENDING_ADMIN_REVIEW';
      item.provenance.status = 'PENDING_ADMIN_REVIEW';
      item.updatedAt = new Date().toISOString();
      this.recordAudit({
        contentItemId: item.id,
        versionNumber: 1,
        adminId: actor.adminId,
        adminRole: actor.role,
        action: 'SUBMIT_FOR_REVIEW',
        previousStatus: 'DRAFT',
        newStatus: 'PENDING_ADMIN_REVIEW',
        reason: 'Automated validation passed; queued for Admin Review',
        contentChanges: {}
      });
    }

    return deepClone(item);
  }

  /**
   * Hydrates the Admin Content Review queue from live Supabase `public.lessons`
   * and `public.questions` (DRAFT/REVIEW items + exact count of PUBLISHED+VERIFIED
   * questions). Uses a 30s TTL cache so serverless admin requests stay fast and
   * never show all-zero metrics in Production or Staging.
   */
  public async hydrateFromSupabase(client: any, force = false): Promise<{
    hydratedLessons: number;
    hydratedQuestions: number;
    publishedVerifiedQuestions: number;
  }> {
    if (!client || typeof client.from !== 'function') {
      return { hydratedLessons: 0, hydratedQuestions: 0, publishedVerifiedQuestions: 0 };
    }
    const nowMs = Date.now();
    if (!force && this.lastSupabaseHydrationMs > 0 && nowMs - this.lastSupabaseHydrationMs < 30_000) {
      return {
        hydratedLessons: 0,
        hydratedQuestions: 0,
        publishedVerifiedQuestions: this.supabasePublishedQuestionCount
      };
    }

    try {
      const [lessonsRes, draftQuestionsRes, pubCountRes] = await Promise.all([
        client
          .from('lessons')
          .select('id, grade_id, learning_area, strand, sub_strand, sub_strand_id, title, main_explanation, summary, key_concepts, examples, source_reference, content_status, verification_status, created_at, updated_at')
          .order('updated_at', { ascending: false })
          .limit(500),
        client
          .from('questions')
          .select('id, grade_id, sub_strand_id, type, prompt, swahili_prompt, story_scenario, swahili_story_scenario, options, correct_option_id, explanation, swahili_explanation, hint, swahili_hint, difficulty, source_reference, metadata, content_status, verification_status, created_at, updated_at')
          .in('content_status', ['DRAFT', 'REVIEW'])
          .order('updated_at', { ascending: false })
          .limit(1000),
        client
          .from('questions')
          .select('id', { count: 'exact', head: true })
          .eq('content_status', 'PUBLISHED')
          .eq('verification_status', 'VERIFIED')
      ]);

      let hydratedLessons = 0;
      let hydratedQuestions = 0;
      const nowIso = new Date().toISOString();

      if (!lessonsRes.error && Array.isArray(lessonsRes.data)) {
        for (const row of lessonsRes.data) {
          if (!row?.id || this.items.has(row.id)) continue;
          const isPub = row.content_status === 'PUBLISHED' && row.verification_status === 'VERIFIED';
          const isApproved = !isPub && row.verification_status === 'VERIFIED';
          const status: ContentReviewStatus = isPub
            ? 'PUBLISHED'
            : isApproved
            ? 'APPROVED'
            : 'PENDING_ADMIN_REVIEW';
          const expl = String(row.main_explanation || row.summary || '');
          const item: ContentReviewItem = {
            id: row.id,
            itemType: 'LESSON',
            gradeId: row.grade_id || 'grade-1',
            learningArea: row.learning_area || 'General',
            strand: row.strand || 'General',
            subStrand: row.sub_strand || row.sub_strand_id || 'General',
            topicId: row.sub_strand_id || row.id,
            topicTitle: row.title || row.sub_strand || row.id,
            scopeStatus: row.verification_status === 'VERIFIED' ? 'CROSS_REFERENCED_SCOPE' : 'UNVERIFIED',
            scopeSourceUrls: row.source_reference ? [String(row.source_reference)] : [],
            difficulty: 'CORE',
            status,
            currentVersion: 1,
            publishedVersion: isPub ? 1 : null,
            publishedVersionId: isPub ? `${row.id}-v1` : null,
            publishedContentHash: null,
            content: {
              title: row.title || row.id,
              explanation: expl
            },
            qualityChecks: {
              checks_passed: expl.trim().length >= 40,
              similarity_score: 0,
              similarity_sources_compared: [],
              similarity_ok: true,
              similarity_note: 'OK',
              duplicate_ok: true,
              duplicate_note: 'OK',
              kenyan_context_ok: true,
              kenyan_context_note: 'OK',
              scope_status: row.verification_status === 'VERIFIED' ? 'CROSS_REFERENCED_SCOPE' : 'UNVERIFIED',
              failure_reasons: expl.trim().length >= 40 ? [] : ['EXPLANATION_TOO_SHORT']
            },
            provenance: {
              source_ids: row.source_reference ? [String(row.source_reference)] : ['SUPABASE_LESSONS'],
              scope_use_only: true,
              licence: 'Jifuno Original CBC Content',
              author_type: 'curriculum_pipeline',
              generation_date: row.created_at || nowIso,
              model: 'supabase-curriculum-store',
              reviewer: null,
              status
            },
            createdAt: row.created_at || nowIso,
            updatedAt: row.updated_at || nowIso
          };
          this.items.set(item.id, item);
          hydratedLessons++;
        }
      }

      if (!draftQuestionsRes.error && Array.isArray(draftQuestionsRes.data)) {
        for (const row of draftQuestionsRes.data) {
          if (!row?.id || this.items.has(row.id)) continue;
          const optsObj: Record<string, string> = {};
          if (Array.isArray(row.options)) {
            for (const o of row.options) {
              if (o && o.id) optsObj[String(o.id).toUpperCase()] = String(o.text ?? '');
            }
          }
          const subId = String(row.sub_strand_id || 'general');
          const inferredArea = /math/i.test(subId)
            ? 'Mathematics'
            : /kisw/i.test(subId)
            ? 'Kiswahili'
            : /eng/i.test(subId)
            ? 'English'
            : /sci/i.test(subId)
            ? 'Science & Technology'
            : /env/i.test(subId)
            ? 'Environmental Activities'
            : /agri/i.test(subId)
            ? 'Agriculture & Nutrition'
            : /cre|ire|hre/i.test(subId)
            ? 'Religious Education'
            : /pre-tech/i.test(subId)
            ? 'Pre-Technical Studies'
            : /soc/i.test(subId)
            ? 'Social Studies'
            : /crea|art/i.test(subId)
            ? 'Creative Arts & Sports'
            : 'General';

          const meta = row.metadata && typeof row.metadata === 'object' ? row.metadata : {};
          const metaBatchId = typeof meta.batch_id === 'string' && meta.batch_id.trim() ? meta.batch_id.trim() : null;
          const metaArea = typeof meta.learning_area === 'string' && meta.learning_area.trim() ? meta.learning_area.trim() : inferredArea;
          const metaStrand = typeof meta.strand === 'string' && meta.strand.trim() ? meta.strand.trim() : metaArea;
          const metaSubStrand = typeof meta.sub_strand === 'string' && meta.sub_strand.trim() ? meta.sub_strand.trim() : subId;
          const hasSwahili = Boolean(row.swahili_prompt && String(row.swahili_prompt).trim());
          const languageMode: 'BILINGUAL_EN_SW' | 'EN_ONLY' | 'SW_ONLY' =
            hasSwahili
              ? (/kiswahili/i.test(metaArea) && String(row.prompt || '').trim() === String(row.swahili_prompt || '').trim()
                  ? 'SW_ONLY'
                  : 'BILINGUAL_EN_SW')
              : 'EN_ONLY';

          const isApproved = row.verification_status === 'VERIFIED';
          const status: ContentReviewStatus = isApproved ? 'APPROVED' : 'PENDING_ADMIN_REVIEW';
          const expl = String(row.explanation || '');
          const item: ContentReviewItem = {
            id: row.id,
            itemType: 'QUESTION',
            gradeId: row.grade_id || 'grade-1',
            learningArea: metaArea,
            strand: metaStrand,
            subStrand: metaSubStrand,
            topicId: subId,
            topicTitle: metaSubStrand,
            scopeStatus: row.verification_status === 'VERIFIED' ? 'CROSS_REFERENCED_SCOPE' : 'UNVERIFIED',
            scopeSourceUrls: row.source_reference ? [String(row.source_reference)] : [],
            difficulty: row.difficulty || 'MEDIUM',
            batchId: metaBatchId,
            languageMode,
            status,
            currentVersion: 1,
            publishedVersion: null,
            publishedVersionId: null,
            publishedContentHash: null,
            content: {
              prompt: row.prompt || '',
              swahili_prompt: row.swahili_prompt || undefined,
              story_scenario: row.story_scenario || undefined,
              swahili_story_scenario: row.swahili_story_scenario || undefined,
              options: optsObj,
              correct_option: row.correct_option_id ? String(row.correct_option_id).toUpperCase() : '',
              explanation: expl,
              answer_explanation: expl,
              swahili_explanation: row.swahili_explanation || undefined,
              hint: row.hint || undefined,
              swahili_hint: row.swahili_hint || undefined
            },
            qualityChecks: {
              checks_passed: Boolean(row.prompt && expl.trim().length >= 15),
              similarity_score: 0,
              similarity_sources_compared: [],
              similarity_ok: true,
              similarity_note: 'OK',
              duplicate_ok: true,
              duplicate_note: 'OK',
              kenyan_context_ok: true,
              kenyan_context_note: 'OK',
              scope_status: row.verification_status === 'VERIFIED' ? 'CROSS_REFERENCED_SCOPE' : 'UNVERIFIED',
              failure_reasons: row.prompt && expl.trim().length >= 15 ? [] : ['MISSING_PROMPT_OR_EXPLANATION']
            },
            provenance: {
              source_ids: row.source_reference ? [String(row.source_reference)] : ['SUPABASE_QUESTIONS'],
              scope_use_only: true,
              licence: 'Jifuno Original CBC Content',
              author_type: 'curriculum_pipeline',
              generation_date: row.created_at || nowIso,
              model: 'supabase-curriculum-store',
              reviewer: null,
              status
            },
            createdAt: row.created_at || nowIso,
            updatedAt: row.updated_at || nowIso
          };
          this.items.set(item.id, item);
          hydratedQuestions++;
        }
      }

      if (!pubCountRes.error && typeof pubCountRes.count === 'number') {
        this.supabasePublishedQuestionCount = pubCountRes.count;
      }

      this.lastSupabaseHydrationMs = nowMs;
      return {
        hydratedLessons,
        hydratedQuestions,
        publishedVerifiedQuestions: this.supabasePublishedQuestionCount
      };
    } catch (err) {
      console.warn('[ContentReviewService] Supabase hydration failed cleanly:', err);
      return { hydratedLessons: 0, hydratedQuestions: 0, publishedVerifiedQuestions: 0 };
    }
  }

  public getOverview(): ContentReviewOverview {
    const all = Array.from(this.items.values());
    const unverifiedMap = new Map<string, { topicId: string; topicTitle: string; gradeId: string; learningArea: string }>();
    const grades = new Set<string>();
    const learningAreas = new Set<string>();
    const strands = new Set<string>();
    const subStrands = new Set<string>();

    let draftCount = 0;
    let pendingAdminReview = 0;
    let revisionRequired = 0;
    let rejectedCount = 0;
    let approvedCount = 0;
    let publishedCount = 0;
    let archivedCount = 0;

    for (const item of all) {
      grades.add(item.gradeId);
      learningAreas.add(item.learningArea);
      strands.add(item.strand);
      if (item.subStrand) subStrands.add(item.subStrand);
      if (item.scopeStatus === 'UNVERIFIED' && !unverifiedMap.has(item.topicId)) {
        unverifiedMap.set(item.topicId, {
          topicId: item.topicId,
          topicTitle: item.topicTitle,
          gradeId: item.gradeId,
          learningArea: item.learningArea
        });
      }
      if (item.status === 'DRAFT') draftCount++;
      else if (item.status === 'PENDING_ADMIN_REVIEW') pendingAdminReview++;
      else if (item.status === 'REVISION_REQUIRED') revisionRequired++;
      else if (item.status === 'REJECTED') rejectedCount++;
      else if (item.status === 'APPROVED') approvedCount++;
      else if (item.status === 'PUBLISHED') publishedCount++;
      else if (item.status === 'ARCHIVED') archivedCount++;
    }

    const effectivePublishedCount = publishedCount + this.supabasePublishedQuestionCount;

    return {
      totalGenerated: all.length + this.supabasePublishedQuestionCount,
      draftCount,
      pendingAdminReview,
      revisionRequired,
      rejectedCount,
      approvedCount,
      publishedCount: effectivePublishedCount,
      archivedCount,
      unverifiedTopicsCount: unverifiedMap.size,
      unverifiedTopics: Array.from(unverifiedMap.values()),
      facets: {
        grades: Array.from(grades).sort(),
        learningAreas: Array.from(learningAreas).sort(),
        strands: Array.from(strands).sort(),
        subStrands: Array.from(subStrands).sort()
      }
    };
  }

  public listItems(filters: ContentReviewFilters = {}): ContentReviewItem[] {
    const q = filters.search?.trim().toLowerCase() || '';
    return Array.from(this.items.values())
      .filter(item => {
        if (filters.gradeId && filters.gradeId !== 'ALL' && item.gradeId !== filters.gradeId) return false;
        if (filters.learningArea && filters.learningArea !== 'ALL' && item.learningArea !== filters.learningArea) return false;
        if (filters.strand && filters.strand !== 'ALL' && item.strand !== filters.strand) return false;
        if (filters.subStrand && filters.subStrand !== 'ALL' && item.subStrand !== filters.subStrand) return false;
        if (filters.status && filters.status !== 'ALL' && item.status !== filters.status) return false;
        if (filters.itemType && filters.itemType !== 'ALL' && item.itemType !== filters.itemType) return false;
        if (filters.scopeStatus && filters.scopeStatus !== 'ALL' && item.scopeStatus !== filters.scopeStatus) return false;
        if (q) {
          const hay = [
            item.id,
            item.topicTitle,
            item.strand,
            item.subStrand,
            item.content.title,
            item.content.prompt,
            item.content.explanation
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map(deepClone);
  }

  public getItemDetail(id: string): {
    item: ContentReviewItem;
    versions: ContentReviewVersion[];
    auditLogs: ContentReviewAuditEntry[];
  } | null {
    const item = this.items.get(id);
    if (!item) return null;
    const versions = (this.versions.get(id) || []).map(deepClone);
    const auditLogs = this.auditLogs
      .filter(a => a.contentItemId === id)
      .slice()
      .reverse()
      .map(deepClone);
    return { item: deepClone(item), versions, auditLogs };
  }

  public getAllAuditLogs(limit = 200): ContentReviewAuditEntry[] {
    return this.auditLogs.slice(-limit).reverse().map(deepClone);
  }

  public editItem(
    id: string,
    updates: Partial<ContentPayload>,
    actor: ContentReviewActor,
    reason?: string
  ): ServiceResult<ContentReviewItem> {
    const perm = canPerformContentReviewAction(actor, 'EDIT');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const item = this.items.get(id);
    if (!item) return { ok: false, statusCode: 404, error: 'Content item not found.' };
    if (item.status === 'PUBLISHED') {
      return {
        ok: false,
        statusCode: 409,
        error: 'Unpublish content before editing directly, or request a revision.'
      };
    }

    const prevStatus = item.status;
    const prevContent = deepClone(item.content);
    const mergedContent: ContentPayload = { ...prevContent, ...updates };
    const newChecks = runLocalQualityRevalidation(item, mergedContent);

    const nextVersion = item.currentVersion + 1;
    const nextStatus: ContentReviewStatus = newChecks.checks_passed ? 'PENDING_ADMIN_REVIEW' : 'DRAFT';

    item.content = mergedContent;
    item.qualityChecks = newChecks;
    item.currentVersion = nextVersion;
    item.status = nextStatus;
    item.provenance = {
      ...item.provenance,
      reviewer: null, // Editing invalidates prior approval; must be explicitly approved again
      status: nextStatus
    };
    item.updatedAt = new Date().toISOString();

    this.appendVersion(item.id, {
      versionNumber: nextVersion,
      statusAtSnapshot: nextStatus,
      wasApproved: false,
      contentSnapshot: item.content,
      qualityChecksSnapshot: item.qualityChecks,
      provenanceSnapshot: item.provenance,
      createdBy: actor.adminId,
      revisionFeedback: reason || 'Admin manual edit',
      createdAt: item.updatedAt
    });

    this.recordAudit({
      contentItemId: item.id,
      versionNumber: nextVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'EDIT',
      previousStatus: prevStatus,
      newStatus: nextStatus,
      reason: reason || 'Admin edited content before approval',
      contentChanges: { changedFields: Object.keys(updates), checks_passed: newChecks.checks_passed }
    });

    return { ok: true, statusCode: 200, data: deepClone(item) };
  }

  public approveItem(
    id: string,
    actor: ContentReviewActor,
    note?: string
  ): ServiceResult<ContentReviewItem> {
    const perm = canPerformContentReviewAction(actor, 'REVIEW');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const cleanAdminId = (actor.adminId || '').trim().toLowerCase();
    if (
      !cleanAdminId ||
      /^(ai-|bot-|system|auto-|pipeline|cron|generator)/.test(cleanAdminId)
    ) {
      return { ok: false, statusCode: 403, error: 'AI-generated or automated system identities cannot approve content.' };
    }

    const item = this.items.get(id);
    if (!item) return { ok: false, statusCode: 404, error: 'Content item not found.' };

    if (item.status !== 'PENDING_ADMIN_REVIEW') {
      return {
        ok: false,
        statusCode: 400,
        error: `Only PENDING_ADMIN_REVIEW content can be approved (current status: ${item.status}).`
      };
    }

    if (!item.qualityChecks.checks_passed) {
      return {
        ok: false,
        statusCode: 400,
        error: `Cannot approve item: automated quality checks failed (${item.qualityChecks.failure_reasons.join('; ') || 'checks_passed=false'}).`
      };
    }

    if (item.itemType === 'QUESTION' && (item.qualityChecks.math_verified === false || item.qualityChecks.distractor_ok === false)) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Cannot approve question: math verification or distractor check failed.'
      };
    }

    const prevStatus = item.status;
    item.status = 'APPROVED';
    item.provenance = {
      ...item.provenance,
      reviewer: actor.adminId,
      status: 'APPROVED'
    };
    item.updatedAt = new Date().toISOString();

    // Record approved snapshot marker on a fresh immutable version list entry update
    const versionList = this.versions.get(item.id) || [];
    const updatedVersions = versionList.map(v =>
      v.versionNumber === item.currentVersion
        ? Object.freeze({ ...deepClone(v), wasApproved: true, statusAtSnapshot: 'APPROVED' as ContentReviewStatus })
        : v
    );
    this.versions.set(item.id, updatedVersions);

    this.recordAudit({
      contentItemId: item.id,
      versionNumber: item.currentVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'APPROVE',
      previousStatus: prevStatus,
      newStatus: 'APPROVED',
      reason: note || 'Approved by authorized administrator',
      contentChanges: { reviewer: actor.adminId }
    });

    return { ok: true, statusCode: 200, data: deepClone(item) };
  }

  /**
   * Bulk approval with mandatory explicit administrator confirmation.
   * Every item is still validated individually (checks_passed, PENDING_ADMIN_REVIEW)
   * and audited individually. Never auto-publishes.
   */
  public bulkApproveItems(
    itemIds: string[],
    actor: ContentReviewActor,
    confirmedExplicitly: boolean,
    note?: string
  ): ServiceResult<{ approvedIds: string[]; blocked: Array<{ id: string; reason: string }> }> {
    const perm = canPerformContentReviewAction(actor, 'REVIEW');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    if (confirmedExplicitly !== true) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Explicit administrator confirmation (confirmBulkApproval: true) is required for bulk approval.'
      };
    }

    if (!Array.isArray(itemIds) || itemIds.length === 0) {
      return { ok: false, statusCode: 400, error: 'At least one itemId is required for bulk approval.' };
    }

    const approvedIds: string[] = [];
    const blocked: Array<{ id: string; reason: string }> = [];

    for (const id of itemIds) {
      const res = this.approveItem(id, actor, note || 'Bulk approved with explicit admin confirmation');
      if (res.ok) {
        approvedIds.push(id);
      } else {
        blocked.push({ id, reason: res.error || 'Blocked' });
      }
    }

    return { ok: true, statusCode: 200, data: { approvedIds, blocked } };
  }

  /**
   * Bulk publication for ALREADY-APPROVED content only, with mandatory explicit
   * administrator confirmation and PUBLISH capability. Never auto-approves DRAFT/PENDING items.
   */
  public bulkPublishItems(
    itemIds: string[],
    actor: ContentReviewActor,
    confirmedExplicitly: boolean
  ): ServiceResult<{ publishedIds: string[]; blocked: Array<{ id: string; reason: string }> }> {
    const perm = canPerformContentReviewAction(actor, 'PUBLISH');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    if (confirmedExplicitly !== true) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Explicit administrator confirmation (confirmBulkPublish: true) is required for bulk publish.'
      };
    }

    if (!Array.isArray(itemIds) || itemIds.length === 0) {
      return { ok: false, statusCode: 400, error: 'At least one itemId is required for bulk publish.' };
    }

    const publishedIds: string[] = [];
    const blocked: Array<{ id: string; reason: string }> = [];

    for (const id of itemIds) {
      const res = this.publishItem(id, actor);
      if (res.ok) {
        publishedIds.push(id);
      } else {
        blocked.push({ id, reason: res.error || 'Blocked' });
      }
    }

    return { ok: true, statusCode: 200, data: { publishedIds, blocked } };
  }

  public rejectItem(
    id: string,
    actor: ContentReviewActor,
    reason: string
  ): ServiceResult<ContentReviewItem> {
    const perm = canPerformContentReviewAction(actor, 'REVIEW');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const cleanReason = (reason || '').trim();
    if (!cleanReason) {
      return { ok: false, statusCode: 400, error: 'A rejection reason is required.' };
    }

    const item = this.items.get(id);
    if (!item) return { ok: false, statusCode: 404, error: 'Content item not found.' };
    if (item.status === 'PUBLISHED') {
      return { ok: false, statusCode: 409, error: 'Unpublish content before rejecting.' };
    }

    const prevStatus = item.status;
    item.status = 'REJECTED';
    item.lastFeedback = cleanReason;
    item.provenance = {
      ...item.provenance,
      reviewer: actor.adminId,
      status: 'REJECTED'
    };
    item.updatedAt = new Date().toISOString();

    this.recordAudit({
      contentItemId: item.id,
      versionNumber: item.currentVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'REJECT',
      previousStatus: prevStatus,
      newStatus: 'REJECTED',
      reason: cleanReason,
      contentChanges: {}
    });

    return { ok: true, statusCode: 200, data: deepClone(item) };
  }

  public async requestRevision(
    id: string,
    actor: ContentReviewActor,
    feedback: string
  ): Promise<ServiceResult<ContentReviewItem>> {
    const perm = canPerformContentReviewAction(actor, 'REVIEW');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const cleanFeedback = (feedback || '').trim();
    if (!cleanFeedback) {
      return { ok: false, statusCode: 400, error: 'Administrator feedback is required when requesting revisions.' };
    }

    const item = this.items.get(id);
    if (!item) return { ok: false, statusCode: 404, error: 'Content item not found.' };
    if (item.status === 'PUBLISHED') {
      return { ok: false, statusCode: 409, error: 'Unpublish content before requesting a revision.' };
    }

    const prevStatus = item.status;
    const prevVersion = item.currentVersion;

    // Step 1: Transition to REVISION_REQUIRED & audit the request (original version stays preserved)
    item.status = 'REVISION_REQUIRED';
    item.lastFeedback = cleanFeedback;
    item.provenance.status = 'REVISION_REQUIRED';
    item.updatedAt = new Date().toISOString();

    this.recordAudit({
      contentItemId: item.id,
      versionNumber: prevVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'REQUEST_REVISION',
      previousStatus: prevStatus,
      newStatus: 'REVISION_REQUIRED',
      reason: cleanFeedback,
      contentChanges: { originalVersionPreserved: prevVersion }
    });

    // Step 2: Send feedback to content generator & rerun all automated quality checks
    const revised = await this.revisionGenerator({ item: deepClone(item), feedback: cleanFeedback });

    const nextVersion = prevVersion + 1;
    const nextStatus: ContentReviewStatus = 'PENDING_ADMIN_REVIEW';

    item.content = revised.revisedContent;
    item.qualityChecks = revised.qualityChecks;
    item.currentVersion = nextVersion;
    item.status = nextStatus;
    item.provenance = {
      ...item.provenance,
      model: revised.model || item.provenance.model,
      generation_date: new Date().toISOString(),
      reviewer: null,
      status: nextStatus
    };
    item.updatedAt = new Date().toISOString();

    // Step 3: Preserve new version alongside untouched original version(s)
    this.appendVersion(item.id, {
      versionNumber: nextVersion,
      statusAtSnapshot: nextStatus,
      wasApproved: false,
      contentSnapshot: item.content,
      qualityChecksSnapshot: item.qualityChecks,
      provenanceSnapshot: item.provenance,
      createdBy: actor.adminId,
      revisionFeedback: cleanFeedback,
      createdAt: item.updatedAt
    });

    this.recordAudit({
      contentItemId: item.id,
      versionNumber: nextVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'REVISION_GENERATED',
      previousStatus: 'REVISION_REQUIRED',
      newStatus: nextStatus,
      reason: `Generated revision v${nextVersion} from feedback and re-ran automated checks`,
      contentChanges: {
        fromVersion: prevVersion,
        toVersion: nextVersion,
        checks_passed: item.qualityChecks.checks_passed
      }
    });

    return { ok: true, statusCode: 200, data: deepClone(item) };
  }

  public publishItem(
    id: string,
    actor: ContentReviewActor
  ): ServiceResult<ContentReviewItem> {
    const perm = canPerformContentReviewAction(actor, 'PUBLISH');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const item = this.items.get(id);
    if (!item) return { ok: false, statusCode: 404, error: 'Content item not found.' };

    // Duplicate publish prevention (already published at this version)
    if (item.status === 'PUBLISHED' && item.publishedVersion === item.currentVersion) {
      return {
        ok: false,
        statusCode: 409,
        error: `Duplicate publishing prevented: ${item.id} v${item.currentVersion} is already PUBLISHED (${item.publishedVersionId}).`
      };
    }

    // Strict pre-publication gate: ONLY APPROVED content can become PUBLISHED
    if (item.status !== 'APPROVED') {
      return {
        ok: false,
        statusCode: 400,
        error: `Publishing blocked: only APPROVED content can be published (current status: ${item.status}).`
      };
    }

    if (!item.gradeId?.trim() || !item.learningArea?.trim() || !item.strand?.trim()) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Publishing blocked: grade, learning area, and strand metadata are required.'
      };
    }

    if (!item.provenance.reviewer) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Publishing blocked: an explicit human admin reviewer approval is required.'
      };
    }

    // Verify an immutable APPROVE audit entry exists for this exact item, version, and reviewer
    // so a forged non-empty reviewer string alone can NEVER establish approval.
    const hasVerifiedApprovalAudit = this.auditLogs.some(
      log =>
        log.contentItemId === item.id &&
        log.versionNumber === item.currentVersion &&
        log.action === 'APPROVE' &&
        log.newStatus === 'APPROVED' &&
        log.adminId === item.provenance.reviewer
    );
    if (!hasVerifiedApprovalAudit) {
      return {
        ok: false,
        statusCode: 403,
        error: 'Publishing blocked: reviewer field is not backed by an immutable APPROVE audit record.'
      };
    }

    if (!item.qualityChecks.checks_passed) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Publishing blocked: automated quality checks have not passed.'
      };
    }

    if (item.itemType === 'QUESTION') {
      if (!item.content.prompt?.trim() || !item.content.correct_option || !item.content.answer_explanation?.trim()) {
        return { ok: false, statusCode: 400, error: 'Publishing blocked: incomplete question metadata.' };
      }
      if (item.qualityChecks.math_verified === false || item.qualityChecks.distractor_ok === false) {
        return { ok: false, statusCode: 400, error: 'Publishing blocked: answer correctness checks failed.' };
      }
    } else if (!item.content.title?.trim() || !item.content.explanation?.trim()) {
      return { ok: false, statusCode: 400, error: 'Publishing blocked: incomplete lesson metadata.' };
    }

    const contentHash = computeContentHash(item);
    for (const existing of this.items.values()) {
      if (
        existing.id !== item.id &&
        existing.status === 'PUBLISHED' &&
        existing.publishedContentHash === contentHash
      ) {
        return {
          ok: false,
          statusCode: 409,
          error: `Duplicate publishing prevented: identical content is already PUBLISHED under ${existing.id}.`
        };
      }
    }

    const now = new Date().toISOString();
    const versionId = `${item.id}-v${item.currentVersion}-${contentHash.slice(0, 8)}`;

    item.status = 'PUBLISHED';
    item.publishedVersion = item.currentVersion;
    item.publishedVersionId = versionId;
    item.publishedContentHash = contentHash;
    item.publishedAt = now;
    item.unpublishedAt = null;
    item.provenance.status = 'PUBLISHED';
    item.updatedAt = now;
    this.publicationEpoch++;

    this.recordAudit({
      contentItemId: item.id,
      versionNumber: item.currentVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'PUBLISH',
      previousStatus: 'APPROVED',
      newStatus: 'PUBLISHED',
      reason: `Published version ${versionId}`,
      contentChanges: { publishedVersionId: versionId, publishedVersion: item.currentVersion }
    });

    return { ok: true, statusCode: 200, data: deepClone(item) };
  }

  public unpublishItem(
    id: string,
    actor: ContentReviewActor,
    reason: string
  ): ServiceResult<ContentReviewItem> {
    const perm = canPerformContentReviewAction(actor, 'UNPUBLISH');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const cleanReason = (reason || '').trim();
    if (!cleanReason) {
      return { ok: false, statusCode: 400, error: 'A reason is required to unpublish content.' };
    }

    const item = this.items.get(id);
    if (!item) return { ok: false, statusCode: 404, error: 'Content item not found.' };
    if (item.status !== 'PUBLISHED') {
      return { ok: false, statusCode: 400, error: 'Only PUBLISHED content can be unpublished.' };
    }

    const now = new Date().toISOString();
    const prevVersionId = item.publishedVersionId;
    item.status = 'APPROVED';
    item.unpublishedAt = now;
    item.publishedContentHash = null;
    item.provenance.status = 'APPROVED';
    item.updatedAt = now;
    this.publicationEpoch++;

    this.recordAudit({
      contentItemId: item.id,
      versionNumber: item.currentVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'UNPUBLISH',
      previousStatus: 'PUBLISHED',
      newStatus: 'APPROVED',
      reason: cleanReason,
      contentChanges: { unpublishedVersionId: prevVersionId }
    });

    return { ok: true, statusCode: 200, data: deepClone(item) };
  }

  public rollbackItem(
    id: string,
    targetVersion: number,
    actor: ContentReviewActor,
    reason: string
  ): ServiceResult<ContentReviewItem> {
    const perm = canPerformContentReviewAction(actor, 'ROLLBACK');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const cleanReason = (reason || '').trim();
    if (!cleanReason) {
      return { ok: false, statusCode: 400, error: 'A reason is required to roll back published content.' };
    }

    const item = this.items.get(id);
    if (!item) return { ok: false, statusCode: 404, error: 'Content item not found.' };

    const versions = this.versions.get(id) || [];
    const target = versions.find(v => v.versionNumber === targetVersion);
    if (!target) {
      return { ok: false, statusCode: 404, error: `Version v${targetVersion} not found for ${id}.` };
    }
    if (!target.wasApproved || !target.qualityChecksSnapshot.checks_passed) {
      return {
        ok: false,
        statusCode: 400,
        error: `Rollback blocked: version v${targetVersion} was never approved with passing checks.`
      };
    }

    const prevStatus = item.status;
    const prevVersion = item.currentVersion;
    const now = new Date().toISOString();
    const restoredContent = deepClone(target.contentSnapshot);
    const contentHash = computeContentHash({
      itemType: item.itemType,
      gradeId: item.gradeId,
      learningArea: item.learningArea,
      content: restoredContent
    });
    const rollbackVersionId = `${item.id}-v${targetVersion}-rb-${contentHash.slice(0, 8)}`;

    item.content = restoredContent;
    item.qualityChecks = deepClone(target.qualityChecksSnapshot);
    item.publishedVersion = targetVersion;
    item.publishedVersionId = rollbackVersionId;
    item.publishedContentHash = contentHash;
    item.status = 'PUBLISHED';
    item.publishedAt = now;
    item.unpublishedAt = null;
    item.provenance = {
      ...deepClone(target.provenanceSnapshot),
      reviewer: actor.adminId,
      status: 'PUBLISHED'
    };
    item.updatedAt = now;
    this.publicationEpoch++;

    this.recordAudit({
      contentItemId: item.id,
      versionNumber: targetVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'ROLLBACK',
      previousStatus: prevStatus,
      newStatus: 'PUBLISHED',
      reason: cleanReason,
      contentChanges: {
        rolledBackFromVersion: prevVersion,
        restoredVersion: targetVersion,
        publishedVersionId: rollbackVersionId
      }
    });

    return { ok: true, statusCode: 200, data: deepClone(item) };
  }

  public archiveItem(
    id: string,
    actor: ContentReviewActor,
    reason?: string
  ): ServiceResult<ContentReviewItem> {
    const perm = canPerformContentReviewAction(actor, 'REVIEW');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const item = this.items.get(id);
    if (!item) return { ok: false, statusCode: 404, error: 'Content item not found.' };
    if (item.status === 'PUBLISHED') {
      return { ok: false, statusCode: 409, error: 'Unpublish content before archiving.' };
    }

    const prevStatus = item.status;
    item.status = 'ARCHIVED';
    item.provenance.status = 'ARCHIVED';
    item.updatedAt = new Date().toISOString();

    this.recordAudit({
      contentItemId: item.id,
      versionNumber: item.currentVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'ARCHIVE',
      previousStatus: prevStatus,
      newStatus: 'ARCHIVED',
      reason: reason?.trim() || 'Archived by administrator',
      contentChanges: {}
    });

    return { ok: true, statusCode: 200, data: deepClone(item) };
  }
}

export const contentReviewService = new ContentReviewService({ autoSeedFromDisk: true });
