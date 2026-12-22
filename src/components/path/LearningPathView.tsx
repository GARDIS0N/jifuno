import { staggerContainerVariants, staggerItemVariants, tapSpringFeedback } from '../../motion/motionPresets.js';
import { StarIcon, TrophyIcon, LockIcon, ArrowRightIcon, SparklesIcon } from '../common/JifunoIcons.js';
import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, X } from 'lucide-react';
import { StudentProfile } from '../../types/cbe.js';
import {
  getCurriculumGrade,
  CurriculumSubject,
  CurriculumStrand,
  CurriculumSubStrand,
  CurriculumQuest
} from '../../data/curriculum/index.js';
import { sound } from '../../utils/soundEffects.js';
import { CurriculumIcon } from '../common/CurriculumIcon.js';
import { useReducedMotionPreference, springTransition } from '../../utils/motion.js';
import { recommendNextLesson } from '../../utils/learningEngine.js';
import { getOnboardingState } from '../../services/onboardingStorage.js';
import { cbeApi } from '../../services/cbeApi.js';
import { useGradeUI } from '../../utils/themeManager.js';
import { getGradeUiTokens } from '../../utils/gradeStyles.js';
import { PathNode } from './PathNode.js';
import { GradeScenery } from './GradeScenery.js';
import { PathMapSkeleton } from './PathMapSkeleton.js';
import { BuddyAccessory } from '../mascot/Buddy.js';
import { JifunoMascot } from '../mascot/JifunoMascot.js';
import { ChunkyButton } from '../ui/ChunkyButton.js';
import { WorldCard } from '../ui/WorldCard.js';
import { LearnerDashboardHero } from './LearnerDashboardHero.js';
import { mapSubjectToLearningWorld } from '../../utils/learningWorlds.js';
import { Grade3PlaygroundHome } from './skins/Grade3PlaygroundHome.js';
import { Grade4StoryWorldHome } from './skins/Grade4StoryWorldHome.js';
import { Grade5ArcadeHome } from './skins/Grade5ArcadeHome.js';
import { Grade6DashboardHome } from './skins/Grade6DashboardHome.js';

interface Props {
  student: StudentProfile;
  gradeId: string;
  onStartQuest: (questId: string) => void;
  language?: 'en' | 'sw';
  hiddenSubjectIds?: string[];
  isLoading?: boolean;
  onVerifiedMissionsLoaded?: (count: number) => void;
}

function getLocalized(val: any, lang: 'en' | 'sw' = 'en'): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    if (lang === 'sw') return val.sw || val.en || '';
    return val.en || val.sw || '';
  }
  return String(val);
}

