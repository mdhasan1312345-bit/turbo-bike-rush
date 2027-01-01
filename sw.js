const CACHE_NAME = 'turbo-bike-rush-v2';
const OFFLINE_URL = './index.html';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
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

// Offline Support: cache-first with offline fallback
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => {
          if (event.request.mode === 'navigate') {
            return caches.match(OFFLINE_URL);
          }
        });
    })
  );
});

// Background Sync: keep cached game files fresh when back online
self.addEventListener('sync', (event) => {
  if (event.tag === 'turbo-bike-sync') {
    event.waitUntil(
      caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
    );
  }
});

// Periodic Sync: periodically refresh cached assets
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'turbo-bike-refresh') {
    event.waitUntil(
      caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
    );
  }
});

// Push Notifications handler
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
  event.waitUntil(
    clients.openWindow('./index.html')
  );
});
