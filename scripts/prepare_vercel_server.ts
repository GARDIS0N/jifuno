/**
 * Emits compiled .js modules for server/ and src/ when building inside Vercel
 * so that Node.js ESM ("type": "module") in Vercel Serverless Functions can
 * resolve all relative `*.js` imports from `api/index.ts`.
 */
import { execSync } from 'node:child_process';

if (process.env.VERCEL === '1' || process.env.VERCEL === 'true') {
  console.log('[Vercel Build] Compiling server/ and src/ TypeScript modules to JS for Serverless ESM...');
  execSync('npx tsc --noEmit false', { stdio: 'inherit' });
  console.log('[Vercel Build] Serverless ESM modules compiled successfully.');
} else {
  console.log('[Build] Local environment detected; skipping in-place serverless JS emission.');
}
