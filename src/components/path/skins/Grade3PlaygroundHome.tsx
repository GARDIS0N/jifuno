import React from 'react';
import { motion } from 'motion/react';
import { StudentProfile } from '../../../types/cbe.js';
import { CurriculumSubject, CurriculumQuest } from '../../../data/curriculum/index.js';
import { Kasuku } from '../../mascot/Kasuku.js';
import { SubjectIcon } from '../../illustrations/SubjectIcons.js';
import { JIFUNO_BADGES, GameBadge, HUDStar } from '../../illustrations/GameBadges.js';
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

export const Grade3PlaygroundHome: React.FC<Props> = ({
  student,
  subjects,
  activeSubject,
  nextQuest,
  onSelectSubject,
  onStartQuest,
  language = 'en'
}) => {
  const reducedMotion = useReducedMotionPreference();
  const tapAnim = getTapAnimation('3', reducedMotion);
  const name = (student as any).name || student.fullName || 'Mwanafunzi';

  // Tile palette for Grade 3 activity tiles
  const TILE_COLORS = ['#FF9FA3', '#3CCFA4', '#FFA24D', '#8F8CFF', '#FF5A6E'];

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 text-left py-2 px-3 sm:px-0">
      {/* 1. Mascot Greeting & Header Card */}
      <div className="flex items-center justify-between gap-3 p-4 sm:p-5 rounded-[28px] bg-white border-2 border-[#6C5CE7]/20 shadow-md">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-[#6C5CE7] bg-[#6C5CE7]/10 px-2.5 py-0.5 rounded-full">
              Grade 3 Explorer
            </span>
            <div className="flex items-center gap-1 bg-[#FFC93C]/20 border border-[#FFC93C] px-2 py-0.5 rounded-full text-xs font-black text-[#1A1A2E]">
              <HUDStar size={14} />
              <span>{student.xp || 150} XP</span>
            </div>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#1A1A2E] tracking-tight" style={{ fontFamily: "'Fredoka', cursive, sans-serif" }}>
            Habari, {name}! 🦜
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-[#595775]">
            {language === 'sw' ? 'Uko tayari kucheza na kujifunza leo?' : 'Ready to play and learn today?'}
          </p>
        </div>

        {/* Mascot Kasuku with Mood Cheering */}
        <Kasuku mood="happy" size={88} className="shrink-0 -my-2" />
      </div>

      {/* 2. Large "Continue" Card featuring Mascot */}
      {nextQuest && (
        <motion.div
          whileHover={reducedMotion ? {} : { scale: 1.01 }}
          className="w-full p-5 sm:p-6 rounded-[28px] bg-gradient-to-br from-[#FFF2E5] to-[#FFFFFF] border-3 border-[#FFA24D] shadow-lg space-y-4"
        >
          <div className="flex items-center justify-between">
            <span
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-black uppercase text-[#1A1A2E] shadow-sm"
              style={{ backgroundColor: activeSubject?.id?.includes('kisw') ? '#3CCFA4' : '#FFA24D' }}
            >
              <SubjectIcon subject={activeSubject?.id || 'math'} grade="3" size={16} />
              <span>{language === 'sw' ? activeSubject?.title?.sw || activeSubject?.title?.en : activeSubject?.title?.en}</span>
            </span>

            <span className="text-xs font-black text-[#6C5CE7] bg-white px-3 py-1 rounded-full border border-[#6C5CE7]/30 shadow-xs">
              ⚡ {language === 'sw' ? 'Somo Linalofuata' : 'Next Up'}
            </span>
          </div>

          <div>
            <h2 className="text-xl sm:text-2xl font-black text-[#1A1A2E] leading-tight" style={{ fontFamily: "'Fredoka', cursive, sans-serif" }}>
              {language === 'sw' ? (nextQuest.title as any)?.sw || nextQuest.title : (nextQuest.title as any)?.en || nextQuest.title}
            </h2>
            <p className="text-xs text-[#595775] font-bold mt-1">
              {language === 'sw' ? 'Tuzo: +20 XP • Nyota 3' : 'Reward: +20 XP • 3 Stars'}
            </p>
          </div>

          {/* Big Candy Action Button (min 56px height) */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onStartQuest(nextQuest.id);
            }}
            className="w-full py-4 px-6 rounded-full bg-gradient-to-r from-[#2DBE6C] via-[#3CCFA4] to-[#2DBE6C] text-[#1A1A2E] font-black text-lg shadow-lg shadow-[#2DBE6C]/30 hover:brightness-105 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-3 min-h-[56px]"
            style={{ fontFamily: "'Fredoka', cursive, sans-serif" }}
          >
            <span className="text-2xl">▶</span>
            <span>{language === 'sw' ? 'CHEZA SASA' : 'PLAY NOW'}</span>
            <span className="text-xl">➔</span>
          </button>
        </motion.div>
      )}

      {/* 3. Two-Column Grid of VERY Large Pill-Shaped Subject Tiles */}
      <div className="space-y-2">
        <h3 className="text-base font-black text-[#1A1A2E] tracking-tight px-1" style={{ fontFamily: "'Fredoka', cursive, sans-serif" }}>
          {language === 'sw' ? 'Chagua Somo la Kucheza' : 'Pick a Subject to Play'}
        </h3>

        <div className="grid grid-cols-2 gap-3.5">
          {subjects.map((subj, idx) => {
            const isSelected = subj.id === activeSubject?.id;
            const isKisw = subj.id.toLowerCase().includes('kisw');
            // Kiswahili MUST be on the teal tile (#3CCFA4)
            const tileBg = isKisw ? '#3CCFA4' : TILE_COLORS[idx % TILE_COLORS.length];
            const entrance = getTileEntrance(idx, '3', reducedMotion);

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
                className={`p-4 rounded-[32px] text-left transition-all cursor-pointer flex flex-col justify-between min-h-[110px] relative overflow-hidden shadow-md ${
                  isSelected ? 'ring-4 ring-[#6C5CE7] ring-offset-2 scale-[1.02]' : 'hover:scale-[1.02]'
                }`}
                style={{
                  backgroundColor: tileBg,
                  color: '#1A1A2E' // Strict rule 6: dark text on bright tiles
                }}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="w-12 h-12 rounded-full bg-white/80 shadow-sm flex items-center justify-center">
                    <SubjectIcon subject={subj.id} grade="3" size={26} />
                  </div>
                  {isSelected && (
                    <span className="text-xs bg-white text-[#1A1A2E] font-black px-2 py-0.5 rounded-full shadow-xs">
                      ✓
                    </span>
                  )}
                </div>

                <div className="mt-2">
                  <span className="text-sm sm:text-base font-black tracking-tight leading-tight block truncate text-[#1A1A2E]" style={{ fontFamily: "'Fredoka', cursive, sans-serif" }}>
                    {language === 'sw' ? subj.title?.sw || subj.title?.en : subj.title?.en}
                  </span>
                  <span className="text-[11px] font-bold text-[#1A1A2E]/80">
                    {subj.strands?.length || 1} {language === 'sw' ? 'Mada' : 'Units'}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* 4. "My Badges" Row on Home */}
      <div className="p-4 sm:p-5 rounded-[28px] bg-white border border-[#F0DEC8] shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-lg">🏅</span>
            <h3 className="text-sm font-black text-[#1A1A2E]" style={{ fontFamily: "'Fredoka', cursive, sans-serif" }}>
              {language === 'sw' ? 'Nishani Zangu' : 'My Badges'}
            </h3>
          </div>
          <span className="text-xs font-bold text-[#6C5CE7]">
            {JIFUNO_BADGES.length} Total
          </span>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto pb-1 scrollbar-none">
          {JIFUNO_BADGES.map(badge => (
            <div key={badge.id} className="flex flex-col items-center gap-1 shrink-0 text-center">
              <GameBadge badgeId={badge.id} size={50} />
              <span className="text-[10px] font-black text-[#1A1A2E] max-w-[64px] truncate" style={{ fontFamily: "'Fredoka', cursive, sans-serif" }}>
                {language === 'sw' ? badge.nameSw : badge.nameEn}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
