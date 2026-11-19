import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet } from '../../../utils/gradeStyles.js';
import { springTransition } from '../../../utils/motion.js';
import { Mbweha } from '../../mascot/Mbweha.js';
import { StorybookScene } from '../../illustrations/StorybookScenes.js';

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
  styles,
  grades,
  selectedGradeId,
  language,
  onSelectGrade
}) => (
  <motion.div
    key="grade-step"
    initial={{ opacity: 0, x: 20 }}
    animate={{ opacity: 1, x: 0 }}
    exit={{ opacity: 0, x: -20 }}
    transition={springTransition}
    className="space-y-4"
  >
    {gradeNum === '4' ? (
      <div className="rounded-[22px] overflow-hidden border border-[#DCC9AC] bg-white shadow-[0_10px_24px_rgba(79,53,194,0.18)] mb-2 relative">
        <StorybookScene sceneId="savannah" height={130} parallax waveColor="#FFFFFF" />
        <div className="absolute -bottom-2 right-2 z-10 pointer-events-none">
          <Mbweha mood="curious" size={120} />
        </div>
        <div className="p-3 text-center bg-white">
          <h2 className="text-xl sm:text-2xl font-black text-[#1A1A2E] font-display">
            {language === 'sw' ? 'Uko gredi gani?' : 'Which grade are you in?'}
          </h2>
          <p className="text-xs text-[#4A4A6A] font-semibold">
            {language === 'sw'
              ? 'Chagua gredi yako kuanzisha mazingira maalum ya hadithi'
              : 'Choose your grade to explore a personalized story world'}
          </p>
        </div>
      </div>
    ) : (
      <div className="text-center space-y-1">
        <h2 className={`text-2xl font-black font-display ${styles.heading}`}>
          {language === 'sw' ? 'Uko gredi gani?' : 'Which grade are you in?'}
        </h2>
        <p className={`text-xs font-semibold ${styles.mutedText}`}>
          {language === 'sw'
            ? 'Chagua gredi yako kuanzisha mazingira maalum ya masomo'
            : 'Choose your grade to unlock a personalized learning environment'}
        </p>
      </div>
    )}

    <div className="grid grid-cols-1 gap-3 pt-2">
      {grades.map(g => {
        const isSelected = selectedGradeId === g.id;
        return (
          <button
            key={g.id}
            type="button"
            onClick={e => onSelectGrade(g.id, e)}
            className={`w-full min-h-[64px] p-4 text-left transition-all active:scale-98 cursor-pointer flex items-center justify-between ${
              isSelected ? styles.selectedCard : styles.card
            }`}
          >
            <div className="flex items-center gap-3.5">
              <span
                className={`text-3xl p-2 rounded-xl border ${
                  gradeNum === '3'
                    ? 'bg-[#FFD84D] border-[#FFC21A]'
                    : gradeNum === '4'
                    ? 'bg-[#3A27B0] text-white border-[#4F3CD0]'
                    : gradeNum === '5'
                    ? 'bg-white border-2 border-[#0D0D0D]'
                    : 'bg-[#E3DEFF] border-[#D6D6E2]'
                }`}
              >
                {g.icon}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className={`font-black text-base ${gradeNum === '4' && isSelected ? 'text-white' : 'text-[#161622]'}`}>
                    {g.name}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      gradeNum === '3'
                        ? 'bg-[#FFC21A] text-[#1A1A2E]'
                        : gradeNum === '4'
                        ? 'bg-[#FFC400] text-[#1A1A2E]'
                        : gradeNum === '5'
                        ? 'bg-[#0D0D0D] text-[#FFD60A] font-black'
                        : 'bg-[#CFC7FF] text-[#161622] font-bold'
                    }`}
                  >
                    {g.ageRange}
                  </span>
                </div>
                <p className={`text-xs mt-0.5 ${gradeNum === '4' && isSelected ? 'text-white/95 font-medium' : 'text-[#3D3D5C] font-semibold'}`}>
                  {language === 'sw' ? g.descSw : g.descEn}
                </p>
                <span
                  className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${
                    gradeNum === '4' && isSelected
                      ? 'bg-[#FFC400] text-[#1A1A2E]'
                      : gradeNum === '5' && isSelected
                      ? 'bg-[#0D0D0D] text-[#FFD60A]'
                      : 'bg-surface text-foreground border border-line'
                  }`}
                >
                  {g.badge}
                </span>
              </div>
            </div>
            <span
              className={`text-lg font-bold ${
                gradeNum === '3'
                  ? 'text-[#5B3FD9]'
                  : gradeNum === '4'
                  ? isSelected
                    ? 'text-[#FFC400]'
                    : 'text-[#4F35C2]'
                  : gradeNum === '5'
                  ? 'text-[#1A1A1A]'
                  : 'text-[#4A34E0]'
              }`}
            >
              ➔
            </span>
          </button>
        );
      })}
    </div>
  </motion.div>
);
