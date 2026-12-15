CREATE TABLE IF NOT EXISTS social_publications (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK(platform IN ('facebook', 'instagram', 'x')),
  status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued', 'published', 'failed', 'configuration_required')),
  external_id TEXT,
  error_message TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(post_id, platform)
);
CREATE INDEX IF NOT EXISTS social_publications_due_idx ON social_publications(status, updated_at, post_id);

