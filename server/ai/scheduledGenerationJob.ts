/**
 * Jifuno Scheduled AI Question Generation Engine
 * Handles scheduled generation runs with distributed concurrency locking,
 * strict $0 budget caps, Supabase persistence with local JSON fallback,
 * and candidate review/publishing lifecycle.
 */

import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
// Server-side persistence must use the service-role client: the anon client carries no user session, so the
// admin-only row-level-security policies on ai_generation_runs / ai_question_candidates would reject every write.
import { supabaseServer as supabase, isPostgresPersistenceActive as isSupabaseConfigured } from '../postgresStore.js';
import { cbeDb } from '../cbeDb.js';
import { runQuestionGenerationBatch, AICandidateRecord, QuestionGenerationRunResult } from './questionGenerator.js';
import { sendSystemAlert } from '../alertWebhook.js';
import { Question } from '../../src/types/cbe.js';

const DATA_DIR = process.env.JIFUNO_DATA_DIR
  ? path.resolve(process.env.JIFUNO_DATA_DIR)
  : path.join(process.cwd(), 'data');
const CANDIDATES_STORE_FILE = path.join(DATA_DIR, 'ai_candidates_store.json');

// Local in-memory lock state fallback
let localLockAcquired = false;
let localLockAcquiredAt = 0;
const LOCK_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes max lock duration

export interface CandidateStoreSchema {
  runs: Array<{
    id: string;
    trigger_source: string;
    status: 'RUNNING' | 'COMPLETED' | 'FAILED' | 'SKIPPED';
    target_topics_count: number;
    allocated_questions: number;
    generated_questions: number;
    passed_questions: number;
    rejected_questions: number;
    tokens_used: number;
    cost_usd: number;
    error_message?: string;
    started_at: string;
    completed_at?: string;
    duration_ms?: number;
  }>;
  candidates: AICandidateRecord[];
}

