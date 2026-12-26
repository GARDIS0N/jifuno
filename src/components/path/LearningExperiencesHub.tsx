import React from 'react';
import { BookOpen, Calculator, FlaskConical, Award } from 'lucide-react';
import { GradeTheme } from '../../utils/themeManager.js';
import { JIFUNO_BRAND_COLORS } from '../../config/gradeWorlds.js';
import { sound } from '../../utils/soundEffects.js';
import type { VerifiedDbSubject } from './VerifiedGradeLearningPath.js';

export interface LearningExperiencesHubProps {
  gradeNum: GradeTheme;
  subjects: VerifiedDbSubject[];
  selectedSubjectKey: string;
  onSelectSubjectKey: (key: string) => void;
  language?: 'en' | 'sw';
}

interface ExperienceCard {
  id: string;
  titleEn: string;
  titleSw: string;
  subtitleEn: string;
  subtitleSw: string;
  accentBg: string;
  accentText: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  targetSubjectKey: string;
  questCount: number;
}

function findMatchingSubject(subjects: VerifiedDbSubject[], patterns: string[]): VerifiedDbSubject | null {
  return (
    subjects.find(s => {
      const hay = `${s.key} ${s.name} ${s.swahiliName}`.toLowerCase();
      return patterns.some(p => hay.includes(p));
    }) || null
  );
}

/**
 * Learner-Facing Content Discovery & Learning Experiences Hub (Phases F–H).
 * Surfaces Reading Library, Math Challenge Lab, Science & Practical Lab, and
 * Revision & Exam Prep strictly from the learner's own grade's verified subjects.
 * Zero cross-grade leakage.
 */
export const LearningExperiencesHub: React.FC<LearningExperiencesHubProps> = ({
  gradeNum,
  subjects,
  selectedSubjectKey,
  onSelectSubjectKey,
  language = 'en'
}) => {
  const gradeNumber = parseInt(gradeNum, 10) || 1;
  const readingSubj = findMatchingSubject(subjects, ['eng', 'kisw', 'kiingereza']);
  const mathSubj = findMatchingSubject(subjects, ['math', 'hisabati']);
  const scienceSubj = findMatchingSubject(subjects, ['sci', 'env', 'agri', 'sayansi', 'mazingira']);
  const totalMissions = subjects.reduce((sum, s) => sum + s.missionCount, 0);

  const examLabelEn =
    gradeNumber === 6
      ? 'KPSEA Revision'
      : gradeNumber === 9
      ? 'KJSEA Revision'
      : 'Mixed Revision';
  const examLabelSw =
    gradeNumber === 6
      ? 'Marudio ya KPSEA'
      : gradeNumber === 9
      ? 'Marudio ya KJSEA'
      : 'Marudio ya Mada';

  const cards: ExperienceCard[] = [
    {
      id: 'reading-library',
      titleEn: 'Reading Library',
      titleSw: 'Maktaba ya Kusoma',
      subtitleEn: readingSubj ? `${readingSubj.name} stories & language` : 'Stories, grammar & comprehension',
      subtitleSw: readingSubj ? `Hadithi na lugha (${readingSubj.swahiliName})` : 'Hadithi, sarufi na ufahamu',
      accentBg: JIFUNO_BRAND_COLORS.kiswahiliTeal,
      accentText: '#FFFFFF',
      Icon: BookOpen,
      targetSubjectKey: readingSubj?.key || 'all',
      questCount: readingSubj?.missionCount || totalMissions
    },
    {
      id: 'math-lab',
      titleEn: 'Math Lab',
      titleSw: 'Maabara ya Hisabati',
      subtitleEn: 'Numbers, puzzles & word problems',
      subtitleSw: 'Nambari, mafumbo na mahesabu',
      accentBg: JIFUNO_BRAND_COLORS.forestGreen,
      accentText: '#FFFDF2',
      Icon: Calculator,
      targetSubjectKey: mathSubj?.key || 'all',
      questCount: mathSubj?.missionCount || totalMissions
    },
    {
      id: 'science-lab',
      titleEn: 'Science & Practical',
      titleSw: 'Sayansi na Vitendo',
      subtitleEn: scienceSubj ? `${scienceSubj.name} discovery` : 'Experiments & nature challenges',
      subtitleSw: scienceSubj ? `Ugunduzi wa ${scienceSubj.swahiliName}` : 'Majaribio na mazingira',
      accentBg: '#0F766E',
      accentText: '#FFFDF2',
      Icon: FlaskConical,
      targetSubjectKey: scienceSubj?.key || 'all',
      questCount: scienceSubj?.missionCount || totalMissions
    },
    {
      id: 'revision-prep',
      titleEn: examLabelEn,
      titleSw: examLabelSw,
      subtitleEn: `All Grade ${gradeNumber} strands mixed`,
      subtitleSw: `Mada zote za Gredi ${gradeNumber}`,
      accentBg: JIFUNO_BRAND_COLORS.sunshineYellow,
      accentText: JIFUNO_BRAND_COLORS.forestGreen,
      Icon: Award,
      targetSubjectKey: 'all',
      questCount: totalMissions
    }
  ];

  if (subjects.length === 0) return null;

  return (
    <section
      data-testid="learning-experiences-hub"
      aria-label={language === 'sw' ? 'Vituo vya Kujifunza' : 'Learning Experiences'}
      className="space-y-2.5"
    >
      <div className="flex items-center justify-between px-1">
        <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
          {language === 'sw' ? 'Vituo vya Kujifunza na Marudio' : 'Explore Learning Experiences'}
        </h3>
        <span className="text-[11px] font-extrabold text-muted-foreground">
          Grade {gradeNumber}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {cards.map(card => {
          const Icon = card.Icon;
          const isActive =
            card.targetSubjectKey === 'all'
              ? selectedSubjectKey === 'all' && card.id === 'revision-prep'
              : selectedSubjectKey === card.targetSubjectKey;

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                sound.playClick();
                onSelectSubjectKey(card.targetSubjectKey);
              }}
              className={`text-left rounded-2xl p-3 bg-card border-2 transition-all cursor-pointer flex flex-col justify-between gap-2 shadow-xs ${
                isActive
                  ? 'border-[#14532D] ring-2 ring-[#FACC15]/70'
                  : 'border-line hover:border-[#14532D]/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  style={{ backgroundColor: card.accentBg, color: card.accentText }}
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                >
                  <Icon className="w-4 h-4 stroke-[2.5]" aria-hidden={true} />
                </span>
                <span className="text-[10px] font-black tabular-nums px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#14532D]">
                  {card.questCount}Q
                </span>
              </div>
              <div>
                <div className="text-xs font-black text-foreground leading-tight">
                  {language === 'sw' ? card.titleSw : card.titleEn}
                </div>
                <div className="text-[10px] font-semibold text-muted-foreground line-clamp-2 mt-0.5">
                  {language === 'sw' ? card.subtitleSw : card.subtitleEn}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default LearningExperiencesHub;
