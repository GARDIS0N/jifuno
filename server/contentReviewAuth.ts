import { Request, Response } from 'express';
import { AdminGovernanceRole, ContentReviewActor } from '../src/types/contentReview.js';
import { isDemoAuthEnabled } from './demoMode.js';

export type ContentReviewCapability =
  | 'VIEW'
  | 'EDIT'
  | 'REVIEW'       // approve, reject, request_revision, archive
  | 'PUBLISH'
  | 'UNPUBLISH'
  | 'ROLLBACK'     // super_admin only
  | 'INGEST';      // super_admin only

/**
 * Normalizes existing Jifuno admin_roles strings into the 3 governance tiers:
 * - super_admin / admin -> 'super_admin' (full access)
 * - content_admin / content_editor -> 'content_admin' (review/edit/approve; publish only if explicitly authorized)
 * - read_only_admin / analyst / support / finance -> 'read_only_admin' (inspect only)
 */
export function normalizeGovernanceRole(rawRole?: string | null): AdminGovernanceRole | null {
  if (!rawRole || typeof rawRole !== 'string') return null;
  const r = rawRole.toLowerCase().trim();
  if (r === 'super_admin' || r === 'admin') return 'super_admin';
  if (r === 'content_admin' || r === 'content_editor') return 'content_admin';
  if (r === 'read_only_admin' || r === 'analyst' || r === 'support' || r === 'finance') {
    return 'read_only_admin';
  }
  return null;
}

/**
 * Resolves the verified server-side ContentReviewActor from Express req.
 * Never trusts client-supplied role headers in production.
 */
export function resolveContentReviewActor(req: Request): ContentReviewActor | null {
  // 1. Verified Supabase JWT / authMiddleware path
  if (req.user && req.user.role === 'ADMIN') {
    const rawRole = req.adminRoleInfo?.role || req.resolvedRole;
    const role = normalizeGovernanceRole(rawRole);
    if (!role) return null;

    const canPublishContent =
      role === 'super_admin'
        ? true
        : role === 'content_admin'
          ? Boolean(req.adminRoleInfo?.canPublishContent)
          : false;

    return {
      adminId: req.user.id,
      adminName: req.user.name,
      role,
      canPublishContent
    };
  }

  // 2. Demo-only fallback (strictly disabled in production)
  if (isDemoAuthEnabled() && req.headers['x-user-id'] === 'user-admin-cbe') {
    return {
      adminId: 'user-admin-cbe',
      adminName: 'Demo Super Admin',
      role: 'super_admin',
      canPublishContent: true
    };
  }

  return null;
}

/**
 * Pure server-side permission matrix check.
 */
export function canPerformContentReviewAction(
  actor: ContentReviewActor | null,
  capability: ContentReviewCapability
): { allowed: boolean; statusCode: number; reason?: string } {
  if (!actor) {
    return {
      allowed: false,
      statusCode: 403,
      reason: 'Access denied: Authorized Jifuno administrator role required.'
    };
  }

  if (capability === 'VIEW') {
    return { allowed: true, statusCode: 200 };
  }

  if (actor.role === 'read_only_admin') {
    return {
      allowed: false,
      statusCode: 403,
      reason: `Read-only administrators cannot perform ${capability} operations.`
    };
  }

  if (capability === 'ROLLBACK' || capability === 'INGEST') {
    if (actor.role !== 'super_admin') {
      return {
        allowed: false,
        statusCode: 403,
        reason: `Super Admin privileges are required for ${capability}.`
      };
    }
    return { allowed: true, statusCode: 200 };
  }

  if (capability === 'PUBLISH' || capability === 'UNPUBLISH') {
    if (actor.role === 'super_admin' || (actor.role === 'content_admin' && actor.canPublishContent)) {
      return { allowed: true, statusCode: 200 };
    }
    return {
      allowed: false,
      statusCode: 403,
      reason: 'Publishing requires Super Admin or explicit Content Admin publish authorization.'
    };
  }

  // EDIT and REVIEW (approve / reject / request revision / archive)
  if (actor.role === 'super_admin' || actor.role === 'content_admin') {
    return { allowed: true, statusCode: 200 };
  }

  return {
    allowed: false,
    statusCode: 403,
    reason: 'Access denied: Insufficient administrator permissions.'
  };
}

/**
 * Express route guard that enforces server-side RBAC and returns the verified actor,
 * or sends 403 and returns null.
 */
export function requireContentReviewCapability(
  req: Request,
  res: Response,
  capability: ContentReviewCapability
): ContentReviewActor | null {
  const actor = resolveContentReviewActor(req);
  const verdict = canPerformContentReviewAction(actor, capability);
  if (!verdict.allowed || !actor) {
    res.status(verdict.statusCode).json({ error: verdict.reason || 'Access denied.' });
    return null;
  }
  return actor;
}
