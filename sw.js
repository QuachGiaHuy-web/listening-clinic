const SHELL_CACHE = 'clinic-shell-v1';
const DATA_CACHE = 'clinic-data-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      cache.addAll([
        './',
        './index.html',
        './manifest.webmanifest',
        './icon.svg',
        './apple-touch-icon.png',
        './icon-512.png',
        './assets/fonts/fonts.css',
      ]).catch(() => {})
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for tonight/pack.json so iPhone receives updates immediately when online, offline falls back to cache
  if (url.pathname.endsWith('/tonight/pack.json')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(DATA_CACHE).then((c) => c.put('./tonight/pack.json', copy));
          }
          return res;
        })
        .catch(() => caches.open(DATA_CACHE).then((c) => c.match('./tonight/pack.json')))
    );
    return;
  }

  // Cache-first for app shell, fonts, and immutable hashed MP3 audio clips
  event.respondWith(
    caches.match(req, { ignoreSearch: url.pathname.endsWith('.html') || url.pathname.endsWith('/') }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.status === 200) {
          const targetCache = url.pathname.includes('/tonight/audio/') ? DATA_CACHE : SHELL_CACHE;
          const copy = res.clone();
          caches.open(targetCache).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
