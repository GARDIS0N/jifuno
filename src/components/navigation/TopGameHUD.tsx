import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { StudentProfile } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { JifunoLogo } from '../common/JifunoLogo.js';
import { HeartIcon, FlameIcon, ParentFamilyIcon } from '../common/JifunoIcons.js';
import { StatChip, ChunkyButton } from '../ui/index.js';
import { Buddy, BUDDY_META, getBuddyForGrade } from '../mascot/Buddy.js';
import { getOnboardingState } from '../../services/onboardingStorage.js';
import { isStreakAtRiskNairobi } from '../../services/rewardsEngine.js';

interface Props {
  student: StudentProfile;
  onOpenShop?: () => void;
  onOpenPractice?: () => void;
  onOpenProfile?: () => void;
  language?: 'en' | 'sw';
  isMuted?: boolean;
  onToggleMute?: () => void;
  onOpenParentArea?: () => void;
  onOpenLogin?: () => void;
  isGuestMode?: boolean;
  onLogout?: () => void;
}

type ExplainerMetric = 'STREAK' | 'HEARTS' | null;

export const TopGameHUD: React.FC<Props> = ({
  student,
  onOpenShop,
  onOpenPractice,
  onOpenProfile,
  language = 'en',
  onOpenParentArea,
  onOpenLogin,
  isGuestMode = false
}) => {
  const gradeUI = useGradeUI();
  const [activeExplainer, setActiveExplainer] = useState<ExplainerMetric>(null);
  const buddyId = getBuddyForGrade(gradeUI.grade);
  const buddyMeta = BUDDY_META[buddyId];
  let buddyAccessory: 'none' | 'scarf' | 'cap' | 'sunglasses' = 'none';
  try {
    buddyAccessory = getOnboardingState().guestProgress?.buddyAccessory || 'none';
  } catch {
    buddyAccessory = 'none';
  }

  const handleMetricClick = (metric: ExplainerMetric) => {
    sound.playClick();
    setActiveExplainer(activeExplainer === metric ? null : metric);
  };

  return (
    <>
      {/* Top Strip HUD (Logo + Flat StatChips for Streak, XP, Coins, Hearts + Parent Area) */}
      <header className="sticky top-0 z-30 bg-card border-b-2 border-border px-2 sm:px-6 py-2.5 transition-colors">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-1.5 sm:gap-3">
          {/* Jifuno Logo (Left) */}
          <div className="flex items-center gap-1.5 select-none shrink-0">
            <JifunoLogo size="sm" />
            <div className="hidden sm:flex items-center gap-1.5">
              <span className="text-base sm:text-lg font-black tracking-tight text-foreground">Jifuno</span>
              <span className="text-[10px] bg-surface text-primary font-extrabold px-1.5 py-0.5 rounded-full border border-line">
                CBC
              </span>
            </div>
          </div>

          {/* Flat StatChips (Right) */}
          <div className="flex items-center gap-1 sm:gap-2 min-w-0 overflow-x-auto scrollbar-none">
            <button
              type="button"
              onClick={() => handleMetricClick('STREAK')}
              className="cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring rounded-full"
              aria-label={`Streak: ${student.streakDays} days. Tap for info.`}
            >
              <StatChip type="streak" value={student.streakDays} grade={gradeUI.grade} />
            </button>

            <div className="hidden xs:block shrink-0">
              <StatChip type="xp" value={student.xp} grade={gradeUI.grade} />
            </div>

            <div className="shrink-0">
              <StatChip type="coins" value={student.coins} grade={gradeUI.grade} label={`${student.coins} Shilingi`} />
            </div>

            <button
              type="button"
              onClick={() => handleMetricClick('HEARTS')}
              className="cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring rounded-full"
              aria-label={`Buddy Energy: ${student.hearts} of ${student.maxHearts} sparks. Tap for info.`}
            >
              <StatChip type="hearts" value={`${student.hearts}/${student.maxHearts}`} grade={gradeUI.grade} />
            </button>

            {/* Child's Buddy Profile Button (desktop/tablet; mobile uses bottom Me tab) */}
            {onOpenProfile && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onOpenProfile();
                }}
                className="hidden sm:flex w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface border-2 border-border hover:border-primary items-center justify-center overflow-hidden cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                aria-label={`${buddyMeta.name} profile`}
                title={student.fullName}
              >
                <Buddy
                  character={buddyId}
                  emotion="happy"
                  size="sm"
                  accessory={buddyAccessory}
                  ariaLabel={`${buddyMeta.name} avatar`}
                />
              </button>
            )}

            {/* Parent Area Button */}
            {onOpenParentArea && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onOpenParentArea();
                }}
                className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-full bg-surface border-2 border-border hover:border-primary text-foreground font-extrabold text-xs cursor-pointer shrink-0 min-h-[36px]"
                title="Parent Area"
                aria-label="Parent Area"
              >
                <ParentFamilyIcon size={15} className="inline" />
                <span className="hidden sm:inline">Parent</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Sleepy Buddy evening gentle prompt when daily Nairobi streak is at risk */}
      {isStreakAtRiskNairobi(student.lastActiveDate) && (
        <div className="bg-surface border-b border-border px-3 py-2 flex items-center justify-center gap-2.5 text-xs font-bold text-foreground">
          <Buddy
            character={buddyId}
            emotion="sleepy"
            size="sm"
            accessory={buddyAccessory}
            ariaLabel={`${buddyMeta.name} reminding about daily streak`}
          />
          <span>
            {language === 'sw'
              ? `${buddyMeta.name} anasema: Soma somo 1 fupi leo kulinda mfululizo wako!`
              : `${buddyMeta.name} says: Complete 1 quick lesson tonight to keep your streak warm!`}
          </span>
        </div>
      )}

      {/* Guest Mode Banner below Top Bar */}
      {isGuestMode && onOpenLogin && (
        <div className="bg-primary text-white border-b border-line px-3 py-1.5 flex items-center justify-between text-xs font-bold">
          <span>Save your progress to never lose stars</span>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenLogin();
            }}
            className="px-2.5 py-0.5 rounded-lg bg-reward hover:opacity-90 text-foreground font-black cursor-pointer"
          >
            Save Progress
          </button>
        </div>
      )}

      {/* Explainer Bottom Sheet / Modal (Flat, no blur) */}
      <AnimatePresence>
        {activeExplainer && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70"
            onClick={() => setActiveExplainer(null)}
          >
            <motion.div
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={e => e.stopPropagation()}
              className="w-full sm:max-w-md bg-card border-t-2 sm:border-2 border-line rounded-t-3xl sm:rounded-3xl p-6 space-y-4 text-center text-foreground"
            >
              {activeExplainer === 'STREAK' && (
                <>
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-reward border-2 border-line flex items-center justify-center">
                    <FlameIcon size={36} color="#FF5A1F" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-foreground">
                      {student.streakDays}-Day Learning Streak!
                    </h3>
                    <p className="text-xs text-primary font-extrabold uppercase tracking-wider mt-0.5">
                      {language === 'sw' ? 'Mfululizo wa Masomo' : 'Daily Practice Streak'}
                    </p>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground font-semibold leading-relaxed">
                    {language === 'sw'
                      ? 'Fanya mazoezi kila siku ili kudumisha mwali wako wa mfululizo. Kamilisha angalau somo moja kila siku!'
                      : 'Practise every day to keep your streak flame burning strong! Complete at least one quest daily to stay sharp.'}
                  </p>
                  <ChunkyButton
                    grade={gradeUI.grade}
                    variant="primary"
                    onClick={() => setActiveExplainer(null)}
                  >
                    {language === 'sw' ? 'ENDELEA NA MAZOEZI' : 'KEEP IT GOING'}
                  </ChunkyButton>
                </>
              )}

              {activeExplainer === 'HEARTS' && (
                <>
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-error border-2 border-line flex items-center justify-center text-white">
                    <HeartIcon state="full" size={36} color="#FFFFFF" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-foreground">
                      {student.hearts} / {student.maxHearts}{' '}
                      {language === 'sw' ? 'Nishati Zimesalia' : 'Buddy Sparks Left'}
                    </h3>
                    <p className="text-xs text-primary font-extrabold uppercase tracking-wider mt-0.5">
                      {language === 'sw' ? 'Nishati ya Rafiki' : 'Buddy Energy'}
                    </p>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground font-semibold leading-relaxed">
                    {language === 'sw'
                      ? 'Nishati inakupa nguvu ya kusoma. Ikiisha, jibu maswali 3 rahisi ya mazoezi kujaza nishati zote 5!'
                      : 'Sparks give your Buddy energy during lessons. At zero, play a quick 3-question revision mini-lesson to refill all 5 sparks!'}
                  </p>
                  <div className="flex flex-col gap-2.5 pt-1">
                    {onOpenPractice && (
                      <ChunkyButton
                        grade={gradeUI.grade}
                        variant="primary"
                        onClick={() => {
                          setActiveExplainer(null);
                          onOpenPractice();
                        }}
                      >
                        {language === 'sw'
                          ? 'MASWALI 3 KUJAZA NISHATI'
                          : '3-QUESTION REFILL MINI-LESSON'}
                      </ChunkyButton>
                    )}
                    {onOpenShop && (
                      <ChunkyButton
                        grade={gradeUI.grade}
                        variant="secondary"
                        onClick={() => {
                          setActiveExplainer(null);
                          onOpenShop();
                        }}
                      >
                        {language === 'sw' ? 'TEMBELEA DUKA LA SHILINGI' : 'VISIT SHILINGI SHOP'}
                      </ChunkyButton>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveExplainer(null)}
                      className="w-full py-2.5 min-h-[44px] text-muted-foreground hover:text-foreground font-bold text-xs cursor-pointer"
                    >
                      {language === 'sw' ? 'FUNGA' : 'CLOSE'}
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
