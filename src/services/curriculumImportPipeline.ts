/**
 * Phase 2: KICD Curriculum Import & Reconciliation Pipeline
 *
 * Accepts structured JSON or CSV files extracted from official KICD curriculum designs.
 * - Dry-run by default (dryRun = true)
 * - Validates schema without any hardcoded upper grade cap (gradeNumber >= 1)
 * - Detects duplicates and missing parents
 * - Produces a citation-backed reconciliation diff (added / changed / removed / unchanged / unverified)
 * - Never publishes content: all staged items land strictly as DRAFT.
 */

/**
 * Pure-TS deterministic 64-char hex checksum (isomorphic: works in Node, Edge, and Vite browser builds).
 */
function computeDeterministicChecksum(input: string): string {
  const seeds = [0x811c9dc5, 0x01000193, 0x9e3779b9, 0x85ebca6b, 0xc2b2ae35, 0x27d4eb2f, 0x165667b1, 0xd3a2646c];
  const out: string[] = [];
  for (let s = 0; s < seeds.length; s++) {
    let h = seeds[s] >>> 0;
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i) + ((i + s) & 0xff);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    out.push(h.toString(16).padStart(8, '0'));
  }
  return out.join('');
}

export type VerificationStatus = 'UNVERIFIED' | 'VERIFIED' | 'NEEDS_REVIEW';
export type ContentWorkflowStatus = 'DRAFT' | 'REVIEW' | 'PUBLISHED' | 'ARCHIVED';

export interface CurriculumImportRow {
  frameworkCode: string;
  gradeNumber: number;
  learningAreaCode: string;
  learningAreaName: string;
  strandCode: string;
  strandTitle: string;
  subStrandCode: string;
  subStrandTitle: string;
  outcomeCode: string;
  outcomeDescription: string;
  kicdCode?: string;
  sourceReference?: string;
  verificationStatus?: VerificationStatus;
}

export interface StagedOutcomeRecord {
  id: string;
  gradeId: string;
  gradeNumber: number;
  learningAreaCode: string;
  learningAreaName: string;
  strandCode: string;
  strandTitle: string;
  subStrandCode: string;
  subStrandTitle: string;
  outcomeCode: string;
  outcomeDescription: string;
  kicdCode?: string;
  sourceReference: string;
  verificationStatus: VerificationStatus;
  contentStatus: 'DRAFT';
}

export interface ValidationIssue {
  rowIndex: number;
  severity: 'ERROR' | 'WARNING';
  code:
    | 'INVALID_GRADE'
    | 'MISSING_FIELD'
    | 'MISSING_PARENT'
    | 'DUPLICATE_IN_BATCH'
    | 'MISSING_CITATION';
  message: string;
}

export interface ReconciliationItem {
  id: string;
  gradeId: string;
  learningAreaCode: string;
  outcomeCode: string;
  changeType: 'ADDED' | 'CHANGED' | 'REMOVED' | 'UNCHANGED' | 'UNVERIFIED';
  sourceReference: string;
  details?: string;
}

export interface CurriculumImportResult {
  dryRun: boolean;
  sourceFileName: string;
  sourceChecksum: string;
  valid: boolean;
  totalRowsParsed: number;
  stagedRecords: StagedOutcomeRecord[];
  issues: ValidationIssue[];
  reconciliation: {
    added: ReconciliationItem[];
    changed: ReconciliationItem[];
    removed: ReconciliationItem[];
    unchanged: ReconciliationItem[];
    unverified: ReconciliationItem[];
  };
  summary: {
    addedCount: number;
    changedCount: number;
    removedCount: number;
    unchangedCount: number;
    unverifiedCount: number;
    errorCount: number;
    warningCount: number;
  };
}

function makeOutcomeId(row: CurriculumImportRow): string {
  const clean = (s: string) =>
    String(s || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  return `lo-g${row.gradeNumber}-${clean(row.learningAreaCode)}-${clean(row.strandCode)}-${clean(row.subStrandCode)}-${clean(row.outcomeCode)}`;
}

/**
 * Parses RFC-4180-style CSV text (supports quoted fields with commas) into CurriculumImportRow[].
 */
export function parseCurriculumCsv(csvText: string): CurriculumImportRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0 && !l.startsWith('#'));

  if (lines.length < 2) return [];

  const splitCsvLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitCsvLine(lines[0]);
  const rows: CurriculumImportRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rec[h] = cols[idx] ?? '';
    });
    rows.push({
      frameworkCode: rec.frameworkCode || 'KICD_CBC_CBE',
      gradeNumber: Number(rec.gradeNumber),
      learningAreaCode: rec.learningAreaCode || '',
      learningAreaName: rec.learningAreaName || '',
      strandCode: rec.strandCode || '',
      strandTitle: rec.strandTitle || '',
      subStrandCode: rec.subStrandCode || '',
      subStrandTitle: rec.subStrandTitle || '',
      outcomeCode: rec.outcomeCode || '',
      outcomeDescription: rec.outcomeDescription || '',
      kicdCode: rec.kicdCode || undefined,
      sourceReference: rec.sourceReference || '',
      verificationStatus: (rec.verificationStatus as VerificationStatus) || undefined
    });
  }

  return rows;
}

