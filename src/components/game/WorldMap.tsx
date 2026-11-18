import React, { useState } from 'react';
import { GameWorld, Mission, StudentProfile } from '../../types/cbe.js';
import { sound } from '../../utils/soundEffects.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { CoinIcon } from '../common/CoinIcon.js';

interface Props {
  worlds: GameWorld[];
  missions: Mission[];
  student: StudentProfile;
  onSelectMission: (missionId: string) => void;
}

export const WorldMap: React.FC<Props> = ({
  worlds,
  missions,
  student,
  onSelectMission
}) => {
  const [activeWorldId, setActiveWorldId] = useState<string>(worlds[0]?.id || 'world-math-kingdom');
  const [selectedMissionPreview, setSelectedMissionPreview] = useState<Mission | null>(null);
  const gradeUI = useGradeUI();

  const activeWorld = worlds.find(w => w.id === activeWorldId) || worlds[0];
  const worldMissions = missions.filter(m => m.worldId === activeWorld?.id);

  const isWorldUnlocked = (world: GameWorld) => {
    return student.level >= world.requiredLevel || student.unlockedWorldIds.includes(world.id);
  };

  const isMissionUnlocked = (m: Mission, idx: number) => {
    if (!isWorldUnlocked(activeWorld)) return false;
    if (idx === 0) return true;
    const prevMission = worldMissions[idx - 1];
    return student.completedMissionIds.includes(prevMission.id);
  };

  const cardBorderClass = gradeUI.isGrade5
    ? 'border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] rounded-[16px]'
    : gradeUI.isGrade6
    ? 'border border-[#D6D6E2] shadow-[0_4px_16px_rgba(22,22,34,0.08)] rounded-[18px]'
    : gradeUI.isGrade4
    ? 'border-2 border-line shadow-card rounded-card'
    : 'border-2 border-line shadow-card rounded-card';

  return (
    <div className="w-full space-y-6">
      {/* World Tabs Selector */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-2 no-scrollbar">
        {worlds.map(w => {
          const unlocked = isWorldUnlocked(w);
          const isSelected = w.id === activeWorldId;

          return (
            <button
              key={w.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setActiveWorldId(w.id);
                setSelectedMissionPreview(null);
              }}
              className={`flex items-center gap-2.5 px-4 py-2.5 border-2 font-bold text-xs md:text-sm whitespace-nowrap transition-all cursor-pointer min-h-[44px] ${
                gradeUI.isGrade5
                  ? isSelected
                    ? 'rounded-[12px] border-[3px] border-[#0D0D0D] bg-cta text-on-cta shadow-[3px_3px_0_#0D0D0D]'
                    : unlocked
                    ? 'rounded-[12px] border-[2px] border-[#0D0D0D] bg-card text-[#1A1A1A] hover:bg-surface'
                    : 'rounded-[12px] border-[2px] border-[#0D0D0D] bg-surface text-muted opacity-60'
                  : gradeUI.isGrade6
                  ? isSelected
                    ? 'rounded-[14px] border border-line bg-cta text-on-cta shadow-sm'
                    : unlocked
                    ? 'rounded-[14px] border border-line bg-card text-foreground hover:bg-surface'
                    : 'rounded-[14px] border border-line bg-surface text-muted opacity-60'
                  : isSelected
                  ? 'rounded-2xl border-2 border-line bg-cta text-on-cta shadow-md'
                  : unlocked
                  ? 'rounded-2xl border-2 border-line bg-card text-foreground hover:bg-surface'
                  : 'rounded-2xl border-2 border-line bg-surface text-muted opacity-60'
              }`}
            >
              <span className="text-base">
                {w.id.includes('math') ? '🏰' : w.id.includes('science') ? '🔬' : w.id.includes('word') ? '📖' : w.id.includes('farm') ? '🌱' : '🌍'}
              </span>
              <span>{w.title}</span>
              {!unlocked && (
                <span className="text-[10px] bg-surface text-muted px-1.5 py-0.5 rounded font-bold">
                  Lvl {w.requiredLevel} 🔒
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* World Hero Banner */}
      {activeWorld && (
        <div className={`p-6 bg-card border-2 relative overflow-hidden ${cardBorderClass}`}>
          <div className="relative z-10 space-y-2 max-w-xl text-left">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
              <span>{activeWorld.swahiliTitle}</span>
              <span>•</span>
              <span>Level {activeWorld.requiredLevel}+ Required</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-foreground">{activeWorld.title}</h2>
            <p className="text-xs md:text-sm text-muted leading-relaxed">
              {activeWorld.description}
            </p>
          </div>
          <div className="absolute right-4 bottom-2 text-7xl opacity-20 pointer-events-none select-none">
            {activeWorld.id.includes('math') ? '🏰' : activeWorld.id.includes('science') ? '🔬' : '🌍'}
          </div>
        </div>
      )}

      {/* Journey Map Path */}
      <div className={`bg-card border-2 p-6 md:p-8 space-y-8 relative overflow-hidden ${cardBorderClass}`}>
        <div className="text-center space-y-1">
          <h3 className="text-xs font-bold text-cta uppercase tracking-widest">
            Learning Trail & CBE Missions
          </h3>
          <p className="text-xs text-muted">
            Tap a mission node to begin your quest!
          </p>
        </div>

        {/* Nodes Journey Path */}
        <div className="flex flex-col items-center space-y-6 relative max-w-md mx-auto">
          {worldMissions.map((mission, idx) => {
            const isCompleted = student.completedMissionIds.includes(mission.id);
            const unlocked = isMissionUnlocked(mission, idx);
            const isBoss = mission.isBossChallenge;

            return (
              <div key={mission.id} className="flex flex-col items-center w-full">
                {/* Node Button */}
                <div className="relative flex flex-col items-center">
                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      sound.playClick();
                      setSelectedMissionPreview(mission);
                    }}
                    className={`w-20 h-20 flex flex-col items-center justify-center font-black text-2xl transition-all transform active:scale-95 shadow-lg relative cursor-pointer border-2 ${
                      gradeUI.isGrade5
                        ? 'rounded-[16px] border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D]'
                        : gradeUI.isGrade6
                        ? 'rounded-[18px] border border-line'
                        : 'rounded-3xl border-line'
                    } ${
                      isCompleted
                        ? 'bg-reward text-foreground'
                        : unlocked
                        ? 'bg-cta text-on-cta animate-bounce'
                        : 'bg-surface text-muted border-line cursor-not-allowed opacity-60'
                    }`}
                  >
                    <span>
                      {isCompleted ? '✓' : isBoss ? '👑' : unlocked ? '⚡' : '🔒'}
                    </span>
                    <span className="text-[10px] font-bold tracking-tight mt-0.5">
                      {isCompleted ? 'CLEARED' : `M-0${idx + 1}`}
                    </span>
                  </button>

                  {/* Stars indicator if completed */}
                  {isCompleted && (
                    <div className="flex items-center gap-0.5 text-xs text-reward mt-1">
                      <span>★</span>
                      <span>★</span>
                      <span>★</span>
                    </div>
                  )}

                  {/* Mission Label */}
                  <div className="text-center mt-2 max-w-[200px]">
                    <span className="text-xs font-bold text-foreground block truncate">
                      {mission.title}
                    </span>
                    <span className="text-[10px] text-primary font-black inline-flex items-center gap-1">
                      <span>+{mission.xpReward} XP • +{mission.coinReward}</span>
                      <CoinIcon size={12} />
                    </span>
                  </div>
                </div>

                {/* Connecting Path line */}
                {idx < worldMissions.length - 1 && (
                  <div className="w-1.5 h-10 bg-line rounded-full my-2 flex items-center justify-center">
                    <div className="w-1 h-3 bg-cta rounded-full" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Mission Preview Sheet / Modal */}
      {selectedMissionPreview && (
        <div className={`bg-card border-2 p-5 md:p-6 shadow-2xl space-y-4 animate-fade-in max-w-lg mx-auto ${cardBorderClass}`}>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 flex items-center justify-center text-3xl border-2 border-line bg-surface ${
                gradeUI.isGrade5 ? 'rounded-[12px]' : 'rounded-2xl'
              }`}>
                {selectedMissionPreview.characterAvatar === 'cheetah' ? '🐆' : selectedMissionPreview.characterAvatar === 'lion' ? '🦁' : '🦉'}
              </div>
              <div className="text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  CBE Challenge • {selectedMissionPreview.difficulty}
                </span>
                <h4 className="text-lg font-black text-foreground">{selectedMissionPreview.title}</h4>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedMissionPreview(null)}
              className="text-muted hover:text-foreground font-bold p-1 cursor-pointer"
            >
              ✕
            </button>
          </div>

          <p className="text-xs md:text-sm text-foreground leading-relaxed bg-surface p-3 rounded-xl border border-line text-left">
            {selectedMissionPreview.storyContext}
          </p>

          <div className="flex items-center justify-between text-xs font-bold text-foreground">
            <span>Rewards on Completion:</span>
            <div className="flex items-center gap-3">
              <span className="text-primary font-black">+{selectedMissionPreview.xpReward} XP ⚡</span>
              <span className="text-reward-foreground font-black inline-flex items-center gap-1">
                <span>+{selectedMissionPreview.coinReward} Coins</span>
                <CoinIcon size={15} />
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onSelectMission(selectedMissionPreview.id);
            }}
            className={`w-full py-3.5 bg-cta text-on-cta font-black text-sm tracking-wide shadow-lg cursor-pointer min-h-[56px] ${
              gradeUI.isGrade5
                ? 'rounded-[12px] border-[3px] border-[#0D0D0D] shadow-[3px_3px_0_#0D0D0D]'
                : gradeUI.isGrade6
                ? 'rounded-[14px]'
                : 'rounded-xl'
            }`}
          >
            START MISSION NOW 🚀
          </button>
        </div>
      )}
    </div>
  );
};
