-- Skema awal, digenerate berdasarkan definisi entity JPA yang ada.
-- Mulai dari sini, SEMUA perubahan skema harus lewat file migration baru (V2__..., V3__...),
-- bukan lewat ddl-auto=update.
--
-- CATATAN (masih tahap development): tabel article & admin_staff di bagian
-- bawah file ini SENGAJA di-merge langsung ke V1, BUKAN lewat V2 terpisah -
-- permintaan eksplisit supaya migration tetap 1 file selama masih development
-- (belum ada data penting yang perlu dijaga). Begitu sudah production, aturan
-- di atas (perubahan lewat V2/V3 baru) berlaku lagi seperti seharusnya.

CREATE EXTENSION IF NOT EXISTS pgcrypto; -- nyediain gen_random_uuid() - built-in cuma di PG13+, extension ini bikin aman di versi manapun

CREATE TABLE IF NOT EXISTS configuration (
                                             guild_id   VARCHAR(50) PRIMARY KEY,
    settings   JSONB
    );

CREATE TABLE IF NOT EXISTS moderation_config (
                                                 guild_id   VARCHAR(50) PRIMARY KEY,
    settings   JSONB
    );

CREATE TABLE IF NOT EXISTS guild_badwords (
                                              id         BIGSERIAL PRIMARY KEY,
                                              guild_id   VARCHAR(50)  NOT NULL REFERENCES moderation_config(guild_id) ON DELETE CASCADE,
    word       VARCHAR(100) NOT NULL,
    created_at TIMESTAMP    NOT NULL,
    CONSTRAINT uq_badwords_guild_word UNIQUE (guild_id, word)
    );

CREATE INDEX IF NOT EXISTS idx_badwords_guild_word ON guild_badwords (guild_id, word);

CREATE TABLE IF NOT EXISTS guild_punishments (
                                                 id            BIGSERIAL PRIMARY KEY,
                                                 guild_id      VARCHAR(50)  NOT NULL REFERENCES moderation_config(guild_id) ON DELETE CASCADE,
    warning_count INTEGER      NOT NULL,
    action        VARCHAR(20)  NOT NULL,
    duration      BIGINT,
    created_at    TIMESTAMP    NOT NULL,
    CONSTRAINT uq_punishments_guild_warncount UNIQUE (guild_id, warning_count)
    );

CREATE INDEX IF NOT EXISTS idx_punishments_guild_warn ON guild_punishments (guild_id, warning_count);

CREATE TABLE IF NOT EXISTS guild_warnings (
                                              id            BIGSERIAL PRIMARY KEY,
                                              guild_id      VARCHAR(50)  NOT NULL REFERENCES moderation_config(guild_id) ON DELETE CASCADE,
    user_id       VARCHAR(50)  NOT NULL,
    moderator_id  VARCHAR(50)  NOT NULL,
    reason        VARCHAR(500) NOT NULL,
    created_at    TIMESTAMP    NOT NULL
    );

CREATE INDEX IF NOT EXISTS idx_warnings_guild_user ON guild_warnings (guild_id, user_id);

CREATE TABLE IF NOT EXISTS leveling_config (
    guild_id   VARCHAR(50) PRIMARY KEY,
    settings   JSONB
);

CREATE TABLE IF NOT EXISTS leveling_role_rewards (
    id         BIGSERIAL PRIMARY KEY,
    guild_id   VARCHAR(50) NOT NULL REFERENCES leveling_config(guild_id) ON DELETE CASCADE,
    level      INTEGER     NOT NULL,
    role_id    VARCHAR(50) NOT NULL,
    created_at TIMESTAMP   NOT NULL,
    CONSTRAINT uq_level_rewards_guild_level UNIQUE (guild_id, level)
);

CREATE INDEX IF NOT EXISTS idx_level_rewards_guild_level ON leveling_role_rewards (guild_id, level);

