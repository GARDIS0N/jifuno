/**
 * Advanced Cinematic Prompt Enhancement Engine for Video Diffusion.
 * Transforms concise user concepts into rich, camera-directed instructions
 * with explicit lighting, material textures, temporal stability, and camera dynamics.
 */

export interface EnhancedPromptBreakdown {
  fullPrompt: string;
  subject: string;
  motion: string;
  environment: string;
  lighting: string;
  camera: string;
  cinematography: string;
}

export function analyzeAndEnhancePrompt(basePrompt: string): EnhancedPromptBreakdown {
  const trimmed = basePrompt.trim().replace(/[.,;]+$/, '');
  if (!trimmed) {
    return {
      fullPrompt: '',
      subject: '',
      motion: '',
      environment: '',
      lighting: '',
      camera: '',
      cinematography: '',
    };
  }

  const lower = trimmed.toLowerCase();

  // 1. Subject extraction
  const subject = trimmed;

  // 2. Motion dynamics
  let motion = 'fluid natural motion, realistic weight and physical interaction';
  if (lower.includes('running') || lower.includes('walking') || lower.includes('gallop')) {
    motion = 'smooth biomechanical stride, natural ground contact, realistic momentum';
  } else if (lower.includes('flying') || lower.includes('soaring') || lower.includes('drone')) {
    motion = 'graceful aerodynamic glide, subtle atmospheric turbulence, smooth velocity';
  } else if (lower.includes('water') || lower.includes('ocean') || lower.includes('wave') || lower.includes('river')) {
    motion = 'physically accurate fluid dynamics, micro-splashes, refractive surface ripples';
  } else if (lower.includes('car') || lower.includes('vehicle') || lower.includes('speed')) {
    motion = 'dynamic vehicular acceleration, suspension compression, tire grip on asphalt';
  }

  // 3. Environment & Atmosphere
  let environment = 'rich depth of field, authentic environmental atmosphere';
  if (lower.includes('space') || lower.includes('planet') || lower.includes('galaxy') || lower.includes('astronaut')) {
    environment = 'deep cosmic expanse, stellar dust nebulae, distant star field';
  } else if (lower.includes('forest') || lower.includes('nature') || lower.includes('mountain')) {
    environment = 'lush organic landscape, gentle airborne foliage, rich canopy depth';
  } else if (lower.includes('city') || lower.includes('street') || lower.includes('cyberpunk')) {
    environment = 'detailed urban cityscape, atmospheric haze, reflective wet ground textures';
  }

  // 4. Lighting & Time of Day
  let lighting = 'cinematic volumetric lighting with natural shadows';
  if (lower.includes('night') || lower.includes('dark')) {
    lighting = 'moody low-key chiaroscuro lighting, ambient rim light, deep contrast';
  } else if (lower.includes('sunset') || lower.includes('golden') || lower.includes('sunrise')) {
    lighting = 'warm golden hour sunbeams, soft lens flares, amber atmospheric glow';
  } else if (lower.includes('neon') || lower.includes('cyber')) {
    lighting = 'vibrant neon illumination, chromatic edge reflections, soft bloom';
  }

  // 5. Camera Framing & Direction
  let camera = 'slow cinematic tracking camera, steady gimbal pan';
  if (lower.includes('close') || lower.includes('face') || lower.includes('portrait')) {
    camera = 'intimate shallow depth-of-field close-up, subtle rack focus, 85mm portrait lens';
  } else if (lower.includes('wide') || lower.includes('landscape') || lower.includes('aerial')) {
    camera = 'sweeping cinematic wide-angle shot, slow dolly forward, 24mm anamorphic lens';
  }

  // 6. Cinematography & Textures
  const cinematography =
    'photorealistic, highly detailed textures, 35mm film aesthetic, clean temporal consistency, 8k resolution, masterpiece';

  // Assemble coherent prompt preserving the user's primary vision
  const fullPrompt = `${subject}, ${motion}, ${environment}, ${lighting}, ${camera}, ${cinematography}`;

  return {
    fullPrompt,
    subject,
    motion,
    environment,
    lighting,
    camera,
    cinematography,
  };
}

export function enhancePrompt(basePrompt: string): string {
  return analyzeAndEnhancePrompt(basePrompt).fullPrompt;
}

export const NEGATIVE_PROMPT_PRESETS = [
  {
    name: 'Quality & Detail Guard',
    tag: 'Artifacts',
    content:
      'blurry, low resolution, noise, pixelated, heavy compression artifacts, bad anatomy, deformed limbs, floating artifacts, poorly rendered textures',
  },
  {
    name: 'Motion Stability Guard',
    tag: 'Temporal',
    content:
      'flickering, jittery motion, abrupt morphing, frame stutter, ghosting, duplicated objects, jerky camera, unnatural warping, chaotic movement',
  },
  {
    name: 'Realism & Cinema Guard',
    tag: 'Anti-CGI',
    content:
      'cartoon, anime, 3d render, plastic skin, flat lighting, oversaturated, amateur footage, watermark, subtitle, overlay, border, logo',
  },
];
