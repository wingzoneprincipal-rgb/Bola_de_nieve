// Pruebas del motor de tarjetas (spec 002). Se extrae el bloque <tarjetas-motor> de index.html.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const ini = html.indexOf("// <tarjetas-motor>"), fin = html.indexOf("// </tarjetas-motor>");
assert.ok(ini > 0 && fin > ini, "no se encontró el bloque del motor");
const TC = new Function(html.slice(ini, fin) + "\nreturn TC;")();
const cerca = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);

const tarjeta = (compras, extra = {}) => ({ id: "t1", nombre: "Prueba", tasa: 30, tipoTasa: "ea", comision: 4000, comisionModo: "compra", diaCorte: 10, diaPago: 25, cupo: 1000000, compras, ...extra });

test("E.A. a mensual y M.V. tal cual", () => {
  cerca(TC.tasaMensual(28.32, "ea") * 100, 2.1, 0.01);
  cerca(TC.tasaMensual(2, "mv"), 0.02, 1e-12);
  assert.equal(TC.tasaMensual(0, "ea"), 0);
});

test("compra a 1 cuota: sin interés ni comisión", () => {
  const t = tarjeta([{ id: "a", valor: 200000, cuotas: 1, cuotasPagadas: 0 }]);
  const q = TC.cuotaCompra(t.compras[0], t);
  assert.deepEqual([q.capital, q.interes, q.comision, q.total], [200000, 0, 0, 200000]);
});

test("compra a 3 cuotas: capital fijo + interés sobre saldo + comisión una vez", () => {
  const t = tarjeta([{ id: "a", valor: 90000, cuotas: 3, cuotasPagadas: 0 }]);
  const im = TC.tasaMensual(30, "ea");
  const q1 = TC.cuotaCompra(t.compras[0], t);
  cerca(q1.capital, 30000); cerca(q1.interes, 90000 * im); assert.equal(q1.comision, 4000);
  const q2 = TC.cuotaCompra({ ...t.compras[0], cuotasPagadas: 1 }, t);
  cerca(q2.interes, 60000 * im); assert.equal(q2.comision, 0);
  const q3 = TC.cuotaCompra({ ...t.compras[0], cuotasPagadas: 1 }, { ...t, comisionModo: "cuota" });
  assert.equal(q3.comision, 4000);
  assert.equal(TC.vigente({ ...t.compras[0], cuotasPagadas: 3 }), false);
});

test("sin intereses por promoción", () => {
  const t = tarjeta([{ id: "a", valor: 90000, cuotas: 3, cuotasPagadas: 0, sinInteres: true }]);
  const q = TC.cuotaCompra(t.compras[0], t);
  assert.equal(q.interes, 0); assert.equal(q.comision, 0);
});

test("fecha de corte: antes o el día del corte → pago de ese mes; después → el siguiente", () => {
  assert.equal(TC.iso(TC.primerPago("2027-03-05", 10, 25)), "2027-03-25");
  assert.equal(TC.iso(TC.primerPago("2027-03-10", 10, 25)), "2027-03-25");
  assert.equal(TC.iso(TC.primerPago("2027-03-11", 10, 25)), "2027-04-25");
  assert.equal(TC.iso(TC.primerPago("2027-03-20", 25, 5)), "2027-04-05"); // pago al mes siguiente del corte
  assert.equal(TC.iso(TC.proxima(new Date(2027, 1, 3), 31)), "2027-02-28");  // 31 en febrero
});

test("resumen: solo entra al próximo pago lo facturado", () => {
  const t = tarjeta([
    { id: "a", valor: 100000, cuotas: 1, cuotasPagadas: 0, fecha: "2027-03-05" },
    { id: "b", valor: 50000, cuotas: 1, cuotasPagadas: 0, fecha: "2027-03-15" },
  ]);
  const r = TC.resumen(t, new Date(2027, 2, 16));
  assert.equal(TC.iso(r.pago), "2027-03-25");
  assert.equal(r.aPagar, 100000); assert.equal(r.saldo, 150000); assert.equal(r.disponible, 850000);
  const d = TC.comoDeuda(t, new Date(2027, 2, 16));
  assert.equal(d.saldo, 150000); assert.deepEqual(d.dias, [25]); assert.equal(d.interes, 0);
});

test("pago: cubre las cuotas y el extra va a capital de la que cobra interés", () => {
  const t = tarjeta([
    { id: "a", valor: 90000, cuotas: 3, cuotasPagadas: 0 },
    { id: "b", valor: 100000, cuotas: 1, cuotasPagadas: 0 },
  ]);
  const hoy = new Date(2027, 2, 16), r = TC.resumen(t, hoy);
  const { detalle, sobrante } = TC.repartirPago(t, r.aPagar + 20000, hoy);
  const da = detalle.find(x => x.c === "a"), db = detalle.find(x => x.c === "b");
  assert.equal(da.n, 1); cerca(da.k, 20000); assert.equal(db.n, 1); assert.equal(sobrante, 0);
  const t2 = TC.aplicarDetalle(t, detalle);
  cerca(TC.saldoCompra(t2.compras[0]), 40000); assert.equal(TC.vigente(t2.compras[1]), false);
  // borrar el pago lo revierte
  assert.deepEqual(TC.aplicarDetalle(t2, detalle, -1).compras.map(c => [c.cuotasPagadas, Math.round(c.abonoCapital || 0)]), [[0, 0], [0, 0]]);
});

test("pagos de los próximos 7 días, sin los ya pagados", () => {
  const hoy = new Date(2027, 2, 25);
  const items = [
    { tipo: "tarjeta", refId: "t1", nombre: "T", monto: 10, dias: [25] },
    { tipo: "abono", refId: "d1", nombre: "D", monto: 5, dias: [1, 16] },
    { tipo: "abono", refId: "d2", nombre: "Lejos", monto: 5, dias: [10] },
  ];
  const l = TC.pagosProximos(items, () => false, hoy);
  assert.deepEqual(l.map(x => [x.nombre, x.enDias]), [["T", 0], ["D", 7]]);
  assert.deepEqual(TC.pagosProximos(items, it => it.refId === "t1", hoy).map(x => x.nombre), ["D"]);
});
