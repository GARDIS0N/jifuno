import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';

interface CelebrationProps {
  trigger: boolean;
  onComplete?: () => void;
  message?: string;
}

export const Celebration: React.FC<CelebrationProps> = ({ trigger, onComplete, message }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (trigger) {
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
        if (onComplete) onComplete();
      }, 2200);
      return () => clearTimeout(timer);
    }
  }, [trigger, onComplete]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center overflow-hidden"
    >
      {/* Flat tactile congratulatory toast (no blur or glow shadows) */}
      <div className="relative px-6 py-3.5 rounded-2xl bg-card border-2 border-b-4 border-primary flex items-center gap-3 animate-bounce motion-reduce:animate-none">
        <div className="w-6 h-6 rounded-full bg-success text-success-foreground flex items-center justify-center shrink-0">
          <Check className="w-4 h-4 stroke-[3]" aria-hidden="true" />
        </div>
        <span className="text-sm font-extrabold text-foreground tracking-wide">
          {message || 'Task Conquered! Momentum Maintained.'}
        </span>
      </div>

      {/* Confetti particles (suppressed under prefers-reduced-motion) */}
      <div className="absolute inset-0 flex justify-around motion-reduce:hidden">
        {[...Array(16)].map((_, i) => (
          <div
            key={i}
            className="w-2.5 h-2.5 rounded-full bg-primary"
            style={{
              position: 'absolute',
              top: '-10px',
              left: `${(i / 16) * 100}%`,
              animation: `fall ${1.5 + (i % 5) * 0.2}s ease-out forwards`,
              opacity: 0.9,
              transform: `scale(${0.6 + (i % 3) * 0.3})`
            }}
          />
        ))}
      </div>

      <style>{`
        @keyframes fall {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(360deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
};