function loadCandidateStore(): CandidateStoreSchema {
  try {
    if (fs.existsSync(CANDIDATES_STORE_FILE)) {
      const data = fs.readFileSync(CANDIDATES_STORE_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.warn('[AI Question Engine] Error reading candidate store file, initializing fresh store:', err);
  }
  return { runs: [], candidates: [] };
}

function saveCandidateStore(store: CandidateStoreSchema): void {
  try {
    const dir = path.dirname(CANDIDATES_STORE_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(CANDIDATES_STORE_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.error('[AI Question Engine] Error writing candidate store:', err);
  }
}

/**
 * Acquire generation lock across Supabase or in-process local state
 */
export async function acquireGenerationLock(runId: string): Promise<boolean> {
  // Check local lock timeout
  if (localLockAcquired && Date.now() - localLockAcquiredAt < LOCK_TIMEOUT_MS) {
    console.warn('[AI Question Engine] Local concurrency lock is already held.');
    return false;
  }

  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabase.rpc('acquire_ai_generation_lock', {
        p_run_id: runId,
        p_timeout_minutes: 10
      });
      if (!error && typeof data === 'boolean') {
        if (!data) return false;
      }
    } catch (err: any) {
      console.warn('[AI Question Engine] Supabase lock RPC warning, falling back to local lock:', err.message);
    }
  }

  localLockAcquired = true;
  localLockAcquiredAt = Date.now();
  return true;
}

/**
 * Release generation lock
 */
export async function releaseGenerationLock(runId: string): Promise<void> {
  localLockAcquired = false;
  localLockAcquiredAt = 0;

  if (isSupabaseConfigured()) {
    try {
      await supabase.rpc('release_ai_generation_lock', { p_run_id: runId });
    } catch (err: any) {
      console.warn('[AI Question Engine] Error releasing Supabase lock:', err.message);
    }
  }
}

/**
 * Execute a scheduled or manual AI generation batch
 */
export async function executeScheduledQuestionGeneration(options: {
  triggerSource?: 'CRON_WEEKLY' | 'CRON_DAILY' | 'ADMIN_MANUAL' | 'API';
  maxQuestions?: number;
  mockMode?: boolean;
} = {}): Promise<{
  success: boolean;
  skipped?: boolean;
  reason?: string;
  runResult?: QuestionGenerationRunResult;
  error?: string;
}> {
  const triggerSource = options.triggerSource || 'CRON_WEEKLY';

  // 1. Check feature toggle: must be explicitly enabled
  const isEnabled = process.env.ENABLE_AI_QUESTION_GENERATION === 'true';
  if (!isEnabled && !options.mockMode) {
    console.log('[AI Question Engine] Scheduled generation skipped: ENABLE_AI_QUESTION_GENERATION is not set to "true".');
    return {
      success: true,
      skipped: true,
      reason: 'AI Question Generation disabled via ENABLE_AI_QUESTION_GENERATION environment variable.'
    };
  }

  const runId = randomUUID();
  const startedAt = new Date().toISOString();

  // 2. Concurrency lock
  const lockAcquired = await acquireGenerationLock(runId);
  if (!lockAcquired) {
    return {
      success: false,
      error: 'Another AI question generation run is currently in progress.'
    };
  }

  const store = loadCandidateStore();
  const runEntry: CandidateStoreSchema['runs'][0] = {
    id: runId,
    trigger_source: triggerSource,
    status: 'RUNNING',
    target_topics_count: 0,
    allocated_questions: 0,
    generated_questions: 0,
    passed_questions: 0,
    rejected_questions: 0,
    tokens_used: 0,
    cost_usd: 0,
    started_at: startedAt
  };

  store.runs.unshift(runEntry);
  saveCandidateStore(store);

  // Record in Supabase if configured
  if (isSupabaseConfigured()) {
    try {
      await supabase.from('ai_generation_runs').insert({
        id: runId,
        trigger_source: triggerSource,
        status: 'RUNNING',
        started_at: startedAt,
        cost_usd: 0
      });
    } catch (err: any) {
      console.warn('[AI Question Engine] Supabase insert run warning:', err.message);
    }
  }

  try {
    // 3. Execute bounded generation batch (enforce max 20 questions hard ceiling)
    const maxQuestions = Math.min(options.maxQuestions ?? 20, 20);
    const runResult = await runQuestionGenerationBatch({
      runId,
      maxTotalQuestions: maxQuestions,
      mockMode: options.mockMode
    });

    // 4. Update run record
    runEntry.status = 'COMPLETED';
    runEntry.target_topics_count = runResult.gapAnalysis.targetTopicsCount;
    runEntry.allocated_questions = runResult.generation.totalRequested;
    runEntry.generated_questions = runResult.generation.totalGenerated;
    runEntry.passed_questions = runResult.generation.totalPassed;
    runEntry.rejected_questions = runResult.generation.totalRejected;
    runEntry.tokens_used = runResult.budget.tokensUsed;
    runEntry.completed_at = runResult.completedAt;
    runEntry.duration_ms = runResult.durationMs;

    // 5. Store all candidates
    const allCandidates = [...runResult.passedCandidates, ...runResult.rejectedCandidates];
    for (const cand of allCandidates) {
      store.candidates.unshift(cand);
    }
    // Cap in-memory history to last 500 candidates
    if (store.candidates.length > 500) {
      store.candidates = store.candidates.slice(0, 500);
    }
    saveCandidateStore(store);

    // Persist to Supabase if available
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('ai_generation_runs')
          .update({
            status: 'COMPLETED',
            target_strand_count: runResult.gapAnalysis.targetTopicsCount,
            allocated_questions: runResult.generation.totalRequested,
            generated_questions: runResult.generation.totalGenerated,
            passed_questions: runResult.generation.totalPassed,
            rejected_questions: runResult.generation.totalRejected,
            tokens_used: runResult.budget.tokensUsed,
            cost_usd: 0,
            duration_ms: runResult.durationMs,
            completed_at: runResult.completedAt
          })
          .eq('id', runId);

        if (allCandidates.length > 0) {
          const { error: insertError } = await supabase.from('ai_question_candidates').insert(
            allCandidates.map(c => ({
              id: c.id,
              run_id: c.run_id,
              grade: c.grade,
              subject: c.subject,
              topic: c.topic,
              sub_strand_id: c.sub_strand_id,
              strand_id: c.strand_id,
              question_type: c.question_type,
              question_text: c.question_text,
              options: c.options,
              correct_answer: c.correct_answer,
              explanation: c.explanation,
              difficulty: c.difficulty,
              quality_score: c.quality_score,
              validation_status: c.validation_status,
              validation_notes: c.validation_notes,
              arithmetic_verified: c.arithmetic_verified,
              status: c.status,
              rejection_reason: c.rejection_reason,
              model: c.model,
              tokens_used: c.tokens_used,
              generation_cost_usd: 0
            }))
          );
          if (insertError) {
            // Supabase returns errors instead of throwing; without this a missing table or blocked write is invisible.
            console.error('[AI Question Engine] Could not save candidates to Supabase:', insertError.message);
          }
        }
      } catch (err: any) {
        console.warn('[AI Question Engine] Supabase candidates sync error:', err.message);
      }
    }

    console.log(`[AI Question Engine] Run ${runId} completed. Generated: ${runResult.generation.totalGenerated}, Passed: ${runResult.generation.totalPassed}, Rejected: ${runResult.generation.totalRejected}`);

    return {
      success: true,
      runResult
    };
  } catch (err: any) {
    runEntry.status = 'FAILED';
    runEntry.error_message = err.message;
    runEntry.completed_at = new Date().toISOString();
    saveCandidateStore(store);

    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('ai_generation_runs')
          .update({
            status: 'FAILED',
            error_message: err.message,
            completed_at: new Date().toISOString()
          })
          .eq('id', runId);
      } catch (_) {}
    }

    sendSystemAlert({
      level: 'ERROR',
      title: 'Scheduled AI Question Generation Run Failed',
      message: `Run ${runId} aborted: ${err.message}`,
      metadata: { runId, triggerSource }
    });

    return {
      success: false,
      error: err.message
    };
  } finally {
    await releaseGenerationLock(runId);
  }
}

