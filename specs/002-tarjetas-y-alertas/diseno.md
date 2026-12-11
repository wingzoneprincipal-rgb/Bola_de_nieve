# Spec 002 · Tarjetas de crédito y alertas — Diseño (propuesta)

## 1. Datos
Nueva colección `tarjetas` (una por tarjeta) con sus compras adentro, para que la sincronización (spec 001 §6) no cambie:
```
tarjetas/{id}
  nombre, diaCorte, diaPago, tasa, tipoTasa ("mv" | "ea"), cupo
  compras: [{ id, descripcion, valor, fecha, cuotas, tasa?, tipoTasa?, cuotasPagadas, abonoCapital }]
```
`movimientos` gana `tarjetaId` en los pagos de tarjeta para poder revertirlos. La API acepta la colección `tarjetas`.

## 2. Cálculo
- `tasaMensual(t)`: M.V. tal cual; E.A. → `(1+t)^(1/12) − 1`.
- `cuotaCompra(c, n)`: capital `valor/cuotas`; interés `saldo × tasaMensual`; saldo = `valor − capital × cuotasPagadas − abonoCapital`.
- `primerPago(fecha, diaCorte, diaPago)`: si `día(fecha) ≤ diaCorte` → pago del corte de ese mes; si no → del mes siguiente. El pago es el `diaPago` siguiente al corte.
- `comoDeuda(tarjeta)`: `{saldo, cuota: suma de cuotas del mes, frecuencia: "mensual", dias: [diaPago], interes: tasa mensual × 100}` → entra a `ordenar` y `simular` sin cambiarlos.
- `pagosProximos(hoy, 7)`: deudas, tarjetas y ahorros con día de pago en los próximos 7 días, menos los ya pagados ese mes.

## 3. Interfaz
- Pestaña **Deudas**: sección "Tarjetas" con cada tarjeta (total del mes, fechas, cupo) y botón "Ver compras".
- **Ajustes → Tarjetas**: crear y editar tarjetas; dentro, agregar compras.
- **Registrar → Abono**: las tarjetas aparecen en la lista; el monto se llena solo con el total del mes.
- **Inicio**: tarjeta "Pagos de los próximos 7 días" arriba del paso actual.

## 4. Avisos fuera de la app (según la opción elegida)
- **A · Notificaciones:** la página registra un *service worker* y una suscripción Web Push (llaves VAPID; la privada como secreto de Cloudflare). Un Worker aparte con *Cron Trigger* diario (12:00 UTC = 7 a. m. Bogotá) lee D1, calcula los pagos del día y envía el aviso. Tabla nueva `suscripciones`.
- **B · Correo:** el mismo Worker con *Cron Trigger* envía el correo con Email Routing de Cloudflare (dirección de destino verificada). Requiere un dominio en Cloudflare: proponemos usar `aurabot.app` solo para enviar, sin tocar su correo de entrada; se confirma antes con el dueño.
- **C:** nada más que REQ-I1.
