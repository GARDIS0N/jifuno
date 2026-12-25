import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet, getGradeUiTokens } from '../../../utils/gradeStyles.js';
import {
  getInterestSubjectsForGrade,
  getInterestsCopyForGrade,
  getOnboardingProfilePromptForGrade
} from '../../../config/onboardingConfig.js';
import { springTransition } from '../../../utils/motion.js';
import { Buddy, BuddyAccessory, BUDDY_META, getBuddyForGrade } from '../../mascot/Buddy.js';
import { SubjectIcon } from '../../illustrations/SubjectIcons.js';
import { OptionCard } from '../../ui/OptionCard.js';

export interface InterestsStepProps {
  gradeNum: GradeTheme;
  gradeId?: string;
  styles: GradeStyleSet;
  buddyAccessory?: BuddyAccessory;
  selectedInterests: string[];
  learningPreference?: string;
  language: 'en' | 'sw';
  onSelectLearningPreference?: (preferenceId: string) => void;
  onSelectInterest: (id: string) => void;
}

export const InterestsStep: React.FC<InterestsStepProps> = ({
  gradeNum,
  gradeId,
  buddyAccessory = 'none',
  selectedInterests,
  learningPreference,
  language,
  onSelectLearningPreference,
  onSelectInterest
}) => {
  const effectiveGrade = gradeId || `grade-${gradeNum}`;
  const tokens = getGradeUiTokens(gradeNum);
  const buddyId = getBuddyForGrade(effectiveGrade);
  const buddyMeta = BUDDY_META[buddyId];
  const copy = getInterestsCopyForGrade(effectiveGrade);
  const subjects = getInterestSubjectsForGrade(effectiveGrade);
  const profilePrompt = getOnboardingProfilePromptForGrade(effectiveGrade);

  return (
    <motion.div
      key={`interests-step-${effectiveGrade}`}
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={springTransition}
      className="space-y-4"
    >
      {/* Grade-Aware Buddy + Speech Bubble */}
      <div className="flex items-center gap-3">
        <div className="shrink-0">
          <Buddy
            character={buddyId}
            emotion="thinking"
            size="sm"
            accessory={buddyAccessory}
            ariaLabel={buddyMeta.name}
          />
        </div>
        <div
          className="flex-1 rounded-2xl border-2 px-4 py-2.5 text-left"
          style={{
            backgroundColor: tokens.neutralBg,
            borderColor: tokens.neutralBorder,
            color: tokens.neutralText
          }}
        >
          <h2 className="text-lg sm:text-xl font-black font-display leading-snug">
            {language === 'sw' ? copy.headingSw : copy.headingEn}
          </h2>
          <p className="text-xs font-semibold mt-0.5" style={{ color: tokens.cardMutedText }}>
            {language === 'sw' ? copy.subtitleSw : copy.subtitleEn}
          </p>
        </div>
      </div>

      {/* Grade-Specific Learning Style / Goal Personalization Prompt */}
      <div
        className="rounded-2xl border-2 p-3 space-y-2"
        style={{
          backgroundColor: tokens.neutralBg,
          borderColor: tokens.neutralBorder
        }}
      >
        <p className="text-xs sm:text-sm font-extrabold" style={{ color: tokens.neutralText }}>
          {language === 'sw' ? profilePrompt.questionSw : profilePrompt.questionEn}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {profilePrompt.choices.map((choice) => {
            const isActive = learningPreference === choice.id;
            return (
              <button
                key={choice.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelectLearningPreference?.(choice.id)}
                style={{
                  backgroundColor: isActive ? tokens.selectedBg : tokens.neutralBg,
                  borderColor: isActive ? tokens.selectedBorder : tokens.neutralBorder,
                  color: isActive ? tokens.selectedText : tokens.neutralText,
                  minHeight: 44
                }}
                className="rounded-xl border-2 px-3 py-2 text-xs font-extrabold cursor-pointer transition-colors text-center"
              >
                {language === 'sw' ? choice.labelSw : choice.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grade-Tailored CBC Subject OptionCard rows */}
      <div className="grid grid-cols-1 gap-2.5 pt-1">
        {subjects.map(subj => {
          const isSelected = selectedInterests[0] === subj.id;
          return (
            <OptionCard
              key={subj.id}
              grade={gradeNum}
              state={isSelected ? 'selected' : 'default'}
              leading={<SubjectIcon subject={subj.id} grade={gradeNum} size={24} />}
              subtitle={language === 'sw' ? subj.taglineSw : subj.taglineEn}
              onClick={() => onSelectInterest(subj.id)}
            >
              {language === 'sw' ? subj.nameSw : subj.nameEn}
            </OptionCard>
          );
        })}
      </div>
    </motion.div>
  );
};
