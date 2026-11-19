import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet, getGradeUiTokens } from '../../../utils/gradeStyles.js';
import { springTransition } from '../../../utils/motion.js';
import { Kasuku } from '../../mascot/Kasuku.js';
import { Mbweha } from '../../mascot/Mbweha.js';
import { KenyanAvatar } from '../../illustrations/KenyanAvatars.js';
import { ChunkyButton } from '../../ui/ChunkyButton.js';

export interface NameStepProps {
  gradeNum: GradeTheme;
  styles: GradeStyleSet;
  learnerName: string;
  language: 'en' | 'sw';
  onChangeName: (name: string) => void;
  onConfirmName: (e?: React.FormEvent) => void;
  onSkipName: () => void;
}

export const NameStep: React.FC<NameStepProps> = ({
  gradeNum,
  learnerName,
  language,
  onChangeName,
  onConfirmName,
  onSkipName
}) => {
  const tokens = getGradeUiTokens(gradeNum);
  const hasName = Boolean(learnerName.trim());

  return (
    <motion.div
      key="name-step"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={springTransition}
      className="space-y-5"
    >
      {/* Mascot + Speech Bubble */}
      <div className="flex items-center gap-3">
        <div className="shrink-0">
          {gradeNum === '3' ? (
            <Kasuku mood="happy" size={68} />
          ) : gradeNum === '4' ? (
            <Mbweha mood="peeking" size={68} />
          ) : gradeNum === '5' ? (
            <KenyanAvatar avatarId="amina" size={64} grade="5" level={1} />
          ) : (
            <KenyanAvatar avatarId="juma" size={60} grade="6" level={2} />
          )}
        </div>
        <div
          className="flex-1 rounded-2xl border-2 px-4 py-3 text-left"
          style={{
            backgroundColor: tokens.neutralBg,
            borderColor: tokens.neutralBorder,
            color: tokens.neutralText
          }}
        >
          <h2 className="text-lg sm:text-xl font-black font-display leading-snug">
            {language === 'sw' ? 'Unaitwa nani?' : "What's your name?"}
          </h2>
          <p className="text-xs font-semibold mt-0.5" style={{ color: tokens.cardMutedText }}>
            {language === 'sw' ? 'Jina la kwanza linatosha kabisa!' : 'A first name or nickname is fine!'}
          </p>
        </div>
      </div>

      <form onSubmit={onConfirmName} className="space-y-4">
        <label htmlFor="learner-name" className="sr-only">
          {language === 'sw' ? 'Jina la kwanza la mwanafunzi' : "Child's first name or nickname"}
        </label>
        <input
          id="learner-name"
          type="text"
          value={learnerName}
          onChange={e => onChangeName(e.target.value)}
          placeholder={language === 'sw' ? 'Mfano: Amina' : 'e.g. Amina'}
          maxLength={30}
          autoComplete="off"
          style={{
            backgroundColor: tokens.neutralBg,
            borderColor: hasName ? tokens.selectedBorder : tokens.neutralBorder,
            color: tokens.neutralText,
            fontFamily: "'Nunito', sans-serif"
          }}
          className="w-full min-h-[60px] px-5 rounded-[16px] border-2 border-b-[4px] text-lg font-extrabold text-center focus:outline-none placeholder:opacity-60"
        />

        <ChunkyButton
          type="submit"
          grade={gradeNum}
          variant={hasName ? 'primary' : 'disabled'}
          disabled={!hasName}
        >
          {language === 'sw' ? 'Endelea' : 'Continue'}
        </ChunkyButton>

        <button
          type="button"
          onClick={onSkipName}
          style={{ color: tokens.mutedText }}
          className="w-full py-2 min-h-[44px] text-sm font-extrabold underline-offset-2 hover:underline cursor-pointer"
        >
          {language === 'sw' ? 'Ruka kwa sasa' : 'Skip for now'}
        </button>
      </form>
    </motion.div>
  );
};
