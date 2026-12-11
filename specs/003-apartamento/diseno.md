# Spec 003 · Apartamento — Diseño

- **Datos:** un documento en `deudas` con `tipo: "hipoteca"`, `sistema: "uvr"` y los campos de REQ-J1. Al guardarlo también se escriben `saldo`, `cuota` (pesos), `frecuencia: "mensual"` y `dias: [diaPago]` (`TC.hipSinc`), para que la lista de pagos y el servidor de avisos lo traten como una deuda más sin cambios.
- **Fuera de la bola de nieve:** `deudasPlan()` excluye las hipotecas; `simular()` resta cada mes su cuota en pesos (`TC.cuotaHipPesos`, con la UVR del mes). Ajustes → Deudas y Registrar → Abono no la muestran (se edita y paga desde su sección).
- **Motor** (bloque `<tarjetas-motor>`, objeto `TC`): `tasaMesEA`, `uvrEn(h, fecha)` = UVR del extracto × (1 + inflación)^(años), `proyeccionHip(h, {extra})` (cuota fija en UVR: interés = saldo × tasa mensual, capital = cuota − interés; seguros aparte; el extra en pesos va a capital), `pagarHip(h, monto, fecha)`.
- **Pagos:** movimiento `abono` con `antes` y `despues` (saldoUVR, cuotasEnMora, pagoPendiente, cuotaActual); aplicar usa `despues`, borrar restaura `antes`.
- **Pruebas:** `pruebas/hipoteca.test.js` (cifras de ejemplo).
