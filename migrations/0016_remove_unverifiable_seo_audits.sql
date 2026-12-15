-- Remove historic false alarms: private runtime image/signature endpoints and
-- social networks intentionally reject automated probes. HTTP 429 is a rate
-- limit, not a broken source link.
DELETE FROM seo_link_audits
WHERE url LIKE 'https://investebtc.com.br/api/%'
   OR url LIKE 'https://www.instagram.com/%'
   OR url LIKE 'https://instagram.com/%'
   OR url LIKE 'https://www.facebook.com/%'
   OR url LIKE 'https://facebook.com/%'
   OR url LIKE 'https://x.com/%'
   OR url LIKE 'https://twitter.com/%'
   OR http_status = 429;
