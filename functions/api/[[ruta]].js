// API de sincronización de Mi Bola de Nieve (spec 001, diseño §6).
// Solo responde a peticiones que traen una sesión válida de Cloudflare Access
// con el correo del dueño. Sin esa configuración, todo responde 403.
//
// Variables del proyecto (Cloudflare Pages > Settings):
//   EQUIPO        https://<equipo>.cloudflareaccess.com
//   AUD           "Application Audience (AUD) Tag" de la aplicación de Access
//   CORREO_DUENO  correo permitido
//   VAPID_PUBLICA / VAPID_PRIVADA  llaves de los avisos al celular (spec 002)
// Enlace a la base: DB (D1)
import { ENDPOINT_OK, enviarATodos } from "../lib/push.js";

const COLECCIONES = new Set(["ajustes", "deudas", "ahorros", "tarjetas", "movimientos"]);
const MAX_BYTES = 64 * 1024;
const ID_OK = /^[A-Za-z0-9_\-.~:@+]{1,100}$/;

export async function onRequest(ctx) {
  const { request, env, params } = ctx;
  try {
    const correo = await verificarAcceso(request, env);
    if (!correo) return json({ error: "sin_permiso" }, 403);

    const ruta = [].concat(params.ruta || []);
    const metodo = request.method;

    // GET /api/todo?desde=<ms>
    if (metodo === "GET" && ruta[0] === "todo" && ruta.length === 1) {
      const desde = Number(new URL(request.url).searchParams.get("desde")) || 0;
      const { results } = await env.DB.prepare(
        "SELECT col, id, data, actualizado FROM docs WHERE actualizado > ? ORDER BY actualizado"
      ).bind(desde).all();
      return json({
        ahora: Date.now(),
        docs: results.map(r => ({ col: r.col, id: r.id, actualizado: r.actualizado, data: r.data == null ? null : JSON.parse(r.data) })),
      });
    }

    // PUT / DELETE /api/doc/<col>/<id>
    if (ruta[0] === "doc" && ruta.length === 3) {
      const [, col, id] = ruta;
      if (!COLECCIONES.has(col) || !ID_OK.test(id)) return json({ error: "ruta_invalida" }, 400);
      const actualizado = Date.now();
      if (metodo === "PUT") {
        const texto = await request.text();
        if (texto.length > MAX_BYTES) return json({ error: "muy_grande" }, 413);
        let data;
        try { data = JSON.parse(texto); } catch { return json({ error: "json_invalido" }, 400); }
        if (!data || typeof data !== "object" || Array.isArray(data)) return json({ error: "json_invalido" }, 400);
        delete data.id;
        await guardar(env, col, id, JSON.stringify(data), actualizado);
        return json({ ok: true, actualizado });
      }
      if (metodo === "DELETE") {
        await guardar(env, col, id, null, actualizado);
        return json({ ok: true, actualizado });
      }
    }
    // Avisos al celular (spec 002, REQ-I2)
    if (ruta[0] === "push") {
      if (metodo === "GET" && ruta[1] === "clave") return json({ clave: env.VAPID_PUBLICA || null });
      if (metodo === "POST" && ruta[1] === "probar") {
        if (!env.VAPID_PRIVADA) return json({ error: "sin_llaves" }, 503);
        return json(await enviarATodos(env, { titulo: "Mi Bola de Nieve", texto: "Prueba: así te llegarán los avisos de pago." }));
      }
      if (ruta.length === 1 && (metodo === "PUT" || metodo === "DELETE")) {
        let s;
        try { s = JSON.parse(await request.text()); } catch { return json({ error: "json_invalido" }, 400); }
        const endpoint = String(s?.endpoint || "");
        if (!ENDPOINT_OK.test(endpoint) || endpoint.length > 1000) return json({ error: "endpoint_invalido" }, 400);
        if (metodo === "DELETE") {
          await env.DB.prepare("DELETE FROM suscripciones WHERE endpoint = ?").bind(endpoint).run();
          return json({ ok: true });
        }
        const { p256dh, auth } = s.keys || {};
        if (!/^[A-Za-z0-9_-]{80,100}$/.test(p256dh || "") || !/^[A-Za-z0-9_-]{16,30}$/.test(auth || "")) return json({ error: "llaves_invalidas" }, 400);
        await env.DB.prepare(
          "INSERT INTO suscripciones (endpoint, p256dh, auth, dispositivo, creado) VALUES (?, ?, ?, ?, ?) " +
          "ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, dispositivo = excluded.dispositivo"
        ).bind(endpoint, p256dh, auth, String(s.dispositivo || "").slice(0, 60), Date.now()).run();
        return json({ ok: true });
      }
    }
    return json({ error: "no_encontrado" }, 404);
  } catch (e) {
    return json({ error: "error_servidor" }, 500);
  }
}

function guardar(env, col, id, data, actualizado) {
  return env.DB.prepare(
    "INSERT INTO docs (col, id, data, actualizado) VALUES (?, ?, ?, ?) " +
    "ON CONFLICT(col, id) DO UPDATE SET data = excluded.data, actualizado = excluded.actualizado"
  ).bind(col, id, data, actualizado).run();
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

// ---------- verificación del JWT de Cloudflare Access ----------
let cacheLlaves = { equipo: null, llaves: null, vence: 0 };

export async function verificarAcceso(request, env, ahora = Date.now()) {
  if (!env.EQUIPO || !env.AUD || !env.CORREO_DUENO) return null;
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token) return null;
  const partes = token.split(".");
  if (partes.length !== 3) return null;
  let cab, carga;
  try { cab = JSON.parse(b64texto(partes[0])); carga = JSON.parse(b64texto(partes[1])); } catch { return null; }
  if (cab.alg !== "RS256") return null;

  const llaves = await obtenerLlaves(env);
  const jwk = llaves.find(k => k.kid === cab.kid);
  if (!jwk) return null;
  const llave = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const valida = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", llave, b64bytes(partes[2]),
    new TextEncoder().encode(partes[0] + "." + partes[1]));
  if (!valida) return null;

  const seg = Math.floor(ahora / 1000);
  if (typeof carga.exp !== "number" || carga.exp < seg) return null;
  if (typeof carga.nbf === "number" && carga.nbf > seg + 60) return null;
  const auds = [].concat(carga.aud || []);
  if (!auds.includes(env.AUD)) return null;
  if (carga.iss && carga.iss.replace(/\/$/, "") !== env.EQUIPO.replace(/\/$/, "")) return null;
  const correo = String(carga.email || "").toLowerCase();
  if (correo !== String(env.CORREO_DUENO).toLowerCase()) return null;
  return correo;
}

async function obtenerLlaves(env) {
  const equipo = env.EQUIPO.replace(/\/$/, "");
  if (cacheLlaves.equipo === equipo && cacheLlaves.vence > Date.now()) return cacheLlaves.llaves;
  const r = await fetch(equipo + "/cdn-cgi/access/certs");
  if (!r.ok) return [];
  const { keys = [] } = await r.json();
  cacheLlaves = { equipo, llaves: keys, vence: Date.now() + 60 * 60 * 1000 };
  return keys;
}

function b64bytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}
function b64texto(s) { return new TextDecoder().decode(b64bytes(s)); }

// Solo para pruebas: permite poner llaves sin red.
export function _ponerLlaves(equipo, llaves) {
  cacheLlaves = { equipo: equipo.replace(/\/$/, ""), llaves, vence: Date.now() + 3600e3 };
}
