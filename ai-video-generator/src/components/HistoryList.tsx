'use client';

import React from 'react';
import { History, Trash2, Film, Clock, Sparkles, Info, X } from 'lucide-react';
import { VideoGenerationJob } from '@/types/video';

interface HistoryListProps {
  history: VideoGenerationJob[];
  selectedJobId?: string;
  onSelectJob: (job: VideoGenerationJob) => void;
  onClearHistory: () => void;
  onDeleteItem?: (jobId: string) => void;
}

export const HistoryList: React.FC<HistoryListProps> = ({
  history,
  selectedJobId,
  onSelectJob,
  onClearHistory,
  onDeleteItem,
}) => {
  if (history.length === 0) {
    return (
      <div className="bg-[#11141D] border border-slate-800/80 rounded-2xl p-5 text-center">
        <div className="w-10 h-10 mx-auto mb-2 rounded-xl bg-slate-800/60 flex items-center justify-center text-slate-400">
          <History className="w-5 h-5" />
        </div>
        <h3 className="text-xs font-semibold text-slate-300">No Generation History Yet</h3>
        <p className="text-[11px] text-slate-500 mt-1">
          Your created videos will be recorded here locally in your browser.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[#11141D] border border-slate-800/80 rounded-2xl p-4 lg:p-5 shadow-lg space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-indigo-400" />
          <h2 className="text-xs font-semibold text-slate-200">Recent Generations ({history.length})</h2>
        </div>
        <button
          type="button"
          onClick={onClearHistory}
          className="text-slate-400 hover:text-rose-400 p-1 rounded hover:bg-slate-800 transition text-[11px] flex items-center gap-1"
          title="Clear local history"
        >
          <Trash2 className="w-3 h-3" />
          <span>Clear All</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
        {history.map((job) => {
          const isSelected = job.id === selectedJobId;

          return (
            <div
              key={job.id}
              className={`relative p-2.5 rounded-xl border transition-all flex flex-col justify-between group ${
                isSelected
                  ? 'bg-indigo-950/30 border-indigo-500/60 ring-1 ring-indigo-500/40'
                  : 'bg-[#0B0E17]/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
              }`}
            >
              <div
                onClick={() => onSelectJob(job)}
                className="space-y-1.5 w-full cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1 pr-5">
                  <div className="flex items-center gap-1">
                    {job.isDemo ? (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 font-semibold border border-amber-500/20 flex items-center gap-0.5">
                        <Info className="w-2.5 h-2.5" />
                        Demo
                      </span>
                    ) : (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-300 font-semibold border border-cyan-500/20 flex items-center gap-0.5">
                        <Sparkles className="w-2.5 h-2.5" />
                        ZeroScope
                      </span>
                    )}
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">
                      {job.aspectRatio}
                    </span>
                  </div>

                  <span className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" />
                    {new Date(job.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <p className="text-xs text-slate-300 line-clamp-2 group-hover:text-white font-medium">
                  {job.prompt}
                </p>
              </div>

              {/* Individual Delete Button */}
              {onDeleteItem && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteItem(job.id);
                  }}
                  className="absolute top-2 right-2 text-slate-500 hover:text-rose-400 p-1 rounded hover:bg-slate-800 transition opacity-0 group-hover:opacity-100"
                  title="Remove from history"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              <div
                onClick={() => onSelectJob(job)}
                className="mt-2 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400 w-full cursor-pointer"
              >
                <span className="flex items-center gap-1 text-indigo-400 group-hover:text-cyan-300 transition">
                  <Film className="w-3 h-3" />
                  View Video
                </span>
                <span className="capitalize text-slate-400">{job.status}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
