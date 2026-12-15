-- Preserve editorial SEO titles. Only fill missing or blank values with the
-- article headline, which is the portal's safe canonical fallback.
UPDATE posts
SET seo_title = title
WHERE seo_title IS NULL OR trim(seo_title) = '';
