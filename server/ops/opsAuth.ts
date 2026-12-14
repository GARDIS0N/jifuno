/**
 * Jifuno Command Center — Server-Side Operations Authentication & RBAC
 *
 * Security invariants:
 * - Never trusts client-supplied roles (headers, body, query, or user_metadata).
 * - Never bypasses authentication in demo mode.
 * - Never exposes or uses Supabase service-role keys for operator queries;
 *   uses a user-scoped Supabase client so RLS remains strictly enforced.
 * - Regular authenticated Jifuno learners/parents/teachers are rejected with 403.
 */

import type { Request, Response, NextFunction } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createScopedSupabaseClient } from '../authMiddleware.js';
import { isSupabaseConfigured } from '../../src/services/supabaseClient.js';

export type OpsRole = 'super_admin' | 'admin' | 'developer' | 'support' | 'viewer';

export const ALL_OPS_ROLES: readonly OpsRole[] = [
  'super_admin',
  'admin',
  'developer',
  'support',
  'viewer',
] as const;

export interface OpsPermissions {
  canViewOverview: boolean;
  canViewHealth: boolean;
  canViewAlerts: boolean;
  canViewIncidents: boolean;
  canSearchLearners: boolean;
  canViewPayments: boolean;
  canTriageReports: boolean;
  canViewAuditLogs: boolean;
  canProposeApprovals: boolean;
  canDecideApprovals: boolean;
  canDecideCriticalApprovals: boolean;
}

export const OPS_ROLE_PERMISSIONS: Record<OpsRole, OpsPermissions> = {
  super_admin: {
    canViewOverview: true,
    canViewHealth: true,
    canViewAlerts: true,
    canViewIncidents: true,
    canSearchLearners: true,
    canViewPayments: true,
    canTriageReports: true,
    canViewAuditLogs: true,
    canProposeApprovals: true,
    canDecideApprovals: true,
    canDecideCriticalApprovals: true,
  },
  admin: {
    canViewOverview: true,
    canViewHealth: true,
    canViewAlerts: true,
    canViewIncidents: true,
    canSearchLearners: true,
    canViewPayments: true,
    canTriageReports: true,
    canViewAuditLogs: true,
    canProposeApprovals: true,
    canDecideApprovals: true,
    canDecideCriticalApprovals: false,
  },
  developer: {
    canViewOverview: true,
    canViewHealth: true,
    canViewAlerts: true,
    canViewIncidents: true,
    canSearchLearners: false,
    canViewPayments: false,
    canTriageReports: true,
    canViewAuditLogs: true,
    canProposeApprovals: true,
    canDecideApprovals: false,
    canDecideCriticalApprovals: false,
  },
  support: {
    canViewOverview: true,
    canViewHealth: true,
    canViewAlerts: true,
    canViewIncidents: true,
    canSearchLearners: true,
    canViewPayments: true,
    canTriageReports: true,
    canViewAuditLogs: false,
    canProposeApprovals: true,
    canDecideApprovals: false,
    canDecideCriticalApprovals: false,
  },
  viewer: {
    canViewOverview: true,
    canViewHealth: true,
    canViewAlerts: true,
    canViewIncidents: true,
    canSearchLearners: false,
    canViewPayments: false,
    canTriageReports: false,
    canViewAuditLogs: false,
    canProposeApprovals: false,
    canDecideApprovals: false,
    canDecideCriticalApprovals: false,
  },
};

export interface OpsSessionContext {
  userId: string;
  email: string;
  displayName: string;
  role: OpsRole;
  rawDbRole: string;
  permissions: OpsPermissions;
  supabaseClient: SupabaseClient | null;
}

export type OpsAuthResult =
  | { ok: true; session: OpsSessionContext }
  | { ok: false; status: 401 | 403 | 503; code: string; error: string };

declare global {
  namespace Express {
    interface Request {
      opsSession?: OpsSessionContext;
    }
  }
}

/**
 * Maps verified database `public.admin_roles.role` values into the 5 Command Center roles.
 * Returns null for learner, parent, teacher, or unrecognized values.
 */
export function mapDbRoleToOpsRole(rawRole?: string | null): OpsRole | null {
  if (!rawRole || typeof rawRole !== 'string') return null;
  switch (rawRole.toLowerCase().trim()) {
    case 'super_admin':
      return 'super_admin';
    case 'admin':
    case 'content_admin':
      return 'admin';
    case 'developer':
    case 'content_editor':
      return 'developer';
    case 'support':
      return 'support';
    case 'viewer':
    case 'read_only_admin':
    case 'analyst':
    case 'finance':
      return 'viewer';
    default:
      return null;
  }
}

export type OpsAuthVerifier = (token: string, req: Request) => Promise<OpsAuthResult>;

