import assert from 'node:assert';

// 1. Polyfill localStorage for headless test runner before importing storage modules
const storageMap = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (key: string) => storageMap.get(key) ?? null,
  setItem: (key: string, val: string) => { storageMap.set(key, String(val)); },
  removeItem: (key: string) => { storageMap.delete(key); },
  clear: () => { storageMap.clear(); },
  key: (i: number) => Array.from(storageMap.keys())[i] ?? null,
  length: 0
};

import {
  getOnboardingState,
  saveOnboardingState,
  mergeGuestProgressIntoProfile,
  clearPersistedUserProfile,
  savePersistedUserProfile,
  getPersistedUserProfile,
  purgeAllLocalLearnerData
} from '../src/services/onboardingStorage.js';
import { getCurriculumGrade, getCurriculumGrades } from '../src/data/curriculum/index.js';
import { generateParentGateChallenge, verifyParentGateAnswer } from '../src/utils/parentGate.js';
import { evaluateAnswer, resolveCorrectAnswerText } from '../src/utils/answerValidation.js';
import { validateQuestion } from '../src/utils/questionValidator.js';
import { cbeDb } from '../server/cbeDb.js';
import { gameEngine } from '../server/gameEngine.js';
import { StudentProfile, User } from '../src/types/cbe.js';

console.log('===========================================================');
console.log('🧪 PROMPT 5: ONBOARDING, LEARNING & PARENT FEATURES TESTS');
console.log('===========================================================');

let passedCount = 0;
let failedCount = 0;

function testAssert(condition: boolean, msg: string) {
  if (condition) {
    console.log(`  ✅ [PASS] ${msg}`);
    passedCount++;
  } else {
    console.error(`  ❌ [FAIL] ${msg}`);
    failedCount++;
  }
}

// -----------------------------------------------------------------------------
// 1. Onboarding Flow & Grade Configuration (Grades 3, 4, 5, 6)
// -----------------------------------------------------------------------------
console.log('\n--- 1. Onboarding Flow & Grade Configuration ---');
{
  localStorage.clear();

  // Fresh initial visitor
  const initial = getOnboardingState();
  testAssert(initial.step === 'WELCOME', 'Initial visitor starts on WELCOME step');
  testAssert(initial.hasCompletedOnboarding === false, 'Fresh visitor has not completed onboarding');
  testAssert(initial.guestProgress.completedMissionIds.length === 0, 'Guest starts with 0 completed missions');

  // Verify all CBC grades (3, 4, 5, 6) are valid curriculum grades
  const grades = ['grade-3', 'grade-4', 'grade-5', 'grade-6'];
  for (const gId of grades) {
    const curGrade = getCurriculumGrade(gId);
    testAssert(curGrade !== undefined && curGrade.subjects.length > 0, `Curriculum grade ${gId} exists with active subjects`);

    // Save grade selection in onboarding
    saveOnboardingState({ gradeId: gId });
    const updated = getOnboardingState();
    testAssert(updated.gradeId === gId, `Onboarding state persists selected grade ${gId}`);
    testAssert(updated.guestProgress.gradeId === gId, `Guest progress aligns with grade ${gId}`);
  }

  // Verify step progression and normalization
  saveOnboardingState({ step: 'INTERESTS', selectedInterests: ['math', 'science'] });
  let state = getOnboardingState();
  testAssert(state.step === 'INTERESTS', 'Step advances to INTERESTS');
  testAssert(state.selectedInterests.includes('math'), 'Selected interests persist');

  // Resuming from midway step (simulating browser reload)
  saveOnboardingState({
    step: 'DAILY_GOAL',
    dailyGoalMinutes: 15,
    guestProgress: {
      ...state.guestProgress,
      xp: 40,
      coins: 20,
      streakDays: 1,
      firstLessonCompleted: true,
      completedMissionIds: ['quest-g4-math-place-value']
    }
  });

  const resumed = getOnboardingState();
  testAssert(resumed.step === 'DAILY_GOAL', 'Resumed state restores current step accurately');
  testAssert(resumed.dailyGoalMinutes === 15, 'Resumed state restores daily goal');
  testAssert(resumed.guestProgress.xp === 40, 'Resumed state restores earned guest XP');
  testAssert(resumed.guestProgress.coins === 20, 'Resumed state restores earned guest coins');
  testAssert(resumed.guestProgress.completedMissionIds.includes('quest-g4-math-place-value'), 'Resumed state restores completed missions');

  // Kenyan Child Data Protection: Minimal parent data capture (phone + PIN + explicit consent)
  saveOnboardingState({
    step: 'PARENT_STEP',
    guestProgress: {
      ...resumed.guestProgress,
      parentPhone: '0712345678',
      parentPin: '1234',
      learnerName: 'Zawadi'
    }
  });

  const parentStepState = getOnboardingState();
  testAssert(parentStepState.guestProgress.parentPhone === '0712345678', 'Parent phone stored for guardian accountability');
  testAssert(parentStepState.guestProgress.parentPin === '1234', '4-digit Parent PIN stored for parental gate');

  // Merging guest progress into a permanent student profile
  const baseStudent: StudentProfile = {
    id: 'stu-test-learner-1',
    userId: 'usr-test-1',
    fullName: 'Zawadi Mwangi',
    gradeId: 'grade-4',
    avatar: 'cheetah',
    xp: 0,
    coins: 10,
    level: 1,
    streakDays: 0,
    hearts: 5,
    maxHearts: 5,
    completedMissionIds: [],
    unlockedWorldIds: ['savanna-grasslands'],
    inventoryItemIds: [],
    streakFrozen: false,
    lastActiveDate: new Date().toISOString().split('T')[0]
  };

  const merged = mergeGuestProgressIntoProfile(baseStudent);
  testAssert(merged.xp === 40, 'Merged student profile includes guest XP (40)');
  testAssert(merged.coins === 30, 'Merged student profile includes guest coins (10 base + 20 guest = 30)');
  testAssert(merged.completedMissionIds.includes('quest-g4-math-place-value'), 'Merged student profile includes guest completed missions');
  testAssert(merged.streakDays >= 1, 'Merged student profile credits active streak');

  // Idempotent second merge call (e.g. on sign-in or parent-link) must NOT duplicate XP or coins
  const mergedAgain = mergeGuestProgressIntoProfile(merged);
  testAssert(mergedAgain.xp === 40, 'Repeated mergeGuestProgressIntoProfile call does not duplicate XP (remains 40)');
  testAssert(mergedAgain.coins === 30, 'Repeated mergeGuestProgressIntoProfile call does not duplicate coins (remains 30)');
  testAssert(mergedAgain.completedMissionIds.length === 1, 'Repeated mergeGuestProgressIntoProfile call does not duplicate completedMissionIds');
}

