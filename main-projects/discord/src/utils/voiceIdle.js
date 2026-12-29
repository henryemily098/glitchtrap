// Keluar dari voice channel kalau bot ditinggal sendirian selama 60 detik.
const { listListeners } = require("./voiceUtils");

const EMPTY_CHANNEL_TIMEOUT_MS = 60_000;
const timers = new Map();

function clearIdleTimer(guildId) {
    clearTimeout(timers.get(guildId));
    timers.delete(guildId);
}

function handleVoiceStateUpdate(client, oldState, newState, timeoutMs = EMPTY_CHANNEL_TIMEOUT_MS) {
    const guild = newState.guild ?? oldState.guild;
    const player = client.lavalink.getPlayer(guild.id);
    if (!player) return clearIdleTimer(guild.id);

    // Saat bot dipindah, channel barunya ada di newState (player bisa belum ter-update).
    const channelId = newState.id === client.user.id ? newState.channelId : player.voiceChannelId;
    if (listListeners(client, guild, channelId).length > 0) return clearIdleTimer(guild.id);
    if (timers.has(guild.id)) return;

    timers.set(guild.id, setTimeout(async () => {
        timers.delete(guild.id);
        const current = client.lavalink.getPlayer(guild.id);
        if (!current || listListeners(client, guild, current.voiceChannelId).length > 0) return;
        await current.destroy("Voice channel kosong").catch((error) => console.log("[MUSIC] Gagal keluar:", error.message));
    }, timeoutMs));
}

module.exports = { handleVoiceStateUpdate, clearIdleTimer };
