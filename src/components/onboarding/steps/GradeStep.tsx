import React from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet, getGradeUiTokens } from '../../../utils/gradeStyles.js';
import { springTransition } from '../../../utils/motion.js';
import { Buddy, BUDDY_META, getBuddyForGrade } from '../../mascot/Buddy.js';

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
 * Onboarding Chapter 1: Pick your grade (Prompt 6).
 * Displays four large grade cards in their own theme colours with their buddy peeking out.
 * Never asks for age, name, or email here.
 */
export const GradeStep: React.FC<GradeStepProps> = ({
  gradeNum,
  grades,
  selectedGradeId,
  language,
  onSelectGrade
}) => {
  const activeTokens = getGradeUiTokens(gradeNum);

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
            ? 'Gusa kadi kuonana na rafiki yako wa kusoma'
            : 'Tap a world to meet your study buddy'}
        </p>
      </div>

      {/* Four Large Grade Cards — each rendered in its own grade palette with buddy peeking */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        {grades.map((g) => {
          const cardTokens = getGradeUiTokens(g.num || g.id);
          const buddyId = getBuddyForGrade(g.num || g.id);
          const buddyMeta = BUDDY_META[buddyId];
          const isSelected = selectedGradeId === g.id;
          const cardBorder = isSelected ? cardTokens.primary : cardTokens.surfaceBg;

          return (
            <button
              key={g.id}
              type="button"
              onClick={(e) => onSelectGrade(g.id, e)}
              aria-pressed={isSelected}
              style={{
                backgroundColor: cardTokens.pageBg,
                color: cardTokens.headingText,
                borderTopColor: cardBorder,
                borderLeftColor: cardBorder,
                borderRightColor: cardBorder,
                borderBottomColor: cardTokens.primaryEdge,
                borderRadius: cardTokens.cardRadius,
                minHeight: '92px'
              }}
              className="w-full p-3.5 border-2 border-b-[5px] text-left flex items-center justify-between gap-3 cursor-pointer transition-transform active:translate-y-[3px] active:border-b-[2px] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring overflow-hidden"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div
                  style={{
                    backgroundColor: cardTokens.surfaceBg,
                    borderColor: cardTokens.primary
                  }}
                  className="w-16 h-16 rounded-2xl border-2 flex items-end justify-center overflow-hidden shrink-0"
                >
                  <Buddy
                    character={buddyId}
                    emotion={isSelected ? 'cheering' : 'happy'}
                    size={58}
                    reducedMotionOverride
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="font-bold text-lg leading-tight"
                      style={{ fontFamily: cardTokens.fontDisplay }}
                    >
                      {g.name}
                    </span>
                  </div>
                  <div className="text-sm font-extrabold leading-snug">
                    {buddyMeta.themeName}
                  </div>
                  <div className="text-xs font-bold opacity-90">
                    {language === 'sw' ? `Na ${buddyMeta.name}` : `With ${buddyMeta.name}`}
                  </div>
                </div>
              </div>

              {isSelected && (
                <span
                  style={{
                    backgroundColor: cardTokens.primary,
                    color: cardTokens.primaryText
                  }}
                  className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                  aria-label="Selected grade"
                >
                  <Check className="w-4 h-4 stroke-[3]" aria-hidden="true" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </motion.div>
  );
};
