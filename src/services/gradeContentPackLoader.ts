/**
 * Milestone M5: Dynamic Per-Grade Content Pack Loader
 *
 * Loads only the learner's active grade pack on demand (protecting low-end
 * Android devices on 3G from downloading all 9 grades up front).
 * Returns an honest COMING_SOON_DRAFT status for grades whose official KICD
 * curriculum has not yet been verified & published.
 */

import { Question } from '../types/cbe.js';
import { isValidGradeId } from '../config/gradesConfig.js';

export interface GradeContentPackResult {
  gradeId: string;
  status: 'PUBLISHED' | 'COMING_SOON_DRAFT' | 'ERROR';
  questions: Question[];
  cached: boolean;
  message?: string;
}

const memoryCache = new Map<string, GradeContentPackResult>();

export function clearGradePackCache(): void {
  memoryCache.clear();
}

export async function loadGradeContentPack(
  gradeId: string,
  fetcher?: (url: string) => Promise<{ ok: boolean; status: number; json: () => Promise<any> }>
): Promise<GradeContentPackResult> {
  const normalized = String(gradeId || '').trim().toLowerCase();
  if (!isValidGradeId(normalized)) {
    return {
      gradeId: normalized,
      status: 'ERROR',
      questions: [],
      cached: false,
      message: `Invalid grade identifier: ${gradeId}`
    };
  }

  const cached = memoryCache.get(normalized);
  if (cached) {
    return { ...cached, cached: true };
  }

  const url = `/content/packs/v1/${normalized}-questions.json`;
  const doFetch = fetcher || (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null);

  if (!doFetch) {
    return {
      gradeId: normalized,
      status: 'COMING_SOON_DRAFT',
      questions: [],
      cached: false,
      message: `Content for ${normalized} is in DRAFT awaiting official KICD verification.`
    };
  }

  try {
    const res = await doFetch(url);
    if (!res.ok) {
      const draftResult: GradeContentPackResult = {
        gradeId: normalized,
        status: 'COMING_SOON_DRAFT',
        questions: [],
        cached: false,
        message: `Published curriculum pack for ${normalized} is pending KICD verification and human approval.`
      };
      memoryCache.set(normalized, draftResult);
      return draftResult;
    }

    const payload = await res.json();
    const questions: Question[] = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.questions)
      ? payload.questions
      : [];

    const result: GradeContentPackResult = {
      gradeId: normalized,
      status: questions.length > 0 ? 'PUBLISHED' : 'COMING_SOON_DRAFT',
      questions,
      cached: false
    };
    memoryCache.set(normalized, result);
    return result;
  } catch (err: any) {
    return {
      gradeId: normalized,
      status: 'ERROR',
      questions: [],
      cached: false,
      message: err?.message || 'Unable to load grade content pack offline.'
    };
  }
}
