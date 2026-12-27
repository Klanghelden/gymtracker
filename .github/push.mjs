// Verschickt die täglichen Erinnerungen. Kommt ohne fremde Pakete aus.
// Die Nachricht enthält nur ihre Art. Name und Plan kennt allein das Handy, dort entsteht auch der Text.
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
const b64 = b => Buffer.from(b).toString('base64url'), un = s => Buffer.from(s, 'base64url');
const hkdf = (salt, ikm, info, len) => Buffer.from(crypto.hkdfSync('sha256', ikm, salt, info, len));

// Verschlüsselung nach RFC 8291 (aes128gcm). salt und geheim lassen sich zum Prüfen vorgeben.
export function encrypt(text, p256dh, auth, salt = crypto.randomBytes(16), geheim) {
  const ec = crypto.createECDH('prime256v1'); if (geheim) ec.setPrivateKey(geheim); else ec.generateKeys();
  const ua = un(p256dh), as = ec.getPublicKey();
  const ikm = hkdf(un(auth), ec.computeSecret(ua), Buffer.concat([Buffer.from('WebPush: info\0'), ua, as]), 32);
  const c = crypto.createCipheriv('aes-128-gcm', hkdf(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16), hkdf(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12));
  const size = Buffer.alloc(4); size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([as.length]), as, c.update(text), c.update(Buffer.from([2])), c.final(), c.getAuthTag()]);
}
// Ausweis des Absenders (VAPID)
export function vapid(endpoint, pub, jwk, sub) {
  const h = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' })), p = b64(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub }));
  const s = crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key: crypto.createPrivateKey({ key: jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' });
  return `vapid t=${h}.${p}.${b64(s)}, k=${pub}`;
}
export function readCode(code) {
  const [e, p, a] = JSON.parse(un(code.trim().replace(/^GYM-/, '').replace(/\s+/g, '')).toString());
  if (new URL(e).protocol !== 'https:' || un(p).length !== 65 || un(a).length !== 16) throw new Error('Code ungültig');
  return { e, p, a };
}
export async function main(env = process.env) {
  // Zwei Zeitpläne, einer für Sommer- und einer für Winterzeit. Nur der passende verschickt etwas.
  if (env.ZEITPLAN) {
    const std = +new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', timeZoneName: 'longOffset' }).formatToParts(new Date()).find(x => x.type === 'timeZoneName').value.match(/\+0(\d)/)[1];
    if (+env.ZEITPLAN.split(' ')[1] + std !== 7) return console.log('Dieser Zeitplan gilt gerade nicht.');
  }
  const jwk = JSON.parse(env.PUSH_KEY), pub = b64(Buffer.concat([Buffer.from([4]), un(jwk.x), un(jwk.y)])), art = env.ART === 'test' ? 'test' : 'tag';
  const codes = Object.keys(env).filter(k => /^PUSH_ABO_\d+$/.test(k) && env[k]).sort(); let bad = 0;
  if (!codes.length) return console.log('Noch kein Handy angemeldet.');
  for (const k of codes) {
    // Das Protokoll ist öffentlich: nie Adressen oder Schlüssel ausgeben
    try {
      const { e, p, a } = readCode(env[k]);
      const r = await fetch(e, { method: 'POST', headers: { Authorization: vapid(e, pub, jwk, 'https://klanghelden.github.io/gymtracker/'), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '36000', Urgency: 'normal' }, body: encrypt(JSON.stringify({ art }), p, a), signal: AbortSignal.timeout(20000) });
      console.log(`${k}: ${r.ok ? 'verschickt' : r.status === 404 || r.status === 410 ? 'nicht mehr angemeldet' : 'abgelehnt'} (${r.status})`); if (!r.ok) bad++;
    } catch (err) { console.log(`${k}: Fehler (${err.name})`); bad++; }
  }
  if (bad) process.exitCode = 1;
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main();
