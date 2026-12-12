// Cache the application shell so returning students can open their local drafts.
const prefix = 'nexusgate-shell-';
const version = new URL(self.location.href).searchParams.get('build');
const cacheName = prefix + version;
const shell = new URL('./', self.registration.scope).href;
const assetsPath = new URL('./assets/', shell).pathname;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const response = await fetch(shell, { cache: 'reload' });
    if (!response.ok) throw new Error('Application shell unavailable');
    const html = await response.clone().text();
    const assets = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
      .map((match) => new URL(match[1], shell))
      .filter((url) => url.origin === self.location.origin && url.pathname.startsWith(assetsPath));
    if (!assets.some((url) => url.pathname.endsWith('.js'))) {
      throw new Error('Application entry point unavailable');
    }
    const cache = await caches.open(cacheName);
    await cache.addAll(assets.map((url) => new Request(url, { cache: 'reload' })));
    await cache.put(shell, response);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(prefix) && name !== cacheName)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate' && /^\/(?:hackathons|events)(?:\/[^/]+)?\/?$/.test(url.pathname)) {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(shell)) ?? Response.error();
    }));
  } else if (url.pathname.startsWith(assetsPath)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      // Static build assets are identical for every origin, including module loads with an Origin header.
      const cached = await cache.match(request, { ignoreVary: true });
      return cached ?? fetch(request);
    })());
  }
});
