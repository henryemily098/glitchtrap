const { internalRequest } = require("./backendClient");

/**
 * Disimpan di Postgres lewat backend (endpoint /api/v1/internal/warnings),
 * BUKAN di Redis - warning itu data permanen yang harus di-query & bisa
 * ditampilkan di dashboard nanti, beda sifatnya dari cache config/state.
 *
 * Signature function di sini SENGAJA dipertahankan sama seperti versi Redis
 * sebelumnya (addWarning/getWarnings/removeWarning mengembalikan bentuk yang
 * sama), jadi command warn.js/listwarnings.js/unwarn.js yang sudah ada
 * nggak perlu diubah sama sekali.
 */

function normalize(dto) {
    return {
        id: dto.id,
        moderatorId: dto.moderatorId,
        reason: dto.reason,
        timestamp: new Date(dto.createdAt).getTime()
    };
}

async function addWarning(guildId, userId, moderatorId, reason) {
    const result = await internalRequest(`/api/v1/internal/warnings/${guildId}/${userId}`, {
        method: "POST",
        body: { moderatorId, reason }
    });
    return result.map(normalize);
}

async function getWarnings(guildId, userId) {
    const result = await internalRequest(`/api/v1/internal/warnings/${guildId}/${userId}`);
    return (result || []).map(normalize);
}

/** index dimulai dari 0 (urutan warning paling lama duluan) - sama seperti versi lama. */
async function removeWarning(guildId, userId, index) {
    const current = await getWarnings(guildId, userId);
    if (index < 0 || index >= current.length) return null;

    const target = current[index];
    await internalRequest(`/api/v1/internal/warnings/${guildId}/${userId}/${target.id}`, { method: "DELETE" });
    return target;
}

module.exports = { addWarning, getWarnings, removeWarning };