/**
 * List candidates with optional filters
 */
export async function getAICandidates(filters: {
  status?: string;
  grade?: number;
  subject?: string;
  limit?: number;
} = {}): Promise<AICandidateRecord[]> {
  const limit = filters.limit || 50;

  if (isSupabaseConfigured()) {
    try {
      let query = supabase.from('ai_question_candidates').select('*');
      if (filters.status) query = query.eq('status', filters.status);
      if (filters.grade) query = query.eq('grade', filters.grade);
      if (filters.subject) query = query.eq('subject', filters.subject);
      query = query.order('created_at', { ascending: false }).limit(limit);

      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        return data as AICandidateRecord[];
      }
    } catch (err: any) {
      console.warn('[AI Question Engine] Supabase get candidates error, using local store:', err.message);
    }
  }

  // Fallback to local store
  const store = loadCandidateStore();
  let results = store.candidates;
  if (filters.status) results = results.filter(c => c.status === filters.status);
  if (filters.grade) results = results.filter(c => c.grade === filters.grade);
  if (filters.subject) results = results.filter(c => c.subject.toLowerCase() === filters.subject!.toLowerCase());
  return results.slice(0, limit);
}

/**
 * Approve or Reject a candidate question
 */
export async function updateAICandidateStatus(
  candidateId: string,
  newStatus: 'APPROVED' | 'REJECTED' | 'ARCHIVED',
  rejectionReason?: string,
  reviewerId?: string
): Promise<AICandidateRecord | null> {
  const store = loadCandidateStore();
  const candidate = store.candidates.find(c => c.id === candidateId);
  if (!candidate) return null;

  candidate.status = newStatus;
  candidate.reviewed_by = reviewerId || 'admin';
  candidate.reviewed_at = new Date().toISOString();
  if (rejectionReason) {
    candidate.rejection_reason = rejectionReason;
  }
  saveCandidateStore(store);

  if (isSupabaseConfigured()) {
    try {
      await supabase
        .from('ai_question_candidates')
        .update({
          status: newStatus,
          rejection_reason: rejectionReason || candidate.rejection_reason,
          reviewed_by: reviewerId || 'admin',
          reviewed_at: candidate.reviewed_at
        })
        .eq('id', candidateId);
    } catch (err: any) {
      console.warn('[AI Question Engine] Supabase status update warning:', err.message);
    }
  }

  return candidate;
}

