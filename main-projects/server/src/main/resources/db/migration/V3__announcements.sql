CREATE TABLE IF NOT EXISTS announcements (
    id BIGSERIAL PRIMARY KEY,
    guild_id VARCHAR(50) NOT NULL,
    channel_id VARCHAR(50) NOT NULL,
    message_id VARCHAR(50) NOT NULL,
    sent_by VARCHAR(50) NOT NULL,
    sent_by_name VARCHAR(100) NULL,
    sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_announcements_guild_sent_at
    ON announcements (guild_id, sent_at DESC);
