import React, { useMemo, useState } from 'react';
import { getGradeById } from '../../config/gradesConfig.js';
import { sound } from '../../utils/soundEffects.js';

type ReligiousEducationStream = 'CRE' | 'IRE' | 'HRE';

export interface GradeLearningAreaItem {
  code: string;
  name: string;
  nameSw: string;
  icon: string;
  accentBg: string;
  accentText: string;
  strandsPreview: string[];
  status: 'UNDER_REVIEW' | 'IN_DEVELOPMENT';
  statusNote: string;
  statusNoteSw: string;
}

const LOWER_PRIMARY_AREAS = (stream: ReligiousEducationStream): GradeLearningAreaItem[] => [
  {
    code: 'MATH',
    name: 'Mathematics Activities',
    nameSw: 'Shughuli za Hisabati',
    icon: '🔢',
    accentBg: 'bg-amber-100 dark:bg-amber-950/60',
    accentText: 'text-amber-900 dark:text-amber-200',
    strandsPreview: ['Numbers', 'Measurement', 'Geometry'],
    status: 'IN_DEVELOPMENT',
    statusNote: 'Registered CBC scope · Interactive lessons in development',
    statusNoteSw: 'Mtaala umesajiliwa · Masomo yanatayarishwa'
  },
  {
    code: 'ENG',
    name: 'English Language Activities',
    nameSw: 'Shughuli za Kiingereza',
    icon: '📖',
    accentBg: 'bg-sky-100 dark:bg-sky-950/60',
    accentText: 'text-sky-900 dark:text-sky-200',
    strandsPreview: ['Listening & Speaking', 'Reading', 'Language Use', 'Writing'],
    status: 'IN_DEVELOPMENT',
    statusNote: 'Registered CBC scope · Interactive lessons in development',
    statusNoteSw: 'Mtaala umesajiliwa · Masomo yanatayarishwa'
  },
  {
    code: 'KISW',
    name: 'Kiswahili Language Activities',
    nameSw: 'Shughuli za Kiswahili',
    icon: '🇰🇪',
    accentBg: 'bg-emerald-100 dark:bg-emerald-950/60',
    accentText: 'text-emerald-900 dark:text-emerald-200',
    strandsPreview: ['Kusikiliza na Kuzungumza', 'Kusoma', 'Kuandika', 'Sarufi'],
    status: 'IN_DEVELOPMENT',
    statusNote: 'Registered CBC scope · Interactive lessons in development',
    statusNoteSw: 'Mtaala umesajiliwa · Masomo yanatayarishwa'
  },
  {
    code: 'ENV',
    name: 'Environmental Activities',
    nameSw: 'Shughuli za Mazingira',
    icon: '🌿',
    accentBg: 'bg-lime-100 dark:bg-lime-950/60',
    accentText: 'text-lime-900 dark:text-lime-200',
    strandsPreview: ['Social Environment', 'Natural Environment', 'Resources'],
    status: 'IN_DEVELOPMENT',
    statusNote: 'Registered CBC scope · Interactive lessons in development',
    statusNoteSw: 'Mtaala umesajiliwa · Masomo yanatayarishwa'
  },
  {
    code: 'INDIG',
    name: 'Indigenous Language Activities',
    nameSw: 'Lugha za Asili',
    icon: '🗣️',
    accentBg: 'bg-orange-100 dark:bg-orange-950/60',
    accentText: 'text-orange-900 dark:text-orange-200',
    strandsPreview: ['Listening & Speaking', 'Reading', 'Writing'],
    status: 'IN_DEVELOPMENT',
    statusNote: 'Registered CBC scope · Interactive lessons in development',
    statusNoteSw: 'Mtaala umesajiliwa · Masomo yanatayarishwa'
  },
  {
    code: 'CREATIVE',
    name: 'Creative Activities',
    nameSw: 'Shughuli za Ubunifu',
    icon: '🎨',
    accentBg: 'bg-pink-100 dark:bg-pink-950/60',
    accentText: 'text-pink-900 dark:text-pink-200',
    strandsPreview: ['Creating & Executing', 'Performing & Displaying', 'Appreciation'],
    status: 'IN_DEVELOPMENT',
    statusNote: 'Registered CBC scope · Interactive lessons in development',
    statusNoteSw: 'Mtaala umesajiliwa · Masomo yanatayarishwa'
  },
  {
    code: stream,
    name:
      stream === 'IRE'
        ? 'Islamic Religious Education'
        : stream === 'HRE'
        ? 'Hindu Religious Education'
        : 'Christian Religious Education',
    nameSw:
      stream === 'IRE'
        ? 'Elimu ya Dini ya Kiislamu'
        : stream === 'HRE'
        ? 'Elimu ya Dini ya Kihindu'
        : 'Elimu ya Dini ya Kikristo',
    icon: stream === 'IRE' ? '🌙' : stream === 'HRE' ? '🪔' : '🕊️',
    accentBg: 'bg-indigo-100 dark:bg-indigo-950/60',
    accentText: 'text-indigo-900 dark:text-indigo-200',
    strandsPreview: ['Creation & Faith', 'Values & Living Together'],
    status: 'IN_DEVELOPMENT',
    statusNote: 'Registered CBC scope · Interactive lessons in development',
    statusNoteSw: 'Mtaala umesajiliwa · Masomo yanatayarishwa'
  }
];

