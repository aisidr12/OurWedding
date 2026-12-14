-- Cuándo sonó por última vez una canción que los invitados vuelven a pedir
ALTER TABLE songs ADD COLUMN last_played_at TEXT;
