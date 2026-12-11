// Notificaciones al celular con Web Push (RFC 8030, cifrado RFC 8291, llaves VAPID RFC 8292).
// Solo usa WebCrypto: funciona igual en Cloudflare y en Node (pruebas). Spec 002, REQ-I2 opción A.
//
// Variables: VAPID_PUBLICA (texto, base64url) y VAPID_PRIVADA (secreto, JWK). Tabla D1: suscripciones.
const te = new TextEncoder();
export const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const deB64u = s => { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const unir = (...a) => { const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function hkdf(sal, ikm, info, bits) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sal, info }, k, bits));
}

// Cifra el mensaje para un navegador (aes128gcm, un solo registro).
export async function cifrar(texto, p256dh, auth, prueba = {}) {
  const ua = deB64u(p256dh), secreto = deB64u(auth);
  const par = prueba.par || await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", par.publicKey));
  const uaLlave = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaLlave }, par.privateKey, 256));
  const ikm = await hkdf(secreto, ecdh, unir(te.encode("WebPush: info\0"), ua, asPub), 256);
  const sal = prueba.sal || crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sal, ikm, te.encode("Content-Encoding: aes128gcm\0"), 128);
  const nonce = await hkdf(sal, ikm, te.encode("Content-Encoding: nonce\0"), 96);
  const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, k, unir(te.encode(texto), new Uint8Array([2]))));
  return unir(sal, new Uint8Array([0, 0, 16, 0]), new Uint8Array([asPub.length]), asPub, cifrado);
}

// Encabezado VAPID: demuestra al servicio de notificaciones que el aviso viene de esta app.
export async function vapid(endpoint, publica, privadaJwk, ahora = Date.now()) {
  const cab = b64u(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const carga = b64u(te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(ahora / 1000) + 12 * 3600, sub: "https://bola-de-nieve.pages.dev" })));
  const jwk = typeof privadaJwk === "string" ? JSON.parse(privadaJwk) : privadaJwk;
  const llave = await crypto.subtle.importKey("jwk", { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, d: jwk.d }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const firma = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, llave, te.encode(cab + "." + carga));
  return `vapid t=${cab}.${carga}.${b64u(firma)}, k=${publica}`;
}

// Solo servicios de notificación conocidos (Chrome/Android, Firefox, Safari/iPhone, Edge).
export const ENDPOINT_OK = /^https:\/\/([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)\//;

export async function enviar(sus, mensaje, env) {
  const r = await fetch(sus.endpoint, {
    method: "POST",
    headers: { "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "high",
      Authorization: await vapid(sus.endpoint, env.VAPID_PUBLICA, env.VAPID_PRIVADA) },
    body: await cifrar(JSON.stringify(mensaje), sus.p256dh, sus.auth),
  });
  return r.status;
}

// Envía a todos los celulares registrados; borra los que ya no existen (404/410).
export async function enviarATodos(env, mensaje) {
  const { results = [] } = await env.DB.prepare("SELECT endpoint, p256dh, auth FROM suscripciones").all();
  let enviados = 0;
  for (const s of results) {
    try {
      const st = await enviar(s, mensaje, env);
      if (st === 404 || st === 410) await env.DB.prepare("DELETE FROM suscripciones WHERE endpoint = ?").bind(s.endpoint).run();
      else if (st >= 200 && st < 300) enviados++;
    } catch { /* se intenta mañana */ }
  }
  return { enviados, celulares: results.length };
}

// Texto del aviso: sin montos ni nombres (RNF-8), solo cuántos pagos hay.
export function mensajeDePagos(lista) {
  const hoy = lista.filter(x => x.enDias === 0).length, manana = lista.filter(x => x.enDias === 1).length;
  const p = n => n === 1 ? "1 pago" : `${n} pagos`;
  if (!hoy && !manana) return null;
  const texto = hoy ? `Hoy tienes ${p(hoy)}${manana ? ` y mañana ${p(manana)}` : ""}.` : `Mañana tienes ${p(manana)}.`;
  return { titulo: "Mi Bola de Nieve", texto: texto + " Toca para verlos." };
}
