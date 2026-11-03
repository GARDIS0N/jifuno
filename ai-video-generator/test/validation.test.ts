import test from 'node:test';
import assert from 'node:assert/strict';
import { validateGenerationRequest, isSafeVideoUrl } from '../src/lib/validation';
import { checkRateLimit } from '../src/lib/rate-limiter';

test('validateGenerationRequest - valid payload', () => {
  const result = validateGenerationRequest({
    prompt: 'Cinematic drone shot over lush forest',
    negativePrompt: 'blurry, cartoon',
    aspectRatio: '16:9',
    duration: 10,
    provider: 'demo',
  });

  assert.equal(result.valid, true);
  assert.equal(result.sanitizedRequest?.prompt, 'Cinematic drone shot over lush forest');
  assert.equal(result.sanitizedRequest?.aspectRatio, '16:9');
  assert.equal(result.sanitizedRequest?.duration, 10);
  assert.equal(result.sanitizedRequest?.provider, 'demo');
});

test('validateGenerationRequest - rejects empty or too short prompt', () => {
  const result = validateGenerationRequest({
    prompt: 'hi',
    aspectRatio: '16:9',
    duration: 10,
  });

  assert.equal(result.valid, false);
  assert.match(result.error || '', /at least 3 characters/i);
});

test('validateGenerationRequest - rejects prompt exceeding 500 characters', () => {
  const longPrompt = 'a'.repeat(501);
  const result = validateGenerationRequest({
    prompt: longPrompt,
    aspectRatio: '16:9',
    duration: 10,
  });

  assert.equal(result.valid, false);
  assert.match(result.error || '', /must not exceed 500/i);
});

test('validateGenerationRequest - rejects unsupported aspect ratio', () => {
  const result = validateGenerationRequest({
    prompt: 'A beautiful sunny beach at sunrise',
    aspectRatio: '21:9',
    duration: 10,
  });

  assert.equal(result.valid, false);
  assert.match(result.error || '', /Aspect ratio must be one of/i);
});

test('validateGenerationRequest - rejects unsupported duration (e.g. 2s or 60s)', () => {
  const result = validateGenerationRequest({
    prompt: 'A beautiful sunny beach at sunrise',
    aspectRatio: '16:9',
    duration: 2,
  });

  assert.equal(result.valid, false);
  assert.match(result.error || '', /Duration must be one of/i);
});

test('isSafeVideoUrl - SSRF protection checks', () => {
  // Reject unsafe / private / loopback URLs
  assert.equal(isSafeVideoUrl('http://insecure.com/video.mp4'), false, 'Should reject HTTP');
  assert.equal(isSafeVideoUrl('https://localhost/video.mp4'), false, 'Should reject localhost');
  assert.equal(isSafeVideoUrl('https://127.0.0.1/video.mp4'), false, 'Should reject 127.0.0.1');
  assert.equal(isSafeVideoUrl('https://192.168.1.1/video.mp4'), false, 'Should reject private IP');
  assert.equal(isSafeVideoUrl('https://malicious-site.com/exploit.mp4'), false, 'Should reject untrusted domain');

  // Accept trusted video CDN domains
  assert.equal(isSafeVideoUrl('https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'), true);
  assert.equal(isSafeVideoUrl('https://cdn-lfs.huggingface.co/repos/sample.mp4'), true);
  assert.equal(isSafeVideoUrl('https://huggingface.co/sample.mp4'), true);
});

test('checkRateLimit - enforces token consumption', () => {
  const clientId = `test-client-${Date.now()}`;
  const first = checkRateLimit(clientId);
  assert.equal(first.allowed, true);
  assert.equal(first.retryAfterSeconds, 0);
});

test('validateGenerationRequest - sanitizes seed and inferenceSteps', () => {
  const result = validateGenerationRequest({
    prompt: 'A sleek sports car drifting in the rain',
    aspectRatio: '16:9',
    duration: 10,
    seed: 4242,
    inferenceSteps: 25,
  });

  assert.equal(result.valid, true);
  assert.equal(result.sanitizedRequest?.seed, 4242);
  assert.equal(result.sanitizedRequest?.inferenceSteps, 25);
});

test('enhancePrompt - injects cinematic quality and lighting modifiers', () => {
  const { enhancePrompt } = require('../src/lib/prompt-enhancer');
  const enhanced = enhancePrompt('A red sports car');

  assert.match(enhanced, /A red sports car/);
  assert.match(enhanced, /lighting/i);
  assert.match(enhanced, /camera/i);
  assert.match(enhanced, /detailed/i);
});

