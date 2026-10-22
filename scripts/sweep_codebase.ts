import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const EXCLUDE_DIRS = ['node_modules', '.git', 'dist', 'test', 'public/content/packs'];

function walk(dir: string, fileList: string[] = []): string[] {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const full = path.join(dir, file);
    const rel = path.relative(ROOT, full);
    if (EXCLUDE_DIRS.some(d => rel.split(path.sep).includes(d))) continue;
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      walk(full, fileList);
    } else if (/\.(ts|tsx|js|jsx|json|html|md)$/.test(file)) {
      fileList.push(full);
    }
  }
  return fileList;
}

const files = walk(ROOT);

console.log('=== 1. SEARCH FOR HARDCODED PHONE NUMBERS ===');
const phoneRegex = /(?:(?:\+?254|0)[17]\d{8})/g;
for (const f of files) {
  const rel = path.relative(ROOT, f);
  if (rel.includes('cbe_database.json') || rel.includes('sweep_codebase.ts') || rel.includes('git_manager') || rel.includes('check_legal_config.ts')) continue;
  const content = fs.readFileSync(f, 'utf8');
  let match: RegExpExecArray | null;
  while ((match = phoneRegex.exec(content)) !== null) {
    console.log(`Phone ${match[0]} in ${rel}`);
  }
}

console.log('\n=== 2. SEARCH FOR GEMINI IN CHILD UI (src/) ===');
for (const f of files) {
  const rel = path.relative(ROOT, f);
  if (!rel.startsWith('src')) continue;
  const content = fs.readFileSync(f, 'utf8');
  if (/gemini/i.test(content)) {
    console.log(`'Gemini' found in ${rel}`);
  }
}

console.log('\n=== 3. SEARCH FOR CAMERA / MIC / GEOLOCATION (src/ & server/) ===');
const deviceApis = /(?:navigator\.mediaDevices|getUserMedia|navigator\.geolocation|getCurrentPosition)/g;
for (const f of files) {
  const rel = path.relative(ROOT, f);
  if (!rel.startsWith('src') && !rel.startsWith('server')) continue;
  const content = fs.readFileSync(f, 'utf8');
  let match: RegExpExecArray | null;
  while ((match = deviceApis.exec(content)) !== null) {
    console.log(`Device API ${match[0]} in ${rel}`);
  }
}

console.log('\n=== 4. SEARCH FOR DEMO EMAILS IN PRODUCTION SOURCE PATHS ===');
const demoEmails = /(?:parent@jifuno\.ke|admin@jifuno\.ke|teacher@jifuno\.ke|student@jifuno\.ke)/g;
for (const f of files) {
  const rel = path.relative(ROOT, f);
  if (!rel.startsWith('src') && !rel.startsWith('server')) continue;
  if (rel.includes('demoMode.ts') || rel.includes('DemoAccountPicker.tsx') || rel.includes('LoginPage.tsx')) continue;
  const content = fs.readFileSync(f, 'utf8');
  let match: RegExpExecArray | null;
  while ((match = demoEmails.exec(content)) !== null) {
    console.log(`Demo email ${match[0]} in ${rel}`);
  }
}

console.log('\n=== 5. CHECK UNAUTHENTICATED ROUTES IN server/apiRouter.ts ===');
const apiRouterContent = fs.readFileSync(path.join(ROOT, 'server/apiRouter.ts'), 'utf8');
const routes = apiRouterContent.match(/apiRouter\.(get|post|put|delete)\(['"][^'"]+['"]/g) || [];
for (const r of routes) {
  console.log(`Route registered: ${r}`);
}
