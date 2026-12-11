# Spec 003 · Apartamento — Tareas

- [x] **T-30 Motor UVR con pruebas** — UVR proyectada, amortización con cuota fija en UVR, abono extra, pago con mora. (REQ-J1, J4, J7)
- [x] **T-31 Sección Apartamento** — datos, mora, proyección, simulador, recomendaciones y pago. (REQ-J2, J4–J7)
- [x] **T-32 Mes a mes** — cuota en el plan, en Tu mes, en Próximo ingreso, en pagos de 7 días y avisos. (REQ-J3)
- [x] **T-33 Cargar el crédito del dueño** — desde su extracto, directo en su base de datos (no en el repositorio).
- [ ] 🧑 **T-34 Datos que faltan** — día de pago del crédito; confirmar la tasa y la cuota en UVR del extracto.
- [ ] 🧑 **T-35 Decidir** si el apartamento se queda fuera de la bola de nieve (recomendado) o entra.

## Correcciones
- [x] **C-04 Pago pendiente multiplicado por 100 al editar** (2026-12-11) — el formulario mostraba el valor con centavos y punto ("1234.56") y al guardar el punto se leía como separador de miles. Ahora se muestra en pesos redondos con formato ($ 1.235) y se rechaza un pago pendiente mayor que toda la deuda. (REQ-J1)
- [x] **C-05 Pago pendiente de una sola cuota** (2026-12-11) — al pagar lo pendiente se suponía siempre "cuotas en mora + la del mes"; ahora se cuentan las cuotas que caben en el valor pendiente. (REQ-J7)
