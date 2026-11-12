import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { StudentProfile } from '../../../types/cbe.js';
import { CurriculumSubject, CurriculumQuest } from '../../../data/curriculum/index.js';
import { KenyanAvatar } from '../../illustrations/KenyanAvatars.js';
import { SubjectIcon } from '../../illustrations/SubjectIcons.js';
import { useReducedMotionPreference } from '../../../utils/motion.js';
import { getTapAnimation, getTileEntrance, grade6Motion } from '../../../motion/motionPresets.js';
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
  const [activeBarIndex, setActiveBarIndex] = useState<number | null>(3); // Default hover Thursday

  // Grade 6 Chart Colors: var(--chart-1), var(--chart-2), var(--chart-3)
  const weeklyData = [
    { day: 'Mon', minutes: 35, height: 60, color: 'var(--chart-2)' },
    { day: 'Tue', minutes: 50, height: 85, color: 'var(--chart-1)' },
    { day: 'Wed', minutes: 25, height: 42, color: 'var(--chart-2)' },
    { day: 'Thu', minutes: 60, height: 100, color: 'var(--tile-4)' }, // High focus day
    { day: 'Fri', minutes: 40, height: 68, color: 'var(--chart-1)' },
    { day: 'Sat', minutes: 30, height: 50, color: 'var(--chart-3)' },
    { day: 'Sun', minutes: 38, height: 64, color: 'var(--chart-2)' },
  ];

  const monthlyData = [
    { day: 'W1', minutes: 180, height: 75, color: 'var(--chart-2)' },
    { day: 'W2', minutes: 240, height: 100, color: 'var(--chart-1)' },
    { day: 'W3', minutes: 210, height: 88, color: 'var(--tile-4)' },
    { day: 'W4', minutes: 160, height: 66, color: 'var(--chart-3)' },
  ];

  const currentChartData = chartView === 'weekly' ? weeklyData : monthlyData;

  // Grade 6 Subject Tile border mapping:
  // Tile 1-5 semantic tokens
  const subjectTileColors: Record<string, string> = {
    'kiswahili': 'var(--tile-4)', // Kiswahili teal identity locked
    'math': 'var(--tile-2)',
    'english': 'var(--tile-1)',
    'science': 'var(--tile-3)',
    'social': 'var(--tile-5)',
    'cre': 'var(--tile-1)',
    'ire': 'var(--tile-4)',
    'agriculture': 'var(--tile-2)',
    'creative-arts': 'var(--tile-1)',
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5 text-left py-2 px-3 sm:px-0">
      {/* 1. Deep Indigo Gradient Header with Habari, {name}, circular avatar, and small goal chip */}
      <motion.div
        {...grade6Motion.fadeSlide(reducedMotion)}
        className="p-5 rounded-[18px] text-white shadow-[0_4px_16px_rgba(22,22,34,0.12)] flex items-center justify-between relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, var(--primary-dark) 0%, var(--primary) 100%)',
          border: '1px solid rgba(255, 255, 255, 0.2)'
        }}
      >
        {/* Subtle geometric background overlay */}
        <div
          className="absolute inset-0 pointer-events-none opacity-10"
          style={{
            backgroundImage: 'radial-gradient(circle at 80% 20%, rgba(255, 255, 255, 0.25) 1px, transparent 1px)',
            backgroundSize: '16px 16px'
          }}
        />

        <div className="flex items-center gap-3.5 z-10">
          <div className="relative">
            <KenyanAvatar
              avatarId={student.avatar || (student as any).avatarId || 'mwangi'}
              size={48}
              grade="6"
              className="ring-2 ring-white/30"
            />
            <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-success border-2 border-primary-dark rounded-full" title="Online" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-white bg-secondary px-2 py-0.5 rounded-full tracking-wider uppercase shadow-xs">
                {language === 'sw' ? 'Gredi ya 6 • Msomi' : 'Grade 6 • Scholar'}
              </span>
              <span className="text-[11px] text-white/90 font-medium hidden sm:inline">
                {language === 'sw' ? 'Muhula wa 1' : 'Term 1 Dashboard'}
              </span>
            </div>
            <h1
              className="text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-0.5 font-display"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              {language === 'sw' ? `Habari, ${name}` : `Welcome back, ${name}`}
            </h1>
          </div>
        </div>

        {/* Small Goal / Streak Chip with dark text on white chip */}
        <div className="z-10 text-right">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-foreground shadow-xs text-xs font-bold">
            <span className="text-secondary">🔥</span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>{student.streakDays || 5}d Streak</span>
          </div>
          <span className="text-[10px] text-white/90 block mt-1 font-medium">
            Goal: 85% Met
          </span>
        </div>
      </motion.div>

      {/* 2. Hero "Continue: {lesson}" Card */}
      {nextQuest && (
        <motion.div
          {...grade6Motion.fadeSlide(reducedMotion)}
          className="p-5 rounded-[18px] bg-white border border-line shadow-[0_4px_16px_rgba(22,22,34,0.08)] space-y-4"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary bg-background px-2.5 py-1 rounded-md">
              <SubjectIcon subject={activeSubject?.id || 'math'} grade="6" size={15} />
              <span>{language === 'sw' ? activeSubject?.title?.sw || activeSubject?.title?.en : activeSubject?.title?.en}</span>
            </span>

            <span className="text-xs text-text-muted font-medium">
              Module 2 of 4 • In Progress
            </span>
          </div>

          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] uppercase tracking-wider font-bold text-text-muted block">
                {language === 'sw' ? 'Endelea na Somo' : 'Continue Learning'}
              </span>
              <h2
                className="text-lg sm:text-xl font-extrabold text-foreground leading-snug font-display"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                {language === 'sw' ? (nextQuest.title as any)?.sw || nextQuest.title : (nextQuest.title as any)?.en || nextQuest.title}
              </h2>
              <p className="text-xs text-text-muted leading-relaxed">
                Kenyan CBC Formative Assessment • Master strand concepts through guided practice
              </p>
            </div>

            {/* Circular Progress Ring */}
            <div className="shrink-0 relative w-12 h-12 flex items-center justify-center">
              <svg className="w-12 h-12 transform -rotate-90" viewBox="0 0 36 36">
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="var(--surface)"
                  strokeWidth="3.5"
                />
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth="3.5"
                  strokeDasharray="65, 100"
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-[11px] font-black text-foreground" style={{ fontVariantNumeric: 'tabular-nums' }}>
                65%
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onStartQuest(nextQuest.id);
            }}
            className="w-full py-3.5 px-6 rounded-[14px] bg-primary hover:bg-primary-dark active:bg-primary-dark text-white font-bold text-sm shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2 min-h-[48px]"
          >
            <span>{language === 'sw' ? 'Endelea na Shughuli' : 'Resume Quest'}</span>
            <span className="text-base">➔</span>
          </button>
        </motion.div>
      )}

      {/* 3. Three Metric Stat Tiles (Lessons, Hours, Streak) with 4px Colored Top Edge */}
      <div className="grid grid-cols-3 gap-3">
        {/* Stat 1: Lessons Completed */}
        <div className="p-3.5 rounded-[16px] bg-white border border-line shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-primary" />
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-semibold text-text-muted">Lessons</span>
            <span className="w-5 h-5 rounded-md bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold">
              📚
            </span>
          </div>
          <span
            className="text-xl font-extrabold text-foreground block tracking-tight"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {student.completedMissionIds?.length || 14}
          </span>
          <span className="text-[10px] text-success font-semibold mt-1 block flex items-center gap-0.5">
            <span>↑</span> 4 this week
          </span>
        </div>

        {/* Stat 2: Study Hours */}
        <div className="p-3.5 rounded-[16px] bg-white border border-line shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-secondary" />
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-semibold text-text-muted">Hours</span>
            <span className="w-5 h-5 rounded-md bg-secondary/10 text-secondary flex items-center justify-center text-[10px] font-bold">
              ⏱️
            </span>
          </div>
          <span
            className="text-xl font-extrabold text-foreground block tracking-tight"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            3.8h
          </span>
          <span className="text-[10px] text-text-muted font-medium mt-1 block">
            Avg 35m/day
          </span>
        </div>

        {/* Stat 3: Streak */}
        <div className="p-3.5 rounded-[16px] bg-white border border-line shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-reward" />
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-semibold text-text-muted">Streak</span>
            <span className="w-5 h-5 rounded-md bg-reward/15 text-foreground flex items-center justify-center text-[10px] font-bold">
              🔥
            </span>
          </div>
          <span
            className="text-xl font-extrabold text-foreground block tracking-tight"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {student.streakDays || 5} Days
          </span>
          <span className="text-[10px] text-success font-semibold mt-1 block">
            Active Status
          </span>
        </div>
      </div>

      {/* 4. Weekly Progress Bar Chart Card (Grade 6 Chart Colors) */}
      <div className="p-5 rounded-[18px] bg-white border border-line shadow-[0_4px_16px_rgba(22,22,34,0.06)] space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-foreground font-display" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              {language === 'sw' ? 'Mwenendo wa Masomo' : 'Study Velocity'}
            </h3>
            <p className="text-xs text-text-muted">Minutes practiced per day • CBC Target 45m</p>
          </div>

          <div className="flex items-center bg-surface p-0.5 rounded-lg text-[11px] font-semibold text-text-muted">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setChartView('weekly');
              }}
              className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                chartView === 'weekly' ? 'bg-white text-foreground shadow-xs font-bold' : 'hover:text-foreground'
              }`}
            >
              Weekly
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setChartView('monthly');
              }}
              className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                chartView === 'monthly' ? 'bg-white text-foreground shadow-xs font-bold' : 'hover:text-foreground'
              }`}
            >
              Monthly
            </button>
          </div>
        </div>

        {/* Bar Chart Container with Interactive Animated Tooltip */}
        <div className="relative pt-8 pb-1">
          {/* Animated Tooltip */}
          <AnimatePresence>
            {activeBarIndex !== null && currentChartData[activeBarIndex] && (
              <motion.div
                key={`tooltip-${activeBarIndex}`}
                initial={{ opacity: 0, y: 4, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.15 }}
                className="absolute top-0 px-2.5 py-1 rounded-md bg-foreground text-white text-[11px] font-bold shadow-md pointer-events-none z-10 flex items-center gap-1.5"
                style={{
                  left: `${((activeBarIndex + 0.5) / currentChartData.length) * 100}%`,
                  transform: 'translateX(-50%)'
                }}
              >
                <span>{currentChartData[activeBarIndex].day}:</span>
                <span className="text-chart-1-dark" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {currentChartData[activeBarIndex].minutes} min
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Minimal Clean Bars */}
          <div className="h-28 flex items-end justify-between gap-2.5 px-2">
            {currentChartData.map((d, idx) => {
              const isActive = activeBarIndex === idx;

              return (
                <div
                  key={d.day}
                  onMouseEnter={() => setActiveBarIndex(idx)}
                  onClick={() => setActiveBarIndex(idx)}
                  className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer group"
                >
                  <div
                    className={`w-full max-w-[28px] rounded-t-md transition-all duration-300 relative ${
                      isActive ? 'brightness-110 ring-2 ring-primary/30' : 'hover:brightness-105'
                    }`}
                    style={{
                      height: `${d.height}%`,
                      backgroundColor: d.color
                    }}
                  />
                  <span
                    className={`text-[10px] font-medium transition-colors ${
                      isActive ? 'text-foreground font-bold' : 'text-text-muted'
                    }`}
                  >
                    {d.day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart Legend / Color Breakdown */}
        <div className="flex items-center justify-center gap-4 pt-1 border-t border-line/60 text-[10px] text-text-muted font-medium">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-chart-2" />
            <span>Core Subjects</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
            <span>STEM / Practice</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-tile-4" />
            <span>Kiswahili</span>
          </div>
        </div>
      </div>

      {/* 5. Subject Cards in 2-Column Grid with Thin Line Icons & Tile Color Edge */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
            {language === 'sw' ? 'Maeneo ya Kujifunzia ya CBC' : 'Curriculum Learning Areas'}
          </h3>
          <span className="text-[11px] text-text-muted font-medium">
            {subjects.length} Subjects
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {subjects.map((subj, idx) => {
            const isSelected = subj.id === activeSubject?.id;
            const entrance = getTileEntrance(idx, '6', reducedMotion);
            const edgeColor = subjectTileColors[subj.id] || 'var(--tile-1)';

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
                className={`p-3.5 rounded-[16px] bg-white border text-left transition-all cursor-pointer flex items-center justify-between shadow-xs relative overflow-hidden group min-h-[58px] ${
                  isSelected
                    ? 'border-primary ring-2 ring-primary/20'
                    : 'border-line hover:border-chart-3'
                }`}
              >
                {/* 4px Colored Left Edge */}
                <div
                  className="absolute left-0 top-0 bottom-0 w-1"
                  style={{ backgroundColor: edgeColor }}
                />

                <div className="flex items-center gap-3 pl-1.5">
                  <div className="w-9 h-9 rounded-xl bg-surface/50 flex items-center justify-center text-primary shrink-0">
                    <SubjectIcon subject={subj.id} grade="6" size={18} />
                  </div>
                  <div>
                    <span className="text-sm font-bold text-foreground block truncate max-w-[160px]">
                      {language === 'sw' ? subj.title?.sw || subj.title?.en : subj.title?.en}
                    </span>
                    <span className="text-[11px] text-text-muted block">
                      {subj.strands?.length || 1} Strands • Active
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className={`text-xs font-semibold ${isSelected ? 'text-primary' : 'text-text-muted'}`}>
                    {isSelected ? 'Active' : '➔'}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
