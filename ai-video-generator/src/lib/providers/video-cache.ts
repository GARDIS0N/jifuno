// In-memory buffer store for generated video bytes
declare global {
  // eslint-disable-next-line no-var
  var __VIDEO_BUFFER_STORE__: Map<string, { buffer: Buffer; contentType: string }> | undefined;
}

const bufferStore: Map<string, { buffer: Buffer; contentType: string }> =
  global.__VIDEO_BUFFER_STORE__ ?? new Map<string, { buffer: Buffer; contentType: string }>();

if (process.env.NODE_ENV !== 'production') {
  global.__VIDEO_BUFFER_STORE__ = bufferStore;
}

export function saveVideoBuffer(jobId: string, buffer: Buffer, contentType: string = 'video/mp4'): void {
  bufferStore.set(jobId, { buffer, contentType });
  // Clean up if store grows over 20 items to prevent RAM exhaustion
  if (bufferStore.size > 20) {
    const firstKey = bufferStore.keys().next().value;
    if (firstKey) bufferStore.delete(firstKey);
  }
}

export function getVideoBuffer(jobId: string): { buffer: Buffer; contentType: string } | undefined {
  return bufferStore.get(jobId);
}
