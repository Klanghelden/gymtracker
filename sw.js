// Hält die App offline verfügbar. Mit Netz wird immer zuerst die neueste Version geladen.
const V = '78', C = 'gymlog-v' + V; // bei jeder neuen Version hier und in index.html erhöhen
const FILES = ['./', 'index.html', ...['app.css', 'data.js', 'recipes.js', 'news.js', 'exercises.js', 'moves.js', 'app.js'].map(f => f + '?v=' + V), 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('gymlog-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// Reste der früheren Push-Erinnerungen (Version 16) aufräumen
self.addEventListener('activate', e => e.waitUntil(Promise.all([caches.delete('gminfo'), self.registration.pushManager?.getSubscription().then(s => s?.unsubscribe())]).catch(() => {})));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const font = /(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com|jsdelivr\.net)$/.test(new URL(e.request.url).hostname);
  if (!font && !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(C), hit = await c.match(e.request) || (font ? undefined : await c.match(e.request, { ignoreSearch: true }));
    if (font && hit) return hit;
    try {
      // Eigene Dateien über die Adresse laden: immer beim Server nachfragen, nie aus dem Browser-Zwischenspeicher
      const r = font ? await fetch(e.request) : await fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin', ...(hit ? { signal: AbortSignal.timeout(6000) } : {}) });
      if (r.ok || r.type === 'opaque') c.put(e.request, r.clone());
      return r;
    } catch (err) { if (hit) return hit; throw err; }
  })());
});
