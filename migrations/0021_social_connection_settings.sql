CREATE TABLE IF NOT EXISTS social_connection_settings (
  platform TEXT PRIMARY KEY CHECK(platform IN ('facebook','instagram')),
  account_id TEXT NOT NULL,
  token_ciphertext TEXT,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)),
  display_name TEXT,
  updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
