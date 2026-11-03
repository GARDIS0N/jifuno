import { ProviderCapability, ProviderType, VideoGenerationJob, VideoGenerationRequest } from '@/types/video';
import { IVideoProvider } from './types';
import { getJob, saveJob, updateJob } from './job-store';
import { saveVideoBuffer } from './video-cache';
import { isSafeVideoUrl } from '../validation';

export class HuggingFaceVideoProvider implements IVideoProvider {
  readonly name = 'Hugging Face Inference Providers';
  readonly type: ProviderType = 'huggingface';
  readonly isRealAI = true;

  private modelId: string;
  private apiToken: string | undefined;

  constructor() {
    this.modelId = process.env.HUGGINGFACE_MODEL_ID || 'ByteDance/AnimateDiff-Lightning';
    this.apiToken = process.env.HUGGINGFACE_API_TOKEN;
  }

  getCapabilities(): ProviderCapability {
    const isConfigured = Boolean(this.apiToken && this.apiToken.trim().length > 0);
    return {
      name: this.name,
      providerType: this.type,
      isConfigured,
      requiresKey: true,
      supportedAspectRatios: ['16:9', '9:16', '1:1'],
      supportedDurations: [10, 15, 4],
      defaultDuration: 10,
      supportsNegativePrompt: true,
      supportsMultiShot: true,
      defaultModel: this.modelId,
      description: 'Hugging Face Inference Providers endpoint for text-to-video diffusion models.',
      costInfo: 'Free tier with rate limits (requires valid HF user token)',
    };
  }

