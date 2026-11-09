import React, { useState } from 'react';
import { motion } from 'motion/react';
import { StudentProfile } from '../../../types/cbe.js';
import { CurriculumSubject, CurriculumQuest } from '../../../data/curriculum/index.js';
import { KenyanAvatar } from '../../illustrations/KenyanAvatars.js';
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

export const Grade6DashboardHome: React.FC<Props> = ({
  student,
  subjects,
  activeSubject,
  nextQuest,
  onSelectSubject,
  onStartQuest,
  language = 'en'
}) => {
  const reducedMotion = useReducedMotionPreference();
  const tapAnim = getTapAnimation('6', reducedMotion);
  const name = (student as any).name || student.fullName || 'Scholar';
  const [chartView, setChartView] = useState<'weekly' | 'monthly'>('weekly');

  // Grade 6 Chart Colors: #E09A67, #9B84D8, #C9C9CF
  const weeklyData = [
    { day: 'Mon', height: 60, color: '#9B84D8' },
    { day: 'Tue', height: 85, color: '#E09A67' },
    { day: 'Wed', height: 40, color: '#9B84D8' },
    { day: 'Thu', height: 95, color: '#3CCFA4' },
    { day: 'Fri', height: 70, color: '#E09A67' },
    { day: 'Sat', height: 50, color: '#C9C9CF' },
    { day: 'Sun', height: 65, color: '#9B84D8' },
  ];

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 text-left py-2 px-3 sm:px-0">
      {/* 1. Sleek Minimal Header */}
      <div className="p-5 rounded-[18px] bg-white border border-[#E1E1E6] shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <KenyanAvatar avatarId={student.avatar || (student as any).avatarId || 'mwangi'} size={50} grade="6" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-[#5B4FD1] bg-[#5B4FD1]/10 px-2 py-0.5 rounded">
                Grade 6 Scholar
              </span>
              <span className="text-xs text-[#525266] font-medium">
                Term 1 Dashboard
              </span>
            </div>
            <h1 className="text-xl font-bold text-[#161622] tracking-tight mt-0.5" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Welcome, {name}
            </h1>
          </div>
        </div>

        {/* Minimal Goal Ring */}
        <div className="text-right">
          <span className="text-xs text-[#525266] block">Daily Goal</span>
          <span className="text-sm font-bold text-[#5B4FD1]">85% Complete</span>
        </div>
      </div>

      {/* 2. Three Metric Stat Tiles (Lessons, Hours, Streak) */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3.5 rounded-[16px] bg-white border border-[#E1E1E6] shadow-xs">
          <span className="text-[11px] font-medium text-[#525266] block">Lessons</span>
          <span className="text-lg font-bold text-[#161622] block mt-0.5">
            {student.completedMissionIds?.length || 14}
          </span>
          <span className="text-[10px] text-[#1FA843] font-semibold mt-0.5 block">↑ 4 this week</span>
        </div>

        <div className="p-3.5 rounded-[16px] bg-white border border-[#E1E1E6] shadow-xs">
          <span className="text-[11px] font-medium text-[#525266] block">Study Hours</span>
          <span className="text-lg font-bold text-[#161622] block mt-0.5">3.8h</span>
          <span className="text-[10px] text-[#525266] font-medium mt-0.5 block">Avg 35m/day</span>
        </div>

        <div className="p-3.5 rounded-[16px] bg-white border border-[#E1E1E6] shadow-xs">
          <span className="text-[11px] font-medium text-[#525266] block">Streak</span>
          <span className="text-lg font-bold text-[#E09A67] block mt-0.5">
            {student.streakDays || 5} Days
          </span>
          <span className="text-[10px] text-[#525266] font-medium mt-0.5 block">Active</span>
        </div>
      </div>

      {/* 3. Hero "Continue" Card */}
      {nextQuest && (
        <div className="p-5 rounded-[18px] bg-white border border-[#E1E1E6] shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B4FD1]">
              <SubjectIcon subject={activeSubject?.id || 'math'} grade="6" size={16} />
              <span>{language === 'sw' ? activeSubject?.title?.sw || activeSubject?.title?.en : activeSubject?.title?.en}</span>
            </span>

            <span className="text-xs text-[#525266] font-medium">
              Module 2 of 4
            </span>
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#161622]" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              {language === 'sw' ? (nextQuest.title as any)?.sw || nextQuest.title : (nextQuest.title as any)?.en || nextQuest.title}
            </h2>
            <p className="text-xs text-[#525266] mt-1">
              Kenyan CBC Formative Assessment • Spaced Recall Check
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onStartQuest(nextQuest.id);
            }}
            className="w-full py-3.5 px-6 rounded-xl bg-[#5B4FD1] hover:bg-[#4B3FC2] text-white font-bold text-sm shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2 min-h-[48px]"
          >
            <span>Resume Activity</span>
            <span>➔</span>
          </button>
        </div>
      )}

      {/* 4. Weekly Progress Bar Chart (Grade 6 Chart Colors) */}
      <div className="p-5 rounded-[18px] bg-white border border-[#E1E1E6] shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#161622]">Learning Velocity</h3>
            <p className="text-xs text-[#525266]">Minutes practiced per day</p>
          </div>

          <div className="flex items-center bg-[#F0F0F3] p-0.5 rounded-lg text-[11px] font-semibold text-[#525266]">
            <button
              type="button"
              onClick={() => setChartView('weekly')}
              className={`px-2.5 py-1 rounded-md transition-all ${chartView === 'weekly' ? 'bg-white text-[#161622] shadow-xs' : ''}`}
            >
              Weekly
            </button>
            <button
              type="button"
              onClick={() => setChartView('monthly')}
              className={`px-2.5 py-1 rounded-md transition-all ${chartView === 'monthly' ? 'bg-white text-[#161622] shadow-xs' : ''}`}
            >
              Monthly
            </button>
          </div>
        </div>

        {/* Minimal Bar Chart */}
        <div className="h-28 flex items-end justify-between gap-2 pt-3 px-2">
          {weeklyData.map((d) => (
            <div key={d.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
              <div
                className="w-full max-w-[28px] rounded-t-md transition-all duration-500 hover:brightness-110"
                style={{
                  height: `${d.height}%`,
                  backgroundColor: d.color
                }}
                title={`${d.day}: ${d.height} min`}
              />
              <span className="text-[10px] text-[#525266] font-medium">{d.day}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Subject Cards with Thin Line Icons */}
      <div className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#525266] px-1">
          Curriculum Learning Areas
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {subjects.map((subj, idx) => {
            const isSelected = subj.id === activeSubject?.id;
            const entrance = getTileEntrance(idx, '6', reducedMotion);

            return (
              <motion.button
                key={subj.id}
                type="button"
                {...entrance}
                {...tapAnim}
                onClick={() => {
                  sound.playClick();
                  onSelectSubject(subj.id);
                }}
                className={`p-3.5 rounded-[16px] bg-white border text-left transition-all cursor-pointer flex items-center justify-between shadow-xs ${
                  isSelected ? 'border-[#5B4FD1] ring-2 ring-[#5B4FD1]/20' : 'border-[#E1E1E6] hover:border-[#C9C9CF]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#F0F0F3] flex items-center justify-center text-[#5B4FD1]">
                    <SubjectIcon subject={subj.id} grade="6" size={18} />
                  </div>
                  <div>
                    <span className="text-sm font-bold text-[#161622] block truncate max-w-[160px]">
                      {language === 'sw' ? subj.title?.sw || subj.title?.en : subj.title?.en}
                    </span>
                    <span className="text-[11px] text-[#525266]">
                      {subj.strands?.length || 1} Strands
                    </span>
                  </div>
                </div>

                <span className="text-xs font-medium text-[#525266]">
                  {isSelected ? 'Active' : '➔'}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
