'use client';

import React from 'react';
import { Film, ShieldCheck, Sparkles, Cpu, Layers } from 'lucide-react';
import { ProviderType } from '@/types/video';

interface HeaderProps {
  currentProvider: ProviderType;
  modelName: string;
}

export const Header: React.FC<HeaderProps> = ({ currentProvider, modelName }) => {
  return (
    <header className="border-b border-slate-800/80 bg-[#0B0E17]/90 backdrop-blur-md sticky top-0 z-30 px-4 lg:px-8 py-3.5 transition-all">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 p-[1px] shadow-lg shadow-indigo-500/25">
            <div className="h-full w-full bg-[#0B0E17] rounded-[11px] flex items-center justify-center">
              <Film className="w-5 h-5 text-indigo-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
                ApexMotion <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">Higgsfield Edition</span>
              </h1>
            </div>
            <p className="text-xs text-slate-400">Open AI Video & Motion Studio • Multi-Model Composer</p>
          </div>
        </div>

        {/* Status Indicators */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          {/* Zero-budget safeguard badge */}
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/40 border border-emerald-800/50 text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="font-semibold">Budget: KSh 0 (Zero Cost Safe)</span>
          </div>

          {/* Model info badge */}
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span className="truncate max-w-[190px] font-medium" title={modelName}>
              {modelName}
            </span>
          </div>

          {/* Active provider pill */}
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold border ${
              currentProvider === 'zeroscope'
                ? 'bg-cyan-950/40 border-cyan-800/50 text-cyan-300'
                : currentProvider === 'demo'
                ? 'bg-amber-950/40 border-amber-800/50 text-amber-300'
                : 'bg-indigo-950/40 border-indigo-800/50 text-indigo-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {currentProvider === 'zeroscope'
                ? 'ZeroScope (ZeroGPU)'
                : currentProvider === 'demo'
                ? 'Demo Mode'
                : 'Hugging Face'}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
