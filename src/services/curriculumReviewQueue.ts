/**
 * Phase 2: Human-Approved Curriculum Review Queue & Audit Trail
 *
 * Enforces workflow: DRAFT -> REVIEW -> VERIFIED -> PUBLISHED
 * - Supports approve / reject / requestChanges per staged item
 * - Publishing is strictly blocked unless verificationStatus === 'VERIFIED',
 *   sourceReference is non-empty, and an explicit human approval phrase is provided
 *   per learning area.
 * - Records every transition in an immutable audit log.
 */

import { StagedOutcomeRecord, VerificationStatus } from './curriculumImportPipeline.js';

export type ReviewQueueStatus = 'DRAFT' | 'REVIEW' | 'VERIFIED' | 'PUBLISHED' | 'REJECTED' | 'CHANGES_REQUESTED';

export interface ReviewQueueItem {
  id: string;
  gradeId: string;
  learningAreaCode: string;
  learningAreaName: string;
  outcomeCode: string;
  outcomeDescription: string;
  sourceReference: string;
  verificationStatus: VerificationStatus;
  workflowStatus: ReviewQueueStatus;
  reviewerNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  publishedBy?: string;
  publishedAt?: string;
}

export interface ReviewAuditEntry {
  timestamp: string;
  actorId: string;
  action: 'STAGED' | 'APPROVED' | 'REJECTED' | 'REQUESTED_CHANGES' | 'PUBLISHED';
  entityId: string;
  learningAreaCode: string;
  notes?: string;
}

export class CurriculumReviewQueue {
  private items = new Map<string, ReviewQueueItem>();
  private auditLog: ReviewAuditEntry[] = [];

  public stageBatch(records: StagedOutcomeRecord[], actorId: string): number {
    let count = 0;
    const now = new Date().toISOString();
    for (const r of records) {
      this.items.set(r.id, {
        id: r.id,
        gradeId: r.gradeId,
        learningAreaCode: r.learningAreaCode,
        learningAreaName: r.learningAreaName,
        outcomeCode: r.outcomeCode,
        outcomeDescription: r.outcomeDescription,
        sourceReference: r.sourceReference,
        verificationStatus: r.verificationStatus,
        workflowStatus: 'DRAFT'
      });
      this.auditLog.push({
        timestamp: now,
        actorId,
        action: 'STAGED',
        entityId: r.id,
        learningAreaCode: r.learningAreaCode
      });
      count++;
    }
    return count;
  }

  public approveItem(
    itemId: string,
    actorId: string,
    sourceReferenceOverride?: string
  ): { ok: boolean; error?: string; item?: ReviewQueueItem } {
    const item = this.items.get(itemId);
    if (!item) return { ok: false, error: `Item '${itemId}' not found.` };

    const citation = (sourceReferenceOverride ?? item.sourceReference ?? '').trim();
    if (!citation) {
      return {
        ok: false,
        error: `Cannot verify/approve '${itemId}' without an official KICD sourceReference citation.`
      };
    }

    const now = new Date().toISOString();
    const updated: ReviewQueueItem = {
      ...item,
      sourceReference: citation,
      verificationStatus: 'VERIFIED',
      workflowStatus: 'VERIFIED',
      reviewedBy: actorId,
      reviewedAt: now
    };
    this.items.set(itemId, updated);
    this.auditLog.push({
      timestamp: now,
      actorId,
      action: 'APPROVED',
      entityId: itemId,
      learningAreaCode: item.learningAreaCode,
      notes: `Verified with citation: ${citation}`
    });
    return { ok: true, item: updated };
  }

  public rejectItem(itemId: string, actorId: string, reason: string): { ok: boolean; error?: string } {
    const item = this.items.get(itemId);
    if (!item) return { ok: false, error: `Item '${itemId}' not found.` };
    const now = new Date().toISOString();
    this.items.set(itemId, {
      ...item,
      verificationStatus: 'UNVERIFIED',
      workflowStatus: 'REJECTED',
      reviewerNotes: reason,
      reviewedBy: actorId,
      reviewedAt: now
    });
    this.auditLog.push({
      timestamp: now,
      actorId,
      action: 'REJECTED',
      entityId: itemId,
      learningAreaCode: item.learningAreaCode,
      notes: reason
    });
    return { ok: true };
  }

  public requestChanges(itemId: string, actorId: string, notes: string): { ok: boolean; error?: string } {
    const item = this.items.get(itemId);
    if (!item) return { ok: false, error: `Item '${itemId}' not found.` };
    const now = new Date().toISOString();
    this.items.set(itemId, {
      ...item,
      verificationStatus: 'NEEDS_REVIEW',
      workflowStatus: 'CHANGES_REQUESTED',
      reviewerNotes: notes,
      reviewedBy: actorId,
      reviewedAt: now
    });
    this.auditLog.push({
      timestamp: now,
      actorId,
      action: 'REQUESTED_CHANGES',
      entityId: itemId,
      learningAreaCode: item.learningAreaCode,
      notes
    });
    return { ok: true };
  }

  /**
   * Publishes ONLY VERIFIED items for a specific grade + learning area,
   * requiring explicit approval phrase: "APPROVED: publish <gradeId> <learningAreaCode>".
   */
  public publishLearningArea(params: {
    gradeId: string;
    learningAreaCode: string;
    actorId: string;
    approvalPhrase: string;
  }): { ok: boolean; publishedCount: number; blockedIds: string[]; error?: string } {
    const expectedPhrase = `APPROVED: publish ${params.gradeId} ${params.learningAreaCode}`;
    if (params.approvalPhrase.trim() !== expectedPhrase) {
      return {
        ok: false,
        publishedCount: 0,
        blockedIds: [],
        error: `Explicit approval phrase required: "${expectedPhrase}"`
      };
    }

    const matching = [...this.items.values()].filter(
      it => it.gradeId === params.gradeId && it.learningAreaCode === params.learningAreaCode
    );

    const blockedIds = matching
      .filter(it => it.verificationStatus !== 'VERIFIED' || !it.sourceReference.trim())
      .map(it => it.id);

    if (blockedIds.length > 0) {
      return {
        ok: false,
        publishedCount: 0,
        blockedIds,
        error: `Publish blocked: ${blockedIds.length} item(s) are unverified or missing KICD citation.`
      };
    }

    const now = new Date().toISOString();
    let publishedCount = 0;
    for (const it of matching) {
      if (it.workflowStatus === 'VERIFIED') {
        this.items.set(it.id, {
          ...it,
          workflowStatus: 'PUBLISHED',
          publishedBy: params.actorId,
          publishedAt: now
        });
        this.auditLog.push({
          timestamp: now,
          actorId: params.actorId,
          action: 'PUBLISHED',
          entityId: it.id,
          learningAreaCode: it.learningAreaCode,
          notes: params.approvalPhrase
        });
        publishedCount++;
      }
    }

    return { ok: true, publishedCount, blockedIds: [] };
  }

  public listItems(): ReviewQueueItem[] {
    return [...this.items.values()];
  }

  public getAuditLog(): ReviewAuditEntry[] {
    return [...this.auditLog];
  }
}
