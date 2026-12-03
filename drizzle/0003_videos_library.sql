CREATE TABLE videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pharmacy_id INTEGER NOT NULL REFERENCES pharmacies(id),
  module_id TEXT,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL,
  added_by INTEGER NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL
);
