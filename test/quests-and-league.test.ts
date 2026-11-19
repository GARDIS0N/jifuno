import assert from 'node:assert/strict';
import {
  getDailyQuestsState,
  recordQuestProgress,
  openDailyChest,
  getWeeklyChallenges,
  getClassLeagueState
} from '../src/services/questsService.js';

let passed = 0;
function check(label: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${label}`);
}

console.log('=== Prompt 13: Daily Quests, Chest & Class League Tests ===');

check('Daily quests pick 3 quests and reset cleanly on a new Nairobi date', () => {
  const day1 = getDailyQuestsState('learner-q1', '4', '2026-05-10');
  assert.equal(day1.quests.length, 3);
  assert.equal(day1.chestOpened, false);

  const day2 = getDailyQuestsState('learner-q1', '4', '2026-05-11');
  assert.equal(day2.quests.length, 3);
  assert.equal(day2.nairobiDateKey, '2026-05-11');
  assert.ok(day2.quests.every(q => q.progress === 0 && !q.completed));
});

check('Daily chest unlocks ONLY when all 3 quests finish', () => {
  const sId = 'learner-chest-test';
  const dateKey = '2026-05-12';
  const initial = getDailyQuestsState(sId, '3', dateKey);
  assert.equal(initial.quests.every(q => !q.completed), true);

  // Opening before 3/3 fails
  const premature = openDailyChest(sId, '3', dateKey);
  assert.equal(premature.opened, false);

  // Fulfill all possible quest types with events
  recordQuestProgress(
    sId,
    { questionsAnswered: 10, subjectId: 'kiswahili-g3', isPerfect: true, hintsUsed: 0, lessonsCompleted: 2 },
    '3',
    dateKey
  );

  const ready = getDailyQuestsState(sId, '3', dateKey);
  assert.equal(ready.quests.every(q => q.completed), true);

  const claimed = openDailyChest(sId, '3', dateKey);
  assert.equal(claimed.opened, true);
  assert.ok(claimed.reward !== null);

  // Cannot claim twice same day
  const duplicate = openDailyChest(sId, '3', dateKey);
  assert.equal(duplicate.opened, false);
});

check('Weekly challenges exist ONLY for Grades 5 & 6', () => {
  assert.equal(getWeeklyChallenges('3', '2026-05-12').length, 0);
  assert.equal(getWeeklyChallenges('4', '2026-05-12').length, 0);
  assert.ok(getWeeklyChallenges('5', '2026-05-12').length >= 1);
  assert.ok(getWeeklyChallenges('6', '2026-05-12').length >= 1);
});

check('Class League is strictly gated to Grades 5-6 + classCode + parent opt-in and capped at 20 nicknames', () => {
  assert.equal(
    getClassLeagueState({
      gradeNum: '3',
      classCode: 'SIMBA-4A',
      parentLeagueOptIn: true,
      weeklyXp: 120,
      studentNickname: 'Amina'
    }),
    null
  );
  assert.equal(
    getClassLeagueState({
      gradeNum: '5',
      classCode: 'SIMBA-5A',
      parentLeagueOptIn: false,
      weeklyXp: 120,
      studentNickname: 'Amina'
    }),
    null
  );
  assert.equal(
    getClassLeagueState({
      gradeNum: '6',
      classCode: '',
      parentLeagueOptIn: true,
      weeklyXp: 120,
      studentNickname: 'Amina'
    }),
    null
  );

  const enabled = getClassLeagueState({
    gradeNum: '5',
    classCode: 'SIMBA-5A',
    parentLeagueOptIn: true,
    weeklyXp: 185,
    studentNickname: 'Amina'
  });
  assert.ok(enabled !== null);
  assert.equal(enabled.entries.length, 20);
  assert.ok(enabled.entries.some(e => e.nickname === 'Amina' && e.isCurrentLearner));
  assert.ok(!JSON.stringify(enabled.entries).includes('@'), 'Must not include emails');
});

console.log(`ALL ${passed} QUESTS & CLASS LEAGUE CHECKS PASSED.`);
