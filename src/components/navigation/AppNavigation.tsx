import React, { useState } from 'react';
import { sound } from '../../utils/soundEffects.js';
import { JifunoLogo } from '../common/JifunoLogo.js';
import { StudentProfile } from '../../types/cbe.js';
import { isFeatureUnlocked, getFeatureLockReason } from '../../config/progressiveUnlock.js';
import { useGradeUI } from '../../utils/themeManager.js';

export type AppTab = 'LEARN' | 'PRACTICE' | 'SHOP' | 'ME';

interface Props {
  currentTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  student?: Partial<StudentProfile>;
  language?: 'en' | 'sw';
  isMuted?: boolean;
  onToggleMute?: () => void;
}

interface TabItem {
  id: AppTab;
  labelEn: string;
  labelSw: string;
  icon: string;
}

const TABS: TabItem[] = [
  { id: 'LEARN', labelEn: 'Learn', labelSw: 'Jifunze', icon: '🗺️' },
  { id: 'PRACTICE', labelEn: 'Practice', labelSw: 'Mazoezi', icon: '🎯' },
  { id: 'SHOP', labelEn: 'Dukani', labelSw: 'Dukani', icon: '🏬' },
  { id: 'ME', labelEn: 'Me', labelSw: 'Mimi', icon: '👤' }
];

