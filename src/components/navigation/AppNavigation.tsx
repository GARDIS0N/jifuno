import React, { useState } from 'react';
import { Map, Target, Store, User, Lock, Volume2, VolumeX } from 'lucide-react';
import { sound } from '../../utils/soundEffects.js';
import { JifunoLogo } from '../common/JifunoLogo.js';
import { StudentProfile } from '../../types/cbe.js';
import { isFeatureUnlocked, getFeatureLockReason } from '../../config/progressiveUnlock.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { getGradeWorld } from '../../config/gradeWorlds.js';
import { Kasuku } from '../mascot/Kasuku.js';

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
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const TABS: TabItem[] = [
  { id: 'LEARN', labelEn: 'Learn', labelSw: 'Jifunze', Icon: Map },
  { id: 'PRACTICE', labelEn: 'Quests', labelSw: 'Kazi', Icon: Target },
  { id: 'SHOP', labelEn: 'Shop', labelSw: 'Duka', Icon: Store },
  { id: 'ME', labelEn: 'Me', labelSw: 'Mimi', Icon: User }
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
  const gradeUI = useGradeUI();
  const activeGrade = student?.gradeId || gradeUI.grade;
  const tokens = getGradeUiTokens(activeGrade);
  const gradeWorld = getGradeWorld(activeGrade);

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

  return (
    <>
      {/* Locked Notification Toast */}
      {lockedNotice && (
        <div
          role="status"
          style={{
            backgroundColor: tokens.neutralBg,
            borderColor: tokens.neutralBorder,
            color: tokens.neutralText
          }}
          className="fixed top-14 left-1/2 -translate-x-1/2 z-50 border-2 text-xs sm:text-sm font-extrabold px-4 py-2.5 rounded-2xl flex items-center gap-2"
        >
          <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{lockedNotice}</span>
        </div>
      )}

      {/* Desktop Left Sidebar (>= 768px) */}
      <aside className="hidden md:flex flex-col justify-between w-64 lg:w-72 bg-card border-r-2 border-border p-5 min-h-screen fixed left-0 top-0 z-40 select-none">
        <div className="space-y-7">
          <div className="flex items-center gap-3 px-3 py-2">
            <JifunoLogo size="md" />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-black tracking-tight text-foreground">Jifuno</span>
                <span className="text-[10px] bg-surface text-primary font-extrabold px-2 py-0.5 rounded-full border border-line">
                  CBC
                </span>
              </div>
              <p className="text-[10px] text-primary font-bold">
                {language === 'sw' ? 'Jifunze. Cheza. Kua.' : 'Learn. Play. Grow.'}
              </p>
            </div>
          </div>

          <nav className="space-y-2" aria-label="Main Navigation">
            {TABS.map(t => {
              const isActive = currentTab === t.id;
              const isUnlocked = !student || isFeatureUnlocked(t.id, student);
              const label = language === 'sw' ? t.labelSw : t.labelEn;
              const Icon = t.Icon;

              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTabClick(t.id)}
                  style={
                    isActive
                      ? {
                          backgroundColor: tokens.selectedBg,
                          borderColor: tokens.selectedBorder,
                          color: tokens.selectedText
                        }
                      : undefined
                  }
                  className={`w-full min-h-[56px] flex items-center justify-between px-4 py-3 rounded-[16px] font-extrabold text-sm cursor-pointer text-left border-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                    isActive
                      ? ''
                      : isUnlocked
                      ? 'border-transparent text-muted-foreground hover:text-foreground hover:bg-surface'
                      : 'border-transparent text-muted-foreground opacity-60'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <div className="flex items-center gap-3.5">
                    <Icon className="w-5 h-5 shrink-0 stroke-[2.25]" aria-hidden={true} />
                    <span className="tracking-wide uppercase">{label}</span>
                  </div>
                  {!isUnlocked && (
                    <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-border">
          {/* Active Grade World Indicator */}
          <div
            style={{
              background: gradeWorld.heroGradient,
              color: gradeWorld.heroTextColor
            }}
            className="rounded-2xl p-3 flex items-center gap-3 shadow-xs border border-white/15"
          >
            <Kasuku mood="happy" grade={activeGrade} size={40} />
            <div className="min-w-0">
              <div className="text-[10px] font-black uppercase tracking-wider opacity-85">
                Grade {gradeWorld.gradeNumber} World
              </div>
              <div className="text-xs font-black truncate">
                {language === 'sw' ? gradeWorld.worldNameSw : gradeWorld.worldName}
              </div>
            </div>
          </div>

          {onToggleMute && (
            <button
              type="button"
              onClick={onToggleMute}
              style={{
                backgroundColor: tokens.neutralBg,
                borderColor: tokens.neutralBorder,
                color: tokens.neutralText
              }}
              className="w-full min-h-[44px] flex items-center gap-3 px-4 py-2.5 rounded-xl border-2 hover:brightness-95 text-xs font-extrabold cursor-pointer transition-all"
              title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{isMuted ? 'Sound Off (Zima)' : 'Sound On (Sauti)'}</span>
            </button>
          )}

          <div className="px-2 text-[10px] text-muted-foreground font-semibold leading-tight">
            Kenya CBC Grades 1–9 • KICD Aligned
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Tab Bar (< 768px): Clean flat bar, SVG icons, grade highlight, 56px min tap targets */}
      <nav
        style={{
          backgroundColor: tokens.neutralBg,
          borderTopColor: tokens.neutralBorder,
          fontFamily: "'Nunito', sans-serif"
        }}
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t-2 px-2 py-1.5 flex items-center justify-around select-none safe-area-pb"
        aria-label="Mobile Navigation"
      >
        {TABS.map(t => {
          const isActive = currentTab === t.id;
          const isUnlocked = !student || isFeatureUnlocked(t.id, student);
          const label = language === 'sw' ? t.labelSw : t.labelEn;
          const Icon = t.Icon;

          return (
            <button
              key={t.id}
              type="button"
              onClick={() => handleTabClick(t.id)}
              style={{
                backgroundColor: isActive ? tokens.primary : 'transparent',
                color: isActive ? tokens.primaryText : isUnlocked ? tokens.cardMutedText : tokens.disabledText
              }}
              className="flex-1 min-h-[56px] flex flex-col items-center justify-center gap-1 py-1.5 px-2 rounded-[14px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring transition-colors"
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
            >
              <div className="relative flex items-center justify-center">
                <Icon className="w-5 h-5 stroke-[2.5]" aria-hidden={true} />
                {!isUnlocked && (
                  <Lock className="w-3 h-3 absolute -top-1 -right-2.5" aria-hidden="true" />
                )}
              </div>
              <span className="text-[11px] font-extrabold tracking-tight leading-none truncate max-w-[72px]">
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
