import { CrownIcon, TrophyIcon, SparklesIcon, BoltIcon, CoinIcon, ArrowRightIcon } from './JifunoIcons.js';
import { rewardPopVariants } from '../../motion/motionPresets.js';
import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { motion } from 'motion/react';
import { sound } from '../../utils/soundEffects.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import { Language, getSavedLanguage } from '../../utils/i18n.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { Kasuku } from '../mascot/Kasuku.js';
import { Mbweha } from '../mascot/Mbweha.js';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  xpEarned: number;
  coinsEarned: number;
  currentXp: number;
  nextLevelXp?: number;
  currentLevel: number;
  leveledUp?: boolean;
  language?: Language;
}

export const CelebrationModal: React.FC<Props> = ({
  isOpen,
  onClose,
  title = 'Hongera Sana!',
  subtitle = 'Mission Conquered! You mastered new CBC skills.',
  xpEarned,
  coinsEarned,
  currentXp,
  nextLevelXp = 650,
  currentLevel,
  leveledUp = false,
  language = getSavedLanguage()
}) => {
  const reducedMotion = useReducedMotionPreference();
  const gradeUI = useGradeUI();

  useEffect(() => {
    if (isOpen) {
      if (leveledUp) {
        sound.playLevelUp();
      } else {
        sound.playCorrect();
      }

      // Grade 6 strictly suppresses confetti (mature aesthetic); others respect reducedMotion
      if (!reducedMotion && !gradeUI.isGrade6) {
        try {
          confetti({
            particleCount: leveledUp ? 120 : 70,
            spread: 80,
            origin: { y: 0.6 },
            colors: ['#6C5CE7', '#FFA24D', '#FFC93C', '#2DBE6C', '#FF5A6E']
          });
        } catch (_) {}
      }
    }
  }, [isOpen, leveledUp, reducedMotion, gradeUI.isGrade6]);

  if (!isOpen) return null;

  const xpProgress = Math.min(100, Math.round((currentXp / nextLevelXp) * 100));
  const xpNeeded = Math.max(0, nextLevelXp - currentXp);

  const cardBorderClass = gradeUI.isGrade5
    ? 'border-[3px] border-[#0D0D0D] shadow-[6px_6px_0_#0D0D0D] rounded-[16px]'
    : gradeUI.isGrade6
    ? 'border border-[#D6D6E2] shadow-[0_8px_30px_rgba(22,22,34,0.12)] rounded-[18px]'
    : gradeUI.isGrade4
    ? 'border-2 border-line shadow-card rounded-card'
    : 'border-2 border-line shadow-card rounded-card';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <motion.div
        initial={reducedMotion ? {} : { scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        className={`bg-card w-full max-w-md p-6 text-center space-y-5 ${cardBorderClass}`}
      >
        {/* Mascot / Trophy Icon */}
        <div className="relative inline-block"><div className="absolute inset-0 rounded-full bg-reward/25 blur-xl animate-pulse pointer-events-none" />
          {gradeUI.isGrade3 ? (
            <div className="w-20 h-20 mx-auto flex items-center justify-center">
              <Kasuku mood="celebrating" size={72} />
            </div>
          ) : gradeUI.isGrade4 ? (
            <div className="w-20 h-20 mx-auto flex items-center justify-center">
              <Mbweha mood="cheering" size={72} />
            </div>
          ) : (
            <div className={`w-20 h-20 mx-auto flex items-center justify-center text-5xl border-2 ${
              gradeUI.isGrade5
                ? 'rounded-[14px] bg-reward text-[#0D0D0D] border-[3px] border-[#0D0D0D] shadow-[3px_3px_0_#0D0D0D]'
                : 'rounded-2xl bg-surface border-line'
            }`}>
              {leveledUp ? <CrownIcon size={44} color="#FFB800" /> : <TrophyIcon size={44} color="#FFB800" />}
            </div>
          )}
          {leveledUp && (
            <span className={`absolute -top-2 -right-2 font-black text-[10px] px-2 py-0.5 rounded-full shadow-lg ${
              gradeUI.isGrade5
                ? 'bg-cta text-on-cta border-2 border-[#0D0D0D]'
                : 'bg-reward text-foreground'
            }`}>
              LEVEL UP!
            </span>
          )}
        </div>

        <div className="space-y-1">
          <h3 className="text-2xl font-black text-foreground">{title}</h3>
          <p className="text-xs text-primary font-bold">{subtitle}</p>
        </div>

        {/* Level Up Banner */}
        {leveledUp && (
          <div className={`p-3 border rounded-2xl text-xs font-bold ${
            gradeUI.isGrade5
              ? 'bg-reward border-[2px] border-[#0D0D0D] text-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D]'
              : 'bg-primary-soft border-primary-soft-border text-primary-soft-text'
          }`}>
            <span className="flex items-center justify-center gap-1.5"><SparklesIcon size={16} color="#FFB800" /> <span>You advanced to <strong className="font-black">Level {currentLevel}</strong>! Keep up the brilliant momentum.</span></span>
          </div>
        )}

        {/* Reward Pills */}
        <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
          <div className={`p-3 bg-surface border-2 border-line ${
            gradeUI.isGrade5 ? 'rounded-[12px] border-[2px] border-[#0D0D0D]' : 'rounded-2xl'
          }`}>
            <span className="text-[10px] text-muted font-bold uppercase block">XP Earned</span>
            <span className="text-xl font-black text-primary mt-0.5 block">+{xpEarned} XP</span>
          </div>
          <div className={`p-3 bg-reward border-2 border-line ${
            gradeUI.isGrade5 ? 'rounded-[12px] border-[2px] border-[#0D0D0D]' : 'rounded-2xl'
          }`}>
            <span className="text-[10px] text-foreground font-black uppercase block">Coins Earned</span>
            <span className="text-xl font-black text-foreground mt-0.5 block">+{coinsEarned} Coins</span>
          </div>
        </div>

        {/* Next Goal Progress */}
        <div className={`bg-surface border border-line p-4 text-left space-y-2 ${
          gradeUI.isGrade5 ? 'rounded-[12px] border-[2px] border-[#0D0D0D]' : 'rounded-2xl'
        }`}>
          <div className="flex items-center justify-between text-xs font-bold text-foreground">
            <span>Next Goal: Level {currentLevel + 1}</span>
            <span className="text-primary font-black">{xpNeeded} XP to go</span>
          </div>
          <div className="w-full bg-card rounded-full h-3 overflow-hidden border border-line">
            <div
              className="bg-cta h-full rounded-full transition-all duration-700"
              style={{ width: `${xpProgress}%` }}
            />
          </div>
        </div>

        {/* Continue Button */}
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className={`w-full py-4 bg-cta hover:opacity-90 text-on-cta font-black text-base transition-all cursor-pointer min-h-[56px] shadow-lg ${
            gradeUI.isGrade5
              ? 'rounded-[12px] border-[3px] border-[#0D0D0D] shadow-[3px_3px_0_#0D0D0D]'
              : gradeUI.isGrade6
              ? 'rounded-[14px]'
              : 'rounded-2xl'
          }`}
        >
          {language === 'sw' ? 'ENDELEA' : 'CONTINUE'}
        </button>
      </motion.div>
    </div>
  );
};
