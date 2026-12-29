// Ban sementara: jadwal unban disimpan di Redis (sorted set, score = waktu unban)
// supaya tetap jalan walau bot restart.
const { publisher } = require("./redisClient");

const KEY = "moderation:tempbans";
const CHECK_INTERVAL_MS = 60_000;
const UNKNOWN_BAN = 10026;

const member = (guildId, userId) => `${guildId}:${userId}`;

async function scheduleTempBan(guildId, userId, seconds) {
    await publisher.zadd(KEY, Date.now() + seconds * 1000, member(guildId, userId));
}

/** Dipanggil saat ban permanen / unban manual, supaya jadwal lama tidak berlaku lagi. */
async function cancelTempBan(guildId, userId) {
    await publisher.zrem(KEY, member(guildId, userId)).catch(() => {});
}

async function processDueTempBans(client) {
    // Entri guild milik cluster lain dibiarkan untuk cluster tersebut.
    const due = await publisher.zrangebyscore(KEY, 0, Date.now());
    for (const entry of due) {
        const [guildId, userId] = entry.split(":");
        const guild = client.guilds.cache.get(guildId);
        if (!guild) continue;
        try {
            await guild.bans.remove(userId, "Ban sementara sudah berakhir");
            await publisher.zrem(KEY, entry);
        } catch (error) {
            if (error.code === UNKNOWN_BAN) await publisher.zrem(KEY, entry);
            else console.log(`[MODERATION] Gagal unban otomatis ${entry}:`, error.message);
        }
    }
}

function startTempBanScheduler(client) {
    const run = () => processDueTempBans(client).catch((error) => console.log("[MODERATION] Scheduler unban:", error.message));
    run();
    return setInterval(run, CHECK_INTERVAL_MS);
}

module.exports = { scheduleTempBan, cancelTempBan, processDueTempBans, startTempBanScheduler };
