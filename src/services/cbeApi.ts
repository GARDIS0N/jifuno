import {
  User,
  StudentProfile,
  ParentProfile,
  TeacherProfile,
  UserRole,
  Grade,
  LearningArea,
  Strand,
  SubStrand,
  Lesson,
  GameWorld,
  Mission,
  Question,
  LearningSessionResult,
  StrandMastery,
  Achievement,
  SchoolClass,
  ContentStatus
} from '../types/cbe.js';

import {
  fallbackUser,
  fallbackStudent,
  fallbackGrades,
  fallbackWorlds,
  fallbackMissions,
  fallbackLearningAreas,
  fallbackStrands,
  fallbackSubStrands,
  fallbackLessons,
  fallbackQuestions,
  fallbackAchievements,
  fallbackMasteries
} from '../data/cbeFallback.js';

import {
  getAllGrades as getCurriculumGrades,
  getSubjectsForGrade as getCurriculumSubjects,
  getStrandsForSubject as getCurriculumStrands,
  getSubStrandsForStrand as getCurriculumSubStrands,
  getQuest as getCurriculumQuest,
  getAllQuests as getCurriculumAllQuests
} from '../data/curriculum/index.js';

import { supabase, isSupabaseConfigured, getSession } from './supabaseClient.js';
import { offlineSyncService } from './offlineSync.js';
import { evaluateAnswer } from '../utils/answerValidation.js';
import { DEMO_MODE_ENABLED } from '../utils/demoMode.js';
import type { MasteryProximity } from '../utils/adaptiveDifficulty.js';

/** How close a learner is to mastering one skill, with a parent-friendly name. */
export type ChildSkillProximity = MasteryProximity & { skillName: string };

export interface AuthMeResponse {
  user: User;
  studentProfile?: StudentProfile;
  parentProfile?: ParentProfile;
  teacherProfile?: TeacherProfile;
}

export interface MissionDetailsResponse {
  mission: Mission;
  lesson?: Lesson;
  questions: Question[];
}

export interface StudentStatsResponse {
  student: StudentProfile;
  masteries: StrandMastery[];
  achievements: (Achievement & { isUnlocked: boolean })[];
  recentSessions: LearningSessionResult[];
}

const PARENT_SESSION_KEY = 'jifuno_parent_session';

interface StoredParentSession {
  token: string;
  expiresAt: string;
}

