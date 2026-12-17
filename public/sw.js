const CACHE = 'scorer-v1'
self.addEventListener('install', e => {
  self.skipWaiting()
  e.waitUntil(caches.open(CACHE).then(async c => {
    const res = await fetch('/')
    const html = await res.clone().text()
    await c.put('/', res)
    await c.addAll([...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map(m => m[1]))
  }))
})
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
// Network first, cache when offline
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/__/')) return
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)) }
    return res
  }).catch(() => caches.match(e.request, { ignoreVary: true }).then(r => r || caches.match('/'))))
})
