// Hält die App offline verfügbar. Mit Netz wird immer zuerst die neueste Version geladen.
const V = '100', C = 'gymlog-v' + V; // bei jeder neuen Version hier und in index.html erhöhen
const FILES = ['./', 'index.html', ...['app.css', 'data.js', 'recipes.js', 'news.js', 'exercises.js', 'moves.js', 'app.js'].map(f => f + '?v=' + V), 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('gymlog-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// Nachricht zeigen, auch wenn die App zu ist: Jemand feuert dich an, oder deine Serie ist in Gefahr. Von derselben Person bleibt nur die neueste stehen.
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch {}
  if (d.k === 's') return e.waitUntil(self.registration.showNotification('Deine Serie ist in Gefahr', { body: d.n > 1 ? `Noch ${d.n} Trainings bis Sonntag, ab heute zählt jeder Tag.` : `Trainiere heute noch, dann ${d.w > 1 ? `bleiben deine ${d.w} Wochen am Stück` : 'bleibt sie'}.`, icon: 'icon-192.png', tag: 'serie', lang: 'de' }));
  const [z, t] = { f: ['🔥', 'Du brennst!'], a: ['👏', 'Applaus!'], m: ['💪', 'Weiter so!'] }[d.k] || ['🔥', 'Weiter so!'];
  e.waitUntil(self.registration.showNotification(`${d.n || 'Jemand'} feuert dich an!`, { body: `${z} ${t}`, icon: 'icon-192.png', tag: 'feuer-' + (d.f || ''), renotify: true, lang: 'de' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l[0] ? l[0].focus() : self.clients.openWindow('./')));
});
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