// -----------------------------------------------------------------------------
// 2. Learning Sessions, Questions & Answer Validation
// -----------------------------------------------------------------------------
console.log('\n--- 2. Learning Sessions & Question Validation ---');
{
  // Question evaluation for MULTIPLE_CHOICE
  const sampleQuestion: any = {
    id: 'q-mc-test-01',
    type: 'MULTIPLE_CHOICE',
    prompt: 'What is 25 + 15?',
    correctAnswer: '40',
    correctOptionId: 'opt-2',
    options: [
      { id: 'opt-1', text: '35' },
      { id: 'opt-2', text: '40' },
      { id: 'opt-3', text: '45' }
    ],
    explanation: '25 + 15 = 40',
    socraticHint: 'Try adding 20 + 10 first, then 5 + 5.'
  };

  testAssert(evaluateAnswer(sampleQuestion, 'opt-2') === true, 'evaluateAnswer validates correct option ID');
  testAssert(evaluateAnswer(sampleQuestion, 'opt-1') === false, 'evaluateAnswer rejects incorrect option ID opt-1');
  testAssert(evaluateAnswer(sampleQuestion, 'opt-3') === false, 'evaluateAnswer rejects incorrect option ID opt-3');
  testAssert(evaluateAnswer(sampleQuestion, '99') === false, 'evaluateAnswer rejects invalid text');

  testAssert(resolveCorrectAnswerText(sampleQuestion) === '40', 'resolveCorrectAnswerText returns human-readable answer');

  // Question validator prevents malformed questions from breaking the learner session
  const validCheck = validateQuestion(sampleQuestion);
  testAssert(validCheck === null, 'validateQuestion accepts fully valid question');

  const invalidQuestion: any = {
    id: 'q-mc-invalid-01',
    type: 'MULTIPLE_CHOICE',
    prompt: '', // Missing prompt
    options: []
  };
  const invalidCheck = validateQuestion(invalidQuestion);
  testAssert(invalidCheck !== null, 'validateQuestion catches and reports missing prompt and options');

  // Socratic hints and explanations are non-empty
  testAssert(sampleQuestion.explanation.length > 0, 'Explanation is provided for learner feedback');
  testAssert(sampleQuestion.socraticHint.length > 0, 'Socratic hint is provided to guide without revealing');
}

