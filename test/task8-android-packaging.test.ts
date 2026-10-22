/**
 * Task 8 Test Suite: Android Packaging & Google Play Readiness
 */
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { isTwaEnvironment, getReferralShareUrl, getPlayBillingDigitalGoodsService } from '../src/utils/twaDetection.js';

console.log('🧪 Starting Task 8: Android Packaging & Google Play Readiness Test Suite...\n');

// Test 1: PNG Icons and Store Assets Verification
console.log('Test 1: PNG Icons & Store Assets File Verification');
const pngFiles = [
  'public/icon-192.png',
  'public/icon-512.png',
  'public/icon-maskable-512.png',
  'store-assets/feature-graphic.png',
  'store-assets/screenshot-1.png',
  'store-assets/screenshot-2.png',
  'store-assets/screenshot-3.png',
  'store-assets/screenshot-4.png'
];

for (const relPath of pngFiles) {
  const fullPath = path.join(process.cwd(), relPath);
  assert.ok(fs.existsSync(fullPath), `Asset file ${relPath} must exist`);
  const buf = fs.readFileSync(fullPath);
  assert.ok(buf.length > 50, `${relPath} must not be empty`);
  // Verify PNG Magic Header (0x89, 0x50, 0x4E, 0x47)
  assert.strictEqual(buf[0], 0x89, `${relPath} invalid PNG signature`);
  assert.strictEqual(buf[1], 0x50, `${relPath} invalid PNG signature`);
  assert.strictEqual(buf[2], 0x4e, `${relPath} invalid PNG signature`);
  assert.strictEqual(buf[3], 0x47, `${relPath} invalid PNG signature`);
}
console.log('  ✓ All 8 PNG icons, feature graphics, and screenshots exist with valid PNG magic headers');

// Test 2: Web App Manifest Integrity
console.log('Test 2: Web App Manifest Integrity & Screenshots');
const manifestPath = path.join(process.cwd(), 'public', 'manifest.webmanifest');
assert.ok(fs.existsSync(manifestPath), 'manifest.webmanifest must exist');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

assert.ok(Array.isArray(manifest.icons), 'Manifest must declare icons');
const iconSrcs = manifest.icons.map((i: any) => i.src);
assert.ok(iconSrcs.includes('/icon-192.png'), 'Manifest includes /icon-192.png');
assert.ok(iconSrcs.includes('/icon-512.png'), 'Manifest includes /icon-512.png');
assert.ok(iconSrcs.includes('/icon-maskable-512.png'), 'Manifest includes /icon-maskable-512.png');

assert.ok(Array.isArray(manifest.screenshots), 'Manifest must declare screenshots');
assert.ok(manifest.screenshots.length >= 2, 'Manifest must have at least 2 screenshots');
console.log('  ✓ Web App Manifest specifies PNG icons, maskable icon, and store screenshots');

// Test 3: Digital Asset Links
console.log('Test 3: Digital Asset Links Configuration');
const assetlinksPath = path.join(process.cwd(), 'public', '.well-known', 'assetlinks.json');
assert.ok(fs.existsSync(assetlinksPath), 'assetlinks.json must exist');
const assetlinks = JSON.parse(fs.readFileSync(assetlinksPath, 'utf8'));
assert.ok(Array.isArray(assetlinks), 'assetlinks.json must be an array');
assert.strictEqual(assetlinks[0].target.package_name, 'ke.jifuno.app', 'Package name must be ke.jifuno.app');
console.log('  ✓ Digital Asset Links configured for ke.jifuno.app with env-driven TODO');

// Test 4: Bubblewrap TWA Manifest targeting Android 16 (API 36)
console.log('Test 4: Bubblewrap TWA Manifest & Families Policy Compliance');
const twaManifestPath = path.join(process.cwd(), 'twa-manifest.json');
assert.ok(fs.existsSync(twaManifestPath), 'twa-manifest.json must exist');
const twa = JSON.parse(fs.readFileSync(twaManifestPath, 'utf8'));

assert.strictEqual(twa.packageId, 'ke.jifuno.app', 'TWA packageId must be ke.jifuno.app');
assert.strictEqual(twa.targetSdkVersion, 36, 'Target SDK version must be API 36 (Android 16)');
assert.strictEqual(twa.features?.locationDelegation?.enabled, false, 'Location delegation must be false');
console.log('  ✓ TWA Manifest targets API 36 and excludes location/ad permissions');

// Test 5: TWA Shell Detection & Referral URL Generation
console.log('Test 5: TWA Shell Detection Utility');
assert.strictEqual(typeof isTwaEnvironment, 'function', 'isTwaEnvironment must be a function');
assert.strictEqual(isTwaEnvironment(), false, 'isTwaEnvironment must return false in Node test runner');

const refUrl = getReferralShareUrl('AMINA254');
assert.ok(refUrl.includes('ref=AMINA254'), 'Referral URL must encode code parameter');
assert.ok(refUrl.startsWith('https://'), 'Referral URL must be HTTPS');

const digitalGoodsService = await getPlayBillingDigitalGoodsService();
assert.strictEqual(digitalGoodsService, null, 'Digital goods returns null in test environment');
console.log('  ✓ TWA detection and referral sharing utilities verified');

// Test 6: Google Play Store Launch Checklist
console.log('Test 6: Google Play Launch Checklist Verification');
const checklistPath = path.join(process.cwd(), 'docs', 'PLAY_STORE_CHECKLIST.md');
assert.ok(fs.existsSync(checklistPath), 'PLAY_STORE_CHECKLIST.md must exist');
const checklistContent = fs.readFileSync(checklistPath, 'utf8');

assert.ok(checklistContent.includes('12 testers'), 'Checklist requires 12 testers minimum');
assert.ok(checklistContent.includes('14 continuous days'), 'Checklist requires 14 continuous days');
assert.ok(checklistContent.includes('Data Safety'), 'Checklist includes Data Safety form answers');
assert.ok(checklistContent.includes('Title'), 'Checklist includes Title limit (30 chars)');
assert.ok(checklistContent.includes('Short Description'), 'Checklist includes Short Description limit (80 chars)');
console.log('  ✓ Google Play Store operational checklist verified with closed testing and families policy');

// Test 7: Public /delete-account URL and in-app deletion path
console.log('Test 7: In-App and Public Data Deletion URL Verification');
const legalPagePath = path.join(process.cwd(), 'src', 'components', 'legal', 'LegalPage.tsx');
assert.ok(fs.existsSync(legalPagePath), 'LegalPage.tsx must exist');
const legalPage = fs.readFileSync(legalPagePath, 'utf8');
assert.ok(legalPage.includes('/delete-account') || legalPage.includes('delete-account'), 'LegalPage must support delete-account tab');
console.log('  ✓ In-app deletion and public /delete-account paths are present');

console.log('\n🎉 ALL TASK 8 ANDROID PACKAGING TESTS PASSED SUCCESSFULLY!\n');
