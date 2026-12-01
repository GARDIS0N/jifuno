import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const invPath = path.join(root, 'docs/curriculum/inventory/grades-1-9-inventory.json');
const inv = JSON.parse(fs.readFileSync(invPath, 'utf8'));
const recs = inv.records || inv;

const byGradeStatus = {};
const byGradeLA = {};
for (const r of recs) {
  const g = r.grade_id || r.gradeId;
  const s = r.verification_status || r.verificationStatus;
  const la = r.learning_area_code || r.learningAreaCode;
  byGradeStatus[g] = byGradeStatus[g] || {};
  byGradeStatus[g][s] = (byGradeStatus[g][s] || 0) + 1;
  const key = `${g}|${la}|${s}`;
  if (!byGradeLA[key]) {
    byGradeLA[key] = {
      g,
      la,
      name: r.learning_area_name || r.learningAreaName,
      s,
      strands: new Set(),
      subStrands: new Set(),
      outcomes: 0
    };
  }
  if (r.strand_code || r.strandCode) byGradeLA[key].strands.add(r.strand_code || r.strandCode);
  if (r.sub_strand_code || r.subStrandCode) byGradeLA[key].subStrands.add(r.sub_strand_code || r.subStrandCode);
  if (r.learning_outcome_text || r.learningOutcomeText) byGradeLA[key].outcomes++;
}

console.log('=== INVENTORY TOTAL:', recs.length);
console.log('BY GRADE & STATUS:', JSON.stringify(byGradeStatus, null, 2));

const vb = Object.values(byGradeLA).filter((x) => x.s === 'KICD_VERIFIED' || x.s === 'BACKFILLED');
console.log('\n=== VERIFIED / BACKFILLED LEARNING AREAS:', vb.length);
for (const x of vb) {
  console.log(`  ${x.g} | ${x.la} (${x.name}) | ${x.s} | strands=${x.strands.size} | subStrands=${x.subStrands.size} | outcomes=${x.outcomes}`);
}

const envPath = path.join(root, '.env.staging.local');
const envText = fs.readFileSync(envPath, 'utf8');
const env = {};
for (const line of envText.split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
}
const url = env.SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !url.includes('hmbpethyexejjvvizqpo')) {
  console.error('NOT STAGING PROJECT');
  process.exit(1);
}

async function q(p) {
  const res = await fetch(`${url}/rest/v1/${p}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: 'count=exact' }
  });
  return { status: res.status, range: res.headers.get('content-range'), data: await res.json() };
}

const cr = await q('content_review_items?select=id,grade_id,subject_name,status,content_type&limit=1000');
const byStatus = {};
const byGS = {};
for (const r of cr.data || []) {
  byStatus[r.status] = (byStatus[r.status] || 0) + 1;
  const k = `${r.grade_id}|${r.subject_name}`;
  byGS[k] = (byGS[k] || 0) + 1;
}
const invR = await q('curriculum_inventory?select=id&limit=1');
const aqR = await q('curriculum_acquisition_queue?select=id&limit=1');

console.log('\n=== LIVE STAGING DB (hmbpethyexejjvvizqpo) ===');
console.log('content_review_items:', cr.range, '| byStatus:', byStatus, '| byGradeSubject:', byGS);
console.log('curriculum_inventory:', invR.range, '| curriculum_acquisition_queue:', aqR.range);
