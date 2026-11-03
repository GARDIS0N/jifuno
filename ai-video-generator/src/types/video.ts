export type AspectRatio = '16:9' | '9:16' | '1:1';

export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed';

export type ProviderType = 'demo' | 'zeroscope' | 'huggingface';

export type QualityPreset = 'standard' | 'high' | 'ultra';

export type VideoMode = 'text-to-video' | 'image-to-video';

export interface StoryboardSceneInfo {
  sceneNumber: number;
  shotType: string;
  title: string;
  description: string;
  durationSeconds: number;
}

export interface VideoGenerationRequest {
  prompt: string;
  negativePrompt?: string;
  aspectRatio: AspectRatio;
  duration: number; // e.g. 10 (default), 15, or 4 seconds
  qualityPreset?: QualityPreset;
  provider?: ProviderType;
  modelId?: string;
  mode?: VideoMode;
  startImage?: string; // base64 / URL reference for Image-to-Video
  seed?: number;
  inferenceSteps?: number;
}

export interface VideoGenerationError {
  code: 'QUOTA_EXHAUSTED' | 'RATE_LIMITED' | 'MODEL_UNAVAILABLE' | 'INVALID_INPUT' | 'TIMEOUT' | 'PROVIDER_ERROR';
  message: string;
  actionableSteps: string[];
}

export interface VideoGenerationJob {
  id: string;
  status: JobStatus;
  progress: number; // 0 to 100
  prompt: string;
  negativePrompt?: string;
  aspectRatio: AspectRatio;
  duration: number;
  qualityPreset?: QualityPreset;
  seed?: number;
  inferenceSteps?: number;
  mode?: VideoMode;
  startImage?: string;
  isDemo: boolean;
  videoUrl?: string;
  thumbnailUrl?: string;
  createdAt: string;
  completedAt?: string;
  error?: VideoGenerationError;
  provider: ProviderType;
  model: string;

  // Multi-shot & Verified Output Metadata
  scenesCount?: number;
  currentScene?: number;
  sceneStage?: string;
  storyboard?: StoryboardSceneInfo[];
  actualDuration?: number;
  resolution?: string;
  fps?: number;
}

export interface ProviderCapability {
  name: string;
  providerType: ProviderType;
  isConfigured: boolean;
  requiresKey: boolean;
  supportedAspectRatios: AspectRatio[];
  supportedDurations: number[];
  defaultDuration: number;
  supportsNegativePrompt: boolean;
  supportsMultiShot: boolean;
  defaultModel: string;
  description: string;
  costInfo: string;
}
