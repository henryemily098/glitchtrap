const { publisher } = require("./redisClient");

/**
 * TTL cache "snapshot terakhir" per guild. Dipakai backend supaya client yang
 * BARU SAJA connect ke WebSocket langsung dapat state terkini tanpa harus
 * menunggu event berikutnya (yang bisa saja baru terjadi beberapa menit lagi
 * kalau lagu sedang panjang & tidak ada aktivitas).
 */
const STATE_CACHE_TTL_SECONDS = 180;

function stateChannel(guildId) {
    return `music:state:${guildId}`;
}

function stateCacheKey(guildId) {
    return `music:state:last:${guildId}`;
}

/**
 * Normalisasi 1 track Lavalink -> bentuk yang dipahami frontend (lihat
 * `Track` interface di components/dashboard/[id]/music/Component.tsx).
 * `track.encoded` dipakai sebagai id unik karena base64 dan unik per-track,
 * sehingga REMOVE_TRACK dari frontend bisa match balik ke queue.
 */
function serializeTrack(track) {
    if (!track) return null;
    return {
        id: track.encoded,
        title: track.info?.title ?? "Unknown",
        artist: track.info?.author ?? "Unknown",
        duration: track.info?.duration ?? 0,
        thumbnail: track.info?.artworkUrl ?? null,
        requestedBy: track.requester?.username ?? track.requester?.tag ?? "Unknown",
        position: 0
    };
}

/**
 * Bangun snapshot state lengkap dari 1 player. Dipanggil setiap kali ada
 * event yang mengubah state (bukan setiap detik!) - lihat catatan di bot.js
 * kenapa kita sengaja TIDAK broadcast per detik untuk posisi lagu.
 */
function buildStatePayload(client, player) {
    if (!player) {
        return {
            isPlaying: false,
            currentTrack: null,
            activeDj: null,
            voiceChannel: null,
            volume: 100,
            loopMode: "off",
            filter: "normal",
            queue: [],
            updatedAt: Date.now()
        };
    }

    const currentTrack = serializeTrack(player.queue.current);
    if (currentTrack) currentTrack.position = player.position ?? 0;

    const dj = client.djGuilds?.get(player.guildId) ?? null;
    const voiceChannel = client.channels.cache.get(player.voiceChannelId);
    const activeFilter = typeof player.get === "function" ? player.get("audioFilter") : null;

    return {
        isPlaying: player.playing && !player.paused,
        currentTrack,
        activeDj: dj ? { username: dj.username, avatar: dj.avatarURL ?? null } : null,
        voiceChannel: voiceChannel ? voiceChannel.name : null,
        volume: player.volume ?? 100,
        loopMode: ["off", "track", "queue"].includes(player.repeatMode) ? player.repeatMode : "off",
        filter: activeFilter || "normal",
        queue: (player.queue?.tracks ?? []).map(serializeTrack),
        updatedAt: Date.now()
    };
}

/**
 * Publish state terbaru ke Redis. Dipanggil dari semua event listener player
 * di bot.js (trackStart, trackEnd, queueEnd, playerUpdate throttled, dll).
 *
 * PUBLISH dipakai untuk push realtime ke client yang online sekarang.
 * SET (dengan TTL) dipakai sebagai "last known state" untuk client yang baru
 * connect - backend akan GET key ini sekali saat handshake WebSocket.
 */
async function broadcastState(client, guildId, player) {
    const payload = buildStatePayload(client, player);
    const json = JSON.stringify(payload);

    try {
        await Promise.all([
            publisher.publish(stateChannel(guildId), json),
            publisher.set(stateCacheKey(guildId), json, "EX", STATE_CACHE_TTL_SECONDS)
        ]);
    } catch (error) {
        console.log(`[REDIS] Gagal broadcast state guild ${guildId}:`, error.message);
    }
}

module.exports = { broadcastState, buildStatePayload, serializeTrack };
