import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet } from '../../../utils/gradeStyles.js';
import { springTransition } from '../../../utils/motion.js';
import { Kasuku } from '../../mascot/Kasuku.js';
import { Mbweha } from '../../mascot/Mbweha.js';
import { StorybookScene } from '../../illustrations/StorybookScenes.js';
import { KenyanAvatar } from '../../illustrations/KenyanAvatars.js';
import { StudentPencilIllustration } from '../../illustrations/StudentPencilIllustration.js';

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
  styles,
  learnerName,
  language,
  onChangeName,
  onConfirmName,
  onSkipName
}) => (
  <motion.div
    key="name-step"
    initial={{ opacity: 0, x: 20 }}
    animate={{ opacity: 1, x: 0 }}
    exit={{ opacity: 0, x: -20 }}
    transition={springTransition}
    className="space-y-4"
  >
    {gradeNum === '3' ? (
      <div className="text-center space-y-2">
        <Kasuku
          mood="happy"
          size={110}
          speechText={language === 'sw' ? 'Jambo! Unaitwa nani rafiki?' : 'Hi! What is your name?'}
        />
        <h2 className="text-2xl font-black text-[#1A1A2E] font-display">
          {language === 'sw' ? 'Rafiki akuitaje nani?' : "What's your name, explorer?"}
        </h2>
        <p className="text-xs text-[#4A4A6A] font-semibold">
          {language === 'sw' ? 'Jina la kwanza linatosha kabisa!' : 'A first name or nickname is fine!'}
        </p>
      </div>
    ) : gradeNum === '4' ? (
      <div className="rounded-[22px] overflow-hidden border border-[#DCC9AC] bg-white shadow-[0_10px_24px_rgba(79,53,194,0.18)] mb-2 relative">
        <StorybookScene sceneId="mtkenya" height={135} parallax waveColor="#FFFFFF" />
        <div className="absolute -bottom-2 right-2 z-10 pointer-events-none">
          <Mbweha mood="peeking" size={140} />
        </div>
        <div className="p-3 text-center bg-white space-y-1">
          <h2 className="text-xl sm:text-2xl font-black text-[#1A1A2E] font-display">
            {language === 'sw' ? 'Jina la Msafiri' : 'Explorer Identity'}
          </h2>
          <p className="text-xs text-[#4A4A6A] font-semibold">
            {language === 'sw' ? 'Tukuandike jina gani kwenye daftari ya hadithi?' : 'What shall we call you in our storybook?'}
          </p>
        </div>
      </div>
    ) : gradeNum === '5' ? (
      <div className="text-center space-y-3">
        <div className="p-4 bg-[#0D0D0D] rounded-[16px] border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-white">
          <span className="text-xs font-mono font-black text-[#F5C437] tracking-widest uppercase block mb-1">
            PLAYER SETUP: ENTER CALLSIGN
          </span>
          <h2
            className="text-2xl sm:text-3xl font-black text-white uppercase tracking-wider font-display"
            style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
          >
            {language === 'sw' ? 'WEKA JINA LA MCHEZAJI' : 'ENTER PLAYER NAME'}
          </h2>
        </div>
        <div className="flex justify-center gap-3 py-1">
          <KenyanAvatar avatarId="amina" size={64} grade="5" level={1} />
          <KenyanAvatar avatarId="kip" size={64} grade="5" level={1} />
          <KenyanAvatar avatarId="wanjiku" size={64} grade="5" level={1} />
        </div>
      </div>
    ) : (
      <div className="text-center space-y-3">
        <div className="flex justify-center items-center">
          <StudentPencilIllustration size={220} minHeight={200} variant="welcome" />
        </div>
        <div className="space-y-1">
          <span className="text-[11px] font-bold text-[#4B3FC4] uppercase tracking-wider bg-[#4B3FC4]/10 px-2.5 py-0.5 rounded-full">
            Scholar Registration
          </span>
          <h2
            className="text-2xl font-extrabold text-[#161622] font-display"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            {language === 'sw' ? 'Weka Jina Lako la Msomi' : 'Enter Your Scholar Name'}
          </h2>
          <p className="text-xs text-[#3F3F5C] font-medium">
            {language === 'sw'
              ? 'Jina hili litatumika kwenye dashibodi na ripoti zako za tathmini ya CBC'
              : 'Used for your diagnostic profile, weekly analytics, and CBC progress tracking'}
          </p>
        </div>
      </div>
    )}

    <form onSubmit={onConfirmName} className="space-y-3">
      <label htmlFor="learner-name" className="sr-only">
        {language === 'sw' ? 'Jina la kwanza la mwanafunzi' : "Child's first name or nickname"}
      </label>
      <div className="relative">
        <input
          id="learner-name"
          type="text"
          value={learnerName}
          onChange={e => onChangeName(e.target.value)}
          placeholder={gradeNum === '6' ? ' ' : language === 'sw' ? 'Mfano: Amina' : 'e.g. Amina'}
          maxLength={30}
          autoComplete="off"
          className={`w-full min-h-[56px] px-4 rounded-2xl border-2 text-lg font-bold text-center focus:outline-none transition-colors peer ${
            gradeNum === '3'
              ? 'bg-white border-[#E2CFAE] text-[#1A1A2E] placeholder-[#3D3D5C] focus:border-[#5B3FD9] focus:ring-4 focus:ring-[#5B3FD9]/20 rounded-full shadow-sm'
              : gradeNum === '4'
              ? 'bg-white border-[#4F3CD0] text-[#1A1A2E] placeholder-[#3D3D5C] focus:border-[#4F35C2] focus:ring-4 focus:ring-[#4F35C2]/20 rounded-[18px] shadow-sm'
              : gradeNum === '5'
              ? 'bg-white border-[3px] border-[#0D0D0D] rounded-[14px] shadow-[4px_4px_0_#0D0D0D] text-[#1A1A1A] font-black uppercase text-xl placeholder-[#3A3A3A] focus:border-[#5A48D8]'
              : 'bg-white border border-[#D6D6E2] text-[#161622] focus:border-[#4B3FC4] focus:ring-2 focus:ring-[#4B3FC4]/20 rounded-[14px] shadow-xs pt-4 pb-1'
          }`}
        />
        {gradeNum === '6' && (
          <label
            htmlFor="learner-name"
            className="absolute left-4 top-2 text-[10px] uppercase tracking-wider font-bold text-[#3F3F5C] transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-sm peer-placeholder-shown:text-[#3F3F5C] peer-focus:top-1.5 peer-focus:text-[10px] peer-focus:text-[#4B3FC4] pointer-events-none"
          >
            {language === 'sw' ? 'Jina la msomi (Mfano: Amina)' : 'Scholar Name (e.g. Amina)'}
          </label>
        )}
      </div>

      <button
        type="submit"
        disabled={!learnerName.trim()}
        className={`w-full min-h-[56px] py-3.5 px-6 text-base uppercase tracking-wider font-black active:scale-98 cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2 ${styles.primaryButton} ${styles.disabledButton}`}
      >
        <span>{language === 'sw' ? 'Endelea' : 'Continue'}</span>
        <span>➔</span>
      </button>

      <button
        type="button"
        onClick={onSkipName}
        className={`w-full py-2 min-h-[44px] text-xs sm:text-sm font-bold transition-colors cursor-pointer ${styles.secondaryTextButton}`}
      >
        {language === 'sw' ? 'Ruka kwa sasa' : 'Skip for now'}
      </button>
    </form>
  </motion.div>
);
