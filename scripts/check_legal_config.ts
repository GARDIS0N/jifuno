/**
 * Legal Configuration & Compliance Validator
 * Verifies that legal entity, contact email, physical address, and ODPC registration
 * variables are configured properly without unverified "TODO" or placeholder markers.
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

console.log('⚖️  Auditing Legal Configuration & Compliance...\n');

const entity = getLegalEntityName();
const email = getLegalContactEmail();
const address = getLegalAddress();
const odpc = getOdpcRegistrationNumber();

console.log(`  Legal Version:       ${LEGAL_VERSION}`);
console.log(`  Last Updated:        ${LAST_UPDATED_DATE}`);
console.log(`  Legal Entity:        ${entity}`);
console.log(`  Contact Email:       ${email}`);
console.log(`  Physical Address:    ${address}`);
console.log(`  ODPC Registration:   ${odpc}`);
console.log(`  Single Contact Line: ${legalContactLine()}\n`);

const combined = `${entity} ${email} ${address} ${odpc}`.toUpperCase();
const hasTodo = combined.includes('TODO');
const hasPlaceholder = combined.includes('PLACEHOLDER');
const isStrictCi = Boolean(process.env.CI || process.env.NODE_ENV === 'production');

if (hasTodo || hasPlaceholder) {
  if (isStrictCi) {
    console.error('❌ [LEGAL CONFIG ERROR]: Placeholder or TODO detected in production/CI legal metadata!');
    console.error('   Configure VITE_LEGAL_ENTITY_NAME, VITE_LEGAL_CONTACT_EMAIL, VITE_LEGAL_ADDRESS, and VITE_ODPC_REGISTRATION_NUMBER in Vercel settings.');
    process.exit(1);
  } else {
    console.warn('⚠️  [Dev Notice]: Legal identity contains placeholder values. Set real details in .env before release.');
  }
} else {
  console.log('✅ Legal identity metadata verified with zero TODOs or placeholders.');
}

if (!isLegalIdentityComplete()) {
  console.warn('ℹ️  Note: Full legal identity completion check is pending real environment credentials.');
}
