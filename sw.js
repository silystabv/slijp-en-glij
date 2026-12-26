// Slijp & Glij offline. De pagina komt eerst van het net (zo heb je de nieuwste versie),
// bestanden in /assets/ hebben een unieke naam per versie en komen uit de cache.
const CACHE = 'slijp-en-glij-v1'
const start = () => new URL('./', self.registration.scope).href

async function vulCache() {
  const cache = await caches.open(CACHE)
  const res = await fetch(start(), { cache: 'reload' })
  if (!res.ok) throw new Error('startpagina niet bereikbaar')
  await cache.put(start(), res.clone())
  const html = await res.text()
  const nodig = [...html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g)].map((m) => new URL(m[1], start()).href)
  for (const url of nodig) {
    const r = await fetch(url)
    if (!r.ok) continue
    await cache.put(url, r.clone())
    if (url.endsWith('.css')) {
      const fonts = [...(await r.text()).matchAll(/url\(([^)]+latin-(?:ext-)?wght-normal[^)]*\.woff2)\)/g)].map((m) => new URL(m[1].replace(/["']/g, ''), url).href)
      await Promise.all(fonts.map((f) => cache.add(f).catch(() => {})))
    }
  }
}
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(vulCache()) })
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('slijp-en-glij') && k !== CACHE) await caches.delete(k)
  await self.clients.claim()
})()))
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => l[0] ? l[0].focus() : self.clients.openWindow(start()))) })
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return
  if (url.pathname.includes('/assets/')) {
    e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(e.request, { ignoreVary: true })) ?? fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r })))
  } else if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(async (r) => { if (r.ok) (await caches.open(CACHE)).put(start(), r.clone()); return r }).catch(async () => (await caches.match(start(), { ignoreVary: true })) ?? Response.error()))
  }
})
