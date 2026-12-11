# Spec 002 · Tarjetas de crédito y alertas — Tareas (propuesta)

Se empiezan solo cuando el dueño apruebe la spec y elija el canal de avisos (REQ-I2).

## Fase 1 · Tarjetas
- [ ] **T-20 Cálculo de tarjetas con pruebas** — `tasaMensual`, `cuotaCompra`, `primerPago`, `comoDeuda` con casos: compra antes y después del corte, 0 %, E.A. → M.V., cuotas ya pagadas, abono a capital. (REQ-H1–H3)
- [ ] **T-21 Ajustes de tarjetas y compras** (REQ-H1, H2)
- [ ] **T-22 Tarjetas en Deudas, Registrar y Plan** — resumen, pago con reversión, bola de nieve. (REQ-H4–H6)
  *Hecho cuando:* una compra de prueba de 1.200.000 a 12 cuotas al 2 % M.V. muestra la cuota correcta, entra en la bola de nieve y se sincroniza entre dos dispositivos.

## Fase 2 · Alertas
- [ ] **T-23 Pagos de los próximos 7 días en Inicio** (REQ-I1)
- [ ] **T-24 Avisos fuera de la app** según la opción elegida (REQ-I2, RNF-8, RNF-9)
  *Hecho cuando:* con un pago de prueba para hoy, el aviso llega a las 7 a. m. al celular o al correo del dueño.
