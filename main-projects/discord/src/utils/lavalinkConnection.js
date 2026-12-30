const { LavalinkManager } = require("lavalink-client");

/**
 * PENYEBAB error "ManagerOption.nodes must be an Array of NodeOptions...":
 * lavalink-client mem-validasi tiap node di dalam array `nodes`. Kalau host
 * kosong (undefined) atau port bukan angka valid (NaN karena env var belum
 * di-set), node itu dianggap TIDAK VALID dan di-drop dari validasi internal
 * library - hasilnya array node yang "sah" jadi kosong, lalu library
 * melempar pesan generik itu (bukan pesan "host kosong" yang jelas).
 *
 * Makanya di sini kita validasi env var SENDIRI dulu sebelum diteruskan ke
 * LavalinkManager, supaya kalau ada yang belum di-set, errornya jelas
 * menyebutkan variabel mana yang bermasalah - bukan pesan generik dari lib.
 */
function requireEnv(name, { allowEmpty = false } = {}) {
    const value = process.env[name];
    if (value === undefined || (!allowEmpty && value.trim() === "")) {
        throw new Error(
            `[LAVALINK] Environment variable "${name}" belum di-set (cek file .env di folder worker/). ` +
            `Lihat .env.example untuk daftar lengkap variabel yang dibutuhkan.`
        );
    }
    return value;
}

class Lavalink extends LavalinkManager {
    /**
     * @param {import("discord.js").Client} client
     */
    constructor(client) {
        const host = requireEnv("LAVALINK_HOST");
        const portRaw = requireEnv("LAVALINK_PORT");
        const port = Number(portRaw);
        if (!Number.isInteger(port) || port <= 0) {
            throw new Error(`[LAVALINK] LAVALINK_PORT="${portRaw}" bukan angka port yang valid.`);
        }
        const authorization = requireEnv("LAVALINK_AUTH");

        super({
            nodes: [
                {
                    host,
                    port,
                    authorization,
                    secure: process.env.LAVALINK_SECURE === "true",
                    id: process.env.LAVALINK_ID || "main-node",
                    // Lavalink sering baru siap setelah bot (unduh plugin saat start);
                    // default cuma 5x coba lalu node dibuang.
                    retryAmount: 1000,
                    retryDelay: 5_000
                }
            ],
            sendToShard: (guildId, payload) => {
                const guild = client.guilds.cache.get(guildId);
                if (guild) guild.shard.send(payload);
            },
            autoSkip: true,
            playerOptions: {
                // Auto-leave saat queue habis (voice channel kosong ditangani
                // voiceIdle.js), supaya player tidak menggantung di node.
                defaultSearchPlatform: "ytsearch",
                onDisconnect: { destroyPlayer: true },
                onEmptyQueue: { destroyAfterMs: 60_000 },
                applyVolumeAsFilter: false,
                instaUpdateFiltersFix: true
            },
            client: {
                id: process.env.CLIENT_ID,
                username: "Glitchtrap"
            }
        });
    }
}

module.exports = Lavalink;