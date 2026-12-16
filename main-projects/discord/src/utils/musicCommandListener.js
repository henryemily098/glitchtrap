const { subscriber } = require("./redisClient");
const { executeMusicAction } = require("./musicActions");
const { isFeatureEnabled } = require("./guildConfig");

const COMMAND_PATTERN = "music:command:*";

/**
 * Kenapa psubscribe ke SATU pattern besar, bukan subscribe per-guild?
 * Karena command dari dashboard bisa datang untuk guild manapun kapan saja,
 * dan kita tidak tahu di awal guild mana yang akan aktif. psubscribe ke
 * pattern jauh lebih murah daripada subscribe/unsubscribe dinamis per guild
 * tiap kali ada guild baru pakai fitur musik.
 *
 * Setiap proses shard/cluster akan menerima SEMUA command (Redis pub/sub
 * memang begitu - fan-out ke semua subscriber). Makanya kita filter di sini:
 * hanya proses yang benar-benar punya guild itu di cache yang akan eksekusi.
 * Proses lain cukup `return` - overhead-nya kecil (cache lookup O(1)).
 */
function registerMusicCommandListener(client) {
    subscriber.psubscribe(COMMAND_PATTERN, (err) => {
        if (err) {
            console.log("[REDIS] Gagal psubscribe command musik:", err.message);
            return;
        }
        console.log(`[REDIS] Subscribed ke pattern ${COMMAND_PATTERN}`);
    });

    subscriber.on("pmessage", async (pattern, channel, message) => {
        if (pattern !== COMMAND_PATTERN) return;

        const guildId = channel.substring("music:command:".length);
        if (!guildId || !client.guilds.cache.has(guildId)) return;

        let body;
        try {
            body = JSON.parse(message);
        } catch (error) {
            console.log(`[MUSIC] Payload command tidak valid untuk guild ${guildId}`);
            return;
        }

        const { action, payload, correlationId } = body;

        // Kontrol dari dashboard tetap harus hormat toggle music_enabled -
        // kalau dimatikan admin, semua jalur (Discord command MAUPUN
        // dashboard) sama-sama harus keblokir, bukan cuma salah satu.
        const musicOn = await isFeatureEnabled(guildId, "music_enabled");
        const result = musicOn
            ? await executeMusicAction(client, guildId, action, payload)
            : { ok: false, reason: "FEATURE_DISABLED" };

        if (correlationId) {
            // Balasan hasil eksekusi (opsional, dipakai backend untuk kasih
            // feedback sukses/gagal ke UI tanpa harus menebak dari state saja)
            const { publisher } = require("./redisClient");
            publisher.publish(
                `music:command-result:${correlationId}`,
                JSON.stringify(result)
            ).catch(() => {});
        }
    });
}

module.exports = { registerMusicCommandListener };
