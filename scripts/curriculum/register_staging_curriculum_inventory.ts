/**
 * Phase H.5: Idempotent Staging Registration of Complete Grades 1–9 Curriculum
 * Inventory & Acquisition Queue into isolated staging PostgreSQL (`hmbpethyexejjvvizqpo`).
 *
 * SAFETY GUARANTEES:
 *  - Strictly aborts if target URL matches production ref `gvddvgscydjzpqffwxrn`
 *    or does NOT match staging ref `hmbpethyexejjvvizqpo`.
 *  - NEVER prints secret values.
 *  - Idempotent batch upsert (`onConflict: 'id'`) — zero duplicate records on repeat runs.
 *  - Does NOT touch `content_review_items` (the 18 Grade 7 Math lessons remain untouched
 *    in `PENDING_ADMIN_REVIEW`), `admin_roles`, or learner/payment tables.
 *
 * Usage:
 *  npx tsx scripts/curriculum/register_staging_curriculum_inventory.ts --execute
 */

import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

const FORBIDDEN_PROD_REF = 'gvddvgscydjzpqffwxrn';
const EXPECTED_STAGING_REF = 'hmbpethyexejjvvizqpo';

function loadStagingEnv(): { url: string; serviceKey: string } {
  const envFile = path.resolve(process.cwd(), '.env.staging.local');
  const vars: Record<string, string> = {};
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf-8').split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith('#') || !t.includes('=')) continue;
      const idx = t.indexOf('=');
      vars[t.slice(0, idx).trim()] = t.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
    }
  }
  return {
    url: (process.env.STAGING_SUPABASE_URL || vars.STAGING_SUPABASE_URL || '').trim(),
    serviceKey: (process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY || vars.STAGING_SUPABASE_SERVICE_ROLE_KEY || '').trim()
  };
}

async function batchUpsert(client: any, table: string, rows: any[], chunkSize = 200): Promise<number> {
  let total = 0;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const { error } = await client.from(table).upsert(chunk, { onConflict: 'id' });
    if (error) {
      throw new Error(`Upsert failed on ${table} (chunk ${i}..${i + chunk.length}): [${error.code}] ${error.message}`);
    }
    total += chunk.length;
  }
  return total;
}

async function main() {
  const isExecute = process.argv.includes('--execute');
  const invPath = path.resolve(process.cwd(), 'docs/curriculum/inventory/grades-1-9-inventory.json');
  const queuePath = path.resolve(process.cwd(), 'docs/curriculum/inventory/acquisition-queue.json');

  const invDoc = JSON.parse(fs.readFileSync(invPath, 'utf-8'));
  const queueDoc = JSON.parse(fs.readFileSync(queuePath, 'utf-8'));

  const records = invDoc.records || [];
  const queueItems = queueDoc.items || [];

  // Validate uniqueness before touching DB
  const seenRecIds = new Set<string>();
  for (const r of records) {
    assert.ok(!seenRecIds.has(r.id), `Duplicate inventory record id: ${r.id}`);
    seenRecIds.add(r.id);
  }
  const seenQueueIds = new Set<string>();
  for (const q of queueItems) {
    assert.ok(!seenQueueIds.has(q.id), `Duplicate acquisition queue id: ${q.id}`);
    seenQueueIds.add(q.id);
  }

  console.log(`\n=== Phase H.5: Grades 1–9 Curriculum Staging Registration (${isExecute ? 'LIVE STAGING' : 'DRY-RUN'}) ===`);
  console.log(`Prepared ${records.length} curriculum_inventory_records + ${queueItems.length} curriculum_acquisition_queue items.`);

  if (!isExecute) {
    console.log('DRY-RUN COMPLETE: All IDs unique and schema-ready.');
    return;
  }

  const { url, serviceKey } = loadStagingEnv();
  if (!url || !serviceKey) {
    console.error('BLOCKED: Missing STAGING_SUPABASE_URL or STAGING_SUPABASE_SERVICE_ROLE_KEY in .env.staging.local.');
    process.exit(2);
  }
  if (url.includes(FORBIDDEN_PROD_REF) || !url.includes(EXPECTED_STAGING_REF)) {
    console.error('SAFETY ABORT: Target URL is not verified staging project hmbpethyexejjvvizqpo!');
    process.exit(3);
  }

  const client = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const upsertedRecords = await batchUpsert(client, 'curriculum_inventory_records', records, 200);
  const upsertedQueue = await batchUpsert(client, 'curriculum_acquisition_queue', queueItems, 200);

  // Verify exact counts in staging DB
  const [{ count: dbInvCount }, { count: dbQueueCount }, { count: dbReviewCount }] = await Promise.all([
    client.from('curriculum_inventory_records').select('*', { count: 'exact', head: true }),
    client.from('curriculum_acquisition_queue').select('*', { count: 'exact', head: true }),
    client.from('content_review_items').select('*', { count: 'exact', head: true })
  ]);

  assert.equal(dbInvCount, records.length, `Expected ${records.length} inventory rows in staging, got ${dbInvCount}`);
  assert.equal(dbQueueCount, queueItems.length, `Expected ${queueItems.length} queue rows in staging, got ${dbQueueCount}`);
  assert.equal(dbReviewCount, 18, `Expected 18 untouched Grade 7 Math review items in staging, got ${dbReviewCount}`);

  console.log(
    `LIVE STAGING REGISTRATION COMPLETE: ${upsertedRecords} curriculum_inventory_records + ${upsertedQueue} curriculum_acquisition_queue upserted on hmbpethyexejjvvizqpo | content_review_items untouched (${dbReviewCount}).`
  );
}

main().catch(err => {
  console.error('STAGING CURRICULUM REGISTRATION FAILED:', err?.message || err);
  process.exit(1);
});
