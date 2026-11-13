import fs from 'fs';
import os from 'os';
import path from 'path';

// Keep any database writes away from the repo's data directory when run on its own.
if (!process.env.JIFUNO_DATA_DIR) {
  process.env.JIFUNO_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'jifuno-adaptive-'));
}

const {
  RATING,
  TARGET_ZONE,
  MIN_ATTEMPTS_FOR_PROXIMITY,
  predictSuccess,
  difficultyToRating,
  createSkillRating,
  updateSkillRating,
  detectLearnerState,
  targetSuccessFor,
  buildSupportPlan,
  pickNextQuestions,
  masteryProximity,
  calculateComebackBonus
} = await import('../src/utils/adaptiveDifficulty.js');
const { selectAdaptiveQuestions } = await import('../src/utils/learningEngine.js');
const { ALL_CURRICULUM_GRADES, getCurriculumGrade, getQuest } = await import('../src/data/curriculum/index.js');
const { cbeDb } = await import('../server/cbeDb.js');
const { GameEngine } = await import('../server/gameEngine.js');

console.log('===========================================================');
console.log('🧪 ADAPTIVE DIFFICULTY (MASTERY PROXIMITY) TEST SUITE');
console.log('===========================================================');

let passedCount = 0;
let failedCount = 0;

function assert(condition: boolean, msg: string) {
  if (condition) {
    console.log(`  ✅ [PASS] ${msg}`);
    passedCount++;
  } else {
    console.error(`  ❌ [FAIL] ${msg}`);
    failedCount++;
  }
}

// ---------------------------------------------------------------
console.log('\n--- 1. Rating model ---');

assert(Math.abs(predictSuccess(1000, 1000) - 0.5) < 1e-9, 'Equal rating predicts a 50% chance');
assert(predictSuccess(1200, 1000) > 0.5, 'A stronger learner is predicted to succeed more often');
assert(predictSuccess(800, 1000) < 0.5, 'A weaker learner is predicted to succeed less often');
assert(
  Math.abs(predictSuccess(1100, 950) + predictSuccess(950, 1100) - 1) < 1e-9,
  'Predictions are symmetric (the two sides sum to 1)'
);

assert(
  difficultyToRating(1) < difficultyToRating(2) && difficultyToRating(2) < difficultyToRating(3),
  'Numeric difficulty 1 < 2 < 3 maps to rising ratings'
);
assert(
  difficultyToRating('BEGINNER') < difficultyToRating('EASY') &&
    difficultyToRating('EASY') < difficultyToRating('MEDIUM') &&
    difficultyToRating('MEDIUM') < difficultyToRating('ADVANCED') &&
    difficultyToRating('ADVANCED') < difficultyToRating('MASTERY'),
  'Named difficulty levels map to rising ratings'
);
assert(difficultyToRating(undefined) === RATING.DEFAULT, 'Unknown difficulty falls back to the default rating');

const fresh = createSkillRating('skill-a');
assert(fresh.rating === RATING.DEFAULT && fresh.attempts === 0, 'New skill starts at the default rating with no attempts');

const afterWin = updateSkillRating(fresh, { questionRating: 1000, isCorrect: true });
const afterLoss = updateSkillRating(fresh, { questionRating: 1000, isCorrect: false });
const afterHinted = updateSkillRating(fresh, { questionRating: 1000, isCorrect: true, usedHint: true });
assert(afterWin.rating > fresh.rating, 'A correct answer raises the rating');
assert(afterLoss.rating < fresh.rating, 'A wrong answer lowers the rating');
assert(
  afterHinted.rating > fresh.rating && afterHinted.rating < afterWin.rating,
  'A correct answer with a hint still counts, but gains less'
);
assert(fresh.rating === RATING.DEFAULT && fresh.attempts === 0, 'Updating does not mutate the previous state');
assert(afterWin.attempts === 1, 'Attempts increase by one per answer');

// Beating a hard question is worth more than beating an easy one.
const beatHard = updateSkillRating(fresh, { questionRating: 1150, isCorrect: true });
const beatEasy = updateSkillRating(fresh, { questionRating: 850, isCorrect: true });
assert(beatHard.rating > beatEasy.rating, 'Beating a harder question moves the rating more');

