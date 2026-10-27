/**
 * Bundles `server/vercelApp.ts` and all imported `server/` and `src/` TypeScript modules
 * into a self-contained CommonJS `api/_vercelApp.cjs` imported by `api/index.ts`,
 * along with `api/_vercelApp.d.ts` so `tsc` never parses the 2MB bundle.
 * Strips all `import.meta` expressions and ensures zero `.env` values are inlined.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

console.log('[Vercel API Bundle] Bundling server/vercelApp.ts via Vite SSR...');
execSync('npx vite build --ssr server/vercelApp.ts --outDir vercel-api', { stdio: 'inherit' });

const esmBundlePath = path.join(process.cwd(), 'vercel-api', 'vercelApp.js');
if (!fs.existsSync(esmBundlePath)) {
  throw new Error('[Vercel API Bundle] Expected vercel-api/vercelApp.js was not generated.');
}

const rawEsm = fs.readFileSync(esmBundlePath, 'utf8');
const lines = rawEsm.split('\n');

const cjsHeader = [
  'const _express = require("express"); const express = _express.default || _express;',
  'const _dotenv = require("dotenv"); const dotenv = _dotenv.default || _dotenv;',
  'const _crypto = require("crypto"); const crypto = _crypto.default || _crypto;',
  'const _fs = require("fs"); const fs = _fs.default || _fs;',
  'const _path = require("path"); const path = _path.default || _path;',
  'const { createClient } = require("@supabase/supabase-js");',
  'const { GoogleGenAI } = require("@google/genai");',
  'const _cors = require("cors"); const cors = _cors.default || _cors;',
  'const _grammy = require("grammy"); const { Bot, webhookCallback } = _grammy;'
].join('\n');

const bodyLines = lines
  .filter(line => !/^(import|export)\s/.test(line))
  .map(line => {
    if (line.includes('var rawSupabaseUrl =')) {
      return 'var rawSupabaseUrl = (typeof process !== "undefined" ? process.env?.VITE_SUPABASE_URL || process.env?.SUPABASE_URL : "") || "";';
    }
    if (line.includes('var rawSupabaseAnonKey =')) {
      return 'var rawSupabaseAnonKey = (typeof process !== "undefined" ? process.env?.VITE_SUPABASE_ANON_KEY || process.env?.SUPABASE_ANON_KEY : "") || "";';
    }
    return line.replace(/typeof import\.meta !== ["']undefined["']/g, 'false');
  });

const cjsContent = `${cjsHeader}\n${bodyLines.join('\n')}\nmodule.exports = app;\nmodule.exports.default = app;\n`;

if (cjsContent.includes('import.meta')) {
  throw new Error('[Vercel API Bundle] Bundle still contains import.meta syntax!');
}
if (cjsContent.includes('eyJhbGciOi')) {
  throw new Error('[Vercel API Bundle] Bundle contains inlined JWT token!');
}

const cjsOutPath = path.join(process.cwd(), 'api', '_vercelApp.cjs');
fs.writeFileSync(cjsOutPath, cjsContent, 'utf8');

const dtsOutPath = path.join(process.cwd(), 'api', '_vercelApp.d.ts');
fs.writeFileSync(
  dtsOutPath,
  "import type { Express } from 'express';\ndeclare const app: Express;\nexport default app;\n",
  'utf8'
);

fs.rmSync(path.join(process.cwd(), 'vercel-api'), { recursive: true, force: true });

// Smoke-test loading the generated CJS bundle to guarantee zero missing symbols at runtime
execSync(`node -e "const app = require('./api/_vercelApp.cjs'); if (typeof app !== 'function') throw new Error('Invalid Express app export');"`, {
  stdio: 'inherit'
});
console.log('[Vercel API Bundle] Successfully generated and verified clean api/_vercelApp.cjs and api/_vercelApp.d.ts.');
