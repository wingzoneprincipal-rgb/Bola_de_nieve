// Pruebas de la API de sincronización (T-12, REQ-G1, REQ-G2).
import { test } from "node:test";
import assert from "node:assert/strict";
import { onRequest, _ponerLlaves } from "../functions/api/[[ruta]].js";

const EQUIPO = "https://prueba.cloudflareaccess.com";
const AUD = "aud-de-prueba";
const CORREO = "dueno@ejemplo.com";
const ENV_BASE = { EQUIPO, AUD, CORREO_DUENO: CORREO };

// Base D1 falsa: solo entiende las consultas que usa la API.
function baseFalsa() {
  const filas = new Map();
  return {
    filas,
    prepare(sql) {
      return {
        bind(...a) {
          return {
            async all() {
              const desde = a[0];
              return { results: [...filas.values()].filter(f => f.actualizado > desde).sort((x, y) => x.actualizado - y.actualizado) };
            },
            async run() {
              const [col, id, data, actualizado] = a;
              filas.set(col + "/" + id, { col, id, data, actualizado });
            },
          };
        },
      };
    },
  };
}

const b64 = o => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
const { publicKey, privateKey } = await crypto.subtle.generateKey(
  { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const jwk = { ...(await crypto.subtle.exportKey("jwk", publicKey)), kid: "k1" };
_ponerLlaves(EQUIPO, [jwk]);

async function jwt(cambios = {}, llave = privateKey, kid = "k1") {
  const ahora = Math.floor(Date.now() / 1000);
  const cab = b64({ alg: "RS256", kid });
  const carga = b64({ aud: [AUD], email: CORREO, exp: ahora + 600, iat: ahora, iss: EQUIPO, ...cambios });
  const firma = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", llave, new TextEncoder().encode(cab + "." + carga));
  return cab + "." + carga + "." + Buffer.from(firma).toString("base64url");
}

async function pedir({ metodo = "GET", ruta, cuerpo, token, env }) {
  const headers = {};
  if (token) headers["Cf-Access-Jwt-Assertion"] = token;
  const request = new Request("https://x.pages.dev/api/" + ruta.join("/") + (metodo === "GET" ? "?desde=0" : ""), { method: metodo, headers, body: cuerpo });
  const r = await onRequest({ request, env, params: { ruta } });
  return { status: r.status, body: await r.json() };
}

test("sin configuración de Access responde 403 aunque traiga token", async () => {
  const r = await pedir({ ruta: ["todo"], token: await jwt(), env: { DB: baseFalsa() } });
  assert.equal(r.status, 403);
});

test("sin token responde 403", async () => {
  const r = await pedir({ ruta: ["todo"], env: { ...ENV_BASE, DB: baseFalsa() } });
  assert.equal(r.status, 403);
});

test("rechaza otro correo, token vencido, otro AUD, otra llave y firma alterada", async () => {
  const env = { ...ENV_BASE, DB: baseFalsa() };
  const otra = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign"]);
  const buena = await jwt();
  const casos = [
    await jwt({ email: "otro@ejemplo.com" }),
    await jwt({ exp: Math.floor(Date.now() / 1000) - 10 }),
    await jwt({ aud: ["otro-aud"] }),
    await jwt({}, otra.privateKey),
    await jwt({}, privateKey, "kid-desconocido"),
    buena.slice(0, -4) + "AAAA",
  ];
  for (const t of casos) assert.equal((await pedir({ ruta: ["todo"], token: t, env })).status, 403);
});

test("el correo se compara sin mayúsculas", async () => {
  const env = { ...ENV_BASE, DB: baseFalsa() };
  assert.equal((await pedir({ ruta: ["todo"], token: await jwt({ email: "Dueno@Ejemplo.com" }), env })).status, 200);
});

test("guarda, lee y borra un documento", async () => {
  const env = { ...ENV_BASE, DB: baseFalsa() };
  const token = await jwt();
  const p = await pedir({ metodo: "PUT", ruta: ["doc", "deudas", "d1"], cuerpo: JSON.stringify({ id: "x", nombre: "Prueba", saldo: 1000 }), token, env });
  assert.equal(p.status, 200);
  let t = await pedir({ ruta: ["todo"], token, env });
  assert.deepEqual(t.body.docs.map(d => [d.col, d.id, d.data]), [["deudas", "d1", { nombre: "Prueba", saldo: 1000 }]]);
  await new Promise(r => setTimeout(r, 2));
  assert.equal((await pedir({ metodo: "DELETE", ruta: ["doc", "deudas", "d1"], token, env })).status, 200);
  t = await pedir({ ruta: ["todo"], token, env });
  assert.equal(t.body.docs[0].data, null);
});

test("rechaza colección desconocida, JSON inválido y documentos muy grandes", async () => {
  const env = { ...ENV_BASE, DB: baseFalsa() };
  const token = await jwt();
  assert.equal((await pedir({ metodo: "PUT", ruta: ["doc", "secretos", "a"], cuerpo: "{}", token, env })).status, 400);
  assert.equal((await pedir({ metodo: "PUT", ruta: ["doc", "deudas", "a"], cuerpo: "no-json", token, env })).status, 400);
  assert.equal((await pedir({ metodo: "PUT", ruta: ["doc", "deudas", "a"], cuerpo: "[1]", token, env })).status, 400);
  assert.equal((await pedir({ metodo: "PUT", ruta: ["doc", "deudas", "a"], cuerpo: JSON.stringify({ x: "a".repeat(70000) }), token, env })).status, 413);
  assert.equal(env.DB.filas.size, 0);
});

test("avisos: registrar un celular valida el servicio y las llaves", async () => {
  const filas = [];
  const DB = { prepare: () => ({ bind: (...a) => ({ run: async () => { filas.push(a); } }) }) };
  const env = { ...ENV_BASE, DB, VAPID_PUBLICA: "pub" };
  const token = await jwt();
  const malo = await pedir({ metodo: "PUT", ruta: ["push"], token, env, cuerpo: JSON.stringify({ endpoint: "https://evil.com/x", keys: { p256dh: "a".repeat(87), auth: "b".repeat(22) } }) });
  assert.equal(malo.status, 400);
  const bueno = await pedir({ metodo: "PUT", ruta: ["push"], token, env, cuerpo: JSON.stringify({ endpoint: "https://fcm.googleapis.com/fcm/send/z", keys: { p256dh: "a".repeat(87), auth: "b".repeat(22) } }) });
  assert.equal(bueno.status, 200); assert.equal(filas[0][0], "https://fcm.googleapis.com/fcm/send/z");
  assert.deepEqual((await pedir({ ruta: ["push", "clave"], token, env })).body, { clave: "pub" });
  assert.equal((await pedir({ metodo: "PUT", ruta: ["push"], env, cuerpo: "{}" })).status, 403);
});
