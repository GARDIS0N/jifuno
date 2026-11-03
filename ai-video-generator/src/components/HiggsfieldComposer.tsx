'use client';

import React, { useState, useRef } from 'react';
import {
  Sparkles,
  Sliders,
  ChevronDown,
  ChevronUp,
  Wand2,
  Image as ImageIcon,
  Film,
  Zap,
  Info,
  Upload,
  X,
  Play,
  Settings2,
  Check,
} from 'lucide-react';
import { AspectRatio, QualityPreset, VideoMode } from '@/types/video';
import { MODEL_CATALOG, ModelDefinition, getModelById } from '@/lib/models-catalog';
import { enhancePrompt, NEGATIVE_PROMPT_PRESETS } from '@/lib/prompt-enhancer';

interface HiggsfieldComposerProps {
  prompt: string;
  setPrompt: (val: string) => void;
  negativePrompt: string;
  setNegativePrompt: (val: string) => void;
  aspectRatio: AspectRatio;
  setAspectRatio: (val: AspectRatio) => void;
  duration: number;
  setDuration: (val: number) => void;
  qualityPreset: QualityPreset;
  setQualityPreset: (val: QualityPreset) => void;
  selectedModelId: string;
  setSelectedModelId: (val: string) => void;
  mode: VideoMode;
  setMode: (val: VideoMode) => void;
  startImage?: string;
  setStartImage: (val: string | undefined) => void;
  seed: string;
  setSeed: (val: string) => void;
  inferenceSteps: number;
  setInferenceSteps: (val: number) => void;
  isSubmitting: boolean;
  onGenerate: () => void;
  onSelectPreset: (preset: { prompt: string; negativePrompt?: string; aspectRatio: AspectRatio }) => void;
}

const INSPIRATION_PRESETS = [
  {
    title: 'Alpine Lake Drone',
    category: 'Cinematic',
    prompt: 'Cinematic FPV drone shot flying over a mirror-like turquoise alpine lake surrounded by pine forests at dawn, mist rising off the surface, photorealistic 4k 60fps',
    negativePrompt: 'blurry, oversaturated, deformed, cartoon, low resolution',
    aspectRatio: '16:9' as AspectRatio,
  },
  {
    title: 'Tokyo Neon Rain',
    category: 'Urban',
    prompt: 'Ground-level slow tracking shot of wet neon-lit Tokyo street reflections at night, pedestrians with umbrellas, cyberpunk reflections in puddles',
    negativePrompt: 'static, low quality, artifacts, glitch',
    aspectRatio: '16:9' as AspectRatio,
  },
  {
    title: 'Dewdrop Macro',
    category: 'Nature',
    prompt: 'Ultra-slow motion macro close up of a crystal clear morning dew drop trembling on an emerald fern leaf as sunrise catches the light',
    negativePrompt: 'foggy, pixelated, noise, fast jerky movement',
    aspectRatio: '1:1' as AspectRatio,
  },
  {
    title: 'Cybernetic Portrait',
    category: 'Sci-Fi',
    prompt: 'Vertical portrait shot of an elegant cybernetic android looking up into pouring rain with glowing ocular circuits, volumetric lighting',
    negativePrompt: 'flat lighting, 3d render look, plastic skin',
    aspectRatio: '9:16' as AspectRatio,
  },
];

