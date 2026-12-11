# Spec 002 · Tarjetas de crédito y alertas de pago — Requisitos

**Estado:** APROBADA por el dueño el 2026-12-11 (pidió agregar su tarjeta). Épica H y REQ-I1 implementados el 2026-12-11. REQ-I2: el dueño eligió la opción A (notificación al celular) el 2026-12-11; implementada ese día.

## 1. Contexto y objetivo

El dueño compra con tarjeta de crédito a varias cuotas y quiere ver cuánto le toca pagar en cada fecha, cuánto le cuestan los intereses y que la tarjeta entre en su plan de bola de nieve. Además quiere que la app le avise el día que tiene que pagar cada deuda.

## 2. Requisitos

### Épica H — Tarjetas de crédito

**REQ-H1 · Tarjeta**
- El dueño DEBE poder registrar tarjetas con: nombre (ej. "Visa Bancolombia"), día de corte (1–31), día de pago (1–31), tasa de interés, cupo total (opcional) y comisión por avance (opcional).
- La tasa se escribe como **% mensual (M.V.)** o **% efectivo anual (E.A.)**, como la muestra el extracto; la app convierte E.A. a mensual: `(1 + EA)^(1/12) − 1`.

**REQ-H2 · Compras a cuotas**
- En cada tarjeta, el dueño DEBE poder agregar compras con: descripción, valor, fecha de compra (opcional: sin fecha se toma como ya facturada), número de cuotas (1–48) y la marca "sin intereses" para promociones; si no, usa la tasa de la tarjeta.
- Cada movimiento es **compra** o **avance** (efectivo).
- Las compras NO cobran comisión; las compras a 1 cuota tampoco cobran interés.
- Los avances SIEMPRE cobran interés (aunque sean a 1 cuota) y la comisión de la tarjeta **una vez por avance**, con su primera cuota. (Decisión del dueño, 2026-12-11.)
- También DEBE poder anotar cuántas cuotas ya pagó, para compras que vienen de antes.

**REQ-H3 · Cálculo de cuotas** (como lo hacen las tarjetas en Colombia)
- Cada mes se paga `valor ÷ cuotas` de capital **más** el interés del mes sobre el saldo que falta.
- CUANDO la compra se hace hasta el día de corte, ENTONCES su primera cuota DEBE caer en el pago de ese corte; si es después del corte, en el del mes siguiente.
- La app DEBE mostrar, por compra: cuota de este mes, cuotas que faltan, saldo pendiente e intereses totales que va a pagar.

**REQ-H4 · Resumen de la tarjeta**
- Por tarjeta: total a pagar en el próximo pago (suma de cuotas del mes), fecha de corte y de pago próximas, saldo total, cupo disponible (si se dio el cupo) e intereses del mes.

**REQ-H5 · Pagar la tarjeta**
- "Registrar pago" en una tarjeta crea un movimiento de abono por el total del mes y avanza una cuota en cada compra vigente. Un pago mayor abona a capital de la compra con mayor interés.
- Borrar ese movimiento DEBE revertirlo (P5).

**REQ-H6 · En el plan**
- Cada tarjeta con saldo cuenta como una deuda en la bola de nieve: saldo = suma de saldos pendientes, cuota mínima = cuotas del mes, interés = tasa de la tarjeta.
- Aparece en Deudas, en "Próximo ingreso" (si su día de pago cae en esa ventana) y en la proyección del Plan.

### Épica I — Alertas de pago

**REQ-I1 · Pagos próximos en la app**
- Inicio DEBE mostrar arriba "Pagos de los próximos 7 días": cada deuda, tarjeta y ahorro fijo con su fecha y valor, de primero los más cercanos.
- CUANDO un pago es hoy, ENTONCES DEBE verse en rojo con "Hoy pagas …"; si es en 1–3 días, en naranja.
- Un pago se marca como hecho al registrar su abono, y desaparece de la lista.
- Si el día no existe en el mes (ej. 31 en febrero), se toma el último día del mes.

**REQ-I2 · Avisos fuera de la app** — *el dueño eligió la opción A.*
- **Opción A · Notificación al celular** (aunque la app esté cerrada): a las 7 a. m. del día de pago y 1 día antes. ✅ Elegida. Necesita que el dueño acepte las notificaciones en cada dispositivo; en iPhone, además, agregar la página a la pantalla de inicio.
- **Opción B · Correo**: el mismo aviso por correo a las 7 a. m.
- **Opción C · Solo en la app** (REQ-I1), sin avisos externos.

## 3. Requisitos no funcionales
- **RNF-7** Sin costo: todo dentro del plan gratis de Cloudflare (P3).
- **RNF-8** Los avisos no muestran montos en la pantalla bloqueada ni en el asunto del correo: solo "Tienes un pago hoy" (P2).
- **RNF-9** Hora de Colombia (America/Bogota) para fechas de corte, pago y avisos.

## 4. Fuera de alcance
Leer extractos del banco, cuota de manejo automática, compras en dólares.
