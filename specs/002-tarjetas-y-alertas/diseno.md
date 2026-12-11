# Spec 002 · Tarjetas de crédito y alertas — Diseño (propuesta)

## 1. Datos
Nueva colección `tarjetas` (una por tarjeta) con sus compras adentro, para que la sincronización (spec 001 §6) no cambie:
```
tarjetas/{id}
  nombre, diaCorte, diaPago, tasa, tipoTasa ("mv" | "ea"), cupo, comision (por avance)
  compras: [{ id, tipo ("compra" | "avance"), descripcion, valor, fecha, cuotas, sinInteres, cuotasPagadas, abonoCapital }]
```
Los pagos de tarjeta son `movimientos` con `tipo: "tarjeta"`, `refId` = id de la tarjeta y `detalle: [{c: compraId, n: cuotas, k: abono a capital}]`; borrar el movimiento resta ese detalle (P5).
El cálculo vive en el bloque `// <tarjetas-motor>` de `index.html` (objeto `TC`), que `pruebas/tarjetas.test.js` extrae y prueba. La API acepta la colección `tarjetas`.

## 2. Cálculo
- `tasaMensual(t)`: M.V. tal cual; E.A. → `(1+t)^(1/12) − 1`.
- `cuotaCompra(c, n)`: capital `valor/cuotas`; interés `saldo × tasaMensual`; saldo = `valor − capital × cuotasPagadas − abonoCapital`.
- `primerPago(fecha, diaCorte, diaPago)`: si `día(fecha) ≤ diaCorte` → pago del corte de ese mes; si no → del mes siguiente. El pago es el `diaPago` siguiente al corte.
- `comoDeuda(tarjeta)`: `{saldo, cuota: suma de cuotas del mes, frecuencia: "mensual", dias: [diaPago], interes: tasa mensual × 100}` → entra a `ordenar` y `simular` sin cambiarlos.
- `pagosProximos(hoy, 7)`: deudas, tarjetas y ahorros con día de pago en los próximos 7 días, menos los ya pagados ese mes.

## 3. Interfaz
- Pestaña **Deudas**: sección "Tarjetas" con cada tarjeta (total del mes, fechas, cupo) y botón "Ver compras".
- Las tarjetas se crean, editan y pagan en la misma sección de **Deudas** (no en Ajustes): cada tarjeta tiene "Agregar compra", "Registrar pago" (con el total del mes ya escrito) y "Editar tarjeta".
- **Inicio**: tarjeta "Pagos de los próximos 7 días" arriba del paso actual.

## 4. Avisos al celular (opción A, implementada)
- **Página:** Ajustes → "Avisos en este celular". Registra `sw.js` (solo muestra notificaciones, no guarda datos), pide permiso y crea la suscripción Web Push con la llave pública VAPID (`GET /api/push/clave`). La suscripción se guarda con `PUT /api/push`; `DELETE /api/push` la quita; `POST /api/push/probar` manda un aviso de prueba. Solo se aceptan servicios conocidos (Google/Android, Mozilla, Apple, Microsoft).
- **iPhone:** solo funciona con la app agregada a la pantalla de inicio desde Safari (iOS 16.4+). Por eso la página sirve `manifest.webmanifest` e íconos; esos tres archivos están en una aplicación de Access aparte con política *bypass* (no tienen datos), porque el celular los pide sin sesión.
- **Servidor de avisos:** Worker `bola-de-nieve-avisos` (`avisos/worker.js`) con *Cron Trigger* `0 12 * * *` (7 a. m. Bogotá). Lee D1, calcula con el mismo motor de la página (`TC.pagosDe`, copiado a `avisos/motor.js` por `herramientas/construir-avisos.mjs`) los pagos de hoy y mañana, y avisa "Hoy tienes N pagos…" sin montos ni nombres (RNF-8). Borra los celulares que el servicio reporta como inexistentes (404/410).
- **Cifrado:** `functions/lib/push.js` (RFC 8291 aes128gcm + VAPID RFC 8292) solo con WebCrypto; verificado contra la librería `http_ece` de Mozilla.
- **Llaves:** pública en `avisos/vapid-publica.txt` (no es secreta); privada solo como secreto `VAPID_PRIVADA` en Cloudflare (Pages y Worker), nunca en el repositorio.
- **Tabla D1:** `suscripciones(endpoint, p256dh, auth, dispositivo, creado)` (`migraciones/0002_suscripciones.sql`).
- **Publicar:** página con `herramientas/desplegar.sh`; servidor de avisos con `herramientas/desplegar-avisos.sh` (conserva el secreto).
