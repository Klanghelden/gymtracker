// Drei Aufgaben: Nachrichten aufs Handy, gemeinsame Einkaufslisten (Klasse Liste) und die automatische Sicherung (Klasse Sicher, beide ganz unten).
// Schickt Nachrichten aufs Handy: wenn jemand in der Challenge angefeuert wird, und abends, wenn eine Serie zu reißen droht. Läuft kostenlos bei Cloudflare Workers.
// Braucht nur den KV-Speicher ABO: darin liegen die Adressen der Handys und der Absender-Schlüssel, den der Dienst beim ersten Aufruf selbst erzeugt.
// Jede Anfrage bringt die Anmeldung aus der App mit. Gespeichert werden je Person die Push-Adresse (verfällt nach 120 Tagen ohne Nutzung)
// und, wer die Erinnerung will, der eine Tag, an dem die Serie in Gefahr ist. Ausgerechnet wird er auf dem Handy, Trainings kommen hier nie an.
const PROJEKT = 'gymtracker-b06a2', APP = 'https://klanghelden.github.io';
const DB = `https://firestore.googleapis.com/v1/projects/${PROJEKT}/databases/(default)/documents`;
const JWKS = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
// Nur echte Push-Dienste, damit niemand den Dienst auf fremde Adressen ansetzt
const ZIEL = /^https:\/\/([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//;
const te = new TextEncoder(), S = crypto.subtle;
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const cat = (...a) => { const r = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { r.set(x, i); i += x.length; } return r; };
class Nein extends Error { constructor(status) { super('Nein'); this.status = status; } }

// ---------- Wer fragt? ----------
let keys = null, keysBis = 0;
async function wer(req) {
  try {
    const t = (req.headers.get('Authorization') || '').replace(/^Bearer /, ''), [h, p, s] = t.split('.'), kopf = JSON.parse(new TextDecoder().decode(un(h))), d = JSON.parse(new TextDecoder().decode(un(p))), jetzt = Date.now() / 1000;
    if (kopf.alg !== 'RS256' || d.aud !== PROJEKT || d.iss !== 'https://securetoken.google.com/' + PROJEKT || !(d.exp > jetzt) || typeof d.sub !== 'string' || !d.sub) throw 0;
    if (!keys || Date.now() > keysBis || !keys.some(k => k.kid === kopf.kid)) { keys = (await (await fetch(JWKS)).json()).keys; keysBis = Date.now() + 36e5; }
    const k = await S.importKey('jwk', keys.find(k => k.kid === kopf.kid), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!await S.verify('RSASSA-PKCS1-v1_5', k, un(s), te.encode(h + '.' + p))) throw 0;
    return { uid: d.sub, t };
  } catch { throw new Nein(401); }
}

// ---------- Verschlüsseln (RFC 8291) und Absender ausweisen (VAPID) ----------
async function hkdf(salt, ikm, info, len) { return new Uint8Array(await S.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await S.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), len * 8)); }
async function packen(text, p, a) {
  const ua = un(p), salt = crypto.getRandomValues(new Uint8Array(16)), eigen = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), as = new Uint8Array(await S.exportKey('raw', eigen.publicKey));
  const geheim = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, eigen.privateKey, 256));
  const ikm = await hkdf(un(a), geheim, cat(te.encode('WebPush: info\0'), ua, as), 32);
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const c = await S.encrypt({ name: 'AES-GCM', iv }, await S.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), cat(te.encode(text), new Uint8Array([2])));
  return cat(salt, new Uint8Array([0, 0, 16, 0, as.length]), as, new Uint8Array(c));
}
async function ausweis(ziel, jwk) {
  const pub = pubVon(jwk), k = await S.importKey('jwk', { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const t = b64(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))) + '.' + b64(te.encode(JSON.stringify({ aud: new URL(ziel).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: APP + '/gymtracker/' })));
  return `vapid t=${t}.${b64(await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(t)))}, k=${pub}`;
}

