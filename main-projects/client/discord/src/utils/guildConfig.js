const { publisher, subscriber } = require("./redisClient");

const CONFIG_KEY_PREFIX = "guild:config:";
const MODERATION_KEY_PREFIX = "guild:moderation:";
const PUNISHMENTS_KEY_PREFIX = "guild:punishments:";
const LEVELING_KEY_PREFIX = "guild:leveling:";
const LEVEL_REWARDS_KEY_PREFIX = "guild:leveling_rewards:";
const MINIGAMES_KEY_PREFIX = "guild:minigames:"; // HARUS sama persis dengan GuildCacheService.MINIGAMES_PREFIX di backend
const STARBOARD_KEY_PREFIX = "guild:starboard:"; // HARUS sama persis dengan GuildCacheService.STARBOARD_PREFIX di backend
const WELCOME_KEY_PREFIX = "guild:welcome:"; // HARUS sama persis dengan GuildCacheService.WELCOME_PREFIX di backend
const BADWORDS_KEY_PREFIX = "guild:badwords:"; // HARUS sama persis dengan GuildCacheService.BADWORDS_PREFIX di backend
const INVALIDATION_CHANNEL = "guild:cache:invalidate"; // 1 channel buat semua jenis cache di bawah
const LOCAL_CACHE_TTL_MS = 60_000; // jaring pengaman kalau pub/sub invalidation kelewat

/** @type {Map<string, { value: any, cachedAt: number }>} */
const localCache = new Map();

/**
 * Kenapa in-memory cache DI ATAS Redis (bukan langsung GET Redis tiap
 * command)? Command bisa dipanggil ratusan kali per menit kalau server rame.
 * GET Redis itu cepat (~1ms), tapi tetap ada overhead network round-trip yang
 * nggak perlu kalau nilainya jarang berubah. Cache lokal per-proses bikin
 * pengecekan jadi praktis gratis (baca Map di memori).
 *
 * Satu channel invalidation dipakai bareng buat semua jenis cache (config
 * fitur, setting moderasi, aturan punishment) - payload-nya "prefix:guildId"
 * (misal "guild:config:123") supaya bisa langsung dipetakan ke local cache
 * key yang sama tanpa perlu channel terpisah per jenis data.
 */
subscriber.subscribe(INVALIDATION_CHANNEL, (err) => {
    if (err) console.log("[GUILD-CACHE] Gagal subscribe channel invalidation:", err.message);
});
subscriber.on("message", (channel, cacheKey) => {
    if (channel !== INVALIDATION_CHANNEL) return;
    localCache.delete(cacheKey);
});

async function getCachedJson(cacheKey, fallback) {
    const cached = localCache.get(cacheKey);
    if (cached && Date.now() - cached.cachedAt < LOCAL_CACHE_TTL_MS) {
        return cached.value;
    }

    try {
        const raw = await publisher.get(cacheKey);
        const value = raw ? JSON.parse(raw) : fallback;
        localCache.set(cacheKey, { value, cachedAt: Date.now() });
        return value;
    } catch (error) {
        console.log(`[GUILD-CACHE] Gagal ambil ${cacheKey}:`, error.message);
        // Fail-open ke cache lama (kalau ada) daripada block command gara-gara
        // Redis lagi bermasalah sesaat.
        return cached ? cached.value : fallback;
    }
}

async function getGuildConfig(guildId) {
    return getCachedJson(CONFIG_KEY_PREFIX + guildId, {});
}

// HARUS sama dengan default di ConfigurationService.java (backend).
const FEATURE_DEFAULTS = {
    moderation_enabled: true,
    music_enabled: true,
    leveling_enabled: false,
    minigames_enabled: false,
    notifications_enabled: true,
    starboard_enabled: false,
    welcome_enabled: false
};

async function isFeatureEnabled(guildId, featureKey) {
    if (!featureKey) return true; // command tanpa featureFlag = selalu boleh
    const settings = await getGuildConfig(guildId);
    const value = settings?.[featureKey];
    return typeof value === "boolean" ? value : (FEATURE_DEFAULTS[featureKey] ?? true);
}

const DEFAULT_PREFIX = "g!"; // sama dengan default dashboard/backend

async function getPrefix(guildId) {
    const settings = await getGuildConfig(guildId);
    const prefix = typeof settings?.prefix === "string" ? settings.prefix.trim() : "";
    return prefix && prefix.length <= 5 && !/\s/.test(prefix) ? prefix : DEFAULT_PREFIX;
}

/** Daftar kata terlarang: ["kata1", "kata2", ...] */
async function getBadwords(guildId) {
    return getCachedJson(BADWORDS_KEY_PREFIX + guildId, []);
}

/** Settings moderation_config (profanity_filter, log_channel_id, dll). */
async function getModerationSettings(guildId) {
    return getCachedJson(MODERATION_KEY_PREFIX + guildId, {});
}

/** Aturan eskalasi hukuman: [{ warningCount, action, duration }, ...]. */
async function getPunishmentRules(guildId) {
    return getCachedJson(PUNISHMENTS_KEY_PREFIX + guildId, []);
}

/** Settings leveling_config (xp_rate, cooldown, announcement_channel, stack_roles, blacklisted_*). */
async function getLevelingSettings(guildId) {
    return getCachedJson(LEVELING_KEY_PREFIX + guildId, {
        xp_rate: 1.0,
        cooldown: 60,
        announcement_channel: "",
        stack_roles: true,
        blacklisted_channels: [],
        blacklisted_roles: []
    });
}

/** Reward role per level: [{ level, roleId }, ...] diurutkan dari backend (ASC). */
async function getLevelRewards(guildId) {
    return getCachedJson(LEVEL_REWARDS_KEY_PREFIX + guildId, []);
}

/**
 * Settings minigame_config per-guild. Bentuknya cuma { disabled_games: [...] }
 * - lihat MinigameConfig.java/MinigameService.java di backend. Katalog
 * minigame sendiri (nama/tipe/deskripsi) TETAP hardcode di data/minigames.js,
 * ini CUMA nyimpen ID game mana yang di-nonaktifkan admin server ini.
 */
async function getMinigameSettings(guildId) {
    return getCachedJson(MINIGAMES_KEY_PREFIX + guildId, { disabled_games: [] });
}

/** Settings starboard_config (channelId, threshold, emoji, allowSelfStar, ignoreBotChannels, blacklisted*). */
async function getStarboardSettings(guildId) {
    return getCachedJson(STARBOARD_KEY_PREFIX + guildId, {
        channelId: "",
        threshold: 3,
        emoji: "⭐",
        allowSelfStar: false,
        ignoreBotChannels: true,
        blacklistedChannels: [],
        blacklistedRoles: []
    });
}

/** Settings welcome_config (welcome/goodbye/autoRoles digabung 1 objek, sama persis bentuknya dengan yang backend simpan). */
async function getWelcomeSettings(guildId) {
    return getCachedJson(WELCOME_KEY_PREFIX + guildId, {});
}

module.exports = {
    getGuildConfig,
    isFeatureEnabled,
    getPrefix,
    getBadwords,
    getModerationSettings,
    getPunishmentRules,
    getLevelingSettings,
    getLevelRewards,
    getMinigameSettings,
    getStarboardSettings,
    getWelcomeSettings
};
