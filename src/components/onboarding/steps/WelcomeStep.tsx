import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { getGradeUiTokens } from '../../../utils/gradeStyles.js';
import { springTransition } from '../../../utils/motion.js';
import { Buddy, BuddyAccessory, BUDDY_META, getBuddyForGrade } from '../../mascot/Buddy.js';
import { ChunkyButton } from '../../ui/ChunkyButton.js';

export interface WelcomeStepProps {
  gradeNum: GradeTheme;
  buddyAccessory?: BuddyAccessory;
  language: 'en' | 'sw';
  reducedMotion: boolean;
  onStart: () => void;
  onOpenLogin: () => void;
}

export const WelcomeStep: React.FC<WelcomeStepProps> = ({
  gradeNum,
  buddyAccessory = 'none',
  language,
  reducedMotion,
  onStart,
  onOpenLogin
}) => {
  const tokens = getGradeUiTokens(gradeNum);
  const buddyId = getBuddyForGrade(gradeNum);
  const buddy = BUDDY_META[buddyId];

  const headline =
    language === 'sw'
      ? `Jambo! Mimi ni ${buddy.name}.`
      : `Jambo! I'm ${buddy.name}.`;

  const subtitle =
    language === 'sw'
      ? 'Jifunze masomo ya CBC ya Kenya kwa michezo, Shilingi na safari za kila siku!'
      : "Learn Kenya's CBC curriculum through fun lessons, Shilingi rewards, and daily quests!";

  const speechLine =
    language === 'sw' ? 'Karibu Jifuno! Tuanze kujifunza!' : "Welcome to Jifuno! Let's learn!";

  return (
    <motion.div
      key="welcome-step"
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reducedMotion ? undefined : { opacity: 0, y: -12 }}
      transition={springTransition}
      className="text-center space-y-6 max-w-md mx-auto pt-2"
    >
      <div className="flex flex-col items-center justify-center gap-2">
        <Buddy
          character={buddyId}
          emotion="happy"
          size="lg"
          accessory={buddyAccessory}
          speechText={speechLine}
        />
      </div>

      <div className="space-y-2">
        <h1
          className="font-bold leading-tight font-display"
          style={{
            color: tokens.headingText,
            fontSize: 'var(--text-screen-title, 30px)',
            fontFamily: tokens.fontDisplay
          }}
        >
          {headline}
        </h1>
        <p
          className="text-base font-semibold leading-relaxed"
          style={{ color: tokens.mutedText }}
        >
          {subtitle}
        </p>
      </div>

      <div className="pt-2 space-y-3">
        <ChunkyButton variant="primary" grade={gradeNum} onClick={onStart}>
          {language === 'sw' ? 'Anza Kujifunza' : 'Start learning'}
        </ChunkyButton>

        <ChunkyButton variant="secondary" grade={gradeNum} onClick={onOpenLogin}>
          {language === 'sw' ? 'Tayari nina akaunti' : 'I already have an account'}
        </ChunkyButton>
      </div>
    </motion.div>
  );
};
