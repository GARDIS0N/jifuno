import { ProviderCapability, ProviderType, VideoGenerationJob, VideoGenerationRequest } from '@/types/video';
import { IVideoProvider } from './types';
import { getJob, saveJob, updateJob } from './job-store';
import { generateStoryboard } from '../storyboard';

// Royalty-free public domain sample videos (>=10s duration) categorized by aspect ratio for demonstration testing
const DEMO_VIDEOS: Record<string, { url: string; duration: number }> = {
  '16:9': {
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    duration: 15.0,
  },
  '9:16': {
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    duration: 15.0,
  },
  '1:1': {
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
    duration: 15.0,
  },
};

export class DemoVideoProvider implements IVideoProvider {
  readonly name = 'Zero-Budget Demo Mode';
  readonly type: ProviderType = 'demo';
  readonly isRealAI = false;

  getCapabilities(): ProviderCapability {
    return {
      name: this.name,
      providerType: this.type,
      isConfigured: true,
      requiresKey: false,
      supportedAspectRatios: ['16:9', '9:16', '1:1'],
      supportedDurations: [10, 15, 4],
      defaultDuration: 10,
      supportsNegativePrompt: true,
      supportsMultiShot: true,
      defaultModel: 'simulated-prototype-v1 (Demo Mode)',
      description:
        'Zero-budget simulated pipeline. Allows testing UI, multi-shot storyboard controls, and polling without API credentials or credits.',
      costInfo: 'Free ($0.00 / KSh 0)',
    };
  }

  async createJob(request: VideoGenerationRequest): Promise<VideoGenerationJob> {
    const id = `demo-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    const storyboard = generateStoryboard(request.prompt, request.duration, request.seed);

    const job: VideoGenerationJob = {
      id,
      status: 'queued',
      progress: 5,
      prompt: request.prompt,
      negativePrompt: request.negativePrompt,
      aspectRatio: request.aspectRatio,
      duration: request.duration,
      qualityPreset: request.qualityPreset || 'high',
      mode: request.mode || 'text-to-video',
      startImage: request.startImage,
      seed: request.seed ?? Math.floor(Math.random() * 2147483647),
      inferenceSteps: request.inferenceSteps ?? 28,
      isDemo: true,
      createdAt: new Date().toISOString(),
      provider: 'demo',
      model: 'Simulated Multi-Shot Demo Pipeline',
      scenesCount: storyboard.scenesCount,
      currentScene: 1,
      sceneStage: 'Preparing multi-shot storyboard...',
      storyboard: storyboard.scenes.map((s) => ({
        sceneNumber: s.sceneNumber,
        shotType: s.shotType,
        title: s.title,
        description: s.description,
        durationSeconds: s.durationSeconds,
      })),
    };

    saveJob(job);

    // Asynchronously simulate multi-shot workflow
    this.simulatePipeline(id, request.aspectRatio, storyboard);

    return job;
  }

  async checkJobStatus(jobId: string): Promise<VideoGenerationJob> {
    const job = getJob(jobId);
    if (!job) {
      throw new Error(`Job not found: ${jobId}`);
    }
    return job;
  }

  private simulatePipeline(
    jobId: string,
    aspectRatio: string,
    storyboard: ReturnType<typeof generateStoryboard>
  ): void {
    const totalScenes = storyboard.scenes.length;

    // Simulate Scene 1
    setTimeout(() => {
      const job = getJob(jobId);
      if (!job || job.status === 'failed') return;
      updateJob(jobId, {
        status: 'processing',
        currentScene: 1,
        sceneStage: `Generating Scene 1/${totalScenes}: Establishing Shot...`,
        progress: 25,
      });

      // Simulate Scene 2
      setTimeout(() => {
        const j2 = getJob(jobId);
        if (!j2 || j2.status === 'failed') return;
        updateJob(jobId, {
          currentScene: Math.min(2, totalScenes),
          sceneStage: `Generating Scene 2/${totalScenes}: Tracking Action...`,
          progress: 55,
        });

        // Simulate Scene 3 / Assembly
        setTimeout(() => {
          const j3 = getJob(jobId);
          if (!j3 || j3.status === 'failed') return;
          updateJob(jobId, {
            currentScene: totalScenes,
            sceneStage: `Assembling ${totalScenes} scenes into final video with FFmpeg...`,
            progress: 85,
          });

          // Final completion
          setTimeout(() => {
            const j4 = getJob(jobId);
            if (!j4 || j4.status === 'failed') return;

            const sampleVideo = DEMO_VIDEOS[aspectRatio] || DEMO_VIDEOS['16:9'];
            updateJob(jobId, {
              status: 'completed',
              progress: 100,
              videoUrl: sampleVideo.url,
              completedAt: new Date().toISOString(),
              sceneStage: 'Video fully generated and verified!',
              actualDuration: sampleVideo.duration,
              resolution: '1280x720',
              fps: 24,
            });
          }, 1200);
        }, 1500);
      }, 1500);
    }, 1200);
  }
}
