import React from 'react';
import { motion } from 'motion/react';
import { StudentProfile } from '../../../types/cbe.js';
import { CurriculumSubject, CurriculumQuest } from '../../../data/curriculum/index.js';
import { KenyanAvatar } from '../../illustrations/KenyanAvatars.js';
import { SubjectIcon } from '../../illustrations/SubjectIcons.js';
import { HUDCoin, HUDHeart } from '../../illustrations/GameBadges.js';
import { StreakFlame } from '../../common/StreakFlame.js';
import { useReducedMotionPreference } from '../../../utils/motion.js';
import { getTapAnimation, getTileEntrance } from '../../../motion/motionPresets.js';
import { sound } from '../../../utils/soundEffects.js';

interface Props {
  student: StudentProfile;
  subjects: CurriculumSubject[];
  activeSubject: CurriculumSubject;
  nextQuest: CurriculumQuest | null;
  onSelectSubject: (id: string) => void;
  onStartQuest: (id: string) => void;
  language?: 'en' | 'sw';
}

export const Grade5ArcadeHome: React.FC<Props> = ({
  student,
  subjects,
  activeSubject,
  nextQuest,
  onSelectSubject,
  onStartQuest,
  language = 'en'
}) => {
  const reducedMotion = useReducedMotionPreference();
  const tapAnim = getTapAnimation('5', reducedMotion);
  const name = (student as any).name || student.fullName || 'PLAYER 1';
  const playerLevel = Math.max(1, Math.floor((student.xp || 100) / 100));

  // Grade 5 arcade tile palette
  const G5_TILES = ['#E9442F', '#F5C437', '#6CC1E8', '#8F8CFF', '#3CCFA4'];

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 text-left py-2 px-3 sm:px-0">
      {/* 1. Arcade HUD Header: Player Avatar with LV badge, XP Bar, Coin Counter, Streak Flame */}
      <div className="p-4 sm:p-5 rounded-[16px] bg-[#FFFFFF] border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <KenyanAvatar avatarId={student.avatar || (student as any).avatarId || 'amina'} size={54} grade="5" level={playerLevel} />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base sm:text-lg font-black tracking-tight text-[#1A1A1A] uppercase" style={{ fontFamily: "'Lilita One', cursive, sans-serif" }}>
                  {name}
                </span>
                <span className="px-1.5 py-0.2 bg-[#F5C437] text-[#1A1A1A] font-black text-[10px] rounded border border-[#0D0D0D]">
                  LV.{playerLevel}
                </span>
              </div>
              <p className="text-[11px] font-bold text-[#4D4D4D]">
                {student.xp || 150} / {playerLevel * 100 + 100} XP
              </p>
            </div>
          </div>

          {/* Quick HUD Stats */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 px-2.5 py-1 bg-[#FFF9E6] border-2 border-[#0D0D0D] rounded-xl shadow-[2px_2px_0_#0D0D0D] text-xs font-black text-[#1A1A1A]">
              <HUDCoin size={15} />
              <span>{student.coins || 25}</span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1 bg-[#FFF0F2] border-2 border-[#0D0D0D] rounded-xl shadow-[2px_2px_0_#0D0D0D] text-xs font-black text-[#1A1A1A]">
              <HUDHeart grade="5" size={15} />
              <span>{student.hearts}/{student.maxHearts}</span>
            </div>
            <div className="flex items-center gap-1 px-2 py-1 bg-[#FEF3EB] border-2 border-[#0D0D0D] rounded-xl shadow-[2px_2px_0_#0D0D0D]">
              <StreakFlame streakDays={student.streakDays} />
            </div>
          </div>
        </div>

        {/* Thick Arcade XP Bar */}
        <div className="w-full bg-[#EAE1D5] rounded-full h-3 border-2 border-[#0D0D0D] overflow-hidden p-0.5">
          <div
            className="bg-[#1FA843] h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, ((student.xp || 150) % 100))}%` }}
          />
        </div>
      </div>

      {/* 2. Daily Challenge / Mini-Leaderboard Strip */}
      <div className="p-3 rounded-[14px] bg-[#6CC1E8] border-[3px] border-[#0D0D0D] shadow-[3px_3px_0_#0D0D0D] flex items-center justify-between text-[#1A1A1A]">
        <div className="flex items-center gap-2">
          <span className="text-xl">🏆</span>
          <div>
            <span className="text-xs font-black uppercase tracking-wider block" style={{ fontFamily: "'Lilita One', cursive, sans-serif" }}>
              Daily Sprint Challenge
            </span>
            <span className="text-[11px] font-bold opacity-90">
              Rank #3 in Nairobi Division • +50 Bonus XP
            </span>
          </div>
        </div>
        <span className="px-2.5 py-1 bg-white text-[#1A1A1A] font-black text-xs rounded-lg border border-[#0D0D0D]">
          ACTIVE
        </span>
      </div>

      {/* 3. "Today's Mission" Card with Chunky Outlines */}
      {nextQuest && (
        <div className="p-5 rounded-[16px] bg-[#FFFFFF] border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] space-y-4">
          <div className="flex items-center justify-between">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-black uppercase text-[#1A1A1A] border-2 border-[#0D0D0D]"
              style={{ backgroundColor: activeSubject?.id?.includes('kisw') ? '#3CCFA4' : '#F5C437' }}
            >
              <SubjectIcon subject={activeSubject?.id || 'math'} grade="5" size={16} />
              <span>{language === 'sw' ? activeSubject?.title?.sw || activeSubject?.title?.en : activeSubject?.title?.en}</span>
            </span>

            <span className="text-xs font-black text-[#E9442F] uppercase tracking-wider">
              🔥 PRIORITY QUEST
            </span>
          </div>

          <div>
            <h2 className="text-xl sm:text-2xl font-black text-[#1A1A1A] leading-tight" style={{ fontFamily: "'Lilita One', cursive, sans-serif" }}>
              {language === 'sw' ? (nextQuest.title as any)?.sw || nextQuest.title : (nextQuest.title as any)?.en || nextQuest.title}
            </h2>
            <p className="text-xs text-[#4D4D4D] font-bold mt-1">
              Objective: 5 Correct Answers in under 3 mins
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onStartQuest(nextQuest.id);
            }}
            className="w-full py-4 px-6 rounded-[14px] bg-[#1FA843] hover:bg-[#199238] active:translate-y-1 active:shadow-none text-white font-black text-lg border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] transition-all cursor-pointer flex items-center justify-center gap-3 min-h-[56px]"
            style={{ fontFamily: "'Lilita One', cursive, sans-serif" }}
          >
            <span>START MISSION</span>
            <span className="text-xl">➔</span>
          </button>
        </div>
      )}

      {/* 4. Large NOTCHED-EDGE Subject Tiles with Bold Chunky Outlines */}
      <div className="space-y-2">
        <h3 className="text-sm font-black text-[#1A1A1A] uppercase tracking-wider px-1" style={{ fontFamily: "'Lilita One', cursive, sans-serif" }}>
          Select Battle Arena
        </h3>

        <div className="grid grid-cols-2 gap-3.5">
          {subjects.map((subj, idx) => {
            const isSelected = subj.id === activeSubject?.id;
            const isKisw = subj.id.toLowerCase().includes('kisw');
            const tileBg = isKisw ? '#3CCFA4' : G5_TILES[idx % G5_TILES.length];
            const entrance = getTileEntrance(idx, '5', reducedMotion);

            return (
              <motion.button
                key={subj.id}
                type="button"
                {...entrance}
                {...tapAnim}
                onClick={() => {
                  sound.playClick();
                  onSelectSubject(subj.id);
                }}
                className={`p-4 text-left transition-all cursor-pointer flex flex-col justify-between min-h-[110px] relative border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] active:translate-y-1 active:shadow-[1px_1px_0_#0D0D0D] ${
                  isSelected ? 'scale-[1.02] ring-3 ring-[#0D0D0D]' : ''
                }`}
                style={{
                  backgroundColor: tileBg,
                  borderRadius: '16px',
                  clipPath: 'polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px))',
                  color: '#1A1A1A' // Rule 6: dark text on bright tiles
                }}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="w-10 h-10 rounded-lg bg-white/90 border-2 border-[#0D0D0D] flex items-center justify-center">
                    <SubjectIcon subject={subj.id} grade="5" size={22} />
                  </div>
                  {isSelected && (
                    <span className="text-[10px] bg-[#0D0D0D] text-white font-black px-1.5 py-0.5 rounded">
                      READY
                    </span>
                  )}
                </div>

                <div className="mt-2">
                  <span className="text-sm font-black tracking-tight uppercase leading-tight block truncate text-[#1A1A1A]" style={{ fontFamily: "'Lilita One', cursive, sans-serif" }}>
                    {language === 'sw' ? subj.title?.sw || subj.title?.en : subj.title?.en}
                  </span>
                  <span className="text-[10px] font-black uppercase text-[#1A1A1A]/80">
                    STAGE {idx + 1}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
