/**
 * Phase H.3 / H.3.1: Hardened PostgreSQL-Backed Admin Curriculum Review & Governance Workflow.
 *
 * Executes all curriculum review, approval, rejection, revision, bulk review, publication,
 * unpublish, edit, rollback, archive, version history, and audit operations directly
 * against PostgreSQL (`public.content_review_items`, `public.content_review_versions`,
 * `public.content_review_audit_logs`) via `PostgresContentReviewRepository`.
 *
 * Security & Concurrency Invariants:
 *  - Server-side RBAC enforced on every operation via `canPerformContentReviewAction`.
 *  - Optimistic compare-and-swap (`updateItemOptimistic`) guards EVERY state transition
 *    against concurrent race conditions (returns 409 Conflict if status/version changed).
 *  - `content_admin` (canPublishContent = false) can review (approve/reject/edit) but NEVER publish.
 *  - `super_admin` can publish ONLY `APPROVED` content backed by an immutable `APPROVE` audit event.
 *  - Pending, Draft, Revision-Required, Rejected, and Archived content can NEVER be published.
 *  - Meaningful rejection reason (>= 10 chars, >= 2 words, non-repetitive) is mandatory.
 *  - Controlled bulk review caps batch size (max 50), requires explicit confirmation,
 *    validates, atomically transitions & audits every item individually, and NEVER auto-publishes.
 *  - Duplicate publishing is prevented by version check, optimistic CAS, and SHA-256 content hash check.
 *  - Local quality revalidation runs on edits and revisions so PostgreSQL and in-memory modes never diverge.
 */

import crypto from 'crypto';
import {
  ContentItemType,
  ContentPayload,
  ContentReviewActor,
  ContentReviewAuditEntry,
  ContentReviewItem,
  ContentReviewOverview,
  ContentReviewStatus,
  ContentReviewVersion
} from '../src/types/contentReview.js';
import { canPerformContentReviewAction } from './contentReviewAuth.js';
import {
  ContentReviewFilters,
  runLocalQualityRevalidation,
  ServiceResult,
  validateMeaningfulReason
} from './contentReviewService.js';
import { PostgresContentReviewRepository } from './postgresGovernanceRepository.js';

export const MIN_REJECTION_REASON_LENGTH = 10;
export const MAX_BULK_REVIEW_BATCH_SIZE = 50;

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CONCURRENT_CONFLICT_MSG =
  'Concurrent modification detected: item status or version changed. Refresh and try again.';

