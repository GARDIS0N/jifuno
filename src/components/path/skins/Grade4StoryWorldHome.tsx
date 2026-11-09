import React from 'react';
import { motion } from 'motion/react';
import { StudentProfile } from '../../../types/cbe.js';
import { CurriculumSubject, CurriculumQuest } from '../../../data/curriculum/index.js';
import { Mbweha } from '../../mascot/Mbweha.js';
import { StorybookScene, StorySceneId } from '../../illustrations/StorybookScenes.js';
import { SubjectIcon } from '../../illustrations/SubjectIcons.js';
import { useReducedMotionPreference } from '../../../utils/motion.js';
import { getTapAnimation, getTileEntrance } from '../../../motion/motionPresets.js';
import { sound } from '../../../utils/soundEffects.js';

interface Props {
  student: StudentProfile;
  subjects: CurriculumSubject[];
  activeSubject: CurriculumSubject;
  nextQuest: CurriculumQuest | null;
  onSelectSubject: (id: string) => void;
  onStartQuest: (id: string) => void;
  language?: 'en' | 'sw';
}

export const Grade4StoryWorldHome: React.FC<Props> = ({
  student,
  subjects,
  activeSubject,
  nextQuest,
  onSelectSubject,
  onStartQuest,
  language = 'en'
}) => {
  const reducedMotion = useReducedMotionPreference();
  const tapAnim = getTapAnimation('4', reducedMotion);
  const name = (student as any).name || student.fullName || 'Learner';

  // 5 Kenyan Storybook Scenes mapped across subjects
  const SCENE_MAP: StorySceneId[] = ['savannah', 'mtkenya', 'lake', 'market', 'classroom'];
  // Grade 4 Saturated Storybook Tile Palette (all dark text)
  const G4_TILES = ['#FF5C7A', '#00B89C', '#FF9A1F', '#8F7BFF', '#F2455E'];

  // Overall Quest Progress calculation
  const totalSubjectsCount = Math.max(1, subjects.length);
  const completedSubjectsCount = Math.min(totalSubjectsCount, Math.floor(totalSubjectsCount * 0.45) || 1);
  const overallPercent = Math.min(100, Math.round((completedSubjectsCount / totalSubjectsCount) * 100));

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 text-left py-2 px-3 sm:px-0">
      {/* 1. Header with Deep Dusk-Gradient + Greeting + Progress Ring + Mbweha Fox (88px) */}
      <div className="relative p-5 sm:p-6 rounded-[22px] bg-gradient-to-br from-[#1E1480] via-[#35238F] to-[#5B3FE0] border border-[#4429C7] shadow-[0_10px_24px_rgba(79,53,194,0.18)] flex items-center justify-between text-white overflow-hidden">
        {/* Subtle background star accents */}
        <div className="absolute top-2 right-24 w-1.5 h-1.5 rounded-full bg-[#FFFFFF] opacity-90 animate-pulse" />
        <div className="absolute top-8 left-1/3 w-1 h-1 rounded-full bg-[#FFC400] opacity-80" />

        <div className="space-y-1.5 z-10 max-w-[65%]">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A1A2E] bg-[#FFC400] px-2.5 py-0.5 rounded-full shadow-sm">
              Grade 4 Story World
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-white" style={{ fontFamily: "'Nunito', sans-serif" }}>
            Habari, {name}! 📖
          </h1>

          <p className="text-xs text-white/95 font-medium leading-relaxed">
            {language === 'sw'
              ? 'Karibu kwenye safari ya kielelezo ya masomo ya CBC nchini Kenya.'
              : 'Step into your illustrated Kenyan storybook learning journey.'}
          </p>

          {/* Mini progress ring chip */}
          <div className="pt-1 flex items-center gap-2">
            <div className="relative w-7 h-7 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-[#4429C7]"
                  strokeWidth="4"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="text-[#FFC400]"
                  strokeDasharray={`${overallPercent}, 100`}
                  strokeWidth="4"
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <span className="absolute text-[9px] font-black text-white">{overallPercent}%</span>
            </div>
            <span className="text-[11px] text-white font-semibold">
              {language === 'sw' ? 'Maendeleo ya Safari' : 'Journey Progress'}
            </span>
          </div>
        </div>

        {/* Mbweha Fox Beside Greeting (88px) */}
        <div className="relative z-10 shrink-0">
          <Mbweha mood="waving" size={88} speechText="Jambo!" />
        </div>
      </div>

      {/* 2. "Continue" Hero Card with Illustrated Scene & Progress Bar */}
      {nextQuest && (
        <div className="w-full rounded-[22px] overflow-hidden bg-white border border-[#4F3CD0] shadow-[0_10px_24px_rgba(79,53,194,0.18)]">
          {/* Top Illustrated Scene with Parallax */}
          <StorybookScene sceneId="savannah" height={135} parallax />

          <div className="p-5 sm:p-6 space-y-4 -mt-3 relative z-10 bg-white">
            <div className="flex items-center justify-between">
              {/* Solid Subject Chip (All dark text) */}
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold text-[#1A1A2E] shadow-sm"
                style={{
                  backgroundColor: activeSubject?.id?.toLowerCase().includes('kisw') ? '#00B89C' : '#FF9A1F'
                }}
              >
                <SubjectIcon subject={activeSubject?.id || 'math'} grade="4" size={15} />
                <span>{language === 'sw' ? activeSubject?.title?.sw || activeSubject?.title?.en : activeSubject?.title?.en}</span>
              </span>

              <span className="text-xs font-bold text-white bg-[#4F3CD0] px-2.5 py-1 rounded-lg">
                {language === 'sw' ? 'Safari Inayoendelea' : 'Ongoing Quest'}
              </span>
            </div>

            <div>
              <h2 className="text-xl font-black text-[#1A1A2E] leading-snug" style={{ fontFamily: "'Nunito', sans-serif" }}>
                {language === 'sw' ? (nextQuest.title as any)?.sw || nextQuest.title : (nextQuest.title as any)?.en || nextQuest.title}
              </h2>
              {/* Continue Progress Bar */}
              <div className="mt-2.5 w-full bg-[#3A27B0] rounded-full h-2.5 overflow-hidden">
                <div className="bg-[#00B89C] h-full rounded-full w-2/3 transition-all duration-700" />
              </div>
            </div>

            {/* Large Start learning Button (CTA: #FFC400 with dark text #1A1A2E) */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onStartQuest(nextQuest.id);
              }}
              className="w-full py-3.5 px-6 rounded-[18px] bg-[#FFC400] hover:bg-[#FFA500] text-[#1A1A2E] font-black text-base shadow-[0_5px_0_#C29300] active:translate-y-1 active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-2 min-h-[52px]"
              style={{ fontFamily: "'Nunito', sans-serif" }}
            >
              <span>{language === 'sw' ? 'ENDELEA NA SOMO' : 'START LEARNING'}</span>
              <span>➔</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. Tall Illustrated Topic Cards in Two Columns */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
            <span>🗺️</span>
            <span>{language === 'sw' ? 'Dunia za Masomo ya CBC' : 'Curriculum Story Worlds'}</span>
          </h3>
          <span className="text-xs text-white/90 font-semibold bg-[#4F3CD0] px-2 py-0.5 rounded-full">Grade 4</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {subjects.map((subj, idx) => {
            const isSelected = subj.id === activeSubject?.id;
            const isKisw = subj.id.toLowerCase().includes('kisw');
            // Kiswahili always #00B89C in Grade 4
            const tileBg = isKisw ? '#00B89C' : G4_TILES[idx % G4_TILES.length];
            const sceneId = SCENE_MAP[idx % SCENE_MAP.length];
            const entrance = getTileEntrance(idx, '4', reducedMotion);

            return (
              <motion.div
                key={subj.id}
                {...entrance}
                {...tapAnim}
                onClick={() => {
                  sound.playClick();
                  onSelectSubject(subj.id);
                }}
                className={`rounded-[24px] overflow-hidden bg-white border transition-all cursor-pointer shadow-[0_10px_24px_rgba(79,53,194,0.10)] flex flex-col justify-between ${
                  isSelected ? 'ring-3 ring-[#FFC400] shadow-[0_10px_24px_rgba(79,53,194,0.22)] border-transparent' : 'border-[#4F3CD0] hover:border-[#FFC400]'
                }`}
              >
                {/* 3-Layer Illustrated Scene Snippet with Parallax */}
                <StorybookScene sceneId={sceneId} height={100} parallax />

                <div className="p-4 space-y-2.5 bg-white -mt-2 relative z-10 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Solid Label Chip at Bottom of Scene (Dark Text #1A1A2E) */}
                    <div className="flex items-center justify-between">
                      <span
                        className="px-2.5 py-1 rounded-xl text-xs font-black text-[#1A1A2E] shadow-sm"
                        style={{ backgroundColor: tileBg }}
                      >
                        {language === 'sw' ? subj.title?.sw || subj.title?.en : subj.title?.en}
                      </span>
                      <SubjectIcon subject={subj.id} grade="4" size={22} />
                    </div>

                    <p className="text-xs text-[#3D3D5C] font-medium line-clamp-2 mt-2 leading-relaxed">
                      {subj.strands?.[0]?.title
                        ? (language === 'sw' ? subj.strands[0].title.sw || subj.strands[0].title.en : subj.strands[0].title.en)
                        : subj.description?.en || 'CBC Competencies & Quests'}
                    </p>
                  </div>

                  {/* Topic Progress Bar & Action Indicator */}
                  <div className="space-y-1.5 pt-2 border-t border-[#4F3CD0]/20">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#3D3D5C]">
                      <span>{subj.strands?.length || 1} Strands</span>
                      <span className="text-[#6A4DFF] font-black">{isSelected ? 'Active Quest' : 'Explore ➔'}</span>
                    </div>
                    <div className="w-full bg-[#3A27B0]/20 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, ((idx + 2) * 22) % 100)}%`,
                          backgroundColor: tileBg
                        }}
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

