import { VideoGenerationJob } from '@/types/video';

// In-memory job store for prototype and local runtime
declare global {
  // eslint-disable-next-line no-var
  var __VIDEO_JOB_STORE__: Map<string, VideoGenerationJob> | undefined;
}

const jobStore: Map<string, VideoGenerationJob> =
  global.__VIDEO_JOB_STORE__ ?? new Map<string, VideoGenerationJob>();

if (process.env.NODE_ENV !== 'production') {
  global.__VIDEO_JOB_STORE__ = jobStore;
}

export function saveJob(job: VideoGenerationJob): void {
  jobStore.set(job.id, job);

  // Auto clean-up jobs older than 2 hours to avoid memory growth
  if (jobStore.size > 200) {
    const twoHoursAgo = Date.now() - 2 * 60 * 60 * 1000;
    jobStore.forEach((j, id) => {
      if (new Date(j.createdAt).getTime() < twoHoursAgo) {
        jobStore.delete(id);
      }
    });
  }
}

export function getJob(id: string): VideoGenerationJob | undefined {
  return jobStore.get(id);
}

export function updateJob(id: string, updates: Partial<VideoGenerationJob>): VideoGenerationJob | undefined {
  const existing = jobStore.get(id);
  if (!existing) return undefined;
  const updated: VideoGenerationJob = {
    ...existing,
    ...updates,
  };
  jobStore.set(id, updated);
  return updated;
}
