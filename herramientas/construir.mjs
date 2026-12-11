// Arma dist/_worker.js para Cloudflare Pages: la página (index.html) y la API en un solo programa.
// Así el despliegue no necesita subir archivos aparte (spec 001, diseño §6).
import { readFileSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
rmSync(new URL("../dist", import.meta.url), { recursive: true, force: true });
mkdirSync(new URL("../dist", import.meta.url));
writeFileSync(new URL("../dist/_worker.js", import.meta.url), `// Generado por herramientas/construir.mjs: no editar.
import { onRequest as api } from "../functions/api/[[ruta]].js";
const HTML = ${JSON.stringify(html)};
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
    if (url.pathname !== "/" && url.pathname !== "/index.html") return Response.redirect(url.origin + "/", 302);
    return new Response(request.method === "HEAD" ? null : HTML, {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache", ...SEGURIDAD },
    });
  },
};
`);
console.log("dist/_worker.js listo");
