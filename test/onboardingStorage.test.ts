/**
 * Onboarding Storage & 9-Step Persistence Test Suite
 * Verifies:
 * - Fresh state defaults & 9-step progression (WELCOME -> GRADE -> NAME -> INTERESTS -> LEVEL_CHECK -> FIRST_LESSON -> DAILY_GOAL -> SAVE_PROGRESS -> PARENT_STEP -> HOME)
 * - Legacy step normalization (GOAL -> DAILY_GOAL, PLACEMENT -> LEVEL_CHECK, SIGNUP -> SAVE_PROGRESS)
 * - Child nickname validation & invalid input rejection
 * - Placement scoring, first-lesson progress, interrupted onboarding refresh/resume
 * - Guest-to-profile merge, persisted user profile, and multiple learner profiles
 */

import {
  getOnboardingState,
  setOnboardingStep,
  setOnboardingGrade,
  setOnboardingLearnerName,
  setOnboardingInterests,
  setOnboardingGoal,
  setParentContactInfo,
  recordPlacementResult,
  recordFirstLessonCompletion,
  markOnboardingCompleted,
  isReturningUser,
  resetOnboarding,
  mergeGuestProgressIntoProfile,
  getPersistedUserProfile,
  savePersistedUserProfile,
  clearPersistedUserProfile
} from '../src/services/onboardingStorage.js';
import { validateChildNickname } from '../src/utils/nicknameFilter.js';
import {
  addChildProfile,
  getManagedChildProfiles,
  getActiveChildProfile,
  switchActiveChildProfile,
  removeChildProfile
} from '../src/services/parentAccountsService.js';
import { User, StudentProfile } from '../src/types/cbe.js';

// Mock localStorage in Node environment if not present
if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map<string, string>();
  globalThis.localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, String(value)),
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    }
  } as any;
}