  async createJob(request: VideoGenerationRequest): Promise<VideoGenerationJob> {
    const id = `hf-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

    if (!this.apiToken) {
      const failedJob: VideoGenerationJob = {
        id,
        status: 'failed',
        progress: 0,
        prompt: request.prompt,
        negativePrompt: request.negativePrompt,
        aspectRatio: request.aspectRatio,
        duration: request.duration,
        isDemo: false,
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        provider: 'huggingface',
        model: this.modelId,
        error: {
          code: 'MODEL_UNAVAILABLE',
          message: 'Hugging Face API token is missing.',
          actionableSteps: [
            'Obtain a free User Access Token from https://huggingface.co/settings/tokens',
            'Add HUGGINGFACE_API_TOKEN=your_token to .env.local',
            'Or switch to "Zero-Budget Demo Mode" to test without any credentials.',
          ],
        },
      };
      saveJob(failedJob);
      return failedJob;
    }

    const job: VideoGenerationJob = {
      id,
      status: 'queued',
      progress: 10,
      prompt: request.prompt,
      negativePrompt: request.negativePrompt,
      aspectRatio: request.aspectRatio,
      duration: request.duration,
      isDemo: false,
      createdAt: new Date().toISOString(),
      provider: 'huggingface',
      model: this.modelId,
    };

    saveJob(job);

    // Launch background generation
    this.executeInference(id, request).catch((err) => {
      console.error(`[HuggingFaceProvider] Unhandled generation error for job ${id}:`, err);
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

  private async executeInference(jobId: string, request: VideoGenerationRequest): Promise<void> {
    updateJob(jobId, { status: 'processing', progress: 25 });

    // Try primary Hugging Face Router endpoint
    const endpoint = `https://api-inference.huggingface.co/models/${this.modelId}`;

    const payload: Record<string, unknown> = {
      inputs: request.prompt,
      parameters: {
        negative_prompt: request.negativePrompt,
        num_inference_steps: 25,
      },
    };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiToken}`,
          'Content-Type': 'application/json',
          'x-wait-for-model': 'true',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let errorBodyText = '';
        try {
          errorBodyText = await response.text();
        } catch {
          errorBodyText = response.statusText;
        }

        let parsedError: Record<string, unknown> = {};
        try {
          parsedError = JSON.parse(errorBodyText);
        } catch {
          // not json
        }

        // Quota / Rate limit handling
        if (response.status === 429 || response.status === 402) {
          updateJob(jobId, {
            status: 'failed',
            progress: 0,
            completedAt: new Date().toISOString(),
            error: {
              code: 'QUOTA_EXHAUSTED',
              message: 'Hugging Face free inference quota reached or rate limit exceeded.',
              actionableSteps: [
                'Wait a few minutes before trying your next generation.',
                'Switch to Demo Mode to test interface controls with simulated footage.',
                'Check your usage at https://huggingface.co/settings/billing',
              ],
            },
          });
          return;
        }

        // Cold start loading
        if (response.status === 503) {
          const estimatedTime = (parsedError.estimated_time as number) || 30;
          updateJob(jobId, {
            status: 'processing',
            progress: 40,
            error: {
              code: 'MODEL_UNAVAILABLE',
              message: `Model is warming up on Hugging Face (estimated ~${Math.round(estimatedTime)}s).`,
              actionableSteps: [
                'The model is currently loading onto a GPU instance.',
                'Please wait a moment and retry.',
              ],
            },
          });
          return;
        }

        // Model not found or not supporting serverless
        if (response.status === 404 || response.status === 400) {
          updateJob(jobId, {
            status: 'failed',
            progress: 0,
            completedAt: new Date().toISOString(),
            error: {
              code: 'MODEL_UNAVAILABLE',
              message: `Model "${this.modelId}" is not currently available on Hugging Face free serverless inference.`,
              actionableSteps: [
                'Configure an active community text-to-video model in HUGGINGFACE_MODEL_ID.',
                'Use Demo Mode to test the full pipeline and UI without remote GPU hosting.',
                'Or connect an inference endpoint/Space supporting CogVideoX or AnimateDiff.',
              ],
            },
          });
          return;
        }

        // Generic error
        updateJob(jobId, {
          status: 'failed',
          progress: 0,
          completedAt: new Date().toISOString(),
          error: {
            code: 'PROVIDER_ERROR',
            message: (parsedError.error as string) || `Hugging Face API returned error ${response.status}`,
            actionableSteps: [
              'Verify your Hugging Face API key is valid.',
              'Switch to Demo Mode for instant local testing.',
            ],
          },
        });
        return;
      }

      // Check Content-Type of response
      const contentType = response.headers.get('content-type') || '';

      if (contentType.includes('video/') || contentType.includes('application/octet-stream')) {
        // Video bytes returned directly
        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        saveVideoBuffer(jobId, buffer, 'video/mp4');

        updateJob(jobId, {
          status: 'completed',
          progress: 100,
          videoUrl: `/api/video/${jobId}`,
          completedAt: new Date().toISOString(),
        });
        return;
      }

      // If JSON returned with URL or base64
      if (contentType.includes('application/json')) {
        const jsonResult = await response.json();
        const candidateUrl = jsonResult.video_url || jsonResult[0]?.video_url || jsonResult.output;

        if (typeof candidateUrl === 'string' && isSafeVideoUrl(candidateUrl)) {
          updateJob(jobId, {
            status: 'completed',
            progress: 100,
            videoUrl: candidateUrl,
            completedAt: new Date().toISOString(),
          });
          return;
        }

        // If returned base64 string
        if (typeof jsonResult.video === 'string') {
          const buffer = Buffer.from(jsonResult.video, 'base64');
          saveVideoBuffer(jobId, buffer, 'video/mp4');
          updateJob(jobId, {
            status: 'completed',
            progress: 100,
            videoUrl: `/api/video/${jobId}`,
            completedAt: new Date().toISOString(),
          });
          return;
        }
      }

      // Unrecognized format
      updateJob(jobId, {
        status: 'failed',
        progress: 0,
        completedAt: new Date().toISOString(),
        error: {
          code: 'PROVIDER_ERROR',
          message: 'Received unexpected response format from Hugging Face model.',
          actionableSteps: [
            'Ensure the selected model outputs MP4 video or base64 video.',
            'Switch to Demo Mode for simulated previews.',
          ],
        },
      });
    } catch (err: unknown) {
      const errMessage = err instanceof Error ? err.message : 'Network error during inference request.';
      updateJob(jobId, {
        status: 'failed',
        progress: 0,
        completedAt: new Date().toISOString(),
        error: {
          code: 'TIMEOUT',
          message: errMessage,
          actionableSteps: [
            'Check your internet connection.',
            'Hugging Face serverless inference may be experiencing elevated load.',
            'Retry or switch to Demo Mode.',
          ],
        },
      });
    }
  }
}