export const LearningPathView: React.FC<Props> = ({
  student,
  gradeId,
  onStartQuest,
  language = 'en',
  hiddenSubjectIds = [],
  isLoading = false,
  onVerifiedMissionsLoaded
}) => {
  const reducedMotion = useReducedMotionPreference();
  const grade = useMemo(() => {
    return getCurriculumGrade(gradeId) || null;
  }, [gradeId]);

  // Dynamic published missions for Grades 1, 2, 7, 8, 9 (and any grade without static local packs)
  const [dbGradeLoading, setDbGradeLoading] = useState(false);
  const [dbGradeSubjects, setDbGradeSubjects] = useState<Array<{
    id: string;
    key: string;
    name: string;
    swahiliName: string;
    icon: string;
    color: string;
    questionCount: number;
    missionCount: number;
  }>>([]);
  const [dbGradeMissions, setDbGradeMissions] = useState<Array<{
    id: string;
    gradeId: string;
    subjectKey: string;
    subjectName: string;
    subStrandId: string;
    title: string;
    questionCount: number;
    xpReward: number;
    coinReward: number;
  }>>([]);
  const [selectedDbSubjectKey, setSelectedDbSubjectKey] = useState<string>('all');

  // Fetch live Supabase PUBLISHED + VERIFIED missions for ALL configured grades (Grades 1–9)
  useEffect(() => {
    let cancelled = false;
    setDbGradeLoading(true);
    setSelectedDbSubjectKey('all');
    cbeApi.getGradeMissions(gradeId).then((res) => {
      if (cancelled) return;
      const subjects = res.subjects || [];
      const missions = res.missions || [];
      setDbGradeSubjects(subjects);
      setDbGradeMissions(missions);
      onVerifiedMissionsLoaded?.(missions.length);
    }).finally(() => {
      if (!cancelled) setDbGradeLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [gradeId]);

  const religiousStream = student.religiousStream || 'CRE';

  // 1. Filter subjects strictly for learner's grade, family's stream, and parent controls
  const filteredSubjects = useMemo(() => {
    if (!grade) return [];
    return grade.subjects
      .filter(subj => {
        // Exclude parent-hidden subjects
        if (hiddenSubjectIds.includes(subj.id)) return false;

        // Exclude optional subjects by default so learner focuses on core CBC
        if (subj.isOptional) return false;

        // If subject has an explicit religious stream, filter to match family choice
        if (subj.religiousEducationStream) {
          return subj.religiousEducationStream === religiousStream;
        }

        // Also filter by legacy RE subject IDs/titles when religiousEducationStream is omitted
        const idLow = (subj.id || '').toLowerCase();
        const titleLow = (subj.title?.en || '').toLowerCase();
        if (idLow.includes('ire') || titleLow.includes('islamic')) {
          return religiousStream === 'IRE';
        }
        if (idLow.includes('hre') || titleLow.includes('hindu')) {
          return religiousStream === 'HRE';
        }
        if (idLow.includes('cre') || titleLow.includes('christian')) {
          return religiousStream === 'CRE';
        }

        return true;
      })
      .map(subj => {
        // Customize Religious Education subject to reflect family choice (Christian, Islamic, Hindu)
        const isRE =
          subj.id.includes('-re-') ||
          subj.id.startsWith('re-') ||
          subj.title.en.toLowerCase().includes('religious education');

        if (isRE) {
          if (religiousStream === 'CRE') {
            return {
              ...subj,
              title: { en: 'Christian Religious Education', sw: 'Elimu ya Dini ya Kikristo' },
              icon: 'Church',
              color: '#3b82f6'
            };
          }
          if (religiousStream === 'IRE') {
            return {
              ...subj,
              title: { en: 'Islamic Religious Education', sw: 'Elimu ya Dini ya Kiislamu' },
              icon: 'Moon',
              color: '#059669'
            };
          }
          if (religiousStream === 'HRE') {
            return {
              ...subj,
              title: { en: 'Hindu Religious Education', sw: 'Elimu ya Dini ya Kihindu' },
              icon: 'Scroll',
              color: '#d97706'
            };
          }
        }
        return subj;
      });
  }, [grade, religiousStream]);

  // Subject selection: default to learner's top interest from onboarding or first subject
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(() => {
    try {
      const obState = getOnboardingState();
      const topInterest = obState.selectedInterests?.[0]?.toLowerCase();
      if (topInterest) {
        const matched = filteredSubjects.find(s => {
          const sId = s.id.toLowerCase();
          const sTitle = (s.title.en || '').toLowerCase();
          if (topInterest === 'math') return sId.includes('math') || sTitle.includes('math') || sTitle.includes('hisabati');
          if (topInterest === 'english') return sId.includes('eng') || sTitle.includes('english') || sTitle.includes('kiingereza');
          if (topInterest === 'kiswahili') return sId.includes('kisw') || sTitle.includes('kiswahili');
          if (topInterest === 'science') return sId.includes('sci') || sId.includes('env') || sTitle.includes('science') || sTitle.includes('sayansi') || sTitle.includes('mazingira');
          if (topInterest === 'social') return sId.includes('soc') || sId.includes('agri') || sTitle.includes('social') || sTitle.includes('jamii') || sTitle.includes('kilimo');
          return sId.includes(topInterest) || sTitle.includes(topInterest);
        });
        if (matched) return matched.id;
      }
    } catch (_) {}
    return filteredSubjects[0]?.id || grade?.subjects[0]?.id || '';
  });

  const activeSubject = useMemo(() => {
    return filteredSubjects.find(s => s.id === selectedSubjectId) || filteredSubjects[0] || grade?.subjects[0];
  }, [filteredSubjects, selectedSubjectId, grade]);

  // Flatten all quests in the active subject to calculate next uncompleted quest
  const subjectQuests = useMemo(() => {
    const list: {
      quest: CurriculumQuest;
      strand: CurriculumStrand;
      subStrand: CurriculumSubStrand;
      isCompleted: boolean;
      stars: number;
    }[] = [];

    activeSubject?.strands.forEach(strand => {
      strand.subStrands.forEach(subStrand => {
        subStrand.quests.forEach(quest => {
          const isCompleted = Boolean(student.completedMissionIds?.includes(quest.id));
          list.push({
            quest,
            strand,
            subStrand,
            isCompleted,
            stars: isCompleted ? 3 : 0
          });
        });
      });
    });

    return list;
  }, [activeSubject, student.completedMissionIds]);

  // Learning Engine: Authoritative Next Lesson Recommendation
  const recommendedResult = useMemo(() => {
    return recommendNextLesson({
      gradeId,
      completedLessonIds: student.completedMissionIds,
      preferredSubjectId: activeSubject?.id || selectedSubjectId
    });
  }, [gradeId, student.completedMissionIds, activeSubject?.id, selectedSubjectId]);

  // Find the authoritative NEXT lesson node (highlighted on the learning path)
  const nextLessonItem = useMemo(() => {
    const matched = subjectQuests.find(q => q.quest.id === recommendedResult.questId);
    if (matched) return matched;
    const uncompleted = subjectQuests.find(q => !q.isCompleted);
    return uncompleted || subjectQuests[0] || null;
  }, [subjectQuests, recommendedResult.questId]);

  // Selected or active strand (unit) for the short lesson path
  const [selectedStrandId, setSelectedStrandId] = useState<string | null>(null);

  const activeStrand = useMemo(() => {
    if (selectedStrandId) {
      const found = activeSubject?.strands.find(s => s.id === selectedStrandId);
      if (found) return found;
    }
    return nextLessonItem?.strand || activeSubject?.strands[0];
  }, [activeSubject, selectedStrandId, nextLessonItem]);

  // Short path nodes (3-5 nodes for the active strand)
  const strandQuests = useMemo(() => {
    if (!activeStrand) return [];
    const list: {
      quest: CurriculumQuest;
      subStrand: CurriculumSubStrand;
      isCompleted: boolean;
      isNext: boolean;
    }[] = [];

    activeStrand.subStrands.forEach(subStrand => {
      subStrand.quests.forEach(quest => {
        const isCompleted = Boolean(student.completedMissionIds?.includes(quest.id));
        const isNext = nextLessonItem?.quest.id === quest.id;
        list.push({
          quest,
          subStrand,
          isCompleted,
          isNext
        });
      });
    });

    return list;
  }, [activeStrand, student.completedMissionIds, nextLessonItem]);

  const handleSelectSubject = (subjId: string) => {
    sound.playClick();
    setSelectedSubjectId(subjId);
    setSelectedStrandId(null);
  };

  const handlePrimaryContinue = () => {
    if (nextLessonItem) {
      sound.playClick();
      onStartQuest(nextLessonItem.quest.id);
    }
  };

  // Sine wave offsets for the zig-zag node path
  const OFFSETS = [0, -36, 36, -20, 20];

  const nextQuestTitle = activeSubject?.id?.includes('kisw')
    ? getLocalized(nextLessonItem?.quest.title, 'sw') || 'Kujifunza'
    : getLocalized(nextLessonItem?.quest.title, 'en') || 'Learning';

  const gradeUI = useGradeUI();
  const pathTokens = getGradeUiTokens(gradeUI.grade);
  const [showFullQuestMap, setShowFullQuestMap] = useState(true);
  const [selectedLessonSheet, setSelectedLessonSheet] = useState<{
    quest: CurriculumQuest;
    subStrand: CurriculumSubStrand;
    isBonusChest?: boolean;
  } | null>(null);

  let buddyAccessory: BuddyAccessory = 'none';
  let dailyGoalMinutes = 10;
  try {
    const ob = getOnboardingState();
    buddyAccessory = ob.guestProgress?.buddyAccessory || 'none';
    dailyGoalMinutes = ob.dailyGoalMinutes || 10;
  } catch {
    buddyAccessory = 'none';
  }

  const learningWorlds = useMemo(() => {
    return filteredSubjects.map(subj =>
      mapSubjectToLearningWorld(subj, student.completedMissionIds || [], language)
    );
  }, [filteredSubjects, student.completedMissionIds, language]);

  const activeWorld = useMemo(() => {
    return learningWorlds.find(w => w.subjectId === activeSubject?.id) || learningWorlds[0] || null;
  }, [learningWorlds, activeSubject]);

  const recommendedWorlds = useMemo(() => {
    return learningWorlds
      .filter(w => w.subjectId !== activeSubject?.id && w.nextQuest)
      .slice(0, 2);
  }, [learningWorlds, activeSubject]);

  if (isLoading) {
    return <PathMapSkeleton grade={gradeUI.grade} />;
  }

  // Published verified missions view for Grades 1, 2, 7, 8, and 9 (strictly grade-isolated)
  // Must run BEFORE static-pack `filteredSubjects.length === 0` check so Grades 1/2/7/8/9 never stick on skeleton.
  if (!grade) {
    const gradeLabel = gradeId.replace('grade-', 'Grade ');
    const visibleMissions =
      selectedDbSubjectKey === 'all'
        ? dbGradeMissions
        : dbGradeMissions.filter(m => m.subjectKey === selectedDbSubjectKey);

    return (
      <div
        data-testid="verified-db-grade-quests"
        className="w-full max-w-2xl mx-auto space-y-5 text-left py-2 px-3 sm:px-0"
      >
        <div className="rounded-3xl bg-card border border-line p-5 shadow-md space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase bg-primary/15 text-primary">
                {language === 'sw' ? `${gradeLabel} · Maswali Yaliyothibitishwa` : `${gradeLabel} · Verified CBC Practice`}
              </span>
              <h2 className="text-xl font-black text-foreground mt-1">
                {language === 'sw' ? `Masomo ya ${gradeLabel}` : `${gradeLabel} Learning Quests`}
              </h2>
            </div>
            <span className="text-xs font-extrabold text-muted-foreground">
              {dbGradeMissions.reduce((sum, m) => sum + m.questionCount, 0)}{' '}
              {language === 'sw' ? 'maswali' : 'questions'}
            </span>
          </div>

          {dbGradeSubjects.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedDbSubjectKey('all')}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold border transition-all cursor-pointer ${
                  selectedDbSubjectKey === 'all'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface text-foreground border-line'
                }`}
              >
                {language === 'sw' ? 'Masomo Yote' : 'All Subjects'}
              </button>
              {dbGradeSubjects.map((subj) => (
                <button
                  key={subj.key}
                  type="button"
                  onClick={() => setSelectedDbSubjectKey(subj.key)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold border transition-all cursor-pointer ${
                    selectedDbSubjectKey === subj.key
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface text-foreground border-line'
                  }`}
                >
                  {language === 'sw' ? subj.swahiliName : subj.name} ({subj.missionCount})
                </button>
              ))}
            </div>
          )}
        </div>

        {dbGradeLoading ? (
          <div className="rounded-3xl bg-card border border-line p-8 text-center text-sm font-bold text-muted-foreground">
            {language === 'sw' ? `Inapakia masomo ya ${gradeLabel}...` : `Loading verified ${gradeLabel} quests...`}
          </div>
        ) : visibleMissions.length === 0 ? (
          <div className="rounded-3xl bg-card border border-line p-8 text-center space-y-2">
            <h3 className="text-base font-black text-foreground">
              {language === 'sw' ? `Masomo ya ${gradeLabel} yanakuja hivi karibuni` : `${gradeLabel} quests are coming soon`}
            </h3>
            <p className="text-xs font-semibold text-muted-foreground">
              {language === 'sw'
                ? 'Hakuna maswali ya gredi nyingine yatakayoonyeshwa hapa. Maswali yaliyothibitishwa ya gredi yako yataonekana punde tu yakichapishwa.'
                : 'No questions from other grades will be substituted. Verified questions for your grade will appear here as soon as they are published.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-8">
            {visibleMissions.map((m) => {
              const isDone = Boolean(student.completedMissionIds?.includes(m.id));
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onStartQuest(m.id);
                  }}
                  className="text-left rounded-2xl bg-card border-2 border-line hover:border-primary p-4 shadow-sm transition-all cursor-pointer flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wide text-primary">
                        {m.subjectName}
                      </span>
                      {isDone && (
                        <span className="text-[11px] font-black text-emerald-600">✓ Done</span>
                      )}
                    </div>
                    <h3 className="text-sm font-black text-foreground leading-snug">{m.title}</h3>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground pt-1 border-t border-line/60">
                    <span>{m.questionCount} questions</span>
                    <span className="text-primary font-extrabold">Play →</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (filteredSubjects.length === 0) {
    return <PathMapSkeleton grade={gradeUI.grade} />;
  }

  // Per-Grade UI Skins (Phase 2)
  if (!showFullQuestMap) {
    const commonSkinProps = {
      student,
      subjects: filteredSubjects,
      activeSubject,
      nextQuest: nextLessonItem ? nextLessonItem.quest : null,
      onSelectSubject: handleSelectSubject,
      onStartQuest,
      language
    };

    let skinComponent: React.ReactNode = null;
    if (gradeUI.grade === '3') {
      skinComponent = <Grade3PlaygroundHome {...commonSkinProps} />;
    } else if (gradeUI.grade === '4') {
      skinComponent = <Grade4StoryWorldHome {...commonSkinProps} />;
    } else if (gradeUI.grade === '5') {
      skinComponent = <Grade5ArcadeHome {...commonSkinProps} />;
    } else if (gradeUI.grade === '6') {
      skinComponent = <Grade6DashboardHome {...commonSkinProps} />;
    }

    if (skinComponent) {
      return (
        <div className="w-full space-y-4">
          {skinComponent}
          <div className="max-w-2xl mx-auto px-3 sm:px-0 pt-2 pb-8 text-center">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowFullQuestMap(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-card border border-border hover:border-primary/50 text-xs font-bold text-muted-foreground hover:text-foreground transition-all cursor-pointer shadow-xs"
            >
              <SparklesIcon size={16} className="inline mr-1" />
              <span>{language === 'sw' ? 'Tazama Njia Kamili ya Maswali (Mtaala)' : 'Explore Complete Curriculum Quest Map'}</span>
              <ArrowRightIcon size={16} className="inline" />
            </button>
          </div>
        </div>
      );
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 text-left py-2 px-3 sm:px-0">
      {/* Return to Dashboard header when viewing full map */}
      {showFullQuestMap && (
        <div className="flex items-center justify-between pb-1">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowFullQuestMap(false);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-card border border-border text-xs font-bold text-foreground hover:bg-surface transition-all cursor-pointer shadow-xs"
          >
            <span>←</span>
            <span>{language === 'sw' ? 'Rudi Kwenye Dashibodi' : 'Back to Dashboard'}</span>
          </button>
          <span className="text-xs font-extrabold" style={{ color: pathTokens.headingText }}>
            {getLocalized(grade.name, language)}
          </span>
        </div>
      )}
      {/* =========================================================================
          0. PERSONALISED LEARNER DASHBOARD HERO
          Welcome, avatar/buddy, current grade, XP & level, daily goal ring,
          streak, and recent achievements driven by live StudentProfile data.
          ========================================================================= */}
      <LearnerDashboardHero
        student={student}
        gradeNum={gradeUI.grade}
        gradeLabel={getLocalized(grade.name, language)}
        buddyAccessory={buddyAccessory}
        dailyGoalMinutes={dailyGoalMinutes}
        language={language}
      />

      {/* Live Supabase PUBLISHED + VERIFIED quests for Grades 3–6 (strictly grade-isolated) */}
      {dbGradeMissions.length > 0 && (
        <section
          data-testid="verified-db-missions-section"
          className="rounded-3xl bg-card border border-line p-4 sm:p-5 shadow-sm space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-primary/15 text-primary">
                {language === 'sw' ? 'Maswali Mapya Yaliyothibitishwa' : 'New Verified CBC Quests'}
              </span>
              <h3 className="text-base font-black text-foreground mt-1">
                {language === 'sw'
                  ? `Mazoezi Yaliyochapishwa (${getLocalized(grade.name, language)})`
                  : `Published ${getLocalized(grade.name, language)} Practice`}
              </h3>
            </div>
            <span className="text-xs font-extrabold text-muted-foreground">
              {dbGradeMissions.reduce((sum, m) => sum + m.questionCount, 0)}{' '}
              {language === 'sw' ? 'maswali' : 'questions'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {dbGradeMissions.map((m) => {
              const isDone = Boolean(student.completedMissionIds?.includes(m.id));
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onStartQuest(m.id);
                  }}
                  className="text-left rounded-2xl bg-surface/60 border-2 border-line hover:border-primary p-3.5 transition-all cursor-pointer flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wide text-primary">
                        {m.subjectName}
                      </span>
                      {isDone && (
                        <span className="text-[11px] font-black text-emerald-600">✓ Done</span>
                      )}
                    </div>
                    <h4 className="text-sm font-black text-foreground leading-snug">{m.title}</h4>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground pt-1 border-t border-line/60">
                    <span>{m.questionCount} questions</span>
                    <span className="text-primary font-extrabold">Play →</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* =========================================================================
          1. ONE LARGE CONTINUE CARD DIRECTLY UNDER TOP BAR
          Immediately communicates what the learner should do next with
          expressive mascot intro and chunky primary CTA.
          ========================================================================= */}
      {nextLessonItem && (
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={springTransition}
          style={{
            backgroundColor: pathTokens.neutralBg,
            color: pathTokens.cardHeadingText,
            borderTopColor: pathTokens.neutralBorder,
            borderLeftColor: pathTokens.neutralBorder,
            borderRightColor: pathTokens.neutralBorder,
            borderBottomColor: pathTokens.primaryEdge,
            borderRadius: pathTokens.cardRadius
          }}
          className="w-full p-5 sm:p-6 border-2 border-b-[6px] shadow-md space-y-4"
        >
          {/* Top Line: Active Learning World Badge + Next Up Tag */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider shadow-xs"
              style={{
                backgroundColor: pathTokens.primary,
                color: pathTokens.primaryText
              }}
            >
              <CurriculumIcon name={activeSubject?.icon || 'Calculator'} size={15} />
              <span>{activeWorld?.worldName || getLocalized(activeSubject?.title, language)}</span>
            </span>

            <span
              className="text-[11px] font-extrabold px-2.5 py-1 rounded-lg border"
              style={{
                backgroundColor: pathTokens.selectedBg,
                color: pathTokens.selectedText,
                borderColor: pathTokens.selectedBorder
              }}
            >
              {language === 'sw' ? 'Somo Lifuatalo' : 'Continue Learning'}
            </span>
          </div>

          {/* Lesson Title & Unit Context */}
          <div>
            <h2
              className="text-xl sm:text-2xl font-black leading-tight"
              style={{ fontFamily: pathTokens.fontDisplay, color: pathTokens.cardHeadingText }}
            >
              {nextQuestTitle}
            </h2>
            <p className="text-xs font-extrabold mt-1 line-clamp-1" style={{ color: pathTokens.cardMutedText }}>
              {getLocalized(activeSubject?.title, language)}
              {activeStrand ? ` · ${getLocalized(activeStrand.title, language)}` : ''}
            </p>
          </div>

          {/* Expressive Mascot Teaching Intro (Kasuku on G3 / Grade Buddy on G4-6) */}
          <div
            className="flex items-center gap-3 p-3.5 rounded-2xl border-2"
            style={{
              backgroundColor: pathTokens.selectedBg,
              borderColor: pathTokens.selectedBorder
            }}
          >
            <div className="shrink-0">
              <JifunoMascot
                mascot={gradeUI.grade === '3' ? 'kasuku' : undefined}
                grade={gradeUI.grade}
                state="teaching"
                size={52}
                accessory={buddyAccessory}
              />
            </div>
            <p
              className="text-xs sm:text-sm font-bold leading-relaxed"
              style={{ color: pathTokens.selectedText }}
            >
              "{language === 'sw'
                ? `Twende tukamilishe "${nextQuestTitle}" pamoja!`
                : `Ready for your next adventure? Let's master "${nextQuestTitle}"!`}"
            </p>
          </div>

          {/* Big Tactile ChunkyButton CTA */}
          <ChunkyButton
            variant="primary"
            grade={gradeUI.grade}
            onClick={handlePrimaryContinue}
            className="w-full min-h-[56px]"
          >
            <span className="inline-flex items-center justify-center gap-2.5">
              <span>{language === 'sw' ? 'ANZA SOMO' : 'START LESSON'}</span>
              <ArrowRightIcon size={18} className="inline" />
            </span>
          </ChunkyButton>
        </motion.div>
      )}

      {/* =========================================================================
          1B. RECOMMENDED ACTIVITIES (Quick jumps into other grade worlds)
          ========================================================================= */}
      {recommendedWorlds.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span
              className="text-xs font-extrabold uppercase tracking-wider"
              style={{ color: pathTokens.mutedText }}
            >
              {language === 'sw' ? 'Shughuli Zinazopendekezwa' : 'Recommended For You'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {recommendedWorlds.map(rec => {
              const recQuestTitle = rec.nextQuest
                ? getLocalized(rec.nextQuest.title, language)
                : rec.worldName;
              return (
                <button
                  key={rec.subjectId}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    if (rec.nextQuest) {
                      onStartQuest(rec.nextQuest.id);
                    } else {
                      handleSelectSubject(rec.subjectId);
                    }
                  }}
                  style={{
                    backgroundColor: pathTokens.neutralBg,
                    color: pathTokens.cardHeadingText,
                    borderTopColor: pathTokens.neutralBorder,
                    borderLeftColor: pathTokens.neutralBorder,
                    borderRightColor: pathTokens.neutralBorder,
                    borderBottomColor: pathTokens.neutralEdge,
                    borderRadius: pathTokens.cardRadius
                  }}
                  className="p-3.5 border-2 border-b-[4px] flex items-center justify-between gap-3 text-left cursor-pointer hover:brightness-[0.98] active:translate-y-[2px] transition-transform min-h-[64px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: pathTokens.selectedBg,
                        color: pathTokens.selectedText
                      }}
                      aria-hidden="true"
                    >
                      <CurriculumIcon name={rec.iconName} size={20} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-extrabold uppercase tracking-wide truncate" style={{ color: pathTokens.cardMutedText }}>
                        {rec.worldName}
                      </div>
                      <div className="text-sm font-black truncate" style={{ color: pathTokens.cardHeadingText }}>
                        {recQuestTitle}
                      </div>
                    </div>
                  </div>
                  <ArrowRightIcon size={16} className="shrink-0 opacity-70" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          2. COMPACT HORIZONTAL SUBJECT SWITCHER & INTERACTIVE LEARNING WORLDS
          Quick-tap world pills + illustrated Learning World cards backed by real CBC subjects.
          ========================================================================= */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: pathTokens.mutedText }}>
            {language === 'sw' ? 'Ulimwengu wa Masomo' : 'Interactive Learning Worlds'}
          </span>
          <span
            className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border"
            style={{
              backgroundColor: pathTokens.chipBg,
              color: pathTokens.chipText,
              borderColor: pathTokens.chipBorder
            }}
          >
            {learningWorlds.length} {language === 'sw' ? 'Masomo' : 'Worlds'}
          </span>
        </div>

        {/* Compact horizontal quick-jump world pills */}
        <div className="flex items-center gap-3 overflow-x-auto pb-2 pt-1 scrollbar-none px-1">
          {learningWorlds.map(world => {
            const isSelected = world.subjectId === selectedSubjectId;
            return (
              <button
                key={`pill-${world.subjectId}`}
                type="button"
                onClick={() => handleSelectSubject(world.subjectId)}
                aria-pressed={isSelected}
                style={{
                  backgroundColor: isSelected ? pathTokens.primary : pathTokens.chipBg,
                  color: isSelected ? pathTokens.primaryText : pathTokens.chipText,
                  borderTopColor: isSelected ? pathTokens.primaryEdge : pathTokens.chipBorder,
                  borderLeftColor: isSelected ? pathTokens.primaryEdge : pathTokens.chipBorder,
                  borderRightColor: isSelected ? pathTokens.primaryEdge : pathTokens.chipBorder,
                  borderBottomColor: isSelected ? pathTokens.primaryEdge : pathTokens.chipBorder
                }}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border-2 border-b-[3px] text-xs font-extrabold shrink-0 cursor-pointer transition-transform active:translate-y-[1px] min-h-[40px]"
              >
                <CurriculumIcon name={world.iconName} size={16} />
                <span className="whitespace-nowrap">{world.subjectTitle}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {learningWorlds.map(world => (
            <WorldCard
              key={world.subjectId}
              worldName={world.worldName}
              subjectTitle={world.subjectTitle}
              subtitle={world.subtitle}
              iconName={world.iconName}
              accentColor={world.accentColor}
              completedLessons={world.completedLessons}
              totalLessons={world.totalLessons}
              isSelected={world.subjectId === selectedSubjectId}
              grade={gradeUI.grade}
              onSelect={() => handleSelectSubject(world.subjectId)}
              language={language}
            />
          ))}
        </div>
      </div>

      {/* =========================================================================
          3. UNIT SELECTOR TABS (If multiple units exist in active subject)
          ========================================================================= */}
      {activeSubject && activeSubject.strands.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none pt-1">
          {activeSubject.strands.map((strand, sIdx) => {
            const isCur = strand.id === activeStrand?.id;
            return (
              <button
                key={strand.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSelectedStrandId(strand.id);
                }}
                style={
                  isCur
                    ? {
                        backgroundColor: pathTokens.primary,
                        borderColor: pathTokens.primaryEdge,
                        color: pathTokens.primaryText
                      }
                    : {
                        backgroundColor: pathTokens.chipBg,
                        borderColor: pathTokens.chipBorder,
                        color: pathTokens.chipText
                      }
                }
                className="px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap border-2 shadow-xs"
              >
                Unit {sIdx + 1}: {getLocalized(strand.title, language)}
              </button>
            );
          })}
        </div>
      )}

      {/* =========================================================================
          4. LESSON PATH: ZIG-ZAG NODES GROUPED BY UNIT
          Node states: locked (grey), current (large pulsing with START), completed (gold with stars).
          Unit milestone trophy at the end.
          ========================================================================= */}
      {activeStrand && (
        <div className="space-y-4 pt-2">
          {/* Unit Banner Header Card (solid grade colour, This week at school CBC strand/sub-strand) */}
          {(() => {
            const uiTokens = getGradeUiTokens(gradeUI.grade);
            const activeSubStrandTitle = activeStrand.subStrands[0]?.title
              ? getLocalized(activeStrand.subStrands[0].title, language)
              : '';
            return (
              <div
                className="p-4 sm:p-5 rounded-[20px] border-2 border-b-[5px] flex items-center justify-between gap-4"
                style={{
                  backgroundColor: uiTokens.primary,
                  borderColor: uiTokens.primaryEdge,
                  color: uiTokens.primaryText
                }}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md inline-block"
                      style={{
                        backgroundColor: uiTokens.neutralBg,
                        color: uiTokens.neutralText
                      }}
                    >
                      {language === 'sw' ? 'KITENGO' : 'UNIT'}{' '}
                      {activeSubject.strands.findIndex(s => s.id === activeStrand.id) + 1}
                    </span>
                    <span className="text-[11px] font-extrabold uppercase tracking-wide opacity-90">
                      {language === 'sw' ? 'Wiki hii shuleni' : 'This week at school'}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black">
                    {getLocalized(activeStrand.title, language)}
                  </h3>
                  <p className="text-xs font-bold opacity-95">
                    {activeSubStrandTitle
                      ? `${getLocalized(activeStrand.title, language)} · ${activeSubStrandTitle}`
                      : getLocalized(activeStrand.description, language)}
                  </p>
                </div>

                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border-2"
                  style={{
                    backgroundColor: uiTokens.neutralBg,
                    borderColor: uiTokens.primaryEdge,
                    color: uiTokens.neutralText
                  }}
                >
                  <CurriculumIcon name={activeStrand.icon} size={24} />
                </div>
              </div>
            );
          })()}

          {/* Zig-Zag Lesson Nodes Column over lightweight Grade Scenery SVG */}
          <div
            className="relative rounded-[24px] border-2 px-3 py-6 overflow-hidden"
            style={{
              backgroundColor: pathTokens.surfaceBg,
              borderColor: pathTokens.neutralBorder
            }}
          >
            <GradeScenery grade={gradeUI.grade} />

            <motion.div
              variants={staggerContainerVariants}
              initial="hidden"
              animate="show"
              custom={reducedMotion}
              className="relative z-10 py-2 flex flex-col items-center"
            >
              {strandQuests.map((item, idx) => {
                const { quest, isCompleted, isNext } = item;
                const offsetPx = OFFSETS[idx % OFFSETS.length];
                const nodeState = isCompleted ? 'completed' : isNext ? 'current' : 'locked';

                return (
                  <motion.div
                    key={quest.id}
                    variants={staggerItemVariants}
                    custom={reducedMotion}
                    className="relative my-3 flex flex-col items-center"
                    style={{ transform: `translateX(${offsetPx}px)` }}
                  >
                    <PathNode
                      title={getLocalized(quest.title, activeSubject?.id?.includes('kisw') ? 'sw' : 'en')}
                      state={nodeState}
                      grade={gradeUI.grade}
                      stars={3}
                      language={language}
                      showBuddy={isNext}
                      buddyAccessory={buddyAccessory}
                      onClick={() => {
                        sound.playClick();
                        setSelectedLessonSheet({ quest, subStrand: item.subStrand });
                      }}
                    />
                  </motion.div>
                );
              })}

              {/* Bonus Chest Node at end of unit */}
              {strandQuests.length > 0 && (
                <motion.div
                  variants={staggerItemVariants}
                  custom={reducedMotion}
                  className="relative my-3 flex flex-col items-center"
                  style={{ transform: `translateX(${OFFSETS[strandQuests.length % OFFSETS.length]}px)` }}
                >
                  <PathNode
                    title={language === 'sw' ? 'Kasha la Zawadi' : 'Unit Bonus Chest'}
                    state="bonus_chest"
                    grade={gradeUI.grade}
                    language={language}
                    onClick={() => {
                      sound.playClick();
                      const bonusItem = nextLessonItem || strandQuests[0];
                      if (bonusItem) {
                        setSelectedLessonSheet({
                          quest: bonusItem.quest,
                          subStrand: bonusItem.subStrand,
                          isBonusChest: true
                        });
                      }
                    }}
                  />
                </motion.div>
              )}

              {/* Unit Milestone Trophy at End of Unit */}
              <motion.div variants={staggerItemVariants} custom={reducedMotion} className="relative my-4 flex flex-col items-center">
                <div className="w-14 h-14 rounded-2xl bg-card border-2 border-line flex items-center justify-center">
                  <TrophyIcon size={28} />
                </div>
                <span className="text-[10px] font-extrabold text-foreground mt-1 uppercase tracking-wider">
                  {language === 'sw' ? 'Taji la Kitengo' : 'Unit Milestone'}
                </span>
              </motion.div>
            </motion.div>
          </div>
        </div>
      )}

      {/* Lesson Preview Bottom Sheet (tapping a current/completed/bonus node) */}
      <AnimatePresence>
        {selectedLessonSheet && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
            onClick={() => setSelectedLessonSheet(null)}
            role="dialog"
            aria-modal="true"
            aria-label={getLocalized(selectedLessonSheet.quest.title, language)}
          >
            <motion.div
              initial={reducedMotion ? undefined : { y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reducedMotion ? undefined : { y: 40, opacity: 0 }}
              transition={springTransition}
              onClick={e => e.stopPropagation()}
              style={{
                backgroundColor: pathTokens.neutralBg,
                borderColor: pathTokens.neutralBorder,
                color: pathTokens.neutralText
              }}
              className="w-full sm:max-w-md rounded-t-[24px] sm:rounded-[24px] border-2 p-6 space-y-4 text-left shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span
                    className="inline-block text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border"
                    style={{
                      backgroundColor: pathTokens.chipBg,
                      borderColor: pathTokens.chipBorder,
                      color: pathTokens.chipText
                    }}
                  >
                    {selectedLessonSheet.isBonusChest
                      ? language === 'sw'
                        ? 'Kasha la Zawadi'
                        : 'Bonus Chest Challenge'
                      : getLocalized(selectedLessonSheet.subStrand.title, language)}
                  </span>
                  <h3 className="text-xl font-black font-display leading-snug">
                    {getLocalized(
                      selectedLessonSheet.quest.title,
                      activeSubject?.id?.includes('kisw') ? 'sw' : language
                    )}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLessonSheet(null)}
                  className="w-11 h-11 rounded-full flex items-center justify-center border border-line cursor-pointer shrink-0"
                  aria-label={language === 'sw' ? 'Funga' : 'Close'}
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center gap-2 text-sm font-bold" style={{ color: pathTokens.cardMutedText }}>
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {language === 'sw'
                    ? `Takriban dakika ${selectedLessonSheet.quest.estimatedMinutes || 5}`
                    : `Estimated time: ${selectedLessonSheet.quest.estimatedMinutes || 5} min`}
                </span>
              </div>

              <ChunkyButton
                grade={gradeUI.grade}
                variant="primary"
                onClick={() => {
                  const qId = selectedLessonSheet.quest.id;
                  setSelectedLessonSheet(null);
                  onStartQuest(qId);
                }}
              >
                {language === 'sw' ? 'ANZA SOMO' : 'START LESSON'}
              </ChunkyButton>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          5. SAVANNA QUEST (Below the Lesson Path)
          Real-world Kenyan practice challenge.
          ========================================================================= */}
      <div className="p-5 rounded-[20px] bg-card border-2 border-line space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <SparklesIcon size={22} className="inline text-reward" />
            <div>
              <h4 className="text-sm font-black text-foreground">
                {language === 'sw' ? 'Safari ya Savanna: Baraka Kongowea' : 'Savanna Quest: Baraka in Kongowea'}
              </h4>
              <p className="text-xs text-muted-foreground font-semibold">
                {language === 'sw' ? 'Changamoto ya Bonasi ya Kenya' : 'Kenyan Real-World Practice Challenge'}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-black uppercase text-foreground bg-reward px-2 py-0.5 rounded-lg border border-line">
            Bonus
          </span>
        </div>

        <p className="text-xs text-foreground font-medium leading-relaxed">
          {language === 'sw'
            ? 'Tumia ujuzi uliyojifunza kumsaidia Baraka kwenye soko la Kongowea kupima bidhaa na kupata sarafu za bonasi!'
            : 'Put your skills to work helping Baraka measure fresh produce at Kongowea Market and earn bonus Shilingi coins!'}
        </p>

        <ChunkyButton
          grade={gradeUI.grade}
          variant="primary"
          onClick={handlePrimaryContinue}
          rightIcon={<ArrowRightIcon size={16} className="inline" />}
        >
          {language === 'sw' ? 'ANZA SAFARI YA SAVANNA' : 'START SAVANNA QUEST'}
        </ChunkyButton>
      </div>
    </div>
  );
};
