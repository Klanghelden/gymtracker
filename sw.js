// Hält die App offline verfügbar. Mit Netz wird immer zuerst die neueste Version geladen.
const V = '16', C = 'gymlog-v' + V; // bei jeder neuen Version hier und in index.html erhöhen
const FILES = ['./', 'index.html', ...['app.css', 'data.js', 'exercises.js', 'app.js'].map(f => f + '?v=' + V), 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('gymlog-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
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

// ---------- Erinnerungen ----------
// Vom Server kommt nur ein Anstoß. Name und Plan liegen im Zwischenspeicher dieses Handys (siehe tellSW in app.js).
function pushText(info, art, now = new Date()) {
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, wd = (now.getDay() + 6) % 7, nr = Math.floor((now.getTime() - now.getTimezoneOffset() * 6e4) / 864e5);
  const any = a => a[nr % a.length], hi = 'Hallo' + (info?.name ? ' ' + info.name : '') + '!', w = info?.week || [], d = w[wd], next = w[(wd + 1) % 7];
  if (art === 'test') return [hi, 'Die Erinnerungen funktionieren.' + (d ? ` Heute steht ${d} an.` : w.some(Boolean) ? ' Heute ist Pause.' : '')];
  if (info?.done === iso(now)) return [hi, any(['Dein Training heute ist schon geschafft. Stark!', 'Heute schon trainiert. Sei stolz auf dich!'])];
  if (d) return [hi, any([`Heute ist ${d} dran. Du schaffst das!`, `${d} wartet auf dich. Los geht’s!`, `Heute steht ${d} an. Danach fühlst du dich besser.`, `Bereit für ${d}? Der erste Schritt ist der schwerste.`, `Jede Einheit zählt. Heute: ${d}.`])];
  if (!w.some(Boolean)) return [hi, 'Such dir einen Plan aus, dann erinnere ich dich an dein Training.'];
  return [hi, any(['Heute ist Pause. Erholung macht dich stärker.', 'Ruhetag. Den hast du dir verdient.', 'Heute darf dein Körper auftanken.']) + (next ? ` Morgen: ${next}.` : '')];
}
async function notify(art) {
  let info = null; try { info = await (await (await caches.open('gminfo')).match('info')).json(); } catch {}
  const [title, body] = pushText(info, art);
  return self.registration.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'training', lang: 'de' });
}
self.addEventListener('push', e => { let art = 'tag'; try { art = e.data.json().art; } catch {} e.waitUntil(notify(art)); });
self.addEventListener('message', e => { if (e.data === 'probe') e.waitUntil(notify('test')); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l[0] ? l[0].focus() : self.clients.openWindow('./')));
});
