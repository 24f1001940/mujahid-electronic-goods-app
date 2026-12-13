const CACHE_NAME = 'mujahid-electronics-shell-v2';
const LEGACY_CACHE_NAMES = new Set(['mujahid-electronics-v1']);
const STATIC_PREFIXES = ['/_next/static/'];
const APP_SHELL = ['/', '/manifest.json', '/product-placeholder.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => LEGACY_CACHE_NAMES.has(key) || key.startsWith('mujahid-electronics-shell-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(async (response) => {
        if (url.pathname === '/' && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('/', response.clone());
        }
        return response;
      }).catch(async () => {
        if (url.pathname === '/') {
          const cachedShell = await caches.match('/');
          if (cachedShell) return cachedShell;
        }
        return new Response('This page is not available offline.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
    );
    return;
  }

  const isStaticAsset = STATIC_PREFIXES.some((prefix) => url.pathname.startsWith(prefix)) ||
    ['/favicon.ico', '/manifest.json', '/product-placeholder.svg'].includes(url.pathname);
  if (!isStaticAsset) return;

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then(async (response) => {
      if (response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    }))
  );
});
