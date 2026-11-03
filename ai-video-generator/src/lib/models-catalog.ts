import { AspectRatio, ProviderType } from '@/types/video';

export interface ModelDefinition {
  id: string;
  name: string;
  providerType: ProviderType;
  modelIdentifier: string;
  badge: string;
  badgeColor: 'emerald' | 'cyan' | 'indigo' | 'amber';
  description: string;
  supportedModes: ('text-to-video' | 'image-to-video')[];
  supportedAspectRatios: AspectRatio[];
  supportedDurations: number[];
  defaultDuration: number;
  supportsStartImage: boolean;
  supportsNegativePrompt: boolean;
  supportsSeed: boolean;
  supportsInferenceSteps: boolean;
  costInfo: string;
  isFreeCompute: boolean;
}

export const MODEL_CATALOG: ModelDefinition[] = [
  {
    id: 'zeroscope-v2',
    name: 'ZeroScope v2 (576w)',
    providerType: 'zeroscope',
    modelIdentifier: 'cerspense/zeroscope_v2_576w',
    badge: 'ZeroGPU Free',
    badgeColor: 'cyan',
    description: 'Genuine text-to-video latent diffusion running on Hugging Face ZeroGPU (NVIDIA A10G). Smooth realistic motion.',
    supportedModes: ['text-to-video', 'image-to-video'],
    supportedAspectRatios: ['16:9', '9:16', '1:1'],
    supportedDurations: [4, 10, 15],
    defaultDuration: 10,
    supportsStartImage: true,
    supportsNegativePrompt: true,
    supportsSeed: true,
    supportsInferenceSteps: true,
    costInfo: '100% Free via ZeroGPU',
    isFreeCompute: true,
  },
  {
    id: 'wan-2.1',
    name: 'Wan 2.1 Video (1.3B)',
    providerType: 'zeroscope',
    modelIdentifier: 'Wan-AI/Wan2.1-T2V-1.3B-Diffusers',
    badge: 'State-of-the-Art',
    badgeColor: 'emerald',
    description: 'Next-generation open video foundation model with cinematic lighting, prompt adherence, and dynamic framing.',
    supportedModes: ['text-to-video', 'image-to-video'],
    supportedAspectRatios: ['16:9', '9:16', '1:1'],
    supportedDurations: [4, 10, 15],
    defaultDuration: 10,
    supportsStartImage: true,
    supportsNegativePrompt: true,
    supportsSeed: true,
    supportsInferenceSteps: true,
    costInfo: 'Free Tier Available',
    isFreeCompute: true,
  },
  {
    id: 'animatediff-lightning',
    name: 'AnimateDiff Lightning',
    providerType: 'huggingface',
    modelIdentifier: 'ByteDance/AnimateDiff-Lightning',
    badge: 'Ultra Fast',
    badgeColor: 'indigo',
    description: 'Lightning 4-step motion adapter producing quick stylized and cinematic scene transitions.',
    supportedModes: ['text-to-video'],
    supportedAspectRatios: ['16:9', '9:16', '1:1'],
    supportedDurations: [4, 10],
    defaultDuration: 4,
    supportsStartImage: false,
    supportsNegativePrompt: true,
    supportsSeed: true,
    supportsInferenceSteps: true,
    costInfo: 'Hugging Face API (Free Token)',
    isFreeCompute: false,
  },
  {
    id: 'demo-simulated',
    name: 'Higgsfield Demo Studio',
    providerType: 'demo',
    modelIdentifier: 'simulated-higgsfield-v2',
    badge: 'Instant Preview',
    badgeColor: 'amber',
    description: 'Instant zero-credential simulation engine with watermarked sample footage for testing UI and workflows offline.',
    supportedModes: ['text-to-video', 'image-to-video'],
    supportedAspectRatios: ['16:9', '9:16', '1:1'],
    supportedDurations: [4, 10, 15],
    defaultDuration: 10,
    supportsStartImage: true,
    supportsNegativePrompt: true,
    supportsSeed: true,
    supportsInferenceSteps: true,
    costInfo: 'Free ($0.00 / KSh 0)',
    isFreeCompute: true,
  },
];

export function getModelById(id: string): ModelDefinition {
  return MODEL_CATALOG.find((m) => m.id === id) || MODEL_CATALOG[0];
}
