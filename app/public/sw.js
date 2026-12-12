const CACHE = 'calistenia3d-v10';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './models/athlete.glb'
];

async function precache() {
  const cache = await caches.open(CACHE);
  await cache.addAll(CORE);
  // The hashed JS/CSS bundle names are unknown at authoring time,
  // so read them from the built index.html and cache them too.
  try {
    const res = await fetch('./index.html', { cache: 'reload' });
    const html = await res.text();
    const urls = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css|woff2?))"/g)].map((m) => m[1]);
    await Promise.allSettled(urls.map((u) => cache.add(u)));
  } catch {
    /* offline for the moment: the runtime cache will fill in later */
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // HTML and un-hashed assets (models, manifest): network first so updates show immediately,
  // falling back to the cache offline. Hashed JS/CSS bundles are immutable: cache first.
  const hashed = /\/assets\/.+-[A-Za-z0-9_-]{6,}\.(js|css|woff2?)$/.test(url.pathname);
  const networkFirst = !hashed;
  const store = (response) => {
    if (response && response.status === 200 && response.type === 'basic') {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put(request, copy));
    }
    return response;
  };
  event.respondWith(
    networkFirst
      ? fetch(request)
          .then(store)
          .catch(() =>
            caches.match(request).then(
              (cached) =>
                cached ||
                (request.mode === 'navigate' ? caches.match('./index.html') : new Response('', { status: 504, statusText: 'Offline' }))
            )
          )
      : caches.match(request).then((cached) => cached || fetch(request).then(store))
  );
});
