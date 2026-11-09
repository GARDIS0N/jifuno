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

  // Scene mapping per subject index for story world feel
  const SCENE_MAP: StorySceneId[] = ['savannah', 'mtkenya', 'lake', 'market'];
  // Grade 4 softer tile colors
  const G4_TILES = ['#F59AA0', '#4CC9A8', '#FFA85C', '#8F8CFF', '#F2677A'];

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 text-left py-2 px-3 sm:px-0">
      {/* 1. Header with Greeting + Progress Ring + Mbweha Companion in corner */}
      <div className="relative p-5 rounded-[24px] bg-white border border-[#E5DFD7] shadow-sm flex items-center justify-between">
        <div className="space-y-1 z-10 max-w-[70%]">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6C5CE7] bg-[#6C5CE7]/10 px-2 py-0.5 rounded-lg">
              Grade 4 Trailblazer
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-[#1A1A2E]" style={{ fontFamily: "'Nunito', sans-serif" }}>
            Habari, {name}! 📖
          </h1>
          <p className="text-xs text-[#5B5973] font-medium leading-relaxed">
            {language === 'sw' ? 'Gundua safari mpya ya kimasomo nchini Kenya.' : 'Discover a new learning journey across Kenya.'}
          </p>
        </div>

        {/* Mbweha Fox in Corner */}
        <div className="relative z-10 shrink-0">
          <Mbweha mood="waving" size={82} speechText="Jambo!" />
        </div>
      </div>

      {/* 2. "Continue" Hero Card with Illustrated Scene */}
      {nextQuest && (
        <div className="w-full rounded-[24px] overflow-hidden bg-white border border-[#E5DFD7] shadow-md">
          {/* Top Illustrated Scene */}
          <StorybookScene sceneId="savannah" height={130} />

          <div className="p-5 sm:p-6 space-y-4 -mt-3 relative z-10 bg-white">
            <div className="flex items-center justify-between">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold text-[#1A1A2E]"
                style={{ backgroundColor: activeSubject?.id?.includes('kisw') ? '#4CC9A8' : '#FFA85C' }}
              >
                <SubjectIcon subject={activeSubject?.id || 'math'} grade="4" size={15} />
                <span>{language === 'sw' ? activeSubject?.title?.sw || activeSubject?.title?.en : activeSubject?.title?.en}</span>
              </span>

              <span className="text-xs font-bold text-[#6C5CE7] bg-[#F4EFE8] px-2.5 py-1 rounded-lg">
                {language === 'sw' ? 'Safari Inayoendelea' : 'Ongoing Quest'}
              </span>
            </div>

            <div>
              <h2 className="text-xl font-black text-[#1A1A2E] leading-snug" style={{ fontFamily: "'Nunito', sans-serif" }}>
                {language === 'sw' ? (nextQuest.title as any)?.sw || nextQuest.title : (nextQuest.title as any)?.en || nextQuest.title}
              </h2>
              <div className="mt-2 w-full bg-[#E5DFD7] rounded-full h-2 overflow-hidden">
                <div className="bg-[#4CC9A8] h-full rounded-full w-2/3 transition-all duration-700" />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onStartQuest(nextQuest.id);
              }}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#4CC9A8] to-[#2DBE6C] text-[#1A1A2E] font-black text-base shadow-md hover:brightness-105 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2 min-h-[52px]"
              style={{ fontFamily: "'Nunito', sans-serif" }}
            >
              <span>{language === 'sw' ? 'ENDELEA NA SOMO' : 'CONTINUE LEARNING'}</span>
              <span>➔</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. Tall Illustrated Topic Cards in Two Columns */}
      <div className="space-y-2">
        <h3 className="text-sm font-black text-[#1A1A2E] uppercase tracking-wider px-1">
          {language === 'sw' ? 'Maeneo ya Kujifunzia' : 'Curriculum Worlds'}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {subjects.map((subj, idx) => {
            const isSelected = subj.id === activeSubject?.id;
            const isKisw = subj.id.toLowerCase().includes('kisw');
            const tileBg = isKisw ? '#4CC9A8' : G4_TILES[idx % G4_TILES.length];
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
                className={`rounded-[22px] overflow-hidden bg-white border transition-all cursor-pointer shadow-sm ${
                  isSelected ? 'ring-3 ring-[#4CC9A8] shadow-md border-transparent' : 'border-[#E5DFD7] hover:shadow-md'
                }`}
              >
                {/* Scene Snippet */}
                <StorybookScene sceneId={sceneId} height={85} />

                <div className="p-4 space-y-2 bg-white">
                  <div className="flex items-center justify-between">
                    <span
                      className="px-2.5 py-0.5 rounded-lg text-xs font-bold text-[#1A1A2E]"
                      style={{ backgroundColor: tileBg }}
                    >
                      {language === 'sw' ? subj.title?.sw || subj.title?.en : subj.title?.en}
                    </span>
                    <SubjectIcon subject={subj.id} grade="4" size={20} />
                  </div>

                  <p className="text-xs text-[#5B5973] font-medium line-clamp-1">
                    {subj.strands?.[0]?.title ? (language === 'sw' ? subj.strands[0].title.sw || subj.strands[0].title.en : subj.strands[0].title.en) : 'CBC Quests'}
                  </p>

                  <div className="pt-1 flex items-center justify-between text-[11px] font-bold text-[#4CC9A8]">
                    <span>{isSelected ? 'Selected' : 'Open World'}</span>
                    <span>➔</span>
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
