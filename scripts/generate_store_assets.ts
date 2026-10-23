/**
 * PNG Generator for Jifuno Android PWA & Google Play Store Assets
 * Generates valid PNG images using Node.js zlib standard library:
 * - public/icon-192.png (192x192)
 * - public/icon-512.png (512x512)
 * - public/icon-maskable-512.png (512x512)
 * - store-assets/feature-graphic.png (1024x500)
 * - store-assets/screenshot-1.png (1080x1920)
 * - store-assets/screenshot-2.png (1080x1920)
 * - store-assets/screenshot-3.png (1080x1920)
 * - store-assets/screenshot-4.png (1080x1920)
 */

import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function createCrcTable(): Uint32Array {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) c = 0xedb88320 ^ (c >>> 1);
      else c = c >>> 1;
    }
    table[n] = c;
  }
  return table;
}

const CRC_TABLE = createCrcTable();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function writePng(
  width: number,
  height: number,
  pixelFn: (x: number, y: number) => [number, number, number, number]
): Buffer {
  const rowSize = 1 + width * 4;
  const rawData = Buffer.alloc(rowSize * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    rawData[rowOffset] = 0; // Filter byte: None
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixelFn(x, y);
      const pxOffset = rowOffset + 1 + x * 4;
      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  const compressed = zlib.deflateSync(rawData);

  // PNG Signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // 8 bits per channel
  ihdrData[9] = 6; // RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace

  const ihdrChunk = Buffer.alloc(4 + 4 + 13 + 4);
  ihdrChunk.writeUInt32BE(13, 0);
  ihdrChunk.write('IHDR', 4);
  ihdrData.copy(ihdrChunk, 8);
  const ihdrCrc = crc32(Buffer.concat([Buffer.from('IHDR'), ihdrData]));
  ihdrChunk.writeUInt32BE(ihdrCrc, 21);

  // IDAT chunk
  const idatChunk = Buffer.alloc(4 + 4 + compressed.length + 4);
  idatChunk.writeUInt32BE(compressed.length, 0);
  idatChunk.write('IDAT', 4);
  compressed.copy(idatChunk, 8);
  const idatCrc = crc32(Buffer.concat([Buffer.from('IDAT'), compressed]));
  idatChunk.writeUInt32BE(idatCrc, 8 + compressed.length);

  // IEND chunk
  const iendChunk = Buffer.alloc(4 + 4 + 0 + 4);
  iendChunk.writeUInt32BE(0, 0);
  iendChunk.write('IEND', 4);
  const iendCrc = crc32(Buffer.from('IEND'));
  iendChunk.writeUInt32BE(iendCrc, 8);

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

export function generateAllAssets() {
  console.log('Generating PNG icons and Google Play store assets...');

  const publicDir = path.join(process.cwd(), 'public');
  const iconsDir = path.join(publicDir, 'icons');
  const storeAssetsDir = path.join(process.cwd(), 'store-assets');
  const publicStoreDir = path.join(publicDir, 'store-assets');

  for (const d of [publicDir, iconsDir, storeAssetsDir, publicStoreDir]) {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  }

  // 1. Icon generator (Theme: #06140F dark green, #10B981 emerald ring, #FBBF24 amber star)
  const drawIcon = (size: number, maskable: boolean) =>
    writePng(size, size, (x, y) => {
      const cx = size / 2;
      const cy = size / 2;
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      const maxR = size / 2;

      // Dark background
      if (dist > maxR && !maskable) return [0, 0, 0, 0];

      // Outer ring
      const ringOuter = size * 0.45;
      const ringInner = size * 0.40;
      if (dist <= ringOuter && dist >= ringInner) {
        return [16, 185, 129, 255]; // Emerald
      }

      // Middle ring
      const midOuter = size * 0.32;
      const midInner = size * 0.28;
      if (dist <= midOuter && dist >= midInner) {
        return [52, 211, 153, 255]; // Mint
      }

      // Center gold dot
      const coreR = size * 0.12;
      if (dist <= coreR) {
        return [251, 191, 36, 255]; // Gold
      }

      return [6, 20, 15, 255]; // Deep Savanna Dark Green
    });

  console.log('- Generating icon-192.png...');
  const icon192 = drawIcon(192, false);
  fs.writeFileSync(path.join(publicDir, 'icon-192.png'), icon192);
  fs.writeFileSync(path.join(iconsDir, 'icon-192.png'), icon192);

  console.log('- Generating icon-512.png...');
  const icon512 = drawIcon(512, false);
  fs.writeFileSync(path.join(publicDir, 'icon-512.png'), icon512);
  fs.writeFileSync(path.join(iconsDir, 'icon-512.png'), icon512);

  console.log('- Generating icon-maskable-512.png...');
  const iconMaskable512 = drawIcon(512, true);
  fs.writeFileSync(path.join(publicDir, 'icon-maskable-512.png'), iconMaskable512);
  fs.writeFileSync(path.join(iconsDir, 'icon-maskable-512.png'), iconMaskable512);

  // 2. Feature Graphic (1024 x 500)
  console.log('- Generating store-assets/feature-graphic.png (1024x500)...');
  const featureGraphic = writePng(1024, 500, (x, y) => {
    // Gradient from dark emerald to midnight savanna
    const t = x / 1024;
    const r = Math.floor(6 * (1 - t) + 15 * t);
    const g = Math.floor(40 * (1 - t) + 20 * t);
    const b = Math.floor(30 * (1 - t) + 40 * t);

    // Decorative grid/lines
    if (y > 450 && (x % 32 === 0)) return [16, 185, 129, 180];
    if (x > 700 && Math.abs(y - 250) < 120 && Math.abs((x - 850) ** 2 + (y - 250) ** 2 - 80 ** 2) < 400) {
      return [251, 191, 36, 255]; // Golden arc
    }
    return [r, g, b, 255];
  });
  fs.writeFileSync(path.join(storeAssetsDir, 'feature-graphic.png'), featureGraphic);
  fs.writeFileSync(path.join(publicStoreDir, 'feature-graphic.png'), featureGraphic);

  // 3. Four Phone Screenshots (1080 x 1920)
  const screenshotThemes = [
    { name: 'screenshot-1.png', label: 'Math & Science CBC Quests', baseColor: [6, 20, 15] },
    { name: 'screenshot-2.png', label: 'Rafiki Socratic AI Tutor', baseColor: [10, 25, 35] },
    { name: 'screenshot-3.png', label: 'Bilingual Swahili & English Learning', baseColor: [20, 15, 30] },
    { name: 'screenshot-4.png', label: 'Parent Portal & Offline Mode', baseColor: [15, 25, 20] }
  ];

  for (const s of screenshotThemes) {
    console.log(`- Generating store-assets/${s.name} (1080x1920)...`);
    const screen = writePng(1080, 1920, (x, y) => {
      // Top status bar
      if (y < 60) return [10, 10, 10, 255];
      // Bottom navigation bar
      if (y > 1840) return [10, 10, 10, 255];
      // Card outlines
      if (y > 300 && y < 700 && x > 100 && x < 980) {
        if (x === 101 || x === 979 || y === 301 || y === 699) return [16, 185, 129, 255];
        return [15, 35, 25, 255];
      }
      if (y > 750 && y < 1250 && x > 100 && x < 980) {
        if (x === 101 || x === 979 || y === 751 || y === 1249) return [251, 191, 36, 255];
        return [25, 25, 35, 255];
      }
      return [s.baseColor[0], s.baseColor[1], s.baseColor[2], 255];
    });
    fs.writeFileSync(path.join(storeAssetsDir, s.name), screen);
    fs.writeFileSync(path.join(publicStoreDir, s.name), screen);
  }

  console.log('🎉 Store assets generated successfully!\n');
}

if (process.argv[1]?.endsWith('generate_store_assets.ts')) {
  generateAllAssets();
}
