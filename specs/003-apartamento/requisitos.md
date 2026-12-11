# Spec 003 · Apartamento (crédito hipotecario en UVR) — Requisitos

**Estado:** pedida por el dueño el 2026-12-11 (agregar el crédito del apartamento con todos sus datos, proyección de abonos a capital y recomendaciones, como una sección aparte llamada "Apartamento" que aparezca entre las deudas que se pagan mes a mes). Implementada el 2026-12-11.

## Decisión de diseño (para confirmar con el dueño)
El crédito hipotecario **no entra en la bola de nieve**: su cuota se paga cumplida cada mes (se descuenta del dinero disponible) y el dinero extra va a las otras deudas. Abonarle a capital se recomienda en el paso 4 (Invertir). Es la regla habitual del método y evita que una deuda de décadas frene el plan.

## Requisitos
**REQ-J1 · Datos del crédito** — nombre (por defecto "Apartamento"), entidad, saldo en UVR, valor de la UVR y fecha del extracto, tasa de interés E.A., tasa de mora E.A., cuota fija en UVR (capital + interés), seguros y otros cargos fijos en UVR, inflación estimada (% anual, por defecto 5), plazo inicial, cuota en la que va, cuotas en mora, pago pendiente (pesos) y día de pago.

**REQ-J2 · Sección aparte** — en Deudas, sección "Apartamento" con: cuota del mes en pesos, día de pago, saldo aproximado hoy, mes en que termina, avance (cuota N de M) y cuánto de la cuota va a capital, intereses y seguros.

**REQ-J3 · Mes a mes** — la cuota del apartamento DEBE descontarse en la proyección del plan, en "Tu mes en números", en el reparto del próximo ingreso y aparecer en "Pagos de los próximos 7 días" y en los avisos al celular.

**REQ-J4 · Proyección** — tabla año por año (cuotas, a capital, intereses, seguros, saldo al final), gráfica capital vs. intereses y seguros por año, total a pagar, y un simulador de abono extra mensual a capital (reduce plazo) con meses e intereses ahorrados.

**REQ-J5 · Recomendaciones** — según los datos: ponerse al día si hay mora (antes que todo), no meterlo en la bola de nieve, escenarios de abono a capital con reducción de plazo, uso de la prima, cotizar el seguro con otra aseguradora (endoso), y qué implica que sea en UVR.

**REQ-J6 · Mora** — CUANDO hay cuotas en mora, ENTONCES Inicio y la sección DEBEN mostrar un aviso rojo con el valor pendiente y el riesgo de reporte en centrales.

**REQ-J7 · Registrar pago** — el pago se reparte: si cubre lo pendiente del extracto, el crédito queda al día; si no, cuota por cuota; lo que sobre es abono a capital. Borrar el movimiento deja el crédito como estaba (P5).

**RNF** — Los datos del extracto (nombre, identificación, número de obligación, valores, tasas) NUNCA van al repositorio público: solo a la base de datos del dueño.