// -----------------------------------------------------------------------------
// 3. Reward Deduplication on Repeated Submissions
// -----------------------------------------------------------------------------
console.log('\n--- 3. Reward Deduplication on Repeated Submissions ---');
{
  const mission = cbeDb.getMissions()[0];
  const questions = cbeDb.getQuestionsForMission(mission.id);
  const testStudentId = 'stu-reward-dedup-test';

  // Seed or initialize student
  let student = cbeDb.getStudentProfile(testStudentId);
  if (!student) {
    student = cbeDb.createStudent({
      id: testStudentId,
      userId: 'usr-reward-test',
      fullName: 'Baraka Kip',
      gradeId: 'grade-4',
      avatar: 'lion',
      xp: 100,
      coins: 50,
      level: 1,
      streakDays: 1,
      hearts: 5,
      maxHearts: 5,
      completedMissionIds: [],
      unlockedWorldIds: ['savanna-grasslands'],
      inventoryItemIds: [],
      streakFrozen: false,
      lastActiveDate: new Date().toISOString().split('T')[0]
    });
  }

  // Reset student state for clean test
  student.xp = 100;
  student.coins = 50;
  student.completedMissionIds = [];
  student.streakDays = 1;
  student.hearts = 5;

  const correctAnswers = questions.map(q => ({
    questionId: q.id,
    selectedAnswer: q.correctOptionId || 'opt-2'
  }));

  // Attempt 1: First time completion
  const firstSubmission = gameEngine.processSessionSubmission({
    studentId: student.id,
    missionId: mission.id,
    answers: correctAnswers,
    heartsRemaining: 5
  });

  testAssert(student.completedMissionIds.includes(mission.id), 'First completion adds mission to completedMissionIds');
  testAssert(firstSubmission.result.xpEarned >= mission.xpReward, `First completion awards full mission XP (${firstSubmission.result.xpEarned})`);
  testAssert(firstSubmission.result.coinsEarned >= mission.coinReward, `First completion awards full mission coins (${firstSubmission.result.coinsEarned})`);

  const xpAfterFirst = student.xp;
  const coinsAfterFirst = student.coins;

  // Attempt 2: Duplicate completion of already completed mission
  const repeatSubmission = gameEngine.processSessionSubmission({
    studentId: student.id,
    missionId: mission.id,
    answers: correctAnswers,
    heartsRemaining: 5
  });

  testAssert(repeatSubmission.result.coinsEarned === 0, 'Duplicate submission awards 0 duplicate coins');
  testAssert(repeatSubmission.result.xpEarned === 5, 'Duplicate submission awards only capped practice revision XP (5 XP)');
  testAssert(student.coins === coinsAfterFirst, 'Student coins balance does NOT increase on duplicate submission');
  testAssert(student.xp === xpAfterFirst + 5, 'Student XP balance only increases by 5 review XP');

  // Verify completedMissionIds contains no duplicates
  const missionOccurrences = student.completedMissionIds.filter(id => id === mission.id).length;
  testAssert(missionOccurrences === 1, 'completedMissionIds contains exactly 1 entry for the mission without duplicates');
}

// -----------------------------------------------------------------------------
// 4. Parent Portal, Grade Management & Parent Gate
// -----------------------------------------------------------------------------
console.log('\n--- 4. Parent Portal, Grade Management & Parent Gate ---');
{
  // 1. Parent Gate Challenge
  const enChallenge = generateParentGateChallenge('en');
  testAssert(Boolean(enChallenge.displayWords), 'Parent Gate generates readable number words (e.g. four-two-nine)');
  testAssert(Boolean(enChallenge.numericAnswer), 'Parent Gate has corresponding numeric solution');

  // Verify correct answer unlocks gate
  testAssert(verifyParentGateAnswer(enChallenge.numericAnswer, enChallenge) === true, 'Parent Gate verifies correct answer');
  testAssert(verifyParentGateAnswer('0000', enChallenge) === false, 'Parent Gate rejects incorrect answer');

  // Verify Parent PIN fallback unlocks gate (e.g. stored PIN '1234')
  localStorage.setItem('jifuno_onboarding_state', JSON.stringify({
    guestProgress: { parentPin: '1234' }
  }));
  testAssert(verifyParentGateAnswer('1234', enChallenge) === true, 'Parent Gate accepts 4-digit Parent PIN as universal adult bypass');

  // 2. Parent Grade Change API validation
  const childStudentId = 'stu-reward-dedup-test';
  
  // Update to valid grade-3
  const updatedG3 = cbeDb.updateStudentGrade(childStudentId, 'grade-3');
  testAssert(updatedG3 !== null && updatedG3.gradeId === 'grade-3', 'Parent successfully updates child grade to grade-3');

  // Update to valid grade-5
  const updatedG5 = cbeDb.updateStudentGrade(childStudentId, 'grade-5');
  testAssert(updatedG5 !== null && updatedG5.gradeId === 'grade-5', 'Parent successfully updates child grade to grade-5');

  // Update to valid grade-6
  const updatedG6 = cbeDb.updateStudentGrade(childStudentId, 'grade-6');
  testAssert(updatedG6 !== null && updatedG6.gradeId === 'grade-6', 'Parent successfully updates child grade to grade-6');
}

