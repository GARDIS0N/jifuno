import { ProviderCapability, ProviderType, VideoGenerationJob, VideoGenerationRequest } from '@/types/video';

export interface IVideoProvider {
  readonly name: string;
  readonly type: ProviderType;
  readonly isRealAI: boolean;

  getCapabilities(): ProviderCapability;
  createJob(request: VideoGenerationRequest): Promise<VideoGenerationJob>;
  checkJobStatus(jobId: string): Promise<VideoGenerationJob>;
}