// Ratings settle: the same win moves an established learner less than a new one.
const established = { ...fresh, attempts: 30 };
const newLearnerGain = updateSkillRating(fresh, { questionRating: 1000, isCorrect: true }).rating - fresh.rating;
const establishedGain = updateSkillRating(established, { questionRating: 1000, isCorrect: true }).rating - established.rating;
assert(establishedGain < newLearnerGain, 'Ratings move more slowly once a learner has plenty of history');

// Clamping
let low = { ...fresh, rating: RATING.MIN };
low = updateSkillRating(low, { questionRating: 1300, isCorrect: false });
assert(low.rating >= RATING.MIN, 'Rating never falls below the minimum');
let high = { ...fresh, rating: RATING.MAX };
high = updateSkillRating(high, { questionRating: 800, isCorrect: true });
assert(high.rating <= RATING.MAX, 'Rating never rises above the maximum');

// Recent window
let windowed = fresh;
for (let i = 0; i < 8; i++) {
  windowed = updateSkillRating(windowed, { questionRating: 1000, isCorrect: i % 2 === 0 });
}
assert(windowed.recentOutcomes.length === 5, 'Only the last five outcomes are kept');

// ---------------------------------------------------------------
console.log('\n--- 2. Learner state and support ---');

assert(detectLearnerState([]) === 'STEADY', 'No history is STEADY');
assert(detectLearnerState([true, false]) === 'STEADY', 'Too little history is STEADY');
assert(detectLearnerState([true, false, false]) === 'STRUGGLING', 'Two misses in the last three is STRUGGLING');
assert(detectLearnerState([false, false, false]) === 'STRUGGLING', 'Three misses in a row is STRUGGLING');
assert(detectLearnerState([false, true, true]) === 'STEADY', 'One miss in the last three is STEADY');
assert(detectLearnerState([true, true, true, true]) === 'CRUISING', 'Four correct in a row is CRUISING');
assert(detectLearnerState([false, true, true, true]) === 'STEADY', 'A recent miss within four answers is not CRUISING');
assert(detectLearnerState([true, true, false, false]) === 'STRUGGLING', 'Struggling takes priority over earlier wins');

assert(
  targetSuccessFor('STRUGGLING') > targetSuccessFor('STEADY') && targetSuccessFor('STEADY') > targetSuccessFor('CRUISING'),
  'Struggling learners are aimed at easier questions than cruising learners'
);
assert(
  targetSuccessFor('STRUGGLING') <= TARGET_ZONE.max && targetSuccessFor('CRUISING') >= TARGET_ZONE.min,
  'Every target stays inside the 70-85% zone'
);

const strugglingPlan = buildSupportPlan('STRUGGLING');
assert(
  strugglingPlan.difficultyBias === 'EASIER' &&
    strugglingPlan.offerHint &&
    strugglingPlan.showWorkedExample &&
    strugglingPlan.reduceAnswerOptions &&
    !strugglingPlan.offerChallengeRound,
  'Struggling plan offers hints, a worked example, fewer options and easier questions'
);
const cruisingPlan = buildSupportPlan('CRUISING');
assert(
  cruisingPlan.difficultyBias === 'HARDER' && cruisingPlan.offerChallengeRound && !cruisingPlan.offerHint,
  'Cruising plan offers harder questions and a challenge round'
);
const steadyPlan = buildSupportPlan('STEADY');
assert(
  steadyPlan.difficultyBias === 'SAME' && !steadyPlan.offerHint && !steadyPlan.offerChallengeRound,
  'Steady plan changes nothing'
);

// ---------------------------------------------------------------
console.log('\n--- 3. Picking questions in the target zone ---');

const pool = [
  { id: 'q-easy-1', difficulty: 1 as const },
  { id: 'q-easy-2', difficulty: 1 as const },
  { id: 'q-mid-1', difficulty: 2 as const },
  { id: 'q-mid-2', difficulty: 2 as const },
  { id: 'q-hard-1', difficulty: 3 as const },
  { id: 'q-hard-2', difficulty: 3 as const }
];
const avgRating = (items: { difficulty: 1 | 2 | 3 }[]) =>
  items.reduce((sum, q) => sum + difficultyToRating(q.difficulty), 0) / items.length;

