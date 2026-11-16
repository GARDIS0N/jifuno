import React from 'react';

export const HomeSkeleton: React.FC = () => {
  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 animate-pulse p-4" aria-busy="true" aria-label="Loading home view">
      {/* Top Status Bar Skeleton */}
      <div className="h-20 bg-slate-900/80 border border-slate-800 rounded-3xl p-4 flex items-center justify-between" />

      {/* Hero Quest Card Skeleton */}
      <div className="h-56 bg-slate-900/60 border border-slate-800 rounded-3xl p-6" />

      {/* Tabs Skeleton */}
      <div className="flex gap-3">
        <div className="h-10 w-28 bg-slate-800/80 rounded-xl" />
        <div className="h-10 w-36 bg-slate-800/80 rounded-xl" />
        <div className="h-10 w-32 bg-slate-800/80 rounded-xl" />
      </div>

      {/* Grid Content Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="h-44 bg-slate-900/60 border border-slate-800 rounded-2xl" />
        <div className="h-44 bg-slate-900/60 border border-slate-800 rounded-2xl" />
      </div>
    </div>
  );
};

export const QuizSkeleton: React.FC = () => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-slate-100 animate-pulse overflow-hidden p-6" aria-busy="true" aria-label="Loading quiz">
      {/* Top bar */}
      <div className="h-14 bg-slate-900/80 border-b border-slate-800 rounded-2xl mb-8 flex items-center justify-between px-6" />

      {/* Question container */}
      <div className="max-w-3xl w-full mx-auto flex-1 flex flex-col justify-center space-y-6">
        <div className="h-8 bg-slate-800/70 rounded-xl w-3/4 mx-auto" />
        <div className="h-40 bg-slate-900/80 border border-slate-800 rounded-3xl p-6" />

        {/* Options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
          <div className="h-16 bg-slate-900/90 border border-slate-800 rounded-2xl" />
          <div className="h-16 bg-slate-900/90 border border-slate-800 rounded-2xl" />
          <div className="h-16 bg-slate-900/90 border border-slate-800 rounded-2xl" />
          <div className="h-16 bg-slate-900/90 border border-slate-800 rounded-2xl" />
        </div>
      </div>

      {/* Bottom action bar */}
      <div className="h-20 bg-slate-900/80 border-t border-slate-800 rounded-2xl mt-auto" />
    </div>
  );
};

export const ParentDashboardSkeleton: React.FC = () => {
  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 animate-pulse p-4" aria-busy="true" aria-label="Loading parent dashboard">
      {/* Header */}
      <div className="h-24 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 flex items-center justify-between" />

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="h-32 bg-slate-900/70 border border-slate-800 rounded-2xl" />
        <div className="h-32 bg-slate-900/70 border border-slate-800 rounded-2xl" />
        <div className="h-32 bg-slate-900/70 border border-slate-800 rounded-2xl" />
      </div>

      {/* Detailed charts / activity section */}
      <div className="h-64 bg-slate-900/60 border border-slate-800 rounded-3xl p-6" />
    </div>
  );
};

export const AdminDashboardSkeleton: React.FC = () => {
  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 animate-pulse p-4" aria-busy="true" aria-label="Loading admin dashboard">
      {/* Top nav */}
      <div className="h-16 bg-slate-900 border border-slate-800 rounded-2xl flex items-center px-6" />

      {/* Metric Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="h-28 bg-slate-900/80 border border-slate-800 rounded-2xl" />
        <div className="h-28 bg-slate-900/80 border border-slate-800 rounded-2xl" />
        <div className="h-28 bg-slate-900/80 border border-slate-800 rounded-2xl" />
        <div className="h-28 bg-slate-900/80 border border-slate-800 rounded-2xl" />
      </div>

      {/* Data tables / management view */}
      <div className="h-96 bg-slate-900/60 border border-slate-800 rounded-3xl p-6" />
    </div>
  );
};
