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

const args = new Set(process.argv.slice(2));
const isStrictReleaseGate =
  args.has('--strict-release') ||
  process.env.PRODUCTION_RELEASE === 'true' ||
  process.env.REQUIRE_VERIFIED_LEGAL_IDENTITY === 'true';

console.log('⚖️  Auditing Legal Configuration & Compliance...\n');

const entity = getLegalEntityName();
const email = getLegalContactEmail();
const address = getLegalAddress();
const odpc = getOdpcRegistrationNumber();
const verifiedComplete = isLegalIdentityComplete();

console.log(`  Legal Version:             ${LEGAL_VERSION}`);
console.log(`  Last Updated:              ${LAST_UPDATED_DATE}`);
console.log(`  Legal Entity:              ${entity}`);
console.log(`  Contact Email:             ${email}`);
console.log(`  Physical Address:          ${address}`);
console.log(`  ODPC Registration:         ${odpc}`);
console.log(`  Verified Owner Identity:   ${verifiedComplete ? 'YES (Verified)' : 'NO (BLOCKED — OWNER INPUT REQUIRED)'}`);
console.log(`  Single Contact Line:       ${legalContactLine()}\n`);

const combined = `${entity} ${email} ${address} ${odpc}`.toUpperCase();
const hasTodoOrPlaceholder =
  combined.includes('TODO') ||
  combined.includes('PLACEHOLDER') ||
  combined.includes('XXXXX');
const hasPendingFallback =
  combined.includes('PENDING') ||
  combined.includes('IN PROGRESS') ||
  !verifiedComplete;

if (hasTodoOrPlaceholder) {
  console.error('❌ [LEGAL CONFIG ERROR]: Explicit TODO or PLACEHOLDER marker detected in legal metadata!');
  console.error('   Configure VITE_LEGAL_ENTITY_NAME, VITE_LEGAL_CONTACT_EMAIL, VITE_LEGAL_ADDRESS, and VITE_ODPC_REGISTRATION_NUMBER.');
  process.exit(1);
}

if (hasPendingFallback) {
  if (isStrictReleaseGate) {
    console.error('❌ [PRODUCTION RELEASE GATE BLOCKED]: Verified legal identity is incomplete.');
    console.error('   Fallback values ("Registration in progress" / "ODPC/CR/PENDING") cannot be shipped as verified legal identity.');
    console.error('   Required owner environment variables before public production release:');
    console.error('     1. VITE_LEGAL_ENTITY_NAME (e.g. "Jifuno Learning Ltd.")');
    console.error('     2. VITE_LEGAL_CONTACT_EMAIL (e.g. "privacy@jifuno.ke")');
    console.error('     3. VITE_LEGAL_ADDRESS (Verified physical/postal address in Kenya)');
    console.error('     4. VITE_ODPC_REGISTRATION_NUMBER (Verified ODPC Data Controller registration number)');
    process.exit(1);
  } else {
    console.warn('⚠️  [OWNER ACTION REQUIRED BEFORE PUBLIC LAUNCH]:');
    console.warn('   Legal disclosures currently use transparent pending fallbacks ("Registration in progress" / "ODPC/CR/PENDING").');
    console.warn('   Set VITE_LEGAL_ENTITY_NAME, VITE_LEGAL_CONTACT_EMAIL, VITE_LEGAL_ADDRESS, and VITE_ODPC_REGISTRATION_NUMBER');
    console.warn('   and run `npx tsx scripts/check_legal_config.ts --strict-release` before public launch.');
  }
} else {
  console.log('✅ Verified legal identity metadata is complete with zero placeholders or pending markers.');
}
