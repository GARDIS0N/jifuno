import React from 'react';
import { sound } from '../../utils/soundEffects.js';
import { HeartIcon, SparklesIcon, CoinIcon, ArrowRightIcon } from './JifunoIcons.js';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onQuickPractice: () => void;
  onOpenShop: () => void;
  coins: number;
}

export const OutOfHeartsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onQuickPractice,
  onOpenShop,
  coins
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border-2 border-emerald-500/60 rounded-3xl w-full max-w-md p-6 text-center shadow-2xl space-y-5">
        <div className="w-16 h-16 mx-auto rounded-3xl bg-rose-500/20 border-2 border-rose-400 flex items-center justify-center shadow-inner">
          <HeartIcon state="cracked" size={40} color="#FF5A6E" />
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-black uppercase tracking-wider text-amber-400">
            Buddy Needs a Quick Stretch
          </span>
          <h3 className="text-xl font-black text-white">
            Out of Buddy Energy Sparks
          </h3>
          <p className="text-xs text-gray-300 leading-relaxed max-w-xs mx-auto">
            You are never locked out! Play a quick 3-question revision mini-lesson to recharge all 5 sparks:
          </p>
        </div>

        <div className="space-y-2.5">
          {/* Option 1: 3-Question Refill Mini-Lesson */}
          <button
            type="button"
            onClick={() => {
              sound.playLevelUp();
              try {
                localStorage.setItem('jifuno_hearts', '5');
              } catch (e) {}
              onQuickPractice();
              onClose();
            }}
            className="btn-breathing-glow w-full p-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
          >
            <SparklesIcon size={16} color="#0D0D0D" />
            <span>3-Question Revision Refill (+5 Sparks)</span>
          </button>

          {/* Option 2: Shop with Shilingi */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenShop();
              onClose();
            }}
            className="w-full p-3 rounded-2xl bg-slate-950/80 border border-amber-500/40 hover:border-amber-400 text-amber-300 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <CoinIcon size={16} />
            <span>Visit Shilingi Shop ({coins} Shilingi)</span>
          </button>

          {/* Option 3: Wait / Close */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="w-full py-2 text-xs text-gray-400 hover:text-white font-medium"
          >
            I'll rest for a few minutes (auto-refill)
          </button>
        </div>
      </div>
    </div>
  );
};
