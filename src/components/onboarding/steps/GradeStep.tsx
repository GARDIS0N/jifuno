import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet, getGradeUiTokens } from '../../../utils/gradeStyles.js';
import { springTransition } from '../../../utils/motion.js';
import { Buddy, BUDDY_META, getBuddyForGrade } from '../../mascot/Buddy.js';
import { StageGradePicker } from '../../common/StageGradePicker.js';

export interface GradeOption {
  id: string;
  num?: GradeTheme;
  name: string;
  ageRange?: string;
  icon: string;
  badge: string;
  descEn: string;
  descSw: string;
}

export interface GradeStepProps {
  gradeNum: GradeTheme;
  styles: GradeStyleSet;
  grades: GradeOption[];
  selectedGradeId: string;
  language: 'en' | 'sw';
  onSelectGrade: (gradeId: string, event?: React.MouseEvent) => void;
}

/**
 * Onboarding Chapter 1: Pick your grade (Grades 1-9+, grouped by CBC stage).
 * Uses StageGradePicker driven by configurable gradesConfig records.
 * Never asks for age, name, or email here.
 */
export const GradeStep: React.FC<GradeStepProps> = ({
  gradeNum,
  selectedGradeId,
  language,
  onSelectGrade
}) => {
  const activeTokens = getGradeUiTokens(gradeNum);
  const buddyId = getBuddyForGrade(selectedGradeId || gradeNum);
  const buddyMeta = BUDDY_META[buddyId];

  return (
    <motion.div
      key="grade-step"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={springTransition}
      className="space-y-4"
    >
      <div className="text-center space-y-1">
        <h2
          className="font-bold font-display leading-tight"
          style={{
            color: activeTokens.headingText,
            fontSize: 'var(--text-screen-title, 28px)',
            fontFamily: activeTokens.fontDisplay
          }}
        >
          {language === 'sw' ? 'Chagua gredi yako' : 'Pick your grade'}
        </h2>
        <p className="text-sm font-semibold" style={{ color: activeTokens.mutedText }}>
          {language === 'sw'
            ? 'Chagua ngazi yako kisha gusa gredi yako (Gredi 1–9)'
            : 'Choose your education stage, then tap your grade (Grades 1–9)'}
        </p>
      </div>

      {/* Stage-Grouped Grade Selector (Lower Primary 1-3, Upper Primary 4-6, Junior School 7-9) */}
      <StageGradePicker
        selectedGradeId={selectedGradeId}
        onSelectGrade={(gradeId) => onSelectGrade(gradeId)}
        language={language}
        activeThemeGrade={gradeNum}
      />

      {/* Study Buddy Preview for Selected Grade */}
      <div
        style={{
          backgroundColor: activeTokens.neutralBg,
          borderColor: activeTokens.neutralBorder,
          borderRadius: activeTokens.cardRadius
        }}
        className="p-3 border-2 flex items-center gap-3"
      >
        <div
          style={{
            backgroundColor: activeTokens.pageBg,
            borderColor: activeTokens.primary
          }}
          className="w-12 h-12 rounded-2xl border-2 flex items-end justify-center overflow-hidden shrink-0"
        >
          <Buddy
            character={buddyId}
            emotion="happy"
            size={44}
            reducedMotionOverride
          />
        </div>
        <div className="min-w-0 flex-1">
          <div
            className="text-xs font-black leading-tight"
            style={{ color: activeTokens.cardHeadingText }}
          >
            {language === 'sw'
              ? `Rafiki yako wa kusoma: ${buddyMeta.name}`
              : `Your study buddy: ${buddyMeta.name}`}
          </div>
          <div className="text-xs font-semibold truncate" style={{ color: activeTokens.cardMutedText }}>
            {activeTokens.themeName}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