export const AppNavigation: React.FC<Props> = ({
  currentTab,
  onSelectTab,
  student,
  language = 'en',
  isMuted = false,
  onToggleMute
}) => {
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);

  const handleTabClick = (tab: AppTab) => {
    sound.playClick();
    if (student && !isFeatureUnlocked(tab, student)) {
      const reason = getFeatureLockReason(tab, language);
      setLockedNotice(reason);
      setTimeout(() => setLockedNotice(null), 3000);
      return;
    }
    onSelectTab(tab);
  };

  const gradeUI = useGradeUI();

  // Grade-Specific Mobile Nav Bar Container Classes
  const mobileNavContainerClass =
    gradeUI.isGrade3
      ? 'md:hidden fixed bottom-3 left-4 right-4 z-40 bg-card/95 backdrop-blur-xl border-2 border-primary/30 rounded-full px-3 py-1.5 shadow-2xl flex items-center justify-around select-none safe-area-pb'
      : gradeUI.isGrade4
      ? 'md:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-lg border-t-2 border-[#4CC9A8]/40 rounded-t-3xl px-2 py-1.5 shadow-lg flex items-center justify-around select-none safe-area-pb'
      : gradeUI.isGrade5
      ? 'md:hidden fixed bottom-3 left-4 right-4 z-40 bg-[#0D0D0D] border-[3px] border-[#0D0D0D] rounded-full px-3 py-1.5 shadow-[5px_5px_0_#0D0D0D] flex items-center justify-around select-none safe-area-pb text-white'
      : gradeUI.isGrade6
      ? 'md:hidden fixed bottom-3 left-4 right-4 z-40 bg-[#161622] border border-[#2D2D3D] rounded-full px-2.5 py-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.35)] flex items-center justify-around select-none safe-area-pb text-white'
      : 'md:hidden fixed bottom-3 left-4 right-4 z-40 bg-[#161622]/95 backdrop-blur-md border border-[#2D2D3D] rounded-2xl px-3 py-1.5 shadow-xl flex items-center justify-around select-none safe-area-pb text-white';

  return (
    <>
      {/* Locked Notification Toast */}
      {lockedNotice && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 bg-amber-950 border border-amber-500/80 text-amber-200 text-xs sm:text-sm font-bold px-4 py-2.5 rounded-2xl shadow-xl shadow-black/80 flex items-center gap-2 animate-bounce">
          <span>🔒</span>
          <span>{lockedNotice}</span>
        </div>
      )}

      {/* Desktop Left Sidebar (Duolingo Style: >= 768px) */}
      <aside className="hidden md:flex flex-col justify-between w-64 lg:w-72 bg-card/95 border-r border-border p-5 min-h-screen fixed left-0 top-0 z-40 select-none transition-colors">
        <div className="space-y-7">
          {/* Brand Logo Header */}
          <div className="flex items-center gap-3 px-3 py-2">
            <JifunoLogo size="md" />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-black tracking-tight text-foreground">Jifuno</span>
                <span className="text-[10px] bg-primary/20 text-primary font-bold px-2 py-0.5 rounded-full border border-primary/30">
                  CBC
                </span>
              </div>
              <p className="text-[10px] text-primary font-medium">
                {language === 'sw' ? 'Jifunze. Cheza. Shinda.' : 'Learn. Play. Level Up.'}
              </p>
            </div>
          </div>

          {/* Nav Items List */}
          <nav className="space-y-2">
            {TABS.map(t => {
              const isActive = currentTab === t.id;
              const isUnlocked = !student || isFeatureUnlocked(t.id, student);
              const label = language === 'sw' ? t.labelSw : t.labelEn;

              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTabClick(t.id)}
                  className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl font-black text-sm transition-all cursor-pointer text-left border-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? 'bg-surface border-primary text-primary shadow-sm scale-[1.02]'
                      : isUnlocked
                      ? 'border-transparent text-muted-foreground hover:text-foreground hover:bg-surface-hover'
                      : 'border-transparent text-muted-foreground/60 opacity-60'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <div className="flex items-center gap-4">
                    <span className="text-2xl shrink-0">{t.icon}</span>
                    <span className="tracking-wide">{label.toUpperCase()}</span>
                  </div>
                  {!isUnlocked && (
                    <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full border border-border">
                      🔒
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer Controls */}
        <div className="space-y-3 pt-4 border-t border-border">
          {onToggleMute && (
            <button
              type="button"
              onClick={onToggleMute}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl bg-surface border border-border hover:border-primary/50 text-xs font-bold text-muted-foreground hover:text-foreground transition-all cursor-pointer"
              title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
            >
              <span>{isMuted ? '🔇' : '🔊'}</span>
              <span>{isMuted ? 'Sound Off (Zima)' : 'Sound On (Sauti)'}</span>
            </button>
          )}

          <div className="px-2 text-[10px] text-muted-foreground leading-tight">
            Kenya CBC Grades 3–6 • KICD Aligned
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Tab Bar (< 768px) with Grade Layout Variants */}
      <nav
        className={`${mobileNavContainerClass} transition-colors`}
        aria-label="Mobile Navigation"
      >
        {TABS.map(t => {
          const isActive = currentTab === t.id;
          const isUnlocked = !student || isFeatureUnlocked(t.id, student);
          const label = language === 'sw' ? t.labelSw : t.labelEn;

          if (gradeUI.isGrade5) {
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleTabClick(t.id)}
                className={`flex-1 flex flex-col items-center justify-center py-1 px-1.5 rounded-xl transition-all cursor-pointer min-h-[50px] ${
                  isActive
                    ? 'bg-[#F5C437] text-[#1A1A1A] font-black border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] translate-y-[-1px]'
                    : isUnlocked
                    ? 'text-white/80 hover:text-white font-bold'
                    : 'text-white/40 opacity-50'
                }`}
                aria-label={label}
                aria-current={isActive ? 'page' : undefined}
              >
                <div className="w-7 h-6 flex items-center justify-center text-lg relative">
                  {t.icon}
                  {!isUnlocked && (
                    <span className="absolute -top-1 -right-1 text-[9px] bg-red-600 rounded-full">
                      🔒
                    </span>
                  )}
                </div>
                <span className="text-[10px] uppercase font-black tracking-tight truncate max-w-[64px]" style={{ fontFamily: "'Lilita One', 'Rubik', sans-serif" }}>
                  {label}
                </span>
              </button>
            );
          }

          if (gradeUI.isGrade6) {
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleTabClick(t.id)}
                className={`flex-1 flex flex-col items-center justify-center py-1.5 px-2 rounded-full transition-all cursor-pointer min-h-[48px] ${
                  isActive
                    ? 'bg-white text-[#161622] font-extrabold shadow-sm'
                    : isUnlocked
                    ? 'text-[#B8B8C4] hover:text-white font-medium'
                    : 'text-[#B8B8C4]/40 opacity-40'
                }`}
                aria-label={label}
                aria-current={isActive ? 'page' : undefined}
              >
                <div className="w-6 h-5 flex items-center justify-center text-base relative">
                  {t.icon}
                  {!isUnlocked && (
                    <span className="absolute -top-1 -right-1 text-[8px] bg-red-600 rounded-full px-0.5">
                      🔒
                    </span>
                  )}
                </div>
                <span className="text-[10px] tracking-tight truncate max-w-[64px] font-semibold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  {label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={t.id}
              type="button"
              onClick={() => handleTabClick(t.id)}
              className={`flex-1 flex flex-col items-center justify-center py-1.5 px-2 rounded-2xl transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary min-h-[52px] ${
                isActive
                  ? 'text-primary font-black'
                  : isUnlocked
                  ? 'text-muted-foreground hover:text-foreground font-medium'
                  : 'text-muted-foreground/60 opacity-60'
              }`}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
            >
              <div
                className={`w-9 h-8 rounded-xl flex items-center justify-center text-xl transition-all relative ${
                  isActive
                    ? 'bg-surface border border-primary/80 -translate-y-0.5 shadow-sm'
                    : ''
                }`}
              >
                {t.icon}
                {!isUnlocked && (
                  <span className="absolute -top-1 -right-1 text-[9px] bg-muted rounded-full">
                    🔒
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-[64px]">
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
