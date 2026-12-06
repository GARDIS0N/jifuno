import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Sparkles, ChevronRight } from 'lucide-react';
import { GradeTheme, useGradeUI } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import { getTapAnimation } from '../../motion/motionPresets.js';
import { CurriculumIcon } from '../common/CurriculumIcon.js';

export interface WorldCardProps {
  worldName: string;
  subjectTitle: string;
  subtitle: string;
  iconName: string;
  accentColor?: string;
  completedLessons: number;
  totalLessons: number;
  isSelected: boolean;
  grade?: GradeTheme | string;
  onSelect: () => void;
  language?: 'en' | 'sw';
}

/**
 * Interactive Learning World Card — transforms a CBC subject into a vibrant,
 * touch-friendly adventure world backed strictly by real curriculum data.
 */
export const WorldCard: React.FC<WorldCardProps> = ({
  worldName,
  subjectTitle,
  subtitle,
  iconName,
  accentColor,
  completedLessons,
  totalLessons,
  isSelected,
  grade,
  onSelect,
  language = 'en'
}) => {
  const gradeUI = useGradeUI();
  const activeGrade = (grade ? String(grade).replace('grade-', '') : gradeUI.grade) as GradeTheme;
  const tokens = getGradeUiTokens(activeGrade);
  const reducedMotion = useReducedMotionPreference();
  const tapAnim = getTapAnimation(activeGrade, reducedMotion);

  const safeTotal = Math.max(1, totalLessons);
  const progressPct = Math.min(100, Math.round((completedLessons / safeTotal) * 100));
  const isMastered = totalLessons > 0 && completedLessons >= totalLessons;
  const badgeColor = accentColor || tokens.primary;

  const border = isSelected ? tokens.selectedBorder : tokens.neutralBorder;
  const edge = isSelected ? tokens.selectedEdge : tokens.neutralEdge;
  const bg = isSelected ? tokens.selectedBg : tokens.neutralBg;
  const titleColor = isSelected ? tokens.selectedText : tokens.cardHeadingText;
  const mutedColor = isSelected ? tokens.selectedText : tokens.cardMutedText;

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      {...tapAnim}
      style={{
        backgroundColor: bg,
        color: titleColor,
        borderTopColor: border,
        borderLeftColor: border,
        borderRightColor: border,
        borderBottomColor: edge,
        borderRadius: tokens.cardRadius,
        minHeight: Math.max(116, tokens.minTouchTarget)
      }}
      className="relative w-full p-3.5 sm:p-4 border-2 border-b-[5px] text-left flex flex-col justify-between gap-2.5 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring overflow-hidden select-none"
    >
      {/* Top row: Illustrated emblem + active/mastered badge */}
      <div className="flex items-start justify-between gap-2">
        <div
          className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border-2 shadow-xs"
          style={{
            backgroundColor: badgeColor,
            borderTopColor: tokens.neutralBg,
            borderLeftColor: tokens.neutralBg,
            borderRightColor: tokens.neutralBg,
            borderBottomColor: tokens.neutralBg,
            color: tokens.neutralBg
          }}
          aria-hidden="true"
        >
          <CurriculumIcon name={iconName} size={22} />
        </div>

        {isMastered ? (
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide"
            style={{
              backgroundColor: tokens.correctBg,
              color: tokens.correctText
            }}
          >
            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
            <span>{language === 'sw' ? 'Umeshinda' : 'Mastered'}</span>
          </span>
        ) : isSelected ? (
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide"
            style={{
              backgroundColor: tokens.primary,
              color: tokens.primaryText
            }}
          >
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            <span>{language === 'sw' ? 'Sasa' : 'Exploring'}</span>
          </span>
        ) : (
          <ChevronRight className="w-4 h-4 shrink-0 opacity-60 mt-1" aria-hidden="true" />
        )}
      </div>

      {/* Middle: World Name + Subject Subtitle */}
      <div className="space-y-0.5 min-w-0">
        <div
          className="font-black text-sm sm:text-[15px] leading-tight truncate"
          style={{ fontFamily: tokens.fontDisplay, color: titleColor }}
        >
          {worldName}
        </div>
        <div
          className="text-[11px] font-bold leading-snug truncate"
          style={{ color: mutedColor, opacity: isSelected ? 0.85 : 1 }}
        >
          {subjectTitle} · {subtitle}
        </div>
      </div>

      {/* Bottom: Real Progress Bar + Count */}
      <div className="space-y-1 pt-0.5">
        <div
          className="w-full h-2 rounded-full overflow-hidden"
          style={{ backgroundColor: tokens.disabledBg }}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${Math.max(progressPct, completedLessons > 0 ? 8 : 0)}%`,
              backgroundColor: isMastered ? tokens.progressFill : badgeColor
            }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] font-extrabold tabular-nums">
          <span style={{ color: mutedColor }}>
            {completedLessons}/{totalLessons} {language === 'sw' ? 'masomo' : 'quests'}
          </span>
          <span style={{ color: titleColor }}>{progressPct}%</span>
        </div>
      </div>
    </motion.button>
  );
};

export default WorldCard;
