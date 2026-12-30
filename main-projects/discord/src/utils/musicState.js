const { publisher } = require("./redisClient");

const FILTER_PLAYBACK_RATES = {
    normal: 1,
    bassboost: 1,
    nightcore: 1.2,
    vaporwave: 0.85,
    "8d": 1,
    karaoke: 1,
    pop: 1,
    rock: 1,
    electronic: 1,
    soft: 1
};

function getPlaybackRate(filterName) {
    const key = String(filterName || "normal").toLowerCase();
    return FILTER_PLAYBACK_RATES[key] ?? 1;
}

/**
 * Virtual media clock yang disimpan di `player.data` agar posisi lagu pada
 * mode dengan timescale (`nightcore` 1.2x / `vaporwave` 0.85x) tidak ditarik
 * mundur/maju oleh `payload.state.position` Lavalink yang berjalan di 1.0x
 * wall-clock time (per-frame 20ms).
 */
function setMediaClock(player, basePos, options = {}) {
    if (!player || typeof player.setData !== "function") return null;
    const filterName = options.filter ?? (typeof player.getData === "function" ? player.getData("audioFilter") : "normal");
    const rate = typeof options.rate === "number" ? options.rate : getPlaybackRate(filterName);
    const paused = typeof options.paused === "boolean" ? options.paused : Boolean(player.paused);
    const trackId = player.queue?.current?.encoded ?? null;
    const duration = player.queue?.current?.info?.duration ?? Infinity;
    const clampedPos = Math.min(Math.max(0, Math.round(basePos || 0)), duration);

    const clock = {
        trackId,
        basePos: clampedPos,
        startedAt: Date.now(),
        rate,
        paused
    };
    player.setData("mediaClock", clock);
    return clock;
}

/**
 * Hitung posisi media lagu akurat dengan memperhitungkan playbackRate filter aktif.
 * Untuk filter dengan rate != 1 (`nightcore`/`vaporwave`), `mediaClock` menjadi
 * sumber kebenaran utama sehingga tidak terpengaruh drift 1.0x dari Lavalink.
 */
function getEffectivePosition(player, playbackRate = 1) {
    if (!player) return 0;
    const duration = player.queue?.current?.info?.duration ?? Infinity;
    const trackId = player.queue?.current?.encoded ?? null;
    const clock = typeof player.getData === "function" ? player.getData("mediaClock") : null;

    if (clock && clock.trackId && clock.trackId === trackId) {
        if (!player.playing || player.paused || clock.paused) {
            return Math.min(Math.max(0, clock.basePos), duration);
        }
        const elapsed = Math.max(0, Date.now() - clock.startedAt);
        const rate = typeof clock.rate === "number" ? clock.rate : playbackRate;
        return Math.min(Math.max(0, clock.basePos + elapsed * rate), duration);
    }

    const base = typeof player.lastPosition === "number" ? player.lastPosition : (player.position ?? 0);
    if (!player.playing || player.paused || !player.lastPositionChange) {
        return Math.min(Math.max(0, base), duration);
    }
    const elapsed = Math.max(0, Date.now() - player.lastPositionChange);
    return Math.min(Math.max(0, base + elapsed * playbackRate), duration);
}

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
            playbackRate: 1,
            queue: [],
            updatedAt: Date.now()
        };
    }

    const activeFilter = typeof player.getData === "function" ? player.getData("audioFilter") : null;
    const filterName = activeFilter || "normal";
    const playbackRate = getPlaybackRate(filterName);

    const currentTrack = serializeTrack(player.queue.current);
    if (currentTrack) currentTrack.position = Math.round(getEffectivePosition(player, playbackRate));

    const dj = client.djGuilds?.get(player.guildId) ?? null;
    const voiceChannel = client.channels.cache.get(player.voiceChannelId);

    return {
        isPlaying: player.playing && !player.paused,
        currentTrack,
        activeDj: dj ? { username: dj.username, avatar: dj.avatarURL ?? null } : null,
        voiceChannel: voiceChannel ? voiceChannel.name : null,
        volume: player.volume ?? 100,
        loopMode: ["off", "track", "queue"].includes(player.repeatMode) ? player.repeatMode : "off",
        filter: filterName,
        playbackRate,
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

module.exports = { broadcastState, buildStatePayload, serializeTrack, FILTER_PLAYBACK_RATES, getPlaybackRate, getEffectivePosition, setMediaClock };
