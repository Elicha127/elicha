-- Base D1 : exécutée une seule fois (et sans risque si relancée).
CREATE TABLE IF NOT EXISTS events (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  t       INTEGER NOT NULL,          -- horodatage (ms)
  v       TEXT    NOT NULL,          -- visiteur : IP hachée avec un sel secret
  type    TEXT    NOT NULL,
  path    TEXT, ref TEXT, lang TEXT, w INTEGER, meta TEXT, dev TEXT,
  country TEXT, cc TEXT, city TEXT, lat REAL, lon REAL
);
CREATE INDEX IF NOT EXISTS events_t ON events (t);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  t  INTEGER NOT NULL,
  n  TEXT, e TEXT, ty TEXT, b TEXT, m TEXT, mail TEXT
);

-- Limites de débit (contact, chat, tentatives de connexion admin).
CREATE TABLE IF NOT EXISTS rate (k TEXT NOT NULL, t INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS rate_k_t ON rate (k, t);
