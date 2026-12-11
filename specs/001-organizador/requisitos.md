# Spec 001 · Organizador de finanzas "Mi Bola de Nieve" — Requisitos

**Estado:** REQ-A a REQ-F implementados (2026-11-27). REQ-G implementado y publicado (2026-12-11); bloqueado hasta activar Cloudflare Access (T-14).

## 1. Contexto y objetivo

El dueño cobra quincena y bonos, tiene varias deudas y quiere salir de ellas con el método **bola de nieve**, armar un fondo de emergencia y luego invertir. Necesita anotar gastos e ingresos desde el celular y saber, en cada pago que recibe, cuánto destinar a cada cosa.

**Resultado esperado:** con cada ingreso el dueño sabe cuánto va a cuotas, cuánto a gastos de vida y cuánto extra a su meta, y ve la fecha en que queda libre de deudas.

## 2. Actores

| Actor | Descripción |
|---|---|
| **Dueño** | Único usuario. Configura, registra y consulta. |
| **Motor del plan** | Cálculo en el navegador que reparte el dinero y proyecta mes a mes. |

## 3. Requisitos

Formato: *CUANDO … ENTONCES el sistema DEBE …*

### Épica A — Configuración

**REQ-A1 · Ingresos recurrentes**
- El dueño DEBE poder registrar ingresos con nombre, monto y días del mes en que llegan (ej. quincena días 1 y 16; bono días 8 y 27).
- El ingreso mensual DEBE calcularse como monto × cantidad de días.

**REQ-A2 · Gastos de vida**
- El dueño DEBE poder registrar gastos de vida mensuales (nombre y monto), que también sirven como categorías de gasto.
- CUANDO no hay gastos de vida, ENTONCES el sistema DEBE mostrar un aviso de que las fechas salen demasiado optimistas.

**REQ-A3 · Deudas**
- Cada deuda DEBE tener: nombre, saldo actual, valor inicial, cuota mínima, frecuencia (quincenal, mensual o sin cuota fija), días de pago, interés % mensual (opcional) y notas.
- Si no se da el valor inicial, DEBE tomarse el saldo al crearla.

**REQ-A4 · Ahorros fijos**
- Aportes obligatorios (cadenas, cuotas de ahorro) con cuota, frecuencia, días, meta total y lo ya ahorrado. No entran en la bola de nieve.
- CUANDO un ahorro fijo alcanza su meta, ENTONCES DEBE dejar de descontarse.

**REQ-A5 · Fondo de emergencia e inversión**
- Configurables: mini fondo (paso 1), meses de gastos del fondo completo (paso 3, por defecto 3), meta fija opcional, saldo del fondo y saldo invertido.
- Meta del fondo completo = meta fija, o gastos de vida × meses.

**REQ-A6 · Estrategia**
- Bola de nieve (saldo menor primero) o avalancha (interés mayor primero; empate por saldo menor).

### Épica B — Registro de movimientos

**REQ-B1 · Registrar**
- Tipos: gasto (con categoría), ingreso, abono a deuda, ahorro (fondo de emergencia, inversión o ahorro fijo). Campos: monto > 0, fecha (hoy por defecto), nota opcional.
- CUANDO el monto no es mayor que cero, ENTONCES DEBE mostrar "Escribe un monto mayor que cero." y no guardar.
- CUANDO se registra un abono, ENTONCES el saldo de la deuda DEBE bajar en ese monto (nunca por debajo de 0).
- CUANDO un abono deja la deuda en 0, ENTONCES DEBE avisar que quedó pagada y que su cuota pasa a la siguiente.
- CUANDO se registra un ahorro, ENTONCES el saldo correspondiente DEBE subir.
- La categoría de gasto DEBE ofrecer los gastos de vida del perfil más "Pensión del colegio", "Matrícula del colegio", "Útiles escolares", "Imprevisto" y "Otro". (Pedido del dueño, 2026-12-11.)
- El tipo de ingreso DEBE ofrecer los ingresos fijos del perfil más "Pago de prima", "Pago de subsidio" e "Ingreso extra". CUANDO se guarda uno de estos tres, ENTONCES DEBE recordar que es dinero extra para la meta (la deuda objetivo, si está en el paso de deudas). (Pedido del dueño, 2026-12-11.)