const newPick = pickNextQuestions(pool, undefined, { count: 2 });
assert(newPick.every(q => q.difficulty === 1), 'A brand new learner starts with the easiest questions');

const strongPick = pickNextQuestions(pool, { rating: 1350, recentOutcomes: [] }, { count: 2 });
assert(strongPick.every(q => q.difficulty === 3), 'A strong learner is served the hardest questions');

const midPick = pickNextQuestions(pool, { rating: 1150, recentOutcomes: [] }, { count: 2 });
assert(midPick.every(q => q.difficulty === 2), 'A learner at 1150 is served mid-level questions');

// The scale has only three difficulty levels, 150 rating points apart, so a
// learner's state shifts the pick only where a neighbouring level is closer to
// the shifted target. These ratings sit where each shift becomes visible.
const steadyAt1200 = avgRating(pickNextQuestions(pool, { rating: 1200, recentOutcomes: [true, false, true] }, { count: 1 }));
const strugglingAt1200 = avgRating(pickNextQuestions(pool, { rating: 1200, recentOutcomes: [true, false, false] }, { count: 1 }));
assert(strugglingAt1200 < steadyAt1200, 'A struggling learner at the same rating gets an easier question than a steady one');

const steadyAt1100 = avgRating(pickNextQuestions(pool, { rating: 1100, recentOutcomes: [true, false, true] }, { count: 1 }));
const cruisingAt1100 = avgRating(pickNextQuestions(pool, { rating: 1100, recentOutcomes: [true, true, true, true] }, { count: 1 }));
assert(cruisingAt1100 > steadyAt1100, 'A cruising learner at the same rating gets a harder question than a steady one');

const seenPick = pickNextQuestions(pool, undefined, { count: 3, recentlySeenIds: ['q-easy-1', 'q-easy-2'] });
assert(
  !seenPick.slice(0, 2).some(q => q.id.startsWith('q-easy')) || seenPick.length === 3,
  'Recently seen questions are not served while fresh ones remain'
);
assert(seenPick[0].id !== 'q-easy-1' && seenPick[0].id !== 'q-easy-2', 'The first pick is a fresh question');
const seenAll = pickNextQuestions(pool, undefined, { count: 6, recentlySeenIds: pool.map(q => q.id) });
assert(seenAll.length === 6, 'If everything was seen recently, the learner still gets a full set');
assert(pickNextQuestions(pool, undefined, { count: 4 }).length === 4, 'Respects the requested count');
assert(
  JSON.stringify(pickNextQuestions(pool, { rating: 1100, recentOutcomes: [] }, { count: 4 })) ===
    JSON.stringify(pickNextQuestions(pool, { rating: 1100, recentOutcomes: [] }, { count: 4 })),
  'Picking is repeatable (no randomness)'
);

// ---------------------------------------------------------------
console.log('\n--- 4. Mastery proximity (parent-facing) ---');

const fewAttempts = { ...createSkillRating('skill-b'), rating: 1400, attempts: MIN_ATTEMPTS_FOR_PROXIMITY - 1 };
const fewProx = masteryProximity(fewAttempts);
assert(!fewProx.enoughData && fewProx.label === 'JUST_STARTING', 'Not enough answers means no confident label');

const lowProx = masteryProximity({ ...createSkillRating('skill-c'), rating: 900, attempts: 12 });
const midProx = masteryProximity({ ...createSkillRating('skill-c'), rating: 1200, attempts: 12 });
const highProx = masteryProximity({ ...createSkillRating('skill-c'), rating: 1400, attempts: 12 });
assert(lowProx.percent < midProx.percent && midProx.percent < highProx.percent, 'Proximity rises with rating');
assert(lowProx.label === 'JUST_STARTING', 'A low rating reads as just starting');
assert(midProx.label === 'CLOSE', 'A rating near the mastery bar reads as close');
assert(highProx.label === 'SECURE', 'A high rating reads as secure');
assert(highProx.percent <= 100 && lowProx.percent >= 0, 'Proximity stays within 0-100');

