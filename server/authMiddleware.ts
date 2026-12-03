import { Request, Response, NextFunction } from 'express';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { cbeDb } from './cbeDb.js';
import { User, StudentProfile, ParentProfile, TeacherProfile, UserRole } from '../src/types/cbe.js';
import { isSupabaseConfigured } from '../src/services/supabaseClient.js';
import { looksLikeParentSessionToken, roleCanUseParentSession, verifyParentSessionToken } from './parentSession.js';
import { syncSubscriptionFromPostgres } from './subscriptionSync.js';
import { isPostgresPersistenceActive, supabaseServer } from './postgresStore.js';

// Extend Express Request to include user & profile
declare global {
  namespace Express {
    interface Request {
      user?: User;
      studentProfile?: StudentProfile;
      parentProfile?: ParentProfile;
      teacherProfile?: TeacherProfile;
      supabaseUser?: any;
      resolvedRole?: string;
      adminRoleInfo?: {
        role: string;
        canPublishContent: boolean;
      };
    }
  }
}

export const ACCEPTED_ADMIN_ROLES = [
  'admin',
  'super_admin',
  'content_admin',
  'read_only_admin',
  'content_editor',
  'support',
  'finance',
  'analyst'
] as const;

export function isAdminRole(role?: string | null): boolean {
  if (!role || typeof role !== 'string') return false;
  const lower = role.toLowerCase().trim();
  return lower === 'admin' || lower === 'super_admin';
}

export function isAdminTableRole(role?: string | null): boolean {
  if (!role || typeof role !== 'string') return false;
  const lower = role.toLowerCase().trim();
  return (ACCEPTED_ADMIN_ROLES as readonly string[]).includes(lower);
}

export function toAppRole(role?: string): UserRole {
  if (!role) return 'STUDENT';
  const lower = role.toLowerCase().trim();
  if (lower === 'parent') return 'PARENT';
  if (lower === 'teacher') return 'TEACHER';
  if (isAdminRole(lower)) return 'ADMIN';
  return 'STUDENT';
}

/**
 * Decides the app role for a signed-in user.
 *
 * The role stored in public.profiles is the only source of truth for ADMIN and TEACHER.
 * `user_metadata` is writable by the user themselves (anyone with the public anon key can
 * sign up, or sign in anonymously, with `options.data = { role: 'admin' }`), so it must never
 * grant a privileged role. When no profile row exists yet, a claimed role is honoured only for
 * PARENT or STUDENT, which mirrors protect_profile_privileged_columns() in the database
 * (API callers may only create 'learner' or 'parent' profiles).
 */
export function resolveTrustedRole(dbRole: string | null | undefined, metaRole: unknown): UserRole {
  if (dbRole) return toAppRole(dbRole);
  const claimed = typeof metaRole === 'string' ? toAppRole(metaRole) : 'STUDENT';
  return claimed === 'PARENT' ? 'PARENT' : 'STUDENT';
}

export interface TrustedRoleResolutionInput {
  dbProfileRole?: string | null;
  adminRole?: string | null;
  hasAdminRoleRecord?: boolean;
  appMetadataRole?: string | null;
  userMetadataRole?: string | null;
}

export function resolveTrustedAppRole(input: TrustedRoleResolutionInput): UserRole {
  if (
    isAdminRole(input.dbProfileRole) ||
    isAdminTableRole(input.adminRole) ||
    isAdminRole(input.appMetadataRole) ||
    (input.hasAdminRoleRecord === true && (!input.adminRole || isAdminTableRole(input.adminRole)))
  ) {
    return 'ADMIN';
  }
  return resolveTrustedRole(input.dbProfileRole, input.userMetadataRole);
}

export function toDbRole(role: UserRole): 'learner' | 'parent' | 'teacher' | 'admin' {
  if (role === 'PARENT') return 'parent';
  if (role === 'TEACHER') return 'teacher';
  if (role === 'ADMIN') return 'admin';
  return 'learner';
}

function getSupabaseUrl(): string {
  return (
    (typeof process !== 'undefined' ? (process.env?.VITE_SUPABASE_URL || process.env?.SUPABASE_URL) : '') ||
    ''
  );
}

function getSupabaseAnonKey(): string {
  return (
    (typeof process !== 'undefined' ? (process.env?.VITE_SUPABASE_ANON_KEY || process.env?.SUPABASE_ANON_KEY) : '') ||
    ''
  );
}