let testAuthVerifier: OpsAuthVerifier | null = null;

/**
 * Test-only hook to inject deterministic auth verification in automated tests.
 * Ignored outside NODE_ENV === 'test'.
 */
export function setOpsAuthVerifierForTest(verifier: OpsAuthVerifier | null): void {
  if (process.env.NODE_ENV !== 'test') return;
  testAuthVerifier = verifier;
}

/**
 * Verifies a Bearer token against Supabase Auth and checks `public.admin_roles`
 * via a user-scoped Supabase client (honoring RLS).
 */
export async function verifyOpsRequest(req: Request): Promise<OpsAuthResult> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHENTICATED',
      error: 'Authentication required. Provide a valid Bearer access token.',
    };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHENTICATED',
      error: 'Authentication required. Empty Bearer token.',
    };
  }

  if (process.env.NODE_ENV === 'test' && testAuthVerifier) {
    return testAuthVerifier(token, req);
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      status: 503,
      code: 'AUTH_NOT_CONFIGURED',
      error: 'Supabase authentication is not configured on this backend.',
    };
  }

  const client = createScopedSupabaseClient(token);
  if (!client) {
    return {
      ok: false,
      status: 503,
      code: 'AUTH_CLIENT_UNAVAILABLE',
      error: 'Unable to initialize scoped Supabase client.',
    };
  }

  try {
    const { data: userData, error: userErr } = await client.auth.getUser(token);
    if (userErr || !userData?.user) {
      return {
        ok: false,
        status: 401,
        code: 'SESSION_EXPIRED',
        error: 'Session is invalid or expired. Please sign in again.',
      };
    }

    const sbUser = userData.user;
    const userId = sbUser.id;

    // Authoritative team membership check via public.admin_roles under caller RLS.
    // Never trusts user_metadata or client-supplied headers.
    const [{ data: adminRoleRow, error: roleErr }, { data: profileRow }] = await Promise.all([
      client
        .from('admin_roles')
        .select('user_id, role')
        .eq('user_id', userId)
        .maybeSingle(),
      client
        .from('profiles')
        .select('display_name, role')
        .eq('id', userId)
        .maybeSingle(),
    ]);

    if (roleErr) {
      return {
        ok: false,
        status: 403,
        code: 'FORBIDDEN_ROLE_CHECK_FAILED',
        error: 'Access denied: unable to verify Jifuno team membership.',
      };
    }

    const verifiedRole = mapDbRoleToOpsRole(adminRoleRow?.role);
    if (!verifiedRole) {
      return {
        ok: false,
        status: 403,
        code: 'FORBIDDEN_NOT_TEAM_MEMBER',
        error: 'Access denied: authorized Jifuno operations team membership required.',
      };
    }

    const displayName =
      profileRow?.display_name ||
      (sbUser.email ? sbUser.email.split('@')[0] : 'Operator');

    return {
      ok: true,
      session: {
        userId,
        email: sbUser.email || '',
        displayName,
        role: verifiedRole,
        rawDbRole: adminRoleRow!.role,
        permissions: OPS_ROLE_PERMISSIONS[verifiedRole],
        supabaseClient: client,
      },
    };
  } catch {
    return {
      ok: false,
      status: 401,
      code: 'SESSION_VERIFICATION_FAILED',
      error: 'Authentication verification failed. Please sign in again.',
    };
  }
}

/**
 * Express middleware enforcing authenticated team membership and role authorization.
 */
export function requireOpsRole(allowedRoles: readonly OpsRole[] = ALL_OPS_ROLES) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const result = await verifyOpsRequest(req);
    if (!result.ok) {
      return res.status(result.status).json({
        error: result.error,
        code: result.code,
      });
    }

    if (!allowedRoles.includes(result.session.role)) {
      return res.status(403).json({
        error: `Access denied: role "${result.session.role}" is not permitted for this operation.`,
        code: 'FORBIDDEN_INSUFFICIENT_ROLE',
      });
    }

    req.opsSession = result.session;
    return next();
  };
}

/**
 * Masks sensitive email addresses for PII minimization in learner views.
 */
export function maskEmail(email?: string | null): string {
  if (!email || typeof email !== 'string' || !email.includes('@')) return '—';
  const [local, domain] = email.split('@');
  if (!local || !domain) return '—';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

/**
 * Masks Kenyan / international phone numbers for PII minimization in payment views.
 * Example: "254712345678" -> "2547***678"
 */
export function maskPhone(phone?: string | null): string {
  if (!phone || typeof phone !== 'string') return '—';
  const digits = phone.replace(/[^\d+]/g, '');
  if (digits.length < 7) return '***';
  return `${digits.slice(0, 4)}***${digits.slice(-3)}`;
}
