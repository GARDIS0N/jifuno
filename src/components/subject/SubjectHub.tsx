import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'motion/react';
import { StudentProfile } from '../../types/cbe.js';
import {
  getCurriculumGrade,
  searchCurriculumTopics,
  getRecommendedNextQuestDetails,
  CurriculumSubject,
  CurriculumStrand,
  CurriculumSubStrand,
  CurriculumQuest
} from '../../data/curriculum/index.js';
import { sound } from '../../utils/soundEffects.js';
import { ParentStreamModal, getStreamPreferences } from '../parent/ParentStreamModal.js';
import { useReducedMotionPreference, springTransition } from '../../utils/motion.js';
import { CurriculumIcon } from '../common/CurriculumIcon.js';
import { Kasuku } from '../mascot/Kasuku.js';
import { Mbweha } from '../mascot/Mbweha.js';
import { StorybookScene } from '../illustrations/StorybookScenes.js';
import { KenyanAvatar } from '../illustrations/KenyanAvatars.js';

interface Props {
  gradeId: string;
  student: StudentProfile;
  onSelectSubject: (subjectId: string) => void;
  onStartQuest: (questId: string) => void;
}

type FilterMode = 'ALL' | 'RECOMMENDED' | 'PRACTICE';

export const SubjectHub: React.FC<Props> = ({
  gradeId,
  student,
  onSelectSubject,
  onStartQuest
}) => {
  const reducedMotion = useReducedMotionPreference();
  const [filter, setFilter] = useState<FilterMode>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isParentModalOpen, setIsParentModalOpen] = useState(false);
  const [streamPrefs, setStreamPrefs] = useState(getStreamPreferences());

  // Debounce search query to prevent laggy keystrokes on budget Android devices
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const grade = useMemo(() => {
    return getCurriculumGrade(gradeId) || getCurriculumGrade('grade-4')!;
  }, [gradeId]);

  const isG3 = gradeId === 'grade-3' || grade?.id === 'grade-3';
  const isG4 = gradeId === 'grade-4' || grade?.id === 'grade-4';
  const isG5 = gradeId === 'grade-5' || grade?.id === 'grade-5';
  const isG6 = gradeId === 'grade-6' || grade?.id === 'grade-6';

  // Search results if query active
  const searchResults = useMemo(() => {
    if (!debouncedQuery.trim()) return [];
    return searchCurriculumTopics(debouncedQuery, grade.id);
  }, [debouncedQuery, grade.id]);

  // Calculate subject progress stats
  const subjectStats = useMemo(() => {
    const map = new Map<string, { totalQuests: number; completedCount: number; nextQuest: CurriculumQuest | null }>();
    if (!grade) return map;

    grade.subjects.forEach((subject: CurriculumSubject) => {
      let total = 0;
      let completed = 0;
      let next: CurriculumQuest | null = null;

      subject.strands.forEach((strand: CurriculumStrand) => {
        strand.subStrands.forEach((sub: CurriculumSubStrand) => {
          sub.quests.forEach((quest: CurriculumQuest) => {
            total += 1;
            const isDone = student.completedMissionIds?.includes(quest.id);
            if (isDone) {
              completed += 1;
            } else if (!next) {
              next = quest;
            }
          });
        });
      });

      // Default next to first quest if all complete or none found
      if (!next && subject.strands[0]?.subStrands[0]?.quests[0]) {
        next = subject.strands[0].subStrands[0].quests[0];
      }

      map.set(subject.id, { totalQuests: total, completedCount: completed, nextQuest: next });
    });

    return map;
  }, [grade, student.completedMissionIds]);

  // Recommended quest from adaptive layer
  const recommendedQuest = useMemo(() => {
    return getRecommendedNextQuestDetails(grade.id, student.completedMissionIds || []);
  }, [grade.id, student.completedMissionIds]);

  // Filtered subjects
  const filteredSubjects = useMemo(() => {
    if (!grade) return [];

    let list: CurriculumSubject[] = grade.subjects;

    // Filter by Religious stream preferences
    list = list.filter((s: CurriculumSubject) => {
      if (s.id.includes('rel-') || s.religiousEducationStream) {
        if (streamPrefs.religiousStream === 'CRE' && !s.title.en.includes('Christian') && !s.id.includes('cre')) return false;
        if (streamPrefs.religiousStream === 'IRE' && !s.title.en.includes('Islamic') && !s.id.includes('ire')) return false;
        if (streamPrefs.religiousStream === 'HRE' && !s.title.en.includes('Hindu') && !s.id.includes('hre')) return false;
      }
      return true;
    });

    if (filter === 'RECOMMENDED') {
      if (recommendedQuest) {
        list = list.filter((s: CurriculumSubject) => s.id === recommendedQuest.subject.id);
      }
    } else if (filter === 'PRACTICE') {
      // Subjects with completion < 100%
      list = list.filter((s: CurriculumSubject) => {
        const stats = subjectStats.get(s.id);
        return stats && stats.completedCount < stats.totalQuests;
      });
    }

    return list;
  }, [grade, filter, recommendedQuest, subjectStats, streamPrefs]);

  const handleQuestStart = (qId: string) => {
    sound.playClick();
    onStartQuest(qId);
  };

  return (
    <div className="space-y-6 text-left">
      {/* Top Controls: Search + Filters + Parent Settings */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search bar */}
        <div className="relative flex-1">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted text-sm">🔍</span>
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search CBC topic, strand, or quest (e.g. Shillings, Seedlings, Fractions)..."
            className={`w-full pl-10 pr-4 py-2.5 text-xs md:text-sm font-semibold focus:outline-none transition-colors ${
              isG5
                ? 'bg-card border-[3px] border-[#0D0D0D] rounded-[14px] text-foreground placeholder:text-text-muted focus:border-accent shadow-[3px_3px_0_#0D0D0D]'
                : isG6
                ? 'bg-card border border-[#D6D6E2] rounded-[14px] text-foreground placeholder:text-text-muted focus:border-primary focus:ring-1 focus:ring-primary/20 shadow-xs'
                : 'bg-card border-2 border-line rounded-card text-foreground placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/30 shadow-sm'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground text-xs font-bold"
            >
              ✕
            </button>
          )}
        </div>

        {/* Filters & Parent Stream Button */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          <div className={`p-1 flex items-center gap-1 border ${
            isG5
              ? 'bg-surface border-[3px] border-[#0D0D0D] rounded-[14px] shadow-[3px_3px_0_#0D0D0D]'
              : isG6
              ? 'bg-surface border-[#D6D6E2] rounded-[14px]'
              : 'bg-surface border-line rounded-card'
          }`}>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setFilter('ALL');
              }}
              className={`px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                filter === 'ALL'
                  ? isG5
                    ? 'bg-cta text-on-cta font-black border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] rounded-[10px]'
                    : isG6
                    ? 'bg-primary text-white shadow-xs rounded-[10px]'
                    : 'bg-cta text-on-cta shadow-sm rounded-button'
                  : 'text-text-muted hover:text-foreground rounded-button'
              }`}
            >
              All Subjects ({grade.subjects.length})
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setFilter('RECOMMENDED');
              }}
              className={`px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                filter === 'RECOMMENDED'
                  ? isG5
                    ? 'bg-cta text-on-cta font-black border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] rounded-[10px]'
                    : isG6
                    ? 'bg-primary text-white shadow-xs rounded-[10px]'
                    : 'bg-cta text-on-cta shadow-sm rounded-button'
                  : 'text-text-muted hover:text-foreground rounded-button'
              }`}
            >
              🎯 Recommended
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setFilter('PRACTICE');
              }}
              className={`px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                filter === 'PRACTICE'
                  ? isG5
                    ? 'bg-cta text-on-cta font-black border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] rounded-[10px]'
                    : isG6
                    ? 'bg-primary text-white shadow-xs rounded-[10px]'
                    : 'bg-cta text-on-cta shadow-sm rounded-button'
                  : 'text-text-muted hover:text-foreground rounded-button'
              }`}
            >
              🌱 Needs Practice
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setIsParentModalOpen(true);
            }}
            title="Parent Stream Settings (CRE/IRE/HRE)"
            className={`p-2.5 border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              isG5
                ? 'rounded-[14px] bg-card border-[3px] border-[#0D0D0D] text-foreground shadow-[3px_3px_0_#0D0D0D] hover:bg-cta'
                : isG6
                ? 'rounded-[14px] bg-card border border-[#D6D6E2] text-foreground hover:border-primary shadow-xs'
                : 'rounded-button bg-card border-line text-foreground hover:border-primary'
            }`}
          >
            <span>👨‍👩‍👧</span>
            <span className="hidden sm:inline">Streams</span>
          </button>
        </div>
      </div>

      {/* Search Results Display */}
      {searchQuery.trim() && (
        <div className={`p-5 space-y-3 border-2 ${
          isG5
            ? 'bg-card border-[3px] border-[#0D0D0D] rounded-[16px] text-foreground shadow-[5px_5px_0_#0D0D0D]'
            : isG6
            ? 'bg-card border border-[#D6D6E2] rounded-[18px] text-foreground shadow-[0_4px_16px_rgba(22,22,34,0.08)]'
            : 'bg-card border-line rounded-card text-foreground shadow-card'
        }`}>
          <div className={`flex items-center justify-between text-xs font-bold border-b pb-2 ${
            isG5
              ? 'border-[#0D0D0D] text-primary font-black uppercase'
              : isG6
              ? 'border-[#D6D6E2] text-primary font-extrabold'
              : 'border-line text-primary'
          }`}>
            <span>Search Results for "{searchQuery}" ({searchResults.length} matches)</span>
            <span className="text-text-muted">Curriculum Grade: {grade.name.en}</span>
          </div>

          {searchResults.length === 0 ? (
            <p className="text-xs py-4 text-center text-text-muted">
              No matching CBC quests or topics found. Try "Fractions", "Hali ya Hewa", or "Seedlings".
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
              {searchResults.map((result: any) => (
                <div
                  key={result.quest.id}
                  className={`p-3 flex items-center justify-between gap-3 transition-colors border ${
                    isG5
                      ? 'bg-surface border-2 border-[#0D0D0D] text-foreground rounded-[12px] shadow-[2px_2px_0_#0D0D0D]'
                      : isG6
                      ? 'bg-card border border-[#D6D6E2] hover:border-primary text-foreground rounded-[14px]'
                      : 'bg-surface border-line hover:border-primary text-foreground rounded-card'
                  }`}
                >
                  <div className="truncate">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-primary">
                      <CurriculumIcon name={result.subject.icon} size={15} />
                      <span>{result.subject.title.en}</span>
                      <span className="opacity-50">•</span>
                      <span className="truncate text-text-muted">{result.subStrand.title.en}</span>
                    </div>
                    <div className="text-xs font-bold mt-0.5 truncate text-foreground">
                      {result.quest.title.en}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleQuestStart(result.quest.id)}
                    className={`px-3 py-1.5 font-black text-xs shrink-0 cursor-pointer ${
                      isG5
                        ? 'bg-cta hover:opacity-90 text-on-cta border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] rounded-[10px] active:translate-x-[1px] active:translate-y-[1px]'
                        : isG6
                        ? 'bg-primary hover:opacity-90 text-white shadow-xs rounded-[10px] font-bold'
                        : 'bg-cta hover:opacity-90 text-on-cta shadow-sm rounded-button'
                    }`}
                  >
                    Play ➔
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Adaptive Recommendation Banner / Story World Hero */}
      {recommendedQuest && filter !== 'PRACTICE' && !searchQuery && (
        <motion.div
          initial={reducedMotion ? {} : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reducedMotion ? { duration: 0 } : springTransition}
          className={`border-2 shadow-xl overflow-hidden ${
            isG5
              ? 'rounded-[16px] bg-card border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-foreground flex flex-col'
              : isG6
              ? 'rounded-[18px] bg-card border border-[#D6D6E2] text-foreground shadow-[0_4px_16px_rgba(22,22,34,0.10)] flex flex-col'
              : isG3
              ? 'p-4 md:p-5 rounded-card bg-surface border-line text-foreground flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4'
              : isG4
              ? 'rounded-card bg-card border-line text-foreground shadow-card flex flex-col'
              : 'p-4 md:p-5 rounded-card bg-card border-line text-foreground flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4'
          }`}
        >
          {isG6 ? (
            <div className="w-full flex flex-col">
              <div className="bg-[#161622] text-white px-5 py-2.5 flex items-center justify-between border-b border-[#D6D6E2]">
                <div className="flex items-center gap-2">
                  <span className="text-base">🎓</span>
                  <span className="font-extrabold text-xs uppercase tracking-wider text-[#D6D6E2]">
                    CBC ACADEMY • ACTIVE MODULE
                  </span>
                </div>
                <span className="text-[10px] font-bold bg-primary px-2.5 py-0.5 rounded-full text-white uppercase tracking-wider">
                  Grade 6 Prep
                </span>
              </div>
              <div className="p-5 bg-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-full border border-[#D6D6E2] bg-surface flex items-center justify-center text-xl shrink-0 text-foreground shadow-xs">
                    <CurriculumIcon name={recommendedQuest.subject.icon} size={24} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-surface text-foreground border border-[#D6D6E2]">
                        MODULE 01
                      </span>
                      <span className="text-xs font-bold text-primary">
                        {recommendedQuest.subject.title.en} • {recommendedQuest.strand.title.en}
                      </span>
                    </div>
                    <h4 className="text-base sm:text-lg font-extrabold text-foreground">
                      {recommendedQuest.quest.title.en} ({recommendedQuest.quest.title.sw})
                    </h4>
                    <p className="text-xs text-text-muted font-medium line-clamp-1">
                      {recommendedQuest.quest.storyContext.en}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuestStart(recommendedQuest.quest.id)}
                  className="w-full sm:w-auto px-6 py-3 font-extrabold text-xs uppercase tracking-wide rounded-[14px] bg-primary hover:opacity-90 text-white shadow-card shrink-0 cursor-pointer flex items-center justify-center gap-2 min-h-[48px] transition-all"
                >
                  <span>RESUME MODULE</span>
                  <span>➔</span>
                </button>
              </div>
            </div>
          ) : isG5 ? (
            <div className="w-full flex flex-col">
              <div className="bg-[#0D0D0D] text-white px-4 py-2.5 flex items-center justify-between border-b-[3px] border-[#0D0D0D]">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🕹️</span>
                  <span className="font-black text-xs sm:text-sm uppercase tracking-wider text-cta">
                    LEVEL SELECT: RECOMMENDED STAGE
                  </span>
                </div>
                <span className="text-xs font-bold bg-error px-2.5 py-0.5 rounded text-white border border-white/20 uppercase">
                  ACTIVE MISSION
                </span>
              </div>
              <div className="p-4 sm:p-5 bg-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="shrink-0">
                    <KenyanAvatar characterId="amina" size={64} level={5} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded bg-cta text-on-cta border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D]">
                        STAGE 01
                      </span>
                      <span className="text-xs font-black text-primary uppercase tracking-wide">
                        {recommendedQuest.subject.title.en} • {recommendedQuest.strand.title.en}
                      </span>
                    </div>
                    <h4 className="text-base sm:text-lg font-black text-foreground uppercase">
                      {recommendedQuest.quest.title.en} ({recommendedQuest.quest.title.sw})
                    </h4>
                    <p className="text-xs text-text-muted font-medium line-clamp-1">
                      {recommendedQuest.quest.storyContext.en}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuestStart(recommendedQuest.quest.id)}
                  className="w-full sm:w-auto px-6 py-3 font-black text-xs uppercase tracking-wide rounded-[14px] bg-error hover:opacity-90 text-white border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#0D0D0D] shrink-0 cursor-pointer flex items-center justify-center gap-2 min-h-[48px] transition-all"
                >
                  <span>PLAY MISSION</span>
                  <span>➔</span>
                </button>
              </div>
            </div>
          ) : isG4 ? (
            <div className="w-full flex flex-col">
              <div className="relative">
                <StorybookScene sceneId="mtkenya" height={130} parallax waveColor="#FFFFFF" />
                <div className="absolute -bottom-2 right-4 z-10 pointer-events-none">
                  <Mbweha mood="curious" size={88} />
                </div>
              </div>
              <div className="p-4 sm:p-5 pt-1 bg-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-kiswahili text-foreground">
                      🐾 Mbweha's Story Trail
                    </span>
                    <span className="text-xs font-bold text-primary">
                      {recommendedQuest.subject.title.en} • {recommendedQuest.strand.title.en}
                    </span>
                  </div>
                  <h4 className="text-base sm:text-lg font-black text-foreground">
                    {recommendedQuest.quest.title.en} ({recommendedQuest.quest.title.sw})
                  </h4>
                  <p className="text-xs text-text-muted font-medium line-clamp-1">
                    {recommendedQuest.quest.storyContext.en}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuestStart(recommendedQuest.quest.id)}
                  className="w-full sm:w-auto px-6 py-3 font-black text-xs uppercase tracking-wide rounded-button bg-primary hover:opacity-90 text-white shadow-card shrink-0 cursor-pointer flex items-center justify-center gap-2 min-h-[48px] transition-all"
                >
                  <span>ENDELEA NA SAFARI</span>
                  <span>➔</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3.5">
                {isG3 ? (
                  <div className="shrink-0 -my-2">
                    <Kasuku mood="happy" size={72} />
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-primary-soft border-2 border-primary flex items-center justify-center text-2xl shrink-0 text-primary">
                    <CurriculumIcon name={recommendedQuest.subject.icon} size={24} />
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-secondary text-on-cta">
                      {isG3 ? "Kasuku's Pick" : "Rafiki's Pick"}
                    </span>
                    <span className="text-xs font-bold text-accent">
                      {recommendedQuest.subject.title.en} • {recommendedQuest.strand.title.en}
                    </span>
                  </div>
                  <h4 className="text-sm md:text-base font-black mt-0.5 text-foreground">
                    {recommendedQuest.quest.title.en} ({recommendedQuest.quest.title.sw})
                  </h4>
                  <p className="text-[11px] line-clamp-1 text-text-muted font-medium">
                    {recommendedQuest.quest.storyContext.en}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleQuestStart(recommendedQuest.quest.id)}
                className="w-full sm:w-auto px-6 py-3 font-black text-xs tracking-wide shadow-md transition-all shrink-0 cursor-pointer flex items-center justify-center gap-1.5 rounded-button bg-cta hover:opacity-90 text-on-cta min-h-[48px]"
              >
                <span>{isG3 ? 'ANZA SASA' : 'CONTINUE QUEST'}</span>
                <span>🚀</span>
              </button>
            </>
          )}
        </motion.div>
      )}

      {/* Grid of Subject Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSubjects.map((subject: CurriculumSubject) => {
          const stats = subjectStats.get(subject.id) || { totalQuests: 1, completedCount: 0, nextQuest: null };
          const progressPercent = Math.min(100, Math.round((stats.completedCount / Math.max(1, stats.totalQuests)) * 100));
          const isOptional = subject.isOptional;
          const isPlaceholder = subject.id.includes('indigenous');

          return (
            <motion.div
              key={subject.id}
              initial={reducedMotion ? {} : { opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reducedMotion ? { duration: 0 } : springTransition}
              className={`p-5 transition-all flex flex-col justify-between gap-4 relative overflow-hidden group ${
                isG5
                  ? isPlaceholder
                    ? 'rounded-[16px] border-[3px] border-dashed border-[#0D0D0D] bg-card text-foreground'
                    : 'rounded-[16px] border-[3px] border-[#0D0D0D] bg-card text-foreground shadow-[5px_5px_0_#0D0D0D] hover:shadow-[7px_7px_0_#0D0D0D] hover:-translate-y-0.5'
                  : isG6
                  ? isPlaceholder
                    ? 'rounded-[18px] border border-dashed border-[#D6D6E2] bg-card text-foreground'
                    : 'rounded-[18px] border border-[#D6D6E2] hover:border-primary bg-card text-foreground shadow-[0_4px_16px_rgba(22,22,34,0.08)] hover:shadow-[0_6px_20px_rgba(22,22,34,0.12)] hover:-translate-y-0.5'
                  : isPlaceholder
                  ? 'rounded-card border-2 border-dashed border-line bg-card text-foreground'
                  : 'rounded-card border-2 border-line hover:border-accent bg-card text-foreground shadow-card hover:shadow-md'
              }`}
            >
              {/* Subject Header */}
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 flex items-center justify-center text-2xl ${
                        isG5
                          ? 'rounded-[14px] border-[3px] border-[#0D0D0D] text-foreground shadow-[2px_2px_0_#0D0D0D]'
                          : isG6
                          ? 'rounded-[14px] border border-[#D6D6E2] text-foreground shadow-xs'
                          : 'rounded-card border-2 border-line text-foreground shadow-sm'
                      }`}
                      style={{
                        backgroundColor: `${subject.color}18`,
                        borderColor: isG6 ? '#D6D6E2' : isG5 ? '#0D0D0D' : 'var(--line)'
                      }}
                    >
                      <CurriculumIcon name={subject.icon} size={24} />
                    </div>
                    <div>
                      <h4 className="text-sm font-black transition-colors text-foreground group-hover:text-primary">
                        {subject.title.en}
                      </h4>
                      <p className="text-xs font-semibold text-text-muted">
                        {subject.title.sw}
                      </p>
                    </div>
                  </div>

                  {/* Circular progress ring */}
                  <div className="relative w-11 h-11 shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-border"
                        strokeWidth={isG5 ? '4' : '3.5'}
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        style={{ color: isG5 ? '#0D0D0D' : subject.color }}
                        strokeDasharray={`${progressPercent}, 100`}
                        strokeWidth={isG5 ? '4' : '3.5'}
                        strokeLinecap="round"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <span className="absolute text-[10px] font-black text-foreground tabular-nums">
                      {progressPercent}%
                    </span>
                  </div>
                </div>

                {/* Subtitle / Description */}
                <p className="text-xs mt-3 line-clamp-2 leading-relaxed text-text-muted">
                  {subject.description.en}
                </p>
              </div>

              {/* Status and Action Buttons */}
              <div className={`space-y-3 pt-2 border-t ${isG5 ? 'border-[#0D0D0D]' : isG6 ? 'border-[#D6D6E2]' : 'border-line'}`}>
                <div className="flex items-center justify-between text-[11px] font-medium text-text-muted">
                  <span>
                    🐾 {subject.strands.length} {subject.strands.length === 1 ? 'Strand' : 'Strands'}
                  </span>
                  <span>
                    {stats.completedCount}/{stats.totalQuests} {stats.totalQuests === 1 ? 'Quest' : 'Quests'}
                  </span>
                  {isOptional && (
                    <span className={`text-[10px] px-2 py-0.5 font-bold ${
                      isG5
                        ? 'bg-cta text-on-cta border border-[#0D0D0D] rounded'
                        : isG6
                        ? 'bg-surface text-foreground border border-[#D6D6E2] rounded-[10px]'
                        : 'bg-surface text-foreground rounded-full'
                    }`}>
                      Optional
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onSelectSubject(subject.id);
                    }}
                    className={`py-2.5 px-3 font-bold text-xs transition-all cursor-pointer text-center ${
                      isG5
                        ? 'rounded-[12px] border-2 border-[#0D0D0D] bg-card hover:bg-surface/20 text-foreground shadow-[2px_2px_0_#0D0D0D] active:translate-x-[1px] active:translate-y-[1px]'
                        : isG6
                        ? 'rounded-[14px] border border-[#D6D6E2] bg-card hover:bg-surface/30 text-foreground shadow-xs'
                        : 'rounded-button border-2 border-line bg-surface hover:bg-card text-foreground'
                    }`}
                  >
                    View Strands 📖
                  </button>

                  <button
                    type="button"
                    disabled={isPlaceholder}
                    onClick={() => {
                      if (stats.nextQuest) {
                        handleQuestStart(stats.nextQuest.id);
                      } else {
                        onSelectSubject(subject.id);
                      }
                    }}
                    className={`py-2.5 px-3 font-black text-xs transition-all shadow-md cursor-pointer text-center disabled:opacity-40 disabled:cursor-not-allowed ${
                      isG5
                        ? 'rounded-[12px] border-2 border-[#0D0D0D] bg-cta hover:opacity-90 text-on-cta shadow-[2px_2px_0_#0D0D0D] active:translate-x-[1px] active:translate-y-[1px]'
                        : isG6
                        ? 'rounded-[14px] bg-primary hover:opacity-90 text-white shadow-xs font-bold'
                        : 'rounded-button bg-cta hover:opacity-90 text-on-cta'
                    }`}
                  >
                    {isPlaceholder ? 'KICD Draft' : 'Continue ➔'}
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Parent Stream Modal */}
      <ParentStreamModal
        isOpen={isParentModalOpen}
        onClose={() => setIsParentModalOpen(false)}
        onSave={prefs => setStreamPrefs(prefs)}
      />
    </div>
  );
};