export function createScopedSupabaseClient(token?: string): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  const url = getSupabaseUrl().trim().replace(/^['"]|['"]$/g, '');
  const key = getSupabaseAnonKey().trim().replace(/^['"]|['"]$/g, '');
  if (!url || !key || !/^https?:\/\//i.test(url)) return null;

  try {
    return createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      },
      global: token
        ? {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        : undefined
    });
  } catch {
    return null;
  }
}

/**
 * Authentication Middleware:
 * Inspects `req.headers.authorization`. If a Bearer token is present and valid,
 * resolves the Supabase Auth user and their `public.profiles` and `public.admin_roles` database records.
 * Attaches `req.user`, `req.studentProfile`, `req.resolvedRole`, etc.
 * If no token or invalid, passes along without error, allowing route handlers
 * to fall back to the active demo/in-memory session or reject with 401/403.
 */
// Cold-start safe lookup for a parent/student user backing a valid signed `pst.` session token.
// Never escalates to ADMIN/TEACHER (enforced by roleCanUseParentSession).
async function resolveParentSessionUser(userId: string): Promise<User | undefined> {
  const local = cbeDb.findUserById(userId);
  if (local) return local;
  if (!isPostgresPersistenceActive()) return undefined;

  try {
    // 1. Check public.profiles if userId is a UUID
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
      const { data: prof } = await supabaseServer
        .from('profiles')
        .select('id, role, display_name, avatar, created_at')
        .eq('id', userId)
        .maybeSingle();
      if (prof) {
        const mappedRole: UserRole = prof.role === 'parent' ? 'PARENT' : prof.role === 'learner' ? 'STUDENT' : 'STUDENT';
        if (prof.role === 'admin' || prof.role === 'teacher') return undefined;
        const hydrated: User = {
          id: prof.id,
          name: prof.display_name || 'Parent',
          email: '',
          role: mappedRole,
          avatar: prof.avatar || 'cheetah',
          createdAt: prof.created_at || new Date().toISOString(),
          studentProfileId: mappedRole === 'STUDENT' ? `student-${prof.id}` : undefined,
          parentProfileId: mappedRole === 'PARENT' ? `parent-${prof.id}` : undefined
        };
        cbeDb.createUser(hydrated);
        return hydrated;
      }
    }

    // 2. Check public.parent_recovery for PIN-registered accounts (user-<timestamp>)
    const { data: rec } = await supabaseServer
      .from('parent_recovery')
      .select('user_id, parent_phone, updated_at')
      .eq('user_id', userId)
      .maybeSingle();
    if (rec?.user_id) {
      const hydrated: User = {
        id: rec.user_id,
        name: 'Learner',
        email: `${String(rec.parent_phone || '').replace(/\D/g, '')}@parent.jifuno.ke`,
        role: 'STUDENT',
        avatar: 'cheetah',
        createdAt: rec.updated_at || new Date().toISOString(),
        studentProfileId: `student-${rec.user_id.replace(/^user-/, '')}`,
        parentPhone: rec.parent_phone
      };
      cbeDb.createUser(hydrated);
      return hydrated;
    }
  } catch (err) {
    console.warn('[authMiddleware] Cold-start parent session hydration failed:', err);
  }
  return undefined;
}

export async function authMiddleware(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.substring(7).trim();

  // Parent PIN sessions: our own signed token, checked without Supabase Auth (cold-start safe via Postgres fallback).
  if (token && looksLikeParentSessionToken(token)) {
    const session = verifyParentSessionToken(token);
    const parentUser = session ? await resolveParentSessionUser(session.userId) : undefined;
    if (parentUser && roleCanUseParentSession(parentUser.role)) {
      req.user = parentUser;
      if (parentUser.studentProfileId) {
        req.studentProfile = cbeDb.getStudentProfile(parentUser.studentProfileId);
      }
      await syncSubscriptionFromPostgres(parentUser.id, parentUser.studentProfileId);
    }
    return next();
  }

  if (!token || !isSupabaseConfigured()) {
    return next();
  }

  try {
    const client = createScopedSupabaseClient(token);
    if (!client) return next();

    const { data: userData, error: userError } = await client.auth.getUser(token);
    if (userError || !userData?.user) {
      // Invalid or expired token
      return next();
    }

    const sbUser = userData.user;
    const userId = sbUser.id;
    const meta = sbUser.user_metadata || {};
    const appMeta = sbUser.app_metadata || {};

    // Query public.profiles and public.admin_roles using the user-scoped client (honors RLS: id/user_id = auth.uid())
    const [{ data: dbProfile }, { data: adminRoleRow }] = await Promise.all([
      client
        .from('profiles')
        .select('id, role, display_name, grade_id, school_name, avatar, parent_user_id, consent_agreed_at, consent_version')
        .eq('id', userId)
        .maybeSingle(),
      client
        .from('admin_roles')
        .select('user_id, role, can_publish_content')
        .eq('user_id', userId)
        .maybeSingle()
        .then(async (res) => {
          // Graceful fallback if can_publish_content migration is not yet applied
          if (res.error && res.error.message?.includes('can_publish_content')) {
            return client
              .from('admin_roles')
              .select('user_id, role')
              .eq('user_id', userId)
              .maybeSingle();
          }
          return res;
        })
    ]);

    // Map profile/metadata into App types via resolveTrustedRole + verified admin_roles check
    const baseRole = resolveTrustedRole(dbProfile?.role, meta.role);
    const hasVerifiedAdminRecord = Boolean(adminRoleRow && isAdminTableRole(adminRoleRow.role));
    const appRole: UserRole =
      hasVerifiedAdminRecord || isAdminRole(appMeta.role)
        ? 'ADMIN'
        : baseRole;

    const displayName = dbProfile?.display_name || meta.fullName || meta.name || sbUser.email?.split('@')[0] || 'Learner';
    const gradeId = dbProfile?.grade_id || meta.gradeId || 'grade-4';
    const schoolName = dbProfile?.school_name || meta.schoolName || 'Primary School';
    const county = meta.county || 'Nairobi';
    const avatar = dbProfile?.avatar || meta.avatar || 'cheetah';
    const consentAgreedAt = dbProfile?.consent_agreed_at || meta.consentAgreedAt;
    const consentVersion = dbProfile?.consent_version || meta.consentVersion;

    const studentProfileId = appRole === 'STUDENT' ? `student-${userId}` : undefined;
    const parentProfileId = appRole === 'PARENT' ? `parent-${userId}` : undefined;
    const teacherProfileId = appRole === 'TEACHER' ? `teacher-${userId}` : undefined;

    const user: User = {
      id: userId,
      name: displayName,
      email: sbUser.email || '',
      role: appRole,
      avatar,
      createdAt: sbUser.created_at || new Date().toISOString(),
      studentProfileId,
      parentProfileId,
      teacherProfileId,
      consentAgreedAt,
      consentVersion
    };

    let studentProfile: StudentProfile | undefined;
    if (appRole === 'STUDENT') {
      studentProfile = cbeDb.getStudentProfile(studentProfileId!);
      if (!studentProfile) {
        studentProfile = {
          id: studentProfileId!,
          userId,
          fullName: displayName,
          gradeId,
          schoolName,
          county,
          avatar,
          level: 1,
          xp: 50,
          coins: 50,
          hearts: 5,
          maxHearts: 5,
          streakDays: 1,
          lastActiveDate: new Date().toISOString().split('T')[0],
          streakFrozen: false,
          unlockedWorldIds: ['world-math-kingdom', 'world-science-lab'],
          completedMissionIds: [],
          badges: [],
          equippedTitle: 'Safari Scout'
        };
        cbeDb.createStudent(studentProfile);
      }
    }

    // Sync with in-memory DB if not already present
    const existingCbeUser = cbeDb.findUserById(userId);
    if (!existingCbeUser) {
      cbeDb.createUser(user);
    } else if (existingCbeUser.role !== appRole) {
      existingCbeUser.role = appRole;
    }

    req.user = user;
    req.resolvedRole = adminRoleRow?.role || dbProfile?.role || toDbRole(appRole);
    if (appRole === 'ADMIN') {
      const effectiveRole = (adminRoleRow?.role || req.resolvedRole || 'super_admin').toLowerCase().trim();
      req.adminRoleInfo = {
        role: effectiveRole,
        canPublishContent:
          effectiveRole === 'super_admin' || effectiveRole === 'admin'
            ? true
            : Boolean((adminRoleRow as any)?.can_publish_content)
      };
    }
    req.studentProfile = studentProfile;
    req.supabaseUser = sbUser;

    await syncSubscriptionFromPostgres(userId, studentProfileId);

    // If profile didn't exist in Supabase DB yet, create it under RLS (never self-inserts 'admin')
    if (!dbProfile) {
      try {
        const safeProfileRole = appRole === 'PARENT' ? 'parent' : 'learner';
        await client.from('profiles').insert({
          id: userId,
          role: safeProfileRole,
          display_name: displayName,
          grade_id: gradeId,
          school_name: schoolName,
          avatar,
          consent_agreed_at: consentAgreedAt,
          consent_version: consentVersion
        });
      } catch (insertErr) {
        console.warn('[Profiles Auto-Sync Warning]:', insertErr);
      }
    }
  } catch (err) {
    console.warn('[authMiddleware] Token validation warning:', err);
  }

  next();
}
