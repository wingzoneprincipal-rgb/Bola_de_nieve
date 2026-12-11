-- Una fila por documento de la app. data = JSON del documento, o NULL si se borró.
CREATE TABLE IF NOT EXISTS docs (
  col TEXT NOT NULL,
  id TEXT NOT NULL,
  data TEXT,
  actualizado INTEGER NOT NULL,
  PRIMARY KEY (col, id)
);
CREATE INDEX IF NOT EXISTS docs_actualizado ON docs (actualizado);
