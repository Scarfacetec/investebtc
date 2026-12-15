-- Optional, Instagram-only creative for a news post.  The public article and
-- all other networks continue to use cover_url.
ALTER TABLE posts ADD COLUMN instagram_image_url TEXT;
