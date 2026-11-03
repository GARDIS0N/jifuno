import test from 'node:test';
import assert from 'node:assert/strict';
import { DemoVideoProvider } from '../src/lib/providers/demo-provider';
import { HuggingFaceVideoProvider } from '../src/lib/providers/huggingface-provider';
import { getProvider } from '../src/lib/providers/index';
import { getJob } from '../src/lib/providers/job-store';

test('DemoVideoProvider - capabilities and zero-budget guarantees', () => {
  const provider = new DemoVideoProvider();
  const caps = provider.getCapabilities();

  assert.equal(provider.isRealAI, false);
  assert.equal(caps.requiresKey, false);
  assert.equal(caps.isConfigured, true);
  assert.deepEqual(caps.supportedAspectRatios, ['16:9', '9:16', '1:1']);
  assert.deepEqual(caps.supportedDurations, [10, 15, 4]);
  assert.match(caps.costInfo, /free/i);
});

test('DemoVideoProvider - creates job with demo metadata and tracks stages', async () => {
  const provider = new DemoVideoProvider();
  const job = await provider.createJob({
    prompt: 'Photorealistic cyberpunk street in rainy night',
    aspectRatio: '16:9',
    duration: 10,
    provider: 'demo',
  });

  assert.ok(job.id.startsWith('demo-'));
  assert.equal(job.isDemo, true);
  assert.equal(job.status, 'queued');
  assert.equal(job.prompt, 'Photorealistic cyberpunk street in rainy night');

  const retrieved = await provider.checkJobStatus(job.id);
  assert.equal(retrieved.id, job.id);
});

test('HuggingFaceVideoProvider - handles missing token gracefully with actionable guidance', async () => {
  // Ensure token is undefined for test
  const originalToken = process.env.HUGGINGFACE_API_TOKEN;
  delete process.env.HUGGINGFACE_API_TOKEN;

  const provider = new HuggingFaceVideoProvider();
  const caps = provider.getCapabilities();
  assert.equal(caps.isConfigured, false);
  assert.equal(caps.requiresKey, true);

  const failedJob = await provider.createJob({
    prompt: 'Realistic mountain river',
    aspectRatio: '16:9',
    duration: 10,
    provider: 'huggingface',
  });

  assert.equal(failedJob.status, 'failed');
  assert.equal(failedJob.error?.code, 'MODEL_UNAVAILABLE');
  assert.ok(failedJob.error?.actionableSteps.length > 0);

  // Restore token
  if (originalToken) process.env.HUGGINGFACE_API_TOKEN = originalToken;
});

test('ZeroScopeVideoProvider - capabilities verify real AI and free ZeroGPU tier', () => {
  const { ZeroScopeVideoProvider } = require('../src/lib/providers/zeroscope-provider');
  const provider = new ZeroScopeVideoProvider();
  const caps = provider.getCapabilities();

  assert.equal(provider.isRealAI, true);
  assert.equal(caps.requiresKey, false);
  assert.equal(caps.isConfigured, true);
  assert.match(caps.defaultModel, /zeroscope/i);
  assert.match(caps.costInfo, /free/i);
});

test('Provider Factory - correctly resolves demo, zeroscope, and huggingface adapters', () => {
  const demo = getProvider('demo');
  assert.equal(demo.type, 'demo');

  const zs = getProvider('zeroscope');
  assert.equal(zs.type, 'zeroscope');

  const hf = getProvider('huggingface');
  assert.equal(hf.type, 'huggingface');
});

test('generateStoryboard - builds coherent multi-shot scenes for >=10s duration', () => {
  const { generateStoryboard } = require('../src/lib/storyboard');
  const plan = generateStoryboard('A lone astronaut walking on red Martian dunes', 10, 1234);

  assert.ok(plan.totalDurationSeconds >= 10, 'Target duration should produce >= 10s total duration');
  assert.ok(plan.scenes.length >= 3, '10s target should produce at least 3 scenes');
  assert.ok(plan.scenes.reduce((acc: number, s: any) => acc + s.durationSeconds, 0) >= 10, 'Total scene duration should be >= 10s');
  assert.equal(plan.scenes[0].shotType, 'establishing');
  assert.equal(plan.scenes[1].shotType, 'motion');
});

test('FFmpeg & MP4 Inspector - accurately parses real MP4 metadata', async () => {
  const path = require('path');
  const { readMp4Metadata } = require('../src/lib/ffmpeg');
  const sampleMp4 = path.join(__dirname, 'output-real.mp4');

  const meta = readMp4Metadata(sampleMp4);
  assert.ok(meta.durationSeconds > 0, 'Duration must be greater than 0');
  assert.ok(meta.width > 0, 'Width must be greater than 0');
  assert.ok(meta.height > 0, 'Height must be greater than 0');
});

test('FFmpeg - concatenates multi-shot clips into >=10s video with verified metadata', async () => {
  const path = require('path');
  const fs = require('fs');
  const { concatenateMp4Videos, readMp4Metadata } = require('../src/lib/ffmpeg');
  const sampleMp4 = path.join(__dirname, 'output-real.mp4');
  const outputPath = path.join(__dirname, 'temp-concat-test.mp4');

  try {
    // Concatenate 4 copies of 3.0s sample (12.0s total)
    await concatenateMp4Videos([sampleMp4, sampleMp4, sampleMp4, sampleMp4], outputPath);
    assert.ok(fs.existsSync(outputPath), 'Output file should exist');

    const meta = readMp4Metadata(outputPath);
    assert.ok(meta.durationSeconds >= 10, `Duration should be >= 10s, got ${meta.durationSeconds}s`);
    assert.equal(meta.width, 576);
    assert.equal(meta.height, 320);
  } finally {
    if (fs.existsSync(outputPath)) {
      fs.unlinkSync(outputPath);
    }
  }
});