const JUNIOR_SCHOOL_AREAS = (
  gradeId: string,
  stream: ReligiousEducationStream
): GradeLearningAreaItem[] => [
  {
    code: 'MATH',
    name: 'Mathematics',
    nameSw: 'Hisabati',
    icon: '📐',
    accentBg: 'bg-amber-100 dark:bg-amber-950/60',
    accentText: 'text-amber-900 dark:text-amber-200',
    strandsPreview: ['Numbers', 'Algebra', 'Measurements', 'Geometry', 'Data Handling'],
    status: gradeId === 'grade-7' ? 'UNDER_REVIEW' : 'IN_DEVELOPMENT',
    statusNote:
      gradeId === 'grade-7'
        ? '18 KICD-aligned lessons awaiting admin approval & publication'
        : 'Registered CBC scope · Lessons in development',
    statusNoteSw:
      gradeId === 'grade-7'
        ? 'Masomo 18 ya KICD yanasubiri ukaguzi na uchapishaji'
        : 'Mtaala umesajiliwa · Masomo yanatayarishwa'
  },
  {
    code: 'ENG',
    name: 'English',
    nameSw: 'Kiingereza',
    icon: '📚',
    accentBg: 'bg-sky-100 dark:bg-sky-950/60',
    accentText: 'text-sky-900 dark:text-sky-200',
    strandsPreview: ['Listening & Speaking', 'Reading', 'Grammar in Use', 'Writing'],
    status: 'IN_DEVELOPMENT',
    statusNote: 'Registered CBC scope · Lessons in development',
    statusNoteSw: 'Mtaala umesajiliwa · Masomo yanatayarishwa'
  },
  {
    code: 'KISW',
    name: 'Kiswahili',
    nameSw: 'Kiswahili',
    icon: '🇰🇪',
    accentBg: 'bg-emerald-100 dark:bg-emerald-950/60',
    accentText: 'text-emerald-900 dark:text-emerald-200',
    strandsPreview: ['Kusikiliza na Kuzungumza', 'Kusoma', 'Kuandika', 'Sarufi'],
    status: 'IN_DEVELOPMENT',
    statusNote: 'Registered CBC scope · Lessons in development',
    statusNoteSw: 'Mtaala umesajiliwa · Masomo yanatayarishwa'
  },
  {
    code: 'INT_SCI',
    name: 'Integrated Science',
    nameSw: 'Sayansi Jumuishi',
    icon: '🔬',
    accentBg: 'bg-teal-100 dark:bg-teal-950/60',
    accentText: 'text-teal-900 dark:text-teal-200',
    strandsPreview: ['Scientific Investigation', 'Mixtures & Elements', 'Living Things', 'Force & Energy'],
    status: 'IN_DEVELOPMENT',
    statusNote: 'Registered CBC scope · Lessons in development',
    statusNoteSw: 'Mtaala umesajiliwa · Masomo yanatayarishwa'
  },
  {
    code: 'AGRI_NUT',
    name: 'Agriculture & Nutrition',
    nameSw: 'Kilimo na Lishe',
    icon: '🌱',
    accentBg: 'bg-lime-100 dark:bg-lime-950/60',
    accentText: 'text-lime-900 dark:text-lime-200',
    strandsPreview: ['Conservation of Resources', 'Food Production', 'Hygiene & Nutrition'],
    status: 'IN_DEVELOPMENT',
    statusNote: 'Registered CBC scope · Lessons in development',
    statusNoteSw: 'Mtaala umesajiliwa · Masomo yanatayarishwa'
  },
  {
    code: 'SOC_ST',
    name: 'Social Studies',
    nameSw: 'Masomo ya Jamii',
    icon: '🌍',
    accentBg: 'bg-orange-100 dark:bg-orange-950/60',
    accentText: 'text-orange-900 dark:text-orange-200',
    strandsPreview: ['People & Population', 'Resources & Economic Activities', 'Political Systems'],
    status: 'IN_DEVELOPMENT',
    statusNote: 'Registered CBC scope · Lessons in development',
    statusNoteSw: 'Mtaala umesajiliwa · Masomo yanatayarishwa'
  },
  {
    code: 'PRE_TECH',
    name: 'Pre-Technical Studies',
    nameSw: 'Masomo ya Awali ya Ufundi',
    icon: '⚙️',
    accentBg: 'bg-slate-200 dark:bg-slate-800',
    accentText: 'text-slate-900 dark:text-slate-100',
    strandsPreview: ['Foundations & Safety', 'Communication & Drawing', 'Materials & Tools', 'Entrepreneurship'],
    status: 'IN_DEVELOPMENT',
    statusNote: 'Registered CBC scope · Lessons in development',
    statusNoteSw: 'Mtaala umesajiliwa · Masomo yanatayarishwa'
  },
  {
    code: 'CREATIVE_SPORTS',
    name: 'Creative Arts & Sports',
    nameSw: 'Sanaa za Ubunifu na Michezo',
    icon: '🎭',
    accentBg: 'bg-pink-100 dark:bg-pink-950/60',
    accentText: 'text-pink-900 dark:text-pink-200',
    strandsPreview: ['Foundations of Creative Arts', 'Creating & Performing', 'Appreciation'],
    status: 'IN_DEVELOPMENT',
    statusNote: 'Registered CBC scope · Lessons in development',
    statusNoteSw: 'Mtaala umesajiliwa · Masomo yanatayarishwa'
  },
  {
    code: stream,
    name:
      stream === 'IRE'
        ? 'Islamic Religious Education'
        : stream === 'HRE'
        ? 'Hindu Religious Education'
        : 'Christian Religious Education',
    nameSw:
      stream === 'IRE'
        ? 'Elimu ya Dini ya Kiislamu'
        : stream === 'HRE'
        ? 'Elimu ya Dini ya Kihindu'
        : 'Elimu ya Dini ya Kikristo',
    icon: stream === 'IRE' ? '🌙' : stream === 'HRE' ? '🪔' : '🕊️',
    accentBg: 'bg-indigo-100 dark:bg-indigo-950/60',
    accentText: 'text-indigo-900 dark:text-indigo-200',
    strandsPreview: ['Scriptures & Values', 'Christian/Faith Living', 'Ethics & Society'],
    status: 'IN_DEVELOPMENT',
    statusNote: 'Registered CBC scope · Lessons in development',
    statusNoteSw: 'Mtaala umesajiliwa · Masomo yanatayarishwa'
  }
];

