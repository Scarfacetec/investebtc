ALTER TABLE pages ADD COLUMN placement TEXT NOT NULL DEFAULT 'footer' CHECK(placement IN ('footer','fixed'));
ALTER TABLE pages ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;
UPDATE pages SET placement='footer', sort_order=CASE slug WHEN 'sobre' THEN 1 WHEN 'publicidade' THEN 2 WHEN 'expediente' THEN 3 WHEN 'privacidade' THEN 4 WHEN 'cookies' THEN 5 WHEN 'termos' THEN 6 ELSE 99 END;
INSERT OR IGNORE INTO pages (id,slug,title,content,placement,sort_order,updated_at) VALUES
('page-guia-bitcoin','guia-bitcoin','Guia de Bitcoin','<p>Conteúdo em breve.</p>','fixed',1,datetime('now')),
('page-calendario','calendario-economico','Calendário Econômico','<p>Conteúdo em breve.</p>','fixed',2,datetime('now')),
('page-sobre-cripto','sobre-criptomoedas','Sobre Criptomoedas','<p>Conteúdo em breve.</p>','fixed',3,datetime('now'));