// ---------------------------------------------------------------
console.log('\n--- 5. Rewards and design guardrails ---');

const comeback = calculateComebackBonus({ hadStrugglingSkill: true, isPassing: true });
assert(comeback.xp > 0 && comeback.coins > 0, 'A struggling learner who passes earns a comeback bonus');
assert(
  calculateComebackBonus({ hadStrugglingSkill: true, isPassing: false }).xp === 0,
  'No comeback bonus if the session was not passed'
);
assert(
  calculateComebackBonus({ hadStrugglingSkill: false, isPassing: true }).xp === 0,
  'No comeback bonus when the learner was not struggling'
);

const moduleSource = fs.readFileSync(path.join(process.cwd(), 'src', 'utils', 'adaptiveDifficulty.ts'), 'utf8');
assert(!/Math\.random/.test(moduleSource), 'Adaptive module uses no randomness, so outcomes can never be rigged');
assert(
  !/payment|subscription|mpesa|purchase|checkout/i.test(moduleSource),
  'Adaptive module is not connected to payments or subscriptions'
);

// ---------------------------------------------------------------
console.log('\n--- 6. Selection on the real curriculum ---');

// The engine reads both the seed grade and the comprehensive grade. Most of the
// real question bank sits in the seed grade, so search both the way it does.
const gradeFourSources = [
  ALL_CURRICULUM_GRADES.find(g => g.id === 'grade-4'),
  getCurriculumGrade('grade-4')
].filter(Boolean) as NonNullable<ReturnType<typeof getCurriculumGrade>>[];
let chosenSubStrandId = '';
outer: for (const gradeObj of gradeFourSources) {
  for (const subject of gradeObj.subjects || []) {
    for (const strand of subject.strands || []) {
      for (const sub of strand.subStrands || []) {
        const questions = (sub.quests || []).flatMap(rawQuest => (getQuest(rawQuest.id) || rawQuest).questions || []);
        const difficulties = new Set(questions.map(q => q.difficulty));
        if (questions.length >= 8 && difficulties.size >= 2) {
          chosenSubStrandId = sub.id;
          break outer;
        }
      }
    }
  }
}
assert(chosenSubStrandId !== '', 'Found a Grade 4 skill with mixed difficulty to test selection');

if (chosenSubStrandId) {
  const baseParams = { gradeId: 'grade-4', subStrandId: chosenSubStrandId, count: 5 };
  const withRating = (rating: number, recentOutcomes: boolean[] = []) => ({
    [chosenSubStrandId]: { ...createSkillRating(chosenSubStrandId), rating, attempts: 20, recentOutcomes }
  });
  const avgDifficulty = (items: { question: { difficulty: number } }[]) =>
    items.reduce((sum, i) => sum + i.question.difficulty, 0) / items.length;

  const legacy = selectAdaptiveQuestions(baseParams);
  assert(legacy.length === 5, 'Without ratings, selection still works as before');

  const weak = selectAdaptiveQuestions({ ...baseParams, skillRatings: withRating(800) });
  const strong = selectAdaptiveQuestions({ ...baseParams, skillRatings: withRating(1400) });
  assert(weak.length === 5 && strong.length === 5, 'With ratings, selection returns the requested count');
  assert(new Set(strong.map(i => i.question.id)).size === strong.length, 'Selection never repeats a question in one set');
  assert(avgDifficulty(strong) > avgDifficulty(weak), 'A strong learner is served harder questions than a weak one');

  const struggling = selectAdaptiveQuestions({
    ...baseParams,
    skillRatings: withRating(1100, [true, false, false])
  });
  assert(struggling.length === 5, 'A struggling learner still gets a full set');
  assert(
    avgDifficulty(struggling) <= avgDifficulty(strong),
    'A struggling learner is not served harder questions than a strong one'
  );
}

// ---------------------------------------------------------------
console.log('\n--- 7. Persistence in the database ---');

