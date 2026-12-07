# Notas para Claude

Organizador de finanzas personales "Mi Bola de Nieve". El dueño no programa y habla español: explicar en pasos cortos, con enlaces directos y sin tecnicismos. Nunca pedir tokens por el chat.

## Cómo se trabaja: Spec Driven Development
1. Antes de cualquier trabajo, leer `specs/constitucion.md`.
2. Leer en orden `specs/001-organizador/requisitos.md` → `diseno.md` → `tareas.md`.
3. Tomar la siguiente tarea sin marcar, implementarla, probarla según su "Hecho cuando", marcarla `[x]` y hacer commit `T-XX: …`.
4. Si algo no está en la spec o la contradice: parar, proponer el cambio en la spec y esperar aprobación del dueño.
5. Las tareas 🧑 las hace el dueño: escribir la guía en `docs/` y esperar su confirmación.

**El repositorio es público:** nunca subir datos financieros del dueño ni copias de seguridad.

Ayudantes en `.claude/agents/`: **explorador** (solo lee) y **programador** (cambios acotados con prueba).
