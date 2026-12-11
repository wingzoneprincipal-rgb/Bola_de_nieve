# Spec 001 · Mi Bola de Nieve — Diseño

## 1. Arquitectura
- **Hoy:** un solo archivo `index.html` (HTML + CSS + JS sin librerías) publicado con GitHub Pages en `https://wingzoneprincipal-rgb.github.io/bola_de_nieve/`. `.nojekyll` evita que GitHub lo procese.
- **Copia dentro de Claude:** el mismo código como artefacto, guardando en su base privada (`claude.use("db")`, reglas: solo el dueño lee y escribe).
- **Cloudflare (REQ-G):** `https://bola-de-nieve.pages.dev`. Un solo programa (`_worker.js`, modo avanzado de Pages) sirve `index.html` y la API sobre la base D1 `bola-de-nieve`. Cloudflare Access protege todo el dominio con código por correo.

## 2. Estructura del repositorio
```
index.html          la app completa
.nojekyll
README.md
.claude/agents/     ayudantes explorador y programador
specs/              esta spec
functions/api/      API de sincronización (REQ-G)
migraciones/        tabla de D1
herramientas/       construir.mjs (arma dist/_worker.js) y desplegar.sh
pruebas/            pruebas de la API (npm test)
wrangler.toml       proyecto y enlace a D1
dist/               generado al desplegar, no se sube a git
```

## 3. Modelo de datos
Cuatro colecciones de documentos JSON; cada documento tiene `id`.

| Colección | Documento | Campos |
|---|---|---|
| `ajustes` | `perfil` (único) | `ingresos[{id,nombre,monto,dias[]}]`, `gastosVida[{id,nombre,monto}]`, `fondo{mini,meses,objetivo,saldo}`, `inversion{saldo}`, `estrategia` (`bola`/`avalancha`) |
| `deudas` | uno por deuda | `nombre, saldo, saldoInicial, cuota, frecuencia, dias[], interes, notas` |
| `ahorros` | uno por ahorro fijo | `nombre, cuota, frecuencia, dias[], meta, acumulado, notas` |
| `movimientos` | uno por movimiento | `tipo` (`gasto/ingreso/abono/ahorro/fondo/inversion`), `monto, fecha (AAAA-MM-DD), categoria, refId, nota, creado` |

Copia de seguridad: `{app:"bola-de-nieve", version:1, exportado, perfil, deudas, ahorros, movs}`.

## 4. Almacenamiento (`Store`)
Interfaz única para la vista: `set(col,id,data)` y `del(col,id)`; una escritura a la vez por documento.
- **local:** `localStorage["bola-de-nieve-v1"]`.
- **artefacto:** `onSnapshot` de cada colección (movimientos por fecha descendente, máx. 600).
- **nube (REQ-G):** ver §6.

## 5. Motor del plan
- `mensual(item)`: quincenal = cuota × 2, mensual = cuota, ninguna = 0.
- `ordenar(deudas, estrategia)`: REQ-A6.
- `simular(perfil, deudas, ahorros, {soloMinimos})`: REQ-E1; devuelve meses, fecha de pago por deuda, libre de deudas, mini fondo y fondo completo, y si hubo déficit.
- `fase(perfil)`: paso actual (REQ-C1).
- `proximoIngreso(perfil)`: ventana entre el siguiente ingreso y el que sigue; gastos de vida proporcionales al peso del ingreso (REQ-C2).
- `aplicar(mov, ±1)`: efecto de un movimiento sobre saldos; borrar usa −1 (P5).

## 6. Sincronización con Cloudflare (REQ-G)
- **D1:** tabla `docs(col TEXT, id TEXT, data TEXT, actualizado INTEGER, PRIMARY KEY(col,id))`.
- **API** (`functions/api/[[ruta]].js`):
  - `GET /api/todo?desde=<ms>` → documentos cambiados desde esa marca (incluye borrados como `data:null`).
  - `PUT /api/doc/<col>/<id>` con el JSON → guarda y devuelve `actualizado`.
  - `DELETE /api/doc/<col>/<id>` → marca como borrado.
  - Solo colecciones `ajustes`, `deudas`, `ahorros`, `movimientos`; tamaño máximo 64 KB por documento.
- **Seguridad:** Access con política "correo del dueño". Además, cada petición verifica el JWT `Cf-Access-Jwt-Assertion` (firma con las llaves del equipo, `aud` del proyecto y correo permitido en la variable `CORREO_DUENO`). Sin JWT válido → 403.
- **Cliente:** modo `nube` del `Store`: lee todo al abrir, consulta cambios al volver a la página y cada 30 s, escribe al instante y guarda una copia en `localStorage` para trabajar sin conexión; reintenta lo pendiente al reconectar (REQ-G3). Gana la última escritura.
- **Despliegue:** `herramientas/desplegar.sh`: pruebas → `construir.mjs` mete el HTML y la API en `dist/_worker.js` → esbuild lo junta en un archivo → se sube con la API de Pages (`manifest={}`, sin archivos sueltos). *Cambio del 2026-12-11:* `wrangler pages deploy` falla desde el entorno de Claude Code porque la subida de archivos usa un token temporal que el proxy reemplaza; con todo en `_worker.js` no hay archivos que subir.
- **Configuración en Cloudflare:** base `bola-de-nieve` (id en `wrangler.toml`) enlazada como `DB` en producción. Variables `EQUIPO`, `AUD` y `CORREO_DUENO` (secreta) puestas el 2026-12-11; si faltan, la API responde 403 y la página trabaja solo en el navegador.
- **Access:** equipo `winter-paper-baa6`, aplicación "Mi Bola de Nieve" para `bola-de-nieve.pages.dev` y `*.bola-de-nieve.pages.dev`, inicio de sesión solo con código por correo, sesión de 30 días, política "Solo el dueño".
- **Rutas:** `/` página, `/api/…` API, cualquier otra ruta redirige a `/`. Cabeceras `noindex`, `nosniff` y `same-origin` en todo.

## 7. Interfaz
Pestañas: Inicio, Deudas, Registrar (+), Plan, Ajustes. Tipografías Bricolage Grotesque e Inter; colores como variables con versión oscura.
