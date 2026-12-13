import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

const LITERAL_KEY_PATTERNS = [
  { name: 'correctOptionId', re: /\bcorrectOptionId\s*:\s*["'`][^"'`]+["'`]/g },
  { name: 'correct_option_id', re: /\bcorrect_option_id\s*:\s*["'`][^"'`]+["'`]/g },
  { name: 'correctBoolean', re: /\bcorrectBoolean\s*:\s*(?:true|false|!0|!1)\b/g },
  { name: 'correct_boolean', re: /\bcorrect_boolean\s*:\s*(?:true|false|!0|!1)\b/g },
  { name: 'fillBlankAnswers', re: /\bfillBlankAnswers\s*:\s*\[\s*["'`]/g },
  { name: 'fill_blank_answers', re: /\bfill_blank_answers\s*:\s*\[\s*["'`]/g },
  { name: 'matchingPairs', re: /\bmatchingPairs\s*:\s*\[\s*\{/g },
  { name: 'matching_pairs', re: /\bmatching_pairs\s*:\s*\[\s*\{/g },
  { name: 'correctOrderIds', re: /\bcorrectOrderIds\s*:\s*\[\s*["'`]/g },
  { name: 'correct_order_ids', re: /\bcorrect_order_ids\s*:\s*\[\s*["'`]/g },
  { name: 'numericAnswer', re: /\bnumericAnswer\s*:\s*\{\s*value\s*:\s*-?\d/g },
  { name: 'why_wrong', re: /\bwhy_wrong\s*:\s*["'`{]/g },
  { name: 'service_role_key', re: /\bSUPABASE_SERVICE_ROLE_KEY\b/g },
];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const files = walk(DIST_DIR).filter(
  (f) => f.endsWith('.js') || f.endsWith('.json') || f.endsWith('.map')
);

let totalHits = 0;
const report = [];

for (const file of files) {
  const rel = path.relative(DIST_DIR, file).replace(/\\/g, '/');
  const txt = fs.readFileSync(file, 'utf8');
  const hits = {};
  for (const p of LITERAL_KEY_PATTERNS) {
    const m = txt.match(p.re);
    if (m && m.length > 0) {
      hits[p.name] = m.length;
      totalHits += m.length;
    }
  }
  if (Object.keys(hits).length > 0) {
    report.push({ file: rel, sizeKB: Math.round(txt.length / 1024), hits });
  }
}

const maps = files.filter((f) => f.endsWith('.map'));
console.log(JSON.stringify({
  scannedFiles: files.length,
  sourceMapsFound: maps.length,
  totalSensitiveLiteralHits: totalHits,
  filesWithHits: report,
}, null, 2));

if (process.argv.includes('--strict') && (totalHits > 0 || maps.length > 0)) {
  process.exit(1);
}
