/* Nucleus PYQ service worker. __BUILD__ and __PRECACHE__ are filled in by tools/build.py */
const BUILD = '__BUILD__';
const DATA_VERSION = '__DATA__';
const APP_CACHE = 'nc-app-' + BUILD;
const DATA_CACHE = 'nc-data-' + DATA_VERSION;
const REMOTE_IMG_CACHE = 'nc-remote-img-v1';
const PRECACHE = __PRECACHE__;
const REMOTE_IMG_MAX = 400;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_CACHE).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('nc-') && k !== APP_CACHE && k !== DATA_CACHE && k !== REMOTE_IMG_CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req, { ignoreSearch: false });
  if (hit) return hit;
  const res = await fetch(req);
  if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
  return res;
}

async function networkFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(req);
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    const hit = (await cache.match(req)) || (await caches.match(req));
    if (hit) return hit;
    throw e;
  }
}

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Remote figures (question images hosted elsewhere): cache when first seen.
  if (url.origin !== self.location.origin) {
    if (req.destination === 'image') {
      event.respondWith(
        caches.open(REMOTE_IMG_CACHE).then(async (cache) => {
          const hit = await cache.match(req);
          if (hit) return hit;
          try {
            const res = await fetch(req);
            if (res && (res.ok || res.type === 'opaque')) {
              cache.put(req, res.clone());
              trim(REMOTE_IMG_CACHE, REMOTE_IMG_MAX);
            }
            return res;
          } catch (e) {
            return new Response('', { status: 504 });
          }
        })
      );
    }
    return;
  }

  const scope = new URL(self.registration.scope);
  const path = url.pathname.slice(scope.pathname.length);

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(APP_CACHE).then((c) => c.put('./', copy));
        return res;
      }).catch(async () => (await caches.match('./')) || (await caches.match('index.html')))
    );
    return;
  }
  if (path === 'data/index.json') {
    event.respondWith(fetch(req, { cache: 'no-store' }).catch(async () => (await caches.match(req, { ignoreSearch: true })) || Response.error()));
    return;
  }
  if (path.startsWith('data/q/') || path.startsWith('data/img/') || path.startsWith('data/pool/') || path === 'data/mjx.svg') {
    event.respondWith(cacheFirst(req, DATA_CACHE));
    return;
  }
  event.respondWith(caches.match(req).then((hit) => hit || cacheFirst(req, APP_CACHE)));
});
