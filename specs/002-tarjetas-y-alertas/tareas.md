# Spec 002 · Tarjetas de crédito y alertas — Tareas (propuesta)

Aprobada el 2026-12-11. Canal de avisos: opción A (notificación al celular).

## Fase 1 · Tarjetas
- [x] **T-20 Cálculo de tarjetas con pruebas** — `tasaMensual`, `cuotaCompra`, `primerPago`, `comoDeuda` con casos: compra antes y después del corte, 0 %, E.A. → M.V., cuotas ya pagadas, abono a capital. (REQ-H1–H3)
- [x] **T-21 Crear y editar tarjetas y compras** (en Deudas) (REQ-H1, H2)
- [x] **T-22 Tarjetas en Deudas, Registrar y Plan** — resumen, pago con reversión, bola de nieve. (REQ-H4–H6)
  *Hecho cuando:* una compra de prueba de 1.200.000 a 12 cuotas al 2 % M.V. muestra la cuota correcta, entra en la bola de nieve y se sincroniza entre dos dispositivos.

## Fase 2 · Alertas
- [x] **T-23 Pagos de los próximos 7 días en Inicio** (REQ-I1)
- [x] **T-24 Avisos al celular** (REQ-I2 opción A, RNF-8, RNF-9) — servidor diario, cifrado verificado, 22 pruebas.
  *Hecho cuando:* con un pago de prueba para hoy, el aviso llega a las 7 a. m. al celular del dueño. (Falta la prueba del dueño: T-26.)
- [x] **T-27 Avances** — compra o avance; comisión solo en avances, una vez (REQ-H2).

## Pendiente del dueño
- [ ] 🧑 **T-25 Completar su tarjeta** — escribir día de corte y día de pago, y confirmar cuántas cuotas ya pagó de la compra a 3 cuotas.
- [ ] 🧑 **T-26 Activar los avisos en su celular** — guía `docs/03-activar-avisos.md`; tocar "Enviar aviso de prueba" y confirmar que llegó.

## Correcciones
- [x] **C-06 Formularios apretados en el celular** (2026-12-13) — los formularios de tarjeta, compra, pago y apartamento heredaban la cuadrícula de dos columnas de las filas de Ajustes y cada bloque quedaba en media pantalla. Ahora van uno debajo del otro, a todo el ancho, con título y casillas más grandes. (RNF-1, móvil primero)
