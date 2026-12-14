/**
 * Jifuno Command Center — Extension Release Packager & Bundle Security Gate
 *
 * 1. Verifies `dist/` exists and contains required MV3 files.
 * 2. Scans every JS/HTML/JSON file in `dist/` to ensure zero leaked secrets
 *    (service_role keys, M-Pesa secrets, GitHub PATs, private keys).
 * 3. Creates a clean `.zip` archive ready for Chrome Web Store or internal distribution.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const distDir = path.join(root, 'dist');
const manifestPath = path.join(distDir, 'manifest.json');

if (!fs.existsSync(manifestPath)) {
  console.error('[package] dist/manifest.json not found. Run `npm run build` first.');
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const requiredFiles = [
  'manifest.json',
  'sidepanel.html',
  'service-worker.js',
  'icons/icon16.png',
  'icons/icon48.png',
  'icons/icon128.png',
];

for (const rel of requiredFiles) {
  const full = path.join(distDir, rel);
  if (!fs.existsSync(full)) {
    console.error(`[package] Missing required MV3 artifact: dist/${rel}`);
    process.exit(1);
  }
}

const FORBIDDEN_PATTERNS = [
  /SUPABASE_SERVICE_ROLE_KEY/,
  /MPESA_CONSUMER_SECRET/,
  /MPESA_PASSKEY/,
  /ghp_[A-Za-z0-9]{20,}/,
  /github_pat_[A-Za-z0-9_]{20,}/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
];

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

const builtFiles = walkFiles(distDir);
for (const file of builtFiles) {
  if (!/\.(js|css|html|json)$/i.test(file)) continue;
  const text = fs.readFileSync(file, 'utf8');
  for (const pattern of FORBIDDEN_PATTERNS) {
    if (pattern.test(text)) {
      console.error(`[package] SECURITY VIOLATION: Pattern ${pattern} matched in ${path.relative(root, file)}`);
      process.exit(1);
    }
  }
}

const zipName = `jifuno-command-center-v${manifest.version}.zip`;
const zipPath = path.join(root, zipName);
if (fs.existsSync(zipPath)) {
  fs.rmSync(zipPath, { force: true });
}

if (process.platform === 'win32') {
  execFileSync(
    'powershell',
    [
      '-NoProfile',
      '-Command',
      `Compress-Archive -Path "${distDir}\\*" -DestinationPath "${zipPath}" -Force`,
    ],
    { stdio: 'inherit' }
  );
} else {
  execFileSync('zip', ['-r', zipPath, '.'], { cwd: distDir, stdio: 'inherit' });
}

const sizeKB = (fs.statSync(zipPath).size / 1024).toFixed(1);
console.log(`[package] Security scan passed (${builtFiles.length} files).`);
console.log(`[package] Created ${zipName} (${sizeKB} KB) ready for Chrome distribution.`);
