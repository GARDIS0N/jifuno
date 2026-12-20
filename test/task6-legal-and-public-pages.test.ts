import assert from 'node:assert';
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
import { PRIVACY_POLICY } from '../src/content/legal/privacyPolicy.js';
import { TERMS_OF_SERVICE } from '../src/content/legal/termsOfService.js';

console.log('🧪 Starting Task 6: Legal Documents & Compliance Test Suite...\n');

// 1. Legal Constants and Versioning
console.log('Test 1: Legal constants and version alignment');
{
  assert.strictEqual(LEGAL_VERSION, '2026-12-20', 'LEGAL_VERSION must be 2026-12-20');
  assert.strictEqual(LAST_UPDATED_DATE, '20 December 2026', 'LAST_UPDATED_DATE must be 20 December 2026');
  assert.strictEqual(typeof legalContactLine(), 'string');
  assert.ok(legalContactLine().includes('ODPC'), 'Contact line must cite ODPC registration');
  console.log('  ✓ Legal version and metadata constants correctly specified');
}

// 2. Legal Identity Helpers & Environment Fallbacks
console.log('Test 2: Environment-driven legal identity getters');
{
  const origEntity = process.env.VITE_LEGAL_ENTITY_NAME;
  const origEmail = process.env.VITE_LEGAL_CONTACT_EMAIL;

  process.env.VITE_LEGAL_ENTITY_NAME = 'Jifuno Learning Kenya Limited';
  assert.strictEqual(getLegalEntityName(), 'Jifuno Learning Kenya Limited');

  process.env.VITE_LEGAL_CONTACT_EMAIL = 'dpo@jifuno.ac.ke';
  assert.strictEqual(getLegalContactEmail(), 'dpo@jifuno.ac.ke');

  // Verify placeholder / TODO detection
  process.env.VITE_LEGAL_ENTITY_NAME = 'TODO: Add Company Name';
  assert.strictEqual(isLegalIdentityComplete(), false, 'isLegalIdentityComplete() must return false when TODO exists');

  if (origEntity !== undefined) process.env.VITE_LEGAL_ENTITY_NAME = origEntity;
  else delete process.env.VITE_LEGAL_ENTITY_NAME;
  if (origEmail !== undefined) process.env.VITE_LEGAL_CONTACT_EMAIL = origEmail;
  else delete process.env.VITE_LEGAL_CONTACT_EMAIL;

  console.log('  ✓ Legal identity getters and TODO validation tested');
}

// 3. Privacy Policy Content & DPA 2019 Requirements
console.log('Test 3: Privacy policy DPA 2019 statutory requirements');
{
  const fullPolicyText = JSON.stringify(PRIVACY_POLICY);

  // Section 48 cross-border transfer
  assert.ok(fullPolicyText.includes('Section 48'), 'Must cite DPA 2019 Section 48 cross-border transfer');
  assert.ok(fullPolicyText.includes('Supabase Postgres'), 'Must disclose Supabase Postgres infrastructure');

  // 72-hour breach notification
  assert.ok(fullPolicyText.includes('seventy-two (72) hours'), 'Must commit to 72-hour breach notification to ODPC');

  // 24-month retention
  assert.ok(fullPolicyText.includes('twenty-four (24) months'), 'Must specify 24-month inactive retention period');

  // No ads / tracking
  assert.ok(fullPolicyText.includes('No Third-Party Advertising'), 'Must explicitly ban third-party advertising');
  assert.ok(fullPolicyText.includes('No Sale of Child Data'), 'Must ban sale of child data');

  // Child-friendly summary in Kiswahili
  assert.ok(PRIVACY_POLICY.childSummarySw.length > 0, 'Must include Kiswahili child summary');
  assert.ok(
    fullPolicyText.includes('Hatutawahi kuuza data yako wala kukuonyesha matangazo'),
    'Must include plain Kiswahili child promise'
  );

  // Zero camera / mic references
  assert.ok(!fullPolicyText.includes('camera feature'), 'Must not claim camera features in privacy policy');
  assert.ok(!fullPolicyText.includes('voice features'), 'Must not claim voice recording features in privacy policy');

  // Grades 1-9 scope & no outdated Grades 3-6 references
  assert.ok(fullPolicyText.includes('Grades 1 to 9'), 'Privacy policy must reflect Grades 1 to 9 scope');
  assert.ok(!fullPolicyText.includes('Grades 3 to 6'), 'Privacy policy must not contain outdated Grades 3 to 6 scope');
  assert.ok(!fullPolicyText.includes('Ghorofa ya 3'), 'Privacy policy must not contain outdated Swahili grade typo');
  assert.ok(fullPolicyText.includes('Vercel') && fullPolicyText.includes('Safaricom Daraja M-Pesa'), 'Privacy policy must disclose third-party services');

  console.log('  ✓ Privacy policy satisfies Kenya DPA 2019, cross-border, Grades 1-9, and child safety rules');
}

// 4. Terms of Service Requirements
console.log('Test 4: Terms of service and KICD disclaimers');
{
  const fullTermsText = JSON.stringify(TERMS_OF_SERVICE);

  // Contract with parent on behalf of child
  assert.ok(fullTermsText.includes('parent or legal guardian'), 'Must state parents enter contract for child');

  // M-Pesa billing in KES & cancel anytime
  assert.ok(fullTermsText.includes('M-Pesa STK Push'), 'Must disclose M-Pesa STK Push payment method');
  assert.ok(fullTermsText.includes('Kenyan Shillings (KES)'), 'Must denominate billing in KES');

  // KICD independent alignment disclaimer
  assert.ok(fullTermsText.includes('Kenya Institute of Curriculum Development (KICD)'), 'Must cite KICD');
  assert.ok(
    fullTermsText.includes('NOT an official agency, branch, or subsidiary of KICD'),
    'Must state independence from KICD and Ministry of Education'
  );

  // Governing law Kenya
  assert.ok(fullTermsText.includes('Laws of the Republic of Kenya'), 'Must specify Laws of the Republic of Kenya');

  // Grades 1-9 scope, intellectual property & suspension/termination
  assert.ok(fullTermsText.includes('Grades 1 to 9'), 'Terms of Use must reflect Grades 1 to 9 scope');
  assert.ok(!fullTermsText.includes('Grades 3 to 6'), 'Terms of Use must not contain outdated Grades 3 to 6 scope');
  assert.ok(fullTermsText.includes('Intellectual Property'), 'Terms of Use must include Intellectual Property section');
  assert.ok(fullTermsText.includes('Account Suspension'), 'Terms of Use must cover account suspension and termination');

  console.log('  ✓ Terms of service correctly outlines parent contract, Grades 1-9, KES billing, IP, and KICD disclaimer');
}

console.log('\n🎉 All Task 6 legal documents and compliance requirements verified!\n');
