import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet, getGradeUiTokens } from '../../../utils/gradeStyles.js';
import { DEMO_MODE_ENABLED } from '../../../utils/demoMode.js';
import { springTransition } from '../../../utils/motion.js';
import { Kasuku } from '../../mascot/Kasuku.js';
import { Mbweha } from '../../mascot/Mbweha.js';
import { KenyanAvatar } from '../../illustrations/KenyanAvatars.js';
import { ChunkyButton } from '../../ui/ChunkyButton.js';
import { StatChip } from '../../ui/StatChip.js';

export interface SaveProgressStepProps {
  gradeNum: GradeTheme;
  styles: GradeStyleSet;
  language: 'en' | 'sw';
  onAcceptSave: () => void;
  onSkipSave: () => void;
}

export const SaveProgressStep: React.FC<SaveProgressStepProps> = ({
  gradeNum,
  language,
  onAcceptSave,
  onSkipSave
}) => {
  const tokens = getGradeUiTokens(gradeNum);

  return (
    <motion.div
      key="save-progress-step"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={springTransition}
      className="text-center space-y-5 max-w-sm mx-auto"
    >
      <div className="flex flex-col items-center justify-center">
        {gradeNum === '3' ? (
          <Kasuku
            mood="cheering"
            size={130}
            speechText={language === 'sw' ? 'Hifadhi nyota zako zote!' : 'Save your stars so they stay safe!'}
          />
        ) : gradeNum === '4' ? (
          <Mbweha
            mood="cheering"
            size={130}
            speechText={language === 'sw' ? 'Hifadhi ushindi wako!' : 'Save your story progress!'}
          />
        ) : gradeNum === '5' ? (
          <KenyanAvatar avatarId="amina" size={96} grade="5" level={2} />
        ) : (
          <KenyanAvatar avatarId="juma" size={92} grade="6" level={3} />
        )}
      </div>

      <div className="space-y-2">
        <h2 className="text-2xl sm:text-3xl font-black font-display" style={{ color: tokens.headingText }}>
          {language === 'sw' ? 'Hifadhi Maendeleo Yako!' : 'Save Your Progress!'}
        </h2>
        <p className="text-sm font-bold leading-relaxed" style={{ color: tokens.mutedText }}>
          {language === 'sw'
            ? 'Mwombe mzazi au mlezi akusaidie kuhifadhi ushindi wako ili usipotee.'
            : "Ask a parent or guardian to help save your progress so it's never lost."}
        </p>
      </div>

      {/* Earned Rewards via StatChip */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <StatChip type="xp" value="25 XP" grade={gradeNum} />
        <StatChip type="coins" value="10" grade={gradeNum} />
        <StatChip type="streak" value="1" grade={gradeNum} />
      </div>

      <div className="pt-2 space-y-3">
        <ChunkyButton grade={gradeNum} variant="primary" onClick={onAcceptSave}>
          {language === 'sw' ? 'Hifadhi na Mzazi' : 'Save with Parent'}
        </ChunkyButton>

        {DEMO_MODE_ENABLED && (
          <button
            type="button"
            onClick={onSkipSave}
            style={{ color: tokens.mutedText }}
            className="w-full py-2.5 min-h-[44px] text-sm font-extrabold hover:underline cursor-pointer"
          >
            {language === 'sw' ? 'Baadaye (Gundua kama Mgeni)' : 'Later (Explore as Guest)'}
          </button>
        )}
      </div>
    </motion.div>
  );
};
