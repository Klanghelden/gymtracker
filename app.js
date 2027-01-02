{
// ---------- Helfer ----------
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pad = n => String(n).padStart(2, '0');
const iso = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const shift = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const wd = s => (day(s).getDay() + 6) % 7;
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) && n >= 0 ? n : 0; };
const fmt = (n, d = 0) => Number(n || 0).toLocaleString('de-DE', { maximumFractionDigits: d });
// Kalorien: „2.300“ und „2 300“ sind 2300, nicht 2,3
const kcalIn = v => num(String(v ?? '').trim().replace(/^(\d{1,2})[. ](?=\d{3}(?!\d))/, '$1'));
const inp = n => n ? String(Math.round(n * 100) / 100).replace('.', ',') : '';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clone = o => JSON.parse(JSON.stringify(o));
const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], WDL = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const COL = { r: 'Rot', b: 'Blau', y: 'Gelb', g: 'Grün', w: 'Weiß' }, col = c => COL[c] ? c : 'w';
const nice = s => s === iso() ? 'Heute' : s === shift(iso(), -1) ? 'Gestern' : day(s).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' });
const view = $('#view'), gym = $('#gym'), sheet = $('#sheet');

// ---------- Daten ----------
const S = { settings: {}, plan: null, saved: null, products: null, meals: null, notes: null, shop: null, active: null, workouts: {}, food: {}, weights: {}, body: {}, live: false, mem: false, slow: false, tab: 'heute', day: iso(), lift: '' };
let db = null, base = '', act = null, open = null, ed = null, foodBase = null, scanned = null, scanQ = null;
const KEY = 'gymlog-ausgang', VERSION = document.currentScript?.src.split('?v=')[1] || '';
let box = {}; const busy = {}; let offline = false;
const saveBox = () => { try { localStorage.setItem(KEY + base, JSON.stringify(box)); } catch {} };
const pathOf = (c, id) => c === 'main' ? `${base}/${id}` : `${base}/lists/${c}/${id}`;

// Jede Änderung landet erst im Ausgang und wird dann gespeichert. Ohne Netz bleibt sie dort liegen.
function send(op) { if (S.local) return persist(); if (!db) return; box[op.path + (op.item ? '#' + op.item : '')] = op; saveBox(); pump(op.path); }
// Außerhalb von Claude (z. B. GitHub Pages) liegt alles im Speicher dieses Geräts.
const LOCAL = 'gymlog-daten', PARTS = ['settings', 'plan', 'saved', 'products', 'meals', 'notes', 'shop', 'active', 'workouts', 'food', 'weights', 'body'];
function persist() { try { localStorage.setItem(LOCAL, JSON.stringify(Object.fromEntries(PARTS.map(k => [k, S[k]])))); sichBald(); } catch { toast('Speichern hat nicht geklappt. Sichere deine Daten im Verlauf unter „Sicherung“.'); } }
function bootLocal() {
  try { localStorage.setItem('gymlog-test', '1'); localStorage.removeItem('gymlog-test'); } catch { S.mem = S.live = true; return; }
  S.local = S.live = true;
  const raw = localStorage.getItem(LOCAL);
  if (raw) try { const d = JSON.parse(raw); PARTS.forEach(k => { if (d[k]) S[k] = d[k]; }); act = S.active && clone(S.active); sortWeek(); } catch { localStorage.setItem(LOCAL + '-defekt', raw); }
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator && isSecureContext) {
    const sw = navigator.serviceWorker, had = !!sw.controller; let fresh = false;
    const swap = () => { if (fresh && !sheet.open && !gym.open) { fresh = false; location.reload(); } };
    sw.register('sw.js', { updateViaCache: 'none' }).then(reg => document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); })).catch(() => {});
    // Neue Version da: neu laden, aber nie mitten in einer Eingabe
    sw.addEventListener('controllerchange', () => { if (had) { fresh = true; swap(); } });
    [sheet, gym].forEach(d => d.addEventListener('close', () => setTimeout(swap, 400)));
  }
}
async function run(op) {
  const ref = db.doc(op.path);
  if (op.op === 'del') return ref.delete();
  if (op.op === 'set') return ref.set(op.data);
  try { await ref.update(op.data); } catch (e) { if (e?.code !== 'invalid_argument') throw e; await ref.set(op.data); }
}
async function pump(path) {
  if (busy[path] || !db) return; busy[path] = true;
  try {
    for (let k; k = Object.keys(box).find(k => box[k].path === path);) {
      const op = box[k];
      try { await run(op); } catch (e) {
        if (e?.code !== 'invalid_argument') throw e;
        toast('Speichern hat hier nicht geklappt.');
      }
      if (box[k] === op) delete box[k];
      saveBox(); offline = false;
    }
  } catch (e) {
    if (!offline) toast(e?.code === 'quota_exceeded' ? 'Der Speicher ist voll. Lösche alte Einträge.' : 'Gerade kein Netz. Wird automatisch nachgespeichert.');
    offline = true; setTimeout(flush, 15000);
  } finally { busy[path] = false; }
}
const flush = () => new Set(Object.values(box).map(o => o.path)).forEach(pump);
addEventListener('online', flush);

function put(c, id, data) {
  if (c === 'main') S[id] = data; else if (data) S[c][id] = data; else delete S[c][id];
  send(data ? { op: 'set', path: pathOf(c, id), data } : { op: 'del', path: pathOf(c, id) });
  if (c === 'main' && id === 'plan') notePlan();
  render();
}
// Zeigt nach dem Eintragen die neue Zeile: hinscrollen, hinter dem Namen erscheint kurz ein Häkchen
function showFood(...ids) {
  setTimeout(() => {
    const l = $$('.meal li').filter(li => ids.includes($('[data-a=foodedit]', li)?.dataset.v)); if (!l.length) return;
    const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches; l[0].scrollIntoView({ block: 'center', behavior: ruhig ? 'auto' : 'smooth' });
    l.forEach(li => {
      const h = document.createElement('i'); h.className = 'fertigok'; h.setAttribute('aria-hidden', 'true'); h.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6.5 12.5l3.7 3.7 7.3-8"/></svg>';
      $('[data-a=foodedit] small', li).before(h); setTimeout(() => h.remove(), 1900);
    });
  }, 80);
}
function putFood(date, id, item) {
  const d = clone(S.food[date] || { date, items: {} }); d.items[id] = item; S.food[date] = d;
  send({ op: 'patch', path: pathOf('food', date), item: id, data: { date, items: { [id]: item } } });
  render();
}
const ready = () => S.live || (toast('Deine Daten laden noch. Gleich nochmal versuchen.'), false);

// Wer die App schon länger hat, wird einmal nach der Figur gefragt
function askSex() {
  if (!S.settings.onb || S.settings.sex || S.settings.sexq) return;
  setTimeout(() => { if (sheet.open || gym.open || act || onb || $('.jub') || document.hidden) return; put('main', 'settings', { ...S.settings, sexq: 1 }); openSheet('sex'); }, 1200);
}
// Nach einem Update einmal kurz zeigen, was neu ist: nur Wichtiges, höchstens alle drei Tage und dann gesammelt. Wer die App gerade erst einrichtet, sieht nichts davon.
const NEU = 'gymlog-neu';
const neuGesehen = () => { try { localStorage.setItem(NEU, NEUES[0].v); } catch {} };
const neuSeit = ab => NEUES.filter(n => n.v > ab && !(n.v === 80 && crew.code && (crew.pfr || crew.push))).flatMap(n => n.t).slice(0, 3);
function zeigNeues(n = 0) {
  if (!S.settings.onb) return neuGesehen();
  if (pushFrage()) return setTimeout(() => { if ($('.jub') || document.hidden) return n < 5 && zeigNeues(n + 1); if (sheet.open || gym.open || act || onb || !pushFrage()) return; crew.pfr = { n: (crew.pfr?.n || 0) + 1, am: iso() }; crewSave(); openSheet('crewpush'); }, n ? 3000 : 900);
  if (serFrage()) return setTimeout(() => { if ($('.jub') || document.hidden) return n < 5 && zeigNeues(n + 1); if (sheet.open || gym.open || act || onb || !serFrage()) return; crew.sfr = 1; crewSave(); openSheet('serpush'); }, n ? 3000 : 900);
  let ab; try { ab = +localStorage.getItem(NEU) || 0; } catch { return; }
  if (!neuSeit(ab).length || shift(localStorage.getItem(NEU + '-am') || '2000-01-01', 3) > iso() || !S.settings.sex && !S.settings.sexq) return;
  setTimeout(() => { if ($('.jub') || document.hidden) return n < 5 && zeigNeues(n + 1); if (sheet.open || gym.open || act || onb) return; openSheet('neu', ab); neuGesehen(); try { localStorage.setItem(NEU + '-am', iso()); } catch {} }, n ? 3000 : 900);
}
async function boot(hot) {
  if (hot?.tab) { S.tab = hot.tab; S.day = hot.day || S.day; }
  if (!window.claude) { bootLocal(); render(); crewStart(); askSex(); zeigNeues(); return; }
  render();
  const slow = setTimeout(() => { S.slow = true; render(); }, 10000);
  let d = null, id = null;
  try {
    if (window.claude?.use) {
      const [a, u] = await Promise.all([claude.use('db'), claude.use('user')]);
      d = a; id = u && await u.id();
    }
  } catch {}
  if (!d || !id) { clearTimeout(slow); S.mem = S.live = true; S.slow = false; render(); return; }
  db = d; base = 'data/users/' + id;
  try { box = JSON.parse(localStorage.getItem(KEY + base)) || {}; } catch {}
  flush();
  const dead = () => { clearTimeout(slow); S.slow = true; render(); };
  const list = c => db.collection(`${base}/lists/${c}`);
  db.collection(base).onSnapshot(s => {
    const m = {}; s.docs.forEach(x => m[x.id] = x.data());
    S.settings = m.settings || {}; S.plan = m.plan || null; S.saved = m.saved || null; S.products = m.products || null; S.meals = m.meals || null; S.notes = m.notes || null; S.shop = m.shop || null; S.active = m.active || null;
    if (!gym.open) act = S.active && clone(S.active);
    if (!s.metadata.fromCache) { S.live = true; S.slow = false; clearTimeout(slow); }
    render();
    if (hot?.gym && act && !gym.open) { hot.gym = 0; openGym(); }
    if (hot?.open && S.live) { const o = hot.open; hot.open = null; restore(o); }
  }, dead);
  const sub = (c, q) => q.onSnapshot(s => { S[c] = {}; s.docs.forEach(x => S[c][x.id] = x.data()); render(); }, dead);
  sub('workouts', list('workouts').orderBy('date', 'desc').limit(400));
  sub('food', list('food').where('date', '>=', shift(iso(), -60)));
  sub('weights', list('weights').orderBy('date', 'desc').limit(500));
  sub('body', list('body').orderBy('date', 'desc').limit(500));
}

// ---------- Ableitungen ----------
const byId = id => S.plan?.days.find(d => d.id === id);
// Ein Tag hat Platz für zwei Trainings: week das erste, week2 das zweite. Für Serie und Nachholen zählt je Tag eins, Mobilität neben einem anderen Training ist zusätzlich.
// Jede Woche läuft nach dem normalen Plan. Einzelne Wochen können davon abweichen, sie stehen unter wo, Schlüssel ist der Montag.
const wo = m => S.plan?.wo?.[m || monday(iso())] || S.plan, eigen = m => !!S.plan?.wo?.[m || monday(iso())], leer = m => eigen(m) && !wo(m).week.some(Boolean);
const tagPl = (i, m) => { const q = wo(m); return [q?.week[i], q?.week2?.[i]].map(byId).filter(Boolean); }, tagD = d => tagPl(wd(d), monday(d)), hauptVon = l => l.length > 1 && l[0].kind === 'mobil' && l[1].kind !== 'mobil' ? l[1] : l[0];
const imPlan = w => tagD(w.date).some(p => p.id === w.dayId);   // steht an diesem Wochentag im Plan, auch als zweites Training
const planned = s => hauptVon(tagD(s)), beide = l => l.map(p => p.name).join(' und ');
// Was von den geplanten Trainings eines Tages noch offen ist. l: die Trainings, die an dem Tag gemacht wurden. Ein anderes Training der gleichen Art gilt als Ersatz.
function offenVon(i, l, m) {
  // An vergangenen Tagen gilt auch ein anderes Training als Ersatz. Heute bleibt Schwimmen nach dem Krafttraining offen
  const alt = shift(m || monday(iso()), i) < iso(), pl = tagPl(i, m), h = hauptVon(pl), rest = pl.filter(p => !l.some(w => w.dayId === p.id));
  l.filter(w => !pl.some(p => p.id === w.dayId)).forEach(w => {
    let k = rest.findIndex(p => w.kind === p.kind && (w.kind !== 'sport' || w.sport === p.sport)); if (k < 0 && alt) k = rest.findIndex(p => p === h && !neben(w, p)); if (k >= 0) rest.splice(k, 1);
  });
  return rest;
}
// Räumt den Wochenplan auf: nichts doppelt, kein zweites ohne erstes, mit Uhrzeiten nach der Uhr
function ordne(p) {
  const jetzt = monday(iso()), alt = shift(jetzt, -371); if (p.wo) { Object.keys(p.wo).forEach(k => { if (k < alt) delete p.wo[k]; else ordneW(p.wo[k], p.days); }); }
  ordneW(p, p.days); if (p.wo) { Object.keys(p.wo).forEach(k => { if (k >= jetzt && gleichW(p, p.wo[k])) delete p.wo[k]; }); if (!Object.keys(p.wo).length) delete p.wo; }
  return p;
}
const kopieW = q => ({ week: [...q.week], week2: WD.map((_, i) => q.week2?.[i] || '') }), gleichW = (a, b) => JSON.stringify(kopieW(a)) === JSON.stringify(kopieW(b));
// Ändern gilt nur für die gezeigte Woche oder für jede. m: Montag der Woche, leer heißt diese. Vorgabe: diese Woche ändert jede, eine kommende nur sich selbst
let nurW = null;
const nurD = m => nurW ?? (!!m || eigen(m));
function aendern(p, m, tage, tun) {
  const t = monday(iso()), k = m > t ? m : t; if (nurD(m)) { (p.wo ||= {})[k] ||= kopieW(p); return tun(p.wo[k]); }
  const q = p.wo?.[k]; if (!q) { p.week2 ||= WD.map(() => ''); return tun(p); }
  tun(q); p.week2 ||= WD.map(() => ''); tage.forEach(i => { p.week[i] = q.week[i]; p.week2[i] = q.week2?.[i] || ''; });
}
function ordneW(p, days) {
  const d = id => days.find(x => x.id === id), l = p.week.map((a, i) => { const t = [...new Set([a, p.week2?.[i]])].filter(d); return t.length > 1 && d(t[0]).at && d(t[1]).at && d(t[1]).at < d(t[0]).at ? t.reverse() : t; });
  p.week = l.map(t => t[0] || ''); if (l.some(t => t[1])) p.week2 = l.map(t => t[1] || ''); else delete p.week2; return p;
}
// Setzt ein Training auf einen Tag: auf einen freien Platz, sonst auf den zweiten. Mobilität kommt vor das andere Training, außer sie heißt nach Abend oder danach.
function dazu(p, i, d, platz) {
  p.week2 ||= WD.map(() => ''); if (platz === 0) { p.week[i] = d.id; return; }
  if (platz !== 1 && !p.week[i]) { p.week[i] = d.id; return; }
  if (d.kind === 'mobil' && !p.week2[i] && !/abend|nach/i.test(d.name)) { p.week2[i] = p.week[i]; p.week[i] = d.id; } else p.week2[i] = d.id;
}
const history = () => Object.entries(S.workouts).map(([id, w]) => ({ id, ...w })).sort((a, b) => b.start - a.start);
const items = s => Object.entries(S.food[s]?.items || {}).filter(e => e[1]).map(([id, f]) => ({ id, ...f })).sort((a, b) => a.at - b.at);
const sum = (s, k) => items(s).reduce((t, f) => t + (f[k] || 0), 0);
const weights = () => Object.values(S.weights).sort((a, b) => a.date < b.date ? -1 : 1);
const e1 = s => s.r < 2 ? s.kg * s.r : s.kg * (1 + s.r / 30);
const best = sets => Math.max(0, ...sets.map(e1));
const vol = w => w.ex.reduce((t, e) => t + (e.u ? 0 : e.sets.reduce((a, s) => a + s.kg * s.r, 0)), 0);
// Einheit aus der Vorgabe: „45 s“, „20 min“, „40 m“, sonst Wiederholungen
const unit = r => (/\d\s*(s|min|m)$/.exec(r || '') || [])[1] || '', UN = { s: 'Sek.', min: 'Min.', m: 'Meter', '': 'Wdh.' };
const zielTxt = e => String(e.r || '').trim() ? `${e.s} × ${esc(e.r)}` : `${e.s} ${+e.s === 1 ? 'Satz' : 'Sätze'}`;
const KIND = { hiit: 'HIIT', mobil: 'Mobilität', sport: 'Sport' }, kindOf = k => KIND[k] ? k : '', timed = d => d?.kind === 'hiit' || d?.kind === 'mobil';
// Ablauf eines Trainings auf Zeit. rp = eigene, längere Pause zwischen den Runden
const steps = d => { const o = [{ t: 'prep', len: 10, x: 0, r: 0 }], n = d.ex.length; for (let r = 0; r < d.rounds; r++) for (let x = 0; x < n; x++) { o.push({ t: 'work', len: d.work, x, r }); if (d.rp && x === n - 1) { if (r < d.rounds - 1) o.push({ t: 'rest', len: d.rp, x: 0, r: r + 1, rp: 1 }); } else if (d.rest && !(r === d.rounds - 1 && x === n - 1)) o.push({ t: 'rest', len: d.rest, x: (x + 1) % n, r: x === n - 1 ? r + 1 : r }); } return o; };
// Satzpause des laufenden Trainings
const restLen = () => act?.pause || num(S.settings.rest) || 120;
// Geschätzte Dauer eines Krafttrainings in Minuten, auf 5 gerundet: je Satz etwa 40 Sekunden, dazu die Pausen und der Wechsel zur nächsten Übung
const dauer = (ex, p = num(S.settings.rest) || 120) => { const sek = ex.reduce((a, e) => { const u = unit(e.r), n = parseInt(e.r) || 0; return a + (Math.round(num(e.s)) || 3) * ((u === 's' ? n : u === 'min' ? n * 60 : 40) + p) + 30; }, -p); return Math.max(5, Math.round(sek / 300) * 5); };
const mins = d => Math.max(1, Math.round((steps(d).reduce((a, s) => a + s.len, 0) - 10) / 60)), rnd = n => n === 1 ? '1 Runde' : n + ' Runden';
// HIIT als Kurs: gespeichert wie ein Sporttag, nur mit Dauer und ohne Übungen
const JF = 'Jumping Fitness', HK = 'HIIT-Kurs', isHK = d => d?.kind === 'sport' && d.sport === HK, kName = x => x.home ? 'Krafttraining' : isHK(x) ? 'HIIT' : KIND[x.kind];
const about = d => d.kind === 'sport' ? `${d.at ? d.at + ' Uhr, ' : ''}${d.min} Minuten` : timed(d) ? `${d.at ? d.at + ' Uhr, ' : ''}${d.ex.length} Übungen, ${rnd(d.rounds)}, etwa ${mins(d)} Minuten` : '';
// Energieverbrauch grob: MET × Körpergewicht × Stunden
const burn = (met, min) => { const kg = weights().at(-1)?.kg; return kg ? Math.round(met * kg * min / 60 / 10) * 10 : 0; };
const sName = n => SPORTBY[n] || FILM[n] ? n : 'Laufen', sIcon = n => exIcon(sName(n));
const doneTxt = w => `${w.min} ${w.min === 1 ? 'Minute' : 'Minuten'}${w.kcal ? `, etwa ${fmt(w.kcal)} kcal verbraucht` : ''}`;
const lastFor = (n, vor = Infinity) => { for (const w of history()) { if (w.kind || w.start >= vor) continue; const e = w.ex.find(e => e.n === n); if (e) return e.sets; } return []; };
const setTxt = (s, u = '') => s.kg ? `${fmt(s.kg, 2)} kg × ${s.r}${u ? ' ' + UN[u] : ''}` : `${s.r} ${UN[u]}`;

// Kleine Symbole für die Wochenübersicht
const KI = {
  kraft: '<path d="M8 12h8M6.500 6.500v11M17.500 6.500v11M3 9.500v5M21 9.500v5"/>',
  hiit: '<path class="f" d="M13.500 2.800L5.500 13.500h5.300l-1.500 7.700 8.700-11.200h-5.500z"/>',
  mobil: '<circle class="f" cx="10.800" cy="5" r="2.100"/><path d="M3.300 10H20M10.500 10v4.800M17.200 21v-6.200h-6.700L3.300 21"/>'
};
// Ein eigenes Zeichen je Sportart. Selbst eingetragene Sportarten bekommen über Stichwörter das ähnlichste, sonst den Stern.
const KS = {
  'Fußball': '<circle cx="12" cy="12" r="9.2" stroke-width="1.2"/><path class="f" stroke="none" fill-rule="evenodd" d="M12 3A9 9 0 1 1 12 21A9 9 0 1 1 12 3zM12.00 8.70L15.14 10.98L13.94 14.67L10.06 14.67L8.86 10.98zM12.00 5.30L13.83 4.01L14.33 3.31A9 9 0 0 0 9.67 3.31L10.17 4.01zM18.37 9.93L20.17 11.27L20.99 11.53A9 9 0 0 0 19.55 7.10L19.04 7.79zM15.94 17.42L15.22 19.54L15.23 20.40A9 9 0 0 0 18.99 17.66L18.18 17.39zM8.06 17.42L5.82 17.39L5.01 17.66A9 9 0 0 0 8.77 20.40L8.78 19.54zM5.63 9.93L4.96 7.79L4.45 7.10A9 9 0 0 0 3.01 11.53L3.83 11.27zM11.55 8.58L11.55 5.42L12.45 5.42L12.45 8.58zM15.11 10.52L18.12 9.54L18.40 10.39L15.39 11.37zM14.37 14.50L16.23 17.06L15.51 17.59L13.65 15.03zM10.35 15.03L8.49 17.59L7.77 17.06L9.63 14.50zM8.61 11.37L5.60 10.39L5.88 9.54L8.89 10.52z"/>',
  'Jumping Fitness': '<circle class="f" cx="12" cy="3.600" r="2"/><path d="M6.800 3.800L12 8l5.200-4.200M12 8v3.800M8 15.300l4-3.500 4 3.500"/><path d="M3 19c0-1.100 4-2 9-2s9 .9 9 2-4 2-9 2-9-.9-9-2zM5 20.300v2.200M19 20.300v2.200"/>',
  'Rugby': '<path d="M3.700 20.300C2.400 11.200 11.200 2.400 20.300 3.700 21.600 12.800 12.800 21.600 3.700 20.300z"/><path d="M3.900 13.700c3.200.7 5.700 3.200 6.400 6.400M13.700 3.900c.7 3.200 3.200 5.700 6.400 6.400M9.800 14.200l4.400-4.400M10.300 11.900l1.800 1.800M11.900 10.300l1.800 1.800"/>',
  'Tennis': '<ellipse cx="14.700" cy="8.800" rx="5" ry="6.300" transform="rotate(45 14.700 8.800)"/><path d="M10.600 13.200L3.500 20.500"/><path stroke-width="1.100" d="M10.300 8.300l5.500 5.500M12.600 5.700l5.600 5.600M15 4.300l4.400 4.400M9.900 11l8.600-8.200M12.300 13.600l8.200-8.400" opacity=".9"/><circle class="f" cx="5.500" cy="6" r="1.900"/>',
  'Basketball': '<circle cx="12" cy="12" r="8.800"/><path d="M12 3.200v17.600M3.200 12h17.600M5.800 5.800c3.500 3.600 3.500 8.800 0 12.400M18.200 5.800c-3.500 3.600-3.500 8.800 0 12.400"/>',
  'Handball': '<circle class="f" cx="5.500" cy="4.500" r="2.600"/><circle class="f" cx="13.500" cy="5" r="2"/><path d="M6.500 9.500l6 .5 6.500 2.500M12.500 10L11 15l4.500 2 .5 4.500M11 15l-3 3.500-4.500.5"/>',
  'Volleyball': '<circle cx="12" cy="12" r="8.800"/><path d="M12 12C11.500 8.500 12.500 5.500 15 3.700M12 12c3.300-1.300 6.400-.6 8.800 1.200M12 12c-2.700 2.200-3.600 5.300-3 8.300M7.500 4.500C6 8.500 7 12 9.700 15.800M20 8.500c-4-1.500-7.500-.5-8.300 0M17.500 18.800c-.8-3-2.500-5-4-6"/>',
  'Badminton': '<path d="M7.200 12.200L12 3.500M11.800 16.800L20.500 12M9.500 14.500L18 6M12 3.500l6 2.500 2.500 6M9.700 8l6.300 6.300"/><path class="f" d="M6.300 12.800l4.900 4.900a3.500 3.500 0 1 1-4.900-4.900z"/>',
  'Squash': '<ellipse cx="15" cy="8" rx="4.300" ry="6" transform="rotate(45 15 8)"/><path d="M10.800 12.200L3.500 19.500M12.500 7.500l4 4M15.500 4.500l4 4"/><circle class="f" cx="18" cy="19" r="1.600"/>',
  'Padel': '<path d="M8.800 13.200C6 8 10 2.800 14.500 3c4 .2 6.500 3 6.500 6.500 0 4.500-5 8-10.200 5.700z"/><path d="M9.300 14.700L4 20"/><path d="M13 7.500h.01M16.500 7.500h.01M13 11h.01M16.500 11h.01"/>',
  'Tischtennis': '<circle class="f" cx="9.700" cy="9.700" r="6.300"/><path d="M15.800 15.800l4 4" stroke-width="3.600"/><circle class="f" cx="19.700" cy="6.500" r="1.500"/>',
  'Laufen': '<circle class="f" cx="15" cy="4" r="2.100"/><path d="M13 8.500L10.500 14l4.200 2.500-1 5M10.500 14l-2 4H4M13 8.500l-4.500.5-2 3.500M13 8.500l3 3.500 3.500-.5"/>',
  'Radfahren': '<circle cx="5.700" cy="16" r="3.900"/><circle cx="18.300" cy="16" r="3.900"/><path d="M5.700 16L9 9.500h6.800L12 16H5.700M9 9.500L12 16M18.300 16L15 6.500h2.500M7.500 6.800h3M9 9.500L8.700 7"/>',
  'Schwimmen': '<circle class="f" cx="18" cy="9.500" r="2.200"/><path d="M4.500 13.500L12 9.500 9 5.800l5.500-1.600M12 9.500l3 3.500M2.500 18c1.600-1.600 3.200-1.600 4.800 0s3.200 1.600 4.700 0 3.200-1.600 4.800 0 3.200 1.600 4.700 0"/>',
  'Wandern': '<path d="M2.500 19.500L9.300 6.500l4.200 7.800 2.300-3.800 5.700 9z"/><path d="M7.300 10.500l2 1.500 2-1.500"/><circle class="f" cx="18" cy="5.500" r="1.800"/>',
  'Klettern': '<path d="M3.500 2.500v19"/><circle class="f" cx="12.500" cy="6.500" r="2.100"/><path d="M3.800 5.500L8 9.500l5 2M8.500 10l4.500 1.500V16l-5 1.500-4 1M13 16l2.500 5.500M13 11.500l6-1M19 2.500v8"/>',
  'Boxen': '<path d="M8 15.300C7 14 6.700 13 6.600 11.700 4.500 11.600 3.200 10.300 3.200 8.400S4.600 5.500 6.700 5.800C7.600 4 9.300 3.200 11.500 3.200h2.800c3.500 0 6 2.300 6 5.500 0 2.700-.900 4.800-2.300 6.600zM8.300 15.500v4.300a1 1 0 0 0 1 1h7.400a1 1 0 0 0 1-1v-4.300M6.700 5.800c-.3 2.200.8 3.400 2.800 3.400h3.300"/>',
  'Kampfsport': '<circle class="f" cx="6.500" cy="4.500" r="2.100"/><path d="M8 9l2.500 5L21 6.500M10.500 14L8 21.500M8 9l5.500-1M8 9l-4.500 3 2.500 2.500"/>',
  'Yoga': '<path d="M12 4.500c-4 4.500-4 9.500 0 14 4-4.500 4-9.500 0-14z"/><path d="M8.800 9C6.500 8 4.700 8 4.700 8c0 5.500 2.500 9.500 7.300 10.500 4.800-1 7.300-5 7.300-10.500 0 0-1.800 0-4.100 1M4.300 13.500l-2.300.5c1.500 3.500 5 5 10 4.500 5 .5 8.500-1 10-4.500l-2.300-.5"/>',
  'Tanzen': '<circle class="f" cx="13" cy="4" r="2.100"/><path d="M12.500 8.500L11.500 14M12.500 8.500L7 7.500 4.500 3.500M12.500 8.500l4.500 2.500 3-3M11.500 14l4.500 3-1 4.500M11.500 14L9 17.500l-5 1"/>',
  'Hockey': '<path d="M17.500 2.500L11 16.500c-1 2.500-3 3.500-5 3.500-3.500 0-3.500-4 0-4h2.500"/><circle class="f" cx="18" cy="18.500" r="2.200"/>',
  'Inlineskaten': '<path d="M6 3h6v5.500l5.500 2A3.500 3.500 0 0 1 20 14v1.500H6z"/><path d="M9.500 7H12"/><circle class="f" cx="7" cy="19.800" r="1.500"/><circle class="f" cx="13" cy="19.800" r="1.500"/><circle class="f" cx="19" cy="19.800" r="1.500"/>',
  'Rudern': '<circle class="f" cx="9" cy="4.500" r="2.100"/><path d="M8.500 9L7 14M8.500 9.500l6 1M12 7l7 10.500M2.500 14.500h16M2.500 19.500c1.600-1.600 3.200-1.600 4.800 0s3.200 1.600 4.700 0 3.200-1.600 4.800 0 3.200 1.600 4.700 0"/>',
  'Skifahren': '<circle class="f" cx="15.500" cy="4" r="2.100"/><path d="M13 8l-4 4 4.500 2-2 4M13 8l4.500 3.500h3M2.500 14.500l17 6.500c1 .3 1.800 0 2.300-.8M8 9L4.500 11.500"/>',
  'Golf': '<path d="M9 18.500V3l9 3.500L9 10.500"/><path d="M4 18.500c0-1.700 16-1.700 16 0s-16 1.700-16 0z"/>',
  Sonst: '<path d="M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200-5.600-3.100L6.400 20l1.200-6.200L3 9.500l6.300-.8z"/>'
};
const KSW = [[/schwimm|aqua|kraul|tauch/, 'Schwimmen'], [/langlauf|ski|snowboard/, 'Skifahren'], [/eislauf|skate|rollschuh|schlittschuh/, 'Inlineskaten'], [/jogg|lauf|renn|marathon|sprint/, 'Laufen'], [/rad|bike|spinning|cycling/, 'Radfahren'], [/kletter|boulder/, 'Klettern'], [/wander|spazier|walk|gehen|trekking/, 'Wandern'], [/padel/, 'Padel'], [/tischtennis|ping/, 'Tischtennis'], [/tennis/, 'Tennis'], [/yoga|pilates|dehn|stretch|meditat/, 'Yoga'], [/box/, 'Boxen'], [/karate|judo|kung|taekwon|jiu|mma|ringen|aikido|kampf/, 'Kampfsport'], [/tanz|dance|zumba|ballett/, 'Tanzen'], [/ruder|kanu|kajak|paddel|stand.?up/, 'Rudern'], [/trampolin|jump/, 'Jumping Fitness'], [/hockey/, 'Hockey'], [/volley/, 'Volleyball'], [/fu(ß|ss)ball|kick/, 'Fußball'], [/football/, 'Rugby'], [/golf/, 'Golf']];
const ksOf = n => KS[n] || KS[(KSW.find(([x]) => x.test((n || '').toLowerCase())) || [])[1]] || KS.Sonst;
const kIcon = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${isHK(d) ? KI.hiit : d.kind === 'sport' ? ksOf(d.sport) : KI[d.kind || 'kraft']}</svg>`;
const EFF = { 1: ['Locker', .8], 2: ['Mittel', 1], 3: ['Hart', 1.2] };

// ---------- Mahlzeiten ----------
const MEALS = {
  f: ['Frühstück', '<path d="M3 18.5h18M6.5 18.500a5.500 5.500 0 0 1 11 0M12 5v4M4.800 9.800l2 2M19.200 9.800l-2 2"/>'],
  m: ['Mittagessen', '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 2-4 6-3 10h3"/>'],
  a: ['Abendessen', '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>'],
  s: ['Snacks', '<path d="M12 8c-2.200-2-7-1.400-7 4.300C5 17 8 20.500 10 20.500c.9 0 1.300-.5 2-.5s1.100.5 2 .5c2 0 5-3.500 5-8.200C19 6.600 14.200 6 12 8zM12 8c0-2 .8-3.900 2.800-5"/>']
};
// So verteilt sich das Tagesmaximum als Richtwert auf die Mahlzeiten
const SHARE = { f: .25, m: .35, a: .3, s: .1 };
const mealSvg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${MEALS[k][1]}</svg>`;
const mealAt = d => { const h = d.getHours() + d.getMinutes() / 60; return h >= 4 && h < 11 ? 'f' : h >= 11 && h < 15 ? 'm' : h >= 17.5 && h < 22 ? 'a' : 's'; };
// Ältere Einträge haben keine Mahlzeit, dort entscheidet die Uhrzeit des Eintragens
const mealOf = f => MEALS[f.m] ? f.m : f.at ? mealAt(new Date(f.at)) : 's';
let fm = { m: 'f', id: '' }, recs = [];
// Lieblingsmahlzeiten: mehrere Lebensmittel, die zusammen mit einem Tipp eingetragen werden
let fv = null;
const STAR = '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.200L12 17l-5.6 3 1.200-6.200L3 9.500l6.300-.8z"/></svg>';
const tot = (l, k) => l.reduce((a, f) => a + (f[k] || 0), 0);
const favs = m => Object.entries(S.meals?.list || {}).map(([id, v]) => ({ id, ...v })).sort((a, b) => (b.m === m) - (a.m === m) || a.name.localeCompare(b.name, 'de'));
const favKey = l => l.map(f => f.name + '|' + f.g).sort().join('#');
const favBox = () => { const l = favs(fm.m); return l.length ? `<div class="row fvh"><p class="fl">Lieblingsmahlzeiten</p><button type="button" class="link" data-a="sheet" data-v="favs">Bearbeiten</button></div><div class="chips">${l.map(v => `<button type="button" class="fvc" data-a="fav" data-v="${v.id}">${STAR}<span>${esc(v.name)}<small>${fmt(tot(v.items, 'kcal'))} kcal</small></span></button>`).join('')}</div>` : ''; };
const favSum = () => `Zusammen ${fmt(tot(fv.items, 'kcal'))} kcal und ${fmt(tot(fv.items, 'p'))} g Eiweiß`;
const recBox = () => {
  if (fm.id) return ''; const own = recents(fm.m); recs = (own.length ? own : recents()).slice(0, 6);
  return favBox() + (recs.length ? `<p class="fl">${own.length ? `Zuletzt: ${MEALS[fm.m][0]}` : 'Zuletzt gegessen'}</p><div class="chips">${recs.map((f, i) => `<button type="button" data-a="again" data-v="${i}">${esc(f.name)}<small>${f.g ? fmt(f.g) + ' g, ' : ''}${fmt(f.kcal)} kcal</small></button>`).join('')}</div>` : '');
};

// ---------- Rezepte ----------
// Auswahl in der Übersicht: Mahlzeit, Filter, Scrollstand; dazu Portionen und Mahlzeit im offenen Rezept
let rz = { m: '', f: [], q: '', y: 0, p: 1, e: 'f' };
const rMerk = () => (S.settings.rez || []).filter(id => REZBY[id]);
const rPic = r => r.foto ? `<img src="rezepte/${r.id}.jpg" alt="" loading="lazy" decoding="async">` : rezBild(r);
// Suche über Name, Zutaten und Eigenschaften, mit ein paar geläufigen anderen Wörtern. Kurze Wörter wie „Ei“ zählen nur am Wortanfang.
const rNorm = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
const RAUCH = [[/hahnchen/, 'huhn huhnchen chicken geflugel'], [/pute/, 'geflugel truthahn'], [/nudel|spatzle|gnocchi/, 'pasta spaghetti'], [/lachs|kabeljau|thunfisch/, 'fisch'], [/garnelen/, 'shrimps meeresfruchte'], [/rind|hack/, 'fleisch beef'], [/magerquark/, 'topfen'], [/kartoffel/, 'pommes'], [/suppe/, 'eintopf'], [/smoothie|shake|lassi|eiskaffee/, 'getrank drink']];
const rWort = {}, rText = r => rWort[r.id] ||= [r.n, r.z.map(x => x.n).join(' '), r.dazu, Object.keys(RFILTER).filter(k => r.t[k]).map(k => RFILTER[k][0]).join(' ')].map(t => { const n = rNorm(t); return ' ' + n.replace(/[^a-z0-9]+/g, ' ') + ' ' + RAUCH.filter(([x]) => x.test(n)).map(x => x[1]).join(' '); });
const rHit = (t, w) => w === 'ei' ? / ei(er)? /.test(t) : t.includes(w.length < 4 ? ' ' + w : w);
// 0 = alles im Namen, 1 = in den Zutaten, 2 = passt nicht
const rRang = (r, ws) => { const t = rText(r); return ws.every(w => rHit(t[0], w)) ? 0 : ws.every(w => t.some(x => rHit(x, w))) ? 1 : 2; };
const rList = () => { const l = rFilter(), ws = rNorm(rz.q).split(/[^a-z0-9]+/).filter(Boolean); return ws.length ? l.map(r => [r, rRang(r, ws)]).filter(x => x[1] < 2).sort((a, b) => a[1] - b[1]).map(x => x[0]) : l; };
const rFilter = () => { const k = rMerk(), l = REZ.filter(r => (!rz.m || r.m.includes(rz.m)) && rz.f.every(f => f === 'me' ? k.includes(r.id) : r.t[f])), so = rz.f.map(f => RFILTER[f]?.[1]).filter(Boolean)[0]; return so ? [...l].sort(so) : rz.f.includes('me') ? [...l].sort((a, b) => k.indexOf(b.id) - k.indexOf(a.id)) : rz.m ? [...l].sort((a, b) => a.m.indexOf(rz.m) - b.m.indexOf(rz.m)) : l; };
const rGrid = () => { const l = rList(); return l.length ? `${rz.f.length === 1 && rz.f[0] === 'me' && !rz.q.trim() ? '<button class="btn two wide" style="margin:14px 0 0" data-a="sheet" data-v="shoprez">Einkaufsliste daraus machen</button>' : ''}<p class="mut rzn" role="status">${l.length} ${l.length === 1 ? 'Rezept' : 'Rezepte'}</p><div class="rzg">${l.map(r => `<button data-a="rshow" data-v="${r.id}"><span class="rzp" data-b="${r.id}" style="background:${r.hg}">${rMerk().includes(r.id) ? STAR : ''}<em>${r.min} Minuten</em></span><b>${esc(r.n)}</b><small>${fmt(r.kcal)} Kalorien</small><small>${rz.f[0] === 'lc' ? `${fmt(r.kh)} g Kohlenhydrate` : `${fmt(r.ei)} g Eiweiß`}</small></button>`).join('')}</div>` : `<p class="empty">${rz.f.includes('me') && !rMerk().length ? 'Noch nichts gemerkt. Tippe in einem Rezept auf den Stern.' : rz.q.trim() ? `Nichts gefunden für „${esc(rz.q.trim())}“${rz.m || rz.f.length ? ' mit dieser Auswahl' : ''}.` : 'Dazu gibt es noch kein Rezept. Nimm einen Filter weg.'}</p>${rz.q.trim() && (rz.m || rz.f.length) ? '<button class="btn two wide" data-a="rfrei">In allen Rezepten suchen</button>' : ''}`; };
// Bilder in der Übersicht erst zeichnen, wenn sie gleich zu sehen sind
let rAuge;
function rSehen() {
  const l = $$('[data-b]', sheet), mal = el => { el.insertAdjacentHTML('afterbegin', rPic(REZBY[el.dataset.b])); delete el.dataset.b; };
  rAuge?.disconnect(); if (!window.IntersectionObserver) return l.forEach(mal);
  rAuge = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { rAuge.unobserve(e.target); if (e.target.dataset.b) mal(e.target); } }), { root: sheet, rootMargin: '700px 0px' }); l.forEach(el => rAuge.observe(el));
}
const rBr = n => { const g = Math.floor(n + .01), b = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[Math.round((n - g) * 4) / 4]; return Math.abs(n - g) < .02 ? fmt(g) : b && Math.abs(n * 4 - Math.round(n * 4)) < .05 ? (g || '') + b : fmt(n, 1); };
const RUN = { EL: ['Esslöffel', 'Esslöffel'], TL: ['Teelöffel', 'Teelöffel'], Scheibe: ['Scheibe', 'Scheiben'], 'Stück': ['Stück', 'Stück'] };
const rZut = r => r.z.map(x => { const g = x.g * rz.p, e = `${fmt(g)} ${RML.test(x.f) ? 'ml' : 'g'}`, n = x.un && g / x.ug; return `<li><span>${esc(x.n)}</span><b>${n ? `${rBr(n)} ${RUN[x.un][n > 1 ? 1 : 0]}<small>${e}</small>` : e}</b></li>`; }).join('') + (r.dazu ? `<li class="da"><span>Außerdem: ${esc(r.dazu)}</span></li>` : '');
// ---------- Einkaufsliste ----------
// Gespeichert: r = Rezepte mit Portionen, ok = schon im Korb (Zutat: Menge), own = selbst dazugeschrieben, alt = zuletzt selbst aufgeschrieben
// Die offene Liste ist entweder die eigene (S.shop) oder eine gemeinsame, die über den Dienst läuft (siehe „Gemeinsame Einkaufslisten“).
const meinShop = () => ({ r: {}, ok: {}, own: [], alt: [], ...S.shop }), shop = () => { const L = liJetzt(); return L ? { ...liShop(L), alt: meinShop().alt } : meinShop(); };
const EKB = { o: 'Obst und Gemüse', b: 'Brot und Backwaren', f: 'Fleisch und Fisch', k: 'Kühlregal', v: 'Vorrat', t: 'Tiefkühl', g: 'Getränke', h: 'Haushalt und Drogerie', s: 'Sonstiges' };
// Zeichen je Bereich, die Farbe steht in app.css unter .ek-<Kürzel>
const EKI = {
  o: 'M12 8c-1.800-1.300-6.500-1.300-6.500 4.200 0 4 2.600 7.800 4.700 7.800.8 0 1.200-.4 1.800-.4s1 .4 1.800.4c2.100 0 4.700-3.800 4.700-7.800C18.500 6.700 13.800 6.700 12 8zM12 8c0-2 .8-3.600 2.500-4.500',
  b: 'M5 10.500C3.500 9.500 3.500 5.500 8 5.500h8c4.500 0 4.500 4 3 5V19H5zM9.500 10v4.500M14.500 10v4.500',
  f: 'M3.500 7.500C5 9 6 10.500 7 12c-1 1.500-2 3-3.500 4.500M7 12c2-3.500 5-5.500 8-5.500s5 2.500 6 5.500c-1 3-3 5.500-6 5.500S9 15.500 7 12zM16.500 10.500h.01',
  k: 'M8 3.500h8M8.500 3.500v3L6.500 10v10.500h11V10l-2-3.500v-3M6.500 13h11',
  v: 'M7 4h10v3.500H7zM7.500 7.500C6 8.500 5.500 9.500 5.500 11v9.500h13V11c0-1.500-.5-2.500-2-3.500M9 13h6v4H9z',
  t: 'M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500',
  g: 'M6 8h12l-1.300 12.500H7.300zM12 8l1.500-5H17M6.500 12.500h11',
  h: 'M9 9.500h5.500c1.500 1.500 2.500 3 2.500 5v6H7v-6c0-2 .5-3.500 2-5zM9.500 9.500V4h6L18 6.500M12 14v3M10.500 15.500h3',
  s: 'M5.500 8.500h13l1 12h-15zM9 11V7a3 3 0 0 1 6 0v4',
  z: 'M4 11.500L12 4.500l8 7M6.500 9.500V20h11V9.500M10.500 20v-5h3v5',
  ok: 'M4 10h16l-1.800 9.500H5.800zM8 10l3-6M16 10l-3-6M9.500 15l2 2 3.500-3.500'
};
const ekSvg = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${EKI[k]}"/></svg>`;
const EKR = [
  ['h', /papier|spül|wasch|putz|reiniger|müll|beutel|folie|seife|shampoo|dusch|zahn|deo\b|creme\b|windel|taschent|küchenrolle|schwamm|batterie|rasier|kerze|serviette|watte|pflaster/],
  ['t', /tiefkühl|\btk\b|pizza|pommes|fischstäbchen|\beis\b|speiseeis/],
  ['v', /dose|mayonnaise|erdnussmus|erdnussbutter|mandelmus|kokosmilch|passierte|tomatenmark|apfelmus|gewürzgurken|kidneybohnen|sojasoße|sojaschnetzel|popcorn|waffeln|kartoffelpüree|tomatensoße|gemüsebrühe|brühe|chips|paprikapulver|erdnüsse|erdnussflips|thunfisch|kaffee|\btee\b/],
  ['b', /brot|brötchen|toast|bagel|wrap|baguette|semmel|croissant|kuchen|laugen|breze/],
  ['f', /hähnchen|huhn|pute|rind|hack|schwein|steak|lachs|garnelen|kabeljau|forelle|fisch|schinken|salami|wurst|würst|speck|bacon|aufschnitt|filet|gulasch|fleisch/],
  ['k', /skyr|quark|joghurt|milch|käse|butter|sahne|schmand|feta|mozzarella|halloumi|ricotta|emmentaler|gouda|parmesan|hummus|tofu|falafel|spätzle|gnocchi|\b(ei|eier)\b|eiklar|pudding|hefe|margarine|drink/],
  ['g', /wasser(?!melone)|saft|\bcola|limo|bier|wein(?!traub)|sekt|schorle|energy|sprudel|getränk/],
  ['o', /apfel|äpfel|ananas|aubergine|avocado|banane|salat|kohl|brokkoli|champignon|pilze|beere|edamame|erbsen|gurke|bohnen|karotte|möhre|kartoffel|kirsch|kiwi|kürbis(?!kern)|lauch|mango|oliven(?!öl)|paprika|rote bete|rucola|spargel|spinat|tomate|melone|zucchini|zwiebel|knoblauch|ingwer|zitrone|limette|schnittlauch|petersilie|dill|basilikum|koriander|minze|rosmarin|thymian|kresse|orange|mandarine|traube|birne|pfirsich|pflaume|radieschen|sellerie|fenchel|mais|obst|gemüse|kräuter|feige/],
  ['v', /flocken|müsli|reis|nudel|spaghetti|bulgur|couscous|quinoa|hirse|linsen|kichererbsen|mehl|grieß|zucker|honig|sirup|öl\b|essig|balsamico|senf|ketchup|mayo|mandeln|nüsse|kerne|samen|sesam|dattel|rosinen|cranberr|kakao|schoko|whey|protein|pesto|cornflakes|kokos|salz|pfeffer|gewürz|backpulver|vanill|marmelade|nutella|soße|riegel|keks|zimt|gummi/]
];
const ekBereich = n => { const t = n.toLowerCase(); return EKR.find(([, x]) => x.test(t))?.[0] || 's'; };
// Steht meistens schon in der Küche: kommt ans Ende und zählt nicht als offen
const EKD = /öl$|^honig|^senf$|sojasoße|^zucker$|sirup|backkakao|ketchup|sesam|tomatenmark|leinsamen|chiasamen|kokosraspel/i;
const EKK = { 'Gekochter Reis': ['Reis', .4], 'Gekochte Kartoffeln': ['Kartoffeln', 1], 'Gekochte Linsen': ['Linsen', .4] };
// Ungefähres Gewicht von einem Stück, damit man nicht mit der Waage einkaufen muss
const EKS = { Zwiebeln: 80, Tomaten: 90, 'Rote Paprika': 150, Gurke: 400, Zucchini: 250, Karotten: 80, Avocado: 150, Aubergine: 300, 'Süßkartoffel': 250, Mango: 300, Lauch: 200, Blumenkohl: 800, Brokkoli: 400, Apfel: 150, Banane: 120 };
const EKF = /^(Schnittlauch|Knoblauch|Petersilie|Dill|Basilikum|Koriander|Ingwer|Rosmarin|Minze|Thymian|Kresse|Frühlingszwiebeln|Zitronen|Limetten)$/;
const EKW = { Zitronensaft: 'Zitronen', Zitronenschale: 'Zitronen', Zitrone: 'Zitronen', Limettensaft: 'Limetten', 'Frühlingszwiebel': 'Frühlingszwiebeln', 'grobes Salz': 'Salz' };
const ekDazu = t => t.split(/, /).map(x => x.replace(/^nach Belieben /, '').replace(/^(\d+|eine?|ein halber|eine halbe) (Teelöffel|Esslöffel|Prise) /, '').replace(/^Vanille-Extrakt$/, 'Vanille')).map(x => EKW[x] || x).filter(x => x && !/wasser$|^Eiswürfel$/i.test(x));
const EKU = {}; REZ.forEach(x => x.z.forEach(z => { if (z.un === 'Stück' || z.un === 'Scheibe') EKU[z.n] = [z.un, z.ug]; }));
const ekGr = (g, f) => { const ml = RML.test(f); return g >= 1000 ? `${fmt(g / 1000, 2)} ${ml ? 'l' : 'kg'}` : `${fmt(g)} ${ml ? 'ml' : 'g'}`; };
function ekMenge(n, g, f) {
  const u = EKU[n], st = u ? Math.ceil(g / u[1] - .05) : 0;
  if (u && u[0] === 'Scheibe') return [`${st} ${RUN.Scheibe[st > 1 ? 1 : 0]}`, '']; if (u && !EKS[n]) return [`${st} Stück`, ''];
  if (/aus der Dose$/.test(n)) { const d = Math.ceil(g / 250 - .1) || 1; return [`${d} ${d > 1 ? 'Dosen' : 'Dose'}`, ekGr(g, f)]; }
  return [ekGr(g, f), EKS[n] ? `etwa ${Math.max(1, Math.ceil(g / EKS[n] - .15))} Stück` : ''];
}
// Mengen bei eigenen Einträgen: „400 ml Milch“, „Milch 400 ml“, „3 Äpfel“ oder „zwei Packungen Nudeln“
const EKE = { g: ['g', 'g'], kg: ['kg', 'kg'], ml: ['ml', 'ml'], l: ['l', 'l'], st: ['Stück', 'Stück'], pk: ['Packung', 'Packungen'], fl: ['Flasche', 'Flaschen'], do: ['Dose', 'Dosen'], sb: ['Scheibe', 'Scheiben'] };
const EKN = [['g', 'Gramm'], ['kg', 'Kilo'], ['st', 'Stück'], ['ml', 'Milliliter'], ['l', 'Liter'], ['pk', 'Packung']];
const EKZ = { ein: 1, eine: 1, einen: 1, zwei: 2, drei: 3, vier: 4, 'fünf': 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, 'zwölf': 12, halbes: .5, halbe: .5, halber: .5, '½': .5 };
const EKT = [['kg', /^(kg|kilo|kilogramm)$/], ['g', /^(g|gr|gramm)$/], ['ml', /^(ml|milliliter)$/], ['l', /^(l|liter)$/], ['st', /^(st|stk|stück|x|mal)$/], ['pk', /^(pck|pkg|pack|packung|packungen|päckchen|paket|pakete)$/], ['fl', /^(flasche|flaschen)$/], ['do', /^(dose|dosen)$/], ['sb', /^(scheibe|scheiben)$/]];
const ekQ = (q, u) => q ? `${fmt(q, 2)} ${EKE[u][q > 1 ? 1 : 0]}` : '';
const ekZahl = w => /^\d{1,5}([.,]\d{1,2})?$/.test(w) ? num(w) : EKZ[w.toLowerCase()] || 0, ekEin = w => EKT.find(([, x]) => x.test(w.toLowerCase().replace(/\.$/, '')))?.[0];
function ekLies(t) {
  const w = t.trim().replace(/^(\d{1,3})\.(\d{3})(?!\d)/, '$1$2').replace(/^(\d[\d.,]*)(?=(kg|gr?|gramm|ml|l|liter|x|stk?|stück)\.?\s)/i, '$1 ').replace(/(\s\d[\d.,]*)(?=[a-zäöü]+\.?$)/i, '$1 ').split(/\s+/); if (/^(ein|eine|einen)$/i.test(w[0]) && EKZ[w[1]?.toLowerCase()] === .5) w.shift();
  const n = w.length, a = ekZahl(w[0]), e = w[1] && ekEin(w[1]);
  if (a && e) return { t: w.slice(2).join(' '), q: a, u: e };
  if (a && n > 1 && !/^(%|prozent)/i.test(w[1]) && !/^(ein|eine|einen)$/i.test(w[0])) return { t: w.slice(1).join(' '), q: a, u: 'st' };
  if (n > 2 && ekZahl(w[n - 2]) && ekEin(w[n - 1])) return { t: w.slice(0, -2).join(' ').replace(/,$/, ''), q: ekZahl(w[n - 2]), u: ekEin(w[n - 1]) };
  return { t: w.join(' ') };
}
// Welche Einheit am wahrscheinlichsten passt, wenn man die Menge antippt
const ekRat = t => { const b = ekBereich(t); return /milch|sahne|öl$/i.test(t) ? 'ml' : b === 'g' ? 'l' : /^(o|b|t)$/.test(b) || /^ei(er)?$/i.test(t) ? 'st' : /^(h|s)$/.test(b) ? 'pk' : 'g'; };
let mg = { id: '', t: '', v: '', u: 'g', neu: true, b: '', s: '' };
// Eigenen Eintrag bearbeiten: Name und Menge, geht direkt unter der Zeile auf. Jede Eingabe gilt sofort.
const ekFeld = () => `<div class="ekp"><input id="ek-n" value="${esc(mg.t)}" maxlength="60" autocomplete="off" enterkeyhint="done" aria-label="Name"><div class="effs" role="group" aria-label="Einheit">${(EKN.some(([k]) => k === mg.u) ? EKN : [...EKN, [mg.u, EKE[mg.u][0]]]).map(([k, t]) => `<button type="button" data-a="mgein" data-v="${k}" aria-pressed="${mg.u === k}">${t}</button>`).join('')}</div><div class="keys" role="group" aria-label="Tastenfeld">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'del'].map(k => `<button type="button" data-a="mgkey" data-v="${k}" ${k === 'del' ? DEL : k === ',' ? 'aria-label="Komma">,' : '>' + k}</button>`).join('')}<button type="button" class="nkw" data-a="mgzu">Fertig</button></div></div>`;
const mgSave = () => { const q = num(mg.v); ekSave({ own: shop().own.map(o => { if (o.id !== mg.id) return o; const { q: _, u, ...x } = o; x.t = mg.t.trim() || mg.s; return q ? { ...x, q, u: mg.u } : x; }) }); };
// Beim Schließen: Steht im Namen eine Menge, wandert sie nach rechts. Der neue Name gilt auch für die Vorschläge.
function mgEnde() {
  if (!mg.id) return; const { id, s: alt } = mg, x = ekLies(mg.t), t = (x.t || mg.t.trim() || alt).replace(/^./, c => c.toUpperCase()); mg.id = '';
  if (!shop().own.some(o => o.id === id)) return;
  if (t !== alt || x.q) ekSave({ own: shop().own.map(o => o.id === id ? { ...o, t, ...(x.t && x.q ? { q: x.q, u: x.u } : {}) } : o), alt: t === alt ? shop().alt : [t, ...shop().alt.filter(a => a !== alt && a !== t)] });
}
// Alle Zutaten der gewählten Rezepte zusammengerechnet, dazu die eigenen Sachen
function ekAlle(s = shop()) {
  const m = {}, l = [];
  Object.entries(s.r).forEach(([id, p]) => { const x = REZBY[id]; if (x) x.z.forEach(z => { const [n, k] = EKK[z.n] || [z.n, 1]; const o = m[n] ||= { g: 0, f: z.f, w: [] }; o.g += z.g * k * p; o.w.push(s.rw?.[id]); }); });
  Object.keys(s.r).forEach(id => REZBY[id]?.dazu && ekDazu(REZBY[id].dazu).forEach(n => (m[n] ||= { g: 0, f: '', w: [] }).w.push(s.rw?.[id])));
  Object.entries(m).forEach(([n, x]) => { const da = s.ok[n], ok = da !== undefined && da >= x.g - .5, rest = !ok && da ? x.g - da : x.g; l.push({ k: 'r:' + n, n: n === 'Ei' ? 'Eier' : n, ok, m: x.g ? ekMenge(n, rest, x.f) : ['', ''], b: EKD.test(n) || !x.g && !EKF.test(n) ? 'z' : ekBereich(n), w: x.w }); });
  s.own.forEach(o => l.push({ k: 'o:' + o.id, n: o.t, ok: !!o.ok, m: [ekQ(o.q, o.u), ''], b: mg.id === o.id ? mg.b : ekBereich(o.t), s: mg.id === o.id ? mg.s : o.t, own: 1, w: [o.w] }));
  return l.sort((a, b) => (a.s || a.n).localeCompare(b.s || b.n, 'de'));
}
const ekOffen = s => ekAlle(s).filter(x => !x.ok && x.b !== 'z').length;
// Speichert und gibt zurück, wie man es rückgängig macht
function ekSave(x) { const L = liJetzt(); if (L) return liSave(L, x); const alt = S.shop; put('main', 'shop', { ...meinShop(), ...x }); return () => { put('main', 'shop', alt); ekZeig(); }; }
const ekPort = p => `${p} ${p === 1 ? 'Portion' : 'Portionen'}`;
const ekZeile = x => { const an = x.own && !x.ok && mg.id === x.k.slice(2), t = an ? `${mg.v || '0'} ${EKE[mg.u][num(mg.v) > 1 ? 1 : 0]}` : x.m[0]; return `<li class="${x.ok ? 'ok' : an ? 'an' : ''}">${x.own && !x.ok ? `<button class="ekc" data-a="shopok" data-v="${esc(x.k)}" aria-pressed="false" aria-label="${esc(x.n)} abhaken"><i>${HAKEN}</i></button><button class="ekn" data-a="shopmenge" data-v="${esc(x.k.slice(2))}" aria-expanded="${!!an}"><span>${esc(x.n)}${liVon(x.w)}</span></button>` : `<button class="ekn" data-a="shopok" data-v="${esc(x.k)}" aria-pressed="${x.ok}"><i>${HAKEN}</i><span>${esc(x.n)}${liVon(x.w)}</span>${x.m[0] && (!x.own || x.ok) ? `<b>${x.m[0]}${x.m[1] ? `<small>${x.m[1]}</small>` : ''}</b>` : ''}</button>`}${x.own ? `${x.ok ? '' : `<button class="ekmb ${t ? 'da' : ''}" data-a="shopmenge" data-v="${esc(x.k.slice(2))}" aria-expanded="${!!an}" aria-label="Menge für ${esc(x.n)}${t ? ': ' + t : ''}">${t || 'Menge'}</button>`}<button class="ico" data-a="shopweg" data-v="${esc(x.k.slice(2))}" aria-label="${esc(x.n)} löschen">×</button>` : ''}${an ? ekFeld() : ''}</li>`; };
function ekListe() {
  const s = shop(), l = ekAlle(), da = l.filter(x => x.ok), of = l.filter(x => !x.ok), ids = Object.keys(s.r).filter(id => REZBY[id]), hat = new Set(s.own.map(o => o.t.toLowerCase())), alt = s.alt.filter(t => !hat.has(t.toLowerCase())).slice(0, 6);
  const gr = (k, t, x) => x.length ? `<section class="ekg ek-${k}"><h3 class="ekh"><i>${ekSvg(k)}</i>${t}</h3><ul class="ekl">${x.map(ekZeile).join('')}</ul></section>` : '', mit = l.filter(x => x.b !== 'z'), fort = mit.filter(x => x.ok).length;
  return (da.length && mit.length ? `<div class="ekfo"><span>${fort} von ${mit.length} im Korb</span><p class="ekba" aria-hidden="true"><b style="width:${fort / mit.length * 100}%"></b></p></div>` : '') + (alt.length ? `<div class="eka"><small>Zuletzt aufgeschrieben</small><div>${alt.map(t => `<button type="button" data-a="shopalt" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>` : '')
    + (l.length ? '' : '<p class="empty">' + (liJetzt() ? 'Eure' : 'Deine') + ' Liste ist leer. Schreib oben etwas auf oder nimm die Zutaten aus deinen Rezepten.</p>')
    + `<button class="btn two wide ekrz" data-a="sheet" data-v="shoprez"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 20h10M7 20v-5.500a4 4 0 0 1-.8-7.900 6 6 0 0 1 11.600 0 4 4 0 0 1-.8 7.900V20"/></svg>${ids.length ? `${ids.length} ${ids.length === 1 ? 'Rezept' : 'Rezepte'} auf der Liste` : 'Aus Rezepten füllen'}</button>`
    + (l.length && !of.some(x => x.b !== 'z') ? '<p class="ekf1"><b>Alles im Korb!</b></p>' : '')
    + Object.entries(EKB).map(([k, t]) => gr(k, t, of.filter(x => x.b === k))).join('') + gr('z', 'Vielleicht noch zu Hause', of.filter(x => x.b === 'z')) + gr('ok', `Im Korb: ${da.length}`, da)
    + (l.length ? `<button class="btn wide ekfe" style="margin-top:22px" data-a="shopfertig" ${da.length ? '' : 'disabled'}>Einkauf fertig</button><p style="text-align:center;margin-top:8px"><button class="link" data-a="shopleer">Liste leeren</button></p>` : '');
}
// Nimmt man ein Rezept weg, verschwinden auch die Haken der Zutaten, die nur dort vorkamen
const ekRez = r => { const n = new Set(Object.keys(r).flatMap(id => REZBY[id] ? [...REZBY[id].z.map(z => (EKK[z.n] || [z.n])[0]), ...ekDazu(REZBY[id].dazu || '')] : [])); ekSave({ r, ok: Object.fromEntries(Object.entries(shop().ok).filter(([k]) => n.has(k))) }); };
function ekDazuTun(neu) {
  if (!ready()) return; mgEnde(); const l = [], gleich = (a, b) => a.t.toLowerCase() === b.t.toLowerCase();
  neu.map(ekLies).forEach(x => { x.t = x.t.trim().replace(/^./, c => c.toUpperCase()).slice(0, 60); if (!x.t) { if (x.q && l.length && !l.at(-1).q) Object.assign(l.at(-1), { q: x.q, u: x.u }); return; } const da = l.findIndex(o => gleich(o, x)); if (da < 0) l.push(x); else if (x.q) l[da] = x; });
  const s = shop(), offen = x => s.own.find(o => !o.ok && gleich(o, x)); if (!l.length) return toast('Schreib noch dazu, was du brauchst.');
  if (l.every(x => { const o = offen(x); return o && (!x.q || o.q === x.q && o.u === x.u); })) return toast('Das steht schon auf der Liste.');
  const own = s.own.filter(o => !(o.ok && l.some(x => gleich(o, x)))).map(o => { const x = l.find(x => gleich(o, x)); return x?.q ? { ...o, q: x.q, u: x.u } : o; });
  ekSave({ own: [...own, ...l.filter(x => !offen(x)).map(x => ({ id: uid(), ...x }))].slice(-200), alt: [...l.map(x => x.t), ...s.alt.filter(t => !l.some(x => gleich(x, { t })))].slice(0, 30) }); ekZeig();
}
const ekZeig = () => {
  if (open?.name !== 'shop' || !$('#ekl')) { if (sheet.open) redraw(); return; }
  $('#ekl').innerHTML = ekListe(); const k = $('#ekw'), h = ekKopf(); if (k.dataset.h !== h) { const x = $('.pf', k)?.scrollLeft; k.innerHTML = h; k.dataset.h = h; if (x) $('.pf', k).scrollLeft = x; }
};
const ekKnopf = () => { const n = [meinShop(), ...li.l.map(liShop)].reduce((a, s) => a + ekOffen(s), 0); return `<button class="ekk" data-a="sheet" data-v="shop" aria-label="Einkaufsliste${n ? `, ${n} offen` : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2.500l2.200 11h10.300l2-8H6.300M9 19.500h.01M16.500 19.500h.01"/></svg><span>Einkaufsliste</span>${n ? `<b>${n}</b>` : ''}</button>`; };
// ---------- Gemeinsame Einkaufslisten ----------
// Laufen über den Dienst (dienst/worker.js, Klasse Liste). Hier liegt eine Kopie, damit die Liste auch im Laden ohne Netz geht.
// Je Liste: c = Code, t = Name, m = Personen { Kennung: [Name, dabei] }, x = Einträge, v = Stand, q = eigene Änderungen, die noch raus müssen { Schlüssel: [Wert oder null, neu, von] }
let li = { an: '', l: [] }, liInv = ''; const LKEY = 'gymlog-listen';
try { const j = JSON.parse(localStorage.getItem(LKEY)); if (Array.isArray(j?.l)) li = j; } catch {}
const liMerk = () => { try { localStorage.setItem(LKEY, JSON.stringify(li)); } catch {} };
const liJetzt = () => S.local && li.l.find(L => L.c === li.an) || null;
function liShop(L) {
  const x = { ...L.x }, s = { r: {}, ok: {}, own: [], rw: {} };
  Object.entries(L.q).forEach(([k, [v, neu, w]]) => { if (!v) delete x[k]; else if (x[k] || neu) x[k] = { ...v, w: x[k]?.w || w || crew.uid }; });
  Object.entries(x).forEach(([k, v]) => { const n = k.slice(2); if (k[0] === 'o') s.own.push({ id: n, ...v, ...(EKE[v.u] ? {} : { q: 0, u: '' }) }); else if (k[0] === 'k') s.ok[n] = v.g; else if (REZBY[n]) { s.r[n] = v.p; s.rw[n] = v.w; } }); return s;
}
const liKarte = s => ({ ...Object.fromEntries(s.own.map(o => ['o:' + o.id, { t: o.t, ...(o.q ? { q: o.q, u: o.u } : {}), ...(o.ok ? { ok: 1 } : {}) }])), ...Object.fromEntries(Object.entries(s.r).map(([k, p]) => ['r:' + k, { p }])), ...Object.fromEntries(Object.entries(s.ok).map(([k, g]) => ['k:' + k, { g: Math.round(g * 10) / 10 }])) });
// Nur was sich geändert hat, geht raus. So überschreibt niemand, was jemand anderes gerade dazuschreibt.
function liSave(L, x) {
  if (x.alt) put('main', 'shop', { ...meinShop(), alt: x.alt }); const s = liShop(L), a = liKarte(s), b = liKarte({ ...s, ...x }), von = Object.fromEntries(s.own.map(o => ['o:' + o.id, o.w]).concat(Object.entries(s.rw).map(([k, w]) => ['r:' + k, w])));
  const k = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])), los = () => { liMerk(); render(); liBald(L); };
  k.forEach(k => L.q[k] = [b[k] || null, !a[k] || !!L.q[k]?.[1] && !L.x[k] ? 1 : 0, von[k]]); los();
  return () => { k.forEach(k => L.q[k] = [a[k] || null, a[k] ? 1 : 0, von[k]]); los(); ekZeig(); };
}
async function liRuf(a, c, d = {}) {
  const r = await fetch(PUSH.url + 'liste', { method: 'POST', headers: { Authorization: 'Bearer ' + await crewTok(), 'Content-Type': 'application/json' }, body: JSON.stringify({ a, c, ...d }) });
  if (!r.ok) throw Object.assign(new Error('Fehler'), { status: r.status }); return r.json();
}
const liName = () => (crew.name || S.settings.name || 'Ohne Namen').slice(0, 30);
const liTimer = new Map(), liDran = new Set(); let liT, liErr = 0;
const liBald = (L, ms = 500) => { clearTimeout(liTimer.get(L.c)); liTimer.set(L.c, setTimeout(() => liSync(L), ms)); };
async function liSync(L) {
  if (!li.l.includes(L)) return; if (liDran.has(L.c)) return liBald(L); liDran.add(L.c); let gut = false;
  try {
    const o = Object.entries(L.q).slice(0, 40), d = { v: L.v, o: o.map(([k, [v, neu]]) => [k, v, neu]) }; let j;
    try { j = await liRuf('sync', L.c, d); } catch (e) { if (e.status !== 403) throw e; await liRuf('dazu', L.c, { n: liName() }); j = await liRuf('sync', L.c, { ...d, v: -1 }); } // nach einem Backup ist man eine neue Person
    if (!li.l.includes(L)) return; o.forEach(([k, w]) => { if (L.q[k] === w) delete L.q[k]; });
    if (j.x) Object.assign(L, { t: String(j.t).slice(0, 40), m: j.m, x: j.x }); L.v = j.v; const da = L.off; delete L.off; if (j.voll) toast('Die Liste ist voll. Räum erst etwas weg.');
    if (j.x || o.length || da) { liMerk(); liNeu(L); } gut = true; liErr = 0;
  } catch (e) { liErr = Math.min(5, liErr + 1); if (e.status === 404) { liRaus(L); toast(`Die Liste „${L.t}“ gibt es nicht mehr.`); } else if (Object.keys(L.q).length && !L.off) { L.off = 1; liNeu(L); } } finally { liDran.delete(L.c); }
  if (Object.keys(L.q).length && li.l.includes(L)) liBald(L, gut ? 300 : 3000 * 2 ** liErr);
}
// Neu zeichnen, aber nicht, während jemand gerade einen Namen tippt
function liNeu(L) { render(); if (open?.name === 'liste' || open?.name === 'shoprez' && li.an === L.c) redraw(); else if (open?.name === 'shop' && document.activeElement?.id !== 'ek-n') ekZeig(); }
function liRaus(L) { li.l = li.l.filter(x => x !== L); if (li.an === L.c) li.an = ''; liMerk(); if (/^(liste|listleave)$/.test(open?.name)) openSheet('shop'); else if (open?.name === 'shop') ekZeig(); render(); }
// Solange die Einkaufsliste offen ist, alle paar Sekunden nachsehen, was die anderen tun. Liegt das Handy still, seltener.
function liLive(ms) {
  clearTimeout(liT); if (document.hidden || !li.l.length || !/^(shop|shoprez|liste)$/.test(open?.name)) return;
  liT = setTimeout(async () => { await Promise.all(li.l.filter(L => !Object.keys(L.q).length).map(liSync)); liLive(); }, ms ?? (liErr ? 3000 * 2 ** liErr : Date.now() - lTouch > 120000 ? 20000 : 4000));
}
const liAlle = () => { if (S.local && !document.hidden) { liErr = 0; li.l.forEach(L => liSync(L)); liLive(); } };
const liLeute = L => { const a = Object.entries(L.m || {}).filter(([u, x]) => x[1] && u !== crew.uid).map(([, x]) => String(x[0])); return [...new Set(a)]; };
const liVon = w => { const L = liJetzt(); if (!L || Object.keys(L.m || {}).length < 2 || !w) return ''; const n = [...new Set(w.filter(Boolean).map(u => u === crew.uid ? 'dir' : String(L.m[u]?.[0] || '')))].filter(Boolean); return n.length ? `<small class="ekv">von ${esc(n.join(' und '))}</small>` : ''; };
const LEUTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.200M18.500 14.600c1.900.9 3 2.900 3 5.400"/></svg>';
// Oben auf der Einkaufsliste: zwischen den Listen wechseln, darunter, mit wem man teilt
function ekKopf() {
  if (!S.local) return ''; const J = liJetzt(), z = n => n ? `<b class="ekz">${n}</b>` : '', wer = J ? liLeute(J) : [];
  return `<div class="pf" role="group" aria-label="Einkaufslisten"><button data-a="listwahl" data-v="" class="lf0" aria-pressed="${!J}">${ekSvg('s')}Meine Liste${z(ekOffen(meinShop()))}</button>${li.l.map(L => `<button data-a="listwahl" data-v="${L.c}" class="lf1" aria-pressed="${J === L}">${LEUTE}${esc(L.t)}${z(ekOffen(liShop(L)))}</button>`).join('')}<button data-a="sheet" data-v="listneu" class="lf1">${li.l.length ? '' : LEUTE}${li.l.length ? '+ Neu' : 'Gemeinsame Liste'}</button></div>`
    + (J ? `<button class="ekwer" data-a="sheet" data-v="liste">${LEUTE}<span>${J.off ? 'Kein Netz. Deine Änderungen gehen später raus.' : wer.length ? `Mit ${esc(wer.join(', '))}` : 'Lade jemanden ein'}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>` : '');
}
const liDazu = (c, j) => { const L = { c, t: String(j.t).slice(0, 40), m: j.m, x: j.x, v: j.v, q: {} }; li.l = [...li.l.filter(x => x.c !== c), L]; li.an = c; liMerk(); return L; };
const liErrT = e => toast(e?.status === 404 ? 'Diese Liste gibt es nicht. Prüf den Code.' : e?.status === 409 ? 'Auf dieser Liste sind schon 20 Leute.' : navigator.onLine === false || !e?.status ? 'Keine Verbindung. Versuch es gleich nochmal.' : 'Das hat nicht geklappt. Versuch es gleich nochmal.');
async function liForm(f, a, c, t) {
  const n = $('#cr-n').value.trim().slice(0, 30), b = $('.btn', f); if (!n || b.disabled) return; b.disabled = true;
  try { const j = await liRuf(a, c, { n, ...(t ? { t } : {}) }); crew.name ||= n; crewSave(); liDazu(c, j); liInv = ''; render(); openSheet(t ? 'liste' : 'shop'); toast(t ? 'Deine Liste steht. Lade jetzt jemanden ein!' : `Du bist dabei: ${j.t}`); } catch (e) { liErrT(e); }
  b.disabled = false;
}
const LI_SH = {
  listneu: () => head('Gemeinsame Liste') + `<p class="mut" style="margin-top:6px">Alle schreiben auf dieselbe Liste und haken zusammen ab. Deine eigene Liste bleibt nur bei dir.</p><form data-f="listneu">${field('li-t', 'Name der Liste', '', 'maxlength="40" placeholder="Zum Beispiel: Zuhause" required')}${crewName()}<button class="btn wide">Liste starten</button></form><button class="btn two wide" data-a="sheet" data-v="listjoin">Ich habe einen Code</button>`,
  listjoin: m => liInv && iosTab() && m !== 'hier' ? head('Du bist eingeladen!') + `<p>Dein Code:</p><p class="num big ccode">${codeTxt(liInv)}</p><button class="btn two wide" data-a="crewcopy" data-v="${liInv}">Code kopieren</button><ol class="steps"><li>Leg die App auf deinen Home-Bildschirm: in Safari auf „Teilen“, dann „Zum Home-Bildschirm“. Hast du sie schon, überspring das.</li><li>Öffne die App dort und tippe unter „Essen“ auf „Einkaufsliste“.</li><li>Tippe auf „Gemeinsame Liste“ (oder „Neu“), dann „Ich habe einen Code“, und gib ihn ein.</li></ol><p style="text-align:center;margin-top:12px"><button class="link" data-a="sheet" data-v="listjoin" data-x="hier">Lieber hier im Browser mitmachen</button></p>`
    : head(liInv ? 'Du bist eingeladen!' : 'Mitmachen') + `<form data-f="listjoin">${field('cr-c', 'Code aus der Einladung', liInv ? codeTxt(liInv) : '', 'autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="ABCD EFGH" required')}${crewName()}<p class="mut" style="font-size:14px;margin-top:14px">Die anderen sehen deinen Namen und was du auf diese Liste schreibst. Sonst nichts.</p><button class="btn wide">Mitmachen</button></form>`,
  liste: () => { const L = liJetzt(); if (!L) return head('Gemeinsame Liste'); return head(esc(L.t)) + `<ul class="liw"><li>${esc(liName())} <small>du</small></li>${liLeute(L).map(n => `<li>${esc(n)}</li>`).join('')}</ul><div class="cinv"><small>Code zum Mitmachen</small><p class="num ccode">${codeTxt(L.c)}</p></div><button class="btn wide" data-a="listshare">Einladen</button><button class="btn two wide" data-a="sheet" data-v="shop">Zur Liste</button><p style="text-align:center;margin-top:10px"><button class="link" data-a="sheet" data-v="listleave">Liste verlassen</button></p>`; },
  listleave: () => { const L = liJetzt(); return head('Liste verlassen?') + `<p>${L && liLeute(L).length ? 'Die anderen behalten die Liste. Mit dem Code kannst du wieder mitmachen.' : 'Du bist allein auf der Liste. Sie wird dann gelöscht.'}</p><button class="btn wide" data-a="listleave">Verlassen</button><button class="btn two wide" data-a="sheet" data-v="liste">Zurück</button>`; }
};
const LI_A = {
  listwahl(c) { mgEnde(); li.an = c; liMerk(); ekZeig(); render(); const b = $('#ekw [aria-pressed=true]'); b?.scrollIntoView({ inline: 'center', block: 'nearest' }); liLive(100); },
  async listshare() {
    const L = liJetzt(); if (!L) return; const url = location.origin + location.pathname.replace(/index\.html$/, '') + '#liste=' + L.c, text = `Schreib mit auf unsere Einkaufsliste „${L.t}“!\n${url}\nCode: ${codeTxt(L.c)}`;
    if (navigator.share) try { await navigator.share({ text }); return; } catch (e) { if (e?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('Einladung kopiert. Jetzt kannst du sie verschicken.'); } catch { toast('Code: ' + codeTxt(L.c)); }
  },
  async listleave() { const L = liJetzt(); if (!L) return; try { await liRuf('weg', L.c); } catch (e) { if (e.status !== 404) return liErrT(e); } liRaus(L); toast('Du hast die Liste verlassen.'); }
};
const LI_F = {
  listneu(f) { const t = $('#li-t').value.trim(); if (t) return liForm(f, 'neu', [...crypto.getRandomValues(new Uint8Array(8))].map(n => ABC[n % 32]).join(''), t); },
  listjoin(f) { const c = codeIn($('#cr-c').value); if (!c) return toast('Der Code hat acht Zeichen, zum Beispiel ABCD EFGH.'); return liForm(f, 'dazu', c); }
};
const rCard = () => `<button class="rzk" data-a="ropen"><span class="rzp">${rPic(REZBY.hreis)}</span><span><b>Rezepte</b><small>${REZ.length} Ideen zum Kochen</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;

// ---------- Ansichten ----------
const bar = (v, goal) => `<div class="bar ${goal && v > goal ? 'over' : ''}"><b style="width:${goal ? Math.min(100, v / goal * 100) : 0}%"></b></div>`;
const unpack = k => DAYS[k][2].map(x => { const [n, a, r, b] = x.split('|'); return { n, s: +a, r, b: !!b }; });
// Woche als Leiste: Farbe und Zeichen je Trainingstag, Strich für Pause
const strip = week => `<ul class="week">${week.map((d, i) => `<li aria-label="${WDL[i]}: ${esc(d ? d.name : 'Pause')}"><i class="${d ? col(d.color) : 'off'}">${d ? kIcon(d) : ''}</i><span>${WD[i]}</span></li>`).join('')}</ul>`;
const planCard = (name, sub, week, attr, extra = '') => `<button class="pcard" ${attr}>${extra}<span class="row"><b>${esc(name)}</b><small>${esc(sub)}</small></span>${strip(week)}</button>`;
// Beim ersten Plan kommt das erste Training auf den nächsten Trainingstag, auch wenn man mitten in der Woche anfängt
const abHeute = w => { const l = w.map((k, i) => k ? i : -1).filter(i => i >= 0), v = l.findIndex(i => i >= wd(iso())); if (S.plan || v < 1) return w; const n = [...w]; l.forEach((_, k) => { n[l[(v + k) % l.length]] = w[l[k]]; }); return n; };
// „Einstieg an Geräten, 3 Tage“: die Zahl folgt dem Plan, auch wenn Tage dazukommen oder wegfallen
const planTitel = p => p.name.replace(/, \d Tage?$/, () => { const n = p.week.filter(Boolean).length; return n ? `, ${n} ${n === 1 ? 'Tag' : 'Tage'}` : ''; });
const tDay = k => ({ id: k, name: DAYS[k][0], color: DAYS[k][1], ex: unpack(k), ...DAYS[k][3] }), tWeek = s => abHeute(s[2]).map(k => k ? tDay(k) : null), tName = s => s[0].replace(/, \d Tage$/, ''), tLen = s => s[2].filter(Boolean).length;
const tKind = s => s[2].some(k => k && DAYS[k][3]) ? 'Kraft und Fitness' : 'Nur Kraft';
let tDays = 0;
const ownPlans = () => Object.values(S.saved?.plans || {});
const splitList = () => {
  tDays ||= Math.min(6, Math.max(2, S.plan?.week.filter(Boolean).length || 3)); const own = ownPlans();
  return `${own.length ? `<h2 class="lh">Deine Pläne</h2><ul class="cards">${own.map(p => `<li>${planCard(p.name, '', p.week.map(w => p.days.find(d => d.id === w)), `data-a="load" data-v="${esc(p.id)}"`)}<button class="ico" data-a="delplan" data-v="${esc(p.id)}" aria-label="${esc(p.name)} löschen">×</button></li>`).join('')}</ul><h2 class="lh">Vorlagen</h2>` : ''}<p class="fl">Wie viele Tage pro Woche?</p><div class="tdays" role="group" aria-label="Tage pro Woche">${[2, 3, 4, 5, 6].map(n => `<button data-a="tdays" data-v="${n}" aria-pressed="${n === tDays}">${n}</button>`).join('')}</div>
<ul class="cards">${SPLITS.map((s, i) => tLen(s) === tDays ? `<li>${planCard(tName(s), tKind(s), tWeek(s), `data-a="tpl" data-v="${i}"`)}</li>` : '').join('')}</ul><button class="btn two wide own" data-a="sheet" data-v="planname" data-x="new">Eigenen Plan erstellen</button>`;
};

// ---------- Bestleistungen, Serie, Meilensteine ----------
// Vergleicht eine Übung mit allen früheren Trainings: gehaltene Zeit oder Strecke, geschätztes Maximalgewicht oder, ganz ohne Gewicht, Wiederholungen
function record(e, sets, before = Infinity) {
  const old = history().filter(w => !w.kind && w.start < before).flatMap(w => w.ex.filter(x => x.n === e.n && (x.u || '') === (e.u || '')).flatMap(x => x.sets));
  if (!old.length || !sets.length) return null;
  const val = !e.u && [...old, ...sets].some(s => s.kg) ? e1 : s => s.r, top = sets.reduce((a, s) => val(s) > val(a) ? s : a);
  return val(top) > Math.max(...old.map(val)) + .01 ? top : null;
}
// Abstand zum nächsten Gewicht: unter 10 kg 1, sonst 2,5. Wer 12, 14 oder 18 kg eingetragen hat, trainiert mit Kurzhanteln in 2-kg-Schritten.
const stufe = (n, kg) => kg < 10 ? 1 : !EXBY[n]?.b && kg <= 50 && kg % 2 === 0 && kg % 2.5 ? 2 : !EXBY[n]?.b && kg <= 50 && kg % 2 === 0 && history().some(w => !w.kind && w.ex.some(e => e.n === n && !e.u && e.sets.some(s => s.kg >= 10 && s.kg % 2 === 0 && s.kg % 2.5))) ? 2 : 2.5;
// Mehr Gewicht vorschlagen: zweimal hintereinander mit demselben Gewicht drei Sätze (oder alle, wenn weniger geplant sind) und jedes Mal genug Wiederholungen
function mehrKg(n, dayId, ziel) {
  if (n === 'Klimmzüge mit Unterstützung') return null; // hier hilft das Gewicht mit
  const p = byId(dayId)?.ex.find(e => e.n === n), r = ziel || p?.r || EXBY[n]?.r || '', need = Math.min(3, Math.round(num(p?.s)) || 3), min = parseInt(r) || 1; if (unit(r)) return null;
  const z = history().filter(w => !w.kind).map(w => w.ex.find(e => e.n === n)).filter(Boolean).slice(0, 2).map(e => { const kg = e.u ? 0 : Math.max(...e.sets.map(s => s.kg)), t = e.sets.filter(s => s.kg === kg); return kg > 0 && t.length >= need && t.every(s => s.r >= min) ? { kg, r: Math.min(...t.map(s => s.r)) } : 0; });
  if (z.length < 2 || !z[0] || z[0].kg !== z[1].kg) return null;
  // Beide Male weit über dem Ziel: so viel mehr, dass es danach wieder für die geplanten Wiederholungen reicht, höchstens ein Fünftel
  const kg = z[0].kg, st = stufe(n, kg), std = kg + (kg >= 80 && !EXBY[n]?.b ? 5 : st), max = parseInt(r.split(/[–-]/)[1]) || min, w = Math.min(z[0].r, z[1].r, 20);
  const neu = w < max + 3 ? std : Math.max(std, kg + Math.floor((Math.min(kg * (1 + w / 30) / (1 + (min + 1) / 30), kg * 1.2) - kg) / st + 1e-9) * st);
  return { kg, neu, leicht: neu > std };
}
// Übungen ohne Gewicht: zweimal hintereinander in allen Sätzen das obere Ende geschafft
function zuLeicht(n, dayId, ziel) {
  const p = byId(dayId)?.ex.find(e => e.n === n), r = ziel || p?.r || EXBY[n]?.r || ''; if (unit(r)) return false;
  const min = parseInt(r) || 0, max = parseInt(r.split(/[–-]/)[1]) || min, need = Math.min(3, Math.round(num(p?.s)) || 3); if (!max) return false;
  const z = history().filter(w => !w.kind).map(w => w.ex.find(e => e.n === n)).filter(Boolean).slice(0, 2);
  return z.length > 1 && z.every(e => !e.u && e.sets.length >= need && e.sets.every(s => !s.kg && s.r >= max));
}
const monday = s => shift(s, -wd(s)), // Wer mitten in der Woche anfängt (settings.ab), für den zählen in dieser Woche nur die Trainingstage ab dann
  abTag = m => S.settings.ab > m && monday(S.settings.ab) === m ? wd(S.settings.ab) : 0, offen = () => wo()?.week.filter((x, i) => x && i >= abTag(monday(iso()))).length || 0, voll = () => S.plan?.week.filter(Boolean).length || 0,
  soll = () => Math.max(1, offen()), frei1 = () => voll() > 0 && !offen(), wochen = n => `${n} ${n === 1 ? 'Woche' : 'Wochen'}`;
const freiTxt = () => leer() ? 'Diese Woche hast du frei' : 'Dein Plan startet nächste Woche';
// Zusätzlich (x: 1) ist ein Training an einem freien Tag oder das zweite an einem Trainingstag. Es zählt nicht zu den geplanten Einheiten.
// Verpasstes nachgeholt: vor diesem Tag war diese Woche mehr geplant als gemacht. Das zählt für die Serie, auch an einem freien Tag.
const nachholen = w => { const m = monday(w.date); return wo(m).week.slice(0, wd(w.date)).filter((x, i) => x && i >= abTag(m)).length > Object.values(S.workouts).filter(o => !o.x && o.start !== w.start && monday(o.date) === m && o.date <= w.date).length; };
// Extra-Sport neben dem Plan, z. B. morgens Schwimmen an einem Krafttag. Das geplante Training bleibt dann für heute offen.
const mobZu = w => w.kind === 'mobil' && imPlan(w) && planned(w.date).id !== w.dayId;
const neben = (w, p) => !!p && !!w.kind && !byId(w.dayId) && !(w.kind === p.kind && (w.kind !== 'sport' || w.sport === p.sport));
const extra = w => mobZu(w) ? 1 : wo(monday(w.date))?.week.some(Boolean) && !nachholen(w) && (!wo(monday(w.date)).week[wd(w.date)] || Object.values(S.workouts).some(o => o.date === w.date && o.start !== w.start && !o.x && (o.x === 0 || o.start < w.start))) ? 1 : 0;
// Trainings dieser Woche aus älteren Versionen einmalig einordnen
function sortWeek() {
  // Früher wurde „2.300“ als 2,3 gespeichert
  const kc = num(S.settings.kcal); if (kc && kc < 10) put('main', 'settings', { ...S.settings, kcal: Math.round(kc * 1000) });
  const l = Object.entries(S.workouts).filter(([, w]) => w.x === undefined && monday(w.date) === monday(iso())).sort((a, b) => a[1].start - b[1].start);
  l.forEach(([id, w]) => { S.workouts[id] = { ...w, x: extra(w) }; }); if (l.length) persist();
  notePlan();
}
// Merkt sich je Woche, welche Wochentage Trainingstage waren (z. B. „1101010“), damit der Kalender alte Wochen richtig zeigt. Gespeichert wird nur bei einer Änderung.
const bits = q => q.week.map(x => x ? 1 : 0).join('');
const planBits = m => { if (eigen(m)) return bits(wo(m)); const t = S.settings.tage || {}, k = Object.keys(t).filter(x => x <= m).sort().at(-1); return k ? t[k] : ''; };
function notePlan() {
  if (!S.plan) return; const m = monday(iso()), t = { ...S.settings.tage }, w = { ...S.settings.weeks }, b = bits(wo(m)), alt = k => { const l = Object.keys(t).filter(x => x <= k).sort().at(-1); return l ? t[l] : ''; }, o = JSON.stringify([t, w]);
  if (alt(m) !== b) t[m] = b; if (eigen(m)) { const n = shift(m, 7); t[n] = bits(wo(n)); }   // nach einer abweichenden Woche gilt wieder die nächste
  if (leer(m)) w[m] = 0; else if (w[m] === 0) delete w[m];   // 0: bewusst freie Woche, sie unterbricht die Serie nicht
  if (JSON.stringify([t, w]) !== o) put('main', 'settings', { ...S.settings, tage: t, ...(Object.keys(w).length || S.settings.weeks ? { weeks: w } : {}) });
}
// ---------- Monatskalender ----------
let cal = { m: '', d: '' };
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4L18 8"/></svg>';
function calendar() {
  const t = iso(), now = monday(t), month = cal.m || t.slice(0, 7), first = month + '-01', next = shift(first, 32).slice(0, 8) + '01', st = streak(), wk = Object.fromEntries(st.list.map(x => [x.m, x]));
  const used = [...Object.values(S.workouts).map(w => w.date), ...Object.keys(S.food), ...Object.keys(S.weights)].sort()[0] || t, by = {}; history().forEach(w => (by[w.date] ||= []).push(w));
  // geplant laut heutigem Plan, für frühere Wochen laut damaligem Plan. '' = unbekannt, dann wird der Tag nicht bewertet
  const bit = d => monday(d) >= now ? (S.plan ? (wo(monday(d)).week[wd(d)] ? '1' : '0') : '') : planBits(monday(d))[wd(d)] || '';
  // Nur zwei Ergebnisse: geschafft (trainiert, geplante Pause oder in derselben Woche nachgeholt) oder nicht geschafft
  const state = d => by[d] ? 'train' : d > t || d < used || d < (S.settings.ab || '') || !bit(d) ? '' : bit(d) === '0' ? 'pause' : d === t ? '' : wk[monday(d)]?.ok ? 'later' : 'miss';
  const good = s => s === 'train' || s === 'pause' || s === 'later', TXT = { pause: 'Geplante Pause, zählt als geschafft', later: 'Training in dieser Woche nachgeholt', miss: 'Training nicht gemacht' };
  let h = '<i></i>'.repeat(wd(first)), nd = 0, nt = 0;
  for (let d = first; d < next; d = shift(d, 1)) {
    const s = state(d), g = good(s); if (g) nd++; if (s === 'train') nt++;
    h += `<button class="cd ${g ? 'good' : s} ${d === t ? 'now' : ''}" data-a="calday" data-v="${d}" aria-pressed="${cal.d === d}" aria-label="${day(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}${g ? ': geschafft' : s === 'miss' ? ': nicht geschafft' : ''}"><b>${g ? TICK : +d.slice(8)}</b></button>`;
  }
  const d = cal.d && cal.d.startsWith(month) ? cal.d : '', kc = d ? sum(d, 'kcal') : 0, plan = d && d >= t ? tagD(d) : [];
  const oldest = used.slice(0, 7), nav = (v, off, l, p) => `<button class="ico" data-a="calnav" data-v="${v}" aria-label="${l}" ${off ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg></button>`;
  return `<div class="cal"><div class="row">${nav(shift(first, -1).slice(0, 7), month <= oldest, 'Vorheriger Monat', 'M15 5l-7 7 7 7')}<h3>${day(first).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</h3>${nav(next.slice(0, 7), month >= t.slice(0, 7), 'Nächster Monat', 'M9 5l7 7-7 7')}</div><div class="cg"><em>${WD.join('</em><em>')}</em>${h}</div>`
    + (d ? `<p class="cinfo"><b>${nice(d)}</b><br>${by[d] ? by[d].map(w => `${esc(w.name)}, ${w.min} ${w.min === 1 ? 'Minute' : 'Minuten'}`).join('<br>') : TXT[state(d)] || (plan.length ? `Geplant: ${esc(beide(plan))}` : d > t && S.plan ? 'Trainingsfrei' : 'Kein Training eingetragen')}${kc ? `<br>${fmt(kc)} kcal eingetragen` : ''}${d <= t ? `<br><button class="link" data-a="nach" data-v="${d}">Training nachtragen</button>` : ''}</p>` : `<p class="cinfo"><b>${nd} ${nd === 1 ? 'Tag' : 'Tage'} geschafft</b>, davon ${nt} mit Training</p>`) + '</div>';
}
// Eine Woche zählt, wenn alle geplanten Einheiten geschafft sind. Das Ziel wird je Woche gemerkt, ein neuer Plan ändert alte Wochen nicht.
function streak() {
  const n = {}; let plus = 0; const now = monday(iso());
  history().forEach(w => { const m = monday(w.date); if (w.x) { n[m] ||= 0; if (m === now && !imPlan(w)) plus++; } else n[m] = (n[m] || 0) + 1; });
  const first = Object.keys(n).sort()[0], frei = m => leer(m) || S.settings.weeks?.[m] === 0, ok = m => frei(m) || (n[m] || 0) >= (m !== now && (S.settings.weeks?.[m] || planBits(m).replaceAll('0', '').length) || soll()), list = [];
  for (let m = first; m && m <= now; m = shift(m, 7)) list.push({ m, n: n[m] || 0, ok: ok(m), frei: frei(m) });
  let max = 0, run = 0, cur = 0; list.forEach(x => { run = x.frei ? run : x.ok ? run + 1 : 0; max = Math.max(max, run); if (x.ok || x.m !== now) cur = run; });
  return { cur, max, list, now: { n: n[now] || 0, plus, ok: ok(now) } };
}
function saveWork(w) {
  w.x = extra(w);
  // Kam vorher schon Extra-Sport dazu, zählt das geplante Training als geplant und der Sport als zusätzlich
  const p = planned(w.date), o = w.x && p && w.dayId === p.id && Object.entries(S.workouts).find(([, o]) => o.date === w.date && o.start !== w.start && !o.x && neben(o, p));
  // Ein Training von einem anderen Plantag vorgezogen: dann zählen beide als geplant
  if (!o && w.x && p && w.dayId === p.id && Object.values(S.workouts).some(o => o.date === w.date && o.start !== w.start && !o.x && byId(o.dayId) && o.kind !== w.kind && !imPlan(o))) w.x = 0;
  if (o) { w.x = 0; put('workouts', o[0], { ...o[1], x: 1 }); }
  put('workouts', String(w.start), w); sichBald(5000); const m = monday(iso());
  if (monday(w.date) === m && !leer() && S.settings.weeks?.[m] !== soll()) put('main', 'settings', { ...S.settings, weeks: { ...S.settings.weeks, [m]: soll() } });
}
// Jedes ganze Kilo in Richtung Ziel zählt einmal. Nach dem Zielgewicht ist Schluss.
function milestone(date, kg) {
  const g = num(S.settings.goal), all = weights(), rest = all.filter(w => w.date !== date), first = rest[0];
  if (!first || rest.at(-1).date > date) return null;
  const dir = g ? Math.sign(g - first.kg) : S.settings.goals?.includes('ab') ? -1 : 0; if (!dir) return null;
  const way = x => Math.max(0, Math.floor(dir * (x - first.kg) + 1e-6)), there = x => !!g && dir * (x - g) >= 0, old = all.map(w => w.kg);
  if (old.some(there)) return null;
  const n = way(kg), goal = there(kg); if (!goal && n <= Math.max(0, ...old.map(way))) return null;
  const diff = Math.abs(kg - first.kg);
  return { goal, big: goal || Math.floor(n / 5) > Math.floor(Math.max(0, ...old.map(way)) / 5), title: goal ? 'Ziel erreicht!' : `${n} kg geschafft!`, text: `Du wiegst jetzt ${fmt(kg, 1)} kg. Das sind ${fmt(diff, 1)} kg ${dir < 0 ? 'weniger' : 'mehr'} als am Anfang.`, more: goal ? 'Das hast du dir hart erarbeitet. Sei richtig stolz auf dich!' : g ? `Noch ${fmt(Math.abs(kg - g), 1)} kg bis zu deinem Ziel.` : 'Weiter so!' };
}
function confetti(n = 90) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  $('.conf')?.remove(); const c = document.createElement('canvas'), W = c.width = innerWidth, H = c.height = innerHeight, x = c.getContext('2d'); c.className = 'conf'; c.setAttribute('aria-hidden', 'true');
  (sheet.open ? sheet : gym.open ? gym : document.body).append(c);
  const P = [...Array(n)].map((_, i) => ({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .42, vx: (Math.random() - .5) * W * .032, vy: -Math.random() * H * .021 - H * .006, a: Math.random() * 6, s: 5 + Math.random() * 6, c: ['#b9f34a', '#2fdc7a', '#ffd84a', '#ff4f5e', '#4aa3ff', '#ffffff'][i % 6] }));
  let t0 = 0, last = 0;
  requestAnimationFrame(function draw(t) {
    t0 ||= last = t; const d = Math.min(3, (t - last) / 16.7), age = (t - t0) / 2600; last = t; if (age >= 1 || !c.isConnected) return c.remove();
    x.clearRect(0, 0, W, H); x.globalAlpha = Math.min(1, (1 - age) * 3);
    P.forEach(p => { p.vy += H * .00042 * d; p.vx *= .985 ** d; p.x += p.vx * d; p.y += p.vy * d; p.a += .13 * d; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.scale(1, Math.cos(p.a * 1.7)); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); x.restore(); });
    requestAnimationFrame(draw);
  });
}
// Erst nach dem Einblenden des Blattes, sonst sitzt das Konfetti schief
const party = n => setTimeout(() => sheet.open && confetti(n), 280);
function prBanner(e, s) {
  $('.prb')?.remove(); const b = document.createElement('div'); b.className = 'prb'; b.setAttribute('role', 'status');
  b.innerHTML = `${BOLT}<div><b>Neue Bestleistung!</b><span>${esc(e.n)}, ${setTxt(s, e.u)}</span></div>`; gym.append(b); setTimeout(() => b.remove(), 4200); confetti(70);
}
// Zusammenfassung nach dem Training
let sm = null;
const bestw = w => w.kind ? [] : w.ex.map(e => { const s = record(e, e.sets, w.start); return s && [e.n, setTxt(s, e.u)]; }).filter(Boolean);
const sumBest = pr => pr.length ? `<div class="prs"><h3>${pr.length === 1 ? 'Neue Bestleistung' : 'Neue Bestleistungen'}</h3><ul>${pr.map(([a, b]) => `<li><span>${esc(a)}</span><b>${b}</b></li>`).join('')}</ul></div>` : '';
function sumZahl(w) {
  const sets = w.ex.reduce((a, e) => a + e.sets.length, 0), kg = vol(w);
  const f = [[fmt(w.min), w.min === 1 ? 'Minute' : 'Minuten'], ...(w.kind === 'sport' ? [] : [[fmt(sets), w.home ? (sets === 1 ? 'Übung' : 'Übungen') : w.kind ? (sets === 1 ? 'Intervall' : 'Intervalle') : sets === 1 ? 'Satz' : 'Sätze']]), ...(kg ? [[fmt(kg), 'kg bewegt']] : []), ...(w.kcal ? [[fmt(w.kcal), 'kcal, etwa']] : [])];
  return `<div class="sums">${f.map(([a, b]) => `<div><span class="num">${a}</span><small>${b}</small></div>`).join('')}</div>`;
}
// Ein Tag aus „Diese Woche“: was gemacht wurde, sonst was geplant ist oder war
const tagKopf = (x, sub, ok) => `<div class="tgk"><i class="vk ${col(x.color)}">${kIcon(x)}</i><div><h3>${esc(x.name)}</h3><small>${sub}</small></div>${ok ? CHECK : ''}</div>`;
function tagBlatt(d) {
  const t = iso(), m = monday(d), i = wd(d), l = history().filter(x => x.date === d).sort((a, b) => a.start - b.start), gilt = S.plan && (m !== monday(t) || i >= abTag(m)), pl = gilt ? tagPl(i, m) : [], offn = gilt ? offenVon(i, l, m) : [];
  let h = head(day(d).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }));
  for (const w of l) h += tagKopf(w, `Geschafft${w.x && !pl.some(p => p.id === w.dayId) ? ', zusätzlich' : ''}`, 1) + sumZahl(w) + sumBest(bestw(w))
    + (w.kind === 'sport' ? `<p class="suml">${esc(w.sport)}, ${(EFF[w.eff]?.[0] || 'Mittel').toLowerCase()}</p>` : `<ul class="lk">${w.ex.map(e => `<li>${exIcon(e.n)}<span>${esc(e.n)}<small>${w.kind ? (w.home ? '' : rnd(e.sets.length) + ' je ') + e.sets[0].r + ' Sekunden' : e.sets.map(s => setTxt(s, e.u)).join(', ')}</small></span></li>`).join('')}</ul>`);
  for (const p of offn) {
    const haupt = p === hauptVon(pl), nach = haupt && d < t && !fehlt().some(x => x[1] === i);
    h += tagKopf(p, d < t ? (nach ? 'In dieser Woche nachgeholt' : 'Nicht gemacht') : d === t ? 'Heute geplant' : 'Geplant') + `<p class="suml">${p.kind ? about(p) : daySub(p)}</p>`
      + (p.kind === 'sport' ? '' : `<ul class="lk">${p.ex.map(e => `<li>${exIcon(e.n)}<span>${esc(e.n)}${p.kind ? '' : `<small>${zielTxt(e)}</small>`}</span></li>`).join('')}</ul>`)
      + (d === t && !act ? `<button class="btn wide" data-a="start" data-v="${esc(p.id)}">${p.kind === 'sport' ? 'Als erledigt eintragen' : 'Training starten'}</button>` : d < t && haupt && !nach && !act && !planned(t) && !history().some(x => x.date === t) ? `<button class="btn wide" data-a="start" data-v="${esc(p.id)}">Heute nachholen</button>` : '')
      + (d < t && nachFrei() ? `<button class="btn two wide" data-a="nstart" data-v="${esc(p.id)}" data-x="${d}">Doch gemacht? Nachtragen</button>` : '');
  }
  if (!offn.length && !l.length) h += `<p class="suml">${d < t ? (gilt && !pl.length ? 'Pause, an dem Tag war kein Training geplant.' : 'Kein Training eingetragen.') : S.plan ? 'Pause. Erhol dich gut!' : 'Kein Training geplant.'}</p>`;
  return h + (d <= t && nachFrei() && (d < t ? !offn.length : l.length) ? `<button class="btn two wide" data-a="nach" data-v="${d}">Training nachtragen</button>` : '') + (d >= t && !l.length && S.plan ? `<button class="btn two wide" data-a="sheet" data-v="weekday" data-x="${i}">Plan für ${WDL[i]} ändern</button>` : '');
}
function summary(w, undo) {
  const last = history().find(x => x.start < w.start && x.dayId === w.dayId && x.name === w.name && !x.kind === !w.kind), st = streak(), today = monday(w.date) === monday(iso());
  const pr = bestw(w), more = last && !w.kind ? vol(w) - vol(last) : 0;
  const up = w.kind ? [] : w.ex.map(e => { const m = !e.u && mehrKg(e.n, w.dayId); return m && [e.n, fmt(m.neu, 2) + ' kg']; }).filter(Boolean);
  sm = { w, undo, up, pr, more, st, today, hit: today && !w.x && st.now.ok && st.now.n === soll() && !frei1() }; openSheet('sum'); if (pr.length || sm.hit) party(pr.length && sm.hit ? 140 : 90);
}

// Tage seit einem Training, ohne Training 0
const ruhe = w => w ? Math.round((day(iso()) - day(w.date)) / 864e5) : 0;
// Was als Nächstes im Plan steht, ab morgen
const weiter = () => { for (let i = 1; i < 8; i++) { const l = tagD(shift(iso(), i)); if (l.length) return `${history().length ? 'Weiter' : 'Los'} geht es ${i === 1 ? 'morgen' : 'am ' + WDL[wd(shift(iso(), i))]} mit ${beide(l)}.`; } return ''; };
// Die geplanten Trainings dieser Woche bis gestern, die noch fehlen: [Kennung, Wochentag]
function fehlt() {
  const t = iso(), m = monday(t), l = wo().week.slice(0, wd(t)).map((_, i) => [hauptVon(tagPl(i))?.id, i]).filter(([id, i]) => id && i >= abTag(m)), w = Object.values(S.workouts).filter(o => !o.x && o.date >= m && o.date <= t && !(o.date === t && tagPl(wd(t)).some(p => p.id === o.dayId))); // was heute geplant war, holt nichts nach
  if (l.length <= w.length) return []; const weg = f => { const k = l.findIndex(f); if (k >= 0) l.splice(k, 1); return k >= 0; }; // erst die Trainings am richtigen Tag abziehen, dann die nachgeholten
  w.filter(o => !weg(([, i]) => i === wd(o.date) && tagPl(i).some(p => p.id === o.dayId))).forEach(o => weg(([id]) => id === o.dayId));
  return l;
}
// An einem freien Tag: das erste davon
const verpasst = () => { const x = fehlt()[0]; return x ? { p: byId(x[0]), tag: x[1] === wd(iso()) - 1 ? 'gestern' : 'am ' + WDL[x[1]] } : null; };

// ---------- Begrüßung ----------
// Ziele beim Start, das Bild dazu ist film/ziel-<Kürzel>-<Figur>.webp
const GOALS = { ab: 'Abnehmen', mu: 'Muskeln aufbauen', fit: 'Fitter werden', mob: 'Beweglicher werden', ges: 'Gesund bleiben' };
function hello(offn, done, schon, aus) {
  const p = offn[0], zwei = offn.length > 1;
  const t = iso(), soll = wo()?.week.filter(Boolean).length || 0, ws = weights(), diff = ws.length > 1 ? ws.at(-1).kg - ws[0].kg : 0;
  const st = streak(), wk = st.now.n, n = S.settings.name, any = a => a[Math.round(day(t) / 864e5) % a.length];
  const txt = act ? (act.nach ? 'Dein Nachtrag ist noch nicht gespeichert.' : 'Dein Training läuft noch. Bring es zu Ende!') : done && tagPl(wd(t)).length > 1 ? `${beide(tagPl(wd(t)))} sind geschafft. Stark!` : done ? any([`${done.name} ist geschafft. Stark!`, 'Für heute erledigt. Sei stolz auf dich!', `${done.name} ist abgehakt. Gut gemacht!`])
    : ruhe(history()[0]) >= 10 ? `Schön, dass du wieder da bist! ${p ? 'Fang heute ganz entspannt an.' : 'Jetzt geht es in Ruhe weiter.'}` : aus ? `Nicht schlimm, dass es ${aus.tag} nicht geklappt hat.` : !S.plan ? 'Such dir einen Plan aus, dann kann es losgehen.' : schon ? `${schon.name} ist geschafft. Jetzt ${zwei ? 'warten' : 'wartet'} noch ${beide(offn)} auf dich.` : zwei ? `Heute sind ${beide(offn)} dran. Womit fängst du an?` : p ? any([`Heute ist ${p.name} dran. Du schaffst das!`, `${p.name} wartet auf dich. Los geht’s!`, `Bereit für ${p.name}? Der erste Schritt ist der schwerste.`, `Jede Einheit zählt. Heute: ${p.name}.`])
    : !history().length ? 'Schön, dass du da bist!' : any(['Heute ist Pause. Erholung macht dich stärker.', 'Ruhetag. Den hast du dir verdient.', 'Heute darf dein Körper auftanken.']);
  const tags = [!S.plan && wk ? `${wk} ${wk === 1 ? 'Einheit' : 'Einheiten'} diese Woche` : '', st.cur ? `Serie: ${wochen(st.cur)}` : '', S.settings.goals?.includes('ab') && diff <= -.5 ? `${fmt(-diff, 1)} kg leichter als am Anfang` : ''].filter(Boolean);
  return `<section class="hello"><p class="hd">${day(t).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</p><div class="hi1"><div><h1>Hallo${n ? ' ' + esc(n) : ''}!</h1></div>${BOLT}</div><p class="ht1">${esc(txt)}</p>${tags.length ? `<div class="tags">${tags.map(x => `<span>${x}</span>`).join('')}</div>` : ''}</section>`;
}

// ---------- Einstieg beim ersten Start ----------
let onb = null, sexT;
const needOnb = () => S.live && !S.mem && !act && !S.settings.onb;
const newOnb = () => ({ i: 0, st: S.plan ? ['name', 'sex', 'goal', ...(S.settings.kcal ? [] : ['body', 'kcal'])] : ['name', 'sex', 'goal', 'days', 'body', 'kcal', 'plan'], sex: S.settings.sex || '', name: S.settings.name || '', goals: [...(S.settings.goals || [])], days: 3, exp: 0, ort: 0, kcal: 0 });
// ---------- Kalorienrechner, beim Start und unter „Ziele einstellen“ ----------
// Grundumsatz nach Mifflin-St Jeor, mal Alltag, dazu ein kleiner Aufschlag je Trainingstag. Abnehmen: höchstens 20 % oder 500 kcal weniger und nie unter den Grundumsatz. Zunehmen: höchstens 10 % oder 300 kcal mehr.
// Unter 18 und bei einem Ziel im Untergewicht wird nichts zum Abnehmen empfohlen.
const AKT = [['Ich sitze viel', 1.4], ['Mal so, mal so', 1.55], ['Ich bin viel auf den Beinen', 1.75]];
let kr = null;
const krNeu = () => ({ kg: inp(weights().at(-1)?.kg), cm: inp(S.settings.cm), alter: S.settings.geb ? String(new Date().getFullYear() - S.settings.geb) : '', ziel: inp(S.settings.goal), akt: AKT[S.settings.akt] ? S.settings.akt : 0, v: 0, erg: null });
const krLies = () => { if ($('#o-kg')) for (const k of ['kg', 'cm', 'alter', 'ziel']) kr[k] = $('#o-' + k).value.trim(); };
const krCm = () => { const c = num(kr.cm); return Math.round(c > 0 && c < 3 ? c * 100 : c); };
const krIn = (v, a, b) => v >= a && v <= b;
const krWerte = () => ({ kg: krIn(num(kr.kg), 30, 300) ? num(kr.kg) : 0, cm: krIn(krCm(), 120, 230) ? krCm() : 0, alter: krIn(num(kr.alter), 10, 100) ? Math.floor(num(kr.alter)) : 0, ziel: krIn(num(kr.ziel), 30, 300) ? num(kr.ziel) : 0 });
const krFehler = () => { const w = krWerte(); return kr.kg && !w.kg ? 'Das Gewicht passt nicht. Trag es in kg ein, zum Beispiel 75.' : kr.cm && !w.cm ? 'Die Größe passt nicht. Trag sie in cm ein, zum Beispiel 175.' : kr.alter && !w.alter ? 'Das Alter passt nicht. Trag es in Jahren ein.' : kr.ziel && !w.ziel ? 'Das Wunschgewicht passt nicht. Trag es in kg ein.' : ''; };
function krRechne() {
  const { kg, cm, alter, ziel } = krWerte(), sex = (onb ? onb.sex : S.settings.sex) || 'd', goals = (onb ? onb.goals : S.settings.goals) || [], tage = onb && !S.plan ? onb.days : S.plan?.week.filter(Boolean).length || 0;
  if (!kg || !cm || !alter || alter < 18) return kr.erg = null;
  const grund = 10 * kg + 6.25 * cm - 5 * alter + ({ m: 5, w: -161 }[sex] ?? -78), tag = grund * (AKT[kr.akt][1] + .03 * Math.min(6, tage));
  let dir = ziel ? (ziel < kg - 1 ? -1 : ziel > kg + 1 ? 1 : 0) : goals.includes('ab') ? -1 : goals.includes('mu') ? 1 : 0; const tief = dir < 0 && (ziel || kg) / (cm / 100) ** 2 < 18.5; if (tief) dir = 0;
  const min = Math.ceil(Math.max(grund, { m: 1500, w: 1200 }[sex] || 1350) / 50) * 50; kr.v = Math.max(min, Math.round((dir < 0 ? tag - Math.min(500, tag * .2) : dir > 0 ? tag + Math.min(300, tag * .1) : tag) / 50) * 50);
  return kr.erg = { tag, min: tief ? kr.v : min, max: Math.round(tag / 50) * 50 + 800, tief, kg, ziel };
}
const krForm = () => `<div class="g2">${field('o-kg', 'Gewicht in kg', kr.kg)}${field('o-cm', 'Größe in cm', kr.cm)}</div><div class="g2">${field('o-alter', 'Alter', kr.alter, 'inputmode="numeric" maxlength="3"')}${field('o-ziel', 'Wunschgewicht in kg', kr.ziel)}</div><p class="krl">Wie sieht dein Alltag aus?</p><div class="ogo krakt" role="group" aria-label="Alltag">${AKT.map(([t], i) => `<button type="button" class="rw" data-a="krakt" data-v="${i}" aria-pressed="${kr.akt === i}"><span>${t}</span><i></i></button>`).join('')}</div>`;
function krBox() {
  const e = kr.erg, w = (kr.v - e.tag) * 7 / 7700, r = Math.abs(w) < .08 ? 0 : w, n = r && e.ziel && Math.sign(e.ziel - e.kg) === Math.sign(r) ? Math.abs(e.ziel - e.kg) / Math.abs(r) * 1.15 : 0, d = new Date(Date.now() + n * 6048e5), m0 = macPct(), m = m0.own ? m0 : autoPct(kr.v, e.kg, krWerte().cm, e.ziel);
  return `<div class="krz"><button type="button" data-a="krplus" data-v="-50" aria-label="50 Kalorien weniger" ${kr.v <= e.min ? 'disabled' : ''}>−</button><p role="status"><b class="num">${fmt(kr.v)}</b><small>kcal am Tag</small></p><button type="button" data-a="krplus" data-v="50" aria-label="50 Kalorien mehr" ${kr.v >= e.max ? 'disabled' : ''}>+</button></div>
<p class="krs">${e.tief && !r ? `${e.ziel && e.ziel < e.kg ? 'Dein Wunschgewicht liegt unter dem gesunden Bereich.' : 'Mit weniger kämst du unter ein gesundes Gewicht.'} Deshalb empfehle ich dir, dein Gewicht zu halten.` : r ? `So nimmst du etwa ${fmt(Math.max(.1, Math.abs(r)), 1)} kg pro Woche ${r < 0 ? 'ab' : 'zu'}.` : 'So hältst du dein Gewicht.'}${n && n < 105 ? ` Dein Wunschgewicht erreichst du damit ungefähr im ${d.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}.` : ''}</p>
<div class="krm">${MK.map(k => `<p><b class="num">${fmt(gramm(k, m[k], kr.v))} g</b><small>${MAC[k][0]}</small></p>`).join('')}</div>`;
}
const krSatz = () => `Dein Körper verbraucht etwa ${fmt(Math.round(kr.erg.tag / 50) * 50)} kcal am Tag.${kr.erg.tief ? '' : ' Das passt zu deinem Ziel:'}`;
const krHinweis = '<p class="rwt">Das ist ein Richtwert. In der Schwangerschaft oder bei einer Erkrankung frag bitte ärztlich nach.</p>';
// Angaben, die in die Einstellungen gehören. Statt des Alters wird das Geburtsjahr gemerkt, damit es mitwächst.
const krSet = () => { const w = krWerte(); return { ...(w.cm ? { cm: w.cm } : {}), ...(w.alter ? { geb: new Date().getFullYear() - w.alter } : {}), ...(w.cm || w.alter ? { akt: kr.akt } : {}) }; };
const krKg = () => { const { kg } = krWerte(); if (kg && kg !== weights().at(-1)?.kg) put('weights', iso(), { date: iso(), kg }); };
// Pläne nach Tagen, Zielen und Erfahrung sortieren
function suggest(o = onb, weiter) {
  return SPLITS.map((s, i) => {
    const d = s[2].filter(Boolean), n = d.length, mix = d.some(k => DAYS[k][3]), full = d.some(k => k.startsWith('full')), g = o.goals, leicht = /^(Einstieg|Zuhause starten)/.test(s[0]); let p = -9 * Math.abs(n - o.days);
    if (mix) p += (g.includes('fit') ? 3 : 0) + (g.includes('mob') ? 3 : 0) + (g.includes('ges') ? 2 : 0) + (g.includes('ab') ? 1 : 0) - (g.length && g.every(x => x === 'mu') ? 3 : 0); else p += g.includes('mu') ? 2 : 0;
    p += leicht ? [5, -4, -12][o.exp] : (full ? [3, 1, -1] : [-3, 0, 2])[o.exp] - (o.exp ? 0 : 16); return { i, p, s };
  }).filter(x => /hause/i.test(x.s[0]) === !!o.ort && !(weiter && /^(Einstieg|Zuhause starten)/.test(x.s[0]))).sort((a, b) => b.p - a.p || tLen(a.s) - tLen(b.s)).slice(0, weiter ? 99 : 3);
}
// Offene Änderungen im Einstellungsfenster, gelten erst mit „Speichern“
let es = { name: '', sex: 'm', rest: 120 };
// Wer die Übungen vormacht: beim Start gefragt, später in den Einstellungen zu ändern
const FIGUR = [['w', 'Frau'], ['m', 'Mann'], ['d', 'Divers']];
const FBILD = { w: 'w2', m: 'm2', d: 'd3' };   // Endung der Standbilder. Bei neuen Bildern neue Endung, weil film/ dauerhaft auf dem Handy bleibt
const sexTiles = (sel, a) => `<div class="sexw" role="group" aria-label="Körper">${FIGUR.map(([k, t]) => `<button type="button" data-a="${a}" data-v="${k}" aria-pressed="${sel === k}"><img src="film/stand-${FBILD[k]}.webp" width="380" height="1040" alt=""><b>${t}</b></button>`).join('')}</div>`;
const OB = {
  sex: () => `<h1>Welcher Körper passt zu dir?</h1><p class="ot">So siehst du alle Übungen. Du kannst das jederzeit ändern.</p>${sexTiles(onb.sex, 'osex')}`,
  name: () => `${BOLT}<h1 class="slo"><span>Trainieren.</span> <span>Stärker werden.</span> <span>Dranbleiben.</span></h1><p class="ot slu">Alles in einer App.</p><form data-f="onb"><label for="o-name">Wie heißt du?</label><input id="o-name" value="${esc(onb.name)}" placeholder="Dein Vorname" autocomplete="given-name" autocapitalize="words" maxlength="30" enterkeyhint="next"><button class="btn wide">Weiter</button></form>${S.plan ? '' : '<button class="link obk" data-a="sheet" data-v="zurueck">Ich nutze die App schon</button>'}<input id="file" type="file" accept=".json,application/json" hidden>`,
  goal: () => `<h1>Was möchtest du erreichen${onb.name ? ', ' + esc(onb.name) : ''}?</h1><p class="ot">Du kannst mehrere Ziele antippen.</p><div class="ogo">${Object.entries(GOALS).map(([k, g]) => `<button class="rw" data-a="ogoal" data-v="${k}" aria-pressed="${onb.goals.includes(k)}"><img class="exi" src="film/ziel-${k}-${onb.sex || 'm'}.webp" width="240" height="240" alt=""><span>${g}</span><i></i></button>`).join('')}</div><button class="btn wide" data-a="onext" ${onb.goals.length ? '' : 'disabled'}>${onb.i < onb.st.length - 1 ? 'Weiter' : 'Fertig'}</button>`,
  days: () => `<h1>Wie willst du trainieren?</h1><div class="oort" role="group" aria-label="Ort">${[['Im Studio', 'Mit Geräten'], ['Zu Hause', 'Ohne Geräte']].map(([t, x], k) => `<button data-a="oset" data-v="ort" data-x="${k}" aria-pressed="${onb.ort === k}"><b>${t}</b><small>${x}</small></button>`).join('')}</div><h2>Wie oft pro Woche?</h2><p class="ot">Lieber realistisch als perfekt. Du kannst es jederzeit ändern.</p><div class="onum" role="group" aria-label="Tage pro Woche">${[2, 3, 4, 5, 6].map(n => `<button data-a="oset" data-v="days" data-x="${n}" aria-pressed="${onb.days === n}">${n}</button>`).join('')}</div><h2>Wie viel Erfahrung hast du?</h2><div class="ogo">${[['Ich fange gerade an'], ['Ich trainiere ab und zu'], ['Ich bin schon lange dabei']].map(([t], k) => `<button class="rw" data-a="oset" data-v="exp" data-x="${k}" aria-pressed="${onb.exp === k}"><span>${t}</span><i></i></button>`).join('')}</div><button class="btn wide" data-a="onext">Weiter</button>`,
  body: () => `<h1>Erzähl mir kurz von dir</h1><p class="ot">Daraus berechne ich, wie viel du am Tag essen kannst. Alles ist freiwillig und bleibt auf deinem Handy.</p><form data-f="onb">${krForm()}<button class="btn wide">Weiter</button></form>`,
  kcal: () => `<h1>Das empfehle ich dir</h1><p class="ot">${krSatz()}</p><div id="krb">${krBox()}</div><button class="btn wide" data-a="krok">Übernehmen</button><button class="link obk" data-a="krohne">Ohne Kalorienziel weiter</button>${krHinweis}`,
  plan: () => { const l = suggest(); return `<h1>${onb.name ? esc(onb.name) + ', das' : 'Das'} passt zu dir</h1><p class="ot">Tippe einen Plan an, um ihn dir anzusehen.</p><div class="cards">${l.map(({ s, i }, k) => planCard(tName(s), `${tLen(s)} Tage`, tWeek(s), `data-a="tpl" data-v="${i}"`, k ? '' : '<em>Empfohlen</em>')).join('')}</div><button class="btn two wide" data-a="oall">Alle Pläne ansehen</button><button class="link obk" data-a="oown">Eigenen Plan erstellen</button>`; }
};
function onbView() {
  if (!onb) { onb = newOnb(); kr = krNeu(); } const k = onb.st[onb.i];
  return `<section class="onb"><div class="row obar">${onb.i ? '<button class="ico" data-a="oback" aria-label="Zurück"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' : '<span class="ico"></span>'}<div class="odots" role="img" aria-label="Schritt ${onb.i + 1} von ${onb.st.length}">${onb.st.map((_, i) => `<i class="${i <= onb.i ? 'on' : ''}"></i>`).join('')}</div><button class="link" data-a="oskip">Später</button></div>${OB[k]()}</section>`;
}
// Angaben sichern, vor der Planauswahl oder am Ende
function saveOnb(o) {
  const { ziel } = krWerte();
  put('main', 'settings', { ...S.settings, name: o.name, goals: o.goals, ...(o.sex ? { sex: o.sex } : {}), ...(ziel ? { goal: ziel } : {}), ...krSet(), ...(o.kcal ? { kcal: o.kcal } : {}), onb: 1 }); krKg();
}

const VIS = 7; // so viele Trainings sind im Verlauf sofort zu sehen
// Übungen mit Kraftverlauf, zuletzt trainierte zuerst
const liftNamen = () => [...new Set(history().filter(x => !x.kind).flatMap(w => w.ex.map(e => e.n)))];
const V = {
  heute() {
    const t = iso(), heut = history().filter(w => w.date === t), pl = tagPl(wd(t)), offn = offenVon(wd(t), heut), p = offn[0], schon = p && heut.length ? heut[0] : null, done = p ? null : heut[0], aus = S.plan && !pl.length && !done && !act ? verpasst() : null;
    let h;
    h = hello(offn, done, schon, aus);
    if (!S.plan) h += `<section class="sec"><h2>Welcher Plan passt zu dir?</h2>${splitList()}</section>`;
    else if (!S.plan.days.length && !act) h += heutKarte(eine('g', exIcon('Hampelmann'), 'Dein Plan', planTitel(S.plan), 'Leg jetzt deinen ersten Trainingstag an.', 'data-a="edit" data-v=""', 'Trainingstag anlegen'));
    else h += heutKarte(...heutTeile(offn, heut, pl, aus)) + wocheHome();
    return h + planHint() + kcalHome(t) + crewHome() + (planNeu() || ruheKarte === t ? '' : wiegeHint() || backupHint());
  },
  plan() {
    if (!S.plan) return `<div class="top"><h1>Plan wählen</h1></div><section class="sec">${splitList()}</section>`;
    return `<div class="top"><h1>${esc(planTitel(S.plan))}</h1><button class="link" data-a="sheet" data-v="splits">Plan wechseln</button> <button class="link" data-a="sheet" data-v="planname" data-x="rename">Umbenennen</button></div>
${S.plan.days.length ? '' : '<section class="sec"><p class="empty">Dein Plan ist noch leer. Leg einen Trainingstag an und wähle dabei gleich die Wochentage.</p><button class="btn wide" style="margin-top:14px" data-a="edit" data-v="">Trainingstag anlegen</button></section>'}${!S.plan.days.length ? '' : `<section class="sec"><div class="row"><h2>Deine Woche</h2><button class="link" data-a="sheet" data-v="cal">In den Kalender</button></div>${wochePlan()}</section>
<section class="sec"><h2>Trainingstage</h2>${S.plan.days.map(d => `<details class="day ${col(d.color)}"><summary>${kIcon(d)}<span class="t"><b>${esc(d.name)}</b><small>${tagTxt(d)}</small></span></summary><div class="dayi">${d.kind ? `<p>${about(d)}</p>` : ''}<ul>${d.kind === 'sport' ? `<li>${sIcon(d.sport)}<span>${esc(d.sport)}</span><span></span></li>` : d.ex.map(e => `<li>${exIcon(e.n)}<span>${esc(e.n)}</span><span>${d.kind ? d.work + ' s' : `${zielTxt(e)}`}</span></li>`).join('')}</ul><button class="btn wide" data-a="edit" data-v="${esc(d.id)}">Bearbeiten</button></div></details>`).join('')}
<button class="btn two wide" style="margin-top:14px" data-a="edit" data-v="">Trainingstag hinzufügen</button></section>`}`;
  },
  essen() {
    const t = iso(), g = num(S.settings.kcal); if (!S.day || S.day > t) S.day = t;
    const l = items(S.day);
    return `<div class="top"><div class="row"><h1>Essen</h1>${ekKnopf()}</div>${foodWeek()}</div>`
      + foodHead(S.day)
      + `<section class="sec rzs">${rCard()}</section>`
      + `<section class="sec"><h2>${nice(S.day)}</h2>${Object.entries(MEALS).map(([k, [name]]) => {
        const e = l.filter(f => mealOf(f) === k), t = x => e.reduce((a, f) => a + (f[x] || 0), 0), z = Math.round(g * SHARE[k] / 10) * 10, kc = Math.round(t('kcal')), mhit = !isCap() && z && kc >= z * .9 && kc <= z * 1.05, frei = Math.min(z - kc, Math.round(g - sum(S.day, 'kcal')));
        return `<article class="meal"><div class="mh">${mealSvg(k)}<div><h3>${name}</h3><small>${e.length ? `${fmt(t('p'))} g Eiweiß` : 'Noch nichts eingetragen'}</small></div>${e.length ? `<span><b class="num">${fmt(t('kcal'))}</b> kcal</span>` : ''}<button class="plus" data-a="food" data-v="${k}" aria-label="${name}: Essen hinzufügen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>${z ? `<div class="kb2">${goalBar(kc, z, mhit, kc > z, isCap())}</div><p class="bl"><span>${mhit ? CHECK + 'Richtwert erreicht' : kc > z ? `${fmt(kc - z)} kcal über dem Richtwert` : frei > 0 ? `Noch ${fmt(frei)} kcal frei` : 'Tagesmaximum erreicht'}</span><span>Richtwert ${fmt(z)}</span></p>` : ''}${e.length ? `<ul>${e.map(f => `<li><button data-a="foodedit" data-v="${esc(f.id)}"><span>${esc(f.name)}<small>${[f.at && iso(new Date(f.at)) === S.day ? new Date(f.at).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr' : '', f.g ? fmt(f.g) + ' g' : ''].filter(Boolean).join(', ')}</small></span><span class="kz"><b class="num">${fmt(f.kcal)}</b> kcal</span></button><button class="ico" data-a="delfood" data-v="${esc(f.id)}" aria-label="${esc(f.name)} löschen">×</button></li>`).join('')}</ul>${favs().some(v => favKey(v.items) === favKey(e)) ? '' : `<button class="fvs" data-a="favnew" data-v="${k}">${STAR}Als Lieblingsmahlzeit speichern</button>`}` : favs(k).filter(v => v.m === k).slice(0, 4).map(v => `<button class="fvs add" data-a="fav" data-v="${v.id}" data-x="${k}">${STAR}<span>${esc(v.name)}</span><b class="num">${fmt(tot(v.items, 'kcal'))}</b><small>kcal</small></button>`).join('')}</article>`;
      }).join('')}</section>`;
  },
  verlauf() {
    const t = iso(), h = history(), wk = h.filter(x => x.date > shift(iso(), -7)), names = liftNamen();
    if (!names.includes(S.lift)) S.lift = names[0] || '';
    const w = view.clientWidth - 36, lp = h.filter(x => !x.kind && x.ex.some(e => e.n === S.lift)).reverse(), lu = lp.flatMap(x => x.ex).find(e => e.n === S.lift && e.u)?.u || '', bw = !!lu || !lp.some(x => x.ex.some(e => e.n === S.lift && best(e.sets)));
    const lift = lp.map(x => { const e = x.ex.find(e => e.n === S.lift); return { d: x.date, v: bw ? Math.max(...e.sets.map(s => s.r)) : best(e.sets) }; });
    const st = streak();
    return `<div class="top"><h1>Verlauf</h1></div>
<section class="sec"><div class="row"><h2>Deine Serie</h2><button class="link" data-a="sheet" data-v="serie">So zählt sie</button></div><div class="serk ${st.cur ? 'an' : ''}"><div><p><span class="num big">${st.cur}</span> ${st.cur === 1 ? 'Woche' : 'Wochen'} am Stück</p><p class="vstat">${frei1() ? freiTxt() : `Diese Woche ${Math.min(st.now.n, soll())} von ${soll()} Einheiten`}${st.now.plus ? `, dazu ${st.now.plus} zusätzlich` : ''}${st.max > st.cur ? `. Längste Serie: ${wochen(st.max)}` : ''}</p></div><svg viewBox="0 0 24 24" aria-hidden="true">${KI.hiit}</svg></div>${calendar()}${serBox()}</section>
${h.length ? `<section class="sec" id="vtr"><div class="row"><h2>Trainings</h2><button class="link" data-a="nach">Nachtragen</button></div><p class="mut">Letzte 7 Tage: ${wk.length} ${wk.length === 1 ? 'Einheit' : 'Einheiten'}, ${(n => `${fmt(n)} ${n === 1 ? 'Minute' : 'Minuten'}`)(wk.reduce((a, x) => a + x.min, 0))}</p>${h.slice(0, S.allw ? h.length : VIS).map((x, i) => `${S.allw && x.date.slice(0, 7) !== h[i - 1]?.date.slice(0, 7) ? `<h3 class="vmon">${day(x.date).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</h3>` : ''}<details class="vt"><summary><i class="vk ${col(x.color)}">${kIcon(x)}</i><span class="t">${esc(x.name)}<small>${nice(x.date)}${x.kind ? `, ${kName(x)}` : ''}${x.x && !imPlan(x) ? ', zusätzlich' : ''}</small></span><span class="num" style="font-size:22px">${x.min} Min.</span></summary>${x.kind === 'sport' ? `<p>${esc(x.sport)}, ${EFF[x.eff]?.[0].toLowerCase() || 'mittel'}<br><small>${doneTxt(x)}</small></p>` : ''}${x.ex.map(e => `<p>${esc(e.n)}<br><small>${x.kind ? rnd(e.sets.length) + ' je ' + e.sets[0].r + ' Sekunden' : e.sets.map(s => setTxt(s, e.u)).join(', ')}</small></p>`).join('')}${monday(x.date) === monday(t) && S.plan && !(x.x && imPlan(x)) ? `<button class="link" data-a="extra" data-v="${esc(x.id)}">${x.x ? 'Als geplant zählen' : 'Als zusätzlich zählen'}</button><br>` : ''}${!x.kind && x.ex.length ? `<button class="link" data-a="sheet" data-v="satzfix" data-x="${esc(x.id)}">Sätze korrigieren</button><br>` : ''}<button class="link" data-a="delwork" data-v="${esc(x.id)}">Training löschen</button></details>`).join('')}${h.length > VIS ? `<button class="btn two wide vmehr" data-a="allw">${S.allw ? 'Weniger anzeigen' : `Alle ${h.length} anzeigen`}</button>` : ''}</section>` : ''}
<section class="sec"><h2>Kraft</h2>${names.length ? `<button class="liw" data-a="sheet" data-v="lift" aria-label="${esc(S.lift)}, andere Übung wählen">${exIcon(S.lift)}<span>${esc(S.lift)}<small>${lp.length === 1 ? 'Einmal' : lp.length + ' Mal'} trainiert</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.500l6 6l6-6"/></svg></button>${lift.length > 1 ? chart('lift', lift, w, { unit: bw ? UN[lu] : 'kg' }) : `<p class="empty">Nach dem zweiten Training mit dieser Übung erscheint die Kurve. Bisher: ${fmt(lift[0].v, 1)} ${bw ? UN[lu] : 'kg'}.</p>`}<small>${lu ? 'Bester Wert in einem Satz.' : bw ? 'Meiste Wiederholungen in einem Satz.' : 'Geschätztes Maximalgewicht für eine Wiederholung, berechnet aus deinem besten Satz.'}</small>` : `<p class="empty">Nach deinem ersten Training siehst du hier, wie du stärker wirst.</p>`}</section>
<section class="sec"><div class="vfuss"><button class="vf1" data-a="einst"><span>Einstellungen<small>Name und Körper</small></span></button><button data-a="sheet" data-v="backup"><span>Sicherung<small>${sAn() && sich.at ? `Automatisch, zuletzt ${sichWann()}` : S.settings.backup ? 'Zuletzt ' + nice(S.settings.backup).replace(/^(Heute|Gestern)$/, x => x.toLowerCase()) : 'Noch keine'}</small></span></button>${VERSION ? `<button data-a="sheet" data-v="neu"><span>Was ist neu?<small>Version ${VERSION}</small></span></button>` : ''}</div></section>`;
  },
  koerper() {
    const ws = weights(), l = ws.at(-1), g = num(S.settings.goal), w = view.clientWidth - 36;
    return `<div class="top"><h1>Körper</h1></div>
<section class="sec"><div class="row"><div><h2>Gewicht</h2>${l ? `<p><span class="num big">${fmt(l.kg, 1)}</span> kg</p>` : ''}<small>${l ? nice(l.date) + (g ? (Math.sign(g - ws[0].kg) || 1) * (g - l.kg) > 0 ? `, noch ${fmt(Math.abs(g - l.kg), 1)} kg bis zum Ziel` : ', Ziel erreicht' : '') : 'Noch kein Eintrag'}</small></div><button class="btn two" data-a="sheet" data-v="weight">Eintragen</button></div>${l ? zielBar(ws, g) : ''}${ws.length > 1 ? chart('kg', ws.slice(-120).map(x => ({ d: x.date, v: x.kg })), w, { goal: g, unit: 'kg' }) : `<p class="empty">${l ? 'Ab dem zweiten Eintrag siehst du hier deine Kurve.' : 'Trag dein Gewicht ein, am besten morgens nüchtern.'}</p>`}${l ? '<button class="link kpw" data-a="sheet" data-v="weights">Alle Werte</button>' : ''}</section>
${massView(w)}`;
  }
};
// ---------- Woche beim Essen ----------
// Montag bis Sonntag, je Tag ein Ring, der sich mit den Kalorien füllt. Die Pfeile wechseln die Woche.
function foodWeek() {
  const t = iso(), now = monday(t), m = monday(S.day), week = [...Array(7)].map((_, i) => shift(m, i)), g = num(S.settings.kcal), kc = week.map(d => sum(d, 'kcal')), full = g || Math.max(...kc, 1);
  const first = Object.keys(S.food).filter(d => items(d).length).sort()[0] || t, oldest = [monday(first), shift(now, -7)].sort()[0], short = d => day(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
  const nav = (n, off, l, p) => `<button class="ico" data-a="foodweek" data-v="${n}" aria-label="${l}" ${off ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg></button>`;
  return `<div class="fwn">${nav(-7, m <= oldest, 'Vorherige Woche', 'M15 5l-7 7 7 7')}<span>${m === now ? 'Diese Woche' : m === shift(now, -7) ? 'Letzte Woche' : `${short(m)} bis ${short(week[6])}`}</span>${nav(7, m >= now, 'Nächste Woche', 'M9 5l7 7-7 7')}</div><div class="fwk">${week.map((d, i) => {
    const k = kc[i], c = !g ? '' : k > g && !kcalHit(k, g) ? 'over' : kcalHit(k, g) ? 'hit' : '', p = Math.min(100, k / full * 100);
    return `<button data-a="day" data-v="${d}" class="${d === t ? 'now' : ''}" aria-pressed="${d === S.day}" ${d > t ? 'disabled' : ''} aria-label="${nice(d)}: ${fmt(k)} kcal${c === 'over' ? ', über dem Maximum' : ''}"><small>${WD[i]}</small><span class="${c}"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17.5"/>${p > 0 ? `<circle class="v" cx="20" cy="20" r="17.5" pathLength="100" stroke-dasharray="${Math.max(3, p).toFixed(1)} 200" transform="rotate(-90 20 20)"/>` : ''}</svg><b>${+d.slice(8)}</b></span></button>`;
  }).join('')}</div>`;
}
// ---------- Eiweiß, Kohlenhydrate, Fett ----------
// Name, Kalorien pro Gramm, automatischer Anteil in Prozent, Feld in den Einstellungen
const MAC = { p: ['Eiweiß', 4, 30, 'protein'], c: ['Kohlenhydrate', 4, 40, 'carbs'], f: ['Fett', 9, 30, 'fat'] }, MK = Object.keys(MAC);
// Automatisch: Eiweiß nach Körpergewicht, 1,6 g je kg, beim Muskelaufbau 1,8 und beim Abnehmen 2. Bei hohem Gewicht zählt höchstens das Gewicht bei BMI 25. Fett 30 %, der Rest Kohlenhydrate. Ohne Gewicht feste Anteile.
function autoPct(kcal = num(S.settings.kcal), kg = num(weights().at(-1)?.kg), cm = num(S.settings.cm), ziel = num(S.settings.goal)) {
  if (!(kcal >= 500) || !kg) return Object.fromEntries(MK.map(k => [k, MAC[k][2]]));
  const goals = (onb ? onb.goals : S.settings.goals) || [], ab = ziel ? ziel < kg - 1 : goals.includes('ab'), ref = Math.min(kg, cm ? 25 * (cm / 100) ** 2 : ab && ziel || kg);
  const g = Math.round(ref * (ab ? 2 : goals.includes('mu') || ziel > kg + 1 ? 1.8 : 1.6) / 5) * 5, p = Math.min(35, Math.max(15, g * 400 / kcal)); return { p, c: 70 - p, f: 30 };
}
const gramm = (k, pct, kcal) => Math.round(pct * kcal / 100 / MAC[k][1]);
// Anteile in Prozent: selbst eingestellt, aus einem früher eingetragenen Eiweißziel abgeleitet oder automatisch
function macPct() {
  const s = S.settings, k = num(s.kcal); if (!k) return { own: false, ...autoPct() };
  if (s.macro === 1) return { own: true, ...Object.fromEntries(MK.map(m => [m, num(s[MAC[m][3]]) * MAC[m][1] / k * 100])) };
  const p = num(s.protein) * 4 / k * 100;
  return s.macro === undefined && p >= 5 && p <= 60 ? { own: true, p, c: 70 - p, f: 30 } : { own: false, ...autoPct() };
}
const macGoals = () => { const k = num(S.settings.kcal), m = macPct(); return k ? Object.fromEntries(MK.map(x => [x, gramm(x, m[x], k)])) : { p: num(S.settings.protein), c: 0, f: 0 }; };
let zi = null;
const ziSum = () => MK.reduce((a, k) => a + zi[k], 0), ziOk = () => Math.abs(ziSum() - 100) <= 1.5;
const ziTxt = () => { const s = Math.round(ziSum()); return ziOk() ? 'Zusammen 100 %, passt.' : s < 100 ? `Zusammen ${s} %. Es fehlen noch ${100 - s} %.` : `Zusammen ${s} %. Das sind ${s - 100} % zu viel.`; };
const ziBar = () => MK.map(k => `<i class="m${k}" style="width:${zi[k] / Math.max(100, ziSum()) * 100}%"></i>`).join('');
const macBox = () => zi.kcal < 500 ? '<p class="mut">Trag deine Kalorien ein, dann rechnet die App Eiweiß, Kohlenhydrate und Fett für dich aus.</p>'
  : `<p class="fl">Eiweiß, Kohlenhydrate und Fett</p><div class="effs two2" role="group" aria-label="Aufteilung">${[['', 'Automatisch'], ['1', 'Selbst einstellen']].map(([v, t]) => `<button type="button" data-a="macro" data-v="${v}" aria-pressed="${zi.own === !!v}">${t}</button>`).join('')}</div><div class="mbar" id="mbar" aria-hidden="true">${ziBar()}</div>`
  + (zi.own ? `<div class="mrows">${MK.map(k => `<div class="mr"><span><i class="m${k}"></i>${MAC[k][0]}</span><label><input id="mg-${k}" data-m="${k}" data-u="g" inputmode="decimal" autocomplete="off" value="${gramm(k, zi[k], zi.kcal)}" aria-label="${MAC[k][0]} in Gramm">g</label><label><input id="mp-${k}" data-m="${k}" data-u="p" inputmode="decimal" autocomplete="off" value="${Math.round(zi[k])}" aria-label="${MAC[k][0]} in Prozent">%</label></div>`).join('')}</div><p class="msum ${ziOk() ? 'ok' : ''}" id="msum" role="status">${ziTxt()}</p><button type="button" class="btn two wide" data-a="macfill" id="mfill" ${ziOk() ? 'hidden' : ''}>Mit Kohlenhydraten ausgleichen</button>`
    : `<div class="mrows">${MK.map(k => `<div class="mr"><span><i class="m${k}"></i>${MAC[k][0]}</span><b>${fmt(gramm(k, zi[k], zi.kcal))} g</b><b>${Math.round(zi[k])} %</b></div>`).join('')}</div><p><small>Aus deinen Kalorien${weights().length ? ' und deinem Gewicht' : ''} berechnet. Ein guter Richtwert, wenn du es nicht so genau nehmen willst.</small></p>`);
// Beim Tippen nur die abhängigen Werte erneuern, damit das Feld nicht verschwindet
function macInput(t) {
  if (t.id === 'z-kcal') { zi.kcal = kcalIn(t.value); if (!zi.own) Object.assign(zi, autoPct(zi.kcal)); $('#mbox').innerHTML = macBox(); return; }
  const k = t.dataset.m, g = t.dataset.u === 'g', v = num(t.value); zi[k] = g ? v * MAC[k][1] / zi.kcal * 100 : v;
  $(g ? '#mp-' + k : '#mg-' + k).value = g ? Math.round(zi[k]) : gramm(k, v, zi.kcal);
  $('#mbar').innerHTML = ziBar(); $('#msum').textContent = ziTxt(); $('#msum').classList.toggle('ok', ziOk()); $('#mfill').hidden = ziOk();
}
// Kalorien sind eine Obergrenze: grün, solange man darunter bleibt, ohne Haken. Nur wer nicht abnehmen, aber Muskeln aufbauen will, soll sie auch erreichen.
// Eiweiß ist ein Ziel zum Erreichen: dann grün mit Haken. Kohlenhydrate und Fett sind nur zur Orientierung.
const isCap = () => { const l = S.settings.goals || [], z = num(S.settings.goal), w = weights().at(-1)?.kg; return !l.includes('mu') || l.includes('ab') || z > 0 && w > z; };
const CHECK = '<svg class="chk" viewBox="0 0 24 24" aria-label="erreicht" role="img"><circle cx="12" cy="12" r="11"/><path d="M7 12.5l3.5 3.5L17 9"/></svg>';
const kcalHit = (k, g) => !isCap() && g > 0 && k >= g * .95 && k <= g * 1.02;
const macHit = (key, v, goal) => key === 'p' && goal > 0 && Math.round(v) >= goal;
const goalBar = (v, goal, hit, over, cap) => `<div class="bar ${hit ? 'hit' : over ? 'over' : cap ? 'hit' : ''}"><b style="width:${Math.min(100, v / goal * 100)}%"></b></div>`;
const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
// Auf der Übersicht nur klein: Ring, was noch übrig ist, und der Knopf zum Eintragen. Antippen führt zur Seite Essen.
function kcalHome(t) {
  const g = num(S.settings.kcal), k = Math.round(sum(t, 'kcal')), hit = kcalHit(k, g), over = g && !hit && k > g, p = g ? Math.min(100, k / g * 100) : 0;
  return `<section class="kch"><button data-a="tab" data-v="essen"><span class="kcr ${over ? 'over' : ''}"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/>${p > 0 ? `<circle class="v" cx="20" cy="20" r="17" pathLength="100" stroke-dasharray="${Math.max(3, p).toFixed(1)} 200" transform="rotate(-90 20 20)"/>` : ''}</svg>${mealSvg('m')}</span><span class="kct"><b>${g && !hit && !over ? 'Noch ' : ''}<span class="num">${fmt(g && !hit ? Math.abs(g - k) : k)}</span> kcal${hit ? CHECK : ''}</b><small>${hit ? 'Kalorienziel erreicht' : over ? `über dem Maximum von ${fmt(g)}` : g ? `von ${fmt(g)} übrig` : 'Leg dein Tagesziel fest'}</small></span></button><button class="plus" data-a="food" aria-label="Essen eintragen">${PLUS}</button></section>`;
}
function foodHead(s) {
  const g = num(S.settings.kcal), k = sum(s, 'kcal'), mg = macGoals(), hit = kcalHit(k, g);
  return `<section class="sec"><div class="row"><h2>${hit ? 'Kalorienziel erreicht' : g ? (k > g ? 'Über dem Maximum' : 'Noch übrig') : 'Kalorien'}</h2><button class="link" data-a="sheet" data-v="goals">${g ? 'Ziele einstellen' : 'Ziele festlegen'}</button></div><p><span class="num big ${g ? `kcz ${!hit && k > g ? 'over' : ''}` : ''}">${fmt(g && !hit ? Math.abs(g - k) : k)}</span> kcal${hit ? CHECK : ''}</p>${g ? `<div class="kb1">${goalBar(k, g, hit, k > g, isCap())}</div><p class="bl"><span>${fmt(k)} von ${isCap() ? 'höchstens ' : ''}${fmt(g)} kcal</span><b>${Math.round(k / g * 100)} %</b></p>` : `<form class="kmax" data-f="kmax"><label for="k-max">Wie viele Kalorien willst du am Tag höchstens essen?</label><div><input id="k-max" inputmode="decimal" autocomplete="off" placeholder="zum Beispiel 2300"><button class="btn">Speichern</button></div><button type="button" class="btn two wide krbtn" data-a="sheet" data-v="rech">Für mich ausrechnen</button></form>`}
<div class="mac">${MK.map(key => [MAC[key][0], key, mg[key]]).map(([n, key, goal]) => `<div class="mc-${key}"><small>${n}${macHit(key, sum(s, key), goal) ? CHECK : ''}</small><div><span class="num">${fmt(sum(s, key))}</span> <small>${goal ? 'von ' + fmt(goal) : ''} g</small></div>${goal ? goalBar(sum(s, key), goal, macHit(key, sum(s, key), goal)) : ''}</div>`).join('')}</div></section>`;
}
// Alles, was in eine Sicherung gehört
const backupAlles = (mehr = { workouts: S.workouts, food: S.food, weights: S.weights, body: S.body }) => ({ app: 'gym-log', version: 1, settings: S.settings, plan: S.plan, saved: S.saved, products: S.products, meals: S.meals, notes: S.notes, shop: S.shop, ...mehr, ...(crewOut() ? { crew: crewOut() } : {}), ...(li.l.length ? { lists: li.l.map(L => ({ c: L.c, t: L.t })) } : {}) });
// ---------- Automatische Sicherung ----------
// Aus dem Code entstehen Ablageort und Schlüssel. Verschlüsselt wird auf dem Handy, beim Dienst liegt nur unlesbarer Inhalt (dienst/worker.js, Klasse Sicher).
// sich: c = Code, g = Kennung dieses Handys, at = letzte Sicherung, h = Fingerabdruck davon, err = ging zuletzt nicht, weg = ein anderes Handy sichert jetzt
const SKEY = 'gymlog-sicher'; let sich = {}, sichT, sLauf = false, sEil = 0;
try { sich = JSON.parse(localStorage.getItem(SKEY)) || {}; } catch {}
const sichMerk = o => { sich = o; try { localStorage.setItem(SKEY, JSON.stringify(sich)); } catch {} };
const sTxt = c => c.match(/.{4}/g).join(' '), sCode = t => { const c = String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^[A-HJ-NP-Z2-9]{16}$/.test(c) ? c : ''; };
const sHex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), sNeu = (n, l = ABC) => [...crypto.getRandomValues(new Uint8Array(n))].map(x => l[x % l.length]).join('');
const sAn = () => !!sich.c && !sich.weg, sStrom = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
async function sSchl(c) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(c), 'HKDF', false, ['deriveBits', 'deriveKey']), p = info => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: new TextEncoder().encode(info) });
  return { i: sHex(await crypto.subtle.deriveBits(p('gymtracker ort'), k, 128)), k: await crypto.subtle.deriveKey(p('gymtracker inhalt'), k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) };
}
async function sRuf(a, d) {
  const r = await fetch(PUSH.url + 'sicher', { method: 'POST', headers: { Authorization: 'Bearer ' + await crewTok(), 'Content-Type': 'application/json' }, body: JSON.stringify({ a, ...d }) });
  if (!r.ok) throw Object.assign(new Error('Fehler'), { status: r.status }); return r.json();
}
// Format: 1 Byte (1 = gepackt), 12 Byte Zufall, Inhalt
async function sichRaus(jetzt) {
  if (!S.local || !sAn() || sLauf || needOnb()) return; clearTimeout(sichT); sLauf = true;
  try {
    let b = new TextEncoder().encode(JSON.stringify(backupAlles())); const h = sHex(await crypto.subtle.digest('SHA-256', b)); if (!jetzt && h === sich.h && !sich.err && Date.now() - sich.at < 30 * 864e5) return;
    const gz = typeof CompressionStream !== 'undefined'; if (gz) b = await sStrom(b, new CompressionStream('gzip'));
    const { i, k } = await sSchl(sich.c), iv = crypto.getRandomValues(new Uint8Array(12)), x = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, b)), v = new Uint8Array(13 + x.length); v[0] = +gz; v.set(iv, 1); v.set(x, 13);
    let t = ''; for (let n = 0; n < v.length; n += 8192) t += String.fromCharCode(...v.subarray(n, n + 8192));
    await sRuf('rein', { i, g: sich.g, d: btoa(t) }); const { err, ...o } = sich; sichMerk({ ...o, at: Date.now(), h }); return true;
  } catch (e) { sichMerk({ ...sich, ...(e?.status === 409 ? { weg: 1 } : { err: 1 }) }); } finally { sLauf = false; if (open?.name === 'backup') openSheet('backup'); }
}
// Höchstens alle sechs Stunden, nach einem Training sofort
function sichBald(ms) { if (!sAn()) return; if (ms) sEil = Date.now() + ms; clearTimeout(sichT); sichT = setTimeout(() => { sEil = 0; sichRaus(); }, Math.max(4000, sEil ? sEil - Date.now() : (sich.at || 0) + 216e5 - Date.now())); }
async function sichHolen(c) {
  const { i, k } = await sSchl(c), r = await sRuf('raus', { i, g: sich.g || 'neuesHandy' }), v = Uint8Array.from(atob(r.d), x => x.charCodeAt(0));
  let b = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: v.subarray(1, 13) }, k, v.subarray(13))); if (v[0]) b = await sStrom(b, new DecompressionStream('gzip')); return { ...parseBackup(new TextDecoder().decode(b)), sc: c, sat: r.at };
}
const sichWann = () => sich.at ? nice(iso(new Date(sich.at))).replace(/^(Heute|Gestern)$/, x => x.toLowerCase()) : '';
// Ohne automatische Sicherung nach drei Tagen daran erinnern, mit Datei alle 14 Tage. Ohne Backup zählt der erste Eintrag.
function backupDays() {
  const from = S.settings.backup || [...Object.values(S.workouts).map(w => w.date), ...Object.keys(S.weights), ...Object.keys(S.body), ...Object.keys(S.food).filter(d => items(d).length)].sort()[0];
  return from ? Math.round((day(iso()) - day(from)) / 864e5) : 0;
}
// Woche auf der Startseite: je Tag eine Kachel mit dem, was wirklich gemacht wurde, auch Extra-Sport. Offene Plantage zeigen nur ihr Zeichen. Der Plan selbst steht unter Plan.
// Im Plan dieselben Kacheln, aber nur mit dem, was geplant ist. Antippen ändert den Tag.
let wv = 0;   // welche Woche der Plan zeigt: 0 diese, 1 nächste und so weiter
const wvM = () => wv ? shift(monday(iso()), wv * 7) : '', wvX = () => wv ? '~' + wvM() : '', WV = 8;
// „2-1~2027-01-11“: Wochentag, Platz und, wenn es nicht um diese Woche geht, der Montag
const wx = x => { const [a, m = ''] = String(x).split('~'), [i, k] = a.split('-'); return [+i, k === undefined ? k : +k, m]; };
const fuerW = m => `<div class="effs fuer" role="group" aria-label="Wofür gilt die Änderung?">${[[1, 'Nur diese Woche'], [0, 'Jede Woche']].map(([k, t]) => `<button type="button" data-a="fuer" data-v="${k}" aria-pressed="${nurD(m) === !!k}">${t}</button>`).join('')}</div>`;
function wochePlan() {
  const t = iso(), m = shift(monday(t), wv * 7), alle = history(), e = eigen(m), kurz = d => day(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
  const nav = (n, off, l, p) => `<button class="ico" data-a="planw" data-v="${n}" aria-label="${l}" ${off ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg></button>`;
  const unten = `<p class="wkh">${e ? 'Diese Woche ist anders als sonst. <button class="link" data-a="planweg">Zurücksetzen</button>' : 'Tippe einen Tag an, um ihn zu ändern.'}</p>`;
  return `<div class="fwn">${nav(-1, !wv, 'Vorherige Woche', 'M15 5l-7 7 7 7')}<span>${!wv ? 'Diese Woche' : wv === 1 ? 'Nächste Woche' : `${kurz(m)} bis ${kurz(shift(m, 6))}`}</span>${nav(1, wv >= WV, 'Nächste Woche', 'M9 5l7 7-7 7')}</div><ul class="wt">${WD.map((w, i) => {
    const d = shift(m, i), pl = tagPl(i, m), offn = offenVon(i, alle.filter(x => x.date === d), m);
    return `<li class="${d === t ? 'now' : ''}"><button data-a="sheet" data-v="weekday" data-x="${i}${wvX()}" aria-label="${WDL[i]}: ${esc(beide(pl)) || 'Pause'}${pl.length && !offn.length ? ', erledigt' : ''}, ändern"><span>${w}</span>${kachel(pl.map(p => [p, (offn.includes(p) ? 'offen ' : 'done ') + col(p.color)]), d)}</button></li>`;
  }).join('')}</ul>${unten}`;
}
const tagTxt = d => { const l = WDL.filter((_, i) => tagPl(i, wvM()).includes(d)); return !l.length ? daySub(d) : l.length < 3 ? l.join(' und ') : l.length === 7 ? 'Jeden Tag' : WD.filter((_, i) => tagPl(i, wvM()).includes(d)).join(', '); };
// Die Karte für heute ist immer gleich groß und gleich aufgebaut: Bild rechts, links Name und Angabe, ein Knopf, darunter ein Link. Zwei Trainings teilen sich dieselbe Fläche.
const bild = x => x.kind === 'sport' ? sIcon(x.sport) : exIcon(x.ex[0]?.n || 'Hampelmann');
const heutKarte = (k, links = '') => `<section class="heut">${k}<div class="hli">${links}</div></section>`;
const eine = (c, fig, chip, name, meta, a, knopf) => `<div class="hero ${c}"><div class="hfig">${fig}</div><span class="chip">${chip}</span><h2 class="${name.length > 18 ? 'lg' : ''}">${esc(name)}</h2><p class="meta">${esc(meta)}</p><div class="acts"><button class="btn" ${a}>${knopf}</button></div></div>`;
const zahlS = n => `${n} ${n === 1 ? 'Satz' : 'Sätze'}`, minT = n => `${n} ${n === 1 ? 'Minute' : 'Minuten'}`;
const planT = p => p.kind ? (p.at ? p.at + ' Uhr, ' : '') + daySub(p) : `${p.ex.length} ${p.ex.length === 1 ? 'Übung' : 'Übungen'}, ${zahlS(p.ex.reduce((a, e) => a + e.s, 0))}`;
const ansehen = w => `data-a="sheet" data-v="tag" data-x="${w.date}"`, starten = p => `data-a="start" data-v="${esc(p.id)}"`;
function heutTeile(offn, heut, pl, aus) {
  const link = t => `<button class="link" data-a="other">${t}</button>`, zumPlan = '<button class="link" data-a="tab" data-v="plan">Plan ansehen</button>', kurs = offn.find(p => p.kind === 'hiit'), anders = link('Etwas anderes trainieren') + (kurs ? `<button class="link" data-a="course" data-v="${esc(kurs.id)}">Als HIIT-Kurs</button>` : '');
  if (act) return [eine(col(act.color) + (act.kind || act.color !== 'w' ? '' : ' frei'), bild(act), act.nach ? `Nachtrag für ${nachTag(act.nach)}` : 'Läuft gerade', act.name, act.kind ? 'Mach da weiter, wo du aufgehört hast.' : `Geschaffte Sätze: ${act.ex.reduce((a, e) => a + e.sets.filter(s => s.ok).length, 0)}`, 'data-a="gym"', act.nach ? 'Weiter eintragen' : 'Weiter trainieren'), zumPlan];
  // Offenes geht vor, dann Geschafftes: zuerst das aus dem Plan, dann das neueste. Gezeigt wird in der Reihenfolge des Plans, Extra-Sport davor.
  const platz = x => pl.findIndex(p => p.id === (x.dayId || x.id)), l = [...offn, ...[...heut].sort((a, b) => (platz(b) >= 0) - (platz(a) >= 0))].slice(0, 2).sort((a, b) => platz(a) - platz(b)), unten = offn.length ? anders : link('Noch ein Training machen');
  if (l.length > 1) return [`<div class="halbe">${l.map(x => {
    const ok = !offn.includes(x), was = `<div class="hfig">${bild(x)}</div><span class="hn"><b>${esc(x.name)}</b><small>${ok ? `Geschafft, ${minT(x.min)}` : planT(x)}</small></span>`;
    return ok ? `<button class="hero ok" ${ansehen(x)}>${was}${CHECK}</button>` : `<div class="hero ${col(x.color)}">${was}<button class="btn" ${starten(x)} aria-label="${esc(x.name)} ${x.kind === 'sport' ? 'als erledigt eintragen' : 'starten'}">${x.kind === 'sport' ? 'Eintragen' : 'Starten'}</button></div>`;
  }).join('')}</div>`, unten];
  const x = l[0];
  if (!x) return aus ? [eine(col(aus.p.color), bild(aus.p), 'Nachholen', aus.p.name, `Das ist ${aus.tag} ausgefallen.`, starten(aus.p), 'Heute nachholen'), anders] : [eine('w', CUP, 'Heute', 'Pause', weiter() || 'Heute ist kein Training geplant.', 'data-a="other"', (history().length ? 'Trotzdem trainieren' : 'Heute schon anfangen')), zumPlan];
  if (offn.length) return [eine(col(x.color), bild(x), 'Heute', x.name, planT(x), starten(x), x.kind === 'sport' ? 'Als erledigt eintragen' : x.kind ? KIND[x.kind] + ' starten' : 'Training starten'), unten];
  return [eine('ok', bild(x), CHECK + 'Geschafft', x.name, x.kind ? minT(x.min) : `${minT(x.min)}, ${zahlS(x.ex.reduce((a, e) => a + e.sets.length, 0))}`, ansehen(x), 'Ansehen'), unten];
}
// Eine Tageskachel: ein Zeichen, oder bei zwei Trainings zwei Hälften. Jeder Eintrag ist [Training, Klasse]
const kachel = (l, d) => l.length > 1 ? `<i class="halb">${l.slice(0, 2).map(([x, k]) => `<em class="${k}">${kIcon(x)}</em>`).join('')}</i>` : `<i class="${l[0]?.[1] || ''}">${l[0] ? kIcon(l[0][0]) : `<b>${+d.slice(8)}</b>`}</i>`;
function wocheHome() {
  const t = iso(), m = monday(t), { n, ok } = streak().now, g = offen(), ab = abTag(m), alle = history();
  const tage = WD.map((w, i) => {
    const d = shift(m, i), l = alle.filter(x => x.date === d).sort((a, b) => a.start - b.start), pl = i >= ab ? tagPl(i) : [], offn = i >= ab ? offenVon(i, l) : [], fertig = x => [x, 'done ' + col(x.color)];
    const o = offn.map(p => [p, d >= t ? 'offen ' + col(p.color) : 'aus']), g = l.map(fertig), z = pl.length > 1 && offn.length === 1 && offn[0] === pl[0] ? [...o, ...g] : [...g, ...o];
    // Gleiche Reihenfolge wie auf der Karte für heute. Bei mehr als zwei geht das aus dem Plan vor
    const platz = x => pl.findIndex(p => p.id === (x[0].dayId || x[0].id)); z.sort((a, b) => (platz(b) >= 0) - (platz(a) >= 0)).splice(2); z.sort((a, b) => platz(a) - platz(b));
    return `<li class="${d === t ? 'now' : ''}"><button data-a="sheet" data-v="tag" data-x="${d}" aria-label="${WDL[i]}: ${[l.length ? esc(beide(l)) + ', erledigt' : '', offn.length ? esc(beide(offn)) + (d < t ? ', nicht gemacht' : ', geplant') : ''].filter(Boolean).join('. ') || 'Pause'}, ansehen"><span>${w}</span>${kachel(z, d)}</button></li>`;
  }).join('');
  return `<section class="sec"><div class="row"><h2>Diese Woche</h2><p class="wtz"><span class="num">${g ? `${Math.min(n, g)} von ${g}` : alle.filter(x => x.date >= m && x.date <= t).length}</span> geschafft${g && ok ? CHECK : ''}</p></div><ul class="wt">${tage}</ul></section>`;
}
const zahl = n => ['', 'einer', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'][n] || n;
let ruheKarte = ''; // Nach „Später“ kommt am selben Tag keine weitere Karte
const karte = (t, x, a, b) => `<section class="sec"><div class="bk"><h3>${t}</h3><p>${x}</p><div class="g2"><button class="btn" ${a[1]}>${a[0]}</button><button class="btn two" ${b[1]}>${b[0]}</button></div></div></section>`;
// Reine Kraftpläne führen zu reiner Kraft, gemischte zu gemischten
// Wer sechs Wochen mit einem Einstiegsplan trainiert hat, bekommt den nächsten Plan vorgeschlagen
function planNeu() {
  if (!S.plan || act || S.settings.npLater > iso()) return null; const ids = S.plan.days.map(d => d.id).filter(id => /^(start|zu)[ABC]$/.test(id)); if (!ids.length) return null;
  const w = history().filter(w => ids.includes(w.dayId)), tage = ruhe(w.at(-1)); if (tage < 40 || w.length < ids.length * 4 || ruhe(w[0]) > 7) return null;
  const n = suggest({ days: Math.max(2, Math.min(6, voll())), goals: S.settings.goals || [], exp: 1, ort: ids[0].startsWith('zu') }, true).find(x => x.s[2].some(k => k && DAYS[k][3]) === S.plan.days.some(d => d.kind)); return n && { ...n, wo: zahl(Math.round(tage / 7)) };
}
const planHint = () => { const n = planNeu(); return n ? karte('Bereit für den nächsten Plan?', `Du trainierst seit ${n.wo} Wochen und bist über den Einstieg hinaus. Jetzt passt „${esc(tName(n.s))}“ zu dir, mit ${tLen(n.s)} Tagen pro Woche.`, ['Plan ansehen', `data-a="tpl" data-v="${n.i}"`], ['Später', 'data-a="npLater"']) : ''; };
function wiegeHint() {
  const l = weights().at(-1), n = l ? ruhe(l) : 0, g = S.settings.goals || []; if (act || n < 14 || S.settings.wgLater > iso() || !(S.settings.goal || g.includes('ab') || g.includes('mu'))) return '';
  return karte('Wie viel wiegst du gerade?', `Du hast dich vor ${zahl(Math.floor(n / 7))} Wochen zuletzt gewogen.`, ['Eintragen', 'data-a="sheet" data-v="weight"'], ['Später', 'data-a="wgLater"']);
}
function backupHint() {
  if (!S.local || act || S.settings.bkLater > iso()) return '';
  if (sAn()) return sich.err && Date.now() - (sich.at || 0) > 7 * 864e5 ? karte('Die Sicherung klappt gerade nicht', sich.at ? `Zuletzt gesichert: ${sichWann()}.` : 'Deine Daten sind noch nicht gesichert.', ['Nochmal versuchen', 'data-a="sichjetzt"'], ['Später', 'data-a="bkLater"']) : '';
  return backupDays() < (S.settings.backup ? 14 : 3) ? '' : karte('Sichere deine Daten', 'Sie liegen nur auf diesem Handy. Mit der automatischen Sicherung geht nichts verloren.', ['Einschalten', 'data-a="sichan"'], ['Später', 'data-a="bkLater"']);
}
function recents(meal) {
  const m = {};
  Object.keys(S.food).sort().forEach(s => items(s).filter(f => !meal || mealOf(f) === meal).forEach(f => { const k = f.name + f.g; m[k] = { ...f, n: (m[k]?.n || 0) + 1 }; }));
  return Object.values(m).sort((a, b) => b.n - a.n || b.at - a.at);
}

// Balken vom ersten Gewicht bis zum Ziel, für Abnehmen und Zunehmen. Nach dem ersten Eintrag oder in die falsche Richtung steht dort nur der Weg.
function zielBar(ws, g) {
  const a = ws[0]?.kg, ges = rnd1(Math.abs(g - a)), w = g ? rnd1((ws.at(-1).kg - a) * Math.sign(g - a)) : 0; if (!g || !ges) return '';
  const p = Math.round(Math.max(0, Math.min(1, w / ges)) * 100);
  return `<div class="zb"><p><b>${w >= ges ? 'Ziel geschafft!' : w > 0 ? `${fmt(w, 1)} von ${fmt(ges, 1)} kg geschafft` : `Dein Weg: von ${fmt(a, 1)} auf ${fmt(g, 1)} kg`}</b>${w > 0 ? `<span>${p} %</span>` : ''}</p><div class="zbb" aria-hidden="true"><b style="width:${p}%"></b></div></div>`;
}
const rnd1 = x => Math.round(x * 10) / 10;
// ---------- Diagramm ----------
const CH = {};
function chart(id, pts, w, o) {
  const H = 190, L = 40, R = 58, T = 30, B = 24, t = pts.map(p => day(p.d).getTime());
  const vs = pts.map(p => p.v).concat(o.goal || []); let lo = Math.min(...vs), hi = Math.max(...vs); const m = Math.max((hi - lo) * .12, 1); lo -= m; hi += m;
  const x = i => L + (t[i] - t[0]) / (t.at(-1) - t[0] || 1) * (w - L - R), y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  CH[id] = { pts, x: pts.map((_, i) => x(i)), unit: o.unit };
  const step = [1, 2, 5, 10, 20, 50, 100].find(s => (hi - lo) / s <= 4) || 200, ticks = []; for (let v = Math.ceil(lo / step) * step; v < hi; v += step) ticks.push(v);
  const n = pts.length - 1, short = s => day(s).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
  return `<div class="chart" data-c="${id}"><svg height="${H}" viewBox="0 0 ${w} ${H}" role="img" aria-label="Verlauf von ${fmt(pts[0].v, 1)} auf ${fmt(pts[n].v, 1)} ${o.unit}">${ticks.map(v => `<path d="M${L} ${y(v)}H${w - R}" stroke="var(--line)"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`).join('')}${o.goal ? `<path d="M${L} ${y(o.goal)}H${w - R}" stroke="var(--mut)" stroke-dasharray="5 4" stroke-width="1.5"/><text x="${L + 4}" y="${y(o.goal) - 6}">Ziel ${fmt(o.goal, 1)}</text>` : ''}
${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="${i === n ? 5.5 : pts.length > 40 ? 2 : 3.5}" fill="var(--good)"/>`).join('')}<path d="M${pts.map((p, i) => x(i) + ' ' + y(p.v)).join('L')}" fill="none" stroke="var(--good)" stroke-width="2.5" stroke-linejoin="round"/><text class="end" x="${x(n) + 8}" y="${y(pts[n].v) + 5}">${fmt(pts[n].v, 1)}</text><text x="${L}" y="${H - 4}">${short(pts[0].d)}</text>${w - L - R > 120 && pts[0].d !== pts[n].d ? `<text x="${w - R}" y="${H - 4}" text-anchor="end">${short(pts[n].d)}</text>` : ''}<path class="x" stroke="var(--mut)" d=""/></svg><span class="tip" hidden></span></div>`;
}
function hover(e) {
  const c = e.target.closest?.('.chart'); $$('.tip').forEach(t => { if (!c || !c.contains(t)) { t.hidden = true; $('.x', t.parentNode).setAttribute('d', ''); } });
  if (!c) return; const d = CH[c.dataset.c], r = c.getBoundingClientRect(), px = e.clientX - r.left;
  let i = 0; d.x.forEach((x, j) => { if (Math.abs(x - px) < Math.abs(d.x[i] - px)) i = j; });
  const tip = $('.tip', c); tip.textContent = `${nice(d.pts[i].d)}: ${fmt(d.pts[i].v, 1)} ${d.unit}`; tip.hidden = false;
  tip.style.left = Math.min(r.width - tip.offsetWidth / 2, Math.max(tip.offsetWidth / 2, d.x[i])) + 'px'; $('.x', c).setAttribute('d', `M${d.x[i]} 28V166`);
}
document.addEventListener('pointermove', hover); document.addEventListener('pointerdown', hover);

let last = '';
function render() {
  FEM.k = (onb ? onb.sex : S.settings.sex) || 'm';
  let h;
  if (!S.live && !S.plan) h = `<p class="load">${S.slow ? 'Deine Daten sind gerade nicht erreichbar. Prüf deine Verbindung, es wird weiter versucht.' : 'Deine Daten werden geladen …'}</p>`;
  else h = (S.mem ? '<p class="note">Vorschau: Hier wird nichts dauerhaft gespeichert.</p>' : S.slow ? '<p class="note">Keine Verbindung. Du siehst vielleicht nicht den neuesten Stand.</p>' : '') + (onb || needOnb() ? onbView() : V[S.tab]());
  document.body.classList.toggle('onbo', !!onb);
  $$('#tabs button').forEach(b => b.dataset.v === S.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (h !== last) { const op = $$('details', view).map(d => d.open); view.innerHTML = last = h; $$('details', view).forEach((d, i) => d.open = !!op[i]); }
  crewSoon(); serieSoon();
}
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; render(); } });

let tt;
function toast(msg, label, fn, ms = 6000) {
  $('.toast')?.remove(); clearTimeout(tt);
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.append(msg);
  if (fn) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { fn(); t.remove(); }; t.append(b); } else t.style.paddingRight = '16px';
  (sheet.open ? sheet : gym.open ? gym : document.body).append(t); tt = setTimeout(() => t.remove(), fn ? ms : 3500);
}

// ---------- Blätter ----------
const field = (id, label, v = '', more = 'inputmode="decimal"') => `<label for="${id}">${label}<input id="${id}" value="${esc(v)}" autocomplete="off" ${more}></label>`;
const head = t => `<div class="row"><h2>${t}</h2><button class="ico" data-a="close" aria-label="Schließen">×</button></div>`;
const row = (a, v, ic, t, sub) => `<button class="pick rw" data-a="${a}" data-v="${esc(v)}">${ic}<span>${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>`;
// Große Kachel mit Figur, c = Farbe
const big = (a, v, c, pic, t, sub = '', x = '') => `<button class="kachel ${c} ${/etwa/.test(sub) ? 'kzeit' : ''}" data-a="${a}" data-v="${esc(v)}" ${x ? `data-x="${x}"` : ''}><b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${pic}</button>`;
const OTAB = { mobil: 'Mobilität', kraft: 'Kraft', hiit: 'HIIT', sport: 'Sport' };
let otab = 'mobil', lookY = 0;
const short = n => { const t = n.replace(/^(HIIT|Mobilität) /, ''); return t[0].toUpperCase() + t.slice(1); };
const dayPic = d => d.kind === 'sport' ? sIcon(d.sport) : exIcon(d.ex[0]?.n || 'Hampelmann');
const daySub = d => d.kind === 'sport' ? `${d.min} Minuten` : timed(d) ? (m => `${m} ${m === 1 ? 'Minute' : 'Minuten'}`)(mins(d)) : `${d.ex.length} ${d.ex.length === 1 ? 'Übung' : 'Übungen'}${d.ex.length ? `, etwa\u00a0${dauer(d.ex)}\u00a0Minuten` : ''}`;
function quickTiles(art = otab) {
  if (art === 'sport') { const l = [...new Set([...history().filter(w => w.kind === 'sport' && !isHK(w)).map(w => w.sport), 'Laufen', 'Radfahren', 'Schwimmen', 'Fußball', 'Tennis', 'Wandern', 'Yoga'])].filter(Boolean).slice(0, 7); return l.map((n, i) => big('sport', n, 'rbygrbg'[i], sIcon(n), n, '', 'log')).join('') + big('sports', 'log', 'w', sIcon('Basketball'), 'Mehr Sportarten'); }
  return QUICK[art].map(([k, n]) => { const d = tDay(k); return k === 'home' ? big('heim', '', col(d.color), exIcon(n), short(d.name), `${HEIM.flatMap(h => h[1]).length} Übungen`) : big('look', k, col(d.color), exIcon(n), short(d.name), daySub(d)); }).join('') + (art === 'hiit' ? big('sport', JF, 'r', sIcon(JF), JF, 'Kurs', 'log') + big('course', '', 'w', sIcon(HK), 'Kurs im Gym', 'Nur Zeit eintragen') : '');
}
let lg = null;
const ownSports = () => [...new Set([...(S.plan?.days || []), ...Object.values(S.workouts)].map(x => x.sport))].filter(n => n && !SPORTBY[n]);
const burnTxt = () => { if (!num(lg.min)) return 'Mit der Dauer schätzt die App auch den Verbrauch.'; const k = burn((SPORTBY[lg.sport]?.met || 6) * EFF[lg.eff][1], num(lg.min)); return k ? `Verbrauch: etwa ${fmt(k)} kcal. Das ist ein grober Richtwert, dein Kalorienziel ändert sich dadurch nicht.` : 'Trag dein Körpergewicht ein, dann schätzt die App auch den Verbrauch.'; };
// Woher eine Sportart geöffnet wurde. Schließt man sie ohne Eintrag, geht es dorthin zurück
let lgVon = null;
const zuBlatt = () => { const v = open?.name === 'log' && lgVon; lgVon = null; if (!v || v.name === 'pick' && !gym.open) return closeSheet(); openSheet(v.name, v.arg); sheet.scrollTop = v.y; };
const logSport = (sport, d, nach) => { lgVon = sheet.open && ['other', 'sports', 'pick', 'nach'].includes(open?.name) ? { name: open.name, arg: open.arg, y: sheet.scrollTop } : null; lg = { sport, name: d?.name || sport, color: d?.color || 'g', dayId: d?.id || '', min: d?.min || SPORTBY[sport]?.min || 60, eff: 2, date: nach || (freiLeer() && act.nach) || iso() }; openSheet('log'); };
// Tastenfeld fürs Gewicht: eine Nachkommastelle, das Komma setzt sich bei Bedarf selbst (955 wird 95,5)
let wg = { v: '', d: '' };
// ---------- Körpermaße ----------
// Name, wo gemessen wird
const MASS = {
  br: ['Brust', 'An der breitesten Stelle, auf Höhe der Brustwarzen.'],
  ar: ['Oberarm', 'An der dicksten Stelle, Arm locker hängen lassen. Immer dieselbe Seite.'],
  ta: ['Taille', 'An der schmalsten Stelle, zwischen unterster Rippe und Beckenknochen.'],
  ba: ['Bauch', 'Auf Höhe des Bauchnabels. Nicht einziehen.'],
  hu: ['Hüfte', 'An der breitesten Stelle, einmal um den Po.'],
  ob: ['Oberschenkel', 'An der dicksten Stelle, knapp unter dem Po. Immer dieselbe Seite.'],
  wa: ['Wade', 'An der dicksten Stelle. Immer dieselbe Seite.']
};
// Messbänder auf der Figur: von x, y bis x, y und Durchhang. Ausgerechnet am 3D-Modell, passend zu film/koerper-….webp
const BAND = {
  m: { br: [35.4, 70.4, 84.6, 70.4, 5], ar: [84.6, 75.0, 97.3, 71.5, 3], ta: [39.1, 95.3, 80.9, 95.3, 5], ba: [37.0, 105.5, 83.0, 105.5, 5], hu: [35.4, 125.8, 84.8, 125.8, 6], ob: [60.6, 140.2, 87.3, 138.7, 4], wa: [71.2, 200.3, 88.2, 199.7, 3] },
  w: { br: [38.0, 73.8, 82.0, 73.8, 5], ar: [82.7, 76.7, 91.9, 74.0, 3], ta: [42.2, 96.4, 77.8, 96.4, 5], ba: [38.6, 106.4, 81.4, 106.4, 5], hu: [34.6, 127.8, 85.4, 127.8, 6], ob: [61.9, 141.5, 86.3, 140.6, 4], wa: [67.9, 201.2, 84.7, 200.9, 3] },
  d: { br: [36.4, 70.8, 83.6, 70.8, 5], ar: [83.6, 75.7, 95.4, 72.5, 3], ta: [40.1, 95.4, 79.9, 95.4, 5], ba: [37.4, 105.5, 82.6, 105.5, 5], hu: [35.0, 127.0, 85.0, 127.0, 6], ob: [60.8, 141.4, 87.0, 139.8, 4], wa: [71.3, 201.2, 87.6, 200.5, 3] }
};
let ms = null;
const bodies = () => Object.values(S.body).sort((a, b) => a.date < b.date ? -1 : 1);
const mVal = k => k in ms.t ? ms.t[k] : inp(S.body[ms.d]?.[k]), mOk = k => num(mVal(k)) >= 10 && num(mVal(k)) <= 250;
const mLast = k => bodies().filter(b => b[k] && b.date !== ms.d).at(-1)?.[k];
const mReady = () => Object.keys(ms.t).length > 0;
const mRow = k => { const v = mVal(k), l = mLast(k); return `<span>${MASS[k][0]}</span>${v ? `<b class="num">${v}</b><small>cm</small>` : l ? `<b class="num leer">${fmt(l, 1)}</b><small>cm</small>` : '<b class="num leer">–</b>'}`; };
function massFig(sel, act = 'mpick') {
  const F = BAND[FEM.k];
  const L = ([a, b, c, d, q]) => `M${a} ${b}Q${(a + c) / 2} ${(b + d) / 2 + q} ${c} ${d}`;
  return `<svg class="exi ${FEM.cls}" viewBox="8 0 104 258" role="img" aria-label="Figur: ${MASS[sel][0]} wird hier gemessen"><image href="film/koerper-${FBILD[FEM.k]}.webp" x="8" width="104" height="258"/>
<path class="mband an0" d="${L(F[sel])}"/><path class="mband an1" d="${L(F[sel])}"/>
${Object.keys(MASS).map(k => `<path data-a="${act}" data-v="${k}" d="${L(F[k])}" fill="none" stroke="transparent" stroke-width="13"/>`).join('')}</svg>`;
}
const DEL = 'aria-label="Letzte Ziffer löschen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6.500-7zM12 9.500l5 5M17 9.500l-5 5"/></svg>';
function massSheet() {
  return head('Körpermaße') + `<form data-f="mass" class="mform"><div class="mwrap"><div class="figm">${massFig(ms.k)}</div><div class="mlist" role="group" aria-label="Körperstelle">${Object.keys(MASS).map(k => `<button type="button" data-a="mpick" data-v="${k}" aria-pressed="${k === ms.k}">${mRow(k)}</button>`).join('')}</div></div><p class="mhint" role="status"><b>${MASS[ms.k][0]}:</b> ${MASS[ms.k][1]}</p>
<div class="keys" role="group" aria-label="Tastenfeld">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'del'].map(k => `<button type="button" data-a="key" data-v="${k}" ${k === 'del' ? DEL : k === ',' ? 'aria-label="Komma">,' : '>' + k}</button>`).join('')}</div>
<div class="g2 mfuss"><button type="button" class="btn two" data-a="mnext">Nächste Stelle</button><button class="btn" id="msb" ${mReady() ? '' : 'disabled'}>Speichern</button></div>
<div class="wgp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v14H4zM4 10.500h16M8 3v4M16 3v4"/></svg><span>${nice(ms.d)}</span><input id="m-date" type="date" value="${ms.d}" max="${iso()}" aria-label="Datum" required></div></form>`;
}
function mKey(k) {
  let v = String(mVal(ms.k) || ''); if (ms.neu && k !== 'del') v = ''; ms.neu = false;
  if (k === 'del') v = v.slice(0, -1).replace(/,$/, ''); else if (k === ',') v = v && !v.includes(',') ? v + ',' : v;
  else if (/,\d$/.test(v)) return; else if (v || k !== '0') { v += k; if (!v.includes(',') && +v > 250) v = v.slice(0, -1) + ',' + k; }
  ms.t[ms.k] = v; $(`.mlist [data-v=${ms.k}]`).innerHTML = mRow(ms.k); $('#msb').disabled = !mReady();
}
// Abschnitt auf der Körper-Seite: Figur mit den letzten Werten, Stelle antippen, darunter die Kurve
function massView(w) {
  const all = bodies(), lastOf = x => all.filter(b => b[x]).at(-1)?.[x], k = MASS[S.mk] ? S.mk : lastOf('ta') ? 'ta' : Object.keys(MASS).find(lastOf) || 'ta', p = all.filter(b => b[k]).map(b => ({ d: b.date, v: b[k] })), df = p.length > 1 ? Math.round((p.at(-1).v - p[0].v) * 10) / 10 : 0;
  return `<section class="sec"><div class="row"><h2>Körpermaße</h2><button class="btn two" data-a="sheet" data-v="mass" data-x="${k}">Eintragen</button></div>
<div class="mwrap kpm"><div class="figm">${massFig(k, 'mshow')}</div><div class="mlist" role="group" aria-label="Körperstelle">${Object.keys(MASS).map(x => { const v = lastOf(x); return `<button data-a="mshow" data-v="${x}" aria-pressed="${x === k}"><span>${MASS[x][0]}</span>${v ? `<b class="num">${fmt(v, 1)}</b><small>cm</small>` : '<b class="num leer">–</b>'}</button>`; }).join('')}</div></div>
${p.length > 1 ? chart('mass', p.slice(-120), w, { unit: 'cm' }) + `<small>${MASS[k][0]}: ${df ? `${fmt(Math.abs(df), 1)} cm ${df < 0 ? 'weniger' : 'mehr'}` : 'unverändert'} seit ${day(p[0].d).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}.</small>` : `<p class="empty">${p.length ? `${MASS[k][0]}: Ab dem zweiten Eintrag siehst du hier deine Kurve.` : all.length ? `${MASS[k][0]}: noch nicht gemessen.` : 'Miss alle paar Wochen nach. So siehst du Fortschritte, die die Waage nicht zeigt.'}</p>`}${all.length ? '<button class="link kpw" data-a="sheet" data-v="masses">Alle Werte</button>' : ''}</section>`;
}
const wgOk = () => num(wg.v) >= 20 && num(wg.v) <= 400;
const wgShow = () => `<span class="num ${wg.v ? '' : 'leer'}">${wg.v || '0,0'}</span> kg`;
// ---------- Challenge mit Freunden ----------
// Läuft über Firebase, direkt über die Web-Schnittstelle ohne Zusatzpaket. Der Schlüssel ist öffentlich, geschützt wird alles über die Zugriffsregeln (firestore.rules).
// In die Gruppe geht nur: Name, Trainings dieser Woche, Wochenziel, letzter Trainingstag, Serie, das Ergebnis der letzten Woche und wen man angefeuert hat.
const FB = { key: 'AIzaSyAJ54pibdKVheWtcMhXZspid9kg7YteYnk', db: 'https://firestore.googleapis.com/v1/projects/gymtracker-b06a2/databases/(default)/documents' };
const CKEY = 'gymlog-gruppe', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
let crew = {}, cTok = '', cEnd = 0, cBusy = false, cT = null, cAt = 0, cInv = '';
try { crew = JSON.parse(localStorage.getItem(CKEY)) || {}; } catch {}
const crewSave = () => { try { localStorage.setItem(CKEY, JSON.stringify(crew)); } catch {} };
const codeTxt = c => c.slice(0, 4) + ' ' + c.slice(4);
// Nimmt den Code allein oder die ganze Einladung
const codeIn = t => { const u = String(t || '').toUpperCase(), m = /(?:GRUPPE|LISTE)=([A-Z2-9]{8})/.exec(u) || /CODE:\s*([A-Z2-9]{4}\s?[A-Z2-9]{4})/.exec(u), c = (m ? m[1] : u).replace(/[\s-]/g, ''); return /^[A-HJ-NP-Z2-9]{8}$/.test(c) ? c : ''; };
const iosTab = () => /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches;

async function fbPost(url, body, form) {
  const r = await fetch(url + '?key=' + FB.key, { method: 'POST', headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' }, body: form ? new URLSearchParams(body) : JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error?.message || 'Fehler'), { status: r.status }); return j;
}
let cHol = null; // mehrere Anfragen zugleich teilen sich eine Anmeldung
const crewTok = () => cTok && Date.now() < cEnd ? Promise.resolve(cTok) : cHol ||= crewHol().finally(() => cHol = null);
async function crewHol() {
  if (crew.rt) { const j = await fbPost('https://securetoken.googleapis.com/v1/token', { grant_type: 'refresh_token', refresh_token: crew.rt }, true); cTok = j.id_token; crew.rt = j.refresh_token; crew.uid = j.user_id; cEnd = Date.now() + (j.expires_in - 120) * 1000; }
  else { const j = await fbPost('https://identitytoolkit.googleapis.com/v1/accounts:signUp', { returnSecureToken: true }); cTok = j.idToken; crew.rt = j.refreshToken; crew.uid = j.localId; cEnd = Date.now() + (j.expiresIn - 120) * 1000; }
  crewSave(); return cTok;
}
const enc = o => ({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v }])) });
const dec = d => Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, 'integerValue' in v ? +v.integerValue : String(v.stringValue ?? '')]));
async function fb(method, path, data) {
  const t = await crewTok(), r = await fetch(FB.db + path, { method, headers: { Authorization: 'Bearer ' + t, ...(data ? { 'Content-Type': 'application/json' } : {}) }, ...(data ? { body: JSON.stringify(enc(data)) } : {}) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error?.message || 'Fehler'), { status: r.status }); return j;
}

const pct = (d, g) => Math.min(100, Math.round(d / Math.max(1, g) * 100));
// Anfeuern: einmal am Tag je Person, mit einem Zeichen. Gespeichert als „an:Zeichen:Zeitpunkt“ beim eigenen Stand.
const FIRE = { f: ['🔥', 'Du brennst!', 'r'], a: ['👏', 'Applaus!', 'y'], m: ['💪', 'Weiter so!', 'b'] };
// cheerTag: heute geschickt, danach geht es erst morgen wieder. cheerNow: seit gestern, damit ein Zeichen vom späten Abend morgens noch ankommt.
const cheerAt = v => parseInt(String(v).split(':')[1], 36) || 0, cheerSeit = (v, d) => !!FIRE[String(v)[0]] && cheerAt(v) >= day(d).getTime();
const cheerTag = v => cheerSeit(v, iso()), cheerNow = v => cheerSeit(v, shift(iso(), -1)), cheerZu = id => cheerTag(crew.ch?.[id]);
const cheers = () => (crew.list || []).flatMap(x => (x.id === crew.uid ? Object.entries(crew.ch || {}) : String(x.c || '').split(',').map(e => { const i = e.indexOf(':'); return [e.slice(0, i), e.slice(i + 1)]; })).filter(([to, v]) => to && cheerNow(v)).map(([to, v]) => ({ from: x.id, name: x.n, to, v, k: v[0] })));
const cheerNew = () => cheers().filter(c => c.to === crew.uid && c.from !== crew.uid && crew.seen?.[c.from] !== c.v).sort((a, b) => cheerAt(b.v) - cheerAt(a.v));
// Auftritt beim Anfeuern: großes Zeichen in der Mitte, viele kleine steigen auf. Ohne Text = selbst verschickt.
function jubel(ks, txt = '') {
  const alt = [...document.querySelectorAll('.jub')]; if (txt) alt.forEach(x => x.remove()); else if (alt.length > 3) alt[0].remove(); const b = document.createElement(txt ? 'button' : 'div'), z = (a, b) => (a + Math.random() * (b - a)).toFixed(2), em = ks.map(k => FIRE[k][0]);
  b.className = `jub j${ks[0]} ${txt ? 'an' : ''}`;
  b.innerHTML = `<span aria-hidden="true">${[...Array(txt ? 26 : 14)].map((_, i) => `<i style="left:${txt ? (i % 2 ? z(84, 93) : z(-3, 5)) : z(2, 90)}%;font-size:${z(22, txt ? 40 : 50)}px;--w:${txt ? z(-10, 10) : z(-40, 40)}px;animation-duration:${z(1.9, 3.1)}s;animation-delay:${z(0, txt ? 1.5 : .5)}s">${em[i % em.length]}</i>`).join('')}</span><span class="jz" aria-hidden="true">${em.join('')}</span>${txt ? `<b role="status">${esc(txt)}</b><small>${cheerNew().some(c => !cheerZu(c.from)) ? 'Antippen und antworten' : 'Antippen'}</small>` : ''}`;
  if (txt) b.onclick = () => { b.remove(); CREW_A.crewopen(); };
  (sheet.open ? sheet : document.body).append(b); setTimeout(() => b.remove(), txt ? 4600 : 2600);
}
function cheerTell() {
  const l = cheerNew(), k = l.map(c => c.from + c.v).join(), n = l.map(c => c.name); if (!l.length || k === crew.told || sheet.open && open?.name !== 'crew' || document.hidden) return;
  const ks = [...new Set(l.map(c => c.k))], txt = n.length === 1 ? `${n[0]} feuert dich an!` : n.length === 2 ? `${n[0]} und ${n[1]} feuern dich an!` : `${n.length} aus deiner Gruppe feuern dich an!`;
  crew.told = k; crewSave(); if (gym.open) toast(ks.map(k => FIRE[k][0]).join('') + ' ' + txt); else jubel(ks, txt); // im Training nur eine kleine Meldung
}
function crewMe() {
  const st = streak(), m = monday(iso()), prev = st.list.find(x => x.m === shift(m, -7)), days = history().map(w => w.date).filter(d => d <= iso()).sort();
  const c = Object.entries(crew.ch || {}).filter(([, v]) => cheerNow(v)).map(([id, v]) => id + ':' + v).join(',');
  return { n: crew.name, w: m, d: Math.min(99, st.now.n), g: soll(), t: days.at(-1) || '', s: Math.min(9999, st.cur), l: prev ? prev.ok ? 100 : Math.min(99, pct(prev.n, S.settings.weeks?.[prev.m] || soll())) : 0, ...(c ? { c } : {}) };
}
const crewList = () => {
  const m = monday(iso()), p = shift(m, -7);
  return (crew.list || []).map(x => ({ ...x, me: x.id === crew.uid, d: x.w === m ? x.d : 0, last: x.w === m ? x.l : x.w === p ? pct(x.d, x.g) : 0 })).map(x => ({ ...x, p: pct(x.d, x.g) })).sort((a, b) => b.p - a.p || b.s - a.s || a.n.localeCompare(b.n, 'de'));
};
const crewLast = () => { const l = crewList(), top = Math.max(0, ...l.map(x => x.last)); return l.length > 1 && top ? l.filter(x => x.last === top).map(x => x.me ? 'du' : x.n) : []; };

function crewGone() { crewFort(); if (/^crew/.test(open?.name)) closeSheet(); render(); toast('Du bist nicht mehr in der Gruppe.'); }
const crewDoc = d => { const x = dec(d), n = v => Math.max(0, Math.round(+v || 0)); return { id: d.name.split('/').pop(), n: (x.n || 'Ohne Namen').slice(0, 30), w: x.w || '', d: n(x.d), g: Math.max(1, n(x.g)), t: x.t || '', s: n(x.s), l: Math.min(100, n(x.l)), c: String(x.c || '').slice(0, 4000), at: n(x.at) }; };
async function crewPull() {
  if (!crew.code) return; const code = crew.code, j = await fb('GET', `/groups/${code}/members?pageSize=100`); if (crew.code !== code) return;
  const list = (j.documents || []).map(crewDoc);
  cAt = Date.now(); if (!list.some(x => x.id === crew.uid)) return crewGone();
  crew.list = list; crewSave(); render(); if (open?.name === 'crew') redraw(); cheerTell();
}
// Live: Solange die App offen ist, alle paar Sekunden nur nach geänderten Einträgen fragen. Wird die App nicht benutzt oder läuft ein Training, seltener.
// Alle drei Minuten kommt die ganze Gruppe, damit auch auffällt, wenn jemand gegangen ist oder eine Uhr falsch geht.
let lT, lErr = 0, lTouch = Date.now(), lBusy = false;
function crewLive(ms) {
  clearTimeout(lT); if (!crew.code || !S.local || document.hidden) return;
  lT = setTimeout(crewTick, ms ?? (lErr ? Math.min(60000, 5000 * 2 ** lErr) : gym.open ? 12000 : Date.now() - lTouch > 180000 ? 20000 : 4000));
}
async function crewTick() {
  if (lBusy) return; if (cBusy) return crewLive(1000); lBusy = true;
  try { if (Date.now() - cAt > 180000 || !crew.list?.length) await crewPull(); else await crewNews(); lErr = 0; } catch { lErr = Math.min(5, lErr + 1); }
  lBusy = false; cheerTell(); crewLive();
}
async function crewNews() {
  const code = crew.code, ab = Math.max(0, Math.min(Date.now(), Math.max(...crew.list.map(x => x.at || 0))) - 30000);
  const r = await fetch(`${FB.db}/groups/${code}:runQuery`, { method: 'POST', headers: { Authorization: 'Bearer ' + await crewTok(), 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'members' }], where: { fieldFilter: { field: { fieldPath: 'at' }, op: 'GREATER_THAN', value: { integerValue: String(ab) } } }, limit: 100 } }) });
  if (!r.ok) throw Object.assign(new Error('Fehler'), { status: r.status }); const j = await r.json(); if (crew.code !== code) return;
  let neu = false; const list = [...crew.list];
  j.filter(x => x.document).map(x => crewDoc(x.document)).forEach(x => { const i = list.findIndex(y => y.id === x.id); if (i < 0) list.push(x); else if (JSON.stringify(list[i]) === JSON.stringify(x)) return; else list[i] = x; neu = true; });
  if (!neu) return; crew.list = list; crewSave(); render(); if (open?.name === 'crew') redraw();
}
document.addEventListener('pointerdown', () => { const lang = Date.now() - lTouch > 180000; lTouch = Date.now(); if (lang) crewLive(300); }, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(lT); serieSync(); } else { lTouch = Date.now(); lErr = 0; crewLive(200); pushLook(); liAlle(); sichBald(); } });
addEventListener('online', () => { lErr = 0; crewLive(500); liAlle(); });
// Eigenen Stand senden, wenn sich etwas geändert hat, danach die Gruppe neu laden
async function crewSync(force) {
  if (!crew.code || cBusy) return; const me = crewMe(), k = JSON.stringify(me); if (!force && k === crew.sent && Date.now() - cAt < 60000) return;
  cBusy = true;
  try {
    if (k !== crew.sent) { const code = crew.code; await fb('PATCH', `/groups/${code}/members/${crew.uid}?currentDocument.exists=true`, { ...me, at: Date.now() }); if (crew.code === code) { crew.sent = k; crewSave(); } }
    pushSend(); await crewPull();
  } catch (e) { cAt = Date.now(); if (e.status === 404) crewGone(); } // ohne Netz: beim nächsten Öffnen wieder
  cBusy = false;
}
// Mehrere Tipper hintereinander gehen zusammen raus. Ohne Netz bleibt es gespeichert und geht beim nächsten Abgleich mit.
let fT;
function cheerSend() {
  clearTimeout(fT); fT = setTimeout(async () => {
    if (!crew.code) return; if (cBusy) return cheerSend(); const me = crewMe(), k = JSON.stringify(me), code = crew.code; if (k === crew.sent) return pushSend();
    cBusy = true;
    try { await fb('PATCH', `/groups/${code}/members/${crew.uid}?currentDocument.exists=true`, { ...me, at: Date.now() }); if (crew.code === code) { crew.sent = k; crewSave(); } pushSend(); }
    catch (e) { if (e.status === 404) crewGone(); else toast('Gerade keine Verbindung. Dein Anfeuern geht später raus.'); }
    cBusy = false;
  }, 700);
}
// ---------- Nachricht aufs Handy beim Anfeuern ----------
// Ist die App zu, schickt ein kleiner Dienst (dienst/worker.js) die Nachricht. Er kennt nur die Push-Adresse dieses Handys.
const PUSH = { url: 'https://gymtracker-push.klanghelden.workers.dev/', key: 'BBpaqpqI_srIUOAtYuE-pzenqo-lmo6tdbWV1C235cxsckW_iqDc3GhaGrjnmwox5X1_NFuCCahHuxUujEXlT3s' };
let psB = false;
const pushCan = () => S.local && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
// Zwei Arten: f = Anfeuern, s = Serie in Gefahr. Wer vor Version 82 eingeschaltet hat, wollte nur das Anfeuern.
const pushWill = k => crew.pw ? !!crew.pw[k] : k === 'f' && !!crew.push;
const pushOn = (k = 'f') => pushCan() && !!crew.push && Notification.permission === 'granted' && pushWill(k);
async function pushSet(k, an) {
  const alt = crew.pw, pw = { f: +pushWill('f'), s: +pushWill('s'), [k]: +an }; if (!pw.f && !pw.s) return pushAus();
  crew.pw = pw; crewSave(); try { await pushAbo(); } catch (e) { if (alt) crew.pw = alt; else delete crew.pw; crewSave(); throw e; }
  await serieSync();
}
// Der Tag, an dem die Serie reißt, wenn dann nicht trainiert wird: Es fehlen genau so viele Einheiten, wie die Woche noch Tage hat. Ohne Serie keine Erinnerung.
function serieTag() {
  const st = streak(), t = iso(), m = monday(t), g = Math.min(7, st.now.ok ? Math.max(1, wo(shift(m, 7))?.week.filter(Boolean).length || 0) : soll()), n = st.now.ok ? g : g - st.now.n, d = shift(st.now.ok ? shift(m, 7) : m, 7 - n);
  return st.cur && n > 0 && d >= t ? { d, w: st.cur, n } : { d: '' };
}
let sT, sB = false;
async function serieSync() {
  clearTimeout(sT); if (sB || !crew.push || !pushWill('s') && !crew.sr) return; const x = pushOn('s') ? serieTag() : { d: '' }, k = JSON.stringify(x); if (k === (crew.sr || '{"d":""}')) return;
  sB = true; try { await pushPost('serie', x); if (x.d) crew.sr = k; else delete crew.sr; crewSave(); } catch {} sB = false;
}
const serieSoon = () => { if (!crew.push || !crew.pw?.s && !crew.sr) return; clearTimeout(sT); sT = setTimeout(serieSync, 400); };
async function pushPost(weg, data) { const r = await fetch(PUSH.url + weg, { method: 'POST', keepalive: true, headers: { Authorization: 'Bearer ' + await crewTok(), 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); if (!r.ok) throw Object.assign(new Error('Fehler'), { status: r.status }); }
async function pushAbo() {
  const reg = await navigator.serviceWorker.ready; let s = await reg.pushManager.getSubscription(); const k = s?.options?.applicationServerKey;
  if (s && k && btoa(String.fromCharCode(...new Uint8Array(k))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') !== PUSH.key) { await s.unsubscribe(); s = null; }
  s ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: PUSH.key });
  await pushPost('an', { sub: s.toJSON(), f: +pushWill('f') }); crew.push = { e: s.endpoint, at: Date.now() }; crewSave();
}
// Wer in einer Gruppe ist und es noch nicht an hat, wird beim Öffnen gefragt: einmal, und nach einer Woche noch ein letztes Mal
const serFrage = () => pushCan() && !!S.plan && !pushOn('s') && Notification.permission !== 'denied' && !crew.sfr && crew.pfr?.am !== iso() && localStorage.getItem(NEU + '-am') !== iso() && streak().cur > 0;
const pushFrage = () => !!crew.code && pushCan() && !pushOn() && Notification.permission !== 'denied' && (crew.pfr?.n || 0) < 2 && (!crew.pfr || shift(crew.pfr.am, 7) <= iso());
// Beim Öffnen: Adresse einmal pro Woche auffrischen, damit sie nicht verfällt, und alte Nachrichten wegräumen
async function pushLook() {
  if (!pushCan()) return;
  try {
    const reg = await navigator.serviceWorker.ready; if (!document.hidden) (await reg.getNotifications()).forEach(n => n.close());
    if (!pushOn() && !pushOn('s')) return; const s = await reg.pushManager.getSubscription(); if (!s || s.endpoint !== crew.push.e || Date.now() - crew.push.at > 6048e5) await pushAbo(); await serieSync();
  } catch {}
}
async function pushAus() { const e = crew.push?.e; delete crew.push; delete crew.pw; delete crew.sr; crewSave(); try { if (e) await pushPost('aus', { endpoint: e }); } catch {} try { await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe(); } catch {} }
// Gruppe weg: nur die Anmeldung und eine eingeschaltete Erinnerung für die Serie bleiben
function crewFort() {
  const { rt, uid, name, push, sr, sfr } = crew, s = !!push && pushWill('s'); if (push && !s) pushAus();
  crew = { rt, uid, name, ...(sfr ? { sfr } : {}), ...(s ? { push, pw: { f: 0, s: 1 }, sr } : {}) }; crewSave(); if (s) pushAbo().catch(() => {});
}
// Erst wenn das Anfeuern in der Gruppe steht, darf die Nachricht raus
function pushSend() { const l = crew.psh || [], g = crew.code; if (!l.length || !g) return; delete crew.psh; crewSave(); l.forEach(to => pushPost('feuer', { g, to }).catch(() => {})); }
// Unter dem Kalender im Verlauf
const serBox = () => !pushCan() || Notification.permission === 'denied' ? '' : pushOn('s') ? '<p class="pshl"><span>Erinnerung am Abend ist an</span><button class="link" data-a="serpushoff">Ausschalten</button></p>' : '<button class="btn two wide" style="margin-top:14px" data-a="sheet" data-v="serpush">Erinnern, bevor die Serie reißt</button>';
const pushBox = () => {
  if (!S.local) return ''; if (pushOn()) return '<p class="pshl"><span>Benachrichtigungen sind an</span><button class="link" data-a="crewpushoff">Ausschalten</button></p>';
  const t = !pushCan() ? iosTab() ? 'Leg die App dafür auf deinen Home-Bildschirm: in Safari auf „Teilen“, dann „Zum Home-Bildschirm“.' : '' : Notification.permission === 'denied' ? 'Benachrichtigungen sind für diese App gesperrt. Erlaube sie in den Einstellungen deines Handys unter „Mitteilungen“.' : 'Auch wenn die App zu ist.';
  return t ? `<div class="bk pshb"><h3>Sofort sehen, wer dich anfeuert</h3><p>${t}</p>${pushCan() && Notification.permission !== 'denied' ? `<button class="btn wide" data-a="crewpush" ${psB ? 'disabled' : ''}>${psB ? 'Einen Moment …' : 'Benachrichtigungen einschalten'}</button>` : ''}</div>` : '';
};
const crewSoon = () => { if (!crew.code || !S.local) return; clearTimeout(cT); cT = setTimeout(crewSync, 900); };
// Gruppe im Backup: mit uid und Anmeldung bleibt man auf einem neuen Handy dieselbe Person und steht nicht doppelt in der Liste
const crewOut = () => crew.code && crew.rt ? { code: crew.code, title: crew.title, owner: crew.owner, uid: crew.uid, rt: crew.rt, name: crew.name, ch: crew.ch || {}, seen: crew.seen || {} } : null;
function crewParse(c) {
  if (!c || !/^[A-HJ-NP-Z2-9]{8}$/.test(c.code) || !/^[\w-]{10,128}$/.test(c.uid) || typeof c.rt !== 'string' || c.rt.length < 20 || c.rt.length > 4000) return null;
  const t = (v, n) => String(v ?? '').slice(0, n), m = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => /^[\w-]{10,128}$/.test(k) && /^[a-z]:[0-9a-z]{1,12}(:\d{1,2}(\.\d{1,2}){2})?$/.test(v)).slice(0, 100));
  return { code: c.code, title: t(c.title, 40) || 'Challenge', owner: t(c.owner, 128), uid: c.uid, rt: c.rt, name: t(c.name, 30) || 'Ohne Namen', ch: m(c.ch), seen: m(c.seen) };
}
const crewCan = c => !!c && S.local && (!crew.code || crew.code === c.code && crew.uid !== c.uid);
async function crewBack(c) {
  if (!crewCan(c)) return; for (let i = 0; cBusy && i < 80; i++) await new Promise(r => setTimeout(r, 100));
  cBusy = true; if (crew.code) try { await fb('DELETE', `/groups/${crew.code}/members/${crew.uid}`); } catch {}
  const pw = crew.push && { f: +pushWill('f'), s: +pushWill('s') }; if (pw) try { await pushPost('aus', { endpoint: crew.push.e }); } catch {} // dieses Handy gehört jetzt zur Person aus dem Backup
  crew = { ...c, list: [], sent: '', ...(crew.sfr ? { sfr: 1 } : {}), ...(pw ? { pw } : {}) }; cTok = ''; cEnd = 0; cAt = 0; crewSave(); cBusy = false; render(); crewSync(true); crewLive(); if (pw) pushAbo().then(serieSync).catch(() => {});
}
const crewErr = e => toast(e?.status === 404 ? 'Diese Gruppe gibt es nicht. Prüf den Code.' : e?.status === 429 ? 'Gerade ist zu viel los. Versuch es später nochmal.' : navigator.onLine === false || !e?.status ? 'Keine Verbindung. Versuch es gleich nochmal.' : 'Das hat nicht geklappt. Versuch es gleich nochmal.');
async function crewEnter(code, name, title) {
  crew.name = name; const old = crew.code; if (old) return toast('Du bist schon in einer Gruppe.');
  await crewTok();
  if (title) await fb('POST', `/groups?documentId=${code}`, { name: title, owner: crew.uid, at: Date.now() });
  const g = dec(await fb('GET', '/groups/' + code)), me = crewMe();
  await fb('PATCH', `/groups/${code}/members/${crew.uid}`, { ...me, at: Date.now() });
  Object.assign(crew, { code, title: (g.name || 'Challenge').slice(0, 40), owner: g.owner, sent: JSON.stringify(me), list: [] }); crewSave(); cInv = '';
  await crewPull().catch(() => {}); crewLive();
}
function crewStart() {
  if (!S.local) return;
  const look = () => {
    const c = /(gruppe|liste)=/i.test(location.hash) && codeIn(location.hash); if (!c) return; const l = /liste=/i.test(location.hash); window.history.replaceState(null, '', location.pathname + location.search);
    if (l) { const da = li.l.some(L => L.c === c); if (da) { li.an = c; liMerk(); } else liInv = c; if (!gym.open) openSheet(da ? 'shop' : 'listjoin'); return; }
    if (crew.code === c) return; cInv = c; if (!gym.open) openSheet(crew.code ? 'crew' : 'crewjoin'); };
  addEventListener('hashchange', look); look(); crewSync(true); crewLive(); pushLook(); liAlle();
}

const CUPI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.500H3.500C3.500 9 5 10.500 7.300 10.800M17 5.500h3.500c0 3.500-1.500 5-3.800 5.300M12 14v4M8 20.500h8M9.500 20.500c0-1.500 1-2.500 2.500-2.500s2.500 1 2.500 2.500"/></svg>';
const FLAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c.5 3.500 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2 .9-3.500 2-4.500.2 1.500.9 2.300 1.700 2.500C9.800 9 10.300 5.500 12 3z"/></svg>';
const crewRows = kick => {
  const ch = cheers(), many = !kick && crewList().length > 1;
  return `<ol class="crew">${crewList().map((x, i) => {
    const got = Object.keys(FIRE).filter(k => ch.some(c => c.to === x.id && c.from !== crew.uid && c.k === k && cheerTag(c.v))), sent = cheerZu(x.id) ? FIRE[crew.ch[x.id][0]][0] : '';
    return `<li class="${x.me ? 'me' : ''}"><i class="p${x.p ? i + 1 : 0}">${i + 1}</i><div><p><b>${esc(x.n)}</b>${x.t === iso() ? '<span class="tod">Heute trainiert</span>' : ''}<span class="cz"><b class="num">${Math.min(x.d, x.g)}</b> von ${x.g}</span></p><div class="bar ${x.p >= 100 ? 'hit' : ''}"><b style="width:${x.p}%"></b></div>${got.length ? `<p class="fh" aria-label="Heute angefeuert">${got.map(k => `<span>${FIRE[k][0]}</span>`).join('')}</p>` : ''}</div>${kick === true && !x.me ? `<button class="ico" data-a="crewkick" data-v="${esc(x.id)}" aria-label="${esc(x.n)} entfernen">×</button>` : many ? x.me ? '<span class="fire"></span>' : `<button class="fire ${sent ? 'on' : ''}" data-a="${sent ? 'crewheute' : 'sheet'}" data-v="${sent ? esc(x.id) : 'crewfire'}" data-x="${esc(x.id)}" aria-label="${esc(x.n)} ${sent ? 'heute schon angefeuert' : 'anfeuern'}">${sent || FLAME}</button>` : ''}</li>`;
  }).join('')}</ol>`;
};
const cheerCard = () => { const l = cheerNew(); return l.length ? `<div class="anf"><ul>${l.slice(0, 5).map(c => `<li><span class="emo">${FIRE[c.k][0]}</span><b>${esc(c.name)} feuert dich an</b>${cheerZu(c.from) ? '' : `<button class="btn" data-a="crewback" data-v="${esc(c.from)}">Antworten</button>`}</li>`).join('')}</ul><button class="ico" data-a="crewseen" aria-label="Ausblenden">×</button></div>` : ''; };
// Auf der Startseite nur eine schmale Zeile, alles andere liegt im Blatt dahinter
function crewHome() {
  if (!S.local) return '';
  const l = crewList(), me = l.findIndex(x => x.me), n = crew.code ? cheerNew() : [];
  const t = !crew.code ? '' : n.length ? `${FIRE[n[0].k][0]} ${n.length === 1 ? `${esc(n[0].name)} feuert dich an` : `${n.length} feuern dich an`}` : l.length < 2 ? 'Freunde einladen' : l.some(x => x.p) ? `Platz ${me + 1} von ${l.length}` : 'Noch alles offen';
  return `<button class="crz ${n.length ? 'neu' : ''}" data-a="${crew.code ? 'crewopen' : 'sheet'}" data-v="crewnew">${CUPI}<b>${crew.code ? 'Challenge' : 'Challenge mit Freunden'}</b><span>${t}</span><svg class="pfeil" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;
}
const crewSees = '<p class="mut" style="font-size:14px;margin-top:14px">Deine Gruppe sieht deinen Namen, deine Trainings pro Woche und deine Serie. Gewicht und Essen bleiben auf deinem Handy.</p>';
const crewName = () => field('cr-n', 'Dein Name', crew.name || S.settings.name || '', 'maxlength="30" required');
const CREW_SH = {
  crewnew: () => head('Challenge') + `<div class="bigs"><button class="kachel y" data-a="sheet" data-v="crewmake"><b>Gruppe starten</b><small>Und Freunde einladen</small>${exIcon('Hampelmann')}</button><button class="kachel b" data-a="sheet" data-v="crewjoin"><b>Mitmachen</b><small>Mit einem Code</small>${exIcon('Skater Jumps')}</button></div><p class="mut" style="margin-top:14px">Es zählt dein eigener Plan. Wer seine Woche schafft, hat den Balken voll, egal ob mit zwei oder sechs Trainings.</p>`,
  serpush: () => { const st = streak(); return head('Rette deine Serie') + `<div class="pshn" aria-hidden="true"><img src="icon-192.png" alt=""><p><b>Deine Serie ist in Gefahr</b><span>Trainiere heute noch, dann bleibt sie.</span></p><small>18:00</small></div>${Notification.permission === 'denied' ? '<p class="mut">Benachrichtigungen sind für diese App gesperrt. Erlaube sie in den Einstellungen deines Handys unter „Mitteilungen“.</p>' : `<p class="mut">${st.cur ? `Du hast ${wochen(st.cur)} am Stück geschafft. ` : ''}Ich melde mich abends um 18 Uhr, aber nur, wenn du an dem Tag trainieren musst, damit deine Serie hält.</p><button class="btn wide" data-a="serpush" ${psB ? 'disabled' : ''}>${psB ? 'Einen Moment …' : 'Erinnerung einschalten'}</button><button class="btn two wide" data-a="close">Nein danke</button>`}`; },
  crewpush: () => { const x = crewList().find(x => !x.me); return head('Anfeuern aufs Handy') + `<div class="pshn" aria-hidden="true"><img src="icon-192.png" alt=""><p><b>${esc(x?.n || 'Jemand')} feuert dich an!</b><span>🔥 Du brennst!</span></p><small>jetzt</small></div>${Notification.permission === 'denied' ? '<p class="mut">Benachrichtigungen sind für diese App gesperrt. Erlaube sie in den Einstellungen deines Handys unter „Mitteilungen“.</p>' : `<p class="mut">Du siehst sofort, wenn dich jemand aus deiner Gruppe anfeuert. Auch wenn die App zu ist.</p><button class="btn wide" data-a="crewpush" ${psB ? 'disabled' : ''}>${psB ? 'Einen Moment …' : 'Benachrichtigungen einschalten'}</button><button class="btn two wide" data-a="close">Später</button>`}`; },
  crewmake: () => head('Gruppe starten') + `<form data-f="crewmake">${field('cr-t', 'Name der Gruppe', '', 'maxlength="40" placeholder="Zum Beispiel: Die Starken" required')}${crewName()}${crewSees}<button class="btn wide">Gruppe starten</button></form>`,
  crewjoin: m => cInv && iosTab() && m !== 'hier' ? head('Du bist eingeladen!') + `<p>Dein Code:</p><p class="num big ccode">${codeTxt(cInv)}</p><button class="btn two wide" data-a="crewcopy" data-v="${cInv}">Code kopieren</button><ol class="steps"><li>Leg die App auf deinen Home-Bildschirm: in Safari auf „Teilen“, dann „Zum Home-Bildschirm“. Hast du sie schon, überspring das.</li><li>Öffne die App dort.</li><li>Tippe auf „Challenge mit Freunden“, dann „Mitmachen“, und gib den Code ein.</li></ol><p style="text-align:center;margin-top:12px"><button class="link" data-a="sheet" data-v="crewjoin" data-x="hier">Lieber hier im Browser mitmachen</button></p>`
    : head(cInv ? 'Du bist eingeladen!' : 'Mitmachen') + `<form data-f="crewjoin">${field('cr-c', 'Code aus der Einladung', cInv ? codeTxt(cInv) : '', 'autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="ABCD EFGH" required')}${crewName()}${crewSees}<button class="btn wide">Mitmachen</button></form>`,
  crew: () => { if (!crew.code) return head('Challenge'); const w = crewLast(); return head(esc(crew.title)) + (cInv ? '<p class="note" style="border-radius:10px;margin-top:12px;padding:12px">Du hast eine neue Einladung. Verlass zuerst diese Gruppe und öffne den Link dann noch einmal.</p>' : '') + cheerCard() + (pushOn() ? '' : pushBox()) + crewRows() + (w.length ? `<p class="suml">Letzte Woche vorn: <b>${esc(w.join(', '))}</b></p>` : '') + `<div class="cinv"><small>Code zum Mitmachen</small><p class="num ccode">${codeTxt(crew.code)}</p></div><button class="btn wide" data-a="crewshare">Freunde einladen</button><p style="text-align:center;margin-top:10px"><button class="link" data-a="sheet" data-v="crewleave">Gruppe verlassen</button>${crew.owner === crew.uid && crewList().length > 1 ? ' <button class="link" data-a="sheet" data-v="crewedit">Personen entfernen</button>' : ''}</p>${pushOn() ? pushBox() : ''}`; },
  crewedit: () => head('Personen entfernen') + crewRows(true) + '<button class="btn two wide" style="margin-top:14px" data-a="sheet" data-v="crew">Zurück</button>',
  crewfire: id => { const x = crewList().find(x => x.id === id); return head(`${esc(x?.n || '')} anfeuern`) + (cheerZu(id) ? '<p class="mut">Heute schon angefeuert. Morgen geht es wieder.</p>' : `<div class="fires">${Object.entries(FIRE).map(([k, [e, t, c]]) => `<button class="kachel ${c}" data-a="crewfire" data-v="${esc(id)}" data-x="${k}"><span class="emo">${e}</span><b>${t}</b></button>`).join('')}</div>`) + `<button class="btn two wide" style="margin-top:10px" data-a="sheet" data-v="crew">Zurück</button>`; },
  crewleave: () => head('Gruppe verlassen?') + '<p>Dein Name und dein Stand werden aus der Gruppe gelöscht. Deine Trainings in der App bleiben.</p><button class="btn wide" data-a="crewleave">Verlassen</button><button class="btn two wide" data-a="sheet" data-v="crew">Zurück</button>',
  crewkick: id => { const x = crewList().find(x => x.id === id); return head(`${esc(x?.n || '')} entfernen?`) + `<p>Der Name und der Stand verschwinden aus der Gruppe. Mit dem Code kann man wieder mitmachen.</p><button class="btn wide" data-a="crewkick" data-v="${esc(id)}" data-x="ja">Entfernen</button><button class="btn two wide" data-a="sheet" data-v="crew">Zurück</button>`; }
};
const cheerSeen = id => { const o = {}; cheers().filter(c => c.to === crew.uid && c.from !== crew.uid).forEach(c => { if (!id || c.from === id) o[c.from] = c.v; else if (crew.seen?.[c.from]) o[c.from] = crew.seen[c.from]; }); crew.seen = o; crewSave(); render(); };
async function pushTap(k, blatt, gut) {
  if (psB || !open) return; const ask = Notification.requestPermission(); psB = true; let t = '', da = false; redraw(); // die Frage muss direkt aus dem Antippen kommen
  try { if (await ask === 'granted') { await pushSet(k, 1); da = true; t = gut; } } catch { t = 'Das hat nicht geklappt. Versuch es gleich nochmal.'; }
  psB = false; if (open?.name === blatt && da) closeSheet(); else if (/^(crew|crewpush|serpush)$/.test(open?.name)) redraw(); render(); if (t) toast(t);
}
const CREW_A = {
  crewpush() { return pushTap('f', 'crewpush', 'Eingeschaltet. Du siehst jetzt sofort, wer dich anfeuert.'); },
  async crewpushoff() { try { await pushSet('f', 0); toast('Benachrichtigungen sind aus.'); } catch (e) { crewErr(e); } if (open?.name === 'crew') redraw(); },
  serpush() { return pushTap('s', 'serpush', 'Eingeschaltet. Ich passe auf deine Serie auf.'); },
  async serpushoff() { try { await pushSet('s', 0); toast('Die Erinnerung ist aus.'); } catch (e) { crewErr(e); } render(); },
  crewopen() { openSheet('crew'); crewSync(); }, crewneu() { if (crew.code && pushCan() && !pushOn()) openSheet('crewpush'); else if (crew.code) CREW_A.crewopen(); else openSheet('crewnew'); },
  crewseen() { cheerSeen(); if (open?.name === 'crew') redraw(); },
  crewback(id) { cheerSeen(id); openSheet('crewfire', id); },
  crewheute(id) { toast(`${crewList().find(x => x.id === id)?.n || ''} hast du heute schon angefeuert. Morgen geht es wieder.`); },
  crewfire(id, k) {
    const x = crewList().find(x => x.id === id); if (!x || !FIRE[k]) return; if (cheerZu(id)) return CREW_A.crewheute(id);
    crew.ch = { ...Object.fromEntries(Object.entries(crew.ch || {}).filter(([to, v]) => cheerNow(v) && crew.list.some(m => m.id === to))), [id]: `${k}:${Date.now().toString(36)}` };
    crew.psh = [...new Set([...(crew.psh || []), id])]; crewSave(); render(); openSheet('crew'); jubel([k]); cheerSend();
  },
  async crewshare() {
    const url = location.origin + location.pathname.replace(/index\.html$/, '') + '#gruppe=' + crew.code, text = `Mach mit bei unserer Trainings-Challenge „${crew.title}“!\n${url}\nCode: ${codeTxt(crew.code)}`;
    if (navigator.share) try { await navigator.share({ text }); return; } catch (e) { if (e?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('Einladung kopiert. Schick sie deinen Freunden.'); } catch { toast('Code: ' + codeTxt(crew.code)); }
  },
  async crewcopy(c) { const codeTxt = sTxt; try { await navigator.clipboard.writeText(codeTxt(c)); toast('Code kopiert.'); } catch { toast('Merk dir den Code: ' + codeTxt(c)); } },
  async crewleave() {
    if (cBusy) return toast('Einen Moment noch.'); cBusy = true;
    try { await fb('DELETE', `/groups/${crew.code}/members/${crew.uid}`); crewFort(); closeSheet(); render(); toast('Du hast die Gruppe verlassen.'); } catch (e) { crewErr(e); }
    cBusy = false;
  },
  async crewkick(id, x) {
    if (!x) return openSheet('crewkick', id); if (cBusy) return toast('Einen Moment noch.'); cBusy = true;
    try { await fb('DELETE', `/groups/${crew.code}/members/${id}`); await crewPull(); openSheet('crew'); } catch (e) { crewErr(e); }
    cBusy = false;
  }
};
async function crewForm(f, code, title) {
  const name = $('#cr-n').value.trim().slice(0, 30), b = $('.btn', f); if (!name || cBusy) return;
  cBusy = true; b.disabled = true;
  try { await crewEnter(code, name, title); S.tab = 'heute'; render(); openSheet('crew'); toast(title ? 'Deine Gruppe steht. Lade jetzt deine Freunde ein!' : `Du bist dabei: ${crew.title}`); } catch (e) { crewErr(e); }
  cBusy = false; b.disabled = false;
}
const CREW_F = {
  crewmake(f) { const t = $('#cr-t').value.trim(); if (t) return crewForm(f, [...crypto.getRandomValues(new Uint8Array(8))].map(n => ABC[n % 32]).join(''), t); },
  crewjoin(f) { const c = codeIn($('#cr-c').value); if (!c) return toast('Der Code hat acht Zeichen, zum Beispiel ABCD EFGH.'); return crewForm(f, c); }
};

const SH = {
  ...CREW_SH, ...LI_SH,
  rez: () => `<div class="ptop rzkopf"><div class="row"><h2>Rezepte</h2><input id="rq" type="search" value="${esc(rz.q)}" placeholder="Suchen" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Rezept oder Zutat suchen"><button class="ico" data-a="close" aria-label="Schließen">×</button></div><div class="meals" role="group" aria-label="Mahlzeit">${Object.entries(MEALS).map(([k, [n]]) => `<button type="button" data-a="rmeal" data-v="${k}" aria-pressed="${rz.m === k}">${mealSvg(k)}${n}</button>`).join('')}</div><div class="pf rzf" role="group" aria-label="Filter">${[['me', 'Gemerkt'], ...Object.entries(RFILTER).map(([k, [n]]) => [k, n])].map(([k, n]) => `<button data-a="rfil" data-v="${k}" aria-pressed="${rz.f.includes(k)}">${k === 'me' ? STAR : ''}${n}</button>`).join('')}</div></div><div id="rgrid">${rGrid()}</div>`,
  neu: ab => `${head('Neu in der App')}<div class="nwl">${(ab === undefined ? NEUES.flatMap(n => n.t).slice(0, 12) : neuSeit(+ab || 0)).map(([b, t, s, a, v]) => { const k = a ? 'button' : 'div', i = NEUBILD[b]; return `<${k}${a ? ` data-a="${a}" data-v="${v || ''}"` : ''}><span class="nwb" style="background:${i ? i[0] : REZBY[b].hg}">${i ? `<svg class="nws" viewBox="0 0 24 24" aria-hidden="true"><path d="${i[1]}"/></svg>` : rPic(REZBY[b])}</span><span><b>${esc(t)}</b><small>${esc(s)}</small></span>${a ? '<svg class="nwp" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>' : ''}</${k}>`; }).join('')}</div><button class="btn wide" data-a="close">Alles klar</button>`,
  shop: () => (mg.id = '', liLive(100), head('Einkaufsliste')) + `<div id="ekw">${ekKopf()}</div><form data-f="shop" class="ekf"><input id="ek-t" maxlength="200" placeholder="Zum Beispiel: 400 ml Milch" autocomplete="off" enterkeyhint="done" aria-label="Etwas auf die Liste schreiben"><button class="btn" aria-label="Hinzufügen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></form><div id="ekl">${ekListe()}</div>`,
  shoprez: () => { const s = shop(), me = rMerk().reverse(), ids = [...new Set([...me, ...Object.keys(s.r).filter(id => REZBY[id])])]; // feste Reihenfolge, damit beim Antippen nichts verrutscht
    return head('Was willst du kochen?') + (ids.length ? `<p class="mut">Tippe auf ein Rezept, dann kommen die Zutaten auf die Liste.</p><ul class="ekr">${ids.map(id => { const x = REZBY[id], p = s.r[id]; return `<li><button data-a="shoptipp" data-v="${id}" aria-pressed="${!!p}"><i>${HAKEN}</i><span class="rzp" style="background:${x.hg}">${rPic(x)}</span><span>${esc(x.n)}</span></button>${p ? `<div class="stp" role="group" aria-label="Portionen für ${esc(x.n)}"><button data-a="shopport" data-v="${id}" data-x="-1" aria-label="Eine Portion weniger" ${p < 2 ? 'disabled' : ''}>−</button><b>${p}<small>${p === 1 ? 'Portion' : 'Portionen'}</small></b><button data-a="shopport" data-v="${id}" data-x="1" aria-label="Eine Portion mehr" ${p > 11 ? 'disabled' : ''}>+</button></div>` : ''}</li>`; }).join('')}</ul>` : '<p class="empty">Hier stehen deine gemerkten Rezepte. Tippe in einem Rezept auf den Stern, um es zu merken.</p>')
      + `<div class="pbot hbt"><button class="btn two" data-a="ropen">Alle Rezepte</button><button class="btn" data-a="sheet" data-v="shop">Zur Liste</button></div>`; },
  rezept: id => { const r = REZBY[id], me = rMerk().includes(id), tg = Object.keys(RFILTER).filter(k => r.t[k]);
    return `<div class="rzo" style="background:${r.hg}">${rPic(r)}<button class="rzx" data-a="close" aria-label="Schließen">×</button></div><div class="rzh"><h2>${esc(r.n)}</h2><button class="rzm" data-a="rmerk" data-v="${id}" aria-pressed="${me}">${STAR}<span>${me ? 'Gemerkt' : 'Merken'}</span></button></div><p class="mut">${r.min} Minuten${r.plus ? ' ' + r.plus : ''}</p><p class="rzt">${tg.map(k => `<span>${RFILTER[k][0]}</span>`).join('')}</p>
<div class="per rzw">${[[fmt(r.kcal), 'Kalorien'], [fmt(r.ei) + ' g', 'Eiweiß'], [fmt(r.kh) + ' g', 'Kohlenhydrate'], [fmt(r.fett) + ' g', 'Fett']].map(([a, t]) => `<div><b>${a}</b><small>${t}</small></div>`).join('')}</div><p class="rwt">Richtwerte für eine Portion, aus den Zutaten berechnet</p>
<div class="row rzq"><h3>Zutaten</h3><div class="stp" role="group" aria-label="Portionen"><button data-a="rport" data-v="-1" aria-label="Eine Portion weniger" ${rz.p < 2 ? 'disabled' : ''}>−</button><b>${rz.p}<small>${rz.p === 1 ? 'Portion' : 'Portionen'}</small></b><button data-a="rport" data-v="1" aria-label="Eine Portion mehr" ${rz.p > 11 ? 'disabled' : ''}>+</button></div></div><ul class="rzz">${rZut(r)}</ul>
<h3 class="rz3">So geht’s</h3><ol class="rzl">${r.steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
<h3 class="rz3">Schon gegessen?</h3><p class="mut">Dann trag eine Portion ein${S.day === iso() ? '' : `, für ${nice(S.day).replace('Gestern', 'gestern')}`}.</p><div class="meals" role="group" aria-label="Eintragen bei">${Object.entries(MEALS).map(([k, [n]]) => `<button type="button" data-a="reat" data-v="${k}" aria-pressed="${rz.e === k}">${mealSvg(k)}${n}</button>`).join('')}</div>
<button class="btn two wide" data-a="rlog" data-v="${id}">${rz.e === 's' ? 'Als Snack' : 'Als ' + MEALS[rz.e][0]} eintragen</button>
<div class="pbot hbt rzbt"><button class="btn two" data-a="rback">Rezepte</button>${(p => `<button class="btn" data-a="${p === rz.p ? 'sheet' : 'shoprezept'}" data-v="${p === rz.p ? 'shop' : id}">${p === rz.p ? 'Zur Einkaufsliste' : p ? `Auf ${ekPort(rz.p)} ändern` : 'Auf die Einkaufsliste'}</button>`)(shop().r[id])}</div>`; },
  tag: d => tagBlatt(d),
  sum: () => {
    const { w, up, pr, more, st, today, hit, undo } = sm, n = S.settings.name, left = soll() - st.now.n;
    return head(`Stark${n ? ', ' + esc(n) : ''}!`) + `<p class="mut">${esc(w.name)}, ${nice(w.date).replace(/^(Heute|Gestern)$/, x => x.toLowerCase())}</p>${sumZahl(w)}${sumBest(pr)}`
      + (up.length ? `<div class="prs"><h3>Nächstes Mal mehr Gewicht</h3><ul>${up.map(([a, b]) => `<li><span>${esc(a)}</span><b>${b}</b></li>`).join('')}</ul></div>` : '')
      + (more > 0 ? `<p class="suml">${fmt(more)} kg mehr bewegt als beim letzten Mal.</p>` : '')
      + (w.x && !imPlan(w) ? `<p class="suml"><b>Das war eine zusätzliche Einheit. Stark!</b></p>` : '')
      + (today && !frei1() ? `<p class="suml">${st.now.ok ? `<b>${hit ? 'Wochenziel geschafft!' : 'Dein Wochenziel hast du schon geschafft.'}</b> Deine Serie: ${wochen(st.cur)} am Stück.` : `Diese Woche: ${st.now.n} von ${soll()} Einheiten. ${left === 1 ? 'Noch eine' : `Noch ${left}`} bis zum Wochenziel.`}</p>` : '')
      + (today && w.x && !mobZu(w) && !st.now.ok && !frei1() ? '<button class="btn two wide" data-a="extra">Nachgeholt? Als geplant zählen</button>' : '')
      + `<button class="btn wide" data-a="close">Fertig</button>${undo ? '<p style="text-align:center;margin-top:8px"><button class="link" data-a="sumundo">Eintrag wieder löschen</button></p>' : ''}`;
  },
  feier: m => head(m.title) + `<div class="feier">${BOLT}<p>${m.text}</p><p><b>${m.more}</b></p></div><button class="btn wide" data-a="close">Weiter</button>`,
  splits: () => head('Plan wechseln') + splitList(),
  tpl: ({ i, back }) => { const s = SPLITS[i]; return head(tName(s)) + `<p class="mut">${s[1]}</p>${strip(tWeek(s))}<div class="tdl">${[...new Set(s[2].filter(Boolean))].map(tDay).map(d => `<details><summary><i class="kd ${col(d.color)}">${kIcon(d)}</i><b class="t">${esc(d.name)}</b><small>${d.ex.length} Übungen</small></summary><ul>${d.ex.map(e => `<li>${exIcon(e.n)}<span>${esc(e.n)}</span></li>`).join('')}</ul></details>`).join('')}</div><div class="pbot"><button class="btn wide" data-a="tuse" data-v="${i}">Diesen Plan nehmen</button>${back ? '<button class="btn two wide" data-a="sheet" data-v="splits">Zurück</button>' : ''}</div>`; },
  satzfix: id => { const w = S.workouts[id]; return head('Sätze korrigieren') + `<p class="mut">${esc(w.name)}, ${nice(w.date).replace(/^(Heute|Gestern)$/, x => x.toLowerCase())}</p><form data-f="satzfix" data-v="${esc(id)}">${w.ex.map((e, i) => { const nokg = e.u === 'min' || EXBY[e.n]?.m === 'mo'; return `<h3 class="sfh">${esc(e.n)}</h3><div class="set sh sf ${nokg ? 'nokg' : ''}" aria-hidden="true"><span></span>${nokg ? '' : '<span>kg</span>'}<span>${UN[e.u || '']}</span></div>${e.sets.map((s, j) => `<div class="set sf ${nokg ? 'nokg' : ''}"><span class="num">${j + 1}</span>${nokg ? '' : `<input id="sk-${i}-${j}" inputmode="decimal" maxlength="6" autocomplete="off" value="${inp(s.kg)}" aria-label="${esc(e.n)}, Satz ${j + 1}, Gewicht in kg">`}<input id="sr-${i}-${j}" inputmode="numeric" maxlength="4" autocomplete="off" value="${s.r || ''}" aria-label="${esc(e.n)}, Satz ${j + 1}, ${UN[e.u || '']}"></div>`).join('')}`; }).join('')}<p class="mut sfp">Lass ${w.ex.every(e => e.u) ? 'das rechte Feld' : 'die Wiederholungen'} leer, um einen Satz zu löschen.</p><button class="btn wide">Speichern</button></form>`; },
  planname: m => head(m === 'new' ? 'Eigener Plan' : 'Plan umbenennen') + `<form data-f="planname" data-m="${esc(m)}">${field('p-name', 'Name', m === 'new' ? '' : planTitel(S.plan), 'maxlength="60" placeholder="Zum Beispiel: Mein Plan 2027" required')}<button class="btn wide">${m === 'new' ? 'Plan anlegen' : 'Speichern'}</button></form>`,
  // x: Wochentag, oder „Wochentag-Platz“, wenn ein Training für einen der zwei Plätze gesucht wird
  weekday: x => {
    const [i, pz, m] = wx(x), pl = tagPl(i, m), wm = m ? '~' + m : '', kopf = m ? day(shift(m, i)).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }) : WDL[i];
    if (pz === undefined && pl.length) return head(kopf) + fuerW(m) + `<ul class="tgl">${pl.map((p, k) => `<li><button class="tgk" data-a="sheet" data-v="weekday" data-x="${i}-${k}${wm}" aria-label="${esc(p.name)} tauschen"><i class="vk ${col(p.color)}">${kIcon(p)}</i><span><b>${esc(p.name)}</b><small>${p.at ? p.at + ' Uhr, ' : ''}${daySub(p)}</small></span></button><button class="ico" data-a="setday" data-v="" data-x="${i}-${k}${wm}" aria-label="${esc(p.name)} am ${WDL[i]} entfernen">×</button></li>`).join('')}</ul>`
      + (pl.length < 2 ? `<button class="btn wide" data-a="sheet" data-v="weekday" data-x="${i}-1${wm}">Zweites Training hinzufügen</button>` : pl[0].at && pl[1].at ? '' : `<button class="btn two wide" data-a="tagtausch" data-v="${i}${wm}">Reihenfolge tauschen</button>`) + '<p class="mut tgh">Tippe ein Training an, um es zu tauschen.</p>';
    const k = pz || 0, jetzt = pl[k], frei = S.plan.days.filter(d => d === jetzt || !pl.includes(d));
    return head(kopf) + fuerW(m) + (pl.length ? `<p class="mut">${jetzt ? `Statt ${esc(jetzt.name)}` : `Zusätzlich zu ${esc(pl[0].name)}`}</p>` : '') + `<button class="btn wide" style="margin-top:14px" data-a="sheet" data-v="kind" data-x="${i}-${k}${wm}">Neues Training hinzufügen</button>${frei.length ? `<h3 class="wkn">Oder aus deinem Plan</h3><ul class="list">${frei.map(d => `<li><button class="pick" data-a="setday" data-v="${esc(d.id)}" data-x="${i}-${k}${wm}" style="display:flex;gap:12px;align-items:center"><span class="dot ${col(d.color)}"></span>${esc(d.name)}${d === jetzt ? '<small style="margin-left:auto">Aktuell</small>' : ''}</button></li>`).join('')}</ul>` : ''}`;
  },
  other: () => { const now = offenVon(wd(iso()), Object.values(S.workouts).filter(w => w.date === iso())); return head('Was trainierst du?') + `${S.plan?.days.length ? '<h3 class="lh1">Dein Plan</h3>' : ''}<div class="bigs">${(S.plan?.days || []).map(d => big('start', d.id, col(d.color), dayPic(d), d.name, now.includes(d) ? `Heute dran, ${daySub(d).replace(/^.*, /, '')}` : daySub(d))).join('')}${big('start', '', 'w', exIcon('Kurzhantelcurls'), 'Freies Training')}</div>
<h3 class="lh">Ohne Plan loslegen</h3><div class="otabs" role="group" aria-label="Art des Trainings">${Object.entries(OTAB).map(([k, t]) => `<button data-a="otab" data-v="${k}" aria-pressed="${k === otab}">${t}</button>`).join('')}</div><div class="bigs">${quickTiles()}</div>`; },
  look: k => { const d = tDay(k); return head(esc(d.name)) + `<p class="mut">${timed(d) ? `${daySub(d)}, ${rnd(d.rounds)}, ${d.work} Sekunden ${d.kind === 'mobil' ? 'halten' : 'Belastung'}` : daySub(d)}</p><ul class="lk">${d.ex.map(e => `<li>${exIcon(e.n)}<span>${esc(e.n)}</span>${timed(d) ? '' : `<small>${zielTxt(e)}</small>`}</li>`).join('')}</ul><div class="pbot"><button class="btn wide" data-a="quick" data-v="${k}">Training starten</button><button class="btn two wide" data-a="lookback">Zurück</button></div>`; },
  kind: x => { const i = parseInt(x); return head(WDL[i] ? `Neu am ${WDL[i]}` : 'Was für ein Tag?') + `<div class="bigs">${[['', 'r', 'Bankdrücken', 'Krafttraining', 'Mit Gewichten'], ['hiit', 'y', 'Skater Jumps', 'HIIT', 'Mit Timer'], ['mobil', 'g', 'Weltbeste Dehnung', 'Mobilität', 'Mit Timer'], ['kurs', 'b', HK, 'HIIT-Kurs', 'Im Gym'], ['sport', 'w', 'Fußball', 'Sport', '']].map(([k, c, p, t, sub]) => big('newday', k, c, exIcon(p), t, sub, WDL[i] ? x : '')).join('')}</div>`; },
  sports: m => head('Welche Sportart?') + `<div class="tiles" style="margin-top:14px">${[...SPORTS.map(x => x.n), ...ownSports()].map(n => `<button class="tile" data-a="sport" data-v="${esc(n)}" data-x="${m}">${sIcon(n)}<span>${esc(n)}</span></button>`).join('')}</div><form data-f="ownsport" data-m="${m}">${field('os', 'Andere Sportart', '', 'maxlength="40" placeholder="Zum Beispiel: Bouldern" required')}<button class="btn two wide">Übernehmen</button></form>`,
  lift: () => { const l = liftNamen(); return head('Welche Übung?') + [...GROUPS.keys(), -1].map(g => [g, l.filter(n => mGruppe(n) === g)]).filter(([, x]) => x.length).map(([g, x]) => `<h3 class="lih">${GROUPS[g] || 'Eigene Übungen'}</h3><div class="tiles">${x.map(n => `<button class="tile" data-a="liftwahl" data-v="${esc(n)}" aria-pressed="${n === S.lift}">${exIcon(n)}<span>${esc(n)}</span>${n === S.lift ? '<b aria-hidden="true">✓</b>' : ''}</button>`).join('')}</div>`).join(''); },
  log: () => head(esc(lg.name)) + `<form data-f="log"><div class="lgi">${film(sName(lg.sport)) ? exMove(sName(lg.sport)) : sIcon(lg.sport)}</div><p class="fl">Wie anstrengend war es?</p><div class="effs" role="group" aria-label="Anstrengung">${Object.entries(EFF).map(([k, e]) => `<button type="button" data-a="eff" data-v="${k}" aria-pressed="${lg.eff == k}">${e[0]}</button>`).join('')}</div><div class="g2">${field('lg-min', 'Dauer in Minuten', lg.min, 'inputmode="numeric" required')}${field('lg-date', 'Datum', lg.date, `type="date" max="${iso()}" required`)}</div><p id="lgk" class="mut" style="margin-top:12px;font-size:14px">${burnTxt()}</p><button class="btn wide">Eintragen</button></form>`,
  weight: () => {
    const l = weights().at(-1);
    return head('Gewicht eintragen') + `<form data-f="weight"><p class="wgd" id="wgd" role="status">${wgShow()}</p><p class="mut wgl">${l ? `Letzter Eintrag: ${fmt(l.kg, 1)} kg, ${nice(l.date).replace(/^(Heute|Gestern)$/, x => x.toLowerCase())}` : 'Tippe dein Gewicht ein.'}</p>
<div class="wgp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v14H4zM4 10.500h16M8 3v4M16 3v4"/></svg><span id="wgdt">${nice(wg.d)}</span><input id="w-date" type="date" value="${wg.d}" max="${iso()}" aria-label="Datum" required></div>
<div class="keys" role="group" aria-label="Tastenfeld">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'del'].map(k => `<button type="button" data-a="key" data-v="${k}" ${k === 'del' ? 'aria-label="Letzte Ziffer löschen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6.5-7zM12 9.500l5 5M17 9.500l-5 5"/></svg>' : k === ',' ? 'aria-label="Komma">,' : '>' + k}</button>`).join('')}</div>
<button class="btn wide" id="wgb" ${wgOk() ? '' : 'disabled'}>Speichern</button></form>`;
  },
  how: n => head(esc(n)) + (AUCH[n] ? `<p class="mut">Auch ${AUCH[n]} genannt</p>` : '') + `<div class="how">${exMove(n)}</div>` + (HOW[n] ? `<ol class="steps">${HOW[n].st.map(x => `<li>${x}</li>`).join('')}</ol><p class="tipp">${HOW[n].tip}</p>` : EXBY[n] ? `<p class="mut" style="margin-top:12px">Trainiert: ${esc(muscle(n) || 'Ganzkörper')}</p>` : '') + `<a class="btn two wide" style="margin-top:14px" href="https://www.youtube.com/results?search_query=${encodeURIComponent(n + ' richtige Ausführung')}" target="_blank" rel="noopener">Videos auf YouTube ansehen</a>`,
  favs: () => head('Lieblingsmahlzeiten') + (favs().length ? `<p class="mut">Tipp eine an, um sie zu ändern oder zu löschen.</p><div style="margin-top:8px">${favs().map(v => row('favedit', v.id, `<span class="fvi">${mealSvg(v.m)}</span>`, v.name, `${v.items.length} Lebensmittel, ${fmt(tot(v.items, 'kcal'))} kcal`)).join('')}</div>` : '<p class="empty">Noch keine gespeichert.</p>'),
  fav: () => head(fv.id ? 'Lieblingsmahlzeit ändern' : 'Lieblingsmahlzeit speichern') + `<form data-f="fav">${field('v-name', 'Name', fv.name, 'maxlength="40" required')}<p class="fl">Passt zu</p><div class="meals" role="group" aria-label="Mahlzeit">${Object.entries(MEALS).map(([k, [n]]) => `<button type="button" data-a="favmeal" data-v="${k}" aria-pressed="${fv.m === k}">${mealSvg(k)}${n}</button>`).join('')}</div><p class="fl">Das gehört dazu</p><div class="mrows">${fv.items.map((f, i) => `<div class="fr"><span>${esc(f.name)}<small id="v-k${i}">${fmt(f.kcal)} kcal</small></span>${f.g ? `<label><input data-fv="${i}" inputmode="decimal" autocomplete="off" value="${inp(f.g)}" aria-label="${esc(f.name)}, Menge in Gramm">g</label>` : ''}<button type="button" class="ico" data-a="favdel" data-v="${i}" aria-label="${esc(f.name)} entfernen">×</button></div>`).join('')}</div><p class="mut" id="v-sum">${favSum()}</p><button class="btn wide">Speichern</button>${fv.id ? '<p style="text-align:center;margin-top:8px"><button type="button" class="link" data-a="favkill">Lieblingsmahlzeit löschen</button></p>' : ''}</form>`,
  note: n => head(esc(n)) + `<form data-f="note" data-n="${esc(n)}">${field('nz-t', 'Deine Notiz', noteOf(n), 'maxlength="80" placeholder="Zum Beispiel: Sitz auf Stufe 4" enterkeyhint="done"')}<button class="btn wide">Speichern</button></form>`,
  mass: () => massSheet(),
  serie: () => head('So zählt deine Serie') + '<p class="mut" style="margin-top:12px">Eine Woche zählt, wenn du alle geplanten Einheiten schaffst. Stehen an einem Tag zwei Trainings, zählen sie zusammen als eine.</p><p class="mut" style="margin-top:10px">Ein grüner Haken im Kalender heißt: trainiert oder geplante Pause.</p>',
  backup: () => head('Sicherung') + (!S.local ? '' : sAn() ? (sich.at ? `<p class="sok">${sich.err ? '' : CHECK}<span><b>Automatische Sicherung ist an</b><small>Zuletzt ${sichWann()}${sich.err ? ', gerade klappt es nicht' : ''}</small></span></p>` : `<p class="mut" style="margin:10px 0 16px">${sich.err ? 'Das hat noch nicht geklappt. Sobald du Netz hast, geht es von allein weiter.' : 'Wird gerade gesichert …'}</p>`) + (sich.err ? '<button class="btn wide" data-a="sichjetzt">Nochmal versuchen</button>' : '') + (sich.at ? `<div class="scode"><small>Dein Code</small><b class="num">${sTxt(sich.c)}</b></div><p class="mut">Mit diesem Code holst du alles auf ein neues Handy. Heb ihn gut auf: Ohne ihn kommt niemand an deine Daten, auch du nicht.</p><div class="g2" style="margin-top:16px"><button class="btn" data-a="sichteil">Code speichern</button><button class="btn two" data-a="crewcopy" data-v="${sich.c}">Kopieren</button></div>` : '') : `<p class="mut" style="margin:10px 0 16px">${sich.weg ? 'Deine Sicherung läuft jetzt auf einem anderen Handy. Hier wird nichts mehr gesichert.' : 'Deine Daten liegen nur auf diesem Handy. Mit der automatischen Sicherung geht nichts verloren.'}</p><button class="btn wide" data-a="sichan">${sich.weg ? 'Hier neu einschalten' : 'Automatisch sichern'}</button><p class="mut sklein">Alles wird schon auf deinem Handy verschlüsselt. Lesen kannst nur du es, mit deinem Code.</p>`)
    + `<details class="sdat"><summary>${S.local ? 'Lieber als Datei' : 'Als Datei'}</summary><p class="mut">Zum Beispiel in iCloud Drive.${S.settings.backup ? ` Zuletzt ${nice(S.settings.backup).replace(/^(Heute|Gestern)$/, x => x.toLowerCase())}.` : ''}${crew.code ? ' Deine Challenge-Gruppe ist mit drin, gib die Datei deshalb nicht weiter.' : ''}</p><div class="g2"><button class="btn two" data-a="export">Sichern</button><button class="btn two" data-a="import">Einlesen</button></div></details><input id="file" type="file" accept=".json,application/json" hidden>${S.local ? `<div class="slinks">${sAn() ? '<button class="link" data-a="sichaus">Ausschalten</button>' : '<button class="link" data-a="sheet" data-v="zurueck">Mit Code zurückholen</button>'}</div>` : ''}`,
  zurueck: () => head('Daten zurückholen') + `<form data-f="sichhol">${field('s-c', 'Dein Code von der Sicherung', '', 'autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="24" placeholder="ABCD EFGH JKLM NPQR" required')}<button class="btn wide">Zurückholen</button></form><button class="link obk" data-a="import">Ich habe eine Datei</button><input id="file" type="file" accept=".json,application/json" hidden>`,
  sichaus: () => head('Sicherung ausschalten?') + `<p>Deine gesicherten Daten werden gelöscht, der Code gilt dann nicht mehr. Auf diesem Handy bleibt alles, wie es ist.</p><div class="g2"><button class="btn" data-a="sichauswirk">Ausschalten</button><button class="btn two" data-a="close">Abbrechen</button></div>`,
  masses: () => head('Alle Maße') + `<ul class="list">${bodies().reverse().map(b => `<li><span class="t">${nice(b.date)}<small>${Object.keys(MASS).filter(k => b[k]).map(k => `${MASS[k][0]} ${fmt(b[k], 1)}`).join(', ')} cm</small></span><button class="ico" data-a="delmass" data-v="${esc(b.date)}" aria-label="Maße von ${nice(b.date)} löschen">×</button></li>`).join('')}</ul>`,
  weights: () => head('Alle Werte') + `<ul class="list">${weights().reverse().map(w => `<li><span class="t">${nice(w.date)}</span><span class="num">${fmt(w.kg, 1)} kg</span><button class="ico" data-a="delweight" data-v="${esc(w.date)}" aria-label="Löschen">×</button></li>`).join('')}</ul>`,
  sex: () => head('Welcher Körper passt zu dir?') + `<p class="mut">So siehst du ab jetzt alle Übungen.</p>${sexTiles(S.settings.sex, 'sexset')}`,
  einst: () => head('Einstellungen') + `<form data-f="einst">${field('e-name', 'Dein Name', es.name, 'maxlength="30" autocomplete="given-name"')}<p class="fl">Dein Körper</p><p class="mut eint">So siehst du die Übungen.</p><div class="effs sexs" role="group" aria-label="Dein Körper">${FIGUR.map(([k, t]) => `<button type="button" data-a="einsex" data-v="${k}" aria-pressed="${es.sex === k}">${t}</button>`).join('')}</div>
<button class="btn wide">Speichern</button></form>`,
  rech: () => kr.erg ? head('Das empfehle ich dir') + `<p class="mut">${krSatz()}</p><div id="krb">${krBox()}</div><button class="btn wide" data-a="krok">Übernehmen</button><button class="link obk" data-a="krback">Angaben ändern</button>${krHinweis}`
    : head('Kalorien ausrechnen') + `<p class="mut">Ich berechne dir, wie viel du am Tag essen kannst. Deine Angaben bleiben auf deinem Handy.</p><form data-f="rech">${krForm()}<button class="btn wide">Ausrechnen</button></form>`,
  goals: () => {
    zi = { kcal: num(S.settings.kcal), ...macPct() };
    return head('Ernährungsziele') + `<p class="mut">So viel möchtest du am Tag essen. Daran richten sich deine Balken bei „Essen“.</p><form data-f="goals">${field('z-kcal', 'Kalorien pro Tag, höchstens', inp(S.settings.kcal), 'inputmode="decimal" placeholder="zum Beispiel 2300"')}<button type="button" class="btn two wide krbtn" data-a="sheet" data-v="rech">Für mich ausrechnen</button><div id="mbox">${macBox()}</div>${field('z-goal', 'Zielgewicht in kg', inp(S.settings.goal))}<button class="btn wide">Speichern</button></form>`;
  },
  food: () => {
    const o = fm.id ? S.food[S.day]?.items[fm.id] : null; scanned = null; foodBase = o?.g ? ['kcal', 'p', 'c', 'f'].map(k => o[k] / o.g * 100) : null;
    return head(o ? 'Eintrag ändern' : 'Essen eintragen') + (S.day === iso() ? '' : `<p class="mut">Für ${nice(S.day).replace('Gestern', 'gestern')}</p>`)
      + `<div class="meals" role="group" aria-label="Mahlzeit">${Object.entries(MEALS).map(([k, [n]]) => `<button type="button" data-a="meal" data-v="${k}" aria-pressed="${fm.m === k}">${mealSvg(k)}${n}</button>`).join('')}</div>`
      + (window.claude || o ? '' : '<button class="btn two wide scanbtn" data-a="sheet" data-v="scan"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4M7 8v8M10.5 8v8M14 8v8M17 8v8"/></svg>Barcode scannen</button>')
      + `<form data-f="food"><div id="prod" role="status" hidden></div>${field('f-name', 'Lebensmittel', o?.name || '', 'placeholder="Suchen oder selbst eintippen" required')}<div id="hits"></div><div id="rec">${recBox()}</div><div class="g2">${field('f-g', 'Menge in g', inp(o?.g))}${field('f-kcal', 'Kalorien', o ? inp(Math.round(o.kcal)) || '0' : '', 'inputmode="decimal" required')}</div><div class="g2 g3">${[['p', 'Eiweiß'], ['c', 'Kohlenhydrate'], ['f', 'Fett']].map(([k, n]) => field('f-' + k, n, o ? inp(Math.round(o[k] * 10) / 10) || '0' : '')).join('')}</div><button class="btn wide">${o ? 'Speichern' : 'Eintragen'}</button>${o ? '' : '<p class="rwt">Vorschläge sind Richtwerte, im Zweifel zählt die Packung.</p>'}</form>`;
  },
  scan: () => head('Barcode scannen') + `<div class="cam"><video id="cam" playsinline muted></video><i></i><b class="hk">${HAKEN}</b></div><p id="cmsg" role="status">Kamera startet …</p><div class="camb"><button class="btn two" data-a="zoom" id="czoom" hidden></button><button class="btn two" data-a="lens" id="clens" hidden>Andere Linse</button><button class="btn two" data-a="photo">Foto machen</button></div><input id="cfile" type="file" accept="image/*" capture="environment" hidden><form data-f="code">${field('c-code', 'Oder Nummer unter dem Barcode eintippen', '', 'inputmode="numeric" maxlength="14"')}<button class="btn two wide">Produkt suchen</button></form><p style="margin-top:10px"><small>Nährwerte und Nutri-Score kommen von Open Food Facts. Dorthin wird nur die Barcode-Nummer geschickt.</small></p>`,
  cal: () => head('In den iPhone-Kalender') + `<p class="mut">Du bekommst eine Kalenderdatei mit jede Woche wiederkehrenden Terminen. Änderst du später den Plan, erstell sie neu und lösche vorher die alten Termine.</p><form data-f="cal"><div class="g2">${field('k-time', 'Uhrzeit', S.settings.time || '18:00', 'type="time" required')}${field('k-min', 'Dauer in Minuten', S.settings.min || 75)}</div><button class="btn wide">Kalenderdatei erstellen</button></form>`,
  nach: () => head('Training nachtragen') + `<div class="wgp ntg"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v14H4zM4 10.500h16M8 3v4M16 3v4"/></svg><span>${nice(nt.d)}</span><input id="n-date" type="date" value="${nt.d}" max="${iso()}" aria-label="Datum" required></div>${S.plan?.days.length ? '<h3 class="lh1">Dein Plan</h3>' : ''}<div class="bigs">${[...(S.plan?.days || [])].sort((a, b) => tagD(nt.d).includes(b) - tagD(nt.d).includes(a)).map(d => big('nstart', d.id, col(d.color), dayPic(d), d.name, tagD(nt.d).includes(d) ? 'War geplant' : daySub(d))).join('')}${big('nstart', '', 'w', exIcon('Kurzhantelcurls'), 'Etwas anderes', 'Kraft, Sport, HIIT oder Mobilität')}</div>`,
  nmin: () => head(esc(nt.q.name)) + `<p class="mut">${nice(nt.d)}</p><form data-f="nmin"><div class="nmi">${field('fi-min', 'Dauer in Minuten', mins(nt.q), 'inputmode="numeric" required')}</div><button class="btn wide">Eintragen</button></form>`,
  finish: () => {
    if (act.kind) { const k = Object.keys(act.hi.ok).length; return head(act.home ? 'Training abschließen' : `${KIND[act.kind]} abschließen`) + (k ? `<p>${k} von ${steps(act).filter(s => s.t === 'work').length} ${act.home ? 'Übungen' : 'Intervallen'} geschafft.</p><button class="btn wide" data-a="finish">Speichern und abschließen</button>` : `<p>Du hast noch ${act.home ? 'keine Übung' : 'kein Intervall'} geschafft.</p>`) + '<button class="btn two wide" data-a="discard" style="margin-top:10px">Training verwerfen</button>'; }
    const n = act.ex.reduce((a, e) => a + e.sets.filter(s => s.ok).length, 0), all = act.ex.reduce((a, e) => a + e.sets.length, 0);
    return head('Training abschließen') + (n ? `<p>${n} von ${all} Sätzen abgehakt.${n < all ? ' Offene Sätze werden nicht gespeichert.' : ''}</p>${act.nach ? `<div class="nmi">${field('fi-min', 'Dauer in Minuten', nachMin(), 'inputmode="numeric"')}</div>` : ''}<button class="btn wide" data-a="finish">Speichern und abschließen</button>` : '<p>Du hast noch keinen Satz abgehakt.</p>') + '<button class="btn two wide" data-a="discard" style="margin-top:10px">Training verwerfen</button>';
  },
  heim: () => `<div class="ptop">${head('Zuhause ohne Geräte')}<p class="mut hmt" role="status">${heimTxt()}</p><div class="pf" role="group" aria-label="Bereich">${['Alle', ...HEIM.map(h => h[0])].map((g, i) => `<button data-a="hg" data-v="${i - 1}" aria-pressed="${hm.g === i - 1}">${g}</button>`).join('')}</div></div><div id="pgrid">${heimGrid()}</div><div class="pbot hbt"><button class="btn wurf" data-a="hzuf"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4.500"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/></svg>Zufällig 10</button><button class="btn" id="hgo" data-a="hnext" ${hm.sel.length ? '' : 'disabled'}>Weiter</button></div>`,
  heimz: () => { const z = hm.z, st = (k, t, v) => `<div class="row hzs"><span>${t}</span><div class="stp" role="group" aria-label="${t}"><button data-a="hzst" data-v="${k}" data-x="-1" aria-label="${t} kürzer">−</button><b>${v}</b><button data-a="hzst" data-v="${k}" data-x="1" aria-label="${t} länger">+</button></div></div>`;
    return head('Wie lange?') + `<p class="mut">${hm.sel.length} ${hm.sel.length === 1 ? 'Übung' : 'Übungen'} ausgewählt</p><div class="hzt" role="group" aria-label="Sekunden Übung und Pause">${HZEIT.map(([w, p]) => `<button data-a="hzp" data-v="${w}" data-x="${p}" aria-pressed="${z.w === w && z.p === p}"><span><b>${w}</b>Übung</span><span><b>${p}</b>Pause</span></button>`).join('')}</div>${st('w', 'Übung', `${z.w}<small>Sekunden</small>`)}${st('p', 'Pause', `${z.p}<small>Sekunden</small>`)}<h3 class="hzh">Runden</h3><div class="effs" role="group" aria-label="Runden">${[1, 2, 3].map(n => `<button data-a="hzr" data-v="${n}" aria-pressed="${z.r === n}">${rnd(n)}</button>`).join('')}</div>${z.r > 1 ? st('z', 'Pause zwischen den Runden', `${mmss(z.z)}<small>Minuten</small>`) : ''}<p class="hzd">Dauert etwa ${mins(heimTag())} ${mins(heimTag()) === 1 ? 'Minute' : 'Minuten'}</p><div class="pbot hbt"><button class="btn two" data-a="hzback">Zurück</button><button class="btn" data-a="hgo">Training starten</button></div>`; },
  weg: i => head('Übung weglassen?') + `<p>Die abgehakten Sätze von ${esc(act.ex[i].n)} gehen dabei verloren.</p><button class="btn wide" data-a="gweg" data-v="${i}">Weglassen</button><button class="btn two wide" style="margin-top:10px" data-a="close">Behalten</button>`,
  pick: () => `<div class="ptop">${head(pkTausch() ? 'Übung tauschen' : pk.mode === 'gym' && !act.ex.length ? (act.nach ? 'Was hast du gemacht?' : 'Womit fängst du an?') : 'Übungen wählen')}${pk.mode === 'gswap' ? `<p class="mut hmt">${esc(act.ex[pk.i].n)}, nur für heute</p>` : ''}${pkFrei() ? `<div class="otabs" role="group" aria-label="Art des Trainings">${['kraft', 'sport', 'hiit', 'mobil'].map(k => `<button data-a="part" data-v="${k}" aria-pressed="${k === pkArt()}">${OTAB[k]}</button>`).join('')}</div>` : ''}${/kraft|sport/.test(pkArt()) ? `<input id="pq" type="search" value="${esc(pk.q)}" placeholder="${pkArt() === 'sport' ? 'Sportart' : 'Übung'} suchen" autocomplete="off" aria-label="${pkArt() === 'sport' ? 'Sportart' : 'Übung'} suchen">` : ''}${pkArt() !== 'kraft' ? '' : `<div class="pf" role="group" aria-label="Muskelgruppe">${['Alle', ...GROUPS].map((g, i) => `<button data-a="pg" data-v="${i - 1}" aria-pressed="${pk.g === i - 1}">${g}</button>`).join('')}</div>`}</div><div id="pgrid">${pickGrid()}</div>${pkTausch() || pkArt() !== 'kraft' ? '' : `<div class="pbot"><button class="btn wide" data-a="pdone" ${pk.sel.length ? '' : 'disabled'}>${pickLabel()}</button></div>`}`,
  edit: () => head(ed.isNew ? (ed.kind ? `Neuer ${isHK(ed) ? 'HIIT-Tag' : { hiit: 'HIIT-Tag', mobil: 'Mobilitätstag', sport: 'Sporttag' }[ed.kind]}` : 'Neuer Trainingstag') : 'Trainingstag bearbeiten') + `<form data-f="edit">${ed.kind === 'hiit' || isHK(ed) ? `<div class="effs two2" role="group" aria-label="Art">${[['1', 'Kurs, nur Zeit'], ['', 'Mit Übungen']].map(([v, t]) => `<button type="button" data-a="ecourse" data-v="${v}" aria-pressed="${isHK(ed) === !!v}">${t}</button>`).join('')}</div>` : ''}${field('e-name', 'Name', ed.name, 'data-k="name" required')}<div class="cs" role="group" aria-label="Farbe">${Object.entries(COL).map(([c, n]) => `<button type="button" class="${c}" data-a="ecol" data-v="${c}" aria-label="${n}" aria-pressed="${ed.color === c}"></button>`).join('')}</div>
<p class="fl">Wochentage</p>${S.plan?.days.length ? fuerW(ed.wo) : ''}<div class="wds" role="group" aria-label="Wochentage">${WD.map((w, i) => `<button type="button" data-a="ewd" data-v="${i}" aria-pressed="${!!ed.wd[i]}" aria-label="${WDL[i]}">${w}</button>`).join('')}</div>${edTage()}
${ed.kind === 'sport' ? `${isHK(ed) ? '' : `<p class="fl">Sportart</p><button type="button" class="exn" data-a="sports" data-v="swap" style="margin-top:6px">${sIcon(ed.sport)}<span>${esc(ed.sport)}<small>Antippen zum Ändern</small></span></button>`}<div class="g2">${field('e-min', 'Dauer in Minuten', ed.min, 'inputmode="numeric" data-k="min" required')}${field('e-at', 'Beginn, freiwillig', ed.at || '', 'type="time" data-k="at"')}</div>` : ''}${timed(ed) ? `${field('e-at', 'Beginn, freiwillig', ed.at || '', 'type="time" data-k="at"')}<div class="opts">${opt('work', ed.kind === 'hiit' ? 'Belastung' : 'Halten', 5, 's')}${opt('rest', ed.kind === 'hiit' ? 'Pause' : 'Wechsel', 5, 's')}${opt('rounds', 'Runden', 1, '')}</div><p class="mut" style="font-size:14px;margin-top:8px">${ed.ex.length ? `Dauert etwa ${mins(ed)} Minuten.` : ''}</p>` : ''}${ed.isNew && ed.kind !== 'sport' ? `<p class="fl">Mit Vorlage starten</p><div class="pf tpl">${Object.entries(DAYS).filter(([, d]) => (d[3]?.kind || '') === (ed.kind || '')).map(([k, d]) => `<button type="button" data-a="etpl" data-v="${k}" aria-pressed="${ed.tpl === k}"><span class="dot ${d[1]}"></span>${esc(d[0])}</button>`).join('')}</div>` : ''}${ed.kind === 'sport' ? '' : `<p class="fl">Übungen</p>
${ed.ex.length ? '' : '<p class="empty" style="margin-top:6px">Noch keine Übungen. Such dir welche aus oder starte mit einer Vorlage.</p>'}${ed.ex.map((e, i) => `<div class="exr"><button type="button" class="exn" data-a="eswap" data-v="${i}" aria-label="${esc(e.n)} tauschen">${exIcon(e.n)}<span>${esc(e.n)}<small>${esc(muscle(e.n))}</small></span></button><button type="button" class="ico" data-a="edel" data-v="${i}" aria-label="${esc(e.n)} entfernen">×</button><div>${ed.kind ? '<span style="flex:1"></span>' : `<div class="stp" role="group" aria-label="Sätze"><button type="button" data-a="eset" data-v="${i}" data-x="-1" aria-label="Ein Satz weniger">−</button><b>${esc(e.s)}<small>${num(e.s) === 1 ? 'Satz' : 'Sätze'}</small></b><button type="button" data-a="eset" data-v="${i}" data-x="1" aria-label="Ein Satz mehr">+</button></div><label class="rp"><input id="e-r${i}" value="${esc(e.r)}" data-k="r" data-i="${i}" autocomplete="off" aria-label="Wiederholungen oder Zeit"><small>${unit(e.r) ? '' : 'Wdh.'}</small></label>`}<button type="button" class="ico" data-a="eup" data-v="${i}" aria-label="Nach oben" ${i ? '' : 'disabled'}>↑</button><button type="button" class="ico" data-a="edown" data-v="${i}" aria-label="Nach unten" ${i < ed.ex.length - 1 ? '' : 'disabled'}>↓</button></div>${EXBY[e.n] || ed.kind ? '' : `<label class="ck"><input id="e-b${i}" type="checkbox" data-k="b" data-i="${i}" ${e.b ? 'checked' : ''}>Mit Langhantel, Scheiben anzeigen</label>`}</div>`).join('')}
<button type="button" class="btn two wide" data-a="eadd">Übungen aussuchen</button>`}<button class="btn wide" style="margin-top:10px">Speichern</button>${ed.isNew ? '' : '<p style="text-align:center;margin-top:8px"><button type="button" class="link" data-a="ekill">Trainingstag löschen</button></p>'}</form>`,
  import: () => head(imp.sc ? 'Deine Daten sind da' : 'Backup einlesen') + `<p>Gefunden: ${Object.keys(imp.workouts).length} Trainings, ${Object.keys(imp.weights).length} Gewichtswerte und ${Object.keys(imp.food).length} Tage mit Essen.</p><p class="mut" style="margin-top:8px">Einträge vom selben Tag oder Training werden überschrieben, ebenso Plan und Ziele. Alles andere bleibt.</p>${crewCan(imp.crew) ? `<p style="margin-top:12px">Danach bist du als <b>${esc(imp.crew.name)}</b> in der Gruppe „${esc(imp.crew.title)}“.${crew.code ? ' Dein jetziger Eintrag dort wird ersetzt.' : ''}</p>` : ''}<button class="btn wide" data-a="doimport">${imp.sc ? 'Zurückholen' : 'Einlesen'}</button>`
};
const opt = (k, label, by, u) => `<div><span>${label}</span><div class="stp" role="group" aria-label="${label}"><button type="button" data-a="estep" data-v="${k}" data-x="${-by}" aria-label="${label} verringern">−</button><b>${ed[k]}${u ? `<small>${u}</small>` : ''}</b><button type="button" data-a="estep" data-v="${k}" data-x="${by}" aria-label="${label} erhöhen">+</button></div></div>`;
const LIM = { work: [10, 300], rest: [0, 180], rounds: [1, 20], min: [5, 600] };
// Bebilderte Übungsauswahl
let pk = { mode: 'edit', q: '', g: -1, sel: [] };
// Freies Training, noch leer: oben wählt man zwischen Kraft, Sport, HIIT und Mobilität
const freiLeer = () => !!act && !act.kind && !act.dayId && !act.ex.length, pkFrei = () => pk.mode === 'gym' && freiLeer(), pkArt = () => pkFrei() ? pk.art || 'kraft' : 'kraft';
const sportTiles = l => `<div class="tiles">${l.map(n => `<button class="tile" data-a="sport" data-v="${esc(n)}" data-x="log">${sIcon(n)}<span>${esc(n)}</span></button>`).join('')}</div>`;
const sportHit = q => [...SPORTS.map(x => x.n), ...ownSports()].filter(n => n.toLowerCase().includes(q));
function artGrid() {
  if (pkArt() !== 'sport') return `<div class="bigs">${quickTiles(pkArt())}</div>`;
  const q = pk.q.trim().toLowerCase(), l = sportHit(q);
  return (l.length ? sportTiles(l) : '') + (q && !l.some(n => n.toLowerCase() === q) ? `<button class="btn two wide" style="margin-top:16px" data-a="sport" data-v="${esc(pk.q.trim().slice(0, 40))}" data-x="log">„${esc(pk.q.trim())}“ als eigene Sportart</button>` : '');
}
const pickLabel = () => pk.sel.length ? (pk.sel.length === 1 ? '1 Übung hinzufügen' : `${pk.sel.length} Übungen hinzufügen`) : 'Tippe Übungen an';
const muscle = n => MUSCLE[EXBY[n]?.m]?.[1] || 'Eigene Übung';
// Eigene Übungen aus Plan und Verlauf tauchen wieder in der Auswahl auf
const ownEx = () => [...new Set([...(S.plan?.days || []).flatMap(d => d.ex.map(e => e.n)), ...Object.values(S.workouts).flatMap(w => w.ex.map(e => e.n)), ...pk.sel])].filter(n => n && !EXBY[n]);
// Beim Tauschen im Training zuerst, was denselben Muskel trifft. Dasselbe Gerät ist ja meist gerade besetzt und kommt deshalb später
const pkTausch = () => /swap$/.test(pk.mode), mGruppe = n => MUSCLE[EXBY[n]?.m]?.[0] ?? -1;
function gleiche() {
  const n = pk.mode === 'gswap' && act.ex[pk.i]?.n, o = EXBY[n]; if (!o || pk.q.trim() || pk.g !== mGruppe(n)) return [];
  const weit = e => 2 * (OHNE.has(e.n) !== OHNE.has(n)) + (!!e.b !== !!o.b || e.w === o.w && e.k.slice(0, 4) === o.k.slice(0, 4)), da = act.ex.map(e => e.n);
  return EXERCISES.filter(e => e.m === o.m && !da.includes(e.n)).sort((a, b) => weit(a) - weit(b)).map(e => e.n);
}
function pickGrid() {
  if (pkArt() !== 'kraft') return artGrid();
  const q = pk.q.trim().toLowerCase(), ws = q.split(/\s+/), have = (pk.mode[0] === 'g' ? act : ed).ex.map(e => e.n), gl = gleiche();
  const hit = n => ws.every(w => (n + ' ' + (AUCH[n] || '') + ' ' + muscle(n)).toLowerCase().includes(w)), fast = q.length > 3 && pk.g < 0 && !EXERCISES.some(e => hit(e.n)) && !ownEx().some(hit) ? aehnlich(q, [...EXERCISES.map(e => e.n), ...ownEx()], n => n + ' ' + (AUCH[n] || '')).slice(0, 9) : [];
  const tile = n => `<button class="tile" data-a="ptog" data-v="${esc(n)}" aria-pressed="${pk.sel.includes(n)}">${exIcon(n)}<span>${esc(n)}</span>${have.includes(n) ? '<small>Schon drin</small>' : ''}${pk.sel.includes(n) ? `<b>${pkTausch() ? '✓' : pk.sel.indexOf(n) + 1}</b>` : ''}</button>`;
  const sec = (t, l) => l.length ? `<h3>${t}</h3><div class="tiles">${l.map(tile).join('')}</div>` : '';
  const own = pk.g < 0 ? ownEx().filter(hit) : [], html = sec('Meintest du', fast) + sec('Trainiert dasselbe', gl) + sec('Deine eigenen', own) + GROUPS.map((g, i) => pk.g < 0 || pk.g === i ? sec(gl.length ? 'Weitere Übungen' : g, EXERCISES.filter(e => MUSCLE[e.m][0] === i && hit(e.n) && !gl.includes(e.n) && !(gl.length && e.n === act.ex[pk.i].n)).map(e => e.n)) : '').join('');
  const exact = q && [...EXERCISES.map(e => e.n), ...ownEx()].some(n => n.toLowerCase() === q);
  const sp = q && pkFrei() ? sportHit(q) : [];
  return (sp.length ? `<h3>Sportarten</h3>${sportTiles(sp)}` : '') + html + (q && !exact ? `<button class="btn two wide" style="margin-top:16px" data-a="pown">„${esc(pk.q.trim())}“ als eigene Übung</button>` : '') + (!q ? '<p class="mut" style="margin-top:16px;font-size:14px">Fehlt etwas? Tipp den Namen oben ein und leg ihn als eigene Übung an.</p>' : '');
}
function openPick(mode, i) { pk = { mode, i, q: '', g: mode === 'gym' ? -1 : mode === 'gswap' ? mGruppe(act.ex[i].n) : ed.kind === 'hiit' ? 10 : ed.kind === 'mobil' ? 12 : -1, sel: [] }; openSheet('pick'); $('.pf [aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }
const drawPick = () => { $('#pgrid').innerHTML = pickGrid(); const b = $('.pbot .btn'); if (!b) return; b.textContent = pickLabel(); b.disabled = !pk.sel.length; };
const newEx = n => { const e = EXBY[n]; return { n, s: e?.s || 3, r: e?.r || '8–12', b: !!e?.b }; };
// Zu Hause ohne Geräte: Übungen antippen und loslegen
// Zeiten: w = Sekunden Übung, p = Sekunden Pause, r = Runden, z = Sekunden Pause zwischen den Runden. Die letzte Wahl bleibt gespeichert.
const HZEIT = [[30, 30], [45, 15], [50, 10]], HLIM = { w: [10, 180, 5], p: [5, 180, 5], r: [1, 3, 1], z: [15, 600, 15] }, HSTD = { w: 30, p: 30, r: 2, z: 120 };
const heimWahl = o => Object.fromEntries(Object.entries(HLIM).map(([k, [a, b]]) => { const v = Math.round(+o?.[k]); return [k, v >= a && v <= b ? v : HSTD[k]]; }));
let hm = { g: -1, sel: [], z: HSTD };
const heimGrid = () => HEIM.map(([t, l], i) => hm.g < 0 || hm.g === i ? `<h3>${t}</h3><div class="tiles">${l.map(n => `<button class="tile" data-a="htog" data-v="${esc(n)}" aria-pressed="${hm.sel.includes(n)}">${exIcon(n)}<span>${esc(n)}</span>${hm.sel.includes(n) ? `<b>${hm.sel.indexOf(n) + 1}</b>` : ''}</button>`).join('')}</div>` : '').join('');
const heimTag = () => ({ id: '', name: 'Zuhause', color: DAYS.home[1], kind: 'hiit', home: 1, work: hm.z.w, rest: hm.z.p, rounds: hm.z.r, rp: hm.z.z, ex: hm.sel.map(n => ({ n })) });
const heimTxt = () => hm.sel.length ? `${hm.sel.length} ${hm.sel.length === 1 ? 'Übung' : 'Übungen'} ausgewählt` : 'Such dir aus, worauf du heute Lust hast.';
const drawHeim = () => { $('#pgrid').innerHTML = heimGrid(); $('#hgo').disabled = !hm.sel.length; $('.hmt').textContent = heimTxt(); };
let imp = null;
function openSheet(name, arg) { if (!SH[name]) return; if (name === 'rech') kr = krNeu(); if (name === 'weight') wg = { v: '', d: iso() }; if (name === 'mass') ms = { k: arg in MASS ? arg : 'br', t: {}, d: iso(), neu: true }; stopScan(); pullOff(); open = { name, arg }; const y = 0; sheet.innerHTML = SH[name](arg); if (!sheet.open) { sheet.style.animation = ''; sheet.showModal(); sheet.focus(); } sheet.scrollTop = y; if (name === 'rez') rSehen(); if (name === 'planname' || name === 'note') $('input', sheet).focus(); if (name === 'scan') { if (hiTon()) sound(); startScan(); } }
function redraw() { if (pull) pullOff(); const y = sheet.scrollTop; sheet.innerHTML = SH[open.name](open.arg); if (open.name === 'rez') rSehen(); sheet.scrollTop = y; snap(); }
const closeSheet = () => sheet.open && sheet.close();
sheet.addEventListener('close', () => { if (sheet.open) return; stopScan(); // schon wieder geöffnet: das verspätete Signal ignorieren
  if (/^crew(fire)?$/.test(open?.name || '') && crew.code && cheerNew().length) cheerSeen(); // angesehen: die Meldung verschwindet
  open = null; snap(); });
sheet.addEventListener('click', e => { if (e.target === sheet && e.offsetY < 0) zuBlatt(); });
sheet.addEventListener('cancel', e => { if (open?.name === 'log' && lgVon) { e.preventDefault(); zuBlatt(); } });
// Runterziehen schließt jedes Blatt. Steht schon etwas Ungespeichertes drin, geht es nur oben am Griff, damit nichts aus Versehen weg ist.
let pull = null, pullT;
function pullOff() { clearTimeout(pullT); pull = null; sheet.classList.remove('zieh', 'los'); sheet.style.transform = ''; sheet.style.removeProperty('--bd'); }
const pullTo = y => { sheet.style.transform = y ? `translateY(${y}px)` : ''; sheet.style.setProperty('--bd', Math.max(0, 1 - y / sheet.offsetHeight).toFixed(2)); };
const unsaved = () => ['edit', 'pick', 'fav'].includes(open?.name) || open?.name === 'mass' && Object.keys(ms.t).length > 0 || $$('input,textarea', sheet).some(i => !['checkbox', 'file', 'date', 'time'].includes(i.type) && i.value !== i.defaultValue);
sheet.addEventListener('touchstart', e => {
  if (pull?.on) { pull = { ...pull, dead: 1 }; pullTo(0); return; } // zweiter Finger bricht ab
  const t = e.touches[0], el = e.target; pull = null; if (e.touches.length > 1 || sheet.classList.contains('los') || !$('[data-a=close]', sheet)) return;
  if (el === document.activeElement && /INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.type === 'range') return;
  const grip = t.clientY - sheet.getBoundingClientRect().top < 74 && (sheet.scrollTop <= 0 || !!el.closest('.ptop')); if (!grip && (sheet.scrollTop > 0 || unsaved())) return;
  for (let p = el; p && p !== sheet; p = p.parentElement) if (p.scrollTop > 0) return;
  pull = { x: t.clientX, y: t.clientY, dy: 0, on: false, log: [[e.timeStamp, t.clientY]] };
}, { passive: true });
sheet.addEventListener('touchmove', e => {
  if (!pull || pull.dead) return; const t = e.touches[0], dx = t.clientX - pull.x, dy = t.clientY - pull.y;
  if (!pull.on) { if (!dx && !dy) return; if (dy <= Math.abs(dx) || !e.cancelable) return void (pull = null); pull.on = true; sheet.classList.add('zieh'); sheet.style.animation = 'none'; // sonst liefe die Einblendung danach noch einmal
    }
  if (e.cancelable) e.preventDefault(); pull.dy = Math.max(0, dy - 6); pull.log = [...pull.log.filter(l => e.timeStamp - l[0] < 90), [e.timeStamp, t.clientY]]; pullTo(pull.dy);
}, { passive: false });
const pullEnd = e => {
  if (!pull) return; const p = pull, [a, y] = p.log[0], v = (p.log.at(-1)[1] - y) / Math.max(16, e.timeStamp - a); pull = null; if (!p.on) return;
  sheet.classList.remove('zieh'); sheet.classList.add('los');
  const zu = !p.dead && e.type === 'touchend' && (p.dy > Math.min(150, sheet.offsetHeight * .3) || p.dy > 30 && v > .4); pullTo(zu ? sheet.offsetHeight : 0);
  pullT = setTimeout(() => { if (zu) zuBlatt(); pullOff(); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 210);
};
sheet.addEventListener('touchend', pullEnd); sheet.addEventListener('touchcancel', pullEnd);
function snap() { window.claude?.hot?.snapshot?.(() => ({ tab: S.tab, day: S.day, gym: gym.open ? 1 : 0, open: open && !['finish', 'import', 'scan', 'pick', 'log', 'sports', 'fav'].includes(open.name) ? { ...open, ed, foodBase, vals: $$('input', sheet).filter(i => i.id && i.type !== 'checkbox').map(i => [i.id, i.value]) } : null })); }
function restore(o) { if (o.name === 'edit') { if (!o.ed || !S.plan) return; ed = o.ed; } if ((['weekday', 'cal'].includes(o.name) || o.arg === 'rename') && !S.plan) return; openSheet(o.name, o.arg); foodBase = o.foodBase; o.vals.forEach(([i, v]) => { const x = document.getElementById(i); if (x) x.value = v; }); }

// ---------- Barcode ----------
const LIBSRC = 'https://cdn.jsdelivr.net/npm/barcode-detector@3.2.5/dist/iife/ponyfill.js', LIBSUM = 'sha384-8t95xhsUmHRfwPozqKyHSZVz5xUr9iHGElQJnq82cZ1yjKd2hPXuQeKFMVhtcUJd';
let scan = 0, stream = null, lib = null;
const say = t => { const m = $('#cmsg'); if (m) m.textContent = t; };
function stopScan() { scan++; stream?.getTracks().forEach(t => t.stop()); stream = null; }
const loadLib = () => lib ||= new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = LIBSRC; s.integrity = LIBSUM; s.crossOrigin = 'anonymous';
  s.onload = () => ok(new BarcodeDetectionAPI.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] })); s.onerror = no; document.head.append(s);
}).catch(e => { lib = null; throw e; });
// Bildausschnitt als Graustufen: senkrecht gemittelt gegen Rauschen, waagerecht geschärft gegen Unschärfe
const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
function grab(src, sx, sy, sw, sh, W, r, k) {
  const H = Math.max(1, Math.round(W * sh / sw)); cv.width = W; cv.height = H; cx.imageSmoothingQuality = 'high'; cx.drawImage(src, sx, sy, sw, sh, 0, 0, W, H);
  const d = cx.getImageData(0, 0, W, H); if (!k) return d;
  const p = d.data, n = W * H, g = new Float32Array(n), v = new Float32Array(n), V = 5;
  for (let i = 0; i < n; i++) g[i] = p[i * 4] * .3 + p[i * 4 + 1] * .59 + p[i * 4 + 2] * .11;
  for (let x = 0; x < W; x++) for (let y = -V, t = 0, q = 0; y < H; y++) { if (y + V < H) { t += g[(y + V) * W + x]; q++; } if (y > V) { t -= g[(y - V - 1) * W + x]; q--; } if (y >= 0) v[y * W + x] = t / q; }
  for (let y = 0; y < H; y++) {
    const o = y * W, a = v.subarray(o, o + W); let b = a;
    for (let z = 0; z < 2; z++) { const e = new Float32Array(W); for (let x = -r, t = 0, q = 0; x < W; x++) { if (x + r < W) { t += b[x + r]; q++; } if (x > r) { t -= b[x - r - 1]; q--; } if (x >= 0) e[x] = t / q; } b = e; }
    for (let x = 0; x < W; x++) { const i = (o + x) * 4; p[i] = p[i + 1] = p[i + 2] = a[x] + k * (a[x] - b[x]); }
  }
  return d;
}
// Reihum andere Aufbereitungen: Anteil des Bildes, Breite, Radius, Stärke
const TRY = [[1, 720, 6, 8], [.55, 720, 6, 8], [1, 720, 0, 0], [1, 960, 6, 8], [.55, 480, 4, 3], [1, 720, 3, 3], [.55, 720, 0, 0], [1, 480, 4, 3]];
let lens = '', zoomTo = 2, photoBusy = false;
try { lens = localStorage.getItem('gymlog-linse') || ''; } catch {}
function zoomBtn() { const t = stream?.getVideoTracks()[0], m = t?.getCapabilities?.().zoom?.max || 1, b = $('#czoom'); if (!b) return; b.hidden = m < 2; b.textContent = `Zoom ${zoomTo}×`; if (m >= 2) t.applyConstraints({ advanced: [{ zoom: Math.min(zoomTo, m) }] }).catch(() => {}); }
async function startScan(quiet) {
  const me = scan; $('.cam')?.classList.remove('ok'); $('.frz')?.remove();
  if (!navigator.mediaDevices?.getUserMedia) return say('Dieser Browser gibt die Kamera nicht frei. Mach ein Foto oder tipp die Nummer ein.');
  const size = { width: { ideal: 1920 }, height: { ideal: 1080 } }, ask = v => navigator.mediaDevices.getUserMedia({ audio: false, video: { ...size, ...v } });
  let st;
  try { st = await (lens ? ask({ deviceId: { exact: lens } }).catch(e => { if (e?.name === 'NotAllowedError') throw e; lens = ''; return ask({ facingMode: { ideal: 'environment' } }); }) : ask({ facingMode: { ideal: 'environment' } })); }
  catch (e) { return me === scan && say(e?.name === 'NotAllowedError' ? 'Die Kamera ist nicht erlaubt. Gib sie in den iPhone-Einstellungen für Safari frei, mach ein Foto oder tipp die Nummer ein.' : 'Die Kamera lässt sich gerade nicht öffnen. Mach ein Foto oder tipp die Nummer ein.'); }
  if (me !== scan) return st.getTracks().forEach(t => t.stop());
  stream = st; const v = $('#cam'); v.srcObject = st; v.play().catch(() => {}); zoomBtn();
  navigator.mediaDevices.enumerateDevices().then(l => { const b = $('#clens'); if (b && me === scan) b.hidden = rearCams(l).length < 2; }).catch(() => {});
  let det; try { det = await loadLib(); } catch { return me === scan && say('Der Scanner konnte nicht geladen werden. Prüf deine Verbindung oder tipp die Nummer ein.'); }
  const seen = {}, t0 = Date.now(); let errs = 0, tip = 0;
  if (me === scan && !quiet) say('Halte den Barcode waagerecht in den Rahmen, mit etwa 20 cm Abstand.');
  for (let i = 0; me === scan; i++) {
    try {
      const w = v.videoWidth, h = v.videoHeight;
      if (w && v.readyState >= 2) {
        const bw = Math.min(w, h * 4 / 3), [part, W, r, k] = TRY[i % TRY.length], sw = bw * part, sh = sw * .55;
        const c = (await det.detect(i % 9 === 8 ? grab(v, 0, 0, w, h, Math.min(w, 900), 0, 0) : grab(v, (w - sw) / 2, (h - sh) / 2, sw, sh, W, r, k)))[0]?.rawValue;
        errs = 0; if (me !== scan) return;
        if (c && (seen[c] = (seen[c] || 0) + 1) === 2) return lookup(c); // erst nach zwei gleichen Treffern
      }
    } catch { if (++errs === 20) return me === scan && say('Der Scanner läuft auf diesem Gerät nicht. Mach ein Foto oder tipp die Nummer ein.'); }
    const s = (Date.now() - t0) / 1000;
    if (!tip && s > 7) { tip = 1; say('Noch nichts erkannt. Geh etwas weiter weg, bis die Striche scharf sind.'); }
    if (tip === 1 && s > 15) { tip = 2; say('Klappt es nicht? Tippe auf „Foto machen“, damit stellt das iPhone am besten scharf.'); }
    await new Promise(r => setTimeout(r, 60));
  }
}
const rearCams = l => l.filter(d => d.kind === 'videoinput' && !/front|vorder|facetime/i.test(d.label));
async function readPhoto(file) {
  stopScan(); const me = scan; photoBusy = true; say('Foto wird ausgewertet …');
  const url = URL.createObjectURL(file), img = new Image();
  try {
    const det = await loadLib(); img.src = url; await img.decode();
    // Foto auf handliche Größe bringen, dann ganz, als Mitte und quer versuchen
    const f = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight)), base = [0, 1].map(q => {
      const c = document.createElement('canvas'), w = Math.round(img.naturalWidth * f), h = Math.round(img.naturalHeight * f), x = c.getContext('2d'); c.width = q ? h : w; c.height = q ? w : h;
      if (q) { x.translate(h, 0); x.rotate(Math.PI / 2); } x.drawImage(img, 0, 0, w, h); return c;
    });
    const votes = {};
    for (const part of [1, .6, .35]) for (const c of base) for (const [W, r, k] of [[1600, 0, 0], [900, 0, 0], [1200, 6, 8], [800, 6, 8], [800, 3, 3]]) {
      const w = c.width * part, h = c.height * part, code = (await det.detect(grab(c, (c.width - w) / 2, (c.height - h) / 2, w, h, Math.min(W, Math.round(w * 1.5)), r, k)))[0]?.rawValue;
      if (me !== scan) return; if (code && (votes[code] = (votes[code] || 0) + 1) === 2) return lookup(code); // erst nach zwei gleichen Treffern
    }
    say('Auf dem Foto ist kein Barcode lesbar. Versuch es nochmal oder tipp die Nummer ein.');
  } catch { if (me === scan) say('Das Foto ließ sich nicht auswerten. Tipp die Nummer ein.'); }
  finally { URL.revokeObjectURL(url); photoBusy = false; if (me === scan && open?.name === 'scan' && !stream) startScan(true); }
}
// Barcode gelesen: Bild einfrieren, Rahmen grün mit Haken und ein kurzer Ton, wie an der Kasse
function gotCode() {
  const box = $('.cam'), v = $('#cam'); if (!box) return;
  if (stream && v.videoWidth) { const c = document.createElement('canvas'); c.className = 'frz'; c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); v.after(c); }
  box.classList.add('ok'); if (hiTon()) { sound(); tone(1760, [0], .14); } say('Barcode erkannt');
}
const HAKEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
// Wie gut ist das Produkt? Aus Open Food Facts, klein gespeichert: g = Nutri-Score a–e, n = Verarbeitung 1–4, z/s/l = Zucker, gesättigtes Fett, Salz (0 wenig, 1 mittel, 2 viel), b = viele Ballaststoffe
const NOTE = { a: 'Sehr gut', b: 'Gut', c: 'In Ordnung', d: 'Lieber selten', e: 'Nur ab und zu' };
const gutOk = q => { if (!q || typeof q !== 'object') return null; const o = {}; if (NOTE[q.g]) o.g = q.g; if ([1, 2, 3, 4].includes(q.n)) o.n = q.n; ['z', 's', 'l'].forEach(k => { if ([0, 1, 2].includes(q[k])) o[k] = q[k]; }); if (q.b === 1) o.b = 1; return Object.keys(o).length ? o : null; };
// Fehlen die Stufen in der Datenbank, werden sie nach denselben Grenzen aus den Nährwerten berechnet, bei Getränken gilt die Hälfte
const STUFE = { sugars: [5, 22.5], 'saturated-fat': [1.5, 5], salt: [.3, 1.5] };
const gutAus = p => { const l = p?.nutrient_levels || {}, n = p?.nutriments || {}, half = /\d\s*(ml|cl|l)\b/i.test(p?.quantity || '') ? 2 : 1, st = k => ({ low: 0, moderate: 1, high: 2 })[l[k]] ?? (n[k + '_100g'] == null || isNaN(n[k + '_100g']) ? undefined : +n[k + '_100g'] <= STUFE[k][0] / half ? 0 : +n[k + '_100g'] <= STUFE[k][1] / half ? 1 : 2); return gutOk({ g: p?.nutriscore_grade, n: Number(p?.nova_group), z: st('sugars'), s: st('saturated-fat'), l: st('salt'), b: Number(p?.nutriments?.fiber_100g) >= 6 ? 1 : 0 }); };
// Gründe: höchstens vier. Bei schlechter Note zählen die Nachteile, sonst auch, was wenig drin ist
function gruende(q, per) {
  const minus = [q.z === 2 && 'Viel Zucker', q.s === 2 && 'Viel gesättigtes Fett', q.l === 2 && 'Viel Salz', q.n === 4 && 'Stark verarbeitet'].filter(Boolean).map(t => [t, 'mi']);
  const plus = [q.g && per && per[1] >= 3 && per[1] * 4 >= per[0] * .2 && 'Viel Eiweiß', q.b && 'Viele Ballaststoffe', ...(/[de]/.test(q.g || '') ? [] : [q.n === 1 && 'Kaum verarbeitet', q.z === 0 && 'Wenig Zucker', q.l === 0 && 'Wenig Salz'])].filter(Boolean).map(t => [t, 'pl']);
  return (/[ab]/.test(q.g || '') ? [...plus.slice(0, 4 - Math.min(2, minus.length)), ...minus] : [...minus, ...plus]).slice(0, 4);
}
// Sportnahrung hat oft keinen Nutri-Score. Dann zeigt die App, wie viel der Kalorien aus Eiweiß kommt
const EIA = [[50, 'Sehr viel Eiweiß'], [20, 'Viel Eiweiß'], [12, 'Etwas Eiweiß'], [0, 'Wenig Eiweiß']];
const nInfo = (zahl, klein, gross, text) => `<button type="button" class="nsc" data-a="qinfo" aria-expanded="false">${zahl}<span><small>${klein}</small><strong>${gross}</strong></span><em aria-hidden="true">?</em></button><p class="nwi" hidden>${text}</p>`;
const gutBox = (q, per) => {
  q ||= {}; const g = gruende(q, per), ei = per?.[0] >= 5 ? Math.min(100, Math.round(per[1] * 400 / per[0])) : -1;
  return (q.g ? nInfo(`<span class="nst" role="img" aria-label="Nutri-Score ${q.g.toUpperCase()}">${Object.keys(NOTE).map(k => `<i class="n${k} ${k === q.g ? 'an' : ''}">${k.toUpperCase()}</i>`).join('')}</span>`, 'Nutri-Score', NOTE[q.g], 'Der Nutri-Score geht von A bis E und hilft vor allem, ähnliche Produkte zu vergleichen. Er gilt für 100 g, nicht für deine Portion. Auch ein E ist ab und zu völlig in Ordnung.')
    : ei >= 0 ? nInfo(`<span class="eia ${ei >= 20 ? 'ho' : ei >= 12 ? 'mi' : ''}"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/>${ei ? `<circle class="v" cx="20" cy="20" r="17" pathLength="100" stroke-dasharray="${ei} 200" transform="rotate(-90 20 20)"/>` : ''}</svg><b>${ei}<small>%</small></b></span>`, 'Kalorien aus Eiweiß', EIA.find(([a]) => ei >= a)[1], `${ei} % der Kalorien kommen aus Eiweiß. Einen Nutri-Score gibt es für dieses Produkt nicht, bei Sportnahrung wie Proteinpulver ist er oft nicht vorgesehen.`) : '')
    + (g.length ? `<ul class="gru">${g.map(([t, c]) => `<li class="${c}">${t}</li>`).join('')}</ul>` : '');
};
const offUrl = code => `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_de,brands,quantity,serving_quantity,nutriments,nutriscore_grade,nova_group,nutrient_levels`;
// Früher gespeicherte Produkte haben noch keine Bewertung: im Hintergrund nachladen
async function gutNach(code, per) {
  try { const r = await fetch(offUrl(code), { signal: AbortSignal.timeout(10000), credentials: 'omit' }); if (!r.ok) return; const q = gutAus((await r.json()).product); if (!q || scanned !== code || open?.name !== 'food' || !$('#gut')) return; scanQ = q; $('#gut').innerHTML = gutBox(q, per); } catch {}
}
async function lookup(code) {
  gotCode(); stopScan(); const me = scan; await new Promise(r => setTimeout(r, 550)); if (me !== scan) return;
  const own = S.products?.list[code]; if (own) return fillProduct(code, own);
  if (/^2\d{12}$/.test(code)) return fillProduct(code, { name: '', per: null, shop: true }); // im Markt abgepackt, Nummer nicht eindeutig
  say('Barcode erkannt, Produkt wird gesucht …');
  try {
    const r = await fetch(offUrl(code), { signal: AbortSignal.timeout(10000), credentials: 'omit' });
    if (!r.ok && r.status !== 404) throw 0;
    const p = (await r.json()).product; if (me !== scan) return;
    const n = p?.nutriments || {}, val = k => Math.max(0, Number(n[k]) || 0), kcal = val('energy-kcal_100g') || val('energy_100g') / 4.184;
    const klar = t => String(t || '').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, '’').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(), title = klar(p?.product_name_de || p?.product_name), brand = klar(String(p?.brands || '').split(',')[0]);
    const name = (brand && !title.toLowerCase().includes(brand.toLowerCase()) ? `${title} (${brand})` : title).slice(0, 80);
    const known = n['energy-kcal_100g'] != null || n.energy_100g != null;
    fillProduct(code, { name, g: Math.min(2000, num(p?.serving_quantity)), per: known ? [kcal, val('proteins_100g'), val('carbohydrates_100g'), val('fat_100g')] : null, q: known ? gutAus(p) : null });
  } catch { if (me === scan) { $('.cam').classList.remove('ok'); say('Die Datenbank ist gerade nicht erreichbar. Versuch es gleich nochmal.'); $('#c-code').value = code; } }
}
function fillProduct(code, p) {
  openSheet('food'); $('#rec').innerHTML = ''; scanned = p.shop ? null : code; scanQ = gutOk(p.q); foodBase = p.per; $('#f-name').value = p.name || '';
  const i = $('#prod'), b = $('.scanbtn', sheet), nein = !p.per; i.hidden = false; i.className = nein ? 'nix' : ''; if (b) b.hidden = true;
  i.innerHTML = `<div class="tref"><b class="hk">${nein ? '!' : HAKEN}</b><span><small>${nein ? (p.shop ? 'Barcode aus dem Markt' : p.name ? 'Nährwerte fehlen' : 'Nicht in der Datenbank') : 'Produkt erkannt'}</small><strong ${p.name?.length > 30 ? 'class="lang"' : ''}>${esc(p.name || 'Unbekanntes Produkt')}</strong></span><button type="button" class="link" data-a="sheet" data-v="scan">Neu scannen</button></div>`
    + (p.per ? `<div id="gut">${gutBox(scanQ, p.per)}</div><p class="p100">${p.g ? 'Pro 100 g' : 'Pro 100 g. Trag noch die Menge ein.'}</p><div class="per">${[[fmt(p.per[0]), 'Kalorien'], [fmt(p.per[1], 1) + ' g', 'Eiweiß'], [fmt(p.per[2], 1) + ' g', 'Kohlenhydrate'], [fmt(p.per[3], 1) + ' g', 'Fett']].map(([a, t]) => `<div><b>${a}</b><small>${t}</small></div>`).join('')}</div>` : `<p>${p.shop ? 'Er stammt zum Beispiel von der Fleischtheke und steht in keiner Datenbank. Trag die Werte von der Packung ein.' : 'Trag die Angaben von der Packung ein. Beim nächsten Scan sind sie da.'}</p>`);
  if (p.per && !scanQ && scanned) gutNach(code, p.per);
  if (p.per && p.g) { $('#f-g').value = inp(p.g); scale(); }
  if (p.per) (p.g ? ['name', 'g', 'kcal', 'p', 'c', 'f'] : ['name']).forEach(k => $('#f-' + k).classList.add('gef'));
}

// ---------- Laufendes Training ----------
let rest = null, tick = null, saveT = null, audio = null, cur = 0;
const P = [[25, 'r', 72, 17], [20, 'b', 72, 15], [15, 'y', 72, 13], [10, 'g', 72, 11], [5, 'w', 46, 10], [2.5, 'k', 38, 9], [1.25, 'k', 30, 7]];
function saveAct() { clearTimeout(saveT); saveT = setTimeout(() => { if (act) put('main', 'active', clone(act)); }, 700); }
function openGym() { if (!act) return; keepOn(); if (act.kind) return openHi(); gym.className = col(act.color); const i = act.ex.findIndex(e => e.sets.some(s => !s.ok)); cur = Math.max(0, i); drawGym(); if (!gym.open) { (gym.showModal(), MV.run()); gym.focus(); } clearInterval(tick); tick = setInterval(clock, 500); snap(); }
gym.addEventListener('close', () => { npAus(); if (act?.kind) hiPause(); wake?.release().catch(() => {}); wake = null; clearInterval(tick); clearTimeout(saveT); if (act) put('main', 'active', clone(act)); else render(); snap(); });
gym.addEventListener('cancel', e => { if (sheet.open) e.preventDefault(); else if (np) { e.preventDefault(); npAus(); } });
const mmss = n => Math.floor(n / 60) + ':' + pad(n % 60);
// Kopfzeile im Training: Pfeil nach unten legt das Training ab, „Fertig“ schließt es ab
const gymTop = (mid, end) => `<div class="gt"><button class="gmin" data-a="min" aria-label="Training ablegen und später weitermachen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></button><div>${mid}</div><button class="gend" ${end}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7"/></svg>Fertig</button></div>`;
const noteOf = n => S.notes?.list?.[n] || '';
// Eigenes Tastenfeld für Kilo und Wiederholungen. Die Felder sind schreibgeschützt, damit die Tastatur vom Handy zu bleibt.
let np = null;
const npEl = () => np && $(`#${np.g}-${np.i}-${np.j}`);
function npAn(t) {
  if (npEl() === t) return; npAus(true); np = { i: t.dataset.i, j: t.dataset.j, g: t.dataset.g, neu: true, at: Date.now() }; t.classList.add('nkan');
  const kg = np.g === 'kg', b = document.createElement('div'); b.id = 'nkp'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Tastenfeld');
  b.innerHTML = `<div class="keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', kg ? ',' : '', '0', 'del'].map(k => k ? `<button type="button" data-a="npkey" data-v="${k}" ${k === 'del' ? DEL : k === ',' ? 'aria-label="Komma">,' : '>' + k}</button>` : '<i></i>').join('')}<button type="button" class="nkw" data-a="npgo">${kg ? 'Weiter' : 'Fertig'}</button></div>`;
  b.addEventListener('mousedown', e => e.preventDefault()); gym.append(b); gym.classList.add('nko');
  // Die Zeile muss zwischen Kopf und Tastenfeld zu sehen sein
  const z = t.closest('.set').getBoundingClientRect(), o = $('.gh', gym).getBoundingClientRect().bottom + 8, u = b.getBoundingClientRect().top - 12; if (z.bottom > u) gym.scrollTop += z.bottom - u; else if (z.top < o) gym.scrollTop -= o - z.top;
}
function npAus(weiter) {
  if (!np) return; const t = npEl(); np = null; $('#nkp')?.remove();
  if (t) { t.classList.remove('nkan'); t.value = inp(num(t.value)); if (!weiter) t.blur(); } if (!weiter) gym.classList.remove('nko');
}
function npKey(k) {
  const t = npEl(); if (!t) return; let v = t.value; const kg = np.g === 'kg';
  if (k === 'del') v = v.slice(0, -1); else if (k === ',') { if (!kg) return; if (!v.includes(',')) v = (v || '0') + ','; else if (np.neu) v = '0,'; } else { v = np.neu || v === '0' ? k : v + k; if (!(kg ? /^\d{1,4}(,\d{0,2})?$/ : /^\d{1,4}$/).test(v)) return; }
  np.neu = false; t.value = v; t.dispatchEvent(new Event('input', { bubbles: true }));
}
function npGo() { if (np?.g === 'kg') $(`#r-${np.i}-${np.j}`).focus(); else npAus(); }
// Beim Antippen kann die Zeile unter dem Finger wegrollen, dieser Klick darf das Feld nicht gleich wieder schließen
document.addEventListener('click', e => { if (np && Date.now() - np.at > 350 && !e.target.closest('#nkp') && !e.target.dataset.g) npAus(); }, true);
function drawGym() {
  npAus();
  const y = gym.scrollTop, na = act.nach, lang = !na && ruhe(history().find(w => !w.kind)) >= 10;
  gym.innerHTML = `<div class="gh">${gymTop(`<small>${esc(act.name)}</small>${na ? `<span class="num">${nice(na)}</span>` : '<span class="num" id="clock"></span>'}`, 'data-a="sheet" data-v="finish"')}<div id="now"></div><div class="gp" aria-hidden="true"><b id="gp"></b></div></div><div class="gw">${na && act.ex.length ? `<div class="mkg nal"><p><b>Training nachtragen</b><span>Pass die Zahlen an und hake die Sätze ab.</span></p><button class="btn" data-a="nalle">Alle abhaken</button></div>` : ''}<div class="row rp0" ${act.ex.length && !na ? '' : 'hidden'}><span>Satzpause<small>Startet, sobald du einen Satz abhakst</small></span><div class="stp" role="group" aria-label="Satzpause"><button data-a="rstep" data-v="-15" aria-label="15 Sekunden kürzer">−</button><b id="rlen">${mmss(restLen())}</b><button data-a="rstep" data-v="15" aria-label="15 Sekunden länger">+</button></div></div>${na ? '' : aufwaermen() + ersteHilfe()}${lang ? leichter() : ''}${act.ex.map((e, i) => {
    const nokg = e.u === 'min' || EXBY[e.n]?.m === 'mo', l = lastFor(e.n, nachVor()), m = !e.u && !lang && !na && mehrKg(e.n, act.dayId, e.r), up = m && e.sets.some(s => !s.ok && s.kg === m.kg);
    return `<section class="ex"><div class="row"><button class="icb" data-a="how" data-v="${esc(e.n)}" aria-label="${esc(e.n)}: So geht’s">${exIcon(e.n)}</button><h3 style="flex:1">${esc(e.n)}</h3></div><small>${e.r ? 'Ziel ' + esc(e.r) + (e.u ? ' ' : ' Wdh. ') : ''}${l.length ? 'Letztes Mal: ' + l.map(s => setTxt(s, e.u)).join(', ') : ''}</small><div class="exa"><button class="nz ${noteOf(e.n) ? 'da' : ''}" data-a="note" data-v="${i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.5L16.5 4l3.5 3.5L8.5 19zM14 6.5l3.5 3.5"/></svg><span>${esc(noteOf(e.n)) || 'Notiz'}</span></button><button class="nz" data-a="gswap" data-v="${i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/></svg><span>Tauschen</span></button><button class="nz" data-a="gdel" data-v="${i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 1 0 0-17M8 12h8"/></svg><span>Weglassen</span></button></div>${up ? `<div class="mkg"><p><b>Zeit für mehr Gewicht</b><span>${fmt(m.kg, 2)} kg ${m.leicht ? 'waren zweimal deutlich zu leicht' : 'hast du zweimal geschafft'}.</span></p><button class="btn" data-a="mehrkg" data-v="${i}">${fmt(m.neu, 2)} kg nehmen</button></div>` : !nokg && !m && !lang && !na && e.sets.some(s => !s.ok && !s.kg) && zuLeicht(e.n, act.dayId, e.r) ? '<div class="mkg"><p><b>Bereit für den nächsten Schritt</b><span>Nimm etwas Gewicht dazu oder mach jede Wiederholung langsamer.</span></p></div>' : ''}<div class="set sh" aria-hidden="true"><span></span><span>${nokg ? '' : 'kg'}</span><span>${UN[e.u || '']}</span><span></span></div>${e.sets.map((s, j) => `<div class="set ${s.ok ? 'ok' : ''} ${nokg ? 'nokg' : ''}"><span class="num" style="font-size:20px">${j + 1}</span><input id="kg-${i}-${j}" data-i="${i}" data-j="${j}" data-g="kg" readonly inputmode="none" value="${inp(s.kg)}" autocomplete="off" aria-label="Satz ${j + 1} Gewicht in kg"><input id="r-${i}-${j}" data-i="${i}" data-j="${j}" data-g="r" readonly inputmode="none" value="${s.r || ''}" autocomplete="off" aria-label="Satz ${j + 1} ${UN[e.u || '']}"><button data-a="ok" data-v="${i}" data-x="${j}" aria-pressed="${!!s.ok}" aria-label="Satz ${j + 1} geschafft"><svg viewBox="0 0 24 24"><path d="M4 13l5 5L20 6"/></svg></button></div>`).join('')}<div class="row"><button class="link" data-a="gadd" data-v="${i}">Satz dazu</button>${e.sets.length > 1 ? `<button class="link" data-a="gsub" data-v="${i}">Letzten Satz weg</button>` : ''}</div></section>`;
  }).join('')}${act.ex.length ? '<button class="btn two wide" style="margin-top:20px" data-a="gpick">Übungen hinzufügen</button>' : `<div class="leer"><button class="kachel w" data-a="gpick"><b>Übungen hinzufügen</b><small>${na ? 'Such dir aus, was du gemacht hast' : 'Such dir aus, was du heute machst'}</small>${exIcon('Kurzhantelcurls')}</button></div>`}${act.ex.length ? '<button class="btn wide" style="margin-top:10px" data-a="sheet" data-v="finish">Training abschließen</button>' : ''}</div><div class="rest" id="rest" hidden><span class="num" id="rt"></span><button data-a="more">+30 s</button><button data-a="skip">Weiter</button></div>`;
  gym.scrollTop = y; drawNow(); clock();
}
// Änderung am laufenden Training, die sich zurücknehmen lässt. Was danach abgehakt wurde, bleibt beim Zurücknehmen erhalten.
function gymTausch(tun, txt) {
  const alt = [...act.ex], da = new Set(alt.flatMap(e => e.sets)), kg = alt.map(e => e.sets.map(s => s.kg)), l = act.leicht, c = cur, t0 = act.start; tun(); drawGym(); saveAct();
  toast(txt, 'Rückgängig', () => { if (act?.start !== t0) return; alt.forEach((e, i) => e.sets.forEach((s, j) => { if (!s.ok && j in kg[i]) s.kg = kg[i][j]; })); act.ex = [...alt, ...act.ex.filter(e => !alt.includes(e) && e.sets.some(s => s.ok && !da.has(s)))]; act.leicht = l; cur = c; drawGym(); saveAct(); }, 10000);
}
// Fragt nach, wenn eine Zahl nach einem Tippfehler aussieht, etwa 600 statt 60 kg
function vertippt(e, s) {
  const alt = Math.max(0, ...history().filter(w => !w.kind).flatMap(w => w.ex.filter(x => x.n === e.n)).flatMap(x => x.sets.map(y => y.kg)), ...e.sets.filter(x => x.ok).map(x => x.kg));
  return s.kg > 500 || alt >= 10 && s.kg > alt * 2.5 && s.kg - alt > 30 ? `${fmt(s.kg, 2)} kg? Schau noch mal nach.` : !e.u && s.r > 100 ? `${fmt(s.r)} Wiederholungen? Schau noch mal nach.` : '';
}
function drawNow() {
  if (!act) return;
  const sets = act.ex.flatMap(e => e.sets), okn = sets.filter(s => s.ok).length;
  if ($('#gp')) { $('#gp').style.width = okn / (sets.length || 1) * 100 + '%'; $('.gend', gym).classList.toggle('all', okn > 0 && okn === sets.length); }
  const e = act.ex[cur], n = $('#now'); if (!n) return; if (!e) { n.innerHTML = `<h2 style="margin-top:8px">${act.nach ? 'Was hast du gemacht?' : 'Womit fängst du an?'}</h2>`; return; }
  const j = e.sets.findIndex(s => !s.ok), s = e.sets[j < 0 ? e.sets.length - 1 : j], kg = num(s?.kg); let left = (kg - 20) / 2, out = [];
  if (e.b) P.forEach(p => { while (left >= p[0] - 1e-9) { out.push(p); left -= p[0]; } });
  n.innerHTML = `<div class="now"><div><h2>${esc(e.n)}</h2><span>${j < 0 ? 'Alle Sätze geschafft' : `Satz ${j + 1} von ${e.sets.length}`}</span></div><span class="num">${kg ? fmt(kg, 2) + ' kg' : ''}</span></div>` + (e.b ? `<div class="load-bar" aria-hidden="true"><u></u>${out.map(p => `<i class="${p[1]}" style="height:${p[2]}px;width:${p[3]}px;background:${p[1] === 'k' ? '#222' : 'var(--c)'}"></i>`).join('')}</div><span>${out.length ? `Je Seite ${out.map(p => fmt(p[0], 2)).join(' + ')}, Stange 20 kg` : 'Nur die Stange, 20 kg'}</span>` : '');
}
function clock() {
  const c = $('#clock'); if (!c || !act) return; const m = Math.floor((Date.now() - act.start) / 1000); c.textContent = (m >= 3600 ? Math.floor(m / 3600) + ':' + pad(Math.floor(m / 60) % 60) : Math.floor(m / 60)) + ':' + pad(m % 60);
  const r = $('#rest'); r.hidden = !rest; if (!rest) return;
  const l = Math.ceil((rest.end - Date.now()) / 1000);
  if (l <= 0 && !rest.rung) { rest.rung = true; beep(); }
  if (l < -8) { rest = null; r.hidden = true; return; }
  $('#rt').textContent = l > 0 ? Math.floor(l / 60) + ':' + pad(l % 60) : 'Nächster Satz'; r.style.setProperty('--p', Math.max(0, l / rest.len * 100) + '%');
}
// Ton im Kurs: dreimal kurz vor jeder Übung, lang und hoch beim Start, zweimal tief bei der Pause. iOS erlaubt Ton erst nach einem Tippen
const hiTon = () => S.settings.ton !== 0;
function sound() { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch {} }
function tone(f, at = [0], len = .13) {
  if (!hiTon()) return; sound();
  try { at.forEach(t => { const o = audio.createOscillator(), g = audio.createGain(), a = audio.currentTime + t; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.8, a + .01); g.gain.setValueAtTime(.8, a + len - .03); g.gain.linearRampToValueAtTime(0, a + len); o.connect(g).connect(audio.destination); o.start(a); o.stop(a + len + .01); }); } catch {}
}
const toneGo = () => tone(1320, [0], .55), tonePause = () => tone(440, [0, .26], .2), toneTick = () => tone(880);
function beep(f = 880, at = [0, .25]) { try { at.forEach(t => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f; g.gain.value = .15; o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .14); }); } catch {} }
// Beim allerersten Krafttraining mit Gewichten: womit man anfängt
const OHNE = new Set(HEIM.flatMap(h => h[1]));
const ersteHilfe = () => act.ex.some(e => !e.u && !OHNE.has(e.n)) && !history().some(w => !w.kind) ? '<p class="tipp eh"><b>Dein erstes Training</b>Fang leicht an. Das Gewicht passt, wenn du am Ende vom Satz noch zwei bis drei Wiederholungen schaffen würdest.</p>' : '';
const aufwaermen = () => { const k = history().filter(w => !w.kind); return !act.ex.length || k.length >= 6 && ruhe(k[0]) < 10 ? '' : `<p class="tipp eh"><b>Erst aufwärmen</b>${act.ex.every(e => OHNE.has(e.n)) ? 'Lauf zwei Minuten auf der Stelle. Kreise dann Arme und Hüfte.' : 'Fünf Minuten locker auf dem Rad oder Laufband. Danach ein Satz mit wenig Gewicht.'}</p>`; };
// Nach einer langen Pause auf Wunsch alle offenen Gewichte senken
const leichter = () => act.leicht || !act.ex.some(e => e.n !== 'Klimmzüge mit Unterstützung' && e.sets.some(s => !s.ok && s.kg)) ? '' : '<div class="mkg"><p><b>Schön, dass du wieder da bist</b><span>Nach der Pause fängst du besser etwas leichter an.</span></p><button class="btn" data-a="gleicht">Alles leichter machen</button></div>';
// Nachtragen: act.nach ist der Tag, für den ein vergessenes Training eingetragen wird. Ohne Uhr, Satzpause und Tipps
const nachMin = () => history().find(w => !w.kind && w.start < act.start && w.dayId === act.dayId && w.name === act.name && w.min > 9)?.min || dauer(act.ex.map(e => ({ r: e.r, s: e.sets.filter(s => s.ok).length || 1 })));
const nachStart = d => d === iso() ? Date.now() : day(d).getTime() + 432e5 + Date.now() % 36e5, nachVor = () => act?.nach ? act.start : Infinity, nachTag = d => nice(d).replace(/^(Heute|Gestern)$/, x => x.toLowerCase()), nachFrei = () => !act || freiLeer();
let nt = { d: '', q: null };
const mkEx = (e, vor) => { let l = lastFor(e.n, vor); if (!l.length) l = lastFor(e.n); const u = unit(e.r); return { n: e.n, r: e.r || '', b: !!e.b, ...(u ? { u } : {}), sets: [...Array(Math.max(1, Math.min(12, e.s || 3)))].map((_, j) => { const p = l[j] || l.at(-1); return { kg: p?.kg || 0, r: p?.r || (u ? parseInt(e.r) || 0 : 0), ok: false }; }) }; };

// Bildschirm anlassen, solange ein Training offen ist
let wake = null;
async function keepOn() { try { wake ||= await navigator.wakeLock.request('screen'); wake.onrelease = () => { wake = null; }; } catch { wake = null; } }

// ---------- Geführter Timer für HIIT und Mobilität ----------
// act.hi: i = Schritt, end = Ende des Schritts als Uhrzeit (0 = angehalten), left = Rest in ms, ok = geschaffte Schritte
const LBL = { prep: 'Mach dich bereit', work: { hiit: 'Übung', mobil: 'Dehnen' }, rest: 'Pause' };
let hiBeep = 0;
// Nach einer Unterbrechung den Ton beim nächsten Tippen wieder freigeben
gym.addEventListener('click', () => { if (act?.hi && hiTon()) sound(); });
function openHi() { gym.className = col(act.color); drawHi(); if (!gym.open) { (gym.showModal(), MV.run()); gym.focus(); } clearInterval(tick); tick = setInterval(hiTick, 200); snap(); }
function hiPause() { const h = act.hi; if (h.end) { h.left = Math.max(0, h.end - Date.now()); h.end = 0; } }
function hiGo(i, from) { const st = steps(act), h = act.hi; h.i = Math.max(0, i); hiBeep = 0; if (h.i >= st.length) { h.end = 0; h.left = 0; saveAct(); A.finish(); return false; } h.left = st[h.i].len * 1000; if (h.end) h.end = (from || Date.now()) + h.left; return true; }
function hiTick() {
  if (!act?.hi) return; const h = act.hi, st = steps(act), i = h.i;
  while (h.end && Date.now() >= h.end) {
    if (st[h.i].t === 'work') h.ok[h.i] = 1;
    if (Date.now() - h.end > 60000) { hiGo(h.i + 1, 0); if (!act) return; hiPause(); h.left = st[h.i].len * 1000; break; } // Handy war lange gesperrt: anhalten
    if (!hiGo(h.i + 1, h.end)) return;
    if (st[h.i].t === 'work') toneGo(); else tonePause();
  }
  if (h.i !== i) { saveAct(); return drawHi(1); }
  const l = Math.ceil((h.end ? h.end - Date.now() : h.left) / 1000), t = $('#ht'); if (!t) return;
  if (h.end && l <= 3 && l > 0 && st[h.i].t !== 'work') { // Letzte drei Sekunden vor der Übung: gelb und Piep, Piep, Piep
    if (hiBeep !== l) { hiBeep = l; toneTick(); }
    const b = $('.hi', gym), p = $('.hs', gym); if (!b.classList.contains('soon')) { b.classList.add('soon'); p.className = 'hs lg'; p.textContent = 'Gleich geht’s los'; }
  }
  t.textContent = l >= 60 ? Math.floor(l / 60) + ':' + pad(l % 60) : l; $('#hb').style.width = (1 - l / st[h.i].len) * 100 + '%';
}
function drawHi(neu) {
  const h = act.hi, st = steps(act), s = st[h.i], e = act.ex[s.x], nx = st.slice(h.i + 1).find(x => x.t === 'work'), l = LBL[s.t], txt = !h.end ? 'Angehalten' : s.rp ? 'Lange Pause' : l[act.kind] || l, on = hiTon();
  gym.innerHTML = `<div class="hi ${!h.end ? 'stop' : s.t === 'rest' ? 'pau' : s.t} ${neu ? 'neu' : ''} ${act.kind === 'mobil' ? 'sanft' : ''}">${gymTop(`<small>${esc(act.name)}</small><span>Runde ${s.r + 1} von ${act.rounds}</span>`, 'data-a="hiend"')}
<p class="hs ${txt.length > 8 ? 'lg' : ''}" role="status">${txt}</p><div class="hp"><button data-a="how" data-v="${esc(e.n)}" aria-label="${esc(e.n)}: So geht’s">${exMove(e.n, 1)}<span>So geht’s</span></button><button class="ton" data-a="ton" aria-pressed="${on}" aria-label="Ton"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="${on ? 'M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11' : 'M15.500 9.500l5 5M20.500 9.500l-5 5'}"/></svg></button></div><h2>${s.t === 'work' ? '' : 'Gleich: '}${esc(e.n)}</h2>${HOW[e.n] ? `<p class="cue">${HOW[e.n].cue}</p>` : ''}<div class="num ht" id="ht"></div><div class="hbar"><b id="hb"></b></div><p class="hn">${s.t === 'work' ? (nx ? `Danach: ${esc(act.ex[nx.x].n)}` : act.home ? 'Letzte Übung' : 'Letztes Intervall') : s.rp ? `Runde ${s.r} geschafft, gleich kommt Runde ${s.r + 1}` : `Dann ${act.work} Sekunden ${act.kind === 'mobil' ? 'dehnen' : 'Übung'}`}</p>
<div class="hc"><button data-a="hiback" aria-label="Zurück"><svg viewBox="0 0 24 24"><path d="M18 5L9 12L18 19ZM6 5V19"/></svg></button><button class="go" data-a="hiplay" aria-label="${h.end ? 'Anhalten' : 'Weiter'}"><svg viewBox="0 0 24 24"><path d="${h.end ? 'M8 5V19M16 5V19' : 'M7 4L20 12L7 20Z'}"/></svg></button><button data-a="hinext" aria-label="Überspringen"><svg viewBox="0 0 24 24"><path d="M6 5L15 12L6 19ZM18 5V19"/></svg></button></div></div>`;
  hiTick();
}

// ---------- Tastatur ----------
// iOS legt die Tastatur über die Seite. Das Eingabefenster zieht deshalb in den sichtbaren Bereich darüber.
const vv = window.visualViewport; let full = 0, fullW = 0;
function keyboard() {
  if (vv.scale > 1.01) return;
  if (fullW !== innerWidth) { fullW = innerWidth; full = 0; } full = Math.max(full, vv.height);
  const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName), kb = typing && full - vv.height > 120, r = document.documentElement;
  r.classList.toggle('kb', kb); r.style.setProperty('--vt', vv.offsetTop + 'px'); r.style.setProperty('--vh', vv.height + 'px'); r.style.setProperty('--kb', (kb ? full - vv.height : 0) + 'px');
  if (kb && sheet.open) seen();
}
function seen() {
  const f = document.activeElement; if (!f || !sheet.contains(f) || f.id === 'pq' || f.id === 'rq') return;
  const a = f.getBoundingClientRect(), b = sheet.getBoundingClientRect(), low = f.id === 'f-name' && $('.hits') ? $('.hits').getBoundingClientRect().bottom : a.bottom;
  if (low > b.bottom - 16) sheet.scrollTop += Math.min(low - b.bottom + 16, a.top - b.top - 40); else if (a.top < b.top + 30) sheet.scrollTop -= b.top + 30 - a.top;
}
if (vv) { vv.addEventListener('resize', keyboard); vv.addEventListener('scroll', keyboard); document.addEventListener('focusin', () => setTimeout(keyboard, 60)); document.addEventListener('focusout', () => setTimeout(keyboard, 60)); }

// Was beim Speichern auf Tagen passiert, an denen schon etwas steht
function edTage() {
  const plus = [], statt = [];
  ed.wd.forEach((on, i) => { const o = tagPl(i, ed.wo).filter(p => p.id !== ed.id); if (!on || !o.length) return; const k = ed.platz?.[0] === i ? ed.platz[1] : 1, weg = o.length > 1 || (ed.platz?.[0] === i && k === 0) ? o[Math.min(k, o.length - 1)] : null; (weg ? statt : plus).push(`${WD[i]} ${esc((weg || o[0]).name)}`); });
  return (plus.length ? `<small class="edz">Zusammen mit: ${plus.join(', ')}</small>` : '') + (statt.length ? `<small class="edz">Ersetzt dort: ${statt.join(', ')}</small>` : '');
}
// ---------- Aktionen ----------
const swap = (a, i, j) => { [a[i], a[j]] = [a[j], a[i]]; };
// Eigene oder angepasste Pläne wandern beim Wechsel nach „Deine Pläne“
function switchPlan(p) {
  if (!ready()) return; const old = S.plan, was = S.saved, n = clone(was || { plans: {} });
  delete n.plans[p.id]; if (old?.own) { old.id ||= uid(); const { wo: _, ...alt } = old; n.plans[old.id] = alt; } delete p.wo;
  if (old?.own || was) put('main', 'saved', n);
  if (!old && !Object.values(S.workouts).some(w => w.date >= monday(iso()))) put('main', 'settings', { ...S.settings, ab: iso() });
  put('main', 'plan', p); closeSheet(); scrollTo(0, 0);
  if (old) toast('Plan gewechselt.', 'Rückgängig', () => { if (old.own || was) put('main', 'saved', was || { plans: {} }); put('main', 'plan', old); });
}
const editPlan = p => put('main', 'plan', { ...p, own: true, id: p.id || uid() });
const A = {
  ...CREW_A, ...LI_A,
  note(i) { openSheet('note', act.ex[i].n); },
  mpick(k) { ms.k = k; ms.neu = true; redraw(); },
  mnext() { const l = Object.keys(MASS); ms.k = l[(l.indexOf(ms.k) + 1) % l.length]; ms.neu = true; redraw(); },
  allw() { S.allw = !S.allw; render(); if (!S.allw) $('#vtr').scrollIntoView(); }, // beim Einklappen zurück zum Anfang der Liste
  mshow(k) { S.mk = k; render(); },
  delmass(v) { const o = S.body[v]; put('body', v, null); redraw(); toast('Maße gelöscht.', 'Rückgängig', () => { put('body', v, o); if (open?.name === 'masses') redraw(); }); },
  key(k) {
    if (open?.name === 'mass') return mKey(k);
    let v = wg.v;
    if (k === 'del') v = v.slice(0, -1).replace(/,$/, ''); else if (k === ',') v = v && !v.includes(',') ? v + ',' : v;
    else if (/,\d$/.test(v)) return; else if (v || k !== '0') { v += k; if (!v.includes(',') && +v > 400) v = v.slice(0, -1) + ',' + k; }
    wg.v = v; $('#wgd').innerHTML = wgShow(); $('#wgb').disabled = !wgOk();
  },
  onext() { if (onb.i === onb.st.length - 1) { const o = onb, n = o.name; onb = null; S.tab = 'heute'; saveOnb(o); render(); toast(n ? `Los geht’s, ${n}!` : 'Los geht’s!'); } else { onb.i++; if (onb.st[onb.i] === 'plan') saveOnb(onb); render(); } scrollTo(0, 0); },
  osex(k) { onb.sex = k; render(); Object.keys(GOALS).forEach(z => { new Image().src = `film/ziel-${z}-${k}.webp`; }); clearTimeout(sexT); sexT = setTimeout(() => { if (onb?.st[onb.i] === 'sex') A.onext(); }, 350); },
  sexset(k) { if (!ready()) return; put('main', 'settings', { ...S.settings, sex: k }); if (open?.name === 'sex') { closeSheet(); toast('Passt. Ändern kannst du das unter Verlauf in den Einstellungen.'); } },
  einst() { if (!ready()) return; es = { name: S.settings.name || '', sex: S.settings.sex || 'm' }; openSheet('einst'); },
  einsex(k) { es.sex = k; $$('.sexs button', sheet).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === k)); },
  krakt(i) { kr.akt = +i; $$('.krakt button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === i)); },
  krplus(by) { kr.v = Math.min(kr.erg.max, Math.max(kr.erg.min, kr.v + +by)); $('#krb').innerHTML = krBox(); },
  krok() {
    if (onb) { onb.kcal = kr.v; return A.onext(); } if (!ready()) return;
    const m = macPct(), v = kr.v; put('main', 'settings', { ...S.settings, ...krSet(), goal: krWerte().ziel, kcal: v, macro: m.own ? 1 : 0, ...Object.fromEntries(MK.map(k => [MAC[k][3], m.own ? gramm(k, m[k], v) : 0])) }); krKg(); closeSheet(); toast(`Gespeichert: ${fmt(v)} kcal am Tag.`);
  },
  krohne() { onb.kcal = 0; A.onext(); },
  krback() { kr.erg = null; redraw(); },
  oback() { krLies(); onb.i--; render(); scrollTo(0, 0); },
  oskip() { onb.name ||= ($('#o-name')?.value || '').trim(); krLies(); const o = onb; onb = null; S.tab = 'heute'; saveOnb(o); render(); scrollTo(0, 0); },
  ogoal(k) { onb.goals = onb.goals.includes(k) ? onb.goals.filter(x => x !== k) : [...onb.goals, k]; render(); },
  oset(k, v) { onb[k] = +v; render(); },
  oplan(i) { const n = onb.name; onb = null; S.tab = 'heute'; A.split(i); toast(n ? `Dein Plan steht, ${n}. Los geht’s!` : 'Dein Plan steht. Los geht’s!'); },
  oown() { onb = null; S.tab = 'plan'; render(); openSheet('planname', 'new'); },
  oall() { tDays = onb.days; onb = null; S.tab = 'plan'; render(); scrollTo(0, 0); },
  tab(v) { wv = 0; nurW = null; if (v !== S.tab) $$('details', view).forEach(d => d.open = false); S.tab = v; S.allw = false; cal = { m: '', d: '' }; if (v === 'essen') S.day = iso(); render(); scrollTo(0, 0); snap(); },
  sheet(v, x) { openSheet(v, x); }, close: zuBlatt, other() { openSheet('other'); }, otab(k) { otab = k; redraw(); }, look(k) { lookY = sheet.scrollTop; openSheet('look', k); }, lookback() { openSheet('other'); sheet.scrollTop = lookY; }, food(v) { if (S.tab !== 'essen') S.day = iso(); fm = { m: v || mealAt(new Date()), id: '' }; openSheet('food'); },
  foodedit(v) { const f = S.food[S.day]?.items[v]; if (!f) return; fm = { m: mealOf(f), id: v }; openSheet('food'); },
  macro(v) { zi.own = !!v; if (!v) Object.assign(zi, autoPct(zi.kcal)); $('#mbox').innerHTML = macBox(); },
  macfill() { let c = 100 - zi.p - zi.f; if (c < 0) return toast('Eiweiß und Fett sind zusammen schon über 100 %. Mach davon eins kleiner.'); zi.c = c; $('#mbox').innerHTML = macBox(); },
  meal(k) { fm.m = k; $$('.meals button', sheet).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === k)); $('#rec').innerHTML = $('#f-name').value ? '' : recBox(); },
  tdays(n) { tDays = +n; if (sheet.open) redraw(); else render(); },
  tpl(i) { openSheet('tpl', { i: +i, back: open?.name === 'splits' && sheet.open }); },
  tuse(i) { closeSheet(); if (onb) A.oplan(i); else A.split(i); },
  split(v) {
    const t = SPLITS[v], days = [...new Set(t[2].filter(Boolean))].map(tDay);
    switchPlan({ id: uid(), name: t[0], days, week: [...abHeute(t[2])] });
  },
  load(v) { const p = S.saved?.plans[v]; if (p) switchPlan(clone(p)); },
  delplan(v) { if (!ready()) return; const old = S.saved, n = clone(old); delete n.plans[v]; put('main', 'saved', n); if (open) redraw(); toast('Plan gelöscht.', 'Rückgängig', () => { put('main', 'saved', old); if (open?.name === 'splits') redraw(); }); },
  ewd(i) { ed.wd[i] = !ed.wd[i]; redraw(); },
  setday(v, x) {
    if (!ready()) return; const [i, k, m] = wx(x), p = clone(S.plan), d = byId(v), voll = tagPl(i, m).length > k;
    aendern(p, m, [i], q => { if (d) dazu(q, i, d, voll ? k : undefined); else (k ? q.week2 : q.week)[i] = ''; });
    editPlan(ordne(p)); if (d) closeSheet(); else openSheet('weekday', `${i}${m ? '~' + m : ''}`);
  },
  tagtausch(x) { if (!ready()) return; const [i, , m] = wx(x), p = clone(S.plan); aendern(p, m, [i], q => { [q.week[i], q.week2[i]] = [q.week2[i], q.week[i]]; }); editPlan(ordne(p)); redraw(); },
  planw(n) { nurW = null; wv = Math.max(0, Math.min(WV, wv + +n)); render(); },
  planweg() { if (!ready()) return; const old = S.plan, p = clone(old); delete p.wo?.[shift(monday(iso()), wv * 7)]; editPlan(ordne(p)); toast('Wieder wie immer.', 'Rückgängig', () => put('main', 'plan', old)); },
  fuer(k) { nurW = !!+k; redraw(); },
  edit(v) { const d = byId(v); if (!d) return openSheet('kind'); ed = { ...clone(d), wo: wvM(), wd: WD.map((_, i) => tagPl(i, wvM()).includes(d)) }; openSheet('edit'); },
  newday(k0, tag) { const kurs = k0 === 'kurs', kind = kurs ? 'sport' : k0, [ti, pz, wm] = wx(tag || ''); ed = { id: uid(), isNew: true, wo: tag ? wm : wvM(), ...(pz !== undefined ? { platz: [ti, pz] } : {}), wd: WD.map((_, i) => !!tag && i === ti), name: '', color: !kurs && (kind === 'sport' || kind === 'mobil') ? 'g' : 'rbygw'[S.plan.days.length % 5], ex: [], ...(kind ? { kind } : {}), ...(kind === 'hiit' ? { work: 40, rest: 20, rounds: 3 } : kind === 'mobil' ? { work: 45, rest: 10, rounds: 2 } : {}) }; if (kurs) { A.ecourse(1); return openSheet('edit'); } openSheet(kind === 'sport' ? 'sports' : 'edit', 'new'); },
  sports(m) { openSheet('sports', m); },
  course(v) { if (!ready()) return; const d = byId(v); logSport(HK, d && { name: HK, color: d.color, id: d.id }); },
  ecourse(v) {
    if (v) { ed.kind = 'sport'; ed.sport = HK; ed.min ||= SPORTBY[HK].min; if (!ed.name.trim()) ed.name = HK; }
    else { ed.kind = 'hiit'; if (ed.name === HK) ed.name = ''; ed.work ||= 40; ed.rest ??= 20; ed.rounds ||= 3; }
    redraw();
  },
  sport(n, m) { if (m === 'log') return logSport(n); if (!ed.name.trim() || ed.name === ed.sport) ed.name = n; ed.sport = n; if (m === 'new' || !ed.min) ed.min = SPORTBY[n]?.min || 60; openSheet('edit'); },
  eff(k) { lg.eff = +k; redraw(); },
  estep(k, by) { ed[k] = Math.min(LIM[k][1], Math.max(LIM[k][0], ed[k] + +by)); redraw(); },
  heim() { hm = { g: -1, sel: [], z: heimWahl(S.settings.heim) }; openSheet('heim'); },
  hnext() { if (hm.sel.length) openSheet('heimz'); }, hzback() { openSheet('heim'); },
  hzp(w, p) { hm.z = { ...hm.z, w: +w, p: +p }; redraw(); }, hzr(n) { hm.z = { ...hm.z, r: +n }; redraw(); },
  hzst(k, x) { const [a, b, s] = HLIM[k]; hm.z = { ...hm.z, [k]: Math.min(b, Math.max(a, hm.z[k] + s * x)) }; redraw(); },
  hg(i) { hm.g = +i; $$('.pf button', sheet).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === i)); drawHeim(); sheet.scrollTop = 0; },
  htog(n) { hm.sel = hm.sel.includes(n) ? hm.sel.filter(x => x !== n) : [...hm.sel, n]; drawHeim(); },
  // Bunte Mischung: aus jedem Bereich etwas, dann in gemischter Reihenfolge
  hzuf() { const mi = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); hm.sel = mi(HEIM.flatMap(([, l], i) => mi(l).slice(0, [2, 3, 3, 2][i]))); hm.g = -1; $$('.pf button', sheet).forEach((b, i) => b.setAttribute('aria-pressed', !i)); drawHeim(); },
  hgo() { if (!hm.sel.length || !ready()) return; if (JSON.stringify(hm.z) !== JSON.stringify(S.settings.heim)) put('main', 'settings', { ...S.settings, heim: hm.z }); A.start('home', heimTag()); },
  quick(k) { A.start(k, { id: '', name: DAYS[k][0], color: DAYS[k][1], ex: unpack(k), ...DAYS[k][3] }); },
  ton() { put('main', 'settings', { ...S.settings, ton: hiTon() ? 0 : 1 }); drawHi(); toast(hiTon() ? 'Ton ist an.' : 'Ton ist aus.'); if (hiTon()) toneTick(); },
  hiplay() { const h = act.hi; sound(); keepOn(); if (h.end) hiPause(); else h.end = Date.now() + h.left; saveAct(); drawHi(); },
  hinext() { if (hiGo(act.hi.i + 1)) { saveAct(); drawHi(); } },
  hiback() { const h = act.hi, st = steps(act), gone = st[h.i].len * 1000 - (h.end ? h.end - Date.now() : h.left); let i = h.i; if (gone < 2000 || st[i].t !== 'work') { i--; while (i > 0 && st[i].t !== 'work') i--; } delete h.ok[i]; hiGo(i); saveAct(); drawHi(); },
  hiend() { hiPause(); drawHi(); openSheet('finish'); },
  ecol(v) { ed.color = v; redraw(); }, eup(i) { swap(ed.ex, +i, i - 1); redraw(); }, edown(i) { swap(ed.ex, +i, +i + 1); redraw(); }, edel(i) { ed.ex.splice(i, 1); redraw(); }, eadd() { openPick('edit'); }, zoom() { zoomTo = zoomTo % 3 + 1; zoomBtn(); }, photo() { $('#cfile').click(); },
  async lens() {
    const l = rearCams(await navigator.mediaDevices.enumerateDevices()), id = stream?.getVideoTracks()[0]?.getSettings().deviceId, n = l[(l.findIndex(d => d.deviceId === id) + 1) % l.length]; if (!n) return;
    lens = n.deviceId; try { localStorage.setItem('gymlog-linse', lens); } catch {} stopScan(); say('Kamera wechselt …'); startScan();
  },
  eswap(i) { openPick('swap', +i); }, gpick() { openPick('gym'); },
  etpl(k) { ed.tpl = k; ed.ex = unpack(k); if (!ed.name.trim() || Object.values(DAYS).some(d => d[0] === ed.name)) { ed.name = DAYS[k][0]; ed.color = DAYS[k][1]; } Object.assign(ed, DAYS[k][3]); redraw(); },
  eset(i, d) { ed.ex[i].s = Math.min(12, Math.max(1, (Math.round(num(ed.ex[i].s)) || 3) + +d)); redraw(); },
  part(k) { pk.art = k; pk.q = ''; redraw(); sheet.scrollTop = 0; },
  pg(i) { pk.g = +i; const x = $('.pf').scrollLeft; redraw(); $('.pf').scrollLeft = x; sheet.scrollTop = 0; },
  ptog(n) { pk.sel = pk.sel.includes(n) ? pk.sel.filter(x => x !== n) : pkTausch() ? [n] : [...pk.sel, n]; if (pkTausch()) return A.pdone(); drawPick(); },
  pown() { const n = pk.q.trim().slice(0, 60); if (!pk.sel.includes(n)) pk.sel.push(n); pk.q = ''; $('#pq').value = ''; if (pkTausch()) return A.pdone(); drawPick(); sheet.scrollTop = 0; },
  pdone() {
    if (!pk.sel.length) return;
    if (pk.mode === 'gym') { const plan = S.plan?.days.flatMap(d => d.ex) || []; cur = act.ex.length; pk.sel.forEach(n => act.ex.push(mkEx(plan.find(e => e.n === n) || newEx(n), nachVor()))); closeSheet(); drawGym(); gym.scrollTop = cur ? gym.scrollTop + $$('.ex', gym)[cur].getBoundingClientRect().top - $('.gh', gym).getBoundingClientRect().bottom : 0; saveAct(); return; }
    if (pk.mode === 'gswap') {
      // Abgehakte Sätze der alten Übung bleiben stehen, die neue übernimmt die offenen
      const i = pk.i, o = act.ex[i], n = pk.sel[0], ok = o.sets.filter(s => s.ok), x = S.plan?.days.flatMap(d => d.ex).find(e => e.n === n) || newEx(n), neu = mkEx({ ...x, r: !o.u && o.r && !unit(x.r) ? o.r : x.r, s: Math.max(1, o.sets.length - ok.length) });
      closeSheet(); gymTausch(() => { act.ex.splice(i, 1, ...(ok.length ? [{ ...o, sets: ok }] : []), neu); cur = i + !!ok.length; }, `Getauscht: ${n}.`); return;
    }
    if (pk.mode === 'swap') ed.ex[pk.i] = { ...newEx(pk.sel[0]), s: ed.ex[pk.i].s }; else ed.ex.push(...pk.sel.map(newEx));
    openSheet('edit');
  },
  ekill() { if (!ready()) return; const old = S.plan, p = clone(old); p.days = p.days.filter(d => d.id !== ed.id); editPlan(ordne(p)); closeSheet(); toast('Trainingstag gelöscht.', 'Rückgängig', () => put('main', 'plan', old)); },
  start(v, q, nach) {
    if (!ready()) return; const d = q || byId(v); if (d?.kind === 'sport') return logSport(d.sport, d, nach);
    if (d && freiLeer()) { nach ||= act.nach; if (nach && timed(d)) { nt = { d: nach, q: d }; return openSheet('nmin'); } act = null; }
    closeSheet(); if (act) return openGym(); if (nach && timed(d)) { nt = { d: nach, q: d }; return openSheet('nmin'); }
    const t0 = nach ? nachStart(nach) : Date.now();
    if (timed(d)) { act = { start: Date.now(), dayId: d.id, name: d.name, color: d.color, kind: d.kind, work: d.work, rest: d.rest, rounds: d.rounds, ...(d.rp ? { rp: d.rp } : {}), ...(d.home ? { home: 1 } : {}), ex: d.ex.map(e => ({ n: e.n })), hi: { i: 0, end: 0, left: 10000, ok: {} } }; openGym(); A.hiplay(); return put('main', 'active', clone(act)); }
    act = { start: t0, ...(nach ? { nach } : {}), dayId: v, name: d ? d.name : 'Freies Training', color: d ? d.color : 'w', ex: d ? d.ex.map(e => mkEx(e, t0)) : [], ...(d?.pause ? { pause: d.pause } : {}) };
    put('main', 'active', clone(act)); openGym(); gym.scrollTop = 0; if (!act.ex.length) A.gpick();
  },
  nach(d) { if (!ready()) return; if (!nachFrei()) return toast('Schließ erst dein laufendes Training ab.'); nt = { d: d && d <= iso() ? d : shift(iso(), -1), q: null }; openSheet('nach'); },
  nstart(v, d) { A.start(v, undefined, d || nt.d); },
  nalle() { act.ex.forEach(e => e.sets.forEach(s => { if (s.r) s.ok = true; })); drawGym(); saveAct(); if (act.ex.some(e => e.sets.some(s => !s.ok))) toast('Bei leeren Sätzen fehlen noch die Wiederholungen.'); },
  gym: openGym, min() { gym.close(); },
  ok(i, j) {
    const e = act.ex[i], s = e.sets[j]; cur = +i;
    if (!s.ok && !s.r) { $(`#r-${i}-${j}`).focus(); return toast('Trag noch die Wiederholungen ein.'); }
    const v = !s.ok && !s.sure && vertippt(e, s); if (v) { npAus(); return toast(v, 'Stimmt so', () => { if (!s.ok) { s.sure = 1; A.ok(i, j); } }, 10000); }
    $('.toast', gym)?.remove();
    s.ok = !s.ok; const b = $(`#kg-${i}-${j}`).parentNode; b.classList.toggle('ok', s.ok); $('button', b).setAttribute('aria-pressed', s.ok);
    if (s.ok) {
      // Noch leere Sätze danach (v: schon vorausgefüllt) bekommen dieselben Werte, dann reicht dort ein Tippen auf den Haken
      e.sets.forEach((x, k) => { if (k <= j || x.ok || !x.v && (x.kg || x.r && !e.u)) return; x.kg = s.kg; if (x.v || !x.r) x.r = s.r; x.v = 1; $(`#kg-${i}-${k}`).value = inp(x.kg); $(`#r-${i}-${k}`).value = x.r || ''; });
      if (!act.nach) { const n = restLen(); rest = { end: Date.now() + n * 1000, len: n };
      try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {} }
      if (e.sets.every(x => x.ok)) { const k = act.ex.findIndex(x => x.sets.some(y => !y.ok)); if (k >= 0) cur = k; else rest = null; }   // alles geschafft: keine Pause mehr
      if (!act.nach && !e.pr && record(e, [s], act.start)) { e.pr = 1; prBanner(e, s); }
    } else { rest = null; delete e.pr; }
    drawNow(); clock(); saveAct();
  },
  npkey: npKey, npgo: npGo,
  mehrkg(i) { const e = act.ex[i], m = mehrKg(e.n, act.dayId, e.r); if (!m) return; e.sets.forEach(s => { if (!s.ok && s.kg === m.kg) s.kg = m.neu; }); cur = +i; drawGym(); saveAct(); },
  gadd(i) { const s = act.ex[i].sets, l = s.at(-1); s.push({ kg: l?.kg || 0, r: l?.r || 0, ok: false }); cur = +i; drawGym(); saveAct(); },
  gsub(i) { act.ex[i].sets.pop(); drawGym(); saveAct(); },
  gdel(i) { if (act.ex[i].sets.some(s => s.ok)) openSheet('weg', i); else A.gweg(i); },
  gweg(i) { closeSheet(); gymTausch(() => { act.ex.splice(i, 1); cur = Math.min(cur, Math.max(0, act.ex.length - 1)); }, `${act.ex[i].n} ist für heute weg.`); },
  gswap(i) { openPick('gswap', +i); },
  gleicht() { gymTausch(() => { const f = ruhe(history().find(w => !w.kind)) >= 28 ? .8 : .9; act.leicht = 1; act.ex.forEach(e => e.n !== 'Klimmzüge mit Unterstützung' && e.sets.forEach(s => { if (!s.ok && s.kg) s.kg = Math.max(e.b ? Math.min(20, s.kg) : 1, s.kg - Math.ceil(s.kg * (1 - f) / stufe(e.n, s.kg) - 1e-9) * stufe(e.n, s.kg)); })); }, 'Alle Gewichte sind jetzt etwas leichter.'); },
  more() { rest.end = Math.max(rest.end, Date.now()) + 30000; rest.len += 30; rest.rung = false; clock(); }, skip() { rest = null; clock(); },
  finish() {
    if (act.kind) {
      const st = steps(act), ok = Object.keys(act.hi.ok).map(i => st[i]), min = Math.max(1, Math.round((ok.length * (act.work + act.rest) + (act.rp ? Math.max(0, ...ok.map(s => s.r)) * (act.rp - act.rest) : 0)) / 60));
      if (!ok.length) { const h = act.home; A.end(); return toast(`${h ? 'Keine Übung' : 'Kein Intervall'} geschafft, nichts gespeichert.`); }
      const w = { date: iso(new Date(act.start)), start: act.start, min, name: act.name, color: act.color, dayId: act.dayId, kind: act.kind, ...(act.home ? { home: 1 } : {}), kcal: burn(act.home ? 5 : act.kind === 'hiit' ? 8 : 2.5, min), ex: act.ex.map((e, x) => ({ n: e.n, u: 's', sets: ok.filter(s => s.x === x).map(() => ({ kg: 0, r: act.work })) })).filter(e => e.sets.length) };
      A.end(); beep(988, [0, .2, .4]); saveWork(w); return summary(w);
    }
    const ex = act.ex.map(e => ({ n: e.n, ...(e.u ? { u: e.u } : {}), sets: e.sets.filter(s => s.ok).map(s => ({ kg: s.kg, r: s.r })) })).filter(e => e.sets.length);
    const na = act.nach, nm = na && Math.min(600, Math.round(num($('#fi-min').value))); if (na && !nm) return toast('Trag die Dauer in Minuten ein.');
    const w = { date: na || iso(new Date(act.start)), start: act.start, min: nm || Math.max(1, Math.round((Date.now() - act.start) / 60000)), name: act.name, color: act.color, dayId: act.dayId, ex };
    A.end(); saveWork(w); render(); summary(w, !!na);
  },
  extra(v) {
    const id = v || String(sm.w.start), w = { ...S.workouts[id], x: S.workouts[id].x ? 0 : 1 }; put('workouts', id, w);
    if (!v) return summary(w, sm.undo); toast(w.x ? 'Zählt jetzt als zusätzlich.' : 'Zählt jetzt als geplante Einheit.');
  },
  sumundo() { put('workouts', String(sm.w.start), null); closeSheet(); toast('Eintrag gelöscht.'); },
  end() { act = null; rest = null; clearTimeout(saveT); closeSheet(); gym.close(); put('main', 'active', null); },
  discard() { const o = act; A.end(); toast('Training verworfen.', 'Rückgängig', () => { act = o; put('main', 'active', clone(o)); openGym(); }); },
  day(v) { S.day = v; render(); snap(); }, foodweek(n) { const d = shift(S.day, +n); A.day(d > iso() ? iso() : d); }, calnav(v) { cal = { m: v, d: '' }; render(); }, calday(v) { cal.d = cal.d === v ? '' : v; cal.m = v.slice(0, 7); render(); },
  again(i) { const { id, n, m, ...f } = recs[i], k = uid(), d = S.day; putFood(d, k, { ...f, m: fm.m, at: Date.now() }); closeSheet(); showFood(k); toast(`${f.name} eingetragen: ${MEALS[fm.m][0]}.`, 'Rückgängig', () => putFood(d, k, null)); },
  how(n) { if (act?.hi && gym.open) { hiPause(); saveAct(); drawHi(); } openSheet('how', n); },
  fav(id, k) {
    const v = S.meals?.list[id]; if (!v) return; const d = S.day, m = k || fm.m, t = Date.now(), ids = v.items.map(() => uid());
    if (sheet.open) closeSheet(); v.items.forEach((f, i) => putFood(d, ids[i], { ...f, m, at: t + i })); showFood(...ids); toast(`${v.name} eingetragen: ${MEALS[m][0]}.`, 'Rückgängig', () => ids.forEach(i => putFood(d, i, null)));
  },
  favnew(k) {
    const l = items(S.day).filter(f => mealOf(f) === k), base = { f: 'Mein Frühstück', m: 'Mein Mittagessen', a: 'Mein Abendessen', s: 'Mein Snack' }[k], used = favs().map(v => v.name); let n = base, i = 2; while (used.includes(n)) n = `${base} ${i++}`;
    fv = { id: '', name: n, m: k, items: l.map(({ name, g, kcal, p, c, f }) => ({ name, g, kcal, p, c, f })) }; openSheet('fav');
  },
  favedit(id) { fv = { id, ...clone(S.meals.list[id]) }; openSheet('fav'); },
  favmeal(k) { fv.m = k; $$('.meals button', sheet).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === k)); },
  favdel(i) { if (fv.items.length < 2) return toast('Ein Lebensmittel muss mindestens drin bleiben.'); fv.name = $('#v-name').value; fv.items.splice(i, 1); redraw(); },
  favkill() { const l = { ...S.meals.list }, id = fv.id, o = l[id]; delete l[id]; put('main', 'meals', { list: l }); closeSheet(); toast(`${o.name} gelöscht.`, 'Rückgängig', () => put('main', 'meals', { list: { ...S.meals?.list, [id]: o } })); },
  ropen() { rz = { ...rz, m: '', f: [], q: '', y: 0 }; openSheet('rez'); }, rfrei() { rz.m = ''; rz.f = []; redraw(); sheet.scrollTop = 0; },
  rmeal(k) { rz.m = rz.m === k ? '' : k; $$('.meals button', sheet).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === rz.m)); $('#rgrid').innerHTML = rGrid(); rSehen(); sheet.scrollTop = 0; },
  // „Gemerkt“ zeigt erst einmal alle gemerkten Rezepte, danach lässt sich weiter eingrenzen
  rfil(k) { if (k === 'me' && !rz.f.includes('me')) { rz = { ...rz, m: '', f: ['me'], q: '' }; redraw(); sheet.scrollTop = 0; return; } rz.f = rz.f.includes(k) ? rz.f.filter(x => x !== k) : [k, ...rz.f]; $$('.rzf button', sheet).forEach(b => b.setAttribute('aria-pressed', rz.f.includes(b.dataset.v))); $('#rgrid').innerHTML = rGrid(); rSehen(); sheet.scrollTop = 0; },
  rshow(id) { const r = REZBY[id], j = mealAt(new Date()); if (sheet.open) rz.y = sheet.scrollTop; else rz = { ...rz, m: '', f: [], q: '', y: 0 }; rz.p = r.p; rz.e = r.m.includes(rz.m) && rz.m ? rz.m : r.m.includes(j) ? j : r.m[0]; openSheet('rezept', id); },
  rback() { openSheet('rez'); sheet.scrollTop = rz.y; },
  rport(n) { rz.p = Math.min(12, Math.max(1, rz.p + +n)); redraw(); }, reat(k) { rz.e = k; redraw(); },
  rmerk(id) { if (!ready()) return; const l = rMerk(), an = !l.includes(id); put('main', 'settings', { ...S.settings, rez: an ? [...l, id] : l.filter(x => x !== id) }); redraw(); toast(an ? 'Gemerkt. Du findest es in den Rezepten unter „Gemerkt“.' : 'Nicht mehr gemerkt.'); },
  shopok(k) {
    if (!ready()) return; mgEnde(); const s = shop(), x = ekAlle().find(x => x.k === k), n = k.slice(2); if (!x) return;
    if (x.own) ekSave({ own: s.own.map(o => o.id === n ? { ...o, ok: o.ok ? 0 : 1 } : o) });
    else { const ok = { ...s.ok }; if (x.ok) delete ok[n]; else ok[n] = Object.entries(s.r).reduce((a, [id, p]) => a + (REZBY[id]?.z || []).reduce((b, z) => { const [m, f] = EKK[z.n] || [z.n, 1]; return m === n ? b + z.g * f * p : b; }, 0), 0); ekSave({ ok }); }
    ekZeig();
  },
  shopweg(id) { mgEnde(); const o = shop().own.find(o => o.id === id); if (!o) return; const zur = ekSave({ own: shop().own.filter(x => x.id !== id) }); ekZeig(); toast(`${o.t} gelöscht.`, 'Rückgängig', zur); },
  shopalt(t) { ekDazuTun([t]); },
  shopmenge(id) {
    if (!ready()) return; if (mg.id === id) return A.mgzu(); mgEnde(); const o = shop().own.find(o => o.id === id); if (!o) return;
    mg = { id, t: o.t, v: inp(o.q), u: o.u || ekRat(o.t), neu: true, b: ekBereich(o.t), s: o.t }; ekZeig();
    const f = $('.ekp', sheet)?.getBoundingClientRect(), b = sheet.getBoundingClientRect().bottom - 14; if (f?.bottom > b) sheet.scrollTop += f.bottom - b;
  },
  mgein(k) { mg.u = k; mgSave(); ekZeig(); }, mgzu() { mgEnde(); ekZeig(); },
  mgkey(k) {
    let v = mg.v; if (k === 'del') v = v.slice(0, -1); else if (k === ',') v = v.includes(',') ? mg.neu ? '0,' : v : (v || '0') + ','; else { v = mg.neu || v === '0' ? k : v + k; if (!/^\d{1,5}(,\d{0,2})?$/.test(v)) return; }
    mg.v = v; mg.neu = false; mgSave(); ekZeig();
  },
  // Was im Korb liegt, verschwindet. Was fehlte, bleibt als eigener Eintrag stehen.
  shopfertig() {
    mgEnde();
    const l = ekAlle(), rest = l.filter(x => !x.ok && x.b !== 'z').map(x => x.own ? shop().own.find(o => 'o:' + o.id === x.k) : { id: uid(), ...(x.m[0] ? ekLies(x.m[0] + ' ' + x.n) : { t: x.n }) });
    const zur = ekSave({ r: {}, ok: {}, own: rest }); ekZeig(); sheet.scrollTop = 0; toast(rest.length ? 'Erledigt. Was noch fehlt, bleibt auf der Liste.' : 'Einkauf erledigt!', 'Rückgängig', zur);
  },
  shopleer() { mgEnde(); const zur = ekSave({ r: {}, ok: {}, own: [] }); ekZeig(); sheet.scrollTop = 0; toast('Liste geleert.', 'Rückgängig', zur); },
  shoptipp(id) { if (!ready()) return; const r = { ...shop().r }; if (r[id]) delete r[id]; else r[id] = REZBY[id].p; ekRez(r); redraw(); },
  shopport(id, n) { const r = { ...shop().r }; if (!r[id]) return; r[id] = Math.min(12, Math.max(1, r[id] + +n)); ekRez(r); redraw(); },
  shoprezept(id) { if (!ready()) return; const neu = !shop().r[id]; ekRez({ ...shop().r, [id]: rz.p }); redraw(); toast(neu ? liJetzt() ? `Die Zutaten stehen auf „${liJetzt().t}“.` : 'Die Zutaten stehen auf der Einkaufsliste.' : 'Einkaufsliste geändert.'); },
  rlog(id) { if (!ready()) return; const r = REZBY[id], k = uid(), d = S.day || iso(), z = v => Math.round(v * 10) / 10; putFood(d, k, { name: r.n, m: rz.e, g: 0, kcal: Math.round(r.kcal), p: z(r.ei), c: z(r.kh), f: z(r.fett), at: Date.now() }); closeSheet(); showFood(k); toast(`${r.n} eingetragen: ${MEALS[rz.e][0]}.`, 'Rückgängig', () => putFood(d, k, null)); },
  delfood(v) { const d = S.day, o = S.food[d].items[v]; putFood(d, v, null); toast('Eintrag gelöscht.', 'Rückgängig', () => putFood(d, v, o)); },
  qinfo() { const b = $('.nsc', sheet), p = $('.nwi', sheet); p.hidden = !p.hidden; b.setAttribute('aria-expanded', !p.hidden); },
  hit(i) { const f = hits[i]; if (!$('#prod').hidden) { scanned = null; $('#prod').hidden = true; const b = $('.scanbtn', sheet); if (b) b.hidden = false; } $('#f-name').value = f.name; foodBase = f.per; $('#f-g').value = inp(f.g); if (f.per) scale(); else ['kcal', 'p', 'c', 'f'].forEach(k => $('#f-' + k).value = inp(f[k])); $('#hits').innerHTML = ''; $('#f-g').focus(); $('#f-g').select(); },
  delweight(v) { const o = S.weights[v]; put('weights', v, null); redraw(); toast('Wert gelöscht.', 'Rückgängig', () => { put('weights', v, o); if (open?.name === 'weights') redraw(); }); },
  delwork(v) { const o = S.workouts[v]; put('workouts', v, null); toast('Training gelöscht.', 'Rückgängig', () => put('workouts', v, o)); },
  npLater() { ruheKarte = iso(); put('main', 'settings', { ...S.settings, npLater: shift(iso(), 28) }); }, wgLater() { ruheKarte = iso(); put('main', 'settings', { ...S.settings, wgLater: shift(iso(), 14) }); },
  bkLater() { put('main', 'settings', { ...S.settings, bkLater: shift(iso(), 7) }); },
  rstep(by) { const n = Math.min(600, Math.max(15, restLen() + +by)); if (act?.pause) { act.pause = n; saveAct(); } else put('main', 'settings', { ...S.settings, rest: n }); $('#rlen').textContent = mmss(n); },
  async export() {
    if (!ready()) return; let food = S.food, workouts = S.workouts, weights = S.weights, body = S.body;
    try { // alles holen, nicht nur die geladenen Tage
      if (db) [food, workouts, weights, body] = await Promise.all(['food', 'workouts', 'weights', 'body'].map(async c => { const m = { ...S[c] }; const s = await db.collection(`${base}/lists/${c}`).get(); s.docs.forEach(d => m[d.id] ||= d.data()); return m; }));
    } catch { return toast('Export gerade nicht möglich. Prüf deine Verbindung.'); }
    const ok = await save(`gym-backup-${iso()}.json`, JSON.stringify({ created: new Date().toISOString(), ...backupAlles({ workouts, food, weights, body }) }, null, 1), 'Backup gesichert.');
    if (ok) { put('main', 'settings', { ...S.settings, backup: iso(), bkLater: '' }); if (open?.name === 'backup') { closeSheet(); toast('Backup gesichert.'); } }
  },
  liftwahl(n) { S.lift = n; closeSheet(); render(); },
  import() { if (ready()) ($('#file', sheet) || $('#file')).click(); },
  async sichan() {
    if (!ready() || sLauf) return; sichMerk({ c: sNeu(16), g: sNeu(20) }); openSheet('backup');
    if (await sichRaus(true)) { render(); toast('Alles gesichert. Speichere dir noch deinen Code.'); } else toast('Keine Verbindung. Ich versuche es später nochmal.');
  },
  async sichjetzt() { const ok = await sichRaus(true); render(); toast(ok ? 'Alles gesichert.' : 'Das hat nicht geklappt. Versuch es später nochmal.'); },
  async sichteil() {
    const text = `Mein Code für die Gym-App: ${sTxt(sich.c)}\nDamit hole ich meine Trainings auf ein neues Handy.`;
    if (navigator.share) try { await navigator.share({ text }); return; } catch (e) { if (e?.name === 'AbortError') return; }
    A.crewcopy(sich.c);
  },
  sichaus() { openSheet('sichaus'); },
  async sichauswirk() {
    try { const { i } = await sSchl(sich.c); await sRuf('weg', { i, g: sich.g }); } catch (e) { if (e?.status !== 404 && e?.status !== 409) return toast('Keine Verbindung. Versuch es gleich nochmal.'); }
    clearTimeout(sichT); sichMerk({}); closeSheet(); render(); toast('Sicherung ausgeschaltet.');
  },
  doimport() {
    const i = imp; closeSheet(); if (i.sc) { const g = sNeu(20); sichMerk({ c: i.sc, g, at: i.sat }); sSchl(i.sc).then(x => sRuf('nimm', { i: x.i, g })).catch(() => sichMerk({ ...sich, err: 1 })); } if (i.plan) put('main', 'plan', i.plan); if (Object.keys(i.saved.plans).length) put('main', 'saved', { plans: { ...S.saved?.plans, ...i.saved.plans } }); if (Object.keys(i.products.list).length) put('main', 'products', { list: { ...S.products?.list, ...i.products.list } }); if (Object.keys(i.meals.list).length) put('main', 'meals', { list: { ...S.meals?.list, ...i.meals.list } }); if (Object.keys(i.notes.list).length) put('main', 'notes', { list: { ...S.notes?.list, ...i.notes.list } }); if ((Object.keys(i.shop.r).length || i.shop.own.length || i.shop.alt.length) && !Object.keys(shop().r).length && !shop().own.length) put('main', 'shop', i.shop); if (i.settings) put('main', 'settings', { ...(S.settings.name ? { name: S.settings.name } : {}), ...(S.settings.goals ? { goals: S.settings.goals } : {}), ...(S.settings.onb ? { onb: 1 } : {}), ...(S.settings.sex ? { sex: S.settings.sex } : {}), ...i.settings, backup: iso() }); onb = null;
    ['workouts', 'food', 'weights', 'body'].forEach(c => Object.entries(i[c]).forEach(([id, d]) => { S[c][id] = d; send({ op: 'set', path: pathOf(c, id), data: d }); })); sortWeek(); render(); toast(i.sc ? 'Alles wieder da!' : 'Backup eingelesen.');
    crewBack(i.crew).then(() => { if (!S.local) return; i.lists.forEach(x => { if (!li.l.some(L => L.c === x.c)) li.l.push({ ...x, m: {}, x: {}, v: 0, q: {} }); }); liMerk(); liAlle(); });
  }
};
async function save(filename, data, msg) {
  if (!window.claude) {
    const type = filename.endsWith('.ics') ? 'text/calendar' : 'application/json', file = new File([data], filename, { type });
    if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); toast(msg); return true; } catch (e) { if (e?.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast(msg); return true;
  }
  const d = window.claude?.use ? await claude.use('downloads') : null; if (!d) return toast('Dateien sichern geht in dieser Ansicht nicht.');
  try { await d.save({ filename, data }); toast(msg); return true; } catch (e) { if (e?.code !== 'declined') toast('Die Datei konnte nicht gesichert werden. Öffne die App im Browser und versuch es dort.'); }
}
// Backup streng prüfen, damit eine falsche Datei nichts kaputt macht
function parseBackup(txt) {
  const j = JSON.parse(txt); if (j?.app !== 'gym-log') throw 0;
  const D = /^\d{4}-\d\d-\d\d$/, n = v => typeof v === 'number' && isFinite(v) ? v : 0, s = v => String(v ?? '').slice(0, 120), map = (o, ok, f) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => v && ok(k, v)).map(([k, v]) => [k, f(v, k)]));
  const st = j.settings || {}, settings = { kcal: n(st.kcal), protein: n(st.protein), ...(st.macro === 0 || st.macro === 1 ? { macro: st.macro, carbs: n(st.carbs), fat: n(st.fat) } : {}), goal: n(st.goal), rest: n(st.rest) || 120, ...(krIn(n(st.cm), 120, 230) ? { cm: n(st.cm) } : {}), ...(krIn(n(st.geb), 1900, 2100) ? { geb: n(st.geb) } : {}), ...(AKT[st.akt] ? { akt: +st.akt } : {}), ...(st.ton === 0 ? { ton: 0 } : {}), time: /^\d\d:\d\d$/.test(st.time) ? st.time : '18:00', min: n(st.min) || 75, ...(st.name ? { name: s(st.name).slice(0, 30) } : {}), ...(FIGUR.some(([k]) => k === st.sex) ? { sex: st.sex } : {}), ...(st.sexq ? { sexq: 1 } : {}), ...(st.heim && typeof st.heim === 'object' ? { heim: heimWahl(st.heim) } : {}), ...(Array.isArray(st.goals) ? { goals: st.goals.filter(k => GOALS[k]) } : {}), ...(st.onb ? { onb: 1 } : {}), ...(D.test(st.ab) ? { ab: st.ab } : {}), ...(Array.isArray(st.rez) ? { rez: st.rez.filter(k => REZBY[k]) } : {}), ...(st.tage && typeof st.tage === 'object' ? { tage: Object.fromEntries(Object.entries(st.tage).filter(([k, v]) => D.test(k) && /^[01]{7}$/.test(v))) } : {}), ...(st.weeks && typeof st.weeks === 'object' ? { weeks: Object.fromEntries(Object.entries(st.weeks).filter(([k, v]) => D.test(k) && v >= 1 && v <= 7).map(([k, v]) => [k, Math.round(+v)])) } : {}) };
  const lim = (v, [a, b], d) => Math.min(b, Math.max(a, Math.round(n(v)) || (v === 0 ? 0 : d)));
  const more = d => d.kind === 'sport' ? { kind: 'sport', sport: s(d.sport), min: lim(d.min, LIM.min, 60), ...(/^\d\d:\d\d$/.test(d.at) ? { at: d.at } : {}) } : timed(d) ? { kind: d.kind, work: lim(d.work, LIM.work, 40), rest: lim(d.rest, LIM.rest, 20), rounds: lim(d.rounds, LIM.rounds, 3), ...(/^\d\d:\d\d$/.test(d.at) ? { at: d.at } : {}) } : {};
  const plan = p => {
    const days = Array.isArray(p?.days) ? p.days.map(d => ({ id: s(d.id), name: s(d.name), color: col(d.color), ex: (d.ex || []).map(e => ({ n: s(e.n), s: n(e.s) || 3, r: s(e.r), b: !!e.b })), ...more(d) })) : [];
    return days.length || p?.own ? { id: /^\w+$/.test(p.id) ? p.id : uid(), ...(p.own ? { own: true } : {}), name: s(p.name), ...ordne({ days, week: WD.map((_, i) => p.week?.[i] || ''), week2: WD.map((_, i) => p.week2?.[i] || ''), ...(p.wo ? { wo: map(p.wo, (k, v) => D.test(k) && Array.isArray(v.week), v => ({ week: WD.map((_, i) => v.week[i] || ''), week2: WD.map((_, i) => v.week2?.[i] || '') })) } : {}) }) } : null;
  };
  return {
    crew: crewParse(j.crew), lists: (Array.isArray(j.lists) ? j.lists : []).filter(x => x && /^[A-HJ-NP-Z2-9]{8}$/.test(x.c)).slice(0, 20).map(x => ({ c: x.c, t: s(x.t).slice(0, 40) || 'Gemeinsame Liste' })),
    meals: { list: map(j.meals?.list, (k, v) => /^\w+$/.test(k) && Array.isArray(v?.items) && v.items.length, v => ({ name: s(v.name).slice(0, 40) || 'Mahlzeit', m: MEALS[v.m] ? v.m : 's', items: v.items.slice(0, 40).map(f => ({ name: s(f?.name), g: n(f?.g), kcal: n(f?.kcal), p: n(f?.p), c: n(f?.c), f: n(f?.f) })) })) },
    products: { list: map(j.products?.list, (k, v) => /^\d{8,14}$/.test(k) && Array.isArray(v.per), v => ({ name: s(v.name), g: n(v.g), per: [0, 1, 2, 3].map(i => n(v.per[i])), ...(gutOk(v.q) ? { q: gutOk(v.q) } : {}) })) },
    settings, plan: plan(j.plan), saved: { plans: Object.fromEntries(Object.values(j.saved?.plans || {}).map(plan).filter(Boolean).map(p => [p.id, p])) },
    workouts: map(j.workouts, (k, v) => /^\d+$/.test(k) && D.test(v.date) && Array.isArray(v.ex), v => ({ date: v.date, start: n(v.start), min: n(v.min), name: s(v.name), color: col(v.color), dayId: s(v.dayId), ...(v.x === 0 || v.x === 1 ? { x: v.x } : {}), ...(kindOf(v.kind) ? { kind: v.kind, kcal: n(v.kcal), ...(v.home ? { home: 1 } : {}), ...(v.kind === 'sport' ? { sport: s(v.sport), eff: EFF[v.eff] ? +v.eff : 2 } : {}) } : {}), ex: v.ex.map(e => ({ n: s(e.n), ...(UN[e.u] && e.u ? { u: e.u } : {}), sets: (e.sets || []).map(x => ({ kg: n(x.kg), r: n(x.r) })) })) })),
    shop: { r: map(j.shop?.r, k => REZBY[k], v => lim(v, [1, 12], 1)), ok: Object.fromEntries(Object.entries(j.shop?.ok || {}).filter(([k, v]) => k !== '__proto__' && typeof v === 'number' && v >= 0).slice(0, 300).map(([k, v]) => [s(k), n(v)])), own: (Array.isArray(j.shop?.own) ? j.shop.own : []).filter(o => o && /^\w+$/.test(o.id) && s(o.t).trim()).slice(0, 200).map(o => ({ id: o.id, t: s(o.t).slice(0, 80), ...(n(o.q) > 0 && EKE[o.u] ? { q: Math.min(99999, n(o.q)), u: o.u } : {}), ...(o.ok ? { ok: 1 } : {}) })), alt: (Array.isArray(j.shop?.alt) ? j.shop.alt : []).map(x => s(x).slice(0, 60)).filter(Boolean).slice(0, 30) },
    notes: { list: Object.fromEntries(Object.entries(j.notes?.list || {}).filter(([k, v]) => k && k !== '__proto__' && typeof v === 'string' && v.trim()).slice(0, 500).map(([k, v]) => [s(k), v.trim().slice(0, 80)])) },
    body: map(j.body, (k, v) => D.test(k) && Object.keys(MASS).some(m => n(v[m]) >= 10 && n(v[m]) <= 250), (v, k) => ({ date: k, ...Object.fromEntries(Object.keys(MASS).filter(m => n(v[m]) >= 10 && n(v[m]) <= 250).map(m => [m, n(v[m])])) })),
    weights: map(j.weights, (k, v) => D.test(k) && n(v.kg) > 0, (v, k) => ({ date: k, kg: n(v.kg) })),
    food: map(j.food, k => D.test(k), (v, k) => ({ date: k, items: map(v.items, i => /^\w+$/.test(i), f => ({ name: s(f.name), g: n(f.g), kcal: n(f.kcal), p: n(f.p), c: n(f.c), f: n(f.f), at: n(f.at), ...(MEALS[f.m] ? { m: f.m } : {}) })) }))
  };
}
// Abstand zweier Wörter: wie viele Buchstaben falsch, zu viel, zu wenig oder vertauscht sind
function abstand(a, b) { let v2, v = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) { n[j] = Math.min(v[j] + 1, n[j - 1] + 1, v[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) n[j] = Math.min(n[j], v2[j - 2] + 1); } v2 = v; v = n; } return v[b.length]; }
// Ähnlichste Einträge, wenn die genaue Suche nichts findet. Kurze Wörter müssen stimmen, lange dürfen zwei Fehler haben
function aehnlich(q, l, name) {
  const ws = rNorm(q).split(/[^a-z0-9]+/).filter(Boolean); if (!ws.some(w => w.length > 3)) return [];
  return l.map(x => { const t = rNorm(name(x)).split(/[^a-z0-9]+/).filter(Boolean); let sum = 0; for (const w of ws) { if (w.length < 4) { if (!t.some(y => y.startsWith(w))) return null; continue; } const d = Math.min(9, ...t.flatMap(y => [-1, 0, 1].map(k => abstand(w, y.slice(0, w.length + k)) + (y.length > w.length + 1 ? .2 : 0)))); if (d > (w.length > 6 ? 2.2 : 1.2)) return null; sum += d; } return [x, sum]; }).filter(Boolean).sort((a, b) => a[1] - b[1]).map(x => x[0]);
}
let hits = [];
function search(q) {
  const glatt = t => rNorm(t).replace(/['’`´]/g, ''); q = glatt(q.trim()).replace(/\bcoca[\s-]*cola/, 'cola'); const seen = {}, words = q.split(/\s+/), has = n => words.every(w => n.includes(w) || n.includes(w.replace('eiweiss', 'protein')));
  const alle = !q ? [] : [...recents().map(f => ({ ...f, per: f.g ? ['kcal', 'p', 'c', 'f'].map(k => f[k] / f.g * 100) : null })), ...Object.values(S.products?.list || {}).map(p => ({ ...p, kcal: p.per[0] * p.g / 100 })), ...FOODS.map(f => ({ name: f[0], kcal: f[1] * f[5] / 100, g: f[5], per: f.slice(1, 5) }))].filter(f => !seen[f.name] && (seen[f.name] = 1));
  hits = alle.filter(f => has(glatt(f.name))).sort((a, b) => glatt(b.name).startsWith(q) - glatt(a.name).startsWith(q)).slice(0, 100);
  const fast = !hits.length && q.length > 3; if (fast) hits = aehnlich(q, alle, f => f.name).slice(0, 8);
  $('#rec').innerHTML = q ? '' : recBox();
  $('#hits').innerHTML = hits.length ? `${fast ? '<p class="mut meint">Meintest du:</p>' : ''}<div class="hits">${hits.map((f, i) => `<button type="button" data-a="hit" data-v="${i}">${esc(f.name)}<small>${f.g ? fmt(f.g) + ' g, ' : ''}${fmt(f.kcal)} kcal</small></button>`).join('')}</div>` : q.length > 2 ? '<p class="tipp"><b>Nichts gefunden.</b> Trag unten Menge und Kalorien von der Packung ein. Beim nächsten Mal findest du es hier wieder.</p>' : '';
}
const scale = () => { const g = num($('#f-g').value); ['kcal', 'p', 'c', 'f'].forEach((k, i) => $('#f-' + k).value = inp(Math.round(foodBase[i] * g / 100 * (i ? 10 : 1)) / (i ? 10 : 1)) || '0'); };

function ics(time, min) {
  const e = s => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n'), st = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`, enc = new TextEncoder();
  const fold = l => { let o = '', n = 0; for (const c of l) { const b = enc.encode(c).length; if (n + b > 73) { o += '\r\n '; n = 1; } o += c; n += b; } return o; };
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gym-Log//DE', 'CALSCALE:GREGORIAN'];
  const lang = d => d.kind === 'sport' ? d.min : d.kind ? mins(d) : min;
  // Zwei an einem Tag: fehlt eine Uhrzeit, liegt das zusätzliche Training direkt vor oder nach dem anderen
  const um = d => (d.at || time).split(':').reduce((h, m) => h * 60 + +m, 0), ab = (d, l) => { const h = hauptVon(l); return d.at || d === h ? um(d) : d === l[0] ? um(h) - lang(d) : um(h) + lang(h); };
  WD.forEach((_, i) => tagPl(i, 'immer').forEach((d, k, l) => {
    const a = day(shift(iso(), (i - wd(iso()) + 7) % 7)); a.setHours(0, ab(d, l));
    L.push('BEGIN:VEVENT', `UID:gymlog-${i}${k ? 'b' : ''}@gym-log`, 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART:' + st(a), 'DTEND:' + st(new Date(a.getTime() + lang(d) * 60000)), 'RRULE:FREQ=WEEKLY', 'SUMMARY:' + e((d.kind ? '' : 'Training: ') + d.name), 'DESCRIPTION:' + e(d.kind ? [about(d), ...d.ex.map(x => x.n)].join('\n') : d.ex.map(x => `${x.n} ${x.s} × ${x.r}`).join('\n')), 'END:VEVENT');
  }));
  return [...L, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
const F = {
  ...CREW_F, ...LI_F,
  onb() { if ($('#o-name')) onb.name = $('#o-name').value.trim().slice(0, 30); else {
      krLies(); const f = krFehler(); if (f) return toast(f); krRechne(); onb.kcal = 0;
      onb.st = onb.st.filter(x => x !== 'kcal'); if (kr.erg) onb.st.splice(onb.i + 1, 0, 'kcal');
    } document.activeElement?.blur(); A.onext(); },
  rech() { krLies(); const f = krFehler(), w = krWerte(); if (f) return toast(f); if (!w.kg || !w.cm || !w.alter) return toast('Ich brauche dein Gewicht, deine Größe und dein Alter.'); if (w.alter < 18) return toast('Unter 18 empfehle ich dir kein Kalorienziel. Iss regelmäßig und ausgewogen.'); document.activeElement?.blur(); krRechne(); redraw(); sheet.scrollTop = 0; },
  code() { const c = $('#c-code').value.replace(/\D/g, ''); if (c.length < 8) return toast('Die Nummer hat 8 bis 14 Ziffern.'); lookup(c); },
  planname(f) {
    const n = $('#p-name').value.trim(); if (!n || !ready()) return;
    if (f.dataset.m === 'new') { S.tab = 'plan'; switchPlan({ id: uid(), own: true, name: n, days: [], week: WD.map(() => '') }); } else { editPlan({ ...clone(S.plan), name: n }); closeSheet(); }
  },
  satzfix(f) {
    const id = f.dataset.v, w = S.workouts[id]; if (!w) return closeSheet();
    const ex = w.ex.map((e, i) => ({ ...e, sets: e.sets.map((s, j) => ({ kg: $(`#sk-${i}-${j}`) ? num($(`#sk-${i}-${j}`).value) : s.kg, r: Math.round(num($(`#sr-${i}-${j}`).value)) })).filter(s => s.r > 0) })).filter(e => e.sets.length);
    if (!ex.length) return toast('Ein Satz muss bleiben. Das ganze Training kannst du im Verlauf löschen.');
    put('workouts', id, { ...w, ex }); closeSheet(); toast('Sätze korrigiert.', 'Rückgängig', () => put('workouts', id, w));
  },
  async sichhol(f) {
    const c = sCode($('#s-c').value), b = $('.btn', f); if (!c) return toast('Der Code hat 16 Zeichen, zum Beispiel ABCD EFGH JKLM NPQR.'); if (b.disabled) return; b.disabled = true; b.textContent = 'Einen Moment …';
    try { imp = await sichHolen(c); openSheet('import'); } catch (e) { b.disabled = false; b.textContent = 'Zurückholen'; toast(e?.status === 404 ? 'Zu diesem Code gibt es keine Sicherung. Prüf ihn nochmal.' : e?.status || navigator.onLine === false || e instanceof TypeError ? 'Keine Verbindung. Versuch es gleich nochmal.' : 'Die Sicherung lässt sich nicht lesen.'); }
  },
  note(f) { const n = f.dataset.n, t = $('#nz-t').value.trim().slice(0, 80), l = { ...S.notes?.list }; if (t) l[n] = t; else delete l[n]; put('main', 'notes', { list: l }); closeSheet(); if (gym.open && act && !act.kind) drawGym(); },
  mass() {
    if (!ready()) return; const o = S.body[ms.d] || {}, v = {}, bad = Object.keys(MASS).find(k => mVal(k) && !mOk(k)); if (bad) { ms.k = bad; ms.neu = true; redraw(); return toast(`${MASS[bad][0]}: Bitte einen Wert zwischen 10 und 250 cm.`); }
    for (const k in MASS) { const x = k in ms.t ? num(ms.t[k]) : o[k]; if (x) v[k] = x; }
    if (!Object.keys(v).length && !S.body[ms.d]) return; S.mk = Object.keys(ms.t).find(k => v[k]) || S.mk; put('body', ms.d, Object.keys(v).length ? { date: ms.d, ...v } : null); closeSheet(); toast('Maße gespeichert.');
  },
  weight() { const kg = num(wg.v), d = $('#w-date').value; if (!wgOk()) return; if (!d || d > iso()) return toast('Das Datum passt nicht.'); const m = milestone(d, kg); put('weights', d, { date: d, kg }); closeSheet(); if (m) { openSheet('feier', m); party(m.big ? 170 : 90); } else toast('Gewicht gespeichert.'); },
  fav() {
    if (!ready()) return; const name = $('#v-name').value.trim(); if (!name) return;
    if ($$('[data-fv]', sheet).some(x => !num(x.value))) return toast('Trag bei jedem Lebensmittel eine Menge ein oder entferne es mit dem ×.');
    const id = fv.id || favs().find(v => v.name.toLowerCase() === name.toLowerCase())?.id || uid();
    put('main', 'meals', { list: { ...S.meals?.list, [id]: { name, m: fv.m, items: fv.items.map(({ name, g, kcal, p, c, f }) => ({ name, g, kcal, p, c, f })) } } }); closeSheet(); toast(`${name} gespeichert.`);
  },
  kmax() {
    if (!ready()) return; const k = kcalIn($('#k-max').value); if (k < 500) return toast('Trag die Kalorien für den ganzen Tag ein, zum Beispiel 2300.');
    document.activeElement?.blur(); put('main', 'settings', { ...S.settings, kcal: Math.round(k) }); render(); toast('Tagesmaximum gespeichert.');
  },
  einst() { if (!ready()) return; put('main', 'settings', { ...S.settings, name: $('#e-name').value.trim(), sex: es.sex }); closeSheet(); toast('Einstellungen gespeichert.'); },
  goals() {
    if (!ready()) return; const kcal = Math.round(kcalIn($('#z-kcal').value));
    if (kcal && kcal < 500) return toast('Trag die Kalorien für den ganzen Tag ein, zum Beispiel 2300.');
    if (kcal && zi.own && !ziOk()) { $('#msum').scrollIntoView({ block: 'center' }); return toast(`${ziTxt()} Erst mit 100 % kannst du speichern.`); }
    put('main', 'settings', { ...S.settings, kcal, goal: num($('#z-goal').value), ...(kcal ? { macro: zi.own ? 1 : 0, ...Object.fromEntries(MK.map(k => [MAC[k][3], zi.own ? gramm(k, zi[k], kcal) : 0])) } : {}) });
    closeSheet(); toast('Ziele gespeichert.');
  },
  food() { const v = k => (k === 'kcal' ? kcalIn : num)($('#f-' + k).value), n = $('#f-name').value.trim(); if (!n) return; 
    if (scanned && v('g') && S.live) put('main', 'products', { list: { ...S.products?.list, [scanned]: { name: n, g: v('g'), per: foodBase || ['kcal', 'p', 'c', 'f'].map(k => v(k) / v('g') * 100), ...(scanQ ? { q: scanQ } : {}) } } });
    const id = fm.id, o = id && S.food[S.day]?.items[id];
    const k = id || uid(); putFood(S.day, k, { name: n, m: fm.m, g: v('g'), kcal: v('kcal'), p: v('p'), c: v('c'), f: v('f'), at: o ? o.at : Date.now() }); closeSheet(); showFood(k); toast(o ? 'Eintrag geändert.' : `${n} eingetragen: ${MEALS[fm.m][0]}.`); },
  shop() { const f = $('#ek-t'), l = f.value.split(/,\s+|;|\n/).filter(t => t.trim()); if (!l.length) return; f.value = ''; ekDazuTun(l); },
  nmin() {
    const d = nt.q, min = Math.min(600, Math.round(num($('#fi-min').value))); if (!min) return toast('Trag die Dauer in Minuten ein.');
    const w = { date: nt.d, start: nachStart(nt.d), min, name: d.name, color: d.color, dayId: d.id, kind: d.kind, ...(d.home ? { home: 1 } : {}), kcal: burn(d.home ? 5 : d.kind === 'hiit' ? 8 : 2.5, min), ex: d.ex.map(e => ({ n: e.n, u: 's', sets: [...Array(d.rounds || 1)].map(() => ({ kg: 0, r: d.work })) })) };
    closeSheet(); if (freiLeer()) A.end(); saveWork(w); render(); summary(w, true);
  },
  ownsport(f) { const n = $('#os').value.trim(); if (n) A.sport(n, f.dataset.m); },
  log() {
    if (!ready()) return; const min = Math.min(1440, Math.round(num(lg.min))), date = $('#lg-date').value; if (!min) return toast('Trag die Dauer in Minuten ein.'); if (!date || date > iso()) return toast('Das Datum passt nicht.');
    const start = date === iso() ? Date.now() : day(date).getTime() + 432e5 + Date.now() % 36e5;
    const w = { date, start, min, name: lg.name, color: lg.color, dayId: lg.dayId, kind: 'sport', sport: lg.sport, eff: lg.eff, kcal: burn((SPORTBY[lg.sport]?.met || 6) * EFF[lg.eff][1], min), ex: [] };
    closeSheet(); if (freiLeer()) A.end(); saveWork(w); render(); summary(w, true);
  },
  edit() { if (!ready()) return; const { isNew, wd, tpl, platz, wo: em, ...d } = ed; d.name = d.name.trim(); d.ex = d.ex.filter(e => e.n.trim()).map(e => ({ ...e, n: e.n.trim(), s: Math.min(12, Math.max(1, Math.round(num(e.s)) || 3)) })); if (!d.name) return; if (d.kind === 'sport') { d.ex = []; d.min = Math.round(num(d.min)); if (!(d.min >= LIM.min[0] && d.min <= LIM.min[1])) return toast('Trag die Dauer in Minuten ein, zum Beispiel 45.'); if (!d.at) delete d.at; ['work', 'rest', 'rounds'].forEach(k => delete d[k]); } else { ['sport', 'min'].forEach(k => delete d[k]); if (!d.at || !d.kind) delete d.at; } if (!d.ex.length && d.kind !== 'sport') return toast('Füg mindestens eine Übung hinzu.'); const p = clone(S.plan), i = p.days.findIndex(x => x.id === d.id); if (i < 0) p.days.push(d); else p.days[i] = d; if (isNew || wd.some((on, i) => on !== tagPl(i, em).some(x => x.id === d.id))) aendern(p, em, wd.map((on, i) => on !== tagPl(i, em).some(x => x.id === d.id) ? i : -1).filter(i => i >= 0), q => { q.week2 ||= WD.map(() => ''); wd.forEach((on, i) => { const da = q.week[i] === d.id || q.week2[i] === d.id; if (!on) { if (q.week[i] === d.id) q.week[i] = ''; if (q.week2[i] === d.id) q.week2[i] = ''; } else if (!da) dazu(q, i, d, platz?.[0] === i && tagPl(i, em).length > platz[1] ? platz[1] : undefined); }); }); editPlan(ordne(p)); closeSheet(); toast('Trainingstag gespeichert.'); },
  cal() { const t = $('#k-time').value, m = num($('#k-min').value) || 75; if (S.live) put('main', 'settings', { ...S.settings, time: t, min: m }); const f = ics(t, m); closeSheet(); save('trainingsplan.ics', f, 'Kalenderdatei erstellt.'); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.(b.dataset.v, b.dataset.x); });
document.addEventListener('submit', e => { e.preventDefault(); F[e.target.dataset.f]?.(e.target); });
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.g) { const z = act.ex[d.i].sets[d.j]; z[d.g] = d.g === 'r' ? Math.round(num(t.value)) : num(t.value); delete z.v; cur = +d.i; drawNow(); saveAct(); }
  else if (d.k) { const v = t.type === 'checkbox' ? t.checked : t.value; if (d.i) ed.ex[d.i][d.k] = v; else ed[d.k] = v; }
  else if (t.id === 'f-name') { if (!scanned) foodBase = null; search(t.value); if (document.documentElement.classList.contains('kb')) seen(); }
  else if (t.id === 'lg-min' || t.id === 'lg-date') { lg[t.id.slice(3)] = t.value; $('#lgk').textContent = burnTxt(); }
  else if (t.id === 'pq') { pk.q = t.value; drawPick(); }
  else if (t.id === 'rq') { rz.q = t.value; $('#rgrid').innerHTML = rGrid(); rSehen(); sheet.scrollTop = 0; }
  else if (d.fv) {
    const f = fv.items[d.fv], g = num(t.value), b = f.b ||= { ...f }; if (g) { ['kcal', 'p', 'c', 'f'].forEach(k => f[k] = Math.round(b[k] * g / b.g * 10) / 10); f.g = g; $('#v-k' + d.fv).textContent = fmt(f.kcal) + ' kcal'; $('#v-sum').textContent = favSum(); }
  }
  else if (t.id === 'ek-n') { mg.t = t.value; mgSave(); const n = $('.an .ekn span', sheet); if (n) n.firstChild.data = t.value.trim() || mg.s; }
  else if (t.id === 'z-kcal' || t.dataset.m && t.dataset.u) macInput(t);
  else if (t.id === 'f-g' && foodBase) scale();
  else if (/^f-(kcal|p|c|f)$/.test(t.id)) foodBase = null;
  if (sheet.open) snap();
});
document.addEventListener('focusin', e => { if (e.target.dataset?.g) { cur = +e.target.dataset.i; drawNow(); npAn(e.target); } else if (e.target.id === 'f-g') e.target.select(); });
document.addEventListener('change', async e => {
  if (e.target.id === 'n-date') { const d = e.target.value; nt.d = d && d <= iso() ? d : iso(); redraw(); return; }
  if (e.target.id === 'm-date') { const d = e.target.value; ms.d = d && d <= iso() ? d : iso(); ms.neu = true; redraw(); return; }
  if (e.target.id === 'w-date') { if (!e.target.value || e.target.value > iso()) e.target.value = iso(); wg.d = e.target.value; $('#wgdt').textContent = nice(wg.d); return; }
  if (e.target.id === 'cfile') { const f = e.target.files[0]; e.target.value = ''; if (f) readPhoto(f); return; }
  if (e.target.id === 'file') { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { imp = parseBackup(await f.text()); openSheet('import'); } catch { toast('Das ist keine Backup-Datei dieser App.'); } }
});
document.addEventListener('click', e => { if (e.target.id === 'w-date') try { e.target.showPicker?.(); } catch {} });
// Am Computer geht auch die normale Tastatur
document.addEventListener('keydown', e => {
  if (/^(rq|ek-n)$/.test(e.target.id) && e.key === 'Enter') { e.preventDefault(); e.target.blur(); return; }
  if (np && !sheet.open && e.target.dataset.g && !e.metaKey && !e.ctrlKey) { const k = e.key === 'Backspace' ? 'del' : e.key === '.' ? ',' : e.key; if (/^(\d|,|del)$/.test(k)) { e.preventDefault(); npKey(k); } else if (e.key === 'Enter') { e.preventDefault(); npGo(); } return; }
  if (open?.name === 'shop' && sheet.open && mg.id && e.target.tagName !== 'INPUT' && !e.metaKey && !e.ctrlKey) { const k = e.key === 'Backspace' ? 'del' : e.key === '.' ? ',' : e.key; if (/^(\d|,|del)$/.test(k)) { e.preventDefault(); A.mgkey(k); } return; }
  if (open?.name === 'mass' && sheet.open && !e.metaKey && !e.ctrlKey && e.target.id !== 'm-date') { const k = e.key === 'Backspace' ? 'del' : e.key === '.' ? ',' : e.key; if (/^(\d|,|del)$/.test(k)) { e.preventDefault(); mKey(k); } return; }
  if (open?.name !== 'weight' || !sheet.open || e.metaKey || e.ctrlKey || e.target.id === 'w-date') return;
  const k = e.key === 'Backspace' ? 'del' : e.key === '.' ? ',' : e.key; if (/^(\d|,|del)$/.test(k)) { e.preventDefault(); A.key(k); } else if (e.key === 'Enter' && wgOk() && e.target.id !== 'wgb' && e.target.dataset.a !== 'close') { e.preventDefault(); $('#sheet form').requestSubmit(); }
});
let today = iso();
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (open?.name === 'scan') stopScan(); if (act && gym.open) { clearTimeout(saveT); put('main', 'active', clone(act)); } } else { if (open?.name === 'scan' && !stream && !photoBusy) startScan(); if (gym.open) keepOn(); flush(); if (iso() !== today) { today = iso(); S.day = today; } render(); } });
setTimeout(sichBald, 2000);
const hot = window.claude?.hot;
if (hot?.ready) hot.ready(d => boot(d)); else boot(hot?.data);
}