/**
 * Publish an approved candidate to the learner-facing bank
 */
export async function publishAICandidate(candidateId: string, reviewerId?: string): Promise<{
  success: boolean;
  publishedQuestion?: Question;
  error?: string;
}> {
  const store = loadCandidateStore();
  const candidate = store.candidates.find(c => c.id === candidateId);
  if (!candidate) {
    return { success: false, error: 'Candidate question not found.' };
  }

  if (candidate.validation_status === 'FAILED') {
    return { success: false, error: 'Cannot publish a question that failed quality gate validation.' };
  }

  // Construct official CBE Question
  const publishedId = `q-gen-${candidate.id.substring(0, 8)}`;
  const optionObjects = candidate.options.map((optText, idx) => ({
    id: `opt-${idx + 1}`,
    text: optText
  }));

  const correctOpt = optionObjects.find(o => o.text.trim() === candidate.correct_answer.trim()) || optionObjects[0];

  const publishedQuestion: Question = {
    id: publishedId,
    subStrandId: candidate.sub_strand_id || 'substrand-unknown',
    prompt: candidate.question_text,
    type: candidate.question_type as any,
    options: optionObjects,
    correctOptionId: correctOpt?.id,
    explanation: candidate.explanation,
    socraticHint: `Think carefully about ${candidate.topic} concepts learned in class.`,
    kenyanCulturalContext: `Kenyan CBE Grade ${candidate.grade} ${candidate.subject} context`,
    sourceType: 'AI_PRACTICE',
    difficulty: candidate.difficulty === 'EASY' ? 'EASY' : candidate.difficulty === 'HARD' ? 'ADVANCED' : 'MEDIUM',
    points: 10,
    contentStatus: 'PUBLISHED',
    reviewedBy: reviewerId || 'admin'
  };

  // Add to local database
  cbeDb.addQuestion(publishedQuestion);

  // Update candidate status
  candidate.status = 'PUBLISHED';
  candidate.reviewed_by = reviewerId || 'admin';
  candidate.reviewed_at = new Date().toISOString();
  saveCandidateStore(store);

  // Sync to Supabase if configured
  if (isSupabaseConfigured()) {
    try {
      // Use RPC if available
      const { data, error } = await supabase.rpc('publish_ai_candidate_question', {
        p_candidate_id: candidateId,
        p_reviewer_id: reviewerId || 'admin'
      });
      if (error) {
        // Fallback direct table inserts
        await supabase.from('questions').insert({
          id: publishedId,
          grade: candidate.grade,
          subject: candidate.subject,
          topic: candidate.topic,
          sub_strand_id: candidate.sub_strand_id,
          strand_id: candidate.strand_id,
          question_text: candidate.question_text,
          options: candidate.options,
          correct_answer: candidate.correct_answer,
          explanation: candidate.explanation,
          difficulty: candidate.difficulty,
          status: 'PUBLISHED',
          quality_score: candidate.quality_score,
          arithmetic_verified: candidate.arithmetic_verified
        });
        await supabase.from('ai_question_candidates').update({
          status: 'PUBLISHED',
          reviewed_by: reviewerId || 'admin',
          reviewed_at: candidate.reviewed_at
        }).eq('id', candidateId);
      }
    } catch (err: any) {
      console.warn('[AI Question Engine] Supabase publish warning:', err.message);
    }
  }

  return {
    success: true,
    publishedQuestion
  };
}
