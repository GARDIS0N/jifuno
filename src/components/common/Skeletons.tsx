import React from 'react';
import { useReducedMotionPreference } from '../../utils/motion.js';

interface ShimmerProps {
  className?: string;
  children?: React.ReactNode;
}

/**
 * GPU-accelerated Shimmer element.
 * Uses CSS transform-only translation for smooth 60fps on budget Android devices.
 * Collapses to subtle static pulse when reduced motion is preferred.
 */
export const Shimmer: React.FC<ShimmerProps> = ({ className = '', children }) => {
  const reducedMotion = useReducedMotionPreference();

  return (
    <div
      className={`relative overflow-hidden bg-[var(--surface,#1e293b)] rounded-xl ${className}`}
      style={{ willChange: 'transform' }}
    >
      {!reducedMotion && (
        <div
          className="absolute inset-0 -translate-x-full animate-[shimmer_1.8s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent"
          style={{ willChange: 'transform' }}
        />
      )}
      {children}
    </div>
  );
};

/**
 * Home View Skeleton — matches the grade dashboard layout with zero layout shift.
 */
export const HomeSkeleton: React.FC<{ grade?: string }> = ({ grade = '3' }) => {
  const isG3 = grade === '3';
  const isG4 = grade === '4';

  if (isG4) {
    return (
      <div className="w-full max-w-2xl mx-auto p-4 space-y-4 select-none" role="status" aria-label="Loading Grade 4 story world...">
        {/* Grade 4 Top Navy HUD Banner */}
        <div className="flex items-center justify-between p-5 rounded-[20px] bg-gradient-to-br from-[#12206B] via-[#1A2B77] to-[#1F6FD6] border border-[#3A4A9A] shadow-card">
          <div className="flex items-center gap-3">
            <Shimmer className="w-12 h-12 rounded-full" />
            <div className="space-y-2">
              <Shimmer className="w-24 h-4 rounded-full" />
              <Shimmer className="w-36 h-6 rounded-full" />
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Shimmer className="w-20 h-9 rounded-full" />
            <Shimmer className="w-24 h-7 rounded-full" />
          </div>
        </div>

        {/* Grade 4 Hero Quest Card Skeleton */}
        <div className="p-5 pt-8 rounded-[20px] bg-card border border-line space-y-4 relative overflow-hidden shadow-card">
          <div className="space-y-2 max-w-[70%]">
            <Shimmer className="w-28 h-4 rounded-full" />
            <Shimmer className="w-48 h-7 rounded-full" />
            <Shimmer className="w-32 h-4 rounded-full" />
          </div>
          <Shimmer className="w-full h-14 rounded-[16px] mt-4" />
        </div>

        {/* Grade 4 Subjects 2-column Grid Skeleton */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between px-1">
            <Shimmer className="w-28 h-5 rounded-full" />
            <Shimmer className="w-20 h-4 rounded-full" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div
                key={i}
                className="flex flex-col justify-between p-4 rounded-[20px] bg-card border border-line min-h-[144px] shadow-card"
              >
                <Shimmer className="w-full h-24 rounded-[16px]" />
                <Shimmer className="w-24 h-5 rounded-full mt-4" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (isG3) {
    return (
      <div className="w-full max-w-2xl mx-auto p-4 space-y-4 select-none" role="status" aria-label="Loading Grade 3 playground...">
        {/* Grade 3 Top HUD Skeleton */}
        <div className="flex items-center justify-between p-4 sm:p-5 rounded-[28px] bg-[var(--card)] border border-[var(--border)]">
          <div className="flex items-center gap-3">
            <Shimmer className="w-12 h-12 rounded-full" />
            <div className="space-y-2">
              <Shimmer className="w-24 h-4 rounded-full" />
              <Shimmer className="w-36 h-6 rounded-full" />
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Shimmer className="w-20 h-9 rounded-full" />
            <Shimmer className="w-24 h-7 rounded-full" />
          </div>
        </div>

        {/* Grade 3 Hero Quest Skeleton */}
        <div className="p-5 pt-8 rounded-[28px] bg-[var(--card)] border border-[var(--border)] space-y-4 relative overflow-hidden">
          <div className="space-y-2 max-w-[70%]">
            <Shimmer className="w-28 h-4 rounded-full" />
            <Shimmer className="w-48 h-7 rounded-full" />
            <Shimmer className="w-32 h-4 rounded-full" />
          </div>
          <Shimmer className="w-full h-14 rounded-full mt-4" />
        </div>

        {/* Grade 3 Subjects 2-column Grid Skeleton */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between px-1">
            <Shimmer className="w-28 h-5 rounded-full" />
            <Shimmer className="w-20 h-4 rounded-full" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map(i => (
              <div
                key={i}
                className="flex flex-col justify-between p-4 rounded-[26px] bg-[var(--card)] border border-[var(--border)] min-h-[124px] sm:min-h-[144px]"
              >
                <Shimmer className="w-11 h-11 rounded-2xl" />
                <Shimmer className="w-24 h-5 rounded-full mt-4" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto p-4 space-y-4 select-none" role="status" aria-label="Loading content...">
      {/* Top HUD Skeleton */}
      <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
        <div className="flex items-center gap-2">
          <Shimmer className="w-10 h-10 rounded-full" />
          <div className="space-y-1.5">
            <Shimmer className="w-20 h-3.5 rounded" />
            <Shimmer className="w-14 h-2.5 rounded" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Shimmer className="w-14 h-8 rounded-xl" />
          <Shimmer className="w-14 h-8 rounded-xl" />
        </div>
      </div>

      {/* Hero / Mascot Banner Skeleton */}
      <div className="p-5 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-2 flex-1">
            <Shimmer className="w-28 h-4 rounded" />
            <Shimmer className="w-44 h-6 rounded" />
            <Shimmer className="w-36 h-3 rounded" />
          </div>
          <Shimmer className="w-16 h-16 rounded-2xl" />
        </div>
        <Shimmer className="w-full h-3 rounded-full mt-2" />
      </div>

      {/* Subject Tiles Grid Skeleton */}
      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between px-1">
          <Shimmer className="w-24 h-4 rounded" />
          <Shimmer className="w-16 h-3 rounded" />
        </div>
        {[1, 2, 3, 4].map(i => (
          <div
            key={i}
            className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80"
          >
            <div className="flex items-center gap-3">
              <Shimmer className="w-10 h-10 rounded-xl" />
              <div className="space-y-1.5">
                <Shimmer className="w-28 h-4 rounded" />
                <Shimmer className="w-36 h-3 rounded" />
              </div>
            </div>
            <Shimmer className="w-12 h-6 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Quiz / Question Modal Skeleton — matches DuolingoLessonModal dimensions exactly.
 */
export const QuizSkeleton: React.FC<{ grade?: string }> = ({ grade = '3' }) => {
  const isG3 = grade === '3';
  const isG4 = grade === '4';

  if (isG4) {
    return (
      <div className="w-full max-w-lg mx-auto min-h-screen flex flex-col justify-between p-4 select-none" role="status" aria-label="Loading Grade 4 question...">
        {/* Grade 4 Header with progress and hearts */}
        <div className="flex items-center justify-between gap-3 pt-2 pb-4">
          <Shimmer className="w-10 h-10 rounded-full" />
          <Shimmer className="flex-1 h-3 rounded-full" />
          <Shimmer className="w-16 h-10 rounded-[14px]" />
        </div>

        {/* Grade 4 Question Card Skeleton */}
        <div className="flex-1 flex flex-col justify-center space-y-5 my-4">
          <div className="p-6 rounded-[20px] bg-card border border-line space-y-3 shadow-card">
            <Shimmer className="w-24 h-4 rounded-full" />
            <Shimmer className="w-full h-7 rounded-full" />
            <Shimmer className="w-4/5 h-7 rounded-full" />
          </div>

          {/* 4 Option Buttons */}
          <div className="space-y-3">
            {[1, 2, 3, 4].map(opt => (
              <div
                key={opt}
                className="w-full min-h-[58px] p-4 rounded-[16px] bg-card border border-line flex items-center justify-between shadow-xs"
              >
                <Shimmer className="w-48 h-5 rounded-full" />
                <Shimmer className="w-6 h-6 rounded-full" />
              </div>
            ))}
          </div>
        </div>

        {/* Grade 4 Bottom Action Bar */}
        <div className="pt-3 pb-4 border-t border-line">
          <Shimmer className="w-full min-h-[56px] rounded-[16px]" />
        </div>
      </div>
    );
  }

  if (isG3) {
    return (
      <div className="w-full max-w-lg mx-auto min-h-screen flex flex-col justify-between p-4 select-none" role="status" aria-label="Loading Grade 3 question...">
        {/* Grade 3 Header with progress and hearts */}
        <div className="flex items-center justify-between gap-3 pt-2 pb-4">
          <Shimmer className="w-10 h-10 rounded-full" />
          <Shimmer className="flex-1 h-3.5 rounded-full" />
          <Shimmer className="w-16 h-10 rounded-full" />
        </div>

        {/* Grade 3 Question Card Skeleton */}
        <div className="flex-1 flex flex-col justify-center space-y-5 my-4">
          <div className="p-6 rounded-[28px] bg-[var(--card)] border border-[var(--border)] space-y-3">
            <Shimmer className="w-24 h-4 rounded-full" />
            <Shimmer className="w-full h-7 rounded-full" />
            <Shimmer className="w-4/5 h-7 rounded-full" />
          </div>

          {/* 4 Chunky Option Buttons */}
          <div className="space-y-3">
            {[1, 2, 3, 4].map(opt => (
              <div
                key={opt}
                className="w-full min-h-[58px] p-4 rounded-[26px] bg-[var(--card)] border border-[var(--border)] flex items-center justify-between"
              >
                <Shimmer className="w-48 h-5 rounded-full" />
                <Shimmer className="w-6 h-6 rounded-full" />
              </div>
            ))}
          </div>
        </div>

        {/* Grade 3 Bottom Action Bar */}
        <div className="pt-3 pb-4 border-t border-[var(--border)]">
          <Shimmer className="w-full min-h-[56px] rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-lg mx-auto min-h-screen flex flex-col justify-between p-4 select-none" role="status" aria-label="Loading question...">
      {/* Header with progress and hearts */}
      <div className="flex items-center justify-between gap-3 pt-2 pb-4">
        <Shimmer className="w-10 h-10 rounded-2xl" />
        <Shimmer className="flex-1 h-3 rounded-full" />
        <Shimmer className="w-16 h-10 rounded-2xl" />
      </div>

      {/* Question Card Skeleton */}
      <div className="flex-1 flex flex-col justify-center space-y-5 my-4">
        <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3">
          <Shimmer className="w-24 h-3.5 rounded" />
          <Shimmer className="w-full h-6 rounded" />
          <Shimmer className="w-4/5 h-6 rounded" />
        </div>

        {/* 4 Option Buttons */}
        <div className="space-y-3">
          {[1, 2, 3, 4].map(opt => (
            <div
              key={opt}
              className="w-full min-h-[58px] p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between"
            >
              <Shimmer className="w-48 h-4 rounded" />
              <Shimmer className="w-5 h-5 rounded-full" />
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="pt-3 pb-4 border-t border-slate-900">
        <Shimmer className="w-full min-h-[56px] rounded-2xl" />
      </div>
    </div>
  );
};

/**
 * Learning Path / Quest Map Skeleton.
 */
export const LearningPathSkeleton: React.FC = () => {
  return (
    <div className="w-full max-w-md mx-auto p-4 space-y-6 select-none" role="status" aria-label="Loading quests...">
      <div className="flex justify-between items-center px-2">
        <Shimmer className="w-32 h-5 rounded" />
        <Shimmer className="w-20 h-4 rounded" />
      </div>

      {/* Winding nodes */}
      <div className="flex flex-col items-center space-y-7 py-4">
        {[0, 1, 2, 3, 4].map(n => {
          const offsets = ['translate-x-0', 'translate-x-12', 'translate-x-0', '-translate-x-12', 'translate-x-0'];
          return (
            <div key={n} className={`flex flex-col items-center space-y-2 ${offsets[n]}`}>
              <Shimmer className="w-16 h-16 rounded-full border-4 border-slate-800 shadow-md" />
              <Shimmer className="w-20 h-3 rounded" />
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Progress & Report Skeleton.
 */
export const ProgressSkeleton: React.FC = () => {
  return (
    <div className="w-full max-w-md mx-auto p-4 space-y-4 select-none" role="status" aria-label="Loading reports...">
      <div className="space-y-1">
        <Shimmer className="w-32 h-6 rounded" />
        <Shimmer className="w-48 h-3.5 rounded" />
      </div>

      {/* 3 Metric Tiles */}
      <div className="grid grid-cols-3 gap-2.5">
        {[1, 2, 3].map(i => (
          <div key={i} className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
            <Shimmer className="w-6 h-6 rounded-lg" />
            <Shimmer className="w-12 h-5 rounded" />
            <Shimmer className="w-16 h-3 rounded" />
          </div>
        ))}
      </div>

      {/* Strand Masteries */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
        <Shimmer className="w-36 h-4 rounded" />
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="space-y-1.5 pt-1">
            <div className="flex justify-between">
              <Shimmer className="w-28 h-3 rounded" />
              <Shimmer className="w-10 h-3 rounded" />
            </div>
            <Shimmer className="w-full h-2.5 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Leaderboard Skeleton.
 */
export const LeaderboardSkeleton: React.FC = () => {
  return (
    <div className="w-full max-w-md mx-auto p-4 space-y-4 select-none" role="status" aria-label="Loading leaderboard...">
      <div className="text-center space-y-1 pb-2">
        <Shimmer className="w-36 h-6 rounded mx-auto" />
        <Shimmer className="w-48 h-3 rounded mx-auto" />
      </div>

      {/* Podium */}
      <div className="flex items-end justify-center gap-3 pt-4 pb-2">
        <div className="flex flex-col items-center space-y-2">
          <Shimmer className="w-12 h-12 rounded-full" />
          <Shimmer className="w-20 h-20 rounded-2xl" />
        </div>
        <div className="flex flex-col items-center space-y-2">
          <Shimmer className="w-14 h-14 rounded-full" />
          <Shimmer className="w-24 h-28 rounded-2xl" />
        </div>
        <div className="flex flex-col items-center space-y-2">
          <Shimmer className="w-12 h-12 rounded-full" />
          <Shimmer className="w-20 h-16 rounded-2xl" />
        </div>
      </div>

      {/* Ranked rows */}
      <div className="space-y-2">
        {[4, 5, 6, 7].map(r => (
          <div key={r} className="flex items-center justify-between p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
            <div className="flex items-center gap-3">
              <Shimmer className="w-5 h-4 rounded" />
              <Shimmer className="w-9 h-9 rounded-full" />
              <Shimmer className="w-24 h-4 rounded" />
            </div>
            <Shimmer className="w-12 h-4 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Parent Dashboard Skeleton.
 */
export const ParentDashboardSkeleton: React.FC = () => {
  return (
    <div className="w-full max-w-2xl mx-auto p-4 sm:p-6 space-y-5 select-none" role="status" aria-label="Loading guardian overview...">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-800">
        <div className="space-y-1">
          <Shimmer className="w-44 h-6 rounded" />
          <Shimmer className="w-60 h-3 rounded" />
        </div>
        <Shimmer className="w-24 h-9 rounded-xl" />
      </div>

      {/* Children Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[1, 2].map(c => (
          <div key={c} className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="flex items-center gap-3">
              <Shimmer className="w-12 h-12 rounded-full" />
              <div className="space-y-1.5 flex-1">
                <Shimmer className="w-28 h-4 rounded" />
                <Shimmer className="w-20 h-3 rounded" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <Shimmer className="h-12 rounded-xl" />
              <Shimmer className="h-12 rounded-xl" />
              <Shimmer className="h-12 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Admin Dashboard Skeleton.
 */
export const AdminDashboardSkeleton: React.FC = () => {
  return (
    <div className="w-full max-w-5xl mx-auto p-4 sm:p-6 space-y-6 select-none" role="status" aria-label="Loading administrator dashboard...">
      <div className="flex items-center justify-between">
        <Shimmer className="w-48 h-7 rounded" />
        <Shimmer className="w-32 h-9 rounded-xl" />
      </div>

      {/* Stat Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map(s => (
          <div key={s} className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
            <Shimmer className="w-20 h-3 rounded" />
            <Shimmer className="w-14 h-6 rounded" />
          </div>
        ))}
      </div>

      {/* Data Table rows */}
      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
        <div className="flex justify-between items-center pb-2">
          <Shimmer className="w-36 h-4 rounded" />
          <Shimmer className="w-24 h-8 rounded-lg" />
        </div>
        {[1, 2, 3, 4, 5].map(row => (
          <Shimmer key={row} className="w-full h-10 rounded-xl" />
        ))}
      </div>
    </div>
  );
};
