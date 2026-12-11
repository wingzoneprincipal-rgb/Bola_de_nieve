// Arma el servidor de avisos (spec 002, REQ-I2): copia el motor de tarjetas de index.html a avisos/motor.js
// para que la página y los avisos calculen los pagos con el mismo código.
import { readFileSync, writeFileSync } from "node:fs";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const ini = html.indexOf("// <tarjetas-motor>"), fin = html.indexOf("// </tarjetas-motor>");
if (ini < 0 || fin < ini) throw new Error("No se encontró el bloque <tarjetas-motor> en index.html");
writeFileSync(new URL("../avisos/motor.js", import.meta.url),
  "// Generado por herramientas/construir-avisos.mjs desde index.html: no editar.\n" + html.slice(ini, fin) + "\nexport { TC };\n");
console.log("avisos/motor.js listo");
