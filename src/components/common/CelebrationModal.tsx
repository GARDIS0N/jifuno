import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { motion } from 'motion/react';
import { CrownIcon, TrophyIcon, SparklesIcon, CoinIcon } from './JifunoIcons.js';
import { sound } from '../../utils/soundEffects.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import { Language, getSavedLanguage } from '../../utils/i18n.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { Kasuku } from '../mascot/Kasuku.js';
import { Mbweha } from '../mascot/Mbweha.js';
import { ChunkyButton, LessonProgressBar } from '../ui/index.js';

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
  accuracyPercent?: number;
  durationLabel?: string;
  streakDays?: number;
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
  accuracyPercent,
  durationLabel,
  streakDays,
  language = getSavedLanguage()
}) => {
  const reducedMotion = useReducedMotionPreference();
  const gradeUI = useGradeUI();
  const tokens = getGradeUiTokens(gradeUI.grade);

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
      <motion.div
        initial={reducedMotion ? false : { scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={reducedMotion ? undefined : { scale: 0.95, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        style={{
          backgroundColor: tokens.neutralBg,
          borderColor: tokens.neutralBorder,
          color: tokens.neutralText
        }}
        className="w-full max-w-md p-6 text-center space-y-5 rounded-[24px] border-2 border-b-[6px]"
      >
        {/* Big Cheering Mascot / Trophy (no blur or glow) */}
        <div className="relative inline-flex items-center justify-center">
          {gradeUI.isGrade3 ? (
            <Kasuku mood="celebrating" size={88} />
          ) : gradeUI.isGrade4 ? (
            <Mbweha mood="cheering" size={88} />
          ) : (
            <div
              style={{
                backgroundColor: tokens.selectedBg,
                borderColor: tokens.selectedBorder
              }}
              className="w-20 h-20 mx-auto flex items-center justify-center rounded-2xl border-2"
            >
              {leveledUp ? <CrownIcon size={44} color="#FFB800" /> : <TrophyIcon size={44} color="#FFB800" />}
            </div>
          )}
          {leveledUp && (
            <span
              style={{
                backgroundColor: tokens.primary,
                color: tokens.primaryText
              }}
              className="absolute -top-2 -right-3 font-black text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider"
            >
              LEVEL UP!
            </span>
          )}
        </div>

        <div className="space-y-1">
          <h3 className="text-2xl font-black font-display">{title}</h3>
          <p className="text-xs font-bold" style={{ color: tokens.cardMutedText }}>
            {subtitle}
          </p>
        </div>

        {leveledUp && (
          <div
            style={{
              backgroundColor: tokens.selectedBg,
              borderColor: tokens.selectedBorder,
              color: tokens.selectedText
            }}
            className="p-3 border-2 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5"
          >
            <SparklesIcon size={16} color="#FFB800" />
            <span>
              You advanced to <strong>Level {currentLevel}</strong>!
            </span>
          </div>
        )}

        {typeof streakDays === 'number' && streakDays > 0 && (
          <div
            style={{
              backgroundColor: tokens.correctBg,
              borderColor: tokens.correctBorder,
              color: tokens.correctText
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border-2 text-xs font-black"
          >
            <span>🔥</span>
            <span>
              {language === 'sw' ? `Mfululizo: Siku ${streakDays}` : `${streakDays}-Day Streak Updated!`}
            </span>
          </div>
        )}

        {/* Three Stat Tiles: XP Earned, Accuracy/Coins, Time/Level */}
        <div className="grid grid-cols-3 gap-2.5">
          <div
            style={{ borderColor: tokens.neutralBorder, backgroundColor: tokens.neutralBg }}
            className="p-3 rounded-2xl border-2 border-b-4 text-center"
          >
            <span className="text-[10px] font-extrabold uppercase block" style={{ color: tokens.cardMutedText }}>
              {language === 'sw' ? 'XP' : 'XP Earned'}
            </span>
            <span className="text-lg font-black tabular-nums mt-0.5 block">+{xpEarned}</span>
          </div>

          <div
            style={{ borderColor: tokens.neutralBorder, backgroundColor: tokens.neutralBg }}
            className="p-3 rounded-2xl border-2 border-b-4 text-center"
          >
            <span className="text-[10px] font-extrabold uppercase block" style={{ color: tokens.cardMutedText }}>
              {typeof accuracyPercent === 'number'
                ? language === 'sw'
                  ? 'Usahihi'
                  : 'Accuracy'
                : language === 'sw'
                ? 'Sarafu'
                : 'Coins'}
            </span>
            <span className="text-lg font-black tabular-nums mt-0.5 inline-flex items-center justify-center gap-1">
              {typeof accuracyPercent === 'number' ? (
                `${accuracyPercent}%`
              ) : (
                <>
                  <span>+{coinsEarned}</span>
                  <CoinIcon size={16} />
                </>
              )}
            </span>
          </div>

          <div
            style={{ borderColor: tokens.neutralBorder, backgroundColor: tokens.neutralBg }}
            className="p-3 rounded-2xl border-2 border-b-4 text-center"
          >
            <span className="text-[10px] font-extrabold uppercase block" style={{ color: tokens.cardMutedText }}>
              {durationLabel ? (language === 'sw' ? 'Muda' : 'Time') : language === 'sw' ? 'Ngazi' : 'Level'}
            </span>
            <span className="text-lg font-black tabular-nums mt-0.5 block">
              {durationLabel || `L${currentLevel}`}
            </span>
          </div>
        </div>

        {/* Next Goal Progress */}
        <div
          style={{ borderColor: tokens.neutralBorder }}
          className="border-2 rounded-2xl p-3.5 text-left space-y-2"
        >
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span>Next Goal: Level {currentLevel + 1}</span>
            <span className="tabular-nums" style={{ color: tokens.cardMutedText }}>
              {xpNeeded} XP to go
            </span>
          </div>
          <LessonProgressBar progress={xpProgress} grade={gradeUI.grade} label="Level progress" />
        </div>

        {/* Full-width ChunkyButton Continue */}
        <ChunkyButton
          grade={gradeUI.grade}
          variant="primary"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
        >
          {language === 'sw' ? 'ENDELEA' : 'CONTINUE'}
        </ChunkyButton>
      </motion.div>
    </div>
  );
};
