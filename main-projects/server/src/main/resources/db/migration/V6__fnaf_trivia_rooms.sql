-- Remove unused global trivia leaderboard table (leaderboard is now temporary per-room only)
DROP TABLE IF EXISTS trivia_scores;

CREATE TABLE IF NOT EXISTS trivia_rooms (
    code VARCHAR(8) PRIMARY KEY,
    guild_id VARCHAR(50) NOT NULL,
    host_user_id VARCHAR(50) NOT NULL,
    host_username VARCHAR(100) NOT NULL,
    visibility VARCHAR(16) NOT NULL DEFAULT 'PUBLIC_LOCAL',
    status VARCHAR(16) NOT NULL DEFAULT 'WAITING',
    max_players INT NOT NULL DEFAULT 10 CHECK (max_players BETWEEN 2 AND 10),
    time_per_question INT NOT NULL DEFAULT 20 CHECK (time_per_question BETWEEN 10 AND 60),
    category VARCHAR(32) NOT NULL DEFAULT 'all',
    difficulty VARCHAR(16) NOT NULL DEFAULT 'all',
    question_ids JSONB NOT NULL,
    current_question_index INT NOT NULL DEFAULT 0,
    question_started_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    finished_at TIMESTAMP NULL,
    expires_at TIMESTAMP NOT NULL
);

-- Globally enforce: 1 user can only host 1 active (WAITING/ACTIVE) room at a time across ALL servers & platforms
CREATE UNIQUE INDEX IF NOT EXISTS uq_trivia_rooms_active_host
    ON trivia_rooms (host_user_id)
    WHERE status IN ('WAITING', 'ACTIVE');

CREATE INDEX IF NOT EXISTS idx_trivia_rooms_lookup
    ON trivia_rooms (status, visibility, guild_id, expires_at);

CREATE TABLE IF NOT EXISTS trivia_room_players (
    id BIGSERIAL PRIMARY KEY,
    room_code VARCHAR(8) NOT NULL REFERENCES trivia_rooms(code) ON DELETE CASCADE,
    user_id VARCHAR(50) NOT NULL,
    username VARCHAR(100) NOT NULL,
    avatar VARCHAR(255) NULL,
    guild_id VARCHAR(50) NULL,
    score INT NOT NULL DEFAULT 0,
    correct_count INT NOT NULL DEFAULT 0,
    answered_count INT NOT NULL DEFAULT 0,
    current_streak INT NOT NULL DEFAULT 0,
    best_streak INT NOT NULL DEFAULT 0,
    last_answered_index INT NOT NULL DEFAULT -1,
    joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (room_code, user_id)
);

CREATE INDEX IF NOT EXISTS idx_trivia_room_players_rank
    ON trivia_room_players (room_code, score DESC, best_streak DESC);
