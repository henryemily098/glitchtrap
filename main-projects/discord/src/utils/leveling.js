const { internalRequest } = require("./backendClient");

/**
 * Wrapper endpoint /api/v1/internal/leveling/** di backend. Perhitungan
 * xp/level FINAL dan penyimpanan-nya dilakukan backend (Postgres, row-lock)
 * - bot cuma kirim xp mentah yang harus ditambahkan (buat gainXp) atau
 * level target (buat setLevel/resetLevel), lalu terima balik level lama/baru
 * + role apa yang harus di-add/remove supaya command/handler yang manggil
 * tinggal eksekusi sisi Discord API-nya saja (join role, kirim announcement).
 */

async function getUserLevel(guildId, userId) {
    try {
        return await internalRequest(`/api/v1/internal/leveling/${guildId}/${userId}`);
    } catch (error) {
        // 404 (user belum pernah dapat XP) itu wajar, bukan error - kembalikan null.
        if (error.message.includes("(404)")) return null;
        throw error;
    }
}

async function gainXp(guildId, userId, { username, avatarUrl, xp }) {
    return internalRequest(`/api/v1/internal/leveling/${guildId}/${userId}/gain`, {
        method: "POST",
        body: { username, avatarUrl, xp }
    });
}

async function setLevel(guildId, userId, level, { username, avatarUrl } = {}) {
    return internalRequest(`/api/v1/internal/leveling/${guildId}/${userId}/set-level`, {
        method: "POST",
        body: { level, username, avatarUrl }
    });
}

async function resetLevel(guildId, userId) {
    return internalRequest(`/api/v1/internal/leveling/${guildId}/${userId}/reset`, { method: "POST" });
}

async function listRewards(guildId) {
    return internalRequest(`/api/v1/internal/leveling/${guildId}/rewards`);
}

async function addReward(guildId, level, roleId) {
    return internalRequest(`/api/v1/internal/leveling/${guildId}/rewards`, {
        method: "POST",
        body: { level, roleId }
    });
}

async function removeReward(guildId, level) {
    return internalRequest(`/api/v1/internal/leveling/${guildId}/rewards/${level}`, { method: "DELETE" });
}

module.exports = { getUserLevel, gainXp, setLevel, resetLevel, listRewards, addReward, removeReward };