function readParentSession(): StoredParentSession | null {
  try {
    const raw = localStorage.getItem(PARENT_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredParentSession;
    if (!parsed?.token || !parsed.expiresAt || new Date(parsed.expiresAt).getTime() <= Date.now()) {
      localStorage.removeItem(PARENT_SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

class CbeApiService {
  /** Forgets the parent PIN session token (call on logout). */
  public clearParentSession(): void {
    try {
      localStorage.removeItem(PARENT_SESSION_KEY);
    } catch (_) {}
  }

  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    let authHeader: Record<string, string> = {};
    const isAdminOrJobEndpoint = endpoint.startsWith('/api/admin') || endpoint.startsWith('/api/jobs');
    const parentSession = !isAdminOrJobEndpoint ? readParentSession() : null;
    if (parentSession) {
      authHeader = { Authorization: `Bearer ${parentSession.token}` };
    } else if (isSupabaseConfigured()) {
      try {
        const session = await getSession();
        if (session?.access_token) {
          authHeader = { Authorization: `Bearer ${session.access_token}` };
        }
      } catch (_) {}
    }
    if (isAdminOrJobEndpoint && DEMO_MODE_ENABLED && !authHeader.Authorization) {
      authHeader['x-user-id'] = 'user-admin-cbe';
    }

    const res = await fetch(endpoint, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
        ...options?.headers
      }
    });

    if (!res.ok) {
      let errorMsg = `HTTP Error ${res.status}`;
      try {
        const body = await res.json();
        if (body.error) errorMsg = body.error;
      } catch (_) {}
      throw new Error(errorMsg);
    }

    return res.json() as Promise<T>;
  }

  // --- Auth & Session ---
  public async getMe(): Promise<AuthMeResponse> {
    try {
      return await this.request<AuthMeResponse>('/api/auth/me');
    } catch {
      return { user: fallbackUser, studentProfile: fallbackStudent };
    }
  }

  public async switchRole(role: UserRole): Promise<{ success: boolean; user: User }> {
    try {
      return await this.request('/api/auth/switch-role', {
        method: 'POST',
        body: JSON.stringify({ role })
      });
    } catch {
      const u = { ...fallbackUser, role };
      return { success: true, user: u };
    }
  }

  public async login(email: string): Promise<{ success: boolean; user: User }> {
    try {
      return await this.request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
    } catch {
      return { success: true, user: fallbackUser };
    }
  }

  public async register(payload: {
    name: string;
    email: string;
    role?: UserRole;
    gradeId?: string;
    county?: string;
    schoolName?: string;
    avatar?: string;
    consentAgreedAt?: string;
    consentVersion?: string;
    parentPhone?: string;
    parentPin?: string;
  }, options: { strict?: boolean } = {}): Promise<{ success: boolean; user: User }> {
    try {
      return await this.request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    } catch (err) {
      // Strict callers (e.g. onboarding save) must see failures instead of a fake local user
      if (options.strict) throw err;
      return {
        success: true,
        user: {
          id: `usr-${Date.now()}`,
          name: payload.name,
          email: payload.email,
          role: payload.role || 'STUDENT',
          avatar: payload.avatar || 'cheetah',
          createdAt: new Date().toISOString(),
          consentAgreedAt: payload.consentAgreedAt,
          consentVersion: payload.consentVersion
        }
      };
    }
  }

  /** Parent recovery login with phone + 4-digit PIN. Throws on wrong PIN, lockout (423) or network failure. */
  public async parentLogin(parentPhone: string, parentPin: string): Promise<{
    success: boolean;
    user: User;
    studentProfile?: StudentProfile;
    token: string;
    expiresAt: string;
  }> {
    // Drop any previous session so a failed attempt cannot leave an old token attached to this request.
    this.clearParentSession();
    const res = await this.request<{
      success: boolean;
      user: User;
      studentProfile?: StudentProfile;
      token: string;
      expiresAt: string;
    }>('/api/auth/parent-login', {
      method: 'POST',
      body: JSON.stringify({ parentPhone, parentPin })
    });
    if (res.token && res.expiresAt) {
      try {
        localStorage.setItem(PARENT_SESSION_KEY, JSON.stringify({ token: res.token, expiresAt: res.expiresAt }));
      } catch (_) {}
    }
    return res;
  }

  // --- Curriculum ---
  public async getGrades(): Promise<{ grades: Grade[] }> {
    try {
      return await this.request('/api/curriculum/grades');
    } catch {
      return { grades: fallbackGrades };
    }
  }

  public async getLearningAreas(gradeId?: string): Promise<{ learningAreas: LearningArea[] }> {
    try {
      const query = gradeId ? `?gradeId=${encodeURIComponent(gradeId)}` : '';
      return await this.request(`/api/curriculum/learning-areas${query}`);
    } catch {
      const targetGrade = gradeId || 'grade-4';
      const subjects = getCurriculumSubjects(targetGrade);
      if (subjects.length > 0) {
        const mapped: LearningArea[] = subjects.map(s => ({
          id: s.id,
          gradeId: s.gradeId,
          name: s.title.en,
          swahiliName: s.title.sw,
          icon: s.icon,
          color: s.color,
          description: s.description.en,
          strandsCount: s.strands.length
        }));
        return { learningAreas: mapped };
      }
      return { learningAreas: fallbackLearningAreas };
    }
  }

  public async getStrands(learningAreaId?: string): Promise<{ strands: Strand[] }> {
    try {
      const query = learningAreaId ? `?learningAreaId=${encodeURIComponent(learningAreaId)}` : '';
      return await this.request(`/api/curriculum/strands${query}`);
    } catch {
      if (learningAreaId) {
        const curStrands = getCurriculumStrands(learningAreaId);
        if (curStrands.length > 0) {
          return {
            strands: curStrands.map(st => ({
              id: st.id,
              learningAreaId: st.subjectId,
              code: st.code,
              title: st.title.en,
              swahiliTitle: st.title.sw,
              description: st.description.en,
              icon: st.icon
            }))
          };
        }
      }
      return { strands: fallbackStrands };
    }
  }

  public async getSubStrands(strandId?: string): Promise<{ subStrands: SubStrand[] }> {
    try {
      const query = strandId ? `?strandId=${encodeURIComponent(strandId)}` : '';
      return await this.request(`/api/curriculum/sub-strands${query}`);
    } catch {
      if (strandId) {
        const curSubStrands = getCurriculumSubStrands(strandId);
        if (curSubStrands.length > 0) {
          return {
            subStrands: curSubStrands.map(ss => ({
              id: ss.id,
              strandId: ss.strandId,
              learningAreaId: strandId,
              title: ss.title.en,
              description: ss.description.en,
              cbeCompetency: ss.cbeCompetencies.join(', '),
              estimatedMinutes: ss.estimatedMinutes
            }))
          };
        }
      }
      return { subStrands: fallbackSubStrands };
    }
  }

  public async getLessons(subStrandId?: string): Promise<{ lessons: Lesson[] }> {
    try {
      const query = subStrandId ? `?subStrandId=${encodeURIComponent(subStrandId)}` : '';
      return await this.request(`/api/curriculum/lessons${query}`);
    } catch {
      return { lessons: fallbackLessons };
    }
  }

  public async getLesson(lessonId: string): Promise<{ lesson: Lesson }> {
    try {
      return await this.request(`/api/curriculum/lesson/${encodeURIComponent(lessonId)}`);
    } catch {
      const l = fallbackLessons.find(x => x.id === lessonId) || fallbackLessons[0];
      return { lesson: l };
    }
  }

  // --- Game & Missions ---
  public async getWorlds(): Promise<{ worlds: GameWorld[] }> {
    try {
      return await this.request('/api/game/worlds');
    } catch {
      return { worlds: fallbackWorlds };
    }
  }

  public async getMissions(worldId?: string): Promise<{ missions: Mission[] }> {
    try {
      const query = worldId ? `?worldId=${encodeURIComponent(worldId)}` : '';
      return await this.request(`/api/game/missions${query}`);
    } catch {
      const filtered = worldId ? fallbackMissions.filter(m => m.worldId === worldId) : fallbackMissions;
      return { missions: filtered };
    }
  }

  public async getMissionDetails(missionId: string): Promise<MissionDetailsResponse> {
    try {
      return await this.request(`/api/game/mission/${encodeURIComponent(missionId)}`);
    } catch {
      const curQuest = getCurriculumQuest(missionId);
      if (curQuest) {
        const mission: Mission = {
          id: curQuest.id,
          worldId: 'world-math-kingdom',
          subStrandId: curQuest.subStrandId,
          lessonId: `lesson-${curQuest.id}`,
          order: curQuest.order,
          title: curQuest.title.en,
          swahiliTitle: curQuest.title.sw,
          storyContext: curQuest.storyContext.en,
          characterName: curQuest.characterName,
          characterAvatar: curQuest.characterAvatar,
          difficulty: curQuest.difficulty === 1 ? 'BEGINNER' : curQuest.difficulty === 2 ? 'EASY' : 'MEDIUM',
          xpReward: curQuest.xpReward,
          coinReward: curQuest.coinReward,
          questionIds: curQuest.questions.map(q => q.id),
          badgeUnlockId: curQuest.badgeUnlockId,
          isBossChallenge: curQuest.isBossChallenge
        };

        const lesson: Lesson = {
          id: `lesson-${curQuest.id}`,
          subStrandId: curQuest.subStrandId,
          title: curQuest.title.en,
          conceptIntro: curQuest.storyContext.en,
          kenyanContextNote: curQuest.questions[0]?.kenyanCulturalContext || 'Authentic Kenyan CBC Inquiry',
          keyVocabulary: [
            { term: 'Competency', meaning: curQuest.cbeCompetencies[0] || 'Problem Solving', swahiliTerm: 'Uwezo' }
          ],
          didYouKnowKenyanFact: curQuest.questions[0]?.kenyanCulturalContext || 'Kenyan CBC develops values and practical inquiry.',
          activitiesCount: curQuest.questions.length,
          teachCards: curQuest.teachCards
        };

        const questions: Question[] = curQuest.questions.map(q => ({
          id: q.id,
          subStrandId: q.subStrandId,
          type: q.type as any,
          prompt: q.prompt.en,
          swahiliPrompt: q.prompt.sw,
          storyScenario: q.storyScenario?.en,
          swahiliStoryScenario: q.storyScenario?.sw,
          difficulty: q.difficulty === 1 ? 'BEGINNER' : q.difficulty === 2 ? 'EASY' : 'MEDIUM',
          options: q.options?.map(opt => ({
            id: opt.id,
            text: typeof opt.text === 'string' ? opt.text : opt.text.en,
            explanation: typeof opt.explanation === 'string' ? opt.explanation : opt.explanation?.en
          })),
          correctOptionId: q.correctOptionId,
          correctBoolean: q.correctBoolean,
          matchingPairs: q.matchingPairs?.map(mp => ({
            leftId: mp.leftId,
            leftText: typeof mp.leftText === 'string' ? mp.leftText : mp.leftText.en,
            rightId: mp.rightId,
            rightText: typeof mp.rightText === 'string' ? mp.rightText : mp.rightText.en
          })),
          correctOrderIds: q.correctOrderIds,
          fillBlankAnswers: q.fillBlankAnswers,
          blankTemplate: q.blankTemplate?.en,
          numericAnswer: q.numericAnswer,
          imageLabelData: q.imageLabelData ? {
            imageUrl: q.imageLabelData.imageUrl,
            hotspots: q.imageLabelData.hotspots.map(h => ({
              id: h.id,
              label: typeof h.label === 'string' ? h.label : h.label.en,
              swahiliLabel: typeof h.label === 'string' ? h.label : h.label.sw,
              xPercent: h.xPercent,
              yPercent: h.yPercent
            }))
          } : undefined,
          audioSpeechPrompt: q.audioSpeechPrompt,
          readingPassage: q.readingPassage?.en,
          swahiliReadingPassage: q.readingPassage?.sw,
          wordBuilderTokens: q.wordBuilderTokens,
          explanation: q.explanation.en,
          swahiliExplanation: q.explanation.sw,
          socraticHint: q.socraticHint.en,
          swahiliSocraticHint: q.socraticHint.sw,
          kenyanCulturalContext: q.kenyanCulturalContext,
          sourceType: q.sourceStatus === 'OFFICIAL_KICD' ? 'CURRICULUM_ALIGNED' : 'AI_PRACTICE',
          contentStatus: 'PUBLISHED'
        }));

        return { mission, lesson, questions };
      }

      const mission = fallbackMissions.find(m => m.id === missionId) || fallbackMissions[0];
      const lesson = fallbackLessons.find(l => l.id === mission.lessonId) || fallbackLessons[0];
      const questions = fallbackQuestions.filter(q => mission.questionIds.includes(q.id));
      return {
        mission,
        lesson,
        questions: questions.length > 0 ? questions : fallbackQuestions
      };
    }
  }

  public async submitSession(payload: {
    studentId: string;
    missionId: string;
    answers: {
      questionId: string;
      selectedAnswer: any;
      timeSpentSeconds: number;
      usedHint: boolean;
    }[];
  }): Promise<{
    success: boolean;
    result: LearningSessionResult;
    student: StudentProfile;
    questionReviews: {
      questionId: string;
      isCorrect: boolean;
      userAnswer: any;
      explanation: string;
      socraticHint: string;
    }[];
  }> {
    try {
      return await this.request('/api/game/submit-session', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    } catch {
      const updatedStudent: StudentProfile = {
        ...fallbackStudent,
        xp: fallbackStudent.xp + 45,
        coins: fallbackStudent.coins + 20,
        completedMissionIds: Array.from(new Set([...fallbackStudent.completedMissionIds, payload.missionId]))
      };
      return {
        success: true,
        result: {
          sessionId: `sess-${Date.now()}`,
          studentId: payload.studentId,
          missionId: payload.missionId,
          scorePercentage: 100,
          totalQuestions: payload.answers.length,
          correctAnswersCount: payload.answers.length,
          xpEarned: 45,
          coinsEarned: 20,
          heartsRemaining: 5,
          streakMaintained: true,
          unlockedAchievements: [],
          leveledUp: false,
          completedAt: new Date().toISOString()
        },
        student: updatedStudent,
        questionReviews: payload.answers.map(a => ({
          questionId: a.questionId,
          isCorrect: true,
          userAnswer: a.selectedAnswer,
          explanation: 'Hongera! You solved this question correctly with great reasoning.',
          socraticHint: 'Keep up the good work!'
        }))
      };
    }
  }

  public async getStudentStats(studentId: string): Promise<StudentStatsResponse> {
    try {
      return await this.request(`/api/game/student/${encodeURIComponent(studentId)}/stats`);
    } catch {
      return {
        student: fallbackStudent,
        masteries: fallbackMasteries,
        achievements: fallbackAchievements.map(a => ({ ...a, isUnlocked: a.id === 'badge-seedling-starter' })),
        recentSessions: []
      };
    }
  }

  public async buyShopItem(studentId: string, item: string): Promise<{ success: boolean; message: string; student: StudentProfile }> {
    try {
      return await this.request('/api/game/shop/buy', {
        method: 'POST',
        body: JSON.stringify({ studentId, item })
      });
    } catch {
      return {
        success: true,
        message: 'Item purchased successfully!',
        student: { ...fallbackStudent, coins: Math.max(0, fallbackStudent.coins - 50) }
      };
    }
  }

  // --- AI Tutor ---
  public async askTutor(payload: {
    message: string;
    studentName?: string;
    gradeName?: string;
    topic?: string;
    questionId?: string;
  }): Promise<{
    success: boolean;
    tutorResponse: string;
    source: string;
  }> {
    try {
      return await this.request('/api/tutor/chat', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    } catch {
      const msg = payload.message.toLowerCase();
      let tutorResponse = `Habari ${payload.studentName || 'Learner'}! I am Rafiki, your CBE companion. Let's look closely at the question together: what clues do you see?`;
      if (msg.includes('seed') || msg.includes('plant') || msg.includes('maize')) {
        tutorResponse = `Habari ${payload.studentName || 'Learner'}! Think about what a maize seed in Nakuru needs to sprout: clean water, good soil, and warm sunlight. How do these help the seedling grow?`;
      } else if (msg.includes('multiply') || msg.includes('shilling') || msg.includes('change')) {
        tutorResponse = `Great curiosity! When calculating change or seedling rows, try grouping the numbers first. What is the total before you subtract?`;
      }
      return {
        success: true,
        tutorResponse,
        source: 'Jifuno AI Pedagogical Engine'
      };
    }
  }

  // --- Parent ---
  public async getParentChildren(): Promise<{
    parent: ParentProfile;
    children: {
      student: StudentProfile;
      masteries: StrandMastery[];
      recentSessions: LearningSessionResult[];
      totalStudyMinutes: number;
    }[];
  }> {
    return this.request('/api/parent/children');
  }

  public async getChildSkillProximity(studentId: string): Promise<{ proximity: ChildSkillProximity[] }> {
    return this.request(`/api/parent/child/${encodeURIComponent(studentId)}/skill-proximity`);
  }

  public async updateChildGrade(
    studentId: string,
    gradeId: string
  ): Promise<{ success: boolean; student: StudentProfile; message: string }> {
    return this.request(`/api/parent/child/${encodeURIComponent(studentId)}/grade`, {
      method: 'PUT',
      body: JSON.stringify({ gradeId })
    });
  }

  public async addChildLearner(payload: {
    fullName: string;
    gradeId: string;
    county?: string;
    avatar?: string;
  }): Promise<{ success: boolean; student: StudentProfile; childrenStudentIds: string[] }> {
    return this.request('/api/parent/children', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  // --- Teacher ---
  public async getTeacherClasses(): Promise<{
    classes: (SchoolClass & {
      students: StudentProfile[];
      assignedMissions: Mission[];
    })[];
  }> {
    return this.request('/api/teacher/classes');
  }

  public async createClass(name: string, gradeId: string): Promise<{ success: boolean; class: SchoolClass }> {
    return this.request('/api/teacher/classes', {
      method: 'POST',
      body: JSON.stringify({ name, gradeId })
    });
  }

  public async assignMission(classId: string, missionId: string): Promise<{ success: boolean }> {
    return this.request('/api/teacher/assign', {
      method: 'POST',
      body: JSON.stringify({ classId, missionId })
    });
  }

  // --- Admin ---
  public async getAdminQuestions(): Promise<{ questions: Question[] }> {
    return this.request('/api/admin/questions');
  }

  public async createAdminQuestion(q: Partial<Question>): Promise<{ success: boolean; question: Question }> {
    return this.request('/api/admin/questions', {
      method: 'POST',
      body: JSON.stringify(q)
    });
  }

  public async updateAdminQuestion(id: string, q: Partial<Question>): Promise<{ success: boolean; question: Question }> {
    return this.request(`/api/admin/questions/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(q)
    });
  }

  public async updateQuestionStatus(id: string, status: ContentStatus): Promise<{ success: boolean; question: Question }> {
    return this.request(`/api/admin/questions/${encodeURIComponent(id)}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
  }

  // --- Step 5: Admin Analytics & QA Views ---

  public async getAdminReports(): Promise<{ reports: any[] }> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('get_admin_open_reports');
        if (!error && Array.isArray(data)) {
          return { reports: data };
        }
      } catch (err) {
        console.warn('[Admin Reports RPC Warning]:', err);
      }
    }
    return this.request('/api/admin/reports');
  }

  public async resolveAdminReport(id: string, status = 'RESOLVED'): Promise<{ success: boolean }> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('resolve_problem_report', {
          p_report_id: id,
          p_status: status
        });
        if (!error && data) {
          return { success: true };
        }
      } catch (err) {
        console.warn('[Admin Resolve Report RPC Warning]:', err);
      }
    }
    return this.request(`/api/admin/reports/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
  }

  public async getAdminFailureRates(limit = 50): Promise<{ failureRates: any[] }> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('get_admin_question_failure_rates', { p_limit: limit });
        if (!error && Array.isArray(data)) {
          return { failureRates: data };
        }
      } catch (err) {
        console.warn('[Admin Failure Rates RPC Warning]:', err);
      }
    }
    return this.request('/api/admin/failure-rates');
  }

  public async getAdminLessonCompletionRates(): Promise<{ completionRates: any[] }> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('get_admin_lesson_completion_rates');
        if (!error && Array.isArray(data)) {
          return { completionRates: data };
        }
      } catch (err) {
        console.warn('[Admin Completion Rates RPC Warning]:', err);
      }
    }
    return this.request('/api/admin/lesson-completion-rates');
  }

  public async getAdminDailyActiveLearners(days = 14): Promise<{ dailyActiveLearners: any[] }> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('get_admin_daily_active_learners', { p_days: days });
        if (!error && Array.isArray(data)) {
          return { dailyActiveLearners: data };
        }
      } catch (err) {
        console.warn('[Admin Daily Active Learners RPC Warning]:', err);
      }
    }
    return this.request('/api/admin/daily-active-learners');
  }

  public async getAdminAnalyticsSummary(): Promise<any> {
    return this.request('/api/admin/analytics-summary');
  }

  /**
   * Secure learner question delivery (Phase 15).
   * Calls `public.learner_get_published_questions` which returns ONLY PUBLISHED
   * questions with ZERO answer keys, ZERO pre-submission explanations, and ZERO
   * internal review/QA metadata.
   */
  public async getPublishedQuestions(params: {
    subStrandId?: string;
    gradeId?: string;
    questionIds?: string[];
    limit?: number;
  } = {}): Promise<{ items: Question[]; count: number }> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('learner_get_published_questions', {
          p_sub_strand_id: params.subStrandId || null,
          p_grade_id: params.gradeId || null,
          p_question_ids: params.questionIds && params.questionIds.length > 0 ? params.questionIds : null,
          p_limit: params.limit ?? 20
        });
        if (!error && data && Array.isArray((data as any).items)) {
          return {
            items: (data as any).items as Question[],
            count: Number((data as any).count ?? (data as any).items.length)
          };
        }
      } catch (err) {
        console.warn('[Learner Published Questions RPC Notice]:', err);
      }
    }
    return { items: [], count: 0 };
  }

  // --- Answer Logging & Problem Reporting (Server-Authoritative, Fail-Closed — Phase 17) ---
  public async checkAnswer(payload: {
    questionId: string;
    selectedAnswer: any;
    learnerId?: string;
    sessionId?: string;
    attemptNonce?: string;
    timeMs?: number;
    questionData?: Question;
  }): Promise<{
    isCorrect: boolean;
    authoritative: boolean;
    offlineQueued?: boolean;
    pointsAwarded?: number;
    isReplay?: boolean;
    explanation?: string;
    socraticHint?: string;
    error?: string;
  }> {
    const cleanSessionId =
      payload.sessionId && payload.sessionId.trim().length >= 8
        ? payload.sessionId.trim()
        : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const cleanNonce =
      payload.attemptNonce && payload.attemptNonce.trim().length >= 8
        ? payload.attemptNonce.trim()
        : `att_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

    const safePayload = {
      questionId: payload.questionId,
      selectedAnswer: payload.selectedAnswer,
      sessionId: cleanSessionId,
      attemptNonce: cleanNonce,
      timeMs: payload.timeMs || 0
    };

    // Offline path: queue raw learner response (never client-graded isCorrect) for deferred server grading
    if (!offlineSyncService.isOnline()) {
      offlineSyncService.queueAttempt({
        questionId: safePayload.questionId,
        selectedAnswer: safePayload.selectedAnswer,
        sessionId: safePayload.sessionId,
        attemptNonce: safePayload.attemptNonce,
        timeMs: safePayload.timeMs,
        syncStatus: 'pending'
      });
      return {
        isCorrect: false,
        authoritative: false,
        offlineQueued: true,
        pointsAwarded: 0
      };
    }

    // 1. Primary: trusted server-side grading RPC (verifies auth.uid(), PUBLISHED only, replay guard)
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('learner_submit_answer', {
          p_question_id: safePayload.questionId,
          p_response: safePayload.selectedAnswer,
          p_session_id: safePayload.sessionId,
          p_attempt_nonce: safePayload.attemptNonce,
          p_time_ms: safePayload.timeMs
        });
        if (!error && data && typeof (data as any).is_correct === 'boolean') {
          return {
            isCorrect: Boolean((data as any).is_correct),
            authoritative: true,
            pointsAwarded: Number((data as any).points_awarded ?? 0),
            isReplay: Boolean((data as any).is_replay),
            explanation: (data as any).explanation ?? undefined,
            socraticHint: (data as any).hint ?? undefined
          };
        }
        if (error?.code === '42501') {
          return {
            isCorrect: false,
            authoritative: false,
            pointsAwarded: 0,
            error: 'Sign in required for server-verified grading.'
          };
        }
      } catch (err) {
        console.warn('[Learner Submit Answer RPC Notice]:', err);
      }

      // 2. Secondary: hardened Edge Function 'check-answer' (never sends questionData or learnerId)
      try {
        const { data, error } = await supabase.functions.invoke('check-answer', {
          body: safePayload
        });
        if (!error && data && typeof data.isCorrect === 'boolean') {
          return {
            ...data,
            authoritative: true
          };
        }
      } catch (err) {
        console.warn('[Check Answer Edge Function Notice]:', err);
      }
    }

    // 3. Fallback to hardened /api/check-answer endpoint (fail-closed; never sends answer keys)
    try {
      const apiRes = await this.request<{
        isCorrect: boolean;
        pointsAwarded?: number;
        isReplay?: boolean;
        explanation?: string;
        socraticHint?: string;
      }>('/api/check-answer', {
        method: 'POST',
        body: JSON.stringify(safePayload)
      });
      if (apiRes && typeof apiRes.isCorrect === 'boolean') {
        return { ...apiRes, authoritative: true };
      }
    } catch (err: any) {
      return {
        isCorrect: false,
        authoritative: false,
        pointsAwarded: 0,
        error: err?.message || 'Unable to verify answer with server. Please retry.'
      };
    }

    return {
      isCorrect: false,
      authoritative: false,
      pointsAwarded: 0,
      error: 'Unable to verify answer with server. Please retry.'
    };
  }

  /**
   * Deprecated in Phase 17: Direct client-graded attempt logging is prohibited.
   * Attempts are recorded exclusively by server-authoritative `learner_submit_answer`.
   */
  public async logAttempt(_payload: {
    learnerId: string;
    questionId: string;
    isCorrect: boolean;
    timeMs?: number;
  }): Promise<void> {
    console.warn('[Attempts Logging] Direct client attempt logging is disabled; use cbeApi.checkAnswer().');
  }

  public async reportProblem(payload: {
    questionId: string;
    learnerId: string;
    note: string;
  }): Promise<{ success: boolean; id?: string }> {
    const record = {
      question_id: payload.questionId,
      learner_id: payload.learnerId || 'anonymous-learner',
      note: payload.note,
      status: 'OPEN'
    };

    // 1. Direct Supabase insert
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.from('reports').insert(record).select().maybeSingle();
        if (!error && data?.id) {
          return { success: true, id: data.id };
        }
      } catch (err) {
        console.warn('[Report Problem]: Direct Supabase insert exception:', err);
      }
    }

    // 2. Fallback to API endpoint
    try {
      return await this.request('/api/reports', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    } catch (_) {
      // Offline fallback: queue for sync upon reconnection
      offlineSyncService.queueReport({
        questionId: payload.questionId,
        learnerId: payload.learnerId,
        note: payload.note
      });
      return { success: true, id: `offline-${Date.now()}` };
    }
  }

  // --- Learning Engine (Review Queue, Mastery, Recommendation) ---
  public async getReviewQueue(learnerId: string): Promise<any[]> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('review_queue')
          .select('*, questions(*)')
          .eq('learner_id', learnerId)
          .eq('status', 'PENDING')
          .lte('next_review_at', new Date().toISOString());
        if (!error && Array.isArray(data)) {
          return data;
        }
      } catch (err) {
        console.warn('[Review Queue]: Direct Supabase query exception:', err);
      }
    }

    try {
      const res = await this.request<{ items: any[] }>(`/api/learning/review-queue?learnerId=${encodeURIComponent(learnerId)}`);
      return res.items || [];
    } catch (_) {
      return [];
    }
  }

  public async processReviewItem(learnerId: string, questionId: string, isCorrect: boolean): Promise<any> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('process_review_result', {
          p_learner_id: learnerId,
          p_question_id: questionId,
          p_is_correct: isCorrect
        });
        if (!error && data) {
          return data;
        }
      } catch (err) {
        console.warn('[Review Queue]: RPC exception:', err);
      }
    }

    try {
      return await this.request('/api/learning/process-review', {
        method: 'POST',
        body: JSON.stringify({ learnerId, questionId, isCorrect })
      });
    } catch (_) {
      return { success: true };
    }
  }

  public async getRecommendedLesson(learnerId: string, gradeId = 'grade-4'): Promise<any> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('recommend_next_lesson', {
          p_learner_id: learnerId,
          p_grade_id: gradeId
        });
        if (!error && data && data.length > 0) {
          return data[0];
        }
      } catch (err) {
        console.warn('[Recommend Lesson]: RPC exception:', err);
      }
    }

    try {
      return await this.request(`/api/learning/recommended-lesson?learnerId=${encodeURIComponent(learnerId)}&gradeId=${encodeURIComponent(gradeId)}`);
    } catch (_) {
      return { recommended_lesson_id: 'quest-g4-math-place-value', grade_id: gradeId };
    }
  }

  // --- Step 4: Privacy & Data Protection Paths ---

  public async deleteLearnerData(learnerId?: string): Promise<{ success: boolean; message: string }> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('delete_learner_data', {
          p_learner_id: learnerId || null
        });
        if (!error && data) {
          return data;
        }
      } catch (err) {
        console.warn('[Delete Learner Data]: Supabase RPC exception:', err);
      }
    }

    try {
      return await this.request('/api/privacy/delete-data', {
        method: 'POST',
        body: JSON.stringify({ learnerId })
      });
    } catch (_) {
      return { success: true, message: 'Learner data removed.' };
    }
  }

  public async mergeAnonymousProgress(anonLearnerId: string, targetLearnerId: string): Promise<any> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('merge_anonymous_progress', {
          p_anon_learner_id: anonLearnerId,
          p_target_learner_id: targetLearnerId
        });
        if (!error && data) {
          return data;
        }
      } catch (err) {
        console.warn('[Merge Anonymous Progress]: Supabase RPC exception:', err);
      }
    }

    try {
      return await this.request('/api/auth/merge-anonymous', {
        method: 'POST',
        body: JSON.stringify({ anonLearnerId, targetLearnerId })
      });
    } catch (_) {
      return { success: true };
    }
  }

  // --- Step 6: Scheduled Jobs & Summaries ---

  public async triggerNightlyMaintenance(): Promise<any> {
    if (isSupabaseConfigured()) {
      try {
        const { data: edgeData, error: edgeErr } = await supabase.functions.invoke('nightly-maintenance');
        if (!edgeErr && edgeData && edgeData.success) return { success: true, source: 'edge-function', result: edgeData };
      } catch (edgeErr) {
        console.warn('[Nightly Maintenance Edge Function Notice]:', edgeErr);
      }
      try {
        const { data, error } = await supabase.rpc('run_nightly_maintenance');
        if (!error && data) return { success: true, source: 'rpc', result: data };
      } catch (err) {
        console.warn('[Nightly Maintenance RPC Warning]:', err);
      }
    }
    return this.request('/api/jobs/nightly-maintenance', { method: 'POST' });
  }

  public async triggerWeeklySummary(): Promise<any> {
    if (isSupabaseConfigured()) {
      try {
        const { data: edgeData, error: edgeErr } = await supabase.functions.invoke('weekly-summary');
        if (!edgeErr && edgeData && edgeData.success) return { success: true, source: 'edge-function', ...edgeData };
      } catch (edgeErr) {
        console.warn('[Weekly Summary Edge Function Notice]:', edgeErr);
      }
      try {
        const { data, error } = await supabase.rpc('run_weekly_summaries');
        if (!error && data) return { success: true, source: 'rpc', result: data };
      } catch (err) {
        console.warn('[Weekly Summary RPC Warning]:', err);
      }
    }
    return this.request('/api/jobs/weekly-summary', { method: 'POST' });
  }

  public async getAdminSystemHealth(): Promise<any> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('generate_weekly_system_health_report');
        if (!error && data) return { success: true, healthReport: data };
      } catch (err) {
        console.warn('[System Health RPC Warning]:', err);
      }
    }
    return this.request('/api/admin/system-health');
  }

  public async getParentWeeklySummary(learnerId: string): Promise<any> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('weekly_learner_summaries')
          .select('*')
          .eq('learner_id', learnerId)
          .order('week_start_date', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (!error && data) return { summary: data };
      } catch (err) {
        console.warn('[Parent Weekly Summary Supabase Warning]:', err);
      }
    }
    return this.request(`/api/parent/weekly-summary/${encodeURIComponent(learnerId)}`);
  }

  public async checkHealth(): Promise<any> {
    return this.request('/api/health');
  }

  public async updateStudentHearts(studentId: string, hearts: number): Promise<{ success: boolean; hearts?: number }> {
    const safeHearts = Math.min(5, Math.max(0, hearts));
    if (isSupabaseConfigured() && supabase) {
      try {
        await supabase
          .from('profiles')
          .update({ hearts: safeHearts })
          .eq('id', studentId);
      } catch (err) {
        console.warn('[Supabase Hearts Update Warning]:', err);
      }
    }
    try {
      return await this.request('/api/game/student/hearts', {
        method: 'POST',
        body: JSON.stringify({ studentId, hearts: safeHearts })
      });
    } catch {
      return { success: true, hearts: safeHearts };
    }
  }

  // --- Phase 3: Content Engine Bulk Import & Curation ---
  public async getContentSchema(): Promise<any> {
    return this.request('/api/admin/content/schema');
  }

  public async validateContentImport(format: 'json' | 'csv', content: string): Promise<any> {
    return this.request('/api/admin/content/import-validate', {
      method: 'POST',
      body: JSON.stringify({ format, content })
    });
  }

  public async publishContentBatch(format: 'json' | 'csv', content: string, status?: ContentStatus): Promise<any> {
    return this.request('/api/admin/content/import-publish', {
      method: 'POST',
      body: JSON.stringify({ format, content, status })
    });
  }

  // --- Phase 4: Monetization, M-Pesa STK Push, Subscriptions & Referrals ---
  public async getSubscriptionPlans(): Promise<{ plans: any[]; currency: string; dailyFreeLessonLimit: number }> {
    return this.request('/api/subscriptions/plans');
  }

  public async getCurrentSubscription(targetId?: string): Promise<{
    subscription: any;
    isPremium: boolean;
    status: string;
    freemiumAccess: any;
  }> {
    const query = targetId ? `?userId=${encodeURIComponent(targetId)}` : '';
    return this.request(`/api/subscriptions/current${query}`);
  }

  public async checkFreemiumStatus(studentId: string, subjectId?: string): Promise<any> {
    const query = subjectId ? `?subjectId=${encodeURIComponent(subjectId)}` : '';
    return this.request(`/api/subscriptions/freemium-status/${encodeURIComponent(studentId)}${query}`);
  }

  public async initiateMpesaStkPush(phoneNumber: string, planId: string, studentId?: string): Promise<{
    success: boolean;
    checkoutRequestId: string;
    customerMessage: string;
    amountKes: number;
    planName: { en: string; sw: string };
  }> {
    return this.request('/api/payments/mpesa/stkpush', {
      method: 'POST',
      body: JSON.stringify({ phoneNumber, planId, studentId })
    });
  }

  public async checkPaymentStatus(checkoutRequestId: string): Promise<{
    status: 'PENDING' | 'SUCCESS' | 'FAILED';
    checkoutRequestId: string;
    amountKes: number;
    mpesaReceiptNumber?: string;
    failureReason?: string;
    subscription?: any;
  }> {
    return this.request(`/api/payments/status/${encodeURIComponent(checkoutRequestId)}`);
  }

  public async getPaymentHistory(): Promise<{ transactions: any[] }> {
    return this.request('/api/payments/history');
  }

  public async getMyReferralCode(): Promise<{
    code: string;
    totalReferrals: number;
    bonusDaysEarned: number;
    shareUrl: string;
  }> {
    return this.request('/api/referrals/my-code');
  }

  public async applyReferralCode(referralCode: string): Promise<{
    success: boolean;
    message: string;
    bonusDays: number;
  }> {
    return this.request('/api/referrals/apply', {
      method: 'POST',
      body: JSON.stringify({ referralCode })
    });
  }
}

export const cbeApi = new CbeApiService();
