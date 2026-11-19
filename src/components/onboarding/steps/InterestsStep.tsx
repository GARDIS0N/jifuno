import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet, getGradeUiTokens } from '../../../utils/gradeStyles.js';
import { INTEREST_SUBJECTS } from '../../../config/onboardingConfig.js';
import { springTransition } from '../../../utils/motion.js';
import { Kasuku } from '../../mascot/Kasuku.js';
import { Mbweha } from '../../mascot/Mbweha.js';
import { KenyanAvatar } from '../../illustrations/KenyanAvatars.js';
import { SubjectIcon } from '../../illustrations/SubjectIcons.js';
import { OptionCard } from '../../ui/OptionCard.js';

export interface InterestsStepProps {
  gradeNum: GradeTheme;
  styles: GradeStyleSet;
  selectedInterests: string[];
  language: 'en' | 'sw';
  onSelectInterest: (id: string) => void;
}

export const InterestsStep: React.FC<InterestsStepProps> = ({
  gradeNum,
  selectedInterests,
  language,
  onSelectInterest
}) => {
  const tokens = getGradeUiTokens(gradeNum);

  return (
    <motion.div
      key="interests-step"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={springTransition}
      className="space-y-4"
    >
      {/* Mascot + Speech Bubble */}
      <div className="flex items-center gap-3">
        <div className="shrink-0">
          {gradeNum === '3' ? (
            <Kasuku mood="thinking" size={64} />
          ) : gradeNum === '4' ? (
            <Mbweha mood="peeking" size={64} />
          ) : gradeNum === '5' ? (
            <KenyanAvatar avatarId="amina" size={60} grade="5" level={1} />
          ) : (
            <KenyanAvatar avatarId="juma" size={58} grade="6" level={2} />
          )}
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
            {language === 'sw' ? 'Ungependa kuanza na somo gani?' : 'Pick your first subject'}
          </h2>
          <p className="text-xs font-semibold mt-0.5" style={{ color: tokens.cardMutedText }}>
            {language === 'sw' ? 'Gusa somo unalopenda zaidi!' : 'Tap the subject you want to start with'}
          </p>
        </div>
      </div>

      {/* Subject OptionCard rows */}
      <div className="grid grid-cols-1 gap-2.5 pt-1">
        {INTEREST_SUBJECTS.map(subj => {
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
