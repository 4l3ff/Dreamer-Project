const CACHE_NAME = 'dreamer-v4';
const APP_SHELL_URL = new URL('/', self.location.origin).href;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const response = await fetch(APP_SHELL_URL);
    if (!response.ok) {
      throw new Error(`Não foi possível armazenar a tela inicial (${response.status}).`);
    }

    const html = await response.clone().text();
    await cache.put(APP_SHELL_URL, response);

    const assets = Array.from(html.matchAll(/(?:src|href)=["']([^"']+)["']/g))
      .map(match => new URL(match[1], self.location.origin))
      .filter(url => url.origin === self.location.origin && url.pathname.startsWith('/static/'));

    await Promise.all(assets.map(async (url) => {
      const assetResponse = await fetch(url.href);
      if (assetResponse.ok) {
        await cache.put(url.href, assetResponse);
      }
    }));

    await self.skipWaiting();
  })());
});

self.addEventListener('fetch', (event) => {
  const requestUrl = new URL(event.request.url);
  if (event.request.method !== 'GET' || requestUrl.origin !== self.location.origin) {
    return;
  }

  if (event.request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(event.request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(APP_SHELL_URL, response.clone());
        }
        return response;
      } catch (error) {
        const cachedPage = await caches.match(APP_SHELL_URL);
        if (cachedPage) return cachedPage;
        throw error;
      }
    })());
    return;
  }

  if (event.request.headers.has('range')) {
    event.respondWith(fetch(event.request));
    return;
  }

  event.respondWith((async () => {
    try {
      const response = await fetch(event.request);
      if (response.ok && response.status !== 206) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(event.request, response.clone());
      }
      return response;
    } catch (error) {
      const cachedResponse = await caches.match(event.request);
      if (cachedResponse) return cachedResponse;
      throw error;
    }
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(
      cacheNames
        .filter(cacheName => cacheName.startsWith('dreamer-') && cacheName !== CACHE_NAME)
        .map(cacheName => caches.delete(cacheName))
    );
    await self.clients.claim();
  })());
});
