const CACHE_NAME = 'biltong-calculator-v4';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/biltong-192.png',
  './icons/biltong-512.png',
  './icons/biltong-maskable-192.png',
  './icons/biltong-maskable-512.png',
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

self.addEventListener('fetch', (event) => {
  // Leave Google auto-save requests alone: POSTs can't be cached, and a cached backup would be stale
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Network-first: always serve the latest version when online, so app
  // updates show up on next load. Falls back to cache only when offline.
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
