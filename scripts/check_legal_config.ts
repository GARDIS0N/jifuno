/**
 * Legal Configuration & Compliance Validator
 * Verifies that legal entity, contact email, physical address, and ODPC registration
 * variables are configured properly without unverified "TODO", "PENDING", or placeholder markers.
 *
 * Modes:
 *   - Default (dev / PR CI): Fails on explicit TODO/PLACEHOLDER strings; warns when owner
 *     environment variables (VITE_LEGAL_ENTITY_NAME, VITE_LEGAL_CONTACT_EMAIL,
 *     VITE_LEGAL_ADDRESS, VITE_ODPC_REGISTRATION_NUMBER) are still using pending defaults.
 *   - Strict Production Release Gate (--strict-release, PRODUCTION_RELEASE=true, or
 *     REQUIRE_VERIFIED_LEGAL_IDENTITY=true): Fails closed with exit code 1 unless all four
 *     verified legal identity environment variables are set and free of PENDING/IN PROGRESS.
 */
import path from 'node:path';
import {
  LEGAL_VERSION,
  LAST_UPDATED_DATE,
  getLegalEntityName,
  getLegalContactEmail,
  getLegalAddress,
  getOdpcRegistrationNumber,
  isLegalIdentityComplete,
  legalContactLine
} from '../src/content/legal/constants.js';

export interface LegalConfigEvaluation {
  passed: boolean;
  strictRelease: boolean;
  verifiedComplete: boolean;
  hasTodoOrPlaceholder: boolean;
  hasPendingFallback: boolean;
  entity: string;
  email: string;
  address: string;
  odpc: string;
  errors: string[];
  warnings: string[];
}

export function verifyLegalConfiguration(options?: { strictRelease?: boolean }): LegalConfigEvaluation {
  const args = new Set(process.argv.slice(2));
  const strictRelease =
    options?.strictRelease ??
    (args.has('--strict-release') ||
      process.env.PRODUCTION_RELEASE === 'true' ||
      process.env.REQUIRE_VERIFIED_LEGAL_IDENTITY === 'true');

  const entity = getLegalEntityName();
  const email = getLegalContactEmail();
  const address = getLegalAddress();
  const odpc = getOdpcRegistrationNumber();
  const verifiedComplete = isLegalIdentityComplete();

  const combined = `${entity} ${email} ${address} ${odpc}`.toUpperCase();
  const hasTodoOrPlaceholder =
    combined.includes('TODO') ||
    combined.includes('PLACEHOLDER') ||
    combined.includes('XXXXX');
  const hasPendingFallback =
    combined.includes('PENDING') ||
    combined.includes('IN PROGRESS') ||
    !verifiedComplete;

  const errors: string[] = [];
  const warnings: string[] = [];

  if (hasTodoOrPlaceholder) {
    errors.push(
      'Explicit TODO or PLACEHOLDER marker detected in legal metadata. Configure VITE_LEGAL_ENTITY_NAME, VITE_LEGAL_CONTACT_EMAIL, VITE_LEGAL_ADDRESS, and VITE_ODPC_REGISTRATION_NUMBER.'
    );
  }

  if (hasPendingFallback) {
    if (strictRelease) {
      errors.push(
        'Verified legal identity is incomplete: [PENDING ...] fallback values cannot be shipped in a strict production release. Set VITE_LEGAL_ENTITY_NAME, VITE_LEGAL_CONTACT_EMAIL, VITE_LEGAL_ADDRESS, and VITE_ODPC_REGISTRATION_NUMBER.'
      );
    } else {
      warnings.push(
        'Legal disclosures currently use transparent pending fallbacks. Set VITE_LEGAL_ENTITY_NAME, VITE_LEGAL_CONTACT_EMAIL, VITE_LEGAL_ADDRESS, and VITE_ODPC_REGISTRATION_NUMBER and run `npm run check:legal:strict` or `npm run build:release` before public launch.'
      );
    }
  }

  return {
    passed: errors.length === 0,
    strictRelease,
    verifiedComplete,
    hasTodoOrPlaceholder,
    hasPendingFallback,
    entity,
    email,
    address,
    odpc,
    errors,
    warnings
  };
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));

if (isMain) {
  console.log('⚖️  Auditing Legal Configuration & Compliance...\n');
  const evaluation = verifyLegalConfiguration();

  console.log(`  Legal Version:             ${LEGAL_VERSION}`);
  console.log(`  Last Updated:              ${LAST_UPDATED_DATE}`);
  console.log(`  Legal Entity:              ${evaluation.entity}`);
  console.log(`  Contact Email:             ${evaluation.email}`);
  console.log(`  Physical Address:          ${evaluation.address}`);
  console.log(`  ODPC Registration:         ${evaluation.odpc}`);
  console.log(`  Strict Release Mode:       ${evaluation.strictRelease ? 'YES (ENFORCED)' : 'NO (DEV / PREVIEW)'}`);
  console.log(
    `  Verified Owner Identity:   ${evaluation.verifiedComplete ? 'YES (Verified)' : 'NO (BLOCKED — OWNER INPUT REQUIRED)'}`
  );
  console.log(`  Single Contact Line:       ${legalContactLine()}\n`);

  if (!evaluation.passed) {
    for (const err of evaluation.errors) {
      console.error(`❌ [PRODUCTION RELEASE GATE BLOCKED]: ${err}`);
    }
    console.error('   Required owner environment variables before public production release:');
    console.error('     1. VITE_LEGAL_ENTITY_NAME (Official registered legal entity name)');
    console.error('     2. VITE_LEGAL_CONTACT_EMAIL (Official verified contact email)');
    console.error('     3. VITE_LEGAL_ADDRESS (Official verified physical or postal address in Kenya)');
    console.error('     4. VITE_ODPC_REGISTRATION_NUMBER (Official ODPC Data Controller registration certificate number)');
    process.exit(1);
  }

  if (evaluation.warnings.length > 0) {
    for (const warn of evaluation.warnings) {
      console.warn(`⚠️  [OWNER ACTION REQUIRED BEFORE PUBLIC LAUNCH]: ${warn}`);
    }
  } else {
    console.log('✅ Verified legal identity metadata is complete with zero placeholders or pending markers.');
  }
}

