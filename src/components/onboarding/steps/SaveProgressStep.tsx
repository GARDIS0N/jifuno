import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet, getGradeUiTokens } from '../../../utils/gradeStyles.js';
import { DEMO_MODE_ENABLED } from '../../../utils/demoMode.js';
import { springTransition } from '../../../utils/motion.js';
import { Buddy, BuddyAccessory, BUDDY_META, getBuddyForGrade } from '../../mascot/Buddy.js';
import { ChunkyButton } from '../../ui/ChunkyButton.js';
import { StatChip } from '../../ui/StatChip.js';

export interface SaveProgressStepProps {
  gradeNum: GradeTheme;
  styles: GradeStyleSet;
  buddyAccessory?: BuddyAccessory;
  language: 'en' | 'sw';
  onAcceptSave: () => void;
  onSkipSave: () => void;
  onNavigateLegal?: (page: 'privacy' | 'terms') => void;
}

export const SaveProgressStep: React.FC<SaveProgressStepProps> = ({
  gradeNum,
  buddyAccessory = 'none',
  language,
  onAcceptSave,
  onSkipSave,
  onNavigateLegal
}) => {
  const tokens = getGradeUiTokens(gradeNum);
  const buddyId = getBuddyForGrade(gradeNum);
  const buddyMeta = BUDDY_META[buddyId];

  return (
    <motion.div
      key="save-progress-step"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={springTransition}
      className="text-center space-y-5 max-w-md mx-auto"
    >
      <div className="flex flex-col items-center justify-center gap-2">
        <Buddy
          character={buddyId}
          emotion="celebrating"
          size="lg"
          accessory={buddyAccessory}
          ariaLabel={`${buddyMeta.name} celebrating`}
        />
        <span
          className="px-3.5 py-1.5 rounded-full text-xs font-extrabold border-2"
          style={{
            backgroundColor: tokens.chipBg,
            borderColor: tokens.chipBorder,
            color: tokens.chipText
          }}
        >
          {language === 'sw'
            ? `${buddyMeta.name}: Hifadhi nyota na Shilingi zako!`
            : `${buddyMeta.name}: Keep your stars and Shilingi safe!`}
        </span>
      </div>

      <div className="space-y-2">
        <h2 className="text-2xl sm:text-3xl font-black font-display" style={{ color: tokens.headingText }}>
          {language === 'sw' ? 'Hifadhi Maendeleo Yako!' : 'Save Your Progress!'}
        </h2>
        <p className="text-sm font-bold leading-relaxed" style={{ color: tokens.mutedText }}>
          {language === 'sw'
            ? 'Mwombe mzazi au mlezi akusaidie kuhifadhi ushindi wako ili usipotee.'
            : 'Ask a parent or guardian to save your rewards before finishing.'}
        </p>
      </div>

      {/* Chapter 5 Earned Rewards: 25 XP, 10 Shilingi, 1-Day Streak */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <StatChip type="xp" value="25 XP" grade={gradeNum} label="25 XP" />
        <StatChip type="coins" value="10 Shilingi" grade={gradeNum} label="10 Shilingi" />
        <StatChip
          type="streak"
          value={language === 'sw' ? 'Siku 1' : '1-Day Streak'}
          grade={gradeNum}
          label="1-Day Streak"
        />
      </div>

      <div className="pt-2 space-y-2.5">
        <ChunkyButton grade={gradeNum} variant="primary" onClick={onAcceptSave}>
          {language === 'sw' ? 'Hifadhi na Mzazi' : 'Save with Parent'}
        </ChunkyButton>

        <p className="text-xs font-bold" style={{ color: tokens.mutedText }}>
          {language === 'sw'
            ? 'Mtu mzima atajibu swali fupi la hesabu'
            : 'A grown-up types a quick answer'}
        </p>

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

        {onNavigateLegal && (
          <div className="flex items-center justify-center gap-4 pt-1">
            <button
              type="button"
              onClick={() => onNavigateLegal('privacy')}
              style={{ color: tokens.headingText }}
              className="text-xs font-extrabold underline min-h-[36px] px-2 cursor-pointer"
            >
              {language === 'sw' ? 'Faragha (Privacy)' : 'Privacy Policy'}
            </button>
            <button
              type="button"
              onClick={() => onNavigateLegal('terms')}
              style={{ color: tokens.headingText }}
              className="text-xs font-extrabold underline min-h-[36px] px-2 cursor-pointer"
            >
              {language === 'sw' ? 'Masharti (Terms)' : 'Terms of Use'}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};
