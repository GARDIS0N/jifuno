import React from 'react';
import { motion } from 'motion/react';
import { Mission } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import { Language, getSavedLanguage } from '../../utils/i18n.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { StarIcon, BoltIcon, ArrowRightIcon, SparklesIcon, CoinIcon } from '../common/JifunoIcons.js';

interface Props {
  mission: Mission;
  onStartMission: (missionId: string) => void;
  currentStep?: number;
  totalSteps?: number;
  language?: Language;
}

export const HeroQuestCard: React.FC<Props> = ({
  mission,
  onStartMission,
  currentStep = 3,
  totalSteps = 5,
  language = getSavedLanguage()
}) => {
  const reducedMotion = useReducedMotionPreference();
  const gradeUI = useGradeUI();
  const progressPercent = Math.round((currentStep / totalSteps) * 100);

  const isKiswahiliSubject = Boolean(
    (mission as any).learningAreaId?.includes('kisw') ||
    mission.subStrandId?.includes('kisw') ||
    mission.id?.includes('kisw')
  );

  const cardBorderClass = gradeUI.isGrade5
    ? 'border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] rounded-[16px]'
    : gradeUI.isGrade6
    ? 'border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.10)] rounded-[18px]'
    : gradeUI.isGrade4
    ? 'border-2 border-line shadow-card rounded-card'
    : 'border-2 border-line shadow-card rounded-card';

  return (
    <div className={`relative overflow-hidden p-6 md:p-8 bg-gradient-to-br from-primary to-primary-dark text-white ${cardBorderClass}`}>
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        {/* Left Information Section */}
        <div className="space-y-3 max-w-xl text-left">
          {/* Metadata badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-reward text-foreground text-xs font-black shadow-sm">
              <StarIcon size={14} className="inline mr-1" />
              <span>Active CBC Quest</span>
            </span>

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-dark/80 text-white text-xs font-bold border border-white/20">
              <SparklesIcon size={14} className="inline mr-1" />
              <span>About 5 min</span>
            </span>

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-dark/80 text-white text-xs font-bold border border-white/20">
              <SparklesIcon size={14} className="inline mr-1" />
              <span>{mission.characterName}’s Mission</span>
            </span>
          </div>

          {/* Quest Title & Story Context */}
          <div>
            <h3 className="text-2xl md:text-3xl font-black text-white tracking-tight">
              {isKiswahiliSubject && mission.swahiliTitle ? mission.swahiliTitle : mission.title}
            </h3>
          </div>

          <p className="text-xs md:text-sm text-white/90 leading-relaxed font-medium">
            {mission.storyContext}
          </p>

          {/* Stepped Progress Bar */}
          <div className="pt-1 space-y-1.5 max-w-sm">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-white/90">
                Step {currentStep} of {totalSteps}
              </span>
              <span className="text-reward font-black">{progressPercent}% Complete</span>
            </div>
            <div className="w-full bg-black/30 rounded-full h-3 overflow-hidden border border-white/20">
              <div
                className="bg-cta h-full rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Reward Preview */}
          <div className="flex items-center gap-3 text-xs font-bold pt-1">
            <span className="text-white/80">Quest Reward:</span>
            <span className="text-white font-black">+{mission.xpReward} XP</span>
            <span className="text-reward font-black inline-flex items-center gap-1">
              <span>+{mission.coinReward} Coins</span>
              <CoinIcon size={15} />
            </span>
          </div>
        </div>

        {/* Right CTA Button */}
        <div className="flex flex-col items-center md:items-end justify-center shrink-0">
          <motion.button
            type="button"
            onClick={() => {
              sound.playClick();
              onStartMission(mission.id);
            }}
            whileHover={reducedMotion ? {} : { scale: 1.04 }}
            whileTap={reducedMotion ? {} : { scale: 0.95 }}
            className={`btn-breathing-glow group relative overflow-hidden px-8 py-4 bg-cta hover:opacity-95 text-on-cta font-black text-base md:text-lg tracking-wide shadow-xl cursor-pointer flex items-center gap-2.5 transition-all min-h-[56px] ${
              gradeUI.isGrade5
                ? 'rounded-[12px] border-[3px] border-[#0D0D0D] shadow-[3px_3px_0_#0D0D0D]'
                : gradeUI.isGrade6
                ? 'rounded-[14px]'
                : 'rounded-2xl'
            }`}
          >
            <span>{language === 'sw' ? 'ENDELEA NA SAFARI' : 'CONTINUE MISSION'}</span>
            <ArrowRightIcon size={18} className="group-hover:translate-x-1 transition-transform inline" />
          </motion.button>
          <span className="text-[11px] text-white/80 font-bold mt-2">
            Pick up right where you left off!
          </span>
        </div>
      </div>
    </div>
  );
};
