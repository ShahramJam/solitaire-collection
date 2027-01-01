const CACHE_NAME = 'royal-solitaire-shell-v2';
const APP_SCOPE = new URL('./', self.location.href).pathname;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll([APP_SCOPE, APP_SCOPE + 'manifest.webmanifest', APP_SCOPE + 'app-icon.svg'])
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key.startsWith('royal-solitaire-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    if (new URL(request.url).pathname !== APP_SCOPE) return;
    event.respondWith(
      fetch(request).then(async (response) => {
        if (response.ok) await caches.open(CACHE_NAME).then((cache) => cache.put(APP_SCOPE, response.clone()));
        return response;
      }).catch(async () => (await caches.match(APP_SCOPE)) || Response.error())
    );
    return;
  }

  const url = new URL(request.url);
  const isVersionedStaticAsset =
    url.pathname.startsWith(APP_SCOPE + 'assets/') &&
    !/\.(?:mp3|wav|ogg)$/i.test(url.pathname);

  if (!isVersionedStaticAsset) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') await cache.put(request, response.clone());
      return response;
    })
  );
});