function runTests() {
  console.log('===========================================================');
  console.log('🧪 RUNNING 9-STEP ONBOARDING STORAGE TEST SUITE');
  console.log('===========================================================');

  let passed = 0;
  let total = 0;

  function assert(condition: boolean, message: string) {
    total++;
    if (!condition) {
      console.error(`  ❌ [FAIL] ${message}`);
      throw new Error(`Assertion failed: ${message}`);
    }
    passed++;
    console.log(`  ✓ ${message}`);
  }

  localStorage.clear();
  resetOnboarding();
  clearPersistedUserProfile();

  // 1. Fresh state
  const fresh = getOnboardingState();
  assert(fresh.step === 'WELCOME', 'Fresh state starts at WELCOME step');
  assert(fresh.hasCompletedOnboarding === false, 'Fresh state hasCompletedOnboarding is false');
  assert(!isReturningUser(), 'Fresh visitor is not flagged as returning user');

  // 2. Grade selection across Grades 1-9
  setOnboardingStep('GRADE');
  setOnboardingGrade('grade-7');
  const afterGrade = getOnboardingState();
  assert(afterGrade.step === 'GRADE', 'Step persisted as GRADE');
  assert(afterGrade.gradeId === 'grade-7', 'Grade updated to grade-7');
  assert(afterGrade.guestProgress.gradeId === 'grade-7', 'Guest progress gradeId updated to grade-7');

  // 3. Child profile name & invalid input validation
  const badNickname = validateChildNickname('0712345678');
  assert(badNickname.valid === false, 'Phone number rejected as child nickname (privacy guard)');
  const goodNickname = validateChildNickname('  Zawadi  ');
  assert(goodNickname.valid === true && goodNickname.cleaned === 'Zawadi', 'Valid child nickname trimmed & accepted');
  setOnboardingLearnerName(goodNickname.cleaned);
  setOnboardingStep('NAME');
  assert(getOnboardingState().guestProgress.learnerName === 'Zawadi', 'Child nickname persisted in guestProgress');

  // 4. Interests selection
  setOnboardingInterests(['math', 'science']);
  setOnboardingStep('INTERESTS');
  assert(getOnboardingState().selectedInterests[0] === 'math', 'Selected interests persisted');

  // 5. Legacy step key normalization (backward compatibility for interrupted older sessions)
  setOnboardingStep('PLACEMENT');
  assert(getOnboardingState().step === 'LEVEL_CHECK', 'Legacy step PLACEMENT normalizes to LEVEL_CHECK');
  setOnboardingStep('GOAL');
  assert(getOnboardingState().step === 'DAILY_GOAL', 'Legacy step GOAL normalizes to DAILY_GOAL');
  setOnboardingStep('SIGNUP');
  assert(getOnboardingState().step === 'SAVE_PROGRESS', 'Legacy step SIGNUP normalizes to SAVE_PROGRESS');

  // 6. Placement result & scoring
  setOnboardingStep('LEVEL_CHECK');
  recordPlacementResult(3);
  const afterPlacement = getOnboardingState();
  assert(afterPlacement.guestProgress.placementScore === 3, 'Placement score recorded accurately (3)');
  assert(afterPlacement.guestProgress.placementCompleted === true, 'Placement marked completed');

  // 7. First lesson completion & interrupted onboarding resumption
  setOnboardingStep('FIRST_LESSON');
  recordFirstLessonCompletion('quest-math-g3-mango-stand', 30, 15);
  const afterLesson = getOnboardingState();
  assert(afterLesson.guestProgress.xp === 30, 'Guest XP accumulated (30 XP)');
  assert(afterLesson.guestProgress.coins === 25, 'Guest Coins accumulated (10 initial + 15 = 25)');
  assert(
    afterLesson.guestProgress.completedMissionIds.includes('quest-math-g3-mango-stand'),
    'Completed quest ID stored in guest progress'
  );

  // 8. Daily goal & parent handoff step
  setOnboardingGoal(15);
  setOnboardingStep('DAILY_GOAL');
  assert(getOnboardingState().dailyGoalMinutes === 15, 'Daily goal 15 min persisted');
  setOnboardingStep('PARENT_STEP');
  setParentContactInfo('0712345678');
  const resumedParentStep = getOnboardingState();
  assert(resumedParentStep.step === 'PARENT_STEP', 'Interrupted onboarding resumes at PARENT_STEP');
  assert(resumedParentStep.guestProgress.parentPhone === '0712345678', 'Parent phone persisted for resume');

  // 9. Merge guest progress into student profile
  const baseStudent: StudentProfile = {
    id: 'student-new-001',
    userId: 'user-new-001',
    fullName: 'Zawadi Wanjiku',
    gradeId: 'grade-3',
    schoolName: 'Maji Mazuri Academy',
    county: 'Nyeri',
    avatar: 'zebra',
    level: 1,
    xp: 0,
    coins: 0,
    hearts: 5,
    maxHearts: 5,
    streakDays: 1,
    lastActiveDate: '2026-10-10',
    streakFrozen: false,
    unlockedWorldIds: ['world-math-kingdom'],
    completedMissionIds: [],
    badges: [],
    equippedTitle: 'Savanna Explorer'
  };

  const merged = mergeGuestProgressIntoProfile(baseStudent);
  assert(merged.xp === 30, 'Merged profile inherits 30 XP from guest lesson');
  assert(merged.coins === 25, 'Merged profile inherits 25 coins from guest lesson');
  assert(merged.completedMissionIds.includes('quest-math-g3-mango-stand'), 'Merged profile inherits completed mission');
  assert(merged.gradeId === 'grade-7', 'Merged profile inherits selected grade-7');

  // 10. Mark completed & verify returning user + persisted profile
  markOnboardingCompleted();
  assert(isReturningUser(), 'Completed onboarding marks visitor as returning user');
  const user: User = {
    id: 'user-parent-001',
    name: 'Mama Zawadi',
    email: '254712345678@parent.jifuno.ke',
    role: 'PARENT',
    avatar: 'elephant',
    createdAt: new Date().toISOString()
  };
  savePersistedUserProfile(user, merged);
  const loaded = getPersistedUserProfile();
  assert(loaded.user?.id === 'user-parent-001', 'Persisted parent user restored on reload');
  assert(loaded.studentProfile?.id === 'student-new-001', 'Persisted learner profile restored on reload');

  // 11. Multiple learner profiles management (Family switcher)
  const child1 = addChildProfile({ nickname: 'Zawadi', gradeId: 'grade-4', avatar: 'cheetah' });
  const child2 = addChildProfile({ nickname: 'Baraka', gradeId: 'grade-7', avatar: 'lion' });
  assert(getManagedChildProfiles().length >= 2, 'Parent can manage multiple learner profiles');
  switchActiveChildProfile(child2.id);
  assert(getActiveChildProfile()?.id === child2.id, 'Parent can switch active learner profile to Baraka (Grade 7)');
  switchActiveChildProfile(child1.id);
  assert(getActiveChildProfile()?.id === child1.id, 'Parent can switch active learner profile back to Zawadi (Grade 4)');
  removeChildProfile(child2.id);
  assert(!getManagedChildProfiles().some(p => p.id === child2.id), 'Removed child profile is no longer listed');

  // 12. Reset clears state cleanly
  resetOnboarding();
  assert(!isReturningUser(), 'resetOnboarding clears returning user status');
  assert(getOnboardingState().step === 'WELCOME', 'resetOnboarding restores WELCOME step');

  console.log(`\n🎉 ALL 9-STEP ONBOARDING STORAGE TESTS PASSED (${passed}/${total})!\n`);
}

runTests();
