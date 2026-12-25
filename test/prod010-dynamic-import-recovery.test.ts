/**
 * PROD-010 Regression Tests — Post-Deployment Dynamic Import Failure Recovery & Caching
 *
 * Verifies:
 * 1. Normal lazy-loaded module imports resolve cleanly without triggering reload.
 * 2. Chunk/dynamic-import errors (Vite, Safari, Firefox, Webpack patterns) are detected accurately.
 * 3. First stale-chunk failure triggers exactly ONE reload and records cooldown in sessionStorage.
 * 4. Subsequent chunk failure within the 30s cooldown window does NOT reload (prevents infinite reload loop).
 * 5. After the cooldown window elapses, recovery is allowed again.
 * 6. Non-chunk errors never trigger automatic reload.
 * 7. vercel.json excludes /assets/, /content/, /icons/, /sw.js, /manifest.webmanifest from the
 *    catch-all SPA rewrite (preventing 200 text/html immutable cache poisoning), while keeping
 *    immutable caching on fingerprinted /assets/* and must-revalidate on /index.html and /sw.js.
 * 8. public/sw.js bumps cache version and refuses to cache text/html responses under .js/.css URLs.
 * 9. main.tsx installs global vite:preloadError listeners and renders clear fallback messaging.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CHUNK_RECOVERY_COOLDOWN_MS,
  CHUNK_RECOVERY_STORAGE_KEY,
  attemptChunkRecovery,
  isChunkLoadError,
  lazyWithRetry
} from '../src/utils/chunkRecovery.js';

function createMockStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    setItem: (k: string, v: string) => {
      map.set(k, String(v));
    },
    removeItem: (k: string) => {
      map.delete(k);
    }
  };
}

let passed = 0;

// 1. Chunk load error detection covers real browser dynamic-import failure messages
{
  const chunkErrors = [
    new TypeError('Failed to fetch dynamically imported module: https://www.jifuno.com/assets/App-BLXhc2DF.js'),
    new TypeError('Importing a module script failed.'),
    new Error('error loading dynamically imported module'),
    new Error('Loading chunk 42 failed.'),
    Object.assign(new Error('Chunk failed'), { name: 'ChunkLoadError' })
  ];
  for (const err of chunkErrors) {
    assert.equal(isChunkLoadError(err), true, `Expected chunk error detection for: ${err.message}`);
  }
  assert.equal(isChunkLoadError(new Error('Regular runtime bug')), false);
  assert.equal(isChunkLoadError(null), false);
  console.log('  ✓ Dynamic-import / chunk load errors detected accurately across browser messages');
  passed++;
}

// 2. Bounded single-reload recovery & infinite-loop prevention
{
  const storage = createMockStorage();
  let reloads = 0;
  const reload = () => {
    reloads++;
  };
  const err = new TypeError('Failed to fetch dynamically imported module: https://www.jifuno.com/assets/App-OLD.js');

  const first = attemptChunkRecovery(err, { now: 100_000, storage, reload });
  assert.deepEqual(first, { recovered: true, reason: 'reloaded' });
  assert.equal(reloads, 1);
  assert.equal(storage.getItem(CHUNK_RECOVERY_STORAGE_KEY), '100000');

  // Second failure 5 seconds later must NOT reload (loop protection)
  const second = attemptChunkRecovery(err, { now: 105_000, storage, reload });
  assert.deepEqual(second, { recovered: false, reason: 'cooldown' });
  assert.equal(reloads, 1, 'Must never reload twice within cooldown window');

  // Failure after cooldown elapses allows a fresh recovery
  const afterCooldown = attemptChunkRecovery(err, {
    now: 100_000 + CHUNK_RECOVERY_COOLDOWN_MS + 1,
    storage,
    reload
  });
  assert.deepEqual(afterCooldown, { recovered: true, reason: 'reloaded' });
  assert.equal(reloads, 2);
  console.log('  ✓ Bounded recovery reloads once per cooldown window and prevents infinite reload loops');
  passed++;
}

// 3. Non-chunk errors never trigger reload
{
  const storage = createMockStorage();
  let reloads = 0;
  const res = attemptChunkRecovery(new Error('TypeError: cannot read properties of undefined'), {
    now: 200_000,
    storage,
    reload: () => {
      reloads++;
    }
  });
  assert.deepEqual(res, { recovered: false, reason: 'not-chunk-error' });
  assert.equal(reloads, 0);
  console.log('  ✓ Non-chunk runtime errors do not trigger automatic reload');
  passed++;
}

// 4. Normal lazyWithRetry wraps React.lazy cleanly without triggering reload
{
  let reloads = 0;
  const LazyComp = lazyWithRetry(
    async () => ({ default: (() => null) as any }),
    {
      storage: createMockStorage(),
      reload: () => {
        reloads++;
      }
    }
  );
  assert.ok(LazyComp && typeof LazyComp === 'object', 'lazyWithRetry must return a React lazy component');
  assert.equal(reloads, 0);
  console.log('  ✓ lazyWithRetry returns a valid React.lazy component without spurious reloads');
  passed++;
}

// 5. vercel.json rewrite & caching rules prevent 200 text/html immutable cache poisoning
{
  const vercelCfg = JSON.parse(fs.readFileSync(path.resolve('vercel.json'), 'utf8'));
  const spaRewrite = vercelCfg.rewrites.find((r: any) => r.destination === '/index.html');
  assert.ok(spaRewrite, 'SPA rewrite to /index.html must exist');

  // Compile the regex (Vercel uses PCRE-compatible negative lookahead inside path segment)
  const re = new RegExp(`^${spaRewrite.source}$`);
  assert.equal(re.test('/login'), true, '/login must still rewrite to /index.html');
  assert.equal(re.test('/privacy'), true, '/privacy must still rewrite to /index.html');
  assert.equal(re.test('/terms'), true, '/terms must still rewrite to /index.html');
  assert.equal(re.test('/assets/App-BLXhc2DF.js'), false, 'Missing /assets/*.js chunks must NOT rewrite to /index.html');
  assert.equal(re.test('/content/grade-4.json'), false, '/content/* must NOT rewrite to /index.html');
  assert.equal(re.test('/sw.js'), false, '/sw.js must NOT rewrite to /index.html');
  assert.equal(re.test('/manifest.webmanifest'), false, '/manifest.webmanifest must NOT rewrite to /index.html');

  const assetHeaderRule = vercelCfg.headers.find((h: any) => h.source === '/(assets|content)/(.*)');
  assert.ok(assetHeaderRule, 'Fingerprinted assets must keep immutable cache header');
  assert.equal(
    assetHeaderRule.headers.find((h: any) => h.key === 'Cache-Control')?.value,
    'public, max-age=31536000, immutable'
  );

  const htmlSwHeaderRule = vercelCfg.headers.find((h: any) => h.source === '/(index\\.html|sw\\.js)');
  assert.ok(htmlSwHeaderRule, '/index.html and /sw.js must have explicit must-revalidate Cache-Control');
  assert.equal(
    htmlSwHeaderRule.headers.find((h: any) => h.key === 'Cache-Control')?.value,
    'public, max-age=0, must-revalidate'
  );
  console.log('  ✓ vercel.json excludes static assets from SPA rewrite and sets correct Cache-Control headers');
  passed++;
}

// 6. public/sw.js prevents HTML poisoning under JS/CSS URLs and bumps cache name
{
  const swSrc = fs.readFileSync(path.resolve('public/sw.js'), 'utf8');
  assert.doesNotMatch(swSrc, /jifuno-core-v3-tokens/, 'SW cache name must be bumped to purge stale v3 entries');
  assert.match(swSrc, /isHtmlPoison/, 'SW must refuse to cache text/html responses under .js/.css URLs');
  console.log('  ✓ public/sw.js bumps cache version and blocks text/html poisoning of JS/CSS assets');
  passed++;
}

// 7. src/main.tsx wires global recovery listener and fallback UI
{
  const mainSrc = fs.readFileSync(path.resolve('src/main.tsx'), 'utf8');
  assert.match(mainSrc, /installGlobalChunkRecoveryListeners\(\)/, 'main.tsx must install vite:preloadError listener');
  assert.match(mainSrc, /attemptChunkRecovery\(err\)/, 'main.tsx must attempt bounded recovery on App chunk failure');
  assert.match(mainSrc, /Reload App/, 'main.tsx must show clear fallback Reload App CTA when recovery cannot proceed');
  console.log('  ✓ src/main.tsx wires global preload recovery and clear fallback messaging');
  passed++;
}

console.log(`\n✅ PROD-010 dynamic import recovery regression tests passed (${passed}/${passed})`);
