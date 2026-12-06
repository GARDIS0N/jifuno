import React, { useState } from 'react';
import { Check } from 'lucide-react';
import {
  EducationStageKey,
  getGradeById,
  getGradesGroupedByStage
} from '../../config/gradesConfig.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { GradeTheme } from '../../utils/themeManager.js';

export interface StageGradePickerProps {
  selectedGradeId: string;
  onSelectGrade: (gradeId: string) => void;
  language?: 'en' | 'sw';
  activeThemeGrade?: GradeTheme | string;
}

/**
 * Configurable Stage-Grouped Grade Selector (Grades 1-9+):
 * Groups grades cleanly into Lower Primary (1-3), Upper Primary (4-6),
 * and Junior School (7-9) — or any future stage registered in gradesConfig.
 */
export const StageGradePicker: React.FC<StageGradePickerProps> = ({
  selectedGradeId,
  onSelectGrade,
  language = 'en',
  activeThemeGrade
}) => {
  const grouped = getGradesGroupedByStage();
  const initialStageKey: EducationStageKey =
    getGradeById(selectedGradeId)?.stageKey || grouped[0]?.stage.key || 'lower_primary';

  const [activeStageKey, setActiveStageKey] = useState<EducationStageKey>(initialStageKey);
  const tokens = getGradeUiTokens(activeThemeGrade ?? selectedGradeId);

  const activeGroup =
    grouped.find(g => g.stage.key === activeStageKey) || grouped[0];

  return (
    <div className="space-y-3" data-testid="stage-grade-picker">
      {/* Stage Tabs */}
      <div
        role="tablist"
        aria-label={language === 'sw' ? 'Ngazi za Elimu' : 'Education Stages'}
        className="grid grid-cols-3 gap-2"
      >
        {grouped.map(({ stage }) => {
          const isSelectedStage = stage.key === activeGroup?.stage.key;
          const border = isSelectedStage ? tokens.primaryEdge : tokens.chipBorder;
          return (
            <button
              key={stage.id}
              type="button"
              role="tab"
              aria-selected={isSelectedStage}
              onClick={() => setActiveStageKey(stage.key)}
              style={{
                backgroundColor: isSelectedStage ? tokens.primary : tokens.chipBg,
                color: isSelectedStage ? tokens.primaryText : tokens.chipText,
                borderTopColor: border,
                borderLeftColor: border,
                borderRightColor: border,
                borderBottomColor: border,
                minHeight: 48
              }}
              className="px-2.5 py-2 rounded-2xl border-2 border-b-[4px] text-xs font-black leading-tight cursor-pointer transition-transform active:translate-y-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {language === 'sw' ? stage.nameSw : stage.name}
            </button>
          );
        })}
      </div>

      {/* Grades inside Selected Stage */}
      {activeGroup && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {activeGroup.grades.map(g => {
            const isSelected = g.id === selectedGradeId;
            const gTokens = getGradeUiTokens(g.themeKey);
            const border = isSelected ? gTokens.primary : gTokens.neutralBorder;
            return (
              <button
                key={g.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectGrade(g.id)}
                style={{
                  backgroundColor: gTokens.pageBg,
                  color: gTokens.headingText,
                  borderTopColor: border,
                  borderLeftColor: border,
                  borderRightColor: border,
                  borderBottomColor: gTokens.primaryEdge,
                  borderRadius: gTokens.cardRadius,
                  minHeight: Math.max(76, gTokens.minTouchTarget)
                }}
                className="p-3.5 border-2 border-b-[5px] text-left flex items-center justify-between gap-2 cursor-pointer transition-transform active:translate-y-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <div className="min-w-0">
                  <div
                    className="font-black text-base leading-tight"
                    style={{ fontFamily: gTokens.fontDisplay }}
                  >
                    {language === 'sw' ? g.labelSw : g.label}
                  </div>
                  <div className="text-xs font-bold truncate" style={{ color: gTokens.mutedText }}>
                    {gTokens.themeName}
                  </div>
                </div>
                {isSelected && (
                  <span
                    style={{
                      backgroundColor: gTokens.primary,
                      color: gTokens.primaryText
                    }}
                    className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default StageGradePicker;