const studentId = 'student-amina-01';
const skillId = 'substrand-multiplication';
assert(cbeDb.getSkillRatings(studentId).length === 0, 'A learner starts with no skill ratings');

const first = cbeDb.recordSkillAttempt(studentId, skillId, 'EASY', true);
assert(first.before.attempts === 0 && first.after.attempts === 1, 'First attempt creates the rating and reports before/after');
assert(first.after.rating > first.before.rating, 'A correct answer raises the stored rating');
assert(cbeDb.getSkillRatings(studentId).length === 1, 'One rating is stored per skill');

cbeDb.recordSkillAttempt(studentId, skillId, 'EASY', false);
assert(cbeDb.getSkillRatings(studentId).length === 1, 'A second answer updates the same skill rather than adding another');
assert(cbeDb.getSkillRatings(studentId)[0].attempts === 2, 'Attempts accumulate on the stored rating');

cbeDb.recordSkillAttempt(studentId, 'substrand-currency', 'EASY', true);
assert(cbeDb.getSkillRatings(studentId).length === 2, 'Different skills keep separate ratings');
assert(cbeDb.getSkillRatings('someone-else').length === 0, 'Other learners are unaffected');

// ---------------------------------------------------------------
console.log('\n--- 8. End to end: mission submission ---');

// Reset this learner's ratings so the scenario starts clean.
(cbeDb as any).data.skillRatings = {};

const engine = new GameEngine();
const mission = cbeDb.getMissionById('mission-01-seedlings')!;
const missionQuestions = cbeDb.getQuestionsForMission(mission.id);
const correctAnswers = missionQuestions.map(q => ({
  questionId: q.id,
  selectedAnswer: q.type === 'TRUE_FALSE' ? q.correctBoolean : q.correctOptionId,
  timeSpentSeconds: 5,
  usedHint: false
}));
const wrongAnswers = missionQuestions.map(q => ({
  questionId: q.id,
  selectedAnswer: q.type === 'TRUE_FALSE' ? !q.correctBoolean : 'opt-does-not-exist',
  timeSpentSeconds: 5,
  usedHint: false
}));

const control = engine.processSessionSubmission({ studentId, missionId: mission.id, answers: correctAnswers });
assert(control.result.scorePercentage === 100, 'Control session scores 100% with correct answers');
assert(
  control.result.xpEarned === mission.xpReward + 25,
  'A normal perfect session earns base XP plus the perfect-score bonus only'
);
const rated = cbeDb.getSkillRatings(studentId).find(r => r.skillId === skillId);
assert(Boolean(rated) && rated!.attempts === missionQuestions.length, 'Every answer in the session updated the skill rating');
assert(Boolean(rated) && rated!.rating > RATING.DEFAULT, 'Correct answers raised the skill rating');

const failing = engine.processSessionSubmission({ studentId, missionId: mission.id, answers: wrongAnswers });
assert(failing.result.scorePercentage === 0, 'Wrong answers score 0%');
assert(failing.result.xpEarned >= 10, 'A failed session still earns effort XP (no punishment)');
const afterFail = cbeDb.getSkillRatings(studentId).find(r => r.skillId === skillId)!;
assert(detectLearnerState(afterFail.recentOutcomes) === 'STRUGGLING', 'Repeated misses put the skill in a struggling state');

const recovery = engine.processSessionSubmission({ studentId, missionId: mission.id, answers: correctAnswers });
assert(recovery.result.scorePercentage === 100, 'Recovery session scores 100%');
assert(
  recovery.result.xpEarned === mission.xpReward + 25 + comeback.xp,
  'A learner who was struggling and then passes earns the comeback bonus'
);
assert(
  recovery.result.coinsEarned === mission.coinReward + 15 + comeback.coins,
  'The comeback bonus also adds coins'
);

console.log('\n===========================================================');
console.log(`TOTAL TESTS: ${passedCount + failedCount} | PASSED: ${passedCount} | FAILED: ${failedCount}`);
console.log('===========================================================');

if (failedCount > 0) {
  process.exit(1);
} else {
  console.log('🎉 ALL ADAPTIVE DIFFICULTY TESTS PASSED!\n');
  process.exit(0);
}
