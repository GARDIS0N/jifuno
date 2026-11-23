/**
 * CLI for Phase 2 KICD Curriculum Import & Reconciliation Pipeline
 *
 * Defaults strictly to --dry-run (no files written, nothing published).
 * Usage:
 *   tsx scripts/import_kicd_curriculum.ts --file <path.csv|path.json> [--dry-run] [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import { runCurriculumImportPipeline } from '../src/services/curriculumImportPipeline.js';

function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf('--file');
  if (fileIdx === -1 || !args[fileIdx + 1]) {
    console.error('Usage: tsx scripts/import_kicd_curriculum.ts --file <path.csv|path.json> [--dry-run] [--json]');
    process.exit(1);
  }

  const filePath = path.resolve(args[fileIdx + 1]);
  if (!fs.existsSync(filePath)) {
    console.error(`Import file not found: ${filePath}`);
    process.exit(1);
  }

  const ext = path.extname(filePath).toLowerCase();
  const format = ext === '.csv' ? 'csv' : 'json';
  const rawContent = fs.readFileSync(filePath, 'utf8');
  const dryRun = !args.includes('--stage');

  const result = runCurriculumImportPipeline({
    sourceFileName: path.basename(filePath),
    rawContent,
    format,
    dryRun
  });

  if (args.includes('--json')) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`=== KICD Curriculum Import (${result.dryRun ? 'DRY-RUN' : 'STAGED DRAFT'}) ===`);
    console.log(`File:       ${result.sourceFileName}`);
    console.log(`SHA-256:    ${result.sourceChecksum}`);
    console.log(`Valid:      ${result.valid}`);
    console.log(`Rows:       ${result.totalRowsParsed} parsed -> ${result.stagedRecords.length} staged (DRAFT)`);
    console.log(
      `Diff:       +${result.summary.addedCount} added, ~${result.summary.changedCount} changed, -${result.summary.removedCount} removed, =${result.summary.unchangedCount} unchanged, ?${result.summary.unverifiedCount} unverified`
    );
    console.log(`Issues:     ${result.summary.errorCount} errors, ${result.summary.warningCount} warnings`);
    for (const iss of result.issues) {
      console.log(`  [${iss.severity}] (${iss.code}) ${iss.message}`);
    }
  }

  if (!result.valid) process.exit(1);
}

main();
