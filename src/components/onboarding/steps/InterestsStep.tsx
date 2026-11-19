import React from 'react';
import { motion } from 'motion/react';
import { GradeTheme } from '../../../utils/themeManager.js';
import { GradeStyleSet } from '../../../utils/gradeStyles.js';
import { INTEREST_SUBJECTS } from '../../../config/onboardingConfig.js';
import { springTransition } from '../../../utils/motion.js';
import { sound } from '../../../utils/soundEffects.js';
import { Kasuku } from '../../mascot/Kasuku.js';
import { Mbweha } from '../../mascot/Mbweha.js';
import { StorybookScene } from '../../illustrations/StorybookScenes.js';
import { KenyanAvatar } from '../../illustrations/KenyanAvatars.js';
import { SubjectIcon } from '../../illustrations/SubjectIcons.js';

export interface InterestsStepProps {
  gradeNum: GradeTheme;
  styles: GradeStyleSet;
  selectedInterests: string[];
  language: 'en' | 'sw';
  onSelectInterest: (id: string) => void;
}

export const InterestsStep: React.FC<InterestsStepProps> = ({
  gradeNum,
  styles,
  selectedInterests,
  language,
  onSelectInterest
}) => (
  <motion.div
    key="interests-step"
    initial={{ opacity: 0, x: 20 }}
    animate={{ opacity: 1, x: 0 }}
    exit={{ opacity: 0, x: -20 }}
    transition={springTransition}
    className="space-y-3.5"
  >
    {gradeNum === '3' ? (
      <div className="text-center space-y-1">
        <Kasuku
          mood="thinking"
          size={95}
          speechText={language === 'sw' ? 'Tuanze na somo gani?' : 'Which subject shall we start?'}
        />
        <h2 className="text-2xl font-black text-[#1A1A2E] font-display">
          {language === 'sw' ? 'Ungependa kuanza na nini?' : 'Pick Your First Adventure'}
        </h2>
        <p className="text-xs text-[#4A4A6A] font-semibold">
          {language === 'sw' ? 'Gusa somo unalopenda zaidi!' : 'Tap the subject you like the most!'}
        </p>
      </div>
    ) : gradeNum === '4' ? (
      <div className="rounded-[22px] overflow-hidden border border-[#DCC9AC] bg-white shadow-[0_10px_24px_rgba(79,53,194,0.18)] mb-2 relative">
        <StorybookScene sceneId="lake" height={135} parallax waveColor="#FFFFFF" />
        <div className="absolute -bottom-2 right-2 z-10 pointer-events-none">
          <Mbweha mood="peeking" size={140} />
        </div>
        <div className="p-3 text-center bg-white space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold text-[#1A1A2E] font-display">
            {language === 'sw' ? 'Chagua Njia ya Safari' : 'Choose Your Trail'}
          </h2>
          <p className="text-xs text-[#4A4A6A] font-semibold">
            {language === 'sw' ? 'Sura ya 2: Chagua somo lako la kuanzia' : 'Chapter 2: Pick your starting quest trail'}
          </p>
        </div>
      </div>
    ) : gradeNum === '5' ? (
      <div className="text-center space-y-3">
        <div className="p-3.5 bg-[#0D0D0D] rounded-[16px] border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-white">
          <span className="text-xs font-mono font-black text-[#F5C437] tracking-wider uppercase block mb-1">
            ⚡ CHOOSE YOUR PLAYER & PICK YOUR POWER-UPS
          </span>
          <h2
            className="text-xl sm:text-2xl font-black text-white uppercase tracking-wide font-display"
            style={{ fontFamily: "'Lilita One', 'Rubik', cursive, sans-serif" }}
          >
            {language === 'sw' ? 'CHAGUA SHUJAA NA NGUVU YA KUANZA' : 'SELECT PLAYER & STARTING SKILL'}
          </h2>
        </div>

        <div className="p-3 bg-white rounded-[16px] border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D]">
          <span className="text-[11px] font-black uppercase text-[#1A1A1A] block mb-2 tracking-wider">
            CHOOSE YOUR PLAYER AVATAR
          </span>
          <div className="grid grid-cols-4 gap-2">
            {['amina', 'kip', 'wanjiku', 'omondi', 'nekesa', 'juma', 'achieng', 'mwangi'].map(avId => (
              <motion.button
                key={avId}
                type="button"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => {
                  sound.playClick();
                  try {
                    localStorage.setItem('jifuno_avatar', avId);
                  } catch {}
                }}
                className="flex flex-col items-center gap-1 cursor-pointer p-1 rounded-xl hover:bg-[#F5C437]/20 transition-colors"
              >
                <KenyanAvatar avatarId={avId} size={54} grade="5" level={1} />
                <span className="text-[10px] font-black uppercase text-[#1A1A1A] truncate max-w-[54px]">
                  {avId}
                </span>
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    ) : (
      <div className="text-center space-y-1 pb-1">
        <span className="text-[11px] font-bold text-[#4B3FC4] uppercase tracking-wider bg-[#4B3FC4]/10 px-2.5 py-0.5 rounded-full">
          CBC Subject Focus
        </span>
        <h2
          className="text-2xl font-extrabold text-[#161622] font-display"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
        >
          {language === 'sw' ? 'Chagua Somo la Kuanzia' : 'Select Starting Subject'}
        </h2>
        <p className="text-xs text-[#3F3F5C] font-medium">
          {language === 'sw'
            ? 'Utathmini wako wa awali wa CBC utalenga somo hili kwanza'
            : 'Choose your primary learning focus for diagnostic calibration'}
        </p>
      </div>
    )}

    <div className="grid grid-cols-1 gap-2.5 pt-1">
      {INTEREST_SUBJECTS.map(subj => {
        const isSelected = selectedInterests[0] === subj.id;
        return (
          <motion.button
            key={subj.id}
            type="button"
            whileHover={gradeNum === '3' ? { scale: 1.02, rotate: 0.5 } : gradeNum === '6' ? { y: -2 } : { scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelectInterest(subj.id)}
            className={`w-full min-h-[58px] p-3.5 text-left transition-all cursor-pointer flex items-center justify-between ${
              isSelected ? styles.selectedCard : styles.card
            }`}
          >
            <div className="flex items-center gap-3">
              <SubjectIcon subject={subj.id} grade={gradeNum} size={28} />
              <div>
                <div className={`font-black text-sm uppercase ${gradeNum === '4' && isSelected ? 'text-white' : 'text-[#161622]'}`}>
                  {language === 'sw' ? subj.nameSw : subj.nameEn}
                </div>
                <div className={`text-[11px] font-semibold ${gradeNum === '4' && isSelected ? 'text-white/95' : 'text-[#3F3F5C]'}`}>
                  {language === 'sw' ? subj.taglineSw : subj.taglineEn}
                </div>
              </div>
            </div>

            {gradeNum === '6' ? (
              isSelected ? (
                <span className="w-6 h-6 rounded-full bg-[#178F45] text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-xs">
                  ✓
                </span>
              ) : (
                <span className="text-[#3F3F5C] text-sm font-bold">➔</span>
              )
            ) : gradeNum === '5' ? (
              <span className="text-[10px] font-black font-mono text-[#1A1A1A] bg-white px-2 py-1 border-2 border-[#0D0D0D] rounded-[6px] shadow-[1px_1px_0_#0D0D0D]">
                +50 XP
              </span>
            ) : (
              <span className={`text-lg font-bold ${gradeNum === '3' ? 'text-[#5B3FD9]' : isSelected ? 'text-[#FFC400]' : 'text-[#4F35C2]'}`}>
                ➔
              </span>
            )}
          </motion.button>
        );
      })}
    </div>
  </motion.div>
);
