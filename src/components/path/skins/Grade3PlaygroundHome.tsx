import React from 'react';
import { motion } from 'motion/react';
import { StudentProfile } from '../../../types/cbe.js';
import { CurriculumSubject, CurriculumQuest } from '../../../data/curriculum/index.js';
import { Kasuku } from '../../mascot/Kasuku.js';
import { SubjectIcon } from '../../illustrations/SubjectIcons.js';
import { JIFUNO_BADGES, GameBadge, HUDStar } from '../../illustrations/GameBadges.js';
import { StreakFlame } from '../../common/StreakFlame.js';
import { useReducedMotionPreference } from '../../../utils/motion.js';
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

/**
 * Grade 3 Playground Home
 * Personality: The most joyful, vivid, playful experience.
 * DEEP, SATURATED colors. Nothing pale or washed out.
 * 
 * Features:
 * - Deep purple header band with "Habari, {name}!", avatar, yellow star counter chip with sparkle loop
 * - Streak flame badge with pulse & "+1"
 * - Hero "Continue learning" card in deep purple gradient with yellow progress bar & Kasuku (120px peeking)
 * - 2-column grid of very large pill tiles (min height 150px) with big cute filled icons & ±1.5deg tilt
 * - Dark text (#1A1A2E) on all five saturated tiles
 * - My Badges row
 * - Max 5 slow background floating shapes
 */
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
  const name = (student as any).name || student.fullName || 'Mwanafunzi';

  // Approved Deep, Saturated Grade 3 Activity Tiles
  // Tile 1 #FF6B8A (pink), Tile 2 #17B890 (teal, Kiswahili always), Tile 3 #FF8A1F (orange), Tile 4 #7B79FF (periwinkle), Tile 5 #FF4D6A (coral)
  const TILE_PALETTE = ['#FF3D81', '#00C2A0', '#FF8A00', '#9B7BFF', '#FF4B4B'];

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5 text-left py-1 px-3 sm:px-0 relative overflow-hidden">
      {/* Background Floating Playful Shapes (Max 5, slow ambient) */}
      {!reducedMotion && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
          <motion.div
            animate={{ y: [0, -18, 0], rotate: [0, 45, 0] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-4 right-6 w-10 h-10 rounded-full bg-[#FF8A00]/20"
          />
          <motion.div
            animate={{ y: [0, 14, 0], rotate: [0, -30, 0] }}
            transition={{ duration: 8.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-44 left-2 w-8 h-8 rounded-xl bg-[#00C2A0]/20"
          />
          <motion.div
            animate={{ y: [0, -20, 0], scale: [1, 1.1, 1] }}
            transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-96 right-4 w-12 h-12 rounded-full bg-[#FF3D81]/20"
          />
          <motion.div
            animate={{ y: [0, 16, 0], rotate: [0, 60, 0] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute bottom-20 left-6 w-9 h-9 rounded-2xl bg-[#9B7BFF]/20"
          />
          <motion.div
            animate={{ y: [0, -12, 0], scale: [1, 1.15, 1] }}
            transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute bottom-4 right-16 w-7 h-7 rounded-full bg-[#FFB800]/25"
          />
        </div>
      )}

      {/* 1. Deep Purple Header Band (solid #5B2EFF, no gradient) */}
      <div className="relative z-10 p-4 sm:p-5 rounded-[28px] bg-[#5B2EFF] border-2 border-b-[5px] border-[#3A14C9] text-white space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Greeting & Avatar */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-12 h-12 rounded-full bg-[#FFB800] p-1 shrink-0 flex items-center justify-center text-2xl border-2 border-white">
              🦜
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-black uppercase tracking-wider text-[#FFB800]">
                Grade 3 Champion
              </div>
              <h1
                className="text-xl sm:text-3xl font-black text-white tracking-tight leading-tight break-words"
                style={{ fontFamily: "'Fredoka', 'Baloo 2', cursive, sans-serif" }}
              >
                Habari, {name}!
              </h1>
            </div>
          </div>

          {/* Star Counter Chip with Sparkle Loop + Streak Flame on Dark Chip #2A0F8F */}
          <div className="flex items-center gap-2">
            {/* Dark Chip #2A0F8F with Yellow Star */}
            <motion.div
              whileHover={{ scale: 1.05 }}
              animate={reducedMotion ? {} : { scale: [1, 1.04, 1] }}
              transition={{ duration: 2.4, repeat: Infinity }}
              className="flex items-center gap-1.5 bg-[#2A0F8F] text-[#FFB800] px-3 py-1.5 rounded-full font-black text-sm shadow-md border border-[#3A14C9]"
            >
              <HUDStar size={18} />
              <span>{student.xp || 150}</span>
              <span className="text-xs">⭐</span>
            </motion.div>

            {/* Streak Flame Badge on Dark Chip */}
            <div className="flex items-center gap-1 bg-[#2A0F8F] px-2.5 py-1.5 rounded-full border border-[#3A14C9] text-white font-black text-xs">
              <StreakFlame streakDays={student.streakDays || 3} />
              <span className="text-[#FFB800] text-[10px] bg-[#1A1A2E] px-1 rounded-sm">+1</span>
            </div>
          </div>
        </div>

        <p className="text-xs sm:text-sm font-semibold text-white">
          {language === 'sw'
            ? 'Uko tayari kucheza na kujifunza leo?'
            : 'Ready to play and learn today? Choose a quest below!'}
        </p>
      </div>

      {/* 2. Hero "Continue Learning" Card featuring Kasuku Peeking (120px) */}
      {nextQuest && (
        <div className="relative z-10 pt-10">
          {/* Kasuku (120px) Peeking over the Card Edge */}
          <div className="absolute top-0 right-6 z-20 pointer-events-none">
            <Kasuku mood="happy" size={120} peeking={true} />
          </div>

          <motion.div
            whileHover={reducedMotion ? {} : { scale: 1.008 }}
            className="w-full p-5 sm:p-6 rounded-[28px] bg-gradient-to-br from-[#5B2EFF] to-[#3A14C9] text-white shadow-[0_6px_0_rgba(0,0,0,0.18)] space-y-4 relative z-10"
          >
            <div className="flex items-center justify-between pr-28">
              <span
                className="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-black uppercase text-[#1A1A2E] shadow-sm"
                style={{
                  backgroundColor: activeSubject?.id?.toLowerCase().includes('kisw')
                    ? '#00C2A0'
                    : '#FFB800'
                }}
              >
                <SubjectIcon subject={activeSubject?.id || 'math'} grade="3" size={16} />
                <span>
                  {language === 'sw'
                    ? activeSubject?.title?.sw || activeSubject?.title?.en
                    : activeSubject?.title?.en}
                </span>
              </span>

              <span className="text-xs font-black text-[#FFB800] bg-[#2A0F8F] px-2.5 py-0.5 rounded-full border border-[#FFB800]/40">
                ⚡ {language === 'sw' ? 'Somo Linalofuata' : 'Next Up'}
              </span>
            </div>

            <div className="pr-16">
              <h2
                className="text-xl sm:text-2xl font-black text-white leading-tight"
                style={{ fontFamily: "'Fredoka', 'Baloo 2', cursive, sans-serif" }}
              >
                {language === 'sw'
                  ? (nextQuest.title as any)?.sw || nextQuest.title
                  : (nextQuest.title as any)?.en || nextQuest.title}
              </h2>
              <p className="text-xs text-[#FFD84D] font-bold mt-1">
                {language === 'sw' ? 'Tuzo: +20 XP • Nyota 3' : 'Reward: +20 XP • 3 Stars'}
              </p>
            </div>

            {/* Bright Yellow Progress Bar (#FFB800) */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-black text-white">
                <span>Maendeleo (Progress)</span>
                <span>65%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-[#3A14C9] overflow-hidden p-0.5">
                <div
                  className="h-full rounded-full bg-[#FFB800] shadow-sm transition-all"
                  style={{ width: '65%' }}
                />
              </div>
            </div>

            {/* Big Action Pill Button (Min 56px height, white on primary-dark or yellow on error) */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onStartQuest(nextQuest.id);
              }}
              className="w-full py-4 px-6 rounded-full bg-[#FFB800] hover:bg-[#FFA500] text-[#1A1A2E] font-black text-lg shadow-[0_5px_0_#B87B00] active:translate-y-1 active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-3 min-h-[56px]"
              style={{ fontFamily: "'Fredoka', 'Baloo 2', cursive, sans-serif" }}
            >
              <span className="text-2xl">▶</span>
              <span>{language === 'sw' ? 'CHEZA SASA' : 'PLAY NOW'}</span>
              <span className="text-xl">➔</span>
            </button>
          </motion.div>
        </div>
      )}

      {/* 3. Two-Column Grid of VERY Large Pill-Shaped Subject Tiles (Min height 150px, ±1.5deg tilt) */}
      <div className="space-y-3 relative z-10 pt-2">
        <div className="flex items-center justify-between px-1">
          <h3
            className="text-lg font-black text-[#1A1A2E] tracking-tight"
            style={{ fontFamily: "'Fredoka', 'Baloo 2', cursive, sans-serif" }}
          >
            {language === 'sw' ? 'Chagua Somo la Kucheza' : 'Pick a Subject to Play'}
          </h3>
          <span className="text-xs font-black text-white bg-[#5B2EFF] px-2.5 py-0.5 rounded-full shadow-sm">
            {subjects.length} Masomo
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {subjects.map((subj, idx) => {
            const isSelected = subj.id === activeSubject?.id;
            const isKisw = subj.id.toLowerCase().includes('kisw');

            // Strict Rule: Kiswahili is ALWAYS Teal (#00C2A0 in Grade 3)
            const tileBg = isKisw ? '#00C2A0' : TILE_PALETTE[idx % TILE_PALETTE.length];

            // Alternating ±1.5deg tilt that straightens on press/hover
            const tiltDegree = idx % 2 === 0 ? -1.5 : 1.5;

            return (
              <motion.button
                key={subj.id}
                type="button"
                whileHover={reducedMotion ? {} : { rotate: 0, scale: 1.02 }}
                whileTap={reducedMotion ? {} : { scale: 0.97, rotate: 0 }}
                onClick={() => {
                  sound.playClick();
                  onSelectSubject(subj.id);
                }}
                className={`p-4 rounded-[32px] text-left transition-all cursor-pointer flex flex-col justify-between min-h-[150px] relative overflow-hidden shadow-[0_6px_0_rgba(0,0,0,0.14)] ${
                  isSelected ? 'ring-4 ring-[#5B2EFF] ring-offset-2 scale-[1.02]' : ''
                }`}
                style={{
                  backgroundColor: tileBg,
                  color: '#1A1A2E', // Mandatory WCAG AA: dark text on all tiles
                  transform: reducedMotion ? 'none' : `rotate(${tiltDegree}deg)`
                }}
              >
                {/* Top Row: Icon Bubble + Completion Checkmark */}
                <div className="flex items-center justify-between w-full">
                  <div className="w-14 h-14 rounded-full bg-white shadow-md flex items-center justify-center shrink-0 border border-black/10">
                    <SubjectIcon subject={subj.id} grade="3" size={32} />
                  </div>

                  {isSelected ? (
                    <span className="w-7 h-7 rounded-full bg-[#1A1A2E] text-white flex items-center justify-center font-black text-xs shadow-sm">
                      ✓
                    </span>
                  ) : (
                    <div className="w-7 h-7 rounded-full border-2 border-[#1A1A2E]/25 flex items-center justify-center text-[10px] font-black text-[#1A1A2E]">
                      ★
                    </div>
                  )}
                </div>

                {/* Bottom Row: Tile Label (18px/700 font-bold) */}
                <div className="mt-3">
                  <span
                    className="text-[17px] sm:text-[18px] font-black tracking-tight leading-tight block text-[#1A1A2E] line-clamp-2"
                    style={{ fontFamily: "'Fredoka', 'Baloo 2', cursive, sans-serif" }}
                  >
                    {language === 'sw' ? subj.title?.sw || subj.title?.en : subj.title?.en}
                  </span>
                  <span className="text-xs font-bold text-[#3D3D5C] mt-0.5 block">
                    {subj.strands?.length || 1} {language === 'sw' ? 'Mada (Units)' : 'Units'}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* 4. "My Badges" Row on Home */}
      <div className="p-4 sm:p-5 rounded-[28px] bg-white border border-[#FFC21A] shadow-[0_4px_0_rgba(0,0,0,0.08)] space-y-3 relative z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🏅</span>
            <h3
              className="text-base font-black text-[#1A1A2E]"
              style={{ fontFamily: "'Fredoka', 'Baloo 2', cursive, sans-serif" }}
            >
              {language === 'sw' ? 'Nishani Zangu' : 'My Badges'}
            </h3>
          </div>
          <span className="text-xs font-black text-white bg-[#5B2EFF] px-2.5 py-0.5 rounded-full shadow-sm">
            {JIFUNO_BADGES.length} Total
          </span>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto pb-1 scrollbar-none">
          {JIFUNO_BADGES.map(badge => (
            <motion.div
              key={badge.id}
              whileHover={{ scale: 1.08 }}
              className="flex flex-col items-center gap-1.5 shrink-0 text-center cursor-pointer p-1"
            >
              <div className="drop-shadow-md">
                <GameBadge badgeId={badge.id} size={52} />
              </div>
              <span
                className="text-[11px] font-black text-[#1A1A2E] max-w-[68px] truncate"
                style={{ fontFamily: "'Fredoka', 'Baloo 2', cursive, sans-serif" }}
              >
                {language === 'sw' ? badge.nameSw : badge.nameEn}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};
