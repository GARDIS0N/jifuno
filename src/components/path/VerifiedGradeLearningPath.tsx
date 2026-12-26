import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, LayoutGrid, Map as MapIcon, Play, Sparkles, Trophy } from 'lucide-react';
import { StudentProfile } from '../../types/cbe.js';
import { GradeTheme, normalizeGrade } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { getGradeWorld, JIFUNO_BRAND_COLORS } from '../../config/gradeWorlds.js';
import {
  getApprovedLocationBackdrop,
  getApprovedRewardAsset,
  getApprovedSubjectIcon
} from '../../config/visualUniverseManifest.js';
import { useReducedMotionPreference, springTransition } from '../../utils/motion.js';
import { sound } from '../../utils/soundEffects.js';
import { LearnerDashboardHero } from './LearnerDashboardHero.js';
import { LearningExperiencesHub } from './LearningExperiencesHub.js';
import { PathNode, PathNodeState } from './PathNode.js';
import { Kasuku } from '../mascot/Kasuku.js';
import { ChunkyButton } from '../ui/ChunkyButton.js';

export interface VerifiedDbSubject {
  id: string;
  key: string;
  name: string;
  swahiliName: string;
  icon: string;
  color: string;
  questionCount: number;
  missionCount: number;
}

export interface VerifiedDbMission {
  id: string;
  gradeId: string;
  subjectKey: string;
  subjectName: string;
  subStrandId: string;
  title: string;
  questionCount: number;
  xpReward: number;
  coinReward: number;
}

export interface VerifiedGradeLearningPathProps {
  student: StudentProfile;
  gradeId: string;
  subjects: VerifiedDbSubject[];
  missions: VerifiedDbMission[];
  loading: boolean;
  selectedSubjectKey: string;
  onSelectSubjectKey: (key: string) => void;
  onStartQuest: (questId: string) => void;
  dailyGoalMinutes?: number;
  language?: 'en' | 'sw';
}

const ZIGZAG_OFFSETS = [0, -38, 38, -22, 22];

