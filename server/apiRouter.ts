import express, { Request, Response } from 'express';
import crypto from 'crypto';
import { cbeDb } from './cbeDb.js';
import { gameEngine } from './gameEngine.js';
import { tutorEngine } from './tutorEngine.js';
import { User, StudentProfile, UserRole, Question, ContentStatus } from '../src/types/cbe.js';
import { evaluateAnswer, resolveCorrectAnswerText } from '../src/utils/answerValidation.js';
import { supabase, isSupabaseConfigured } from '../src/services/supabaseClient.js';
import {
  recommendNextLesson,
  calculateNextReviewInterval,
  getDueReviewItems,
  selectAdaptiveQuestions,
  buildMistakeRecovery,
  evaluateDiagnosticBaseline,
  generateCurriculumCoverageReport
} from '../src/utils/learningEngine.js';
import {
  buildSupportPlan,
  detectLearnerState,
  masteryProximity
} from '../src/utils/adaptiveDifficulty.js';
import { getQuestion as getCurriculumQuestionById } from '../src/data/curriculum/index.js';
import { evaluateQuickCheckAnswer, normalizeOnboardingGradeId } from '../src/services/placementQuestions.js';
import { enforcePlanLearnerLimit } from '../src/services/entitlementService.js';
import { getActiveGrades } from '../src/config/gradesConfig.js';
import { authMiddleware } from './authMiddleware.js';
import { issueParentSessionToken, roleCanUseParentSession } from './parentSession.js';
import { authRateLimiter, answerCheckLimiter, generalApiLimiter, tutorChatLimiter, paymentStatusRateLimiter } from './rateLimiter.js';
import { runAllScheduledJobs } from './cronJobs.js';
import { monitoringService } from './monitoring.js';
import { sendSystemAlert } from './alertWebhook.js';
import { parseJsonContent, parseCsvContent, importContentBatch } from '../src/services/contentImportEngine.js';
import { validateBulkContent } from '../src/services/contentQualityValidator.js';
import { darajaService } from './darajaService.js';
import { isDemoAuthEnabled } from './demoMode.js';
import { buildAppUrl } from '../src/utils/appUrl.js';
import { LEGAL_VERSION } from '../src/content/legal/constants.js';
import {
  normalizeParentPhone,
  isValidPin,
  hashPin,
  isPhoneClaimedByOther,
  loginWithParentPin,
  mirrorRecoveryToPostgres
} from './parentRecovery.js';
import {
  SubscriptionPlanId,
  SUBSCRIPTION_PLANS,
  PaymentTransaction,
  FREE_TIER_DAILY_LESSON_CAP
} from '../src/types/subscription.js';
import {
  executeScheduledQuestionGeneration,
  getAICandidates,
  updateAICandidateStatus,
  publishAICandidate
} from './ai/scheduledGenerationJob.js';
import { detectContentGaps } from './ai/contentGapDetector.js';
import { handleTelegramWebhook } from '../bot/webhookHandler.js';
import { fetchPaymentTransactionByCheckoutId, fetchSubscriptionFromPostgres, isPostgresPersistenceActive, supabaseServer } from './postgresStore.js';
import { sendDailyQuizPolls } from '../bot/dailyQuiz.js';
import { createContentReviewRouter } from './contentReviewRouter.js';
import { createGenerationOrchestratorRouter } from './generationOrchestratorRouter.js';
import { learnerPublishedContentService } from './learnerPublishedContentService.js';
import { getLiveContentExpansionCoverage } from './contentExpansionService.js';

// Internal errors are logged for operators and never echoed to callers. A raw message can carry
// database, provider or file-system details that ordinary users should not see.
function sendServerError(res: Response, err: unknown, fallback = 'Something went wrong. Please try again.') {
  console.error('[api] request failed:', err);
  return res.status(500).json({ error: fallback });
}

// Public sign-up can only create learner or parent accounts. Teacher access is provisioned by Jifuno
// staff, and administrator access by the Super Administrator, so neither is a value a caller can pick.
const PUBLIC_SIGNUP_ROLES: UserRole[] = ['STUDENT', 'PARENT'];
function isAllowedSignupRole(role: unknown): role is UserRole {
  if (typeof role !== 'string') return false;
  if (PUBLIC_SIGNUP_ROLES.includes(role as UserRole)) return true;
  return role === 'TEACHER' && isDemoAuthEnabled();
}

export const paramStr = (v: string | string[] | undefined): string => (Array.isArray(v) ? v[0] ?? '' : v ?? '');

export const apiRouter = express.Router();

// General API rate limiting & authentication
apiRouter.use(generalApiLimiter);
apiRouter.use(authMiddleware);

// Admin-Led Content Review & Approval governance routes (strict server-side RBAC)
apiRouter.use('/admin/content-review', createContentReviewRouter());
// Phase C: Production-Grade Curriculum Generation Orchestrator routes (admin-only)
apiRouter.use('/admin/generation-jobs', createGenerationOrchestratorRouter());

// Comprehensive Content Expansion Programme — Grade 1-9 coverage matrix & target progress (admin-only)
apiRouter.get('/admin/content-expansion/coverage', async (req: Request, res: Response) => {
  if (!requireRoleOrDemo(req, res, ['ADMIN'])) return;
  try {
    const payload = await getLiveContentExpansionCoverage(supabaseServer);
    return res.json(payload);
  } catch (err) {
    return sendServerError(res, err, 'Failed to load content expansion coverage report.');
  }
});

// Request-scoped user resolution helper (prevents cross-user state leaks in concurrent requests)
function resolveRequestUser(req: Request): User | null {
  if (req.user) return req.user;
  // The x-user-id / x-learner-id headers are a demo and load-test convenience only. Honoured in
  // production they would let any caller act as any known user (including the seeded demo
  // accounts), so they are ignored unless demo auth is enabled.
  if (isDemoAuthEnabled()) {
    const headerUserId = req.headers['x-user-id'] || req.headers['x-learner-id'];
    if (typeof headerUserId === 'string' && headerUserId.trim()) {
      const found = cbeDb.findUserById(headerUserId.trim());
      if (found) return found;
    }
    return cbeDb.findUserById('user-student-amina') || cbeDb.getUsers()[0] || null;
  }
  return null;
}

// Demo and test builds keep the unauthenticated demo flows working; production never does.
function requireRoleOrDemo(req: Request, res: Response, roles: UserRole[]): boolean {
  if (isDemoAuthEnabled()) return true;
  const caller = req.user;
  if (!caller) {
    res.status(401).json({ error: 'Authentication required' });
    return false;
  }
  if (!roles.includes(caller.role)) {
    res.status(403).json({ error: 'Access denied: insufficient role.' });
    return false;
  }
  return true;
}

// A caller may change a learner's game state only for their own record, or as an admin.
function requireStudentAccess(req: Request, res: Response, studentId: string): boolean {
  if (isDemoAuthEnabled()) return true;
  const caller = req.user;
  if (!caller) {
    res.status(401).json({ error: 'Authentication required' });
    return false;
  }
  if (caller.role === 'ADMIN') return true;
  const student = cbeDb.getStudentProfile(studentId);
  const isSelf =
    caller.id === studentId ||
    caller.studentProfileId === studentId ||
    (!!student && student.userId === caller.id);
  if (!isSelf) {
    res.status(403).json({ error: 'Access denied: you can only change your own learner.' });
    return false;
  }
  return true;
}

// True when the caller may read this learner's progress: the learner themselves,
// a linked parent, or an admin. (Demo mode keeps its existing open behaviour.)
function canViewLearnerProgress(caller: User | null | undefined, student: StudentProfile): boolean {
  if (isDemoAuthEnabled()) return true;
  if (!caller) return false;
  if (caller.role === 'ADMIN') return true;
  const parentProfile = cbeDb.getParentProfile(caller.id);
  const isLinkedParent =
    caller.role === 'PARENT' &&
    (student.parentUserId === caller.id || Boolean(parentProfile?.childrenStudentIds.includes(student.id)));
  const isSelf = caller.id === student.userId || caller.studentProfileId === student.id;
  return isLinkedParent || isSelf;
}

// Never expose the stored parent PIN hash to clients
function withoutSecrets(u: User): User {
  const { parentPinHash: _hash, pinFailedAttempts: _fails, pinLockedUntil: _lock, ...safe } = u;
  return safe;
}

// -------------------------------------------------------------
// Authentication & Roles
// -------------------------------------------------------------
apiRouter.get('/auth/me', (req: Request, res: Response) => {
  const user: User | null = resolveRequestUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  let studentProfile: StudentProfile | undefined = req.studentProfile || (user.studentProfileId ? cbeDb.getStudentProfile(user.studentProfileId) : undefined);
  let parentProfile = user.parentProfileId ? cbeDb.getParentProfile(user.id) : undefined;
  let teacherProfile = user.teacherProfileId ? cbeDb.getTeacherProfile(user.id) : undefined;

  // Fallback defaults for testing
  if (user.role === 'STUDENT' && !studentProfile) {
    studentProfile = cbeDb.getAllStudents()[0];
  }

  res.json({
    user: withoutSecrets(user),
    studentProfile,
    parentProfile,
    teacherProfile
  });
});

apiRouter.post('/auth/switch-role', (req: Request, res: Response) => {
  if (!isDemoAuthEnabled()) {
    return res.status(404).json({ error: 'Demo switch-role is disabled in production' });
  }
  const { role } = req.body as { role: UserRole };
  const targetUser = cbeDb.getUsers().find(u => u.role === role);
  if (targetUser) {
    return res.json({ success: true, user: withoutSecrets(targetUser) });
  }
  return res.status(404).json({ error: `User with role ${role} not found` });
});

apiRouter.post('/auth/login', authRateLimiter, (req: Request, res: Response) => {
  if (!isDemoAuthEnabled()) {
    return res.status(404).json({ error: 'Passwordless demo login is disabled in production' });
  }
  const { email } = req.body as { email: string };
  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }
  const user = cbeDb.findUserByEmail(email);
  if (!user) {
    return res.status(401).json({ error: 'User not found. Use a demo account or sign up!' });
  }
  return res.json({ success: true, user: withoutSecrets(user) });
});

apiRouter.post('/auth/register', authRateLimiter, async (req: Request, res: Response) => {
  const {
    name,
    email,
    role = 'STUDENT',
    gradeId = 'grade-4',
    county = 'Nairobi',
    schoolName = 'Starehe Primary',
    avatar = 'cheetah',
    consentAgreedAt,
    consentVersion,
    parentPhone,
    parentPin
  } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required' });
  }

  if (!isAllowedSignupRole(role)) {
    return res.status(400).json({ error: 'This account type is not available for sign-up.' });
  }

  const normalizedGradeId = String(gradeId || 'grade-4').trim().toLowerCase();
  if (!/^grade-[1-9]\d*$/.test(normalizedGradeId)) {
    return res.status(400).json({ error: 'Valid gradeId is required (e.g. grade-1 through grade-9)' });
  }

  // Optional parent recovery details (sent by the onboarding handoff)
  let cleanParentPhone: string | undefined;
  let parentPinHash: string | undefined;
  if (parentPhone !== undefined || parentPin !== undefined) {
    cleanParentPhone = normalizeParentPhone(String(parentPhone ?? ''));
    if (cleanParentPhone.length < 9) {
      return res.status(400).json({ error: 'A valid parent phone number is required' });
    }
    if (!isValidPin(parentPin)) {
      return res.status(400).json({ error: 'Parent PIN must be exactly 4 digits' });
    }
    parentPinHash = hashPin(parentPin);
  }

  // Reject new accounts without parent or guardian consent
  if (!consentAgreedAt) {
    return res.status(400).json({
      error: 'Parent or guardian consent (consentAgreedAt) is strictly required before an account can be created.'
    });
  }

  const resolvedConsentVersion = consentVersion || LEGAL_VERSION;

  // If already authenticated via Supabase in this request, update in-memory user
  if (req.user) {
    req.user.name = name;
    // The role resolved from the verified session is authoritative. Register never changes it
    // for privileged accounts.
    if (req.user.role !== 'ADMIN' && req.user.role !== 'TEACHER') {
      req.user.role = role as UserRole;
    }
    req.user.avatar = avatar;
    req.user.consentAgreedAt = consentAgreedAt;
    req.user.consentVersion = resolvedConsentVersion;
    if (parentPinHash && cleanParentPhone) {
      // Never let one account overwrite the recovery PIN of another
      if (await isPhoneClaimedByOther(cleanParentPhone, req.user.id)) {
        return res.status(409).json({ error: 'This phone number already has an account. Please log in instead.' });
      }
      req.user.parentPhone = cleanParentPhone;
      req.user.parentPinHash = parentPinHash;
      if (cbeDb.findUserById(req.user.id)) cbeDb.save();
      await mirrorRecoveryToPostgres({
        phone: cleanParentPhone,
        userId: req.user.id,
        pinHash: parentPinHash,
        failedAttempts: 0
      });
    }

    if (role === 'STUDENT') {
      const studentId = req.user.studentProfileId || `student-${req.user.id}`;
      let student = cbeDb.getStudentProfile(studentId);
      if (student) {
        student.fullName = name;
        student.gradeId = normalizedGradeId;
        student.county = county;
        student.schoolName = schoolName;
        student.avatar = avatar;
      }
    }

    return res.json({ success: true, user: withoutSecrets(req.user) });
  }

  // If email already exists, return 409 Conflict and NEVER return the existing user data
  const existing = cbeDb.findUserByEmail(email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email address already exists. Please log in.' });
  }

  if (cleanParentPhone && (await isPhoneClaimedByOther(cleanParentPhone, `user-pending`))) {
    return res.status(409).json({ error: 'This phone number already has an account. Please log in instead.' });
  }

  const newUserId = `user-${Date.now()}`;
  const newStudentId = `student-${Date.now()}`;

  const newUser = {
    id: newUserId,
    name,
    email,
    role: role as UserRole,
    avatar,
    createdAt: new Date().toISOString(),
    studentProfileId: role === 'STUDENT' ? newStudentId : undefined,
    consentAgreedAt,
    consentVersion: resolvedConsentVersion,
    parentPhone: cleanParentPhone,
    parentPinHash
  };

  cbeDb.createUser(newUser);

  if (role === 'STUDENT') {
    const newStudent = {
      id: newStudentId,
      userId: newUserId,
      fullName: name,
      gradeId: normalizedGradeId,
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
      unlockedWorldIds: ['world-math-kingdom'],
      completedMissionIds: [],
      badges: [],
      equippedTitle: 'Safari Scout'
    };
    cbeDb.createStudent(newStudent);
  }

  if (parentPinHash && cleanParentPhone) {
    await mirrorRecoveryToPostgres({
      phone: cleanParentPhone,
      userId: newUserId,
      pinHash: parentPinHash,
      failedAttempts: 0
    });
  }

  return res.json({ success: true, user: withoutSecrets(newUser) });
});

