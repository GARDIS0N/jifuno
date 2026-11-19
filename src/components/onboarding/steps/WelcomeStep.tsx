import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { springTransition } from '../../../utils/motion.js';
import { Kasuku } from '../../mascot/Kasuku.js';
import { Mbweha } from '../../mascot/Mbweha.js';
import { StorybookScene } from '../../illustrations/StorybookScenes.js';
import { KenyanAvatar } from '../../illustrations/KenyanAvatars.js';
import { StudentPencilIllustration } from '../../illustrations/StudentPencilIllustration.js';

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
}) => (
  <motion.div
    key="welcome-step"
    initial={{ opacity: 0, y: 15 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -15 }}
    transition={springTransition}
    className="text-center space-y-6 max-w-sm mx-auto"
  >
    {gradeNum === '3' ? (
      <motion.div
        initial={{ opacity: 0, x: -100, y: -30, rotate: -15, scale: 0.7 }}
        animate={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
        transition={{ type: 'spring', damping: 14, stiffness: 120 }}
        className="flex flex-col items-center justify-center -mb-2"
      >
        <Kasuku
          mood="waving"
          size={180}
          speechText={language === 'sw' ? 'Habari rafiki! Karibu Jifuno!' : "Welcome to Jifuno! Let's play!"}
        />
      </motion.div>
    ) : gradeNum === '4' ? (
      <div className="rounded-[22px] overflow-hidden border border-[#DCC9AC] bg-white shadow-[0_10px_24px_rgba(79,53,194,0.18)] text-left">
        <div className="relative">
          <StorybookScene sceneId="savannah" height={150} parallax waveColor="#FFFFFF" />
          <div className="absolute -bottom-2 right-2 z-10 pointer-events-none">
            <Mbweha mood="peeking" size={140} />
          </div>
        </div>
        <div className="p-5 pt-2 space-y-4 text-center bg-white">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-black text-[#1A1A2E] font-display">
              {language === 'sw' ? 'Jambo! Mimi ni Mbweha.' : "Jambo! I'm Mbweha."}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-[#4A4A6A] leading-relaxed">
              {language === 'sw'
                ? 'Ingia katika ulimwengu wa hadithi na masomo ya CBC ya Gredi ya 4!'
                : 'Step into an illustrated Kenyan storybook to explore Grade 4 CBC quests!'}
            </p>
          </div>

          <div className="pt-2 space-y-2.5">
            <button
              type="button"
              onClick={onStart}
              className="btn-breathing-glow w-full min-h-[58px] py-4 px-6 font-black text-lg tracking-wide uppercase shadow-[0_10px_24px_rgba(79,53,194,0.22)] rounded-[18px] bg-[#4F35C2] hover:bg-[#35238F] text-white active:scale-98 cursor-pointer flex items-center justify-center gap-2 transition-all"
            >
              <span>{language === 'sw' ? 'Anza Safari' : 'Start Journey'}</span>
              <span className="text-xl">➔</span>
            </button>

            <button
              type="button"
              onClick={onOpenLogin}
              className="text-xs sm:text-sm font-bold text-[#4A4A6A] hover:text-[#4F35C2] py-2 px-4 rounded-[14px] cursor-pointer min-h-[44px] transition-colors"
            >
              {language === 'sw' ? 'Tayari una akaunti? Ingia hapa' : 'Already have an account? Log in'}
            </button>
          </div>
        </div>
      </div>
    ) : gradeNum === '5' ? (
      <div className="rounded-[16px] bg-[#0D0D0D] border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-white p-5 sm:p-6 space-y-4 text-center relative overflow-hidden">
        <div className="inline-block px-3 py-1 bg-[#FFD60A] text-[#0D0D0D] font-black text-xs uppercase tracking-wider rounded-[6px] border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D]">
          INSERT COIN • 1 PLAYER
        </div>

        <div className="flex justify-center items-center py-2">
          <KenyanAvatar avatarId="amina" size={88} grade="5" level={1} />
        </div>

        <div className="space-y-1.5">
          <h1
            className="text-2xl sm:text-3xl font-black text-white uppercase tracking-wider font-display"
            style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
          >
            {language === 'sw' ? 'JIFUNO ARCADE: GREDI YA 5' : 'JIFUNO ARCADE: GRADE 5'}
          </h1>
          <p className="text-xs sm:text-sm text-white/90 font-bold leading-relaxed">
            {language === 'sw'
              ? 'Cheza masomo kama mchezo wa video! Pata XP, fungua beji na shinda kila ngazi.'
              : 'Level up your CBC skills! Earn XP, unlock loot, and top the leaderboard.'}
          </p>
        </div>

        <motion.div
          animate={reducedMotion ? {} : { opacity: [1, 0.2, 1] }}
          transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
          className="text-xs font-mono font-black text-[#FFD60A] tracking-widest uppercase"
        >
          ★ PRESS START TO PLAY ★
        </motion.div>

        <div className="pt-2 space-y-2.5">
          <button
            type="button"
            onClick={onStart}
            className="w-full min-h-[58px] py-4 px-6 rounded-[14px] bg-[#FFD60A] hover:bg-[#E5C008] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0_#0D0D0D] text-[#0D0D0D] font-black text-xl border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] transition-all cursor-pointer flex items-center justify-center gap-2"
            style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
          >
            <span>{language === 'sw' ? 'ANZA MCHEZO' : 'PRESS START'}</span>
            <span className="text-2xl">➔</span>
          </button>

          <button
            type="button"
            onClick={onOpenLogin}
            className="text-xs sm:text-sm font-bold text-white/80 hover:text-white py-2 px-4 rounded-[12px] cursor-pointer min-h-[44px] transition-colors"
          >
            {language === 'sw' ? 'Tayari una akaunti? Ingia hapa' : 'Already have an account? Log in'}
          </button>
        </div>
      </div>
    ) : (
      <div className="p-6 rounded-[18px] bg-white border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] space-y-5 text-center">
        <div className="flex justify-center items-center py-1">
          <StudentPencilIllustration size={230} minHeight={220} variant="welcome" />
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-bold tracking-wider uppercase text-[#4B3FC4] bg-[#4B3FC4]/10 px-2.5 py-0.5 rounded-full">
            CBC Senior Primary • Grade 6
          </span>
          <h1
            className="text-2xl sm:text-3xl font-extrabold text-[#161622] tracking-tight font-display"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            {language === 'sw' ? 'Karibu Chuo cha Gredi ya 6' : 'CBC Grade 6 Academy'}
          </h1>
          <p className="text-xs sm:text-sm text-[#4B4B63] font-medium leading-relaxed max-w-xs mx-auto">
            {language === 'sw'
              ? 'Masomo ya kiwango cha juu, uchanganuzi wa wakati halisi, na maandalizi ya tathmini ya CBC.'
              : 'Advanced curriculum practice, real-time study analytics, and formative CBC assessments.'}
          </p>
        </div>

        <div className="pt-2 space-y-2.5">
          <button
            type="button"
            onClick={onStart}
            className="w-full min-h-[52px] py-3.5 px-6 rounded-[14px] bg-[#4B3FC4] hover:bg-[#3B2FA8] active:bg-[#2E2388] text-white font-bold text-base shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <span>{language === 'sw' ? 'Anza Usanidi' : 'Begin Setup'}</span>
            <span className="text-lg">➔</span>
          </button>

          <button
            type="button"
            onClick={onOpenLogin}
            className="text-xs sm:text-sm font-semibold text-[#4B4B63] hover:text-[#4B3FC4] py-2 px-4 rounded-[12px] cursor-pointer min-h-[44px] transition-colors"
          >
            {language === 'sw' ? 'Tayari una akaunti? Ingia hapa' : 'Already have an account? Log in'}
          </button>
        </div>
      </div>
    )}

    {gradeNum === '3' && (
      <>
        <div className="space-y-2">
          <h1 className="text-3xl font-black leading-tight text-[#1A1A2E] font-display">
            {language === 'sw' ? 'Jambo! Mimi ni Kasuku.' : "Hi! I'm Kasuku."}
          </h1>
          <p className="text-sm sm:text-base font-medium leading-relaxed text-[#3D3D5C]">
            {language === 'sw'
              ? 'Jifunze masomo ya CBC ya Kenya kwa michezo na changamoto za kila siku!'
              : "Learn Kenya's CBC curriculum through fun games and daily quests!"}
          </p>
        </div>

        <div className="pt-4 space-y-3">
          <button
            type="button"
            onClick={onStart}
            className="w-full min-h-[58px] py-4 px-6 font-black text-lg tracking-wide uppercase shadow-lg transition-all transform active:scale-98 cursor-pointer flex items-center justify-center gap-2 rounded-full bg-[#5B3FD9] hover:bg-[#3F28A8] text-white shadow-[#5B3FD9]/30"
          >
            <span>{language === 'sw' ? 'Anza Safari' : 'Start Learning'}</span>
            <span className="text-xl">➔</span>
          </button>

          <div className="pt-2">
            <button
              type="button"
              onClick={onOpenLogin}
              className="text-xs sm:text-sm font-bold transition-colors py-2 px-4 rounded-xl cursor-pointer min-h-[44px] text-[#3D3D5C] hover:text-[#5B3FD9]"
            >
              {language === 'sw'
                ? 'Tayari una akaunti? Ingia hapa'
                : 'Already have an account? Log in'}
            </button>
          </div>
        </div>
      </>
    )}
  </motion.div>
);
