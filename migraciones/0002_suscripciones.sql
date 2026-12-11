-- Spec 002, REQ-I2: celulares que reciben avisos de pago.
CREATE TABLE IF NOT EXISTS suscripciones (
  endpoint TEXT PRIMARY KEY,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  dispositivo TEXT,
  creado INTEGER NOT NULL
);