export const VerifiedGradeLearningPath: React.FC<VerifiedGradeLearningPathProps> = ({
  student,
  gradeId,
  subjects,
  missions,
  loading,
  selectedSubjectKey,
  onSelectSubjectKey,
  onStartQuest,
  dailyGoalMinutes = 10,
  language = 'en'
}) => {
  const gradeNum: GradeTheme = normalizeGrade(gradeId);
  const tokens = getGradeUiTokens(gradeNum);
  const world = getGradeWorld(gradeNum);
  const reducedMotion = useReducedMotionPreference();
  const [viewMode, setViewMode] = useState<'path' | 'grid'>('path');

  const gradeLabel = `Grade ${world.gradeNumber}`;
  const completedIds = student.completedMissionIds || [];

  const visibleMissions = useMemo(() => {
    if (selectedSubjectKey === 'all') return missions;
    return missions.filter(m => m.subjectKey === selectedSubjectKey);
  }, [missions, selectedSubjectKey]);

  const nextMission = useMemo(() => {
    const firstUnfinished = visibleMissions.find(m => !completedIds.includes(m.id));
    return firstUnfinished || visibleMissions[0] || null;
  }, [visibleMissions, completedIds]);

  // Group visible missions into sequential Duolingo-style units of 4 lessons
  const units = useMemo(() => {
    const chunkSize = 4;
    const result: Array<{
      unitIndex: number;
      locationName: string;
      missions: VerifiedDbMission[];
      completedInUnit: number;
    }> = [];

    for (let i = 0; i < visibleMissions.length; i += chunkSize) {
      const slice = visibleMissions.slice(i, i + chunkSize);
      const unitIdx = Math.floor(i / chunkSize);
      const locationName = world.locations[unitIdx % world.locations.length];
      const completedInUnit = slice.filter(m => completedIds.includes(m.id)).length;
      result.push({
        unitIndex: unitIdx,
        locationName,
        missions: slice,
        completedInUnit
      });
    }
    return result;
  }, [visibleMissions, world.locations, completedIds]);

  const totalQuestions = missions.reduce((sum, m) => sum + m.questionCount, 0);
  const completedVisibleCount = visibleMissions.filter(m => completedIds.includes(m.id)).length;
  const rewardChestAsset = getApprovedRewardAsset('treasure_chest', gradeNum);

  return (
    <div
      data-testid="verified-db-grade-quests"
      className="w-full max-w-2xl mx-auto space-y-5 text-left py-2 px-3 sm:px-0 pb-12"
    >
      {/* 1. Personalised Grade World Hero */}
      <LearnerDashboardHero
        student={student}
        gradeNum={gradeNum}
        gradeLabel={gradeLabel}
        dailyGoalMinutes={dailyGoalMinutes}
        language={language}
      />

      {/* 2. Continue Learning CTA Card */}
      {!loading && nextMission && (
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={springTransition}
          style={{
            backgroundColor: JIFUNO_BRAND_COLORS.warmCream,
            color: '#14532D',
            borderTopColor: 'rgba(20,83,45,0.22)',
            borderLeftColor: 'rgba(20,83,45,0.22)',
            borderRightColor: 'rgba(20,83,45,0.22)',
            borderBottomColor: JIFUNO_BRAND_COLORS.forestGreen,
            borderRadius: tokens.cardRadius
          }}
          className="w-full p-4 sm:p-5 border-2 border-b-[6px] shadow-md space-y-4"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span
              style={{
                backgroundColor: nextMission.subjectKey.toLowerCase().includes('kisw')
                  ? JIFUNO_BRAND_COLORS.kiswahiliTeal
                  : JIFUNO_BRAND_COLORS.forestGreen,
                color: '#FFFDF2'
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{nextMission.subjectName}</span>
            </span>

            <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-[#FACC15]/30 text-[#14532D] border border-[#CA8A04]/40">
              {language === 'sw' ? 'Somo Lifuatalo' : 'Up Next'} · +{nextMission.xpReward} XP
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <h2
                className="text-lg sm:text-xl font-black text-[#14532D] leading-snug"
                style={{ fontFamily: tokens.fontDisplay }}
              >
                {nextMission.title}
              </h2>
              <p className="text-xs font-bold text-[#14532D]/75">
                {nextMission.questionCount} {language === 'sw' ? 'maswali yaliyothibitishwa' : 'verified CBC questions'} · +{nextMission.coinReward} Shilingi
              </p>
            </div>
            <div className="shrink-0 hidden xs:block">
              <Kasuku mood="excited" grade={gradeNum} size={56} />
            </div>
          </div>

          <ChunkyButton
            grade={gradeNum}
            variant="primary"
            onClick={() => {
              sound.playClick();
              onStartQuest(nextMission.id);
            }}
            className="w-full"
          >
            <span className="inline-flex items-center justify-center gap-2">
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>{language === 'sw' ? 'ENDELEA NA SOMO' : 'CONTINUE LEARNING'}</span>
            </span>
          </ChunkyButton>
        </motion.div>
      )}

      {/* 2b. Learning Experiences & Revision Discovery Hub (Reading Library, Math Lab, Science Lab, Revision) */}
      {!loading && subjects.length > 0 && (
        <LearningExperiencesHub
          gradeNum={gradeNum}
          subjects={subjects}
          selectedSubjectKey={selectedSubjectKey}
          onSelectSubjectKey={onSelectSubjectKey}
          language={language}
        />
      )}

      {/* 3. Subject Filter & View Switcher */}
      <div className="rounded-3xl bg-card border-2 border-line p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase bg-[#14532D]/10 text-[#14532D]">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>
                {language === 'sw'
                  ? `${gradeLabel} · ${world.worldNameSw}`
                  : `${gradeLabel} · ${world.worldName}`}
              </span>
            </span>
            <p className="text-xs font-bold text-muted-foreground mt-1">
              {completedVisibleCount}/{visibleMissions.length}{' '}
              {language === 'sw' ? 'masomo yamekamilika' : 'quests completed'} · {totalQuestions}{' '}
              {language === 'sw' ? 'maswali' : 'questions'}
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1]">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setViewMode('path');
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                viewMode === 'path' ? 'bg-[#14532D] text-[#FFFDF2] shadow-xs' : 'text-[#14532D] hover:bg-white/80'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{language === 'sw' ? 'Njia' : 'Path'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setViewMode('grid');
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                viewMode === 'grid' ? 'bg-[#14532D] text-[#FFFDF2] shadow-xs' : 'text-[#14532D] hover:bg-white/80'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{language === 'sw' ? 'Orodha' : 'List'}</span>
            </button>
          </div>
        </div>

        {subjects.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onSelectSubjectKey('all');
              }}
              className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-extrabold border-2 transition-all cursor-pointer ${
                selectedSubjectKey === 'all'
                  ? 'bg-[#14532D] text-[#FFFDF2] border-[#14532D]'
                  : 'bg-[#F8FAFC] text-[#14532D] border-[#CBD5E1] hover:border-[#14532D]/60'
              }`}
            >
              {language === 'sw' ? 'Masomo Yote' : 'All Subjects'}
            </button>
            {subjects.map(subj => {
              const isSelected = selectedSubjectKey === subj.key;
              const isKiswahili = subj.key.toLowerCase().includes('kisw') || subj.name.toLowerCase().includes('kiswahili');
              const approvedIcon = getApprovedSubjectIcon(gradeNum, `${subj.key} ${subj.name}`);
              return (
                <button
                  key={subj.key}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onSelectSubjectKey(subj.key);
                  }}
                  style={
                    isSelected && isKiswahili
                      ? { backgroundColor: JIFUNO_BRAND_COLORS.kiswahiliTeal, borderColor: JIFUNO_BRAND_COLORS.kiswahiliTeal, color: '#FFFFFF' }
                      : undefined
                  }
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold border-2 transition-all cursor-pointer ${
                    isSelected
                      ? isKiswahili
                        ? ''
                        : 'bg-[#14532D] text-[#FFFDF2] border-[#14532D]'
                      : 'bg-[#F8FAFC] text-[#14532D] border-[#CBD5E1] hover:border-[#14532D]/60'
                  }`}
                >
                  {approvedIcon && (
                    <img
                      src={approvedIcon.path}
                      alt=""
                      className="w-5 h-5 rounded-full object-cover shrink-0"
                      loading="lazy"
                      onError={e => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  )}
                  <span>
                    {language === 'sw' ? subj.swahiliName : subj.name} ({subj.missionCount})
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Learning Path Content */}
      {loading ? (
        <div className="rounded-3xl bg-card border-2 border-line p-8 text-center space-y-3">
          <Kasuku mood="thinking" grade={gradeNum} size={64} />
          <p className="text-sm font-extrabold text-muted-foreground">
            {language === 'sw' ? `Inapakia masomo ya ${gradeLabel}...` : `Loading verified ${gradeLabel} quests...`}
          </p>
        </div>
      ) : visibleMissions.length === 0 ? (
        <div className="rounded-3xl bg-card border-2 border-line p-8 text-center space-y-3">
          <Kasuku mood="curious" grade={gradeNum} size={72} />
          <h3 className="text-base font-black text-foreground">
            {language === 'sw' ? `Masomo ya ${gradeLabel} yanakuja hivi karibuni` : `${gradeLabel} quests are coming soon`}
          </h3>
          <p className="text-xs font-semibold text-muted-foreground max-w-md mx-auto">
            {language === 'sw'
              ? 'Hakuna maswali ya gredi nyingine yatakayoonyeshwa hapa. Maswali yaliyothibitishwa ya gredi yako yataonekana punde tu yakichapishwa.'
              : 'No questions from other grades will be substituted. Verified questions for your grade will appear here as soon as they are published.'}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {visibleMissions.map(m => {
            const isDone = completedIds.includes(m.id);
            const isNext = nextMission?.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  onStartQuest(m.id);
                }}
                className={`text-left rounded-2xl bg-card border-2 p-4 shadow-sm transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                  isNext
                    ? 'border-[#14532D] ring-2 ring-[#FACC15]/60'
                    : 'border-line hover:border-[#14532D]/60'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#0D9488]">
                      {m.subjectName}
                    </span>
                    {isDone ? (
                      <span className="text-[11px] font-black text-emerald-600">✓ Done</span>
                    ) : isNext ? (
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-[#FACC15] text-[#14532D]">
                        Next
                      </span>
                    ) : null}
                  </div>
                  <h3 className="text-sm font-black text-foreground leading-snug">{m.title}</h3>
                </div>
                <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground pt-1 border-t border-line/60">
                  <span>{m.questionCount} questions</span>
                  <span className="text-[#14532D] font-extrabold">Play →</span>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        /* Duolingo-Style Winding Unit Path */
        <div className="space-y-6">
          {units.map(unit => {
            const locBackdrop = getApprovedLocationBackdrop(gradeNum, unit.unitIndex);
            const unitPct = Math.round((unit.completedInUnit / Math.max(1, unit.missions.length)) * 100);
            return (
              <section
                key={`unit-${unit.unitIndex}`}
                className="rounded-3xl border-2 border-line bg-card/85 overflow-hidden shadow-sm"
              >
                {/* Unit Banner Header */}
                <div
                  style={{
                    background: world.heroGradient,
                    color: world.heroTextColor
                  }}
                  className="relative px-5 py-4 overflow-hidden flex items-center justify-between gap-3"
                >
                  {locBackdrop && (
                    <>
                      <img
                        src={locBackdrop.path}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
                        onError={e => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                      <div className="absolute inset-0 bg-[#14532D]/60 pointer-events-none" />
                    </>
                  )}
                  <div className="relative z-10 min-w-0">
                    <div className="text-[10px] font-black uppercase tracking-widest text-[#FACC15]">
                      {language === 'sw' ? `Sura ya ${unit.unitIndex + 1}` : `Unit ${unit.unitIndex + 1}`} · {world.worldName}
                    </div>
                    <h3 className="text-base sm:text-lg font-black truncate text-[#FFFDF2]">
                      {unit.locationName}
                    </h3>
                  </div>
                  <div className="relative z-10 shrink-0 text-right">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/25 text-[#FFFDF2] text-[11px] font-black tabular-nums">
                      <Trophy className="w-3.5 h-3.5 text-[#FACC15]" aria-hidden="true" />
                      <span>{unitPct}%</span>
                    </span>
                  </div>
                </div>

                {/* Winding Path Nodes */}
                <div className="py-7 px-4 flex flex-col items-center gap-6">
                  {unit.missions.map((mission, idx) => {
                    const isDone = completedIds.includes(mission.id);
                    const isCurrent = nextMission?.id === mission.id;
                    const isBossNode = idx === unit.missions.length - 1 && unit.missions.length >= 3;
                    const nodeState: PathNodeState = isDone
                      ? 'completed'
                      : isCurrent
                      ? 'current'
                      : isBossNode
                      ? 'bonus_chest'
                      : 'available';
                    const offsetX = ZIGZAG_OFFSETS[idx % ZIGZAG_OFFSETS.length];

                    return (
                      <div
                        key={mission.id}
                        style={{ transform: `translateX(${offsetX}px)` }}
                        className="relative flex flex-col items-center"
                      >
                        <PathNode
                          title={mission.title}
                          state={nodeState}
                          grade={gradeNum}
                          stars={isDone ? 3 : 0}
                          language={language}
                          showBuddy={isCurrent}
                          onClick={() => {
                            sound.playClick();
                            onStartQuest(mission.id);
                          }}
                          accentBg={
                            !isDone && !isCurrent && !isBossNode
                              ? JIFUNO_BRAND_COLORS.kiswahiliTeal
                              : undefined
                          }
                          accentEdge={
                            !isDone && !isCurrent && !isBossNode ? '#0F766E' : undefined
                          }
                          accentText={!isDone && !isCurrent && !isBossNode ? '#FFFFFF' : undefined}
                          icon={
                            isBossNode && !isDone && rewardChestAsset ? (
                              <img
                                src={rewardChestAsset.path}
                                alt="Checkpoint Chest"
                                className="w-9 h-9 rounded-full object-cover"
                                loading="lazy"
                              />
                            ) : undefined
                          }
                        />
                        <span className="mt-0.5 text-[10px] font-bold text-muted-foreground">
                          {mission.subjectName} · {mission.questionCount}Q
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default VerifiedGradeLearningPath;
