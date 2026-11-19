import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet } from '../../../utils/gradeStyles.js';
import { DEMO_MODE_ENABLED } from '../../../utils/demoMode.js';
import { springTransition } from '../../../utils/motion.js';
import { CoinIcon } from '../../common/CoinIcon.js';
import { Kasuku } from '../../mascot/Kasuku.js';
import { Mbweha } from '../../mascot/Mbweha.js';
import { StorybookScene } from '../../illustrations/StorybookScenes.js';

export interface SaveProgressStepProps {
  gradeNum: GradeTheme;
  styles: GradeStyleSet;
  language: 'en' | 'sw';
  onAcceptSave: () => void;
  onSkipSave: () => void;
}

export const SaveProgressStep: React.FC<SaveProgressStepProps> = ({
  gradeNum,
  styles,
  language,
  onAcceptSave,
  onSkipSave
}) => (
  <motion.div
    key="save-progress-step"
    initial={{ opacity: 0, y: 15 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -15 }}
    transition={springTransition}
    className="text-center space-y-5 max-w-sm mx-auto"
  >
    {gradeNum === '3' ? (
      <Kasuku
        mood="cheering"
        size={140}
        speechText={language === 'sw' ? 'Hifadhi nyota zako zote!' : 'Save your stars so they stay safe!'}
      />
    ) : gradeNum === '4' ? (
      <div className="rounded-[22px] overflow-hidden border border-[#DCC9AC] bg-white shadow-[0_10px_24px_rgba(79,53,194,0.18)] mb-2 relative text-left">
        <div className="relative">
          <StorybookScene sceneId="market" height={135} parallax waveColor="#FFFFFF" />
          <div className="absolute -bottom-2 right-2 z-10 pointer-events-none">
            <Mbweha mood="peeking" size={140} />
          </div>
        </div>
        <div className="p-3 bg-white text-center">
          <p className="text-xs font-bold text-[#4F35C2]">
            {language === 'sw' ? 'Sura ya 5: Weka Sahihi ya Mzazi' : 'Chapter 5: Parent Sign-off'}
          </p>
        </div>
      </div>
    ) : gradeNum === '5' ? (
      <div className="p-4 bg-[#F5C437] rounded-[16px] border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-[#1A1A1A] inline-block">
        <span className="text-xs font-mono font-black uppercase tracking-wider block">
          💾 CHECKPOINT REACHED • SAVE HIGH SCORE
        </span>
      </div>
    ) : (
      <div className="p-4 rounded-[16px] bg-white border border-[#D6D6E2] shadow-xs text-center space-y-2">
        <div className="w-16 h-16 mx-auto rounded-full bg-[#CFC7FF] border border-[#D6D6E2] flex items-center justify-center text-3xl shadow-xs">
          🎓
        </div>
        <span className="text-[11px] font-bold text-[#4A34E0] uppercase tracking-wider block">
          CBC Scholar Account Sync
        </span>
      </div>
    )}

    <div className="space-y-2">
      <h2 className={`text-2xl sm:text-3xl font-black font-display ${styles.heading}`}>
        {language === 'sw' ? 'Hifadhi Maendeleo Yako!' : 'Save Your Progress!'}
      </h2>
      <p className={`text-xs sm:text-sm font-medium leading-relaxed ${styles.mutedText}`}>
        {language === 'sw'
          ? 'Umepata XP na kuanza mfululizo. Mwombe mzazi au mlezi akusaidie kuhifadhi ushindi wako ili usipotee.'
          : "You've earned XP and started your streak! Ask a parent or guardian to help save your progress so it's never lost."}
      </p>
    </div>

    <div
      className={`flex items-center justify-center gap-4 p-3 border text-xs font-bold ${
        gradeNum === '3'
          ? 'rounded-full bg-white border-2 border-[#FFC21A] text-[#1A1A2E] shadow-sm'
          : gradeNum === '4'
          ? 'rounded-[18px] bg-white border-2 border-[#4F3CD0] text-[#1A1A2E] shadow-sm'
          : gradeNum === '5'
          ? 'rounded-[14px] bg-white border-[3px] border-[#0D0D0D] text-[#1A1A1A] shadow-[3px_3px_0_#0D0D0D]'
          : 'rounded-[14px] bg-white border border-[#D6D6E2] text-[#161622] shadow-xs'
      }`}
    >
      <span className={gradeNum === '3' ? 'text-[#5B2EFF]' : gradeNum === '4' ? 'text-[#4429C7]' : gradeNum === '5' ? 'text-[#4634BE]' : 'text-[#4A34E0]'}>
        ⚡ 25 XP
      </span>
      <span className="text-[#92400E] inline-flex items-center gap-1">
        <CoinIcon size={14} />
        <span>10 Shilingi</span>
      </span>
      <span className={gradeNum === '6' ? 'text-[#0E7A3D]' : 'text-[#B91C1C]'}>
        🔥 1-Day Streak
      </span>
    </div>

    <div className="pt-2 space-y-3">
      <button
        type="button"
        onClick={onAcceptSave}
        className={`w-full min-h-[56px] py-4 px-6 font-black text-base uppercase tracking-wider active:scale-98 cursor-pointer flex items-center justify-center gap-2 ${styles.primaryButton}`}
      >
        <span>{language === 'sw' ? 'Hifadhi na Mzazi' : 'Save with Parent'}</span>
        <span>➔</span>
      </button>

      {DEMO_MODE_ENABLED && (
        <button
          type="button"
          onClick={onSkipSave}
          className={`w-full py-3 min-h-[44px] text-xs sm:text-sm font-bold transition-colors cursor-pointer ${styles.secondaryTextButton}`}
        >
          {language === 'sw' ? 'Baadaye (Gundua kama Mgeni)' : 'Later (Explore as Guest)'}
        </button>
      )}
    </div>
  </motion.div>
);
