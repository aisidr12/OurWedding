-- Confirmaciones de asistencia: una por familia o pareja
CREATE TABLE rsvps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attending INTEGER NOT NULL,              -- 1 = vienen, 0 = no vienen
  bus_out INTEGER NOT NULL DEFAULT 0,      -- autobús de ida para todo el grupo
  bus_back INTEGER NOT NULL DEFAULT 0,     -- autobús de vuelta para todo el grupo
  comment TEXT,
  source TEXT NOT NULL DEFAULT 'web',      -- web | phone (añadida por los novios)
  edit_token TEXT NOT NULL UNIQUE,         -- permite al invitado corregir su respuesta
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Cada persona del grupo, con su dieta
CREATE TABLE rsvp_guests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rsvp_id INTEGER NOT NULL REFERENCES rsvps(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_child INTEGER NOT NULL DEFAULT 0,
  diet TEXT,                               -- etiquetas separadas por comas
  diet_other TEXT,
  sort INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_rsvp_guests_rsvp ON rsvp_guests(rsvp_id);
