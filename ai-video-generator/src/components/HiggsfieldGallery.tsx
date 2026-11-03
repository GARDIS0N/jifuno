'use client';

import React, { useState } from 'react';
import {
  Film,
  Sparkles,
  Info,
  Clock,
  Download,
  RotateCcw,
  Trash2,
  Maximize2,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Layers,
  X,
} from 'lucide-react';
import { VideoGenerationJob } from '@/types/video';

interface HiggsfieldGalleryProps {
  jobs: VideoGenerationJob[];
  activeJob: VideoGenerationJob | null;
  onSelectJob: (job: VideoGenerationJob) => void;
  onRemixJob: (job: VideoGenerationJob) => void;
  onDeleteJob: (jobId: string) => void;
  onClearAll: () => void;
}

type FilterType = 'all' | 'completed' | 'active' | 'zerogpu' | 'demo';

export const HiggsfieldGallery: React.FC<HiggsfieldGalleryProps> = ({
  jobs,
  activeJob,
  onSelectJob,
  onRemixJob,
  onDeleteJob,
  onClearAll,
}) => {
  const [filter, setFilter] = useState<FilterType>('all');
  const [hoveredJobId, setHoveredJobId] = useState<string | null>(null);

  // Combine activeJob with saved history if activeJob is not already in list
  const allJobsMap = new Map<string, VideoGenerationJob>();
  if (activeJob) {
    allJobsMap.set(activeJob.id, activeJob);
  }
  for (const j of jobs) {
    if (!allJobsMap.has(j.id) || activeJob?.id !== j.id) {
      allJobsMap.set(j.id, j);
    }
  }
  const combinedJobs = Array.from(allJobsMap.values());

  const filteredJobs = combinedJobs.filter((j) => {
    if (filter === 'completed') return j.status === 'completed';
    if (filter === 'active') return j.status === 'queued' || j.status === 'processing';
    if (filter === 'zerogpu') return !j.isDemo;
    if (filter === 'demo') return j.isDemo;
    return true;
  });

  const getAspectClass = (ratio: string) => {
    switch (ratio) {
      case '9:16':
        return 'aspect-[9/16]';
      case '1:1':
        return 'aspect-square';
      case '16:9':
      default:
        return 'aspect-video';
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-4">
      {/* Gallery Header & Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <Film className="w-4 h-4 text-indigo-400" />
          <h2 className="text-sm font-bold text-slate-100 tracking-tight">Studio Gallery & Run Feed</h2>
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-mono">
            {combinedJobs.length}
          </span>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center flex-wrap gap-1.5 text-xs">
          {[
            { id: 'all', label: 'All Runs' },
            { id: 'completed', label: 'Completed' },
            { id: 'active', label: 'Generating' },
            { id: 'zerogpu', label: 'ZeroGPU AI' },
            { id: 'demo', label: 'Demo' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id as FilterType)}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                filter === f.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {f.label}
            </button>
          ))}

          {combinedJobs.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="ml-2 text-slate-500 hover:text-rose-400 p-1 text-[11px] flex items-center gap-1 transition"
              title="Clear generation history"
            >
              <Trash2 className="w-3 h-3" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {filteredJobs.length === 0 && (
        <div className="rounded-2xl bg-[#0D111A]/60 border border-slate-800/80 p-12 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-950/40 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Film className="w-7 h-7" />
          </div>
          <h3 className="text-base font-semibold text-slate-200">No Video Generations Found</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
            Choose an inspiration preset above or enter your own text prompt, then click{' '}
            <span className="text-indigo-400 font-medium">Generate Video</span> to start rendering.
          </p>
        </div>
      )}

      {/* Generation Feed Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredJobs.map((job) => {
          const isActive = job.status === 'queued' || job.status === 'processing';
          const isCompleted = job.status === 'completed' && Boolean(job.videoUrl);
          const isFailed = job.status === 'failed';
          const isHovered = hoveredJobId === job.id;

          return (
            <div
              key={job.id}
              onMouseEnter={() => setHoveredJobId(job.id)}
              onMouseLeave={() => setHoveredJobId(null)}
              className={`group relative rounded-2xl bg-[#0D111A] border transition-all duration-200 overflow-hidden flex flex-col justify-between shadow-lg ${
                isActive
                  ? 'border-indigo-500/70 ring-1 ring-indigo-500/30'
                  : 'border-slate-800/80 hover:border-slate-700'
              }`}
            >
              {/* Media Preview Stage */}
              <div
                onClick={() => onSelectJob(job)}
                className={`relative w-full bg-[#070A10] flex items-center justify-center cursor-pointer overflow-hidden ${getAspectClass(
                  job.aspectRatio
                )}`}
              >
                {/* State A: In-Progress Active Synthesis */}
                {isActive && (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3 bg-gradient-to-b from-indigo-950/20 to-[#070A10]">
                    <div className="relative w-12 h-12 flex items-center justify-center">
                      <div className="absolute inset-0 rounded-full border-2 border-indigo-500/20 animate-ping" />
                      <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                    </div>

                    <div>
                      <span className="text-[11px] font-bold text-indigo-300 uppercase tracking-wider block">
                        {job.status === 'queued' ? 'Queued in Compute Pool' : 'Synthesizing Motion'}
                      </span>
                      <span className="text-xs text-slate-300 font-medium block mt-1">
                        {job.sceneStage || 'Rendering video frames...'}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full max-w-xs space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                        <span>Progress</span>
                        <span className="text-indigo-400 font-semibold">{job.progress}%</span>
                      </div>
                      <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-indigo-500 to-cyan-400 h-1.5 rounded-full transition-all duration-300 ease-out"
                          style={{ width: `${Math.max(5, job.progress)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* State B: Completed Video */}
                {isCompleted && (
                  <div className="relative w-full h-full flex items-center justify-center bg-black">
                    <video
                      src={job.videoUrl}
                      muted
                      loop
                      playsInline
                      autoPlay={isHovered}
                      className="w-full h-full object-contain"
                    />

                    {/* Overlay Play / Lightbox Hint Button */}
                    <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <div className="w-11 h-11 rounded-full bg-indigo-600/90 text-white flex items-center justify-center shadow-lg transform scale-90 group-hover:scale-100 transition">
                        <Maximize2 className="w-5 h-5" />
                      </div>
                    </div>
                  </div>
                )}

                {/* State C: Failed */}
                {isFailed && (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-2 bg-rose-950/10">
                    <AlertTriangle className="w-8 h-8 text-rose-400" />
                    <span className="text-xs font-semibold text-rose-300">Generation Failed</span>
                    <p className="text-[11px] text-rose-200/80 line-clamp-2 px-2">
                      {job.error?.message || 'Error executing inference model.'}
                    </p>
                  </div>
                )}

                {/* Top Badges Overlay */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                  <div className="flex items-center gap-1.5">
                    {job.isDemo ? (
                      <span className="text-[9px] px-2 py-0.5 rounded-md font-bold tracking-wider uppercase bg-amber-950/90 border border-amber-600/50 text-amber-300 backdrop-blur-md flex items-center gap-1">
                        <Info className="w-2.5 h-2.5" />
                        Simulated Demo
                      </span>
                    ) : (
                      <span className="text-[9px] px-2 py-0.5 rounded-md font-bold tracking-wider uppercase bg-cyan-950/90 border border-cyan-600/50 text-cyan-300 backdrop-blur-md flex items-center gap-1">
                        <Sparkles className="w-2.5 h-2.5" />
                        ZeroGPU AI
                      </span>
                    )}

                    {job.scenesCount && job.scenesCount > 1 && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-950/90 border border-indigo-700/50 text-indigo-300 backdrop-blur-md flex items-center gap-0.5">
                        <Layers className="w-2.5 h-2.5" />
                        {job.scenesCount} Scenes
                      </span>
                    )}
                  </div>

                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/80 text-slate-300 font-mono backdrop-blur-md">
                    {job.aspectRatio} • {job.duration}s
                  </span>
                </div>
              </div>

              {/* Card Bottom Meta & Actions */}
              <div className="p-3.5 space-y-2.5 bg-[#0D111A]">
                {/* Prompt preview */}
                <p
                  onClick={() => onSelectJob(job)}
                  className="text-xs text-slate-200 font-medium line-clamp-2 hover:text-white cursor-pointer transition leading-relaxed"
                  title={job.prompt}
                >
                  {job.prompt}
                </p>

                {/* Model & Timestamp */}
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-800/60">
                  <span className="truncate max-w-[170px]" title={job.model}>
                    {job.model}
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    <Clock className="w-2.5 h-2.5" />
                    {new Date(job.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {/* Action Bar */}
                <div className="flex items-center justify-between pt-1 gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onRemixJob(job)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 hover:text-white text-slate-300 text-xs font-medium transition flex items-center gap-1"
                      title="Reuse prompt and generation settings"
                    >
                      <RotateCcw className="w-3 h-3 text-indigo-400" />
                      <span>Remix</span>
                    </button>

                    {isCompleted && (
                      <a
                        href={job.videoUrl}
                        download={`apex-motion-${job.id}.mp4`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 hover:text-white text-slate-300 text-xs font-medium transition flex items-center gap-1"
                        title="Download MP4 file"
                      >
                        <Download className="w-3 h-3 text-cyan-400" />
                        <span>MP4</span>
                      </a>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteJob(job.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-900 transition"
                    title="Delete generation card"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
