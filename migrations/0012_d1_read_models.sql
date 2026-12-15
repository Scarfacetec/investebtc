-- Query paths used by the public home page, archive pages and navigation.
CREATE INDEX IF NOT EXISTS posts_live_published_idx ON posts(status, published_at DESC);
CREATE INDEX IF NOT EXISTS categories_home_navigation_idx ON categories(active, show_on_home, sort_order);
CREATE INDEX IF NOT EXISTS cities_navigation_idx ON cities(active, sort_order);
CREATE INDEX IF NOT EXISTS partners_footer_idx ON partners(enabled, sort_order, name);

-- Daily ranking snapshots avoid re-aggregating every view counter for every visitor.
CREATE TABLE IF NOT EXISTS post_read_rankings_daily (
  ranking_day TEXT NOT NULL,
  window_days INTEGER NOT NULL CHECK(window_days IN (1, 7, 30)),
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  views INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (ranking_day, window_days, post_id)
);
CREATE INDEX IF NOT EXISTS post_read_rankings_lookup_idx
  ON post_read_rankings_daily(ranking_day, window_days, views DESC, post_id);

CREATE TABLE IF NOT EXISTS post_read_ranking_runs (
  ranking_day TEXT NOT NULL,
  window_days INTEGER NOT NULL CHECK(window_days IN (1, 7, 30)),
  calculated_at TEXT NOT NULL,
  PRIMARY KEY (ranking_day, window_days)
);

-- Seed the first snapshots with the last fully completed UTC day(s). The hourly
-- Worker refreshes subsequent snapshots once per day without reading post_views.
INSERT OR IGNORE INTO post_read_rankings_daily(ranking_day, window_days, post_id, views)
SELECT date('now'), 1, p.id, SUM(v.views)
FROM post_view_daily v JOIN posts p ON p.id=v.post_id
WHERE v.day>=date('now','-1 day') AND v.day<date('now')
  AND p.status IN ('published','scheduled') AND p.published_at<=datetime('now')
GROUP BY p.id
ORDER BY views DESC
LIMIT 20;

INSERT OR IGNORE INTO post_read_ranking_runs(ranking_day, window_days, calculated_at)
VALUES (date('now'), 1, datetime('now'));
