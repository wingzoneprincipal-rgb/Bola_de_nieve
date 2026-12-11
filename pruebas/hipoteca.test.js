// Pruebas del crédito hipotecario en UVR (spec 003). Cifras de ejemplo, no las del dueño.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const TC = new Function(html.slice(html.indexOf("// <tarjetas-motor>"), html.indexOf("// </tarjetas-motor>")) + "\nreturn TC;")();
const cerca = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);
const H = (x = {}) => ({ id: "h", tipo: "hipoteca", saldoUVR: 100000, valorUVR: 400, fechaUVR: "2027-01-15", tasaEA: 8, cuotaUVR: 1000, seguroUVR: 50, otrosUVR: 10, inflacionUVR: 0, cuotasEnMora: 0, pagoPendiente: 0, cuotaActual: 10, ...x });

test("UVR: sube con la inflación estimada", () => {
  cerca(TC.uvrEn(H({ inflacionUVR: 5 }), new Date(2028, 0, 15)), 420, 0.1);
  assert.equal(TC.uvrEn(H(), new Date(2030, 0, 1)), 400);
  cerca(TC.cuotaHipPesos(H()), 1060 * 400, 1e-6);
});

test("proyección: cuota fija en UVR; el capital crece y el interés baja", () => {
  const p = TC.proyeccionHip(H(), { desde: new Date(2027, 0, 1) });
  const i = Math.pow(1.08, 1 / 12) - 1;
  cerca(p.filas[0].interes, 100000 * i * 400, 1);
  cerca(p.filas[0].capital, (1000 - 100000 * i) * 400, 1);
  assert.ok(p.filas[10].capital > p.filas[0].capital && p.filas[10].interes < p.filas[0].interes);
  assert.ok(p.termina);
  // anualidad: n = -ln(1 - S·i/C) / ln(1+i)
  assert.equal(p.meses, Math.ceil(-Math.log(1 - 100000 * i / 1000) / Math.log(1 + i)));
  cerca(p.capital, 100000 * 400, 1);
});

test("abono extra a capital: termina antes y paga menos intereses", () => {
  const base = TC.proyeccionHip(H(), { desde: new Date(2027, 0, 1) }), con = TC.proyeccionHip(H(), { desde: new Date(2027, 0, 1), extra: 100000 });
  assert.ok(con.meses < base.meses && con.intereses < base.intereses);
  cerca(con.filas[0].extra, 100000, 1e-6);
});

test("pago que cubre lo vencido deja el crédito al día", () => {
  const h = H({ cuotasEnMora: 1, pagoPendiente: 2 * 1060 * 400 });
  const n = TC.pagarHip(h, 2 * 1060 * 400, new Date(2027, 0, 20));
  assert.equal(n.cuotasEnMora, 0); assert.equal(n.pagoPendiente, 0); assert.equal(n.cubiertas, 2); assert.equal(n.cuotaActual, 12);
  assert.ok(n.saldoUVR < 100000 && n.saldoUVR > 98000);
});

test("pago normal con extra: una cuota y lo demás a capital", () => {
  const i = Math.pow(1.08, 1 / 12) - 1;
  const n = TC.pagarHip(H(), 1060 * 400 + 40000, new Date(2027, 0, 20));
  assert.equal(n.cubiertas, 1); cerca(n.abonoUVR, 100, 1e-6);
  cerca(n.saldoUVR, 100000 - (1000 - 100000 * i) - 100, 1e-6);
});

test("como deuda: aparece en la lista de pagos el día de pago", () => {
  const h = TC.hipSinc(H({ diaPago: 5 }), new Date(2027, 0, 15));
  assert.equal(h.cuota, 1060 * 400); assert.deepEqual(h.dias, [5]); assert.equal(h.frecuencia, "mensual");
  const l = TC.pagosDe({ deudas: [h] }, new Date(2027, 1, 3), 7);
  assert.deepEqual(l.map(x => [x.nombre ?? "", x.enDias]), [["", 2]]);
});

test("pendiente de una sola cuota: el pago cubre solo esa cuota", () => {
  const h = H({ cuotasEnMora: 1, pagoPendiente: 1060 * 400 });
  const n = TC.pagarHip(h, 1060 * 400, new Date(2027, 0, 20));
  assert.equal(n.cubiertas, 1); assert.equal(n.cuotasEnMora, 0); assert.equal(n.pagoPendiente, 0); assert.equal(n.cuotaActual, 11);
});
