const { publisher } = require("./redisClient");

/**
 * Bot ini jalan SHARDED - banyak proses worker (discord-worker-1,
 * discord-worker-2, dst, lihat discord/docker-compose.yml), masing-masing
 * pegang sebagian shard (discord-hybrid-sharding). Backend (Java) itu proses
 * terpisah total, TIDAK punya akses langsung ke instance discord.js Client
 * mana pun - jadi status online/latency bot HARUS "dititipkan" lewat Redis
 * biar backend bisa baca tanpa perlu tahu-menahu detail sharding.
 *
 * Tiap worker publish heartbeat-nya SENDIRI (key per-cluster, lihat
 * client.cluster.id dari discord-hybrid-sharding) dengan TTL - kalau
 * sebuah worker crash/mati, heartbeat-nya otomatis "menghilang" dari Redis
 * begitu TTL habis (nggak perlu cleanup manual), jadi status "online" yang
 * dibaca backend selalu representasi TERKINI, bukan data basi.
 */
const HEARTBEAT_KEY_PREFIX = "bot:heartbeat:";
const HEARTBEAT_TTL_SECONDS = 30;
const HEARTBEAT_INTERVAL_MS = 10_000;

async function publishHeartbeat(client) {
    const clusterId = client.cluster?.id ?? 0;
    try {
        const payload = JSON.stringify({
            ping: Math.max(0, Math.round(client.ws.ping) || 0),
            guildCount: client.guilds.cache.size,
            shardIds: [...client.ws.shards.keys()],
            updatedAt: Date.now()
        });
        await publisher.set(`${HEARTBEAT_KEY_PREFIX}${clusterId}`, payload, "EX", HEARTBEAT_TTL_SECONDS);
    } catch (error) {
        console.log("[HEARTBEAT] Gagal publish status bot ke Redis:", error.message);
    }
}

/** Panggil sekali di ClientReady - publish langsung + jadwalin interval berkala. Return interval handle (jaga-jaga kalau perlu clearInterval pas shutdown). */
function startHeartbeat(client) {
    publishHeartbeat(client);
    return setInterval(() => publishHeartbeat(client), HEARTBEAT_INTERVAL_MS);
}

module.exports = { startHeartbeat };
