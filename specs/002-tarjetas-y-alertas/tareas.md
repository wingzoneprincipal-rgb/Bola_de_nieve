# Spec 002 · Tarjetas de crédito y alertas — Tareas (propuesta)

Aprobada el 2026-12-11. T-24 espera que el dueño elija el canal de avisos (REQ-I2).

## Fase 1 · Tarjetas
- [x] **T-20 Cálculo de tarjetas con pruebas** — `tasaMensual`, `cuotaCompra`, `primerPago`, `comoDeuda` con casos: compra antes y después del corte, 0 %, E.A. → M.V., cuotas ya pagadas, abono a capital. (REQ-H1–H3)
- [x] **T-21 Crear y editar tarjetas y compras** (en Deudas) (REQ-H1, H2)
- [x] **T-22 Tarjetas en Deudas, Registrar y Plan** — resumen, pago con reversión, bola de nieve. (REQ-H4–H6)
  *Hecho cuando:* una compra de prueba de 1.200.000 a 12 cuotas al 2 % M.V. muestra la cuota correcta, entra en la bola de nieve y se sincroniza entre dos dispositivos.

## Fase 2 · Alertas
- [x] **T-23 Pagos de los próximos 7 días en Inicio** (REQ-I1)
- [ ] **T-24 Avisos fuera de la app** según la opción elegida (REQ-I2, RNF-8, RNF-9)
  *Hecho cuando:* con un pago de prueba para hoy, el aviso llega a las 7 a. m. al celular o al correo del dueño.

## Pendiente del dueño
- [ ] 🧑 **T-25 Completar su tarjeta** — escribir día de corte y día de pago, y confirmar cuántas cuotas ya pagó de la compra a 3 cuotas.