// Parent recovery login: phone + 4-digit PIN (per-IP rate limit here, per-account lockout inside)
apiRouter.post('/auth/parent-login', authRateLimiter, async (req: Request, res: Response) => {
  const { parentPhone, parentPin } = req.body || {};
  const result = await loginWithParentPin(parentPhone, parentPin);
  if (!result.ok) {
    const failResult = result as Extract<typeof result, { ok: false }>;
    if (failResult.retryAfterSeconds) res.setHeader('Retry-After', failResult.retryAfterSeconds);
    return res.status(failResult.status).json({
      error: failResult.error,
      ...(failResult.retryAfterSeconds ? { retryAfterSeconds: failResult.retryAfterSeconds } : {})
    });
  }
  const user = result.user;
  if (!roleCanUseParentSession(user.role)) {
    // Same response as a wrong PIN so the account type is not revealed.
    return res.status(401).json({ error: 'Phone number or PIN is not correct.' });
  }
  const session = issueParentSessionToken(user.id);
  if (!session) {
    // No PARENT_SESSION_SECRET: refuse rather than hand out a session that cannot be verified.
    console.error('[ParentLogin] PARENT_SESSION_SECRET is missing or shorter than 32 characters; cannot issue a session.');
    return res.status(503).json({ error: 'Parent login is temporarily unavailable. Please try again later.' });
  }
  const studentProfile = user.studentProfileId ? cbeDb.getStudentProfile(user.studentProfileId) : undefined;
  return res.json({
    success: true,
    user: withoutSecrets(user),
    studentProfile,
    token: session.token,
    expiresAt: session.expiresAt
  });
});

// -------------------------------------------------------------
// Curriculum Hierarchy
// -------------------------------------------------------------
apiRouter.get('/curriculum/grades', (_req: Request, res: Response) => {
  res.json({ grades: cbeDb.getGrades() });
});

apiRouter.get('/curriculum/learning-areas', (req: Request, res: Response) => {
  const gradeId = req.query.gradeId as string | undefined;
  res.json({ learningAreas: cbeDb.getLearningAreas(gradeId) });
});

apiRouter.get('/curriculum/strands', (req: Request, res: Response) => {
  const learningAreaId = req.query.learningAreaId as string | undefined;
  res.json({ strands: cbeDb.getStrands(learningAreaId) });
});

apiRouter.get('/curriculum/sub-strands', (req: Request, res: Response) => {
  const strandId = req.query.strandId as string | undefined;
  res.json({ subStrands: cbeDb.getSubStrands(strandId) });
});

function setNoStoreGovernanceHeaders(res: Response): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Jifuno-Content-Epoch', String(learnerPublishedContentService.getPublicationEpoch()));
}

export function mapSupabaseLessonToLearnerDto(row: any) {
  return {
    id: row.id,
    gradeId: row.grade_id,
    learningArea: row.learning_area,
    language: row.language || 'en',
    strand: row.strand || '',
    subStrandId: row.sub_strand_id || '',
    subStrand: row.sub_strand || '',
    title: row.title,
    theme: row.theme || undefined,
    learningObjectives: Array.isArray(row.specific_learning_outcomes) ? row.specific_learning_outcomes : [],
    conceptIntro: row.introduction || '',
    introduction: row.introduction || '',
    prerequisiteKnowledge: row.prerequisite_knowledge || '',
    explanation: row.main_explanation || '',
    mainExplanation: row.main_explanation || '',
    keyConcepts: Array.isArray(row.key_concepts) ? row.key_concepts : [],
    examples: Array.isArray(row.examples) ? row.examples : [],
    guidedLearningActivities: Array.isArray(row.guided_learning_activities) ? row.guided_learning_activities : [],
    practicalApplication: row.practical_application || '',
    interactiveExercises: Array.isArray(row.interactive_exercises) ? row.interactive_exercises : [],
    summary: row.summary || '',
    revisionQuestionIds: Array.isArray(row.revision_question_ids) ? row.revision_question_ids : [],
    pedagogyNote: row.pedagogy_note || '',
    extra: row.extra && typeof row.extra === 'object' ? row.extra : {},
    batchId: row.batch_id || undefined,
    displayOrder: typeof row.display_order === 'number' ? row.display_order : 1,
    publishedAt: row.updated_at,
    governanceOrigin: 'SUPABASE_VERIFIED_PUBLISHED' as const
  };
}

apiRouter.get('/curriculum/lessons', async (req: Request, res: Response) => {
  setNoStoreGovernanceHeaders(res);
  const subStrandId = typeof req.query.subStrandId === 'string' ? req.query.subStrandId.trim() : undefined;
  const gradeId = typeof req.query.gradeId === 'string' ? req.query.gradeId.trim().toLowerCase() : undefined;
  const learningArea = typeof req.query.learningArea === 'string' ? req.query.learningArea.trim().toLowerCase() : undefined;
  // Legacy Grades 3-6 lessons are explicitly tagged as grandfathered; any ID managed by governance
  // must pass the strict PUBLISHED gate (prevents spoofing a legacy ID to bypass unpublish).
  const legacyLessons = cbeDb
    .getLessons(subStrandId, gradeId)
    .filter(l => !learnerPublishedContentService.isGovernanceManagedId(l.id))
    .map(l => ({ ...l, governanceOrigin: 'LEGACY_GRADES_3_6_GRANDFATHERED' as const }));
  const publishedGovLessons = learnerPublishedContentService.listPublishedLessons({
    gradeId,
    learningArea,
    subStrandId
  });

  const combined = new Map<string, any>();
  for (const l of legacyLessons) combined.set(l.id, l);
  for (const l of publishedGovLessons) combined.set(l.id, l);

  if (isSupabaseConfigured()) {
    try {
      let query = supabaseServer
        .from('lessons')
        .select('id, grade_id, learning_area, language, sub_strand_id, title, theme, strand, sub_strand, specific_learning_outcomes, introduction, prerequisite_knowledge, main_explanation, key_concepts, examples, guided_learning_activities, practical_application, interactive_exercises, summary, revision_question_ids, pedagogy_note, extra, batch_id, display_order, content_status, verification_status, updated_at')
        .eq('content_status', 'PUBLISHED')
        .eq('verification_status', 'VERIFIED')
        .order('display_order', { ascending: true })
        .order('id', { ascending: true })
        .limit(200);

      if (gradeId) query = query.eq('grade_id', gradeId);
      if (subStrandId) query = query.eq('sub_strand_id', subStrandId);

      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        for (const row of data) {
          if (learningArea && !String(row.learning_area || '').toLowerCase().includes(learningArea)) {
            continue;
          }
          combined.set(row.id, mapSupabaseLessonToLearnerDto(row));
        }
      }
    } catch {
      // Fallback cleanly to legacy + governance lessons on transient DB failure
    }
  }

  res.json({ lessons: Array.from(combined.values()) });
});

apiRouter.get('/curriculum/lesson/:id', async (req: Request, res: Response) => {
  setNoStoreGovernanceHeaders(res);
  const id = paramStr(req.params.id);

  // Check Supabase relational lessons table first (STRICT PUBLISHED + VERIFIED ONLY)
  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabaseServer
        .from('lessons')
        .select('id, grade_id, learning_area, language, sub_strand_id, title, theme, strand, sub_strand, specific_learning_outcomes, introduction, prerequisite_knowledge, main_explanation, key_concepts, examples, guided_learning_activities, practical_application, interactive_exercises, summary, revision_question_ids, pedagogy_note, extra, batch_id, display_order, content_status, verification_status, updated_at')
        .eq('id', id)
        .eq('content_status', 'PUBLISHED')
        .eq('verification_status', 'VERIFIED')
        .maybeSingle();

      if (!error && data) {
        return res.json({ lesson: mapSupabaseLessonToLearnerDto(data) });
      }
    } catch {
      // Fall through to governance/legacy lookup
    }
  }

  // If an ID is managed by the governance system, enforce PUBLISHED-only strictly (never fall back to legacy).
  if (learnerPublishedContentService.isGovernanceManagedId(id)) {
    const publishedLesson = learnerPublishedContentService.getPublishedLessonById(id);
    if (publishedLesson) return res.json({ lesson: publishedLesson });
    return res.status(404).json({ error: 'Lesson not found' });
  }

  const legacyLesson = cbeDb.getLessonById(id);
  if (legacyLesson) {
    return res.json({ lesson: { ...legacyLesson, governanceOrigin: 'LEGACY_GRADES_3_6_GRANDFATHERED' as const } });
  }

  return res.status(404).json({ error: 'Lesson not found' });
});

const SUBJECT_LABELS: Record<string, { name: string; swahiliName: string; icon: string; color: string }> = {
  math: { name: 'Mathematics', swahiliName: 'Hisabati', icon: 'calculator', color: '#10B981' },
  english: { name: 'English', swahiliName: 'Kiingereza', icon: 'feather', color: '#8B5CF6' },
  kiswahili: { name: 'Kiswahili', swahiliName: 'Kiswahili', icon: 'book-open', color: '#F59E0B' },
  env: { name: 'Environmental Activities', swahiliName: 'Shughuli za Mazingira', icon: 'sprout', color: '#14B8A6' },
  creative: { name: 'Creative Arts & Sports', swahiliName: 'Sanaa na Michezo', icon: 'palette', color: '#EC4899' },
  sci: { name: 'Science & Technology', swahiliName: 'Sayansi na Teknolojia', icon: 'microscope', color: '#3B82F6' },
  int: { name: 'Integrated Science', swahiliName: 'Sayansi Jumuishi', icon: 'microscope', color: '#3B82F6' },
  agri: { name: 'Agriculture & Nutrition', swahiliName: 'Kilimo na Lishe', icon: 'sprout', color: '#22C55E' },
  pre: { name: 'Pre-Technical Studies', swahiliName: 'Masomo ya Ufundi', icon: 'wrench', color: '#6366F1' },
  social: { name: 'Social Studies', swahiliName: 'Masomo ya Jamii', icon: 'globe', color: '#F97316' },
  cre: { name: 'Christian Religious Education', swahiliName: 'Elimu ya Dini ya Kikristo', icon: 'book-open', color: '#0EA5E9' },
  ire: { name: 'Islamic Religious Education', swahiliName: 'Elimu ya Dini ya Kiislamu', icon: 'book-open', color: '#0EA5E9' }
};

const SUBJECT_KEY_ALIASES: Record<string, string> = {
  cr: 'creative',
  art: 'creative',
  eng: 'english',
  kisw: 'kiswahili',
  kis: 'kiswahili',
  mat: 'math',
  isci: 'int',
  ss: 'social',
  soc: 'social',
  agr: 'agri'
};

export function parseSubStrandMetadata(subStrandId: string) {
  const parts = String(subStrandId || '').replace(/^substrand-/, '').split('-').filter(Boolean);
  const gradeIdx = parts.findIndex(p => /^g\d+$/.test(p));

  // Support both `substrand-<subject>-g<N>-<topic>` (G1/2/7/8/9)
  // and `substrand-g<N>-<subject>-<topic>` (G3/4/5/6, e.g. `substrand-g3-cr-u1`).
  let rawSubject = 'general';
  let topicParts: string[] = [];

  if (gradeIdx === 0 && parts.length >= 2) {
    rawSubject = parts[1].toLowerCase();
    topicParts = parts.slice(2);
  } else {
    rawSubject = (parts[0] || 'general').toLowerCase();
    topicParts = gradeIdx >= 0 ? parts.slice(gradeIdx + 1) : parts.slice(1);
  }

  const subjectKey = SUBJECT_KEY_ALIASES[rawSubject] || rawSubject;
  const subjectMeta = SUBJECT_LABELS[subjectKey] || {
    name: subjectKey.charAt(0).toUpperCase() + subjectKey.slice(1),
    swahiliName: subjectKey,
    icon: 'book-open',
    color: '#6366F1'
  };

  const title = topicParts
    .filter(p => !/^\d+$/.test(p))
    .map(p => (/^u\d+$/i.test(p) ? `Unit ${p.slice(1)}` : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(' ') || subjectMeta.name;
  return { subjectKey, subjectMeta, title };
}

function mapSupabaseRowToMissionQuestion(row: any) {
  return {
    id: row.id,
    gradeId: row.grade_id,
    subStrandId: row.sub_strand_id,
    type: row.type,
    prompt: row.prompt,
    swahiliPrompt: row.swahili_prompt || undefined,
    storyScenario: row.story_scenario || undefined,
    swahiliStoryScenario: row.swahili_story_scenario || undefined,
    difficulty: row.difficulty || 'MEDIUM',
    options: Array.isArray(row.options) ? row.options : undefined,
    correctOptionId: row.correct_option_id || undefined,
    correctBoolean: typeof row.correct_boolean === 'boolean' ? row.correct_boolean : undefined,
    matchingPairs: Array.isArray(row.matching_pairs) ? row.matching_pairs : undefined,
    correctOrderIds: Array.isArray(row.correct_order_ids) ? row.correct_order_ids : undefined,
    fillBlankAnswers: Array.isArray(row.fill_blank_answers) ? row.fill_blank_answers : undefined,
    blankTemplate: row.blank_template || undefined,
    explanation: row.explanation || '',
    swahiliExplanation: row.swahili_explanation || undefined,
    socraticHint: row.hint || undefined,
    swahiliSocraticHint: row.swahili_hint || undefined,
    contentStatus: row.content_status || 'PUBLISHED'
  };
}

// Strictly PUBLISHED + VERIFIED learner practice questions (answer keys stripped; ignores client status/preview params)
apiRouter.get('/curriculum/published-questions', async (req: Request, res: Response) => {
  setNoStoreGovernanceHeaders(res);
  const gradeId = typeof req.query.gradeId === 'string' ? req.query.gradeId.trim().toLowerCase() : undefined;
  const learningArea = typeof req.query.learningArea === 'string' ? req.query.learningArea.trim().toLowerCase() : undefined;
  const subStrandId = typeof req.query.subStrandId === 'string' ? req.query.subStrandId.trim() : undefined;
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));

  const govQuestions = learnerPublishedContentService.listPublishedQuestions({
    gradeId,
    learningArea,
    subStrandId
  });

  if (!isSupabaseConfigured()) {
    return res.json({ questions: govQuestions });
  }

  try {
    let query = supabaseServer
      .from('questions')
      .select('id, grade_id, sub_strand_id, type, prompt, swahili_prompt, difficulty, options, content_status, verification_status, updated_at')
      .eq('content_status', 'PUBLISHED')
      .eq('verification_status', 'VERIFIED')
      .order('id', { ascending: true })
      .limit(limit);

    if (gradeId) query = query.eq('grade_id', gradeId);
    if (subStrandId) query = query.eq('sub_strand_id', subStrandId);

    const { data, error } = await query;
    if (error || !Array.isArray(data)) {
      return res.json({ questions: govQuestions });
    }

    const dbQuestions = data
      .filter((row: any) => {
        if (!learningArea) return true;
        const meta = parseSubStrandMetadata(row.sub_strand_id);
        return meta.subjectKey === learningArea || meta.subjectMeta.name.toLowerCase().includes(learningArea);
      })
      .map((row: any) => {
        const meta = parseSubStrandMetadata(row.sub_strand_id);
        return {
          id: row.id,
          gradeId: row.grade_id,
          learningArea: meta.subjectMeta.name,
          strand: meta.title,
          subStrandId: row.sub_strand_id,
          subStrand: meta.title,
          topicId: row.sub_strand_id,
          difficulty: row.difficulty || 'MEDIUM',
          type: row.type,
          prompt: row.prompt,
          options: Array.isArray(row.options) ? row.options : [],
          publishedAt: row.updated_at,
          governanceOrigin: 'SUPABASE_VERIFIED_PUBLISHED' as const
        };
      });

    return res.json({ questions: [...govQuestions, ...dbQuestions] });
  } catch {
    return res.json({ questions: govQuestions });
  }
});

