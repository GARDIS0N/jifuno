import fs from 'fs';
import path from 'path';
import os from 'os';

let GradioClient: any = null;
async function getGradioClient() {
  if (!GradioClient) {
    try {
      const mod = await (eval('import("@gradio/client")') as Promise<any>);
      GradioClient = mod.Client;
    } catch {
      throw new Error(
        '@gradio/client is currently not installed in the environment. Please run `npm install @gradio/client` or switch to Demo Mode.'
      );
    }
  }
  return GradioClient;
}
import {
  ProviderCapability,
  ProviderType,
  VideoGenerationJob,
  VideoGenerationRequest,
} from '@/types/video';
import { IVideoProvider } from './types';
import { getJob, saveJob, updateJob } from './job-store';
import { saveVideoBuffer } from './video-cache';
import { generateStoryboard } from '../storyboard';
import { concatenateMp4Videos, readMp4Metadata } from '../ffmpeg';

const TEMP_SCENES_DIR = path.join(os.tmpdir(), 'apex-motion-scenes');
if (!fs.existsSync(TEMP_SCENES_DIR)) {
  fs.mkdirSync(TEMP_SCENES_DIR, { recursive: true });
}

export class ZeroScopeVideoProvider implements IVideoProvider {
  readonly name = 'ZeroScope v2 (ZeroGPU AI Diffusion)';
  readonly type: ProviderType = 'zeroscope';
  readonly isRealAI = true;

  private spaceId = 'hysts/zeroscope-v2';
  private modelName = 'cerspense/zeroscope_v2_576w';

  getCapabilities(): ProviderCapability {
    const hasToken = Boolean(process.env.HUGGINGFACE_API_TOKEN && process.env.HUGGINGFACE_API_TOKEN.trim().length > 0);
    return {
      name: this.name,
      providerType: this.type,
      isConfigured: true,
      requiresKey: false,
      supportedAspectRatios: ['16:9', '9:16', '1:1'],
      supportedDurations: [10, 15, 4],
      defaultDuration: 10,
      supportsNegativePrompt: false,
      supportsMultiShot: true,
      defaultModel: this.modelName,
      description:
        'ZeroScope v2 text-to-video diffusion running on Hugging Face ZeroGPU. Uses multi-shot storyboard assembly for seamless >=10s continuous videos.',
      costInfo: hasToken ? 'Free Tier (with personal HF Token priority)' : 'Free ($0.00) via ZeroGPU',
    };
  }

