// build.py replaces the version with a hash of the site, so each build is a new cache.
const CACHE = 'cards-__VERSION__';
const FILES = ['./', 'style.css', 'search.js', 'lists.js', 'tags.js', 'themes.js', 'app.js', 'cards.bin', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })));
  await self.skipWaiting(); // safe: a page loads everything it needs at startup
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('cards-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return await cache.match(e.request.mode === 'navigate' ? './' : e.request) || fetch(e.request);
  })());
});
