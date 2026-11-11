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
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search CBC topic, strand, or quest (e.g. Shillings, Seedlings, Fractions)..."
            className={`w-full pl-10 pr-4 py-2.5 text-xs md:text-sm font-semibold focus:outline-none transition-colors ${
              isG6
                ? 'bg-white border border-[#D6D6E2] rounded-[14px] text-[#161622] placeholder-[#4B4B63] focus:border-[#4B3FC4] focus:ring-1 focus:ring-[#4B3FC4]/20 shadow-xs'
                : isG5
                ? 'bg-white border-[3px] border-[#0D0D0D] rounded-[14px] text-[#1A1A1A] placeholder-[#444444] focus:border-[#5A48D8] shadow-[3px_3px_0_#0D0D0D]'
                : isG3
                ? 'bg-[var(--card)] border-2 border-[var(--border)] rounded-full text-[var(--text)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/30 shadow-sm'
                : isG4
                ? 'bg-white border-2 border-[#DCC9AC] rounded-[18px] text-[#1A1A2E] placeholder-[#4A4A6A] focus:border-[#4F35C2] focus:ring-2 focus:ring-[#4F35C2]/20 shadow-sm'
                : 'bg-slate-950/90 border border-emerald-900/80 rounded-2xl text-white placeholder-gray-500 focus:border-emerald-400'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white text-xs font-bold"
            >
              ✕
            </button>
          )}
        </div>

        {/* Filters & Parent Stream Button */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          <div className={`p-1 flex items-center gap-1 border ${
            isG6
              ? 'bg-[#CFC7FF] border-[#D6D6E2] rounded-[14px]'
              : isG5
              ? 'bg-[#26225E] border-[3px] border-[#0D0D0D] rounded-[14px] shadow-[3px_3px_0_#0D0D0D]'
              : isG3
              ? 'bg-[var(--surface)] border-[var(--border)] rounded-full'
              : isG4
              ? 'bg-[#4F3CD0] border-[#4F3CD0] rounded-[18px]'
              : 'bg-slate-950/90 border-emerald-900/80 rounded-2xl'
          }`}>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setFilter('ALL');
              }}
              className={`px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                isG6
                  ? filter === 'ALL'
                    ? 'bg-[#4B3FC4] text-white shadow-xs rounded-[10px]'
                    : 'text-[#4B4B63] hover:text-[#161622] rounded-[10px]'
                  : isG5
                  ? filter === 'ALL'
                    ? 'bg-[#F5C437] text-[#0D0D0D] font-black border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] rounded-[10px]'
                    : 'text-[#1A1A1A] font-bold hover:bg-black/5 rounded-[10px]'
                  : isG3
                  ? filter === 'ALL'
                    ? 'bg-[var(--cta)] text-[var(--on-cta)] shadow-sm rounded-full'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)] rounded-full'
                  : isG4
                  ? filter === 'ALL'
                    ? 'bg-[#4F35C2] text-white shadow-sm rounded-[14px]'
                    : 'text-[#4A4A6A] hover:text-[#1A1A2E] rounded-[14px]'
                  : filter === 'ALL'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm rounded-xl'
                  : 'text-gray-400 hover:text-white rounded-xl'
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
                isG6
                  ? filter === 'RECOMMENDED'
                    ? 'bg-[#4B3FC4] text-white shadow-xs rounded-[10px]'
                    : 'text-[#4B4B63] hover:text-[#161622] rounded-[10px]'
                  : isG5
                  ? filter === 'RECOMMENDED'
                    ? 'bg-[#F5C437] text-[#0D0D0D] font-black border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] rounded-[10px]'
                    : 'text-[#1A1A1A] font-bold hover:bg-black/5 rounded-[10px]'
                  : isG3
                  ? filter === 'RECOMMENDED'
                    ? 'bg-[var(--cta)] text-[var(--on-cta)] shadow-sm rounded-full'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)] rounded-full'
                  : isG4
                  ? filter === 'RECOMMENDED'
                    ? 'bg-[#4F35C2] text-white shadow-sm rounded-[14px]'
                    : 'text-[#4A4A6A] hover:text-[#1A1A2E] rounded-[14px]'
                  : filter === 'RECOMMENDED'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm rounded-xl'
                  : 'text-gray-400 hover:text-white rounded-xl'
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
                isG6
                  ? filter === 'PRACTICE'
                    ? 'bg-[#4B3FC4] text-white shadow-xs rounded-[10px]'
                    : 'text-[#4B4B63] hover:text-[#161622] rounded-[10px]'
                  : isG5
                  ? filter === 'PRACTICE'
                    ? 'bg-[#F5C437] text-[#0D0D0D] font-black border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] rounded-[10px]'
                    : 'text-[#1A1A1A] font-bold hover:bg-black/5 rounded-[10px]'
                  : isG3
                  ? filter === 'PRACTICE'
                    ? 'bg-[var(--cta)] text-[var(--on-cta)] shadow-sm rounded-full'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)] rounded-full'
                  : isG4
                  ? filter === 'PRACTICE'
                    ? 'bg-[#4F35C2] text-white shadow-sm rounded-[14px]'
                    : 'text-[#4A4A6A] hover:text-[#1A1A2E] rounded-[14px]'
                  : filter === 'PRACTICE'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm rounded-xl'
                  : 'text-gray-400 hover:text-white rounded-xl'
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
              isG6
                ? 'rounded-[14px] bg-white border-[#D6D6E2] text-[#161622] hover:border-[#4B3FC4] shadow-xs'
                : isG5
                ? 'rounded-[14px] bg-white border-[3px] border-[#0D0D0D] text-[#1A1A1A] shadow-[3px_3px_0_#0D0D0D] hover:bg-[#F5C437]'
                : isG3
                ? 'rounded-full bg-[var(--card)] border-[#var(--border)] text-[var(--text)] hover:border-[var(--accent)]'
                : isG4
                ? 'rounded-[18px] bg-white border-[#DCC9AC] text-[#1A1A2E] hover:border-[#4F35C2]'
                : 'rounded-2xl bg-slate-950/90 border-emerald-900/80 hover:border-emerald-600 text-emerald-300'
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
          isG6
            ? 'bg-white border-[#D6D6E2] rounded-[18px] text-[#161622] shadow-[0_4px_16px_rgba(22,22,34,0.08)]'
            : isG5
            ? 'bg-white border-[3px] border-[#0D0D0D] rounded-[16px] text-[#1A1A1A] shadow-[5px_5px_0_#0D0D0D]'
            : isG3
            ? 'bg-[var(--card)] border-[var(--border)] rounded-3xl text-[var(--text)] shadow-sm'
            : isG4
            ? 'bg-white border-[#DCC9AC] rounded-[22px] text-[#1A1A2E] shadow-[0_10px_24px_rgba(79,53,194,0.12)]'
            : 'bg-slate-950/90 border-emerald-900/80 rounded-3xl'
        }`}>
          <div className={`flex items-center justify-between text-xs font-bold border-b pb-2 ${
            isG6 ? 'border-[#D6D6E2] text-[#4B3FC4] font-extrabold' : isG5 ? 'border-[#0D0D0D] text-[#5A48D8] font-black uppercase' : isG3 ? 'border-[var(--border)] text-[var(--accent)]' : isG4 ? 'border-[#DCC9AC] text-[#4F35C2]' : 'border-emerald-900/60 text-emerald-300'
          }`}>
            <span>Search Results for "{searchQuery}" ({searchResults.length} matches)</span>
            <span className={isG6 ? 'text-[#4B4B63]' : isG5 || isG3 || isG4 ? 'text-[#444444]' : 'text-gray-400'}>Curriculum Grade: {grade.name.en}</span>
          </div>

          {searchResults.length === 0 ? (
            <p className={`text-xs py-4 text-center ${isG6 ? 'text-[#4B4B63]' : isG5 || isG3 || isG4 ? 'text-[#444444]' : 'text-gray-400'}`}>
              No matching CBC quests or topics found. Try "Fractions", "Hali ya Hewa", or "Seedlings".
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
              {searchResults.map((result: any) => (
                <div
                  key={result.quest.id}
                  className={`p-3 flex items-center justify-between gap-3 transition-colors border ${
                    isG6
                      ? 'bg-white border-[#D6D6E2] hover:border-[#4A34E0] text-[#161622] rounded-[14px]'
                      : isG5
                      ? 'bg-white border-2 border-[#0D0D0D] text-[#1A1A1A] rounded-[12px] shadow-[2px_2px_0_#0D0D0D]'
                      : isG3
                      ? 'bg-[var(--surface)] border-[var(--border)] hover:border-[var(--accent)] text-[var(--text)] rounded-2xl'
                      : isG4
                      ? 'bg-white border-[#4F3CD0] hover:border-[#6A4DFF] text-[#1A1A2E] rounded-[18px]'
                      : 'bg-slate-900/90 border-emerald-900/60 hover:border-emerald-500/80 text-white rounded-2xl'
                  }`}
                >
                  <div className="truncate">
                    <div className={`flex items-center gap-1.5 text-[11px] font-bold ${isG6 ? 'text-[#4A34E0]' : isG5 ? 'text-[#6B4DFF]' : isG3 ? 'text-[var(--accent)]' : isG4 ? 'text-[#6A4DFF]' : 'text-emerald-400'}`}>
                      <CurriculumIcon name={result.subject.icon} size={15} />
                      <span>{result.subject.title.en}</span>
                      <span className="opacity-50">•</span>
                      <span className={`truncate ${isG6 ? 'text-[#3F3F5C]' : isG5 || isG3 || isG4 ? 'text-[#3D3D5C]' : 'text-gray-400'}`}>{result.subStrand.title.en}</span>
                    </div>
                    <div className={`text-xs font-bold mt-0.5 truncate ${isG6 ? 'text-[#161622] font-extrabold' : isG5 ? 'text-[#1A1A1A] uppercase' : isG3 ? 'text-[var(--text)]' : isG4 ? 'text-[#1A1A2E]' : 'text-white'}`}>
                      {result.quest.title.en}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleQuestStart(result.quest.id)}
                    className={`px-3 py-1.5 font-black text-xs shrink-0 cursor-pointer ${
                      isG6
                        ? 'bg-[#4A34E0] hover:bg-[#2F1FB0] text-white shadow-xs rounded-[10px] font-bold'
                        : isG5
                        ? 'bg-[#FFD60A] hover:bg-[#E5C008] text-[#0D0D0D] border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] rounded-[10px] active:translate-x-[1px] active:translate-y-[1px]'
                        : isG3
                        ? 'bg-[var(--cta)] hover:opacity-90 text-[var(--on-cta)] shadow-sm rounded-full'
                        : isG4
                        ? 'bg-[#FFC400] hover:bg-[#FFA500] text-[#1A1A2E] shadow-[0_5px_0_#C29300] rounded-[14px]'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl'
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
            isG6
              ? 'rounded-[18px] bg-white border-[#D6D6E2] text-[#161622] shadow-[0_4px_16px_rgba(22,22,34,0.10)] flex flex-col'
              : isG5
              ? 'rounded-[16px] bg-white border-[3px] border-[#0D0D0D] shadow-[5px_5px_0_#0D0D0D] text-[#1A1A1A] flex flex-col'
              : isG3
              ? 'p-4 md:p-5 rounded-[28px] bg-[var(--surface)] border-[var(--border)] text-[var(--text)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4'
              : isG4
              ? 'rounded-[22px] bg-white border-[#4F3CD0] text-[#1A1A2E] shadow-[0_10px_24px_rgba(79,53,194,0.18)] flex flex-col'
              : 'p-4 md:p-5 rounded-3xl bg-gradient-to-r from-emerald-950/90 via-teal-950/80 to-slate-950 border-emerald-500/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4'
          }`}
        >
          {isG6 ? (
            <div className="w-full flex flex-col">
              <div className="bg-[#161622] text-white px-5 py-2.5 flex items-center justify-between border-b border-[#2D2D3D]">
                <div className="flex items-center gap-2">
                  <span className="text-base">🎓</span>
                  <span className="font-extrabold text-xs uppercase tracking-wider text-[#D6D6E2]">
                    CBC ACADEMY • ACTIVE MODULE
                  </span>
                </div>
                <span className="text-[10px] font-bold bg-[#4A34E0] px-2.5 py-0.5 rounded-full text-white uppercase tracking-wider">
                  Grade 6 Prep
                </span>
              </div>
              <div className="p-5 bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-full border border-[#D6D6E2] bg-[#E3DEFF] flex items-center justify-center text-xl shrink-0 text-[#161622] shadow-xs">
                    <CurriculumIcon name={recommendedQuest.subject.icon} size={24} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#CFC7FF] text-[#161622] border border-[#D6D6E2]">
                        MODULE 01
                      </span>
                      <span className="text-xs font-bold text-[#4A34E0]">
                        {recommendedQuest.subject.title.en} • {recommendedQuest.strand.title.en}
                      </span>
                    </div>
                    <h4 className="text-base sm:text-lg font-extrabold text-[#161622]">
                      {recommendedQuest.quest.title.en} ({recommendedQuest.quest.title.sw})
                    </h4>
                    <p className="text-xs text-[#4B4B63] font-medium line-clamp-1">
                      {recommendedQuest.quest.storyContext.en}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuestStart(recommendedQuest.quest.id)}
                  className="w-full sm:w-auto px-6 py-3 font-extrabold text-xs uppercase tracking-wide rounded-[14px] bg-[#4B3FC4] hover:bg-[#3B2FA8] text-white shadow-[0_4px_16px_rgba(75,63,196,0.25)] shrink-0 cursor-pointer flex items-center justify-center gap-2 min-h-[48px] transition-all"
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
                  <span className="font-black text-xs sm:text-sm uppercase tracking-wider text-[#F5C437]">
                    LEVEL SELECT: RECOMMENDED STAGE
                  </span>
                </div>
                <span className="text-xs font-bold bg-[#E9442F] px-2.5 py-0.5 rounded text-white border border-white/20 uppercase">
                  ACTIVE MISSION
                </span>
              </div>
              <div className="p-4 sm:p-5 bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="shrink-0">
                    <KenyanAvatar characterId="amina" size={64} level={5} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded bg-[#F5C437] text-[#0D0D0D] border-2 border-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D]">
                        STAGE 01
                      </span>
                      <span className="text-xs font-black text-[#5A48D8] uppercase tracking-wide">
                        {recommendedQuest.subject.title.en} • {recommendedQuest.strand.title.en}
                      </span>
                    </div>
                    <h4 className="text-base sm:text-lg font-black text-[#1A1A1A] uppercase">
                      {recommendedQuest.quest.title.en} ({recommendedQuest.quest.title.sw})
                    </h4>
                    <p className="text-xs text-[#444444] font-medium line-clamp-1">
                      {recommendedQuest.quest.storyContext.en}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuestStart(recommendedQuest.quest.id)}
                  className="w-full sm:w-auto px-6 py-3 font-black text-xs uppercase tracking-wide rounded-[14px] bg-[#E9442F] hover:bg-[#d63824] text-white border-[3px] border-[#0D0D0D] shadow-[4px_4px_0_#0D0D0D] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#0D0D0D] shrink-0 cursor-pointer flex items-center justify-center gap-2 min-h-[48px] transition-all"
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
              <div className="p-4 sm:p-5 pt-1 bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#14A98A] text-[#1A1A2E]">
                      🐾 Mbweha's Story Trail
                    </span>
                    <span className="text-xs font-bold text-[#4F35C2]">
                      {recommendedQuest.subject.title.en} • {recommendedQuest.strand.title.en}
                    </span>
                  </div>
                  <h4 className="text-base sm:text-lg font-black text-[#1A1A2E]">
                    {recommendedQuest.quest.title.en} ({recommendedQuest.quest.title.sw})
                  </h4>
                  <p className="text-xs text-[#4A4A6A] font-medium line-clamp-1">
                    {recommendedQuest.quest.storyContext.en}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuestStart(recommendedQuest.quest.id)}
                  className="w-full sm:w-auto px-6 py-3 font-black text-xs uppercase tracking-wide rounded-[18px] bg-[#4F35C2] hover:bg-[#35238F] text-white shadow-[0_10px_24px_rgba(79,53,194,0.22)] shrink-0 cursor-pointer flex items-center justify-center gap-2 min-h-[48px] transition-all"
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
                  <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border-2 border-amber-400 flex items-center justify-center text-2xl shrink-0 text-amber-300">
                    <CurriculumIcon name={recommendedQuest.subject.icon} size={24} />
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      isG3 ? 'bg-[var(--secondary)] text-[var(--on-cta)]' : 'bg-amber-400 text-slate-950 rounded-md'
                    }`}>
                      {isG3 ? "Kasuku's Pick" : "Rafiki's Pick"}
                    </span>
                    <span className={`text-xs font-bold ${isG3 ? 'text-[var(--accent)]' : 'text-emerald-300'}`}>
                      {recommendedQuest.subject.title.en} • {recommendedQuest.strand.title.en}
                    </span>
                  </div>
                  <h4 className={`text-sm md:text-base font-black mt-0.5 ${isG3 ? 'text-[var(--text)]' : 'text-white'}`}>
                    {recommendedQuest.quest.title.en} ({recommendedQuest.quest.title.sw})
                  </h4>
                  <p className={`text-[11px] line-clamp-1 ${isG3 ? 'text-[var(--text-muted)] font-medium' : 'text-gray-300'}`}>
                    {recommendedQuest.quest.storyContext.en}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleQuestStart(recommendedQuest.quest.id)}
                className={`w-full sm:w-auto px-6 py-3 font-black text-xs tracking-wide shadow-md transition-all shrink-0 cursor-pointer flex items-center justify-center gap-1.5 ${
                  isG3
                    ? 'rounded-full bg-[var(--cta)] hover:opacity-90 text-[var(--on-cta)] shadow-[var(--accent)]/30 min-h-[48px]'
                    : 'rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950'
                }`}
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
                isG6
                  ? isPlaceholder
                    ? 'rounded-[18px] border border-dashed border-[#D6D6E2] bg-white text-[#161622]'
                    : 'rounded-[18px] border border-[#D6D6E2] hover:border-[#4A34E0] bg-white text-[#161622] shadow-[0_4px_16px_rgba(22,22,34,0.08)] hover:shadow-[0_6px_20px_rgba(22,22,34,0.12)] hover:-translate-y-0.5'
                  : isG5
                  ? isPlaceholder
                    ? 'rounded-[16px] border-[3px] border-dashed border-[#0D0D0D] bg-white text-[#1A1A1A]'
                    : 'rounded-[16px] border-[3px] border-[#0D0D0D] bg-white text-[#1A1A1A] shadow-[5px_5px_0_#0D0D0D] hover:shadow-[7px_7px_0_#0D0D0D] hover:-translate-y-0.5'
                  : isG3
                  ? isPlaceholder
                    ? 'rounded-[28px] border-2 border-dashed border-[var(--border)] bg-[var(--card)] text-[var(--text)]'
                    : 'rounded-[28px] border-2 border-[var(--border)] hover:border-[var(--accent)] bg-[var(--card)] text-[var(--text)] shadow-sm hover:shadow-md'
                  : isG4
                  ? isPlaceholder
                    ? 'rounded-[22px] border-2 border-dashed border-[#4F3CD0] bg-white text-[#1A1A2E]'
                    : 'rounded-[22px] border-2 border-[#4F3CD0] hover:border-[#6A4DFF] bg-white text-[#1A1A2E] shadow-[0_10px_24px_rgba(79,53,194,0.10)] hover:shadow-[0_10px_24px_rgba(79,53,194,0.18)]'
                  : isPlaceholder
                    ? 'rounded-3xl border-2 border-dashed border-gray-700/80 bg-slate-950/80 opacity-75 shadow-lg'
                    : 'rounded-3xl border-2 border-emerald-900/60 hover:border-emerald-500/60 hover:shadow-emerald-950/40 bg-slate-950/80 shadow-lg'
              }`}
            >
              {/* Subject Header */}
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 flex items-center justify-center text-2xl ${
                        isG6
                          ? 'rounded-[14px] border border-[#D6D6E2] text-[#161622] shadow-xs'
                          : isG5
                          ? 'rounded-[14px] border-[3px] border-[#0D0D0D] text-[#1A1A1A] shadow-[2px_2px_0_#0D0D0D]'
                          : isG3
                          ? 'rounded-2xl border-2 border-[var(--border)] text-[var(--text)] shadow-sm'
                          : isG4
                          ? 'rounded-2xl border-2 text-[#1A1A2E] shadow-sm'
                          : 'rounded-2xl border shadow-inner text-white'
                      }`}
                      style={{
                        backgroundColor: `${subject.color}18`,
                        borderColor: isG6 ? '#D6D6E2' : isG5 ? '#0D0D0D' : isG3 ? 'var(--border)' : subject.color
                      }}
                    >
                      <CurriculumIcon name={subject.icon} size={24} />
                    </div>
                    <div>
                      <h4 className={`text-sm font-black transition-colors ${
                        isG6
                          ? 'text-[#161622] font-extrabold group-hover:text-[#4B3FC4]'
                          : isG5
                          ? 'text-[#1A1A1A] uppercase tracking-wide group-hover:text-[#5A48D8]'
                          : isG3
                          ? 'text-[var(--text)] group-hover:text-[var(--accent)]'
                          : isG4
                          ? 'text-[#1A1A2E] group-hover:text-[#4F35C2]'
                          : 'text-white group-hover:text-emerald-300'
                      }`}>
                        {subject.title.en}
                      </h4>
                      <p className={`text-xs font-semibold ${
                        isG6 ? 'text-[#4B4B63]' : isG5 ? 'text-[#444444]' : isG3 ? 'text-[var(--text-muted)]' : isG4 ? 'text-[#4A4A6A]' : 'text-emerald-400/80 font-medium'
                      }`}>
                        {subject.title.sw}
                      </p>
                    </div>
                  </div>

                  {/* Circular progress ring */}
                  <div className="relative w-11 h-11 shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        className={isG6 ? 'text-[#CFC7FF]' : isG5 ? 'text-[#26225E]' : isG3 ? 'text-[var(--border)]' : isG4 ? 'text-[#4F3CD0]' : 'text-slate-800'}
                        strokeWidth={isG6 ? '3.5' : isG5 ? '4' : '3.5'}
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        style={{ color: isG6 ? subject.color : isG5 ? '#FFD60A' : subject.color }}
                        strokeDasharray={`${progressPercent}, 100`}
                        strokeWidth={isG6 ? '3.5' : isG5 ? '4' : '3.5'}
                        strokeLinecap="round"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <span className={`absolute text-[10px] font-black ${isG6 ? 'text-[#161622] font-extrabold tabular-nums' : isG3 ? 'text-[var(--text)]' : isG5 || isG4 ? 'text-[#1A1A1A]' : 'text-white'}`}>
                      {progressPercent}%
                    </span>
                  </div>
                </div>

                {/* Subtitle / Description */}
                <p className={`text-xs mt-3 line-clamp-2 leading-relaxed ${
                  isG6 ? 'text-[#4B4B63]' : isG5 ? 'text-[#444444]' : isG3 ? 'text-[var(--text-muted)]' : isG4 ? 'text-[#4A4A6A]' : 'text-gray-400'
                }`}>
                  {subject.description.en}
                </p>
              </div>

              {/* Status and Action Buttons */}
              <div className={`space-y-3 pt-2 border-t ${isG6 ? 'border-[#D6D6E2]' : isG5 ? 'border-[#0D0D0D]' : isG3 ? 'border-[var(--border)]' : isG4 ? 'border-[#DCC9AC]' : 'border-emerald-950'}`}>
                <div className={`flex items-center justify-between text-[11px] font-medium ${
                  isG6 ? 'text-[#4B4B63]' : isG5 ? 'text-[#444444]' : isG3 ? 'text-[var(--text-muted)]' : isG4 ? 'text-[#4A4A6A]' : 'text-gray-400'
                }`}>
                  <span>
                    🐾 {subject.strands.length} {subject.strands.length === 1 ? 'Strand' : 'Strands'}
                  </span>
                  <span>
                    {stats.completedCount}/{stats.totalQuests} {stats.totalQuests === 1 ? 'Quest' : 'Quests'}
                  </span>
                  {isOptional && (
                    <span className={`text-[10px] px-2 py-0.5 font-bold ${
                      isG6
                        ? 'bg-[#CFC7FF] text-[#161622] border border-[#D6D6E2] rounded-[10px]'
                        : isG5
                        ? 'bg-[#FFD60A] text-[#0D0D0D] border border-[#0D0D0D] rounded'
                        : isG3
                        ? 'bg-[var(--surface)] text-[var(--text)] rounded-full'
                        : isG4
                        ? 'bg-[#4F3CD0] text-white rounded-full'
                        : 'bg-slate-800 text-amber-300 rounded-md'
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
                      isG6
                        ? 'rounded-[14px] border border-[#D6D6E2] bg-white hover:bg-[#CFC7FF]/30 text-[#161622] shadow-xs'
                        : isG5
                        ? 'rounded-[12px] border-2 border-[#0D0D0D] bg-white hover:bg-[#26225E]/20 text-[#1A1A1A] shadow-[2px_2px_0_#0D0D0D] active:translate-x-[1px] active:translate-y-[1px]'
                        : isG3
                        ? 'rounded-full border-2 border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--card)] text-[var(--text)]'
                        : isG4
                        ? 'rounded-[16px] border-2 border-[#4F3CD0] bg-white hover:bg-[#4F3CD0]/20 text-[#1A1A2E]'
                        : 'rounded-xl border border-emerald-800/80 hover:bg-emerald-950/60 text-emerald-200'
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
                      isG6
                        ? 'rounded-[14px] bg-[#4B3FC4] hover:bg-[#3B2FA8] text-white shadow-xs font-bold'
                        : isG5
                        ? 'rounded-[12px] border-2 border-[#0D0D0D] bg-[#F5C437] hover:bg-[#e4b52c] text-[#0D0D0D] shadow-[2px_2px_0_#0D0D0D] active:translate-x-[1px] active:translate-y-[1px]'
                        : isG3
                        ? 'rounded-full bg-[var(--cta)] hover:opacity-90 text-[var(--on-cta)] shadow-[var(--accent)]/20'
                        : isG4
                        ? 'rounded-[16px] bg-[#4F35C2] hover:bg-[#35238F] text-white shadow-[0_10px_24px_rgba(79,53,194,0.22)]'
                        : 'rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950'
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
