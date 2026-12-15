CREATE TABLE IF NOT EXISTS social_publication_locks (
  publication_id TEXT PRIMARY KEY REFERENCES social_publications(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
