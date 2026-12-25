/**
 * Jifuno Service Worker
 * Offline-first PWA caching for Kenya CBC Grades 3-6 learners.
 * Optimized for low-end Android phones with patchy connectivity.
 */

const CACHE_NAME = 'jifuno-core-v4-assets';

const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon-192.svg',
  '/icons/icon-512.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch((err) => {
        console.warn('[SW] Precache partial error (continuing):', err);
      });
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

// Precache next lessons for learner's grade dynamically upon command from client
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'PRECACHE_GRADE_LESSONS') {
    const urls = event.data.urls;
    if (Array.isArray(urls) && urls.length > 0) {
      caches.open(CACHE_NAME).then((cache) => {
        cache.addAll(urls).catch((err) => {
          console.warn('[SW] Precache grade lessons partial error:', err);
        });
      });
    }
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  // Only handle GET requests
  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);

  // Bypass WebSocket or real-time tutor endpoints
  if (url.pathname.startsWith('/api/live') || url.protocol === 'ws:' || url.protocol === 'wss:') {
    return;
  }

  // 1. Navigation requests (App Shell): Network first, refresh cached /index.html on 200 HTML
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          const contentType = networkResponse.headers.get('content-type') || '';
          if (networkResponse && networkResponse.status === 200 && contentType.includes('text/html')) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
          }
          return networkResponse;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          const cachedIndex = await cache.match('/index.html');
          return cachedIndex || cache.match('/');
        })
    );
    return;
  }

  // 2. Static Assets (JS, CSS, SVGs, Fonts): Stale-while-revalidate (never cache HTML under JS/CSS URLs)
  const isStaticAsset =
    url.pathname.startsWith('/assets/') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.woff2') ||
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com');

  if (isStaticAsset) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        const fetchPromise = fetch(request).then((networkResponse) => {
          const contentType = (networkResponse.headers.get('content-type') || '').toLowerCase();
          const isScriptOrStyle =
            url.pathname.endsWith('.js') ||
            url.pathname.endsWith('.mjs') ||
            url.pathname.endsWith('.css');
          const isHtmlPoison = isScriptOrStyle && contentType.includes('text/html');

          if (networkResponse && networkResponse.status === 200 && !isHtmlPoison) {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, responseToCache));
          }
          return networkResponse;
        }).catch(() => cachedResponse);

        return cachedResponse || fetchPromise;
      })
    );
    return;
  }

  // 3. Fallback for other GET requests: Network first with cache fallback
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && url.origin === self.location.origin) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, responseToCache));
        }
        return networkResponse;
      })
      .catch(async () => {
        const cachedResponse = await caches.match(request);
        if (cachedResponse) return cachedResponse;
        return new Response('Offline: Content not cached yet', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'text/plain' }
        });
      })
  );
});
