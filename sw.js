/* Kuhhandel service worker: a new build takes over at once, and a page never keeps an old shell.
   navigation = network first (a fresh index.html every time), assets = cache first (they are ?v=<build> so they never change). */
const CACHE = 'kh-20261212-0400';

self.addEventListener('install', () => { self.skipWaiting(); });

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== location.origin) return;
    if (url.pathname.endsWith('/version.txt')) { event.respondWith(fetch(req, { cache: 'no-store' })); return; }
    if (req.mode === 'navigate') {
        event.respondWith((async () => {
            try {
                const fresh = await fetch(req, { cache: 'no-store' });
                const c = await caches.open(CACHE);
                c.put(req, fresh.clone());
                return fresh;
            } catch (e) {
                const c = await caches.open(CACHE);
                return (await c.match(req)) || (await c.match('./index.html')) || Response.error();
            }
        })());
        return;
    }
    event.respondWith((async () => {
        const c = await caches.open(CACHE);
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res && res.ok) c.put(req, res.clone());
        return res;
    })());
});
