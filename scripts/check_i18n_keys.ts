import fs from 'node:fs';
import path from 'node:path';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith('_')) continue; // skip metadata arrays like _todoReviewKeys
    const fullKey = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') {
      out.set(fullKey, v);
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      for (const [ck, cv] of flattenKeys(v as Record<string, unknown>, fullKey)) {
        out.set(ck, cv);
      }
    }
  }
  return out;
}

const enObj = JSON.parse(fs.readFileSync(path.resolve('src/i18n/en.json'), 'utf8')) as Record<string, unknown>;
const swObj = JSON.parse(fs.readFileSync(path.resolve('src/i18n/sw.json'), 'utf8')) as Record<string, unknown>;

const enKeys = flattenKeys(enObj);
const swKeys = flattenKeys(swObj);

const missing: string[] = [];

for (const [key, val] of enKeys) {
  if (!val.trim()) missing.push(`Empty EN value: ${key}`);
  const swVal = swKeys.get(key);
  if (!swVal || !swVal.trim()) missing.push(`Missing/empty SW translation: ${key}`);
}

for (const key of swKeys.keys()) {
  if (!enKeys.has(key)) missing.push(`Extra key in sw.json missing in en.json: ${key}`);
}

console.log('=== Prompt 19: EN / SW i18n Key Parity Check ===');
if (missing.length > 0) {
  console.error(`FAILED with ${missing.length} issue(s):`);
  missing.forEach(m => console.error(`  - ${m}`));
  process.exit(1);
}

console.log(`  PASS: All ${enKeys.size} EN & SW keys matched cleanly.`);
