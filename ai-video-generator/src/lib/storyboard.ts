export interface StoryboardScene {
  sceneNumber: number;
  shotType: 'establishing' | 'motion' | 'close' | 'climax';
  title: string;
  description: string;
  prompt: string;
  durationSeconds: number;
  framesCount: number;
  seedOffset: number;
}

export interface Storyboard {
  totalDurationSeconds: number;
  scenesCount: number;
  scenes: StoryboardScene[];
  continuityAnchor: string;
}

/**
 * Creates a coherent multi-shot storyboard from a user prompt,
 * dividing the duration into consecutive cinematic scenes that tell a continuous story.
 */
export function generateStoryboard(
  basePrompt: string,
  targetDuration: number = 10,
  baseSeed?: number
): Storyboard {
  const seed = baseSeed ?? Math.floor(Math.random() * 1000000);
  const trimmed = basePrompt.trim().replace(/[.,;]+$/, '');

  // 1. Single-shot mode (4 seconds)
  if (targetDuration <= 4) {
    return {
      totalDurationSeconds: 4.0,
      scenesCount: 1,
      continuityAnchor: trimmed,
      scenes: [
        {
          sceneNumber: 1,
          shotType: 'establishing',
          title: 'Full Sequence',
          description: 'Single continuous cinematic take',
          prompt: `${trimmed}, wide cinematic establishing shot, photorealistic volumetric lighting, smooth tracking camera, 8k resolution, masterpiece`,
          durationSeconds: 4.0,
          framesCount: 32, // 32 frames at 8fps = 4.0s
          seedOffset: seed,
        },
      ],
    };
  }

  // 2. 15-second mode (4 scenes x ~3.75s)
  if (targetDuration >= 14) {
    return {
      totalDurationSeconds: 15.0,
      scenesCount: 4,
      continuityAnchor: trimmed,
      scenes: [
        {
          sceneNumber: 1,
          shotType: 'establishing',
          title: 'Scene 1: Establishing Shot',
          description: 'Wide environmental setting introducing the subject and atmosphere',
          prompt: `Wide establishing shot of ${trimmed}, epic landscape environment, volumetric morning sunlight, slow cinematic drone dolly in, photorealistic, 8k textures`,
          durationSeconds: 3.75,
          framesCount: 30,
          seedOffset: seed,
        },
        {
          sceneNumber: 2,
          shotType: 'motion',
          title: 'Scene 2: Tracking Action',
          description: 'Medium shot following subject movement and natural physics',
          prompt: `Medium tracking shot of same ${trimmed}, active fluid motion, detailed textures and realistic physics, continuous lighting, smooth gimbal tracking`,
          durationSeconds: 3.75,
          framesCount: 30,
          seedOffset: seed + 101,
        },
        {
          sceneNumber: 3,
          shotType: 'close',
          title: 'Scene 3: Dynamic Detail',
          description: 'Detailed focus highlighting expression, material texture, and lighting',
          prompt: `Detailed cinematic close-up of same ${trimmed}, shallow depth of field, intricate photorealistic surface details, cinematic rim lighting, 35mm film aesthetic`,
          durationSeconds: 3.75,
          framesCount: 30,
          seedOffset: seed + 202,
        },
        {
          sceneNumber: 4,
          shotType: 'climax',
          title: 'Scene 4: Climactic Finale',
          description: 'Heroic sweeping shot bringing the sequence to a majestic conclusion',
          prompt: `Dramatic low-angle hero shot of same ${trimmed}, epic cinematic conclusion, sweeping camera orbit, breathtaking golden hour atmosphere, masterpiece`,
          durationSeconds: 3.75,
          framesCount: 30,
          seedOffset: seed + 303,
        },
      ],
    };
  }

  // 3. Default: 10-second mode (3 scenes x 3.5s = 10.5 seconds guaranteed)
  return {
    totalDurationSeconds: 10.5,
    scenesCount: 3,
    continuityAnchor: trimmed,
    scenes: [
      {
        sceneNumber: 1,
        shotType: 'establishing',
        title: 'Scene 1: Establishing Shot',
        description: 'Wide cinematic establishing shot introducing the subject and setting the scene',
        prompt: `Wide cinematic establishing shot of ${trimmed}, rich environmental depth, atmospheric volumetric lighting, slow smooth dolly in, 8k resolution, masterpiece`,
        durationSeconds: 3.5,
        framesCount: 28, // 28 frames at 8fps = 3.5s
        seedOffset: seed,
      },
      {
        sceneNumber: 2,
        shotType: 'motion',
        title: 'Scene 2: Action Continuation',
        description: 'Medium tracking shot following continuous natural movement and physics',
        prompt: `Medium tracking camera shot of same ${trimmed}, fluid kinetic motion, authentic physical movement, consistent lighting and colors, smooth steadycam, detailed`,
        durationSeconds: 3.5,
        framesCount: 28,
        seedOffset: seed + 101,
      },
      {
        sceneNumber: 3,
        shotType: 'close',
        title: 'Scene 3: Climax & Resolution',
        description: 'Dynamic close perspective focusing on fine details and graceful ending motion',
        prompt: `Dynamic cinematic close perspective of same ${trimmed}, shallow depth of field, crisp textures and natural highlights, gentle camera pan out, photorealistic finish`,
        durationSeconds: 3.5,
        framesCount: 28,
        seedOffset: seed + 202,
      },
    ],
  };
}
