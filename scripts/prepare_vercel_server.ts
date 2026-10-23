/**
 * Bundles `api/index.ts` and all imported `server/` and `src/` TypeScript modules
 * into a single self-contained ESM `api/index.js` when building inside Vercel.
 * This prevents Node ESM relative `.ts`/`.js` resolution errors in Vercel Lambda.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

if (process.env.VERCEL === '1' || process.env.VERCEL === 'true') {
  console.log('[Vercel Build] Bundling api/index.ts via Vite SSR into self-contained api/index.js...');
  const tmpDir = path.join(process.cwd(), '.vercel-ssr-api');
  execSync('npx vite build --ssr api/index.ts --outDir .vercel-ssr-api', { stdio: 'inherit' });

  const bundledPath = path.join(tmpDir, 'index.js');
  const targetJsPath = path.join(process.cwd(), 'api', 'index.js');
  const sourceTsPath = path.join(process.cwd(), 'api', 'index.ts');

  if (fs.existsSync(bundledPath)) {
    fs.copyFileSync(bundledPath, targetJsPath);
    if (fs.existsSync(sourceTsPath)) {
      fs.unlinkSync(sourceTsPath);
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
    console.log('[Vercel Build] Bundled api/index.js created and api/index.ts removed for clean Vercel Serverless packaging.');
  } else {
    throw new Error('[Vercel Build] Expected .vercel-ssr-api/index.js was not generated.');
  }
} else {
  console.log('[Build] Local environment detected; keeping api/index.ts in place.');
}
