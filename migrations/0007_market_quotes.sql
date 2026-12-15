CREATE TABLE IF NOT EXISTS market_quotes (
  symbol TEXT PRIMARY KEY,
  value REAL NOT NULL,
  change REAL,
  currency TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
