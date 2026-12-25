import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet, getGradeUiTokens } from '../../../utils/gradeStyles.js';
import { getDailyGoalOptionsForGrade } from '../../../config/onboardingConfig.js';
import { springTransition } from '../../../utils/motion.js';
import { Grade6WeeklyChart } from '../Grade6WeeklyChart.js';
import { OptionCard } from '../../ui/OptionCard.js';
import { ChunkyButton } from '../../ui/ChunkyButton.js';

export interface DailyGoalStepProps {
  gradeNum: GradeTheme;
  gradeId?: string;
  styles: GradeStyleSet;
  selectedGoal: number;
  language: 'en' | 'sw';
  onChangeGoal: (minutes: number) => void;
  onSelectGoal: (minutes: number) => void;
}

export const DailyGoalStep: React.FC<DailyGoalStepProps> = ({
  gradeNum,
  gradeId,
  selectedGoal,
  language,
  onChangeGoal,
  onSelectGoal
}) => {
  const effectiveGrade = gradeId || `grade-${gradeNum}`;
  const tokens = getGradeUiTokens(gradeNum);
  const goalOptions = getDailyGoalOptionsForGrade(effectiveGrade);

  return (
    <motion.div
      key="daily-goal-step"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={springTransition}
      className="space-y-4"
    >
      <div
        className="p-4 text-center rounded-[18px] border-2 space-y-1"
        style={{
          backgroundColor: tokens.neutralBg,
          borderColor: tokens.neutralBorder,
          color: tokens.neutralText
        }}
      >
        <div className="flex items-center justify-center gap-2">
          <span className="text-xl" aria-hidden="true">🔥</span>
          <span className="text-base font-black">
            {language === 'sw' ? 'Mfululizo wa Siku 1 Umeanza!' : '1-Day Streak Started!'}
          </span>
        </div>
        <p className="text-xs font-semibold" style={{ color: tokens.cardMutedText }}>
          {language === 'sw'
            ? 'Umepata +25 XP! Chagua lengo la kila siku.'
            : 'You earned +25 XP! Pick your daily learning target.'}
        </p>
      </div>

      {gradeNum === '6' ? (
        <>
          <Grade6WeeklyChart
            selectedMinutes={selectedGoal}
            onSelectMinutes={onChangeGoal}
            language={language}
          />
          <ChunkyButton
            grade={gradeNum}
            variant="primary"
            onClick={() => onSelectGoal(selectedGoal)}
          >
            {language === 'sw' ? 'Thibitisha Mpango' : 'Confirm Study Target'}
          </ChunkyButton>
        </>
      ) : (
        <>
          <div className="text-center space-y-1 pt-1">
            <h2 className="text-xl sm:text-2xl font-black font-display" style={{ color: tokens.headingText }}>
              {language === 'sw' ? 'Chagua lengo lako la kila siku' : 'Pick your daily goal'}
            </h2>
            <p className="text-xs font-semibold" style={{ color: tokens.mutedText }}>
              {language === 'sw'
                ? 'Unaweza kubadilisha lengo hili wakati wowote'
                : 'You can change this anytime in your profile'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 pt-1">
            {goalOptions.map(g => {
              const isSelected = selectedGoal === g.minutes;
              return (
                <OptionCard
                  key={g.minutes}
                  grade={gradeNum}
                  state={isSelected ? 'selected' : 'default'}
                  leading={<span className="text-lg" aria-hidden="true">{g.icon}</span>}
                  subtitle={`${language === 'sw' ? g.tierSw : g.tierEn} · ${g.xpExpected} XP / day`}
                  onClick={() => onSelectGoal(g.minutes)}
                >
                  {language === 'sw' ? g.labelSw : g.labelEn}
                </OptionCard>
              );
            })}
          </div>
        </>
      )}
    </motion.div>
  );
};
