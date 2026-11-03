'use client';

import React, { useRef, useState } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  RotateCcw,
  Maximize2,
  Film,
  Sparkles,
  Info,
  Layers,
  Clock,
  Cpu,
  Hash,
  Sliders,
} from 'lucide-react';
import { VideoGenerationJob } from '@/types/video';

interface StudioLightboxModalProps {
  job: VideoGenerationJob;
  onClose: () => void;
  onRemix: (job: VideoGenerationJob) => void;
  onDelete: (jobId: string) => void;
}

export const StudioLightboxModal: React.FC<StudioLightboxModalProps> = ({
  job,
  onClose,
  onRemix,
  onDelete,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [speed, setSpeed] = useState<number>(1);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const handleSpeedChange = (val: number) => {
    setSpeed(val);
    if (videoRef.current) {
      videoRef.current.playbackRate = val;
    }
  };

  const handleFullscreen = () => {
    if (videoRef.current?.requestFullscreen) {
      videoRef.current.requestFullscreen();
    }
  };

  const handleCopyLink = () => {
    if (job.videoUrl) {
      const fullUrl = job.videoUrl.startsWith('http')
        ? job.videoUrl
        : `${window.location.origin}${job.videoUrl}`;
      navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(job.prompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl max-h-[92vh] rounded-2xl bg-[#0D111A] border border-slate-700 shadow-2xl overflow-hidden flex flex-col justify-between">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-[#0A0D15]">
          <div className="flex items-center gap-2.5">
            <Film className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-100">Studio Video Inspector</h3>
            {job.isDemo ? (
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-amber-950/80 border border-amber-600/50 text-amber-300 flex items-center gap-1">
                <Info className="w-3 h-3" />
                Simulated Demo
              </span>
            ) : (
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-cyan-950/80 border border-cyan-600/50 text-cyan-300 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Genuine ZeroGPU AI Output
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
            title="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body: Split View (Video + Details) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Video Player */}
          <div className="lg:col-span-7 space-y-3">
            <div className="relative rounded-xl overflow-hidden bg-black border border-slate-800 flex items-center justify-center shadow-xl">
              {job.videoUrl ? (
                <video
                  ref={videoRef}
                  src={job.videoUrl}
                  controls
                  autoPlay
                  loop
                  playsInline
                  className="w-full max-h-[480px] object-contain"
                />
              ) : (
                <div className="p-12 text-center text-xs text-slate-500">Video not available</div>
              )}

              {/* Watermark badge */}
              {job.isDemo && (
                <div className="absolute top-3 left-3 px-2 py-1 rounded bg-black/80 backdrop-blur-md border border-amber-500/40 text-[10px] font-bold uppercase text-amber-300 pointer-events-none">
                  Simulated Demo Footage
                </div>
              )}
            </div>

            {/* Playback Controls Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-[#080B12] rounded-xl border border-slate-800 text-xs">
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-slate-500 px-1 font-medium">Speed</span>
                {[0.5, 1, 1.5, 2].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSpeedChange(s)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono transition ${
                      speed === s
                        ? 'bg-indigo-600 text-white font-bold'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleFullscreen}
                  className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition"
                  title="Fullscreen"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white transition flex items-center gap-1.5"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400 font-medium">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Share Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Right: Generation Telemetry & Storyboard */}
          <div className="lg:col-span-5 space-y-4 text-xs">
            {/* Prompt Box */}
            <div className="p-3.5 rounded-xl bg-[#080B12] border border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between text-slate-400">
                <span className="font-semibold text-slate-300">Prompt</span>
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="text-[11px] text-slate-500 hover:text-indigo-300 flex items-center gap-1"
                >
                  {copiedPrompt ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedPrompt ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <p className="text-slate-200 leading-relaxed font-medium">{job.prompt}</p>
            </div>

            {/* Negative Prompt */}
            {job.negativePrompt && (
              <div className="p-3 rounded-xl bg-[#080B12] border border-slate-800 space-y-1">
                <span className="font-semibold text-slate-400 block text-[11px]">Negative Prompt</span>
                <p className="text-slate-300 text-[11px] leading-relaxed">{job.negativePrompt}</p>
              </div>
            )}

            {/* Multi-shot Storyboard Scenes (if present) */}
            {job.storyboard && job.storyboard.length > 1 && (
              <div className="p-3.5 rounded-xl bg-[#080B12] border border-slate-800 space-y-2">
                <div className="flex items-center gap-1.5 text-slate-300 font-semibold text-xs">
                  <Layers className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Continuous Storyboard ({job.storyboard.length} Scenes)</span>
                </div>
                <div className="space-y-1.5">
                  {job.storyboard.map((s) => (
                    <div
                      key={s.sceneNumber}
                      className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 text-[11px] flex items-center justify-between"
                    >
                      <div>
                        <span className="font-semibold text-indigo-300">Scene {s.sceneNumber}: </span>
                        <span className="text-slate-200">{s.title}</span>
                      </div>
                      <span className="text-slate-500 font-mono text-[10px]">{s.durationSeconds}s</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Telemetry Grid */}
            <div className="p-3.5 rounded-xl bg-[#080B12] border border-slate-800 space-y-2">
              <span className="font-semibold text-slate-300 text-xs block">Technical Metadata</span>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-500 block">Model</span>
                  <span className="text-slate-200 font-medium truncate block">{job.model}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Duration</span>
                  <span className="text-slate-200 font-medium">{job.duration}s</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Aspect Ratio</span>
                  <span className="text-slate-200 font-medium">{job.aspectRatio}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Seed</span>
                  <span className="text-slate-200 font-medium">{job.seed ?? 'Random'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Inference Steps</span>
                  <span className="text-slate-200 font-medium">{job.inferenceSteps ?? 28}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Quality</span>
                  <span className="text-slate-200 font-medium capitalize">{job.qualityPreset || 'High'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-800 bg-[#0A0D15]">
          <button
            type="button"
            onClick={() => {
              onDelete(job.id);
              onClose();
            }}
            className="text-slate-500 hover:text-rose-400 text-xs font-medium transition"
          >
            Delete from Gallery
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onRemix(job);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-600 text-slate-200 text-xs font-semibold transition"
            >
              <RotateCcw className="w-3.5 h-3.5 text-indigo-400" />
              <span>Remix in Composer</span>
            </button>

            {job.videoUrl && (
              <a
                href={job.videoUrl}
                download={`apex-motion-${job.id}.mp4`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download MP4</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
