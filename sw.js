// Hält die App offline verfügbar. Mit Netz wird immer zuerst die neueste Version geladen.
const C = 'gymlog-v2', FILES = ['./', 'index.html', 'app.css', 'app.js', 'data.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('gymlog-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const font = /(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com|jsdelivr\.net)$/.test(new URL(e.request.url).hostname);
  if (!font && !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(C), hit = await c.match(e.request, { ignoreSearch: !font });
    if (font && hit) return hit;
    try {
      const r = await fetch(e.request, hit ? { signal: AbortSignal.timeout(4000) } : {});
      if (r.ok || r.type === 'opaque') c.put(e.request, r.clone());
      return r;
    } catch (err) { if (hit) return hit; throw err; }
  })());
});
