/**
 * Jifuno Command Center — Live Endpoint Smoke-Test CLI
 *
 * Usage:
 *   node scripts/verify_command_center_live.mjs [BASE_URL] [EXTENSION_ID]
 *
 * Example:
 *   node scripts/verify_command_center_live.mjs http://localhost:3000
 *   node scripts/verify_command_center_live.mjs https://jifuno.ke abcdefghijklmnopabcdefghijklmnop
 *
 * Verifies:
 * 1. Backend /api/health is reachable.
 * 2. Every /api/ops/* endpoint rejects unauthenticated requests with HTTP 401.
 * 3. CORS preflight behaves as expected for the provided Chrome Extension ID.
 */

const baseUrl = (process.argv[2] || 'http://localhost:3000').replace(/\/+$/, '');
const extensionId = process.argv[3] || '';

async function main() {
  console.log(`[smoke] Target: ${baseUrl}`);

  const healthRes = await fetch(`${baseUrl}/api/health`);
  if (!healthRes.ok) {
    throw new Error(`/api/health returned HTTP ${healthRes.status}`);
  }
  console.log(`  PASS: GET /api/health -> ${healthRes.status}`);

  const protectedEndpoints = [
    '/api/ops/session',
    '/api/ops/overview',
    '/api/ops/control-plane',
    '/api/ops/engine/status',
    '/api/ops/health',
    '/api/ops/health-monitor',
    '/api/ops/alerts',
    '/api/ops/incidents',
    '/api/ops/learners',
    '/api/ops/payments',
    '/api/ops/content',
    '/api/ops/audit-logs',
    '/api/ops/approvals',
  ];

  for (const ep of protectedEndpoints) {
    const res = await fetch(`${baseUrl}${ep}`);
    if (res.status !== 401) {
      throw new Error(`Expected 401 for unauthenticated GET ${ep}, got ${res.status}`);
    }
  }
  console.log(`  PASS: All ${protectedEndpoints.length} /api/ops/* endpoints enforce 401 unauthenticated rejection`);

  if (extensionId) {
    const origin = `chrome-extension://${extensionId}`;
    const preflight = await fetch(`${baseUrl}/api/ops/session`, {
      method: 'OPTIONS',
      headers: {
        Origin: origin,
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'Authorization,Content-Type',
      },
    });
    const allowOrigin = preflight.headers.get('access-control-allow-origin');
    if (allowOrigin !== origin) {
      throw new Error(`CORS preflight failed for ${origin}: access-control-allow-origin=${allowOrigin}`);
    }
    console.log(`  PASS: CORS preflight allows ${origin}`);
  }

  console.log('[smoke] All live Command Center checks passed.');
}

main().catch((err) => {
  console.error('[smoke] FAILED:', err.message);
  process.exit(1);
});
