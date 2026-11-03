'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';

export interface PromptPreset {
  title: string;
  category: 'Cinematic' | 'Nature' | 'Sci-Fi' | 'Urban';
  prompt: string;
  negativePrompt?: string;
  aspectRatio: '16:9' | '9:16' | '1:1';
}

export const PRESETS: PromptPreset[] = [
  {
    title: 'Misty Alpine Lake Drone',
    category: 'Cinematic',
    prompt: 'Cinematic FPV drone shot flying over a mirror-like turquoise alpine lake surrounded by pine forests at dawn, mist rising off the surface, photorealistic 4k 60fps',
    negativePrompt: 'blurry, oversaturated, deformed, cartoon, low resolution, jittery',
    aspectRatio: '16:9',
  },
  {
    title: 'Neon Tokyo Rain Prowl',
    category: 'Urban',
    prompt: 'Ground-level slow tracking shot of wet neon-lit Tokyo street reflections at night, pedestrians with umbrellas, cyberpunk reflections in puddles, cinematic lighting',
    negativePrompt: 'static, low quality, artifacts, glitch, unrealistic anatomy',
    aspectRatio: '16:9',
  },
  {
    title: 'Morning Dew Droplet Macro',
    category: 'Nature',
    prompt: 'Ultra-slow motion macro close up of a crystal clear morning dew drop trembling on an emerald fern leaf as sunrise catches the light, shallow depth of field',
    negativePrompt: 'foggy, pixelated, noise, fast jerky movement',
    aspectRatio: '1:1',
  },
  {
    title: 'Cyberpunk Android Portrait',
    category: 'Sci-Fi',
    prompt: 'Vertical portrait shot of an elegant cybernetic android looking up into pouring rain with glowing ocular circuits, moody atmospheric volumetric lighting, hyperrealistic',
    negativePrompt: 'flat lighting, 3d render look, plastic skin, distorted face',
    aspectRatio: '9:16',
  },
  {
    title: 'Savanna Sunset Cheetah',
    category: 'Nature',
    prompt: 'Majestic cinematic slow pan of an African cheetah perched atop a weathered acacia branch scanning the golden hour savanna, wind rippling fur, 8k resolution',
    negativePrompt: 'choppy, blurry, deformed limbs, watermark',
    aspectRatio: '16:9',
  },
];

interface PromptPresetsProps {
  onSelect: (preset: PromptPreset) => void;
  disabled?: boolean;
}

export const PromptPresets: React.FC<PromptPresetsProps> = ({ onSelect, disabled }) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
        <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
        <span>Curated Realistic Prompts</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p, idx) => (
          <button
            key={idx}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(p)}
            className="group text-left text-xs px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-indigo-500/60 hover:bg-slate-800/80 text-slate-300 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <span className="font-medium text-slate-200 group-hover:text-indigo-300">
              {p.title}
            </span>
            <span className="ml-1.5 text-[10px] px-1 py-0.2 rounded bg-slate-800 text-slate-400 group-hover:bg-indigo-900/40 group-hover:text-indigo-300">
              {p.aspectRatio}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
