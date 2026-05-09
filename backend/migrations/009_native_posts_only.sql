-- Restrict creator_posts to native articles only.
-- Embedded TikTok/YouTube/Instagram posts (the "creator-linked embed" idea)
-- looked indistinguishable from scraped content, so the MVP drops them.
-- Native articles can still link out via plain markdown/text inside `body`.

DO $$
BEGIN
    -- Guard legacy cleanup for environments where platform-based posts existed.
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'creator_posts'
          AND column_name = 'platform'
    ) THEN
        EXECUTE 'DELETE FROM creator_posts WHERE platform IS DISTINCT FROM ''native''';
    END IF;
END $$;

ALTER TABLE creator_posts
    DROP COLUMN IF EXISTS platform,
    DROP COLUMN IF EXISTS video_id,
    DROP COLUMN IF EXISTS original_url;