export const HiggsfieldComposer: React.FC<HiggsfieldComposerProps> = ({
  prompt,
  setPrompt,
  negativePrompt,
  setNegativePrompt,
  aspectRatio,
  setAspectRatio,
  duration,
  setDuration,
  qualityPreset,
  setQualityPreset,
  selectedModelId,
  setSelectedModelId,
  mode,
  setMode,
  startImage,
  setStartImage,
  seed,
  setSeed,
  inferenceSteps,
  setInferenceSteps,
  isSubmitting,
  onGenerate,
  onSelectPreset,
}) => {
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [showTuneModal, setShowTuneModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentModel = getModelById(selectedModelId);

  const handleMagicEnhance = () => {
    if (!prompt.trim()) return;
    const enhanced = enhancePrompt(prompt);
    setPrompt(enhanced.slice(0, 500));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file (PNG, JPG, WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size exceeds 5MB limit. Please upload a smaller image.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setStartImage(ev.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (prompt.trim() && !isSubmitting) {
        onGenerate();
      }
    }
  };

  return (
    <div className="relative w-full max-w-5xl mx-auto space-y-4">
      {/* Higgsfield Floating Composer Box */}
      <div className="relative rounded-2xl bg-[#0D111A]/95 backdrop-blur-xl border border-slate-700/70 shadow-2xl p-4 sm:p-5 transition-all">
        {/* Top Bar: Mode Switcher + Model Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
          {/* Mode Switcher Tabs */}
          <div className="inline-flex items-center p-1 rounded-xl bg-[#080B12] border border-slate-800">
            <button
              type="button"
              onClick={() => setMode('text-to-video')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                mode === 'text-to-video'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>Text to Video</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('image-to-video')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                mode === 'image-to-video'
                  ? 'bg-cyan-600 text-white shadow-sm shadow-cyan-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Image to Video (I2V)</span>
            </button>
          </div>

          {/* Model Selector Dropdown Pill */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowModelDropdown(!showModelDropdown)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 hover:border-slate-600 text-slate-200 text-xs font-medium transition shadow-sm"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-semibold text-slate-100">{currentModel.name}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold ${
                currentModel.badgeColor === 'cyan' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/50' :
                currentModel.badgeColor === 'emerald' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/50' :
                currentModel.badgeColor === 'amber' ? 'bg-amber-950 text-amber-300 border border-amber-800/50' :
                'bg-indigo-950 text-indigo-300 border border-indigo-800/50'
              }`}>
                {currentModel.badge}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Model Catalog Popover */}
            {showModelDropdown && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-[#0B0F17] border border-slate-700 shadow-2xl p-2 z-50 space-y-1.5">
                <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Select Video Foundation Model
                </div>
                {MODEL_CATALOG.map((m) => {
                  const isSelected = m.id === selectedModelId;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setSelectedModelId(m.id);
                        setShowModelDropdown(false);
                      }}
                      className={`w-full text-left p-2.5 rounded-lg transition border flex flex-col gap-1 ${
                        isSelected
                          ? 'bg-indigo-950/40 border-indigo-500/60 text-white'
                          : 'bg-slate-900/40 border-transparent hover:bg-slate-800/60 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-xs text-slate-100">{m.name}</span>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${
                          m.badgeColor === 'cyan' ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-800/60' :
                          m.badgeColor === 'emerald' ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60' :
                          m.badgeColor === 'amber' ? 'bg-amber-950/80 text-amber-300 border border-amber-800/60' :
                          'bg-indigo-950/80 text-indigo-300 border border-indigo-800/60'
                        }`}>
                          {m.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-1">{m.description}</p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                        <span className="text-emerald-400 font-medium">{m.costInfo}</span>
                        <span>•</span>
                        <span>{m.supportedModes.join(', ')}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Image to Video Start Frame Dropzone (when active) */}
        {mode === 'image-to-video' && (
          <div className="pt-3 pb-1">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageUpload}
              accept="image/*"
              className="hidden"
            />
            {startImage ? (
              <div className="relative inline-flex items-center gap-3 p-2 bg-[#080B12] rounded-xl border border-cyan-500/40">
                <img
                  src={startImage}
                  alt="Start Frame"
                  className="w-16 h-16 object-cover rounded-lg border border-slate-700"
                />
                <div className="text-left pr-6">
                  <span className="text-xs font-semibold text-cyan-300 block">Start Frame Active</span>
                  <span className="text-[10px] text-slate-400 block">AI will animate this photo into motion</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStartImage(undefined)}
                  className="absolute top-2 right-2 p-1 text-slate-400 hover:text-rose-400 rounded-md hover:bg-slate-800 transition"
                  title="Remove image"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-slate-700 hover:border-cyan-500/60 rounded-xl p-4 text-center hover:bg-slate-900/40 transition group"
              >
                <Upload className="w-5 h-5 mx-auto mb-1.5 text-slate-400 group-hover:text-cyan-400 transition" />
                <span className="text-xs font-semibold text-slate-300 group-hover:text-cyan-300 block">
                  Upload Start Frame (Reference Image)
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  Click or drag and drop PNG, JPG or WebP (max 5MB)
                </span>
              </button>
            )}
          </div>
        )}

        {/* Prompt Input Box */}
        <div className="relative pt-2">
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value.slice(0, 500))}
            onKeyDown={handleKeyDown}
            placeholder={
              mode === 'image-to-video'
                ? 'Describe how this image should come to life (e.g. camera zooms in slowly, clouds drift, golden sunlight flares across the lens)...'
                : 'Describe your scene in cinematic detail... e.g. An elegant cheetah perched on an acacia branch overlooking golden savanna, 8k 60fps...'
            }
            className="w-full bg-[#080B12] border border-slate-800 focus:border-indigo-500/80 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 resize-none transition shadow-inner"
          />

          {/* Quick buttons inside prompt area */}
          <div className="flex items-center justify-between text-xs text-slate-500 px-1 pt-1.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleMagicEnhance}
                disabled={!prompt.trim()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 font-semibold text-xs transition disabled:opacity-40 disabled:cursor-not-allowed"
                title="Automatically expand with cinematic lighting & camera direction tokens"
              >
                <Wand2 className="w-3.5 h-3.5 text-indigo-400" />
                <span>Enhance Prompt</span>
              </button>

              {prompt.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPrompt('')}
                  className="text-[11px] text-slate-500 hover:text-slate-300 transition"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[10px] text-slate-500 hidden sm:inline">Ctrl+Enter to run</span>
              <span className={`font-mono text-[11px] ${prompt.length > 450 ? 'text-amber-400' : 'text-slate-500'}`}>
                {prompt.length}/500
              </span>
            </div>
          </div>
        </div>

        {/* Floating Parameter Dock: Aspect Ratio + Duration + Tuning + Generate Button */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 mt-1 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Aspect Ratio Selector */}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#080B12] border border-slate-800">
              {(['16:9', '9:16', '1:1'] as AspectRatio[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setAspectRatio(r)}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition ${
                    aspectRatio === r
                      ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            {/* Duration Selector */}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#080B12] border border-slate-800">
              <button
                type="button"
                onClick={() => setDuration(10)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition ${
                  duration === 10
                    ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Coherent multi-shot storyboard with FFmpeg assembly (10s)"
              >
                10s Storyboard
              </button>

              <button
                type="button"
                onClick={() => setDuration(4)}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition ${
                  duration === 4
                    ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Single continuous shot (4s)"
              >
                4s Single Shot
              </button>
            </div>

            {/* Tuning Popover Toggle */}
            <button
              type="button"
              onClick={() => setShowTuneModal(!showTuneModal)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition ${
                showTuneModal || seed || negativePrompt
                  ? 'bg-indigo-950/40 border-indigo-500/60 text-indigo-300'
                  : 'bg-[#080B12] border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Tune</span>
              {(seed || negativePrompt) && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />}
            </button>
          </div>

          {/* Primary Generate Button */}
          <button
            type="button"
            onClick={onGenerate}
            disabled={!prompt.trim() || isSubmitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white shadow-lg shadow-indigo-600/30 transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Synthesizing...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{mode === 'image-to-video' ? 'Generate Motion' : 'Generate Video'}</span>
              </>
            )}
          </button>
        </div>

        {/* Tuning Settings Dropdown Popover */}
        {showTuneModal && (
          <div className="mt-3 p-3.5 bg-[#080B12] rounded-xl border border-slate-800 space-y-3 text-xs">
            <div className="flex items-center justify-between pb-1 border-b border-slate-800/80">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                Advanced Generation Settings
              </span>
              <button
                type="button"
                onClick={() => setShowTuneModal(false)}
                className="text-slate-500 hover:text-slate-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Seed */}
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-400">Custom Seed</label>
                <input
                  type="number"
                  min="0"
                  max="2147483647"
                  value={seed}
                  onChange={(e) => setSeed(e.target.value)}
                  placeholder="Random (default)"
                  className="w-full bg-[#11141D] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Quality Preset */}
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-400">Quality Preset</label>
                <div className="grid grid-cols-3 gap-1">
                  {(['standard', 'high', 'ultra'] as QualityPreset[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setQualityPreset(q)}
                      className={`py-1.5 px-1 rounded-md text-[10px] font-semibold capitalize border ${
                        qualityPreset === q
                          ? 'bg-indigo-600/30 border-indigo-500 text-indigo-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              {/* Inference Steps */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span className="font-medium">Inference Steps</span>
                  <span className="font-mono text-indigo-400 font-semibold">{inferenceSteps}</span>
                </div>
                <input
                  type="range"
                  min="12"
                  max="36"
                  step="2"
                  value={inferenceSteps}
                  onChange={(e) => setInferenceSteps(Number(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 mt-2"
                />
              </div>
            </div>

            {/* Negative Prompt */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px]">
                <label className="font-medium text-slate-400">Negative Prompt (Elements to avoid)</label>
                <div className="flex items-center gap-1">
                  {NEGATIVE_PROMPT_PRESETS.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setNegativePrompt(p.content)}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-indigo-300 hover:border-indigo-500/40"
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                value={negativePrompt}
                onChange={(e) => setNegativePrompt(e.target.value)}
                placeholder="e.g. blurry, glitch, low resolution, warped limbs, artifacts..."
                className="w-full bg-[#11141D] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* Inspiration Prompt Quick Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        <span className="text-[11px] font-medium text-slate-500 shrink-0 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-indigo-400" />
          Inspiration:
        </span>
        {INSPIRATION_PRESETS.map((p, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => onSelectPreset(p)}
            className="shrink-0 px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800 text-slate-300 text-[11px] font-medium transition"
          >
            {p.title}
          </button>
        ))}
      </div>
    </div>
  );
};