**REQ-B2 · Borrar**
- Borrar pide confirmación con un segundo toque y DEBE revertir el efecto del movimiento sobre saldos.

### Épica C — Inicio

**REQ-C1 · Paso actual** — Mostrar en cuál de los 4 pasos va (mini fondo → deudas → fondo completo → invertir) con su avance; en el paso 2, la deuda objetivo, su saldo y fecha estimada.
**REQ-C2 · Próximo ingreso** — Para el siguiente ingreso del calendario: cuotas y ahorros fijos cuyos días caen entre ese ingreso y el siguiente, la parte proporcional de gastos de vida y el **extra para la meta** (en rojo si es negativo).
**REQ-C3 · Mes en números** — Ingresos, gastos de vida, cuotas, ahorros fijos y lo que queda para la meta.
**REQ-C4 · Registrado del mes** — Totales reales por tipo, gastos contra presupuesto y últimos movimientos.
**REQ-C5 · Avisos** — Sin gastos de vida (REQ-A2) y déficit cuando algún mes los gastos superan los ingresos.

### Épica D — Deudas
**REQ-D1** — Lista en el orden de la estrategia, con avance, cuota, interés, fecha estimada de pago y botón "Registrar abono"; sección de pagadas y de ahorros fijos.

### Épica E — Plan
**REQ-E1 · Proyección** — Simulación mensual desde el mes siguiente, hasta 120 meses: intereses, gastos de vida, ahorros fijos y cuotas mínimas; el sobrante va al mini fondo, luego a deudas según la estrategia, luego al fondo completo y luego a inversión.
**REQ-E2 · Fechas clave** — Mini fondo listo, cada deuda pagada, libre de deudas y fondo completo.
**REQ-E3 · Comparación** — Fecha libre de deudas solo con mínimos contra con el plan ("nunca" si hay deudas sin cuota).
**REQ-E4 · Gráfica y tabla** — Deuda total y fondo + inversión por mes (hasta 60 meses en la gráfica) y tabla completa plegable.

### Épica F — Datos
**REQ-F1 · Guardado** — En la página pública los datos se guardan en el navegador. En la versión dentro de Claude, en la base privada del artefacto (solo el dueño lee y escribe).
**REQ-F2 · Copia de seguridad** — Descargar todos los datos en un archivo JSON y cargarlo en otro navegador (también desde la pantalla de bienvenida). Cargar reemplaza los datos y pide un segundo toque.
**REQ-F3 · Archivo inválido** — CUANDO el archivo no es una copia de Mi Bola de Nieve, ENTONCES DEBE decirlo y no cambiar nada.

### Épica G — Sincronización entre dispositivos (propuesta)
**REQ-G1** — CUANDO el dueño anota algo en un dispositivo, ENTONCES DEBE verlo en los demás sin copias manuales (al abrir la página, al volver a ella y cada 30 s mientras está abierta).
**REQ-G2** — Solo el dueño entra: inicio de sesión con código a su correo (Cloudflare Access) y la API rechaza cualquier petición sin una sesión válida de ese correo.
**REQ-G3** — CUANDO no hay conexión, ENTONCES la página DEBE seguir funcionando con lo último guardado y avisar que hay cambios sin sincronizar.
**REQ-G4** — Los datos actuales se migran cargando una copia de seguridad (REQ-F2).

## 4. Requisitos no funcionales
- **RNF-1** Mobile-first: usable a 375 px, barra de pestañas abajo, sin desplazamiento horizontal.
- **RNF-2** Español y pesos colombianos (`es-CO`, sin decimales).
- **RNF-3** Tema claro y oscuro según el sistema.
- **RNF-4** Página sin compilación; solo fuentes de Google como recurso externo.
- **RNF-5** `noindex`: la página no aparece en buscadores.
- **RNF-6** Ningún dato personal en el repositorio (P2).

## 5. Fuera de alcance
Conexión con bancos, varios usuarios, recordatorios por notificación, rendimientos de la inversión.