function isUuid(val: string | null | undefined): boolean {
  return typeof val === 'string' && UUID_REGEX.test(val.trim());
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

function isAutomatedIdentity(adminId: string): boolean {
  const clean = (adminId || '').trim().toLowerCase();
  return !clean || /^(ai-|bot-|system|auto-|pipeline|cron|generator)/.test(clean);
}

export class PostgresContentReviewWorkflow {
  constructor(private readonly repo: PostgresContentReviewRepository) {}

  private async ensureVersionSnapshotExists(
    item: ContentReviewItem,
    actorId: string,
    revisionFeedback?: string | null
  ): Promise<void> {
    const exists = await this.repo.hasVersion(item.id, item.currentVersion);
    if (exists) return;

    await this.repo.insertVersionSnapshot(item.id, {
      versionNumber: item.currentVersion,
      statusAtSnapshot: item.status,
      wasApproved: item.status === 'APPROVED' || item.status === 'PUBLISHED',
      contentSnapshot: item.content,
      qualityChecksSnapshot: item.qualityChecks,
      provenanceSnapshot: item.provenance,
      createdBy: isUuid(actorId) ? actorId : (null as unknown as string),
      revisionFeedback: revisionFeedback ?? null,
      createdAt: item.updatedAt || new Date().toISOString()
    });
  }

  public async getOverview(): Promise<ContentReviewOverview> {
    const all = await this.repo.listItems();
    const unverifiedMap = new Map<string, { topicId: string; topicTitle: string; gradeId: string; learningArea: string }>();
    const grades = new Set<string>();
    const learningAreas = new Set<string>();
    const strands = new Set<string>();
    const subStrands = new Set<string>();
    const waves = new Set<number>();
    const batchIds = new Set<string>();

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
      if (typeof item.content.wave === 'number') waves.add(item.content.wave);
      if (item.content.batchId) batchIds.add(item.content.batchId);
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

    return {
      totalGenerated: all.length,
      draftCount,
      pendingAdminReview,
      revisionRequired,
      rejectedCount,
      approvedCount,
      publishedCount,
      archivedCount,
      unverifiedTopicsCount: unverifiedMap.size,
      unverifiedTopics: Array.from(unverifiedMap.values()),
      facets: {
        grades: Array.from(grades).sort(),
        learningAreas: Array.from(learningAreas).sort(),
        strands: Array.from(strands).sort(),
        subStrands: Array.from(subStrands).sort(),
        waves: Array.from(waves).sort((a, b) => a - b),
        batchIds: Array.from(batchIds).sort()
      }
    };
  }

  public async listItems(filters: ContentReviewFilters = {}): Promise<ContentReviewItem[]> {
    const rows = await this.repo.listItems({
      gradeId: filters.gradeId,
      learningArea: filters.learningArea,
      status: filters.status,
      itemType: filters.itemType
    });

    const q = filters.search?.trim().toLowerCase() || '';
    return rows
      .filter(item => {
        if (filters.strand && filters.strand !== 'ALL' && item.strand !== filters.strand) return false;
        if (filters.subStrand && filters.subStrand !== 'ALL' && item.subStrand !== filters.subStrand) return false;
        if (filters.wave && filters.wave !== 'ALL' && String(item.content.wave ?? '') !== String(filters.wave)) return false;
        if (filters.batchId && filters.batchId !== 'ALL' && (item.content.batchId || '') !== filters.batchId) return false;
        if (filters.scopeStatus && filters.scopeStatus !== 'ALL' && item.scopeStatus !== filters.scopeStatus) return false;
        if (q) {
          const hay = [
            item.id,
            item.topicTitle,
            item.strand,
            item.subStrand,
            item.content.batchId,
            item.content.wave != null ? `wave ${item.content.wave}` : '',
            item.content.title,
            item.content.learningObjective,
            ...(item.content.learningObjectives || []),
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
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  public async getItemDetail(id: string): Promise<{
    item: ContentReviewItem;
    versions: ContentReviewVersion[];
    auditLogs: ContentReviewAuditEntry[];
  } | null> {
    const item = await this.repo.getItemById(id);
    if (!item) return null;

    const [rawVersions, auditLogs] = await Promise.all([
      this.repo.listVersions(id),
      this.repo.listAuditLogs({ itemId: id, limit: 200 })
    ]);

    const approvedVersions = new Set<number>(
      auditLogs
        .filter(a => a.action === 'APPROVE' && a.newStatus === 'APPROVED')
        .map(a => a.versionNumber)
    );

    const versions: ContentReviewVersion[] =
      rawVersions.length > 0
        ? rawVersions.map(v => ({
            ...v,
            wasApproved: v.wasApproved || approvedVersions.has(v.versionNumber)
          }))
        : [
            {
              versionNumber: item.currentVersion,
              statusAtSnapshot: item.status,
              wasApproved: approvedVersions.has(item.currentVersion),
              contentSnapshot: item.content,
              qualityChecksSnapshot: item.qualityChecks,
              provenanceSnapshot: item.provenance,
              createdBy: item.provenance.reviewer || item.provenance.model || 'pipeline',
              revisionFeedback: item.lastFeedback ?? null,
              createdAt: item.createdAt
            }
          ];

    return { item, versions, auditLogs };
  }

  public async getAllAuditLogs(limit = 100): Promise<ContentReviewAuditEntry[]> {
    return this.repo.listAuditLogs({ limit });
  }

  public async approveItem(
    id: string,
    actor: ContentReviewActor,
    note?: string
  ): Promise<ServiceResult<ContentReviewItem>> {
    const perm = canPerformContentReviewAction(actor, 'REVIEW');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    if (isAutomatedIdentity(actor.adminId)) {
      return { ok: false, statusCode: 403, error: 'AI-generated or automated system identities cannot approve content.' };
    }

    const item = await this.repo.getItemById(id);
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
        error: `Cannot approve item: automated quality checks failed (${item.qualityChecks.failure_reasons?.join('; ') || 'checks_passed=false'}).`
      };
    }

    if (item.itemType === 'QUESTION' && (item.qualityChecks.math_verified === false || item.qualityChecks.distractor_ok === false)) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Cannot approve question: math verification or distractor check failed.'
      };
    }

    await this.ensureVersionSnapshotExists(item, actor.adminId);

    const prevStatus = item.status;
    const now = new Date().toISOString();
    const updated: ContentReviewItem = {
      ...item,
      status: 'APPROVED',
      lastFeedback: note?.trim() || item.lastFeedback || null,
      provenance: {
        ...item.provenance,
        reviewer: actor.adminId,
        status: 'APPROVED'
      },
      updatedAt: now
    };

    const saved = await this.repo.updateItemOptimistic(updated, prevStatus, item.currentVersion);
    if (!saved) {
      return { ok: false, statusCode: 409, error: CONCURRENT_CONFLICT_MSG };
    }

    await this.repo.insertAuditLog({
      id: crypto.randomUUID(),
      contentItemId: saved.id,
      versionNumber: saved.currentVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'APPROVE',
      previousStatus: prevStatus,
      newStatus: 'APPROVED',
      reason: note?.trim() || 'Approved by authorized administrator',
      contentChanges: {
        reviewer: actor.adminId,
        reviewerName: actor.adminName || null,
        versionNumber: saved.currentVersion
      },
      timestamp: now
    });

    return { ok: true, statusCode: 200, data: saved };
  }

  public async rejectItem(
    id: string,
    actor: ContentReviewActor,
    reason: string
  ): Promise<ServiceResult<ContentReviewItem>> {
    const perm = canPerformContentReviewAction(actor, 'REVIEW');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const reasonCheck = validateMeaningfulReason(reason, MIN_REJECTION_REASON_LENGTH);
    if (!reasonCheck.valid) {
      return { ok: false, statusCode: 400, error: reasonCheck.error };
    }
    const cleanReason = reasonCheck.cleaned;

    const item = await this.repo.getItemById(id);
    if (!item) return { ok: false, statusCode: 404, error: 'Content item not found.' };
    if (item.status === 'PUBLISHED') {
      return { ok: false, statusCode: 409, error: 'Unpublish content before rejecting.' };
    }
    if (item.status === 'REJECTED' || item.status === 'ARCHIVED') {
      return { ok: false, statusCode: 400, error: `Cannot reject item from ${item.status} status.` };
    }

    await this.ensureVersionSnapshotExists(item, actor.adminId);

    const prevStatus = item.status;
    const now = new Date().toISOString();
    const updated: ContentReviewItem = {
      ...item,
      status: 'REJECTED',
      lastFeedback: cleanReason,
      provenance: {
        ...item.provenance,
        reviewer: actor.adminId,
        status: 'REJECTED'
      },
      updatedAt: now
    };

    const saved = await this.repo.updateItemOptimistic(updated, prevStatus, item.currentVersion);
    if (!saved) {
      return { ok: false, statusCode: 409, error: CONCURRENT_CONFLICT_MSG };
    }

    await this.repo.insertAuditLog({
      id: crypto.randomUUID(),
      contentItemId: saved.id,
      versionNumber: saved.currentVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'REJECT',
      previousStatus: prevStatus,
      newStatus: 'REJECTED',
      reason: cleanReason,
      contentChanges: {
        reviewer: actor.adminId,
        reviewerName: actor.adminName || null,
        versionNumber: saved.currentVersion
      },
      timestamp: now
    });

    return { ok: true, statusCode: 200, data: saved };
  }

  public async bulkApproveItems(
    itemIds: string[],
    actor: ContentReviewActor,
    confirmedExplicitly: boolean,
    note?: string
  ): Promise<ServiceResult<{ approvedIds: string[]; blocked: Array<{ id: string; reason: string }> }>> {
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

    const uniqueIds = Array.from(new Set(itemIds.map(x => String(x).trim()).filter(Boolean)));
    if (uniqueIds.length > MAX_BULK_REVIEW_BATCH_SIZE) {
      return {
        ok: false,
        statusCode: 400,
        error: `Controlled bulk review is limited to at most ${MAX_BULK_REVIEW_BATCH_SIZE} items per batch.`
      };
    }

    const approvedIds: string[] = [];
    const blocked: Array<{ id: string; reason: string }> = [];

    for (const id of uniqueIds) {
      const res = await this.approveItem(id, actor, note?.trim() || 'Bulk approved with explicit admin confirmation');
      if (res.ok) approvedIds.push(id);
      else blocked.push({ id, reason: res.error || 'Blocked' });
    }

    return { ok: true, statusCode: 200, data: { approvedIds, blocked } };
  }

  public async bulkRejectItems(
    itemIds: string[],
    actor: ContentReviewActor,
    confirmedExplicitly: boolean,
    reason: string
  ): Promise<ServiceResult<{ rejectedIds: string[]; blocked: Array<{ id: string; reason: string }> }>> {
    const perm = canPerformContentReviewAction(actor, 'REVIEW');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    if (confirmedExplicitly !== true) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Explicit administrator confirmation (confirmBulkRejection: true) is required for bulk rejection.'
      };
    }

    const reasonCheck = validateMeaningfulReason(reason, MIN_REJECTION_REASON_LENGTH);
    if (!reasonCheck.valid) {
      return { ok: false, statusCode: 400, error: reasonCheck.error };
    }
    const cleanReason = reasonCheck.cleaned;

    if (!Array.isArray(itemIds) || itemIds.length === 0) {
      return { ok: false, statusCode: 400, error: 'At least one itemId is required for bulk rejection.' };
    }

    const uniqueIds = Array.from(new Set(itemIds.map(x => String(x).trim()).filter(Boolean)));
    if (uniqueIds.length > MAX_BULK_REVIEW_BATCH_SIZE) {
      return {
        ok: false,
        statusCode: 400,
        error: `Controlled bulk review is limited to at most ${MAX_BULK_REVIEW_BATCH_SIZE} items per batch.`
      };
    }

    const rejectedIds: string[] = [];
    const blocked: Array<{ id: string; reason: string }> = [];

    for (const id of uniqueIds) {
      const res = await this.rejectItem(id, actor, cleanReason);
      if (res.ok) rejectedIds.push(id);
      else blocked.push({ id, reason: res.error || 'Blocked' });
    }

    return { ok: true, statusCode: 200, data: { rejectedIds, blocked } };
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

    const item = await this.repo.getItemById(id);
    if (!item) return { ok: false, statusCode: 404, error: 'Content item not found.' };
    if (item.status === 'PUBLISHED') {
      return { ok: false, statusCode: 409, error: 'Unpublish content before requesting a revision.' };
    }

    await this.ensureVersionSnapshotExists(item, actor.adminId);

    const prevStatus = item.status;
    const prevVersion = item.currentVersion;
    const nextVersion = prevVersion + 1;
    const now = new Date().toISOString();

    const revisedContent: ContentPayload = JSON.parse(JSON.stringify(item.content));
    const addendum = `Key point: ${cleanFeedback.replace(/\.+$/, '')}.`;
    if (item.itemType === 'LESSON') {
      const base = (revisedContent.explanation || '').trim();
      if (addendum.split(/\s+/).length <= 20 && !base.toLowerCase().includes(cleanFeedback.toLowerCase())) {
        revisedContent.explanation = `${base} ${addendum}`.trim();
      }
    } else {
      const base = (revisedContent.answer_explanation || '').trim();
      if (addendum.split(/\s+/).length <= 18 && !base.toLowerCase().includes(cleanFeedback.toLowerCase())) {
        revisedContent.answer_explanation = `${base} ${addendum}`.trim();
      }
    }

    const newChecks = runLocalQualityRevalidation(item, revisedContent);
    const nextStatus: ContentReviewStatus = newChecks.checks_passed ? 'PENDING_ADMIN_REVIEW' : 'DRAFT';

    const updated: ContentReviewItem = {
      ...item,
      content: revisedContent,
      qualityChecks: newChecks,
      currentVersion: nextVersion,
      status: nextStatus,
      lastFeedback: cleanFeedback,
      provenance: {
        ...item.provenance,
        reviewer: null,
        status: nextStatus
      },
      updatedAt: now
    };

    const saved = await this.repo.updateItemOptimistic(updated, prevStatus, prevVersion);
    if (!saved) {
      return { ok: false, statusCode: 409, error: CONCURRENT_CONFLICT_MSG };
    }

    await this.repo.insertAuditLog({
      id: crypto.randomUUID(),
      contentItemId: saved.id,
      versionNumber: prevVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'REQUEST_REVISION',
      previousStatus: prevStatus,
      newStatus: 'REVISION_REQUIRED',
      reason: cleanFeedback,
      contentChanges: { originalVersionPreserved: prevVersion },
      timestamp: now
    });

    await this.repo.insertVersionSnapshot(saved.id, {
      versionNumber: nextVersion,
      statusAtSnapshot: nextStatus,
      wasApproved: false,
      contentSnapshot: saved.content,
      qualityChecksSnapshot: saved.qualityChecks,
      provenanceSnapshot: saved.provenance,
      createdBy: isUuid(actor.adminId) ? actor.adminId : (null as unknown as string),
      revisionFeedback: cleanFeedback,
      createdAt: now
    });

    await this.repo.insertAuditLog({
      id: crypto.randomUUID(),
      contentItemId: saved.id,
      versionNumber: nextVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'REVISION_GENERATED',
      previousStatus: 'REVISION_REQUIRED',
      newStatus: nextStatus,
      reason: `Generated revision v${nextVersion} from feedback and re-ran automated checks`,
      contentChanges: { fromVersion: prevVersion, toVersion: nextVersion, checks_passed: newChecks.checks_passed },
      timestamp: now
    });

    return { ok: true, statusCode: 200, data: saved };
  }

  /**
   * Explicit Correction Request (PENDING_ADMIN_REVIEW -> REVISION_REQUIRED).
   * Holds the item in REVISION_REQUIRED (CORRECTION_REQUESTED) with mandatory admin feedback
   * until corrected and explicitly resubmitted via resubmitItem() or editItem().
   */
  public async requestCorrection(
    id: string,
    actor: ContentReviewActor,
    feedback: string
  ): Promise<ServiceResult<ContentReviewItem>> {
    const perm = canPerformContentReviewAction(actor, 'REVIEW');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const reasonCheck = validateMeaningfulReason(feedback, MIN_REJECTION_REASON_LENGTH);
    if (!reasonCheck.valid) {
      return { ok: false, statusCode: 400, error: reasonCheck.error };
    }
    const cleanFeedback = reasonCheck.cleaned;

    const item = await this.repo.getItemById(id);
    if (!item) return { ok: false, statusCode: 404, error: 'Content item not found.' };
    if (item.status !== 'PENDING_ADMIN_REVIEW') {
      return {
        ok: false,
        statusCode: 400,
        error: `Only PENDING_ADMIN_REVIEW content can be returned for correction (current status: ${item.status}).`
      };
    }

    await this.ensureVersionSnapshotExists(item, actor.adminId);

    const prevStatus = item.status;
    const now = new Date().toISOString();
    const updated: ContentReviewItem = {
      ...item,
      status: 'REVISION_REQUIRED',
      lastFeedback: cleanFeedback,
      provenance: {
        ...item.provenance,
        reviewer: actor.adminId,
        status: 'REVISION_REQUIRED'
      },
      updatedAt: now
    };

    const saved = await this.repo.updateItemOptimistic(updated, prevStatus, item.currentVersion);
    if (!saved) {
      return { ok: false, statusCode: 409, error: CONCURRENT_CONFLICT_MSG };
    }

    await this.repo.insertAuditLog({
      id: crypto.randomUUID(),
      contentItemId: saved.id,
      versionNumber: saved.currentVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'REQUEST_REVISION',
      previousStatus: prevStatus,
      newStatus: 'REVISION_REQUIRED',
      reason: cleanFeedback,
      contentChanges: {
        reviewer: actor.adminId,
        reviewerName: actor.adminName || null,
        versionNumber: saved.currentVersion,
        correctionRequested: true
      },
      timestamp: now
    });

    return { ok: true, statusCode: 200, data: saved };
  }

  /**
   * Explicit Resubmission (REVISION_REQUIRED -> PENDING_ADMIN_REVIEW).
   * Applies optional content corrections, re-runs quality checks, increments version,
   * snapshots the revised version, and logs SUBMIT_FOR_REVIEW.
   */
  public async resubmitItem(
    id: string,
    actor: ContentReviewActor,
    updates?: Partial<ContentPayload>,
    note?: string
  ): Promise<ServiceResult<ContentReviewItem>> {
    const perm = canPerformContentReviewAction(actor, 'EDIT');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const item = await this.repo.getItemById(id);
    if (!item) return { ok: false, statusCode: 404, error: 'Content item not found.' };
    if (item.status !== 'REVISION_REQUIRED') {
      return {
        ok: false,
        statusCode: 400,
        error: `Only REVISION_REQUIRED content can be resubmitted (current status: ${item.status}).`
      };
    }

    await this.ensureVersionSnapshotExists(item, actor.adminId);

    const prevStatus = item.status;
    const prevVersion = item.currentVersion;
    const mergedContent: ContentPayload =
      updates && typeof updates === 'object' ? { ...item.content, ...updates } : { ...item.content };
    const newChecks = runLocalQualityRevalidation(item, mergedContent);
    const nextVersion = prevVersion + 1;
    const nextStatus: ContentReviewStatus = newChecks.checks_passed ? 'PENDING_ADMIN_REVIEW' : 'DRAFT';
    const now = new Date().toISOString();
    const cleanNote = note?.trim() || 'Corrected and resubmitted for administrator review';

    const updated: ContentReviewItem = {
      ...item,
      content: mergedContent,
      qualityChecks: newChecks,
      currentVersion: nextVersion,
      status: nextStatus,
      lastFeedback: cleanNote,
      provenance: {
        ...item.provenance,
        reviewer: null,
        status: nextStatus
      },
      updatedAt: now
    };

    const saved = await this.repo.updateItemOptimistic(updated, prevStatus, prevVersion);
    if (!saved) {
      return { ok: false, statusCode: 409, error: CONCURRENT_CONFLICT_MSG };
    }

    await this.repo.insertVersionSnapshot(saved.id, {
      versionNumber: nextVersion,
      statusAtSnapshot: nextStatus,
      wasApproved: false,
      contentSnapshot: saved.content,
      qualityChecksSnapshot: saved.qualityChecks,
      provenanceSnapshot: saved.provenance,
      createdBy: isUuid(actor.adminId) ? actor.adminId : (null as unknown as string),
      revisionFeedback: cleanNote,
      createdAt: now
    });

    await this.repo.insertAuditLog({
      id: crypto.randomUUID(),
      contentItemId: saved.id,
      versionNumber: nextVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'SUBMIT_FOR_REVIEW',
      previousStatus: prevStatus,
      newStatus: nextStatus,
      reason: cleanNote,
      contentChanges: {
        fromVersion: prevVersion,
        toVersion: nextVersion,
        changedFields: updates ? Object.keys(updates) : [],
        checks_passed: newChecks.checks_passed,
        resubmitted: true
      },
      timestamp: now
    });

    return { ok: true, statusCode: 200, data: saved };
  }

  public async publishItem(
    id: string,
    actor: ContentReviewActor
  ): Promise<ServiceResult<ContentReviewItem>> {
    const perm = canPerformContentReviewAction(actor, 'PUBLISH');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const item = await this.repo.getItemById(id);
    if (!item) return { ok: false, statusCode: 404, error: 'Content item not found.' };

    // Duplicate publish prevention (same version already PUBLISHED)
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

    const hasVerifiedApprovalAudit = await this.repo.hasVerifiedApprovalAudit(
      item.id,
      item.currentVersion,
      item.provenance.reviewer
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
    const duplicateId = await this.repo.findPublishedByContentHash(contentHash, item.id);
    if (duplicateId) {
      return {
        ok: false,
        statusCode: 409,
        error: `Duplicate publishing prevented: identical content is already PUBLISHED under ${duplicateId}.`
      };
    }

    const now = new Date().toISOString();
    const versionId = `${item.id}-v${item.currentVersion}-${contentHash.slice(0, 8)}`;

    const updated: ContentReviewItem = {
      ...item,
      status: 'PUBLISHED',
      publishedVersion: item.currentVersion,
      publishedVersionId: versionId,
      publishedContentHash: contentHash,
      publishedAt: now,
      unpublishedAt: null,
      provenance: {
        ...item.provenance,
        status: 'PUBLISHED'
      },
      updatedAt: now
    };

    const saved = await this.repo.updateItemOptimistic(updated, 'APPROVED', item.currentVersion);
    if (!saved) {
      return { ok: false, statusCode: 409, error: CONCURRENT_CONFLICT_MSG };
    }

    await this.repo.insertAuditLog({
      id: crypto.randomUUID(),
      contentItemId: saved.id,
      versionNumber: saved.currentVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'PUBLISH',
      previousStatus: 'APPROVED',
      newStatus: 'PUBLISHED',
      reason: `Published version ${versionId}`,
      contentChanges: {
        publishedVersionId: versionId,
        publishedVersion: saved.currentVersion,
        publisherId: actor.adminId,
        publisherName: actor.adminName || null,
        approvedByReviewerId: item.provenance.reviewer
      },
      timestamp: now
    });

    return { ok: true, statusCode: 200, data: saved };
  }

  public async unpublishItem(
    id: string,
    actor: ContentReviewActor,
    reason: string
  ): Promise<ServiceResult<ContentReviewItem>> {
    const perm = canPerformContentReviewAction(actor, 'UNPUBLISH');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const cleanReason = (reason || '').trim();
    if (!cleanReason) {
      return { ok: false, statusCode: 400, error: 'A reason is required to unpublish content.' };
    }

    const item = await this.repo.getItemById(id);
    if (!item) return { ok: false, statusCode: 404, error: 'Content item not found.' };
    if (item.status !== 'PUBLISHED') {
      return { ok: false, statusCode: 400, error: 'Only PUBLISHED content can be unpublished.' };
    }

    const now = new Date().toISOString();
    const prevVersionId = item.publishedVersionId;
    const updated: ContentReviewItem = {
      ...item,
      status: 'APPROVED',
      unpublishedAt: now,
      publishedContentHash: null,
      provenance: {
        ...item.provenance,
        status: 'APPROVED'
      },
      updatedAt: now
    };

    const saved = await this.repo.updateItemOptimistic(updated, 'PUBLISHED', item.currentVersion);
    if (!saved) {
      return { ok: false, statusCode: 409, error: CONCURRENT_CONFLICT_MSG };
    }

    await this.repo.insertAuditLog({
      id: crypto.randomUUID(),
      contentItemId: saved.id,
      versionNumber: saved.currentVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'UNPUBLISH',
      previousStatus: 'PUBLISHED',
      newStatus: 'APPROVED',
      reason: cleanReason,
      contentChanges: { unpublishedVersionId: prevVersionId },
      timestamp: now
    });

    return { ok: true, statusCode: 200, data: saved };
  }

  public async editItem(
    id: string,
    updates: Partial<ContentPayload>,
    actor: ContentReviewActor,
    reason?: string
  ): Promise<ServiceResult<ContentReviewItem>> {
    const perm = canPerformContentReviewAction(actor, 'EDIT');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const item = await this.repo.getItemById(id);
    if (!item) return { ok: false, statusCode: 404, error: 'Content item not found.' };
    if (item.status === 'PUBLISHED') {
      return { ok: false, statusCode: 409, error: 'Unpublish content before editing directly, or request a revision.' };
    }

    await this.ensureVersionSnapshotExists(item, actor.adminId);

    const prevStatus = item.status;
    const prevVersion = item.currentVersion;
    const mergedContent: ContentPayload = { ...item.content, ...updates };
    const newChecks = runLocalQualityRevalidation(item, mergedContent);
    const nextVersion = prevVersion + 1;
    const nextStatus: ContentReviewStatus = newChecks.checks_passed ? 'PENDING_ADMIN_REVIEW' : 'DRAFT';
    const now = new Date().toISOString();

    const updated: ContentReviewItem = {
      ...item,
      content: mergedContent,
      qualityChecks: newChecks,
      currentVersion: nextVersion,
      status: nextStatus,
      lastFeedback: reason?.trim() || 'Admin manual edit',
      provenance: {
        ...item.provenance,
        reviewer: null, // Editing invalidates prior approval
        status: nextStatus
      },
      updatedAt: now
    };

    const saved = await this.repo.updateItemOptimistic(updated, prevStatus, prevVersion);
    if (!saved) {
      return { ok: false, statusCode: 409, error: CONCURRENT_CONFLICT_MSG };
    }

    await this.repo.insertVersionSnapshot(saved.id, {
      versionNumber: nextVersion,
      statusAtSnapshot: nextStatus,
      wasApproved: false,
      contentSnapshot: saved.content,
      qualityChecksSnapshot: saved.qualityChecks,
      provenanceSnapshot: saved.provenance,
      createdBy: isUuid(actor.adminId) ? actor.adminId : (null as unknown as string),
      revisionFeedback: reason?.trim() || 'Admin manual edit',
      createdAt: now
    });

    await this.repo.insertAuditLog({
      id: crypto.randomUUID(),
      contentItemId: saved.id,
      versionNumber: nextVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'EDIT',
      previousStatus: prevStatus,
      newStatus: nextStatus,
      reason: reason?.trim() || 'Admin edited content before approval',
      contentChanges: {
        changedFields: Object.keys(updates),
        fromVersion: prevVersion,
        toVersion: nextVersion,
        checks_passed: newChecks.checks_passed
      },
      timestamp: now
    });

    return { ok: true, statusCode: 200, data: saved };
  }

  public async rollbackItem(
    id: string,
    targetVersion: number,
    actor: ContentReviewActor,
    reason: string
  ): Promise<ServiceResult<ContentReviewItem>> {
    const perm = canPerformContentReviewAction(actor, 'ROLLBACK');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const cleanReason = (reason || '').trim();
    if (!cleanReason) {
      return { ok: false, statusCode: 400, error: 'A reason is required to roll back published content.' };
    }

    const detail = await this.getItemDetail(id);
    if (!detail) return { ok: false, statusCode: 404, error: 'Content item not found.' };
    const { item, versions } = detail;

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
    const contentHash = computeContentHash({
      itemType: item.itemType,
      gradeId: item.gradeId,
      learningArea: item.learningArea,
      content: target.contentSnapshot
    });
    const rollbackVersionId = `${item.id}-v${targetVersion}-rb-${contentHash.slice(0, 8)}`;

    const updated: ContentReviewItem = {
      ...item,
      content: target.contentSnapshot,
      qualityChecks: target.qualityChecksSnapshot,
      publishedVersion: targetVersion,
      publishedVersionId: rollbackVersionId,
      publishedContentHash: contentHash,
      status: 'PUBLISHED',
      publishedAt: now,
      unpublishedAt: null,
      provenance: {
        ...target.provenanceSnapshot,
        reviewer: actor.adminId,
        status: 'PUBLISHED'
      },
      updatedAt: now
    };

    const saved = await this.repo.updateItemOptimistic(updated, prevStatus, prevVersion);
    if (!saved) {
      return { ok: false, statusCode: 409, error: CONCURRENT_CONFLICT_MSG };
    }

    await this.repo.insertAuditLog({
      id: crypto.randomUUID(),
      contentItemId: saved.id,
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
      },
      timestamp: now
    });

    return { ok: true, statusCode: 200, data: saved };
  }

  public async archiveItem(
    id: string,
    actor: ContentReviewActor,
    reason?: string
  ): Promise<ServiceResult<ContentReviewItem>> {
    const perm = canPerformContentReviewAction(actor, 'REVIEW');
    if (!perm.allowed) return { ok: false, statusCode: perm.statusCode, error: perm.reason };

    const item = await this.repo.getItemById(id);
    if (!item) return { ok: false, statusCode: 404, error: 'Content item not found.' };
    if (item.status === 'PUBLISHED') {
      return { ok: false, statusCode: 409, error: 'Unpublish content before archiving.' };
    }

    const prevStatus = item.status;
    const now = new Date().toISOString();
    const updated: ContentReviewItem = {
      ...item,
      status: 'ARCHIVED',
      provenance: {
        ...item.provenance,
        status: 'ARCHIVED'
      },
      updatedAt: now
    };

    const saved = await this.repo.updateItemOptimistic(updated, prevStatus, item.currentVersion);
    if (!saved) {
      return { ok: false, statusCode: 409, error: CONCURRENT_CONFLICT_MSG };
    }

    await this.repo.insertAuditLog({
      id: crypto.randomUUID(),
      contentItemId: saved.id,
      versionNumber: saved.currentVersion,
      adminId: actor.adminId,
      adminRole: actor.role,
      action: 'ARCHIVE',
      previousStatus: prevStatus,
      newStatus: 'ARCHIVED',
      reason: reason?.trim() || 'Archived by administrator',
      contentChanges: {},
      timestamp: now
    });

    return { ok: true, statusCode: 200, data: saved };
  }
}
