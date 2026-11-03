'use client';

import React, { useRef, useState } from 'react';
import {
  Download,
  AlertTriangle,
  Loader2,
  Play,
  RotateCcw,
  CheckCircle2,
  Film,
  Sparkles,
  Info,
  Maximize2,
  Copy,
  Check,
  Share2,
  SlidersHorizontal,
  Layers,
  Clapperboard,
  Clock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { AspectRatio, VideoGenerationJob } from '@/types/video';

interface VideoPlayerProps {
  job: VideoGenerationJob | null;
  activeAspectRatio: AspectRatio;
  onRetry?: () => void;
  onReuseParams?: (job: VideoGenerationJob) => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  job,
  activeAspectRatio,
  onRetry,
  onReuseParams,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showMetadata, setShowMetadata] = useState(false);
  const [showStoryboard, setShowStoryboard] = useState(false);

  const getAspectClass = (ratio: AspectRatio) => {
    switch (ratio) {
      case '9:16':
        return 'aspect-[9/16] max-h-[520px] mx-auto';
      case '1:1':
        return 'aspect-square max-h-[480px] mx-auto';
      case '16:9':
      default:
        return 'aspect-video w-full';
    }
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeed(speed);
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  };

  const handleFullscreen = () => {
    if (videoRef.current) {
      if (videoRef.current.requestFullscreen) {
        videoRef.current.requestFullscreen();
      }
    }
  };

  const handleCopyLink = () => {
    if (job?.videoUrl) {
      const fullUrl = job.videoUrl.startsWith('http')
        ? job.videoUrl
        : `${window.location.origin}${job.videoUrl}`;
      navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const currentRatio = job ? job.aspectRatio : activeAspectRatio;

  return (
    <div className="bg-[#11141D] border border-slate-800/90 rounded-2xl p-4 lg:p-6 shadow-xl flex flex-col justify-between h-full">
      {/* Player Header */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <Film className="w-4 h-4 text-indigo-400" />
          <h2 className="text-sm font-semibold text-slate-200">Studio Output Preview</h2>
        </div>

        {job && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {job.isDemo ? (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 font-semibold flex items-center gap-1">
                <Info className="w-3 h-3" />
                SIMULATED PREVIEW
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-semibold flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                REAL AI OUTPUT
              </span>
            )}

            {job.qualityPreset && (
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 font-mono text-[11px] font-semibold uppercase">
                {job.qualityPreset}
              </span>
            )}

            {job.scenesCount && job.scenesCount > 1 ? (
              <span className="px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 font-mono text-[11px] flex items-center gap-1">
                <Clapperboard className="w-3 h-3" />
                {job.scenesCount} Scenes
              </span>
            ) : null}

            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono text-[11px]">
              {job.actualDuration ? `${job.actualDuration}s` : `${job.duration}s`} • {job.aspectRatio}
            </span>
          </div>
        )}
      </div>

      {/* Video Viewport Stage */}
      <div className="relative flex-1 flex items-center justify-center min-h-[320px] sm:min-h-[380px] bg-[#080A10] rounded-xl overflow-hidden border border-slate-800/60 p-2">
        {/* State 1: No generation initiated yet */}
        {!job && (
          <div className="text-center p-6 max-w-sm">
            <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Play className="w-6 h-6 ml-0.5" />
            </div>
            <h3 className="text-sm font-semibold text-slate-200 mb-1">Canvas Ready</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Enter a prompt or choose a realistic preset on the left, select cinematic parameters, and click{' '}
              <span className="text-indigo-400 font-medium">Generate Video</span>.
            </p>
          </div>
        )}

        {/* State 2: Queued or Processing */}
        {job && (job.status === 'queued' || job.status === 'processing') && (
          <div className="w-full max-w-md p-6 text-center space-y-4">
            <div className="relative mx-auto w-16 h-16 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-2 border-indigo-500/20 animate-ping" />
              <div className="relative w-12 h-12 rounded-full bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center">
                <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
              </div>
            </div>

            <div>
              <div className="inline-block px-2.5 py-0.5 mb-2 rounded-full text-xs font-semibold uppercase tracking-wider bg-indigo-500/10 border border-indigo-500/30 text-indigo-300">
                {job.status === 'queued' ? 'Job Queued' : 'Synthesizing Video Frames'}
              </div>
              <h3 className="text-base font-medium text-slate-100">
                {job.isDemo ? 'Generating Multi-Shot Simulated Preview...' : 'Running Diffusion Model on ZeroGPU...'}
              </h3>
              <p className="text-xs text-slate-400 mt-1 line-clamp-2 italic">
                &ldquo;{job.prompt}&rdquo;
              </p>
            </div>

            {/* Multi-Shot Scene Progression Feedback */}
            {job.scenesCount && job.scenesCount > 1 && (
              <div className="bg-[#0D1017] border border-indigo-500/30 rounded-xl p-3 text-left space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-indigo-300 flex items-center gap-1.5">
                    <Film className="w-3.5 h-3.5 text-cyan-400" />
                    Multi-Shot Assembly
                  </span>
                  <span className="font-mono text-cyan-300 font-bold text-[11px]">
                    Scene {job.currentScene || 1} of {job.scenesCount}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {Array.from({ length: job.scenesCount }).map((_, idx) => {
                    const sceneNum = idx + 1;
                    const isDone = (job.currentScene || 1) > sceneNum;
                    const isCurrent = (job.currentScene || 1) === sceneNum;
                    return (
                      <div
                        key={idx}
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-medium border text-center transition ${
                          isDone
                            ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                            : isCurrent
                            ? 'bg-cyan-950/60 border-cyan-400 text-cyan-200 animate-pulse font-semibold'
                            : 'bg-slate-900/60 border-slate-800 text-slate-500'
                        }`}
                      >
                        Shot {sceneNum} {isDone ? '✓' : isCurrent ? '⏳' : ''}
                      </div>
                    );
                  })}
                </div>

                {job.sceneStage && (
                  <p className="text-[11px] text-slate-300 font-mono italic">
                    {job.sceneStage}
                  </p>
                )}
              </div>
            )}

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-slate-400">
                <span>Progress</span>
                <span className="font-mono text-indigo-400 font-semibold">{job.progress}%</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-cyan-500 via-indigo-500 to-indigo-400 h-2 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${Math.max(5, job.progress)}%` }}
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-500">
              Provider: <span className="text-slate-300">{job.model}</span>
            </p>
          </div>
        )}

        {/* State 3: Failed with actionable recovery instructions */}
        {job && job.status === 'failed' && (
          <div className="w-full max-w-md p-6 bg-rose-950/20 border border-rose-800/40 rounded-xl space-y-3.5 text-left">
            <div className="flex items-center gap-2.5 text-rose-400">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <h3 className="text-sm font-semibold">Generation Unsuccessful</h3>
            </div>

            <p className="text-xs text-rose-200/90 leading-relaxed">
              {job.error?.message || 'An unexpected error occurred during generation.'}
            </p>

            {job.error?.actionableSteps && job.error.actionableSteps.length > 0 && (
              <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800 space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wide">
                  Suggested Actions:
                </span>
                <ul className="text-xs text-slate-400 space-y-1 list-disc list-inside">
                  {job.error.actionableSteps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              </div>
            )}

            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry Generation</span>
              </button>
            )}
          </div>
        )}

        {/* State 4: Completed Video Playback */}
        {job && job.status === 'completed' && job.videoUrl && (
          <div className={`relative flex items-center justify-center w-full ${getAspectClass(currentRatio)}`}>
            <video
              ref={videoRef}
              src={job.videoUrl}
              controls
              autoPlay
              loop
              playsInline
              className="w-full h-full object-contain rounded-lg shadow-2xl bg-black"
            />

            {/* Prominent Overlay Watermark for Demo Mode */}
            {job.isDemo && (
              <div className="absolute top-3 left-3 bg-black/80 backdrop-blur-md border border-amber-500/40 text-amber-300 text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-md shadow-md pointer-events-none flex items-center gap-1.5">
                <Info className="w-3 h-3 text-amber-400" />
                <span>Simulated Demo Footage ({job.actualDuration || job.duration}s)</span>
              </div>
            )}

            {!job.isDemo && (
              <div className="absolute top-3 left-3 bg-black/80 backdrop-blur-md border border-cyan-500/40 text-cyan-300 text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-md shadow-md pointer-events-none flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-cyan-400" />
                <span>ZeroScope v2 Multi-Shot ({job.actualDuration || job.duration}s)</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Video Actions & Extended Controls */}
      {job && job.status === 'completed' && job.videoUrl && (
        <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-3">
          {/* Secondary Toolbar: Speed, Fullscreen, Metadata, Storyboard, Copy */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            {/* Speed Selector */}
            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1">
              <span className="text-[10px] text-slate-500 px-1 font-medium">Speed</span>
              {[0.5, 1, 1.5, 2].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSpeedChange(s)}
                  className={`px-1.5 py-0.5 rounded text-[11px] font-mono transition ${
                    playbackSpeed === s
                      ? 'bg-indigo-600 text-white font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-1.5">
              {job.storyboard && job.storyboard.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setShowStoryboard(!showStoryboard);
                    if (!showStoryboard) setShowMetadata(false);
                  }}
                  className={`p-1.5 rounded-lg border text-xs flex items-center gap-1 transition ${
                    showStoryboard
                      ? 'bg-purple-950/40 border-purple-500/50 text-purple-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                  title="Toggle Multi-Shot Storyboard"
                >
                  <Clapperboard className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Storyboard ({job.storyboard.length})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowMetadata(!showMetadata);
                  if (!showMetadata) setShowStoryboard(false);
                }}
                className={`p-1.5 rounded-lg border text-xs flex items-center gap-1 transition ${
                  showMetadata
                    ? 'bg-indigo-950/40 border-indigo-500/50 text-indigo-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
                title="Toggle Generation Details"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Details</span>
              </button>

              <button
                type="button"
                onClick={handleFullscreen}
                className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700 transition"
                title="Fullscreen"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700 transition flex items-center gap-1"
                title="Copy Video Stream Link"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-[11px] text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span className="text-[11px] hidden sm:inline">Share</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Storyboard Sequence Drawer */}
          {showStoryboard && job.storyboard && job.storyboard.length > 0 && (
            <div className="bg-[#080A10] border border-purple-500/30 rounded-xl p-3.5 text-xs space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <span className="font-semibold text-purple-300 flex items-center gap-1.5 text-xs">
                  <Clapperboard className="w-3.5 h-3.5" />
                  Multi-Shot Storyboard Breakdown ({job.actualDuration || job.duration}s Total)
                </span>
                <span className="text-[10px] text-slate-400">
                  Concatenated via local FFmpeg
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {job.storyboard.map((scene) => (
                  <div
                    key={scene.sceneNumber}
                    className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-cyan-300">
                        Shot {scene.sceneNumber}: {scene.shotType}
                      </span>
                      <span className="font-mono text-slate-400 text-[10px]">
                        ~{scene.durationSeconds}s
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 font-medium">
                      {scene.title}
                    </p>
                    <p className="text-[10px] text-slate-400 line-clamp-3 leading-relaxed">
                      {scene.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Metadata Inspector Drawer */}
          {showMetadata && (
            <div className="bg-[#080A10] border border-slate-800/80 rounded-xl p-3.5 text-xs space-y-2 text-slate-400">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-[11px]">
                <div>
                  <span className="text-slate-500 block">Model:</span>
                  <span className="text-slate-300 truncate block">{job.model}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Duration:</span>
                  <span className="text-emerald-400 font-semibold block">
                    {job.actualDuration ? `${job.actualDuration}s (Verified)` : `${job.duration}s`}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Resolution:</span>
                  <span className="text-slate-300 block">{job.resolution || '576x320 (Native)'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Frame Rate:</span>
                  <span className="text-slate-300 block">{job.fps || 8} FPS</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Quality Preset:</span>
                  <span className="text-indigo-300 font-semibold uppercase block">
                    {job.qualityPreset || 'High'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Inference Steps:</span>
                  <span className="text-slate-300 block">{job.inferenceSteps || 28} per scene</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Seed:</span>
                  <span className="text-slate-300 block">{job.seed ?? 'Random'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Multi-Shot:</span>
                  <span className="text-purple-300 block">
                    {job.scenesCount && job.scenesCount > 1
                      ? `${job.scenesCount} Clips • FFmpeg Concat`
                      : 'Single Clip'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Primary Footer Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-800/60">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>
                Verified {job.actualDuration ? `${job.actualDuration}s` : `${job.duration}s`} • Ready for preview & download
              </span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {onReuseParams && (
                <button
                  type="button"
                  onClick={() => onReuseParams(job)}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-medium text-xs transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reuse Prompt</span>
                </button>
              )}

              <a
                href={job.videoUrl}
                download={`apex-motion-${job.id}.mp4`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white font-medium text-xs shadow-lg shadow-indigo-600/20 transition-all focus:outline-none focus:ring-2 focus:ring-indigo-400"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download MP4</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
