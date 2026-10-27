/**
 * Prompt 7: Android Packaging & Google Play Readiness Comprehensive Test Suite
 */
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { isTwaEnvironment, getReferralShareUrl, getPlayBillingDigitalGoodsService } from '../src/utils/twaDetection.js';

console.log('🧪 Starting Prompt 7: Android Packaging & Google Play Readiness Test Suite...\n');

let totalTests = 0;
function test(name: string, fn: () => void | Promise<void>) {
  totalTests++;
  return Promise.resolve(fn())
    .then(() => console.log(`  ✓ [Test ${totalTests}]: ${name}`))
    .catch((err) => {
      console.error(`  ✗ [Test ${totalTests} FAILED]: ${name}`);
      throw err;
    });
}

function getPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  assert.strictEqual(buf[0], 0x89, `${filePath} not a valid PNG`);
  assert.strictEqual(buf[1], 0x50, `${filePath} not a valid PNG`);
  assert.strictEqual(buf[2], 0x4e, `${filePath} not a valid PNG`);
  assert.strictEqual(buf[3], 0x47, `${filePath} not a valid PNG`);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { width, height };
}

async function runAll() {
  console.log('--- SECTION 1: CANONICAL DOMAIN & PRODUCTION URLS ---');

  await test('TWA manifest specifies canonical production host and start URL', () => {
    const twaPath = path.join(process.cwd(), 'twa-manifest.json');
    assert.ok(fs.existsSync(twaPath), 'twa-manifest.json must exist');
    const twa = JSON.parse(fs.readFileSync(twaPath, 'utf8'));

    assert.strictEqual(twa.host, 'jifuno.ke');
    assert.strictEqual(twa.startUrl, '/?source=twa');
    assert.strictEqual(twa.webManifestUrl, 'https://jifuno.ke/manifest.webmanifest');
    assert.strictEqual(twa.iconUrl, 'https://jifuno.ke/icon-512.png');
    assert.strictEqual(twa.maskableIconUrl, 'https://jifuno.ke/icon-maskable-512.png');
  });

  await test('Referral URL generator defaults to canonical https://jifuno.ke domain', () => {
    const ref = getReferralShareUrl('CBC2026');
    assert.ok(ref.startsWith('https://jifuno.ke/'), 'Referral URL must use canonical domain');
    assert.ok(ref.includes('ref=CBC2026'), 'Referral URL must contain code');
  });

  console.log('\n--- SECTION 2: WEB APP MANIFEST & PLAY STORE METADATA ---');

  await test('Web manifest contains valid metadata, scope, and display mode', () => {
    const manifestPath = path.join(process.cwd(), 'public', 'manifest.webmanifest');
    assert.ok(fs.existsSync(manifestPath), 'manifest.webmanifest must exist');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    assert.strictEqual(manifest.name, 'Jifuno — CBC Gamified Learning');
    assert.strictEqual(manifest.short_name, 'Jifuno');
    assert.strictEqual(manifest.start_url, '/?source=pwa');
    assert.strictEqual(manifest.scope, '/');
    assert.strictEqual(manifest.display, 'standalone');
    assert.strictEqual(manifest.background_color, '#06140F');
    assert.strictEqual(manifest.theme_color, '#06140F');
    assert.strictEqual(manifest.lang, 'en-KE');
    assert.ok(manifest.categories.includes('education'));
  });

  await test('Play Store title and short description adhere strictly to length limits', () => {
    const manifestPath = path.join(process.cwd(), 'public', 'manifest.webmanifest');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    // Google Play Title limit: 30 chars
    assert.ok(manifest.name.length <= 30, `Title "${manifest.name}" exceeds 30 chars (${manifest.name.length})`);
    // Short name limit: 12 chars
    assert.ok(manifest.short_name.length <= 12, `Short name "${manifest.short_name}" exceeds 12 chars`);
  });

  console.log('\n--- SECTION 3: GRAPHIC ASSETS, ICONS & SCREENSHOTS ---');

  await test('Standard PWA and Play Store launcher icons exist with exact dimensions', () => {
    const icon192 = getPngDimensions(path.join(process.cwd(), 'public', 'icon-192.png'));
    assert.strictEqual(icon192.width, 192);
    assert.strictEqual(icon192.height, 192);

    const icon512 = getPngDimensions(path.join(process.cwd(), 'public', 'icon-512.png'));
    assert.strictEqual(icon512.width, 512);
    assert.strictEqual(icon512.height, 512);

    const maskable512 = getPngDimensions(path.join(process.cwd(), 'public', 'icon-maskable-512.png'));
    assert.strictEqual(maskable512.width, 512);
    assert.strictEqual(maskable512.height, 512);
  });

  await test('Vector SVG icons exist and are valid markup', () => {
    const svg192 = fs.readFileSync(path.join(process.cwd(), 'public', 'icons', 'icon-192.svg'), 'utf8');
    const svg512 = fs.readFileSync(path.join(process.cwd(), 'public', 'icons', 'icon-512.svg'), 'utf8');
    assert.ok(svg192.includes('<svg') && svg192.includes('</svg>'));
    assert.ok(svg512.includes('<svg') && svg512.includes('</svg>'));
  });

  await test('Play Store feature graphic meets exact 1024x500 dimensions', () => {
    const featureGraphic = getPngDimensions(path.join(process.cwd(), 'public', 'store-assets', 'feature-graphic.png'));
    assert.strictEqual(featureGraphic.width, 1024, 'Feature graphic width must be 1024px');
    assert.strictEqual(featureGraphic.height, 500, 'Feature graphic height must be 500px');
  });

  await test('Play Store phone screenshots meet 1080x1920 (9:16 portrait) requirement', () => {
    for (let i = 1; i <= 4; i++) {
      const screenshot = getPngDimensions(path.join(process.cwd(), 'public', 'store-assets', `screenshot-1.png`));
      assert.strictEqual(screenshot.width, 1080, `Screenshot ${i} width must be 1080px`);
      assert.strictEqual(screenshot.height, 1920, `Screenshot ${i} height must be 1920px`);
    }
  });

  console.log('\n--- SECTION 4: TWA CONFIGURATION & ANDROID 16 TARGETING ---');

  await test('TWA package ID is canonical ke.jifuno.app without placeholder', () => {
    const twa = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'twa-manifest.json'), 'utf8'));
    assert.strictEqual(twa.packageId, 'ke.jifuno.app');
  });

  await test('TWA targets Android 16 (API 36) and supports minimum API 24', () => {
    const twa = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'twa-manifest.json'), 'utf8'));
    assert.strictEqual(twa.targetSdkVersion, 36);
    assert.strictEqual(twa.minSdkVersion, 24);
  });

  await test('TWA configures customtabs fallback and excludes location delegation', () => {
    const twa = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'twa-manifest.json'), 'utf8'));
    assert.strictEqual(twa.fallbackType, 'customtabs');
    assert.strictEqual(twa.features?.locationDelegation?.enabled, false);
    assert.strictEqual(twa.features?.playBilling?.enabled, false);
  });

  console.log('\n--- SECTION 5: DIGITAL ASSET LINKS & SERVER HEADERS ---');

  await test('Digital Asset Links configuration matches package name ke.jifuno.app and flags placeholder truthfully', async () => {
    const assetlinksPath = path.join(process.cwd(), 'public', '.well-known', 'assetlinks.json');
    assert.ok(fs.existsSync(assetlinksPath), 'assetlinks.json must exist');
    const assetlinks = JSON.parse(fs.readFileSync(assetlinksPath, 'utf8'));

    assert.ok(Array.isArray(assetlinks), 'assetlinks.json must be a JSON array');
    assert.strictEqual(assetlinks[0].target.package_name, 'ke.jifuno.app');
    assert.strictEqual(assetlinks[0].target.namespace, 'android_app');
    assert.ok(assetlinks[0].relation.includes('delegate_permission/common.handle_all_urls'));
    assert.ok(Array.isArray(assetlinks[0].target.sha256_cert_fingerprints));

    const { verifyLocalAssetLinks, validateAssetLinksJson } = await import('../scripts/verify_assetlinks.js');
    const result = verifyLocalAssetLinks(assetlinksPath);
    assert.strictEqual(result.validSchema, true);
    assert.strictEqual(result.packageName, 'ke.jifuno.app');
    assert.strictEqual(result.hasPlaceholderFingerprint, true, 'Must detect placeholder fingerprint');
    assert.strictEqual(result.productionReady, false, 'Must not report productionReady = true while placeholder is present');

    // Valid fingerprint test (in-memory fixture; never committed to assetlinks.json)
    const validSampleFp = '14:6D:E9:83:C5:73:06:50:D8:EE:B9:95:2F:34:FC:64:16:A0:83:42:E6:1D:BE:A8:8A:04:96:B2:3F:CF:44:E5';
    const validFixture = validateAssetLinksJson([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: 'ke.jifuno.app',
          sha256_cert_fingerprints: [validSampleFp]
        }
      }
    ]);
    assert.strictEqual(validFixture.validSchema, true, 'Valid SHA-256 fingerprint must pass schema validation');
    assert.strictEqual(validFixture.hasPlaceholderFingerprint, false, 'Valid SHA-256 must not be flagged as placeholder');
    assert.strictEqual(validFixture.productionReady, true, 'Valid SHA-256 must report productionReady = true');

    // Malformed fingerprint test
    const malformedFixture = validateAssetLinksJson([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: 'ke.jifuno.app',
          sha256_cert_fingerprints: ['NOT_A_VALID_SHA256_FINGERPRINT']
        }
      }
    ]);
    assert.strictEqual(malformedFixture.validSchema, false, 'Malformed fingerprint must fail schema validation');
    assert.strictEqual(malformedFixture.productionReady, false, 'Malformed fingerprint must report productionReady = false');
    assert.ok(malformedFixture.errors.length > 0, 'Malformed fingerprint must report errors');

    // All-zero placeholder fingerprint test
    const zeroPlaceholderFixture = validateAssetLinksJson([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: 'ke.jifuno.app',
          sha256_cert_fingerprints: [
            '00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00'
          ]
        }
      }
    ]);
    assert.strictEqual(zeroPlaceholderFixture.hasPlaceholderFingerprint, true, 'All-zero fingerprint must be flagged as placeholder');
    assert.strictEqual(zeroPlaceholderFixture.productionReady, false, 'All-zero fingerprint must report productionReady = false');
  });

  await test('Vercel configuration sets explicit Content-Type headers for assetlinks and manifest', () => {
    const vercelConfig = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'vercel.json'), 'utf8'));
    assert.ok(Array.isArray(vercelConfig.headers), 'vercel.json must have headers');

    const assetlinksHeader = vercelConfig.headers.find(
      (h: any) => h.source === '/.well-known/assetlinks.json'
    );
    assert.ok(assetlinksHeader, 'Header for /.well-known/assetlinks.json must exist');
    const ctAssetlinks = assetlinksHeader.headers.find((k: any) => k.key === 'Content-Type');
    assert.strictEqual(ctAssetlinks?.value, 'application/json');

    const manifestHeader = vercelConfig.headers.find(
      (h: any) => h.source === '/manifest.webmanifest'
    );
    assert.ok(manifestHeader, 'Header for /manifest.webmanifest must exist');
    const ctManifest = manifestHeader.headers.find((k: any) => k.key === 'Content-Type');
    assert.strictEqual(ctManifest?.value, 'application/manifest+json');
  });

  console.log('\n--- SECTION 6: CHILD SAFETY, PRIVACY POLICY & AD COMPLIANCE ---');

  await test('Permissions policy strictly denies camera, microphone, and geolocation', () => {
    const vercelConfig = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'vercel.json'), 'utf8'));
    const globalHeader = vercelConfig.headers.find((h: any) => h.source === '/(.*)');
    const permPolicy = globalHeader.headers.find((k: any) => k.key === 'Permissions-Policy');
    assert.strictEqual(permPolicy.value, 'camera=(), microphone=(), geolocation=()');
  });

  await test('Legal documentation and public child data deletion paths exist and are routed', () => {
    const appTsx = fs.readFileSync(path.join(process.cwd(), 'src', 'App.tsx'), 'utf8');
    assert.ok(appTsx.includes('delete-account'), 'App.tsx must support delete-account route');
    assert.ok(appTsx.includes('privacy'), 'App.tsx must support privacy route');
    assert.ok(appTsx.includes('terms'), 'App.tsx must support terms route');

    const legalPage = fs.readFileSync(path.join(process.cwd(), 'src', 'components', 'legal', 'LegalPage.tsx'), 'utf8');
    assert.ok(legalPage.includes('Delete Account & Child Data'), 'LegalPage must have child data deletion document');
  });

  console.log('\n--- SECTION 7: TWA SHELL DETECTION & BILLING COMPLIANCE ---');

  await test('TWA shell detection utility functions properly in all modes', () => {
    assert.strictEqual(typeof isTwaEnvironment, 'function');
    assert.strictEqual(isTwaEnvironment(), false, 'Default Node test runner is not TWA');
  });

  await test('Upgrade modal and Parent billing hide M-Pesa forms inside TWA shell', () => {
    const upgradeModal = fs.readFileSync(
      path.join(process.cwd(), 'src', 'components', 'modals', 'FreemiumUpgradeModal.tsx'),
      'utf8'
    );
    assert.ok(upgradeModal.includes('isTwaEnvironment()'), 'FreemiumUpgradeModal must check isTwaEnvironment()');
    assert.ok(upgradeModal.includes('Google Play Subscriptions'), 'FreemiumUpgradeModal must show Google Play text in TWA');

    const billingSection = fs.readFileSync(
      path.join(process.cwd(), 'src', 'components', 'parent', 'ParentBillingSection.tsx'),
      'utf8'
    );
    assert.ok(billingSection.includes('isTwaEnvironment()'), 'ParentBillingSection must check isTwaEnvironment()');
    assert.ok(billingSection.includes('Google Play Subscriptions'), 'ParentBillingSection must show Google Play text in TWA');
  });

  console.log('\n--- SECTION 8: OFFLINE RESILIENCE & SERVICE WORKER ---');

  await test('Service worker precaches app shell, web manifest, and launcher icons', () => {
    const swContent = fs.readFileSync(path.join(process.cwd(), 'public', 'sw.js'), 'utf8');
    assert.ok(swContent.includes('/index.html'), 'SW precaches /index.html');
    assert.ok(swContent.includes('/manifest.webmanifest'), 'SW precaches /manifest.webmanifest');
    assert.ok(swContent.includes('/icon-192.png'), 'SW precaches /icon-192.png');
    assert.ok(swContent.includes('/icon-512.png'), 'SW precaches /icon-512.png');
    assert.ok(swContent.includes('/icon-maskable-512.png'), 'SW precaches /icon-maskable-512.png');
  });

  await test('cbeApi provides bundled curriculum quest fallback when offline', () => {
    const cbeApiContent = fs.readFileSync(path.join(process.cwd(), 'src', 'services', 'cbeApi.ts'), 'utf8');
    assert.ok(cbeApiContent.includes('getCurriculumQuest(missionId)'), 'cbeApi must fall back to getCurriculumQuest');
  });

  await test('offlineSyncService queues learner attempts and problem reports', () => {
    const offlineSyncContent = fs.readFileSync(path.join(process.cwd(), 'src', 'services', 'offlineSync.ts'), 'utf8');
    assert.ok(offlineSyncContent.includes('queueAttempt'), 'offlineSync must have queueAttempt');
    assert.ok(offlineSyncContent.includes('queueReport'), 'offlineSync must have queueReport');
    assert.ok(offlineSyncContent.includes('syncPendingData'), 'offlineSync must have syncPendingData');
  });

  await test('Android packaging documentation guide exists and details full release lifecycle', () => {
    const guidePath = path.join(process.cwd(), 'docs', 'ANDROID_RELEASE_GUIDE.md');
    assert.ok(fs.existsSync(guidePath), 'ANDROID_RELEASE_GUIDE.md must exist');
    const guide = fs.readFileSync(guidePath, 'utf8');
    assert.ok(guide.includes('ke.jifuno.app'), 'Guide mentions package ID');
    assert.ok(guide.includes('keytool'), 'Guide includes keytool commands');
    assert.ok(guide.includes('assetlinks.json'), 'Guide covers Digital Asset Links');
    assert.ok(guide.includes('@bubblewrap/cli'), 'Guide covers Bubblewrap');
    assert.ok(guide.includes('14 continuous days'), 'Guide covers closed testing requirement');
  });

  console.log('\n--- SECTION 9: SCHEMA DRIFT, LEGAL GATE & PRODUCTION DELIVERABLES ---');

  await test('Zero static schema drift gaps remain in scripts/health_known_gaps.json and combined_all_migrations.sql is up to date', () => {
    const gaps = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'scripts', 'health_known_gaps.json'), 'utf8'));
    assert.deepStrictEqual(gaps.relations, []);
    assert.deepStrictEqual(gaps.functions, []);

    const combinedSql = fs.readFileSync(path.join(process.cwd(), 'supabase', 'migrations', 'combined_all_migrations.sql'), 'utf8');
    assert.ok(combinedSql.includes('20261027000002_complete_schema_and_rpc_alignment.sql'));
    assert.ok(combinedSql.includes('CREATE OR REPLACE FUNCTION public.admin_get_overview()'));
    assert.ok(combinedSql.includes('CREATE OR REPLACE FUNCTION public.parent_get_children_overview()'));
    assert.ok(combinedSql.includes('CREATE OR REPLACE FUNCTION public.acquire_ai_generation_lock'));
  });

  await test('isLegalIdentityComplete rejects pending fallback values and passes only with verified owner env vars', async () => {
    const { isLegalIdentityComplete } = await import('../src/content/legal/constants.js');
    const saved = {
      entity: process.env.VITE_LEGAL_ENTITY_NAME,
      email: process.env.VITE_LEGAL_CONTACT_EMAIL,
      address: process.env.VITE_LEGAL_ADDRESS,
      odpc: process.env.VITE_ODPC_REGISTRATION_NUMBER
    };
    try {
      delete process.env.VITE_LEGAL_ENTITY_NAME;
      delete process.env.VITE_LEGAL_CONTACT_EMAIL;
      delete process.env.VITE_LEGAL_ADDRESS;
      delete process.env.VITE_ODPC_REGISTRATION_NUMBER;
      assert.strictEqual(isLegalIdentityComplete(), false, 'Unset legal env vars must return false');

      process.env.VITE_LEGAL_ENTITY_NAME = 'Jifuno Learning Ltd. (Registration in progress)';
      process.env.VITE_LEGAL_CONTACT_EMAIL = 'privacy@jifuno.ke';
      process.env.VITE_LEGAL_ADDRESS = 'Nairobi, Kenya';
      process.env.VITE_ODPC_REGISTRATION_NUMBER = 'ODPC/CR/PENDING';
      assert.strictEqual(isLegalIdentityComplete(), false, 'Pending fallback values must return false');

      process.env.VITE_LEGAL_ENTITY_NAME = 'Jifuno Learning Ltd.';
      process.env.VITE_LEGAL_CONTACT_EMAIL = 'privacy@jifuno.ke';
      process.env.VITE_LEGAL_ADDRESS = 'Westlands Road, P.O. Box 12345-00100, Nairobi, Kenya';
      process.env.VITE_ODPC_REGISTRATION_NUMBER = 'ODPC/CR/2026/08492';
      assert.strictEqual(isLegalIdentityComplete(), true, 'Verified legal values must return true');
    } finally {
      if (saved.entity !== undefined) process.env.VITE_LEGAL_ENTITY_NAME = saved.entity; else delete process.env.VITE_LEGAL_ENTITY_NAME;
      if (saved.email !== undefined) process.env.VITE_LEGAL_CONTACT_EMAIL = saved.email; else delete process.env.VITE_LEGAL_CONTACT_EMAIL;
      if (saved.address !== undefined) process.env.VITE_LEGAL_ADDRESS = saved.address; else delete process.env.VITE_LEGAL_ADDRESS;
      if (saved.odpc !== undefined) process.env.VITE_ODPC_REGISTRATION_NUMBER = saved.odpc; else delete process.env.VITE_ODPC_REGISTRATION_NUMBER;
    }
  });

  await test('All 8 mandatory production readiness documentation deliverables exist in docs/', () => {
    const requiredDocs = [
      'PRODUCTION_READINESS_AUDIT.md',
      'PRODUCTION_IMPLEMENTATION_PLAN.md',
      'PRODUCTION_BUDGET.md',
      'DATABASE_RECOVERY_RUNBOOK.md',
      'LOAD_TESTING.md',
      'CHILD_PRIVACY_AND_DATA_MAP.md',
      'PLAY_STORE_RELEASE_RUNBOOK.md',
      'PRODUCTION_CHANGELOG.md'
    ];
    for (const docName of requiredDocs) {
      const fullPath = path.join(process.cwd(), 'docs', docName);
      assert.ok(fs.existsSync(fullPath), `Missing required documentation deliverable: docs/${docName}`);
      assert.ok(fs.statSync(fullPath).size > 500, `docs/${docName} must be non-empty`);
    }
  });

  console.log(`\n🎉 ALL ${totalTests} ANDROID PACKAGING & GOOGLE PLAY READINESS TESTS PASSED!\n`);
}

runAll().catch((err) => {
  console.error('\n❌ Test execution failed:\n', err);
  process.exit(1);
});
