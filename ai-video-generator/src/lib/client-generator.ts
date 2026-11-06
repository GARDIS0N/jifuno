import { AspectRatio, VideoGenerationJob, VideoGenerationRequest } from '@/types/video';
import { generateStoryboard } from './storyboard';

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

export async function runClientGeneration(
  request: VideoGenerationRequest,
  onProgress: (job: VideoGenerationJob) => void
): Promise<VideoGenerationJob> {
  const id = `gh-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
  const storyboard = generateStoryboard(request.prompt, request.duration, request.seed);

  let job: VideoGenerationJob = {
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
    provider: request.provider || 'demo',
    model: request.modelId || 'Higgsfield Client Pipeline (GitHub Pages)',
    scenesCount: storyboard.scenesCount,
    currentScene: 1,
    sceneStage: 'Preparing multi-shot storyboard in browser...',
    storyboard: storyboard.scenes.map((s) => ({
      sceneNumber: s.sceneNumber,
      shotType: s.shotType,
      title: s.title,
      description: s.description,
      durationSeconds: s.durationSeconds,
    })),
  };

  onProgress(job);

  // Progressive scene simulation in the browser
  const totalScenes = storyboard.scenes.length;
  for (let sceneIdx = 0; sceneIdx < totalScenes; sceneIdx++) {
    const scene = storyboard.scenes[sceneIdx];
    await new Promise((r) => setTimeout(r, 1000));

    job = {
      ...job,
      status: 'processing',
      currentScene: scene.sceneNumber,
      sceneStage: `Rendering Scene ${scene.sceneNumber}/${totalScenes}: "${scene.title}" (${scene.shotType} shot)...`,
      progress: Math.round(((sceneIdx + 0.4) / totalScenes) * 85),
    };
    onProgress(job);

    await new Promise((r) => setTimeout(r, 1200));
    job = {
      ...job,
      progress: Math.round(((sceneIdx + 1) / totalScenes) * 85),
    };
    onProgress(job);
  }

  // Final assembly
  job = {
    ...job,
    sceneStage: 'Assembling multi-shot sequence into continuous video stream...',
    progress: 92,
  };
  onProgress(job);
  await new Promise((r) => setTimeout(r, 800));

  const fallback = DEMO_VIDEOS[request.aspectRatio] || DEMO_VIDEOS['16:9'];
  job = {
    ...job,
    status: 'completed',
    progress: 100,
    videoUrl: fallback.url,
    completedAt: new Date().toISOString(),
    sceneStage: `Completed: ${totalScenes} scenes produced (${job.duration}s stream).`,
  };
  onProgress(job);

  return job;
}
