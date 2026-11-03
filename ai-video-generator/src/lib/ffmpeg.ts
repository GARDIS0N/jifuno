import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

const KNOWN_FFMPEG_PATHS = [
  process.env.FFMPEG_PATH,
  'C:\\Program Files\\BlueStacks_nxt\\ffmpeg.exe',
  'ffmpeg',
].filter(Boolean) as string[];

let resolvedFfmpegPath: string | null = null;

export function getFfmpegPath(): string {
  if (resolvedFfmpegPath) return resolvedFfmpegPath;

  for (const p of KNOWN_FFMPEG_PATHS) {
    if (p === 'ffmpeg') {
      resolvedFfmpegPath = 'ffmpeg';
      return 'ffmpeg';
    }
    if (fs.existsSync(p)) {
      resolvedFfmpegPath = p;
      return p;
    }
  }

  // Fallback to 'ffmpeg' in PATH
  return 'ffmpeg';
}

/**
 * Concatenates multiple MP4 video clips into a single continuous MP4 file
 * using FFmpeg stream copy (-c copy) for zero quality loss and instant speed.
 */
export async function concatenateMp4Videos(clipPaths: string[], outputPath: string): Promise<void> {
  if (clipPaths.length === 0) {
    throw new Error('No clips provided for concatenation');
  }

  if (clipPaths.length === 1) {
    fs.copyFileSync(clipPaths[0], outputPath);
    return;
  }

  const ffmpegBin = getFfmpegPath();
  const tmpDir = path.dirname(outputPath);
  const listFilePath = path.join(tmpDir, `concat_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.txt`);

  // Build FFmpeg concat manifest
  const fileLines = clipPaths.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n');
  fs.writeFileSync(listFilePath, fileLines, 'utf-8');

  try {
    await new Promise<void>((resolve, reject) => {
      const proc = spawn(
        ffmpegBin,
        ['-f', 'concat', '-safe', '0', '-i', listFilePath, '-c', 'copy', outputPath, '-y'],
        { stdio: ['ignore', 'pipe', 'pipe'] }
      );

      let stderr = '';
      proc.stderr.on('data', (d) => {
        stderr += d.toString();
      });

      proc.on('error', (err) => {
        reject(new Error(`Failed to spawn FFmpeg at "${ffmpegBin}": ${err.message}`));
      });

      proc.on('close', (code) => {
        if (code === 0 && fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
          resolve();
        } else {
          reject(new Error(stderr || `FFmpeg exited with non-zero code ${code}`));
        }
      });
    });
  } finally {
    try {
      if (fs.existsSync(listFilePath)) fs.unlinkSync(listFilePath);
    } catch {
      // Ignore cleanup error
    }
  }
}

export interface Mp4Metadata {
  durationSeconds: number;
  width: number;
  height: number;
  timescale: number;
}

/**
 * Inspects MP4 binary box structure (mvhd & tkhd) to extract genuine duration and resolution.
 * Pure Node.js implementation: runs in <1ms without any external process overhead.
 */
export function readMp4Metadata(filePathOrBuffer: string | Buffer): Mp4Metadata {
  const data = typeof filePathOrBuffer === 'string' ? fs.readFileSync(filePathOrBuffer) : filePathOrBuffer;

  let durationSeconds = 0;
  let timescale = 1000;
  let width = 576;
  let height = 320;

  // 1. Locate mvhd box for duration & timescale
  const mvhdPos = data.indexOf(Buffer.from('mvhd', 'ascii'));
  if (mvhdPos !== -1 && mvhdPos + 24 <= data.length) {
    const version = data[mvhdPos + 4];
    if (version === 0) {
      timescale = data.readUInt32BE(mvhdPos + 16);
      const durationTicks = data.readUInt32BE(mvhdPos + 20);
      if (timescale > 0) {
        durationSeconds = durationTicks / timescale;
      }
    } else if (version === 1 && mvhdPos + 36 <= data.length) {
      timescale = data.readUInt32BE(mvhdPos + 24);
      const durationTicks = Number(data.readBigUInt64BE(mvhdPos + 28));
      if (timescale > 0) {
        durationSeconds = durationTicks / timescale;
      }
    }
  }

  // 2. Locate tkhd box for display dimensions
  const tkhdPos = data.indexOf(Buffer.from('tkhd', 'ascii'));
  if (tkhdPos !== -1 && tkhdPos >= 4) {
    const boxStart = tkhdPos - 4;
    const boxSize = data.readUInt32BE(boxStart);
    if (boxSize >= 84 && boxStart + boxSize <= data.length) {
      const wRaw = data.readUInt32BE(boxStart + boxSize - 8);
      const hRaw = data.readUInt32BE(boxStart + boxSize - 4);
      const parsedW = wRaw >> 16;
      const parsedH = hRaw >> 16;
      if (parsedW > 0 && parsedH > 0) {
        width = parsedW;
        height = parsedH;
      }
    }
  }

  return {
    durationSeconds: parseFloat(durationSeconds.toFixed(2)),
    width,
    height,
    timescale,
  };
}
