import React from 'react';
import { getActiveStages, getGradeById } from '../../config/gradesConfig.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';

export interface DraftGradeBannerProps {
  gradeId: string;
  language?: 'en' | 'sw';
  hasLivePublishedMissions?: boolean;
}

/**
 * Honest learner-facing banner for configured grades whose official KICD
 * curriculum packs are still in DRAFT verification and have no live verified missions yet.
 * Returns null for grades with published banks (Grades 3-6) or live verified missions.
 */
export const DraftGradeBanner: React.FC<DraftGradeBannerProps> = ({
  gradeId,
  language = 'en',
  hasLivePublishedMissions = false
}) => {
  const gradeCfg = getGradeById(gradeId);
  if (!gradeCfg) return null;

  // Hide banner when grade has either static Grades 3-6 packs or live verified Supabase missions
  const hasPublishedBank = (gradeCfg.gradeNumber >= 3 && gradeCfg.gradeNumber <= 6) || hasLivePublishedMissions;
  if (hasPublishedBank) return null;

  const stageCfg = getActiveStages().find(s => s.key === gradeCfg.stageKey);
  const tokens = getGradeUiTokens(gradeCfg.themeKey);

  return (
    <div
      data-testid="draft-grade-banner"
      style={{
        backgroundColor: tokens.neutralBg,
        borderColor: tokens.primary,
        borderRadius: tokens.cardRadius
      }}
      className="mb-4 p-4 border-2 space-y-2 text-left"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            style={{
              backgroundColor: tokens.primary,
              color: tokens.primaryText
            }}
            className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider"
          >
            {language === 'sw' ? (stageCfg?.nameSw || 'Mtaala wa CBC') : (stageCfg?.name || 'CBC Stage')}
            {' · '}
            {language === 'sw' ? gradeCfg.labelSw : gradeCfg.label}
          </span>
          <span
            style={{
              backgroundColor: tokens.chipBg,
              color: tokens.chipText
            }}
            className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase"
          >
            {tokens.themeName}
          </span>
        </div>

        {gradeCfg.featureFlags.sbaProjects && (
          <span
            style={{
              backgroundColor: tokens.chipBg,
              color: tokens.chipText
            }}
            className="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
          >
            {language === 'sw'
              ? 'Miradi ya SBA ya Junior School Tayari'
              : 'Junior School SBA & Competency Ready'}
          </span>
        )}
      </div>

      <p
        className="text-xs font-semibold leading-relaxed"
        style={{ color: tokens.cardHeadingText }}
      >
        {language === 'sw'
          ? `Vifurushi rasmi vya KICD vya ${gradeCfg.labelSw} viko katika hatua ya uhakiki (DRAFT). Wakati huohuo, endelea na mazoezi ya daraja hapa chini — XP, Shilingi na mfululizo wako zote zinahifadhiwa salama.`
          : `Official KICD learning packs for ${gradeCfg.label} are currently in verification (DRAFT). While they are being finalized, you can practise bridge revision quests below — all your XP, Shilingi, and streaks are preserved.`}
      </p>
    </div>
  );
};

export default DraftGradeBanner;
