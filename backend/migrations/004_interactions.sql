-- User interactions: likes and saves on creator_posts.
-- Runs after 003_seed.sql. Counters on creator_posts stay in sync via triggers.

-- ---------------------------------------------------------------------------
-- user_likes — one row per (user, post) like
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_likes (
    user_id    UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    post_id    UUID NOT NULL REFERENCES creator_posts(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, post_id)
);
CREATE INDEX IF NOT EXISTS idx_user_likes_post ON user_likes(post_id);
CREATE INDEX IF NOT EXISTS idx_user_likes_user_created
    ON user_likes(user_id, created_at DESC);


-- ---------------------------------------------------------------------------
-- user_saves — one row per (user, post) save/bookmark
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_saves (
    user_id    UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    post_id    UUID NOT NULL REFERENCES creator_posts(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, post_id)
);
CREATE INDEX IF NOT EXISTS idx_user_saves_post ON user_saves(post_id);
CREATE INDEX IF NOT EXISTS idx_user_saves_user_created
    ON user_saves(user_id, created_at DESC);


-- ---------------------------------------------------------------------------
-- Keep creator_posts.like_count / save_count denormalised counters in sync.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION _bump_post_like_count() RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE creator_posts SET like_count = like_count + 1 WHERE id = NEW.post_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE creator_posts SET like_count = GREATEST(like_count - 1, 0) WHERE id = OLD.post_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION _bump_post_save_count() RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE creator_posts SET save_count = save_count + 1 WHERE id = NEW.post_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE creator_posts SET save_count = GREATEST(save_count - 1, 0) WHERE id = OLD.post_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_user_likes_count ON user_likes;
CREATE TRIGGER trg_user_likes_count
    AFTER INSERT OR DELETE ON user_likes
    FOR EACH ROW EXECUTE FUNCTION _bump_post_like_count();

DROP TRIGGER IF EXISTS trg_user_saves_count ON user_saves;
CREATE TRIGGER trg_user_saves_count
    AFTER INSERT OR DELETE ON user_saves
    FOR EACH ROW EXECUTE FUNCTION _bump_post_save_count();
