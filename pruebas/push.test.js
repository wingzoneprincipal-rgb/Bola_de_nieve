// Pruebas de los avisos al celular (spec 002, REQ-I2): cifrado, firma, API y servidor diario.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cifrar, vapid, b64u, deB64u, mensajeDePagos, ENDPOINT_OK } from "../functions/lib/push.js";
import { revisar } from "../avisos/worker.js";

// Lado del celular: descifra como lo haría el navegador (RFC 8291).
async function descifrar(cuerpo, uaPar, auth) {
  const sal = cuerpo.slice(0, 16), idlen = cuerpo[20], asPub = cuerpo.slice(21, 21 + idlen), datos = cuerpo.slice(21 + idlen);
  const uaPub = new Uint8Array(await crypto.subtle.exportKey("raw", uaPar.publicKey));
  const asLlave = await crypto.subtle.importKey("raw", asPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: asLlave }, uaPar.privateKey, 256));
  const h = async (s, k, i, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: s, info: i },
    await crypto.subtle.importKey("raw", k, "HKDF", false, ["deriveBits"]), n));
  const te = new TextEncoder(), cat = (...a) => Uint8Array.from(a.flatMap(x => [...x]));
  const ikm = await h(deB64u(auth), ecdh, cat(te.encode("WebPush: info\0"), uaPub, asPub), 256);
  const cek = await h(sal, ikm, te.encode("Content-Encoding: aes128gcm\0"), 128), nonce = await h(sal, ikm, te.encode("Content-Encoding: nonce\0"), 96);
  const plano = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"]), datos));
  assert.equal(plano[plano.length - 1], 2);
  return new TextDecoder().decode(plano.slice(0, -1));
}
const celular = async () => {
  const par = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  return { par, p256dh: b64u(await crypto.subtle.exportKey("raw", par.publicKey)), auth: b64u(crypto.getRandomValues(new Uint8Array(16))) };
};
const llavesVapid = async () => {
  const v = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  return { v, VAPID_PUBLICA: b64u(await crypto.subtle.exportKey("raw", v.publicKey)), VAPID_PRIVADA: JSON.stringify(await crypto.subtle.exportKey("jwk", v.privateKey)) };
};

test("el celular puede descifrar el aviso", async () => {
  const c = await celular();
  const cuerpo = await cifrar('{"texto":"hola"}', c.p256dh, c.auth);
  assert.equal(await descifrar(cuerpo, c.par, c.auth), '{"texto":"hola"}');
});

test("la firma VAPID es válida y apunta al servicio correcto", async () => {
  const k = await llavesVapid();
  const h = await vapid("https://fcm.googleapis.com/fcm/send/x", k.VAPID_PUBLICA, k.VAPID_PRIVADA);
  const [, t, pub] = h.match(/^vapid t=(.+), k=(.+)$/);
  assert.equal(pub, k.VAPID_PUBLICA);
  const [c, p, f] = t.split(".");
  assert.ok(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, k.v.publicKey, deB64u(f), new TextEncoder().encode(c + "." + p)));
  assert.equal(JSON.parse(new TextDecoder().decode(deB64u(p))).aud, "https://fcm.googleapis.com");
});

test("solo servicios de notificación conocidos", () => {
  assert.ok(ENDPOINT_OK.test("https://fcm.googleapis.com/fcm/send/abc"));
  assert.ok(ENDPOINT_OK.test("https://web.push.apple.com/QGx"));
  assert.ok(ENDPOINT_OK.test("https://updates.push.services.mozilla.com/wpush/v2/x"));
  assert.ok(!ENDPOINT_OK.test("https://evil.com/fcm.googleapis.com/"));
  assert.ok(!ENDPOINT_OK.test("http://fcm.googleapis.com/x"));
});

test("el texto no trae montos ni nombres", () => {
  assert.equal(mensajeDePagos([]), null);
  assert.equal(mensajeDePagos([{ enDias: 0, nombre: "X", monto: 9 }]).texto, "Hoy tienes 1 pago. Toca para verlos.");
  assert.equal(mensajeDePagos([{ enDias: 0 }, { enDias: 0 }, { enDias: 1 }]).texto, "Hoy tienes 2 pagos y mañana 1 pago. Toca para verlos.");
  assert.equal(mensajeDePagos([{ enDias: 1 }]).texto, "Mañana tienes 1 pago. Toca para verlos.");
});

test("servidor diario: avisa los pagos de hoy y borra celulares que ya no existen", async () => {
  const k = await llavesVapid(), c1 = await celular(), c2 = await celular();
  const docs = [
    { col: "tarjetas", id: "t1", data: JSON.stringify({ nombre: "T", diaCorte: 1, diaPago: 25, compras: [{ id: "a", valor: 1000, cuotas: 1 }] }) },
    { col: "deudas", id: "d1", data: JSON.stringify({ nombre: "D", saldo: 100, cuota: 50, frecuencia: "mensual", dias: [26] }) },
  ];
  let subs = [{ endpoint: "https://fcm.googleapis.com/fcm/send/1", ...c1 }, { endpoint: "https://fcm.googleapis.com/fcm/send/2", ...c2 }];
  const DB = { prepare: sql => ({
    all: async () => ({ results: sql.includes("FROM docs") ? docs : subs }),
    bind: (...a) => ({ run: async () => { subs = subs.filter(s => s.endpoint !== a[0]); } }),
  }) };
  const recibidos = [], real = globalThis.fetch;
  globalThis.fetch = async (url, op) => { recibidos.push({ url, op }); return new Response(null, { status: url.endsWith("/2") ? 410 : 201 }); };
  try {
    const r = await revisar({ DB, ...k }, Date.UTC(2027, 2, 25, 12)); // 25 de marzo, 7 a. m. en Colombia
    assert.equal(r.mensaje.texto, "Hoy tienes 1 pago y mañana 1 pago. Toca para verlos.");
    assert.equal(r.enviados, 1); assert.equal(recibidos.length, 2);
    assert.deepEqual(subs.map(s => s.endpoint), ["https://fcm.googleapis.com/fcm/send/1"]);
    assert.equal(JSON.parse(await descifrar(new Uint8Array(recibidos[0].op.body), c1.par, c1.auth)).texto, r.mensaje.texto);
    assert.equal(recibidos[0].op.headers["Content-Encoding"], "aes128gcm");
    const nada = await revisar({ DB, ...k }, Date.UTC(2027, 2, 10, 12));
    assert.equal(nada.mensaje, null);
  } finally { globalThis.fetch = real; }
});
