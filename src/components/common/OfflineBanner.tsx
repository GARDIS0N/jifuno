import React, { useState, useEffect } from 'react';
import { WifiOff } from 'lucide-react';
import { offlineSyncService } from '../../services/offlineSync.js';

export interface OfflineBannerProps {
  language?: 'en' | 'sw';
}

/**
 * Friendly, non-alarming offline notice banner (Prompt 23).
 * Stays hidden while online; automatically appears when network drops.
 */
export const OfflineBanner: React.FC<OfflineBannerProps> = ({ language = 'en' }) => {
  const [isOnline, setIsOnline] = useState<boolean>(() => offlineSyncService.isOnline());

  useEffect(() => {
    const unsubscribe = offlineSyncService.onStatusChange((online: boolean) => {
      setIsOnline(online);
    });
    return unsubscribe;
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-2 left-1/2 -translate-x-1/2 z-[70] max-w-md w-[calc(100%-1.5rem)] rounded-2xl bg-surface border-2 border-border text-foreground px-4 py-2.5 flex items-center gap-2.5 shadow-lg text-xs sm:text-sm font-bold"
    >
      <WifiOff className="w-4 h-4 shrink-0 text-primary" aria-hidden="true" />
      <span>
        {language === 'sw'
          ? 'Unasoma nje ya mtandao — maendeleo yatahifadhiwa mtandao ukirudi.'
          : 'You are learning offline — progress saves here and syncs when back online.'}
      </span>
    </div>
  );
};
