// Arma dist/_worker.js para Cloudflare Pages: la página (index.html) y la API en un solo programa.
// Así el despliegue no necesita subir archivos aparte (spec 001, diseño §6).
import { readFileSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const leer = (f, cod) => readFileSync(new URL("../" + f, import.meta.url), cod);
// Archivos extra para los avisos al celular (spec 002): service worker, manifiesto e íconos.
const MANIFIESTO = JSON.stringify({ name: "Mi Bola de Nieve", short_name: "Bola de Nieve", start_url: "/", scope: "/", display: "standalone",
  background_color: "#14212b", theme_color: "#14212b", lang: "es",
  icons: [192, 512].map(n => ({ src: `/icono-${n}.png`, sizes: `${n}x${n}`, type: "image/png", purpose: "any" })) });
const EXTRA = {
  "/sw.js": { tipo: "application/javascript; charset=utf-8", texto: leer("sw.js", "utf8") },
  "/manifest.webmanifest": { tipo: "application/manifest+json", texto: MANIFIESTO },
  "/icono-192.png": { tipo: "image/png", b64: leer("iconos/icono-192.png").toString("base64") },
  "/icono-512.png": { tipo: "image/png", b64: leer("iconos/icono-512.png").toString("base64") },
};
rmSync(new URL("../dist", import.meta.url), { recursive: true, force: true });
mkdirSync(new URL("../dist", import.meta.url));
writeFileSync(new URL("../dist/_worker.js", import.meta.url), `// Generado por herramientas/construir.mjs: no editar.
import { onRequest as api } from "../functions/api/[[ruta]].js";
const HTML = ${JSON.stringify(html)};
const EXTRA = ${JSON.stringify(EXTRA)};
const deB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const SEGURIDAD = { "X-Robots-Tag": "noindex", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "same-origin" };
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      const ruta = url.pathname.slice(5).split("/").filter(Boolean).map(decodeURIComponent);
      const r = await api({ request, env, params: { ruta } });
      Object.entries(SEGURIDAD).forEach(([k, v]) => r.headers.set(k, v));
      return r;
    }
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Método no permitido", { status: 405 });
    const extra = EXTRA[url.pathname];
    if (extra) return new Response(request.method === "HEAD" ? null : (extra.b64 ? deB64(extra.b64) : extra.texto), {
      headers: { "content-type": extra.tipo, "cache-control": "no-cache", ...SEGURIDAD },
    });
    if (url.pathname !== "/" && url.pathname !== "/index.html") return Response.redirect(url.origin + "/", 302);
    return new Response(request.method === "HEAD" ? null : HTML, {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache", ...SEGURIDAD },
    });
  },
};
`);
console.log("dist/_worker.js listo");
