// De app is verhuisd: deze service worker ruimt de oude offline versie op en meldt zich af.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('slijp-en-glij')) await caches.delete(k)
  await self.registration.unregister()
})()))
