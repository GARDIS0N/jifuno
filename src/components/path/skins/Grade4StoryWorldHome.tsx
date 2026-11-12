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
  // Grade 4 Saturated Storybook Tile Palette tokens
  const G4_TILES = [
    'var(--tile-1)',
    'var(--tile-2)',
    'var(--tile-3)',
    'var(--tile-4)',
    'var(--tile-5)'
  ];

  // Overall Quest Progress calculation
  const totalSubjectsCount = Math.max(1, subjects.length);
  const completedSubjectsCount = Math.min(totalSubjectsCount, Math.floor(totalSubjectsCount * 0.45) || 1);
  const overallPercent = Math.min(100, Math.round((completedSubjectsCount / totalSubjectsCount) * 100));

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 text-left py-2 px-3 sm:px-0">
      {/* 1. Header with Deep Navy Gradient Banner + Greeting + Progress Ring + Mbweha Fox (88px) */}
      <div className="relative p-5 sm:p-6 rounded-[20px] bg-gradient-to-br from-navy-dark via-navy to-navy-mid border border-navy-border shadow-card flex items-center justify-between text-white overflow-hidden">
        {/* Subtle background star accents */}
        <div className="absolute top-2 right-24 w-1.5 h-1.5 rounded-full bg-white opacity-90 animate-pulse" />
        <div className="absolute top-8 left-1/3 w-1 h-1 rounded-full bg-reward opacity-80" />

        <div className="space-y-1.5 z-10 max-w-[65%]">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-on-cta bg-reward px-2.5 py-0.5 rounded-full shadow-sm">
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
                  className="text-navy-dark/50"
                  strokeWidth="4"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="text-reward"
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
        <div className="w-full rounded-[20px] overflow-hidden bg-card border border-line shadow-card">
          {/* Top Illustrated Scene with Parallax */}
          <StorybookScene sceneId="savannah" height={135} parallax />

          <div className="p-5 sm:p-6 space-y-4 -mt-3 relative z-10 bg-card">
            <div className="flex items-center justify-between">
              {/* Solid Subject Chip (Using dynamic theme tokens) */}
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold text-on-cta shadow-sm"
                style={{
                  backgroundColor: activeSubject?.id?.toLowerCase().includes('kisw') ? 'var(--tile-2)' : 'var(--tile-1)'
                }}
              >
                <SubjectIcon subject={activeSubject?.id || 'math'} grade="4" size={15} />
                <span>{language === 'sw' ? activeSubject?.title?.sw || activeSubject?.title?.en : activeSubject?.title?.en}</span>
              </span>

              <span className="text-xs font-bold text-white bg-navy px-2.5 py-1 rounded-lg">
                {language === 'sw' ? 'Safari Inayoendelea' : 'Ongoing Quest'}
              </span>
            </div>

            <div>
              <h2 className="text-xl font-black text-foreground leading-snug" style={{ fontFamily: "'Nunito', sans-serif" }}>
                {language === 'sw' ? (nextQuest.title as any)?.sw || nextQuest.title : (nextQuest.title as any)?.en || nextQuest.title}
              </h2>
              {/* Continue Progress Bar */}
              <div className="mt-2.5 w-full bg-background rounded-full h-2.5 overflow-hidden">
                <div className="bg-tile-2 h-full rounded-full w-2/3 transition-all duration-700" />
              </div>
            </div>

            {/* Large Start learning Button (CTA: Orange with dark navy text and 3D shadow) */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onStartQuest(nextQuest.id);
              }}
              className="w-full py-3.5 px-6 rounded-[16px] bg-cta hover:bg-cta-hover text-on-cta font-black text-base shadow-[0_5px_0_var(--color-cta-shadow)] active:translate-y-1 active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-2 min-h-[52px]"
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
          <h3 className="text-sm font-black text-foreground uppercase tracking-wider flex items-center gap-2">
            <span>🗺️</span>
            <span>{language === 'sw' ? 'Dunia za Masomo ya CBC' : 'Curriculum Story Worlds'}</span>
          </h3>
          <span className="text-xs text-white font-bold bg-navy px-2.5 py-0.5 rounded-full">Grade 4</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {subjects.map((subj, idx) => {
            const isSelected = subj.id === activeSubject?.id;
            const isKisw = subj.id.toLowerCase().includes('kisw');
            // Kiswahili always Tile 2 in Grade 4
            const tileBg = isKisw ? 'var(--tile-2)' : G4_TILES[idx % G4_TILES.length];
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
                className={`rounded-[20px] overflow-hidden bg-card border transition-all cursor-pointer shadow-card flex flex-col justify-between ${
                  isSelected ? 'ring-3 ring-cta shadow-md border-transparent' : 'border-line hover:border-primary'
                }`}
              >
                {/* 3-Layer Illustrated Scene Snippet with Parallax */}
                <StorybookScene sceneId={sceneId} height={100} parallax />

                <div className="p-4 space-y-2.5 bg-card -mt-2 relative z-10 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Solid Label Chip at Bottom of Scene */}
                    <div className="flex items-center justify-between">
                      <span
                        className="px-2.5 py-1 rounded-xl text-xs font-black text-on-cta shadow-sm"
                        style={{ backgroundColor: tileBg }}
                      >
                        {language === 'sw' ? subj.title?.sw || subj.title?.en : subj.title?.en}
                      </span>
                      <SubjectIcon subject={subj.id} grade="4" size={22} />
                    </div>

                    <p className="text-xs text-text-muted font-medium line-clamp-2 mt-2 leading-relaxed">
                      {subj.strands?.[0]?.title
                        ? (language === 'sw' ? subj.strands[0].title.sw || subj.strands[0].title.en : subj.strands[0].title.en)
                        : subj.description?.en || 'CBC Competencies & Quests'}
                    </p>
                  </div>

                  {/* Topic Progress Bar & Action Indicator */}
                  <div className="space-y-1.5 pt-2 border-t border-line">
                    <div className="flex items-center justify-between text-[11px] font-bold text-text-muted">
                      <span>{subj.strands?.length || 1} Strands</span>
                      <span className="text-primary font-black">{isSelected ? 'Active Quest' : 'Explore ➔'}</span>
                    </div>
                    <div className="w-full bg-background rounded-full h-1.5 overflow-hidden">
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
