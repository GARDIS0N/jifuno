import { AspectRatio, ProviderType, QualityPreset, VideoGenerationRequest } from '@/types/video';

const ALLOWED_ASPECT_RATIOS: AspectRatio[] = ['16:9', '9:16', '1:1'];
const ALLOWED_DURATIONS = [10, 15, 4];
const ALLOWED_QUALITY_PRESETS: QualityPreset[] = ['standard', 'high', 'ultra'];
const MAX_PROMPT_LENGTH = 500;
const MIN_PROMPT_LENGTH = 3;

export interface ValidationResult {
  valid: boolean;
  error?: string;
  sanitizedRequest?: VideoGenerationRequest;
}

export function validateGenerationRequest(body: unknown): ValidationResult {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Request body must be a valid JSON object.' };
  }

  const {
    prompt,
    negativePrompt,
    aspectRatio,
    duration,
    qualityPreset,
    provider,
    modelId,
    mode,
    startImage,
    seed,
    inferenceSteps,
  } = body as Record<string, unknown>;

  if (typeof prompt !== 'string') {
    return { valid: false, error: 'Prompt is required and must be text.' };
  }

  const trimmedPrompt = prompt.trim();
  if (trimmedPrompt.length < MIN_PROMPT_LENGTH) {
    return { valid: false, error: `Prompt must be at least ${MIN_PROMPT_LENGTH} characters long.` };
  }

  if (trimmedPrompt.length > MAX_PROMPT_LENGTH) {
    return { valid: false, error: `Prompt must not exceed ${MAX_PROMPT_LENGTH} characters.` };
  }

  if (typeof aspectRatio !== 'string' || !ALLOWED_ASPECT_RATIOS.includes(aspectRatio as AspectRatio)) {
    return { valid: false, error: `Aspect ratio must be one of: ${ALLOWED_ASPECT_RATIOS.join(', ')}.` };
  }

  // Duration validation: Default to 10s if not specified, allow 10s, 15s, and 4s
  const numDuration = duration !== undefined && duration !== null ? Number(duration) : 10;
  if (!ALLOWED_DURATIONS.includes(numDuration)) {
    return {
      valid: false,
      error: `Duration must be one of: ${ALLOWED_DURATIONS.join(', ')} seconds (Default: 10s).`,
    };
  }

  // Quality preset validation: Map preset to appropriate inference steps
  const sanitizedQuality: QualityPreset =
    typeof qualityPreset === 'string' && ALLOWED_QUALITY_PRESETS.includes(qualityPreset as QualityPreset)
      ? (qualityPreset as QualityPreset)
      : 'high';

  let sanitizedSteps = 28; // Default 'high' quality
  if (sanitizedQuality === 'standard') {
    sanitizedSteps = 20;
  } else if (sanitizedQuality === 'ultra') {
    sanitizedSteps = 36;
  }

  // If user passed custom inference steps explicitly in advanced settings
  if (inferenceSteps !== undefined && inferenceSteps !== null) {
    const parsedSteps = Number(inferenceSteps);
    if (!isNaN(parsedSteps)) {
      sanitizedSteps = Math.min(40, Math.max(12, Math.floor(parsedSteps)));
    }
  }

  let sanitizedNegative: string | undefined;
  if (negativePrompt !== undefined && negativePrompt !== null) {
    if (typeof negativePrompt !== 'string') {
      return { valid: false, error: 'Negative prompt must be text if provided.' };
    }
    sanitizedNegative = negativePrompt.trim().slice(0, MAX_PROMPT_LENGTH);
  }

  let sanitizedSeed: number | undefined;
  if (seed !== undefined && seed !== null && seed !== '') {
    const parsedSeed = Number(seed);
    if (!isNaN(parsedSeed) && parsedSeed >= 0 && parsedSeed <= 2147483647) {
      sanitizedSeed = Math.floor(parsedSeed);
    }
  }

  const sanitizedProvider: ProviderType =
    provider === 'huggingface' || provider === 'zeroscope' || provider === 'demo'
      ? (provider as ProviderType)
      : 'zeroscope';

  const sanitizedMode = mode === 'image-to-video' ? 'image-to-video' : 'text-to-video';
  const sanitizedStartImage = typeof startImage === 'string' && startImage.length > 10 ? startImage : undefined;
  const sanitizedModelId = typeof modelId === 'string' ? modelId : undefined;

  return {
    valid: true,
    sanitizedRequest: {
      prompt: trimmedPrompt,
      negativePrompt: sanitizedNegative,
      aspectRatio: aspectRatio as AspectRatio,
      duration: numDuration,
      qualityPreset: sanitizedQuality,
      provider: sanitizedProvider,
      modelId: sanitizedModelId,
      mode: sanitizedMode,
      startImage: sanitizedStartImage,
      seed: sanitizedSeed,
      inferenceSteps: sanitizedSteps,
    },
  };
}

/**
 * Validates external URLs to prevent SSRF (Server-Side Request Forgery).
 * Only allows safe HTTPS URLs from trusted domains (e.g., huggingface.co, hf.space).
 */
export function isSafeVideoUrl(urlString: string): boolean {
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== 'https:') {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '0.0.0.0' ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.internal')
    ) {
      return false;
    }

    // Allow trusted AI hosting domains
    const trustedDomains = ['huggingface.co', 'hf.space', 'googleapis.com'];
    return trustedDomains.some((d) => hostname === d || hostname.endsWith(`.${d}`));
  } catch {
    return false;
  }
}
