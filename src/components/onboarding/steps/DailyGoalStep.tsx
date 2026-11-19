import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet } from '../../../utils/gradeStyles.js';
import { DAILY_GOAL_OPTIONS } from '../../../config/onboardingConfig.js';
import { springTransition } from '../../../utils/motion.js';
import { Mbweha } from '../../mascot/Mbweha.js';
import { StorybookScene } from '../../illustrations/StorybookScenes.js';
import { Grade6WeeklyChart } from '../Grade6WeeklyChart.js';

export interface DailyGoalStepProps {
  gradeNum: GradeTheme;
  styles: GradeStyleSet;
  selectedGoal: number;
  language: 'en' | 'sw';
  onChangeGoal: (minutes: number) => void;
  onSelectGoal: (minutes: number) => void;
}

export const DailyGoalStep: React.FC<DailyGoalStepProps> = ({
  gradeNum,
  styles,
  selectedGoal,
  language,
  onChangeGoal,
  onSelectGoal
}) => (
  <motion.div
    key="daily-goal-step"
    initial={{ opacity: 0, x: 20 }}
    animate={{ opacity: 1, x: 0 }}
    exit={{ opacity: 0, x: -20 }}
    transition={springTransition}
    className="space-y-4"
  >
    <div
      className={`p-3.5 text-center space-y-1 ${
        gradeNum === '3'
          ? 'rounded-3xl bg-[#FFC21A] border-2 border-[#FF6A00] shadow-sm'
          : gradeNum === '4'
          ? 'rounded-[22px] bg-[#4F3CD0] border-2 border-[#FFC400] text-white shadow-[0_10px_24px_rgba(79,53,194,0.10)]'
          : gradeNum === '5'
          ? 'rounded-[16px] bg-[#0D0D0D] border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-white'
          : 'rounded-[18px] bg-white border border-[#D6D6E2] text-[#161622] shadow-xs'
      }`}
    >
      <div className="flex items-center justify-center gap-2">
        <span className="text-2xl animate-bounce">🔥</span>
        <span className={`text-base font-black ${gradeNum === '3' ? 'text-[#1A1A2E]' : gradeNum === '4' ? 'text-white' : gradeNum === '5' ? 'text-[#FFD60A]' : 'text-[#161622]'}`}>
          {language === 'sw' ? 'Mfululizo wa Siku 1 Umeanza!' : '1-Day Streak Started!'}
        </span>
      </div>
      <p className={`text-xs ${gradeNum === '3' ? 'text-[#3D3D5C] font-semibold' : gradeNum === '4' ? 'text-white/95 font-medium' : gradeNum === '5' ? 'text-white/90 font-bold' : 'text-[#3F3F5C] font-medium'}`}>
        {language === 'sw'
          ? 'Umepata +25 XP! Chagua lengo la kila siku ili kuendeleza ushindi.'
          : 'You earned +25 XP! Pick your daily goal to keep the flame alive.'}
      </p>
    </div>

    {gradeNum === '4' && (
      <div className="rounded-[22px] overflow-hidden border border-[#4F3CD0] bg-white shadow-[0_10px_24px_rgba(79,53,194,0.18)] mb-2 relative">
        <StorybookScene sceneId="classroom" height={120} parallax waveColor="#FFFFFF" />
        <div className="absolute -bottom-2 right-2 z-10 pointer-events-none">
          <Mbweha mood="peeking" size={140} />
        </div>
        <div className="p-2.5 text-center bg-white">
          <h2 className="text-lg font-bold text-[#1A1A2E] font-display">
            {language === 'sw' ? 'Sura ya 4: Lengo la Kila Siku' : 'Chapter 4: Daily Learning Target'}
          </h2>
        </div>
      </div>
    )}

    {gradeNum === '6' ? (
      <Grade6WeeklyChart
        selectedMinutes={selectedGoal}
        onSelectMinutes={onChangeGoal}
        language={language}
      />
    ) : (
      <>
        <div className="text-center space-y-1 pt-1">
          <h2 className={`text-xl sm:text-2xl font-black font-display ${styles.heading}`}>
            {language === 'sw' ? 'Chagua lengo lako la kila siku' : 'Pick your daily learning target'}
          </h2>
          <p className={`text-xs font-semibold ${styles.mutedText}`}>
            {language === 'sw'
              ? 'Unaweza kubadilisha lengo hili wakati wowote'
              : 'You can adjust this anytime in your profile'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 pt-1">
          {DAILY_GOAL_OPTIONS.map(g => {
            const isSelected = selectedGoal === g.minutes;
            return (
              <button
                key={g.minutes}
                type="button"
                onClick={() => onSelectGoal(g.minutes)}
                className={`w-full min-h-[60px] p-4 text-left transition-all active:scale-98 cursor-pointer flex items-center justify-between ${
                  isSelected ? styles.selectedCard : styles.card
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span className="text-2xl">{g.icon}</span>
                  <div>
                    <div className={`font-black text-sm sm:text-base ${gradeNum === '4' && isSelected ? 'text-white' : 'text-[#1A1A2E]'}`}>
                      {language === 'sw' ? g.labelSw : g.labelEn}
                    </div>
                    <div className={`text-xs font-semibold ${gradeNum === '3' ? 'text-[#5B2EFF]' : gradeNum === '4' && isSelected ? 'text-[#FFC400]' : gradeNum === '4' ? 'text-[#6A4DFF]' : 'text-[#3A3A3A]'}`}>
                      {language === 'sw' ? g.tierSw : g.tierEn} • {g.xpExpected} XP / day
                    </div>
                  </div>
                </div>
                <span className={`text-base font-black ${gradeNum === '3' ? 'text-[#5B2EFF]' : gradeNum === '4' && isSelected ? 'text-[#FFC400]' : gradeNum === '4' ? 'text-[#6A4DFF]' : 'text-[#1A1A1A]'}`}>
                  ➔
                </span>
              </button>
            );
          })}
        </div>
      </>
    )}

    {gradeNum === '6' && (
      <button
        type="button"
        onClick={() => onSelectGoal(selectedGoal)}
        className={`w-full min-h-[52px] py-3.5 px-6 text-base uppercase tracking-wider cursor-pointer active:scale-98 transition-all flex items-center justify-center gap-2 ${styles.primaryButton}`}
      >
        <span>{language === 'sw' ? 'Thibitisha Mpango' : 'Confirm Study Target'}</span>
        <span>➔</span>
      </button>
    )}
  </motion.div>
);
