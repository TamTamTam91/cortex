/* Cortex app: keeps the app's own files for a quick start. Never stores data from Google. */
const CACHE = 'cortex-shell-v32-balaen-inquadratura';
const SHELL = ['./', './index.html', './materiali.js', './revisione.js?v=32', './revisione.css?v=15', './lean-review.js?v=16', './lean-review.css?v=16', './habit-review.js?v=17', './balaen-r6.js?v=5', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('cortex-shell-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; /* Google calls go straight to the network */
  if (e.request.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('index.html') || /\.(js|css)$/.test(u.pathname)) {
    e.respondWith(fetch(e.request).then((r) => { if (!r.ok) return caches.match(/\.(js|css)$/.test(u.pathname) ? e.request : './index.html').then((hit) => hit || r); const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(/\.(js|css)$/.test(u.pathname) ? e.request : './index.html', copy))); return r; }).catch(() => caches.match(/\.(js|css)$/.test(u.pathname) ? e.request : './index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
});
