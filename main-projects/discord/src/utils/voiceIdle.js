// Keluar dari voice channel kalau bot ditinggal sendirian selama 60 detik,
// sekaligus mengatur perpindahan (handoff) DJ ke member non-bot yang ada di channel.
const { listListeners } = require("./voiceUtils");
const { broadcastState } = require("./musicState");

const EMPTY_CHANNEL_TIMEOUT_MS = 60_000;
const timers = new Map();

function clearIdleTimer(guildId) {
    clearTimeout(timers.get(guildId));
    timers.delete(guildId);
}

function buildDjEntry(guild, userId) {
    const member = guild.members.cache.get(userId);
    return {
        id: userId,
        username: member?.user?.username ?? member?.displayName ?? "Unknown",
        avatarURL: member?.user?.displayAvatarURL?.() ?? null
    };
}

function syncActiveDj(client, guild, player, channelId, listeners) {
    if (!client.djGuilds) return;
    const currentDj = client.djGuilds.get(guild.id);
    let changed = false;

    if (currentDj && !listeners.includes(currentDj.id)) {
        if (listeners.length > 0) {
            client.djGuilds.set(guild.id, buildDjEntry(guild, listeners[0]));
        } else {
            client.djGuilds.delete(guild.id);
        }
        changed = true;
    } else if (!currentDj && listeners.length > 0) {
        client.djGuilds.set(guild.id, buildDjEntry(guild, listeners[0]));
        changed = true;
    }

    if (changed) {
        broadcastState(client, guild.id, player).catch(() => {});
    }
}

function handleVoiceStateUpdate(client, oldState, newState, timeoutMs = EMPTY_CHANNEL_TIMEOUT_MS) {
    const guild = newState.guild ?? oldState.guild;
    const player = client.lavalink.getPlayer(guild.id);
    if (!player) return clearIdleTimer(guild.id);

    // Saat bot dipindah, channel barunya ada di newState (player bisa belum ter-update).
    const channelId = newState.id === client.user.id ? newState.channelId : player.voiceChannelId;
    const listeners = listListeners(client, guild, channelId);

    // Sinkronkan active DJ setiap ada perubahan anggota voice channel (bot tidak dihitung).
    syncActiveDj(client, guild, player, channelId, listeners);

    if (listeners.length > 0) return clearIdleTimer(guild.id);
    if (timers.has(guild.id)) return;

    timers.set(guild.id, setTimeout(async () => {
        timers.delete(guild.id);
        const current = client.lavalink.getPlayer(guild.id);
        if (!current || listListeners(client, guild, current.voiceChannelId).length > 0) return;
        await current.destroy("Voice channel kosong").catch((error) => console.log("[MUSIC] Gagal keluar:", error.message));
    }, timeoutMs));
}

module.exports = { handleVoiceStateUpdate, clearIdleTimer };
