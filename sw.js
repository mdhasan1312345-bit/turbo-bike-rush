const CACHE_NAME = 'turbo-bike-rush-v6';
const offlineFallbackPage = './index.html';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      cache.add(offlineFallbackPage);
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(event.request);
      if (cached) return cached;
      try {
        const preloadResp = await event.preloadResponse;
        if (preloadResp) return preloadResp;
        const networkResp = await fetch(event.request);
        if (networkResp && networkResp.status === 200) {
          cache.put(event.request, networkResp.clone());
        }
        return networkResp;
      } catch (error) {
        const fallback = await cache.match(offlineFallbackPage);
        return fallback || Response.error();
      }
    })()
  );
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'turbo-bike-sync') {
    event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  }
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'turbo-bike-refresh') {
    event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  }
});

self.addEventListener('push', (event) => {
  const data = event.data ? event.data.text() : 'Ready for another ride in Turbo Bike Rush?';
  event.waitUntil(
    self.registration.showNotification('Turbo Bike Rush', {
      body: data,
      icon: './icon-512.png',
      badge: './icon-512.png'
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow('./index.html'));
});
