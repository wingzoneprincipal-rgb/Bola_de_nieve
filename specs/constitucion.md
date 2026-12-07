# Constitución del proyecto

Principios no negociables de **Mi Bola de Nieve**. Toda spec, diseño, tarea y línea de código debe respetarlos. Si una decisión los contradice, se detiene el trabajo y se pregunta al dueño.

## P1. La spec manda
- Ningún código se escribe sin un requisito (`REQ-…`) que lo justifique y una tarea (`T-…`) que lo pida.
- Si al implementar aparece algo que la spec no cubre, **primero se actualiza la spec** (requisitos → diseño → tareas) y después se programa.
- Cada commit referencia la tarea: `T-12: guardar en la nube`.

## P2. Los datos del dueño son privados
- El repositorio es **público**: nunca se suben montos, deudas, nombres de acreedores, ingresos ni copias de seguridad.
- Si los datos salen del navegador (sincronización), solo el dueño puede leerlos: acceso protegido por inicio de sesión y verificado también en el servidor.
- Tokens y claves viven en el entorno de Claude Code o en Cloudflare, nunca en el código ni en el chat.

## P3. Cuidar los centavos
- Solo servicios con plan gratis suficiente (GitHub Pages, Cloudflare Pages/D1/Access gratis). Cualquier costo fijo requiere aprobación del dueño.

## P4. Simple y sin instalación
- Una sola página HTML sin paso de compilación. El dueño no instala nada.
- Español, pesos colombianos, pensado primero para el celular.

## P5. El dinero se calcula bien
- Montos en pesos enteros. Un abono baja el saldo una sola vez; borrar un movimiento revierte exactamente su efecto.
- Las proyecciones son estimaciones y se presentan como tales.

## P6. Probado antes de "listo"
- Una tarea está terminada solo cuando cumple su "Hecho cuando" y tiene prueba (automática cuando aplique, o pasos manuales escritos).
