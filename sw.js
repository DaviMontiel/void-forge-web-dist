/*
 * VOID FORGE: funcionamiento sin conexión.
 *
 * Estrategia "red primero": con conexión siempre se sirve lo último (nunca una versión
 * vieja atascada); cada respuesta se guarda, y sin conexión se sirve lo guardado.
 * La página se encarga de guardar por adelantado sus propios archivos (ver main.ts).
 */
const CACHE = 'void-forge-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) {
    return;
  }
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        const fresh = await fetch(request);
        if (fresh.ok) {
          cache.put(request, fresh.clone());
        }
        return fresh;
      } catch (error) {
        const cached =
          (await cache.match(request, { ignoreSearch: request.mode === 'navigate' })) ||
          (request.mode === 'navigate' ? await cache.match(self.registration.scope) : undefined);
        if (cached) {
          return cached;
        }
        throw error;
      }
    })(),
  );
});
