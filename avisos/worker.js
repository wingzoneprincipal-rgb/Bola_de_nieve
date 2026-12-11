// Servidor de avisos de Mi Bola de Nieve (spec 002, REQ-I2 opción A).
// Cloudflare lo despierta todos los días a las 12:00 UTC (7 a. m. en Colombia), mira los pagos de hoy
// y mañana y manda una notificación a los celulares registrados. Lo arma herramientas/construir-avisos.mjs.
import { TC } from "./motor.js";
import { enviarATodos, mensajeDePagos } from "../functions/lib/push.js";

export async function revisar(env, ahora = Date.now()) {
  const hoy = new Date(ahora - 5 * 3600e3); // hora de Colombia (UTC−5, sin horario de verano)
  const { results = [] } = await env.DB.prepare("SELECT col, id, data FROM docs WHERE data IS NOT NULL AND col IN ('deudas','tarjetas','ahorros','movimientos')").all();
  const datos = { deudas: [], tarjetas: [], ahorros: [], movs: [] };
  for (const r of results) (datos[r.col === "movimientos" ? "movs" : r.col]).push({ ...JSON.parse(r.data), id: r.id });
  const mensaje = mensajeDePagos(TC.pagosDe(datos, new Date(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate()), 1));
  if (!mensaje) return { mensaje: null };
  return { mensaje, ...(await enviarATodos(env, mensaje)) };
}

export default {
  async scheduled(evento, env, ctx) { ctx.waitUntil(revisar(env)); },
  async fetch() { return new Response("No encontrado", { status: 404 }); },
};