const pubVon = jwk => b64(cat(new Uint8Array([4]), un(jwk.x), un(jwk.y)));
async function schluessel(env) {
  let j = await env.ABO.get('schluessel', 'json');
  if (!j) { const k = await S.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), { x, y, d } = await S.exportKey('jwk', k.privateKey); j = { x, y, d }; await env.ABO.put('schluessel', JSON.stringify(j)); }
  return j;
}
// ---------- Handys ----------
const lesen = async (env, uid) => (await env.ABO.get('u:' + uid, 'json')) || [];
const merken = (env, uid, l) => l.length ? env.ABO.put('u:' + uid, JSON.stringify(l), { expirationTtl: 120 * 86400 }) : env.ABO.delete('u:' + uid);
// An alle Handys einer Person. Abgemeldete Handys werden dabei vergessen.
async function schicken(env, uid, l, daten, ttl) {
  const jwk = await schluessel(env), text = JSON.stringify(daten);
  const r = await Promise.all(l.map(async x => {
    try { return (await fetch(x.e, { method: 'POST', headers: { Authorization: await ausweis(x.e, jwk), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: 'high' }, body: await packen(text, x.p, x.a) })).status; } catch { return 0; }
  }));
  const weg = l.filter((_, i) => r[i] === 404 || r[i] === 410).map(x => x.e);
  if (weg.length) await merken(env, uid, (await lesen(env, uid)).filter(x => !weg.includes(x.e)));
  return r.filter(s => s >= 200 && s < 300).length;
}
const berlin = (o, t = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', ...o }).format(t);
// Läuft kurz nach 16 und 17 Uhr UTC, davon ist je nach Jahreszeit eins 18 Uhr in Deutschland
async function abends(env, jetzt = new Date()) {
  if (berlin({ hour: '2-digit' }, jetzt).slice(0, 2) !== '18') return 0;
  const heute = berlin({ year: 'numeric', month: '2-digit', day: '2-digit' }, jetzt), dran = []; let cursor;
  do { const s = await env.ABO.list({ prefix: 'r:', cursor }); dran.push(...s.keys.filter(k => k.metadata?.d === heute)); cursor = s.list_complete ? '' : s.cursor; } while (cursor && dran.length < 12);
  let n = 0;
  for (const k of dran.slice(0, 12)) { // der Rest kommt beim nächsten Lauf zehn Minuten später
    const uid = k.name.slice(2); await env.ABO.delete(k.name); // erst löschen, damit nie zwei kommen
    n += await schicken(env, uid, await lesen(env, uid), { k: 's', w: k.metadata.w, n: k.metadata.n }, 4 * 3600);
  }
  return n;
}
const WEGE = {
  // Gemeinsame Einkaufsliste: c = Code, a = was passieren soll. Jede Liste hat ihren eigenen Speicher.
  async liste(req, env, d) {
    const { uid } = await wer(req); if (typeof d.c !== 'string' || !/^[A-HJ-NP-Z2-9]{8}$/.test(d.c) || !['neu', 'dazu', 'sync', 'weg'].includes(d.a)) throw new Nein(400);
    const r = await env.LISTE.get(env.LISTE.idFromName(d.c)).fetch('https://liste/', { method: 'POST', body: JSON.stringify({ ...d, uid }) }); if (!r.ok) throw new Nein(r.status); return r.json();
  },
  async schluessel(req, env) { return { pub: pubVon(await schluessel(env)) }; }, // nur der öffentliche Teil
  async an(req, env, d) {
    const { uid } = await wer(req), s = d.sub || {}, p = s.keys?.p256dh, a = s.keys?.auth;
    if (typeof s.endpoint !== 'string' || s.endpoint.length > 1000 || !ZIEL.test(s.endpoint) || typeof p !== 'string' || typeof a !== 'string') throw new Nein(400);
    try { if (un(p).length !== 65 || un(a).length !== 16) throw 0; } catch { throw new Nein(400); }
    await merken(env, uid, [{ e: s.endpoint, p, a, ...(d.f === 0 ? { f: 0 } : {}) }, ...(await lesen(env, uid)).filter(x => x.e !== s.endpoint)].slice(0, 3));
    return { ok: 1 };
  },
  async aus(req, env, d) { const { uid } = await wer(req), l = (await lesen(env, uid)).filter(x => x.e !== d.endpoint); await merken(env, uid, l); if (!l.length) await env.ABO.delete('r:' + uid); return { ok: 1 }; },
  // Der Tag, an dem die Serie reißt, wenn nicht trainiert wird. Ohne Tag wird die Erinnerung gelöscht.
  async serie(req, env, d) {
    const { uid } = await wer(req); if (!d.d) { await env.ABO.delete('r:' + uid); return { ok: 1 }; }
    const bis = /^\d{4}-\d\d-\d\d$/.test(d.d) ? Date.parse(d.d + 'T00:00:00Z') : NaN, z = (v, max) => Number.isInteger(v) && v >= 1 && v <= max;
    if (!(bis > Date.now() - 2 * 864e5 && bis < Date.now() + 15 * 864e5) || !z(d.w, 9999) || !z(d.n, 7)) throw new Nein(400);
    await env.ABO.put('r:' + uid, '1', { expirationTtl: Math.max(60, Math.ceil((bis - Date.now()) / 1000) + 2 * 86400), metadata: { d: d.d, w: d.w, n: d.n } }); return { ok: 1 };
  },
  // Automatische Sicherung: i = Ort, aus dem Code berechnet. Der Inhalt kommt schon verschlüsselt an, lesen kann ihn hier niemand.
  async sicher(req, env, d) {
    await wer(req); if (!/^[0-9a-f]{32}$/.test(d.i) || !/^\w{8,40}$/.test(d.g)) throw new Nein(400);
    const r = await env.SICHER.get(env.SICHER.idFromName(d.i)).fetch('https://sicher/', { method: 'POST', body: JSON.stringify({ a: d.a, g: d.g, d: d.d }) }); if (!r.ok) throw new Nein(r.status); return r.json();
  },
  // Wer wen womit anfeuert, liest der Dienst selbst aus der Gruppe. So kann niemand Nachrichten erfinden.
  async feuer(req, env, d) {
    const { uid, t } = await wer(req), { g, to } = d;
    if (!/^[A-HJ-NP-Z2-9]{8}$/.test(g) || !/^[A-Za-z0-9]{10,60}$/.test(to) || to === uid) throw new Nein(400);
    const hol = async u => { const r = await fetch(`${DB}/groups/${g}/members/${u}`, { headers: { Authorization: 'Bearer ' + t } }); if (!r.ok) throw new Nein(403); return (await r.json()).fields || {}; };
    const [ich] = await Promise.all([hol(uid), hol(to)]), e = String(ich.c?.stringValue || '').split(',').find(x => x.startsWith(to + ':')), [, k, at] = (e || '').split(':');
    if (!'fam'.includes(k || '-') || Math.abs(Date.now() - parseInt(at, 36)) > 10 * 6e4) throw new Nein(409);
    const l = (await lesen(env, to)).filter(x => x.f !== 0); if (!l.length) return { ok: 1, n: 0 };
    const sperre = `t:${uid}:${to}`; if (await env.ABO.get(sperre)) return { ok: 1, n: 0 }; // höchstens eine Nachricht pro Minute und Person
    await env.ABO.put(sperre, '1', { expirationTtl: 60 });
    return { ok: 1, n: await schicken(env, to, l, { n: String(ich.n?.stringValue || '').slice(0, 30), k, f: uid }, 43200) };
  }
};
export { abends };

// ---------- Eine gemeinsame Einkaufsliste ----------
// Wer den Code hat, kann beitreten. Gespeichert: t = Name, m = Personen { Kennung: [Name, dabei] }, x = Einträge, v = Stand, tot = von wem Gelöschtes war (fürs Rückgängigmachen).
// Schlüssel der Einträge: "o:Kennung" selbst aufgeschrieben, "r:Rezept" Portionen, "k:Zutat" schon im Korb. w = wer es dazugetan hat, das setzt immer der Dienst.
// Geht die letzte Person, ist alles weg. Ein Jahr lang nichts geändert: ebenso.
const JAHR = 365 * 864e5, kurz = (t, n) => typeof t === 'string' ? t.trim().slice(0, n) : '';
function eintrag(k, v) {
  if (!v || typeof v !== 'object') return null; const zahl = (z, a, b) => typeof z === 'number' && z >= a && z <= b;
  if (/^r:\w{1,20}$/.test(k)) return Number.isInteger(v.p) && zahl(v.p, 1, 12) ? { p: v.p } : null;
  if (/^k:.{1,60}$/.test(k)) return zahl(v.g, 0, 1e6) ? { g: v.g } : null;
  const t = /^o:\w{1,40}$/.test(k) && kurz(v.t, 80); if (!t) return null;
  return { t, ...(zahl(v.q, .001, 99999) && /^[a-z]{1,2}$/.test(v.u) ? { q: v.q, u: v.u } : {}), ...(v.ok ? { ok: 1 } : {}) };
}
export class Liste {
  constructor(ctx) { this.sp = ctx.storage; }
  async alarm() { await this.sp.deleteAll(); }
  async fetch(req) {
    const d = await req.json(), { uid } = d, nein = status => new Response('', { status }); let l = await this.sp.get('l'), neu = false;
    if (d.a === 'neu') {
      const t = kurz(d.t, 40), n = kurz(d.n, 30); if (l) return nein(409); if (!t || !n) return nein(400);
      l = { t, v: 1, m: { [uid]: [n, 1] }, x: {}, tot: {} }; neu = true;
    }
    if (!l) return nein(404);
    if (d.a === 'dazu') {
      const n = kurz(d.n, 30), alt = l.m[uid]; if (!n) return nein(400); if (!alt?.[1] && Object.values(l.m).filter(x => x[1]).length >= 20) return nein(409);
      if (!alt?.[1] || alt[0] !== n) { l.m[uid] = [n, 1]; neu = true; }
    }
    if (!l.m[uid]?.[1]) return nein(d.a === 'weg' ? 200 : 403);
    if (d.a === 'weg') {
      l.m[uid][1] = 0; l.v++; if (Object.values(l.m).some(x => x[1])) await this.sp.put('l', l); else { await this.sp.deleteAlarm(); await this.sp.deleteAll(); }
      return Response.json({ ok: 1 });
    }
    let voll = 0;
    for (const o of (Array.isArray(d.o) ? d.o : []).slice(0, 60)) {
      if (!Array.isArray(o) || typeof o[0] !== 'string') continue; const [k, v, frisch] = o, da = Object.hasOwn(l.x, k) && l.x[k];
      if (v === null) { if (da) { l.tot = Object.fromEntries([...Object.entries(l.tot).filter(([a]) => a !== k), [k, da.w]].slice(-100)); delete l.x[k]; neu = true; } continue; }
      if (!da && !frisch) continue; // inzwischen von jemand anderem gelöscht
      const e = eintrag(k, v); if (!e) continue; if (!da && Object.keys(l.x).length >= 400) { voll = 1; continue; }
      const w = { ...e, w: da ? da.w : Object.hasOwn(l.tot, k) ? l.tot[k] : uid }; if (JSON.stringify(w) !== JSON.stringify(da)) { l.x[k] = w; neu = true; }
    }
    if (neu) { if (d.a !== 'neu') l.v++; if (!(l.am > Date.now() - 7 * 864e5)) { l.am = Date.now(); await this.sp.setAlarm(l.am + JAHR); } await this.sp.put('l', l); }
    return Response.json({ v: l.v, ...(voll ? { voll } : {}), ...(d.v === l.v ? {} : { t: l.t, m: l.m, x: l.x }) });
  }
}
// ---------- Eine automatische Sicherung ----------
// Gespeichert: d = verschlüsselter Inhalt, g = das Handy, das hier sichern darf, at = wann. Wer mit dem Code zurückholt, übernimmt mit „nimm“, damit ein altes Handy nichts überschreibt.
// Ein Jahr lang nichts gesichert: alles weg.
export class Sicher {
  constructor(ctx) { this.sp = ctx.storage; }
  async alarm() { await this.sp.deleteAll(); }
  async fetch(req) {
    const { a, g, d } = await req.json(), s = await this.sp.get('s'), nein = status => new Response('', { status });
    if (a === 'rein') {
      if (typeof d !== 'string' || d.length < 40 || !/^[\w+/=]+$/.test(d)) return nein(400); if (s && s.g !== g) return nein(409);
      await this.sp.put('s', { g, d, at: Date.now() }); await this.sp.setAlarm(Date.now() + JAHR); return Response.json({ ok: 1 });
    }
    if (!s) return nein(404);
    if (a === 'raus') return Response.json({ d: s.d, at: s.at });
    if (a === 'nimm') { await this.sp.put('s', { ...s, g }); return Response.json({ ok: 1 }); }
    if (a === 'weg') { if (s.g !== g) return nein(409); await this.sp.deleteAlarm(); await this.sp.deleteAll(); return Response.json({ ok: 1 }); }
    return nein(400);
  }
}
export default {
  async scheduled(ev, env) { await abends(env); },
  async fetch(req, env) {
    const o = req.headers.get('Origin') || '', gut = o === APP || !!env.LOKAL && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
    const kopf = { 'Access-Control-Allow-Origin': gut ? o : APP, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
    const sag = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { ...kopf, 'Content-Type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: kopf });
    const weg = Object.hasOwn(WEGE, new URL(req.url).pathname.slice(1)) && WEGE[new URL(req.url).pathname.slice(1)];
    if (!weg || req.method !== 'POST') return sag({ ok: 0 }, 404);
    try { const txt = await req.text(); if (txt.length > (weg === WEGE.sicher ? 19e5 : weg === WEGE.liste ? 12000 : 4000)) throw new Nein(413); let d; try { d = JSON.parse(txt); } catch { throw new Nein(400); } return sag(await weg(req, env, d || {})); }
    catch (e) { return sag({ ok: 0 }, e instanceof Nein ? e.status : 500); }
  }
};
