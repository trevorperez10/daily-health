// Template: vite.config.ts fills in the version and file list at build time.
const CACHE = 'daily-health-8d18dfc5bbeb'
const FILES = ["./apple-touch-icon.png","./assets/barlow-condensed-latin-600-normal-_W4WZ2RR.woff2","./assets/barlow-condensed-latin-700-normal-BiX1y-Li.woff2","./assets/index-DdJRiN0A.js","./assets/index-GRGbLSXj.css","./icon-192.png","./icon-512.png","./icon.svg","./index.html","./manifest.webmanifest"]
// Hosts often send "Vary: Origin", which would stop module scripts matching their stored copy.
const stored = (request) => caches.match(request, { ignoreVary: true })

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('daily-health-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  if (request.mode === 'navigate') {
    // Newest version when online, the stored one otherwise (or if the network is slow).
    event.respondWith((async () => {
      const page = await stored('./index.html')
      const network = fetch(request).then((r) => (r.ok || !page ? r : page))
      if (!page) return network
      const slow = new Promise((resolve) => setTimeout(() => resolve(page), 2500))
      return Promise.race([network.catch(() => page), slow])
    })())
    return
  }
  event.respondWith(stored(request).then((hit) => hit ?? fetch(request)))
})