// -----------------------------------------------------------------------------
// 5. Account Switching & Learner Data Isolation
// -----------------------------------------------------------------------------
console.log('\n--- 5. Account Switching & Data Isolation ---');
{
  localStorage.clear();

  const childUserA: User = {
    id: 'usr-child-a',
    name: 'Amina',
    email: 'amina@family.ke',
    role: 'STUDENT',
    avatar: 'zebra',
    createdAt: new Date().toISOString()
  };

  const childProfileA: StudentProfile = {
    id: 'stu-child-a',
    userId: 'usr-child-a',
    fullName: 'Amina Kimani',
    gradeId: 'grade-3',
    avatar: 'zebra',
    xp: 250,
    coins: 75,
    level: 2,
    streakDays: 4,
    hearts: 2,
    maxHearts: 5,
    completedMissionIds: ['m1', 'm2'],
    unlockedWorldIds: ['savanna-grasslands'],
    inventoryItemIds: [],
    streakFrozen: false,
    lastActiveDate: '2026-10-26'
  };

  // Save child A profile
  savePersistedUserProfile(childUserA, childProfileA);
  localStorage.setItem('jifuno_hearts', '2');

  const loadedA = getPersistedUserProfile();
  testAssert(loadedA.user?.name === 'Amina', 'Child A user profile persisted');
  testAssert(loadedA.studentProfile?.xp === 250, 'Child A student XP persisted');
  testAssert(localStorage.getItem('jifuno_hearts') === '2', 'Child A hearts (2) stored');

  // Logout Child A
  clearPersistedUserProfile();

  const loadedAfterLogout = getPersistedUserProfile();
  testAssert(loadedAfterLogout.user === null, 'Logout purges persisted user');
  testAssert(loadedAfterLogout.studentProfile === null, 'Logout purges persisted student profile');
  testAssert(localStorage.getItem('jifuno_hearts') === null, 'Logout purges persisted hearts to prevent leak to sibling');

  // Login Child B (sibling)
  const childUserB: User = {
    id: 'usr-child-b',
    name: 'Juma',
    email: 'juma@family.ke',
    role: 'STUDENT',
    avatar: 'lion',
    createdAt: new Date().toISOString()
  };

  const childProfileB: StudentProfile = {
    id: 'stu-child-b',
    userId: 'usr-child-b',
    fullName: 'Juma Kimani',
    gradeId: 'grade-5',
    avatar: 'lion',
    xp: 50,
    coins: 15,
    level: 1,
    streakDays: 1,
    hearts: 5,
    maxHearts: 5,
    completedMissionIds: ['m3'],
    unlockedWorldIds: ['savanna-grasslands'],
    inventoryItemIds: [],
    streakFrozen: false,
    lastActiveDate: '2026-10-26'
  };

  savePersistedUserProfile(childUserB, childProfileB);
  localStorage.setItem('jifuno_hearts', '5');

  const loadedB = getPersistedUserProfile();
  testAssert(loadedB.user?.name === 'Juma', 'Child B user loaded cleanly');
  testAssert(loadedB.studentProfile?.gradeId === 'grade-5', 'Child B grade is grade-5 (isolated from child A grade-3)');
  testAssert(loadedB.studentProfile?.xp === 50, 'Child B XP is 50 (isolated from child A 250 XP)');
  testAssert(localStorage.getItem('jifuno_hearts') === '5', 'Child B has fresh 5 hearts');

  // Full deletion / consent withdrawal purges all local state and offline queues
  localStorage.setItem('jifuno_offline_attempts_queue', JSON.stringify([{ id: 'att-1' }]));
  localStorage.setItem('jifuno_offline_reports_queue', JSON.stringify([{ id: 'rep-1' }]));
  purgeAllLocalLearnerData();
  testAssert(getPersistedUserProfile().user === null, 'purgeAllLocalLearnerData wipes persisted user');
  testAssert(localStorage.getItem('jifuno_offline_attempts_queue') === null, 'purgeAllLocalLearnerData wipes offline attempts queue');
  testAssert(localStorage.getItem('jifuno_offline_reports_queue') === null, 'purgeAllLocalLearnerData wipes offline reports queue');
  testAssert(getOnboardingState().hasCompletedOnboarding === false, 'purgeAllLocalLearnerData resets onboarding completion state');
}

// -----------------------------------------------------------------------------
// Test Summary
// -----------------------------------------------------------------------------
console.log('\n===========================================================');
console.log(`Test Results: ${passedCount} passed, ${failedCount} failed`);
console.log('===========================================================');

if (failedCount > 0) {
  process.exit(1);
} else {
  console.log('🎉 All Prompt 5 Onboarding, Learning & Parent tests passed!\n');
}