/**
 * Validates, deduplicates, reconciles, and stages a curriculum import batch.
 * Defaults strictly to dryRun = true and NEVER publishes records.
 */
export function runCurriculumImportPipeline(params: {
  sourceFileName: string;
  rawContent: string;
  format: 'json' | 'csv';
  existingRecords?: StagedOutcomeRecord[];
  allowedGradeIds?: string[];
  dryRun?: boolean;
}): CurriculumImportResult {
  const dryRun = params.dryRun ?? true;
  const sourceChecksum = computeDeterministicChecksum(params.rawContent);

  let parsedRows: CurriculumImportRow[] = [];
  if (params.format === 'csv') {
    parsedRows = parseCurriculumCsv(params.rawContent);
  } else {
    const parsed = JSON.parse(params.rawContent);
    parsedRows = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.rows) ? parsed.rows : [];
  }

  const issues: ValidationIssue[] = [];
  const stagedRecords: StagedOutcomeRecord[] = [];
  const seenBatchIds = new Set<string>();
  const allowedGrades = params.allowedGradeIds ? new Set(params.allowedGradeIds) : null;

  parsedRows.forEach((row, idx) => {
    const rowNum = idx + 1;

    // 1. Grade validation: positive integer only, NO hardcoded upper cap
    if (!Number.isInteger(row.gradeNumber) || row.gradeNumber < 1) {
      issues.push({
        rowIndex: rowNum,
        severity: 'ERROR',
        code: 'INVALID_GRADE',
        message: `Row ${rowNum}: gradeNumber must be an integer >= 1 (received ${String(row.gradeNumber)}).`
      });
      return;
    }

    const gradeId = `grade-${row.gradeNumber}`;
    if (allowedGrades && !allowedGrades.has(gradeId)) {
      issues.push({
        rowIndex: rowNum,
        severity: 'ERROR',
        code: 'MISSING_PARENT',
        message: `Row ${rowNum}: parent grade '${gradeId}' does not exist in configured grades.`
      });
      return;
    }

    // 2. Parent hierarchy & required fields check
    const requiredPairs: [string, string][] = [
      ['learningAreaCode', row.learningAreaCode],
      ['learningAreaName', row.learningAreaName],
      ['strandCode', row.strandCode],
      ['strandTitle', row.strandTitle],
      ['subStrandCode', row.subStrandCode],
      ['subStrandTitle', row.subStrandTitle],
      ['outcomeCode', row.outcomeCode],
      ['outcomeDescription', row.outcomeDescription]
    ];

    let hasMissing = false;
    for (const [field, val] of requiredPairs) {
      if (!val || String(val).trim().length === 0) {
        const isParent = field.endsWith('Code') && field !== 'outcomeCode';
        issues.push({
          rowIndex: rowNum,
          severity: 'ERROR',
          code: isParent ? 'MISSING_PARENT' : 'MISSING_FIELD',
          message: `Row ${rowNum}: missing required ${field}.`
        });
        hasMissing = true;
      }
    }
    if (hasMissing) return;

    // 3. Duplicate detection within batch
    const id = makeOutcomeId(row);
    if (seenBatchIds.has(id)) {
      issues.push({
        rowIndex: rowNum,
        severity: 'ERROR',
        code: 'DUPLICATE_IN_BATCH',
        message: `Row ${rowNum}: duplicate outcome '${id}' inside import file.`
      });
      return;
    }
    seenBatchIds.add(id);

    // 4. Citation & verification enforcement (never mark VERIFIED without a citation)
    const citation = String(row.sourceReference || '').trim();
    let verificationStatus: VerificationStatus = 'UNVERIFIED';
    if (!citation) {
      issues.push({
        rowIndex: rowNum,
        severity: 'WARNING',
        code: 'MISSING_CITATION',
        message: `Row ${rowNum} (${id}): missing KICD sourceReference; forced to UNVERIFIED.`
      });
      verificationStatus = 'UNVERIFIED';
    } else if (row.verificationStatus === 'VERIFIED') {
      verificationStatus = 'VERIFIED';
    } else if (row.verificationStatus === 'NEEDS_REVIEW') {
      verificationStatus = 'NEEDS_REVIEW';
    } else {
      verificationStatus = 'UNVERIFIED';
    }

    // Every imported item ALWAYS lands as DRAFT (never auto-published)
    stagedRecords.push({
      id,
      gradeId,
      gradeNumber: row.gradeNumber,
      learningAreaCode: row.learningAreaCode.trim(),
      learningAreaName: row.learningAreaName.trim(),
      strandCode: row.strandCode.trim(),
      strandTitle: row.strandTitle.trim(),
      subStrandCode: row.subStrandCode.trim(),
      subStrandTitle: row.subStrandTitle.trim(),
      outcomeCode: row.outcomeCode.trim(),
      outcomeDescription: row.outcomeDescription.trim(),
      kicdCode: row.kicdCode?.trim() || undefined,
      sourceReference: citation,
      verificationStatus,
      contentStatus: 'DRAFT'
    });
  });

  // 5. Reconciliation diff against existing records
  const existingMap = new Map<string, StagedOutcomeRecord>();
  for (const ex of params.existingRecords || []) {
    existingMap.set(ex.id, ex);
  }

  const added: ReconciliationItem[] = [];
  const changed: ReconciliationItem[] = [];
  const removed: ReconciliationItem[] = [];
  const unchanged: ReconciliationItem[] = [];
  const unverified: ReconciliationItem[] = [];

  for (const rec of stagedRecords) {
    if (rec.verificationStatus !== 'VERIFIED') {
      unverified.push({
        id: rec.id,
        gradeId: rec.gradeId,
        learningAreaCode: rec.learningAreaCode,
        outcomeCode: rec.outcomeCode,
        changeType: 'UNVERIFIED',
        sourceReference: rec.sourceReference || 'MISSING_CITATION',
        details: 'Staged as DRAFT; requires official KICD verification before publishing.'
      });
    }

    const prev = existingMap.get(rec.id);
    if (!prev) {
      added.push({
        id: rec.id,
        gradeId: rec.gradeId,
        learningAreaCode: rec.learningAreaCode,
        outcomeCode: rec.outcomeCode,
        changeType: 'ADDED',
        sourceReference: rec.sourceReference || 'MISSING_CITATION'
      });
    } else if (
      prev.outcomeDescription !== rec.outcomeDescription ||
      prev.strandTitle !== rec.strandTitle ||
      prev.subStrandTitle !== rec.subStrandTitle ||
      prev.sourceReference !== rec.sourceReference
    ) {
      changed.push({
        id: rec.id,
        gradeId: rec.gradeId,
        learningAreaCode: rec.learningAreaCode,
        outcomeCode: rec.outcomeCode,
        changeType: 'CHANGED',
        sourceReference: rec.sourceReference || 'MISSING_CITATION',
        details: `Previous: "${prev.outcomeDescription}" -> New: "${rec.outcomeDescription}"`
      });
    } else {
      unchanged.push({
        id: rec.id,
        gradeId: rec.gradeId,
        learningAreaCode: rec.learningAreaCode,
        outcomeCode: rec.outcomeCode,
        changeType: 'UNCHANGED',
        sourceReference: rec.sourceReference || 'MISSING_CITATION'
      });
    }
  }

  for (const prev of params.existingRecords || []) {
    if (!seenBatchIds.has(prev.id)) {
      removed.push({
        id: prev.id,
        gradeId: prev.gradeId,
        learningAreaCode: prev.learningAreaCode,
        outcomeCode: prev.outcomeCode,
        changeType: 'REMOVED',
        sourceReference: prev.sourceReference || 'LEGACY'
      });
    }
  }

  const errorCount = issues.filter(i => i.severity === 'ERROR').length;
  const warningCount = issues.filter(i => i.severity === 'WARNING').length;

  return {
    dryRun,
    sourceFileName: params.sourceFileName,
    sourceChecksum,
    valid: errorCount === 0,
    totalRowsParsed: parsedRows.length,
    stagedRecords,
    issues,
    reconciliation: {
      added,
      changed,
      removed,
      unchanged,
      unverified
    },
    summary: {
      addedCount: added.length,
      changedCount: changed.length,
      removedCount: removed.length,
      unchangedCount: unchanged.length,
      unverifiedCount: unverified.length,
      errorCount,
      warningCount
    }
  };
}
