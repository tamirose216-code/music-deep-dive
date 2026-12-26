/* Tami's Rose Rewind - PWA service worker (offline app shell + fresh stats) */
const CACHE_NAME = 'rose-rewind-v35';
const APP_SHELL = [
  './',
  './index.html',
  './design-hub.html',
  './design-hub.css',
  './design-hub.js',
  './style.css?v=35',
  './theme.css',
  './theme.js',
  './script.js',
  './fireworks.js',
  './celebrations.js',
  './celebrate-stats.js',
  './music-fact.js',
  './brand-rewind.js',
  './fireworks-studio.html',
  './fireworks-studio.css',
  './fireworks-studio.js',
  './devices.html',
  './devices.css',
  './devices.js',
  './spotify.html',
  './spotify.css',
  './spotify.js',
  './listenbrainz.html',
  './listenbrainz.css',
  './android.html',
  './contact.html',
  './rotd.html',
  './rotd.css',
  './rotd.js',
  './fotd.html',
  './fotd.css',
  './fotd.js',
  './rotd-archive.html',
  './rotd-archive.css',
  './rotd-archive.js',
  './memories.html',
  './memories.css',
  './memories.js',
  './memories-widget.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './sale.html',
  './sale-shell.css',
  './sale.css',
  './sale.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request, { cache: 'no-store' });
    if (response && response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await cache.match(fallbackUrl);
      if (fallback) return fallback;
    }
    return new Response('Offline and not cached yet.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/rose-garden.html' || url.pathname === '/rose-garden') return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, './index.html'));
    return;
  }
  event.respondWith(networkFirst(request));
});
