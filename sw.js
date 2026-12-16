
const scope = self.registration.scope;
const prefix = `tactile-uncoverer:${scope}:`;
const cacheName = prefix + '7e011a02bb23';
const urls = ["index.html","NOTICE.txt","apple-touch-icon.png","icon-192.png","icon-512.png","manifest.webmanifest","maskable-512.png","assets/fraunces-rT_7SC_4.woff2","assets/towns-ASXQIgYH.webp","assets/desk-BfSENXMJ.webp","assets/scenes-id5OYV0M.webp","assets/dm-sans-Xz1IZZA0.woff2","assets/valley-BULmdZbv.webp","assets/atlas-C1t3ZiG7.webp","assets/index-BKUdk4Ee.css","assets/index-uKHIpQok.js"].map((path) => new URL(path, scope).href);
const index = new URL('index.html', scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) =>
    cache.addAll(urls.map((url) => new Request(url, { cache: 'reload' })))
  ));
});

self.addEventListener('message', event => {
  if (event.data === 'activate-update') event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // During an explicitly requested update, other windows may still use old hashed assets.
    if (!(await self.clients.matchAll({includeUncontrolled:true})).some(client => client.url.startsWith(scope))) {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
      }
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      caches.open(cacheName).then(async (cache) => await cache.match(index) || fetch(request))
    );
  } else if (!urls.includes(request.url) && request.url.startsWith(new URL('assets/', scope).href)) {
    event.respondWith((async () => {
      for (const key of await caches.keys()) {
        if (!key.startsWith(prefix)) continue;
        const found = await caches.match(request, {cacheName:key});
        if (found) return found;
      }
      return fetch(request);
    })());
  } else if (urls.includes(request.url)) {
    event.respondWith(
      caches.open(cacheName).then(async (cache) => await cache.match(request.url) || fetch(request))
    );
  }
});
