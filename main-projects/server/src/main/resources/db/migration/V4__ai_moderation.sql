CREATE TABLE IF NOT EXISTS ai_moderation_configs (
    guild_id VARCHAR(50) PRIMARY KEY,
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    alert_channel_id VARCHAR(50) NULL,
    alert_role_id VARCHAR(50) NULL,
    guidelines TEXT NULL,
    safe_examples TEXT NULL,
    suspicious_examples TEXT NULL,
    watched_keywords TEXT NULL,
    categories TEXT NOT NULL DEFAULT 'child_safety,harassment,self_harm,scam,toxic',
    sensitivity VARCHAR(16) NOT NULL DEFAULT 'medium',
    default_action VARCHAR(20) NOT NULL DEFAULT 'alert_only',
    monitor_channels TEXT NULL,
    ignore_channels TEXT NULL,
    ignore_roles TEXT NULL,
    include_snippet BOOLEAN NOT NULL DEFAULT FALSE,
    daily_quota INT NOT NULL DEFAULT 300,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ai_moderation_alerts (
    id BIGSERIAL PRIMARY KEY,
    guild_id VARCHAR(50) NOT NULL,
    channel_id VARCHAR(50) NOT NULL,
    message_id VARCHAR(50) NOT NULL,
    message_url TEXT NULL,
    target_user_id VARCHAR(50) NOT NULL,
    target_username VARCHAR(100) NULL,
    other_user_id VARCHAR(50) NULL,
    other_username VARCHAR(100) NULL,
    risk_level VARCHAR(20) NOT NULL DEFAULT 'EARLY_WARNING',
    category VARCHAR(50) NOT NULL DEFAULT 'general',
    confidence INT NOT NULL DEFAULT 0,
    summary TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    previous_alert_id BIGINT NULL,
    resolved_by VARCHAR(50) NULL,
    resolved_by_name VARCHAR(100) NULL,
    resolved_at TIMESTAMP NULL,
    alert_message_id VARCHAR(50) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ai_mod_alerts_guild_created
    ON ai_moderation_alerts (guild_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ai_mod_alerts_guild_target
    ON ai_moderation_alerts (guild_id, target_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS ai_moderation_alert_logs (
    id BIGSERIAL PRIMARY KEY,
    alert_id BIGINT NOT NULL REFERENCES ai_moderation_alerts(id) ON DELETE CASCADE,
    action VARCHAR(20) NOT NULL,
    actor_id VARCHAR(50) NOT NULL,
    actor_name VARCHAR(100) NULL,
    note TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ai_mod_alert_logs_alert
    ON ai_moderation_alert_logs (alert_id, created_at ASC);