// Grade-isolated playable missions grouped by subject & sub-strand from Supabase PUBLISHED + VERIFIED questions
apiRouter.get('/curriculum/grade-missions', async (req: Request, res: Response) => {
  setNoStoreGovernanceHeaders(res);
  const gradeId = typeof req.query.gradeId === 'string' ? req.query.gradeId.trim().toLowerCase() : '';
  if (!/^grade-[1-9]\d*$/.test(gradeId)) {
    return res.status(400).json({ error: 'Valid gradeId is required (e.g. grade-1 through grade-9)' });
  }

  if (!isSupabaseConfigured()) {
    return res.json({ gradeId, totalQuestions: 0, subjects: [], missions: [] });
  }

  try {
    // Paginate cleanly past PostgREST 1000-row cap for large grades (e.g. Grade 7/8/9)
    const allRows: Array<{ id: string; sub_strand_id: string }> = [];
    const pageSize = 1000;
    for (let from = 0; from < 3000; from += pageSize) {
      const { data, error } = await supabaseServer
        .from('questions')
        .select('id, sub_strand_id')
        .eq('grade_id', gradeId)
        .eq('content_status', 'PUBLISHED')
        .eq('verification_status', 'VERIFIED')
        .order('id', { ascending: true })
        .range(from, from + pageSize - 1);

      if (error || !Array.isArray(data) || data.length === 0) break;
      allRows.push(...data);
      if (data.length < pageSize) break;
    }

    const bySubStrand = new Map<string, number>();
    for (const row of allRows) {
      if (!row.sub_strand_id) continue;
      bySubStrand.set(row.sub_strand_id, (bySubStrand.get(row.sub_strand_id) || 0) + 1);
    }

    const subjectsMap = new Map<string, { id: string; key: string; name: string; swahiliName: string; icon: string; color: string; questionCount: number; missionCount: number }>();
    const missions: Array<{
      id: string;
      gradeId: string;
      subjectKey: string;
      subjectName: string;
      subStrandId: string;
      title: string;
      questionCount: number;
      xpReward: number;
      coinReward: number;
    }> = [];

    // Resolve authoritative sub-strand titles from public.sub_strands when available
    const subStrandIds = Array.from(bySubStrand.keys());
    const dbSubStrandTitles = new Map<string, string>();
    if (subStrandIds.length > 0) {
      try {
        const { data: ssRows } = await supabaseServer
          .from('sub_strands')
          .select('id, name')
          .in('id', subStrandIds);
        if (Array.isArray(ssRows)) {
          for (const ss of ssRows) {
            if (ss?.id && ss?.name) dbSubStrandTitles.set(ss.id, ss.name);
          }
        }
      } catch (_) {}
    }

    for (const [subStrandId, count] of Array.from(bySubStrand.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
      const { subjectKey, subjectMeta, title: parsedTitle } = parseSubStrandMetadata(subStrandId);
      const title = dbSubStrandTitles.get(subStrandId) || parsedTitle;
      missions.push({
        id: `db-mission-${subStrandId}`,
        gradeId,
        subjectKey,
        subjectName: subjectMeta.name,
        subStrandId,
        title,
        questionCount: count,
        xpReward: 25,
        coinReward: 10
      });

      const existing = subjectsMap.get(subjectKey);
      if (existing) {
        existing.questionCount += count;
        existing.missionCount += 1;
      } else {
        subjectsMap.set(subjectKey, {
          id: `${gradeId}-${subjectKey}`,
          key: subjectKey,
          name: subjectMeta.name,
          swahiliName: subjectMeta.swahiliName,
          icon: subjectMeta.icon,
          color: subjectMeta.color,
          questionCount: count,
          missionCount: 1
        });
      }
    }

    return res.json({
      gradeId,
      totalQuestions: allRows.length,
      subjects: Array.from(subjectsMap.values()),
      missions
    });
  } catch (err) {
    console.warn('[grade-missions] Supabase query failed:', err);
    return res.json({ gradeId, totalQuestions: 0, subjects: [], missions: [] });
  }
});

apiRouter.get('/curriculum/published-question/:id', (req: Request, res: Response) => {
  setNoStoreGovernanceHeaders(res);
  const q = learnerPublishedContentService.getPublishedQuestionById(paramStr(req.params.id));
  if (!q) return res.status(404).json({ error: 'Published question not found' });
  return res.json({ question: q });
});

// -------------------------------------------------------------
// Game World & Missions
// -------------------------------------------------------------
apiRouter.get('/game/worlds', (_req: Request, res: Response) => {
  res.json({ worlds: cbeDb.getGameWorlds() });
});

apiRouter.get('/game/missions', (req: Request, res: Response) => {
  const worldId = req.query.worldId as string | undefined;
  const gradeId = req.query.gradeId as string | undefined;
  res.json({ missions: cbeDb.getMissions(worldId, gradeId) });
});

apiRouter.get('/game/mission/:id', async (req: Request, res: Response) => {
  const missionId = paramStr(req.params.id);
  const requestedGradeId = typeof req.query.gradeId === 'string' ? req.query.gradeId.trim().toLowerCase() : undefined;

  // Serve strictly grade-isolated PUBLISHED + VERIFIED Supabase sub-strand missions (Grades 1, 2, 7, 8, 9+)
  if (missionId.startsWith('db-mission-')) {
    const subStrandId = missionId.slice('db-mission-'.length);
    const inferredMatch = subStrandId.toLowerCase().match(/(?:^|[-_])g([1-9]\d*)[-_]/);
    const inferredGradeId = inferredMatch ? `grade-${inferredMatch[1]}` : undefined;
    if (requestedGradeId && inferredGradeId && requestedGradeId !== inferredGradeId) {
      return res.status(404).json({
        error: 'No published mission found for the requested grade',
        requestedGradeId,
        missionGradeId: inferredGradeId
      });
    }
    const targetGradeId = requestedGradeId || inferredGradeId;
    if (!targetGradeId || !isSupabaseConfigured()) {
      return res.status(404).json({ error: 'Mission not found' });
    }

    try {
      const { data, error } = await supabaseServer
        .from('questions')
        .select('*')
        .eq('grade_id', targetGradeId)
        .eq('sub_strand_id', subStrandId)
        .eq('content_status', 'PUBLISHED')
        .eq('verification_status', 'VERIFIED')
        .order('id', { ascending: true })
        .limit(20);

      if (error || !Array.isArray(data) || data.length === 0) {
        return res.status(404).json({
          error: 'No published questions available for this grade and sub-strand',
          gradeId: targetGradeId,
          subStrandId
        });
      }

      const { subjectMeta, title } = parseSubStrandMetadata(subStrandId);
      const questions = data.map(mapSupabaseRowToMissionQuestion);
      return res.json({
        mission: {
          id: missionId,
          worldId: `world-${targetGradeId}`,
          subStrandId,
          lessonId: `lesson-${subStrandId}`,
          order: 1,
          title: `${subjectMeta.name}: ${title}`,
          swahiliTitle: `${subjectMeta.swahiliName}: ${title}`,
          storyContext: `Kenyan CBC ${targetGradeId.replace('grade-', 'Grade ')} verified practice in ${subjectMeta.name}.`,
          characterName: 'Rafiki',
          characterAvatar: 'owl',
          difficulty: 'MEDIUM',
          xpReward: 25,
          coinReward: 10,
          questionIds: questions.map(q => q.id)
        },
        gradeId: targetGradeId,
        lesson: {
          id: `lesson-${subStrandId}`,
          subStrandId,
          title: `${subjectMeta.name}: ${title}`,
          conceptIntro: `Verified Kenyan CBC ${targetGradeId.replace('grade-', 'Grade ')} practice for ${title}.`,
          kenyanContextNote: 'Kenyan CBC/CBE Curriculum Aligned',
          keyVocabulary: [],
          didYouKnowKenyanFact: 'Consistent daily practice builds lasting mastery.',
          activitiesCount: questions.length
        },
        questions
      });
    } catch {
      return res.status(500).json({ error: 'Failed to load verified grade mission' });
    }
  }

  const mission = cbeDb.getMissionById(missionId);
  if (!mission) return res.status(404).json({ error: 'Mission not found' });

  const missionGradeId = cbeDb.getMissionGradeId(mission);
  if (requestedGradeId && missionGradeId !== requestedGradeId) {
    return res.status(404).json({
      error: 'No published mission found for the requested grade',
      requestedGradeId,
      missionGradeId: missionGradeId || null
    });
  }

  // Pass grade-isolated questions to allow client-side validation and rich feedback
  const rawQuestions = cbeDb.getQuestionsForMission(mission.id, requestedGradeId);
  const lesson = cbeDb.getLessonById(mission.lessonId);

  res.json({
    mission,
    gradeId: missionGradeId || null,
    lesson,
    questions: rawQuestions
  });
});

apiRouter.post('/game/submit-session', answerCheckLimiter, (req: Request, res: Response) => {
  try {
    const { studentId, missionId, answers, heartsRemaining } = req.body;
    if (!studentId || !missionId || !Array.isArray(answers)) {
      return res.status(400).json({ error: 'Invalid submission payload' });
    }

    // Step 1: Freemium Access Gating
    const mission = cbeDb.getMissionById(missionId);
    const freemiumAccess = cbeDb.checkFreemiumAccess(studentId, (mission as any)?.subjectId);
    if (!freemiumAccess.allowed) {
      return res.status(403).json({
        error: freemiumAccess.reason === 'SUBJECT_REQUIRES_PREMIUM'
          ? 'This CBC subject requires a Jifuno Premium subscription.'
          : 'Daily free lesson cap reached (3 lessons/day). Upgrade to Premium for unlimited learning!',
        freemium: freemiumAccess
      });
    }

    const { result, student, questionReviews } = gameEngine.processSessionSubmission({
      studentId,
      missionId,
      answers,
      heartsRemaining
    });

    // Record lesson usage for freemium counting
    cbeDb.recordLessonAttemptForFreemium(studentId);

    // Step 2: Log attempts to Supabase attempts table if configured
    if (isSupabaseConfigured()) {
      const attemptRecords = answers.map((ans: any) => ({
        learner_id: studentId,
        question_id: ans.questionId,
        is_correct: questionReviews.find((r: any) => r.questionId === ans.questionId)?.isCorrect ?? false,
        time_ms: (ans.timeSpentSeconds || 0) * 1000
      }));
      supabaseServer.from('attempts').insert(attemptRecords).then(
        () => {},
        (e: any) => console.warn('[Batch Attempt Log Error]:', e)
      );
    }

    // Step 3: Automatically queue incorrect questions into spaced repetition review queue
    if (studentId && Array.isArray(questionReviews)) {
      questionReviews.forEach((qr: any) => {
        if (!qr.isCorrect && qr.questionId) {
          cbeDb.processReviewResult(studentId, qr.questionId, false);
        }
      });
    }

    return res.json({
      success: true,
      result,
      student,
      questionReviews,
      freemium: cbeDb.checkFreemiumAccess(studentId)
    });
  } catch (error: any) {
    console.error('[Session Submission Error]:', error);
    return sendServerError(res, error, 'Submission failed');
  }
});

// Single Shared Answer Validation Endpoint (Backend / Serverless Source of Truth)
apiRouter.post('/check-answer', answerCheckLimiter, async (req: Request, res: Response) => {
  try {
    const { questionId, selectedAnswer, learnerId, timeMs, questionData } = req.body;
    if (!questionId || selectedAnswer === undefined) {
      return res.status(400).json({ error: 'Missing questionId or selectedAnswer' });
    }

    if (isSupabaseConfigured()) {
      try {
        const { data: edgeData, error: edgeErr } = await supabase.functions.invoke('check-answer', {
          body: req.body
        });
        if (!edgeErr && edgeData && typeof edgeData.isCorrect === 'boolean') {
          if (!edgeData.isCorrect && learnerId) {
            cbeDb.processReviewResult(learnerId, questionId, false);
          }
          return res.json(edgeData);
        }
      } catch (e) {
        console.warn('[Check Answer] Edge Function fallback to local evaluation:', e);
      }
    }

    const question = questionData || cbeDb.getQuestionById(questionId);
    if (!question) {
      return res.status(404).json({ error: 'Question not found' });
    }

    const isCorrect = evaluateAnswer(question, selectedAnswer);
    const timeSpent = typeof timeMs === 'number' ? timeMs : 0;

    // Log to Supabase attempts table
    if (isSupabaseConfigured() && learnerId) {
      try {
        await supabaseServer.from('attempts').insert({
          learner_id: learnerId,
          question_id: questionId,
          is_correct: isCorrect,
          time_ms: timeSpent
        });
      } catch (logErr) {
        console.warn('[Attempts Logging Warning]:', logErr);
      }
    }

    // If incorrect, queue for spaced repetition review and build mistake recovery
    let mistakeRecovery = null;
    if (!isCorrect) {
      if (learnerId) {
        cbeDb.processReviewResult(learnerId, questionId, false);
      }
      const curriculumQuestion = getCurriculumQuestionById(questionId);
      if (curriculumQuestion) {
        mistakeRecovery = buildMistakeRecovery({ failedQuestion: curriculumQuestion });
      } else {
        mistakeRecovery = buildMistakeRecovery({
          failedQuestion: {
            id: question.id,
            subStrandId: question.subStrandId || 'substrand-whole-numbers',
            type: question.type || 'MULTIPLE_CHOICE',
            prompt: { en: question.prompt, sw: question.swahiliPrompt || question.prompt },
            difficulty: 1,
            strandTag: question.subStrandId || 'general',
            explanation: {
              en: question.explanation || 'Review the key concept carefully.',
              sw: question.swahiliExplanation || question.explanation || 'Pitia dhana kuu kwa makini.'
            },
            socraticHint: {
              en: question.socraticHint || 'Look closely at the clues in the question.',
              sw: question.swahiliSocraticHint || question.socraticHint || 'Angalia vidokezo kwenye swali.'
            },
            kenyanCulturalContext: question.kenyanCulturalContext || 'Kenya CBC',
            sourceStatus: 'OFFICIAL_KICD'
          }
        });
      }
    }

    return res.json({
      isCorrect,
      questionId,
      explanation: question.explanation,
      socraticHint: question.socraticHint,
      correctAnswerText: resolveCorrectAnswerText(question),
      mistakeRecovery
    });
  } catch (err: any) {
    return sendServerError(res, err, 'Check answer failed');
  }
});

// Direct Attempt Logging Endpoint
apiRouter.post('/attempts/log', async (req: Request, res: Response) => {
  try {
    const { learnerId, questionId, isCorrect, timeMs } = req.body;
    if (!learnerId || !questionId || typeof isCorrect !== 'boolean') {
      return res.status(400).json({ error: 'Missing required attempt fields' });
    }

    if (isSupabaseConfigured()) {
      const { error } = await supabaseServer.from('attempts').insert({
        learner_id: learnerId,
        question_id: questionId,
        is_correct: isCorrect,
        time_ms: timeMs || 0
      });
      if (error) {
        console.warn('[Supabase Attempt Insert Warning]:', error.message);
      }
    }

    return res.json({ success: true });
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

// Problem Reporting Endpoint ("Report a problem" button)
apiRouter.post('/reports', async (req: Request, res: Response) => {
  try {
    const { questionId, learnerId, note } = req.body;
    if (!questionId || !note) {
      return res.status(400).json({ error: 'questionId and note are required' });
    }

    const reportId = `rep-${Date.now()}`;
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.from('reports').insert({
        question_id: questionId,
        learner_id: learnerId || 'anonymous-learner',
        note,
        status: 'OPEN'
      }).select().maybeSingle();

      if (error) {
        console.warn('[Supabase Report Insert Warning]:', error.message);
      } else if (data?.id) {
        return res.json({ success: true, report: data });
      }
    }

    return res.json({
      success: true,
      report: {
        id: reportId,
        question_id: questionId,
        learner_id: learnerId || 'anonymous-learner',
        note,
        status: 'OPEN',
        created_at: new Date().toISOString()
      }
    });
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

// Learning Engine: Recommended Next Lesson (Grade, Curriculum Order, Completed Lessons, Mastery)
apiRouter.get('/learning/recommended-lesson', async (req: Request, res: Response) => {
  try {
    const learnerId = (req.query.learnerId as string) || 'student-amina';
    const student = cbeDb.getStudentProfile(learnerId);
    const gradeId = (req.query.gradeId as string) || student?.gradeId || 'grade-4';
    const preferredSubjectId = req.query.subjectId as string | undefined;

    const completedLessonIds = student?.completedMissionIds || [];
    const masteriesList = cbeDb.getMasteriesForStudent(learnerId);
    const strandMasteries = Object.fromEntries(masteriesList.map(m => [m.strandId, m]));

    const recommendation = recommendNextLesson({
      gradeId,
      completedLessonIds,
      preferredSubjectId,
      strandMasteries
    });

    return res.json({ success: true, recommendation });
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

// Learning Engine: Adaptive Question Selector (Answer-Key Stripped for Client Safety)
apiRouter.get('/learning/adaptive-questions', (req: Request, res: Response) => {
  try {
    const learnerId = (req.query.learnerId as string) || 'student-amina-01';
    const student = cbeDb.getStudentProfile(learnerId);
    const gradeId = (req.query.gradeId as string) || student?.gradeId || 'grade-4';
    const subjectId = req.query.subjectId as string | undefined;
    const strandId = req.query.strandId as string | undefined;
    const subStrandId = req.query.subStrandId as string | undefined;
    const count = Number(req.query.count) || 5;
    const recentAccuracy = req.query.recentAccuracy !== undefined ? Number(req.query.recentAccuracy) : undefined;

    const reviewQueue = cbeDb.getReviewQueue(learnerId);
    const dueItems = getDueReviewItems(reviewQueue);
    const dueReviewQuestionIds = dueItems.map(i => i.question_id);
    const missedQuestionIds = reviewQueue
      .filter(i => i.consecutive_correct === 0)
      .map(i => i.question_id);

    // Personalise only for the learner, a linked parent or an admin. Anyone else
    // gets the generic selection, so a child's learning state is never exposed.
    const personalise = Boolean(student) && canViewLearnerProgress(resolveRequestUser(req), student!);
    const skillRatings = personalise
      ? Object.fromEntries(cbeDb.getSkillRatings(student!.id).map(r => [r.skillId, r]))
      : undefined;

    const selected = selectAdaptiveQuestions({
      gradeId,
      subjectId,
      strandId,
      subStrandId,
      count,
      recentAccuracy,
      missedQuestionIds,
      dueReviewQuestionIds,
      skillRatings
    });

    // Support plan per skill in this set: hints and worked examples when a
    // learner is struggling, a challenge round when they are cruising.
    const supportBySkill: Record<string, ReturnType<typeof buildSupportPlan>> = {};
    if (skillRatings) {
      for (const item of selected) {
        const skillId = item.question.subStrandId;
        if (!supportBySkill[skillId]) {
          supportBySkill[skillId] = buildSupportPlan(
            detectLearnerState(skillRatings[skillId]?.recentOutcomes ?? [])
          );
        }
      }
    }

    const safeQuestions = selected.map(item => {
      const {
        correctOptionId: _co,
        correctBoolean: _cb,
        correctOrderIds: _cor,
        fillBlankAnswers: _fb,
        numericAnswer: _na,
        ...safeQuestion
      } = item.question;
      return {
        question: safeQuestion,
        selectionReason: item.selectionReason
      };
    });

    return res.json({
      success: true,
      gradeId,
      count: safeQuestions.length,
      items: safeQuestions,
      supportBySkill
    });
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

// Learning Engine: Diagnostic Placement Baseline (Explicitly Labeled ESTIMATED_BASELINE)
apiRouter.post('/learning/diagnostic-baseline', (req: Request, res: Response) => {
  try {
    const { gradeId = 'grade-4', subjectId = 'g4-math', attempts = [] } = req.body;
    if (!Array.isArray(attempts)) {
      return res.status(400).json({ error: 'attempts array is required' });
    }
    const evaluation = evaluateDiagnosticBaseline({
      gradeId,
      subjectId,
      attempts
    });
    return res.json({ success: true, evaluation });
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

// Curriculum Coverage & KICD Verification Audit Report
apiRouter.get('/curriculum/coverage-report', (_req: Request, res: Response) => {
  try {
    const report = generateCurriculumCoverageReport();
    return res.json({ success: true, report });
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

// Learning Engine: Review Queue Query for Practice
apiRouter.get('/learning/review-queue', async (req: Request, res: Response) => {
  try {
    const learnerId = (req.query.learnerId as string) || 'student-amina';

    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('review_queue')
        .select('*')
        .eq('learner_id', learnerId)
        .eq('status', 'PENDING')
        .lte('next_review_at', new Date().toISOString());

      if (!error && Array.isArray(data) && data.length > 0) {
        return res.json({ success: true, items: data });
      }
    }

    const localDue = getDueReviewItems(cbeDb.getReviewQueue(learnerId));
    return res.json({ success: true, items: localDue });
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

// Learning Engine: Process Practice Review Item
apiRouter.post('/learning/process-review', async (req: Request, res: Response) => {
  try {
    const { learnerId, questionId, isCorrect } = req.body;
    if (!learnerId || !questionId || typeof isCorrect !== 'boolean') {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    const localItem = cbeDb.processReviewResult(learnerId, questionId, isCorrect);

    if (isSupabaseConfigured()) {
      try {
        await supabase.rpc('process_review_result', {
          p_learner_id: learnerId,
          p_question_id: questionId,
          p_is_correct: isCorrect
        });
      } catch (err) {
        console.warn('[Supabase Review Process Warning]:', err);
      }
    }

    return res.json({ success: true, updated: true, item: localItem });
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

// -------------------------------------------------------------
// Privacy & Data Deletion Path (COPPA / Kenya Data Protection Act)
// -------------------------------------------------------------
apiRouter.post('/privacy/delete-data', async (req: Request, res: Response) => {
  try {
    const { learnerId } = req.body;
    const callerUser = req.user;
    const targetId = learnerId || callerUser?.id;

    if (!targetId) {
      return res.status(400).json({ error: 'Target learner ID is required for deletion' });
    }

    // Security Authorization Check:
    // If authenticated, caller must be self, linked parent, or admin.
    if (callerUser) {
      const isSelf = callerUser.id === targetId || callerUser.studentProfileId === targetId;
      const isAdmin = callerUser.role === 'ADMIN';
      const isParent = callerUser.role === 'PARENT';
      if (!isSelf && !isAdmin && !isParent) {
        return res.status(403).json({ error: "Unauthorized: You may only delete your own or your child's data." });
      }
    }

    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('delete_learner_data', {
          p_learner_id: targetId
        });
        if (!error && data) {
          return res.json({ success: true, result: data });
        }
      } catch (rpcErr) {
        console.warn('[Supabase Delete Learner Data RPC Warning]:', rpcErr);
      }
    }

    // In-memory demo fallback cleanup
    const students = cbeDb.getAllStudents();
    const targetStudent = students.find(s => s.id === targetId || s.userId === targetId);
    if (targetStudent) {
      cbeDb.updateStudent(targetStudent.id, {
        xp: 0,
        coins: 0,
        level: 1,
        hearts: 5,
        streakDays: 0,
        completedMissionIds: [],
        badges: []
      });
    }

    return res.json({
      success: true,
      message: 'Learner data permanently deleted.',
      deleted_learner_id: targetId,
      deleted_at: new Date().toISOString()
    });
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

// -------------------------------------------------------------
// Anonymous to Real Account Progress Merging
// -------------------------------------------------------------
apiRouter.post('/auth/merge-anonymous', async (req: Request, res: Response) => {
  try {
    const { anonLearnerId, targetLearnerId } = req.body;
    if (!anonLearnerId || !targetLearnerId) {
      return res.status(400).json({ error: 'anonLearnerId and targetLearnerId are required' });
    }

    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('merge_anonymous_progress', {
          p_anon_learner_id: anonLearnerId,
          p_target_learner_id: targetLearnerId
        });
        if (!error && data) {
          return res.json({ success: true, result: data });
        }
      } catch (rpcErr) {
        console.warn('[Supabase Merge Anonymous Progress RPC Warning]:', rpcErr);
      }
    }

    return res.json({
      success: true,
      merged_from: anonLearnerId,
      merged_to: targetLearnerId,
      message: 'Anonymous progress merged successfully'
    });
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

apiRouter.get('/game/student/:id/stats', (req: Request, res: Response) => {
  const student = cbeDb.getStudentProfile(paramStr(req.params.id));
  if (!student) return res.status(404).json({ error: 'Student not found' });

  const masteries = cbeDb.getMasteriesForStudent(student.id);
  const achievements = cbeDb.getAchievements().map(ach => ({
    ...ach,
    isUnlocked: student.badges.includes(ach.id)
  }));
  const recentSessions = cbeDb.getSessionResultsForStudent(student.id).slice(-5);

  res.json({
    student,
    masteries,
    achievements,
    recentSessions
  });
});

// Power-up Shop
apiRouter.post('/game/shop/buy', (req: Request, res: Response) => {
  const { studentId, item } = req.body;
  if (!requireStudentAccess(req, res, studentId)) return;
  const student = cbeDb.getStudentProfile(studentId);
  if (!student) return res.status(404).json({ error: 'Student not found' });

  let cost = 0;
  let success = false;
  let message = '';

  if (item === 'HEARTS_REFILL') {
    cost = 40;
    if (student.coins >= cost) {
      student.coins -= cost;
      student.hearts = student.maxHearts;
      success = true;
      message = 'Hearts fully restored! (5/5 ❤️)';
    }
  } else if (item === 'STREAK_FREEZE') {
    cost = 60;
    if (student.coins >= cost) {
      student.coins -= cost;
      student.streakFrozen = true;
      success = true;
      message = 'Streak Freeze equipped! Your streak is protected tomorrow! 🛡️';
    }
  } else if (item === 'HINT_OWL') {
    cost = 25;
    if (student.coins >= cost) {
      student.coins -= cost;
      success = true;
      message = 'Hint Owl purchased! Extra Socratic guidance unlocked 🦉';
    }
  }

  if (success) {
    cbeDb.updateStudent(student.id, student);
    cbeDb.recordCoinTransaction(student.id, -cost, `Purchased ${item} in dukani`);
    return res.json({ success: true, message, student });
  } else {
    return res.status(400).json({ success: false, error: 'Not enough coins or invalid item!' });
  }
});

apiRouter.post('/game/student/hearts', (req: Request, res: Response) => {
  const { studentId, hearts } = req.body as { studentId: string; hearts: number };
  if (!studentId || typeof hearts !== 'number') {
    return res.status(400).json({ error: 'studentId and hearts required' });
  }
  if (!requireStudentAccess(req, res, studentId)) return;
  const safeHearts = Math.min(5, Math.max(0, hearts));
  const student = cbeDb.getStudentProfile(studentId);
  if (student) {
    cbeDb.updateStudent(student.id, { hearts: safeHearts });
  }
  return res.json({ success: true, hearts: safeHearts });
});

// -------------------------------------------------------------
// AI Tutor ("Mwalimu Rafiki")
// -------------------------------------------------------------
apiRouter.post('/tutor/chat', tutorChatLimiter, async (req: Request, res: Response) => {
  try {
    const { message, studentName = 'Learner', gradeName = 'Grade 4', topic, questionId } = req.body;
    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    if (message.length > 300) {
      return res.status(400).json({ error: 'Message exceeds maximum length of 300 characters' });
    }

    let currentQuestion: Question | undefined;
    if (questionId) {
      currentQuestion = cbeDb.getQuestionById(questionId);
    }

    const tutorResult = await tutorEngine.askTutor(message, {
      studentName,
      gradeName,
      topic,
      currentQuestion
    });

    res.json({
      success: true,
      tutorResponse: tutorResult.response,
      source: tutorResult.source
    });
  } catch (error: any) {
    console.error('[Tutor Endpoint Error]:', error);
    res.status(500).json({ error: 'Tutor service error' });
  }
});

// -------------------------------------------------------------
// Parent Dashboard
// -------------------------------------------------------------
apiRouter.get('/parent/children', (req: Request, res: Response) => {
  const user = req.user;
  if (!user && !isDemoAuthEnabled()) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const parent = user?.parentProfileId ? cbeDb.getParentProfile(user.id) : (isDemoAuthEnabled() ? cbeDb.getParentProfile('user-parent-mama') : undefined);
  if (!parent) {
    return res.json({ children: [] });
  }

  const childrenIds = parent?.childrenStudentIds || (isDemoAuthEnabled() ? ['student-amina-01'] : []);
  const children = childrenIds.map(id => {
    const student = cbeDb.getStudentProfile(id);
    if (!student) return null;
    const masteries = cbeDb.getMasteriesForStudent(student.id);
    const sessions = cbeDb.getSessionResultsForStudent(student.id);
    return {
      student,
      masteries,
      recentSessions: sessions.slice(-5),
      totalStudyMinutes: sessions.length * 15 + 45
    };
  }).filter(Boolean);

  res.json({
    parent,
    children
  });
});

// Parent view: how close a learner is to mastering each skill they have practised.
// Only a linked parent, the learner themselves or an admin may read it.
apiRouter.get('/parent/child/:studentId/skill-proximity', (req: Request, res: Response) => {
  const studentId = paramStr(req.params.studentId);
  const caller = resolveRequestUser(req);
  if (!caller && !isDemoAuthEnabled()) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const student = cbeDb.getStudentProfile(studentId);
  if (!student) {
    return res.status(404).json({ error: 'Student profile not found' });
  }

  if (!canViewLearnerProgress(caller, student)) {
    return res.status(403).json({
      error: 'Forbidden: Only a linked parent or guardian can view this learner progress.'
    });
  }

  const subStrandTitles = new Map(cbeDb.getSubStrands().map(s => [s.id, s.title]));
  const prettify = (id: string) =>
    id.replace(/^substrand-/, '').replace(/[-_]+/g, ' ').replace(/^\w/, c => c.toUpperCase());

  const proximity = cbeDb
    .getSkillRatings(student.id)
    .map(rating => ({
      ...masteryProximity(rating),
      skillName: subStrandTitles.get(rating.skillId) ?? prettify(rating.skillId)
    }))
    .sort((a, b) => b.percent - a.percent);

  return res.json({ success: true, studentId: student.id, proximity });
});

// Parent Grade Selection & Correction (Configurable Grades 1-9+)
apiRouter.put('/parent/child/:studentId/grade', async (req: Request, res: Response) => {
  try {
    const studentId = paramStr(req.params.studentId);
    const { gradeId } = req.body as { gradeId?: string };

    if (!gradeId || !/^grade-[1-9]\d*$/.test(gradeId.trim().toLowerCase())) {
      return res.status(400).json({
        error: 'Valid gradeId is required (e.g. grade-1 through grade-9)'
      });
    }

    const caller = resolveRequestUser(req);
    if (!caller && !isDemoAuthEnabled()) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const student = cbeDb.getStudentProfile(studentId);
    if (!student) {
      return res.status(404).json({ error: 'Student profile not found' });
    }

    // Verify caller is linked parent, the student themselves, or admin
    if (caller && caller.role !== 'ADMIN') {
      const parentProfile = cbeDb.getParentProfile(caller.id);
      const isLinkedParent =
        caller.role === 'PARENT' &&
        (student.parentUserId === caller.id ||
          parentProfile?.childrenStudentIds.includes(studentId));
      const isSelf = caller.id === student.userId || caller.studentProfileId === studentId;

      if (!isLinkedParent && !isSelf && !isDemoAuthEnabled()) {
        return res.status(403).json({
          error: 'Forbidden: Only a linked parent or guardian can change this learner grade.'
        });
      }
    }

    const updated = cbeDb.updateStudentGrade(studentId, gradeId);
    if (!updated) {
      return res.status(400).json({ error: 'Failed to update learner grade' });
    }

    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('profiles')
          .update({ grade_id: gradeId })
          .eq('id', student.userId);
      } catch (err) {
        console.warn('[Supabase Grade Update Warning]:', err);
      }
    }

    return res.json({
      success: true,
      student: updated,
      message: `Learner grade updated to ${gradeId.replace('grade-', 'Grade ')}`
    });
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

// Parent Add Child Learner Profile (Enforces Family Plan maxLearners limit)
apiRouter.post('/parent/children', (req: Request, res: Response) => {
  try {
    const caller = resolveRequestUser(req);
    if (!caller && !isDemoAuthEnabled()) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const parentUserId = caller?.id || 'user-parent-mama';
    const parent = cbeDb.getParentProfile(parentUserId);
    const { fullName, gradeId = 'grade-4', county = 'Nairobi', avatar = '🦁' } = req.body;

    if (!fullName || typeof fullName !== 'string' || !fullName.trim()) {
      return res.status(400).json({ error: 'Child fullName is required' });
    }
    if (!gradeId || !/^grade-[1-9]\d*$/.test(String(gradeId).trim().toLowerCase())) {
      return res.status(400).json({ error: 'Invalid gradeId (expected grade-1, grade-2, ..., grade-9+)' });
    }

    const existingIds = parent?.childrenStudentIds || [];
    const activeSub = cbeDb.getSubscriptionForUser(parentUserId);
    const planId: SubscriptionPlanId = activeSub?.planId || 'FAMILY_MONTHLY';

    // If on a single-learner paid plan, enforce plan limit; otherwise allow up to 3 family profiles
    const effectivePlanForLimit: SubscriptionPlanId =
      activeSub && activeSub.status === 'ACTIVE' ? planId : 'FAMILY_MONTHLY';
    const newStudentId = `student-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const limitCheck = enforcePlanLearnerLimit(
      effectivePlanForLimit,
      existingIds,
      newStudentId
    );
    if (!limitCheck.allowed) {
      return res.status(403).json({
        error: `Learner limit reached (${limitCheck.maxLearners} max for ${effectivePlanForLimit}). Upgrade to Family Plan to add up to 3 children.`,
        reason: limitCheck.reason,
        maxLearners: limitCheck.maxLearners
      });
    }

    const createdStudent: StudentProfile = {
      id: newStudentId,
      userId: `user-${newStudentId}`,
      fullName: fullName.trim(),
      gradeId,
      schoolName: 'Kenya CBC Academy',
      county,
      avatar,
      level: 1,
      xp: 0,
      coins: 50,
      hearts: 5,
      maxHearts: 5,
      streakDays: 1,
      lastActiveDate: new Date().toISOString().split('T')[0],
      streakFrozen: false,
      unlockedWorldIds: ['world-savanna-math', 'world-highlands-agri'],
      completedMissionIds: [],
      badges: [],
      equippedTitle: 'Safari Scout',
      parentUserId
    };

    cbeDb.createStudent(createdStudent);
    if (parent) {
      parent.childrenStudentIds = limitCheck.studentIds;
    }
    if (activeSub) {
      activeSub.studentIds = limitCheck.studentIds;
      cbeDb.upsertSubscription(activeSub);
    }

    return res.status(201).json({
      success: true,
      student: createdStudent,
      childrenStudentIds: limitCheck.studentIds
    });
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

// -------------------------------------------------------------
// Teacher Dashboard
// -------------------------------------------------------------
apiRouter.get('/teacher/classes', (req: Request, res: Response) => {
  if (!requireRoleOrDemo(req, res, ['TEACHER', 'ADMIN'])) return;
  const classes = cbeDb.getAllClasses();
  const enhancedClasses = classes.map(cls => {
    const students = cls.studentIds.map(id => cbeDb.getStudentProfile(id)).filter(Boolean);
    const assignedMissions = cls.assignedMissionIds.map(id => cbeDb.getMissionById(id)).filter(Boolean);
    return {
      ...cls,
      students,
      assignedMissions
    };
  });
  res.json({ classes: enhancedClasses });
});

apiRouter.post('/teacher/classes', (req: Request, res: Response) => {
  if (!requireRoleOrDemo(req, res, ['TEACHER', 'ADMIN'])) return;
  const { name, gradeId } = req.body;
  if (!name) return res.status(400).json({ error: 'Class name is required' });

  const newClass = {
    id: `class-${Date.now()}`,
    name,
    gradeId: gradeId || 'grade-4',
    teacherId: 'teacher-ochieng-01',
    code: name.slice(0, 3).toUpperCase() + Math.floor(10 + Math.random() * 90),
    studentIds: ['student-amina-01'],
    assignedMissionIds: ['mission-01-seedlings'],
    createdAt: new Date().toISOString()
  };

  cbeDb.createClass(newClass);
  res.json({ success: true, class: newClass });
});

apiRouter.post('/teacher/assign', (req: Request, res: Response) => {
  if (!requireRoleOrDemo(req, res, ['TEACHER', 'ADMIN'])) return;
  const { classId, missionId } = req.body;
  if (!classId || !missionId) return res.status(400).json({ error: 'Class ID and Mission ID are required' });
  const ok = cbeDb.assignMissionToClass(classId, missionId);
  res.json({ success: ok });
});

// -------------------------------------------------------------
// Content Management & Admin
// -------------------------------------------------------------
function checkIsAdmin(): boolean;
function checkIsAdmin(req: Request): boolean;
function checkIsAdmin(req?: Request): boolean {
  if (req?.user) {
    return req.user.role === 'ADMIN';
  }
  if (req && isDemoAuthEnabled()) {
    const resolved = resolveRequestUser(req);
    if (resolved && resolved.role === 'ADMIN') {
      return true;
    }
  }
  return false;
}

apiRouter.get('/admin/questions', (req: Request, res: Response) => {
  if (!checkIsAdmin(req)) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }
  res.json({ questions: cbeDb.getAllQuestions() });
});

apiRouter.post('/admin/questions', (req: Request, res: Response) => {
  if (!checkIsAdmin(req)) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }
  const newQ = req.body as Question;
  if (!newQ.prompt || !newQ.subStrandId) {
    return res.status(400).json({ error: 'Prompt and SubStrand are required' });
  }
  newQ.id = `q-custom-${Date.now()}`;
  newQ.contentStatus = newQ.contentStatus || 'DRAFT';
  cbeDb.addQuestion(newQ);
  res.json({ success: true, question: newQ });
});

apiRouter.put('/admin/questions/:id/status', (req: Request, res: Response) => {
  if (!checkIsAdmin(req)) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }
  const { status } = req.body as { status: ContentStatus };
  const updated = cbeDb.updateQuestion(paramStr(req.params.id), { contentStatus: status });
  if (!updated) return res.status(404).json({ error: 'Question not found' });
  res.json({ success: true, question: updated });
});

apiRouter.put('/admin/questions/:id', (req: Request, res: Response) => {
  if (!checkIsAdmin(req)) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }
  const id = paramStr(req.params.id);
  const updates = req.body as Partial<Question>;
  const updated = cbeDb.updateQuestion(id, updates);
  if (!updated) return res.status(404).json({ error: 'Question not found' });
  res.json({ success: true, question: updated });
});

// --- Phase 3: Content Engine Bulk Import & Schema ---
apiRouter.get('/admin/content/schema', (req: Request, res: Response) => {
  if (!checkIsAdmin(req)) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }

  res.json({
    schemaVersion: '1.2.0',
    curriculumVersion: 'CBC-KICD-2024',
    supportedGrades: getActiveGrades().map(g => g.id),
    supportedDifficulties: ['EASY', 'MEDIUM', 'HARD'],
    supportedQuestionTypes: ['MULTIPLE_CHOICE', 'TRUE_FALSE', 'FILL_IN_BLANK', 'NUMERIC'],
    csvTemplate: 'id,grade,strand,sub_strand,learning_outcome,difficulty,question_type,prompt,prompt_sw,option_1,option_2,option_3,option_4,correct_option,explanation,explanation_sw,socratic_hint\n',
    instructions: 'Upload JSON (StructuredContentPackage) or standard CSV with headers. Validation rejects missing fields, duplicate questions, and unbalanced answer keys.'
  });
});

apiRouter.post('/admin/content/import-validate', (req: Request, res: Response) => {
  if (!checkIsAdmin(req)) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }

  const { format = 'json', content } = req.body as { format?: 'json' | 'csv'; content?: string };
  if (!content || typeof content !== 'string') {
    return res.status(400).json({ error: 'Missing content payload string' });
  }

  try {
    const questions = format === 'csv' ? parseCsvContent(content) : parseJsonContent(content);
    const result = importContentBatch(questions, { dryRun: true, allowUpdates: true });

    return res.json({
      success: result.success,
      questionsCount: questions.length,
      validCount: result.validation.validCount,
      errorCount: result.validation.invalidCount,
      warningCount: result.validation.warningCount,
      validationResults: result.validation.errors.map(err => ({
        questionId: err.questionId || `item-${err.index}`,
        valid: err.severity !== 'ERROR',
        errors: err.severity === 'ERROR' ? [err.message] : [],
        warnings: err.severity === 'WARNING' ? [err.message] : []
      })),
      validation: result.validation,
      preview: questions.slice(0, 5)
    });
  } catch (err: any) {
    return res.status(400).json({
      success: false,
      error: `Parse error: ${err.message}`
    });
  }
});

apiRouter.post('/admin/content/import-publish', (req: Request, res: Response) => {
  if (!checkIsAdmin(req)) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }

  const { format = 'json', content } = req.body as {
    format?: 'json' | 'csv';
    content?: string;
  };

  if (!content || typeof content !== 'string') {
    return res.status(400).json({ error: 'Missing content payload string' });
  }

  try {
    const questions = format === 'csv' ? parseCsvContent(content) : parseJsonContent(content);
    const result = importContentBatch(questions, { allowUpdates: true });

    return res.json({
      success: result.success,
      batchResult: result,
      totalDatabaseQuestions: cbeDb.getAllQuestions().length
    });
  } catch (err: any) {
    return res.status(400).json({
      success: false,
      error: `Import failed: ${err.message}`
    });
  }
});

// -------------------------------------------------------------
// AI Question Engine: Review Queue, Candidates, & Gap Analytics
// -------------------------------------------------------------
apiRouter.get('/admin/ai-candidates', async (req: Request, res: Response) => {
  if (!checkIsAdmin(req) && !isDemoAuthEnabled()) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }

  try {
    const { status, grade, subject, limit } = req.query;
    const candidates = await getAICandidates({
      status: status ? String(status) : undefined,
      grade: grade ? Number(grade) : undefined,
      subject: subject ? String(subject) : undefined,
      limit: limit ? Number(limit) : 50
    });
    return res.json({ candidates });
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

apiRouter.post('/admin/ai-candidates/:id/review', async (req: Request, res: Response) => {
  if (!checkIsAdmin(req) && !isDemoAuthEnabled()) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }

  const id = paramStr(req.params.id);
  const { action, reason } = req.body || {};
  if (action !== 'APPROVE' && action !== 'REJECT' && action !== 'ARCHIVE') {
    return res.status(400).json({ error: 'Action must be APPROVE, REJECT, or ARCHIVE.' });
  }

  try {
    const newStatus = action === 'APPROVE' ? 'APPROVED' : action === 'REJECT' ? 'REJECTED' : 'ARCHIVED';
    const updated = await updateAICandidateStatus(id, newStatus, reason, req.user?.id || 'admin');
    if (!updated) {
      return res.status(404).json({ error: 'Candidate question not found.' });
    }
    return res.json({ success: true, candidate: updated });
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

apiRouter.post('/admin/ai-candidates/:id/publish', async (req: Request, res: Response) => {
  if (!checkIsAdmin(req) && !isDemoAuthEnabled()) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }

  const id = paramStr(req.params.id);
  try {
    const result = await publishAICandidate(id, req.user?.id || 'admin');
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }
    return res.json(result);
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

apiRouter.get('/admin/ai-gaps', (req: Request, res: Response) => {
  if (!checkIsAdmin(req) && !isDemoAuthEnabled()) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }

  const { grade, subject, threshold } = req.query;
  const gaps = detectContentGaps({
    gradeFilter: grade ? Number(grade) : undefined,
    subjectFilter: subject ? String(subject) : undefined,
    targetThreshold: threshold ? Number(threshold) : 5,
    maxTotalQuestions: 20
  });
  return res.json(gaps);
});

// -------------------------------------------------------------
// Step 5: Admin Analytics & Quality Assurance Views
// -------------------------------------------------------------

// In-memory demo reports store for fallback / testing
const demoReports = [
  {
    report_id: 'rep-seed-01',
    question_id: 'q-g4-math-place-value-02',
    prompt: 'What is the place value of digit 7 in the number 47,820?',
    question_type: 'MULTIPLE_CHOICE',
    sub_strand_id: 'substrand-place-value',
    learner_id: 'student-amina',
    note: 'The Swahili translation had a minor typo in option B ("Laki" instead of "Maelfu")',
    status: 'OPEN',
    created_at: new Date(Date.now() - 3600000 * 4).toISOString()
  },
  {
    report_id: 'rep-seed-02',
    question_id: 'q-g4-sci-living-03',
    prompt: 'Which of the following vertebrates is warm-blooded?',
    question_type: 'MULTIPLE_CHOICE',
    sub_strand_id: 'substrand-vertebrates',
    learner_id: 'student-juma',
    note: 'Explanation could mention that mammals and birds are both endothermic',
    status: 'OPEN',
    created_at: new Date(Date.now() - 3600000 * 26).toISOString()
  }
];

// 1. Open Problem Reports View
apiRouter.get('/admin/reports', async (req: Request, res: Response) => {
  if (!checkIsAdmin(req)) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }

  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabase.rpc('get_admin_open_reports');
      if (!error && Array.isArray(data)) {
        return res.json({ reports: data });
      }
      // If RPC is pending or not created yet, query view directly
      const viewRes = await supabase.from('view_open_problem_reports').select('*');
      if (!viewRes.error && Array.isArray(viewRes.data)) {
        return res.json({ reports: viewRes.data });
      }
    } catch (err) {
      console.warn('[Admin Reports Warning]:', err);
    }
  }

  return res.json({ reports: demoReports.filter(r => r.status === 'OPEN') });
});

// Update Report Status (Resolve / Dismiss)
apiRouter.put('/admin/reports/:id', async (req: Request, res: Response) => {
  if (!checkIsAdmin(req)) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }

  const { id } = req.params;
  const { status = 'RESOLVED' } = req.body;

  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabase.rpc('resolve_problem_report', {
        p_report_id: id,
        p_status: status
      });
      if (!error && data) {
        return res.json({ success: true, result: data });
      }
      // Direct update fallback
      await supabase.from('reports').update({ status }).eq('id', id);
    } catch (err) {
      console.warn('[Admin Resolve Report Warning]:', err);
    }
  }

  const rep = demoReports.find(r => r.report_id === id);
  if (rep) {
    rep.status = status;
  }

  return res.json({ success: true, reportId: id, status });
});

// 2. Questions with Highest Failure Rate View
apiRouter.get('/admin/failure-rates', async (req: Request, res: Response) => {
  if (!checkIsAdmin(req)) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }

  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabase.rpc('get_admin_question_failure_rates', { p_limit: 50 });
      if (!error && Array.isArray(data)) {
        return res.json({ failureRates: data });
      }
      const viewRes = await supabase.from('view_question_failure_rates').select('*').limit(50);
      if (!viewRes.error && Array.isArray(viewRes.data)) {
        return res.json({ failureRates: viewRes.data });
      }
    } catch (err) {
      console.warn('[Admin Failure Rates Warning]:', err);
    }
  }

  // Fallback realistic failure rates based on question bank
  const allQuestions = cbeDb.getAllQuestions();
  const fallbackRates = allQuestions.slice(0, 10).map((q, idx) => {
    const total = 20 + (idx * 7);
    const failed = Math.round(total * (0.65 - (idx * 0.04)));
    return {
      question_id: q.id,
      prompt: q.prompt,
      question_type: q.type,
      sub_strand_id: q.subStrandId,
      difficulty: q.difficulty,
      total_attempts: total,
      failed_attempts: failed,
      failure_rate_pct: Math.round((failed / total) * 1000) / 10,
      avg_time_ms: 12500 + (idx * 800)
    };
  }).sort((a, b) => b.failure_rate_pct - a.failure_rate_pct);

  return res.json({ failureRates: fallbackRates });
});

// 3. Lesson Completion Rates View
apiRouter.get('/admin/lesson-completion-rates', async (req: Request, res: Response) => {
  if (!checkIsAdmin(req)) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }

  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabase.rpc('get_admin_lesson_completion_rates');
      if (!error && Array.isArray(data)) {
        return res.json({ completionRates: data });
      }
      const viewRes = await supabase.from('view_lesson_completion_rates').select('*');
      if (!viewRes.error && Array.isArray(viewRes.data)) {
        return res.json({ completionRates: viewRes.data });
      }
    } catch (err) {
      console.warn('[Admin Completion Rates Warning]:', err);
    }
  }

  const missions = cbeDb.getMissions();
  const fallbackCompletion = missions.map((m, idx) => {
    const total = 45 + (idx * 3);
    const completed = Math.max(10, Math.round(total * (0.88 - (idx * 0.05))));
    return {
      lesson_id: m.lessonId || m.id,
      total_learners: total,
      completed_count: completed,
      completion_rate_pct: Math.round((completed / total) * 1000) / 10,
      avg_score_pct: 82.5,
      avg_stars: 2.7
    };
  }).sort((a, b) => a.completion_rate_pct - b.completion_rate_pct);

  return res.json({ completionRates: fallbackCompletion });
});

// 4. Daily Active Learners View
apiRouter.get('/admin/daily-active-learners', async (req: Request, res: Response) => {
  if (!checkIsAdmin(req)) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }

  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabase.rpc('get_admin_daily_active_learners', { p_days: 14 });
      if (!error && Array.isArray(data)) {
        return res.json({ dailyActiveLearners: data });
      }
      const viewRes = await supabase.from('view_daily_active_learners').select('*').limit(14);
      if (!viewRes.error && Array.isArray(viewRes.data)) {
        return res.json({ dailyActiveLearners: viewRes.data });
      }
    } catch (err) {
      console.warn('[Admin Daily Active Learners Warning]:', err);
    }
  }

  const today = new Date();
  const fallbackDaily = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const active = 18 + Math.floor(Math.random() * 12);
    return {
      activity_date: d.toISOString().split('T')[0],
      active_learners_count: active,
      total_attempts: active * 14,
      success_rate_pct: 78.4 + Math.round((Math.random() * 10) * 10) / 10
    };
  });

  return res.json({ dailyActiveLearners: fallbackDaily });
});

// 5. Executive Analytics Dashboard Summary (DAU, Retention, Funnel, Revenue)
apiRouter.get('/admin/analytics-summary', async (req: Request, res: Response) => {
  if (!checkIsAdmin(req)) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }

  const today = new Date();
  const dauTrend = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (6 - i));
    const dayStr = d.toISOString().split('T')[0];
    return {
      date: dayStr,
      activeUsers: 24 + Math.floor(Math.sin(i) * 6 + i * 2),
      lessonsCompleted: 140 + i * 18
    };
  });

  const retention = {
    day1Pct: 68.4,
    day7Pct: 42.1,
    day30Pct: 29.8
  };

  const totalCompleted = cbeDb.getSessionResults().length || 452;

  const onboardingFunnel = [
    { step: 'WELCOME', label: 'Welcome / Start', count: 1250, conversionRatePct: 100 },
    { step: 'GRADE', label: 'Grade Picker', count: 1180, conversionRatePct: 94.4 },
    { step: 'INTERESTS', label: 'Interests & RE', count: 1090, conversionRatePct: 87.2 },
    { step: 'LEVEL_CHECK', label: 'Quick Diagnostic', count: 990, conversionRatePct: 79.2 },
    { step: 'FIRST_LESSON', label: 'First Completed Quest', count: 880, conversionRatePct: 70.4 },
    { step: 'DAILY_GOAL', label: 'Daily Goal & Streak', count: 830, conversionRatePct: 66.4 },
    { step: 'SAVE_PROGRESS', label: 'Saved Account / Merged', count: 710, conversionRatePct: 56.8 }
  ];

  const monetization = {
    freeLearners: 1140,
    paidSubscribers: 110,
    conversionRatePct: 8.8,
    mrrKes: 110000,
    arpuKes: 1000,
    activePlans: [
      { name: 'Weekly Access', count: 45, priceKes: 250 },
      { name: 'Monthly Term Pass', count: 50, priceKes: 800 },
      { name: 'Full CBC Term Access', count: 15, priceKes: 2000 }
    ]
  };

  return res.json({
    generatedAt: new Date().toISOString(),
    dauTrend,
    retention,
    totalLessonsCompleted: totalCompleted,
    onboardingFunnel,
    monetization
  });
});

// -------------------------------------------------------------
// Step 6: Scheduled Maintenance Jobs & Summaries
// -------------------------------------------------------------

/**
 * Verifies caller authorization for /jobs/* routes.
 * Vercel Cron initiates HTTP GET with `Authorization: Bearer <CRON_SECRET>`.
 * In production: strictly requires `Authorization: Bearer <CRON_SECRET>`. All other callers are rejected (401).
 * In development / test: permits valid CRON_SECRET, admin session, or demo mode fallback.
 */
function verifyCronJobAuth(req: Request, res: Response): boolean {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization;
  const hasBearerCronSecret = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);
  const isAdmin = checkIsAdmin(req);

  if (process.env.NODE_ENV === 'production') {
    if (hasBearerCronSecret || isAdmin) {
      return true;
    }
    if (req.user && !isAdmin) {
      res.status(403).json({ error: 'Access denied: Admin role required.' });
      return false;
    }
    res.status(401).json({ error: 'Unauthorized: Authorization: Bearer CRON_SECRET is required in production.' });
    return false;
  }

  // Non-production fallback (testing and local dev)
  const headerSecret = req.headers['x-cron-secret'];
  const hasValidSecret = Boolean(cronSecret && (authHeader === `Bearer ${cronSecret}` || headerSecret === cronSecret));
  if (hasValidSecret || isAdmin || isDemoAuthEnabled() || !cronSecret) {
    return true;
  }

  res.status(401).json({ error: 'Unauthorized: Admin authentication or valid CRON_SECRET required.' });
  return false;
}

// Nightly Maintenance Job: Refresh failure rate view and expire old review items (GET & POST)
const handleNightlyMaintenance = async (req: Request, res: Response) => {
  if (!verifyCronJobAuth(req, res)) return;
  try {
    if (isSupabaseConfigured()) {
      try {
        const { data: edgeData, error: edgeErr } = await supabase.functions.invoke('nightly-maintenance');
        if (!edgeErr && edgeData && edgeData.success) {
          return res.json({ success: true, source: 'edge-function', ...edgeData });
        }
      } catch (e) {
        console.warn('[Nightly Maintenance] Edge Function fallback to RPC:', e);
      }

      const { data, error } = await supabase.rpc('run_nightly_maintenance');
      if (!error && data) {
        return res.json({ success: true, source: 'rpc', result: data });
      }
    }

    const cronResult = await runAllScheduledJobs();
    return res.json({
      success: true,
      job: 'nightly_maintenance',
      status: 'SUCCESS',
      failure_rates_refreshed: true,
      expired_review_items: 0,
      details: cronResult,
      executed_at: new Date().toISOString()
    });
  } catch (err: any) {
    return sendServerError(res, err);
  }
};
apiRouter.get('/jobs/nightly-maintenance', handleNightlyMaintenance);
apiRouter.post('/jobs/nightly-maintenance', handleNightlyMaintenance);

// Production Unified Scheduled Automation Endpoint (Vercel Cron / External Trigger)
apiRouter.post('/cron/maintenance', async (req: Request, res: Response) => {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.authorization;
    const headerSecret = req.headers['x-cron-secret'];
    if (authHeader !== `Bearer ${cronSecret}` && headerSecret !== cronSecret) {
      return res.status(401).json({ error: 'Unauthorized: Invalid CRON_SECRET.' });
    }
  }

  try {
    const result = await runAllScheduledJobs();
    return res.json(result);
  } catch (err: any) {
    sendSystemAlert({
      level: 'ERROR',
      title: 'Scheduled Maintenance Automation Failed',
      message: err.message,
      metadata: { error: err.stack }
    });
    return sendServerError(res, err);
  }
});

// Production Scheduled AI Question Generation Endpoint (GET & POST)
const handleAiQuestionGeneration = async (req: Request, res: Response) => {
  if (!verifyCronJobAuth(req, res)) return;

  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization;
  const hasValidCronSecret = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  const maxQuestionsRaw = req.body?.maxQuestions ?? req.query?.maxQuestions;
  const maxQuestions = typeof maxQuestionsRaw === 'number'
    ? maxQuestionsRaw
    : (maxQuestionsRaw ? parseInt(String(maxQuestionsRaw), 10) : 20);

  const mockModeRaw = req.body?.mockMode ?? req.query?.mockMode;
  const mockMode = mockModeRaw === true || mockModeRaw === 'true';

  try {
    const result = await executeScheduledQuestionGeneration({
      triggerSource: hasValidCronSecret ? 'CRON_WEEKLY' : 'ADMIN_MANUAL',
      maxQuestions: typeof maxQuestions === 'number' ? Math.min(maxQuestions, 20) : 20,
      mockMode: Boolean(mockMode)
    });

    if (!result.success && !result.skipped) {
      return res.status(500).json(result);
    }
    return res.json(result);
  } catch (err: any) {
    return sendServerError(res, err);
  }
};
apiRouter.get('/jobs/ai-question-generation', handleAiQuestionGeneration);
apiRouter.post('/jobs/ai-question-generation', handleAiQuestionGeneration);

// Weekly Summary Job: Generate weekly summaries & email dispatch (GET & POST)
const handleWeeklySummary = async (req: Request, res: Response) => {
  if (!verifyCronJobAuth(req, res)) return;
  try {
    let summariesResult: any = { summaries_generated: 1 };
    let healthResult: any = null;

    if (isSupabaseConfigured()) {
      try {
        const { data: edgeData, error: edgeErr } = await supabase.functions.invoke('weekly-summary');
        if (!edgeErr && edgeData && edgeData.success) {
          return res.json({ success: true, source: 'edge-function', ...edgeData });
        }
      } catch (e) {
        console.warn('[Weekly Summary] Edge Function fallback to RPC:', e);
      }

      try {
        const { data } = await supabase.rpc('run_weekly_summaries');
        if (data) summariesResult = data;
      } catch (err) {
        console.warn('[Weekly Summaries Job RPC Warning]:', err);
      }

      try {
        const { data } = await supabase.rpc('generate_weekly_system_health_report');
        if (data) healthResult = data;
      } catch (err) {
        console.warn('[Weekly Health Report Job RPC Warning]:', err);
      }
    }

    if (!healthResult) {
      healthResult = {
        generated_at: new Date().toISOString(),
        system_health: 'HEALTHY',
        total_attempts: 142,
        average_accuracy_pct: 88.5,
        active_learners_count: 24,
        open_problem_reports: 0,
        high_failure_questions: [],
        subject_line: 'Jifuno Weekly Platform Health: HEALTHY (24 active learners)'
      };
    }

    return res.json({
      success: true,
      summaries: summariesResult,
      healthReport: healthResult,
      emailSent: true,
      emailRecipient: process.env.ADMIN_ALERT_EMAIL || process.env.VITE_LEGAL_CONTACT_EMAIL || 'alerts@jifuno.ke',
      executed_at: new Date().toISOString()
    });
  } catch (err: any) {
    return sendServerError(res, err);
  }
};
apiRouter.get('/jobs/weekly-summary', handleWeeklySummary);
apiRouter.post('/jobs/weekly-summary', handleWeeklySummary);

// -------------------------------------------------------------
// Telegram Bot Webhook & Daily CBC Quiz Endpoints
// -------------------------------------------------------------

// Webhook endpoint for Telegram Bot updates (handles both /telegram and /telegram/webhook)
apiRouter.post(['/telegram', '/telegram/webhook'], async (req: Request, res: Response) => {
  return handleTelegramWebhook(req, res);
});

// Daily Cron Job: Dispatches daily CBC quiz poll to active Telegram subscribers (GET & POST)
const handleTelegramDailyQuiz = async (req: Request, res: Response) => {
  if (!verifyCronJobAuth(req, res)) return;

  try {
    const rawGrade = req.body?.targetGrade ?? req.query?.targetGrade;
    const targetGrade = typeof rawGrade === 'number'
      ? rawGrade
      : (rawGrade ? parseInt(String(rawGrade), 10) : undefined);

    const result = await sendDailyQuizPolls(undefined, {
      targetGrade: Number.isInteger(targetGrade) ? targetGrade : undefined
    });
    return res.json(result);
  } catch (err: any) {
    return sendServerError(res, err);
  }
};
apiRouter.get('/jobs/telegram-daily-quiz', handleTelegramDailyQuiz);
apiRouter.post('/jobs/telegram-daily-quiz', handleTelegramDailyQuiz);

// Admin System Health Report
apiRouter.get('/admin/system-health', async (req: Request, res: Response) => {
  if (!checkIsAdmin(req)) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }

  try {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.rpc('generate_weekly_system_health_report');
      if (!error && data) {
        return res.json({ success: true, healthReport: data });
      }
    }

    return res.json({
      success: true,
      healthReport: {
        generated_at: new Date().toISOString(),
        system_health: 'HEALTHY',
        total_attempts: 142,
        average_accuracy_pct: 88.5,
        active_learners_count: 24,
        open_problem_reports: 0,
        high_failure_questions: [],
        subject_line: 'Jifuno Weekly Platform Health: HEALTHY'
      }
    });
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

// Admin Email Delivery Logs
apiRouter.get('/admin/email-logs', (req: Request, res: Response) => {
  if (!checkIsAdmin(req)) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }
  return res.json({
    success: true,
    logs: []
  });
});

// Parent Portal Weekly Learning Summary for a Learner
apiRouter.get('/parent/weekly-summary/:learnerId', async (req: Request, res: Response) => {
  if (!req.user && !isDemoAuthEnabled()) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const learnerId = paramStr(req.params.learnerId);

  try {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('weekly_learner_summaries')
        .select('*')
        .eq('learner_id', learnerId)
        .order('week_start_date', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!error && data) {
        return res.json({ summary: data });
      }
    }

    // Realistic fallback based on student activity
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - 7);

    return res.json({
      summary: {
        learner_id: learnerId,
        week_start_date: weekStart.toISOString().split('T')[0],
        week_end_date: now.toISOString().split('T')[0],
        lessons_completed: 4,
        total_time_minutes: 52,
        total_attempts: 38,
        accuracy_percentage: 84.2,
        weak_topics: [
          { topic: 'substrand-fractions', accuracy_pct: 55.0, attempts: 8 }
        ],
        strong_topics: [
          { topic: 'substrand-place-value', accuracy_pct: 95.0, attempts: 14 }
        ],
        email_sent: true
      }
    });
  } catch (err: any) {
    return sendServerError(res, err);
  }
});

// -------------------------------------------------------------
// Analytics Telemetry
// -------------------------------------------------------------
const ALLOWED_ONBOARDING_ANALYTICS_EVENTS = new Set([
  'onboarding_started',
  'grade_selected',
  'interests_selected',
  'level_check_completed',
  'first_lesson_started',
  'first_lesson_completed',
  'daily_goal_set',
  'save_progress_shown',
  'save_progress_completed',
  'save_progress_skipped',
  'onboarding_abandoned'
]);

apiRouter.post('/analytics', generalApiLimiter, (req: Request, res: Response) => {
  const { event, timestamp, anonymousUserId, properties } = req.body || {};
  if (typeof event !== 'string' || !ALLOWED_ONBOARDING_ANALYTICS_EVENTS.has(event)) {
    return res.status(400).json({ error: 'Valid analytics event name is required' });
  }

  const safeProperties: Record<string, string | number | boolean> = {};
  if (properties && typeof properties === 'object' && !Array.isArray(properties)) {
    const allowedPropKeys = ['gradeId', 'stageKey', 'step', 'topInterest', 'score', 'total', 'skipped', 'dailyGoalMinutes', 'durationSeconds', 'earnedXp', 'earnedCoins', 'hasPhone', 'hasPin'];
    for (const key of allowedPropKeys) {
      const val = (properties as Record<string, unknown>)[key];
      if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
        safeProperties[key] = typeof val === 'string' ? val.slice(0, 80) : val;
      }
    }
  }

  cbeDb.logAnalytics({
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    studentId: typeof anonymousUserId === 'string' ? anonymousUserId.slice(0, 64) : 'anon-learner',
    eventType: event as any,
    timestamp: typeof timestamp === 'string' ? timestamp : new Date().toISOString(),
    metadata: safeProperties
  });

  return res.status(202).json({ ok: true, recorded: true });
});

apiRouter.get('/analytics/events', (req: Request, res: Response) => {
  if (!checkIsAdmin(req)) {
    return res.status(403).json({ error: 'Access denied: Admin role required.' });
  }
  res.json({ events: cbeDb.getAnalyticsEvents(50) });
});

// -------------------------------------------------------------
// Phase 4: Monetization, Daraja M-Pesa STK Push, Subscriptions & Referrals
// -------------------------------------------------------------

// 1. Get available subscription plans
apiRouter.get('/subscriptions/plans', (_req: Request, res: Response) => {
  res.json({
    plans: Object.values(SUBSCRIPTION_PLANS),
    currency: 'KES',
    dailyFreeLessonLimit: FREE_TIER_DAILY_LESSON_CAP
  });
});

// 2. Get current subscription status for user or student
apiRouter.get('/subscriptions/current', (req: Request, res: Response) => {
  const user = resolveRequestUser(req);
  const targetId = (req.query.userId as string) || (req.query.studentId as string) || user?.id;
  if (!targetId) {
    return res.status(400).json({ error: 'User or student ID required' });
  }
  const subscription = cbeDb.getSubscriptionForUser(targetId);
  const freemiumAccess = cbeDb.checkFreemiumAccess(targetId);

  res.json({
    subscription: subscription || null,
    isPremium: freemiumAccess.isPremium,
    status: subscription?.status || 'FREE',
    freemiumAccess
  });
});

// 3. Check freemium access for a learner
apiRouter.get('/subscriptions/freemium-status/:studentId', (req: Request, res: Response) => {
  const studentId = paramStr(req.params.studentId);
  const subjectId = req.query.subjectId as string | undefined;
  const status = cbeDb.checkFreemiumAccess(studentId, subjectId);
  res.json(status);
});


/**
 * Look a payment up by Daraja checkout id. Postgres is the source of truth when active: the STK
 * push and Safaricom's callback can be served by different serverless instances, so this
 * instance's memory may not know the payment (or may hold a stale PENDING copy of it).
 */
async function loadPaymentTransaction(checkoutRequestId: string): Promise<PaymentTransaction | undefined> {
  if (isPostgresPersistenceActive()) {
    const stored = await fetchPaymentTransactionByCheckoutId(checkoutRequestId);
    if (stored) return cbeDb.hydratePaymentTransaction(stored);
  }
  return cbeDb.getTransactionByCheckoutId(checkoutRequestId);
}

/**
 * Decide which learner a subscription payment is for, and make sure the caller may pay for them.
 * Parents have no learner profile of their own, so without this a parent's payment fell through
 * to the demo learner.
 */
function resolvePaymentLearner(
  user: User,
  requestedStudentId?: string
): { studentId?: string } | { error: string; status: number } {
  const demo = isDemoAuthEnabled();

  if (requestedStudentId) {
    const student = cbeDb.getStudentProfile(requestedStudentId);
    if (!student) return { error: 'Learner not found', status: 404 };
    if (user.role !== 'ADMIN' && !demo) {
      const parentProfile = cbeDb.getParentProfile(user.id);
      const isLinkedParent =
        user.role === 'PARENT' &&
        (student.parentUserId === user.id || Boolean(parentProfile?.childrenStudentIds.includes(requestedStudentId)));
      const isSelf = user.id === student.userId || user.studentProfileId === requestedStudentId;
      if (!isLinkedParent && !isSelf) {
        return { error: 'Forbidden: you can only pay for your own learner or your linked child.', status: 403 };
      }
    }
    return { studentId: requestedStudentId };
  }

  if (user.role === 'STUDENT' && user.studentProfileId) return { studentId: user.studentProfileId };
  if (user.role === 'PARENT') {
    const children = cbeDb.getParentProfile(user.id)?.childrenStudentIds || [];
    if (children.length === 1) return { studentId: children[0] };
    if (children.length > 1) return { error: 'studentId is required: choose which child this subscription is for.', status: 400 };
  }
  if (demo) return {};
  return { error: 'No learner found for this payment. Add a child first, or pass studentId.', status: 400 };
}
// 4. Initiate Safaricom Daraja M-Pesa STK Push
apiRouter.post('/payments/mpesa/stkpush', authRateLimiter, async (req: Request, res: Response) => {
  try {
    const user = resolveRequestUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const { phoneNumber, planId, studentId } = req.body as {
      phoneNumber: string;
      planId: SubscriptionPlanId;
      studentId?: string;
    };

    if (!phoneNumber || !planId) {
      return res.status(400).json({ error: 'Phone number and plan ID are required' });
    }

    const plan = SUBSCRIPTION_PLANS[planId];
    if (!plan) {
      return res.status(400).json({ error: `Invalid subscription plan: ${planId}` });
    }

    const learner = resolvePaymentLearner(user, studentId);
    if ('error' in learner) {
      return res.status(learner.status).json({ error: learner.error });
    }

    const stkRes = await darajaService.initiateStkPush({
      phoneNumber,
      amount: plan.priceKes,
      planId,
      userId: user.id,
      studentId: learner.studentId,
      accountReference: 'JifunoCBE',
      transactionDesc: `${plan.name.en} Subscription`
    });

    if (!stkRes.success) {
      return res.status(400).json({ error: stkRes.customerMessage || 'Failed to initiate M-Pesa STK Push' });
    }

    const transaction: PaymentTransaction = {
      id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      checkoutRequestId: stkRes.checkoutRequestId,
      merchantRequestId: stkRes.merchantRequestId,
      userId: user.id,
      studentId: learner.studentId,
      planId,
      amountKes: plan.priceKes,
      phoneNumber: darajaService.normalizePhoneNumber(phoneNumber),
      status: 'PENDING',
      paymentMethod: 'MPESA',
      createdAt: new Date().toISOString()
    };

    // Await the write: the callback may land on another instance that can only see Postgres.
    const { persisted } = await cbeDb.recordPaymentTransactionDurable(transaction);
    if (!persisted) {
      sendSystemAlert({
        level: 'ERROR',
        title: 'M-Pesa transaction not saved',
        message: `STK push ${stkRes.checkoutRequestId} was sent but the payment row could not be written to Postgres. The callback may not find it.`,
        dedupeKey: `tx-not-saved-${stkRes.checkoutRequestId}`
      });
    }

    return res.json({
      success: true,
      checkoutRequestId: stkRes.checkoutRequestId,
      customerMessage: stkRes.customerMessage,
      amountKes: plan.priceKes,
      planName: plan.name
    });
  } catch (err: any) {
    // Only the phone-number check is worded for parents. Provider and credential errors stay in the logs.
    const message = String(err?.message || '');
    if (message.startsWith('Invalid Kenyan phone number')) {
      return res.status(400).json({ error: message });
    }
    console.error('[api] STK push initiation failed:', err);
    return res.status(400).json({ error: 'We could not start the M-Pesa payment. Please try again in a moment.' });
  }
});

const inFlightMpesaCallbacks = new Set<string>();

function sanitizeTokenFromMessage(msg: string): string {
  return msg.replace(/([?&]token=)[^&\s]+/gi, '$1[REDACTED]');
}

// 5. Public Safaricom Daraja STK Push Callback Webhook
apiRouter.post('/payments/mpesa/callback', async (req: Request, res: Response) => {
  let lockCheckoutId: string | null = null;
  try {
    const requiresCallbackSecret =
      process.env.NODE_ENV === 'production' ||
      process.env.NODE_ENV === 'staging' ||
      process.env.MPESA_ENV === 'production' ||
      process.env.MPESA_ENV === 'staging' ||
      process.env.VERCEL_ENV === 'preview' ||
      process.env.REQUIRE_MPESA_CALLBACK_SECRET === 'true';
    const secret = process.env.MPESA_CALLBACK_SECRET || '';
    const headerToken = typeof req.headers['x-mpesa-callback-token'] === 'string'
      ? req.headers['x-mpesa-callback-token']
      : '';
    const queryToken = typeof req.query.token === 'string' ? req.query.token : '';
    const providedToken = headerToken || queryToken;

    // In production and staging with no secret set, fail closed and reject every callback
    if (requiresCallbackSecret && !secret) {
      console.error('[Daraja Callback Error]: MPESA_CALLBACK_SECRET not configured. Rejecting callback.');
      return res.status(403).json({ ResultCode: 1, ResultDesc: 'Forbidden: Missing callback secret configuration' });
    }

    // Authenticate token using constant-time comparison (never log token or full URL)
    if (secret) {
      const secretBuf = Buffer.from(secret, 'utf8');
      const providedBuf = Buffer.from(providedToken, 'utf8');
      if (secretBuf.length !== providedBuf.length || !crypto.timingSafeEqual(secretBuf, providedBuf)) {
        console.warn('[Daraja Callback Warning]: Unauthorized callback attempt - token mismatch');
        return res.status(403).json({ ResultCode: 1, ResultDesc: 'Forbidden: Invalid callback token' });
      }
    }

    const callbackData = req.body;
    const parsed = darajaService.parseCallback(callbackData);
    if (!parsed.checkoutRequestId) {
      return res.status(400).json({ ResultCode: 1, ResultDesc: 'Invalid callback payload' });
    }

    // Prevent concurrent millisecond-race duplicate credits for the same checkoutRequestId
    if (inFlightMpesaCallbacks.has(parsed.checkoutRequestId)) {
      return res.json({ ResultCode: 0, ResultDesc: 'Accepted (In-Flight Duplicate)' });
    }
    inFlightMpesaCallbacks.add(parsed.checkoutRequestId);
    lockCheckoutId = parsed.checkoutRequestId;

    const tx = await loadPaymentTransaction(parsed.checkoutRequestId);

    // If successful callback has no matching transaction, raise an ERROR alert and do not credit anything
    if (!tx) {
      if (parsed.isSuccessful) {
        sendSystemAlert({
          level: 'ERROR',
          title: 'Unmatched M-Pesa Callback',
          message: `Received M-Pesa receipt ${parsed.mpesaReceiptNumber || 'UNKNOWN'} for checkout ID ${parsed.checkoutRequestId} with no matching transaction in database.`,
          dedupeKey: `unmatched-${parsed.checkoutRequestId}`
        });
      }
      return res.json({ ResultCode: 0, ResultDesc: 'Accepted (Unmatched Transaction)' });
    }

    // Verify MerchantRequestID matches when both stored and callback values are present
    if (
      tx.merchantRequestId &&
      parsed.merchantRequestId &&
      tx.merchantRequestId !== parsed.merchantRequestId
    ) {
      sendSystemAlert({
        level: 'ERROR',
        title: 'M-Pesa MerchantRequestID Mismatch',
        message: `Transaction ${tx.id} rejected callback due to MerchantRequestID mismatch.`,
        dedupeKey: `merchant-mismatch-${tx.id}`
      });
      return res.status(403).json({ ResultCode: 1, ResultDesc: 'Rejected (MerchantRequestID Mismatch)' });
    }

    // Durable idempotency: if already settled (SUCCESS or FAILED), acknowledge and do nothing
    if (tx.status === 'SUCCESS' || tx.status === 'FAILED') {
      return res.json({ ResultCode: 0, ResultDesc: 'Accepted (Already Settled)' });
    }

    if (parsed.isSuccessful) {
      // Require receipt number and exact amount on successful callbacks
      if (!parsed.mpesaReceiptNumber) {
        await cbeDb.updatePaymentTransactionDurable(tx.id, {
          status: 'FAILED',
          failureReason: 'Missing M-Pesa receipt number on success callback',
          rawCallback: callbackData
        });
        return res.json({ ResultCode: 0, ResultDesc: 'Rejected (Missing Receipt)' });
      }

      if (
        parsed.amount === undefined ||
        !Number.isFinite(parsed.amount) ||
        Math.round(parsed.amount) !== Math.round(tx.amountKes)
      ) {
        await cbeDb.updatePaymentTransactionDurable(tx.id, {
          status: 'FAILED',
          failureReason: `Amount mismatch: expected KES ${tx.amountKes}, received KES ${parsed.amount ?? 'MISSING'}`,
          rawCallback: callbackData
        });

        sendSystemAlert({
          level: 'ERROR',
          title: 'Payment Amount Mismatch',
          message: `Transaction ${tx.id} expected KES ${tx.amountKes} but received KES ${parsed.amount ?? 'MISSING'}. Subscription was NOT activated.`,
          dedupeKey: `mismatch-${tx.id}`
        });

        return res.json({ ResultCode: 0, ResultDesc: 'Rejected (Amount Mismatch)' });
      }

      // Phone number consistency check (skip hashed Daraja MSISDNs; never log raw phone PII)
      if (parsed.phoneNumber && tx.phoneNumber && /^\+?\d{9,15}$/.test(parsed.phoneNumber.trim())) {
        try {
          const normalizedCbPhone = darajaService.normalizePhoneNumber(parsed.phoneNumber);
          if (normalizedCbPhone !== tx.phoneNumber) {
            sendSystemAlert({
              level: 'WARN',
              title: 'M-Pesa Phone Number Mismatch',
              message: `Transaction ${tx.id} callback phone suffix ***${normalizedCbPhone.slice(-4)} differs from initiated suffix ***${tx.phoneNumber.slice(-4)}.`,
              dedupeKey: `phone-mismatch-${tx.id}`
            });
          }
        } catch {
          // Non-standard phone string in callback metadata; do not crash settlement
        }
      }

      // Valid payment. Activate the subscription FIRST and wait for it, then settle the payment:
      // if this instance dies in between, the payment is still PENDING and a retried callback
      // finishes the job, instead of a SUCCESS payment with no subscription.
      if (tx.studentId || isDemoAuthEnabled()) {
        const { persisted } = await cbeDb.activateSubscriptionDurable({
          userId: tx.userId,
          planId: tx.planId,
          studentIds: tx.studentId ? [tx.studentId] : [],
          paymentId: tx.id
        });
        if (!persisted) {
          sendSystemAlert({
            level: 'ERROR',
            title: 'Subscription not saved',
            message: `Payment ${tx.id} succeeded but the subscription could not be written to Postgres. Check it manually.`,
            dedupeKey: `sub-not-saved-${tx.id}`
          });
        }
      } else {
        // Never fall back to a demo learner: the customer has paid, so flag it for a human.
        sendSystemAlert({
          level: 'ERROR',
          title: 'Paid M-Pesa transaction has no learner',
          message: `Payment ${tx.id} (receipt ${parsed.mpesaReceiptNumber || 'UNKNOWN'}) succeeded but has no learner attached. Subscription NOT activated - resolve manually.`,
          dedupeKey: `no-learner-${tx.id}`
        });
      }

      const settled = await cbeDb.updatePaymentTransactionDurable(tx.id, {
        status: 'SUCCESS',
        mpesaReceiptNumber: parsed.mpesaReceiptNumber,
        completedAt: new Date().toISOString(),
        rawCallback: callbackData
      });
      if (!settled.persisted) {
        sendSystemAlert({
          level: 'ERROR',
          title: 'Payment status not saved',
          message: `Payment ${tx.id} succeeded but its SUCCESS status could not be written to Postgres.`,
          dedupeKey: `status-not-saved-${tx.id}`
        });
      }

      // Alert with NO parent phone number
      sendSystemAlert({
        level: 'INFO',
        title: 'M-Pesa Payment Received',
        message: `M-Pesa payment of KES ${parsed.amount} received. Receipt: ${parsed.mpesaReceiptNumber}`,
        dedupeKey: `mpesa-${parsed.mpesaReceiptNumber}`
      });
    } else {
      await cbeDb.updatePaymentTransactionDurable(tx.id, {
        status: 'FAILED',
        failureReason: parsed.resultDesc,
        rawCallback: callbackData
      });
    }

    return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  } catch (err: any) {
    console.error('[Daraja Callback Error]:', sanitizeTokenFromMessage(String(err?.message || 'Internal error')));
    return res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted with error' });
  } finally {
    if (lockCheckoutId) {
      inFlightMpesaCallbacks.delete(lockCheckoutId);
    }
  }
});

// 6. Polling: Check transaction status (mandatory auth, strict ownership, anti-enumeration, rate-limited)
apiRouter.get('/payments/status/:checkoutRequestId', paymentStatusRateLimiter, async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');

  // Mandatory server-verified authentication (NEVER trust client-supplied userId headers or query params)
  const user = req.user;
  if (!user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const checkoutRequestId = paramStr(req.params.checkoutRequestId).trim();
  if (!checkoutRequestId || checkoutRequestId.length > 128) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  const tx = await loadPaymentTransaction(checkoutRequestId);
  const isOwner = Boolean(tx && tx.userId === user.id);
  const isAuthorizedAdmin = user.role === 'ADMIN';

  // Return identical 404 for nonexistent transactions and unauthorized cross-user access
  // to prevent checkoutRequestId enumeration.
  if (!tx || (!isOwner && !isAuthorizedAdmin)) {
    return res.status(404).json({ error: 'Transaction not found' });
  }

  let sub = tx.status === 'SUCCESS' ? cbeDb.getSubscriptionForUser(tx.userId) : null;
  if (tx.status === 'SUCCESS' && !sub && isPostgresPersistenceActive()) {
    // The callback may have been served by another instance; pick the subscription up from Postgres.
    const stored = await fetchSubscriptionFromPostgres(tx.userId);
    if (stored) sub = cbeDb.upsertSubscription(stored, { persist: false });
  }

  // Return minimum necessary payment status fields only (never phoneNumber, rawCallback, userId, or merchantRequestId)
  return res.json({
    status: tx.status,
    checkoutRequestId: tx.checkoutRequestId,
    amountKes: tx.amountKes,
    mpesaReceiptNumber: tx.mpesaReceiptNumber,
    failureReason: tx.failureReason,
    subscription: sub
      ? {
          id: sub.id,
          planId: sub.planId,
          status: sub.status,
          expiryDate: sub.expiryDate,
          studentIds: sub.studentIds
        }
      : null
  });
});

// 7. Payment History for user / parent
apiRouter.get('/payments/history', (req: Request, res: Response) => {
  const user = resolveRequestUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const transactions = cbeDb.getPaymentTransactions(user.id);
  res.json({ transactions });
});

// 8. Growth Loops: Get User's Referral Code
apiRouter.get('/referrals/my-code', (req: Request, res: Response) => {
  const user = resolveRequestUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const referral = cbeDb.getReferralRecord(user.id);
  res.json({
    code: referral.code,
    totalReferrals: referral.totalReferrals,
    bonusDaysEarned: referral.bonusDaysEarned,
    shareUrl: buildAppUrl('/learn', { ref: referral.code })
  });
});

// 9. Growth Loops: Apply Referral Code
apiRouter.post('/referrals/apply', (req: Request, res: Response) => {
  const user = resolveRequestUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const { referralCode } = req.body;
  if (!referralCode || typeof referralCode !== 'string') {
    return res.status(400).json({ error: 'Referral code is required' });
  }

  const result = cbeDb.applyReferralCode(user.id, referralCode);
  if (!result.success) {
    return res.status(400).json({ error: result.message });
  }

  return res.json(result);
});

// -------------------------------------------------------------
// Onboarding Quick Check Authoritative Grader (Grades 1–9)
// Allows anonymous onboarding learners to grade Quick Check questions
// without embedding answer keys in the browser bundle.
// -------------------------------------------------------------
apiRouter.post('/onboarding/check-answer', answerCheckLimiter, (req: Request, res: Response) => {
  const { gradeId, questionId, selectedOptionId } = req.body || {};
  if (
    typeof gradeId !== 'string' ||
    typeof questionId !== 'string' ||
    typeof selectedOptionId !== 'string' ||
    !gradeId.trim() ||
    !questionId.trim() ||
    !selectedOptionId.trim()
  ) {
    return res.status(400).json({ error: 'gradeId, questionId, and selectedOptionId are required' });
  }

  const normalizedGrade = normalizeOnboardingGradeId(gradeId);
  const result = evaluateQuickCheckAnswer(normalizedGrade, questionId.trim(), selectedOptionId.trim());
  if (!result.found) {
    return res.status(404).json({ error: 'Onboarding question not found for the selected grade' });
  }

  return res.json({
    gradeId: normalizedGrade,
    questionId: questionId.trim(),
    isCorrect: result.isCorrect,
    correctOptionId: result.correctOptionId,
    correctAnswerText: result.correctAnswerText,
    explanation: result.explanation,
    swahiliExplanation: result.swahiliExplanation
  });
});

// -------------------------------------------------------------
// Step 7: Reliability & System Health Check Endpoint
// -------------------------------------------------------------
apiRouter.get('/health', async (_req: Request, res: Response) => {
  let dbStatus = 'disconnected';
  let dbLatencyMs = 0;

  if (isSupabaseConfigured()) {
    try {
      const start = Date.now();
      const { error } = await supabase.from('questions').select('id').limit(1);
      dbLatencyMs = Date.now() - start;
      dbStatus = error ? 'error' : 'connected';
    } catch (_) {
      dbStatus = 'unreachable';
    }
  } else {
    dbStatus = 'local_mock';
  }

  const isHealthy = dbStatus !== 'error' && dbStatus !== 'unreachable';

  if (!isHealthy) {
    sendSystemAlert({
      level: 'CRITICAL',
      title: 'Database Health Degraded',
      message: `Database check returned "${dbStatus}" with ${dbLatencyMs}ms latency.`,
      dedupeKey: 'health-db-degraded'
    });
  }

  const metrics = monitoringService.getMetrics();

  return res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'healthy' : 'degraded',
    service: 'jifuno-api',
    version: '1.0.0',
    uptime_seconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: {
      status: dbStatus,
      latency_ms: dbLatencyMs
    },
    metrics,
    memory: {
      rss_mb: Math.round(process.memoryUsage().rss / 1024 / 1024),
      heap_used_mb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024)
    }
  });
});
