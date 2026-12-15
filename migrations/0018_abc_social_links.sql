CREATE TABLE IF NOT EXISTS abc_social_links (
  platform TEXT PRIMARY KEY,
  url TEXT NOT NULL DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
INSERT OR IGNORE INTO abc_social_links(platform,url,enabled,sort_order,updated_at) VALUES
 ('instagram','https://www.instagram.com/grandeabc24_horas/',1,1,datetime('now')),
 ('facebook','',0,2,datetime('now')),('x','',0,3,datetime('now')),
 ('youtube','',0,4,datetime('now')),('linkedin','',0,5,datetime('now')),('tiktok','',0,6,datetime('now'));
