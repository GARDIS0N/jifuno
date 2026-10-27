import fs from 'node:fs';
import path from 'node:path';

export interface AssetLinksVerificationResult {
  validSchema: boolean;
  packageName: string | null;
  fingerprints: string[];
  hasPlaceholderFingerprint: boolean;
  productionReady: boolean;
  hostedVerified: boolean | null;
  errors: string[];
  warnings: string[];
}

const SHA256_FINGERPRINT_REGEX = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/i;
const EXPECTED_PACKAGE_ID = 'ke.jifuno.app';

export function validateAssetLinksJson(parsed: any): AssetLinksVerificationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!Array.isArray(parsed) || parsed.length === 0) {
    errors.push('assetlinks.json must be a non-empty JSON array.');
    return {
      validSchema: false,
      packageName: null,
      fingerprints: [],
      hasPlaceholderFingerprint: false,
      productionReady: false,
      hostedVerified: null,
      errors,
      warnings
    };
  }

  const entry = parsed[0];
  const relations: string[] = Array.isArray(entry?.relation) ? entry.relation : [];
  const target = entry?.target || {};
  const namespace = target.namespace;
  const packageName = typeof target.package_name === 'string' ? target.package_name : null;
  const fingerprints: string[] = Array.isArray(target.sha256_cert_fingerprints)
    ? target.sha256_cert_fingerprints.map(String)
    : [];

  if (!relations.includes('delegate_permission/common.handle_all_urls')) {
    errors.push('Missing relation "delegate_permission/common.handle_all_urls".');
  }
  if (namespace !== 'android_app') {
    errors.push(`Expected target.namespace "android_app", got "${namespace}".`);
  }
  if (packageName !== EXPECTED_PACKAGE_ID) {
    errors.push(`Expected target.package_name "${EXPECTED_PACKAGE_ID}", got "${packageName}".`);
  }
  if (fingerprints.length === 0) {
    errors.push('target.sha256_cert_fingerprints must contain at least one entry.');
  }

  let hasPlaceholderFingerprint = false;
  let validFingerprintCount = 0;

  for (const fp of fingerprints) {
    const upper = fp.toUpperCase().trim();
    if (
      upper.includes('TODO') ||
      upper.includes('REPLACE') ||
      upper.includes('PLACEHOLDER') ||
      upper.startsWith('00:00:00:00')
    ) {
      hasPlaceholderFingerprint = true;
      warnings.push(
        `Placeholder fingerprint detected ("${fp}"). Obtain the actual Play App Signing SHA-256 certificate fingerprint from Google Play Console (Setup -> App signing) before claiming Play Store production readiness.`
      );
    } else if (SHA256_FINGERPRINT_REGEX.test(fp)) {
      validFingerprintCount++;
    } else {
      errors.push(`Invalid SHA-256 certificate fingerprint format: "${fp}". Expected 32 colon-separated hex bytes.`);
    }
  }

  const validSchema = errors.length === 0;
  const productionReady = validSchema && !hasPlaceholderFingerprint && validFingerprintCount > 0;

  return {
    validSchema,
    packageName,
    fingerprints,
    hasPlaceholderFingerprint,
    productionReady,
    hostedVerified: null,
    errors,
    warnings
  };
}

export function verifyLocalAssetLinks(filePath?: string): AssetLinksVerificationResult {
  const targetPath = filePath || path.resolve(process.cwd(), 'public', '.well-known', 'assetlinks.json');

  if (!fs.existsSync(targetPath)) {
    return {
      validSchema: false,
      packageName: null,
      fingerprints: [],
      hasPlaceholderFingerprint: false,
      productionReady: false,
      hostedVerified: null,
      errors: [`Missing Digital Asset Links file at ${targetPath}`],
      warnings: []
    };
  }

  let parsed: any;
  try {
    parsed = JSON.parse(fs.readFileSync(targetPath, 'utf8'));
  } catch (err: any) {
    return {
      validSchema: false,
      packageName: null,
      fingerprints: [],
      hasPlaceholderFingerprint: false,
      productionReady: false,
      hostedVerified: null,
      errors: [`Invalid JSON in ${targetPath}: ${err.message}`],
      warnings: []
    };
  }

  return validateAssetLinksJson(parsed);
}

export async function verifyHostedAssetLinks(
  hostedUrl = 'https://jifuno.ke/.well-known/assetlinks.json',
  expectedFingerprint?: string
): Promise<{
  reachable: boolean;
  status?: number;
  contentType?: string | null;
  matchesPackage: boolean;
  matchesFingerprint: boolean;
  error?: string;
}> {
  try {
    const res = await fetch(hostedUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' }
    });
    const contentType = res.headers.get('content-type');
    if (!res.ok) {
      return {
        reachable: false,
        status: res.status,
        contentType,
        matchesPackage: false,
        matchesFingerprint: false,
        error: `Hosted endpoint returned HTTP ${res.status}`
      };
    }

    const body = await res.json();
    const validation = validateAssetLinksJson(body);
    const matchesPackage = validation.packageName === EXPECTED_PACKAGE_ID;
    const matchesFingerprint = expectedFingerprint
      ? validation.productionReady &&
        validation.fingerprints.map((f) => f.toUpperCase()).includes(expectedFingerprint.toUpperCase())
      : validation.productionReady;

    return {
      reachable: true,
      status: res.status,
      contentType,
      matchesPackage,
      matchesFingerprint,
      error: !matchesPackage
        ? `Hosted package_name "${validation.packageName}" does not match "${EXPECTED_PACKAGE_ID}"`
        : !matchesFingerprint
          ? 'Hosted assetlinks.json does not yet contain a verified production SHA-256 fingerprint'
          : undefined
    };
  } catch (err: any) {
    return {
      reachable: false,
      matchesPackage: false,
      matchesFingerprint: false,
      error: err?.message || String(err)
    };
  }
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));

if (isMain) {
  (async () => {
    const args = new Set(process.argv.slice(2));
    const remoteMode = args.has('--remote');
    const local = verifyLocalAssetLinks();
    console.log('=== Digital Asset Links Verification ===');
    console.log(`Package ID: ${local.packageName}`);
    console.log(`Schema Valid: ${local.validSchema}`);
    console.log(`Has Placeholder Fingerprint: ${local.hasPlaceholderFingerprint}`);
    console.log(`Production Ready: ${local.productionReady}`);
    if (local.warnings.length > 0) {
      for (const w of local.warnings) console.warn(`[WARNING] ${w}`);
    }
    if (local.errors.length > 0) {
      for (const e of local.errors) console.error(`[ERROR] ${e}`);
      process.exit(1);
    }
    if (!local.productionReady) {
      console.error(
        '[ERROR] Digital Asset Links verification failed: productionReady is false (placeholder SHA-256 fingerprint is still present).'
      );
      process.exit(1);
    }

    if (remoteMode) {
      const remote = await verifyHostedAssetLinks();
      console.log(`Hosted Reachable: ${remote.reachable}`);
      console.log(`Hosted Matches Package: ${remote.matchesPackage}`);
      console.log(`Hosted Matches Fingerprint: ${remote.matchesFingerprint}`);
      if (!remote.reachable || !remote.matchesPackage || !remote.matchesFingerprint) {
        console.error(`[ERROR] ${remote.error || 'Hosted assetlinks.json verification failed.'}`);
        process.exit(1);
      }
    }
  })();
}

