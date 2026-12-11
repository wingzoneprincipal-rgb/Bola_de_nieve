# Spec 001 · Mi Bola de Nieve — Tareas

Reglas (P1, P6):
- Hacer las tareas **en orden**. Cada una cita sus requisitos y queda lista solo si cumple su "Hecho cuando".
- Marcar `[x]` al terminar y hacer commit `T-XX: descripción`.
- 🧑 = paso que hace el dueño. Claude Code escribe la guía en `docs/` y espera.

## Fase 0 · Organizador (hecho)

- [x] **T-01 Página base** — pestañas, tema claro/oscuro, formato COP. (RNF-1 a RNF-5)
- [x] **T-02 Ajustes** — ingresos, gastos de vida, deudas, ahorros fijos, fondo, estrategia. (REQ-A1 a A6)
- [x] **T-03 Registrar y borrar movimientos** — con efecto y reversión sobre saldos. (REQ-B1, B2)
- [x] **T-04 Motor del plan** — simulación, fases, próximo ingreso. (REQ-C1, C2, E1)
- [x] **T-05 Vistas Inicio, Deudas y Plan** — con avisos, gráfica y tabla. (REQ-C3 a C5, D1, E2 a E4)
- [x] **T-06 Guardado y copia de seguridad** — local, artefacto, descargar y cargar copia. (REQ-F1 a F3)
- [x] **T-07 Publicación en GitHub Pages** — `index.html`, `.nojekyll`, README.
- [ ] **T-08 🧑 Activar GitHub Pages** — Settings → Pages → Branch `main` / root → Save.
  *Hecho cuando:* el dueño abre la dirección desde el celular.
- [ ] **T-09 🧑 Completar datos** — gastos de vida y confirmaciones pendientes (administración, ahorros ya aportados, fondo de empleados). Se cargan en la app o en una copia de seguridad, **nunca en el repositorio** (P2).
- [ ] **T-10 Pruebas del motor** — separar `simular`, `ordenar`, `fase`, `proximoIngreso` y `aplicar` en un bloque que Node pueda probar, con casos: bola de nieve contra avalancha, deuda con interés, ahorro que llega a su meta, déficit, abono que deja la deuda en 0 y borrar que revierte. (P5, P6)
  *Hecho cuando:* `node --test` pasa y la página se ve igual.

## Fase 1 · Sincronización con Cloudflare (REQ-G)

- [x] **T-11 🧑 Token de Cloudflare** — guía `docs/01-token-cloudflare.md`, paso a paso con capturas de los nombres de los botones: token personalizado con Cloudflare Pages Edit, D1 Edit, Access: Apps and Policies Edit, Access: Organizations… Read y Account Settings Read. El dueño lo pega en el formulario seguro del entorno de Claude Code (nunca en el chat). (P2)
  *Hecho cuando:* Claude Code lista las cuentas de Cloudflare con el token.
- [x] **T-12 API y base D1** — `functions/api/[[ruta]].js`, `wrangler.toml`, crear la base y la tabla (diseño §6), verificación del JWT de Access y pruebas con peticiones sin JWT, con JWT de otro correo y válidas. (REQ-G1, G2)
- [x] **T-13 Modo nube en la página** — `Store` modo `nube` con copia local y reintentos; indicador "Sincronizado / Sin conexión / Cambios pendientes". (REQ-G1, G3)
- [ ] **T-14 🧑 Proteger con Access** — el dueño activa Zero Trust (guía `docs/02-activar-access.md`) y confirma el correo permitido; Claude Code crea la aplicación de Access para `bola-de-nieve.pages.dev` y `*.bola-de-nieve.pages.dev` con la política de ese correo y pone `EQUIPO`, `AUD` y `CORREO_DUENO` en el proyecto. (REQ-G2)
  *Hecho cuando:* abrir la página en una ventana privada pide el código del correo. — Configurado el 2026-12-11; falta la prueba del dueño.
- [ ] **T-15 Despliegue y migración** — primer despliegue hecho (2026-12-11, `herramientas/desplegar.sh`); falta que el dueño cargue su copia de seguridad (REQ-G4) y actualizar README y diseño.
  *Hecho cuando:* el dueño anota un gasto en el celular y lo ve en el computador sin hacer nada más.

## Correcciones

- [x] **C-01 Agregar deuda en Ajustes no se guardaba** (2026-12-11) — al guardar, el perfil redibujaba la pantalla antes de leer las filas nuevas de deudas y ahorros, que se perdían (en todos los modos). Ahora se lee todo el formulario antes de guardar. (REQ-A3, A4, G1)
  *Prueba:* `pruebas/navegador/agregar-deuda.cjs` (local y nube).
- [x] **C-02 Ingresos de prima y subsidio** (2026-12-11) — el tipo de ingreso ahora ofrece "Pago de prima" y "Pago de subsidio" además de "Ingreso extra". (REQ-B1)
- [x] **C-03 Gastos del colegio** (2026-12-11) — la categoría de gasto ofrece "Pensión del colegio", "Matrícula del colegio" y "Útiles escolares". (REQ-B1)
