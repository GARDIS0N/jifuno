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

interface LeaderboardEntry {
  rank: number;
  avatarId: string;
  name: string;
  xp: number;
  badge: string;
}

const SAMPLE_LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, avatarId: 'kip', name: 'Kip', xp: 480, badge: '🥇' },
  { rank: 2, avatarId: 'wanjiku', name: 'Wanjiku', xp: 420, badge: '🥈' },
  { rank: 3, avatarId: 'amina', name: 'You', xp: 350, badge: '🥉' },
];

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

  // Grade 5 arcade tile palette (vivid arcade night):
  // Tile 1: Red, Tile 2: Yellow, Tile 3: Sky Blue, Tile 4: Purple, Tile 5: Teal (Kiswahili always)
  const G5_TILES = [
    { bg: 'var(--tile-1)', name: 'red', needsChip: true },
    { bg: 'var(--tile-2)', name: 'yellow', needsChip: false },
    { bg: 'var(--tile-3)', name: 'blue', needsChip: false },
    { bg: 'var(--tile-4)', name: 'purple', needsChip: true },
    { bg: 'var(--tile-5)', name: 'teal', needsChip: false }
  ];

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 text-left py-2 px-3 sm:px-0">
      {/* 1. BLACK HUD HEADER (Arcade Console Style) */}
      <div className="p-4 sm:p-5 rounded-[16px] bg-[var(--color-secondary)] border-[3px] border-[var(--color-secondary)] shadow-[5px_5px_0_var(--color-secondary)] text-white space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          {/* Avatar + Level Badge (Min 64px) */}
          <div className="flex items-center gap-3">
            <KenyanAvatar
              avatarId={student.avatar || (student as any).avatarId || 'amina'}
              size={64}
              grade="5"
              level={playerLevel}
            />
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="text-lg sm:text-xl font-black tracking-wider text-white uppercase"
                  style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
                >
                  {name}
                </span>
                <span className="px-2 py-0.5 bg-reward text-[var(--color-secondary)] font-black text-xs rounded-[6px] border-2 border-[var(--color-secondary)] shadow-[1px_1px_0_var(--color-secondary)] leading-none">
                  LV {playerLevel}
                </span>
              </div>
              <p className="text-xs font-bold text-white/90 mt-0.5">
                {student.xp || 150} / {playerLevel * 100 + 100} XP
              </p>
            </div>
          </div>

          {/* Quick HUD Counters */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Coin Counter */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-arcade-gold border-2 border-[var(--color-secondary)] rounded-xl shadow-[2px_2px_0_var(--color-secondary)] text-xs font-black text-foreground">
              <HUDCoin size={16} />
              <span>{student.coins || 25}</span>
            </div>

            {/* Pixel Hearts */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-card border-2 border-[var(--color-secondary)] rounded-xl shadow-[2px_2px_0_var(--color-secondary)] text-xs font-black text-foreground">
              <HUDHeart grade="5" size={16} filled={true} />
              <span>{student.hearts}/{student.maxHearts}</span>
            </div>

            {/* Streak Flame */}
            <div className="flex items-center gap-1 px-2.5 py-1 bg-secondary border-2 border-arcade-gold rounded-xl shadow-[2px_2px_0_var(--color-secondary)]">
              <StreakFlame streakDays={student.streakDays} />
            </div>
          </div>
        </div>

        {/* Striped Yellow XP Bar with Black Outline */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-black uppercase text-arcade-gold px-0.5">
            <span>EXP PROGRESS</span>
            <span>{Math.min(100, ((student.xp || 150) % 100))}%</span>
          </div>
          <div className="w-full bg-secondary rounded-[10px] h-4 border-2 border-[var(--color-secondary)] overflow-hidden p-0.5 shadow-inner">
            <div
              className="h-full rounded-[6px] border border-[var(--color-secondary)] transition-all duration-500"
              style={{
                width: `${Math.max(5, Math.min(100, ((student.xp || 150) % 100)))}%`,
                backgroundColor: 'var(--arcade-gold)',
                backgroundImage: 'repeating-linear-gradient(45deg, var(--arcade-gold), var(--arcade-gold) 10px, var(--arcade-gold-dark) 10px, var(--arcade-gold-dark) 20px)'
              }}
            />
          </div>
        </div>
      </div>

      {/* 2. TODAY'S MISSION CARD (Bold Yellow with Black Outline and Big Red PLAY Button) */}
      {nextQuest && (
        <div className="p-5 sm:p-6 rounded-[16px] bg-reward border-[3px] border-[var(--color-secondary)] shadow-[5px_5px_0_var(--color-secondary)] space-y-4 text-foreground">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[8px] text-xs font-black uppercase text-foreground bg-white border-2 border-[var(--color-secondary)] shadow-[1px_1px_0_var(--color-secondary)]">
              <SubjectIcon subject={activeSubject?.id || 'math'} grade="5" size={16} />
              <span>{language === 'sw' ? activeSubject?.title?.sw || activeSubject?.title?.en : activeSubject?.title?.en}</span>
            </span>

            <span className="px-2.5 py-1 bg-accent text-white text-[11px] font-black uppercase tracking-wider rounded-[6px] border-2 border-[var(--color-secondary)] shadow-[1px_1px_0_var(--color-secondary)]">
              ⚡ TODAY'S MISSION
            </span>
          </div>

          <div>
            <h2
              className="text-2xl sm:text-3xl font-black text-foreground uppercase tracking-wide leading-tight"
              style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
            >
              {language === 'sw' ? (nextQuest.title as any)?.sw || nextQuest.title : (nextQuest.title as any)?.en || nextQuest.title}
            </h2>
            <p className="text-xs sm:text-sm text-foreground font-bold mt-1">
              Clear 5 objectives to level up & unlock the daily bonus chest!
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onStartQuest(nextQuest.id);
            }}
            className="w-full py-4 px-6 rounded-[14px] bg-[var(--color-secondary)] hover:bg-surface active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0_var(--color-secondary)] text-reward font-black text-xl border-[3px] border-[var(--color-secondary)] shadow-[5px_5px_0_var(--color-secondary)] transition-all cursor-pointer flex items-center justify-center gap-3 min-h-[58px]"
            style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
          >
            <span className="text-2xl">▶</span>
            <span>{language === 'sw' ? 'CHEZA SASA' : 'PLAY'}</span>
            <span className="text-xl">➔</span>
          </button>
        </div>
      )}

      {/* 3. DAILY CHALLENGE BANNER */}
      <div className="p-4 rounded-[14px] bg-tile-3 border-[3px] border-[var(--color-secondary)] shadow-[5px_5px_0_var(--color-secondary)] flex items-center justify-between text-foreground">
        <div className="flex items-center gap-3">
          <span className="text-2xl">⚡</span>
          <div>
            <span
              className="text-sm font-black uppercase tracking-wider block"
              style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
            >
              SPEEDRUN CHALLENGE: 3 STREAK
            </span>
            <span className="text-xs font-bold text-foreground">
              Complete any 2 quests today to earn +50 Bonus XP & 5 Coins!
            </span>
          </div>
        </div>
        <span className="px-3 py-1 bg-reward text-foreground font-black text-xs rounded-lg border-2 border-[var(--color-secondary)] shadow-[1px_1px_0_var(--color-secondary)] shrink-0">
          ACTIVE
        </span>
      </div>

      {/* 4. LARGE NOTCHED-EDGE SUBJECT TILES (Clip-Path Corners) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3
            className="text-base sm:text-lg font-black text-white uppercase tracking-wider"
            style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
          >
            SELECT BATTLE ARENA
          </h3>
          <span className="text-xs font-black uppercase text-reward bg-surface px-2.5 py-0.5 rounded-md border border-[var(--color-secondary)]">
            {subjects.length} ARENAS
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
          {subjects.map((subj, idx) => {
            const isSelected = subj.id === activeSubject?.id;
            const isKisw = subj.id.toLowerCase().includes('kisw');

            // Force Kiswahili to Teal (--tile-5)
            const tileConfig = isKisw
              ? { bg: 'var(--tile-5)', name: 'teal', needsChip: false }
              : G5_TILES[idx % G5_TILES.length];

            const entrance = getTileEntrance(idx, '5', reducedMotion);
            const title = language === 'sw' ? subj.title?.sw || subj.title?.en : subj.title?.en;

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
                className={`p-4 text-left transition-all cursor-pointer flex flex-col justify-between min-h-[135px] relative border-[3px] border-[var(--color-secondary)] shadow-[5px_5px_0_var(--color-secondary)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0_var(--color-secondary)] ${
                  isSelected ? 'ring-4 ring-[var(--color-secondary)] scale-[1.02]' : ''
                }`}
                style={{
                  backgroundColor: tileConfig.bg,
                  borderRadius: '14px',
                  clipPath: 'polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%, 0 calc(100% - 16px))',
                  color: 'var(--text)'
                }}
              >
                {/* Tile Top: Icon & Ready Badge */}
                <div className="flex items-center justify-between w-full">
                  <div className="w-11 h-11 rounded-[10px] bg-white border-2 border-[var(--color-secondary)] shadow-[2px_2px_0_var(--color-secondary)] flex items-center justify-center">
                    <SubjectIcon subject={subj.id} grade="5" size={24} />
                  </div>
                  {isSelected ? (
                    <span className="text-[10px] bg-[var(--color-secondary)] text-arcade-gold font-black px-2 py-0.5 rounded border border-[var(--color-secondary)]">
                      READY
                    </span>
                  ) : (
                    <div className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[var(--color-secondary)]" />
                      <span className="w-2 h-2 rounded-full bg-[var(--color-secondary)]/40" />
                      <span className="w-2 h-2 rounded-full bg-[var(--color-secondary)]/20" />
                    </div>
                  )}
                </div>

                {/* Tile Bottom: Label chip if on red/purple, direct dark text if on yellow/blue/teal */}
                <div className="mt-3">
                  {tileConfig.needsChip ? (
                    /* Strict WCAG AA Rule: On red & purple tiles, label sits on a white/yellow chip with a 3px black outline */
                    <div className="inline-block px-2.5 py-1 rounded-[8px] bg-white border-[3px] border-[var(--color-secondary)] shadow-[2px_2px_0_var(--color-secondary)] max-w-full">
                      <span
                        className="text-xs sm:text-sm font-black uppercase tracking-tight block truncate text-foreground"
                        style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
                      >
                        {title}
                      </span>
                    </div>
                  ) : (
                    /* On yellow, blue, and teal tiles, dark text is rendered directly (exceeds 7:1 AAA) */
                    <div>
                      <span
                        className="text-sm font-black uppercase tracking-tight block truncate text-foreground"
                        style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
                      >
                        {title}
                      </span>
                    </div>
                  )}

                  {/* Stage Progress Pips */}
                  <div className="flex items-center justify-between mt-2 pt-1 border-t-2 border-[var(--color-secondary)]/20">
                    <span className="text-[10px] font-black uppercase text-foreground">
                      STAGE {idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="text-xs">⭐</span>
                      <span className="text-[10px] font-black text-foreground">3/5</span>
                    </div>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* 5. MINI LEADERBOARD STRIP (Top 3 with Avatars, Ranks & XP) */}
      <div className="p-4 sm:p-5 rounded-[16px] bg-card border-[3px] border-[var(--color-secondary)] shadow-[5px_5px_0_var(--color-secondary)] space-y-3">
        <div className="flex items-center justify-between border-b-2 border-[var(--color-secondary)] pb-2">
          <div className="flex items-center gap-2">
            <span className="text-xl">🏆</span>
            <h4
              className="text-sm font-black text-foreground uppercase tracking-wider"
              style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
            >
              NAIROBI DIVISION LEADERBOARD
            </h4>
          </div>
          <span className="text-[11px] font-black uppercase bg-arcade-gold text-foreground px-2 py-0.5 rounded border border-[var(--color-secondary)]">
            SEASON 1
          </span>
        </div>

        <div className="space-y-2">
          {SAMPLE_LEADERBOARD.map(entry => {
            const isUser = entry.name === 'You';
            return (
              <div
                key={entry.rank}
                className={`flex items-center justify-between p-2.5 rounded-[12px] border-2 border-[var(--color-secondary)] transition-colors ${
                  isUser ? 'bg-reward shadow-[2px_2px_0_var(--color-secondary)]' : 'bg-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-base font-black w-6 text-center text-foreground">
                    {entry.badge}
                  </span>
                  <KenyanAvatar avatarId={entry.avatarId} size={36} grade="5" />
                  <span className="text-xs sm:text-sm font-black uppercase text-foreground" style={{ fontFamily: "'Lilita One', 'Rubik', sans-serif" }}>
                    {entry.name}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-foreground">{entry.xp} XP</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