CREATE TABLE IF NOT EXISTS user_levels (
    id          BIGSERIAL PRIMARY KEY,
    guild_id    VARCHAR(50)  NOT NULL REFERENCES leveling_config(guild_id) ON DELETE CASCADE,
    user_id     VARCHAR(50)  NOT NULL,
    username    VARCHAR(100),
    avatar_url  VARCHAR(300),
    xp          BIGINT       NOT NULL DEFAULT 0,
    level       INTEGER      NOT NULL DEFAULT 0,
    updated_at  TIMESTAMP    NOT NULL,
    CONSTRAINT uq_user_levels_guild_user UNIQUE (guild_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_levels_guild_xp ON user_levels (guild_id, xp DESC);

CREATE TABLE IF NOT EXISTS notification_feeds (
    id                 BIGSERIAL PRIMARY KEY,
    guild_id           VARCHAR(50)  NOT NULL,
    platform           VARCHAR(20)  NOT NULL, -- YOUTUBE | TWITCH
    channel_id         VARCHAR(100) NOT NULL, -- YouTube: Channel ID (UC...) | Twitch: login username (lowercase)
    channel_name       VARCHAR(150),          -- cache nama tampilan, dipakai placeholder {channel.name}
    channel_url        VARCHAR(300),          -- cache URL channel, dipakai placeholder {channel.url}
    discord_channel_id VARCHAR(50)  NOT NULL,
    custom_message     TEXT,
    message_type       VARCHAR(20)  NOT NULL DEFAULT 'PLAIN', -- PLAIN | EMBED
    last_notified_id   VARCHAR(150),          -- video ID (YouTube) / stream session ID (Twitch) terakhir yang sudah dikirim
    not_found_streak   INTEGER      NOT NULL DEFAULT 0, -- berapa kali berturut-turut channel dianggap "tidak ada" sebelum feed dihapus
    status             VARCHAR(20)  NOT NULL DEFAULT 'IDLE', -- IDLE | PROCESSING
    locked_until       TIMESTAMP,
    next_check_at      TIMESTAMP    NOT NULL DEFAULT now(),
    created_at         TIMESTAMP    NOT NULL DEFAULT now(),
    CONSTRAINT uq_notification_feed_guild_platform_channel UNIQUE (guild_id, platform, channel_id)
);

-- Dipakai query claim scheduler: WHERE status = 'IDLE' AND next_check_at <= now() [...]
CREATE INDEX IF NOT EXISTS idx_notification_feeds_due ON notification_feeds (status, next_check_at);
CREATE INDEX IF NOT EXISTS idx_notification_feeds_guild ON notification_feeds (guild_id);

-- Status minigame PER-GUILD (cuma nyimpen game mana yang di-disable admin
-- server - katalog minigame sendiri tetap hardcode di kode, bukan di sini).
CREATE TABLE IF NOT EXISTS minigame_config (
    guild_id   VARCHAR(50) PRIMARY KEY,
    settings   JSONB
);

-- Settings Starboard (channel, threshold, emoji, blacklist, dll) - JSONB
-- generik, backend cuma nyimpen apa yang dikirim frontend.
CREATE TABLE IF NOT EXISTS starboard_config (
    guild_id   VARCHAR(50) PRIMARY KEY,
    settings   JSONB
);

-- Settings Welcome + Goodbye + Role Assign (autoRoles) - digabung 1 tabel,
-- JSONB generik nampung ~30 field campuran ketiga tab tersebut. Field yang
-- namanya berisi gambar (welcomeCardBg, welcomeEmbedImage, dst) cuma nyimpen
-- OBJECT KEY MinIO (bukan URL penuh) - lihat MinioService/WelcomeService.
CREATE TABLE IF NOT EXISTS welcome_config (
    guild_id   VARCHAR(50) PRIMARY KEY,
    settings   JSONB
);

-- Artikel/patch notes buat halaman publik /articles + CRUD di /admin/articles.
-- Konten utama (content_blocks) disimpan JSONB - array block modular
-- (heading/paragraph/image), SAMA PERSIS strukturnya kayak yang dulu cuma
-- dummy data di client/data/dummy_articles.ts (file itu TETAP ada sebagai
-- referensi/contoh, cuma nggak dipakai lagi buat nyuplai halaman beneran).
-- banner_image & tiap block bertipe "image" nyimpen NILAI APA ADANYA - bisa
-- URL penuh (kalau admin pilih "paste link") ATAU object key MinIO (kalau
-- admin upload file) - dibedakan prefix http(s):// pas di-resolve, sama
-- persis pola resolveMediaUrl yang sudah dipakai Welcome/Goodbye.
CREATE TABLE IF NOT EXISTS article (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title_en         VARCHAR(500) NOT NULL,
    title_id         VARCHAR(500),
    summary_en       TEXT NOT NULL,
    summary_id       TEXT,
    category         VARCHAR(20) NOT NULL,
    author_name      VARCHAR(255) NOT NULL,
    author_avatar    TEXT,
    author_role      VARCHAR(255),
    read_time_en     VARCHAR(50),
    read_time_id     VARCHAR(50),
    banner_image     TEXT,
    version_badge    VARCHAR(50),
    featured         BOOLEAN NOT NULL DEFAULT FALSE,
    tags             JSONB NOT NULL DEFAULT '[]',
    content_blocks   JSONB NOT NULL DEFAULT '[]',
    created_by       VARCHAR(50),
    published_at     TIMESTAMP NOT NULL DEFAULT now(),
    updated_at       TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_article_category ON article (category);
CREATE INDEX IF NOT EXISTS idx_article_published_at ON article (published_at DESC);

-- Staff/akses halaman Admin. OWNER_ID (env var backend, lihat AdminController)
-- SELALU dianggap owner tanpa perlu row di sini - tabel ini cuma buat role
-- TAMBAHAN yang di-assign manual dari halaman Admin sendiri (admin/
-- developer/content_writer/moderator/analyst - lihat AdminRole enum frontend).
CREATE TABLE IF NOT EXISTS admin_staff (
    discord_id   VARCHAR(50) PRIMARY KEY,
    username     VARCHAR(255) NOT NULL,
    avatar       TEXT,
    role         VARCHAR(30) NOT NULL,
    assigned_by  VARCHAR(50),
    assigned_at  TIMESTAMP NOT NULL DEFAULT now()
);

