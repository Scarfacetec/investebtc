-- Public read models: keep the most selective equality filters before dates.
CREATE INDEX IF NOT EXISTS posts_live_category_idx ON posts(category_id, status, published_at DESC);
CREATE INDEX IF NOT EXISTS posts_live_city_idx ON posts(city_id, status, published_at DESC);
CREATE INDEX IF NOT EXISTS posts_featured_live_idx ON posts(status, featured_position, published_at DESC);
CREATE INDEX IF NOT EXISTS posts_updated_idx ON posts(updated_at DESC);
CREATE INDEX IF NOT EXISTS banners_live_slot_idx ON banners(status, position, starts_at, ends_at, sort_order);
CREATE INDEX IF NOT EXISTS banners_live_idx ON banners(status, starts_at, ends_at, sort_order);
CREATE INDEX IF NOT EXISTS pages_placement_order_idx ON pages(placement, sort_order, title);
CREATE INDEX IF NOT EXISTS social_links_enabled_order_idx ON social_links(enabled, sort_order);
CREATE INDEX IF NOT EXISTS newsletter_subscribers_active_idx ON newsletter_subscribers(unsubscribed, created_at DESC);
CREATE INDEX IF NOT EXISTS contact_messages_unread_idx ON contact_messages(read, created_at DESC);

-- One row per article/day replaces an ever-growing per-view read path.
CREATE TABLE IF NOT EXISTS post_view_daily (
  day TEXT NOT NULL,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  views INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, post_id)
);
CREATE INDEX IF NOT EXISTS post_view_daily_rank_idx ON post_view_daily(day, views DESC, post_id);

-- Keep historical rankings when the application starts writing aggregates.
INSERT INTO post_view_daily(day, post_id, views)
SELECT substr(created_at, 1, 10), post_id, COUNT(*)
FROM post_views
WHERE NOT EXISTS (SELECT 1 FROM post_view_daily LIMIT 1)
GROUP BY substr(created_at, 1, 10), post_id
ON CONFLICT(day, post_id) DO UPDATE SET views = excluded.views;

-- Tokenized search avoids full-table LIKE scans on title/excerpt/subtitle.
CREATE VIRTUAL TABLE IF NOT EXISTS posts_search USING fts5(
  post_id UNINDEXED,
  title,
  excerpt,
  subtitle,
  tokenize = 'unicode61 remove_diacritics 2'
);
INSERT INTO posts_search(post_id, title, excerpt, subtitle)
SELECT id, title, COALESCE(excerpt, ''), COALESCE(subtitle, '')
FROM posts
WHERE NOT EXISTS (SELECT 1 FROM posts_search LIMIT 1);
