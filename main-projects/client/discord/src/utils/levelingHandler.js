const { EmbedBuilder } = require("discord.js");
const { publisher } = require("./redisClient");
const { isFeatureEnabled, getLevelingSettings } = require("./guildConfig");
const { gainXp } = require("./leveling");
const { syncRewardRoles } = require("./roleSync");
const { getGuildLanguage } = require("./i18n");
const { t, renderTemplate } = require("./i18n");

const COOLDOWN_KEY_PREFIX = "leveling:cooldown:";
const MIN_BASE_XP = 15;
const MAX_BASE_XP = 25;

function randomBaseXp() {
    return Math.floor(Math.random() * (MAX_BASE_XP - MIN_BASE_XP + 1)) + MIN_BASE_XP;
}

/**
 * Cooldown dicek lewat Redis SET ... NX EX (atomic check-and-set dalam 1
 * command) - BUKAN GET lalu SET terpisah, supaya 2 pesan hampir bersamaan
 * dari user yang sama tidak lolos dua-duanya sebelum salah satunya sempat
 * nge-set flag cooldown (classic race condition kalau dipisah).
 *
 * cooldown 0/negatif berarti "tanpa cooldown" (setiap pesan dapat XP).
 */
async function tryAcquireCooldown(guildId, userId, cooldownSeconds) {
    if (!cooldownSeconds || cooldownSeconds <= 0) return true;
    const key = COOLDOWN_KEY_PREFIX + guildId + ":" + userId;
    try {
        const result = await publisher.set(key, "1", "EX", cooldownSeconds, "NX");
        return result === "OK";
    } catch (error) {
        console.log("[LEVELING] Gagal cek cooldown Redis:", error.message);
        return true; // fail-open - lebih baik XP kadang double daripada macet total gara-gara Redis
    }
}

function isBlacklisted(message, settings) {
    const blacklistedChannels = Array.isArray(settings.blacklisted_channels) ? settings.blacklisted_channels : [];
    if (blacklistedChannels.includes(message.channelId)) return true;

    const blacklistedRoles = Array.isArray(settings.blacklisted_roles) ? settings.blacklisted_roles : [];
    if (blacklistedRoles.length > 0 && message.member) {
        return message.member.roles.cache.some((role) => blacklistedRoles.includes(role.id));
    }
    return false;
}

/** Resolusi channel pengumuman: kosong/blank -> default ke channel tempat pesan dikirim. */
async function resolveAnnouncementChannel(client, message, settings) {
    const configured = settings.announcement_channel;
    if (configured && configured !== "disabled" && typeof configured === "string" && configured.trim() !== "") {
        // Hanya channel milik server ini (client.channels berisi semua server).
        const channel = message.guild.channels.cache.get(configured);
        if (channel) return channel;
    }
    return message.channel;
}

/**
 * Titik masuk utama - dipanggil bot.js untuk SETIAP pesan non-bot di guild
 * (baik pesan command maupun bukan, sama seperti bot leveling pada umumnya -
 * memanggil command tetap dianggap "aktif ngobrol").
 */
async function handleLevelingMessage(client, message) {
    if (!message.guild || message.author.bot) return;

    const guildId = message.guildId;
    const enabled = await isFeatureEnabled(guildId, "leveling_enabled");
    if (!enabled) return;

    const settings = await getLevelingSettings(guildId);
    if (isBlacklisted(message, settings)) return;

    const cooldownSeconds = Number(settings.cooldown) || 0;
    const acquired = await tryAcquireCooldown(guildId, message.author.id, cooldownSeconds);
    if (!acquired) return;

    const xpRate = Number(settings.xp_rate) || 1.0;
    const xpToAdd = Math.max(1, Math.round(randomBaseXp() * xpRate));

    let result;
    try {
        result = await gainXp(guildId, message.author.id, {
            username: message.author.username,
            avatarUrl: message.author.displayAvatarURL({ size: 256 }),
            xp: xpToAdd
        });
    } catch (error) {
        console.log(`[LEVELING] Gagal menambah XP user ${message.author.id} guild ${guildId}:`, error.message);
        return;
    }

    if (!result) return;

    // Role reward sync jalan setiap kali level berubah, terlepas dari
    // apakah pengumuman naik level di-set atau tidak.
    await syncRewardRoles(message.member, result.rolesToAdd, result.rolesToRemove, "Leveling System: role reward").catch((error) =>
        console.log("[LEVELING] Gagal sync role reward:", error.message)
    );

    if (!result.leveledUp) return;

    try {
        const lang = await getGuildLanguage(guildId);
        const channel = await resolveAnnouncementChannel(client, message, settings);
        if (!channel) return;

        const vars = { user: `<@${message.author.id}>`, level: result.newLevel };

        // Kalau admin sudah isi pesan kustom di dashboard, pakai itu -
        // placeholder-nya sama persis ({user}, {level}) jadi tinggal lewat
        // renderTemplate() yang sama dipakai t() secara internal. Kalau
        // kosong, balik ke pesan default per-bahasa seperti semula.
        const customTemplate = settings.level_up_message;
        const description = (typeof customTemplate === "string" && customTemplate.trim() !== "")
            ? renderTemplate(customTemplate, vars)
            : t(lang, "leveling.levelUp.announcement", vars);

        const embed = new EmbedBuilder()
            .setColor(client.color || "#e4b400")
            .setDescription(description);

        await channel.send({ embeds: [embed], allowedMentions: { users: [message.author.id] } });
    } catch (error) {
        console.log("[LEVELING] Gagal kirim pengumuman naik level:", error.message);
    }
}

module.exports = { handleLevelingMessage };
