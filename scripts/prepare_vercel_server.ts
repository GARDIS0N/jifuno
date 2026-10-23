/**
 * Bundles `server/vercelApp.ts` and all imported `server/` and `src/` TypeScript modules
 * into a single self-contained ESM `vercel-api/vercelApp.js` imported by `api/index.ts`,
 * along with a lightweight `vercel-api/vercelApp.d.ts` declaration so `tsc` never parses the 2MB bundle.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

console.log('[Vercel API Bundle] Bundling server/vercelApp.ts into vercel-api/vercelApp.js...');
execSync('npx vite build --ssr server/vercelApp.ts --outDir vercel-api', { stdio: 'inherit' });

const bundledPath = path.join(process.cwd(), 'vercel-api', 'vercelApp.js');
if (!fs.existsSync(bundledPath)) {
  throw new Error('[Vercel API Bundle] Expected vercel-api/vercelApp.js was not generated.');
}

const dtsPath = path.join(process.cwd(), 'vercel-api', 'vercelApp.d.ts');
fs.writeFileSync(
  dtsPath,
  "import type { Express } from 'express';\ndeclare const app: Express;\nexport default app;\n",
  'utf8'
);

console.log('[Vercel API Bundle] Successfully generated vercel-api/vercelApp.js and vercelApp.d.ts.');
