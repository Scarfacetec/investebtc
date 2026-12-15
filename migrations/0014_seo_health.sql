-- Results from the scheduled SEO link audit. A row is retained per article URL
-- so the admin can fix a specific source without re-crawling on every visit.
CREATE TABLE IF NOT EXISTS seo_link_audits (
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('internal', 'external', 'image')),
  http_status INTEGER,
  error_message TEXT,
  checked_at TEXT NOT NULL,
  PRIMARY KEY (post_id, url)
);

CREATE INDEX IF NOT EXISTS seo_link_audits_checked_idx
  ON seo_link_audits(checked_at DESC);
CREATE INDEX IF NOT EXISTS seo_link_audits_problem_idx
  ON seo_link_audits(http_status, checked_at DESC);
