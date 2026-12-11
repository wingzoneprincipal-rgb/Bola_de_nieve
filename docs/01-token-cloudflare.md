# Paso T-11 · Crear el token de Cloudflare

Este token le permite a Claude Code crear la página, la base de datos y la protección con tu correo en tu cuenta de Cloudflare. **Nunca lo pegues en el chat:** Claude te abre un formulario seguro.

Hazlo desde un computador si puedes.

1. Abre **https://dash.cloudflare.com/profile/api-tokens** con tu cuenta iniciada.
2. Toca **Create Token** (Crear token).
3. Baja hasta el final. En **Custom token** (Token personalizado) toca **Get started** (Comenzar).
4. **Token name:** `bola-de-nieve`
5. **Permissions:** agrega estas 5 filas (para cada fila nueva toca **+ Add more**):

   | 1ª lista | 2ª lista | 3ª lista |
   |---|---|---|
   | Account | Cloudflare Pages | Edit |
   | Account | D1 | Edit |
   | Account | Access: Apps and Policies | Edit |
   | Account | Access: Organizations, Identity Providers, and Groups | Read |
   | Account | Account Settings | Read |

6. **Account Resources:** deja **Include** y elige tu cuenta.
7. Toca **Continue to summary** y luego **Create Token**.
8. Toca **Copy** para copiar el texto largo que aparece.
9. Pégalo en el formulario seguro que te abre Claude ("Cloudflare API token (bola-de-nieve)") y guarda.

Listo: escríbele a Claude **"guardado"**.
