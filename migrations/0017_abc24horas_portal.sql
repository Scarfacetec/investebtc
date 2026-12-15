-- A second editorial portal in the same D1 database. Existing content remains
-- in the default InvesteBTC scope.
ALTER TABLE posts ADD COLUMN portal TEXT NOT NULL DEFAULT 'investebtc';
ALTER TABLE categories ADD COLUMN portal TEXT NOT NULL DEFAULT 'investebtc';
ALTER TABLE pages ADD COLUMN portal TEXT NOT NULL DEFAULT 'investebtc';
ALTER TABLE users ADD COLUMN portal_access TEXT NOT NULL DEFAULT 'investebtc';

CREATE TABLE IF NOT EXISTS portal_tags (
  id TEXT PRIMARY KEY,
  portal TEXT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(portal, slug)
);
CREATE TABLE IF NOT EXISTS post_portal_tags (
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  tag_id TEXT NOT NULL REFERENCES portal_tags(id) ON DELETE CASCADE,
  PRIMARY KEY(post_id, tag_id)
);
CREATE INDEX IF NOT EXISTS posts_portal_published_idx ON posts(portal, status, published_at DESC);
CREATE INDEX IF NOT EXISTS categories_portal_order_idx ON categories(portal, active, sort_order);
CREATE INDEX IF NOT EXISTS portal_tags_portal_slug_idx ON portal_tags(portal, slug);

INSERT OR IGNORE INTO categories (id,name,slug,sort_order,active,home_count,show_on_home,portal,created_at)
VALUES
  ('abc24-ultimas','Últimas Notícias','abc24-ultimas',1,1,8,1,'abc24horas',datetime('now')),
  ('abc24-grande-abc','Grande ABC','grande-abc',2,1,6,1,'abc24horas',datetime('now')),
  ('abc24-politica','Política','abc24-politica',3,1,6,1,'abc24horas',datetime('now')),
  ('abc24-cidades','Cidades','abc24-cidades',4,1,6,1,'abc24horas',datetime('now')),
  ('abc24-seguranca','Segurança','abc24-seguranca',5,1,6,1,'abc24horas',datetime('now')),
  ('abc24-economia','Economia','abc24-economia',6,1,6,1,'abc24horas',datetime('now'));
