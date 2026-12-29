const { isPublicHttpUrl } = require("./urlGuard");

// Kalau YouTube memblokir/gagal, pencarian teks jatuh ke SoundCloud.
const SEARCH_SOURCES = ["ytsearch", "scsearch"];

const isUrl = (query) => /^https?:\/\//i.test(query);
const hasTracks = (result) =>
    !!result && result.loadType !== "empty" && result.loadType !== "error" && !!result.tracks?.length;

async function trySearch(player, options, requester) {
    try {
        const result = await player.search(options, requester);
        return hasTracks(result) ? result : null;
    } catch (error) {
        console.log(`[MUSIC] Pencarian ${options.source ?? "URL"} gagal:`, error.message);
        return null;
    }
}

/** @returns hasil pencarian, `{ unsafe: true }` untuk URL internal, atau null. */
async function searchTracks(player, query, requester) {
    if (isUrl(query)) {
        if (!(await isPublicHttpUrl(query))) return { unsafe: true };
        return trySearch(player, { query }, requester);
    }
    for (const source of SEARCH_SOURCES) {
        const result = await trySearch(player, { query, source }, requester);
        if (result) return result;
    }
    return null;
}

module.exports = { searchTracks };
