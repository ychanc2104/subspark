-- Restrict creator_posts to native articles only.
-- Embedded TikTok/YouTube/Instagram posts (the "creator-linked embed" idea)
-- looked indistinguishable from scraped content, so the MVP drops them.
-- Native articles can still link out via plain markdown/text inside `body`.

DELETE FROM creator_posts WHERE platform IS DISTINCT FROM 'native';

ALTER TABLE creator_posts
    DROP COLUMN IF EXISTS platform,
    DROP COLUMN IF EXISTS video_id,
    DROP COLUMN IF EXISTS original_url;
