import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Gift, Check, Lock, Trophy, Flame } from 'lucide-react';
import { StudentProfile } from '../../types/cbe.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import { sound } from '../../utils/soundEffects.js';
import {
  getDailyQuestsState,
  openDailyChest,
  getWeeklyChallenges,
  getClassLeagueState,
  DailyChestReward
} from '../../services/questsService.js';
import { getNairobiDateKey } from '../../services/rewardsEngine.js';
import { CoinIcon } from '../common/JifunoIcons.js';
import { ChunkyButton } from '../ui/ChunkyButton.js';
import { LessonProgressBar } from '../ui/LessonProgressBar.js';
import { Buddy } from '../mascot/Buddy.js';
import { PracticeHubView } from '../practice/PracticeHubView.js';
import { getApprovedRewardAsset } from '../../config/visualUniverseManifest.js';

export interface QuestsHubViewProps {
  student: StudentProfile;
  onStartPractice: (questId?: string) => void;
  onStudentUpdated?: (student: StudentProfile) => void;
  parentLeagueOptIn?: boolean;
  language?: 'en' | 'sw';
}

export const QuestsHubView: React.FC<QuestsHubViewProps> = ({
  student,
  onStartPractice,
  onStudentUpdated,
  parentLeagueOptIn = false,
  language = 'en'
}) => {
  const gradeUI = useGradeUI();
  const tokens = getGradeUiTokens(gradeUI.grade);
  const reducedMotion = useReducedMotionPreference();
  const todayKey = useMemo(() => getNairobiDateKey(), []);

  const [questsState, setQuestsState] = useState(() =>
    getDailyQuestsState(student.id, gradeUI.grade, todayKey)
  );
  const [openedRewardNotice, setOpenedRewardNotice] = useState<DailyChestReward | null>(null);

  const completedCount = questsState.quests.filter(q => q.completed).length;
  const allQuestsComplete = completedCount === 3;

  const weeklyChallenges = useMemo(
    () => getWeeklyChallenges(gradeUI.grade, todayKey),
    [gradeUI.grade, todayKey]
  );

  const leagueState = useMemo(
    () =>
      getClassLeagueState({
        gradeNum: gradeUI.grade,
        classCode: student.classId,
        parentLeagueOptIn,
        weeklyXp: student.xp,
        studentNickname: student.fullName
      }),
    [gradeUI.grade, student.classId, parentLeagueOptIn, student.xp, student.fullName]
  );

  const handleOpenChest = () => {
    const res = openDailyChest(student.id, gradeUI.grade, todayKey);
    if (!res.opened || !res.reward) return;
    sound.playLevelUp();
    setQuestsState(res.state);
    setOpenedRewardNotice(res.reward);

    if (res.reward.kind === 'shilingi' && onStudentUpdated) {
      onStudentUpdated({
        ...student,
        coins: student.coins + res.reward.amount
      });
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6 text-left py-4 px-2 sm:px-0">
      {/* 1. Daily Quests Card (Resets midnight Africa/Nairobi) */}
      <section
        style={{
          backgroundColor: tokens.neutralBg,
          borderColor: tokens.neutralBorder,
          color: tokens.neutralText
        }}
        className="rounded-[22px] border-2 p-5 sm:p-6 space-y-4"
        aria-label={language === 'sw' ? 'Kazi za Siku' : 'Daily Quests'}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span
              className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border"
              style={{
                backgroundColor: tokens.chipBg,
                borderColor: tokens.chipBorder,
                color: tokens.chipText
              }}
            >
              {language === 'sw' ? 'Kazi za Leo' : 'Daily Quests'} · {completedCount}/3
            </span>
            <h2 className="text-2xl font-black font-display mt-1.5" style={{ color: tokens.cardHeadingText }}>
              {language === 'sw' ? 'Maliza kazi 3 kufungua Kasha!' : 'Finish 3 quests to open the Daily Chest'}
            </h2>
          </div>

          <span className="text-xs font-bold" style={{ color: tokens.cardMutedText }}>
            {language === 'sw' ? 'Huanza upya saa sita usiku (EAT)' : 'Resets midnight Nairobi time'}
          </span>
        </div>

        <div className="space-y-3">
          {questsState.quests.map(quest => {
            const pct = Math.min(100, Math.round((quest.progress / Math.max(1, quest.target)) * 100));
            return (
              <div
                key={quest.id}
                style={{
                  backgroundColor: quest.completed ? tokens.correctBg : tokens.neutralBg,
                  borderColor: quest.completed ? tokens.correctBorder : tokens.neutralBorder,
                  color: quest.completed ? tokens.correctText : tokens.neutralText
                }}
                className="p-4 rounded-[16px] border-2 space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {quest.completed && <Check className="w-4 h-4 stroke-[3] shrink-0" aria-hidden="true" />}
                    <span className="font-extrabold text-sm sm:text-base">
                      {language === 'sw' ? quest.titleSw : quest.titleEn}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs font-black shrink-0 num-lining">
                    <CoinIcon size={15} />
                    <span>+{quest.shilingiReward} Shilingi</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <LessonProgressBar
                      progress={pct}
                      grade={gradeUI.grade}
                      label={language === 'sw' ? quest.titleSw : quest.titleEn}
                    />
                  </div>
                  <span className="text-xs font-black num-lining shrink-0">
                    {quest.progress}/{quest.target}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Daily Chest Card */}
        <div
          style={{
            backgroundColor: allQuestsComplete ? tokens.selectedBg : tokens.chipBg,
            borderColor: allQuestsComplete ? tokens.selectedBorder : tokens.chipBorder,
            color: allQuestsComplete ? tokens.selectedText : tokens.chipText
          }}
          className="rounded-[18px] border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5">
            <motion.div
              animate={
                !reducedMotion && allQuestsComplete && !questsState.chestOpened
                  ? { rotate: [-4, 4, -4, 0] }
                  : undefined
              }
              transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 1.5 }}
              style={{
                backgroundColor: tokens.primary,
                color: tokens.primaryText
              }}
              className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border-2 border-b-[4px] overflow-hidden"
              aria-hidden="true"
            >
              {allQuestsComplete ? (
                (() => {
                  const chestAsset = getApprovedRewardAsset('treasure_chest', gradeUI.grade);
                  return chestAsset ? (
                    <img
                      src={chestAsset.path}
                      alt=""
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <Gift className="w-7 h-7" />
                  );
                })()
              ) : (
                <Lock className="w-6 h-6" />
              )}
            </motion.div>
            <div>
              <h3 className="font-black text-base">
                {questsState.chestOpened
                  ? language === 'sw'
                    ? 'Kasha la Leo Limefunguliwa!'
                    : 'Daily Chest Claimed!'
                  : language === 'sw'
                  ? 'Kasha la Zawadi la Kila Siku'
                  : 'Daily Reward Chest'}
              </h3>
              <p className="text-xs font-bold mt-0.5">
                {questsState.chestReward
                  ? language === 'sw'
                    ? questsState.chestReward.labelSw
                    : questsState.chestReward.labelEn
                  : allQuestsComplete
                  ? language === 'sw'
                    ? 'Umefanya kazi zote 3! Gusa kufungua zawadi yako.'
                    : 'All 3 quests complete! Tap to open Shilingi, a sticker, or an accessory.'
                  : language === 'sw'
                  ? `Bado kazi ${3 - completedCount} kufungua Kasha.`
                  : `Complete ${3 - completedCount} more quest${3 - completedCount === 1 ? '' : 's'} to unlock.`}
              </p>
            </div>
          </div>

          <div className="sm:w-48 shrink-0">
            <ChunkyButton
              grade={gradeUI.grade}
              variant={allQuestsComplete && !questsState.chestOpened ? 'primary' : 'disabled'}
              disabled={!allQuestsComplete || questsState.chestOpened}
              onClick={handleOpenChest}
            >
              {questsState.chestOpened
                ? language === 'sw'
                  ? 'IMEPATIKANA'
                  : 'CLAIMED'
                : language === 'sw'
                ? 'FUNGUA KASHA'
                : 'OPEN CHEST'}
            </ChunkyButton>
          </div>
        </div>

        {openedRewardNotice && (
          <div
            role="status"
            style={{
              backgroundColor: tokens.correctBg,
              borderColor: tokens.correctBorder,
              color: tokens.correctText
            }}
            className="p-3.5 rounded-2xl border-2 text-sm font-extrabold text-center"
          >
            {language === 'sw'
              ? `Hongera! Umepata: ${openedRewardNotice.labelSw}`
              : `Reward unlocked: ${openedRewardNotice.labelEn}`}
          </div>
        )}
      </section>

      {/* 2. Weekly Multi-Day Challenges (Grades 5 & 6 Only) */}
      {weeklyChallenges.length > 0 && (
        <section
          style={{
            backgroundColor: tokens.neutralBg,
            borderColor: tokens.neutralBorder,
            color: tokens.neutralText
          }}
          className="rounded-[22px] border-2 p-5 sm:p-6 space-y-3"
          aria-label={language === 'sw' ? 'Changamoto za Wiki' : 'Weekly Challenges'}
        >
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5" style={{ color: tokens.primary }} aria-hidden="true" />
            <h3 className="text-lg font-black font-display" style={{ color: tokens.cardHeadingText }}>
              {language === 'sw' ? 'Changamoto za Wiki' : 'Weekly Challenges'}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {weeklyChallenges.map(ch => (
              <div
                key={ch.id}
                style={{ borderColor: tokens.neutralBorder }}
                className="p-3.5 rounded-[16px] border-2 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold">
                    {language === 'sw' ? ch.titleSw : ch.titleEn}
                  </span>
                  <span className="text-xs font-black num-lining">+{ch.shilingiReward} Shilingi</span>
                </div>
                <LessonProgressBar
                  progress={Math.round((ch.progress / Math.max(1, ch.target)) * 100)}
                  grade={gradeUI.grade}
                  label={language === 'sw' ? ch.titleSw : ch.titleEn}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Opt-in Weekly Class League (Strictly Grades 5 & 6 + classCode + parentLeagueOptIn) */}
      {(gradeUI.grade === '5' || gradeUI.grade === '6') &&
        (leagueState ? (
          <section
            style={{
              backgroundColor: tokens.neutralBg,
              borderColor: tokens.neutralBorder,
              color: tokens.neutralText
            }}
            className="rounded-[22px] border-2 p-5 sm:p-6 space-y-3"
            aria-label={leagueState.weekLabel}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5" style={{ color: tokens.primary }} aria-hidden="true" />
                <h3 className="text-lg font-black font-display" style={{ color: tokens.cardHeadingText }}>
                  {leagueState.weekLabel}
                </h3>
              </div>
              <span
                className="text-xs font-extrabold px-2.5 py-0.5 rounded-full border"
                style={{
                  backgroundColor: tokens.chipBg,
                  borderColor: tokens.chipBorder,
                  color: tokens.chipText
                }}
              >
                {leagueState.classCode} · Max 20
              </span>
            </div>

            <div className="space-y-2">
              {leagueState.entries.map(entry => (
                <div
                  key={`${entry.rank}-${entry.nickname}`}
                  style={{
                    backgroundColor: entry.isCurrentLearner ? tokens.selectedBg : tokens.neutralBg,
                    borderColor: entry.isCurrentLearner ? tokens.selectedBorder : tokens.neutralBorder,
                    color: entry.isCurrentLearner ? tokens.selectedText : tokens.neutralText
                  }}
                  className="px-3.5 py-2.5 rounded-[14px] border-2 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-sm font-black num-lining">#{entry.rank}</span>
                    <Buddy
                      character={entry.avatarCharacter}
                      emotion="happy"
                      size="sm"
                      ariaLabel={entry.nickname}
                    />
                    <span className="font-extrabold text-sm">{entry.nickname}</span>
                  </div>
                  <span className="text-sm font-black num-lining">{entry.weeklyXp} XP</span>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <div
            style={{
              backgroundColor: tokens.neutralBg,
              borderColor: tokens.neutralBorder,
              color: tokens.cardMutedText
            }}
            className="rounded-[18px] border-2 p-4 text-xs font-bold"
          >
            {language === 'sw'
              ? 'Ligi ya Darasa (Wanafunzi 20) huwashwa tu na mzazi ukiwa na msimbo wa darasa.'
              : 'Private Class League is off. A parent can switch it on inside the Parent Area when you join a school class code.'}
          </div>
        ))}

      {/* 4. Energy Refill & Mistake Review Hub */}
      <PracticeHubView
        student={student}
        onStartPractice={onStartPractice}
        language={language}
      />
    </div>
  );
};
