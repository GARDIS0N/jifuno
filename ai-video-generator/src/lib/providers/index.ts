import { ProviderCapability, ProviderType } from '@/types/video';
import { IVideoProvider } from './types';
import { DemoVideoProvider } from './demo-provider';
import { HuggingFaceVideoProvider } from './huggingface-provider';
import { ZeroScopeVideoProvider } from './zeroscope-provider';

export function getProvider(requestedType?: ProviderType): IVideoProvider {
  // Check override from request, otherwise use environment config, defaulting to zeroscope real AI
  const envProvider = (process.env.VIDEO_PROVIDER || 'zeroscope').toLowerCase();
  const targetType =
    requestedType ||
    (envProvider === 'demo'
      ? 'demo'
      : envProvider === 'huggingface'
      ? 'huggingface'
      : 'zeroscope');

  switch (targetType) {
    case 'demo':
      return new DemoVideoProvider();
    case 'huggingface':
      return new HuggingFaceVideoProvider();
    case 'zeroscope':
    default:
      return new ZeroScopeVideoProvider();
  }
}

export function getAllCapabilities(): ProviderCapability[] {
  const zeroscopeProvider = new ZeroScopeVideoProvider();
  const demoProvider = new DemoVideoProvider();
  const hfProvider = new HuggingFaceVideoProvider();

  return [
    zeroscopeProvider.getCapabilities(),
    demoProvider.getCapabilities(),
    hfProvider.getCapabilities(),
  ];
}
