// Service worker de Mi Bola de Nieve: solo muestra los avisos de pago (spec 002, REQ-I2). No guarda datos.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = {}; }
  e.waitUntil(self.registration.showNotification(d.titulo || "Mi Bola de Nieve", {
    body: d.texto || "Tienes pagos pendientes. Toca para verlos.",
    icon: "icono-192.png", badge: "icono-192.png", tag: "pagos", renotify: true,
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => {
    for (const c of l) if ("focus" in c) return c.focus();
    return self.clients.openWindow("./");
  }));
});
