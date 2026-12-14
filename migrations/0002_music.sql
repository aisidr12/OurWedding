-- Sugerencias de canciones de los invitados
CREATE TABLE songs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  artist TEXT,
  artwork_url TEXT,
  link_url TEXT,
  source TEXT NOT NULL DEFAULT 'manual', -- itunes | youtube | spotify | soundcloud | link | manual
  dedupe_key TEXT NOT NULL UNIQUE,
  requested_by TEXT,
  votes INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | played | hidden
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  played_at TEXT
);

-- Lista de los novios: imprescindibles por momento y canciones que no poner
CREATE TABLE playlist (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL DEFAULT 'must', -- must | avoid
  moment TEXT,
  title TEXT NOT NULL,
  artist TEXT,
  link_url TEXT,
  sort INTEGER NOT NULL DEFAULT 0
);
