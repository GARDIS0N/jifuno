import { Request, Response, NextFunction } from 'express';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { cbeDb } from './cbeDb.js';
import { User, StudentProfile, ParentProfile, TeacherProfile, UserRole } from '../src/types/cbe.js';
import { isSupabaseConfigured } from '../src/services/supabaseClient.js';

// Extend Express Request to include user & profile
declare global {
  namespace Express {
    interface Request {
      user?: User;
      studentProfile?: StudentProfile;
      parentProfile?: ParentProfile;
      teacherProfile?: TeacherProfile;
      supabaseUser?: any;
    }
  }
}

export function toAppRole(role?: string): UserRole {
  if (!role) return 'STUDENT';
  const lower = role.toLowerCase().trim();
  if (lower === 'parent') return 'PARENT';
  if (lower === 'teacher') return 'TEACHER';
  if (lower === 'admin') return 'ADMIN';
  return 'STUDENT';
}

export interface TrustedRoleResolutionInput {
  dbProfileRole?: string | null;
  hasAdminRoleRecord?: boolean;
  appMetadataRole?: string | null;
  userMetadataRole?: string | null;
}

/**
 * Resolves the application UserRole from trusted sources only.
 * CRITICAL SECURITY INVARIANT:
 * - 'ADMIN' is ONLY granted when verified by a server-controlled authority:
 *   1. public.profiles.role === 'admin'
 *   2. membership in public.admin_roles (hasAdminRoleRecord === true)
 *   3. auth.users.raw_app_meta_data.role === 'admin' (app_metadata is server-only in Supabase)
 * - Editable client user_metadata (userMetadataRole) can NEVER grant 'ADMIN'.
 */
export function resolveTrustedAppRole(input: TrustedRoleResolutionInput): UserRole {
  const dbRole = (input.dbProfileRole || '').toLowerCase().trim();
  const appMetaRole = (input.appMetadataRole || '').toLowerCase().trim();
  const userMetaRole = (input.userMetadataRole || '').toLowerCase().trim();

  if (dbRole === 'admin' || input.hasAdminRoleRecord === true || appMetaRole === 'admin') {
    return 'ADMIN';
  }

  if (dbRole === 'parent') return 'PARENT';
  if (dbRole === 'teacher') return 'TEACHER';
  if (dbRole === 'learner' || dbRole === 'student') return 'STUDENT';

  // Fallback for initial profile creation before dbProfile row exists:
  // ONLY allow non-privileged roles ('PARENT', 'TEACHER', 'STUDENT') from user_metadata.
  // Any 'admin' claim in user_metadata is untrusted and downgraded to 'STUDENT'.
  if (userMetaRole === 'parent') return 'PARENT';
  if (userMetaRole === 'teacher') return 'TEACHER';
  return 'STUDENT';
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
 * resolves the Supabase Auth user and their `public.profiles` database record.
 * Attaches `req.user`, `req.studentProfile`, etc.
 * If no token or invalid, passes along without error, allowing route handlers
 * to fall back to the active demo/in-memory session.
 */
export async function authMiddleware(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.substring(7).trim();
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

    // Query public.profiles using the user-scoped client (honors RLS: id = auth.uid())
    const { data: dbProfile } = await client
      .from('profiles')
      .select('id, role, display_name, grade_id, school_name, avatar, parent_user_id, consent_agreed_at, consent_version')
      .eq('id', userId)
      .maybeSingle();

    // Query public.admin_roles using the user-scoped client (honors RLS: user_id = auth.uid())
    const { data: adminRoleRow } = await client
      .from('admin_roles')
      .select('user_id, role')
      .eq('user_id', userId)
      .maybeSingle();

    // Map profile/metadata into App types using ONLY trusted authorities for ADMIN
    const appRole = resolveTrustedAppRole({
      dbProfileRole: dbProfile?.role,
      hasAdminRoleRecord: Boolean(adminRoleRow && adminRoleRow.role),
      appMetadataRole: appMeta.role,
      userMetadataRole: meta.role
    });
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
    }

    req.user = user;
    req.studentProfile = studentProfile;
    req.supabaseUser = sbUser;

    // If profile didn't exist in Supabase DB yet, create it under RLS (never self-inserting 'admin')
    if (!dbProfile) {
      const safeInitialDbRole = appRole === 'ADMIN' ? 'learner' : toDbRole(appRole);
      try {
        await client.from('profiles').insert({
          id: userId,
          role: safeInitialDbRole,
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