  async createJob(request: VideoGenerationRequest): Promise<VideoGenerationJob> {
    const id = `zs-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

    // Build multi-shot storyboard (3 scenes for 10s, 4 scenes for 15s, 1 scene for 4s)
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
      isDemo: false,
      createdAt: new Date().toISOString(),
      provider: 'zeroscope',
      model: this.modelName,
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

    // Launch background generation
    this.executeMultiShotInference(id, request, storyboard).catch((err) => {
      console.error(`[ZeroScopeProvider] Unhandled generation error for job ${id}:`, err);
    });

    return job;
  }

  async checkJobStatus(jobId: string): Promise<VideoGenerationJob> {
    const job = getJob(jobId);
    if (!job) {
      throw new Error(`Job not found: ${jobId}`);
    }
    return job;
  }

  private async executeMultiShotInference(
    jobId: string,
    request: VideoGenerationRequest,
    storyboard: ReturnType<typeof generateStoryboard>
  ): Promise<void> {
    const generatedClipPaths: string[] = [];
    const jobTmpDir = path.join(TEMP_SCENES_DIR, jobId);

    if (!fs.existsSync(jobTmpDir)) {
      fs.mkdirSync(jobTmpDir, { recursive: true });
    }

    try {
      updateJob(jobId, { status: 'processing', progress: 10 });

      const token = process.env.HUGGINGFACE_API_TOKEN;
      const connectOptions = token && token.trim().length > 0 ? { hf_token: token.trim() as `hf_${string}` } : undefined;

      const ClientClass = await getGradioClient();
      const client = await ClientClass.connect(this.spaceId, connectOptions);
      const totalScenes = storyboard.scenes.length;
      const numSteps = request.inferenceSteps || 28; // Default 28 steps for High quality

      // Generate each scene sequentially
      for (let i = 0; i < totalScenes; i++) {
        const scene = storyboard.scenes[i];
        const scenePercentBase = 15 + Math.round((i / totalScenes) * 65);

        updateJob(jobId, {
          currentScene: scene.sceneNumber,
          sceneStage: `Generating Scene ${scene.sceneNumber}/${totalScenes}: ${scene.title}...`,
          progress: scenePercentBase,
        });

        console.log(`[ZeroScopeProvider] Job ${jobId} - Generating Scene ${scene.sceneNumber}: "${scene.prompt}" (${scene.framesCount} frames, ${numSteps} steps)`);

        const prediction = await client.predict('/run', [
          scene.prompt,
          scene.seedOffset,
          scene.framesCount,
          numSteps,
        ]);

        const data = (prediction as any)?.data;
        if (!data || !Array.isArray(data) || data.length === 0 || !data[0]?.url) {
          throw new Error(`ZeroGPU space returned empty video payload for Scene ${scene.sceneNumber}.`);
        }

        const remoteVideoUrl = data[0].url as string;
        const videoRes = await fetch(remoteVideoUrl);
        if (!videoRes.ok) {
          throw new Error(`Failed to download scene video from ${remoteVideoUrl}: ${videoRes.statusText}`);
        }

        const sceneBuffer = Buffer.from(await videoRes.arrayBuffer());
        const sceneFilePath = path.join(jobTmpDir, `scene_${scene.sceneNumber}.mp4`);
        fs.writeFileSync(sceneFilePath, sceneBuffer);
        generatedClipPaths.push(sceneFilePath);

        console.log(`[ZeroScopeProvider] Scene ${scene.sceneNumber} generated (${sceneBuffer.length} bytes)`);
      }

      // Concatenate scene clips with FFmpeg
      updateJob(jobId, {
        sceneStage: `Assembling ${totalScenes} coherent scenes into final video with FFmpeg...`,
        progress: 88,
      });

      const finalOutputPath = path.join(jobTmpDir, `final_${jobId}.mp4`);
      await concatenateMp4Videos(generatedClipPaths, finalOutputPath);

      if (!fs.existsSync(finalOutputPath)) {
        throw new Error('Final concatenated video could not be assembled by FFmpeg.');
      }

      // Read verified metadata directly from MP4 header
      const metadata = readMp4Metadata(finalOutputPath);
      const finalBuffer = fs.readFileSync(finalOutputPath);

      console.log(`[ZeroScopeProvider] Assembled final video: ${finalBuffer.length} bytes, duration: ${metadata.durationSeconds}s, resolution: ${metadata.width}x${metadata.height}`);

      // Save binary video buffer
      saveVideoBuffer(jobId, finalBuffer, 'video/mp4');

      updateJob(jobId, {
        status: 'completed',
        progress: 100,
        videoUrl: `/api/video/${jobId}`,
        completedAt: new Date().toISOString(),
        sceneStage: 'Video fully generated and verified!',
        actualDuration: metadata.durationSeconds,
        resolution: `${metadata.width}x${metadata.height}`,
        fps: 8,
      });
    } catch (err: unknown) {
      const errMessage = err instanceof Error ? err.message : 'Error executing ZeroGPU multi-shot inference.';
      console.error(`[ZeroScopeProvider] Job ${jobId} failed:`, errMessage);

      updateJob(jobId, {
        status: 'failed',
        progress: 0,
        completedAt: new Date().toISOString(),
        sceneStage: 'Generation failed',
        error: {
          code: 'PROVIDER_ERROR',
          message: errMessage,
          actionableSteps: [
            'ZeroGPU dynamic instances may be experiencing high public demand.',
            'Wait 30-60 seconds and submit the request again.',
            'Or switch to Zero-Budget Demo Mode for instant multi-shot previewing.',
          ],
        },
      });
    } finally {
      // Clean up temporary scene files
      try {
        if (fs.existsSync(jobTmpDir)) {
          fs.rmSync(jobTmpDir, { recursive: true, force: true });
        }
      } catch {
        // Ignore cleanup error
      }
    }
  }
}
