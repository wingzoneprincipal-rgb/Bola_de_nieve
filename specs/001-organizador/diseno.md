# Spec 001 · Mi Bola de Nieve — Diseño

## 1. Arquitectura
- **Hoy:** un solo archivo `index.html` (HTML + CSS + JS sin librerías) publicado con GitHub Pages en `https://wingzoneprincipal-rgb.github.io/bola_de_nieve/`. `.nojekyll` evita que GitHub lo procese.
- **Copia dentro de Claude:** el mismo código como artefacto, guardando en su base privada (`claude.use("db")`, reglas: solo el dueño lee y escribe).
- **Propuesta (REQ-G):** Cloudflare Pages sirve el mismo `index.html` y la carpeta `functions/` (Pages Functions) expone una API sobre una base D1. Cloudflare Access protege todo el dominio con código por correo.

## 2. Estructura del repositorio
```
index.html          la app completa
.nojekyll
README.md
.claude/agents/     ayudantes explorador y programador
specs/              esta spec
functions/api/      (REQ-G) API de sincronización
wrangler.toml       (REQ-G) nombre del proyecto y enlace a D1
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
- **Despliegue:** Claude Code usa `wrangler` con el token guardado en el entorno (nunca en el chat ni en el repositorio).

## 7. Interfaz
Pestañas: Inicio, Deudas, Registrar (+), Plan, Ajustes. Tipografías Bricolage Grotesque e Inter; colores como variables con versión oscura.