export interface GradeLearningAreasHubProps {
  gradeId: string;
  religiousStream?: ReligiousEducationStream;
  language?: 'en' | 'sw';
}

/**
 * Grades 1–2 and 7–9 Learning-Area Discovery Hub.
 * Presents the authentic KICD CBC learning areas for the learner's grade with
 * distinct visual identities and honest publication status badges (never
 * claiming unverified or pending curriculum is published).
 */
export const GradeLearningAreasHub: React.FC<GradeLearningAreasHubProps> = ({
  gradeId,
  religiousStream = 'CRE',
  language = 'en'
}) => {
  const gradeCfg = getGradeById(gradeId);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  const areas = useMemo(() => {
    if (!gradeCfg) return [];
    if (gradeCfg.gradeNumber === 1 || gradeCfg.gradeNumber === 2) {
      return LOWER_PRIMARY_AREAS(religiousStream);
    }
    if (gradeCfg.gradeNumber >= 7 && gradeCfg.gradeNumber <= 9) {
      return JUNIOR_SCHOOL_AREAS(gradeId, religiousStream);
    }
    return [];
  }, [gradeCfg, gradeId, religiousStream]);

  if (!gradeCfg || areas.length === 0) return null;

  const isLowerPrimary = gradeCfg.gradeNumber <= 2;
  const activeArea = areas.find(a => a.code === selectedCode) || null;

  return (
    <section
      data-testid="grade-learning-areas-hub"
      className="mb-6 bg-[#FFFDF2] dark:bg-slate-900 border-2 border-[#14532D]/25 dark:border-slate-700 rounded-3xl p-4 sm:p-6 space-y-4 text-left shadow-sm"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#14532D] text-[#FFFDF2]">
              {isLowerPrimary
                ? language === 'sw'
                  ? 'Msingi wa Chini · Uvumbuzi'
                  : 'Lower Primary · Discovery'
                : language === 'sw'
                ? 'Junior School · CBC'
                : 'Junior School · CBC'}
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FACC15] text-[#14532D]">
              {areas.length} {language === 'sw' ? 'Masomo Yaliyosajiliwa' : 'Registered Learning Areas'}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1.5">
            {language === 'sw'
              ? `Masomo ya ${gradeCfg.labelSw}`
              : `${gradeCfg.label} Learning Areas`}
          </h2>
          <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mt-0.5">
            {language === 'sw'
              ? 'Gusa somo lolote kutazama mada kuu za CBC. Masomo mapya yanaongezwa pindi yanapokaguliwa.'
              : 'Tap any learning area to preview its registered CBC strands. Interactive lessons unlock as reviewers verify and publish them.'}
          </p>
        </div>
      </div>

      <div className={`grid grid-cols-1 ${isLowerPrimary ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'} gap-3`}>
        {areas.map(area => {
          const isSelected = selectedCode === area.code;
          return (
            <button
              key={area.code}
              type="button"
              onClick={() => {
                sound.playClick();
                setSelectedCode(prev => (prev === area.code ? null : area.code));
              }}
              aria-expanded={isSelected}
              className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                isSelected
                  ? 'bg-white dark:bg-slate-800 border-[#14532D] dark:border-[#FACC15] shadow-md'
                  : 'bg-white/90 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-[#14532D]/60 dark:hover:border-[#FACC15]/60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 ${area.accentBg}`}
                    aria-hidden="true"
                  >
                    {area.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-black text-slate-900 dark:text-white leading-snug">
                      {language === 'sw' ? area.nameSw : area.name}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {area.strandsPreview.length} {language === 'sw' ? 'mada kuu' : 'core strands'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/80 dark:border-slate-700">
                <span
                  className={`text-[10px] font-black uppercase tracking-wide px-2 py-0.5 rounded-full ${
                    area.status === 'UNDER_REVIEW'
                      ? 'bg-[#FACC15] text-[#14532D]'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {area.status === 'UNDER_REVIEW'
                    ? language === 'sw'
                      ? 'Inakaguliwa'
                      : 'Under Review'
                    : language === 'sw'
                    ? 'Inatayarishwa'
                    : 'In Development'}
                </span>
                <span className="text-[11px] font-bold text-[#14532D] dark:text-[#FACC15]">
                  {isSelected
                    ? language === 'sw'
                      ? 'Funga ▲'
                      : 'Hide ▲'
                    : language === 'sw'
                    ? 'Mada ▼'
                    : 'Strands ▼'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {activeArea && (
        <div
          data-testid="grade-learning-area-detail"
          className="p-4 rounded-2xl bg-white dark:bg-slate-800 border-2 border-[#14532D]/30 dark:border-[#FACC15]/40 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-lg">{activeArea.icon}</span>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {language === 'sw' ? activeArea.nameSw : activeArea.name} —{' '}
                {language === 'sw' ? 'Mada Kuu za CBC' : 'Registered CBC Strands'}
              </h3>
            </div>
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
              {language === 'sw' ? activeArea.statusNoteSw : activeArea.statusNote}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activeArea.strandsPreview.map(strand => (
              <span
                key={strand}
                className="px-2.5 py-1 rounded-xl bg-[#FFFDF2] dark:bg-slate-900 border border-[#14532D]/25 dark:border-slate-600 text-xs font-bold text-slate-800 dark:text-slate-200"
              >
                {strand}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default GradeLearningAreasHub;
