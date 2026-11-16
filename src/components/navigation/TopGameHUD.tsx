import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { StudentProfile } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { StreakFlame } from '../common/StreakFlame.js';

import { JifunoLogo } from '../common/JifunoLogo.js';
import { HeartIcon, FlameIcon, ParentFamilyIcon, ArrowRightIcon, SparklesIcon } from '../common/JifunoIcons.js';

interface Props {
  student: StudentProfile;
  onOpenShop?: () => void;
  onOpenPractice?: () => void;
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
  language = 'en',
  isMuted = false,
  onToggleMute,
  onOpenParentArea,
  onOpenLogin,
  isGuestMode = false,
  onLogout
}) => {
  const [activeExplainer, setActiveExplainer] = useState<ExplainerMetric>(null);

  const handleMetricClick = (metric: ExplainerMetric) => {
    sound.playClick();
    setActiveExplainer(activeExplainer === metric ? null : metric);
  };

  return (
    <>
      {/* Top Strip HUD (Logo, Streak, Hearts, Mute & Parent Area) */}
      <header className="sticky top-0 z-30 bg-card border-b border-border px-3 sm:px-6 py-2.5 transition-colors">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
          {/* Jifuno Logo (Left) */}
          <div className="flex items-center gap-2 select-none shrink-0">
            <JifunoLogo size="sm" />
            <div className="flex items-center gap-1.5">
              <span className="text-base sm:text-lg font-black tracking-tight text-foreground">Jifuno</span>
              <span className="text-[10px] bg-primary/20 text-primary font-bold px-1.5 py-0.5 rounded-full border border-primary/30 hidden xs:inline-block">
                CBC
              </span>
            </div>
          </div>

          {/* Stats: Streak with Small Daily Goal Ring + Hearts HUD + Utility Controls (Right) */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Streak Flame + Daily Goal Ring */}
            <div
              onClick={() => handleMetricClick('STREAK')}
              className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-2xl bg-reward-soft border border-reward-soft-border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-reward group active:scale-95"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleMetricClick('STREAK'); }}
              aria-label={`Streak: ${student.streakDays} days. Daily goal: 70%. Tap for info.`}
            >
              <StreakFlame streakDays={student.streakDays} streakFrozen={student.streakFrozen} />
              <span className="text-xs sm:text-sm font-black text-reward-soft-text">
                {student.streakDays}
              </span>

              {/* Small Circular Progress Ring for Daily Goal */}
              <div className="relative w-4 h-4 sm:w-5 sm:h-5 shrink-0 ml-0.5" title="Daily Goal: 70%">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-border"
                    strokeWidth="4"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-reward transition-all duration-700"
                    strokeDasharray="70, 100"
                    strokeWidth="4"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
              </div>
            </div>

            {/* Hearts Energy */}
            <button
              type="button"
              onClick={() => handleMetricClick('HEARTS')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-2xl border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-error group active:scale-95 ${
                student.hearts <= 1
                  ? 'bg-error-soft border-error text-error-soft-text animate-pulse font-black'
                  : 'bg-error-soft border-error-soft-border text-error-soft-text'
              }`}
              aria-label={`Hearts: ${student.hearts} of ${student.maxHearts}. Tap for info.`}
            >
              <HeartIcon state={student.hearts > 0 ? "full" : "empty"} size={18} />
              <span className="text-xs sm:text-sm font-black text-error-soft-text">
                {student.hearts}/{student.maxHearts}
              </span>
            </button>

            {/* Parent Area Button */}
            {onOpenParentArea && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onOpenParentArea();
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-surface border border-border hover:border-primary/50 text-muted-foreground hover:text-foreground font-bold text-xs cursor-pointer shadow-sm transition-all active:scale-95"
                title="Parent & Teacher Area"
              >
                <ParentFamilyIcon size={16} className="inline" />
                <span className="hidden sm:inline">Parent</span>
              </button>
            )}
          </div>
        </div>
      </header>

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
            className="px-2.5 py-0.5 rounded-lg bg-reward hover:opacity-90 text-foreground font-black cursor-pointer shadow-sm"
          >
            Save Progress
          </button>
        </div>
      )}

      {/* Explainer Bottom Sheet / Modal */}
      <AnimatePresence>
        {activeExplainer && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm"
            onClick={() => setActiveExplainer(null)}
          >
            <motion.div
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={e => e.stopPropagation()}
              className="w-full sm:max-w-md bg-card border-t sm:border-2 border-line rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl space-y-4 text-center text-foreground"
            >
              {activeExplainer === 'STREAK' && (
                <>
                  <div className="w-16 h-16 mx-auto rounded-3xl bg-reward border-2 border-line flex items-center justify-center shadow-lg">
                    <FlameIcon size={36} color="#FF5A1F" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-foreground">
                      {student.streakDays}-Day Learning Streak!
                    </h3>
                    <p className="text-xs text-cta font-bold uppercase tracking-wider mt-0.5">
                      {language === 'sw' ? 'Mfululizo wa Masomo' : 'Daily Practice Streak'}
                    </p>
                  </div>

                  {/* Daily Goal Mini Card */}
                  <div className="p-3.5 rounded-2xl bg-surface border border-line flex items-center justify-between gap-3 text-left">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-reward text-foreground font-black text-xs flex items-center justify-center">
                        70%
                      </div>
                      <div>
                        <span className="text-xs font-bold text-foreground block">
                          {language === 'sw' ? 'Lengo la Kila Siku' : 'Daily Goal'}
                        </span>
                        <span className="text-[11px] text-muted">
                          {language === 'sw' ? 'Dakika 7 kati ya 10 zimekamilika' : '7 of 10 minutes completed'}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-primary">
                      {language === 'sw' ? 'Dakika 3 zimesalia' : '3 min left'}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-muted leading-relaxed">
                    {language === 'sw'
                      ? 'Fanya mazoezi kila siku ili kudumisha mwali wako wa mfululizo. Kamilisha angalau somo moja kila siku!'
                      : 'Practise every day to keep your streak flame burning strong! Complete at least one quest daily to stay sharp.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveExplainer(null)}
                    className="w-full py-3.5 rounded-2xl bg-cta text-on-cta font-black text-sm transition-all cursor-pointer shadow-md min-h-[48px]"
                  >
                    {language === 'sw' ? 'ENDELEA NA MAZOEZI' : 'KEEP IT GOING'}
                  </button>
                </>
              )}

              {activeExplainer === 'HEARTS' && (
                <>
                  <div className="w-16 h-16 mx-auto rounded-3xl bg-error border-2 border-line flex items-center justify-center shadow-lg text-white">
                    <HeartIcon state="full" size={36} color="#FFFFFF" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-foreground">
                      {student.hearts} / {student.maxHearts} {language === 'sw' ? 'Mioyo Imesalia' : 'Hearts Remaining'}
                    </h3>
                    <p className="text-xs text-error font-bold uppercase tracking-wider mt-0.5">
                      {language === 'sw' ? 'Nishati ya Kujifunza' : 'Learning Energy'}
                    </p>
                  </div>
                  <p className="text-xs sm:text-sm text-muted leading-relaxed">
                    {language === 'sw'
                      ? 'Mioyo inakupa nguvu ya kufanya masomo. Ukipoteza moyo, fanya zoezi la haraka au tembelea Dukani kujaza tena!'
                      : 'Hearts give you energy to play lessons. If you run low, do a quick review practice round to refill or visit Dukani!'}
                  </p>
                  <div className="flex flex-col gap-2 pt-1">
                    {onOpenPractice && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveExplainer(null);
                          onOpenPractice();
                        }}
                        className="w-full py-3.5 rounded-2xl bg-error hover:opacity-90 text-white font-black text-sm transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5 min-h-[48px]"
                      >
                        <span>{language === 'sw' ? 'FANYA MAZOEZI KUJAZA MIOYO' : 'PRACTICE TO REFILL HEARTS'}</span>
                        <SparklesIcon size={16} className="inline text-white" />
                      </button>
                    )}
                    {onOpenShop && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveExplainer(null);
                          onOpenShop();
                        }}
                        className="w-full py-3 rounded-2xl bg-card border-2 border-line text-foreground font-black text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px]"
                      >
                        <span>{language === 'sw' ? 'TEMBELEA DUKANI' : 'VISIT DUKANI'}</span>
                        <SparklesIcon size={16} className="inline text-reward" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveExplainer(null)}
                      className="w-full py-2.5 rounded-2xl bg-transparent hover:bg-surface text-muted hover:text-foreground font-bold text-xs transition-all cursor-pointer"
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
