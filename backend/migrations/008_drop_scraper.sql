-- Remove scraper-era tables and columns.
-- The MVP does not ship a scraper; if scraping is revisited later, introduce
-- a fresh `scraped_posts` table rather than reviving this schema.

DROP TABLE IF EXISTS contents CASCADE;
DROP TABLE IF EXISTS pending_creators CASCADE;

ALTER TABLE creators
    DROP COLUMN IF EXISTS tiktok_url,
    DROP COLUMN IF EXISTS ig_url;
