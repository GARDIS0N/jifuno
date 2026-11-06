'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Header } from '@/components/Header';
import { HiggsfieldComposer } from '@/components/HiggsfieldComposer';
import { HiggsfieldGallery } from '@/components/HiggsfieldGallery';
import { StudioLightboxModal } from '@/components/StudioLightboxModal';
import { AspectRatio, QualityPreset, VideoMode, VideoGenerationJob } from '@/types/video';
import { getModelById } from '@/lib/models-catalog';
import { runClientGeneration } from '@/lib/client-generator';

const STORAGE_KEY = 'apex_motion_higgsfield_history_v2';

export default function StudioPage() {
  // Composer states
  const [prompt, setPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [duration, setDuration] = useState<number>(10);
  const [qualityPreset, setQualityPreset] = useState<QualityPreset>('high');
  const [selectedModelId, setSelectedModelId] = useState<string>('zeroscope-v2');
  const [mode, setMode] = useState<VideoMode>('text-to-video');
  const [startImage, setStartImage] = useState<string | undefined>(undefined);
  const [seed, setSeed] = useState<string>('');
  const [inferenceSteps, setInferenceSteps] = useState<number>(28);

  // Studio & Gallery states
  const [activeJob, setActiveJob] = useState<VideoGenerationJob | null>(null);
  const [selectedModalJob, setSelectedModalJob] = useState<VideoGenerationJob | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [history, setHistory] = useState<VideoGenerationJob[]>([]);

  // Polling ref
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Load history on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setHistory(parsed);
        }
      }
    } catch (e) {
      console.warn('Could not read history from localStorage', e);
    }
  }, []);

  // Save history helper
  const saveToHistory = useCallback((job: VideoGenerationJob) => {
    setHistory((prev) => {
      const filtered = prev.filter((item) => item.id !== job.id);
      const updated = [job, ...filtered].slice(0, 30);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn('Could not save history to localStorage', e);
      }
      return updated;
    });
  }, []);

  const clearHistory = () => {
    localStorage.removeItem(STORAGE_KEY);
    setHistory([]);
    if (activeJob) {
      setActiveJob(null);
    }
  };

  const deleteHistoryItem = (jobId: string) => {
    setHistory((prev) => {
      const updated = prev.filter((item) => item.id !== jobId);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn('Could not update history in localStorage', e);
      }
      return updated;
    });
    if (activeJob?.id === jobId) {
      setActiveJob(null);
    }
    if (selectedModalJob?.id === jobId) {
      setSelectedModalJob(null);
    }
  };

  // Poll for job status
  const startPolling = useCallback(
    (jobId: string) => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }

      let attempts = 0;
      const MAX_ATTEMPTS = 180; // 3 minutes max with 1s interval

      pollIntervalRef.current = setInterval(async () => {
        attempts += 1;
        if (attempts > MAX_ATTEMPTS) {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          setActiveJob((prev) => {
            if (!prev) return null;
            const updated: VideoGenerationJob = {
              ...prev,
              status: 'failed',
              error: {
                code: 'TIMEOUT',
                message: 'Generation request timed out after 3 minutes.',
                actionableSteps: [
                  'The inference provider took longer than expected.',
                  'Check provider status or retry with Demo Mode.',
                ],
              },
            };
            saveToHistory(updated);
            return updated;
          });
          setIsSubmitting(false);
          return;
        }

        try {
          const res = await fetch(`/api/status/${jobId}`);
          if (!res.ok) {
            throw new Error(`Status check failed: ${res.statusText}`);
          }
          const data = await res.json();
          const job: VideoGenerationJob = data.job;

          setActiveJob(job);

          if (job.status === 'completed' || job.status === 'failed') {
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current);
            }
            setIsSubmitting(false);
            saveToHistory(job);
          }
        } catch (err) {
          console.error('Polling error:', err);
        }
      }, 1000);
    },
    [saveToHistory]
  );

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, []);

  // Handle Inspiration Preset Selection
  const handleSelectPreset = (preset: { prompt: string; negativePrompt?: string; aspectRatio: AspectRatio }) => {
    setPrompt(preset.prompt);
    if (preset.negativePrompt) {
      setNegativePrompt(preset.negativePrompt);
    }
    setAspectRatio(preset.aspectRatio);
  };

  // Remix from Gallery Card
  const handleRemix = (job: VideoGenerationJob) => {
    setPrompt(job.prompt);
    if (job.negativePrompt) {
      setNegativePrompt(job.negativePrompt);
    }
    setAspectRatio(job.aspectRatio);
    setDuration(job.duration);
    if (job.qualityPreset) {
      setQualityPreset(job.qualityPreset);
    }
    if (job.seed !== undefined) {
      setSeed(job.seed.toString());
    }
    if (job.inferenceSteps) {
      setInferenceSteps(job.inferenceSteps);
    }
    if (job.mode) {
      setMode(job.mode);
    }
    if (job.startImage) {
      setStartImage(job.startImage);
    }

    // Scroll smoothly to composer
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Trigger Video Generation
  const handleGenerate = async () => {
    if (!prompt.trim() || isSubmitting) return;

    setIsSubmitting(true);
    const model = getModelById(selectedModelId);

    const parsedSeed = seed.trim() ? Number(seed.trim()) : undefined;
    const requestPayload = {
      prompt: prompt.trim(),
      negativePrompt: negativePrompt.trim() || undefined,
      aspectRatio,
      duration,
      qualityPreset,
      provider: model.providerType,
      modelId: model.modelIdentifier,
      mode,
      startImage: mode === 'image-to-video' ? startImage : undefined,
      seed: parsedSeed,
      inferenceSteps,
    };

    let serverSuccess = false;

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestPayload),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.job) {
          serverSuccess = true;
          const initialJob: VideoGenerationJob = data.job;
          setActiveJob(initialJob);

          if (initialJob.status === 'completed' || initialJob.status === 'failed') {
            setIsSubmitting(false);
            saveToHistory(initialJob);
          } else {
            startPolling(initialJob.id);
          }
          return;
        }
      } else if (response.status !== 404) {
        // Legitimate server rejection (e.g. rate limit)
        const data = await response.json().catch(() => ({}));
        const errorJob: VideoGenerationJob = {
          id: `err-${Date.now()}`,
          status: 'failed',
          progress: 0,
          prompt,
          negativePrompt,
          aspectRatio,
          duration,
          qualityPreset,
          isDemo: model.providerType === 'demo',
          createdAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
          provider: model.providerType,
          model: model.name,
          error: data.error || {
            code: 'PROVIDER_ERROR',
            message: 'Unable to start video generation.',
            actionableSteps: ['Please try again shortly.'],
          },
        };
        setActiveJob(errorJob);
        saveToHistory(errorJob);
        setIsSubmitting(false);
        return;
      }
    } catch {
      // Server API unreachable (e.g. static hosting on GitHub Pages)
      console.info('Server API unreachable. Executing in browser client mode.');
    }

    // Client-side execution fallback (GitHub Pages / offline mode)
    if (!serverSuccess) {
      try {
        const completedJob = await runClientGeneration(requestPayload, (progressJob) => {
          setActiveJob(progressJob);
        });
        saveToHistory(completedJob);
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : 'Client generation error.';
        const failedJob: VideoGenerationJob = {
          id: `err-${Date.now()}`,
          status: 'failed',
          progress: 0,
          prompt,
          aspectRatio,
          duration,
          isDemo: true,
          createdAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
          provider: model.providerType,
          model: model.name,
          error: {
            code: 'PROVIDER_ERROR',
            message: errorMsg,
            actionableSteps: ['Try refreshing the page or switching presets.'],
          },
        };
        setActiveJob(failedJob);
        saveToHistory(failedJob);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const currentModel = getModelById(selectedModelId);

  return (
    <div className="min-h-screen flex flex-col bg-[#080B12] text-slate-100 selection:bg-indigo-600 selection:text-white">
      <Header currentProvider={currentModel.providerType} modelName={currentModel.name} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-10">
        {/* Higgsfield Hero Section */}
        <div className="text-center space-y-2 pt-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Cinematic AI Video Studio
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
            Generate realistic moving videos from text prompts or animate images with ZeroGPU diffusion models. 100% free compute with zero budget safeguards.
          </p>
        </div>

        {/* Higgsfield Unified Floating Composer */}
        <HiggsfieldComposer
          prompt={prompt}
          setPrompt={setPrompt}
          negativePrompt={negativePrompt}
          setNegativePrompt={setNegativePrompt}
          aspectRatio={aspectRatio}
          setAspectRatio={setAspectRatio}
          duration={duration}
          setDuration={setDuration}
          qualityPreset={qualityPreset}
          setQualityPreset={setQualityPreset}
          selectedModelId={selectedModelId}
          setSelectedModelId={setSelectedModelId}
          mode={mode}
          setMode={setMode}
          startImage={startImage}
          setStartImage={setStartImage}
          seed={seed}
          setSeed={setSeed}
          inferenceSteps={inferenceSteps}
          setInferenceSteps={setInferenceSteps}
          isSubmitting={isSubmitting}
          onGenerate={handleGenerate}
          onSelectPreset={handleSelectPreset}
        />

        {/* Higgsfield Gallery Feed */}
        <HiggsfieldGallery
          jobs={history}
          activeJob={activeJob}
          onSelectJob={(job) => setSelectedModalJob(job)}
          onRemixJob={handleRemix}
          onDeleteJob={deleteHistoryItem}
          onClearAll={clearHistory}
        />
      </main>

      {/* Studio Lightbox Modal */}
      {selectedModalJob && (
        <StudioLightboxModal
          job={selectedModalJob}
          onClose={() => setSelectedModalJob(null)}
          onRemix={handleRemix}
          onDelete={deleteHistoryItem}
        />
      )}

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#0B0E17]/60 py-5 px-4 text-center text-xs text-slate-500">
        <p>ApexMotion Studio • Inspired by Higgsfield AI • Powered by ZeroScope v2, Wan 2.1 & Hugging Face ZeroGPU</p>
      </footer>
    </div>
  );
}
