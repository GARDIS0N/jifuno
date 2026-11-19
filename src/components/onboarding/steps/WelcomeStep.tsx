import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { getGradeUiTokens } from '../../../utils/gradeStyles.js';
import { springTransition } from '../../../utils/motion.js';
import { Kasuku } from '../../mascot/Kasuku.js';
import { Mbweha } from '../../mascot/Mbweha.js';
import { KenyanAvatar } from '../../illustrations/KenyanAvatars.js';
import { StudentPencilIllustration } from '../../illustrations/StudentPencilIllustration.js';
import { ChunkyButton } from '../../ui/ChunkyButton.js';

export interface WelcomeStepProps {
  gradeNum: GradeTheme;
  language: 'en' | 'sw';
  reducedMotion: boolean;
  onStart: () => void;
  onOpenLogin: () => void;
}

export const WelcomeStep: React.FC<WelcomeStepProps> = ({
  gradeNum,
  language,
  reducedMotion,
  onStart,
  onOpenLogin
}) => {
  const tokens = getGradeUiTokens(gradeNum);

  const headline =
    gradeNum === '3'
      ? language === 'sw'
        ? 'Jambo! Mimi ni Kasuku.'
        : "Hi! I'm Kasuku."
      : gradeNum === '4'
      ? language === 'sw'
        ? 'Jambo! Mimi ni Mbweha.'
        : "Jambo! I'm Mbweha."
      : gradeNum === '5'
      ? language === 'sw'
        ? 'Jifuno Arcade: Gredi ya 5'
        : 'Jifuno Arcade: Grade 5'
      : language === 'sw'
      ? 'Karibu Chuo cha Gredi ya 6'
      : 'CBC Grade 6 Academy';

  const subtitle =
    gradeNum === '3'
      ? language === 'sw'
        ? 'Jifunze masomo ya CBC ya Kenya kwa michezo na changamoto za kila siku!'
        : "Learn Kenya's CBC curriculum through fun games and daily quests!"
      : gradeNum === '4'
      ? language === 'sw'
        ? 'Ingia katika ulimwengu wa hadithi na masomo ya CBC ya Gredi ya 4!'
        : 'Explore Kenyan storybook quests built for Grade 4 CBC!'
      : gradeNum === '5'
      ? language === 'sw'
        ? 'Pata XP, fungua beji na shinda kila ngazi ya CBC!'
        : 'Level up your CBC skills, earn XP, and unlock badges!'
      : language === 'sw'
      ? 'Masomo ya kiwango cha juu na maandalizi ya tathmini ya CBC.'
      : 'Focused CBC curriculum practice and daily progress tracking.';

  const speechLine =
    language === 'sw' ? 'Karibu Jifuno! Tuanze kujifunza!' : "Welcome to Jifuno! Let's learn!";

  return (
    <motion.div
      key="welcome-step"
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reducedMotion ? undefined : { opacity: 0, y: -12 }}
      transition={springTransition}
      className="text-center space-y-6 max-w-sm mx-auto pt-2"
    >
      {/* Grade Mascot & Speech Bubble */}
      <div className="flex flex-col items-center justify-center gap-2">
        {gradeNum === '3' ? (
          <Kasuku mood="waving" size={160} speechText={speechLine} />
        ) : gradeNum === '4' ? (
          <Mbweha mood="peeking" size={145} speechText={speechLine} />
        ) : gradeNum === '5' ? (
          <div className="flex flex-col items-center gap-3">
            <div
              className="rounded-2xl border-2 px-4 py-2 text-sm font-extrabold"
              style={{
                backgroundColor: tokens.neutralBg,
                borderColor: tokens.neutralBorder,
                color: tokens.neutralText
              }}
            >
              {speechLine}
            </div>
            <KenyanAvatar avatarId="amina" size={110} grade="5" level={1} />
          </div>
        ) : (
          <StudentPencilIllustration size={190} minHeight={180} variant="welcome" />
        )}
      </div>

      {/* Headline & Subtext */}
      <div className="space-y-2">
        <h1
          className="text-3xl font-black leading-tight font-display"
          style={{ color: tokens.headingText }}
        >
          {headline}
        </h1>
        <p
          className="text-sm sm:text-base font-bold leading-relaxed"
          style={{ color: tokens.mutedText }}
        >
          {subtitle}
        </p>
      </div>

      {/* Primary & Secondary ChunkyButtons */}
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
