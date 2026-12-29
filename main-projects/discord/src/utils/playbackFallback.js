// Kalau YouTube gagal MEMUTAR (blokir, player berubah, dll), putar lagu yang sama
// dari SoundCloud. musicSearch.js hanya menangani gagal MENCARI.
const { t, getGuildLanguage } = require("./i18n");

const TITLE_NOISE = /\s*[([][^)\]]*(official|video|audio|lyric|lirik|\bmv\b|\bhd\b|4k|visuali[sz]er)[^)\]]*[)\]]/gi;

function buildQuery(info) {
    const title = String(info.title || "").replace(TITLE_NOISE, "").replace(/\s*\|.*$/, "").trim();
    const author = String(info.author || "").replace(/\s*-\s*Topic$/i, "").replace(/VEVO$/i, "").trim();
    return title.toLowerCase().includes(author.toLowerCase()) ? title : `${title} ${author}`.trim();
}

/** Dari 5 hasil teratas, ambil yang durasinya paling dekat (menghindari remix/potongan). */
function pickClosest(tracks, duration) {
    const top = tracks.slice(0, 5);
    if (!duration) return top[0];
    const distance = (track) => Math.abs(track.info.duration - duration);
    return top.reduce((best, track) => (distance(track) < distance(best) ? track : best));
}

async function playFromSoundCloud(client, player, failed) {
    if (failed?.info?.sourceName !== "youtube") return null;

    // Diambil sekarang: kalau antrean habis, queueEnd menghapus DJ sebelum pencarian selesai.
    const dj = client.djGuilds.get(player.guildId);
    const result = await player.search({ query: buildQuery(failed.info), source: "scsearch" }, failed.requester);
    if (!result?.tracks?.length || client.lavalink.getPlayer(player.guildId) !== player) return null;

    const replacement = pickClosest(result.tracks, failed.info.duration);
    await player.queue.add(replacement, 0);
    if (dj && !client.djGuilds.has(player.guildId)) client.djGuilds.set(player.guildId, dj);
    // Antrean sudah habis: mulai sendiri. Kalau tidak, diputar setelah yang sedang jalan.
    if (!player.queue.current) await player.play();
    return replacement;
}

async function handleTrackError(client, player, track, payload) {
    const title = track?.info?.title ?? "?";
    console.log(`[LAVALINK] Gagal memutar "${title}" di guild ${player.guildId}: ${payload?.exception?.message ?? "unknown"}`);

    let replacement = null;
    try {
        replacement = await playFromSoundCloud(client, player, track);
    } catch (error) {
        console.log("[MUSIC] Cadangan SoundCloud gagal:", error.message);
    }

    const lang = await getGuildLanguage(player.guildId);
    const content = replacement
        ? t(lang, "music.fallback.used", { title, replacement: replacement.info.title })
        : t(lang, "music.fallback.failed", { title });
    const channel = client.channels.cache.get(player.textChannelId ?? player.options.textChannelId);
    await channel?.send({ content, allowedMentions: { parse: [] } }).catch(() => {});
}

module.exports = { handleTrackError, playFromSoundCloud, buildQuery };
