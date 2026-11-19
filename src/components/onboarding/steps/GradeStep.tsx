import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet, getGradeUiTokens } from '../../../utils/gradeStyles.js';
import { springTransition } from '../../../utils/motion.js';
import { Kasuku } from '../../mascot/Kasuku.js';
import { Mbweha } from '../../mascot/Mbweha.js';
import { OptionCard } from '../../ui/OptionCard.js';

export interface GradeOption {
  id: string;
  name: string;
  ageRange: string;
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

export const GradeStep: React.FC<GradeStepProps> = ({
  gradeNum,
  grades,
  selectedGradeId,
  language,
  onSelectGrade
}) => {
  const tokens = getGradeUiTokens(gradeNum);

  return (
    <motion.div
      key="grade-step"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={springTransition}
      className="space-y-4"
    >
      {/* Mascot + Question Speech Header */}
      <div className="flex items-center gap-3">
        <div className="shrink-0">
          {gradeNum === '4' ? (
            <Mbweha mood="curious" size={64} />
          ) : (
            <Kasuku mood="happy" size={64} />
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
            {language === 'sw' ? 'Uko gredi gani?' : 'Which grade are you in?'}
          </h2>
          <p className="text-xs font-semibold mt-0.5" style={{ color: tokens.cardMutedText }}>
            {language === 'sw'
              ? 'Chagua gredi yako kuanzisha masomo yako'
              : 'Pick your grade to personalize your quests'}
          </p>
        </div>
      </div>

      {/* Four OptionCard rows */}
      <div className="grid grid-cols-1 gap-3 pt-1">
        {grades.map(g => {
          const isSelected = selectedGradeId === g.id;
          return (
            <OptionCard
              key={g.id}
              grade={gradeNum}
              state={isSelected ? 'selected' : 'default'}
              leading={<span className="text-xl" aria-hidden="true">{g.icon}</span>}
              subtitle={`${g.ageRange} · ${language === 'sw' ? g.descSw : g.descEn}`}
              onClick={e => onSelectGrade(g.id, e)}
            >
              {g.name}
            </OptionCard>
          );
        })}
      </div>
    </motion.div>
  );
};
