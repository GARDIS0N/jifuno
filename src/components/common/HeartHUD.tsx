import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { sound } from '../../utils/soundEffects.js';
import { useReducedMotionPreference } from '../../utils/motion.js';
import { HeartIcon } from './JifunoIcons.js';
import { heartShakeVariants } from '../../motion/motionPresets.js';

interface Props {
  hearts: number;
  maxHearts?: number;
  onOpenOutOfHearts?: () => void;
  onQuickPractice?: () => void;
}

export const HeartHUD: React.FC<Props> = ({
  hearts,
  maxHearts = 5,
  onOpenOutOfHearts,
  onQuickPractice
}) => {
  const reducedMotion = useReducedMotionPreference();
  const [secondsUntilNext, setSecondsUntilNext] = useState(15 * 60); // 15 min countdown
  const [justLostIndex, setJustLostIndex] = useState<number | null>(null);
  const prevHeartsRef = React.useRef(hearts);

  useEffect(() => {
    if (hearts < prevHeartsRef.current) {
      // Just lost a heart!
      setJustLostIndex(hearts); // index of lost heart
      setTimeout(() => setJustLostIndex(null), 1200);
    }
    prevHeartsRef.current = hearts;
  }, [hearts]);

  // Countdown timer for next heart
  useEffect(() => {
    if (hearts >= maxHearts) return;
    const interval = setInterval(() => {
      setSecondsUntilNext(sec => (sec > 0 ? sec - 1 : 15 * 60));
    }, 1000);
    return () => clearInterval(interval);
  }, [hearts, maxHearts]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const isLowOrEmpty = hearts <= 1;

  return (
    <div className="relative group">
      <motion.button
        type="button"
        animate={justLostIndex !== null && !reducedMotion ? { x: [0, -6, 6, -4, 4, -2, 2, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        onClick={() => {
          sound.playClick();
          if (hearts <= 0 && onOpenOutOfHearts) {
            onOpenOutOfHearts();
          }
        }}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border transition-all text-xs font-black cursor-pointer ${
          isLowOrEmpty
            ? 'bg-error-soft border-error text-error-soft-text shadow-sm animate-pulse'
            : 'bg-card border-line text-foreground hover:bg-surface'
        }`}
        aria-label={`${hearts} of ${maxHearts} hearts remaining`}
      >
        {/* Render heart pips */}
        <div className="flex items-center gap-0.5">
          {Array.from({ length: maxHearts }).map((_, idx) => {
            const hasHeart = idx < hearts;
            const isCracked = idx === justLostIndex;

            return (
              <motion.span
                key={idx}
                animate={
                  isCracked && !reducedMotion
                    ? {
                        scale: [1, 1.4, 0.8, 1],
                        rotate: [0, -15, 15, -10, 0],
                        opacity: [1, 0.6, 0.3, 0.4]
                      }
                    : { scale: 1, rotate: 0 }
                }
                transition={{ duration: 0.8 }}
                className="inline-block text-sm"
              >
                <HeartIcon state={hasHeart ? 'full' : isCracked ? 'cracked' : 'empty'} size={18} />
              </motion.span>
            );
          })}
        </div>

        <span className="ml-1">
          {hearts}/{maxHearts}
        </span>
      </motion.button>

      {/* Hover/Tap detail popover card */}
      <div className="hidden group-hover:block sm:group-hover:block absolute top-full left-0 mt-2 z-40 w-60 p-3 bg-card border-2 border-line rounded-2xl shadow-2xl text-xs space-y-2 pointer-events-auto animate-fade-in text-foreground">
        <div className="flex items-center justify-between border-b border-line pb-1.5">
          <span className="font-bold text-foreground flex items-center gap-1">
            <span>❤️</span>
            <span>Jifuno Hearts</span>
          </span>
          {hearts < maxHearts ? (
            <span className="text-[10px] text-reward-soft-text font-bold bg-reward-soft px-1.5 py-0.5 rounded border border-reward-soft-border">
              +1 in {formatTimer(secondsUntilNext)}
            </span>
          ) : (
            <span className="text-[10px] text-success font-bold">FULL</span>
          )}
        </div>

        <p className="text-[11px] text-muted leading-snug">
          Hearts allow you to explore lessons. They regenerate naturally over time, or you can practice a mistake to earn one back instantly!
        </p>

        {hearts < maxHearts && onQuickPractice && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              sound.playClick();
              onQuickPractice();
            }}
            className="w-full py-2 rounded-xl bg-cta text-on-cta font-black text-[11px] shadow-sm transition-all cursor-pointer min-h-[38px]"
          >
            🌱 Practise for +1 Heart
          </button>
        )}
      </div>
    </div>
  );
};
