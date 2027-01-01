
const scope = self.registration.scope;
const prefix = `tactile-uncoverer:${scope}:`;
const cacheName = prefix + 'afd49844beed';
const urls = ["index.html","NOTICE.txt","apple-touch-icon.png","favicon-16.png","favicon-32.png","icon-192.png","icon-512.png","manifest.webmanifest","maskable-512.png","assets/dm-sans-Xz1IZZA0.woff2","assets/fraunces-rT_7SC_4.woff2","assets/desk-BfSENXMJ.webp","assets/village-0THYrwfE.webp","assets/decrees-D1cik6nK.webp","assets/road-L0Ir6bV-.webp","assets/court-DnD21w2m.webp","assets/sedgewater-BFZh5SD-.webp","assets/market-CZ4VPerc.webp","assets/inspectors-D22vm1Ac.webp","assets/yanchi-CjYuWeBY.webp","assets/ferry-BbrPiWCZ.webp","assets/yunling-DM6Gegws.webp","assets/salt-C7YMlWlB.webp","assets/tea-DaD4nef2.webp","assets/garrison-C4LfN3iR.webp","assets/papers-NyJVZjgv.webp","assets/margins-piPC-Kr-.webp","assets/shouguan-CNnDrsSt.webp","assets/index-CVixcQPx.css","assets/index-C_Rzgpvx.js"].map((path) => new URL(path, scope).href);
const index = new URL('index.html', scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) =>
    cache.addAll(urls.map((url) => new Request(url, { cache: 'reload' })))
  ));
});

self.addEventListener('message', event => {
  if (event.data === 'activate-update') event.waitUntil(self.skipWaiting());
  if (event.data === 'clean-caches') event.waitUntil(cleanCaches());
});

// Each page asks for this once it has loaded. Older caches stay while another window may still need them,
// or while a newer version is downloading or waiting, because its cache would look out of date from here.
async function cleanCaches() {
  const keys = await caches.keys();
  const windows = (await self.clients.matchAll({includeUncontrolled:true})).filter(client => client.url.startsWith(scope));
  if (windows.length > 1 || self.registration.installing || self.registration.waiting) return;
  for (const key of keys) {
    if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
  }
}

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
